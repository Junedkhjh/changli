import * as T from 'three';

// FNCP: no learned model or hardware variable-rate shading is required.
const SCALES = new Float32Array([1, 1, .88, .78, .70]);
const SHADOW_HZ = new Uint8Array([12, 6, 0, 0, 0]);

export class FrameGovernor290 {
  constructor() { this.reset(); }
  reset() { this.tier=0; this.ema=0; this.bad=0; this.good=0; this.frameMs=0; }
  observe(ms) {
    if (ms>0 && ms<250) this.frameMs=this.frameMs ? .92*this.frameMs+.08*ms : ms;
  }
  sample(fps,gpuMs=0,p95=0) {
    if (!Number.isFinite(fps)||fps<=0) return false;
    this.ema=this.ema ? .6*this.ema+.4*fps : fps;
    const before=this.tier;
    const severe=fps<28 && this.frameMs>28;
    const slow=this.ema<51 || gpuMs>18 || (p95>38 && fps<56);
    if (slow) { this.bad++; this.good=0; }
    else if (this.ema>=58 && (!gpuMs || gpuMs<14) && (!p95 || p95<24)) {
      this.good++; this.bad=0;
    } else { this.bad=0; this.good=0; }
    if (severe || this.bad>=2) { this.tier=Math.min(4,this.tier+1); this.bad=0; }
    else if (this.good>=8) { this.tier=Math.max(0,this.tier-1); this.good=0; }
    return before!==this.tier;
  }
  get scale() { return SCALES[this.tier]; }
  get shadowHz() { return SHADOW_HZ[this.tier]; }
}

// A camera pose can be reused only for a very small screen-space displacement.
// Cached and foreground passes ALWAYS use the identical frozen camera.
function closePose(a,b,focal) {
  if (a.position.distanceToSquared(b.position) > (.28/Math.max(1,focal))**2) return false;
  if (1-Math.abs(a.quaternion.dot(b.quaternion)) > (.45/Math.max(1,focal))**2/8) return false;
  const x=a.projectionMatrix.elements,y=b.projectionMatrix.elements;
  for(let i=0;i<16;i++) if(Math.abs(x[i]-y[i])>1e-5) return false;
  return true;
}

// Avoid Object3D.copy() here: it clones userData and can allocate each frame.
function copyPose(dst,src) {
  dst.position.copy(src.position);dst.quaternion.copy(src.quaternion);
  dst.scale.copy(src.scale);dst.up.copy(src.up);
  dst.projectionMatrix.copy(src.projectionMatrix);
  dst.projectionMatrixInverse.copy(src.projectionMatrixInverse);
  dst.near=src.near;dst.far=src.far;dst.fov=src.fov;dst.aspect=src.aspect;
  dst.zoom=src.zoom;
}

function makeTarget(w,h,depthTexture) {
  const rt=new T.WebGLRenderTarget(w,h,{
    type:T.HalfFloatType,format:T.RGBAFormat,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,
    depthBuffer:true,stencilBuffer:false,generateMipmaps:false
  });
  rt.texture.colorSpace=T.LinearSRGBColorSpace;
  if(depthTexture){
    rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
    rt.depthTexture.minFilter=T.NearestFilter;
    rt.depthTexture.magFilter=T.NearestFilter;
  }
  return rt;
}

export class FNCP290 {
  constructor(renderer,mode='off') {
    this.r=renderer; this.mode=mode;
    this.enabled=(mode==='cache'||mode==='focus') && !!renderer.getContext().getExtension('EXT_color_buffer_float');
    this.status=this.enabled?'WAIT':'DIRECT'; this.hit=0; this.miss=0; this.bytes=0;
    this.size=new T.Vector2(); this.focus=new T.Vector4(0,0,1,1);
    this.cached=new T.PerspectiveCamera(); this.last=new T.PerspectiveCamera();
    this.lastValid=false; this.valid=false; this.stable=0;
    this.w=0;this.h=0;this.revision=-1;this.clusterBits=null;
    this.high=null;this.low=null;this.failed=false;
    this.depthMaterial=new T.MeshDepthMaterial({side:T.FrontSide});
    this.depthMaterial.colorWrite=false;
    // Reusable fullscreen compositor; linear HDR -> same screen tone mapping.
    this.uniforms={hi:{value:null},lo:{value:null},depthTex:{value:null},
      focus:{value:this.focus},resolution:{value:this.size},foveated:{value:0}};
    this.material=new T.ShaderMaterial({
      uniforms:this.uniforms, depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
      blending:T.NoBlending,toneMapped:true,
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 vUv;
      uniform sampler2D hi,lo,depthTex;uniform vec4 focus;uniform vec2 resolution;uniform float foveated;
      void main(){
        vec3 c=texture2D(hi,vUv).rgb;
        if(foveated>.5){
          vec2 edge=min(vUv-focus.xy,focus.zw-vUv)*resolution;
          float a=smoothstep(0.,16.,min(edge.x,edge.y));
          c=mix(texture2D(lo,vUv).rgb,c,a);
        }
        gl_FragColor=vec4(c,1.);
        gl_FragDepth=texture2D(depthTex,vUv).r;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    this.screen=new T.Scene();this.screenCamera=new T.Camera();
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.material);
    this.quad.frustumCulled=false;this.screen.add(this.quad);
  }
  invalidate() { this.valid=false;this.lastValid=false;this.stable=0; }
  release() {
    if(this.high)this.high.dispose();if(this.low)this.low.dispose();
    this.high=this.low=null;this.bytes=0;this.invalidate();
    this.uniforms.hi.value=this.uniforms.lo.value=this.uniforms.depthTex.value=null;
  }
  ensureTargets() {
    const r=this.r;
    r.getDrawingBufferSize(this.size);
    const w=this.size.x,h=this.size.y;
    if(this.high&&w===this.w&&h===this.h)return true;
    this.release();this.w=w;this.h=h;
    const f=this.mode==='focus';
    const lw=Math.max(1,Math.ceil(w*.62)),lh=Math.max(1,Math.ceil(h*.62));
    // Conservative estimate: RGBA16F + 32-bit depth per pixel, no mipmaps/MSAA.
    const bytes=12*(w*h+(f?lw*lh:0));
    if(w<2||h<2||w>r.capabilities.maxTextureSize||h>r.capabilities.maxTextureSize||bytes>24*1024*1024){this.status='MEM LIMIT';return false;}
    this.high=makeTarget(w,h,true);
    if(f)this.low=makeTarget(lw,lh,false);
    // Validate each framebuffer once; do not poll GL status in the hot loop.
    const gl=r.getContext();
    try {
      r.setRenderTarget(this.high);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('FNCP high framebuffer incomplete');
      if(this.low){r.setRenderTarget(this.low);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('FNCP low framebuffer incomplete');}
    }finally{r.setRenderTarget(null);}
    this.bytes=bytes;this.uniforms.hi.value=this.high.texture;
    this.uniforms.lo.value=this.low?this.low.texture:this.high.texture;
    this.uniforms.depthTex.value=this.high.depthTexture;
    this.uniforms.foveated.value=f?1:0;
    return true;
  }
  clustersChanged(items) {
    if(!this.clusterBits||this.clusterBits.length!==items.length){this.clusterBits=new Uint8Array(items.length);this.clusterBits.fill(255);}
    let changed=false;
    for(let i=0;i<items.length;i++){
      const a=items[i],v=(a.reduced?1:0)|(a.mesh.visible?2:0);
      if(this.clusterBits[i]!==v){this.clusterBits[i]=v;changed=true;}
    }
    return changed;
  }
  rebuild(scene,env,base,shadow) {
    const r=this.r,hi=this.high,lo=this.low;
    const b=base.visible,s=shadow.visible,sky=env.cacheSky,sv=sky.visible;
    const oldOverride=scene.overrideMaterial;
    base.visible=false;shadow.visible=false;
    try {
      if(lo){
        // 1. Shade the entire environment at lower resolution.
        r.setRenderTarget(lo);r.clear(true,true,true);r.render(scene,this.cached);
        // 2. Full-resolution depth only. Current static geometry is opaque and
        // uses undisplaced vertices; never include the depthless sky sphere.
        hi.scissorTest=false;r.setRenderTarget(hi);r.clear(true,true,true);
        sky.visible=false;scene.overrideMaterial=this.depthMaterial;
        r.render(scene,this.cached);
        scene.overrideMaterial=oldOverride;sky.visible=sv;
        // 3. Shade only a central high-resolution tile. Outside the tile,
        // preserve exact depth from the prepass for all foreground pixels.
        const fw=this.w>=this.h?.58:.78,fh=this.w>=this.h?.82:.90;
        const x=Math.floor(this.w*(1-fw)/2),y=Math.floor(this.h*(1-fh)/2);
        hi.scissor.set(x,y,this.w-2*x,this.h-2*y);hi.scissorTest=true;
        this.focus.set(x/this.w,y/this.h,1-x/this.w,1-y/this.h);
        r.setRenderTarget(hi);r.clear(true,true,true);r.render(scene,this.cached);
        hi.scissorTest=false;
      } else {
        hi.scissorTest=false;r.setRenderTarget(hi);r.clear(true,true,true);r.render(scene,this.cached);
      }
    } finally {
      hi.scissorTest=false;scene.overrideMaterial=oldOverride;sky.visible=sv;
      base.visible=b;shadow.visible=s;r.setRenderTarget(null);
    }
  }
  render(scene,camera,env,base,shadow,eligible) {
    const r=this.r;
    if(!this.enabled||this.failed||!eligible||r.shadowMap.enabled||!env.cacheRoot||!env.cacheSky){
      this.valid=false;this.lastValid=false;this.stable=0;this.status=this.failed?'FALLBACK':(!this.enabled&&this.mode!=='off'?'UNSUPPORTED':'DIRECT');r.render(scene,camera);return;
    }
    try {
      if(!this.ensureTargets()){r.render(scene,camera);return;}
      camera.updateMatrixWorld(true);
      const focal=this.h/(2*Math.tan(camera.fov*Math.PI/360));
      const still=this.lastValid&&closePose(camera,this.last,focal);
      this.stable=still?Math.min(12,this.stable+1):0;
      copyPose(this.last,camera);this.lastValid=true;
      const changed=this.clustersChanged(env.clusterStats.items);
      const rev=env.cacheRevision();
      const same=this.valid&&closePose(camera,this.cached,focal)&&!changed&&rev===this.revision;
      if(!same && this.stable<4){this.valid=false;this.status='MOTION';this.miss++;r.render(scene,camera);return;}
      const oldClear=r.autoClear;
      r.autoClear=false;
      try{
        if(!same){
          copyPose(this.cached,camera);this.cached.updateMatrixWorld(true);
          this.rebuild(scene,env,base,shadow);this.revision=rev;this.valid=true;
          this.miss++;this.status='REFRESH';
        }else{this.hit++;this.status=this.mode==='focus'?'FOCUS':'CACHE';}
        r.setRenderTarget(null);r.clear(true,true,true);
        r.render(this.screen,this.screenCamera);
        // Draw moving character + contact shadow using precisely the cached view.
        const visible=env.cacheRoot.visible;env.cacheRoot.visible=false;
        try{r.render(scene,this.cached);}finally{env.cacheRoot.visible=visible;}
      }finally{r.autoClear=oldClear;r.setRenderTarget(null);}
    }catch(err){
      console.warn('FNCP disabled after render failure',err);this.failed=true;
      this.release();this.status='FALLBACK';r.setRenderTarget(null);r.render(scene,camera);
    }
  }
  dispose(){this.release();this.depthMaterial.dispose();this.material.dispose();this.quad.geometry.dispose();}
}

// Startup-only warm-up. Do not allocate or traverse during the hot frame loop.
// Existing KTX2 loader owns transcoding; no eviction of live character textures.
export async function warmFNCP290(renderer,scene,camera,base){
  const visible=base.visible;base.visible=true;
  try{
    if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
    else renderer.compile(scene,camera);
    const seen=new Set();
    base.traverse(o=>{
      if(!o.isMesh)return;
      const materials=Array.isArray(o.material)?o.material:[o.material];
      for(const m of materials)if(m)for(const v of Object.values(m))if(v?.isTexture)seen.add(v);
    });
    // Only one upload per animation tick, with a bounded startup warm-up set.
    let n=0;
    for(const tex of seen){
      if(n++>=24||document.hidden||renderer.getContext().isContextLost())break;
      await new Promise(resolve=>requestAnimationFrame(resolve));
      renderer.initTexture(tex);
    }
  }catch(e){console.warn('Shader/texture warm-up skipped',e);}
  finally{base.visible=visible;}
}

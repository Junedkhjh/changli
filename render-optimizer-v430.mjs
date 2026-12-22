import * as T from 'three';

// Segment against an opaque interior box. Endpoints on the target are excluded.
export function segmentHits430(ox,oy,oz,x,y,z,b){
 let lo=0,hi=.99999,d,a,c;
 d=x-ox;
 if(Math.abs(d)<1e-10){if(ox<b[0]||ox>b[3])return false;}
 else{a=(b[0]-ox)/d;c=(b[3]-ox)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;}
 d=y-oy;
 if(Math.abs(d)<1e-10){if(oy<b[1]||oy>b[4])return false;}
 else{a=(b[1]-oy)/d;c=(b[4]-oy)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;}
 d=z-oz;
 if(Math.abs(d)<1e-10){if(oz<b[2]||oz>b[5])return false;}
 else{a=(b[2]-oz)/d;c=(b[5]-oz)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;}
 return lo>1e-6&&lo<=hi;
}

// Entire conservative bounding cube must lie behind the SAME convex occluder.
export function covered430(ox,oy,oz,x,y,z,r,b){
 // Never cull a target intersecting its occluder (including the occluder itself).
 if(x+r>=b[0]&&x-r<=b[3]&&y+r>=b[1]&&y-r<=b[4]&&z+r>=b[2]&&z-r<=b[5])return false;
 for(let k=0;k<8;k++){
  if(!segmentHits430(ox,oy,oz,x+(k&1?r:-r),y+(k&2?r:-r),z+(k&4?r:-r),b))return false;
 }
 return true;
}

const NATURE430=new Set(['Natural tree trunks','Layered forest canopies','Natural rocks','Wild bushes','Wild grass','Meadow wildflowers','Wildflower stems']);
function eligible430(o){
 if(!o.isMesh||o.isSkinnedMesh||o.castShadow||!o.visible||!o.geometry||Array.isArray(o.material))return false;
 const m=o.material;
 if(!m||m.transparent||m.opacity!==1||!m.depthWrite||m.transmission>0||o.morphTargetInfluences)return false;
 return o.name==='Instanced architecture'||o.name.startsWith('Spatial batch ')||NATURE430.has(o.name);
}

// Only immutable, explicitly identified environment batches are registered.
// No hero, avatar, sky, water, animated waterfall, particles or shadow casters.
export class StaticVisibility430{
 constructor(root,certifiedBoxes=[],occlusion=true){
  this.items=[];this.boxes=[];this.frustum=new T.Frustum();this.vp=new T.Matrix4();
  this.origin=new T.Vector3();this.forward=new T.Vector3();
  this.ids=new Int32Array(12);this.scores=new Float64Array(12);
  this.occlusion=occlusion;this.visible=0;this.culled=0;this.far=0;this.back=0;this.outside=0;this.occluded=0;
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(!eligible430(o))return;
   if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();}
   else if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
   const local=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere;
   if(!local)return;
   const sphere=local.clone().applyMatrix4(o.matrixWorld);
   // Includes shader-driven canopy, grass and flower deformation.
   sphere.radius+=NATURE430.has(o.name)?2.5:.005;
   if(!Number.isFinite(sphere.radius))return;
   this.items.push({o,sphere,visible:o.visible,frustum:o.frustumCulled,localAuto:o.matrixAutoUpdate,worldAuto:o.matrixWorldAutoUpdate});
   o.frustumCulled=false;
   o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false;
  });
  // Input is generated from actual opaque, solid, axis-aligned scene boxes.
  for(const b of certifiedBoxes){
   if(b.length!==6||!Array.from(b).every(Number.isFinite)||b[3]<=b[0]||b[4]<=b[1]||b[5]<=b[2])continue;
   this.boxes.push({b,box:new T.Box3(new T.Vector3(b[0],b[1],b[2]),new T.Vector3(b[3],b[4],b[5])),x:(b[0]+b[3])*.5,y:(b[1]+b[4])*.5,z:(b[2]+b[5])*.5});
  }
 }
 selectOccluders(){
  this.ids.fill(-1);this.scores.fill(Infinity);
  const p=this.origin,near=this.frustum.planes[5],n=near.normal;
  for(let i=0;i<this.boxes.length;i++){
   const a=this.boxes[i],b=a.b;
   // Never trust an occluder intersecting the near plane or camera.
   if(n.x*(n.x>=0?b[0]:b[3])+n.y*(n.y>=0?b[1]:b[4])+n.z*(n.z>=0?b[2]:b[5])+near.constant<=.02)continue;
   if(!this.frustum.intersectsBox(a.box))continue;
   const dx=a.x-p.x,dy=a.y-p.y,dz=a.z-p.z;
   const score=dx*dx+dy*dy+dz*dz;
   if(score>=this.scores[11])continue;
   let j=11;
   while(j>0&&score<this.scores[j-1]){this.scores[j]=this.scores[j-1];this.ids[j]=this.ids[j-1];j--;}
   this.scores[j]=score;this.ids[j]=i;
  }
 }
 pruneDetached540(root){
  const before=this.items.length;
  this.items=this.items.filter(a=>{
   let node=a.o;while(node&&node!==root)node=node.parent;
   if(node===root)return true;
   a.o.visible=a.visible;a.o.frustumCulled=a.frustum;a.o.matrixAutoUpdate=a.localAuto;a.o.matrixWorldAutoUpdate=a.worldAuto;
   return false;
  });
  return before-this.items.length;
 }
 update(camera){
  camera.updateWorldMatrix(true,false);
  this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.frustum.setFromProjectionMatrix(this.vp,T.WebGLCoordinateSystem);
  this.origin.setFromMatrixPosition(camera.matrixWorld);
  this.forward.setFromMatrixColumn(camera.matrixWorld,2).negate().normalize();
  this.visible=this.culled=this.far=this.back=this.outside=this.occluded=0;
  const useOcc=this.occlusion&&camera.isPerspectiveCamera&&this.boxes.length>0;
  if(useOcc)this.selectOccluders();
  const p=this.origin,f=this.forward,farPlane=this.frustum.planes[4];
  for(let i=0;i<this.items.length;i++){
   const a=this.items[i],s=a.sphere,c=s.center,r=s.radius;
   const dx=c.x-p.x,dy=c.y-p.y,dz=c.z-p.z;
   let visible=true;
   if(farPlane.distanceToPoint(c)<-r){this.far++;visible=false;}
   else if(dx*f.x+dy*f.y+dz*f.z < -r){this.back++;visible=false;}
   else if(!this.frustum.intersectsSphere(s)){this.outside++;visible=false;}
   // Near details are never occlusion-culled. Off-axis radial distance is NOT a far-plane test.
   else if(useOcc&&dx*dx+dy*dy+dz*dz>(r+10)*(r+10)){
    for(let j=0;j<12&&this.ids[j]>=0;j++){
     if(covered430(p.x,p.y,p.z,c.x,c.y,c.z,r,this.boxes[this.ids[j]].b)){
      this.occluded++;visible=false;break;
     }
    }
   }
   if(a.o.visible!==visible)a.o.visible=visible;
   if(visible)this.visible++;else this.culled++;
  }
 }
 dispose(){
  for(const a of this.items){a.o.visible=a.visible;a.o.frustumCulled=a.frustum;a.o.matrixAutoUpdate=a.localAuto;a.o.matrixWorldAutoUpdate=a.worldAuto;}
  this.items.length=0;this.boxes.length=0;
 }
}

// Allocation-free sampling; formatting/sorting happens only at HUD refresh.
export class FramePacer430{
 constructor(hud){
  this.hud=hud;this.samples=new Float32Array(240);this.scratch=new Float32Array(240);
  this.reset();
 }
 reset(){this.last=-1;this.started=-1;this.n=0;this.i=0;this.frames=0;this.hitches=0;this.peak=0;this.cpu=0;this.raw=0;this.cpuStart=0;}
 begin(now){
  this.cpuStart=performance.now();
  if(this.last<0){this.last=this.started=now;this.raw=0;return 0;}
  const ms=this.raw=Math.max(0,now-this.last);this.last=now;
  this.samples[this.i]=ms;this.i=(this.i+1)%this.samples.length;this.n=Math.min(this.n+1,this.samples.length);
  this.frames++;if(ms>50)this.hitches++;if(ms>this.peak)this.peak=ms;
  // No fixed-rate spin loops, catch-up bursts, or quality adaptation.
  return Math.min(ms/1000,.066);
 }
 end(now,renderer,visibility,gpuMs=0){
  const cpu=performance.now()-this.cpuStart;
  this.cpu=this.cpu?this.cpu*.9+cpu*.1:cpu;
  if(now-this.started<1000||!this.n)return;
  this.scratch.fill(Infinity);
  for(let i=0;i<this.n;i++)this.scratch[i]=this.samples[i];
  this.scratch.sort();
  const fps=Math.round(this.frames*1000/(now-this.started));
  const p95=this.scratch[Math.ceil(this.n*.95)-1];
  const stats=renderer.info.render;
  const gpu=gpuMs>0?gpuMs.toFixed(1)+' ms':'off';
  this.hud.textContent=`${fps} FPS | ${this.raw.toFixed(1)} ms | ${stats.calls} DC | ${visibility.visible}V/${visibility.culled}C | FULL`;
  this.hud.title=`Static batches: ${visibility.items.length} | Frustum ${visibility.outside} | Far ${visibility.far} | Back ${visibility.back} | Occlusion ${visibility.occluded} | P95 ${p95.toFixed(1)} ms | Peak ${this.peak.toFixed(1)} ms | >50ms ${this.hitches} | CPU ${this.cpu.toFixed(1)} ms | GPU ${gpu} | ${Math.round(stats.triangles/1000)}K tris (all passes)`;
  this.started=now;this.frames=this.hitches=this.peak=0;
 }
}

// Startup-only warm-up. No material/texture recreation and no render-loop promises.
const nextFrame430=()=>new Promise(resolve=>requestAnimationFrame(resolve));
export async function warmScene430(renderer,scene,camera){
 const state=[],textures=new Set();
 scene.traverse(o=>{
  state.push([o,o.visible,o.frustumCulled]);o.visible=true;
  if(o.isMesh||o.isPoints||o.isLine){
   o.frustumCulled=false;
   const materials=Array.isArray(o.material)?o.material:[o.material];
   for(const m of materials){
    if(!m)continue;
    for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
    if(m.uniforms)for(const u of Object.values(m.uniforms))if(u?.value?.isTexture)textures.add(u.value);
   }
  }
 });
 try{
  if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
  else renderer.compile(scene,camera);
  for(const texture of textures){
   if(document.hidden||renderer.getContext().isContextLost())break;
   if(texture.image)renderer.initTexture(texture);
   await nextFrame430();
  }
  // Real draw warms shadow/depth and other draw-time variants. Loading overlay remains on.
  if(!document.hidden&&!renderer.getContext().isContextLost()){
   renderer.shadowMap.needsUpdate=true;
   renderer.render(scene,camera);
   renderer.info.reset();
  }
 }finally{
  for(const [o,visible,frustum] of state){o.visible=visible;o.frustumCulled=frustum;}
  renderer.shadowMap.needsUpdate=true;
 }
}

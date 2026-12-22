import {planOcean540,makeOceanTiles540} from './ocean-tiles-v540.mjs?v=540';
// Original Blender Ocean modifier bake. No procedural replacement wave generator.
export async function loadOceanModel510(T,ocean,material,vertex,fragment){
 const dir='./assets/ocean510/';
 const get=async name=>{const r=await fetch(dir+name,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(name+' HTTP '+r.status);return r;};
 const p=await (await get('model.json')).json();
 const n=p.vertices,k=p.frames.length,w=p.width,rows=p.rows,h=p.height;
 if(p.version!==510||!Number.isInteger(n)||n<4||!Number.isInteger(p.indices)||p.indices%3||k<3||k>50||w!==1024||rows!==Math.ceil(n/w)||h!==rows*k||h>4096||w*h*4>8*1024*1024||!(p.fps>0)||!p.frames.every((v,i)=>Number.isFinite(v)&&(!i||v>p.frames[i-1]))||![...p.deltaMin,...p.deltaRange].every(Number.isFinite))throw Error('Invalid original ocean manifest');
 const files=await Promise.all(['mesh.f32','indices.u32','positions.rgba','normals.rgba'].map(async f=>(await get(f)).arrayBuffer()));
 if(files[0].byteLength!==n*12||files[1].byteLength!==p.indices*4||files[2].byteLength!==w*h*4||files[3].byteLength!==w*h*4)throw Error('Ocean data size mismatch');
 const pos=new Float32Array(files[0]),idx=new Uint32Array(files[1]);
 if(!pos.every(Number.isFinite)||!idx.every(i=>i<n))throw Error('Invalid ocean mesh');
 const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Ocean model shader mismatch: '+a);return s.replace(a,()=>b);};
 let vs=replace(vertex,'varying vec3 p;',`varying vec3 p;
 varying vec2 waveSlope500;
 attribute float aOcean510;
 uniform sampler2D uOceanPos510,uOceanNorm510;
 uniform vec2 uOceanSize510,uOceanFrames510;
 uniform float uOceanRows510,uOceanMix510;
 uniform vec3 uOceanMin510,uOceanRange510;
 vec2 oceanUV510(float frame){return (vec2(mod(aOcean510,uOceanSize510.x),floor(aOcean510/uOceanSize510.x)+frame*uOceanRows510)+.5)/uOceanSize510;}`);
 vs=replace(vs,'vec4 w=modelMatrix*vec4(position,1.);',`vec2 uv0=oceanUV510(uOceanFrames510.x),uv1=oceanUV510(uOceanFrames510.y);
 vec3 delta=mix(texture2D(uOceanPos510,uv0).rgb,texture2D(uOceanPos510,uv1).rgb,uOceanMix510)*uOceanRange510+uOceanMin510;
 vec3 n=normalize(mix(texture2D(uOceanNorm510,uv0).rgb,texture2D(uOceanNorm510,uv1).rgb,uOceanMix510)*2.-1.);
 float r=length(position.xz);
 float a=atan(position.z,position.x+.00001);
 float shore=13.5+1.5*sin(a*3.)+1.2*cos(a*5.);
 float fade=smoothstep(7.6,9.,r)*(1.-smoothstep(shore-1.2,shore+2.5,r));
 waveSlope500=n.xz/max(n.y,.12)*fade;
 vec4 w=modelMatrix*vec4(position+delta*fade,1.);`);
 const opt540=new URLSearchParams(location.search).get('opt540')!=='0';
 const plan540=opt540?planOcean540(pos,idx,p.deltaMin,p.deltaRange):null;
 if(opt540){
  vs=replace(vs,'attribute float aOcean510;','attribute float aOcean510;\n attribute float aOceanFade540;');
  const first=vs.indexOf('vec2 uv0=oceanUV510(uOceanFrames510.x)');
  const last='vec4 w=modelMatrix*vec4(position+delta*fade,1.);';
  const end=vs.indexOf(last,first);
  if(first<0||end<first)throw Error('Ocean shader block mismatch');
  vs=vs.slice(0,first)+`float fade=aOceanFade540;
 vec3 delta=vec3(0.0);
 waveSlope500=vec2(0.0);
 if(fade>0.0){
  vec2 uv0=oceanUV510(uOceanFrames510.x),uv1=oceanUV510(uOceanFrames510.y);
  delta=mix(texture2D(uOceanPos510,uv0).rgb,texture2D(uOceanPos510,uv1).rgb,uOceanMix510)*uOceanRange510+uOceanMin510;
  vec3 n=normalize(mix(texture2D(uOceanNorm510,uv0).rgb,texture2D(uOceanNorm510,uv1).rgb,uOceanMix510)*2.-1.);
  waveSlope500=n.xz/max(n.y,.12)*fade;
 }
 vec4 w=modelMatrix*vec4(position+delta*fade,1.);`+vs.slice(end+last.length);
 }
 const ior=Number.isFinite(p.ior)?Math.max(1,Math.min(2.5,p.ior)):1.45;
 const f0=((ior-1)/(ior+1))**2;
 const fs=replace(fragment,'float f=0.033736+0.966264*pow(',`float f=${f0.toFixed(7)}+${(1-f0).toFixed(7)}*pow(`);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(pos,3));geometry.setIndex(new T.BufferAttribute(idx,1));
 const vertexId=new Float32Array(n);for(let i=0;i<n;i++)vertexId[i]=i;
 geometry.setAttribute('aOcean510',new T.BufferAttribute(vertexId,1));geometry.computeBoundingSphere();geometry.boundingSphere.radius+=Math.hypot(...p.deltaRange)+Math.hypot(...p.deltaMin);
 function texture(data){const t=new T.DataTexture(new Uint8Array(data),w,h,T.RGBAFormat);t.colorSpace=T.NoColorSpace;t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;}
 const aTex=texture(files[2]),nTex=texture(files[3]),framePair=new T.Vector2(0,1),blend={value:0};
 Object.assign(material.uniforms,{uOceanPos510:{value:aTex},uOceanNorm510:{value:nTex},uOceanSize510:{value:new T.Vector2(w,h)},uOceanRows510:{value:rows},uOceanFrames510:{value:framePair},uOceanMix510:blend,uOceanMin510:{value:new T.Vector3(...p.deltaMin)},uOceanRange510:{value:new T.Vector3(...p.deltaRange)}});
 const geometries540=plan540?makeOceanTiles540(T,geometry,plan540):[geometry];
 if(plan540)geometry.dispose(); // base was never rendered; shared attributes remain alive.
 ocean.geometry.dispose();ocean.geometry=geometries540[0];ocean.rotation.set(0,0,0);material.vertexShader=vs;material.fragmentShader=fs;material.needsUpdate=true;ocean.name='SWZ Original Blender Ocean V5.1';
 const extra540=[];
 for(let i=1;i<geometries540.length;i++){
  const tile=new T.Mesh(geometries540[i],material);
  tile.name='SWZ Ocean Spatial Tile V540';tile.renderOrder=ocean.renderOrder;
  tile.castShadow=ocean.castShadow;tile.receiveShadow=ocean.receiveShadow;
  tile.frustumCulled=true;tile.matrixAutoUpdate=false;tile.updateMatrix();
  ocean.add(tile);extra540.push(tile);
 }
 globalThis.swzOcean540={optimized:opt540,tiles:geometries540.length,vertices:n,triangles:idx.length/3,animatedVertices:plan540?plan540.fade.reduce((s,v)=>s+(v>0),0):null};
 console.info('Ocean V5.4 partition',globalThis.swzOcean540);
 console.info('Original Blender Ocean V5.1',p.object,n,p.frames.length,p.sourceSha256);
 const duration=(p.frames[k-1]-p.frames[0])/p.fps;
 return {update(t){const x=((t%(2*duration))+2*duration)%(2*duration);const frame=p.frames[0]+Math.min(x,2*duration-x)*p.fps;let i=0;while(i<k-2&&frame>p.frames[i+1])i++;framePair.set(i,i+1);blend.value=Math.max(0,Math.min(1,(frame-p.frames[i])/(p.frames[i+1]-p.frames[i])));},dispose(){for(const tile of extra540){tile.removeFromParent();tile.geometry.dispose();}aTex.dispose();nTex.dispose();}};
}

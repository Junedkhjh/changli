// Multi-angle impostors, conservative silhouette strips and spatial LOD.
const ROOT='./assets/impostor530/';
const VERT=`
 uniform float uFramePerHeight,uTime,uWind;
 varying vec2 vAtlas; varying float vLight;
 #include <fog_pars_vertex>
 void main(){
  vec4 root=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  float height=length((modelMatrix*instanceMatrix)[1].xyz);
  vec3 center=root.xyz+vec3(0.,height*.5,0.);
  vec3 eye=cameraPosition-center;
  vec3 dir=normalize(eye+vec3(.000001,0.,0.));
  vec3 right=normalize(cross(vec3(0.,1.,0.),dir)+vec3(.000001,0.,0.));
  vec3 up=normalize(cross(dir,right));
  float az=atan(dir.z,dir.x);
  float tile=mod(floor(az*1.273239545+.5)+8.,8.)+8.*step(.300706,dir.y);
  vec2 cell=vec2(mod(tile,4.),3.-floor(tile/4.));
  vAtlas=(cell+uv)/4.;
  float wind=sin(uTime*1.3+root.x*.7+root.z*.37)*uWind*.045*height*pow(uv.y,2.);
  vec3 p=center+(right*position.x+up*position.y)*height*uFramePerHeight+right*wind;
  vec4 mvPosition=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mvPosition;
  vLight=.94+.06*sin(root.x*17.+root.z*9.);
  #include <fog_vertex>
 }`;
const FRAG=`
 uniform sampler2D uAtlas;uniform float uDay,uWeather;
 varying vec2 vAtlas; varying float vLight;
 #include <fog_pars_fragment>
 void main(){
  vec4 c=texture2D(uAtlas,vAtlas);
  if(c.a<.40)discard;
  vec3 illumination=mix(vec3(.12,.16,.23),vec3(1.),uDay)*(1.-uWeather*.22);
  gl_FragColor=vec4(c.rgb*illumination*vLight,1.);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function strips530(T,strips){
 const p=[],u=[],ix=[];
 for(const [x0,y0,x1,y1] of strips){
  const k=p.length/3;
  p.push(x0-.5,y0-.5,0,x1-.5,y0-.5,0,x1-.5,y1-.5,0,x0-.5,y1-.5,0);
  u.push(x0,y0,x1,y0,x1,y1,x0,y1);ix.push(k,k+1,k+2,k,k+2,k+3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeBoundingSphere();return g;
}
async function manifest530(){const r=await fetch(ROOT+'manifest.json');if(!r.ok)throw Error('Impostor manifest HTTP '+r.status);const m=await r.json();if(m.version!==530)throw Error('Invalid impostor manifest');return m;}
export async function prepareImpostors530(T,nature,world,clock,day,weather){
 const m=await manifest530(),loader=new T.TextureLoader(),species={};
 const jobs=await Promise.allSettled(['tree','grass','flower'].map(async name=>{
  const d=m.species[name];
  if(!d||d.file!==name+'.webp'||d.angles!==16||!Number.isFinite(d.framePerHeight)||d.framePerHeight<=0||d.framePerHeight>20||!Array.isArray(d.strips)||d.strips.length<1||d.strips.length>8||!d.strips.every(s=>s.length===4&&s.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&s[0]<s[2]&&s[1]<s[3]))throw Error('Invalid species '+name);
  const map=await loader.loadAsync(ROOT+d.file);
  if(map.image.width!==d.tile*4||map.image.height!==d.tile*4){map.dispose();throw Error('Invalid atlas dimensions '+name);}
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
  const wind={value:.2};
  const material=new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),uAtlas:{value:map},uFramePerHeight:{value:d.framePerHeight},uTime:clock,uWind:wind,uDay:day,uWeather:weather},vertexShader:VERT,fragmentShader:FRAG,side:T.DoubleSide,depthWrite:true,transparent:false,fog:true});
  species[name]={d,map,material,geometry:strips530(T,d.strips),wind};
 }));
 const fail=jobs.find(x=>x.status==='rejected');if(fail){for(const s of Object.values(species)){s.map.dispose();s.material.dispose();s.geometry.dispose();}throw fail.reason;}
 const sources=[];nature.traverse(o=>{if(o.isInstancedMesh)sources.push(o);});
 const garden=[];world.traverse(o=>{if(o.isInstancedMesh&&o.name==='Forest Garden Flowers V530')garden.push(o);});
 const dummy=new T.Object3D(),matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();
 const grassCells=[],stats={version:530,tree:0,grass:0,flower:0,impostorTriangles:0};
 const treeBatches=[];
 function cards(source,name,cap=source.instanceMatrix.count){
  const sp=species[name],mesh=new T.InstancedMesh(sp.geometry,sp.material,cap);
  mesh.name='SWZ V530 '+name+' impostors';mesh.castShadow=false;mesh.receiveShadow=false;
  const box=new T.Box3();let padding=0;
  for(let i=0;i<cap;i++){
   source.getMatrixAt(i,matrix);matrix.decompose(p,q,scale);
   let h=scale.y;
   if(name==='tree')p.y-=h*.5;
   if(name==='flower'&&source.name==='Wildflower stems')p.y-=h*.5;
   if(name==='flower'&&source.name==='Forest Garden Flowers V530'){p.y-=.16;h=.24+(i%7)*.014;}
   dummy.position.copy(p);dummy.rotation.set(0,0,0);dummy.scale.setScalar(Math.max(.01,h));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   box.expandByPoint(p);padding=Math.max(padding,h*(sp.d.framePerHeight+1));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=box.getBoundingSphere(new T.Sphere());mesh.boundingSphere.radius+=padding;
  source.parent.add(mesh);stats[name]+=cap;stats.impostorTriangles+=cap*sp.d.triangles;
  return mesh;
 }
 for(const o of sources){
  if(o.name==='Natural tree trunks'){treeBatches.push(cards(o,'tree'));o.removeFromParent();}
  else if(o.name==='Layered forest canopies'||o.name==='Meadow wildflowers')o.removeFromParent();
  else if(o.name==='Wildflower stems'){cards(o,'flower');o.removeFromParent();}
  else if(o.name==='Wild grass'){
   const far=cards(o,'grass');
   // Parent controls near visibility even if the pre-existing visibility registry updates the mesh.
   const wrapper=new T.Group();wrapper.name='SWZ V530 grass near';o.parent.add(wrapper);wrapper.add(o);
   const center=far.boundingSphere.center.clone();grassCells.push({far,wrapper,center,near:false});wrapper.visible=false;
  }
 }
 for(const o of garden){cards(o,'flower');o.removeFromParent();}
 globalThis.swzImpostor530=stats;console.info('SWZ V5.3 multi-angle impostors',stats);
 let next=-1;
 return {update(camera,t,w){
  for(const s of Object.values(species))s.wind.value=w?.wind??.2;
  if(t<next)return;next=t+.18;
  const cp=camera.position;
  for(const c of grassCells){const dist=Math.hypot(cp.x-c.center.x,cp.z-c.center.z);const near=dist<(c.near?15:12);c.near=near;c.wrapper.visible=near;c.far.visible=!near;}
 }};
}
export async function prepareCloud530(T,mat,source){
 const tex=await new T.TextureLoader().loadAsync(ROOT+'cloud-field.png');
 tex.colorSpace=T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 const a=source.indexOf(' float c0=texture2D(clouds,uv).r;'),b=source.indexOf(' float threshold=',a);
 const old='float edge=texture2D(clouds,uv+sun.xz*0.035).r-c0;';
 if(a<0||b<a||!source.includes(old)){tex.dispose();throw Error('Cloud shader mismatch');}
 const shader=(source.slice(0,a)+' vec3 packed530=texture2D(clouds,uv).rgb;\n float field=packed530.r;\n'+source.slice(b)).replace(old,'float edge=dot(packed530.gb-.5,sun.xz);');
 mat.uniforms.clouds.value=tex;mat.fragmentShader=shader;mat.needsUpdate=true;return true;
}

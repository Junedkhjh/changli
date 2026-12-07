import * as T from 'three';
const SCALES=new Float32Array([1,1,.90,.80,.70]);
const SHADOWS=new Uint8Array([12,6,0,0,0]);
const ERRORS=new Float32Array([.8,1.1,1.5,2,2.8]);

// Quality degradation spends the shadow/geometry budget before resolution.
export class RenderBudget280 {
 constructor(){this.reset();}
 reset(){this.tier=0;this.ema=0;this.bad=0;this.good=0;}
 sample(fps,gpuMs=0){
  if(!Number.isFinite(fps)||fps<=0)return false;
  this.ema=this.ema?this.ema*.65+fps*.35:fps;
  const before=this.tier;
  if(this.ema<52||gpuMs>18){this.bad++;this.good=0;}
  else if(this.ema>=58&&(!gpuMs||gpuMs<13)){this.good++;this.bad=0;}
  else{this.bad=0;this.good=0;}
  if(this.bad>=2){this.tier=Math.min(4,this.tier+1);this.bad=0;}
  if(this.good>=7){this.tier=Math.max(0,this.tier-1);this.good=0;}
  return before!==this.tier;
 }
 get scale(){return SCALES[this.tier];}
 get shadowHz(){return SHADOWS[this.tier];}
}

// Only static, opaque, axis-aligned solid boxes may be occluders.
// Ray segment [camera, corner] against an interior box: slab intersection.
export function blocked280(ox,oy,oz,x,y,z,b){
 let lo=0,hi=.999;
 let d=x-ox;
 if(Math.abs(d)<1e-9){if(ox<b[0]||ox>b[3])return false;}
 else{let a=(b[0]-ox)/d,c=(b[3]-ox)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;}
 d=y-oy;
 if(Math.abs(d)<1e-9){if(oy<b[1]||oy>b[4])return false;}
 else{let a=(b[1]-oy)/d,c=(b[4]-oy)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;}
 d=z-oz;
 if(Math.abs(d)<1e-9){if(oz<b[2]||oz>b[5])return false;}
 else{let a=(b[2]-oz)/d,c=(b[5]-oz)/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;}
 return lo>1e-5&&lo<=hi;
}

// Allocation-free hot loop. Registration and geometry generation are startup only.
// Sphere bounds conservatively cover both levels; LOD error is an estimate, not a certified mesh error.
export class ClusterLOD280 {
 constructor(){
  this.items=[];this.occluders=[];this.center=new T.Vector3();
  this.vp=new T.Matrix4();this.frustum=new T.Frustum();
  this.next=0;this.visible=0;this.reduced=0;this.occluded=0;
  this.enableOcclusion=new URLSearchParams(location.search).get('occ')==='1';
 }
 add(mesh,high,low,{optional=false}={}){
  if(!high.boundingSphere)high.computeBoundingSphere();
  const bound=(mesh.isInstancedMesh?mesh.boundingSphere:high.boundingSphere).clone();
  if(low&&!mesh.isInstancedMesh){if(!low.boundingSphere)low.computeBoundingSphere();bound.union(low.boundingSphere);}
  mesh.updateWorldMatrix(true,false);bound.applyMatrix4(mesh.matrixWorld);
  // Estimate simplification error relative to the local primitive, not batch extent.
  const error=high.boundingSphere.radius*.012*mesh.matrixWorld.getMaxScaleOnAxis();
  this.items.push({mesh,high,low,bound,error,optional,enabled:mesh.visible,reduced:false,hidden:false});
 }
 solidBox(x,y,z,w,h,d){
  if(w<.45||h<.45||d<.12)return;
  const e=.015;
  this.occluders.push(new Float32Array([x-w/2+e,y-h/2+e,z-d/2+e,x+w/2-e,y+h/2-e,z+d/2-e]));
 }
 occludedByBox(s){
  const p=this.center,c=s.center,r=s.radius;
  for(let i=0;i<this.occluders.length;i++){
   const b=this.occluders[i];
   // Do not trust an occluder clipped by the camera near plane.
   const near=this.frustum.planes[5],n=near.normal;
   const minDistance=n.x*(n.x>=0?b[0]:b[3])+n.y*(n.y>=0?b[1]:b[4])+n.z*(n.z>=0?b[2]:b[5])+near.constant;
   if(minDistance<=.02)continue;
   // Entire conservative AABB must be behind ONE convex solid occluder.
   let all=true;
   for(let k=0;k<8;k++){
    if(!blocked280(p.x,p.y,p.z,c.x+(k&1?r:-r),c.y+(k&2?r:-r),c.z+(k&4?r:-r),b)){all=false;break;}
   }
   if(all)return true;
  }
  return false;
 }
 update(camera,now,tier=0,fullQuality=false){
  camera.updateWorldMatrix(true,false);
  this.center.setFromMatrixPosition(camera.matrixWorld);
  this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.frustum.setFromProjectionMatrix(this.vp,T.WebGLCoordinateSystem);
  const focal=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));
  const threshold=ERRORS[tier]??ERRORS[4];
  const doLOD=now>=this.next;
  if(doLOD)this.next=now+.12;
  this.visible=0;this.reduced=0;this.occluded=0;
  for(let i=0;i<this.items.length;i++){
   const a=this.items[i],s=a.bound;
   const inside=this.frustum.intersectsSphere(s);
   const distance=Math.max(.1,this.center.distanceTo(s.center)-s.radius);
   // Refresh visibility every frame so fast camera movement cannot leave stale hidden geometry.
   const tiny=!fullQuality&&a.optional&&distance>16&&2*s.radius*focal/distance<1.2;
   const blocked=this.enableOcclusion&&inside&&!tiny&&a.optional&&this.occludedByBox(s);
   const hide=tiny||blocked;
   if(hide!==a.hidden){a.mesh.visible=a.enabled&&!hide;a.hidden=hide;}
   if(blocked)this.occluded++;
   if(inside&&!hide&&a.enabled){
    this.visible++;
    if(!fullQuality&&a.low&&(doLOD||distance<2)){
     const px=a.error*focal/distance;
     const low=distance>2&&(a.reduced?px<threshold*1.25:px<threshold*.75);
     if(low!==a.reduced){a.mesh.geometry=low?a.low:a.high;a.reduced=low;}
    }
    if(a.reduced)this.reduced++;
   }
   // Main frustum skipping remains native Three.js, including per-pass culling.
  }
 }
}

// Nonblocking GPU timer ring. Never read QUERY_RESULT before availability.
export class GpuTimer280 {
 constructor(gl){
  this.gl=gl;this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  this.slots=[];this.active=-1;this.ms=0;this.age=0;
  if(this.ext)for(let i=0;i<4;i++){const q=gl.createQuery();if(q)this.slots.push({q,pending:false});}
 }
 begin(){
  const g=this.gl,e=this.ext;
  if(!e||g.isContextLost())return;
  if(++this.age>120){this.ms=0;}
  for(let i=0;i<this.slots.length;i++){
   const s=this.slots[i];
   if(s.pending&&g.getQueryParameter(s.q,g.QUERY_RESULT_AVAILABLE)){
    const ns=g.getQueryParameter(s.q,g.QUERY_RESULT);
    if(!g.getParameter(e.GPU_DISJOINT_EXT)){this.ms=this.ms?this.ms*.8+ns/1e6*.2:ns/1e6;this.age=0;}
    else{this.ms=0;}
    s.pending=false;
   }
  }
  // Sample every fourth frame. Avoid conflicts with another timer query.
  this.frame=(this.frame||0)+1;
  if(this.frame%4||g.getQuery(e.TIME_ELAPSED_EXT,g.CURRENT_QUERY))return;
  for(let i=0;i<this.slots.length;i++)if(!this.slots[i].pending){g.beginQuery(e.TIME_ELAPSED_EXT,this.slots[i].q);this.active=i;break;}
 }
 end(){if(this.active<0)return;this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.slots[this.active].pending=true;this.active=-1;}
 dispose(){for(const s of this.slots)this.gl.deleteQuery(s.q);this.slots.length=0;}
}

// Typed-array window; percentile sorting and HUD string generation only at reporting cadence.
export class FrameMetrics280 {
 constructor(){this.samples=new Float32Array(240);this.scratch=new Float32Array(240);this.n=0;this.i=0;this.cpu=0;this.p95=0;}
 add(ms,cpu){this.samples[this.i]=ms;this.i=(this.i+1)%this.samples.length;this.n=Math.min(this.n+1,this.samples.length);this.cpu=this.cpu?this.cpu*.9+cpu*.1:cpu;}
 report(){this.scratch.fill(Infinity);for(let i=0;i<this.n;i++)this.scratch[i]=this.samples[i];this.scratch.sort();this.p95=this.n?this.scratch[Math.ceil(this.n*.95)-1]:0;}
 reset(){this.i=0;this.n=0;this.cpu=0;this.p95=0;}
}

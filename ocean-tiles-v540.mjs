// Lossless spatial partition of the original Blender ocean indices.
const smooth=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
export function oceanFade540(x,z){
 const r=Math.hypot(x,z),a=Math.atan2(z,x+.00001);
 const shore=13.5+1.5*Math.sin(a*3)+1.2*Math.cos(a*5);
 return smooth(7.6,9,r)*(1-smooth(shore-1.2,shore+2.5,r));
}
export function planOcean540(pos,idx,deltaMin,deltaRange,cell=24){
 const n=pos.length/3;
 if(!Number.isInteger(n)||idx.length%3||cell<=0||!Number.isFinite(cell)||deltaMin.length!==3||deltaRange.length!==3||![...deltaMin,...deltaRange].every(Number.isFinite))throw Error('Invalid ocean partition input');
 const fade=new Float32Array(n);
 for(let i=0;i<n;i++)fade[i]=oceanFade540(pos[i*3],pos[i*3+2]);
 const dlo=deltaMin.map((v,d)=>Math.min(0,v,v+deltaRange[d]));
 const dhi=deltaMin.map((v,d)=>Math.max(0,v,v+deltaRange[d]));
 const buckets=new Map();
 function key(i){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;return Math.floor((pos[a]+pos[b]+pos[c])/(3*cell))+'|'+Math.floor((pos[a+2]+pos[b+2]+pos[c+2])/(3*cell));}
 for(let i=0;i<idx.length;i+=3){const k=key(i);let b=buckets.get(k);if(!b){b={key:k,count:0,at:0,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};buckets.set(k,b);}b.count+=3;}
 for(const b of buckets.values())b.indices=new Uint32Array(b.count);
 for(let i=0;i<idx.length;i+=3){const b=buckets.get(key(i));for(let j=0;j<3;j++){
  const v=idx[i+j];b.indices[b.at++]=v;const f=fade[v];
  // Bound every possible interpolated atlas displacement, including zero.
  for(let d=0;d<3;d++){const q=pos[v*3+d];b.lo[d]=Math.min(b.lo[d],q+dlo[d]*f-.025);b.hi[d]=Math.max(b.hi[d],q+dhi[d]*f+.025);}
 }}
 const tiles=[...buckets.values()];
 if(!tiles.length||tiles.reduce((s,b)=>s+b.indices.length,0)!==idx.length)throw Error('Ocean triangles lost');
 return {fade,tiles};
}
export function makeOceanTiles540(T,base,plan){
 const attrs=base.attributes,fade=new T.BufferAttribute(plan.fade,1);
 return plan.tiles.map(b=>{
  const g=new T.BufferGeometry();
  for(const [name,attribute] of Object.entries(attrs))g.setAttribute(name,attribute);
  g.setAttribute('aOceanFade540',fade);g.setIndex(new T.BufferAttribute(b.indices,1));
  g.boundingBox=new T.Box3(new T.Vector3(...b.lo),new T.Vector3(...b.hi));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  return g;
 });
}

// Realistic-water.blend (Blender 3.5): animated Ocean modifier.
// GPU lake approximation; not a baked Blender ocean cache.
const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Ocean V5 anchor mismatch: '+a);return s.replace(a,()=>b);};
export function oceanGeometry500(T){
 // Concentrate geometry within the visible lake, keep the original 118m footprint.
 const g=new T.PlaneGeometry(118,118,80,80),pos=g.attributes.position;
 const warp=v=>{const f=Math.abs(v)/59;return Math.sign(v)*(f<=.75?f/.75*21:21+(f-.75)/.25*38);};
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,warp(pos.getX(i)),warp(pos.getY(i)),0);
 pos.needsUpdate=true;g.computeBoundingSphere();g.boundingSphere.radius+=.3;
 return g;
}
export function oceanVertex500(source){
 source=replace(source,'varying vec3 p;',`varying vec3 p;
 varying vec2 waveSlope500;
 uniform float time,uLakeWind470;
 void wave500(vec2 x,vec2 d,float k,float a,float phase,inout float y,inout vec2 grad){
  float q=k*dot(x,d)-sqrt(9.81*k)*time*.63+phase;
  y+=a*sin(q);
  grad+=a*k*cos(q)*d;
 }`);
 return replace(source,'p=w.xyz;',`vec2 x=w.xz-vec2(0.,2.25);
 float r=length(x),angle=atan(x.y,x.x+.000001);
 float shore=13.5+1.5*sin(angle*3.)+1.2*cos(angle*5.);
 // Lake-safe wave height; taper beside terrace and shore to avoid clipping.
 float fade=smoothstep(7.6,9.0,r)*(1.-smoothstep(shore-1.2,shore+2.5,r));
 float gain=mix(.65,1.15,clamp(uLakeWind470,0.,1.));
 float dy=0.;vec2 grad=vec2(0.);
 wave500(x,vec2(.94,.341174),1.308997,.10,0.,dy,grad);
 wave500(x,vec2(-.43,.902829),1.903996,.055,1.7,dy,grad);
 wave500(x,vec2(.28,-.96),2.73182,.025,3.2,dy,grad);
 w.y+=dy*fade*gain;
 waveSlope500=-grad*fade*gain;
 p=w.xyz;`);
}
export function oceanFragment500(source){
 source=replace(source,'varying vec3 p;','varying vec3 p;\n varying vec2 waveSlope500;');
 // Actual mesh waves supply the broad normals; retain two moving micro-normal layers.
 source=replace(source,` )*0.44;\n\n detail+=slope470(\n  p.xz,2.094395,0.43,flow*0.71\n )*0.34;\n\n detail+=slope470(\n  p.xz,4.188790,0.88,-flow*0.52\n )*0.22;`,` )*0.60;\n\n detail+=slope470(\n  p.xz,2.094395,0.66,-flow*0.71\n )*0.40;`);
 source=replace(source,'vec2(a*0.023,b*0.018)+rings470(p.xz);','waveSlope500+rings470(p.xz);');
 // Fresnel reflectance from source material IOR 1.45, with lake-adapted tint.
 source=replace(source,'float f=0.025+0.975*pow(','float f=0.033736+0.966264*pow(');
 source=replace(source,'vec3(0.020,0.115,0.135),day','vec3(0.012,0.075,0.095),day');
 return source;
}

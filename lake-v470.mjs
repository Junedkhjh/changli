import * as T from 'three';

// CheapWater-inspired normal blending.
// Original normal texture: mqnc/cheapwater, MIT.

export function createLake470(clock,Z,ground,shore){

 const normal={value:new T.DataTexture(
  new Uint8Array([128,128,255,255]),
  1,1,T.RGBAFormat
 )};

 normal.value.needsUpdate=true;

 const rings=Array.from(
  {length:6},
  ()=>new T.Vector4(0,0,-99,0)
 );

 const wind={value:.2},rain={value:0};

 let closed=false;

 const ready=new Promise(resolve=>{
  new T.TextureLoader().load(
   './assets/water470/water_normal.png',
   tex=>{
    if(closed){tex.dispose();resolve(false);return;}

    tex.colorSpace=T.NoColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.minFilter=T.LinearMipmapLinearFilter;

    normal.value.dispose();
    normal.value=tex;
    resolve(true);
   },
   undefined,
   ()=>resolve(false)
  );
 });

 const ray=new T.Raycaster();
 const ndc=new T.Vector2();

 let slot=0,nextRain=0,seed=470;

 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }

 function ripple(x,z,strength){
  rings[slot].set(x,z,clock.value,strength);
  slot=(slot+1)%rings.length;
 }

 function isWater(x,z){
  const dz=z-Z;
  const r=Math.hypot(x,dz);
  const a=Math.atan2(dz,x);

  if(r<8||Math.abs(x)>59||Math.abs(dz)>59)
   return false;

  if(Math.abs(x)<1.65&&dz>7&&dz<20)
   return false;

  return r<shore(a)||ground(x,z)<-.49;
 }

 let detach=()=>{};

 return {
  ready,

  uniforms:{
   uLakeNormal470:normal,
   uLakeRings470:{value:rings},
   uLakeWind470:wind,
   uLakeRain470:rain
  },

  bind(canvas,camera,allowed){
   detach();

   function tap(e){

    if(!e.isPrimary||!allowed())return;

    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height)return;

    ndc.set(
     (e.clientX-b.left)/b.width*2-1,
     1-(e.clientY-b.top)/b.height*2
    );

    camera.updateWorldMatrix(true,false);
    ray.setFromCamera(ndc,camera);

    const o=ray.ray.origin;
    const d=ray.ray.direction;

    if(d.y>=-.001)return;

    const k=(-.47-o.y)/d.y;
    if(k<=0||k>camera.far)return;

    const x=o.x+d.x*k;
    const z=o.z+d.z*k;

    if(isWater(x,z))ripple(x,z,.075);
   }

   canvas.addEventListener(
    'pointerdown',tap,{passive:true}
   );

   detach=()=>canvas.removeEventListener(
    'pointerdown',tap
   );
  },

  update(t,w){
   wind.value=w.wind??.2;
   rain.value=w.rain??0;

   if(rain.value>.08&&t>=nextRain){

    nextRain=t+.65;

    const a=random()*Math.PI*2;
    const r=9+random()*3;

    const x=Math.cos(a)*r;
    const z=Z+Math.sin(a)*r;

    if(isWater(x,z))
     ripple(x,z,.026*rain.value);
   }
  },

  dispose(){
   closed=true;
   detach();
   normal.value.dispose();
  }
 };
}

export function lakeShader470(source){

 const mark='uniform vec3 sun,moon;';

 if(!source.includes(mark))
  throw Error('Lake shader uniform mismatch');

 source=source.replace(mark,mark+`

uniform sampler2D uLakeNormal470;
uniform vec4 uLakeRings470[6];
uniform float uLakeWind470,uLakeRain470;

vec2 slope470(
 vec2 x,float angle,float scale,vec2 flow
){
 float c=cos(angle),s=sin(angle);
 mat2 rot=mat2(c,s,-s,c);

 vec2 n=texture2D(
  uLakeNormal470,rot*x*scale+flow
 ).rg*2.0-1.0;

 return mat2(c,-s,s,c)*n;
}

vec2 rings470(vec2 point){

 vec2 sum=vec2(0.0);

 for(int i=0;i<6;i++){

  vec4 hit=uLakeRings470[i];
  float age=time-hit.z;

  if(age<0.0||age>3.8||hit.w<=0.0)
   continue;

  vec2 q=point-hit.xy;

  float radius=age*1.55;
  float dist2=dot(q,q);

  if(dist2>(radius+0.65)*(radius+0.65))
   continue;

  float dist=sqrt(max(dist2,0.0001));
  float off=dist-radius;

  float band=1.0-smoothstep(
   0.05,0.65,abs(off)
  );

  float fade=(1.0-age/3.8)*
   smoothstep(0.0,0.2,age);

  sum+=q/dist*cos(off*20.0)*band*fade*hit.w;
 }

 return sum;
}
`);

 const pattern=/vec3 n=normalize\(vec3\([^\n]*\)\);/;

 if(!pattern.test(source))
  throw Error('Lake normal mismatch');

 source=source.replace(pattern,`

 vec2 flow=vec2(time*0.024,time*0.012)*
  (0.55+uLakeWind470);

 vec2 detail=slope470(
  p.xz,0.0,0.19,flow
 )*0.44;

 detail+=slope470(
  p.xz,2.094395,0.43,flow*0.71
 )*0.34;

 detail+=slope470(
  p.xz,4.188790,0.88,-flow*0.52
 )*0.22;

 float chop=0.055+
  0.055*uLakeWind470+
  0.04*uLakeRain470;

 vec2 slope=detail*chop+
  vec2(a*0.023,b*0.018)+rings470(p.xz);

 vec3 n=normalize(vec3(slope.x,1.0,slope.y));

`);

 return source.replace(
 'vec3 deep=mix(vec3(0.004,0.014,0.021),vec3(0.025,0.16,0.15),day);',
 `
 vec3 deep=mix(
  vec3(0.004,0.014,0.021),
  vec3(0.020,0.115,0.135),day
 );

 float lakeRadius=length(
  p.xz-vec2(0.0,2.25)
 );

 float bankAngle=atan(p.z-2.25,p.x);

 float shoreRadius=13.5+
  1.5*sin(bankAngle*3.0)+
  1.2*cos(bankAngle*5.0);

 float shallows=smoothstep(
  shoreRadius-2.0,shoreRadius+2.0,lakeRadius
 )*(1.0-smoothstep(
  shoreRadius+3.0,shoreRadius+6.0,lakeRadius
 ));

 deep=mix(
  deep,
  vec3(0.075,0.22,0.19)*mix(0.13,1.0,day),
  shallows*0.65
 );
 `);
}

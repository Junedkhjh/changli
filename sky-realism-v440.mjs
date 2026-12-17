import * as T from 'three';

// Deterministic, startup-only celestial textures. No external assets or per-frame uploads.
function rng440(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const TAU=2*Math.PI;
const RAD=Math.PI/180;
function canvas440(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function texture440(canvas,wrap=false){
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 return t;
}
export function starTexture440(){
 const W=2048,H=1024,c=canvas440(W,H),ctx=c.getContext('2d');
 const r=rng440(44023);
 // Approximate galactic plane in equatorial coordinates, with an irregular dust band.
 const ra=192.86*RAD,dec=27.13*RAD;
 const gx=Math.cos(dec)*Math.cos(ra),gy=Math.sin(dec),gz=Math.cos(dec)*Math.sin(ra);
 const band=canvas440(512,256),b=band.getContext('2d'),im=b.createImageData(512,256);
 const cs=new Float32Array(512),sn=new Float32Array(512);
 for(let x=0;x<512;x++){cs[x]=Math.cos(x/512*TAU);sn[x]=Math.sin(x/512*TAU);}
 for(let y=0;y<256;y++){
  const d=(.5-y/255)*Math.PI,cd=Math.cos(d),sd=Math.sin(d);
  for(let x=0;x<512;x++){
   const gal=cd*(gx*cs[x]+gz*sn[x])+gy*sd;
   const a=x/512*TAU;
   const stripe=Math.exp(-gal*gal*68);
   const lane=1-.61*Math.exp(-Math.pow((gal-.024*Math.sin(a*7))/.032,2));
   const structure=.60+.20*Math.sin(a*9+d*13)+.12*Math.sin(a*31-d*17)+.08*(r()-.5);
   const lum=Math.max(0,stripe*lane*structure);
   const i=(y*512+x)*4;
   im.data[i]=Math.round(27*lum);im.data[i+1]=Math.round(30*lum);im.data[i+2]=Math.round(40*lum);im.data[i+3]=255;
  }
 }
 b.putImageData(im,0,0);ctx.drawImage(band,0,0,W,H);
 const palette=['#d4e2ff','#f0f4ff','#ffffff','#ffe4c4','#ffdeb0'];
 // Uniform sphere, with extra stars concentrated around the galactic plane.
 for(let i=0;i<20000;i++){
  const a=r()*TAU,sd=r()*2-1,d=Math.asin(sd),cd=Math.sqrt(1-sd*sd);
  const gal=cd*(gx*Math.cos(a)+gz*Math.sin(a))+gy*sd;
  if(i>10500&&Math.abs(gal)>.20)continue;
  const x=a/TAU*W,y=(.5-d/Math.PI)*H;
  const brightness=.18+.79*Math.pow(r(),2.8);
  const size=r()>.992?2:1;
  ctx.fillStyle=palette[Math.floor(r()*palette.length)];ctx.globalAlpha=brightness;
  ctx.fillRect(Math.floor(x),Math.floor(y),size,size);
 }
 ctx.globalAlpha=1;
 return texture440(c,true);
}
export function moonTexture440(){
 const c=canvas440(256,256),ctx=c.getContext('2d'),r=rng440(44331),im=ctx.createImageData(256,256);
 // Lunar maria and fine surface noise; artistically generated rather than a lunar atlas.
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=x/128-1,v=y/128-1;
  const maria=Math.exp(-((u+.27)**2*9+(v+.15)**2*6))*.24+Math.exp(-((u-.27)**2*15+(v-.33)**2*11))*.19;
  const n=.075*Math.sin(u*23+Math.sin(v*19))+.04*Math.cos(v*37+u*14)+.075*(r()-.5);
  const q=Math.round(255*Math.max(.30,Math.min(.94,.76-maria+n)));
  const i=(y*256+x)*4;im.data[i]=q;im.data[i+1]=q;im.data[i+2]=Math.min(255,q+4);im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);
 for(let i=0;i<95;i++){
  const x=r()*256,y=r()*256,rad=2+Math.pow(r(),3)*15;
  const grad=ctx.createRadialGradient(x-rad*.16,y-rad*.16,0,x,y,rad);
  grad.addColorStop(0,'rgba(35,38,43,.26)');grad.addColorStop(.73,'rgba(35,38,43,.18)');
  grad.addColorStop(.87,'rgba(245,247,250,.30)');grad.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=grad;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);
 }
 return texture440(c);
}

// Single sky pass: a compact analytic scattering approximation, 3 cloud samples,
// one star map and a moon texture sampled only on the lunar disc.
export const skyFragment440=`
varying vec3 v;
uniform sampler2D clouds,uStars,uMoon440;
uniform vec2 uLat440;
uniform float uSidereal,uDay,uTwilight,uSunVisible,uWeather,time;
uniform vec3 sun,moon;
const float PI440=3.14159265359;
const float TAU440=6.28318530718;
void main(){
 vec3 d=normalize(v);
 float h=max(d.y,0.0);
 float mu=clamp(dot(d,sun),-1.0,1.0);
 float day=clamp(uDay,0.0,1.0);
 float night=1.0-smoothstep(-0.259,-0.087,sun.y);
 float horizon=exp(-h*5.0);
 float rayPhase=0.75*(1.0+mu*mu);
 float mie=0.035/pow(max(0.035,1.0-0.92*mu),1.65);
 vec3 blue=mix(vec3(0.075,0.275,0.64),vec3(0.43,0.64,0.83),horizon);
 vec3 daylight=blue*(0.82+0.18*rayPhase)+vec3(0.18,0.14,0.10)*mie*0.18;
 vec3 nightSky=mix(vec3(0.0008,0.0018,0.006),vec3(0.009,0.014,0.029),horizon);
 float moonAbove=smoothstep(-0.02,0.045,moon.y);
 float moonLit=0.5*(1.0-clamp(dot(sun,moon),-1.0,1.0));
 float lunarDir=max(dot(d,moon),0.0);
 nightSky+=vec3(0.014,0.024,0.045)*moonAbove*moonLit*pow(lunarDir,10.0);
 vec3 col=mix(nightSky,daylight,day);
 float twilight=uTwilight*(0.24+0.76*pow(max(mu,0.0),4.0));
 col+=vec3(0.55,0.135,0.025)*twilight*horizon;
 col+=vec3(0.075,0.027,0.055)*uTwilight*(1.0-horizon)*0.65;
 // Local horizon -> equatorial declination and hour angle, using sidereal time.
 float sinDec=clamp(d.y*uLat440.x-d.z*uLat440.y,-1.0,1.0);
 float ha=atan(-d.x,d.y*uLat440.y+d.z*uLat440.x);
 vec2 starUV=vec2(fract(uSidereal-ha/TAU440),asin(sinDec)/PI440+0.5);
 col+=texture2D(uStars,starUV).rgb*night*smoothstep(0.015,0.18,h)*0.72;
 // Solar and lunar discs must be behind clouds.
 float sunDistance=length(d-sun);
 float sunDisc=1.0-smoothstep(0.0041,0.0053,sunDistance);
 float sunHalo=0.10*exp(-sunDistance*19.0)+0.025*exp(-sunDistance*4.0);
 col+=vec3(1.0,0.77,0.46)*(sunDisc*2.4+sunHalo)*uSunVisible;
 float md=length(d-moon);
 // Slightly enlarged moon for readability; actual illumination follows Sun direction.
 float mr=0.0065;
 if(md<mr*1.10 && moonAbove>0.0){
  vec3 axis=abs(moon.y)>0.98?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0);
  vec3 right=normalize(cross(axis,moon));
  vec3 up=cross(moon,right);
  vec2 q=vec2(dot(d,right),dot(d,up))/mr;
  float rr=dot(q,q);
  vec3 normal=normalize(right*q.x+up*q.y-moon*sqrt(max(0.0,1.0-rr)));
  float lunarLight=max(dot(normal,sun),0.0);
  float albedo=texture2D(uMoon440,q*0.5+0.5).r;
  vec3 surface=vec3(0.82,0.90,1.0)*albedo*(0.025+1.75*lunarLight);
  float mask=(1.0-smoothstep(0.87,1.04,rr))*moonAbove*(1.0-0.76*day);
  col=mix(col,surface,mask);
 }
 // Perspective projected, two-scale cloud deck; a third sample gives lit edges.
 vec2 plane=d.xz/max(0.12,d.y+0.12);
 vec2 uv=plane*0.23+vec2(time*0.0017,time*0.0008);
 float c0=texture2D(clouds,uv).r;
 float c1=texture2D(clouds,uv*2.17+vec2(0.23,-0.17)).r;
 float field=c0*0.81+c1*0.19;
 float threshold=mix(0.68,0.30,uWeather);
 float cloud=smoothstep(threshold-0.06,threshold+0.12,field)*smoothstep(0.0,0.10,h);
 float edge=texture2D(clouds,uv+sun.xz*0.035).r-c0;
 float lit=clamp(0.53+edge*3.0+(1.0-field)*0.33,0.0,1.0);
 vec3 cloudDay=mix(vec3(0.25,0.34,0.45),vec3(0.93,0.96,1.0),lit);
 vec3 cloudNight=mix(vec3(0.005,0.009,0.016),vec3(0.045,0.063,0.095),lit*moonAbove*moonLit);
 vec3 cloudCol=mix(cloudNight,cloudDay,day);
 cloudCol+=vec3(0.48,0.13,0.03)*twilight*lit;
 cloudCol=mix(cloudCol,cloudCol*0.65,uWeather*0.65);
 col=mix(col,cloudCol,clamp(cloud,0.0,1.0));
 gl_FragColor=vec4(max(col,vec3(0.0)),1.0);
 #include <colorspace_fragment>
}`;

// Same single water pass; coherent reflected sky colour and two existing wave scales.
export const waterFragment440=`
varying vec3 p;
uniform float time,uDay,uTwilight,uSunVisible,uWeather;
uniform vec3 sun,moon;
void main(){
 float a=sin(p.x*2.4+p.z*3.1+time*0.7);
 float b=sin(p.x*7.0-p.z*5.1-time*1.3);
 vec3 n=normalize(vec3(a*0.035,1.0,b*0.025));
 vec3 v=normalize(cameraPosition-p);
 vec3 r=reflect(-v,n);
 float h=max(r.y,0.0);
 float horizon=exp(-h*5.0);
 float mu=max(dot(r,sun),0.0);
 float day=clamp(uDay,0.0,1.0);
 vec3 daySky=mix(vec3(0.075,0.275,0.64),vec3(0.43,0.64,0.83),horizon);
 vec3 nightSky=mix(vec3(0.0008,0.0018,0.006),vec3(0.009,0.014,0.029),horizon);
 vec3 sky=mix(nightSky,daySky,day);
 sky+=vec3(0.55,0.135,0.025)*uTwilight*horizon*(0.24+0.76*pow(mu,4.0));
 sky=mix(sky,mix(vec3(0.008,0.013,0.023),vec3(0.34,0.41,0.49),day),uWeather*0.48);
 float f=0.025+0.975*pow(1.0-clamp(dot(n,v),0.0,1.0),5.0);
 vec3 deep=mix(vec3(0.004,0.014,0.021),vec3(0.025,0.16,0.15),day);
 vec3 col=mix(deep,sky,f);
 float sunSpec=pow(mu,88.0)*uSunVisible*(1.0-0.86*uWeather);
 float moonAbove=smoothstep(-0.02,0.045,moon.y);
 float moonLit=0.5*(1.0-clamp(dot(sun,moon),-1.0,1.0));
 float moonSpec=pow(max(dot(r,moon),0.0),95.0)*moonAbove*moonLit*(1.0-day)*(1.0-0.75*uWeather);
 col+=vec3(1.0,0.76,0.42)*sunSpec*0.72+vec3(0.22,0.36,0.58)*moonSpec*0.36;
 col+=(a+b)*0.006*mix(0.10,1.0,day);
 gl_FragColor=vec4(max(col,vec3(0.0)),1.0);
 #include <colorspace_fragment>
}`;

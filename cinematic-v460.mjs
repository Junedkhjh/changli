// V4.6 full-quality graphics preset and real frame-time benchmark.
// All graphics assets are generated once, before gameplay.
export const cinematicEnabled460 = value => value !== 'standard';
export function nativeRatio460(dpr,w,h,limit,vw=limit,vh=limit){
 return Math.min(Math.max(1,dpr||1),limit/Math.max(1,w,h),vw/Math.max(1,w),vh/Math.max(1,h));
}
function replace460(s,a,b){if(!s.includes(a))throw Error('Shader source mismatch: '+a);return s.replace(a,b);}
export function skyHigh460(s){
 // Add a high cirrus layer and more structure to the low cloud deck.
 s=replace460(s,'float field=c0*0.81+c1*0.19;',`float c3=texture2D(clouds,uv*4.31+vec2(-.37,.21)).r;
 float field=c0*.72+c1*.20+c3*.08;`);
 s=replace460(s,'col=mix(col,cloudCol,clamp(cloud,0.0,1.0));',`vec2 highUV=d.xz/max(.16,d.y+.16)*.31+vec2(time*.00047,-time*.00021);
 float highCloud=texture2D(clouds,highUV*1.4).r;
 float cirrus=smoothstep(.58,.82,highCloud)*smoothstep(.04,.35,h)*(.30+.15*uWeather);
 vec3 cirrusColor=mix(vec3(.011,.018,.032),vec3(.83,.90,.98),day);
 cirrusColor+=vec3(.30,.095,.018)*twilight;
 col=mix(col,cirrusColor,cirrus);
 col=mix(col,cloudCol,clamp(cloud,0.0,1.0));`);
 return s;
}
export function waterHigh460(s){
 s=replace460(s,'vec3 n=normalize(vec3(a*0.035,1.0,b*0.025));',`float c=sin(p.x*13.6+p.z*10.9+time*2.4);
 float e=sin(p.x*21.3-p.z*18.4-time*3.1);
 vec3 n=normalize(vec3(a*.035+c*.009+e*.004,1.0,b*.025+e*.009-c*.005));`);
 s=replace460(s,'float sunSpec=pow(mu,88.0)*uSunVisible*(1.0-0.86*uWeather);',`float sunSpec=(pow(mu,120.0)*.78+pow(mu,24.0)*.22)*uSunVisible*(1.0-.86*uWeather);`);
 s=replace460(s,'col+=(a+b)*0.006*mix(0.10,1.0,day);',`float ripple=.5+.5*sin(p.x*17.0+p.z*12.0+time*1.9+c*.6);
 col+=(a+b)*.006*mix(.10,1.0,day);
 col+=vec3(.012,.026,.027)*ripple*day*(1.0-f)*.65;`);
 return s;
}
// Tiled terrain micro-detail: color and tangent-space normal textures, not extra geometry passes.
export function groundMaps460(T,size=1024){
 const h=new Float32Array(size*size), mask=size-1;
 let seed=46023;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function grid(n){const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=rand();return a;}
 const g1=grid(16),g2=grid(64),g3=grid(256);
 function noise(g,n,x,y){
  const xx=x*n/size,yy=y*n/size,ix=Math.floor(xx),iy=Math.floor(yy),m=n-1;
  let u=xx-ix,v=yy-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=g[(iy&m)*n+(ix&m)],b=g[(iy&m)*n+((ix+1)&m)];
  const c=g[((iy+1)&m)*n+(ix&m)],d=g[((iy+1)&m)*n+((ix+1)&m)];
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)h[y*size+x]=.48*noise(g1,16,x,y)+.32*noise(g2,64,x,y)+.16*noise(g3,256,x,y)+.04*rand();
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(color.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const q=h[y*size+x],i=(y*size+x)*4;
  const k=.88+.23*q; color[i]=Math.round(217*k);color[i+1]=Math.round(223*k);color[i+2]=Math.round(205*k);color[i+3]=255;
  const dx=(h[y*size+((x+1)&mask)]-h[y*size+((x-1)&mask)])*2.1;
  const dy=(h[((y+1)&mask)*size+x]-h[((y-1)&mask)*size+x])*2.1;
  const z=1/Math.hypot(dx,dy,1);
  normal[i]=Math.round(127.5*(1-dx*z));normal[i+1]=Math.round(127.5*(1-dy*z));normal[i+2]=Math.round(127.5*(1+z));normal[i+3]=255;
 }
 function texture(data,srgb){const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;}
 return {map:texture(color,true),normalMap:texture(normal,false)};
}
// Apply only to static world batches. Wind-animated leaves retain existing shading
// without mismatched static shadow silhouettes. Hero/robot materials are untouched.
export function enhanceStatic460(root){
 root.traverse(o=>{
  if(!o.isMesh)return;
  const n=o.name;
  const arch=n==='Instanced architecture'||n.startsWith('Spatial batch ');
  const rigid=arch||n==='Natural tree trunks'||n==='Natural rocks';
  if(rigid){o.castShadow=true;o.receiveShadow=true;}
  if(n==='V460 terrain'||n==='Layered forest canopies'||n==='Wild grass'||n==='Wild bushes'||n==='Meadow wildflowers'||n==='Wildflower stems')o.receiveShadow=true;
 });
}
export function setAnisotropy460(root,renderer){
 const max=renderer.capabilities.getMaxAnisotropy();
 const seen=new Set();
 root.traverse(o=>{
  if(!o.isMesh)return;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  for(const m of mats){if(!m)continue;for(const t of [m.map,m.normalMap,m.roughnessMap,m.aoMap]){
   if(!t||seen.has(t))continue;seen.add(t);
   if(t.generateMipmaps&&t.anisotropy<max){t.anisotropy=max;t.needsUpdate=true;}
  }}
 });
}
export class Benchmark460{
 constructor(seconds=30,warm=5){this.duration=seconds*1000;this.warm=warm*1000;this.samples=new Float64Array(16384);this.reset();}
 reset(){this.start=-1;this.last=-1;this.n=0;this.frames=0;this.elapsed=0;this.peak=0;this.hitches=0;this.done=false;this.result=null;}
 update(now,active){
  if(this.done)return false;
  if(!active){this.reset();return false;}
  if(this.start<0){this.start=now;return false;}
  if(now-this.start<this.warm)return false;
  if(this.last<0){this.last=now;return false;}
  const dt=now-this.last;this.last=now;
  if(!Number.isFinite(dt)||dt<=0)return false;
  this.elapsed+=dt;this.frames++;if(dt>50)this.hitches++;this.peak=Math.max(this.peak,dt);
  if(this.n<this.samples.length)this.samples[this.n++]=dt;
  if(this.elapsed<this.duration)return false;
  const sorted=this.samples.slice(0,this.n).sort(),p=q=>sorted[Math.max(0,Math.ceil(q*sorted.length)-1)];
  this.result={seconds:this.elapsed/1000,fps:this.frames*1000/this.elapsed,p95:p(.95),p99:p(.99),peak:this.peak,hitches:this.hitches,frames:this.frames};this.done=true;return true;
 }
}
export function makeBenchmarkHUD460(enabled,high,renderer){
 if(!enabled)return null;
 const el=document.createElement('div');el.id='benchmark460';el.setAttribute('role','status');
 el.style.cssText='position:fixed;right:10px;bottom:12px;z-index:9;max-width:78vw;padding:7px 9px;border-radius:8px;background:#0c111de8;color:#e4efff;font:11px/1.5 system-ui;white-space:pre-line;pointer-events:none;';
 el.textContent=(high?'CINEMATIC':'STANDARD')+' • benchmark starts after entry';document.body.append(el);
 const bench=new Benchmark460();let lastUI=-1;
 return {reset(){if(!bench.done){bench.reset();lastUI=-1;}},update(now,active,gpu){
  if(bench.done)return;
  const completed=bench.update(now,active);if(!active||(!completed&&now-lastUI<1000))return;lastUI=now;
  if(bench.done){const r=bench.result;el.textContent=`${high?'CINEMATIC':'STANDARD'} • ${r.seconds.toFixed(1)}s RESULT\n${r.fps.toFixed(1)} FPS | P95 ${r.p95.toFixed(1)} ms\nP99 ${r.p99.toFixed(1)} ms | peak ${r.peak.toFixed(1)} ms\n>50 ms frames: ${r.hitches} | ${renderer.domElement.width}×${renderer.domElement.height}\nGPU ~${gpu>0?gpu.toFixed(1)+' ms':'n/a'} (latest sample)`;globalThis.swzBenchmark460={...r,high,width:renderer.domElement.width,height:renderer.domElement.height,gpu};}
  else{el.textContent=`${high?'CINEMATIC':'STANDARD'} • ${bench.last<0?'warming up…':`${Math.min(30,Math.floor(bench.elapsed/1000))}/30 sec`}\n${renderer.domElement.width}×${renderer.domElement.height} | keep the same camera route`;}
 },dispose(){el.remove();}};
}

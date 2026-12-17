// SWZ Console Runtime — quality-preserving browser scheduling and asset preparation.
export function parseTarget450(value){
 return value==='native'?0:value==='60'?60:30;
}
export class FrameGate450{
 constructor(target=30){this.target=target;this.period=target?1000/target:0;this.reset();}
 reset(){this.next=-1;this.last=-1;this.lastRAF=-1;this.refreshMs=0;this.skipped=0;}
 accept(now){
  if(!Number.isFinite(now))return false;
  if(this.lastRAF>=0){
   const gap=now-this.lastRAF;
   if(gap>0&&gap<40)this.refreshMs=this.refreshMs?this.refreshMs*.94+gap*.06:gap;
  }
  this.lastRAF=now;
  // Skip complete frames, not pixels. Never issue catch-up renders.
  const tolerance=Math.min(1.5,this.period*.09);
  if(!this.period){
   this.last=now;
   return true;
  }

  if(this.next<0||now-this.last>this.period*4){
   this.next=now+this.period;
   this.last=now;
   return true;
  }

  if(now+tolerance<this.next){
   this.skipped++;
   return false;
  }

  this.next+=this.period*Math.max(
   1,Math.floor(
    (now+tolerance-this.next)/this.period
   )+1
  );

  this.last=now;
  return true;
 }
 get refreshHz(){return this.refreshMs>0?Math.round(1000/this.refreshMs):0;}
}
// Startup/zone asset registry. Loading occurs only when explicitly requested, not in rAF.
// Failed entries can be retried; simultaneous requests for the same asset share one promise.
export class AssetRegistry450{
 constructor(concurrency=2){this.limit=Math.max(1,concurrency|0);this.active=0;this.entries=new Map();this.queue=[];this.closed=false;}
 register(id,load,priority=0){
  if(this.closed||this.entries.has(id)||typeof load!=='function')throw Error('Invalid asset registration: '+id);
  this.entries.set(id,{id,load,priority,state:'idle',value:undefined,promise:null,resolve:null,reject:null});
 }
 request(id){
  const e=this.entries.get(id);
  if(!e||this.closed)return Promise.reject(Error('Unknown/closed asset: '+id));
  if(e.state==='ready'||e.state==='queued'||e.state==='loading')return e.promise;
  e.state='queued';e.promise=new Promise((resolve,reject)=>{e.resolve=resolve;e.reject=reject;});
  this.queue.push(e);this.queue.sort((a,b)=>b.priority-a.priority);this.pump();return e.promise;
 }
 async prepare(ids){return Promise.allSettled(ids.map(id=>this.request(id)));}
 // Use on a zone transition or an idle task, not on each render.
 hint(ids){return this.prepare(ids);}
 pump(){
  while(!this.closed&&this.active<this.limit&&this.queue.length){
   const e=this.queue.shift();e.state='loading';this.active++;
   Promise.resolve().then(e.load).then(value=>{
    if(value===false)throw Error('Asset not ready: '+e.id);
    e.state='ready';e.value=value;e.resolve(value);
   }).catch(error=>{e.state='failed';e.reject(error);}).finally(()=>{this.active--;this.pump();});
  }
 }
 close(){this.closed=true;for(const e of this.queue){e.state='failed';e.reject(Error('Asset registry closed'));}this.queue.length=0;}
}
const COMMON450=['Stand1','Walk_F','Stand1_Turn_L90D','Stand1_Turn_R90D','Stop_Walk_L','Stop_Walk_R','Sit_M_Start','Sit_Stand','Sit_M_End'];
export class ConsoleRuntime450{
 constructor(renderer,hud,options={}){
  this.renderer=renderer;this.hud=hud;this.gate=new FrameGate450(parseTarget450(options.target));
  this.assets=new AssetRegistry450(2);this.warmState='not started';this.bound=0;this.pending=0;this.failed=0;
  const caps=renderer.capabilities||{};
  this.profile={maxTexture:caps.maxTextureSize||0,textureUnits:caps.maxTextures||0,threads:globalThis.navigator?.hardwareConcurrency||0};
 }
 reset(){this.gate.reset();}
 accept(now){return this.gate.accept(now);}
 async prepare({scene,camera,mixer,clips,assetIds=[],warm,status=()=>{}}){
  status('Console engine · preparing world assets…');
  let timer;
  const jobs=this.assets.prepare(assetIds);
  let settled;
  try{settled=await Promise.race([jobs,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),30000);})]);}
  finally{clearTimeout(timer);}
  this.pending=settled?0:assetIds.length;
  this.failed=settled?settled.filter(x=>x.status==='rejected').length:0;
  // Late resources are allowed to finish without blocking guest entry forever.
  if(!settled)jobs.then(results=>{this.pending=0;this.failed=results.filter(x=>x.status==='rejected').length;});
  status('Console engine · preparing native animations…');
  for(const name of COMMON450){
   if(clips[name]){mixer.clipAction(clips[name]);this.bound++;}
  }
  status('Console engine · compiling shaders and uploading textures…');
  this.warmState='running';
  try{if(warm){await warm(this.renderer,scene,camera);this.warmState='complete';}else this.warmState='disabled';}
  catch(error){this.warmState='fallback';console.warn('Console shader warm-up fallback',error);}
  this.reset();
 }
 report(now,pacer,visibility,gpuMs){
  const before=pacer.started;
  pacer.end(now,this.renderer,visibility,gpuMs);
  if(before===pacer.started)return;
  const target=this.gate.target?this.gate.target+' CAP':'NATIVE';
  this.hud.textContent+=' | '+target;
  const p=this.profile;
  this.hud.title+=` | Console runtime | Display callback ~${this.gate.refreshHz||'?'} Hz | Target ${target} | Skipped callbacks ${this.gate.skipped} | Warm-up ${this.warmState} | Animation actions ${this.bound} | Asset pending ${this.pending} / failed ${this.failed} | Max texture ${p.maxTexture} | CPU logical threads ${p.threads}`;
 }
 dispose(){this.assets.close();this.reset();}
}

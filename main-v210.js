import {ApexPulsePipeline} from './apex-pulse.mjs';
import {
 BodyPerformance230,
 lipFrame230,
 voiceClock230,
 voiceDuration230
} from './performance-v230.mjs?v=430';
import {applyFaceRender,faceDay,faceNight} from './material-render-v210.js?v=413';
import * as T from 'three';
import {StaticVisibility430,FramePacer430,warmScene430} from './render-optimizer-v430.mjs?v=540';
import {ConsoleRuntime450} from './console-runtime-v450.mjs?v=491';
import {cinematicEnabled460,nativeRatio460,setAnisotropy460,makeBenchmarkHUD460} from './cinematic-v460.mjs?v=460';
const highGraphics460=cinematicEnabled460(new URLSearchParams(location.search).get('graphics'));
 import {Explorer410}
 from './exploration-v410.mjs?v=530';
import {WorldAudio400} from './world-v400.mjs?v=430';

const sound400=new WorldAudio400();
import {makeKTX270} from './render-v270.mjs';
import {GpuTimer280,FrameMetrics280} from './render-v280.mjs?v=420';
import {FNCP290,FrameGovernor290,warmFNCP290} from './render-fncp290.mjs?v=400';
import {gazeInto,touchAim,MobileBudget,rootInto,frameDelta} from './performance-v180.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadModel190} from './model-loader-v190.mjs';
import {initVoice190,speak200 as speak190,stopVoice200 as stopVoice190,voiceBusy220} from './voice-v210.mjs?v=431';
import {initAI200,chat200,cancelChat200,aiEnabled200,currentTopic210,aiStatus200} from './ai-v210.mjs?v=431';
import {Director,resolve} from './director-v160.mjs';import {Atmosphere,TopicMemory,damp} from './continuity.mjs';import {courtyard} from './environment-v240.js?v=540';import {ease,angle,turns,chooseStop,travelSpeed} from './native-motion.mjs';
const $=s=>document.querySelector(s),director=new Director(),atmos=new Atmosphere();let storage;try{storage=localStorage}catch{}const memory=new TopicMemory(storage);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.06,75);camera.position.set(0,1.28,4.55);camera.lookAt(0,1.15,0);const base=new T.Group();scene.add(base);const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.enabled=false;$('#stage').append(renderer.domElement);let canvas=renderer.domElement;
const ambient=new T.HemisphereLight(0xffeee9,0x8793a5,1.18);scene.add(ambient);function light(c,i,x,y,z){let o=new T.DirectionalLight(c,i);o.position.set(x,y,z);scene.add(o);return o;}let key=light(0xffe8d6,1.45,3,5,6);const rim=light(0xffb777,.7,-4,3,-2),fill=light(0xc5d6ff,.55,3,2,-4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;key.shadow.camera.near=.1;key.shadow.camera.far=30;key.shadow.radius=2;key.target.position.set(0,0,1.2);scene.add(key.target);key.shadow.normalBias=.012;key.shadow.bias=-.0002;const env=courtyard(scene,highGraphics460);

 const floorReady480=env.prepareFloor480(renderer);
 const bridgeReady490=env.world410.prepareBridge490(renderer);

 env.bindLake470(canvas,camera,()=>
  ready&&entered&&!cinema&&$('#panel').hidden
 );
if(highGraphics460){
 key.shadow.camera.left=key.shadow.camera.bottom=-9;
 key.shadow.camera.right=key.shadow.camera.top=9;
 key.shadow.camera.far=45;
 key.shadow.camera.updateProjectionMatrix();
 setAnisotropy460(env.cacheRoot,renderer);
}

 const explorer410=new Explorer410(
  scene,camera,canvas,env.world410
 );
const ktx270=makeKTX270(renderer);
let compressedReady450=null;
if(new URLSearchParams(location.search).get('ktx')==='1'){
 compressedReady450=env.useCompressedClouds(ktx270).then(()=>true,e=>{console.warn('Using original cloud texture',e);return false;});
}if(typeof env!=='function'||typeof env.setDetail!=='function'||typeof env.setClock!=='function')throw new Error('Environment module mismatch — extract the full V1.8 package');
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;let ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64);grad.addColorStop(0,'rgba(0,0,0,.36)');grad.addColorStop(.45,'rgba(0,0,0,.19)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);let shadow=new T.Mesh(new T.PlaneGeometry(1.25,1.05),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.014;scene.add(shadow);shadow.visible=false;
const SCALE=1.12, chair={x:0,z:-1.65};let model=null,mixer=null,clips={},meta={},current=null,mode='loading',ready=false,entered=false,voice=false,speaking=false,serial=0,t=0,phase=null,queue=[],pos={x:0,z:2.25,h:0},nextWorld=8,speech=null,act=null,actionStart=0,actionEnd=0,manual=false,sceneTime=0,subtitleTimer=0,voiceEpoch=0,faceMeshes=[],head=null,face={},look={x:0,y:0,tx:0,ty:0,until:0},blinkAt=2,blinkStart=-100,blinkDuration=.18,quality='ultrafixed',ratio=1;
const budget=new MobileBudget();const adaptive270=new FrameGovernor290();let shadowAt=-100;const isUltra=()=>quality==='ultra'||quality==='ultrafixed';
let closeView=false,wide=false,landscapeRequested=false,layoutFov=42,frameTarget=new T.Vector3(0,1.15,0),viewPos=new T.Vector3(0,1.28,4.55),targetFov=42;
let orbit240=0;
function layout(){let aspect=innerWidth/Math.max(1,innerHeight); // retain portrait, widen enough for side travel; landscape fits a whole terrace
 targetFov=aspect>=1? (wide?50:42):Math.min(54,Math.max(42,2*Math.atan(.36/aspect)*180/Math.PI));if(wide)targetFov=Math.min(72,targetFov+12);const angle240=orbit240*Math.PI/2;
    const radius240=wide?5.8:4.0;
    viewPos.set(
      Math.sin(angle240)*radius240,
      wide?2.65:1.60,
      2.25+Math.cos(angle240)*radius240
    );
    frameTarget.set(0,wide?.92:1.10,2.25);}
function resize(){renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);camera.aspect=innerWidth/Math.max(1,innerHeight);layout();camera.updateProjectionMatrix();}
const gl=renderer.getContext(),renderLimit=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||2048;
const viewport460=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
const gpuDiagnostic430=new URLSearchParams(location.search).get('gpu')==='1';
const gpu280=gpuDiagnostic430?new GpuTimer280(gl):null;
const visibility430=new StaticVisibility430(env.cacheRoot,env.clusterStats.occluders,new URLSearchParams(location.search).get('occ')!=='0');
if(new URLSearchParams(location.search).get('opt540')!=='0'){
 env.forestReady520.then(()=>{const removed=visibility430.pruneDetached540(env.cacheRoot);console.info('V5.4 removed stale visibility entries',removed);});
}
const pacer430=new FramePacer430($('#fps'));
const query290=new URLSearchParams(location.search);

 const shadowInterval491=
  query290.get('shadowfps')==='full'?0:1/15;
const console450=new ConsoleRuntime450(renderer,$('#fps'),{target:query290.get('consolefps')});
const bench460=makeBenchmarkHUD460(query290.get('bench')==='1',highGraphics460,renderer);
console450.assets.register('robot',()=>explorer410.robotReady430,10);
console450.assets.register('clouds',()=>env.cloudReady450,9);
console450.assets.register(
  'lake-normal',()=>env.lakeReady470,9
 );

 console450.assets.register('forest520',()=>env.forestReady520,8);
 const startupAssets450=[
  'robot','clouds','lake-normal','forest520'
 ];
if(compressedReady450){console450.assets.register('compressed-clouds',()=>compressedReady450,8);startupAssets450.push('compressed-clouds');}
const apexEnabled=false;

const fncp290=new FNCP290(
 renderer,'off'
);

const apex=apexEnabled?new ApexPulsePipeline(renderer,{
 targetFps:60,
 maxDpr:Math.min(devicePixelRatio||1,2),
 minDpr:.65,
 cullDistance:140
}):null;

const apexMeshes=[];
const apexScratch={
 camDir:new T.Vector3(),
 delta:new T.Vector3()
};
// Aggregate every pass, rather than reporting just the last foreground pass.
renderer.info.autoReset=false;
function baseQualityCap270(q){if(q==='ultrafixed')q='ultra';const budget=q==='ultra'?1650000:q==='high'?1725000:q==='low'?480000:750000;const limit=renderLimit;return Math.max(.4,Math.min(devicePixelRatio||1,q==='ultra'?2.1:q==='low'?.85:q==='high'?2.0:1.25,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)),limit/Math.max(1,innerWidth,innerHeight)));}

function qualityCap(q){
 return highGraphics460?nativeRatio460(devicePixelRatio||1,innerWidth,innerHeight,renderLimit,viewport460[0],viewport460[1]):baseQualityCap270(q);
}

function applyBudget270(){
 // Monitor performance without reducing quality.
}

function setShadows(enabled,size=1024){renderer.shadowMap.enabled=enabled;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;shadowAt=-100;const n=Math.min(size,renderer.capabilities.maxTextureSize);if(key.shadow.mapSize.x!==n){key.shadow.map?.dispose();key.shadow.map=null;key.shadow.mapSize.set(n,n);}key.shadow.needsUpdate=true;shadow.visible=ready&&entered;}
function setQuality(q){fncp290.invalidate();quality='high';budget.reset();adaptive270.reset();ratio=qualityCap(quality);setShadows(!fncp290.enabled&&(quality==='high'||isUltra()),highGraphics460?2048:isUltra()?1536:1024);env.setDetail(isUltra()?2:quality==='low'?0:1);env.setReflectionHz(budget.reflectionHz);env.setReflectionSize(budget.reflectionSize);renderer.toneMappingExposure=isUltra()?1.03:1.00;resize();}setQuality('high');let resizeID;addEventListener('resize',()=>{clearTimeout(resizeID);resizeID=setTimeout(()=>{ratio=qualityCap(quality);resize();env.invalidateReflection()},120)});
const faceAim=new T.Vector3(),faceCam=new T.Vector3(),smoothAim=new T.Vector3(0,1.15,0),front=new T.Vector3();

let camDist260=2.75;

function cameraStep(dt){

 const exploring=explorer410.update(
  dt,
  ready&&entered&&!cinema,
  !$('#panel').hidden,
  pos,
  world?.night??0
 );

 if(exploring){

  const oldHUD=document.getElementById('cam260');

  if(oldHUD)oldHUD.hidden=true;

  return;
 }

 const hud=document.getElementById('cam260');

 if(hud)hud.hidden=!(
  ready&&entered&&!cinema&&$('#panel').hidden
 );

 const k=1-Math.exp(-dt*7);

 let dest=viewPos;
 let aim=frameTarget;
 let fov=targetFov;

 if(ready&&entered){

  const clamp=T.MathUtils.clamp;

  let yaw=orbit240*Math.PI/2;

  yaw=Math.atan2(
   Math.sin(yaw),Math.cos(yaw)
  );

  // Keep camera in front of throne.
  if(Math.abs(pos.x)<1.1&&pos.z<-.6){
   yaw=clamp(yaw,-1.15,1.15);
  }

  if(head)head.getWorldPosition(faceAim);
  else faceAim.set(pos.x,1.5,pos.z);

  const hy=faceAim.y;

  const d=closeView?.85:
   wide?5.2:camDist260;

  if(closeView){

   faceAim.y+=.018;
   fov=38;

  }else{

   const blend=clamp((3-d)/2,0,1);

   faceAim.set(
    pos.x,
    T.MathUtils.lerp(hy*.60,hy*.88,blend),
    pos.z
   );

   fov=wide?49:42;
  }

  faceCam.set(
   faceAim.x+Math.sin(yaw)*d,
   faceAim.y+(closeView?.025:.16*d),
   faceAim.z+Math.cos(yaw)*d
  );

  faceCam.y=Math.max(.65,faceCam.y);

  // Keep camera within platform bounds.
  const dx=faceCam.x;
  const dz=faceCam.z-2.25;
  const radius=Math.hypot(dx,dz);

  if(radius>6.8){
   faceCam.x=dx*6.8/radius;
   faceCam.z=2.25+dz*6.8/radius;
  }

  dest=faceCam;
  aim=faceAim;
 }

 camera.position.lerp(dest,k);
 smoothAim.lerp(aim,k);

 camera.lookAt(smoothAim);

 layoutFov+=(fov-layoutFov)*k;

 if(Math.abs(camera.fov-layoutFov)>.015){
  camera.fov=layoutFov;
  camera.updateProjectionMatrix();
 }
}

async function rotateMode(){if(landscapeRequested){landscapeRequested=false;try{screen.orientation?.unlock?.();if(document.fullscreenElement)await document.exitFullscreen()}catch{}$('#rotate').textContent='Rotate · landscape';return;}landscapeRequested=true;try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();if(!screen.orientation?.lock)throw Error('Orientation lock unsupported');await screen.orientation.lock('landscape');$('#rotate').textContent='Exit rotate';}catch{landscapeRequested=false;$('#rotate').textContent='Rotate · landscape';notice('Turn your phone sideways; enable auto-rotate if needed.');}layout();}
function notice(text){$('#subtitle').textContent=text;$('#subtitle').hidden=false;clearTimeout(subtitleTimer);subtitleTimer=setTimeout(()=>$('#subtitle').hidden=true,4500);}
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){landscapeRequested=false;$('#rotate').textContent='Rotate · landscape';try{screen.orientation?.unlock?.()}catch{}}resize()});
function dispose(o){const seen=new Set();o.traverse(n=>{if(n.geometry&&!seen.has(n.geometry)){seen.add(n.geometry);n.geometry.dispose();}for(let m of (Array.isArray(n.material)?n.material:[n.material]))if(m&&!seen.has(m)){seen.add(m);for(let v of Object.values(m))if(v?.isTexture&&!seen.has(v)){seen.add(v);v.dispose()}m.dispose()}})}
const fadingActions=new Array(16).fill(null),fadeEnds=new Float64Array(16);let fadeCount=0;function retireFades(){for(let i=fadeCount-1;i>=0;i--){if(mixer.time>=fadeEnds[i]){if(fadingActions[i]!==current?.action)fadingActions[i].stop();fadeCount--;fadingActions[i]=fadingActions[fadeCount];fadeEnds[i]=fadeEnds[fadeCount];fadingActions[fadeCount]=null;}}}function cancelRetirement(a){for(let i=fadeCount-1;i>=0;i--)if(fadingActions[i]===a){fadeCount--;fadingActions[i]=fadingActions[fadeCount];fadeEnds[i]=fadeEnds[fadeCount];fadingActions[fadeCount]=null;}}
function play(name,{loop=false,rate=1,fade=.23}={}){if(!clips[name])name='Stand1';if(!clips[name])return;const prev=current;let a=mixer.clipAction(clips[name]);if(prev?.action===a&&loop)return prev; cancelRetirement(a);a.reset();a.enabled=true;a.setEffectiveWeight(1);a.setEffectiveTimeScale(rate);a.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);a.clampWhenFinished=!loop;a.play();if(prev&&prev.action!==a){a.fadeIn(fade);prev.action.fadeOut(fade);cancelRetirement(prev.action);if(fadeCount<16){fadingActions[fadeCount]=prev.action;fadeEnds[fadeCount++]=mixer.time+fade+.04;}}current={name,action:a,rate,duration:clips[name].duration,loop};return current;}
function idle(){phase=null;mode='idle';play('Stand1',{loop:true});nextWorld=t+7+Math.random()*11;}
function beginTurn(delta){let name=delta>0?'Stand1_Turn_L90D':'Stand1_Turn_R90D';let a=play(name,{fade:.18});if(!a)return;phase={kind:'turn',start:t,h:pos.h,delta,duration:a.duration};mode='turn';}
function turnTo(h){return turns(pos.h,h).map(delta=>({kind:'turn',delta}));}
function next(){let task=queue.shift();if(!task){idle();return;}if(task.kind==='turn'){beginTurn(task.delta);return}if(task.kind==='walk'){
  let dx=task.x-pos.x,dz=task.z-pos.z,len=Math.hypot(dx,dz);if(len<.03){next();return;}let rate=.8+Math.random()*.07,stop=chooseStop(meta,len,SCALE),stopLen=stop?.length||0;let speed=travelSpeed(meta.Walk_F,SCALE,rate);let a=play('Walk_F',{loop:true,rate});phase={kind:'walk',start:t,duration:Math.max(.08,(len-stopLen)/speed),fromX:pos.x,fromZ:pos.z,x:task.x,z:task.z,dx:dx/len,dz:dz/len,dist:len-stopLen,stop};mode='walk';return;}
 if(task.kind==='face'){let tr=turnTo(task.heading);queue.unshift(...tr);next();return;}
 if(task.kind==='sit'){let a=play('Sit_M_Start',{fade:.32});phase={kind:'sit',start:t,duration:a.duration,fromX:pos.x,fromZ:pos.z};mode='sit';return;}
 if(task.kind==='seated'){let a=play('Sit_Stand',{loop:true,fade:.25});phase={kind:'seated',start:t,duration:throneHold242?1000000:10+Math.random()*9};mode='seated';return;}
 if(task.kind==='rise'){let a=play('Sit_M_End',{fade:.25});phase={kind:'rise',start:t,duration:a.duration,fromX:pos.x,fromZ:pos.z};mode='rise';return;}
}

const throne243={
 approachZ:.74,
 seatZ:-.02
};

function safeWalk243(x,z){
 return {
  x:Math.max(-3.2,Math.min(3.2,x)),
  z:Math.max(
   chair.z+throne243.approachZ,
   Math.min(5.0,z)
  )
 };
}

function route(
  x,z,endHeading=null,outdoor=false
 ){

  if(phase||!ready)return false;

  if(!outdoor){

   const safe=safeWalk243(x,z);

   x=safe.x;
   z=safe.z;
  }

  const outside=pos.z>8.5;
  const points=[];

  if(outside&&!outdoor){

   points.push(
    [0,21.75],[0,9.35],[0,5.5]
   );

  }else if(outdoor&&!outside){

   points.push(
    [0,5.5],[0,9.35],[0,21.75]
   );
  }

  points.push([x,z]);

  let px=pos.x,pz=pos.z,h=pos.h;

  queue=[];

  for(const [nx,nz] of points){

   const dx=nx-px,dz=nz-pz;

   if(Math.hypot(dx,dz)<.15)continue;

   const heading=Math.atan2(dx,dz);

   queue.push(
    ...turns(h,heading).map(delta=>({
     kind:'turn',delta
    })),
    {kind:'walk',x:nx,z:nz}
   );

   px=nx;
   pz=nz;
   h=heading;
  }

  if(endHeading!==null){
   queue.push({
    kind:'face',heading:endHeading
   });
  }

  if(!queue.length)return false;
  next();
  return true;
 }

 function chairVisit(){

 if(pos.z>8.5&&!phase){

  if(throneHold242)command242='sit';

  route(0,2.25,0);
  return;
 }
 
if(phase)return;let x=chair.x,z=chair.z+throne243.approachZ,dx=x-pos.x,dz=z-pos.z,h=Math.atan2(dx,dz);if(Math.hypot(dx,dz)<.13){queue=[{kind:'face',heading:0},{kind:'sit'},{kind:'seated'},{kind:'rise'}];}else queue=[...turnTo(h),{kind:'walk',x,z},{kind:'face',heading:0},{kind:'sit'},{kind:'seated'},{kind:'rise'}];next();}
const rootScratch=new Float64Array(4);
function updateWorld(){if(!phase)return;let p=phase,u=Math.min(1,(t-p.start)/Math.max(.001,p.duration));if(p.kind==='turn'){let curve=rootInto(meta[current.name],u*p.duration,rootScratch)[3],end=meta[current.name].root.at(-1)[4];pos.h=p.h+p.delta*(Math.abs(end)>.01?curve/end:ease(u));if(u>=1){pos.h=p.h+p.delta;next()}}
 else if(p.kind==='walk'){let d=p.dist*u;pos.x=p.fromX+p.dx*d;pos.z=p.fromZ+p.dz*d;if(u>=1){if(p.stop){let a=play(p.stop.name,{fade:.19});phase={kind:'stop',start:t,duration:a.duration,fromX:pos.x,fromZ:pos.z,x:p.x,z:p.z};mode='stop'}else{pos.x=p.x;pos.z=p.z;next()}}}
 else if(p.kind==='stop'){let v=rootInto(meta[current.name],u*p.duration,rootScratch),end=meta[current.name].root.at(-1)[3];let q=Math.abs(end)>.01?v[2]/end:ease(u);pos.x=p.fromX+(p.x-p.fromX)*q;pos.z=p.fromZ+(p.z-p.fromZ)*q;if(u>=1){pos.x=p.x;pos.z=p.z;next()}}
 else if(p.kind==='sit'){
let q=ease(Math.max(0,Math.min(1,(u-.05)/.95)));

pos.x=p.fromX+(chair.x-p.fromX)*q;

pos.z=p.fromZ+
 (((chair.z+throne243.seatZ))-p.fromZ)*q;
if(u>=1)next()}
 else if(p.kind==='seated'){if(u>=1)next()}
 else if(p.kind==='rise'){let v=rootInto(meta[current.name],u*p.duration,rootScratch);let c=Math.cos(pos.h),sn=Math.sin(pos.h),x=(v[0]*c+v[2]*sn)*SCALE,z=(-v[0]*sn+v[2]*c)*SCALE;
pos.x=p.fromX+x;

const target=chair.z+throne243.approachZ;
const correction=target-p.fromZ-.4*SCALE;

pos.z=p.fromZ+z+correction*ease(u);

if(u>=1){
 pos.z=target;
 next();
}
}
 else if(p.kind==='clip'){if(u>=1){manual=false;idle()}}}
const rand=(a,b)=>a+Math.random()*(b-a);let lastIdle=[],recentPlaces=[],nextLook=2;
function authoredIdle(){let opts=['Stand1_Action01','Stand1_Action02','Stand1_Action03','Ui_Nature_Loop'].filter(x=>!lastIdle.includes(x));let name=opts[Math.floor(Math.random()*opts.length)]||'Stand1_Action01';lastIdle.push(name);if(lastIdle.length>2)lastIdle.shift();let a=play(name,{fade:.35});phase={kind:'clip',start:t,duration:a.duration};mode='authored idle';}

let chatWaiting220=false;
let movement220='stay';


// SWZ V2.4.2 DIRECT COMMAND ENGINE

let command242=null;
let throneHold242=false;

function resetCommand242(){
 command242=null;
 throneHold242=false;
}

function understand242(text){

 let x=String(text).toLowerCase()
  .replace(/[,.!?।]/g,' ')
  .replace(/\s+/g,' ')
  .trim();

 x=x.replace(/^(hey )?changli\s*/,'')
    .replace(/^please\s+/,'')
    .replace(/\s+please$/,'')
    .trim();

 if(/^(sit|sit down|sit on the throne|take a seat|baith jao|beth jao|beht jao|baitho|betho|throne par baith jao|throne pe beth jao|बैठ जाओ|बैठो)$/.test(x)){
  return 'sit';
 }

 if(/^(come|come here|come closer|come forward|walk towards me|aage aao|aage ao|age aao|paas aao|mere paas aao|idhar aao|आगे आओ|पास आओ)$/.test(x)){
  return 'come';
 }

 if(/^(stand|stand up|get up|khadi ho jao|khade ho jao|uth jao|उठ जाओ|खड़ी हो जाओ)$/.test(x)){
  return 'stand';
 }

 if(/^(go back|move back|go to the center|piche jao|peeche jao|wapas jao|पीछे जाओ)$/.test(x)){
  return 'back';
 }

 return null;
}

function executeCommand242(cmd){
 


 command242=cmd;
 movement220='stay';
 speech=null;

 stopVoice190();

 director.queue=null;
 director.active=null;
 director.lastInput=director.t;
 director.nextVoice=director.t+90;

 const replies={
  sit:'Very well. I shall take a seat.',
  come:'Of course. I will come closer.',
  stand:'Certainly.',
  back:'I shall return to the center.'
 };

 say(replies[cmd],'input');

 aiStatus200('Movement command accepted');
}

function processCommand242(){

 if(!command242)return false;

 const cmd=command242;

 // Sitting command while already seated.
 if(cmd==='sit'&&phase?.kind==='seated'){

  throneHold242=true;
  phase.duration=1000000;
  command242=null;

  return true;
 }

 // Rise naturally before moving.
 if(cmd!=='sit'&&phase?.kind==='seated'){

  throneHold242=false;

  phase.duration=Math.min(
   phase.duration,
   t-phase.start+.9
  );

  return true;
 }

 // Finish native movement transitions.
 if(phase)return true;

 command242=null;

 if(cmd==='sit'){

  throneHold242=true;
  chairVisit();

 }else{

  throneHold242=false;

  if(cmd==='come'){

   const angle=orbit240*Math.PI/2;

   const x=Math.sin(angle)*1.35;
 const z=2.25+Math.cos(angle)*1.35;
 const facing=angle;
 if(!route(x,z,facing)){
    queue=[{
     kind:'face',
     heading:facing
    }];
    next();
   }

  }else if(cmd==='back'){

   route(0,2.25,0);

  }else if(cmd==='stand'){

   idle();

  }
 }

 return true;
}

let nextRobotTurn413=0;

function robotHeading413(){

 if(!entered||cinema||!explorer410.mode){
  return null;
 }

 const dx=explorer410.x-pos.x;
 const dz=explorer410.z-pos.z;

 const distance=Math.hypot(dx,dz);

 if(distance>8||distance<.35)return null;

 return angle(pos.h,Math.atan2(dx,dz));
}

function schedule(){

 if(processCommand242())return;

 if(throneHold242&&phase?.kind==='seated')
  return;


  if(chatWaiting220||voiceBusy220())return;

  if(!phase&&!speech&&movement220!=='stay'){
    const target=movement220;
    movement220='stay';

    if(target==='lake'){
      route(0,2.25,0);
    }else if(target==='terrace'){
      route(.65,.88,0);
    }else if(target==='rest'){
      chairVisit();
    }
    return;
  }
const robotYaw413=robotHeading413();

 if(!phase&&!speech&&!speaking&&mode==='idle'&&
    robotYaw413!==null&&Math.abs(robotYaw413)>.85&&
    t>nextRobotTurn413){

  nextRobotTurn413=t+4;

  queue=turns(pos.h,pos.h+robotYaw413)
   .map(delta=>({kind:'turn',delta}));

  if(queue.length){
   next();
   return;
  }
 }

 if(phase||t<nextWorld||speech||speaking||director.active?.text||director.queue?.text)return;

 if(pos.z>8.5){
  route(0,2.25,0);
  return;
 }

 if(explorer410.mode&&Math.random()<.30){
  if(route(0,25.25,0,true))return;
 }

 let r=Math.random();

 if(r<.49)authoredIdle();else if(r<.88){let choices=[{x:0,z:2.25},{x:.40,z:-.20},{x:-.28,z:.45},{x:.68,z:.88},{x:-.57,z:1.25},{x:.85,z:-.48}].map((p,i)=>({...p,i})).filter(p=>Math.hypot(p.x-pos.x,p.z-pos.z)>.7&&!recentPlaces.includes(p.i));let p=choices[Math.floor(Math.random()*choices.length)];if(p){recentPlaces.push(p.i);if(recentPlaces.length>3)recentPlaces.shift();let h=Math.random()<.28?0:Math.round(rand(-1.6,1.6)*2)/2;route(p.x,p.z,h)}else{recentPlaces=[];nextWorld=t+5;}}else{chairVisit()}}
function attention(){if(t<nextLook)return;nextLook=t+rand(2.6,7.0);if(t<look.until||phase?.kind==='walk'||phase?.kind==='turn')return;const direct=Math.random()<.28;look.tx=direct?0:rand(-.8,.8);look.ty=direct?0:rand(-.35,.5);look.until=t+rand(1.1,3.4);}
function say(text,kind){if(!text)return;$('#subtitle').textContent=text;$('#subtitle').hidden=false;clearTimeout(subtitleTimer);subtitleTimer=setTimeout(()=>$('#subtitle').hidden=true,Math.max(3800,text.length*70));if(!voice)return;speak190(text,kind,v=>{
 speaking=v;

 if(v&&act){
  actionStart=t;
  actionEnd=t+Math.max(
   2,voiceDuration230()||act.duration||3
  );
 }
 });}
function setVoice190(on){voice=!!on;if(!on){stopVoice190();speaking=false;}}
let cinema=null;
function overlay190(show,done=()=>{}){const el=$('#entry');el.hidden=false;if(!el.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){el.hidden=!show;done();return;}const a=el.animate(show?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{duration:650,easing:'ease-in-out'});a.onfinish=()=>{if(!show)el.hidden=true;done();};}
function enter190(){if(!ready||entered||cinema)return;resetCommand242();entered=true;cinema='entry';$('#enter').disabled=true;$('#menu').disabled=true;$('#panel').hidden=true;voice=true;director.proactive=true;director.quiet=false;base.visible=true;shadow.visible=true;queue=[];phase=null;closeView=false;$('#faceview').textContent='Face close-up';pos={x:0,z:-.45,h:0};base.position.set(pos.x,0,pos.z);base.rotation.y=0;shadow.position.set(pos.x,.014,pos.z);idle();route(0,2.25,0);overlay190(false);say('Welcome to the golden sanctuary.','entry');}
function exit190(){if(!entered||!ready||cinema)return;resetCommand242();cancelChat200();cinema='exit-wait';$('#menu').disabled=true;$('#panel').hidden=true;closeView=false;$('#faceview').textContent='Face close-up';speech=null;say('Until our paths cross again.','exit');}
function cinemaStep190(){if(cinema==='entry'&&!phase){cinema=null;$('#menu').disabled=false;nextWorld=t+8;return;}
 if(cinema==='exit-wait'){if(phase?.kind==='seated')phase.duration=Math.min(phase.duration,t-phase.start+.6);if(phase)return;cinema='exit-walk';if(!route(0,-.45,Math.PI))finishExit190();return;}
 if(cinema==='exit-walk'&&!phase)finishExit190();}
function finishExit190(){cinema='exit-fade';entered=false;idle();$('#enter').disabled=true;$('#subtitle').hidden=true;overlay190(true,()=>{base.visible=false;shadow.visible=false;cinema=null;$('#enter').disabled=false;$('#menu').disabled=false;});}
const faceBindings=[];const tempQ=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),ex=new T.Euler();
const headQ400=new T.Quaternion();
let headBone400=null;

function headOffset(pitch,yaw,roll){
 if(!head)return;

 headQ400.copy(head.quaternion);
 headBone400=head; // parent-space additive offset after authored mixer sampling
 base.getWorldQuaternion(tempQ);q2.setFromEuler(ex.set(pitch,yaw,roll,'YXZ'));tempQ.multiply(q2).multiply(base.getWorldQuaternion(q3).invert());head.parent.getWorldQuaternion(q2);q3.copy(q2).invert();tempQ.premultiply(q3).multiply(q2);head.quaternion.premultiply(tempQ);}
let bodyPerformance230=null;
 let lipEnergy230=0;
 function facial(dt){let state=act?.state||'neutral',a=act?.action||'',p=Math.max(0,Math.min(1,(t-actionStart)/Math.max(.01,actionEnd-actionStart))),en=ease(p/.2)*ease((1-p)/.25);if(t>=blinkAt){blinkStart=t;blinkDuration=rand(.13,.23);blinkAt=t+rand(2.7,6.8)}const blinkP=(t-blinkStart)/blinkDuration;

 let b=blinkP<0||blinkP>1?0:
  blinkP<.42
   ?T.MathUtils.smoothstep(blinkP,0,.42)
   :1-T.MathUtils.smoothstep(blinkP,.42,1);
 let tx=t<look.until?look.tx:
  .055*Math.sin(t*.63);

 let ty=t<look.until?look.ty:
  .035*Math.sin(t*.41);

 const robotAngle413=robotHeading413();
 const robotSeen413=robotAngle413!==null;

 if(robotSeen413){

  tx=T.MathUtils.clamp(robotAngle413/.8,-1,1);

  ty=T.MathUtils.clamp(
   (explorer410.y+1.3-base.position.y-1.4)*.7,
   -.65,.65
  );
 }

 look.x=damp(look.x,tx,dt,.18);look.y=damp(look.y,ty,dt,.18);let happy=(state==='amused'||state==='greet'||state==='delighted')?en:0,ann=(state==='annoyed'||state==='skeptical')?en:0,sad=state==='concerned'?en:0,surprise=(state==='surprise'||state==='alert')?en:0;
 const facialBlend=1-Math.exp(-dt/.12);
 face.E_Close=damp(face.E_Close||0,b,dt,.025);
 face.E_Smile_R=(face.E_Smile_R||0)+((happy*.2*(1-b))-(face.E_Smile_R||0))*facialBlend;
 face.E_Smile_L=(face.E_Smile_L||0)+((happy*.2*(1-b))-(face.E_Smile_L||0))*facialBlend;
 face.E_Anger=(face.E_Anger||0)+((ann*.28*(1-b))-(face.E_Anger||0))*facialBlend;
 face.E_Sad=(face.E_Sad||0)+((sad*.25*(1-b))-(face.E_Sad||0))*facialBlend;
 face.B_Anger=(face.B_Anger||0)+((ann*.45)-(face.B_Anger||0))*facialBlend;
 face.B_Happy=(face.B_Happy||0)+((happy*.34)-(face.B_Happy||0))*facialBlend;
 face.B_Sad=(face.B_Sad||0)+((sad*.42)-(face.B_Sad||0))*facialBlend;
 face.B_Up_Add=(face.B_Up_Add||0)+((surprise*.55)-(face.B_Up_Add||0))*facialBlend;
 face.M_Smile_R=(face.M_Smile_R||0)+((happy*.7)-(face.M_Smile_R||0))*facialBlend;
 face.M_Smile_L=(face.M_Smile_L||0)+((happy*.65)-(face.M_Smile_L||0))*facialBlend;
 face.M_Anger=(face.M_Anger||0)+((ann*.18)-(face.M_Anger||0))*facialBlend;
 face.M_OpenSmall=(face.M_OpenSmall||0)+((surprise*.25)-(face.M_OpenSmall||0))*facialBlend;

 const lips=lipFrame230(speaking);
 lipEnergy230=lips.energy;

 const blend=1-Math.exp(-dt/.055);

 for(const k of ['Aa','I','O','E','U']){
  face[k]=(face[k]||0)+
   (lips[k]-(face[k]||0))*blend;
 }
 gazeInto(look.x,look.y,Math.max(b,face.E_Close||0),face);for(let j=0;j<faceBindings.length;j++){const binding=faceBindings[j];const value=face[binding.name]||0;if(binding.values[binding.index]!==value)binding.values[binding.index]=value;}
 if(mode==='idle'||mode==='seated'){
 let pitch=look.y*-.12,yaw=look.x*(robotSeen413 ? .62 : .26),roll=.015*Math.sin(t*.73);if(a==='nod'||a==='listen')pitch+=Math.sin(p*Math.PI*4)*.15*en;if(a==='headShake'||a==='dismiss')yaw+=Math.sin(p*Math.PI*5)*.24*en;if(a==='think'||a==='ponder'||a==='curiousTilt'){roll+=.11*en;pitch+=.06*en;}headOffset(pitch,yaw,roll);}}
function preview(name){if(!ready||phase)return;if(name==='chair'){chairVisit();return}if(name==='walk-demo'){route(pos.z>.6?.2:0,pos.z>.6?-.28:2.25,0);return}if(!clips[name])return;if(name.includes('Turn_')){queue=[];beginTurn(name.includes('_L')?Math.PI/2:-Math.PI/2);return;}if(name==='Sit_M_Start'||name==='Sit_Stand'||name==='Sit_M_End'){chairVisit();return;}let a=play(name,{fade:.25});phase={kind:'clip',start:t,duration:a.duration};mode='preview';manual=true;}
async function load(){let id=++serial;ready=false;$('#loading').hidden=false;$('#reloadmodel').hidden=true;try{const metaJob450=fetch('./assets/clips.json',{cache:'no-cache',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(45000)}:{})}).then(r=>{if(!r.ok)throw Error('Missing clips.json');return r.json();});
 const modelJob450=loadModel190(new GLTFLoader().setKTX2Loader(ktx270));
 const [metaResult450,modelResult450]=await Promise.allSettled([metaJob450,modelJob450]);
 if(metaResult450.status==='rejected'||modelResult450.status==='rejected'){
  if(modelResult450.status==='fulfilled')dispose(modelResult450.value.scene);
  throw metaResult450.status==='rejected'?metaResult450.reason:modelResult450.reason;
 }
 const md=metaResult450.value,gltf=modelResult450.value;if(id!==serial){dispose(gltf.scene);return;}if(model){fadeCount=0;fadingActions.fill(null);mixer.stopAllAction();mixer.uncacheRoot(model);base.remove(model);dispose(model)}model=gltf.scene;meta=md;model.scale.setScalar(SCALE);base.add(model);faceMeshes=[];faceBindings.length=0;head=null;model.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true; // animation bounds differ from bind pose
 }if(o.isMesh){for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(!m)continue;if(m.map){m.map.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());m.map.minFilter=T.LinearMipmapLinearFilter;}if(m.normalMap)m.normalMap.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());if(m.name==='Face'){m.roughness=.66;m.emissive.setRGB(.012,.008,.006);m.emissiveMap=m.map;}else if(m.name==='Eye'){m.roughness=.24;m.emissive.setRGB(.022,.017,.010);m.emissiveMap=m.map;}else if(['Bangs','Hair'].includes(m.name)){m.roughness=.48;}else{m.roughness=.65;}applyFaceRender(m);m.needsUpdate=true;}}if(o.morphTargetDictionary){faceMeshes.push(o);for(const [name,index] of Object.entries(o.morphTargetDictionary))faceBindings.push({name,index,values:o.morphTargetInfluences});}if(o.name==='Bip001Head')head=o;});bodyPerformance230=
 new BodyPerformance230(T,model,base);
 
  mixer=new T.AnimationMixer(model);clips=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));if(!clips.Stand1||!clips.Walk_F||!clips.Stand1_Turn_L90D)throw Error('Required animation clips missing');pos={x:0,z:2.25,h:0};base.position.set(pos.x,0,pos.z);shadow.position.set(pos.x,.014,pos.z);$('#loadtext').textContent=
  'Preparing original 4K PBR floor...';

 const floorStatus480=await floorReady480;

 $('#loadtext').textContent='Preparing original wooden bridge…';
 const bridgeStatus490=await bridgeReady490;
 console.log(bridgeStatus490);
 await console450.prepare({
  scene,camera,mixer,clips,assetIds:startupAssets450,
  warm:query290.get('warm')!=='0'?warmScene430:null,
  status:message=>{$('#loadtext').textContent=message;}
 });
 if(id!==serial)return;
 fncp290.invalidate();ready=true;base.visible=false;shadow.visible=false;idle();$('#loading').hidden=true;$('#reloadmodel').hidden=true;$('#entry').hidden=false;$('#riginfo').textContent=`V2.1 · Fixed mobile / autonomous NPC · ${gltf.animations.length} authored clips · ${faceMeshes.length} facial mesh groups. Original character: Kuro Games · unofficial project. | ${floorStatus480}`;}catch(e){console.error(e);ready=false;$('#loadtext').textContent='Could not prepare character: '+e.message;$('#reloadmodel').hidden=false;}}

$('#worldangle240').onclick=()=>{
 orbit240=(orbit240+1)%4;
 closeView=false;
 wide=true;
 $('#faceview').textContent='Face close-up';
 $('#view').textContent='Normal view';
 $('#worldangle240').textContent=
  'World angle · '+orbit240*90+'°';
 layout();
 $('#panel').hidden=true;
};


function cameraNormal260(){
 closeView=false;
 wide=false;
 $('#faceview').textContent='Face close-up';
 $('#view').textContent='Expanded view';
}

function rotate260(delta){

 let yaw=orbit240*Math.PI/2+delta;

 yaw=Math.atan2(
  Math.sin(yaw),Math.cos(yaw)
 );

 if(Math.abs(pos.x)<1.1&&pos.z<-.6)
  yaw=T.MathUtils.clamp(yaw,-1.15,1.15);

 orbit240=yaw/(Math.PI/2);
}

$('#camLeft260').onclick=()=>{
 rotate260(-Math.PI/6);
};

$('#camRight260').onclick=()=>{
 rotate260(Math.PI/6);
};

$('#camNear260').onclick=()=>{
 const old=closeView?.85:wide?5.2:camDist260;
 cameraNormal260();
 camDist260=Math.max(1.1,old-.45);
};

$('#camFar260').onclick=()=>{
 const old=closeView?.85:wide?5.2:camDist260;
 cameraNormal260();
 camDist260=Math.min(5.8,old+.45);
};

$('#camFace260').onclick=()=>{
 const active=closeView;
 cameraNormal260();

 closeView=!active;

 if(closeView){
  orbit240=pos.h/(Math.PI/2);
 }else{
  camDist260=2.75;
 }
};

$('#camHD260').textContent='FULL';
$('#camHD260').onclick=()=>{
 $('#camHD260').textContent='FULL';
};

initVoice190();initAI200();
env.setClock('auto');director.proactive=true;$('#stopspeech').onclick=()=>{stopVoice190();speaking=false;speech=null;};$('#reloadmodel').onclick=()=>location.reload();$('#enter').onclick=enter190;$('#exit').onclick=exit190;$('#menu').onclick=()=>{const p=$('#panel');p.hidden=!p.hidden;if(!p.hidden)p.scrollTop=0;};$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Fullscreen is not available in this browser.')}};$('#rotate').onclick=rotateMode;$('#view').onclick=()=>{closeView=false;$('#faceview').textContent='Face close-up';wide=!wide;$('#view').textContent=wide?'Normal view':'Expanded view';layout()};$('#faceview').onclick=()=>{closeView=!closeView;$('#faceview').textContent=closeView?'Exit close-up':'Face close-up';$('#panel').hidden=true;};

$('#chat').onsubmit=async event=>{
  event.preventDefault();

  if(!entered||cinema||
     $('#chat button').disabled||
     chatWaiting220)return;

  const text=$('#msg').value.trim();
  if(!text)return;

  const cmd242=understand242(text);

  if(cmd242){

   $('#msg').value='';
   $('#panel').hidden=true;

   executeCommand242(cmd242);

   return;
  }

  $('#msg').value='';
  $('#panel').hidden=true;

  chatWaiting220=true;
  movement220='stay';
  speech=null;

  stopVoice190();
  director.queue=null;
  director.active=null;

  director.request('thinking','ponder');
  notice('Thinking…');

  try {
    const result=await chat200(text);

    if(result===undefined||!entered||cinema)
      return;

    if(!result){
      notice(
 $('#aistatus').textContent ||
 'Unable to reply. Please try again.'
);
      return;
    }

    director.queue=null;

    const event=director.start({
      ...resolve(result.mood,result.gesture),
      text:result.reply,
      kind:'input'
    });

    act=event;
    actionStart=t;
    actionEnd=t+event.duration;

    atmos.event(event.state);

    director.lastInput=director.t;
    director.nextVoice=director.t+90;

    movement220=result.movement;

    // Dialogue does not wait for walking to finish.
    say(result.reply,'input');

  }finally{
    chatWaiting220=false;
  }
};


const projectedHead=new T.Vector3();function aimTouch(e,seconds){const r=canvas.getBoundingClientRect();let hx=r.width*.5,hy=r.height*.45;if(head){head.getWorldPosition(projectedHead);projectedHead.project(camera);hx=(projectedHead.x*.5+.5)*r.width;hy=(.5-projectedHead.y*.5)*r.height;}const g=touchAim(e.clientX-r.left,e.clientY-r.top,hx,hy,r.width,r.height);look.tx=g.x;look.ty=g.y;look.until=t+seconds;}
let lastTap=-10;canvas.addEventListener('pointerdown',e=>{if(explorer410.mode||!entered||!ready||cinema)return;aimTouch(e,2.3);let repeat=t-lastTap<.65;lastTap=t;if(!repeat&&!phase)director.request('curious','listen');});let lastMove=0;canvas.addEventListener('pointermove',e=>{if(explorer410.mode||!entered||!ready||cinema||e.timeStamp-lastMove<50)return;lastMove=e.timeStamp;if(e.buttons)aimTouch(e,1.3);});
let topicNext=0,autoTopic='';const logicArgs={busy:false,topic:'',speechBusy:false};const fpsEl=$('#fps');const debug280=new URLSearchParams(location.search).get('perf')==='1';let prev=performance.now(),stat=prev,count=0,slow=0,fast=0,logicAcc=0,lightAcc=0,maxFrame=0,hitches=0;let world=null;
function logic(dt){logicArgs.busy=!!phase;if(t>=topicNext){autoTopic=currentTopic210();topicNext=t+30;}logicArgs.topic=autoTopic==='coding'||autoTopic==='editing'?'creative projects':autoTopic;logicArgs.speechBusy=speaking||voiceBusy220()||chatWaiting220;const ev=director.step(dt,logicArgs);if(ev){if(ev.walk){nextWorld=Math.min(nextWorld,t)}else{act=ev;actionStart=t;actionEnd=t+ev.duration;atmos.event(ev.state);if(ev.text)speech={text:ev.text,at:t+.35}}}schedule();attention();}
function lights(world){
 const w=world.weather||{cloud:0,flash:0};
 const d=world.day*(1-w.cloud*.35);faceDay.value=d;faceNight.value=world.night??0;const lamp=d>.12?world.sun:world.moon;if(highGraphics460){
 const sx=explorer410.mode?explorer410.x:pos.x;
 const sz=explorer410.mode?explorer410.z:pos.z;
 const sy=env.world410.surface(sx,sz)??0;
 key.target.position.set(sx,sy,sz);
 key.position.set(sx+lamp.x*16,sy+Math.max(.85,lamp.y*16),sz+lamp.z*16);
}else key.position.set(lamp.x*9,Math.max(.85,lamp.y*9),1.2+lamp.z*9);const warmth=1-T.MathUtils.smoothstep(world.sun.y,.08,.55);key.intensity=.08+2.13*d+(w.flash||0);key.color.setRGB(.68+.32*d,.78+.18*d-.20*warmth*d,1-.38*warmth*d);ambient.intensity=.21+.76*d;ambient.color.setRGB(.60+.40*d,.73+.24*d,1);ambient.groundColor.setRGB(.25+.28*d,.31+.24*d,.42+.16*d);rim.position.set(-lamp.x*5,3,-lamp.z*5);rim.intensity=.15+1.33*d;rim.color.setRGB(.70+.30*d,.78+.10*d,1-.34*d);fill.intensity=.10+.41*d;}
const pose430={action:'idle',state:'neutral',elapsed:0,duration:3,clock:-1,energy:0,active:false};
function frame(now){requestAnimationFrame(frame);
 if(document.hidden||!ready){console450.reset();pacer430.reset();logicAcc=lightAcc=0;return;}
 if(!console450.accept(now))return;
 const dt=pacer430.begin(now);
 if(ready&&entered){t+=dt;updateWorld();cinemaStep190();if(!cinema&&entered){logicAcc+=dt;if(logicAcc>=.1){logic(logicAcc);logicAcc=0;}if(speech&&t>=speech.at){say(speech.text);speech=null}}const npcGround410=
  env.world410.surface(pos.x,pos.z)??0;

 base.position.set(
  pos.x,npcGround410,pos.z
 );

 base.rotation.y=pos.h;

 shadow.position.set(
  pos.x,npcGround410+.014,pos.z
 );}
 if(ready&&entered){
 
  bodyPerformance230?.restore();

 if(headBone400===head&&head){
  head.quaternion.copy(headQ400);
 }

 headBone400=null;

 mixer.update(dt);

 if(fadeCount)retireFades();

 facial(dt);
  

 const clock230=voiceClock230();

 pose430.action=act?.action;pose430.state=act?.state;
 pose430.elapsed=Math.max(0,t-actionStart);
 pose430.duration=clock230>=0?Math.max(1.2,voiceDuration230()):Math.max(1.2,actionEnd-actionStart);
 pose430.clock=clock230;pose430.energy=lipEnergy230;
 pose430.active=!!act&&mode==='idle'&&!phase&&(speaking||t<actionEnd);
 bodyPerformance230?.apply(pose430);

 if(bodyPerformance230&&!cinema&&
   (mode==='idle'||mode==='seated')){

  const rig=bodyPerformance230;

  base.getWorldQuaternion(rig.baseQ);

  const breath=Math.sin(t*Math.PI*2/4.3);

  rig.rotate(
   rig.bones.spine,1,0,0,
   breath*.011
  );

  rig.rotate(
   rig.bones.spine,0,0,1,
   Math.sin(t*.37)*.007
  );
 }
 }
 sceneTime+=dt;lightAcc+=dt;if(lightAcc>=.05||!world){atmos.step(lightAcc);world=env(lightAcc,sceneTime,atmos.light);lights(world);lightAcc=0;}
env.animateWater(sceneTime);



cameraStep(dt);

 try{
  sound400.step(
   camera,pos,world,entered,mode,speaking
  );
 }catch{}

 env.updateLOD(camera,sceneTime,0);
 visibility430.update(camera);
 if(renderer.shadowMap.enabled&&(sceneTime-shadowAt>=(highGraphics460?shadowInterval491:1/12)-0.0001)){renderer.shadowMap.needsUpdate=true;shadowAt=sceneTime;}
 if(gpu280)gpu280.begin();
 renderer.info.reset();
 try{renderer.render(scene,camera);}finally{if(gpu280)gpu280.end();}
 console450.report(now,pacer430,visibility430,gpu280?.ms??0);
 bench460?.update(now,entered&&!cinema,gpu280?.ms??0);
}
document.addEventListener('click',()=>{
  if(entered)sound400.unlock();
 });

 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)sound400.pause();
  else if(entered&&sound400.ctx)sound400.unlock();
 });

 addEventListener('pagehide',()=>sound400.pause());

 document.addEventListener('visibilitychange',()=>{console450.reset();pacer430.reset();bench460?.reset();logicAcc=lightAcc=0;if(document.hidden){stopVoice190();speaking=false;}});requestAnimationFrame(frame);load();addEventListener('pagehide',()=>{clearTimeout(resizeID);clearTimeout(subtitleTimer);stopVoice190()});addEventListener('pagehide',e=>{if(!e.persisted){env.disposeLake470();bench460?.dispose();console450.dispose();visibility430.dispose();fncp290.dispose();gpu280?.dispose();}});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fncp290.invalidate();$('#loading').hidden=false;$('#loadtext').textContent='Graphics context lost. Reload the page.'});

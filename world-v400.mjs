import * as T from 'three';

const TAU=Math.PI*2;
const mix=T.MathUtils.lerp;
const clamp=T.MathUtils.clamp;

function random400(seed){
 return ()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
}

// DYNAMIC WEATHER ENGINE

const profiles=[
 {name:'Clear',cloud:.08,rain:0,snow:0,wind:.20,fog:.009},
 {name:'Snowfall',cloud:.45,rain:0,snow:1,wind:.35,fog:.015},
 {name:'Rain',cloud:.78,rain:.8,snow:0,wind:.55,fog:.019},
 {name:'Thunderstorm',cloud:1,rain:1,snow:0,wind:.92,fog:.024},
 {name:'Misty morning',cloud:.62,rain:0,snow:0,wind:.15,fog:.035}
];

export function weather400(now){
 const seconds=now.getTime()/1000;
 const slot=Math.floor(seconds/300);
 const index=((slot%5)+5)%5;
 const a=profiles[(index+4)%5];
 const b=profiles[index];

 const f=T.MathUtils.smoothstep(
  seconds%300,0,40
 );

 const w={name:b.name};

 for(const k of ['cloud','rain','snow','wind','fog']){
  w[k]=mix(a[k],b[k],f);
 }

 const pulse=seconds%23;

 w.flash=index===3
  ?Math.max(0,1-pulse/.6)*.18
  :0;

 return w;
}

// STARS AND MILKY WAY TEXTURE

export function starTexture400(){
 const canvas=document.createElement('canvas');
 canvas.width=1024;
 canvas.height=512;

 const c=canvas.getContext('2d');
 const rand=random400(4400);

 c.fillStyle='#000000';
 c.fillRect(0,0,1024,512);

 for(let x=0;x<1024;x++){

  const y=256+Math.sin(x/1024*TAU)*100;

  const g=c.createLinearGradient(
   0,y-38,0,y+38
  );

  g.addColorStop(0,'rgba(0,0,0,0)');
  g.addColorStop(.5,'rgba(90,85,130,.24)');
  g.addColorStop(1,'rgba(0,0,0,0)');

  c.fillStyle=g;
  c.fillRect(x,y-38,1,76);
 }

 for(let i=0;i<6500;i++){

  const x=rand()*1024;
  let y=rand()*512;

  if(i>3000){
   y=256+Math.sin(x/1024*TAU)*100
    +(rand()-.5)*85;
  }

  const alpha=.12+Math.pow(rand(),3)*.88;

  c.fillStyle=`rgba(215,230,255,${alpha})`;
  c.fillRect(x,y,rand()>.985?2:1,1);
 }

 const tex=new T.CanvasTexture(canvas);

 tex.colorSpace=T.SRGBColorSpace;
 tex.wrapS=T.RepeatWrapping;

 return tex;
}

// APPROXIMATE ASTRONOMICAL MOON

export function moon400(now,latitude,ha,decl,moon){

 const lunarDays=
  (now.getTime()-Date.UTC(2000,0,6,18,14))
  /86400000;

 const phase=
  ((lunarDays/29.530588853)%1+1)%1;

 const mh=ha-phase*TAU;

 const md=decl*Math.cos(phase*TAU)
  +.089*Math.sin(lunarDays/27.2122*TAU);

 moon.set(
  -Math.cos(md)*Math.sin(mh),
  Math.sin(latitude)*Math.sin(md)
   +Math.cos(latitude)*Math.cos(md)*Math.cos(mh),
  Math.sin(latitude)*Math.cos(md)*Math.cos(mh)
   -Math.cos(latitude)*Math.sin(md)
 ).normalize();

 return phase;
}

// GPU-BASED NATURE MOVEMENT

export function natureWind400(group){

 const windTime={value:0};
 const strength={value:.2};

 const entries=[];

 group.traverse(mesh=>{

  if(!mesh.isInstancedMesh)return;

  const name=mesh.name;

  let type=0;

  if(name==='Wild grass')type=1;
  if(name==='Layered forest canopies')type=2;
  if(name==='Wild bushes')type=2;
  if(name==='Meadow wildflowers')type=3;
  if(name==='Wildflower stems')type=3;

  entries.push({
   mesh,
   count:mesh.count,
   name
  });

  if(!type)return;

  const mat=mesh.material;

  mat.onBeforeCompile=shader=>{

   shader.uniforms.windTime400=windTime;
   shader.uniforms.windStrength400=strength;

   shader.vertexShader=
    shader.vertexShader.replace(
     '#include <common>',
     '#include <common>\n'+
     'uniform float windTime400;\n'+
     'uniform float windStrength400;'
    );

   shader.vertexShader=
    shader.vertexShader.replace(
     '#include <begin_vertex>',
     `#include <begin_vertex>

     vec2 root400=instanceMatrix[3].xz;

     float wave400=
       sin(windTime400*1.5
        +root400.x*.44+root400.y*.31);

     float bend400=${type===1
      ?'max(position.y,0.)'
      :type===3
      ?'0.45'
      :'0.35'};

     transformed.x+=
       wave400*bend400*
       (.08+windStrength400*.18);

     transformed.z+=
       cos(windTime400*.92+root400.y*.3)
       *bend400*windStrength400*.13;
     `
    );
  };

  mat.customProgramCacheKey=()=>`wind400-${type}`;
  mat.needsUpdate=true;
 });

 let previousTier=-1;

 return {

  update(t,w,tier){

   windTime.value=t;
   strength.value=w.wind;

   if(previousTier===tier)return;
   previousTier=tier;

   for(const e of entries){

    let factor=1;

    if(e.name==='Wild grass'){
     factor=[1,1,.78,.56,.38][tier]||.38;
    }

    if(e.name.includes('Wildflower')||
       e.name.includes('wildflowers')){
     factor=[1,1,.85,.65,.45][tier]||.45;
    }

    e.mesh.count=Math.min(Math.floor(e.count*factor),e.mesh.userData.forestMax520??e.count);
   }
  }
 };
}

// MOVING RAIN AND WIND

export function rain400(parent,Z){

 const count=420;
 const rand=random400(400);

 const data=Array.from({length:count},()=>({
  x:(rand()-.5)*30,
  z:Z+(rand()-.5)*30,
  y:rand()*9,
  speed:4+rand()*4
 }));

 const positions=new Float32Array(count*6);
 const geo=new T.BufferGeometry();

 geo.setAttribute(
  'position',
  new T.BufferAttribute(positions,3)
   .setUsage(T.DynamicDrawUsage)
 );

 const material=new T.LineBasicMaterial({
  color:0xc4dcf2,
  transparent:true,
  opacity:0,
  depthWrite:false
 });

 const rain=new T.LineSegments(geo,material);

 rain.frustumCulled=false;
 rain.visible=false;
 rain.name='Dynamic rainfall V4';
 parent.add(rain);

 return {

  update(t,w,tier){

   rain.visible=w.rain>.02;

   if(!rain.visible)return;

   const limit=Math.floor(
    count
   );

   material.opacity=.28*w.rain;

   for(let i=0;i<limit;i++){

    const b=data[i];
    const y=((b.y-t*b.speed)%9+9)%9;

    const x=b.x+(9-y)*w.wind*.22;
    const z=b.z+(9-y)*w.wind*.12;

    const k=i*6;

    positions[k]=x;
    positions[k+1]=y;
    positions[k+2]=z;

    positions[k+3]=x-.10*w.wind;
    positions[k+4]=y+.32;
    positions[k+5]=z-.04*w.wind;
   }

   geo.setDrawRange(0,limit*2);
   geo.attributes.position.needsUpdate=true;
  }
 };
}

// PROCEDURAL 3D SPATIAL AUDIO

export class WorldAudio400{

 constructor(){
  this.ctx=null;
  this.last=0;
  this.lastBird=0;
  this.lastX=null;
  this.lastZ=null;
  this.stepDistance=0;
  this.flash=false;
  this.q=new T.Quaternion();
  this.forward=new T.Vector3();
  this.up=new T.Vector3();
  this.position=new T.Vector3();
 }

 unlock(){

  try{

   const AC=globalThis.AudioContext||
    globalThis.webkitAudioContext;

   if(!AC)return;

   if(!this.ctx){

    const ctx=this.ctx=new AC();

    this.master=ctx.createGain();
    this.master.gain.value=0;
    this.master.connect(ctx.destination);

    this.noise=ctx.createBuffer(
     1,ctx.sampleRate*3,ctx.sampleRate
    );

    const d=this.noise.getChannelData(0);
    const rand=random400(420);

    for(let i=0;i<d.length;i++){
     d[i]=rand()*2-1;
    }

    this.wind=this.loop(420,-6,3,0);
    this.water=this.loop(850,8,.1,2);
    this.rain=this.loop(2900,0,5,0);
   }

   this.ctx.resume().catch(()=>{});

  }catch(e){
   console.warn('Ambient audio unavailable');
  }
 }

 panner(x,y,z){

  const p=this.ctx.createPanner();

  p.panningModel='equalpower';
  p.distanceModel='inverse';
  p.refDistance=3;
  p.maxDistance=50;
  p.rolloffFactor=.6;

  p.positionX.value=x;
  p.positionY.value=y;
  p.positionZ.value=z;

  return p;
 }

 loop(freq,x,y,z){

  const ctx=this.ctx;
  const src=ctx.createBufferSource();
  const filter=ctx.createBiquadFilter();
  const gain=ctx.createGain();
  const pan=this.panner(x,y,z);

  src.buffer=this.noise;
  src.loop=true;

  filter.type='lowpass';
  filter.frequency.value=freq;

  gain.gain.value=0;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(pan);
  pan.connect(this.master);
  src.start();

  return gain;
 }

 chirp(x,y,z){

  const ctx=this.ctx;
  const at=ctx.currentTime;
  const osc=ctx.createOscillator();
  const gain=ctx.createGain();
  const pan=this.panner(x,y,z);

  osc.frequency.setValueAtTime(1650,at);
  osc.frequency.exponentialRampToValueAtTime(
   2500,at+.09
  );
  osc.frequency.exponentialRampToValueAtTime(
   1750,at+.21
  );

  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(.025,at+.05);
  gain.gain.exponentialRampToValueAtTime(.0001,at+.24);

  osc.connect(gain);
  gain.connect(pan);
  pan.connect(this.master);

  osc.onended=()=>pan.disconnect();
  osc.start(at);
  osc.stop(at+.26);
 }

 impact(x,y,z,thunder=false){

  const ctx=this.ctx;
  const at=ctx.currentTime;

  const src=ctx.createBufferSource();
  const filter=ctx.createBiquadFilter();
  const gain=ctx.createGain();
  const pan=this.panner(x,y,z);

  src.buffer=this.noise;
  filter.type='lowpass';

  filter.frequency.value=thunder?100:260;

  gain.gain.setValueAtTime(
   thunder?.06:.055,at
  );

  gain.gain.exponentialRampToValueAtTime(
   .0001,at+(thunder?1.8:.12)
  );

  src.connect(filter);
  filter.connect(gain);
  gain.connect(pan);
  pan.connect(this.master);

  src.onended=()=>pan.disconnect();
  src.start(at);
  src.stop(at+(thunder?2:.15));
 }

 step(camera,pos,world,entered,mode,speaking){

  if(!this.ctx||this.ctx.state!=='running')return;

  const ctx=this.ctx;
  const now=ctx.currentTime;

  const gain420=entered?(speaking?.12:.28):0;

 if(this.lastGain420!==gain420){
  this.lastGain420=gain420;
  this.master.gain.setTargetAtTime(
   gain420,now,.12
  );
 }

  if(!entered){
   this.lastX=null;
   this.lastZ=null;
   this.stepDistance=0;
   return;
  }

  if(now-this.last<.12)return;
  this.last=now;

  camera.updateWorldMatrix(true,false);
  this.position.setFromMatrixPosition(camera.matrixWorld);
  this.q.setFromRotationMatrix(camera.matrixWorld);

  const p=this.position;

  this.forward.set(0,0,-1).applyQuaternion(this.q);
  this.up.set(0,1,0).applyQuaternion(this.q);

  const l=ctx.listener;

  l.positionX.value=p.x;
  l.positionY.value=p.y;
  l.positionZ.value=p.z;

  l.forwardX.value=this.forward.x;
  l.forwardY.value=this.forward.y;
  l.forwardZ.value=this.forward.z;

  l.upX.value=this.up.x;
  l.upY.value=this.up.y;
  l.upZ.value=this.up.z;

  const w=world.weather||{wind:.2,rain:0};

  this.wind.gain.setTargetAtTime(
   .035+w.wind*.10,now,.3
  );

  this.water.gain.setTargetAtTime(.065,now,.3);

  this.rain.gain.setTargetAtTime(
   w.rain*.14,now,.3
  );

  if(world.day>.55&&w.rain<.1&&
     now-this.lastBird>7){

   this.lastBird=now;

   const a=Math.random()*TAU;

   this.chirp(
    Math.cos(a)*12,4,
    2.25+Math.sin(a)*12
   );
  }

  if(w.flash>.03&&!this.flash){
   this.impact(-16,8,-12,true);
  }

  this.flash=w.flash>.03;

  if(this.lastX!==null){

   const distance=Math.hypot(
    pos.x-this.lastX,
    pos.z-this.lastZ
   );

   if(mode==='walk'&&distance<1){

    this.stepDistance+=distance;

    if(this.stepDistance>.40){

     this.stepDistance=0;
     this.impact(pos.x,.04,pos.z);
    }

   }else{
    this.stepDistance=0;
   }
  }

  this.lastX=pos.x;
  this.lastZ=pos.z;
 }

 pause(){
  this.ctx?.suspend().catch(()=>{});
 }
}

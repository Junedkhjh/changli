
// SWZ V2.3 PERFORMANCE ENGINE

let ctx=null, analyser=null, source=null;
let media=null, samples=null, spectrum=null;
let cues=[], total=0;

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{
 x=clamp(x);
 return x*x*(3-2*x);
};

const shapes={
 A:[.88,.05,.08,0,0],
 E:[.38,.35,.02,.65,0],
 I:[.18,.82,0,.25,0],
 O:[.30,.02,.75,0,.15],
 U:[.15,0,.42,0,.72],
 M:[0,0,0,0,0],
 C:[.08,.12,.02,0,0]
};

const lips={
 Aa:0,I:0,O:0,E:0,U:0,energy:0
};

function buildCues(text){
 cues=[];
 total=0;

 const tokens=String(text).toLowerCase()
 .match(/ee|ea|oo|ou|sh|ch|th|[a-z]|\s+|[.,!?]/g)||[];

 for(const token of tokens){
  let key={
   a:'A',e:'E',i:'I',o:'O',u:'U',
   ee:'I',ea:'I',oo:'U',ou:'O',
   m:'M',b:'M',p:'M'
  }[token]||'C';

  if(/^\s+$|^[.,!?]$/.test(token)){
   key='M';
  }

  total+=/[AEIOU]/.test(key)?1.4:
   /^[.!?]$/.test(token)?1.8:.65;

  cues.push({key,end:total});
 }
}

export function unlockPerformance230(){
 try{
  const AC=globalThis.AudioContext||
   globalThis.webkitAudioContext;

  if(!AC)return;

  if(!ctx||ctx.state==='closed'){
   ctx=new AC();
  }

  ctx.resume().catch(()=>{});
 }catch{}
}

export function detachPerformance230(){
 try{
  source?.disconnect();
  analyser?.disconnect();
 }catch{}

 source=null;
 analyser=null;
 media=null;
 samples=null;
 spectrum=null;
 cues=[];
 total=0;
}

export function attachPerformance230(audio,text){
 detachPerformance230();
 media=audio;
 buildCues(text);

 if(!ctx||ctx.state!=='running')return;

 try{
  analyser=ctx.createAnalyser();
  analyser.fftSize=512;
  analyser.smoothingTimeConstant=.38;

  samples=new Float32Array(512);
  spectrum=new Float32Array(
   analyser.frequencyBinCount
  );

  if(audio.srcObject){
   source=ctx.createMediaStreamSource(audio.srcObject);
   source.connect(analyser);
  }else{
   source=ctx.createMediaElementSource(audio);
   source.connect(analyser);
   analyser.connect(ctx.destination);
  }

 }catch{
  try{
   source?.disconnect();
   source?.connect(ctx.destination);
  }catch{}

  analyser=null;
 }
}

export function voiceClock230(){
 return media&&!media.paused&&!media.ended
 ?media.currentTime:-1;
}

export function voiceDuration230(){
 return Number.isFinite(media?.duration)
 ?media.duration:0;
}

export function lipFrame230(speaking){

 lips.Aa=lips.I=lips.O=lips.E=lips.U=
 lips.energy=0;

 if(!speaking||!media||
 media.paused||media.ended)return lips;

 let energy=.48;
 let brightness=.5;

 if(analyser&&samples&&spectrum&&
 ctx?.state==='running'){

  analyser.getFloatTimeDomainData(samples);

  let sum=0;

  for(let i=0;i<samples.length;i++){
   sum+=samples[i]*samples[i];
  }

  energy=clamp(
   (Math.sqrt(sum/samples.length)-.008)*7.2
  );

  if(energy<.025)return lips;

  analyser.getFloatFrequencyData(spectrum);

  let low=0,high=0;

  for(let i=1;i<spectrum.length;i++){

   const hz=i*ctx.sampleRate/analyser.fftSize;

   if(hz>3500)break;

   const power=Math.pow(
    10,Math.max(-100,spectrum[i])/10
   );

   if(hz>=250&&hz<1100)low+=power;
   else if(hz>=1100)high+=power;
  }

  brightness=high/(low+high+1e-10);
 }

 const duration=voiceDuration230();

 const at=duration>0
 ?clamp(media.currentTime/duration)*total:0;

 const cue=media.srcObject?null:cues.find(c=>at<c.end);

 const shape=shapes[cue?.key]||shapes.A;

 const g=clamp(energy*1.45);

 lips.Aa=clamp(shape[0]*g*(1.1-.18*brightness));
 lips.I=clamp((shape[1]+shape[3]*.28)*g);
 lips.O=clamp((shape[2]+shape[4]*.35)*g);
 lips.E=clamp(shape[3]*g);
 lips.U=clamp(shape[4]*g);
 lips.energy=g;

 return lips;
}

// ADDITIVE BODY GESTURES

const normal=s=>String(s).toLowerCase()
 .replace(/[^a-z0-9]/g,'');

export class BodyPerformance230{

 constructor(T,root,base){

  this.T=T;
  this.base=base;
  this.saved=new Map();
  this.bones={};

  const nodes=[];

  root.traverse(o=>{
   if(o.isBone)nodes.push(o);
  });

  const find=(...names)=>{
   for(const name of names){
    const b=nodes.find(
     o=>normal(o.name)===normal(name)
    );
    if(b)return b;
   }
   return null;
  };

  this.bones.spine=find(
   'Bip001Spine1','Bip001Spine2',
   'Bip001Spine','Chest','Spine'
  );

  for(const [s,l] of [['L','Left'],['R','Right']]){

   this.bones[s+'Shoulder']=find(
    'Bip001'+s+'Clavicle',l+'Shoulder'
   );

   this.bones[s+'Upper']=find(
    'Bip001'+s+'UpperArm',l+'UpperArm',l+'Arm'
   );

   this.bones[s+'Lower']=find(
    'Bip001'+s+'Forearm',
    'Bip001'+s+'LowerArm',l+'ForeArm'
   );

   this.bones[s+'Hand']=find(
    'Bip001'+s+'Hand',l+'Hand'
   );
  }

  this.count=Object.values(this.bones)
   .filter(Boolean).length;

  this.baseQ=new T.Quaternion();
  this.parentQ=new T.Quaternion();
  this.delta=new T.Quaternion();
  this.local=new T.Quaternion();
  this.q=new T.Quaternion();

  this.p=new T.Vector3();
  this.c=new T.Vector3();
  this.from=new T.Vector3();
  this.to=new T.Vector3();

  console.info('SWZ gesture rig',this.count);
 }

 restore(){
  for(const [bone,q] of this.saved){
   bone.quaternion.copy(q);
  }
  this.saved.clear();
 }

 rotateWorld(b,q){

  if(!b?.parent)return;

  if(!this.saved.has(b)){
   if(!this.posePool420){
  this.posePool420=new WeakMap();
 }

 let q=this.posePool420.get(b);

 if(!q){
  q=new this.T.Quaternion();
  this.posePool420.set(b,q);
 }

 q.copy(b.quaternion);
 this.saved.set(b,q);
  }

  b.parent.getWorldQuaternion(this.parentQ);

  this.local.copy(this.parentQ)
   .invert().multiply(q)
   .multiply(this.parentQ);

  b.quaternion.premultiply(this.local)
   .normalize();

  b.updateWorldMatrix(false,false);
 }

 rotate(b,x,y,z,angle){

  if(!b||Math.abs(angle)<.001)return;

  this.to.set(x,y,z).normalize()
   .applyQuaternion(this.baseQ);

  this.delta.setFromAxisAngle(this.to,angle);

  this.rotateWorld(b,this.delta);
 }

 aim(b,child,x,y,z,w){

  if(!b||!child||w<.001)return;

  b.getWorldPosition(this.p);
  child.getWorldPosition(this.c);

  this.from.subVectors(this.c,this.p);

  if(this.from.lengthSq()<1e-8)return;

  this.from.normalize();

  this.to.set(x,y,z).normalize()
   .applyQuaternion(this.baseQ);

  this.delta.setFromUnitVectors(
   this.from,this.to
  );

  const a=2*Math.acos(
   clamp(Math.abs(this.delta.w))
  );

  this.q.identity().slerp(
   this.delta,clamp(Math.min(w,.9/Math.max(a,.001)))
  );

  this.rotateWorld(b,this.q);
 }

 apply({
  action='idle',state='neutral',
  elapsed=0,duration=3,
  clock=-1,energy=0,active=false
 }){

  if(!active||!this.count)return;

  this.base.getWorldQuaternion(this.baseQ);

  const t=clock>=0?clock:elapsed;
  const p=clamp(t/Math.max(1.2,duration));

  const en=smooth(p/.15)*smooth((1-p)/.22);

  const w=en*(.72+.28*Math.sin(t*2.7))*
   (clock>=0?.74+.26*energy:1);

  if(w<.002)return;

  const b=this.bones;

  let sign=1;

  if(b.RUpper&&b.LUpper){

   b.RUpper.getWorldPosition(this.p);
   b.LUpper.getWorldPosition(this.c);

   this.from.subVectors(this.p,this.c);
   this.q.copy(this.baseQ).invert();
   this.from.applyQuaternion(this.q);

   sign=this.from.x>=0?1:-1;
  }

  const arm=(s,u,l,k)=>{

   this.aim(
    b[s+'Upper'],b[s+'Lower'],...u,k*w
   );

   this.aim(
    b[s+'Lower'],b[s+'Hand'],...l,k*w
   );
  };

  switch(action){

   case 'wave':
   case 'greet':

    arm('R',[sign*.65,-.26,.55],
     [sign*.18,.92,.35],.82);

    this.rotate(b.RHand,0,0,1,
     Math.sin(t*8)*.22*w);

    break;

   case 'present':
   case 'openPalm':
   case 'explain':
   case 'point':
   case 'survey':

    this.rotate(b.spine,0,1,0,.09*w);

    arm('R',[sign*.42,-.55,.55],
     [sign*.23,.18,.9],.72);

    break;

   case 'ponder':
   case 'think':
   case 'curiousTilt':

    this.rotate(b.spine,1,0,0,.065*w);

    arm('R',[sign*.22,-.7,.5],
     [-sign*.2,.78,.52],.66);

    break;

   case 'shrug':
   case 'headShake':
   case 'glance':
   case 'surprise':

    for(const [s,n] of [['R',sign],['L',-sign]]){

     this.rotate(
      b[s+'Shoulder'],0,0,1,n*.065*w
     );

     arm(s,[n*.5,-.48,.48],
      [n*.28,.38,.83],.65);
    }

    break;

   case 'politeBow':

    this.rotate(b.spine,1,0,0,.19*w);

    break;

   case 'quietLaugh':
   case 'compose':
   case 'listen':
   case 'nod':
   case 'reassure':

    this.rotate(b.spine,1,0,0,.045*w);

    for(const [s,n] of [['R',sign],['L',-sign]]){

     arm(s,[n*.16,-.91,.17],
      [-n*.32,-.1,.86],.30);
    }

    break;
  }
 }
}

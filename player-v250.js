
import * as T from 'three';

const DIR='./assets/rover-v250/';
const SCALE=.0108;
const SEAT=-1.65;
const FRONT=SEAT+.86;

const clamp=T.MathUtils.clamp;

const smooth=x=>{
 x=clamp(x,0,1);
 return x*x*(3-2*x);
};

async function binary(name){
 const r=await fetch(DIR+name);
 if(!r.ok)throw Error('Missing Rover asset: '+name);
 return r.arrayBuffer();
}

function nameAt(d,o,n=64){
 return new TextDecoder().decode(
  new Uint8Array(d.buffer,d.byteOffset+o,n)
 ).split('\0')[0];
}

function chunks(buffer){
 const result={};
 const d=new DataView(buffer);
 let p=0;

 while(p+32<=buffer.byteLength){

  const name=nameAt(d,p,20);
  const size=d.getInt32(p+24,true);
  const count=d.getInt32(p+28,true);

  if(size<0||count<0||
     p+32+size*count>buffer.byteLength){
   throw Error('Invalid asset chunk');
  }

  result[name]={
   size,count,
   data:new DataView(
    buffer,p+32,size*count
   )
  };

  p+=32+size*count;
 }

 return result;
}

const f=(d,o)=>d.getFloat32(o,true);

async function loadRover(){

 const c=chunks(await binary('rover.psk'));

 const points=c.PNTS0000;
 const wedges=c.VTXW0000;
 const normals=c.VTXNORMS;
 const faces=c.FACE0000;
 const rig=c.REFSKELT;
 const rawWeights=c.RAWWEIGHTS;

 if(!points||!wedges||!rig||!faces)
  throw Error('Incomplete Rover mesh');

 const bones=[];
 const parents=[];

 for(let i=0;i<rig.count;i++){

  const d=rig.data;
  const o=i*rig.size;
  const bone=new T.Bone();

  bone.name=nameAt(d,o);

  const parent=d.getInt32(o+72,true);

  bone.position.set(
   f(d,o+92),f(d,o+96),f(d,o+100)
  );

  bone.quaternion.set(
   f(d,o+76),f(d,o+80),
   f(d,o+84),f(d,o+88)
  ).normalize();

  if(parent>=0&&parent!==i)
   bone.quaternion.invert();

  bones.push(bone);
  parents.push(parent);
 }

 const weightTable=Array.from(
  {length:points.count},()=>[]
 );

 for(let i=0;i<rawWeights.count;i++){

  const d=rawWeights.data;
  const o=i*rawWeights.size;

  const weight=f(d,o);
  const point=d.getInt32(o+4,true);
  const joint=d.getInt32(o+8,true);

  if(weight>0&&weightTable[point]&&bones[joint])
   weightTable[point].push([joint,weight]);
 }

 const n=wedges.count;

 const positions=new Float32Array(n*3);
 const normalArray=new Float32Array(n*3);
 const uv=new Float32Array(n*2);
 const joints=new Uint16Array(n*4);
 const weights=new Float32Array(n*4);

 for(let i=0;i<n;i++){

  const d=wedges.data;
  const o=i*wedges.size;
  const p=d.getUint32(o,true);

  if(p>=points.count)
   throw Error('Invalid vertex index');

  for(let k=0;k<3;k++){

   positions[i*3+k]=f(
    points.data,p*points.size+k*4
   );

   if(normals)
    normalArray[i*3+k]=f(
     normals.data,p*normals.size+k*4
    );
  }

  uv[i*2]=f(d,o+4);
  uv[i*2+1]=f(d,o+8);

  const list=weightTable[p]
   .sort((a,b)=>b[1]-a[1])
   .slice(0,4);

  if(!list.length)list.push([0,1]);

  const total=list.reduce(
   (a,b)=>a+b[1],0
  );

  list.forEach(([joint,weight],k)=>{
   joints[i*4+k]=joint;
   weights[i*4+k]=weight/total;
  });
 }

 const geo=new T.BufferGeometry();

 geo.setAttribute('position',
  new T.BufferAttribute(positions,3));

 geo.setAttribute('uv',
  new T.BufferAttribute(uv,2));

 geo.setAttribute('skinIndex',
  new T.BufferAttribute(joints,4));

 geo.setAttribute('skinWeight',
  new T.BufferAttribute(weights,4));

 if(normals)
  geo.setAttribute('normal',
   new T.BufferAttribute(normalArray,3));

 const groups=Array.from({length:6},()=>[]);

 for(let i=0;i<faces.count;i++){

  const d=faces.data;
  const o=i*faces.size;
  const m=d.getUint8(o+6);

  if(!groups[m])continue;

  groups[m].push(
   d.getUint16(o,true),
   d.getUint16(o+4,true),
   d.getUint16(o+2,true)
  );
 }

 const index=[];

 groups.forEach((g,i)=>{

  geo.addGroup(index.length,g.length,i);

  for(const v of g)index.push(v);
 });

 geo.setIndex(index);

 if(!normals)geo.computeVertexNormals();

 const loader=new T.TextureLoader();

 const names=[
  'Hair','Face','Up','Down','Eyes','Star'
 ];

 const materials=await Promise.all(
  names.map(async(name,i)=>{

   const map=await loader.loadAsync(
    DIR+name+'.png'
   );

   map.colorSpace=T.SRGBColorSpace;
   map.flipY=false;
   map.anisotropy=4;

   const material=new T.MeshStandardMaterial({
    name,
    map,
    color:0xffffff,
    roughness:i===4?.45:.78,
    metalness:0,
    side:T.DoubleSide,
    alphaTest:i===0?.4:i===5?.15:0
   });

   if(name==='Up'||name==='Down'){
    const normal=await loader.loadAsync(
     DIR+name+'_N.png'
    );
    normal.flipY=false;
    normal.colorSpace=T.NoColorSpace;
    normal.anisotropy=4;

    material.normalMap=normal;
    material.normalScale.set(.82,.82);
    material.roughness=.58;
    material.metalness=.03;
    material.envMapIntensity=.64;
   }

   if(name==='Face'){
    material.roughness=.88;
    material.metalness=0.0;
    material.envMapIntensity=.42;
    material.emissiveMap=map;
    material.emissive.setRGB(.09,.07,.055);
   }

   if(name==='Hair'){
    material.roughness=.42;
    material.metalness=.02;
    material.envMapIntensity=.72;
    material.emissiveMap=map;
    material.emissive.setRGB(.035,.04,.05);
    material.side=T.DoubleSide;
   }

   if(name==='Eyes'){
    material.roughness=.18;
    material.metalness=0.0;
    material.envMapIntensity=.95;
    material.emissiveMap=map;
    material.emissive.setRGB(.24,.18,.07);
   }

   
   if(/glove|coat|jacket|belt|bag|boot|shoe/i.test(name)){
    material.roughness=Math.min(material.roughness ?? .7,.52);
    material.metalness=Math.max(material.metalness ?? 0,.04);
    material.envMapIntensity=Math.max(material.envMapIntensity ?? .3,.68);
   }

   if(/metal|chain|ring|ornament|acc|deco/i.test(name)){
    material.roughness=.34;
    material.metalness=.42;
    material.envMapIntensity=.95;
   }

material.needsUpdate=true;
   return material;
  })
 );

 const mesh=new T.SkinnedMesh(
  geo,materials
 );

 for(let i=0;i<bones.length;i++){

  const parent=parents[i];

  if(parent>=0&&parent!==i)
   bones[parent].add(bones[i]);
  else mesh.add(bones[i]);
 }

 mesh.updateMatrixWorld(true);
 mesh.bind(new T.Skeleton(bones));

 mesh.frustumCulled=false;
 mesh.castShadow=true;
 mesh.receiveShadow=true;

 const model=new T.Group();

 model.add(mesh);

 // ActorX Z-up to Three.js Y-up.
 model.rotation.x=-Math.PI/2;
 model.scale.setScalar(SCALE);

 const byName=new Map(
  bones.map(b=>[b.name,b])
 );

 async function animation(name){

  const a=chunks(
   await binary(name+'.psa')
  );

  const names=a.BONENAMES;
  const info=a.ANIMINFO.data;
  const keys=a.ANIMKEYS;

  const count=names.count;
  const frames=info.getInt32(164,true);
  const rate=f(info,152);

  if(frames<2||rate<=0||
     frames*count>keys.count){
   throw Error('Invalid animation: '+name);
  }

  const times=Float32Array.from(
   {length:frames},(_,i)=>i/rate
  );

  const tracks=[];

  for(let i=0;i<count;i++){

   const bn=nameAt(
    names.data,i*names.size
   );

   const bone=byName.get(bn);

   if(!bone)continue;

   const pos=new Float32Array(frames*3);
   const rot=new Float32Array(frames*4);

   const q=new T.Quaternion();
   const last=new T.Quaternion();

   for(let j=0;j<frames;j++){

    const d=keys.data;
    const o=(j*count+i)*keys.size;

    pos[j*3]=f(d,o);
    pos[j*3+1]=f(d,o+4);
    pos[j*3+2]=f(d,o+8);

    // Controller handles root movement.
    if(bn==='Root'){

     pos[j*3]=0;
     pos[j*3+1]=0;
     pos[j*3+2]=0;
    }

    q.set(
     f(d,o+12),f(d,o+16),
     f(d,o+20),f(d,o+24)
    ).normalize();

    if(bn!=='Root')q.invert();

    if(j&&last.dot(q)<0)
     q.set(-q.x,-q.y,-q.z,-q.w);

    last.copy(q);
    q.toArray(rot,j*4);
   }

   tracks.push(
    new T.VectorKeyframeTrack(
     bone.uuid+'.position',times,pos
    ),
    new T.QuaternionKeyframeTrack(
     bone.uuid+'.quaternion',times,rot
    )
   );
  }

  return new T.AnimationClip(
   name,(frames-1)/rate,tracks
  );
 }

 const list=await Promise.all([
  'Stand1','Walk_F','Run_F',
  'Sit_M_Start','Sit_Stand','Sit_M_End'
 ].map(animation));

 return {
  model,mesh,
  clips:Object.fromEntries(
   list.map(x=>[x.name,x])
  )
 };
}

export class Player250{

 constructor(opts){

  this.opts=opts;
  this.root=new T.Group();

  this.root.name='Playable Rover';
  this.root.visible=false;
  this.root.position.set(1.1,0,3.2);
  this.root.rotation.y=Math.PI;

  opts.scene.add(this.root);

  this.ready=false;
  this.active=false;
  this.follow=true;
  this.attempted=false;
  this.run=false;
  this.mode='idle';
  this.occupies=false;

  this.yaw=0;
  this.pitch=.18;
  this.distance=2.8;

  this.axis={x:0,y:0};
  this.keys=new Set();

  this.focus=new T.Vector3();
  this.aim=new T.Vector3();
  this.desired=new T.Vector3();

  this.makeHUD();
  this.bindCamera(opts.canvas);
 }

 makeHUD(){

  const style=document.createElement('style');

  style.textContent=`
   #roverHUD250{
    position:fixed;
    inset:0;
    z-index:18;
    pointer-events:none;
    display:none;
   }

   #roverStick250{
    position:absolute;
    left:18px;
    bottom:calc(32px + env(safe-area-inset-bottom));
    width:94px;
    height:94px;
    border:1px solid #dfbc818c;
    border-radius:50%;
    background:#142d302c;
    box-shadow:inset 0 0 12px #dab16d20;
    pointer-events:auto;
    touch-action:none;
    user-select:none;
   }

   #roverStick250:before{
    content:"";
    position:absolute;
    inset:8px;
    border:1px solid #e4c68c45;
    border-radius:50%;
   }

   #roverKnob250{
    position:absolute;
    width:36px;
    height:36px;
    left:28px;
    top:28px;
    border-radius:50%;
    border:1px solid #f7d9a8c9;
    background:radial-gradient(
     circle,#eed5a47a,#9d784447
    );
    pointer-events:none;
   }

   #roverActions250{
    position:absolute;
    right:18px;
    bottom:calc(38px + env(safe-area-inset-bottom));
    display:flex;
    flex-wrap:wrap;
    max-width:115px;
    justify-content:flex-end;
    gap:8px;
   }

   #roverActions250 button{
    width:49px;
    height:49px;
    padding:0;
    border-radius:50%;
    background:#17323660;
    border:1px solid #e8c58d9c;
    color:#ffe4b7;
    font-size:11px;
    font-weight:600;
    pointer-events:auto;
    touch-action:none;
   }

   #roverStatus250{
    position:absolute;
    top:70px;
    left:50%;
    transform:translateX(-50%);
    color:#ffe3b7;
    background:#202225aa;
    border-radius:12px;
    padding:6px 12px;
    font-size:11px;
    text-align:center;
    pointer-events:auto;
   }
  `;

  document.head.appendChild(style);

  const hud=document.createElement('div');

  hud.id='roverHUD250';

  hud.innerHTML=`
   <div id="roverStick250"
        role="group"
        aria-label="Movement joystick">
    <svg viewBox="0 0 94 94"
         width="94" height="94"
         style="pointer-events:none">
     <g fill="none"
        stroke="#dfbd81"
        stroke-width="1"
        opacity=".7">
      <path d="M42 12L47 6L52 12"/>
      <path d="M42 82L47 88L52 82"/>
      <path d="M12 42L6 47L12 52"/>
      <path d="M82 42L88 47L82 52"/>
     </g>
    </svg>
    <div id="roverKnob250"></div>
   </div>
   <div id="roverActions250">
    <button id="roverTalk250">Talk</button>
    <button id="roverRun250">Run</button>
    <button id="roverSit250">Sit</button>
    <button id="roverCam250">Cam</button>
   </div>
   <div id="roverStatus250" hidden></div>
  `;

  document.body.appendChild(hud);
  this.hud=hud;

  const el=id=>hud.querySelector('#'+id);

  const stick=el('roverStick250');
  const knob=el('roverKnob250');

  this.knob=knob;
  this.status=el('roverStatus250');
  this.sitButton=el('roverSit250');

  let pid=null;

  const move=e=>{

   const r=stick.getBoundingClientRect();

   let x=e.clientX-r.left-r.width/2;
   let y=e.clientY-r.top-r.height/2;

   const d=Math.hypot(x,y);
   const max=27;

   if(d>max){
    x*=max/d;
    y*=max/d;
   }

   this.axis.x=x/max;
   this.axis.y=y/max;

   knob.style.transform=
    `translate(${x}px,${y}px)`;
  };

  stick.onpointerdown=e=>{

   if(pid!==null)return;

   pid=e.pointerId;
   stick.setPointerCapture(pid);
   move(e);
  };

  stick.onpointermove=e=>{
   if(e.pointerId===pid)move(e);
  };

  const release=e=>{

   if(e.pointerId!==pid)return;

   pid=null;
   this.resetInput();
  };

  stick.onpointerup=release;
  stick.onpointercancel=release;
  stick.onlostpointercapture=release;

  el('roverRun250').onclick=()=>{

   this.run=!this.run;

   el('roverRun250').textContent=
    this.run?'Walk':'Run';
  };

  this.sitButton.onclick=()=>{
   this.interactSeat();
  };

  el('roverTalk250').onclick=()=>{

   if(!this.ready)return;

   this.opts.talk();
  };

  el('roverCam250').onclick=()=>{

   this.follow=!this.follow;
   this.opts.cameraMode();
  };

  this.status.onclick=()=>{

   if(!this.ready&&!this.loading){

    this.attempted=false;
    this.load();
   }
  };

  addEventListener('blur',()=>{
   this.resetInput();
  });

  document.addEventListener(
   'visibilitychange',()=>{
    if(document.hidden)this.resetInput();
   }
  );

  addEventListener('keydown',e=>{

   if(!this.active||!this.controls||
      e.target.closest?.(
       'input,textarea,select,[contenteditable]'
      ))return;

   const k=e.key.toLowerCase();

   if([
    'w','a','s','d',
    'arrowup','arrowdown',
    'arrowleft','arrowright','shift'
   ].includes(k)){

    e.preventDefault();
    this.keys.add(k);
   }
  });

  addEventListener('keyup',e=>{
   this.keys.delete(e.key.toLowerCase());
  });
 }

 resetInput(){

  this.axis.x=this.axis.y=0;
  this.keys.clear();

  if(this.knob)
   this.knob.style.transform='translate(0,0)';
 }

 message(text){

  this.status.textContent=text;
  this.status.hidden=false;

  clearTimeout(this.messageTimer);

  if(this.ready)
   this.messageTimer=setTimeout(()=>{
    this.status.hidden=true;
   },2400);
 }

 bindCamera(canvas){

  const fingers=new Map();

  canvas.style.touchAction='none';

  canvas.addEventListener('pointerdown',e=>{

   if(!this.active||!this.controls||
      !this.follow)return;

   fingers.set(e.pointerId,{
    x:e.clientX,y:e.clientY
   });

   canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove',e=>{

   const old=fingers.get(e.pointerId);

   if(!old||!this.controls||!this.follow)
    return;

   if(fingers.size===2){

    const other=[...fingers.entries()]
     .find(x=>x[0]!==e.pointerId)?.[1];

    if(other){

     const before=Math.hypot(
      old.x-other.x,old.y-other.y
     );

     const after=Math.hypot(
      e.clientX-other.x,
      e.clientY-other.y
     );

     if(before>5&&after>5)
      this.distance=clamp(
       this.distance*before/after,
       1.45,5.4
      );
    }

   }else if(fingers.size===1){

    this.yaw-=(e.clientX-old.x)*.006;

    this.pitch=clamp(
     this.pitch+(e.clientY-old.y)*.004,
     -.12,.85
    );
   }

   fingers.set(e.pointerId,{
    x:e.clientX,y:e.clientY
   });
  });

  const release=e=>{
   fingers.delete(e.pointerId);
  };

  for(const name of [
   'pointerup',
   'pointercancel',
   'lostpointercapture'
  ])canvas.addEventListener(name,release);

  canvas.addEventListener('wheel',e=>{

   if(!this.active||!this.controls||
      !this.follow)return;

   e.preventDefault();

   this.distance=clamp(
    this.distance+e.deltaY*.003,
    1.45,5.4
   );

  },{passive:false});
 }

 async load(){

  if(this.loading||this.ready)return;

  this.loading=true;
  this.attempted=true;

  this.message('Loading Rover model…');

  try{

   const data=await loadRover();

   this.root.add(data.model);
   this.mixer=new T.AnimationMixer(data.mesh);
   this.clips=data.clips;

   this.ready=true;

   this.play('Stand1');

   this.message('Rover ready');

  }catch(e){

   console.error('Rover load:',e);

   this.message(
    'Rover failed: '+e.message+' · Tap to retry'
   );

  }finally{
   this.loading=false;
  }
 }

 play(name,once=false){

  if(this.clipName===name)return;

  const old=this.action;

  const a=this.mixer.clipAction(
   this.clips[name]
  );

  a.reset();

  a.setLoop(
   once?T.LoopOnce:T.LoopRepeat,
   once?1:Infinity
  );

  a.clampWhenFinished=once;

  a.setEffectiveWeight(1);
  a.setEffectiveTimeScale(1);

  if(old)old.fadeOut(.2);

  a.fadeIn(.2).play();

  this.action=a;
  this.clipName=name;
 }

 canWalk(x,z){

  // Stay inside the circular platform.
  if(Math.hypot(x,z-2.25)>5.65)
   return false;

  // Throne collision volume.
  if(Math.abs(x)<1.10&&
     z>SEAT-.85&&z<SEAT+.81)
   return false;

  const npc=this.opts.npc();

  const d=Math.hypot(x-npc.x,z-npc.z);

  const old=Math.hypot(
   this.root.position.x-npc.x,
   this.root.position.z-npc.z
  );

  if(d<.55&&d<old)return false;

  return true;
 }

 interactSeat(){

  if(!this.ready)return;

  if(this.mode==='seated'){

   this.mode='rising';
   this.elapsed=0;

   this.play('Sit_M_End',true);

   return;
  }

  if(this.mode!=='idle'&&
     this.mode!=='moving')return;

  if(!this.opts.seatFree()){

   this.message('Throne is occupied');

   return;
  }

  const p=this.root.position;

  if(Math.hypot(p.x,p.z-FRONT)>.70){

   this.message('Move in front of the throne');

   return;
  }

  this.occupies=true;

  this.mode='sitting';
  this.elapsed=0;

  this.sitFrom=p.clone();

  // Native sit clip starts in front of its origin.
  this.sitFrom.z-=.38;

  this.root.rotation.y=0;

  this.play('Sit_M_Start',true);
 }

 step(dt,active,controls){

  if(!active&&this.active){

   this.occupies=false;
   this.mode='idle';
   this.root.position.set(1.1,0,3.2);

   if(this.ready)this.play('Stand1');
  }

  this.active=active;
  this.controls=controls;

  this.root.visible=active&&this.ready;

  this.hud.style.display=
   active&&controls?'block':'none';

  if(!controls)this.resetInput();

  if(active&&!this.attempted)
   this.load();

  if(!active||!this.ready)return;

  this.root.visible=true;

  this.mixer.update(dt);

  let x=this.axis.x;
  let y=this.axis.y;

  if(this.keys.has('w')||
     this.keys.has('arrowup'))y-=1;

  if(this.keys.has('s')||
     this.keys.has('arrowdown'))y+=1;

  if(this.keys.has('a')||
     this.keys.has('arrowleft'))x-=1;

  if(this.keys.has('d')||
     this.keys.has('arrowright'))x+=1;

  const magnitude=Math.hypot(x,y);

  if(this.mode==='sitting'){

   this.elapsed+=dt;

   const u=clamp(
    this.elapsed/
    this.clips.Sit_M_Start.duration,0,1
   );

   this.root.position.x=
    T.MathUtils.lerp(
     this.sitFrom.x,0,smooth(u)
    );

   this.root.position.z=
    T.MathUtils.lerp(
     this.sitFrom.z,SEAT+.07,smooth(u)
    );

   if(u>=1){

    this.mode='seated';
    this.play('Sit_Stand');
    this.sitButton.textContent='Stand';
   }

   return;
  }

  if(this.mode==='seated'){

   if(controls&&magnitude>.18)
    this.interactSeat();

   return;
  }

  if(this.mode==='rising'){

   this.elapsed+=dt;

   const u=clamp(
    this.elapsed/
    this.clips.Sit_M_End.duration,0,1
   );

   this.root.position.z=
    T.MathUtils.lerp(
     SEAT+.07,FRONT,smooth(u)
    );

   if(u>=1){

    this.occupies=false;
    this.mode='idle';
    this.play('Stand1');
    this.sitButton.textContent='Sit';
   }

   return;
  }

  if(!controls||magnitude<.10){

   this.mode='idle';
   this.play('Stand1');

   return;
  }

  const fast=this.run||this.keys.has('shift');

  const speed=(fast?2.9:1.35)*
   Math.min(1,magnitude);

  x/=magnitude;
  y/=magnitude;

  const dx=x*Math.cos(this.yaw)+
   y*Math.sin(this.yaw);

  const dz=-x*Math.sin(this.yaw)+
   y*Math.cos(this.yaw);

  const p=this.root.position;

  let moved=false;

  const nx=p.x+dx*speed*dt;
  const nz=p.z+dz*speed*dt;

  if(this.canWalk(nx,p.z)){

   if(Math.abs(nx-p.x)>.0001)moved=true;

   p.x=nx;
  }

  if(this.canWalk(p.x,nz)){

   if(Math.abs(nz-p.z)>.0001)moved=true;

   p.z=nz;
  }

  if(moved){

   const heading=Math.atan2(dx,dz);

   let delta=heading-this.root.rotation.y;

   delta=Math.atan2(
    Math.sin(delta),Math.cos(delta)
   );

   this.root.rotation.y+=
    delta*(1-Math.exp(-11*dt));

   this.mode='moving';

   this.play(fast?'Run_F':'Walk_F');

  }else{

   this.mode='idle';
   this.play('Stand1');
  }
 }

 cameraStep(dt){

  if(!this.ready||!this.active||
     !this.follow)return false;

  const p=this.root.position;

  const height=this.occupies?.92:1.20;

  this.aim.set(p.x,height,p.z);

  const d=this.distance;

  this.desired.set(
   p.x+Math.sin(this.yaw)*
    Math.cos(this.pitch)*d,
   height+Math.sin(this.pitch)*d,
   p.z+Math.cos(this.yaw)*
    Math.cos(this.pitch)*d
  );

  this.desired.y=Math.max(
   .65,this.desired.y
  );

  const camera=this.opts.camera;
  const k=1-Math.exp(-9*dt);

  camera.position.lerp(this.desired,k);

  this.focus.lerp(this.aim,k);
  camera.lookAt(this.focus);

  const wanted=innerWidth<innerHeight?54:48;

  if(Math.abs(camera.fov-wanted)>.05){

   camera.fov=T.MathUtils.lerp(
    camera.fov,wanted,
     k
    );

   camera.updateProjectionMatrix();
  }

  return true;
 }
}

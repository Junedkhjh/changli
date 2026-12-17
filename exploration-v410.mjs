import * as T from 'three';
import {bridge490} from './bridge-v490.mjs?v=490';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const PI=Math.PI;
const clamp=T.MathUtils.clamp;

export function buildWorld410(parent,nature,clock,Z){

 const ground=nature.userData.ground;
 const shore=nature.userData.shore;

 const root=new T.Group();
 root.name='Open World V4.1';
 parent.add(root);

 const start=7.1,end=19.5;

 const yEnd=ground(0,Z+end)+.035;

 const bridgeHeight=r=>
  T.MathUtils.lerp(
   0,yEnd,clamp((r-start)/(end-start),0,1)
  );

 const wood=new T.MeshStandardMaterial({
  color:0x795742,roughness:.85
 });

 const stone=new T.MeshStandardMaterial({
  color:0x92988c,roughness:.94
 });

 function box(group,w,h,d,x,y,z,mat){

  const mesh=new T.Mesh(
   new T.BoxGeometry(w,h,d),mat
  );

  mesh.position.set(x,y,z);
  group.add(mesh);

  return mesh;
 }

 // BRIDGE TO FOREST
 const legacyBridge490=new T.Group();
 root.add(legacyBridge490);

 const slope=-Math.atan2(
  yEnd,end-start
 );

 const length=Math.hypot(end-start,yEnd);

 const deck=box(
  legacyBridge490,2.9,.18,length,
  0,yEnd/2-.09,Z+(start+end)/2,
  wood
 );

 deck.rotation.x=slope;
 deck.receiveShadow=true;

 for(const side of [-1,1]){

  const rail=box(
   legacyBridge490,.09,.11,length,
   side*1.38,yEnd/2+.72,
   Z+(start+end)/2,wood
  );

  rail.rotation.x=slope;
 }

 const posts=new T.InstancedMesh(
  new T.BoxGeometry(.13,.75,.13),
  wood,24
 );

 const dummy=new T.Object3D();

 for(let i=0;i<24;i++){

  const r=start+(end-start)*(i%12)/11;

  dummy.position.set(
   i<12?-1.38:1.38,
   bridgeHeight(r)+.375,
   Z+r
  );

  dummy.updateMatrix();
  posts.setMatrixAt(i,dummy.matrix);
 }

 posts.instanceMatrix.needsUpdate=true;
 posts.computeBoundingSphere();
 legacyBridge490.add(posts);
 const bridgeModel490=bridge490(root,legacyBridge490,Z,start,end,yEnd);

 // GARDEN PATH

 const garden=new T.Group();
 garden.name='Forest Garden';
 root.add(garden);

 const pathPos=[],pathIndices=[];

 for(let i=0;i<=36;i++){

  const r=end+i*.23;

  for(const x of [-1.12,1.12]){
   pathPos.push(
    x,ground(x,Z+r)+.045,Z+r
   );
  }

  if(i<36){

   const k=i*2;

   pathIndices.push(
    k,k+2,k+1,
    k+1,k+2,k+3
   );
  }
 }

 const pathGeo=new T.BufferGeometry();

 pathGeo.setAttribute(
  'position',
  new T.Float32BufferAttribute(pathPos,3)
 );

 pathGeo.setIndex(pathIndices);
 pathGeo.computeVertexNormals();

 garden.add(new T.Mesh(
  pathGeo,
  new T.MeshStandardMaterial({
   color:0xa79a7d,roughness:1
  })
 ));

 // FLOWER GARDEN

 const blossoms=new T.InstancedMesh(
  new T.IcosahedronGeometry(1,0),
  new T.MeshStandardMaterial({
   roughness:.75
  }),
  180
 );

 const colors=[
  0xffadc7,0xe4bcff,0xffdd79,
  0xffffff,0xff8b97
 ];

 for(let i=0;i<180;i++){

  const side=i%2?1:-1;

  const x=side*(
   1.55+Math.random()*2.1
  );

  const z=Z+21+Math.random()*5;

  dummy.position.set(
   x,ground(x,z)+.16,z
  );

  dummy.scale.setScalar(
   .075+Math.random()*.06
  );

  dummy.updateMatrix();

  blossoms.setMatrixAt(i,dummy.matrix);

  blossoms.setColorAt(
   i,new T.Color(colors[i%colors.length])
  );
 }

 blossoms.instanceMatrix.needsUpdate=true;
 blossoms.instanceColor.needsUpdate=true;
 blossoms.computeBoundingSphere();

 garden.add(blossoms);

 // WATERFALL AND POND

 const waterfall=new T.Group();

 waterfall.name='Forest Waterfall';
 root.add(waterfall);

 const wx=-10,wz=Z+29;
 const wy=ground(wx,wz)+.35;

 waterfall.position.set(wx,wy,wz);

 const rocks=new T.InstancedMesh(
  new T.IcosahedronGeometry(1,1),
  stone,16
 );

 for(let i=0;i<16;i++){

  const a=i/16*PI*2;

  dummy.position.set(
   Math.cos(a)*2.1,
   i<8?.15:1.0,
   Math.sin(a)*1.65-.5
  );

  dummy.scale.set(
   .6+Math.random()*.5,
   .8+Math.random()*1.1,
   .7
  );

  dummy.rotation.set(
   Math.random()*.5,
   a,0
  );

  dummy.updateMatrix();
  rocks.setMatrixAt(i,dummy.matrix);
 }

 rocks.instanceMatrix.needsUpdate=true;
 rocks.computeBoundingSphere();

 waterfall.add(rocks);

 box(
  waterfall,2.6,3.4,1.15,
  0,1.6,-.72,stone
 );

 const pond=new T.Mesh(
  new T.CircleGeometry(2.3,40),
  new T.MeshStandardMaterial({
   color:0x338b91,
   roughness:.16,
   metalness:.18
  })
 );

 pond.rotation.x=-PI/2;
 pond.position.set(0,.08,.55);

 waterfall.add(pond);

 const fall=new T.Mesh(
  new T.PlaneGeometry(1.65,3.35),
  new T.ShaderMaterial({

   side:T.DoubleSide,
   transparent:true,
   depthWrite:false,

   uniforms:{
    uTime:clock
   },

   vertexShader:`
    varying vec2 vUv;

    void main(){
     vUv=uv;

     gl_Position=projectionMatrix*
      modelViewMatrix*vec4(position,1.);
    }
   `,

   fragmentShader:`
    varying vec2 vUv;
    uniform float uTime;

    void main(){

     float streak=sin(
      vUv.x*72.+sin(vUv.y*16.)
     );

     float flowing=sin(
      vUv.y*37.+uTime*9.+streak*2.
     );

     float edge=
      smoothstep(0.,.09,vUv.x)*
      smoothstep(0.,.09,1.-vUv.x);

     vec3 color=mix(
      vec3(.19,.55,.73),
      vec3(.76,.91,1.),
      .5+.5*flowing
     );

     gl_FragColor=vec4(color,.73*edge);

     #include <colorspace_fragment>
    }
   `
  })
 );

 fall.position.set(0,1.75,.05);
 waterfall.add(fall);

 // COLLISION GRID

 const cells=new Map();

 const key=(x,z)=>
  Math.floor(x/3)+':'+Math.floor(z/3);

 function obstacle(x,z,r){

  const k=key(x,z);

  if(!cells.has(k))cells.set(k,[]);

  cells.get(k).push({x,z,r});
 }

 const matrix=new T.Matrix4();

 nature.traverse(mesh=>{

  if(!mesh.isInstancedMesh)return;

  if(!['Natural tree trunks','Natural rocks']
   .includes(mesh.name))return;

  for(let i=0;i<mesh.count;i++){

   mesh.getMatrixAt(i,matrix);

   const e=matrix.elements;

   obstacle(
    e[12],e[14],
    Math.max(.18,Math.hypot(e[0],e[1],e[2]))
   );
  }
 });

 // Existing terrace pillars.

 for(const side of [-1,1]){

  for(const a of [25,49,73,97,121,145]){

   const q=side*a*PI/180;

   obstacle(
    Math.sin(q)*6.65,
    Z-Math.cos(q)*6.65,
    .53
   );
  }
 }

 obstacle(0,-1.8,.90);
 obstacle(wx,wz+.2,2.65);

 function clear(x,z){

  const gx=Math.floor(x/3);
  const gz=Math.floor(z/3);

  for(let i=-1;i<=1;i++){

   for(let j=-1;j<=1;j++){

    const items=cells.get(
     (gx+i)+':'+(gz+j)
    );

    if(!items)continue;

    for(const o of items){

     if(Math.hypot(x-o.x,z-o.z)
       <o.r+.23)return false;
    }
   }
  }

  return true;
 }

 function surface(x,z){

  const dz=z-Z;
  const r=Math.hypot(x,dz);

  if(r<=7.3)return 0;

  if(Math.abs(x)<=1.12&&
     dz>=start&&dz<=end){

   return bridgeModel490.height(x,dz);
  }

  const a=Math.atan2(dz,x);

  if(r>49||r<shore(a)+5)return null;

  const y=ground(x,z);

  if(y<-.32)return null;

  return y;
 }

 function canMove(x,z){

  return surface(x,z)!==null&&clear(x,z);
 }

 let nextLOD=0;

 function updateLOD(camera,t,tier,fullQuality=false){

  if(fullQuality){
  garden.visible=true;
  waterfall.visible=true;
  return;
 }
 if(t<nextLOD)return;

  nextLOD=t+.30;

  const p=camera.position;

  garden.visible=Math.hypot(
   p.x,p.z-(Z+24)
  )<(tier>=3?24:38);

  waterfall.visible=Math.hypot(
   p.x-wx,p.z-wz
  )<(tier>=3?22:36);
 }

 return{
  surface,canMove,updateLOD,
  bridgeHeight:r=>bridgeModel490.height(0,r),
  prepareBridge490:bridgeModel490.prepare
 };
}

// MOBILE PLAYER CONTROLLER

export class Explorer410{

 constructor(scene,camera,canvas,world){

  this.camera=camera;
  this.canvas=canvas;
  this.world=world;

  this.mode=0;
  this.x=0;
  this.z=5.25;
  this.y=0;

  this.yaw=0;
  this.pitch=0;
  this.speed=0;
  this.walk=0;

  this.jx=0;
  this.jy=0;

  this.joyId=null;
  this.lookId=null;

  this.keys=new Set();

  this.target=new T.Vector3();
  this.cameraPos=new T.Vector3();

  this.buildAvatar(scene);
  this.buildControls();
 }


 buildAvatar(scene){

  this.avatar=new T.Group();
  this.avatar.name='Kawaii Flying Robot';
  scene.add(this.avatar);

  this.robotCore=new T.Group();
  this.avatar.add(this.robotCore);

  this.robotEyes=[];
  this.robotDisplay=new Set();
  this.robotMouth=null;
  this.robotTime=0;
  this.avatar.visible=false;

  this.robotReady430=new Promise(resolve=>{
  new GLTFLoader().load(
   './assets/player-robot/robot-face.glb',

   gltf=>{

    const robot=gltf.scene;
    const bounds=new T.Box3().setFromObject(robot);
    const size=bounds.getSize(new T.Vector3());
    const center=bounds.getCenter(new T.Vector3());

    const scale=1.15/size.y;

    robot.scale.setScalar(scale);

    robot.position.set(
     -center.x*scale,
     -bounds.min.y*scale+.35,
     -center.z*scale
    );

    robot.traverse(o=>{

     if(!o.isMesh)return;

     o.castShadow=false;

     if(o.name.startsWith('RobotEye')){
      this.robotEyes.push(o);
     }

     if(o.name==='RobotMouth'){
      this.robotMouth=o;
     }

     if(o.name.startsWith('RobotEye')||
        o.name==='RobotMouth'){

      o.material.emissiveIntensity=0;
      this.robotDisplay.add(o.material);
     }
    });

    this.robotCore.add(robot);

    console.log('PASS: Integrated robot display');resolve(true);
   },

   undefined,
   error=>{console.error(error);resolve(false);}
  );
  });
 }

 buildControls(){

  const style=document.createElement('style');

  style.textContent=`
   #explore410{
    position:fixed;
    inset:0;
    z-index:45;
    pointer-events:none;
   }

   #explore410[hidden],
   #joy410[hidden],
   #home410[hidden]{
    display:none!important;
   }

   #mode410,#home410{
    pointer-events:auto;
    position:absolute;
    padding:10px 14px;
    color:#fff;
    border:1px solid #ffffff55;
    border-radius:12px;
    background:#101e2ddd;
    font:600 12px system-ui;
    touch-action:none;
   }

   #mode410{
    top:64px;
    left:12px;
   }

   #home410{
    top:110px;
    left:12px;
   }

   #joy410{
    pointer-events:auto;
    position:absolute;
    bottom:max(36px,env(safe-area-inset-bottom));
    left:26px;
    width:112px;
    height:112px;
    border-radius:50%;
    background:#07142070;
    border:2px solid #ffffff60;
    touch-action:none;
   }

   #stick410{
    position:absolute;
    top:32px;
    left:32px;
    width:44px;
    height:44px;
    border-radius:50%;
    background:#ffffff70;
    border:1px solid #ffffffaa;
    pointer-events:none;
   }
  `;

  document.head.append(style);

  const ui=this.ui=document.createElement('div');

  ui.id='explore410';
  ui.hidden=true;

  ui.innerHTML=`
   <button id="mode410" type="button">
    Explore
   </button>

   <button id="home410" type="button" hidden>
    Return to terrace
   </button>

   <div id="joy410" hidden>
    <div id="stick410"></div>
   </div>
  `;

  document.body.append(ui);

  this.modeButton=ui.querySelector('#mode410');
  this.homeButton=ui.querySelector('#home410');

  this.joy=ui.querySelector('#joy410');
  this.stick=ui.querySelector('#stick410');

  this.modeButton.onclick=()=>
   this.setMode((this.mode+1)%3);

  this.homeButton.onclick=()=>{
   this.resetPosition();
  };

  const moveJoy=e=>{

   const r=this.joy.getBoundingClientRect();

   let x=e.clientX-r.left-r.width/2;
   let y=e.clientY-r.top-r.height/2;

   const d=Math.max(1,Math.hypot(x,y)/43);

   x/=d;
   y/=d;

   this.jx=x/43;
   this.jy=-y/43;

   this.stick.style.transform=
    'translate('+x+'px,'+y+'px)';
  };

  this.joy.addEventListener('pointerdown',e=>{

   e.preventDefault();

   if(this.joyId!==null)return;

   this.joyId=e.pointerId;

   this.joy.setPointerCapture(e.pointerId);
   moveJoy(e);
  });

  this.joy.addEventListener('pointermove',e=>{

   if(e.pointerId===this.joyId)moveJoy(e);
  });

  const release=e=>{

   if(e.pointerId!==this.joyId)return;

   this.joyId=null;
   this.jx=this.jy=0;

   this.stick.style.transform='';
  };

  for(const event of [
   'pointerup','pointercancel','lostpointercapture'
  ])this.joy.addEventListener(event,release);

  this.canvas.addEventListener('pointerdown',e=>{

   if(!this.mode||this.ui.hidden||
      this.lookId!==null)return;

   this.lookId=e.pointerId;
   this.lastLookX=e.clientX;
   this.lastLookY=e.clientY;

   this.canvas.setPointerCapture(e.pointerId);
  });

  this.canvas.addEventListener('pointermove',e=>{

   if(e.pointerId!==this.lookId)return;

   this.yaw-=(e.clientX-this.lastLookX)*.006;

   this.pitch=clamp(
    this.pitch-(e.clientY-this.lastLookY)*.004,
    -1.05,1.05
   );

   this.lastLookX=e.clientX;
   this.lastLookY=e.clientY;
  });

  for(const event of [
   'pointerup','pointercancel','lostpointercapture'
  ])this.canvas.addEventListener(event,e=>{

   if(e.pointerId===this.lookId){
    this.lookId=null;
   }
  });

  addEventListener('keydown',e=>{

   if(!this.mode||this.ui.hidden||
      /INPUT|TEXTAREA|SELECT/.test(
       e.target?.tagName||''
      ))return;

   const k=e.key.toLowerCase();

   if(['w','a','s','d',
       'arrowup','arrowdown',
       'arrowleft','arrowright'].includes(k)){

    e.preventDefault();
    this.keys.add(k);
   }
  });

  addEventListener('keyup',e=>{
   this.keys.delete(e.key.toLowerCase());
  });

  addEventListener('blur',()=>this.stop());
 }

 stop(){

  this.keys.clear();
  this.jx=this.jy=0;

  this.joyId=null;
  this.lookId=null;

  this.stick.style.transform='';
 }

 resetPosition(){

  this.x=0;
  this.z=5.25;
  this.y=0;
  this.yaw=0;
  this.pitch=0;
  this.speed=0;

  this.stop();
 }

 setMode(mode){

  if(this.mode===0&&mode!==0){

   this.resetPosition();
   this.canvas.style.touchAction='none';
  }

  this.mode=mode;
  this.stop();

  this.modeButton.textContent=[
   'Explore',
   'First Person · Switch',
   'Third Person · Switch'
  ][mode];

  this.joy.hidden=mode===0;
  this.homeButton.hidden=mode===0;
  this.avatar.visible=mode===2;
 }

 canStep430(x,z,npc){
  if(!this.world.canMove(x,z))return false;
  if(npc){const dx=x-npc.x,dz=z-npc.z;if(dx*dx+dz*dz<.48*.48)return false;}
  return true;
 }
 update(dt,active,panelOpen,npc,night=0){

  this.ui.hidden=!active||panelOpen;

  if(!active){

   if(this.mode)this.setMode(0);

   this.avatar.visible=false;
   return false;
  }

  if(!this.mode)return false;

  if(panelOpen)this.stop();

  let mx=-(this.jx); // Joystick reverse fix 412
  let mz=this.jy;

  if(this.keys.has('w')||
     this.keys.has('arrowup'))mz+=1;

  if(this.keys.has('s')||
     this.keys.has('arrowdown'))mz-=1;

  if(this.keys.has('a')||
     this.keys.has('arrowleft'))mx-=1;

  if(this.keys.has('d')||
     this.keys.has('arrowright'))mx+=1;

  const norm=Math.max(1,Math.hypot(mx,mz));

  mx/=norm;
  mz/=norm;

  const sin=Math.sin(this.yaw);
  const cos=Math.cos(this.yaw);

  const vx=sin*mz+cos*mx;
  const vz=cos*mz-sin*mx;

  this.speed+=(Math.hypot(mx,mz)*2.65-this.speed)
   *(1-Math.exp(-dt*12));

  const dx=vx*2.65*dt;
  const dz=vz*2.65*dt;

  // Axis sliding prevents wall sticking.

  if(this.canStep430(this.x+dx,this.z,npc))this.x+=dx;

  if(this.canStep430(this.x,this.z+dz,npc))this.z+=dz;

  const y=this.world.surface(this.x,this.z);

  if(y!==null){

   this.y+=(y-this.y)*
    (1-Math.exp(-dt*18));
  }

  this.avatar.visible=this.mode===2;

  this.avatar.position.set(
   this.x,this.y,this.z
  );

  if(Math.hypot(vx,vz)>.02){

   this.avatar.rotation.y=
    Math.atan2(vx,vz);

   this.walk+=dt*9*this.speed/2.65;
  }


  this.robotTime+=dt;

  const rt=this.robotTime;
  const k=1-Math.exp(-dt*7);

  this.robotCore.position.y=
   .10+Math.sin(rt*2.4)*.085;

  this.robotCore.rotation.x+=
   (-Math.hypot(vx,vz)*.14
   -this.robotCore.rotation.x)*k;

  this.robotCore.rotation.z+=
   (-mx*.18+Math.sin(rt*1.5)*.035
   -this.robotCore.rotation.z)*k;

  const ft=performance.now()/1000;

  const blink=1-.94*Math.max(
   0,1-Math.abs(ft%4.6-2.6)/.14
  );

  const nearby=npc&&Math.hypot(
   npc.x-this.x,npc.z-this.z
  )<6;

  for(const eye of this.robotEyes){
   eye.scale.y=blink;
  }

  if(this.robotMouth){

   this.robotMouth.scale.y=
    nearby?1.15+.12*Math.sin(ft*3)
    :.95+.05*Math.sin(ft*2);
  }

  for(const mat of this.robotDisplay){
   mat.emissiveIntensity=
    Math.max(0,night)*1.25;
  }

  if(this.mode===1){

   this.camera.position.set(
    this.x,this.y+1.57,this.z
   );

   this.target.set(
    this.x+sin*Math.cos(this.pitch),
    this.y+1.57+Math.sin(this.pitch),
    this.z+cos*Math.cos(this.pitch)
   );

  }else{

   let distance=3.1;

   // Prevent chase camera from entering
   // water, terrain or solid obstacles.

   while(distance>.45){

    const x=this.x-sin*distance;
    const z=this.z-cos*distance;

    if(this.world.canMove(x,z))break;

    distance-=.20;
   }

   const cx=this.x-sin*distance;
   const cz=this.z-cos*distance;

   const cy=this.world.surface(cx,cz);

   this.camera.position.set(
    cx,
    Math.max(
     this.y+2.1,
     (cy??this.y)+1.5
    ),
    cz
   );

   this.target.set(
    this.x+sin*.4,
    this.y+1.15+this.pitch*.65,
    this.z+cos*.4
   );
  }

  this.camera.lookAt(this.target);

  const fov=this.mode===1?66:58;

  if(this.camera.fov!==fov){

   this.camera.fov=fov;
   this.camera.updateProjectionMatrix();
  }

  return true;
 }
}

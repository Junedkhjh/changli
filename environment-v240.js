
import * as T from 'three';
import {mergeGeometries} from
 'three/addons/utils/BufferGeometryUtils.js';

export function courtyard(scene){

 const G=new T.Group();
 G.name='Golden Sanctuary V2.4';
 scene.add(G);

 const Z=2.25;
 const R=7.6;
 const PI=Math.PI;

 const sun=new T.Vector3(-.38,.24,-.89).normalize();
 const moon=new T.Vector3(.35,.65,-.67).normalize();

 scene.fog=new T.FogExp2(0xd4a16b,.012);

 let seed=240;
 const rand=()=>(
  (seed=(Math.imul(seed,1664525)+1013904223)>>>0)
  /4294967296
 );

 // PROCEDURAL MATERIAL TEXTURES

 function texture(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;
  c.height=h;

  draw(c.getContext('2d'),w,h);

  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
 }

 function stoneTexture(base){

  return texture(512,512,(c,w,h)=>{

   c.fillStyle=base;
   c.fillRect(0,0,w,h);

   for(let i=0;i<16000;i++){
    c.fillStyle=rand()>.5
     ?`rgba(255,240,210,${rand()*.09})`
     :`rgba(0,0,0,${rand()*.12})`;

    c.fillRect(
     rand()*w,rand()*h,
     1+rand()*5,1+rand()*3
    );
   }

   for(let i=0;i<38;i++){
    c.beginPath();
    c.strokeStyle='rgba(45,35,30,.06)';
    let y=rand()*h;
    c.moveTo(0,y);
    c.bezierCurveTo(150,y+30,340,y-30,w,y+8);
    c.stroke();
   }
  });
 }

 const stoneTex=stoneTexture('#b6a68c');
 const tealTex=stoneTexture('#52696b');

 function mat(color,opts={}){
  return new T.MeshStandardMaterial({
   color,roughness:.78,...opts
  });
 }

 const stone=mat(0xe0d3bd,{map:stoneTex});
 const teal=mat(0xa1b4b1,{map:tealTex});
 const dark=mat(0x293b3e);
 const red=mat(0x694239);
 const gold=mat(0xcda45b,{
  metalness:.45,roughness:.35
 });
 const bronze=mat(0x8e693b,{
  metalness:.3,roughness:.58
 });
 const glow=new T.MeshBasicMaterial({
  color:0xffdca0
 });

 // BATCHED ARCHITECTURE

 const batches=new Map();
 const dummy=new T.Object3D();

 function add(g,m,x=0,y=0,z=0,
              rx=0,ry=0,rz=0){

  dummy.position.set(x,y,z);
  dummy.rotation.set(rx,ry,rz);
  dummy.updateMatrix();

  g.applyMatrix4(dummy.matrix);

  if(g.index){
   const old=g;
   g=g.toNonIndexed();
   old.dispose();
  }

  if(!batches.has(m))batches.set(m,[]);
  batches.get(m).push(g);
 }

 const box=(w,h,d,x,y,z,m,ry=0)=>
  add(new T.BoxGeometry(w,h,d),
   m,x,y,z,0,ry,0);

 const cyl=(a,b,h,x,y,z,m,n=12)=>
  add(new T.CylinderGeometry(a,b,h,n),
   m,x,y,z);

 function ring(r,t,x,y,z,m){
  add(new T.TorusGeometry(r,t,5,64),
   m,x,y,z,PI/2);
 }

 function tube(points,r,m){

  const curve=new T.CatmullRomCurve3(
   points.map(p=>new T.Vector3(...p))
  );

  add(new T.TubeGeometry(
   curve,Math.min(40,points.length*3),
   r,5,false
  ),m);
 }

 // GOLDEN CLOUD SKY

 const cloudMap=new T.TextureLoader().load(
  './assets/world/clouds.jpg'
 );

 cloudMap.wrapS=cloudMap.wrapT=T.RepeatWrapping;

 const clock={value:0};

 const skyMat=new T.ShaderMaterial({
  side:T.BackSide,
  depthWrite:false,
  uniforms:{
   clouds:{value:cloudMap},
   sun:{value:sun},
   time:clock
  },

  vertexShader:`
   varying vec3 v;
   void main(){
    v=position;
    gl_Position=projectionMatrix*
     modelViewMatrix*vec4(position,1.);
   }
  `,

  fragmentShader:`
   varying vec3 v;
   uniform sampler2D clouds;
   uniform vec3 sun;
   uniform float time;

   void main(){

    vec3 d=normalize(v);
    float h=max(d.y,0.);
    float a=atan(d.z,d.x)/6.283185+.5;

    vec3 horizon=vec3(1.,.69,.32);
    vec3 zenith=vec3(.22,.20,.17);

    vec3 col=mix(
     horizon,zenith,pow(h,.65)
    );

    float s=max(dot(d,sun),0.);

    col+=vec3(1.,.48,.11)*pow(s,9.)*.65;

    vec2 uv=vec2(
     a+time*.0007,
     clamp(h,.015,.99)
    );

    float c=texture2D(clouds,uv).r;
    float c2=texture2D(clouds,uv*2.).r;

    float cloud=smoothstep(
     .20,.74,c*.83+c2*.17
    )*smoothstep(.02,.15,h);

    vec3 shadow=vec3(.25,.22,.18);
    vec3 lit=vec3(1.,.74,.43);

    vec3 cloudColor=mix(
     shadow,lit,smoothstep(.32,.83,c)
    );

    cloudColor+=vec3(.32,.14,.035)*pow(s,5.);

    col=mix(col,cloudColor,cloud*.92);

    col+=vec3(1.,.84,.48)*
     smoothstep(.998,.9996,s)*1.8;

    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }
  `
 });

 const sky=new T.Mesh(
  new T.SphereGeometry(65,40,24),skyMat
 );

 sky.position.z=Z;
 sky.renderOrder=-10;
 G.add(sky);

 // DETAILED CIRCULAR FLOOR

 const floorTex=texture(1536,1536,(c,w,h)=>{

  c.fillStyle='#928674';
  c.fillRect(0,0,w,h);

  const step=96;

  for(let y=0;y<h;y+=step){
   for(let x=0;x<w;x+=step){

    const n=Math.floor(115+rand()*40);

    c.fillStyle=`rgb(${n+12},${n+4},${n-8})`;

    c.fillRect(
     x+2,y+2,step-4,step-4
    );
   }
  }

  c.translate(w/2,h/2);

  function circle(r,fill,stroke,width=5){
   c.beginPath();
   c.arc(0,0,r,0,PI*2);
   if(fill){
    c.fillStyle=fill;
    c.fill();
   }
   if(stroke){
    c.strokeStyle=stroke;
    c.lineWidth=width;
    c.stroke();
   }
  }

  circle(510,'#2c4448','#d9ae65',12);
  circle(480,'#394e50','#8e6838',4);
  circle(405,'#253d40','#dfb56f',8);

  for(let i=0;i<8;i++){

   c.save();
   c.rotate(i*PI/4);

   c.beginPath();
   c.moveTo(0,-88);
   c.bezierCurveTo(-145,-155,-120,-290,0,-390);
   c.bezierCurveTo(120,-290,145,-155,0,-88);
   c.closePath();

   c.fillStyle=i%2?'#344f53':'#203a3e';
   c.fill();
   c.strokeStyle='#e0b66f';
   c.lineWidth=7;
   c.stroke();

   c.beginPath();
   c.moveTo(0,-400);
   c.lineTo(38,-455);
   c.lineTo(0,-490);
   c.lineTo(-38,-455);
   c.closePath();
   c.strokeStyle='#c69c59';
   c.lineWidth=5;
   c.stroke();

   c.restore();
  }

  circle(105,'#30494b','#dfb66f',8);
  circle(73,'#20383b','#987746',4);

  for(let r of [530,545,650,685,725]){
   circle(r,null,'#c8a269',5);
  }

  for(let i=0;i<72;i++){
   c.save();
   c.rotate(i*PI/36);
   c.strokeStyle='#af8b55';
   c.lineWidth=3;
   c.strokeRect(-4,-680,8,17);
   c.restore();
  }

  for(let i=0;i<26000;i++){
   c.fillStyle=rand()>.5
    ?'rgba(255,220,180,.045)'
    :'rgba(0,0,0,.07)';
   c.fillRect(
    rand()*w-w/2,rand()*h-h/2,
    rand()*5+1,2
   );
  }
 });

 const floor=new T.Mesh(
  new T.CircleGeometry(R,96),
  mat(0xffffff,{
   map:floorTex,
   roughness:.63,
   metalness:.06
  })
 );

 floor.rotation.x=-PI/2;
 floor.position.set(0,-.002,Z);
 floor.receiveShadow=true;
 G.add(floor);

 cyl(R,R+.12,.34,0,-.19,Z,dark,96);

 ring(7.42,.024,0,.015,Z,gold);
 ring(7.10,.017,0,.012,Z,bronze);

 // CURVED SANCTUARY COLUMNS

 const rad=a=>a*PI/180;

 const at=(a,r=6.65)=>[
  Math.sin(rad(a))*r,
  Z-Math.cos(rad(a))*r
 ];

 function lathe(p,m,x,z){
  add(new T.LatheGeometry(
   p.map(v=>new T.Vector2(...v)),16
  ),m,x,0,z);
 }

 function pillar(a){

  const [x,z]=at(a);

  box(.93,.16,.91,x,.08,z,stone);
  box(.78,.10,.76,x,.21,z,gold);
  box(.69,.18,.67,x,.35,z,stone);

  lathe([
   [.27,.40],[.27,.52],
   [.19,.68],[.18,1.45],
   [.26,1.65],[.29,1.75]
  ],red,x,z);

  lathe([
   [.30,1.70],[.33,1.83],
   [.25,2.01],[.22,2.30],
   [.22,2.65],[.32,2.98],
   [.41,3.15],[.42,3.28],
   [.34,3.40],[.34,3.52]
  ],teal,x,z);

  for(const [y,r] of [
   [.53,.27],[1.68,.28],
   [1.84,.33],[3.15,.41],
   [3.28,.42]
  ])ring(r,.019,x,y,z,bronze);

  box(.82,.13,.82,x,3.53,z,dark);
  box(.93,.11,.91,x,3.64,z,teal);
  box(.95,.035,.94,x,3.71,z,gold);

  for(let i=0;i<4;i++){

   const q=rad(a+i*90);

   tube([
    [x+Math.cos(q)*.24,2,z+Math.sin(q)*.24],
    [x+Math.cos(q)*.23,2.55,z+Math.sin(q)*.23],
    [x+Math.cos(q)*.32,3,z+Math.sin(q)*.32]
   ],.023,dark);
  }
 }

 // SOLID SCALLOPED ARCHES

 function arch(a,b){

  const [x1,z1]=at(a);
  const [x2,z2]=at(b);

  const span=Math.hypot(x2-x1,z2-z1);
  const half=span/2;

  const x=(x1+x2)/2;
  const z=(z1+z2)/2;
  const ry=-Math.atan2(z2-z1,x2-x1);

  const shape=new T.Shape();

  shape.moveTo(-half,4.48);
  shape.lineTo(half,4.48);
  shape.lineTo(half,3.60);
  shape.lineTo(half-.23,3.60);

  const points=[];

  for(let i=0;i<=28;i++){

   const u=i/28;

   const xx=(half-.23)*(1-2*u);

   const yy=3.60+
    .63*Math.sin(PI*u)+
    .055*Math.sin(PI*u*5);

   shape.lineTo(xx,yy);
   points.push([xx,yy]);
  }

  shape.lineTo(-half,3.60);
  shape.closePath();

  const geo=new T.ExtrudeGeometry(
   shape,{
    depth:.40,
    bevelEnabled:true,
    bevelSize:.035,
    bevelThickness:.035,
    bevelSegments:1,
    steps:1
   }
  );

  geo.translate(0,0,-.20);
  add(geo,teal,x,0,z,0,ry);

  const local=(u,y,v)=>[
   x+Math.cos(ry)*u+Math.sin(ry)*v,
   y,
   z-Math.sin(ry)*u+Math.cos(ry)*v
  ];

  for(let side of [-1,1]){

   tube(points.map(
    p=>local(p[0],p[1],.24*side)
   ),.024,bronze);

   const eye=[];

   for(let i=0;i<=32;i++){
    const q=i/32*PI*2;

    eye.push(local(
     .27*Math.cos(q),
     4.33+.065*Math.sin(q),
     .245*side
    ));
   }

   tube(eye,.016,gold);
  }

  box(span+.08,.15,.62,x,4.49,z,dark,ry);
  box(span+.1,.05,.65,x,4.59,z,gold,ry);
  box(span+.13,.12,.76,x,4.68,z,red,ry);
  box(span+.14,.04,.78,x,4.76,z,bronze,ry);
 }

 for(const side of [-1,1]){

  const angles=[
   25,49,73,97,121,145
  ].map(a=>a*side);

  angles.forEach(pillar);

  for(let i=0;i<angles.length-1;i++){
   arch(angles[i],angles[i+1]);
  }
 }

 // OUTER BALUSTRADES

 for(const start of [-151,-22,8,151]){

  for(let i=0;i<5;i++){
   const [x,z]=at(start+i*3,7.12);

   box(.19,.12,.19,x,.06,z,stone);
   cyl(.058,.083,.48,x,.32,z,stone,8);
   box(.20,.07,.20,x,.59,z,gold);
  }

  const [x1,z1]=at(start,7.12);
  const [x2,z2]=at(start+12,7.12);

  box(
   Math.hypot(x2-x1,z2-z1)+.18,
   .12,.23,
   (x1+x2)/2,.67,(z1+z2)/2,
   stone,-Math.atan2(z2-z1,x2-x1)
  );
 }

 // CENTRAL SPIRE & GLOWING GATEWAYS

 const TZ=-10.7;

 box(3.2,.30,6.5,0,-.15,-7.4,stone);
 box(2.65,.08,6.4,0,.03,-7.4,dark);

 for(let i=0;i<5;i++){

  const z=-5.8-i*1.03;
  const w=1.38-i*.075;
  const h=3.75+i*.18;

  for(let side of [-1,1]){
   box(.27,h,.30,side*w,h/2,z,dark);
   box(.07,h,.06,side*w,h/2,z+.18,gold);
   box(.42,.20,.40,side*w,.10,z,stone);
  }

  const pts=[];

  for(let k=0;k<=24;k++){
   const u=k/24;

   pts.push([
    w*(1-2*u),
    h+.42*Math.sin(PI*u)+
    .07*Math.sin(PI*u*5),
    z
   ]);
  }

  tube(pts,.10,dark);

  tube(pts.map(p=>[
   p[0],p[1]-.085,p[2]+.10
  ]),.025,glow);
 }

 cyl(1.7,2.2,.62,0,.17,TZ,dark,8);
 cyl(1.03,1.66,3.5,0,2.05,TZ,dark,8);
 cyl(.66,1.22,4.4,0,5.75,TZ,stone,8);
 cyl(.09,.79,4.1,0,9.95,TZ,dark,8);
 cyl(.012,.12,1.5,0,12.5,TZ,gold,8);

 for(let i=0;i<8;i++){

  const a=i*PI/4;

  tube([
   [1.9*Math.cos(a),.45,TZ+1.9*Math.sin(a)],
   [1.1*Math.cos(a),3.5,TZ+1.1*Math.sin(a)],
   [.78*Math.cos(a),7.7,TZ+.78*Math.sin(a)],
   [.11*Math.cos(a),12,TZ+.11*Math.sin(a)]
  ],.058,bronze);
 }

 // CALIBRATED CHAIR

 const chair=new T.Group();

 chair.position.set(-.72,0,-.75);
 chair.scale.y=.78;
 G.add(chair);

 function ch(w,h,d,x,y,z,m=dark){

  const o=new T.Mesh(
   new T.BoxGeometry(w,h,d),m
  );

  o.position.set(x,y,z);
  o.castShadow=true;
  o.receiveShadow=true;
  chair.add(o);
 }

 for(let x of [-.30,.30]){
  for(let z of [-.27,.27]){
   ch(.075,.54,.075,x,.27,z,bronze);
  }

  ch(.075,.67,.075,x,.91,-.28);
  ch(.075,.24,.075,x,.73,.24);
  ch(.10,.08,.68,x,.87,0,gold);
 }

 ch(.75,.10,.68,0,.55,0);
 ch(.69,.06,.60,0,.62,.01,red);
 ch(.70,.08,.10,0,1.24,-.28,gold);

 for(let i=-2;i<=2;i++){
  ch(.065,.47,.065,i*.12,.98,-.28);
 }

 // MERGE STATIC GEOMETRY

 for(const [m,list] of batches){

  const geo=mergeGeometries(list,false);

  if(!geo)throw Error(
   'Environment geometry merge failed'
  );

  list.forEach(g=>g.dispose());

  const o=new T.Mesh(geo,m);
  o.castShadow=m!==glow;
  o.receiveShadow=m!==glow;

  G.add(o);
 }

 // ANIMATED GOLDEN OCEAN

 const waterMat=new T.ShaderMaterial({

  uniforms:{
   time:clock,
   sun:{value:sun}
  },

  vertexShader:`
   varying vec3 p;

   void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    p=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }
  `,

  fragmentShader:`
   varying vec3 p;
   uniform float time;
   uniform vec3 sun;

   void main(){

    float a=sin(p.x*2.4+p.z*3.1+time*.7);
    float b=sin(p.x*7.-p.z*5.1-time*1.3);

    vec3 n=normalize(
     vec3(a*.035,1.,b*.025)
    );

    vec3 v=normalize(cameraPosition-p);

    float fresnel=pow(
     1.-max(dot(n,v),0.),3.
    );

    vec3 col=mix(
     vec3(.16,.13,.10),
     vec3(.75,.49,.23),
     fresnel
    );

    float s=pow(
     max(dot(reflect(-v,n),sun),0.),36.
    );

    col+=vec3(1.,.67,.29)*s;
    col+=(a+b)*.013;

    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }
  `
 });

 const ocean=new T.Mesh(
  new T.PlaneGeometry(118,118),
  waterMat
 );

 ocean.rotation.x=-PI/2;
 ocean.position.set(0,-.47,Z);
 G.add(ocean);

 // EXISTING ENGINE COMPATIBILITY

 const state={
  day:.92,sun,moon,phase:.45
 };

 function tick(dt,t){
  clock.value=t;
  return state;
 }

 tick.animateWater=t=>{
  clock.value=t;
 };

 tick.setClock=()=>{};
 tick.setDetail=()=>{};
 tick.setReflectionHz=()=>{};
 tick.setReflectionSize=()=>{};
 tick.invalidateReflection=()=>{};

 return tick;
}


import * as T from 'three';
import {prepareImpostors530,prepareCloud530} from './impostor-v530.mjs?v=530';
import {prepareForest520} from './forest-v520.mjs?v=520';
import {loadOceanModel510} from './ocean-model-v510.mjs?v=540';
import {oceanGeometry500,oceanVertex500,oceanFragment500} from './ocean-v500.mjs?v=500';
 import {prepareFloor480}
 from './floor-v480.mjs?v=480';
 import {createLake470,lakeShader470}
 from './lake-v470.mjs?v=470';
import {starTexture440,moonTexture440,skyFragment440,waterFragment440} from './sky-realism-v440.mjs?v=440';
import {skyHigh460,waterHigh460,enhanceStatic460} from './cinematic-v460.mjs?v=460';
 import {spatialNature420}
 from './performance-v420.mjs?v=430';
 import {buildWorld410}
 from './exploration-v410.mjs?v=530';
import {
 weather400,starTexture400,moon400,
 natureWind400,rain400
} from './world-v400.mjs?v=520';
import {addAmbientLife342} from './ambient-v342.mjs?v=430';
import {addNature330} from './nature-v330.mjs?v=521';
import {bakeFloor270} from './render-v270.mjs';
import {ClusterLOD280} from './render-v280.mjs?v=420';
import {mergeGeometries} from
 'three/addons/utils/BufferGeometryUtils.js';

export function courtyard(scene,highGraphics460=false){
 const lod270=new ClusterLOD280();
 let cacheRev290=0;
 const mode290=new URLSearchParams(location.search).get('fncp');
 const tone290=mode290==='focus'||mode290==='cache';

 const G=new T.Group();
 G.name='Golden Sanctuary V2.4';
 scene.add(G);

 const Z=2.25;
 const R=7.6;
 const PI=Math.PI;

 const sun=new T.Vector3(-.38,.24,-.89).normalize();
 const moon=new T.Vector3(.35,.65,-.67).normalize();

 scene.fog=new T.FogExp2(0xb4c8cb,.012);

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

 const materialCache270=new Map();
 function mat(color,opts={}){
  const id=JSON.stringify([color,Object.keys(opts).sort().map(k=>[k,opts[k]?.isTexture?opts[k].uuid:opts[k]])]);
  if(!materialCache270.has(id))materialCache270.set(id,new T.MeshStandardMaterial({color,roughness:.78,...opts}));
  return materialCache270.get(id);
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
              rx=0,ry=0,rz=0,low=null,optional=false){

  dummy.position.set(x,y,z);
  dummy.scale.set(1,1,1);
  dummy.rotation.set(rx,ry,rz);
  dummy.updateMatrix();

  function bake(geo){
   geo.applyMatrix4(dummy.matrix);
   if(geo.index){const original=geo;geo=geo.toNonIndexed();original.dispose();}
   return geo;
  }
  g=bake(g);
  if(low)low=bake(low);

  // Spatial batches: material + world cell.
  const CELL=4.0;

  g.computeBoundingBox();

  const b=g.boundingBox;

  const cx=(b.min.x+b.max.x)*.5;
  const cz=(b.min.z+b.max.z)*.5;

  const large=
   b.max.x-b.min.x>CELL||
   b.max.z-b.min.z>CELL;

  const cell=large?'large':
   Math.floor(cx/CELL)+':' +
   Math.floor(cz/CELL);

  if(!batches.has(m))
   batches.set(m,new Map());

  const cells=batches.get(m);

  if(!cells.has(cell))
   cells.set(cell,[]);

  cells.get(cell).push({high:g,low,optional});
 }

 const repeated270=new Map();
 const pillarPositions270=[];
 function primitive270(key,make,makeLow,m,x,y,z,rx=0,ry=0,rz=0,optional=false,sx=1,sy=1,sz=1){
  // Four broad sectors keep instancing useful without merging the whole world.
  const sector=(x<0?'L':'R')+(z<Z?'B':'F');
  const id=m.uuid+'|'+key+'|'+sector;
  let entry=repeated270.get(id);
  if(!entry){entry={make,makeLow,m,optional,transforms:[]};repeated270.set(id,entry);}
  entry.transforms.push([x,y,z,rx,ry,rz,sx,sy,sz]);
 }
 const box=(w,h,d,x,y,z,m,ry=0)=>{
  // A single unit box can represent many differently sized boxes.
  primitive270('unit-box',()=>new T.BoxGeometry(1,1,1),null,m,x,y,z,0,ry,0,false,w,h,d);
  // Register actual opaque solid boxes only, never an entire mesh's bounding box.
  if(ry===0&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!m.alphaMap&&m.depthWrite)
   lod270.solidBox(x,y,z,w,h,d);
 };
 const cyl=(a,b,h,x,y,z,m,n=12)=>primitive270(
  ['cyl',a,b,h,n].join(','),()=>new T.CylinderGeometry(a,b,h,n),
  n>8?()=>new T.CylinderGeometry(a,b,h,Math.max(6,Math.round(n/2))):null,m,x,y,z);
 function ring(r,t,x,y,z,m){
  primitive270(['ring',r,t].join(','),()=>new T.TorusGeometry(r,t,5,64),
   ()=>new T.TorusGeometry(r,t,4,24),m,x,y,z,PI/2,0,0,r<.12);
 }
 function tube(points,r,m){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const n=Math.min(40,points.length*3);
  add(new T.TubeGeometry(curve,n,r,5,false),m,0,0,0,0,0,0,
   new T.TubeGeometry(curve,Math.max(4,Math.ceil(n*.55)),r,4,false));
 }

 // GOLDEN CLOUD SKY

 let settleCloud450;
 const cloudReady450=new Promise(resolve=>{settleCloud450=resolve;});
 const cloudMap=new T.TextureLoader().load(
  './assets/world/clouds.jpg',()=>{cacheRev290++;settleCloud450(true);},
  undefined,()=>settleCloud450(false)
 );

 cloudMap.wrapS=cloudMap.wrapT=T.RepeatWrapping;

 const clock={value:0};
 const solarDay={value:1};
 const solarTwilight={value:0};
 const solarVisible={value:1};
 const weatherCloud400={value:0};
 const stars400={value:starTexture440()};
 const moonSurface440={value:moonTexture440()};
 const skyLatitude440={value:new T.Vector2(Math.sin(26.9124*Math.PI/180),Math.cos(26.9124*Math.PI/180))};
 const sidereal400={value:0};
 let weatherTier400=0;

 const opt540=new URLSearchParams(location.search).get('opt540')!=='0';
 const skyMat=new T.ShaderMaterial({
  side:T.BackSide,
  depthWrite:false,
  uniforms:{
   clouds:{value:cloudMap},
   uStars:stars400,
   uMoon440:moonSurface440,
   uLat440:skyLatitude440,
   uSidereal:sidereal400,
   sun:{value:sun},
   moon:{value:moon},
   uDay:solarDay,
   uTwilight:solarTwilight,
   uSunVisible:solarVisible,uWeather:weatherCloud400,
   time:clock
  },

  vertexShader:`
   varying vec3 v;
   void main(){
    v=position;
    gl_Position=projectionMatrix*
     modelViewMatrix*vec4(position,1.);
    ${opt540?'gl_Position.z=gl_Position.w;':''}
   }
  `,

  fragmentShader:highGraphics460?skyHigh460(skyFragment440):skyFragment440

 });

 const useImpostors530=new URLSearchParams(location.search).get('impostor')!=='legacy';
 const cloudsReady530=useImpostors530?prepareCloud530(T,skyMat,skyFragment440).then(ok=>{cacheRev290++;return ok;}).catch(e=>{console.warn('Cloud field fallback',e);return false;}):Promise.resolve(false);
 const sky=new T.Mesh(
  new T.SphereGeometry(65,40,24),skyMat
 );

 sky.position.z=Z;
 sky.renderOrder=opt540?1000:-10;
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
  const profile=p.map(v=>new T.Vector2(...v));
  primitive270('lathe:'+JSON.stringify(p),()=>new T.LatheGeometry(profile,16),
   ()=>new T.LatheGeometry(profile,8),m,x,0,z);
 }

 function pillar(a){

  const [x,z]=at(a);
  pillarPositions270.push([x,z]);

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

 
// IMPERIAL THRONE V2.4.1

const THX = 0, THZ = -1.65;

function tbox(w,h,d,x,y,z,m){
  box(w,h,d,THX + x, y, THZ + z, m);
}

function tpanel(shape, matRef, x, y, z, depth=0.04, bevel=0.008, rx=0, ry=0, rz=0){
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 20
  });
  add(geo, matRef, THX + x, y, THZ + z, rx, ry, rz);
}

function ttube(points, r, matRef){
  tube(points.map(p => [THX + p[0], p[1], THZ + p[2]]), r, matRef);
}

// ===== BASE PLATFORM =====
tbox(1.42,0.08,.92,0,0.04,-.22,dark);
tbox(1.34,0.03,.84,0,0.095,-.22,bronze);
tbox(1.22,0.13,.76,0,0.18,-.22,mat(0x5f8a88,{map:tealTex,roughness:.72}));
tbox(1.28,0.035,.80,0,0.255,-.22,mat(0xc49b62,{metalness:.58,roughness:.42}));

// ===== SEAT CORE =====
tbox(1.02,.14,.50,0,.34,-.15,mat(0x35575a,{map:tealTex,roughness:.66}));
tbox(1.10,.04,.68,0,.405,-.02,mat(0xc79a63,{metalness:.55,roughness:.38}));

// seat cushion
{
  const seat = new T.Shape();
  seat.moveTo(-0.39,-0.28);
  seat.lineTo(0.39,-0.28);
  seat.quadraticCurveTo(0.44,-0.28,0.44,-0.22);
  seat.lineTo(0.44,0.22);
  seat.quadraticCurveTo(0.44,0.29,0.37,0.29);
  seat.lineTo(-0.37,0.29);
  seat.quadraticCurveTo(-0.44,0.29,-0.44,0.22);
  seat.lineTo(-0.44,-0.22);
  seat.quadraticCurveTo(-0.44,-0.28,-0.39,-0.28);
  const geo = new T.ExtrudeGeometry(seat,{
    depth:0.08,
    bevelEnabled:true,
    bevelSize:0.012,
    bevelThickness:0.012,
    bevelSegments:3,
    steps:1,
    curveSegments:18
  });
  add(geo, mat(0xb8aa8d,{map:stoneTex,roughness:1}), THX, 0.415, THZ + 0.07, -PI/2, 0, 0);
}

// ===== BACKREST SHIELD =====
{
  const shield = new T.Shape();
  shield.moveTo(-0.42,0.34);
  shield.bezierCurveTo(-0.56,0.84,-0.55,1.24,-0.56,1.74);
  shield.bezierCurveTo(-0.58,2.03,-0.38,2.22,-0.17,2.36);
  shield.quadraticCurveTo(-0.05,2.45,0,2.56);
  shield.quadraticCurveTo(0.05,2.45,0.17,2.36);
  shield.bezierCurveTo(0.38,2.22,0.58,2.03,0.56,1.74);
  shield.bezierCurveTo(0.55,1.24,0.56,0.84,0.42,0.34);
  shield.closePath();

  tpanel(shield, mat(0x35575a,{map:tealTex,roughness:.68}), 0, 0.23, -0.52, 0.18, 0.02);
  tpanel(shield, mat(0x88a39e,{map:tealTex,roughness:.56}), 0, 0.24, -0.34, 0.04, 0.01);

  const pts = shield.getPoints(40);
  ttube(pts.map(p => [p.x, p.y + 0.23, -0.33]), 0.025, mat(0xcaa46c,{metalness:.62,roughness:.35}));
  ttube(pts.map(p => [p.x, p.y + 0.23, -0.53]), 0.014, bronze);
}

// ===== EYE EMBLEM =====
{
  const eye = new T.Shape();
  eye.moveTo(-0.28,0);
  eye.quadraticCurveTo(0,0.19,0.28,0);
  eye.quadraticCurveTo(0,-0.19,-0.28,0);
  tpanel(eye, mat(0x6e4b34,{metalness:.22,roughness:.8}), 0, 2.09, -0.30, 0.03, 0.005);

  const iris = new T.Shape();
  iris.absellipse(0,0,0.065,0.065,0,Math.PI*2,false,0);
  tpanel(iris, mat(0xd7b171,{metalness:.7,roughness:.28}), 0, 2.09, -0.265, 0.018, 0.003);

  ttube([[-0.28,2.09,-0.245],[0,2.18,-0.245],[0.28,2.09,-0.245]],0.012,mat(0xd7b171,{metalness:.7,roughness:.28}));
  ttube([[-0.28,2.09,-0.245],[0,2.00,-0.245],[0.28,2.09,-0.245]],0.012,mat(0xd7b171,{metalness:.7,roughness:.28}));
}

// ===== FRONT RELIEF LINES =====
for(const s of [-1,1]){
  ttube([[0,0.78,-0.25],[0.12*s,0.98,-0.23],[0.26*s,1.18,-0.22],[0.40*s,1.20,-0.22]],0.014,mat(0xcaa46c,{metalness:.62,roughness:.35}));
  ttube([[0,1.08,-0.25],[0.13*s,1.34,-0.23],[0.31*s,1.52,-0.22],[0.44*s,1.73,-0.22]],0.014,mat(0xcaa46c,{metalness:.62,roughness:.35}));
  ttube([[0,1.46,-0.25],[0.11*s,1.66,-0.23],[0.24*s,1.86,-0.22],[0.39*s,2.02,-0.22]],0.012,bronze);
}

// ===== TOP SPIRES =====
for(let i=-2;i<=2;i++){
  const h = i===0 ? 0.52 : (Math.abs(i)===1 ? 0.36 : 0.24);
  add(new T.ConeGeometry(0.042,h,5), mat(0xcaa46c,{metalness:.62,roughness:.35}), THX + i*0.16, 2.58 + h/2 - Math.abs(i)*0.06, THZ - 0.37);
}

// ===== SIDE SUPPORTS / ARMRESTS =====
for(const s of [-1,1]){
  ttube([[0.52*s,0.25,0.34],[0.50*s,0.44,0.28],[0.48*s,0.63,0.16],[0.48*s,0.73,-0.22]],0.09,mat(0x6f948e,{map:tealTex,roughness:.7}));
  ttube([[0.52*s,0.25,0.34],[0.50*s,0.44,0.28],[0.48*s,0.63,0.16],[0.48*s,0.73,-0.22]],0.02,mat(0xcaa46c,{metalness:.62,roughness:.35}));

  tbox(0.23,0.07,0.70,0.48*s,0.74,-0.03,dark);
  tbox(0.24,0.03,0.73,0.48*s,0.79,-0.03,mat(0xcaa46c,{metalness:.62,roughness:.35}));

  tbox(0.10,0.38,0.72,0.54*s,0.42,-0.02,mat(0x744a39,{metalness:.2,roughness:.85}));

  for(let i=0;i<3;i++){
    const z = -0.24 + i*0.23;
    ttube([
      [0.58*s,0.31,z],
      [0.64*s,0.38,z+0.05],
      [0.62*s,0.49,z+0.08],
      [0.56*s,0.56,z+0.01]
    ],0.01,mat(0xcaa46c,{metalness:.62,roughness:.35}));
  }
}

// ===== FEATHER WINGS =====
function feather(side,x,y,len,bend,z){
  const f = new T.Shape();
  f.moveTo(side*x,y);
  f.bezierCurveTo(side*(x+0.12),y+0.03,side*(x+bend),y+len*0.48,side*(x+bend),y+len);
  f.bezierCurveTo(side*(x+bend-0.10),y+len*0.65,side*(x+0.03),y+len*0.36,side*x,y);
  f.closePath();
  tpanel(f, mat(0xc8a16a,{metalness:.58,roughness:.38}), 0, 0, z, 0.028, 0.008);
  ttube([
    [side*x,y,z+0.03],
    [side*(x+bend*0.45),y+len*0.38,z+0.03],
    [side*(x+bend*0.80),y+len*0.72,z+0.03],
    [side*(x+bend),y+len,z+0.03]
  ],0.007,bronze);
}

for(const s of [-1,1]){
  for(let i=0;i<5;i++){
    feather(s,0.44+i*0.02,1.26+i*0.07,0.46+i*0.10,0.20+i*0.06,-0.39-i*0.01);
  }
  for(let i=0;i<5;i++){
    feather(s,0.44+i*0.02,0.42+i*0.06,0.33+i*0.08,0.22+i*0.05,-0.05-i*0.014);
  }
}

// ===== REAR FILIGREE =====
for(const s of [-1,1]){
  for(let i=0;i<7;i++){
    const y = 0.72 + i*0.22;
    ttube([
      [0,y,-0.56],
      [0.10*s,y+0.08,-0.56],
      [0.24*s,y+0.17,-0.56],
      [0.36*s,y+0.31,-0.56],
      [0.20*s,y+0.36,-0.56],
      [0.08*s,y+0.20,-0.56],
      [0,y+0.10,-0.56]
    ],0.007,mat(0xcaa46c,{metalness:.62,roughness:.35}));
  }
}
ttube([[0,0.62,-0.56],[0,1.04,-0.56],[0,1.46,-0.56],[0,1.92,-0.56],[0,2.34,-0.56]],0.012,mat(0xcaa46c,{metalness:.62,roughness:.35}));

// ===== FRONT ORNAMENT ON BASE =====
for(const s of [-1,1]){
  ttube([[0,.29,.115],[.13*s,.33,.115],[.28*s,.36,.115],[.42*s,.32,.115]],0.012,mat(0xcaa46c,{metalness:.62,roughness:.35}));
}


 // Build repeated primitives and spatial batches once, before rendering.
 bakeFloor270(floorTex,sun,R,Z,pillarPositions270);
 for(const entry of repeated270.values()){
  const {make,makeLow,m,optional,transforms}=entry;
  if(transforms.length<3){
   // Small groups are merged with other nearby geometry instead of adding draw calls.
   for(const a of transforms){
    const [x,y,z,rx,ry,rz,sx,sy,sz]=a;
    add(make().scale(sx,sy,sz),m,x,y,z,rx,ry,rz,
     makeLow?makeLow().scale(sx,sy,sz):null,optional);
   }
   continue;
  }
  const high=make(),low=makeLow?makeLow():null;
  const mesh=new T.InstancedMesh(high,m,transforms.length);
  for(let i=0;i<transforms.length;i++){
   const [x,y,z,rx,ry,rz,sx,sy,sz]=transforms[i];
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingSphere();
  if(low){
   const highSphere=mesh.boundingSphere.clone();
   mesh.geometry=low;mesh.computeBoundingSphere();
   mesh.boundingSphere.union(highSphere);mesh.geometry=high;
  }
  mesh.name='Instanced architecture';mesh.frustumCulled=true;
  mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.matrixAutoUpdate=false;G.add(mesh);
  lod270.add(mesh,high,low,{optional});
 }
 repeated270.clear();
 for(const [m,cells] of batches){
  for(const [cell,list] of cells){
   const high=mergeGeometries(list.map(e=>e.high),false);
   const low=list.some(e=>e.low)?mergeGeometries(list.map(e=>e.low||e.high),false):null;
   if(!high||(list.some(e=>e.low)&&!low))throw Error('Environment LOD merge failed');
   for(const e of list){e.high.dispose();if(e.low)e.low.dispose();}
   high.computeBoundingSphere();if(low)low.computeBoundingSphere();
   const mesh=new T.Mesh(high,m);mesh.name='Spatial batch '+cell;
   mesh.frustumCulled=true;mesh.castShadow=false;mesh.receiveShadow=false;
   mesh.updateMatrix();mesh.matrixAutoUpdate=false;G.add(mesh);
   lod270.add(mesh,high,low,{optional:list.every(e=>e.optional)});
  }
 }
 batches.clear();

 // ANIMATED GOLDEN OCEAN

 const waterMat=new T.ShaderMaterial({

  uniforms:{
   time:clock,
   sun:{value:sun},
   moon:{value:moon},
   uDay:solarDay,
   uTwilight:solarTwilight,
   uSunVisible:solarVisible,uWeather:weatherCloud400
  },

  vertexShader:`
   varying vec3 p;

   void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    p=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }
  `,

  fragmentShader:highGraphics460?waterHigh460(waterFragment440):waterFragment440

 });

 const ocean=new T.Mesh(
  new T.PlaneGeometry(118,118),
  waterMat
 );

 ocean.rotation.x=-PI/2;
 ocean.position.set(0,-.47,Z);
 G.add(ocean);
 const natureGroup400=addNature330(G,Z,highGraphics460);

 const lake470=
  new URLSearchParams(location.search).get('water')==='legacy'
  ?null:createLake470(
   clock,Z,
   natureGroup400.userData.ground,
   natureGroup400.userData.shore
  );

 let ocean510=null,closed510=false;
 let ready510=Promise.resolve(true);
 if(lake470){

  Object.assign(
   waterMat.uniforms,lake470.uniforms
  );

  waterMat.fragmentShader=
   lakeShader470(waterMat.fragmentShader);

  waterMat.needsUpdate=true;
  ocean.name='SWZ Interactive Lake V4.7';
  if(new URLSearchParams(location.search).get('water')!=='470'){
   const geometry500=oceanGeometry500(T);
   const originalVertex510=waterMat.vertexShader;
   const vertex500=oceanVertex500(originalVertex510);
   const fragment500=oceanFragment500(waterMat.fragmentShader);
   ocean.geometry.dispose();ocean.geometry=geometry500;
   waterMat.vertexShader=vertex500;
   waterMat.fragmentShader=fragment500;
   waterMat.needsUpdate=true;
   ocean.name='SWZ Ocean V5.0';
   ocean.renderOrder=100;
   if(new URLSearchParams(location.search).get('water')!=='500'){
    ready510=loadOceanModel510(T,ocean,waterMat,originalVertex510,fragment500).then(o=>{if(closed510){o.dispose();return false;}ocean510=o;return true;}).catch(err=>{console.error('Original ocean unavailable; V5.0 fallback',err);return false;});
   }
  }
 }
 const world410=buildWorld410(
  G,natureGroup400,clock,Z
 );
 spatialNature420(natureGroup400);
 const wind400=natureWind400(natureGroup400);
 const forestReady520=new URLSearchParams(location.search).get('forest')==='legacy'
  ?Promise.resolve(true):prepareForest520(T,natureGroup400).catch(e=>{console.error('Original forest V5.2 unavailable',e);return false;});
 let impostors530=null;
 const forestReady530=forestReady520.then(async ok=>{
  if(!ok||!useImpostors530||new URLSearchParams(location.search).get('forest')==='legacy')return ok;
  impostors530=await prepareImpostors530(T,natureGroup400,G,clock,solarDay,weatherCloud400);return true;
 }).catch(e=>{console.warn('Impostor fallback to V5.2',e);return false;});
 const rainfall400=rain400(G,Z);
 const ambient340=addAmbientLife342(G,Z);

 // EXISTING ENGINE COMPATIBILITY

 const state={
  day:.92,sun,moon,phase:.45,hour:12,night:.08
 };


 const RAD=Math.PI/180;
 const latitude=26.9124*RAD;
 const longitude=75.7873;

 let lastSecond=-1;
 let lastMinute=-1;

 function tick(dt,t){
  clock.value=t;

  const ms=Date.now();
  const second=Math.floor(ms/1000);
  if(second!==lastSecond){
   lastSecond=second;
   const now=new Date(ms);

   const year=now.getUTCFullYear();

   const dayOfYear=
    (now.getTime()-Date.UTC(year,0,1))
    /86400000;

   const yearDays=
    (Date.UTC(year+1,0,1)-Date.UTC(year,0,1))
    /86400000;

   const gamma=
    2*Math.PI/yearDays*(dayOfYear-.5);

   const eqtime=229.18*(
    .000075
    +.001868*Math.cos(gamma)
    -.032077*Math.sin(gamma)
    -.014615*Math.cos(2*gamma)
    -.040849*Math.sin(2*gamma)
   );

   const decl=
    .006918
    -.399912*Math.cos(gamma)
    +.070257*Math.sin(gamma)
    -.006758*Math.cos(2*gamma)
    +.000907*Math.sin(2*gamma)
    -.002697*Math.cos(3*gamma)
    +.00148*Math.sin(3*gamma);

   const utcMinutes=
    now.getUTCHours()*60+
    now.getUTCMinutes()+
    now.getUTCSeconds()/60;

   const solarMinutes=
    ((utcMinutes+eqtime+4*longitude)%1440+1440)%1440;

   const ha=(solarMinutes/4-180)*RAD;

   const elevation=Math.asin(
    Math.sin(latitude)*Math.sin(decl)+
    Math.cos(latitude)*Math.cos(decl)*Math.cos(ha)
   );

   const altitude=elevation/RAD;

   sun.set(
    -Math.cos(decl)*Math.sin(ha),
    Math.sin(elevation),
    Math.sin(latitude)*Math.cos(decl)*Math.cos(ha)
    -Math.cos(latitude)*Math.sin(decl)
   ).normalize();

   const day=T.MathUtils.smoothstep(
    altitude,-6,9
   );

   const twilight=1-T.MathUtils.smoothstep(
    Math.abs(altitude),1,12
   );

   solarDay.value=day;
   solarTwilight.value=twilight;
   solarVisible.value=T.MathUtils.smoothstep(
    altitude,-.85,.15
   );

   state.weather=weather400(now);
   weatherCloud400.value=state.weather.cloud;

   state.moonPhase=moon400(
    now,latitude,ha,decl,moon
   );

   const siderealDegrees440=280.46061837+360.98564736629*((ms-Date.UTC(2000,0,1,12))/86400000)+longitude;
   sidereal400.value=((siderealDegrees440/360)%1+1)%1;

   scene.fog.density=state.weather.fog;

   state.day=day;
   state.night=1-day;

   state.hour=
    now.getHours()+
    now.getMinutes()/60+
    now.getSeconds()/3600;

   state.phase=state.hour/24;

   scene.fog.color.setRGB(
    T.MathUtils.lerp(.009,.43,day)+twilight*.13,
    T.MathUtils.lerp(.014,.64,day)+twilight*.033,
    T.MathUtils.lerp(.029,.83,day)+twilight*.009
   );

   const minute=Math.floor(second/60);

   if(minute!==lastMinute){
    lastMinute=minute;
    cacheRev290++;
   }
  }

  return state;
 }

 tick.animateWater=t=>{
  clock.value=t;
  const w=state.weather||{
   wind:.2,rain:0,snow:1
  };

  ambient340.update(
   t,state.night||0,w.snow,weatherTier400
  );

  lake470?.update(t,w);
  ocean510?.update(t);
 wind400.update(t,w,weatherTier400);
  rainfall400.update(t,w,weatherTier400);
 };

 tick.setClock=()=>{};
 tick.setDetail=()=>{};
 tick.updateLOD=(camera,time,tier)=>{
   weatherTier400=0;
   // StaticVisibility430 owns visibility.
 // Full garden/waterfall visibility; native frustum handles dynamic objects.

 sky.position.copy(camera.position);
 impostors530?.update(camera,time,state.weather);
 };
 tick.clusterStats=lod270;
 tick.cacheRoot=G;tick.cacheSky=sky;
 tick.cacheRevision=()=>cacheRev290;
 tick.useCompressedClouds=async(loader)=>{
  if(await cloudsReady530)return true;
  const compressed=await loader.loadAsync('./assets/world/clouds.ktx2');
  compressed.wrapS=compressed.wrapT=T.RepeatWrapping;
  compressed.colorSpace=T.NoColorSpace;
  skyMat.uniforms.clouds.value=compressed;cacheRev290++;
  // Keep the original PNG/JPG fallback alive in case its asynchronous load is still running.
 };
 tick.setReflectionHz=()=>{};
 tick.setReflectionSize=()=>{};
 tick.invalidateReflection=()=>{};

 if(highGraphics460)enhanceStatic460(G);
 tick.lakeReady470=
   Promise.all([lake470?.ready??Promise.resolve(true),ready510]).then(r=>r.every(Boolean));

 tick.bindLake470=(canvas,camera,allowed)=>
  lake470?.bind(canvas,camera,allowed);

 tick.disposeLake470=()=>{closed510=true;lake470?.dispose();ocean510?.dispose();};

 tick.prepareFloor480=renderer=>
  prepareFloor480(floor,renderer);

 tick.world410=world410;
 tick.cloudReady450=Promise.all([cloudReady450,cloudsReady530]).then(r=>r.some(Boolean));
 tick.forestReady520=forestReady530;
 return tick;
}

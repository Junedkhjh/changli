import * as T from 'three';
import {groundMaps460} from './cinematic-v460.mjs?v=460';

export function addNature330(parent, Z = 2.25, highGraphics460=false) {
  const group = new T.Group();
  group.name = 'Jinzhou Natural Landscape';
  parent.add(group);

  let seed = 330;
  const rand = () =>
    (seed = (Math.imul(seed,1664525)+1013904223)>>>0)
    /4294967296;

  const range = (a,b) => a+(b-a)*rand();
  const TAU = Math.PI*2;
  const clamp = T.MathUtils.clamp;
  const smooth = T.MathUtils.smoothstep;

  function shore(a) {
    return 13.5
      + 1.5*Math.sin(a*3)
      + 1.2*Math.cos(a*5);
  }

  function baseGround(x,z) {
    const a = Math.atan2(z-Z,x);
    const r = Math.hypot(x,z-Z);
    const d = r-shore(a);

    const hills =
      Math.sin(x*.22)*Math.cos(z*.19)
      + .6*Math.sin(x*.39+z*.18);

    return -.73
      + smooth(d,0,6)*(.95+hills*.28)
      + smooth(d,8,35)*(4.0+hills*1.8);
  }


  const bridgeEnd521=baseGround(0,Z+19.5)+.035;

  function ground(x,z){
    const y=baseGround(x,z);
    const r=z-Z;

    const weight=
      (1-smooth(Math.abs(x),2,4))*
      smooth(r,6.1,7.1)*
      (1-smooth(r,19.5,21.5));

    const t=clamp((r-7.1)/12.4,0,1);

    const clearance=
      .12-.055*smooth(r,18,19.5);

    const cap=bridgeEnd521*t-clearance;

    return y+(Math.min(y,cap)-y)*weight;
  }

  // Detailed rolling green terrain.

  const positions=[];
  const colors=[];
  const uvs=[];
  const indices=[];

  const A=highGraphics460?288:144;
  const B=highGraphics460?56:28;

  const dark=new T.Color(0x274729);
  const green=new T.Color(0x638947);
  const sand=new T.Color(0x998e66);
  const color=new T.Color();

  for(let i=0;i<=B;i++) {
    for(let j=0;j<=A;j++) {

      const a=j/A*TAU;
      const r=T.MathUtils.lerp(shore(a),56,i/B);
      const x=Math.cos(a)*r;
      const z=Z+Math.sin(a)*r;
      const y=ground(x,z);

      positions.push(x,y,z);
      uvs.push(x*.33,z*.33);

      color.copy(dark).lerp(
        green,
        clamp(
          .48+.27*Math.sin(x*.63)
          +.21*Math.cos(z*.81),0,1
        )
      );

      color.lerp(
        sand,
        (1-smooth(r-shore(a),1,4))*.85
      );

      colors.push(color.r,color.g,color.b);

      if(i<B&&j<A) {
        const k=i*(A+1)+j;
        const n=k+A+1;
        indices.push(k,k+1,n,k+1,n+1,n);
      }
    }
  }

  const terrain=new T.BufferGeometry();
  terrain.setAttribute(
    'position',
    new T.Float32BufferAttribute(positions,3)
  );
  terrain.setAttribute(
    'color',
    new T.Float32BufferAttribute(colors,3)
  );
  terrain.setAttribute(
    'uv',
    new T.Float32BufferAttribute(uvs,2)
  );
  terrain.setIndex(indices);
  terrain.computeVertexNormals();

  // Procedural fine ground texture.

  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');

  ctx.fillStyle='#d9dfcd';
  ctx.fillRect(0,0,256,256);

  for(let i=0;i<11000;i++) {
    ctx.fillStyle=rand()>.5
      ? 'rgba(255,255,220,.18)'
      : 'rgba(30,48,20,.16)';

    ctx.fillRect(
      rand()*256,rand()*256,
      range(1,4),range(1,3)
    );
  }

  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;

  const land=new T.Mesh(
    terrain,
    new T.MeshStandardMaterial({
      vertexColors:true,
      map:tex,
      roughness:1
    })
  );

  if(highGraphics460){
    const maps=groundMaps460(T,1024);
    land.material.map=maps.map;
    land.material.normalMap=maps.normalMap;
    land.material.normalScale.set(.8,.8);
    land.name='V460 terrain';
    tex.dispose();
  }
  group.add(land);
  group.userData.terrain520=land;

  // Batched vegetation for mobile performance.

  const dummy=new T.Object3D();

  function material(double=false) {
    return new T.MeshStandardMaterial({
      color:0xffffff,
      roughness:.93,
      side:double?T.DoubleSide:T.FrontSide
    });
  }

  function batch(name,geo,mat,count) {
    const mesh=new T.InstancedMesh(geo,mat,count);
    mesh.name=name;
    group.add(mesh);
    return mesh;
  }

  function put(mesh,i,x,y,z,sx,sy,sz,c,ry=0,rz=0) {
    dummy.position.set(x,y,z);
    dummy.scale.set(sx,sy,sz);
    dummy.rotation.set(0,ry,rz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,new T.Color(c));
  }

  function finish(mesh) {
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  }

  function randomSpot410(min,max) {
    const a=rand()*TAU;
    const r=shore(a)+range(min,max);
    const x=Math.cos(a)*r;
    const z=Z+Math.sin(a)*r;
    return {x,z,y:ground(x,z)};
  }

  function spot(min,max){

  let p;

  do{

   p=randomSpot410(min,max);

  }while(
   (p.z>Z+7&&p.z<Z+29&&Math.abs(p.x)<4.3)
   ||Math.hypot(p.x+10,p.z-(Z+29))<3.6
  );

  return p;
 }

 // Forest: tapered trunks and layered canopies.

  const treeCount=240;

  const trunks=batch(
    'Natural tree trunks',
    new T.CylinderGeometry(.45,1,1,highGraphics460?14:7),
    material(),treeCount
  );

  const leaves=batch(
    'Layered forest canopies',
    new T.IcosahedronGeometry(1,highGraphics460?2:1),
    material(),treeCount*3
  );

  const leafColors=[
    0x315d32,0x3e713a,0x568543,
    0x698e49,0x365e40,0x829d4c
  ];

  for(let i=0;i<treeCount;i++) {

    const {x,y,z}=spot(3,31);
    const h=range(2.4,5.6);
    const w=range(.65,1.35);

    put(trunks,i,x,y+h*.5,z,
      h*.043,h,h*.043,0x72513c);

    for(let j=0;j<3;j++) {
      const a=rand()*TAU;
      const s=w*range(.75,1.35);

      put(
        leaves,i*3+j,
        x+Math.cos(a)*w*.45,
        y+h*(.67+j*.15),
        z+Math.sin(a)*w*.45,
        s,s*range(.85,1.5),s,
        leafColors[
          Math.floor(rand()*leafColors.length)
        ],
        a
      );
    }
  }

  finish(trunks);
  finish(leaves);

  // Grass blades with multiple crossed leaves.

  const gp=[];

  for(let i=0;i<5;i++) {
    const a=i/5*TAU;
    const x=Math.cos(a);
    const z=Math.sin(a);

    gp.push(
      -z*.09,0,x*.09,
       z*.09,0,-x*.09,
       x*.27,1,z*.27
    );
  }

  const grassGeo=new T.BufferGeometry();
  grassGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute(gp,3)
  );
  grassGeo.computeVertexNormals();

  const grass=batch(
    'Wild grass',
    grassGeo,material(true),1800
  );

  for(let i=0;i<1800;i++) {
    const {x,y,z}=spot(3,16);
    const h=range(.18,.55);

    put(
      grass,i,x,y+.015,z,
      .65,h,.65,
      leafColors[
        Math.floor(rand()*leafColors.length)
      ],
      rand()*TAU
    );
  }

  finish(grass);

  // Wildflower meadow.

  const flowers=batch(
    'Meadow wildflowers',
    new T.IcosahedronGeometry(1,highGraphics460?1:0),
    material(),320
  );

  const stems=batch(
    'Wildflower stems',
    new T.CylinderGeometry(.009,.014,1,4),
    material(),320
  );

  const palette=[
    0xffd56b,0xff91ae,0xd9b0ff,
    0xfff7df,0xf49d68
  ];

  for(let i=0;i<320;i++) {
    const {x,y,z}=spot(3,10);
    const h=range(.16,.32);

    put(stems,i,x,y+h*.5,z,
      1,h,1,0x49763b);

    put(
      flowers,i,x,y+h,z,
      .075,.045,.075,
      palette[Math.floor(rand()*palette.length)]
    );
  }

  finish(flowers);
  finish(stems);

  // Shoreline bushes and natural rocks.

  const bushes=batch(
    'Wild bushes',
    new T.IcosahedronGeometry(1,highGraphics460?2:1),
    material(),140
  );

  const rocks=batch(
    'Natural rocks',
    new T.IcosahedronGeometry(1,highGraphics460?1:0),
    material(),100
  );

  for(let i=0;i<140;i++) {
    const {x,y,z}=spot(3,18);
    const s=range(.35,.85);

    put(
      bushes,i,x,y+s*.4,z,
      s,s*.65,s,
      leafColors[i%leafColors.length],
      rand()*TAU
    );
  }

  for(let i=0;i<100;i++) {
    const {x,y,z}=spot(2,23);
    const s=range(.24,1.25);

    put(
      rocks,i,x,y+s*.25,z,
      s,s*.65,s*.85,
      i%2?0x777f74:0x8c9280,
      rand()*TAU,range(-.2,.2)
    );
  }

  finish(bushes);
  finish(rocks);

  group.userData.ground=ground;
 group.userData.baseGround521=baseGround;
 group.userData.shore=shore;
 return group;
}

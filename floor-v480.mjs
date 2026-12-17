import * as T from 'three';

async function getFile480(name){

 const r=await fetch(
  './assets/floor480/'+name,
  {signal:AbortSignal.timeout(120000)}
 );

 if(!r.ok)
  throw Error(name+' HTTP '+r.status);

 return r.blob();
}

async function loadTexture480(files,srgb,max){

 const blobs=await Promise.all(
  files.map(getFile480)
 );

 const url=URL.createObjectURL(
  new Blob(blobs,{type:'image/png'})
 );

 try{

  const tex=await new T.TextureLoader()
   .loadAsync(url);

  tex.colorSpace=srgb
   ?T.SRGBColorSpace:T.NoColorSpace;

  tex.wrapS=tex.wrapT=T.RepeatWrapping;

  tex.repeat.set(6,6);

  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;
  tex.anisotropy=max;
  tex.needsUpdate=true;

  return tex;

 }finally{
  URL.revokeObjectURL(url);
 }
}

export async function prepareFloor480(floor,renderer){

 if(new URLSearchParams(location.search)
  .get('floor')==='legacy'){
  return 'Legacy floor';
 }

 if(renderer.capabilities.maxTextureSize<4096){
  return '4K floor unsupported by device';
 }

 const loaded=[];

 try{

  const max=renderer.capabilities.getMaxAnisotropy();

  const albedo=await loadTexture480(
   ['albedo-0.bin','albedo-1.bin'],true,max
  );

  loaded.push(albedo);

  const normal=await loadTexture480(
   ['normal.png'],false,max
  );

  loaded.push(normal);

  const surface=await loadTexture480(
   ['ao-roughness.png'],false,max
  );

  loaded.push(surface);

  floor.material=new T.MeshStandardMaterial({

   color:0xffffff,

   map:albedo,

   normalMap:normal,
   normalScale:new T.Vector2(1,1),

   aoMap:surface,
   aoMapIntensity:1,

   roughnessMap:surface,
   roughness:1,

   metalness:0
  });

  floor.receiveShadow=true;
  floor.name='SWZ 4K PBR Paving Stones';

  console.log('PASS: 4K PBR floor ready');

  return 'Full 4K PBR floor';

 }catch(error){

  for(const tex of loaded)tex.dispose();

  console.error('PBR floor unavailable',error);

  return 'Original floor: PBR loading failed';
 }
}

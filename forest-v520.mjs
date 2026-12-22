// Original supplied grass LOD2 meshes and puddled-ground PBR textures.
const ROOT='./assets/forest520/';
export const FOREST_BUDGET520=300000;
export function allocateGrass520(counts,triangles,budget=FOREST_BUDGET520){
 const total=counts.reduce((s,c,i)=>s+c*triangles[i],0);
 const ratio=Math.min(1,budget/Math.max(1,total));
 const result=counts.map(c=>Math.floor(c*ratio));
 let remain=budget-result.reduce((s,c,i)=>s+c*triangles[i],0);
 // Fill spare budget while keeping original spatial placement order.
 for(let i=0;i<counts.length;i++)if(result[i]<counts[i]&&remain>=triangles[i]){result[i]++;remain-=triangles[i];}
 return result;
}
export async function prepareForest520(T,group){
 const land=group.userData.terrain520;
 const grass=[];group.traverse(o=>{if(o.isInstancedMesh&&o.name==='Wild grass')grass.push(o);});
 if(!land||!grass.length)throw Error('Forest targets missing');
 const get=async name=>{const r=await fetch(ROOT+name);if(!r.ok)throw Error(name+' HTTP '+r.status);return r;};
 const manifest=await(await get('grass-model.json')).json();
 if(manifest.version!==520||manifest.lod!==2||manifest.variants?.length!==3||manifest.textureSize!==2048)throw Error('Invalid forest model manifest');
 const loader=new T.TextureLoader();const loaded=[];const geos=[];
 async function tex(name,srgb,repeat){
  const t=await loader.loadAsync(ROOT+name);loaded.push(t);
  if(t.image.width!==2048||t.image.height!==2048)throw Error('Incorrect texture size '+name);
  t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
  t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
 }
 async function geometry(v){
  if(!/^grass-[0-2]\.f32$/.test(v.file)||!Number.isInteger(v.vertices)||v.vertices!==v.triangles*3||v.vertices<=0)throw Error('Invalid grass geometry metadata');
  const buffer=await(await get(v.file)).arrayBuffer();
  if(buffer.byteLength!==v.vertices*32)throw Error('Grass geometry byte size mismatch');
  const floats=new Float32Array(buffer);if(!floats.every(Number.isFinite))throw Error('Invalid grass data');
  const g=new T.BufferGeometry(),a=new T.InterleavedBuffer(floats,8);
  g.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0));
  g.setAttribute('normal',new T.InterleavedBufferAttribute(a,3,3));
  g.setAttribute('uv',new T.InterleavedBufferAttribute(a,2,6));
  g.computeBoundingBox();g.computeBoundingSphere();geos.push(g);return g;
 }
 // Load before replacing any visible material; failed downloads leave the existing forest intact.
 const jobs=[tex('grass-color.webp',true,false),tex('grass-normal.png',false,false),tex('grass-rough.png',false,false),tex('ground-color.webp',true,true),tex('ground-normal.png',false,true),tex('ground-surface.png',false,true),...manifest.variants.map(geometry)];
 const results=await Promise.allSettled(jobs);
 const failure=results.find(r=>r.status==='rejected');
 if(failure){for(const t of loaded)t.dispose();for(const g of geos)g.dispose();throw failure.reason;}
 const [gc,gn,gr,lc,ln,ls,...meshes]=results.map(r=>r.value);
 const variants=grass.map((_,i)=>i%meshes.length),originalCounts=grass.map(o=>o.instanceMatrix.count),triangles=variants.map(i=>manifest.variants[i].triangles);
 const counts=allocateGrass520(originalCounts,triangles);
 const oldGeos=new Set(),oldTextures=new Set(),materials=new Set();
 const dummy=new T.Object3D(),c=new T.Color();
 for(let i=0;i<grass.length;i++){
  const o=grass[i];oldGeos.add(o.geometry);o.geometry=meshes[variants[i]];
  o.userData.forestMax520=counts[i];o.count=Math.min(o.count,counts[i]);
  // Use original grass clump proportions and the existing random height/rotation and position.
  for(let j=0;j<originalCounts[i];j++){
   o.getMatrixAt(j,dummy.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
   dummy.scale.x=dummy.scale.z=dummy.scale.y;dummy.updateMatrix();o.setMatrixAt(j,dummy.matrix);
   c.setRGB(.85+(j%7)*.02,.90+(j%5)*.018,.85+(j%3)*.025);o.setColorAt(j,c);
  }
  o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;
  const actual=o.count;o.count=counts[i];o.computeBoundingSphere();o.count=actual;
  if(o.boundingSphere)o.boundingSphere.radius+=.3;
  materials.add(o.material);
 }
 for(const m of materials){
  m.map=gc;m.normalMap=gn;m.normalScale.set(.8,.8);m.roughnessMap=gr;
  m.color.set(0xffffff);m.roughness=1;m.metalness=0;m.side=T.DoubleSide;m.alphaTest=.36;m.transparent=false;m.depthWrite=true;m.needsUpdate=true;
  // Existing natureWind400 onBeforeCompile stays attached to the original material.
 }
 const m=land.material;for(const t of [m.map,m.normalMap,m.aoMap,m.roughnessMap])if(t)oldTextures.add(t);
 m.map=lc;m.normalMap=ln;m.normalScale.set(.85,.85);m.aoMap=ls;m.aoMapIntensity=1;m.roughnessMap=ls;m.roughness=1;m.metalness=0;m.color.set(0xffffff);m.vertexColors=false;m.needsUpdate=true;
 for(const g of oldGeos)g.dispose();for(const t of oldTextures)t.dispose();
 const stats={version:520,sourceSha256:manifest.sourceSha256,instances:counts.reduce((a,b)=>a+b,0),originalInstances:originalCounts.reduce((a,b)=>a+b,0),triangles:counts.reduce((a,b,i)=>a+b*triangles[i],0),variants:manifest.variants.map(v=>v.object),textureSize:manifest.textureSize};
 globalThis.swzForest520=stats;console.info('SWZ original forest V5.2',stats);return true;
}

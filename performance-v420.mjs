import * as T from 'three';

export function spatialNature420(root){

 const matrix=new T.Matrix4();
 const color=new T.Color();
 const sources=[];

 root.traverse(o=>{
  if(o.isInstancedMesh&&[
   'Natural tree trunks',
   'Layered forest canopies',
   'Natural rocks',
   'Wild bushes','Wild grass','Meadow wildflowers','Wildflower stems'
  ].includes(o.name)){
   sources.push(o);
  }
 });

 for(const source of sources){

  const cells=new Map();

  for(let i=0;i<source.count;i++){

   source.getMatrixAt(i,matrix);

   const e=matrix.elements;

   const key=
    Math.floor(e[12]/18)+':'+
    Math.floor(e[14]/18);

   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(i);
  }

  for(const ids of cells.values()){

   const mesh=new T.InstancedMesh(
    source.geometry,
    source.material,
    ids.length
   );

   mesh.name=source.name;

   for(let j=0;j<ids.length;j++){

    source.getMatrixAt(ids[j],matrix);
    mesh.setMatrixAt(j,matrix);

    if(source.instanceColor){
     source.getColorAt(ids[j],color);
     mesh.setColorAt(j,color);
    }
   }

   mesh.instanceMatrix.needsUpdate=true;

   if(mesh.instanceColor){
    mesh.instanceColor.needsUpdate=true;
   }

   mesh.computeBoundingSphere();
   mesh.boundingSphere.radius+=2.5;

   mesh.frustumCulled=true;
   mesh.castShadow=source.castShadow;
   mesh.receiveShadow=source.receiveShadow;

   mesh.matrixAutoUpdate=false;
   mesh.matrix.copy(source.matrix);

   source.parent.add(mesh);
  }

  source.removeFromParent();
  source.dispose();
 }
}

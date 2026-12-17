import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export function sampleBridge490(p,x,z){
 const u=Math.max(0,Math.min(p.nx-1,(x/p.width+1)*.5*(p.nx-1)));
 const v=Math.max(0,Math.min(p.nz-1,z/p.length*(p.nz-1)));
 const i=Math.min(p.nx-2,Math.floor(u)),j=Math.min(p.nz-2,Math.floor(v));
 const a=u-i,b=v-j,k=j*p.nx+i,h=p.heights;
 return (h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+p.nx]*(1-a)+h[k+p.nx+1]*a)*b;
}
export function bridge490(root,legacy,Z,start,end,yEnd){
 let profile=null,job=null;
 const L=end-start;
 function height(x,r){
  const z=Math.max(0,Math.min(L,r-start));
  return yEnd*z/L+(profile?sampleBridge490(profile,x,z):0);
 }
 function prepare(renderer){
  if(job)return job;
  if(new URLSearchParams(location.search).get('bridge')==='legacy')return Promise.resolve('Original bridge');
  job=(async()=>{
   let expired=false,timer,loaded;
   const dispose=gltf=>gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
   const assets=Promise.all([
    fetch('./assets/bridge490/deck-profile.json',{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('Bridge profile HTTP '+r.status);return r.json();}),
    new GLTFLoader().loadAsync('./assets/bridge490/wooden-bridge.glb').then(g=>{if(expired){dispose(g);throw Error('Bridge loading expired');}loaded=g;return g;})
   ]);
   // Dispose a late model if profile loading or the deadline fails.
   const result=assets;
   try{
    const [p,g]=await Promise.race([result,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Bridge loading timeout')),45000);})]);
    if(p.nx!==9||p.nz!==125||p.width!==1.12||Math.abs(p.length-L)>1e-5||p.heights.length!==p.nx*p.nz||!p.heights.every(h=>Number.isFinite(h)&&h>=-.2&&h<=1.2))throw Error('Invalid deck profile');
    const model=g.scene;
    model.name='SWZ Original Wooden Bridge V4.9';
    // Shear only along the existing route slope. Keep original arch and UVs.
    model.matrixAutoUpdate=false;
    model.matrix.set(1,0,0,0, 0,1,yEnd/L,0, 0,0,1,Z+start, 0,0,0,1);
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material.map){o.material.map.anisotropy=renderer.capabilities.getMaxAnisotropy();o.material.map.needsUpdate=true;}}});
    root.add(model);root.updateWorldMatrix(true,true);
    legacy.visible=false;profile=p;
    console.log('PASS: Original wooden bridge + collision profile');
    return 'Original wooden bridge ready';
   }catch(e){expired=true;if(loaded)dispose(loaded);console.warn('Bridge fallback',e);return 'Legacy bridge fallback';}
   finally{clearTimeout(timer);}
  })();
  return job;
 }
 return {height,prepare};
}

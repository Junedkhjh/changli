import * as T from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

// Static world-space bounds. Register only environment objects; not animated characters.
export class BackgroundLOD270 {
  constructor() { this.items=[]; this.next=0; this.center=new T.Vector3(); }
  add(mesh, high, low, {optional=false}={}) {
    if (!high.boundingSphere) high.computeBoundingSphere();
    if (low && !low.boundingSphere) low.computeBoundingSphere();
    const bound=(mesh.isInstancedMesh ? mesh.boundingSphere : high.boundingSphere).clone();
    // All registered world geometry has static transforms.
    mesh.updateWorldMatrix(true,false);
    bound.applyMatrix4(mesh.matrixWorld);
    this.items.push({mesh,high,low,bound,reduced:false,hidden:false,optional});
  }
  update(camera, now, tier=0) {
    if (now<this.next) return;
    this.next=now+.16;
    camera.getWorldPosition(this.center);
    const near=[6,5,4,3.5,3][tier] ?? 3;
    for(const item of this.items) {
      const distance=Math.max(0,this.center.distanceTo(item.bound.center)-item.bound.radius);
      // Hysteresis: avoid flickering between detail levels at the threshold.
      if(item.low) {
        const reduced=item.reduced ? distance>near-.8 : distance>near+.8;
        if(reduced!==item.reduced) {
          item.mesh.geometry=reduced?item.low:item.high;
          item.reduced=reduced;
        }
      }
      // Optional decoration only: never hide major structure, floor, or character.
      if(item.optional) {
        const projected=2*item.bound.radius*innerHeight /
          (2*Math.max(.1,distance)*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
        const hide=item.hidden ? distance>13 && projected<2.5 : distance>16 && projected<1.5;
        if(hide!==item.hidden){item.mesh.visible=!hide; item.hidden=hide;}
      }
    }
  }
}

// Adjust by measured wall-clock FPS, not clamped simulation time.
export class RenderBudget270 {
  constructor(){this.reset();}
  reset(){this.tier=0;this.ema=0;this.bad=0;this.good=0;}
  sample(fps){
    this.ema=this.ema?this.ema*.65+fps*.35:fps;
    if(this.ema<52){this.bad++;this.good=0;}
    else if(this.ema>=58){this.good++;this.bad=0;}
    else {this.bad=0;this.good=0;}
    const before=this.tier;
    if(this.bad>=2){this.tier=Math.min(4,this.tier+1);this.bad=0;}
    if(this.good>=7){this.tier=Math.max(0,this.tier-1);this.good=0;}
    return before!==this.tier;
  }
  get scale(){return [1,.85,.70,.57,.46][this.tier];}
  get shadowHz(){return [12,8,5,0,0][this.tier];}
}

// KTX2 is decoded/transcoded only when a compressed asset is actually requested.
export function makeKTX270(renderer){
  return new KTX2Loader()
    .setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/basis/')
    .setWorkerLimit(1).detectSupport(renderer);
}

// Bake approximate fixed-sun pillar shadows and contact AO directly into floor albedo.
// This is not a physically based, UV-unwrapped global illumination lightmap.
export function bakeFloor270(texture, sun, radius, centerZ, pillars){
  const canvas=texture.image, ctx=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  const x=v=>w*(.5+v/(2*radius));
  const y=v=>h*(.5+(v-centerZ)/(2*radius));
  const px=w/(2*radius);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);ctx.clip();
  ctx.lineCap='round';
  for(const [cx,cz] of pillars){
    const xx=x(cx), yy=y(cz);
    const sx=x(cx-sun.x*3.6/Math.max(.2,sun.y));
    const sy=y(cz-sun.z*3.6/Math.max(.2,sun.y));
    ctx.strokeStyle='rgba(29,24,18,.13)';ctx.lineWidth=px*.54;
    ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(sx,sy);ctx.stroke();
    const g=ctx.createRadialGradient(xx,yy,px*.12,xx,yy,px*.8);
    g.addColorStop(0,'rgba(20,16,12,.28)');g.addColorStop(1,'rgba(20,16,12,0)');
    ctx.fillStyle=g;ctx.fillRect(xx-px*.8,yy-px*.8,px*1.6,px*1.6);
  }
  ctx.restore();texture.needsUpdate=true;
}

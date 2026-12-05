import {clamp,touchAim} from './quality-v170.mjs';
export {touchAim};
export function frameDelta(ms){return Math.min(.033,Math.max(0,ms/1000));}
// Same source-morph limits as v1.7; write into caller-owned record.
export function gazeInto(x,y,blink,out){x=clamp(x,-1,1);y=clamp(y,-1,1);const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;const open=(1-clamp(blink,0,1))**3;out.Pupil_R=Math.max(0,-x)*.11*open;out.Pupil_L=Math.max(0,x)*.11*open;out.Pupil_Up=Math.max(0,y)*.075*open;out.Pupil_Down=Math.max(0,-y)*.055*open;return out;}
// Identical interpolation to native-motion.mjs; no slice/map or output allocation.
export function rootInto(meta,t,out){const r=meta.root;let lo=0,hi=r.length-1;if(t<=r[0][0])hi=lo;else if(t>=r[hi][0])lo=hi;else while(hi-lo>1){const mid=(hi+lo)>>1;if(r[mid][0]<=t)lo=mid;else hi=mid;}const a=r[lo],b=r[hi],u=hi===lo?0:(t-a[0])/(b[0]-a[0]);for(let i=0;i<4;i++)out[i]=a[i+1]+(b[i+1]-a[i+1])*u;return out;}
const REFLECT_HZ=[18,14,10,8,6],SHADOW_HZ=[20,16,12,10,8],SCALE=[1,.94,.86,.78,.70],REFLECT_SIZE=[640,640,512,512,384];
export class MobileBudget{constructor(){this.reset();}reset(){this.level=0;this.low=0;this.good=0;this.ema=0;}sample(fps){this.ema=this.ema?this.ema*.6+fps*.4:fps;if(this.ema<43){this.low++;this.good=0;}else if(this.ema>54){this.good++;this.low=0;}else{this.low=this.good=0;}if(this.low>=2){this.level=Math.min(4,this.level+1);this.low=0;}if(this.good>=8){this.level=Math.max(0,this.level-1);this.good=0;}return this.level;}get reflectionHz(){return REFLECT_HZ[this.level];}get shadowHz(){return SHADOW_HZ[this.level];}get scale(){return SCALE[this.level];}get reflectionSize(){return REFLECT_SIZE[this.level];}}

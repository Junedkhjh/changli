export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Keep eyelid motion independent of pupil translation. The source pupil morphs
// move vertices, rather than rotating an eyeball, so combined extremes tear the iris.
export function gazeWeights(x,y,blink){
 x=clamp(x,-1,1);y=clamp(y,-1,1);const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;
 const open=(1-clamp(blink,0,1))**3;
 return {Pupil_R:Math.max(0,-x)*.11*open,Pupil_L:Math.max(0,x)*.11*open,Pupil_Up:Math.max(0,y)*.075*open,Pupil_Down:Math.max(0,-y)*.055*open};
}
export function touchAim(x,y,hx,hy,w,h){return {x:clamp((x-hx)/Math.max(1,w*.40),-1,1),y:clamp((hy-y)/Math.max(1,h*.40),-1,1)};}
export class Budget{
 constructor(){this.level=0;this.low=0;this.good=0;this.ema=0;}
 reset(){this.level=this.low=this.good=this.ema=0;}
 sample(fps){this.ema=this.ema?this.ema*.5+fps*.5:fps;if(this.ema<34){this.low++;this.good=0;}else if(this.ema>49){this.good++;this.low=0;}else{this.low=this.good=0;}if(this.low>=2){this.level=Math.min(4,this.level+1);this.low=0;}if(this.good>=5){this.level=Math.max(0,this.level-1);this.good=0;}return this.level;}
 get reflectionHz(){return [24,18,15,12,10][this.level];}
 get shadowHz(){return [30,24,20,16,12][this.level];}
 get scale(){return [1,1,.90,.80,.70][this.level];}
}

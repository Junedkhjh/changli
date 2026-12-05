// The model tracks are in-place; ActorX root displacement/yaw is separated by the converter.
export const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function rootAt(meta,t){let r=meta.root;if(t<=r[0][0])return r[0].slice(1);if(t>=r.at(-1)[0])return r.at(-1).slice(1);let lo=0,hi=r.length-1;while(hi-lo>1){let mid=(hi+lo)>>1;if(r[mid][0]<=t)lo=mid;else hi=mid;}let u=(t-r[lo][0])/(r[hi][0]-r[lo][0]);return r[lo].slice(1).map((x,i)=>x+(r[hi][i+1]-x)*u);}
export const rotateXZ=(x,z,h)=>[x*Math.cos(h)+z*Math.sin(h),-x*Math.sin(h)+z*Math.cos(h)];
export function turns(from,to){let d=angle(from,to),out=[];while(Math.abs(d)>.025){let s=Math.sign(d)*Math.min(Math.PI/2,Math.abs(d));out.push(s);d-=s;}return out;}
export const travelSpeed=(meta,scale=1,rate=1)=>meta.speed*scale*rate;
export function chooseStop(meta,distance,scale){return ['Stop_Walk_L','Stop_Walk_R'].map(name=>({name,length:Math.abs(meta[name].root.at(-1)[3])*scale})).filter(o=>o.length<distance*.75).sort((a,b)=>b.length-a.length)[0]||null;}

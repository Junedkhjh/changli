// Distance-based walking and planted-foot pivot trajectories. Original procedural curves.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export const wrap=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const STRIDE=.72;
// One gait cycle per stride; 64% ground contact. Continuous first derivative at lift.
export function gait(distance,phase=0,stride=STRIDE){const p=((distance/stride+phase)%1+1)%1,stance=.64;let z,y;if(p<stance){z=stride*(stance*.5-p);y=0}else{let u=(p-stance)/(1-stance);z=stride*(-stance*.5+stance*ease(u));y=.052*Math.sin(Math.PI*u)**2;}return {p,z,lift:y};}
// Turn in small steps, one foot remains in world space while the other repositions.
export function pivotFoot(pivot,side,x,z){const {from,delta,u}=pivot;const n=Math.max(2,Math.ceil(Math.abs(delta)/(.36))*2),p=clamp(u)*n;const slot=Math.min(n-1,Math.floor(p)),q=clamp(p-slot);const lead=delta>0?0:1;let active=(slot+lead)%2===side;let last=slot;while(last>=0&&(last+lead)%2!==side)last--;let prev=last-2;const theta=i=>from+delta*clamp((i+1)/n);let a=active?(prev<0?from:theta(prev)):(last<0?from:theta(last));let b=active?theta(slot):a; // final trailing foot catches up on the last step
 if(active&&slot>=n-2)b=from+delta;
 if(!active&&last>=n-2)a=b=from+delta;
 const pos=h=>[Math.cos(h)*x+Math.sin(h)*z,-Math.sin(h)*x+Math.cos(h)*z];let A=pos(a),B=pos(b),k=active?ease(q):0,wx=A[0]+(B[0]-A[0])*k,wz=A[1]+(B[1]-A[1])*k;let h=from+delta*ease(u),c=Math.cos(h),s=Math.sin(h);return {x:c*wx-s*wz,z:s*wx+c*wz,lift:active?.048*Math.sin(Math.PI*q)**2:0,yaw:(active?a+wrap(a,b)*k:a)-h};}
export function turnDuration(delta){return Math.max(.55,Math.abs(delta)/.70+.25)}
export function walkDuration(len,speed=.37){return Math.max(1.15,len*1.5/speed)}
export function gesture(a,p){p=clamp(p);const attack=ease(p/.16),release=ease((1-p)/.20),e=attack*release;return {pitch:a==='nod'?.34*e*(.5-.5*Math.cos(p*Math.PI*4)):0,yaw:a==='headShake'?.55*e*Math.sin(p*Math.PI*4):0};}
// Individual digits, not a single synchronized hand curl.
export function fingers(action,side,p,t,weight,base){let out={};const r=side==='right';for(const [i,f] of ['Index','Middle','Ring','Little'].entries()){let v=base+.09*i+.055*Math.sin(t*1.7+i*1.6+(r?1.5:0));if(['wave','greet','openPalm','present','dismiss'].includes(action))v+=(.07-v)*weight;if(['foldHands','brushSleeve','adjustHair','ponder','think'].includes(action))v+=(.68-.08*i-v)*weight;if(action==='count'&&r){let opened=ease((p-.12-i*.14)/.09);v+=(.95*(1-opened)-v)*weight;}if(action==='checkHand'&&r){v+=(.75*(.5+.5*Math.sin(p*13-i*.6))-v)*weight;}if(action==='point'&&r)v+=((i===0?.03:.96)-v)*weight;if(action==='peace'&&r)v+=((i<2?.04:.9)-v)*weight;if(action==='pinch'&&r)v+=((i===0?.5:.65)-v)*weight;out[f]=clamp(v,0,1.2);}out.Thumb=clamp(base*.55+(action==='pinch'&&r?.6*weight:0),0,.9);return out;}

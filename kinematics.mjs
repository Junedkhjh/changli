const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function kneeGeometry(a,b,d){d=clamp(d,Math.abs(a-b)+1e-5,a+b-1e-5);let along=(a*a-b*b+d*d)/(2*d);return {d,along,bend:Math.sqrt(Math.max(0,a*a-along*along))};}
// Stance phase cancels root translation; swing phase lifts and advances the foot.
export function footCycle(distance,stride,phase=0){let p=((distance/stride+phase)%1+1)%1;const stance=.60;let z,lift;if(p<stance){z=stride*(stance/2-p);lift=0}else{let u=(p-stance)/(1-stance);z=stride*(-stance/2+stance*smooth(u));lift=.105*Math.sin(Math.PI*u)**1.4;}return {z,lift,p};}
export function headGesture(a,p){let f=Math.sin(Math.PI*clamp(p,0,1))**.7;return {pitch:a==='nod'?.40*Math.sin(p*Math.PI*4)*f:0,yaw:a==='headShake'?.62*Math.sin(p*Math.PI*4)*f:0};}

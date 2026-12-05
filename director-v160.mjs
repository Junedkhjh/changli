import {STATES} from './behavior.mjs';
import {ACTIONS} from './motion.mjs';
import {damp} from './continuity.mjs';
import {answer} from './dialogue-v160.mjs';
// Shared scene intent. No hidden user profiling, attachment scores or raw conversation storage.
const clamp=(x)=>Math.max(0,Math.min(1,x));
export const MAP={idle:['neutral','idle'],listening:['listening','listen'],thinking:['thoughtful','ponder'],happy:['amused','quietLaugh'],teasing:['skeptical','glance'],curious:['curious','curiousTilt'],annoyed:['annoyed','headShake'],concerned:['concerned','listen'],calm:['calm','reassure'],greeting:['greet','greet'],surprise:['surprise','surprise'],focused:['focused','count'],confident:['confident','present'],shy:['shy','foldHands'],observe:['observe','survey'],farewell:['neutral','politeBow']};
const choices={idle:['idle','weightShift','restHands','settle'],observe:['survey','checkHorizon','lookAround','lookOverShoulder','lookUp','lookDown','glance'],curious:['curiousTilt','checkHand','inspect','pinch','point'],thinking:['ponder','think','count'],happy:['quietLaugh','glance'],teasing:['glance','shrug'],annoyed:['headShake','dismiss','sigh'],calm:['reassure','compose','foldHands','restHands'],focused:['count','checkHand','brushSleeve'],confident:['present','openPalm','compose'],shy:['foldHands','adjustHair','lookDown'],greeting:['greet','wave','politeBow'],listening:['listen','nod'],concerned:['listen','reassure'],surprise:['surprise','handLift'],farewell:['politeBow']};
const observations=[['observe','checkHorizon','The light on the lake is changing.'],['curious','checkHand','There is something interesting about the way small details fit together.'],['thinking','ponder','A different approach can sometimes make a difficult problem simpler.'],['calm','compose','A quiet moment can be useful.'],['observe','lookAround','The terrace is peaceful at this hour.'],['focused','count','One clear objective is often more useful than several vague ones.']];
const topicNotes={study:['thinking','ponder','For studying, try recalling one idea without looking at the notes.'],planning:['focused','count','For a plan, identify the next concrete step before adding more tasks.'],'creative projects':['curious','present','For a creative project, try changing just one detail and compare the result.']};
export function resolve(core,action,available=ACTIONS){const [state,fallback]=MAP[core]||MAP.idle;const found=[action,fallback,'idle'].find(a=>available.includes(a))||'idle';return {core:MAP[core]?core:'idle',state:STATES[state]?state:'neutral',action:found};}
export function conversational(input){return answer(input,{rng:()=>0});}
export class Director{
 constructor(rng=Math.random){this.rng=rng;this.t=0;this.energy=.75;this.curiosity=.6;this.boredom=0;this.mood='calm';this.currentInterest='scenery';this.goal='observe';this.recent=[];this.recentLines=[];this.queue=null;this.active=null;this.next=1.5;this.lastInput=-100;this.nextWalk=18;this.nextVoice=60;this.proactive=false;this.quiet=false;}
 rand(a,b){return a+(b-a)*this.rng()}
 pick(list){const fresh=list.filter(x=>!this.recent.includes(x));const pool=fresh.length?fresh:list;return pool[Math.min(pool.length-1,Math.floor(this.rng()*pool.length))];}
 request(core,action,text='',kind='input'){if(!text&&this.queue?.text)return;if(kind==='input'){this.lastInput=this.t;this.boredom=0;this.quiet=core==='farewell';if(core==='farewell')this.proactive=false;}this.queue={...resolve(core,action),text,kind,at:this.t+this.rand(.15,.4)};}
 compose(input){return answer(input,{rng:this.rng,recent:this.recentLines});}
 choose(core){return this.pick(choices[core]||choices.idle)}
 step(dt,{busy=false,topic='',speechBusy=false}={}){this.t+=Math.max(0,dt);this.boredom=clamp((this.t-this.lastInput-12)/90);this.energy=damp(this.energy,.72,dt,50);this.curiosity=damp(this.curiosity,.45+.35*this.boredom,dt,18);if(this.active&&this.t>=this.active.end&&!speechBusy)this.active=null;
 if(busy||speechBusy)return null;
 if(this.queue&&this.t>=this.queue.at){let e=this.queue;this.queue=null;return this.start(e);}
 if(this.queue||this.active||this.t<this.next)return null;
 if(this.t>=this.nextWalk&&this.rng()<.32){this.nextWalk=this.t+this.rand(30,65);this.next=this.t+4;this.goal='explore terrace';return {walk:true,state:'observe'};}
 if(this.proactive&&!this.quiet&&this.t>=this.nextVoice&&this.t-this.lastInput>15){let pool=[...observations];if(topicNotes[topic])pool.push(topicNotes[topic]);let fresh=pool.filter(a=>!this.recentLines.includes(a[2]));if(fresh.length){let [core,action,text]=fresh[Math.floor(this.rng()*fresh.length)];this.nextVoice=this.t+this.rand(90,150);return this.start({...resolve(core,action),text,kind:'ambient'});}this.nextVoice=this.t+this.rand(90,150);}
 let core=this.pickCore();return this.start({...resolve(core,this.choose(core)),text:'',kind:'idle'});}
 pickCore(){let pool=['idle','observe','curious','thinking','calm','focused','confident','happy','shy'];if(this.curiosity>.6)pool.push('curious','observe');if(this.mood==='annoyed')pool.push('calm');return pool[Math.floor(this.rng()*pool.length)];}
 start(e){let duration=e.text?Math.min(18,Math.max(3.2,1.6+e.text.length*.063)):this.rand(3.4,6);this.mood=e.core;this.goal=e.kind==='idle'?'observe':e.core;this.currentInterest=e.core;this.recent.push(e.action);if(this.recent.length>8)this.recent.shift();if(e.text){this.recentLines.push(e.text);if(this.recentLines.length>5)this.recentLines.shift();}this.active={...e,end:this.t+duration};this.next=this.active.end+this.rand(.35,1.3);return {...e,duration};}
}

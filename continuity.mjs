// Local, bounded NPC state. No identity profiling, attachment scores or raw chat logs.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const damp=(a,b,dt,tau)=>b+(a-b)*Math.exp(-Math.max(0,dt)/tau);
export class Atmosphere {
 constructor(){this.energy=.76;this.calm=.72;this.patience=.85;this.focus=.5;this.reaction=0;this.time=0;this.last=-100;this.intent='calm';this.until=0;this.light=.5;}
 event(state){let repeat=this.time-this.last<.8;this.last=this.time;this.intent=state;this.until=this.time+8;this.reaction=1;this.patience=clamp(this.patience-(repeat?.045:0));if(state==='surprise'||state==='alert')this.calm=clamp(this.calm-.11);if(state==='thoughtful'||state==='focused')this.focus=clamp(this.focus+.15);if(state==='amused'||state==='delighted')this.energy=clamp(this.energy+.09);}
 step(dt){this.time+=dt;this.reaction=damp(this.reaction,0,dt,.6);this.calm=damp(this.calm,this.intent==='annoyed'&&this.time<this.until?.4:.76,dt,15);this.energy=damp(this.energy,.71,dt,45);this.patience=damp(this.patience,.86,dt,18);this.focus=damp(this.focus,.5,dt,24);this.light=damp(this.light,clamp(.45+.25*this.calm+.15*this.energy-.12*this.focus),dt,6);return this;}
}
const topics=['study','planning','creative projects'];
export class TopicMemory {
 constructor(storage){this.storage=storage;this.key='swz.changli.preferences.v1';this.enabled=false;this.topic='';try{const raw=JSON.parse(storage?.getItem(this.key)||'null');if(raw?.enabled===true){this.enabled=true;this.topic=topics.includes(raw.topic)?raw.topic:'';}}catch{}}
 save(){try{this.storage?.setItem(this.key,JSON.stringify({enabled:this.enabled,topic:this.topic}));}catch{}}
 enable(on){this.enabled=!!on;if(!on)this.topic='';this.save();}
 setTopic(topic){if(this.enabled&&topics.includes(topic)){this.topic=topic;this.save();}}
 clear(){this.topic='';this.enabled=false;try{this.storage?.removeItem(this.key);}catch{}}
}
export function chooseGesture(state){return ({concerned:'listen',thoughtful:'ponder',calm:'reassure',amused:'quietLaugh',greet:'greet',confident:'present',curious:'curiousTilt',focused:'count',shy:'foldHands',annoyed:'headShake'})[state]||'listen';}

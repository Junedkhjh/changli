import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gazeInto,MobileBudget,rootInto,frameDelta} from './performance-v180.mjs';
import {gazeWeights} from './quality-v170.mjs';
import {rootAt} from './native-motion.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const clips=JSON.parse(fs.readFileSync(new URL('./assets/clips.json',import.meta.url)));
const out=new Float64Array(4),g={};let roots=0,gazes=0;
for(const clip of Object.values(clips)){for(let i=-1;i<=400;i++){let t=i/399*clip.duration;const expected=rootAt(clip,t);assert.equal(rootInto(clip,t,out),out);for(let j=0;j<4;j++)close(out[j],expected[j]);roots++;}}
for(let x=-2;x<=2;x+=.1)for(let y=-2;y<=2;y+=.1)for(const b of [0,.2,.5,.8,1]){assert.equal(gazeInto(x,y,b,g),g);const expected=gazeWeights(x,y,b);for(const k of Object.keys(expected))close(g[k],expected[k]);gazes++;}
for(const hz of [30,45,60,90,120,144]){let accumulator=0,total=0,ticks=0;for(let f=0;f<600*hz;f++){let dt=frameDelta(1000/hz);assert.ok(dt<=.033);accumulator+=dt;total+=dt;if(accumulator>=.1){ticks++;accumulator=0;}}assert.ok(ticks/total<=10.000001&&ticks/total>=7);}
assert.equal(frameDelta(5000),.033);assert.equal(frameDelta(-3),0);
const b=new MobileBudget();for(let i=0;i<30;i++)b.sample(24);assert.equal(b.level,4);assert.equal(b.scale,.70);assert.equal(b.reflectionSize,384);assert.equal(b.reflectionHz,6);assert.equal(b.shadowHz,8);for(let i=0;i<100;i++)b.sample(60);assert.equal(b.level,0);assert.equal(b.scale,1);assert.equal(b.reflectionSize,640);
// Ensure fixed mode only changes render target on the profile switch/resize, not budget recovery.
const main=fs.readFileSync(new URL('./main-v180.js',import.meta.url),'utf8');assert.ok(main.includes("if(quality==='ultra'){const newRatio="));assert.ok(!main.includes('q2.clone()'));assert.ok(!main.includes('Object.entries(wants)'));assert.ok(!main.includes('rootAt(meta'));assert.ok(main.includes('retireFades()'));
console.log(`${roots} root interpolation comparisons; ${gazes} gaze comparisons; six refresh-rate scheduler simulations; budget and allocation regression checks PASS`);

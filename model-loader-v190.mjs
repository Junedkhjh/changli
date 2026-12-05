const LIMIT = 25 * 1024 * 1024;
const TIMEOUT = 45000;
function setStatus(text) { const el=document.querySelector('#loadtext'); if(el)el.textContent=text; }
function validateGLB(bytes) {
  if(bytes.byteLength<20)throw Error('Model file is too short');
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint32(0,true)!==0x46546c67 || v.getUint32(4,true)!==2 || v.getUint32(8,true)!==bytes.byteLength)throw Error('Invalid or incomplete GLB file');
}
async function withDownload(url,fn,timeout=TIMEOUT) {
  const controller=new AbortController();let timer;
  const bump=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),timeout);};bump();
  try {const r=await fetch(url,{signal:controller.signal});bump();return await fn(r,bump);} finally {clearTimeout(timer);}
}
async function manifest() {
  return withDownload('./assets/model-v190.json',async(r)=>{
    if(r.status===404||r.status===410||/text\/html/i.test(r.headers.get('content-type')||''))return null;
    if(!r.ok)throw Error('Model manifest HTTP '+r.status);
    const m=await r.json();
    if(!Number.isSafeInteger(m.bytes)||m.bytes<20||m.bytes>512*1024*1024||!Array.isArray(m.parts)||!m.parts.length)throw Error('Invalid model manifest');
    let total=0;for(const p of m.parts){if(!/^changli-v190-[a-f0-9]{12}-\d+\.bin$/.test(p.file)||!Number.isSafeInteger(p.bytes)||p.bytes<1||p.bytes>LIMIT)throw Error('Invalid model part');total+=p.bytes;}
    if(total!==m.bytes)throw Error('Invalid model manifest length');return m;
  });
}
async function downloadPart(p,target,offset,onProgress) {
  for(let attempt=0;attempt<3;attempt++){
    let received=0;onProgress(0);
    try {await withDownload('./assets/'+p.file,async(r,bump)=>{
      if(!r.ok)throw Error('Part HTTP '+r.status);
      if(r.body?.getReader){const reader=r.body.getReader();try{while(true){const {done,value}=await reader.read();if(done)break;bump();if(received+value.length>p.bytes)throw Error('Oversized model part');target.set(value,offset+received);received+=value.length;onProgress(received);}}finally{try{await reader.cancel();}catch{}reader.releaseLock();}}
      else {const a=new Uint8Array(await r.arrayBuffer());if(a.length!==p.bytes)throw Error('Incorrect part size');target.set(a,offset);received=a.length;onProgress(received);}
      if(received!==p.bytes)throw Error('Incomplete model part');
    });return;}catch(e){if(attempt===2)throw Error(p.file+': '+e.message);await new Promise(r=>setTimeout(r,500*(attempt+1)));}
  }
}
export async function loadModel190(loader) {
  setStatus('Checking model files…');const m=await manifest();let bytes;
  if(m){bytes=new Uint8Array(m.bytes);const received=new Uint32Array(m.parts.length),offsets=[];let off=0;for(const p of m.parts){offsets.push(off);off+=p.bytes;}
    let cursor=0,lastUpdate=0,failed=false;const worker=async()=>{while(!failed&&cursor<m.parts.length){const i=cursor++;try{await downloadPart(m.parts[i],bytes,offsets[i],n=>{received[i]=n;const now=performance.now();if(now-lastUpdate<100&&n!==m.parts[i].bytes)return;lastUpdate=now;const sum=received.reduce((a,b)=>a+b,0);setStatus('Downloading character · '+Math.min(100,Math.floor(sum/m.bytes*100))+'% · '+(sum/1048576).toFixed(1)+' MiB');});}catch(e){failed=true;throw e;}}};const results=await Promise.allSettled([worker(),worker()]);const error=results.find(x=>x.status==='rejected');if(error)throw error.reason;
  }else{setStatus('Downloading original character…');bytes=await withDownload('./assets/changli-native.glb?v=170',async(r,bump)=>{if(!r.ok)throw Error('GLB HTTP '+r.status);if(!r.body?.getReader)return new Uint8Array(await r.arrayBuffer());const reader=r.body.getReader();const header=new Uint8Array(12);let count=0,out=null,last=0;try{while(true){const {done,value}=await reader.read();if(done)break;bump();let chunk=value;if(!out){const take=Math.min(12-count,chunk.length);header.set(chunk.subarray(0,take),count);count+=take;chunk=chunk.subarray(take);if(count===12){const v=new DataView(header.buffer),n=v.getUint32(8,true);if(v.getUint32(0,true)!==0x46546c67||n<20||n>512*1024*1024)throw Error('Invalid GLB header');out=new Uint8Array(n);out.set(header);}}if(out){if(count+chunk.length>out.length)throw Error('Oversized GLB');out.set(chunk,count);count+=chunk.length;if(performance.now()-last>100){last=performance.now();setStatus('Downloading character · '+Math.min(100,Math.floor(count/out.length*100))+'%');}}}if(!out||count!==out.length)throw Error('Incomplete GLB');return out;}finally{try{await reader.cancel();}catch{}reader.releaseLock();}});}
  validateGLB(bytes);setStatus('Download complete · Preparing 3D character…');
  const timer=setTimeout(()=>{setStatus('Still preparing the model. If it remains stuck, use Reload.');const b=document.querySelector('#reloadmodel');if(b)b.hidden=false;},45000);
  try {return await loader.parseAsync(bytes.buffer,new URL('./assets/',location.href).href);}finally{clearTimeout(timer);}
}

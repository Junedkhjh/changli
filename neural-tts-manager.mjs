export class NeuralTTSManager {
 constructor(request,status,attach,detach){
  this.request=request;
  this.status=status;
  this.attach=attach;
  this.detach=detach;
  this.cache=new Map();
  this.pending=new Map();
  this.queue=[];
  this.active=null;
  this.running=false;
  this.bytes=0;
  this.cooldown=0;
 }

 get busy(){
  return this.running||this.queue.length>0;
 }

 clear(){
  this.cache.clear();
  this.bytes=0;
 }

 speak(text,language,voice,onSpeaking){
  text=String(text).trim().slice(0,450);
  if(!text)return Promise.resolve();
  const key=JSON.stringify([voice,language,text]);

  if(this.pending.has(key))
   return this.pending.get(key);

  if(this.queue.length>=6){
   this.status('Voice queue full');
   return Promise.resolve();
  }

  let resolve;
  const promise=new Promise(r=>resolve=r);

  this.pending.set(key,promise);
  this.queue.push({
   key,text,language,voice,onSpeaking,resolve
  });

  void this.drain();
  return promise;
 }

 stop(){
  for(const j of this.queue.splice(0)){
   this.pending.delete(j.key);
   j.resolve();
  }
  this.active?.abort();
 }

 async drain(){
  if(this.running)return;
  this.running=true;

  try{
   while(this.queue.length){
    const j=this.queue.shift();
    const ac=new AbortController();
    this.active=ac;

    try{
     let blob=this.cache.get(j.key);

     if(blob){
      this.cache.delete(j.key);
      this.cache.set(j.key,blob);
      this.status('Cached neural audio');
     }else{
      if(Date.now()<this.cooldown)
       throw Error('Voice provider cooling down');

      this.status('Generating neural audio');

      const timer=setTimeout(()=>ac.abort(),28000);

      try{
       const r=await this.request({
        type:'voice',
        text:j.text,
        language:j.language,
        voice:j.voice
       },ac.signal);

       blob=await r.blob();

       if(!blob.size||blob.size>4194304||
          !blob.type.startsWith('audio/'))
        throw Error('Invalid neural audio');

       if(ac.signal.aborted)
        throw Error('Cancelled');

       this.cache.set(j.key,blob);
       this.bytes+=blob.size;

       while(this.cache.size>64||
             this.bytes>12582912){
        const k=this.cache.keys().next().value;
        this.bytes-=this.cache.get(k).size;
        this.cache.delete(k);
       }
      }finally{
       clearTimeout(timer);
      }
     }

     await this.play(blob,j,ac.signal);
    }catch(e){
     if(/503|429|quota/i.test(e.message))
      this.cooldown=Date.now()+60000;

     if(!ac.signal.aborted)
      this.status(e.message);
    }finally{
     this.pending.delete(j.key);
     this.active=null;
     j.resolve();
    }
   }
  }finally{
   this.running=false;
  }
 }

 play(blob,j,signal){
  return new Promise((resolve,reject)=>{
   if(signal.aborted)return resolve();

   const url=URL.createObjectURL(blob);
   const audio=new Audio(url);
   let done=false,timer;

   const finish=(error)=>{
    if(done)return;
    done=true;
    clearTimeout(timer);
    signal.removeEventListener('abort',cancel);
    audio.onended=audio.onerror=audio.onplaying=null;
    audio.pause();
    this.detach();
    j.onSpeaking(false);
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(url);
    error?reject(error):resolve();
   };

   const cancel=()=>finish();
   signal.addEventListener('abort',cancel,{once:true});

   audio.onended=()=>finish();
   audio.onerror=()=>finish(Error('Audio decode failed'));

   audio.onplaying=()=>{
    this.status('Neural voice playing');
    j.onSpeaking(true);
    clearTimeout(timer);
    timer=setTimeout(()=>finish(
     Error('Audio timeout')),90000);
   };

   timer=setTimeout(()=>finish(
    Error('Audio could not start')),20000);

   try{
    this.attach(audio,j.text);
    audio.play().catch(e=>finish(
     Error(e.name==='NotAllowedError'
      ?'Tap the scene and retry voice'
      :e.message)));
   }catch(e){finish(e);}
  });
 }
}

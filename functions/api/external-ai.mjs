async function request(url,key,data){
 if(!url||!key)throw Error('Provider not configured');

 const u=new URL(url);
 if(u.protocol!=='https:'){
  throw Error('HTTPS required');
 }

 const r=await fetch(u,{
  method:'POST',
  headers:{
   Authorization:'Bearer '+key,
   'Content-Type':'application/json'
  },
  body:JSON.stringify(data),
  redirect:'error',
  signal:AbortSignal.timeout(12000)
 });

 if(!r.ok){
  throw Error('External provider HTTP '+r.status);
 }

 return r;
}

export async function externalChat(env,messages){
 const r=await request(
  env.CHAT_API_URL,
  env.CHAT_API_KEY,
  {
   model:env.CHAT_MODEL,
   messages,
   max_tokens:160,
   temperature:0.7,
   stream:false
  }
 );

 const data=await r.json();
 const reply=data.choices?.[0]?.message?.content;

 if(typeof reply!=='string'||!reply.trim()){
  throw Error('Empty AI response');
 }

 return reply.trim();
}

export async function externalVoice(env,text,hindi){
 const voice=hindi?env.TTS_VOICE_HI:env.TTS_VOICE_EN;

 if(!voice)throw Error('Voice not configured');

 const r=await request(
  env.TTS_API_URL,
  env.TTS_API_KEY,
  {
   model:env.TTS_MODEL,
   input:text,
   voice,
   response_format:'mp3'
  }
 );

 const type=r.headers.get('Content-Type')||'';

 if(!type.startsWith('audio/')||!r.body){
  throw Error('Invalid audio response');
 }

 return new Response(r.body,{
  headers:{
   'Content-Type':type,
   'Cache-Control':'no-store',
   'X-TTS-Provider':'External Neural'
  }
 });
}

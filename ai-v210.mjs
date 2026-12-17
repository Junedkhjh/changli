const $=s=>document.querySelector(s);let client=null,session=null,history=[],pending=null,generation=0,topics=[],opted=false,initialized=false;
export const aiLanguage200=()=>$('#ailang')?.value||'english';
export const aiEnabled200=()=>!!session?.access_token;
export const currentTopic210=()=>topics.length?topics[Math.floor(Math.random()*topics.length)]:'';
export function aiStatus200(s){$('#aistatus').textContent=s;}
function authStatus(s){$('#authstatus').textContent=s;}

function updateUI(){
 const ok=aiEnabled200();

 $('#authform').hidden=ok;
 $('#enter').hidden=false;
 $('#enter').disabled=false;

 $('#accountlabel').textContent=
  ok?'Signed in':'Guest mode';

 $('#entrylogout').hidden=true;
 $('#logout').hidden=!ok;
 $('#memoryopt').disabled=!ok;
 $('#forget').disabled=!ok;

 aiStatus200(ok?'Online AI available':
  'Guest mode: exploration and movement available. Sign in only for online AI.');
}

export async function requestAI200(payload,signal){if(!client)throw Error('Login not ready');const {data,error}=await client.auth.getSession();if(error||!data.session)throw Error('Sign in first');const r=await fetch('./api/realm',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify(payload),signal,cache:'no-store'});if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(
 (e.error||'Service error')+' (HTTP '+r.status+')'
);}return r;}
export function cancelChat200(){generation++;pending?.abort();pending=null;history=[];const b=$('#chat button');if(b)b.disabled=false;}
async function memoryLoad(){try{const r=await requestAI200({type:'profile'});const p=await r.json();topics=p.topics||[];opted=!!p.enabled;$('#memoryopt').checked=opted;$('#memorytopics').textContent=topics.join(', ')||'No saved interests';}catch(e){aiStatus200(e.message);}}
async function memoryWrite(clear=false){try{const r=await requestAI200({type:'memory',enabled:$('#memoryopt').checked,clear});const p=await r.json();opted=p.enabled;topics=p.topics||[];$('#memorytopics').textContent=topics.join(', ')||'No saved interests';}catch(e){$('#memoryopt').checked=opted;aiStatus200(e.message);}}
export async function initAI200(){if(initialized)return;initialized=true;updateUI();$('#authform').querySelectorAll('button').forEach(b=>b.disabled=true);try{const r=await fetch('./api/realm',{cache:'no-store'});const c=await r.json();if(!r.ok)throw Error(c.error||'Login unavailable');const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');client=createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});const result=await client.auth.getSession();session=result.data.session;updateUI();authStatus(session?'Ready to enter.':'Continue with Google to enter the realm.');if(session)memoryLoad();client.auth.onAuthStateChange((event,s)=>{const before=session?.user?.id;session=s;updateUI();if(before!==s?.user?.id){cancelChat200();topics=[];opted=false;$('#memoryopt').checked=false;$('#memorytopics').textContent='No saved interests';if(s)setTimeout(memoryLoad,0);else if(before)location.reload();}if(s)authStatus('Ready to enter.');});
 
$('#googlelogin').onclick=async()=>{
try{
const {error}=await client.auth.signInWithOAuth({
provider:'google',
options:{
redirectTo:'https://swz-changli-v32.pages.dev/',
queryParams:{prompt:'select_account'}
}
});
if(error)throw error;
}catch(e){authStatus(e.message);}
};

 $('#authform').querySelectorAll('button').forEach(b=>b.disabled=false);const logout=async()=>{cancelChat200();const {error}=await client.auth.signOut();if(error){aiStatus200('Sign out failed; retry.');authStatus('Sign out failed; retry.');return;}location.reload();};$('#logout').onclick=logout;$('#entrylogout').onclick=logout;$('#memoryopt').onchange=()=>memoryWrite();$('#forget').onclick=()=>memoryWrite(true);$('#aiclear').onclick=()=>{cancelChat200();aiStatus200('Chat cleared.');};$('#ailang').onchange=()=>{cancelChat200();aiStatus200('Language updated.');};
 }catch(e){authStatus(e.message||'Login setup pending');} }
export async function chat200(text){if(!aiEnabled200()){aiStatus200('Sign in first.');return null;}if(pending)return undefined;const id=++generation,controller=new AbortController();pending=controller;const timer=setTimeout(()=>controller.abort(),30000);const b=$('#chat button');b.disabled=true;aiStatus200('AI is thinking…');try{const r=await requestAI200({type:'chat',text,history,language:aiLanguage200()},controller.signal);const p=await r.json();if(id!==generation)return undefined;if(typeof p.reply!=='string'||!p.reply.trim())throw Error('Empty reply');history.push({role:'user',content:text},{role:'assistant',content:p.reply});history=history.slice(-6);topics=p.topics||[];$('#memorytopics').textContent=topics.join(', ')||'No saved interests';aiStatus200('Online AI');return {
      reply:p.reply,
      mood:p.mood||'calm',
      gesture:p.gesture||'listen',
      movement:p.movement||'stay'
    };}catch(e){if(id!==generation)return undefined;aiStatus200(e.name==='AbortError'?'AI timed out':e.message);return null;}finally{clearTimeout(timer);if(id===generation){pending=null;b.disabled=false;}}}

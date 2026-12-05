const $=s=>document.querySelector(s);
let history=[],pending=null,generation=0;
export function aiCode200(){return $('#aicode')?.value.trim()||'';}
export function aiEnabled200(){return !!($('#aion')?.checked&&aiCode200());}
export function aiLanguage200(){return $('#ailang')?.value||'english';}
export function aiStatus200(text){const el=$('#aistatus');if(el)el.textContent=text;}
export async function requestAI200(payload,signal){const r=await fetch('./api/realm',{method:'POST',headers:{'Content-Type':'application/json','X-Realm-Code':aiCode200()},body:JSON.stringify(payload),signal,cache:'no-store'});if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.error||'AI request failed');}return r;}
export function cancelChat200(){generation++;pending?.abort();pending=null;history=[];const send=$('#chat button');if(send)send.disabled=false;}
export function initAI200(){const clear=$('#aiclear');if(clear)clear.onclick=()=>{cancelChat200();aiStatus200('Conversation cleared.');};$('#aion')?.addEventListener('change',()=>{cancelChat200();aiStatus200(aiEnabled200()?'Online AI enabled.':'Offline dialogue.');});}
export async function chat200(text){
  if(!aiEnabled200()){aiStatus200($('#aion')?.checked?'Enter your AI access code to use online AI.':'Offline dialogue.');return null;}
  if(pending)return undefined;
  const id=++generation,controller=new AbortController();pending=controller;const timer=setTimeout(()=>controller.abort(),25000);const send=$('#chat button');if(send)send.disabled=true;aiStatus200('AI is thinking…');
  try{const response=await requestAI200({type:'chat',text,history,language:aiLanguage200()},controller.signal);const {reply}=await response.json();if(id!==generation)return undefined;if(typeof reply!=='string'||!reply.trim())throw Error('Empty reply');history.push({role:'user',content:text},{role:'assistant',content:reply});history=history.slice(-6);aiStatus200('Online AI · reply ready');return reply;}
  catch(e){if(id!==generation)return undefined;aiStatus200('Offline fallback: '+(e.name==='AbortError'?'request timed out':e.message));return null;}
  finally{clearTimeout(timer);if(id===generation){pending=null;if(send)send.disabled=false;}}
}

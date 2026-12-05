import {initVoice190,stopVoice190,speak190} from './voice-v190.mjs';
import {aiEnabled200,aiLanguage200,requestAI200,aiStatus200} from './ai-v200.mjs';
export {initVoice190};
let serial=0,controller=null,audio=null,url=null,timer=0;
export function stopVoice200(){serial++;clearTimeout(timer);controller?.abort();controller=null;if(audio){audio.onended=audio.onerror=audio.onplaying=null;audio.pause();audio=null;}if(url){URL.revokeObjectURL(url);url=null;}stopVoice190();}
export function speak200(text,kind,onSpeaking){
  stopVoice200();const id=serial;onSpeaking(false);
  const useCloud=aiEnabled200()&&document.querySelector('#neuralvoice')?.checked&&aiLanguage200()==='english'&&!/[\u0900-\u097f]/.test(text);
  if(!useCloud){speak190(text,kind,v=>{if(id===serial)onSpeaking(v);});return;}
  let fellBack=false;const fallback=()=>{if(id!==serial||fellBack)return;fellBack=true;clearTimeout(timer);controller?.abort();if(audio){audio.onended=audio.onerror=audio.onplaying=null;audio.pause();audio=null;}if(url){URL.revokeObjectURL(url);url=null;}aiStatus200('Neural voice unavailable · device voice fallback');speak190(text,kind,v=>{if(id===serial)onSpeaking(v);});};
  controller=new AbortController();timer=setTimeout(fallback,18000);
  requestAI200({type:'voice',text:text.slice(0,450)},controller.signal).then(async r=>{const blob=await r.blob();if(id!==serial||fellBack)return;if(!blob.size||!blob.type.startsWith('audio/'))throw Error('Invalid audio');url=URL.createObjectURL(blob);audio=new Audio(url);audio.onplaying=()=>{if(id===serial&&!fellBack){clearTimeout(timer);timer=setTimeout(()=>{if(id===serial){stopVoice200();onSpeaking(false);}},60000);onSpeaking(true);}};audio.onended=()=>{if(id===serial){stopVoice200();onSpeaking(false);}};audio.onerror=fallback;await audio.play();}).catch(fallback);
}

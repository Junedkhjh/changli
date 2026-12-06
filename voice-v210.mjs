
import {
 unlockPerformance230,
 attachPerformance230,
 detachPerformance230
} from './performance-v230.mjs';
import {requestAI200,aiLanguage200,aiStatus200,aiEnabled200} from './ai-v210.mjs';
let id=0,controller=null,audio=null,url=null,timer=0,callback=null;
export function initVoice190(){
 document.addEventListener(
 'pointerdown',unlockPerformance230,
 {capture:true,passive:true}
 );
 document.addEventListener(
 'keydown',unlockPerformance230,
 {capture:true}
 );
 }
export function stopVoice200(){id++;
 if(window.speechSynthesis)
 window.speechSynthesis.cancel();
 detachPerformance230();clearTimeout(timer);controller?.abort();controller=null;if(audio){audio.onended=audio.onerror=audio.onplaying=null;audio.pause();audio=null;}if(url){URL.revokeObjectURL(url);url=null;}callback?.(false);callback=null;}
export function speak200(text,kind,onSpeaking){stopVoice200();if(!aiEnabled200()||document.hidden)return;const serial=id;callback=onSpeaking;onSpeaking(false);controller=new AbortController();const language=aiLanguage200();const translated=language==='hindi'?({'Welcome to the lakeside retreat.':'झील के किनारे आपका स्वागत है।','Until our paths cross again.':'फिर मिलेंगे।'}[text]||text):text;const failure=()=>{if(serial!==id)return;stopVoice200();
 if(!window.speechSynthesis){
  aiStatus200('Voice unavailable');
  return;
 }
 const utterance=new SpeechSynthesisUtterance(translated);
 utterance.lang=language==='hindi'?'hi-IN':'en-US';
 utterance.rate=.95;
 const token=id;
 callback=onSpeaking;
 utterance.onstart=()=>{
  if(token===id)onSpeaking(true);
 };
 utterance.onend=()=>{
  if(token===id)stopVoice200();
 };
 utterance.onerror=()=>{
  if(token===id)stopVoice200();
 };
 aiStatus200('Device voice fallback');
 speechSynthesis.speak(utterance);};timer=setTimeout(failure,22000);requestAI200({type:'voice',text:translated.slice(0,450),language},controller.signal).then(async r=>{const blob=await r.blob();if(serial!==id)return;if(!blob.size||!blob.type.startsWith('audio/'))throw Error('Invalid audio');url=URL.createObjectURL(blob);audio=new Audio(url);attachPerformance230(audio,translated);audio.onplaying=()=>{if(serial===id){clearTimeout(timer);timer=setTimeout(failure,60000);onSpeaking(true);}};audio.onended=()=>{if(serial===id)stopVoice200();};audio.onerror=failure;await audio.play();}).catch(failure);}

export function voiceBusy220(){
  return controller!==null;
}

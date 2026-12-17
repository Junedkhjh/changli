import {NeuralTTSManager} from './neural-tts-manager.mjs?v=310';

import {
 unlockPerformance230,
 attachPerformance230,
 detachPerformance230
} from './performance-v230.mjs';

import {
 requestAI200,
 aiLanguage200,
 aiEnabled200
} from './ai-v210.mjs?v=431';

function status(message){
 console.log('[NEURAL TTS]',message);

 const el=document.getElementById('neuralVoiceStatus');
 if(el)el.textContent=message;
}

const manager=new NeuralTTSManager(
 requestAI200,
 status,
 attachPerformance230,
 detachPerformance230
);

export function initVoice190(){
 document.addEventListener(
 'pointerdown',unlockPerformance230,
 {capture:true,passive:true});

 document.addEventListener(
 'keydown',unlockPerformance230,
 {capture:true});

 document.getElementById('ailang')
 ?.addEventListener('change',()=>manager.stop());

 for(const id of ['logout','entrylogout','aiclear']){
  document.getElementById(id)
  ?.addEventListener('click',()=>{
   manager.stop();
   manager.clear();
  });
 }
}

export function stopVoice200(){
 manager.stop();
}

export function speak200(text,kind,onSpeaking){
 if(!aiEnabled200()||document.hidden)return;

 const language=aiLanguage200();

 const translated=language==='hindi'?({
  'Welcome to the golden sanctuary.':
  'स्वर्णिम आश्रय में आपका स्वागत है।',
  'Until our paths cross again.':'फिर मिलेंगे।'
 }[text]||text):text;

 return manager.speak(
  translated,language,'changli-neural-v1',onSpeaking
 );
}

export function voiceBusy220(){
 return manager.busy;
}

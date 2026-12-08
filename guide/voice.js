import {preferredVoice,spokenText,speechChunks} from './narration.js';

const statusText={
  en:{speaking:'Speaking',ready:'Ready',listening:'Listening…',denied:'Microphone access was declined. You can type your question.',noinput:'No speech was detected. Try again or type a question.',micerror:'Voice input is unavailable here. Type a question below.',blocked:'Tap Replay to hear this answer.',audioerror:'Audio could not play on this device. The full answer is in the chat.',english:'Speaking in English · Hindi text'},
  hi:{speaking:'बोल रहा हूँ',ready:'तैयार',listening:'सुन रहा हूँ…',denied:'माइक्रोफ़ोन की अनुमति नहीं मिली। आप सवाल लिख सकते हैं।',noinput:'आवाज़ नहीं मिली। फिर कोशिश करें या सवाल लिखें।',micerror:'यहाँ आवाज़ से सवाल उपलब्ध नहीं है। नीचे लिखें।',blocked:'सुनने के लिए दोबारा चलाएँ।',audioerror:'ऑडियो नहीं चल सका। जवाब चैट में पढ़ें।',english:'अंग्रेज़ी आवाज़ · हिंदी जवाब'}
};
export function createVoice({avatar,language,onStatus,onTranscript,onQuestion,onListening}){
  const audio=new Audio();audio.preload='none';
  const synth=window.speechSynthesis;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let enabled=true,playId=0,recognizer=null,recognitionId=0,activeUtterance=null,visualFrame=0,ctx,analyser,samples,gain;
  let gapTimer=0,engineTimer=0,fadeTimer=0;
  const status=(id)=>onStatus(statusText[language()][id]||id);
  function shutMouth(){cancelAnimationFrame(visualFrame);visualFrame=0;avatar.setSpeaking?.(false)}
  function ramp(level,duration){
    if(!gain||ctx.state!=='running')return false;
    const param=gain.gain,now=ctx.currentTime;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
    else{const last=param.value;param.cancelScheduledValues(now);param.setValueAtTime(last,now)}
    param.linearRampToValueAtTime(level,now+duration);
    return true;
  }
  function stopAudio(){
    ++playId;clearTimeout(gapTimer);clearTimeout(engineTimer);
    audio.onended=null;audio.onerror=null;audio.onplaying=null;
    if(!audio.paused&&!fadeTimer&&ramp(0,.035)){
      fadeTimer=setTimeout(()=>{fadeTimer=0;audio.pause()},40);
    }else if(!fadeTimer)audio.pause();
    if(activeUtterance){activeUtterance=null;synth?.cancel()}
    shutMouth();
  }
  function stopListening(){
    ++recognitionId;
    if(recognizer){const previous=recognizer;recognizer=null;try{previous.abort()}catch{}}
    avatar.setListening?.(false);onListening(false);
  }
  function unlock(){
    // Media remains on its normal output path if this device has no audio analyser.
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    try{
      if(!ctx){
        ctx=new AC();analyser=ctx.createAnalyser();analyser.fftSize=256;
        const source=ctx.createMediaElementSource(audio);
        gain=ctx.createGain();source.connect(analyser);analyser.connect(gain);gain.connect(ctx.destination);
        samples=new Uint8Array(analyser.fftSize);
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{}
  }
  function animateVoice(id){
    avatar.setSpeaking?.(true);
    if(!analyser)return;
    let last=0;
    function step(now){
      if(id!==playId||audio.paused)return;
      if(now-last>85){
        analyser.getByteTimeDomainData(samples);let sum=0;
        for(const n of samples)sum+=((n-128)/128)**2;
        const energy=Math.sqrt(sum/samples.length);
        if(energy>.018)avatar.speechBeat?.(Math.min(1,energy*6.4));
        last=now;
      }
      visualFrame=requestAnimationFrame(step);
    }
    cancelAnimationFrame(visualFrame);visualFrame=requestAnimationFrame(step);
  }
  function read(reply){
    stopListening();stopAudio();
    if(!enabled){status('ready');return}
    const id=playId,lang=reply.lang||language(),clips=reply.audio||[];
    const current=()=>id===playId;
    const finish=()=>{if(current()){shutMouth();status('ready')}};
    const fail=()=>{if(current()){shutMouth();status('audioerror')}};
    const Utterance=window.SpeechSynthesisUtterance;
    const voice=preferredVoice(synth?.getVoices?.()||[],lang);
    const paragraphs=reply.text.trim().split(/\n\s*\n/u);
    const sections=paragraphs.length===clips.length
      ?paragraphs.map((text,i)=>({text,keys:[clips[i]]}))
      :[{text:reply.text,keys:clips}];
    let section=0;
    function after(ms,fn){gapTimer=setTimeout(()=>{if(current())fn()},ms)}
    function deviceVoice(text,selected,done,onFail){
      if(!synth||!Utterance){onFail();return}
      const parts=speechChunks(spokenText(text,lang));let index=0;
      function next(){
        if(!current())return;
        if(index===parts.length){done();return}
        const phrase=parts[index++],utterance=new Utterance(phrase);
        activeUtterance=utterance;utterance.lang=selected?.lang||(lang==='hi'?'hi-IN':'en-IN');
        if(selected)utterance.voice=selected;
        utterance.rate=lang==='hi'?.93:.95;utterance.pitch=1;utterance.volume=.95;
        const fresh=()=>current()&&activeUtterance===utterance;
        function abandon(){
          if(!fresh())return;
          clearTimeout(engineTimer);activeUtterance=null;
          utterance.onend=null;utterance.onerror=null;synth.cancel();shutMouth();onFail();
        }
        engineTimer=setTimeout(abandon,2400);
        utterance.onstart=()=>{
          if(!fresh())return;
          clearTimeout(engineTimer);engineTimer=setTimeout(abandon,Math.max(9000,phrase.length*180+3000));
          avatar.setSpeaking?.(true);status('speaking');
        };
        utterance.onboundary=e=>{if(fresh()&&e.name!=='sentence')avatar.speechBeat?.(.65)};
        utterance.onend=()=>{
          if(!fresh())return;
          clearTimeout(engineTimer);activeUtterance=null;
          if(index===parts.length){done();return}
          const pause=/[.!?।]$/u.test(phrase)?115:55;after(pause,next);
        };
        utterance.onerror=abandon;
        try{synth.speak(utterance)}catch{abandon()}
      }
      next();
    }
    function playClips(keys,done,onFail){
      let index=0;
      function next(){
        if(!current())return;
        const key=keys[index++];
        if(!key||!/^[a-z0-9-]+$/.test(key)){onFail();return}
        const src=new URL('audio/'+key+'.mp3',import.meta.url);src.search=key==='resume'?'v=5':'v=4';
        audio.src=src.href;
        if(gain){gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(0,ctx.currentTime)}
        let settled=false;
        function complete(callback){
          if(!current()||settled)return;
          settled=true;audio.onended=null;audio.onerror=null;audio.onplaying=null;callback();
        }
        const fallback=()=>complete(()=>{audio.pause();shutMouth();onFail()});
        audio.onerror=fallback;
        audio.onended=()=>complete(()=>{if(index<keys.length)after(145,next);else done()});
        audio.onplaying=()=>{
          if(!current()||settled)return;
          if(!ramp(1,.025)&&gain)gain.gain.value=1;
          animateVoice(id);status(lang==='hi'?'english':'speaking');
        };
        try{
          audio.play().catch(error=>{
            if(error.name==='NotAllowedError')complete(()=>{shutMouth();status('blocked')});else fallback();
          });
        }catch{fallback()}
      }
      next();
    }
    function nextSection(){
      if(!current())return;
      const part=sections[section++];
      if(!part){finish();return}
      const done=()=>{if(section===sections.length)finish();else{shutMouth();after(180,nextSection)}};
      if(voice&&Utterance)deviceVoice(part.text,voice,done,()=>playClips(part.keys,done,fail));
      else playClips(part.keys,done,()=>{if(lang==='en')deviceVoice(part.text,null,done,fail);else fail()});
    }
    // If a visitor interrupts an MP3, give its gain envelope time to settle
    // before reusing the player. A first greeting starts in the click handler.
    if(fadeTimer)after(45,nextSection);else nextSection();
  }

  function startListening(){
    if(recognizer){try{recognizer.stop()}catch{stopListening()}return}
    if(!Recognition){status('micerror');return}
    stopAudio();stopListening();
    const id=recognitionId;
    let rec;
    try{rec=new Recognition()}catch{status('micerror');return}
    recognizer=rec;rec.lang=language()==='hi'?'hi-IN':'en-IN';rec.continuous=false;rec.interimResults=true;
    let captured='',failed=false;
    rec.onstart=()=>{if(id===recognitionId){onListening(true);avatar.setListening?.(true);status('listening')}};
    rec.onresult=e=>{
      if(id!==recognitionId)return;
      const results=Array.from(e.results);
      captured=results.filter(r=>r.isFinal).map(r=>r[0].transcript.trim()).join(' ').trim();
      onTranscript(results.map(r=>r[0].transcript).join(' ').trim());
    };
    rec.onerror=e=>{
      if(id!==recognitionId)return;
      failed=true;status(['not-allowed','service-not-allowed'].includes(e.error)?'denied':e.error==='no-speech'?'noinput':'micerror');
    };
    rec.onend=()=>{
      if(id!==recognitionId)return;
      recognizer=null;avatar.setListening?.(false);onListening(false);
      if(captured&&!failed)onQuestion(captured);else if(!failed)status('noinput');
    };
    try{rec.start()}catch{stopListening();status('micerror')}
  }
  synth?.getVoices?.();
  return {read,unlock,startListening,stopListening,canListen:Boolean(Recognition),
    stop(){stopListening();stopAudio();status('ready')},
    setEnabled(value){enabled=value;if(!enabled){stopAudio();status('ready')}},
    get enabled(){return enabled}
  };
}

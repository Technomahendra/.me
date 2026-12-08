import './robot.js';
import {greeting,conversationalAnswer} from './knowledge.js';
import {createVoice} from './voice.js?v=5';
import {setupExhibits} from './exhibits.js';
import {setupProjectScenes} from './project-scenes.js';

const $=id=>document.getElementById(id);
const home=$('robot-home'),layer=$('guide-layer'),actor=$('guide-actor'),control=$('robot-control'),robot=control.querySelector('muse-robot');
const panel=$('guide-panel'),log=$('guide-log'),input=$('guide-question'),mic=$('guide-mic'),status=$('guide-status'),sound=$('guide-sound');
const saved=(key,value)=>{try{if(value===undefined)return sessionStorage.getItem('muse-'+key);sessionStorage.setItem('muse-'+key,value)}catch{}};
const copy={
 en:{sub:'Mahendra’s museum guide',on:'Voice on',off:'Voice off',replay:'Replay',send:'Send',placeholder:'Ask about my work…',ready:'Ready',busy:'Finding that in my portfolio…',mic:'Ask by voice',noMic:'Voice input is unavailable in this browser. You can type here.',stopMic:'Finish recording',you:'You',questions:[['Projects','What projects have you built?'],['Skills','What are your skills?'],['Experience','Which AI platforms have you worked with?']]},
 hi:{sub:'महेंद्र के डेटा म्यूज़ियम का गाइड',on:'आवाज़ चालू',off:'आवाज़ बंद',replay:'फिर सुनें',send:'भेजें',placeholder:'मेरे काम के बारे में पूछें…',ready:'तैयार',busy:'पोर्टफोलियो में ढूँढ रहा हूँ…',mic:'बोलकर पूछें',noMic:'इस ब्राउज़र में माइक से सवाल उपलब्ध नहीं है। यहाँ लिखें।',stopMic:'रिकॉर्डिंग पूरी करें',you:'आप',questions:[['प्रोजेक्ट','आपने कौन से प्रोजेक्ट बनाए हैं?'],['कौशल','आपके कौशल क्या हैं?'],['अनुभव','आपने किन कंपनियों में काम किया है?']]}
};
let lang=saved('language')||(/^hi/i.test(navigator.language)?'hi':'en');
if(!copy[lang])lang='en';
let opened=false,floating=false,hidden=saved('hide')==='yes',lastReply=null,topics=[],pending=null,trigger=null,drag=null,x=0,y=0;
const voice=createVoice({avatar:robot,language:()=>lang,onStatus:value=>{status.textContent=value},onTranscript:value=>input.value=value,onQuestion:value=>ask(value),onListening:active=>{
  mic.setAttribute('aria-pressed',String(active));mic.title=active?copy[lang].stopMic:copy[lang].mic;mic.setAttribute('aria-label',mic.title);
  layer.classList.toggle('listening',active);
}});
voice.setEnabled(saved('sound')!=='off');
function translate(){
  const t=copy[lang];panel.lang=lang;$('guide-language').value=lang;$('guide-subtitle').textContent=t.sub;
  sound.textContent=voice.enabled?t.on:t.off;sound.setAttribute('aria-pressed',String(voice.enabled));$('guide-replay').textContent=t.replay;
  $('guide-send').textContent=t.send;input.placeholder=t.placeholder;input.setAttribute('aria-label',t.placeholder);mic.title=voice.canListen?t.mic:t.noMic;mic.setAttribute('aria-label',mic.title);
  $('guide-questions').replaceChildren(...t.questions.map(([label,question])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>ask(question));return b}));
  status.textContent=voice.canListen?t.ready:t.noMic;
}
function message(who,text,links=[]){
  const article=document.createElement('div');article.className='guide-message '+who;
  const label=document.createElement('b');label.textContent=who==='visitor'?copy[lang].you:'Muse';
  const p=document.createElement('p');p.textContent=text;article.append(label,p);
  for(const item of links){if(!/^(https:\/\/|mailto:|#|\/?assets\/)/.test(item.href))continue;
    const a=document.createElement('a');a.href=item.href;a.textContent=item.label;if(item.href==='/assets/Mahendra-Pal-Resume.pdf')a.download='Mahendra-Pal-Resume.pdf';
    if(!item.href.startsWith('#')){a.target='_blank';a.rel='noopener noreferrer'}
    article.append(a);
  }
  log.append(article);while(log.children.length>34)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;
}
function say(reply){lastReply={...reply,lang};message('guide',reply.text,reply.links);voice.read(lastReply)}
function welcome(){say({text:greeting[lang],audio:['welcome'],links:[]})}
async function ask(raw){
  const q=raw.trim().slice(0,450);if(!q||!opened)return;
  pending?.abort();const task=new AbortController();pending=task;voice.unlock();voice.stop();
  if(/[\u0900-\u097f]/u.test(q)&&lang!=='hi'){lang='hi';saved('language',lang);translate()}
  input.value='';message('visitor',q);status.textContent=copy[lang].busy;
  const reply=await conversationalAnswer(q,lang,topics,task.signal);
  if(task.signal.aborted||!opened)return;pending=null;if(reply.ids.length)topics=reply.ids;say(reply);
}
function viewport(){
  const v=window.visualViewport;return {left:v?.offsetLeft||0,top:v?.offsetTop||0,w:v?.width||innerWidth,h:v?.height||innerHeight};
}
const clamp=(n,min,max)=>Math.max(min,Math.min(n,Math.max(min,max)));
function layout(){
  const v=viewport(),pad=8;
  if(floating){
    x=clamp(x,v.left+pad,v.left+v.w-actor.offsetWidth-pad);y=clamp(y,v.top+pad,v.top+v.h-actor.offsetHeight-pad);
    actor.style.transform='translate3d('+x+'px,'+y+'px,0)';
  }
  if(!opened)return;
  const small=v.w<720;
  panel.style.maxHeight=Math.max(140,v.h-2*pad)+'px';
  const pw=panel.offsetWidth,ph=panel.offsetHeight;
  let px=v.left+v.w-pw-16,py=v.top+v.h-ph-16;
  if(floating&&!small){px=x-pw-12;if(px<v.left+pad)px=x+actor.offsetWidth+12;py=y+actor.offsetHeight-ph}
  if(small)px=v.left+(v.w-pw)/2;
  panel.style.transform='translate3d('+clamp(px,v.left+pad,v.left+v.w-pw-pad)+'px,'+clamp(py,v.top+pad,v.top+v.h-ph-pad)+'px,0)';
}
function detach(){
  if(floating)return;
  const rect=actor.getBoundingClientRect();
  x=rect.left;y=rect.top;floating=true;layer.append(actor);actor.classList.add('floating-companion');layout();
}
function dock(){
  floating=false;home.append(actor);actor.classList.remove('floating-companion');actor.style.removeProperty('transform');
  actor.hidden=hidden;layout();
}
function overlapsContent(){
  if(!floating||opened)return false;
  const a=actor.getBoundingClientRect();
  const area=document.querySelectorAll('header.site-header,main a,main button,main input,main textarea,main h1,main h2,main h3,main h4,main p,main dt,main dd,.location,.stats,.job,.cert-card,.cert-link,.cap-item,.project,.education article,footer,.marquee,.hero-ctas');
  return [...area].some(el=>{
    if(el.closest('#robot-home,#guide-actor')||!el.getClientRects().length)return false;
    const b=el.getBoundingClientRect();
    return b.width&&b.height&&a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
  });
}
function close(focus=true){
  pending?.abort();pending=null;voice.stop();opened=false;panel.hidden=true;document.body.classList.remove('guide-chat-open');
  dock();
  if(focus){const b=trigger&&trigger.isConnected&&trigger.getClientRects().length?trigger:document.querySelector('.nav-chat');b?.focus({preventScroll:true})}
}
function open(from){
  if(layer.hidden)return;
  voice.unlock();if(opened)return;
  trigger=from||document.activeElement;hidden=false;saved('hide','no');actor.hidden=false;
  opened=true;document.body.classList.add('guide-chat-open');panel.hidden=false;
  if(!layer.closest('dialog')&&innerWidth>=720){detach();const v=viewport();x=v.left+v.w-actor.offsetWidth-24;y=v.top+v.h-actor.offsetHeight-24}
  layout();robot.play?.('wave');if(!lastReply)welcome();else status.textContent=copy[lang].ready;
  (matchMedia('(pointer:coarse)').matches?$('guide-close'):input).focus({preventScroll:true});log.scrollTop=log.scrollHeight;
}
layer.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');if(!link)return;
  layer.closest('dialog[data-experience="explore"]')?.querySelector('[data-exit]')?.click();
  close(false);
},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-guide-open]');if(b)open(b)});
control.addEventListener('click',e=>{if(e.detail===0)open(control)});
$('guide-form').addEventListener('submit',e=>{e.preventDefault();ask(input.value)});
$('guide-close').addEventListener('click',()=>close());
$('guide-dock').addEventListener('click',()=>{close(false);control.focus({preventScroll:true})});
$('guide-hide').addEventListener('click',()=>{hidden=true;saved('hide','yes');close(false);document.querySelector('.nav-chat')?.focus({preventScroll:true})});
$('guide-replay').addEventListener('click',()=>{if(!lastReply)return;voice.unlock();voice.setEnabled(true);saved('sound','on');translate();voice.read(lastReply)});
sound.addEventListener('click',()=>{voice.unlock();voice.setEnabled(!voice.enabled);saved('sound',voice.enabled?'on':'off');translate();if(voice.enabled&&lastReply)voice.read(lastReply)});
mic.addEventListener('click',()=>{pending?.abort();voice.unlock();voice.startListening()});
$('guide-language').addEventListener('change',e=>{pending?.abort();voice.stop();lang=e.target.value;saved('language',lang);translate();welcome()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();e.stopImmediatePropagation();close()}},true);
control.addEventListener('keydown',e=>{
  const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(e.key==='Home'){e.preventDefault();dock();return}
  if(!offsets[e.key])return;
  e.preventDefault();detach();const [dx,dy]=offsets[e.key];x+=dx*22;y+=dy*22;layout();
  if(overlapsContent())dock();
});
control.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||drag)return;
  const box=actor.getBoundingClientRect();drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,dx:e.clientX-box.left,dy:e.clientY-box.top,moved:false};
  e.preventDefault();try{document.documentElement.setPointerCapture(e.pointerId)}catch{}
});
document.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5)return;
  if(!drag.moved){drag.moved=true;detach();document.body.classList.add('guide-dragging')}
  x=e.clientX-drag.dx;y=e.clientY-drag.dy;layout();
},true);
function release(e,cancelled){
  if(!drag||e.pointerId!==drag.id)return;
  const move=drag.moved;drag=null;document.body.classList.remove('guide-dragging');
  if(document.documentElement.hasPointerCapture?.(e.pointerId))document.documentElement.releasePointerCapture(e.pointerId);
  if(!cancelled&&!move)open(control);else if(!opened&&(cancelled||overlapsContent()))dock();
}
document.addEventListener('pointerup',e=>release(e,false),true);
document.addEventListener('pointercancel',e=>release(e,true),true);
document.addEventListener('lostpointercapture',e=>release(e,true),true);
function reposition(){if(floating&&!opened&&!drag)dock();else layout()}
window.addEventListener('scroll',reposition,{passive:true});window.addEventListener('resize',reposition);
window.visualViewport?.addEventListener('resize',reposition);window.visualViewport?.addEventListener('scroll',reposition);
new ResizeObserver(()=>{if(opened)layout()}).observe(panel);
let previousHost;
function syncHost(){
  const dialogs=[...document.querySelectorAll('dialog[open]')],top=dialogs.find(d=>d.id==='image-dialog')||dialogs.at(-1);
  const blocked=top&&(top.id==='image-dialog'||top.dataset.experience==='film');
  const host=top&&!blocked?top:document.body;
  if(previousHost!==host||layer.parentElement!==host){
    if(top&&floating)dock();
    host.append(layer);previousHost=host;layout();
  }
  if(blocked&&!layer.hidden)close(false);
  layer.hidden=!!blocked;
}
new MutationObserver(syncHost).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pending?.abort();voice.stop()}});
actor.hidden=hidden;translate();syncHost();setupExhibits();setupProjectScenes();

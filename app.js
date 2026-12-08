import {pointerButterfly} from './guide/butterflies.js';
import {openFilm,openExplore} from './assets/explore/experience.js';
import {setupMotion} from './field.js';
import {setupMemory} from './memory.js';

const one=selector=>document.querySelector(selector);
const all=selector=>[...document.querySelectorAll(selector)];
const motion=matchMedia('(prefers-reduced-motion: reduce)');

function setupNavigation(){
  const toggle=one('.menu-toggle'),menu=one('#mobile-nav'),progress=one('.scroll-progress');
  function closeMenu(){
    menu.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');
  }
  toggle.addEventListener('click',()=>{
    if(!menu.hidden){closeMenu();return}
    menu.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');
  });
  menu.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu()});
  document.addEventListener('click',event=>{if(!event.target.closest('.site-header'))closeMenu()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){closeMenu();toggle.focus()}});
  matchMedia('(min-width:801px)').addEventListener('change',closeMenu);
  const sections=all('main>section[id]'),links=all('.desktop-nav a,.mobile-nav a');
  let frame=0;
  function update(){
    frame=0;
    let id='about';
    for(const section of sections)if(section.getBoundingClientRect().top<innerHeight*.36)id=section.id;
    if(id==='top')id='about';
    if(id==='memory')id='capabilities';
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)id='contact';
    for(const a of links)if(a.hash==='#'+id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    progress.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))+')';
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(update)};
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);update();
}
function setupDialogs(){
  const image=one('#image-dialog'),caseDialog=one('#case-dialog'),photo=one('#enlarged-image');
  let activeSlug='',lastTrigger=null;
  for(const link of all('article.project .actions a[target="_blank"]')){
    link.addEventListener('click',event=>event.stopPropagation());
  }
  function openCurrent(){
    const slug=location.hash.slice(1);
    const template=slug.startsWith('case-')?document.getElementById(slug):null;
    if(template?.tagName==='TEMPLATE'){
      if(activeSlug!==slug||!caseDialog.open){
        activeSlug=slug;caseDialog.replaceChildren(template.content.cloneNode(true));
        if(!caseDialog.open)caseDialog.showModal();
        caseDialog.scrollTop=0;caseDialog.querySelector('button').focus({preventScroll:true});
      }
    }else if(caseDialog.open){
      caseDialog.close();activeSlug='';lastTrigger?.focus({preventScroll:true});
    }
  }
  function closeCase(){
    if(history.state?.portfolioCase)history.back();
    else{
      history.replaceState(null,'','#work');openCurrent();one('#work').scrollIntoView();
    }
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-image]');
    if(button){
      photo.src=button.dataset.image;photo.alt=button.dataset.description;
      one('#image-caption').textContent=button.dataset.description;image.showModal();
    }
    if(event.target.closest('[data-close-image]'))image.close();
    if(event.target.closest('[data-close-case]'))closeCase();
    const card=event.target.closest('article[data-case]');
    if(card&&!event.target.closest('a,button,input,textarea')&&!window.getSelection()?.toString()&&event.button===0){
      card.querySelector('.case-media>a').click();
      return;
    }
    const a=event.target.closest('a[href^="#case-"]');
    if(a&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&document.getElementById(a.hash.slice(1))?.tagName==='TEMPLATE'){
      event.preventDefault();
      if(caseDialog.open)history.replaceState(history.state,'',a.hash);
      else{lastTrigger=a;history.pushState({portfolioCase:true},'',a.hash)}
      openCurrent();
    }
  });
  caseDialog.addEventListener('cancel',event=>{event.preventDefault();closeCase()});
  image.addEventListener('click',event=>{
    if(event.target!==image)return;
    const r=image.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)image.close();
  });
  window.addEventListener('popstate',openCurrent);window.addEventListener('hashchange',openCurrent);openCurrent();
}
function setupSound(){
  let context,enabled=false;
  const buttons=all('.site-header [data-sound]');
  function note(freq=320){
    if(!enabled||!context||context.state!=='running')return;
    const o=context.createOscillator(),gain=context.createGain(),start=context.currentTime;
    o.type='sine';o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(freq*1.48,start+.08);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.033,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.12);
    o.connect(gain).connect(context.destination);o.start(start);o.stop(start+.14);
  }
  function reflect(){
    for(const b of buttons){
      b.setAttribute('aria-pressed',String(enabled));b.setAttribute('aria-label','Turn sound '+(enabled?'off':'on'));
      const label=b.querySelector('[data-sound-label]');
      if(label)label.textContent=(b.classList.contains('sound')?'Sound ':'')+(enabled?'on':'off');
    }
  }
  for(const button of buttons)button.addEventListener('click',async()=>{
    if(enabled){enabled=false;reflect();return}
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{context??=new Audio();await context.resume();enabled=true;reflect();note(390)}catch{enabled=false;reflect()}
  });
  document.addEventListener('click',e=>{if(e.target.closest('button,a')&&!e.target.closest('[data-sound],.experience'))note(250)});
  return ()=>enabled;
}
function setupHeroControls(sound){
  const trigger=one('#motion-trigger'),options=one('#motion-options'),avatar=one('#hero-avatar');
  const select=all('#motion-options [data-mode]');
  function close(){options.hidden=true;trigger.setAttribute('aria-expanded','false')}
  trigger.addEventListener('click',()=>{options.hidden=!options.hidden;trigger.setAttribute('aria-expanded',String(!options.hidden))});
  for(const btn of select)btn.addEventListener('click',()=>{
    for(const other of select)other.setAttribute('aria-pressed',String(btn===other));
    customElements.whenDefined('mahendra-avatar').then(()=>avatar.setMode(btn.dataset.mode));
  });
  document.addEventListener('click',e=>{if(!e.target.closest('.tools-inner'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!options.hidden){close();trigger.focus()}});
  for(const [attr,open] of [['data-film',openFilm],['data-explore',openExplore]]){
    one('['+attr+']').addEventListener('click',()=>{close();open({sound:sound()})});
  }
}
function setupContact(){
  const clock=one('[data-clock]');
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function tick(){const d=new Date();clock.dateTime=d.toISOString();clock.textContent=formatter.format(d)}
  tick();setInterval(tick,1000);
  const copy=one('.copy-email'),status=one('.copy-status'),label=copy.querySelector('span');
  let reset;
  copy.addEventListener('click',async()=>{
    let copied=false;
    try{await navigator.clipboard.writeText(copy.dataset.email);copied=true}
    catch{
      const t=document.createElement('textarea');
      t.value=copy.dataset.email;t.style.cssText='position:fixed;top:0;left:0;opacity:0';
      document.body.append(t);t.select();try{copied=document.execCommand('copy')}catch{}t.remove();copy.focus();
    }
    if(copied){label.textContent='Copied ✓';status.textContent='Email address copied.'}
    else{
      const sel=window.getSelection(),range=document.createRange();
      range.selectNodeContents(one('.email-link').firstChild);sel.removeAllRanges();sel.addRange(range);status.textContent='Email selected. Use your device’s copy command.';
    }
    clearTimeout(reset);reset=setTimeout(()=>{label.textContent='Copy Email';status.textContent=''},2800);
  });
}
function setupCursor(){
  const eligible=matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)');
  const flyer=document.createElement('div');
  flyer.className='pointer-butterfly';flyer.setAttribute('aria-hidden','true');flyer.innerHTML=pointerButterfly();
  document.body.append(flyer);
  let x=0,y=0,tx=0,ty=0,frame=0,last=0,timeout=0,visible=false;
  function hide(){visible=false;flyer.classList.remove('flying');cancelAnimationFrame(frame);frame=0;clearTimeout(timeout)}
  function draw(now){
    frame=0;if(!visible)return;
    const k=1-Math.exp(-Math.min(60,now-last)/80);last=now;
    const dx=tx-x,dy=ty-y;x+=dx*k;y+=dy*k;
    const tilt=Math.min(38,Math.max(-38,dx*.65));
    flyer.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) rotate('+tilt+'deg)';
    if(Math.abs(dx)+Math.abs(dy)>.3)frame=requestAnimationFrame(draw);
  }
  document.addEventListener('pointermove',e=>{
    if(!eligible.matches||e.pointerType!=='mouse'||e.buttons||document.querySelector('dialog[open]')){hide();return}
    tx=Math.max(1,Math.min(innerWidth-33,e.clientX+14));ty=Math.max(0,Math.min(innerHeight-28,e.clientY-31));
    if(!visible){x=tx;y=ty;last=performance.now()-16;visible=true;flyer.classList.add('flying')}
    clearTimeout(timeout);timeout=setTimeout(hide,460);
    if(!frame)frame=requestAnimationFrame(draw);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',hide);document.addEventListener('pointerdown',hide);
  document.addEventListener('keydown',hide);document.addEventListener('visibilitychange',hide);
  eligible.addEventListener('change',hide);window.addEventListener('blur',hide);
}
setupNavigation();
setupDialogs();
setupHeroControls(setupSound());
setupContact();
setupMemory();
setupCursor();
setupMotion(motion);


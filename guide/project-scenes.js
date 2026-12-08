/*
 * Each detail window samples a normalized rectangle of the original screenshot.
 * The original <img> remains the accessible front face of the exhibit. Crops and
 * object geometry are decorative, and all existing links keep their own targets.
 */
const PROJECTS = {
  'airlock': {
    file:'airlock.webp', size:[2048,1143], crop:[.638,.351,.336,.349],
    light:'#47ebf7', tint:'#4b7ce7', feature:'radar'
  },
  'verified-ai-roles': {
    file:'verified-ai-roles.webp', size:[1140,570], crop:[.675,.738,.295,.128],
    light:'#62e8f4', tint:'#7473ed', feature:'directory'
  },
  'focusflow': {
    file:'focusflow.webp', size:[1280,720], crop:[.686,.400,.190,.338],
    light:'#40e4f2', tint:'#7a78ec', feature:'timer'
  },
  'gemini-journal': {
    file:'gemini-journal-25.svg', size:[848,540], crop:[.222,.825,.584,.121],
    light:'#95afff', tint:'#9272ef', feature:'journal'
  },
  'adoption-analysis': {
    file:'adoption-analysis.webp', size:[783,342], crop:[.692,.200,.298,.318],
    light:'#4be6e4', tint:'#758af1', feature:'research'
  },
  'multi-hop-practice': {
    file:'multi-hop-practice.webp', size:[2048,1143], crop:[.725,.285,.231,.444],
    light:'#8da9ff', tint:'#6366f1', feature:'reasoning'
  }
};
const moreWork = [
  {match:'mahendra-pal-analyst-portfolio.replit.app', key:'analyst', description:'Python · QA · BigQuery'},
  {match:'docs.google.com/presentation/', key:'deck', description:'Lesson notes · Google Slides'}
];

function part(className, tag='span') {
  const element=document.createElement(tag);
  element.className=className;
  return element;
}
function art(parent, name) {
  const el=part(name);
  el.setAttribute('aria-hidden','true');
  parent.appendChild(el);
  return el;
}
function slab(parent, className) {
  const shape=part('exhibit-slab '+className);
  for(const side of ['right','left','top','bottom'])shape.append(part('slab-edge edge-'+side));
  parent.appendChild(shape);
  return shape;
}
function prepareStage(stage,key) {
  stage.classList.add('project-exhibit');
  stage.dataset.exhibit=key;
  const floor=art(stage,'exhibit-floor');
  floor.append(part('floor-grid'),part('floor-ring'),part('floor-light'));
  const float=part('exhibit-float'), rig=part('exhibit-rig');
  float.appendChild(rig);stage.appendChild(float);
  return rig;
}
function caseOrPractice(stage,key,img) {
  if(stage.dataset.exhibit)return;
  const spec=PROJECTS[key];
  if(!spec)return;
  const rig=prepareStage(stage,key);
  stage.style.setProperty('--ex-light',spec.light);
  stage.style.setProperty('--ex-tint',spec.tint);
  stage.style.setProperty('--face-aspect',spec.size[0]+'/'+spec.size[1]);
  stage.classList.add('ex-'+spec.feature);
  const sculpture=art(rig,'exhibit-sculpture');
  for(let n=0;n<3;n++)sculpture.append(part('sculpture-piece'));
  const body=slab(rig,'exhibit-main');
  const front=part('exhibit-image-face');
  img.classList.add('exhibit-photo');
  img.width=spec.size[0];img.height=spec.size[1];
  front.appendChild(img);body.appendChild(front);
  const detail=slab(rig,'exhibit-detail');
  detail.setAttribute('aria-hidden','true');
  const viewport=part('exhibit-crop');
  const [x,y,width,height]=spec.crop;
  // Match the cropped source's aspect exactly so type and data keep their shape.
  detail.style.setProperty('--detail-aspect',(spec.size[0]*width)+'/'+(spec.size[1]*height));
  viewport.style.backgroundImage='url("'+new URL('../assets/'+spec.file,import.meta.url).href+'")';
  viewport.style.backgroundSize=(100/width)+'% '+(100/height)+'%';
  viewport.style.backgroundPosition=(100*x/(1-width))+'% '+(100*y/(1-height))+'%';
  detail.appendChild(viewport);
  if(spec.feature==='timer')detail.append(part('timer-orbit'));
}
function addAnalystSculpture(rig){
  const platform=slab(rig,'analyst-floor');
  art(platform,'analyst-grid');
  const chart=art(rig,'analyst-chart');
  const heights=[28,43,39,64,55,77,94];
  for(const height of heights){
    const column=part('analyst-column');
    column.style.setProperty('--height',height+'%');
    column.append(part('bar-right'),part('bar-top'));
    chart.appendChild(column);
  }
  for(let i=0;i<2;i++){
    const plane=slab(rig,'analyst-plane plane-'+i);
    art(plane,'analysis-rules');
  }
}
function addDeckSculpture(rig){
  const notes=slab(rig,'deck-notes');
  const lines=art(notes,'deck-note-lines');
  for(let n=0;n<6;n++)lines.append(part('deck-line'));
  for(let i=0;i<3;i++){
    const slide=slab(rig,'deck-slide deck-slide-'+i);
    const layout=art(slide,'slide-layout');
    layout.append(part('slide-head'),part('slide-visual'),part('slide-copy'));
  }
}
function enhanceMoreWork(anchor,entry) {
  if(anchor.dataset.hasExhibit)return;
  anchor.dataset.hasExhibit='true';
  const stage=part('more-work-scene');
  stage.setAttribute('aria-hidden','true');
  const rig=prepareStage(stage,entry.key);
  if(entry.key==='analyst')addAnalystSculpture(rig);else addDeckSculpture(rig);
  const title=part('more-work-title');
  while(anchor.firstChild)title.appendChild(anchor.firstChild);
  const caption=part('more-work-caption');
  const description=part('more-work-description');
  description.textContent=entry.description;
  caption.append(title,description);
  anchor.append(stage,caption);
}
function enhanceDialog(dialog,register) {
  const photo=dialog.querySelector('.case-page-inner > img.case-photo');
  if(!photo)return;
  const filename=photo.getAttribute('src')?.split('/').pop();
  const key=Object.keys(PROJECTS).find(k=>PROJECTS[k].file===filename);
  if(!key)return;
  const stage=part('case-exhibit','figure');
  photo.before(stage);
  caseOrPractice(stage,key,photo);
  const open=part('exhibit-original','button');
  open.type='button';open.dataset.image=photo.getAttribute('src');open.dataset.description=photo.alt;
  open.textContent='View original image';
  stage.appendChild(open);
  register(stage);
}

let initialized=false;
export function setupProjectScenes(){
  if(initialized)return;
  initialized=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const visible=new Set();
  let observer,scrollFrame=0,pointerFrame=0,lastPointer=null;
  const reset=stage=>{
    stage.style.removeProperty('--ex-pitch');stage.style.removeProperty('--ex-yaw');
    stage.style.removeProperty('--ex-shift');stage.classList.remove('exhibit-tracking');
  };
  function trackPointer(event) {
    const stage=event.currentTarget;
    if(reduced.matches||event.pointerType==='touch'||!fine.matches)return;
    lastPointer={stage,x:event.clientX,y:event.clientY};
    if(pointerFrame)return;
    pointerFrame=requestAnimationFrame(()=>{
      pointerFrame=0;
      if(!lastPointer)return;
      const {stage,x,y}=lastPointer;
      const r=stage.getBoundingClientRect();
      if(!r.width||!r.height)return;
      const u=Math.max(-1,Math.min(1,(x-r.left)/r.width*2-1));
      const v=Math.max(-1,Math.min(1,(y-r.top)/r.height*2-1));
      stage.classList.add('exhibit-tracking');
      stage.style.setProperty('--ex-pitch',(-v*7.8).toFixed(2)+'deg');
      stage.style.setProperty('--ex-yaw',(u*10.5).toFixed(2)+'deg');
      stage.style.setProperty('--ex-shift',(u*3.2).toFixed(2)+'px');
    });
  }
  function measureScroll(){
    scrollFrame=0;
    if(reduced.matches)return;
    const viewport=document.documentElement.clientHeight;
    for(const stage of visible){
      if(!stage.isConnected){
        visible.delete(stage);observer?.unobserve(stage);continue;
      }
      const b=stage.getBoundingClientRect();
      const normalized=Math.max(-1,Math.min(1,(viewport*.5-b.top-b.height*.5)/(viewport*.5+b.height*.5)));
      stage.style.setProperty('--ex-scroll',(normalized*4.8).toFixed(2)+'deg');
    }
  }
  function queueScroll(){if(!scrollFrame&&visible.size&&!reduced.matches)scrollFrame=requestAnimationFrame(measureScroll);}
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        target.classList.toggle('exhibit-visible',isIntersecting);
        if(isIntersecting)visible.add(target);
        else{visible.delete(target);reset(target);}
      }
      queueScroll();
    },{rootMargin:'30px 0px'});
  }
  function register(stage){
    if(observer)observer.observe(stage);
    else {visible.add(stage);stage.classList.add('exhibit-visible');}
    stage.addEventListener('pointermove',trackPointer,{passive:true});
    stage.addEventListener('pointerleave',()=>{if(lastPointer?.stage===stage)lastPointer=null;reset(stage);});
  }
  for(const card of document.querySelectorAll('article.project[data-case]')){
    const link=card.querySelector('.case-media > a');
    const photo=link?.querySelector('img');
    if(!photo||!PROJECTS[card.dataset.case])continue;
    link.parentElement.classList.add('has-project-exhibit');
    caseOrPractice(link,card.dataset.case,photo);register(link);
  }
  const practice=document.querySelector('.practice > .image-open'), practicePhoto=practice?.querySelector('img');
  if(practicePhoto){caseOrPractice(practice,'multi-hop-practice',practicePhoto);register(practice);}
  const more=document.querySelector('.more-work');
  if(more){
    for(const anchor of more.querySelectorAll('a[href]')){
      const entry=moreWork.find(e=>anchor.href.includes(e.match));if(!entry)continue;
      enhanceMoreWork(anchor,entry);register(anchor.querySelector('.more-work-scene'));
    }
    more.classList.add('has-work-scenes');
  }
  const dialog=document.getElementById('case-dialog');
  if(dialog){
    let previous=null;
    const refresh=()=>{
      if(previous&&!previous.isConnected){observer?.unobserve(previous);visible.delete(previous);previous=null;}
      enhanceDialog(dialog,stage=>{previous=stage;register(stage);});
    };
    refresh();
    new MutationObserver(refresh).observe(dialog,{childList:true});
    dialog.addEventListener('scroll',queueScroll,{passive:true});
  }
  window.addEventListener('scroll',queueScroll,{passive:true});
  window.addEventListener('resize',queueScroll,{passive:true});
}

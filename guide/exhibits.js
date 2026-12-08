const glyphs={
  rubric:'M5 3h14v18H5z M8 8l1 1 2-2m2 1h3 M8 13l1 1 2-2m2 1h3m-8 4h8',
  path:'M4 6h5v5H4z M15 14h5v5h-5z M9 8h5a3 3 0 0 1 3 3v3',
  shield:'M12 2.5 20 6v6c0 4.5-3.2 7.6-8 10-4.8-2.4-8-5.5-8-10V6z M8 12l2.6 2.6 5-5.4',
  wave:'M2 12h3l2-6 3 13 3-15 3 13 2-5h4',
  frame:'M3 5h18v14H3z M6 5v14m12-14v14M10 9l4 3-4 3z',
  search:'M15.8 15.8l5 5M18 10.8a7.2 7.2 0 1 1-14.4 0 7.2 7.2 0 0 1 14.4 0z',
  study:'M2 9l10-5 10 5-10 5z M6 12v5c4 3 8 3 12 0v-5m3-2v6',
  seal:'M16 14.5l2 6-6-2-5 2 1-6m10-5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0z M9 9l2 2 3-3'
};
function makeMark(type){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('exhibit-mark');
  path.setAttribute('d',glyphs[type]);svg.append(path);return svg;
}
export function setupExhibits(){
  const reduce=matchMedia('(prefers-reduced-motion:reduce)'), fine=matchMedia('(hover:hover) and (pointer:fine)');
  const cards=[...document.querySelectorAll('.job:not(.column-head),.education article,.cert-card,.cert-link')];
  const types=['rubric','path','shield','wave','frame','search'];
  const visible=new Set();let frame=0,hovered=null,mouseX=0,mouseY=0;
  const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}queue()});
  function draw(){
    frame=0;const h=innerHeight;
    for(const c of visible){
      const b=c.getBoundingClientRect();let rx=0,ry=0,lx=20,ly=10;
      if(!reduce.matches){
        rx=Math.max(-1,Math.min(1,(b.top+b.height/2-h*.5)/h))*2.8;
        if(hovered===c){lx=Math.min(100,Math.max(0,(mouseX-b.left)/b.width*100));ly=Math.min(100,Math.max(0,(mouseY-b.top)/b.height*100));rx+=(.5-ly/100)*5;ry=(lx/100-.5)*6.5}
      }
      c.style.setProperty('--ex-x',rx.toFixed(2)+'deg');c.style.setProperty('--ex-y',ry.toFixed(2)+'deg');c.style.setProperty('--ex-light',lx+'% '+ly+'%');
    }
  }
  function queue(){if(!frame)frame=requestAnimationFrame(draw)}
  for(const [i,c] of cards.entries()){
    c.classList.add('exhibit-card');
    const type=c.classList.contains('job')?types[Math.min(i>3?i-1:i,types.length-1)]:c.closest('.education')?'study':'seal';
    if(c.matches('.job'))c.querySelector('.date').prepend(makeMark(type));
    else if(c.matches('.education article'))c.prepend(makeMark(type));
    else if(c.matches('.cert-link'))c.firstElementChild?.prepend(makeMark(type));
    observer.observe(c);
    c.addEventListener('pointermove',e=>{if(!fine.matches||reduce.matches)return;hovered=c;mouseX=e.clientX;mouseY=e.clientY;queue()},{passive:true});
    c.addEventListener('pointerleave',()=>{if(c===hovered)hovered=null;queue()});
  }
  window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue);reduce.addEventListener('change',queue);
  // The same cool light responds to the pointer in the gallery and to the guide on tap.
  const lamp=document.createElement('div');lamp.className='museum-lamp';lamp.setAttribute('aria-hidden','true');document.body.prepend(lamp);
  let lampFrame=0,px=innerWidth*.67,py=innerHeight*.36;
  window.addEventListener('pointermove',e=>{
    if(!fine.matches||reduce.matches||e.pointerType==='touch')return;
    px=e.clientX;py=e.clientY;
    if(!lampFrame)lampFrame=requestAnimationFrame(()=>{lampFrame=0;lamp.style.transform='translate3d('+px+'px,'+py+'px,0)';lamp.classList.add('visible')});
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>lamp.classList.remove('visible'));
  document.addEventListener('muse-spark',e=>{
    if(reduce.matches)return;
    const burst=document.createElement('div');burst.className='muse-spark';burst.style.left=e.detail.x+'px';burst.style.top=e.detail.y+'px';
    burst.setAttribute('aria-hidden','true');document.body.append(burst);
    for(let i=0;i<28;i++){const dot=document.createElement('i'),angle=i*2.4,r=30+(i%8)*8;dot.style.setProperty('--dx',Math.cos(angle)*r+'px');dot.style.setProperty('--dy',Math.sin(angle)*r+'px');burst.append(dot)}
    setTimeout(()=>burst.remove(),580);
  });
  const foot=document.getElementById('footer-avatar');
  let raf=0,amount=0,visibleFoot=false,interacting=false,latest=0,time=0;
  function settle(now){
    raf=0;if(!foot.setAssembly)return;
    const dt=Math.min(80,Math.max(8,now-(time||now-16)));time=now;
    const target=reduce.matches||interacting?1:latest;
    amount=reduce.matches?1:amount+(target-amount)*(1-Math.exp(-dt/125));
    if(Math.abs(amount-target)<.0015)amount=target;
    foot.setAssembly(amount);
    if(amount!==target)raf=requestAnimationFrame(settle);
  }
  function assembly(){
    const box=foot.getBoundingClientRect();
    const p=Math.max(0,Math.min(1,(innerHeight-box.top-14)/Math.max(48,Math.min(box.height*.74,innerHeight*.4))));
    latest=p*p*(3-2*p);
    if(!raf){time=performance.now();raf=requestAnimationFrame(settle)}
  }
  new IntersectionObserver(([e])=>{visibleFoot=e.isIntersecting;assembly()},{rootMargin:'60px'}).observe(foot);
  window.addEventListener('scroll',()=>{if(visibleFoot)assembly()},{passive:true});window.addEventListener('resize',assembly);reduce.addEventListener('change',assembly);
  for(const event of ['pointerenter','focus'])foot.addEventListener(event,()=>{interacting=true;assembly()});
  for(const event of ['pointerleave','blur'])foot.addEventListener(event,()=>{interacting=false;assembly()});
  foot.addEventListener('muse-assemble',()=>{amount=reduce.matches?1:0;foot.setAssembly?.(amount);interacting=true;assembly()});
  customElements.whenDefined('mahendra-avatar').then(assembly);
}

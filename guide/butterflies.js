const colors=[['#8bf9ff','#207faa'],['#eac2ff','#8250db'],['#ffd0b8','#df547d'],['#9dfcca','#188a90']];
const wing='M25 22C18 7 8 2 4 6C-1 12 5 23 17 25C7 24 6 29 11 34C17 39 23 30 25 22Z';
function butterfly(index){
  const [light,dark]=colors[index%colors.length],id='bf-wing-'+index;
  const detail='<path d="'+wing+'" fill="url(#'+id+')" stroke="'+light+'" stroke-width="1"/><path d="M24 22 8 9m16 13L7 17m16 7-8 8" stroke="white" stroke-opacity=".48" fill="none"/><circle cx="10" cy="14" r="1.6" fill="#fff" fill-opacity=".75"/>';
  return '<svg viewBox="0 0 50 42" aria-hidden="true"><defs><linearGradient id="'+id+'" x2=".8" y2="1"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs><g class="bf-left">'+detail+'</g><g class="bf-right"><g transform="translate(50 0) scale(-1 1)">'+detail+'</g></g><path d="M25 15v16m0-15c-1-4-3-6-5-7m5 7c1-4 3-6 5-7" stroke="#343350" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>';
}
export function pointerButterfly(){
  return butterfly(14).replace('#ffd0b8','#9dfcff').replace('#df547d','#ce43ac').replace('<stop offset="1"', '<stop offset=".46" stop-color="#865aff"/><stop offset=".73" stop-color="#ff9366"/><stop offset="1"');
}
export function setupButterflies(){
  const hero=document.querySelector('.hero'),stage=hero.querySelector('.hero-visual'),title=stage.querySelector('h1');
  if(!Element.prototype.animate||!window.IntersectionObserver)return;
  const motion=matchMedia('(prefers-reduced-motion:reduce)'),sky=document.createElement('div');
  sky.className='bf-sky';sky.setAttribute('aria-hidden','true');stage.append(sky);
  const glyphs=[],flyers=[];let run=[],state='',ratio=0;
  for(const line of title.querySelectorAll(':scope > span')){
    const text=line.textContent;line.textContent='';line.setAttribute('aria-hidden','true');
    for(const char of text){const glyph=document.createElement('span'),flash=document.createElement('i');glyph.className='bf-char';glyph.textContent=char;flash.className='bf-flash';glyph.append(flash);line.append(glyph);glyphs.push(glyph)}
  }
  for(let i=0;i<glyphs.length;i++){
    const f=document.createElement('div');f.className='bf-flyer';f.innerHTML='<span class="bf-body">'+butterfly(i)+'</span>';
    f.style.setProperty('--bf-size','clamp(17px,'+(2.1+i%3*.24)+'vw,40px)');f.style.setProperty('--bf-glow',colors[i%4][1]+'88');sky.append(f);flyers.push(f);
  }
  function paint(enter,instant=false){
    run.forEach(animation=>animation.cancel());run=[];
    const box=stage.getBoundingClientRect();
    for(const [i,g] of glyphs.entries()){
      const r=g.getBoundingClientRect(),f=flyers[i],x=r.left-box.left+r.width*.57,y=r.top-box.top+r.height*.07;
      const tx=i%2?-50:box.width+50,ty=box.height*(.1+((i*43)%84)/100),rotation=i%2?-20:19;
      const pose=(xx,yy,tilt,scale)=>'translate3d('+xx+'px,'+yy+'px,0) rotate('+tilt+'deg) scale('+scale+')';
      const at=pose(x,y,rotation,.73),edge=pose(tx,ty,-rotation,1.05);
      g.style.opacity=enter?'1':'0';f.style.opacity='0';
      f.classList.remove('bf-moving','bf-perched');
      if(instant)continue;
      const perches=i===0||i===3||i===9,delay=enter?i*64:((glyphs.length-i)%4)*24;
      const mid=pose(x*.57+tx*.43,y*.44+ty*.56-33-(i%3)*11,rotation*1.6,.97);
      const frames=enter?[{transform:edge,opacity:0},{offset:.15,opacity:.93},{offset:.57,transform:mid,opacity:1},{transform:at,opacity:perches?.94:0}]:[{transform:at,opacity:.92},{offset:.48,transform:mid,opacity:.8},{transform:edge,opacity:0}];
      f.style.transform=enter?at:edge;f.style.opacity=enter&&perches?'.94':'0';f.classList.add('bf-moving');
      const flight=f.animate(frames,{delay,duration:enter?670:440,fill:'backwards',easing:'cubic-bezier(.22,.6,.24,1)'});
      flight.onfinish=()=>{f.classList.remove('bf-moving');if(enter&&perches)f.classList.add('bf-perched')};run.push(flight);
      run.push(g.animate(enter?[{opacity:.04,filter:'blur(3px)'},{opacity:1,filter:'blur(0)'}]:[{opacity:1},{opacity:0}],{delay:enter?delay+375:delay,duration:enter?230:200,fill:'backwards'}));
      if(enter)run.push(g.lastElementChild.animate([{opacity:0,transform:'scale(.4)'},{opacity:.98,transform:'scale(1)'},{opacity:0,transform:'scale(.3)'}],{delay:delay+410,duration:320}));
    }
  }
  function update(force=false){
    const quiet=motion.matches||document.hidden,next=quiet?'still':ratio>.32?'in':'out';
    sky.classList.toggle('bf-paused',quiet||ratio===0);
    if(next===state&&!force)return;
    const prev=state;state=next;
    paint(next!=='out',quiet||force||(!prev&&next==='out'));
  }
  const initial=hero.getBoundingClientRect();
  ratio=Math.max(0,Math.min(innerHeight,initial.bottom)-Math.max(0,initial.top))/Math.min(initial.height,innerHeight);update();
  new IntersectionObserver(([e])=>{ratio=e.intersectionRatio;update()},{threshold:[0,.18,.33,.5,.8]}).observe(hero);
  motion.addEventListener('change',()=>update());document.addEventListener('visibilitychange',()=>update());
  let width=stage.clientWidth;new ResizeObserver(()=>{if(stage.clientWidth!==width){width=stage.clientWidth;update(true)}}).observe(stage);
}

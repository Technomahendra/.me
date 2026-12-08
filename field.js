const TAU=Math.PI*2;
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const smooth=t=>t*t*(3-2*t);
const palette=['#00e5ff','#70e9ff','#f8fafc','#a5a5ff'];
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function surface(canvas, maxDpr=1.5){
  const ctx=canvas.getContext('2d');
  const view={ctx,w:1,h:1};
  const resize=()=>{
    const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,maxDpr);
    view.w=Math.max(1,r.width);view.h=Math.max(1,r.height);
    canvas.width=Math.round(view.w*dpr);canvas.height=Math.round(view.h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  resize();
  new ResizeObserver(resize).observe(canvas);
  return view;
}
function frameLoop(paint, fps=30){
  let frame=0,last=-Infinity;
  function tick(time){
    if(time-last>=1000/fps){paint(time);last=time}
    frame=requestAnimationFrame(tick);
  }
  function resume(){cancelAnimationFrame(frame);if(!document.hidden)frame=requestAnimationFrame(tick)}
  document.addEventListener('visibilitychange',resume);resume();
}
function stars(canvas,motion){
  const {ctx}=canvas;
  const rand=random(1153);
  // Rotate a cloud around its vertical axis and project the nearer stars larger.
  const cloud=Array.from({length:285},()=>({x:(rand()-.5)*3.9,y:(rand()-.5)*2.7,z:(rand()-.5)*3.3,r:.45+rand()*.8,light:.24+rand()*.55,phase:rand()*TAU}));
  return time=>{
    const {w,h}=canvas,t=motion.matches?0:time/1000, angle=t*.030, cs=Math.cos(angle),sn=Math.sin(angle);
    ctx.clearRect(0,0,w,h);
    const radius=Math.max(w*.56,h*.61),rise=motion.matches?0:Math.sin(scrollY*.00034)*.12;
    for(const [i,star] of cloud.entries()){
      const depth=star.z*cs-star.x*sn, perspective=2.9/(4.2-depth);
      const x=w*.51+(star.x*cs+star.z*sn)*radius*perspective,y=h*.48+(star.y+rise)*radius*perspective;
      if(x<0||x>w||y<0||y>h)continue;
      const size=star.r*perspective;
      ctx.globalAlpha=star.light*(.65+.16*Math.cos(t*.42+star.phase))*(.5+.5*perspective);ctx.fillStyle=palette[i%4];
      ctx.beginPath();ctx.arc(x,y,size,0,TAU);ctx.fill();
      if(i%39===0&&perspective>.72){ctx.globalAlpha*=.35;ctx.fillRect(x-2.3,y-.4,4.6,.8);ctx.fillRect(x-.4,y-2.3,.8,4.6)}
    }
    ctx.globalAlpha=1;
  };
}
function textDots(text,max=620){
  const mask=document.createElement('canvas');mask.width=540;mask.height=230;
  const ctx=mask.getContext('2d',{willReadFrequently:true});
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
  let lines=[],line='',size=79;
  if(text.length>21)size=53;
  ctx.font='590 '+size+'px Inter, sans-serif';
  for(const word of text.split(' ')){
    const test=line?line+' '+word:word;
    if(line&&ctx.measureText(test).width>500){lines.push(line);line=word}else line=test;
  }
  lines.push(line);
  while(Math.max(...lines.map(l=>ctx.measureText(l).width))>515 && size>22){
    size-=2;ctx.font='590 '+size+'px Inter, sans-serif';
  }
  for(const [i,l] of lines.entries())ctx.fillText(l,270,115+(i-(lines.length-1)/2)*size*1.03);
  const data=ctx.getImageData(0,0,540,230).data,all=[];
  for(let y=3;y<230;y+=3)for(let x=3;x<540;x+=3)if(data[(y*540+x)*4+3]>100)all.push([x/540,y/230]);
  const rand=random(42+text.length);
  for(let i=all.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[all[i],all[j]]=[all[j],all[i]]}
  return all.slice(0,max);
}
function readReveal(motion){
  const h=document.querySelector('#reveal-text');
  const content=h.textContent,words=content.split(/\s+/);
  h.setAttribute('aria-label',content);h.textContent='';
  const spans=words.map((word,i)=>{
    const s=document.createElement('span');s.textContent=word;s.setAttribute('aria-hidden','true');
    if(i)h.append(' ');h.append(s);return s;
  });
  return ()=>{
    const b=h.getBoundingClientRect();
    const p=motion.matches?1:clamp((innerHeight*.87-b.top)/(b.height+innerHeight*.22));
    for(const [i,s] of spans.entries())s.style.opacity=String(.82+.18*clamp((p*1.2-i/spans.length)*7));
  };
}
function setupProjects(motion){
  const cards=[...document.querySelectorAll('article.project')].map(el=>{
    const canvas=el.querySelector('.card-particles');
    return {el,view:surface(canvas),dots:textDots(el.querySelector('h3').textContent),controls:el.querySelector('.case-copy .actions'),hover:0,painted:false,rect:null};
  });
  let last=null,transition=null,controlRects=[];
  for(const card of cards){
    const media=card.el.querySelector('.case-media');
    media.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')card.hover=performance.now()});
    media.addEventListener('pointerleave',()=>{card.hover=0});
  }
  const rand=random(3008);
  const noise=Array.from({length:700},()=>[rand()*2-1,rand()*2-1,rand()*TAU,.6+rand()*1.05]);
  function refresh(){
    const line=innerHeight*.52;
    let nearest=null,best=Infinity;
    controlRects=[];
    for(const card of cards){
      card.rect=card.el.querySelector('.case-media').getBoundingClientRect();
      const b=card.el.getBoundingClientRect();
      if(card.controls&&b.bottom>0&&b.top<innerHeight)controlRects.push(card.controls.getBoundingClientRect());
      const d=Math.abs(b.top+b.height*.5-line);
      if(b.bottom>innerHeight*.12&&b.top<innerHeight*.88&&d<best){nearest=card;best=d}
    }
    if(nearest&&nearest!==last){
      if(!motion.matches)transition={from:last,to:nearest,start:performance.now()};
      last=nearest;
    } else if(!nearest){last=null;transition=null}
  }
  return {refresh,paint(now,ctx,w,h){
    for(const card of cards){
      const {ctx:local,w:cw,h:ch}=card.view;
      if(!card.hover||!card.rect||card.rect.bottom<0||card.rect.top>h||motion.matches){
        if(card.painted){local.clearRect(0,0,cw,ch);card.painted=false}
        continue;
      }
      if(now-card.hover>840){if(card.painted)local.clearRect(0,0,cw,ch);card.painted=false;card.hover=0;continue}
      card.painted=true;local.clearRect(0,0,cw,ch);
      const t=clamp((now-card.hover)/310),unsettled=(1-smooth(t)),fade=clamp((840-(now-card.hover))/330);
      local.fillStyle='rgba(3,9,22,'+(.22*t*fade)+')';local.fillRect(0,0,cw,ch);
      for(const [i,pt] of card.dots.entries()){
        const n=noise[i];local.fillStyle=palette[i%4];local.globalAlpha=(.67+.25*t)*fade;
        local.fillRect((pt[0]+unsettled*n[0]*.35)*cw,(pt[1]+unsettled*n[1]*.45)*ch,n[3]+.45,n[3]+.45);
      }
      local.globalAlpha=1;
    }
    if(!transition||motion.matches)return;
    const {from,to,start}=transition,t=clamp((now-start)/620);
    if(t===1){transition=null;return}
    const a=from?.rect,b=to.rect;
    if(!b||!b.width||!to.dots.length)return;
    const count=Math.min(to.dots.length,390),p=smooth(t),bulge=Math.sin(Math.PI*t);
    const startY=a?clamp(a.top+a.height*.5,-32,h+32):clamp(b.top+b.height*.5-h*.23,0,h);
    // Particles may cross the gutter, but the actions remain visibly clear.
    ctx.save();
    if(controlRects.length){
      ctx.beginPath();ctx.rect(0,0,w,h);
      for(const r of controlRects)ctx.rect(r.left-3,r.top-3,r.width+6,r.height+6);
      ctx.clip('evenodd');
    }
    for(let i=0;i<count;i++){
      const d=to.dots[i],src=from?.dots[i%from.dots.length]||d,n=noise[i];
      const tx=b.left+d[0]*b.width,ty=b.top+d[1]*b.height;
      const sx=a?a.left+src[0]*a.width:b.left+src[0]*b.width+n[0]*w*.19;
      const sy=startY+(src[1]-.5)*(a?.height||b.height);
      ctx.fillStyle=palette[i%4];ctx.globalAlpha=Math.min(1,t*9+.02,(1-t)*3.6)*.82;
      ctx.fillRect(sx+(tx-sx)*p+bulge*n[0]*w*.075,sy+(ty-sy)*p+bulge*n[1]*h*.10,n[3]+.2,n[3]+.2);
    }
    ctx.restore();
  }};
}
function setupCapability(motion){
  const canvas=document.querySelector('#cap-canvas'),view=surface(canvas),items=[...document.querySelectorAll('.cap-item')];
  let visible=false,active=0;
  new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(canvas);
  function refresh(){
    let best=Infinity,selected=0;
    for(const [i,item] of items.entries()){
      const b=item.getBoundingClientRect(),dist=Math.abs(b.top+Math.min(b.height*.4,160)-innerHeight*.46);
      if(dist<best){best=dist;selected=i}
    }
    if(active!==selected){active=selected;document.querySelector('.cap-counter').firstChild.textContent='0'+(active+1)+' '}
  }
  const rnd=random(163),dust=Array.from({length:190},()=>[rnd()*TAU,Math.sqrt(rnd()),rnd()]);
  const nodes=[[-.58,.06],[-.28,-.46],[-.13,.32],[.13,-.06],[.47,-.36],[.53,.32],[.09,.6]];
  return {refresh,paint(now){
    if(!visible)return;
    const {ctx,w,h}=view,t=motion.matches?0:now/1000,r=Math.min(w,h)*.43;
    ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
    const halo=ctx.createRadialGradient(0,0,r*.04,0,0,r);
    halo.addColorStop(0,'#6366f125');halo.addColorStop(1,'#00e5ff03');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
    ctx.strokeStyle='#819ac34f';ctx.lineWidth=1;ctx.stroke();
    ctx.strokeStyle='#00e5ffa6';ctx.beginPath();ctx.arc(0,0,r,-1.4+t*.1,.65+t*.1);ctx.stroke();
    for(const [a,s,alpha] of dust){ctx.fillStyle='rgba(160,221,255,'+(.07+alpha*.29)+')';ctx.fillRect(Math.cos(a+t*.025)*s*r,Math.sin(a+t*.025)*s*r,1.2,1.2)}
    const a=t*.27;ctx.fillStyle='#00e5ff';ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,2.6,0,TAU);ctx.fill();
    ctx.save();ctx.scale(r,r);ctx.lineWidth=.011;ctx.lineCap='round';ctx.strokeStyle='#68edff';
    if(active===0){
      for(let i=-6;i<=6;i++){
        const amp=(.08+.46*(1-Math.abs(i)/7))*(.48+.5*Math.abs(Math.sin(t*2+i*.63)));
        ctx.beginPath();ctx.moveTo(i*.084,-amp);ctx.lineTo(i*.084,amp);ctx.stroke();
      }
    }else if(active===1){
      for(const rad of [.22,.43,.65]){ctx.beginPath();ctx.strokeStyle='#00e5ff56';ctx.arc(0,0,rad,0,TAU);ctx.stroke()}
      ctx.rotate(t*.65);const sector=ctx.createRadialGradient(0,0,0,0,0,.69);sector.addColorStop(0,'#00e5ff06');sector.addColorStop(1,'#00e5ff44');
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,.67,-.65,0);ctx.closePath();ctx.fillStyle=sector;ctx.fill();
      ctx.strokeStyle='#57f4ff';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.67,0);ctx.stroke();
    }else{
      const pt=nodes.map(([x,y],i)=>[x+Math.sin(t*.42+i)*.045,y+Math.cos(t*.36+i)*.045]);
      for(const [a,b] of [[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[2,6],[5,6],[4,5]]){ctx.strokeStyle='#8fa6ff8a';ctx.beginPath();ctx.moveTo(...pt[a]);ctx.lineTo(...pt[b]);ctx.stroke()}
      for(const [i,n] of pt.entries()){ctx.beginPath();ctx.arc(...n,i===3?.052:.032,0,TAU);ctx.fillStyle=i%2?'#9396ff':'#00e5ff';ctx.fill()}
    }
    ctx.restore();ctx.restore();
  }};
}
function setupHero(motion){
  const hero=document.querySelector('.hero'),avatar=document.querySelector('#hero-avatar'),name=document.querySelector('#hero-name');
  let progress=0,burstStart=null,anchors=[],footerBurst=null,lastAmount=-1;
  const rng=random(3381),seeds=Array.from({length:1500},()=>[rng(),rng(),rng(),rng()]);
  let fallbackPoints=[];
  const poster=new Image();
  poster.onload=()=>{
    const small=document.createElement('canvas');small.width=92;small.height=221;
    const g=small.getContext('2d',{willReadFrequently:true});g.drawImage(poster,0,0,92,221);
    const data=g.getImageData(0,0,92,221).data,source=[];
    for(let y=0;y<221;y+=2)for(let x=0;x<92;x+=2)if(data[(y*92+x)*4+3]>160)source.push([x/92-.5,y/221]);
    fallbackPoints=source;
  };
  poster.src='assets/avatar/mahendra-fullbody.webp';
  function sample(el){
    const box=el.getBoundingClientRect();
    let pts=el.getParticleAnchors?.(1250)||[];
    if(!pts.length&&fallbackPoints.length){
      const width=Math.min(box.width,box.height*640/1536),height=width*1536/640;
      pts=seeds.slice(0,1250).map(n=>{
        const [x,y]=fallbackPoints[Math.floor(n[0]*fallbackPoints.length)];
        return {x:box.left+box.width*.5+x*width,y:box.top+(box.height-height)*.5+y*height};
      });
    }
    return pts.map(pt=>[pt.x-box.left,pt.y-box.top]);
  }
  function burst(el){
    if(motion.matches||el.dataset.floating||!(el===avatar||el.id==='footer-avatar'))return;
    if(el===avatar){anchors=sample(avatar);burstStart=performance.now()}
    else footerBurst={el,points:sample(el),start:performance.now()};
  }
  document.addEventListener('avatar-activate',e=>burst(e.target));
  hero.querySelector('.hero-visual').addEventListener('click',e=>{if(!e.composedPath().includes(avatar))burst(avatar)});
  function scroll(){
    const r=hero.getBoundingClientRect();
    const next=motion.matches?0:clamp((Math.max(0,-r.top)-8)/(r.height*.68));
    if(next>0&&progress===0&&!avatar.dataset.floating)anchors=sample(avatar);
    progress=next;
  }
  function emit(ctx,w,h,points,el,p,alpha){
    if(!points.length||p<=.001||alpha<=.001)return;
    const rect=el.getBoundingClientRect(),travel=smooth(p);
    for(const [i,pt] of points.entries()){
      const n=seeds[i%seeds.length],x=pt[0]+rect.left,y=pt[1]+rect.top;
      const theta=n[0]*TAU,range=.2+n[1]*.8;
      const size=.7+1.4*n[3];
      ctx.globalAlpha=alpha*(.36+n[2]*.64);ctx.fillStyle=palette[i%4];
      ctx.fillRect(x+Math.cos(theta)*w*.68*range*travel+Math.sin(travel*6+n[2]*TAU)*20*travel,y+Math.sin(theta)*h*.65*range*travel-55*travel,size,size);
    }
    ctx.globalAlpha=1;
  }
  return {scroll,paint(now,ctx,w,h){
    let click=0;
    if(burstStart!==null){
      const t=(now-burstStart)/1680;
      if(t>=1||motion.matches)burstStart=null;
      else click=Math.sin(Math.PI*t)**.78;
    }
    const amount=avatar.dataset.floating?0:Math.max(progress,click);
    if(Math.abs(amount-lastAmount)>.001){
      if(avatar.setDissolve)avatar.setDissolve(amount,.28);else avatar.style.opacity=String(1-amount);
      lastAmount=amount;
    }
    const spread=progress>=click?1-Math.pow(progress,4):1;
    emit(ctx,w,h,anchors,avatar,amount,clamp(amount*5)*spread);
    if(footerBurst){
      const t=(now-footerBurst.start)/1600,p=Math.sin(Math.PI*clamp(t));
      emit(ctx,w,h,footerBurst.points,footerBurst.el,p,p*.9);
      footerBurst.el.setDissolve?.(p,.5);
      if(t>=1){footerBurst.el.setDissolve?.(0);footerBurst=null}
    }
  }};
}
function setupThoughtOrbit(motion){
  const canvas=document.querySelector('#thought-orbit'),view=surface(canvas);
  const dots=[],total=640,golden=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<total;i++){
    const y=1-2*(i+.5)/total,r=Math.sqrt(1-y*y),a=i*golden;
    dots.push([Math.cos(a)*r,y,Math.sin(a)*r]);
  }
  let visible=false;
  new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(canvas);
  return now=>{
    if(!visible)return;
    const {ctx,w,h}=view,t=motion.matches?.3:now*.00015+scrollY*.0002,scale=Math.min(w,h)*.39;
    const c=Math.cos(t),s=Math.sin(t);
    ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w*.5,h*.5);
    for(const [x,y,z] of dots){
      const dz=x*s+z*c;
      ctx.globalAlpha=.09+.27*(dz+1)/2;ctx.fillStyle=dz>.6?'#9ae6ff':'#8496f5';
      ctx.fillRect((x*c-z*s)*scale,y*scale,1.2,1.2);
    }
    ctx.globalAlpha=.49;ctx.rotate(-.37);ctx.lineWidth=.9;ctx.strokeStyle='#66cfed';
    ctx.beginPath();ctx.ellipse(0,0,scale*1.12,scale*.28,t*.12,0,TAU);ctx.stroke();ctx.restore();
  };
}

export function setupMotion(motion){
  const sky=surface(document.querySelector('#sky')),fx=surface(document.querySelector('#scatter'));
  const drawStars=stars(sky,motion),projects=setupProjects(motion),cap=setupCapability(motion),hero=setupHero(motion),reveal=readReveal(motion);
  const drawOrbit=setupThoughtOrbit(motion);
  let dirty=true;
  const flag=()=>{dirty=true};
  for(const event of ['scroll','resize'])window.addEventListener(event,flag,{passive:true});
  motion.addEventListener('change',flag);document.fonts.ready.then(flag);
  new ResizeObserver(flag).observe(document.body);
  frameLoop(time=>{
    if(dirty){hero.scroll();projects.refresh();cap.refresh();reveal();dirty=false}
    const {ctx,w,h}=fx;ctx.clearRect(0,0,w,h);drawStars(time);
    if(!document.querySelector('dialog[open]')){hero.paint(time,ctx,w,h);projects.paint(time,ctx,w,h);cap.paint(time);drawOrbit(time)}
  },30);
}


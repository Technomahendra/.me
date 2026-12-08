const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const lerp=(a,b,t)=>a+(b-a)*t;
function smooth(t) {const k=clamp(t);return k*k*(3-2*k);}
const DURATION=17.4;
function seeded(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function score() {
  let context, gain, nodes=[];
  async function on(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    try{
      if(!context){
        context=new Audio();
        gain=context.createGain();gain.gain.value=0;gain.connect(context.destination);
        for(const [hz,volume,type] of [[82.4069,.42,'sine'],[123.4708,.16,'sine'],[164.8138,.08,'triangle'],[246.94,.035,'sine']]){
          const osc=context.createOscillator(),bus=context.createGain();osc.type=type;osc.frequency.value=hz;
          bus.gain.value=volume;osc.connect(bus);bus.connect(gain);osc.start();nodes.push(osc);
        }
      }
      await context.resume();
      if(context.state!=='running')return false;
      gain.gain.setTargetAtTime(.10,context.currentTime,.24);
      return true;
    }catch{return false;}
  }
  function quiet(){if(context&&gain)gain.gain.setTargetAtTime(0,context.currentTime,.08);}
  function dispose(){quiet();for(const n of nodes)try{n.stop()}catch{}nodes=[];if(context)context.close().catch(()=>{});}
  return {on,quiet,dispose};
}
function fieldHeight(x,z){
  const channel=Math.abs(x-1.9*Math.sin(z*.055));
  const slope=smooth((channel-1)/13);
  return .8*Math.sin(z*.037+x*.17)+slope*(3.9+2.6*Math.sin(x*.30+z*.132)+1.4*Math.sin(x*.67-z*.14)+.70*Math.sin(x*1.21+z*.45))+.28*Math.sin(z*.77+x*.81);
}
function rgb(a,b,t){return 'rgb('+[0,1,2].map(i=>Math.round(lerp(a[i],b[i],clamp(t)))).join(',')+')';}
export function createFilm(surface,options){
  const {dialog,canvas,signal}=surface;
  const ctx=canvas.getContext('2d',{alpha:false});
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pause=dialog.querySelector('[data-pause]'),toggle=dialog.querySelector('[data-sound]'),credit=dialog.querySelector('.exp-film-credit'),progress=dialog.querySelector('.exp-film-position i');
  const sound=score(),studio=new Image();
  const rand=seeded(41871);
  const stars=Array.from({length:970},()=>({x:(rand()-.5)*3.8,y:(rand()-.5)*2.1,z:rand()*1.65+.03,light:rand(),col:rand()}));
  let w=1,h=1,scale=1,time=0,frame=0,last=0,painted=0,soundOn=false,paused=false;
  studio.src=new URL('studio.webp',import.meta.url).href;
  function size(){const r=dialog.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);scale=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);if(ctx)draw(time);}
  const ro=new ResizeObserver(size);ro.observe(dialog);
  async function setAudio(wanted){
    soundOn=wanted;
    if(soundOn&&!paused&&!document.hidden)soundOn=await sound.on();
    else sound.quiet();
    if(signal.aborted){sound.dispose();return;}
    toggle.setAttribute('aria-pressed',String(soundOn));toggle.querySelector('span').textContent=soundOn?'Sound on':'Sound off';
  }
  toggle.addEventListener('click',()=>setAudio(!soundOn),{signal});
  function setPause(value){
    paused=value;
    pause.querySelector('span').textContent=paused?'Play':'Pause';
    pause.querySelector('svg').innerHTML=paused?'<path d="m6 3 10 7-10 7z"/>':'<path d="M7 4v12m6-12v12"/>';
    if(paused)sound.quiet();else if(soundOn)setAudio(true);
    last=performance.now();
  }
  pause.addEventListener('click',()=>setPause(!paused),{signal});
  document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)sound.quiet();else if(soundOn&&!paused)setAudio(true)},{signal});
  if(options.sound===true)setAudio(true);
  function cover(img,t) {
    const iw=img.naturalWidth,ih=img.naturalHeight;
    if(!iw||!ih){ctx.fillStyle='#070d1e';ctx.fillRect(0,0,w,h);return;}
    const travel=reduce?0:clamp(t);
    const z=1+.13*travel+2.1*travel**3.6;
    const base=Math.max(w/iw,h/ih);
    const zoom=base*z, cx=lerp(.49,.405,smooth(travel)),cy=lerp(.5,.414,smooth(travel));
    ctx.drawImage(img,w*.5-iw*cx*zoom,h*.5-ih*cy*zoom,iw*zoom,ih*zoom);
  }
  function space(t) {
    const g=ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#01040a');g.addColorStop(.46,'#081629');g.addColorStop(.76,'#181730');g.addColorStop(1,'#060914');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const vanX=w*(.51+(reduce?0:.08*Math.sin(t*1.17))),vanY=h*(.44+(reduce?0:.035*Math.sin(t*1.9)));
    const glow=ctx.createRadialGradient(vanX,vanY,0,vanX,vanY,Math.max(w,h)*.64);
    glow.addColorStop(0,'#b5eaff4d');glow.addColorStop(.10,'#47789b40');glow.addColorStop(.43,'#2f4e712c');glow.addColorStop(1,'#10293c00');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    const motion=reduce?0:t*.073+t*t*.027;
    for(const s of stars) {
      const z=((s.z-motion)%1.65+1.65)%1.65+.041,px=vanX+s.x*w*.40/z,py=vanY+s.y*h*.55/z;
      if(px<0||px>w||py<0||py>h)continue;
      ctx.globalAlpha=Math.min(1,.22+s.light*.75)/Math.max(1,z);
      ctx.strokeStyle=s.col<.18?'#a3a2ff':s.col<.6?'#bcf2ff':'#f8faff';
      ctx.lineWidth=clamp(1.1/z,.6,2.8);
      const streak=reduce?.002:clamp((.008+t*.004)/z,.003,.25);
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+(px-vanX)*streak,py+(py-vanY)*streak);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  function terrain(t) {
    const pt=reduce?2.5:t,far=99,travel=pt*4.5;
    const cameraX=2.2*Math.sin(travel*.043),cameraH=4.0+Math.sin(pt*.89)*.38;
    const focal=Math.min(w*1.15,h*1.05),hy=h*(.405+Math.sin(pt*.35)*.012);
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#070b23');grad.addColorStop(.23,'#23294d');grad.addColorStop(.42,'#777fa0');grad.addColorStop(.56,'#4d7d90');grad.addColorStop(1,'#101725');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    for(const [i,s] of stars.slice(0,230).entries()){
      const x=((s.x+4+pt*.002)%1)*w,y=(s.z%1)*hy;
      ctx.globalAlpha=.17+s.light*.55;ctx.fillStyle='#dbeeff';ctx.fillRect(x,y,i%7===0?1.55:.8,1);
    }
    ctx.globalAlpha=1;
    const mx=w*(.69+Math.sin(pt*.17)*.025),my=hy*.56,r=Math.min(w,h)*.027;
    const halo=ctx.createRadialGradient(mx,my,0,mx,my,r*6);halo.addColorStop(0,'#d4d9ff80');halo.addColorStop(1,'#aabfff00');ctx.fillStyle=halo;ctx.fillRect(mx-6*r,my-6*r,12*r,12*r);
    ctx.fillStyle='#dde9ed';ctx.beginPath();ctx.arc(mx,my,r,0,Math.PI*2);ctx.fill();
    for(let row=0;row<3;row++){
      ctx.beginPath();ctx.moveTo(-10,h);
      for(let sx=-12;sx<w+15;sx+=8){
        const u=sx/w+.26+row*.62+pt*.003;
        const relief=Math.abs(Math.sin(u*16+row))*.4+Math.abs(Math.sin(u*38))*.12+Math.cos(u*68)*.05;
        ctx.lineTo(sx,hy+(row*.018-.02)*h-relief*h*.12);
      }
      ctx.lineTo(w+10,h);ctx.closePath();ctx.fillStyle=['#636b85','#4b5974','#3f5168'][row];ctx.fill();
    }
    const step=2.65,cols=Math.ceil(Math.max(35,w/focal*72)/step),rows=34;
    const origin=Math.floor(travel/step)*step;
    const project=(x,y,z)=>[w*.5+(x-cameraX)*focal/z,hy-(y-cameraH)*focal/z];
    const grid=[];
    for(let j=0;j<=rows;j++){
      const wz=origin+(j+1.05)*step,z=Math.max(.18,wz-travel),line=[];
      for(let k=-cols;k<=cols;k++){
        const x=k*step,y=fieldHeight(x,wz);
        const [px,py]=project(x,y,z);
        line.push({px,py,y,z,x});
      }
      grid.push(line);
    }
    function facet(a,b,c){
      if((a.px<0&&b.px<0&&c.px<0)||(a.px>w&&b.px>w&&c.px>w)||(a.py>h&&b.py>h&&c.py>h))return;
      const slope=clamp((c.y-a.y)*.13-(b.y-a.y)*.11+.39);
      const near=[8+45*slope,22+83*slope,34+87*slope],fog=clamp(a.z/far);
      ctx.fillStyle=rgb(near,[84,101,125],fog*fog*.95);
      ctx.beginPath();ctx.moveTo(a.px,a.py);ctx.lineTo(b.px,b.py);ctx.lineTo(c.px,c.py);ctx.closePath();ctx.fill();
      ctx.lineWidth=.44;ctx.strokeStyle=ctx.fillStyle;ctx.stroke();
    }
    for(let j=rows-1;j>=0;j--)for(let k=0;k<grid[j].length-1;k++){
      const a=grid[j][k],b=grid[j][k+1],c=grid[j+1][k],d=grid[j+1][k+1];
      facet(c,b,d);facet(c,a,b);
    }
    // Thin threads follow the contour of the valley floor.
    for(let rail=0;rail<2;rail++){
      ctx.beginPath();
      for(let j=1;j<=65;j++){
        const z=2+j*1.2,wz=travel+z,x=1.9*Math.sin(wz*.055)+(rail-.5)*.65;
        const [px,py]=project(x,fieldHeight(x,wz)+.11,z);
        if(j===1)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.strokeStyle=rail?'#a2d7ea71':'#53cce177';ctx.lineWidth=1.05;ctx.stroke();
    }
  }
  function draw(t) {
    ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;
    if(t<5.65){
      cover(studio,smooth(t/5.18));
      if(t>4.55){ctx.save();ctx.globalAlpha=smooth((t-4.55)/1.1);const a=ctx.globalAlpha;space(Math.max(0,t-4.5));ctx.restore();if(a<1){ctx.save();ctx.globalAlpha=1-a;cover(studio,1);ctx.restore();}}
    }else if(t<9.25)space(t-4.5);
    else{
      terrain(t-9.25);
      if(t<10.05){ctx.save();ctx.globalAlpha=1-smooth((t-9.25)/.8);ctx.fillStyle='#acdae3';ctx.fillRect(0,0,w,h);ctx.restore();}
    }
    if(t>8.68&&t<9.25){ctx.fillStyle='rgba(172,218,227,'+smooth((t-8.68)/.57)+')';ctx.fillRect(0,0,w,h);}
    if(t>DURATION-.7){ctx.fillStyle='rgba(6,9,19,'+smooth((t-DURATION+.7)/.7)+')';ctx.fillRect(0,0,w,h);}
    credit.style.opacity=String(smooth((t-13.5)/1.05)*(1-smooth((t-DURATION+.8)/.8)));
    progress.style.transform='scaleX('+clamp(t/DURATION)+')';
  }
  function loop(now){
    frame=requestAnimationFrame(loop);
    if(!last)last=now;
    if(!paused&&!document.hidden)time+=Math.min(.09,(now-last)/1000);
    last=now;
    if(time>=DURATION){surface.close();return;}
    if(now-painted>32&&!document.hidden&&ctx){draw(time);painted=now;}
  }
  size();frame=requestAnimationFrame(loop);
  return ()=>{cancelAnimationFrame(frame);ro.disconnect();sound.dispose();};
}

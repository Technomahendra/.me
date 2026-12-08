const TAU = Math.PI * 2;
const buildings = [
  {label:'Project Lab',id:'work',x:-9,z:11,w:8,h:4.5,d:5,yaw:-.3,light:'#39ddff',photo:'airlock.webp'},
  {label:'Contact',id:'contact',x:0,z:18.3,w:6.1,h:5.2,d:4.7,yaw:0,light:'#9a9eff'},
  {label:'Capabilities',id:'capabilities',x:9,z:11,w:8,h:4.5,d:5,yaw:.3,light:'#51ddf8',photo:'multi-hop-practice.webp'}
];
const mix = (a,b,t)=>a+(b-a)*t;
const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function local(b,x,y,z) {
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
  return [b.x+x*c+z*s,y,b.z-x*s+z*c];
}
function makeGeometry(images) {
  const shapes=[];
  let owner=null,decor=[];
  function face(points,fill,stroke=null,width=1,photo=null){
    const center=points.reduce((sum,p)=>sum.map((s,i)=>s+p[i]/points.length),[0,0,0]);
    const item={points,center,fill,stroke,width,photo,owner};
    shapes.push(item);
    return item;
  }
  for(let z=-26;z<38;z+=2)for(let x=-36;x<36;x+=2){
    const path=Math.abs(x)<2.15||Math.abs(z-5)<2.25;
    const shade=Math.round((path?32:22)+(Math.sin(x*3.3+z*.75)+1)*1.8);
    const fill='rgb('+Math.round(shade*.76)+','+Math.round(shade*1.04)+','+Math.round(shade*1.28)+')';
    face([[x,0,z],[x+2,0,z],[x+2,0,z+2],[x,0,z+2]],fill,'#3f63742f',.6);
  }
  function box(b,x,y,z,w,h,d,colors) {
    const pt=(sx,sy,sz)=>local(b,x+sx*w/2,y+sy*h,z+sz*d/2);
    face([pt(-1,0,-1),pt(1,0,-1),pt(1,1,-1),pt(-1,1,-1)],colors[0]);
    face([pt(-1,0,-1),pt(-1,1,-1),pt(-1,1,1),pt(-1,0,1)],colors[1]);
    face([pt(1,0,-1),pt(1,0,1),pt(1,1,1),pt(1,1,-1)],colors[1]);
    face([pt(-1,0,1),pt(-1,1,1),pt(1,1,1),pt(1,0,1)],colors[1]);
    face([pt(-1,1,-1),pt(1,1,-1),pt(1,1,1),pt(-1,1,1)],colors[2]);
  }
  function frontPanel(b,x,y,w,h,z,fill,stroke=null,photo=null){
    const item=face([local(b,x-w/2,y+h,z),local(b,x+w/2,y+h,z),local(b,x+w/2,y,z),local(b,x-w/2,y,z)],fill,stroke,.9,photo);
    item.overlay=decor.length+1;decor.push(item);
  }
  for(const b of buildings){
    owner=b;decor=[];
    const zFront=-b.d/2;
    box(b,0,.01,-.45,b.w+.9,.12,b.d+1,['#3f5262','#1a303d','#536a76']);
    box(b,0,.13,0,b.w,.24,b.d,['#1e313e','#1c2636','#698091']);
    box(b,0,.37,0,b.w,b.h-.37,b.d,['#163844','#12222e','#526a83']);
    frontPanel(b,0,.40,b.w-.34,b.h-.94,zFront-.025,'#244957');
    for(let k=0;k<11;k++){
      const u=k/10,x=(u-.5)*(b.w-.63);
      frontPanel(b,x,1.1+Math.sin(k*1.87)*.33,.30+Math.abs(Math.sin(k*1.22))*.15,.87+Math.sin(k*.89)*.36,zFront-.033,k%2?'#365966':'#456575');
    }
    const panes=10;
    for(let k=0;k<panes;k++){
      const u=k/(panes-1),px=(u-.5)*(b.w-.6);
      if(k%3===0)frontPanel(b,px,.43,.14,b.h-.98,zFront-.04,'#5994a140');
      frontPanel(b,px,.43,.038,b.h-.98,zFront-.055,'#142735');
    }
    // Interior light troughs, window transoms, and solid framing.
    for(let k=0;k<3;k++)frontPanel(b,0,.76+k*.81,b.w-.28,.022,zFront-.06,'#6ca3b1');
    box(b,0,b.h-.65,0,b.w+.5,.65,b.d+.42,['#344354','#23364a','#66849b']);
    frontPanel(b,0,b.h-.65,b.w+.46,.073,zFront-.23,b.light);
    frontPanel(b,0,b.h-.75,b.w+.09,.062,zFront-.17,'#69dcec66');
    box(b,0,.36,zFront-.1,.14,b.h-.99,.31,['#4d6675','#223845','#526878']);
    frontPanel(b,0,.38,1.12,2.24,zFront-.26,'#112433','#5d8b9a');
    frontPanel(b,0,.43,.03,2.1,zFront-.28,'#6393a3');
    frontPanel(b,.12,1.3,.025,.3,zFront-.29,b.light);
    for(const edge of [-1,1]) {
      box(b,edge*(b.w/2-.12),.37,zFront-.06,.19,b.h-.74,.19,['#5b7180','#253d4a','#82949d']);
    }
    if(b.photo){
      const img=images[b.photo];
      frontPanel(b,-b.w*.255,.99,2.19,1.27,zFront-.14,'#0a101a','#336277');
      frontPanel(b,-b.w*.255,1.05,2.08,1.13,zFront-.16,'#144156',null,img);
    }else{
      for(let i=0;i<6;i++){
        frontPanel(b,b.w*.27,1.05+i*.21,.78-Math.abs(i-2.5)*.13,.032,zFront-.15,'#a3baff');
      }
    }
    // Jambs and fascia run over the glass, keeping panes inset in the structure.
    for(const edge of [-1,1])frontPanel(b,edge*(b.w/2-.10),.37,.14,b.h-1.03,zFront-.25,'#77909e');
    // Graduated steps extend toward the visitor.
    for(let j=0;j<3;j++)box(b,0,j*.055+.01,zFront-1.16+j*.25,2.65-j*.06,.065,.5,['#405a66','#223d49','#647e88']);
  }
  owner=null;
  // Recessed guide lights at the edges of the central promenade.
  for(let z=-5;z<15;z+=2){
    for(const sign of [-1,1]){
      const x=sign*1.92;
      face([[x-.025,.012,z],[x+.025,.012,z],[x+.025,.012,z+.84],[x-.025,.012,z+.84]],'#4596a9');
    }
  }
  const origin={x:0,z:0,yaw:0};
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const x=side*(j<2?5.8:14.5),z=(j%2)*9+1.2;
    box(origin,x,0,z,.34,.12,.34,['#394657','#253b46','#617b86']);
    box(origin,x,.12,z,.10,1.2,.10,['#5e7585','#344b5c','#a1b6bd']);
    box(origin,x,1.32,z,.18,.2,.18,['#a7e9f4','#669eaf','#c6faff']);
  }
  // Planters and low-poly junipers give the buildings a shared courtyard.
  for(const [x,z,r,h] of [[-15.3,7,1,3.8],[-14,15,1,4.2],[15.4,7.6,.8,3.2],[14.3,16,1.1,4],[-5.7,15.3,.8,3.2],[5.8,15.8,.9,3.6],[-12.5,-2,.7,2.8],[12,-1,.8,3.2]]){
    box(origin,x,0,z,r*1.55,.48,r*1.55,['#354655','#283745','#60717e']);
    box(origin,x,.48,z,.17,h*.68,.17,['#443c46','#33303a','#504c55']);
    for(let level=0;level<3;level++){
      const y=.77+level*h*.21,rad=r*(1-level*.24);
      for(let n=0;n<7;n++){
        const a=TAU*n/7,b=TAU*(n+1)/7;
        face([[x+Math.cos(a)*rad,y,z+Math.sin(a)*rad],[x+Math.cos(b)*rad,y,z+Math.sin(b)*rad],[x,y+h*.54,z]],['#254755','#234151','#315261','#2f505b','#1c3543','#223b49','#274856'][n]);
      }
    }
  }
  return shapes;
}

export function createCampus(surface) {
  const {dialog,canvas,signal,close}=surface;
  const ctx=canvas.getContext('2d',{alpha:false});
  const hud=dialog.querySelector('.exp-hud');
  const nodes=document.createElement('div');nodes.className='exp-waypoints';dialog.insertBefore(nodes,hud);
  const labels=buildings.map((b,i)=>{
    const el=document.createElement('button');el.className='exp-dest';el.dataset.index=i;el.type='button';el.textContent=b.label;
    el.setAttribute('aria-label','Go to '+b.label);nodes.append(el);
    el.addEventListener('click',()=>navigate(b),{signal});return el;
  });
  const avatar=document.createElement('mahendra-avatar');avatar.className='exp-character';avatar.setAttribute('aria-hidden','true');avatar.inert=true;dialog.insertBefore(avatar,nodes);
  const guideLabel=document.createElement('button');guideLabel.type='button';guideLabel.className='exp-person-guide';guideLabel.setAttribute('data-guide-open','');guideLabel.textContent='Talk to Me';nodes.append(guideLabel);
  const enter=dialog.querySelector('[data-enter]');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const held=new Set();
  const player={x:0,z:-3.0,heading:0};
  let yaw=0,targetYaw=0,camX=0,camZ=0,camYaw=0,w=1,h=1,f=1,centerY=1,scale=1,frame=0,prev=0,nearest=null,still=true,drag=null,lastDraw=0;
  const images={};
  for(const b of buildings)if(b.photo){
    const img=new Image();img.src=new URL('../'+b.photo,import.meta.url);images[b.photo]=img;
  }
  const shapes=makeGeometry(images);
  const ground=shapes.filter(s=>s.center[1]<=.02);
  // Keep thin façade overlays in their own paint order. Sorting their centers by
  // camera depth alone makes a narrow mullion disappear behind its own glazing.
  const pieces=shapes.filter(s=>s.center[1]>.02);
  const groups=buildings.map(b=>({b,center:[b.x,b.h*.5,b.z],solid:pieces.filter(s=>s.owner===b&&!s.overlay),detail:pieces.filter(s=>s.owner===b&&s.overlay)}));
  const architecture=[...groups,...pieces.filter(s=>!s.owner)];
  let ready=false;
  customElements.whenDefined('mahendra-avatar').then(()=>{
    if(signal.aborted)return;
    ready=true;avatar.setFacing?.(Math.PI);avatar.setMode?.('idle');
  });
  function navigate(b){
    const dest=document.getElementById(b.id);
    if(!dest)return;
    surface.afterClose=()=>{
      if(!dest.hasAttribute('tabindex'))dest.tabIndex=-1;
      history.replaceState(null,'','#'+b.id);
      dest.scrollIntoView({behavior:'instant',block:'start'});
      dest.focus({preventScroll:true});
    };
    close();
  }
  enter.addEventListener('click',()=>{if(nearest)navigate(nearest)},{signal});
  function isBlocked(x,z){
    if(x < -16.5||x>16.5||z < -7||z>19.6)return true;
    return buildings.some(b=>{
      const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      return Math.abs(dx*c-dz*s)<b.w*.5+.2&&Math.abs(dx*s+dz*c)<b.d*.5+.22;
    });
  }
  const keyMap={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',W:'w',A:'a',S:'s',D:'d'};
  dialog.addEventListener('keydown',e=>{
    if(document.body.classList.contains('guide-chat-open')||e.target.closest?.('#guide-layer')){held.clear();return}
    const key=keyMap[e.key]||e.key;
    if(key==='e'||key==='E'){if(nearest)navigate(nearest);return}
    if(!['w','a','s','d'].includes(key))return;
    e.preventDefault();held.add(key);
  },{signal});
  dialog.addEventListener('keyup',e=>held.delete(keyMap[e.key]||e.key),{signal});
  window.addEventListener('blur',()=>held.clear(),{signal});
  for(const pad of dialog.querySelectorAll('[data-step]')){
    const key=pad.dataset.step;
    pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);held.add(key);pad.classList.add('pressed')},{signal});
    pad.addEventListener('lostpointercapture',()=>{held.delete(key);pad.classList.remove('pressed')},{signal});
  }
  canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,yaw:targetYaw};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'},{signal});
  canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)targetYaw=drag.yaw+(e.clientX-drag.x)*.0055},{signal});
  canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.style.cursor='grab'},{signal});
  canvas.style.cursor='grab';
  function resize(){
    const rect=dialog.getBoundingClientRect();w=Math.max(1,rect.width);h=Math.max(1,rect.height);scale=Math.min(1.5,devicePixelRatio||1);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    f=Math.min(h*.96,w*.90);centerY=h*.42;
  }
  const ro=new ResizeObserver(resize);ro.observe(dialog);resize();
  const pitch=.19,cp=Math.cos(pitch),sp=Math.sin(pitch);
  function view(p){const dx=p[0]-camX,dz=p[2]-camZ,c=Math.cos(camYaw),s=Math.sin(camYaw);const cz=dx*s+dz*c,dy=p[1]-3.55;return [dx*c-dz*s,dy*cp+cz*sp,-dy*sp+cz*cp];}
  function project(p){return [w/2+p[0]*f/p[2],centerY-p[1]*f/p[2]];}
  function clipNear(poly){
    const output=[];let a=poly[poly.length-1];
    for(const b of poly){
      if((a[2]>.18)!==(b[2]>.18)){
        const t=(.18-a[2])/(b[2]-a[2]);output.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.18]);
      }
      if(b[2]>.18)output.push(b);a=b;
    }
    return output;
  }
  function path(points){
    ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();
  }
  function drawFace(s) {
    const ps=s.points.map(view),behind=ps.some(p=>p[2]<=.18);
    if(behind&&ps.every(p=>p[2]<=.18))return;
    const projected=(behind?clipNear(ps):ps).map(project);if(projected.length<3)return;
    if(projected.every(([x])=>x<0)||projected.every(([x])=>x>w)||projected.every(([,y])=>y<0)||projected.every(([,y])=>y>h))return;
    path(projected);ctx.fillStyle=s.fill;ctx.fill();
    if(s.photo?.complete&&s.photo.naturalWidth&&!behind){
      const [a,b,,d]=projected;
      ctx.save();ctx.clip();
      ctx.transform((b[0]-a[0])/s.photo.naturalWidth,(b[1]-a[1])/s.photo.naturalWidth,(d[0]-a[0])/s.photo.naturalHeight,(d[1]-a[1])/s.photo.naturalHeight,a[0],a[1]);
      ctx.globalAlpha=.89;ctx.drawImage(s.photo,0,0);ctx.restore();
    }
    if(s.stroke){ctx.strokeStyle=s.stroke;ctx.lineWidth=s.width;ctx.stroke();}
  }
  function renderSky(time) {
    const horizon=centerY-f*Math.tan(pitch);
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#080e29');sky.addColorStop(.31,'#293751');sky.addColorStop(.48,'#467985');sky.addColorStop(1,'#1e2b39');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    // Horizontal parallax keeps the distant skyline anchored during camera turns.
    const pan=camYaw/TAU;
    for(let i=0;i<138;i++){
      const x=((i*.61803398875-pan*1.8)%1+1)%1*w,y=((i*.42338523)%1)*Math.max(horizon+10,h*.22);
      ctx.globalAlpha=.3+(i%5)*.105;ctx.fillStyle=i%4?'#e2f5ff':'#91a7ff';
      ctx.fillRect(x,y,i%7===0?1.55:.9,i%7===0?1.55:.9);
    }
    ctx.globalAlpha=1;
    const moonX=((.7-pan*.85)%1+1)%1*w,moonY=Math.max(40,horizon*.55),radius=Math.min(w,h)*.037;
    const g=ctx.createRadialGradient(moonX,moonY,0,moonX,moonY,radius*3.5);
    g.addColorStop(0,'#9cbfff66');g.addColorStop(1,'#9cbfff00');ctx.fillStyle=g;ctx.fillRect(moonX-radius*4,moonY-radius*4,8*radius,8*radius);
    ctx.fillStyle='#b7d6db';ctx.beginPath();ctx.arc(moonX,moonY,radius,0,TAU);ctx.fill();
    for(let row=0;row<3;row++){
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w+10;x+=8){
        const q=(x/w+pan*1.3)*TAU;
        const ridge=(Math.sin(q*3+row*2)*.35+Math.sin(q*8-row)*.2+Math.sin(q*16+row)*.12+Math.cos(q*25)*.05)*h*.12;
        ctx.lineTo(x,horizon+row*h*.021+ridge);
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=['#283a54','#213749','#1e3344'][row];ctx.fill();
    }
  }
  function drawPortal(time) {
    const center=[0,.052,1.6];
    for(let row=0;row<3;row++){
      const r=2.45-row*.19+(!reduced&&row===0?Math.sin(time*.0016)*.035:0);
      ctx.beginPath();let first=true;
      for(let i=0;i<=72;i++){const t=i*TAU/72,v=view([center[0]+Math.cos(t)*r,center[1],center[2]+Math.sin(t)*r]);if(v[2]<.18){first=true;continue}const p=project(v);if(first)ctx.moveTo(...p);else ctx.lineTo(...p);first=false;}
      ctx.strokeStyle=['#39dcff80','#6c97ac5e','#53c4df85'][row];ctx.lineWidth=row===0?2.1:1;ctx.stroke();
    }
  }
  function frameLoop(now){
    if(signal.aborted)return;
    frame=requestAnimationFrame(frameLoop);
    if(document.hidden||!ctx){prev=now;return;}
    if(now-lastDraw<30)return;
    const dt=Math.min(.06,(now-(prev||now))/1000);prev=now;lastDraw=now;
    yaw=mix(yaw,targetYaw,1-Math.exp(-dt*14));
    if(document.body.classList.contains('guide-chat-open'))held.clear();
    const front=Number(held.has('w'))-Number(held.has('s')),right=Number(held.has('d'))-Number(held.has('a'));
    const moving=!!(front||right);
    if(moving){
      const mag=Math.hypot(front,right),speed=dt*4.25;
      const dx=(front*Math.sin(yaw)+right*Math.cos(yaw))/mag,dz=(front*Math.cos(yaw)-right*Math.sin(yaw))/mag;
      if(!isBlocked(player.x+dx*speed,player.z))player.x+=dx*speed;
      if(!isBlocked(player.x,player.z+dz*speed))player.z+=dz*speed;
      const diff=Math.atan2(Math.sin(Math.atan2(dx,dz)-player.heading),Math.cos(Math.atan2(dx,dz)-player.heading));
      player.heading+=diff*(1-Math.exp(-dt*13));
    }
    if(ready&&still===moving){still=!moving;avatar.setMode?.(moving?'walk':'idle')}
    camYaw=yaw;camX=player.x-Math.sin(yaw)*6;camZ=player.z-Math.cos(yaw)*6;
    ctx.setTransform(scale,0,0,scale,0,0);renderSky(now);
    // Draw ground first, then the projected architecture in depth order.
    for(const s of ground)drawFace(s);
    drawPortal(now);
    const objects=architecture;
    objects.sort((a,b)=>view(b.center)[2]-view(a.center)[2]);
    for(const item of objects){
      if(!item.b){drawFace(item);continue;}
      item.solid.sort((a,b)=>view(b.center)[2]-view(a.center)[2]);
      for(const face of item.solid)drawFace(face);
      const b=item.b,dx=camX-b.x,dz=camZ-b.z;
      if(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw)<-b.d/2){
        for(const detail of item.detail)drawFace(detail);
      }
    }
    const feet=project(view([player.x,0,player.z])),head=project(view([player.x,1.95,player.z]));
    guideLabel.style.left=head[0]+'px';guideLabel.style.top=(head[1]-4)+'px';
    const avH=feet[1]-head[1];
    avatar.style.cssText='left:'+feet[0]+'px;top:'+feet[1]+'px;width:'+(avH*.64)+'px;height:'+avH+'px';
    if(ready)avatar.setFacing?.(Math.PI-player.heading+camYaw);
    nearest=null;
    buildings.forEach((b,i)=>{
      const door=local(b,0,0,-b.d/2-1);
      if(Math.hypot(player.x-door[0],player.z-door[2])<2.3)nearest=b;
      const pt=view(local(b,0,b.h-.28,-b.d/2-.32)),el=labels[i];
      const [x,y]=project(pt);el.hidden=pt[2]<.35||x<22||x>w-22||y<55||y>h-65;
      el.style.left=x+'px';el.style.top=y+'px';
    });
    enter.hidden=!nearest;if(nearest)enter.textContent='Enter '+nearest.label;
  }
  if(!ctx){
    labels.forEach((el,i)=>{el.style.cssText='left:50%;top:'+(35+i*12)+'%'});
    avatar.hidden=true;guideLabel.hidden=true;
  }else frame=requestAnimationFrame(frameLoop);
  return ()=>{cancelAnimationFrame(frame);ro.disconnect();held.clear();};
}

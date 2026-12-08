// A little hard-surface character. Its parent owns focus, dragging and chat.
const staticArtwork = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="shell" x2=".8" y2="1"><stop stop-color="#fffcf1"/><stop offset=".36" stop-color="#d7e8f3"/><stop offset=".73" stop-color="#8d9abc"/><stop offset="1" stop-color="#655b88"/></linearGradient>
    <linearGradient id="glass" x2=".7" y2="1"><stop stop-color="#344456"/><stop offset=".65" stop-color="#0b1725"/><stop offset="1" stop-color="#26344e"/></linearGradient>
  </defs>
  <ellipse cx="61" cy="108" rx="20" ry="3" fill="#303069" opacity=".25"/>
  <g stroke="#3f4a63" stroke-width="2.6" stroke-linejoin="round">
    <path d="m42 28-3-10" stroke-width="4"/><circle cx="38" cy="17" r="3.5" fill="#ffb780" stroke="#975e61"/>
    <path d="M48 85v11m21-11v11" stroke-width="7"/><path d="m42 98 11-2 3 7H39zM65 96h10l5 7H63z" fill="url(#shell)"/>
    <path d="m43 65-8 17 7 4 9-15m24-7 10 16-5 6-11-15" fill="url(#shell)"/>
    <path d="M49 61h22l7 8-6 17-9 5-13-4-5-17z" fill="url(#shell)"/>
    <path d="m51 68 16-1 3 5-7 7-11-3z" fill="url(#glass)"/><path d="m56 72 7 1" stroke="#70fbff"/>
    <path d="m30 38 9-12 40-2 12 12-1 18-12 10-37-1-12-9z" fill="url(#shell)"/>
    <path d="m34 41 8-9 31-2 10 7-2 17-10 5-28-2-8-6z" fill="url(#glass)"/>
    <path d="m86 37 6-2 5 5-1 12-7 4-4-4z" fill="#8e89b4"/>
  </g><g fill="#8bffff"><rect x="44" y="40" width="10" height="6" rx="3"/><rect x="63" y="39" width="10" height="6" rx="3"/></g><path d="m55 51 6 1 3-2" fill="none" stroke="#4ed4e7" stroke-linecap="round" stroke-width="2"/>
</svg>`;

const material = (color, spec = 0, glow = false) => ({color,spec,glow});
const pearl = material([211,225,236],.65), ivory=material([235,239,241],.58);
const trim = material([97,109,138],.65), lavender=material([157,152,191],.55);
const graphite=material([49,57,77],.42), gasket=material([30,40,57],.27);
const glass=material([22,38,51],.62), reflected=material([71,106,121],.48);
const cyan=material([111,255,255],.38,true), teal=material([36,172,190],.28,true);
const amber=material([255,171,110],.23,true), copper=material([163,98,84],.4);

function normalOf(a,b,c){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const n=[y*w-z*v,z*u-x*w,x*v-y*u],length=Math.hypot(...n)||1;
  return n.map(value=>value/length);
}

// Rounded corners around a beveled polygon preserve the broad machined facets.
function roundProfile(polygon,radius){
  const points=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[(i+polygon.length-1)%polygon.length],b=polygon[i],c=polygon[(i+1)%polygon.length];
    const before=b.map((v,j)=>v+(a[j]-v)*radius),after=b.map((v,j)=>v+(c[j]-v)*radius);
    for(const t of [0,.5,1])points.push(b.map((v,j)=>(1-t)**2*before[j]+2*t*(1-t)*v+t*t*after[j]));
  }
  return points;
}
const helmet=roundProfile([[-.70,-1],[.68,-1],[1,-.36],[.89,.62],[.56,.96],[-.56,1],[-.91,.70],[-1,-.35]],.16);
const rect=roundProfile([[-1,-1],[1,-1],[1,1],[-1,1]],.21);
const capsule=roundProfile([[-.58,-1],[.58,-1],[1,-.45],[1,.44],[.58,1],[-.58,1],[-1,.44],[-1,-.43]],.30);
const hull=roundProfile([[-.72,-1],[.72,-1],[1,-.48],[.67,.79],[.20,1],[-.50,.87],[-.98,-.44]],.17);
const circle=Array.from({length:14},(_,i)=>[Math.cos(i*Math.PI/7),Math.sin(i*Math.PI/7)]);

function model(){
  const groups=new Map();
  function housing(group,at,size,front,side=front,profile=rect,bevel=.13,shine=false){
    let part=groups.get(group);
    if(!part){part={verts:[],faces:[]};groups.set(group,part)}
    const [x,y,z]=at,[rx,ry,rz]=size;
    const rings=[[-.99,.83],[-.70,1],[.57,1],[1,1-bevel]].map(([depth,scale])=>profile.map(([u,v])=>{
      part.verts.push([x+u*rx*scale,y+v*ry*scale,z+rz*depth]);return part.verts.length-1;
    }));
    const add=(indices,mat,sheen=false)=>{
      // A centered fan normal also handles filleted, nearly collinear end vertices.
      const a=part.verts[indices[0]],b=part.verts[indices[1]],c=part.verts[indices[Math.ceil(indices.length/2)]];
      part.faces.push({indices,mat,normal:normalOf(a,b,c),sheen});
    };
    add([...rings[0]].reverse(),side);
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length;
      add([rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]],k===2?front:side);
    }
    add(rings[3],front,shine);
  }
  // Body, articulated forearms, hydraulic legs and wide anti-slip boots.
  housing('body',[0,1,0],[5.5,4,4.5],graphite);
  housing('body',[0,17,-.7],[16,14,9],pearl,trim,hull,.12,true);
  housing('body',[0,14,8.3],[9,6.5,1.7],graphite,gasket,hull,.11,true);
  housing('body',[-2.3,14,10.2],[3.1,1.0,.35],teal,teal,capsule);
  housing('body',[2.9,14,10.2],[.9,.87,.35],amber,amber,circle);
  housing('body',[0,28,-.6],[10,3.5,5.7],graphite,gasket,capsule);
  for(const sign of [-1,1]){
    const arm=sign===1?'rightArm':'leftArm',leg=sign===1?'rightLeg':'leftLeg';
    housing(arm,[sign*15,11,0],[4.9,4.6,4.7],graphite,gasket,capsule);
    housing(arm,[sign*18.4,15.7,.4],[4.65,7,4.4],pearl,lavender,capsule,.18,true);
    housing(arm,[sign*20,23.2,1],[3.2,3.2,3.2],graphite,trim,circle);
    housing(arm,[sign*20.5,29,1.6],[4.5,6.2,4.7],ivory,lavender,capsule,.17,true);
    housing(arm,[sign*20.6,35.4,2.1],[3.4,2.4,3.3],graphite,gasket,capsule);
    housing(leg,[sign*7.1,33,-.3],[3.9,5.0,4.3],graphite,gasket,capsule);
    housing(leg,[sign*7.8,39.2,.3],[5.0,6.1,4.7],pearl,trim,capsule,.15,true);
    housing(leg,[sign*9.1,46.3,3.1],[7.0,3.8,8.0],ivory,trim,capsule,.15,true);
    housing(leg,[sign*9.1,49,3.1],[7,1.35,8.0],graphite,gasket,capsule);
  }
  // Helmet, smoked wraparound visor, chromed ear pods, and a warm antenna.
  housing('head',[-16.6,-44,-3],[1.2,5.3,1.2],trim,graphite,capsule);
  housing('head',[-17.2,-49.8,-3],[2.6,2.6,2.5],amber,copper,circle);
  housing('head',[0,-18.7,-1],[27.5,20.6,13.7],pearl,lavender,helmet,.105,true);
  housing('head',[0,-18.0,12.0],[24.2,14.7,2.6],graphite,trim,helmet,.06,true);
  housing('head',[0,-18.0,14.6],[22.8,13.0,1.24],glass,gasket,helmet,.07,true);
  housing('head',[-10.5,-28,16.0],[5.4,.48,.2],reflected,reflected,capsule);
  for(const sign of [-1,1]){
    housing('head',[sign*26.8,-18.4,-1.7],[4.2,7.9,6.7],graphite,gasket,helmet);
    housing('head',[sign*28.2,-18.4,-1.7],[3.6,6.5,5.8],lavender,trim,helmet,.18,true);
    housing('head',[sign*28.6,-18.2,4.1],[1.2,2.6,.65],teal,teal,capsule);
  }
  for(const [id,sign] of [['leftEye',-1],['rightEye',1]]){
    housing(id,[sign*10.2,-19.7,16.4],[4.85,3.25,.62],cyan,teal,capsule,.07);
  }
  housing('mouth',[0,-11.5,16.3],[3.2,.85,.25],teal,teal,capsule);
  return groups;
}
const mesh=model(),TAU=Math.PI*2;
const pivots={head:[0,1,0],leftArm:[-15,9,0],rightArm:[15,9,0],leftLeg:[-7,30,0],rightLeg:[7,30,0]};
function rotation(x,y,z){
  const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  return [e*c,e*d*b-f*a,e*d*a+f*b,f*c,f*d*b+e*a,f*d*a-e*b,-d,c*b,c*a];
}
const apply=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];
function tint(mat,n,extra=0){
  const [x,y,z]=n,key=Math.max(0,-.47*x-.58*y+.66*z);
  const highlight=Math.max(0,-.48*x-.57*y+.69*z)**12*mat.spec;
  const rim=Math.max(0,.81*x-.28*y+.25*z);
  const shade=mat.glow?1:.46+.50*key;
  return 'rgb('+mat.color.map((v,i)=>Math.round(Math.min(255,Math.max(0,v*shade+highlight*[41,45,53][i]+rim*[21,8,38][i]+extra)))).join(',')+')';
}
function drawRobot(ctx,w,h,state){
  const {t,yaw,blink,voice,listen,wave,reduced}=state;
  const k=Math.min(w,h)/117,centerX=w*.5,centerY=h*.515,bob=reduced?0:Math.sin(t*1.65)*1.0;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.translate(centerX,centerY+48.5*k);ctx.scale(19*k,3.7*k);
  const floor=ctx.createRadialGradient(0,0,0,0,0,1);
  floor.addColorStop(0,'rgba(26,39,70,.42)');floor.addColorStop(.56,'rgba(66,96,135,.18)');floor.addColorStop(1,'rgba(37,91,128,0)');
  ctx.fillStyle=floor;ctx.fillRect(-1,-1,2,2);ctx.restore();
  const camera=rotation(-.075,yaw,.025),surfaces=[];
  const idle=reduced?0:Math.sin(t*1.14);
  const headPose=rotation(-.025+.065*listen,.08*idle+.11*listen,-.05*listen+.018*idle);
  const rootY=bob*.5;
  const center=[0,0,0];
  for(const [name,part] of mesh){
    let pivot=pivots[name]||center,rot=null,scaleY=1;
    if(name==='head'||name==='leftEye'||name==='rightEye'||name==='mouth'){
      pivot=pivots.head;rot=headPose;
      if(name.endsWith('Eye'))scaleY=blink;
      if(name==='mouth')scaleY=1+2.1*voice;
    }else if(name.endsWith('Arm')){
      const right=name==='rightArm',sign=right?1:-1;
      rot=rotation((right?-.22:.06)+.04*idle,0,sign*(-.115+.025*idle)-(right?wave:0));
    }else if(name.endsWith('Leg')){
      rot=rotation(0,0,(name==='rightLeg'?-1:1)*.04);
    }
    const projected=[],depth=[];
    for(const [x,initialY,z] of part.verts){
      let y=initialY;
      if(scaleY!==1){const middle=name==='mouth'?-11.5:-19.7;y=middle+(initialY-middle)*scaleY}
      const local=rot?apply(rot,x-pivot[0],y-pivot[1],z-pivot[2]):[x,y,z];
      if(rot){local[0]+=pivot[0];local[1]+=pivot[1];local[2]+=pivot[2]}
      const [u,v,d]=apply(camera,local[0],local[1]+rootY,local[2]),perspective=218/(218-d);
      projected.push([centerX+u*k*perspective,centerY+v*k*perspective]);depth.push(d);
    }
    for(const face of part.faces){
      let n=face.normal;if(rot)n=apply(rot,...n);
      n=apply(camera,...n);
      if(n[2]<.035)continue;
      const ids=face.indices;
      const d=ids.reduce((sum,index)=>sum+depth[index],0)/ids.length;
      surfaces.push({points:projected,ids,d,n,face});
    }
  }
  surfaces.sort((a,b)=>a.d-b.d);
  ctx.lineJoin='round';
  for(const {points,ids,n,face} of surfaces){
    const color=tint(face.mat,n);let paint=color;
    if(face.sheen){
      const xy=ids.map(i=>points[i]),xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);
      const grad=ctx.createLinearGradient(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys));
      grad.addColorStop(0,tint(face.mat,n,face.mat===glass?16:15));grad.addColorStop(.42,color);grad.addColorStop(.84,tint(face.mat,n,-6));grad.addColorStop(1,tint(face.mat,n,7));
      paint=grad;
    }
    ctx.fillStyle=paint;ctx.beginPath();ctx.moveTo(...points[ids[0]]);
    for(let i=1;i<ids.length;i++)ctx.lineTo(...points[ids[i]]);
    ctx.closePath();
    // Subpixel overlap seals tessellation edges across device scales.
    if(!face.mat.glow){ctx.strokeStyle=color;ctx.lineWidth=.30*Math.min(k,1.8);ctx.stroke()}
    if(face.mat===cyan&&ids.length>4){ctx.shadowColor='rgba(79,248,255,.72)';ctx.shadowBlur=Math.min(4,2.2*k)}
    ctx.fill();
    if(ctx.shadowBlur)ctx.shadowBlur=0;
  }
}

export class MuseRobot extends HTMLElement{
  constructor(){
    super();
    this.attachShadow({mode:'open'}).innerHTML=`<style>
      :host{display:inline-block;inline-size:var(--muse-size,5.5rem);aspect-ratio:1;position:relative;vertical-align:middle;isolation:isolate;user-select:none}
      :host([hidden]){display:none}
      canvas,svg{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}
      canvas{visibility:hidden}:host([data-robot-rendered]) canvas{visibility:visible}:host([data-robot-rendered]) svg{visibility:hidden}
    </style>${staticArtwork}<canvas aria-hidden="true"></canvas>`;
    this.canvas=this.shadowRoot.querySelector('canvas');
    this.ctx=this.canvas.getContext('2d');
    this.reduce=matchMedia('(prefers-reduced-motion:reduce)');this.frame=0;this.last=0;
    this.speaking=false;this.listening=false;this.strength=0;this.beatAt=-Infinity;this.waveAt=-Infinity;
    this.facing=-.25;this.target=-.25;this.visible=false;this.lastPaint=-Infinity;
    this.onMotion=()=>this.wake();
    this.tick=this.tick.bind(this);
  }
  connectedCallback(){
    this.reduce.addEventListener('change',this.onMotion);
    document.addEventListener('visibilitychange',this.onMotion);
    this.resize=new ResizeObserver(()=>{this.lastPaint=-Infinity;this.wake()});this.resize.observe(this);
    this.observer=new IntersectionObserver(([entry])=>{this.visible=entry.isIntersecting;this.wake()});
    this.observer.observe(this);
    this.paint(performance.now());
  }
  disconnectedCallback(){
    this.reduce.removeEventListener('change',this.onMotion);
    document.removeEventListener('visibilitychange',this.onMotion);
    this.resize?.disconnect();this.observer?.disconnect();cancelAnimationFrame(this.frame);this.frame=0;this.last=0;
  }
  setSpeaking(value){this.speaking=Boolean(value);if(this.speaking)this.listening=false;this.wake()}
  setListening(value){this.listening=Boolean(value);if(this.listening)this.speaking=false;this.wake()}
  speechBeat(strength=1){if(this.speaking){this.strength=Math.min(1,Math.max(0,Number(strength)||0));this.beatAt=performance.now();this.wake()}}
  play(name){if(name==='wave'){this.waveAt=performance.now();this.wake()}}
  setFacing(value){if(Number.isFinite(value)){this.target=Math.max(-.75,Math.min(.75,value));this.wake()}}
  wake(){
    if(!this.ctx||!this.isConnected||!this.visible||document.hidden){cancelAnimationFrame(this.frame);this.frame=0;this.last=0;return}
    if(!this.frame)this.frame=requestAnimationFrame(this.tick);
  }
  tick(now){
    this.frame=0;
    if(!this.visible||!this.isConnected||document.hidden)return;
    const dt=this.last?Math.min(.1,(now-this.last)/1000):.04;
    this.last=now;this.facing=this.reduce.matches?this.target:this.facing+(this.target-this.facing)*(1-Math.exp(-9*dt));
    if(this.reduce.matches||now-this.lastPaint>=40){this.paint(now);this.lastPaint=now}
    if(!this.reduce.matches)this.wake();
  }
  paint(now){
    if(!this.ctx)return;
    const box=this.getBoundingClientRect();if(!box.width||!box.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(box.width*dpr)),h=Math.max(1,Math.round(box.height*dpr));
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}
    const t=now*.001,reduced=this.reduce.matches;
    const phase=(t+1.73)%5.3,blink=reduced?1:1-.91*Math.max(0,1-Math.abs(phase-.095)/.095);
    const beat=this.strength*Math.exp(-Math.max(0,now-this.beatAt)/140);
    const talk=this.speaking?(reduced?.25:.24+.18*Math.sin(t*TAU*2.8)+.51*beat):0;
    const since=(now-this.waveAt)/1000;
    const envelope=since>=0&&since<1.8&&!reduced?Math.min(1,since/.32,(1.8-since)/.4):0;
    const wave=envelope*(1.86+.16*Math.sin(since*12||0));
    drawRobot(this.ctx,w,h,{t,yaw:this.facing+(reduced?0:.038*Math.sin(t*.78)),blink,voice:talk,listen:this.listening?1:0,wave:envelope?wave:0,reduced});
    this.toggleAttribute('data-robot-rendered',true);
  }
}
if(!customElements.get('muse-robot'))customElements.define('muse-robot',MuseRobot);

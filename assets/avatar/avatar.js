import {modes,pose,blendPose,boneMatrices,projectSample,posterUrl,loadModel} from './rig.js';
import {createRenderer} from './render.js';
import {createSoftwareRenderer} from './software.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tau=Math.PI*2;
function seedFloat(seed){
  let bits=Math.imul(seed^(seed>>>16),0x21f0aaad);
  bits=Math.imul(bits^(bits>>>15),0x735a2d97);
  return ((bits^(bits>>>15))>>>0)/4294967296;
}
const angularDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const framing={idle:640,wave:900,walk:910,run:1300,dance:1200,scan:680,'guardrail active':690};
const accessible='Drag to turn, or use the left and right arrow keys. Enter activates the avatar. Home restores the front view.';

class MahendraAvatar extends HTMLElement{
  constructor(){
    super();
    this.attachShadow({mode:'open'}).innerHTML=`
      <style>
        :host{display:block;position:relative;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent}
        :host(:active){cursor:grabbing}:host(:focus-visible){outline:1px dashed #92faff;outline-offset:4px}
        canvas,img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;visibility:hidden}
        img{object-fit:contain;user-select:none;opacity:var(--poster-alpha,1)}
        :host(:not([data-view]):not([assembly]):not([particles])) img,:host([data-view="poster"]:not([assembly]):not([particles])) img,
        :host([data-view="webgl"]) .surface,:host([data-view="canvas"]) .fallback{visibility:visible}
        :host([guide]) img{filter:drop-shadow(0 0 2px #44d8fa65)}
        @media(prefers-reduced-motion:reduce){*{transition:none!important}}
      </style><img alt="" draggable="false"><canvas class="surface" aria-hidden="true"></canvas><canvas class="fallback" aria-hidden="true"></canvas>`;
    this.poster=this.shadowRoot.querySelector('img');this.poster.addEventListener('load',()=>{this.paint();this.wake();});this.poster.src=posterUrl;
    this.surface=this.shadowRoot.querySelector('.surface');this.fallback=this.shadowRoot.querySelector('.fallback');
    this.mode='idle';this.started=performance.now();this.yaw=0;this.pitch=0;this.yawTarget=0;this.pitchTarget=0;this.velocity=0;
    this.extent=640;this.dissolve=0;this.spread=1;this.frame=0;this.last=0;this.lastPaint=0;this.visible=false;
    this.motionEnabled=true;this.assembly=null;this.waveStarted=-Infinity;this.drawTime=0;
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)');
    this.speaking=false;this.listening=false;this.voice=0;this.attention=0;this.mouth=0;
    this.beatAt=-Infinity;this.beatStrength=0;this.speechStart=0;
    this.currentPose=pose('idle',0,true);this.bones=boneMatrices(this.currentPose);
    this.tick=this.tick.bind(this);
  }

  connectedCallback(){
    if(!this.hasAttribute('tabindex'))this.tabIndex=0;
    if(!this.hasAttribute('role'))this.setAttribute('role','group');
    if(!this.hasAttribute('aria-label'))this.setAttribute('aria-label','Full-body avatar of Mahendra Pal');
    this.setAttribute('aria-description',accessible);
    this.abort=new AbortController();const opt={signal:this.abort.signal};
    this.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,time:performance.now(),base:this.yaw,tilt:this.pitch,moved:false};
      this.velocity=0;this.yawTarget=this.yaw;this.setPointerCapture(e.pointerId);this.prepare();this.wake();
    },opt);
    this.addEventListener('pointermove',e=>{
      const d=this.drag;if(!d||d.id!==e.pointerId)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y,now=performance.now(),dt=Math.max(8,now-d.time);
      if(Math.abs(dx)>5||Math.abs(dy)>7)d.moved=true;
      if(d.moved){
        const sensitivity=Math.min(.017,Math.max(.008,4.9/Math.max(220,this.clientHeight)));
        this.yawTarget=d.base-dx*sensitivity;this.pitchTarget=clamp(d.tilt-dy*.0012,-.19,.19);
        this.velocity=clamp(this.velocity*.5-(e.clientX-d.lastX)*sensitivity/dt*500,-4,4);
      }
      d.lastX=e.clientX;d.time=now;this.wake();
    },opt);
    this.addEventListener('pointerup',e=>{
      const d=this.drag;if(!d||d.id!==e.pointerId)return;
      this.drag=null;if(this.hasPointerCapture(e.pointerId))this.releasePointerCapture(e.pointerId);
      if(!d.moved){this.velocity=0;this.activate();}
      if(performance.now()-d.time>125)this.velocity=0;
      this.wake();
    },opt);
    this.addEventListener('pointercancel',()=>{this.drag=null;this.velocity=0;},opt);
    this.addEventListener('lostpointercapture',()=>{this.drag=null;},opt);
    this.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','Enter',' '].includes(e.key))return;
      e.preventDefault();
      if(e.key==='Enter'||e.key===' ')return this.activate();
      this.velocity=0;
      if(e.key==='Home'){this.pitchTarget=0;this.setFacing(0);}
      else this.setFacing(this.yawTarget+(e.key==='ArrowLeft'?.32:-.32));
    },opt);
    this.surface.addEventListener('webglcontextlost',e=>{e.preventDefault();this.renderGL=null;this.paint();this.wake();},opt);
    this.surface.addEventListener('webglcontextrestored',()=>{if(this.model)this.install(this.model);},opt);
    this.reduce.addEventListener('change',()=>this.wake(),opt);
    document.addEventListener('visibilitychange',()=>this.wake(),opt);
    this.observer=new IntersectionObserver(([e])=>{
      this.visible=e.isIntersecting;
      if(this.visible){this.prepare();this.wake();}
      else{cancelAnimationFrame(this.frame);this.frame=0;this.last=0;}
    },{rootMargin:'40px'});
    this.observer.observe(this);
    this.resize=new ResizeObserver(()=>{this.paint();this.wake();});this.resize.observe(this);
    if(this.model)this.wake();
  }

  disconnectedCallback(){
    this.abort?.abort();this.observer?.disconnect();this.resize?.disconnect();cancelAnimationFrame(this.frame);this.frame=0;
    clearTimeout(this.oneshot);
  }

  activate(){
    const event=new CustomEvent('avatar-activate',{bubbles:true,composed:true,cancelable:true});
    if(this.dispatchEvent(event)&&this.hasAttribute('particles'))this.play();
  }

  async prepare(){
    if(this.model||this.loading)return this.loading;
    this.loading=loadModel().then(model=>this.install(model)).catch(()=>{this.loading=undefined;});
    return this.loading;
  }

  install(model){
    this.model=model;
    try{this.renderGL=createRenderer(this.surface,model);}catch{this.renderGL=null;}
    this.dataset.avatarRenderer=this.renderGL?'webgl':'canvas';
    this.paint();this.wake();
  }

  setMode(input){
    const next=String(input).trim().toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ');
    if(!modes.includes(next))return false;
    if(this.mode===next)return true;
    clearTimeout(this.oneshot);this.previous=this.currentPose.slice();this.mode=next;this.started=performance.now();
    this.dataset.avatarMode=next;this.prepare();this.wake();
    this.dispatchEvent(new CustomEvent('avatar-mode-change',{bubbles:true,detail:{mode:next}}));
    return true;
  }

  setSpeaking(active){
    const next=Boolean(active);
    if(this.speaking===next)return;
    this.speaking=next;this.toggleAttribute('data-speaking',next);
    if(next){
      this.setListening(false);
      this.speechStart=performance.now();this.speechBeat(.7);this.prepare();
    }else{this.beatStrength=0;this.beatAt=-Infinity;}
    this.wake();
  }

  speechBeat(strength=1){
    if(!this.speaking)return;
    this.beatAt=performance.now();
    this.beatStrength=clamp(Number.isFinite(strength)?strength:1,0,1);
    this.wake();
  }

  setListening(active){
    const next=Boolean(active);
    if(this.listening===next)return;
    this.listening=next;this.toggleAttribute('data-listening',next);
    if(next)this.setSpeaking(false);
    this.wake();
  }

  animateConversation(now,dt,reduced){
    const speech=this.speaking?1:0,listen=this.listening?1:0;
    this.voice+=(speech-this.voice)*(reduced?1:1-Math.exp(-10*dt));
    this.attention+=(listen-this.attention)*(reduced?1:1-Math.exp(-8*dt));
    const t=(now-this.speechStart)/1000;
    const beat=this.beatStrength*Math.exp(-Math.max(0,now-this.beatAt)/120);
    // Word boundaries emphasize real speech. A syllable rhythm fills the gaps
    // on voices that only send start/end events.
    const envelope=.66+.34*Math.sin(t*3.6+.5*Math.sin(t*1.5));
    const syllable=Math.max(0,.42+.40*Math.sin(t*20.1)+.22*Math.sin(t*30.5+.7));
    const aperture=clamp(this.voice*envelope*syllable+beat*.32,0,.96);
    this.mouth=reduced?0:this.mouth+(aperture-this.mouth)*(1-Math.exp(-28*dt));
    if(this.mode!=='idle')return;
    const gesture=this.voice*(reduced?.28:1);
    const head=9,spine=6,shoulder=21,elbow=24,wrist=27;
    const phase=reduced?.7:t;
    const nod=Math.sin(phase*2.1)*.65+Math.sin(phase*4.45)*.35;
    const explanation=(.5+.5*Math.sin(phase*1.15-.6));
    this.currentPose[spine]+=-.022*gesture-.016*this.attention;
    this.currentPose[head]+=(.015+.044*nod)*gesture-.035*this.attention;
    this.currentPose[head+1]+=.055*Math.sin(phase*.86)*gesture;
    this.currentPose[head+2]+=.014*gesture+.039*this.attention;
    this.currentPose[shoulder]+=-gesture*(.10+.11*explanation);
    this.currentPose[shoulder+2]+=.055*gesture;
    this.currentPose[elbow]+=-gesture*(.39+.43*explanation);
    this.currentPose[elbow+2]+=.20*gesture;
    this.currentPose[wrist]+=(.12+.08*nod)*gesture;
    this.currentPose[wrist+1]+=.15*gesture;
  }

  play(mode='wave'){
    this.setMode(mode);clearTimeout(this.oneshot);
    this.dispatchEvent(new CustomEvent('avatar-motion-start',{bubbles:true}));
    this.oneshot=setTimeout(()=>{
      this.setMode('idle');this.dispatchEvent(new CustomEvent('avatar-motion-end',{bubbles:true}));
    },this.still?850:2800);
  }

  setFacing(angle){
    if(!Number.isFinite(angle))return;
    this.velocity=0;this.yawTarget=this.yaw+angularDifference(angle,this.yaw);
    if(this.still)this.yaw=this.yawTarget;
    this.prepare();this.wake();
  }

  setDissolve(progress,spread=1){
    this.dissolve=clamp(Number(progress)||0,0,1);this.spread=clamp(Number(spread)||0,0,3);
    this.style.setProperty('--poster-alpha',String(1-this.dissolve));
    this.wake();
  }

  get still(){return this.reduce.matches||!this.motionEnabled;}

  setMotionEnabled(enabled){
    this.motionEnabled=Boolean(enabled);
    if(this.still){this.velocity=0;this.waveStarted=-Infinity;}
    this.wake();
  }

  // Drive this with footer intersection or pointer progress. 0 is a dispersed
  // star field, 1 is a solid skinned character. Reversing progress retraces it.
  // Add the assembly attribute in markup to suppress the loading still frame.
  setAssembly(progress){
    const n=Number(progress);if(!Number.isFinite(n))return;
    const next=clamp(n,0,1),last=this.assembly??0;
    if(this.assembly===null)this.extent=880;
    this.assembly=next;this.setAttribute('assembly','');
    if(next<.68)this.waveStarted=-Infinity;
    else if(last<.88&&next>=.88&&!this.still)this.waveStarted=performance.now();
    this.prepare();this.wake();
  }

  get assemblyProgress(){
    return this.hasAttribute('assembly')?(this.still?1:(this.assembly??0)):null;
  }

  welcomePose(now){
    if(!Number.isFinite(this.waveStarted)||this.mode!=='idle')return;
    const t=(now-this.waveStarted)/1000;
    if(t<0||t>=3.4)return;
    const smooth=v=>{const f=clamp(v,0,1);return f*f*(3-2*f);};
    const lift=smooth(t/.85)*(1-smooth((t-2.25)/1.15));
    const sweep=Math.sin(t*6.4),p=this.currentPose;
    p[21]-=.27*lift;p[22]-=.10*lift;p[23]+=.38*lift;
    p[24]-=.68*lift;p[25]-=.09*lift;p[26]+=(2.00+.105*sweep)*lift;
    p[27]+=.065*lift;p[29]+=.115*lift*sweep;p[10]-=.035*lift;
  }

  getParticleAnchors(count=360){
    if(!this.model)return [];
    const rect=this.getBoundingClientRect(),fit=Math.min(rect.width/this.extent,rect.height/1536);
    const available=this.model.light.length,n=clamp(Math.round(count)||1,1,available),result=[];
    for(let i=0;i<n;i++){
      const j=Math.floor(i*available/n);
      const [x,y,z]=projectSample(this.model.data,j,this.bones,this.yaw,this.pitch);
      result.push({x:rect.left+rect.width/2+x*fit,y:rect.top+rect.height/2-y*fit,z:z*fit,light:this.model.light[j]/255});
    }
    return result;
  }

  wake(){
    if(!this.isConnected||!this.visible||document.hidden||this.frame)return;
    this.frame=requestAnimationFrame(this.tick);
  }

  tick(now){
    this.frame=0;
    if(!this.visible||document.hidden)return;
    const reduced=this.still,dt=clamp((now-(this.last||now-16.7))/1000,.001,.05);this.last=now;
    if(!this.drag&&!reduced){this.yawTarget+=this.velocity*dt;this.velocity*=Math.exp(-3.4*dt);if(Math.abs(this.velocity)<.015)this.velocity=0;}
    const smoothing=reduced?1:1-Math.exp(-(this.drag?32:17)*dt);
    this.yaw+=(this.yawTarget-this.yaw)*smoothing;this.pitch+=(this.pitchTarget-this.pitch)*smoothing;
    if(Math.abs(this.yaw)>tau*8){const shift=Math.trunc(this.yaw/tau)*tau;this.yaw-=shift;this.yawTarget-=shift;if(this.drag)this.drag.base-=shift;}
    const elapsed=(now-this.started)/1000;
    const welcoming=!reduced&&this.assemblyProgress!==null&&now-this.waveStarted<3400;
    this.extent+=((this.assemblyProgress===null?framing[this.mode]:Math.max(880,framing[this.mode]))-this.extent)*(reduced?1:1-Math.exp(-8*dt));
    this.currentPose=blendPose(this.previous,pose(this.mode,elapsed,reduced),reduced?1:elapsed/.36);
    if(elapsed>.36)this.previous=null;
    if(this.hasAttribute('guide'))this.animateConversation(now,dt,reduced);
    if(welcoming)this.welcomePose(now);
    this.bones=boneMatrices(this.currentPose);this.drawTime=reduced?0:now*.001;
    const active=this.drag||Math.abs(this.yawTarget-this.yaw)>.002||this.voice>.01||welcoming||this.mode!=='idle'||(this.assemblyProgress!==null&&this.assemblyProgress<1);
    const rate=this.renderGL?(active?60:32):(active?32:22);
    if(now-this.lastPaint>=(1000/rate)-1||reduced){this.paint();this.lastPaint=now;}
    if(!reduced||this.drag)this.wake();
  }

  paint(){
    const guide=this.hasAttribute('guide'),assembly=this.assemblyProgress;
    const particles=assembly===null&&this.hasAttribute('particles');
    // One atomic attribute controls all three surfaces. An old poster opacity,
    // a loading image event or a lost WebGL context can never expose two.
    if(!this.model){
      if(assembly!==null||particles){
        this.dataset.view='canvas';this.paintLoading(assembly??.56,particles);
      }else if(guide&&(this.speaking||this.listening)&&this.poster.naturalWidth){
        this.paintPortrait();this.dataset.view='canvas';
      }else this.dataset.view='poster';
      return;
    }
    const state={bones:this.bones,yaw:this.yaw,pitch:this.pitch,dissolve:this.dissolve,spread:this.spread,extent:this.extent,particles,guide,mouth:this.mouth,activity:this.voice>this.attention?this.voice*(.48+.52*this.mouth):-this.attention,assembly,time:this.drawTime};
    if(this.renderGL){
      this.renderGL(state);this.dataset.view='webgl';return;
    }
    const moving=this.mode!=='idle'||Math.abs(angularDifference(this.yaw,0))>.01||Math.abs(this.pitch)>.005;
    if(assembly===null&&!particles&&!moving&&!this.dissolve){
      if(guide){this.paintPortrait();this.dataset.view='canvas';}
      else this.dataset.view='poster';
      return;
    }
    if(!particles){
      this.renderSoftware??=createSoftwareRenderer(this.fallback,this.model);
      const surface=this.renderSoftware?.(state);
      if(surface&&(assembly!==null&&assembly<.99||this.dissolve>.001))this.paintSoftware(assembly,surface);
    }else this.paintSoftware(null,null);
    this.dataset.view='canvas';
  }

  // Low-cost first paint while the model fetches, or when it is unavailable.
  // Both the forming portrait and its particles live on a single clear canvas.
  paintLoading(progress,particles){
    const c=this.fallback,ctx=c.getContext('2d');if(!ctx)return;
    const w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),fit=Math.min(w/(particles?640:880),h/1536);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    ctx.clearRect(0,0,w,h);
    if(!particles&&progress>.2&&this.poster.naturalWidth){
      const reveal=clamp((progress-.2)/.73,0,1),dh=1536*fit,top=(h-dh)/2;
      ctx.save();ctx.beginPath();ctx.rect(0,top+dh*(1-reveal),w,dh*reveal+1);ctx.clip();
      ctx.drawImage(this.poster,(w-640*fit)/2,top,640*fit,dh);ctx.restore();
    }
    if(progress>=.99)return;
    if(!this.loadingDots){
      let seed=177;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      this.loadingDots=Array.from({length:720},()=>[random(),random(),random(),random()]);
    }
    const converge=progress*progress*(3-2*progress);
    const alpha=1-clamp((progress-.66)/.33,0,1);
    for(const [a,b,d,e] of this.loadingDots){
      const y=(b-.5)*1410;
      const waist=y>475?75:y>0?160:110;
      const x=(a-.5)*2*waist;
      ctx.fillStyle=d>.75?'#eaffff':d>.35?'#61d9ee':'#377caa';
      ctx.globalAlpha=alpha*(.26+.7*e);
      ctx.fillRect(w*.5+((d-.5)*960*(1-converge)+x*converge)*fit,h*.5-((a-.5)*1440*(1-converge)+y*converge)*fit,1+e,1+e);
    }
    ctx.globalAlpha=1;
  }

  paintPortrait(){
    if(!this.poster.naturalWidth)return;
    const c=this.fallback,ctx=c.getContext('2d');if(!ctx)return;
    const dpr=Math.min(1.5,devicePixelRatio||1);
    const w=Math.max(1,Math.round(c.clientWidth*dpr)),h=Math.max(1,Math.round(c.clientHeight*dpr));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    const fit=Math.min(w/640,h/1536);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.save();
    ctx.translate((w-640*fit)/2,(h-1536*fit)/2);ctx.scale(fit,fit);
    ctx.globalAlpha=1-this.dissolve;ctx.drawImage(this.poster,0,0,640,1536);
    const open=this.mouth;
    if(open>.025){
      // Preserve the real chin and lower lip. Shift their own texture within
      // the crease, then shade the gap under the upper row of teeth.
      ctx.save();ctx.beginPath();ctx.ellipse(318,208,34,15,0,0,tau);ctx.clip();
      ctx.drawImage(this.poster,280,197,75,26,280,197+5.8*open,75,26);
      ctx.fillStyle='#341c23';ctx.beginPath();ctx.moveTo(290,196);
      ctx.quadraticCurveTo(318,202,347,195);ctx.quadraticCurveTo(319,200+10*open,290,196);ctx.fill();ctx.restore();
    }
    ctx.lineCap='round';ctx.lineWidth=2.4;
    ctx.strokeStyle=this.listening?'#a6a8ff':'#58ecff';
    ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=2.8+this.mouth*3;
    ctx.beginPath();ctx.moveTo(370,137);ctx.lineTo(377,144);ctx.lineTo(383,145);ctx.lineTo(386,151);ctx.stroke();
    ctx.beginPath();ctx.ellipse(386,157,2.8,5.4,.14,0,tau);ctx.stroke();
    ctx.restore();
  }

  paintSoftware(assembly,surface){
    const c=this.fallback,ctx=c.getContext('2d');if(!ctx)return;
    if(!surface){
      const dpr=Math.min(1.5,devicePixelRatio||1),w=Math.max(1,c.clientWidth*dpr|0),h=Math.max(1,c.clientHeight*dpr|0);
      if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
      ctx.clearRect(0,0,w,h);
    }
    const w=c.width,h=c.height,fit=Math.min(w/this.extent,h/1536);
    const d=this.dissolve,step=assembly!==null?7:w<280?5:3,data=this.model.data;
    const palette=['#15536b','#247c98','#48a9bc','#78d2dc','#a4f2f3','#d9ffff'];
    ctx.globalAlpha=assembly===null?(surface?Math.min(1,d*7):1)*(1-d):1-clamp((assembly-.66)/.33,0,1);
    for(let j=0;j<this.model.light.length;j+=step){
      let [x,y,z]=projectSample(data,j,this.bones,this.yaw,this.pitch);
      const shade=clamp(Math.floor(this.model.light[j]/48+(z+115)/185),0,5);
      if(assembly!==null){
        const a=seedFloat(j+977),b=seedFloat(j+687152);
        const f=clamp((assembly-.02)/(.74+.2*b),0,1),t=1-f*f*(3-2*f);
        x=x*(1-t)+(a-.5)*940*t+Math.sin(5*t+b*tau)*85*t*(1-t);
        y=y*(1-t)+(b-.5)*1420*t+Math.sin(a*tau+3*t)*68*t*(1-t);
      }else{
        x+=Math.sin(j*71.7+1)*1050*d*d*this.spread;
        y+=Math.cos(j*23.91)*825*d*d*this.spread;
      }
      const size=Math.max(.8,(assembly===null?4.1:3.6)*fit);
      ctx.fillStyle=assembly!==null&&j%5===0?'#dfffff':palette[shade];ctx.fillRect(w*.5+x*fit,h*.5-y*fit,size,size);
    }
    ctx.globalAlpha=1;
  }
}

if(!customElements.get('mahendra-avatar'))customElements.define('mahendra-avatar',MahendraAvatar);

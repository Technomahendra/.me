import {STRIDE} from './rig.js';

const vertexSource=`
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aJoints;
attribute vec4 aWeights;
attribute vec4 aFrontRear;
attribute vec2 aSide;attribute vec3 aDiagonal;
uniform mat4 uBones[15];
uniform vec2 uScale;
uniform mediump vec2 uOrbit;
uniform mediump vec4 uPass;
uniform mediump vec3 uScatter;
uniform mediump vec4 uGuide;
varying mediump vec4 vFrontRear;
varying mediump vec2 vSide;
varying mediump vec3 vNormal;
varying mediump vec3 vPosition;
varying mediump float vNoise;
varying mediump vec3 vDiagonal;varying mediump vec3 vBindNormal;varying mediump vec2 vLocalCamera;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
void main(){
  vec3 bind=aPosition/16.;
  mat4 skin=uBones[int(aJoints.x)]*aWeights.x+uBones[int(aJoints.y)]*aWeights.y+
    uBones[int(aJoints.z)]*aWeights.z+uBones[int(aJoints.w)]*aWeights.w;
  // Localized jaw displacement follows the lower lip and chin in bind space.
  // It stays attached to the head when the character turns or gestures.
  float face=smoothstep(20.,71.,bind.z)*(1.-smoothstep(29.,71.,abs(bind.x+2.)));
  float lipLine=569.5+.004*(bind.x+2.)*(bind.x+2.);
  float jaw=face*(1.-smoothstep(lipLine-12.,lipLine+2.,bind.y))*smoothstep(510.,548.,bind.y);
  vec3 posed=bind+vec3(0.,-10.0,-2.8)*jaw*uGuide.y*uGuide.x;
  vec3 p=(skin*vec4(posed,1.)).xyz;
  float sy=sin(uOrbit.x),cy=cos(uOrbit.x),sx=sin(uOrbit.y),cx=cos(uOrbit.y);
  mat3 orbit=mat3(cy,-sy*sx,sy*cx,0.,cx,sx,-sy,-cy*sx,cy*cx);
  p=orbit*p;
  mat3 orientation=orbit*mat3(skin);
  vNormal=normalize(orientation*aNormal);vBindNormal=aNormal;
  vLocalCamera=vec2(orientation[0].z,orientation[2].z);
  vNoise=hash(bind*.14);
  if(uPass.x>0.5){
    vec3 seed=vec3(vNoise,hash(bind.zxy*.23+21.),hash(bind.yzx*.19+51.));
    if(uGuide.w>.5){
      float t=1.-smoothstep(.02,.76+.20*seed.y,uScatter.z);
      vec3 origin=(vec3(hash(bind.xzy*.17+33.),seed.yz)-.5)*vec3(940.,1420.,330.);
      p=mix(p,origin,t);
      p.x+=sin(t*5.+seed.y*6.28)*85.*t*(1.-t);
      p.y+=sin(seed.x*6.28+t*3.)*68.*t*(1.-t);
    }else{
    float elapsed=clamp((uScatter.x-.26*seed.y)/.74,0.,1.);
    p+=(seed-.5)*vec3(2200.,1860.,740.)*elapsed*elapsed*uScatter.y;
    p.x+=sin(5.*elapsed+seed.y*6.28)*104.*elapsed*uScatter.y;
    }
  }
  gl_Position=vec4(p.xy*uScale,-p.z*.00067,1.);
  gl_PointSize=max(1.,uPass.z*(.65+1.25*vNoise));
  vDiagonal=aDiagonal;vFrontRear=aFrontRear;vSide=aSide;vPosition=bind;
}`;

const fragmentSource=`
precision mediump float;
uniform sampler2D uFront;uniform sampler2D uRear;uniform sampler2D uProfile;uniform sampler2D uDiagonal;
uniform mediump vec2 uOrbit;uniform mediump vec4 uPass;uniform mediump vec3 uScatter;
uniform mediump vec4 uGuide;
varying mediump vec4 vFrontRear;varying mediump vec2 vSide;varying mediump vec3 vNormal;
varying mediump vec3 vPosition;varying mediump float vNoise;
varying mediump vec3 vDiagonal;varying mediump vec3 vBindNormal;varying mediump vec2 vLocalCamera;
float hashCell(vec2 p){
  vec2 cell=fract(p*vec2(.067,.113));
  return fract(43.*cell.x+47.*cell.y+71.*cell.x*cell.y);
}
float trace(vec2 p,vec2 a,vec2 b){
  vec2 line=b-a;
  float along=clamp(dot(p-a,line)/dot(line,line),0.,1.);
  return 1.-smoothstep(.75,2.1,length(p-a-line*along));
}
vec3 guideMaterial(vec3 base,float rim){
  float activity=abs(uGuide.z);
  float technical=1.-uGuide.w;
  float open=uGuide.y;
  float warmSkin=smoothstep(.032,.14,base.r-base.b);
  float cloth=(1.-warmSkin)*(1.-smoothstep(478.,536.,vPosition.y))*(1.-smoothstep(.28,.64,max(base.r,base.g)));
  vec3 shaded=mix(base,base*vec3(.76,.97,1.15)+vec3(.008,.016,.033),cloth*.86*technical);
  vec3 edge=mix(vec3(.12,.14,.52),vec3(.04,.75,.89),.57+.39*sin(vPosition.y*.008));
  shaded+=technical*edge*rim*(.13+.08*activity);
  // Fine woven light on the outer silhouette fades before reaching the face.
  float filament=smoothstep(.80,.99,cos(vPosition.y*.21));
  shaded+=vec3(.02,.17,.23)*filament*cloth*technical*(.24+.76*rim);
  float fx=(vPosition.x+2.)/30.;
  float lipLine=569.5+3.6*fx*fx;
  float lip=vPosition.y-lipLine;
  float width=max(0.,1.-fx*fx);
  float aperture=smoothstep(-6.*open*width-1.,-6.*open*width+.6,lip)*
                 (1.-smoothstep(-.7,.35,lip))*(1.-smoothstep(.82,1.,abs(fx)));
  float frontJaw=smoothstep(32.,72.,vPosition.z)*smoothstep(-.10,.48,vBindNormal.z);
  shaded=mix(shaded,vec3(.088,.033,.038),open*aperture*frontJaw*.82);
  // One cyan earpiece and a short etched circuit wrap around the right temple.
  vec2 uv=vec2(atan(vPosition.x,vPosition.z)*78.,768.-vPosition.y);
  float led=1.-smoothstep(1.3,3.,length(uv-vec2(94.,158.)));
  float ring=1.-smoothstep(.72,2.,abs(length(uv-vec2(94.,158.))-5.3));
  float wire=max(trace(uv,vec2(93.,152.),vec2(86.,145.)),trace(uv,vec2(86.,145.),vec2(78.,145.)));
  wire=max(wire,trace(uv,vec2(78.,145.),vec2(70.,137.)));
  float circuit=max(max(led,ring*.78),wire*.67);
  vec3 accent=mix(vec3(.10,.82,1.),vec3(.50,.54,1.),smoothstep(.08,.8,-uGuide.z));
  shaded=mix(shaded,accent,clamp(circuit*technical*(.76+.24*activity),0.,1.));
  float jacket=1.-smoothstep(16.,30.,abs(vPosition.x-82.));
  float band=1.-smoothstep(1.,3.,abs(vPosition.y-337.-.17*vPosition.x));
  shaded+=accent*jacket*band*cloth*technical*smoothstep(.3,.7,vBindNormal.z)*(.53+.36*activity);
  return shaded;
}
void main(){
  vec4 front=texture2D(uFront,vFrontRear.xy),rear=texture2D(uRear,vFrontRear.zw),side=texture2D(uProfile,vSide);
  vec2 cam=normalize(vLocalCamera+vec2(.00001));float facing=cam.y;
  float lateral=abs(cam.x),oblique=pow(abs(2.*cam.x*cam.y),.72);
  float surfaceSide=smoothstep(.52,.82,abs(normalize(vBindNormal).x));
  float head=smoothstep(490.,550.,vPosition.y);
  float temple=1.-smoothstep(33.,57.,vPosition.z*sign(facing));
  surfaceSide=mix(surfaceSide,temple,head);
  lateral=mix(lateral*lateral*lateral,surfaceSide,oblique*.96);
  vec3 weights=vec3((1.-lateral)*smoothstep(-.18,.18,facing),(1.-lateral)*(1.-smoothstep(-.18,.18,facing)),lateral);
  vec3 textureAlpha=vec3(front.a,rear.a,side.a);
  float coverage=dot(weights,textureAlpha);
  weights*=max(vec3(.035),textureAlpha);
  vec3 color=(front.rgb*weights.x+rear.rgb*weights.y+side.rgb*weights.z)/max(.001,dot(weights,vec3(1.)));
  float diagMix=smoothstep(.12,.82,oblique)*smoothstep(.04,.36,facing)*smoothstep(320.,410.,vPosition.y);
  vec4 diagonal=texture2D(uDiagonal,vec2(cam.x>0.?vDiagonal.x:vDiagonal.y,vDiagonal.z));
  color=mix(color,diagonal.rgb,diagMix*smoothstep(.25,.82,diagonal.a));
  float light=dot(color,vec3(.25,.59,.16)),rim=pow(1.-clamp(vNormal.z,0.,1.),2.);
  float dissolving=uScatter.x;
  if(uPass.x<.5){
    if(uGuide.w>.5){
      float grain=hashCell(floor(vPosition.xy*.145));
      float threshold=.20+.73*(.72*clamp(.5+vPosition.y/1536.,0.,1.)+.28*grain);
      if(uScatter.z<threshold)discard;
    }
    if(dissolving>0.){
      float grain=fract(sin(dot(floor(vPosition.xy*.145),vec2(.415,.781)))*470.);
      float edge=.31*(.5+vPosition.y/1536.)+.69*grain;
      if(edge<dissolving)discard;
    }
    if(uPass.y>.5)color=vec3(.005,.022,.032)+vec3(.012,.05,.065)*light;
    else if(uGuide.w<.5)color=color*vec3(.98,1.,1.015)+vec3(.01,.042,.051)*rim;
    if(uGuide.x>.5 && uPass.y<.5)color=guideMaterial(color,rim);
    // Mesh multisampling handles the geometric edge; source alpha supplies
    // the soft coverage of hair, cuffs and shoes within the painted contour.
    float alpha=uGuide.w>.5?mix(1.,smoothstep(.025,.72,coverage),rim):1.;
    gl_FragColor=vec4(color,alpha);
  }else{
    vec2 d=gl_PointCoord*2.-1.;float radius=dot(d,d);if(radius>1.)discard;
    float sparkle=light*.95+.22*vNoise+.16*rim;
    vec3 glow=mix(vec3(.015,.34,.52),vec3(.55,.98,1.),smoothstep(.09,.55,sparkle));
    glow=mix(glow,vec3(.91,1.,1.),smoothstep(.62,.98,sparkle));
    float brightness=(.32+.68*smoothstep(.025,.63,sparkle))*(.84+.16*vNoise);
    float alpha=(1.-smoothstep(.34,1.,radius))*(.59+.41*brightness);
    if(uGuide.w>.5){
      float density=.085+.18*sin(uScatter.z*3.14159);
      if(vNoise>density)discard;
      glow=mix(glow,vec3(.85,.99,1.),smoothstep(.61,.90,fract(vNoise*117.3))*.76);
      brightness=.43+.57*brightness;
      alpha*=(.63+.37*sin(6.28*vNoise+uPass.w*.63)*sin(6.28*vNoise+uPass.w*.63))*(1.-smoothstep(.66,.99,uScatter.z));
    }else if(uPass.y<.5)alpha*=clamp(dissolving*7.,0.,1.)*(1.-smoothstep(.65,1.,dissolving));
    gl_FragColor=vec4(glow*brightness,alpha);
  }
}`;

function programFor(gl){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);return p;
}

export function createRenderer(canvas,model){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl)return null;
  const program=programFor(gl);
  const uniforms=Object.fromEntries(['uBones[0]','uScale','uOrbit','uPass','uScatter','uFront','uRear','uProfile','uDiagonal','uGuide'].map(n=>[n,gl.getUniformLocation(program,n)]));
  const attributes=[
    ['aPosition',3,gl.SHORT,false,0],['aNormal',3,gl.BYTE,true,6],
    ['aJoints',4,gl.UNSIGNED_BYTE,false,10],['aWeights',4,gl.UNSIGNED_BYTE,true,14],
    ['aFrontRear',4,gl.UNSIGNED_SHORT,true,18],['aSide',2,gl.UNSIGNED_SHORT,true,26],['aDiagonal',3,gl.UNSIGNED_SHORT,true,30],
  ].map(([name,...desc])=>[gl.getAttribLocation(program,name),...desc]);
  const makeBuffer=(target,bytes)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,bytes,gl.STATIC_DRAW);return b;};
  const body=makeBuffer(gl.ARRAY_BUFFER,model.vertices),cloud=makeBuffer(gl.ARRAY_BUFFER,model.points);
  makeBuffer(gl.ELEMENT_ARRAY_BUFFER,model.indices);
  const bind=b=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    for(const [loc,size,type,normalized,offset] of attributes){
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,normalized,STRIDE,offset);
    }
  };
  for(const [i,image] of model.textures.entries()){
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.uniform1i(uniforms[['uFront','uRear','uProfile','uDiagonal'][i]],i);
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  return function render({bones,yaw,pitch,particles,dissolve,spread,extent,guide=false,mouth=0,activity=0,assembly=null,time=0}){
    const ratio=Math.min(devicePixelRatio||1,1.75),width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const fit=Math.min(width/extent,height/1536);
    gl.viewport(0,0,width,height);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniforms['uBones[0]'],false,bones);
    gl.uniform2f(uniforms.uScale,fit*2/width,fit*2/height);gl.uniform2f(uniforms.uOrbit,yaw,pitch);
    gl.uniform3f(uniforms.uScatter,dissolve,spread,assembly??0);
    gl.uniform4f(uniforms.uGuide,guide?1:0,mouth,activity,assembly!==null?1:0);
    const size=Math.max(1.4,fit*(assembly===null?6.6:8.0));
    gl.uniform4f(uniforms.uPass,0,particles?1:0,size,time);
    if(dissolve<.99&&(assembly===null||assembly>.2)){
      bind(body);gl.disable(gl.BLEND);gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_SHORT,0);
    }
    if(particles||dissolve>.001||(assembly!==null&&assembly<.99)){
      bind(cloud);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      gl.depthMask(false);gl.uniform4f(uniforms.uPass,1,particles?1:0,size,time);
      // A small depth allowance keeps sampled points on the front skin visible.
      gl.depthRange(0,.996);gl.drawArrays(gl.POINTS,0,model.points.length/STRIDE);gl.depthRange(0,1);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
  };
}

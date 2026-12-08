// Software rasterizer for devices without WebGL. All poses use the same skinned
// mesh, depth buffer and four photographic views as the accelerated renderer.
import {STRIDE} from './rig.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palettes=new WeakMap();
function texturesFor(model){
  if(palettes.has(model))return palettes.get(model);
  const atlas=model.textures.map(image=>{
    const canvas=document.createElement('canvas'),scale=Math.min(1,960/image.height);
    canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return {width:canvas.width,height:canvas.height,data:ctx.getImageData(0,0,canvas.width,canvas.height).data};
  });
  palettes.set(model,atlas);return atlas;
}
export function createSoftwareRenderer(canvas,model){
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  const src=new DataView(model.vertices.buffer,model.vertices.byteOffset,model.vertices.byteLength);
  const count=src.byteLength/STRIDE,coords=new Float32Array(count*3),joints=new Uint8Array(count*4);
  const weights=new Float32Array(count*4),uv=new Float32Array(count*9);
  for(let i=0;i<count;i++){
    const b=i*STRIDE;
    for(let k=0;k<3;k++)coords[i*3+k]=src.getInt16(b+2*k,true)/16;
    for(let k=0;k<4;k++){joints[i*4+k]=src.getUint8(b+10+k)*16;weights[i*4+k]=src.getUint8(b+14+k)/255;}
    for(let k=0;k<9;k++)uv[i*9+k]=src.getUint16(b+18+k*2,true)/65535;
  }
  const sx=new Float32Array(count),sy=new Float32Array(count),sz=new Float32Array(count);
  const sampleCanvas=document.createElement('canvas'),sampleCtx=sampleCanvas.getContext('2d');
  let zbuffer,frame,atlas;
  return function render({bones,yaw,pitch,extent,assembly,guide,mouth,dissolve}){
    const ratio=Math.min(1.35,devicePixelRatio||1,780/Math.max(1,canvas.clientHeight));
    const outW=Math.max(1,Math.round(canvas.clientWidth*ratio)),outH=Math.max(1,Math.round(canvas.clientHeight*ratio));
    const samples=assembly===null?1:Math.min(1.6,1080/outH);
    const w=Math.round(outW*samples),h=Math.round(outH*samples);
    if(outW!==canvas.width||outH!==canvas.height){canvas.width=outW;canvas.height=outH;}
    if(!frame||w!==frame.width||h!==frame.height){
      sampleCanvas.width=w;sampleCanvas.height=h;
      frame=ctx.createImageData(w,h);zbuffer=new Float32Array(w*h);
    }
    frame.data.fill(0);zbuffer.fill(-Infinity);atlas??=texturesFor(model);
    const fit=Math.min(w/extent,h/1536),cy=Math.cos(yaw),ry=Math.sin(yaw),cp=Math.cos(pitch),rp=Math.sin(pitch);
    for(let i=0;i<count;i++){
      const ix=i*3,x=coords[ix],z=coords[ix+2];let y=coords[ix+1];
      if(guide&&mouth>.01&&z>28&&Math.abs(x+2)<51&&y>521&&y<569.5+.003*(x+2)**2){
        const jaw=clamp((569.5+.003*(x+2)**2-y)/12,0,1)*clamp((y-521)/26,0,1)*clamp((51-Math.abs(x+2))/19,0,1);
        y-=mouth*jaw*9;
      }
      let px=0,py=0,pz=0;
      for(let k=i*4;k<i*4+4;k++){
        const v=weights[k];if(!v)continue;const b=joints[k];
        px+=(bones[b]*x+bones[b+4]*y+bones[b+8]*z+bones[b+12])*v;
        py+=(bones[b+1]*x+bones[b+5]*y+bones[b+9]*z+bones[b+13])*v;
        pz+=(bones[b+2]*x+bones[b+6]*y+bones[b+10]*z+bones[b+14])*v;
      }
      const dz=px*ry+pz*cy;
      sx[i]=w*.5+(px*cy-pz*ry)*fit;sy[i]=h*.5-(py*cp-dz*rp)*fit;sz[i]=py*rp+dz*cp;
    }
    const index=model.indices,dst=frame.data;
    for(let k=0;k<index.length;k+=3){
      const a=index[k],b=index[k+1],c=index[k+2],x=sx[a],y=sy[a],bx=sx[b]-x,by=sy[b]-y,cx=sx[c]-x,dy=sy[c]-y;
      const det=bx*dy-by*cx;if(Math.abs(det)<.025)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,x+bx,x+cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(x,x+bx,x+cx)-.5));
      const y0=Math.max(0,Math.ceil(Math.min(y,y+by,y+dy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(y,y+by,y+dy)-.5));
      if(x1<x0||y1<y0)continue;
      const modelY=(coords[a*3+1]+coords[b*3+1]+coords[c*3+1])/3;
      let bits=Math.imul(k^(k>>>16),0x21f0aaad);
      bits=Math.imul(bits^(bits>>>15),0x735a2d97);
      const seed=((bits^(bits>>>15))>>>0)/4294967296;
      if(assembly!==null&&assembly<.20+.73*(.72*clamp(.5+modelY/1536,0,1)+.28*seed))continue;
      if(dissolve>0&&.31*(.5+modelY/1536)+.69*seed<dissolve)continue;
      const diag=modelY>422&&cy>.28&&cy<.87;
      const side=Math.abs(ry)>.76&&!diag;
      const tex=atlas[diag?3:side?2:cy<0?1:0];
      const ui=diag?(ry>0?6:7):side?4:cy<0?2:0,vi=diag?8:ui+1;
      const au=uv[a*9+ui]*tex.width,av=uv[a*9+vi]*tex.height;
      const du=uv[b*9+ui]*tex.width-au,dv=uv[b*9+vi]*tex.height-av;
      const eu=uv[c*9+ui]*tex.width-au,ev=uv[c*9+vi]*tex.height-av;
      const az=sz[a],bz=sz[b]-az,cz=sz[c]-az,inv=1/det;
      for(let py=y0;py<=y1;py++){
        const yy=py+.5-y;
        for(let px=x0;px<=x1;px++){
          const xx=px+.5-x,u=(xx*dy-yy*cx)*inv,v=(bx*yy-by*xx)*inv;
          if(u<0||v<0||u+v>1)continue;
          const offset=py*w+px,z=az+u*bz+v*cz;if(z<=zbuffer[offset])continue;
          const tx=clamp(Math.floor(au+u*du+v*eu),0,tex.width-1),ty=clamp(Math.floor(av+u*dv+v*ev),0,tex.height-1),t=(ty*tex.width+tx)*4;
          if(tex.data[t+3]<28)continue;
          const n=offset*4;zbuffer[offset]=z;
          dst[n]=tex.data[t];dst[n+1]=tex.data[t+1];dst[n+2]=tex.data[t+2];dst[n+3]=assembly===null?255:Math.min(255,tex.data[t+3]*1.4);
        }
      }
    }
    if(samples>1){
      // Downsample premultiplied coverage against transparency so the natural
      // silhouette composites cleanly over any background.
      sampleCtx.putImageData(frame,0,0);
      ctx.clearRect(0,0,outW,outH);ctx.imageSmoothingEnabled=true;
      ctx.drawImage(sampleCanvas,0,0,outW,outH);
    }else ctx.putImageData(frame,0,0);
    return {w:outW,h:outH,fit:fit/samples};
  };
}

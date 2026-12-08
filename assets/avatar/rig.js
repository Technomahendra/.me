export const STRIDE = 36;
const clamp = (x, low=0, high=1) => Math.max(low, Math.min(high, x));
export const modes = ['idle','wave','walk','run','dance','scan','guardrail active'];

// Bind-space pivots, in the same coordinates as the textured surface.
const skeleton = [
  [-1,0,-50,0], [0,0,-64,-4], [1,0,510,-10],
  [1,-162,403,-23], [3,-196,169,-22], [4,-199,-69,40],
  [1,162,403,-23], [6,194,169,-22], [7,199,-69,40],
  [0,-68,-52,-4], [9,-99,-363,-2], [10,-99,-669,-6],
  [0,68,-52,-4], [12,112,-363,-2], [13,142,-669,-6],
];
export const boneCount = skeleton.length;

export function pose(mode, seconds, still=false) {
  const result = new Float32Array(3 + boneCount*3);
  const put = (id,x=0,y=0,z=0) => {
    const i=3+id*3;result[i]+=x;result[i+1]+=y;result[i+2]+=z;
  };
  const t=still ? (mode==='wave' ? .87 : .53) : seconds;
  // Continuous breathing and a modest weight shift anchor every motion.
  const breath=Math.sin(t*1.65), sway=Math.sin(t*.77);
  result[0]=1.8*sway;
  put(1,.009*breath,.009*sway,.007*sway);
  put(2,.009*Math.sin(t*.87),.025*Math.sin(t*.62),-.007*sway);
  if (mode==='wave') {
    const beat=Math.sin(t*8);
    put(6,-.30,-.12,.40); put(7,-.60,-.13,2.16+.17*beat); put(8,.07,-.06,.17*beat);
    put(3,.04,.06,-.042);put(1,.018,.045,-.023);put(2,-.035,-.06,.035);
  } else if (mode==='walk'||mode==='run') {
    const run=mode==='run',phase=t*(run?9.4:5.2);
    const stride=run?.82:.45,arm=run?.67:.34;
    result[1]=(run?23:9)*Math.abs(Math.cos(phase));
    result[0]+=(run?6:4)*Math.cos(phase);
    put(1,run?.13:.035,.07*Math.cos(phase));put(2,run?-.08:-.015);
    for (let leg=0;leg<2;leg++) {
      const p=phase+Math.PI*leg,s=Math.sin(p),c=Math.cos(p), hip=leg?12:9, shoulder=leg?6:3;
      put(hip,-s*stride,0,(leg?1:-1)*.018);
      put(hip+1,(run?1.12:.55)*Math.max(0,-c));
      put(hip+2,s*.15-.16*Math.max(0,-c));
      put(shoulder,s*arm,0,(leg?1:-1)*.035);
      put(shoulder+1,run?-.97-.2*c:-.14-.11*c);
    }
  } else if (mode==='dance') {
    const p=t*4.8,s=Math.sin(p),c=Math.cos(p);
    result[0]=24*s;result[1]=10*Math.abs(c);
    put(0,0,.13*s,.04*s);put(1,.045*c,-.19*s,.10*s);put(2,.045*c,.14*s,-.08*s);
    put(3,-.4-.32*c,-.12,-.43-.28*s);put(4,-.55-.24*s,0,-.68+.4*c);
    put(6,-.4+.32*c,.12,.43-.28*s);put(7,-.55+.24*s,0,.68+.4*c);
    put(9,-.2-.2*c,0,-.055);put(10,.25+.23*c);
    put(12,-.2+.2*c,0,.055);put(13,.25-.23*c);
  } else if (mode==='scan') {
    const side=Math.sin(t*1.1);
    put(1,.025,.12*side);put(2,-.10+.04*Math.sin(t*1.6),.46*side);
    put(6,-.54,-.31,.12);put(7,-1.23,-.08,.25);put(8,-.2,.16*side,.09);
    put(3,.10,.05,-.04);put(4,-.1);
  } else if (mode==='guardrail active') {
    const pulse=.045*Math.sin(t*2.7);
    put(1,.055,-.09);put(2,-.04,.10);
    put(3,-.75,-.22,-.23);put(4,-.70,-.09,.21);put(5,.69+pulse,0,.07);
    put(6,-.81,.16,.17);put(7,-.72,.12,-.23);put(8,.76+pulse,0,-.07);
    put(9,-.11,0,-.045); put(10,.12);put(12,.06,0,.045);
  }
  return result;
}

export function blendPose(from,to,amount) {
  if (amount>=1 || !from) return to;
  const f=clamp(amount);const e=f*f*(3-2*f);
  for (let i=0;i<to.length;i++) to[i]=from[i]+(to[i]-from[i])*e;
  return to;
}

export function boneMatrices(poseData) {
  const out=new Float32Array(boneCount*16);
  for (let i=0;i<boneCount;i++) {
    const [parent,x,y,z]=skeleton[i], base=3+i*3;
    const sx=Math.sin(poseData[base]),cx=Math.cos(poseData[base]);
    const sy=Math.sin(poseData[base+1]),cy=Math.cos(poseData[base+1]);
    const sz=Math.sin(poseData[base+2]),cz=Math.cos(poseData[base+2]);
    const m=[cz*cy,sz*cy,-sy,0,cz*sy*sx-sz*cx,sz*sy*sx+cz*cx,cy*sx,0,
      cz*sy*cx+sz*sx,sz*sy*cx-cz*sx,cy*cx,0,0,0,0,1];
    m[12]=x-m[0]*x-m[4]*y-m[8]*z;
    m[13]=y-m[1]*x-m[5]*y-m[9]*z;
    m[14]=z-m[2]*x-m[6]*y-m[10]*z;
    const dest=i*16;
    if (parent<0) {
      m[12]+=poseData[0];m[13]+=poseData[1];m[14]+=poseData[2];out.set(m,dest);
    } else {
      const p=16*parent;
      for (let col=0;col<4;col++) for(let row=0;row<4;row++) {
        const c=col*4;
        out[dest+c+row]=out[p+row]*m[c]+out[p+4+row]*m[c+1]+out[p+8+row]*m[c+2]+out[p+12+row]*m[c+3];
      }
    }
  }
  return out;
}

export function readMesh(buffer) {
  const view=new DataView(buffer);
  if (view.getUint32(0,false)!==0x4d504132) throw new Error('Unrecognized avatar surface');
  const count=view.getUint32(4,true), indexCount=view.getUint32(8,true);
  const offset=16+count*STRIDE;
  if (view.getUint32(12,true)!==STRIDE || buffer.byteLength!==offset+2*indexCount) throw new Error('Incomplete avatar surface');
  return {vertices:new Uint8Array(buffer,16,count*STRIDE),indices:new Uint16Array(buffer,offset,indexCount)};
}

function sampleSurface(mesh,count) {
  const src=new DataView(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength), idx=mesh.indices;
  const areas=new Float64Array(idx.length/3);
  let total=0, seed=4114499;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pt=(v,k)=>src.getInt16(v*STRIDE+k*2,true)/16;
  for(let j=0;j<idx.length;j+=3) {
    const [a,b,c]=[idx[j],idx[j+1],idx[j+2]];
    const ax=pt(b,0)-pt(a,0),ay=pt(b,1)-pt(a,1),az=pt(b,2)-pt(a,2);
    const bx=pt(c,0)-pt(a,0),by=pt(c,1)-pt(a,1),bz=pt(c,2)-pt(a,2);
    total+=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);
    areas[j/3]=total;
  }
  const bytes=new Uint8Array(STRIDE*count), dest=new DataView(bytes.buffer);
  for(let i=0;i<count;i++) {
    let lo=0,hi=areas.length-1;const pick=random()*total;
    while(lo<hi) {const mid=(lo+hi)>>1;if(areas[mid]<pick)lo=mid+1;else hi=mid;}
    const ids=[idx[lo*3],idx[lo*3+1],idx[lo*3+2]].map(v=>v*STRIDE);
    const s=Math.sqrt(random()),v=random(),f=[1-s,s*(1-v),s*v],off=i*STRIDE;
    for(let k=0;k<3;k++) {
      dest.setInt16(off+2*k,Math.round(ids.reduce((acc,j,a)=>acc+src.getInt16(j+2*k,true)*f[a],0)),true);
      dest.setInt8(off+6+k,Math.round(ids.reduce((acc,j,a)=>acc+src.getInt8(j+6+k)*f[a],0)));
    }
    const nearest=ids[f.indexOf(Math.max(...f))];
    bytes.set(mesh.vertices.subarray(nearest+10,nearest+18),off+10);
    for(let k=0;k<9;k++)dest.setUint16(off+18+2*k,Math.round(ids.reduce((acc,j,a)=>acc+src.getUint16(j+18+2*k,true)*f[a],0)),true);
  }
  return bytes;
}

const asset = name=>new URL(name,import.meta.url).href;
export const posterUrl=asset('mahendra-fullbody.webp');
let source;
export function loadModel() {
  const image=async url=>{const im=new Image();im.src=url;await im.decode();return im;};
  source??=Promise.all([
    fetch(asset('mahendra.mesh')).then(r=>{if(!r.ok)throw new Error('Avatar mesh unavailable');return r.arrayBuffer();}).then(readMesh),
    ...[posterUrl,asset('mahendra-rear.webp'),asset('mahendra-profile.webp'),asset('mahendra-three-quarter.webp')].map(image),
  ]).then(([mesh,...textures])=>{
    const points=sampleSurface(mesh,11520);
    const data=new DataView(points.buffer);
    const c=document.createElement('canvas');c.width=160;c.height=384;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(textures[0],0,0,160,384);
    const rgba=ctx.getImageData(0,0,160,384).data,light=new Uint8Array(points.length/STRIDE);
    for(let i=0;i<light.length;i++){
      const x=Math.min(159,data.getUint16(i*STRIDE+18,true)*160/65535|0);
      const y=Math.min(383,data.getUint16(i*STRIDE+20,true)*384/65535|0);
      const n=(x+y*160)*4;light[i]=.24*rgba[n]+.62*rgba[n+1]+.14*rgba[n+2];
    }
    return {...mesh,points,textures,data,light};
  }).catch(e=>{source=undefined;throw e;});
  return source;
}

export function projectSample(data, index, bones, yaw, pitch) {
  const base=index*STRIDE;
  const x=data.getInt16(base,true)/16,y=data.getInt16(base+2,true)/16,z=data.getInt16(base+4,true)/16;
  let px=0,py=0,pz=0;
  for(let j=0;j<4;j++){
    const w=data.getUint8(base+14+j)/255;if(!w)continue;
    const k=data.getUint8(base+10+j)*16;
    px+=(bones[k]*x+bones[k+4]*y+bones[k+8]*z+bones[k+12])*w;
    py+=(bones[k+1]*x+bones[k+5]*y+bones[k+9]*z+bones[k+13])*w;
    pz+=(bones[k+2]*x+bones[k+6]*y+bones[k+10]*z+bones[k+14])*w;
  }
  const ox=px*Math.cos(yaw)-pz*Math.sin(yaw),oz=px*Math.sin(yaw)+pz*Math.cos(yaw);
  return [ox,py*Math.cos(pitch)-oz*Math.sin(pitch),py*Math.sin(pitch)+oz*Math.cos(pitch)];
}

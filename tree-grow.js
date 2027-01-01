/* tree-grow.js — 나무 뼈대(trees/trees.bin.gz)에서 가지와 잔가지 카드를 키우고, 잔가지와 껍질 그림을 풀어 둔다. trees.js 의 일꾼(Worker)
   한 뼈대에서 세 단계(가까이 close, 보통 avenue, 멀리 block)가 나온다. 단계가 바뀌어도 줄기와 잔가지 자리가 같아 윤곽이 바뀌지 않는다.
   키우는 방법은 KO-OP(yj-yu/koreaworld-rpg, public/props-ext/tree-grow.js, AGPL-3.0-or-later, 원본 bikenyc)를 고쳐 썼다. koop/NOTICE.txt 참고.
   일꾼을 못 쓰는 브라우저에서는 같은 파일을 화면 쪽에서 읽어 쓴다(self.TreeGrow). 파일 만들기는 tools/trees/ */
(function(){
"use strict";
const TILE=1.15,Q=1500;// 껍질 그림 한 장 폭(m), 자리 눈금 1/1500 m
/* cut: 이보다 가는 가지는 그리지 않는다, least: 그리는 가장 가는 굵기, slack: 빼도 되는 점이 벗어나는 거리(m), sides: 굵기별 각 수, fold: 카드를 접는다, every: 잔가지 몇 개에 하나 */
const LEVELS=[
  {cut:.0060,least:.0062,slack:.018,sides:r=>r>.1?13:r>.045?8:r>.024?5:r>.014?4:3,fold:true,every:1,roots:[-.6,-.12,0,.05,.12,.24,.45,.8]},
  {cut:.0105,least:.012,slack:.04,sides:r=>r>.1?9:r>.045?6:r>.024?4:3,every:1,roots:[-.6,0,.10,.30,.75]},
  {cut:.021,least:.024,slack:.11,sides:r=>r>.09?6:r>.04?4:3,every:3,roots:[-.6,.05,.45]}];
// 잎이 진 나무는 가지가 다 보인다: 가는 가지까지 그리고 끝을 뾰족하게
const BARE=[LEVELS[0],{...LEVELS[1],cut:.0048,least:.0085,slack:.05,point:true},{...LEVELS[2],cut:.0062,least:.015,slack:.13,point:true}];
const chance=(a,b)=>{let n=Math.imul(a+1013904242,1540483477)^Math.imul(b+1,461845907);n=Math.imul(n^n>>>15,739982445);return ((n^n>>>12)>>>0)/4294967296;};

/* ───────── 뼈대 읽기 ───────── */
async function unzip(buf){
  const h=new Uint8Array(buf,0,2);if(h[0]!==0x1f||h[1]!==0x8b)return buf;
  if(self.DecompressionStream)return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  if(!self.pako){if(self.importScripts)importScripts(new URL("vendor/pako-inflate.min.js",self.location.href).href);else await new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/pako-inflate.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
  const o=pako.ungzip?pako.ungzip(new Uint8Array(buf)):pako.inflate(new Uint8Array(buf));return o.buffer.slice(o.byteOffset,o.byteOffset+o.byteLength);
}
function parse(buf){
  const n=new DataView(buf).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));let at=4+n;const B=new Uint8Array(buf);
  // Keep only the byte lanes needed for the next season. Views of even
  // one of them would also hold all the original coordinate lanes.
  const bytes=k=>{const a=B.slice(at,at+k);at+=k;return a;};
  function wide(k,signed=false){
    const out=signed?new Int16Array(k):new Uint16Array(k);
    for(let i=0;i<k;i++){
      const v=B[at+i]|B[at+k+i]<<8;
      // Only the deltas are signed 16-bit. Accumulated coordinates use Number.
      out[i]=signed?(v>>>1)^-(v&1):v;
    }
    at+=2*k;return out;
  }
  const {chains:C,points:P,sprays:S}=J,len=wide(C),x=wide(P,true),y=wide(P,true),z=wide(P,true),r=bytes(P),s=bytes(P);
  const px=wide(S,true),py=wide(S,true),pz=wide(S,true),al=[bytes(S),bytes(S)],fa=bytes(S),op=[bytes(S),bytes(S)],sz=bytes(S),sk=bytes(S);
  let c=0,p=0,q=0;for(const t of J.trees){t.c0=c;t.p0=p;t.s0=q;for(let i=0;i<t.c;i++)p+=len[c+i];c+=t.c;q+=t.s;}
  return {J,len,x,y,z,r,s,px,py,pz,al,fa,op,sz,sk};
}
const unoct=(a,b,o)=>{let x=a/127.5-1,z=b/127.5-1,y=1-Math.abs(x)-Math.abs(z);if(y<0){const t=x;x=(1-Math.abs(z))*(x<0?-1:1);z=(1-Math.abs(t))*(z<0?-1:1);}const m=Math.hypot(x,y,z)||1;o[0]=x/m;o[1]=y/m;o[2]=z/m;return o;};

/* ───────── 한 덩어리로 모으는 통: 자리 int16x4(4번째는 표식), 기준점 int16x4(4번째는 솎는 차례), 방향 int8x4(4번째는 하늘 열림), 그림 자리 uint16x2 ───────── */
class Bag{
  constructor(n,i){
    this.n=this.i=0;
    this.P=new Int16Array(n*4);this.A=new Int16Array(n*4);
    this.N=new Int8Array(n*4);this.U=new Uint16Array(n*2);this.I=new Uint32Array(i);
  }
  v(x,y,z,w,ax,ay,az,rank,nx,ny,nz,s,u,v){
    const i=this.n++,a=i*4,b=i*2,P=this.P,A=this.A,N=this.N;
    P[a]=x*Q;P[a+1]=y*Q;P[a+2]=z*Q;P[a+3]=w;A[a]=ax*Q;A[a+1]=ay*Q;A[a+2]=az*Q;A[a+3]=rank;N[a]=nx*127;N[a+1]=ny*127;N[a+2]=nz*127;N[a+3]=s*127;this.U[b]=u;this.U[b+1]=v;return i;
  }
  t(a,b,c){const I=this.I;I[this.i++]=a;I[this.i++]=b;I[this.i++]=c;}
}
function thin(p,count,slack,keep){
  keep.fill(0,0,count);keep[0]=keep[count-1]=1;const spans=[0,count-1];
  while(spans.length){
    const to=spans.pop(),from=spans.pop(),a=from*5,b=to*5,dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],len=dx*dx+dy*dy+dz*dz||1e-9;let worst=slack,at=-1;
    for(let i=from+1;i<to;i++){const o=i*5,t=Math.min(1,Math.max(0,((p[o]-p[a])*dx+(p[o+1]-p[a+1])*dy+(p[o+2]-p[a+2])*dz)/len)),off=Math.hypot(p[o]-p[a]-t*dx,p[o+1]-p[a+1]-t*dy,p[o+2]-p[a+2]-t*dz)+Math.abs(p[o+3]-p[a+3]-t*(p[b+3]-p[a+3]))*2;if(off>worst){worst=off;at=i;}}
    if(at>0){keep[at]=1;spans.push(from,at,at,to);}
  }
}
// Decode each branch once. Keep its point selection per level so we can
// allocate the five buffers at their final sizes, including sparse winter tips.
function points(D){
  const q=D.J.q,coords=new Float64Array(D.x.length*5);
  let at=0;
  return Array.from(D.len,count=>{
    const p=coords.subarray(at*5,(at+count)*5);
    let X=0,Y=0,Z=0,R=0,S=0;
    for(let i=0;i<count;i++,at++){X+=D.x[at];Y+=D.y[at];Z+=D.z[at];R=R+D.r[at]&255;S=S+D.s[at]&255;const o=i*5;p[o]=X/q;p[o+1]=Y/q;p[o+2]=Z/q;p[o+3]=.002*2**(R/34);p[o+4]=S/63;}
    return p;
  });
}
const splits=(s,times)=>Math.max(1,Math.ceil(times+(chance(s*8,23)<times%1?1:0)));
function plan(t,L,chains,cards,size){
  const branches=[];
  for(let c=0;c<t.c;c++){
    const p=chains[t.c0+c];
    let n=p.length/5;while(n>1&&p[(n-1)*5+3]<L.cut)n--;if(n<2)continue;
    const trunk=c===0,girth=p[8],sides=L.sides(trunk?1:girth),keep=new Uint8Array(n);
    thin(p,n,L.slack*(girth>.03?1:2.4),keep);
    let e=0;
    if(trunk){
      while(e<n-1&&p[e*5+1]<1.2)e++;
      for(let i=0;i<e;i++)keep[i]=0;keep[e]=1;
      if(L.every===1)for(let i=e;i<n&&p[i*5+3]>.05;i+=p[i*5+3]>.1?2:3)keep[i]=1;
    }
    let rings=trunk?L.roots.length:0;
    for(let i=0;i<n;i++)rings+=keep[i];
    size.n+=rings*(sides+1);
    size.i+=sides*((rings-1)*6-(L.point&&!trunk?3:0));
    branches.push({p,c,n,sides,keep,e});
  }
  const cols=L.fold?2:1,count=Math.ceil(cards/L.every);
  size.n+=count*2*(cols+1);size.i+=count*6*cols;
  return {L,branches};
}
// 같은 단면의 각도는 나무와 단계가 달라도 같다.
const profiles=[];
function profile(sides){
  return profiles[sides]||(profiles[sides]=Array.from({length:sides+1},(_,i)=>{
    const a=i/sides*Math.PI*2;return {a,ca:Math.cos(a),sa:Math.sin(a)};
  }));
}
function wood(t,L,bag,branches){
  for(const {p,c,n,sides,keep,e} of branches){
    const trunk=c===0,girth=p[8],around=Math.max(1,Math.round(2*Math.PI*girth/TILE)),angles=profile(sides);
    let sx=1,sy=0,sz=0,v=chance(c,3)*7,px=0,py=0,pz=0,first=true,ring=-1;
    const cut=(x,y,z,r,light,dx,dy,dz,end)=>{
      if(!first)v+=Math.hypot(x-px,y-py,z-pz)/(girth>.05?TILE:TILE*Math.max(.25,girth*14));px=x;py=y;pz=z;first=false;
      let al=sx*dx+sy*dy+sz*dz;if(Math.abs(al)>.95){sx=0;sy=1;sz=0;al=dy;}sx-=dx*al;sy-=dy*al;sz-=dz*al;const m=Math.hypot(sx,sy,sz);sx/=m;sy/=m;sz/=m;
      const bx=dy*sz-dz*sy,by=dz*sx-dx*sz,bz=dx*sy-dy*sx,flare=trunk?Math.exp(-Math.max(0,y+.02)/.17):0,rad=Math.max(r,L.least),code=Math.max(0,Math.min(255,Math.round(34*Math.log2(rad/.002))));
      const base=bag.n,ridge=r>.045?.025*Math.sin(y*4.3+c):0;
      for(let i=0;i<=sides;i++){
        const {a,ca,sa}=angles[i],nx=sx*ca+bx*sa,ny=sy*ca+by*sa,nz=sz*ca+bz*sa;
        const ripple=r>.045?.035*Math.sin(a*2+y*1.7+c)+.03*Math.sin(a*3-y*2.9+t.w)+ridge:0,g=rad*(1+(trunk?flare*(.42+.30*Math.sin(a*3+t.h)+.16*Math.sin(a*5+1.3)):0)+ripple);
        bag.v(x+nx*g,y+ny*g,z+nz*g,code<<3,0,0,0,0,nx*.97,(ny+flare*.35)*.94,nz*.97,(.25+.75*light)*(1-.45*flare),Math.min(65535,i/sides*around*8192),Math.min(65535,v%60*1024));
      }
      if(ring>=0)for(let i=0;i<sides;i++){const lo=ring+i,hi=base+i;if(!end)bag.t(lo,hi+1,hi);bag.t(lo,lo+1,hi+1);}
      ring=base;
    };
    if(trunk){
      const o=e*5;
      // 밑동은 고른 높이마다 고리를 두되 원래 줄기를 따라간다(곧게 펴면 낮게 갈라진 단풍, 벚나무의 가지가 줄기에서 떨어진다)
      for(const y of L.roots){const k=(y+.6)/(p[o+1]+.6);let i=0;while(i<e-1&&p[i*5+6]<y)i++;const a=i*5,b=Math.min(e,i+1)*5,u=Math.max(0,Math.min(1,(y-p[a+1])/((p[b+1]-p[a+1])||1)));cut(p[a]+(p[b]-p[a])*u,y,p[a+2]+(p[b+2]-p[a+2])*u,p[o+3]*(1.10-.10*k),p[o+4]*(.8+.2*k),0,1,0);}
    }
    let last=0;
    for(let i=0;i<n;i++){
      if(!keep[i])continue;let next=i+1;while(next<n&&!keep[next])next++;
      const a=(i?last:0)*5,b=(next<n?next:i)*5,o=i*5,len=Math.hypot(p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2])||1,tip=i===n-1;
      cut(p[o],p[o+1],p[o+2],tip&&!trunk?Math.min(p[o+3],L.least*.7):p[o+3],p[o+4],(p[b]-p[a])/len,(p[b+1]-p[a+1])/len,(p[b+2]-p[a+2])/len,L.point&&!trunk&&tip);last=i;
    }
  }
}
const A3=[0,0,0],O3=[0,0,0],B3=[0,0,0];
// 카드가 보는 쪽: 위쪽을 줄기에 수직으로 눕힌 뒤 줄기 둘레로 a 만큼 돌린다
function faceOf(ax,ay,az,a,o){
  let x=-ax*ay,y=1-ay*ay,z=-az*ay;if(Math.hypot(x,y,z)<.05){x=1;y=0;z=0;}const d=x*ax+y*ay+z*az;x-=ax*d;y-=ay*d;z-=az*d;const m=Math.hypot(x,y,z)||1;x/=m;y/=m;z/=m;
  const c=Math.cos(a),e=Math.sin(a);o[0]=x*c+(ay*z-az*y)*e;o[1]=y*c+(az*x-ax*z)*e;o[2]=z*c+(ax*y-ay*x)*e;return o;
}
function sprays(D,t,L,bag,counts){
  let X=0,Y=0,Z=0,n=0;const q=D.J.q,shrink=t.k[1];
  const card=(nth,id,x,y,z,ax,ay,az,turn,size,sky)=>{
    const [fx,fy,fz]=faceOf(ax,ay,az,turn,B3),wx=ay*fz-az*fy,wy=az*fx-ax*fz,wz=ax*fy-ay*fx,order=Math.floor(chance(id,11)*255),flip=chance(id,9)<.5,cols=L.fold?2:1;
    const fold=L.fold?(chance(id,13)-.5)*.7:0,bend=L.fold?(chance(id,17)-.5)*.3:0,rank=(nth%3?.34+chance(id,5)*.66:chance(id,5)*.33)*32767,w=1|(chance(id,19)<.5?2:0)|(sky<.35?4:0)|order<<3|(ay>.52?2048:0);// 2048: 위로 선 잔가지(꽃대가 서는 칠엽수가 쓴다)
    const base=bag.n;
    for(let row=0;row<2;row++)for(let i=0;i<=cols;i++){
      const u=i/cols,g=(u-.5)*size,o=(Math.abs(u-.5)*fold+row*bend)*size,up=row*size,l=row?sky:sky*.72;
      bag.v(x+wx*g+fx*o+ax*up,y+wy*g+fy*o+ay*up,z+wz*g+fz*o+az*up,w,x,y,z,rank,O3[0]*.99,O3[1]*.99,O3[2]*.99,l,(flip?1-u:u)*8192,row*8192);
    }
    for(let i=0;i<cols;i++){const lo=base+i,hi=base+cols+1+i;bag.t(lo,lo+1,hi+1);bag.t(lo,hi+1,hi);}
  };
  for(let s=0;s<t.s;s++){
    const k=t.s0+s;X+=D.px[k];Y+=D.py[k];Z+=D.pz[k];
    // 먼 단계에서 건너뛸 잔가지도 위치 누적과 번호에는 들어간다. 방향은 실제로 그리는 것만 푼다.
    const end=counts[k],start=n,first=(L.every-n%L.every)%L.every;
    n+=end;if(first>=end)continue;
    const x=X/q,y=Y/q,z=Z/q,size=D.sz[k]/150,sky=D.sk[k]/255;unoct(D.al[0][k],D.al[1][k],A3);unoct(D.op[0][k],D.op[1][k],O3);const [ax,ay,az]=A3;
    if(first===0)card(start,s*8,x,y,z,ax,ay,az,D.fa[k]/256*Math.PI*2,size*shrink,sky);
    // 갈라진 잔가지(tools/trees/skeletons.mjs 의 split 과 같은 규칙)
    const next=first||L.every;if(next>=end)continue;
    const h=Math.abs(ay)>.9;let ux=h?0:az,uy=h?-az:0,uz=h?ay:-ax;const m=Math.hypot(ux,uy,uz)||1;ux/=m;uy/=m;uz/=m;const vx=ay*uz-az*uy,vy=az*ux-ax*uz,vz=ax*uy-ay*ux;
    for(let j=next;j<end;j+=L.every){
      const id=s*8+j,a=j*2.4+chance(id,29)*1.6,b=.55+chance(id,31)*.55,c=Math.cos(a),e=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),ox=ux*c+vx*e,oy=uy*c+vy*e,oz=uz*c+vz*e;
      let bx=ax*cb+ox*sb,by=ay*cb+oy*sb+.10,bz=az*cb+oz*sb;const l=Math.hypot(bx,by,bz);bx/=l;by/=l;bz/=l;const d=size*(.10+.46*chance(id,37));
      card(start+j,id,x+ax*d,y+ay*d,z+az*d,bx,by,bz,(chance(id,41)-.5)*2.4,size*shrink*(.78+.34*chance(id,43)),Math.max(0,Math.min(1,sky+(bx*O3[0]+by*O3[1]+bz*O3[2]-.2)*.10)));
    }
  }
}

/* ───────── 그림 풀기 ───────── */
const canvas=(w,h)=>self.OffscreenCanvas?new OffscreenCanvas(w,h):Object.assign(document.createElement("canvas"),{width:w,height:h});
async function grey(url){
  const r=await fetch(url);if(!r.ok)throw Error(url+" "+r.status);const im=await createImageBitmap(await r.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"});
  // Bound both the drawing surface and each RGBA readback to 1 MiB.
  const w=im.width,h=im.height,step=Math.max(1,Math.min(512,Math.floor(262144/w)));
  let c;
  try{
    const o=new Uint8Array(w*h);
    c=canvas(w,Math.min(step,h));
    const x=c.getContext("2d",{willReadFrequently:true});
    for(let y=0;y<h;y+=step){
      const k=Math.min(step,h-y);
      x.drawImage(im,0,y,w,k,0,0,w,k);
      const d=x.getImageData(0,0,w,k).data;
      for(let i=0,j=y*w,e=w*k;i<e;i++)o[j+i]=d[i*4];
    }
    return {o,w,h};
  }finally{im.close?.();if(c)c.width=c.height=1;}
}
const half=(g,x0,y0,s,x,y)=>{// 절반 크기 그림을 부드럽게 읽는다
  const u=Math.max(0,Math.min(s-1.001,x/2-.25)),v=Math.max(0,Math.min(s-1.001,y/2-.25)),i=u|0,j=v|0,a=u-i,b=v-j,p=(y0+j)*g.w+x0+i;return (g.o[p]*(1-a)+g.o[p+1]*a)*(1-b)+(g.o[p+g.w]*(1-a)+g.o[p+g.w+1]*a)*b;};
// 잔가지: 겹마다 (밝기, 기울기 x, 기울기 y, 덮음). keep 이면 작은 밉에서 덮는 넓이가 줄지 않게 알파를 키운다(알파 자르기용)
async function sprayArt(url,n,keep){
  const g=await grey(url),W=6,S=g.w/W,H=Math.ceil(n/W),L=[new Uint8Array(S*S*4*n)],h=S/2,ny=H*S*2,O=L[0];
  for(let k=0;k<n;k++){const cx=k%W,cy=k/W|0;let o=k*S*S*4;
    for(let y=S-1;y>=0;y--)for(let x=0;x<S;x++,o+=4){O[o]=g.o[(cy*S+y)*g.w+cx*S+x];O[o+3]=g.o[((H+cy)*S+y)*g.w+cx*S+x];O[o+1]=half(g,cx*h,ny+cy*h,h,x,y);O[o+2]=half(g,W*h+cx*h,ny+cy*h,h,x,y);}}
  if(!keep)return {size:S,n,levels:L};
  // 알파로 자르는 화면(저품질, MSAA 없음)의 작은 밉: 그냥 줄이면 카드가 큰 잎 한 장으로 뭉치거나 다 사라진다.
  // 덮은 만큼의 넓이를 두세 화소짜리 얼룩으로 남긴다. 얼룩은 그림에 구워져 있어 걸을 때 자글거리지 않는다.
  // 바늘잎과 버들처럼 카드 하나가 곧 가지 모양인 칸(keep[k] 가 0)은 얼룩 없이 넓이만 지키고, 1 보다 크면 그만큼 더 채운다(벚꽃)
  let seed=9157;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  // 얼룩 좌표는 예전과 같은 단계 순서로 뽑는다. 화소는 겹별로 처리해 한 겹 분량의 작업 공간만 둔다.
  const steps=[];
  for(let s=S>>1,ps=S;s>=1;ps=s,s>>=1){
    const m=s*s,out=new Uint8Array(m*4*n),w=s>=72?0:s>=36?.45:1;let T=null;
    if(w&&s>4){// 이어 붙여도 맞물리는 고른 분포의 얼룩
      const c=Math.max(2,Math.round(s/2.5)),q=Float32Array.from({length:c*c},rnd),v=new Float32Array(m),f=t=>t*t*(3-2*t);
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){const u=x/s*c,z=y/s*c,i=u|0,j=z|0,g=f(u-i),h=f(z-j),i1=(i+1)%c,j1=(j+1)%c;v[y*s+x]=(q[j*c+i]*(1-g)+q[j*c+i1]*g)*(1-h)+(q[j1*c+i]*(1-g)+q[j1*c+i1]*g)*h;}
      const o=Uint32Array.from({length:m},(_,i)=>i).sort((i,j)=>v[i]-v[j]);T=new Float32Array(m);for(let i=0;i<m;i++)T[o[i]]=(i+.5)/m;
    }
    const shifts=new Uint32Array(2*n);
    for(let i=0;i<shifts.length;i++)shifts[i]=rnd()*s|0;
    steps.push({s,ps,m,out,w,T,shifts});L.push(out);
  }
  const b=new Float32Array((S>>1)**2*4);
  for(let k=0;k<n;k++){
    const start=k*S*S*4,plain=keep[k]===0;
    let a=O,o0=start,c0=0;
    if(plain){
      for(let i=start+3,e=start+S*S*4;i<e;i+=4)if(O[i]>127)c0++;
      c0/=S*S;
    }
    for(const {s,ps,m,out,w,T,shifts} of steps){
      const q0=k*m*4,ox=shifts[2*k],oy=shifts[2*k+1];
      // 앞에서부터 2x2씩 읽으면 아직 읽지 않은 화소를 덮지 않는다. 보정한 알파는 out에만 쓴다.
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){
        const j=(y*s+x)*4,q=q0+j,o=o0+(y*2*ps+x*2)*4;
        for(let c=0;c<4;c++)b[j+c]=(a[o+c]+a[o+4+c]+a[o+ps*4+c]+a[o+ps*4+4+c])/4;
        out[q]=b[j];out[q+1]=b[j+1];out[q+2]=b[j+2];
        if(!plain){
          const d=b[j+3]/255*1.22*(keep[k]||1),t=T?.5+(T[(y+oy)%s*s+(x+ox)%s]-.5)*w:.5;
          out[q+3]=Math.max(0,Math.min(255,(.5+(d-t)*(T?1.9:1.2))*255));
        }
      }
      if(plain){
        let lo=1,hi=6;
        for(let i=0;i<9;i++){const f=(lo+hi)/2;let c=0;for(let j=3;j<m*4;j+=4)if(b[j]*f>127.5)c++;c/m<c0?lo=f:hi=f;}
        const full=s>5?Math.min(hi,2.6):1.6;
        for(let j=3;j<m*4;j+=4)out[q0+j]=Math.min(255,b[j]*full);
      }
      a=b;o0=0;
    }
  }
  return {size:S,n,levels:L};
}
async function barkArt(url,n){
  const g=await grey(url),S=g.w/3,h=S/2,O=new Uint8Array(S*S*4*n),rows=n/2;
  for(let k=0;k<n;k++){const cx=k%2,cy=k>>1;let o=k*S*S*4;
    for(let y=S-1;y>=0;y--)for(let x=0;x<S;x++,o+=4){O[o]=g.o[(cy*S+y)*g.w+cx*S+x];O[o+1]=half(g,2*S,cy*S+cx*h,h,x,y);O[o+2]=half(g,2*S+h,cy*S+cx*h,h,x,y);O[o+3]=half(g,cx*h,rows*S+cy*h,h,x,y);}}
  return {size:S,n,levels:[O]};
}

/* ───────── 일 ───────── */
let data=null;
const JOBS={
  async open(url){const r=await fetch(url);if(!r.ok)throw Error(url+" "+r.status);data=parse(await unzip(await r.arrayBuffer()));return data.J.trees.map(({n,sp,f,h,w,cy,lo,s})=>({n,sp,f,h,w,cy,lo,s}));},
  // levels: 만들 단계, bare: 나무 번호마다 잎이 졌는지. 모든 나무와 단계를 한 덩어리로
  build(levels,bare){
    const chains=points(data),counts=new Uint32Array(data.J.sprays),size={n:0,i:0};
    const plans=data.J.trees.map((t,i)=>{
      let cards=0;
      for(let s=0;s<t.s;s++)cards+=(counts[t.s0+s]=splits(s,t.k[0]));
      return levels.map(l=>plan(t,(bare[i]?BARE:LEVELS)[l],chains,cards,size));
    });
    const bag=new Bag(size.n,size.i);
    const parts=data.J.trees.map((t,i)=>plans[i].map(({L,branches})=>{
      const a=bag.i;wood(t,L,bag,branches);const b=bag.i;sprays(data,t,L,bag,counts);
      return [a,bag.i-a,b-a];
    }));
    if(bag.n!==size.n||bag.i!==size.i)throw Error("Tree buffer size mismatch");
    // 그루마다 실제 폭과 키(그림판을 구울 때 잘리지 않게), 맨 아래 잎의 높이(백에 둘은 그보다 아래)
    const ext=parts.map((p,i)=>{const [a,n,wood]=p[levels.length>2?1:0],low=new Uint32Array(512);let w=0,h=0,c=0,s=0,l=0;for(let k=a;k<a+n;k++){const v=bag.I[k]*4,x=bag.P[v],y=bag.P[v+1],z=bag.P[v+2];w=Math.max(w,x*x+z*z);h=Math.max(h,y);if(k>=a+wood){low[Math.min(511,Math.max(0,y/Q*25|0))]++;c++;}}
      while(l<511&&(s+=low[l])<c*.02)l++;return [Math.sqrt(w)/Q,h/Q,l/25];});
    return {ext,P:bag.P,A:bag.A,N:bag.N,U:bag.U,I:bag.I,parts,Q};
  },
  sprays:sprayArt,barks:barkArt
};
const buffers=v=>v?.P?[v.P,v.A,v.N,v.U,v.I].map(a=>a.buffer):v?.levels?v.levels.map(a=>a.buffer):[];
const inWorker=typeof WorkerGlobalScope==="function"&&self instanceof WorkerGlobalScope;
if(inWorker)self.onmessage=async e=>{const [id,job,...a]=e.data;try{const v=await JOBS[job](...a);self.postMessage([id,v],buffers(v));}catch(err){self.postMessage([id,null,String(err&&err.message||err)]);}};
else self.TreeGrow={jobs:JOBS,LEVELS};
})();

/* 메모리 줄이기 (mem-diet.js) window.MemDiet
   같은 것을 두세 벌씩 들고 있던 것을 한 벌로 줄인다. 그리는 결과는 그대로다. 메모와 잰 값은 project/memory/gwanak-perf.md 「메모리」.
   1) 텍스처: 다 올라가고 한동안 바뀌지 않은 색 그림은 그림칩 안에서 압축한다(tex-pack.js, 1/4).
   2) 캔버스와 그림 원본: 올라간 뒤에는 비운다. 누가 다시 그리거나 읽으려 하면 그 순간 그림칩에서 읽어 되살린다(부른 쪽은 모른다).
   3) 정점 배열: 그림칩에 올라가 있는 고정 배열은 자바스크립트 쪽을 놓는다. attribute.array 를 읽으면 그림칩에서 읽어 되살린다.
      묶음(static-batch.js)이 대신 그리는 메시는 원래 버퍼도 지우고 묶음의 버퍼에서 되살린다(adopt).
   4) 임시 배열: 건물을 짓는 모듈이 정점을 모으던 일반 배열({p:[],n:[],...})은 BufferGeometry 로 옮긴 뒤 비운다.
      다 지은 뒤에도 읽어야 하는 배열은 MemDiet.keep(배열) 로 뺀다. 고리를 거치지 않는 배열은 MemDiet.scrap(배열, ...) 으로 알려 준다.
   그래픽 메모리를 운영체제가 거둬 가면(context lost) 저장하고 페이지를 다시 읽어 그 자리에서 이어 간다.
   ?diet=0 끄기, ?diet=tex,canvas,geo,scrap 가운데 골라 켜기. stats() 로 줄인 양을 본다. 점검 tests/memdiettest.js, 재기 tests/memory.cjs */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search),opt=QS.get("diet"),on=k=>opt===null||opt==="1"||opt.split(",").includes(k);
const API=window.MemDiet={off:!T||opt==="0"||!window.WebGL2RenderingContext||!window.WeakRef,log:[],keep(){},scrap(){},peek:a=>a.array,adopt(){return false;},stats:()=>({off:true})};
if(API.off)return;
const now=()=>performance.now(),C2=WebGL2RenderingContext.prototype,MB=v=>Math.round(v/1048576*10)/10;
const ST={canvas:0,image:0,data:0,geo:0,scrap:0,thaw:0,wake:0,woke:{}};let gl=null,R=null,G=null;
const caller=()=>{const l=(new Error().stack||"").split("\n").map(s=>(/\/([\w.-]+\.(?:js|html))[^:]*:(\d+)/.exec(s)||[]).slice(1,3).join(":")).filter(s=>s&&!/^(mem-diet|three\.min|scene-rest|perf\.js)/.test(s));return l[0]||"?";};
const note=k=>{const w=k+" "+caller();ST.woke[w]=(ST.woke[w]||0)+1;};

/* ───────── WebGL 호출 엿보기: 어떤 배열이 어느 버퍼에, 어떤 크기의 그림이 어느 텍스처에 있는지 ───────── */
const bufOf=new WeakMap(),alloc=new WeakMap(),backB=new WeakMap(),backT=new WeakMap();// backB, backT: 이 버퍼나 텍스처에 기대는 놓아 준 원본의 수
const reg=window.FinalizationRegistry?new FinalizationRegistry(f=>f()):null;
const sz=(v,l)=>Math.max(1,v>>l),isMain=g=>g.canvas&&g.canvas.id==="c";
{const bd=C2.bufferData;C2.bufferData=function(t,d,...r){bd.call(this,t,d,...r);if(d&&d.buffer&&d.byteLength>1023&&(t===0x8892||t===0x8893)&&isMain(this))bufOf.set(d,this.getParameter(t===0x8892?0x8894:0x8895));};
  const s2=C2.texStorage2D,s3=C2.texStorage3D,okF=f=>f===0x8058||f===0x8C43;
  // 압축할 만한 그림은 나중에 형식을 바꿀 수 있게 texImage 로 자리를 잡는다
  C2.texStorage2D=function(t,n,f,w,h){const big=t===0x0DE1&&w*h>=16384;if(!big||!okF(f)||!isMain(this)||this.getParameter(0x88EF)){s2.call(this,t,n,f,w,h);if(big)alloc.set(this.getParameter(0x8069),{t,n,f,w,h,d:1,fixed:true});return;}
    for(let l=0;l<n;l++)this.texImage2D(t,l,f,sz(w,l),sz(h,l),0,0x1908,0x1401,null);alloc.set(this.getParameter(0x8069),{t,n,f,w,h,d:1});};
  C2.texStorage3D=function(t,n,f,w,h,d){if(t!==0x8C1A||!okF(f)||w*h<16384||!isMain(this)){s3.call(this,t,n,f,w,h,d);if(t===0x8C1A&&w*h>=16384)alloc.set(this.getParameter(0x8C1D),{t,n,f,w,h,d,fixed:true});return;}
    for(let l=0;l<n;l++)this.texImage3D(t,l,f,sz(w,l),sz(h,l),d,0,0x1908,0x1401,null);alloc.set(this.getParameter(0x8C1D),{t,n,f,w,h,d});};
  // 비워 둔 캔버스를 올리려 하면 먼저 되살린다
  for(const k of ["texImage2D","texSubImage2D"]){const o=C2[k];C2[k]=function(...a){const s=a[a.length-1];if(held.size&&s&&typeof s==="object"&&held.has(s))thaw(s,"upload");return o.apply(this,a);};}
  // 놓아 준 원본이 기대고 있는 동안은 지우지 않는다. 그 물체가 사라지면 그때 지운다
  for(const [k,m] of [["deleteBuffer",backB],["deleteTexture",backT]]){const o=C2[k];C2[k]=function(x){const b=x&&m.get(x);if(b&&b.n>0){b.dead=()=>o.call(this,x);return;}return o.call(this,x);};}}
const hold=(m,x)=>{let b=m.get(x);if(!b)m.set(x,b={n:0,dead:null});b.n++;let done=false;return ()=>{if(done)return;done=true;if(--b.n===0&&b.dead){const f=b.dead;b.dead=null;f();}};};

/* ───────── 그리기 상태를 그대로 두고 읽기 ───────── */
function guarded(fn){// 그리는 도중에도 부를 수 있어서 건드린 것을 모두 되돌린다
  const g=gl,q=k=>g.getParameter(k),caps=[0x0BE2,0x0B71,0x0B44,0x0C11,0x0B90,0x8037,0x809E].map(k=>[k,g.isEnabled(k)]),s={prog:q(0x8B8D),vao:q(0x85B5),df:q(0x8CA6),rf:q(0x8CAA),vp:q(0x0BA2),cm:q(0x0C23),at:q(0x84E0),pp:q(0x88ED),pu:q(0x88EF)},px=[0x9240,0x9241,0x0CF5,0x0CF2,0x0CF3,0x0CF4,0x806E,0x806D,0x0D05,0x0D02,0x0D03,0x0D04].map(k=>[k,q(k)]),u=[];
  for(let i=0;i<3;i++){g.activeTexture(0x84C0+i);u.push([q(0x8069),q(0x8C1D),q(0x8919)]);g.bindSampler(i,null);}
  try{return fn();}finally{for(let i=0;i<3;i++){g.activeTexture(0x84C0+i);g.bindTexture(0x0DE1,u[i][0]);g.bindTexture(0x8C1A,u[i][1]);g.bindSampler(i,u[i][2]);}
    g.activeTexture(s.at);g.bindBuffer(0x88EB,s.pp);g.bindBuffer(0x88EC,s.pu);for(const [k,v] of px)g.pixelStorei(k,v);for(const [k,v] of caps)v?g.enable(k):g.disable(k);g.colorMask(...s.cm);g.useProgram(s.prog);g.bindVertexArray(s.vao);g.bindFramebuffer(0x8CA9,s.df);g.bindFramebuffer(0x8CA8,s.rf);g.viewport(...s.vp);}
}
const readTex=b=>{const a=b.a,w=a.w,h=a.h;return guarded(()=>window.TexPack.read(b.tex,w,h,a.f===0x8C43,a.t,b.layer||0,0));};
function flipRows(d,w,h){const n=w*4,t=new Uint8Array(n);for(let y=0;y<h>>1;y++){const a=y*n,b=(h-1-y)*n;t.set(d.subarray(a,a+n));d.copyWithin(a,b,b+n);d.set(t,b);}return d;}
const imageData=b=>{const d=readTex(b);if(b.flip)flipRows(d,b.a.w,b.a.h);return new ImageData(new Uint8ClampedArray(d.buffer),b.a.w,b.a.h);};

/* ───────── 캔버스 비우기와 되살리기 ───────── */
const cans=[],ctxOf=new WeakMap(),held={m:new WeakMap(),size:0,has(c){return held.m.has(c);},get(c){return held.m.get(c);},set(c,h){held.m.set(c,h);held.size++;reg?.register(c,()=>{held.size=Math.max(0,held.size-1);},c);},delete(c){if(held.m.delete(c)){held.size--;reg?.unregister(c);}}};// held: 비운 캔버스
const CP=HTMLCanvasElement.prototype,XP=CanvasRenderingContext2D.prototype,KEEP=["fillStyle","strokeStyle","font","textAlign","textBaseline","lineWidth","lineCap","lineJoin","miterLimit","globalAlpha","globalCompositeOperation","imageSmoothingEnabled","shadowColor","shadowBlur","shadowOffsetX","shadowOffsetY","filter","lineDashOffset","direction"];
{const gc=CP.getContext;CP.getContext=function(k,...a){const x=gc.call(this,k,...a);if(x&&k==="2d"&&!ctxOf.has(this)){ctxOf.set(this,x);cans.push({r:new WeakRef(this),at:now(),n:0});}return x;};}
// 비운 동안에는 원형(prototype)을 덫으로 바꿔 둔다. 무엇이든 부르면 되살린 뒤 원래 함수로 넘긴다
const trap=(proto,find,skip)=>{const o=Object.create(proto);for(const k of Object.getOwnPropertyNames(proto)){if(skip.includes(k))continue;const d=Object.getOwnPropertyDescriptor(proto,k);if(!d.configurable&&!d.writable)continue;
  if(d.get||d.set)Object.defineProperty(o,k,{configurable:true,get(){thaw(find(this),k);return d.get.call(this);},set(v){thaw(find(this),k);d.set?.call(this,v);}});
  else if(typeof d.value==="function")Object.defineProperty(o,k,{configurable:true,writable:true,value:function(...a){thaw(find(this),k);return proto[k].apply(this,a);}});}return o;};
const canvasOf=Object.getOwnPropertyDescriptor(XP,"canvas").get,XT=trap(XP,x=>canvasOf.call(x),["constructor","canvas"]),CT=trap(CP,c=>c,["constructor","width","height"]);
for(const k of ["width","height"]){const d=Object.getOwnPropertyDescriptor(CP,k);Object.defineProperty(CT,k,{configurable:true,get(){return held.get(this)[k[0]];},set(v){thaw(this,k);d.set.call(this,v);}});}
for(const [P,k] of [[XP,"drawImage"],[XP,"createPattern"],[window.OffscreenCanvasRenderingContext2D?.prototype,"drawImage"],[window,"createImageBitmap"]]){const o=P&&P[k];if(o)P[k]=function(s,...a){if(held.size&&held.has(s))thaw(s,k);return o.call(this,s,...a);};}
{const ap=Node.prototype.appendChild,ib=Node.prototype.insertBefore,ea=Element.prototype.append;const see=c=>{if(held.size&&held.has(c))thaw(c,"attach");return c;};Node.prototype.appendChild=function(c){return ap.call(this,see(c));};Node.prototype.insertBefore=function(c,b){return ib.call(this,see(c),b);};Element.prototype.append=function(...a){a.forEach(see);return ea.apply(this,a);};}
function freeze(c,b){
  const x=ctxOf.get(c);if(!x||c.isConnected||held.has(c)||c.width*c.height<4096)return false;
  const h={w:c.width,h:c.height,b,x,st:{},m:x.getTransform(),drop:hold(backT,b.tex)};for(const k of KEEP)h.st[k]=x[k];
  {const d=h.drop;reg?.register(x,()=>d());}c.width=c.height=1;held.set(c,h);Object.setPrototypeOf(x,XT);Object.setPrototypeOf(c,CT);ST.canvas+=h.w*h.h*4;return true;}
/* 어느 텍스처의 원본도 아닌 캔버스(휴대폰이 줄인 사본만 올리고 남은 원본, 다 옮겨 그린 밑그림): 그림칩에 압축해 두고 비운다 */
let ci=0,coldBusy=false;
function cold(){
  if(coldBusy||!packOK||packing||!cans.length)return;const e=cans[ci++%cans.length],c=e.r.deref();
  if(!c||e.n>1){cans.splice((ci-1)%cans.length,1);return;}if(held.has(c)||c.isConnected||c.__keep2d||now()-e.at<45000||c.width*c.height<65536||Math.max(c.width,c.height)>4096)return;
  if(srcOf.has(c)){const t=srcOf.get(c).deref();if(t&&t.source.data===c)return;}
  coldBusy=true;e.n++;const w=c.width,h=c.height,x=ctxOf.get(c),tex=gl.createTexture(),n=1;
  guarded(()=>{gl.activeTexture(0x84C0);gl.bindTexture(0x0DE1,tex);gl.bindBuffer(0x88EC,null);gl.pixelStorei(0x9240,false);gl.pixelStorei(0x9241,false);gl.pixelStorei(0x0CF5,4);gl.texImage2D(0x0DE1,0,0x8058,0x1908,0x1401,c);gl.texParameteri(0x0DE1,0x2801,0x2601);gl.texParameteri(0x0DE1,0x2800,0x2601);gl.texParameteri(0x0DE1,0x2802,0x812F);gl.texParameteri(0x0DE1,0x2803,0x812F);});
  const a={t:0x0DE1,n,f:0x8058,w,h,d:1};// 먼저 비우고(그사이 누가 그리면 되살아난다) 뒤에서 압축한다
  if(!freeze(c,{tex,a,flip:false,rec:{hot:0,n:0}})){coldBusy=false;return gl.deleteTexture(tex);}
  const h0=held.get(c),drop=h0.drop;h0.drop=()=>{drop();gl.deleteTexture(tex);e.at=now();};if(reg)reg.register(h0.x,()=>gl.deleteTexture(tex));ST.cold=(ST.cold||0)+1;
  packing++;TexPack.pack({tex,target:0x0DE1,w,h,levels:1,srgb:false,alive:()=>held.get(c)===h0}).then(()=>{packing--;coldBusy=false;});}
const srcOf=new WeakMap();
function thaw(c,why){
  const h=held.get(c);if(!h)return;held.delete(c);Object.setPrototypeOf(c,CP);Object.setPrototypeOf(h.x,XP);ST.canvas-=h.w*h.h*4;ST.thaw++;note("canvas "+why);
  const x=h.x;c.width=h.w;c.height=h.h;
  try{const d=imageData(h.b);if(d.width===h.w&&d.height===h.h)x.putImageData(d,0,0);else{const t=document.createElement("canvas");t.width=d.width;t.height=d.height;t.getContext("2d").putImageData(d,0,0);x.drawImage(t,0,0,h.w,h.h);t.width=0;}}catch(e){console.warn("[mem-diet] 캔버스",e);}
  for(const k in h.st)try{x[k]=h.st[k];}catch(e){}x.setTransform(h.m);h.drop();const r=h.b.rec;r.hot=(r.hot||0)+1;r.at=now();r.done=false;}

/* ───────── 텍스처 살피기 ───────── */
const recs=new Set(),recOf=new WeakMap();
{const d=Object.getOwnPropertyDescriptor(T.Texture.prototype,"needsUpdate");Object.defineProperty(T.Texture.prototype,"needsUpdate",{configurable:true,enumerable:d.enumerable,get(){return undefined;},set(v){if(v===true)touch(this);d.set.call(this,v);}});}
function touch(t){let r=recOf.get(t);if(!r){r={t:new WeakRef(t),n:0,at:0,tex:null};recOf.set(t,r);recs.add(r);}r.n++;r.at=now();r.done=false;{const c=t.source?.data;if(c instanceof HTMLCanvasElement)srcOf.set(c,r.t);}if(r.n>12&&r.at-r.t0<9e5)r.busy=true;if(r.n===1)r.t0=r.at;
  // 압축한 뒤에 새 그림이 온다: 자리를 원래 형식으로 되돌려 둔다
  if(r.tex&&window.TexPack?.packed.has(r.tex)&&gl&&!gl.isContextLost()){const c=t.source?.data;if(c&&held.has(c))thaw(c,"redraw");guarded(()=>TexPack.unpack(r.tex));r.busy=r.n>3;}}
const live=o=>o&&typeof o==="object";
function lazy(o,key,ref,make,back){// o[key] 를 놓고, 읽으면 되살린다. 다른 곳이 아직 들고 있으면 바로 그것을 준다
  const put=v=>Object.defineProperty(o,key,{configurable:true,enumerable:true,writable:true,value:v});
  Object.defineProperty(o,key,{configurable:true,enumerable:true,set:v=>{back.drop();put(v);back.gone?.();},get(){let v=ref.deref();if(!v){ST.wake++;note("source");v=make();}put(v);back.drop();back.gone?.();return v;}});const d=back.drop;reg?.register(o,()=>d());}
function letGo(r,t,tex,a){// 올라간 그림의 원본을 놓는다
  const s=t.source,d=s.data;if(!live(d)||Array.isArray(d)||r.busy||(r.hot||0)>2||(r.n>4))return;
  const b={tex,a,flip:!!t.flipY,rec:r};if(t.premultiplyAlpha)return;
  if(d instanceof HTMLCanvasElement){if(a.f===0x8058||a.f===0x8C43)freeze(d,b);return;}
  if(d.data&&d.data.buffer){// DataTexture. 8비트 네 채널만 되읽을 수 있다
    const ch={0x8058:4,0x8C43:4,0x822B:2,0x8229:1}[a.f];if(d.data.byteLength<32768||!ch||t.mipmaps?.length||!(d.data instanceof Uint8Array||d.data instanceof Uint8ClampedArray))return;const D=d.data,n=D.length,K=D.constructor,size=D.byteLength,px=a.w*a.h;if(n!==px*a.d*ch)return;const back={drop:hold(backT,tex),gone(){ST.data-=size;}};ST.data+=size;
    lazy(d,"data",new WeakRef(D),()=>{const o=new K(n);for(let k=0;k<a.d;k++){const q=readTex({...b,layer:k});if(b.flip)flipRows(q,a.w,a.h);if(ch===4)o.set(q,k*px*4);else for(let i=0;i<px;i++)for(let c=0;c<ch;c++)o[(k*px+i)*ch+c]=q[i*4+c];}return o;},back);return;}
  const w=d.naturalWidth||d.width,h=d.naturalHeight||d.height;if(!(w*h>=4096)||d instanceof HTMLVideoElement||a.f!==0x8058&&a.f!==0x8C43)return;const size=w*h*4,back={drop:hold(backT,tex),gone(){ST.image-=size;}};ST.image+=size;
  lazy(s,"data",new WeakRef(d),()=>{const c=document.createElement("canvas");c.width=a.w;c.height=a.h;const q=imageData(b);c.getContext("2d").putImageData(q,0,0);return c;},back);}
let cursor=null,packing=0,packOK=null,early=0;
const QUIET=window.__isMobile?5000:8000,linear=t=>t.magFilter===T.LinearFilter;
function look(r){
  const t=r.t.deref();if(!t){recs.delete(r);return;}if(r.done||r.wait||t.isVideoTexture||t.isRenderTargetTexture||t.isCompressedTexture||t.isCubeTexture)return;
  if(now()-r.at<QUIET)return;const p=R.properties.get(t),tex=p&&p.__webglTexture;
  // 아직 화면에 나온 적 없는 그림: 한가할 때 미리 올린다. 원본을 비울 수 있고, 처음 보일 때 멈칫하지 않는다
  if(!tex){if(calm<8||early>0||!t.version)return;const d=t.source.data;if(!live(d)||Array.isArray(d)||d.complete===false||!(d.width*d.height>=16384)||t.isDepthTexture)return;early=8;R.initTexture(t);ST.early=(ST.early||0)+1;return;}
  if(p.__version!==t.version)return;
  const a=alloc.get(tex);r.tex=tex;if(!a){r.done=true;return;}
  const color=a.f===0x8C43||t.userData.pack===true||t.source.data instanceof HTMLCanvasElement||t.source.data instanceof HTMLImageElement||a.t===0x8C1A&&a.f===0x8058&&t.userData.pack!==false;
  if(on("tex")&&packOK&&!a.fixed&&!r.busy&&color&&linear(t)&&t.userData.pack!==false&&!TexPack.packed.has(tex)){
    if(packing>=2)return;packing++;r.wait=true;const v=t.version;
    TexPack.pack({tex,target:a.t,w:a.w,h:a.h,layers:a.d,levels:a.n,srgb:a.f===0x8C43,alive:()=>{const q=r.t.deref();return q&&q.version===v&&R.properties.get(q).__webglTexture===tex;}}).then(n=>{packing--;r.wait=false;if(n){r.done=true;if(on("canvas"))letGo(r,t,tex,a);}else r.at=now();});return;}
  r.done=true;if(on("canvas")&&window.TexPack&&!r.busy)letGo(r,t,tex,a);
}

/* ───────── 정점 배열 놓기 ───────── */
const slim=new WeakMap(),seenA=new WeakMap();// slim: 놓아 준 속성 {n,K,bytes,read,drop}
const BA=T.BufferAttribute.prototype,IB=T.InterleavedBuffer.prototype,COPY=0x8F36;
function wakeA(o){const s=slim.get(o);if(!s)return;slim.delete(o);let v=s.ref.deref();if(!v){ST.wake++;ST.wakeB=(ST.wakeB||0)+s.bytes;note("vertex");v=s.read();}ST.geo-=s.bytes;Object.defineProperty(o,"array",{configurable:true,enumerable:true,writable:true,value:v});s.drop?.();const q=seenA.get(o);if(q){q.at=now();q.hot=(q.hot||0)+1;}return v;}
for(const P of [BA,IB]){const d=Object.getOwnPropertyDescriptor(P,"needsUpdate");Object.defineProperty(P,"needsUpdate",{configurable:true,enumerable:d.enumerable,get(){return undefined;},set(v){if(v===true&&slim.has(this))wakeA(this);d.set.call(this,v);}});}
const readBuf=(buf,at,n,K)=>{const o=new K(n);gl.bindBuffer(COPY,buf);gl.getBufferSubData(COPY,at,o);gl.bindBuffer(COPY,null);return o;};
function slimA(o,read,drop){const v=o.array,s={ref:new WeakRef(v),n:v.length,K:v.constructor,bytes:v.byteLength,read,drop};slim.set(o,s);ST.geo+=s.bytes;Object.defineProperty(o,"array",{configurable:true,enumerable:true,get(){return wakeA(this);},set(x){slim.delete(this);ST.geo-=s.bytes;s.drop?.();Object.defineProperty(this,"array",{configurable:true,enumerable:true,writable:true,value:x});}});
  if(drop&&reg)reg.register(o,drop);}
// 배열을 되살리지 않고 종류와 길이만 본다(static-batch.js)
API.peek=a=>{const s=slim.get(a);return s?{length:s.n,constructor:s.K,BYTES_PER_ELEMENT:s.K.BYTES_PER_ELEMENT,byteLength:s.bytes}:a.array;};
API.slim=a=>slim.has(a);
/* 아직 올라가지 않은 고정 모양의 형식을 줄인다: 법선 실수 → 8비트, 색 실수 → 반정밀도, 6만 점 아래 인덱스 → 16비트. 여러 모듈이 이미 쓰는 형식이다.
   같은 속성 물체를 그대로 두고 속만 바꾸므로 쥐고 있던 쪽도 getX, setXYZ 로 그대로 쓴다 */
const squeezed=new WeakSet();
API.squeeze=g=>{if(!on("geo")||squeezed.has(g)||g.isInstancedBufferGeometry)return;squeezed.add(g);
  const free=a=>a&&!a.isInterleavedBufferAttribute&&!a.isGLBufferAttribute&&!slim.has(a)&&a.usage===T.StaticDrawUsage&&a.array&&a.array.length>300&&!bufOf.has(a.array),n=g.attributes.normal,c=g.attributes.color,x=g.index;
  if(free(n)&&n.itemSize===3&&!n.normalized&&n.array instanceof Float32Array){const s=n.array,d=new Int8Array(s.length);for(let i=0;i<d.length;i++)d[i]=Math.round(Math.max(-1,Math.min(1,s[i]))*127);n.array=d;n.normalized=true;ST.squeeze=(ST.squeeze||0)+s.byteLength-d.byteLength;}
  if(free(c)&&c.itemSize===3&&!c.normalized&&c.array instanceof Float32Array){const s=c.array,d=new Uint16Array(s.length),h=T.DataUtils.toHalfFloat;for(let i=0;i<d.length;i++)d[i]=h(s[i]);c.array=d;c.isFloat16BufferAttribute=true;Object.setPrototypeOf(c,T.Float16BufferAttribute.prototype);ST.squeeze=(ST.squeeze||0)+s.byteLength-d.byteLength;}
  if(free(x)&&x.array instanceof Uint32Array&&g.attributes.position.count<65536){const s=x.array;x.array=Uint16Array.from(s);ST.squeeze=(ST.squeeze||0)+s.byteLength/2;}};
function lookA(a,age){
  if(!a||a.isGLBufferAttribute)return;const o=a.isInterleavedBufferAttribute?a.data:a;if(slim.has(o)||o.usage!==T.StaticDrawUsage&&o.usage!==undefined)return;const v=o.array;if(!v||!v.buffer||v.byteLength<1024)return;
  let q=seenA.get(o);if(!q){seenA.set(o,{v:o.version,at:now(),n:0});return;}if(q.v!==o.version){q.v=o.version;q.at=now();q.n++;return;}
  if(now()-q.at<age||q.n>3||(q.hot||0)>3)return;const buf=bufOf.get(v);if(!buf||!gl.isBuffer(buf))return;const n=v.length,K=v.constructor;slimA(o,()=>readBuf(buf,0,n,K),hold(backB,buf));}
/* 묶음이 이 모양을 그대로 갖고 있을 때: 되살릴 곳을 묶음의 버퍼로 바꾼다. parts: {이름:{buf,at,n,K,norm,sub}} */
API.adopt=(g,parts)=>{if(!on("geo"))return false;for(const k in parts){const a=k==="index"?g.index:g.attributes[k],p=parts[k];if(!a||a.isInterleavedBufferAttribute)continue;
    const F=p.K===Float32Array,read=()=>{// 묶음이 담은 형식에서 원래 형식으로
      if(p.q==="n"){const s=readBuf(p.buf,p.at,p.n/3*4,Int8Array),o=new p.K(p.n);for(let i=0,j=0;i<p.n;i+=3,j+=4)for(let c=0;c<3;c++)o[i+c]=F?s[j+c]/127:s[j+c];return o;}
      if(p.q==="c"&&F){const s=readBuf(p.buf,p.at,p.n,Uint16Array),o=new p.K(p.n);for(let i=0;i<p.n;i++)o[i]=T.DataUtils.fromHalfFloat(s[i]);return o;}
      if(p.q==="tu"&&F||p.q==="tf"&&!F){const s=readBuf(p.buf,p.at,p.n,F?Uint16Array:Float32Array),o=new p.K(p.n),w=F?1/65535:65535;for(let i=0;i<p.n;i++)o[i]=F?s[i]*w:Math.round(s[i]*w);return o;}
      const s=readBuf(p.buf,p.at,p.n,p.sub===undefined?p.K:Uint32Array);if(p.sub===undefined)return s;const o=new p.K(p.n);for(let i=0;i<p.n;i++)o[i]=s[i]-p.sub;return o;};
    const s=slim.get(a);if(s){s.drop?.();s.drop=null;s.read=read;}else if(a.array.byteLength>1023)slimA(a,read,null);}ST.adopt=(ST.adopt||0)+1;return true;};

/* ───────── 임시 배열 비우기 ───────── */
const spy=QS.has("dietlog")?new Proxy(Array.prototype,{get(t,k,r){if(typeof k==="string"&&k!=="constructor"){const w="read-after-scrap "+(/^\d+$/.test(k)?"[n]":k)+" "+caller();ST.woke[w]=(ST.woke[w]||0)+1;}return Reflect.get(t,k,r);}}):null;
const heap=[],kept=new WeakSet();API.keep=(...a)=>{for(const x of a)kept.add(x);return a[0];};
const again=new WeakSet(),add=a=>{if(spy&&Array.isArray(a)&&again.has(a)){const w="repack-after-scrap "+caller();ST.woke[w]=(ST.woke[w]||0)+1;}if(Array.isArray(a)&&a.length>400)heap.push({r:new WeakRef(a),n:a.length,at:now(),w:QS.has("dietlog")?caller():""});};
API.scrap=(...a)=>{for(const x of a){if(Array.isArray(x))add(x);else if(x&&typeof x==="object")for(const k in x)if(Array.isArray(x[k])&&typeof x[k][0]==="number"||spy&&Array.isArray(x[k])&&again.has(x[k]))add(x[k]);}};
if(on("scrap")){
  const F=T.Float32BufferAttribute;T.Float32BufferAttribute=class Float32BufferAttribute extends F{constructor(a,...r){super(a,...r);add(a);}};
  for(const k of ['Uint16BufferAttribute','Uint32BufferAttribute']){const U=T[k];T[k]=class extends U{constructor(a,...r){super(a,...r);add(a);}};}
  const si=T.BufferGeometry.prototype.setIndex;T.BufferGeometry.prototype.setIndex=function(i){add(i);return si.call(this,i);};}
function sweepHeap(){const t=now();let n=0;for(let i=heap.length-1;i>=0;i--){const h=heap[i],a=h.r.deref();if(!a||kept.has(a)||a.length!==h.n){heap.splice(i,1);continue;}if(t-h.at<15000)continue;ST.scrap+=a.length*8;if(spy){API.log.push([h.w,h.n]);}a.length=0;if(spy){again.add(a);Object.setPrototypeOf(a,spy);}heap.splice(i,1);if(++n>400)break;}}

/* ───────── 돌리기 ───────── */
const built=()=>(!window.IdleMods||IdleMods.done.length>=IdleMods.list.length)&&!(window.BuildQueue?.pending>0);
let list=[],li=0,round=0,calm=0,beat=0;
function turn(){
  requestAnimationFrame(turn);if(gl.isContextLost()||document.hidden)return;beat++;early--;const t0=now();
  // 텍스처: 프레임마다 몇 장만 본다
  if(on("tex")||on("canvas")){if(!cursor)cursor=recs.values();for(let i=0;i<6;i++){const q=cursor.next();if(q.done){cursor=null;break;}try{look(q.value);}catch(e){q.value.done=true;if(!ST.err)console.warn("[mem-diet]",ST.err=e);}}
    if(calm>8&&beat%20===0&&on("canvas"))cold();
    if(packing&&packOK&&TexPack.step(API.blocks||(window.__isMobile?16384:65536),J=>!J.alive()))R.resetState();}
  // 정점: 다 지은 뒤에
  if(on("geo")&&calm>8&&!(window.StaticBatch?.stats().busy)){if(!list.length){if(beat%600===0||!round){round++;li=0;list=[];G.scene.traverse(o=>{if(o.geometry)list.push(o);});}}
    for(let i=0;i<24&&li<list.length&&now()-t0<1.5;i++){const o=list[li++],g=o.geometry;if(!g||!g.attributes)continue;API.squeeze(g);const age=20000;for(const k in g.attributes)lookA(g.attributes[k],age);lookA(g.index,age);if(o.isInstancedMesh){lookA(o.instanceMatrix,age);lookA(o.instanceColor,age);}}if(li>=list.length){list=[];li=0;}}
}
API.stats=()=>({pack:window.TexPack?{kind:TexPack.kind,...TexPack.stats,from:MB(TexPack.stats.from),to:MB(TexPack.stats.to)}:null,canvas:MB(ST.canvas),held:held.size,image:MB(ST.image),data:MB(ST.data),geo:MB(ST.geo),scrap:MB(ST.scrap),thaw:ST.thaw,wake:ST.wake,wakeMB:MB(ST.wakeB||0),adopt:ST.adopt,cold:ST.cold,squeeze:MB(ST.squeeze||0),early:ST.early,waiting:heap.length,woke:ST.woke,err:ST.err&&String(ST.err)});
API._={seenA,slim,bufOf,alloc,held,recs};// 재기용
API.idle=()=>{if(calm<20||packing||heap.length)return false;for(const r of recs){const t=r.t.deref();if(t&&!r.done&&!r.busy&&(R.properties.get(t).__webglTexture))return false;}return round>2;};
function start(){
  G=window.__g;R=G?.renderer;if(!R||!G.scene)return false;gl=R.getContext();if(!(gl instanceof WebGL2RenderingContext)){API.off=true;return true;}
  R.domElement.addEventListener("webglcontextlost",()=>{// 놓아 준 원본은 그림칩에만 있었다. 저장(perf.js)한 뒤 다시 읽어 이어 간다
    let last=0;try{last=+sessionStorage.getItem("gwanak.ctxlost")||0;sessionStorage.setItem("gwanak.ctxlost",Date.now());if(window.RPGSave)sessionStorage.setItem("gwanak.title.cont","1");}catch(e){}
    const go=()=>{if(document.hidden)return document.addEventListener("visibilitychange",go,{once:true});location.reload();};setTimeout(go,Date.now()-last<60000?15000:1200);});
  const later=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:4000}):setTimeout(f,500);
  later(()=>{const s=document.createElement("script");s.src="tex-pack.js"+(API.v||"");s.onload=async()=>{try{
      if(!TexPack.start(gl)){packOK=false;return;}const tick=()=>new Promise(k=>requestAnimationFrame(k));while(!TexPack.ready()){if(!TexPack.kind){packOK=false;return;}await tick();}
      const r=await TexPack.selftest(async()=>{TexPack.step(4096);R.resetState();await tick();});R.resetState();packOK=r.ok;if(!r.ok)console.warn("[mem-diet] 이 기기에서는 텍스처를 압축하지 않음",r);}catch(e){packOK=false;console.warn("[mem-diet]",e);}};
    s.onerror=()=>{packOK=false;};document.head.appendChild(s);});
  setInterval(()=>{calm=built()?calm+1:Math.min(calm,8);if(on("scrap")&&calm>10)sweepHeap();},1500);
  requestAnimationFrame(turn);return true;}
API.v=(/[?&]v=[^&#]+/.exec(document.currentScript?.src||"")||[""])[0].replace(/^&/,"?");
(function go(n){if(start()||n>1200)return;setTimeout(()=>go(n+1),250);})(0);
})();

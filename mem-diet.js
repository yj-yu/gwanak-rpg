/* MemDiet. Keep one recovery copy. With no storage, small devices
   losslessly pack geometry and static tree layers in RAM. See
   project/memory/gwanak-perf.md and tests/memdiettest.js. */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search),opt=QS.get("diet")??window.__dietTest??null,on=k=>opt===null||opt==="1"||opt.split(",").includes(k);
const API=window.MemDiet={off:!T||opt==="0"||!window.WebGL2RenderingContext||!window.WeakRef,log:[],keep(){},scrap(){},peek:a=>a.array,adopt(){return false;},stats:()=>({off:true})};
if(API.off)return;
const LEAN=!!window.__lean,TIGHT=LEAN&&(/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)||navigator.deviceMemory<=4||window.__isMobile&&!navigator.deviceMemory||(window.BlackBox?.safe||0)>0);// TIGHT: 한 번에 복사할 수 있는 양이 작은 기기
const now=()=>performance.now(),C2=WebGL2RenderingContext.prototype,MB=v=>Math.round(v/1048576*10)/10;
const ST={canvas:0,image:0,data:0,geo:0,scrap:0,thaw:0,wake:0,woke:{}};let gl=null,R=null,G=null;
const caller=()=>{const l=(new Error().stack||"").split("\n").map(s=>(/\/([\w.-]+\.(?:js|html))[^:]*:(\d+)/.exec(s)||[]).slice(1,3).join(":")).filter(s=>s&&!/^(mem-diet|three\.min|scene-rest|perf\.js)/.test(s));return l[0]||"?";};
// Attribute recovery can happen hundreds of times on a short walk.
const traceWake=QS.has("dietlog")||QS.get("diettrace")==="1";
const note=k=>{const w=traceWake?k+" "+caller():k;ST.woke[w]=(ST.woke[w]||0)+1;};

/* ───────── WebGL 호출 엿보기: 어떤 배열이 어느 버퍼에, 어떤 크기의 그림이 어느 텍스처에 있는지 ───────── */
const bufOf=new WeakMap(),alloc=new WeakMap(),backB=new WeakMap(),backT=new WeakMap();// backB, backT: 이 버퍼나 텍스처에 기대는 놓아 준 원본의 수
const reg=window.FinalizationRegistry?new FinalizationRegistry(f=>f()):null;
// One Three source can be sampled with several wrap or filter modes. A new
// clone has no renderer properties yet, so only the upload knows the handle.
// Remember directly uploaded canvases weakly. Resized sources still use touch().
let canvasPacks=new WeakMap();
function rememberPack(c,tex,a){
  if(!(c instanceof HTMLCanvasElement)||a.t!==0x0DE1||c.width!==a.w||c.height!==a.h)return;
  let refs=canvasPacks.get(c);
  if(!refs)canvasPacks.set(c,refs=new Set());
  for(const ref of refs){
    const old=ref.deref();
    if(old===tex)return;
    if(!old||!TexPack.packed.has(old))refs.delete(ref);
  }
  refs.add(new WeakRef(tex));
}
function uploadCanvas(c){
  const refs=canvasPacks.get(c);
  if(!refs)return;
  let bound;
  for(const ref of refs){
    const t=ref.deref();
    if(!t||!TexPack.packed.has(t)){refs.delete(ref);continue;}
    if(bound===undefined)bound=gl.getParameter(gl.TEXTURE_BINDING_2D);
    if(t!==bound)continue;
    guarded(()=>TexPack.unpack(t),true);
    refs.delete(ref);
  }
  if(!refs.size)canvasPacks.delete(c);
}
const sz=(v,l)=>Math.max(1,v>>l),isMain=g=>g.canvas&&g.canvas.id==="c";
// Avoid GL stalls on scans. Recheck before releasing CPU data, even after DB writes.
let resident=new WeakSet();
const uploaded=v=>{const b=bufOf.get(v);return b&&resident.has(b)?b:null;};
if(on("tex")||on("canvas")||on("geo")){
  addEventListener("webglcontextlost",e=>{if(e.target?.id==="c"){resident=new WeakSet();canvasPacks=new WeakMap();stuck.length=0;}},true);
  const bd=C2.bufferData;
  C2.bufferData=function(t,d,...r){
    bd.call(this,t,d,...r);
    if(d&&d.buffer&&d.byteLength>1023&&(t===0x8892||t===0x8893)&&isMain(this)){
      const b=this.getParameter(t===0x8892?0x8894:0x8895);
      if(b){bufOf.set(d,b);resident.add(b);}
      else bufOf.delete(d);
    }
  };
  const track=(ctx,key,info)=>{const tex=ctx.getParameter(key);if(tex)alloc.set(tex,info);};
  const s2=C2.texStorage2D,s3=C2.texStorage3D,okF=f=>f===0x8058||f===0x8C43;
  // 압축할 만한 그림은 나중에 형식을 바꿀 수 있게 texImage 로 자리를 잡는다
  C2.texStorage2D=function(t,n,f,w,h){const big=t===0x0DE1&&w*h>=16384;if(!big||!okF(f)||!isMain(this)||this.getParameter(0x88EF)){s2.call(this,t,n,f,w,h);if(big)track(this,0x8069,{t,n,f,w,h,d:1,fixed:true});return;}
    for(let l=0;l<n;l++)this.texImage2D(t,l,f,sz(w,l),sz(h,l),0,0x1908,0x1401,null);track(this,0x8069,{t,n,f,w,h,d:1});};
  C2.texStorage3D=function(t,n,f,w,h,d){if(t!==0x8C1A||!okF(f)||w*h<16384||!isMain(this)){s3.call(this,t,n,f,w,h,d);if(t===0x8C1A&&w*h>=16384)track(this,0x8C1D,{t,n,f,w,h,d,fixed:true});return;}
    for(let l=0;l<n;l++)this.texImage3D(t,l,f,sz(w,l),sz(h,l),d,0,0x1908,0x1401,null);track(this,0x8C1D,{t,n,f,w,h,d});};
  // 비워 둔 캔버스를 올리려 하면 먼저 되살린다
  for(const k of ["texImage2D","texSubImage2D"]){
    const o=C2[k];
    C2[k]=function(...a){
      const s=a[a.length-1];
      if(held.size&&s&&typeof s==="object"&&held.has(s))thaw(s,"upload");
      if(k==="texSubImage2D"&&this===gl&&a[0]===0x0DE1&&a[1]===0&&s instanceof HTMLCanvasElement)uploadCanvas(s);
      return o.apply(this,a);
    };
  }
  // 놓아 준 원본이 기대고 있는 동안은 지우지 않는다. 그 물체가 사라지면 그때 지운다
  for(const [k,m] of [["deleteBuffer",backB],["deleteTexture",backT]]){const o=C2[k];C2[k]=function(x){if(m===backB&&x)resident.delete(x);const b=x&&m.get(x);if(b&&b.owner!==resident)return;if(b&&b.n>0){if(!b.dead){b.dead=()=>o.call(this,x);if(b.o)stuck.push(b);}return;}return o.call(this,x);};}}
const stuck=[];// 지우려 했지만 놓아 준 배열이 기대고 있어 못 지운 버퍼
// A pending delete belongs to the context that accepted the original upload.
const hold=(m,x)=>{let b=m.get(x);if(!b)m.set(x,b={n:0,dead:null,owner:resident});b.n++;let done=false;return ()=>{if(done)return;done=true;if(--b.n===0&&b.dead){const f=b.dead;b.dead=null;if(b.owner===resident)f();}};};

/* 가벼운 기기: 그림 긴 변을 512(더 튕긴 기기는 256)로 묶는다. three 는 이 값을 처음 한 번만 읽으므로 나중에 capabilities 를 고쳐서는 듣지 않는다 */
if(LEAN&&QS.get("mobtex")!=="full"){const gp=C2.getParameter,cap=(window.BlackBox?.safe||0)>1?256:512;API.tableShift=Math.log2(cap);C2.getParameter=function(k){const v=gp.call(this,k);return k===0x0D33&&isMain(this)?Math.min(v,cap):v;};}

/* ───────── 그리기 상태를 그대로 두고 읽기 ───────── */
const deadP=new WeakSet();{const o=C2.deleteProgram;C2.deleteProgram=function(p){if(p)deadP.add(p);return o.call(this,p);};}
function guarded(fn,upload=false){
  // Upload touches only texture unit 0 and pixel unpack state. In particular
  // a material can have deleted its program while the program is still bound.
  if(upload){
    const g=gl,q=k=>g.getParameter(k),at=q(g.ACTIVE_TEXTURE),buf=q(g.PIXEL_UNPACK_BUFFER_BINDING);
    const px=[0x9240,0x9241,0x0CF5,0x0CF2,0x0CF3,0x0CF4,0x806E,0x806D].map(k=>[k,q(k)]);
    g.activeTexture(g.TEXTURE0);
    const tex=q(g.TEXTURE_BINDING_2D),arr=q(g.TEXTURE_BINDING_2D_ARRAY);
    try{return fn();}finally{
      g.bindTexture(g.TEXTURE_2D,tex);g.bindTexture(g.TEXTURE_2D_ARRAY,arr);g.activeTexture(at);
      g.bindBuffer(g.PIXEL_UNPACK_BUFFER,buf);for(const [k,v] of px)g.pixelStorei(k,v);
    }
  }
  const g=gl,q=k=>g.getParameter(k),caps=[0x0BE2,0x0B71,0x0B44,0x0C11,0x0B90,0x8037,0x809E].map(k=>[k,g.isEnabled(k)]),s={prog:q(0x8B8D),vao:q(0x85B5),df:q(0x8CA6),rf:q(0x8CAA),vp:q(0x0BA2),cm:q(0x0C23),at:q(0x84E0),pp:q(0x88ED),pu:q(0x88EF)},px=[0x9240,0x9241,0x0CF5,0x0CF2,0x0CF3,0x0CF4,0x806E,0x806D,0x0D05,0x0D02,0x0D03,0x0D04].map(k=>[k,q(k)]),u=[];
  for(let i=0;i<3;i++){g.activeTexture(0x84C0+i);u.push([q(0x8069),q(0x8C1D),q(0x8919)]);g.bindSampler(i,null);}
  try{return fn();}finally{for(let i=0;i<3;i++){g.activeTexture(0x84C0+i);g.bindTexture(0x0DE1,u[i][0]);g.bindTexture(0x8C1A,u[i][1]);g.bindSampler(i,u[i][2]);}
    g.activeTexture(s.at);g.bindBuffer(0x88EB,s.pp);g.bindBuffer(0x88EC,s.pu);for(const [k,v] of px)g.pixelStorei(k,v);for(const [k,v] of caps)v?g.enable(k):g.disable(k);g.colorMask(...s.cm);if(q(0x8B8D)!==s.prog)g.useProgram(s.prog&&!deadP.has(s.prog)&&g.isProgram(s.prog)?s.prog:null);g.bindVertexArray(s.vao);g.bindFramebuffer(0x8CA9,s.df);g.bindFramebuffer(0x8CA8,s.rf);g.viewport(...s.vp);}
}
const readTex=b=>{const a=b.a,w=a.w,h=a.h;return guarded(()=>window.TexPack.read(b.tex,w,h,a.f===0x8C43,a.t,b.layer||0,0));};
function flipRows(d,w,h){const n=w*4,t=new Uint8Array(n);for(let y=0;y<h>>1;y++){const a=y*n,b=(h-1-y)*n;t.set(d.subarray(a,a+n));d.copyWithin(a,b,b+n);d.set(t,b);}return d;}
const imageData=b=>{const d=readTex(b);if(b.flip)flipRows(d,b.a.w,b.a.h);return new ImageData(new Uint8ClampedArray(d.buffer),b.a.w,b.a.h);};

/* ───────── 캔버스 비우기와 되살리기 ───────── */
const cans=[],ctxOf=new WeakMap(),held={m:new WeakMap(),size:0,has(c){return held.m.has(c);},get(c){return held.m.get(c);},set(c,h){held.m.set(c,h);held.size++;reg?.register(c,()=>{held.size=Math.max(0,held.size-1);},c);},delete(c){if(held.m.delete(c)){held.size--;reg?.unregister(c);}}};// held: 비운 캔버스
const CP=HTMLCanvasElement.prototype,XP=CanvasRenderingContext2D.prototype,KEEP=["fillStyle","strokeStyle","font","textAlign","textBaseline","lineWidth","lineCap","lineJoin","miterLimit","globalAlpha","globalCompositeOperation","imageSmoothingEnabled","shadowColor","shadowBlur","shadowOffsetX","shadowOffsetY","filter","lineDashOffset","direction"];
// Storage can be unavailable for the lifetime of a tab. Do a bounded
// cleanup on allocation even if cold() never gets a chance to run.
let sweepCanvas=0;
function forgetSketch(i){
  const tail=cans.pop();
  if(i<cans.length)cans[i]=tail;
}
function rememberSketch(c){
  if(cans.length>=128){
    for(let k=0;k<4;k++){
      if(sweepCanvas>=cans.length)sweepCanvas=0;
      const e=cans[sweepCanvas];
      if(e.n>1||!e.r.deref())forgetSketch(sweepCanvas);
      else sweepCanvas++;
    }
  }
  cans.push({r:new WeakRef(c),at:now(),n:0});
}
{const gc=CP.getContext;CP.getContext=function(k,...a){const x=gc.call(this,k,...a);if(x&&k==="2d"&&!ctxOf.has(this)){ctxOf.set(this,x);rememberSketch(this);}return x;};}
// 비운 동안에는 원형(prototype)을 덫으로 바꿔 둔다. 무엇이든 부르면 되살린 뒤 원래 함수로 넘긴다
const trap=(proto,find,skip)=>{const o=Object.create(proto);for(const k of Object.getOwnPropertyNames(proto)){if(skip.includes(k))continue;const d=Object.getOwnPropertyDescriptor(proto,k);if(!d.configurable&&!d.writable)continue;
  if(d.get||d.set)Object.defineProperty(o,k,{configurable:true,get(){thaw(find(this),k);return d.get.call(this);},set(v){thaw(find(this),k);d.set?.call(this,v);}});
  else if(typeof d.value==="function")Object.defineProperty(o,k,{configurable:true,writable:true,value:function(...a){thaw(find(this),k);return proto[k].apply(this,a);}});}return o;};
const canvasOf=Object.getOwnPropertyDescriptor(XP,"canvas").get,XT=trap(XP,x=>canvasOf.call(x),["constructor","canvas"]),CT=trap(CP,c=>c,["constructor","width","height"]);
for(const k of ["width","height"]){const d=Object.getOwnPropertyDescriptor(CP,k);Object.defineProperty(CT,k,{configurable:true,get(){return held.get(this)?.[k[0]]??d.get.call(this);},set(v){thaw(this,k);d.set.call(this,v);}});}
for(const [P,k] of [[XP,"drawImage"],[XP,"createPattern"],[window.OffscreenCanvasRenderingContext2D?.prototype,"drawImage"],[window,"createImageBitmap"]]){const o=P&&P[k];if(o)P[k]=function(s,...a){if(held.size&&held.has(s))thaw(s,k);return o.call(this,s,...a);};}
{const ap=Node.prototype.appendChild,ib=Node.prototype.insertBefore,ea=Element.prototype.append;const see=c=>{if(held.size&&held.has(c))thaw(c,"attach");return c;};Node.prototype.appendChild=function(c){return ap.call(this,see(c));};Node.prototype.insertBefore=function(c,b){return ib.call(this,see(c),b);};Element.prototype.append=function(...a){a.forEach(see);return ea.apply(this,a);};}
// The finalizer must never capture the canvas or its 2D context.
const releaseCanvas=(ref,drop,bytes)=>()=>{pics.delete(ref);ST.canvas-=bytes;drop();};
function freeze(c,b){
  const x=ctxOf.get(c);if(!x||c.isConnected||held.has(c)||c.width*c.height<4096)return false;
  const h={c:new WeakRef(c),key:b.key,w:c.width,h:c.height,b,x,st:{},m:x.getTransform(),drop:hold(backT,b.tex)};for(const k of KEEP)h.st[k]=x[k];
  h.drop=releaseCanvas(h.c,h.drop,h.w*h.h*4);reg?.register(x,h.drop,h.c);c.width=c.height=1;held.set(c,h);pics.add(h.c);Object.setPrototypeOf(x,XT);Object.setPrototypeOf(c,CT);ST.canvas+=h.w*h.h*4;return true;}
/* 어느 텍스처의 원본도 아닌 캔버스(휴대폰이 줄인 사본만 올리고 남은 원본, 다 옮겨 그린 밑그림): 그림칩에 압축해 두고 비운다 */
let ci=0,coldBusy=0;
function cold(){
  if(!V.db||V.readOnly||coldBusy>=(fast&&!TIGHT?6:1)||TIGHT&&V.picture||!packOK||packing&&!fast||packing>14||!cans.length)return;
  for(let k=0;k<80&&cans.length;k++){
    const i=ci++%cans.length,e=cans[i],c=e.r.deref();
    if(!c||e.n>1){forgetSketch(i);ci=i;continue;}
    if(held.has(c)||watching.has(c)||c.isConnected||c.__keep2d||now()-e.at<(fast||LEAN?6000:20000))continue;
    const area=c.width*c.height;
    if(area<65536||Math.max(c.width,c.height)>4096||TIGHT&&(area>1048576||!still()&&area>262144))continue;
    if(srcOf.get(c)?.deref()?.source.data===c)continue;
    coldBusy++;e.n++;e.at=now();
    cool(c,e).catch(err=>{V.err=String(err);}).finally(()=>{coldBusy--;});
    return;
  }
}
async function cool(c,e){
  // A standalone sketch has no Three texture to recreate it after a loss.
  const w=c.width,h=c.height,a={t:0x0DE1,n:1,f:0x8058,w,h,d:1},device=resident;
  const current=()=>device===resident&&!filling&&!gl.isContextLost()&&!c.isConnected&&!c.__keep2d&&
    c.width===w&&c.height===h&&!held.has(c)&&srcOf.get(c)?.deref()?.source.data!==c;
  V.picture=(V.picture||0)+1;
  let key;
  try{key=await savePicture(c,a,null,current);}finally{V.picture--;}
  if(!key||!current())return;
  const tex=gl.createTexture();if(!tex)return;
  try{
    guarded(()=>{gl.activeTexture(0x84C0);gl.bindTexture(0x0DE1,tex);gl.bindBuffer(0x88EC,null);gl.pixelStorei(0x9240,false);gl.pixelStorei(0x9241,false);gl.pixelStorei(0x0CF5,4);gl.texImage2D(0x0DE1,0,0x8058,0x1908,0x1401,c);gl.texParameteri(0x0DE1,0x2801,0x2601);gl.texParameteri(0x0DE1,0x2800,0x2601);gl.texParameteri(0x0DE1,0x2802,0x812F);gl.texParameteri(0x0DE1,0x2803,0x812F);},true);
    if(!freeze(c,{tex,a,flip:false,rec:e,key}))return;
  }finally{
    // hold(backT) defers this deletion until thaw or garbage collection.
    gl.deleteTexture(tex);
  }
  const h0=held.get(c);ST.cold=(ST.cold||0)+1;
  packing++;
  try{await TexPack.pack({tex,target:0x0DE1,w,h,levels:1,srgb:false,alive:()=>held.get(c)===h0});}
  finally{packing--;}
}
let pixAt=-1e3;const srcOf=new WeakMap(),pics=new Set(),lazies=new Set();// 놓아 준 캔버스, 놓아 준 그림과 자료(되살릴 때 훑는다)
// Cancel a pending snapshot on a draw or resize, before it can become stale.
const watching=new WeakMap();
function unwatch(c){
  const watch=watching.get(c);
  if(!watch||watch.changed)return;
  watch.changed=true;Object.setPrototypeOf(c,CP);Object.setPrototypeOf(watch.ctx,XP);
}
function thaw(c,why){
  if(watching.has(c)){unwatch(c);return;}
  const h=held.get(c);if(!h||!h.back&&(filling||gl.isContextLost()))return;reg?.unregister(h.c);held.delete(c);Object.setPrototypeOf(c,CP);Object.setPrototypeOf(h.x,XP);ST.thaw++;note("canvas "+why);
  const x=h.x;c.width=h.w;c.height=h.h;
  try{const d=h.back?new ImageData(new Uint8ClampedArray(h.back.buffer),h.w,h.h):imageData(h.b);h.back=null;if(d.width===h.w&&d.height===h.h)x.putImageData(d,0,0);else{const t=document.createElement("canvas");t.width=d.width;t.height=d.height;t.getContext("2d").putImageData(d,0,0);x.drawImage(t,0,0,h.w,h.h);t.width=0;}}catch(e){console.warn("[mem-diet] 캔버스",e);}
  for(const k in h.st)try{x[k]=h.st[k];}catch(e){}x.setTransform(h.m);h.drop();const r=h.b.rec;r.hot=(r.hot||0)+1;r.at=now();r.done=false;}

/* ───────── 텍스처 살피기 ───────── */
const recs=new Set(),recOf=new WeakMap(),packBy=new WeakMap();// Source fallback for arrays, images and resized canvases.
{const d=Object.getOwnPropertyDescriptor(T.Texture.prototype,"needsUpdate");Object.defineProperty(T.Texture.prototype,"needsUpdate",{configurable:true,enumerable:d.enumerable,get(){return undefined;},set(v){if(v===true&&!this.userData?.roomOnly)touch(this);d.set.call(this,v);}});}
// Skip prefetch after disposal. A new update or a real upload can reuse it.
const disposeTexture=T.Texture.prototype.dispose;
T.Texture.prototype.dispose=function(){
  const r=recOf.get(this);
  if(r){r.closed=true;r.done=false;}
  return disposeTexture.call(this);
};
// CanvasTexture registers on construction.
API.roomTexture=t=>{
  t.userData.roomOnly=true;
  const rec=recOf.get(t);
  if(rec){recs.delete(rec);recOf.delete(t);}
};
function touch(t){let r=recOf.get(t);if(!r){r={t:new WeakRef(t),n:0,at:0,tex:null};recOf.set(t,r);recs.add(r);}r.closed=false;r.n++;r.at=now();r.done=false;{const c=t.source?.data;if(c instanceof HTMLCanvasElement)srcOf.set(c,r.t);}if(r.n>12&&r.at-r.t0<9e5)r.busy=true;if(r.n===1)r.t0=r.at;
  if(canvasPacks.has(t.source?.data)){
    const c=t.source.data;
    if(held.has(c)&&gl&&!filling&&!gl.isContextLost())thaw(c,"redraw");
    if(r.n>3)r.busy=true;
    return;
  }
  // 압축한 뒤에 새 그림이 온다: 자리를 원래 형식으로 되돌려 둔다
  {const q=t.source&&packBy.get(t.source);if(q&&q!==r&&q.tex&&window.TexPack?.packed.has(q.tex)&&gl&&!filling&&!gl.isContextLost()){const c=t.source.data;if(c&&held.has(c))thaw(c,"redraw");guarded(()=>TexPack.unpack(q.tex),true);q.done=false;q.at=r.at;q.n++;q.busy=q.n>3;}}
  if(r.tex&&window.TexPack?.packed.has(r.tex)&&gl&&!filling&&!gl.isContextLost()){const c=t.source?.data;if(c&&held.has(c))thaw(c,"redraw");guarded(()=>TexPack.unpack(r.tex),true);r.busy=r.n>3;}}
const live=o=>o&&typeof o==="object";
// The finalizer must not close over the object whose accessor it releases.
function textureRelease(job,back){
  return ()=>{if(lazies.delete(job)){back.drop();back.gone?.();}};
}
function lazy(o,key,ref,make,back,save){
  const job={o:new WeakRef(o),key,ref,save},release=textureRelease(job,back);
  function put(value){
    Object.defineProperty(o,key,{configurable:true,enumerable:true,writable:true,value});
    reg?.unregister(job);release();
  }
  function read(){
    let v=ref.deref();
    if(!v&&(filling||gl.isContextLost()))return save.blank();
    if(!v){ST.wake++;note("source");v=make();}
    put(v);return v;
  }
  Object.defineProperty(o,key,{configurable:true,enumerable:true,set:put,get:read});
  job.read=new WeakRef(read);job.release=release;lazies.add(job);reg?.register(o,release,job);
}
function isCurrentSource(o,q){
  if(!lazies.has(q))return false;
  const read=q.read.deref();
  if(read&&o&&Object.getOwnPropertyDescriptor(o,q.key)?.get===read)return true;
  reg?.unregister(q);q.release();return false;
}
/* 원본을 놓기 전에 백업부터 적는다. 적는 사이에 그림이 바뀌면 그만둔다 */
function letGo(r,t,tex,a){
  const d=t.source?.data;if(!live(d)||Array.isArray(d)||r.busy||(r.hot||0)>2||r.n>4||t.premultiplyAlpha)return;
  if(V.open){r.done=false;return;}
  if(!V.db||V.readOnly){
    if(TIGHT&&t.isDataArrayTexture&&t.userData?.frozenLayers&&!r.closed)offerFold(t);
    return;
  }
  const rest=still(),area=(d.width||0)*(d.height||0);
  // During movement keep the longer gaps. At rest a slow phone can run
  // out of space before the next ten frames, especially on the loading page.
  const gap=!rest&&area>65536?60:TIGHT&&rest?2:10;
  if(!rest&&area>262144||beat-pixAt<gap||TIGHT&&V.picture){r.done=false;return;}
  const canvas=d instanceof HTMLCanvasElement;
  if(kept.has(d))return;
  const ver=t.version,device=resident,pixels=d.data,width=d.width,height=d.height;
  const current=()=>device===resident&&!filling&&!gl.isContextLost()&&t.version===ver&&!kept.has(d)&&
    t.source.data===d&&pixels===d.data&&d.width===width&&d.height===height&&R.properties.get(t).__webglTexture===tex;
  // Skip immutable source types that drop1 would have to keep anyway.
  if(pixels?.buffer){
    const ch={0x8058:4,0x8C43:4,0x822B:2,0x8229:1}[a.f];
    if(!ch||pixels.byteLength<32768||t.mipmaps?.length||pixels.length!==a.w*a.h*a.d*ch||
       !(pixels instanceof Uint8Array||pixels instanceof Uint8ClampedArray))return;
  }else if(a.f!==0x8058&&a.f!==0x8C43)return;
  if(canvas){
    if(d.isConnected||held.has(d)||!ctxOf.has(d))return;
    if(watching.has(d)){r.done=false;return;}
  }
  pixAt=beat;
  r.wait=true;V.picture=(V.picture||0)+1;
  savePicture(d,a,pixels,current).then(key=>{
    r.wait=false;V.picture--;
    if(key&&current())drop1(r,t,tex,a,key);
    else if(V.readOnly&&t.userData?.frozenLayers)r.done=false;
  },e=>{r.wait=false;V.picture--;V.err=String(e);});
}
// Copy rows as the storage transaction can accept them. In particular, don't
// allocate a second full source image when taking a backup on a phone.
async function savePicture(d,a,pixels,current){
  let ctx,copy,w,watch;
  try{
    let size=pixels?.byteLength,step=VAULT_LIMIT;
    if(!pixels?.buffer){
      if(d instanceof HTMLCanvasElement){
        if(d.isConnected||held.has(d)||d.width*d.height<4096||!ctxOf.has(d))return;
        ctx=ctxOf.get(d);w=d.width;size=w*d.height*4;
        if(watching.has(d)||Object.getPrototypeOf(d)!==CP||Object.getPrototypeOf(ctx)!==XP||
           !Object.isExtensible(d)||!Object.isExtensible(ctx))return;
        watch={ctx,changed:false};watching.set(d,watch);Object.setPrototypeOf(ctx,XT);Object.setPrototypeOf(d,CT);
      }else{
        if(!((d.naturalWidth||d.width)*(d.naturalHeight||d.height)>=4096)||d instanceof HTMLVideoElement)return;
        copy=document.createElement("canvas");copy.width=a.w;copy.height=a.h;
        ctx=copy.getContext("2d");ctx.drawImage(d,0,0,a.w,a.h);w=a.w;size=w*a.h*4;
      }
      step=Math.floor(VAULT_LIMIT/(4*w))*4*w;
      if(!step)return;
    }
    const name=SID+"/t"+(++V.n),key=size<=step?name:{base:name,n:size,K:ctx?Uint8ClampedArray:pixels.constructor};
    for(let i=0,at=0;at<size;at+=step,i++){
      if(V.readOnly||!V.db||watch?.changed||!current())return;
      const end=Math.min(at+step,size);
      const bytes=ctx?XP.getImageData.call(ctx,0,at/(4*w),w,(end-at)/(4*w)).data:
        at===0&&end===pixels.buffer.byteLength?pixels:pixels.slice(at,end);
      try{
        await new Promise((resolve,reject)=>{
          const tx=V.db.transaction("g","readwrite");
          tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
          tx.objectStore("g").put(bytes,pageId(key,i));
        });
      }catch(e){stopWrites(e);return;}
    }
    if(watch?.changed)return;
    V.bytes+=size;return key;
  }finally{if(watch){unwatch(d);watching.delete(d);}if(copy)copy.width=0;}
}
function drop1(r,t,tex,a,key){// 올라간 그림의 원본을 놓는다
  const s=t.source,d=s.data;if(!live(d)||Array.isArray(d)||r.busy||(r.hot||0)>2||(r.n>4))return;
  const b={tex,a,flip:!!t.flipY,rec:r,key};if(t.premultiplyAlpha)return;
  if(d instanceof HTMLCanvasElement){if(a.f===0x8058||a.f===0x8C43)freeze(d,b);return;}
  if(d.data&&d.data.buffer){// DataTexture. 8비트 네 채널만 되읽을 수 있다
    const ch={0x8058:4,0x8C43:4,0x822B:2,0x8229:1}[a.f];if(d.data.byteLength<32768||!ch||t.mipmaps?.length||!(d.data instanceof Uint8Array||d.data instanceof Uint8ClampedArray))return;const D=d.data,n=D.length,K=D.constructor,size=D.byteLength,px=a.w*a.h;if(n!==px*a.d*ch)return;const back={drop:hold(backT,tex),gone(){ST.data-=size;}};ST.data+=size;
    lazy(d,"data",new WeakRef(D),()=>{const o=new K(n);for(let k=0;k<a.d;k++){const q=readTex({...b,layer:k});if(b.flip)flipRows(q,a.w,a.h);if(ch===4)o.set(q,k*px*4);else for(let i=0;i<px;i++)for(let c=0;c<ch;c++)o[(k*px+i)*ch+c]=q[i*4+c];}return o;},back,{key,blank:()=>new K(n),put:v=>v});return;}
  const w=d.naturalWidth||d.width,h=d.naturalHeight||d.height;if(!(w*h>=4096)||d instanceof HTMLVideoElement||a.f!==0x8058&&a.f!==0x8C43)return;const size=w*h*4,back={drop:hold(backT,tex),gone(){ST.image-=size;}};ST.image+=size;
  lazy(s,"data",new WeakRef(d),()=>{const c=document.createElement("canvas");c.width=a.w;c.height=a.h;const q=imageData(b);c.getContext("2d").putImageData(q,0,0);return c;},back,{key,blank(){const c=document.createElement("canvas");c.width=a.w;c.height=a.h;return c;},put(v){const c=this.blank();c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(v.buffer),a.w,a.h),0,0);return c;}});}
// 달리는 중에는 한 번에 오래 걸리는 정리를 미룬다(draw-gate.js)
const still=()=>window.DrawGate?.still?.()??true;
let cursor=null,packing=0,packOK=null,early=0;
// Settle drains API.left() with a larger budget while loading.
const boot=()=>{const l=document.getElementById("loading");return !!l&&!l.hidden;};let fast=false;
// Without disk, leave unseen textures to DrawGate on small devices.
const prefetch=()=>!TIGHT||V.db&&!V.readOnly;
API.left=()=>{
  let n=foldQ.length+folding+packing;
  const cold=packOK&&prefetch();
  for(const r of recs){
    const t=r.t.deref();if(!t||r.done||r.wait||r.busy)continue;
    if(R.properties.get(t).__webglTexture){n++;continue;}
    if(!cold||!t.version||r.closed)continue;
    const d=t.source?.data;if(live(d)&&!Array.isArray(d)&&d.width*d.height>=16384)n++;
  }
  return n;
};
const QUIET=2500,linear=t=>t.magFilter===T.LinearFilter;
function look(r){
  const t=r.t.deref();if(!t){recs.delete(r);return;}if(r.done||r.wait||t.isVideoTexture||t.isRenderTargetTexture||t.isCompressedTexture||t.isCubeTexture)return;
  if(now()-r.at<(fast?1200:QUIET))return;const p=R.properties.get(t),tex=p&&p.__webglTexture;
  // Prefetch during idle frames so the first visible draw won't stall.
  if(!tex){if(r.closed||!prefetch()||calm<8&&!LEAN&&!fast||early>0&&!fast||!t.version)return;if(fast&&packing>=10)return;const d=t.source.data;if(!live(d)||Array.isArray(d)||d.complete===false||!(d.width*d.height>=16384)||t.isDepthTexture)return;if(!packOK&&(!LEAN||Math.max(d.width,d.height)<=512))return;/* 압축도 못 하고 줄지도 않는 그림은 미리 올려도 덜 쓰지 않는다 */if(d.width*d.height>1048576&&calm>8&&!still())return;early=3;R.initTexture(t);ST.early=(ST.early||0)+1;return;}
  if(p.__version!==t.version)return;
  if(t.userData?.frozenLayers)r.closed=false;
  if(on("tex")&&packOK===null&&now()<9e4)return;// 압축할 수 있는지 아직 시험 중이면 기다린다. 먼저 끝난 것으로 치면 그 그림은 끝내 압축되지 않는다
  const a=alloc.get(tex);r.tex=tex;if(!a){r.done=true;return;}
  const color=a.f===0x8C43||t.userData.pack===true||t.source.data instanceof HTMLCanvasElement||t.source.data instanceof HTMLImageElement||a.t===0x8C1A&&a.f===0x8058&&t.userData.pack!==false;
  if(on("tex")&&packOK&&!a.fixed&&!r.busy&&color&&linear(t)&&t.userData.pack!==false&&!TexPack.packed.has(tex)){
    // Three clones can share the same GPU texture.
    if(packing>=(fast?12:4)||packing&&TexPack.jobs.some(j=>j.tex===tex))return;
    packing++;r.wait=true;const v=t.version,S=t.source,sv=S.version;packBy.set(S,r);
    TexPack.pack({tex,target:a.t,w:a.w,h:a.h,layers:a.d,levels:a.n,srgb:a.f===0x8C43,alive:()=>{const q=r.t.deref();return q&&q.version===v&&S.version===sv&&R.properties.get(q).__webglTexture===tex;}}).then(n=>{packing--;r.wait=false;if(n){r.done=true;rememberPack(S.data,tex,a);if(on("canvas"))letGo(r,t,tex,a);}else r.at=now();});return;}
  r.done=true;if(on("canvas")&&window.TexPack&&!r.busy)letGo(r,t,tex,a);
}

/* ───────── 정점 배열 놓기 ───────── */
const slim=new WeakMap(),seenA=new WeakMap();// slim: 놓아 준 속성 {n,K,bytes,read,drop}
const BA=T.BufferAttribute.prototype,IB=T.InterleavedBuffer.prototype,COPY=0x8F36;
function wakeA(o){
  const s=slim.get(o);if(!s)return;
  let v=s.ref.deref();
  if(!v&&(gl.isContextLost()||filling&&!s.packed))return new s.K(s.n);
  slim.delete(o);
  if(!v){
    ST.wake++;ST.wakeB=(ST.wakeB||0)+s.bytes;note("vertex");
    // A failed read must not orphan the backup or silently return undefined on retry.
    try{v=s.read();}catch(error){slim.set(o,s);throw error;}
  }
  unpackA(o,s,v);ST.geo-=s.bytes;
  Object.defineProperty(o,"array",{configurable:true,enumerable:true,writable:true,value:v});
  s.drop?.();
  // Ignore the first upload to a new device.
  const q=seenA.get(o);if(q){q.hot=s.packed&&s.device!==ST.device?0:(q.hot||0)+1;q.at=now();}
  return v;
}
for(const P of [BA,IB]){const d=Object.getOwnPropertyDescriptor(P,"needsUpdate");Object.defineProperty(P,"needsUpdate",{configurable:true,enumerable:d.enumerable,get(){return undefined;},set(v){if(v===true&&slim.has(this))wakeA(this);d.set.call(this,v);}});}
const readBuf=(buf,at,n,K)=>{const o=new K(n);gl.bindBuffer(COPY,buf);gl.getBufferSubData(COPY,at,o);gl.bindBuffer(COPY,null);return o;};
// Reuse a cold copy only for the exact typed array that was read. A new
// array on the same attribute can have the very same length and version.
function unpackA(o,s,v){
  untrack(s);
  if(s.key&&v)kept0.set(v,s.key);
  if(!s.packed)return;
  ST.fold-=s.bytes;ST.foldTo-=s.packed;
  if(LEAN&&v)zOf.set(v,{read:s.read,ver:o.version,bytes:s.packed});
}
// One weak registration per cold attribute.
const releaseA=(w,drop,bytes,packed)=>()=>{
  all.delete(w);ST.geo-=bytes;
  if(packed){ST.fold-=bytes;ST.foldTo-=packed;}
  drop?.();
};
function trackA(o,s){
  const w=s.entry=new WeakRef(o);
  // In-memory copies can be collected too. Keep them out of the disk
  // recovery list, and never retain their decoder in the finalizer.
  if(!s.packed)all.add(w);
  reg?.register(o,releaseA(w,s.drop,s.bytes,s.packed),w);
}
function untrack(s){
  if(!s.entry)return;
  all.delete(s.entry);reg?.unregister(s.entry);s.entry=null;
}
// Static parts sometimes share an attribute's storage with its assembler.
// Release that alias only when the exact same array has a CPU decoder.
// A GPU or disk-only backup cannot rebuild a roof during context loss.
const staticSources=new WeakMap();
// A kit can reuse the decoded array without holding it between visits.
function readSource(){
  if(this.raw)return this.raw;
  const s=this.packed;
  let v=s.ref.deref();
  if(!v){v=s.read();s.ref=new WeakRef(v);}
  return v;
}
function packedSource(s){this.packed=s;this.raw=null;}
// Every cold attribute already owns its state in slim. Share the accessors
// instead of allocating a getter, setter and closure per attribute.
const slimArray={
  configurable:true,enumerable:true,
  get(){return wakeA(this);},
  set(x){
    const s=slim.get(this);
    if(s){slim.delete(this);unpackA(this,s);ST.geo-=s.bytes;s.drop?.();}
    Object.defineProperty(this,"array",{configurable:true,enumerable:true,writable:true,value:x});
  }
};
function slimA(o,read,drop,packed=0){const v=o.array,s={ref:new WeakRef(v),n:v.length,K:v.constructor,bytes:v.byteLength,read,drop,packed,device:ST.device};slim.set(o,s);
  if(packed){ST.fold=(ST.fold||0)+s.bytes;ST.foldTo=(ST.foldTo||0)+packed;}
  const source=staticSources.get(o);
  if(source&&source.raw===v){
    if(packed)source.accept(s);
    else s.source=source;
  }
  ST.geo+=s.bytes;Object.defineProperty(o,"array",slimArray);
  if(!packed||reg)trackA(o,s);}
/* ───────── 백업: 기기 저장소에 다 적힌 배열만 놓는다 ───────── */
const SMALL=4096,SID=Date.now()+"-"+Math.floor(Math.random()*1e6),V={db:null,q:[],busy:false,readOnly:false,open:true,lost:false,n:0,bytes:0,err:null,back:0,bad:0},pend=new WeakMap(),kept0=new WeakMap(),all=new Set();
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const crc=v=>{const b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);let h=0;for(let i=0;i<b.length;i+=7)h=(h*31+b[i])|0;return h;};
function watchBackup(db){
  db.onclose=()=>{
    if(db!==V.db)return;
    V.db=null;V.lost=V.bytes>0;stopWrites("closed");
  };
  return db;
}
// Some mobile browsers invalidate a connection in the background without
// deleting the data. Reopen only for reads, without sweeping this session.
async function reconnect(){
  try{
    const q=indexedDB.open("gwanak-geo",1);
    q.onupgradeneeded=()=>q.transaction.abort();
    V.db=watchBackup(await req(q));
    V.lost=false;V.err=null;
  }catch(e){V.err=String(e);}
}
async function openV(){
  if(!window.indexedDB)return;
  const room=async()=>{
    const e=await navigator.storage?.estimate?.().catch(()=>null);
    return e&&e.quota-e.usage>=6e8;
  };
  const marker="gwanak.geo.retired";let last;
  try{last=sessionStorage.getItem(marker);}catch{}
  // Trust only a non-persisted pagehide.
  const retired=/^\d{13}-\d{1,6}$/.test(last),low=(await room())===false;
  if(low&&!retired){V.err="quota";return;}
  const q=indexedDB.open("gwanak-geo",1);q.onupgradeneeded=()=>q.result.createObjectStore("g");const db=await req(q);
  const tx=db.transaction("g","readwrite"),s=tx.objectStore("g");
  if(!low)s.delete(IDBKeyRange.bound("0",String(Date.now()-864e5),false,true));
  if(retired)s.delete(IDBKeyRange.bound(last+"/",last+"0",false,true));
  if(low){
    // Wait for the retired pages before measuring again.
    if(!await new Promise(ok=>{tx.oncomplete=()=>ok(true);tx.onabort=()=>ok(false);})){
      db.close();V.err="quota";return;
    }
  }
  try{sessionStorage.removeItem(marker);}catch{}
  if(low&&!await room()){db.close();V.err="quota";return;}
  addEventListener("pagehide",e=>{if(!e.persisted)try{sessionStorage.setItem(marker,SID);}catch{}});
  V.db=watchBackup(db);
}
function keepA(o,v,how){// how(): 놓기 직전에 부르는 {read,drop}
  // A full store can still serve an unchanged upload.
  const had=V.db&&kept0.get(v);if(had&&had.ver===o.version&&had.n===v.length){const h=how();if(h)letA(o,h,had);return;}
  if(!V.db||V.readOnly){
    // Even a private tab must be able to rebuild uploaded geometry.
    if(!V.open&&LEAN&&!pend.has(o))offerFold(o);
    return;
  }
  const j=pend.get(o);if(j){if(j!==1)j.how=how;return;}/* 1: 지금 접는 중(fold). 다 접히면 거기서 놓는다 */pend.set(o,{how,v,ver:o.version});V.q.push(new WeakRef(o));}
function letA(o,h,k){slimA(o,h.read,h.drop);slim.get(o).key=k;}
// Limit the amount synchronously cloned into a transaction. A single wall
// or road attribute can exceed the limit, even when it is first in line.
const VAULT_LIMIT=TIGHT?524288:window.__isMobile?6e5:2e6;
function pageKey(key,v){
  return v.byteLength<=VAULT_LIMIT?key:{base:key,n:v.length,K:v.constructor};
}
const pageId=(key,i)=>typeof key==="string"?key:key.base+"/"+i;
async function readBackup(key,store){
  if(typeof key==="string")return req(store.get(key));
  const out=new key.K(key.n);
  for(let offset=0,i=0;offset<out.length;i++){
    const v=await req((i?V.db.transaction("g").objectStore("g"):store).get(pageId(key,i)));
    if(!v||v.constructor!==key.K||!v.length||v.length>out.length-offset)return;
    out.set(v,offset);offset+=v.length;
  }
  return out;
}
function stopWrites(e){
  // A full database can still read the backups that already committed.
  V.err=String(e);V.readOnly=true;
  for(const ref of V.q){const o=ref.deref();if(o)pend.delete(o);}
  V.q.length=0;
}
function flushV(){
  if(V.busy||!V.q.length||V.readOnly||!V.db||gl.isContextLost())return;
  V.busy=true;
  const L=[];let bytes=0,tx;
  const finish=ok=>{
    V.busy=false;
    for(const [o,j] of L){
      pend.delete(o);
      if(!ok||gl.isContextLost()||slim.has(o)||o.array!==j.v||o.version!==j.ver)continue;
      const h=j.how();if(!h)continue;
      const k={key:j.key,ver:j.ver,n:j.v.length,sum:QS.has("dietlog")?crc(j.v):0};
      kept0.set(j.v,k);V.bytes+=j.v.byteLength;letA(o,h,k);
    }
  };
  try{
    tx=V.db.transaction("g","readwrite");const store=tx.objectStore("g");
    for(let steps=0;V.q.length&&steps<60;steps++){
      const o=V.q[0].deref(),j=o&&pend.get(o);
      if(!j||slim.has(o)||o.array!==j.v||o.version!==j.ver){
        V.q.shift();if(j)pend.delete(o);continue;
      }
      const v=j.v,span=VAULT_LIMIT/v.BYTES_PER_ELEMENT;
      if(bytes&&bytes+v.byteLength>VAULT_LIMIT)break;
      if(!j.key){j.key=pageKey(SID+"/"+(++V.n),v);j.page=0;}
      const from=j.page*span,to=Math.min(v.length,from+span);
      // A subarray would cause IndexedDB to clone the entire backing buffer.
      const data=from||to!==v.length||v.byteLength!==v.buffer.byteLength?v.slice(from,to):v;
      store.put(data,pageId(j.key,j.page++));bytes+=data.byteLength;
      if(to<v.length)break;
      V.q.shift();L.push([o,j]);
    }
  }catch(e){stopWrites(e);finish(false);return;}
  tx.oncomplete=()=>finish(true);
  tx.onabort=()=>{stopWrites(tx.error);finish(false);};
}
/* 그래픽이 되살아날 때: 다시 올리기 전에 원본을 복구한다. ?dietlog=1로 검증 */
API.verify=()=>{const bad=[],seen=new Set();let n=0;G.scene.traverse(m=>{const g=m.geometry;if(!g?.attributes)return;for(const k of [...Object.keys(g.attributes),"index"]){const a=k==="index"?g.index:g.attributes[k],o=a?.isInterleavedBufferAttribute?a.data:a,s=o&&slim.get(o);if(!s||!s.key?.sum||seen.has(o))continue;seen.add(o);n++;let c=0;try{c=crc(s.read());}catch(e){c=String(e);}if(c!==s.key.sum){let p=m,t=[];while(p&&p!==G.scene){t.push(p.name||p.type);p=p.parent;}bad.push([t.join("<"),k,s.n,s.K.name,s.drop?"own":"batch"]);}}});return {n,bad};};
let filling=false,filled=false;
async function refill(cv){
  V.bad=0;
  if(!V.db&&V.lost)await reconnect();
  const L=[];for(const w of all){const o=w.deref(),s=o&&slim.get(o);if(s&&!s.packed)L.push([o,s]);}
  if(L.length)try{for(let i=0,end=0;i<L.length;i=end){
      let bytes=0;
      while(end<L.length&&end<i+200&&(!bytes||bytes+L[end][1].bytes<=VAULT_LIMIT))bytes+=L[end++][1].bytes;
      const st=V.db?.transaction("g").objectStore("g");
      const R0=await Promise.all(L.slice(i,end).map(([,s])=>s.ref.deref()||(st&&s.key&&readBackup(s.key.key,st))));
      R0.forEach((v,k)=>{const [o,s]=L[i+k];if(slim.get(o)!==s)return;if(!v||v.length!==s.n||v.constructor!==s.K){V.bad++;return;}if(s.key?.sum&&crc(v)!==s.key.sum){V.bad++;return;}unpackA(o,s,v);slim.delete(o);s.drop?.();ST.geo-=s.bytes;Object.defineProperty(o,"array",{configurable:true,enumerable:true,writable:true,value:v});const q=seenA.get(o);if(q){q.at=now();q.hot=0;}V.back++;});}
  }catch(e){V.err=String(e);V.bad++;}
  // 캔버스와 그림
  try{const load=k=>V.db&&readBackup(k,V.db.transaction("g").objectStore("g"));
    for(const w of pics){const c=w.deref(),h=c&&held.get(c);if(!h||!h.key)continue;const v=await load(h.key);if(!v||v.length!==h.w*h.h*4){V.bad++;continue;}if(held.get(c)!==h)continue;h.back=v;thaw(c,"restore");h.b.rec.hot=0;V.back++;}
    for(const q of lazies){
      const o=q.o.deref();
      if(!isCurrentSource(o,q))continue;
      let v=q.ref.deref();
      if(!v){
        const p=await load(q.save.key);
        if(!isCurrentSource(o,q))continue;
        if(!p){V.bad++;continue;}
        v=q.save.put(p);
      }
      o[q.key]=v;V.back++;
    }
  }catch(e){V.err=String(e);V.bad++;}
  // Preserve the remaining backups for retry.
  if(V.bad){
    window.BlackBox?.note("error","geometry backup "+V.bad+" "+(V.err||""));
    return false;
  }
  if(gl.isContextLost())return false;
  // Only geometry reuses its keys. Retire this document's old pictures
  // in one range after recovery, before new uploads can start.
  if(V.db&&!V.readOnly&&!pics.size&&!lazies.size)try{
    V.db.transaction("g","readwrite").objectStore("g").delete(IDBKeyRange.bound(SID+"/t",SID+"/u",false,true));
  }catch{}
  all.clear();pics.clear();V.lost=false;ST.device=(ST.device||0)+1;
  for(const r of recs){r.done=false;r.tex=null;r.at=now();}
  list=[];filling=false;filled=true;cv.dispatchEvent(new Event("webglcontextrestored"));
  return true;
}
async function resume(cv){
  if(V.loading||gl.isContextLost())return;
  V.loading=filling=true;
  let ok=false;
  try{ok=await refill(cv);}
  catch(e){V.err=String(e);V.bad++;console.warn("[mem-diet]",e);}
  V.loading=false;
  if(!ok&&!gl.isContextLost())cv.dispatchEvent(new CustomEvent("gwrestoreblocked",{detail:()=>resume(cv)}));
}
if(on("geo")||on("canvas"))addEventListener("webglcontextrestored",e=>{
  if(e.target!==gl?.canvas)return;
  if(filled){filled=false;return;}
  e.stopImmediatePropagation();resume(e.target);
},true);
// 배열을 되살리지 않고 종류와 길이만 본다(static-batch.js)
API.readBuf=(b,at,n,K)=>readBuf(b,at,n,K);
API.peek=a=>{const s=slim.get(a);return s?{length:s.n,constructor:s.K,BYTES_PER_ELEMENT:s.K.BYTES_PER_ELEMENT,byteLength:s.bytes}:a.array;};
if(LEAN)API.staticSource=a=>{
  const raw=a.array;
  if(raw.byteLength<SMALL)return null;
  const h={raw,read:readSource,accept:packedSource};
  staticSources.set(a,h);return h;
};
// Static upload only reads. On lean devices a folded attribute can supply
// a temporary view without replacing the getter or dropping its backup.
API.batchView=a=>{
  const s=LEAN&&slim.get(a);
  if(!s?.packed)return a.array;
  let v=s.ref.deref();
  if(!v){
    if(gl.isContextLost())return a.array;
    v=s.read();s.ref=new WeakRef(v);
  }
  return v;
};
// Read-only for one mesh scan. Keep normalized, half and interleaved accessors.
API.readAttr=a=>{
  const data=a?.data||a;
  if(!LEAN||!slim.get(data)?.packed)return a;
  const temp=Object.create(data,{array:{value:API.batchView(data)}});
  return data===a?temp:Object.create(a,{data:{value:temp}});
};
API.slim=a=>slim.has(a);
/* 아직 올라가지 않은 속성만 줄인다. */
API.packGeometry=LEAN&&on("geo");
const squeezed=new WeakSet();
// After upload the layout belongs to the attribute, even across CPU copies.
const attrProto=T.BufferAttribute.prototype,uploadedOnce=attrProto.onUploadCallback;
if(on("geo"))attrProto.onUploadCallback=function(){
  this.onUploadCallback=uploadedOnce;
  return uploadedOnce.apply(this,arguments);
};
API.squeeze=g=>{if(!on("geo")||squeezed.has(g)||g.isInstancedBufferGeometry)return;squeezed.add(g);
  const free=a=>a&&a.onUploadCallback===attrProto.onUploadCallback&&!a.isInterleavedBufferAttribute&&!a.isGLBufferAttribute&&!slim.has(a)&&a.usage===T.StaticDrawUsage&&a.array&&a.array.length>300&&!bufOf.has(a.array),n=g.attributes.normal,c=g.attributes.color,x=g.index;
  if(free(n)&&n.itemSize===3&&!n.normalized&&n.array instanceof Float32Array){const s=n.array,d=new Int8Array(s.length);for(let i=0;i<d.length;i++)d[i]=Math.round(Math.max(-1,Math.min(1,s[i]))*127);n.array=d;n.normalized=true;ST.squeeze=(ST.squeeze||0)+s.byteLength-d.byteLength;}
  if(free(c)&&c.itemSize===3&&!c.normalized&&c.array instanceof Float32Array){const s=c.array,d=new Uint16Array(s.length),h=T.DataUtils.toHalfFloat;for(let i=0;i<d.length;i++)d[i]=h(s[i]);c.array=d;c.isFloat16BufferAttribute=true;Object.setPrototypeOf(c,T.Float16BufferAttribute.prototype);ST.squeeze=(ST.squeeze||0)+s.byteLength-d.byteLength;}
  if(free(x)&&x.array instanceof Uint32Array&&g.attributes.position.count<65536){const s=x.array;x.array=Uint16Array.from(s);ST.squeeze=(ST.squeeze||0)+s.byteLength/2;}};
/* 아직 그린 적 없는 정점과 읽기 전용 그림은 작업자에서 압축한다.
   대기 중에는 약한 참조만 두고, 다음 읽기에서 바로 푼다. */
let arrB=0,arrS=0;API.arrays=()=>arrS+(ST.foldTo||0);// Last scan for BlackBox.
let folding=0,foldB=0,sent=0,worker=null,jobN=0;const foldQ=[],inQ=new WeakSet(),jobs=new Map(),zOf=new WeakMap();// Reuse backups across reuploads.
const PAKO=()=>window.pako?.Inflate;
// Never queue without a decoder. A failed load must not block settle.
function offerFold(o){
  if(!window.CompressionStream||worker===false)return false;
  if(inQ.has(o))return true;
  if(!PAKO()){askPako();return false;}
  inQ.add(o);foldQ.push(new WeakRef(o));return true;
}
// A static tree atlas needs a CPU copy for context recovery. Reuse the
// geometry worker when disk writes are unavailable. Never read a lazy getter.
const layerReaders=new WeakMap(),layers={
  configurable:true,enumerable:true,
  get(){const v=layerReaders.get(this)();this.data=v;return v;},
  set(value){Object.defineProperty(this,"data",{configurable:true,enumerable:true,writable:true,value});layerReaders.delete(this);}
};
function foldInput(o){
  if(!o.isDataArrayTexture)return o.array;
  const d=o.source?.data,p=d&&Object.getOwnPropertyDescriptor(d,"data"),v=p?.value;
  return p?.configurable&&p.writable&&v instanceof Uint8Array&&v.length===d.width*d.height*d.depth*4?v:null;
}
function foldNext(){
  if(worker===false){foldQ.length=0;return;}
  if(!PAKO()){askPako();return;}
  const limit=TIGHT?(fast?2097152:1048576):(fast?8e6:2.5e6);
  while(folding<(fast?90:48)&&foldB<limit&&sent<(fast?2.4e7:1.2e7)&&foldQ.length){
    const o=foldQ[0].deref(),v=o&&!slim.has(o)&&foldInput(o);
    // An oversized mesh runs alone, one slice at a time. Do not queue a
    // second copy of the next building while the first is still in flight.
    if(v&&foldB&&foldB+v.byteLength>limit)break;
    foldQ.shift();if(o)inQ.delete(o);
    if(v)fold(o,v);
  }
}
function askPako(){
  if(askPako.did)return;
  askPako.did=1;
  const s=document.createElement("script");
  s.src="vendor/pako-inflate.min.js";
  // Textures are scanned once. Retry a missed atlas only after a successful load.
  s.onload=()=>{
    if(TIGHT&&(!V.db||V.readOnly)&&PAKO())for(const r of recs)
      if(!r.closed&&r.t.deref()?.userData?.frozenLayers)r.done=false;
  };
  document.head.appendChild(s);
}
function squash(){
  let work=Promise.resolve();
  onmessage=e=>{work=work.then(()=>one(e.data));};
  async function one({id,b,B}){
    try{
      const raw=new Uint8Array(b),n=raw.length/B;
      let lane=0,offset=0,prev=0;
      // Supply one block at a time. A second full-size array and a Blob
      // of that array otherwise coexist with the input in the worker.
      const stream=new ReadableStream({pull(controller){
        if(lane===B){controller.close();return;}
        const bytes=new Uint8Array(Math.min(65536,(B-lane)*n-offset));
        for(let i=0;i<bytes.length;){
          const end=Math.min(bytes.length,i+n-offset);
          let j=offset*B+lane;offset+=end-i;
          for(;i<end;i++,j+=B){const x=raw[j];bytes[i]=x-prev;prev=x;}
          if(offset===n){lane++;offset=prev=0;}
        }
        controller.enqueue(bytes);
      }});
      const z=await new Response(stream.pipeThrough(new CompressionStream("deflate"))).arrayBuffer();
      postMessage({id,z},[z]);
    }catch(x){postMessage({id,err:String(x)});}
  }
}
let workerURL;
function closeWorker(next){
  if(worker)worker.terminate();
  if(workerURL)URL.revokeObjectURL(workerURL);
  worker=next;workerURL=null;sent=0;
}
function hand(){
  if(worker!==null)return worker;
  try{
    workerURL=URL.createObjectURL(new Blob(["("+squash+")()"],{type:"text/javascript"}));
    worker=new Worker(workerURL);
    worker.onmessage=e=>{const f=jobs.get(e.data.id);jobs.delete(e.data.id);f?.(e.data);};
    worker.onerror=e=>{
      ST.foldErr="worker "+(e.message||"");closeWorker(false);
      for(const f of jobs.values())f({err:"worker"});jobs.clear();
    };
  }catch(x){closeWorker(false);ST.foldErr=String(x);}
  return worker;
}
// Keep the decoder outside fold so it cannot capture the raw array.
const LOG=QS.has("dietlog");
function proof(v,z,n,K,B){
  const a=opener(z,n,K,B)();ST.unfold--;
  const k=a.every((x,i)=>Object.is(x,v[i]))?"same":"differ";
  ST[k]=(ST[k]||0)+1;
}
function opener(z,n,K,B){return ()=>{
  const u=new K(n),out=new Uint8Array(u.buffer);
  if(z.parts){
    let at=0;
    for(const [part,len] of z.parts){
      decode(part,len/B,B,out.subarray(at,at+len));at+=len;
    }
    if(at!==out.length)throw Error("Incomplete geometry backup");
  }else decode(z,out.length/B,B,out);
  ST.unfold=(ST.unfold||0)+1;return u;
};}
// The local pako 1.x build accepts a caller-owned zlib output window.
// Decoding is synchronous. Return the block only after this stream stops.
let decodeBlock=null,decodeHistory=null;
function decode(z,n,B,out){
  if(!Number.isSafeInteger(n)||n<=0||n*B!==out.byteLength)throw Error("Invalid geometry length");
  const inflate=new pako.Inflate({chunkSize:65536});
  const stream=inflate.strm;
  let block=null;
  if(stream&&stream.avail_out===0&&stream.next_out===0){
    block=decodeBlock||new Uint8Array(65536);decodeBlock=null;
    stream.output=block;stream.avail_out=block.length;
  }
  // The bundled decoder allocates a 32 KiB history for multi-block streams.
  // Only lend an empty window to a pristine 15-bit stream. No old bytes are
  // available (whave=0), and a nested decode gets its own working space.
  const state=stream?.state;
  let history=null;
  if(block&&out.length>block.length&&state?.wbits===15&&state.window===null&&
      state.wsize===0&&state.wnext===0&&state.whave===0){
    history=decodeHistory||new Uint8Array(32768);decodeHistory=null;
    state.window=history;state.wsize=history.length;
  }
  let lane=0,offset=0,prev=0;
  // Decoded chunks can end in the middle of a byte lane. Rebuild in the
  // final attribute without flattening two more copies of the whole mesh.
  inflate.onData=bytes=>{
    if(bytes.length>out.length-lane*n-offset)throw Error("Excess geometry data");
    for(let i=0;i<bytes.length;){
      const end=Math.min(bytes.length,i+n-offset);
      let j=offset*B+lane;offset+=end-i;
      for(;i<end;i++,j+=B)out[j]=prev=(prev+bytes[i])&255;
      if(offset===n){lane++;offset=prev=0;}
    }
    // Window history is already stored by inflate. Reuse the output only
    // when more input remains so end-of-stream handling stays with pako.
    if(block&&stream.avail_in>0&&stream.avail_out===0){
      stream.output=block;stream.next_out=0;stream.avail_out=block.length;
    }
  };
  try{inflate.push(z,true);}finally{
    if(block)decodeBlock=block;
    if(history)decodeHistory=history;
  }
  if(inflate.err||lane!==B||offset!==0)throw Error(inflate.msg||"Invalid geometry backup");
}
/* 못 지운 버퍼: 이미 보관한 정점으로 접는다. 그림칩에 동기식 되읽기를 시키지 않는다. */
let easeAt=0;
function ease(){
  if(!stuck.length||beat-easeAt<(still()?2:20))return;
  easeAt=beat;
  let left=still()?6e5:1.5e5;
  for(let i=0;i<64&&stuck.length&&left>0;i++){
    const b=stuck[0],o=b.o.deref(),s=o&&slim.get(o);
    if(!b.dead||!s?.drop||pend.has(o)){stuck.shift();continue;}
    if(!window.CompressionStream)return;
    if(!PAKO()){askPako();return;}
    if(foldB&&foldB+s.bytes>(TIGHT?1048576:2.5e6)||sent>=1.2e7||!hand())break;
    stuck.shift();left-=s.bytes;
    easeOne(o,s);
  }
  tidy();
}
async function easeOne(o,s){
  const device=resident;
  const active=()=>device===resident&&slim.get(o)===s&&s.drop;
  const finish=()=>{folding--;foldB-=s.bytes;tidy();if(foldQ.length)foldNext();};
  folding++;foldB+=s.bytes;
  let v=s.ref.deref();
  const owned=!v;
  try{
    if(!v&&V.db&&s.key)v=await readBackup(s.key.key,V.db.transaction("g").objectStore("g"));
  }catch(err){ST.foldErr=String(err);}
  // The renderer or a batch may have taken ownership during the read.
  if(!active()||!v||v.length!==s.n||v.constructor!==s.K||!worker){finish();return;}
  const n=s.n,K=s.K,B=foldWidth(o,v);
  sent+=s.bytes;
  sendFold(++jobN,v,B,r=>{
    if(!r.err&&active()){
      const z=r.z,d=s.drop;
      if(LOG)proof(v,z,n,K,B);
      const tracked=!!s.entry;
      if(tracked)untrack(s);
      s.read=opener(z,n,K,B);s.drop=null;s.packed=z.length;
      if(s.source){s.source.accept(s);s.source=null;}
      if(tracked&&reg)trackA(o,s);
      ST.fold=(ST.fold||0)+s.bytes;ST.foldTo=(ST.foldTo||0)+z.length;
      ST.eased=(ST.eased||0)+s.bytes;d();
    }else if(r.err)ST.foldErr=r.err;
    finish();
  },owned);
}
const tidy=()=>{if(!folding&&worker)closeWorker(null);};
// Difference each axis against the same axis of the previous vertex.
function foldWidth(o,v){
  if(o.isDataArrayTexture)return 4;
  const n=seenA.get(o)?.lanes;
  return v.BYTES_PER_ELEMENT*(n&&n===o.itemSize&&v.length%n===0?n:1);
}
// Send one whole-row slice at a time. Only commit the complete result.
function sendFold(id,v,B,done,owned=false){
  const size=v.byteLength,step=TIGHT?524288-524288%B:size;
  const z=size>step?{parts:[],length:0}:null;
  function send(offset){
    const bytes=Math.min(step,size-offset);
    jobs.set(id,r=>{
      if(r.err){done(r);return;}
      const part=new Uint8Array(r.z);
      if(!z){done({z:part});return;}
      z.parts.push([part,bytes]);z.length+=part.length;
      if(offset+bytes===size)done({z});else send(offset+bytes);
    });
    try{
      const at=v.byteOffset+offset;
      // An IndexedDB read already created a private ArrayBuffer.
      const c=owned&&!LOG&&!at&&v.buffer.byteLength===bytes?v.buffer:v.buffer.slice(at,at+bytes);
      if(c.byteLength!==bytes)throw Error("Detached geometry");
      worker.postMessage({id,b:c,B},[c]);
    }catch(err){
      jobs.delete(id);queueMicrotask(()=>done({err:String(err)}));
    }
  }
  send(0);
}
// The renderer may upload a queued array before dispatch or while the
// worker runs. Lean clients without writable storage still need the copy.
function skipFold(v){
  const buf=uploaded(v);
  return buf&&(!LEAN||V.db&&!V.readOnly)&&gl.isBuffer(buf);
}
function fold(o,v){
  if(v.byteLength<4096||!window.CompressionStream||pend.has(o))return;
  // Shared static parts need a CPU reader even after a successful upload.
  const source=LEAN&&staticSources.get(o),shared=source?.raw===v;
  if(!shared&&skipFold(v)||!hand())return;
  if(shared)source.tried=true;
  const ver=o.version,n=v.length,K=v.constructor,B=foldWidth(o,v),size=v.byteLength,id=++jobN;folding++;foldB+=size;sent+=size;pend.set(o,1);
  sendFold(id,v,B,r=>{folding--;foldB-=size;pend.delete(o);
    if(!r.err&&!slim.has(o)&&o.version===ver&&foldInput(o)===v&&(shared||!skipFold(v))){
      const z=r.z;
      if(z.length>size*.75){const q=seenA.get(o);if(q)q.hot=9;}
      else{
        if(LOG)proof(v,z,n,K,B);
        const read=opener(z,n,K,B);
        if(o.isDataArrayTexture){
          const d=o.source.data;
          layerReaders.set(d,read);
          Object.defineProperty(d,"data",layers);
        }else slimA(o,read,null,z.length);
      }
    }
    else if(r.err)ST.foldErr=r.err;foldNext();
    // Release worker memory when the last job finishes.
    tidy();});
}
function lookA(a,age,rough,key){
  if(!a||a.isGLBufferAttribute)return;
  const o=a.isInterleavedBufferAttribute?a.data:a;
  // Reading a packed array wakes it. Inspect the backing store only once.
  if(slim.has(o))return;
  const count=o.__mr!==round,pinned=o.cpuResident||o.usage!==T.StaticDrawUsage&&o.usage!==undefined;
  if(pinned&&!count)return;
  const v=o.array;
  if(count&&v){o.__mr=round;arrB+=v.byteLength||0;if(LEAN)arrB+=zOf.get(v)?.bytes||0;}
  if(pinned||!v||!v.buffer||v.byteLength<SMALL||pend.has(o))return;
  let q=seenA.get(o);
  if(!q){
    // UV and road coordinates repeat along a surface. In color buffers
    // adjacent channels are usually closer than successive vertices.
    const m=o.itemSize,lanes=m===3&&(key==="position"||key==="gwLane")||
      m===2&&(key==="uv"||key==="uv1"||key==="aUv"||key==="fuv")||
      m===4&&(key==="position"&&v instanceof Int16Array||key==="normal"&&v instanceof Int8Array)?m:1;
    seenA.set(o,{v:o.version,at:now(),n:0,lanes});return;
  }
  if(q.v!==o.version){q.v=o.version;q.at=now();q.n++;return;}
  if(now()-q.at<age||q.n>3||(q.hot||0)>3)return;
  const buf=uploaded(v);
  if(!buf){
    if(now()-q.at>(fast?1200:LEAN?2500:8000)&&(q.hot||0)<3&&v.byteLength>=4096)offerFold(o);
    return;
  }
  if(rough&&now()-q.at<(LEAN?15000:1e9))return;
  const z=LEAN&&zOf.get(v);
  if(z&&z.ver===o.version){slimA(o,z.read,null,z.bytes);return;}
  // The disk path keeps a second owner of the uncompressed array alive.
  // Try the bounded worker once. Fall back if unsupported or interrupted.
  const source=LEAN&&staticSources.get(o);
  if(source?.raw===v&&!source.tried&&offerFold(o))return;
  const n=v.length,K=v.constructor;
  keepA(o,v,()=>uploaded(v)===buf&&gl.isBuffer(buf)&&bufferHandle(o,buf,n,K));
}
// 위 콜백과 별개로 만들어야 read가 같은 범위의 원본 배열(v)을 계속 쥐지 않는다.
function bufferHandle(o,buf,n,K){
  return {read:()=>readBuf(buf,0,n,K),drop:hang(o,buf)};
}
// Only lean clients drain stuck. On desktop the last holder releases directly.
const hang=(o,buf)=>{const d=hold(backB,buf);if(LEAN)backB.get(buf).o=new WeakRef(o);return d;};
/* 묶음이 이 모양을 갖고 있을 때: 되살리는 함수를 묶음 쪽 것으로 바꾼다. read: {이름: () => 배열} */
API.adopt=(g,read)=>{if(!on("geo"))return false;const buffers=resident;for(const k in read){read[k].batch=true;const a=k==="index"?g.index:g.attributes[k];if(!a||a.isInterleavedBufferAttribute)continue;
    // 압축 중이거나 압축본만 남은 모양은 그림칩에 넘기지 않는다.
    const s=slim.get(a);if(pend.get(a)===1||s?.packed)continue;
    if(s){if(s.drop){s.drop();s.drop=null;untrack(s);trackA(a,s);}s.read=read[k];}
    else if(a.array.byteLength>=SMALL){
      keepA(a,a.array,()=>buffers===resident&&{read:read[k],drop:null});
      const j=pend.get(a);if(j&&j!==1)j.batch=true;
    }
  }ST.adopt=(ST.adopt||0)+1;return true;};

// Before retiring a batch, cancel pending handoffs and wake its attributes
// through the same path that unregisters the restoration entry.
API.unadopt=g=>{
  for(const a of [...Object.values(g.attributes),g.index]){
    if(!a||a.isGLBufferAttribute)continue;
    const j=pend.get(a);if(j&&j!==1&&j.batch)j.how=()=>null;
    if(!slim.get(a)?.read.batch)continue;
    wakeA(a);
    if(LEAN&&!slim.has(a))offerFold(a);
  }
};
/* ───────── 임시 배열 비우기 ───────── */
const spy=QS.has("dietlog")?new Proxy(Array.prototype,{get(t,k,r){if(typeof k==="string"&&k!=="constructor"){const w="read-after-scrap "+(/^\d+$/.test(k)?"[n]":k)+" "+caller();ST.woke[w]=(ST.woke[w]||0)+1;}return Reflect.get(t,k,r);}}):null;
const heap=[],kept=new WeakSet();API.keep=(...a)=>{for(const x of a)kept.add(x);return a[0];};
// A cheap deterministic source already backs this upload. Reuse one
// array for repeated reads. Replacing it retires the generator.
API.pixelSource=(image,build)=>{
  kept.add(image);
  let ref=image.data&&new WeakRef(image.data);
  Object.defineProperty(image,"data",{...layers,get(){
    let a=ref?.deref();
    if(!a){a=build();ref=new WeakRef(a);}
    return a;
  }});
};
const again=new WeakSet(),add=a=>{if(spy&&Array.isArray(a)&&again.has(a)){const w="repack-after-scrap "+caller();ST.woke[w]=(ST.woke[w]||0)+1;}if(Array.isArray(a)&&a.length>400)heap.push({r:new WeakRef(a),n:a.length,at:now(),w:QS.has("dietlog")?caller():""});};
API.scrap=(...a)=>{for(const x of a){if(Array.isArray(x))add(x);else if(x&&typeof x==="object")for(const k in x)if(Array.isArray(x[k])&&typeof x[k][0]==="number"||spy&&Array.isArray(x[k])&&again.has(x[k]))add(x[k]);}};
if(on("scrap")){
  const F=T.Float32BufferAttribute;T.Float32BufferAttribute=class Float32BufferAttribute extends F{constructor(a,...r){super(a,...r);add(a);}};
  for(const k of ['Uint16BufferAttribute','Uint32BufferAttribute']){const U=T[k];T[k]=class extends U{constructor(a,...r){super(a,...r);add(a);}};}
  const si=T.BufferGeometry.prototype.setIndex;T.BufferGeometry.prototype.setIndex=function(i){add(i);return si.call(this,i);};}
function sweepHeap(){
  if(!heap.length)return;
  const t=now(),delay=LEAN||boot()?6000:15000;
  // Keep young records together at the end. Move them back once, leaving
  // the older, unvisited prefix untouched when this pass hits its limit.
  let i=heap.length,write=i,n=0;
  while(i>0){
    const h=heap[--i],a=h.r.deref();
    if(!a||kept.has(a)||a.length!==h.n)continue;
    if(t-h.at<delay){
      if(--write!==i)heap[write]=h;
      continue;
    }
    ST.scrap+=a.length*8;
    if(spy)API.log.push([h.w,h.n]);
    a.length=0;
    if(spy){again.add(a);Object.setPrototypeOf(a,spy);}
    if(++n>400)break;
  }
  if(write>i){
    heap.copyWithin(i,write);
    heap.length-=write-i;
  }
}

/* ───────── 지나온 곳 내리기(가벼운 기기) ─────────
   20초 넘게 화면과 그림자에 나오지 않았고 200m 밖에 있는 모양은 그림칩에서 내린다. 접어 둔 것이 있는 모양만이라 되읽지 않는다. 다시 보이면 three 가 펴서 올리고, 들이는 양은 draw-gate.js 가 나눈다 */
const owner=new WeakMap(),tags=new WeakMap(),V3=T&&new T.Vector3();let offN=0;
// An attribute can outlive the first facade or vehicle which used it.
// Store the sharing decision in a token without a link back to the mesh.
function canRelease(a,tag,ok){
  if(!a)return ok;
  if(a.isGLBufferAttribute||a.isInterleavedBufferAttribute)return false;
  const first=owner.get(a);
  if(!first)owner.set(a,tag);
  else if(first!==tag)first.shared=tag.shared=true;
  if(!ok||tag.shared)return false;
  const s=slim.get(a);
  return s?!!s.packed:!(a.array?.byteLength>65536);
}
function unload(o,g){
  let tag=tags.get(g);
  if(!tag)tags.set(g,tag={shared:false});
  let ok=round>=4&&offN<6&&!tag.shared&&g.__seen!==undefined&&g.__off!==g.__seen&&
    now()-g.__seen>=20000&&o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&
    o.frustumCulled&&g.boundingSphere&&window.DrawGate?.forget;
  // Check every owner even when this particular geometry must stay loaded.
  for(const k in g.attributes)ok=canRelease(g.attributes[k],tag,ok);
  if(!canRelease(g.index,tag,ok))return;
  V3.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);const c=G.camera.position;if(Math.hypot(V3.x-c.x,V3.z-c.z)-g.boundingSphere.radius*2<200)return;
  g.__off=g.__seen;offN++;ST.off=(ST.off||0)+1;DrawGate.forget(g);o.__gk=null;g.dispose();}

/* ───────── 돌리기 ───────── */
// 가벼운 기기는 뒤늦게 읽는 모듈을 기다리지 않는다. 둘레가 서고 화면에 들어오면 바로 놓기 시작한다
const built=()=>(window.__settling||(document.getElementById("loading")?.hidden??true))&&!(window.BuildQueue?.nearPending(300)>0);
let list=[],round=0,roundAt=0,calm=0,beat=0;
function turn(){
  requestAnimationFrame(turn);if(filling||gl.isContextLost()||document.hidden)return;beat++;early--;const t0=now();fast=boot();offN=0;
  // 텍스처: 프레임마다 몇 장만 본다
  if(on("tex")||on("canvas")){if(!cursor)cursor=recs.values();for(let i=0;i<(fast?300:16)&&(!fast||now()-t0<14);i++){const q=cursor.next();if(q.done){cursor=null;break;}try{look(q.value);}catch(e){q.value.done=true;if(!ST.err)console.warn("[mem-diet]",ST.err=e);}}
    if((calm>8||LEAN||fast)&&(fast||beat%6===0)&&on("canvas")&&(TIGHT||calm<=8||still()))cold();
    if(packing&&packOK&&TexPack.step(API.blocks||(window.__isMobile?16384:65536)*(fast?6:1),J=>!J.alive()))R.resetState();}
  if(on("geo")&&V.q.length&&(TIGHT||beat%6===0))flushV();if(foldQ.length)foldNext();if(LEAN&&!fast)ease();
  // 정점: 다 지은 뒤에
  /* 불러오는 동안과 묶는 동안(rough)에는 아직 안 그린 배열을 접기만 한다. 이때가 메모리가 가장 높은 때다. 그림칩에 올라간 것은 묶기가 곧 다시 읽으므로 그대로 둔다 */
  const rough=calm<=8&&!(fast&&window.__settling)||!!window.StaticBatch?.pending;
  if(on("geo")&&(LEAN||fast||!rough))scanScene(t0,rough);
}
// Include the walk itself in the frame budget. Keep one cursor per level
// instead of retaining a second list of every mesh in the whole campus.
function scanScene(t0,rough){
  if(!list.length){
    if(round&&now()-roundAt<=(fast?900:LEAN?2500:6000))return;
    round++;arrS=arrB;arrB=0;roundAt=now();
    list.push(G.scene,-1,0);
  }
  const age=fast?1200:LEAN?2500:5000,limit=fast?4000:1500,ms=fast?16:rough?3:1.5;
  function visit(o){
    const g=o.geometry;if(!g?.attributes)return;
    if(!rough&&((g.attributes.position?.count||0)<4000||still()))API.squeeze(g);
    if(LEAN&&!fast)unload(o,g);
    for(const k in g.attributes)lookA(g.attributes[k],age,rough,k);
    lookA(g.index,age,rough);
    if(o.isInstancedMesh){lookA(o.instanceMatrix,age,rough);lookA(o.instanceColor,age,rough);}
  }
  for(let n=0;n<limit&&list.length&&now()-t0<ms;n++){
    const k=list.length-3,parent=list[k],i=list[k+1]++;
    const o=i<0?parent:parent.children[i];
    // Children can be replaced between frames. New ones join the next scan.
    if(!o||i+1>=list[k+2])list.length=k;
    if(!o)continue;
    // In particular StaticBatch hides its GPU-only subtree via traverse().
    if(o.traverse!==T.Object3D.prototype.traverse){o.traverse(visit);continue;}
    if(o.children.length)list.push(o,0,o.children.length);
    visit(o);
  }
}
API.stats=()=>({pack:window.TexPack?{kind:TexPack.kind,...TexPack.stats,from:MB(TexPack.stats.from),to:MB(TexPack.stats.to)}:null,canvas:MB(ST.canvas),held:held.size,image:MB(ST.image),data:MB(ST.data),geo:MB(ST.geo),vault:{ready:!!V.db&&!V.readOnly,n:V.n,mb:MB(V.bytes),wait:V.q.length,back:V.back,bad:V.bad,err:V.err},scrap:MB(ST.scrap),thaw:ST.thaw,wake:ST.wake,wakeMB:MB(ST.wakeB||0),adopt:ST.adopt,cold:ST.cold,squeeze:MB(ST.squeeze||0),fold:[MB(ST.fold||0),MB(ST.foldTo||0),ST.unfold||0,ST.foldErr],early:ST.early,off:ST.off,eased:MB(ST.eased||0),stuck:stuck.length,proof:[ST.same||0,ST.differ||0],waiting:heap.length,woke:ST.woke,err:ST.err&&String(ST.err)});
API._={fold:()=>({q:foldQ.length,run:folding,b:foldB,jobs:jobN,round}),freed:()=>ST.canvas,seenA,slim,bufOf,alloc,held,recs};// 재기용
API.idle=()=>{if(calm<20||packing||heap.length)return false;for(const r of recs){const t=r.t.deref();if(t&&!r.done&&!r.busy&&(R.properties.get(t).__webglTexture))return false;}return round>2;};
async function startPacking(){
  const device=resident,tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const interrupted=()=>device!==resident||gl.isContextLost();
  if(interrupted())return;
  packOK=null;
  try{
    if(!TexPack.start(gl)){packOK=false;return;}
    while(!TexPack.ready()){
      if(!TexPack.kind){packOK=false;return;}
      await tick();
      if(interrupted())return;
    }
    const r=await TexPack.selftest(async()=>{TexPack.step(4096);R.resetState();await tick();});
    if(interrupted())return;
    R.resetState();packOK=r.ok;
    if(!r.ok)console.warn("[mem-diet] 이 기기에서는 텍스처를 압축하지 않음",r);
  }catch(e){
    if(interrupted())return;
    packOK=false;console.warn("[mem-diet]",e);
  }
}
// On loss, detach the old renderer callback without disposing a label
// another renderer may still be using.
function retireTextures(renderer,records){
  let dispose;
  for(const {t} of records){
    const tex=t.deref(),ls=tex?._listeners?.dispose;
    if(ls?.length===1&&renderer.properties.get(tex).__webglInit){dispose=ls[0];break;}
  }
  for(const {t} of records){
    const tex=t.deref();
    if(!tex||!tex._listeners?.dispose?.length)continue;
    const prop=renderer.properties.get(tex);
    if(!prop.__webglInit)continue;
    if(dispose)tex.removeEventListener("dispose",dispose);
    renderer.properties.remove(tex);
  }
}
function start(){
  G=window.__g;R=G?.renderer;if(!R||!G.scene)return false;gl=R.getContext();if(!(gl instanceof WebGL2RenderingContext)){API.off=true;return true;}
  R.domElement.addEventListener("webglcontextlost",()=>retireTextures(R,recs));
  if(on("geo")||on("canvas"))openV().catch(e=>{V.err=String(e);}).finally(()=>{V.open=false;});else V.open=false;
  if(on("tex")||on("canvas")){
    const s=document.createElement("script");s.src="tex-pack.js"+(API.v||"");
    s.onload=()=>{
      R.domElement.addEventListener("webglcontextrestored",startPacking);
      startPacking();
    };
    s.onerror=()=>{packOK=false;};document.head.appendChild(s);
  }
  setInterval(()=>{calm=built()?calm+3:Math.min(calm,12);if(on("scrap")&&(calm>10||LEAN||boot()))sweepHeap();},1500);
  requestAnimationFrame(turn);return true;}
Object.defineProperty(API,"restores",{get:()=>!V.lost&&!V.bad});
API.v=(/[?&]v=[^&#]+/.exec(document.currentScript?.src||"")||[""])[0].replace(/^&/,"?");
(function go(n){if(start()||n>1200)return;setTimeout(()=>go(n+1),250);})(0);
})();

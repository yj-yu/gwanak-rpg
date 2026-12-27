/* 튕김 기록기 (black-box.js) window.BlackBox
   브라우저가 탭을 죽이면 그 순간에는 아무 코드도 돌지 않는다. 그래서 3초마다 지금 상태를 이 기기에 적어 두고, 다음에 열렸을 때 마지막 기록을 보고 왜 꺼졌는지 가린다.
   - 까닭(kind): mem 게임 중 브라우저가 탭을 죽임(거의 메모리), gpu 그래픽이 끊긴 채 꺼짐, load 불러오다 꺼짐, freeze 멈춘 채 꺼짐, bg 다른 앱을 보는 사이 정리됨, code 게임 코드가 새로 읽음, user 새로고침이나 닫기
   - 앞의 넷이 30분 안에 되풀이되면 가볍게 연다(safe 1: 낮음, 2: 초저사양). render.js 와 index.html 이 읽는다. 고른 품질 설정은 바꾸지 않는다
   - 그림칩에 올린 양은 WebGL 호출을 세어 어림한다. 창과 알림은 black-box-ui.js(쓸 때만 받는다). ?debug=1 이면 바로 연다
   서버로 보내지 않는다. 점검 tests/blackboxtest.cjs */
(function(){
"use strict";
const K="gwanak.box.",QS=new URLSearchParams(location.search),T0=Date.now(),MB=1048576;
const get=(s,k)=>{try{return JSON.parse(s.getItem(K+k));}catch(e){return null;}},set=(s,k,v)=>{try{s.setItem(K+k,JSON.stringify(v));}catch(e){}};
let LS=null,SS=null;try{LS=localStorage;SS=sessionStorage;}catch(e){}
let tab=SS&&get(SS,"tab");if(!tab){tab=T0.toString(36)+Math.floor(Math.random()*1e4).toString(36);SS&&set(SS,"tab",tab);}
const nav=(()=>{try{return performance.getEntriesByType("navigation")[0].type;}catch(e){return "?";}})();
/* ───────── 지난번 ───────── */
function why(p){
  if(p.bye)return p.bye.code?"code":"user";
  if(!p.vis)return "bg";
  const last=p.ev[p.ev.length-1]||[],end=p.beat-p.t0;
  if(p.lost||p.ev.some(e=>e[1]==="gl-lost"&&end-e[0]*1000<20000))return "gpu";
  if(p.stage!=="play")return "load";
  if(last[1]==="freeze"&&end-last[0]*1000<8000)return "freeze";
  return "mem";}
const BAD=["mem","gpu","load","freeze"];let hist=(LS&&get(LS,"hist"))||[],prev=null;if(!Array.isArray(hist))hist=[];
if(LS)try{const keys=[];for(let i=0;i<LS.length;i++){const k=LS.key(i);if(k.startsWith(K+"cur."))keys.push(k.slice(K.length));}
  for(const k of keys){const p=get(LS,k);if(!p||!Array.isArray(p.ev)){LS.removeItem(K+k);continue;}const mine=k==="cur."+tab;if(!mine&&T0-p.beat<15000)continue;// 다른 창에서 지금 돌고 있는 것
    const h={...p,kind:why(p),dur:Math.round((p.beat-p.t0)/1000),nav:mine?nav:"-"};LS.removeItem(K+k);hist.push(h);if(mine)prev=h;}
  hist.sort((a,b)=>a.t0-b.t0);hist=hist.slice(-12);set(LS,"hist",hist);}catch(e){}
const recent=hist.filter(h=>BAD.includes(h.kind)&&T0-h.beat<18e5).length,pref=LS&&get(LS,"safe");
const safe=QS.has("gfx")||pref==="off"?0:pref==="on"?1:Math.min(2,recent);
/* 튕긴 것이면 시작 화면 없이 하던 자리에서 이어 간다(menus.js). 불러오다 거듭 꺼지면 시작 화면에서 멈춘다 */
if(SS&&prev&&prev.play&&[...BAD,"bg"].includes(prev.kind)&&T0-prev.beat<36e5&&recent<4)try{SS.setItem("gwanak.title.cont","1");}catch(e){}
/* ───────── 그림칩에 올린 양 ───────── */
const mem={tex:0,buf:0,rb:0},C2=window.WebGL2RenderingContext?.prototype;
let of=new WeakMap();
const count=(k,o,b)=>{if(!o)return;const p=of.get(o)||0;of.set(o,b);mem[k]+=b-p;};
const BPP={0x8C43:4,0x8058:4,0x8229:1,0x822B:2,0x881A:8,0x8814:16,0x822E:4,0x8230:8,0x81A6:4,0x81A5:2,0x88F0:4,0x8CAC:4,0x8CAD:8,0x8C3A:4,0x8051:4,0x8D62:2,0x822D:2,0x822F:4};
if(C2)try{
  const bound={0x0DE1:0x8069,0x8513:0x8514,0x8C1A:0x8C1D,0x806F:0x806A},wrap=(n,f)=>{const o=C2[n];C2[n]=function(...a){const r=o.apply(this,a);try{f.call(this,...a);}catch(e){}return r;};};
  const st=function(t,n,f,w,h,d){count("tex",this.getParameter(bound[t]),w*h*(d||1)*(t===0x8513?6:1)*(BPP[f]||4)*(n>1?4/3:1));};wrap("texStorage2D",st);wrap("texStorage3D",st);
  // mem-diet.js 는 압축할 그림의 자리를 texImage 로 잡는다. 첫 장만 세고 밉맵 몫을 더한다
  wrap("texImage2D",function(t,l,f,w,h){if(l===0&&arguments.length===9&&bound[t])st.call(this,t,Math.max(w,h)>4?2:1,f,w,h);});wrap("texImage3D",function(t,l,f,w,h,d){if(l===0&&bound[t])st.call(this,t,2,f,w,h,d);});
  // 압축한 그림(tex-pack.js, kit.js)은 실제 바이트로 센다
  {const zip=(n,at)=>{const o=C2[n],big=new WeakMap();C2[n]=function(...a){const r=o.apply(this,a);try{const t=a[0],l=a[1],x=this.getParameter(bound[t]),d=a[at],b=typeof d==="number"?d:d?.byteLength||0;if(x){if(l===0)big.set(x,0);const s=(big.get(x)||0)+b;big.set(x,s);count("tex",x,s);}}catch(e){}return r;};};zip("compressedTexImage2D",6);zip("compressedTexImage3D",7);}
  wrap("bufferData",function(t,d){const q=t===0x8892?0x8894:t===0x8893?0x8895:t===0x8F37?0x8F37:0;/* COPY_WRITE, 묶음(static-batch.js)이 자리를 잡는다 */if(!q)return;const b=typeof d==="number"?d:d?d.byteLength:0;if(b>4096)count("buf",this.getParameter(q),b);});
  wrap("renderbufferStorageMultisample",function(t,s,f,w,h){count("rb",this.getParameter(0x8CA7),w*h*(BPP[f]||4)*Math.max(1,s));});wrap("renderbufferStorage",function(t,f,w,h){count("rb",this.getParameter(0x8CA7),w*h*(BPP[f]||4));});
  for(const [n,k] of [["deleteTexture","tex"],["deleteBuffer","buf"],["deleteRenderbuffer","rb"]])wrap(n,function(o){if(o&&of.has(o)){count(k,o,0);of.delete(o);}});
}catch(e){}
/* 캔버스가 쥔 그림. 휴대폰 사파리는 따로 상한을 둔다 */
const cans=new Set();try{const P=HTMLCanvasElement.prototype,gc=P.getContext;P.getContext=function(k,...a){const x=gc.call(this,k,...a);if(k==="2d"&&!this.__bx){Object.defineProperty(this,"__bx",{value:1});if(window.WeakRef)cans.add(new WeakRef(this));}return x;};}catch(e){}
const canvas=()=>{let b=0;for(const r of cans){const c=r.deref();if(c)b+=c.width*c.height*4;else cans.delete(r);}return b;};
/* ───────── 지금 ───────── */
const me={t0:T0,beat:T0,vis:!document.hidden,stage:"boot",play:false,lost:false,bye:null,safe,ev:[],mem:null,peak:0,trend:[],fps:0,tier:"",at:null,err:0};
const B=window.BlackBox={prev,hist,safe,recent,me,BAD,live,note,report,open,setSafe(v){LS&&set(LS,"safe",v);},pref,crashed:!!prev&&BAD.includes(prev.kind)};
const save=()=>{if(LS)set(LS,"cur."+tab,me);};
function note(kind,text){const s=Math.round((Date.now()-T0)/1000),l=me.ev[me.ev.length-1];text=String(text||"").slice(0,160);if(l&&l[1]===kind&&l[2]===text){l[3]=(l[3]||1)+1;l[0]=s;}else{me.ev.push([s,kind,text]);if(me.ev.length>14)me.ev.shift();}me.beat=Date.now();save();}
let canB=0,canAt=-1e9,frame=0,frameAt=performance.now(),n=0,lastTick=performance.now();
function live(){
  const g=window.__g,R=g?.renderer,h=performance.memory;if(performance.now()-canAt>5000){canAt=performance.now();canB=Math.max(0,canvas()-(window.MemDiet?._?.freed?.()||0));}/* 비운 캔버스도 크기는 원래대로 대답하므로 그 몫을 뺀다 */
  const m={heap:h?Math.round(h.usedJSHeapSize/MB):null,cap:h?Math.round(h.jsHeapSizeLimit/MB):null,tex:Math.round(mem.tex/MB),buf:Math.round(mem.buf/MB),rb:Math.round(mem.rb/MB),can:Math.round(canB/MB),nt:R?R.info.memory.textures:0,ng:R?R.info.memory.geometries:0,np:R?.info.programs?.length||0,arr:Math.round((window.MemDiet?.arrays?.()||0)/MB)};
  m.sum=m.tex+m.buf+m.rb+m.can+m.arr+(m.heap||0);return m;}
function stage(){const g=window.__g;if(!g||!g.renderer)return "boot";const l=document.getElementById("loading");if(l&&!l.hidden)return "load";if(window.GameMenu?.titleOn)return "title";return "play";}
function tick(){
  n++;const t=performance.now(),gap=t-lastTick;lastTick=t;const g=window.__g;
  if(gap>4000&&!document.hidden&&me.vis)note("freeze",(gap/1000).toFixed(1)+"s");
  if(n%3)return;
  me.beat=Date.now();me.vis=!document.hidden;const s=stage();if(s!==me.stage){me.stage=s;note("stage",s);}if(s==="play")me.play=true;
  me.mem=live();me.peak=Math.max(me.peak,me.mem.sum);if(n%15===0){me.trend.push(me.mem.sum);if(me.trend.length>24)me.trend.shift();}
  const f=g?.renderer?.info.render.frame||0,dt=t-frameAt;me.fps=f>=frame&&dt>0?Math.round((f-frame)*1000/dt):0;frame=f;frameAt=t;me.tier=window.GFX?.tier||"";
  if(g?.P)me.at=[Math.round(g.P.x),Math.round(g.P.z),g.P.inside?String(g.P.inside.d||g.P.inside.n||g.P.inside.name||1).slice(0,20):0];
  save();}
setInterval(tick,1000);save();
/* ───────── 사건 ───────── */
const src=s=>(String(s||"").split("\n").map(l=>(/([\w.-]+\.(?:js|html))[^:\s]*:(\d+)/.exec(l)||[]).slice(1,3).join(":")).filter(x=>x&&!x.startsWith("black-box"))[0]||"");
addEventListener("webglcontextlost",e=>{if(e.target?.id!=="c")return;me.lost=true;note("gl-lost",e.statusMessage||"");},true);
addEventListener("webglcontextrestored",e=>{if(e.target?.id!=="c"||!me.lost)return;me.lost=false;of=new WeakMap();mem.tex=mem.buf=mem.rb=0;note("gl-back");},true);
addEventListener("error",e=>{if(!e.message)return;me.err++;note("error",e.message.slice(0,110)+" "+(e.filename?e.filename.replace(/^.*\//,"").split("?")[0]+":"+e.lineno:""));});
addEventListener("unhandledrejection",e=>{me.err++;const r=e.reason;note("error",String(r?.message||r).slice(0,110)+" "+src(r?.stack));});
document.addEventListener("visibilitychange",()=>{me.vis=!document.hidden;lastTick=performance.now();note(document.hidden?"hide":"show");});
let go=null;try{window.navigation?.addEventListener("navigate",e=>{if(e.hashChange||e.destination?.sameDocument||e.downloadRequest)return;go={code:e.userInitiated?"":src(new Error().stack)||(e.navigationType==="reload"?"reload":"navigate")};});}catch(e){}
addEventListener("pagehide",()=>{me.bye={t:Date.now(),code:go?.code||""};me.beat=Date.now();save();});
addEventListener("pageshow",e=>{if(e.persisted){me.bye=null;go=null;note("show");}});
/* ───────── 글로 옮기기 ───────── */
const dev=()=>{let gpu="?";try{const g=window.__g.renderer.getContext(),x=g.getExtension("WEBGL_debug_renderer_info");gpu=g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER);}catch(e){}return `${navigator.userAgent}\nGPU ${gpu}\nscreen ${screen.width}x${screen.height}@${devicePixelRatio} ram ${navigator.deviceMemory||"?"}GB cores ${navigator.hardwareConcurrency||"?"} mobile ${!!window.__isMobile}`;};
const memT=m=>m?`sum ${m.sum}MB (heap ${m.heap??"?"}, tex ${m.tex}, geo ${m.buf}, rt ${m.rb}, canvas ${m.can}, arrays ${m.arr??"?"}) n ${m.nt}/${m.ng}/${m.np??"?"}`:"-";
const row=h=>`${new Date(h.beat).toLocaleString("sv")} ${h.kind||"now"} ${h.dur??Math.round((h.beat-h.t0)/1000)}s stage ${h.stage} safe ${h.safe} tier ${h.tier} fps ${h.fps} at ${h.at||"-"}\n  ${memT(h.mem)} peak ${h.peak} trend ${h.trend.join(",")}${h.bye?.code?"\n  by "+h.bye.code:""}\n${h.ev.map(e=>`  +${e[0]}s ${e[1]} ${e[2]}${e[3]?" x"+e[3]:""}`).join("\n")}`;
function report(){return `gwanak-rpg black box ${new Date().toISOString()}\n${dev()}\n\n[now]\n${row(me)}\n\n[before]\n${[...hist].reverse().map(row).join("\n\n")||"-"}`;}
/* ───────── 창 ───────── */
let ui=null;function open(what){return ui||(ui=new Promise((ok,no)=>{const s=document.createElement("script");s.src="black-box-ui.js";s.onload=ok;s.onerror=()=>{ui=null;no();};document.head.appendChild(s);})),ui.then(()=>window.BlackBoxUI[what||"show"]()).catch(()=>{});}
const strip=LS&&get(LS,"strip");
(function when(){if(!document.body)return void setTimeout(when,200);if(QS.get("debug")==="1")open("show");else if(B.crashed&&T0-prev.beat<36e5)open("banner");if(strip)open("strip");})();
B.setStrip=v=>LS&&set(LS,"strip",v);B.strip=strip;
})();

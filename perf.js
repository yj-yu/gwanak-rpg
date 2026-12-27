/* 로딩, 런타임 성능 공통 도구 (perf.js) — 다른 스크립트보다 먼저 붙는다. 다른 모듈 로직은 건드리지 않는다.
   window.Prof       부팅 타임라인. Prof.mark("이름"), Prof.span("이름",fn). ?prof=1 이면 스크립트별 평가 시간, 모듈 ready 시각을 모아
                     부팅이 끝난 뒤 화면 왼쪽 위에 표를 띄우고 console.table로도 찍는다. Prof.report()로 언제든 꺼낼 수 있다.
   window.BuildQueue 무거운 전용 건물 빌드를 첫 화면 뒤로 미루고, 플레이어에서 가까운 것부터 프레임당 8ms 예산으로 하나씩 짓는다.
   window.TexCache   같은 캔버스 텍스처를 여러 모듈이 만들지 않게 키로 나눠 쓴다.
   window.DistVis    먼 오브젝트 숨기기(거리 기반 가시성)를 타이머 하나로 모아 돈다.

   ── 기존 건물 모듈에 BuildQueue 적용(한 줄) ──
   모듈 끝의 wait() 안에서 build()를 바로 부르는 곳:
       const go=()=>{try{build();}catch(e){...}};
   를 아래처럼 감싸기만 하면 된다(동 번호 또는 [x,z] 좌표, 생략하면 맨 뒤):
       const go=BuildQueue.wrap("B75",()=>{try{build();}catch(e){...}},{dong:"75"});
   - 첫 화면이 그려진 뒤(rAF 2번) 시작하고, 한 프레임에 8ms를 넘기면 다음 프레임으로 넘긴다. 빌드 하나는 쪼개지 않으므로 큰 빌드는 그 프레임 하나를 쓴다.
   - 매번 남은 일 중 플레이어(__g.P)와 가장 가까운 것을 고른다. 탭이 숨어 rAF가 멈춰도 250ms 타이머로 계속 진행한다.
   - ?bq=0 이면 미루지 않고 바로 부른다(전후 비교). 자동 테스트도 똑같이 돌므로 API.ready는 조금 늦게 올 뿐이다.
   ── TexCache ──
       const t=TexCache.get("pave-granite-256",()=>{...캔버스 그려서 return new THREE.CanvasTexture(c)});
   같은 키는 같은 텍스처를 돌려준다(dispose 하지 말 것). 키에는 크기, 색 등 결과를 바꾸는 값을 모두 넣는다.
   ── DistVis ──
       DistVis.add(obj,{x,z,far:1500,near:340,onNear(bool){...}})  // far 밖이면 obj.visible=false, 안이면 원래대로
   CLAUDE.md 규칙: 일반 시야(데스크톱 700m, 휴대폰 450m) 안에서는 숨기지 않는다. far는 그보다 크게.
*/
(function(){
"use strict";
const QS=new URLSearchParams(location.search);const now=()=>performance.now();
const ON=QS.get("prof")==="1";
const traceBuilds=ON||QS.get("traceBuilds")==="1";

/* ───────── Prof ───────── */
const marks=[],spans=[],scripts=[],ready={};
const Prof=window.Prof={on:ON,marks,spans,scripts,ready,
  mark(n){const t=now();marks.push([n,t]);try{performance.mark("g:"+n);}catch(e){}return t;},
  span(n,fn){const t=now();try{return fn();}finally{const d=now()-t;spans.push([n,t,d]);try{performance.measure("g:"+n,{start:t,duration:d});}catch(e){}}},
  report(){const rt={};try{for(const e of performance.getEntriesByType("resource")){const f=e.name.replace(/^.*\//,"").replace(/\?.*$/,"");rt[f]={kb:Math.round((e.encodedBodySize||0)/1024),end:e.responseEnd};}}catch(e){}
    let prev=0;const sc=scripts.map(s=>{const r=rt[s.src]||{};const ev=s.load?Math.max(0,s.load-Math.max(prev,r.end||0)):null;if(s.load)prev=s.load;return {src:s.src,kb:r.kb,evalMs:ev==null?null:Math.round(ev),at:s.load?Math.round(s.load):null};});
    return {marks:marks.map(([n,t])=>[n,Math.round(t)]),spans:spans.map(([n,t,d])=>[n,Math.round(t),Math.round(d)]),ready:Object.assign({},ready),scripts:sc,
      buildQueue:BQ.stats(),texCache:TC.stats(),json:Object.entries(rt).filter(([k])=>/\.json$/.test(k)).map(([k,v])=>[k,v.kb,Math.round(v.end)])};}};
Prof.mark("perf.js");
if(ON){
  // 스크립트별 평가 시간: 파서가 넣는 <script>마다 load 시각을 적는다
  try{new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.tagName==="SCRIPT"&&n.src){const s={src:n.src.replace(/^.*\//,"").replace(/\?.*$/,"")};scripts.push(s);n.addEventListener("load",()=>{s.load=now();},{once:true});}})
    .observe(document,{childList:true,subtree:true});}catch(e){}
  // 모듈 ready 시각(window.X.ready===true가 처음 된 때)
  let stable=0,lastN=0;const poll=()=>{for(const k of Object.keys(window)){let v;try{v=window[k];}catch(e){continue;}if(v&&typeof v==="object"&&v.ready===true&&!(k in ready))ready[k]=Math.round(now());}
    if(window.__g&&!ready.__g)ready.__g=Math.round(now());const n=Object.keys(ready).length;if(n===lastN&&ready.__g)stable++;else{stable=0;lastN=n;}
    if(stable>=20&&!Prof.shown){Prof.shown=true;show();}else setTimeout(poll,200);};setTimeout(poll,200);
  // 첫 화면 뒤 프레임 시간
  function show(){const r=Prof.report();const ft=[];let lt=now();const end=lt+3000;
    const f=()=>{const n=now();ft.push(n-lt);lt=n;if(n<end)requestAnimationFrame(f);else done();};requestAnimationFrame(f);
    function done(){ft.sort((a,b)=>a-b);const q=x=>ft.length?ft[Math.min(ft.length-1,Math.floor(ft.length*x))].toFixed(1):"-";
      const g=window.__g,R=g&&g.renderer;r.frames={n:ft.length,p50:q(.5),p90:q(.9)};if(R)r.render={calls:R.info.render.calls,tris:R.info.render.triangles,geo:R.info.memory.geometries,tex:R.info.memory.textures};
      Prof.last=r;try{console.log("[Prof]",JSON.stringify({ready:r.ready,spans:r.spans,frames:r.frames,render:r.render,bq:r.buildQueue}));console.table(r.scripts.filter(s=>s.evalMs!=null).sort((a,b)=>b.evalMs-a.evalMs).slice(0,15));}catch(e){}
      const box=document.createElement("pre");box.id="prof-box";box.style.cssText="position:fixed;left:6px;top:6px;z-index:99999;max-height:80vh;overflow:auto;background:rgba(0,0,0,.78);color:#cfe;font:11px/1.35 monospace;padding:8px 10px;border-radius:6px;pointer-events:auto;white-space:pre";
      const L=[];L.push("부팅 타임라인 (ms, 페이지 시작 기준)  [닫기: 클릭]");for(const [n,t,d] of r.spans)L.push(("  "+n).padEnd(26)+String(t).padStart(7)+"  +"+d);
      for(const [n,t] of r.marks)L.push(("  @"+n).padEnd(26)+String(t).padStart(7));
      L.push("모듈 ready");for(const [k,t] of Object.entries(r.ready).sort((a,b)=>a[1]-b[1]))L.push(("  "+k).padEnd(26)+String(t).padStart(7));
      L.push("무거운 스크립트(평가 ms, KB)");for(const s of r.scripts.filter(s=>s.evalMs!=null).sort((a,b)=>b.evalMs-a.evalMs).slice(0,10))L.push(("  "+s.src).padEnd(26)+String(s.evalMs).padStart(7)+"  "+(s.kb==null?"":s.kb+"KB"));
      L.push("JSON");for(const [k,kb,t] of r.json)L.push(("  "+k).padEnd(26)+String(t).padStart(7)+"  "+kb+"KB");
      if(r.render)L.push("그리기 "+r.render.calls+"회, 삼각형 "+r.render.tris+", 텍스처 "+r.render.tex+", 지오메트리 "+r.render.geo);
      L.push("프레임 p50 "+r.frames.p50+"ms, p90 "+r.frames.p90+"ms");const b=r.buildQueue;if(b.done)L.push("BuildQueue "+b.done+"개, 합 "+b.ms+"ms, 가장 큰 "+b.max[0]+" "+b.max[1]+"ms");
      box.textContent=L.join("\n");box.onclick=()=>box.remove();(document.body||document.documentElement).appendChild(box);}}
}

/* ───────── BuildQueue ───────── */
// 창이 낮은 노트북(1366x768 등)까지 휴대폰으로 보고 텍스처를 절반으로 묶던 것(2026-12-26): 마우스가 있고 메모리, 코어가 넉넉하면 창 크기로는 휴대폰이라 하지 않는다
const SMALLWIN=Math.min(innerWidth||9999,innerHeight||9999)<760&&(()=>{try{if((navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4)return true;return !matchMedia("(hover:hover) and (pointer:fine)").matches;}catch(e){return true;}})();
const MOBILE=SMALLWIN||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||(/Macintosh/.test(navigator.userAgent||"")&&navigator.maxTouchPoints>1)||(()=>{try{return matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<820;}catch(e){return false;}})();
window.__isMobile=MOBILE;
if(QS.get("perf")==="1"){const s=document.createElement("script");s.src="perf-hud.js";document.head.appendChild(s);}// 실제 기기에서 재는 판
/* ───────── 창 크기 기억하기 ─────────
   innerWidth, innerHeight 를 읽으면 브라우저는 그 자리에서 화면 배치를 다시 셈한다. 프레임마다 읽는 모듈이 여럿이라 휴대폰에서 한 프레임에 수십 ms 를 썼다.
   처음 읽은 값을 적어 두고, 창 크기가 바뀌거나 5초가 지나면 다시 읽는다. ?vpcache=0 끄기 */
if(QS.get("vpcache")!=="0")try{
  const drops=[],drop=()=>{for(const f of drops)f();};
  for(const k of ["innerWidth","innerHeight"]){
    const d=Object.getOwnPropertyDescriptor(window,k);if(!d||!d.get||!d.configurable)continue;let v=0,at=-1e9;
    drops.push(()=>{at=-1e9;});
    Object.defineProperty(window,k,{configurable:true,enumerable:true,get(){const t=now();if(t-at>5000){v=d.get.call(window);at=t;}return v;},set(n){if(d.set)d.set.call(window,n);at=-1e9;}});
  }
  for(const e of ["resize","orientationchange","fullscreenchange"])addEventListener(e,drop,true);if(window.visualViewport)visualViewport.addEventListener("resize",drop,true);
}catch(e){}
/* ───────── 프레임 박자 맞추기 ───────── window.Pace
   어떤 프레임은 16ms, 어떤 프레임은 33ms 로 들쭉날쭉하면 평균 FPS 가 높아도 끊겨 보인다. 모든 모듈의 requestAnimationFrame 을 한데 모아 같은 간격으로 돌린다.
   - 휴대폰의 90, 120Hz 화면에서는 60 안팎까지만 그린다(뜨거워져 느려지는 것도 막는다). 컴퓨터는 화면 주사율 그대로.
   - 그 간격을 못 지키는 프레임이 많으면(해상도 낮추기 render.js DRS 를 먼저 기다린 뒤) 한 단계 느린 고른 박자로 바꾼다. 60 → 30, 120 → 60 → 40 → 30. 30 아래로는 내리지 않는다.
   - 느린 박자로 돌 때는 그림칩이 빠른 박자 안에 일을 마치는지 울타리(fenceSync)로 지켜본다. 늘 마칠 때만 빠른 박자로 돌아가고, 그래도 못 지키면 되돌린 뒤 다음 시도를 두 배 늦춘다.
   Pace.interval 이 지금 노리는 간격(ms), Pace.work 는 지난 프레임의 자바스크립트 시간. ?pace=0 끄기, ?pace=30 이나 60 으로 고정 */
const PACE=window.Pace={on:false,div:1,vs:1000/60,interval:1000/60,work:0,log:[],late:0};
if(QS.get("pace")!=="0"&&(!navigator.webdriver||QS.get("pace"))){
  const raw=window.requestAnimationFrame.bind(window),live=new Map(),gaps=new Float32Array(120),force=+QS.get("pace")||0;
  let list=[],next=1,asked=false,rawAt=0,ran=-1e9,gi=0,gn=0,base=1,n=0,ok=0,busy=0,since=0,bad=0,trial=0,retry=12000,idle=0,slower=0,fence=null,fit=0,seen=0;
  const note=why=>{PACE.log.push([Math.round(now()/1000),PACE.div,why]);if(PACE.log.length>20)PACE.log.shift();};
  const set=(d,why)=>{PACE.div=d;PACE.interval=d*PACE.vs;n=ok=busy=fit=seen=0;since=now();bad=0;note(why);};
  const ctx=()=>{const g=window.__g?.renderer?.getContext?.();return g&&g.fenceSync&&!g.isContextLost()?g:null;};
  const mark=()=>{const g=PACE.div>base&&ctx();if(!g)return;if(fence)g.deleteSync(fence);fence=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();};
  const peek=()=>{const g=fence&&ctx();if(!g)return;seen++;if(g.getSyncParameter(fence,g.SYNC_STATUS)===g.SIGNALED)fit++;g.deleteSync(fence);fence=null;};
  const report=e=>{if(typeof reportError==="function")reportError(e);else setTimeout(()=>{throw e;});};
  // 화면 주사율: 최근 간격 가운데 짧은 쪽 1할의 평균
  function rate(){const a=Array.from(gaps.subarray(0,gn)).sort((p,q)=>p-q),k=Math.max(3,Math.floor(a.length*.1));let v=0;for(let i=0;i<k;i++)v+=a[i];v=Math.min(16.9,Math.max(4,v/k));
    if(Math.abs(v-PACE.vs)<PACE.vs*.08){slower=0;return;}if(v>PACE.vs&&++slower<8)return;slower=0;PACE.vs=v;/* 프레임이 무거워 짧은 간격이 안 보이는 것과 주사율이 정말 내려간 것을 가린다 */const b=force?Math.max(1,Math.round(1000/force/v)):MOBILE?Math.max(1,Math.round(1000/60/v+.01-(v>10.5&&v<12?.5:0))):1;
    if(b!==base){base=b;set(b,"hz "+Math.round(1000/v));}else PACE.interval=PACE.div*v;}
  function judge(gap){// 1.5초마다 고른지 본다
    if(force)return;const vs=PACE.vs,span=now()-since;n++;busy+=PACE.work;if(gap<(PACE.div+.4)*vs)ok++;if(span<1500)return;
    const q=ok/n,w=busy/n;PACE.late=1-q;n=ok=busy=0;since=now();
    if(trial){if(q<.88){retry=Math.min(300000,retry*2);idle=now()+retry;const d=trial;trial=0;set(d,"back");}else if(++bad>=2){trial=0;bad=0;note("keep");}return;}
    if(q<.72)bad++;else bad=Math.max(0,bad-1);
    // 자바스크립트만으로 넘치면 해상도를 낮춰도 소용없으니 바로, 아니면 해상도가 내려갈 시간을 준다
    if(bad>=(w>vs*PACE.div*.85?2:6)&&(PACE.div+1)*vs<=34.5){
      if((PACE.div+1)*vs>17.5&&PACE.lower?.()){bad=0;note("lower");return;}// 60 아래로 내려가기 전에 품질을 먼저 한 단계 내려 본다(render.js)
      set(PACE.div+1,"slow");idle=now()+retry;PACE.slowed?.();return;}
    if(PACE.div>base&&q>.94&&seen>=60){const free=fit/seen;if(free<.95||w>vs*(PACE.div-1)*.7)fit=seen=0;else if(now()>idle){trial=PACE.div;set(PACE.div-1,"try");}}
  }
  function beat(t){
    asked=false;const g=t-rawAt;rawAt=t;if(g>2&&g<60){gaps[gi++%120]=g;gn=Math.min(120,gn+1);if(gi%60===0)rate();}
    if(PACE.div>1&&t-ran<(PACE.div-.5)*PACE.vs){if(fence&&t-ran>(PACE.div-1.5)*PACE.vs)peek();ask();return;}
    const gap=t-ran;ran=t;const q=list;list=[];const t0=now();
    for(const c of q){const f=c.f;if(!f)continue;c.f=null;live.delete(c.id);try{f(t);}catch(e){report(e);}}
    PACE.work=now()-t0;mark();if(gap<400&&!document.hidden)judge(gap);else{n=ok=busy=0;since=now();}
    if(list.length)ask();
  }
  const ask=()=>{if(!asked){asked=true;raw(beat);}};
  window.requestAnimationFrame=f=>{const c={id:next++,f};list.push(c);live.set(c.id,c);ask();return c.id;};
  window.cancelAnimationFrame=id=>{const c=live.get(id);if(c){c.f=null;live.delete(id);}};
  PACE.on=true;PACE.set=d=>set(d,"hand");if(force)set(base=Math.max(1,Math.round(1000/force/PACE.vs)),"fixed");
}
/* ───────── 타이머 나눠 돌리기 ─────────
   모듈 수십 개가 저마다 setInterval(0.1~몇 초)을 돌린다. 여러 개가 한 프레임에 겹치면 화면이 툭 멈춘다.
   한 프레임에 타이머 일이 예산을 넘으면 나머지는 다음 프레임에 이어서 한다. 순서는 그대로이고 늦어지는 것은 몇 프레임이다.
   0.1초보다 잦은 타이머, 숨은 탭, 프레임이 멈춘 때에는 손대지 않는다. ?spread=0 끄기 */
if(QS.get("spread")!=="0"){
  const si=window.setInterval,ci=window.clearInterval,ct=window.clearTimeout,LIMIT=MOBILE?3:5,W=[],rec=new Map();let spent=0,frameAt=-1e9;// 밀린 지 0.25초가 넘으면 예산을 늘려 늦어도 1초 안에는 모두 돈다
  const fire=r=>{const t=now();try{r.fn.apply(window,r.args);}finally{spent+=now()-t;}};
  const turn=()=>{requestAnimationFrame(turn);frameAt=now();spent=0;while(W.length&&spent<LIMIT*Math.min(4,1+Math.max(0,frameAt-W[0].since-250)/250)){const r=W.shift();r.wait=false;if(!r.off)fire(r);}};requestAnimationFrame(turn);
  window.setInterval=function(fn,ms,...args){
    if(typeof fn!=="function"||!(ms>=100))return si.apply(window,arguments);
    const r={fn,args,wait:false,off:false},id=si(()=>{if(r.wait)return;if(document.hidden||now()-frameAt>250||spent<LIMIT&&!W.length){fire(r);return;}r.wait=true;r.since=now();W.push(r);},ms);
    rec.set(id,r);return id;};
  const stop=(f,id)=>{const r=rec.get(id);if(r){r.off=true;rec.delete(id);}return f.call(window,id);};
  window.clearInterval=function(id){return stop(ci,id);};window.clearTimeout=function(id){return stop(ct,id);};
}
const BUDGET=MOBILE?2.5:4,OFF=QS.get("bq")==="0";const Q=[];let started=false,firstFrame=false,pending=false;const st={done:0,ms:0,max:["",0],log:[]};
function posOf(t){const o=t.at;if(!o)return null;if(typeof o==="function"){try{return o();}catch(e){return null;}}
  if(Array.isArray(o))return o;if(o.dong!=null){const g=window.__g;const b=g&&g.BYDONG&&g.BYDONG.get(String(o.dong));if(b&&b.c)return b.c;}if(o.x!=null)return [o.x,o.z];return null;}
function nextTask(){const g=window.__g,P=g&&g.P;let bi=-1,bd=Infinity;for(let i=0;i<Q.length;i++){const t=Q[i];let d=t.prio!=null?-1e9+t.prio:1e8+i;
    const p=P&&posOf(t);if(p&&t.prio==null)d=Math.hypot(p[0]-P.x,p[1]-P.z);if(d<bd){bd=d;bi=i;}}return bi<0?null:Q.splice(bi,1)[0];}
function recordBuild(name,start,elapsed,trace,completed){
  if(completed)st.done++;
  st.ms+=elapsed;
  if(elapsed>st.max[1])st.max=[name,Math.round(elapsed)];
  st.log.push([name,Math.round(start),Math.round(elapsed)]);
  if(st.log.length>80)st.log.splice(0,40);
  if(trace)Prof.spans.push(["bq:"+name,start,elapsed]);
}
// 로딩 화면이 떠 있는 동안은 손댈 사람이 없으니 한 번에 넉넉히 짓는다(입장 전에 주변 건물, 땅을 다 세워 둔다).
function booting(){const l=document.getElementById("loading");return !!l&&!l.hidden;}
function step(){pending=false;const t0=now(),boot=booting(),budget=boot?(MOBILE?40:60):BUDGET;let ran=0;while(Q.length&&now()-t0<budget&&(!MOBILE||boot||ran<1)){const t=nextTask();if(!t)break;const s=now();
    try{t.fn();}catch(e){console.warn("[BuildQueue] "+t.name,e);}
    ran++;recordBuild(t.name,s,now()-s,true,true);}
  if(Q.length)schedule();}
function schedule(){if(pending)return;pending=true;let fired=false;const run=()=>{if(fired)return;fired=true;step();};
  if(booting()){requestAnimationFrame(run);setTimeout(run,60);return;}
  if(MOBILE){setTimeout(()=>requestAnimationFrame(run),180);setTimeout(run,450);}
  else if(window.requestIdleCallback){requestAnimationFrame(()=>requestIdleCallback(run,{timeout:220}));setTimeout(run,300);}
  else{requestAnimationFrame(()=>setTimeout(run,0));setTimeout(run,250);}}
function kick(){if(started)return;started=true;
  // 첫 화면이 그려진 뒤 시작: __g가 생기고 rAF 두 번 (휴대폰은 초기 지형 업로드 뒤 메모리가 안정되도록 600ms 여유)
  (function w(n){if(window.__g||n>600){requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{firstFrame=true;Prof.mark("firstFrame");schedule();},MOBILE?600:0)));setTimeout(()=>{if(!firstFrame){firstFrame=true;schedule();}},3500);}else setTimeout(()=>w(n+1),100);})(0);}
// One frame budget for cooperative building work across all districts. A distance
// of Infinity leaves a detail job dormant until the camera approaches.
const slices=new Set();
let sliceFrame=0,sliceTimer=0;
function distanceToJob(job){return job.distance?job.distance():Number.MAX_VALUE;}
function requestSlices(){
  if(sliceTimer){clearTimeout(sliceTimer);sliceTimer=0;}
  if(sliceFrame)return;
  if(document.hidden)sliceTimer=setTimeout(runSlices,250);
  else sliceFrame=requestAnimationFrame(runSlices);
}
function advanceSlice(job,deadline){
  const start=now();
  try{
    let done=job.step(deadline);
    while(OFF&&!done)done=job.step(Infinity);
    if(done)slices.delete(job);
  }catch(error){slices.delete(job);console.warn("[BuildQueue] "+job.name,error);}
  const elapsed=now()-start;
  recordBuild(job.name,start,elapsed,traceBuilds,!slices.has(job));
}
// 휴대폰: 앞 프레임이 이미 느렸으면(34ms 넘음) 이번 프레임은 쉬고, 그 밖에도 두 프레임에 한 번만 짓는다.
// 조각 하나가 마감을 넘겨 20ms 넘게 걸리는 일이 있어, 매 프레임 돌면 걸을 때 화면이 툭툭 끊긴다(2026-12-19 측정).
let sliceLast=0,sliceSkip=0;
function runSlices(){
  sliceFrame=sliceTimer=0;
  const boot=booting();
  if(MOBILE&&!OFF&&!document.hidden&&!boot){const t=now(),gap=t-sliceLast;sliceLast=t;
    if(sliceSkip<3&&(gap>34||sliceSkip===0)){sliceSkip++;sliceFrame=requestAnimationFrame(runSlices);return;}
    sliceSkip=0;}
  const deadline=OFF?Infinity:now()+(boot?(MOBILE?24:32):(MOBILE?2:2.5)),eligible=[];
  // 같은 작업의 거리 값만 갱신한다. 이미 가까운 순서면 등록 순서 그대로 실행한다.
  let last=-Infinity,ordered=true;
  for(const job of slices){
    const distance=distanceToJob(job);
    if(!Number.isFinite(distance))continue;
    if(distance<last)ordered=false;
    job.rank=last=distance;eligible.push(job);
  }
  if(!ordered)eligible.sort((a,b)=>a.rank-b.rank);
  for(const job of eligible){
    advanceSlice(job,deadline);
    if(now()>=deadline)break;
  }
  if(!slices.size)return;
  if(eligible.length)requestSlices();
  else sliceTimer=setTimeout(requestSlices,250);
}
document.addEventListener("visibilitychange",()=>{
  if(sliceFrame)cancelAnimationFrame(sliceFrame);
  sliceFrame=0;
  if(slices.size)requestSlices();
});
function pendingBuilds(){
  let count=Q.length;
  for(const job of slices)if(Number.isFinite(distanceToJob(job)))count++;
  return count;
}
const BQ=window.BuildQueue={budget:BUDGET,off:OFF,mobile:MOBILE,
  add(name,fn,at,prio){if(typeof fn!=="function"&&typeof at==="function"){const tmp=fn;fn=at;at=tmp;}if(OFF){try{fn();}catch(e){console.warn("[BuildQueue] "+name,e);}return;}Q.push({name,fn,at,prio});if(firstFrame)schedule();else kick();},
  wrap(name,fn,at,prio){if(typeof fn!=="function"&&typeof at==="function"){const tmp=fn;fn=at;at=tmp;}return function(){BQ.add(name,fn,at,prio);};},
  slices(name,step,distance){
    const job={name,step,distance,rank:0};slices.add(job);
    // Disable time slicing for the comparison mode, but build near assets only
    // once their owner is installed and the camera is within range.
    if(OFF&&!distance){advanceSlice(job,Infinity);return;}
    requestSlices();
  },
  get pending(){return pendingBuilds();},
  // 입장 대기용: 줄 선 일 + 가까이(r 안) 있는 조각 일. 거리 없는 배경 일(산책 길, 정원 등)은 들어간 뒤에 해도 된다.
  nearPending(r){let n=Q.length;for(const job of slices){const d=distanceToJob(job);if(d>=0&&d<r)n++;}return n;},
  list(){const o=Q.map(t=>t.name);for(const job of slices){const d=distanceToJob(job);if(Number.isFinite(d))o.push(job.name+"@"+Math.round(d));}return o;},
  stats(){return {done:st.done,ms:Math.round(st.ms),max:st.max,pending:pendingBuilds(),log:st.log.slice(-40)};}};

/* ───────── 휴대폰 WebGL 메모리 보호 ─────────
   큰 텍스처는 긴 변 512px 사본만 보관한다. 원본은 미니맵, 글자 비율, 다른 재질에서도
   쓸 수 있으므로 소유자가 놓으면 회수되게 둔다. WebGL 복구 때 재업로드할 사본도 지우지 않는다. */
function guardMobileTextures(){
  const T=window.THREE;if(!T||!MOBILE||T.__mobGuarded||QS.get("mobtex")==="full")return;
  T.__mobGuarded=true;
  const OrigCT=T.CanvasTexture;
  function MobileCanvasTexture(canvas,mapping,wrapS,wrapT,magFilter,minFilter,format,type,anisotropy){
    let src=canvas;
    try{
      if(src&&src.tagName==="CANVAS"&&src.width>0&&src.height>0){
        const maxD=Math.max(src.width,src.height);
        const cap=src.__keep2d?1024:512;
        if(maxD>cap){
          const k=cap/maxD,w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k));
          const sm=document.createElement("canvas");sm.width=w;sm.height=h;
          const ctx=sm.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.drawImage(src,0,0,w,h);
          src=sm;
        }
      }
    }catch(_){}
    return new OrigCT(src,mapping,wrapS,wrapT,magFilter,minFilter,format,type,anisotropy);
  }
  MobileCanvasTexture.prototype=OrigCT.prototype;
  Object.setPrototypeOf(MobileCanvasTexture,OrigCT);
  T.CanvasTexture=MobileCanvasTexture;
}
/* 휴대폰: GPU에 올리는 그림(캔버스, 사진) 긴 변을 1024px로 묶는다. three.js가 올릴 때 capabilities.maxTextureSize를 보고 줄인다.
   CanvasTexture가 아닌 Texture(canvas)나 이미지로 만든 2048px 그림(정문 광장 문양 등)도 잡힌다. ?mobtex=full 이면 끔 */
function capRendererTextures(){const T=window.THREE;if(!T||!MOBILE||T.__capTex||QS.get("mobtex")==="full")return;T.__capTex=true;
  const cap=R=>{try{if(R.capabilities&&R.capabilities.maxTextureSize>1024)R.capabilities.maxTextureSize=1024;}catch(_){}};
  try{const Orig=T.WebGLRenderer;T.WebGLRenderer=class extends Orig{constructor(o){super(o);cap(this);}};}catch(_){}
  (function late(n){const R=window.__g&&__g.renderer;if(R)cap(R);else if(n<600)setTimeout(()=>late(n+1),100);})(0);}
(function waitThree(n){if(window.THREE){guardMobileTextures();capRendererTextures();}else if(n<3000)setTimeout(()=>waitThree(n+1),10);})(0);

/* ───────── 휴대폰 WebGL 컨텍스트 유실 방어 및 비상 자동 저장 (진행 리셋 방지) ─────────
   1) 휴대폰 OS가 일시적으로 GPU 메모리를 회수할 때 webglcontextlost 이벤트에서 preventDefault()를 호출해
      브라우저가 탭 전체를 강제 새로고침하지 않고 컨텍스트를 복구하도록 한다.
   2) 컨텍스트 유실, 백그라운드 전환(visibilitychange), 페이지 이탈(pagehide), 그리고 휴대폰에서는 10초마다
      즉시 RPGSave.save()를 호출해 혹시라도 브라우저가 탭을 다시 읽더라도 방금 전 위치와 진행도가 그대로 이어지게 한다. */
function emergencySave(){
  try{if(window.RPGSave&&typeof RPGSave.save==="function")RPGSave.save("auto",true);}catch(_){}
}
function guardWebGLContext(){
  const cv=document.getElementById("c");
  if(!cv||cv.__ctxGuarded)return false;
  cv.__ctxGuarded=true;
  // The guard may predate Three. Register on loss so its renderer has reset
  // its program cache before the tier change disposes any materials.
  function recoverTier(){
    try{window.GFX&&GFX.stepDown&&GFX.stepDown("ctx-restore");}catch(_){}
  }
  cv.addEventListener("webglcontextlost",function(e){
    e.preventDefault();
    window.__gwCtxLost=true;
    cv.addEventListener("webglcontextrestored",recoverTier,{once:true});
    emergencySave();
    try{window.GFX&&GFX.releaseTargets&&GFX.releaseTargets();}catch(_){}
    try{window.__g&&__g.toast&&__g.toast("그래픽 메모리를 정리하고 복구 중이에요…");}catch(_){}
    console.warn("[perf] WebGL context lost — paused render, freed targets & saved progress");
  },false);
  // If a browser discarded the local cache itself, offer a retry without
  // leaving the current session. Only the player may choose to reload.
  let notice;
  cv.addEventListener("gwrestoreblocked",e=>{
    if(!window.__gwCtxLost||typeof e.detail!=="function")return;
    const L=window.I18N?.L||((ko,en)=>document.documentElement.lang==="en"?en:ko);
    notice?.remove();
    const d=notice=document.createElement("dialog"),msg=document.createElement("p");
    d.id="gw-restore";d.setAttribute("aria-labelledby","gw-why");
    d.style.cssText="position:fixed;inset:0;margin:auto;max-width:min(86vw,25rem);max-height:88dvh;overflow:auto;background:#142536;color:white;padding:20px;border:1px solid #668097;border-radius:16px;line-height:1.5;z-index:2147483647";
    msg.id="gw-why";msg.style.margin="0 0 12px";
    msg.textContent=L("화면을 복구하지 못했어요. 이 페이지에서 다시 시도할 수 있어요.","The scene couldn't be restored. You can retry on this page.");
    d.append(msg);
    function action(text,fn,primary){
      const btn=document.createElement("button");btn.type="button";btn.textContent=text;
      btn.style.cssText="display:block;width:100%;min-height:44px;margin-top:8px;border:0;border-radius:9px;font:inherit;color:white;background:"+(primary?"#216da1":"#354b5f");
      btn.onclick=fn;d.append(btn);return btn;
    }
    const retry=action(L("다시 복구하기","Try again"),()=>{
      retry.disabled=true;retry.textContent=L("복구 중…","Restoring…");e.detail();
    },true);
    action(L("페이지 새로고침","Reload page"),()=>{
      try{sessionStorage.setItem("gwanak.title.cont","1");}catch(_){}
      location.reload();
    });
    d.addEventListener("cancel",e=>e.preventDefault());
    document.body.append(d);
    if(d.showModal)d.showModal();else d.open=true;
  });
  cv.addEventListener("webglcontextrestored",function(){
    notice?.remove();notice=null;
    window.__gwCtxLost=false;
    try{window.__g&&__g.toast&&__g.toast("화면을 복구했어요 (안정화 모드)");}catch(_){}
    console.info("[perf] WebGL context restored");
  },false);
  return true;
}
if(!guardWebGLContext()){
  addEventListener("DOMContentLoaded",guardWebGLContext,{once:true});
  setTimeout(guardWebGLContext,1000);
}
addEventListener("pagehide",emergencySave);
addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")emergencySave();});
if(MOBILE)setInterval(()=>{if(window.requestIdleCallback)requestIdleCallback(emergencySave,{timeout:2000});else emergencySave();},10000);

/* ───────── TexCache ───────── */
const tex=new Map();let hits=0;
const TC=window.TexCache={get(key,make){let t=tex.get(key);if(t){hits++;return t;}t=make();if(t)tex.set(key,t);return t;},
  has(k){return tex.has(k);},stats(){return {n:tex.size,hits};}};

/* ───────── DistVis ───────── */
// scale: 휴대폰 낮은 품질에서 render.js가 0.7~0.9로 줄인다(먼 물체를 더 일찍 숨김). 500m 안은 줄이지 않는다(CLAUDE.md 휴대폰 시야 450m)
const DV=[];let dvT=0,DVS=1;
function dvTick(){if(document.hidden)return;const g=window.__g,cam=g&&g.camera;if(!cam)return;const cx=cam.position.x,cz=cam.position.z;
  for(let i=DV.length-1;i>=0;i--){const e=DV[i];const o=e.obj;if(!o||e.dead){DV.splice(i,1);continue;}const dx=e.x-cx,dz=e.z-cz,d2=dx*dx+dz*dz;
    const far=DVS<1&&e.far>500?Math.max(500,e.far*DVS):e.far;const vis=d2<=far*far;if(vis!==e.vis){e.vis=vis;o.visible=vis&&e.base;}if(e.onNear){const n=d2<=e.near*e.near;if(n!==e.isNear){e.isNear=n;try{e.onNear(n);}catch(err){}}}}}
window.DistVis={add(obj,o){const e={obj,x:o.x,z:o.z,far:o.far||1500,near:o.near||340,onNear:o.onNear,vis:null,isNear:null,base:obj.visible!==false};DV.push(e);
    if(!dvT)dvT=setInterval(dvTick,300);return {remove(){e.dead=true;if(e.obj)e.obj.visible=e.base;},setBase(v){e.base=v;if(e.vis!=null)obj.visible=e.vis&&v;}};},
  get count(){return DV.length;},get scale(){return DVS;},set scale(v){v=+v;DVS=v>0&&v<=1?v:1;}};
})();

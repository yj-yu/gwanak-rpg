/* 기기에서 직접 재는 화면 (perf-hud.js) ?perf=1 로 열었을 때만 perf.js 가 읽는다
   왼쪽 위 작은 판: 지금 FPS, 느린 1% 프레임, 프레임 시간 그래프, 그리기 호출과 삼각형, 품질 단계, 멈칫한 횟수(50ms 넘은 프레임).
   [30초 재기]를 누르고 돌아다니면 결과를 글로 정리해 주고 [복사]로 옮길 수 있다. 게임에는 아무 영향이 없고 닫으면 멈춘다. window.PerfHud */
(function(){
"use strict";
if(window.PerfHud)return;
const L=(k,e)=>window.I18N?.L?I18N.L(k,e):k,N=300,T=new Float32Array(N);let at=0,n=0,last=0,open=true,run=null,stall=0,info=null,calls=0,tris=0,js=0,lastText=0;
const box=document.createElement("div");box.id="perf-hud";
box.style.cssText="position:fixed;left:6px;top:6px;z-index:2147483000;background:rgba(12,16,22,.82);color:#e8f1ee;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:7px 9px;border-radius:8px;width:232px;pointer-events:auto;user-select:none";
box.innerHTML='<div data-t style="white-space:pre-line"></div><canvas width="428" height="80" style="width:214px;height:40px;display:block;margin:5px 0;background:rgba(255,255,255,.06);border-radius:4px"></canvas><div style="display:flex;gap:5px"><button data-b="run"></button><button data-b="copy" hidden></button><button data-b="close"></button></div>';
const text=box.querySelector("[data-t]"),cv=box.querySelector("canvas"),c=cv.getContext("2d"),B=k=>box.querySelector(`[data-b=${k}]`);
for(const b of box.querySelectorAll("button"))b.style.cssText="font:600 12px sans-serif;padding:6px 8px;border:0;border-radius:6px;background:#2f6f5b;color:#fff;cursor:pointer;min-height:32px";
B("run").textContent=L("30초 재기","Measure 30 s");B("copy").textContent=L("복사","Copy");B("close").textContent=L("닫기","Close");B("close").style.background="#4a525c";
const pace=()=>{const p=window.Pace;return p?.on?`\n${L("화면","display")} ${Math.round(1000/p.vs)}Hz  ${L("박자","pace")} ${Math.round(1000/p.interval)}`:"";};
const gpu=()=>{try{const g=window.__g.renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);}catch(e){return "?";}};
const pick=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:0;
function stats(list){const s=Array.from(list).sort((a,b)=>a-b),sum=s.reduce((a,b)=>a+b,0);return {fps:s.length?1000/(sum/s.length):0,p50:pick(s,.5),p99:pick(s,.99),worst:s[s.length-1]||0};}
const channel=new MessageChannel();let began=0;channel.port1.onmessage=()=>{js+=(performance.now()-began-js)*.1;};
function frame(now){
  if(!open)return;requestAnimationFrame(frame);began=performance.now();channel.port2.postMessage(0);
  const R=window.__g?.renderer;if(R){if(!info){info=R.info;info.autoReset=false;}calls=info.render.calls;tris=info.render.triangles;info.reset();}
  const d=now-last;last=now;if(d>0&&d<5000&&!document.hidden){T[at]=d;at=(at+1)%N;n=Math.min(N,n+1);if(d>50)stall++;if(run){run.t.push(d);run.c.push(calls);run.r.push(tris);if(now-run.t0>30000)finish();}}
  if(now-lastText<250)return;lastText=now;
  const a=stats(T.subarray(0,n)),g=window.Render,st=g?.tier||"?";
  text.textContent=`${a.fps.toFixed(0)} FPS   ${L("느린 1%","slowest 1%")} ${(1000/Math.max(1,a.p99)).toFixed(0)}\n${L("프레임","frame")} ${a.p50.toFixed(1)}ms  ${L("계산","work")} ${js.toFixed(1)}ms\n${L("그리기","draws")} ${calls}  ${L("삼각형","triangles")} ${(tris/1e6).toFixed(2)}M\n${L("품질","quality")} ${st}  ${L("멈칫","stalls")} ${stall}${pace()}`+(run?`\n${L("재는 중, 돌아다녀 보세요","Measuring, walk around")} ${Math.max(0,30-(now-run.t0)/1000).toFixed(0)}`:"");
  c.clearRect(0,0,428,80);for(const [ms,col] of [[16.7,"#3ddc97"],[33.3,"#ffd166"],[50,"#ff6b6b"]]){c.fillStyle=col+"55";c.fillRect(0,80-ms*1.4,428,1);}
  for(let i=0;i<n;i++){const v=T[(at-n+i+N)%N];c.fillStyle=v>50?"#ff6b6b":v>34?"#ffd166":"#3ddc97";c.fillRect(i*428/N,80-Math.min(80,v*1.4),1.4,Math.min(80,v*1.4));}
}
let result="";
function finish(){
  const r=run;run=null;const a=stats(r.t),m=l=>pick([...l].sort((x,y)=>x-y),.5),long=r.t.filter(v=>v>50).length;
  result=[`gwanak-rpg perf ${new Date().toISOString().slice(0,16)}`,`GPU ${gpu()}`,`${screen.width}x${screen.height} @${devicePixelRatio} cores ${navigator.hardwareConcurrency||"?"} mem ${navigator.deviceMemory||"?"}`,`tier ${window.Render?.tier} ${JSON.stringify(window.GFX?.stats?.()||{}).slice(0,160)}`,`fps ${a.fps.toFixed(1)} p50 ${a.p50.toFixed(1)}ms p99 ${a.p99.toFixed(1)}ms worst ${a.worst.toFixed(0)}ms over50 ${long}/${r.t.length}`,`pace ${JSON.stringify({div:window.Pace?.div,vs:window.Pace?.vs,late:window.Pace?.late,log:window.Pace?.log?.slice(-8)})}`,`calls ${m(r.c)} tris ${(m(r.r)/1e6).toFixed(2)}M`,`batch ${JSON.stringify(window.StaticBatch?.stats?.()||{})}`,`kit ${JSON.stringify(window.Kit?.stats?.()||{}).slice(0,900)}`,navigator.userAgent].join("\n");
  B("copy").hidden=false;API.result=result;console.log(result);
}
B("run").onclick=()=>{run={t0:performance.now(),t:[],c:[],r:[]};stall=0;B("copy").hidden=true;};
B("copy").onclick=async()=>{try{await navigator.clipboard.writeText(result);}catch(e){const a=document.createElement("textarea");a.value=result;document.body.appendChild(a);a.select();document.execCommand("copy");a.remove();}B("copy").textContent=L("복사했어요","Copied");setTimeout(()=>B("copy").textContent=L("복사","Copy"),1500);};
B("close").onclick=()=>{open=false;box.remove();if(info)info.autoReset=true;};
for(const e of ["pointerdown","touchstart","click","mousedown"])box.addEventListener(e,ev=>ev.stopPropagation());
const API=window.PerfHud={result:"",start:()=>B("run").click(),close:()=>B("close").click()};
(function put(){if(!document.body)return void setTimeout(put,100);document.body.appendChild(box);requestAnimationFrame(frame);})();
})();

/* 튕김 기록 창 (black-box-ui.js) window.BlackBoxUI: show() 창, banner() 튕긴 뒤 알림, strip() 화면 구석 숫자판. black-box.js 가 쓸 때만 받는다 */
(function(){
"use strict";
if(window.BlackBoxUI)return;
const B=window.BlackBox,L=(k,e)=>window.I18N?.L?I18N.L(k,e):k,E=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const KIND={
  mem:()=>[L("메모리 부족으로 보임","Probably out of memory"),L("게임 중에 브라우저가 탭을 강제로 닫았어요. 오류나 새로고침 흔적이 없어서 메모리 부족일 가능성이 가장 커요.","The browser killed the tab during play. There was no error or refresh, so low memory is the most likely cause.")],
  gpu:()=>[L("그래픽이 끊김","Graphics connection lost"),L("기기가 그래픽 메모리를 거둬 간 뒤 화면을 되살리지 못하고 꺼졌어요.","The device took back graphics memory and the tab closed before the picture came back.")],
  load:()=>[L("불러오다가 꺼짐","Closed while loading"),L("캠퍼스를 불러오는 동안 브라우저가 탭을 닫았어요. 불러올 때 메모리를 가장 많이 써요.","The browser closed the tab while the campus was loading, when memory use is highest.")],
  freeze:()=>[L("멈춘 뒤 꺼짐","Closed after freezing"),L("게임이 몇 초 넘게 멈춘 뒤 꺼졌어요.","The game froze for several seconds and then closed.")],
  bg:()=>[L("다른 앱을 보는 사이 정리됨","Closed in the background"),L("화면을 떠나 있는 동안 기기가 탭을 정리했어요. 흔한 일이고 저장된 곳에서 이어져요.","The device closed the tab while you were away. This is common, and you continue from your save.")],
  code:()=>[L("게임이 스스로 새로 읽음","The game reloaded itself"),L("모드 바꾸기처럼 게임 코드가 페이지를 새로 읽었어요.","Game code reloaded the page, for example to switch modes.")],
  user:()=>[L("직접 닫거나 새로고침","Closed or refreshed by you"),L("창을 닫거나 새로고침했어요.","The page was closed or refreshed.")]};
const EV={"gl-lost":()=>L("그래픽 끊김","Graphics lost"),"gl-back":()=>L("그래픽 되살아남","Graphics restored"),error:()=>L("오류","Error"),freeze:()=>L("멈춤","Freeze"),hide:()=>L("화면 떠남","Left the screen"),show:()=>L("화면 돌아옴","Came back"),stage:()=>L("단계","Stage")};
const STAGE={boot:()=>L("시작 준비","Starting"),load:()=>L("불러오는 중","Loading"),title:()=>L("시작 화면","Title screen"),play:()=>L("게임 중","Playing")};
const st=k=>(STAGE[k]||(()=>k))(),time=s=>s<60?L(`${s}초`,`${s} s`):L(`${Math.floor(s/60)}분 ${s%60}초`,`${Math.floor(s/60)} min ${s%60} s`);
const css=document.createElement("style");css.textContent=`
#bbx,#bbx-note,#bbx-strip{font:14px/1.5 "IBM Plex Sans KR",sans-serif;color:#f3ecd9;box-sizing:border-box}
#bbx{position:fixed;inset:0;z-index:2147483000;background:rgba(8,12,18,.6);display:flex;align-items:center;justify-content:center;padding:12px}
#bbx .w{background:#1b2733;border:1px solid #3a4b5c;border-radius:12px;max-width:560px;width:100%;max-height:min(88vh,720px);overflow:auto;padding:16px 18px;-webkit-overflow-scrolling:touch}
#bbx h2{font-size:18px;margin:0}#bbx h3{font-size:14px;margin:16px 0 6px;color:#f0b33a}#bbx .top{display:flex;align-items:center;gap:8px}#bbx .top h2{flex:1}
#bbx button,#bbx-note button{font:600 14px sans-serif;min-height:40px;padding:8px 14px;border:0;border-radius:8px;background:#2f6f5b;color:#fff;cursor:pointer}#bbx button.q,#bbx-note button.q{background:#3a4b5c}
#bbx .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px}#bbx .g div{background:#223140;border-radius:8px;padding:7px 9px}#bbx .g small,#bbx .dim{color:#a7b3bd;font-size:12px}#bbx .g b{display:block;font-size:16px;font-variant-numeric:tabular-nums}
#bbx details{background:#223140;border-radius:8px;padding:8px 10px;margin:6px 0}#bbx summary{cursor:pointer;min-height:28px}#bbx .bad{color:#ff9c8c}#bbx ul{margin:6px 0 0;padding-left:18px;font-size:13px;overflow-wrap:anywhere}#bbx .b{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
#bbx svg{display:block;width:100%;height:44px;margin-top:6px}
#bbx-note{position:fixed;left:50%;transform:translateX(-50%);bottom:max(16px,env(safe-area-inset-bottom));z-index:2147482000;width:min(440px,calc(100vw - 24px));background:#1b2733;border:1px solid #f0b33a;border-radius:12px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.4)}#bbx-note .b{display:flex;gap:8px;margin-top:10px}
#bbx-strip{position:fixed;left:max(6px,env(safe-area-inset-left));top:max(6px,env(safe-area-inset-top));z-index:2147481000;background:rgba(12,16,22,.78);border-radius:6px;padding:3px 8px;font:12px/1.4 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre}`;document.head.appendChild(css);
const hush=el=>{for(const e of ["pointerdown","touchstart","mousedown","click","wheel","keydown"])el.addEventListener(e,v=>v.stopPropagation(),{passive:true});};
let box=null,timer=0,strip=null,stT=0;
const line=a=>{if(!a||a.length<2)return "";const hi=Math.max(...a)*1.1||1,P=a.map((v,i)=>`${(i/(a.length-1)*300).toFixed(1)},${(42-v/hi*40).toFixed(1)}`).join(" ");return `<svg viewBox="0 0 300 44" preserveAspectRatio="none" role="img" aria-label="${E(L("메모리 흐름","Memory over time"))}"><polyline points="${P}" fill="none" stroke="#5ec2b0" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span class="dim">${E(L("메모리 흐름, 가장 높을 때","Memory over time, highest")+" "+Math.round(Math.max(...a))+"MB")}</span>`;};
const cell=(n,v)=>`<div><small>${E(n)}</small><b>${E(v)}</b></div>`;
function nowHTML(){const m=B.live(),me=B.me;return `<div class="g">${cell(L("어림한 메모리 합","Estimated memory"),m.sum+"MB")}${cell("FPS",me.fps||"-")}${cell(L("그림","Textures"),m.tex+"MB")}${cell(L("모양","Geometry"),m.buf+"MB")}${cell(L("화면 버퍼","Screen buffers"),m.rb+"MB")}${cell(L("그림판","Canvases"),m.can+"MB")}${cell(L("코드 메모리","Script memory"),m.heap==null?L("이 브라우저는 안 알려 줌","Not reported here"):m.heap+"MB")}${cell(L("품질","Quality"),me.tier||"-")}</div>${line(me.trend)}`;}
const evs=h=>h.ev.length?`<ul>${h.ev.map(e=>`<li${/lost|error|freeze/.test(e[1])?' class="bad"':""}>${E(time(e[0]))} ${E((EV[e[1]]||(()=>e[1]))())} ${E(e[1]==="stage"?st(e[2]):e[2])}${e[3]?" x"+e[3]:""}</li>`).join("")}</ul>`:"";
const past=(h,open)=>{const [a,b]=(KIND[h.kind]||KIND.user)(),m=h.mem;return `<details${open?" open":""}><summary><b${B.BAD.includes(h.kind)?' class="bad"':""}>${E(a)}</b> <span class="dim">${E(new Date(h.beat).toLocaleString())}, ${E(time(h.dur))}</span></summary><div>${E(b)}</div><div class="dim">${E(st(h.stage))}${m?`, ${E(L("꺼지기 직전 메모리","Memory just before")+" "+m.sum+"MB, "+L("가장 높을 때","highest")+" "+h.peak+"MB")}`:""}${h.bye?.code?", "+E(h.bye.code):""}</div>${line(h.trend)}${evs(h)}</details>`;};
async function copy(b){const t=B.report();let ok=true;try{await navigator.clipboard.writeText(t);}catch(e){const a=document.createElement("textarea");a.value=t;box.appendChild(a);a.select();ok=document.execCommand("copy");a.remove();}b.textContent=ok?L("복사했어요","Copied"):L("복사하지 못했어요","Could not copy");}
function close(){clearInterval(timer);box?.remove();box=null;}
function show(){
  note?.remove();note=null;if(box)return;box=document.createElement("div");box.id="bbx";box.setAttribute("role","dialog");box.setAttribute("aria-label",L("튕김 기록","Crash log"));const H=[...B.hist].reverse();
  box.innerHTML=`<div class="w"><div class="top"><h2>${E(L("튕김 기록","Crash log"))}</h2><button type="button" class="q" data-b="x">${E(L("닫기","Close"))}</button></div>
    <h3>${E(L("지난번에 꺼진 까닭","Why it closed before"))}</h3>${H.length?H.map((h,i)=>past(h,i===0)).join(""):`<div class="dim">${E(L("아직 기록이 없어요. 다음에 꺼지면 여기에 까닭이 남아요.","Nothing yet. The next time it closes, the reason will appear here."))}</div>`}
    <h3>${E(L("지금 상태","Right now"))}</h3><div data-now>${nowHTML()}</div>${evs(B.me)}
    <div class="b"><button type="button" data-b="copy">${E(L("기록 복사","Copy log"))}</button><button type="button" class="q" data-b="strip"></button><button type="button" class="q" data-b="safe"></button></div>
    <p class="dim">${E(L("기록은 이 기기에만 남아요. 튕기면 '기록 복사'를 눌러 보내 주세요.","The log stays on this device. After a crash, press Copy log and send it to us."))}</p></div>`;
  hush(box);const Q=k=>box.querySelector(`[data-b=${k}]`),lab=()=>{Q("strip").textContent=strip?L("숫자판 끄기","Hide live numbers"):L("화면에 숫자판 띄우기","Show live numbers");Q("safe").textContent=safeOn?L("가벼운 모드 끄기","Turn off light mode"):L("가벼운 모드 켜기","Turn on light mode");};let safeOn=B.pref==="on"||B.pref!=="off"&&B.safe>0;
  Q("x").onclick=close;box.addEventListener("click",e=>{if(e.target===box)close();});Q("copy").onclick=e=>copy(e.currentTarget);Q("strip").onclick=()=>{strip?stripOff():stripOn();lab();};
  Q("safe").onclick=()=>{safeOn=!safeOn;B.pref=safeOn?"on":"off";B.setSafe(B.pref);window.GFX?.lighten?.(safeOn?1:0);lab();};lab();
  document.body.appendChild(box);timer=setInterval(()=>{const d=box?.querySelector("[data-now]");if(d)d.innerHTML=nowHTML();},1000);}
let note=null;
function banner(){
  const [a]=(KIND[B.prev.kind]||KIND.mem)();note=document.createElement("div");note.id="bbx-note";note.setAttribute("role","status");
  note.innerHTML=`<b>${E(L("방금 게임이 꺼졌다가 돌아왔어요","The game closed and came back"))}</b><div>${E(L("까닭","Reason"))}: ${E(a)}${B.safe?`. ${E(L("이번에는 가볍게 열었어요.","This time it opened in light mode."))}`:""}</div><div class="b"><button type="button" data-b="more">${E(L("자세히","Details"))}</button><button type="button" class="q" data-b="x">${E(L("닫기","Close"))}</button></div>`;
  hush(note);note.querySelector("[data-b=more]").onclick=show;note.querySelector("[data-b=x]").onclick=()=>{note?.remove();note=null;};document.body.appendChild(note);}
function stripOn(){if(strip)return;strip=document.createElement("div");strip.id="bbx-strip";document.body.appendChild(strip);B.setStrip(1);const f=()=>{const m=B.live();strip.textContent=`${B.me.fps||"-"} FPS  ${m.sum}MB${B.me.lost?"  "+L("그래픽 끊김","Graphics lost"):""}${B.me.err?"  "+L(`오류 ${B.me.err}`,`errors ${B.me.err}`):""}`;};f();stT=setInterval(f,1000);}
function stripOff(){clearInterval(stT);strip?.remove();strip=null;B.setStrip(0);}
window.BlackBoxUI={show,close,banner,strip:stripOn};
})();

/* 치트 (cheat.js): 혼자 하기 전용 '뭐든지 공짜' 스위치. window.Cheat
   - 켜는 곳: 설정(⚙️) 창의 「치트 (싱글 플레이 전용)」 칸. 켜져 있으면 화면 왼쪽 아래에 작은 '치트 ON' 배지.
   - 함께하기(GwanakMode 멀티)이거나 서버에 붙어 있으면 켤 수 없고, 켠 채로 붙으면 저절로 꺼진다.
     혼자 하기 진행은 서버로 올라가지 않으므로(mode.js가 모드별로 진행을 나눠 둔다) 치트 중 얻은 것이 서버 보상, 랭킹에 섞이지 않는다.
   - 공짜 처리: balance.js의 돈(P.pay) 가로채기가 치트 중에는 돈이 줄어드는 쓰기를 무시하고,
     '돈이 모자라요' 비교는 각 모듈에서 Cheat.need(가격)으로(치트 중 -Infinity), 실제로 낼 값은 Cheat.cost(가격)(치트 중 0).
   - 상태는 localStorage "gwanak.cheat.v1"(gwanak 접두라 mode.js가 혼자 하기 칸에 따로 보관).
   - mode.js 바로 뒤에 읽어서 다른 모듈이 언제든 window.Cheat를 쓸 수 있게 한다. */
(function(){
"use strict";
const LS="gwanak.cheat.v1";
let want=false,used=false;
try{const o=JSON.parse(localStorage.getItem(LS)||"{}")||{};want=!!o.on;used=!!o.used;}catch(_){}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify({on:want,used}));}catch(_){}};
const netSt=()=>{try{return window.__net&&__net.status?__net.status():"off";}catch(_){return "off";}};
/* 혼자 하기이고 서버에 붙어 있지 않을 때만 */
function blocked(){const M=window.GwanakMode;if(M&&M.isMulti())return true;const s=netSt();return !!s&&s!=="off"&&s!=="kicked";}
function allowed(){const M=window.GwanakMode;if(M&&!M.isSingle())return false;return !blocked();}
const C={
  get free(){return want&&allowed();},
  get on(){return want;},
  get used(){return used;},
  allowed,
  need(n){return C.free?-Infinity:n;},
  cost(n){return C.free?0:n;},
  set(v){v=!!v;if(v&&!allowed()){toast("치트는 혼자 하기에서만 켤 수 있어요");v=false;}
    if(v===want){sync();return want;}want=v;if(v)used=true;save();sync();toast(v?"🎟️ 치트 ON: 뭐든지 공짜로 살 수 있어요":"치트 OFF");return want;},
  toggle(){return C.set(!want);}
};
window.Cheat=C;
function toast(t){try{window.__g&&__g.toast?__g.toast(t):0;}catch(_){}}

/* 배지 */
let badge=null;
function sync(){
  if(want&&blocked()){want=false;save();toast("함께하기 중이라 치트를 껐어요");}
  if(document.body){if(!badge){badge=document.createElement("div");badge.id="cheat-badge";badge.textContent="치트 ON";badge.title="치트 (싱글 플레이 전용) 켜짐: 뭐든지 공짜";
      badge.style.cssText="position:fixed;left:8px;bottom:8px;z-index:60;padding:2px 7px;border-radius:7px;background:#c0392bcc;color:#fff;font:600 11px/1.5 system-ui,sans-serif;pointer-events:none;letter-spacing:.02em";document.body.appendChild(badge);}
    badge.hidden=!C.free;}
  const cb=document.getElementById("cheat-free");if(cb){cb.checked=want;cb.disabled=!allowed()&&!want;}
  const nt=document.getElementById("cheat-note");if(nt)nt.textContent=allowed()?"켜면 탈것, 상점, 식당, 기숙사 가구, 유지비, 벌금까지 돈이 줄지 않아요. 혼자 하기 진행에만 적용돼요.":"함께하기, 서버 접속 중에는 켤 수 없어요.";
}

/* 설정 창에 칸 넣기 (ui.js의 #ui-set, ui-polish.js는 건드리지 않는다) */
function inject(){const set=document.getElementById("ui-set");if(!set||document.getElementById("cheat-sec"))return;const body=set.querySelector(".ui-body");if(!body)return;
  const sec=document.createElement("section");sec.id="cheat-sec";sec.dataset.pref="play";
  sec.innerHTML='<h3>치트 (싱글 플레이 전용)</h3><label class="ui-chk"><input type="checkbox" id="cheat-free"> 뭐든지 공짜로 사기</label><p class="note" id="cheat-note"></p>';
  const cred=document.getElementById("ui-cred");const before=cred&&cred.closest("section");if(before&&before.parentNode===body)body.insertBefore(sec,before);else body.appendChild(sec);
  document.getElementById("cheat-free").addEventListener("change",e=>{C.set(e.target.checked);});}
addEventListener("gwanak:settings",()=>{inject();sync();});
let netHooked=false;
function tick(){if(!netHooked&&window.__net&&__net.on){netHooked=true;try{__net.on("status",()=>sync());}catch(_){}}
  if(want&&blocked())sync();else if(badge&&badge.hidden===C.free)sync();else if(!badge&&document.body)sync();}
setInterval(tick,1500);
if(window.GwanakMode&&GwanakMode.ready)GwanakMode.ready.then(()=>sync());
addEventListener("DOMContentLoaded",tick);
if(document.getElementById("ui-set")){inject();sync();}
})();

/* 홈 화면 앱(PWA)과 네이티브 앱 껍데기 연결 (pwa.js). 게임 본체는 건드리지 않는다.
   - 브라우저: 서비스 워커(sw.js) 등록. 휴대폰에서 설치할 수 있을 때만 「홈 화면에 추가」 알약을 잠깐 띄운다
     (안드로이드 Chrome: beforeinstallprompt, 아이폰 Safari: 공유 → 홈 화면에 추가 안내). 닫으면 7일 동안, 세 번 넘게는 안 띄움.
   - 네이티브 앱(Capacitor, app/ 폴더): 서비스 워커는 안 쓰고, 상태 바(겹쳐 그리기), 스플래시 닫기, 안드로이드 뒤로 가기를 맡는다.
     뒤로 가기: 열린 창이 있으면 Esc와 같게 닫고, 없으면 2초 안에 한 번 더 눌렀을 때 앱을 내린다.
   - 주소창: ?sw=0 서비스 워커 끄기(등록된 것도 지움), ?sw=1 자동 테스트(navigator.webdriver)에서도 켜기, ?pwa=hint 알약 바로 보기.
   외부 API: window.PWA = {native(), standalone(), canInstall(), install(), hint()} */
(()=>{
"use strict";
if(window.PWA)return;
const QS=new URLSearchParams(location.search);
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const Cap=window.Capacitor;
const native=()=>!!(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform());
const standalone=()=>{try{return matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches||navigator.standalone===true;}catch(_){return false;}};
const ua=navigator.userAgent||"";
const ios=/iP(hone|ad|od)/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const phone=()=>{try{return matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<820;}catch(_){return false;}};
const KEY="gwanak.pwa.v1";
const st=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){return {};}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(_){}};
let deferred=null,pill=null;

/* ───────── 서비스 워커 ───────── */
function sw(){
  if(native()||!("serviceWorker" in navigator)||!window.isSecureContext)return;
  if(QS.get("sw")==="0"){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});return;}
  if(navigator.webdriver&&QS.get("sw")!=="1")return;
  const go=()=>navigator.serviceWorker.register("sw.js",{scope:"./",updateViaCache:"none"}).then(r=>{
    // 오래 켜 둔 탭도 새 배포를 알아채게 한 시간에 한 번 확인
    setInterval(()=>{r.update().catch(()=>{});},36e5);
  }).catch(e=>console.warn("sw register",e));
  if(document.readyState==="complete")setTimeout(go,1500);else addEventListener("load",()=>setTimeout(go,1500),{once:true});
}

/* ───────── 홈 화면에 추가 ───────── */
const canInstall=()=>!native()&&!standalone()&&(!!deferred||(ios&&phone()));
function css(){if(document.getElementById("pwa-css"))return;const s=document.createElement("style");s.id="pwa-css";s.textContent=`
#pwa-pill{position:fixed;left:12px;right:12px;margin:0 auto;width:fit-content;top:calc(104px + env(safe-area-inset-top,0px));z-index:90;display:flex;align-items:center;gap:8px;max-width:min(420px,calc(100vw - 24px));
  background:#1b2733f2;border:1px solid #f0b33a;color:#f3ecd9;border-radius:999px;padding:6px 6px 6px 12px;font:13px/1.35 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 6px 20px #0006}
#pwa-pill img{width:26px;height:26px;border-radius:6px;flex:none}
#pwa-pill span{flex:1 1 auto;min-width:0}#pwa-pill button{flex:none;white-space:nowrap}
#pwa-pill button{font:inherit;min-height:36px;border-radius:999px;border:0;padding:0 12px;cursor:pointer}
#pwa-pill .go{background:#f0b33a;color:#1b2733;font-weight:600}
#pwa-pill .x{background:#ffffff1a;color:#f3ecd9;min-width:36px;padding:0}
#pwa-ios{position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:91;background:#1b2733f7;border:1px solid #f0b33a;color:#f3ecd9;border-radius:14px;padding:12px 14px;
  font:14px/1.5 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 8px 24px #0008}
#pwa-ios b{color:#f0b33a}#pwa-ios button{float:right;font:inherit;min-height:36px;border-radius:8px;border:0;background:#f0b33a;color:#1b2733;padding:0 12px;margin-left:8px}`;document.head.appendChild(s);}
function hidePill(){if(pill){pill.remove();pill=null;}}
function hint(force){
  if(pill||(!force&&!canInstall()))return false;
  css();
  pill=document.createElement("div");pill.id="pwa-pill";pill.setAttribute("role","dialog");
  pill.innerHTML=`<img src="app-icons/icon-96.png" alt=""><span>${L("홈 화면에 추가하면 앱처럼 전체 화면으로 열려요","Add to your home screen to play full screen like an app")}</span><button type="button" class="go">${L("추가","Add")}</button><button type="button" class="x" aria-label="${L("닫기","Close")}">✕</button>`;
  pill.querySelector(".go").onclick=()=>{hidePill();install();};
  pill.querySelector(".x").onclick=()=>{hidePill();st.no=Date.now();save();};
  document.body.appendChild(pill);
  st.shown=(st.shown||0)+1;save();
  setTimeout(hidePill,15000);
  return true;
}
async function install(){
  if(deferred){const e=deferred;deferred=null;try{e.prompt();const r=await e.userChoice;st.done=r&&r.outcome==="accepted";save();return st.done;}catch(_){return false;}}
  if(ios){css();const old=document.getElementById("pwa-ios");if(old)old.remove();const d=document.createElement("div");d.id="pwa-ios";
    d.innerHTML=`<button type="button">${L("알겠어요","Got it")}</button><b>${L("공유 → 홈 화면에 추가","Share → Add to Home Screen")}</b><br>${L("Safari 아래쪽의 공유 버튼(네모에서 화살표가 나오는 모양)을 누르고 홈 화면에 추가를 고르세요.","Tap the Share button (a square with an arrow) at the bottom of Safari, then choose Add to Home Screen.")}`;
    d.querySelector("button").onclick=()=>d.remove();document.body.appendChild(d);return true;}
  return false;
}
function maybeHint(){
  if(!phone()||standalone()||native()||navigator.webdriver)return;
  if(st.done||(st.shown||0)>=3||(st.no&&Date.now()-st.no<7*864e5))return;
  // 창이 열려 있거나 막 들어온 참(정문 카드, 첫 안내)이면 미루고 조용할 때 한 번만
  let tries=0;const go=()=>{const b=document.body,c=document.getElementById("card"),r=window.__rpg;
    if(b.classList.contains("ph-sheet")||b.classList.contains("nt-intro")||(c&&!c.hidden)||!(r&&r.started)){if(++tries<20)setTimeout(go,15000);return;}hint();};
  setTimeout(go,60000);
}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;});
addEventListener("appinstalled",()=>{st.done=true;save();hidePill();deferred=null;});

/* ───────── 네이티브 앱(Capacitor) ───────── */
function nativeGlue(){
  const P=Cap.Plugins||{};
  document.documentElement.classList.add("native-app");
  try{P.StatusBar&&P.StatusBar.setStyle({style:"DARK"});if(Cap.getPlatform()==="android"&&P.StatusBar)P.StatusBar.setOverlaysWebView({overlay:true});}catch(_){}
  const hideSplash=()=>{try{P.SplashScreen&&P.SplashScreen.hide({fadeOutDuration:300});}catch(_){}};
  if(document.readyState==="complete")setTimeout(hideSplash,300);else addEventListener("load",()=>setTimeout(hideSplash,300),{once:true});
  let lastBack=0;
  try{P.App&&P.App.addListener("backButton",ev=>{
    const open=document.body&&(document.body.classList.contains("ph-sheet")||document.querySelector("[role=dialog]:not([hidden]),dialog[open]"));
    if(open){document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",code:"Escape",keyCode:27,bubbles:true}));return;}
    if(/field\.html/.test(location.pathname)&&ev&&ev.canGoBack){history.back();return;}
    const t=Date.now();
    if(t-lastBack<2000){try{P.App.minimizeApp();}catch(_){}return;}
    lastBack=t;
    try{window.Notify&&Notify.push({type:"system",priority:2,key:"app-back",silent:true,title:L("한 번 더 누르면 앱을 내려요","Press back again to leave")});}catch(_){}
  });}catch(_){}
}

window.PWA={native,standalone,canInstall,install,hint:()=>hint(true)};
if(native())nativeGlue();else{sw();if(document.readyState==="loading")addEventListener("DOMContentLoaded",maybeHint,{once:true});else maybeHint();if(QS.get("pwa")==="hint")addEventListener("load",()=>setTimeout(()=>hint(true),800),{once:true});}
})();

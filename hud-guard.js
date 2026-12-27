/* 휴대폰 HUD 겹침 막기 (hud-guard.js), 2026-12-19
   여러 모듈이 각자 자리를 잡다 보니 아이폰 세로 화면에서 서로 덮던 것을 실제 위치를 재서 비켜 놓는다.
   - 함께하기 이벤트 줄(#net-event), 긴급 배너(#nt-banner), 알림 줄(#nt-stack): HP 판을 덮지 않게 왼쪽 위 묶음(HP 판, 목표, 지금 줄) 아래로 차례로
   - 지금 줄(#fm-pill, #hx-now): 미니맵 밑으로 파고들지 않게 폭을 줄인다
   - 가운데 안내 줄(#hx-ctx, 정류장 도착 시간 등): 💬 단추와 겹치면 그 오른쪽에서 시작
   - 대화 창(#card): 아래 단추 줄이 15px로 찌그러져 안 보이던 것(정문 신분 고르기)을 바로잡는다
   화면 크기나 패널 표시가 달라질 때와 주기 점검 때만 배치를 잰다. 데스크톱과 가로 화면은 건드리지 않는다. ?guard=0 끄기 */
(function(){
"use strict";
if(/[?&]guard=0/.test(location.search))return;
const $=id=>document.getElementById(id);
const st=document.createElement("style");st.id="hg-css";st.textContent=`
html body.phone:not(.ph-land) #tour-flash{white-space:normal;overflow-wrap:anywhere;border-radius:12px;text-align:center}
html body.phone:not(.ph-land) #card>#cacts{flex:0 0 auto!important;max-height:40%!important}
html body.phone:not(.ph-land) #card:has(#roleGrid){max-height:calc(74vh / var(--zt,1))!important}
html body.phone:not(.ph-land) #card #roleGrid{margin-bottom:4px}`;
document.head.appendChild(st);
const vis=e=>{if(!e||e.hidden)return null;const cs=getComputedStyle(e);if(cs.display==="none"||cs.visibility==="hidden"||+cs.opacity===0)return null;const r=e.getBoundingClientRect();return r.width>0&&r.height>0?r:null;};
const zoomOf=e=>parseFloat(getComputedStyle(e).zoom)||1;
const hit=(a,b)=>a&&b&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
const set=(e,k,v)=>{if(e.style.getPropertyValue(k)!==v)e.style.setProperty(k,v,"important");};
const clr=(e,...ks)=>{for(const k of ks)if(e.style.getPropertyValue(k))e.style.removeProperty(k);};
const notices=["net-event","tour-flash","nt-banner","pwa-pill","nt-stack"];
let on=false;
function tick(){
  const b=document.body;if(!b)return;
  const phone=b.classList.contains("phone")&&!b.classList.contains("ph-land");
  const fm=$("fm-pill"),now=$("hx-now"),ctx=$("hx-ctx");
  if(!phone){if(on){on=false;for(const e of [...notices.map($),fm,now,ctx])if(e)clr(e,"top","bottom","left","right","max-width","min-width","width","transform");}return;}
  on=true;
  const W=innerWidth,mini=vis($("pn-mini"));const miniL=mini&&mini.top<W*0.6?mini.left:W;
  // 지금 줄이 미니맵 밑으로 파고들지 않게
  for(const e of [fm,now]){if(!e)continue;clr(e,"max-width");const r=vis(e);if(r&&mini&&hit(r,mini)){const z=zoomOf(e);set(e,"max-width",Math.max(120,(miniL-6-r.left)/z)+"px");}}
  // 왼쪽 위 묶음(HP 판, 목표, 지금 줄) 아래로 차례로 쌓는다: 함께하기 이벤트 줄, 긴급 배너, 알림 줄
  let bot=0;for(const id of ["ob-panel","hud","qn-tracker","fm-pill","hx-now"]){const r=vis($(id));if(r&&r.top<260&&r.left<miniL)bot=Math.max(bot,r.bottom);}
  if(bot){for(const id of notices){const e=$(id);if(!e)continue;const z=zoomOf(e);
      set(e,"top",((bot+6)/z)+"px");set(e,"bottom","auto");set(e,"left",(8/z)+"px");set(e,"transform","none");
      set(e,"right",((bot<(mini?mini.bottom:0)?W-miniL+6:8)/z)+"px");set(e,"width","auto");if(id!=="nt-stack"){set(e,"min-width","0");set(e,"max-width","none");}
      const r=vis(e);if(r)bot=r.bottom;}}
  // 가운데 안내 줄과 💬 단추
  if(ctx){const r=vis(ctx),ch=vis($("ph-chatbtn"));
    if(ctx.style.getPropertyValue("left")){if(!r||!ch||Math.abs(r.top-ch.top)>ch.height+8)clr(ctx,"left","right","transform","max-width");}
    else if(r&&ch&&hit(r,ch)){const z=zoomOf(ctx);set(ctx,"left",((ch.right+6)/z)+"px");set(ctx,"right",(10/z)+"px");set(ctx,"transform","none");set(ctx,"max-width","none");}}
}
// 상자를 재면 브라우저가 화면 배치를 다시 셈하므로, 크기가 바뀐 상자가 있을 때(ResizeObserver)와 3초에 한 번만 잰다
const IDS=[...notices,"fm-pill","hx-now","hx-ctx","pn-mini","ob-panel","hud","qn-tracker","ph-chatbtn"],seen=new Map();let dirty=true,ran=-1e9;
const RO=typeof ResizeObserver==="function"?new ResizeObserver(()=>{if(performance.now()-ran>120)dirty=true;}):null;
function due(){
  if(RO)for(const id of IDS){const e=$(id),o=seen.get(id);if(e===o||!e&&!o)continue;if(o)RO.unobserve(o);seen.set(id,e);if(e)RO.observe(e);dirty=true;}
  const n=performance.now();if(RO&&!dirty&&n-ran<3000)return;dirty=false;ran=n;tick();}
setInterval(due,600);addEventListener("resize",()=>{dirty=true;setTimeout(tick,50);});
window.HudGuard={tick};
})();

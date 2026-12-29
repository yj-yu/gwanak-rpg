/* polish.js — 매시간 다듬기 모음 (편의성, 화면 가림). window.Polish
   1) 이름표 크기: 머리 위 글씨판(건물 이름, 내 이름표, 다른 사람, 말풍선)이 가까이 가면 화면을 크게 가리던 것을
      화면 높이 비율 상한으로 묶는다. 렌더 직전(onBeforeRender)에만 계산 → 보이는 것만, 그리기 호출 증가 없음.
      - 건물 이름: 다른 건물 뒤에 있으면 가려지게(depthTest) — 행정관 앞에서 도서관, 관정관 이름이 벽 위에 겹치던 것.
      - 내 이름표: 화면 높이 3.2% 이하, 카메라가 아주 가까우면 흐리게.
   2) 휴대폰(≤760px): 접힌 목표 추적기는 목표 한 줄만(이동 수단 비교, 셔틀 안내는 펼치면), 스탬프 카드는 설명 없이 작게, 신호 칩 위로,
      접힌 상태판의 빠른 버튼은 두 줄 대신 옆으로 넘기는 한 줄.
   3) 휴대폰 게임 중(매시간 3회차): '🎯 오늘 보상' 칩이 상태판 오른쪽 위(체력 숫자, 눈 버튼)를 덮던 것 → 상태판 바로 아래 왼쪽으로,
      오른쪽 아래 'English' 버튼이 정류장 안내, 행동 버튼을 덮던 것 → 그 칩 아래 작은 'EN'/'한' 단추로. 0.5초마다 상태판 높이를 따라감.
   끄기: ?polish=0 */
(function(){"use strict";
if(/[?&]polish=0/.test(location.search))return;
const CAP={label:0.05,me:0.032,wMax:0.6,meW:0.42};
let G=null,T=null,V=null,WS=null;
function fit(s,cam,me){if(!cam||!cam.isPerspectiveCamera)return;const u=s.userData;
  // 다른 코드가 크기를 바꿨으면 그걸 새 기준으로
  if(!u.pl0)u.pl0=[s.scale.x,s.scale.y];
  else if(u.plA&&(Math.abs(s.scale.x-u.plA[0])>1e-6||Math.abs(s.scale.y-u.plA[1])>1e-6)){
    u.pl0[0]=s.scale.x;u.pl0[1]=s.scale.y;
  }
  const b=u.pl0;s.getWorldPosition(V).applyMatrix4(cam.matrixWorldInverse);const d=Math.max(0.5,-V.z);
  const vh=2*Math.tan(cam.fov*Math.PI/360)*d,vw=vh*cam.aspect;
  // getWorldPosition이 방금 부모 행렬까지 갱신했다. 세로축 길이만 읽는다.
  const ps=s.parent?.isObject3D?WS.setFromMatrixColumn(s.parent.matrixWorld,1).length():1;
  const h=b[1]*ps,w=b[0]*ps;let k=1;
  const hm=Math.min(me?CAP.me:CAP.label,(me?22:30)/innerHeight)*vh,wm=(me?CAP.meW:CAP.wMax)*vw;
  if(h>hm)k=hm/h;if(w*k>wm)k=wm/w;
  const x=b[0]*k,y=b[1]*k,a=u.plA??=[0,0];
  a[0]=x;a[1]=y;s.scale.set(x,y,1);
  if(!s.matrixAutoUpdate)s.updateMatrix();s.updateMatrixWorld();
  if(me){const m=s.material;if(u.plO==null)u.plO=m.opacity;const cd=G.camDist||20;m.opacity=u.plO*Math.min(1,Math.max(0.15,(cd-3)/6));}}
function attach(s,me){if(!s||!s.isSprite||s.userData.plOn)return s;s.userData.plOn=1;
  const prev=s.onBeforeRender;s.onBeforeRender=function(r,sc,cam,g,m,gr){try{fit(s,cam,me||(G&&s.parent===G.P.obj));}catch(e){}if(prev&&prev!==T.Object3D.prototype.onBeforeRender)prev.call(this,r,sc,cam,g,m,gr);};return s;}
function css(){const st=document.createElement("style");st.id="polish-css";st.textContent=`
@media (max-width:760px){
 #qn-tracker.fold .qx .qmodes,#qn-tracker.fold .qx .qbus{display:none}
 #tour-stamp{padding:6px 10px 6px 6px;gap:8px}
 #tour-stamp .ts-seal{width:54px;height:54px}
 #tour-stamp .ts-seal b{font-size:11px}#tour-stamp .ts-seal em{display:none}
 #tour-stamp .ts-txt>span{display:none}
 #tour-stamp .ts-txt b{font-size:15px}
 #tour-stamp{bottom:calc(200px + env(safe-area-inset-bottom,0px))}
 body:not(.ui-menu) #hud.ui-folded .ui-quick{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}
 body:not(.ui-menu) #hud.ui-folded .ui-quick::-webkit-scrollbar{display:none}
 body:not(.ui-menu) #hud.ui-folded .ui-quick button{flex:0 0 auto;white-space:nowrap}
}`;document.head.appendChild(st);}
function boot(){G=window.__g;T=window.THREE;if(!G||!T||!G.NAMED||!G.P||!G.P.obj)return setTimeout(boot,300);
  V=new T.Vector3();WS=new T.Vector3();
  // 건물 이름: 상한 + 다른 건물 뒤면 가림
  for(const b of G.NAMED){const s=b.labelS;if(!s)continue;attach(s,false);if(s.material){s.material.depthTest=true;}}
  for(const s of G.STOPS||[])if(s.label)attach(s.label,false);
  // 랜드마크가 먼저 완성되면 makeLabel을 감싸기 전에 만든 글씨판만 빠진다.
  for(const root of G.scene?.children||[])if(root.name==="landmarks"){
    for(const s of root.children)if(s.userData.informationLabel)attach(s,false);
  }
  // 모듈들이 만드는 글씨판(G.makeLabel)
  if(G.makeLabel&&!G.makeLabel.plWrap){const mk=G.makeLabel;const w=function(){return attach(mk.apply(this,arguments),false);};w.plWrap=1;G.makeLabel=w;}
  // 내 이름표(역할, 칭호가 바뀌면 새로 만들어짐) — 가끔 훑기
  const scanMe=()=>{try{for(const c of G.P.obj.children)if(c.isSprite)attach(c,true);}catch(e){}};scanMe();setInterval(scanMe,1000);
  css();
  setInterval(dock,500);
  window.Polish={CAP,attach,on:true};}
// 3) 휴대폰: 보상 칩, 언어 버튼을 상태판 아래 왼쪽에 쌓기
const MQ=matchMedia("(max-width:760px)");let docked=false;
function dock(){try{const hud=document.getElementById("hud"),chip=document.getElementById("bal-chip"),lt=document.getElementById("langToggle");
  const R=window.__rpg,on=MQ.matches&&R&&R.started&&hud&&hud.getClientRects().length>0;
  if(!on){
    if(!docked)return;
    docked=false;
    if(chip){const s=chip.style;s.top=s.left=s.right=s.bottom=s.maxWidth="";}
    if(lt){
      lt.style.left=lt.style.top="";lt.style.right="10px";lt.style.bottom="10px";lt.style.padding="7px 12px";
      if(!lt.disabled&&lt.dataset.plTxt)lt.textContent=lt.dataset.plTxt;
    }
    return;
  }
  docked=true;const y=Math.round(hud.getBoundingClientRect().bottom)+6;let y2=y;
  if(chip&&!chip.hidden&&chip.getClientRects().length>0){
    const s=chip.style,top=y+"px";
    if(s.top!==top)s.top=top;
    if(s.left!=="10px"||s.right!=="auto"||s.bottom!=="auto"||s.maxWidth!=="140px"){
      s.left="10px";s.right=s.bottom="auto";s.maxWidth="140px";
    }
    y2=y+chip.offsetHeight+6;
  }
  if(lt){
    // 언어 사전을 받는 동안은 전환 버튼에 표시된 진행 문구를 유지한다.
    if(!lt.disabled){
      if(!lt.dataset.plTxt)lt.dataset.plTxt=lt.textContent;
      const label=document.documentElement.lang==="en"?"한":"EN";
      if(lt.textContent!==label)lt.textContent=label;
    }
    const s=lt.style,top=y2+"px";
    if(s.top!==top)s.top=top;
    if(s.right!=="auto"||s.bottom!=="auto"||s.left!=="10px"||s.padding!=="5px 9px"){
      s.right=s.bottom="auto";s.left="10px";s.padding="5px 9px";
    }
  }
}catch(e){}}
boot();
})();

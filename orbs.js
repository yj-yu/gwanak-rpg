/* 구슬 게이지와 월드 회복 구슬 (orbs.js) — window.Orbs
   사용자 "그리고 HP, MP, Stamina 구슬을 만들어서 RPG 요소 넣어".
   1) 구슬 게이지: 액션 RPG처럼 둥근 유리 구슬에 액체가 차오르는 높이로 HP(빨강), MP(파랑), 기력(초록)을 보여 준다.
      표면 출렁임, 거품, 유리 하이라이트, 숫자, 잔상(줄어든 만큼 옅게 남았다가 따라 내려옴), 줄면 흔들림, HP 25% 아래면 테두리가 붉게 맥박.
      데스크톱: 행동 줄(#hx-bar, 겨루기 중에는 #wl-bar) 왼쪽에 기력과 HP, 오른쪽에 MP. 대화 카드와 겹치면 숨긴다.
      휴대폰(#hx-line이 보일 때): 위쪽 얇은 상태 줄 안에 작은 구슬 셋(Vitals.lineHTML이 자리를 내준다). 조이스틱, 행동 버튼 구역과 겹치지 않는다(ui-phone.js 구역 규칙).
      캔버스 2D, 초당 30번(그래픽 '낮음'이나 움직임 줄이기면 12번), 탭이 숨겨지면 멈춘다.
      설정 '화면' 칸 「체력 표시」에서 구슬/바(기본 구슬). 바를 고르면 상태판의 세 줄 바(vitals.js)만 쓴다. 저장 localStorage "gwanak.orbs.v1".
   2) 월드 회복 구슬: 몬스터 기세를 꺾으면(2~3개), 카드 전투 승리(2개), 공동 보스가 쓰러지면(4개), 사건 카드(35%), 빛알 줍기(25%) 때
      빨강(HP 10%), 파랑(MP 12%), 초록(기력 15) 작은 빛 구슬이 근처에 떨어진다. 7m 안이면 빨려 들어와 회복(작은 소리, 반짝임). 90초 뒤 사라짐.
      회복 구슬 샘: 약수정, 파고다쉼터, 정자, 학식 건물 앞, 도서관 입구, 버들골, 자하연. 게임 시간 한 시간마다 다시 차고 두 배로 채운다.
      하루 상한: Balance "orb" 종류(값 단위 = 회복 %, 하루 400까지 100%, 넘으면 Balance 규칙대로 20%, 5%). 총장은 무제한.
      멀티 안전: 구슬은 내 화면에만 있고 서버로 아무것도 보내지 않는다(샘 자리와 시간은 모두 같다). 치트와 상관없다(돈이 아니다).
   저장 RPGSave.register("orbs") {spr: 샘마다 마지막으로 마신 게임 분}. 새 문구는 I18N.L로 영어를 같이.
   API: window.Orbs = { mode, setMode('orb'|'bar'), drop(x,z,n,kinds?), drops(), springs(), pick(kind,amount,why), draw(), collect, apply } */
(function(){
"use strict";
if(window.Orbs)return;
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const $=id=>document.getElementById(id);
const now=()=>performance.now();
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const snd=k=>{try{window.__audio&&__audio.play&&__audio.play(k);}catch(_){}};
const calm=()=>T(()=>!!(window.__uiPrefs&&__uiPrefs.calm),false);
const LS="gwanak.orbs.v1";
let PREF={mode:"orb"};try{Object.assign(PREF,JSON.parse(localStorage.getItem(LS)||"{}")||{});}catch(_){}
const savePref=()=>{try{localStorage.setItem(LS,JSON.stringify(PREF));}catch(_){}};
let G=null,R=null;

/* ───────── 1) 구슬 게이지 ───────── */
const COL={hp:{a:"#ff5a4a",b:"#7a0d0d",gh:"rgba(255,170,150,.28)",rim:"#d9a441"},mp:{a:"#62b4ff",b:"#0d2f78",gh:"rgba(170,210,255,.28)",rim:"#d9a441"},st:{a:"#8ff08a",b:"#16602a",gh:"rgba(190,255,190,.28)",rim:"#b8c2c8"},stLo:{a:"#ffd34e",b:"#7a5a06",gh:"rgba(255,235,160,.3)",rim:"#b8c2c8"}};
const CSS=`
.ob-c{position:fixed;z-index:7;pointer-events:none;display:none}
body.vt-orbs .ob-c.on{display:block}
body.vt-orbs:not(.phone) #vt-box .vt-bar{display:none}
#ob-panel{position:fixed;z-index:8;pointer-events:none;display:none;padding:3px 6px;border-radius:10px;background:rgba(14,22,30,.82);border:1px solid #f0b33a55;box-shadow:0 2px 8px rgba(0,0,0,.35)}
body.vt-orbs #ob-panel{display:block}#ob-panel canvas{display:block}
body.phone #ob-panel{transform:scale(.85);transform-origin:top left}
body.wl-fight #ob-panel,body.minigame-open #ob-panel{display:none}
.vt-orbslot{display:none!important}
.vt-orbslot canvas{display:block}
.ob-shake{animation:obsh .3s linear}@keyframes obsh{20%{translate:-3px 0}40%{translate:3px 1px}60%{translate:-2px 0}80%{translate:2px -1px}}
#ui-orb-seg button.on{background:var(--amber,#f0b33a);color:#1b2733}
`;
const g8={hp:null,mp:null,st:null};       // 보여 주는 값(부드럽게), 잔상, 흔들림
const S0=()=>({f:-1,gh:-1,hold:0,shake:0,last:-1});
const ST={hp:S0(),mp:S0(),st:S0()};
let cL=null,cR=null,cP=null,cD=null,panel=null,dpr=1;
function mkCanvas(cls,w,h){const c=document.createElement("canvas");c.className=cls;c._w=w;c._h=h;sizeC(c);return c;}
function sizeC(c){dpr=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(c._w*dpr);c.height=Math.round(c._h*dpr);c.style.width=c._w+"px";c.style.height=c._h+"px";}
function vals(){const V=window.Vitals,P=G&&G.P;if(!V||!P)return null;return {hp:[V.hp,V.max],mp:[V.mp,V.mpMax],st:[P.st||0,V.stMax||100]};}
function track(k,v,max,dt){const s=ST[k],f=max>0?cl(v/max,0,1):0;
  if(s.f<0){s.f=s.gh=f;s.last=f;return s;}
  if(f<s.last-0.004){s.shake=0.3;s.hold=0.35;s.gh=Math.max(s.gh,s.last);}s.last=f;
  s.f+= (f-s.f)*Math.min(1,dt*10);if(s.hold>0)s.hold-=dt;else if(s.gh>s.f)s.gh=Math.max(s.f,s.gh-dt*0.5);else s.gh=s.f;
  if(s.shake>0)s.shake-=dt;return s;}
function orb(g,cx,cy,r,s,col,t,num,small,low){
  const f=s.f,lvl=y=>cy+r-2*r*y;
  g.save();g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);
  const bg=g.createRadialGradient(cx,cy-r*.3,r*.1,cx,cy,r);bg.addColorStop(0,"#26313c");bg.addColorStop(1,"#080c11");g.fillStyle=bg;g.fill();g.clip();
  if(s.gh>f+0.004){g.fillStyle=col.gh;g.fillRect(cx-r,lvl(s.gh),2*r,2*r);}
  if(f>0.002){const top=lvl(f),amp=f<0.995?r*(small?.05:.065):0,st=small?r/3:r/7;
    g.beginPath();g.moveTo(cx-r,cy+r);for(let x=-r;x<=r+0.1;x+=st)g.lineTo(cx+x,top+Math.sin(x/r*3+t*2.3)*amp+Math.sin(x/r*5.3-t*1.4)*amp*.45);g.lineTo(cx+r,cy+r);g.closePath();
    const lg=g.createLinearGradient(0,top-amp,0,cy+r);lg.addColorStop(0,col.a);lg.addColorStop(1,col.b);g.fillStyle=lg;g.fill();
    // 표면 반짝임
    g.globalAlpha=.35;g.strokeStyle="#fff";g.lineWidth=small?.8:1.2;g.beginPath();for(let x=-r*.7;x<=r*.7;x+=st){const y=top+Math.sin(x/r*3+t*2.3)*amp+Math.sin(x/r*5.3-t*1.4)*amp*.45+1;x===-r*.7?g.moveTo(cx+x,y):g.lineTo(cx+x,y);}g.stroke();
    // 거품
    if(!small){g.fillStyle="#fff";for(let i=0;i<6;i++){const u=(i*.37+t*.16*(1+(i%3)*.35))%1,by=cy+r-u*(cy+r-top),bx=cx+Math.sin(i*2.1+t*1.3)*r*.55;if(by>top+3){g.globalAlpha=.4*(1-u);g.beginPath();g.arc(bx,by,1+(i%3)*.6,0,Math.PI*2);g.fill();}}}
    g.globalAlpha=1;}
  const vg=g.createRadialGradient(cx,cy,r*.5,cx,cy,r);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.5)");g.fillStyle=vg;g.fillRect(cx-r,cy-r,2*r,2*r);
  const hg=g.createRadialGradient(cx-r*.32,cy-r*.45,0,cx-r*.32,cy-r*.45,r*.55);hg.addColorStop(0,"rgba(255,255,255,.6)");hg.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=hg;g.beginPath();g.ellipse(cx-r*.3,cy-r*.42,r*.45,r*.28,-.55,0,Math.PI*2);g.fill();
  g.fillStyle="rgba(255,255,255,.18)";g.beginPath();g.ellipse(cx+r*.35,cy+r*.5,r*.18,r*.08,-.6,0,Math.PI*2);g.fill();
  g.restore();
  // 테두리
  const pulse=low?.5+.5*Math.sin(t*6):0;g.lineWidth=small?1.6:Math.max(2.5,r*.085);
  const rg=g.createLinearGradient(cx-r,cy-r,cx+r,cy+r);rg.addColorStop(0,low?"#ff5a4a":col.rim);rg.addColorStop(.5,"#3b3326");rg.addColorStop(1,low?"#ff6b5b":col.rim);
  g.strokeStyle=rg;g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.stroke();
  if(low&&!small){g.globalAlpha=.35*pulse;g.lineWidth=6;g.strokeStyle="#ff3b2b";g.beginPath();g.arc(cx,cy,r+3,0,Math.PI*2);g.stroke();g.globalAlpha=1;}
  // 숫자
  if(num!=null){g.font=`800 ${small?8.5:Math.round(r*.34)}px system-ui,sans-serif`;g.textAlign="center";g.textBaseline="middle";g.lineWidth=small?2:3;g.strokeStyle="rgba(0,0,0,.75)";
    const ny=small?cy+.5:cy+r*.12;g.strokeText(num,cx,ny);g.fillStyle="#fff";g.fillText(num,cx,ny);}}
/* 시험관: 둥근 바닥, 위가 트인 유리관. x,y는 관 왼쪽 위, w 너비, h 높이 */
function tube(g,x,y,w,h,s,col,low){const r=w/2,bot=y+h-r;
  g.save();g.beginPath();g.moveTo(x,y);g.lineTo(x,bot);g.arc(x+r,bot,r,Math.PI,0,true);g.lineTo(x+w,y);g.closePath();
  g.fillStyle="rgba(8,12,17,.78)";g.fill();g.save();g.clip();
  const lvl=f=>y+h-(h-2)*f;
  if(s.gh>s.f+0.004){g.fillStyle=col.gh;g.fillRect(x,lvl(s.gh),w,h);}
  if(s.f>0.002){const top=lvl(s.f),lg=g.createLinearGradient(0,top,0,y+h);lg.addColorStop(0,col.a);lg.addColorStop(1,col.b);g.fillStyle=lg;g.fillRect(x,top,w,h);
    g.fillStyle="rgba(255,255,255,.45)";g.fillRect(x,top,w,1);}
  g.fillStyle="rgba(255,255,255,.22)";g.fillRect(x+w*.18,y+2,Math.max(1,w*.16),h-r-2);g.restore();
  g.lineWidth=1.2;g.strokeStyle=low?"#ff5a4a":"rgba(225,232,238,.85)";g.beginPath();g.moveTo(x,y);g.lineTo(x,bot);g.arc(x+r,bot,r,Math.PI,0,true);g.lineTo(x+w,y);g.stroke();
  g.beginPath();g.moveTo(x-1.5,y+.5);g.lineTo(x+w+1.5,y+.5);g.stroke();g.restore();}
function tubeTxt(g,x,y,a,b,small){g.textAlign="left";g.textBaseline="middle";g.fillStyle="#f3ecd9";g.font=`700 ${small?8:9}px system-ui,sans-serif`;g.fillText(a,x,y);if(b!=null){g.font=`800 ${small?9:11}px system-ui,sans-serif`;g.fillStyle="#fff";g.fillText(b,x,y+(small?9:12));}}
function label(g,cx,y,txt){g.font="700 10px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineWidth=3;g.strokeStyle="rgba(0,0,0,.7)";g.strokeText(txt,cx,y);g.fillStyle="#f3ecd9";g.fillText(txt,cx,y);}
function phoneOn(){const ln=$("hx-line");if(!ln)return false;if(!phoneOn.t||now()-phoneOn.t>800){phoneOn.t=now();phoneOn.v=getComputedStyle(ln).display!=="none";}return phoneOn.v;}
function visible(el){if(!el||el.hidden)return null;const r=el.getBoundingClientRect();return r.width>0&&r.height>0?r:null;}
/* 자리는 화면 크기로만 정한다(다른 줄이 나타나고 사라져도 구슬이 움직이지 않게). 카드에 0.6초 넘게 가려질 때만 숨긴다 */
let hideSince=0;
function placeDesk(){const W=innerWidth,H=innerHeight;const cx=W/2,a={left:cx-190,right:cx+190,bottom:H-8,top:H-60};
  const bot=Math.max(6,H-a.bottom);const lx=Math.max(6,a.left-10-cL._w),rx=Math.min(W-6-cR._w,a.right+10);
  cL.style.left=lx+"px";cL.style.bottom=bot+"px";cR.style.left=rx+"px";cR.style.bottom=bot+"px";
  const card=visible($("card"));const hit=c=>{if(!card)return false;const r=c.getBoundingClientRect();return !(r.right<card.left||r.left>card.right||r.bottom<card.top||r.top>card.bottom);};
  const tooNarrow=W<560,covered=hit(cL)||hit(cR);if(covered){if(!hideSince)hideSince=now();}else hideSince=0;
  const show=!tooNarrow&&!(hideSince&&now()-hideSince>600);cL.classList.toggle("on",show);cR.classList.toggle("on",show);}
let lastDraw=0,placeDirty=true,tt=0,lastSig="",lastOrbCls=null,lastTop=-1,lastLeft=-1,hudObs=false;
function syncPlace(){placeDirty=false;if(!panel||!panel.isConnected)return;const h=$("hud"),r=h&&h.getBoundingClientRect();const top=r&&r.height>8?Math.round(r.bottom+6):10,left=r&&r.width>8?Math.round(r.left):10;if(top!==lastTop){lastTop=top;panel.style.top=top+"px";}if(left!==lastLeft){lastLeft=left;panel.style.left=left+"px";}}
function draw(force){const v=vals();const t0=now();const fps=calm()||T(()=>Render.tier==="low",false)?12:30;
  if(!force&&t0-lastDraw<1000/fps)return;const dt=Math.min(.2,(t0-(lastDraw||t0))/1000);lastDraw=t0;tt+=dt;
  const on=PREF.mode==="orb"&&!!v&&T(()=>R.started,false)&&!document.hidden;
  if(PREF.mode!=="orb"||v){const want=PREF.mode==="orb";if(want!==lastOrbCls){lastOrbCls=want;document.body.classList.toggle("vt-orbs",want);}}
  if(!on){if(PREF.mode==="orb"&&!document.hidden)return;if(panel&&panel.isConnected)panel.remove();if(cL){cL.classList.remove("on");cR.classList.remove("on");}return;}
  for(const k of ["hp","mp","st"])track(k,v[k][0],v[k][1],dt);
  const lowHp=v.hp[0]<v.hp[1]*.25,stCol=v.st[0]<v.st[1]*.25?COL.stLo:COL.st,t=0;
  if(false&&phoneOn()){if(cL){cL.classList.remove("on");cR.classList.remove("on");}
    const slot=document.querySelector("#hx-line .vt-orbslot");if(!slot)return;if(cP.parentNode!==slot){slot.innerHTML="";slot.appendChild(cP);}
    const g=cP.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cP._w,cP._h);
    tube(g,2,2,7,22,ST.hp,COL.hp,lowHp);g.font="800 9px system-ui,sans-serif";g.fillStyle="#fff";g.textBaseline="middle";g.textAlign="left";g.fillText(Math.floor(v.hp[0]),12,13);
    tube(g,32,2,7,22,ST.mp,COL.mp,false);g.fillText(Math.floor(v.mp[0]),42,13);
    tube(g,62,2,7,22,ST.st,stCol,false);g.fillText(Math.round(v.st[0]),72,13);return;}
  if(cL&&cL.classList.contains("on")){cL.classList.remove("on");cR.classList.remove("on");}
  { if(cD.parentNode!==panel){panel.appendChild(cD);}if(!panel.isConnected){document.body.appendChild(panel);placeDirty=true;}
    if(!hudObs&&window.ResizeObserver){const h=$("hud");if(h){hudObs=true;new ResizeObserver(()=>{syncPlace();}).observe(h);}}
    if(force||placeDirty)syncPlace();
    const sig=`${Math.floor(v.hp[0])}/${v.hp[1]}|${Math.floor(v.mp[0])}/${v.mp[1]}|${Math.round(v.st[0])}/${v.st[1]}|${Math.round(ST.hp.f*200)}|${Math.round(ST.hp.gh*200)}|${Math.round(ST.mp.f*200)}|${Math.round(ST.mp.gh*200)}|${Math.round(ST.st.f*200)}|${Math.round(ST.st.gh*200)}|${lowHp?1:0}`;
    if(!force&&sig===lastSig)return;lastSig=sig;
    if(cD.parentNode){const g=cD.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cD._w,cD._h);
      const col=[["HP",ST.hp,COL.hp,lowHp,`${Math.floor(v.hp[0])}/${v.hp[1]}`],["MP",ST.mp,COL.mp,false,`${Math.floor(v.mp[0])}/${v.mp[1]}`],["ST",ST.st,stCol,false,`${Math.round(v.st[0])}/${v.st[1]}`]];
      col.forEach((c,i)=>{const x=2+i*62;tube(g,x,3,10,36,c[1],c[2],c[3]);tubeTxt(g,x+15,15,c[0],c[4],false);});}
    return; }
  if(false){const g=cL.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cL._w,cL._h);
    orb(g,30,cL._h-34,24,ST.st,stCol,t,Math.round(v.st[0]),false,false);label(g,30,cL._h-5,"ST");
    orb(g,cL._w-48,48,44,ST.hp,COL.hp,t,Math.floor(v.hp[0]),false,lowHp);label(g,cL._w-48,cL._h-5,`HP ${Math.floor(v.hp[0])}/${v.hp[1]}`);
    shakeEl(cL,ST.hp.shake>0||ST.st.shake>0);}
  if(cR.classList.contains("on")){const g=cR.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cR._w,cR._h);
    orb(g,48,48,44,ST.mp,COL.mp,t,Math.floor(v.mp[0]),false,false);label(g,48,cR._h-5,`MP ${Math.floor(v.mp[0])}/${v.mp[1]}`);shakeEl(cR,ST.mp.shake>0);}}
function shakeEl(el,on){return;if(on&&!el._sh){el._sh=1;el.classList.remove("ob-shake");void el.offsetWidth;el.classList.add("ob-shake");setTimeout(()=>{el._sh=0;el.classList.remove("ob-shake");},320);}}
function setMode(m){PREF.mode=m==="bar"?"bar":"orb";savePref();try{document.body.classList.toggle("vt-orbs",PREF.mode==="orb");}catch(_){}const ln=$("hx-line");if(ln)ln.dataset.k="";syncSeg();draw(true);
  try{G&&G.toast(PREF.mode==="orb"?L("체력 표시: 시험관","Vitals display: tubes"):L("체력 표시: 바","Vitals display: bars"));}catch(_){}}
/* 설정 '화면' 칸에 「체력 표시」 */
function syncSeg(){const s=$("ui-orb-seg");if(!s)return;for(const b of s.children)b.classList.toggle("on",b.dataset.v===PREF.mode);}
function inject(){const set=$("ui-set");if(!set||$("ui-orb-row"))return;const gfx=$("ui-gfx-row");const host=gfx?gfx.parentNode:set.querySelector(".ui-body section");if(!host)return;
  const row=document.createElement("div");row.className="ui-row";row.id="ui-orb-row";
  row.innerHTML=`<span>${L("체력 표시","Vitals display")}</span><span class="ui-seg" id="ui-orb-seg" role="group" aria-label="${L("체력 표시","Vitals display")}"><button type="button" data-v="orb">${L("시험관","Tubes")}</button><button type="button" data-v="bar">${L("바","Bars")}</button></span>`;
  if(gfx&&gfx.nextSibling)host.insertBefore(row,gfx.nextSibling);else host.appendChild(row);
  for(const b of row.querySelectorAll("button"))b.onclick=()=>setMode(b.dataset.v);syncSeg();}
function wrapUI(){const U=window.__ui;if(!U||!U.openSettings||U.openSettings.__orbs)return;const f=U.openSettings;const w=function(){const r=f.apply(this,arguments);try{inject();}catch(_){}return r;};w.__orbs=1;U.openSettings=w;}

/* ───────── 2) 월드 회복 구슬 ───────── */
const KIND={hp:{c:"#ff4a3a",n:L("빨간 구슬","red orb")},mp:{c:"#4aa8ff",n:L("파란 구슬","blue orb")},st:{c:"#6af07a",n:L("초록 구슬","green orb")}};
const GAIN={hp:10,mp:12,st:15};          // 작은 구슬: HP, MP는 최대치의 %, 기력은 그대로
const TEX={},MAT={};let root=null;
function tex(k){if(TEX[k])return TEX[k];const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,"#ffffff");gr.addColorStop(.22,KIND[k].c);gr.addColorStop(.55,KIND[k].c+"66");gr.addColorStop(1,KIND[k].c+"00");g.fillStyle=gr;g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c);TEX[k]=t;return t;}
function mat(k){if(MAT[k])return MAT[k];MAT[k]=new THREE.SpriteMaterial({map:tex(k),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});return MAT[k];}
const pool=[];
function sprite(k,s){let o=pool.pop();if(!o){o=new THREE.Sprite(mat(k));}o.material=mat(k);o.scale.setScalar(s);o.visible=true;root.add(o);return o;}
function free(o){o.visible=false;root.remove(o);if(pool.length<60)pool.push(o);}
const groundY=(x,z)=>{const P=G.P;if(Math.hypot(x-P.x,z-P.z)<4)return T(()=>P.obj.position.y,0);return T(()=>G.hAt(x,z),0);};
let DROPS=[],FX=[];const MAXD=24;
function drop(x,z,n,kinds){if(!G||!root||!T(()=>R.started,false))return 0;n=Math.max(1,Math.min(6,n|0||1));let made=0;
  for(let i=0;i<n;i++){if(DROPS.length>=MAXD)break;const k=kinds?kinds[i%kinds.length]:pickKind();const a=Math.random()*6.283,d=1.2+Math.random()*2.2;
    const o={k,x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,sx:x,sz:z,t:0,life:90,s:sprite(k,0.9),suck:0,ph:Math.random()*6};o.y0=groundY(o.x,o.z);DROPS.push(o);made++;}
  return made;}
function pickKind(){const V=window.Vitals,P=G.P;const need={hp:V?1-V.hp/V.max:0,mp:V?1-V.mp/V.mpMax:0,st:1-(P.st||0)/((V&&V.stMax)||100)};
  let sum=0;const w={};for(const k in need){w[k]=0.25+need[k]*1.5;sum+=w[k];}let r=Math.random()*sum;for(const k in w){r-=w[k];if(r<=0)return k;}return "hp";}
/* 회복 적용: Balance "orb" 하루 상한을 거친다(값 단위 = %) */
function pick(k,pct,why){const V=window.Vitals,P=G.P;let got=pct;try{if(window.Balance&&Balance.gate)got=Balance.gate("orb",k,pct,"st");}catch(_){}
  if(!(got>0)){toast1("cap",L("오늘은 구슬 기운이 잘 안 스며든다(하루 상한)","Orbs barely work for the rest of today (daily cap)"));return 0;}
  if(k==="hp"&&V)V.heal(Math.max(4,Math.round(V.max*got/100)),why||null);else if(k==="mp"&&V)V.restoreMP(Math.max(3,Math.round(V.mpMax*got/100)),why||null);
  else{const add=Math.round(got);P.st=Math.min((V&&V.stMax)||100,(P.st||0)+add);try{V&&V.pop&&V.pop("+"+add+" ST","heal");}catch(_){}}
  snd("coin");return got;}
const lastT={};function toast1(k,m){if(now()-(lastT[k]||-1e9)<6000)return;lastT[k]=now();try{G.toast(m);}catch(_){}}
function burst(x,y,z,k){if(calm())return;for(let i=0;i<6;i++){const s=sprite(k,0.35);const a=i/6*6.283;FX.push({s,x,y,z,vx:Math.sin(a)*3,vy:2+Math.random()*2,vz:Math.cos(a)*3,t:0});}}
/* 회복 구슬 샘 */
let SPR=[];const Z={spr:{}};
function buildSprings(){const out=[];const add=(id,n,x,z,k)=>{if(isFinite(x)&&isFinite(z)&&!T(()=>G.buildingAt(x,z),true))out.push({id,n,x,z,k});};
  const poi=T(()=>G.D.poi,[])||[];for(const [nm,k,en] of [["약수정","st","Yaksujeong"],["파고다쉼터","hp","Pagoda rest stop"],["정자","mp","Pavilion"]]){const p=poi.find(q=>q&&q.n===nm);if(p)add("p_"+nm,L(nm,en),p.c[0],p.c[1],k);}
  const door=b=>{const n=T(()=>G.NODES[b.door],null);return n?[n[0]+1.5,n[1]+1.5]:null;};
  const foods=T(()=>G.NAMED.filter(b=>b.k==="food"),[])||[];foods.slice(0,6).forEach((b,i)=>{const p=door(b);if(p)add("f"+i,L(b.label+" 앞",b.label+" entrance"),p[0],p[1],"hp");});
  (G.LIBS||[]).slice(0,3).forEach((b,i)=>{const p=door(b);if(p)add("l"+i,L(b.label+" 휴게 공간",b.label+" lounge"),p[0],p[1],"mp");});
  const cen=a=>{const p=a&&a.p;if(!p||!p.length)return null;let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
  const bu=cen(G.BUDLE);if(bu)add("budle",L("버들골","Beodeul Valley"),bu[0],bu[1],"st");const ja=cen(G.JAHA);if(ja)add("jaha",L("자하연","Jahayeon pond"),ja[0]+6,ja[1]+6,"mp");
  for(const s of out){s.o=new THREE.Sprite(mat(s.k));s.o.scale.setScalar(1.8);s.o.visible=false;root.add(s.o);s.y0=T(()=>G.hAt(s.x,s.z),0);}
  SPR=out;}
const hourOf=m=>Math.floor((m||0)/60);
function springReady(s){const t=T(()=>G.t,0),k=Z.spr[s.id];return k==null||hourOf(t)>hourOf(k)||t<k;}

/* 이벤트 감시: 겨루기 승리, 카드 전투 승리, 사건, 빛알, 공동 보스 */
const seenDown=new WeakSet();let lastWins=null,lastEv=null,lastGot=null,netHooked=false;
function watch(){const P=G.P;
  try{for(const m of (window.Wild&&Wild.mons)||[])if(m.st==="down"&&!seenDown.has(m)){seenDown.add(m);drop(m.x,m.z,2+(Math.random()<.5?1:0));}}catch(_){}
  const wins=T(()=>RPGX._deep.D.wins,null);if(wins!=null){if(lastWins!=null&&wins>lastWins&&!P.inside)drop(P.x+2,P.z+2,2);lastWins=wins;}
  const ev=T(()=>R.evDone.size,null);if(ev!=null){if(lastEv!=null&&ev>lastEv&&!P.inside&&Math.random()<.35)drop(P.x+1.5,P.z-1.5,1);lastEv=ev;}
  const gc=T(()=>Collect.got.size,null);if(gc!=null){if(lastGot!=null&&gc>lastGot&&!P.inside&&Math.random()<.25)drop(P.x,P.z,1);lastGot=gc;}
  if(!netHooked&&window.__net&&__net.on){netHooked=true;try{__net.on("event",e=>{if(e&&e.t==="bossDown"&&e.mine&&!G.P.inside)drop(G.P.x,G.P.z,4);});}catch(_){}}}
/* 매 프레임 */
let lastF=now(),wT=0,sprCullT=0;
function frame(){requestAnimationFrame(frame);const t0=now(),dt=Math.min(.1,(t0-lastF)/1000);lastF=t0;if(!G||!G.P||document.hidden)return;
  try{draw();}catch(e){if(!frame.w1){frame.w1=1;console.warn("[Orbs] draw",e);}}
  if(!root&&G.scene){root=new THREE.Group();root.name="orbs";G.scene.add(root);}
  if(root&&!SPR.length&&t0-(frame.sb||0)>3000){frame.sb=t0;try{buildSprings();}catch(e){}}
  if(!root)return;try{world(dt,t0);}catch(e){if(!frame.w2){frame.w2=1;console.warn("[Orbs] world",e);}}}
function world(dt,t0){const P=G.P,py=T(()=>P.obj.position.y,0),paused=(G.speed||0)<=0,blocked=P.inside||P.riding||T(()=>Vitals.fainting(),false);
  wT-=dt;if(wT<=0){wT=.5;watch();}
  for(let i=DROPS.length-1;i>=0;i--){const o=DROPS[i];if(!paused)o.t+=dt;
    const k=Math.min(1,o.t/.45);const bx=o.sx+(o.x-o.sx)*k,bz=o.sz+(o.z-o.sz)*k;let x=bx,z=bz,y=o.y0+.7+Math.sin(k*Math.PI)*1.6+Math.sin(o.t*3+o.ph)*.12;
    const d=Math.hypot(P.x-bx,P.z-bz);if(!blocked&&o.t>.6&&(o.suck>0||d<7))o.suck=Math.min(1,o.suck+dt*2.6);
    if(o.suck>0){const s=o.suck*o.suck;x=bx+(P.x-bx)*s;z=bz+(P.z-bz)*s;y=y+(py+1.2-y)*s;if(o.suck>=1){pick(o.k,GAIN[o.k]);burst(P.x,py+1.2,P.z,o.k);free(o.s);DROPS.splice(i,1);continue;}}
    o.s.position.set(x,y,z);const fade=o.life-o.t;o.s.material.opacity=1;o.s.scale.setScalar((.8+Math.sin(o.t*5+o.ph)*.08)*(fade<5?Math.max(.1,fade/5):1));
    if(o.t>o.life){free(o.s);DROPS.splice(i,1);}}
  for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;f.vy-=6*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.s.position.set(f.x,f.y,f.z);f.s.scale.setScalar(.35*(1-f.t/.45));if(f.t>.45){free(f.s);FX.splice(i,1);}}
  const tt2=t0/1000,doCull=t0-sprCullT>160;if(doCull)sprCullT=t0;
  for(const s of SPR){if(!doCull&&!s.o.visible)continue;const d=Math.hypot(P.x-s.x,P.z-s.z),ready=springReady(s);s.o.visible=ready&&d<160;if(!s.o.visible)continue;
    s.o.position.set(s.x,s.y0+1.3+Math.sin(tt2*1.6+s.x)*.18,s.z);s.o.scale.setScalar(1.7+Math.sin(tt2*2.4)*.12);
    if(!blocked&&d<3.2){Z.spr[s.id]=T(()=>G.t,0);const got=pick(s.k,GAIN[s.k]*2.5,null);burst(s.x,s.y0+1.3,s.z,s.k);
      if(got)toast1("spr:"+s.id,L(`${s.n} 회복 샘: ${s.k==="hp"?"HP":s.k==="mp"?"MP":"기력"}이 차올랐다. 한 시간 뒤 다시 찬다`,`${s.n} spring: ${s.k==="hp"?"HP":s.k==="mp"?"MP":"Stamina"} refilled. It refills in an hour`));}}}

/* ───────── 저장, 붙이기 ───────── */
function collect(){return {v:1,spr:Object.assign({},Z.spr)};}
function apply(o){Z.spr={};if(o&&o.spr&&typeof o.spr==="object")for(const k in o.spr)if(isFinite(o.spr[k]))Z.spr[k]=+o.spr[k];}
function boot(){if(!window.__g||!__g.P||!window.Vitals||!window.__rpg||!document.body||!window.THREE){setTimeout(boot,150);return;}
  G=window.__g;R=window.__rpg;
  const st=document.createElement("style");st.id="ob-css";st.textContent=CSS;document.head.appendChild(st);
  cL=mkCanvas("ob-c ob-l",158,108);cR=mkCanvas("ob-c ob-r",96,108);cP=mkCanvas("ob-p",84,26);cD=mkCanvas("ob-d",188,42);panel=document.createElement("div");panel.id="ob-panel";panel.className="ui-keep";document.body.append(cL,cR);
  addEventListener("resize",()=>{for(const c of [cL,cR,cP])sizeC(c);placeDirty=true;});
  if(G.scene){root=new THREE.Group();root.name="orbs";G.scene.add(root);try{buildSprings();}catch(e){console.warn("[Orbs] springs",e);}}
  try{window.Balance&&Balance.caps&&!Balance.caps.orb&&(Balance.caps.orb={label:L("회복 구슬","recovery orbs"),xp:0,money:0,rep:0,st:400,free:999});}catch(_){}
  try{RPGSave.register("orbs",{collect,apply});}catch(_){}
  setInterval(()=>{wrapUI();inject();},1500);
  requestAnimationFrame(frame);console.log("[Orbs] ready");}
/* 상태 줄이 다시 그려져도 같은 캔버스를 바로 옮겨 붙여 깜빡이지 않게 */
function reattach(){const slot=cP&&document.querySelector("#hx-line .vt-orbslot");if(slot&&cP.parentNode!==slot){slot.innerHTML="";slot.appendChild(cP);}}
window.Orbs={reattach,get mode(){return PREF.mode;},setMode,drop,drops:()=>DROPS.map(o=>({k:o.k,x:o.x,z:o.z,t:o.t})),springs:()=>SPR.map(s=>({id:s.id,n:s.n,k:s.k,x:s.x,z:s.z,ready:springReady(s)})),
  pick,draw:()=>draw(true),collect,apply,get Z(){return Z;}};
boot();
})();

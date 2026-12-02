/* 시 한 줄 벤치 (bench-poem.js) — window.BenchPoem
   빌린 패턴: 오픈월드에서 호평받은 '조용한 명소 활동'. 경치 좋은 자리에 앉으면 화면이 고요해지고, 세 줄 시의 각 줄을 고른다.
   진행에 꼭 필요하지 않고 보상은 작다(호평 이유가 '의무가 아니라서'였다). 문구는 전부 새로 썼다.
- 명소 9곳(자하연, 버들골, 중앙도서관 앞, 정문, 총장잔디, 관정관, 학생회관 앞, 기숙사 언덕, 전망 포인트)에 벤치를 하나씩 둔다.
     InstancedMesh 1개(그리기 호출 +1), 9개.
- E로 앉으면 Emote.pose("sit")로 앉고, 위아래 검은 띠(레터박스)와 함께 첫 줄(자리), 둘째 줄(계절, 시각), 셋째 줄(마음)을 3개 중 하나씩 고른다.
     줄 후보는 실제 한국 날짜, 게임 시각으로 바뀐다. 다 고르면 '시첩'에 날짜와 함께 남는다.
- 보상: 자리마다 처음 한 번 Balance.grant("explore","poem:<id>",{xp:40}), 그 뒤엔 실제 하루 한 번 {xp:10}. 체력 +8(하루 3번까지).
     3곳 칭호, 9곳 칭호 + 내 방 가구 '시 액자'(DormRoom.give). 같은 날 같은 벤치는 앉기만 되고 보상은 없다.
- 움직이면 일어나고 창이 닫힌다. Esc로도 닫힌다.
   외부 API: window.BenchPoem = {S, SPOTS, sit(id), book(), near()} */
(function(){
"use strict";
if(window.BenchPoem)return;
const KEY="gwanak-poem-v1";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const dayKey=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const notify=(t,o)=>{try{if(window.FunHub)return FunHub.notify(t,Object.assign({src:"poem"},o||{}));}catch(_){}try{__g.toast(t);}catch(_){}};
const cen=p=>p&&p.length?[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]:null;

let S={v:1,poems:[],first:{},day:{},stDay:null,stN:0,frame:false};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};

/* 자리: id, 이름, 기준점 찾기, 첫 줄 후보(자리) */
const SP=[
 ["jaha","자하연",G=>cen(G.JAHA&&G.JAHA.p),["연못 위로 구름이 천천히 지나가고","오리 두 마리, 물결을 반씩 나눠 갖고","잉어가 한 번 뒤척인 자리에"]],
 ["budle","버들골",G=>cen(G.BUDLE&&G.BUDLE.p),["버들골 잔디에 누운 그림자들","풍산마당 끝, 신발을 벗어 두고","언덕 아래로 웃음소리가 굴러가고"]],
 ["lib","중앙도서관 앞",G=>G.LIB&&G.LIB.c,["도서관 창마다 불이 하나씩 켜지고","계단에 앉아 책장을 덮으면","열람실 자리 맡은 가방들 사이로"]],
 ["gate","정문",G=>G.GATE,["정문 아래로 버스가 또 한 대","처음 이 문을 지나던 날처럼","세 글자 조형물 그늘 아래서"]],
 ["turf","총장잔디",()=>[-45,160],["넓은 잔디에 바람이 줄을 긋고","잔디 끝 느티나무가 손을 흔들고","아무도 서두르지 않는 잔디밭"]],
 ["kj","관정관",G=>T(()=>G.NAMED.find(b=>/관정/.test(b.name||b.label||"")).c,null),["유리창에 산 능선이 비치고","높은 곳에서 내려다본 캠퍼스는","책 냄새 나는 바람이 위로 불고"]],
 ["su","학생회관 앞",G=>G.SU&&G.SU.c,["학관 앞 게시판에 새 포스터가 붙고","식판 소리 너머로 동아리 노래가","누군가 '밥 먹었어?' 하고 묻는 곳"]],
 ["dorm","기숙사 언덕",G=>G.DORMS&&G.DORMS[0]&&G.DORMS[0].c,["언덕 위 창문마다 다른 하루가","빨래 냄새 섞인 저녁 바람에","셔틀을 놓치고 걸어 오른 길"]],
 ["vista","전망 포인트",()=>T(()=>Explore.VISTA[0].c,null),["발아래 길들이 실처럼 이어지고","산이 가까워 하늘이 낮은 곳","숨을 고르니 도시가 멀리 반짝이고"]]];
/* 둘째 줄: 계절, 시각 */
const L2={spring:["벚꽃잎 하나 어깨에 내려앉는다","개강의 소란이 아직 따뜻하다","철쭉 빛이 언덕을 물들인다","새 학번 명찰이 아직 반짝이고"],
 summer:["매미 소리가 그늘을 넓힌다","계곡물 소리가 여기까지 온다","소나기 지나간 돌이 마르는 동안","긴 해가 좀처럼 지지 않는다"],
 fall:["은행잎이 발등에 수북하다","단풍이 산을 천천히 내려온다","축제 끝난 자리에 바람만 남고","낙엽 밟는 소리가 마음을 고른다"],
 winter:["입김이 하얗게 흩어진다","첫눈이 정문 위에 앉는다","종강한 캠퍼스가 조용히 숨 쉬고","눈 덮인 계단에 발자국 하나"],
 night:["가로등이 하나둘 켜진다","별 몇 개가 산 위에 걸리고","막차 불빛이 언덕을 돌아간다"],
 morning:["아침 셔틀이 졸린 사람들을 싣고","이슬 맺힌 잔디가 빛난다","첫 수업 종이 멀리서 울린다"]};
/* 셋째 줄: 마음 */
const L3=["오늘의 나도 꽤 괜찮았다","조금 늦어도 괜찮은 길이었다","언젠가 이 자리를 그리워하겠지","내일은 한 걸음만 더 가 보자","말 없이 앉아 있어도 좋은 날","진리보다 먼저 점심이 궁금하다","누군가에게 안부를 보내고 싶다","여기서는 시간이 천천히 흐른다","처음의 마음을 주머니에 넣는다","시험은 시험이고, 하늘은 하늘이다","이 언덕을 오른 다리에게 고맙다","작은 빛 하나 가슴에 켜 둔다"];
const season=()=>{const m=new Date(Date.now()+9*3600e3).getUTCMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"fall":"winter";};
const SEAS={spring:"봄",summer:"여름",fall:"가을",winter:"겨울"};

let G=null,X=null,SPOTS=[],mesh=null;
function placeSpots(){SPOTS=[];for(const [id,name,f,l1] of SP){const c=T(()=>f(G),null);if(!c||!isFinite(c[0]))continue;
  const ni=T(()=>G.nearestNode(c[0],c[1]),null);const nd=ni!=null&&G.NODES[ni];if(!nd)continue;
  let dx=c[0]-nd[0],dz=c[1]-nd[1];const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
  let bx=nd[0]+dx*Math.min(2,d*0.5),bz=nd[1]+dz*Math.min(2,d*0.5);if(T(()=>G.buildingAt(bx,bz,0),false)){bx=nd[0];bz=nd[1];}
  if(SPOTS.some(s=>Math.hypot(s.x-bx,s.z-bz)<6))continue;
  SPOTS.push({id,name,l1,x:bx,z:bz,yaw:d>0.5?Math.atan2(dx,dz):0});}}
function benchGeo(TH){const parts=[[1.6,0.08,0.45,0,0.45,0],[1.6,0.42,0.06,0,0.72,-0.2],[0.08,0.45,0.4,-0.7,0.22,0],[0.08,0.45,0.4,0.7,0.22,0]];
  const pos=[],nor=[];for(const [w,h,dp,x,y,z] of parts){const g=new TH.BoxGeometry(w,h,dp).toNonIndexed();g.translate(x,y,z);pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);g.dispose();}
  const g=new TH.BufferGeometry();g.setAttribute("position",new TH.Float32BufferAttribute(pos,3));g.setAttribute("normal",new TH.Float32BufferAttribute(nor,3));return g;}
function buildMesh(){const TH=window.THREE;if(!TH||!SPOTS.length)return;
  mesh=new TH.InstancedMesh(benchGeo(TH),new TH.MeshLambertMaterial({color:0x8a5a34}),SPOTS.length);
  const o=new TH.Object3D();SPOTS.forEach((s,i)=>{o.position.set(s.x,G.hAt(s.x,s.z),s.z);o.rotation.set(0,s.yaw,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
  mesh.instanceMatrix.needsUpdate=true;try{mesh.computeBoundingSphere();}catch(_){mesh.frustumCulled=false;}mesh.castShadow=false;mesh.receiveShadow=true;mesh.name="benchPoem";G.scene.add(mesh);}

function near(){if(!G||G.P.inside||G.P.riding)return null;for(const s of SPOTS)if(Math.hypot(s.x-G.P.x,s.z-G.P.z)<3.2)return s;return null;}
const opts=(arr,seed,n)=>{const a=arr.slice(),r=[];let h=seed;while(a.length&&r.length<n){h=Math.imul(h^h>>>13,0x5bd1e995)>>>0;r.push(a.splice(h%a.length,1)[0]);}return r;};

/* ───────── 앉아서 시 고르기 ───────── */
let ov=null,sess=null;
function css(){if($("bp-css"))return;const s=document.createElement("style");s.id="bp-css";s.textContent=`
#bp-ov{position:fixed;inset:0;z-index:86;pointer-events:none}
#bp-ov .bar{position:absolute;left:0;right:0;height:11vh;background:#000;transition:transform .8s ease}#bp-ov .top{top:0;transform:translateY(-100%)}#bp-ov .bot{bottom:0;height:auto;min-height:11vh;transform:translateY(100%);pointer-events:auto;padding:10px 4vw 14px;box-sizing:border-box}
#bp-ov.on .top,#bp-ov.on .bot{transform:none}#bp-ov .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.35));opacity:0;transition:opacity 1s}#bp-ov.on .vig{opacity:1}
#bp-ov .poem{color:#f3efe6;font-family:'Nanum Myeongjo','Noto Serif KR',serif;text-align:center;font-size:17px;line-height:1.7;min-height:1.7em}#bp-ov .poem .t{display:block;color:#d8c9a0;font-size:13px;letter-spacing:.2em}
#bp-ov .poem i{font-style:normal;animation:bpIn 1s ease}@keyframes bpIn{from{opacity:0;filter:blur(3px)}to{opacity:1;filter:none}}
#bp-ov .ch{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}#bp-ov .ch button{font-family:inherit;font-size:14px;padding:6px 12px;border-radius:999px;border:1px solid #d8c9a066;background:rgba(255,255,255,.06);color:#f3efe6;cursor:pointer}
#bp-ov .ch button:hover,#bp-ov .ch button:focus{background:#d8c9a0;color:#1b1b1b}#bp-ov .ch .sub{background:none;border-color:#ffffff22;color:#a9a395}
#bp-ov .hint{color:#8d887c;font-size:11px;text-align:center;margin-top:6px}
.bp-book li{margin:0 0 10px;list-style:none;font-family:'Nanum Myeongjo',serif;line-height:1.6}.bp-book small{color:#a9a395;font-family:inherit}.bp-book ul{padding:0}`;document.head.appendChild(s);}
function sit(id){G=window.__g||G;const s=typeof id==="object"?id:SPOTS.find(x=>x.id===id);if(!s||!G)return false;
  if(ov)closeOv();css();
  const ok=window.Emote&&Emote.pose?Emote.pose("sit",{hold:true,x:s.x+Math.sin(s.yaw)*0.05,z:s.z+Math.cos(s.yaw)*0.05,yaw:s.yaw,onEnd:()=>closeOv()}):false;
  if(!ok){G.P.x=s.x;G.P.z=s.z;G.P.yaw=s.yaw;}
  const day=dayKey(),hr=T(()=>G.hourOf(),12),sea=season();const tk=hr>=19||hr<5?"night":hr<9?"morning":sea;
  const seed=hs(day+"|"+s.id);
  sess={s,lines:[],choices:[opts(s.l1,seed,3),opts(L2[tk].concat(tk===sea?[]:L2[sea].slice(0,1)),seed^0x9e37,3),opts(L3,seed^0x51ed,3)],x0:G.P.x,z0:G.P.z};
  ov=document.createElement("div");ov.id="bp-ov";ov.innerHTML=`<div class="vig"></div><div class="bar top"></div><div class="bar bot" role="dialog" aria-label="시 한 줄"><div class="poem"></div><div class="ch"></div><div class="hint">${E(s.name)}, ${SEAS[sea]}, 움직이거나 Esc로 일어나기</div></div>`;
  document.body.appendChild(ov);requestAnimationFrame(()=>ov&&ov.classList.add("on"));snd("click");
  if(!ok)watchMove();step();return true;}
let mvT=0;function watchMove(){clearInterval(mvT);mvT=setInterval(()=>{if(!ov||!sess){clearInterval(mvT);return;}if(Math.hypot(G.P.x-sess.x0,G.P.z-sess.z0)>0.3)closeOv();},300);}
function step(){if(!ov||!sess)return;const i=sess.lines.length;const pe=ov.querySelector(".poem"),ch=ov.querySelector(".ch");
  pe.innerHTML=`<span class="t">〈${E(sess.s.name)}에서〉</span>`+sess.lines.map(l=>`<i>${E(l)}</i>`).join("<br>");
  if(i<3){ch.innerHTML=sess.choices[i].map((c,k)=>`<button type="button" data-k="${k}">${E(c)}</button>`).join("");
    ch.querySelectorAll("button").forEach(b=>b.onclick=()=>{sess.lines.push(sess.choices[i][+b.dataset.k]);snd("click");step();});
    try{ch.querySelector("button").focus({preventScroll:true});}catch(_){}return;}
  ch.innerHTML=`<button type="button" class="sub" data-a="stay">조금 더 앉아 있기</button><button type="button" data-a="up">일어나기</button>`;
  ch.querySelector("[data-a=stay]").onclick=()=>{ch.innerHTML="";ov.querySelector(".hint").textContent="바람 소리만 들린다, 움직이면 일어난다";};
  ch.querySelector("[data-a=up]").onclick=()=>{try{Emote.stop();}catch(_){}closeOv();};
  finish();}
function finish(){const s=sess.s,day=dayKey();const p={id:s.id,d:day,l:sess.lines.slice()};S.poems.unshift(p);if(S.poems.length>60)S.poems.length=60;
  const first=!S.first[s.id];let msg="";
  if(S.day[s.id]!==day){S.day[s.id]=day;
    try{const r=Balance.grant("explore","poem:"+s.id,{xp:first?40:10,why:"시 한 줄"});if(r&&r.xp)msg+=` +${r.xp} XP`;}catch(_){}
    if(S.stDay!==day){S.stDay=day;S.stN=0;}if(S.stN<3){S.stN++;try{const g=window.Balance?Balance.gate("misc","poem:st",8,"st"):8;const f=()=>{G.P.st=Math.min((window.Vitals?Vitals.stMax:100),G.P.st+g);};window.Balance?Balance.pass(f):f();}catch(_){}msg+=", 체력 +8";}}
  if(first){S.first[s.id]=day;}
  const n=Object.keys(S.first).length;
  if(n>=SPOTS.length&&!S.frame&&SPOTS.length>=5){S.frame=true;try{window.DormRoom&&DormRoom.give("poemframe","시 한 줄 벤치 전부");}catch(_){}msg+=", 🖼️ 내 방 가구 '시 액자'";}
  save();notify(`✒️ 시첩에 한 편 남겼다 (${n}/${SPOTS.length}곳)${msg}`);}
function closeOv(){clearInterval(mvT);if(!ov)return;const o=ov;ov=null;sess=null;o.classList.remove("on");setTimeout(()=>o.remove(),700);}
addEventListener("keydown",e=>{if(ov&&e.key==="Escape"){try{Emote.stop();}catch(_){}closeOv();e.stopPropagation();}},true);

function book(){G=window.__g||G;if(!G)return;css();const n=Object.keys(S.first).length;
  G.cardOpen("✒️ 시첩",`${n}/${SPOTS.length}곳, ${S.poems.length}편`,`<div class="bp-book"><p class="note">명소 벤치에 앉아(E) 세 줄을 고르면 여기에 남는다. 줄 후보는 날짜, 계절, 시각마다 바뀐다.</p>
   <p>${SPOTS.map(s=>`<span title="${E(s.name)}" style="display:inline-block;margin:2px 4px;opacity:${S.first[s.id]?1:.4}">${S.first[s.id]?"🪶":"▫️"} ${E(s.name)}</span>`).join("")}</p>
   <ul>${S.poems.slice(0,20).map(p=>{const s=SPOTS.find(x=>x.id===p.id);return `<li><small>〈${E(s?s.name:p.id)}에서〉 ${E(p.d)}</small><br>${p.l.map(E).join("<br>")}</li>`;}).join("")||"<li><small>아직 비어 있다.</small></li>"}</ul></div>`);
  G.act("닫기",()=>G.closeCard(),true);}

function titles(){try{if(!X||!X._more||!X._more.TITLES)return false;if(X._bp)return true;X._bp=1;
  X._more.TITLES.push(["bp_3","관악 음유시인 견습",()=>Object.keys(S.first).length>=3,"명소 벤치 3곳에서 시 한 줄"],["bp_all","벤치의 시인",()=>SPOTS.length>0&&Object.keys(S.first).length>=SPOTS.length,"명소 벤치 전부에서 시 한 줄"]);return true;}catch(_){return false;}}
function boot(){X=window.RPGX;G=window.__g;if(!X||!G||!G.P||!G.NODES||!G.NODES.length||!window.THREE||!G.scene){setTimeout(boot,300);return;}
  // 전망 포인트(explore.js)가 먼저 만들어지게 조금 기다린다
  if(!window.Explore&&!boot.w){boot.w=1;setTimeout(boot,4000);return;}
  try{placeSpots();buildMesh();}catch(e){console.warn("BenchPoem build",e);return;}
  const bi=X.interact,bh=X.hint;
  X.interact=(...a)=>{const c=$("card");const s=(!c||c.hidden)&&!ov?near():null;if(s){sit(s);return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{const s=!ov?near():null;if(s)return `<kbd>E</kbd> 벤치에 앉아 시 한 줄 <small>(${E(s.name)}${S.day[s.id]===dayKey()?", 오늘 씀":""})</small>`;return bh?bh(h,...a):undefined;};
  let m=0;const tt=()=>{if(!titles()&&m++<30)setTimeout(tt,1000);};tt();
  try{window.FunHub&&FunHub.add("poem",{label:"✒️ 시첩",sub:"명소 벤치에 앉아 세 줄 시 고르기",fn:book,badge:()=>Object.keys(S.first).length+"/"+SPOTS.length});}catch(_){}
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(()=>{if(!G.P)return [];let b=null,bd=1e18;for(const s of SPOTS){if(S.first[s.id])continue;const d=(s.x-G.P.x)**2+(s.z-G.P.z)**2;if(d<bd){bd=d;b=s;}}return b&&bd<250*250?[{id:"poem:"+b.id,title:"✒️ 시 한 줄 벤치",sub:b.name,kind:"side",x:b.x,z:b.z,priority:12,r:3}]:[];},"시 한 줄 벤치");}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("poem",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S,o);save();}}});}catch(_){}
  window.BenchPoem={get S(){return S;},get SPOTS(){return SPOTS;},sit,book,near,mesh:()=>mesh};}
boot();
window.BenchPoem={get S(){return S;},SPOTS:[],sit,book,near};
})();

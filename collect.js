/* 빛알 수집 (window.Collect). explore.js 다음에 로드한다.
   위치, 수집 조건, 단계 보상과 검사는 project/memory/gwanak-collect.md.
   빛알 250개, 빛기둥, 골프공 18개를 각각 InstancedMesh 하나로 그린다.
   진행은 gwanak-collect-v1과 서버 저장에 함께 남는다. */
(function(){
"use strict";
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-collect-v1",BK=60,PER=28,OUT=26,GOLF=18;
let G=null,A=null,R=null,X=null,T=null,EX=null;
const S=Object.assign({got:[],golf:[],claimed:[],zoneDone:[]},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const got=new Set(S.got),golfGot=new Set(S.golf);
const save=()=>{try{S.got=[...got];S.golf=[...golfGot];localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
window.__collect=S;
const xp=(n,why)=>{try{A.xp(n,why);}catch(_){}};const pay=n=>{try{A.pay(n);}catch(_){G.P.pay+=n;}};
const title=t=>{try{X._story.giveTitle(t);}catch(_){}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ───────── 배치 (씨앗값이 정해져 있어 누구에게나 같은 자리) ───────── */
let SEEDS=[],BALLS=[],buckets=new Map(),zoneTot=[],B0=null;
const bk=(x,z)=>Math.floor(x/BK)*10007+Math.floor(z/BK);
const inMap=(x,z)=>x>B0[0]+40&&x<B0[2]-40&&z>B0[1]+40&&z<B0[3]-40;
function place(){B0=G.D.bounds;const Z=EX.ZONES;const byZone=Z.map(()=>[]);for(const n of G.NODES)byZone[EX.zoneOfPt(n[0],n[1])].push(n);
  SEEDS=[];zoneTot=Z.map(()=>0);
  Z.forEach((z,zi)=>{const nodes=byZone[zi];const want=zi===Z.length-1?OUT:PER;if(!nodes.length)return;const r=rng(9100+zi*131);let tries=0,k=0;const mine=[];
    while(k<want&&tries++<want*60){const n=nodes[Math.floor(r()*nodes.length)];const deep=r()<0.2;const d=deep?22+r()*23:5+r()*17,a=r()*Math.PI*2;const x=n[0]+Math.cos(a)*d,zz=n[1]+Math.sin(a)*d;
      if(!inMap(x,zz)||G.buildingAt(x,zz,0)||EX.zoneOfPt(x,zz)!==zi)continue;if(mine.some(s=>Math.hypot(s.x-x,s.z-zz)<(tries>want*30?14:26)))continue;
      const kind=k%7===3?"night":k%9===5?"sleep":"day";const s={id:zi+":"+k,zi,x,z:zz,gy:G.hAt(x,zz),kind,deep,ph:r()*6.28,i:SEEDS.length+mine.length};mine.push(s);k++;}
    for(const s of mine){s.i=SEEDS.length;SEEDS.push(s);}zoneTot[zi]=mine.length;});
  buckets=new Map();for(const s of SEEDS){const b=bk(s.x,s.z);if(!buckets.has(b))buckets.set(b,[]);buckets.get(b).push(s);}
  // 골프공: 길에서 30m 넘게 떨어진 풀숲. 캠퍼스 구역 안에서만
  BALLS=[];const r=rng(1975);const nodes=G.NODES;let tries=0;const farFromPath=(x,z)=>{for(const n of nodes){const dx=n[0]-x,dz=n[1]-z;if(dx*dx+dz*dz<900)return false;}return true;};
  while(BALLS.length<GOLF&&tries++<4000){const n=nodes[Math.floor(r()*nodes.length)];const d=34+r()*40,a=r()*Math.PI*2;const x=n[0]+Math.cos(a)*d,z=n[1]+Math.sin(a)*d;
    if(!inMap(x,z)||G.buildingAt(x,z,0))continue;const zi=EX.zoneOfPt(x,z);if(zi===Z.length-1||!farFromPath(x,z))continue;if(BALLS.some(b=>Math.hypot(b.x-x,b.z-z)<160))continue;BALLS.push({id:"g"+BALLS.length,x,z,zi,n:BALLS.length+1});}
  for(const id of [...got])if(!SEEDS.some(s=>s.id===id))got.delete(id);}
const zoneGot=zi=>{let n=0;for(const s of SEEDS)if(s.zi===zi&&got.has(s.id))n++;return n;};
const isNight=()=>{const h=G.hourOf();return h>=19||h<5.5;};
const awake=s=>s.kind==="day"||(s.kind==="night"?isNight():EX.zonePct(s.zi)>=50);

/* ───────── 그리기: InstancedMesh 둘 ───────── */
let IM=null,BM=null,GM=null,dummy=null,shown=new Set(),spare=new Set();
const COL={day:0xffd75a,night:0x7fc4ff,sleep:0xff9ad0};
function build(){dummy=new T.Object3D();const hide=()=>{dummy.position.set(0,-999,0);dummy.scale.setScalar(0.0001);dummy.updateMatrix();return dummy.matrix;};
  IM=new T.InstancedMesh(new T.OctahedronGeometry(0.42,0),new T.MeshBasicMaterial({color:0xffffff}),SEEDS.length);IM.frustumCulled=false;const c=new T.Color();
  // 빛기둥: 멀리서도 눈에 띄게. 빛알과 같은 순번을 쓰는 InstancedMesh 하나(그리기 호출 +1)
  BM=new T.InstancedMesh(new T.CylinderGeometry(0.05,0.16,2.6,6,1,true),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.32,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),SEEDS.length);BM.frustumCulled=false;
  SEEDS.forEach(s=>{const h=hide();IM.setMatrixAt(s.i,h);BM.setMatrixAt(s.i,h);IM.setColorAt(s.i,c.setHex(COL[s.kind]));BM.setColorAt(s.i,c);});IM.instanceMatrix.needsUpdate=true;BM.instanceMatrix.needsUpdate=true;if(IM.instanceColor)IM.instanceColor.needsUpdate=true;if(BM.instanceColor)BM.instanceColor.needsUpdate=true;G.scene.add(IM);G.scene.add(BM);
  GM=new T.InstancedMesh(new T.SphereGeometry(0.16,8,6),new T.MeshLambertMaterial({color:0xe9e4d6}),BALLS.length||1);GM.frustumCulled=false;
  BALLS.forEach((b,i)=>{if(golfGot.has(b.id)){GM.setMatrixAt(i,hide());return;}dummy.position.set(b.x,G.hAt(b.x,b.z)+0.16,b.z);dummy.scale.setScalar(1);dummy.updateMatrix();GM.setMatrixAt(i,dummy.matrix);});GM.instanceMatrix.needsUpdate=true;G.scene.add(GM);}
function nearSeeds(P,rad){
  const r=Math.ceil(rad/BK),x=Math.floor(P.x/BK),z=Math.floor(P.z/BK),c=rad===60?local:wide;
  if(c.grid===buckets&&c.r===r&&c.x===x&&c.z===z)return c.list;
  const out=[];
  for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    const l=buckets.get((x+a)*10007+z+b);if(l)for(const s of l)out.push(s);
  }
  c.grid=buckets;c.r=r;c.x=x;c.z=z;return c.list=out;
}
// Only the candidates are static. Visibility and pickups are tested each frame.
const local={},wide={};

/* ───────── 줍기 ───────── */
const LADDER=[[10,"5,000원과 칭호 「빛을 줍는 사람」"],[25,"빛알 주머니: 걸을 때 체력 소모 5% 덜"],[50,"빛알 나침반: 60m 안에 빛알이 있으면 반짝인다"],[80,"20,000원"],[120,"나침반 바늘: 300m 안의 가장 가까운 빛알 방향"],[160,"경험치 +5%"],[200,"50,000원과 칭호 「진리는 나의 빛」"],[250,"100,000원과 칭호 「VERITAS LUX MEA」"]];
const has=n=>S.claimed.includes(n);
const ZT=["정문 수문장","중도의 반딧불이","잔디광장의 빛","버들골 이슬","공대 언덕의 별","관악사 야광","산자락 불씨","서쪽 능선의 노을","바깥 길 길잡이"];
function pick(s){got.add(s.id);const zg=zoneGot(s.zi),zt=zoneTot[s.zi];xp(s.kind==="day"?(s.deep?8:5):12,got.size%5===0?"빛알":"");snd("good");
  G.toast(`${s.kind==="night"?"🌙 밤빛알":s.kind==="sleep"?"🌸 잠든 빛알":"✨ 빛알"}, ${EX.ZONES[s.zi][0]} ${zg}/${zt}, 전체 ${got.size}/${SEEDS.length}`);
  if(zg===zt&&!S.zoneDone.includes(s.zi)){S.zoneDone.push(s.zi);pay(8000);xp(80,"구역 완성");title(ZT[s.zi]||"빛알 수집가");snd("badge");G.toast(`🎉 ${EX.ZONES[s.zi][0]}의 빛알을 전부 모았다! +8,000원`);G.post("관악당봇",`누군가 '${EX.ZONES[s.zi][0]}'의 빛알을 전부 모았습니다 ✨`);}
  const nx=LADDER.find(l=>got.size===l[0]);if(nx)G.toast(`🎁 빛알 ${nx[0]}개! 정문 앞 할아버지에게 보여 주자`);
  if(got.size%4===0)save();chip(true);}
const HOLES=["1번 홀 파4. 티샷이 훗날의 정문 쪽으로 날아갔다.","2번 홀 파3. 그린 자리에 지금은 강의동이 있다.","3번 홀 파5. 오르막이라 캐디가 한숨을 쉬었다고 한다.","4번 홀 파4. 워터 해저드가 지금의 자하연이라는 설(지어낸 말).","5번 홀 파4. 공이 숲으로 들어가 50년 뒤에 발견됐다. 지금.","6번 홀 파3. 홀인원 기록은 남아 있지 않다. 기록지가 없으니까.","7번 홀 파5. 벙커는 메웠지만 다른 벙커 소문이 생겼다.","8번 홀 파4. 페어웨이 한가운데가 지금은 잔디광장… 일지도 모른다.","9번 홀 파4. 전반 끝. 방갈로에서 쉬어 가던 자리.",
 "10번 홀 파4. 후반은 산 쪽이다. 여기부터가 진짜였다.","11번 홀 파3. 다람쥐가 공을 물어 갔다는 민원이 있었다고 치자.","12번 홀 파5. 지금 이 길로 셔틀이 다닌다.","13번 홀 파4. 내리막 장타 코스. 지금은 지각생이 뛰어 내려온다.","14번 홀 파4. 러프가 깊다. 지금도 깊다.","15번 홀 파3. 바람이 센 능선. 공대생은 이 바람을 매일 맞는다.","16번 홀 파5. 가장 긴 홀. 가장 긴 연강과 같은 거리.","17번 홀 파4. 그린 옆 연못은 사라지고 저류조가 땅 밑에 생겼다.","18번 홀 파4. 마지막 퍼트. 그리고 1975년, 학교가 왔다."];
function pickBall(b,i){golfGot.add(b.id);dummy.position.set(0,-999,0);dummy.scale.setScalar(0.0001);dummy.updateMatrix();GM.setMatrixAt(i,dummy.matrix);GM.instanceMatrix.needsUpdate=true;xp(30,"골프공");pay(3000);save();snd("badge");
  const n=golfGot.size;const show=()=>{G.cardOpen("⛳ 녹슨 골프공",`${n}/${BALLS.length}개`,`<p>풀숲에서 녹슨 골프공을 주웠다. 이 캠퍼스가 골프장이던 시절의 것이다. 흙을 닦으니 숫자가 보인다.</p><p style="border-left:3px solid var(--amber);padding-left:10px">${E(HOLES[(b.n-1)%HOLES.length])}</p><p class="note">+3,000원, 스코어카드 문구는 게임이 지어낸 농담이에요. 골프장이었다는 것만 사실.</p>`);G.act("확인",G.closeCard,true);G.act("빛알 수첩",book);};
  if($("card").hidden)show();else G.toast(`⛳ 녹슨 골프공 ${n}/${BALLS.length}`);if(n===9)title("전반 9홀");if(n===BALLS.length)title("관악 컨트리클럽 마지막 회원");}

/* ───────── 나침반 칩 ───────── */
const ARROW=["↑","↗","→","↘","↓","↙","←","↖"];let chipT=0;
function chip(force){
  const el=$("coChip");if(!el)return;
  const P=G.P;
  if(!R.started||P.inside||!$("card").hidden){if(!el.hidden)el.hidden=true;return;}
  const arrow=has(120);
  let best=null,bd=arrow?300:60;
  if(has(50))for(const s of nearSeeds(P,bd))if(!got.has(s.id)&&awake(s)){
    const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;best=s;}
  }
  if(!best){
    if(force)chipT=performance.now()+4000;
    else if(performance.now()>chipT){if(!el.hidden)el.hidden=true;return;}
  }
  if(el.hidden)el.hidden=false;
  const zi=EX.zoneOfPt(P.x,P.z);
  let txt;
  if(!best)txt=`✨ ${got.size}/${SEEDS.length}, ${EX.ZONES[zi][0]} ${zoneGot(zi)}/${zoneTot[zi]}`;
  else if(arrow){
    const a=new T.Vector3(best.x,best.gy??G.hAt(best.x,best.z),best.z).project(G.camera),m=new T.Vector3(P.x,G.hAt(P.x,P.z),P.z).project(G.camera);let d=Math.atan2((a.x-m.x)*G.camera.aspect,a.y-m.y);if(d<0)d+=Math.PI*2;const k=Math.round(d/(Math.PI/4))%8;txt=`✨ ${ARROW[k]} ${Math.round(bd)}m, ${EX.ZONES[zi][0]} ${zoneGot(zi)}/${zoneTot[zi]}`;
  }else txt=`✨ 근처에 빛알이 있다${bd<20?" (아주 가깝다)":""}, ${EX.ZONES[zi][0]} ${zoneGot(zi)}/${zoneTot[zi]}`;
  if(el._hint!==txt){el.textContent=txt;el._hint=txt;}
}

/* ───────── 프레임 ───────── */
let tickT=0,lastZone=-1,ready=false;
function hideSeed(s){dummy.position.set(0,-999,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(0.0001);dummy.updateMatrix();IM.setMatrixAt(s.i,dummy.matrix);BM.setMatrixAt(s.i,dummy.matrix);}
function frame(){if(!ready||!R.started)return;const P=G.P;const t=performance.now()/1000;
  if(P.inside){if(shown.size){for(const s of shown)hideSeed(s);shown.clear();IM.instanceMatrix.needsUpdate=true;BM.instanceMatrix.needsUpdate=true;}return;}
  const near=nearSeeds(P,60),now=spare;if(now.size)now.clear();let dirty=false;
  for(const s of near){if(got.has(s.id))continue;const d=Math.hypot(s.x-P.x,s.z-P.z);if(d>38||!awake(s))continue;
    if(d<2.6&&!P.riding){pick(s);dirty=true;hideSeed(s);continue;}
    now.add(s);const y=s.gy??G.hAt(s.x,s.z);dummy.position.set(s.x,y+0.85+Math.sin(t*2.4+s.ph)*0.16,s.z);dummy.rotation.set(0,t*1.8+s.ph,0);const pulse=1+Math.sin(t*4+s.ph)*0.12;dummy.scale.set(pulse,pulse*1.25,pulse);dummy.updateMatrix();IM.setMatrixAt(s.i,dummy.matrix);
    dummy.position.set(s.x,y+1.5,s.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,0.85+Math.sin(t*3+s.ph)*0.15,1);dummy.updateMatrix();BM.setMatrixAt(s.i,dummy.matrix);dirty=true;}
  for(const s of shown)if(!now.has(s)){hideSeed(s);dirty=true;}
  spare=shown;shown=now;if(dirty){IM.instanceMatrix.needsUpdate=true;BM.instanceMatrix.needsUpdate=true;}
  const ms=performance.now();if(ms-tickT<400)return;tickT=ms;
  if(!P.riding)BALLS.forEach((b,i)=>{if(!golfGot.has(b.id)&&Math.hypot(b.x-P.x,b.z-P.z)<2.8)pickBall(b,i);});
  const zi=EX.zoneOfPt(P.x,P.z);if(zi!==lastZone){lastZone=zi;chip(true);}else chip(false);}

/* ───────── 화면 ───────── */
function claim(n){if(has(n)||got.size<n)return;S.claimed.push(n);if(n===10){pay(5000);title("빛을 줍는 사람");}if(n===80)pay(20000);if(n===200){pay(50000);title("진리는 나의 빛");}if(n===250){pay(100000);title("VERITAS LUX MEA");G.post("관악당봇","누군가 관악의 빛알을 전부 모았습니다. 진리는 나의 빛!");}
  xp(20+n,"빛알 보상");snd("badge");save();G.toast(`🎁 빛알 ${n}개 보상을 받았다`);}
const atGate=()=>Math.hypot(G.P.x-G.GATE[0],G.P.z-G.GATE[1])<95;
function book(){const Z=EX.ZONES;const gate=atGate();
  const rows=Z.map((z,i)=>{if(!zoneTot[i])return "";const g=zoneGot(i),t=zoneTot[i];const mine=SEEDS.filter(s=>s.zi===i&&!got.has(s.id));const nN=mine.filter(s=>s.kind==="night").length,nS=mine.filter(s=>s.kind==="sleep").length,nD=mine.filter(s=>s.deep&&s.kind==="day").length;
    const left=g===t?"완성!":[nN?`밤에만 ${nN}`:"",nS?`잠든 ${nS}${EX.zonePct(i)<50?" (탐험 50% 필요)":""}`:"",nD?`깊이 숨은 ${nD}`:""].filter(Boolean).join(", ");
    return `<div>${E(z[0])} <span class="note">${g}/${t}</span><div class="bar"><i style="width:${100*g/t}%"></i></div><small class="note">${E(left||"남은 건 길가 근처")}</small></div>`;}).join("");
  G.cardOpen("✨ 빛알 수첩",`${got.size}/${SEEDS.length}, ⛳ 골프공 ${golfGot.size}/${BALLS.length}`,
   `<p>교훈 '진리는 나의 빛'의 빛이 알갱이가 되어 캠퍼스에 흩어졌다. 길에서 조금 벗어난 풀숲, 건물 뒤, 능선에 숨어 있다. 가까이 가면 저절로 줍는다.</p>
    <p class="note">✨ 노랑은 언제나, 🌙 파랑은 저녁 7시~새벽 5시 반, 🌸 분홍은 그 구역을 절반 넘게 밟아야 깨어난다</p>
    <div class="exz">${rows}</div>
    <h4 style="margin:8px 0 2px">🎁 단계 보상 <small class="note">${gate?"할아버지가 손을 내민다":"정문 앞에서 받을 수 있어요"}</small></h4><div id="coLad" style="display:grid;gap:4px"></div>
    <h4 style="margin:10px 0 2px">⛳ 녹슨 골프공</h4><p style="letter-spacing:2px;font-size:16px">${BALLS.map(b=>golfGot.has(b.id)?"⚪":"⚫").join("")}</p><p class="note">길에서 멀리 떨어진 풀숲에만 있다. 나침반에도 안 잡힌다. 가까이 가야 흰 점이 보인다.</p>`);
  for(const [n,txt] of LADDER){const d=document.createElement("button");d.type="button";d.style.textAlign="left";const done=has(n),can=got.size>=n&&!done;d.disabled=!(can&&gate);
    d.innerHTML=`${done?"✅":can?"🎁":"🔒"} <b>${n}개</b>, ${E(txt)}${can&&!gate?' <small class="note">(정문에서)</small>':""}`;d.onclick=()=>{claim(n);book();};$("coLad").appendChild(d);}
  G.act("닫기",G.closeCard,true);if(window.Explore)G.act("🧭 탐험 수첩",()=>window.Explore.book());}
function injectCSS(){const c=document.createElement("style");c.textContent=`#coChip{position:fixed;left:50%;bottom:54px;transform:translateX(-50%);z-index:30;padding:4px 11px;border-radius:99px;background:rgba(10,20,28,.8);color:#ffe9a8;font-size:12.5px;pointer-events:none;white-space:nowrap}
@media (max-width:760px){#coChip{bottom:118px}}`;document.head.appendChild(c);const d=document.createElement("div");d.id="coChip";d.hidden=true;d.className="ui-keep";document.body.appendChild(d);}
function addUI(){const btns=document.querySelector("#hud .btns");if(btns&&!$("coBtn")){const b=document.createElement("button");b.type="button";b.id="coBtn";b.textContent="✨ 빛알";b.title="빛알 수첩";b.onclick=()=>{if(ready)book();};btns.appendChild(b);}
  const GMn=window.GameMenu;if(GMn&&GMn.render&&GMn.render.char&&!GMn._collect){GMn._collect=true;const c0=GMn.render.char;GMn.render.char=body=>{c0(body);try{if(!ready)return;const d=document.createElement("div");d.className="gm-sec";
      d.innerHTML=`<h3>빛알 수집</h3><p>✨ ${got.size}/${SEEDS.length}, ⛳ ${golfGot.size}/${BALLS.length}, 완성한 구역 ${S.zoneDone.length}곳</p>`;const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-collect";b.innerHTML="✨ 빛알 수첩 열기 <small>구역별 집계, 단계 보상, 골프공</small>";b.onclick=()=>{try{GMn.close();}catch(_){}book();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("Collect menu",e);}};}
  if(!$("coBtn")||!(window.GameMenu&&window.GameMenu._collect))setTimeout(addUI,500);}
function boot(){X=window.RPGX;G=window.__g;T=window.THREE;EX=window.Explore;if(!X||!G||!T||!EX||!EX.zoneOfPt||!window.RPG||!window.RPG._||!X._story){setTimeout(boot,150);return;}
  A=window.RPG._;R=window.__rpg;try{place();build();}catch(e){console.warn("Collect build",e);return;}
  injectCSS();const bf=X.frame,bx=X.xpMul,bs=X.staRefund;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("Collect frame",e);}return r;};
  X.xpMul=()=>((bx?bx():1)||1)*(has(160)?1.05:1);X.staRefund=()=>((bs?bs():0)||0)+(has(25)?0.05:0);
  const bi=X.interact,bh=X.hint;const gateTalk=()=>R.started&&!G.P.inside&&!G.P.riding&&Math.hypot(G.P.x-G.GATE[0],G.P.z-G.GATE[1])<14&&LADDER.some(l=>got.size>=l[0]&&!has(l[0]));
  X.interact=(...a)=>{if($("card").hidden&&gateTalk()){book();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(gateTalk())return "<kbd>E</kbd> 할아버지에게 빛알 보여 주기";return bh?bh(h,...a):undefined;};
  try{X._more.TITLES.push(["co_100","빛알 백 개",()=>got.size>=100,"빛알 100개"],["co_zone3","구역 수집가",()=>S.zoneDone.length>=3,"구역 3곳의 빛알 전부"],["co_night","밤을 걷는 사람",()=>SEEDS.filter(s=>s.kind==="night"&&got.has(s.id)).length>=15,"밤빛알 15개"]);}catch(_){}
  addEventListener("beforeunload",save);ready=true;addUI();
  window.Collect={S,book,claim,get SEEDS(){return SEEDS},get BALLS(){return BALLS},got,golfGot,zoneGot,zoneTot:()=>zoneTot.slice(),frame,pick,awake,chip,LADDER,get mesh(){return IM}};}
boot();
})();

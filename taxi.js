/* 관악 택시 (taxi.js) — 어디서든 택시를 불러 원하는 곳까지 차도로 달려 준다
   X 키 또는 휴대폰 🚕 버튼 → 가까운 차도로 택시가 몇 초 만에 와서 선다 → 목적지(큰 지도, 검색, 퀘스트 목표, 즐겨찾기, 최근) 고르기
   → 택시까지 걸어가면 자동 탑승 → 차도(OSM service, residential 등, 본체 길 그래프의 차도 간선)를 따라 실제로 운전 → 길가에 내려 몇 걸음.
, 속도: 30 m/s(걷기 8, 달리기 14 m/s 규칙과 같은 기준). 길면 '빨리 감기'(남은 거리만큼 게임 시간을 넘김).
, 요금: 기본 4,800원(1.6km까지) + 131m마다 100원, 밤 22~04시 심야 할증 20%. 관악페이(P.pay, RPG._.pay)에서 차감, 모자라면 탑승 전에 안내.
     총장은 무료(👑 의전 차량).
, 타고 가는 동안 방향키, WASD, E, 🚕 버튼 → '여기서 내리기'(간 만큼만 요금).
, 본체는 바꾸지 않는다: P.riding(셔틀 전용 구조)은 쓰지 않고, 탑승 중 매 프레임 P.x/z를 택시에 붙이고(카메라가 따라옴) 그리기 직전 플레이어를 숨긴다.
     움직임 키, E, Space, 힌트 클릭, 조이스틱은 탑승 중에만 가로채 '여기서 내리기'로 쓴다.
   API window.Taxi = { riding(), call(), go(x,z,label), plan(ax,az,bx,bz) → {ok, min, fare, dist}, cancel(), state(), pickDest() } */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pk=a=>a[Math.floor(Math.random()*a.length)];
const KEY="gwanak.taxi.v1";let SV={recent:[]};try{Object.assign(SV,JSON.parse(localStorage.getItem(KEY)||"{}")||{});}catch(_){}
const saveSV=()=>{try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(_){}};
const V=30;// m/s
const CAR=t=>/trunk|primary|secondary|tertiary|residential|living|unclassified|service/.test(t);
let G=null;
// 상태: idle → coming(오는 중) → waiting(손님 기다림) → riding(운행) → leaving(떠남)
const T={st:"idle",obj:null,path:null,seg:0,u:0,x:0,z:0,yaw:0,dest:null,pickup:null,rideDist:0,fareNow:0,waitT:0,leaveT:0,ff:false};
const toast=t=>{try{G.toast(t);}catch(_){}};
const isPres=()=>{try{return !!(window.President&&President.on);}catch(_){return false;}};
const hour=()=>G.hourOf();
const night=()=>{const h=hour();return h>=22||h<4;};
function fareOf(d){if(isPres()||Cheat.free)return 0;let f=4800+Math.ceil(Math.max(0,d-1600)/131)*100;if(night())f=Math.round(f*1.2/100)*100;return f;}
const won=n=>n.toLocaleString()+"원";

/* ───────── 차도 ───────── */
let CARPTS=null;// 차도 꼭짓점 격자
function buildCar(){CARPTS=new Map();for(const r of G.D.r||[]){if(!CAR(r.t)||!r.p)continue;for(const p of r.p){const k=Math.floor(p[0]/40)+","+Math.floor(p[1]/40);if(!CARPTS.has(k))CARPTS.set(k,[]);CARPTS.get(k).push(p);}}}
function nearCarNode(x,z){let best=null,bd=1e9;for(let r=0;r<8&&!best;r++){const gx=Math.floor(x/40),gz=Math.floor(z/40);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const l=CARPTS.get((gx+i)+","+(gz+j));if(l)for(const p of l){const d=Math.hypot(p[0]-x,p[1]-z);if(d<bd){bd=d;best=p;}}}}
  if(!best)return G.nearestNode(x,z);const n=G.nearestNode(best[0],best[1]);return n;}
function route(a,b){if(a<0||b<0)return null;let p=G.astar(a,b,true);if(!p)p=G.astar(a,b,false);if(!p)return null;return p.map(i=>[G.NODES[i][0],G.NODES[i][1]]);}
const plen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;};
// 우측 통행: 진행 방향 오른쪽으로 1.8m 비켜 달린다
function laneOff(p){if(p.length<2)return p.slice();const out=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  const o=(i===0||i===p.length-1)?2.6:1.8;out.push([p[i][0]-dz*o,p[i][1]+dx*o]);}return out;}
function plan(ax,az,bx,bz){if(!G)return {ok:false};const p=route(nearCarNode(ax,az),nearCarNode(bx,bz));if(!p)return {ok:false};
  const d=plen(p)+Math.hypot(p[0][0]-ax,p[0][1]-az)*0+0;const walk=Math.hypot(p[p.length-1][0]-bx,p[p.length-1][1]-bz);
  return {ok:true,dist:Math.round(d),min:Math.round((1.2+d/(V*10)+walk/80)*G.clockRate*10)/10,fare:fareOf(d),walk:Math.round(walk)};}

/* ───────── 택시 모형 ───────── */
let MODEL=null,loading=false;
function boxTaxi(){const g=new THREE.Group();const y=new THREE.MeshLambertMaterial({color:"#f2c230"}),d=new THREE.MeshLambertMaterial({color:"#22272c"}),w=new THREE.MeshLambertMaterial({color:"#9fd0e8"});
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.8,4.3),y);body.position.y=0.75;g.add(body);const cab=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.6,2.2),w);cab.position.set(0,1.45,-0.2);g.add(cab);
  const sign=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.22,0.3),new THREE.MeshBasicMaterial({color:"#fff6c8"}));sign.position.set(0,1.86,-0.2);g.add(sign);
  for(const [x,z] of [[0.85,1.35],[-0.85,1.35],[0.85,-1.35],[-0.85,-1.35]]){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,0.26,12),d);t.rotation.z=Math.PI/2;t.position.set(x,0.36,z);g.add(t);}
  return g;}
function loadModel(){if(MODEL||loading)return;loading=true;
  const go=async()=>{
    if(!THREE.GLTFLoader){loading=false;return;}
    try{
      const loader=new THREE.GLTFLoader(),url="models/kenney/cars/taxi.json";
      const sc=window.ASSETS?.loadTaxiSource?await ASSETS.loadTaxiSource(loader,url):(await loader.loadAsync(url)).scene;
      sc.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(sc),sz=new THREE.Vector3();bb.getSize(sz);
      const len=Math.max(sz.x,sz.z)||1,s=4.4/len;const wrap=new THREE.Group();const inner=new THREE.Group();inner.add(sc);if(sz.x>sz.z)inner.rotation.y=Math.PI/2;
      const c=new THREE.Vector3();bb.getCenter(c);sc.position.set(-c.x,-bb.min.y,-c.z);inner.scale.setScalar(s);wrap.add(inner);
      wrap.traverse(o=>{if(o.isMesh)o.castShadow=true;});MODEL=wrap;
      if(T.obj&&T.obj.userData.box)swapModel();
    }catch(e){/* 다운로드 실패 시 기본 택시로 운행하고 다음 호출 때 다시 시도한다. */}
    finally{loading=false;}
  };
  if(THREE.GLTFLoader)go();else{const s=document.createElement("script");s.src="gltf-loader.js";s.onload=go;s.onerror=()=>{loading=false;};document.head.appendChild(s);}}
function makeObj(){const g=new THREE.Group();g.name="taxi";let body;if(MODEL){body=MODEL.clone(true);}else{body=boxTaxi();g.userData.box=true;}g.add(body);g.userData.body=body;
  const lab=G.makeLabel(isPres()?"👑 의전 차량":"🚕 관악 택시");lab.scale.multiplyScalar(0.45);lab.position.y=3.1;g.add(lab);g.userData.lab=lab;G.scene.add(g);return g;}
function swapModel(){const g=T.obj;if(!g||!MODEL)return;g.remove(g.userData.body);const b=MODEL.clone(true);g.add(b);g.userData.body=b;g.userData.box=false;}
function dropObj(){if(!T.obj)return;G.scene.remove(T.obj);T.obj.traverse(o=>{if(o.isSprite){o.material.map&&o.material.map.dispose();o.material.dispose();}});T.obj=null;}

/* ───────── 기사 한마디 (지어낸 대사) ───────── */
const LINES={hello:["어서 오세요, 관악 택시입니다. 어디로 모실까요?","공대 언덕이요? 걸어가면 땀 좀 나죠. 타세요!","안전벨트 매 주세요. 이 동네 오르막은 제가 잘 압니다.","오늘 셔틀 줄 길던데, 잘 부르셨어요."],
  ride:["이 길로 가면 신호가 없어서 빨라요.","옛날엔 여기가 골프장이었대요. 손님들이 그러더라고요.","중도 앞은 늘 막혀요. 시험 기간엔 더하죠.","고양이 지나가면 잠깐 서요. 여기 고양이들이 터줏대감이라.","비 오는 날엔 다들 택시 찾아요. 오늘은 운이 좋으시네.","라디오 좀 틀까요? 아, 지금 교내 방송 시간이네."],
  night:["이 시간까지 공부하셨어요? 고생 많으셨네요. 심야 할증은 이해해 주세요.","밤엔 관악산 바람이 차요. 창문 닫을게요."],
  pres:["총장님, 의전 차량 대기했습니다. 편히 모시겠습니다.","총장님, 오늘 순시 일정이 많으시네요."],
  bye:["다 왔습니다. 좋은 하루 되세요!","내리실 때 뒤에 자전거 조심하세요.","여기서 몇 걸음만 가시면 돼요.","다음에 또 불러 주세요. 관악 택시!"]};
function say(kind){const L=isPres()&&kind==="hello"?LINES.pres:kind==="hello"&&night()?LINES.night:LINES[kind];const t=pk(L);toast("🚕 기사님: "+t);return t;}

/* ───────── 부르기, 목적지 ───────── */
function call(){if(!G)return false;const P=G.P;
  if(T.st==="riding"){exitHere();return true;}
  if(P.inside){toast("건물 밖에서 택시를 부를 수 있어요");return false;}if(P.riding){toast("셔틀에서 내린 뒤에 불러 주세요");return false;}if(G.SM&&G.SM.on)return false;
  if(T.st==="coming"||T.st==="waiting"){pickDest();return true;}
  loadModel();const pn=nearCarNode(P.x,P.z);if(pn<0){toast("근처에 차도가 없어요");return false;}const pu=[G.NODES[pn][0],G.NODES[pn][1]];
  // 120~260m 떨어진 차도에서 출발
  let path=null;for(let k=0;k<14&&!path;k++){const a=Math.random()*6.28,r=120+Math.random()*140;const sn=nearCarNode(pu[0]+Math.cos(a)*r,pu[1]+Math.sin(a)*r);if(sn===pn)continue;const p=route(sn,pn);if(p&&p.length>1&&plen(p)<700)path=p;}
  if(!path)path=[[pu[0]+20,pu[1]],pu];
  T.pickup=pu;startPath(path);T.st="coming";dropObj();T.obj=makeObj();place();
  const eta=Math.max(1,Math.round(plen(path)/V));
  toast(`🚕 택시를 불렀어요. 약 ${eta}초 뒤 도착, 목적지를 골라 주세요`);try{window.__audio&&__audio.play("open");}catch(_){}
  if(!T.dest)pickDest();hud();return true;}
function startPath(p){T.path=laneOff(p);T.seg=0;T.u=0;T.x=T.path[0][0];T.z=T.path[0][1];}
function go(x,z,label){if(!G)return false;T.dest={x,z,label:label||"고른 곳"};SV.recent=[T.dest,...SV.recent.filter(r=>r.label!==T.dest.label)].slice(0,5);saveSV();
  if(T.st==="idle"||T.st==="leaving")call();else if(T.st==="riding")rideTo(T.dest);
  if(T.st==="waiting"||T.st==="coming"){const pl=plan(T.pickup[0],T.pickup[1],x,z);toast(`🚕 목적지: ${T.dest.label}${pl.ok?`, 예상 ${won(pl.fare)}, 약 ${Math.ceil(pl.min)}분`:""}`);}
  G.closeCard();hud();return true;}
function search(q){q=String(q||"").trim();if(!q)return [];if(window.President&&President.search){try{return President.search(q);}catch(_){}}
  const out=[];for(const b of G.B){if(!b.label)continue;if(b.dong===q||b.label.includes(q)){const n=G.NODES[b.door]||b.c;out.push({label:b.label,x:n[0],z:n[1],b});}if(out.length>10)break;}
  if(!out.length&&window.__net&&__net.place){const r=__net.place(q);if(r)out.push({label:q,x:r[0],z:r[1]});}return out;}
function questDest(){try{const it=window.QuestNav&&QuestNav.current&&QuestNav.current();if(!it)return null;let x=it.x,z=it.z;if((x==null||z==null)&&it.b){const n=G.NODES[it.b.door]||it.b.c;x=n[0];z=n[1];}if(x==null)return null;return {x,z,label:it.title||"퀘스트 목표"};}catch(_){return null;}}
function favs(){const out=[];try{const f=JSON.parse(localStorage.getItem("gwanak.president.v1")||"{}").fav||[];for(const v of f)if(v)out.push(v);}catch(_){}return out;}
function keyPlaces(){const out=[];const door=b=>{const n=G.NODES[b.door];return n?[n[0],n[1]]:b.c;};const add=(l,c)=>{if(c)out.push({label:l,x:c[0],z:c[1]});};
  add("정문",G.GATE);if(G.LIB)add("중앙도서관",door(G.LIB));if(G.SU)add("학생회관",door(G.SU));if(G.ADMIN)add("행정관",door(G.ADMIN));
  for(const re of [/^301/,/^302/,/관악사|기숙사/,/예술|미술관/,/경영/]){const b=G.NAMED.find(b=>re.test(b.label||b.name||""));if(b)add(b.label,door(b));}return out;}
function pickDest(){if(!G)return;const q=questDest(),F=favs(),R=SV.recent||[],K=keyPlaces();const P=G.P;
  const row=(d,i,tag)=>{const pl=plan(T.pickup?T.pickup[0]:P.x,T.pickup?T.pickup[1]:P.z,d.x,d.z);return `<button type="button" data-d="${tag}:${i}" style="display:block;width:100%;text-align:left;margin:2px 0">${E(d.label)} <small class="note">${pl.ok?`${(pl.dist/1000).toFixed(1)}km, ${pl.fare?won(pl.fare):"무료"}, ${Math.ceil(pl.min)}분`:"차도 없음"}</small></button>`;};
  G.cardOpen(isPres()?"👑 의전 차량":"🚕 관악 택시","어디로 모실까요?",`${night()?'<p class="note">🌙 심야 할증 시간(22~04시), 요금 20% 추가</p>':""}${isPres()?'<p class="note">👑 총장님은 무료로 모십니다.</p>':`<p class="note">관악페이 ${won(P.pay)}, 기본 4,800원(1.6km) + 131m마다 100원</p>`}
    <input type="search" id="tx-q" placeholder="건물, 동 번호, 장소 검색" autocomplete="off" style="width:100%;box-sizing:border-box;padding:7px 9px;border-radius:9px;border:1px solid #ffffff40;background:#101921;color:#f3ecd9;font:inherit"><div id="tx-res"></div>
    ${q?`<h4 style="margin:8px 0 2px">🧭 퀘스트 목표</h4>${row(q,0,"q")}`:""}${F.length?`<h4 style="margin:8px 0 2px">⭐ 즐겨찾기</h4>${F.map((d,i)=>row(d,i,"f")).join("")}`:""}${R.length?`<h4 style="margin:8px 0 2px">🕘 최근</h4>${R.map((d,i)=>row(d,i,"r")).join("")}`:""}
    <h4 style="margin:8px 0 2px">📍 주요 장소</h4>${K.map((d,i)=>row(d,i,"k")).join("")}`);
  const pool={q:q?[q]:[],f:F,r:R,k:K};const cb=$("cbody");
  const bind=()=>cb.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{const [t,i]=b.dataset.d.split(":");const d=pool[t][+i];if(d)go(d.x,d.z,d.label);});bind();
  const inp=$("tx-q");["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,e=>{e.stopPropagation();if(t==="keydown"&&e.key==="Escape")G.closeCard();if(t==="keydown"&&e.key==="Enter"){const f=$("tx-res").querySelector("button");f&&f.click();}}));
  inp.oninput=()=>{pool.s=search(inp.value);$("tx-res").innerHTML=pool.s.map((d,i)=>row(d,i,"s")).join("")||(inp.value.trim()?'<span class="note">못 찾았어요</span>':"");bind();};
  G.act("🗺️ 지도에서 고르기",()=>{G.closeCard();try{__ui.openMap();toast("지도에서 건물이나 빈 곳을 누르고 '🚕 택시로'");}catch(_){}},true);
  if(T.st==="coming"||T.st==="waiting")G.act("택시 취소",()=>{cancel();G.closeCard();});G.act("닫기",G.closeCard);}
function cancel(){if(T.st==="riding"){exitHere();return;}if(T.st==="coming"||T.st==="waiting"){toast("택시를 취소했어요");leave();}}

/* ───────── 탑승, 운행, 하차 ───────── */
function board(){const P=G.P;if(!T.dest){toast("목적지를 먼저 골라 주세요");pickDest();return;}
  const pl=plan(T.x,T.z,T.dest.x,T.dest.z);if(!pl.ok){toast("거기까지 가는 차도를 못 찾았어요");return;}
  if(Cheat.need(pl.fare)>P.pay){toast(`관악페이가 모자라요 (예상 ${won(pl.fare)}, 가진 돈 ${won(P.pay)})`);G.cardOpen("🚕 요금이 모자라요","관악페이 "+won(P.pay),`<p>예상 요금은 ${won(pl.fare)}이에요. 가까운 곳으로 바꾸거나 셔틀을 타 보세요.</p>`);G.act("목적지 바꾸기",pickDest,true);G.act("택시 보내기",()=>{G.closeCard();cancel();});return;}
  if(P.mt){P.mt=null;P.route=[];}
  T.rideDist=0;T.fareNow=0;P.mtB=null;
  T.st="riding";rideTo(T.dest);say("hello");hud();}
function rideTo(d){const p=route(nearCarNode(T.x,T.z),nearCarNode(d.x,d.z));if(!p){toast("길을 못 찾았어요");exitHere();return;}p.unshift([T.x,T.z]);startPath(p);T.lineT=8;}
function exitHere(arrived){const P=G.P;if(T.st!=="riding")return;T.st="exiting";
  const f=G.freeSpot(T.x,T.z,T.x+1,T.z);P.x=f[0];P.z=f[1];
  const fare=fareOf(T.rideDist);if(fare>0){try{if(window.RPG&&RPG._&&RPG._.pay)RPG._.pay(-fare);else P.pay-=fare;}catch(_){P.pay-=fare;}}
  G.markSide&&G.markSide();
  toast(arrived?`🚕 ${T.dest?T.dest.label:""} 도착, ${fare?won(fare):"👑 무료"} (${(T.rideDist/1000).toFixed(1)}km)`:`🚕 여기서 내렸어요, ${fare?won(fare):"👑 무료"}`);setTimeout(()=>say("bye"),900);
  if(arrived&&T.dest&&Math.hypot(T.dest.x-P.x,T.dest.z-P.z)>4){const b=G.buildingAt(T.dest.x,T.dest.z,6);G.walkTo(T.dest.x,T.dest.z,b||null);}
  try{if(window.RPG&&RPG._&&RPG._.R&&RPG._.R.cnt)RPG._.R.cnt.taxi=(RPG._.R.cnt.taxi||0)+1;}catch(_){}
  T.dest=null;leave();hud();}
function leave(){T.st="leaving";T.leaveT=6;const P=G.P;// 앞으로 쭉 가다가 사라진다
  const a=T.yaw;const p=[[T.x,T.z],[T.x+Math.sin(a)*120,T.z+Math.cos(a)*120]];T.path=p;T.seg=0;T.u=0;hud();}
function fastForward(){if(T.st!=="riding"||!T.path)return;let rem=0;for(let i=T.seg;i<T.path.length-1;i++)rem+=Math.hypot(T.path[i+1][0]-T.path[i][0],T.path[i+1][1]-T.path[i][1]);rem-=T.u;
  const min=Math.max(0,rem/(V*60/10));try{G.skipMinutes(min);}catch(_){}T.rideDist+=rem;const e=T.path[T.path.length-1];T.x=e[0];T.z=e[1];T.seg=T.path.length-1;T.u=0;arrive();}
function arrive(){if(T.st==="coming"){T.st="waiting";T.waitT=0;toast("🚕 택시가 도착했어요! 가까이 가면 탑승 (X로 바로 타기)");const P=G.P;if(Math.hypot(T.x-P.x,T.z-P.z)>6&&!P.mt)G.walkTo(T.x,T.z,null);hud();}
  else if(T.st==="riding")exitHere(true);else if(T.st==="leaving"){dropObj();T.st="idle";hud();}}
// 길 따라 거리 s만큼 전진
function advance(s){while(s>1e-6&&T.path&&T.seg<T.path.length-1){const a=T.path[T.seg],b=T.path[T.seg+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const left=L-T.u;
    if(s<left){T.u+=s;if(T.st==="riding")T.rideDist+=s;s=0;}else{s-=left;if(T.st==="riding")T.rideDist+=left;T.seg++;T.u=0;}}
  if(!T.path)return true;if(T.seg>=T.path.length-1){const e=T.path[T.path.length-1];T.x=e[0];T.z=e[1];return true;}
  const a=T.path[T.seg],b=T.path[T.seg+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;T.x=a[0]+(b[0]-a[0])*T.u/L;T.z=a[1]+(b[1]-a[1])*T.u/L;const ty=Math.atan2(b[0]-a[0],b[1]-a[1]);let d=ty-T.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;T.yaw+=d*0.25;return false;}
function place(){if(!T.obj)return;
  // 언덕 자세: 앞뒤, 좌우 바퀴 높이로 차 전체를 기울이고 도로 메시와 같은 높이에 붙인다(vehicle-pose.js). 없으면 예전처럼 앞뒤만
  if(window.VehPose){VehPose.pose(T.obj,T.x,T.z,T.yaw,VehPose.TAXI);if(T.obj.userData.body)T.obj.userData.body.rotation.x=0;return;}
  T.obj.position.set(T.x,G.hAt(T.x,T.z),T.z);T.obj.rotation.y=T.yaw;
  const f=2,h1=G.hAt(T.x+Math.sin(T.yaw)*f,T.z+Math.cos(T.yaw)*f),h0=G.hAt(T.x-Math.sin(T.yaw)*f,T.z-Math.cos(T.yaw)*f);if(T.obj.userData.body)T.obj.userData.body.rotation.x=-Math.atan2(h1-h0,2*f);}
function frame(rdt){if(!G||T.st==="idle"||G.speed<=0)return;const P=G.P;
  if(T.st==="coming"||T.st==="riding"||T.st==="leaving"){// 출발, 정차 때 천천히
    let v=V;if(T.st==="riding"&&T.path){const e=T.path[T.path.length-1];const dl=Math.hypot(e[0]-T.x,e[1]-T.z);if(dl<25)v*=Math.max(0.35,dl/25);}
    if(window.VehPose&&T.obj)v*=VehPose.mul(T.obj);// 오르막은 조금 느리게, 내리막은 조금 빠르게
    const done=advance(v*rdt);if(done)arrive();
    if(T.st==="leaving"){T.leaveT-=rdt;if(T.leaveT<=0){dropObj();T.st="idle";hud();}}}
  if(T.st==="waiting"){T.waitT+=rdt;const d=Math.hypot(T.x-P.x,T.z-P.z);if(d<7&&!P.inside&&!P.riding){if(T.dest)board();else if(!T.asked){T.asked=true;pickDest();}}
    if(T.waitT>180){toast("🚕 택시가 기다리다 떠났어요");leave();}}
  if(T.st==="riding"){if(P.inside||P.riding){T.st="leaving";leave();}else{P.mt=null;P.route=[];P.x=T.x;P.z=T.z;P.yaw=T.yaw;}
    T.lineT=(T.lineT||8)-rdt;if(T.lineT<=0){T.lineT=14+Math.random()*10;say("ride");}}
  place();hudTick(rdt);}

/* ───────── 화면 ───────── */
function css(){if($("tx-css"))return;const s=document.createElement("style");s.id="tx-css";s.textContent=`
#tx-hud{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;gap:8px;align-items:center;padding:6px 10px;font-size:13px;box-shadow:0 6px 20px #0007;border:1px solid #f2c23080;max-width:94vw;flex-wrap:wrap;justify-content:center}
#tx-hud b{color:#f2c230}#tx-hud button{font-size:12.5px;padding:4px 9px}
#tx-btn{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(252px + env(safe-area-inset-bottom,0px));display:none;width:48px;height:48px;border-radius:50%;font-size:22px;padding:0;background:#1b2733b3;border:1px solid #f2c23099;z-index:3;box-shadow:0 4px 12px #0005}
body.touch #tx-btn{display:block}#tx-btn.on{background:#f2c230}
body.smash #tx-btn,body.smash #tx-hud,body.ui-typing #tx-btn{display:none!important}body.ui-clean #tx-hud{opacity:.8}`;document.head.appendChild(s);}
function buildUI(){css();const b=document.createElement("button");b.type="button";b.id="tx-btn";b.textContent="🚕";b.setAttribute("aria-label","택시 부르기");b.onclick=()=>call();document.body.appendChild(b);
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,400);return;}if($("txHudBtn"))return;const x=document.createElement("button");x.type="button";x.id="txHudBtn";x.textContent="🚕 택시";x.title="택시 부르기 (X)";x.onclick=()=>call();btns.appendChild(x);};add();}
let hudKey="",hudAcc=0;
function hud(){let el=$("tx-hud");const P=G&&G.P;if(T.st==="idle"){if(el)el.hidden=true;$("tx-btn")&&$("tx-btn").classList.remove("on");return;}css();
  if(!el){el=document.createElement("div");el.id="tx-hud";el.className="panel";el.setAttribute("aria-live","polite");document.body.appendChild(el);el.addEventListener("click",e=>{const a=e.target.closest("[data-t]");if(!a)return;const k=a.dataset.t;if(k==="ff")fastForward();else if(k==="exit")exitHere();else if(k==="dest")pickDest();else if(k==="cancel")cancel();else if(k==="board"){if(Math.hypot(T.x-P.x,T.z-P.z)<45){G.P.x=T.x;G.P.z=T.z;board();}else toast("택시가 너무 멀어요. 가까이 가 주세요");}});}
  $("tx-btn")&&$("tx-btn").classList.toggle("on",T.st!=="leaving");
  let h="";const d=T.dest;
  if(T.st==="coming"){const rem=T.path?plen(T.path.slice(T.seg))-T.u:0;h=`<span>🚕 택시 오는 중, ${Math.max(1,Math.round(rem/V))}초</span><span>${d?"→ <b>"+E(d.label)+"</b>":"목적지 미정"}</span><button type="button" data-t="dest">목적지</button><button type="button" data-t="cancel">취소</button>`;}
  else if(T.st==="waiting"){const dd=Math.round(Math.hypot(T.x-P.x,T.z-P.z));h=`<span>🚕 택시가 ${dd}m 앞에서 기다려요</span><span>${d?"→ <b>"+E(d.label)+"</b>":"목적지 미정"}</span><button type="button" data-t="board" class="pri">바로 타기</button><button type="button" data-t="dest">목적지</button><button type="button" data-t="cancel">취소</button>`;}
  else if(T.st==="riding"){let rem=0;if(T.path){for(let i=T.seg;i<T.path.length-1;i++)rem+=Math.hypot(T.path[i+1][0]-T.path[i][0],T.path[i+1][1]-T.path[i][1]);rem-=T.u;}
    h=`<span>${isPres()?"👑 의전 차량":"🚕"} → <b>${E(d?d.label:"")}</b></span><span>남은 ${rem<1000?Math.round(rem)+"m":(rem/1000).toFixed(1)+"km"}</span><span>${isPres()?"무료":won(fareOf(T.rideDist))}${night()?" 🌙":""}</span><button type="button" data-t="ff">⏩ 빨리 감기</button><button type="button" data-t="exit">여기서 내리기</button>`;}
  else if(T.st==="leaving"){el.hidden=true;return;}
  if(h!==hudKey){hudKey=h;el.innerHTML=h;}el.hidden=false;}
function hudTick(rdt){hudAcc+=rdt;if(hudAcc>0.4){hudAcc=0;hud();}}

/* 큰 지도: '🚕 택시로' 버튼 (건물, 빈 곳, 이벤트 패널 모두) */
function mapWatch(){const add=()=>{const pk2=$("ui-pick");if(!pk2)return;const goB=pk2.querySelector("#ui-go");const acts=goB&&goB.parentNode;if(!acts||acts.querySelector("#tx-go"))return;
    const b=document.createElement("button");b.type="button";b.id="tx-go";b.textContent="🚕 택시로";b.style.cssText="border-color:#f2c230";
    b.onclick=()=>{if(window.Move&&Move.interceptNextWalk){Move.interceptNextWalk((x,z,bb)=>{go(x,z,(bb&&bb.label)||"지도에서 고른 곳");});goB.click();}else{const q=window.Move&&Move.lastPick;if(q)go(q.x,q.z,"지도에서 고른 곳");}try{__ui.closeMap();}catch(_){}};
    acts.insertBefore(b,goB.nextSibling);};
  const watch=()=>{const pk2=$("ui-pick");if(!pk2){setTimeout(watch,800);return;}new MutationObserver(add).observe(pk2,{childList:true,subtree:true});add();};watch();}

/* 입력: X 부르기, 탑승 중 방향키, E, Space, 힌트 누르기 = 여기서 내리기 */
addEventListener("keydown",e=>{if(!G)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;const k=(e.key||"").toLowerCase();
  if(T.st==="riding"&&(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","e"," "].includes(k))){e.stopPropagation();e.preventDefault();if(!e.repeat)exitHere();return;}
  if(k==="x"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){if((window.GameMenu&&GameMenu.isOpen)||$("gm-pause")||$("gm-title"))return;if(G.SM&&G.SM.on)return;
    if(T.st==="waiting"&&Math.hypot(T.x-G.P.x,T.z-G.P.z)<45){G.P.x=T.x;G.P.z=T.z;board();}else call();}},true);
document.addEventListener("click",e=>{if(T.st!=="riding")return;if(e.target&&e.target.closest&&e.target.closest("#hint")){e.stopPropagation();e.preventDefault();exitHere();}},true);
document.addEventListener("pointerdown",e=>{if(T.st==="riding"&&e.target&&e.target.closest&&e.target.closest("#joy")){exitHere();}},true);

/* 훅: 프레임, 힌트(탑승 중 문구) */
const MINE={frame(rdt){try{frame(rdt);}catch(e){console.warn("Taxi frame",e);}},
  hint(h){if(T.st==="riding")return `🚕 택시 이동 중, 방향키, <kbd>E</kbd>로 여기서 내리기`;if(T.st==="waiting"&&!G.P.riding)return h||`🚕 택시가 기다려요, 다가가거나 <kbd>X</kbd>로 바로 타기`;return undefined;}};
const prevD=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prevD&&prevD.get?prevD.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    if(k==="hint"){const h=r!==undefined?r:a[0];let r2;try{r2=mine(h);}catch(e){}return r2!==undefined?r2:r;}
    let r2;try{r2=mine(...a);}catch(e){console.warn("Taxi "+k,e);}return r!==undefined?r:r2;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prevD&&prevD.set)prevD.set(v);else baseVal=v||{};}});}catch(e){window.RPG=px;}

function init(g){G=g;buildCar();buildUI();mapWatch();
  // 위치 표시: 본체가 '셔틀 안'이라고 쓰면 택시 안으로 바꾼다
  const lbl=()=>isPres()?"👑 의전 차량 안":"🚕 택시 안";const w=$("where");if(w)new MutationObserver(()=>{if(T.st==="riding"&&w.textContent!==lbl())w.textContent=lbl();}).observe(w,{childList:true,characterData:true,subtree:true});
  // 탑승 중에는 그리기 직전에 플레이어를 숨긴다(본체 P.riding은 셔틀 전용이라 쓰지 않음)
  const r=G.renderer;if(r&&!r.__txHook){r.__txHook=1;const orig=r.render.bind(r);r.render=function(sc,cam){if(T.st==="riding"&&G.P.obj)G.P.obj.visible=false;return orig(sc,cam);};}
}
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.D&&g.astar&&g.NODES&&g.scene&&window.THREE){clearInterval(wait);init(g);}},250);

window.Taxi={obj:()=>T.obj,riding:()=>T.st==="riding",call,go,plan,cancel,pickDest,fastForward,exit:()=>exitHere(),state:()=>({st:T.st,x:T.x,z:T.z,dest:T.dest,rideDist:Math.round(T.rideDist),fare:fareOf(T.rideDist),model:!!(T.obj&&!T.obj.userData.box)}),fareOf};
})();

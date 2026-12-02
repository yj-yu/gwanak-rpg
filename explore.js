/* 관악 탐험 (explore.js, window.Explore). rpg-goals.js 다음에 로드한다.
   걸어 다닐 이유를 만드는 층. tour.js(명소 스탬프, 코스, 사진), legends.js(전설, 이스터에그), rpg-story(반짝이 보물)와 겹치지 않는 것만 넣었다.
   - 안개 지도: 캠퍼스를 60m 칸으로 나눠 밟은 칸이 밝아진다. 구역 8곳마다 탐험률, 구역, 전체 보상.
   - 전망 포인트 6곳: 길 위에서 가장 높은 자리들. 오르면 둘레 260m의 안개가 한꺼번에 걷히고, 돌탑 쌓기를 할 수 있다.
   - 시간의 조각 14개: 캠퍼스 역사 한 줄이 적힌 조각이 관련 장소 근처에 묻혀 있다. 가까이 가면 탐지기 신호가 세진다(방향은 안 알려 준다).
   - 해태 물길: 작은 해태 석상 6개. 찾은 석상끼리는 물길을 타고 바로 오간다(이 게임의 빠른 이동). 실제 시설이 아니라 설화 속 해태를 빌린 장치다.
   - 보물 쪽지: 하루 한 장. 동 번호 셈 문제를 풀어 건물 세 곳을 찾아가면 보물이 나온다. 화살표는 없다(힌트를 쓰면 보상 절반).
   - 놀이: 전망 포인트의 돌탑 쌓기(박자 맞추기), 버들골 네잎클로버 찾기.
   - 탐험 등급 7단계와 칭호.
   역사 문장은 프로젝트 소스북과 전설 팩에서 출처를 확인한 사실만 다시 썼다(1975 종합화, 1977 정문, 2006 채색, 1993 합격자 발표, 1998 오작교 사진,
   2003 농생대 이전, 2004, 2024 야구부, 2011 저류조, 2015 천원의 아침, 2021 수영장 철거, 2022 잔디광장, 2025 종합화 50주년, 2026 개교 80주년).
   진행은 localStorage "gwanak-explore-v1"에 남아 판을 넘어 이어진다(서버 저장에도 함께 실린다). */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-explore-v1",CELL=60;
let G=null,A=null,R=null,X=null,T=null;
const S=Object.assign({cells:[],vista:[],frag:[],hae:[],hunts:0,hunt:null,huntDay:-9,tower:0,clover:0,cloverDay:-9,rank:0,zoneDone:[],totalDone:[]},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const cellSet=new Set(S.cells);let saveT=0;
const save=()=>{try{S.cells=[...cellSet];localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
window.__explore=S;
const xp=(n,why)=>{try{A.xp(n,why);}catch(_){}};const pay=n=>{try{A.pay(n);}catch(_){G.P.pay+=n;}};
const title=t=>{try{X._story.giveTitle(t);}catch(_){}};

/* ───────── 위치 도우미 ───────── */
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const door=b=>b?(G.NODES[b.door]?[G.NODES[b.door][0],G.NODES[b.door][1]]:[b.c[0],b.c[1]]):null;
const area=n=>{const a=(G.D.a||[]).find(a=>a.n===n);return a?cen(a.p):null;};
const dong=d=>{const b=G.BYDONG.get(d);return b?door(b):null;};
const near=(c,r)=>!!c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<r;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
/* anchor 둘레 lo~hi m 안의 길 노드 하나를 id로 정해 고른다: 늘 같은 자리, 길에서 닿는 자리 */
function hideNear(anchor,id,lo,hi){if(!anchor)return null;const c=[];for(const n of G.NODES){const d=Math.hypot(n[0]-anchor[0],n[1]-anchor[1]);if(d>=lo&&d<=hi)c.push(n);}
  if(!c.length)return G.freeSpot(anchor[0],anchor[1],anchor[0]+1,anchor[1]+1);const n=c[hash(id)%c.length];const f=G.freeSpot(n[0]+1.5,n[1]+1.5,n[0],n[1]);return [f[0],f[1]];}

/* ───────── 안개 지도 ───────── */
let X0=0,Z0=0,NX=1,NZ=1,reach=new Map(),ZONES=[],zoneTot=[];
const ck=(ix,iz)=>ix*1000+iz;
const cellOf=(x,z)=>[Math.floor((x-X0)/CELL),Math.floor((z-Z0)/CELL)];
function buildGrid(){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const n of G.NODES){if(n[0]<x0)x0=n[0];if(n[0]>x1)x1=n[0];if(n[1]<z0)z0=n[1];if(n[1]>z1)z1=n[1];}
  X0=Math.floor(x0/CELL)*CELL;Z0=Math.floor(z0/CELL)*CELL;NX=Math.ceil((x1-X0)/CELL)+1;NZ=Math.ceil((z1-Z0)/CELL)+1;
  const mt=G.poiBy(/^관악산$/);
  ZONES=[["정문, 샤로수길 쪽",[G.GATE[0],G.GATE[1]]],["중앙도서관, 자하연",door(G.LIB)],["행정관, 잔디광장",door(G.ADMIN)],["버들골",G.BUDLE?cen(G.BUDLE.p):null],
    ["공대 언덕",dong("301")||door(G.LABS[0])],["관악사",door(G.DORMS[0])],["관악산 입구",mt?[mt.c[0],mt.c[1]]:null],["농생대, 서쪽 능선",dong("200")]].filter(z=>z[1]);
  ZONES.push(["캠퍼스 바깥 길",null]);zoneTot=ZONES.map(()=>0);reach=new Map();
  for(const n of G.NODES){const [ix,iz]=cellOf(n[0],n[1]);const k=ck(ix,iz);if(reach.has(k))continue;const cx=X0+(ix+.5)*CELL,cz=Z0+(iz+.5)*CELL;let best=ZONES.length-1,bd=520;
    for(let i=0;i<ZONES.length-1;i++){const d=Math.hypot(cx-ZONES[i][1][0],cz-ZONES[i][1][1]);if(d<bd){bd=d;best=i;}}reach.set(k,best);zoneTot[best]++;}
  for(const k of [...cellSet])if(!reach.has(k))cellSet.delete(k);}
function zoneOfPt(x,z){let best=ZONES.length-1,bd=520;for(let i=0;i<ZONES.length-1;i++){const d=Math.hypot(x-ZONES[i][1][0],z-ZONES[i][1][1]);if(d<bd){bd=d;best=i;}}return best;}
const zonePct=i=>{const g=zoneGot();return zoneTot[i]?100*g[i]/zoneTot[i]:0;};
const zoneGot=()=>{const g=ZONES.map(()=>0);for(const k of cellSet){const z=reach.get(k);if(z!=null)g[z]++;}return g;};
/* 전체 탐험률은 캠퍼스 구역만 센다. 마지막 구역(캠퍼스 바깥 길)은 덤 */
const totalPct=()=>{const g=zoneGot();let a=0,b=0;for(let i=0;i<ZONES.length-1;i++){a+=g[i];b+=zoneTot[i];}return b?100*a/b:0;};
function reveal(x,z,rad){let add=0;const r=Math.ceil(rad/CELL);const [ix,iz]=cellOf(x,z);for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const k=ck(ix+a,iz+b);if(!reach.has(k)||cellSet.has(k))continue;
    if(Math.hypot(a,b)*CELL<=rad+1){cellSet.add(k);add++;}}return add;}
function fogRewards(){const got=zoneGot();ZONES.forEach((z,i)=>{if(!zoneTot[i])return;const p=100*got[i]/zoneTot[i];for(const th of [50,100]){const id=i+":"+th;if(p>=th&&!S.zoneDone.includes(id)){S.zoneDone.push(id);const m=th===100?8000:3000;pay(m);xp(th===100?60:25,"탐험");
      G.toast(`🗺️ ${z[0]} 탐험 ${th}%, +${m.toLocaleString()}원`);if(th===100)G.post("관악당봇",`누군가 '${z[0]}'의 길을 전부 밟았습니다`);}}});
  const tp=totalPct();for(const th of [25,50,75,100])if(tp>=th&&!S.totalDone.includes(th)){S.totalDone.push(th);pay(th*200);xp(th,"탐험");G.toast(`🧭 관악 전체 탐험 ${th}% 달성! +${(th*200).toLocaleString()}원`);if(th===100)title("걸어 다니는 지도");}}

/* ───────── 전망 포인트 ───────── */
let VISTA=[];
function buildVista(){const c=G.JAHA?cen(G.JAHA.p):[0,0];const ns=G.NODES.map(n=>[n[0],n[1],G.hAt(n[0],n[1])]).filter(n=>Math.hypot(n[0]-c[0],n[1]-c[1])<1700&&!G.buildingAt(n[0],n[1],0)).sort((a,b)=>b[2]-a[2]);
  VISTA=[];for(const n of ns){if(VISTA.length>=6)break;if(VISTA.some(v=>Math.hypot(v.c[0]-n[0],v.c[1]-n[1])<380))continue;
    let nm=null,bd=230;for(const b of G.NAMED){const d=Math.hypot(b.c[0]-n[0],b.c[1]-n[1]);if(d<bd){bd=d;nm=b.label;}}
    VISTA.push({id:"v"+VISTA.length,c:[n[0],n[1]],alt:Math.round(n[2]+G.BASE),name:nm?nm.replace(/^\S+동\s*/,"")+" 쪽 전망":"이름 없는 능선 전망"});}}

/* ───────── 시간의 조각 ───────── */
const FRAG=[
 ["1975","버들골 숲 가장자리",()=>G.BUDLE?cen(G.BUDLE.p):null,"1975년, 흩어져 있던 단과대들이 관악으로 모였다. 그 전에 이 땅은 골프장이었다. 숲에서 녹슨 골프공이 나오는 이유다."],
 ["1977","정문 근처",()=>[G.GATE[0],G.GATE[1]],"1977년에 세운 정문은 '샤'가 아니라 ㄱ, ㅅ, ㄷ이다. 처음엔 황토색이었고, 개교 60주년이던 2006년에 은회색으로 칠하고 불을 달았다."],
 ["1993","대운동장 둘레",()=>area("대운동장"),"1993년에 전화 통지로 바뀌기 전까지, 합격자 명단은 대운동장 게시판에 붙었다. 그 앞이 웃고 우는 자리였다."],
 ["1998","자하연 물가",()=>G.JAHA?cen(G.JAHA.p):null,"1998년 사진에는 자하연을 건너는 오작교가 찍혀 있다. 지금은 없다. 2026년 예술주간에 학생들이 실뭉치로 그 자리에 다리를 다시 이었다."],
 ["2003","농생대 근처",()=>dong("200"),"2003년 가을, 수원에 있던 농업생명과학대학이 관악으로 옮겨 왔다. 캠퍼스 서쪽 능선의 큰 건물이 그때 생겼다."],
 ["2004","테니스장 옆",()=>area("테니스장 1-3")||area("대운동장"),"2004년 9월, 야구부가 199연패 끝에 첫 승을 거뒀다. 2 대 0 완봉승이었다."],
 ["2011","공대폭포 근처",()=>area("공대폭포")||dong("301"),"2011년 도림천이 넘친 뒤, 버들골 아래 2만 톤과 공대폭포 아래 5천 톤짜리 빗물 저류조가 생겼다. 큰비가 오면 관악산 물을 여기 가둔다."],
 ["2015","학생회관 둘레",()=>door(G.SU),"2015년 6월, 학생회관 식당이 아침밥을 천 원에 내놓기 시작했다. 기부금으로 굴러가는 식사다."],
 ["2021","공대 뒤 산자락",()=>dong("302")||dong("301"),"골프장 시절부터 있던 야외 수영장은 1990년대 초 문을 닫고 그래피티 벽으로 유명해졌다가, 2021년에 철거되어 공원이 됐다."],
 ["2022","잔디광장 가장자리",()=>door(G.ADMIN),"행정관 앞 잔디는 한때 밟으면 안 되는 '총장잔디'였다. 2022년에 고쳐서 누구나 쉬는 잔디광장이 됐다."],
 ["2024","대운동장 반대편",()=>{const a=area("대운동장");return a?[a[0]+60,a[1]-60]:null;},"2024년 4월, 야구부가 20년 만에 두 번째 승리를 거뒀다. 9 대 2, 7회 콜드게임. 두 번 이기는 동안 400번 넘게 졌다."],
 ["2025","중앙도서관 둘레",()=>door(G.LIB),"2025년은 관악으로 모인 지 50년이 되는 해였다. '종합화 50주년'이라고 불렀다."],
 ["2026","정문 예술 공원",()=>area("서울대 정문 예술 공원")||[G.GATE[0]+40,G.GATE[1]+40],"2026년은 개교 80주년. 잔디광장에는 'SNU 80' 조형물이 섰고, 가을 축제 이름은 LUMINES였다."],
 ["기숙사","관악사 언덕",()=>door(G.DORMS[0]),"관악사 언덕은 날마다 오르는 유산소 운동이다. 심야 셔틀 막차는 새벽 2시. 놓치면 걸어야 한다."]];
let FR=[];
function buildFrag(){FR=FRAG.map(([y,where,f,txt],i)=>{let a=null;try{a=f();}catch(_){}const c=hideNear(a,"frag"+y,35,95);return c?{id:"f"+i,y,where,txt,c}:null;}).filter(Boolean);}

/* ───────── 해태 물길 (빠른 이동) ───────── */
const HAE=[["정문 해태",()=>[G.GATE[0],G.GATE[1]]],["자하연 해태",()=>G.JAHA?cen(G.JAHA.p):null],["버들골 해태",()=>G.BUDLE?cen(G.BUDLE.p):null],["공대폭포 해태",()=>area("공대폭포")||dong("301")],["관악사 해태",()=>door(G.DORMS[0])],["관악산 입구 해태",()=>{const p=G.poiBy(/^관악산$/);return p?[p.c[0],p.c[1]]:null;}]];
let HA=[];
function buildHae(){HA=HAE.map(([n,f],i)=>{let a=null;try{a=f();}catch(_){}const c=hideNear(a,"hae"+i,18,55);return c?{id:"h"+i,n,c}:null;}).filter(Boolean);}

/* ───────── 3D 표식 ───────── */
const meshes=[];
function mk(geo,color,x,y,z,em){const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,emissive:em||0x000000}));m.position.set(x,y,z);return m;}
let HGEO=null,HMAT=null;const SH={};
function haeMat(){return HMAT||(HMAT=new T.MeshLambertMaterial({vertexColors:true}));}
function haeGeo(){if(HGEO)return HGEO;const parts=[[new T.BoxGeometry(0.9,0.4,0.9),0x8d8d86,0,0.2,0],[new T.SphereGeometry(0.42,10,8),0xa6a69c,0,0.75,0],[new T.SphereGeometry(0.28,10,8),0xb5b5aa,0,1.2,0.22],
    [new T.SphereGeometry(0.06,6,6),0x3f8fe0,-0.1,1.27,0.46],[new T.SphereGeometry(0.06,6,6),0x3f8fe0,0.1,1.27,0.46]];
  const qs=parts.map(([g,c,x,y,z])=>{const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();q.translate(x,y,z);return [q,new T.Color(c)];});
  const n=qs.reduce((a,[q])=>a+q.attributes.position.count,0),pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
  for(const [q,c] of qs){const k=q.attributes.position.count;pos.set(q.attributes.position.array,o*3);nor.set(q.attributes.normal.array,o*3);for(let i=0;i<k;i++){col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b;}o+=k;q.dispose();}
  HGEO=new T.BufferGeometry();HGEO.setAttribute("position",new T.BufferAttribute(pos,3));HGEO.setAttribute("normal",new T.BufferAttribute(nor,3));HGEO.setAttribute("color",new T.BufferAttribute(col,3));HGEO.computeBoundingSphere();return HGEO;}
function buildMeshes(){for(const m of meshes)G.scene.remove(m);meshes.length=0;
  // 전망 깃발: 깃대, 깃발 모양과 재질을 모두 공유(재질은 못 찾음/찾음 둘). 예전엔 깃발마다 모양 2, 재질 2를 새로 만들었다
  if(!SH.pole){SH.pole=new T.CylinderGeometry(0.07,0.07,5,6);SH.poleM=new T.MeshLambertMaterial({color:0xd9d2c0});SH.flag=new T.BoxGeometry(1.3,0.7,0.05);SH.flagM=new T.MeshLambertMaterial({color:0xf0b33a});SH.flagM2=new T.MeshLambertMaterial({color:0x5fd0b8});SH.frag=new T.OctahedronGeometry(0.32);SH.fragM=new T.MeshLambertMaterial({color:0xf5c451,emissive:0x8a6a10});}
  for(const v of VISTA){const y=G.hAt(v.c[0],v.c[1]);const g=new T.Group();const pole=new T.Mesh(SH.pole,SH.poleM);pole.position.y=2.5;g.add(pole);const f=new T.Mesh(SH.flag,SH.flagM);f.position.set(0.7,4.6,0);g.add(f);g.position.set(v.c[0],y,v.c[1]);g.userData={k:"vista",id:v.id,flag:f};G.scene.add(g);meshes.push(g);}
  // 해태: 받침, 몸, 머리, 두 눈을 정점색 메시 하나로(석상마다 그리기 1번, 예전 5번). 모양과 색은 그대로, 눈은 발광 대신 밝은 파랑
  const hg=haeGeo(),hm=haeMat();
  for(const h of HA){const y=G.hAt(h.c[0],h.c[1]);const g=new T.Mesh(hg,hm);g.position.set(h.c[0],y,h.c[1]);g.userData={k:"hae",id:h.id};G.scene.add(g);meshes.push(g);}
  for(const f of FR){const y=G.hAt(f.c[0],f.c[1]);const m=new T.Mesh(SH.frag,SH.fragM);m.position.set(f.c[0],y+0.6,f.c[1]);m.userData={k:"frag",id:f.id,f,gy:y};m.visible=false;G.scene.add(m);meshes.push(m);}}
function animate(t){for(const m of meshes){const u=m.userData;if(u.k==="frag"){const f=u.f;if(m.visible){m.rotation.y=t*2;m.position.y=u.gy+0.6+Math.sin(t*3)*0.12;}}
    else if(u.k==="vista"&&m.visible){u.flag.rotation.y=Math.sin(t*2)*0.25;const fm=S.vista.includes(u.id)?SH.flagM2:SH.flagM;if(u.flag.material!==fm)u.flag.material=fm;}}}

/* ───────── 탐험 등급 ───────── */
const RANKS=[["길치",0],["동네 산책러",60],["캠퍼스 탐험가",160],["관악 길잡이",300],["지도 제작자",480],["관악의 발",700],["걸어 다니는 전설",950]];
const points=()=>cellSet.size+25*S.vista.length+20*S.frag.length+15*S.hae.length+12*S.hunts+2*Math.min(20,S.tower);
const rankIdx=()=>{const p=points();let r=0;RANKS.forEach((x,i)=>{if(p>=x[1])r=i;});return r;};
function checkRank(){const r=rankIdx();if(r>S.rank){S.rank=r;G.toast(`🧭 탐험 등급: ${RANKS[r][0]}`);if(r>=2)title(RANKS[r][0]);xp(30*r,"탐험 등급");save();}}

/* ───────── 발견 ───────── */
function onVista(v){S.vista.push(v.id);const n=reveal(v.c[0],v.c[1],260);xp(40,"전망");save();const left=FR.filter(f=>!S.frag.includes(f.id)&&dist(f.c,v.c)<320).length,hl=HA.filter(h=>!S.hae.includes(h.id)&&dist(h.c,v.c)<320).length;
  G.cardOpen("🚩 전망 포인트",`${v.name}, 해발 ${v.alt}m, ${S.vista.length}/${VISTA.length}`,`<p>숨을 고르고 둘러본다. 발아래 길들이 한눈에 들어온다.</p><p class="note">안개 ${n}칸이 걷혔다.${left?` 이 근처에 시간의 조각 ${left}개.`:""}${hl?` 해태 석상 ${hl}개.`:""}</p>`);
  G.act("돌탑 쌓기",()=>tower(),true);G.act("탐험 수첩",book);G.act("닫기",G.closeCard);if(S.vista.length===VISTA.length)title("능선의 눈");checkRank();}
function onFrag(f){S.frag.push(f.id);xp(35,"시간의 조각");pay(2000);save();
  G.cardOpen("🕰️ 시간의 조각",`${f.y}, ${S.frag.length}/${FR.length}`,`<p>흙을 털어 내니 작은 금속판이 나온다. 글씨가 새겨져 있다.</p><p style="border-left:3px solid var(--amber);padding-left:10px">${E(f.txt)}</p><p class="note">+2,000원, 탐험 수첩의 '관악 연대기'에 실렸다.</p>`);
  G.act("확인",G.closeCard,true);G.act("관악 연대기",chronicle);if(S.frag.length===FR.length){title("관악 연대기 작가");G.post("관악당봇","누군가 관악 연대기를 완성했습니다");}checkRank();}
function onHae(h){const first=!S.hae.includes(h.id);if(first){S.hae.push(h.id);xp(30,"해태");save();checkRank();}
  const known=HA.filter(x=>S.hae.includes(x.id)&&x.id!==h.id);
  G.cardOpen("💧 "+h.n,`해태 물길 ${S.hae.length}/${HA.length}`,`<p>${first?"풀숲에 무릎 높이의 해태 석상이 앉아 있다. 물을 다스려 불을 막는다는 그 짐승이다. 눈에 푸른 빛이 돈다.":"해태가 알아본다는 듯 눈을 끔뻑인다."}</p><p class="note">${known.length?"찾아 둔 다른 해태에게로 물길을 탈 수 있다. (게임 시간 5분)":"해태를 하나 더 찾으면 둘 사이에 물길이 열린다."}</p>`);
  for(const k of known)G.act("→ "+k.n,()=>{G.closeCard();G.skipMinutes(5);const f=G.freeSpot(k.c[0]+2,k.c[1]+2,k.c[0],k.c[1]);G.P.x=f[0];G.P.z=f[1];G.P.mt=null;G.P.route=[];lastCell=null;G.toast(`물길을 타고 ${k.n} 앞에 섰다. 옷은 하나도 안 젖었다`);});
  G.act("닫기",G.closeCard,!known.length);if(S.hae.length===HA.length&&first)title("해태의 벗");}

/* ───────── 보물 쪽지 ───────── */
function clue(b){const n=+b.dong;const t=Math.floor(rr()*3);const k=5+Math.floor(rr()*40);
  const q=t===0?`${n+k}에서 ${k}을(를) 뺀 번호`:t===1?(n>2?`${Math.floor(n/2)}에 ${n-Math.floor(n/2)}을(를) 더한 번호`:`${n+k}에서 ${k}을(를) 뺀 번호`):`${n*2}의 절반 번호`;
  return `${q}의 동 앞으로 가게. 해발 ${Math.round(b.ground+G.BASE)}m쯤 되는 자리일세.`;}
function newHunt(){if(S.hunt||S.huntDay===G.dayIdx())return null;const pool=G.NAMED.filter(b=>b.dong&&/^\d+$/.test(b.dong)&&b.door!=null);if(pool.length<3)return null;const steps=[];let cur=[G.P.x,G.P.z];
  for(let i=0;i<3;i++){let c=pool.filter(b=>!steps.includes(b.i)&&dist(door(b),cur)>150&&dist(door(b),cur)<900);if(!c.length)c=pool.filter(b=>!steps.includes(b.i));const b=pk(c);steps.push(b.i);cur=door(b);}
  S.hunt={day:G.dayIdx(),steps,i:0,hint:false,clues:steps.map(i=>clue(G.B[i]))};S.huntDay=G.dayIdx();save();return S.hunt;}
function huntCard(){const h=S.hunt;if(!h)return;const b=G.B[h.steps[h.i]];
  G.cardOpen("📜 보물 쪽지",`${h.i+1}/3번째 줄`,`<p id="exHuntStep">풍수 할아버지의 글씨다.</p><p style="border-left:3px solid var(--amber);padding-left:10px">"${E(h.clues[h.i])}"</p><p class="note">관악의 건물은 번호로 불린다. 큰 지도(M)에서 번호를 찾아보자. 화살표는 없다.${h.hint?" (힌트를 써서 보상은 절반)":""}</p>`);
  const step=h.i,marker=$("exHuntStep");
  const current=()=>!!marker&&!$("card").hidden&&$("exHuntStep")===marker&&S.hunt===h&&h.i===step;
  G.act("찾으러 간다",()=>{if(current())G.closeCard();},true);if(!h.hint)G.act("힌트: 답 보기 (보상 절반)",()=>{if(!current()||h.hint)return;h.hint=true;save();G.toast(`답은 ${b.dong}동, ${b.label}`);huntCard();});else $("cbody").insertAdjacentHTML("beforeend",`<p>답: <b>${E(b.dong)}동, ${E(b.label)}</b></p>`);
  G.act("쪽지를 버린다",()=>{if(!current())return;S.hunt=null;save();G.closeCard();});}
function huntTick(){const h=S.hunt;if(!h||G.P.inside)return;const b=G.B[h.steps[h.i]];if(!b||!near(door(b),30))return;const showing=!$("card").hidden&&!!$("exHuntStep");h.i++;
  if(h.i<h.steps.length){xp(20,"보물 쪽지");save();G.toast(`맞다, ${b.dong}동! 다음 줄이 떠오른다`);if($("card").hidden||showing)huntCard();return;}
  const base=8000+Math.floor(rr()*8)*1000;const m=h.hint?base/2:base;S.hunt=null;S.hunts++;pay(m);xp(h.hint?40:80,"보물");save();let item="";
  try{if(!h.hint&&rr()<0.5&&X._&&X._.give){const id=pk(["choco","americano","postcard","cap"]);if(X._.ITEMS[id]){X._.give(id,true);item=", "+X._.ITEMS[id].n;}}}catch(_){}
  const show=()=>{G.cardOpen("🎁 보물 발견",`${b.dong}동 화단, ${S.hunts}번째 보물`,`<p id="exHuntResult">화단 돌 틈에 작은 깡통이 있다. 안에는 접힌 지폐와 쪽지 한 장. "번호를 외운 자, 길을 잃지 않으리."</p><p class="note">+${m.toLocaleString()}원${E(item)}</p>`);const marker=$("exHuntResult");G.act("확인",()=>{if(marker&&!$("card").hidden&&$("exHuntResult")===marker)G.closeCard();},true);};
  if($("card").hidden||showing)show();else G.toast(`🎁 보물 발견! +${m.toLocaleString()}원`);if(S.hunts===3)title("보물 사냥꾼");if(S.hunts===10)title("동 번호 박사");checkRank();}

/* ───────── 놀이: 돌탑 쌓기, 네잎클로버 ───────── */
let gameT=0,gameEpoch=0;
function stopGame(){gameEpoch++;if(gameT){clearInterval(gameT);gameT=0;}}
const cardOwns=(id,marker)=>!!marker&&!$("card").hidden&&$(id)===marker;
function tower(){if(gameT&&!$("card").hidden&&$("twDot"))return;stopGame();const epoch=gameEpoch;let h=0,pos=0,dir=1,spd=2.2,over=false;
  G.cardOpen("🪨 돌탑 쌓기",`최고 기록 ${S.tower}단`,`<p>흔들리는 돌이 가운데에 왔을 때 올린다. 한 단 올릴 때마다 손이 빨라진다.</p><div id="twBar" style="position:relative;height:18px;border:1px solid var(--line);border-radius:9px;overflow:hidden;margin:8px 0"><i id="twZone" style="position:absolute;top:0;bottom:0;background:#f0b33a55"></i><i id="twDot" style="position:absolute;top:2px;width:12px;height:12px;border-radius:50%;background:var(--amber)"></i></div><p id="twTxt" style="font-size:22px;text-align:center;min-height:1.4em">⛰️</p>`);
  const marker=$("twDot"),active=()=>!over&&gameEpoch===epoch&&cardOwns("twDot",marker);
  const tol=()=>Math.max(5,16-h*1.1);const draw=()=>{const z=$("twZone"),d=$("twDot");if(!z||!d)return stopGame();z.style.left=(50-tol())+"%";z.style.width=(tol()*2)+"%";d.style.left=`calc(${pos}% - 6px)`;};
  const end=()=>{if(!active())return;over=true;stopGame();const rec=h>S.tower;if(rec){S.tower=h;save();}xp(5+h*4,"돌탑");$("twTxt").textContent=h?`${"🪨".repeat(Math.min(h,12))} ${h}단${rec?", 새 기록!":""}`:"와르르…";$("cacts").innerHTML="";G.act("한 번 더",()=>{if(cardOwns("twDot",marker))tower();},true);G.act("내려간다",()=>{if(cardOwns("twDot",marker))G.closeCard();});if(h>=7)title("돌탑 장인");if(h>=10)title("소원 성취");checkRank();};
  G.act("돌 올리기",()=>{if(!active())return;if(Math.abs(pos-50)<=tol()){h++;spd+=0.45;$("twTxt").textContent="🪨".repeat(Math.min(h,12))+" "+h+"단";if(h>=15)end();}else end();},true);G.act("그만 쌓기",()=>{if(!over)end();});
  draw();gameT=setInterval(()=>{if(!active()){if(gameEpoch===epoch)stopGame();return;}pos+=dir*spd;if(pos>=100){pos=100;dir=-1;}if(pos<=0){pos=0;dir=1;}draw();},30);}
function clover(){if(S.cloverDay===G.dayIdx()){G.toast("오늘은 이미 찾아봤다");return;}if(gameT&&!$("card").hidden&&$("clT"))return;stopGame();const epoch=gameEpoch,N=36,win=Math.floor(rr()*N);let left=12,over=false;
  G.cardOpen("🍀 네잎클로버 찾기",`버들골, 찾은 횟수 ${S.clover}`,`<p>잔디밭에 쪼그려 앉았다. 세잎 사이에 네잎이 딱 하나 있다. <b id="clT">12</b>초.</p><div id="clG" style="display:grid;grid-template-columns:repeat(9,1fr);gap:3px;margin-top:6px"></div>`);
  const marker=$("clT"),active=()=>!over&&gameEpoch===epoch&&cardOwns("clT",marker);
  const fin=ok=>{if(!active())return;over=true;stopGame();if(S.cloverDay===G.dayIdx())return;S.cloverDay=G.dayIdx();if(ok){S.clover++;xp(30,"네잎클로버");pay(3000);try{G.P.rep+=1;}catch(_){}}save();
    $("cbody").innerHTML=ok?`<p id="exCloverResult">🍀 찾았다! 수첩 사이에 끼워 뒀다. 오늘은 뭔가 될 것 같다.</p><p class="note">+3,000원, 인맥 +1</p>`:`<p id="exCloverResult">다리가 저려서 일어났다. 네잎은 내일 다시 찾아보자.</p>`;$("cacts").innerHTML="";const result=$("exCloverResult");G.act("일어난다",()=>{if(cardOwns("exCloverResult",result))G.closeCard();},true);if(S.clover===5)title("행운을 줍는 사람");};
  for(let i=0;i<N;i++){const b=document.createElement("button");b.type="button";b.textContent=i===win?"🍀":"☘️";b.style.cssText="padding:4px 0;font-size:17px;"+(i===win?"":"filter:saturate(.9)");b.onclick=()=>fin(i===win);$("clG").appendChild(b);}
  G.act("그만 찾는다",()=>fin(false));gameT=setInterval(()=>{if(!active()){if(gameEpoch===epoch)stopGame();return;}left--;$("clT").textContent=left;if(left<=0)fin(false);},1000);}

/* ───────── 화면: 탐험 수첩, 지도, 연대기, 탐지기 ───────── */
function injectCSS(){const c=document.createElement("style");c.textContent=`
#exDet{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(var(--hud-bar-h,64px) + 12px);transform:none;z-index:30;padding:4px 10px;border-radius:99px;background:rgba(10,20,28,.76);border:1px solid rgba(255,255,255,.16);color:#f6efe1;font-size:12px;pointer-events:auto;display:inline-flex;align-items:center;gap:6px;cursor:grab;white-space:nowrap;opacity:.94}@media (max-width:760px){#exDet{bottom:calc(var(--hud-bar-h,62px) + 160px)}}
#exDet[hidden]{display:none!important}
#exDet b{letter-spacing:2px;color:#f5c451}
.exz{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;margin:6px 0;font-size:13px}.exz .bar{height:4px;margin-top:2px}
#exMap{display:block;margin:8px auto;border-radius:10px;background:#0b1a24;max-width:100%;image-rendering:pixelated}
.exc{margin:4px 0;padding-left:18px}.exc li{margin:3px 0}.exc li.no{color:var(--muted)}
@media (max-width:760px){.exz{grid-template-columns:1fr}#exDet{bottom:150px}}`;document.head.appendChild(c);
  const d=document.createElement("div");d.id="exDet";d.hidden=true;d.className="ui-keep";d.innerHTML=`<span class="exd-t"></span>`;document.body.appendChild(d);
  const regP=()=>{if(window.Panels&&!d.dataset.pn)Panels.make(d,{id:"exDet",title:"신호 탐지기",icon:"📡",handle:d,min:false,close:true,dragButtons:false});};
  regP();setTimeout(regP,1500);}
function drawMap(cv){const s=Math.max(4,Math.min(9,Math.floor(330/NX)));cv.width=NX*s;cv.height=NZ*s;const c=cv.getContext("2d");c.fillStyle="#0b1a24";c.fillRect(0,0,cv.width,cv.height);
  const flip=iz=>iz; // 본 게임 미니맵, 큰 지도와 같은 방향(z가 클수록 아래)
  for(const [k,z] of reach){const ix=Math.floor(k/1000),iz=k%1000;c.fillStyle=cellSet.has(k)?["#e9776b","#f0b33a","#5fd0b8","#7fd36b","#b48cff","#6fb7ff","#c9a36b","#9fd08a","#9aa7ad"][z]:"#1d3540";c.fillRect(ix*s,flip(iz)*s,s-1,s-1);}
  const dot=(p,col,r)=>{const [ix,iz]=cellOf(p[0],p[1]);c.fillStyle=col;c.beginPath();c.arc((ix+.5)*s,(flip(iz)+.5)*s,r,0,7);c.fill();};
  for(const v of VISTA)if(S.vista.includes(v.id)||cellSet.has(ck(...cellOf(v.c[0],v.c[1]))))dot(v.c,"#fff",s*0.45);
  for(const h of HA)if(S.hae.includes(h.id))dot(h.c,"#2a8fe0",s*0.45);
  for(const f of FR)if(S.frag.includes(f.id))dot(f.c,"#f5c451",s*0.35);
  dot([G.P.x,G.P.z],"#ff3b3b",s*0.55);}
function book(){const got=zoneGot();const r=rankIdx();const nx=RANKS[r+1];const canHunt=!S.hunt&&S.huntDay!==G.dayIdx();
  G.cardOpen("🧭 탐험 수첩",`${RANKS[r][0]}, 탐험 점수 ${points()}${nx?` (다음 등급 ${nx[1]})`:""}`,
   `<p>전체 탐험 <b>${totalPct().toFixed(1)}%</b>, 🚩 전망 ${S.vista.length}/${VISTA.length}, 🕰️ 시간의 조각 ${S.frag.length}/${FR.length}, 💧 해태 ${S.hae.length}/${HA.length}, 🎁 보물 ${S.hunts}, 🪨 돌탑 ${S.tower}단</p>
    <canvas id="exMap"></canvas><p class="note">밟은 길이 구역 색으로 밝아진다. 흰 점은 전망 포인트, 파란 점은 해태, 금색 점은 찾은 조각, 빨간 점이 나.</p>
    <div class="exz">${ZONES.map((z,i)=>zoneTot[i]?`<div>${E(z[0])} <span class="note">${Math.round(100*got[i]/zoneTot[i])}%</span><div class="bar"><i style="width:${100*got[i]/zoneTot[i]}%"></i></div></div>`:"").join("")}</div>`);
  const marker=$("exMap");drawMap(marker);
  const current=()=>!!marker&&!$("card").hidden&&$("exMap")===marker;
  if(S.hunt)G.act("📜 보물 쪽지 다시 보기",()=>{if(current()&&S.hunt)huntCard();},true);else if(canHunt)G.act("📜 오늘의 보물 쪽지 받기",()=>{if(!current())return;if(newHunt())huntCard();else G.toast("오늘은 쪽지가 없다");},true);
  G.act("🕰️ 관악 연대기",()=>{if(current())chronicle();});G.act("닫기",()=>{if(current())G.closeCard();},!S.hunt&&!canHunt);}
function chronicle(){G.cardOpen("🕰️ 관악 연대기",`시간의 조각 ${S.frag.length}/${FR.length}`,`<ul class="exc">${FR.map(f=>S.frag.includes(f.id)?`<li><b>${E(f.y)}</b> ${E(f.txt)}</li>`:`<li class="no"><b>${E(f.y)}</b> ??? <small>(${E(f.where)} 어딘가)</small></li>`).join("")}</ul><p class="note">탐지기는 조각이 45m 안에 가까워졌을 때만 켜진다. 끌어서 옮기거나 ✕로 닫을 수 있다.</p>`);G.act("탐험 수첩",book,true);G.act("닫기",G.closeCard);}
function detector(){const el=$("exDet");if(!el)return;if(!el.dataset.pn&&window.Panels)Panels.make(el,{id:"exDet",title:"신호 탐지기",icon:"📡",handle:el,min:false,close:true,dragButtons:false});if(G.P.inside||G.P.riding||!R.started||!$("card").hidden){el.hidden=true;return;}let best=1e9;for(const f of FR)if(!S.frag.includes(f.id)){const d=Math.hypot(G.P.x-f.c[0],G.P.z-f.c[1]);if(d<best)best=d;}
  if(best>45){el.hidden=true;return;}const n=best<8?5:best<16?4:best<26?3:best<36?2:1;el.hidden=false;const sp=el.querySelector(".exd-t")||el;sp.innerHTML=`📡 <b>${"▮".repeat(n)}${"▯".repeat(5-n)}</b> ${["","희미한 신호","신호가 잡힌다","가까워진다","아주 가깝다","발밑이다!"][n]}`;}

/* ───────── 상호작용 ───────── */
function find(){if(!G||!R||!R.started||G.P.inside||G.P.riding)return null;
  for(const f of FR)if(!S.frag.includes(f.id)&&near(f.c,9))return {hint:"흙 파 보기 (시간의 조각)",run:()=>onFrag(f)};
  for(const h of HA)if(near(h.c,7))return {hint:S.hae.includes(h.id)?h.n+", 물길 타기":"석상 살펴보기",run:()=>onHae(h)};
  for(const v of VISTA)if(S.vista.includes(v.id)&&near(v.c,8))return {hint:"돌탑 쌓기",run:()=>tower()};
  if(G.BUDLE&&S.cloverDay!==G.dayIdx()&&G.hourOf()>=7&&G.hourOf()<19&&near(cen(G.BUDLE.p),28))return {hint:"네잎클로버 찾기",run:()=>clover()};
  return null;}
let lastCell=null,tickT=0,ready=false;
function frame(){if(!ready||!R.started)return;const P=G.P;const now=performance.now();animate(now/1000);
  if(!P.inside){const [ix,iz]=cellOf(P.x,P.z);const k=ck(ix,iz);if(k!==lastCell){lastCell=k;if(reach.has(k)&&!cellSet.has(k)){cellSet.add(k);if(!P.riding)xp(1);}}}
  if(now-tickT<450)return;tickT=now;detector();
  for(const m of meshes){const u=m.userData;if(u.k==="frag")m.visible=!!u.f&&!S.frag.includes(u.id)&&near(u.f.c,16);else m.visible=Math.hypot(m.position.x-P.x,m.position.z-P.z)<420;} // 성능: 멀리 있는 표식은 그리지 않는다
  if(!P.inside&&!P.riding&&$("card").hidden)for(const v of VISTA)if(!S.vista.includes(v.id)&&near(v.c,13)){onVista(v);break;}
  huntTick();fogRewards();checkRank();if(now-saveT>15000){saveT=now;save();}}
function addUI(){const btns=document.querySelector("#hud .btns");if(btns&&!$("exBtn")){const b=document.createElement("button");b.type="button";b.id="exBtn";b.textContent="🧭 탐험";b.title="탐험 수첩";b.onclick=()=>{if(ready)book();};btns.appendChild(b);}
  const GM=window.GameMenu;if(GM&&GM.render&&GM.render.char&&!GM._explore){GM._explore=true;const c0=GM.render.char;GM.render.char=body=>{c0(body);try{if(!ready)return;const d=document.createElement("div");d.className="gm-sec";
      d.innerHTML=`<h3>탐험</h3><p>${E(RANKS[rankIdx()][0])}, 전체 ${totalPct().toFixed(1)}%, 전망 ${S.vista.length}/${VISTA.length}, 조각 ${S.frag.length}/${FR.length}, 해태 ${S.hae.length}/${HA.length}</p>`;
      const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-explore";b.innerHTML="🧭 탐험 수첩 열기 <small>안개 지도, 보물 쪽지, 관악 연대기</small>";b.onclick=()=>{try{GM.close();}catch(_){}book();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("Explore menu",e);}};}
  if(!$("exBtn")||!(window.GameMenu&&window.GameMenu._explore))setTimeout(addUI,500);}
function boot(){X=window.RPGX;G=window.__g;T=window.THREE;if(!X||!G||!T||!window.RPG||!window.RPG._||!X._story||!G.NODES||!G.NODES.length){setTimeout(boot,120);return;}
  A=window.RPG._;R=window.__rpg;
  try{buildGrid();buildVista();buildFrag();buildHae();buildMeshes();}catch(e){console.warn("Explore build",e);return;}
  S.vista=S.vista.filter(id=>VISTA.some(v=>v.id===id));S.frag=S.frag.filter(id=>FR.some(f=>f.id===id));S.hae=S.hae.filter(id=>HA.some(h=>h.id===id));
  injectCSS();
  const bi=X.interact,bh=X.hint,bf=X.frame;
  X.interact=(...a)=>{const f=$("card").hidden?find():null;if(f){f.run();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{const f=find();if(f)return `<kbd>E</kbd> ${E(f.hint)}`;return bh?bh(h,...a):undefined;};
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("Explore frame",e);}return r;};
  try{X._more.TITLES.push(["ex_fog50","관악 절반은 밟아 봤다",()=>totalPct()>=50,"전체 탐험 50%"],["ex_hae","해태의 벗",()=>HA.length>0&&S.hae.length>=HA.length,"해태 석상 전부"],["ex_frag7","시간을 줍는 사람",()=>S.frag.length>=7,"시간의 조각 7개"]);}catch(_){}
  addEventListener("beforeunload",save);ready=true;addUI();
  window.Explore={S,book,chronicle,tower,clover,newHunt,huntCard,get VISTA(){return VISTA},get FRAG(){return FR},get HAE(){return HA},get ZONES(){return ZONES},reveal,totalPct,points,zoneOfPt,zonePct,rank:()=>RANKS[rankIdx()][0],find,frame,onVista,onFrag,onHae,huntTick,cells:cellSet,reach:()=>reach.size};}
boot();
})();

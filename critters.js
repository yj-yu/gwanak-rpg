/* 캠퍼스 생물, 소품 (critters.js) — 2026-11-29 에셋 스레드
   전부 코드 로우폴리(외부 모델 0). assets.js 의 정점색 재질 하나(MAT)를 같이 쓰고, 종마다 InstancedMesh 하나.
   생물
   - 까치: 잔디밭, 건물 앞에서 콩콩 뛰고 쪼다가, 가까이 가면 날아가 다른 곳에 앉는다
   - 물까치: 관악사(기숙사) 쪽 나무 위를 무리 지어 맴돈다. Critters.raid(true) 면 플레이어 머리 위로 급강하(전설 '물까치 공습경보'용)
   - 청설모: 숲 가장자리, 건물 옆에서 짧게 달리고 멈춰 앉아 꼬리를 세운다. 가까이 가면 도망
   - 자하연 잉어: 수면 바로 아래를 돈다(등만 살짝 보임). 겨울엔 얼음 밑이라 안 보인다.
       밤(22~5시)엔 눈에서 초록 불이 깜박이고, 가까이 가면 꺼진다. 2~4시엔 연못 가장자리에 줄지어 '충전 중'(전설 '자하연 잉어 Mk.II').
       Critters.carpCharge(true|false|null) 로 강제(null=시간대 자동). 충전 중 잉어는 얼음 위에서도 보인다(로봇이니까).
   - 관악산 고라니: 산 쪽 숲 가장자리에서 풀을 뜯는다. 35m 안으로 다가가면 뛰어 달아났다가 한참 뒤 돌아온다(멀리서만 볼 수 있음)
   - 노루: 공대 계곡길, 자운암 능선 숲 가장자리와 새벽, 해 질 녘 버들골 가장자리. 털색은 계절 따라(여름 붉은 갈색, 겨울 회갈색), 엉덩이 흰 털, 수컷은 짧은 뿔.
       풀 뜯기, 귀 쫑긋, 경계, 껑충껑충 달아나기. 달리면 30m 밖에서 도망가고, 15m 안에서 3초 가만히 있으면 4m까지 다가갈 수 있다. 아주 드물게 흰 노루.
       'gwanak:roe' 이벤트({type:'seen'|'flee',white}). API Critters.roe = {list, guideOn(x,z), goTo(x,z,spd), guideOff(), white(on), whiteToday}
   소품: window.Props (동아리, 식당 스레드가 쓰도록)
   - Props.booth({title,sub,color,items}) → 축제 부스 Group (천막+탁자+간판), Props.banner(text,{color,bg,w}) → 현수막 Group
   - Props.tray({menu}) → 학식 식판 Group, Props.counter({menus}) → 배식대 Group(밥솥, 반찬통, 식판 더미, 메뉴판), Props.menuBoard(lines) → 입간판
   - Props.place(obj,x,z,rotY) → 땅 높이에 맞춰 씬에 붙이고 obj 반환, Props.fair(x,z,list,{dir,gap}) → 부스 한 줄, Props.remove(obj)
   - 식당 앞에는 '오늘의 학식' 입간판을 저절로 세운다(날마다 메뉴가 바뀜).
   API: window.Critters = {stats, carpCharge(v), raid(on), spawnAt(kind,x,z), counts, off}. ?critters=0 이면 끈다.
   성능: 생물은 카메라 170m 밖이면 갱신을 멈추고 숨긴다. 휴대폰(굵은 포인터), 저사양(코어 4 이하)은 수를 절반으로.
*/
(function(){
"use strict";
if(/[?&]critters=0/.test(location.search)){window.Critters={off:true};return;}
const CR=window.Critters={stats:{},off:false,_force:null,_raid:false};
let waited=0;
function go(){const A=window.ASSETS,G=window.__g;if(!A||!A.ready||!A._lib||!G)return setTimeout(go,400);
  const LMo=window.Landmarks;if(!(LMo&&(LMo.ready||LMo.off))&&waited<8000&&!/[?&]lm=0/.test(location.search)){waited+=400;return setTimeout(go,400);} // 랜드마크 잔디, 연못 자리를 쓰려고 잠깐 기다림
  try{run(A,G);}catch(e){console.warn("CRITTERS",e);}}
go();
function run(A,G){
const T=THREE,L=A._lib,{part,merge,box,cyl,ICO,CONE,MAT}=L;
const scene=G.scene,route=A._route;
let s0=90210;const rnd=()=>{s0=(s0*16807)%2147483647;return (s0-1)/2147483646;};
const LOW=(navigator.hardwareConcurrency||8)<=4||(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
const N=x=>Math.max(1,Math.round(x*(LOW?0.5:1)));
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3(),ZERO=new T.Matrix4().makeScale(0,0,0);
const free=(x,z,p=0.8)=>!G.buildingAt(x,z,p);
const hAt=(x,z)=>G.hAt(x,z);
const doorsOf=list=>list.filter(b=>b&&b.door!=null&&G.NODES[b.door]).map(b=>{const d=G.NODES[b.door],dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1;return {b,x:d[0],z:d[1],nx:dx/l,nz:dz/l};});
const camPos=()=>G.camera.position;
const hour=()=>{try{return G.hourOf();}catch(e){return 12;}};
let _seaDay=-1,_seaVal="summer";
const season=()=>{const s=document.body.dataset.season;if(s)return s;try{const d=G.dayIdx();if(d!==_seaDay){_seaDay=d;const m=new Date(2026,2,2+d).getMonth()+1;_seaVal=m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}return _seaVal;}catch(e){return "summer";}};
function imesh(geo,n,mat){const im=new T.InstancedMesh(geo,mat||MAT,Math.max(1,n));im.count=n;im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.frustumCulled=false;im.castShadow=false;for(let i=0;i<n;i++)im.setMatrixAt(i,ZERO);scene.add(im);return im;}
function setM(im,i,x,y,z,yaw,pitch=0,roll=0,sc=1,sy){E.set(roll,yaw,pitch,"YXZ");Q.setFromEuler(E);M.compose(V.set(x,y,z),Q,S.set(sc,sy==null?sc:sy,sc));im.setMatrixAt(i,M);}
// 장소 후보: 랜드마크 잔디, 광장 + 건물 앞
const LM=n=>{try{const l=window.Landmarks&&Landmarks.get&&Landmarks.get(n);return l?[l.x,l.z]:null;}catch(e){return null;}};
const cent=a=>a&&a.p?[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length]:null;
const SPOT=[LM("chongjang"),LM("budle")||cent(G.BUDLE),LM("acro"),LM("artpark"),LM("park615"),LM("gateplaza"),LM("circle")].filter(Boolean);
for(const d of doorsOf((G.NAMED||[]).slice(0,70)))if(rnd()<0.35){const x=d.x+d.nx*9+d.nz*(rnd()-0.5)*8,z=d.z+d.nz*9-d.nx*(rnd()-0.5)*8;if(free(x,z,1.5))SPOT.push([x,z]);}
const stats=CR.stats;

/* ═════════ 1) 까치 (앞이 +x) ═════════ */
const MAGG=merge([part(ICO,"#15171c",0,0.2,0,0,0,0,0.3,0.17,0.17),part(ICO,"#f3f1ea",0.03,0.16,0,0,0,0,0.22,0.11,0.165),part(ICO,"#15171c",0.16,0.29,0,0,0,0,0.13,0.13,0.13),
  part(CONE,"#1b1b1b",0.25,0.29,0,0,0,-Math.PI/2,0.035,0.08,0.035),box("#f3f1ea",-0.02,0.23,0.085,0.12,0.05,0.01),box("#f3f1ea",-0.02,0.23,-0.085,0.12,0.05,0.01),
  box("#22304d",-0.06,0.24,0,0.2,0.05,0.18),box("#1d2433",-0.3,0.25,0,0.3,0.025,0.07,0,0,0.12),box("#2a2a2a",0.02,0.05,0.03,0.015,0.1,0.015),box("#2a2a2a",0.02,0.05,-0.03,0.015,0.1,0.015)]);
const BLUEG=merge([part(ICO,"#cfc6b8",0,0.2,0,0,0,0,0.28,0.16,0.16),part(ICO,"#1a1a1f",0.15,0.29,0,0,0,0,0.12,0.12,0.12),part(CONE,"#1b1b1b",0.23,0.28,0,0,0,-Math.PI/2,0.03,0.07,0.03),
  box("#7fb8d8",-0.05,0.24,0,0.2,0.05,0.17),box("#7fb8d8",-0.3,0.24,0,0.32,0.025,0.075,0,0,0.1),box("#f3f1ea",-0.45,0.235,0,0.04,0.026,0.076,0,0,0.1)]);
const mags=[];{const nM=N(26);for(let i=0;i<nM&&SPOT.length;i++){const s=SPOT[i%SPOT.length];const a=rnd()*6.28,r=1+rnd()*6;const x=s[0]+Math.cos(a)*r,z=s[1]+Math.sin(a)*r;
  mags.push({hx:x,hz:z,x,z,y:0,yaw:rnd()*6.28,ph:rnd()*6,hop:0,fly:0,vx:0,vz:0,tx:0,tz:0,sc:1.25+rnd()*0.2});}}
const magIM=imesh(MAGG,mags.length);stats.magpie=mags.length;

/* ═════════ 2) 물까치 무리: 관악사 근처 나무 위 ═════════ */
const blues=[];let blueC=null;{const dorm=(G.DORMS||[])[0];if(dorm){const d=doorsOf([dorm])[0];blueC=d?[d.x+d.nx*14,d.z+d.nz*14]:[dorm.c[0],dorm.c[1]];}else if(SPOT[0])blueC=SPOT[0];
  if(blueC)for(let i=0;i<N(7);i++)blues.push({a:rnd()*6.28,r:4+rnd()*5,w:0.6+rnd()*0.5,h:7+rnd()*3,ph:rnd()*6});}
const blueIM=imesh(BLUEG,blues.length);stats.bluemagpie=blues.length;

/* ═════════ 3) 청설모 (앞이 +x) ═════════ */
const SQG=merge([part(ICO,"#4a3a2e",0,0.13,0,0,0,0,0.24,0.14,0.12),part(ICO,"#e8dcc0",0.04,0.1,0,0,0,0,0.14,0.08,0.09),part(ICO,"#4a3a2e",0.13,0.21,0,0,0,0,0.11,0.1,0.1),
  part(CONE,"#3d3028",0.12,0.28,0.035,0,0,0,0.035,0.08,0.03),part(CONE,"#3d3028",0.12,0.28,-0.035,0,0,0,0.035,0.08,0.03),box("#111",0.18,0.225,0.04,0.015,0.02,0.01),box("#111",0.18,0.225,-0.04,0.015,0.02,0.01),
  part(ICO,"#3d3028",-0.15,0.27,0,0,0,0.45,0.11,0.3,0.12),part(ICO,"#3d3028",-0.1,0.42,0,0,0,-0.3,0.09,0.12,0.1)]);
const sqs=[];{const L0=route.len,cand=[];for(let s=L0*0.68;s<L0;s+=7){const p=route.at(s);for(const sd of [-1,1]){const off=sd*(12+rnd()*10),x=p.x-p.dz*off,z=p.z+p.dx*off;if(free(x,z,1.2))cand.push([x,z]);}}
  for(const d of doorsOf((G.LECTS||[]).slice(0,40)))if(rnd()<0.25){const x=d.x+d.nx*11,z=d.z+d.nz*11;if(free(x,z,1.2))cand.push([x,z]);}
  const nS=N(12);for(let i=0;i<nS&&cand.length;i++){const c=cand[Math.floor(rnd()*cand.length)];sqs.push({hx:c[0],hz:c[1],x:c[0],z:c[1],yaw:rnd()*6.28,run:0,sit:rnd()*3,flee:0,ph:rnd()*6});}}
const sqIM=imesh(SQG,sqs.length);stats.squirrel=sqs.length;

/* ═════════ 4) 자하연 잉어 (앞이 +x) ═════════ */
const carpG=(c1,c2)=>merge([part(ICO,c1,0,0,0,0,0,0,0.62,0.16,0.2),part(ICO,c2,0.08,0.035,0,0,0,0,0.26,0.1,0.16),part(ICO,c2,-0.14,0.03,0.02,0,0,0,0.16,0.09,0.12),
  box(c1,-0.36,0,0,0.14,0.02,0.2,0,0,0),box(c1,-0.02,0.08,0,0.2,0.06,0.015),box("#111",0.25,0.03,0.07,0.02,0.02,0.01),box("#111",0.25,0.03,-0.07,0.02,0.02,0.01)]);
const CARP1=carpG("#ff7a45","#f6f1e6"),CARP2=carpG("#f0b33a","#ffe7a3"),CARP3=carpG("#f6f1e6","#e04a2a");
const carps=[];let pond=null;{const P=(G.JAHA&&G.JAHA.p)||[[76.3,144.6],[88.3,158.0],[109.2,165.5],[117.0,153.0],[86.4,131.4]];let sx=0,sz=0;for(const p of P){sx+=p[0];sz+=p[1];}const c=[sx/P.length,sz/P.length];
  let rmin=1e9;for(const p of P)rmin=Math.min(rmin,Math.hypot(p[0]-c[0],p[1]-c[1]));const lj=LM("jaha");const level=window.Jahayeon?.waterY??(hAt((lj||c)[0],(lj||c)[1])-0.03); // landmarks.js 수면과 같은 기준
  // 충전 줄: 가장 가까운 꼭짓점 방향 물가
  const e=P[0],ex=e[0]-c[0],ez=e[1]-c[1],el=Math.hypot(ex,ez)||1;pond={P,c,R:Math.max(2.5,rmin*0.8),level,ux:ex/el,uz:ez/el,edge:Math.min(el,rmin)*0.78};
  const nC=N(12);for(let i=0;i<nC;i++)carps.push({a:rnd()*6.28,r:pond.R*(0.25+rnd()*0.7),w:(0.08+rnd()*0.1)*(rnd()<0.5?1:-1),ph:rnd()*6,k:i%3,blink:rnd()*3});}
const carpIM=[CARP1,CARP2,CARP3].map((g,k)=>imesh(g,carps.filter(c=>c.k===k).length));carps.forEach(c=>{c.slot=carps.filter(o=>o.k===c.k).indexOf(c);});
const EYEM=new T.MeshBasicMaterial({color:0x7dff9a,transparent:true,opacity:0.95,depthWrite:false});const eyeIM=imesh(new T.SphereGeometry(0.035,6,4),carps.length*2,EYEM);eyeIM.visible=false;
stats.carp=carps.length;
// '충전 중' 표지
function chargeTex(){const c=document.createElement("canvas");c.width=256;c.height=96;const g=c.getContext("2d");g.fillStyle="rgba(16,28,22,.82)";g.beginPath();g.roundRect?g.roundRect(4,4,248,88,18):g.rect(4,4,248,88);g.fill();
  g.strokeStyle="#7dff9a";g.lineWidth=5;g.strokeRect(20,28,58,40);g.fillStyle="#7dff9a";g.fillRect(78,40,8,16);g.fillRect(27,35,13,26);g.fillRect(44,35,13,26);g.globalAlpha=0.35;g.fillRect(61,35,11,26);g.globalAlpha=1;
  g.font="bold 34px 'IBM Plex Sans KR','Do Hyeon',sans-serif";g.textBaseline="middle";g.fillText("충전 중",100,49);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace||t.colorSpace;return t;}
const chargeSp=new T.Sprite(new T.SpriteMaterial({map:chargeTex(),transparent:true,depthWrite:false}));chargeSp.scale.set(3.2,1.2,1);chargeSp.visible=false;scene.add(chargeSp);
if(pond){const x=pond.c[0]+pond.ux*pond.edge,z=pond.c[1]+pond.uz*pond.edge;chargeSp.position.set(x,pond.level+1.6,z);}

/* ═════════ 5) 관악산 고라니 ═════════ */
const GORG=merge([part(ICO,"#b8915e",0,0.62,0,0,0,0,0.85,0.4,0.36),part(ICO,"#d8c09a",0.05,0.52,0,0,0,0,0.6,0.2,0.28),
  ...[[0.28,0.12],[0.28,-0.12],[-0.28,0.12],[-0.28,-0.12]].map(([x,z])=>box("#8a6a44",x,0.3,z,0.06,0.6,0.06)),
  box("#b8915e",0.42,0.86,0,0.14,0.36,0.14,0,0,-0.5),part(ICO,"#b8915e",0.55,1.05,0,0,0,0,0.26,0.16,0.16),part(CONE,"#b8915e",0.5,1.15,0.06,0,0,0.3,0.06,0.14,0.04),part(CONE,"#b8915e",0.5,1.15,-0.06,0,0,0.3,0.06,0.14,0.04),
  box("#f3efe6",0.62,0.97,0.03,0.012,0.07,0.012),box("#f3efe6",0.62,0.97,-0.03,0.012,0.07,0.012),box("#111",0.66,1.06,0,0.03,0.03,0.05),box("#111",0.6,1.09,0.065,0.02,0.02,0.01),box("#111",0.6,1.09,-0.065,0.02,0.02,0.01),
  part(ICO,"#f3efe6",-0.44,0.7,0,0,0,0,0.08,0.1,0.1)]);
const gors=[];{const L0=route.len;for(let i=0;i<N(3);i++){const s=L0*(0.86+i*0.05);const p=route.at(Math.min(L0-3,s));const sd=i%2?1:-1;let ok=null;
  for(let off=34;off<60&&!ok;off+=4){const x=p.x-p.dz*off*sd,z=p.z+p.dx*off*sd;if(free(x,z,3))ok=[x,z];}
  if(ok)gors.push({hx:ok[0],hz:ok[1],x:ok[0],z:ok[1],yaw:rnd()*6.28,graze:rnd()*5,flee:0,gone:0,vx:0,vz:0,ph:rnd()*6});}}
const gorIM=imesh(GORG,gors.length);stats.gorani=gors.length;

/* ═════════ 6) 노루 (앞이 +x) ═════════
   몸통, 다리(앞뒤 한 쌍씩 인스턴스 2개), 머리, 귀, 뿔(수컷만) 다섯 InstancedMesh. 털색(여름 붉은 갈색, 겨울 회갈색)은 계절이 바뀔 때 정점색에 굽는다.
   엉덩이 흰 털, 코, 턱, 눈, 발굽은 정점 'tint'가 0이라 털색을 받지 않는다. 아주 드문 흰 노루는 흰 털로 구운 다섯 메시(한 마리 자리)를 따로 쓴다(그날 흰 노루가 보일 때만 그림).
   행동: 풀 뜯기(머리 숙임), 귀 쫑긋, 경계(고개 들고 쳐다봄), 달리는 사람이 30m 안이거나 걷는 사람이 8m 안이면 껑충껑충 튀어 달아남(프롱킹).
   15m 안에서 3초 가만히 있으면 마음을 놓아 4m까지 다가가도 된다. 새벽(5~8시), 해 질 녘(17~20시)에 많이 나오고 낮엔 드물고 밤엔 거의 없다.
   해치거나 잡는 동작은 없다. 퀘스트(roe-jump.js)는 CR.roe.guide()로 안내 노루 한 마리를 따로 쓴다. */
const ROEMAT=new T.MeshLambertMaterial({vertexColors:true});
// tint 를 붙여 합치기: [geometry, tint] 목록
function rmerge(list){const gs=list.map(([g,k])=>{const n=g.attributes.position.count;g.setAttribute("tint",new T.BufferAttribute(new Float32Array(n).fill(k),1));return g;});
  let n=0;for(const g of gs)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),cc=new Float32Array(n*3),tt=new Float32Array(n);let o=0;
  for(const g of gs){const c=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);cc.set(g.attributes.color.array,o*3);tt.set(g.attributes.tint.array,o);o+=c;g.dispose();}
  const r=new T.BufferGeometry();r.setAttribute("position",new T.BufferAttribute(pos,3));r.setAttribute("normal",new T.BufferAttribute(nor,3));r.setAttribute("color",new T.BufferAttribute(cc,3));r.setAttribute("tint",new T.BufferAttribute(tt,1));r.computeBoundingSphere();return r;}
const CW="#ffffff",CB="#f1ece4",WH="#f7f4ee",BK="#17130f";
const ROE_TORSO=rmerge([[part(ICO,CW,0,0.72,0,0,0,0,0.92,0.4,0.34),1],[part(ICO,CW,0.3,0.71,0,0,0,0.2,0.46,0.42,0.31),1],[part(ICO,CW,-0.3,0.75,0,0,0,-0.1,0.5,0.44,0.35),1],
  [part(ICO,CB,0.02,0.6,0,0,0,0,0.7,0.16,0.26),0.45],[part(ICO,WH,-0.52,0.74,0,0,0,0,0.12,0.3,0.27),0],[part(ICO,WH,-0.56,0.84,0,0,0,0,0.05,0.07,0.06),0]]);
// 다리 한 쌍: 원점이 어깨(엉덩이) 관절, 아래로 0.68
const ROE_LEGS=rmerge([...[0.085,-0.085].flatMap(z=>[[box(CW,0,-0.16,z,0.1,0.34,0.1),1],[box("#e6e2dc",0,-0.46,z,0.048,0.32,0.05),0.85],[box(BK,0.005,-0.65,z,0.06,0.06,0.062),0]])]);
// 머리: 원점이 목 밑동
const ROE_HEAD=rmerge([[box(CW,0.07,0.16,0,0.13,0.42,0.14,0,0,-0.42),1],[part(ICO,CW,0.2,0.38,0,0,0,-0.15,0.27,0.15,0.14),1],[part(ICO,"#e9e4dc",0.32,0.335,0,0,0,-0.2,0.13,0.09,0.09),0.6],
  [box(BK,0.385,0.345,0,0.04,0.05,0.07),0],[box(WH,0.345,0.295,0,0.07,0.03,0.075),0],[box(WH,0.08,0.24,0,0.05,0.07,0.13,0,0,-0.42),0],
  [box(BK,0.245,0.415,0.062,0.03,0.03,0.012),0],[box(BK,0.245,0.415,-0.062,0.03,0.03,0.012),0]]);
const ROE_HEADPIV=[0.42,0.8],ROE_EARPIV=[0.15,0.45];
// 귀: 원점이 정수리, 크고 둥근 귀 둘
const ROE_EARS=rmerge([...[1,-1].flatMap(s=>[[part(CONE,CW,-0.01,0.1,s*0.075,s*0.42,0,0,0.1,0.2,0.045),1],[part(CONE,"#ece6dc",0.006,0.095,s*0.072,s*0.42,0,0,0.065,0.15,0.02),0]])]);
// 뿔: 원점이 정수리, 짧은 세 가지 뿔
const AN="#6e5a42",AT="#eee4cf";
const ROE_ANT=rmerge([...[1,-1].flatMap(s=>[[cyl(AN,0.02,0.09,s*0.035,0.016,0.18,s*0.15,0,0.1),0],[cyl(AN,0.06,0.13,s*0.04,0.011,0.08,s*0.1,0,-0.9),0],[cyl(AN,-0.015,0.17,s*0.045,0.011,0.07,s*0.1,0,0.9),0],[cyl(AT,0.03,0.19,s*0.05,0.009,0.05,0,0,0.2),0]])]);
const COAT={summer:new T.Color("#b0562a"),winter:new T.Color("#6b5b4d"),spring:new T.Color("#8f6343"),autumn:new T.Color("#86603f"),white:new T.Color("#f1ece2")};
const roes=[];
{const D=G.D||{},cand=[];const ways=(D.r||[]).filter(r=>r.p&&r.p.length>1&&(/서울대공대계곡길|자운암능선/.test(r.n||"")));
  for(const r of ways){let acc=0;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;for(let s=0;s<L;s+=3){acc+=3;if(acc<22)continue;acc=0;const k=s/L,x=a[0]+(b[0]-a[0])*k,z=a[1]+(b[1]-a[1])*k,nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;
    const sd=rnd()<0.5?1:-1,off=12+rnd()*14,px=x+nx*off*sd,pz=z+nz*off*sd;if(free(px,pz,3)&&px<640)cand.push([px,pz]);}}}
  if(!cand.length){const L0=route.len;for(let s=L0*0.8;s<L0;s+=20){const p=route.at(s);const x=p.x-p.dz*30,z=p.z+p.dx*30;if(free(x,z,3))cand.push([x,z]);}}
  const nm=N(4);for(let i=0;i<nm&&cand.length;i++){const c=cand[Math.floor((i+0.5)/nm*cand.length)];roes.push({hx:c[0],hz:c[1],zone:"mt"});}
  const bp=G.BUDLE&&G.BUDLE.p;if(bp&&bp.length>3){const c=cent(G.BUDLE);for(let i=0;i<N(2);i++){const q=bp[Math.floor(rnd()*bp.length)];const x=q[0]+(c[0]-q[0])*0.15,z=q[1]+(c[1]-q[1])*0.15;if(free(x,z,2))roes.push({hx:x,hz:z,zone:"budle"});}}
  roes.forEach((d,i)=>Object.assign(d,{x:d.hx,z:d.hz,yaw:rnd()*6.28,male:rnd()<0.45,thr:rnd(),mode:"graze",mt:rnd()*4,ph:rnd()*6,hp:0,ep:rnd()*5,calm:0,flee:0,vx:0,vz:0,gone:0,white:false,seenDay:-1,hd:-0.9,sc:0.95+rnd()*0.12}));}
// 안내 노루(퀘스트용): 늘 맨 뒤 한 자리
const guide={guide:true,active:false,hx:0,hz:0,x:0,z:0,yaw:0,male:true,thr:0,mode:"graze",mt:2,ph:0,hp:0,ep:0,calm:1,flee:0,vx:0,vz:0,gone:0,white:false,seenDay:-1,hd:-0.9,sc:1.05,tx:null,tz:null,spd:7.5,look:false};
roes.push(guide);
const RN=roes.length,males=roes.filter(d=>d.male);roes.forEach(d=>{d.ai=d.male?males.indexOf(d):-1;});
function bake(geo,coat){const base=geo.userData.base||(geo.userData.base=geo.attributes.color.array.slice());const c=geo.attributes.color.array,t=geo.attributes.tint.array;
  for(let i=0;i<t.length;i++){const k=t[i];c[i*3]=base[i*3]*(1-k+coat.r*k);c[i*3+1]=base[i*3+1]*(1-k+coat.g*k);c[i*3+2]=base[i*3+2]*(1-k+coat.b*k);}geo.attributes.color.needsUpdate=true;return geo;}
const ROEG={torso:ROE_TORSO,legs:ROE_LEGS,head:ROE_HEAD,ears:ROE_EARS,ant:ROE_ANT};
function roeSet(n,nm,coat){const o={};for(const k in ROEG){const g=coat?bake(ROEG[k].clone(),coat):ROEG[k];o[k]=imesh(g,k==="legs"?n*2:k==="ant"?nm:n,ROEMAT);}return o;}
const roeIM=roeSet(RN,Math.max(1,males.length),null),roeW=roeSet(1,1,COAT.white);
for(const k in roeW)roeW[k].visible=false;
stats.roe=RN-1;
let coatKey="";
function roeCoat(sea){if(sea===coatKey)return;coatKey=sea;const c=COAT[sea]||COAT.summer;for(const k in ROEG)bake(ROEG[k],c);}
// 흰 노루: 게임 날마다 3% 확률로 산 노루 하나가 흰 털(아주 드문 색 변이). ?roe=white 면 늘
let whiteDay=-2;
function roeWhite(){let d=0;try{d=G.dayIdx();}catch(e){}if(d===whiteDay)return;whiteDay=d;const force=/[?&]roe=white/.test(location.search)||CR._roeWhite;
  const h=((d*2654435761)>>>0)%1000;const mt=roes.filter(r=>r.zone==="mt");roes.forEach(r=>{r.white=false;});if(mt.length&&(force||h<30))mt[d%mt.length].white=true;}
const RM=new T.Matrix4(),RL=new T.Matrix4(),RH=new T.Matrix4(),RQ=new T.Quaternion(),RE=new T.Euler(),RV=new T.Vector3(),RS=new T.Vector3(1,1,1);
function rloc(m,x,y,z,rz,rx){RE.set(rx||0,0,rz||0,"XYZ");RQ.setFromEuler(RE);return m.compose(RV.set(x,y,z),RQ,RS.set(1,1,1));}
function hideIn(S2,i,ai){S2.torso.setMatrixAt(i,ZERO);S2.head.setMatrixAt(i,ZERO);S2.ears.setMatrixAt(i,ZERO);S2.legs.setMatrixAt(i*2,ZERO);S2.legs.setMatrixAt(i*2+1,ZERO);if(ai>=0)S2.ant.setMatrixAt(ai,ZERO);}
function roeHide(i,d){hideIn(roeIM,i,d.ai);}
// 한 마리 그리기: y 뜀 높이, bp 몸 기울기, hd 머리 숙임(-0.9 풀 뜯기 ~ 0.3 경계), fl/hl 앞뒤 다리 흔들기, et 귀 쫑긋
let whiteDrawn=false;
function roeDraw(i0,d,lift,bp,fl,hl,et,roll){let S2=roeIM,i=i0,ai=d.ai;if(d.white){hideIn(roeIM,i0,d.ai);S2=roeW;i=0;ai=d.male?0:-1;if(!d.male)roeW.ant.setMatrixAt(0,ZERO);whiteDrawn=true;}
  const y=hAt(d.x,d.z)+lift;E.set(0,d.yaw,bp,"YXZ");Q.setFromEuler(E);M.compose(V.set(d.x,y,d.z),Q,S.set(d.sc,d.sc,d.sc));
  S2.torso.setMatrixAt(i,M);
  RH.multiplyMatrices(M,rloc(RL,ROE_HEADPIV[0],ROE_HEADPIV[1],0,d.hd,roll||0));S2.head.setMatrixAt(i,RH);
  RM.multiplyMatrices(RH,rloc(RL,ROE_EARPIV[0],ROE_EARPIV[1],0,et,0));S2.ears.setMatrixAt(i,RM);
  if(ai>=0){RM.multiplyMatrices(RH,rloc(RL,ROE_EARPIV[0]-0.02,ROE_EARPIV[1]-0.01,0,0,0));S2.ant.setMatrixAt(ai,RM);}
  RM.multiplyMatrices(M,rloc(RL,0.33,0.66,0,fl,0));S2.legs.setMatrixAt(i*2,RM);
  RM.multiplyMatrices(M,rloc(RL,-0.33,0.7,0,hl,0));S2.legs.setMatrixAt(i*2+1,RM);}
const actLevel=h=>(h>=5&&h<8.5)||(h>=17&&h<20)?1:(h>=8.5&&h<17)?0.4:0.12;
let roeFrame=0;
function roeTick(rdt,h,sea,px,pz,out,now){roeFrame++;roeWhite();roeCoat(sea);whiteDrawn=false;
  const c0=camPos();
  const pv=CR._pv||(CR._pv={x:px,z:pz,v:0});const mv=Math.hypot(px-pv.x,pz-pv.z)/Math.max(0.001,rdt);pv.v+= (mv-pv.v)*Math.min(1,rdt*6);pv.x=px;pv.z=pz;
  const running=pv.v>9.5&&out,moving=pv.v>1.2&&out;let any=false;const dawn=actLevel(h)>=1;
  roes.forEach((d,i)=>{
    if(d.guide&&!d.active){roeHide(i,d);return;}
    const dc=Math.hypot(c0.x-d.x,c0.z-d.z);
    const want=d.guide||d.flee>0||(d.zone==="budle"?dawn:actLevel(h)>d.thr);
    if(!want||dc>FAR||d.gone>0){if(d.gone>0){d.gone-=rdt;if(d.gone<=0){d.x=d.hx;d.z=d.hz;d.mode="graze";}}roeHide(i,d);return;}
    any=true;if(dc>60&&(roeFrame+i)%4)return; // 먼 노루는 네 프레임에 한 번
    const dp=out?Math.hypot(px-d.x,pz-d.z):1e9;d.ph+=rdt;d.ep-=rdt;
    // 처음 가까이서 본 날 알림(도감, 사진, 퀘스트가 듣는다)
    if(dp<22&&!d.guide){let day=0;try{day=G.dayIdx();}catch(e){}if(d.seenDay!==day){d.seenDay=day;try{window.dispatchEvent(new CustomEvent("gwanak:roe",{detail:{type:"seen",white:d.white,male:d.male,x:d.x,z:d.z}}));}catch(e){}}}
    let lift=0,bp=0,fl=0,hl=0,et=0,roll=0,hdT=-0.9;
    if(d.guide){// 안내 노루: 목표가 있으면 껑충껑충, 없으면 풀 뜯다가 사람을 쳐다봄
      const tdx=d.tx==null?0:d.tx-d.x,tdz=d.tz==null?0:d.tz-d.z,td=Math.hypot(tdx,tdz);
      if(td>0.6){d.mode="bound";const s=Math.min(td,d.spd*(G.speed>0?rdt:0));d.x+=tdx/td*s;d.z+=tdz/td*s;const yw=-Math.atan2(tdz,tdx);d.yaw+=((yw-d.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,rdt*10);}
      else{d.mode=d.look&&dp<18?"alert":"graze";if(d.mode==="alert"){const yw=-Math.atan2(pz-d.z,px-d.x);d.yaw+=((yw-d.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,rdt*3);}}}
    else{
      if(d.flee>0){d.flee-=rdt;d.x+=d.vx*rdt;d.z+=d.vz*rdt;if(!free(d.x,d.z,0.5)){d.vx=-d.vx;d.vz=-d.vz;d.yaw+=Math.PI;}if(d.flee<=0){d.gone=50+rnd()*60;}d.mode="bound";}
      else{if(dp<15&&!moving)d.calm=Math.min(3.5,d.calm+rdt);else if(dp>30)d.calm=Math.max(0,d.calm-rdt*0.5);
        const trusted=d.calm>=3;
        if((running&&dp<30)||(moving&&!trusted&&dp<8)||(trusted&&dp<4&&moving)){const a=Math.atan2(d.z-pz,d.x-px)+(rnd()-0.5)*0.6;d.vx=Math.cos(a)*9;d.vz=Math.sin(a)*9;d.yaw=-a;d.flee=3+rnd();d.calm=0;d.mode="bound";
          try{window.dispatchEvent(new CustomEvent("gwanak:roe",{detail:{type:"flee",white:d.white}}));}catch(e){}}
        else if(dp<28){d.mode="alert";const yw=-Math.atan2(pz-d.z,px-d.x);d.yaw+=((yw-d.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,rdt*2.5);}
        else{if(d.mode!=="walk"&&d.mode!=="graze")d.mode="graze";d.mt-=rdt;if(d.mt<=0){d.mode=d.mode==="graze"?"walk":"graze";d.mt=d.mode==="walk"?1+rnd()*1.5:4+rnd()*6;
            const back=Math.hypot(d.x-d.hx,d.z-d.hz)>9;d.yaw=back?-Math.atan2(d.hz-d.z,d.hx-d.x):d.yaw+(rnd()-0.5)*1.8;}
          if(d.mode==="walk"){const nx=d.x+Math.cos(-d.yaw)*rdt*1.1,nz=d.z+Math.sin(-d.yaw)*rdt*1.1;if(free(nx,nz,0.5)){d.x=nx;d.z=nz;}else d.yaw+=1.5;}}}}
    // 자세
    if(d.mode==="bound"){const k=d.ph*5.2,s=Math.sin(k);lift=Math.abs(s)*0.75;bp=0.22*Math.cos(k)*(s>0?1:-1)*0.6;fl=0.75*Math.cos(k*2)*0.8+0.2;hl=-0.7*Math.cos(k*2)*0.8-0.2;hdT=0.15;et=-0.35;}
    else if(d.mode==="walk"){const k=d.ph*6;fl=Math.sin(k)*0.28;hl=-Math.sin(k)*0.28;hdT=-0.25;}
    else if(d.mode==="alert"){hdT=0.3;et=0.15;}
    else{hdT=-0.95+Math.max(0,Math.sin(d.ph*0.7))*0.15;}
    // 귀 쫑긋: 가끔 한 번씩 빠르게
    if(d.ep<0){d.ep=1.2+rnd()*3.5;d.tw=0.25;}if(d.tw>0){d.tw-=rdt;et+=Math.sin((0.25-d.tw)*50)*0.35;roll=d.mode==="alert"?Math.sin((0.25-d.tw)*25)*0.08:0;}
    d.hd+=(hdT-d.hd)*Math.min(1,rdt*(d.mode==="bound"?10:4));
    roeDraw(i,d,lift,bp,fl,hl,et,roll);});
  for(const k in roeIM){roeIM[k].visible=any;if(any)roeIM[k].instanceMatrix.needsUpdate=true;}
  for(const k in roeW){roeW[k].visible=whiteDrawn;if(whiteDrawn)roeW[k].instanceMatrix.needsUpdate=true;}}

/* ═════════ 업데이트 ═════════ */
const FAR=170;let last=performance.now(),t=0;
function near(x,z){const c=camPos();return Math.hypot(c.x-x,c.z-z)<FAR;}
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
 const rdt=Math.min(0.1,(now-last)/1000);last=now;t+=rdt;
 try{const P=G.P,h=hour(),sea=season(),night=h>=21.5||h<5,px=P.x,pz=P.z,out=!P.inside;
  // 까치
  let anyMag=false;
  mags.forEach((b,i)=>{if(!near(b.x,b.z)&&b.fly<=0){magIM.setMatrixAt(i,ZERO);return;}
    anyMag=true;
    const dp=Math.hypot(px-b.x,pz-b.z);
    if(b.fly<=0&&dp<5.5&&out){const s=SPOT[Math.floor(rnd()*SPOT.length)]||[b.hx,b.hz];b.tx=s[0]+(rnd()-0.5)*8;b.tz=s[1]+(rnd()-0.5)*8;b.fly=1;b.sx=b.x;b.sz=b.z;b.dist=Math.max(4,Math.hypot(b.tx-b.x,b.tz-b.z));b.ft=0;}
    let y=hAt(b.x,b.z),pitch=0,fl=1;
    if(b.fly>0){b.ft+=rdt*9/b.dist;const k=Math.min(1,b.ft);b.x=b.sx+(b.tx-b.sx)*k;b.z=b.sz+(b.tz-b.sz)*k;b.yaw=-Math.atan2(b.tz-b.sz,b.tx-b.sx);y=hAt(b.x,b.z)+Math.sin(k*Math.PI)*Math.min(14,b.dist*0.5)+ (k<1?0.3:0);fl=1+Math.sin(now/45)*0.25;if(k>=1){b.fly=0;b.hx=b.x;b.hz=b.z;}}
    else{b.ph+=rdt;if(b.hop<=0&&rnd()<rdt*0.9){b.hop=0.28;b.yaw+=(rnd()-0.5)*1.6;}
      if(b.hop>0){b.hop-=rdt;const k=1-b.hop/0.28;y+=Math.sin(k*Math.PI)*0.12;b.x+=Math.cos(-b.yaw)*rdt*1.3;b.z+=Math.sin(-b.yaw)*rdt*1.3;if(Math.hypot(b.x-b.hx,b.z-b.hz)>7){b.yaw=-Math.atan2(b.hz-b.z,b.hx-b.x);}}
      else pitch=-Math.max(0,Math.sin(b.ph*4))*0.45;}
    setM(magIM,i,b.x,y,b.z,b.yaw,pitch,0,b.sc,b.sc*fl);});
  if(mags.length){magIM.visible=anyMag;if(anyMag)magIM.instanceMatrix.needsUpdate=true;}
  // 물까치
  if(blueC){const nb=near(blueC[0],blueC[1])||CR._raid;blueIM.visible=!!nb;
    if(nb){blues.forEach((b,i)=>{b.a+=b.w*rdt;
      let x,z,y;if(CR._raid&&out){const k=Math.sin(t*1.7+b.ph);x=px+Math.cos(b.a*1.6)*(2.5+b.r*0.3);z=pz+Math.sin(b.a*1.6)*(2.5+b.r*0.3);y=hAt(px,pz)+2.6+k*1.1;}
      else{x=blueC[0]+Math.cos(b.a)*b.r;z=blueC[1]+Math.sin(b.a)*b.r;y=hAt(blueC[0],blueC[1])+b.h+Math.sin(t*2+b.ph)*0.6;}
      setM(blueIM,i,x,y,z,CR._raid?-Math.atan2(Math.cos(b.a*1.6),-Math.sin(b.a*1.6)):-(b.a+Math.PI/2),0,0.3,1.3,1.3*(1+Math.sin(now/40+i)*0.3));});
      if(blues.length)blueIM.instanceMatrix.needsUpdate=true;}}
  // 청설모
  let anySq=false;
  sqs.forEach((q,i)=>{if(!near(q.x,q.z)){sqIM.setMatrixAt(i,ZERO);return;}anySq=true;const dp=Math.hypot(px-q.x,pz-q.z);
    if(dp<4.5&&q.flee<=0&&out){q.flee=1.6;q.yaw=-Math.atan2(q.z-pz,q.x-px);q.run=0;}
    let y=hAt(q.x,q.z),pitch=0,sc=1.5;
    if(q.flee>0){q.flee-=rdt;q.x+=Math.cos(-q.yaw)*rdt*6;q.z+=Math.sin(-q.yaw)*rdt*6;y+=Math.abs(Math.sin(t*16))*0.12;if(q.flee<=0){q.hx=q.x;q.hz=q.z;q.sit=1.5;}}
    else if(q.run>0){q.run-=rdt;q.x+=Math.cos(-q.yaw)*rdt*3.2;q.z+=Math.sin(-q.yaw)*rdt*3.2;y+=Math.abs(Math.sin(t*14))*0.08;}
    else{q.sit-=rdt;pitch=0.9;y+=0.04;if(q.sit<=0){q.run=0.4+rnd()*0.8;q.sit=1+rnd()*3;const back=Math.hypot(q.x-q.hx,q.z-q.hz)>6;q.yaw=back?-Math.atan2(q.hz-q.z,q.hx-q.x):q.yaw+(rnd()-0.5)*2.5;}}
    if(!free(q.x,q.z,0.2)){q.x=q.hx;q.z=q.hz;}
    setM(sqIM,i,q.x,y,q.z,q.yaw,pitch,0,sc);});
  if(sqs.length){sqIM.visible=anySq;if(anySq)sqIM.instanceMatrix.needsUpdate=true;}
  // 잉어
  if(pond){const nearP=near(pond.c[0],pond.c[1]);const auto=h>=2&&h<4;const charge=CR._force==null?auto:!!CR._force;const frozen=sea==="winter";const showCarp=nearP&&(!frozen||charge);const showEyes=showCarp&&(night||charge);eyeIM.visible=showEyes;
    for(const im of carpIM)im.visible=showCarp;
    chargeSp.visible=nearP&&charge;CR.charging=charge;
    if(showCarp){
      const pd=Math.hypot(px-pond.c[0],pz-pond.c[1]);
      carps.forEach((c,i)=>{const im=carpIM[c.k];
        let x,z,yaw,y=pond.level-0.02;
        if(charge){const n=carps.length,off=(i-(n-1)/2)*0.7,bx=pond.c[0]+pond.ux*pond.edge,bz=pond.c[1]+pond.uz*pond.edge;x=bx-pond.uz*off-pond.ux*0.45;z=bz+pond.ux*off-pond.uz*0.45;yaw=-Math.atan2(pond.uz,pond.ux);y+=frozen?0.1:0.01+Math.sin(t*3+i)*0.005;}
        else{c.a+=c.w*rdt;c.ph+=rdt;const r=c.r+Math.sin(c.ph*0.3)*0.6;x=pond.c[0]+Math.cos(c.a)*r;z=pond.c[1]+Math.sin(c.a)*r;yaw=-(c.a+(c.w>0?Math.PI/2:-Math.PI/2));y+=Math.sin(c.ph*0.7)*0.025;}
        const wig=charge?0:Math.sin(t*5+c.ph)*0.12;setM(im,c.slot,x,y,z,yaw+wig,0,0,1.35);
        // 눈: 3초마다 깜박, 플레이어가 6m 안이면 꺼짐(밤), 충전 중이면 계속 켜짐
        const on=charge?(Math.sin(t*2+i*0.4)>-0.6):(((t+c.blink)%3)<0.35&&pd>6);
        if(showEyes&&on){const cy=Math.cos(yaw),sy=-Math.sin(yaw);for(const s of [-1,1]){const ex=x+cy*0.35-sy*s*0.095,ez=z+sy*0.35+cy*s*0.095;M.makeTranslation(ex,y+0.05,ez);eyeIM.setMatrixAt(i*2+(s>0?1:0),M);}}
        else if(showEyes){eyeIM.setMatrixAt(i*2,ZERO);eyeIM.setMatrixAt(i*2+1,ZERO);}});
      for(const im of carpIM)im.instanceMatrix.needsUpdate=true;if(showEyes)eyeIM.instanceMatrix.needsUpdate=true;}}
  // 고라니: 멀리서만
  let anyGor=false;
  gors.forEach((g,i)=>{const c=camPos();const dc=Math.hypot(c.x-g.x,c.z-g.z);if(dc>320||g.gone>0){if(g.gone>0)g.gone-=rdt;if(g.gone<=0&&g.flee<=0){g.x=g.hx;g.z=g.hz;}gorIM.setMatrixAt(i,ZERO);return;}
    anyGor=true;
    const dp=Math.hypot(px-g.x,pz-g.z);let y=hAt(g.x,g.z),pitch=0;
    if(g.flee<=0&&dp<35&&out){g.flee=3.2;const a=Math.atan2(g.z-pz,g.x-px);g.vx=Math.cos(a)*9;g.vz=Math.sin(a)*9;g.yaw=-a;}
    if(g.flee>0){g.flee-=rdt;g.x+=g.vx*rdt;g.z+=g.vz*rdt;y+=Math.abs(Math.sin(t*9))*0.45;pitch=Math.sin(t*9)*0.15;if(g.flee<=0)g.gone=40+rnd()*40;}
    else{g.graze-=rdt;pitch=g.graze>0?-0.35:0;if(g.graze<-3){g.graze=3+rnd()*6;g.yaw+=(rnd()-0.5)*1.5;}}
    setM(gorIM,i,g.x,y,g.z,g.yaw,pitch,0,1);});
  if(gors.length){gorIM.visible=anyGor;if(anyGor)gorIM.instanceMatrix.needsUpdate=true;}
  roeTick(rdt,h,sea,px,pz,out,now);
 }catch(e){if(!CR._err){CR._err=1;console.warn("CRITTERS tick",e);}}
 requestAnimationFrame(tick);}
requestAnimationFrame(tick);
CR.carpCharge=v=>{CR._force=v==null?null:!!v;return CR._force;};
CR.raid=on=>{CR._raid=!!on;return CR._raid;};
CR.pond=pond;CR.spots=SPOT;CR._list={mags,blues,sqs,carps,gors,roes};
// 노루 API: 안내 노루 켜기/옮기기(퀘스트), 흰 노루 강제(테스트), 목록
CR.roe={list:roes,guide,IM:roeIM,IMW:roeW,
  guideOn(x,z,yaw){guide.active=true;guide.x=guide.hx=x;guide.z=guide.hz=z;guide.tx=guide.tz=null;if(yaw!=null)guide.yaw=yaw;guide.look=true;return guide;},
  guideOff(){guide.active=false;guide.tx=guide.tz=null;},
  goTo(x,z,spd){guide.tx=x;guide.tz=z;if(spd)guide.spd=spd;return guide;},
  white(on){CR._roeWhite=!!on;whiteDay=-2;roeWhite();return roes.some(r=>r.white);},
  get whiteToday(){return roes.some(r=>r.white);},
  visible(){const m=new T.Matrix4();return roes.filter((d,i)=>{if(d.white){if(!roeW.torso.visible)return false;roeW.torso.getMatrixAt(0,m);}else{if(!roeIM.torso.visible)return false;roeIM.torso.getMatrixAt(i,m);}return m.elements[0]!==0||m.elements[1]!==0||m.elements[2]!==0;});}};
CR.spawnAt=(kind,x,z)=>{const L2={magpie:mags,squirrel:sqs,gorani:gors,roe:roes.filter(r=>!r.guide)}[kind];if(!L2||!L2.length)return false;const o=L2[0];o.x=o.hx=x;o.z=o.hz=z;o.fly=0;o.flee=0;o.gone=0;return true;};

/* ═════════ 소품: window.Props ═════════ */
const PR=window.Props=window.Props||{};
const texCache={};
function textTex(key,draw,w=512,h=128){if(texCache[key])return texCache[key];const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace||tx.colorSpace;tx.anisotropy=2;return texCache[key]=tx;}
const FONT="'IBM Plex Sans KR','Do Hyeon',sans-serif";
function fitText(g,s,max,size,weight="bold"){let z=size;do{g.font=`${weight} ${z}px ${FONT}`;z-=2;}while(g.measureText(s).width>max&&z>10);}
const matCache={};const lam=(key,tex)=>matCache[key]||(matCache[key]=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}));
const geoCache={};const once=(k,f)=>geoCache[k]||(geoCache[k]=f());
// 식판 (위가 +y, 약 0.42×0.3m)
const trayGeo=(base)=>merge([box(base,0,0.012,0,0.42,0.024,0.3),box("#fbfaf5",-0.1,0.03,0.06,0.17,0.02,0.12),box("#e9776b",0.1,0.03,0.06,0.17,0.02,0.12),
  box("#5a8f4e",-0.13,0.03,-0.08,0.1,0.02,0.09),box("#ffd54a",0,0.03,-0.08,0.1,0.02,0.09),box("#d62839",0.13,0.03,-0.08,0.1,0.02,0.09)]);
PR.tray=(o={})=>{const g=new T.Group();const m=new T.Mesh(once("tray"+(o.gold?"g":""),()=>trayGeo(o.gold?"#f0b33a":"#c9d1d8")),MAT);m.castShadow=true;g.add(m);return g;};
// 메뉴판 텍스처
function menuTex(title,lines,bg="#24343f"){return textTex("menu|"+title+"|"+lines.join("|")+bg,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle="#f0b33a";g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);
  g.fillStyle="#f0b33a";g.textAlign="center";g.textBaseline="middle";fitText(g,title,w-40,46);g.fillText(title,w/2,52);
  g.fillStyle="#f6f1e4";lines.slice(0,5).forEach((s,i)=>{fitText(g,s,w-50,34,"600");g.fillText(s,w/2,118+i*54);});},256,400);}
// 입간판 (A자 칠판)
PR.menuBoard=(lines,o={})=>{const g=new T.Group();const fr=new T.Mesh(once("aframe",()=>merge([box("#6b4f36",0,0.55,0.12,0.62,1.1,0.04,-0.2),box("#6b4f36",0,0.55,-0.12,0.62,1.1,0.04,0.2)])),MAT);fr.castShadow=true;g.add(fr);
  const tx=menuTex(o.title||"오늘의 학식",lines),face=once("menu-face",()=>new T.PlaneGeometry(0.52,0.84));
  for(const s of [1,-1]){const p=new T.Mesh(face,lam("mb"+tx.uuid,tx));p.position.set(0,0.58,s*0.145);p.rotation.x=s*-0.2;if(s<0)p.rotation.y=Math.PI;g.add(p);}return g;};
// 배식대: 스테인리스 카운터 + 반찬통 4 + 밥솥 + 식판 더미 + 위 메뉴판
PR.counter=(o={})=>{const menus=o.menus||["제육볶음","된장국","계란말이","김치"];const g=new T.Group();
  const cols=["#b5482a","#c9a36a","#ffd54a","#d62839","#5a8f4e","#e9776b"];
  const base=once("counter",()=>merge([box("#c9ced6",0,0.45,0,2.4,0.9,0.7),box("#9aa3ad",0,0.91,0,2.44,0.03,0.74),box("#7d868f",0,0.45,0.36,2.3,0.7,0.01),
    box("#dfe9f1",0,1.28,0.12,2.3,0.02,0.4,0.35,0,0),box("#9aa3ad",-1.15,1.1,0.12,0.03,0.4,0.03),box("#9aa3ad",1.15,1.1,0.12,0.03,0.4,0.03),
    cyl("#e8ecf2",-0.95,1.08,-0.1,0.2,0.32),cyl("#9aa3ad",-0.95,1.25,-0.1,0.21,0.03),...[0,1,2,3,4,5].map(i=>box("#c9d1d8",0.95,0.95+i*0.03,-0.12,0.42,0.024,0.3))]));
  const m=new T.Mesh(base,MAT);m.castShadow=true;g.add(m);
  menus.slice(0,4).forEach((s,i)=>{const pan=new T.Mesh(once("pan"+i+cols[i%cols.length],()=>merge([box("#9aa3ad",0,0,0,0.38,0.05,0.3),box(cols[i%cols.length],0,0.022,0,0.34,0.02,0.26)])),MAT);pan.position.set(-0.55+i*0.4,0.94,-0.08);g.add(pan);});
  const tx=menuTex(o.title||"오늘의 메뉴",menus);const board=new T.Mesh(new T.PlaneGeometry(0.7,1.1),lam("ct"+tx.uuid,tx));board.position.set(0,2.0,-0.3);g.add(board);
  const leg=new T.Mesh(once("ctpole",()=>merge([cyl("#5d6b75",-0.3,1.45,-0.32,0.02,1.1),cyl("#5d6b75",0.3,1.45,-0.32,0.02,1.1)])),MAT);g.add(leg);g.userData.menus=menus;return g;};
// 축제 부스: 줄무늬 천막 + 탁자(천) + 간판
PR.booth=(o={})=>{const title=o.title||"동아리 부스",sub=o.sub||"",col=o.color||"#e9776b";const g=new T.Group();
  const frame=once("boothF",()=>merge([...[[-1.4,-1],[1.4,-1],[-1.4,1],[1.4,1]].map(([x,z])=>cyl("#d8d8d8",x,1.15,z,0.035,2.3)),box("#d8d8d8",0,2.3,-1,2.84,0.04,0.04),box("#d8d8d8",0,2.3,1,2.84,0.04,0.04)]));
  g.add(new T.Mesh(frame,MAT));
  const roof=once("boothR"+col,()=>{const p=[];for(let i=0;i<6;i++){const c=i%2?"#f6f1e4":col;const x=-1.25+i*0.5;p.push(box(c,x,2.62,-0.5,0.5,0.04,1.15,-0.5,0,0),box(c,x,2.62,0.5,0.5,0.04,1.15,0.5,0,0));}
    for(let i=0;i<12;i++){const c=i%2?"#f6f1e4":col;p.push(part(CONE,c,-1.375+i*0.25,2.24,1.03,Math.PI,0,0,0.25,0.18,0.02));}return merge(p);});
  const r=new T.Mesh(roof,MAT);r.castShadow=true;g.add(r);
  const table=once("boothT"+col,()=>merge([box("#f6f1e4",0,0.74,0.65,2.4,0.04,0.7),box(col,0,0.45,1.0,2.4,0.6,0.01),box(col,-1.2,0.45,0.65,0.01,0.6,0.7),box(col,1.2,0.45,0.65,0.01,0.6,0.7),box("#f6f1e4",0,0.6,1.005,2.38,0.06,0.005)]));
  g.add(new T.Mesh(table,MAT));
  // 탁자 위 소품: o.items = ["flyer","cup","snack","box","plant"] (없으면 전단, 컵, 과자)
  const items=o.items||["flyer","cup","snack"];const IG={flyer:()=>merge([box("#ffffff",0,0.005,0,0.21,0.01,0.3,0,0.2,0),box("#9ad1ff",0.03,0.015,0.02,0.21,0.01,0.3,0,-0.15,0)]),cup:()=>merge([0,1,2].map(i=>cyl("#f3efe6",i*0.09,0.05,0,0.035,0.1))),snack:()=>merge([cyl("#f3efe6",0,0.02,0,0.14,0.04),part(ICO,"#d99a4e",0,0.06,0,0,0,0,0.2,0.07,0.2)]),box:()=>box("#c9a36b",0,0.1,0,0.3,0.2,0.22),plant:()=>merge([cyl("#b5653a",0,0.06,0,0.06,0.12),part(ICO,"#5a8f4e",0,0.18,0,0,0,0,0.16,0.16,0.16)])};
  items.slice(0,5).forEach((k,i)=>{if(!IG[k])return;const m=new T.Mesh(once("bi"+k,IG[k]),MAT);m.position.set(-0.8+i*0.42,0.76,0.62);g.add(m);});
  const tx=textTex("booth|"+title+"|"+sub+col,(c2,w,h)=>{c2.fillStyle="#f6f1e4";c2.fillRect(0,0,w,h);c2.fillStyle=col;c2.fillRect(0,0,w,14);c2.fillRect(0,h-14,w,14);c2.fillStyle="#2b2633";c2.textAlign="center";c2.textBaseline="middle";
    fitText(c2,title,w-30,sub?56:66);c2.fillText(title,w/2,sub?52:h/2);if(sub){c2.fillStyle="#5d6b75";fitText(c2,sub,w-40,30,"600");c2.fillText(sub,w/2,98);}});
  const sign=new T.Mesh(new T.PlaneGeometry(2.5,0.62),lam("bs"+tx.uuid,tx));sign.position.set(0,1.86,1.07);g.add(sign);g.userData={title,sub,color:col};return g;};
// 현수막: 두 기둥 + 천
PR.banner=(text,o={})=>{const w=o.w||5,col=o.color||"#c0392b",bg=o.bg||"#fff3c4";const g=new T.Group();
  g.add(new T.Mesh(once("banP"+w,()=>merge([cyl("#888",-w/2,1.7,0,0.05,3.4),cyl("#888",w/2,1.7,0,0.05,3.4)])),MAT));
  const tx=textTex("ban|"+text+col+bg,(c2,W,H)=>{c2.fillStyle=bg;c2.fillRect(0,0,W,H);c2.fillStyle=col;c2.textAlign="center";c2.textBaseline="middle";fitText(c2,text,W-30,64);c2.fillText(text,W/2,H/2+3);},768,112);
  const cl=new T.Mesh(new T.PlaneGeometry(w-0.1,(w-0.1)*112/768),lam("bn"+tx.uuid,tx));cl.position.y=2.9;g.add(cl);g.userData={text};return g;};
PR.place=(obj,x,z,rotY=0)=>{obj.position.set(x,hAt(x,z),z);obj.rotation.y=rotY;scene.add(obj);return obj;};
PR.remove=obj=>{if(obj&&obj.parent)obj.parent.remove(obj);};
PR.fair=(x,z,list,o={})=>{const dir=o.dir||0,gap=o.gap||3.4,out=[];const ux=Math.cos(dir),uz=-Math.sin(dir);
  list.forEach((b,i)=>{const off=(i-(list.length-1)/2)*gap;const bx=x+ux*off,bz=z+uz*off;out.push(PR.place(PR.booth(typeof b==="string"?{title:b}:b),bx,bz,dir));});return out;};
PR.lib=()=>({part,merge,box,cyl,MAT});

/* 식당 앞 '오늘의 학식' 입간판 (날마다 메뉴가 바뀜) */
const MENU=[["제육볶음","된장찌개","콩나물무침"],["돈까스","크림스프","양배추샐러드"],["카레라이스","미역국","단무지"],["순두부찌개","계란말이","김치"],["비빔밥","북엇국","깍두기"],["치킨마요","유부장국","샐러드"],["짜장면","탕수육","단무지"],["김치볶음밥","어묵국","계란후라이"],["불고기덮밥","시금치된장국","잡채"],["떡볶이","순대","튀김"]];
const boards=[];{
  // 진입 차도나 계단에 걸리는 식당만 입구 옆 빈 곳을 쓴다.
  const sites={"65":[265.7,452.9],"30-2":[-33.55,529.25],"76":[400.26,147.67],"109":[111.5,100.4],"125":[680.4,-641.65],"127":[699.3,-616.4]};
  for(const d of doorsOf(G.FOODS||[]).slice(0,10)){
    const p=sites[d.b.dong];
    const [x,z]=p&&Math.hypot(p[0]-d.x,p[1]-d.z)<8?p:[d.x+d.nx*2.6-d.nz*5.2,d.z+d.nz*2.6+d.nx*5.2];
    if(!free(x,z,.5))continue;
    boards.push({x,z,rot:Math.atan2(d.nx,d.nz),k:boards.length,obj:null});
  }
}
let menuDay=-1,menuGround,menuDeck;
function menuRefresh(c=window.__lean&&G.camera?.position){
  let day=0;try{day=G.dayIdx();}catch(e){}
  const ground=window.Roads?.surfaceH,deck=window.B75?.walkingSurface,changed=day!==menuDay;
  const align=changed||ground!==menuGround||deck!==menuDeck;
  menuDay=day;menuGround=ground;menuDeck=deck;
  for(const b of boards){
    const d=c?Math.hypot(c.x-b.x,c.z-b.z):0;
    if(changed){
      if(b.obj){PR.remove(b.obj);b.obj=null;}
      b.menu=MENU[(day*3+b.k*7)%MENU.length];
    }
    // Prepare the lettering before the 140 m visibility threshold.
    const fresh=!b.obj;
    if(fresh){
      if(window.__lean&&d>=190)continue;
      const m=b.menu;
      b.obj=PR.place(PR.menuBoard(["A "+m[0],"B "+m[1],"+ "+m[2]]),b.x,b.z,b.rot);
    }
    if(c)b.obj.visible=d<140;
    if(!fresh&&!align)continue;
    // Shift the feet by 7 mm again if the terrace loads late.
    const y=G.standingHeight?.(b.x,b.z);
    if(Number.isFinite(y)){b.obj.position.y=y-.007;b.obj.userData.__pfDone=1;}
  }
}
menuRefresh();setInterval(()=>{try{menuRefresh(camPos());}catch(e){}},2000);
stats.menuBoard=boards.length;CR.menuBoards=boards;
console.log("[CRITTERS] ready",JSON.stringify(stats));
try{window.dispatchEvent(new CustomEvent("props:ready"));}catch(e){}
}
})();

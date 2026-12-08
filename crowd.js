/* 캠퍼스 인파 (crowd.js) — window.Crowd
   사용자 요청(2026-11-29): "사람들이 만든 캐릭터들도 많이 스폰되서 돌아다니게 해줘. 로그아웃하더라도. 그리고 스폰되는 npc들도 많도록 하게 해."
   1) 인파: 이야기 NPC(index.html의 npcs 72명, 소문, 퀘스트, 관계는 그대로) 말고, 캠퍼스를 오가는 가벼운 행인.
      데스크톱 보통 기준 한낮 약 160명(이야기 NPC와 합쳐 230명 안팎), 휴대폰 약 26명(합쳐 100명 안팎).
      - 시간대 밀도: 새벽 적게, 점심 학식 붐빔, 수업 시간 강의동, 저녁 도서관과 동아리, 밤엔 기숙사와 정문 쪽만. 주말엔 강의동이 비고 잔디밭이 찬다. 축제 날 많이, 비 오면 조금 적게.
      - 지역 분포: 신분(새내기, 고학번, 대학원생, 교수, 교직원, 관광객, 등산객, 동네 주민)마다 시간대별로 가고 싶은 곳(학식, 강의동, 도서관, 연구동, 기숙사, 동아리, 정문, 잔디밭, 관악산 등산로)이 다르고, 가까운 곳을 더 잘 고른다.
      - 길은 게임 길 그래프(astar, 인도와 횡단보도 우선)를 따른다. 경로는 캐시하고 한 프레임에 쓰는 시간을 정해 둔다.
   2) 분신 원경: net.js가 고른 부재중 캐릭터(분신) 가운데 멀리 있는 것을 같은 인스턴스 메시로 그 사람의 옷, 머리 색으로 그린다(가까운 몇 명만 꾸미기 전체 모습과 이름표).
   성능
   - 모든 사람을 셰이더 하나, 인스턴스 메시 두 개(가까운 상세, 먼 저폴리)로 그린다: 그리기 호출 2회(+그림자 1회). 팔다리 흔들기, 옷 색, 가방, 모자 유무까지 정점 셰이더에서.
   - 화면 밖은 그리지 않고(절두체 검사), 시야 반경(데스크톱 460m, 휴대폰 260m) 밖은 숨긴다. 먼 사람과 화면 밖 사람은 4~16프레임에 한 번만 움직임을 계산한다.
   - 프레임 시간을 재서 느리면 그리는 수를 줄이고 넉넉하면 되돌린다(휴대폰 30fps, 데스크톱 45fps 기준).
   설정: 설정 > 화면 > 인파(낮음, 보통, 많음; 이 기기에만 저장). 주소 ?crowd=0.5 처럼 배율(0이면 끔).
   외부 API: window.Crowd = {ready, level, mult, set(level), stats(), ghostCaps(), setGhosts(list), ghostLine(c), hotspots} */
(function(){
"use strict";
const T=window.THREE;if(!T||window.Crowd)return;
const QS=new URLSearchParams(location.search);
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const LSK="snu.crowd.v1"; // gwanak 접두어를 쓰지 않는다: 서버 세이브에 실려 다른 기기(휴대폰)로 옮겨 가지 않게
const LEVELS={low:0.5,mid:1,high:1.6};
let ST={};try{ST=JSON.parse(localStorage.getItem(LSK)||"{}")||{};}catch(e){}
const qc=QS.get("crowd");const QM=qc!=null&&qc!==""&&isFinite(+qc)?Math.max(0,Math.min(3,+qc)):null;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const CLASSIC_AVATAR=QS.get("avatar")==="classic";
const API=window.Crowd={ready:false,off:QM===0||!CLASSIC_AVATAR,level:LEVELS[ST.level]?ST.level:"mid",get mult(){return QM!=null?QM:LEVELS[API.level];},hotspots:[]};
const BASE=MOBILE?26:160;            // 보통 단계 한낮(밀도 1) 기준 활동 인원
const POOL_K=1.25;                    // 축제 날 여유분까지 만들어 둔다(평소 최대 80%만 나옴)
const VIEW_R=MOBILE?260:460,NEAR_R=MOBILE?55:95;
let H32=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
let seed=90210;const rnd=()=>{seed=(seed*1103515245+12345)>>>0;return seed/4294967296;};
const pick=a=>a[Math.floor(rnd()*a.length)];

/* ───────── 분신 원경 묶음 크기 (net.js가 부른다) ───────── */
API.ghostCaps=function(){
  if(API.off)return {full:40,fullR:300,lod:0,r:300};
  const m=API.mult;return MOBILE?{full:Math.max(3,Math.round(6*Math.min(1.3,m))),fullR:55,lod:Math.round(36*m),r:260}
    :{full:Math.max(6,Math.round(16*Math.min(1.3,m))),fullR:85,lod:Math.round(110*m),r:440};};

/* ───────── 분신 대사: 신분다운 짧은 말 (주인이 비운 자리를 지키는 분신) ───────── */
const LINES={
  student:[L("주인은 지금 자는 중이라 제가 대신 수업 들으러 가요.","My owner is asleep, so I'm off to class in their place."),L("학식 줄 서는 건 분신이 해도 똑같이 길어요.","The cafeteria line is just as long for a stand-in."),L("출석은 제가 부를게요, 대답은 못 하지만요.","I'll show up for roll call. I just can't answer.")],
  grad:[L("교수님이 찾으시면 실험 돌리는 중이라고 해 주세요.","If the professor asks, say I'm running an experiment."),L("주인은 퇴근했는데 저는 연구실에 남았어요. 익숙해요.","My owner went home, but I'm still at the lab. I'm used to it."),L("논문은 분신이 써 주지 않더라고요.","Turns out stand-ins don't write your thesis.")],
  prof:[L("면담은 주인이 돌아오면 다시 잡아 주세요.","Book office hours again when my owner is back."),L("오늘 강의 자료는 제가 미리 띄워 놨어요.","I put today's slides up early.")],
  staff:[L("민원은 접수만 해 둘게요. 처리는 주인이 해요.","I'll take the request. My owner will handle it."),L("행정관 커피는 분신도 못 참아요.","Even a stand-in can't resist the admin office coffee.")],
  hiker:[L("주인 대신 연주대까지 다녀오는 길이에요.","Hiking up to Yeonjudae for my owner."),L("관악산은 분신 다리로 올라도 숨이 차요.","Gwanaksan leaves even a stand-in out of breath.")],
  cook:[L("오늘 배식은 제가 맡았어요. 국은 넉넉히!","I'm on serving duty today. Plenty of soup!")],
  rider:[L("콜 들어오면 주인한테 넘길게요.","I'll pass any orders to my owner.")],
  guard:[L("순찰 중이에요. 주인은 교대하고 쉬러 갔어요.","On patrol. My owner went off shift.")],
  exchange:[L("주인은 고향 시간이라 자고 있어요. 저는 학식 체험 중!","It's night back home for my owner. I'm trying the cafeteria!")],
  gosi:[L("주인 대신 중도 자리 맡아 두는 중이에요.","Holding a library seat for my owner.")],
  alum:[L("나 때는 분신도 없었는데 말이야.","Back in my day we didn't even have stand-ins.")],
  visitor:[L("견학 버스 놓치면 안 되는데 길을 잃었어요.","I can't miss the tour bus, but I'm lost.")],
  resident:[L("강아지 산책 시키러 나왔어요. 주인은 집에 있어요.","Out walking the dog. My owner stayed home.")],
  driver:[L("다음 셔틀은 주인이 몰아요.","My owner drives the next shuttle.")],
  cat:[L("냐아. (주인은 자리에 없다는 뜻 같다)","Meow. (Seems to mean the owner is away.)")],
  duck:[L("꽥. (자하연 한 바퀴 도는 중)","Quack. (Doing a lap of Jahayeon.)")],
  _:[L("주인은 잠깐 자리를 비웠어요. 쪽지 남겨 주시면 전해 드릴게요.","My owner stepped away. Leave a note and I'll pass it on."),L("저는 분신이에요. 주인이 접속하면 바로 바뀌어요.","I'm a stand-in. I swap out the moment my owner logs in.")]};
API.ghostLine=function(c){const a=(c&&LINES[c.role])||[];const all=a.concat(LINES._);const k=H32((c&&c.id)+":"+Math.floor(Date.now()/600000));return all[k%all.length];};

if(API.off){API.ready=true;API.stats=()=>({off:true});API.setGhosts=()=>{};API.set=lv=>{if(LEVELS[lv]){API.level=lv;ST.level=lv;try{localStorage.setItem(LSK,JSON.stringify(ST));}catch(e){}}};return;}

/* ───────── 사람 지오메트리: 정점마다 색 칸(aSlot), 팔다리(aLimb), 선택 부품(aOpt) ───────── */
// 칸: 0 윗옷, 1 바지, 2 피부, 3 머리, 4 신발, 5 눈(검정), 6 소품(가방, 모자)
// 팔다리: 1 왼다리, 2 오른다리, 3 왼팔, 4 오른팔 (엉덩이 0.86, 어깨 1.4를 축으로 셰이더가 흔든다)
// 선택 부품: 비트 1 가방, 2 모자, 4 긴 머리, 16 안경. 음수면 그 비트가 없을 때만 보인다
const BOXG=new T.BoxGeometry(1,1,1).toNonIndexed(),ICOG=new T.IcosahedronGeometry(0.5,1),ICO0=new T.IcosahedronGeometry(0.5,0);
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3();
function part(geo,slot,limb,opt,x,y,z,sx,sy,sz,rx){const g=(geo.index?geo.toNonIndexed():geo.clone());
  _m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(rx||0,0,0)),_s.set(sx,sy,sz));g.applyMatrix4(_m);
  const n=g.attributes.position.count;g.setAttribute("aSlot",new T.BufferAttribute(new Float32Array(n).fill(slot),1));
  g.setAttribute("aLimb",new T.BufferAttribute(new Float32Array(n).fill(limb),1));g.setAttribute("aOpt",new T.BufferAttribute(new Float32Array(n).fill(opt),1));
  for(const k of Object.keys(g.attributes))if(!["position","normal","aSlot","aLimb","aOpt"].includes(k))g.deleteAttribute(k);return g;}
function merge(ps){let n=0;for(const p of ps)n+=p.attributes.position.count;const out=new T.BufferGeometry();
  for(const [k,w] of [["position",3],["normal",3],["aSlot",1],["aLimb",1],["aOpt",1]]){const a=new Float32Array(n*w);let o=0;for(const p of ps){a.set(p.attributes[k].array,o);o+=p.attributes[k].array.length;}out.setAttribute(k,new T.BufferAttribute(a,w));}
  for(const p of ps)p.dispose();out.computeBoundingSphere();return out;}
const bx=(s,l,o,x,y,z,w,h,d,rx)=>part(BOXG,s,l,o,x,y,z,w,h,d,rx);
function nearGeo(){const p=[];
  p.push(bx(1,0,0,0,0.92,0,0.38,0.16,0.22),bx(0,0,0,0,1.16,0,0.42,0.48,0.24),bx(0,0,0,0,1.38,0,0.46,0.1,0.25),bx(2,0,0,0,1.47,0,0.1,0.08,0.1));
  p.push(part(ICOG,2,0,0,0,1.62,0,0.26,0.3,0.27));
  p.push(part(ICOG,3,0,-2,0,1.69,-0.02,0.29,0.2,0.3),bx(3,0,0,0,1.62,-0.1,0.25,0.18,0.08));
  p.push(bx(3,0,4,0,1.44,-0.13,0.27,0.34,0.07),bx(3,0,4,-0.13,1.52,-0.02,0.04,0.24,0.16),bx(3,0,4,0.13,1.52,-0.02,0.04,0.24,0.16));
  p.push(bx(5,0,0,-0.055,1.63,0.13,0.035,0.035,0.02),bx(5,0,0,0.055,1.63,0.13,0.035,0.035,0.02),bx(5,0,16,0,1.635,0.14,0.22,0.02,0.02));
  p.push(bx(6,0,1,0,1.15,-0.2,0.34,0.42,0.16),part(ICOG,6,0,2,0,1.71,0,0.28,0.14,0.29),bx(6,0,2,0,1.7,0.16,0.22,0.02,0.14));
  for(const [sx,lb] of [[-1,1],[1,2]])p.push(bx(1,lb,0,sx*0.1,0.46,0,0.17,0.8,0.19),bx(4,lb,0,sx*0.1,0.04,0.04,0.18,0.08,0.28));
  for(const [sx,lb] of [[-1,3],[1,4]])p.push(bx(0,lb,0,sx*0.29,1.18,0,0.12,0.46,0.13),bx(2,lb,0,sx*0.29,0.87,0.01,0.1,0.14,0.1));
  return merge(p);}
function farGeo(){const p=[];
  p.push(bx(0,0,0,0,1.14,0,0.44,0.56,0.25),bx(1,0,0,0,0.9,0,0.38,0.12,0.22),part(ICO0,2,0,0,0,1.6,0,0.28,0.32,0.28),bx(3,0,-2,0,1.71,-0.02,0.27,0.12,0.28),bx(6,0,2,0,1.72,0.02,0.3,0.12,0.33),bx(6,0,1,0,1.15,-0.2,0.32,0.4,0.14));
  for(const [sx,lb] of [[-1,1],[1,2]])p.push(bx(1,lb,0,sx*0.1,0.43,0,0.17,0.86,0.19));
  for(const [sx,lb] of [[-1,3],[1,4]])p.push(bx(0,lb,0,sx*0.29,1.1,0,0.12,0.6,0.13));
  return merge(p);}

/* ───────── 재질: 람버트 + 색 칸, 팔다리 흔들기 ───────── */
function makeMat(){const m=new T.MeshLambertMaterial({color:0xffffff});
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace("#include <common>",`#include <common>
attribute float aSlot;attribute float aLimb;attribute float aOpt;attribute vec3 iC0;attribute vec3 iC1;attribute vec3 iC2;attribute vec3 iC3;attribute vec3 iC4;attribute vec3 iAnim;
varying vec3 vCrCol;float crA;float crPy;`)
    .replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
{float sw=sin(iAnim.x)*iAnim.y;crA=aLimb<0.5?0.0:aLimb<1.5?sw:aLimb<2.5?-sw:aLimb<3.5?-sw*0.8:sw*0.8;crPy=aLimb<2.5?0.86:1.4;
 float c=cos(crA),s=sin(crA);objectNormal=vec3(objectNormal.x,objectNormal.y*c-objectNormal.z*s,objectNormal.y*s+objectNormal.z*c);}`)
    .replace("#include <begin_vertex>",`#include <begin_vertex>
{float c=cos(crA),s=sin(crA);float py=transformed.y-crPy;transformed=vec3(transformed.x,py*c-transformed.z*s+crPy,py*s+transformed.z*c);
 float o=abs(aOpt);if(o>0.5){bool has=mod(floor(iAnim.z/o),2.0)>0.5;if((aOpt>0.0&&!has)||(aOpt<0.0&&has))transformed=vec3(0.0,1.2,0.0);}
 float shoe=mod(floor(iAnim.z/8.0),2.0);
 vCrCol=aSlot<0.5?iC0:aSlot<1.5?iC1:aSlot<2.5?iC2:aSlot<3.5?iC3:aSlot<4.5?mix(vec3(0.03),vec3(0.8),shoe):aSlot<5.5?vec3(0.015):iC4;}`);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vCrCol;").replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=vCrCol;");};
  m.customProgramCacheKey=()=>"crowd-v1";return m;}

/* ───────── 그리기 묶음 ───────── */
const R={near:null,far:null,mat:null,cap:0,ms:0};
function mkIM(geo,cap){const g=geo.clone();const att={};for(const k of ["iC0","iC1","iC2","iC3","iC4","iAnim"]){const a=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);att[k]=a;}
  const im=new T.InstancedMesh(g,R.mat,cap);im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.frustumCulled=false;im.count=0;im.name="crowd";im.userData.att=att;return im;}
let NEARG=null,FARG=null;
function alloc(cap){const G=window.__g;if(!R.mat)R.mat=makeMat();if(!NEARG){NEARG=nearGeo();FARG=farGeo();}
  for(const k of ["near","far"])if(R[k]){G.scene.remove(R[k]);R[k].geometry.dispose();R[k].dispose&&R[k].dispose();}
  R.near=mkIM(NEARG,cap);R.far=mkIM(FARG,cap);R.cap=cap;R.near.castShadow=shadowOK();R.near.receiveShadow=false;R.far.castShadow=false;
  G.scene.add(R.near,R.far);}
const shadowOK=()=>!MOBILE&&!(window.GFX&&GFX.tier==="low");
addEventListener("gwanak:gfx",()=>{if(R.near)R.near.castShadow=shadowOK();});

/* ───────── 색 묶음 ───────── */
const SKIN=["#f1d2b3","#e8c09c","#d9a982","#f5dcc4","#c68e63","#a0704a"],HAIR=["#1d1a18","#2b211b","#3a2a1e","#4a3426","#15151a","#6b4a2e","#8b6a4a"],GRAY=["#b9b9b9","#8f8f8f","#d6d6d6"];
const ACC=["#222222","#3b4a6b","#7a2e2e","#2e5e4e","#1f2a44","#7a1f2a","#d9c7a0"];
const FALLBACK={fresh:{top:["#f2c94c","#9ad1ff","#ffffff","#ff9e9e","#b5e48c","#cdb4db"],bot:["#3b5b8a","#2f3e55","#4d6a9a"]},senior:{top:["#24324a","#5a4a3a","#3d3d46","#6d1f2a"],bot:["#2c2c33","#3b4250","#5c5246"]},
  grad:{top:["#6f7f8f","#8c8170","#556070","#7a6a8a"],bot:["#3a3a40","#46423c"]},prof:{top:["#232c3d","#3a3630","#4a4f5a"],bot:["#2a2d36","#3a3630"]},club:{top:["#ff6b6b","#4ecdc4","#ffd93d","#6c5ce7"],bot:["#2f3542","#3b5b8a"]},
  staff:{top:["#f7f7f2"],bot:["#3a3a3a"]},admin:{top:["#e8ecf2","#dfe6dd","#f0e8de"],bot:["#2e3440","#3b3b44"]},tour:{top:["#ff8fc4","#ffffff","#a0e7e5","#ffd6a5"],bot:["#c8b6a6","#5c7aea"]},
  hiker:{top:["#ff4d6d","#ff9f1c","#2ec4b6","#e71d36","#7b2cbf","#06d6a0"],bot:["#3d3a33","#4a4e3c","#2f3b4a"]}};
const SEASON_TOP=["#1c2230","#3d3d46","#24324a","#5c4a3a","#e8ecf2","#2f3e55"]; // 겨울 패딩 색
const col=new T.Color();const rgb=h=>{col.set(h);return [col.r,col.g,col.b];};
const ARCHS=[["fresh",30],["senior",18],["grad",12],["club",5],["prof",4],["admin",6],["tour",8],["hiker",10],["resident",4],["exchange",3]];
const ARCH_LOOK={resident:"senior",exchange:"tour"};
function makeLook(arch){const LK=(window.ASSETS&&ASSETS.looks)||{};const k=ARCH_LOOK[arch]||arch;const lk=LK[k]&&LK[k].top?LK[k]:(FALLBACK[k]||FALLBACK.fresh);
  const winter=(()=>{try{const m=new Date().getMonth();return m===11||m<2;}catch(e){return false;}})();
  let top=pick(lk.top);if(winter&&(arch==="fresh"||arch==="senior"||arch==="grad")&&rnd()<0.5)top=pick(SEASON_TOP);
  const old=arch==="prof"||(arch==="resident"&&rnd()<0.5);let fl=0;
  if(arch==="fresh"&&rnd()<0.65)fl|=1;if(arch==="hiker")fl|=1|2;if(arch==="senior"&&rnd()<0.35)fl|=2;if(arch==="tour"&&rnd()<0.5)fl|=2;if(arch==="exchange")fl|=1;
  if(arch==="grad"&&rnd()<0.3)fl|=1;if(rnd()<0.32&&arch!=="hiker")fl|=4;if((arch==="grad"||arch==="prof")&&rnd()<0.55)fl|=16;if(rnd()<0.55&&arch!=="prof")fl|=8;
  return {c:[rgb(top),rgb(pick(lk.bot)),rgb(pick(SKIN)),rgb(old?pick(GRAY):pick(HAIR)),rgb(pick(ACC))],fl,h:0.94+rnd()*0.12,w:0.92+rnd()*0.16};}
// 분신(부재중 캐릭터)의 차림: 꾸미기 look이 있으면 그 색, 없으면 몸 색(body)과 id에서 나온 고정 색
const ghostLookCache=new Map();
function ghostLook(c){const key=c.id+"|"+JSON.stringify(c.look||null)+"|"+c.role;let g=ghostLookCache.get(key);if(g)return g;
  const l=c.look||{},h=H32(c.id),hx=v=>typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v);
  const top=hx(l.top)?l.top:hx(l.body)?l.body:"#3f6fb5",bot=hx(l.bot)?l.bot:["#2f3e55","#3b5b8a","#2c2c33","#5c5246"][h%4];
  const skin=hx(l.skin)?l.skin:SKIN[(h>>>3)%SKIN.length],hair=hx(l.hair)?l.hair:HAIR[(h>>>6)%HAIR.length],acc=hx(l.hatc)?l.hatc:hx(l.packc)?l.packc:ACC[(h>>>9)%ACC.length];
  let fl=0;if((l.back&&l.back!=="none")||c.role==="hiker"||(!l.kind&&c.role==="student"&&h%3))fl|=1;if((l.hat&&l.hat!=="none")||c.role==="hiker")fl|=2;if(/long|bob|pony/.test(l.hs||""))fl|=4;
  if(/glass/.test(l.face||""))fl|=16;if(!hx(l.shoe)||col.set(l.shoe).getHSL({h:0,s:0,l:0}).l>0.5)fl|=8;
  g={c:[rgb(top),rgb(bot),rgb(skin),rgb(hair),rgb(acc)],fl,h:Math.max(0.85,Math.min(1.15,+l.h||1)),w:Math.max(0.85,Math.min(1.2,+l.w||1))};
  if(ghostLookCache.size>600)ghostLookCache.clear();ghostLookCache.set(key,g);return g;}

/* ───────── 가고 싶은 곳(핫스팟) ───────── */
let HS=[];const KINDS=["FOOD","LECT","LIB","LAB","DORM","CLUB","GATE","PARK","MOUNT","ADMIN","FEST"];
function buildHotspots(G){const out=[],seen=new Set();
  const add=(x,z,k,cap,door,name)=>{if(!isFinite(x)||!isFinite(z))return;const key=k+Math.round(x/4)+","+Math.round(z/4);if(seen.has(key))return;seen.add(key);
    let node=-1;try{node=G.nearestNode(x,z);}catch(e){}if(node<0)return;out.push({x,z,k,cap:cap||1,door:!!door,node,name:name||""});};
  const doorOf=b=>{const n=b&&b.door!=null&&G.NODES[b.door];return n?[n[0],n[1]]:b&&b.c?[b.c[0],b.c[1]]:null;};
  const addB=(list,k,cap)=>{for(const b of list||[]){const d=doorOf(b);if(d)add(d[0],d[1],k,cap,true,b.label||b.name);}};
  addB(G.FOODS,"FOOD",1.6);addB(G.LECTS,"LECT",1);addB(G.LIBS,"LIB",1.3);if(G.LIB)addB([G.LIB],"LIB",2);addB(G.LABS,"LAB",1);addB(G.DORMS,"DORM",1.2);addB(G.CLUBS,"CLUB",0.8);
  if(G.SU)addB([G.SU],"CLUB",1.5),addB([G.SU],"FOOD",1.5);if(G.ADMIN)addB([G.ADMIN],"ADMIN",1.4);
  if(G.GATE)add(G.GATE[0],G.GATE[1],"GATE",2.2,true,"정문");
  const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
  if(G.JAHA&&G.JAHA.p){const c=cen(G.JAHA.p);add(c[0]+14,c[1]+10,"PARK",1.4,false,"자하연");}
  if(G.BUDLE&&G.BUDLE.p){const c=cen(G.BUDLE.p);add(c[0],c[1],"PARK",1.6,false,"버들골");add(c[0],c[1],"MOUNT",0.8,false,"버들골");}
  add(-45,160,"PARK",1.3,false,"잔디"); /*i18n-skip*/
  try{const t=window.ASSETS&&ASSETS.spots&&ASSETS.spots.trail;if(t&&t[0])add(t[0][0],t[0][1],"MOUNT",2,false,"관악산 등산로");}catch(e){}
  try{if(window.Landmarks&&Landmarks.list)for(const l of Landmarks.list().slice(0,30))if(l&&isFinite(l.x))add(l.x,l.z,"PARK",0.5,false,l.name||"");}catch(e){}
  return out;}
// 신분별 시간대 욕구 [끝 시각, {종류:가중치}] (주말, 축제는 아래에서 고친다)
const PLAN={
  fresh:[[7,{DORM:4,GATE:1}],[9,{LECT:3,FOOD:1,GATE:2}],[11.5,{LECT:5,LIB:1,PARK:1}],[13.5,{FOOD:7,PARK:1.5,LECT:1}],[18,{LECT:4,LIB:2,PARK:1.5,CLUB:1}],[19.5,{FOOD:4,GATE:1.5,CLUB:1}],[23,{LIB:2,CLUB:2.5,DORM:1.5,GATE:1,PARK:0.6}],[24,{DORM:4,GATE:2}]],
  senior:[[8,{DORM:3,GATE:2}],[11.5,{LECT:3,LIB:3}],[13.5,{FOOD:6,PARK:1}],[18,{LECT:2.5,LIB:3,LAB:1}],[19.5,{FOOD:3,GATE:2}],[23.5,{LIB:4,CLUB:1,GATE:1}],[24,{DORM:2,GATE:3}]],
  grad:[[9,{GATE:2,DORM:2}],[12,{LAB:6,LIB:1}],[13.3,{FOOD:6}],[18,{LAB:6,LECT:1}],[19,{FOOD:4}],[24,{LAB:5,DORM:1,GATE:1}]],
  club:[[10,{DORM:3}],[12,{CLUB:3,LECT:2}],[13.5,{FOOD:5,PARK:1}],[18,{CLUB:3,PARK:2,LECT:1}],[24,{CLUB:4,PARK:1.5,FOOD:1,GATE:1}]],
  prof:[[8.5,{GATE:3}],[12,{LAB:4,LECT:3,ADMIN:1}],[13.3,{FOOD:5}],[18,{LECT:3,LAB:3,ADMIN:1.5}],[24,{GATE:4}]],
  admin:[[8.5,{GATE:3}],[12,{ADMIN:5,LIB:1}],[13,{FOOD:5}],[18,{ADMIN:5,LECT:1}],[24,{GATE:4}]],
  tour:[[9,{GATE:3}],[17,{GATE:2,PARK:3,LIB:2,FOOD:1}],[24,{GATE:4}]],
  hiker:[[6,{GATE:2}],[11,{MOUNT:5,GATE:2,PARK:1}],[14,{MOUNT:3,FOOD:2,PARK:1}],[18,{GATE:3,MOUNT:2,PARK:1}],[24,{GATE:4}]],
  resident:[[9,{PARK:4,GATE:2,MOUNT:1}],[17,{PARK:2,GATE:2,FOOD:1}],[21,{PARK:4,GATE:2}],[24,{GATE:3}]],
  exchange:[[9,{DORM:3}],[12,{LECT:3,GATE:1}],[13.5,{FOOD:5}],[18,{PARK:3,LECT:2,LIB:1}],[24,{DORM:2,CLUB:1,PARK:1}]]};
function wantAt(arch,h,wkend,fest){const pl=PLAN[arch]||PLAN.fresh;let w=pl[pl.length-1][1];for(const [e,o] of pl)if(h<e){w=o;break;}
  if(!wkend&&!fest)return w;const o=Object.assign({},w);
  if(wkend){if(o.LECT)o.LECT*=0.15;if(o.LAB)o.LAB*=0.5;if(o.ADMIN)o.ADMIN*=0.1;o.PARK=(o.PARK||0.6)*2;o.MOUNT=(o.MOUNT||0.3)*1.6;}
  if(fest&&h>=10&&h<22){o.FEST=5;o.PARK=(o.PARK||0.5)*1.5;}
  return o;}
// 시간대 밀도(활동 비율). 새벽 적게, 점심 최대, 밤엔 적게
const DENS=[[0,0.12],[5,0.07],[6.5,0.18],[8,0.6],[9,0.8],[11.5,0.85],[12.3,1],[13.3,0.95],[14,0.8],[17,0.85],[18.5,0.78],[20,0.6],[21.5,0.42],[23,0.22],[24,0.12]];
function densAt(h){for(let i=1;i<DENS.length;i++)if(h<=DENS[i][0]){const a=DENS[i-1],b=DENS[i],t=(h-a[0])/(b[0]-a[0]||1);return a[1]+(b[1]-a[1])*t;}return 0.12;}
let rain=false;addEventListener("gwanak:weather",e=>{rain=!!(e.detail&&e.detail.rain);});
function festNow(){try{return window.Festival&&Festival.active&&Festival.active()?Festival.site:null;}catch(e){return null;}}
function targetFrac(G){const h=G.hourOf(),wk=(G.wday?G.wday():0)>=5;let d=densAt(h)*(wk?0.65:1)*(rain?0.75:1);const f=festNow();if(f&&h>=9&&h<23)d=Math.min(1/0.8,d*1.3+0.1);return Math.min(1,d*0.8);}

/* ───────── 길 ───────── */
const pathCache=new Map();const PQ=[];
function pathNodes(G,a,b){const k=a+">"+b;let p=pathCache.get(k);if(p)return p;let ids=null;try{ids=G.astar(a,b);}catch(e){}
  p=ids&&ids.length>1?ids.map(i=>G.NODES[i]):null;if(pathCache.size>900)pathCache.clear();pathCache.set(k,p||[]);return p||[];}

/* ───────── 행인 ───────── */
const W=[];API.walkers=W;let G=null,frame=0,budget=1,lastFps=60;
function makeWalker(i){let r=rnd()*100,arch="fresh";for(const [a,w] of ARCHS){if(r<w){arch=a;break;}r-=w;}
  const lk=makeLook(arch);return {i,arch,lk,st:0,x:0,z:0,y:0,yaw:rnd()*6.28,path:null,pi:0,lane:(rnd()-0.5)*2.4,v:72+rnd()*16,t:0,ph:rnd()*6.28,amp:0,dest:null,acc:0,dist:1e9,vis:false,want:false};}
function chooseDest(w,fx,fz,doorOnly){const h=G.hourOf(),wk=(G.wday?G.wday():0)>=5,f=festNow();const want=wantAt(w.arch,h,wk,!!f);
  if(f&&want.FEST&&(!doorOnly)&&rnd()<want.FEST/(want.FEST+4))return {x:f[0]+(rnd()-0.5)*30,z:f[1]+(rnd()-0.5)*30,k:"FEST",node:G.nearestNode(f[0],f[1]),door:false,cap:2};
  let tot=0;const sc=CH;sc.length=0;
  for(const s of HS){const kw=want[s.k];if(!kw||s===w.dest)continue;if(doorOnly&&!s.door)continue;const d=Math.hypot(s.x-fx,s.z-fz);const v=kw*s.cap/(1+d/220);sc.push(v,s);tot+=v;}
  if(!tot)return HS.length?HS[Math.floor(rnd()*HS.length)]:null;let r=rnd()*tot;for(let i=0;i<sc.length;i+=2){r-=sc[i];if(r<=0)return sc[i+1];}return sc[sc.length-1];}
const CH=[];
function spot(s){// 머무는 자리: 핫스팟 둘레 2~8m, 건물 안은 피한다
  for(let k=0;k<4;k++){const a=rnd()*6.283,r=2+rnd()*(s.k==="PARK"||s.k==="FEST"?14:6);const x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;if(!G.buildingAt||!G.buildingAt(x,z,0.4))return [x,z];}return [s.x,s.z];}
function idleAt(w,s,t){const p=spot(s);w.x=p[0];w.z=p[1];w.dest=s;w.st=2;w.t=t;w.path=null;w.yaw=rnd()*6.283;}
function spawn(w,initial){// 문에서 나온다(처음에는 여기저기 머무는 중으로 둔다)
  const s=chooseDest(w,G.P.x+(rnd()-0.5)*900,G.P.z+(rnd()-0.5)*900,!initial);if(!s)return false;idleAt(w,s,initial?rnd()*6:0.2+rnd()*1.5);return true;}
function plan(w){const s=chooseDest(w,w.x,w.z,false);if(!s){w.t=3;return;}w.st=3;PQ.push([w,s]);}
function runPaths(maxMs){const t0=performance.now();let n=0;while(PQ.length&&(n===0||performance.now()-t0<maxMs)){const [w,s]=PQ.shift();n++;if(w.st!==3)continue;
  const from=G.nearestNode(w.x,w.z);const nodes=pathNodes(G,from,s.node);const end=spot(s);
  w.path=[[w.x,w.z]];for(const q of nodes)w.path.push([q[0],q[1]]);w.path.push(end);w.pi=1;w.dest=s;w.st=1;}}
function stepWalker(w,gdt,active,target){
  if(w.st===2){w.t-=gdt;if(w.t>0)return;
    // 사람이 너무 많으면 건물로 들어간다(문 앞이거나 멀리 있을 때만, 눈앞에서 사라지지 않게)
    if(active.n>target&&(w.dest&&w.dest.door||w.dist>70)){w.st=0;w.vis=false;active.n--;return;}
    plan(w);return;}
  if(w.st!==1||!w.path)return;let bud=w.v*gdt;const P=w.path;
  while(bud>1e-6&&w.pi<P.length){const q=P[w.pi],dx=q[0]-w.x,dz=q[1]-w.z,d=Math.hypot(dx,dz);
    if(d<=bud){w.x=q[0];w.z=q[1];bud-=d;w.pi++;}else{w.x+=dx/d*bud;w.z+=dz/d*bud;bud=0;}
    if(d>0.05)w.yaw=Math.atan2(dx,dz);}
  w.moved=true;if(w.pi>=P.length){const s=w.dest;const k=s?s.k:"";const h=G.hourOf();
    const stay=k==="FOOD"&&h>11&&h<14?6+rnd()*10:k==="LECT"||k==="LAB"||k==="LIB"?2+rnd()*6:k==="PARK"||k==="FEST"?4+rnd()*12:1.5+rnd()*5;
    w.st=2;w.t=stay;w.path=null;}}

/* ───────── 분신 원경(net.js가 매 프레임 넘긴다) ───────── */
let GH=[];const ghPh=new Map();
API.setGhosts=function(list){GH=list||[];};

/* ───────── 매 프레임 ───────── */
const fr=new T.Frustum(),pm=new T.Matrix4(),sp=new T.Sphere(new T.Vector3(),1.6);
let last=performance.now(),fpsAcc=0,fpsN=0,fpsT=0,denseT=0,target=0,activeN={n:0};
function poolSize(){return Math.round(BASE*API.mult*POOL_K);}
function resize(){const n=poolSize();while(W.length<n)W.push(makeWalker(W.length));if(W.length>n){for(const w of W.slice(n))if(w.st)activeN.n--;W.length=n;}
  const cap=n+API.ghostCaps().lod+8;if(cap>R.cap)alloc(Math.ceil(cap*1.2));}
function writeInst(im,idx,x,y,z,yaw,lk,ph,amp){const a=im.instanceMatrix.array,o=idx*16,s=1.12*lk.h,sw=s*lk.w,c=Math.cos(yaw),sn=Math.sin(yaw);
  a[o]=c*sw;a[o+1]=0;a[o+2]=-sn*sw;a[o+3]=0;a[o+4]=0;a[o+5]=s;a[o+6]=0;a[o+7]=0;a[o+8]=sn*sw;a[o+9]=0;a[o+10]=c*sw;a[o+11]=0;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1;
  const at=im.userData.att,j=idx*3;for(let k=0;k<5;k++){const cc=lk.c[k],arr=at["iC"+k].array;arr[j]=cc[0];arr[j+1]=cc[1];arr[j+2]=cc[2];}
  const an=at.iAnim.array;an[j]=ph;an[j+1]=amp;an[j+2]=lk.fl;}
const yAt=(x,z)=>G.hAt(x,z)+(window.Roads&&Roads.lift?Roads.lift(x,z):0);
function tick(now){requestAnimationFrame(tick);if(!G||!R.near)return;
  const rdt=Math.min(0.1,(now-last)/1000);last=now;frame++;if(document.hidden)return;const t0=performance.now();
  // 프레임 예산: 3초마다 FPS를 보고 그리는 수를 줄이거나 되돌린다
  fpsAcc+=rdt;fpsN++;if(fpsAcc>=3){lastFps=fpsN/fpsAcc;const lo=MOBILE?28:45,hi=MOBILE?40:57;if(lastFps<lo&&budget>0.35)budget*=0.8;else if(lastFps>hi&&budget<1)budget=Math.min(1,budget*1.12);fpsAcc=0;fpsN=0;}
  const sp_=G.speed||0,gdt0=rdt*Math.min(sp_,3)/10;   // 게임 분. 배속이 아주 크면 3배까지만(눈앞에서 순간이동 방지)
  denseT-=rdt;if(denseT<=0){denseT=1;target=Math.round(W.length*targetFrac(G));}
  // 모자라면 한 프레임에 한두 명씩 문에서 나온다
  if(activeN.n<target){for(let k=0;k<2&&activeN.n<target;k++){const w=W[(frame*7+k*13)%W.length];if(w&&w.st===0){if(spawn(w,false))activeN.n++;}}}
  runPaths(MOBILE?1.2:2.5);
  const cam=G.camera,cx=cam.position.x,cz=cam.position.z;pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
  const nearCap=Math.round((MOBILE?40:150)*budget*Math.min(1.5,API.mult)),drawCap=Math.round(R.cap*budget);
  let nN=0,nF=0;const N=R.near,F=R.far;
  // 분신 원경 먼저(사람이 만든 캐릭터가 우선)
  for(const a of GH){if(nN+nF>=drawCap)break;const lk=ghostLook(a.c);const d=Math.hypot(a.x-cx,a.z-cz);if(d>VIEW_R)continue;
    const y=yAt(a.x,a.z);sp.center.set(a.x,y+1,a.z);if(!fr.intersectsSphere(sp))continue;
    let g=ghPh.get(a.id);if(!g){g={ph:H32(a.id)%628/100,amp:0,x:a.x,z:a.z};ghPh.set(a.id,g);if(ghPh.size>800)ghPh.clear();}
    const mv=Math.hypot(a.x-g.x,a.z-g.z);g.x=a.x;g.z=a.z;g.ph+=Math.min(mv,1.2)*3.2;g.amp+=((mv>0.01||a.mv?0.7:0)-g.amp)*Math.min(1,rdt*8);
    if(d<NEAR_R&&nN<nearCap)writeInst(N,nN++,a.x,y,a.z,a.yaw||0,lk,g.ph,g.amp);else writeInst(F,nF++,a.x,y,a.z,a.yaw||0,lk,g.ph,g.amp);}
  // 행인: 화면에 보이는 사람은 매 프레임, 화면 밖이나 시야 밖은 16프레임에 한 번 움직인다(밀린 시간은 모아서).
  // 예전엔 조금 떨어진 사람을 4프레임에 한 번 옮기고 발 높이를 8프레임에 한 번 재서, 걸을 때 덜덜 끊기고 비탈에서 위아래로 튀었다
  for(const w of W){if(!w.st||w.contactActive)continue;w.acc+=gdt0;const b=w.dist<VIEW_R&&w.vis?1:16;
    if((frame+w.i)%b===0){w.moved=false;stepWalker(w,w.acc,activeN,target);w.acc=0;if(!w.st)continue;w.dist=Math.hypot(w.x-cx,w.z-cz);}
    if(w.dist>VIEW_R||nN+nF>=drawCap){w.vis=false;continue;}
    let y=w.y;
    if(w.y===0||w.st!==1&&frame%8===w.i%8)y=w.y=yAt(w.x,w.z);
    else if(w.st===1&&(w.dist<NEAR_R*1.6||frame%2===w.i%2)){const h=yAt(w.x,w.z);y=w.y=Math.abs(h-w.y)<1.2?w.y+(h-w.y)*Math.min(1,rdt*(w.dist<NEAR_R*1.6?24:12)):h;}
    sp.center.set(w.x,y+1,w.z);w.vis=fr.intersectsSphere(sp);if(!w.vis)continue;
    const mv=w.st===1;w.amp+=((mv?0.7:0)-w.amp)*Math.min(1,rdt*8);if(mv)w.ph+=Math.min(w.v*gdt0,1.2)*3.2;
    if(w.dist<NEAR_R&&nN<nearCap)writeInst(N,nN++,w.x,y,w.z,w.yaw,w.lk,w.ph,w.amp);else writeInst(F,nF++,w.x,y,w.z,w.yaw,w.lk,w.ph,w.amp);}
  for(const [im,n] of [[N,nN],[F,nF]]){im.count=n;im.visible=n>0;if(n){im.instanceMatrix.needsUpdate=true;for(const k in im.userData.att)im.userData.att[k].needsUpdate=true;}}
  R.drawn=[nN,nF];const tc=performance.now()-t0;R.ms=R.ms*0.95+tc*0.05;}

/* ───────── 설정 > 화면 > 인파 ───────── */
API.set=function(lv){if(!LEVELS[lv])return;API.level=lv;ST.level=lv;try{localStorage.setItem(LSK,JSON.stringify(ST));}catch(e){}if(G&&R.near){resize();target=Math.round(W.length*targetFrac(G));}syncUI();};
function syncUI(){const seg=document.getElementById("ui-crowd-seg");if(!seg)return;seg.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===API.level));
  const n=document.getElementById("ui-crowd-note");if(n){const s=API.stats();n.innerHTML=`<span>${QM!=null?L("주소의 crowd 배율을 쓰는 중이에요.","Using the crowd multiplier from the address."):
    L("캠퍼스를 오가는 행인 수예요. 휴대폰이 느리면 낮음으로.","How many passers-by walk the campus. Pick Low if your phone lags.")}</span> <b>${s.active} / ${s.pool}</b>`;}}
function injectUI(){const row=document.getElementById("ui-gfx-row");if(!row||document.getElementById("ui-crowd-row"))return;
  const d=document.createElement("div");d.className="ui-row";d.id="ui-crowd-row";
  d.innerHTML=`<span>${L("인파","Crowds")}</span><span class="ui-seg" id="ui-crowd-seg" role="group" aria-label="${L("인파","Crowds")}"><button type="button" data-v="low">${L("낮음","Low")}</button><button type="button" data-v="mid">${L("보통","Medium")}</button><button type="button" data-v="high">${L("많음","High")}</button></span>`;
  const note=document.createElement("p");note.className="note";note.id="ui-crowd-note";
  const gn=document.getElementById("ui-gfx-note");(gn||row).after(d);d.after(note);
  d.querySelectorAll("button").forEach(b=>b.onclick=()=>API.set(b.dataset.v));syncUI();}
setInterval(()=>{if(document.hidden)return;injectUI();const s=document.getElementById("ui-crowd-row");if(s&&s.offsetParent)syncUI();},1500);

API.stats=function(){const npcs=G&&G.npcs?G.npcs.length:0;return {pool:W.length,active:activeN.n,target,npcs,total:npcs+activeN.n,drawn:R.drawn||[0,0],ghosts:GH.length,budget:Math.round(budget*100)/100,fps:Math.round(lastFps),mult:API.mult,level:API.level,mobile:MOBILE,hotspots:HS.length,paths:pathCache.size,queue:PQ.length,ms:Math.round(R.ms*100)/100};};

/* ───────── 시작: 게임과 에셋(등산로 표지 자리)이 준비된 뒤 ───────── */
(function wait(n){const g=window.__g;
  if(!g||!g.npcs||!g.NODES||!g.camera||!((window.ASSETS&&ASSETS.ready)||n>100)){if(n<600)setTimeout(()=>wait(n+1),200);return;}
  G=g;try{HS=buildHotspots(G);API.hotspots=HS;if(!HS.length)return;
    resize();target=Math.round(W.length*targetFrac(G));
    for(const w of W){if(activeN.n>=target)break;if(spawn(w,true))activeN.n++;}
    API.ready=true;requestAnimationFrame(tick);console.log("[Crowd] ready",API.stats());}catch(e){console.warn("[Crowd]",e);}})(0);
})();

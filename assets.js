/* 관악 3D 에셋 모듈 (assets.js)
   - index.html 본문을 거의 건드리지 않고, window.__g 가 준비되면 메시를 교체한다.
   - 사람: 역할별 로우폴리 캐릭터(정점색 1개 재질 공유), 걷기 애니메이션, 거리별 LOD.
   - 셔틀버스, 정문 조형물(ㅅ자 아치 + 탑), 정류장 쉼터, 가로등, 벤치(인스턴싱).
   - models/manifest.json 이 있으면 GLB/glTF(예: Meshy 생성 모델)로 교체한다. 공개 호스트가 .glb를 안 주므로 glTF JSON(base64 내장)을 .json 확장자로 둔다. 없으면 코드 모델 사용.
   manifest 형식: {"bus":{"file":"bus.glb","height":3.0,"rotY":0},"gate":{"file":"gate.glb","height":21},"cat":{"file":"cat.glb","height":0.45}}
   공개 API: window.ASSETS = {makePerson, setPlayerLook, looks, ready}
*/
(function(){
"use strict";
// Retain the Pages build, not the script element, across the async load.
const detailVersion=/(?:\?|&)v=([0-9a-f]{8})(?:[&#]|$)/i.exec(document.currentScript?.src||"")?.[1];
const T=THREE;
const MAT=new T.MeshLambertMaterial({vertexColors:true});
// People, vehicles and static props all draw with this same material.
MAT.userData.sharedProp=true;
MAT.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n#ifndef FLAT_SHADED\n{vec3 aN=normalize(vNormal),aV=normalize(vViewPosition);float aRim=pow(1.0-clamp(abs(dot(aN,aV)),0.0,1.0),2.8);totalEmissiveRadiance+=diffuseColor.rgb*aRim*0.14;}\n#endif\n");};
MAT.customProgramCacheKey=()=>"assets-rim-v1";
const col=new T.Color(),transform=new T.Matrix4(),move=new T.Vector3(),spin=new T.Quaternion(),angles=new T.Euler(),size=new T.Vector3();
let seed=1234567;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const pick=a=>a[Math.floor(rnd()*a.length)];

/* 여러 도형을 정점색이 들어간 하나의 BufferGeometry로 합친다 */
function part(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
  let base=pieces.get(geo);
  if(base===null){
    base=geo.index?geo.toNonIndexed():new T.BufferGeometry().copy(geo);
    base.deleteAttribute("uv");pieces.set(geo,base);
  }
  const g=base?base.clone():geo.index?geo.toNonIndexed():geo.clone();
  const m=transform.compose(move.set(x,y,z),spin.setFromEuler(angles.set(rx,ry,rz)),size.set(sx,sy,sz));
  g.applyMatrix4(m);col.set(color);const n=g.attributes.position.count,c=new Float32Array(n*3);
  for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b;}
  g.setAttribute("color",new T.BufferAttribute(c,3));
  if(!base)for(const k of Object.keys(g.attributes))if(!["position","normal","color"].includes(k))g.deleteAttribute(k);
  return g;}
function merge(parts){let n=0;for(const p of parts)n+=p.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),cc=new Float32Array(n*3);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);cc.set(p.attributes.color.array,o*3);o+=p.attributes.position.count;p.dispose();}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("color",new T.BufferAttribute(cc,3));
  g.computeBoundingSphere();return g;}
/* 꾸미기 확장 고리 (cosmetics.js): body(ex,parts,H) 몸에 붙는 소품(따로 한 메시로 합쳐 먼 거리에서 숨김), arm(ex,parts,right,H), leg(ex,parts,sx,H) 참이면 기본 신발을 그리지 않음, sleeve(ex,H) 소매 색 */
const HOOKS={body:[],arm:[],leg:[],sleeve:[]};
const BOX=new T.BoxGeometry(1,1,1),CYL=new T.CylinderGeometry(0.5,0.5,1,8),CYL6=new T.CylinderGeometry(0.5,0.5,1,6),ICO=new T.IcosahedronGeometry(0.5,1),CONE=new T.ConeGeometry(0.5,1,8),SPH=new T.SphereGeometry(0.5,8,6);
const pieces=new Map([BOX,CYL,CYL6,ICO,CONE,SPH].map(g=>[g,null]));
const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(BOX,c,x,y,z,rx,ry,rz,w,h,d);
const cyl=(c,x,y,z,r,h,rx=0,ry=0,rz=0,g=CYL)=>part(g,c,x,y,z,rx,ry,rz,r*2,h,r*2);

/* ───────── 사람 ───────── */
const SKIN=["#f1d2b3","#e8c09c","#d9a982","#f5dcc4","#c68e63"];
const HAIR=["#1d1a18","#2b211b","#3a2a1e","#4a3426","#15151a","#6b4a2e"];
const GRAY=["#b9b9b9","#8f8f8f","#d6d6d6","#7a7068"];
const LOOKS={
  fresh:{label:"새내기",top:["#f2c94c","#9ad1ff","#ffffff","#ff9e9e","#b5e48c","#cdb4db"],bot:["#3b5b8a","#2f3e55","#4d6a9a"],shoe:["#f5f5f5","#e8e8e8"],extra:["backpack","hood"]},
  senior:{label:"고학번",top:["#24324a","#5a4a3a","#3d3d46","#6d1f2a"],bot:["#2c2c33","#3b4250","#5c5246"],shoe:["#222","#e8e8e8"],extra:["cap","bag"]},
  grad:{label:"대학원생",top:["#6f7f8f","#8c8170","#556070","#7a6a8a"],bot:["#3a3a40","#46423c"],shoe:["#2a2a2a","#5b4636"],extra:["glasses","coffee","messy","bag"]},
  prof:{label:"교수",top:["#232c3d","#3a3630","#4a4f5a","#5c4a3a"],bot:["#2a2d36","#3a3630"],shoe:["#2a1d14","#151515"],extra:["blazer","tie","glasses","book","gray"]},
  club:{label:"동아리 회장",top:["#ff6b6b","#4ecdc4","#ffd93d","#6c5ce7"],bot:["#2f3542","#3b5b8a"],shoe:["#fff"],extra:["megaphone","cap"]},
  staff:{label:"식당 직원",top:["#f7f7f2"],bot:["#3a3a3a","#2b2b2b"],shoe:["#1f1f1f"],extra:["apron","chefcap"]},
  admin:{label:"교직원",top:["#e8ecf2","#dfe6dd","#f0e8de"],bot:["#2e3440","#3b3b44"],shoe:["#1a1a1a"],extra:["lanyard","vest","folder"]},
  tour:{label:"관광객",top:["#ff8fc4","#ffffff","#a0e7e5","#ffd6a5"],bot:["#c8b6a6","#5c7aea"],shoe:["#fff"],extra:["sunhat","camera"]},
  hiker:{label:"등산객",top:["#ff4d6d","#ff9f1c","#2ec4b6","#e71d36","#7b2cbf","#06d6a0"],bot:["#3d3a33","#4a4e3c","#2f3b4a"],shoe:["#5b4636","#3a2b20"],extra:["hikerhat","bigpack","poles","vest2"]},
  driver:{label:"셔틀 기사",top:["#cfe3f5","#e3eef7"],bot:["#2b3a55","#26324a"],shoe:["#1a1a1a"],extra:["cap","lanyard"]},
};
LOOKS.student=LOOKS.fresh;LOOKS.professor=LOOKS.prof;LOOKS.employee=LOOKS.admin;LOOKS.visitor=LOOKS.tour;

function buildPerson(kind,opt={},waiting=false){
  const L=LOOKS[kind]||LOOKS.fresh;const ex=new Set(opt.extra||L.extra); // opt.extra, shoe, h, hatc, packc, accc: 꾸미기(custom.js)가 넘기는 값
  const skin=opt.skin||pick(SKIN),hair=opt.hair||(ex.has("gray")?pick(GRAY):pick(HAIR)),top=opt.top||pick(L.top),bot=opt.bot||pick(L.bot),shoe=opt.shoe||pick(L.shoe);
  const sh=opt.h||(0.95+rnd()*0.1); // 키 편차
  const body=[],far=[];
  // 몸통 (엉덩이 0.86 ~ 어깨 1.42)
  body.push(box(bot,0,0.92,0,0.38,0.16,0.22));
  body.push(box(top,0,1.16,0,0.42,0.48,0.24));
  body.push(box(top,0,1.38,0,0.46,0.1,0.25)); // 어깨
  body.push(box(skin,0,1.47,0,0.1,0.08,0.1)); // 목
  body.push(part(ICO,skin,0,1.62,0,0,0,0,0.26,0.3,0.27)); // 머리
  // 머리카락
  if(ex.has("messy")){body.push(part(ICO,hair,0,1.70,-0.01,0,0,0,0.3,0.2,0.3));body.push(box(hair,0.08,1.79,0,0.08,0.06,0.08,0,0,0.5));}
  else if(!ex.has("chefcap")&&!ex.has("hikerhat")&&!ex.has("sunhat")&&!ex.has("bald"))body.push(part(ICO,hair,0,1.69,-0.02,0,0,0,0.29,0.2,0.3));
  if(!ex.has("bald"))body.push(box(hair,0,1.62,-0.1,0.25,0.18,0.08)); // 뒷머리
  // 머리 모양 (꾸미기)
  if(ex.has("long"))body.push(box(hair,0,1.44,-0.13,0.27,0.34,0.07),box(hair,-0.13,1.52,-0.02,0.04,0.24,0.16),box(hair,0.13,1.52,-0.02,0.04,0.24,0.16));
  if(ex.has("bob"))body.push(box(hair,-0.135,1.58,0,0.04,0.2,0.22),box(hair,0.135,1.58,0,0.04,0.2,0.22),box(hair,0,1.56,-0.12,0.27,0.14,0.06));
  if(ex.has("pony"))body.push(box(hair,0,1.7,-0.17,0.08,0.08,0.08),box(hair,0,1.56,-0.21,0.07,0.28,0.07,0.25,0,0));
  if(ex.has("bun"))body.push(part(ICO,hair,0,1.82,-0.04,0,0,0,0.13,0.12,0.13));
  // 눈
  body.push(box("#222",-0.055,1.63,0.13,0.035,0.035,0.02),box("#222",0.055,1.63,0.13,0.035,0.035,0.02));
  if(ex.has("glasses")){body.push(box("#111",0,1.635,0.14,0.22,0.02,0.02),box("#cfe3ee",-0.058,1.635,0.14,0.075,0.055,0.012),box("#cfe3ee",0.058,1.635,0.14,0.075,0.055,0.012));}
  if(ex.has("hood"))body.push(box(top,0,1.46,-0.15,0.34,0.16,0.08));
  if(ex.has("backpack"))body.push(box(opt.packc||pick(["#222","#3b4a6b","#7a2e2e","#2e5e4e"]),0,1.15,-0.2,0.34,0.42,0.16));
  if(ex.has("bag"))body.push(box("#3a2f28",0.24,0.98,0.04,0.06,0.26,0.3),box("#3a2f28",0,1.2,0.01,0.03,0.6,0.26,0,0,0.75));
  if(ex.has("blazer")){body.push(box(top,0,1.0,0.0,0.44,0.14,0.26));body.push(box("#f2f2f2",0,1.3,0.122,0.12,0.18,0.01));}
  if(ex.has("tie"))body.push(box(pick(["#8b1e2d","#1e3a8b","#2d6b3a"]),0,1.22,0.126,0.05,0.26,0.01));
  if(ex.has("apron"))body.push(box("#ffffff",0,1.0,0.125,0.36,0.5,0.01),box("#9fc3e8",0,1.25,0.127,0.2,0.08,0.005));
  if(ex.has("chefcap"))body.push(cyl("#ffffff",0,1.78,0,0.15,0.14));
  if(ex.has("lanyard"))body.push(box("#2a6fdb",0,1.3,0.123,0.02,0.2,0.01),box("#ffffff",0,1.17,0.13,0.08,0.1,0.01));
  if(ex.has("vest"))body.push(box(pick(["#2f3e55","#3b3b44","#5a4a3a"]),0,1.17,0,0.44,0.44,0.26));
  if(ex.has("vest2"))body.push(box("#222",-0.12,1.2,0.125,0.05,0.42,0.01),box("#222",0.12,1.2,0.125,0.05,0.42,0.01),box("#222",0,1.05,0.125,0.3,0.05,0.01));
  if(ex.has("cap")){const cc=opt.hatc||pick(["#1f2a44","#7a1f2a","#222","#f2f2f2"]);body.push(part(ICO,cc,0,1.71,0,0,0,0,0.28,0.14,0.29),box(cc,0,1.7,0.16,0.22,0.02,0.14));}
  if(ex.has("hikerhat")){const hc=opt.hatc||pick(["#d9c7a0","#556b2f","#3a3a3a"]);body.push(cyl(hc,0,1.73,0,0.16,0.1),cyl(hc,0,1.69,0,0.24,0.02));body.push(box("#ffffff",0,1.66,0.0,0.3,0.02,0.02));}
  if(ex.has("sunhat")){const hc=opt.hatc||pick(["#f4e3c1","#ffffff","#f7c8d8"]);body.push(cyl(hc,0,1.74,0,0.15,0.1),cyl(hc,0,1.7,0,0.3,0.02));}
  if(ex.has("bigpack")){const pc=opt.packc||pick(["#2e5e4e","#7a2e2e","#3b4a6b","#5c4a2a"]);body.push(box(pc,0,1.16,-0.22,0.38,0.56,0.2),box(pc,0,1.47,-0.22,0.3,0.1,0.18),box("#222",0,0.98,-0.31,0.3,0.06,0.04));}
  if(ex.has("camera"))body.push(box("#222",0,1.18,0.15,0.14,0.09,0.06),cyl("#444",0,1.18,0.19,0.03,0.04,Math.PI/2));
  // 꾸미기 전용 소품 (custom.js)
  {const hc=opt.hatc||"#7a1f2a",pc=opt.packc||"#3b4a6b",ac=opt.accc||"#e9776b";
  if(ex.has("beanie"))body.push(part(ICO,hc,0,1.73,-0.01,0,0,0,0.3,0.2,0.31),box(hc,0,1.67,0,0.3,0.05,0.31),part(ICO,"#f2f2f2",0,1.85,-0.01,0,0,0,0.08,0.08,0.08));
  if(ex.has("gradcap"))body.push(box("#16161c",0,1.76,0,0.22,0.08,0.22),box("#16161c",0,1.81,0,0.4,0.02,0.4,0,0.5,0),box("#ffd54a",0.15,1.74,0.12,0.02,0.14,0.02));
  if(ex.has("catears"))body.push(part(CONE,hc,-0.09,1.83,0,0,0,0,0.1,0.12,0.06),part(CONE,hc,0.09,1.83,0,0,0,0,0.1,0.12,0.06),box("#222",0,1.77,0,0.26,0.02,0.03));
  if(ex.has("headphone"))body.push(box("#222",0,1.79,0,0.3,0.03,0.05),cyl(ac,-0.15,1.63,0,0.06,0.05,0,0,Math.PI/2),cyl(ac,0.15,1.63,0,0.06,0.05,0,0,Math.PI/2));
  if(ex.has("sunglass"))body.push(box("#111",0,1.635,0.14,0.24,0.05,0.02));
  if(ex.has("mask"))body.push(box("#f4f6f8",0,1.565,0.132,0.17,0.085,0.02));
  if(ex.has("scarf"))body.push(box(ac,0,1.46,0,0.3,0.09,0.26),box(ac,0.08,1.32,0.13,0.08,0.24,0.02));
  if(ex.has("varsity"))body.push(box("#f2f2f2",0,0.95,0,0.44,0.05,0.25),box("#f2f2f2",0,1.43,0,0.3,0.03,0.26),box("#f2f2f2",0,1.2,-0.124,0.2,0.2,0.01),box("#f2f2f2",-0.1,1.3,0.124,0.07,0.08,0.01));
  if(ex.has("labcoat"))body.push(box("#f6f6f2",-0.14,1.1,0.005,0.17,0.66,0.26),box("#f6f6f2",0.14,1.1,0.005,0.17,0.66,0.26),box("#f6f6f2",0,1.1,-0.02,0.44,0.66,0.22),box("#2a6fdb",0.14,1.28,0.137,0.06,0.05,0.005));
  if(ex.has("guitar"))body.push(part(CYL,"#b5651d",0.02,1.05,-0.21,Math.PI/2,0,0,0.34,0.08,0.4),box("#3a2a1e",-0.1,1.42,-0.2,0.06,0.5,0.04,0,0,0.35),box("#222",0,1.2,0.125,0.04,0.56,0.01,0,0,-0.7));
  if(ex.has("ecobag"))body.push(box("#e8dcc0",0.25,0.95,0.02,0.05,0.3,0.28),box("#e8dcc0",0.23,1.25,0.02,0.02,0.34,0.03));
  if(ex.has("wings"))body.push(box("#ffffff",-0.2,1.25,-0.16,0.3,0.36,0.02,0,0.5,0.3),box("#ffffff",0.2,1.25,-0.16,0.3,0.36,0.02,0,-0.5,-0.3));
  // NPC 다양성, 계절 옷 (npc-looks.js, 2026-11-29): 롱패딩, 가디건, 트렌치, 이어폰, 자전거 끌기, 펼친 우산
  if(ex.has("longpad")){const pc=top;body.push(box(pc,0,0.93,0,0.52,1.02,0.32),box(pc,0,1.46,-0.04,0.4,0.16,0.3),part(ICO,pc,0,1.52,-0.12,0,0,0,0.36,0.22,0.16),box("#1a1a1f",0,0.93,0.162,0.02,1.0,0.005));for(const y of [0.62,0.86,1.1,1.32])body.push(box(new T.Color(pc).multiplyScalar(0.78).getStyle(),0,y,0,0.525,0.018,0.325));}
  if(ex.has("cardigan"))body.push(box(ac,-0.15,1.13,0.006,0.14,0.54,0.25),box(ac,0.15,1.13,0.006,0.14,0.54,0.25),box(ac,0,1.13,-0.01,0.44,0.54,0.23),box(ac,0,1.39,0,0.47,0.08,0.26));
  if(ex.has("trench")){const tc="#c8ad7f";body.push(box(tc,-0.135,1.02,0.008,0.18,0.82,0.27),box(tc,0.135,1.02,0.008,0.18,0.82,0.27),box(tc,0,1.02,-0.015,0.46,0.82,0.24),box("#a88c5c",0,1.0,0,0.47,0.05,0.28),box(tc,0,1.4,0,0.5,0.1,0.28));}
  if(ex.has("earbud"))body.push(box("#f6f6f2",-0.135,1.6,0.03,0.03,0.045,0.03),box("#f6f6f2",0.135,1.6,0.03,0.03,0.045,0.03));
  if(ex.has("bike")){const bc=opt.bikec||ac,BK="#22262b",tor=new T.TorusGeometry(0.3,0.025,4,14);
    body.push(part(tor,BK,0.5,0.32,0.52,0,Math.PI/2,0),part(tor,BK,0.5,0.32,-0.5,0,Math.PI/2,0),box(bc,0.5,0.6,0.0,0.035,0.035,0.9,0.1,0,0),box(bc,0.5,0.45,-0.22,0.035,0.38,0.035,0.5,0,0),box(bc,0.5,0.45,0.32,0.035,0.4,0.035,-0.4,0,0),box(bc,0.5,0.66,0.48,0.035,0.62,0.035,0.25,0,0),box(BK,0.5,0.96,0.55,0.5,0.03,0.03),box(BK,0.5,0.76,-0.28,0.1,0.04,0.2),box(BK,0.5,0.66,-0.28,0.025,0.16,0.025));}
  if(ex.has("rainumb")){const uc=ac;body.push(cyl("#3a3a3a",0.2,1.55,0.14,0.012,1.2),part(CONE,uc,0.2,2.18,0.14,0,0,0,1.15,0.32,1.15),cyl("#3a3a3a",0.2,2.36,0.14,0.01,0.06),box(skin,0.22,1.0,0.14,0.08,0.08,0.08));}
  // 윗옷
  if(ex.has("padding"))body.push(box(top,0,1.0,0,0.5,0.92,0.3),box(top,0,1.47,-0.13,0.36,0.14,0.12),box("#2a2a30",0,1.0,0.152,0.02,0.9,0.005));
  if(ex.has("check")){for(const y of [1.0,1.12,1.24,1.36])body.push(box("#1c2230",0,y,0,0.425,0.02,0.245));for(const x of [-0.14,0,0.14])body.push(box("#1c2230",x,1.16,0,0.02,0.48,0.245));}
  if(ex.has("jersey")){for(const x of [-0.15,-0.05,0.05,0.15])body.push(box("#f6f6f2",x,1.16,0,0.015,0.48,0.245));body.push(box("#f6f6f2",0,1.2,-0.124,0.16,0.18,0.01),box("#f6f6f2",0.1,1.3,0.124,0.08,0.08,0.01));}
  if(ex.has("raincoat"))body.push(box(ac,0,1.02,0,0.48,0.8,0.28),part(ICO,ac,0,1.67,-0.03,0,0,0,0.33,0.3,0.33));
  if(ex.has("track"))body.push(box("#f2f2f2",-0.215,1.16,0,0.01,0.48,0.06),box("#f2f2f2",0.215,1.16,0,0.01,0.48,0.06),box("#f2f2f2",0,1.3,0.122,0.02,0.2,0.01));
  if(ex.has("hanbok"))body.push(box("#f6f6f2",0,1.4,0.125,0.1,0.14,0.01,0,0,0.5),box(ac,0.06,1.24,0.13,0.05,0.26,0.01),box(ac,0.1,1.14,0.13,0.05,0.2,0.01,0,0,0.3));
  // 아래옷
  if(ex.has("skirt"))body.push(part(CYL,bot,0,0.76,0,0,0,0,0.5,0.34,0.36));
  if(ex.has("longskirt"))body.push(part(CYL,bot,0,0.56,0,0,0,0,0.52,0.74,0.38));
  // 머리에
  if(ex.has("bucket"))body.push(cyl(hc,0,1.75,0,0.15,0.1),part(CYL,hc,0,1.7,0,0,0,0,0.44,0.05,0.44));
  if(ex.has("beret"))body.push(part(ICO,hc,0.03,1.76,-0.01,0,0,0.15,0.34,0.1,0.33),cyl(hc,0,1.82,0,0.012,0.04));
  if(ex.has("straw"))body.push(cyl("#e6c98a",0,1.75,0,0.15,0.1),cyl("#e6c98a",0,1.7,0,0.32,0.02),cyl(ac,0,1.72,0,0.155,0.03));
  if(ex.has("helmet"))body.push(part(ICO,hc,0,1.69,-0.01,0,0,0,0.34,0.3,0.36),box("#1c2630",0,1.64,0.15,0.24,0.08,0.03));
  if(ex.has("hardhat"))body.push(part(ICO,"#ffd54a",0,1.72,0,0,0,0,0.32,0.2,0.33),box("#ffd54a",0,1.69,0.14,0.24,0.02,0.12));
  if(ex.has("crown")){body.push(cyl("#f0b33a",0,1.78,0,0.13,0.07,0,0,0,CYL6));for(let i=0;i<5;i++){const a=i/5*6.283;body.push(part(CONE,"#f0b33a",Math.sin(a)*0.12,1.85,Math.cos(a)*0.12,0,0,0,0.05,0.08,0.05));}}
  if(ex.has("bunny"))body.push(box("#f6f6f2",-0.07,1.9,0,0.06,0.26,0.03,0,0,0.12),box("#f6f6f2",0.07,1.9,0,0.06,0.26,0.03,0,0,-0.12),box("#ffb3c7",-0.07,1.9,0.016,0.03,0.18,0.005,0,0,0.12),box("#ffb3c7",0.07,1.9,0.016,0.03,0.18,0.005,0,0,-0.12),box("#222",0,1.77,0,0.26,0.02,0.03));
  if(ex.has("ribbon"))body.push(box(ac,-0.07,1.8,0,0.12,0.09,0.04,0,0,0.3),box(ac,0.07,1.8,0,0.12,0.09,0.04,0,0,-0.3),box(ac,0,1.79,0,0.05,0.05,0.05));
  if(ex.has("flower")){body.push(part(ICO,"#ffd54a",0.12,1.76,0.06,0,0,0,0.05,0.05,0.05));for(let i=0;i<5;i++){const a=i/5*6.283;body.push(part(ICO,ac,0.12+Math.cos(a)*0.045,1.76+Math.sin(a)*0.045,0.055,0,0,0,0.05,0.05,0.03));}}
  if(ex.has("santa"))body.push(part(CONE,"#d62839",0.02,1.86,-0.02,0,0,-0.25,0.3,0.3,0.3),cyl("#ffffff",0,1.72,0,0.16,0.06),part(ICO,"#ffffff",0.1,1.99,-0.02,0,0,0,0.08,0.08,0.08));
  if(ex.has("leaf"))body.push(box("#5a8f4e",0,1.83,0,0.12,0.02,0.07,0,0.4,0.3),cyl("#3a5a2d",0,1.8,0,0.008,0.05));
  // 얼굴에
  if(ex.has("roundglass"))body.push(part(CYL,"#111",-0.058,1.635,0.14,Math.PI/2,0,0,0.085,0.015,0.085),part(CYL,"#111",0.058,1.635,0.14,Math.PI/2,0,0,0.085,0.015,0.085),part(CYL,"#cfe3ee",-0.058,1.635,0.146,Math.PI/2,0,0,0.06,0.01,0.06),part(CYL,"#cfe3ee",0.058,1.635,0.146,Math.PI/2,0,0,0.06,0.01,0.06),box("#111",0,1.635,0.14,0.04,0.012,0.012));
  if(ex.has("beard"))body.push(box(hair,0,1.545,0.11,0.2,0.09,0.06),box(hair,0,1.595,0.135,0.12,0.02,0.02));
  if(ex.has("blush"))body.push(box("#ff9aa8",-0.085,1.59,0.125,0.045,0.03,0.01),box("#ff9aa8",0.085,1.59,0.125,0.045,0.03,0.01));
  if(ex.has("eyepatch"))body.push(box("#111",0.055,1.635,0.14,0.07,0.06,0.02),box("#111",0,1.665,0.1,0.28,0.012,0.1));
  if(ex.has("smile"))body.push(box("#8a3b3b",0,1.565,0.133,0.08,0.015,0.01),box("#8a3b3b",-0.045,1.575,0.133,0.015,0.02,0.01),box("#8a3b3b",0.045,1.575,0.133,0.015,0.02,0.01));
  // 목에
  if(ex.has("bowtie"))body.push(box(ac,-0.045,1.415,0.13,0.07,0.05,0.02,0,0,0.25),box(ac,0.045,1.415,0.13,0.07,0.05,0.02,0,0,-0.25),box(ac,0,1.415,0.135,0.025,0.03,0.02));
  if(ex.has("medal"))body.push(box("#2a6fdb",0,1.32,0.124,0.03,0.2,0.01),cyl("#f0b33a",0,1.2,0.13,0.045,0.015,Math.PI/2));
  if(ex.has("whistle"))body.push(box("#222",0,1.33,0.124,0.015,0.18,0.01),box("#e9776b",0,1.23,0.13,0.06,0.035,0.03));
  if(ex.has("necktie"))body.push(box(ac,0,1.24,0.126,0.05,0.28,0.01),box(ac,0,1.4,0.126,0.06,0.04,0.012));
  // 등에
  if(ex.has("cello"))body.push(box("#2b2b33",0,1.2,-0.24,0.36,0.8,0.16),box("#2b2b33",0,1.72,-0.24,0.12,0.26,0.1),box("#555",0,1.2,-0.325,0.3,0.04,0.01));
  if(ex.has("rocketpack"))body.push(cyl("#e8ecf2",-0.09,1.18,-0.2,0.07,0.46),cyl("#e8ecf2",0.09,1.18,-0.2,0.07,0.46),part(CONE,"#e71d36",-0.09,1.47,-0.2,0,0,0,0.14,0.14,0.14),part(CONE,"#e71d36",0.09,1.47,-0.2,0,0,0,0.14,0.14,0.14),part(CONE,"#ff9f1c",-0.09,0.88,-0.2,Math.PI,0,0,0.1,0.16,0.1),part(CONE,"#ff9f1c",0.09,0.88,-0.2,Math.PI,0,0,0.1,0.16,0.1));
  if(ex.has("cape"))body.push(box(ac,0,1.0,-0.16,0.46,0.86,0.03,-0.12,0,0),box(ac,0,1.43,0,0.48,0.05,0.27));
  if(ex.has("tube"))body.push(cyl("#2b2b33",0.02,1.2,-0.18,0.05,0.7,0,0,0.5),box("#f0b33a",0,1.2,0.125,0.03,0.56,0.01,0,0,-0.6));
  if(ex.has("basket"))body.push(box("#b98a52",0,1.12,-0.2,0.34,0.34,0.18),cyl("#5a8f4e",-0.06,1.36,-0.2,0.015,0.2),cyl("#f2f2f2",0.06,1.34,-0.2,0.02,0.16));
  // 어깨 위 친구
  if(ex.has("petcat"))body.push(box("#f3a64a",0.24,1.5,-0.02,0.12,0.1,0.2),box("#f3a64a",0.24,1.58,0.09,0.11,0.1,0.1),part(CONE,"#f3a64a",0.21,1.65,0.09,0,0,0,0.04,0.05,0.04),part(CONE,"#f3a64a",0.27,1.65,0.09,0,0,0,0.04,0.05,0.04),box("#f3a64a",0.24,1.56,-0.14,0.03,0.14,0.03,0.4,0,0),box("#222",0.215,1.59,0.142,0.018,0.018,0.005),box("#222",0.265,1.59,0.142,0.018,0.018,0.005));
  if(ex.has("petduck"))body.push(part(ICO,"#f6f6f2",0.25,1.51,-0.01,0,0,0,0.14,0.12,0.2),part(ICO,"#f6f6f2",0.25,1.6,0.08,0,0,0,0.09,0.09,0.09),box("#ff9f1c",0.25,1.59,0.135,0.05,0.02,0.05),box("#222",0.22,1.615,0.11,0.012,0.012,0.012),box("#222",0.28,1.615,0.11,0.012,0.012,0.012));
  if(ex.has("petpigeon"))body.push(part(ICO,"#8f98a3",-0.25,1.51,0,0,0,0,0.12,0.11,0.18),part(ICO,"#6f7f8f",-0.25,1.59,0.07,0,0,0,0.075,0.075,0.075),box("#f0b33a",-0.25,1.585,0.115,0.02,0.015,0.03),box("#5ec2b0",-0.25,1.555,0.05,0.07,0.02,0.04));
  if(ex.has("petcarp"))body.push(part(ICO,"#ff7a45",0.34,1.72,0,0,0,0,0.1,0.1,0.22),box("#ff7a45",0.34,1.72,-0.14,0.02,0.1,0.07),box("#9dff7a",0.3,1.74,0.085,0.015,0.015,0.01),box("#9dff7a",0.38,1.74,0.085,0.015,0.015,0.01),cyl("#9aa3ad",0.34,1.79,0,0.006,0.06));
  if(ex.has("petrobot"))body.push(box("#e8ecf2",0.25,1.52,0,0.14,0.12,0.14),box("#1c2630",0.25,1.53,0.071,0.1,0.05,0.005),box("#5ec2b0",0.225,1.53,0.075,0.02,0.02,0.005),box("#5ec2b0",0.275,1.53,0.075,0.02,0.02,0.005),cyl("#9aa3ad",0.25,1.61,0,0.006,0.06),part(ICO,"#e9776b",0.25,1.65,0,0,0,0,0.03,0.03,0.03));
  if(ex.has("pethaetae"))body.push(box("#7fb8d8",0.25,1.5,-0.02,0.13,0.1,0.2),part(ICO,"#7fb8d8",0.25,1.59,0.09,0,0,0,0.13,0.12,0.12),part(CONE,"#f0b33a",0.25,1.68,0.09,0,0,0,0.04,0.07,0.04),box("#f6f6f2",0.25,1.56,0.13,0.1,0.03,0.04),box("#222",0.22,1.61,0.15,0.015,0.015,0.005),box("#222",0.28,1.61,0.15,0.015,0.015,0.005));
  if(ex.has("petsquirrel"))body.push(part(ICO,"#a8763e",-0.25,1.5,0,0,0,0,0.09,0.1,0.13),part(ICO,"#a8763e",-0.25,1.58,0.05,0,0,0,0.07,0.07,0.07),part(ICO,"#8a5a2e",-0.25,1.58,-0.09,0,0,0,0.07,0.16,0.07));
  // 머리 위 효과
  if(ex.has("halo"))body.push(part(new T.TorusGeometry(0.13,0.018,6,16),"#ffe27a",0,1.98,0,Math.PI/2,0,0,1,1,1));
  if(ex.has("fxnote"))body.push(part(ICO,"#5ec2b0",0.14,2.0,0,0,0,0,0.07,0.055,0.05),box("#5ec2b0",0.17,2.08,0,0.014,0.16,0.014),box("#5ec2b0",0.2,2.14,0,0.07,0.03,0.014,0,0,-0.3));
  if(ex.has("fxheart"))body.push(part(ICO,"#ff6b8b",-0.035,2.06,0,0,0,0,0.085,0.085,0.05),part(ICO,"#ff6b8b",0.035,2.06,0,0,0,0,0.085,0.085,0.05),part(CONE,"#ff6b8b",0,1.99,0,Math.PI,0,0,0.13,0.1,0.05));
  if(ex.has("fxstar"))body.push(part(new T.OctahedronGeometry(0.5,0),"#ffd54a",0,2.06,0,0,0.4,0,0.13,0.2,0.05),part(new T.OctahedronGeometry(0.5,0),"#ffd54a",0,2.06,0,0,0.4,Math.PI/2,0.13,0.2,0.05));
  if(ex.has("fxzzz"))body.push(box("#cfe3ee",0.12,1.98,0,0.07,0.014,0.014),box("#cfe3ee",0.12,1.945,0,0.085,0.014,0.014,0,0,0.75),box("#cfe3ee",0.12,1.91,0,0.07,0.014,0.014),box("#cfe3ee",0.22,2.1,0,0.09,0.016,0.014),box("#cfe3ee",0.22,2.06,0,0.11,0.016,0.014,0,0,0.75),box("#cfe3ee",0.22,2.02,0,0.09,0.016,0.014));
  if(ex.has("fxq"))body.push(part(new T.TorusGeometry(0.06,0.02,6,12,4.4),"#f0b33a",0,2.1,0,0,0,-0.6,1,1,1),box("#f0b33a",0,2.02,0,0.03,0.05,0.03),box("#f0b33a",0,1.95,0,0.035,0.035,0.035));
  if(ex.has("fxfire"))body.push(part(CONE,"#ff9f1c",0,2.03,0,0,0,0,0.12,0.2,0.12),part(CONE,"#ffd54a",0,2.0,0,0,0,0,0.07,0.12,0.07));
  if(ex.has("fxbook"))body.push(box("#3b5b8a",0,1.95,0,0.22,0.04,0.16),box("#8b1e2d",0.01,1.99,0,0.2,0.04,0.15),box("#5a8f4e",-0.01,2.03,0,0.18,0.04,0.14));}
  // 꾸미기 확장(cosmetics.js): 소품은 몸통과 따로 한 메시로 합친다(먼 거리, 휴대폰에서 숨기기 쉽게)
  const H={T,box,cyl,part,ICO,CONE,SPH,BOX,CYL,CYL6,skin,hair,top,bot,shoe,ex,opt,lite:!!opt.lite,hc:opt.hatc||"#7a1f2a",pc:opt.packc||"#3b4a6b",ac:opt.accc||"#e9776b",hd:opt.handc||opt.accc||"#e9776b",pt:opt.petc||"#f3a64a",fc:opt.facec||"#111111",fxc:opt.fxc||"#ffd54a"};
  const accP=[];for(const f of HOOKS.body){try{f(ex,accP,H);}catch(e){}}
  // 다리 (엉덩이 기준 y=0.86)
  const bare=ex.has("shorts")||ex.has("skirt"),boots=ex.has("boots"),slip=ex.has("slipper");
  const leg=(sx)=>{const ps=bare?[box(bot,0,-0.17,0,0.18,0.34,0.2),box(skin,0,-0.57,0,0.13,0.46,0.14)]:[box(bot,0,-0.4,0,0.17,0.8,0.19)];
    if(ex.has("jogger"))ps.push(box("#f2f2f2",sx*0.088,-0.4,0,0.006,0.8,0.05));
    if(boots)ps.push(box(shoe,0,-0.68,0.01,0.19,0.3,0.22));
    if(slip)ps.push(box(shoe,0,-0.845,0.05,0.18,0.03,0.28),box(shoe,0,-0.8,0.1,0.18,0.04,0.1),box(skin,0,-0.8,0.0,0.13,0.06,0.16));
    else{let own=false;for(const f of HOOKS.leg){try{own=f(ex,ps,sx,H)||own;}catch(e){}}if(!own)ps.push(box(shoe,0,-0.82,0.04,0.18,0.08,0.28));}return ps;};
  // 팔 (어깨 기준 y=1.4)
  let hs=null;for(const f of HOOKS.sleeve){try{hs=f(ex,H)||hs;}catch(e){}}
  const sleeve=opt.sleeve||hs||(ex.has("varsity")||ex.has("labcoat")?"#f4f4f0":ex.has("raincoat")?(opt.accc||"#f2c94c"):ex.has("trench")?"#c8ad7f":ex.has("cardigan")?(opt.accc||"#e9776b"):top);
  const arm=(right)=>{const ps=ex.has("shortsl")?[box(sleeve,0,-0.1,0,0.125,0.22,0.135),box(skin,0,-0.36,0.005,0.1,0.32,0.105),box(skin,0,-0.53,0.01,0.1,0.14,0.1)]:[box(sleeve,0,-0.22,0,0.12,0.46,0.13),box(skin,0,-0.53,0.01,0.1,0.14,0.1)];
    if(right&&ex.has("phone"))ps.push(box("#1c1f24",0,-0.6,0.075,0.075,0.14,0.02),box("#5ec2b0",0,-0.6,0.086,0.06,0.11,0.004));
    if(right&&ex.has("iced"))ps.push(cyl("#e8f3f7",0,-0.62,0.08,0.045,0.14),cyl("#6b3f26",0,-0.645,0.08,0.042,0.08),cyl("#5ec2b0",0.01,-0.51,0.08,0.006,0.1));
    if(right&&ex.has("book"))ps.push(box(pick(["#8b1e2d","#1e3a8b","#3a5a2d"]),0.02,-0.58,0.08,0.05,0.24,0.18));
    if(right&&ex.has("coffee"))ps.push(cyl("#f3efe6",0,-0.62,0.08,0.045,0.12),cyl("#5a3a28",0,-0.55,0.08,0.047,0.02));
    if(right&&ex.has("folder"))ps.push(box("#e9d27a",0.02,-0.56,0.1,0.03,0.26,0.2));
    if(right&&ex.has("tumbler"))ps.push(cyl(opt.accc||"#2ec4b6",0,-0.63,0.08,0.04,0.16),cyl("#222",0,-0.54,0.08,0.042,0.02));
    if(right&&ex.has("bouquet"))ps.push(part(CONE,"#f3efe6",0,-0.6,0.1,Math.PI,0,0,0.14,0.22,0.14),part(ICO,"#ff6b8b",-0.03,-0.47,0.1,0,0,0,0.09,0.09,0.09),part(ICO,"#ffd54a",0.04,-0.46,0.12,0,0,0,0.08,0.08,0.08),part(ICO,"#ffffff",0.01,-0.44,0.06,0,0,0,0.07,0.07,0.07));
    if(right&&ex.has("umbrella"))ps.push(cyl("#3a3a3a",0,-0.2,0.1,0.012,0.95),part(CONE,opt.accc||"#e9776b",0,0.34,0.1,0,0,0,0.9,0.22,0.9));
    if(right&&ex.has("balloon"))ps.push(cyl("#f2f2f2",0,-0.1,0.08,0.004,1.0),part(ICO,opt.accc||"#e9776b",0,0.55,0.08,0,0,0,0.3,0.36,0.3));
    if(right&&ex.has("bat"))ps.push(cyl("#c9a36a",0,-0.3,0.12,0.03,0.7,0.5,0,0),cyl("#c9a36a",0,-0.02,0.27,0.045,0.3,0.5,0,0));
    if(right&&ex.has("fishbread"))ps.push(part(ICO,"#d99a4e",0,-0.6,0.1,0,0,0,0.08,0.13,0.2),box("#d99a4e",0,-0.6,-0.02,0.02,0.1,0.07),box("#f3efe6",0,-0.66,0.1,0.1,0.08,0.12));
    if(right&&ex.has("icecream"))ps.push(part(CONE,"#d9a86a",0,-0.62,0.09,Math.PI,0,0,0.08,0.16,0.08),part(ICO,"#ffd6e0",0,-0.52,0.09,0,0,0,0.1,0.1,0.1),part(ICO,"#b5e48c",0,-0.45,0.09,0,0,0,0.08,0.08,0.08));
    if(right&&ex.has("flag"))ps.push(cyl("#c9c9c9",0,-0.15,0.1,0.012,1.1),box(opt.accc||"#e9776b",0.18,0.25,0.1,0.34,0.22,0.01));
    if(right&&ex.has("lightstick"))ps.push(cyl("#f2f2f2",0,-0.6,0.1,0.02,0.16,0.5,0,0),part(ICO,opt.accc||"#5ec2b0",0,-0.5,0.17,0,0,0,0.1,0.1,0.1));
    if(right&&ex.has("handcam"))ps.push(box("#222",0,-0.6,0.1,0.14,0.1,0.07),cyl("#444",0,-0.6,0.16,0.035,0.05,Math.PI/2));
    if(right&&ex.has("ramen"))ps.push(cyl("#f6f6f2",0,-0.62,0.09,0.06,0.1),cyl("#e71d36",0,-0.62,0.09,0.062,0.04),box("#c9a36a",0.02,-0.5,0.09,0.008,0.16,0.008,0,0,0.2));
    if(right&&ex.has("flowerpot"))ps.push(cyl("#b5651d",0,-0.63,0.09,0.06,0.1),part(ICO,"#5a8f4e",0,-0.5,0.09,0,0,0,0.14,0.16,0.14));
    if(!right&&ex.has("shopbag"))ps.push(box("#f3efe6",0,-0.72,0.02,0.05,0.26,0.24),box("#e9776b",-0.027,-0.72,0.02,0.002,0.08,0.08));
    if(!right&&ex.has("laptop"))ps.push(box("#b8bcc4",-0.03,-0.4,0.06,0.03,0.24,0.34));
    if(right&&ex.has("megaphone"))ps.push(part(CONE,"#f2f2f2",0,-0.6,0.18,Math.PI/2,0,0,0.16,0.26,0.16));
    for(const f of HOOKS.arm){try{f(ex,ps,right,H);}catch(e){}}
    if(ex.has("poles"))ps.push(cyl("#9aa3ad",0,-0.95,0.12,0.012,0.95,0.12,0,0),cyl("#222",0,-0.55,0.06,0.025,0.12));
    return ps;};
  // A waiting crowd never walks. Bake the resting pose into one body,
  // so the walking LOD cannot hide their limbs before the queue disappears.
  if(waiting){
    const matrix=new T.Matrix4();
    function pose(parts,x,y,zAngle=0){
      matrix.makeRotationZ(zAngle).setPosition(x,y,0);
      for(const p of parts)body.push(p.applyMatrix4(matrix));
    }
    pose(leg(-1),-.1,.86);pose(leg(1),.1,.86);
    pose(arm(false),-.29,1.4,-.08);pose(arm(true),.29,1.4,.08);
  }
  const g=new T.Group();
  const torso=new T.Mesh(merge(body),MAT);torso.castShadow=true;g.add(torso);
  let acc=null;if(accP.length){acc=new T.Mesh(merge(accP),MAT);acc.castShadow=false;torso.add(acc);}
  {const wd=opt.w||1;g.scale.set(1.12*sh*wd,1.12*sh,1.12*sh*wd);}
  if(waiting){
    rnd(); // Keep the phase draw so placement and later decorations do not move.
    g.visible=false;g.userData.waiting={torso,acc};return g;
  }
  const mk=(parts,x,y)=>{const limb=new T.Mesh(merge(parts),MAT);limb.position.set(x,y,0);limb.castShadow=true;g.add(limb);return limb;};
  const lL=mk(leg(-1),-0.1,0.86),lR=mk(leg(1),0.1,0.86),aL=mk(arm(false),-0.29,1.4),aR=mk(arm(true),0.29,1.4);
  aL.rotation.z=-0.08;aR.rotation.z=0.08;
  g.userData.rig={lL,lR,aL,aR,torso,acc,ph:rnd()*6.28,lx:null,lz:null,amp:0,kind};
  g.visible=false; // 옛 큐빅 사람 캐릭터 비표시 (3D CampusAvatar로 완전 대체)
  RIGS.add(g);return g;}

/* ───────── 걷기 애니메이션 + LOD ───────── */
const RIGS=new Set();
function animate(dt,cam){
  const low=!!(window.GFX&&GFX.tier==="low"),limbFar=low?85:140,shFar=low?45:90,accFar=low?35:70;
  for(const g of RIGS){const r=g.userData.rig;if(!g.parent){continue;}
    if(!g.visible||g.parent.visible===false)continue;
    const wp=g.parent.isScene?g.position:g.getWorldPosition(tmpV);
    const d=cam?wp.distanceTo(cam.position):0;
    const near=d<limbFar;
    if(r.lL.visible!==near){r.lL.visible=r.lR.visible=r.aL.visible=r.aR.visible=near;}
    r.torso.castShadow=d<shFar;
    if(r.acc)r.acc.visible=d<accFar;
    if(!near||g.userData.contactPose)continue;
    const mv=r.lx===null?0:Math.hypot(wp.x-r.lx,wp.z-r.lz);r.lx=wp.x;r.lz=wp.z;
    const spd=dt>0?mv/dt:0;const target=spd>0.3&&spd<400?Math.min(1,spd/2.2):0;r.amp+=(target-r.amp)*Math.min(1,dt*8);
    if(r.amp<0.005&&target===0)continue;
    r.ph+=Math.min(mv,1.2)*3.2;const s=Math.sin(r.ph)*0.7*r.amp;
    r.lL.rotation.x=s;r.lR.rotation.x=-s;r.aL.rotation.x=-s*0.8;r.aR.rotation.x=s*0.8;
    r.torso.position.y=Math.abs(Math.cos(r.ph))*0.04*r.amp;}
}
const tmpV=new T.Vector3();

/* ───────── 셔틀버스 ───────── */
function buildBus(pivot=0){
  const body=FleetModels.create("shuttle");
  body.position.y=-pivot;
  return body;
}

/* ───────── 정문 조형물 (사진 기준 근사: ㅅ자 쌍보 아치 + 두 기둥 탑) ───────── */
function buildGate(){
  const S="#b9bec4",Sd="#9aa1a8",p=[];
  // ㅅ: 길이 L인 쌍 보 두 개가 꼭짓점에서 만남. 폭(평면 x) 약 26m, 높이 약 12m
  const span=13,hgt=12.5,L=Math.hypot(span,hgt),ang=Math.atan2(hgt,span);
  for(const sgn of [-1,1])for(const dz of [-1.05,1.05]){
    p.push(box(S,sgn*span/2,hgt/2,dz,L,1.7,1.1,0,0,-sgn*ang));
    p.push(box(Sd,sgn*span/2,hgt/2-0.35,0,L*0.98,0.7,0.8,0,0,-sgn*ang)); // 두 보 사이 연결판
  }
  p.push(box(S,0,hgt-0.2,0,1.8,1.4,2.8)); // 꼭짓점
  for(const sgn of [-1,1])p.push(box(Sd,sgn*span,0.4,0,2.2,0.8,3)); // 발판
  // 탑: 아치 오른쪽 뒤
  const tx=span+4,tz=-3,H=21;
  for(const dx of [-0.9,0.9])p.push(box(S,tx+dx,H/2,tz,1.1,H,1.1));
  for(const [y,w] of [[H-0.4,4.2],[H-4.2,3.6],[H-6.8,3.6]])p.push(box(S,tx+(w>4?0.3:0.5),y,tz,w,0.7,1.6));
  p.push(box(S,tx,H-0.1,tz,3.2,0.5,1.6));
  for(const [y] of [[6],[11]])p.push(box(Sd,tx,y,tz,1.6,0.4,0.6));
  const m=new T.Mesh(merge(p),MAT);m.castShadow=true;m.receiveShadow=true;return m;}

/* ───────── 정류장 쉼터 ───────── */
const PROPS=window.StreetProps;
let shelterParts=null;
const shelterGeo=()=>shelterParts||(shelterParts=[PROPS.shelter(),PROPS.shelterGlass()]);
function buildShelter(){
  if(PROPS){
    const [frame,panes]=shelterGeo(),g=new T.Group(),m=new T.Mesh(frame,PROPS.material);
    m.castShadow=m.receiveShadow=true;g.add(m,new T.Mesh(panes,PROPS.glazing));return g;
  }
  return boxShelter();
}
// 쉼터 전부를 틀 하나, 유리 하나로 그린다. 자리 표시(Group)는 다른 모듈이 늦게 옮길 수 있어 1초마다 따라간다.
function mountShelters(scene,anchors){
  if(!anchors.length)return;
  const [frame,panes]=shelterGeo();
  const pair=[[frame,PROPS.material],[panes,PROPS.glazing]].map(([geo,mat],i)=>{
    const im=new T.InstancedMesh(geo,mat,anchors.length);im.name=i?"stop-glass":"stop-shelters";im.userData.__pfDone=1;
    im.castShadow=!i;im.receiveShadow=!i;scene.add(im);return im;
  });
  const sync=()=>{
    let moved=false;const a=pair[0].instanceMatrix.array;
    anchors.forEach((o,i)=>{o.updateMatrix();const e=o.matrix.elements;for(let k=0;k<16;k++)if(a[i*16+k]!==Math.fround(e[k])){moved=true;break;}});
    if(!moved)return;
    for(const im of pair){anchors.forEach((o,i)=>im.setMatrixAt(i,o.matrix));im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();}
  };
  sync();setInterval(sync,1000);
}
// 가까운 소품만 이음새까지 있는 모양으로, 나머지는 원래의 싼 모양으로 그린다.
const NEAR_PROP=45,FAR_PROP=360;
function nearFar(scene,G,near,far,rows,pairs){
  const mk=(geo,mat)=>{
    const im=new T.InstancedMesh(geo,mat,Math.max(1,rows.length));
    im.castShadow=true;im.receiveShadow=true;im.userData.__pfDone=1;
    im.count=0;pairs.push(im);scene.add(im);return im;
  };
  const A=mk(near,PROPS.material),B=mk(far,MAT);
  let lastX=NaN,lastZ=NaN;
  function update(im,n){
    im.count=n;im.visible=n>0;im.instanceMatrix.needsUpdate=true;im.boundingSphere=null;
  }
  function pack(){
    const c=G.camera?.position;if(!c)return;
    const dx=c.x-lastX,dz=c.z-lastZ;
    if(dx*dx+dz*dz<64)return;
    lastX=c.x;lastZ=c.z;
    let a=0,b=0;
    for(const m of rows){
      const x=m.elements[12]-lastX,z=m.elements[14]-lastZ,d=x*x+z*z;
      if(d<NEAR_PROP*NEAR_PROP)A.setMatrixAt(a++,m);
      else if(d<FAR_PROP*FAR_PROP)B.setMatrixAt(b++,m);
    }
    update(A,a);update(B,b);
  }
  pack();return pack;
}
// These eight objects own their instance buffers and geometry. Their
// materials remain in use by other street furniture and by people.
function trackFurniture(pairs,updates){
  const timer=setInterval(()=>{for(const pack of updates)pack();},700);
  const stage=API.initialFurniture={pairs,retire(){
    if(API.initialFurniture!==stage)return;
    API.initialFurniture=null;clearInterval(timer);updates.length=0;
    for(const o of pairs){
      o.removeFromParent();o.dispose();o.geometry.dispose();
    }
    pairs.length=0;
  }};
}
function boxShelter(){const p=[],F="#5d6b75",R="#2f7d4f";
  for(const x of [-1.8,1.8])p.push(box(F,x,1.25,-0.6,0.12,2.5,0.12),box(F,x,1.25,0.6,0.12,2.5,0.12));
  p.push(box(R,0,2.55,0,4.2,0.16,1.7));p.push(box("#cfd8dc",0,1.4,-0.62,3.5,1.6,0.04));
  p.push(box("#8d6e63",0,0.5,-0.35,3.2,0.08,0.4),box(F,-1.3,0.25,-0.35,0.08,0.5,0.3),box(F,1.3,0.25,-0.35,0.08,0.5,0.3));
  p.push(box("#ffffff",2.1,1.6,0.4,0.06,1.2,0.6),box("#1e88e5",2.1,1.9,0.4,0.07,0.3,0.6));
  const m=new T.Mesh(merge(p),MAT);m.castShadow=true;return m;}

/* ───────── 가로등, 벤치 (인스턴싱) ───────── */
function lampGeo(){return merge([cyl("#4b555c",0,2.4,0,0.07,4.8,0,0,0,CYL6),box("#4b555c",0.35,4.75,0,0.8,0.08,0.1),box("#fff6d5",0.65,4.66,0,0.3,0.1,0.22),cyl("#3a4247",0,0.15,0,0.16,0.3,0,0,0,CYL6)]);}
function benchGeo(){return merge([box("#9c6b43",0,0.45,0,1.6,0.06,0.42),box("#9c6b43",0,0.75,-0.2,1.6,0.3,0.05,-0.15),box("#40484e",-0.65,0.22,0,0.06,0.45,0.4),box("#40484e",0.65,0.22,0,0.06,0.45,0.4)]);}


/* ───────── 고양이 (앞이 +x) ───────── */
function buildCat(color,name){const base=color,dark=new T.Color(color).multiplyScalar(0.7).getStyle(),tri=/삼색/.test(name||"");
  const body=[],sleep=[];
  body.push(part(ICO,base,0,0.3,0,0,0,0,0.62,0.3,0.3));
  if(tri){body.push(part(ICO,"#e08a3c",-0.1,0.38,0.06,0,0,0,0.3,0.16,0.2),part(ICO,"#2b2b2b",0.12,0.36,-0.08,0,0,0,0.22,0.14,0.18));}
  for(const [x,z] of [[0.2,0.09],[0.2,-0.09],[-0.2,0.09],[-0.2,-0.09]])body.push(box(base,x,0.1,z,0.07,0.22,0.07));
  body.push(part(ICO,base,0.36,0.5,0,0,0,0,0.26,0.24,0.26));
  body.push(part(CONE,base,0.36,0.66,0.08,0,0,0.15,0.08,0.12,0.06),part(CONE,base,0.36,0.66,-0.08,0,0,0.15,0.08,0.12,0.06));
  body.push(part(CONE,"#f4a6b0",0.385,0.65,0.08,0,0,0.15,0.04,0.07,0.03),part(CONE,"#f4a6b0",0.385,0.65,-0.08,0,0,0.15,0.04,0.07,0.03));
  body.push(box("#1a1a1a",0.48,0.53,0.055,0.02,0.035,0.035),box("#1a1a1a",0.48,0.53,-0.055,0.02,0.035,0.035),box("#e88",0.495,0.48,0,0.02,0.025,0.03));
  body.push(cyl(dark,-0.38,0.42,0,0.035,0.34,0,0,0.6),cyl(dark,-0.48,0.6,0,0.03,0.16,0,0,-0.3));
  // 낮잠: 동그랗게 말린 자세
  sleep.push(part(ICO,base,0,0.16,0,0,0,0,0.5,0.28,0.42));if(tri)sleep.push(part(ICO,"#e08a3c",-0.06,0.22,0.08,0,0,0,0.26,0.14,0.2));
  sleep.push(part(ICO,base,0.2,0.2,0.1,0,0,0,0.22,0.18,0.22),part(CONE,base,0.22,0.31,0.16,0,0,0.3,0.07,0.1,0.05),part(CONE,base,0.24,0.31,0.04,0,0,0.3,0.07,0.1,0.05));
  sleep.push(cyl(dark,-0.05,0.08,0.2,0.035,0.42,0,Math.PI/2.4,Math.PI/2));
  const g=new T.Group();const a=new T.Mesh(merge(body),MAT),b=new T.Mesh(merge(sleep),MAT);a.castShadow=b.castShadow=true;b.visible=false;g.add(a,b);g.scale.setScalar(1.4);g.userData.awake=a;g.userData.sleep=b;return g;}

/* ───────── 승용차, 배달 오토바이 (앞이 +z) ───────── */
function buildCar(color){return FleetModels.create("avante",color);}
function buildScooter(){return FleetModels.create("pcx");}

/* ───────── 소품: 자판기, 자전거 거치대, 쓰레기통 ───────── */
function vendGeo(){return merge([box("#c0392b",0,0.95,0,0.9,1.9,0.75),box("#dfe9f1",0,1.25,0.38,0.7,0.9,0.02),box("#1d2731",0.28,0.55,0.38,0.12,0.3,0.02),box("#222",0,0.25,0.38,0.6,0.2,0.02),box("#f1c40f",0,1.8,0.38,0.8,0.12,0.02)]);}
function rackGeo(){const p=[];for(let i=0;i<5;i++){const x=(i-2)*0.7;p.push(part(new T.TorusGeometry(0.35,0.03,4,10,Math.PI),"#9aa3ad",x,0.35,0,0,Math.PI/2,0));
    if(i%2===0){const c=pick(["#2e86de","#222","#e74c3c","#27ae60"]);p.push(cyl("#222",x+0.08,0.33,0.5,0.32,0.05,0,0,Math.PI/2),cyl("#222",x+0.08,0.33,-0.5,0.32,0.05,0,0,Math.PI/2),box(c,x+0.08,0.55,0,0.04,0.05,0.9),box(c,x+0.08,0.45,0.2,0.04,0.35,0.05,0.4),box("#111",x+0.08,0.82,-0.3,0.12,0.05,0.25),box("#555",x+0.08,0.85,0.45,0.5,0.03,0.03));}}
  p.push(box("#6b7378",0,0.02,0,3.4,0.04,0.3));return merge(p);}
function binGeo(){return merge([cyl("#2e7d4f",-0.28,0.45,0,0.24,0.9),cyl("#1565c0",0.28,0.45,0,0.24,0.9),cyl("#333",-0.28,0.92,0,0.26,0.05),cyl("#333",0.28,0.92,0,0.26,0.05)]);}

/* ───────── 경로 따라가기 도우미 ───────── */
function polyline(pts){const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  let j=0;return {len:cum[cum.length-1],at(s){s=Math.max(0,Math.min(cum[cum.length-1],s));if(cum[j]>s)j=0;while(j<cum.length-2&&cum[j+1]<s)j++;const a=pts[j],b=pts[j+1]||a,L=(cum[j+1]-cum[j])||1,t=(s-cum[j])/L;
    const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,dx,dz};}};}

// Fitting by height can leave a boulder more than 4 m wide on each
// side. Keep its centre and orientation, but fit the entire model into
// the available grass. Run once, after the road raster is available.
function fitBoulders(roads,obj,placements,batches,pad,ways,walk){
  if(!batches.length)return;
  const p=new T.Vector3(),m=new T.Matrix4(),adjust=new T.Matrix4();
  let r2=0;
  // glbInstanced has already updated the fitted model's world matrices.
  obj.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
      r2=Math.max(r2,p.x*p.x+p.z*p.z);
    }
  });
  const radius=Math.sqrt(r2);
  // The traffic mask covers streets, steps and kerbs. Park paths belong
  // to a different layer. Use the same centrelines and widths as their paving.
  const room=placements.map(p=>p[4]*radius);
  if(walk&&ways)for(let wi=0;wi<ways.length;wi++){
    const r=ways[wi];
    if(!walk.pavedSurface(r,wi)&&!walk.isDirtTrail(r,wi))continue;
    const margin=walk.width(r,wi)/2+.12;
    const line=r.p;
    for(let j=1;j<line.length;j++){
      const [a,b]=line[j-1],[c,d]=line[j],dx=c-a,dz=d-b,len2=dx*dx+dz*dz;
      const x0=Math.min(a,c)-margin,x1=Math.max(a,c)+margin,z0=Math.min(b,d)-margin,z1=Math.max(b,d)+margin;
      for(let i=0;i<placements.length;i++){
        const x=placements[i][0],z=placements[i][2],limit=room[i];
        if(x<x0-limit||x>x1+limit||z<z0-limit||z>z1+limit)continue;
        const t=len2?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/len2)):0;
        room[i]=Math.min(limit,Math.max(0,Math.hypot(x-a-t*dx,z-b-t*dz)-margin));
      }
    }
  }
  let changed=false;
  for(let i=0;i<placements.length;i++){
    const [x,y,z,,scale]=placements[i],r=radius*scale;
    let fit=room[i];
    if(fit>pad&&roads.blocked(x,z,fit)&&!roads.blocked(x,z,pad)){
      let lo=pad,hi=fit;
      for(let j=0;j<5;j++){
        const mid=(lo+hi)/2;
        if(roads.blocked(x,z,mid))hi=mid;else lo=mid;
      }
      fit=lo;
    }
    if(fit>=r)continue;
    const k=fit/r;
    // Premultiply around the common base so the top and sides stay together.
    adjust.makeScale(k,k,k);
    if(k)adjust.setPosition(x*(1-k),y*(1-k),z*(1-k));
    for(const im of batches){
      im.getMatrixAt(i,m);im.setMatrixAt(i,m.premultiply(adjust));
    }
    changed=true;
  }
  if(changed)for(const im of batches)im.instanceMatrix.needsUpdate=true;
}
/* GLB 하나를 여러 곳에 인스턴싱 (메시마다 InstancedMesh 하나) */
function glbInstanced(scene,obj,pl,shadow=true,instances){if(!obj||!pl.length)return 0;obj.updateMatrixWorld(true);const M=new T.Matrix4(),q=new T.Quaternion(),tilt=new T.Quaternion();
  const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),point=new T.Vector3(),scale=new T.Vector3();
  obj.traverse(m=>{
    if(!m.isMesh)return;
    const local=m.matrixWorld,im=new T.InstancedMesh(m.geometry,m.material,pl.length);
    pl.forEach((p,i)=>{
      q.setFromAxisAngle(Y,p[3]||0);
      if(p[5])q.multiply(tilt.setFromAxisAngle(X,p[5]));
      M.compose(point.set(p[0],p[1],p[2]),q,scale.setScalar(p[4]||1));
      im.setMatrixAt(i,M.multiply(local));
    });
    im.castShadow=shadow;im.receiveShadow=true;im.computeBoundingSphere&&im.computeBoundingSphere();scene.add(im);if(instances)instances.push(im);});return pl.length;}
/* ───────── GLB 교체 (선택) ───────── */
let GLB={};
let pendingGatePlaza;
// The city kit embeds the same PNG in several separate glTFs. Compare the
// bytes before decoding. Each model still needs its own transform and lifetime.
function cityLoader(){
  const loader=new T.GLTFLoader(),palettes=[];
  loader.register?.(parser=>({
    name:"cityPalette",
    loadTexture(i){
      const j=parser.json,t=j.textures[i],img=j.images?.[t.source];
      if(j.textures.length!==1||t.extensions||img?.name!=="colormap"||
         img.mimeType!=="image/png"||img.bufferView==null)return null;
      const spec=JSON.stringify([t,j.samplers?.[t.sampler],j.materials]);
      return parser.getDependency("bufferView",img.bufferView).then(buffer=>{
        const bytes=new Uint8Array(buffer);
        const same=palettes.find(p=>p.spec===spec&&p.bytes.length===bytes.length&&bytes.every((b,k)=>p.bytes[k]===b));
        if(!same){
          const pending=parser.loadTexture(i);
          palettes.push({spec,bytes,pending});
          return pending;
        }
        return same.pending.then(map=>{
          if(!map)return parser.loadTexture(i);
          const copy=map.clone();
          parser.associations.set(copy,{textures:i});
          return copy;
        });
      },()=>parser.loadTexture(i));
    }
  }));
  return loader;
}
async function loadGLBs(only){
  let man;try{const r=await fetch("models/manifest.json",{cache:"no-cache"});if(!r.ok)return;man=await r.json();}catch(e){return;}
  if(!T.GLTFLoader){await new Promise(res=>{const s=document.createElement("script");s.src="gltf-loader.js";s.onload=res;s.onerror=res;document.head.appendChild(s);});}
  if(!T.GLTFLoader)return;const ld=new T.GLTFLoader();
  const fit=(o,v)=>{const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3());const nm=(o.userData&&o.userData.fname)||"";const hh=v.heights&&v.heights[nm];const s=hh?hh/(sz.y||1):v.scale?v.scale:v.length?v.length/(Math.max(sz.x,sz.z)||1):(v.height||sz.y)/(sz.y||1);o.scale.setScalar(s);bb.setFromObject(o);o.position.y-=bb.min.y;o.rotation.y=v.rotY||0;o.traverse(c=>{if(c.isMesh){c.castShadow=true;const ms=Array.isArray(c.material)?c.material:[c.material];for(const m of ms)if(m&&m.metalness!==undefined){m.metalness=0;m.roughness=Math.max(0.7,m.roughness||1);if(v.tintTeal&&m.color){const c=m.color;if(c.g>0.5&&c.b>0.4&&c.r<0.3)c.set(c.b>0.6?"#6f9a4f":"#5d8a45");}}}});const w=new T.Group();w.add(o);return w;};
  const ents=Object.entries(man).filter(([key,v])=>(!only||key===only)&&(!v.lazy||only===key));
  // Load the model families from the asset manifest.
  await Promise.all(ents.filter(([,v])=>v.files).map(async([key,v])=>{
    const modelLoader=key==="city"&&v.dir==="kenney/city/"?cityLoader():ld;
    const list=await Promise.all(v.files.map(async file=>{
      const url="models/"+(v.dir||"")+file;
      try{
        const scene=(await modelLoader.loadAsync(url)).scene;
        const name=file.replace(/\.(glb|json)$/,"");scene.userData.fname=name;
        const model=fit(scene,v);model.name=name;return model;
      }catch(e){return null;}
    }));
    const loaded=list.filter(Boolean);
    if(loaded.length)GLB[key]={list:loaded,byName:Object.fromEntries(loaded.map(o=>[o.name,o])),v};
  }));
  // 광장은 ASSETS.ready 뒤에 만들어진다. 나머지 모델을 기다리게 하지 않고 광장 결과만 받는다.
  if(!only)pendingGatePlaza=window.GatePlaza?.completion;
  await Promise.all(ents.filter(([k,v])=>v.file&&(only||k!=="gate"||!pendingGatePlaza)).map(([k,v])=>new Promise(res=>ld.load("models/"+v.file,gl=>{const o=gl.scene;o.traverse(c=>{if(c.isMesh){c.castShadow=true;if(c.material&&c.material.map)c.material.map.anisotropy=2;}});
    const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3());const s=(v.height||sz.y)/(sz.y||1);o.scale.setScalar(s);
    bb.setFromObject(o);o.position.y-=bb.min.y;o.rotation.y=v.rotY||0;const w=new T.Group();w.add(o);w.position.y=v.y||0;GLB[k]={obj:w,v};res();},undefined,()=>res()))));
}

/* ───────── 게임에 붙이기 ───────── */
function makePerson(kind,opt,appearanceSeed){
  if(appearanceSeed===undefined)return buildPerson(kind,opt);
  const previous=seed;
  try{seed=appearanceSeed;return buildPerson(kind,opt);}finally{seed=previous;}
}
const API=window.ASSETS={looks:LOOKS,makePerson,buildBus,buildGate,buildCat,buildCar,buildScooter,buildShelter,props:{vendGeo,rackGeo,binGeo,benchGeo,lampGeo},loadModel:async key=>{await loadGLBs(key);return GLB[key]?.obj?.clone?.()||null;},ready:false,stats:{}};
// Select a site when the low-detail model is created, before the later
// furnishing pass. The same row drives the visible instance and its prompt.
const FOOTPRINT={bench:[.95,.67,.27],rack:[1.83,1.6,.76],vend:[.68,.47,.4],bin:[.85,.59,.27]};
function propSites(G,spots){
  const R=window.Roads,used=[];
  if(spots)for(const key in FOOTPRINT){
    for(const [x,z] of spots[key]||[])used.push(x,z,FOOTPRINT[key][0]);
  }
  function blocked(x,z){
    return R?.isRoad?.(x,z)||R?.isCrosswalk?.(x,z)||R?.isParkingApron?.(x,z);
  }
  function place(x,z,r,fit,turn=0){
    const accept=(u,v)=>{
      if(blocked(u,v)||R?.isSidewalk?.(u,v)||window.SportsPads?.overpassUnder?.(u,v)>0)return;
      const e=r+.15;
      if(blocked(u+e,v)||blocked(u-e,v)||blocked(u,v-e)||blocked(u,v+e))return;
      const near=R?.roadAt?.(u,v);
      if(near&&near.dist<near.half+e)return;
      if(G.buildingAt(u,v,Math.min(r,.8)))return;
      for(let i=0;i<used.length;i+=3){
        const dx=u-used[i],dz=v-used[i+1],d=used[i+2]+r;
        if(dx*dx+dz*dz<d*d)return;
      }
      if(r>1.4&&!fit){
        if(R?.isSidewalk&&(R.isSidewalk(u-.9,v)||R.isSidewalk(u+.9,v)||R.isSidewalk(u,v-.9)||R.isSidewalk(u,v+.9)))return;
        const h=G.standingHeight(u,v);
        if(Math.abs(G.standingHeight(u-1,v)-h)>.42||Math.abs(G.standingHeight(u+1,v)-h)>.42||
           Math.abs(G.standingHeight(u,v-1)-h)>.42||Math.abs(G.standingHeight(u,v+1)-h)>.42)return;
      }
      if(fit&&!fit(u,v))return;
      used.push(u,v,r);
      return [u,v];
    };
    let site=accept(x,z);
    if(site)return site;
    const q=R?.roadAt?.(x,z);
    if(q){
      const d=q.side*(q.half+r+.75-q.dist),a=x+q.nx*d,b=z+q.nz*d;
      for(const t of [0,1.8,-1.8,3.6,-3.6]){
        site=accept(a+q.tx*t,b+q.tz*t);
        if(site)return site;
      }
    }
    for(const d of [1.4,2.8,4.5,5.5,6.4,7.4,8.25]){
      if(!fit&&d>6.4)break;
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4+turn;
        site=accept(x+Math.cos(a)*d,z+Math.sin(a)*d);
        if(site)return site;
      }
    }
  }
  function* settle(rows,r){
    let n=0;
    for(const row of rows){
      yield;
      const q=place(row[0],row[1],r);if(!q)continue;
      row[0]=q[0];row[1]=q[1];rows[n++]=row;
    }
    rows.length=n;
  }
  return {place,settle};
}

API.propSites=propSites;
// Spend a short idle turn on one-off scenery, even when idle time is
// scarce. Preserve the private random sequence across unrelated builders.
function buildYard(work,failed){
  const split=window.BuildQueue&&!window.BuildQueue.off;
  let stream=seed;
  function schedule(){
    if(window.requestIdleCallback)window.requestIdleCallback(step,{timeout:45});
    else window.setTimeout(step,4);
  }
  function step(deadline){
    const budget=window.__isMobile?2:3;
    const end=split?window.performance.now()+Math.min(budget,deadline?.timeRemaining()??budget):Infinity;
    const previous=seed;seed=stream;
    try{
      do{if(work.next().done)return;}while(!split||window.performance.now()<end);
    }catch(error){failed(error);return;}
    finally{stream=seed;seed=previous;}
    schedule();
  }
  if(split)schedule();else step();
}
API.buildYard=buildYard;
// Initial furniture is interactive while the detailed yard kit loads.
// Keep the same spot object for anyone already watching it.
function placeFurniture(G){
  const R=window.Roads;
  if(R&&!R.ready&&!R.off&&!R.error)return setTimeout(()=>placeFurniture(G),400);
  buildYard(furnish(G),error=>{
    API.furnitureReady=true;API.furnitureError=String(error);console.warn("[ASSETS] furniture",error);
  });
}
function* furnish(G){
  const R=window.Roads;
  const {place}=propSites(G),SP=API.spots,pairs=[],updates=[];
  const M=new T.Matrix4();
  function* site(list,key,forward,side,geo,near){
    const [r,w,d]=FOOTPRINT[key],rows=[];
    for(let i=0;i<list.length;i++){
      yield;
      const p=API.propDoor(G,list[i]);if(!p)continue;
      // At 60 the door node is at the top of a 10 m stair. Keep both
      // models beside it even when the stair surface has not loaded yet.
      let f=forward,u=side;
      if(list[i].dong==="60"){
        if(key==="bench"){f=9;u=-5.5;}
        if(key==="bin"){f=1;u=10;}
      }
      const x=p.x+p.nx*f+p.nz*u,z=p.z+p.nz*f-p.nx*u;
      if(G.buildingAt(x,z,key==="bench" ? .8 : .6))continue;
      let yaw=Math.atan2(p.nx,p.nz),c=Math.cos(yaw),s=Math.sin(yaw);
      // Do not straddle the edge of a kerb or a steep cut in the ground.
      const ok=(x,z,h)=>!R?.isRoad?.(x,z)&&!R?.isSidewalk?.(x,z)&&!R?.isCrosswalk?.(x,z)&&
        !R?.isParkingApron?.(x,z)&&Math.abs(G.standingHeight(x,z)-h)<=.095&&!R?.roadAt?.(x,z);
      let stairs=false,clipped=false;
      const flat=(a,b)=>{
        if(window.Move?.onSteps?.(a,b)){stairs=true;return false;}
        const u=c*w,v=s*w,m=s*d,n=c*d,h=G.standingHeight(a,b);
        if(!ok(a+u+m,b-v+n,h)||!ok(a+u-m,b-v-n,h)||
           !ok(a-u+m,b+v+n,h)||!ok(a-u-m,b+v-n,h))return false;
        // A clear centre can still leave the far end inside a neighbouring wall.
        if(G.buildingAt(a+u+m,b-v+n,0)||G.buildingAt(a+u-m,b-v-n,0)||
           G.buildingAt(a-u+m,b+v+n,0)||G.buildingAt(a-u-m,b+v-n,0)){
          clipped=true;return false;
        }
        // The path can meet the middle of a rack edge between two clear corners.
        if(key==="rack")for(let t=-.5;t<=.5;t++){
          if(!ok(a+u*t+m,b-v*t+n,h)||!ok(a+u*t-m,b-v*t-n,h)||
             !ok(a+u+m*t,b-v+n*t,h)||!ok(a-u+m*t,b+v+n*t,h)){
            clipped=true;return false;
          }
        }
        return true;
      };
      let q=place(x,z,r,flat);
      // A stair or wall can leave only a diagonal gap between the usual eight rays.
      if(!q&&(stairs||clipped))q=place(x,z,r,flat,Math.PI/8);
      if(!q){
        yaw+=Math.PI/2;const old=c;c=-s;s=old;
        q=place(x,z,r,flat);
      }
      // Try a diagonal only if both grid orientations would lose a rack.
      if(!q&&clipped&&key==="rack"){
        yaw+=Math.PI/4;c=Math.cos(yaw);s=Math.sin(yaw);
        q=place(x,z,r,flat);
      }
      if(q&&(key==="bench"||key==="vend")){
        // Leave a standing place in front. A half turn keeps the fitted footprint.
        const u=s*(d+.8),v=c*(d+.8),a=q[0]-u,b=q[1]-v;
        if(G.buildingAt(q[0]+u,q[1]+v,0)&&!G.buildingAt(a,b,0)&&
           !R?.isRoad?.(a,b)&&!R?.isCrosswalk?.(a,b)&&!R?.isParkingApron?.(a,b)&&!window.Move?.onSteps?.(a,b)&&
           Math.abs(G.standingHeight(a,b)-G.standingHeight(q[0],q[1]))<.2)yaw+=Math.PI;
      }
      if(q)rows.push([q[0],q[1],yaw,i]);
    }
    yield;
    const matrix=([x,z,a])=>M.makeRotationY(a).setPosition(x,G.standingHeight(x,z),z);
    if(near){
      const model=near.steps?(yield* near.steps()):near();
      updates.push(nearFar(G.scene,G,model,geo,rows.map(l=>matrix(l).clone()),pairs));
    }else{
      const im=new T.InstancedMesh(geo,MAT,Math.max(1,rows.length));
      rows.forEach((l,i)=>im.setMatrixAt(i,matrix(l)));
      im.count=rows.length;im.castShadow=true;G.scene.add(im);
    }
    SP[key]=rows;
    yield;
    return rows.length;
  }
  const named=G.NAMED.slice(0,80),dorm=G.DORMS||[];
  const benches=yield* site(named,"bench",4,3,benchGeo(),PROPS?.bench);
  const vend=yield* site([...(G.FOODS||[]),...(G.LIBS||[]),...dorm,G.SU].filter(Boolean),"vend",2.2,-3.2,vendGeo(),PROPS?.vend);
  const before=seed,rack=rackGeo();seed=before;
  const racks=yield* site([...(G.LECTS||[]).slice(0,40),...dorm],"rack",5,-4,rack,PROPS?.rackBikes);
  const bins=yield* site(named,"bin",4,4.6,binGeo(),PROPS?.shapes.bins);
  API.stats={...API.stats,benches,vend,racks,bins};
  if(updates.length)trackFurniture(pairs,updates);
  API.furnitureReady=true;
}

// 76동의 새 계단과 좌단은 통행 공간이다. 실외 가구는 같은 현관 왼편 마당을 사용한다.
const renewedCafeteria=new URLSearchParams(location.search).get("zarts")!=="0";
API.propDoor=(g,b)=>{
  const d=b&&b.door!=null&&g.NODES[b.propDoor??b.door];if(!d)return null;
  const dx=d[0]-b.c[0],dz=d[1]-b.c[1],length=Math.hypot(dx,dz)||1;
  // At 300 the map door ends in the garage. The outdoor tables and their
  // interaction points belong on the pedestrian forecourt beside the shop.
  if(b.dong==="300"&&window.B300?.off!==true)return {b,x:136.75,z:1206.5,nx:0,nz:-1};
  const front=b.dong==="62"&&window.BuildingGeometry?.libraryApron?.(b);
  if(front)return {b,...front.furniture,porch:front};
  const shift=b.dong==="76"&&renewedCafeteria;
  return {b,x:d[0]-(shift?12:0),z:d[1]-(shift?7.3:0),nx:dx/length,nz:dz/length};
};
API.forget=g=>{RIGS.delete(g);}; // 게임 밖(미리 보기)에서 쓰는 모델은 걷기, LOD 대상에서 뺀다
API.resumePerson=g=>{if(g?.userData.rig){g.userData.rig.lx=null;RIGS.add(g);}};
// buildPerson, buildCat, 오리, 다람쥐가 이 모델 한 개에 만든 자원만 반환한다. 정점색 재질 MAT은 모든 모델이 공유한다.
API.disposeCharacter=g=>{
  RIGS.delete(g);
  const geometries=new Set(),materials=new Set();
  g.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);if(o.material!==MAT)materials.add(o.material);}});
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
};
API.hooks=HOOKS;
// Build the replacement before detaching the current avatar. If a custom
// appearance or animal builder throws, the visible body must remain intact.
function installCharacter(obj,m,kind){
  const old=obj.children.filter(c=>c.isMesh&&(c.geometry.type==="CylinderGeometry"||c.geometry.type==="SphereGeometry")&&c.position.y>0.3&&c.position.y<1.6);
  const previous=obj.userData.model;
  obj.add(m);obj.userData.model=m;obj.userData.kind=kind;
  for(const o of old)if(o!==m)obj.remove(o);
  if(previous&&previous!==m){obj.remove(previous);RIGS.delete(previous);}
  return m;
}
function swapBody(obj,kind,opt){ // 말풍선, 점, 링은 유지
  const m=buildPerson(kind,opt||{});m.scale.multiplyScalar(1/obj.scale.x);
  return installCharacter(obj,m,kind);}
function roleKind(v){v=String(v||"").toLowerCase();if(!v)return null;
  if(NONHUMAN[v])return v;if(/cat|고양이/.test(v))return "cat";if(/driver|기사/.test(v))return "driver";if(/cook|조리/.test(v))return "staff";
  if(ROLE_LOOK[v])return ROLE_LOOK[v];
  if(/hik|등산/.test(v))return "hiker";if(/prof|교수/.test(v))return "prof";if(/staff|admin|employee|교직원|직원/.test(v))return "admin";
  if(/grad|대학원/.test(v))return "grad";if(/tour|visit|관광/.test(v))return "tour";if(/stud|fresh|학생|새내기/.test(v))return "fresh";return null;}
function playerKind(G){const P=G.P;const R=window.RPG||{};return roleKind(P.role&&(P.role.id||P.role.key||P.role.name||P.role))||roleKind(P.roleId)||roleKind(R.role&&(R.role.id||R.role))||roleKind(R.current)||"fresh";}
/* 사람이 아닌 몸(고양이 등): 사람 모델 대신 동물 모델을 붙인다. 앞이 +x인 모델을 +z(플레이어 정면)로 돌린다 */
function swapNonHuman(obj,kind){
  const nh=NONHUMAN[kind];const m=nh.build();m.rotation.y=nh.rotY||0;m.scale.setScalar(nh.size/(obj.scale.x||1));
  return installCharacter(obj,m,kind);}
const NONHUMAN={cat:{dispose:API.disposeCharacter,size:1.5,objScale:0.5,rotY:-Math.PI/2,build:()=>{seed=31;const g=buildCat("#f3a64a","치즈");g.scale.setScalar(1);return g;}}};
API.NONHUMAN=NONHUMAN;
/* 역할 id → 사람 외형 (새 역할을 붙일 때 여기에 한 줄) */
const ROLE_LOOK={student:"fresh",staff:"admin",cook:"staff"};
API.ROLE_LOOK=ROLE_LOOK;
// Only release models we installed, using the builder's disposer at creation time.
const playerLooks=new WeakMap();
API.releasePlayerLook=m=>{
  if(!m||m.parent)return false;
  const dispose=playerLooks.get(m);
  if(!dispose)return false;
  playerLooks.delete(m);
  try{dispose(m);}catch(error){console.warn("[ASSETS] player cleanup",error);}
  return true;
};
API.setPlayerLook=function(kind){const G=window.__g;if(!G)return;seed=777;
  if(ROLE_LOOK[kind])kind=ROLE_LOOK[kind];
  const nh=NONHUMAN[kind],obj=G.P.obj,previousScale=obj.scale.clone(),previous=obj.userData.model;
  obj.scale.setScalar(nh?nh.objScale:1); // 고양이 → 사람 전환 때 거인 방지
  if(!nh)kind=LOOKS[kind]?kind:"fresh";let po=null;if(!nh){try{po=API.playerOpt?API.playerOpt(kind):null;}catch(e){}} // 꾸미기(custom.js)가 고른 차림
  let m;
  try{m=nh?swapNonHuman(obj,kind):swapBody(obj,kind,po);}
  catch(error){obj.scale.copy(previousScale);throw error;}
  const dispose=nh?nh.dispose:API.disposeCharacter;
  if(typeof dispose==="function")playerLooks.set(m,dispose);
  if(previous!==m)API.releasePlayerLook(previous);
  // 플레이어 강조: 발밑 링 + 부드러운 접지 그림자
  if(!G.P.obj.userData.halo){const h=new T.Mesh(new T.RingGeometry(0.5,0.62,24),new T.MeshBasicMaterial({color:0xe9776b,transparent:true,opacity:0.8,side:T.DoubleSide}));h.rotation.x=-Math.PI/2;h.position.y=0.06;G.P.obj.add(h);G.P.obj.userData.halo=h;
    const sc=document.createElement("canvas");sc.width=sc.height=64;const sg=sc.getContext("2d");const gr=sg.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,"rgba(8,12,18,0.44)");gr.addColorStop(0.55,"rgba(8,12,18,0.18)");gr.addColorStop(1,"rgba(8,12,18,0)");sg.fillStyle=gr;sg.fillRect(0,0,64,64);
    const sh=new T.Mesh(new T.PlaneGeometry(1.35,1.35),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));sh.rotation.x=-Math.PI/2;sh.position.y=0.04;G.P.obj.add(sh);G.P.obj.userData.cShadow=sh;}
  API.stats.player=kind;return m;};

function attach(G){
  const t0=performance.now();const scene=G.scene;
  // NPC
  const map={fresh:"fresh",senior:"senior",grad:"grad",prof:"prof",club:"club",staff:"staff",tour:"tour",admin:"admin",hiker:"hiker"};
  for(const n of G.npcs){seed=1000+n.id*7919;swapBody(n.obj,map[n.arch]||"fresh");}
  // 등산객 NPC: 관악산 입구(남쪽 끝)와 버들골, 정문 사이를 오가는 사람들 (게임 로직과 별개인 장식 군중)
  try{API.setPlayerLook(playerKind(G));}catch(error){console.warn("[ASSETS] initial player appearance",error);}
  // 정문
  // 정문 '샤': OSM man_made=portal way/419542255 '서울대학교 정문' 자리(바닥 다각형 가운데 -230.2,-484.6, 긴 축 18m가 동서로 약 6.6° 기울어짐).
  // 예전엔 셔틀 정류장(서울대정문 버스 정류장, 약 90m 남쪽) 옆 노선 위에 세웠다. 아치는 진입로(4차로) 동쪽 보행 광장을 가로지르고 탑은 동쪽 끝(사진: 위키미디어 공용 CC0 H. Y. Shin 2017).
  const gate=new T.Group();const gateModel=GLB.gate?GLB.gate.obj.clone():buildGate();gate.add(gateModel);
  const OSM_GATE=[-230.2,-484.6],OSM_GATE_DIR=Math.atan2(2.1,18.0);
  let gx=OSM_GATE[0],gz=OSM_GATE[1],dir=OSM_GATE_DIR;
  if(!(G.D&&G.D.bounds&&gx>G.D.bounds[0]&&gx<G.D.bounds[2]&&gz>G.D.bounds[1]&&gz<G.D.bounds[3])){gx=G.GATE[0];gz=G.GATE[1];dir=0;if(G.busPts&&G.busPts.length>3){const a=G.busPts[0],b=G.busPts[Math.min(6,G.busPts.length-1)];dir=Math.atan2(b[0]-a[0],b[1]-a[1]);}}
  gate.position.set(gx,G.hAt(gx,gz)-0.3,gz);gate.rotation.y=dir;scene.add(gate);API.gate=gate;
  if(pendingGatePlaza)pendingGatePlaza.then(async built=>{
    gate.visible=!built;
    if(built)return;
    await loadGLBs("gate");
    if(GLB.gate){
      gate.remove(gateModel);gateModel.geometry.dispose();gate.add(GLB.gate.obj.clone());
      API.stats.glb=Object.keys(GLB);
    }
  });
  // 고양이 GLB (있을 때만): 기존 구 모양 몸을 숨기고 모델을 붙인다
  if(GLB.cat&&G.CATS)for(const c of G.CATS){for(const ch of c.obj.children)ch.visible=false;const m=GLB.cat.obj.clone();m.rotation.y+=Math.PI/2;c.obj.add(m);}
  // 정류장 쉼터
  // placement-fix.js 가 있으면 표지, 쉼터를 실제 정류장 쪽 인도(연석에서 0.5m)로 맞춘 자리(s.shel)에, 없으면 예전처럼 표지 옆
  try{if(window.PlacementFix&&PlacementFix.alignStops)PlacementFix.alignStops(G);}catch(e){console.warn("ASSETS stops",e);}
  API.shelters=[];
  for(const s of G.STOPS){s._sh=[];if(s.shel&&s.shel.length){for(const p of s.shel){const sh=PROPS?new T.Group():buildShelter();sh.position.set(p.x,G.standingHeight(p.x,p.z),p.z);sh.rotation.y=p.ry;sh.userData.stopId=s.id;scene.add(sh);API.shelters.push(sh);s._sh.push(sh);}continue;}
    const sh=PROPS?new T.Group():buildShelter();const [x,z]=s.c;sh.position.set(x+2.5,G.standingHeight(x+2.5,z),z);sh.userData.stopId=s.id;
    let best=null,bd=1e9;for(const p of G.busPts){const d=Math.hypot(p[0]-x,p[1]-z);if(d<bd){bd=d;best=p;}}if(best)sh.rotation.y=Math.atan2(x-best[0],z-best[1]);scene.add(sh);API.shelters.push(sh);s._sh.push(sh);}
  if(PROPS)mountShelters(scene,API.shelters);
  // 가로등: 셔틀 노선(차도)을 따라 32m 간격, 양쪽 번갈아
  // streetscape.js(?street=0 이 아니면)가 도로 전체에 연석 기준으로 놓으므로 여기서는 건너뛴다. 불빛 재질(API.lampGlow)은 그쪽이 같이 쓴다
  const STREET=new URLSearchParams(location.search).get("street")!=="0";
  const lamps=[];let acc=0;const pts=STREET?[]:G.busPts;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);acc+=L;if(acc<32)continue;acc=0;
    const nx=-(b[1]-a[1])/(L||1),nz=(b[0]-a[0])/(L||1),s=(lamps.length%2?1:-1)*6.5;const x=b[0]+nx*s,z=b[1]+nz*s;if(G.buildingAt&&G.buildingAt(x,z,1))continue;lamps.push([x,z,Math.atan2(-nx*s,-nz*s)-Math.PI/2]);}
  const lg=lampGeo(),lim=new T.InstancedMesh(lg,MAT,lamps.length),M=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1);
  lamps.forEach((l,i)=>{q.setFromAxisAngle(new T.Vector3(0,1,0),l[2]);M.compose(new T.Vector3(l[0],G.standingHeight(l[0],l[1]),l[1]),q,one);lim.setMatrixAt(i,M);});lim.castShadow=true;if(lamps.length)scene.add(lim);
  // 밤에 켜지는 등: 작은 발광 점
  const glowG=new T.SphereGeometry(0.22,6,4),glowM=new T.MeshBasicMaterial({color:0xfff1b8,transparent:true,opacity:0});const glow=new T.InstancedMesh(glowG,glowM,lamps.length);
  lamps.forEach((l,i)=>{const c=Math.cos(l[2]),s=-Math.sin(l[2]);M.makeTranslation(l[0]+0.65*c,G.standingHeight(l[0],l[1])+4.55,l[1]+0.65*s);glow.setMatrixAt(i,M);});if(lamps.length){scene.add(glow);API.lampGlowMesh=glow;}API.lampGlow=glowM;
  API.stats={...API.stats,npcs:G.npcs.length,buses:G.buses.length,lamps:lamps.length,ms:Math.round(performance.now()-t0),glb:Object.keys(GLB)};

  // ── 2차: 고양이, 차량, 등산객, 소품 ──
  if(!GLB.cat&&G.CATS)for(const c of G.CATS){for(const ch of c.obj.children)ch.visible=false;seed=31+c.name.length*97;const m=buildCat(c.color,c.name);c.obj.add(m);c.model=m;}
  const route=polyline(G.busPts);const traffic=[];
  const models=window.CampusCars.trafficModels();
  models.forEach((model,i)=>{
    const o=FleetModels.create(model,undefined,true);
    o.name=model;
    if(model!=="cybercab")FleetModels.occupant(o,0,true);
    scene.add(o);
    traffic.push({o,s:route.len*i/models.length,dir:i%2?1:-1,
      v:model==="pcx"?7:9+(i%4),lane:model==="pcx"?3.4:2.2});
  });
  const hikers=[];const hstart=route.len*0.05;
  for(let gidx=0;gidx<2;gidx++){const dir=gidx?-1:1,s0=gidx?route.len*0.9:hstart;for(let i=0;i<(gidx?4:5);i++){seed=900+gidx*50+i*7;const m=buildPerson("hiker");scene.add(m);hikers.push({o:m,s:s0-dir*i*2.6,dir,side:5+(i%2)*0.9,v:1.15+gidx*0.1});}}
  API.traffic=traffic;API.hikers=hikers;
  API.stats={...API.stats,cats:G.CATS?G.CATS.length:0,traffic:traffic.length,hikers:hikers.length};
  API.spots={};API.furnitureReady=false;
  placeFurniture(G);
  API.ambient=function(dt){const sp=G.speed;const h=G.hourOf();const run=sp>0?Math.min(dt,0.1)*sp:0; // 게임 배속 반영 (NPC, 셔틀과 같은 기준)
    const VP=window.VehPose,WEXT=window.FleetDriveExt?.wheelRig,cp=G.camera?.position;
    for(const t of traffic){if(t.taken||t.skidding)continue;const prevS=t.s,prevYaw=t.yaw;const nearPlayer=Math.hypot(t.o.position.x-G.P.x,t.o.position.z-G.P.z)<7&&!G.P.inside&&!G.P.riding&&!window.Vehicles?.riding();t.s+=t.dir*t.v*(nearPlayer?.70:1)*(sp>0?Math.min(dt,.1):0)*(VP?VP.mul(t.o):1);if(t.s>route.len){t.s=route.len;t.dir=-1;}if(t.s<0){t.s=0;t.dir=1;}
      const p=route.at(t.s);const fx=p.dx*t.dir,fz=p.dz*t.dir;const x=p.x-fz*t.lane,z=p.z+fx*t.lane;
      // 언덕 자세: 앞뒤, 좌우 바퀴 높이로 기울기, 경사 따라 속도 조금(VehPose, 도로 메시와 같은 높이 함수)
      let yaw=Math.atan2(fx,fz);
      if(VP){if(t.yaw!=null){let d=yaw-t.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;yaw=t.yaw+d*Math.min(1,dt*6);}t.yaw=yaw;VP.pose(t.o,x,z,yaw,t.lane>3?VP.MOTO:VP.CAR);}
      else{t.o.position.set(x,G.hAt(x,z),z);t.o.rotation.y=yaw;}
      const vis=!(h>=1&&h<5)||traffic.indexOf(t)%3===0;t.o.visible=vis;
      const d2=cp&&(x-cp.x)*(x-cp.x)+(z-cp.z)*(z-cp.z);
      if(vis&&WEXT&&cp&&d2<3600){
        const ds=Math.abs(t.s-prevS);
        if(ds>1e-4){
          let dy=prevYaw==null?0:yaw-prevYaw;if(dy>Math.PI)dy-=2*Math.PI;else if(dy<-Math.PI)dy+=2*Math.PI;
          t._wheels||=WEXT(t.o);
          t._wheels?.update(ds,Math.max(-.42,Math.min(.42,-dy/Math.max(.4,ds)*2.5)));
        }
      }else if(window.__lean&&t._wheels&&d2>14400&&!t.o.userData.kit){
        // The temporary body clones the whole mesh. Leave a 60 m gap before releasing it.
        t._wheels.release();t._wheels=null;
      }}
    const day=h>=6.5&&h<18;
    for(const k of hikers){if(k.contactActive)continue;k.o.visible=false;if(!day)continue;k.s+=k.dir*k.v*run;if(k.s>route.len-5){k.dir=-1;}if(k.s<5){k.dir=1;}
      const p=route.at(k.s);const fx=p.dx*k.dir,fz=p.dz*k.dir;const x=p.x-fz*k.side,z=p.z+fx*k.side;k.o.position.set(x,G.standingHeight(x,z),z);k.o.rotation.y=Math.atan2(fx,fz);}
    if(G.CATS)for(const c of G.CATS)if(c.model){const nap=c.nap>0;c.model.userData.awake.visible=!nap;c.model.userData.sleep.visible=nap;}};

  // ── 3차: 오픈 에셋(Kenney CC0) 배치 ──
  const NAT=GLB.nature&&GLB.nature.byName,CITY=GLB.city&&GLB.city.byName;
  const st3={};
  API.stats={...API.stats,kenney:st3};
  // Keep the interaction spot available while the actual terrain is still loading.
  const e=NAT&&route.at(route.len-2);
  if(e)API.spots.trail=[[e.x+e.dz*7,e.z-e.dx*7]];
  function placeOutdoor(){
    const roads=window.Roads;
    if(roads&&!roads.ready&&!roads.off&&!roads.error)return setTimeout(placeOutdoor,400);
    const RD=roads?.ready&&!roads.off&&!roads.error?roads:null;
    const ground=(x,z)=>RD?.groundHeight?.(x,z)??G.hAt(x,z);
    const floor=(x,z)=>RD?G.standingHeight(x,z):G.hAt(x,z);
    // Other modules can be using the appearance seed when roads finish late.
    const previous=seed,rng=()=>rnd();
    try{
      seed=4242;
      const free=(x,z,pad=1.2)=>!G.buildingAt(x,z,pad);
      if(NAT){const L=route.len,s0=L*0.72;const bag={rock:[],rockS:[],bush:[],bushL:[],grass:[],fr:[],fy:[],fp:[],stump:[],log:[]};
        // Keep plants out of the finished road and pavement mask.
        const VPAD=1.2,offRoad=(x,z)=>!RD?.blocked?.(x,z,VPAD);
        for(let s=s0;s<L;s+=3.2){const p=route.at(s);for(const side of [-1,1]){const off=side*(8+rng()*12),x=p.x-p.dz*off,z=p.z+p.dx*off;if(!free(x,z)||!offRoad(x,z))continue;if(x>=-252&&x<=-201&&z>=-530&&z<=-406)continue;const y=ground(x,z),r=rng()*6.28,k=rng();
          const pt=[x,y,z,r,0.8+rng()*0.6];
          if(k<0.12)bag.rock.push([x,y-0.2,z,r,1.5+rng()*1.5]);else if(k<0.25)bag.rockS.push([x,y,z,r,1.5+rng()]);else if(k<0.42)bag.bush.push([x,y,z,r,1.4+rng()]);else if(k<0.5)bag.bushL.push([x,y,z,r,1.3+rng()*0.6]);
          else if(k<0.68)bag.grass.push([x,y,z,r,1.6]);else if(k<0.76)bag.fr.push(pt);else if(k<0.84)bag.fy.push(pt);else if(k<0.92)bag.fp.push(pt);else if(k<0.96)bag.stump.push([x,y,z,r,1.4]);else bag.log.push([x,y,z,r,1.4]);}}
        // 벤치 옆 화단
        for(const b of G.NAMED.slice(0,60)){
          const d=API.propDoor(G,b);if(!d)continue;
          for(let i=0;i<4;i++){
            const x=d.x+d.nx*4.6+d.nz*(5+i*.7),z=d.z+d.nz*4.6-d.nx*(5+i*.7);
            if(!free(x,z,.5)||!offRoad(x,z))continue;
            [bag.fr,bag.fy,bag.fp][i%3].push([x,ground(x,z),z,rng()*6,1.2]);
          }
        }
        const put=(n,a)=>{
          const items=[];
          st3[n]=(st3[n]||0)+glbInstanced(scene,NAT[n],a,false,items);
          for(const im of items){im.name=im.name||"veg-"+n;im.userData.veg=VPAD;}
          if(items.length&&RD?.clearInstances){
            if(n==="rock_largeA")fitBoulders(RD,NAT[n],a,items,VPAD,G.D?.r,window.CampusWalkways);
            for(const im of items)RD.clearInstances(im,VPAD);
          }
        };
        put("rock_largeA",bag.rock);put("rock_smallA",bag.rockS);put("plant_bushDetailed",bag.bush);put("plant_bushLarge",bag.bushL);put("grass_large",bag.grass);
        put("flower_redA",bag.fr);put("flower_yellowA",bag.fy);put("flower_purpleA",bag.fp);put("stump_round",bag.stump);put("log",bag.log);
        // 등산로 입구 표지
        if(NAT.sign){
          const [[sx,sz]]=API.spots.trail,y=floor(sx,sz);
          glbInstanced(scene,NAT.sign,[[sx,y,sz,Math.atan2(e.dx,e.dz),2]]);
          try{const lb=G.makeLabel("관악산 등산로","→ 연주대");lb.scale.multiplyScalar(0.6);lb.position.set(sx,y+4,sz);scene.add(lb);}catch(_){}
        }
      }
      if(CITY){
        // Two sides of the entrance road, measured along the loop from stop 1A.
        // The gate POI itself is west of both lanes.
        const at=route.at(54.4),ang=Math.atan2(at.dx,at.dz),tl=[];
        const edge=(RD?.roadAt?.(at.x,at.z)?.half??6.2)+1.5;
        for(const side of [-1,1]){
          const x=at.x-at.dz*side*edge,z=at.z+at.dx*side*edge;
          tl.push([x,floor(x,z),z,ang+(side>0?Math.PI:0),1]);
        }
        st3.traffic_light=glbInstanced(scene,CITY["traffic-light"],tl);

        const fence=[],cone=[],bar=[],lig=[],sites=[];
        const paved=(x,z)=>RD?.isRoad?.(x,z)||RD?.isCrosswalk?.(x,z)||RD?.isSidewalk?.(x,z);
        for(const frac of [0.33,0.58,0.45,0.7]){
          if(sites.length>=2)break;
          const p=route.at(route.len*frac),r=Math.atan2(p.dx,p.dz);
          // Keep the feet on the level shoulder before the fill drops away.
          const cx=p.x-p.dz*10,cz=p.z+p.dx*10;
          let ok=true;
          for(let i=-5;i<=5;i++){
            const x=cx+p.dx*i*2,z=cz+p.dz*i*2;
            if(!free(x,z,1.5)||paved(x,z)||paved(x+p.dz*1.8,z-p.dx*1.8)){ok=false;break;}
          }
          if(!ok)continue;
          // The panels are 3.99 m wide. Set their pitch from both feet.
          const across=(s,half)=>{
            const x=cx+p.dx*s,z=cz+p.dz*s;
            const a=floor(x-p.dx*half,z-p.dz*half),b=floor(x+p.dx*half,z+p.dz*half);
            return [x,(a+b)*.5,z,r,1,-Math.atan2(b-a,2*half)];
          };
          for(let i=-2;i<=2;i++){
            fence.push(across(i*4,1.595));
            const x=cx+p.dz*1.8+p.dx*i*4,z=cz-p.dx*1.8+p.dz*i*4;
            cone.push([x,floor(x,z),z,rng()*6,1]);
          }
          bar.push(across(11,.79));
          const x=cx-p.dx*11,z=cz-p.dz*11;
          lig.push([x,floor(x,z),z,r,1]);
          sites.push([Math.round(cx),Math.round(cz)]);
        }
        st3.fence=glbInstanced(scene,CITY["construction-fence"],fence);
        st3.cone=glbInstanced(scene,CITY["construction-cone"],cone);
        glbInstanced(scene,CITY["construction-barrier"],bar);
        glbInstanced(scene,CITY["construction-light"],lig);
        API.construction=sites;
      }
    }finally{seed=previous;}
  }
  if(NAT||CITY)placeOutdoor();
  // 출처 표기 (CC0라 의무는 아니지만 밝혀 둔다)
  try{const cr=document.getElementById("credits");if(cr&&Object.keys(GLB).length&&!/Kenney/.test(cr.textContent)){const srcs=[...new Set(Object.values(GLB).map(g=>g.v&&g.v.source).filter(Boolean))];if(srcs.length)cr.insertAdjacentHTML("beforeend"," 3D 모델: "+srcs.map(x=>x.replace(/[<>&]/g,"")).join(", ")+".");}}catch(e){}
  API._lib={part,merge,box,cyl,BOX,CYL,CYL6,ICO,CONE,SPH,MAT,polyline,buildPerson,buildWaiting:kind=>buildPerson(kind,{},true),glbInstanced,rnd:()=>rnd(),pick,setSeed:v=>{seed=v;}};API._route=route;
  API.ready=true;
  // 깨알 디테일은 details.js 에서 (없어도 게임은 돈다)
  try{const ds=document.createElement("script");ds.src=detailVersion?"details.js?v="+detailVersion:"details.js";ds.onerror=()=>{};document.body.appendChild(ds);}catch(e){}
  // 루프: 애니메이션, 플레이어 역할 변경 감지, 밤 조명
  let last=performance.now(),chk=0;
  (function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
    const dt=Math.min(0.1,(now-last)/1000);last=now;
    try{animate(dt,G.camera);if(API.ambient)API.ambient(dt);
      chk-=dt;if(chk<=0){chk=1;const k=playerKind(G);if(k!==API.stats.player)API.setPlayerLook(k);
        const h=G.hourOf();glowM.opacity=(h>=18.5||h<6)?0.95:0;}
    }catch(e){console.warn("ASSETS",e);}
    requestAnimationFrame(tick);})(last);
  console.log("[ASSETS] ready",API.stats);
}
if(document.currentScript?.hasAttribute("data-preview")){
  API.loadPreviewBus=async()=>buildBus(0);
  API.loadPreviewGate=async()=>{await loadGLBs("gate");return GLB.gate?GLB.gate.obj.clone():buildGate();};
  return;
}
// 공동 보스 모델, 연출과 번개 모임 마커(boss-fx.js, window.GwanakBoss). index.html 에 태그가 없어도 여기서 붙인다
try{if(!window.GwanakBoss&&!document.querySelector('script[src*="boss-fx"]')){const bs=document.createElement("script");bs.src="boss-fx.js";bs.onerror=()=>{};document.head.appendChild(bs);}}catch(e){}
(async function wait(){await loadGLBs().catch(()=>{});
  const t0w=performance.now();const go=()=>{if(window.__g&&window.__g.npcs&&window.__g.npcs.length&&(!window.Roads||Roads.ready||Roads.off||performance.now()-t0w>20000)){try{attach(window.__g);}catch(e){console.warn("ASSETS attach",e);}return;}setTimeout(go,200);};go();})();
})();

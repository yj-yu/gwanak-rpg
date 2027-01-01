// 유저형 로밍 NPC & 영혼 빙의(npc-possess.js) Node 검증: node tests/npcpossessnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("npc-possess.js");
const html=rd("index.html");

ok("index.html data-idle에 npc-possess.js 등록",/data-idle="[^"]*\bnpc-possess\.js\b/.test(html));
ok("npc-possess.js 문법 정상",(()=>{try{new Function(src);return true;}catch(e){console.error(e);return false;}})());
ok("가운뎃점 없음",!src.includes("\u00b7"));
ok("밤샘/철야/새벽까지 소재 없음",!/밤샘|철야|새벽까지/.test(src));

// 3D & 게임 환경 VM 시뮬레이션
const noop=()=>{};
const ctx2d={
  fillStyle:"",strokeStyle:"",lineWidth:1,font:"",textBaseline:"",
  measureText:s=>({width:String(s).length*16}),
  fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,rect:noop,roundRect:noop,stroke:noop,fill:noop,
  createRadialGradient:()=>({addColorStop:noop})
};
const elById={};
const mkEl=(tag,id)=>{
  const el={
    tagName:(tag||"div").toUpperCase(),id:id||"",className:"",innerHTML:"",textContent:"",hidden:false,
    width:256,height:64,dataset:{},style:{},children:[],
    classList:{add:noop,remove:noop,toggle:noop},
    getContext:()=>ctx2d,
    addEventListener:noop,insertAdjacentHTML:noop,
    append(...a){this.children.push(...a);a.forEach(c=>{if(c&&c.id)elById[c.id]=c;});},
    appendChild(c){this.children.push(c);if(c&&c.id)elById[c.id]=c;return c;},
    querySelectorAll:()=>[]
  };
  if(id)elById[id]=el;
  return el;
};
const doc={
  head:mkEl("head"),body:mkEl("body"),hidden:false,
  createElement:t=>mkEl(t),
  getElementById:id=>id==="np-css"?null:(elById[id]||mkEl("div",id))
};
class Vec3{
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  copy(v){return this.set(v.x,v.y,v.z);}
  setScalar(s){this.x=this.y=this.z=s;return this;}
  multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this;}
}
class Color{constructor(c){this.c=c||0;}setHex(c){this.c=c;return this;}getHex(){return this.c;}copy(v){return this.setHex(v.getHex());}}
class Obj3{
  constructor(){this.children=[];this.visible=true;this.parent=null;this.userData={};this.position=new Vec3();this.rotation=new Vec3();this.scale=new Vec3(1,1,1);}
  add(...a){a.forEach(c=>{c.parent=this;this.children.push(c);});return this;}
  removeFromParent(){if(this.parent)this.parent.remove(this);return this;}
  remove(...a){a.forEach(c=>{const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);c.parent=null;});return this;}
}
class Geo{rotateX(){return this;}}
const THREE={
  DoubleSide:2,SRGBColorSpace:"srgb",Color,
  Group:class extends Obj3{},
  Mesh:class extends Obj3{constructor(g,m){super();this.geometry=g;this.material=m;}},
  Sprite:class extends Obj3{constructor(m){super();this.isSprite=true;this.material=m;}},
  RingGeometry:class extends Geo{},PlaneGeometry:class extends Geo{},SphereGeometry:class extends Geo{},
  MeshBasicMaterial:function(o){Object.assign(this,o);this.color=new Color(o&&o.color);},
  SpriteMaterial:function(o){Object.assign(this,o);this.dispose=noop;},
  CanvasTexture:function(){this.dispose=noop;}
};

const mkNpc=(id,arch,name,x,z)=>{
  const o=new THREE.Group();o.scale.setScalar(1.25);o.userData.kind=arch;
  return {id,arch,name,x,z,vis:true,loc:null,dest:"WANDER",path:[[x+10,z]],obj:o,sched:[{h0:9,h1:12,b:"WANDER"}]};
};
const mkCat=(name,color,x,z)=>{
  const o=new THREE.Group();
  return {name,color,x,z,tx:x+5,tz:z+5,nap:0,aff:1,isCat:true,obj:o};
};
const npcs=[
  mkNpc(0,"fresh","김하늘",2,2),
  mkNpc(1,"grad","박도윤",5,4),
  mkNpc(2,"prof","이 교수",12,8),
  mkNpc(3,"club","정예린",16,6)
];
const CATS=[mkCat("치즈","#f3a64a",4,-2)];
const pObj=new THREE.Group();
const halo=new THREE.Mesh(new THREE.RingGeometry(),new THREE.MeshBasicMaterial({color:0xe9776b}));
pObj.userData.halo=halo;pObj.add(halo);
const meTag=new THREE.Sprite(new THREE.SpriteMaterial({}));meTag.userData.informationLabel=true;pObj.add(meTag);

const scene=new THREE.Group();
const says=[],toasts=[],acts=[],entries=[],spots=[],buffs=[];
const G={
  P:{x:0,z:0,yaw:0,st:80,pay:10000,rep:0,inside:null,riding:false,mt:null,route:[],obj:pObj},
  npcs,CATS,scene,NODES:[[0,0],[30,30],[40,10],[-35,20]],
  standingHeight:()=>0,hAt:()=>0,
  say:(n,t)=>says.push({n:n.name,t}),
  walkTo:noop,closeCard:noop,sleep:noop,
  person:()=>new THREE.Group()
};
let sharedSeedWrites=0;const disposed=[];
const ASSETS={
  stats:{player:"fresh"},
  NONHUMAN:{cat:{size:1.5,objScale:0.5,rotY:-Math.PI/2,build:()=>new THREE.Group()}},
  _lib:{setSeed:()=>{sharedSeedWrites++;}},
  makePerson:(kind,opt,seed)=>{const g=new THREE.Group();g.userData.built=true;g.userData.appearanceSeed=seed;return g;},
  buildCat:()=>{const g=new THREE.Group();g.userData.catBuilt=true;return g;},
  forget:noop,disposeCharacter:model=>disposed.push(model),
  setPlayerLook(k){this.stats.player=k;pObj.scale.setScalar(k==="cat"?0.5:1);
    if(pObj.userData.model)pObj.remove(pObj.userData.model);
    const original=new THREE.Group();pObj.add(original);pObj.userData.model=original;}
};
const X={storyTalk:null};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,R:()=>({role:"student",started:true}),X:()=>X,day:()=>1,hour:()=>14,rain:()=>false,
  snd:noop,toast:m=>toasts.push(m),card:noop,act:(l,f,p)=>acts.push({l,f,p}),
  store:(_,f)=>({S:f(),save:noop}),cap:noop,grant:(_,__,o)=>({xp:o.xp||0,money:o.money||0,rep:o.rep||0}),
  gotTxt:r=>`+${r.xp} XP`,
  spot:(t,fn,h)=>spots.push({t,fn,h}),entry:(id,o)=>entries.push({id,o}),ready:fn=>fn(G)
};
let rafCb=null;
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,THREE,ASSETS,
  Skills:{addBuff:(id,e)=>buffs.push({id,e})},
  __rpg:{role:"student",started:true},Math,Date,
  performance:{now:()=>1000},
  requestAnimationFrame:fn=>{rafCb=fn;return 1;},cancelAnimationFrame:noop,
  addEventListener:noop,removeEventListener:noop,setTimeout:fn=>{if(typeof fn==="function")fn();return 1;},clearTimeout:noop
};
ctx.window=ctx;
vm.runInNewContext(src,ctx);
const NP=ctx.window.NpcPossess;

ok("NpcPossess 초기화, FunHub 입구 및 E 스팟 등록",!!(NP&&NP.ready&&entries.some(e=>e.id==="npcpossess")&&spots.length===1));

// 1) 프레임 실행 -> 유저형 NPC 이름표/링 LOD 부착 및 근접 대상 포착
if(rafCb)rafCb(1350);
ok("로밍 NPC 유저형 이름표/링 부착 및 가장 가까운 대상(김하늘) 포착",
  npcs[0].obj.children.length>=3&&NP.state().near&&NP.state().near.name==="김하늘",
  {kids:npcs[0].obj.children.length,near:NP.state().near});

// A stable target should not replace its label or toggle visibility every frame.
{
  const near=elById["np-near"],card=doc.getElementById("card");
  let text="",writes=0,changes=0,on=false;
  Object.defineProperty(near.children[0],"textContent",{get:()=>text,set:v=>{writes++;text=v;}});
  near.classList.add=()=>{changes++;on=true;};
  near.classList.remove=()=>{changes++;on=false;};
  card.hidden=true;
  let time=1350;
  const frame=()=>rafCb(time+=16);
  for(let i=0;i<120;i++)frame();
  ok("같은 대상 120프레임 동안 안내 한 번",on&&writes===1&&changes===1&&text.includes("김하늘"),{writes,changes,text});
  ok("터치용 빙의 버튼의 이름과 접근성 안내",near.children[1].textContent==="빙의"&&near.children[2].textContent==="김하늘"&&near.ariaLabel===text);
  npcs[0].name="하늘";frame();
  ok("가까운 인물의 이름 변경",text.includes("하늘")&&!text.includes("김하늘"),text);
  npcs[0].name="김하늘";frame();
  ctx.NpcArt={artOf:()=>({nick:"등산 동아리"})};frame();
  ok("꾸미기 별명 갱신",text.includes("등산 동아리"),text);
  delete ctx.NpcArt;
  ctx.I18N={lang:"en",t:s=>s==="빙의하기"?"Possess":s};frame();
  ok("시야를 유지한 채 언어 변경",text.includes("Possess")&&!text.includes("등산 동아리"),text);
  delete ctx.I18N;
  G.P.x=4;G.P.z=-2;frame();
  ok("사람에서 고양이로 대상 교체",text.includes("치즈")&&NP.state().near.name==="치즈",text);
  card.hidden=false;frame();
  const count=changes;
  for(let i=0;i<25;i++)frame();
  ok("대화 중 안내 숨김 유지",!on&&count===changes,{count,changes});
  G.P.x=G.P.z=0;card.hidden=true;frame();
  ok("대화 종료 후 현재 대상 복구",on&&text.includes("김하늘"),text);
  card.hidden=false;frame();
}

// 2) 대화 카드 storyTalk 훅 -> 빙의 버튼 등록
X.storyTalk(npcs[0]);
ok("NPC 대화 카드에 빙의하기 버튼 자동 등록",acts.some(a=>/빙의하기/.test(a.l)),acts.map(a=>a.l));

// 3) 인간 NPC 빙의 -> 외형/이름표/버프/원래 몸 껍질 생성/숙주 원본 숨김 확인
const original=new THREE.Group();pObj.add(original);pObj.userData.model=original;
const p1=NP.possess(npcs[0]);
ok("새내기 NPC(김하늘) 빙의 성공, 숙주 원본 숨김, 버프 & 도감 기록",
  p1&&NP.isPossessing()&&NP.state().host.name==="김하늘"&&npcs[0].vis===false&&buffs.length>=1&&NP.S().archs.includes("fresh")&&!meTag.visible,
  {state:NP.state(),archs:NP.S().archs,vis:npcs[0].vis});

// 4) 빙의 중 assets.js 1초 루프 setPlayerLook 보호 확인
const waitingBody=scene.children.flatMap(o=>o.children).find(m=>m.userData.built&&m.userData.appearanceSeed===777);
const firstHost=pObj.userData.model;NP.refreshBody(npcs[0]);
const secondHost=pObj.userData.model;
ok("빙의 갱신이 숙주의 외형 씨앗을 쓰고 공용 난수 순서를 보존",pObj.userData.model.userData.appearanceSeed===1000+npcs[0].id*7919&&sharedSeedWrites===0);
ASSETS.setPlayerLook("fresh");
ok("빙의 중 assets.js 1초 루프가 외형을 덮어쓰지 않도록 보호",NP.isPossessing()&&pObj.userData.kind==="fresh");

// 5) 연쇄 빙의 -> 교내 고양이(치즈)로 즉시 연쇄 빙의 + 고양이 스케일(0.5) & 이전 숙주 깨어남 확인
const p2=NP.possess(CATS[0]);
ok("교내 고양이(치즈) 연쇄 빙의 성공 (2연쇄, 고양이 스케일 0.5, 이전 숙주 복구)",
  p2&&NP.state().host.arch==="cat"&&NP.state().chain===2&&pObj.scale.x===0.5&&npcs[0].vis===true&&says.some(s=>s.n==="김하늘"),
  {state:NP.state(),scale:pObj.scale.x,prevVis:npcs[0].vis});

// 6) 고유 행동 실행
const spOk=NP.doSpecial();
ok("빙의 신분 고유 행동(고양이 야옹 애교) 발동 성공",spOk);

// 7) 원래 몸 복귀 -> 원래 스케일(1) 및 원래 위치 복귀, meTag 복원
const catHost=pObj.userData.model;
const relOk=NP.release();
ok("빙의 갱신, 연쇄, 복귀가 대기 몸과 숙주를 각 한 번 반환",waitingBody&&waitingBody.parent===null&&
  disposed.length===4&&disposed[0]===firstHost&&disposed[1]===secondHost&&
  disposed[2]===waitingBody&&disposed[3]===catHost&&!disposed.includes(original));
ok("원래 몸 복귀 시 스케일(1), meTag, 고양이 원본, 위치 모두 정상 복원",
  relOk&&!NP.isPossessing()&&pObj.scale.x===1&&meTag.visible&&CATS[0].obj.visible&&G.P.x===0&&G.P.z===0,
  {possessing:NP.isPossessing(),scale:pObj.scale.x,meTag:meTag.visible,pos:[G.P.x,G.P.z]});

// Re-enter tag range several times. The plane and its shadow material are immutable.
{
  const mats=new Set(),meshes=new Set();
  let time=4100;
  for(let i=0;i<9;i++){
    G.P.x=G.P.z=550;
    for(let n=0;n<4;n++)rafCb(time+=100);
    const targets=[...npcs,...CATS];
    for(const t of targets)if(t.obj.children.some(o=>o.geometry instanceof THREE.PlaneGeometry))throw Error("shadow outside tag range");
    G.P.x=G.P.z=0;
    for(let n=0;n<4;n++)rafCb(time+=100);
    for(const t of targets){
      const shadows=t.obj.children.filter(o=>o.geometry instanceof THREE.PlaneGeometry);
      if(shadows.length!==1)throw Error("expected one shadow per nearby target");
      const o=shadows[0];meshes.add(o);mats.add(o.material);
      if(!o.material.transparent||o.material.depthWrite||!o.material.map)throw Error("shadow settings changed");
    }
  }
  ok("근처 인물과 고양이의 발밑 그림자 재질 공유",mats.size===1&&meshes.size===45,{materials:mats.size,planes:meshes.size});
}

// 8) 허브/속마음 UI 안전 실행
NP.openHub("radar");NP.openHub("dex");NP.openHub("opt");
ok("영혼 레이더 / 빙의 도감 / 설정 허브 열기 오류 없음",true);


// Walk through scattered and tightly grouped targets. Use the old full-distance
// search as an oracle for target order, maximum tags, ties and open boundaries.
{
  const sites=JSON.parse(rd("shared-parking.json")).spots;
  const group=Array.from({length:72},(_,i)=>mkNpc(30+i,"fresh","T"+i,sites[i].x,sites[i].z));
  const pets=["C1","C2","C3"].map((name,i)=>mkCat(name,"#fff",sites[i].x+1,sites[i].z));
  const targets=group.concat(pets);
  const saved={npcs:G.npcs,CATS:G.CATS,lively:NP.S().lively};
  G.npcs=group;G.CATS=pets;NP.S().lively=false;
  let work=0,time=11500,frames=0;
  ctx.Math=Object.create(Math);
  ctx.Math.hypot=(...args)=>{work++;return Math.hypot(...args);};
  function sample(x,z){
    G.P.x=x;G.P.z=z;
    for(let f=0;f<4;f++){rafCb(time+=100);frames++;}
    const order=targets.filter(t=>!t._possessed&&(t.isCat||t.vis))
      .map(t=>[t,Math.hypot(x-t.x,z-t.z)]).sort((a,b)=>a[1]-b[1]);
    const target=order.find(([,d])=>d<9.5);
    if((NP.state().near?.name||null)!==(target?target[0].name:null))throw Error("nearest target "+x+","+z);
    const tags=new Set(order.filter(([t,d])=>d<(t.isCat?48:62)).slice(0,16).map(a=>a[0]));
    for(const t of targets){
      const count=t.obj.children.filter(o=>o.geometry instanceof THREE.PlaneGeometry).length;
      if(count!==Number(tags.has(t)))throw Error("tag "+t.name+" @ "+x+","+z);
    }
  }
  for(const s of sites)for(const dx of [-62,-9.5,0,5,9.5,48])sample(s.x+dx,s.z);
  const sparse=work;
  console.log("near and tags",frames,"frames",sparse,"hypot");
  ok("보행과 이름표 탐색에서 먼 대상의 정확한 거리 연산 생략",sparse<frames*targets.length*.1,sparse);
  targets.forEach((t,i)=>{t.x=i<2?5:i+3;t.z=0;});
  pets[0].x=-5;pets[1].x=-48;group[40].x=62;
  sample(0,0);group[0].vis=false;sample(0,0);group[1]._possessed=true;sample(0,0);
  for(const x of [-110,-96,-57.5,-14.5,-14.49999,0,65,124,123.99999])sample(x,0);
  ctx.Math=Math;NP.S().lively=saved.lively;G.npcs=saved.npcs;G.CATS=saved.CATS;G.P.x=G.P.z=0;
}


// Drive the live pedestrian loop against the map's actual node order. No tags
// or conversations here, so that only the walker selection consumes candidates.
{
  const graph=html.slice(html.indexOf("const NODES=[]"),html.indexOf("// 가장 큰 연결 덩어리"));
  const nodes=new Function("D","hAt","CAR","window",graph+"\nreturn NODES;")(JSON.parse(rd("campus.json")),()=>0,()=>true,{});
  const orig={...G},oldTags=NP.S().showTags,oldLive=NP.S().lively;
  let stamp=1e6,total=0,cost=0,invites=0;
  NP.S().showTags=false;NP.S().lively=true;G.CATS=[];G.NODES=nodes;
  ctx.Math=Object.create(Math);ctx.Math.random=()=>.625;
  ctx.Math.hypot=(...a)=>{cost++;return Math.hypot(...a);};
  function tick(){for(let f=0;f<46;f++)rafCb(stamp+=100);}
  function trial(x,z){
    G.P.x=x;G.P.z=z;
    const eligible=mkNpc(93,"club","산책",700,700);
    eligible.vis=false;eligible.loc={occ:2};const room=eligible.loc;
    const stay=mkNpc(94,"staff","직원",700,700);
    stay.vis=false;
    G.npcs=[stay,eligible];
    const valid=nodes.filter(([u,v],i)=>i%3===0&&Math.hypot(u-x,v-z)>24&&Math.hypot(u-x,v-z)<72);
    total+=Math.ceil(nodes.length/3);
    tick();
    if(stay.vis||eligible.vis!==(valid.length>=2))throw Error("wrong walker count");
    if(eligible.vis){
      invites++;
      const [sx,sz]=valid[Math.floor(valid.length*.625)];
      if(eligible.x!==sx||eligible.z!==sz||eligible.path[0][0]!==sx||eligible.path[0][1]!==sz||room.occ!==1)
        throw Error("walker changed at "+x+","+z);
    }
  }
  for(const s of JSON.parse(rd("shared-parking.json")).spots)trial(s.x,s.z);
  console.log("walker graph",nodes.length,"invitations",invites,"one full scan per location",total,"hypot",cost);
  ok("산책 유도에서 반경 밖 보행 노드 거리 계산 생략",invites>0&&cost<total/20,cost);
  G.npcs=[{vis:false,arch:"staff"},{vis:false,fixed:true},{vis:false,_possessed:true}];cost=0;
  tick();tick();
  ok("산책 가능한 인물이 없을 때 보행 노드 탐색 생략",cost===0,cost);
  G.P.x=G.P.z=0;G.NODES=[[24,0],0,0,[25,0],0,0,[71,0],0,0,[72,0]];
  const waiting={vis:false,arch:"fresh",x:0,z:0};
  G.npcs=[1,2,3,4].map(x=>({vis:true,x,z:0})).concat(waiting);
  tick();tick();
  ok("반경 안 4명이 보이면 산책 유도 중단",!waiting.vis);
  G.npcs[3].x=95;tick();tick();
  ok("24m, 72m와 95m 경계를 제외하고 후보 순서 유지",waiting.vis&&waiting.x===71&&waiting.path[0][0]===71);
  ctx.Math=Math;NP.S().showTags=oldTags;NP.S().lively=oldLive;Object.assign(G,orig);G.P.x=G.P.z=0;
}

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);

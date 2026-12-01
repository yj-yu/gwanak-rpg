// NPC 개성 아트웍 & 스타일링 스튜디오(npc-art.js) Node 검증: node tests/npcartnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("npc-art.js");
const html=rd("index.html");

ok("index.html data-idle에 npc-art.js 등록",/data-idle="[^"]*\bnpc-art\.js\b/.test(html));
ok("npc-art.js 문법 정상",(()=>{try{new Function(src);return true;}catch(e){console.error(e);return false;}})());
ok("가운뎃점 없음",!src.includes("\u00b7"));
ok("밤샘/철야/새벽까지 소재 없음",!/밤샘|철야|새벽까지/.test(src));

// Mock DOM + Canvas + THREE + ASSETS + PlayKit VM
const noop=()=>{};
const ctx2d={
  fillStyle:"",strokeStyle:"",lineWidth:1,lineJoin:"",lineCap:"",font:"",textAlign:"",textBaseline:"",
  clearRect:noop,fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,closePath:noop,
  moveTo:noop,lineTo:noop,quadraticCurveTo:noop,arc:noop,ellipse:noop,rect:noop,roundRect:noop,
  fill:noop,stroke:noop,save:noop,restore:noop,translate:noop,rotate:noop,clip:noop,
  createLinearGradient:()=>({addColorStop:noop})
};
const elById={};
const mkEl=(tag,id)=>{
  const el={
    tagName:(tag||"div").toUpperCase(),id:id||"",className:"",innerHTML:"",textContent:"",hidden:false,
    width:256,height:256,dataset:{},style:{},children:[],scrollTop:0,clientWidth:300,clientHeight:210,
    classList:{add:noop,remove:noop,toggle:noop},
    getContext:()=>ctx2d,
    toDataURL:()=>"data:image/png;base64,MOCKPORTRAIT",
    addEventListener:noop,setAttribute:noop,insertAdjacentHTML(pos,html){this.innerHTML=html+this.innerHTML;},
    appendChild(c){this.children.push(c);if(c&&c.id)elById[c.id]=c;return c;},
    insertBefore(c){this.children.unshift(c);return c;},
    querySelector:()=>null,querySelectorAll:()=>[]
  };
  if(id)elById[id]=el;
  return el;
};
const doc={
  head:mkEl("head"),body:mkEl("body"),hidden:false,
  createElement:t=>mkEl(t),
  getElementById:id=>id==="na-css"?null:(elById[id]||mkEl("div",id))
};
class Vec3{
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  setScalar(s){this.x=this.y=this.z=s;return this;}
  multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this;}
}
class Obj3{
  constructor(){this.children=[];this.visible=true;this.parent=null;this.userData={};this.position=new Vec3();this.rotation=new Vec3();this.scale=new Vec3(1,1,1);}
  add(...a){a.forEach(c=>{c.parent=this;this.children.push(c);});return this;}
  remove(...a){a.forEach(c=>{const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);c.parent=null;});return this;}
  traverse(fn){fn(this);this.children.forEach(c=>c.traverse&&c.traverse(fn));}
}
const THREE={
  Group:class extends Obj3{},
  Mesh:class extends Obj3{constructor(g,m){super();this.isMesh=true;this.geometry=g||{dispose:noop};this.material=m;}},
  TorusGeometry:function(){},OctahedronGeometry:function(){},CircleGeometry:function(){this.rotateX=noop;},
  MeshBasicMaterial:function(){},Scene:class extends Obj3{},
  HemisphereLight:class extends Obj3{},DirectionalLight:class extends Obj3{},
  PerspectiveCamera:class extends Obj3{constructor(){super();this.aspect=1;}lookAt(){}updateProjectionMatrix(){}},
  WebGLRenderer:function(){this.domElement=mkEl("canvas");this.setPixelRatio=noop;this.getPixelRatio=()=>1;this.setSize=noop;this.render=noop;}
};

const mkNpc=(id,arch,name,x,z)=>{
  const o=new THREE.Group();o.scale.setScalar(1.25);o.userData.kind=arch;
  return {id,arch,name,x,z,vis:true,rel:0,obj:o};
};
const mkCat=(name,color,x,z)=>{
  const o=new THREE.Group();
  const aw=new THREE.Mesh({dispose:noop},{});
  const cm=new THREE.Group();cm.userData.awake=aw;cm.add(aw);o.add(cm);
  return {isCat:true,name,color,x,z,aff:1,obj:o,model:cm};
};
const npcs=[
  mkNpc(1,"fresh","김하늘",2,2),
  mkNpc(2,"club","이서윤",5,3),
  mkNpc(3,"grad","박도현",8,4),
  mkNpc(4,"prof","최교수",12,5),
  mkNpc(5,"senior","한소라",15,6)
];
const CATS=[mkCat("치즈","#f3a64a",4,-1),mkCat("삼색이","#f5efe6",6,-2)];

const hooks={body:[],arm:[],leg:[],sleeve:[]};
let builtBodyParts=0,builtArmParts=0,makePersonCalls=0,buildCatCalls=0;
const ASSETS={
  ready:true,hooks,
  _lib:{
    box:(...a)=>({type:"box",a}),cyl:(...a)=>({type:"cyl",a}),part:(...a)=>({type:"part",a}),
    merge:ps=>({count:ps.length,dispose:noop}),
    ICO:{},CONE:{},CYL:{},MAT:{},setSeed:noop
  },
  makePerson(kind,opt){
    makePersonCalls++;
    const ex=new Set((opt&&opt.extra)||[]);
    const bp=[],ap=[];
    const H={box:this._lib.box,cyl:this._lib.cyl,part:this._lib.part,ICO:{},CONE:{},CYL:{},
      skin:opt.skin||"#e8c09c",hair:opt.hair||"#222",top:opt.top||"#fff",bot:opt.bot||"#333",
      hc:opt.hatc||"#7a1f2a",pc:opt.packc||"#3b4a6b",ac:opt.accc||"#e9776b",fxc:opt.fxc||"#facc15",lite:false};
    for(const f of hooks.body)f(ex,bp,H);
    for(const f of hooks.arm)f(ex,ap,true,H);
    builtBodyParts+=bp.length;builtArmParts+=ap.length;
    const g=new THREE.Group();g.userData.opt=opt;g.userData.bp=bp.length;g.userData.ap=ap.length;
    return g;
  },
  buildCat(fur,name){
    buildCatCalls++;
    const g=new THREE.Group();
    const aw=new THREE.Mesh({dispose:noop},{});
    g.userData.awake=aw;g.userData.fur=fur;g.userData.cname=name;g.add(aw);
    return g;
  },
  forget:noop,disposeCharacter:noop
};

const acts=[],toasts=[],entries=[],says=[],refreshes=[],titles=[];
let openTalkOrigCalled=0;
const G={
  P:{x:0,z:0,yaw:0},npcs,CATS,
  closeCard:noop,walkTo:noop,
  say:(n,t)=>says.push({n:n.name,t}),
  openTalk:t=>{openTalkOrigCalled++;return t;}
};
const X={storyTalk:null};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,R:()=>({role:"student",started:true}),X:()=>X,day:()=>1,hour:()=>14,rain:()=>false,
  snd:noop,toast:m=>toasts.push(m),card:noop,act:(l,f,p)=>acts.push({l,f,p}),
  store:(_,f)=>({S:f(),save:noop}),cap:noop,grant:(_,__,o)=>({xp:o.xp||0,money:o.money||0,rep:o.rep||0}),
  gotTxt:r=>`+${r.xp} XP`,
  entry:(id,o)=>entries.push({id,o}),ready:fn=>fn(G)
};

const NPCLooks={rain:false,lookOf:()=>({extra:["backpack"]}),apply:()=>5};
const Custom={S:{skin:"#f1d2b3",hair:"#6b4a2e",hs:"bob",fit:"hood",top:"#3b5b8a",bt:"pants",bot:"#2c2c33",foot:"shoes",shoe:"#f5f5f5",hat:"cap",hatc:"#222222",face:"glasses",neck:"none",back:"backpack",hand:"coffee",pet:"none",fx:"none",accc:"#e9776b",h:1,w:1},OPTS:{hs:[["bob","단발"]],fit:[["hood","후드"]]},unlocked:()=>true,set:noop};
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,THREE,ASSETS,NPCLooks,Custom,
  Titles:{grant:(id,n)=>titles.push({id,n})},
  Mind:{mindOf:n=>({hobby:n.id===1?"고양이 사진 찍기":"밴드 합주",style:"joker",aff:0})},
  NpcPossess:{
    profileOf:t=>({name:t.name,lv:10,yrTxt:"25학번 ",roleLabel:"새내기",handle:"관악러너",status:"산책 중",meta:{i:"🌱"}}),
    state:()=>({possessing:false}),
    possess:noop,
    refreshBody:t=>refreshes.push(t.name)
  },
  Math,Date,performance:{now:()=>1000},
  requestAnimationFrame:()=>1,cancelAnimationFrame:noop,
  addEventListener:noop,removeEventListener:noop,
  setTimeout:fn=>{if(typeof fn==="function")fn();return 1;},clearTimeout:noop
};
ctx.window=ctx;
vm.runInNewContext(src,ctx);
const NA=ctx.window.NpcArt;

ok("NpcArt 초기화, FunHub 입구 및 ASSETS.hooks 3D 확장 등록",
  !!(NA&&NA.ready&&entries.some(e=>e.id==="npcart")&&hooks.body.length===1&&hooks.arm.length===1),
  {entries:entries.length,bodyHooks:hooks.body.length,armHooks:hooks.arm.length});

ok("자동 캠퍼스 개성 스타일링 적용 (NPC 5명 + 고양이 2마리)",
  makePersonCalls>=5&&buildCatCalls>=2&&!!npcs[0]._art&&!!CATS[0]._art,
  {makePersonCalls,buildCatCalls});

// 1) Mind 취미 기반 개성 자동 매칭 확인 (id=1 취미: 고양이 사진 찍기 -> catears/petcat)
const a0=NA.artOf(npcs[0]);
ok("Mind 취미 연동 자동 개성 스타일링 (고양이 취미 -> 고양이 귀 & 어깨 고양이)",
  a0.hat==="catears"&&a0.pet==="petcat",a0);

// 2) 프리셋 적용 & 신규 3D 아트 파츠 (별빛 베레모, 팔레트, 미니 이젤, 땋은머리) 메시 생성 확인
builtBodyParts=0;builtArmParts=0;
const preOk=NA.applyPreset(npcs[1],"painter");
ok("프리셋(미대 베레모 작가) 적용 및 신규 3D 바디/팔 파츠 정상 빌드",
  preOk&&builtBodyParts>0&&builtArmParts>0&&npcs[1]._art.hat==="art_beret_star"&&npcs[1]._art.hand==="art_palette",
  {builtBodyParts,builtArmParts,art:npcs[1]._art});

// 3) 2D 일러스트 초상화 렌더링 (사람 + 고양이)
const u1=NA.portraitURL(npcs[1]);
const uCat=NA.portraitURL(CATS[0]);
ok("2D 일러스트 초상화 DataURL 정상 생성 (사람 & 고양이)",
  u1.startsWith("data:image/png")&&uCat.startsWith("data:image/png"));

// 4) 교내 고양이 3D 소품 & 털색 커스터마이징
NA.setArt(CATS[0],{fur:"#c4b5fd",catHat:"crown",catFace:"sunglass",catNeck:"bell",catBack:"wings",catFx:"halo",nick:"황제 치즈"},{reward:true});
ok("교내 고양이 털색 + 3D 소품 부착(awake.userData.catArt) & 빙의 바디 동기화",
  CATS[0].model.userData.fur==="#c4b5fd"&&!!CATS[0].model.userData.awake.userData.catArt&&refreshes.includes("치즈"),
  {fur:CATS[0].model.userData.fur,hasArt:!!CATS[0].model.userData.awake.userData.catArt,refreshes});

// 5) 5명 스타일링 마일스톤 -> 「관악 스타일 디렉터」 칭호 획득
for(const n of npcs.slice(0,4))NA.setArt(n,{nick:"멋진 "+n.name},{reward:true});
ok("5명 개성 스타일링 달성 시 「관악 스타일 디렉터」 칭호 지급",
  NA.S().styledKeys.length>=5&&titles.some(t=>t.id==="style_director"),
  {styled:NA.S().styledKeys.length,titles});

// 6) 사람 & 고양이 대화 카드에 2D 초상화 + 꾸미기 버튼 자동 삽입
acts.length=0;
X.storyTalk(npcs[1]);
const cbodyHtml=doc.getElementById("cbody").innerHTML;
ok("사람 NPC 대화 카드에 2D 초상화 카드 및 아트 꾸미기 버튼 자동 삽입",
  cbodyHtml.includes("na-talk-card")&&acts.some(a=>/아트 꾸미기/.test(a.l)),
  {hasCard:cbodyHtml.includes("na-talk-card"),acts:acts.map(a=>a.l)});

acts.length=0;
G.openTalk(CATS[0]);
ok("교내 고양이 대화 카드에도 초상화 + 꾸미기 버튼 + 빙의 버튼 자동 삽입",
  openTalkOrigCalled===1&&acts.some(a=>/꾸미기/.test(a.l))&&acts.some(a=>/빙의하기/.test(a.l)),
  acts.map(a=>a.l));

// 7) 스튜디오 열기 / 탭 전환 / 닫기 / 기본 복구 오류 없음
const openOk=NA.openStudio(npcs[2],"hair");
const isOpen1=NA.isOpen();
NA.closeStudio(false);
const resetOk=NA.resetNPC(npcs[1]);
ok("NPC 아트웍 스튜디오 열기/닫기 및 기본 복구 정상 동작",
  openOk&&isOpen1&&!NA.isOpen()&&resetOk&&!NA.S().customs["npc:2"]);

// 8) NPCLooks.apply() 실행 시 커스텀 스타일 보존 확인
NPCLooks.apply();
ok("계절/비 NPCLooks.apply() 이후에도 사용자 커스텀 NPC 스타일 보존",
  !!NA.S().customs["npc:1"]&&npcs[0]._art.custom===true);

console.log(fail?`\nFAIL (${fail})`:"\nALL OK");
process.exit(fail?1:0);

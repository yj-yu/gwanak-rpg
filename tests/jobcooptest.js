// 직업 상생 의뢰판 & 1분 나침반(job-coop.js) + 직업 퀘스트 버그 회귀 확인(Node만)
// 사용: node tests/jobcooptest.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.resolve(__dirname,"..");
const store={};let bad=0;
const ok=(n,c,i="")=>{if(!c)bad++;console.log(c?"PASS":"FAIL",n,c?"":i);};

const G={
  P:{x:10,z:20,pay:50000,rep:3,gpa:3.5,inside:null,riding:false,quests:[]},
  SU:{i:1,c:[0,0],door:0,name:"학생회관",label:"학생회관"},
  LIB:{i:2,c:[50,50],door:0,name:"중앙도서관",label:"중앙도서관"},
  ADMIN:{i:3,c:[80,80],door:0,name:"행정관",label:"행정관"},
  LECTS:[{i:4,c:[30,30],door:0,name:"인문관",label:"인문관"}],
  FOODS:[{i:5,c:[12,12],door:0,name:"두레미담",label:"두레미담"}],
  DORMS:[{i:6,c:[90,90],door:0,name:"관악사",label:"관악사"}],
  NAMED:[{i:1,c:[0,0],door:0,name:"학생회관",label:"학생회관"},{i:4,c:[30,30],door:0,name:"인문관",label:"인문관"},{i:5,c:[12,12],door:0,name:"두레미담",label:"두레미담"}],
  NODES:[[0,0]],GATE:[0,-100],JAHA:{p:[[70,140],[80,150]]},BUDLE:{p:[[100,200],[110,210]]},
  dayIdx:()=>5,hourOf:()=>12,hAt:()=>0,BASE:100,
  cardOpen(t,s,h){this._card={t,s,h};},act(){},closeCard(){},toast(){},skipMinutes(){},markSide(){},renderBuildingCard(){}
};
const R={started:true,role:"prof",lv:12,cnt:{meet:2,lect:4,study:120},s:{paper:30,prop:20},stamps:new Set(),climb:0};
const A={ROLES:{
  prof:{name:"교수",icon:"👩‍🏫"},student:{name:"새내기",icon:"🎒"},staff:{name:"교직원",icon:"🪪"},
  rider:{name:"배달 라이더",icon:"🛵"},cook:{name:"학관 조리원",icon:"🥄"},hiker:{name:"등산객",icon:"🥾"},
  guard:{name:"캠퍼스 지킴이",icon:"🔦"},butler:{name:"캠퍼스 고양이 집사",icon:"🥫"},catphoto:{name:"길고양이 사진가",icon:"📷"}
},EVENTS:[],roleOf:()=>A.ROLES[R.role]||{name:R.role,icon:"🪪"},xp(){},pay(n){G.P.pay+=n;},st(){}};
const jxMap={};
const navProviders=[];
const ctx={
  console,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,
  navigator:{webdriver:true},location:{search:""},performance:{now:()=>1000},
  localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}},
  document:{addEventListener(){},getElementById:()=>({hidden:true}),querySelectorAll:()=>[]},
  __g:G,__rpg:R,RPG:{_:A},
  RPGX:{_:{ITEMS:{}},_more:{TITLES:[]},_story:{giveTitle(){},S:{titles:[],done:new Set()},STORIES:{},ITEMS_ADD:{},STORY_CHAIN:{},startStory(){}},_ids:{CAT:[],JOB:{},J:{unlocked:new Set(),meta:{}}},_deep:{SIG:{}}},
  RPGSave:{register(){}},
  QuestNav:{register(fn,name){navProviders.push({fn,name});},track(){},autoTo(){}},
  HUD:{register(){}},
  JobQuests:{D:{jobs:{prof:{n:"첫 강의의 분필",steps:[{d:"강의동 방문",at:"lect"}]}}},Z:{r:{prof:{i:0}}},cur:()=>({d:"강의동 방문",at:"lect"}),place:()=>({pred:b=>G.LECTS.includes(b),label:"강의동"}),jxAdd:(r,n)=>{jxMap[r]=(jxMap[r]||0)+n;},open(){}},
  Peak:{Z:{spec:{},adv:{},adv3:{},deep:{boss:0},raid:{clears:0},exp:{clears:{}},walk:0},SPECS:{},JOBX:{},CAREER:[],addBon(){},_ext:{
    tgP:{lib:()=>G.LIB,su:()=>G.SU,admin:()=>G.ADMIN,dorm:()=>G.DORMS[0],jaha:()=>({c:[75,145],label:"자하연",r:40,point:true}),gate:()=>({c:[0,-100],label:"정문",r:30,point:true}),budle:()=>({c:[105,205],label:"버들골",r:50,point:true}),yaksu:()=>({c:[-342,1446],label:"약수정",r:30,point:true}),
      lect:()=>({pred:b=>G.LECTS.includes(b),label:"강의동 아무 곳"}),food:()=>({pred:b=>G.FOODS.includes(b),label:"식당 아무 곳"})},
    cV:{},
    atTg:tg=>!!tg,
    pickTg:tg=>tg&&tg.pred?(G.NAMED.find(tg.pred)||G.SU):tg,
    topPt:()=>({c:[278,1600],label:"능선 최고 지점"}),title(){},note(){},gr:()=>({})
  }}
};
ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,"jobs-ext.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,"job-coop.js"),"utf8"),ctx);

const JX=ctx.JobsExt,JC=ctx.JobCoop;
ok("JobCoop 로드 및 기본 의뢰판 3건 생성",JC&&JC.ready&&JC.S.board.length>=3,JSON.stringify(JC&&JC.S));
ok("확장 신분 21종의 역할 이야기(STORIES)와 기념 장신구(ITEMS), 진로 전직(CAREER)이 정상 등록됨",
  Object.keys(ctx.RPGX._story.STORIES).length===21&&ctx.RPGX._story.STORIES.monk&&ctx.RPGX._story.STORIES.president&&ctx.Peak.CAREER.length>=20);

// 1) 교수로 품앗이 의뢰 발행 → 새내기로 갈아 끼워 수락 및 완수 → 양쪽 숙련도 상승 및 상생 인장 획득
R.role="prof";
const uid=JC.postMyRole();
ok("교수 신분으로 품앗이 의뢰 발행",!!uid&&JC.S.dayPost===1&&(jxMap.prof||0)>=20,uid);
const myPost=JC.S.board.find(x=>x.uid===uid);
ok("같은 신분(교수)으로는 자기가 올린 의뢰를 수행할 수 없음",!JC.canDo(myPost,"prof"));
R.role="student";
ok("새내기 신분으로 갈아 끼우면 교수 의뢰 수행 가능",JC.canDo(myPost,"student"));
const acc=JC.accept(uid);
ok("상생 의뢰 수락 및 활성 등록",acc&&JC.S.active===uid);
const navItems=navProviders.flatMap(p=>p.fn()||[]);
ok("QuestNav에 상생 의뢰 목표 좌표가 정상 등록됨",navItems.some(x=>x.id==="coop:"+uid&&(x.b||typeof x.x==="number")),JSON.stringify(navItems));
const prevProf=jxMap.prof||0;
const done=JC.fulfill(uid);
ok("상생 의뢰 완수: 상생 인장 +1, 발행한 교수와 수행한 새내기 모두 직업 숙련 상승",done&&JC.S.seals===1&&(jxMap.prof||0)>=prevProf+60&&(jxMap.student||0)>=45,JSON.stringify({seals:JC.S.seals,jxMap}));

// 2) 지금 뭐 하지? (1분 나침반) 추천 목록과 카드 열기
const sugs=JC.suggestions();
JC.compass();
ok("1분 나침반(지금 뭐 하지?)이 현재 신분 할 일을 추천하고 카드를 연다",sugs.length>=1&&G._card&&/나침반/.test(G._card.t),JSON.stringify(sugs.map(s=>s.title)));

// 3) 회귀 확인: Peak.cV에 FUNKEYS와 meet가 등록되어 JX.val이 정상 값을 돌려주는가
R.role="prof";R.cnt.meet=4;
ok("회귀 확인: JX.val('meet')가 교수 R.cnt.meet를 정상 반환",JX.val("meet")>=4,JX.val("meet"));
R.role="clicker";JX.Z.r.clicker={drill:7};
ok("회귀 확인: Peak.cV에 FUNKEYS('drill')가 등록되어 전직/단계 시험에서 읽힘",ctx.Peak._ext.cV.drill&&ctx.Peak._ext.cV.drill()===7);

// A board request on the lawn must not spend 20 minutes when E means take a seat.
{
  const park=require("../campus.json").a.find(a=>a.n==="버들골").p;
  const c=park.reduce(([x,z],[u,v])=>[x+u/park.length,z+v/park.length],[0,0]);
  const lawn=Object.freeze({c,r:60,label:"버들골",point:true}),px=ctx.Peak._ext;
  px.tgP.budle=()=>lawn;
  px.atTg=tg=>tg.point&&Math.hypot(G.P.x-tg.c[0],G.P.z-tg.c[1])<tg.r;
  const item={id:"club_stage",uid:"lawn",fromRole:"busker",mine:false,done:false};
  R.role="student";
  JC.S.board=[item];JC.S.active=null;
  let spent=0;
  G.skipMinutes=n=>{spent+=n;};
  const X=ctx.RPGX;
  const clear=()=>!X.hint("")&&!X.interact()&&!item.done&&spent===0;
  [G.P.x,G.P.z]=[415.65,396.19];
  ok("미수락 잔디 의뢰가 풍산마당 객석에서 실행되지 않음",clear());
  const button={dataset:{acc:item.uid}},guided=[];
  ctx.document.querySelectorAll=sel=>sel==="#cbody [data-acc]"?[button]:[];
  ctx.QuestNav.autoTo=id=>guided.push(id);
  JC.openBoard();button.onclick();
  ok("수락한 의뢰를 한 번에 안내",guided.length===1&&guided[0]==="coop:"+item.uid,guided);
  const dest=navProviders.flatMap(p=>p.fn()||[]).find(x=>x.id==="coop:"+item.uid);
  ok("수락 후에도 무대와 객석은 잔디 의뢰 구역 밖",!!dest&&dest.r>0&&dest.r<Math.hypot(dest.x-395.5,dest.z-393)-27.2&&clear());
  [G.P.x,G.P.z]=[393.6,402.2];
  ok("광장에서 의뢰 시간을 소비하지 않음",clear());
  [G.P.x,G.P.z]=c;
  ok("버들골 중심에서 열기구 탑승을 가로채지 않음",clear());
  for(const balloon of [c,[435.91,373.65],[c[0],c[1]+6]]){
    ok("열기구 위치별 탑승 범위가 잔디 의뢰 반경과 겹치지 않음",
      dest&&Math.hypot(dest.x-balloon[0],dest.z-balloon[1])>dest.r+13,balloon);
  }
  [G.P.x,G.P.z]=[dest.x,dest.z];
  ok("같은 요청이 잔디에서 한 번만 완료됨",/자리 정돈/.test(X.hint(""))&&X.interact()&&item.done&&!X.interact()&&spent===20&&lawn.r===60);
  button.onclick();
  ok("이미 처리된 의뢰는 다른 목표의 안내를 켜지 않음",guided.length===1&&JC.S.active===null);
}

process.exit(bad?1:0);

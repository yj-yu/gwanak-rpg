// 통합 스킬트리와 월드, 직업 기술(skills-ext.js) 빠른 검증(브라우저 없이 vm): node tests/treenode.js
const fs=require('fs'),vm=require('vm');
const toasts=[];let cardT="",acts=[];
const B=[];const mk=(label,c)=>{const b={label,c,i:B.length};B.push(b);return b;};
const LIB=mk("중앙도서관",[0,0]),SU=mk("학생회관",[100,0]),ADMIN=mk("행정관",[200,0]),LAB=mk("301동",[300,500]),K=mk("규장각",[50,50]),DORM=mk("기숙사",[400,400]),LECT=mk("강의동",[10,300]);
let t=8*60;
const P={x:0,z:0,inside:null,st:80,pay:500000,rep:0,gpa:3,quests:[],riding:false,dexB:new Set()};
const G={P,B,LIB,SU,ADMIN,LABS:[LAB],LECTS:[LECT],LIBS:[LIB],DORMS:[DORM],FOODS:[SU],GATE:[-200,-400],BUDLE:{p:[[0,0],[10,0],[10,10]]},STOPS:[],BYDONG:new Map([["301",LAB],["103",K]]),
  D:{bounds:[0,0,200,200]},BASE:0,hAt:()=>10,poiBy:()=>({c:[5,5]}),npcs:Array.from({length:30},(_,i)=>({id:i,name:"n"+i,met:false})),
  dayIdx:()=>Math.floor(t/1440),hourOf:()=>(t%1440)/60,wday:()=>Math.floor(t/1440)%7,get t(){return t},set t(v){t=v},skipMinutes:m=>{t+=m},
  toast:m=>toasts.push(m),cardOpen:(a,b,c)=>{cardT=a+" | "+b;acts=[];},act:(l,f)=>{acts.push([l,f]);return {};},closeCard:()=>{},renderBuildingCard:()=>{},post:()=>{},badge:()=>{}};
const R={role:"student",lv:12,xp:0,xpDay:0,started:true,cnt:{study:0,lect:0,desk:0,fix:0,guide:0,meet:0},s:{paper:0},climb:0,log:[],queue:[],evDone:new Set(),lab:LAB};
const xp=(n)=>{R.xp+=n;R.xpDay+=n;};
const EVENTS=[];
const ROLES={student:{name:"새내기",icon:"🎒"},grad:{name:"대학원생",icon:"🧪"},prof:{name:"교수",icon:"📚"}};
const story={S:{titles:[],title:null},giveTitle(t){story.S.titles.push(t);story.S.title=t;}};
const RPGX={_deep:{D:{wins:0,battles:0,skills:{}},SKILLS:[],skillCard:()=>{},battle:(f,o)=>o.onEnd(true,false,{turn:2}),BOSS:{hp:180,atk:[10,17],moves:["x"]}},_grow:{},_:{stat:k=>5,BOSSES:[]},_story:story};
const custom={S:{hat:"none",hand:"none",fit:"tee",neck:"none"},set(k,v){custom.S[k]=v;},UNLOCK:{}};
const regs={};
const win={RPGX,RPG:{_:{xp,st:n=>{P.st+=n},stat:(k,n,lo,hi)=>{R.s[k]=Math.min(hi,(R.s[k]||0)+n)},mental:()=>{},EVENTS,ROLES,roleOf:()=>ROLES[R.role],good:()=>true}},
  __g:G,__rpg:R,RPGSave:{register:(k,o)=>regs[k]=o},Custom:custom,__rpgid:{unlocked:new Set(),wallet:{},meta:{maxLv:12}},Balance:{state:()=>({salt:"s"}),grant:(k,tg,o)=>{if(o.xp)xp(o.xp);if(o.money)P.pay+=o.money;if(o.rep)P.rep+=o.rep;return o;}}};
win.window=win;
// 빠른 기술 칸이 생성하는 패널과 슬롯을 실제 DOM과 같은 순서로 붙인다.
const skillElement=()=>({
  style:{},dataset:{},classList:{contains:()=>false},children:[],
  addEventListener(){},appendChild(child){this.append(child);return child;},append(...nodes){this.children.push(...nodes);}
});
const ctx=vm.createContext({window:win,navigator:{webdriver:true},location:{search:""},document:{hidden:false,addEventListener(){},getElementById:()=>({hidden:true}),querySelector:()=>null,createElement:skillElement,head:{appendChild(){}},body:{appendChild(){}}},addEventListener(){},setInterval:()=>0,performance:{now:()=>Date.now()},
  setTimeout:(f)=>0,console,RPGSave:win.RPGSave,QuestNav:undefined,localStorage:{getItem:()=>null,setItem(){}},Math,JSON,Object,Array,Set,Map,String,Number,Date,isFinite});
win.Grow={Z:{sk:{study:{l:3},body:{l:2}}},SK:{study:{e:'📖',n:'공부'},body:{e:'💪',n:'몸'}}};
for(const f of ['rpg-peak.js','rpg-tree.js','skills-ext.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..',f),'utf8'),ctx);

const Tr=win.Tree;
const ok=(n,c,i)=>{
  if(!c)process.exitCode=1;
  console.log((c?"PASS":"FAIL")+" | "+n+(c?"":" | "+JSON.stringify(i)));
};
const all=Object.values(Tr.NODES);ok("공통 트리 8갈래 192노드",all.length===192&&Object.keys(Tr.BR).length===8,all.length);
R.lv=12;win.__rpgid.meta.maxLv=12;const pt=Tr.points();ok("점수 = 레벨 11 + 솜씨 5 + 명성 0",pt.earned===16,pt);
ok("뿌리 노드 배우기",Tr.learn("study0")&&Tr.rank("study0")===1);
ok("선행 없이 못 배움",!Tr.can("study3")&&/앞 노드/.test(Tr.why("study3")),Tr.why("study3"));
Tr.learn("study1");ok("능력치 노드: 지능 +1",Tr.statB("INT")===1&&RPGX._.stat("INT")===6,[Tr.statB("INT"),RPGX._.stat("INT")]);
ok("분기 any 선행",Tr.can("study4"));
Tr.learn("study3");ok("레벨 조건(4줄 Lv 18)",/Lv 18/.test(Tr.why("study9"))||!Tr.can("study9"));
ok("전투 기술: rpg-deep에 등록, 배운 표시",RPGX._deep.SKILLS.some(s=>s.id==="t_study3")&&RPGX._deep.D.skills.t_study3===1);
const sk=RPGX._deep.SKILLS.find(s=>s.id==="t_study3");RPGX._deep.D.battles=1;const d=sk.dmg();ok("한 전투에 한 번(쓰면 0)",d>0&&RPGX._deep.D.skills.t_study3===0);RPGX._deep.D.battles=2;ok("다음 전투엔 다시",RPGX._deep.D.skills.t_study3===1);
const b0=win.Peak.bon("study");ok("상시 효과가 Peak.bon에",b0>=0.03,b0);
// 생활 기술(사건 선택지)
EVENTS.push({id:"wifi",t:"와이파이",ch:[["a",()=>"x"]],when:()=>true});
Tr.hookEvents();const ev=EVENTS.find(e=>e.id==="wifi");const n0=ev.ch.length;
R.lv=12;for(const id of ["hand0","hand1","hand3"]){if(!Tr.learn(id))console.log("learn fail",id,Tr.why(id));}
ok("생활 기술: 사건 선택지 추가",ev.ch.length===n0+1,[n0,ev.ch.length]);
// 직업 트리
ok("전직 전엔 직업 트리 없음",Tr.jobNodes().length===0);
win.Peak.Z.spec.student="ace";ok("1차 전직 뒤 직업 노드 12개",Tr.jobNodes().length===12);
const ja=Tr.jobNodes()[0].id;ok("직업 1차 기본기 배우기",Tr.learn(ja));const j2=Tr.jobNodes().find(n=>n.stage===2).id;ok("2차는 전직 전 잠김",/2차 전직/.test(Tr.why(j2)),Tr.why(j2));
// 저장, 초기화
const sv=Tr.collect();const sp=Tr.T.spent;Tr.apply({});ok("빈 상태",Tr.T.spent===0);Tr.apply(sv);ok("저장 왕복",Tr.T.spent===sp&&Tr.rank("study1")===1,[sp,Tr.T.spent]);
P.pay=1e6;const pay0=P.pay;ok("초기화(비용)",Tr.reset()&&Tr.T.spent===0&&P.pay<pay0&&RPGX._deep.D.skills.t_study3===undefined,[P.pay,RPGX._deep.D.skills]);
Tr.open("study");ok("화면: 탭과 SVG",/스킬트리/.test(cardT));

// ── 새 갈래, 궁극, 월드 기술, 직업 기술 (skills-ext.js) ──
const S=win.Skills;
ok("선행은 같은 갈래의 윗줄",all.every(n=>n.req.every(q=>Tr.NODES[q]&&Tr.NODES[q].br===n.br&&Tr.NODES[q].row<n.row)));
ok("궁극 Lv 50, 100, 150",Object.keys(Tr.BR).every(b=>Tr.NODES[b+20].lv===50&&Tr.NODES[b+22].lv===100&&Tr.NODES[b+23].lv===150));
const waIds=all.filter(n=>n.fx.t==="wa").map(n=>n.fx.id);ok("월드 기술 노드는 ACT에 있고 ACT는 모두 트리에",waIds.every(id=>S.ACT[id])&&Object.keys(S.ACT).every(id=>waIds.includes(id)),[waIds.length,Object.keys(S.ACT).length]);
const keys=new Set(Object.keys(Tr.PKN));const fxKeys=[];for(const n of all){if(n.fx.t==="p")fxKeys.push(n.fx.k);if(n.fx.t==="pp")fxKeys.push(...Object.keys(n.fx.v));}
for(const r in S.JOB)for(const j of S.JOB[r]){if(j.p)fxKeys.push(...Object.keys(j.p));if(j.b)fxKeys.push(...Object.keys(j.b));}for(const a of Object.values(S.ACT))if(a.b)fxKeys.push(...Object.keys(a.b));
ok("효과 키는 모두 이름이 있다",fxKeys.every(k=>keys.has(k)),fxKeys.filter(k=>!keys.has(k)));
const ROLE_IDS="student grad prof staff hiker rider guard duck driver cat cook exchange gosi alum visitor resident pungsu monk pastor rotc butler librarian squirrel creator clicker clubpres gardener catphoto stargazer menuchef tourguide tutor reporter cheer lostfound busker yaksuman".split(" ");
ok("직업마다 고유 기술(버스커는 자리만)",ROLE_IDS.every(r=>S.JOB[r]&&S.JOB[r].length>=(r==="busker"?1:3)),ROLE_IDS.filter(r=>!S.JOB[r]));
const badJ=Object.entries(S.JOB).flatMap(([r,l])=>l.filter(j=>!(j.n&&j.i&&(j.p||(j.cd>0&&j.say)))).map(j=>r+":"+j.n));ok("직업 기술: 이름, 아이콘, 쓰면 한 줄",!badJ.length,badJ);
ok("가운뎃점 없음",!/·/.test(JSON.stringify(Object.values(S.JOB).flat().map(j=>[j.n,j.say]))+Object.values(S.SAY).join("")+all.map(n=>n.n).join("")));
// 점수 많이 주고 배우기
Tr.addSrc(()=>500);R.lv=160;win.__rpgid.meta.maxLv=160;
ok("Lv 150 이정표 점수 +16",Tr.points().from.ms===16,Tr.points().from);
for(const id of ["body0","body16","body17","body18","body19","study0","study16","study17","study18","study19","hand0","hand16"])Tr.learn(id);
ok("월드 기술 배우면 빠른 칸에 자동",S.Z.bar.includes("sprint"),S.Z.bar);
const spd0=P.spdMul||1;ok("전력 질주 쓰기",S.use("sprint")&&S.bon("spd")>=0.4,S.bon("spd"));S._tick();ok("이동 속도 배율이 걸린다",P.spdMul>spd0*1.35,P.spdMul);
ok("대기 시간 중엔 못 씀",!S.use("sprint"));
ok("계단 다리: 오르막 감속 줄이기",P.slopeMul<1,P.slopeMul);
ok("정밀한 손: items perk 키",S.bon("i_craft")>=0.02,S.bon("i_craft"));
const x0=R.xp,kb=S.bon("k_study");win.Balance.grant("study","t",{xp:100});ok("공부 보상 경험치(트리 +4%, 새내기 상시 +3%)",kb>=0.069&&R.xp-x0===Math.round(100*(1+kb)),[R.xp-x0,kb]);
ok("솜씨 성장 배율",S.growMul("study")>1.07,S.growMul("study"));
// 직업 기술
win.JobsExt={stageOf:()=>4,name:()=>"등산왕",Z:{st:{}}};R.role="hiker";S._tick();
ok("등산객 기술 셋, 1단계 공짜",S.jobList("hiker").length===3&&S.jLevel("hiker",0)===1&&S.jLevel("hiker",2)===1);
const sl=S.bon("slope");ok("깔딱고개 돌파 쓰기(빠른 칸 자동)",S.Z.bar.includes("j:hiker:1")&&S.use("j:hiker:1")&&S.bon("slope")>sl+0.6,[S.Z.bar,S.bon("slope")]);
const spB=Tr.points().spent;ok("직업 기술 올리기(점수)",S.jUp(0)&&S.jLevel("hiker",0)===2&&Tr.points().spent===spB+1);
const ss=S.collect();S.apply({});ok("기술 저장 왕복",(S.apply(ss),S.jLevel("hiker",0)===2&&S.Z.bar.includes("sprint")));
ok("register 고리(busker.js)",S.register("busker",{id:"bk_t",n:"테스트 연주",i:"🎵",st:0,mp:5,cd:10,say:"t"})&&S.JOB.busker.some(j=>j.id==="bk_t"));
P.pay=1e7;Tr.reset();ok("초기화하면 직업 기술 단계도",S.jLevel("hiker",0)===1&&Tr.points().spent===0);
Tr.open("food");ok("새 갈래 화면",/스킬트리/.test(cardT));Tr.open("job");ok("직업 탭",/스킬트리/.test(cardT));

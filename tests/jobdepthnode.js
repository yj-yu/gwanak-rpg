// 관악 직업 심화 시스템(job-depth.js) Node 검증: node tests/jobdepthnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("job-depth.js");
const html=rd("index.html");
const sfSrc=rd("skills-fun.js");

ok("index.html data-idle에 job-depth.js 등록",/data-idle="[^"]*\bjob-depth\.js\b/.test(html));
ok("job-depth.js 문법 정상",(()=>{try{new Function(src);return true;}catch(_){return false;}})());
ok("가운뎃점(·) 없음",!src.includes("·"));
ok("밤샘/철야/새벽까지 소재 없음",!/밤샘|철야|새벽까지/.test(src));

// skills-fun.js에서 38개 전체 신분 키 추출
const all38=[...sfSrc.matchAll(/^\s{2}([a-z]+):\{id:"sf_/gm)].map(m=>m[1]);
ok("기준 38개 신분 키 확인",all38.length===38,all38.length);

// VM 환경 구성 (DOM + PlayKit + Skills + JobQuests + RPGX)
const cards=[],acts=[],toasts=[],entries=[],buffs=[],titles=[],jxAdds=[];
let qMap={};
const fakeNode=(tag)=>({
  tagName:(tag||"div").toUpperCase(),className:"",id:"",textContent:"",innerHTML:"",dataset:{},style:{},children:[],hidden:false,
  width:360,height:86,
  classList:{toggle(){},add(){},remove(){}},
  appendChild(x){this.children.push(x);return x;},
  prepend(x){this.children.unshift(x);},
  insertBefore(x){this.children.unshift(x);},
  getContext:()=>({clearRect(){},fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},fillText(){}}),
  querySelector(){return null;},
  querySelectorAll:()=>[]
});

let lastCv=null,lastSafe=null,lastBold=null;
const doc={
  head:fakeNode("head"),body:fakeNode("body"),hidden:false,
  getElementById:id=>{
    if(id==="jd-css")return null;
    if(id==="jdTimCv")return lastCv||(lastCv=fakeNode("canvas"));
    if(id==="jdSafe")return lastSafe||(lastSafe=fakeNode("button"));
    if(id==="jdBold")return lastBold||(lastBold=fakeNode("button"));
    return fakeNode("div");
  },
  createElement:tag=>fakeNode(tag),
  querySelectorAll:sel=>{
    if(sel==="#cbody [data-o]")return qMap.opts||[];
    return [];
  }
};
const wallet={student:{lv:5}};
const G={P:{x:0,z:0,st:80,pay:0,rep:0},skipMinutes(){},closeCard(){},cardOpen:(t,s,h)=>{
  cards.push({t,s,h});
  // Round 1 options mock
  qMap.opts=[0,1,2].map(i=>({dataset:{o:String(i)},onclick:null}));
  lastCv=fakeNode("canvas");lastSafe=fakeNode("button");lastBold=fakeNode("button");
},act:(l,fn,p)=>acts.push({l,fn,p})};
const R={started:true,role:"student",lv:5};
const RPG={ROLES:Object.fromEntries(all38.map(k=>[k,{name:k,icon:"🪪",color:"#ffd166"}]))};
const RPGX={_ids:{J:{wallet}},_story:{giveTitle:t=>titles.push(t)}};
const Skills={addBuff:(src,b,dur,lv,i,n)=>buffs.push({src,b,dur,lv,i,n})};
const JobQuests={jxAdd:(r,n)=>jxAdds.push({r,n})};
let activeKeyFn=null,pendingTimers=[];
let savedJob=null;
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,R:()=>R,X:()=>RPGX,day:()=>1,
  snd:()=>{},toast:m=>toasts.push(m),
  card:(t,s,h)=>G.cardOpen(t,s,h),act:(l,f,p)=>G.act(l,f,p),
  store:(_,f)=>({S:f(),save(){savedJob=JSON.parse(JSON.stringify(this.S));}}),
  cap:()=>{},grant:(_,__,o)=>({xp:o.xp||0,money:o.money||0,rep:o.rep||0}),gotTxt:r=>`+${r.money}원, +${r.xp} XP`,
  entry:(id,o)=>entries.push({id,o}),
  keys:fn=>{activeKeyFn=fn;return ()=>{activeKeyFn=null;};},
  ready:fn=>fn(G)
};
const dormGiven=[];
const DormRoom={has:id=>dormGiven.some(x=>x.id===id),give:(id,why)=>{dormGiven.push({id,why});return true;}};
const Peak={Z:{spec:{student:"acad"},adv:{student:true},adv3:{}},SPECS:{student:[{id:"acad",n:"학부 연구생"}]},JOBX:{acad:{n2:"수석 장학생",n3:"관악의 석학"}},card:()=>{}};
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,RPG,RPGX,Skills,JobQuests,DormRoom,Peak,
  performance:{now:()=>1000},Math,
  requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},
  setTimeout:fn=>{pendingTimers.push(fn);return 1;},clearTimeout:()=>{}
};
ctx.window=ctx;
vm.runInNewContext(src,ctx);
const JD=ctx.window.JobDepth;

ok("JobDepth VM 초기화 및 FunHub 입구 등록",!!(JD&&JD.ready&&entries.some(e=>e.id==="jobdepth")));

// 38개 신분 데이터 완전성 검증
const missingRoles=all38.filter(r=>!JD.DEPTH[r]);
const badRoles=[];
const perkIds=new Set();
for(const r of all38){
  const d=JD.DEPTH[r];if(!d)continue;
  if(!d.place||!d.shift||!d.craft||!d.dilemma)badRoles.push(r+":meta");
  if(!Array.isArray(d.opts)||d.opts.length!==3)badRoles.push(r+":opts");
  if(!d.twist||!d.twist.q||!d.twist.safe||!d.twist.bold)badRoles.push(r+":twist");
  if(!Array.isArray(d.perks)||d.perks.length!==2)badRoles.push(r+":perks");
  else for(const p of d.perks){
    if(perkIds.has(p.id))badRoles.push(r+":dupPerk:"+p.id);
    perkIds.add(p.id);
    if(!p.b||!Object.keys(p.b).length||!["zone","pay","clutch"].includes(p.shiftFx))badRoles.push(r+":perkSpec:"+p.id);
  }
}
ok("38개 전 신분 DEPTH 커버리지 100%",missingRoles.length===0&&Object.keys(JD.DEPTH).length===38,missingRoles);
ok("38개 신분 데이터 구조 및 고유 전문화 특성 76종 무결성",badRoles.length===0&&perkIds.size===76,{badRoles,perkCount:perkIds.size});

// 10대 교차 시너지 무결성
const badSyn=JD.SYNERGIES.filter(s=>s.roles.length!==3||s.roles.some(r=>!JD.DEPTH[r])||!Object.keys(s.b).length);
ok("10대 교차 커리어 시너지 무결성",JD.SYNERGIES.length===10&&badSyn.length===0,badSyn);

// 특성 해금 & 집중 오라 발동 테스트
const picked=JD.pickPerk("student","st_note");
const focused=JD.activateFocus("student");
ok("초기 포인트로 특성 해금 및 집중 오라 Skills.addBuff 연동",picked&&focused&&buffs.some(b=>b.src==="jobdepth:student"),{picked,focused,buffs});

// 3라운드 현장 시프트 전체 진행 테스트
cards.length=0;acts.length=0;pendingTimers.length=0;
JD.startShift("student");
ok("시프트 Round 1 카드 열림",cards.length===1&&/1\/3/.test(cards[0].t));
// Round 1 선택 1번 클릭 -> Round 2 이동
qMap.opts[0].onclick();
ok("시프트 Round 2 타이밍 캔버스 진입",cards.length===2&&/2\/3/.test(cards[1].t)&&typeof lastCv.onclick==="function");
// Round 2 3회 타격 -> 타이머 실행 -> Round 3 이동
lastCv.onclick();lastCv.onclick();lastCv.onclick();
while(pendingTimers.length)pendingTimers.shift()();
ok("시프트 Round 3 피날레 진입",cards.length===3&&/3\/3/.test(cards[2].t)&&typeof lastBold.onclick==="function");
// Round 3 승부수 선택 -> 완료 카드 & 숙련도/보상 반영
lastBold.onclick();
const rsAfter=JD.getRoleState("student");
ok("시프트 완료: 등급 산출, 숙련 EXP 증가, JobQuests 연동",
  cards.length===4&&/완료/.test(cards[3].t)&&rsAfter.shifts===1&&rsAfter.mxp>0&&jxAdds.length===1,
  {title:cards[3]&&cards[3].t,rsAfter,jxAdds});

// 두 번째 시프트로 특성 포인트 획득 후 Lv.2 강화 검증
JD.startShift("student");qMap.opts[0].onclick();lastCv.onclick();lastCv.onclick();lastCv.onclick();
while(pendingTimers.length)pendingTimers.shift()();
lastBold.onclick();
const upgraded=JD.upgradePerk("student","st_note");
ok("시프트 누적 보상 포인트로 특성 Lv.2 강화 성공",upgraded&&JD.getRoleState("student").plv.st_note===2,{upgraded,st:JD.S()});

// 교차 커리어 시너지 1/3 잠금 -> 2/3 기본 공명 -> 3/3 완전 공명 + 칭호 부여
const synFail=JD.activateSynergy("syn_acad");
wallet.grad={lv:3};
const synTier1=JD.activateSynergy("syn_acad");
wallet.prof={lv:3};
const synTier2=JD.activateSynergy("syn_acad");
ok("교차 커리어 시너지 단계별 해금(1/3 차단, 2/3 발동, 3/3 완전 공명+칭호)",
  !synFail&&synTier1&&synTier2&&titles.length===1&&buffs.some(b=>b.src==="jobsyn:syn_acad"&&b.lv===3),
  {synFail,synTier1,synTier2,titles});

// 허브 3개 탭, 38직업 현장 좌표(HOME_SPOT), 커리어 마일스톤 트로피 5단계 검증
const missingHome=all38.filter(r=>!JD.HOME_SPOT[r]);
ok("38개 전 신분 본업 현장 좌표(HOME_SPOT) 100% 매핑",missingHome.length===0,missingHome);
// 3번째 시프트 완료 후 첫 마일스톤(m_shift3) 수령 및 중복 방지
JD.startShift("student");qMap.opts[0].onclick();lastCv.onclick();lastCv.onclick();lastCv.onclick();
while(pendingTimers.length)pendingTimers.shift()();
lastBold.onclick();
const m1=JD.claimMilestone("m_shift3");
const m1Dup=JD.claimMilestone("m_shift3");
const mLocked=JD.claimMilestone("m_roles10");
ok("커리어 마일스톤 트로피 수령, 중복 차단 및 미달 잠금",m1&&!m1Dup&&!mLocked&&JD.MILESTONES.length===5,{m1,m1Dup,mLocked});

cards.length=0;
JD.openHub("student","overview");
JD.openHub("student","campaigns");
JD.openHub("student","synergy");
JD.openHub("student","dossier");
const ms=JD.getMasteryStats();
ok("직업 심화 허브 4개 탭 및 마스터리 통계 정상",cards.length===4&&ms.played===1&&ms.total===38&&ms.shifts===3,ms);

// 6대 커리어 연쇄 캠페인 무결성, 완수 수령 + 기숙사 기념품 지급 + 1일 1회 선배 특강 검증
const dormSrc=rd("dorm-room.js");
const badCamp=JD.CAMPAIGNS.filter(c=>c.roles.length!==3||c.roles.some(r=>!JD.DEPTH[r])||!dormSrc.includes(c.dorm+":"));
ok("6대 커리어 연쇄 캠페인 신분/기숙사 가구 매핑 무결성",JD.CAMPAIGNS.length===6&&badCamp.length===0,badCamp);

const campFail=JD.claimCampaign("camp_academic");
JD.getRoleState("grad").shifts=1;
JD.getRoleState("prof").shifts=1;
const ptsBefore=JD.S().pts;
const campOk=JD.claimCampaign("camp_academic");
const campDup=JD.claimCampaign("camp_academic");
ok("커리어 캠페인 미달 차단, 3직업 완수 보상(+2pt, 기숙사 가구, 칭호) 및 중복 차단",
  !campFail&&campOk&&!campDup&&JD.S().pts===ptsBefore+2&&dormGiven.some(x=>x.id==="study_board"),
  {campFail,campOk,campDup,dormGiven});

const mBoost1=JD.mentorBoost("student");
const mBoost2=JD.mentorBoost("student");
ok("1일 1회 선배 노하우 특강(+25 숙련, 15분 오라) 및 당일 중복 차단",
  mBoost1&&!mBoost2&&buffs.some(b=>b.src==="jobdepth:mentor"),{mBoost1,mBoost2});

ok("숙련 승급 시 기숙사 승급 기념품(DormRoom.give) 자동 지급",dormGiven.some(x=>x.id==="k_knot"),dormGiven);
const pki=JD.peakInfo("student");
ok("Peak 1~3차 전직 연동(peakInfo 단계 및 전직 트랙 로드맵)",pki.stage===2&&pki.name==="수석 장학생"&&pki.tracks.length===1,pki);

const beforeExternal=JD.S().pts;
const added=JD.addMasteryPoints?.(1);
ok("외부 직업 보상 지급 및 즉시 저장",added===true&&JD.S().pts===beforeExternal+1&&savedJob.pts===JD.S().pts);
const beforeInvalid=JD.S().pts;
const invalid=[0,-1,1.5,NaN,Infinity,"2",Number.MAX_SAFE_INTEGER].map(n=>JD.addMasteryPoints?.(n));
ok("유효하지 않은 외부 보상 거부",invalid.every(v=>v===false)&&JD.S().pts===beforeInvalid&&savedJob.pts===beforeInvalid);
console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);

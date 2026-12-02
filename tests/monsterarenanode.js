// 관악 몬스터 아레나 & 파트너 응원대(monster-arena.js) Node 검증: node tests/monsterarenanode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("monster-arena.js");
const html=rd("index.html");

ok("index.html data-idle에 monster-arena.js 등록",/data-idle="[^"]*\bmonster-arena\.js\b/.test(html));
ok("monster-arena.js 문법 정상",(()=>{try{new Function(src);return true;}catch(_){return false;}})());
ok("가운뎃점(·) 없음",!src.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(src));

const cards=[],toasts=[],entries=[],buffs=[],signs=[],spots=[],dormGiven=[],grants=[];
let activeKeyFn=null,btnMap={},hubBtnMap={},cardHidden=false,cardActs=[];
const fakeNode=(tag)=>({
  tagName:(tag||"div").toUpperCase(),className:"",id:"",textContent:"",innerHTML:"",dataset:{},style:{},children:[],hidden:false,
  appendChild(x){this.children.push(x);return x;},
  querySelector(){return null;},
  querySelectorAll:()=>[]
});
const doc={
  head:fakeNode("head"),body:fakeNode("body"),hidden:false,
  getElementById:id=>id==="ma-css"?null:id==="card"?{hidden:cardHidden}:fakeNode("div"),
  querySelector:sel=>{const h=cards.at(-1)?.h||"";const m=h.match(/data-ma-battle="(\d+)"/),hub=h.match(/data-ma-hub="(\d+)"/),result=h.match(/data-ma-result="(\d+)"/);return sel==="#cbody [data-ma-result]"&&result?{dataset:{maResult:result[1]}}: sel==="#cbody [data-ma-battle]"&&m?{dataset:{maBattle:m[1]}}:sel==="#cbody [data-ma-hub]"&&hub?{dataset:{maHub:hub[1]}}:null;},
  createElement:tag=>fakeNode(tag),
  querySelectorAll:sel=>{
    if(sel==="#cbody [data-boss]"){
      hubBtnMap={};return [...(cards.at(-1)?.h||"").matchAll(/data-boss="([^"]+)"/g)].map(m=>{const b={dataset:{boss:m[1]},onclick:null};hubBtnMap[m[1]]=b;return b;});
    }
    if(sel==="#cbody [data-mv]"){
      btnMap={};
      return ["STA","INT","CHA","LUK","guard","ult","club","tea"].map(mv=>{
        const b={dataset:{mv},onclick:null};btnMap[mv]=b;return b;
      });
    }
    return [];
  }
};
const G={P:{x:0,z:0,st:60,pay:0,rep:0},ADMIN:{c:[120,180]},freeSpot:(x,z)=>[x,z],cardOpen:(t,s,h)=>cards.push({t,s,h}),act(){},closeCard(){}};
let jdState={pts:1,roles:{student:{mxp:50,perk:"st_note",plv:{st_note:2}}}};
let thermosCups=[{id:"yaksu_yuja",grade:"S"}];
const saved={};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,X:()=>null,day:()=>2,
  snd:()=>{},toast:m=>toasts.push(m),
  store:(name,f)=>({S:f(),save(){saved[name]=JSON.parse(JSON.stringify(this.S));}}),
  cap:()=>{},grant:(_,__,o)=>{grants.push(o);return {xp:o.xp||0,money:o.money||0,rep:o.rep||0};},gotTxt:r=>`+${r.money}원, +${r.xp} XP`,
  card:(t,s,h)=>{cardActs=[];cards.push({t,s,h});},act:(label,fn)=>cardActs.push({label,fn}),
  keys:fn=>{activeKeyFn=fn;return ()=>{if(activeKeyFn===fn)activeKeyFn=null;};},
  sign:(x,z,l)=>signs.push({x,z,l}),
  spot:(t,fn,h)=>spots.push({t,fn,h}),
  entry:(id,o)=>entries.push({id,o}),
  ready:fn=>fn(G)
};
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,Date,Math,
  __rpg:{lv:12,role:"student"},
  RPGX:{_:{stat:()=>10},_story:{S:{titles:[]}}},
  Peak:{Z:{spec:{student:"acad"},adv:{student:true},adv3:{}},SPECS:{student:[{id:"acad",n:"학부 연구생"}]},JOBX:{acad:{n2:"수석 장학생",n3:"관악의 석학"}}},
  GwanakBrew:{S:()=>({thermos:thermosCups}),drinkThermos:()=>{if(!thermosCups.length)return false;thermosCups.shift();return true;}},
  Clubs:{C:{joined:["deepest"]},rankIdx:()=>2,nm:()=>"Deepest"},
  ClubSkills:{CLUB_SK:{deepest:{i:"🧠",n:"딥러닝 어텐션"}}},
  Wild:{S:{reg:{duck:1}},BY:{duck:{id:"duck",n:"선배 오리",e:"🦆",weak:"CHA"},hill:{id:"hill",n:"공대 오르막",e:"⛰️",weak:"STA"}}},
  DormRoom:{has:()=>false,give:(id,why)=>dormGiven.push({id,why})},
  Skills:{addBuff:(src,b,dur)=>buffs.push({src,b,dur})},
  Vitals:{stMax:100},setTimeout:()=>0
};
ctx.window=ctx;
vm.runInNewContext(rd("job-depth.js"),ctx);
Object.assign(ctx.JobDepth.S(),jdState);jdState=ctx.JobDepth.S();
vm.runInNewContext(src,ctx);
const MA=ctx.window.MonsterArena;

ok("MonsterArena 초기화, 6대 시련 보스, 3D 표지판, E 스팟, FunHub 입구 등록",
  !!(MA&&MA.ready&&MA.BOSSES.length===6&&signs.length===1&&spots.length===1&&entries.some(e=>e.id==="monsterarena")));

// 파트너 몬스터 지정: 미등록 거부, 등록 수락 + 10분 응원 오라 발동 & 재충전 쿨타임
const badP=MA.setPartner("hill");
const goodP=MA.setPartner("duck");
const bf1=MA.activatePartnerBuff();
const bf2=MA.activatePartnerBuff();
ok("파트너 몬스터 지정(등록 검증) 및 10분 응원 오라 + 쿨타임 보호",
  !badP&&goodP&&bf1&&!bf2&&buffs.some(b=>b.src==="arena:partner"),{badP,goodP,bf1,bf2});

// 허브 열림 + 턴제 보스 배틀 완주(동아리 협공 + 보온병 무료 회복 + 전직 증폭 필살기 + 약점 공격)
cards.length=0;
MA.openHub(null);
ok("아레나 로비 정상 열림(전직 단계 및 보온병 표시)",cards.length===1&&/몬스터 아레나/.test(cards[0].t)&&/수석 장학생/.test(cards[0].h));

MA.startBattle("monday_lord");
if(btnMap.tea&&btnMap.tea.onclick)btnMap.tea.onclick(); // 보온병 턴 소모 없는 회복
ok("전투 중 보온병 특제 차 무료 마시기 연동",thermosCups.length===0);
if(btnMap.club&&btnMap.club.onclick)btnMap.club.onclick(); // 동아리 1회 협공 소환
for(let i=0;i<15&&MA.S().wins===0;i++){
  if(activeKeyFn){
    activeKeyFn({key:"6"}); // 필살기 가능하면 발동
    if(MA.S().wins>0)break;
    activeKeyFn({key:"3"}); // CHA 약점 공략
  }
}
ok("보스 시련 턴제 승리, 최초 돌파 보너스 & JobDepth 특성 포인트 +1 연동",
  MA.S().wins===1&&MA.S().cleared.monday_lord===1&&jdState.pts===2,{wins:MA.S().wins,cleared:MA.S().cleared,pts:jdState.pts});

ok("아레나 첫 승리의 직업 포인트가 직업 저장소에도 즉시 저장",saved.jobdepth?.pts===2,saved.jobdepth);
const beat=id=>{
  MA.startBattle(id);
  for(let i=0;i<20&&activeKeyFn;i++){
    activeKeyFn?.({key:"6"});activeKeyFn?.({key:id==="sugang_dragon"?"2":id==="stairs_301"?"1":"3"});
  }
};
beat("monday_lord");
ok("재도전으로 최초 직업 보상을 중복 지급하지 않음",MA.S().cleared.monday_lord===2&&jdState.pts===2&&saved.jobdepth?.pts===2);
beat("hydra_team");beat("stairs_301");
ok("서로 다른 첫 세 보스의 직업 포인트 모두 저장",jdState.pts===4&&saved.jobdepth?.pts===4);
beat("sugang_dragon");
ok("네 번째 보스부터 직업 포인트 추가 지급 없음",MA.S().cleared.sugang_dragon===1&&jdState.pts===4&&saved.jobdepth?.pts===4);

// The fictional trainer is optional and never changes rewarded trial progression.
MA.openHub(null);
ok("practice coach is available in the hub without adding a seventh trial",
  /data-boss="practice_coach"/.test(cards.at(-1).h)&&MA.BOSSES.length===6);
const beforePractice=JSON.stringify(MA.S()),beforePracticeSave=JSON.stringify(saved),
  beforePracticeGrants=grants.length,beforePracticePoints=jdState.pts,beforePracticeDorm=dormGiven.length;
thermosCups.push({id:"practice_tea",grade:"S"});
MA.startBattle("practice_coach");
ok("practice duel uses the fictional NPC and clearly states no rewards",
  /훈련 조교/.test(cards.at(-1).t)&&/보상 없음/.test(cards.at(-1).s));
ok("practice hides the consumable tea action",!cards.at(-1).h.includes('data-mv="tea"'));
btnMap.tea.onclick();
ok("even direct stale tea callback cannot consume an item in practice",thermosCups.length===1);
for(let i=0;i<12&&activeKeyFn;i++){activeKeyFn?.({key:"3"});}
ok("practice victory shows training result",/연습 대련 성공/.test(cards.at(-1).t));
ok("practice victory does not alter arena records, saved data, rewards, mastery or keepsakes",
  JSON.stringify(MA.S())===beforePractice&&JSON.stringify(saved)===beforePracticeSave&&
  grants.length===beforePracticeGrants&&jdState.pts===beforePracticePoints&&dormGiven.length===beforePracticeDorm);
MA.startBattle("practice_coach");
const oldPractice=activeKeyFn;
MA.openHub(null);oldPractice?.({key:"3"});
ok("leaving practice does not alter records or revive duel",JSON.stringify(MA.S())===beforePractice&&/아레나/.test(cards.at(-1).t)&&activeKeyFn===null);
thermosCups.length=0;

// Hub actions must also expire when closed, replaced, or after starting a duel.
MA.openHub(null);const staleCoach=hubBtnMap.practice_coach.onclick;
cardHidden=true;const hubCard=cards.at(-1);staleCoach();
ok("closed hub cannot start a hidden practice duel",cards.at(-1)===hubCard);
cardHidden=false;MA.openHub(null);const freshCoach=hubBtnMap.practice_coach.onclick;
freshCoach();const duelCard=cards.at(-1);freshCoach();staleCoach();
ok("detached hub buttons cannot restart an active duel",cards.at(-1)===duelCard&&/훈련 조교/.test(duelCard.t));
const composeCard=cards.at(-1);activeKeyFn?.({key:"3",isComposing:true});
ok("IME composition cannot consume a combat turn",cards.at(-1)===composeCard);

// A rendered battle owns its controls only until the card is replaced.
MA.startBattle("thesis_titan");
const firstButton=btnMap.guard.onclick,firstKey=activeKeyFn;
const renders=cards.length;
firstKey({key:"5",repeat:true});
ok("held combat key does not spend another turn",cards.length===renders);
firstKey({key:"5",target:{closest:()=>({})}});
ok("typing in another input does not attack",cards.length===renders);
const beforeAttack=cards.length;
firstButton();
ok("current attack advances exactly one turn",cards.length===beforeAttack+1);
const nextKey=activeKeyFn,after=cards.length;
firstButton();firstKey({key:"5"});
ok("detached button and previous render key cannot attack",cards.length===after&&activeKeyFn===nextKey);
PlayKit.card("unrelated","", "<p>other screen</p>");
const unrelated=cards.length;
const consumed=nextKey?.({key:"5"});
ok("replaced card does not revive arena or consume numeric key",cards.length===unrelated&&activeKeyFn===null&&consumed===false);
MA.startBattle("monday_lord");
const hiddenKey=activeKeyFn,hiddenButton=btnMap.CHA.onclick;
cardHidden=true;
const hiddenCount=cards.length;
hiddenButton();hiddenKey({key:"3"});
ok("closed card cannot take a hidden turn",cards.length===hiddenCount&&activeKeyFn===null);
cardHidden=false;
MA.startBattle("monday_lord");
const staleBattle=btnMap.CHA.onclick;
MA.startBattle("hydra_team");
const another=cards.length;
staleBattle();
ok("old battle callback cannot affect new boss",cards.length===another);

// Result buttons must expire after a close, a replacement, or a rematch.
const practiceResult=()=>{
  MA.startBattle("practice_coach");
  for(let i=0;i<12&&activeKeyFn;i++)activeKeyFn?.({key:"3"});
  return cardActs.slice();
};
let resultBtns=practiceResult();
ok("practice result has a unique card marker and three actions",/data-ma-result=/.test(cards.at(-1).h)&&resultBtns.length===3);
const resultCard=cards.at(-1);
cardHidden=true;resultBtns[0].fn();
ok("closed practice result cannot restart a duel",cards.at(-1)===resultCard);
cardHidden=false;resultBtns=practiceResult();
resultBtns[0].fn();const rematch=cards.at(-1);
ok("current result rematch works",/훈련 조교/.test(rematch.t)&&!!activeKeyFn);
resultBtns[0].fn();resultBtns[1].fn();
ok("old result retry and lobby cannot interrupt a new duel",cards.at(-1)===rematch);
resultBtns=practiceResult();
PlayKit.card("unrelated","","<p>other screen</p>");
const other=cards.at(-1);
resultBtns[1].fn();
ok("replaced result cannot reopen arena",cards.at(-1)===other);
beat("monday_lord");
const rewardedBtns=cardActs.slice(),rewardedCard=cards.at(-1);
cardHidden=true;rewardedBtns[0].fn();
ok("closed rewarded trial result cannot restart battle",cards.at(-1)===rewardedCard);
cardHidden=false;
// Explicit Close must retire the result even if another UI later exposes the old DOM.
resultBtns=practiceResult();
const closedResult=cards.at(-1);
resultBtns[2].fn();
cardHidden=false;
resultBtns[0].fn();resultBtns[1].fn();
ok("explicit result close permanently retires its actions",cards.at(-1)===closedResult);
console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);

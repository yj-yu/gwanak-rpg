// Real DOM and life-board integration, with a synthetic wild win counter increment.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const p=await browser.newPage({viewport:{width:1100,height:800}});
  const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
  const focused=html.replace(/(<script src="idle-mods\.js" data-idle=")[^"]+(")/,'$1job-depth.js monster-arena.js gwanak-brew.js$2');
  assert.notEqual(focused,html);
  await p.route("http://game.local/index.html?*",r=>r.fulfill({contentType:"text/html",body:focused}));
  await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0&lang=ko",{waitUntil:"commit",timeout:120000});
  await p.waitForFunction(()=>window.RPGLife&&window.Wild&&window.__g&&window.__rpg?.started,null,{timeout:240000});
  const start=await p.evaluate(()=>{
   GameMenu?.hideTitle?.();GameMenu?.close?.();const g=__g;g.closeCard();RPG._.R.queue.length=0;
   const life=RPGLife,B=life.L().board,d=g.dayIdx();
   B.day=d;B.week=Math.floor(d/7);B.active=[];B.weekly=[];
   const tpl=life.TPL.find(x=>x.id==="wildpatrol");
   if(!tpl)throw Error("missing PvE request");
   const q={uid:++B.seq,tpl:tpl.id,kind:"cnt",key:tpl.key,n:1,done:false,title:"test patrol",ask:"test",client:"test",rw:{money:tpl.money,xp:tpl.xp,coin:1}};
   B.offers=[q];life.boardCard();
   const old=document.querySelector("#cbody [data-acc]");
   if(!old)throw Error("missing accept action");
   g.closeCard();old.click();
   const closedBlocked=B.active.length===0;
   life.boardCard();document.querySelector("#cbody [data-acc]").click();
   const accepted=B.active.length===1&&B.active[0]===q&&q.base===Wild.S.win;
   old.click();
   const staleBlocked=B.active.length===1;
   const before=B.doneN,coins=B.coin;
   g.closeCard();Wild.S.win+=1; // controlled fixture, not an actual combat simulation
   return {closedBlocked,accepted,staleBlocked,before,coins};
  });
  assert.equal(start.closedBlocked,true);assert.equal(start.accepted,true);assert.equal(start.staleBlocked,true);
  await p.waitForFunction(n=>RPGLife.L().board.doneN===n+1,start.before,{timeout:30000});
  const end=await p.evaluate(()=>({active:RPGLife.L().board.active.length,coins:RPGLife.L().board.coin}));
  assert.equal(end.active,0);assert.ok(end.coins>=start.coins+1&&end.coins<=start.coins+3);
  console.log("PASS: real DOM request acceptance, stale action isolation, synthetic PvE win counted by live tick");
  const npc=await p.evaluate(()=>{
   const life=RPGLife,g=__g,n=g.npcs.find(n=>n.arch==="fresh")||g.npcs[0];
   if(!n)throw Error("no NPC");
   const state=life.L(),before=state.gifts,bag=__rpgw.bag;
   if(!RPGX._.ITEMS.choco)throw Error("missing gift fixture item");
   bag.unshift("choco");bag.unshift("choco");
   const count=()=>bag.filter(x=>x==="choco").length;
   const beforeItems=count();
   life.giftCard(n);const old=document.querySelector("#giftGrid button");
   if(!old)throw Error("missing gift button");
   g.closeCard();old.click();
   const closedBlocked=state.gifts===before&&count()===beforeItems;
   life.giftCard(n);const live=document.querySelector("#giftGrid button");live.click();
   const valid=state.gifts===before+1&&count()===beforeItems-1;
   life.boardCard();live.click();
   const replacedBlocked=state.gifts===before+1&&count()===beforeItems-1&&!!document.getElementById("lifeBoardMarker");
   return {closedBlocked,valid,replacedBlocked};
  });
  assert.deepEqual(npc,{closedBlocked:true,valid:true,replacedBlocked:true});
  console.log("PASS: real NPC gift consumption, stale gift button and replacement card isolation");

  const relay=await p.evaluate(()=>{
   const life=RPGLife,g=__g,B=life.L().board,n=g.npcs.find(x=>x.arch==="senior"),b=g.SU||g.NAMED.find(x=>x.inCampus!==false);
   if(!n||!b||g.B[b.i]!==b)throw Error("missing relay world fixtures");
   const tpl=life.TPL.find(x=>x.id==="routecheck");if(!tpl)throw Error("missing checklist template");
   const q={uid:++B.seq,tpl:tpl.id,kind:"relay",arch:"senior",b:b.i,bl:b.label,phase:0,title:"test checklist",ask:"test",client:"test",done:false,rw:{xp:tpl.xp,money:tpl.money,coin:1}};
   B.offers=[q];if(!life.accept(q))throw Error("relay accept failed");
   const previousInside=g.P.inside,coins=B.coin,done=B.doneN;
   g.cardOpen("NPC","","<p>test</p>");RPGX.storyTalk(n);
   const pick=[...document.querySelectorAll("#cacts button")].find(x=>x.textContent.includes("점검표 받기"));if(!pick)throw Error("missing pickup button");
   pick.click();pick.click();
   const picked=q.phase===1&&B.doneN===done&&B.active.includes(q);
   g.P.inside=b; // controlled location fixture; live tick handles the inspection.
   window.__relayFixture={q,n,previousInside,done,coins};
   return {picked};
  });
  assert.equal(relay.picked,true);
  await p.waitForFunction(()=>window.__relayFixture.q.phase===2,null,{timeout:30000});
  const finished=await p.evaluate(()=>{
   const g=__g,B=RPGLife.L().board,{q,n,previousInside,done,coins}=window.__relayFixture;
   g.P.inside=previousInside;
   const noEarlyReward=B.doneN===done&&B.active.includes(q);
   g.cardOpen("NPC","","<p>test</p>");RPGX.storyTalk(n);
   const btn=[...document.querySelectorAll("#cacts button")].find(x=>x.textContent.includes("점검 결과 전달"));if(!btn)throw Error("missing report button");
   btn.click();btn.click();
   return {noEarlyReward,complete:B.doneN===done+1&&!B.active.includes(q),coins:B.coin-coins};
  });
  assert.equal(finished.noEarlyReward,true);assert.equal(finished.complete,true);assert.ok(finished.coins>=1&&finished.coins<=3);
  console.log("PASS: real NPC pickup/report actions and live inspection tick with controlled building fixture");
  const cancel=await p.evaluate(()=>{
   const life=RPGLife,g=__g,B=life.L().board,tpl=life.TPL.find(x=>x.id==="wildpatrol");
   const q={uid:++B.seq,tpl:tpl.id,kind:"cnt",key:tpl.key,n:99,title:"test abandon",ask:"test",client:"test",done:false,rw:{money:tpl.money,xp:tpl.xp,coin:1}};
   B.offers=[q];if(!life.accept(q))throw Error("cancel fixture acceptance failed");
   const done=B.doneN,coins=B.coin,pay=g.P.pay;
   const drop=()=>document.querySelector('#cbody [data-drop="'+q.uid+'"]');
   const action=s=>[...document.querySelectorAll("#cacts button")].find(b=>b.textContent.includes(s));
   life.boardCard();drop().click();action("계속 진행").click();
   const kept=B.active.includes(q);
   drop().click();const stale=action("의뢰 포기 확정");g.closeCard();stale.click();
   const staleBlocked=B.active.includes(q);
   life.boardCard();drop().click();const confirm=action("의뢰 포기 확정");confirm.click();confirm.click();
   const abandoned=!B.active.includes(q)&&!B.offers.includes(q)&&!life.accept(q);
   const noReward=B.doneN===done&&B.coin===coins&&g.P.pay===pay;
   const noQuest=!g.P.quests.some(x=>x.kind==="board"&&x.uid===q.uid);
   return {kept,staleBlocked,abandoned,noReward,noQuest};
  });
  assert.deepEqual(cancel,{kept:true,staleBlocked:true,abandoned:true,noReward:true,noQuest:true});
  console.log("PASS: real board abandonment confirmation, stale action and quest removal");
  const quiz=await p.evaluate(()=>{
   const life=RPGLife,g=__g,state=life.L();let completed=0;
   const btn=()=>document.querySelector("#cacts button");
   const before=state.quizOk;
   life.quizCard(1,"quiz regression",()=>completed++);
   const closed=btn();g.closeCard();closed.click();
   const closedBlocked=state.quizOk===before&&!document.querySelector("#lifeQuizFeedback");
   life.quizCard(1,"quiz regression",()=>completed++);
   const answer=btn();answer.click();const after=state.quizOk;
   answer.click();const duplicateBlocked=state.quizOk===after;
   const result=btn();result.click();result.click();
   life.quizCard(2,"quiz regression",()=>completed++);
   btn().click();const staleNext=btn();life.boardCard();staleNext.click();
   return {closedBlocked,duplicateBlocked,completed,boardIntact:!!document.querySelector("#lifeBoardMarker")};
  });
  assert.deepEqual(quiz,{closedBlocked:true,duplicateBlocked:true,completed:1,boardIntact:true});
  console.log("PASS: real quiz answer and result buttons reject duplicate and stale clicks");

  const rush=await p.evaluate(()=>{
   const life=RPGLife,g=__g,C=life.L().cook,b=g.FOODS[0];
   if(!b)throw Error("missing kitchen building");
   const action=s=>[...document.querySelectorAll("#cacts button")].find(x=>x.textContent.includes(s));
   const before=C.serve,completed=C.rush,rep=g.P.rep;
   const st=life.rush(b,{meal:"점심",force:true});if(!st)throw Error("rush did not start");
   const serve=action("내보내기");serve.click();serve.click();
   const once=C.serve===before+1&&st.i===1;
   action("다음 손님").click();serve.click();
   const oldBlocked=C.serve===before+1&&st.i===1;
   const abort=action("러시 중단");abort.click();abort.click();
   const completedOnce=C.rush===completed+1;
   const donate=action("푸드뱅크에 기부");donate.click();donate.click();
   const leftoversOnce=g.P.rep===rep+2;
   life.rush(b,{meal:"점심",force:true});const stale=action("내보내기");g.closeCard();stale.click();
   return {once,oldBlocked,completedOnce,leftoversOnce,closedBlocked:C.serve===before+1};
  });
  assert.deepEqual(rush,{once:true,oldBlocked:true,completedOnce:true,leftoversOnce:true,closedBlocked:true});
  console.log("PASS: kitchen rush serves, aborts and leftover rewards once; detached and closed cards are inert");

  const office=await p.evaluate(()=>{
   const life=RPGLife,g=__g,state=life.L(),b=g.ADMIN,role=RPG._.R.role;
   const action=s=>[...document.querySelectorAll("#cacts button")].find(x=>x.textContent.includes(s));
   state.day.doc=-1;state.day.vip=-1;
   const pay=g.P.pay,desk=RPG._.R.cnt.desk;
   life.docDesk(b);const stale=action("번호표 뽑고");g.closeCard();stale.click();
   const closedBlocked=state.day.doc===-1&&g.P.pay===pay;
   life.docDesk(b);const wait=action("번호표 뽑고"),machine=action("무인 발급기");wait.click();wait.click();machine.click();
   const documentOnce=state.day.doc===g.dayIdx()&&(role!=="student"||g.P.pay===pay+10000);
   life.vipDesk(b);const approve=action("승인"),reject=action("반려");approve.click();approve.click();reject.click();
   return {closedBlocked,documentOnce,vipOnce:RPG._.R.cnt.desk===desk+1};
  });
  assert.deepEqual(office,{closedBlocked:true,documentOnce:true,vipOnce:true});
  console.log("PASS: office daily documents and VIP choices are single-use; closed cards do not consume daily task");

  const appointment=await p.evaluate(()=>{
   const life=RPGLife,g=__g,state=life.L(),pr=g.npcs.find(n=>n.arch==="prof"),b=g.ADMIN;
   if(!pr||!b)throw Error("missing appointment fixtures");
   const action=s=>[...document.querySelectorAll("#cacts button")].find(x=>x.textContent.includes(s));
   const req={id:pr.id,b:b.i};state.ohReq=req;
   const rep=g.P.rep;
   life.ohStu(b);const old=action("진로 상담");g.closeCard();old.click();
   const retained=state.ohReq===req&&g.P.rep===rep;
   life.ohStu(b);const live=action("진로 상담"),alt=action("성적, 공부법");live.click();live.click();alt.click();
   const once=state.ohReq===null&&g.P.rep===rep+1;
   const back=action("나가기");life.boardCard();back.click();
   return {retained,once,boardIntact:!!document.querySelector("#lifeBoardMarker")};
  });
  assert.deepEqual(appointment,{retained:true,once:true,boardIntact:true});
  console.log("PASS: appointment remains when dismissed; rewards once; stale result cannot replace board");

  const recipe=await p.evaluate(()=>{
   const life=RPGLife,g=__g,b=g.FOODS[0],oldPay=g.P.pay;
   const action=s=>[...document.querySelectorAll("#cacts button")].find(x=>x.textContent.includes(s));
   const pick=s=>[...document.querySelectorAll("#ingGrid button")].find(x=>x.textContent===s).click();
   g.P.pay=10000;life.devCard(b);pick("계란");pick("쌀");const closed=action("조리해 보기");g.closeCard();closed.click();const closedBlocked=g.P.pay===10000;
   life.devCard(b);pick("계란");pick("쌀");const go=action("조리해 보기");go.click();go.click();const once=g.P.pay===7000;
   life.devCard(b);const recipe=[...document.querySelectorAll("#lifeRecipeBook button")].find(x=>x.textContent.includes("관악 오므라이스"));recipe.click();
   const selected=!action("조리해 보기").disabled&&document.querySelectorAll("#ingGrid button").length===10;
   g.P.pay=oldPay;return {closedBlocked,once,selected};
  });
  assert.deepEqual(recipe,{closedBlocked:true,once:true,selected:true});
  console.log("PASS: recipe notebook selects known ingredients and guards detached submits");
  const social=await p.evaluate(()=>{
   const life=RPGLife,g=__g,R=RPG._.R,P=g.P,b=g.FOODS.find(x=>x.k==="food"),n=g.npcs.find(x=>x.arch==="fresh");
   if(!b||!n)throw Error("missing social fixtures");
   const old={t:g.t,role:R.role,classes:P.classes,meal:P.ateMeal["점심"],pay:P.pay,inside:P.inside};
   const action=s=>[...document.querySelectorAll("#cacts button")].find(x=>x.textContent===s);
   try{
    R.role="student";g.t=Math.floor(g.t/1440)*1440+12*60;delete P.ateMeal["점심"];
    // Balance intercepts wallet increases. Only bypass the fixture assignment, not gameplay.
    Balance.pass(()=>{P.pay=100000;});if(P.pay!==100000)throw Error("wallet fixture not installed");
    life.lineUp(b,"점심");const stale=action("식판 받기");if(!stale)throw Error("missing tray action");g.closeCard();stale.click();
    const closedBlocked=document.getElementById("card").hidden&&!P.ateMeal["점심"]&&P.pay===100000;
    life.lineUp(b,"점심");const live=action("식판 받기");live.click();const after=P.pay;live.click();
    const mealOnce=!!P.ateMeal["점심"]&&[94000,95000].includes(after)&&P.pay===after;
    R.role="prof";const cls={b,st:"done",name:"test lecture",c:n.tt?.[0]};P.classes=[cls];
    life.rollCall(b,cls);const before=R.s.evalBonus,back=action("강의하러 가기");
    life.rollCall(b,cls);const rollOnce=cls._roll&&R.s.evalBonus===before;
    life.boardCard();back.click();
    return {closedBlocked,mealOnce,rollOnce,boardIntact:!!document.getElementById("lifeBoardMarker")};
   }finally{g.t=old.t;R.role=old.role;P.classes=old.classes;Balance.pass(()=>{P.pay=old.pay;});P.inside=old.inside;if(old.meal===undefined)delete P.ateMeal["점심"];else P.ateMeal["점심"]=old.meal;}
  });
  assert.deepEqual(social,{closedBlocked:true,mealOnce:true,rollOnce:true,boardIntact:true});
  console.log("PASS: cafeteria meal executes once and lecture attendance rejects repeated and stale actions");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

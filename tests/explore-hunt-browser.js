// Focused full-world DOM smoke; offline, no production server. Uses actual game card and Explore APIs.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const p=await b.newPage({viewport:{width:1100,height:800}});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
  const focused=html.replace(/(<script src="idle-mods\.js" data-idle=")[^"]+(")/,'$1job-depth.js monster-arena.js gwanak-brew.js$2');
  assert.notEqual(focused,html);
  await p.route("http://game.local/index.html?*",r=>r.fulfill({contentType:"text/html",body:focused}));
  await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0&lang=ko",{waitUntil:"commit",timeout:120000});
  try{await p.waitForFunction(()=>window.Explore&&window.__g&&window.__rpg?.started,null,{timeout:240000});}
  catch(e){console.error("boot diagnostic",await p.evaluate(()=>({world:!!window.__g,explore:!!window.Explore,started:window.__rpg?.started})),errors.slice(0,12));throw e;}
  const result=await p.evaluate(()=>{
   const X=Explore,g=__g,card=document.getElementById("card"),title=()=>document.getElementById("cwho").textContent;
   const button=s=>[...document.querySelectorAll("#cacts button")].find(b=>b.textContent.includes(s));
   const go=()=>{const h=X.S.hunt,b=g.B[h.steps[h.i]],d=g.NODES[b.door]||b.c;g.P.x=d[0]+3;g.P.z=d[1]+3;X.huntTick();};
   GameMenu?.hideTitle?.();GameMenu?.close?.();g.closeCard();RPG._.R.queue.length=0;
   X.book();const old=button("오늘의 보물 쪽지 받기");if(!old)throw Error("missing issue button");
   g.cardOpen("other","","other");old.click();const staleBook=!X.S.hunt&&title()==="other";
   X.book();button("오늘의 보물 쪽지 받기").click();
   const h=X.S.hunt;if(!h)throw Error("hunt not issued");
   const sameDay=X.newHunt()===null&&X.S.hunt===h;
   const staleHint=button("힌트"),staleDiscard=button("버린다");
   go();staleHint.click();staleDiscard.click();
   const nextStep=h.i===1&&X.S.hunt===h&&!h.hint&&title().includes("2/3");
   button("힌트").click();const hinted=h.hint===true&&JSON.parse(localStorage.getItem("gwanak-explore-v1")).hunt.hint===true;
   go();go();const completed=X.S.hunt===null&&X.S.hunts===1&&title().includes("보물 발견");
   const confirm=button("확인");g.cardOpen("other","","other");confirm.click();
   const staleResult=!card.hidden&&title()==="other";
   const noReissue=X.newHunt()===null;
   X.clover();const cloverWin=()=>[...document.querySelectorAll("#clG button")].find(b=>b.textContent==="🍀");
   const oldWin=cloverWin(),oldDay=X.S.cloverDay,oldCount=X.S.clover;
   if(!oldWin)throw Error("missing clover");
   g.cardOpen("other","","other");oldWin.click();
   const staleClover=title()==="other"&&X.S.cloverDay===oldDay&&X.S.clover===oldCount;
   X.clover();const win=cloverWin();X.clover();const noReroll=cloverWin()===win;
   win.click();const cloverPaid=X.S.clover===oldCount+1&&JSON.parse(localStorage.getItem("gwanak-explore-v1")).clover===oldCount+1;
   const closeClover=button("일어난다");g.cardOpen("other","","other");closeClover.click();X.clover();
   const noSecondClover=!card.hidden&&title()==="other"&&X.S.clover===oldCount+1;
   X.tower();const end=button("그만 쌓기");g.cardOpen("other","","other");end.click();
   const staleTower=title()==="other"&&!card.hidden;
   X.tower();button("그만 쌓기").click();const retry=button("한 번 더");g.cardOpen("other","","other");retry.click();
   const staleRetry=title()==="other"&&!card.hidden;
   return {staleBook,sameDay,nextStep,hinted,completed,staleResult,noReissue,staleClover,noReroll,cloverPaid,noSecondClover,staleTower,staleRetry};
  });
  assert.deepEqual(result,{staleBook:true,sameDay:true,nextStep:true,hinted:true,completed:true,staleResult:true,noReissue:true,staleClover:true,noReroll:true,cloverPaid:true,noSecondClover:true,staleTower:true,staleRetry:true});
  console.log("PASS: real game DOM hunt book, daily issuance, clue progression, hint persistence, reward, detached buttons and minigame session ownership");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

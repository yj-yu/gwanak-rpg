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
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

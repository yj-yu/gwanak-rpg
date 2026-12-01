// Actual game DOM smoke test. Run: node tests/run.js tests/arena-practice-browser.js
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  // Targeted full-world DOM smoke: leave gameplay scripts intact, shorten only the unrelated idle-module queue.
  // The default full idle queue is not covered by this test.
  const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
  const focused=html.replace(/(<script src="idle-mods\.js" data-idle=")[^"]+(")/,'$1job-depth.js monster-arena.js gwanak-brew.js$2');
  assert.notEqual(focused,html);
  await page.route("http://game.local/index.html?*",r=>r.fulfill({contentType:"text/html",body:focused}));
  await page.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0&lang=ko",{waitUntil:"commit",timeout:120000});
  try{
    await page.waitForFunction(()=>window.MonsterArena?.ready&&window.JobDepth?.ready&&window.__g&&window.__rpg?.started,null,{timeout:240000});
  }catch(e){console.error("boot diagnostic",await page.evaluate(()=>({loading:document.getElementById("loading")?.hidden,world:!!window.__g,rpg:!!window.__rpg,started:window.__rpg?.started,arena:window.MonsterArena?.ready,job:window.JobDepth?.ready,idle:window.IdleMods?.done})),errors.slice(0,12));throw e;}
  const result=await page.evaluate(()=>{
    if(window.RPG?._?.R&&!RPG._.R.started)RPG._.startRole("student");
    window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
    const title=()=>document.getElementById("cwho").textContent;
    const state=()=>JSON.stringify(MonsterArena.S());
    const before=state(),points=JobDepth.S().pts,stored=localStorage.getItem("gwanak-monsterarena-v1");
    MonsterArena.openHub(null);
    const coach=document.querySelector('#cbody [data-boss="practice_coach"]');
    if(!coach)throw Error("missing practice coach");
    coach.click();
    const started=/훈련 조교/.test(title()),noTea=!document.querySelector('#cbody [data-mv="tea"]');
    const initial=title();coach.click();const staleHubIgnored=title()===initial;
    const old=document.querySelector('#cbody [data-mv="CHA"]');
    old.click();
    const turn=title();old.click();
    const oldIgnored=title()===turn;
    for(let i=0;i<12;i++){const btn=document.querySelector('#cbody [data-mv="CHA"]');if(!btn)break;btn.click();}
    const win=/연습 대련 성공/.test(title()),isolated=before===state()&&points===JobDepth.S().pts&&stored===localStorage.getItem("gwanak-monsterarena-v1");
    MonsterArena.openHub(null);
    return {started,noTea,staleHubIgnored,oldIgnored,win,isolated,trialCount:MonsterArena.BOSSES.length};
  });
  assert.deepEqual(result,{started:true,noTea:true,staleHubIgnored:true,oldIgnored:true,win:true,isolated:true,trialCount:6});
  const before=await page.evaluate(()=>{MonsterArena.startBattle("practice_coach");__g.closeCard();return document.getElementById("card").hidden;});
  assert.equal(before,true);
  await page.keyboard.press("3");
  assert.equal(await page.evaluate(()=>document.getElementById("card").hidden),true);
  // Real browser localStorage round trip for the public mastery API, not a live server save.
  const pts=await page.evaluate(()=>{const p=JobDepth.S().pts;JobDepth.addMasteryPoints(1);return p+1;});
  await page.reload({waitUntil:"commit"});
  await page.waitForFunction(()=>window.JobDepth?.ready,null,{timeout:240000});
  assert.equal(await page.evaluate(()=>JobDepth.S().pts),pts);
  console.log("PASS: practice NPC, detached hub/battle button, isolated rewards, closed-card key, mastery reload");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

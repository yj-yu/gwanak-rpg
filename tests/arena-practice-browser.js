// Actual game DOM smoke test. Run: node tests/run.js tests/arena-practice-browser.js
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const page=await browser.newPage({viewport:{width:960,height:720}});
  await page.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0&lang=ko",{waitUntil:"commit",timeout:120000});
  await page.waitForFunction(()=>window.MonsterArena?.ready&&window.JobDepth&&window.__g&&document.getElementById("loading").hidden,null,{timeout:240000});
  const result=await page.evaluate(()=>{
    if(window.RPG?._?.R&&!RPG._.R.started)RPG._.startRole("student");
    window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
    const title=()=>document.getElementById("ctitle").textContent;
    const state=()=>JSON.stringify(MonsterArena.S());
    const before=state(),points=JobDepth.S().pts,stored=localStorage.getItem("gwanak-monsterarena-v1");
    MonsterArena.openHub(null);
    const coach=document.querySelector('#cbody [data-boss="practice_coach"]');
    if(!coach)throw Error("missing practice coach");
    coach.click();
    const started=/훈련 조교/.test(title()),noTea=!document.querySelector('#cbody [data-mv="tea"]');
    const old=document.querySelector('#cbody [data-mv="CHA"]');
    old.click();
    const turn=title();old.click();
    const oldIgnored=title()===turn;
    for(let i=0;i<12;i++){const btn=document.querySelector('#cbody [data-mv="CHA"]');if(!btn)break;btn.click();}
    const win=/연습 대련 성공/.test(title()),isolated=before===state()&&points===JobDepth.S().pts&&stored===localStorage.getItem("gwanak-monsterarena-v1");
    MonsterArena.openHub(null);
    return {started,noTea,oldIgnored,win,isolated,trialCount:MonsterArena.BOSSES.length};
  });
  assert.deepEqual(result,{started:true,noTea:true,oldIgnored:true,win:true,isolated:true,trialCount:6});
  const before=await page.evaluate(()=>{MonsterArena.startBattle("practice_coach");__g.closeCard();return document.getElementById("card").hidden;});
  assert.equal(before,true);
  await page.keyboard.press("3");
  assert.equal(await page.evaluate(()=>document.getElementById("card").hidden),true);
  console.log("PASS: practice NPC, detached button, isolated rewards, closed-card key");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

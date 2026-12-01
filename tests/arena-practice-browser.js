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
    const resultButtons=[...document.querySelectorAll("#cacts button")];
    if(resultButtons.length!==3||!document.querySelector("#cbody [data-ma-result]"))throw Error("missing result actions");
    resultButtons[0].click();
    const rematchMarker=document.querySelector("#cbody [data-ma-battle]")?.dataset.maBattle;
    resultButtons[0].click();resultButtons[1].click();resultButtons[2].click();
    const staleResultIgnored=!!rematchMarker&&document.querySelector("#cbody [data-ma-battle]")?.dataset.maBattle===rematchMarker&&!document.getElementById("card").hidden;
    for(let i=0;i<12;i++){const btn=document.querySelector('#cbody [data-mv="CHA"]');if(!btn)break;btn.click();}
    const closeButtons=[...document.querySelectorAll("#cacts button")];
    if(closeButtons.length!==3||!document.querySelector("#cbody [data-ma-result]"))throw Error("missing second result");
    closeButtons[2].click();
    const resultClosed=document.getElementById("card").hidden;
    closeButtons[0].click();closeButtons[1].click();
    const closedResultIgnored=resultClosed&&document.getElementById("card").hidden;
    MonsterArena.openHub(null);
    return {started,noTea,staleHubIgnored,oldIgnored,win,isolated,staleResultIgnored,closedResultIgnored,trialCount:MonsterArena.BOSSES.length};
  });
  assert.deepEqual(result,{started:true,noTea:true,staleHubIgnored:true,oldIgnored:true,win:true,isolated:true,staleResultIgnored:true,closedResultIgnored:true,trialCount:6});
  // Check the arena specifically. Other world UI may open between browser tasks;
  // a new arena marker or a visible old battle is still a regression.
  const closed=await page.evaluate(()=>{
    MonsterArena.startBattle("practice_coach");
    const marker=document.querySelector("#cbody [data-ma-battle]").dataset.maBattle;
    const attack=document.querySelector('#cbody [data-mv="CHA"]');
    __g.closeCard();
    if(!document.getElementById("card").hidden)throw Error("arena did not close");
    attack.click();
    window.dispatchEvent(new KeyboardEvent("keydown",{key:"3",code:"Digit3",bubbles:true,cancelable:true}));
    window.dispatchEvent(new KeyboardEvent("keyup",{key:"3",code:"Digit3",bubbles:true}));
    const after=document.querySelector("#cbody [data-ma-battle]")?.dataset.maBattle??null;
    const hidden=document.getElementById("card").hidden;
    return {marker,after,hidden,title:document.getElementById("cwho").textContent};
  });
  assert.ok(closed.after===null||(closed.after===closed.marker&&closed.hidden),JSON.stringify(closed));
  await page.keyboard.press("3");
  const afterKey=await page.evaluate(()=>({marker:document.querySelector("#cbody [data-ma-battle]")?.dataset.maBattle??null,hidden:document.getElementById("card").hidden,title:document.getElementById("cwho").textContent}));
  assert.ok(afterKey.marker===null||(afterKey.marker===closed.marker&&afterKey.hidden),JSON.stringify(afterKey));
  console.log("Closed arena key diagnostic",JSON.stringify({closed,afterKey}));
  // Real browser localStorage round trip for the public mastery API, not a live server save.
  const pts=await page.evaluate(()=>{const p=JobDepth.S().pts;JobDepth.addMasteryPoints(1);return p+1;});
  await page.reload({waitUntil:"commit"});
  await page.waitForFunction(()=>window.JobDepth?.ready,null,{timeout:240000});
  assert.equal(await page.evaluate(()=>JobDepth.S().pts),pts);
  console.log("PASS: practice NPC, detached hub/battle/result buttons, isolated rewards, closed-card key, mastery reload");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

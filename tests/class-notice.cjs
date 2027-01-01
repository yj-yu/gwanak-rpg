// node tests/run.js tests/class-notice.cjs
// Freeze the game clock while running the HUD timer. The original course button also works without UI polish.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
async function check(browser,lang){
  const p=await browser.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off&lang="+lang;
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html>
    <meta charset="utf-8"><script src="i18n.js"></script>
    <div id="hud"><div class="btns"></div><div><span id="where"></span></div></div>`}));
  await p.clock.install({time:new Date(2026,0,1)});
  await p.clock.pauseAt(new Date(2026,0,1,0,0,10));
  await p.goto(url);
  await p.evaluate(()=>{window.__g={D:{},t:480,P:{x:0,z:0,classes:[]}};});
  await p.addScriptTag({url:"http://game.local/ui.js"});
  await p.clock.runFor(2500);
  await p.evaluate(()=>{
    window.nx=document.getElementById("ui-next");window.writes=0;
    new MutationObserver(ms=>writes+=ms.length).observe(nx,{childList:true,attributes:true,subtree:true,characterData:true});
  });
  await p.clock.runFor(7000);
  const empty=await p.evaluate(()=>writes);
  await p.evaluate(()=>__g.P.classes.push({st:"todo",h:9,name:"Lab",b:{label:"16-101",c:[200,0]}}));
  await p.clock.runFor(1400);
  const initial=await p.evaluate(()=>{writes=0;return [nx.hidden,nx.textContent];});
  assert(!initial[0]&&initial[1].includes("Lab")&&initial[1].includes("200m"),initial);
  await p.clock.runFor(7000);
  const same=await p.evaluate(()=>writes);
  await p.evaluate(()=>{__g.P.x=100;__g.t=532;});
  await p.clock.runFor(1400);
  assert(await p.evaluate(()=>nx.classList.contains("late")&&nx.textContent.includes("100m")));
  await p.evaluate(()=>{__g.P.classes[0].st="done";});
  await p.clock.runFor(800);
  assert(await p.evaluate(()=>nx.hidden));
  await p.evaluate(()=>{__g.P.classes[0].st="todo";});
  await p.clock.runFor(800);
  assert(await p.evaluate(()=>!nx.hidden&&nx.textContent.includes("Lab")));
  console.log(lang,{empty,same});
  assert.deepEqual(errors,[]);
  assert.deepEqual([empty,same],[0,0]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{for(const lang of ["ko","en"])await check(b,lang);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

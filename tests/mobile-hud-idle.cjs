// node tests/run.js tests/mobile-hud-idle.cjs
// Use the game's phone timers. Measure DOM work, independent of the GPU and wall time.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const read=f=>fs.readFileSync(f,"utf8"),url=process.argv[2]+"?server=off";
const css=Array.from(read("index.html").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),m=>m[1]).join("\n");
async function check(b,width,height){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>${css}</style><body class="touch">
    <div id="hud"><div class="btns"></div></div><div id="joy"></div>
    <button id="runBtn"></button><div id="hint"><kbd>E</kbd> 학생에게 말 걸기</div>
    <div id="card" hidden></div><div class="panel" id="qn-auto" hidden></div>
    <div class="panel" id="core-pill" style="position:fixed">Campus</div>
    <div class="ui-ov" id="dialog" hidden></div>`}));
  await p.clock.install({time:new Date(2026,0,1)});
  await p.clock.pauseAt(new Date(2026,0,1,0,0,30));
  await p.goto(url);
  await p.addStyleTag({content:read("ui.css")});
  await p.evaluate(()=>{window.__g={P:{st:100,pay:5000},speed:1};});
  for(const name of ["ui-polish.js","ui-phone.js","ui-refine.js"])await p.addScriptTag({content:read(name)});
  await p.clock.runFor(24000);
  await p.evaluate(()=>{
    const $=id=>document.getElementById(id);
    window.reset=()=>window.count={hint:0,stack:0,rects:0};
    reset();
    for(const id of ["hint","core-pill","qn-auto"]){
      new MutationObserver(ms=>count[id==="hint"?"hint":"stack"]+=ms.length)
        .observe($(id),{attributes:true});
    }
    for(const fn of ["getClientRects","getBoundingClientRect"]){
      const orig=Element.prototype[fn];
      Element.prototype[fn]=function(...args){
        if(["joy","hx-main","hx-bar","ph-chatbtn","hx-auto","hx-wheelb","ph-ride"].includes(this.id))count.rects++;
        return orig.apply(this,args);
      };
    }
  });
  const measure=async()=>{
    await p.evaluate(()=>{reset();});
    await p.clock.runFor(9000);
    return p.evaluate(()=>({...count,sheet:document.body.classList.contains("ph-sheet-full")}));
  };
  const walking=await measure();
  await p.evaluate(()=>{document.querySelector("#dialog").hidden=false;});
  await p.clock.runFor(1000);
  const covered=await measure();
  console.log(width,{walking,covered});
  assert(!walking.sheet&&covered.sheet&&walking.rects>0);
  await p.evaluate(()=>{
    document.querySelector("#dialog").hidden=true;
    document.querySelector("#hint").hidden=true;
    document.querySelector("#core-pill").hidden=true;
    document.querySelector("#qn-auto").hidden=false;
  });
  await p.clock.runFor(1200);
  assert(await p.evaluate(()=>!document.body.classList.contains("ph-sheet")&&
    !document.querySelector("#hx-main").classList.contains("act")&&
    document.querySelector("#hx-auto").classList.contains("on")&&
    document.querySelector("#qn-auto").style.bottom!==""));
  assert.deepEqual(errors,[]);
  assert.equal(walking.hint+walking.stack,0,"unchanged HUD should not write attributes");
  assert.ok(walking.rects<=160,"read each control once per layout pass");
  assert.equal(covered.rects,0,"a full sheet already hides the controls");
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{for(const [w,h] of [[360,740],[844,390]])await check(b,w,h);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// node tests/run.js tests/ride-icons.cjs
// The render pass can place an SVG before the first movement timer, or vice versa.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const url=process.argv[2]+"?server=off";
async function run(browser,refine){
  const p=await browser.newPage({viewport:{width:1000,height:700}}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><body><div id="hud"><div class="btns"></div></div><div id="qn-auto" hidden></div>'}));
  await p.clock.install({time:new Date(2026,0,1)});
  await p.clock.pauseAt(new Date(2026,0,1,0,0,20));
  await p.goto(url);
  const load=f=>p.addScriptTag({content:fs.readFileSync(f,"utf8")});
  await p.evaluate(()=>{
    window.__g={P:{st:100}};
    window.Move={VEH:{cycle:{icon:"🚲",name:"Bike",share:true}},S:{vehicle:"cycle"},state:()=>({ride:window.riding})};
    window.Suggest={open(){}};
  });
  await load("ui-polish.js");
  if(refine==="early")await load("ui-refine.js");
  await p.clock.runFor(24000);
  if(refine==="late")await load("ui-refine.js");
  const sample=()=>p.evaluate(()=>["hx-scoot","hx-auto","hx-sug .hx-r"].map(id=>{
    const b=document.querySelector("#"+id),s=b.querySelector("svg");
    if(!s)return b.firstChild.textContent;
    return s.querySelector("path,circle,rect")&&s.getBBox().width>0?s.innerHTML:"";
  }));
  const parked=await sample();
  await p.evaluate(()=>{window.riding=true;document.getElementById("qn-auto").hidden=false;});
  await p.clock.runFor(710);
  const riding=await sample();
  await p.evaluate(()=>{window.riding=false;document.getElementById("qn-auto").hidden=true;});
  await p.clock.runFor(710);
  const back=await sample();
  console.log(refine,[parked,riding,back].map(a=>a.map(v=>v.length)));
  assert.deepEqual(errors,[]);
  assert.ok([...parked,...riding,...back].every(Boolean),"the ride and auto-walk icons must stay visible between refreshes");
  assert.notEqual(parked[0],riding[0]);
  assert.notEqual(parked[1],riding[1]);
  assert.deepEqual(parked,back);
  if(!refine)assert.deepEqual(riding.slice(0,2),["🚲","■"]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{for(const when of ["early","late",false])await run(b,when);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

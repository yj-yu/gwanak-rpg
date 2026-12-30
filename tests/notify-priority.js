// node tests/run.js tests/notify-priority.js
// Check visible results after ui-refine's one-row mobile rule is applied.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const read=name=>fs.readFileSync(name,"utf8");
function part(file,a,b){
  const s=read(file),i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const entry=part("index.html","function toast(t){","\n");
const sound=part("audio.js","function watchDom(){","if(document.readyState===");
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:width===844?390:720},isMobile:width<960,hasTouch:width<960});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};
    const G=window.__g={P:{pay:1000},toast};
    ${entry}
    ${sound}
    watchDom();window.state={sounds,toast};
  })();`});
  await p.evaluate(()=>state.toast("업적 배지 수집"));await p.clock.runFor(100);
  assert.deepEqual(await p.evaluate(()=>state.sounds.splice(0)),["badge"]);
  for(const name of ["ui-notify.js","ui-phone.js","ui-refine.js"])await p.addScriptTag({content:read(name)});
  await p.clock.runFor(1200);
  const snap=()=>p.evaluate(()=>({
    visible:[...document.querySelectorAll("#nt-stack .nt-t")].filter(b=>b.getClientRects().length).map(b=>b.querySelector("b").textContent),
    ellipsis:[...document.querySelectorAll("#nt-stack .nt-t b")].some(b=>b.getClientRects().length&&(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)),
    sounds:state.sounds.slice(),log:Notify.list().map(n=>n.title)
  }));
  await p.evaluate(()=>{
    state.toast("Save failed: browser storage is blocked");
    if(innerWidth>=960)Notify.push({type:"event",priority:2,title:"Closing soon"});
  });
  await p.clock.runFor(400);const first=await snap();
  await p.evaluate(()=>Notify.push({type:"quest",title:"New task"}));await p.clock.runFor(380);
  const ordinary=await snap();
  await p.evaluate(()=>state.toast("Walk further"));await p.clock.runFor(380);
  const legacy=await snap();
  await p.clock.runFor(6800);const stale=await snap();
  await p.evaluate(()=>Notify.push({type:"social",title:"A friend waved"}));
  await p.clock.runFor(410);const later=await snap();
  await p.clock.runFor(6800);
  await p.evaluate(()=>{
    Notify.dnd(false);state.sounds.length=0;
    for(const s of ["저장 실패","A","B","C","D","E"])state.toast(s);
  });
  await p.clock.runFor(380);const burst=await snap();
  await p.clock.runFor(7200);
  await p.evaluate(()=>{
    state.sounds.length=0;
    state.toast("고양이");state.toast("고양이");
  });
  await p.clock.runFor(220);await p.evaluate(()=>state.toast("고양이"));
  await p.clock.runFor(200);const cat=await snap();
  await p.clock.runFor(7000);
  await p.evaluate(()=>{Notify.dnd(true);state.toast("한 번 더 누르면 지워요");});
  await p.clock.runFor(500);const confirm=await snap();
  await p.evaluate(()=>state.toast("🅿️ Not a parking zone. Press again to leave it here and pay the 300 won towing fee."));
  await p.clock.runFor(450);const fee=await snap();
  console.log(JSON.stringify({width,first,ordinary,legacy,stale,later,burst,cat,confirm,fee,errors}));
  assert(!first.ellipsis);
  assert(confirm.visible.includes("한 번 더 누르면 지워요"));
  assert(fee.visible.some(t=>t.includes("300 won")));assert(!fee.ellipsis);
  assert.deepEqual(errors,[]);assert(first.visible.some(s=>s.includes("Save failed")));
  assert.equal(first.visible.length,width<960?1:2);
  for(const step of [ordinary,legacy]){
    assert.deepEqual(step.visible,first.visible);assert.deepEqual(step.sounds,first.sounds);
  }
  assert(legacy.log.includes("New task")&&legacy.log.includes("Walk further"));
  assert.deepEqual(stale.visible,[]);assert.deepEqual(later.visible,["A friend waved"]);
  assert(burst.visible.includes("저장 실패"));
  assert.deepEqual(burst.visible,["저장 실패"]);assert.equal(burst.sounds.length,1);
  for(const note of ["저장 실패","A","B","C","D","E"])assert(burst.log.includes(note));
  assert.deepEqual(cat.sounds,["meow"]);
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [320,360,844,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

// node tests/run.js tests/notification-pace.js
// Exercise the real XP line, post-cap correction, audio observer and HUD.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const read=name=>fs.readFileSync(name,"utf8");
function part(file,a,b){
  const s=read(file),i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const entry=part("index.html","function toast(t){","\n");
const xp=part("rpg.js","function floatXP(","function st(");
const cap=part("balance.js","function fixFloat(","function today(");
const sound=part("audio.js","function watchDom(){","if(document.readyState===");
const core=part("core-loop.js","/* ───────── 손맛","function bump(");
const ui=read("ui-notify.js");
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:720},isMobile:width<700,hasTouch:width<700});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addStyleTag({content:part("index.html","#toasts{","@media (prefers-reduced-motion:reduce){.toast")});
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};
    const G=window.__g={P:{pay:1000},toast};
    const r=window.__rpg={started:true,role:"student",lv:1,xp:0};
    const R=()=>r,started=()=>true,TEST=false,bump=()=>{},calm=()=>false;
    const E=String,T=(f,d)=>{try{return f()}catch{return d}};
    window.__rpgs={titles:[]};
    let lastCut=null;
    ${entry}
    ${xp}
    ${cap}
    ${sound}
    ${core}
    fixFloat();watchDom();watch();
    window.scenario={sounds,toast,earn(){
      lastCut={t:performance.now(),req:30,got:18};
      r.xp+=18;floatXP("+30 XP library");watch();
    }};
  })();`});
  await p.addScriptTag({content:ui});await p.clock.runFor(5000);
  const snap=()=>p.evaluate(()=>{
    const text=s=>Array.from(document.querySelectorAll(s),e=>e.textContent);
    return {float:text(".cl-float"),top:text(".nt-t b"),multi:text(".nt-t .n:not([hidden])"),
      urgent:text("#nt-banner:not([hidden]) b"),sounds:scenario.sounds.slice(),unread:Notify.unread,
      saved:Notify.list().map(n=>[n.title,n.n,n.read])};
  });
  const legacy=await p.evaluate(()=>{
    scenario.earn();
    const line=document.querySelector("#toasts .t-xp");
    return [line.getClientRects().length,line.getAnimations().length];
  });
  await p.clock.runFor(210);
  const reward=await snap();
  await p.evaluate(()=>scenario.toast("진행을 읽지 못해 저장하지 않았어요"));
  await p.clock.runFor(25);
  const failed=await snap();
  await p.evaluate(()=>{
    for(const k of ["alpha","beta","gamma"])Notify.push({type:"reward",key:"fb:"+k,title:k});
    Notify.dnd(true);
  });
  await p.clock.runFor(2150);const pending=await snap();
  await p.clock.runFor(8500);
  await p.evaluate(()=>{
    Notify.dnd(false);
    for(let i=0;i<3;i++)Notify.push({type:"reward",title:"+5 XP test"});
    Notify.push({type:"quest",priority:2,title:"Meeting"});
    Notify.push({type:"event",priority:3,title:"Boss"});
  });
  await p.clock.runFor(10);const actions=await snap();
  await p.clock.runFor(7800);const end=await snap();
  console.log(JSON.stringify({width,legacy,reward,failed:failed.top,pending:pending.top,saved:pending.saved,group:actions.multi,
    actions:actions.top,urgent:actions.urgent,end:end.top,errors}));
  await p.evaluate(()=>{Notify.dnd(true);scenario.toast("Save failed: browser storage is blocked");});
  await p.clock.runFor(50);
  assert.deepEqual((await snap()).top,["Save failed: browser storage is blocked"]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(legacy,[0,0],"the old XP copy should have no layout box or animation");
  assert.deepEqual(reward.float,["+18 XP"]);assert.deepEqual(reward.top,[]);
  assert.deepEqual(reward.sounds,[]);assert.equal(reward.unread,0);
  assert.match(reward.saved[0][0],/^\+18 XP library/);assert.equal(reward.saved[0][2],true);
  assert.deepEqual(failed.top,["진행을 읽지 못해 저장하지 않았어요"]);
  assert.deepEqual(pending.top,failed.top);assert.equal(pending.saved.length,5);
  assert.deepEqual(actions.multi,["×3"]);assert(actions.top.includes("Meeting"));
  assert.deepEqual(actions.urgent,["Boss"]);assert.deepEqual(end.top,[]);
  assert.equal(end.urgent.length,0);await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [360,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

// node tests/run.js tests/journey-pace.js
// The game can award several journey rewards during a single tick.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const read=name=>fs.readFileSync(name,"utf8");
function part(file,a,b){
  const s=read(file),i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const entry=part("index.html","function toast(t){","\n");
const core=part("core-loop.js","/* ───────── 손맛","function bump(");
const ui=read("ui-notify.js");
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:720},isMobile:width<700,hasTouch:width<700});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};
    const G=window.__g={P:{pay:1000},toast};
    const r=window.__rpg={started:true,role:"student",lv:1,xp:0};
    const R=()=>r,started=()=>true,TEST=false,bump=()=>{},calm=()=>false;
    const E=String,T=(f,d)=>{try{return f()}catch{return d}};
    window.__rpgs={titles:[]};
    const L=k=>k;
    ${entry}
    ${core}
    watch();
    window.batch={watch,earn(x,m){r.xp+=x;G.P.pay+=m;watch();},banner,float};
  })();`});
  await p.addScriptTag({content:ui});await p.clock.runFor(5000);
  const snap=()=>p.evaluate(()=>{
    const text=s=>Array.from(document.querySelectorAll(s),e=>e.textContent);
    return {lines:text(".cl-float"),top:text(".nt-t b,.cl-banner b"),urgent:text("#nt-banner:not([hidden]) b"),
      log:Notify.list().map(n=>[n.title,n.text,n.action])};
  });
  await p.evaluate(()=>{
    batch.earn(18,1200);
    for(const k of ["Attendance","Album","Journey","Daily"])batch.banner("⭐",k,k+" details");
  });
  await p.clock.runFor(180);const start=await snap();
  await p.clock.runFor(640);await p.evaluate(()=>batch.earn(7,0));
  await p.clock.runFor(165);const second=await snap();
  await p.clock.runFor(3300);const later=await snap();
  await p.clock.runFor(9000);
  await p.evaluate(()=>{
    Notify.dnd(true);
    batch.banner("⭐","Quiet","still recorded");
    batch.earn(12,2000);
    Notify.push({title:"Urgent",priority:3,type:"event"});
  });
  await p.clock.runFor(230);const quiet=await snap();
  await p.evaluate(()=>Notify.dnd(false));await p.clock.runFor(8200);
  await p.evaluate(()=>{batch.banner("⭐","Fresh");batch.banner("⭐","More");});
  await p.clock.runFor(180);const end=await snap();
  await p.evaluate(()=>{Notify.push({type:"system",priority:2,title:"Save failed"});});
  await p.clock.runFor(30);const important=await snap();
  await p.evaluate(()=>{
    batch.float("Goal complete","#7ed957",2);
    batch.earn(16,500);batch.float("Point","#f0b33a",0);
  });
  await p.clock.runFor(180);const goal=await snap();
  await p.evaluate(()=>{
    batch.float("Stale");Notify.dnd(true);
  });
  await p.clock.runFor(1700);const stale=await snap();
  console.log(JSON.stringify({width,start,second,later,quiet,end,important,goal:goal.lines,stale:stale.lines,errors}));
  assert.deepEqual(goal.lines,["Goal complete"]);assert.deepEqual(stale.lines,[]);
  assert.deepEqual(errors,[]);
  assert.equal(start.lines.length,1);assert.match(start.lines[0],/18 XP.*1,?200원/);
  assert.deepEqual(second.lines,["+7 XP"]);
  assert.deepEqual(start.top,["Attendance"]);assert.deepEqual(later.top,[]);
  assert.deepEqual(start.log,["Daily","Journey","Album","Attendance"].map(k=>[k,k+" details","journey"]));
  assert.deepEqual(quiet.lines,[]);assert.deepEqual(quiet.top,[]);assert.deepEqual(quiet.urgent,["Urgent"]);
  assert.equal(quiet.log.filter(([title])=>title==="Quiet").length,1);
  assert.deepEqual(end.top,["Fresh"]);assert(important.top.includes("Save failed"));
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [320,360,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

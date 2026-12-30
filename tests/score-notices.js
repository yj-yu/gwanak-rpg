// node tests/run.js tests/score-notices.js
// First poll, personal bests and reload with old progress. No network or game account.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
async function check(b,width,existing){
  const p=await b.newPage({viewport:{width,height:720},hasTouch:width<760,isMobile:width<760});
  const url=process.argv[2]+"?server=off",errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.evaluate(existing=>{
    window.writes=0;window.sounds=[];window.__audio={play:s=>sounds.push(s)};
    window.__rpg={started:true,lv:1,role:"student"};window.__g={P:{dexB:new Set()},NAMED:["A"],dayIdx:()=>0,toast(){}};
    window.RPG={_:{}},window.RPGX={_deep:{},_peak:{}};window.RPGSave={register(k,h){if(k==="endgame")window.slot=h;}};
    window.HUD={register(){}};
    window.Peak={Z:{rn:{rank:0},wkTotal:0,exp:{best:{}},raid:{best:{}},deep:{best:{},turns:{}}},addRn(){},addBon(){}};
    if(existing)localStorage.setItem("gwanak-scores-v1",JSON.stringify({best:{hq:0,abyss:7,"exp.test":115}}));
    const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="gwanak-scores-v1")writes++;return set.call(this,k,v);};
  },existing);
  for(const name of ["ui-notify","fun-hub","play-kit","scores","rpg-endgame"])await p.addScriptTag({content:fs.readFileSync(name+".js","utf8")});
  const snap=()=>p.evaluate(()=>({
    top:[...document.querySelectorAll(".nt-t b")].map(n=>n.textContent),
    log:Notify.list().map(n=>n.title),sounds:sounds.slice(),best:Scores._.S.best,unread:Notify.unread,writes,badge:Scores.badge()
  }));
  await p.clock.runFor(1200);
  await p.evaluate(()=>{Endgame.report();Endgame.report();});
  const zero=await snap();
  await p.clock.runFor(21000);
  await p.evaluate(()=>{Endgame.Z.hq.n=1;Endgame.report();Endgame.report();});
  const first=await snap();
  await p.clock.runFor(21000);
  await p.evaluate(()=>{slot.apply(slot.collect());Endgame.report();});
  const reload=await snap();
  await p.evaluate(()=>{Notify.dnd(true);Endgame.Z.hq.n=2;Endgame.report();});
  const quiet=await snap();
  await p.clock.runFor(21000);
  await p.evaluate(()=>{Notify.dnd(false);Endgame.Z.hq.n=3;Endgame.report();});
  const next=await snap();
  await p.clock.runFor(21000);
  await p.evaluate(()=>{
    Peak.Z.exp.best.test=90;Endgame.Z.ab.best=4;Peak.Z.wkTotal=2;Endgame.Z.wb.kills=1;
    Peak.Z.rn.rank=1;__g.P.dexB.add("A");Endgame.report();
    Peak.Z.exp.best.test=100;Endgame.report();
  });
  const batch=await snap();
  console.log(JSON.stringify({width,existing,zero,first,reload,quiet,next,batch,errors}));
  assert.deepEqual(errors,[]);assert.deepEqual(zero.log,[]);assert.deepEqual(zero.sounds,[]);
  assert.equal(zero.writes,0);assert.equal(zero.unread,0);assert.equal(zero.badge,null);
  assert.deepEqual(zero.best,existing?{hq:0,abyss:7,"exp.test":115}:{});
  assert.equal(first.best.hq,1);assert.equal(first.top.length,1);assert.match(first.top[0],/의뢰.*1건/);
  assert.equal(first.sounds.length,1);assert.deepEqual(reload.sounds,first.sounds);assert.deepEqual(reload.log,first.log);
  assert.equal(quiet.best.hq,2);assert.equal(quiet.log.length,2);assert.deepEqual(quiet.top,[]);assert.deepEqual(quiet.sounds,first.sounds);
  assert.equal(next.best.hq,3);assert.equal(next.top.length,1);assert.equal(next.sounds.length,2);
  assert.equal(batch.best["exp.test"],90);assert.equal(batch.best.abyss,existing?7:4);
  assert.equal(batch.best.fame,1);assert.equal(batch.best.wboss,1);assert.equal(batch.best.wkch,2);assert(batch.best.codex>0);
  assert.equal(batch.log.length,existing?8:9);assert.equal(batch.top.length,1);assert.equal(batch.sounds.length,3);
  assert.equal(first.writes,1);assert.equal(reload.writes,first.writes);
  assert.equal(quiet.writes,2);assert.equal(next.writes,3);
  assert.equal(batch.writes,existing?8:9);
  const meta=await p.evaluate(()=>{
    const opts={better:"low",unit:"sec",quiet:true};
    Scores.report("localdash",5,opts);
    const before=writes;
    Scores.report("localdash",6,opts);
    const same=writes;
    Scores.report("localdash",7,{...opts,name:"Local dash"});
    const stored=JSON.parse(localStorage.getItem("gwanak-scores-v1"));
    const zeroValid=Scores.report("localdash",0,opts);
    return [same-before,writes-same,stored.meta.localdash.n,stored.best["mg.localdash"],zeroValid];
  });
  assert.deepEqual(meta,[0,2,"Local dash",5,true]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{for(const w of [320,1080])for(const old of [false,true])await check(b,w,old);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

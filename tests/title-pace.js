// node tests/run.js tests/title-pace.js
// Combine the title ledger, the story award, the core watcher and the HUD.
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
const story=part("rpg-story.js","function giveTitle(t){","\n");
const titles=read("titles.js");
async function check(browser,width,en,setting){
  const p=await browser.newPage({viewport:{width,height:720},isMobile:width<700,hasTouch:width<700});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install({time:new Date('2026-08-12T00:00:00Z')});await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};
    window.I18N={lang:${en?'"en"':'"ko"'},L:(ko,en)=>${en?"en":"ko"},t:s=>s};
    const G=window.__g={P:{pay:1000},toast};
    const r=window.__rpg={started:true,role:"student",lv:1,xp:0};
    const R=()=>r,started=()=>true,TEST=false,bump=()=>{},calm=()=>false;
    const E=String,T=(f,d)=>{try{return f()}catch{return d}};
    const S=window.__rpgs={title:"Existing",titles:["Existing"]},setTag=()=>{};
    window.RPGX={_story:{S}};
    const points=[];
    window.RPG={_:{xp:n=>points.push(n)}};
    r.cnt={meals:0};
    ${entry}
    ${story}
    ${core}
    watch();
    window.batch={watch,giveTitle,sounds,points,meal(n){
      r.cnt.meals=n;Titles.check();watch();
    }};
  })();`});
  if(setting)await p.evaluate(k=>localStorage.setItem("gwanak.notify.v1",JSON.stringify({[k]:{reward:true}})),setting);
  await p.addScriptTag({content:ui});
  await p.addScriptTag({content:titles});await p.clock.runFor(5050);
  const snap=()=>p.evaluate(()=>{
    const text=s=>Array.from(document.querySelectorAll(s),e=>e.textContent);
    return {card:text(".tt-card b"),label:text(".tt-card .gr"),top:text(".nt-t b,.cl-banner b"),
      log:Notify.list().map(n=>[n.title,n.text]),points:batch.points.slice(),
      sounds:batch.sounds.slice(),equipped:__rpgs.title,owned:__rpgs.titles.slice()};
  });
  if(setting){
    await p.evaluate(()=>batch.meal(5));const one=await snap();
    await p.evaluate(()=>batch.meal(30));const both=await snap();
    await p.clock.runFor(1650);const done=await snap();
    console.log(JSON.stringify({setting,one,both,done,errors}));
    assert.deepEqual(errors,[]);assert.equal(one.card.length,setting==="mute"?0:1);
    if(one.label.length)assert.doesNotMatch(one.label[0],/한꺼번에|Several/);
    assert.deepEqual(both.card,one.card);assert.equal(both.owned.length,3);
    assert.equal(both.log.length,2);assert.deepEqual(done.sounds,[]);
    assert.deepEqual(done.card,[]);assert.deepEqual(done.top,[]);
    await p.close();return;
  }
  await p.evaluate(()=>{Titles.S.init=true;batch.meal(100);});
  await p.clock.runFor(150);const first=await snap();
  await p.clock.runFor(1600);const next=await snap();
  await p.clock.runFor(7150);
  await p.evaluate(()=>{batch.giveTitle("Guide");batch.watch();});
  await p.clock.runFor(50);const award=await snap();
  await p.clock.runFor(7250);
  await p.evaluate(()=>{Notify.dnd(true);Titles.bump("study",14400);Titles.check();batch.watch();});
  await p.clock.runFor(80);const quiet=await snap();
  await p.evaluate(()=>Notify.dnd(false));await p.clock.runFor(1550);
  const later=await snap();
  console.log(JSON.stringify({width,en,first,next,award,quiet,later,errors}));
  assert.deepEqual(errors,[]);
  assert.equal(first.card.length,1);
  assert.match(first.card[0],en?/and 2 more/:/외 2개/);
  assert.deepEqual(first.top,[]);assert.equal(first.log.length,1);
  assert.equal(first.owned.length,4);assert.equal(first.equipped,"Existing");
  assert.deepEqual(first.points,[await p.evaluate(()=>["meal5","meal30","meal100"]
    .reduce((a,id)=>a+Titles.GR[Titles.BYID[id].g].xp,0))]);
  assert.equal(first.sounds.length,1);assert.deepEqual(next.sounds,first.sounds);
  assert.deepEqual(next.card,[]);assert.deepEqual(next.top,[]);
  assert.equal(award.top.length,1);assert.match(award.top[0],/Guide/);
  assert.equal(award.log.length,2);assert.equal(award.equipped,"Guide");
  assert(quiet.owned.length>award.owned.length);assert.equal(quiet.log.length,3);
  assert.deepEqual(quiet.card,[]);assert.deepEqual(quiet.top,[]);assert.deepEqual(quiet.sounds,award.sounds);
  assert.deepEqual(later.card,[]);assert.deepEqual(later.top,[]);
  await p.close();
}
(async()=>{const b=await chromium.launch();try{
  for(const w of [320,1200])for(const en of [false,true])await check(b,w,en);
  for(const setting of ["snd","mute"])await check(b,360,false,setting);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

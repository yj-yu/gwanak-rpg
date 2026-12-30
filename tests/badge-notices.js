// node tests/run.js tests/badge-notices.js
// Finish the last step of the real building 36 legend as the first legend.
// Only inventory, world and card rendering are stubbed here.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const read=f=>fs.readFileSync(f,"utf8");
function part(f,a,b="\n"){
  const src=read(f),i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i,a);return src.slice(i,j);
}
const lg=(...args)=>part("legends.js",...args);
const story=require("../legends/p06-clubs-and-memes.json");
const step=story.legends.find(l=>l.id==="stairs36");
const code=[
  part("index.html","function toast(t){"),part("index.html","function badge(id,label){"),
  part("audio.js","function watchDom(){","if(document.readyState==="),
  lg("const snd=n=>"),lg("function fx(f,why)","const LG="),lg("function skipIf(l)"),
  lg("function runStep(l,sp,back)","function shopCard("),lg("const RANKS=","\n\n")
].join("\n");
async function check(b,width){
  const p=await b.newPage({viewport:{width,height:width===844?390:720},hasTouch:width<960,isMobile:width<960});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),P={badges:new Set()},post=()=>{},E=s=>s;
    const a=window.batch={sounds:[],bag:[],xp:0,toast,badge},play=n=>a.sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};
    const S={step:{stairs36:1},sday:{},done:{},eggs:{},seen:{}},pending=new Map();
    const l=${JSON.stringify(step)},L={items:{stairmap:${JSON.stringify(story.items.stairmap)}}},QUIET=false;
    window.RPG={_:{xp:n=>a.xp+=n}};
    const story={titles:[]};
    window.RPGX={_story:{S:story},_:{ITEMS:{},give:id=>a.bag.push(id)}};
    const G=window.__g={P,dayIdx:()=>1,post,badge,toast,cardOpen(){},act(){}};
    const memory=()=>"",artHTML=()=>"",save=()=>{},syncQuest=()=>{};
    ${code}
    watchDom();a.finish=()=>runStep(l,l.steps.at(-1));
    a.state=()=>({badges:[...P.badges],xp:a.xp,bag:a.bag,stories:story.titles,done:!!S.done.stairs36});
  })();`});
  for(const name of ["ui-notify.js","ui-phone.js","ui-refine.js"])await p.addScriptTag({content:read(name)});
  await p.clock.runFor(1200);
  const snap=async()=>{
    await p.clock.runFor(400);
    const r=await p.evaluate(()=>({
      visible:[...document.querySelectorAll("#nt-stack .nt-t")].filter(e=>e.getClientRects().length).map(e=>[
        e.querySelector("b").textContent,e.querySelector(".n").textContent]),
      sounds:batch.sounds.splice(0),log:Notify.list().map(n=>n.title),state:batch.state()
    }));
    await p.clock.runFor(6900);
    return r;
  };
  await p.evaluate(()=>batch.finish());const first=await snap();
  await p.evaluate(()=>{batch.badge("lg_stairs36","36동 계단");batch.badge("cats","고양이 3마리 만남");});
  const single=await snap();
  await p.evaluate(()=>{batch.toast("저장 실패");batch.badge("story","이야기 완료");batch.badge("food","첫 학식");});
  const saving=await snap();
  await p.evaluate(()=>{batch.toast("Achievement badge: Runner");batch.toast("Achievement badge: Traveler");});
  const en=await snap();
  await p.evaluate(()=>{Notify.dnd(true);batch.badge("quiet","조용한 도서관");});
  const quiet=await snap();
  await p.evaluate(()=>{Notify.dnd(false);batch.badge("b5","건물 5곳 방문");batch.badge("b20","건물 20곳 방문");});
  const numbered=await snap();
  console.log(JSON.stringify({width,first,single,saving,en,quiet,numbered,errors}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(first.state,{badges:["lg_stairs36","legend1"],xp:110,bag:["stairmap"],stories:["2층에서 3층","괴담 입문생"],done:true});
  assert.deepEqual(first.visible,[["업적 배지","×2"]]);
  assert.equal(first.sounds.filter(s=>s==="badge").length,1);
  assert.equal(first.log.length,4);assert(first.log.includes("업적 배지: 36동 계단")&&first.log.includes("업적 배지: 전설 입문"));
  assert.deepEqual(single.visible,[["업적 배지: 고양이 3마리 만남",""]]);
  assert.deepEqual(single.sounds,["badge"]);
  assert.deepEqual(saving.visible,[["저장 실패",""]]);
  assert(!saving.sounds.includes("badge"));assert.equal(saving.state.badges.length,5);
  assert.deepEqual(en.visible,[["Achievement badge","×2"]]);assert.deepEqual(en.sounds,["badge"]);
  assert.deepEqual(quiet.visible,[]);assert.deepEqual(quiet.sounds,[]);assert.equal(quiet.state.badges.length,6);
  assert(quiet.log.includes("업적 배지: 조용한 도서관"));
  assert.deepEqual(numbered.visible,[["업적 배지","×2"]]);
  assert.deepEqual(numbered.log.slice(0,2),["업적 배지: 건물 20곳 방문","업적 배지: 건물 5곳 방문"]);
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [320,844,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

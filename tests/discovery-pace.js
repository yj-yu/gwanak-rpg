// node tests/run.js tests/discovery-pace.js
// Fixed positions, real incident selection, words, rewards, and notification stack.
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
const words=part("lexicon.js","const W=[","function wordCard(");
const nearby=part("campus-life.js","let incT=","function nearInc(");
const toastFn=part("campus-life.js","const toast=","\n");
const events=JSON.parse(read("campus-life.json"));
const sample=["셔틀 만원","기타 가방 우산","하얀 오리"].map(name=>[...events.incidents,...events.kindness].find(d=>d.name===name));
assert(sample.every(Boolean));
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:width===844?390:720},isMobile:width<960,hasTouch:width<960});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};


    const G=window.__g={P:{x:0,z:0},toast,post:()=>state.posts++};
    const state=window.state={sounds,toast,points:0,pay:0,posts:0,titles:[],day:0};
    window.__rpg={started:true};
    window.UIOpt={noteOff:t=>t==="event"&&state.mute};
    ${entry}
    ${sound}
    watchDom();
    const S={w:[],incDay:{}},xp=n=>state.points+=n,pay=n=>state.pay+=n,title=t=>state.titles.push(t);
    const save=()=>localStorage.setItem("words",JSON.stringify(S.w));
    ${words}
    state.learn=k=>learn(W.find(w=>w[0]===k));
    state.complete=()=>{for(const w of W)if(!has(w[0]))learn(w);};
    const QUIET=false,MAXD=220,FAR=320,LG={place:()=>({c:[10,0]}),cond:()=>true};
    const tr=s=>s,fmt=(s,x)=>s.replace("{s}",x),DAY=()=>state.day,LOW=()=>true;
    const ACT=new Map(),doneToday=d=>S.incDay[d.id]===DAY(),defs=${JSON.stringify(sample)};
    const spawn=d=>ACT.set(d.id,{d}),despawn=id=>ACT.delete(id),ALLI=()=>defs.filter(d=>(d.cat==="희귀")===state.rare);
    {
    ${toastFn}
    ${nearby}
    state.visit=rare=>{state.rare=rare;incTick();return [...ACT.keys()];};
    state.away=()=>ACT.clear();
    }
  })();`});
  for(const file of ["ui-notify.js","ui-phone.js","ui-refine.js"])await p.addScriptTag({content:read(file)});
  await p.clock.runFor(1200);
  assert.deepEqual(errors,[]);
  await p.evaluate(()=>{
    state.added=[];
    new MutationObserver(ms=>{for(const m of ms)for(const el of m.addedNodes)
      if(el.classList?.contains("nt-t"))state.added.push(el.querySelector("b").textContent);
    }).observe(document.getElementById("nt-stack"),{childList:true});
  });
  const snapshot=async()=>{
    await p.clock.runFor(80);
    return p.evaluate(()=>({
      shown:[...document.querySelectorAll("#nt-stack .nt-t")].filter(e=>e.getClientRects().length).map(e=>e.querySelector("b").textContent),
      added:state.added.splice(0),sounds:state.sounds.splice(0),history:Notify.list().length,unread:Notify.unread
    }));
  };
  const visits=await p.evaluate(()=>state.visit(false));
  const first=await snapshot();
  await p.evaluate(()=>{state.away();state.visit(false);});
  const revisit=await snapshot();
  await p.clock.runFor(21000);
  for(const k of ["newbie","crane","bus5511"]){
    await p.evaluate(x=>state.learn(x),k);await p.clock.runFor(1050);
  }
  const wordsShown=await snapshot();
  await p.evaluate(()=>state.visit(true));
  const rare=await snapshot();
  await p.clock.runFor(21000);
  await p.evaluate(()=>state.toast("불러왔어요: 새내기 Lv 1"));await p.clock.runFor(50);
  await p.evaluate(()=>state.learn("sha"));
  const held=await snapshot();
  await p.clock.runFor(5000);
  await p.evaluate(()=>{state.day++;state.mute=true;state.visit(false);});
  const off=await snapshot();
  await p.evaluate(()=>{Notify.dnd(true);state.complete();});
  const dnd=await snapshot();
  const prize=await p.evaluate(()=>{
    const keys=JSON.parse(localStorage.getItem("words"));
    return {unique:new Set(keys).size,total:keys.length,xp:state.points,money:state.pay,
      posted:state.posts,titles:state.titles,words:Notify.list().filter(v=>v.title.includes("관악어:")).length};
  });
  console.log(JSON.stringify({width,visits,first,revisit,wordsShown,rare,held,off,dnd,prize,errors}));
  assert.deepEqual(errors,[]);
  assert.equal(visits.length,2);assert.equal(first.history,2);assert.equal(revisit.history,2);
  assert.equal(first.added.length,1);assert.equal(first.shown.length,1);assert.match(first.shown[0],/셔틀 만원/);
  assert.equal(first.unread,0);assert.deepEqual(first.sounds,[]);
  assert.equal(wordsShown.history,5);assert.equal(wordsShown.unread,0);assert.deepEqual(wordsShown.sounds,[]);
  assert.equal(wordsShown.added.length,1);assert.match(wordsShown.added[0],/새내기/);
  assert(rare.shown.some(t=>t.includes("아주 드문")));assert.equal(rare.unread,1);
  assert.deepEqual(held.shown,["불러왔어요: 새내기 Lv 1"]);assert.equal(held.sounds.length,1);
  assert.equal(off.history,10);assert.deepEqual(off.shown,[]);
  assert.deepEqual(dnd.shown,[]);assert.deepEqual(dnd.sounds,[]);assert.equal(dnd.unread,2);
  assert.deepEqual(prize,{unique:42,total:42,xp:252,money:20000,posted:1,
    titles:["관악어 초급","관악어 중급","관악어 능통자"],words:42});
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [360,844,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

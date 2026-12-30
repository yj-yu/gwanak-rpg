// node tests/run.js tests/room-status.js
// Only the kit loader and the finished room swap are stubbed.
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
const code=part("rooms.js","function css(){","const stickHint=")+
  part("rooms.js","const preparing=new WeakMap()","async function prepareRoom(")+
  part("rooms.js","function open(id){return visit(","  let next;if(pre?.room");
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:width===844?390:650},isMobile:width<960,hasTouch:width<960});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};


    const G=window.__g={toast},K={toast},tr=t=>t,stickQuery="(pointer:coarse)",L=(k,e)=>state.en?e:k;
    const s=window.state={sounds,done:0,jobs:[]};
    window.__rpg={started:true};window.RoomLook={};window.THREE={};
    const ov=document.createElement("div");ov.id="rooms-ov";ov.hidden=true;ov.innerHTML='<div id="rmNote"></div>';
    document.body.appendChild(ov);
    const API={},DEFS={test:{id:"test",kits:["test"]}},overlay=()=>{},ensureRenderer=()=>{};
    let ro=null,renderer=null,openFlag=false,noteTimer=0;
    function prepareRoom(d){
      return new Promise((yes,no)=>s.jobs.push(ok=>{
        if(!ok)return no(Error("offline fixture"));
        d._pre={room:{}};yes(d);
      }));
    }
    ${entry}
    ${sound}
    watchDom();
    ${code}
      pre.used=true;ro=pre.room;s.done++;return true;
    }
    css();
    s.press=()=>open("test");s.leave=()=>{ro=null;ov.hidden=true;};
    s.inside=()=>{ro={};ov.hidden=false;};
  })();`});
  await p.addScriptTag({content:read("ui-notify.js")});
  await p.clock.runFor(1000);
  const snap=async ms=>{
    await p.clock.runFor(ms);
    return p.evaluate(()=>{
      const el=document.getElementById("rmWait"),r=el?.getBoundingClientRect();
      return {entries:Notify.list().map(n=>n.title),unread:Notify.unread,sounds:state.sounds.splice(0),
        title:el?.textContent||"",fits:!!el&&r.x>=0&&r.right<=innerWidth&&r.height>0&&getComputedStyle(el).pointerEvents==="none",
        inside:document.querySelector("#rmNote.show")?.textContent||"",
        shown:[...document.querySelectorAll(".nt-t b")].map(el=>el.textContent),
        done:state.done,jobs:state.jobs.length};
    });
  };
  const again=()=>p.evaluate(()=>{state.leave();for(let i=0;i<8;i++)state.press();});
  const finish=ok=>p.evaluate(ok=>state.jobs.shift()(ok),ok);
  await again();await p.clock.runFor(150);await finish(true);
  const fast=await snap(700);
  await p.clock.runFor(5000);
  await again();const start=await snap(1200);
  await p.clock.runFor(5100);await p.evaluate(()=>state.press());
  const pending=await snap(100);
  await finish(true);const slow=await snap(150);
  await p.clock.runFor(5000);
  await p.evaluate(()=>{Notify.dnd(true);state.en=true;});
  await again();await finish(false);
  const failed=await snap(1000);
  await p.evaluate(()=>Notify.push({type:"system",priority:2,title:"Save failed: browser storage is blocked",silent:true}));
  await again();const retry=await snap(1000);
  await finish(true);const restored=await snap(80);
  await p.evaluate(()=>{state.inside();state.press();});await finish(false);
  const room=await snap(100);
  await p.evaluate(()=>state.press());const next=await snap(700);
  await p.evaluate(()=>state.leave());
  await finish(false);const away=await snap(7100);
  console.log(JSON.stringify({width,fast,start,pending,slow,failed,retry,restored,room,next,away,errors}));
  assert.deepEqual(errors,[]);
  assert.equal(fast.done,1);assert.equal(slow.done,2);
  for(const r of [fast,start,pending,slow]){
    assert.deepEqual(r.entries,[]);assert.equal(r.unread,0);assert.deepEqual(r.sounds,[]);
  }
  for(const r of [start,pending,retry]){assert.equal(r.jobs,1);assert(r.fits);}
  assert.equal(start.title,"실내를 준비하고 있어요");assert.equal(retry.title,"Preparing the room");
  for(const r of [fast,slow,failed,restored,room,away])assert.equal(r.title,"");
  assert.equal(failed.shown.length,1);assert.match(failed.shown[0],/Tap to retry/);
  assert.deepEqual(retry.shown,["Save failed: browser storage is blocked"]);
  assert.equal(retry.unread,1);assert.equal(retry.entries.length,2);
  assert.equal(next.inside,"");assert.equal(next.title,"Preparing the room");
  assert.equal(failed.done,2);assert.equal(restored.done,3);
  assert.match(room.inside,/Tap to retry/);
  assert.equal(away.done,3);assert.equal(away.entries.length,2);assert.deepEqual(away.shown,[]);
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [320,844,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

// node tests/run.js tests/notify-intro.js
// A slow phone or an open title screen must not spend the quiet period before play.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const ui=fs.readFileSync("ui-notify.js","utf8");
async function run(b,width,delay,missing=false){
  const p=await b.newPage({viewport:{width,height:720},hasTouch:width<760,isMobile:width<760});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div><aside hidden id="card"></aside>'}));
  await p.clock.install();await p.goto(url);
  await p.evaluate(missing=>{
    window.sounds=[];window.__audio={play:t=>sounds.push(t)};
    window.__g={toast(){}};window.__net={on(){}};
    if(!missing)window.__rpg={started:false};
  },missing);
  // Only this isolated module gets the same input as a non-test session.
  await p.addScriptTag({content:"(navigator=>{\n"+ui+"\n})({webdriver:false});"});
  const snap=()=>p.evaluate(()=>({
    top:[...document.querySelectorAll(".nt-t b")].map(b=>b.textContent),
    urgent:document.querySelector("#nt-banner:not([hidden]) b")?.textContent,
    intro:document.body.classList.contains("nt-intro"),sounds:sounds.slice(),
    unread:Notify.unread,log:Notify.list().map(n=>n.title)
  }));
  await p.clock.runFor(delay);
  await p.evaluate(()=>Notify.push({title:"Lobby"}));
  const lobby=await snap();
  if(missing){
    assert.deepEqual(lobby.top,["Lobby"]);assert.deepEqual(errors,[]);await p.close();return;
  }
  await p.evaluate(()=>{
    __rpg.started=true;document.querySelector("#card").hidden=false;
    for(const title of ["First steps","Attendance","New goal","Welcome"])Notify.push({type:"reward",title});
  });
  const role=await snap();
  await p.clock.runFor(10200);
  await p.evaluate(()=>{
    document.querySelector("#card").hidden=true;
    Notify.push({title:"저장 실패",type:"system",priority:2});
    Notify.push({title:"Boss",type:"event",priority:3});
  });
  const important=await snap();
  await p.clock.runFor(20800);
  await p.evaluate(()=>Notify.push({title:"Journey",type:"quest"}));
  const early=await snap();
  await p.clock.runFor(6200);
  await p.evaluate(()=>Notify.push({title:"First class",type:"quest"}));
  const after=await snap();
  console.log(JSON.stringify({width,delay,lobby,role,important,early,after,errors}));
  assert.deepEqual(errors,[]);assert.deepEqual(lobby.top,[]);
  assert.deepEqual(role.top,[]);assert.deepEqual(role.sounds,[]);assert.equal(role.unread,0);assert(role.intro);
  assert.deepEqual(role.log,["Welcome","New goal","Attendance","First steps","Lobby"]);
  assert.deepEqual(important.top,["저장 실패"]);assert.equal(important.urgent,"Boss");
  assert.deepEqual(early.top,[]);assert.equal(early.unread,2);assert(early.intro);
  assert(!after.intro);assert.deepEqual(after.top,["First class"]);assert.equal(after.unread,3);
  assert.deepEqual(after.sounds,["toast","bossAppear","toast"]);assert.equal(after.log.length,9);
  await p.close();
}
async function backButton(b,en){
  const p=await b.newPage({viewport:{width:320,height:640},hasTouch:true,isMobile:true});
  const url=process.argv[2]+"?server=off",errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.evaluate(en=>{
    window.I18N={L:(k,e)=>en?e:k};window.__rpg={started:true};
    window.sounds=[];window.__audio={play:t=>sounds.push(t)};window.minimized=0;
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>"android",
      Plugins:{App:{addListener:(k,fn)=>window[k]=fn,minimizeApp:()=>minimized++}}};
  },en);
  await p.addScriptTag({content:"(navigator=>{\n"+ui+"\n})({webdriver:false});"});
  await p.addScriptTag({content:fs.readFileSync("pwa.js","utf8")});
  await p.clock.runFor(3000);
  const first=await p.evaluate(()=>{
    backButton({});return {top:document.querySelector(".nt-t b")?.textContent,sounds,minimized};
  });
  await p.clock.runFor(2400);
  assert.equal(await p.locator(".nt-t").count(),0);
  await p.evaluate(()=>backButton({}));
  assert.equal(await p.evaluate(()=>minimized),0);
  await p.clock.runFor(500);
  const again=await p.evaluate(()=>{backButton({});return minimized;});
  console.log(JSON.stringify({en,first,again,errors}));
  assert.deepEqual(errors,[]);assert.equal(first.minimized,0);assert.equal(again,1);
  assert.deepEqual(first.sounds,[]);
  assert.equal(first.top,en?"Press back again to leave":"한 번 더 누르면 앱을 내려요");
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{
    for(const width of [320,1080])for(const delay of [241000,168000,2000])await run(b,width,delay);
    await run(b,360,241000,true);
    for(const en of [false,true])await backButton(b,en);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// node tests/run.js tests/unread-idle.js
// Real notification and phone timers, local chat events only.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
async function check(b,width){
  const url=process.argv[2]+"?server=off",errors=[];
  const p=await b.newPage({viewport:{width,height:width===844?390:720},hasTouch:true,isMobile:true});
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.evaluate(()=>{
    const s=window.testState={online:true,chat:null};
    window.__g={};window.__net={status:()=>s.online?"online":"offline",chat:()=>[],
      on(k,f){if(k==="chat")s.chat=f;}};
  });
  for(const f of ["ui-notify.js","ui-phone.js"])await p.addScriptTag({content:fs.readFileSync(f,"utf8")});
  await p.evaluate(()=>{
    document.body.append(Notify.bellBtn());
    Notify.push({title:"First",logOnly:true});
    testState.chat({name:"Student",m:"Hi",preview:false});
  });
  await p.clock.runFor(6200);
  assert(await p.evaluate(()=>PhoneUI.on()));
  const snap=()=>p.evaluate(()=>{
    const btn=document.querySelector("#ph-chatbtn"),bell=document.querySelector(".nt-bell");
    return [bell.querySelector(".nb").textContent,btn.querySelector(".nb").textContent,
      btn.getAttribute("aria-label"),btn.classList.contains("off"),bell.classList.contains("dnd")];
  });
  const first=await snap();
  await p.evaluate(()=>{
    const s=testState;s.count=[0,0];
    for(const [i,b] of [document.querySelector(".nt-bell"),document.querySelector("#ph-chatbtn")].entries()){
      new MutationObserver(ms=>s.count[i]+=ms.length).observe(b,{
        subtree:true,characterData:true,childList:true,attributeFilter:["title","aria-label"]});
    }
  });
  await p.clock.runFor(30000);
  const idle=await p.evaluate(()=>testState.count.splice(0,2,0,0));
  await p.evaluate(()=>{
    for(let i=0;i<10;i++)Notify.push({title:String.fromCharCode(65+i),read:true,logOnly:true});
  });
  const history=await p.evaluate(()=>testState.count.slice());
  assert.deepEqual(await snap(),first);
  await p.evaluate(()=>{
    testState.online=false;window.I18N={L:(a,b)=>b};
    Notify.dnd(true);
  });
  await p.clock.runFor(3500);
  const offline=await snap();
  await p.evaluate(()=>{
    testState.online=true;Notify.dnd(false);
    testState.chat({name:"Student",m:"Again",preview:false});
    Notify.push({title:"Second",logOnly:true});
    document.body.append(Notify.bellBtn());
  });
  await p.clock.runFor(80);
  const second=await snap();
  assert.deepEqual(await p.locator(".nt-bell .nb").allTextContents(),["2","2"]);
  await p.evaluate(()=>{Notify.readAll();PhoneUI.chat(true);});
  const reset=await snap();
  console.log(JSON.stringify({width,first,idle,history,offline,second,reset,errors}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(first,["1","1","채팅 열기 (1)",false,false]);
  assert.deepEqual(offline,["1","1","Open chat (1)",true,true]);
  assert.deepEqual(second,["2","2","Open chat (2)",false,false]);
  assert.deepEqual(reset,["","","Open chat",false,false]);
  assert.deepEqual(idle,[0,0]);assert.deepEqual(history,[0,0]);
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [360,844])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

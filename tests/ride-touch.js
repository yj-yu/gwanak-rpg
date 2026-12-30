// flock /tmp/pw.lock node tests/run.js tests/ride-touch.js
// Run the production phone controls and ride chooser without a WebGL scene.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const read=file=>fs.readFileSync(file,"utf8");
const url=process.argv[2]+"?server=off",html=read("index.html");
const css=Array.from(html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),m=>m[1]).join("\n");
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html>
    <html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1">
    <style>${css}</style><body class="touch">
    <div id="hud"><div class="btns"></div></div><div id="joy"></div>
    <button id="runBtn"></button><div id="hint"><kbd>E</kbd>학생에게 말 걸기</div>
    <div id="card" hidden></div></body></html>`}));
  await p.goto(url);
  await p.addStyleTag({content:read("ui.css")});
  await p.evaluate(()=>{window.__g={P:{x:0,z:0,pay:1000,st:100},speed:1};window.__rpg={started:true,role:"student"};});
  for(const file of ["ui-polish.js","ui-phone.js"])await p.addScriptTag({content:read(file)});
  await p.waitForSelector('#ph-ride',{timeout:7000});

  // While choosing, the same point must not turn into auto-walk.
  await p.evaluate(()=>{
    window.actions=[];
    window.Move={ride:()=>actions.push("ride")};
    window.QuestNav={path:()=>({auto:false}),autoTo:()=>actions.push("auto")};
  });
  const menu=p.locator("#ph-ride");
  await menu.tap();
  const slot=await p.locator("#hx-scoot").boundingBox();
  assert(slot);
  await p.waitForTimeout(6300);
  await p.touchscreen.tap(slot.x+slot.width/2,slot.y+slot.height/2);
  assert.deepEqual(await p.evaluate(()=>actions),["ride"]);
  await p.waitForSelector("body:not(.ph-ride-open)");
  assert.equal(await menu.getAttribute("aria-expanded"),"false");
  await menu.tap();
  assert.equal(await menu.getAttribute("aria-expanded"),"true");
  await p.touchscreen.tap(12,250);
  assert.equal(await menu.getAttribute("aria-expanded"),"false");
  await p.locator("#hx-auto").tap();
  assert.deepEqual(await p.evaluate(()=>actions),["ride","auto"]);
  await p.evaluate(()=>{delete window.Move;delete window.QuestNav;});

  await p.evaluate(()=>{
    window.tapped=[];
    document.addEventListener('click',e=>{
      const b=e.target.closest('#hx-move button');
      if(!b)return;
      tapped.push(b.id);
      if(b.id!=='ph-ride')e.stopImmediatePropagation();
    },true);
  });
  let n=0;
  for(const [width,height] of [[360,740],[320,568],[390,844],[430,932],[740,360],[844,390],[568,320]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(210);
    for(const size of ["s","m","l"]){
      await p.evaluate(size=>{HUD.size(size);PhoneUI.relayout();},size);
      const inspect=async ids=>{
        const row=await p.evaluate(ids=>ids.map(id=>{
          const el=document.getElementById(id),s=getComputedStyle(el),r=el.getBoundingClientRect();
          const x=r.x+r.width/2,y=r.y+r.height/2;
          const hit=(dx,dy)=>document.elementFromPoint(x+dx,y+dy)?.closest('button')?.id;
          const hits=[[0,0],[-10,0],[10,0],[0,-10],[0,10]].map(([a,b])=>hit(a,b));
          return {id,x,y,hits,visible:s.visibility==='visible'&&r.width>0&&r.height>0};
        }),ids);
        for(const q of row){
          const msg=width+"x"+height+" "+size+" "+JSON.stringify(q);
          assert(q.visible&&q.hits.every(id=>id===q.id),msg);
        }
        return row;
      };
      const [open]=await inspect(['ph-ride','hx-auto','hx-wheelb']);
      await p.touchscreen.tap(open.x,open.y);
      await p.waitForSelector('body.ph-ride-open',{timeout:1800});
      for(const b of await inspect(['hx-scoot','hx-taxi','hx-vh','ph-ride']))await p.touchscreen.tap(b.x,b.y);
      assert.deepEqual(await p.evaluate(()=>tapped.splice(0)),['ph-ride','hx-scoot','hx-taxi','hx-vh','ph-ride']);
      await p.waitForSelector('body:not(.ph-ride-open)',{timeout:1800});
      await inspect(['ph-ride','hx-auto','hx-wheelb']);
      n++;
    }
  }
  console.log("PASS",n,"ride layouts, each of three ride controls, auto and wheel");
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

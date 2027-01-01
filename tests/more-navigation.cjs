// node tests/run.js tests/more-navigation.cjs
// The actual HUD in an isolated profile. No campus, online connections or save files.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const read=f=>fs.readFileSync(f,"utf8");
const css=Array.from(read("index.html").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),m=>m[1]).join("\n");
async function check(b,width,height,lang){
  const touch=width<900,url=process.argv[2]+"?server=off&lang="+lang;
  const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  p.setDefaultTimeout(5000);p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>${css}</style><link rel="stylesheet" href="ui.css"><link rel="stylesheet" href="menus.css">
    <script src="i18n.js"></script><body class="${touch?"touch":""}">
    <div id="hud"><div class="btns"></div></div><div id="spNote"></div>
    <button id="early" data-hud-more hidden>hidden action</button><div id="hint" hidden></div>`}));
  await p.goto(url);
  await p.evaluate(()=>{
    const $=id=>document.getElementById(id);
    window.actions=[];
    window.__g={P:{st:100},speed:1,setSpeed(v){this.speed=v;}};
    for(const id of ["charBtn","fpvBtn","titleBtn","tour-btn","vhHudBtn","fieldBtn","fh-btn","clubBtn","ui-setBtn","sp0","spv","spDn","spUp"]){
      const b=document.createElement("button");b.id=id;b.textContent=id==="spv"?"×1":id;
      b.onclick=()=>{actions.push(id);if(id==="spUp"&&!window.locked)$("spv").textContent="×"+(++__g.speed);};
      document.querySelector("#hud .btns").append(b);
    }
  });
  for(const f of ["menus.js","ui-panels.js","ui-polish.js","ui-phone.js","ui-refine.js"])await p.addScriptTag({content:read(f)});
  await p.waitForSelector("#hx-more-btn");
  await p.evaluate(()=>{
    for(const [id,name] of [["fpv","1인칭 시점"],["titles","칭호"],["vitals","캐릭터 정보"],["a","test"],["b","test drive"]])
      HUD.register(id,{name,fn:()=>actions.push(id)});
  });
  const tap=async sel=>p.locator(sel)[touch?"tap":"click"]();
  const select=cat=>tap('#hx-more [data-cat="'+cat+'"]');
  const item=id=>'#hx-more [data-id="'+id+'"]';
  await tap("#hx-more-btn");
  // Changing speed must not tear down unrelated controls or replace the focused node.
  if(await p.locator('#hx-more [data-cat="settings"]').count())await select("settings");
  const up=p.locator('#hx-more [data-s="spUp"]');
  assert.match(await up.textContent(),lang==="en"?/Faster/:/빠르게/);
  await up.focus();
  await p.evaluate(()=>{window.focused=document.activeElement;});
  await p.keyboard.press("Enter");
  await p.waitForTimeout(120);
  assert(await p.evaluate(()=>focused.isConnected&&focused===document.activeElement),"speed button lost focus");
  assert.equal(await p.locator('#hx-more [data-s="spv"]').textContent(),"×2");
  await p.evaluate(()=>{window.locked=true;});
  await up.click();
  assert.equal(await p.locator('#hx-more [data-s="spv"]').textContent(),"×2");
  assert.equal(await p.locator("#hx-more .hx-scale [data-sz]").count(),3);
  assert.equal(await p.locator("#hx-more .hx-grid button").first().getAttribute("data-id"),"vhHudBtn");
  for(const id of ["early","fpvBtn","titleBtn"])assert.equal(await p.locator(item(id)).count(),0,id);
  for(const id of ["charBtn","vitals","fpv","titles","a","b","ui-setBtn"])assert.equal(await p.locator(item(id)).count(),1,id);
  for(const [cat,target] of [["explore","tour-btn"],["play","fh-btn"],["campus","clubBtn"],["me","vitals"],["settings","ui-setBtn"]]){
    await select(cat);
    assert(await p.isVisible(item(target)),cat+" "+target);
    assert.equal(await p.locator("#hx-more [data-cat][aria-pressed=true]").count(),1);
    assert(await p.evaluate(()=>{
      const sheet=document.querySelector("#hx-more .ui-sheet");
      const hit=b=>{const r=b.getBoundingClientRect();
        return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&
          document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest("button")===b;};
      const body=sheet.querySelector(".ui-body");
      return body.scrollWidth<=body.clientWidth+1&&[...sheet.querySelectorAll("[data-cat],.ui-x")].every(hit);
    }),"tap targets or overflow "+width+" "+cat);
  }
  const search=p.locator("#hx-more input[type=search]");
  await search.fill(lang==="ko"?"여행":"Travel");
  assert(await p.isVisible(item("tour-btn")));
  assert(!(await p.isVisible(item("fieldBtn"))),"group name leaked unrelated results");
  await search.fill("test   drive");
  assert.equal(await p.locator("#hx-more .hx-grid button:visible").count(),1);
  await search.fill("zzzzz");
  assert(await p.isVisible("#hx-more [role=status]"));
  await search.press("Escape");
  assert.equal(await search.inputValue(),"");
  assert(await p.isVisible(item("ui-setBtn")));
  await search.fill("test drive");
  await tap(item("b"));
  await p.waitForFunction(()=>actions.includes("b"));
  assert.equal(await p.isVisible("#hx-more"),false);
  await p.evaluate(()=>{HUD.unregister("b");document.getElementById("early").hidden=false;});
  await tap("#hx-more-btn");
  assert.equal(await search.inputValue(),"");
  assert.equal(await p.locator(item("b")).count(),0);
  assert.equal(await p.locator(item("early")).count(),1);
  await select("settings");
  const fine=p.locator("#hx-more .hx-fine");
  if(!await fine.evaluate(e=>e.open))await tap("#hx-more .hx-fine summary");
  const range=fine.locator("input").first();
  await range.focus();
  if(touch)await p.waitForFunction(()=>!PhoneUI.on()||document.body.classList.contains("ph-sheet-full"));
  await range.press("Escape");
  assert(!(await p.isVisible("#hx-more")));
  assert(await p.evaluate(()=>document.activeElement.id==="hx-more-btn"));
  await tap("#hx-more-btn");
  await tap(item("tour-btn"));
  await p.waitForFunction(()=>actions.includes("tour-btn"));
  assert.deepEqual(await p.evaluate(()=>actions),["spUp","spUp","b","tour-btn"]);
  assert.deepEqual(errors,[]);
  console.log("OK",lang,width,height);
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{for(const l of ["ko","en"])for(const [w,h] of [[390,844],[320,568],[844,390],[1280,780]])await check(b,w,h,l);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

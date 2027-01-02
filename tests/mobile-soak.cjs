// SOAK_MIN=45 node tests/run.js tests/mobile-soak.cjs
// Only the local route is accepted. No teleporting, frame skips or world fixture.
// SOAK_GC=1 adds post-GC checkpoints. Leave it unset for a natural long run.
// SOAK_MB limits V8 old space, not device RAM. SOAK_WARDROBE=1 adds fitting rooms.
// SOAK_ROOMS=1 visits five public interiors, then returns to campus.
// With SOAK_WARDROBE=1, it tries a different palette and cancels each time.
// SOAK_PRESSURE=1 requests moderate and critical CDP pressure and deliberately
// loses WebGL once. Always complete at least two more laps after restoring.
// SOAK_ADAPT=0 keeps the stable test resolution. By default enable the three
// regulators that the game disables in WebDriver sessions.
"use strict";
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const rooms = process.env.SOAK_ROOMS === "1";
const stress = process.env.SOAK_PRESSURE === "1";
const adaptive = process.env.SOAK_ADAPT !== "0";
const minutes = Number(process.env.SOAK_MIN || 45);
const oldMB = Number(process.env.SOAK_MB || 384);
const collect = process.env.SOAK_GC === "1", wardrobe = process.env.SOAK_WARDROBE === "1";
assert(minutes > 0 && minutes <= 720 && Number.isInteger(oldMB) && oldMB >= 96 && oldMB <= 2048);
assert.equal(process.argv[2],"http://game.local/index.html","Use tests/run.js");
process.env.DIET="1"; // Keep normal mobile compression on the software renderer, too.
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
const mib = bytes => Math.round(bytes / 1048576 * 100) / 100;
const start = Date.now(), elapsed = () => Math.round((Date.now()-start)/100)/10;
let lap=0, entered=0, stage="boot";
const event = (kind,fields={}) => console.log(JSON.stringify({
  s:elapsed(), play:entered ? +(elapsed()-entered).toFixed(1) : 0, kind, lap, stage, ...fields
}));

async function play(browser) {
  const ctx=await browser.newContext({
    viewport:{width:360,height:740}, deviceScaleFactor:2, isMobile:true, hasTouch:true,
    locale:"ko-KR", timezoneId:"Asia/Seoul", serviceWorkers:"block",
    userAgent:"Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"+browser.version()+" Mobile Safari/537.36"
  });
  await ctx.route(/^https?:\/\/(?!game\.local\/)/,r=>r.fulfill({contentType:"text/css",body:""}));
  if(ctx.routeWebSocket) await ctx.routeWebSocket(/.*/,socket=>socket.close());
  await ctx.addInitScript(()=>{
    Object.defineProperties(navigator,{deviceMemory:{get:()=>2},hardwareConcurrency:{get:()=>4}});
    addEventListener("webglcontextlost",e=>{if(e.target?.id==="c")window.mainContextLost();},true);
  });
  const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page);
  // Linux only. RSS may include shared pages, so keep process types separate.
  const chrome=process.platform==="linux"?await browser.newBrowserCDPSession():null;
  async function resident(){
    const values={};
    if(!chrome)return values;
    const {processInfo}=await chrome.send("SystemInfo.getProcessInfo");
    for(const {id,type} of processInfo){
      if(type!=="renderer"&&type!=="GPU")continue;
      try{
        const status=require("node:fs").readFileSync("/proc/"+id+"/status","utf8");
        const kb=status.match(/^VmRSS:\s+(\d+)/m);
        if(kb)values[type]=(values[type]||0)+Math.round(Number(kb[1])/1024);
      }catch{} // A renderer may have just exited, or procfs may be unavailable.
    }
    return values;
  }
  const faults={crashes:0,losses:0,errors:0,navigations:0};
  await page.exposeFunction("mainContextLost",()=>{faults.losses++;event("context-lost");});
  page.on("crash",()=>{faults.crashes++;event("crash");});
  page.on("framenavigated",f=>{if(f===page.mainFrame())faults.navigations++;});
  page.on("pageerror",e=>{faults.errors++;event("error",{type:e.name,
      frames:Array.from((e.stack||"").matchAll(/\/([\w.-]+\.(?:html|js|mjs))(?:\?[\w=.&-]*)?:(\d+:\d+)/g),m=>m[1]+":"+m[2]).slice(0,5)});});
  page.on("console",m=>{
    if(m.type()==="error" && /THREE|WebGL|shader/i.test(m.text())) {
      faults.errors++;event("graphics-error");
    }
  });
  let requestedLosses=0;
  async function pressure(level){
    stage="pressure-"+level;
    const prev=await state();
    await cdp.send("Memory.simulatePressureNotification",{level});
    await pause(8500);await sample("pressure");
    assert.ok((await state()).frame>prev.frame,"stalled after pressure");
  }
  async function interrupt(){
    stage="context-test";
    await sample("before-interruption");
    const before=await state(),at=elapsed();
    // Wait for a real loss before asking WebGL to restore the same canvas.
    await page.evaluate(()=>{
      const r=window.__g.renderer,ext=r.getContext().getExtension("WEBGL_lose_context");
      if(!ext)throw Error("WEBGL_lose_context unavailable");
      r.domElement.addEventListener("webglcontextlost",()=>{
        setTimeout(()=>ext.restoreContext(),1800);
      },{once:true});
      ext.loseContext();
    });
    requestedLosses++;
    await page.waitForFunction(()=>window.__gwCtxLost&&window.__g.renderer.getContext().isContextLost(),
      null,{timeout:60000,polling:100});
    event("interrupted",await usage());
    await page.waitForFunction(()=>document.querySelector("#gw-restore")||
      (!window.__gwCtxLost&&!window.__g.renderer.getContext().isContextLost()),null,{timeout:240000,polling:500});
    const flag=await page.evaluate(()=>[!!document.querySelector("#gw-restore"),window.MemDiet?.restores]);
    event("resumed",{flag,delay:+(elapsed()-at).toFixed(1)});
    assert.deepEqual(flag,[false,true]);
    await pause(8000);await sample("after-interruption");
    const after=await state(),delta=Math.hypot(after.x-before.x,after.z-before.z);
    assert(delta<2,"position jumped "+delta.toFixed(1));
    if(before.backupMiB>10)assert.ok(after.recovered>before.recovered,"no graphics restored");
    await pause(4500);
    assert.ok((await state()).frame>after.frame,"no frames after graphics recovery");
  }
  function healthy() {
    assert.equal(faults.navigations,1,"unexpected page reload");
    assert.equal(faults.losses,requestedLosses,"unexpected WebGL loss count");
    assert.equal(faults.crashes+faults.errors,0,"browser or game fault");
  }
  const state=()=>page.evaluate(()=>{
    const g=window.__g, r=g.renderer, gl=r.getContext(), map=document.getElementById("ui-mapc");
    const meter=window.BlackBox?.live(), quality=window.GFX?.stats?.(), diet=window.MemDiet?.stats?.();
    const v=diet?.vault;
    return {
      limit:performance.memory&&Math.round(performance.memory.jsHeapSizeLimit/1048576),
      width:gl.drawingBufferWidth, height:gl.drawingBufferHeight, pace:!!window.Pace?.on,
      governor:quality?.gov, scale:quality?.drs, webgl2:gl instanceof WebGL2RenderingContext,
      frame:r.info.render.frame, gfx:window.GFX?.tier, lean:!!window.__lean,
      x:+g.P.x.toFixed(2), z:+g.P.z.toFixed(2), speed:g.speed,
      queue:window.BuildQueue?.pending, modules:window.IdleMods?.done?.length,
      geometries:r.info.memory.geometries, textures:r.info.memory.textures, programs:r.info.programs?.length,
      buffers:meter?.buf, pictures:meter?.tex, canvas:meter?.can, cap:meter?.cap,
      packed:diet?.fold?.[1], stuck:diet?.stuck, backupMiB:v?.mb, backupFailures:v?.bad, recovered:v?.back,
      quota:/quota/i.test(v?.err||""), writable:v?.ready,
      elements:document.getElementsByTagName("*").length, lost:gl.isContextLost(),
      mapPixels:map ? map.width*map.height : 0, wardrobeRows:document.querySelectorAll("#avatar-wardrobe .aw-scroll *").length
    };
  });
  async function usage() {
    const [h,d]=await Promise.all([cdp.send("Runtime.getHeapUsage"),cdp.send("Memory.getDOMCounters")]);
    return {heap:mib(h.usedSize),backing:mib(h.backingStorageSize),nodes:d.nodes,
      listeners:d.jsEventListeners,documents:d.documents};
  }
  async function sample(kind, gc=false) {
    if(gc) for(let i=0;i<2;i++){await cdp.send("HeapProfiler.collectGarbage");await pause(520);}
    const game=await state();
    event(kind,{...await usage(),...game,...await resident()});
    assert.ok(game.webgl2 && !game.lost && game.lean && game.frame>0);
    if(adaptive && game.governor!==undefined)assert.ok(game.pace && game.governor!==null);
    if(game.backupFailures!==undefined)assert.equal(game.backupFailures,0,"could not recover geometry");
    assert.equal(game.speed,1,"normal play did not resume");
    assert.equal(game.mapPixels,0,"closed map kept its pixels");
    assert.equal(game.wardrobeRows,0,"closed wardrobe kept its controls");
    healthy();
  }
  // Use a real hit target, even when one rendered frame takes longer than a tap.
  async function point(selector,timeout=30000) {
    const until=Date.now()+timeout;
    do {
      const pt=await page.evaluate(sel=>{
        for(const el of document.querySelectorAll(sel)){
          const b=el.getBoundingClientRect(),x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
          if(b.width && b.height && el.contains(document.elementFromPoint(x,y)))return {x,y,w:b.width};
        }
      },selector);
      if(pt)return pt;
      healthy();await pause(300);
    }while(Date.now()<until);
    throw Error("No accessible control "+selector+" at "+stage);
  }
  async function tap(selector,timeout){
    const {x,y}=await point(selector,timeout);
    await page.touchscreen.tap(x,y);
  }
  async function clearCard(){
    for(let i=0;i<3 && await page.locator("#card").isVisible();i++){
      await tap("#cacts button.pri,#cacts button");
      await pause(1000);
    }
  }
  const roomList=[["62-1","gw-kwanjeong"],["62","gw-library"],["70","gw-museum"],["151","gw-moa"],["63","gw-dining"]];
  let strides=0;
  // waitForFunction returns a JSHandle. Return a boolean so the driver
  // never holds the live room or its scene after exiting.
  async function interior(){
    stage="interior";
    const [dong,key]=roomList[(lap-1)%roomList.length];
    await clearCard();
    await page.waitForFunction(()=>window.Rooms?.ready&&!!window.IndoorAccess,null,{timeout:120000});
    await tap("#hx-more-btn",60000);
    await page.locator('#hx-more [data-cat="explore"]').tap();
    await page.locator('#hx-more [data-id="pk-rooms"]').tap({timeout:55000});
    await page.locator('#cacts button[data-key="indoor-'+dong+'"]').tap({timeout:55000});
    await page.waitForFunction(()=>window.__indoor&&Rooms.state().open&&!!Rooms.live(),null,{timeout:150000});
    await pause(1900);
    const info=await page.evaluate(()=>{
      const s=Rooms.state(),r=Rooms.live(),can=document.getElementById("rooms-cv");
      const rr=r.def?._pre?.stage?.r;
      (window.__oldVisits??=[]).push([new WeakRef(r),new WeakRef(r.scene),new WeakRef(can),
        rr?.domElement===can?new WeakRef(rr):null]);
      return {room:s.room,meshes:s.meshes,draws:s.calls,at:s.avatar,can:can.width*can.height};
    });
    event("inside",{dong,...info,...await usage(),...await resident()});
    assert.equal(info.room,key);assert(info.meshes>0&&info.can>1);
    const {x,y,w}=await point("#rmStick",30000);
    const move=(type,dy=0)=>cdp.send("Input.dispatchTouchEvent",{type,
       touchPoints:type==="touchEnd"?[]:[{x,y:y+dy,id:3}]});
    try{
      await move("touchStart");
      await move("touchMove",-Math.floor(w*.31));await pause(4500);
    }finally{await move("touchEnd");}
    const pos=await page.evaluate(()=>Rooms.state().avatar);
    const dist=Math.hypot(pos.x-info.at.x,pos.z-info.at.z);
    assert(Number.isFinite(dist));
    if(dist>.1)strides++;
    await tap("#rmExit");
    await page.waitForFunction(()=>!window.__indoor&&!Rooms.live()&&!Rooms.isOpen());
    await page.waitForFunction(()=>document.querySelector("#rooms-cv")?.width===1,null,{timeout:72000});
    event("left-room",{key,d:+dist.toFixed(2),...await usage()});
    healthy();
  }
  async function tryOutfit(){
    await page.evaluate(()=>{
      window.__fitSignature=()=>{const p=CampusAvatar.profile;return JSON.stringify([p.body,p.top,p.legs,p.feet,p.colors]);};
      window.__priorFit=__fitSignature();
    });
    const choices=page.locator('.aw-looks .aw-palette[aria-pressed="false"]');
    const n=await choices.count();
    assert(n>0);
    await choices.nth((lap-1)%n).tap();
    await page.waitForFunction(()=>CampusAvatar.isOpen&&__priorFit!==__fitSignature(),null,{timeout:70000});
    await pause(1500);
    event("try-outfit",{options:n,...await usage()});
  }
  let moved=0;
  async function walk(dir){
    await clearCard();
    const {x,y,w}=await point("#joy"), before=await state();
    const input=(type,dy=0)=>cdp.send("Input.dispatchTouchEvent",{
      type,touchPoints:type==="touchEnd"?[]:[{x,y:y+dy,id:1}]
    });
    try{
      await input("touchStart");await input("touchMove",dir*Math.round(w*.41));await pause(10000);
    }finally{await input("touchEnd");}
    await pause(1200);
    const after=await state(), d=Math.hypot(after.x-before.x,after.z-before.z);
    moved+=d;
    event("walk",{d:+d.toFixed(2),frames:after.frame-before.frame});
    assert.ok(after.frame>before.frame && Number.isFinite(d));
    if(stress && lap>3)assert.ok(d>.2,"no touch movement after recovery");
  }
  event("start",{rooms,browser:browser.version(),minutes,oldMB,collect,wardrobe,adaptive,stress});
  const extra=adaptive?"&pace=auto&gov=1&drs=1":"";
  await page.goto(process.argv[2]+"?server=off&sw=0&title=1"+extra,{waitUntil:"commit"});
  await tap("#gm-title [data-a=new]",480000);
  await tap("#roleGrid button[data-role=student]",180000);
  await page.waitForFunction(()=>window.__g?.renderer && window.__rpg?.started &&
    document.querySelector("#loading")?.hidden,null,{timeout:240000});
  entered=elapsed();
  assert.deepEqual(await page.evaluate(()=>[window.GwanakMode?.mode,window.__rpg.role]),["single","student"]);
  await pause(2300);await clearCard();
  await sample("entered");
  do {
    lap++;
    stage="out";await walk(-1);
    stage="map";await clearCard();await tap("#hx-map,#mini");await pause(2400);
    await tap("#ui-zi");await tap("#ui-zo");
    const opened=await state();
    assert.ok(opened.mapPixels>0);
    event("map",{pixels:opened.mapPixels,...await usage()});
    await tap("#ui-mapX");await pause(1100);
    assert.equal((await state()).mapPixels,0);
    stage="back";await walk(1);
    if(rooms)await interior();
    stage="menu";await clearCard();await tap("#hx-menu");
    // Same transition as menu-tabs.cjs. At a slow frame rate the second row
    // can move under the coordinates sampled for the first one.
    await page.waitForFunction(()=>document.querySelector("#gm-menu .book")?.getAnimations().every(a=>a.playState!=="running"));
    const selectTab=async tab=>{
      const button=page.locator("#gmt-"+tab);
      if(await button.getAttribute("aria-selected")!=="true")await button.tap();
      await page.locator("#gmt-"+tab+'[aria-selected="true"]').waitFor();
      await pause(700);
    };
    for(const tab of ["char","bag","quests"])await selectTab(tab);
    event("menu",await usage());
    if(wardrobe) {
      stage="wardrobe";await selectTab("char");
      const fittingStart=elapsed();
      await page.locator("#gm-body .cz-open").tap({timeout:90000});
      event("fitting-tap",{wait:+(elapsed()-fittingStart).toFixed(1)});await pause(1200);
      await page.locator('.aw-tab[data-tab="face"]').tap({timeout:60000});
      await page.locator('.aw-tab[data-tab="look"]').tap();
      if(rooms)await tryOutfit();
      const fit=await state();
      assert.ok(fit.wardrobeRows>0);
      event("wardrobe",{rows:fit.wardrobeRows,...await usage()});
      await page.locator(!rooms&&lap%2?"#aw-x":"#aw-cancel").tap();
      await page.locator("#avatar-wardrobe").waitFor({state:"hidden"});
    } else await page.locator("#gm-x").tap();
    await page.locator("#gm-x").waitFor({state:"hidden"});
    if(rooms&&wardrobe){
      await page.waitForFunction(()=>!CampusAvatar.isOpen&&__priorFit===__fitSignature(),null,{timeout:55000});
      event("cancelled");
    }
    stage="rest";await pause(6500);
    await sample("natural");
    if(collect && (lap<3 || lap%3===0))await sample("clean",true);
    if(stress){
      if(lap===1)await pressure("moderate");
      if(lap===2)await pressure("critical");
      if(lap===3)await interrupt();
    }
  }while(elapsed()-entered<minutes*60 || (rooms && lap<roomList.length) || (stress && lap<5));
  if(collect)await sample("end",true);
  if(rooms){
    assert(strides>0,"no room movement");
    const refs=await page.evaluate(()=>window.__oldVisits.map(a=>a.map(w=>w?+!!w.deref():null)));
    event("final-rooms",{strides,refs});
  }
  assert.ok(moved>1,"no movement");
  event("complete",{sampledMeters:+moved.toFixed(2),requestedLosses,...faults});
}

(async()=>{
  const deadline=setTimeout(()=>{event("timeout");process.exit(2);},(minutes+(rooms?50:0)+(stress?40:15))*60000);
  deadline.unref();
  const browser=await chromium.launch({args:[
    "--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage","--enable-low-end-device-mode","--enable-precise-memory-info",
    "--js-flags=--max-old-space-size="+oldMB
  ]});
  try {await play(browser);}
  finally {await browser.close();clearTimeout(deadline);}
})().catch(e=>{event("failed");console.error(e);process.exitCode=1;});

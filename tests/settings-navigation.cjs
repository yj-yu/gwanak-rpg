// node tests/run.js tests/settings-navigation.cjs
// Production settings and HUD with local game stubs. No graphics or backend connection.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const base=process.argv[2];
const read=f=>fs.readFileSync(f,'utf8');
const css=Array.from(read("index.html").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),m=>m[1]).join("\n");
async function open(b,width,height,lang){
 const mob=width<=844;
 const p=await b.newPage({viewport:{width,height},isMobile:mob,hasTouch:mob});
 p.setDefaultTimeout(4500);p.errors=[];p.on("pageerror",e=>{console.log(e.message,e.stack?.slice(0,138));p.errors.push(e.message)});
 const url=base+"?server=off&lang="+lang;
 await p.route(url,r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <style>${css}</style><link rel="stylesheet" href="ui.css"><link rel="stylesheet" href="menus.css"><script src="i18n.js"></script>
 <body class="${mob?'touch':''}"><div id="hud"><div class="btns"></div></div><div id="joy"></div><button id="runBtn"></button><div id="hint" hidden></div><div id="card" hidden></div><canvas id="mini" width="168" height="168"></canvas><aside id="side" hidden><div id="credits">Map credits</div></aside><div id="qn-tracker"><div class="qh"><b>목표</b></div></div><div id="spNote"></div>
 </body></html>`}));
 await p.clock.install({time:new Date(2026,0,1)});
 await p.clock.pauseAt(new Date(2026,0,1,0,0,10));
 await p.goto(url);
 await p.evaluate(()=>{
  window.__g={t:480,D:{},STOPS:[],P:{x:13,z:7,pay:20000,st:100},speed:1};
  window.Vitals={};window.THREE={};window.__rpg={started:false};
  window.GFX={mode:'auto',tier:'low',stats:()=>({fps:0}),set(m){this.mode=m}};
  window.__net={status:()=>'off',on(){}};
 });
 for(const name of ["cheat.js","ui-options.js","ui.js","ui-panels.js","ui-polish.js","ui-phone.js","ui-refine.js","orbs.js"])await p.addScriptTag({url:'http://game.local/'+name});
 await p.clock.runFor(6500);
 return p;
}
function bounds(){
 const dialog=document.querySelector("#ui-set"),body=dialog.querySelector(".ui-body");
 const buttons=[...dialog.querySelectorAll(".uo-nav button,#ui-setX")];
 function hit(b){
  const r=b.getBoundingClientRect();
  return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.height>=39&&
   document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest("button")===b;
 }
 return {count:buttons.length,miss:buttons.filter(b=>!hit(b)).map(b=>b.id||b.textContent),overflow:Math.max(0,body.scrollWidth-body.clientWidth-1)};
}
async function navigation(p,lang){
 const tab=id=>'#ui-set .uo-nav [data-tab="'+id+'"]';
 const targets={
   sound:["#ui-musNow","#ui-cred"],display:["#uo-disp"],play:["#uo-conv","#cheat-sec"],
   screen:["#ui-gfx-row","#ui-orb-row",".hx-scale","#ui-fs-seg"],keys:[".ui-keys","[data-a=lock]"]
 };
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,780]]){
  await p.setViewportSize({width,height});await p.clock.runFor(400);
  for(const scale of ["1.3","0.7","1"]){
   await p.evaluate(s=>document.documentElement.style.setProperty("--font-scale",s),scale);
   const msg=[lang,width,scale].join(" ");
   const expected={count:6,miss:[],overflow:0};
   assert.deepEqual(await p.evaluate(bounds),expected,msg);
   for(const [id,selectors] of Object.entries(targets)){
    await p.locator(tab(id)).click();
    assert.equal(await p.getAttribute(tab(id),"aria-pressed"),"true");
    assert.deepEqual(await p.evaluate(bounds),expected,msg+" "+id);
    for(const sel of selectors)assert(await p.isVisible("#ui-set "+sel),msg+" "+sel);
    assert(!(await p.isVisible(id==="play"?"#ui-musNow":"#uo-conv")));
   }
  }
 }
 await p.locator("#ui-setX").focus();
 await p.keyboard.press("Shift+Tab");
 assert(await p.evaluate(()=>document.activeElement.closest("#ui-set")!==null));
 await p.keyboard.press("Tab");
 assert.equal(await p.evaluate(()=>document.activeElement.id),"ui-setX");
 await p.locator(tab("play")).click();
 await p.locator("#uo-conv [data-uoa=scale]").click();
 assert(await p.isVisible("#ui-set .hx-scale"));
 await p.locator(tab("play")).click();
 await p.locator("#uo-conv [data-uoa=sound]").click();
 assert(await p.isVisible("#ui-musNow"));
 await p.locator("#ui-setX").click();
 await p.evaluate(()=>UIOpt.open());
 assert(await p.isVisible("#uo-disp"));
 assert(!(await p.isVisible("#ui-musNow")));
 await p.locator(tab("display")).focus();
 await p.keyboard.press("ArrowRight");
 assert(await p.evaluate(()=>document.activeElement.matches(".uo-nav [aria-pressed=true]:not([data-tab=display])")));
 await p.keyboard.press("Escape");
 assert(!(await p.isVisible("#ui-set")));
 for(const [id,sel] of [["display","[data-uo=lbNpc]"],["sound","input[type=range]"],["screen",".hx-fine input"]]){
   await p.evaluate(()=>__ui.openSettings());
   await p.locator(tab(id)).click();
   if(id==="screen"&&!await p.locator("#ui-set .hx-fine").evaluate(e=>e.open)){
     await p.locator("#ui-set .hx-fine summary").click();
   }
   await p.locator("#ui-set "+sel+":visible").first().focus();
   assert(await p.evaluate(()=>document.activeElement.matches("input")));
   await p.keyboard.press("Escape");
   assert(!(await p.isVisible("#ui-set")),lang+" Escape from "+id);
 }
 console.log("settings categories and close",lang);
}
async function check(b,lang){
 const p=await open(b,390,844,lang);
 await p.evaluate(()=>{
   window.firstOpen=__ui.openSettings;
   document.getElementById("ui-setBtn").click();
 });
 await p.clock.runFor(500);
 const count=()=>p.evaluate(()=>["#ui-orb-row","#cheat-sec","#uo-disp","#uo-conv",".hx-size","[data-a=lock]"]
   .map(sel=>document.querySelectorAll("#ui-set "+sel).length));
 const once=[1,1,1,1,1,1];
 assert.deepEqual(await count(),once);
 assert(await p.evaluate(()=>document.activeElement.matches(".uo-nav [aria-pressed=true]")),"dialog should focus an active category");
 assert.equal(await p.locator("#ui-set #ui-calm,#ui-set [data-uo=calm]").count(),1,"one motion switch");
 await p.evaluate(()=>{
   __ui.closeSettings();
   HUD.size("l");
   UIOpt.set("lbNpc",false);
   window.__net.status=()=>"online";
 });
 await p.clock.runFor(6500);
 await p.evaluate(()=>__ui.openSettings());
 assert(await p.evaluate(()=>__ui.openSettings===firstOpen),"settings function changed during play");
 assert.deepEqual(await count(),once);
 assert(await p.isDisabled("#cheat-free"));
 assert(!(await p.isChecked('#uo-disp [data-uo="lbNpc"]')));
 assert.equal(await p.getAttribute('#ui-set [data-sz="l"]',"aria-pressed"),"true");
 await p.evaluate(()=>{
   __ui.closeSettings();window.__net.status=()=>"off";HUD.size("s");
   UIOpt.set("lbNpc",true);
   for(let i=0;i<12;i++){__ui.openSettings();__ui.closeSettings();}
   __ui.openSettings();
 });
 assert.deepEqual(await count(),once);
 assert(await p.isEnabled("#cheat-free"));
 assert(await p.isChecked('#uo-disp [data-uo="lbNpc"]'));
 assert.equal(await p.getAttribute('#ui-set [data-sz="s"]',"aria-pressed"),"true");
 console.log("stable settings",lang);
 await p.locator("#ui-set [data-tab=display]").tap();
 const on=p.locator("#uo-disp [data-uos=lbBuilding] [data-v=on]");
 const selected=()=>on.evaluate(el=>[el.classList.contains("on"),getComputedStyle(el).backgroundColor]);
 const prior=await selected();
 assert(prior[0]);
 await p.locator("#uo-disp [data-uos=lbBuilding] [data-v=off]").tap();
 assert(!(await selected())[0]);
 await on.tap();
 assert.deepEqual(await selected(),prior,"a tap should keep the selection highlighted");
 await navigation(p,lang);
 assert.deepEqual(p.errors,[]);
 await p.close();
}
async function checkHover(b){
 const p=await open(b,1280,780,"ko");
 const changed=[];
 async function compare(selector){
   const target=p.locator(selector).first();
   const colors=()=>target.evaluate(el=>{
     const style=getComputedStyle(el);return [style.color,style.backgroundColor];
   });
   await p.mouse.move(0,0);
   const before=await colors();
   await target.hover();
   assert(await target.evaluate(el=>el.matches(":hover")),selector);
   const after=await colors();
   if(before.join()!==after.join())changed.push({selector,before,after});
 }
 await p.evaluate(()=>__ui.openSettings());
 for(const [id,selector] of [["display","[data-uos=lbBuilding] .on"],["screen",".hx-size .on"],["keys","[data-a=edit]"]]){
   await p.locator('#ui-set [data-tab="'+id+'"]').click();
   await compare("#ui-set "+selector);
 }
 await p.locator("#ui-setX").click();
 await p.locator("#hx-more-btn").click();
 await p.locator("#hx-more [data-cat=settings]").click();
 await compare("#hx-more .hx-size .on");
 assert.deepEqual(changed,[],"hover should preserve selected and primary button colors");
 assert.deepEqual(p.errors,[]);
 await p.close();
 console.log("selected button colors OK");
}
(async()=>{
 const b=await chromium.launch();
 try{await checkHover(b);for(const lang of ["ko","en"])await check(b,lang);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

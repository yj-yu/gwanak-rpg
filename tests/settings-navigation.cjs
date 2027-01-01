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
 <body class="${mob?'touch':''}"><div id="hud"><div class="btns"></div></div><div id="joy"></div><button id="runBtn"></button><div id="hint" hidden></div><div id="card" hidden></div><canvas id="mini" width="168" height="168"></canvas><aside id="side" hidden></aside><div id="qn-tracker"><div class="qh"><b>목표</b></div></div><div id="spNote"></div>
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
 assert.deepEqual(p.errors,[]);
 await p.close();
}
(async()=>{
 const b=await chromium.launch();
 try{for(const lang of ["ko","en"])await check(b,lang);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

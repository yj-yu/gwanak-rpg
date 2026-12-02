// Real game DOM regression for detached controls and battle session isolation.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const p=await browser.newPage({viewport:{width:1100,height:800}});
  const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
  const focused=html.replace(/(<script src="idle-mods\.js" data-idle=")[^"]+(")/,'$1job-depth.js monster-arena.js gwanak-brew.js$2');
  assert.notEqual(focused,html);
  await p.route("http://game.local/index.html?*",r=>r.fulfill({contentType:"text/html",body:focused}));
  await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0&lang=ko&wild=1",{waitUntil:"commit",timeout:120000});
  await p.waitForFunction(()=>window.__wild&&window.__g&&window.__rpg?.started,null,{timeout:240000});
  const result=await p.evaluate(async()=>{
   const W=__wild,g=__g;
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const idle=async()=>{await sleep(20);for(let i=0;i<300&&W.B&&(W.B.busy||W.B.pending);i++)await sleep(20);if(!W.B||W.B.busy||W.B.pending)throw Error("battle did not settle");};
   GameMenu?.hideTitle?.();GameMenu?.close?.();g.closeCard();RPG._.R.queue.length=0;
   W.clear();W.fast=true;
   const start=async()=>{const m=W.spawn("kick",{shiny:false,lv:5,at:[g.P.x+5,g.P.z]});if(!m||!W.battle(m))throw Error("could not spawn PvE battle");await idle();return m;};
   const m=await start(),old=W.B.keys[0];
   const first=W.act(0),second=W.act(0);await idle();
   const skills=W.B.keys,hp=m.hp;old.click();await idle();
   const detachedSame=W.B.keys===skills&&m.hp===hp;
   W.close();W.clear();const n=await start(),main=W.B.keys,hp2=n.hp;
   skills[0].click();old.click();await idle();
   const detachedOther=W.B.keys===main&&n.hp===hp2;
   W.close();W.clear();
   return {first,duplicateBlocked:!second,detachedSame,detachedOther};
  });
  assert.deepEqual(result,{first:true,duplicateBlocked:true,detachedSame:true,detachedOther:true});
  console.log("PASS: real world PvE DOM, duplicate and detached actions");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

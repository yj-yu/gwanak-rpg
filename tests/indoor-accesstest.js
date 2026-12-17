// node tests/run.js tests/indoor-accesstest.js [screenshot-directory]
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path");
const dir=process.argv[3],url=new URL(process.argv[2]);
url.search="?server=off&gfx=low&tut=0&role=student&sw=0";
(async()=>{
 const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(220000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error"||/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text())){errors.push(m.text().slice(0,240));console.log(m.text().slice(0,240));}});
  await p.goto(url.href,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.__g?.BYDONG&&window.GFX?.ready&&window.ASSETS?.ready&&window.PlayKit&&window.__rpg?.started);
  const count=await p.evaluate(()=>{
    const g=__g;g.setSpeed(0);
    const selected=g.B.filter(IndoorAccess.route);
    return [selected.length,new Set(selected.map(b=>b.dong).filter(Boolean)).size,
      performance.getEntriesByType("resource").filter(r=>/(room-(pharmacy|physics|pottery|law|music|bloom|haedong|culture|commons|design|pool|studio|lookout|observatory|slab|jahayeon|gym|dure|moa|atrium|lecture|library|cafeteria|kwanjeong|studygarden|admin|museum|kyujanggak)|kwanjeong-vista)\.js/.test(r.name)).length];
  });
  console.log("Available interiors, unique building numbers, builders on boot",count);
  assert.ok(count[1]>=180&&count[2]===0);
  const state=()=>p.evaluate(()=>Rooms.state());
  const shot=async name=>{if(dir&&dir!=="."){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+".png")});}};
  async function enter(id,expected){
    const label=await p.evaluate(id=>{
      const g=__g,b=g.BYDONG.get(id);g.enterBuilding(b);
      const btn=document.querySelector('#cacts [data-key="indoor-visit"]');
      if(!btn)throw Error("No 3D entry "+id);
      btn.click();return btn.textContent;
    },id);
    console.log("Entering",id,label);
    await p.waitForFunction(()=>window.Rooms?.isOpen()&&Rooms.state().calls>0&&document.getElementById("card").hidden,null,{timeout:60000});
    if(await p.evaluate(()=>!!window.CampusAvatar?.attached)){
      await p.waitForFunction(()=>Rooms.state().resident,null,{timeout:35000});
    }
    const st=await state(),ck=await p.evaluate(()=>Rooms.check());
    console.log("Room",st.room,st.view,st.calls,st.saved,ck);
    assert.equal(st.room,expected);assert.equal(st.view,"first");assert.ok(st.saved>0&&st.calls<160);
    assert.ok(!ck.spawnBlocked&&!ck.unreachable.length);
    assert.ok(await p.evaluate(()=>window.__indoor&&__g.P.inside!=null));
    if(st.resident)assert.ok(st.spots.includes("talk"));
    await p.waitForTimeout(180);
  }
  async function exit(){
    await p.evaluate(()=>document.getElementById("rmExit").click());
    assert.ok(await p.evaluate(()=>!window.__indoor&&!Rooms.isOpen()&&!__g.P.inside&&document.getElementById("card").hidden));
  }
  await enter("21","gw-pharmacy");
  assert.ok(await p.evaluate(()=>Rooms.use("a")&&Rooms.use("b")&&Rooms.use("to4")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-balance"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("card")&&document.getElementById("rmNote").textContent.includes("1/3")));
  await p.locator("#rmMenu").click();
  assert.ok(await p.evaluate(()=>!__indoor&&__g.P.inside?.dong==="21"&&!document.getElementById("card").hidden));
  await p.locator('[data-key="indoor-3f"]').click();
  await p.waitForFunction(()=>Rooms.state().room==="gw-exchange"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("card")&&document.getElementById("rmNote").textContent.includes("0/3")));
  await exit();
  await enter("13","gw-physics");
  assert.ok(await p.evaluate(()=>Rooms.use("look")));
  await p.locator("#rmMenu").click();
  assert.ok(await p.evaluate(()=>!__indoor&&__g.P.inside?.dong==="13"&&!document.getElementById("card").hidden));
  await p.locator('[data-key="indoor-visit"]').click();
  await p.waitForFunction(()=>Rooms.state().room==="gw-physics"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("wave")&&document.getElementById("rmNote").textContent.includes("¼")));
  await exit();
  await enter("52","gw-pottery");
  assert.ok(await p.evaluate(()=>Rooms.use("wheel")&&Rooms.use("glaze")&&Rooms.use("kiln")));
  await p.locator("#rmMenu").click();
  assert.ok(await p.evaluate(()=>!__indoor&&__g.P.inside?.dong==="52"&&!document.getElementById("card").hidden));
  await p.locator('[data-key="indoor-visit"]').click();
  await p.waitForFunction(()=>Rooms.state().room==="gw-pottery"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("show")&&document.getElementById("rmNote").textContent.includes("마지막 세")));
  await exit();
  await enter("62","gw-library");
  await shot("library-touch");
  if((await state()).resident)assert.ok(await p.evaluate(()=>Rooms.use("talk")));
  const pad=await p.locator("#rmStick").boundingBox();
  assert.ok(pad);
  const middle=pad.x+.5*pad.width,edge=pad.y+pad.height*.22;
  const before=(await state()).avatar.z;
  await p.mouse.move(middle,edge);await p.mouse.down();
  await p.waitForFunction(z=>Rooms.state().avatar.z<z-.1,before);await p.mouse.up();
  const start=await state();
  await p.keyboard.down("w");
  await p.waitForFunction(z=>Rooms.state().avatar.z<z-.18,start.avatar.z);
  await p.keyboard.up("w");
  assert.ok(await p.evaluate(()=>Rooms.use("guide")&&Rooms.use("read")&&Rooms.use("lamps")&&Rooms.use("shade")));
  await p.keyboard.press("v");
  assert.equal((await state()).view,"third");
  if(await p.evaluate(()=>!!window.CampusAvatar?.attached))await p.waitForFunction(()=>Rooms.state().actor,null,{timeout:30000});
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  console.log("Campus outfit", (await state()).actor);
  await shot("library-actor");
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>!window.__indoor&&!Rooms.isOpen()&&__g.P.inside?.dong==="62"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>__g.exitBuilding());
  await enter("63","gw-dining");
  await p.setViewportSize({width:1100,height:760});
  await shot("student-center");
  assert.ok(await p.evaluate(()=>["tray","bibimbap","eat","return"].every(id=>Rooms.use(id))));
  await exit();
  for(const [dong,kind,next] of [
    ["54","music"],["72","law","lawstacks"],["73","culture"],
    ["200","bloom"],["303","haedong","council"],["919","commons-919"]
  ]){
    await enter(dong,"gw-"+kind);
    await shot(kind);
    if(next){
      assert.ok(await p.evaluate(()=>Rooms.use("lift")));
      await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,"gw-"+next);
      const ck=await p.evaluate(()=>Rooms.check());assert(!ck.spawnBlocked&&!ck.unreachable.length);
      assert.ok(await p.evaluate(()=>Rooms.use("lift")));
      await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,"gw-"+kind);
    }
    await exit();
  }
  await enter("49","gw-design");
  await shot("mediawall");
  assert.ok(await p.evaluate(()=>Rooms.use("wall")&&Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-printroom"&&Rooms.state().calls>0);
  assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  assert.ok(await p.evaluate(()=>["ink","print","frame"].every(id=>Rooms.use(id))));
  await shot("printroom");
  await p.evaluate(()=>Rooms.use("lift"));
  await p.waitForFunction(()=>Rooms.state().room==="gw-design"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("left")&&document.getElementById("rmNote").textContent.includes("#1")));
  await p.locator("#rmMenu").tap();
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="49"&&!document.getElementById("card").hidden));
  await p.locator('#cacts [data-key="indoor-2f"]').tap();
  await p.waitForFunction(()=>Rooms.state().room==="gw-printroom"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("frame")&&document.getElementById("rmNote").textContent.includes("견본")));
  await exit();
  await enter("71-2","gw-pool");
  await shot("pool");
  assert.ok(await p.evaluate(()=>Rooms.use("talk")&&Rooms.use("settings")&&Rooms.use("lane")));
  await p.waitForFunction(()=>document.getElementById("rmUse").textContent.includes("팔 젓기"));
  await p.keyboard.press("v");
  assert.ok(await p.evaluate(()=>Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-poolview"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="71-2"&&Rooms.state().calls<160));
  assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  assert.ok(await p.evaluate(()=>Rooms.use("lane")&&document.getElementById("rmNote").textContent.includes("완주")));
  await shot("poolview");
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="71-2"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-4f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-poolview"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-pool"&&Rooms.state().calls>0);
  await exit();
  await enter("74","gw-studio");
  await shot("studio");
  assert.ok(await p.evaluate(()=>["stage","left","stage","lift"].every(id=>Rooms.use(id))));
  await p.waitForFunction(()=>Rooms.state().room==="gw-woosuk"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="74"&&Rooms.state().calls<160));
  assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  assert.ok(await p.evaluate(()=>Rooms.use("stage")&&document.getElementById("rmNote").textContent.includes("내 영상")));
  await shot("woosuk");
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="74"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-2f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-woosuk"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("stage")&&document.getElementById("rmNote").textContent.includes("예시 영상")));
  assert.ok(await p.evaluate(()=>Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-studio"&&Rooms.state().calls>0);
  await exit();
  await enter("75-1","gw-lookout");
  const ride=async (key,id)=>{
    assert.ok(await p.evaluate(k=>Rooms.use(k),key));
    await p.waitForFunction(name=>Rooms.state().room===name&&Rooms.state().calls>0,id);
    assert.ok(await p.evaluate(()=>__indoor&&__g.P.inside?.dong==="75-1"&&Rooms.state().calls<160));
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  };
  const taste=()=>p.evaluate(()=>{
    Rooms.use("pick");Rooms.use("taste");
    return document.getElementById("rmNote").textContent;
  });
  assert.match(await taste(),/1\/3/);
  await ride("lift0","gw-foodcourt");
  assert.match(await taste(),/2\/3/);
  await ride("lift1","gw-duremidam");
  assert.match(await taste(),/세 층/);
  await shot("lookout");
  await ride("lift0","gw-lookout");
  assert.ok(await p.evaluate(()=>Rooms.use("taste")&&document.getElementById("rmNote").textContent.includes("세 층")));
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="75-1"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-5f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-duremidam"&&Rooms.state().calls>0);
  assert.match(await taste(),/1\/3/);
  await exit();
  await enter("46","gw-observatory");
  await shot("observatory");
  assert.ok(await p.evaluate(()=>Rooms.use("orbit")&&Rooms.use("target")&&Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-dome"&&Rooms.state().calls>0);
  assert.deepEqual((await p.evaluate(()=>Rooms.check())).unreachable,[]);
  await shot("dome");
  assert.ok(await p.evaluate(()=>Rooms.use("scope")&&!!document.getElementById("rmInspect")));
  assert.equal((await state()).calls,0);
  await p.waitForFunction(()=>{
    const button=document.getElementById("rmUse");
    if(button.textContent.includes("확대"))return true;
    button.click();
    return false;
  },null,{timeout:15000});
  await shot("saturn");
  await p.keyboard.press("v");
  assert.ok(await p.evaluate(()=>!document.getElementById("rmInspect")&&Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-observatory"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("journal")&&/1\/3.*토성/.test(document.getElementById("rmNote").textContent)));
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="46"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-2f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-dome"&&Rooms.state().calls>0);
  assert.ok(await p.evaluate(()=>Rooms.use("scope")));
  await exit();
  assert.equal(await p.locator("#rmInspect").count(),0);
  await enter("301","gw-slab");
  await shot("slab");
  if((await state()).resident)assert.ok(await p.evaluate(()=>Rooms.use("talk")));
  const transfer301=async room=>{
    await p.evaluate(()=>Rooms.use("lift"));
    await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,room);
    assert.ok(await p.evaluate(()=>__indoor&&__g.P.inside?.dong==="301"));
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  };
  assert.ok(await p.evaluate(()=>["A","B","C","D"].every(id=>Rooms.use(id))));
  await transfer301("gw-seminar");
  await shot("seminar");
  assert.ok(await p.evaluate(()=>["model","board","slides","seat"].every(id=>Rooms.use(id))));
  await transfer301("gw-slab");
  assert.ok(await p.evaluate(()=>Rooms.use("B")&&document.getElementById("rmNote").textContent.includes("봄")));
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="301"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-4f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-seminar"&&Rooms.state().calls>0);
  assert.equal((await state()).avatar.x,0);
  await transfer301("gw-slab");
  assert.ok(await p.evaluate(()=>Rooms.use("B")&&document.getElementById("rmNote").textContent.includes("가을")));
  await exit();
  await enter("302","gw-lecture-302");
  await shot("lecture");
  assert.ok(await p.evaluate(()=>["board","slides","seat"].every(id=>Rooms.use(id))));
  await p.keyboard.press("Escape");
  assert.ok(await p.evaluate(()=>!window.__indoor&&!__g.P.inside));
  await enter("109","gw-jahayeon");
  await shot("jahayeon");
  if((await state()).resident)assert.ok(await p.evaluate(()=>Rooms.use("talk")));
  const dine=async room=>{
    await p.evaluate(()=>Rooms.use("lift"));
    await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,room);
    const st=await state();
    assert.ok(st.avatar.x>7&&st.calls<110);
    assert.ok(await p.evaluate(()=>__indoor&&__g.P.inside?.dong==="109"));
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  };
  assert.ok(await p.evaluate(()=>Rooms.use("order")&&Rooms.use("seat")));
  await dine("gw-staffdining");
  await shot("staffdining");
  assert.ok(await p.evaluate(()=>Rooms.use("seat")&&document.getElementById("rmNote").textContent.includes("먼저")));
  assert.ok(await p.evaluate(()=>["order","order","seat","view"].every(id=>Rooms.use(id))));
  await dine("gw-jahayeon");
  assert.ok(await p.evaluate(()=>Rooms.use("seat")&&document.getElementById("rmNote").textContent.includes("다른 맛")));
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="109"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-3f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-staffdining"&&Rooms.state().calls>0);
  assert.ok((await state()).avatar.x===0);
  assert.ok(await p.evaluate(()=>Rooms.use("seat")&&document.getElementById("rmNote").textContent.includes("먼저")));
  await exit();
  await enter("71","gw-gym");
  await shot("gym");
  if((await state()).resident)assert.ok(await p.evaluate(()=>Rooms.use("talk")));
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>!window.__indoor&&!Rooms.isOpen()&&__g.P.inside?.dong==="71"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('#cacts [data-key="indoor-visit"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-gym"&&Rooms.state().calls>0);
  await exit();
  await enter("67","gw-dure");
  await shot("dure");
  assert.ok(await p.evaluate(()=>Rooms.use("lights")&&Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-rehearsal");
  assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
  assert.ok((await state()).avatar.z< -5);
  assert.ok(await p.evaluate(()=>Rooms.use("beat")&&Rooms.use("tune")&&Rooms.use("lift")));
  await p.waitForFunction(()=>Rooms.state().room==="gw-dure");
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="67"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('[data-key="indoor-3f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-rehearsal");
  assert.ok((await state()).avatar.z>6);
  await exit();
  await enter("151","gw-moa");
  await shot("gallery");
  assert.ok(await p.evaluate(()=>["lighting","sculpture","palette"].every(id=>Rooms.use(id))));
  const moaLift=async id=>{
    await p.evaluate(()=>Rooms.use("lift"));
    await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,id);
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
    assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="151"&&Rooms.state().calls<160));
    console.log(id,await state());
  };
  await moaLift("gw-moalight");
  await shot("light");
  assert.ok(await p.evaluate(()=>Rooms.use("wave")&&Rooms.use("palette")&&document.getElementById("rmNote").textContent==="보랏빛")); /*i18n-skip*/
  await moaLift("gw-moa");
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="151"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('[data-key="indoor-3f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-moalight");
  assert.ok(await p.evaluate(()=>Rooms.use("palette")&&document.getElementById("rmNote").textContent==="청록빛")); /*i18n-skip*/
  await exit();
  await enter("62-1","gw-kwanjeong");
  await shot("kwanjeong");
  assert.ok(await p.evaluate(()=>["note","reply","lamp","weather","window"].every(id=>Rooms.use(id))));
  const floor=async id=>{
    await p.evaluate(()=>Rooms.use("lift"));
    await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,id,{timeout:50000});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    assert.ok(await p.evaluate(()=>__indoor&&__g.P.inside?.dong==="62-1"&&Rooms.state().calls<160));
    assert.deepEqual((await p.evaluate(()=>Rooms.check())).unreachable,[]);
  };
  await floor("gw-studygarden");
  await shot("garden");
  assert.ok(await p.evaluate(()=>["leaves","notebook","lamps"].every(id=>Rooms.use(id))));
  await floor("gw-kwanjeong");
  assert.ok(await p.evaluate(()=>Rooms.use("reply")&&document.getElementById("rmNote").textContent.includes("다음 사람")));
  await p.evaluate(()=>document.getElementById("rmMenu").click());
  assert.ok(await p.evaluate(()=>__g.P.inside?.dong==="62-1"&&!document.getElementById("card").hidden));
  await p.evaluate(()=>document.querySelector('[data-key="indoor-2f"]').click());
  await p.waitForFunction(()=>Rooms.state().room==="gw-studygarden");
  await exit();
  for(const [dong,kind,actions] of [
    ["60","admin",["ticket","counter","guide"]],
    ["70","museum",["moon","restore","restore","restore","light"]],
    ["103","kyujanggak",["folio","seal","screen"]]
  ]){
    await enter(dong,"gw-"+kind);
    await shot(kind);
    assert.ok(await p.evaluate(a=>a.every(id=>Rooms.use(id)),actions));
    await exit();
  }
  await enter("138","gw-science-138");
  assert.ok(await p.evaluate(()=>Rooms.use("exit")));
  assert.ok(await p.evaluate(()=>!window.__indoor&&!__g.P.inside));
  await p.evaluate(()=>{Rooms.list();document.querySelector('[data-key="indoor-62"]').click();});
  await p.waitForFunction(()=>window.__indoor&&Rooms.state().room==="gw-library");
  await shot("library");
  await exit();
  assert.deepEqual(errors,[]);
  console.log("PASS: building cards, menu, activities, walking, preview, outdoor return");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// Play from the mapped intersection next to the library stairs.
// node tests/run.js tests/kwanjeong-approach.js <screenshots>
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[3]||".",url=new URL(process.argv[2]);
url.search="?server=off&gfx=low";
const shotEnabled=out!==".";
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
  const frames=[],failures=[],snapshots={};
  try{
    const p=await browser.newPage({viewport:{width:1136,height:710},deviceScaleFactor:1});
    p.setDefaultTimeout(240000);
    p.on("pageerror",e=>failures.push(e.message.slice(0,224)));
    p.on("console",m=>{if(m.type()==="error"||/THREE.WebGLProgram|\[rooms\] (?!ready)|Rooms spot|\[CLIB\] (?:tick|error)/i.test(m.text()))failures.push(m.text().slice(0,224));});
    const raf=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    async function shot(name){
      await raf();
      const status=await p.evaluate(()=>{
        const g=__g,p=g.P,room=window.__indoor?Rooms.state():null;
        const state={pos:[p.x,p.z],speed:g.speed,inside:p.inside?.dong||null};
        if(room)Object.assign(state,{room,draw:window.drawSample,notice:document.querySelector('#rmNote.show')?.textContent?.slice(0,98),action:document.querySelector("#rmUse:not([hidden])")?.innerText});
        else Object.assign(state,{cam:g.camera.position.toArray(),term:g.facing?.dong,hint:document.querySelector("#hint")?.innerText?.slice(0,65)});
        return state;
      });
      snapshots[name]=status;
      console.log(name,JSON.stringify(status.room?[status.room.room,status.room.avatar,status.draw?.tris,status.action,status.notice]:[status.pos,status.term,status.hint]));
      if(shotEnabled)await p.screenshot({path:path.join(out,name+".png")});
      return status;
    }
    if(shotEnabled)fs.mkdirSync(out,{recursive:true});
    await p.goto(url.href,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&document.getElementById("loading").hidden,null,{timeout:+(process.env.BOOT_TIMEOUT||360000)});
    await p.locator("#roleGrid button[data-role=student]").click();
    await p.waitForFunction(()=>window.__rpg?.started&&__rpg.role==="student"&&window.CentralLib?.ready&&window.Roads?.surfaceH);
    if(await p.locator("#card").isVisible())await p.keyboard.press("e");
    const data=await p.evaluate(()=>{
      const g=__g,p=g.P,b=g.BYDONG.get("62-1"),lib=CentralLib;
      const start=g.D.r[290].p[0],turn=g.D.r[290].p[1];
      // Only position the player once. Walk every metre of the approach with W.
      [p.x,p.z]=start;
      g.t=g.dayIdx()*1440+12*60;g.setFpv(true);
      const {front,glass}=lib.gate5;
      const door=g.NODES[b.door].slice(0,2);
      window.routeLog=[];window.routeOn=true;
      function trackPlayer(){
        if(!window.routeOn)return;
        const last=routeLog.at(-1);
        if(!last||Math.hypot(p.x-last[0],p.z-last[1])>1e-5)routeLog.push([p.x,p.z,g.standingHeight(p.x,p.z)]);
        requestAnimationFrame(trackPlayer);
      }
      requestAnimationFrame(trackPlayer);
      const trace=g.astar(g.nearestNode(...start),b.door).map(i=>g.NODES[i].slice(0,2));
      return {start,turn,front,glass,door,trace,blocked:g.buildingAt(p.x,p.z)?.dong||null,mode:g.speed};
    });
    snapshots.site=data;
    console.log("map",JSON.stringify(data));
    assert.equal(data.mode,1);assert.equal(data.blocked,null);
    const face=async(target,pitch=.06)=>{
      await p.evaluate(({target,pitch})=>{
        const g=__g;
        g.faceTrail(target[0]-g.P.x,target[1]-g.P.z);g.camPitch=pitch;
      },{target,pitch});
    };
    const move=async(target,left)=>{
      await face(target,-.042);
      await p.keyboard.down("w");
      try{
        await p.waitForFunction(({target,left})=>Math.hypot(__g.P.x-target[0],__g.P.z-target[1])<=left,
          {target,left},{timeout:330000,polling:"raf"});
      }finally{await p.keyboard.up("w");}
      await raf();
    };
    await face(data.front,-.285);await shot("plaza");
    await move(data.turn,.62);
    await face(data.glass,-.14);await shot("junction");
    const feet=await p.evaluate(()=>{
      const lib=window.SpecialNPC;
      if(!lib)throw Error("Missing library NPCs");
      return Object.fromEntries(["seopyeong","shasoon","seopyeong_handsome"].map(id=>{
        const a=lib.RT[id];
        if(!a)return [id,null];
        const [x,z]=a.c;const foot=a.obj.position.y;
        return [id,{x,z,foot,above:foot-__g.standingHeight(x,z),was:__g.hAt(x,z),visible:a.obj.visible,selected:a.obj===lib.talkTarget}];
      }));
    });
    console.log('visitors',JSON.stringify(feet));snapshots.feet=feet;
    await move(data.glass,1.86);
    // Continue into the recess until the door stops us.
    await face(data.glass,0);
    await p.keyboard.down("w");
    await raf();await raf();
    await p.keyboard.up("w");
    await face(data.glass,.04);const door=await shot("threshold");
    frames.push(...await p.evaluate(()=>{window.routeOn=false;return routeLog;}));
    const metrics=frames.slice(1).reduce((m,v,i)=>{
      const h=Math.hypot(v[0]-frames[i][0],v[1]-frames[i][1]),dy=v[2]-frames[i][2];
      m.metres+=h;m.vertical+=Math.max(0,dy);m.biggestStep=Math.max(m.biggestStep,Math.abs(dy));
      return m;
    },{metres:0,vertical:0,biggestStep:0});
    console.log("journey",frames.length,metrics);
    snapshots.journey=metrics;
    const separation=[.684776586,.728753064].reduce((total,n,i)=>total+(data.glass[i]-door.pos[i])*n,0);
    console.log("eye to glass",separation);
    assert.ok(separation>=.994&&separation<1.87);
    assert.equal(door.term,"62-1");assert.ok(Math.hypot(data.door[0]-data.glass[0],data.door[1]-data.glass[1])<2.3);
    assert.deepEqual(data.trace,[data.start,data.turn,data.door]);
    assert.ok(!door.hint?.includes('⭐'),'gate should have E');
    assert.ok(metrics.metres>28&&metrics.metres<33);
    assert.deepEqual(failures,[]);
    await p.keyboard.press("e");
    await p.waitForFunction(()=>__g.P.inside?.dong==="62-1"&&!document.getElementById("card").hidden);
    const opened=await shot("card");console.log("eye delta",opened.cam[1]-door.cam[1]);
    assert.ok(Math.abs(door.cam[1]-opened.cam[1])<.025);
    assert.equal(door.inside,null);

    await p.evaluate(()=>{
      const sceneType=THREE.Scene.prototype,orig=sceneType.onAfterRender;
      sceneType.onAfterRender=function(renderer,scene,cam,...rest){
        const ret=orig.call(this,renderer,scene,cam,...rest);
        if(window.drawSample||!window.__indoor)return ret;
        const mesh=this.getObjectByName("kwanjeong-8a-seats");
        if(mesh){
          const {calls,triangles:tris}=renderer.info.render,pts=new Set(),v=mesh.instanceMatrix.array;
          for(let i=0;i<mesh.count*16;i+=16)pts.add(v[i+12].toFixed(2)+","+v[i+14].toFixed(2));
          window.drawSample={calls,tris,seats:mesh.count,unique:pts.size,failed:renderer.info.programs.filter(q=>q.diagnostics?.runnable===false).length,geo:(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3};
          sceneType.onAfterRender=orig;
        }
        return ret;
      };
    });
    await p.locator('[data-key="indoor-visit"]').click();
    await p.waitForFunction(()=>window.__indoor&&window.Rooms?.state()?.room==="gw-kwanjeong");
    await p.waitForFunction(()=>window.drawSample,null,{timeout:98000});
    const open=await shot("room");
    console.log("rendered",JSON.stringify(open.draw));
    assert.equal(open.draw.seats,728);assert.equal(open.draw.unique,728);assert.equal(open.draw.failed,0);
    assert.deepEqual((await p.evaluate(()=>Rooms.check())).unreachable,[]);
    const approach=async x=>{
      await p.keyboard.down("w");
      try{await p.waitForFunction(x=>Rooms.state().avatar.x<x,x,{timeout:120000});}
      finally{await p.keyboard.up("w");}
    };
    await approach(42.17);await shot("lights");
    await p.keyboard.press("e");await shot("toggled");
    await p.keyboard.press("1");await shot("vista");
    await p.keyboard.press("2");await shot("desk");
    await p.keyboard.press("3");await shot("bag");
    await p.keyboard.press("e");await shot("read");
    assert.match(await p.locator("#rmNote").textContent(),/쉬어 가도/);
    await p.keyboard.press("e");await shot("reply");
    assert.match(await p.locator("#rmNote").textContent(),/답장을 가방/);
    await approach(39);await shot("aisle");
    await p.keyboard.press("5");
    await p.waitForFunction(()=>Rooms.state().room==="gw-studygarden");
    await shot("garden");
    if(await p.locator("#rmAngles").isVisible())await p.locator("#rmAngles").click();
    await p.locator('[data-cam="lift"]').click();
    await p.waitForFunction(()=>Rooms.state().room==="gw-kwanjeong");
    await shot("again");
    await p.locator("#rmExit").click();
    await p.waitForFunction(()=>!window.__indoor);
    const end=await shot("out");
    console.log("outdoor",JSON.stringify({door:door.pos,end:end.pos}));
    assert.equal(end.inside,null);assert.ok(Math.hypot(end.pos[0]-door.pos[0],end.pos[1]-door.pos[1])<1.51);
    assert.deepEqual(await p.evaluate(()=>__g.buildingAt(__g.P.x,__g.P.z)?.dong??null),null);
    for(const a of Object.values(feet)){assert.ok(a?.visible);assert.ok(Math.abs(a.above)<.02);}
    for(let i=0;i<2;i++)assert.ok(Math.abs(door.pos[i]-end.pos[i]-[.684776586,.728753064][i]*1.5)<.025,"step back towards the plaza");
    assert.equal(end.speed,1);
    assert.deepEqual(failures,[]);
    console.log("PASS walk through gate 5, reading hall, Heritage Lounge and back");

  }finally{
    if(shotEnabled)fs.writeFileSync(path.join(out,"measures.json"),JSON.stringify({frames,failures,snapshots},null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

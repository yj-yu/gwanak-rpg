// Walk to the Student Center before its detailed facade is ready and order lunch.
// node tests/run.js tests/student-hall.js [screenshots]
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[3]||".",url=new URL(process.argv[2]);
url.search="?server=off&gfx=low";
const shotEnabled=out!==".";
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
  const failures=[],snapshots={};
  try{
    const p=await browser.newPage({viewport:{width:1136,height:710},hasTouch:true,deviceScaleFactor:1});
    p.setDefaultTimeout(240000);
    p.on("pageerror",e=>failures.push(e.message.slice(0,224)));
    p.on("console",m=>{if(m.type()==="error"||/THREE.WebGLProgram|\[rooms\] (?!ready)|Rooms spot|\[CLIB\] (?:tick|error)/i.test(m.text()))failures.push(m.text().slice(0,224));});

    const snap=async name=>{if(shotEnabled)await p.screenshot({path:path.join(out,name+".png")});};
    if(shotEnabled)fs.mkdirSync(out,{recursive:true});
    await p.goto(url.href,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&document.getElementById("loading").hidden,null,{timeout:+(process.env.BOOT_TIMEOUT||360000)});
    await p.locator("#roleGrid button[data-role=student]").click();
    await p.waitForFunction(()=>window.__rpg?.started&&__rpg.role==="student"&&window.CentralLib?.ready&&window.Roads?.surfaceH);
    if(await p.locator("#card").isVisible())await p.keyboard.press("e");

    await p.waitForFunction(()=>window.Tour?.POS?.su?.b&&window.Move?.planWalk);
    const early=await p.evaluate(()=>({target:Tour.POS.su.b.walkEntry,loaded:!!window.ZoneArts?.ready}));
    console.log("plaza target",JSON.stringify(early));
    assert.equal(early.target?.length,2);
    await p.evaluate(()=>__g.setFpv(true));
    async function choose(from,landmark,name){
      const setup=await p.evaluate(({from,landmark})=>{
        const g=__g,t=Tour.POS[landmark],P=g.P,door=t.b?.walkEntry||g.NODES[t.b?.door];
        if(from==="plaza")[P.x,P.z]=[-12.4,287];
        g.t=g.dayIdx()*1440+720;
        const dx=(door||t.c)[0]-P.x,dz=(door||t.c)[1]-P.z;
        g.faceTrail(dx,dz);
        return {from:[P.x,P.z],direct:Math.hypot(P.x-t.c[0],P.z-t.c[1]),center:t.c,door:door?.slice(0,2)||null,dong:t.b?.dong||null,speed:g.speed};
      },{from,landmark});
      assert.equal(setup.speed,1);
      await p.keyboard.press("j");
      const pp=p.locator("#tour-pp");
      await pp.locator('[data-tab="stamps"]').click({timeout:175000});
      const detail=pp.locator('[data-lm="'+landmark+'"]');
      await detail.click();
      const btn=pp.locator('[data-walk="'+landmark+'"]');
      await btn.waitFor();
      const label=await btn.innerText();
      console.log("detail",name,label,JSON.stringify(setup));
      await snap(name+"-detail");
      await btn.evaluate(b=>{
        const p=__g.P;
        // Read synchronously before the first frame consumes any waypoints.
        b.addEventListener("click",()=>{
          const path=[[p.x,p.z],p.mt,...p.route].filter(Boolean);
          let length=0;
          for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
          window.walkStart={length,path,inside:p.inside?.dong||null,goal:p.mtB?.dong||null};
        },{once:true});
      });
      await btn.click();
      const walk=await p.evaluate(()=>window.walkStart);
      console.log("walking to",name,walk.length,JSON.stringify(walk.path.slice(-3)));
      assert.ok(await pp.isHidden());
      snapshots[name]={...setup,label,...walk};
      return snapshots[name];
    }
    const data=await choose("plaza","su","plaza");
    await p.waitForFunction(()=>!__g.P.mt,null,{timeout:650000});
    const final=await p.evaluate(()=>({at:[__g.P.x,__g.P.z],hint:document.getElementById("hint")?.textContent?.slice(0,66),building:__g.facing?.dong||null,speed:__g.speed}));
    console.log("arrival",JSON.stringify(final));
    await snap("at-door");
    snapshots.final=final;
    assert.deepEqual(data.path.at(-1),data.door);assert.deepEqual(data.door,early.target);
    assert.ok(data.label.includes(Math.round(data.length)+"m"));
    const observed=await p.evaluate(()=>{
      const g=__g,b=g.SU,a=b.p[4],c=b.p[5],L=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const [u,v]=[(c[0]-a[0])/L,(c[1]-a[1])/L],t=1-(4-.43*1.5)/Math.round(L/3.6);
      const x=a[0]+t*u*L+1.22*v,z=a[1]+t*v*L-1.22*u;
      return {x,z,offset:-(g.P.x-x)*v+(g.P.z-z)*u,range:Math.hypot(g.P.x-x,g.P.z-z),
        blocked:g.buildingAt(g.P.x,g.P.z)?.dong,door:b.door,oldEntry:g.NODES[b.door],atDoor:__g.facing?.dong};
    });snapshots.entry=observed;console.log("glass",JSON.stringify(observed));
    assert.ok(observed.range<1.48&&observed.offset>0,"on the approach to the active entrance");
    assert.ok(!observed.blocked);
    assert.equal(final.speed,1);assert.equal(final.building,"63");
    await p.keyboard.press("e");await p.waitForFunction(()=>!document.getElementById("card").hidden,null,{timeout:166000});
    if(!await p.evaluate(()=>!!__g.P.inside)){
      await snap("arrived-dialog");
      console.log("overlap",await p.locator("#cwho").innerText(),await p.locator("#cacts").innerText().then(t=>t.slice(-115)));
      const target=p.locator("[data-key='arrived-entrance']");
      await target.waitFor({state:"visible",timeout:160000});
      await p.setViewportSize({width:320,height:568});
      await target.scrollIntoViewIfNeeded();
      await snap("phone");
      const b=await target.boundingBox();
      console.log("entry",b);
      assert.ok(b&&b.x>=0&&b.x+b.width<=320&&b.y>=0&&b.y+b.height<=568);
      await target.tap();await p.setViewportSize({width:1136,height:710});
    }
    const card=await p.evaluate(()=>[__g.P.inside?.dong,document.getElementById("cwho").textContent,Array.from(document.querySelectorAll("#cacts > button"),b=>[b.dataset.key,b.innerText])]);
    console.log("card",JSON.stringify(card).slice(0,247));await snap("student-center");assert.equal(card[0],"63");
    const facts=await p.locator("#cbody .bfacts").innerText();
    console.log("en",facts.includes("Student Center"),facts.includes("Health Service Center"));
    assert.ok(facts.includes("Student Center")&&!facts.includes("Health Service Center"));
    await p.locator('[data-key="indoor-visit"]').click();
    await p.waitForFunction(()=>window.__indoor&&window.Rooms?.state().room==="gw-dining"&&Rooms.state().calls>0);
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
    console.log('indoor',JSON.stringify(await p.evaluate(()=>Rooms.state())).slice(0,235));
    const ready=async (k,t,shot)=>{
      await p.keyboard.press(k);
      await p.waitForFunction(q=>document.getElementById("rmStop").hidden&&document.getElementById("rmUse").innerText.includes(q),t);
      if(shot)await snap(shot);
      await p.keyboard.press("e");
      console.log("service",k,await p.locator("#rmNote").innerText());
    };
    await snap("hall");await ready("2","식판 받기","tray");
    await ready("3","비빔밥","menu");await ready("5","63번","served");
    await snap("finished");await ready("6","식기 반납","return");
    assert.match(await p.locator("#rmNote").textContent(),/반납대/);
    await p.keyboard.press("Escape");await p.waitForFunction(()=>!window.__indoor);
    await snap("exit");
    const end=await p.evaluate(()=>({pos:[__g.P.x,__g.P.z],inside:__g.P.inside?.dong??null,speed:__g.speed,blocked:__g.buildingAt(__g.P.x,__g.P.z)?.dong??null}));
    snapshots.exit=end;console.log("exit",JSON.stringify(end));assert.equal(end.inside,null);
    assert.equal(end.blocked,null);assert.equal(end.speed,1);
    assert.deepEqual(failures,[]);
    console.log("PASS student center via passport, cafeteria, bibimbap, tray return and exit");
  }finally{
    if(shotEnabled)fs.writeFileSync(path.join(out,"measures.json"),JSON.stringify({failures,snapshots},null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

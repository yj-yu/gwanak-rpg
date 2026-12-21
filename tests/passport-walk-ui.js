// Check the real passport walk through Building 60 and into the Main Library.
// node tests/run.js tests/passport-walk-ui.js [screenshots]
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[3]||".",url=new URL(process.argv[2]);
// Show the same choices a player gets. In WebDriver, campus-life.js
// otherwise picks its first answer silently and never opens the prompt.
url.search="?server=off&gfx=low&clife=1";
const shotEnabled=out!==".";
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
  const failures=[],snapshots={};
  try{
    const p=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1});
    p.setDefaultTimeout(240000);
    p.on("pageerror",e=>failures.push(e.message.slice(0,224)));
    p.on("console",m=>{if(m.type()==="error"||/THREE.WebGLProgram|\[rooms\] (?!ready)|Rooms spot|\[CLIB\] (?:tick|error)/i.test(m.text()))failures.push(m.text().slice(0,224));});

    const snap=async name=>{if(shotEnabled)await p.screenshot({path:path.join(out,name+".png")});};
    if(shotEnabled)fs.mkdirSync(out,{recursive:true});
    const requests=[];
    p.on("request",q=>requests.push(new URL(q.url()).pathname));
    await p.goto(url.href,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&document.getElementById("loading").hidden,null,{timeout:+(process.env.BOOT_TIMEOUT||360000)});
    await p.locator("#roleGrid button[data-role=student]").click();
    await p.waitForFunction(()=>window.__rpg?.started&&__rpg.role==="student"&&window.CentralLib?.ready&&window.Roads?.surfaceH);
    if(await p.locator("#card").isVisible())await p.keyboard.press("e");

    await p.waitForFunction(()=>window.Tour?.POS?.kjgarden&&window.Move?.planWalk);
    await p.evaluate(()=>__g.setFpv(true));
    async function choose(from,landmark,name){
      const setup=await p.evaluate(({from,landmark})=>{
        const g=__g,t=Tour.POS[landmark],P=g.P,door=g.walkEntry(t.b,t.c,t.r);
        if(from==="plaza")[P.x,P.z]=[-3.3,221.9];
        g.t=g.dayIdx()*1440+720;
        const dx=(door||t.c)[0]-P.x,dz=(door||t.c)[1]-P.z;
        g.faceTrail(dx,dz);
        return {from:[P.x,P.z],direct:Math.hypot(P.x-t.c[0],P.z-t.c[1]),center:t.c,door:door?.slice(0,2)||null,dong:t.b?.dong||null,speed:g.speed};
      },{from,landmark});
      assert.equal(setup.speed,1);
      await p.keyboard.press("j");
      const pp=p.locator("#tour-pp");
      await pp.locator('[data-tab="stamps"]').click({timeout:195000});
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
          if(b.dataset.walk!=="lib")return;
          // Low frame rates can give two simulation steps per rendered
          // frame. Record both substeps including the uphill adjustment.
          const descriptor=Object.getOwnPropertyDescriptor(p,"z");
          let z=p.z,x=p.x,travel=0,n=0,i=1;
          Object.defineProperty(p,"z",{
            configurable:true,enumerable:descriptor.enumerable,
            get:()=>z,
            set(v){
              travel+=Math.hypot(p.x-x,v-z);n++;z=v;x=p.x;
              if(path[i]&&Math.hypot(x-path[i][0],z-path[i][1])<1e-5)i++;
            }
          });
          window.stopMeasure=()=>{
            Object.defineProperty(p,"z",{...descriptor,value:z});
            return {travel,n,targets:i-1};
          };
        },{once:true});
      });
      await btn.click();
      const walk=await p.evaluate(()=>window.walkStart);
      console.log("walking to",name,walk.length,JSON.stringify(walk.path.slice(-3)));
      assert.ok(await pp.isHidden());
      snapshots[name]={...setup,label,...walk};
      return snapshots[name];
    }
    const across=await choose("start","kjgarden","start");
    await p.keyboard.down("w");
    try{await p.waitForFunction(()=>!__g.P.mt);}finally{await p.keyboard.up("w");}
    const data=await choose("plaza","lib","plaza");
    assert(Math.abs(data.length-93.019)<.1,"straight through the piloti");
    await p.evaluate(()=>{
      const {P,buildingAt}=__g;
      window.legLog=[];
      let goal=P.mt,last=window.walkStart.path[0],distance=0,stopped=0;
      function trace(){
        const d=Math.hypot(P.x-last[0],P.z-last[1]);
        distance+=d;last=[P.x,P.z];stopped=d<.0001?stopped+1:0;
        if(goal!==P.mt||!P.mt||stopped===70){
          goal=P.mt;
          legLog.push({pos:last,goal,distance,wall:buildingAt(...last)?.dong||null,stopped});
        }
        if(P.mt&&stopped<90)requestAnimationFrame(trace);
      }
      trace();
    });
    for(let i=1;i<=4;i++){
      await p.waitForFunction(i=>!__g.P.mt||legLog.length>=i||legLog.at(-1)?.stopped>=70,i,{timeout:880000});
      const leg=await p.evaluate(()=>({move:!!__g.P.mt,entries:legLog}));
      console.log("stage",i,leg.move,JSON.stringify(leg.entries.at(-1)));
      await snap("segment-"+i);
      if(!leg.move)break;
      assert.ok(leg.entries.at(-1)?.stopped<70,"stopped at an obstacle");
    }
    await p.waitForFunction(()=>!__g.P.mt,null,{timeout:1280000});
    snapshots.legs=await p.evaluate(()=>legLog);
    snapshots.ground=await p.evaluate(()=>window.stopMeasure());
    console.log("walked",JSON.stringify(snapshots.ground),"frame chords",snapshots.legs.at(-1).distance);
    const final=await p.evaluate(()=>({at:[__g.P.x,__g.P.z],hint:document.getElementById("hint")?.textContent?.slice(0,66),building:__g.facing?.dong||null,speed:__g.speed}));
    console.log("arrival",JSON.stringify(final));
    await snap("at-door");
    snapshots.final=final;
    function check(o){
      const m=o.label.match(/([0-9]+)\s*m\b/i);
      assert.ok(m,"walking label in metres");
      assert.equal(+m[1],Math.round(o.length),"label matches planned path");
      assert.deepEqual(o.path.at(-1),o.door??o.center);
      assert.equal(o.goal,o.dong);
    }
    check(across);check(data);
    assert.equal(final.speed,1);
    assert.equal(final.building,"62");
    assert.ok(Math.hypot(final.at[0]-data.door[0],final.at[1]-data.door[1])<.01);
    assert.equal(snapshots.ground.targets,data.path.length-1);
    assert.ok(Math.abs(data.length-snapshots.ground.travel)<.01);
    await p.keyboard.press("e");
    await p.waitForFunction(()=>!document.getElementById("card").hidden,null,{timeout:162000});
    if(!await p.evaluate(()=>!!__g.P.inside)){
      console.log("other",await p.locator("#cwho").innerText(),(await p.locator("#cacts").innerText()).slice(0,108));
      await snap("event");
      const choose=p.locator("[data-key='arrived-entrance']");
      assert.equal(await choose.count(),1);await choose.click();
    }
    await p.waitForFunction(()=>__g.P.inside?.dong==="62",null,{timeout:162000});
    await snap("card");
    const art=()=>requests.filter(s=>s.endsWith("/room-mediahall.js")).length;
    assert.equal(art(),0);
    await p.locator('[data-key="indoor-1f"]').click();
    await p.waitForFunction(()=>window.Rooms?.state().room==="gw-mediahall"&&Rooms.state().calls>0);
    assert.equal(art(),1);
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
    await p.keyboard.press("1");
    await p.waitForFunction(()=>!document.getElementById("rmUse").hidden&&
      document.getElementById("rmUse").textContent.includes("다음 작품")&&document.getElementById("rmStop").hidden);
    await snap("media");
    await p.keyboard.press("e");
    await p.waitForFunction(()=>document.getElementById("rmNote").textContent.includes("관악의 능선"));
    await snap("changed");
    await p.keyboard.press("Escape");
    await p.waitForFunction(()=>!window.__indoor);
    assert.equal(await p.evaluate(()=>__g.speed),1);
    assert.ok(snapshots.legs.every(e=>!e.wall&&e.stopped<70));
    assert.deepEqual(failures,[]);
    console.log("PASS measured passport walk via #60 to #62 media wall");
  }finally{
    if(shotEnabled)fs.writeFileSync(path.join(out,"measures.json"),JSON.stringify({failures,snapshots},null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

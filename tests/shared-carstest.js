// Run against an isolated local server: node tests/shared-carstest.js http://localhost:8787 [--mobile-passenger]
const path=require("node:path"),fs=require("node:fs");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const mobilePassenger=process.argv.includes("--mobile-passenger");
const base=process.argv.slice(2).find(arg=>!arg.startsWith("--"))||"http://localhost:8787";
const ws=base.replace(/^http/,"ws"),url=base+"/index.html?role=student&mode=multi&gfx=low&tut=0&server="+encodeURIComponent(ws);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows"]});
  const errors=[],suffix=Date.now().toString(36);
  try{
    async function player(label){
      const phone=mobilePassenger&&label==="B";
      const ctx=await browser.newContext(phone?{viewport:{width:412,height:846},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:""}));
      const p=await ctx.newPage();
      p.on("pageerror",e=>errors.push(label+": "+e.message));
      p.on("console",m=>{if(m.type()==="warning"&&m.text().startsWith("net "))errors.push(m.text());});
      await p.goto(url,{waitUntil:"commit"});
      await p.waitForFunction(()=>window.__net?.status()==="guest"&&window.Vehicles&&window.Roads?.ready&&window.__rpg?.started,null,{timeout:180000});
      await p.evaluate(()=>{__g.renderer.setPixelRatio(.75);__g.closeCard();__net.openLobby();});
      await p.locator("#net-name").fill(label+suffix);
      await p.locator("#net-pin").fill("3579");await p.locator("#net-make").click();
      await p.waitForFunction(()=>__net.rides.enabled(),null,{timeout:45000});
      await p.evaluate(()=>{__g.closeCard();__g.P.x=138;__g.P.z=358;});
      console.log(label,"connected");
      return p;
    }
    const [a,b]=await Promise.all([player("A"),player("B")]);
    const wait=async(p,fn,arg)=>{
      try{await p.waitForFunction(fn,arg,{timeout:35000,polling:100});}
      catch(error){console.error(String(fn),arg,await p.evaluate(()=>({state:Vehicles.state(),near:Vehicles.nearby()?.id,rpg:__rpg.role,p:[__g.P.x,__g.P.z],inside:__g.P.inside?.label,paused:__g.paused,card:document.getElementById("cttl")?.textContent,visible:[...document.querySelectorAll("#card,#net-lobby")].map(x=>[x.id,x.hidden]),shared:__net.rides.cars()})));throw error;}
    };
    const idA=await a.evaluate(()=>__net.me().id),idB=await b.evaluate(()=>__net.me().id);
    await wait(a,()=>[...CampusCars.parked(138,358,65)].length>0);
    const target=await a.evaluate(()=>{
      const g=__g,P=g.P;
      for(const c of CampusCars.parked(138,358,65))for(const side of [1,-1]){
        P.x=c.x+side*1.9*Math.cos(c.ry);P.z=c.z-side*1.9*Math.sin(c.ry);
        if(g.walkable(P.x,P.z)&&Vehicles.nearby()===c)return {id:c.id,x:P.x,z:P.z};
      }
      throw new Error("No accessible door");
    });
    const atDoor=(p,position)=>p.evaluate(q=>{__g.P.mt=null;__g.P.route=[];__g.P.x=q.x;__g.P.z=q.z;},position);
    const press=(p,key)=>p.keyboard.press(key);
    console.log("Target",target);await Promise.all([atDoor(a,target),atDoor(b,target)]);
    await wait(a,id=>Vehicles.nearby()?.id===id,target.id);
    await press(a,"e");
    await wait(a,()=>Vehicles.state().role==="driver");
    await wait(b,({id,driver})=>__net.rides.get(id)?.driver===driver,{id:target.id,driver:idA});
    await wait(b,id=>Vehicles.nearby()?.id===id,target.id);
    if(mobilePassenger){
      await wait(b,()=>document.body.classList.contains("phone")&&matchMedia("(pointer: coarse)").matches);
      await b.locator("#vh-passenger").filter({hasText:"동승하기"}).tap();
    }else await press(b,"Shift+e");
    await wait(b,()=>Vehicles.state().role==="passenger");
    await wait(a,id=>__net.rides.mine().car.passengers.includes(id),idB);
    console.log("Both clients see the same driver and passenger");
    if(mobilePassenger){
      await b.locator("#hx-main").filter({hasText:"내리기"}).waitFor({state:"visible"});
      assert.equal(await b.locator("#mob-brake").isVisible(),false,"Passengers cannot brake the driver's car");
    }
    for(const client of [a,b])assert.equal(await client.evaluate(id=>{
      const original=CampusCars.resolve(id);
      const mesh=original?.lease?.mesh;CampusCars.reset();return original?.held&&mesh?.parent===__g.scene;
    },target.id),true,"Restoring a save must retain the shared campus car body");
    if(process.env.SHOTS){
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      for(const p of [a,b])await p.evaluate(()=>{
        const c=__net.rides.mine().car,g=__g;
        g.camDist=9.5;g.camPitch=.38;g.camYaw=c.yaw+Math.PI*.79;
      });
      for(const p of [a,b])await p.keyboard.press("h");
      await Promise.all([a,b].map(p=>p.waitForFunction(()=>!document.querySelector(".cl-banner"),null,{timeout:45000})));
      await Promise.all([a,b].map(p=>p.waitForTimeout(1900)));
      await Promise.all([[a,"driver"],[b,"passenger"]].map(([page,role])=>page.screenshot({path:path.join(process.env.SHOTS,role+".png")})));
      for(const p of [a,b])await p.keyboard.press("h");
    }
    const start=await a.evaluate(()=>({x:__g.P.x,z:__g.P.z}));
    await a.keyboard.down("w");
    try{await wait(a,s=>Math.hypot(__g.P.x-s.x,__g.P.z-s.z)>1.1,start);}
    finally{await a.keyboard.up("w");}
    await a.keyboard.down("Space");
    try{await wait(a,()=>Math.abs(Vehicles.state().v)<.12);}
    finally{await a.keyboard.up("Space");}
    const stopped=await a.evaluate(()=>({x:__g.P.x,z:__g.P.z}));
    await wait(b,pos=>Math.hypot(__g.P.x-pos.x,__g.P.z-pos.z)<.4,stopped);
    if(mobilePassenger)await b.locator("#hx-main").filter({hasText:"내리기"}).tap();
    else await press(b,"e");
    await wait(b,()=>!Vehicles.riding());
    await wait(b,id=>Vehicles.nearby()?.id===id,target.id);
    if(mobilePassenger)await b.locator("#hx-main").filter({hasText:"탈취"}).tap();
    else await press(b,"e");
    await wait(b,()=>Vehicles.state().role==="driver");
    if(mobilePassenger){
      await b.locator("#mob-brake").waitFor({state:"visible"});
      console.log("Phone taps Ride along, Exit and Take vehicle; brake appears only in the driver seat");
    }
    await wait(a,id=>!Vehicles.riding()&&__net.rides.cars().some(c=>c.driver===id),idB);
    assert.equal(await a.evaluate(()=>__g.P.obj.visible||Vehicles.pulling(__g.P.obj)),true);
    console.log("Passenger follows motion and takes the driver's seat after exiting");
    await b.context().close();
    await wait(a,id=>!__net.rides.get(id)?.driver&&!__net.rides.get(id)?.passengers.length,target.id);
    await wait(a,()=>!Vehicles.pulling(__g.P.obj));
    await a.evaluate(id=>{
      const car=__net.rides.get(id),p=__g.P;
      for(const side of [-1,1])for(const radius of [1.6,1.1,2.2]){
        p.x=car.x+side*radius*Math.cos(car.yaw);p.z=car.z-side*radius*Math.sin(car.yaw);
        if(Vehicles.nearby()?.id===id)return;
      }
      throw new Error("No clear approach after disconnect");
    },target.id);
    await wait(a,id=>Vehicles.nearby()?.id===id,target.id);await press(a,"e");
    await wait(a,()=>Vehicles.state().role==="driver");await press(a,"e");await wait(a,()=>!Vehicles.riding());
    assert.deepEqual(errors,[]);
    console.log("Disconnect released the driver seat and the parked car can be boarded again");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

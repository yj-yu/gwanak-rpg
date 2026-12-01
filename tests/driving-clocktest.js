// node tests/run.js tests/driving-clocktest.js [screenshot-directory]
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");

(async()=>{
  const args=process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser=await chromium.launch({args});
  const output=process.argv[3]&&process.argv[3]!=='.'&&process.argv[3];
  if(output)fs.mkdirSync(output,{recursive:true});
  try{
    let page=await browser.newPage({viewport:{width:1100,height:800}});
    const errors=[];
    async function start(){
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto(process.argv[2]+"?role=student&server=off&gfx=low&tut=0",{waitUntil:"commit"});
      await page.waitForFunction(()=>document.getElementById("loading")?.hidden&&window.__rpg?.started&&window.Roads?.ready&&document.getElementById("vh-btn")&&window.Move,null,{timeout:180000});
      if(!output)await page.evaluate(()=>__g.renderer.setPixelRatio(.5));
      await page.evaluate(()=>{
        __g.closeCard();
        // Read movement after real game frames. The game's 100 ms frame cap prevents
        // a software renderer's occasional slow frame from being counted as travel time.
        window.watchDriveMotion=(duration)=>new Promise(resolve=>requestAnimationFrame(start=>{
          const g=__g,initial=Vehicles.state();
          let last=start,elapsed=0,dist=0,x=g.P.x,z=g.P.z,t=g.t;
          function sample(now){
            elapsed+=Math.min(.1,(now-last)/1000);last=now;
            dist+=Math.hypot(g.P.x-x,g.P.z-z);x=g.P.x;z=g.P.z;
            if(elapsed<duration){requestAnimationFrame(sample);return;}
            const current=Vehicles.state();
            resolve({distance:dist,seconds:elapsed,rate:dist/elapsed,minutes:g.t-t,
              fromSpeed:initial.v,toSpeed:current.v,clock:g.speed});
          }
          requestAnimationFrame(sample);
        }));
      });
    }
    await start();
    async function setClock(speed){
      for(let i=0;i<12;i++){
        const current=await page.evaluate(()=>__g.speed);
        if(current===speed)return;
        await page.keyboard.press(current<speed?"]":"[");
      }
      assert.equal(await page.evaluate(()=>__g.speed),speed);
    }
    async function walk(run){
      // The main stadium provides a straight, level stretch for both comparisons.
      await page.evaluate(()=>{
        const g=__g;g.P.x=-57;g.P.z=-341;g.P.mt=null;g.P.mtB=null;g.P.route=[];g.camYaw=2.53;
      });
      if(run)await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      const sample=await page.evaluate(()=>watchDriveMotion(.46));
      await page.keyboard.up("w");
      if(run)await page.keyboard.up("Shift");
      return sample;
    }
    const result={};
    for(const speed of [1,8,.25]){
      await setClock(speed);
      result[speed]={walk:await walk(false),run:await walk(true)};
    }
    console.log("Walking and running",JSON.stringify(result));
    for(const action of ["walk","run"]){
      const a=result[1][action];
      for(const speed of [.25,8]){
        const b=result[speed][action];
        assert.ok(a.rate>4&&Math.abs(a.rate/b.rate-1)<.085,action+" speed changed with the clock "+JSON.stringify({a,b}));
        assert.ok(Math.abs(b.minutes/b.seconds/(a.minutes/a.seconds)-speed)<.05,"Clock rate failed to change");
      }
    }
    assert.ok(result[1].run.rate>1.4*result[1].walk.rate,"Shift should run");
    await page.keyboard.press("0");
    const paused=await walk(false);
    assert.ok(paused.distance<.05&&paused.minutes===0,"Pause should still freeze movement and the clock");
    await page.keyboard.press("0");
    async function approachParked(touch=false){
      // Start in the library lot. Pick an actual loaded car with an open driver-side
      // approach, a clear first few metres straight ahead and reasonably level paving.
      await page.evaluate(()=>{
        const g=__g;g.P.x=138;g.P.z=358;g.P.mt=null;g.P.route=[];g.camDist=10;g.camPitch=.3;
      });
      await page.waitForFunction(()=>window.CampusCars&&[...CampusCars.parked(138,358,220)].length>0,null,{timeout:90000});
      const target=await page.evaluate(()=>{
        const g=__g,cars=[...CampusCars.parked(138,358,220)],options=[];
        for(const c of cars){
          if(Math.abs((c.y??0)-g.standingHeight(c.x,c.z))>1.5)continue;
          const fx=Math.sin(c.ry),fz=Math.cos(c.ry),nx=fz,nz=-fx;
          const hill=Math.abs(g.standingHeight(c.x+fx*8,c.z+fz*8)-g.standingHeight(c.x,c.z))/8;
          for(const side of [-1,1]){
            const x=c.x+nx*4.8*side,z=c.z+nz*4.8*side;
            if(g.buildingAt(x,z)||g.buildingAt(c.x+fx*9,c.z+fz*9))continue;
            const others=cars.filter(o=>o!==c&&Math.hypot(o.x-c.x,o.z-c.z)>.1);
            const clearance=Math.min(12,...others.map(o=>Math.min(Math.hypot(x-o.x,z-o.z),
              Math.hypot(c.x+fx*6-o.x,c.z+fz*6-o.z))));
            options.push({x,z,fx:nx*side,fz:nz*side,cx:c.x,cz:c.z,score:clearance-30*hill-.002*Math.hypot(c.x-138,c.z-358)});
          }
        }
        options.sort((a,b)=>b.score-a.score);
        if(!options.length)throw new Error("No approachable cars loaded in the library lots");
        const p=options[0];g.P.x=p.x;g.P.z=p.z;g.camYaw=Math.atan2(p.fx,p.fz);return p;
      });
      if(touch){
        // Place the mobile avatar at the same side door. Boarding, acceleration,
        // braking and exit below all use genuine touch events.
        await page.evaluate(t=>{__g.P.x=t.cx+t.fx*1.8;__g.P.z=t.cz+t.fz*1.8;},target);
      }else{
        await page.keyboard.down("w");
        try{await page.waitForFunction(t=>{
          const p=__g.P;return Vehicles.nearby()?.source==="parked"&&Math.hypot(p.x-t.cx,p.z-t.cz)<2.4;
        },target,{polling:"raf",timeout:15000});}
        finally{await page.keyboard.up("w");}
      }
      await page.waitForFunction(()=>Vehicles.nearby()?.source==="parked"&&document.querySelector("#hint")?.dataset.vehicleAction,null,{timeout:8000});
      return target;
    }
    await setClock(1);
    const owned=await page.evaluate(()=>Vehicles.owned());
    await approachParked();
    if(output){
      await page.waitForFunction(()=>!document.querySelector("#tour-stamp:not([hidden])"),null,{timeout:20000});
      await page.screenshot({path:path.join(output,"campus-car-door.png")});
    }
    await page.keyboard.press("e");
    await page.waitForFunction(()=>Vehicles.driving()&&Vehicles.state().source==="parked");
    const trials=[];
    for(const speed of [1,8]){
      await setClock(speed);
      await page.keyboard.down("w");
      const s=await page.evaluate(()=>watchDriveMotion(.72));
      await page.keyboard.up("w");
      trials.push(s);

      await page.keyboard.down("Space");
      try{await page.waitForFunction(()=>Math.abs(Vehicles.state().v)<.45,null,{timeout:5000});}
      finally{await page.keyboard.up("Space");}
      assert.ok(await page.evaluate(()=>Vehicles.driving()),"Handbrake should keep the player in the car");
    }
    console.log("Parked car acceleration",JSON.stringify(trials));
    const acceleration=s=>(s.toSpeed-s.fromSpeed)/s.seconds;
    const fromRest=s=>(s.distance-s.fromSpeed*s.seconds)/(s.seconds*s.seconds);
    assert.ok(trials.every(s=>s.distance>.45&&acceleration(s)>.8),"Car must actually travel "+JSON.stringify(trials));
    assert.ok(Math.abs(acceleration(trials[1])/acceleration(trials[0])-1)<.2&&Math.abs(fromRest(trials[1])/fromRest(trials[0])-1)<.25,
      "Car speed or distance scales with clock "+JSON.stringify(trials));
    await page.keyboard.press("e");
    await page.waitForFunction(()=>!Vehicles.driving());
    assert.deepEqual(await page.evaluate(()=>Vehicles.owned()),owned,"Boarding a campus car must preserve inventory");

    // Stand at a real traffic car's door and take that same vehicle with E.
    await setClock(1);
    await page.evaluate(()=>{
      const t=ASSETS.traffic.find(v=>v.o.visible&&v.lane<3);
      if(!t)throw new Error("No active campus road traffic");
      const o=t.o,g=__g;g.P.x=o.position.x+Math.cos(o.rotation.y)*1.65;
      g.P.z=o.position.z-Math.sin(o.rotation.y)*1.65;g.P.mt=null;g.P.route=[];
    });
    await page.keyboard.press("e");
    assert.ok(await page.evaluate(()=>Vehicles.state().source==="traffic"&&Vehicles.driving()),"E should take the nearby road car");
    if(output){
      await page.keyboard.press("h");
      await page.keyboard.down("w");
      try{
        await page.waitForFunction(()=>Vehicles.state().v>2,null,{timeout:8000});
        await page.screenshot({path:path.join(output,"campus-car-driving.png")});
      }finally{await page.keyboard.up("w");}
      await page.keyboard.press("h");
    }
    await page.keyboard.press("v");
    await page.waitForFunction(()=>!Vehicles.driving());
    await page.close();
    page=await browser.newPage({viewport:{width:412,height:846},hasTouch:true,isMobile:true});
    await start();await approachParked(true);
    await page.locator("#hx-main").tap();
    await page.waitForFunction(()=>Vehicles.state().source==="parked"&&Vehicles.driving());
    const touch=await page.context().newCDPSession(page);
    const stick=await page.locator("#joy").boundingBox();
    const thumb={id:1,x:stick.x+stick.width/2,y:stick.y+stick.height/2};
    const gas={...thumb,y:stick.y+stick.height*.10};
    await page.locator("#mob-brake").waitFor({state:"visible"});
    const button=await page.locator("#mob-brake").boundingBox();
    const pedal={id:2,x:button.x+button.width/2,y:button.y+button.height/2};
    try{
      await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[thumb]});
      await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[gas]});
      await page.waitForFunction(()=>Vehicles.state().v>2,null,{timeout:7000});
      await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[gas,pedal]});
      await page.waitForFunction(()=>Math.abs(Vehicles.state().v)<.45,null,{timeout:5000});
    }finally{await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
    assert.ok(await page.evaluate(()=>Vehicles.driving()),"Mobile handbrake must not exit the car");
    await page.locator("#hx-main").tap();
    await page.waitForFunction(()=>!Vehicles.driving());
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

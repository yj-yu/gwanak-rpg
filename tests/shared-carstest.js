// Run against an isolated local server: node tests/shared-carstest.js http://localhost:8787 [--mobile-passenger | --moving-exit | --coast]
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
      if(process.env.SHOTS&&process.argv.includes("--pursuit")){
        // Keep photography on the same daylight clock on both independent accounts.
        await ctx.route("**/net.js*",async route=>{
          const res=await route.fetch();
          await route.fulfill({response:res,body:(await res.text()).replace("tod = worldMin() % 1440","tod = 720")});
        });
      }
      const p=await ctx.newPage();
      const cold=process.argv.includes("--cold-rides")&&label==="A";
      let attempts=0,release;
      if(cold){
        const gate=new Promise(resolve=>{release=resolve;});
        await ctx.route("**/net-rides.js",async route=>{
          if(++attempts===1)return route.abort("failed");
          await gate;await route.continue();
        });
      }
      p.on("pageerror",e=>errors.push(label+": "+e.message));
      p.on("console",m=>{if(m.type()==="warning"&&m.text().startsWith("net "))errors.push(m.text());});
      await p.goto(url,{waitUntil:"commit"});
      await p.waitForFunction(()=>window.__net?.status()==="guest"&&window.Vehicles&&window.Roads?.ready&&window.__rpg?.started,null,{timeout:180000});
      if(cold){
        assert.equal(attempts,0,"The guest screen must not fetch the shared vehicle implementation");
        assert(await p.evaluate(()=>!__net.rides.enabled()&&!__net.rides.mine()&&!__net.rides.cars().length));
      }
      await p.evaluate(()=>{__g.renderer.setPixelRatio(.75);__g.closeCard();__net.openLobby();});
      await p.locator("#net-name").fill(label+suffix);
      await p.locator("#net-pin").fill("3579");await p.locator("#net-make").click();
      if(cold){
        const original=await p.evaluate(()=>__net.channel());
        const second=original===1?2:1;
        await p.waitForFunction(()=>__net.status()==="online"&&!__net.rides.enabled());
        await p.evaluate(ch=>__net.switchChannel(ch),second);
        await p.waitForFunction(ch=>__net.channel()===ch&&__net.status()==="online"&&!__net.rides.enabled(),second);
        release();
        await p.waitForFunction(()=>__net.rides.enabled(),null,{timeout:45000});
        assert.equal(attempts,2,"One retry loaded the channel after switching sockets");
        await p.evaluate(ch=>__net.switchChannel(ch),original);
        await p.waitForFunction(ch=>__net.channel()===ch&&__net.rides.enabled(),original);
        assert.equal(attempts,2,"Reconnect must reuse the downloaded module");
      }
      await p.waitForFunction(()=>__net.rides.enabled(),null,{timeout:45000});
      await p.evaluate(()=>{__g.closeCard();__g.P.x=138;__g.P.z=358;});
      console.log(label,"connected");
      return p;
    }
    const [a,b]=await Promise.all([player("A"),player("B")]);
    const wait=async(p,fn,arg)=>{
      try{await p.waitForFunction(fn,arg,{timeout:35000,polling:100});}
      catch(error){console.error(String(fn),arg,await p.evaluate(()=>({status:__net.status(),net:__net.rides.enabled(),state:Vehicles.state(),near:Vehicles.nearby()?.id,rpg:__rpg.role,p:[__g.P.x,__g.P.z],inside:__g.P.inside?.label,paused:__g.paused,card:document.getElementById("cttl")?.textContent,visible:[...document.querySelectorAll("#card,#net-lobby")].map(x=>[x.id,x.hidden]),shared:__net.rides.cars()})));throw error;}
    };
    if(process.argv.includes("--pursuit")){
      // A test server on a rare fleet hour can also exercise the flying two-seater.
      await wait(a,()=>ASSETS.traffic.length>=20);
      const chosen=await a.evaluate(()=>ASSETS.traffic.findIndex(t=>t.o.name==="roadster"));
      const id="t:"+Math.max(0,chosen);
      // Stop the selected traffic car at a visible roadside. The ambient simulation otherwise
      // withdraws this slot at night and may advance it between keydown and seat reservation.
      await a.evaluate(id=>{
        const car=CampusCars.resolve(id),t=car.t,g=__g;
        const base=ASSETS.traffic.find(k=>k!==t&&k.o.visible&&g.walkable(k.o.position.x-2,k.o.position.z));
        if(!base)throw Error("No open roadside staging point");
        t.skidding=true;t.o.position.copy(base.o.position);t.o.quaternion.copy(base.o.quaternion);
        t.o.translateZ(5);t.o.position.y=g.standingHeight(t.o.position.x,t.o.position.z);t.o.visible=true;
      },id);
      async function door(page,id){
        await wait(page,id=>{
          const net=__net.rides,c=net.get(id)||CampusCars.resolve(id);
          if(!c||!net.enabled())return false;
          const yaw=c.yaw??c.ry,g=__g;
          g.P.mt=null;g.P.route=[];
          for(const forward of [.28,-.4,1,0])for(const offset of [1.3,-1.3,1.8,-1.8]){
            g.P.x=c.x+Math.cos(yaw)*offset+Math.sin(yaw)*forward;
            g.P.z=c.z-Math.sin(yaw)*offset+Math.cos(yaw)*forward;
            if(Vehicles.nearby()?.id===id)return true;
          }
          return false;
        },id);
      }
      await door(a,id);await a.evaluate(id=>{if(__net.rides.enabled()&&Vehicles.nearby()?.id===id)Vehicles.toggleNearby();},id);await wait(a,id=>__net.rides.mine()?.car.id===id,id);
      await a.evaluate(id=>{CampusCars.resolve(id).t.skidding=false;},id);
      await wait(b,id=>!!__net.rides.get(id)?.driver,id);
      await wait(a,()=>!VehicleEntry.boarding(__g.P.obj));
      if(chosen>=0){
        await door(b,id);await a.keyboard.down("Space");
        await wait(b,id=>__net.rides.get(id)?.alt>3,id);
        assert(await b.evaluate(id=>Vehicles.nearby()?.id!==id,id),"Airborne car must not show a boarding prompt");
        for(const op of ["ride","take"]){
          const denial=await b.evaluate(({id,op})=>new Promise(resolve=>{
            const off=__net.on("msg",msg=>{if(msg.t==="car"&&msg.op==="ack"&&msg.id===id){off();resolve(msg.reason);}});
            __net.rides.request(op,__net.rides.get(id));
          }),{id,op});
          assert.equal(denial,"unavailable");
        }
        await a.keyboard.up("Space");await wait(b,id=>__net.rides.get(id)?.alt===0,id);
      }
      await door(b,id);await b.keyboard.press("Shift+e");await wait(b,()=>Vehicles.state().role==="passenger");
      await wait(a,()=>__net.rides.mine().car.passengers.length===1);
      await wait(a,()=>!VehicleEntry.boarding(__g.P.obj));
      if(chosen>=0){
        await a.keyboard.down("Space");await wait(b,()=>Vehicles.state().alt>3);
        await a.keyboard.down("Control");await wait(b,()=>Vehicles.state().boost);
        await a.keyboard.up("Control");
        assert.equal(await b.evaluate(()=>__net.rides.mine().car.passengers.length),1);
        if(process.env.SHOTS){
          await wait(b,()=>Vehicles.state().alt>7);
          await b.evaluate(()=>{
            const g=__g,renderer=g.renderer,render=renderer.render.bind(renderer);
            g.closeCard();renderer.setPixelRatio(1);
            window.captureNormal=renderer.render;
            renderer.render=function(scene,camera){
              if(camera!==g.camera)return render(scene,camera);
              render(scene,camera);
              const m=Vehicles._D.mesh,pos=m.position,yaw=m.rotation.y;
              const cam=new THREE.PerspectiveCamera(34,camera.aspect,.1,2800);
              const side=5.9,front=-5.6;
              cam.position.set(pos.x+side*Math.cos(yaw)+front*Math.sin(yaw),pos.y+1.9,pos.z-side*Math.sin(yaw)+front*Math.cos(yaw));
              cam.lookAt(pos.x,pos.y-.25,pos.z);
              const labels=[];scene.traverseVisible(o=>{if(o.isSprite){labels.push(o);o.visible=false;}});
              render(scene,cam);for(const o of labels)o.visible=true;
            };
          });
          await a.keyboard.down("w");await wait(b,()=>Vehicles.state().kmh>=6);
          fs.mkdirSync(process.env.SHOTS,{recursive:true});
          await b.screenshot({path:path.join(process.env.SHOTS,"rocket-passenger.png"),style:"body > :not(#c):not(#vh-hud) { visibility:hidden !important; }"});
          await a.keyboard.up("w");
          await b.evaluate(()=>{__g.renderer.render=window.captureNormal;});
        }
        await a.keyboard.up("Space");await wait(b,()=>Vehicles.state().alt===0);
        console.log("Airborne ride and takeover denied by the server. Rocket passenger receives takeoff, boost and touchdown.");
      }
      await b.keyboard.press("e");await wait(b,()=>!Vehicles.riding());
      await a.keyboard.press("e");await wait(a,()=>!Vehicles.riding());
      await wait(a,()=>__net.rides.cars().some(c=>c.pursuit&&c.model==="ioniq5police"));
      const patrol=await a.evaluate(()=>__net.rides.cars().find(c=>c.pursuit).id);
      await wait(b,id=>__net.rides.get(id)?.pursuit&&__net.rides.get(id)?.npcDriver===false&&!VehicleEntry.pulling(__g.P.obj),patrol);
      await wait(b,()=>!!__g.scene.getObjectByName("remote-patrol-officer"));
      await door(b,patrol);await b.evaluate(id=>{if(Vehicles.nearby()?.id===id)Vehicles.toggleNearby();},patrol);
      await wait(b,()=>Vehicles.driving()&&Vehicles.state().id==="ioniq5police");
      await wait(a,id=>__net.rides.get(id)?.driver&&!__net.rides.get(id)?.pursuit,patrol);
      assert.equal(await a.evaluate(id=>{
        const original=CampusCars.resolve(id),mesh=__net.rides.meshOf(id);
        return !!(original?.taken&&original.lease?.mesh===mesh&&mesh?.parent===__g.scene);
      },patrol),true,"Shared ownership uses the original pursuing body");
      await wait(a,()=>!VehicleEntry.pulling(__g.P.obj));
      await door(a,patrol);
      await a.evaluate(id=>{if(Vehicles.nearby()?.id===id)Vehicles.toggleNearby(true);},patrol);
      await wait(a,()=>Vehicles.state().role==="passenger");
      await wait(b,()=>__net.rides.mine()?.car.passengers.length===1);
      if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await a.screenshot({path:path.join(process.env.SHOTS,"patrol-passenger.png")});}
      console.log("The other player took the dispatched IONIQ 5 and its original pursuit target joined as passenger");
      assert.deepEqual(errors,[]);return;
    }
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
    if(process.argv.includes("--coast")){
      for(const p of [a,b]){
        await wait(p,()=>!VehicleEntry.boarding(__g.P.obj));
        await p.evaluate(id=>{
          const trace=window.coastTrace={samples:[],origin:null};
          const receive=__net.rides.receive;
          __net.rides.receive=function(m){
            receive(m);
            if(m.car?.id===id&&m.car.coast)trace.origin=m.car.coast;
          };
          function capture(){
            const car=__net.rides.get(id),mesh=__net.rides.meshOf(id);
            if(trace.origin&&mesh){
              const {x,z}=mesh.position;
              trace.samples.push({x,z,v:car.v,seat:Vehicles.state().role,playerDistance:Math.hypot(x-__g.P.x,z-__g.P.z)});
              if(!car.coast){trace.stopped=true;return;}
            }
            requestAnimationFrame(capture);
          }capture();
        },target.id);
      }
      await a.evaluate(()=>{
        const d=Vehicles._D,c=__net.rides.mine().car;
        const speed=24,distance=FleetCoast.sample(speed,1000).distance;
        let best=0,yaw=d.yaw;
        // Aim into an unobstructed part of this parking area.
        for(let i=0;i<24;i++){
          const heading=i*Math.PI/12,free=Vehicles.coastClearance({...c,x:d.x,z:d.z,yaw:heading},distance);
          if(free>best){best=free;yaw=heading;}
        }
        if(best<9)throw Error("Coasting fixture needs nine metres of clear ground, found "+best);
        d.yaw=yaw;d.v=speed;Vehicles.dismount();
      });
      for(const p of [a,b])await wait(p,()=>coastTrace.stopped);
      const traces=await Promise.all([a,b].map(p=>p.evaluate(()=>coastTrace)));
      for(const [i,{origin,samples}] of traces.entries()){
        const stop=samples.at(-1),distance=Math.hypot(stop.x-origin.x,stop.z-origin.z);
        assert(Math.abs(distance-origin.limit)<.05&&distance>=9,"The mesh stops at the authoritative endpoint");
        assert(samples.some(s=>s.v>1&&s.v<origin.v-1&&Math.hypot(s.x-origin.x,s.z-origin.z)>1),"Visible mesh moves as its speed decays");
        assert.equal(stop.v,0);
        assert.equal(stop.seat,i===0?null:"passenger");
        if(i===1)assert(stop.playerDistance<1,"The remaining passenger follows the unoccupied driver's seat to rest");
      }
      const [first,second]=traces.map(t=>t.samples.at(-1));
      assert(Math.hypot(first.x-second.x,first.z-second.z)<.05);
      console.log("Both browsers parked at the same endpoint after",traces[0].origin.limit.toFixed(2),"m; the passenger stayed aboard.");
      assert.deepEqual(errors,[]);return;
    }
    if(process.argv.includes("--moving-exit")){
      for(const p of [a,b]){
        await wait(p,()=>!VehicleEntry.boarding(__g.P.obj));
        await p.evaluate(()=>{
          window.exitProbe={departures:[],observed:[],hits:[]};
          const receive=__net.rides.receive,transition=Vehicles.transition,hurt=Vitals.hurt;
          __net.rides.receive=function(m){
            receive(m);
            if(m.exit)exitProbe.departures.push(m.exit);
            if((m.op==="state"||m.op==="motion")&&m.car.v>25&&Vehicles.state().role==="passenger")Vehicles.dismount();
          };
          Vehicles.transition=function(...args){
            const result=transition(...args);
            if(args[4]&&args[2]&&Number.isFinite(args[6])&&__g.scene.getObjectByName("vehicle-bail-actor"))exitProbe.observed.push(args[6]);
            return result;
          };
          Vitals.hurt=function(...args){
            const before=Vitals.hp,result=hurt(...args);
            if(args[1]?.src==="vehicle-exit"&&result.dmg)exitProbe.hits.push({before,after:Vitals.hp,max:Vitals.max});
            return result;
          };
        });
      }
      // Set a repeatable speed on the actual driver's simulation, then use its normal pose stream.
      // Both clients keep rendering and the passenger uses the same exit action as the E key.
      await a.evaluate(()=>{Vehicles._D.v=38;__net.rides.tick(performance.now()+250,0);});
      await wait(b,()=>!Vehicles.riding()&&exitProbe.hits.length>0);
      await wait(a,()=>Vehicles.driving()&&exitProbe.observed.length===1);
      assert.equal(await a.evaluate(()=>exitProbe.hits.length),0,"Only the passenger takes landing damage");
      await a.evaluate(()=>{Vehicles._D.v=-32;Vehicles.dismount();});
      await wait(a,()=>!Vehicles.riding()&&exitProbe.hits.length>0);
      await wait(b,()=>exitProbe.observed.length===1);
      for(const [p,id] of [[a,idA],[b,idB]]){
        const {departures,observed,hits}=await p.evaluate(()=>exitProbe);
        assert.equal(hits.length,1);
        assert.equal(departures.length,2);
        const kmh=Math.round(Math.abs(departures.find(e=>e.id===id).speed)*1.2);
        const {before,after,max}=hits[0],damage=Math.round(max*((kmh-12)/88)**2);
        assert(kmh>12&&kmh<100);
        assert.equal(before-after,damage);
        assert.deepEqual(observed,[departures.find(e=>e.id!==id).speed]);
        console.log(id===idA?"Driver":"Passenger",kmh+" km/h",before+" → "+after+" HP");
      }
      assert.deepEqual(errors,[]);return;
    }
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
    await wait(b,()=>!Vehicles.riding()&&!VehicleEntry.pulling(__g.P.obj));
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

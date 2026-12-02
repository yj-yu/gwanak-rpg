// Run with tests/run.js. Exercise the same timetable bus as a passenger and then as a driver.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:960,height:600}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?role=student&tut=0&server=off",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Roads?.ready&&window.FleetTransit&&window.FleetShuttle?.textured&&window.ASSETS?.traffic?.length&&window.Vehicles?.state()&&document.querySelector("#vh-btn"),null,{timeout:120000});
    const entrances=await page.evaluate(()=>{
      const bus=FleetModels.create("shuttle");
      return [1,10].map(seat=>{
        const step=FleetModels.entry(bus,seat);
        const ray=new THREE.Raycaster(new THREE.Vector3(-4,1.25,step.z+.08),new THREE.Vector3(1,0,0),0,4);
        const first=f=>{FleetModels.door(bus,seat,f);bus.updateMatrixWorld(true);return ray.intersectObject(bus,true)[0];};
        const closed=first(0),open=first(1);
        return !!closed?.object.name.startsWith("bus-door-")&&(!open||open.point.x>-.60);
      });
    });
    assert.deepEqual(entrances,[true,true],"both textured leaves clear their actual openings");
    const boarding=await page.evaluate(()=>{
      const g=__g,b=g.buses[0];g.closeCard();g.setSpeed(1);
      g.t=b.off+b.line.arr[0]+b.line.T*Math.ceil((g.t-b.off)/b.line.T)+.05;b.sPrev=null;b.delay=0;
      g.simStep(.001,false);
      const body=b.mesh.userData.fleetBody,entry=FleetModels.entry(body,1),door=body.localToWorld(entry.clone());
      g.P.x=door.x;g.P.z=door.z;g.P.inside=null;g.P.riding=null;g.P.mt=null;
      const boarded=g.SH.boardBus(b,null,false);FleetTransit.frame(.40,true);
      const inside=b.mesh.worldToLocal(g.P.obj.position.clone());
      return {boarded,riding:g.P.riding===b,visible:g.P.obj.visible,door:b.doorFraction,nearDoor:Math.abs(inside.z-entry.z)<.2};
    });
    assert(boarding.boarded&&boarding.riding&&boarding.visible&&boarding.door>.5&&boarding.nearDoor,JSON.stringify(boarding));
    const theft=await page.evaluate(()=>{
      const g=__g,b=g.buses[0],body=b.mesh.userData.fleetBody;
      g.SH.alight(b,"",b.stop);
      b.wait=1;b.holdReq=2;
      const near=b.mesh.localToWorld(new THREE.Vector3(1.65,0,(FleetShuttle.gates[0][0]+FleetShuttle.gates[0][1])/2));
      g.P.x=near.x;g.P.z=near.z;g.closeCard();
      const c=Vehicles.nearby();
      const mounted=Vehicles.toggleNearby();
      return {id:c?.id,mounted,wanted:Vehicles.wanted(),model:Vehicles.state().id,outOfService:b.taken,police:!!g.scene.getObjectByName("patrol-car"),patrolId:FleetTransit.patrolCars()[0]?.id,mesh:Vehicles._D.mesh===body,scheduled:g.SH.busNextAt(b,b.line.stops[0],0)};
    });
    assert.equal(theft.id,"s:0",JSON.stringify(theft));
    assert(theft.wanted.level===1&&theft.wanted.units===1,JSON.stringify(theft.wanted));
    assert(theft.mounted&&theft.outOfService&&theft.police&&theft.mesh&&!theft.scheduled&&theft.model==="shuttle",JSON.stringify(theft));
    assert.ok(theft.patrolId,"the first dispatch has a patrol vehicle");
    const officerArrival=await page.waitForFunction(id=>{
      if(FleetTransit.officerOf(id)?.parent!==__g.scene)return false;
      const cars=FleetTransit.patrolCars();
      return {units:Vehicles.wanted().units,firstHP:cars.find(c=>c.id===id)?.hp,
        active:cars.filter(c=>c.hp>0).length,legacy:!!__g.scene.getObjectByName("campus-patrol")};
    },theft.patrolId,{timeout:30000});
    const arrival=await officerArrival.jsonValue();
    // A wreck stays in the unit list with its officer while a replacement car responds.
    assert.ok(arrival.firstHP>=0&&arrival.active<=1,JSON.stringify(arrival));
    assert.equal(arrival.units,arrival.active+Number(arrival.firstHP===0),JSON.stringify(arrival));
    assert.equal(arrival.legacy,false,JSON.stringify(arrival));
    const taxi=await page.evaluate(()=>{
      const g=__g;Vehicles.dismount(true);CampusCars.reset();
      if(!g.buses[0].mesh.visible||g.buses[0].taken)throw Error("service did not resume");
      const t=ASSETS.traffic.find(t=>t.o.name==="cybercab");const c=CampusCars.resolve("t:"+ASSETS.traffic.indexOf(t));
      const entrance=t.o.localToWorld(FleetModels.entry(t.o,0));
      g.P.x=entrance.x;g.P.z=entrance.z;g.closeCard();
      return {hailed:Taxi.hailAmbient(c),model:Taxi.state().model,driving:Vehicles.driving(),st:Taxi.state().st,autonomous:t.taken};
    });
    assert(taxi.hailed&&taxi.autonomous&&!taxi.driving&&taxi.st==="waiting"&&taxi.model==="cybercab",JSON.stringify(taxi));
    const dest=await page.evaluate(()=>{
      const g=__g,n=g.NODES[g.LIB.door];g.P.pay=Math.max(30000,g.P.pay);
      const cab=Taxi.obj().userData.body,stop=cab.getWorldPosition(new THREE.Vector3());
      const ok=Taxi.go(n[0],n[1],"Central Library");
      for(let i=0;i<8;i++)RPG.frame(.04,0);
      const angle=cab.getObjectByName("door-0").quaternion.angleTo(new THREE.Quaternion());
      return {ok,angle,otherClosed:cab.getObjectByName("door-1").quaternion.w===1,moved:stop.distanceTo(cab.getWorldPosition(new THREE.Vector3()))};
    });
    assert(dest.ok&&dest.angle>1.2&&dest.otherClosed&&dest.moved<.1,JSON.stringify(dest));
    await page.waitForFunction(()=>Taxi.riding()&&Taxi.state().rideDist>2,null,{timeout:20000});
    const exit=await page.evaluate(()=>{
      Taxi.fastForward();
      const cab=Taxi.obj().userData.body,p=__g.P;
      const outside=cab.worldToLocal(new THREE.Vector3(p.x,__g.standingHeight(p.x,p.z),p.z));
      for(let i=0;i<8;i++)RPG.frame(.04,0);
      return {stopped:!Taxi.riding()&&!Vehicles.driving(),side:outside.x,angle:cab.getObjectByName("door-0").quaternion.angleTo(new THREE.Quaternion())};
    });
    assert(exit.stopped&&exit.side>0&&exit.angle>1.2,JSON.stringify(exit));
    const called=[];
    for(let i=0;i<2;i++){
      called.push(await page.evaluate(()=>{Taxi.call();const model=Taxi.state().model;Taxi.cancel();__g.closeCard();return model;}));
    }
    assert.deepEqual(new Set(called),new Set(["sonata","cybercab"]));
    assert.deepEqual(errors,[]);
    console.log("PASS shuttle doors, passenger animation, scheduled service theft, police arrival and driverless Cybercab pickup");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

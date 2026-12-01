// Exercise the same terrain, damage, boarding and repair paths for every campus body.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const browser = await chromium.launch({args:["--use-angle=" + (process.env.CHROME_ANGLE || "swiftshader"), "--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:825,height:580}});
    const pageErrors = [];
    page.on("pageerror", e => pageErrors.push(e.message));
    let releaseDoorBatch;
    const batchGate=new Promise(resolve=>{releaseDoorBatch=resolve;});
    await page.route("**/fleet-door-batch.js*",async route=>{await batchGate;await route.fallback();});
    await page.goto(process.argv[2] + "?role=student&server=off&gfx=low&tut=0", {waitUntil:"commit"});
    await page.waitForFunction(() => window.Vehicles?.CAT && window.__rpg?.started && !document.querySelector("#loading:not([hidden])"));
    const early=await page.evaluateHandle(()=>{
      const boarding=Vehicles.sharedModel({model:"ray",kind:"car"}),damaged=Vehicles.sharedModel({model:"sonata",kind:"car"});
      FleetModels.door(boarding,0,.4);
      Vehicles.paintCondition(damaged,25);
      return {boarding,damaged};
    });
    releaseDoorBatch();
    // First dispatch has its own cold-load test. Exercise damage on the finished livery here.
    await page.evaluate(() => { FleetModels.create("ioniq5police"); });
    await page.waitForFunction(() => window.FleetPoliceModel &&
      window.IdleMods?.done.includes("fleet-door-batch.js") && window.BuildQueue?.pending === 0,
      null, {timeout:180000});
    await early.evaluate(({boarding,damaged})=>{
      const batch=boarding.getObjectByName("closed-doors"),panel=boarding.getObjectByName("door-0");
      if(!batch||batch.visible||!panel.visible)throw Error("Late batching lost the open door");
      FleetModels.door(boarding,0,0);
      if(!batch.visible||panel.visible)throw Error("Late batching missed the closing door");
      if(damaged.getObjectByName("closed-doors")?.visible)throw Error("Late batching hid collision damage");
      Vehicles.paintCondition(damaged,100);
      if(!damaged.getObjectByName("closed-doors")?.visible)throw Error("Repair of a preloaded vehicle lost its door batch");
    });
    const rows = await page.evaluate(async () => {
      await FleetShuttle.ready;
      const g=__g,results=[];
      const check=(ok,detail)=>{if(!ok)throw Error(detail);};
      const near=(a,b,eps=.00001)=>Math.abs(a-b)<eps;
      for(const [id,spec] of Object.entries(FleetSpecs)){
        const m=Vehicles.sharedModel({model:id,kind:spec.kind}), other=FleetModels.create(id);
        const wheels=m.userData.wheelContact;
        check(wheels?.front>0&&wheels.rear<0&&wheels.track>=0,id+" wheel contact");
        const y=Roads.vehH;let samples=[];
        try{
          Roads.vehH=(x,z)=>{samples.push([x,z]);return .11*x+.19*z+20;};
          // The two wheels of the PCX meet at the centreline. Trucks and buses span both lanes of the fixture.
          for(const yaw of [0,Math.PI/2,-Math.PI*.60]){
            samples=[];VehPose.reset(m);VehPose.pose(m,0,0,yaw,spec.kind==="moto"?VehPose.MOTO:VehPose.CAR);
            check(near(m.position.y,20),id+" floats on a planar grade");
            check(near(m.rotation.x,-Math.atan(.11*Math.sin(yaw)+.19*Math.cos(yaw))),id+" axle pitch");
            check(samples.length===(wheels.track?5:3),id+" terrain samples");
            for(const [x,z] of samples.slice(0,-1)){
              const side=x*Math.cos(yaw)-z*Math.sin(yaw),along=x*Math.sin(yaw)+z*Math.cos(yaw);
              check(near(Math.abs(side),wheels.track/2)&&(near(along,wheels.front)||near(along,wheels.rear)),id+" sample outside tyre");
            }
          }
        }finally{Roads.vehH=y;}
        const body=m.getObjectByName("body"),base=body.geometry,material=body.material;
        const closedDoors=m.getObjectByName("closed-doors"),sharedDoors=closedDoors?.geometry;
        const panel=m.children.find(p=>/^(bus-)?door-/.test(p.name));
        check(Boolean(closedDoors)===(id!=="pcx"&&id!=="ioniq5police"),id+" gameplay door batch installation");
        if(closedDoors)check(closedDoors.visible&&!panel.visible,id+" closed doors before impact");
        for(const hp of [66,31,0]){
          Vehicles.paintCondition(m,hp);
          if(closedDoors)check(!closedDoors.parent&&panel.visible&&closedDoors.geometry===sharedDoors,
            id+" damage leaked into shared door geometry");
          check(body.geometry!==base&&other.getObjectByName("body").geometry===base,id+" shared damage geometry");
          check(body.geometry.boundingSphere&&Number.isFinite(body.geometry.boundingSphere.radius),id+" invalid damaged mesh");
        }
        if(closedDoors)FleetModels.door(m,0,.5);
        Vehicles.paintCondition(m,100);
        if(closedDoors){
          check(closedDoors.parent===m&&!closedDoors.visible&&panel.visible,id+" repair closed an occupied doorway");
          FleetModels.door(m,0,0);
          check(closedDoors.visible&&!panel.visible&&closedDoors.geometry===sharedDoors,id+" shared doors after repair");
        }
        check(body.geometry===base&&body.material===material&&!m.getObjectByName("vehicle-engine-smoke"),id+" repair did not restore the car");
        // Two people can use a single gate. When one animation finishes, the other still holds it open.
        const byDoor=new Map();
        for(let i=0;i<spec.seats;i++){
          const key=FleetModels.doorKey(m,i);
          if(key!==null){if(!byDoor.has(key))byDoor.set(key,[]);byDoor.get(key).push(i);}
        }
        const shared=[...byDoor.values()].find(group=>group.length>1);
        if(shared){
          const p1=g.person("#34455a"),p2=g.person("#768993");
          const key=FleetModels.doorKey(m,shared[0]),name=id==="shuttle"?"bus-door-"+key+"--1":"door-"+key;
          const panel=m.getObjectByName(name);panel.updateMatrix();const closed=panel.matrix.clone();
          const car={x:m.position.x,z:m.position.z,yaw:m.rotation.y};
          VehicleEntry.transition(g,car,m,p1,shared[0]);VehicleEntry.step(.44);
          VehicleEntry.transition(g,car,m,p2,shared[1]);VehicleEntry.step(.27);VehicleEntry.step(.17);
          panel.updateMatrix();check(!panel.matrix.equals(closed),id+" gate closed on second passenger");
          VehicleEntry.step(.65);panel.updateMatrix();check(panel.matrix.equals(closed),id+" gate left open");
        }
        results.push(id);
      }
      return results;
    });
    assert.deepEqual(pageErrors,[]);
    console.log("PASS tyre contacts, independent damage and repair, simultaneous boarding",rows.join(", "));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

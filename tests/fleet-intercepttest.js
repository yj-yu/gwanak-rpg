// Exercise a full dispatch on a real road with the suspect in a car and on foot.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

function takeCarNearGate(){
  const g=__g,P=g.P;
  GameMenu.hideTitle?.();GameMenu.close();g.closeCard();g.setSpeed(1);g.t=720;
  const gateDistance=c=>Math.hypot(c.S[0].x-g.GATE[0],c.S[0].z-g.GATE[1]);
  const chains=Roads.chains().slice().sort((a,b)=>gateDistance(a)-gateDistance(b));
  let road;
  for(const chain of chains){
    const start=chain.S.find(q=>q.a.camp&&!q.v&&q.s>16&&q.s<chain.len-25);
    if(chain.len<59||!start)continue;
    const next=chain.S.find(q=>q.s>=start.s+16);
    if(!next)continue;
    const route=Roads.drivingRoute(start.x,start.z,next.x,next.z);
    if(route&&route.distance>=12&&route.distance<=32){road=route.points;break;}
  }
  if(!road)throw Error("No reachable approach to the main gate");
  const [[x,z],[nextX,nextZ]]=road;
  const slot=ASSETS.traffic.findIndex(t=>t.o.name==="avante");
  const car=ASSETS.traffic[slot].o;
  car.visible=true;
  VehPose.pose(car,x,z,Math.atan2(nextX-x,nextZ-z),VehPose.CAR);
  car.updateMatrixWorld(true);
  const door=car.localToWorld(FleetModels.entry(car,0).clone());
  P.x=door.x;P.z=door.z;P.inside=null;P.mt=null;
  P.obj.position.set(P.x,g.standingHeight(P.x,P.z),P.z);
  if(Vehicles.nearby()?.id!=="t:"+slot||!Vehicles.toggleNearby()||!FleetTransit.status().cars)
    throw Error("Taking an occupied car did not start the pursuit");
}
function followPursuit(scenario){
  const g=__g,d=Vehicles._D,patrol=FleetTransit.patrolCars()[0],car=d.mesh;
  const drops=[];let previousHP=d.hp,hitDistance=0,firstImpact=null,punchSeen=false;
  const hurt=Vitals.hurt;
  let patrolDamage=0;
  if(scenario==="foot"){
    Vehicles.dismount(true);g.closeCard();
    Vitals.hurt=(amount,cause)=>{
      const hit=hurt(amount,cause);
      if(cause?.src==="patrol")patrolDamage+=hit.dmg;
      return hit;
    };
  }
  for(let i=0;i<1050;i++){
    RPG.frame(.05,0);FleetTransit.frame(.05,true);
    if(scenario==="vehicle"){
      if(d.hp<previousHP){
        drops.push(d.hp);previousHP=d.hp;
        firstImpact??=car.position.clone();
      }
      if(firstImpact)hitDistance=Math.max(hitDistance,firstImpact.distanceTo(car.position));
      if(!d.on)break;
    }else{
      const rig=FleetTransit.officerOf(patrol.id)?.userData.rig;
      if(rig&&Math.min(rig.aL.rotation.x,rig.aR.rotation.x)<-.78)punchSeen=true;
      if(patrolDamage>0)break;
    }
  }
  Vitals.hurt=hurt;
  return {hp:Vitals.hp,max:Vitals.max,patrolDamage,drops,hitDistance,overwork:Vitals.fainting(),
    fx:!!g.scene.getObjectByName("vehicle-wreck-burst"),punchSeen,patrolHp:patrol.hp};
}
(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    for(const scenario of ["vehicle","foot"]){
      const page=await browser.newPage({viewport:{width:840,height:480}});
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      await page.goto(process.argv[2]+"?role=student&server=off&tut=0&gfx=low",{waitUntil:"commit"});
      await page.waitForFunction(()=>document.querySelector("#loading")?.hidden&&window.__rpg?.started&&
        window.ASSETS?.traffic?.length&&window.Roads?.ready&&document.querySelector("#vh-btn"),null,{timeout:120000});
      await page.evaluate(takeCarNearGate);
      await page.waitForFunction(()=>window.FleetIntercept&&window.FleetPoliceModel&&window.CampusContact);
      const r=await page.evaluate(followPursuit,scenario);
      if(scenario==="vehicle"){
        assert(r.drops.length>=2&&r.drops.at(-1)===0&&r.patrolHp<100&&r.patrolHp>0,JSON.stringify(r));
        assert(r.hitDistance>3&&r.fx&&r.overwork,JSON.stringify(r));
      }else assert(r.punchSeen&&r.patrolDamage>0&&r.hp<r.max,JSON.stringify(r));
      assert.deepEqual(errors,[]);
      console.log("PASS",scenario,r);await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

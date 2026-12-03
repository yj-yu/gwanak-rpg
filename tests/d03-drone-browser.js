const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});try{
 const p=await browser.newPage({viewport:{width:960,height:720}});
 p.on("pageerror",e=>console.error("D-03 page error:",e.message));
 await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0",{waitUntil:"commit",timeout:120000});
 await p.waitForFunction(()=>window.Vehicles?.droneReady?.()&&window.RPGSave?.ext?.vehicles&&window.Roads?.ready&&document.getElementById("loading").hidden,null,{timeout:300000});
 const check=await p.evaluate(()=>{
   if(!RPG._.R.started)RPG._.startRole("grad");
   window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
   const old=GwanakMode.isMulti,pay=__g.P.pay;
   const before=JSON.stringify(RPGSave.collect().ext.vehicles);
   try{
     GwanakMode.isMulti=()=>true;__g.P.pay=Vehicles.CAT.drone.price+10000;
     const funds=__g.P.pay;
     if(Vehicles.buy("drone")!==false||Vehicles.rent("drone")!==false||
       __g.P.pay!==funds||JSON.stringify(RPGSave.collect().ext.vehicles)!==before)throw Error("mixed deployment charged money");
   }finally{GwanakMode.isMulti=old;__g.P.pay=pay;}
   const save=RPGSave.collect();save.ext.vehicles={v:2,sel:"drone",roverReward:true,own:{
     drone:{at:1,km:2,paid:780000,hp:93},quadruped:{at:1,km:3,paid:420000,hp:84},rover:{at:1,km:1,paid:0,hp:100}}};
   localStorage.setItem("gwanak.rpg.v2.1",JSON.stringify(save));
   if(!RPGSave.load("1"))throw Error("garage restore");
   const a=Vehicles.sharedModel({model:"drone"});
   Vehicles.sharedPlace(a,{model:"drone",x:__g.P.x,z:__g.P.z,yaw:0,alt:0});
   const y=a.position.y;
   Vehicles.sharedPlace(a,{model:"drone",x:__g.P.x,z:__g.P.z,yaw:0,alt:6});
   Vehicles.sharedPillion(a,{model:"drone",driver:"pilot",passengers:[],v:0,alt:6});
   const occupied=a.userData.droneRider.visible;
   Vehicles.sharedPillion(a,{model:"drone",driver:null,passengers:[],v:0,alt:0});
   const rotors=[];a.traverse(x=>{if(x.name==="d03-rotor")rotors.push(x);});
   const s=RPGSave.collect().ext.vehicles;
   return {alt:a.position.y-y,occupied,idle:!a.userData.droneRider.visible,rotors:rotors.length,
     code:Vehicles.CAT.drone.code,quad:Vehicles.CAT.quadruped.code,rover:Vehicles.CAT.rover.code,
     drone:s.own.drone.hp,q02:s.own.quadruped.hp,reward:s.roverReward};
 });
 assert.deepEqual(check,{alt:6,occupied:true,idle:true,rotors:4,code:9,quad:10,rover:7,drone:93,q02:84,reward:true});
 const mount=await p.evaluate(()=>{
   window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
   const P=__g.P;P.inside=null;P.mt=null;P.route=[];P.mtB=null;P.walkFlag=false;
   window.Move?.autorun?.(false);
   const env=DroneClient.environment(__g,(x,z)=>window.VehPose?.h?.(x,z)??Roads.vehH(x,z),
     (x,z)=>Roads.isRoad(x,z)&&!Roads.isSidewalk(x,z)&&!Roads.isCrosswalk(x,z));
   // Find an actual level launch patch on campus; do not replace terrain or roads.
   let spot=null;
   for(let r=0;r<=180&&!spot;r+=5){
     const n=r?Math.max(8,Math.ceil(r*1.25)):1;
     for(let i=0;i<n;i++){
       const a=i/n*Math.PI*2,x=__g.GATE[0]+Math.cos(a)*r,z=__g.GATE[1]+Math.sin(a)*r;
       if(!DroneClient.canSpawn(x,z,0,env))continue;
       P.x=x;P.z=z;
       if(Vehicles.summon("drone")){spot=[x,z];break;}
     }
   }
   document.activeElement?.blur?.();
   return {spot,vehicle:Vehicles.state(),toast:document.getElementById("toast")?.textContent};
 });
 assert.ok(mount.spot&&mount.vehicle.on&&mount.vehicle.id==="drone",JSON.stringify(mount));
 assert.equal(await p.evaluate(()=>Vehicles.netCode()),9);
 await p.keyboard.down("Space");
 try{await p.waitForFunction(()=>Vehicles.state().alt>=3,null,{timeout:90000});}
 finally{await p.keyboard.up("Space");}
 assert.equal(await p.evaluate(()=>{Vehicles.dismount();return Vehicles.riding();}),true,"airborne exit refused");
 await p.keyboard.down("Control");
 try{await p.waitForFunction(()=>Vehicles.state().alt<=.15,null,{timeout:90000});}
 finally{await p.keyboard.up("Control");}
 await p.keyboard.press("v");
 await p.waitForFunction(()=>!Vehicles.riding(),null,{timeout:30000});
 assert.equal(await p.evaluate(()=>RPGSave.save("2",true)),true);
 assert.equal(await p.evaluate(()=>RPGSave.load("2")),true);
 assert.equal(await p.evaluate(()=>{const s=RPGSave.collect().ext.vehicles;return !!(s.own.drone&&s.own.quadruped&&s.own.rover&&s.roverReward);}),true);
 console.log("PASS: D-03 real browser garage, rotor model, takeoff, landing, exit and mixed-save roundtrip");
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

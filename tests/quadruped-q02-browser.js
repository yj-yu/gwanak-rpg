const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});try{
 const p=await browser.newPage({viewport:{width:960,height:720}});
 p.on("pageerror",e=>console.error("Q-02 page error:",e.message));
 await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0",{waitUntil:"commit",timeout:120000});
 await p.waitForFunction(()=>window.Vehicles?.CAT?.quadruped&&window.RPGSave?.ext?.vehicles&&window.Roads?.ready&&document.getElementById("loading").hidden,null,{timeout:300000});
 const result=await p.evaluate(()=>{
   if(!RPG._.R.started)RPG._.startRole("grad");
   window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
   // Simulate an old online server without contacting production.
   const originalMode=GwanakMode.isMulti,originalPay=__g.P.pay;
   const before=JSON.stringify(RPGSave.collect().ext.vehicles);
   try{
     GwanakMode.isMulti=()=>true;
     __g.P.pay=Vehicles.CAT.quadruped.price+Vehicles.CAT.quadruped.rent+1000;
     const funds=__g.P.pay;
     if(Vehicles.buy("quadruped")!==false||Vehicles.rent("quadruped")!==false||
        __g.P.pay!==funds||JSON.stringify(RPGSave.collect().ext.vehicles)!==before)
       throw Error("Unsupported online Q-02 purchase or rental mutated progress");
   }finally{GwanakMode.isMulti=originalMode;__g.P.pay=originalPay;}
   const save=RPGSave.collect();save.ext.vehicles={v:2,sel:"quadruped",roverReward:true,own:{quadruped:{at:1,km:3,paid:420000,hp:84},rover:{at:1,km:1,paid:0,hp:100}}};
   localStorage.setItem("gwanak.rpg.v2.1",JSON.stringify(save));
   if(!RPGSave.load("1"))throw Error("garage restore");
   const a=Vehicles.sharedModel({model:"quadruped"}),b=Vehicles.sharedModel({model:"quadruped"}),q=a.userData.quad;
   Vehicles.sharedPlace(a,{model:"quadruped",x:__g.P.x,z:__g.P.z,yaw:0,v:2});
   Vehicles.sharedPlace(a,{model:"quadruped",x:__g.P.x+.3,z:__g.P.z,yaw:0,v:2});
   const moving=q.legs.some(l=>l.hip.rotation.x!==0),independent=b.userData.quad.legs.every(l=>l.hip.rotation.x===0);
   Vehicles.sharedPillion(a,{model:"quadruped",driver:"someone",passengers:[],v:2});const occupied=q.seat.visible;
   Vehicles.sharedPillion(a,{model:"quadruped",driver:null,passengers:[],v:0});const idle=!q.seat.visible&&q.legs.every(l=>l.hip.rotation.x===0);
   const restored=RPGSave.collect().ext.vehicles;
   __g.closeCard();__g.P.inside=null;__g.P.x=__g.GATE[0]+10;__g.P.z=__g.GATE[1]+15;
   return {legs:q.legs.length,moving,independent,occupied,idle,km:restored.own.quadruped.km,hp:restored.own.quadruped.hp,reward:restored.roverReward};
 });
 assert.deepEqual(result,{legs:4,moving:true,independent:true,occupied:true,idle:true,km:3,hp:84,reward:true});
 // Restore can leave a saved walk target or focused menu control. Prepare a
 // legal, stationary road location immediately before exercising the real V key.
 const prep=await p.evaluate(()=>{
   window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
   const P=__g.P;P.inside=null;P.mt=null;P.route=[];P.mtB=null;P.walkFlag=false;
   window.Move?.autorun?.(false);
   const x=__g.GATE[0]+10,z=__g.GATE[1]+15;
   let spot=null;
   for(let r=0;r<=15&&!spot;r+=1.5){
     const n=r?Math.max(8,Math.round(r*3)):1;
     for(let i=0;i<n;i++){
       const a=i/n*Math.PI*2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
       if(Roads.isRoad(px,pz)&&!Roads.isSidewalk(px,pz)&&
          [[0,0],[2,0],[-2,0],[0,2],[0,-2]].every(([dx,dz])=>!__g.buildingAt(px+dx,pz+dz))){spot=[px,pz];break;}
     }
   }
   if(!spot)throw Error("No legal road near gate for Q-02 fixture");
   [P.x,P.z]=spot;
   const originalMode=GwanakMode.isMulti;
   const before=JSON.stringify(RPGSave.collect().ext.vehicles),funds=P.pay;
   try{
     GwanakMode.isMulti=()=>true;
     if(Vehicles.summon("quadruped")!==false||Vehicles.riding()||
        P.pay!==funds||JSON.stringify(RPGSave.collect().ext.vehicles)!==before)
       throw Error("Unsupported online Q-02 summon mutated progress");
   }finally{GwanakMode.isMulti=originalMode;}
   document.activeElement?.blur?.();
   return {selected:RPGSave.collect().ext.vehicles.sel,mode:GwanakMode.mode,
     canKey:Vehicles.wantsV(),riding:!!P.riding,spot};
 });
 assert.equal(prep.selected,"quadruped");assert.equal(prep.mode,"single");
 assert.equal(prep.riding,false);assert.equal(prep.canKey,true,JSON.stringify(prep));
 const diagnostic=()=>p.evaluate(()=>({vehicle:Vehicles.state(),
   selected:RPGSave.collect().ext.vehicles.sel,mode:GwanakMode.mode,
   online:!!window.__net?.rides?.enabled(),canKey:Vehicles.wantsV(),
   position:[__g.P.x,__g.P.z],inside:!!__g.P.inside,shuttle:!!__g.P.riding,
   fainting:!!window.Vitals?.fainting(),focus:document.activeElement?.tagName,
   menu:!!window.GameMenu?.isOpen,toast:document.getElementById("toast")?.textContent}));
 const pressV=async predicate=>{
   await p.keyboard.press("v");
   try{await p.waitForFunction(predicate,null,{timeout:30000});}
   catch(e){console.error("Q-02 keyboard state",JSON.stringify(await diagnostic()));throw e;}
 };
 await pressV(()=>Vehicles.driving()&&Vehicles.state().id==="quadruped");
 assert.equal(await p.evaluate(()=>Vehicles.netCode()),10);
 await pressV(()=>!Vehicles.riding());
 assert.equal(await p.evaluate(()=>RPGSave.save("2",true)),true);
 assert.equal(await p.evaluate(()=>RPGSave.load("2")),true);
 const roundtrip=await p.evaluate(()=>{
   const s=RPGSave.collect().ext.vehicles;
   return {sel:s.sel,q02:!!s.own.quadruped,rover:!!s.own.rover,reward:s.roverReward,paid:s.own.quadruped?.paid};
 });
 assert.deepEqual(roundtrip,{sel:"quadruped",q02:true,rover:true,reward:true,paid:420000});
 console.log("PASS: Q-02 mesh, gait, garage, mount/dismount, old-server no-charge gate and save roundtrip");
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

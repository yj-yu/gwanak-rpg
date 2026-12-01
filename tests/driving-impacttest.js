// node tests/run.js tests/driving-impacttest.js
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:780,height:650}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/Vehicles frame/.test(m.text()))errors.push(m.text());});
    await page.goto(process.argv[2]+"?role=student&rpg=1&server=off&gfx=low&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>document.querySelector("#loading")?.hidden&&window.__rpg?.started&&window.Roads?.ready&&window.Vitals&&window.Vehicles&&document.querySelector("#vh-btn"),null,{timeout:180000});
    await page.evaluate(()=>{
      const g=__g,V=Vehicles;
      GameMenu.hideTitle?.();GameMenu.close();g.closeCard();g.setSpeed(1);g.renderer.setPixelRatio(.5);
      Balance.pass(()=>{g.P.pay=7500000;});if(!V.buy("sedan"))throw Error("Could not buy sedan");
      [g.P.x,g.P.z]=g.GATE;if(!V.summon("sedan"))throw Error("Could not summon sedan");
      // Stage a parked car on an existing empty straight. Both cars subsequently
      // run through the same registry, frame hook and tyre solver used in play.
      let test;
      const nearGate=c=>Math.hypot(c.S[0].x-g.GATE[0],c.S[0].z-g.GATE[1]);
      for(const c of Roads.chains().slice().sort((a,b)=>nearGate(a)-nearGate(b))){
        if(c.len<50)continue;
        const q=c.S.find(q=>q.a.camp&&!q.v&&q.s>18&&q.s<c.len-18);if(!q)continue;
        const yaw=Math.atan2(q.tx,q.tz);
        if(g.npcs.some(n=>n.vis&&Math.hypot(q.x-n.x,q.z-n.z)<26)||
          [...CampusCars.candidates(q.x,q.z,25)].length||g.buses.some(n=>Math.hypot(n.x-q.x,n.z-q.z)<24))continue;
        let clear=true;for(let i=-14;i<14;i+=1.5)if(g.buildingAt(q.x+i*q.tx,q.z+i*q.tz))clear=false;
        if(clear){test={x:q.x,z:q.z,yaw};break;}
      }
      if(!test)throw Error("No clear road found for the trial");
      const {x,z,yaw}=test,y=Roads.vehH(x,z),d=V._D;
      const model=V.sharedModel({model:"sedan"});model.position.set(x,y,z);model.rotation.y=yaw;g.scene.add(model);
      CampusCars.register([{x,y,z,ry:yaw,model:"sedan"}],()=>model.visible,()=>({mesh:model,restore(){model.removeFromParent();}}));
      const target=[...CampusCars.parked(x,z,.1)][0];
      if(!target)throw Error("Parked target missing");
      const fx=Math.sin(yaw),fz=Math.cos(yaw);
      d.x=g.P.x=x-fx*6;d.z=g.P.z=z-fz*6;d.yaw=yaw;d.v=0;g.setSpeed(0);
      V.sharedPlace(d.mesh,{x:d.x,z:d.z,yaw,model:"sedan"});
      const injuries=[],hurt=Vitals.hurt;
      Vitals.hurt=(n,options)=>{const result=hurt(n,options);if(options.src==="crash")injuries.push(result.dmg);return result;};
      // Sample the actual matrices immediately before each body is drawn.
      function watch(mesh){
        const motion={height:0,pitch:0,landed:false};
        const previous=mesh.onBeforeRender;
        mesh.onBeforeRender=function(...args){
          previous.apply(this,args);
          const pose=mesh.userData.vp;if(!pose)return;
          const offset=mesh.position.y-pose.ty-pose.off,tilt=Math.abs(mesh.rotation.x-Math.max(-.4,Math.min(.4,pose.p)));
          motion.height=Math.max(motion.height,offset);motion.pitch=Math.max(motion.pitch,tilt);
          if(motion.height>.09&&Math.abs(offset)<.005)motion.landed=true;
        };
        return motion;
      }
      window.trial={g,V,d,target,test,hp:Vitals.hp,fx,fz,model,injuries,motion:[watch(d.mesh),watch(model)]};
    });
    await page.waitForTimeout(1200);
    await page.evaluate(()=>{trial.d.v=18;__g.setSpeed(1);});
    await page.waitForFunction(()=>trial.target.hp<100&&Vehicles.state().hp<100,null,{timeout:20000});
    await page.waitForFunction(()=>Math.hypot(trial.target.x-trial.test.x,trial.target.z-trial.test.z)>1,null,{timeout:20000});
    const hit=await page.evaluate(()=>{
      const {target,d,hp,test}=trial;__g.setSpeed(0);
      return {car:d.hp,other:target.hp,driver:Vitals.hp,initial:hp,injuries:trial.injuries.slice(),displacement:Math.hypot(target.x-test.x,target.z-test.z),pos:[target.x,target.z],selfSpeed:d.v};
    });
    assert.ok(hit.car<100&&hit.other<100&&hit.injuries.length===1&&hit.injuries[0]>0&&hit.displacement>1&&hit.selfSpeed<18,JSON.stringify(hit));
    await page.waitForTimeout(350);
    assert.deepEqual(await page.evaluate(()=>[trial.target.x,trial.target.z]),hit.pos,"a paused skid must stay still");
    await page.evaluate(()=>__g.setSpeed(1));
    await page.waitForFunction(()=>trial.motion.every(m=>m.landed),null,{timeout:20000});
    const motion=await page.evaluate(()=>trial.motion);
    assert.ok(motion.every(m=>m.height>.09&&m.pitch>.05),JSON.stringify(motion));
    const stored=await page.evaluate(()=>{__g.setSpeed(1);Vehicles.dismount(true);return RPGSave.collect().ext.vehicles.own.sedan.hp;});
    assert.equal(stored,hit.car);
    assert.ok(await page.evaluate(()=>Vehicles.repair("sedan")));
    assert.equal(await page.evaluate(()=>RPGSave.collect().ext.vehicles.own.sedan.hp),100);
    // Start at the same car's garage after repair, then run head-on into a real
    // building wall. A wreck must release the driver and use the existing faint path.
    await page.evaluate(()=>{
      const {g,V}=trial;if(!V.summon("sedan"))throw Error("Could not re-enter repaired car");
      let wall;
      for(const b of g.NAMED){
        for(let i=0;i<b.p.length;i++){
          const a=b.p[i],q=b.p[(i+1)%b.p.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);
          if(len<10)continue;
          for(const sign of [-1,1]){
            const fx=dz/len*sign,fz=-dx/len*sign,mx=(q[0]+a[0])*.5,mz=(q[1]+a[1])*.5,x=mx-fx*3.4,z=mz-fz*3.4;
            if(!g.buildingAt(mx+fx,mz+fz)||g.buildingAt(x,z)||!g.walkable(x,z)||g.npcs.some(n=>n.vis&&Math.hypot(n.x-x,n.z-z)<24))continue;
            wall={x,z,yaw:Math.atan2(fx,fz)};break;
          }
          if(wall)break;
        }
        if(wall)break;
      }
      if(!wall)throw Error("No solid wall found");
      V.setCondition(4);Object.assign(V._D,wall,{v:22});g.P.x=wall.x;g.P.z=wall.z;
      V.sharedPlace(V._D.mesh,{...wall,model:"sedan"});
    });
    await page.waitForFunction(()=>Vitals.fainting()&&!Vehicles.driving(),null,{timeout:20000});
    const wreck=await page.evaluate(()=>({hp:Vehicles._S.own.sedan.hp,canDrive:Vehicles.summon("sedan"),faints:Vitals.Z.faints}));
    assert.equal(wreck.hp,0);assert.equal(wreck.canDrive,false);assert.ok(wreck.faints>0);assert.deepEqual(errors,[]);
    console.log("PASS impact, displacement, player injury, pause, saved condition, garage repair and wreck",JSON.stringify({hit,motion,wreck}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

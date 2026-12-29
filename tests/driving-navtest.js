// node tests/run.js tests/driving-navtest.js [screenshot-directory]
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");

(async()=>{
  const args=process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser=await chromium.launch({args});
  const output=process.argv[3]&&process.argv[3]!=="."&&process.argv[3];
  if(output)fs.mkdirSync(output,{recursive:true});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:840}}),errors=[];
    // On software rendering, the wall time for a handful of game frames can
    // exceed the input timeout. Always wait for the actual navigation state.
    page.setDefaultTimeout(+process.env.TAP_TIMEOUT||120000);
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?role=student&server=off&tut=0&gfx=low",{waitUntil:"commit"});
    await page.waitForFunction(()=>document.querySelector("#loading")?.hidden&&window.__rpg?.started&&
      window.Roads?.drivingRoute&&window.ASSETS?.traffic?.length&&window.QuestNav?.path&&window.Vehicles?.nearby,
    null,{timeout:+process.env.BOOT_TIMEOUT||420000});
    const cold=await page.evaluate(()=>{
      const g=__g,original=g.buildingAt;let probes=0;
      g.buildingAt=(...args)=>{probes++;return original(...args);};
      try{
        const trip=Roads.drivingRoute(-210,-355,-226,-390);
        return {distance:trip?.distance,probes};
      }finally{g.buildingAt=original;}
    });
    assert.ok(cold.distance>30&&cold.distance<45&&cold.probes<1000,
      "A short trip at the gate should only check its local streets "+JSON.stringify(cold));
    const junction=await page.evaluate(()=>Roads.drivingRoute(-1122.7,-1117,-986.1,-806.5)?.distance);
    assert.ok(junction>540&&junction<565,"The one-way endpoint must remain reachable from the connecting street");
    if(!output)await page.evaluate(()=>__g.renderer.setPixelRatio(.5));
    await page.evaluate(async()=>{
      const car=ASSETS.traffic.find(v=>v.lane<3&&v.o.visible&&v.o.name==="avante"),o=car.o,g=__g;
      // Road checks take different numbers of traffic ticks on different GPUs.
      // Start on the gate approach. Past the turn, the route points backwards.
      car.s=11;car.dir=1;car.yaw=null;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      g.closeCard();g.P.x=o.position.x+Math.cos(o.rotation.y)*1.8;g.P.z=o.position.z-Math.sin(o.rotation.y)*1.8;
      g.P.mt=null;g.P.route=[];g.camDist=32;
    });
    await page.keyboard.press("e");
    await page.waitForFunction(()=>Vehicles.state().source==="traffic"&&Vehicles.driving());
    await page.keyboard.down("Space");
    await page.keyboard.press("m");
    await page.locator("#ui-search").fill("60");
    await page.locator("#ui-results button").first().click();
    assert.match(await page.locator("#ui-go").innerText(),/차량/);
    await page.locator("#ui-go").click();
    await page.waitForFunction(()=>QuestNav.path()?.mode==="drive"&&QuestNav.current()?.b?.dong==="60");
    await page.keyboard.press("g");
    assert.equal(await page.evaluate(()=>!!QuestNav.auto),false,"Driving directions must leave the player at the wheel");
    const inspect=()=>page.evaluate(()=>{
      const g=__g,route=QuestNav.path(),objective=QuestNav.current(),marker=g.scene.getObjectByName("quest-navigation-marker");
      const marks=g.scene.getObjectByName("quest-navigation-trail"),view=g.camera;
      const proj=new THREE.Vector3(),matrix=new THREE.Matrix4(),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
      const asphalt=[],blocks=[];
      g.scene.traverse(o=>{
        if(!o.isMesh||(o.name!=="roads-asphalt"&&o.name!=="roads-sidewalk"))return;
        (o.name==="roads-asphalt"?asphalt:blocks).push([o,new THREE.Box3().setFromObject(o)]);
      });
      // Some surveyed lanes share the sidewalk mesh. Match the actual span,
      // including each end's width. The nearest road can be a different branch.
      const stone=[];
      for(const {S} of Roads.chains())for(let i=1;i<S.length;i++){
        const p=S[i-1],q=S[i],f=Survey.finish(p.a.i,(p.x+q.x)/2,(p.z+q.z)/2);
        if(f&&!f[1]&&f[0]>=2&&f[0]<=4)stone.push({p,q,kind:f[0]+9});
      }
      function cast(x,z){
        const targets=list=>list.filter(([,b])=>x>=b.min.x-.01&&x<=b.max.x+.01&&z>=b.min.z-.01&&z<=b.max.z+.01).map(([o])=>o);
        ray.set(proj.set(x,Roads.vehH(x,z)+6,z),down);
        const hit=ray.intersectObjects(targets(asphalt),false)[0];
        if(hit)return hit.point.y;
        if(!Roads.isRoad(x,z)||!Roads.roadAt(x,z))return;
        for(const h of ray.intersectObjects(targets(blocks),false)){
          const lane=h.object.geometry.attributes.gwLane;
          if(!lane)continue;
          const {a,b,c}=h.face;
          for(const {p,q,kind} of stone){
            const reach=Math.max(p.a.h,q.a.h)+.6;
            if(Math.hypot(x-p.x,z-p.z)>reach+q.s-p.s||q.s<=p.s)continue;
            if([a,b,c].every(i=>{
              const s=lane.getZ(i),t=(s-p.s)/(q.s-p.s),half=p.a.h+t*(q.a.h-p.a.h);
              return s>=p.s-.01&&s<=q.s+.01&&Math.abs(lane.getY(i)-64*kind-2*(half+.25)*1.03)<.01;
            }))return h.point.y;
          }
        }
      }
      function pavedAt(x,z){
        const centre=cast(x,z);if(centre!=null)return centre;
        // Shared Float32 triangle edges can miss a ray at the exact survey point.
        // Require visible paving on all four sides of such a seam, within 1 cm.
        const around=[cast(x-.01,z),cast(x+.01,z),cast(x,z-.01),cast(x,z+.01)];
        return around.every(h=>h!=null)?around[0]:null;
      }
      let visible=0,onRoad=0,heightError=0;
      const off=[];
      for(let i=0;i<marks.count;i++){
        marks.getMatrixAt(i,matrix);
        const p=new THREE.Vector3().setFromMatrixPosition(matrix).applyMatrix4(marks.matrixWorld),surface=pavedAt(p.x,p.z);
        if(surface!=null)onRoad++;
        else off.push([p.x,p.z]);
        heightError=Math.max(heightError,Math.abs(p.y-.14-Roads.vehH(p.x,p.z)));
        const ndc=p.clone().project(view);
        if(Math.abs(ndc.x)<.98&&Math.abs(ndc.y)<.98&&ndc.z>=-1&&ndc.z<=1)visible++;
      }
      let samples=0;const misses=[];
      if(route.mode==="drive"){
        for(let i=1;i<route.pts.length;i++){
          const a=route.pts[i-1],b=route.pts[i],parts=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3));
          for(let j=1;j<=parts;j++){
            const x=a[0]+(b[0]-a[0])*j/parts,z=a[1]+(b[1]-a[1])*j/parts;
            samples++;if(pavedAt(x,z)==null)misses.push([x,z]);
          }
        }
      }
      return {mode:route.mode,approach:route.approach,goal:[objective.gx,objective.gz],building:[objective.x,objective.z],
        endpoint:route.pts.at(-1),pin:[marker.position.x,marker.position.z],pinVisible:marker.visible,
        arrows:marks.count,onRoad,visible,heightError,off,samples,misses};
    });
    await page.waitForFunction(()=>{
      const p=QuestNav.path(),mark=__g.scene.getObjectByName("quest-navigation-marker")?.position;
      return p?.approach&&mark&&Math.hypot(mark.x-p.approach[0],mark.z-p.approach[1])<.15&&
        __g.scene.getObjectByName("quest-navigation-trail")?.count>3;
    });
    await page.waitForFunction(()=>{
      const pin=document.querySelector("#qn-pin"),tracker=document.querySelector("#qn-tracker"),
        marker=__g.scene.getObjectByName("quest-navigation-marker");
      return pin?.hidden&&tracker?.classList.contains("qn-driving")&&getComputedStyle(tracker).display==="none"&&
        marker?.visible&&!marker.userData.beam.visible&&!marker.userData.gem.visible;
    });
    const drive=await inspect(),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    console.log("Driving route",JSON.stringify({...drive,misses:drive.misses.slice(0,6),off:drive.off.slice(0,5)}));
    assert.ok(drive.samples>60&&drive.misses.length===0,"Route left rendered driving surface "+JSON.stringify(drive.misses.slice(0,12)));
    assert.ok(drive.arrows>8&&drive.onRoad===drive.arrows&&drive.visible>=2&&drive.heightError<.055,"Driving arrows leave the road or camera");
    assert.ok(drive.pinVisible&&dist(drive.pin,drive.approach)<.15&&dist(drive.endpoint,drive.approach)<.2&&dist(drive.approach,drive.goal)>3,
      "Road destination must be marked separately from the entrance "+JSON.stringify(drive));
    await page.keyboard.up("Space");
    if(output){
      await page.keyboard.press("h");
      await page.evaluate(()=>{window.UIOpt?.set("lbNpc",false);window.UIOpt?.set("lbTitle",false);window.Labels?.apply();});
      await page.waitForFunction(()=>!document.querySelector("#tour-stamp:not([hidden])"));
    }
    // Exercise the same stop and dismount whether or not we save a picture.
    await page.keyboard.down("w");
    try{
      await page.waitForFunction(()=>Vehicles.state().v>3);
      if(output)await page.screenshot({path:path.join(output,"driving-directions.png")});
    }finally{await page.keyboard.up("w");}
    await page.keyboard.down("Space");
    try{
      await page.waitForFunction(()=>Math.abs(Vehicles.state().v)<.05);
      if(output)await page.keyboard.press("h");
    }finally{await page.keyboard.up("Space");}
    await page.keyboard.press("e");
    await page.waitForFunction(()=>{
      const it=QuestNav.current(),mark=__g.scene.getObjectByName("quest-navigation-marker")?.position;
      return !Vehicles.driving()&&QuestNav.path()?.mode==="walk"&&it&&mark&&Math.hypot(mark.x-it.x,mark.z-it.z)<1;
    });
    await page.waitForFunction(()=>!VehicleEntry.pulling(__g.P.obj));
    await page.waitForFunction(()=>{
      const marker=__g.scene.getObjectByName("quest-navigation-marker"),tracker=document.querySelector("#qn-tracker");
      return marker?.visible&&marker.userData.gem.visible&&!tracker?.classList.contains("qn-driving");
    });
    const foot=await inspect();
    assert.ok(foot.approach===null&&dist(foot.endpoint,drive.goal)<1&&dist(foot.pin,foot.building)<1&&foot.pinVisible,
      "Exiting should restore the same destination's walking route and marker "+JSON.stringify(foot));
    await page.keyboard.press("e");
    await page.waitForFunction(()=>Vehicles.driving());
    // Hold the brake when selecting pins. Traffic keeps moving under the map.
    await page.keyboard.down("Space");
    await page.waitForFunction(()=>Math.abs(Vehicles.state().v)<.05);
    const points=await page.evaluate(()=>{
      const {x,z,yaw}=Vehicles.state();
      // Select two distinct pins along the straight section before the bend.
      return [19,34].map(d=>[x+Math.sin(yaw)*d,z+Math.cos(yaw)*d]);
    });
    // The same canvas click and Shift-click as a player; just centre the large map
    // on the chosen nearby road so the test can hit the exact two world points.
    for(let i=0;i<points.length;i++){
      await page.evaluate(([x,z])=>__ui.focusAt(x,z,3),points[i]);
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      await page.locator("#ui-mapc").click({modifiers:i?["Shift"]:[]});
      await page.waitForFunction(n=>QuestNav.waypoints().length===n,i+1);
    }
    const destinations=await page.evaluate(()=>QuestNav.waypoints());
    assert.equal(destinations.length,2,"Shift-click should add a driving waypoint");
    await page.locator('#ui-pick [data-mode="drive"]').first().click();
    await page.waitForFunction(()=>!__ui.mapOpen&&QuestNav.path()?.mode==="drive");
    await page.keyboard.up("Space");
    await page.keyboard.down("w");
    try{
      await page.waitForFunction(id=>QuestNav.current()?.id===id,destinations[1].id);
      await page.waitForFunction(()=>QuestNav.path()?.left<7);
    }catch(e){
      const status=await page.evaluate(()=>({car:Vehicles.state(),path:QuestNav.path(),goal:QuestNav.current()?.id,
        controls:document.querySelector("#vh-hud")?.innerText}));
      throw new Error("Could not reach the driving waypoint: "+JSON.stringify(status),{cause:e});
    }finally{await page.keyboard.up("w");}
    assert.ok(await page.evaluate(()=>Vehicles.driving()&&!QuestNav.auto),"The driver keeps control at the waypoint");
    assert.equal(await page.evaluate(()=>QuestNav.waypoints().length),1,"The driver must keep the final destination until exiting");
    await page.keyboard.down("Space");
    try{await page.waitForFunction(()=>Math.abs(Vehicles.state().v)<.05);}
    finally{await page.keyboard.up("Space");}
    await page.keyboard.press("e");
    await page.waitForFunction(()=>!Vehicles.driving());
    // The car stops in its lane. The remaining metres to the actual map pin are walked.
    const last=destinations[1];
    await page.evaluate(({x,z})=>{const g=__g;g.camYaw=Math.atan2(g.P.x-x,g.P.z-z);},last);
    await page.keyboard.down("w");
    try{
      await page.waitForFunction(({x,z})=>!QuestNav.waypoints().length||Math.hypot(__g.P.x-x,__g.P.z-z)<1.5,last);
    }finally{await page.keyboard.up("w");}
    await page.waitForFunction(()=>QuestNav.waypoints().length===0);
    console.log("Passed the first waypoint, completed the last on foot",destinations.map(w=>[w.x,w.z]));
    assert.deepEqual(errors,[]);
    console.log("Walking destination",foot.endpoint);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

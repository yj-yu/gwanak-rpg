// Local full-game checks for the science wings and their pedestrian approaches.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] : []
  });
  try {
    const page = await browser.newPage();
    const url = new URL(process.argv[2]);
    url.searchParams.set("server", "off");
    await page.goto(url.href, {waitUntil:"domcontentloaded"});
    await page.waitForFunction(() => window.ZoneNatsci?.ready && window.ZoneSouth?.ready && window.Roads?.ready && window.RetainingWalls?.ready, null, {timeout:120000});
    const result = await page.evaluate(() => {
      const g=__g, ids="19 21 22 23 24 25 27 28 29 66 69 139-1 141 142 143".split(" ");
      const models=Object.fromEntries(ids.map(id=>[id,ZoneNatsci.stats[id]?.tris || 0]));
      const lab=g.BYDONG.get("23"), stair=g.BYDONG.get("141");
      const hit=(b,p,y,dy)=>{
        b.mesh.updateWorldMatrix(true,false);
        const ray=new THREE.Raycaster(new THREE.Vector3(p[0],y,p[1]),new THREE.Vector3(0,dy,0),0,8);
        return ray.intersectObject(b.mesh,false)[0]?.point.y;
      };
      const tunnel=[];
      for(let i=0;i<=12;i++){
        const t=i/12,p=[-19.87+7.56*t,377.43-16.65*t],y=g.standingHeight(...p);
        tunnel.push({clear:!g.buildingAt(...p),headroom:(hit(lab,p,y+.32,1)??-10)-y});
      }
      const wingSolid=g.buildingAt(-10,374)===lab;
      const steps=[];
      for(let i=1;i<20;i++){
        const t=i/20,p=[237.8+7.15*t,716.25-6.75*t],y=g.standingHeight(...p);
        steps.push({clear:!g.buildingAt(...p),y,error:Math.abs((hit(stair,p,y+.25,-1)??-10)-y)});
      }
      const paths=[[-89.1,504.2,-75.3,455],[212.2,621,236,621.3]].map(([ax,az,bx,bz])=>{
        const road=g.D.r.find(r=>r.p[0][0]===ax && r.p[0][1]===az && r.p.at(-1)[0]===bx && r.p.at(-1)[1]===bz);
        if(!road)return null;
        let blocked=0, maxSlope=0;
        for(let i=1;i<road.p.length;i++){
          const a=road.p[i-1],b=road.p[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);
          for(let k=0;k<=n;k++)if(g.buildingAt(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n))blocked++;
          maxSlope=Math.max(maxSlope,Math.abs(g.standingHeight(...a)-g.standingHeight(...b))/Math.hypot(b[0]-a[0],b[1]-a[1]));
        }
        const first=g.nearestNode(ax,az),last=g.nearestNode(bx,bz);
        return {type:road.t,blocked,maxSlope,heights:road.p.map(q=>g.standingHeight(...q)),nodes:g.astar(first,last)?.length};
      });
      // The upper car park is accessed from the last, level span. The
      // pharmacy mesh used to draw its own second wall across this gap.
      const entrance=[];
      for(let i=0;i<=60;i++){
        const p=[226.6+3.85*i/60,577.29+2.13*i/60],y=g.standingHeight(...p);
        const top=hit(g.BYDONG.get("142"),p,y+3,-1);
        if(top!=null&&top-y>.16)entrance.push([i,top-y]);
      }
      // The canopy, number plate and door belong together over the paved landing.
      const hall=g.BYDONG.get("142"),stop=[231.05914,582.88517],sy=g.standingHeight(...stop);
      const plaque=hall.mesh.getObjectByName("campus-inscriptions")?.userData.inscriptions?.find(a=>a.id==="142-entry");
      const face=new THREE.Raycaster(new THREE.Vector3(stop[0],sy+1.65,stop[1]),new THREE.Vector3(.987,0,.161).normalize(),0,3);
      const old=[218.54,581.3],fy=g.standingHeight(...old);
      const portal={overLane:hit(hall,old,fy+.4,1)??null,
        headroom:hit(hall,[231.65,582.96],sy+.4,1)-sy,
        glazing:face.intersectObject(hall.mesh,false)[0]?.distance,
        sign:plaque&&[Math.hypot(plaque.c[0]-stop[0],plaque.c[1]-stop[1]),plaque.y-sy,plaque.n[0]]};
      const drive={step:0,error:0,blocked:0,lip:0},pavement={mesh:g.scene.getObjectByName("rwall-misc")};
      drive.ground=Infinity;
      // Both ends of the asphalt plane abut the cut hillside. Check the upper
      // corner and the two walls rather than just the middle of the driveway.
      for(const p of [[231.1,577.8],[232.6,577.93],[231,579.15],[232.45,580.9],[231.05,592.75],[229.8,598.7]]){
        const y=g.standingHeight(...p);
        drive.ground=Math.min(drive.ground,y-Roads.groundHeight(...p));
        drive.error=Math.max(drive.error,Math.abs((hit(pavement,p,y+.5,-1)??-10)-y));
      }
      // The road shoulder is a separate render layer. Its height isn't in standingHeight.
      const edge={mesh:Roads.root.getObjectByName("roads-chunk-0,1").getObjectByName("roads-plain")};
      // Five parallel lines sampled every 2.5 cm from the lane into the car park.
      for(let col=-2;col<=2;col++){
        let last;
        for(let i=0;i<=106;i++){
          const d=1.5+i*.025,side=col*.4,p=[226.6+d*.875-side*.484,577.29+d*.484+side*.875];
          const y=g.standingHeight(...p);
          if(last!=null)drive.step=Math.max(drive.step,Math.abs(last-y));
          if(g.buildingAt(...p))drive.blocked++;
          if(d>=2.25&&d<=3.35&&i%2===0&&col%2===0){
            const raised=hit(edge,p,y+.45,-1);
            if(raised!=null)drive.lip=Math.max(drive.lip,raised-y);
          }
          if(d>=2.25&&d<=3.85)drive.error=Math.max(drive.error,Math.abs((hit(pavement,p,y+.4,-1)??-10)-y));
          last=y;
        }
      }
      const bridge=g.BYDONG.get("143"),back=new THREE.Vector3(-.838*Math.cos(.43),Math.sin(.43),-.545*Math.cos(.43)).normalize();
      const view={old:0,hidden:0,min:19,outside:null};
      bridge.mesh.updateWorldMatrix(true,false);
      // The lower west return has almost the same normal as the long street frontage.
      // Walk the 14.5 m edge at eye height, including the recessed arrival doors.
      view.returnHits=[];
      const towards=new THREE.Vector3(10.4,0,10.1).normalize();
      for(let j=0;j<12;j++){
        const t=(j+.5)/12,x=165-10.1*t-1.48*towards.x,z=410.2+10.4*t-1.48*towards.z;
        const eye=new THREE.Vector3(x,g.standingHeight(x,z)+1.65,z);
        const hit=new THREE.Raycaster(eye,towards,0,4.2).intersectObject(bridge.mesh,false)[0];
        view.returnHits.push(hit?.distance||0);
      }
      for(let i=0;i<=80;i++){
        const x=139.1383+(153.54-139.1383)*i/80,z=410.0782+(419.46-410.0782)*i/80;
        const eye=new THREE.Vector3(x,g.standingHeight(x,z)+1.65,z);
        const limit=ZoneNatsci.bridgeCameraLimit(eye,back.x,back.z,back.y,19);
        const wall=new THREE.Raycaster(eye,back,0,19).intersectObject(bridge.mesh,false)[0];
        if(wall)view.old++;
        if(wall&&wall.distance<limit)view.hidden++;
        view.min=Math.min(view.min,limit);
      }
      const east={x:177,z:425,y:g.standingHeight(177,425)+1.65};
      view.outside=ZoneNatsci.bridgeCameraLimit(east,.35,.84,.42,19);
      return {view,drive,portal,models,entrance,plant:g.B.some(b=>b.mesh&&ZoneSouth.keyOf(b)==="68"),tunnel,wingSolid,steps,paths,
        classrooms:[lab.fl,g.BYDONG.get("25").fl],error:ZoneNatsci.error};
    });
    console.log(JSON.stringify(result));
    assert.ok(!result.error && Object.values(result.models).every(n=>n>0) && result.plant);
    assert.deepEqual(result.classrooms,[4,4]);
    assert.deepEqual(result.entrance,[],"142 driveway must not have a second stone wall");
    assert.ok(result.view.returnHits.every(d=>d>1.25&&d<1.8),"143 west ground floor has no gap or projecting wall");
    assert.ok(result.view.returnHits.slice(-2).some(d=>d>1.64),"143 west doors have a recessed glass panel");
    assert.ok(result.view.old>20&&!result.view.hidden&&result.view.min>1.5&&result.view.outside===19,"keep the west approach visible and the courtyard distance unchanged");
    assert.ok(result.drive.ground>.004,"asphalt above terrain at the uphill turn and facade");
    assert.ok(result.drive.lip<.03,"no raised kerbstones across the 142 driveway");
    assert.ok(result.drive.step<.03&&result.drive.error<.012&&!result.drive.blocked,"continuity and mesh agreement at the 142 ramp");
    const {overLane,headroom,glazing,sign}=result.portal;
    assert.equal(overLane,null,"no floating canopy in the road");
    assert.ok(headroom>2.72&&headroom<2.98&&glazing>1.72&&glazing<1.91,"door pocket and shelter at the walk destination");
    assert.ok(sign&&sign[0]<.4&&sign[1]>headroom&&sign[1]<headroom+.2&&sign[2]<-.95,"plate faces the arrival");
    assert.ok(result.tunnel.every(p=>p.clear && p.headroom>1.85) && result.wingSolid,"23 passage and adjacent wing");
    assert.ok(result.steps.every(p=>p.clear && p.error<.08) && result.steps.at(-1).y-result.steps[0].y>2,"141 stair standing and mesh heights");
    assert.deepEqual(result.paths.map(p=>p?.type),["pedestrian","service"]);
    assert.ok(result.paths.every(p=>!p.blocked && p.nodes>1),"Both routes must connect and clear the footprint polygons");
    assert.ok(result.paths.every(p=>p.maxSlope<.16),"Connected lane grades");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

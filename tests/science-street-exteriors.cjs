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
    await page.waitForFunction(() => window.ZoneNatsci?.ready && window.ZoneSouth?.ready && window.Roads?.ready, null, {timeout:120000});
    const result = await page.evaluate(() => {
      const g=__g, ids="19 21 22 23 24 25 27 28 29 66 69 139-1 141 142".split(" ");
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
      return {models,entrance,plant:g.B.some(b=>b.mesh&&ZoneSouth.keyOf(b)==="68"),tunnel,wingSolid,steps,paths,
        classrooms:[lab.fl,g.BYDONG.get("25").fl],error:ZoneNatsci.error};
    });
    console.log(JSON.stringify(result));
    assert.ok(!result.error && Object.values(result.models).every(n=>n>0) && result.plant);
    assert.deepEqual(result.classrooms,[4,4]);
    assert.deepEqual(result.entrance,[],"142 driveway must not have a second stone wall");
    assert.ok(result.tunnel.every(p=>p.clear && p.headroom>1.85) && result.wingSolid,"23 passage and adjacent wing");
    assert.ok(result.steps.every(p=>p.clear && p.error<.08) && result.steps.at(-1).y-result.steps[0].y>2,"141 stair standing and mesh heights");
    assert.deepEqual(result.paths.map(p=>p?.type),["pedestrian","service"]);
    assert.ok(result.paths.every(p=>!p.blocked && p.nodes>1),"Both routes must connect and clear the footprint polygons");
    assert.ok(result.paths.every(p=>p.maxSlope<.16),"Connected lane grades");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

// Verify that both parking lanes are rendered, traversable and agree with the
// vehicle controller after the terrain has been graded at each graphics tier.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.CHROME || undefined,
    args:process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] : []
  });
  try {
    for (const [quality,width,height] of [["low",500,740],["high",1200,800]]) {
      const page = await browser.newPage({viewport:{width,height}});
      const url = new URL(process.argv[2]);
      url.searchParams.set("server","off");url.searchParams.set("gfx",quality);
      await page.goto(url.href,{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.ZoneSouth?.ready && window.Roads?.ready,null,{timeout:150000});
      const result = await page.evaluate(() => {
        const g=window.__g, b=g.BYDONG.get("917"), garage=window.Parking917, ray=new THREE.Raycaster();
        const down=new THREE.Vector3(0,-1,0), west=new THREE.Vector3(-1,0,0);
        const lanes=[];
        for (const side of [-1,1]) {
          const z=garage.centre+side*1.8;
          for(let x=garage.back+.8;x<=garage.road;x+=.25){
            const y=g.standingHeight(x,z);
            ray.set(new THREE.Vector3(x,y+.70,z),down);
            const paving=ray.intersectObject(b.mesh,false)[0];
            if(!paving || Math.abs(paving.point.y-y)>.035 || Roads.groundHeight(x,z)>y+.02)
              throw Error("Parking ramp is buried or misses the walking surface at "+[x,z]);
            if(g.buildingAt(x,z,.30) || Math.abs(Roads.vehH(x,z)-y)>.005)
              throw Error("Parking ramp is blocked at "+[x,z]);
          }
          ray.set(new THREE.Vector3(garage.road,g.standingHeight(garage.front,z)+1.60,z),west);
          lanes.push(ray.intersectObject(b.mesh,false)[0]?.point.x);
        }
        return {lanes,back:garage.back,
          rear:g.buildingAt(garage.back-.10,garage.centre-1.8)?.dong,
          island:g.buildingAt(garage.front-2,garage.centre)?.dong};
      });
      assert.ok(result.lanes.every(x=>Math.abs(x-result.back)<.12),"both lanes open to the retaining wall");
      assert.equal(result.rear,"917");assert.equal(result.island,"917");
      console.log(quality,result);
      await page.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

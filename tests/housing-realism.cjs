// The Daelim street opening, staff-apartment balconies and drawable south-zone signs.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] : []
  });
  try {
    for (const [quality, width, height] of [["low", 500, 730], ["high", 1280, 800]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const url = new URL(process.argv[2]);
      url.searchParams.set("server","off");
      url.searchParams.set("gfx",quality);
      await page.goto(url.href, {waitUntil:"domcontentloaded"});
      await page.waitForFunction(() => window.ZoneSouth?.ready && window.Roads?.ready, null, {timeout:120000});
      const result = await page.evaluate(() => {
        const g = window.__g, buildings = g.B;
        const daelim = buildings.find(b => ZoneSouth.keyOf(b) === "137-2");
        const staff = buildings.find(b => ZoneSouth.keyOf(b) === "936");
        const [a,b] = daelim.p.slice(1,3);
        const span = Math.hypot(b[0]-a[0],b[1]-a[1]), nx = -(b[1]-a[1])/span, nz = (b[0]-a[0])/span;
        const ray = new THREE.Raycaster();
        function firstHit(mesh, x, y, z, direction) {
          ray.set(new THREE.Vector3(x,y,z),direction);
          mesh.updateWorldMatrix(true,false);
          return ray.intersectObject(mesh,false)[0];
        }
        const midpoint = .805;
        const depths = [8,11,14].map(h => {
          const hit = firstHit(daelim.mesh, a[0]+(b[0]-a[0])*midpoint+3*nx,daelim.top-h,
            a[1]+(b[1]-a[1])*midpoint+3*nz,new THREE.Vector3(-nx,0,-nz));
          return hit?.distance-3;
        });
        const geometry = daelim.mesh.geometry;
        const signGroup = geometry.groups.find(group => group.materialIndex === 2);
        const tex = daelim.mesh.material[2].map.image;
        const uv = geometry.attributes.uv, u = [], v = [];
        for(let k=signGroup.start; k<signGroup.start+6; k++){
          const ix = geometry.index.getX(k);
          u.push(uv.getX(ix));v.push(uv.getY(ix));
        }
        const x0=Math.floor(Math.min(...u)*tex.width), y0=Math.floor((1-Math.max(...v))*tex.height);
        const w=Math.round((Math.max(...u)-Math.min(...u))*tex.width);
        const h=Math.round((Math.max(...v)-Math.min(...v))*tex.height);
        const ink = (w && h) ? tex.getContext("2d").getImageData(x0,y0,w,h).data.filter((a,i)=>i%4===3 && a>100).length : 0;
        // Rays at each of the three north blocks should hit white balcony slabs
        // outside the room line. Compare both sides of the change in elevation.
        const side = new THREE.Vector2(.93525,-.35399), inward = new THREE.Vector2(.35399,.93525);
        const along=staff.p.map(p=>side.dot(new THREE.Vector2(...p)));
        const deep=staff.p.map(p=>inward.dot(new THREE.Vector2(...p)));
        const u0=Math.min(...along), range=Math.max(...along)-u0, v0=Math.min(...deep);
        function world(t,d) {return side.clone().multiplyScalar(u0+t*range).addScaledVector(inward,v0+d);}
        const topOfSlab = staff.top-.88, storey = (30.5-.88)/10;
        const balconies=[[0,.27,4,8,.9],[.27,.72,6,10,3.15],[.72,1,4,9,.45]].map(([l,r,bays,storeys,front])=>{
          // Viewer faces southeast: westward is screen-right on this elevation.
          const p=world(r-(r-l)*1.5/bays,front-.70);
          const y=topOfSlab-(10-storeys)*storey-2.0*storey;
          return firstHit(staff.mesh,p.x,y+.95,p.y,new THREE.Vector3(0,-1,0))?.distance;
        });
        let clearance=Infinity,maxError=0;
        for(let i=1;i<=15;i++)for(let d=-7.6;d<=-.1;d+=.73){
          const p=world(i/16,d),walk=Roads.surfaceH(p.x,p.y);
          const hit=firstHit(staff.mesh,p.x,walk+1.0,p.y,new THREE.Vector3(0,-1,0));
          if(!hit)throw Error("Missing paved approach");
          maxError=Math.max(maxError,Math.abs(hit.point.y-walk));
          clearance=Math.min(clearance,hit.point.y-Roads.groundHeight(p.x,p.y));
        }
        return {floors:[daelim.fl,staff.fl], heights:[daelim.h,staff.h],depths,ink,balconies,clearance,maxError};
      });
      assert.deepEqual(result.floors,[5,10]);assert.deepEqual(result.heights,[20.1,30.5]);
      assert.ok(result.depths.every(x=>x>3.6 && x<4.3),"the three-storey entrance is recessed");
      assert.ok(result.ink>80,"137-2 must have legible pixels in the shared sign atlas");
      assert.ok(result.balconies.every(x=>x>.76 && x<1.10),"all three wings have projecting balcony slabs");
      assert.ok(result.clearance>-.025 && result.maxError<.012,"walk height and visible pavement must coincide");
      console.log(quality, JSON.stringify(result));
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});

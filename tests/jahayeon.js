// node tests/run.js tests/jahayeon.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const page = await browser.newPage({viewport:{width:900,height:600}});
    await page.goto(process.argv[2]+"?server=off&role=student&tut=0&gfx="+(process.env.POND_GFX||"low"),{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Landmarks?.ready&&window.Roads?.ready&&window.RealDetails?.ready,null,{timeout:150000});
    const result = await page.evaluate(() => {
      const g=window.__g,pond=window.Jahayeon,shore=g.JAHA.p;
      const ground=g.scene.getObjectByName("jahayeon-ground").parent;
      const water=g.scene.getObjectByName("lm-jaha-water");
      const ray=new THREE.Raycaster(),eye=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
      const depths=[];
      for(let x=76.5;x<117;x+=2)for(let z=131.5;z<166;z+=2){
        if(PondTerrain.shoreDistance(x,z,shore)<.7)continue;
        ray.set(eye.set(x,180,z),down);
        const surface=ray.intersectObject(water,false)[0],bed=ray.intersectObject(ground,false)[0];
        if(!surface||!bed)throw Error("Missing surface or bed at "+[x,z]);
        depths.push(surface.point.y-bed.point.y);
        if(Math.abs(bed.point.y-Roads.groundHeight(x,z))>.025)throw Error("Ground mismatch at "+[x,z]);
      }
      const floors=[[shore[4],shore[0],.65],[shore[1],shore[2],1.2]].map(([a,b,inset])=>{
        const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
        const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
        const side=PondTerrain.shoreDistance(x-uz,z+ux,shore)>0?1:-1;
        return Roads.surfaceH(x-uz*side*inset,z+ux*side*inset)-pond.waterY;
      });
      return {samples:depths.length,minDepth:Math.min(...depths),maxDepth:Math.max(...depths),deckHeights:floors};
    });
    assert.ok(result.samples>120&&result.minDepth>.1&&result.maxDepth>1.5,JSON.stringify(result));
    assert.ok(result.deckHeights.every(h=>h>.2&&h<.6),JSON.stringify(result));
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

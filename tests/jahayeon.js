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
    await page.waitForFunction(()=>window.__rpg?.started&&window.Landmarks?.ready&&window.Roads?.ready&&window.RealDetails?.ready&&window.ZoneHumSoc?.ready,null,{timeout:150000});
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
      const cafe=g.BYDONG.get("109"),[a,b]=cafe.p,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const bays=Math.round(len/3.6),mid=(bays-1.5)/bays;
      const cafeSteps=[];
      cafe.mesh.updateWorldMatrix(true,false);
      for(const off of [5.72,3.86,3.44,3.02,2.61,2.20,1.80,1.40,.7]){
        const x=a[0]+dx*mid-dz/len*off,z=a[1]+dz*mid+dx/len*off;
        const y=Roads.surfaceH(x,z);
        ray.set(eye.set(x,y+.74,z),down);
        const hit=ray.intersectObject(cafe.mesh,false)[0];
        if(!hit||g.buildingAt(x,z))throw Error("Unwalkable cafeteria stair at "+off);
        cafeSteps.push({offset:off,y,error:Math.abs(hit.point.y-y)});
      }
      for(const shift of [-1.6,-.6,.75,1.72])for(const off of [4.1,4.8,5.5]){
        const x=a[0]+dx*mid+(dx*shift-dz*off)/len,z=a[1]+dz*mid+(dz*shift+dx*off)/len;
        const y=Roads.surfaceH(x,z);ray.set(eye.set(x,y+.68,z),down);
        const drawn=ray.intersectObject(cafe.mesh,false)[0]?.point.y;
        if(drawn==null||Math.abs(drawn-y)>.01)throw Error("Forecourt height mismatch at "+[x,z]);
      }
      return {cafeSteps,samples:depths.length,minDepth:Math.min(...depths),maxDepth:Math.max(...depths),deckHeights:floors};
    });
    assert.ok(result.samples>120&&result.minDepth>.1&&result.maxDepth>1.5,JSON.stringify(result));
    assert.ok(result.deckHeights.every(h=>h>.2&&h<.6),JSON.stringify(result));
    assert.ok(result.cafeSteps.every(step=>step.error<.012),JSON.stringify(result.cafeSteps));
    for(let i=3;i<result.cafeSteps.length;i++){
      const rise=result.cafeSteps[i].y-result.cafeSteps[i-1].y;
      assert.ok(Math.abs(rise-.161)<.003,JSON.stringify({i,rise}));
    }
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

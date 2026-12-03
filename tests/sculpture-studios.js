// node tests/run.js tests/sculpture-studios.js
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

(async()=>{
  const browser=await chromium.launch({
    args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
  });
  try{
    const page=await browser.newPage({viewport:{width:820,height:600}});
    await page.goto(process.argv[2]+"?server=off&tut=0&role=student&gfx=low",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.SculptureStudios&&window.Roads?.ready,null,{timeout:150000});
    const results=await page.evaluate(()=>{
      const g=__g,ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
      return ["52-2","207"].map(num=>{
        const b=g.BYDONG.get(num),mesh=b.mesh.getObjectByName("sculpture-studio-"+num);
        mesh.updateWorldMatrix(true,false);
        const axis=new THREE.Vector2(b.p[1][0]-b.p[0][0],b.p[1][1]-b.p[0][1]).normalize();
        const at=(u,v)=>[b.c[0]+axis.x*u-axis.y*v,b.c[1]+axis.y*u+axis.x*v];
        const halfWidth=Math.hypot(b.p[3][0]-b.p[0][0],b.p[3][1]-b.p[0][1])/2;
        const rays=(u,v)=>{
          const [x,z]=at(u,v);ray.set(new THREE.Vector3(x,120,z),down);
          return ray.intersectObject(mesh,false).map(hit=>hit.point.y);
        };
        let maxGap=0,points=0;
        for(let u=-7;u<=7;u+=.72)for(let v=-halfWidth+.4;v<halfWidth;v+=.63){
          const [x,z]=at(u,v);
          if(g.buildingAt(x,z))continue;
          const height=Roads.surfaceH(x,z),hits=rays(u,v);
          maxGap=Math.max(maxGap,Math.min(...hits.map(y=>Math.abs(y-height))));
          points++;
        }
        return {num,points,maxGap,height:rays(0,num==="207"?halfWidth-.16:0)[0]-SculptureStudios.floorAt(...b.c),
          entranceOpen:!g.buildingAt(...at(4.1,0)),column:g.buildingAt(...at(7.1,halfWidth-.34))?.dong,
          rear:g.buildingAt(...at(-5.3,1))?.dong,routed:!!g.NODES[b.door]};
      });
    });
    for(const r of results){
      assert.ok(r.points>200&&r.maxGap<.01&&r.entranceOpen&&r.routed,JSON.stringify(r));
      assert.equal(r.column,r.num);
      assert.ok(Math.abs(r.height-(r.num==="52-2"?6.35:3.5))<.02,JSON.stringify(r));
    }
    assert.equal(results[1].rear,"207");
    console.log(JSON.stringify(results));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

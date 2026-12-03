// node tests/run.js tests/plaza-surfaces.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const args=process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser=await chromium.launch({args});
  try {
    const page=await browser.newPage({viewport:{width:900,height:600}});
    await page.goto(process.argv[2]+"?gfx=low&server=off&role=student&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Landmarks?.ready&&window.Roads?.ready,null,{timeout:150000});
    const result=await page.evaluate(()=>{
      const g=__g,ground=g.scene.getObjectByName("former-pool-ground").parent;
      const stairs=g.scene.getObjectByName("lm-steps"),plaza=g.scene.getObjectByName("lm-acro").children.find(m=>m.isMesh);
      const ray=new THREE.Raycaster(),eye=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
      const height=o=>ray.intersectObject(o,true).find(h=>h.face.normal.y>.1)?.point.y;
      const flights=g.D.r.filter(r=>r.t==="steps"&&r.p.length===2&&Landmarks.acroStair(...r.p));
      let samples=0,maxError=0;
      for(const {p:[a,b]} of flights){
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
        for(const side of [-4,-1,0,1,4])for(let t=.12;t<length;t+=.5){
          const x=a[0]+t*dx-side*dz,z=a[1]+t*dz+side*dx;
          ray.set(eye.set(x,180,z),down);
          const tread=height(stairs),paving=height(plaza);
          if(tread==null||paving==null||tread<paving-.002)throw Error("Covered or missing Acropolis tread at "+[x,z]);
          maxError=Math.max(maxError,Math.abs(Roads.surfaceH(x,z)-tread));samples++;
        }
      }
      const site=g.D.a.find(a=>a.n==="옛 관악풀장 쉼터"),cx=360,cz=963;
      ray.set(eye.set(cx,220,cz),down);
      const base=height(ground);
      return {flights:flights.length,samples,maxError,former:site?.t,
        separatePool:g.D.a.some(a=>a.t==="swimming_pool"&&a.p[0][1]<-700),
        floorError:Math.abs(base-Roads.surfaceH(cx,cz))};
    });
    assert.equal(result.flights,2);
    assert.ok(result.samples>=800&&result.maxError<.01,JSON.stringify(result));
    assert.equal(result.former,"square");
    assert.ok(result.separatePool&&result.floorError<.03,JSON.stringify(result));
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

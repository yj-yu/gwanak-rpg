// node tests/run.js tests/plaza-surfaces.js
const assert = require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs");
const {chromium} = require("playwright");

(async () => {
  const args=process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser=await chromium.launch({args:[...args,"--use-gl=angle","--disable-dev-shm-usage"]});
  try {
    const page=await browser.newPage({viewport:{width:900,height:600}});
    const url=new URL(process.argv[2]),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    url.search="gfx=low&server=off&tut=0&bq=0";
    await page.goto(url.href,{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__g&&document.getElementById("loading").hidden,null,{timeout:420000});
    const title=page.locator('#gm-title [data-a="new"]');
    if(await title.isVisible())await title.click({timeout:150000});
    if(!(await page.evaluate(()=>!!window.__rpg?.started))){
      await page.locator('#roleGrid [data-role="student"]').click({timeout:200000});
    }
    await page.waitForFunction(()=>window.__rpg?.started&&window.Landmarks?.ready&&window.Roads?.ready&&
      window.CentralLib?.surfaceHooked&&__g.scene.getObjectByName("former-pool-ground"),null,{timeout:600000});
    if(await page.locator("#card").isVisible())await page.keyboard.press("e");
    console.log("playing");
    const result=await page.evaluate(()=>{
      const g=__g,ground=g.scene.getObjectByName("former-pool-ground").parent;
      const stairs=g.scene.getObjectByName("lm-steps"),plaza=g.scene.getObjectByName("lm-acro").children.find(m=>m.isMesh);
      const ray=new THREE.Raycaster(),eye=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
      const height=o=>ray.intersectObject(o,true).find(h=>h.face.normal.y>.1)?.point.y;
      const flights=g.D.r.filter(r=>r.t==="steps"&&r.p.length===2&&Landmarks.acroStair(...r.p));
      let samples=0,maxError=0;
      for(const {p:[a,b]} of flights){
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
        for(const side of [-8,-5.25,-4,-1,0,1,4,5.25,8])for(let t=.12;t<length;t+=.5){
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
    const out=process.argv[3],snapshots={result};
    if(out)fs.mkdirSync(out,{recursive:true});
    const raf=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    async function shot(name){
      if(out)await page.screenshot({path:path.join(out,name+".png"),timeout:160000});
    }
    const sample=async(start,end,threshold,name,fpv)=>{
      await page.evaluate(({start,end,fpv})=>{
        const g=__g,P=g.P;
        [P.x,P.z]=start;
        g.t=g.dayIdx()*1440+12*60;
        g.setFpv(fpv);
        g.faceTrail(end[0]-start[0],end[1]-start[1],13);
        window.tracePath={start,end,hits:[],done:false};
      },{start,end,fpv});
      await raf();
      const measure=await page.evaluate(()=>{
        const g=__g,log=window.tracePath;
        const d=Math.hypot(...log.end.map((x,i)=>x-log.start[i]));
        let k=0,stall=0,prior=null;
        const f=()=>{
          const {x,z}=g.P;
          const [a,b]=log.start;
          const s=((x-a)*(log.end[0]-a)+(z-b)*(log.end[1]-b))/d;
          const floor=g.standingHeight(x,z);
          const c=g.camera.position;
          if(prior!==null&&Math.abs(prior-s)<1e-5)stall++;else stall=0;
          log.hits.push([x,z,s,floor,g.buildingAt(x,z)?.dong??null,g.speed,c.x,c.y,c.z]);
          k++;prior=s;
          if(s>=d||stall>42||k>720){log.done=true;return;}
          requestAnimationFrame(f);
        };
        log.distance=d;requestAnimationFrame(f);return d;
      });
      await page.keyboard.down("w");
      try{await page.waitForFunction(()=>window.tracePath.done,null,{timeout:1100000})}
      finally{await page.keyboard.up("w");}
      const q=await page.evaluate(()=>tracePath);
      const progress=q.hits.at(-1)[2],rise=Math.max(...q.hits.slice(1).map((v,i)=>Math.abs(v[3]-q.hits[i][3])));
      console.log("walk",name,measure,q.hits.length,progress,rise,JSON.stringify(q.hits.at(-1)));
      snapshots["path"+name]=q;await shot("end-"+name);
      assert.ok(progress>=threshold,"distance along "+name);
      assert.ok(q.hits.every(h=>!h[4]&&h[5]===1));
      return q;
    };
    const roads=await page.evaluate(()=>__g.D.r.filter(r=>r.t==="steps"&&r.p.length===2&&Landmarks.acroStair(...r.p)).map(r=>r.p));
    const [right,left]=roads.sort((u,v)=>u[1][0]-v[1][0]);
    await sample(right[1],right[0],Math.hypot(...right[0].map((v,i)=>v-right[1][i]))-.2,"up",true);

    // Continue on foot from the last tread, without restarting on the plaza.
    const shelf=await page.evaluate(()=>{
      const g=__g,b=g.BYDONG.get("62"),p=BuildingGeometry.libraryPorch(b._clibP||b.p);
      const start=[g.P.x,g.P.z],opening=p.at(p.door,1.7);
      const posts=[-1,1].map(dir=>p.at(p.door+dir*p.side,p.front));
      const wall=posts.map(q=>g.buildingAt(...q)?.dong);
      const approach=g.walkEntry(b,b.c,99);
      g.faceTrail(opening[0]-start[0],opening[1]-start[1]);
      return {start,opening,approach,posts,wall,axis:p.walkEntry};
    });
    assert.deepEqual(shelf.wall,["62","62"]);
    assert.deepEqual(shelf.approach,shelf.axis);
    await raf();await shot("toward-porch");
    const passage=await sample(shelf.start,shelf.approach,
      Math.hypot(...shelf.start.map((v,i)=>v-shelf.approach[i]))-.1,"porch",true);
    const close=await page.evaluate(({opening,approach})=>{
      const g=__g;
      g.faceTrail(opening[0]-g.P.x,opening[1]-g.P.z);
      return {building:g.facing?.dong,dist:Math.hypot(g.P.x-approach[0],g.P.z-approach[1]),hint:document.getElementById("hint")?.textContent.slice(0,70)};
    },shelf);
    assert.equal(close.building,"62");assert.ok(close.dist<1.32);
    await raf();await shot("porch-door");
    console.log("porch",JSON.stringify({close,wall:shelf.wall,length:passage.hits.at(-1)[2]}));
    await sample(left[0],left[1],Math.hypot(...left[0].map((v,i)=>v-left[1][i]))-.2,"down",false);
    if(out)fs.writeFileSync(path.join(out,"measures.json"),JSON.stringify(snapshots,null,2));
    assert.deepEqual(errors,[]);
    console.log("PASS both Acropolis stairways on foot");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

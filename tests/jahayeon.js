// node tests/run.js tests/jahayeon.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const page = await browser.newPage({viewport:{width:900,height:600}});
    // POND_EAGER=1 runs the same geometry and material assertions in comparison mode.
    // Software rendering may spend many seconds on one of the frames used
    // to build distant districts. The normal scheduler is still the default.
    const eager=process.env.POND_EAGER==="1";
    const url=new URL(process.argv[2]);
    url.search="?server=off&role=student&tut=0&gfx="+(process.env.POND_GFX||"low");
    if(eager)url.searchParams.set("bq","0");
    await page.goto(url.href,{waitUntil:"commit",timeout:120000});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Landmarks?.ready&&window.Roads?.ready&&window.RealDetails?.ready&&window.ZoneHumSoc?.ready,null,{timeout:eager?480000:150000});
    assert.equal(await page.evaluate(()=>window.BuildQueue?.off),eager);
    console.log("Scene ready",eager?"eager build":"normal scheduling");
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
      // Follow the same outside edge at each corner and midway along each side.
      // A higher deck or natural hillside can cover the grass, never the reverse.
      const berm=g.scene.getObjectByName("lm-jaha-bank");
      if(!berm)throw Error("Missing grass bank");
      const outward=(a,b)=>{
        const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        return [-dz/length,dx/length];
      };
      let bankSamples=0;
      for(let i=0;i<shore.length;i++){
        const a=shore[i],b=shore[(i+1)%shore.length],c=shore[(i+shore.length-1)%shore.length];
        const n=outward(a,b),m=outward(c,a);
        for(const t of [.2,.5,.8]){
          const dx=m[0]*(1-t)+n[0]*t,dz=m[1]*(1-t)+n[1]*t,len=Math.hypot(dx,dz);
          for(const d of [.32,.58,.76]){
            const points=[[a[0]+d*dx/len,a[1]+d*dz/len],
              [a[0]+(b[0]-a[0])*t+d*n[0],a[1]+(b[1]-a[1])*t+d*n[1]]];
            for(const [x,z] of points){
              ray.set(eye.set(x,180,z),down);
              const grass=ray.intersectObject(berm,false)[0]?.point.y,feet=g.standingHeight(x,z);
              if(!Number.isFinite(grass)||!Number.isFinite(feet)||grass>feet+.01)throw Error("Gap or buried feet at "+[x,z,grass,feet]);
              bankSamples++;
            }
          }
        }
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
      if(Math.abs(cafe.mesh.matrixWorld.elements[13])>.001)throw Error("Cafeteria kept the placeholder elevation");
      function checkFloor(x,z) {
        const y=Roads.surfaceH(x,z),step=ZoneHumSoc.jahaSteps(x,z);
        if(![y,step,g.standingHeight(x,z)].every(h=>Number.isFinite(h)&&Math.abs(h-y)<.001)||g.buildingAt(x,z))
          throw Error("Cafeteria walking surface mismatch at "+[x,z,y,step]);
        return y;
      }
      for(const off of [5.72,3.86,3.44,3.02,2.61,2.20,1.80,1.40,.7]){
        const x=a[0]+dx*mid-dz/len*off,z=a[1]+dz*mid+dx/len*off;
        const y=checkFloor(x,z);
        ray.set(eye.set(x,y+.74,z),down);
        const hit=ray.intersectObject(cafe.mesh,false)[0];
        if(!hit)throw Error("Missing cafeteria stair at "+off);
        cafeSteps.push({offset:off,y,error:Math.abs(hit.point.y-y)});
      }
      for(const shift of [-1.6,-.6,.75,1.72])for(const off of [4.1,4.8,5.5]){
        const x=a[0]+dx*mid+(dx*shift-dz*off)/len,z=a[1]+dz*mid+(dz*shift+dx*off)/len;
        const y=checkFloor(x,z);ray.set(eye.set(x,y+.68,z),down);
        const drawn=ray.intersectObject(cafe.mesh,false)[0]?.point.y;
        if(drawn==null||Math.abs(drawn-y)>.01)throw Error("Forecourt height mismatch at "+[x,z]);
      }
      // The extended canopy must not cover a student's face when approaching
      // from straight ahead or from either side. Sample both close zooms.
      let sightlines=0;
      const view=ZoneHumSoc.jahaView;
      for(const off of [.7,1.26,1.4,1.8,2.2,2.61,3.02,4.1]){
        const x=a[0]+dx*mid-dz/len*off,z=a[1]+dz*mid+dx/len*off;
        const y=checkFloor(x,z),target={x,y:y+1.65,z};
        for(const yaw of [-.62,0,.62])for(const pitch of [.16,.43,.72])for(const zoom of [8.7,12]){
          const c=Math.cos(yaw),s=Math.sin(yaw),ux=(dx*s-dz*c)/len,uz=(dz*s+dx*c)/len;
          const sy=Math.sin(pitch),cy=Math.cos(pitch),rise=view(target,ux*cy,uz*cy,sy);
          if(!(rise>0&&rise<=sy)||(off>2.82&&rise!==sy))throw Error("Unexpected camera tilt");
          const span=Math.sqrt(1-rise*rise)*zoom;
          const cam=new THREE.Vector3(x+ux*span,target.y+zoom*rise,z+uz*span);
          const toward=new THREE.Vector3(x,y+1.85,z).sub(cam);
          ray.far=toward.length();ray.set(cam,toward.normalize());
          if(ray.intersectObject(cafe.mesh,true).length)throw Error("Awning obstruction "+[off,yaw,pitch,zoom]);
          sightlines++;
        }
      }
      ray.far=Infinity;
      return {sightlines,bankSamples,cafeSteps,samples:depths.length,minDepth:Math.min(...depths),maxDepth:Math.max(...depths),deckHeights:floors};
    });
    assert.ok(result.samples>120&&result.minDepth>.1&&result.maxDepth>1.5,JSON.stringify(result));
    assert.ok(result.deckHeights.every(h=>h>.2&&h<.6),JSON.stringify(result));
    assert.ok(result.cafeSteps.every(step=>step.error<.012),JSON.stringify(result.cafeSteps));
    for(let i=3;i<result.cafeSteps.length;i++){
      const rise=result.cafeSteps[i].y-result.cafeSteps[i-1].y;
      assert.ok(Math.abs(rise-.161)<.003,JSON.stringify({i,rise}));
    }
    // Exercise the production material even when the player is still at the gate.
    const surface=await page.evaluate(()=>{
      const g=window.__g,r=g.renderer,water=g.scene.getObjectByName("lm-jaha-water");
      const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.1,100);
      const copy=new THREE.Mesh(water.geometry,water.material),u=copy.material.uniforms;
      copy.onBeforeRender=water.onBeforeRender;s.add(copy);s.fog=g.scene.fog;
      cam.position.set(92,Jahayeon.waterY+6,146);cam.lookAt(103.8,Jahayeon.waterY,154.5);
      const rt=new THREE.WebGLRenderTarget(64,64),old=r.getRenderTarget();
      const keys=["uT","uRain","uFrozen","uSunI"],saved=keys.map(k=>u[k].value);
      function sample(t,rain,ice){
        u.uT.value=t;u.uRain.value=rain;u.uFrozen.value=ice;u.uSunI.value=1;
        r.render(s,cam);
        const pixels=new Uint8Array(64*64*4);r.readRenderTargetPixels(rt,0,0,64,64,pixels);
        return pixels;
      }
      const diff=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]?1:0),0);
      try{
        r.setRenderTarget(rt);
        const clear=sample(0,0,0),moving=sample(1,0,0),wet=sample(0,1,0);
        const frozen=sample(0,0,1),snow=sample(1,1,1);
        return {moving:diff(clear,moving),rain:diff(clear,wet),ice:diff(clear,frozen),
          still:diff(frozen,snow),probe:u.uProbeMix.value,tier:window.Render?.tier};
      }finally{
        keys.forEach((k,i)=>u[k].value=saved[i]);r.setRenderTarget(old);rt.dispose();
      }
    });
    assert.ok(surface.moving>0&&surface.rain>0&&surface.ice>0,JSON.stringify(surface));
    assert.equal(surface.still,0);
    if(["low","ultralow"].includes(surface.tier))assert.equal(surface.probe,0);
    console.log(JSON.stringify(surface));
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

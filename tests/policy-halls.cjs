// Run with node tests/run.js tests/policy-halls.cjs against the local game.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

// All three modules replace the existing gameplay mesh. The standard
// building renderer keeps its own distance-dependent mesh for an opt-out.
async function checkOwners(page,enabled){
  await page.waitForFunction(()=>window.BUILDINGS?.ready&&
    [window.IBKCenter,window.SKHall,window.Dure].every(api=>api&&(api.ready||api.off)),null,{timeout:150000});
  const owners=await page.evaluate(()=>{
    const g=__g;
    return [["58","skHall",SKHall,"sk-hall.js"],["64","ibk",IBKCenter,"ibk-center.js"],["67","dure",Dure,"dure.js"]].map(([dong,tag,api,file])=>{
      const b=g.BYDONG.get(dong),mesh=b.mesh;
      let tagged=0;g.scene.traverse(o=>{if(o.userData[tag])tagged++;});
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      mesh.updateWorldMatrix(true,false);
      const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
      let hasRoof=false;
      for(let x=b.bb[0]+1;x<b.bb[2]&&!hasRoof;x+=4)for(let z=b.bb[1]+1;z<b.bb[3]&&!hasRoof;z+=4){
        ray.set(new THREE.Vector3(x,b.top+30,z),down);hasRoof=ray.intersectObject(mesh,false).length>0;
      }
      return {dong,tagged,custom:!!mesh.userData[tag],fallback:!!b.bldGeo,enabled:!api.off,
        installed:[...document.scripts].filter(el=>new URL(el.src||location.href).pathname.endsWith("/"+file)).length,
        visible:hasRoof&&mesh.visible&&materials.some(m=>m.visible&&m.opacity>0)};
    });
  });
  for(const entry of owners){
    assert.equal(entry.installed,1,entry.dong+" module script");
    assert.equal(entry.enabled,enabled,entry.dong+" option");
    assert.equal(entry.tagged,enabled?1:0,entry.dong+" unique custom body");
    assert.equal(entry.custom,enabled,entry.dong+" model owner");
    assert.equal(entry.fallback,!enabled,entry.dong+" standard exterior");
    assert.ok(entry.visible,entry.dong+" visible roof");
  }
}

function geneticsSurvey(){
  const g=__g,building=g.BYDONG.get("105"),mesh=building.mesh,ray=new THREE.Raycaster();
  mesh.updateWorldMatrix(true,false);
  // The first and third surveyed vertices are opposite ends of the east entrance edge.
  const a=building.p[0],b=building.p[2];
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/w,uz=(b[1]-a[1])/w;
  const point=(u,v)=>[a[0]+ux*u-uz*v,a[1]+uz*u+ux*v];
  function hit(p,y,dy){
    ray.set(new THREE.Vector3(p[0],y,p[1]),new THREE.Vector3(0,dy,0));
    return ray.intersectObject(mesh,false)[0]?.point.y;
  }
  function sample(u,v){
    const p=point(u,v),feet=Roads.surfaceH(...p);
    return {feet,drawn:hit(p,feet+.45,-1),blocked:!!g.buildingAt(...p)};
  }
  const v=-6.98; // Entrance centre in the building's footprint frame.
  const steps=[-2.9,0,2.9].map(offset=>Array.from({length:8},(_,i)=>sample(w+1.05+(7.5-i)*.49,v+offset)));
  const deck=[];
  for(const u of [.45,1.75,3.50])for(const v of [-3,2.7,8.3,12.5])deck.push(sample(w+u,v));
  const lane=Array.from({length:13},(_,i)=>{
    const p=point(1.7+i*(w-3.4)/12,11.55),floor=g.standingHeight(...p);
    return {free:!g.buildingAt(...p,.2),headroom:hit(p,floor+.08,1)-floor};
  });
  // From both ends, make sure a rendered wall does not span the service passage.
  function obstruction(u,direction){
    const p=point(u,11.55),floor=g.standingHeight(...p);
    ray.set(new THREE.Vector3(p[0],floor+1.45,p[1]),new THREE.Vector3(ux*direction,0,uz*direction));
    ray.far=w-1;
    return ray.intersectObject(mesh,false).length;
  }
  return {steps,deck,lane,blocked:[obstruction(.5,1),obstruction(w-.5,-1)],
    start:point(w+5.75,v),landing:point(w-.45,v),
    terrace:point(w+1.5,11.2),entry:point(-.4,11.55),exit:point(w-1.8,11.55)};
}

async function checkBungalows(page){
  const buildings=await page.evaluate(()=>{
    const g=__g,ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
    return ["107-1","107-3"].map(id=>{
      const b=g.BYDONG.get(id),ring=b.p,groundAt=p=>Roads.groundHeight(...p);
      const centre=ring.reduce(([x,z],p)=>[x+p[0]/ring.length,z+p[1]/ring.length],[0,0]);
      b.mesh.updateWorldMatrix(true,false);
      const samples=[centre,...ring.map(p=>p.map((v,i)=>.82*v+.18*centre[i]))];
      const top=samples.map(p=>{
        ray.set(new THREE.Vector3(p[0],b.top+8,p[1]),down);
        return ray.intersectObject(b.mesh,false)[0]?.point.y;
      });
      const nearest=Math.min(...ring.map(groundAt)),highest=Math.max(...ring.map(groundAt));
      let doorstep;
      if(id==="107-3"){
        // The narrow landing is outside the north end. Sample the actual
        // approach and raycast its slab just below the door canopy.
        for(let x=b.bb[0]-1;x<b.bb[2]+1&&doorstep==null;x+=.10)for(let z=b.bb[1]-1;z<b.bb[1]+2;z+=.09){
          const y=ZoneSouth.bungalowStep?.(x,z);if(y==null||g.buildingAt(x,z))continue;
          ray.set(new THREE.Vector3(x,y+.3,z),down);
          const draw=ray.intersectObject(b.mesh,false)[0]?.point.y;
          if(Number.isFinite(draw))doorstep=Math.abs(draw-g.standingHeight(x,z));
        }
      }
      return {id,placed:ZoneSouth.built.some(r=>r.key===id),blocked:g.buildingAt(...centre)===b,top,nearest,highest,doorstep};
    });
  });
  for(const b of buildings){
    assert.ok(b.placed&&b.blocked,b.id+" must have its own model and collision footprint");
    if(b.id==="107-3")assert.ok(Number.isFinite(b.doorstep)&&b.doorstep<.018,"107-3 entry slab must support the player");
    assert.ok(b.top.every(h=>Number.isFinite(h)&&h>b.highest+2&&h<b.nearest+11),b.id+" roof must cover the whole room above its hillside");
    assert.ok(Math.max(...b.top)-Math.min(...b.top)<.2,b.id+" has a continuous flat roof");
  }
}

async function checkGenetics(page){
  const m=await page.evaluate(geneticsSurvey);
  const meetsSurface=p=>!p.blocked&&Number.isFinite(p.drawn)&&Math.abs(p.drawn-p.feet)<.015;
  for(const row of m.steps){
    assert.ok(row.every(meetsSurface),"105-2 tread surface differs from the walking height");
    for(let i=1;i<row.length;i++)assert.ok(row[i].feet-row[i-1].feet>.14&&row[i].feet-row[i-1].feet<.20,"105-2 has eight ascending risers");
  }
  assert.ok(m.deck.every(p=>meetsSurface(p)&&Math.abs(p.feet-m.steps[1][7].feet)<.015),"105-2 deck must meet the upper tread");
  assert.ok(m.lane.every(p=>p.free&&p.headroom>2.25&&p.headroom<8),"105-2 covered service lane clearance");
  assert.deepEqual(m.blocked,[0,0],"105-2 rendered walls block the rear drive");

  async function go(target,start){
    await page.evaluate(({target,start})=>{
      const g=__g;
      if(start){g.P.x=start[0];g.P.z=start[1];g.P.obj.position.set(start[0],g.standingHeight(...start),start[1]);}
      g.setSpeed(1);g.walkTo(...target,null);
    },{start,target});
    await page.waitForFunction(([x,z])=>Math.hypot(__g.P.x-x,__g.P.z-z)<1.2,target,{timeout:18000});
    return page.evaluate(()=>__g.standingHeight(__g.P.x,__g.P.z));
  }
  const landing=await go(m.landing,m.start);
  assert.ok(Math.abs(landing-m.deck[0].feet)<.015,"105-2 player did not reach the landing");
  const terrace=await go(m.terrace);
  assert.ok(Math.abs(terrace-landing)<.015,"105-2 player left the deck before its end");
  await go(m.exit,m.entry);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:[]});
  try{
    for(const quality of ["low","high"]){
      const page=await browser.newPage({viewport:{width:quality==="low"?600:1100,height:720}});
      const url=new URL(process.argv[2]);url.searchParams.set("gfx",quality);url.searchParams.set("server","off");url.searchParams.set("tut","0");
      await page.goto(url.href,{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.ZoneSouth?.ready&&window.IBKCenter?.ready&&window.SKHall?.ready,null,{timeout:150000});
      const sample=await page.evaluate(()=>{
        const g=__g,ray=new THREE.Raycaster(),old=g.BYDONG.get("57"),annex=g.BYDONG.get("57-1");
        const surface=(b,x,z)=>{
          b.mesh.updateWorldMatrix(true,false);
          ray.set(new THREE.Vector3(x,125,z),new THREE.Vector3(0,-1,0));
          return ray.intersectObject(b.mesh,false)[0]?.point.y??null;
        };
        const origin=annex.p[10],dx=annex.p[9][0]-origin[0],dz=annex.p[9][1]-origin[1],len=Math.hypot(dx,dz);
        const inCourt=(u,v)=>surface(annex,origin[0]+(dx*u-dz*v)/len,origin[1]+(dz*u+dx*v)/len);
        const installed=Object.fromEntries(ZoneSouth.built.map(b=>[b.key,b.fl]));
        return {installed,miss:ZoneSouth.stats.miss,registered:old.h,annexFloors:annex.fl,
          lectureRoof:surface(old,178.25,-390),mainRoof:surface(old,182,-397),stairTop:surface(old,193,-400.4),
          roofs:[inCourt(22,8),inCourt(44,25),inCourt(26,39),inCourt(14,27)],
          lobby:[...IBKCenter.frame.EV,IBKCenter.frame.Y0],ibk:!!g.BYDONG.get("64").mesh.userData.ibk};
      });
      assert.deepEqual(sample.miss,[]);
      for(const [id,floors] of Object.entries({"57":4,"57-1":5,"121":3,"125":5,"125-2":2,"127-1":1,"128":1})){
        assert.equal(sample.installed[id],floors,id+" must render its own exterior");
      }
      assert.equal(sample.registered,26.7);
      assert.ok(sample.lectureRoof!=null&&sample.mainRoof>sample.lectureRoof+5&&sample.stairTop>sample.mainRoof+3,"57 west auditorium, crown and headhouse");
      const [longWing,shortWing,low,court]=sample.roofs;
      assert.ok(sample.annexFloors===5&&Math.abs(longWing-shortWing)<.1&&shortWing-low>10&&low-court>3,"57-1 high wings, low pavilion and open court");
      assert.ok(sample.ibk&&sample.lobby[0]>.65&&sample.lobby[1]<-.6&&sample.lobby[2]<29,"64 street plaza and southwest lobby");
      await checkGenetics(page);
      await checkBungalows(page);
      await checkOwners(page,true);
      await page.close();
    }
    const fallback=await browser.newPage();
    const disabled=new URL(process.argv[2]);
    for(const key of ["ibk","skh","dure"])disabled.searchParams.set(key,"0");
    disabled.searchParams.set("server","off");
    await fallback.goto(disabled.href,{waitUntil:"domcontentloaded"});
    await checkOwners(fallback,false);
    await fallback.close();
    console.log("PASS forest bungalows, 105-2 entrance, terrace and rear drive, policy hall sections, Hoam buildings, single deferred exteriors and their standard fallbacks");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

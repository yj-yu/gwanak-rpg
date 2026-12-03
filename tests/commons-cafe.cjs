// Exercise the student union courtyard and Pascucci from the real game scene.
// Run: node tests/commons-cafe.cjs http://127.0.0.1:8000/
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function start(page, quality) {
  const url = new URL(process.argv[2] || "http://127.0.0.1:8000/");
  url.searchParams.set("server", "off");
  url.searchParams.set("gfx", quality);
  url.searchParams.set("tut", "0");
  await page.goto(url.href, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.ZoneArts?.ready && window.Roads?.ready,
    null, {timeout:120000});
  const title=page.locator('#gm-title [data-a="new"]');
  const freshman=page.getByRole("button",{name:/합격통지서를 내민다/});
  for(let attempt=0;attempt<20;attempt++) {
    if(await page.evaluate(()=>!!window.__rpg?.started))break;
    if(await title.isVisible())await title.click();
    if(await freshman.isVisible())await freshman.click();
    await page.waitForTimeout(150);
  }

  await page.waitForFunction(() => window.__rpg?.started && window.ZoneArts?.ready &&
    window.Roads?.ready && window.Clubs && window.Booth?.ready && window.CafeBarista?.cart,
    null, {timeout:120000});
  await page.evaluate(() => { __g.closeCard(); __g.setSpeed(1); });
}

function inspectBuildings() {
  const g = __g, su = g.SU, cafe = g.BYDONG.get("111");
  const ray = new THREE.Raycaster();
  function cast(mesh, p, y, direction) {
    mesh.updateWorldMatrix(true,false);
    ray.set(new THREE.Vector3(p[0],y,p[1]),new THREE.Vector3(...direction));
    const hit = ray.intersectObject(mesh,false)[0];
    if (!hit) return null;
    const tile = Math.floor((1-hit.uv.y)*10)*8+Math.floor(hit.uv.x*8);
    return {distance:hit.distance, y:hit.point.y, tile};
  }
  function edge(a,b) {
    const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz), n=[-dz/length,dx/length];
    return {n, length, at:(t,out=0)=>[a[0]+t*dx+n[0]*out, a[1]+t*dz+n[1]*out]};
  }
  function batchFor(building) {
    return Object.values(ZoneArts.meshes).find(batch=>batch.members.some(entry=>entry.b===building)).m;
  }
  const e=edge(su.p[4],su.p[5]), hall=batchFor(su);
  const bays=Math.round(e.length/3.6);
  const aisle=(bays-2.5)/bays, hallY=ZoneArts.stats.bld["63"].Y0;
  const ground = (p) => g.standingHeight(...p);
  const bookstore=e.at(aisle);
  const floor=e.at(aisle,-.45), cover=e.at(aisle,.31);
  const soffit=cast(hall,cover,hallY+1.3,[0,1,0]);
  const paving=[-.45,.6,1.9].map(off=>{
    const p=e.at(aisle,off), y=ground(p), hit=cast(hall,p,y+1.45,[0,-1,0]);
    return { tile:hit?.tile, aboveFeet:hit?.y-y };
  });
  const back=cast(hall,e.at(aisle,2),hallY+1.5,[-e.n[0],0,-e.n[1]]);
  const doorGlass=cast(hall,e.at((bays-3.43)/bays,2),hallY+1.5,[-e.n[0],0,-e.n[1]]);
  const cafeMesh=batchFor(cafe), front=edge(cafe.p[0],cafe.p[1]), rear=edge(cafe.p[2],cafe.p[3]);
  const cafeY=ZoneArts.stats.bld[cafe.name]?.Y0 ?? ZoneArts.stats.bld["111"].Y0;
  const columns=[front.at(.92,-.34),rear.at(.08,-.34)];
  const terrace=front.at(.86,-2.6);
  const glass=cast(cafeMesh,front.at(.56,2),cafeY+1.45,[-front.n[0],0,-front.n[1]]);
  const upper=cast(cafeMesh,terrace,cafeY+1.45,[0,1,0]);
  const anchors=columns.map((p,i)=>{
    const side=i?rear:front, origin=side.at(i ? .08 : .92,1.5);
    return {blocked:g.buildingAt(...p)===cafe, clear:!g.buildingAt(...side.at(i ? .14 : .86,-.6)),
      surface:cast(cafeMesh,origin,cafeY+1.3,[-side.n[0],0,-side.n[1]])?.distance};
  });
  const cart=CafeBarista.cart;
  return {
    hall:{soffit, paving, back, doorGlass, open:!g.buildingAt(...floor),
      blocked:g.buildingAt(...e.at(aisle,-1.45))===su, side:g.buildingAt(...e.at((bays-.5)/bays,-.55))===su,
      start:e.at(aisle,2.5), boundary:bookstore, outward:e.n},
    cafe:{glass, upper, anchors, open:!g.buildingAt(...terrace), glassBlocks:g.buildingAt(...front.at(.56,-.25))===cafe,
      start:front.at(.86,2), boundary:front.at(.86), outward:front.n},
    cart:cart.grp.parent===g.scene && cart.grp.visible && !g.buildingAt(cart.x,cart.z)
  };
}

async function walk(page, target, limit, stop) {
  await page.evaluate(({start,outward})=>{
    const g=__g;
    g.P.x=start[0];g.P.z=start[1];g.P.mt=null;g.P.route=[];g.P.mtB=null;
    g.camYaw=Math.atan2(outward[0],outward[1]);
  },target);
  const sample = ({boundary,outward})=>(__g.P.x-boundary[0])*outward[0]+(__g.P.z-boundary[1])*outward[1];
  await page.keyboard.down("w");
  try {
    await page.waitForFunction(({target,limit})=>
      (__g.P.x-target.boundary[0])*target.outward[0]+(__g.P.z-target.boundary[1])*target.outward[1]<limit,
      {target,limit},{timeout:12000});
    if (stop) {
      // Keep pushing for real game frames so an absent rear collider cannot pass.
      await page.evaluate(async()=>{for(let i=0;i<24;i++)await new Promise(requestAnimationFrame);});
    }
    return await page.evaluate(sample,target);
  } finally { await page.keyboard.up("w"); }
}

async function fairs(page) {
  const dates=await page.evaluate(()=>{
    const g=__g, found={};
    for (let day=0;day<112;day++) {
      g.t=day*1440+720;
      const festival=RPGLife.semNow().id==="fest", clubs=Clubs.fairOn();
      if(clubs&&!festival && Mind.eventToday()?.id==="fair")found.clubs??=day;
      if(festival&&!clubs && Mind.eventToday()?.id==="fest")found.festival??=day;
      if(!clubs&&!festival)found.ordinary??=day;
      if(Object.keys(found).length===3)break;
    }
    return found;
  });
  const groups={clubs:"clubFairTents",festival:"festBoothTents"};
  assert.deepEqual(Object.keys(dates).sort(),["clubs","festival","ordinary"]);
  for(const event of ["clubs","festival","ordinary"]) {
    await page.evaluate(day=>{
      const g=__g;
      g.t=day*1440-.05;g.simStep(.1,true);
      g.t=day*1440+13*60;
      for(let i=0;i<25;i++)g.simStep(1,true);
    }, dates[event]);
    await page.waitForFunction(({event,groups})=>Object.entries(groups).every(([kind,name])=>
      Boolean(__g.scene.getObjectByName(name)?.visible)===(event===kind)),{event,groups},{timeout:12000});
    const crowd=await page.evaluate(()=>{
      const g=__g, isFair=b=>b?.label==="학생회관 앞 동아리 부스";
      const visitors=g.npcs.filter(n=>n.vis && isFair(n.loc));
      const scheduled=g.npcs.filter(n=>n.sched.some(slot=>isFair(slot.b)));
      const {normal,center}=g.SU.fairCourt;
      return {scheduled:scheduled.length, guests:visitors.map(n=>{
        const out=(n.x-center[0])*normal[0]+(n.z-center[1])*normal[1];
        return {out,walkable:g.walkable(n.x,n.z)&&!g.buildingAt(n.x,n.z,.4)&&!Roads.isRoad(n.x,n.z)};
      })};
    });
    if(event==="clubs") {
      assert.ok(crowd.scheduled>0 && crowd.guests.length>0,"scheduled fair visitors arrive");
      assert.ok(crowd.guests.every(n=>n.walkable && n.out>10 && n.out<18),"fair visitors stand in the accessible aisle");
    }else assert.equal(crowd.scheduled,0,"club-fair visits are scheduled only on fair days");
    if(event==="ordinary") {
      // A nearby campus errand can take priority on the counter's south side.
      const cards=[];
      for (const [dx,dz] of [[3,0],[0,-3],[-3,0],[0,3]]) {
        const reachable=await page.evaluate(async ([dx,dz])=>{
          const {x,z}=CafeBarista.cart;
          if(__g.buildingAt(x+dx,z+dz,.3))return false;
          __g.P.x=x+dx;__g.P.z=z+dz;
          __g.closeCard();
          for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
          return true;
        },[dx,dz]);
        if(!reachable)continue;
        await page.keyboard.press("e");
        cards.push(await page.evaluate(()=>document.getElementById("card").hidden?"":document.getElementById("cwho").textContent));
        if(/카페 바리스타/.test(cards.at(-1)))break;
      }
      assert.match(cards.at(-1)||"",/카페 바리스타/,`coffee cart interaction, saw ${cards.join(", ")}`);
      await page.evaluate(()=>__g.closeCard());
      continue;
    }
    const tents=await page.evaluate(({name,kind})=>{
      const g=__g, group=g.scene.getObjectByName(name), roofs={};
      const mesh=group.children[0], {position,color}=mesh.geometry.attributes;
      // Pitched roofs are the only vertices at least 3.7 m above local ground.
      for(let i=0;i<position.count;i++) {
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        if(y-g.hAt(x,z)<3.7)continue;
        const hex=new THREE.Color().fromBufferAttribute(color,i).getHexString();
        roofs[hex]=[x,z];
      }
      const {center,normal}=g.SU.fairCourt;
      return Object.values(roofs).map(([x,z])=>({
        x,z, out:(x-center[0])*normal[0]+(z-center[1])*normal[1], clear:!g.buildingAt(x,z,1),
        interaction:kind==="festival"?Math.hypot(x-Booth.festPt[0],z-Booth.festPt[1]):null
      }));
    },{name:groups[event],kind:event});
    assert.equal(tents.length,event==="clubs"?6:3,`${event} pitched roofs`);
    assert.ok(tents.every(roof=>roof.clear && roof.out>4 && roof.out<23),`${event} booth clearance ${JSON.stringify(tents)}`);
    if(event==="festival") {
      assert.ok(tents.some(roof=>roof.interaction<.1),"the food stand marker must coincide with a booth");
      const cook=await page.evaluate(async()=>{
        const npc=MiniGames.npcs.find(n=>n.id==="festcook");
        const [x,z]=Booth.festPt,[nx,nz]=__g.SU.fairCourt.normal;
        __g.P.x=x+nx*1.8;__g.P.z=z+nz*1.8;
        __g.closeCard();
        for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
        const [cx,cz]=npc.c;
        return {distance:Math.hypot(cx-x,cz-z),walkable:__g.walkable(cx,cz)&&!__g.buildingAt(cx,cz,.28)&&!Roads.isRoad(cx,cz)};
      });
      await page.waitForFunction(()=>MiniGames.npcs.find(n=>n.id==="festcook").obj.visible,null,{timeout:5000});
      await page.keyboard.press("e");
      const card=await page.evaluate(()=>document.getElementById("card").hidden?"":document.getElementById("cwho").textContent);
      assert.ok(cook.walkable && cook.distance<5,`festival cook has an accessible place at the counter (${cook.distance.toFixed(2)} m)`);
      assert.match(card,/축제 부스 당번/, `E at the food stand must engage the vendor (${cook.distance.toFixed(1)} m away)`);
      await page.evaluate(()=>{__g.closeCard();__g.t=__g.dayIdx()*1440+23*60+10;});
      await page.waitForFunction(()=>!MiniGames.npcs.find(n=>n.id==="festcook").obj.visible,null,{timeout:5000});
    }
  }
  return dates;
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:[]});
  try {
    for(const [quality,width,height] of [["low",500,730],["high",1280,800]]) {
      const page=await browser.newPage({viewport:{width,height}});
      await start(page,quality);
      const {hall,cafe,cart}=await page.evaluate(inspectBuildings);

      const hallStop=await walk(page,hall,-.4,true);
      const terraceDepth=await walk(page,cafe,-2,false);
      const dates=await fairs(page);
      assert.ok(hall.open && hall.blocked && hall.side,"the bookstore opening and its surrounding walls");
      assert.ok(hallStop>=-1.23 && hallStop<-.4,`bookstore rear wall ${hallStop} m`);
      assert.equal(hall.soffit?.tile,42,"dark canopy above the opening");
      assert.equal(hall.back?.tile,28,"recessed screen beside the door");
      assert.equal(hall.doorGlass?.tile,cafe.glass?.tile,"the bookstore doors have the storefront glass finish");
      assert.ok([hall.back,hall.doorGlass].every(hit=>hit.distance>3 && hit.distance<3.4),"recess depth");
      assert.ok(hall.paving.every(hit=>hit.tile===45 && Math.abs(hit.aboveFeet)<.2),"paving at foot level across the entry");
      assert.ok(cafe.open && cafe.glassBlocks && terraceDepth<-2,"walk into the open terrace beside the storefront");
      assert.ok(cafe.glass?.tile===77 && Math.abs(cafe.glass.distance-2)<.1,"ground-floor café glazing");
      assert.equal(cafe.upper?.tile,42,"soffit over the café terrace");
      assert.ok(cafe.anchors.every(p=>p.blocked && p.clear && p.surface>1.35 && p.surface<1.8),"only the two supporting columns block the terrace");
      assert.ok(cart,"coffee cart is visible and reachable");
      console.log(quality,JSON.stringify({hallStop,terraceDepth,pavingError:hall.paving.map(p=>p.aboveFeet),dates}));
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// Run through the normal game page. The parking aisle must clear the practice
// pitch and the three access roads must meet their drawn steps or overhead deck.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] : []
  });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2], {waitUntil:"domcontentloaded"});
    await page.waitForFunction(() => window.ZoneEng?.ready && window.B300?.ready && window.B303?.ready &&
      window.B138?.ready && window.B500?.ready && window.ASSETS?.spots?.parasol && window.Sports?.ready && window.Roads?.ready && window.Landmarks?.ready, null, {timeout:160000});
    const result = await page.evaluate(() => {
      const g=__g, mesh=g.BYDONG.get("300").mesh;
      mesh.updateWorldMatrix(true,false);
      const ray=(x,z,y,up)=>new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,up,0),0,18)
        .intersectObject(mesh,false)[0]?.point.y ?? null;
      const byStartEnd=(start,end)=>g.D.r.find(r=>r.p[0][0]===start[0]&&r.p[0][1]===start[1]&&r.p.at(-1)[0]===end[0]&&r.p.at(-1)[1]===end[1]);
      const field=SportsPads.rotc;
      function trace(r){
        const first=g.nearestNode(...r.p[0]),last=g.nearestNode(...r.p.at(-1));
        let blocked=0,margin=Infinity;
        for(let j=1;j<r.p.length;j++){
          const a=r.p[j-1],b=r.p[j],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*2);
          for(let k=0;k<=n;k++){
            const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
            blocked+=Number(!!g.buildingAt(x,z));
            margin=Math.min(margin,field.edge(x,z));
          }
        }
        return {blocked,margin,route:g.astar(first,last)?.length||0};
      }
      const court=trace(byStartEnd([313.4,649.2],[274.2,698.8]));
      const foot=trace(byStartEnd([-35,516.4],[-9.4,514.8]));
      const stair=byStartEnd([-37.8,527.2],[-35,516.4]);
      const road300=trace(byStartEnd([119.4,1209.9],[138.3,1221.63]));
      const deck=[];
      for(const offset of [-2,0,2])for(const depth of [.5,2.5,5.0]){
        const x=133.7-.378*offset+.926*depth,z=1219.75+.926*offset+.378*depth;
        const ground=g.standingHeight(x,z);deck.push((ray(x,z,ground+.8,1)??-1)-ground);
      }
      const treads=[];
      for(let j=0;j<17;j++){
        const u=(j+.5)*10.8/17,x=140.4-.303*u,z=1182.45+.953*u;
        const y=g.standingHeight(x,z);treads.push({y,error:Math.abs((ray(x,z,y+.36,-1)??-50)-y),blocked:!!g.buildingAt(x,z)});
      }
      const levels=[],stairGrades=[];
      for(let k=1;k<20;k++){
        const t=k/20,x=-37.8+2.8*t,z=527.2-10.8*t;
        const h=Landmarks.stairFloor(x,z);
        if(h!=null){levels.push(h);stairGrades.push(Math.abs(h-g.standingHeight(x,z)));}
      }
      const terraceFurniture=ASSETS.spots.parasol.filter(([x,z])=>x>131&&x<145&&z>1193&&z<1203).length;
      const portalFurniture=ASSETS.spots.parasol.filter(([x,z])=>x>119&&x<143&&z>1210&&z<1231).length;
      const gateCollision=(u,v)=>g.buildingAt(133.7-.378*u+.926*v,1219.75+.926*u+.378*v)?.dong;
      // These single-storey annexes must exist once in both the campus map and
      // normal player collision. The angled open court between the utility halls
      // was previously a single solid rectangular footprint.
      const annexes=["21-1","30-1"].map(id=>{
        const b=g.BYDONG.get(id);
        return [id,g.B.filter(o=>o.dong===id).length,b.fl,g.buildingAt(...b.c)?.dong];
      });
      const machineShop=ZoneEng.stats.per.PP2;
      return {course:ZoneEng.stats.per["37"].fl,court,foot,road300,deck,treads,annexes,
        serviceHalls:[machineShop.workshopBays,machineShop.roofSections,!!g.buildingAt(-56,1380)],
        lowerRoof:ZoneEng.stats.per["311"].top-ZoneEng.stats.per["311"].lowRoof,
        serviceYard:B500.court,
        terraceFurniture,portalFurniture,gate:{center:gateCollision(0,4)??null,jamb:gateCollision(-5.5,1),back:gateCollision(0,7.3)},
        stairs:{width:CampusWalkways.width(stair,g.D.r.indexOf(stair)),levels,stairGrades},
        errors:[ZoneEng.error,B300.error,B303.error,B138.error].filter(Boolean)};
    });
    console.log(JSON.stringify(result));
    assert.equal(result.course,5);
    assert.deepEqual(result.annexes,[["21-1",1,1,"21-1"],["30-1",1,1,"30-1"]]);
    assert.deepEqual(result.serviceHalls,[2,2,false]);
    assert.ok(result.lowerRoof>4);
    assert.equal(result.serviceYard,null);
    assert.deepEqual(result.errors,[]);
    for(const path of [result.court,result.foot,result.road300]){
      assert.equal(path.blocked,0);
      assert.ok(path.route>=2);
    }
    assert.ok(result.court.margin>=3.2);
    assert.equal(result.stairs.width,6.8);
    assert.ok(result.stairs.levels.length>=9);
    assert.ok(Math.max(...result.stairs.stairGrades)<.03);
    assert.ok(result.stairs.levels.slice(1).every((y,k)=>Math.abs(y-result.stairs.levels[k])<.22));
    assert.deepEqual(result.gate,{center:null,jamb:"300",back:"300"});
    assert.equal(result.terraceFurniture,3);
    assert.equal(result.portalFurniture,0);
    assert.ok(result.deck.every(y=>y>2.34));
    assert.ok(result.treads.every(p=>!p.blocked&&p.error<.032));
    assert.ok(result.treads.at(-1).y-result.treads[0].y>1.3);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});

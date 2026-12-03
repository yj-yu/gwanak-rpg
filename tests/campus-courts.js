// COURT_GFX=high node tests/run.js tests/campus-courts.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const angle = process.env.CHROME_ANGLE || "swiftshader";
  const browser = await chromium.launch({args:["--use-angle="+angle,"--enable-unsafe-swiftshader"]});
  try {
    const quality=process.env.COURT_GFX || "low";
    const page=await browser.newPage({viewport:quality==="low"?{width:390,height:844}:{width:1280,height:820}});
    await page.goto(process.argv[2]+"?server=off&role=student&tut=0&gfx="+quality,{waitUntil:"commit"});
    await page.waitForFunction(()=>window.Sports?.ready&&window.Roads?.ready&&window.ZoneArts?.ready,null,{timeout:150000});
    const report=await page.evaluate(()=>{
      const g=__g,terrain=[],garages=[],ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(mesh=>{
        if(!mesh.isMesh)return;
        if(mesh.name==="roads-terrain"||(mesh.geometry.type==="PlaneGeometry"&&mesh.geometry.parameters.width>800&&mesh.geometry.parameters.height>800))terrain.push(mesh);
        if(mesh.name==="zone-arts-edu")garages.push(mesh);
      });
      const results=[];
      for(const site of Sports.sites)for(const pad of site.pads){
        if(pad.cluster==="track"||pad.id==="rotc")continue;
        const o=SportsPads.obb(pad.P),c=Math.cos(o.ang),s=Math.sin(o.ang),level=pad.level-(g.BASE||40);
        let count=0,gap=0,obstacles=0;
        for(const a of [-.35,-.15,.05,.25,.35])for(const b of [-.35,-.15,.05,.25,.35]){
          const x=o.cx+c*a*o.L-s*b*o.W,z=o.cz+s*a*o.L+c*b*o.W;
          if(!pad.P.reduce((inside,v,i,P)=>{
            const w=P[(i+1)%P.length];return inside!==((v[1]>z)!==(w[1]>z)&&x<(w[0]-v[0])*(z-v[1])/(w[1]-v[1])+v[0]);
          },false))continue;
          ray.set(new THREE.Vector3(x,level+45,z),down);
          const ground=ray.intersectObjects(terrain,false)[0];
          const field=ray.intersectObject(site.static,false).find(h=>h.face.normal.y>.8&&h.point.y>=level-.02&&h.point.y<=level+.07);
          if(!ground||!field)throw Error("Missing playing surface on "+pad.id+" at "+[x,z]);
          gap=Math.max(gap,Math.abs(field.point.y-ground.point.y),Math.abs(field.point.y-g.standingHeight(x,z)));
          if(pad.id==="bbE"&&(g.buildingAt(x,z,0)||ray.intersectObjects(garages,false).some(h=>h.point.y>level+.25)))obstacles++;
          count++;
        }
        results.push({id:pad.id,count,gap,obstacles});
      }
      const junction=Sports.sites.find(s=>s.pads.some(p=>p.id==="bbE"));
      return {results,junctionGames:junction.play.map(p=>p.kind),baskets:junction.hoops.length,garage:ZoneArts.park?.length};
    });
    assert.equal(report.results.length,12);
    for(const row of report.results){
      assert.ok(row.count>=17&&row.gap<.075,JSON.stringify(row));
      assert.equal(row.obstacles,0,row.id);
    }
    assert.deepEqual(report.junctionGames,["basketball","soccer"]);
    assert.equal(report.baskets,2);assert.equal(report.garage,4);
    console.log(quality,JSON.stringify(report));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

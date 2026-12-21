// node tests/run.js tests/paved-walkways.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const quality=process.env.WALKWAY_GFX || "low";
    const viewport=quality==="low" ? {width:390,height:844} : {width:1280,height:850};
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const url = new URL(process.argv[2]);
    url.search = "mode=single&role=student&server=off&tut=0&gfx="+quality;
    await page.goto(url.href, {waitUntil:"commit"});
    await page.waitForFunction(() => window.CampusWalkways?.surfacesReady&&window.Landmarks?.ready&&window.Streetscape?.ready, null, {timeout:180000});
    const result = await page.evaluate(() => {
      const g = window.__g, bounds = g.D.bounds;
      const meshes = [], streets = [];
      Roads.root.traverse(o => {
        if (o.isMesh && o.name.startsWith("roads-walkway-")) meshes.push(o);
        if (o.isMesh && /^roads-(sidewalk|asphalt|plain)$/.test(o.name)) streets.push(o);
      });
      let min = Infinity, max = -Infinity, lowPoint, highPoint, samples = 0;
      for (const mesh of meshes) {
        const pos = mesh.geometry.getAttribute("position"), ix = mesh.geometry.index.array;
        for (let i=0; i<ix.length; i+=3) {
          const a=ix[i], b=ix[i+1], c=ix[i+2];
          const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3, z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
          if (x<bounds[0] || x>bounds[2] || z<bounds[1] || z>bounds[3]) continue;
          const clearance=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3-Roads.groundHeight(x,z);
          if(clearance<min){min=clearance; lowPoint=[x,z];}
          if(clearance>max){max=clearance; highPoint=[x,z];}
          samples++;
        }
      }
      // Probe the whole surveyed width, including raised terrain near 56 and the asphalt walk by 43.
      const probes=[];
      const ray=new THREE.Raycaster(), down=new THREE.Vector3(0,-1,0);
      for (const [id,segment,material] of [[248013966,2,"paving_stones"],[435329627,0,"asphalt"]]) {
        const entry=Object.entries(CampusRoadSurvey.ways).find(([,way]) => way.id===id);
        const road=g.D.r[entry[0]], a=road.p[segment], b=road.p[segment+1];
        const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz), width=CampusWalkways.width(road,entry[0]);
        const target=meshes.filter(m => m.name==="roads-walkway-"+material);
        for (const t of [.12,.5,.88]) for (const side of [-.44,0,.44]) {
          const x=a[0]+t*dx-side*width*dz/len, z=a[1]+t*dz+side*width*dx/len;
          const standing=g.standingHeight(x,z);
          ray.set(new THREE.Vector3(x,standing+10,z),down);
          const pathHit=ray.intersectObjects(target,false)[0];
          // At the end by 43 the path runs under the higher street pavement.
          const streetHit=ray.intersectObjects(streets,false)[0];
          probes.push(pathHit ? Math.max(pathHit.point.y,streetHit?.point.y ?? -Infinity)-standing : null);
        }
      }
      const byId=id=>Number(Object.keys(CampusRoadSurvey.ways).find(i=>CampusRoadSurvey.ways[i].id===id));
      const station=(r,t,offset=0)=>{
        const [a,b]=r.p,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        return [a[0]+t*dx-offset*dz/len,a[1]+t*dz+offset*dx/len];
      };
      const top=(name,[x,z])=>{
        const targets=[];g.scene.traverse(o=>{if(o.isMesh&&(o.name===name||o.parent?.name===name))targets.push(o);});
        ray.set(new THREE.Vector3(x,Roads.groundHeight(x,z)+30,z),down);
        return ray.intersectObjects(targets,false)[0]?.point.y;
      };
      // The 129 service entrance joins a broad sidewalk to a narrower curb return.
      // These camera-picked foreground points previously hit bare terrain.
      const corner129=[[-145.5,511.05],[-145.4,511.63],[-144.55,510.66],[-144,510.35],[-142.8,509.75],
        [-141.4,510.05],[-136.8,508.55],[-130,507.46],[-129.4,507.63]].map(([x,z])=>
          Math.abs(top("roads-sidewalk",[x,z])-g.standingHeight(x,z)));
      const oldGaps=[[-146.12,507.16],[-146.35,506.43],[-146.71,507.68],[-146.10,505.70],[-146.41,505.70]].map(p=>
        ["roads-asphalt","roads-plain","roads-sidewalk"].some(name=>top(name,p)>Roads.groundHeight(...p)));
      const drive=Roads.crossings().find(o=>o.id===14050337774),painted=[];
      const [tx,tz]=drive.dir;
      for(let off=-7;off<=7;off+=.21){
        const x=drive.x-tz*off,z=drive.z+tx*off;
        ray.set(new THREE.Vector3(x,Roads.groundHeight(x,z)+10,z),down);
        const m=ray.intersectObjects(streets,false)[0],colors=m?.object.geometry.getAttribute("color");
        if(m?.object.name==="roads-plain"&&colors&&m.point.y-Roads.groundHeight(x,z)>.12)
          painted.push(colors.getX(m.face.a)/Math.max(.001,colors.getZ(m.face.a))>2?"yellow":"white");
      }
      // Never allow a stale chunk mask to suppress 138's road on the first frame after a map jump.
      const east=g.scene.getObjectByName("roads-chunk-1,2"),saved=g.camera.position.clone(),cameraCut=[];
      for(const [x,z] of [[-450,-920],[361.722,684.226]]){
        g.camera.position.set(x,Roads.groundHeight(x,z)+3,z);
        g.renderer.render(g.scene,g.camera);cameraCut.push(east.visible);
      }
      g.camera.position.copy(saved);g.renderer.render(g.scene,g.camera);
      const road138=[[360,685],[358,688],[355.9,692.4],[354,695.7],[347.4,707],[342.8,715]].map(p=>
        top("roads-asphalt",p)-Roads.groundHeight(...p));
      const wood=g.D.r[byId(1485374568)],concreteWay=byId(168003063),concrete=g.D.r[concreteWay];
      const timber=top("roads-walkway-wood",station(wood,.55))!=null;
      const lanes=[-.34,0,.34].map(offset=>top("roads-walkway-concrete:lanes",
        station(concrete,.45,offset*CampusWalkways.width(concrete,concreteWay)))!=null);
      const plazas=[];
      for(const [i,tags] of Object.entries(CampusRoadSurvey.ways)){
        if(tags.area!=="yes")continue;
        const ring=g.D.r[i].p.map(([x,z])=>new THREE.Vector2(x,z));
        if(ring[0].equals(ring.at(-1)))ring.pop();
        // Interior points of each actual concave courtyard, away from its access line.
        const tris=THREE.ShapeUtils.triangulateShape(ring,[]);
        const probes=tris.filter(([a,b,c])=>Math.abs(ring[b].clone().sub(ring[a]).cross(ring[c].clone().sub(ring[a])))>2);
        plazas.push(probes.length>0&&probes.every(([a,b,c])=>{
          const p=ring[a].clone().add(ring[b]).add(ring[c]).multiplyScalar(1/3);
          const names=tags.id===482456391?["paving_stones","residence-stone","residence-lawn"]:["paving_stones"];
          return names.some(name=>top("roads-walkway-"+name,[p.x,p.y])!=null);
        }));
      }
      const court906=[[619.38,-42.74],[626,-52.5],[634,-42]].map(p=>
        ["residence-lawn","residence-stone","paving_stones"].map(s=>top("roads-walkway-"+s,p)!=null));
      const bridgePoint=station(g.D.r[byId(179742152)],.8);
      const underpass=top("roads-bridge-concrete",bridgePoint)-g.standingHeight(...bridgePoint);
      const deckErrors=[];
      for(const [id,name] of [[252233242,"concrete"],[1133746454,"earth"],[1436701595,"concrete"]]){
        const line=g.D.r[byId(id)];
        for(const t of [.035,.14,.25,.36,.47,.58,.69,.8,.915]){
          const p=station(line,t);
          const deck=top("roads-bridge-"+name,p);
          if(id===252233242){g.P.x=p[0];g.P.z=p[1];g.P.obj.position.set(p[0],deck,p[1]);}
          deckErrors.push(Math.abs(deck-g.standingHeight(...p)));
        }
      }
      const creekCrossing=station(g.D.r[byId(605434655)],.47);
      const creekUnderpass=top("roads-bridge-concrete",creekCrossing)-g.standingHeight(...creekCrossing);
      const animalApproach=Roads.animalStair.point(-.1);
      const kerbClearance=top("lm-steps",animalApproach)-Roads.groundHeight(...animalApproach);
      const flight=byId(460872146),steps=g.D.r[flight],count=Number(CampusRoadSurvey.ways[flight].step_count);
      const treads=Array.from({length:count},(_,k)=>{
        const p=station(steps,(k+.5)/count);
        return Math.abs(top("lm-steps",p)-g.standingHeight(...p));
      });
      // Check every lamp base against the surveyed walking width, including unpaved paths.
      const lamps=[...Streetscape.layers.lampTall.items,...Streetscape.layers.lampShort.items],lampClashes=[];
      for(const [i,r] of g.D.r.entries()){
        const tag=CampusRoadSurvey.ways[i]||{};
        if(r.tu||tag.area==="yes"||tag.bridge&&tag.bridge!=="no"||!/^(footway|path|pedestrian|steps|cycleway|track)$/.test(r.t))continue;
        const radius=CampusWalkways.width(r,i)/2+.16;
        for(let j=1;j<r.p.length;j++){
          const [ax,az]=r.p[j-1],[bx,bz]=r.p[j],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz||1;
          for(const {x,z} of lamps){
            if(x<Math.min(ax,bx)-radius||x>Math.max(ax,bx)+radius||z<Math.min(az,bz)-radius||z>Math.max(az,bz)+radius)continue;
            const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2));
            if(Math.hypot(x-ax-t*dx,z-az-t*dz)<radius)lampClashes.push([i,x,z]);
          }
        }
      }
      // The strip is in the sign atlas, so its embossing reuses one draw.
      // Compare the drawn tile centres with walking height, independent of
      // the triangulation used to compute it. Do not count roadside signs.
      const lawn=g.scene.getObjectByName("lm-chongjang");
      const stone=lawn.getObjectByName("lawn-forecourt");
      const tiles=[],corners=[];
      let heightError=0,spaceError=0,roads=0,across=0,bias=false;
      lawn.traverse(o=>{
        if(!o.isMesh||!o.material?.transparent||!o.material.map)return;
        const {uv,position:p}=o.geometry.attributes;if(!uv)return;
        for(let i=0;i+5<p.count;i+=6){
          const u=uv.getX(i),v=uv.getY(i);
          if(u<=.5||u>=.75||v<=.25||v>=.375)continue;
          const x=(p.getX(i)+p.getX(i+2))/2,z=(p.getZ(i)+p.getZ(i+2))/2;
          const h=(p.getY(i)+p.getY(i+2))/2;
          if(u>.625)corners.push(tiles.length);
          else if(v!==uv.getY(i+1))across++;
          heightError=Math.max(heightError,Math.abs(h-g.standingHeight(x,z)));
          for(let j=i;j<i+6;j++)
            if(Roads.isRoad(p.getX(j),p.getZ(j))||Roads.isCrosswalk(p.getX(j),p.getZ(j)))roads++;
          if(tiles.length){
            const a=tiles.at(-1);
            spaceError=Math.max(spaceError,Math.abs(.3-Math.hypot(a[0]-x,a[1]-z)));
          }
          tiles.push([x,z]);
          bias=o.material.polygonOffset&&o.material.polygonOffsetFactor===stone.material.polygonOffsetFactor;
        }
      });
      const promenade={count:tiles.length,corners,spaceError,heightError,roads,across,bias};
      return {promenade,samples,min,max,lowPoint,highPoint,probes,corner129,oldGaps,painted:[...new Set(painted)].sort(),cameraCut,road138,timber,lanes,plazas,court906,underpass,deckErrors,creekUnderpass,kerbClearance,treads,lamps:lamps.length,lampClashes};
    });
    const walk=result.promenade;
    assert.equal(walk.count,385);assert.deepEqual(walk.corners,[0,234,240,384]);
    assert.equal(walk.across,5);assert.equal(walk.roads,0);
    assert(walk.bias&&walk.spaceError<.001&&walk.heightError<.002,"broken tactile walk "+JSON.stringify(walk));
    assert(result.samples>0 && result.min>=0 && result.max<.035, "Pavement crossed or bridged terrain "+JSON.stringify(result));
    assert(result.probes.every(h => h!==null && Math.abs(h)<.08), "Broken paving across a surveyed route "+JSON.stringify(result.probes));

    assert(result.corner129.every(d=>Number.isFinite(d)&&d<.065),"129 landing failed to meet the walking surface: "+JSON.stringify(result.corner129));
    assert(result.oldGaps.every(Boolean),"129 road edge opened onto bare terrain");
    assert.deepEqual(result.painted,["white","yellow"],"129 raised crossing lost its paint or height");
    assert.deepEqual(result.cameraCut,[false,true],"138 road chunk retained the previous camera position");
    assert(result.road138.every(d=>d>.025&&d<.085),"138 roadway intersects terrain: "+result.road138);
    assert.equal(result.timber,true,"Missing surveyed timber path");
    assert.deepEqual(result.lanes,[true,false,true],"Two wheel tracks with an open centre");
    assert.deepEqual(result.court906,[[true,false,false],[false,true,false],[false,true,false]],"906 planting or either approach was paved over");
    assert.equal(result.plazas.length,8);assert(result.plazas.every(Boolean),"Unpaved courtyard interior");
    assert(result.underpass>1.6,"Building gallery must leave the ground passage open: "+result.underpass);
    assert(result.deckErrors.every(d=>d<.05),"Disconnected deck or 75-1 porch: "+result.deckErrors);
    assert(result.creekUnderpass>1.6,"Upper sidewalk bridge blocked its lower road");
    assert(result.kerbClearance>=-.01&&result.kerbClearance<.16,"69 lower landing missed its road edge: "+result.kerbClearance);
    assert.equal(result.treads.length,10);assert(result.treads.every(d=>d<.055),"Standing height missed a wooden tread: "+result.treads);
    assert(result.lamps>100);assert.deepEqual(result.lampClashes,[],"Street lamp intruded on a mapped walkway");

    // Walk up the block-paved path by building 56 using the game's usual destination control.
    await page.evaluate(() => {
      const g=window.__g;
      g.P.x=19.8; g.P.z=475.7; g.setSpeed(4);
      g.walkTo(24.2,464.5,null);
    });
    await page.waitForFunction(() => Math.hypot(__g.P.x-24.2,__g.P.z-464.5)<1.4, null, {timeout:15000});
    await page.evaluate(() => {
      const g=window.__g;g.P.x=621.8;g.P.z=-50.5;g.P.mt=null;g.P.route=[];
      g.walkTo(629.2,-51.7,null);
    });
    await page.waitForFunction(() => Math.hypot(__g.P.x-629.2,__g.P.z+51.7)<1.4, null, {timeout:15000});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});

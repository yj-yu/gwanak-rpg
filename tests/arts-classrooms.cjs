// node tests/run.js tests/arts-classrooms.cjs
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:[]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:850}});
    const url=new URL(process.argv[2]);
    url.searchParams.set("server","off");
    await page.goto(url.href,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.ZoneArts?.ready&&window.ZoneHumSoc?.ready&&window.Roads?.ready
      &&window.Woosuk?.ready&&window.B200?.ready&&window.__g?.scene.getObjectByName("campus-passage-255"),null,{timeout:140000});
    const results=await page.evaluate(()=>{
      const g=__g,edu=ZoneArts.meshes.edu.m,art=ZoneArts.meshes.art.m;
      for(const [name,group] of Object.entries(ZoneArts.meshes)){
        const geo=group.m.geometry;
        for(const attr of ["position","normal"]){
          if(!geo.attributes[attr].array.every(Number.isFinite))throw Error(name+" has non-finite "+attr);
        }
        if(!Number.isFinite(geo.boundingSphere.radius))throw Error(name+" has invalid bounds");
      }
      const height=(mesh,x,z,y,down=true)=>{
        mesh.updateWorldMatrix(true,true);
        const hit=new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,down?-1:1,0)).intersectObject(mesh,true)[0];
        return hit?.point.y??null;
      };
      const college=g.BYDONG.get("12"),court=[332,261],rim=[336.2,262.3];
      const upper=[court,rim].map(([x,z])=>height(edu,x,z,college.top+5));
      let terrace;
      for(let x=320;x<348&&!terrace;x++)for(let z=284;z<305&&!terrace;z++){
        const floor=ZoneArts.educationPlazaFloor(x,z);
        if(floor==null||Roads.groundHeight(x,z)>floor-.18||g.buildingAt(x,z))continue;
        const visible=height(edu,x,z,floor+.38),soffit=height(edu,x,z,floor+.74,false);
        if(visible!=null&&soffit!=null&&soffit>floor+4&&Math.abs(visible-floor)<.1)
          terrace={x,z,visible,walk:Roads.surfaceH(x,z),clear:soffit-floor};
      }
      const lane=(u,d)=>{const l=Math.hypot(37,39.60);return [-7.92+(37*u-39.60*d)/l,-53.81+(39.60*u+37*d)/l];};
      const garage=[];
      for(const u of [6.4,14.9])for(const depth of [6.6,2,-.5,-3.5,-7.6]){
        const [x,z]=lane(u,depth),y=Roads.surfaceH(x,z);
        garage.push({diff:Math.abs(y-Roads.vehH(x,z)),floor:Math.abs(y-ZoneHumSoc.lawGarageFloor(x,z)),
          visible:height(g.BYDONG.get("15").mesh,x,z,y+.46),walk:y,open:!g.buildingAt(x,z)});
      }
      const end=g.BYDONG.get("52-1"),[a,b]=end.p.slice(3,5),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const forward=[(b[0]-a[0])/len,(b[1]-a[1])/len],n=[forward[1],-forward[0]];
      const recess=[.65,.83,.92].map(u=>{
        const x=a[0]+u*(b[0]-a[0])-n[0],z=a[1]+u*(b[1]-a[1])-n[1];
        return {walk:end.walkThrough(x,z,.15),blocked:g.buildingAt(x,z)===end,ceiling:height(art,x,z,Roads.surfaceH(x,z)+1.42,false)};
      });
      const spans=["252","253","255"].map(dong=>{
        const group=g.scene.getObjectByName("campus-passage-"+dong);
        return {dong,draws:group.children.length,parts:group.children.map(m=>m.count),finite:group.children.every(m=>Number.isFinite(m.boundingSphere.radius))};
      });
      const biz=g.BYDONG.get("59"),west=biz.wings.find(b=>b.dong==="59-1");
      const court59=[-1.78,-1.28,-.77,-.26,.52,4,10,17].map(d=>{
        const x=146.7+5.52*.9963+d*.0863,z=-313.2+5.52*.0863-d*.9963,y=Roads.surfaceH(x,z);
        return {y,walk:!g.buildingAt(x,z),ray:height(biz.mesh,x,z,y+.34)};
      });
      const eco=ZoneArts.meshes.eco.m,b220=g.BYDONG.get("220"),bridge=[];
      for(const d of [1,8,18,23]){const x=239.4+27*.899613-d*.436687,z=-311.9+27*.436687+d*.899613,y=Roads.surfaceH(x,z);
        bridge.push({walk:!g.buildingAt(x,z),ceiling:height(eco,x,z,y+1,false),y,owner:b220.walkThrough(x,z)});
      }
      const terrain=g.scene.getObjectByName("research-parking-ramp-ground").parent;
      const drive=ResearchParking,ramp=[40,28,16,6,.4,-1.2,-4.6].map(s=>{
        const p=drive.point(s,1.3),y=Roads.surfaceH(...p),visible=height(eco,...p,y+.35);
        const groundRay=new THREE.Raycaster(new THREE.Vector3(p[0],y+4.8,p[1]),new THREE.Vector3(0,-1,0)).intersectObject(terrain,false)[0]?.point.y;
        return {s,y,groundRay,car:Roads.vehH(...p),walk:!g.buildingAt(...p),roof:height(eco,...p,y+.68,false),visible};
      });
      const walls=[g.buildingAt(...drive.point(-6.59,0))===b220,g.buildingAt(...drive.point(14,drive.half))===b220];
      const hall=g.BYDONG.get("223"),capA=hall.p[5],capB=hall.p[6],width=Math.hypot(capB[0]-capA[0],capB[1]-capA[1]);
      const ux=(capB[0]-capA[0])/width,uz=(capB[1]-capA[1])/width;
      const cap=[.25,.39,.505,.70].map(t=>{const x=capA[0]+t*(capB[0]-capA[0]),z=capA[1]+t*(capB[1]-capA[1]),y=Roads.groundHeight(x,z)+6.1;
        return new THREE.Raycaster(new THREE.Vector3(x-uz*2.1,y,z+ux*2.1),new THREE.Vector3(uz,0,-ux)).intersectObject(Woosuk.mesh,true)[0]?.distance;});
      const spc=g.BYDONG.get("203"),p0=spc.p[3],p1=spc.p[5],wide=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
      const v=[(p1[0]-p0[0])/wide,(p1[1]-p0[1])/wide],q=(u,d)=>[p0[0]+v[0]*u-v[1]*d,p0[1]+v[1]*u+v[0]*d];
      const plaza=[6,12,18].map(d=>{const p=q(16,d),walk=Roads.surfaceH(...p);return {walk,visible:height(B200.plaza,...p,walk+.40)};});
      const eduLane=[],path53=[],asphalt=[];
      Roads._dbg.root.traverse(m=>{if(m.name==="roads-asphalt")asphalt.push(m);});
      const laneAt=(s,d)=>[425.4-.48564*s+.87416*d,194.9+.87416*s+.48564*d];
      for(const s of [2,8,16,23,31,40,44])for(const d of [-1,1]){
        const [x,z]=laneAt(s,d),road=Roads.vehH(x,z),foot=Roads.surfaceH(x,z);
        const ray=new THREE.Raycaster(new THREE.Vector3(x,foot+.48,z),new THREE.Vector3(0,-1,0));
        const pavement=ray.intersectObjects(asphalt,false)[0]?.point.y??null;
        eduLane.push({s,d,road,foot,pavement,pass:!g.buildingAt(x,z,.24),roof:height(edu,x,z,road+1.1,false)});
      }
      const approach=Roads.drivingRoute(397.1,245.8,426.3,192.5),through=approach?.points||[];
      const routePass=through.length>1&&through.every((p,i)=>{
        if(!i)return true;const a=through[i-1],n=Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1]));
        for(let k=1;k<=n;k++)if(g.buildingAt(a[0]+(p[0]-a[0])*k/n,a[1]+(p[1]-a[1])*k/n,.2))return false;
        return true;
      });
      const rampA=[235.7,-166.9],rampB=[230.3,-152.35];
      for(const t of [.05,.23,.50,.77,.94]){
        const x=rampA[0]+(rampB[0]-rampA[0])*t,z=rampA[1]+(rampB[1]-rampA[1])*t;
        const y=Roads.surfaceH(x,z);path53.push({y,mesh:height(art,x,z,y+.28),open:!g.buildingAt(x,z,.12)});
      }
      return {eduLane,routePass,routeLength:approach?.distance,path53,west:Math.max(...west.p.map(p=>p[0])),court59,bridge,ramp,walls,cap,plaza,miss:Object.entries(ZoneArts.stats.bld).filter(([,v])=>v.err).map(([k])=>k),
        ids:["9","11","12","13","50","51","52","52-1"].filter(id=>!ZoneArts.stats.bld[id]?.q),
        members:ZoneArts.meshes.edu.members.filter(m=>m.b===college).length,upper,terrace,garage,recess,spans};
    });
    console.log(JSON.stringify(results));
    assert.ok(results.routePass&&results.routeLength<69,"10-1동 양쪽 차로 사이 차량 내비게이션 경로");
    assert.ok(results.eduLane.every(r=>r.pass&&Math.abs(r.road-r.foot)<.17&&r.pavement!=null&&Math.abs(r.pavement-r.road)<.13),"10-1동 두 관통 차로 양쪽 바퀴의 포장과 이동 높이");
    assert.ok(results.eduLane.filter(r=>[2,8,16,40,44].includes(r.s)).every(r=>r.roof!=null&&r.roof-r.road>4.1),"10-1동 강의동과 남측 연결동 하부의 통과 높이");
    assert.ok(results.path53.every(v=>v.open&&v.mesh!=null&&Math.abs(v.mesh-v.y)<.05)&&results.path53.at(-1).y-results.path53[0].y>.55,"53동 붉은 경사 접근로의 보행 높이");
    assert.ok(results.west>145&&results.west<151,"59-1 석재 동익");
    assert.ok(results.court59.every(v=>v.walk&&v.ray!=null&&Math.abs(v.y-v.ray)<.05),"59동 사이 열린 계단 광장");
    assert.ok(results.bridge.every(v=>v.walk&&v.owner&&v.ceiling-v.y>3.5),"220동 상부 유리교 아래 보행 통로");
    assert.ok(results.ramp.every(v=>v.walk&&Math.abs(v.car-v.y)<.07&&v.groundRay<v.y+.10),"220, 221동 사이 경사로 차량 높이");
    assert.ok(results.ramp[0].y-results.ramp.at(-1).y>2.9&&results.ramp.slice(1).every((v,i)=>v.y<results.ramp[i].y),"차량 입구 쪽으로 연속 하강");
    assert.ok(results.ramp.slice(-2).every(v=>Math.abs(v.visible-v.y)<.05&&v.roof-v.y>2.6),"주차 진입구 바닥과 천장");
    assert.deepEqual(results.walls,[true,true],"터널 후벽과 경사로 옹벽 충돌");
    assert.ok(results.cap.every(Number.isFinite)&&results.cap[1]>results.cap[0]+.35,"223동 남면 석재판과 채광홈의 깊이");
    assert.ok(results.plaza.every(v=>v.visible!=null&&Math.abs(v.visible-v.walk)<.16),"203동 광장 포장 높이");
    assert.deepEqual(results.miss,[]);assert.deepEqual(results.ids,[]);assert.equal(results.members,1);
    assert.ok(results.upper.every(Number.isFinite)&&results.upper[1]-results.upper[0]>5,"12동 옥상 채광정의 바닥과 지붕");
    assert.ok(results.terrace&&Math.abs(results.terrace.visible-results.terrace.walk)<.1,"12동 광장 실물 바닥과 보행 높이");
    for(const v of results.garage)assert.ok(v.open&&v.floor<.04&&v.diff<.04&&v.visible!=null&&Math.abs(v.visible-v.walk)<.10,"15-1동 지하 진입부 두 차로");
    assert.deepEqual(results.recess.map(r=>r.walk),[true,false,true]);assert.deepEqual(results.recess.map(r=>r.blocked),[false,true,false]);
    assert.ok(results.recess.filter(r=>r.walk).every(r=>Number.isFinite(r.ceiling)),"52-1동 기둥과 작업장 천장");
    assert.ok(results.spans.every(r=>r.finite&&r.draws<=3&&r.parts.every(n=>n>0)),"연결동 실물 모델 설치");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

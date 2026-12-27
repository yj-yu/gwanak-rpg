// Measure the visible entrances and their walking surfaces in the normal campus scene.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

function inspect() {
  const g=__g;
  const byKey=key=>g.B.find(b=>ZoneSouth.keyOf(b)===key);
  function frame(b,index){
    const a=b.p[index],c=b.p[(index+1)%b.p.length],w=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const u=[(c[0]-a[0])/w,(c[1]-a[1])/w],n=[-u[1],u[0]];
    return {w,n,at:(along,out)=>[a[0]+u[0]*along+n[0]*out,a[1]+u[1]*along+n[1]*out]};
  }
  const ray=new THREE.Raycaster();
  function hit(b,p,y,dir){
    ray.set(new THREE.Vector3(p[0],y,p[1]),new THREE.Vector3(...dir));
    b.mesh.updateWorldMatrix(true,false);
    return ray.intersectObject(b.mesh,false)[0];
  }
  const ground=p=>Roads.groundHeight(...p),foot=p=>g.standingHeight(...p);
  const coway=byKey("945"),c=frame(coway,3);
  const canopy=[];
  for(let i=0;i<=12;i++){
    const p=c.at((.20+.71*i/12)*c.w,2.85);
    canopy.push(hit(coway,p,ground(p)+8,[0,-1,0])?.point.y??null);
  }
  const plaza=[];
  for(const u of [.32,.57,.81])for(const d of [.8,3,6.5,10,11.8]){
    const p=c.at(c.w*u,d),y=foot(p);
    const h=hit(coway,p,y+.30,[0,-1,0])?.point.y;
    plaza.push({error:Math.abs(y-h),clearance:y-ground(p)});
  }
  const ivi=byKey("950"),v=frame(ivi,16),center=.47*v.w;
  const stairs=[];
  for(let i=0;i<9;i++){
    const p=v.at(center-1.44,2.05+(i+.5)*3.8/9-3.7),y=foot(p);
    const h=hit(ivi,p,y+.35,[0,-1,0])?.point.y;
    stairs.push({y,error:Math.abs(h-y),clear:!g.buildingAt(...p)});
  }
  const column=v.at(center+1.12,.62-3.7),door=v.at(center,-2.5-3.7);
  const dorm=byKey("905"),front=[655.0,33.1],n=[-.438243,-.898858];
  const outside=[front[0]+n[0],front[1]+n[1]],inside=[front[0]-n[0],front[1]-n[1]];
  const lobbyHit=hit(dorm,outside,ground(front)+1.9,[-n[0],0,-n[1]])?.distance;
  const lg=byKey("942"),researchLane=g.D.r.find(r=>r.t==="service"&&r.p.some(([x,z])=>x===824.4&&z===-416.2));
  const last=researchLane?.p.at(-1);
  const laneReadable=researchLane?.p.slice(1,-1).every(p=>Roads.isRoad(...p)&&!g.buildingAt(...p));
  const network=last?g.astar(g.nearestNode(...researchLane.p[0]),g.nearestNode(...last),true):[];
  const staff=byKey("936"),a=staff.p[0],z=staff.p.at(-1);
  const axis=[.93525,-.35399],inner=[.35399,.93525],u=(z[0]-a[0])*axis[0]+(z[1]-a[1])*axis[1];
  const inclines=[];
  for(const t of [.2,.48,.83]){
    const point=v=>[a[0]+u*t*axis[0]+v*inner[0],a[1]+u*t*axis[1]+v*inner[1]];
    inclines.push((foot(point(-1))-foot(point(-7.9)))/6.9);
  }
  const route=BuildingGeometry.hospitalAccess,centre=byKey("vet-center");
  const vestibule=frame(centre,10),end=route.foyer.at(-1),inward=[vestibule.n[0],0,vestibule.n[1]];
  const doorSight=[-.55,0,.55].map(d=>{
    const p=[end[0]+inward[2]*d,end[1]-inward[0]*d];
    return hit(centre,p,foot(p)+1.6,inward)?.distance||0;
  });
  const under=vestibule.at(vestibule.w*.5,-.79),shade=hit(centre,under,foot(under)+1,[0,1,0]);
  const doorClear=shade?shade.point.y-foot(under):0;
  const rails=[[3.32,2.2],[-2.26,1.25]].map(([side,depth])=>{
    const p=vestibule.at(vestibule.w*.5-side,-depth),y=foot(p);
    const cap=hit(centre,p,y+1.8,[0,-1,0]);
    return {solid:g.buildingAt(...p)===centre,height:(cap?.point.y??0)-y};
  });
  const apron=[];
  for(let i=1;i<route.drive.length;i++){
    const a=route.drive[i-1],b=route.drive[i];
    for(const t of [.1,.5,.9]){
      const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],y=foot(p);
      const deck=hit(centre,p,y+.25,[0,-1,0]);
      apron.push({lift:(deck?.point.y??-1e4)-y,open:!g.buildingAt(...p)});
    }
  }
  // Just uphill of the sidewalk, the old asphalt cut below the terrain
  // between rows. Cover the off-centre patches, not just the route nodes.
  let driveCover=Infinity;
  for(const p of [[75.96,-735.82],[75.94,-736.1],[76.1,-733.4],[76.42,-732.37]]){
    const y=ground(p),paving=hit(centre,p,y+.3,[0,-1,0]);
    driveCover=Math.min(driveCover,(paving?.point.y??-1e4)-y);
  }
  const ramp=[];
  const level=(x,offset=0)=>{
    const i=x<route.drive[2][0]?1:2,a=route.drive[i],b=route.drive[i+1];
    return foot([x,a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])+offset]);
  };
  for(let x=80;x<=130;x+=.25){
    ramp.push({rise:level(x+2)-level(x),cross:Math.abs(level(x,4)-level(x,-4))});
  }
  let trunks=0;
  for(const mesh of Object.values(g.campusTrees)){
    const a=mesh.instanceMatrix.array;
    for(let i=0;i<mesh.count;i++){
      const k=i*16;
      if(a[k+5]&&route.paved(a[k+12],a[k+14]))trunks++;
    }
  }
  const vet=byKey("80-1"),garage=frame(vet,2);
  const entrance=frame(vet,6),stop=g.mapWalkPoint(vet);
  const courtDoor=entrance.at(entrance.w*.47,1.82);
  const thresholdGap=Math.hypot(stop[0]-courtDoor[0],stop[1]-courtDoor[1]);
  const headroom=[];
  for(const u of [.39,.47,.57])for(const d of [1,1.82,3]){
    const p=entrance.at(entrance.w*u,d),y=foot(p);
    const cap=hit(vet,p,y+4,[0,-1,0]);
    headroom.push((cap?.point.y??-1e4)-y-.28);
  }
  const panel=hit(vet,courtDoor,foot(courtDoor)+1.55,[-entrance.n[0],0,-entrance.n[1]])?.distance;
  const drive=[-1,.2,2,5,8,11.75].map(d=>{
    const door=garage.at(garage.w*.38,0),p=d<0?garage.at(garage.w*.38,d):[door[0]+1.25*d/12,door[1]+17.6*d/12],y=foot(p);
    return {y,error:Math.abs(y-(hit(vet,p,y+.16,[0,-1,0])?.point.y??1e4)),open:!g.buildingAt(...p),clearance:y-ground(p)};
  });
  const vetBack=garage.at(garage.w*.39,-5.25);
  const bio=byKey("81"),frontBio=frame(bio,1);
  const y=ground(frontBio.at(frontBio.w*.5,1))+.14,h=4.75;
  const glassD=[1.6,2.55].map(f=>hit(bio,frontBio.at(frontBio.w*.47,3),y+f*h,[-frontBio.n[0],0,-frontBio.n[1]])?.distance);
  const rear=frontBio.at(frontBio.w*.47,-3.62),post=frontBio.at(.35*frontBio.w/Math.round(frontBio.w/7.4),-.30);
  const path=[272.45+.434*10,-596.07+.901*10],wall=[path[0]+.901*1.56,path[1]-.434*1.56];
  const passage=!g.buildingAt(...frontBio.at(frontBio.w*.47,-1.5))&&g.buildingAt(...rear)===bio&&g.buildingAt(...post)===bio;
  const pathWalk=!g.buildingAt(...path)&&g.buildingAt(...wall)===bio;
  const woo=byKey("153"),front153=frame(woo,3);
  const grade153=BuildingGeometry.perimeterGrade(woo.p,Roads.groundHeight);
  // The east edge runs south. At eye level a pier meets the mapped outline,
  // then the glass falls back, without moving the roof as details load.
  const bay153=front153.w/4;
  const wu=[.05,.54,1.05,1.54,2.05,2.54,3.05,3.54].map(f=>
    hit(woo,front153.at(f*bay153,-2),grade153+2.65,[front153.n[0],0,front153.n[1]])?.distance);
  const hall153={fl:woo.fl,rise:woo.top-grade153,depth:wu,openings:ZoneSouth.windows.buildings["153"]};
  const homes=["80","80-1","81","153","901","903","904","906","915","916","918","921","922","923","924","925","926","932","934","935","940","941","942","943","946"];
  const built=new Set(ZoneSouth.built.map(b=>b.key));
  const absent=homes.filter(key=>!built.has(key));
  const northPath=[722.528,-128.94],insideNorth=[726.9,-128.94];
  const path922=!g.buildingAt(...northPath)&&g.buildingAt(...insideNorth)===byKey("922");
  return {absent,hall153,doorSight,doorClear,rails,path922,canopy,plaza,stairs,drive,apron,driveCover,ramp,trunks,thresholdGap,panel,headroom,vetBack:g.buildingAt(...vetBack)===vet,glassD,passage,pathWalk,column:g.buildingAt(...column)===ivi,door:g.buildingAt(...door)===ivi,
    lobbyHit,lobbyEntry:!g.buildingAt(...outside)&&g.buildingAt(...inside)===dorm,
    lg:!!lg&&laneReadable&&last&&!g.buildingAt(...last)&&network.length>2,inclines};
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
    args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:[]});
  try{
    for(const [quality,width,height] of [["low",500,735],["high",1280,800]]){
      const page=await browser.newPage({viewport:{width,height}});
      const url=new URL(process.argv[2]||"http://127.0.0.1:8000/");
      url.searchParams.set("server","off");url.searchParams.set("gfx",quality);
      await page.goto(url.href,{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.ZoneSouth?.ready&&window.Roads?.ready,null,{timeout:150000});
      const m=await page.evaluate(inspect);
      console.log(quality,JSON.stringify(m));
      assert.deepEqual(m.absent,[],"the residence and research buildings must install their custom meshes");
      const hall=m.hall153;
      assert.ok(hall.fl===5&&Math.abs(hall.rise-23.58)<.01,"153 rises five floors above its perimeter grade");
      assert.ok(hall.depth.every((d,i)=>Math.abs(d-(i%2?2.65:2))<.02),"153 recessed lobby alternates with four street piers");
      assert.equal(hall.openings,96,"153 reuses the near-only frames on all four upper floors");
      assert.ok(m.path922,"the 922 north-wing street camera is on the walk outside a solid wall");
      assert.ok(m.canopy.every(Number.isFinite)&&Math.max(...m.canopy)-Math.min(...m.canopy)>1.0,"945's canopy curves in elevation");
      assert.ok(m.plaza.every(v=>v.error<.025&&v.clearance>-.04),"945's paved approach coincides with the walkable surface above terrain");
      assert.ok(m.stairs.every((s,i)=>s.clear&&s.error<.02&&(!i||(m.stairs[i-1].y-s.y>.13&&m.stairs[i-1].y-s.y<.21))),"950 has nine walkable stone treads");
      assert.ok(m.column&&m.door,"the round entrance column and the back of the IVI lobby block walking");
      assert.ok(m.lobbyEntry&&m.lobbyHit>.8&&m.lobbyHit<1.1,"905's connector has glazing and collision on the same line");
      assert.ok(m.lg,"942's access driveway is connected to the road graph and ends inside the open piloti");
      assert.ok(m.inclines.every(s=>Math.abs(s)<.13),"936's forecourt slopes gently to its parking road");
      assert.ok(m.doorSight.every(d=>d>1.15&&d<1.53)&&m.doorClear>2.22&&m.doorClear<2.82,"80 lobby glass and canopy line up with the map entrance");
      assert.ok(m.rails.every(r=>r.solid&&r.height>.85&&r.height<1.29),"80 side rails rise from the driveway and block the drop");
      assert.ok(m.apron.every(p=>p.open&&p.lift>0&&p.lift<.18),"the hospital walk stays on the paved approach");
      assert.ok(m.driveCover>.015&&m.driveCover<.13,"the curved driveway covers the grass at the foot of the hill");
      assert.ok(m.ramp.every(p=>p.rise>.18&&p.rise<.45&&p.cross<.4),"no hollow or steep camber on the hospital drive");
      assert.equal(m.trunks,0,"a tree occupies the veterinary approach");
      assert.ok(m.thresholdGap<.01&&m.panel>1.3&&m.panel<1.8,"80-1 map stop faces the glazed entrance");
      assert.ok(m.headroom.every(v=>v>2.25&&v<3.4),"80-1 canopy clears the high courtyard");
      assert.ok(m.drive.every(v=>v.open&&v.error<.025&&v.clearance>-.04)&&m.vetBack,"80-1's sloping garage meets the player and stops at its back wall");
      assert.ok(m.drive[0].y-m.drive.at(-1).y>2,"the hospital drive rises from the service road");
      assert.ok(m.glassD[0]<2&&m.glassD[1]>5.85,"81's glass storey projects out in front of the open gallery");
      assert.ok(m.passage&&m.pathWalk,"81's sheltered walk reaches the door and its column and stone retaining wall have collision");
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

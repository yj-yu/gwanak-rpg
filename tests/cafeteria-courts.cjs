// Walk the two levels at the dorm junction, the cafeteria steps and the 75/75-1 forecourts.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

function survey(){
  const g=__g,game=p=>g.standingHeight(...p),ground=p=>Roads.groundHeight(...p);
  const down=new THREE.Vector3(0,-1,0),ray=new THREE.Raycaster();
  const edu=ZoneArts.meshes.edu.m,paving=g.scene.getObjectByName("b75-pave");
  function top(mesh,p,y){
    mesh.updateWorldMatrix(true,false);
    ray.set(new THREE.Vector3(p[0],y,p[1]),down);
    return ray.intersectObject(mesh,false)[0]?.point.y;
  }
  const P=ZoneArts.park,a=P[0],b=P[1],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const at=(u,d)=>[a[0]+ux*u+uz*d,a[1]+uz*u-ux*d];
  const pad=SportsPads.pads.find(p=>p.id==="bbE"),roof=pad.level-g.BASE,sill=roof-6.36;
  const entrance=at(12.1,.8),post=at(8.22,.15),stop=at(12.1,-8.13);
  function move(p,y){g.P.x=p[0];g.P.z=p[1];g.P.obj.position.set(p[0],y,p[1]);}
  move(entrance,sill);const lower=[];
  for(const d of [4.1,1,.33,-.45,-2,-3.8]){
    const p=at(12.1,d);move(p,sill);
    lower.push({y:game(p),draw:top(edu,p,sill+.26),open:!g.buildingAt(...p)});
  }
  move(stop,sill);const back=!!g.buildingAt(...stop);
  move(post,sill);const column=!!g.buildingAt(...post);
  const overlapped=at(12.1,-2.0);move(overlapped,roof);
  const upper={y:game(overlapped),free:!g.buildingAt(...overlapped)};
  const court=[];for(const u of [8,20,32])for(const d of [-6,-15,-28])court.push(game(at(u,d)));
  const switchback=[];
  for(const u of [.96,2.42])for(const d of [3.68,5.15,7.06,8.36]){
    const p=at(u,d),y=game(p);switchback.push([y,top(edu,p,y+.14)]);
  }
  const mid=ZoneArts.stats.bld["76"].fm,steps=[];
  // Use the surveyed front edge rather than the rounded label position for tread depths.
  const hall=g.BYDONG.get("76"),edge=hall.p.slice(0,2),dx=edge[1][0]-edge[0][0],dz=edge[1][1]-edge[0][1];
  const mag=Math.hypot(dx,dz),T=[dx/mag,dz/mag],N=[-T[1],T[0]];
  const approach=(w,d)=>[mid[0]+w*T[0]+d*N[0],mid[1]+w*T[1]+d*N[1]];
  for(const side of [-1,1])for(let i=-1;i<15;i++){
    const p=approach(side*(3.1+.34*(i+.5)),.8),y=game(p);
    steps.push([y,top(edu,p,y+.11),ZoneArts.cafeteriaSteps(...p)]);
  }
  const lane=[],lowerSteps=[];
  for(const w of [-7,0,7])for(const d of [1.55,3.85,6.2,9.14,11.7]){
    const p=approach(w,d);
    if(ZoneArts.cafeteriaSteps(...p)!=null)throw Error("duplicate step at "+p);
  }
  for(const w of [-8,-4,0,4,8])for(const d of [3.85,4.5,6.2]){
    const p=approach(w,d);
    lane.push([game(p),Roads.vehH(...p),Roads.isRoad(...p)]);
  }
  for(const f of [.32,.5,.68]){
    const p=[396+8*f,168.7-14.3*f];
    lowerSteps.push([game(p),Landmarks.stairFloor(...p)]);
  }
  const small=B75.f751,big=B75.f75,surfaces=[];
  for(const q of [B75.P751(small.sEnt+5.2,0,small.DW*.55),B75.P75((big.L*.45),0,big.tv+.6)]){
    const p=[q[0],q[2]],y=game(p);surfaces.push([y,top(paving,p,y+.12),B75.walkingSurface(...p)]);
  }
  const overheadPoint=[-191.7,604.45],roadY=ground(overheadPoint);
  const decks=[];
  g.scene.traverse(o=>{if(o.isMesh&&(o.name==="roads-bridge-concrete"||o.parent?.name==="roads-bridge-concrete"))decks.push(o);});
  ray.set(new THREE.Vector3(overheadPoint[0],roadY+12,overheadPoint[1]),down);
  const deckY=ray.intersectObjects(decks,false)[0]?.point.y;
  const clearance=deckY-roadY;
  move(overheadPoint,roadY);const under=game(overheadPoint);
  move(overheadPoint,deckY);const over=game(overheadPoint);
  const gym=ZoneArts.meshes.gym.m,building=g.BYDONG.get("71"),start=building.p[10],end=building.p[11];
  const span=Math.hypot(end[0]-start[0],end[1]-start[1]);
  const normal=[(end[1]-start[1])/span,(start[0]-end[0])/span];
  const north=d=>[start[0]+.54*(end[0]-start[0])+normal[0]*d,start[1]+.54*(end[1]-start[1])+normal[1]*d];
  const below=north(-2.70),backGym=north(-8.10),bridgeLevel=ground(north(-.5))+.12+3.42;
  const gymWalk=!g.buildingAt(...below)&&g.buildingAt(...backGym)===building;
  const soffit=top(gym,below,bridgeLevel+.36);
  const u=[-.750229,.661178],pos=[91.94981,-695.22167],out=[.661178,.750229];
  const cursor=(along,across)=>[pos[0]+along*u[0]+across*out[0],pos[1]+along*u[1]+across*out[1]];
  const ramp=[];
  let previous=ground(pos)+.055;
  for(let flight=0;flight<4;flight++){
    const dir=flight%2?-1:1;
    for(let k=0;k<12;k++){
      const p=cursor(dir*4.20*((k+.5)/12-.5),flight%2?1.25:0);
      move(p,previous);const y=game(p),draw=top(gym,p,y+.12);
      ramp.push({delta:y-previous,error:Math.abs(y-draw),clear:!g.buildingAt(...p)});
      previous=y;
    }
    const landing=cursor(dir*2.52,.62);move(landing,previous);previous=game(landing);
  }
  return {gymWalk,bridgeLevel,soffit,ramp,roof,sill,streetEye:ground([401.336,103.055])+3,lower,back,column,upper,court,switchback,steps,lane,lowerSteps,surfaces,clearance,under,over};
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:[]});
  try{for(const [quality,width,height] of [["low",500,730],["high",1280,800]]){
    const page=await browser.newPage({viewport:{width,height}}),url=new URL(process.argv[2]||"http://127.0.0.1:8000/");
    url.searchParams.set("server","off");url.searchParams.set("gfx",quality);
    await page.goto(url.href,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.B75?.ready&&window.ZoneArts?.ready&&window.Sports?.ready&&window.Roads?.ready&&window.CampusWalkways?.surfacesReady&&window.Landmarks?.ready,null,{timeout:150000});
    const m=await page.evaluate(survey);console.log(quality,JSON.stringify(m));
    assert.ok(m.streetEye<m.roof-2.3,"the photographed west street is below the parking deck");
    assert.ok(m.lower.every(r=>r.open&&Math.abs(r.y-m.sill)<.06&&Math.abs(r.draw-r.y)<.06),"walk under the west beam to the recess");
    assert.ok(m.back&&m.column,"back wall and column stop movement at parking level");
    assert.ok(m.gymWalk&&Math.abs(m.soffit-m.bridgeLevel-.30)<.035,"the suspended gym gallery has a walkable route under its deck and solid glass behind it");
    assert.ok(m.ramp.every(t=>t.clear&&t.delta>.13&&t.delta<.23&&t.error<.037),"all four POSCO stair flights use the step below the player's feet");
    assert.ok(m.upper.free&&Math.abs(m.upper.y-m.roof)<.07&&m.court.every(y=>Math.abs(y-m.roof)<.07),"the same point and the rest of both courts stay playable from above");
    assert.ok(m.switchback.every(([walk,draw])=>Number.isFinite(draw)&&Math.abs(walk-draw)<.035),"both exterior stair flights carry the player's feet");
    assert.ok(m.steps.every(([walk,draw,surface])=>surface!=null&&Number.isFinite(draw)&&Math.abs(walk-draw)<.035),"both flights beside the entrance are walkable");
    assert.ok(m.lane.every(([walk,road,on])=>on&&Math.abs(walk-road)<.035),"the access lane is open");
    assert.ok(m.lowerSteps.every(([walk,y])=>Number.isFinite(y)&&Math.abs(walk-y)<.035),"the lower stair carries the player");
    assert.ok(m.surfaces.every(([walk,draw,surface])=>surface!=null&&Number.isFinite(draw)&&Math.abs(walk-draw)<.045),"the 75 terrace and 75-1 entry deck share their walking height with the visible paving");
    assert.ok(m.clearance>3.8&&m.clearance<5.8&&m.over-m.under>3.8,"walk both the 75-1 porch bridge and the service lane underneath");
    await page.close();
  }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

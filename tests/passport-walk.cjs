// node tests/passport-walk.cjs
// Render the same detail button, run its click handler and inspect the
// real player route. Use the fixed campus footprint before the roads LOD.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
const game=read("index.html"),tour=read("tour.js"),D=require("../campus.json");
function part(text,from,to){
  const i=text.indexOf(from),j=text.indexOf(to,i+from.length);
  assert(i>=0&&j>i,from);return text.slice(i,j);
}
const B=D.b.map(b=>{
  const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);
  return {dong:b.d,p:b.p,c:b.c,wingOf:b.wingOf,
    bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
});
const BYDONG=new Map(B.map(b=>[b.dong,b]));
const wing=BYDONG.get("62-1"),P={route:[],x:0,z:0};
const API={};
new Function("API",part(read("central-library.js"),"API.entranceLink=","const MOBILE="))(API);
const route=part(read("movement.js"),"function planWalk(","Object.assign(MV,{planWalk");
const window={CentralLib:API,__g:{BYDONG}};
window.Move={planWalk:new Function("globalThis",route+";return planWalk;")(window)};
// The main library keeps the same pedestrian door throughout streaming.
// Include the canopy supports before marking a segment as walkable.
new Function("window",read("building-geometry.js"))(window);
const main=BYDONG.get("62"),porch=window.BuildingGeometry.libraryPorch(main.p);
Object.assign(main,{walkEntry:porch.walkEntry,postAt:porch.postAt});
const admin=BYDONG.get("60");
const shell=window.BuildingGeometry.shellProfile({d:"60",p:admin.p},44,50,()=>47);
const G=new Function("D","window","P","B","BYDONG",`
  const campus=D,hAt=siteHeight;
  ${part(read("tests/library-scale.cjs"),"function siteHeight(","function checkPortico(")}
  ${part(game,"function pip(","let TREES=")}
  ${game.match(/^const CAR=.*$/m)[0]}
  ${game.match(/^const entranceBuilding=.*$/m)[0]}
  ${part(game,"const NODES=[],NIDX=","/* ───────── 장소 고르기")}
  ${part(game,"// 탭 이동:","function enterBuilding(")}
  const keys={},joy={},GATE=[-237.8,-398.1],BUDLE=null;
  const [X0,Z0,X1,Z1]=D.bounds,standingHeight=(x,z)=>window.floor?.(x,z)??siteHeight(x,z);
  const speed=1,runToggle=false,falls=null,camYaw=0;
  ${game.match(/^const clamp=.*$/m)[0]}
  ${game.match(/^const inBounds=.*$/m)[0]}
  ${part(game,"function segDist(","function chooseDest(")}
  ${part(game,"function playerFloor(","let sideDirty=true;")}
  return {P,keys,playerStep,nearbyBuilding,get facing(){return facing;},NODES,ADJ,buildKeys:NIDX.size,walkEntry,mapWalkPoint,mapWalkPlan,buildingAt,nearestNode,BYDONG,astar,walkTo,toast(){},walkPath};
`)(D,window,P,B,BYDONG);
assert(G.NODES.length>0&&G.NODES.length===G.ADJ.length);
assert.equal(G.buildKeys,0,"temporary coordinates survived graph construction");
const snapshot=JSON.stringify([G.NODES,G.ADJ]);
// 85 is beyond the open ground floor of 81. Just the end of the jamb
// crosses the line from the bend in road 751 to the veterinary entrance.
{
  const start=[261,-527],a=[256.7,-551.7,0],bend=[254.3,-560.8,0];
  const stop=G.mapWalkPoint(BYDONG.get("85"));
  const jamb=(x,z)=>Math.hypot(x-257.33364,z+554.9927)<.04;
  const env={NODES:[a,bend],ADJ:[[[1,15,true]],[[0,15,true]]],astar:G.astar,buildingAt:jamb,hAt:()=>0};
  const plan=window.Move.planWalk(start,stop,env);
  assert.deepEqual(plan,[a.slice(0,2),bend.slice(0,2),stop]);
  assert.deepEqual(window.Move.planWalk(start,stop,{...env,buildingAt:()=>false}),[a.slice(0,2),stop]);
}
// The old connector remains valid when the footpath cannot be joined.
{
  const a=[-12,0,0],z=[46,0,0];
  const trial=(car=false,at=()=>false,hAt=()=>0,y=2.5)=>window.Move.planWalk([0,y],z.slice(0,2),{
    NODES:[a,z],ADJ:[[[1,58,car]],[[0,58,car]]],astar:G.astar,buildingAt:at,hAt
  })[0];
  const back=a.slice(0,2);
  assert.deepEqual(trial(),[1.5,0]);
  assert.deepEqual(trial(true),back);
  assert.deepEqual(trial(false,(x,y)=>x>.51&&x<1.08&&y>.7&&y<1.9),back);
  assert.deepEqual(trial(false,undefined,x=>x>1&&x<2?2:0),back);
  assert.deepEqual(trial(false,undefined,undefined,3.4),back);
}
const door=G.NODES[wing.door].slice(0,2),plaza=D.r[290].p[0];
const site={c:wing.c,b:wing,r:18},gate={c:[-237.8,-398.1],r:26};
const lib=BYDONG.get("62"),POS={kjgarden:site,gate,lib:{b:lib,c:lib.c,r:60}};
function render(lang){
  return new Function("G","POS","L",`
    const P=()=>G.P,E=s=>s,S={stamps:{},quiz:{}},ROUTES=[],CATC={},RARE={};
    const lmById=id=>({id,name:id}),photoFor=()=>null;
    const close=()=>{};
    ${part(tour,"const distTo=id=>","let PHOTOS=[];")}
    ${part(tour,"function tabDetail(","function answer(")}
    return id=>{
      const btn={dataset:{walk:id}},el={querySelectorAll:()=>[btn]};
      ${part(tour,'el.querySelectorAll("[data-walk]")','el.querySelectorAll("[data-route]")')}
      return {html:tabDetail(id),click:btn.onclick};
    };
  `)(G,POS,(ko,en)=>lang==="en"?en:ko);
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function check(start,id,end,lang="ko"){
  const original=POS[id].c.slice();
  [P.x,P.z]=start;
  const old=JSON.stringify(P),btn=render(lang)(id);
  assert.equal(JSON.stringify(P),old,"preview must not start or replace a walk");
  btn.click();
  const pts=[start,P.mt,...P.route];
  const meters=pts.slice(1).reduce((d,p,i)=>d+dist(pts[i],p),0);
  const value=btn.html.match(/data-walk="[^"]+"[^>]*>[^<]*?([0-9]+)\s*m\b/i);
  assert.ok(value,btn.html.slice(-242));
  if(end)assert.deepEqual(pts.at(-1),end,"destination must match the building action");
  assert.equal(+value[1],Math.round(meters),"metres along the planned walk");
  assert.deepEqual(POS[id].c,original,"leave the photo and stamp target alone");
  assert.equal(P.mtB,POS[id].b??null);
  if(id==="kjgarden")assert.match(btn.html,lang==="en"?/entrance/i:/입구/);
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],n=Math.ceil(dist(a,b)/.12);
    for(let j=1;j<=n;j++){
      const owner=G.buildingAt(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n);
      assert.ok(!owner,`${id} blocked by ${owner?.dong} at ${a} to ${b}`);
    }
  }
  return meters;
}
assert.equal(check(door,"kjgarden",door),0);
assert.ok(check(plaza,"kjgarden",door,"en")<32);
assert.ok(check(gate.c,"kjgarden",door)>dist(gate.c,door)+30);
assert.ok(check(door,"gate",gate.c)>dist(door,gate.c)+30);
assert.equal(check([gate.c[0]-8,gate.c[1]],"gate",gate.c,"en"),8);
// With only the main library built and no administration module, avoid the solid placeholder at 60.
const square=[-3.3,221.9],detour=check(square,"lib",porch.walkEntry);
assert.ok(detour>160&&detour<200);
// The default first frame already has the two-bay link. The graph itself
// stays unchanged. The route should now use 504 and the right-hand stair.
Object.assign(admin,{walkThrough:shell.walkThrough,walkEntry:shell.walkEntry});
const meters=check(square,"lib",porch.walkEntry);
assert.ok(Math.abs(meters-93.019)<.01&&meters+70<detour);
assert.deepEqual([P.mt,...P.route],[[23.6,248.5],[28.6,253.3],[58.2,281.9],porch.walkEntry]);

assert.deepEqual(P.route.at(-1),porch.walkEntry);
assert.ok(dist(P.route.at(-1),lib.c)<POS.lib.r);
assert.equal(G.buildingAt(...P.route.at(-1)),null);
for(const sign of [-1,1]){
  const p=porch.at(porch.door+sign*porch.side,porch.front);
  assert.equal(G.buildingAt(...p),main);
  check(porch.at(porch.door+sign*5.2,porch.front-3),"lib",porch.walkEntry);
}
// A restaurant location is a discovery point inside a building. Navigate
// just outside it without losing the radius or moving the original point.
POS.duref={c:[-220.5,614.3],r:18};
POS.f301={c:[138.6,1291.1],r:18};
POS.f302={c:[117.8,1476.6],r:18};
for(const [id,start] of [["duref",[-257.2,495.3]],["f301",[-219,-438]],["f302",[-219,-438]]]){
  const q=POS[id],goal=G.walkEntry(null,q.c,q.r);
  assert.equal(G.buildingAt(...goal),null);
  assert.ok(dist(goal,q.c)+1.2<q.r);
  const walk=check(start,id,goal);
  if(id==="duref")assert.ok(walk<300);
}
POS.stadium={c:[-67.48356,-295.35068],r:61.26};
const museum=[63.2,-240.4];
check(museum,"stadium",POS.stadium.c);
let foot=museum;
for(const target of [P.mt,...P.route]){
  while(dist(foot,target)>1.2){
    const k=.17/dist(foot,target);
    foot=foot.map((v,i)=>v+(target[i]-v)*k);
    assert.equal(G.buildingAt(...foot),null,"cutting a waypoint must not hit 149");
  }
}
assert.ok(dist(foot,POS.stadium.c)<=1.2);
// Use playerStep at multiple tick intervals. Check the actual ground path,
// including the last few centimetres where a full stride would overshoot.
function follow(from,id,dt){
  Object.assign(P,{obj:{position:{x:from[0],y:10,z:from[1]}},st:100,yaw:0});
  const length=check(from,id),goal=P.route.at(-1)||P.mt;
  let moved=0,ticks=0;
  while(P.mt&&ticks++<18000){
    const old=[P.x,P.z];
    G.playerStep(dt);
    const stride=dist(old,[P.x,P.z]);
    assert.ok(stride<=8*dt+1e-7,"normal walking speed");
    moved+=stride;
  }
  assert.equal(P.mt,null);
  assert.ok(dist([P.x,P.z],goal)<1e-6,id+" arrival");
  assert.ok(Math.abs(moved-length)<1e-5,id+" travelled "+moved+" of "+length);
}
// A 25 m diagonal from the eastern end of 727 just clips the southeast
// corner of 103. Neither the old 60 cm samples nor a 12 cm grid sees it.
{
  const to=[-79.6183,-61.1641],from=D.r[727].p.at(-1);
  const sx=to[0]-from[0],sz=to[1]-from[1];
  assert.equal(G.buildingAt(from[0]+sx*.763,from[1]+sz*.763)?.dong,"103");
  for(const dt of [1/20,1/30,1/60]){
    Object.assign(P,{x:from[0],z:from[1],obj:{position:{x:from[0],y:10,z:from[1]}},st:100,yaw:0});
    G.walkTo(...to,null,true);
    assert(P.route.length,"short approach through the masonry");
    let n=0;while(P.mt&&n++<900)G.playerStep(dt);
    assert(dist([P.x,P.z],to)<1e-6,"blocked on approach to 103");
  }
}
// 151 opens out over the plaza. The perimeter of the glass storeys is
// too far from the actual front door to trigger a manual visit.
const art=BYDONG.get("151");
const artShell=window.BuildingGeometry.shellProfile({d:"151",p:art.p},25,28,()=>26);
Object.assign(art,{walkEntry:artShell.walkEntry,walkThrough:artShell.walkThrough,entryDistance:artShell.entryDistance});
POS.moa={b:art,c:art.c,r:50.816};
const routeStart=[-219,-438],serviceEnd=D.r[745].p.at(-1);
check(routeStart,"moa",art.walkEntry,"en");
// The plaza on the west is the entrance to #70. The stone on the
// north side and the round corner next to it are not extra doors.
const annex=BYDONG.get("70"),museumPlan=window.BuildingGeometry.museumEntrance(annex.p);
const facade70=window.BuildingGeometry.shellProfile({d:"70",p:annex.p,fl:4,h:16.4},43.8,49.7,()=>45);
assert.equal(facade70.fl,2);assert.equal(facade70.h,14.4);
Object.assign(annex,{walkEntry:facade70.walkEntry,entryDistance:facade70.entryDistance});
POS.museum={b:annex,c:annex.c,r:65};
assert.deepEqual(window.BuildingGeometry.museumEntrance(annex.p.slice().reverse()).walkEntry,annex.walkEntry);
assert.equal(window.BuildingGeometry.museumEntrance(art.p),null);
for(const mode of ["?museum=0","?bld=0"]){
  const view={location:{search:mode}};
  new Function("window",read("building-geometry.js"))(view);
  assert.equal(view.BuildingGeometry.museumEntrance(annex.p),null);
}
for(const u of [-5.52,-3.08,-1.31,0,1.28,3.39,5.14]){
  [P.x,P.z]=museumPlan.at(u,1.46);
  P.mt=P.mtB=null;P.route=[];
  P.yaw=Math.atan2(-museumPlan.nx,-museumPlan.nz);
  G.playerStep(1/30);
  assert.equal(G.facing===annex,Math.abs(u)<2.42);
  assert.equal(G.nearbyBuilding(4.5)===annex,Math.abs(u)<2.42);
}
assert.equal(annex.entryDistance(...museumPlan.at(0,-.36)),Infinity);
const platform=D.r[522].p.at(-1);
for(const distance of [31.5,34.1,36,38.8,41.5]){
  const from=museumPlan.at(0,distance);
  assert.ok(Math.abs(check(from,"museum",annex.walkEntry)-(distance-1.42))<1e-5,"no U turn on the apron");
  assert.equal(P.route.length,0);
  assert(window.BuildingGeometry.museumApproach(annex.walkEntry,from));
  for(const u of [-3.2,2.4])assert(!window.BuildingGeometry.museumApproach(museumPlan.at(u,distance),annex.walkEntry));
}
assert(!window.BuildingGeometry.museumApproach(platform,annex.walkEntry));
assert(!window.BuildingGeometry.museumApproach(museumPlan.at(0,35),art.walkEntry));
for(const [from,lang] of [[platform,"ko"],[museumPlan.at(0,36),"en"],[museum,"ko"],[gate.c,"en"],[art.walkEntry,"ko"]]){
  const length=check(from,"museum",annex.walkEntry,lang);
  assert(length>=dist(from,annex.walkEntry)-1e-6);
  for(const dt of [1/60,1/30,1/20])follow(from,"museum",dt);
  P.mtB=null;
  assert.equal(G.nearbyBuilding(4.5),annex);
  assert(annex.entryDistance(P.x,P.z)<.001);
}

const archive=BYDONG.get("103"),kyuBase=window.BuildingGeometry.shellProfile({d:"103",p:archive.p,fl:4,h:16.4},33.8,37.8,()=>34.72);
if(kyuBase?.walkEntry)Object.assign(archive,{walkEntry:kyuBase.walkEntry,entryDistance:kyuBase.entryDistance});
POS.kyu={b:archive,c:archive.c,r:60};
const first=[-87.2,-71.7],last=D.r[727].p.at(-1);
const archPlan=window.BuildingGeometry.archiveEntrance(archive.p);
const revPlan=window.BuildingGeometry.archiveEntrance(archive.p.slice().reverse());
assert.deepEqual(revPlan.walkEntry,archive.walkEntry);
assert.equal(window.BuildingGeometry.archiveEntrance(art.p),null);
for(const mode of ["?kyu=0","?bld=0"]){
  const view={location:{search:mode}};
  new Function("window",read("building-geometry.js"))(view);
  assert.equal(view.BuildingGeometry.archiveEntrance(archive.p),null);
}
for(const u of [-4.92,-3.1,-1.37,0,1.45,3.22,5.21]){
  [P.x,P.z]=archPlan.at(u,1.53);
  P.mt=P.mtB=null;P.route=[];
  P.yaw=Math.atan2(-archPlan.nx,-archPlan.nz);
  G.playerStep(1/30);
  assert.equal(G.facing===archive,Math.abs(u)<2.5);
  assert.equal(G.nearbyBuilding(4.5)===archive,Math.abs(u)<2.5);
}
assert.equal(archive.entryDistance(...archPlan.at(0,-.14)),Infinity);
for(const [from,lang] of [[first,"ko"],[last,"en"],[[-116,-68],"ko"],[routeStart,"en"],[square,"ko"]]){
  check(from,"kyu",archive.walkEntry,lang);
  for(const dt of [1/60,1/30,1/20])follow(from,"kyu",dt);
  P.mtB=null;
  assert.equal(G.nearbyBuilding(4.5),archive);
  assert.equal(archive.entryDistance(P.x,P.z)<.001,true);
}

for(const dt of [1/60,1/20,1/30]){
  follow([-3.3,221.9],"lib",dt);
  follow(plaza,"kjgarden",dt);
  follow(museum,"stadium",dt);
  follow(routeStart,"moa",dt);
  follow(serviceEnd,"moa",dt);
  P.mtB=null;
  assert.equal(G.nearbyBuilding(4.5),art);
}
// Under the cantilever the west path and the east tunnel pass right
// through the upper footprint. A blank wall is not a visitor entrance.
const artPlan=window.BuildingGeometry.artMuseum(art.p);
function prompt(u,w,aim){
  const {W}=artPlan;
  [P.x,P.z]=W(u,w);
  const [x,z]=W(...aim);
  P.yaw=Math.atan2(x-P.x,z-P.z);P.mtB=null;P.mt=null;P.route=[];
  G.playerStep(1/30);
  return [G.facing===art,G.nearbyBuilding(4.5)===art];
}
for(let u=8;u<=46;u+=.5){
  assert.deepEqual(prompt(u,2.18,[u,6]),[false,false],"west wall "+u);
  assert.deepEqual(prompt(u,21.5,[u,18]),[false,false],"east tunnel "+u);
}
for(const u of [41.8,42.59,43.6,45.6]){
  for(const w of [15.88,16.88,17.88])assert.deepEqual(prompt(u,w,[41,16.88]),[true,true]);
}
assert.deepEqual(prompt(40.12,20.99,[40,19]),[false,false],"behind the door");
P.mtB=art;G.playerStep(1/30);assert.notEqual(G.facing,art,"stale goal behind the wall");
P.mtB=null;
// Include the real post-step slope correction. Its previous position is
// reset at a guided turn so an extra push cannot carry the player past it.
const move=read("movement.js");
window.floor=(x,z)=>(x+z)*.22;
const incline=new Function("G","window",`
  const S={slope:true,slide:true},st={phys:{}},MV=window.Move,free={};
  const B=()=>G.bounds,onSteps=()=>true;
  const vehicleMesh=()=>{},ringStep=()=>{},hudChip=()=>{};
  ${part(move,"const inB=","function slide(")}
  return {frame,reset:()=>{st.prev=null;}};
`)({...G,bounds:D.bounds,joy:{},speed:1,standingHeight:window.floor},window);
// Set the same 22% uphill plane for both halves of each simulation.
for(const dt of [.10,.05,1/60]){
  const from=[gate.c[0]-9,gate.c[1]],length=check(from,"gate");
  incline.reset();incline.frame(dt);
  let travelled=0,ticks=0;
  while(P.mt&&ticks++<600){
    const start=[P.x,P.z];
    const steps=Math.ceil(dt*14);
    for(let j=0;j<steps;j++)G.playerStep(dt/steps);
    incline.frame(dt);
    travelled+=dist(start,[P.x,P.z]);
  }
  assert.ok(dist([P.x,P.z],gate.c)<1e-7,"slope arrival at "+dt+" s, error "+dist([P.x,P.z],gate.c));
  assert.ok(Math.abs(travelled-length)<1e-7);
}
delete window.floor;
check(plaza,"kjgarden");
G.keys.w=true;G.playerStep(.02);G.keys.w=false;
assert.equal(P.mt,null);assert.equal(P.mtB,null);
assert.deepEqual(P.route,[],"a movement key must interrupt the guide");
// A free tap outside the guide and the map keeps the usual arrival radius.
[P.x,P.z]=gate.c;
G.walkTo(P.x+.75,P.z,null);G.playerStep(.05);
assert.deepEqual([P.x,P.z],gate.c);
assert.equal(P.mt,null);
// The big map used road nodes unconditionally, even inside building 143.
// Run the real map button and player, including the inaccessible side of 59.
{
  const ui=read("ui.js"),start=[-219,-438];
  const describe=new Function("I18N",part(game,"function buildingUse(","const KIND=")+
    game.match(/^const KIND=.*$/m)[0]+";return buildingUse;")({L:ko=>ko});
  for(const [dong,name] of [["70","전시 시설"],["151","전시 시설"],["62-1","도서관"],
      ["100","공연장"],["80","동물병원"],["80-1","동물병원"],["63","학생 공간, 식당"]]){
    const b=Object.freeze({dong,k:"lecture"});
    assert.equal(describe(b),name);
  }
  assert.equal(describe({wingOf:"80",k:"lab"}),"동물병원");
  assert.equal(describe({dong:"2",k:"lab"}),"연구동");
  assert.equal((ui.match(/esc\(g\.buildingUse\(b\)\)/g)||[]).length,2);
  // Each variable phrase needs its own translation boundary.
  const card=part(ui,"function selectB(","function goTo(");
  assert(card.includes('<span>${esc(g.buildingUse(b))}</span>'));
  assert(card.includes('<span>지상 ${b.fl}층</span>'));
  assert(read("i18n-en-2.js").includes('"지상 1층": "1 floor above ground"'));
  // At 6x the old 100m bar was 600 pixels wide, and sat behind the
  // selection in a narrow portrait view even at the initial map scale.
  const bar=new Function(part(ui,"function mapScaleBar(","function draw()")+";return mapScaleBar;")();
  for(const [w,h,pick] of [[318,380,298],[566,216,266],[478,158,215],[958,520,338]]){
    const box={left:1,top:50,right:1+w,bottom:50+h,width:w};
    const panel={right:pick+1,top:box.bottom-112},zoom={left:w-58,bottom:box.top+158};
    for(const scale of [.12,.55,1.1,2.5,6]){
      const m=bar(box,scale,panel,zoom);
      assert.ok(m&&m.x>=0&&m.y>=24&&m.x+m.width<w);
      assert.equal(m.width,m.metres*scale);
      assert.ok(m.y+box.top+4<=panel.top||m.x+box.left>=panel.right);
      assert.ok(m.y+box.top-24>=zoom.bottom||m.x+box.left+m.width<=zoom.left);
    }
  }
  const mapGo=new Function("g","window","closeMap",part(ui,"function goTo(b)","function openMap()")+";return goTo;")(G,window,()=>{});
  const preview=new Function("g","window",part(ui,"function mapWalkInfo(","function selectB(")+";return mapWalkInfo;")(G,window);
  G.clockRate=1;
  function mapped(b,from=start){
    Object.assign(P,{x:from[0],z:from[1],st:100,yaw:0,mt:null,mtB:null,route:[]});
    const stop=G.mapWalkPlan(b).point;
    assert(!G.buildingAt(...stop),b.dong+" blocked goal");
    const previous=JSON.stringify(P),plan=G.mapWalkPlan;
    let previews=0;
    G.mapWalkPlan=(...a)=>{ previews++;return plan(...a); };
    const {label:info,direct,line}=preview(b);
    G.mapWalkPlan=plan;
    assert.equal(previews,1);
    assert(Math.abs(direct-dist(from,stop))<1e-5,"direct and walking distances must end at the same door");
    assert.equal(JSON.stringify(P),previous,"preview moved the player");
    mapGo(b);
    const path=[from,P.mt,...P.route].filter(Boolean);
    assert.deepEqual(line,path,"the map should trace the same turns as a walk");
    assert.deepEqual(path.at(-1),stop);
    let walked=0,n=0;
    while(P.mt&&n++<14000){
      const pos=[P.x,P.z];G.playerStep(.05);walked+=dist(pos,[P.x,P.z]);
    }
    assert.equal(P.mt,null,b.dong+" stopped moving");
    assert(dist(stop,[P.x,P.z])<1e-5,b.dong+" stopped early");
    const length=path.slice(1).reduce((d,p,i)=>d+dist(p,path[i]),0);
    const minutes=Math.round(length/80*G.clockRate);
    const expected=Math.round(length)+"m"+(minutes>0?", 약 "+minutes+"분":"");
    assert(info.includes(">"+expected+"<"),b.dong+" preview did not match its walk");
    assert(direct<=length+.0001);
    assert(Math.abs(length-walked)<1e-5,b.dong+" cut a corner");
    assert.equal(G.facing?.dong,b.dong);
    return stop;
  }
  for(const dong of ["70","151","62-1","103","59","143","32-1","919","942"])mapped(BYDONG.get(dong));
  const science=BYDONG.get("500");
  assert.deepEqual(mapped(science),G.NODES[science.door].slice(0,2));
  const hospital=BYDONG.get("80"),central=B.find((b,i)=>D.b[i].wingOf==="80");
  assert.equal(central.wingOf,"80");
  // The gate spawn is alongside the middle of the footpath. The old first
  // waypoint took players 14.5 m back in the wrong direction.
  for(const id of ["71-2","80","80-1","86","85-1"]){
    const dest=BYDONG.get(id);
    [P.x,P.z]=start;
    const first=G.mapWalkPlan(dest).path[0];
    assert(first[1]<start[1]&&(dist(start,first)<4||dist(first,[-225.5,-476.7])<.01),id+" should join the footpath ahead");
  }
  const at=mapped(hospital);
  assert.deepEqual(G.mapWalkPoint(central),at);
  assert.equal(G.nearbyBuilding(4.5),hospital);
  const side=BYDONG.get("80-1"),next=mapped(side,at);
  // Both stops are on the open side of a modelled entrance.
  assert(dist(at,[179.731,-679.832])<.01);
  assert(dist(next,[150.976,-702.299])<.01);
  assert.equal(G.nearbyBuilding(4.5),side);
  const {drive,wing,foyer}=window.BuildingGeometry.hospitalAccess;
  function via(a,b){
    P.x=a[0];P.z=a[1];
    const path=G.walkPath(...b);
    assert.deepEqual(path.at(-1),b);
    assert(path.some(p=>dist(p,[159,-716.6])<.01),"missing turn at parking area");
    return path.reduce((d,p,i)=>d+dist(i?path[i-1]:a,p),0);
  }
  assert(Math.abs(via(at,next)-63.38)<.1);
  assert(Math.abs(via(next,at)-63.38)<.1);
  for(const [b,path] of [[hospital,foyer],[side,wing]]){
    const door=mapped(b,drive[0]);
    const arc=path.slice(1).reduce((d,p,i)=>d+dist(path[i],p),0);
    assert(Math.abs(via(drive[0],door)-arc)<.01);
    assert(Math.abs(via(door,drive[0])-arc)<.01);
    mapped(b,drive[2]);
  }
  mapped(hospital,next);
  mapped(annex,at);
  // The last span of the retaining wall, level with the lane, is the
  // driveway. Use it in both directions even while details are loading.
  new Function("window","location",read("retaining-walls.js"))(window,{search:""});
  const stone=window.RetainingWalls,lot=BYDONG.get("142"),lane=[223.8,581.7];
  const landing=G.mapWalkPoint(lot);
  assert.ok(stone.band(...lane,...landing));
  function checkLot(from,to){
    P.x=from[0];P.z=from[1];
    const path=[from,...G.walkPath(...to)];
    for(let i=1;i<path.length;i++){
      assert.ok(!stone.band(...path[i-1],...path[i]),"crossed the stone edge");
    }
    assert.deepEqual(path.at(-1),to);
    return path;
  }
  const inbound=checkLot(lane,landing);
  assert.equal(inbound.length,4);
  assert.deepEqual(checkLot(landing,lane),inbound.slice().reverse());
  stone.SITES[0].open=new Set([9]);stone.ready=true;
  assert.deepEqual(checkLot(lane,landing),inbound);
  for(const p of [[211.6,589.7],[216.1,598.2],[224.1,584.7],[228.1,580.2]]){
    checkLot(p,lane);checkLot(p,landing);
  }
  mapped(lot,lane);
  // A quest can be tracked while leaving the deck. The streamed wall is
  // a strip with no building bounding box. Use the actual collision wrapper.
  {
    const nav=read("quest-nav.js"),g={...G};
    const install=part(read("retaining-walls-build.js"),"const band=API.band;","// 걷는 높이");
    const hooks=new Function("G","window",`
      const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),byId=new Map(),auto={},setRun=()=>{};
      ${part(nav,"function aroundRect(","function computePath(")}
      ${part(nav,"function walk(x,z,b)","function setRun(on)")}
      return {route,walk};
    `)(g,window);
    const park=[223,589],south=[215.6,601.8],lower=[206,582],notch=[228.4,579.4];
    const pairs=[[park,lane],[lane,landing],[lower,south],[lane,south],[[218.8,587.4],notch]];
    for(const built of [false,true]){
      if(built)new Function("window","G","API",install)(window,g,stone);
      for(const [a,b] of pairs)for(const [from,to] of [[a,b],[b,a]]){
        for(const dt of [1/60,1/30,1/20]){
          Object.assign(P,{x:from[0],z:from[1],obj:{position:{x:from[0],y:10,z:from[1]}},st:100,yaw:0,mt:null,route:[]});
          const preview=hooks.route(...to);
          assert.deepEqual(preview.at(-1),to);
          for(let i=1;i<preview.length;i++)assert(!stone.band(...preview[i-1],...preview[i]));
          hooks.walk(...to,null);
          assert.deepEqual([from,P.mt,...P.route],preview);
          let ticks=0;
          while(P.mt&&ticks++<3000)G.playerStep(dt);
          assert.equal(P.mt,null);assert.ok(dist([P.x,P.z],to)<1e-5,"quest clipped the end of the rail");
        }
      }
    }
    assert.equal(JSON.stringify([G.NODES,G.ADJ]),snapshot);
  }
  // Walk into the solid span, then step away. A player who was already
  // inside the strip before the mesh arrived must be able to leave it.
  function approach(z,key){
    Object.assign(P,{x:219,z,st:100,mt:null,mtB:null,route:[]});
    G.keys[key]=true;
    for(let i=0;i<28;i++)G.playerStep(.05);
    G.keys[key]=false;
    return P.z;
  }
  const below=approach(583.1,"s"),above=approach(588.7,"w");
  assert(below>584&&below<585.6&&above>585.8&&above<587);
  assert(stone.band(219,585.4));
  assert(approach(585.4,"w")<584);
  assert(approach(585.4,"s")>587);
  const x=BYDONG.get("143"),road=G.NODES[x.door].slice(0,2);
  const west=mapped(x);
  assert(dist(west,[154.9,420.6])>1&&dist(west,[154.9,420.6])<2);
  assert.deepEqual(mapped(x,G.mapWalkPoint(BYDONG.get("20"))),west);
  const court=G.mapWalkPoint(x);
  assert.notDeepEqual(court,road);assert.notDeepEqual(west,court);
  assert.deepEqual(mapped(x,court),court);
  assert.deepEqual(mapped(x,G.mapWalkPoint(BYDONG.get("65"))),court);
  // Optional campus-wide sweep after retaining walls load. Check the preview,
  // actual turns, arrival and target without advancing a real save.
  if(process.argv.includes("--all")){
    let count=0;
    for(const [id,b] of BYDONG)if(id){
      mapped(b);
      count++;
    }
    assert(count>=195,"unexpectedly few numbered destinations on campus");
    console.log("Walked the map routes from the main gate:",count);
  }
  // Taxi intercepts the original road coordinates. Driving uses them too.
  let sent;
  const walk=G.walkTo;
  G.walkTo=(u,v,b)=>{sent=[u,v,b.dong];};
  mapGo(x);assert.deepEqual(sent,[...road,"143"]);G.walkTo=walk;
  window.Vehicles={riding:()=>true};window.QuestNav={trackPoint:(u,v)=>{sent=[u,v];}};
  mapGo(x);assert.deepEqual(sent,road);assert.equal(P.mt,null);
  const byCar=preview(x);
  assert.equal(byCar.label,"","do not show walking time to a driver");
  assert.equal(byCar.direct,dist([P.x,P.z],x.c));
  assert.equal(byCar.line,undefined);
  delete window.Vehicles;delete window.QuestNav;
}
assert.equal(JSON.stringify([G.NODES,G.ADJ]),snapshot,"shared paths must stay intact");
let marked;
window.Vehicles={riding:()=>true};window.QuestNav={trackPoint:(x,z)=>{marked=[x,z];}};
P.mt=null;P.route=[];
render("ko")("kjgarden").click();
assert.deepEqual(marked,door);assert.equal(P.mt,null);
console.log("PASS: walking metres, library, stadium, restaurants, short walks and riding");

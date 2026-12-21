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
  return {dong:b.d,p:b.p,c:b.c,
    bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
});
const BYDONG=new Map(B.map(b=>[b.dong,b]));
const wing=BYDONG.get("62-1"),P={route:[],x:0,z:0};
const API={};
new Function("API",part(read("central-library.js"),"API.entranceLink=","const MOBILE="))(API);
const route=part(read("movement.js"),"function planWalk(","Object.assign(MV,{planWalk");
const window={CentralLib:API,Move:{planWalk:new Function(route+";return planWalk;")()}};
const G=new Function("D","window","P","B","BYDONG",`
  const campus=D,hAt=siteHeight;
  ${part(read("tests/library-scale.cjs"),"function siteHeight(","function checkPortico(")}
  ${part(game,"function pip(","let TREES=")}
  ${game.match(/^const CAR=.*$/m)[0]}
  ${game.match(/^const entranceBuilding=.*$/m)[0]}
  ${part(game,"const NODES=[],NIDX=","/* ───────── 장소 고르기")}
  ${part(game,"// 탭 이동:","function enterBuilding(")}
  return {P,NODES,ADJ,walkEntry,buildingAt,nearestNode,BYDONG,astar,walkTo,toast(){},walkPath};
`)(D,window,P,B,BYDONG);
const snapshot=JSON.stringify([G.NODES,G.ADJ]);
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
// A road through 60 exists in the map but is solid at the player's height.
const meters=check([-3.3,221.9],"lib");
assert.ok(meters>130&&meters<200);
assert.ok(dist(P.route.at(-1),G.NODES[lib.door])<6);
assert.ok(dist(P.route.at(-1),lib.c)<POS.lib.r);
assert.equal(G.buildingAt(...P.route.at(-1)),null);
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
assert.equal(JSON.stringify([G.NODES,G.ADJ]),snapshot,"shared paths must stay intact");
let marked;
window.Vehicles={riding:()=>true};window.QuestNav={trackPoint:(x,z)=>{marked=[x,z];}};
P.mt=null;P.route=[];
render("ko")("kjgarden").click();
assert.deepEqual(marked,door);assert.equal(P.mt,null);
console.log("PASS: walking metres, library, stadium, restaurants, short walks and riding");

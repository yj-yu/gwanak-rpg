// node tests/yard-door-clearance.cjs
// Replay the first furniture rows before the detailed models replace them.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const kit=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const {fix}=require("../kit/yard-spots.json");
const clip=(a,b)=>kit.slice(kit.indexOf(a),kit.indexOf(b,kit.indexOf(a)+a.length));
const run=Function("G","R","T","A","window","fix","sign",`
  const {min,max,floor,abs,hypot,sin,cos,PI,atan2}=Math,ST={moved:0,dropped:0},QS=new URLSearchParams();
  const flip=cb=>cb(),done=()=>{},parts=[],put=(id,x,y,z,o)=>parts.push({id,x,y,z,o});
  ${clip("const hash=","function kitBusy")}
  ${clip("let FIX=","API.face=")}
  ${clip("const wallHash=","const SET=API.SET")}
  const SET={
    ${clip("  sort(x,z,a,o=","  wheel(x,z,a,o=")}
    ${clip("  bench(x,z,a,o=","  ring(x,z,a)")}
  };
  ${clip("function cups(seats)","  // details.js:")}
  }
  FIX=fix;
  for(const step of index())void step;
  if(sign)mark(...sign,.8);
  for(const step of swapAssets())void step;
  return parts;
`);
const B=require("../campus.json").b;
const clear=()=>false,G={B,D:{},buildingAt:clear,standingHeight:()=>50};
const R={isRoad:clear,isCrosswalk:clear,isParkingApron:clear};
const project=(p,q,a)=>Math.abs((p.x-q.x)*Math.cos(a)-(p.z-q.z)*Math.sin(a));
const a=1.6380026525772617,b=-1.5256657017401447;
const sign=[100.00709534,1361.07592773];
for(const high of [false,true]){
  const bench=[80.69372609,-164.75251911,a],bin=[80.73324747,-166.56387185,a];
  const eng=high?[101.99150225,1363.15567643,b]:[100.01160327,1362.57577744,b];
  const before=eng.slice();
  const cup=[bench[0],bench[1],0,.462],im=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
  const A={initialFurniture:{pairs:Array(8),retire(){}},spots:{bench:[bench],bin:[eng,bin],vend:[],rack:[],cup:{list:[cup],im}}};
  const rows=run(G,R,T,A,{},fix,sign);
  const seat=rows.find(p=>p.id.startsWith("bench-"));
  assert(seat);
  assert.deepEqual([seat.x,seat.z],bench.slice(0,2));
  assert.deepEqual(cup,[seat.x,seat.z,0,.44]);
  assert(Math.abs(im.instanceMatrix.array[12]-seat.x)<.00001&&Math.abs(im.instanceMatrix.array[14]-seat.z)<.00001);
  const by=(x,z)=>rows.filter(p=>p.id.startsWith("sort-")&&Math.hypot(x-p.x,z-p.z)<1);
  const bins=by(...bin);
  assert.equal(bins.length,4);
  for(const q of bins)assert(project(q,seat,a)>.9+.254+.1,"83 bench reaches a bin");
  if(high)assert.deepEqual(eng,before,"independent upper-quality placement moved");
  else{
    const near=by(...eng);
    assert.equal(near.length,4);
    for(const q of near)assert(project(q,{x:sign[0],z:sign[1]},b)>.78+.254+.08,"301 entrance sign reaches a bin");
    assert(Math.abs(near.reduce((s,q)=>s+q.x,0)/4-eng[0])<1e-6);
    assert(Math.abs(near.reduce((s,q)=>s+q.z,0)/4-eng[1])<1e-6);
  }
}
console.log("PASS 83 bench, pickup and 301 sign at both first-stage placements");

// node tests/education-liftgate.cjs
// Follow the mapped site through the yard replacement, including its live hinge.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),D=require("../campus.json");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const osm=read("real-details.js"),kit=read("kit-yard.js");
const gates=Array.from(osm.matchAll(/\["liftgate",[^\]]+\]/g),m=>JSON.parse(m[0]));
const source=gates.find(p=>p[3]==="n1789861867");
assert(source&&gates.length>1);
const begin=osm.indexOf("  const o=Object.assign({max:d.max"),end=osm.indexOf("  const ry=d.face",begin);
assert(begin>0&&end>begin);
const choose=Function("item","R","free","near",`
  for(const [ty,ox,oz,id] of [item]){
    const d={max:8,r:.35},skip=()=>{};
    ${osm.slice(begin,end)}
    return p;
  }`);
const old=[321.5656561533051,289.7627974820686],normal={roadAt(){}};
const probes=[],clear=(x,z)=>{probes.push([x,z]);return true;};
const p=choose(source,normal,clear,()=>old);
assert.notDeepEqual(p,old,"the arm must leave the elevated 12 plaza");
assert.equal(probes.length,2);
// The normal game builds ZoneAssets before the detailed OSM sites. The
// azalea bed can reject a verge that looks clear on the road map alone.
const first=osm.indexOf("function siteIndex()"),last=osm.indexOf("const KEEP=",first);
assert(first>0&&last>first);
const spots=Function("ZoneAssets",`
  const A=null,window={ZoneAssets};
  ${osm.slice(first,last)}
  return SPOTS;`)({spots:{azalea:[[314.7,294.1]]}});
const clearOfBed=(a,b,r)=>!spots.near(a,b,r);
assert(!clearOfBed(316.41,292.85,.35),"old candidate is inside the planting buffer");
assert.deepEqual(choose(source,normal,clearOfBed,()=>old),p,"reserve both bases with azaleas present");
for(const occupied of probes){
  const free=(x,z)=>Math.hypot(x-occupied[0],z-occupied[1])>.25;
  assert.equal(choose(source,normal,free,()=>old),old);
}
assert.equal(choose(source,null,clear,()=>old),old);
for(const other of gates)if(other!==source)assert.equal(choose(other,normal,assert.fail,()=>old),old);

const emitted=[],hinges=[];
const start=kit.indexOf("function gate(x,z,"),stop=kit.indexOf("function arms()",start);
const loc=kit.match(/^const loc=.*$/m),lift=kit.match(/^  liftgate:(.*)$/m);
assert(start>0&&stop>start&&loc&&lift);
const place=Function("GATES","put",`
  const H=()=>0,arms=()=>{},SET={gate},{atan2,sin,cos}=Math;
  ${loc[0]}
  ${kit.slice(start,stop)}
  return ${lift[1]}[1];`)(hinges,(id,x,y,z)=>emitted.push([id,x,z]));
// The lane heading returned by Roads.roadAt at the OSM node in both quality tiers.
place(...p,2.140173247681182);
assert.deepEqual(emitted.map(q=>q[0]),["gate-box","pay-kiosk"]);
assert.equal(hinges.length,1);
const road=D.r.find(r=>r.t==="service"&&r.p[0][0]===source[1]&&r.p[0][1]===source[2]);
const [[x,z],[tx,tz]]=road.p,dx=tx-x,dz=tz-z,len=Math.hypot(dx,dz);
const side=(a,b)=>((a-x)*dz-(b-z)*dx)/len;
for(let i=0;i<2;i++){
  const [,a,b]=emitted[i];
  assert(Math.hypot(a-probes[i][0],b-probes[i][1])<.01,"check the actual footprint");
  assert(side(a,b)<-3.4,"keep both bases on the verge");
}
const g=hinges[0],tip=[g.x+g.L*Math.cos(g.a),g.z-g.L*Math.sin(g.a)];
assert(Math.abs(side(...tip))<.1,"the closed arm must reach the lane centre");
console.log("PASS 12 service gate, kiosk, original alternatives and approach");

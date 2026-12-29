// node tests/street-admin-steps.cjs
// The landing at 57 is authored geometry, outside the OSM stair index.
// Exercise the street placement both before and after the zone loads.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=name=>fs.readFileSync(require.resolve("../"+name),"utf8");
const street=source("streetscape.js"),zone=source("zone-south.js"),data=require("../campus.json");
const block=(s,a,b,at=0)=>{
  const i=s.indexOf(a,at),j=s.indexOf(b,i+a.length);
  assert(i>=0&&j>i,a);return s.slice(i,j);
};
const b=data.b.find(o=>o.d==="57");
const door=data.r.flatMap(r=>r.p).find(([x,z])=>x===183.9&&z===-415.9);
assert(b&&door);
const start=zone.indexOf("function administrationEntrance(");
const surface=Function("b","gh",`
 const API={};
 ${block(zone,"const a=b.p[0],c=b.p.at(-1)","const shelf=",start)}
 ${block(zone,"API.administrationSteps=","\n}",start)}
 return API.administrationSteps;
`)(b,()=>45);
assert.notEqual(surface(...door),null);
const position=Function("G","ok","surf",`
 const mark=()=>{},cnt=()=>{},isSU=()=>false,LIB=new Set(),DORM=new Set(),bigLect=new Set();
 const L_bins=[],add=(l,x,y,z,yaw)=>l.push({x,y,z,yaw});
 ${block(street,"const pip=","\n")}
 ${block(street,"const ryOf=","\n")}
 return (function*(){
   ${block(street,"const doors=[];","const notRoad=")}
   ${block(street,"const at=(d,f,s)=>","// 금연 표지")}
   }
   return L_bins;
 })();
`);
function sample(id,clear,floor){
  const gen=position({NAMED:[{...b,dong:id,door:0}],NODES:[door]},clear,floor);
  let t;do{t=gen.next();}while(!t.done);return t.value;
}
const open=()=>true,west=x=>x<183,east=x=>x>185,ground=()=>44.56;
for(const clear of [open,west,east]){
  const plain=sample("other",clear,ground);
  assert.equal(plain.length,1);
  const [box]=plain;
  assert(Math.abs(box.x-(clear===east?187.323:180.539))<.002);
  const early=sample("57",clear,ground),late=sample("57",clear,(x,z)=>surface(x,z)??ground());
  // The only space east of the landing is inside the other wing.
  if(clear===east){assert.deepEqual(early,[]);assert.deepEqual(late,[]);continue;}
  assert.equal(early.length,1);
  const {x,z,yaw}=early[0],c=Math.cos(yaw),s=Math.sin(yaw);
  for(const u of [-.75,0,.75])for(const v of [-.32,0,.32]){
    const X=x+c*u+s*v,Z=z-s*u+c*v;
    assert.equal(surface(X,Z),null,`bin touches the landing at ${X}, ${Z}`);
  }
  assert.deepEqual(early,late);
}
const next=sample("57",x=>x<179,ground);
assert.equal(next.length,1);
assert(next[0].x>177.5);
assert.deepEqual(sample("57",()=>false,ground),[]);
console.log("PASS recycling clear of both ends of the 57 landing before and after zone load");

// Sloped entrances. Project a recorded door point back onto the real outline.
// The preferred pad must go through the usual blocker checks. If occupied,
// use the second surveyed space or the normal search on ordinary sites.
for(const [dong,dx,dz,X,Z,other] of [["20",138.0234,408.8619,137.274,413.076],
  ["14",349.9327,130.7723,344.0256,129.363,[341.9611,128.1391]],
  ["64",-156.0607,-193.4236,-168.5968,-187.0953,[-170.5484,-189.1031]],
  ["203",-247.8627,419.8016,-236.8386,421.3476],
  ["72",50.5894,17.2561,47.4291,18.8601],
  ["125-1",772.6231,-648.367,767.2737,-652.4393]]){
  const building=data.b.find(o=>o.d===dong);
  assert(building);
  const run=ok=>{
    const it=position({NAMED:[{...building,dong,door:0}],NODES:[[dx,dz]]},ok,ground);
    let res;do{res=it.next();}while(!res.done);
    return res.value;
  };
  const wanted=(x,z)=>Math.hypot(x-X,z-Z)<.002;
  const row=run(open);
  assert.equal(row.length,1);
  assert(wanted(row[0].x,row[0].z),dong+" recycling row must sit on the flat pad");
  const backup=run((x,z,r,o)=>r===.75&&o.door===false&&!wanted(x,z));
  assert.equal(backup.length,1);
  assert(!wanted(backup[0].x,backup[0].z));
  if(other){
    const spare=(x,z)=>Math.hypot(x-other[0],z-other[1])<.002;
    assert(spare(backup[0].x,backup[0].z));
    // Neither an inaccessible spot under a terrace nor a steep fall
    // should be used when both surveyed options are occupied.
    assert.deepEqual(run((x,z)=>!wanted(x,z)&&!spare(x,z)),[]);
  }
  assert.deepEqual(run(()=>false),[]);
}
console.log("PASS sloping door placement and occupied alternatives");

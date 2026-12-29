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

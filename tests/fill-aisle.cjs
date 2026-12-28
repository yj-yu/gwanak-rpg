// node tests/fill-aisle.cjs
// Replay the actual zone park pass, including the deterministic 40 cm
// model search. The main lot ends at s=0, next to a second paved court.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
require("../fleet-specs.js");
const src=require("../dressing/src/z07.json"),zone=require("../dressing/z07.json");
const {o,u}=require("../fill.js").lot;
const ground=src.ground.find(q=>q.t==="asphalt"&&q.p.some(([x,z])=>x===-131.6&&z===231.8)).p;
const van=zone.cars.find(r=>r[3]===3&&r[0]<-1100&&r[1]>2100);
assert(van);
const rows=zone.carRows.filter(r=>r[0]<-1100&&r[1]>=2200&&r[1]<2340);
assert.equal(rows.length,2);
const source=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=source.indexOf("const parkQ="),j=source.indexOf("/* ───────── 9)",i);
assert(i>0&&j>i);
const park=Function("J","rnd","alt","FleetSpawn",`
  const PH=new Map(),key=()=>0,bldDist=()=>Infinity,treeNear=()=>false;
  const CK=["sedan","suv","hatch","van"],Q={cars:170,load:300,carFill:1};
  const root={},LOW=true,strSeed=()=>alt,cnt=()=>{},sy=()=>44;
  const R={roadAt:()=>null,isSidewalk:()=>false,isRoad:()=>false,isCrosswalk:()=>false};
  const G={buildingAt:()=>false},result=[];
  const CampusCars={*parked(){},place(_,r){result.push(...r);}};
  const window={CampusCars,FleetSpawn};
  ${source.slice(i,j)}
  for(const group of cars(J,rnd))park(group);
  return result;
`);
function inside(x,z){
  let c=false;
  for(let i=0,j=ground.length-1;i<ground.length;j=i++){
    const [a,b]=ground[j],[h,k]=ground[i];
    if((b>z)!==(k>z)&&x<a+(h-a)*(z-b)/(k-b))c=!c;
  }
  return c;
}
let samples=0;
for(const alt of [0,1])for(const dx of [0,.9999])for(const dz of [0,.9999]){
  for(const sign of [0,1])for(const trim of [0,.9999])for(const kind of [0,.27,.99]){
    const seq=[0,dx,dz,sign,trim,kind];let n=0;
    const poses=park({cars:[van],carRows:rows},()=>seq[n++%6],alt,FleetSpawn);
    const spans=[];
    for(const {x,z,ry} of poses){
      const {length,width}=FleetSpecs[FleetSpawn.parkedModel(x,z)];
      const d=Math.sin(ry),e=Math.cos(ry),a=(x-o[0])*u[0]+(z-o[1])*u[1];
      const r=(Math.abs(d*u[0]+e*u[1])*length+Math.abs(e*u[0]-d*u[1])*width)/2;
      for(const side of [-width/2,width/2])for(const f of [-length/2,length/2]){
        assert(inside(x+d*f+e*side,z+e*f-d*side),"corner off pavement at "+[x,z]);
      }
      assert(a+r<0,"car extends into drive aisle at "+[x,z]);
      spans.push([a-r,a+r]);samples++;
    }
    assert.equal(poses.length,3);
    spans.sort((a,b)=>a[0]-b[0]);
    assert(spans[0][1]<spans[1][0],"adjacent spaces overlap");
  }
}
console.log("OK 102 access aisle and adjacent paved spaces, "+samples+" car envelopes");

// node tests/cafeteria-flight.cjs
// Both rail builders and the stair mesh use exteriorStairRuns. Each end
// of the mapped flight at 76 is a junction on the centre of a service road.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),D=require("../campus.json");
const s=fs.readFileSync(require.resolve("../landmarks.js"),"utf8");
const start=s.indexOf("API.exteriorStairRuns="),end=s.indexOf("\n};",start);
assert(start>0&&end>start);
const run=Function("window","API",s.slice(start,end+3)+";return API.exteriorStairRuns;")({},{});
const lines=D.r.filter(r=>r.t==="steps"),steps=lines.find(r=>r.p[0][0]===396&&r.p[0][1]===168.7);
const [a,b]=steps.p;
const before=JSON.stringify(D.r);
const lanes=[a,b].map(end=>D.r.find(r=>r.t==="service"&&r.p.some(([x,z])=>x===end[0]&&z===end[1])));
const outside=()=>false;
const [flight]=run(steps.p,outside);
const [[x,z],[u,v]]=flight,dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
function dist(x,z,[a,b],[c,d]){
  const i=c-a,j=d-b,t=Math.max(0,Math.min(1,((x-a)*i+(z-b)*j)/(i*i+j*j)));
  return Math.hypot(x-a-i*t,z-b-j*t);
}
let clearance=Infinity;
for(const [cx,cz] of flight)for(const w of [-5.65,0,5.65])for(const {p} of lanes){
  for(let k=1;k<p.length;k++)clearance=Math.min(clearance,dist(cx-w*dz/L,cz+w*dx/L,p[k-1],p[k]));
}
assert(clearance>3.3,"stair or rail crosses the 5.5 m lane: "+clearance);
assert(L>8&&L<10);
assert(Math.abs(x+u-a[0]-b[0])+Math.abs(z+v-a[1]-b[1])<1e-6);
assert.deepEqual(run([b,a],outside),[[flight[1],flight[0]]]);
for(const r of lines)if(r!==steps)assert.deepEqual(run(r.p,outside),r.p.slice(1).map((p,i)=>[r.p[i],p]));
assert.equal(JSON.stringify(D.r),before);
console.log("PASS stair at 76, clear of two service roads",clearance,"m",lines.length,"paths");

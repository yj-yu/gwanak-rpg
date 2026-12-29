// node tests/road-driving-lists.cjs
// First route in a car: avoid a second list for every visited intersection.
// Exercise actual collision checks, one-way exits, and temporary destinations.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const segment=(a,b)=>{
  const start=src.indexOf(a),end=src.indexOf(b,start);
  assert(start>=0&&end>start);return src.slice(start,end);
};
const make=Function("CH","G",`
  const X0=-24,X1=24,Z0=-24,Z1=24;
  ${segment("const key=(x,z)=>","\n")}
  ${segment("function laneCentre(","const bayWidth=")}
  ${segment("function buildDrivingGraph(){","let drivingGraph;")}
  return buildDrivingGraph();
`);
let checks=0;
const G={B:[{bb:[4,-2,6,2]}],buildingAt(x,z){
  checks++;return x>=4&&x<=6&&Math.abs(z)<=2;
}};
const chain=(id,x,z,ow)=>{
  const a={ow,one:!!ow,h:3,lanes:2,parkingWidth:0};
  const p=t=>({s:10*t,x:x*t,z:z*t,nx:-z/10,nz:x/10,a,v:t!==.5});
  return {id,S:[p(0),p(.5),p(1)]};
};
const CH=[chain(0,10,0,0),chain(1,0,10,1),chain(2,-10,0,-1),chain(3,0,-10,0)];
const g=make(CH,G),exits=g.adj.slice(),ids=a=>a.map(e=>e[0]);
assert.equal(checks,0,"lanes remain lazy");
assert.deepEqual(ids(exits[0]),[1,2,4]);
assert.equal(g.segments[0][0],g.segments[0][1],"same segment across samples");
const ok=exits[0][1],last=exits[0][2],row=g.outgoing(0);
assert(checks>0);
assert.deepEqual(ids(row),[2,4]);
assert.equal(row[0],ok);assert.equal(row[1],last);
const count=checks;
assert.equal(g.outgoing(0),row);
assert.equal(count,checks);
assert.deepEqual(ids(g.outgoing(1)),[]);
assert.deepEqual(ids(g.outgoing(2)),[]);
assert.deepEqual(ids(g.outgoing(3)),[0]);
assert.deepEqual(ids(g.outgoing(4)),[0]);
assert.deepEqual(Array.from(g.reachable(0,-1)),[1,0,1,0,1]);
assert.deepEqual(Array.from(g.reachable(-1,3)),[1,0,1,1,1]);
const source=g.nodes.length-2,target=source+1;
for(let i=0;i<3;i++){
  const edge=[target,1,true,undefined,g.segments[1][0]];
  g.outgoing(0).push(edge);g.outgoing(source).push(edge);
  assert.equal(g.outgoing(0).pop(),edge);
  g.adj[source].length=0;
  assert.deepEqual(ids(g.outgoing(0)),[2,4]);
}
assert(exits.every((a,i)=>a===g.adj[i]),"first visit must reuse each private exit list");
console.log("PASS driving graph, walls, both one-way directions, ordered exits and trip cleanup");

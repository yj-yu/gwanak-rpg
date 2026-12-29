// node tests/road-walk-lists.cjs
// Replay the actual sidewalk graph builder, including finalisation before NPC routing.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const s=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=s.indexOf("  let pen=0;for(let u=0;u<ADJ.length;"),b=s.indexOf("  let nn=0;",a);
const c=s.indexOf("nf++;",b),d=s.indexOf("  gStat=",c);
assert(a>=0&&a<b&&b<c&&c<d);
const run=Function("G","N","ADJ","hAt","place",s.slice(s.indexOf("\n",a),b)+
  "\nplace(addNode,link);\n"+s.slice(s.indexOf("\n",c),d));
const N=[[0,0,0],[1,0,0]],road=[1,1,true,4],rows=[[road],[]],ADJ=rows.slice();
const expected=[[[1,1,true,4]],[]],startLengths=[];
Object.defineProperty(ADJ,"push",{value(row){
  startLengths.push(row.length);
  return Array.prototype.push.call(this,row);
}});
let ready=0;
function check(){
  assert.equal(N.length,ADJ.length);
  assert.equal(ADJ[0],rows[0]);assert.equal(ADJ[1],rows[1]);assert.equal(ADJ[0][0],road);
  assert.deepEqual(ADJ.slice(),expected,"every arc, including parallel edges, is ready before routing");
}
run({resetNpcRouting(){check();ready++;}},N,ADJ,(x,z)=>z,(node,link)=>{
  for(let i=0;i<16;i++){
    assert.equal(node(i,i%3),expected.length);
    expected.push([]);
  }
  const pair=(a,b,scale=1)=>{
    const [x,z,y]=N[a],[u,v,w]=N[b],m=Math.max(.3,Math.hypot(x-u,z-v));
    expected[a].push([b,m*(1+Math.max(0,w-y)/m*5)*scale,false]);
    expected[b].push([a,m*(1+Math.max(0,y-w)/m*5)*scale,false]);
    link(a,b,scale);
  };
  pair(0,2,4);pair(2,1);pair(2,1);pair(2,3);pair(2,4);
  for(let i=5;i<16;i++)pair(4,i);
  pair(5,6);pair(6,7);
});
assert.equal(ready,1);check();
assert.equal(ADJ[17].length,0);assert.equal(ADJ[2].length,5);
assert.equal(ADJ[4].length,12);
assert(startLengths.length===16&&startLengths.every(n=>n>=2&&n<=6),
  "do not grow a separate empty list on the first edge of every new sidewalk node");
console.log("PASS sidewalk lists, original aliases, slope costs, duplicate and branching paths");

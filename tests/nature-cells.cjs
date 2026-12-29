// node tests/nature-cells.cjs
// Compare the plant exclusion grid with the same polygon test without a grid.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const open=Function(`const layers=[],API={},window={},G={D:{bounds:[-1e5,-1e5,1e5,1e5]}},R={blocked:()=>false};
${src.slice(src.indexOf("const HC="),src.indexOf("const FOOT="))}
${src.slice(src.indexOf("let FORD="),src.indexOf("function ford("))}
${src.slice(src.indexOf("const inMap="),src.indexOf("function wall("))}
return {into,near,AH,HC,box,pip,zone,area,API};`);
const {AH,HC,box,pip,zone,area,API}=open();
// A path often covers several neighbouring cells. Share only singleton lists.
// Adding a second path or appending to a busy cell must leave neighbours alone.
const {into,near}=open();
const path=new Map(),common=[[-3,-3],[10,3],.9];
into(path,-HC,-HC,HC-1,HC-1,common);
assert.equal(path.size,4);
assert.equal(new Set(path.values()).size,1,"one segment allocated separate lists in adjacent cells");
const extra=[];
for(let i=0;i<28;i++){
  const v=[[0,i],[1,i],1.2];
  into(path,0,0,2,2,v);
  extra.push(v);
  assert.deepEqual(near(path,1,1),[common,...extra]);
  assert.deepEqual(near(path,-1,-1),[common]);
}
assert.equal(near(path,-HC-1,0),undefined);
into(path,-1,-1,2,2,extra[5]);
into(path,-HC,-HC,-1,-1,extra[8]);
assert.deepEqual(near(path,-1,0),[common,extra[5]]);
assert.deepEqual(near(path,-1,-1),[common,extra[5],extra[8]]);
assert.deepEqual(near(path,1,1),[common,...extra,extra[5]]);
const water=require("../campus.json").a.filter(a=>a.t==="water").map(a=>a.p)
  .sort((a,b)=>b.length-a.length)[0];
const rectangles=p=>{const [a,b,c,d]=box(p);return (Math.floor(c/HC)-Math.floor(a/HC)+1)*(Math.floor(d/HC)-Math.floor(b/HC)+1);};
const cells=rectangles(water);
assert.deepEqual(area(water,0),box(water));
const used=AH.size;
assert(used*2<cells,`water covers ${used} candidate cells in ${cells} bounding cells`);
const areas=[[water,0]];
let count=0;
function probe(x,z){
  let expected=0;
  for(const [p,t] of areas)if(pip(x,z,p)){
    if(!t){expected=-1;break;}
    expected=Math.max(t,expected);
  }
  assert.equal(zone(x,z,0),expected===-1?0:expected||3,`plant exclusion at ${x} / ${z}`);
  count++;
}
function walk(p){
  const [a,b,c,d]=box(p);
  for(let i=Math.floor(a/HC)-1;i<=Math.ceil(c/HC);i++){
    for(let j=Math.floor(b/HC)-1;j<=Math.ceil(d/HC);j++){
      probe(i*HC,j*HC);probe(i*HC+HC/2,j*HC+HC/2);
    }
  }
  for(const [x,z] of p)for(const eps of [-1e-6,0,1e-6]){
    probe(x+eps,z);probe(x,z+eps);
  }
}
walk(water);
// Concave, repeated and axis-aligned edges, closing edge, negative/boundary coordinates.
const lawn=[[-800,256],[-800,-384],[-64,-384],[-64,-384],[-64,-160],[-432,-160],[-400,32],[-64,32],[-64,256]];
const leaf=[[-704,-80],[416,-64],[-704,176]],block=[[-720,-96],[-680,-96],[-680,-48],[-720,-48]];
area(lawn,2);API.litter(leaf);API.block(block);
areas.push([lawn,2],[leaf,4],[block,0]);
walk(lawn);walk(leaf);walk(block);
assert.equal(zone(-700,-60,0),0);
assert.equal(area([],0),undefined);
console.log("PASS nature cells",used,"/",cells,"water candidates",count,"probes");

// Rechecking unchanged trees must not cause a GPU readback or unzip
// matrices which have already been released on a memory-limited phone.
{
  const start=src.indexOf("const TRUNK="),end=src.indexOf("const treed=",start);
  const cell=src.match(/,wk=(.*?);/)[1];
  assert(start>=0&&end>start);
  const w={},dirty=[];
  const {trunks,TRUNK,wk}=Function("window","stale","const wk="+cell+";\n"+src.slice(start,end)+"\nreturn {trunks,TRUNK,wk};")(w,(...a)=>dirty.push(a));
  const matrix=new Float32Array(16*975);
  let reads=0,views=0;
  const M={version:1,get array(){reads++;return matrix;}};
  const stage={instanceMatrix:M,matrixWorld:{elements:{12:5,14:-3}},count:975};
  matrix[0]=1;matrix[12]=.25;matrix[14]=.6;
  const visit=o=>{for(const _ of trunks(o)){}};
  for(let i=0;i<20;i++)visit(stage);
  assert.deepEqual([...TRUNK],[wk(5.25,-2.4)]);
  assert.equal(reads,1,"unchanged tree matrices were read again");
  const packed=matrix.slice();packed[12]=20;
  w.MemDiet={batchView(a){assert.equal(a,M);views++;return packed;}};
  M.version++;
  visit(stage);visit(stage);
  assert(TRUNK.has(wk(25,-2.4)));assert.equal(views,1);assert.equal(reads,1);
  assert.deepEqual(dirty,[]);
  const next={...stage,matrixWorld:{elements:{12:40,14:7}}};
  visit(next);visit(next);
  assert(TRUNK.has(wk(60,7.6)));assert.equal(dirty.length,1);
  assert.equal(views,2);
}

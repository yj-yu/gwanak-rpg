// node tests/facade-ground-reads.cjs
// Adjacent fixtures on one wall often share a column. Heights can change
// while building yields, and cannot be shared between wall coordinate frames.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),zlib=require("node:zlib");
const src=fs.readFileSync(require.resolve("../kit-facade.js"),"utf8");
const mount=Function("Roads","Kit","FAM","API",src.slice(src.indexOf("const ground="),src.indexOf("async function start("))+"return place;");
const [head,...lines]=zlib.gunzipSync(fs.readFileSync(require.resolve("../kit/facade-place.gz"))).toString().split("\n");
const defs=JSON.parse(head);
function setup(){
  const rows=[],probes=[],road={y:10,surfaceH(x,z){probes.push([x,z]);return this.y;}};
  const kit={batch:()=>({put(k,x,y,z){rows.push([k,x,y,z]);},done(){}})};
  const place=mount(road,kit,"facade",{stats:{placed:0,buildings:0}});
  return {place,rows,probes,road};
}
const mk=(x,u,d)=>[x,5,0,1000,{p:u.map(()=>defs.parts.indexOf("vent-cap")),u,d,v:u.map(()=>60)}];
const walls=[
  mk(2,[...Array(13).fill(0),40,40,40],[...Array(14).fill(0),140,140]),
  mk(3,[40,40],[140,140])
];
{
  const {place,rows,probes,road}=setup();
  const it=place({}, {shift:.5},defs,walls);
  assert.equal(it.next().done,false);
  assert.equal(rows.length,12);
  assert(rows.every(t=>t[2]===11.1));
  assert.equal(probes.length,1,"repeat ground lookup on one vertical line");
  road.y=10.6;
  assert(it.next().done);
  assert(rows.slice(12).every(t=>t[2]===10.6));
  assert.deepEqual(probes,[[2,5],[2,5],[2.4,5],[2.4,5.14],[3.4,5.14]]);
}
{
  const {place,probes}=setup();
  for(const _ of place({}, {shift:0},defs,walls)){}
  assert.equal(probes.length,0);
}
const {place,rows,probes}=setup();
const i=defs.b.findIndex(b=>b[1]==="925");
for(const _ of place({}, {shift:.3258,line:lines[i]},defs)){}
assert(rows.length>250);
assert(probes.length<rows.length,"repeated columns in 925");
console.log("PASS wall height reads",probes.length,"for",rows.length,"placements");

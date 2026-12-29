// node tests/mountain-trail-index.cjs
// Paths wholly on the campus use the campus mesh. The adjacent mountain
// tiles still need every candidate for their tree and bench clearances.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mountain-trail-art.js"),"utf8");
const start=src.lastIndexOf("  start();");assert(start>0);
const w={THREE:require("../three.min.js")};
let heights=0;
const probe=`
  state={nodes:[],ground:height,stats:{spans:0},cells:new Map(),segments:new Map(),
    inCampus:(x,z)=>x>=-248&&z>=-248&&x<=260&&z<=260};
  Object.assign(api,{state,indexWay});
`;
Function("window","height",src.slice(0,start)+probe+src.slice(start+10))(w,(x,z)=>{heights++;return x*.1+z*.35;});
const {state,indexWay}=w.MountainTrailArt;
function index(id,points,width=2){
  for(const step of indexWay({type:"path",id,width},points))void step;
}
index(1,[[-40,20],[10,21],[20,32]]);
assert.equal(state.segments.size,0,"paths deep in campus retained for the mountain");
assert.equal(heights,0);
index(2,[[0,0],[48,36],[150,36],[253,36],[304,36]],12);
assert(!state.segments.has("0,0"));
const run=state.cells.get("4,0").runs[0];
assert.equal(run.d,265);
const startStation=Math.hypot(60,17.4)+Math.hypot(102,10.2)+Math.hypot(103,10.3);
assert(Math.abs(run.textureStation-startStation)<1e-8,"surface UV restarted at campus edge");
// The road itself ends inside, but its full margin reaches a boundary tile.
index(3,[[247,18],[249,42]],12);
const candidates=state.segments.get("4,0");
assert.deepEqual(candidates.map(s=>s.a[0]),[150,253,247]);
assert.equal(state.cells.size,1);
assert.equal(state.cells.get("4,0").runs.length,1);
index(4,[[-249,-17],[-246,-10]]);
assert(state.segments.get("-4,-1").some(s=>s.way.id===4));
console.log("PASS mountain interior, edge margins, ordering and surface station");

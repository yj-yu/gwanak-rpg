// node tests/mountain-trail-runs.cjs
// Exercise real tile construction on both sides of a campus cutout and a tile boundary.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../mountain-trail-art.js"),"utf8");
const ground=(x,z)=>x/8+z/2;
const window={THREE:T,MountainTerrain:{drapePolygon:(poly,write)=>write(poly,ground),landCover:()=>10}};
const nodes=[[0,4],[36,4],[72,4],[-70,-5],[-52,-5],[-43,-5],[14,14],[14,42]];
const ways=[
  {id:11,type:"footway",p:[0,1,2],handrail:"both",surveySurface:"wood",surveySurfaceNode:0},
  {id:12,type:"steps",p:[3,4,5],step_count:45},
  {id:13,type:"path",p:[6,7],bridge:"boardwalk"}
];
const probe=`
  state={nodes,ground,mat:{},cells:new Map(),segments:new Map(),stats:{spans:0},
    inCampus:(x,z)=>x>=9&&x<=18&&z>=0&&z<=8};
  for(const way of ways)for(const _ of indexWay(way,way.p.map(i=>nodes[i]))){}
  Object.assign(api,{state,buildCell,expand:cell=>cell.spans||[...cellSpans(cell.runs)]});
`;
const start=src.lastIndexOf("  start();");assert(start>0);
Function("window","MountainTerrain","nodes","ways","ground",src.slice(0,start)+probe+src.slice(start+10))(
  window,window.MountainTerrain,nodes,ways,ground);
const {state,buildCell,expand}=window.MountainTrailArt;
const EPS=1e-10,close=(a,b)=>assert(Math.abs(a-b)<EPS,[a,b].join(" / "));
let total=0,records=0,joined=0,rails=0,gaps=0,stairs=0,deck=0;
for(const cell of state.cells.values()){
  const spans=expand(cell);
  total+=spans.length;records+=(cell.spans||cell.runs).length;
  let last=null;
  for(const s of spans){
    const x=(s.from.x+s.to.x)/2,z=(s.from.z+s.to.z)/2;
    assert(!state.inCampus(x,z));
    assert.equal(cell.ix,Math.floor(x/64));assert.equal(cell.iz,Math.floor(z/64));
    if(s.way.id===11){
      close(s.to.d-s.from.d,1.8);close(s.from.x,s.from.d);
      close(s.from.textureStation,Math.hypot(s.from.d,s.from.d/8));
      close(s.to.z,4);close(s.from.nz,1);assert.equal(s.surveyed,x<36);
    }else if(s.way.id===12){
      stairs++;assert(s.steps);close(s.to.d-s.from.d,.6);
    }else{
      deck++;assert.deepEqual(s.deck,[ground(14,14),ground(14,42)]);
    }
    if(last){
      const continuous=Math.abs(last.d-s.from.d)<EPS&&s.from.d!==36&&s.from.d!==18;
      assert.equal(last===s.from,continuous);
      if(continuous)joined++;else gaps++;
    }
    last=s.to;
  }
  for(const fittings of cell.rails?[false,true]:[false]){
    const group=new T.Group();
    let count=0;
    for(const _ of buildCell(cell,group,fittings))count++;
    assert.equal(count,(fittings?spans.filter(s=>s.way.handrail).length:spans.length)+group.children.length);
    for(const mesh of group.children){
      assert(mesh.geometry.attributes.position.array.every(Number.isFinite));
      if(fittings){assert.equal(mesh.name,"hiking-rail");rails++;}
    }
  }
}
assert.equal(stairs,45);assert.equal(deck,16);assert.equal(total,35+stairs+deck);
assert.equal(total,state.stats.spans);assert.equal(rails,2);
assert.equal(gaps,4);assert.equal(joined,total-state.cells.size-gaps);
console.log({total,records,joined,gaps,stairs,deck,rails});
assert.equal(records,total-joined,"store ranges instead of retaining a pair of endpoints per span");

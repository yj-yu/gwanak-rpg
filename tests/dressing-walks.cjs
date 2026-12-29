// node tests/dressing-walks.cjs
// Keep the first survey match, displayed geometry and separate end flags.
// Paths hidden from paving still reserve space for trees and parked cars.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
function compile(s){
 const section=(a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x+1);assert(x>0&&y>x,a);return s.slice(x,y);};
 return Function("G","T","window",`
  const R={blocked:()=>false},root=null,API={};
  ${section("const pip=","const U={gwDA")}
  ${section("const onWalk=","\n")}
  for(const _ of masks()){}
  return {PH,onWalk,treeSeen,clear};
 `);
}

const run=compile(src),visible=[[0,3],[4,3],[8,3],[12,3]];
const paths=[
  {t:"footway",p:[[0,2],[12,2]],displayPath:visible},
  {t:"path",p:[[0,8],[7,8]]},
  {t:"steps",tu:true,p:[[1,5],[7,5]]},
  ...Array.from({length:150},(_,i)=>({t:"path",p:[[21,i],[41,i]]}))
];
const G={B:[],D:{r:paths,a:[]},buildingAt:()=>null,scene:new T.Scene()};
let reads=0;
const rows=[[0,[1]],[0,[2]],[15,[0]],[60,[0]]];
const skips=new Proxy(rows,{get(t,k){if(/^\d+$/.test(String(k)))reads++;return t[k];}});
const host={Survey:{skips,hidden:i=>i===1},CampusWalkways:{width:()=>2}};
const q=run(G,T,host);
assert(reads<=rows.length,"scanned skipped paths again "+reads);
const first=[...new Set([...q.PH.values()].flat())];
assert.equal(first.length,154);
// Compare order inside a single cell. Other cells can cover a subset.
const base=q.PH.get(0).filter(s=>s.a[0]<13);
assert.deepEqual(base.map(s=>[s.first,s.last,s.hidden]),[
  [true,false,false],[false,false,true],[false,true,false],[true,true,true]
]);
assert.equal(base[0].a,visible[0]);assert.equal(base[1].b,visible[2]);assert.equal(base[1].w,1);
assert(q.onWalk(2,3)&&q.onWalk(10,3));
assert(!q.onWalk(6,3)&&!q.onWalk(2,8)&&!q.onWalk(2,2));
assert(!q.treeSeen(6,3)&&!q.clear(2,8,{w:.25}));
assert(q.treeSeen(4,5)&&q.clear(2,5,{w:.25}));
assert(run(G,T,{}).onWalk(6,3));
console.log("PASS walk masks",reads,"survey records,",first.length,"segments");

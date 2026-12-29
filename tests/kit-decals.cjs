// node tests/kit-decals.cjs
// The cover fitter reads the decal's positions and UVs. Only the index is edited.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const from=source.indexOf("function* decals()"),to=source.indexOf("function* covers()",from);
assert(from>=0&&to>from);
const build=Function("window","R","G","cnt","flush","holes","yawOf",
  source.slice(from,to)+"return decals;");
function run(packed){
  const wake=[],borrow=[],rows=[],cuts=[],holes=[],data=new Map();
  const attr=(name,v)=>{
    const a={get array(){wake.push(name);return v;}};
    data.set(a,v);
    return a;
  };
  const pos=[],tex=[],ix=[];
  for(const [x,u,v] of [[-4,0,0],[4,.25,0],[12,.5,0],[20,0,.5]]){
    const j=pos.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+a,0,b);tex.push(u+a*.25,v+b*.5);
    }
    ix.push(j,j+1,j+2,j,j+2,j+3);
  }
  const g={attributes:{position:attr("xyz",new Float32Array(pos)),uv:attr("uv",new Float32Array(tex))},
    index:attr("index",new Uint16Array(ix))};
  const w=packed?{MemDiet:{batchView(a){assert.notEqual(a,g.index);borrow.push(a);return data.get(a);}}}:{};
  const run=build(w,{root:{children:[{name:"roads-decal",geometry:g}]}},{buildingAt:()=>false},
    (...v)=>cuts.push(v),(...v)=>rows.push(v),{add:(...v)=>holes.push(v)},Math.atan2);
  for(const step of run()){}
  assert.deepEqual(cuts,[["decalTris",4]]);
  assert.deepEqual(rows.map(a=>a.slice(0,3)),[["manhole-round",-3.5,.5],["gully",4.5,.5]]);
  assert.deepEqual(holes,[[-3.5,.5]]);
  assert.deepEqual([...data.get(g.index)],[0,0,0,0,0,0,4,4,4,4,4,4,...ix.slice(12)]);
  assert.equal(g.index.needsUpdate,true);
  assert.deepEqual([...data.get(g.attributes.position)],pos);
  assert.deepEqual([...data.get(g.attributes.uv)],tex);
  if(packed){
    assert.deepEqual(wake,["index"],"keep the two read-only attributes compressed");
    assert.deepEqual(borrow,[g.attributes.position,g.attributes.uv]);
  }
  return rows;
}
assert.deepEqual(run(false),run(true));
console.log("PASS keep packed road decal positions and UVs, edit only the cover indices");

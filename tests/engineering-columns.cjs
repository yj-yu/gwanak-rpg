// node tests/engineering-columns.cjs
// Build real panels, reject a partially built member, then continue in its place.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const T=require("../three.min.js"),w={THREE:T};
const read=name=>fs.readFileSync(require.resolve("../"+name+".js"),"utf8");
Function("window",read("facade-opening"))(w);
const src=read("zone-eng"),from=src.indexOf("function Acc("),end=src.indexOf("function pip(",from);
assert(from>0&&end>from);
const {Acc,quad,pack,undo}=Function("T","window","FacadeOpening",
  src.slice(from,end)+"return {Acc,quad,pack:packGeometry,undo:typeof rewind==='function'&&rewind}")(
    T,w,w.FacadeOpening);
const color=[.725,1.023,.068];
function panel(a,i){
  const point=(x,y)=>[x+i,y,i*.07,.005,-.003,1,x*.63,y*.53,color];
  quad(a,point(0,0),point(1,0),point(1,1),point(0,1),1.34);
}
function build(n,detail,fail){
  const batches=[Acc(detail),Acc(detail),Acc(detail)];
  const cols=Object.keys(batches[0]);
  for(const a of batches)for(const key of cols){
    assert(!Array.isArray(a[key])&&a[key].move,"unbounded "+key);
  }
  const faces=[n,0,5];
  for(const [j,a] of batches.entries()){
    for(let i=0;i<faces[j];i++)panel(a,i);
    if(fail){
      const v=a.l.length,k=a.indices.length;
      for(let i=0;i<620;i++)panel(a,i+30000);
      undo(a,v,k);
      assert.deepEqual(cols.map(key=>a[key].length),[v*3,v*3,v*2,v*3,v,k]);
    }
  }
  // Rollback also needs to work from an empty trim batch and at a page boundary.
  panel(batches[0],n);panel(batches[1],0);
  const iter=pack(batches.map((a,j)=>[a,j===2?1:0]));let next;
  do{next=iter.next();}while(!next.done);
  const geo=next.value,{position:p,normal:m,uv,color:c,blit:l}=geo.attributes;
  assert.equal(p.count,(n+7)*4);
  assert.equal(geo.index.count,(n+7)*6);
  assert(geo.index.array instanceof (p.count>65535?Uint32Array:Uint16Array));
  assert.deepEqual(geo.groups.map(g=>[g.start,g.count,g.materialIndex]),
    [[0,6*(n+1),0],[6*(n+1),6,0],[6*(n+2),30,1]]);
  assert.deepEqual([...m.array.slice(0,3)],[1,0,127]);
  assert.deepEqual([...c.array.slice(0,3)],color.map(T.DataUtils.toHalfFloat));
  assert.deepEqual([...uv.array.slice(4,6)],[Math.round(.63*65535),Math.round(.53*65535)]);
  assert.equal(l.getX(0),Math.fround(1.34));
  assert.equal(geo.boundingBox.max.x,Math.max(n+1,5));
  assert.deepEqual([...geo.index.array.slice(-6)], [0,1,2,0,2,3].map(i=>i+p.count-4));
  for(const a of batches)for(const key of cols)assert.equal(a[key].length,0,key);
  return geo;
}
for(const [n,detail] of [[0,true],[64,true],[513,false],[16384,false]]){
  const expected=build(n,detail,false),actual=build(n,detail,true);
  for(const [k,a] of Object.entries(expected.attributes))assert.deepEqual(actual.attributes[k].array,a.array,k);
  assert.deepEqual(actual.index.array,expected.index.array);
  assert.deepEqual(actual.boundingSphere,expected.boundingSphere);
}
console.log("PASS engineering columns, failed members, flat windows and both index widths");

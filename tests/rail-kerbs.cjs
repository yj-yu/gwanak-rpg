// node tests/rail-kerbs.cjs
// Only the packed points and distances should outlive a road run. Check
// both windings, a clipped verge and the exact samples of an uneven edge.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);
  return src.slice(i,j);
}
let views=0;
class Rows extends Float32Array{subarray(...args){views++;return super.subarray(...args);}}
const make=Function("R","record",`
 const ST={};
 ${cut("const dist=","/*")}
 ${cut("const side=","const shift=")}
 ${cut("function along(","const turn=")}
 ${cut("function* kerbs(","function stones(")}
 const read=a=>Array.isArray(a)?along(a):a;
 const stones=a=>{record(read(a),"in");return read(a).len;};
 const outer=a=>record(read(a),"out");
 return [...kerbs()];`);
for(const direction of [1,-1]){
  for(const cut of [true,false]){
    const raw=Rows.from(Array.from({length:257},(_,i)=>[
      14+.25*Math.cos(i),direction*i*.7,1,0,i%5?.15:.045,cut&&i===14?.35:2.7
    ]).flat());
    const saved=raw.slice(),paths=[],it=make({takeKerbs:()=>[[1,new Rows(6)],[0,raw]],roadAt:()=>({major:true})},(path,id)=>paths.push([path,id]));
    assert(it.length>=1);
    assert.deepEqual(raw,saved);
    assert.deepEqual(paths.map(x=>x[1]),cut?["in"]:["in","out"]);
    for(const [path,id] of paths){
      const arr=[];
      for(let i=0;i<raw.length;i+=6){
        const [x,z,ux,uz,top,w]=saved.slice(i,i+6);
        arr.push(id==="in"?[x-ux*.006,top,z-uz*.006]:[x+ux*(w-.01),0,z+uz*(w-.01)]);
      }
      if(direction<0)arr.reverse();
      const s=[0];
      for(let i=1;i<arr.length;i++)s.push(s[i-1]+Math.hypot(arr[i][0]-arr[i-1][0],arr[i][2]-arr[i-1][2]));
      assert.equal(path.len,s.at(-1));
      for(const d of [0,...s,...s.map(v=>v*.382),path.len+1]){
        let j=1;while(j+1<s.length&&s[j]<d)j++;
        const t=Math.max(0,Math.min(1,(d-s[j-1])/(s[j]-s[j-1]||1)));
        assert.deepEqual(path.at(d),arr[j-1].map((v,k)=>v+(arr[j][k]-v)*t));
      }
    }
  }
}
assert.equal(views,0,"allocated one view per curb point");
console.log("PASS kerb rows, forward and reverse samples, outer edge and narrow verge");

// node tests/street-wheelstops.cjs
// Run the parking rows and the same pavement fitter used by the street kit.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
function part(a,b){
  const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>0&&j>i);
  return code.slice(i,j);
}
const place=Function("S","G","road",`
  const inCampus=()=>true,list=[];
  const flush=(id,x,z,yaw,rx,rz,kind,o)=>list.push({id,x,z,yaw,rx,rz,kind,...o});
  ${part("const hash=","const pip=")}
  ${part("  function* parking()","      if(!camp||L.length<8)continue;")}
  }}
  for(const step of parking()){}
  return list;
`);
const fit=Function("T","list","R",`
  const UP=new T.Vector3(0,1,0),_n=UP.clone(),_q=new T.Quaternion(),_y=_q.clone();
  const window={},API={flush:0},out=[],cnt=()=>{},put=(id,x,y,z,o)=>out.push({id,x,y,z,...o});
  ${part("function* settle(list)","API.flush=0")}
  for(const step of settle(list)){}
  return out;
`);
// Sample across the actual two asphalt triangles on each side of the fold.
const lot={p:[[-2,-1],[2,-1],[2,5],[-2,5]]};
for(const angle of [0,.57,-2.1,Math.PI]){
  const c=Math.cos(angle),s=Math.sin(angle);
  const stall=Object.freeze({x:s*1.92,z:c*1.92,nx:s,nz:c,lot});
  const stops=(height,blocked=()=>false)=>place({stalls:[stall]},{buildingAt:blocked},(x,z)=>height(x*c-z*s));
  assert.deepEqual(place({stalls:[{...stall,unlined:true}]},{buildingAt:()=>false},()=>2),[]);
  const level=stops(()=>2);
  assert.equal(level.length,1);
  assert.deepEqual(stops(u=>2+u*.24),level);
  assert.deepEqual(stops(u=>u<0?1:2),level);
  assert.deepEqual(stops(()=>NaN),level);
  for(const sign of [-1,1]){
    const height=u=>2+sign*Math.abs(u)*.09,rows=stops(height);
    assert.equal(rows.length,2,"unsupported end of the original 1.8 m stop");
    assert.deepEqual(stops(height,(x,z)=>x*c-z*s>.5),level,"blocked wheel");
    assert.equal(rows[0].grp,rows[1].grp);
    assert.equal(stops(u=>height(u)-sign*u*.09).length,2);
    assert.equal(stops(u=>2+.07*Math.sin(u*Math.PI/.9)).length,2,"opposite folds");
    const root=signOnly=>({root:{traverse(cb){
      for(const side of signOnly?[1]:[-1,1]){
        const pos=[];
        for(const u of [0,side*1.1])for(const v of [-.2,.2])pos.push(u*c+v*s,height(u),v*c-u*s);
        cb({isMesh:true,name:"roads-asphalt",geometry:{attributes:{position:{array:pos}},index:{array:[0,1,2,2,1,3]}}});
      }
    }}});
    const out=fit(T,rows,root(false));
    assert.equal(out.length,2);
    for(const p of out){
      assert.equal(p.id,level[0].id);assert.equal(p.age,level[0].age);
      assert(Math.abs(Math.abs(p.x*c-p.z*s)-.7)<1e-8);
      assert(Math.abs(p.x*s+p.z*c)<1e-8);
      assert.deepEqual(p.s,[1/3,1,1]);
      const q=new T.Quaternion().fromArray(p.q);
      for(const edge of [-.9,0,.9]){
        const v=new T.Vector3(edge*p.s[0],0,0).applyQuaternion(q);
        const y=height((p.x+v.x)*c-(p.z+v.z)*s);
        assert(Math.abs(p.y+v.y-y)<.001);
      }
    }
    assert.equal(fit(T,stops(height),root(true)).length,0,"one side unsupported");
  }
}
console.log("PASS parking stop folds, slopes, both supports and original fallback");

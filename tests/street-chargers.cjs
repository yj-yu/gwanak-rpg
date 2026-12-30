// node tests/street-chargers.cjs
// Use the real corner markings and the street kit's row selector. Leave the
// neighbouring stalls in the original order, including the unlined ones.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=f=>fs.readFileSync(require.resolve("../"+f+".js"),"utf8");
const roads=source("roads"),street=source("streetscape"),kit=source("kit-street");
function part(code,first,last){
  const i=code.indexOf(first),j=code.indexOf(last,i+1);
  assert(i>=0&&j>i);return code.slice(i,j);
}
const corners=Function("const API={};"+part(roads,"const cornerPaint=","function drawParking(")+"return API.cornerPaint;")();
const stall=Function("ends","s","cx","cz","nx","nz","ar",`
  const API={stalls:[]};
  ${part(street,"const stall={x:cx,z:cz,nx,nz,lot:ar}","API.stalls.push(stall);")}
  return stall;
`);
const place=Function("S","allowed",`
  const G={buildingAt:()=>false},road=()=>0,inCampus=()=>true,near=()=>false;
  const items=[],stand=(id,x,z,yaw)=>items.push({id,x,z,yaw}),flush=()=>{};
  const GREY=0,free=(x,z,r)=>r===.42&&allowed(x,z);
  ${part(kit,"const hash=","const pip=")}
  ${part(kit,"  function* parking()","      // 들어가는 길:")}
    }
  }
  for(const step of parking()){}
  return items;
`);
const lot={p:[[0,0],[30,0],[30,10],[0,10]]};
function positions(ends,blocked=-1,bend=-1,limit=12){
  const stalls=Array.from({length:limit},(_,i)=>stall(ends,1.2+i*2.5,2.5*i,0,i===bend?1:0,i===bend?0:1,lot));
  const before=JSON.stringify(stalls);
  const rows=place({stalls},(x,z)=>x!==blocked*2.5);
  assert.equal(JSON.stringify(stalls),before);
  for(const p of rows){
    assert.equal(p.id,"ev-charger");assert.equal(p.z,-3.45);assert.equal(p.yaw,0);
  }
  return rows.map(o=>o.x/2.5);
}
assert.deepEqual(positions(undefined),[0,1]);
assert.deepEqual(positions(corners["631.9,-713.9"][4]),[2,3],"omit the unlined stall and its open neighbour");
assert.deepEqual(positions(corners["-189.5,-334"][4],-1,-1,14),[11,12],"skip a short stripe on the next corner");
assert.deepEqual(positions({1:4.5},2),[3,4],"respect a blocked head");
assert.deepEqual(positions(undefined,-1,1),[2,3],"a bend is not a pair");
assert.deepEqual(positions({},-1,-1,11),[]);
assert.deepEqual(positions(Array(13).fill(0)),[],"no matching pair");
console.log("ok marked charger pairs, corners, obstructions and original stall order");

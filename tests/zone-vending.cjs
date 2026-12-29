// node tests/zone-vending.cjs
// The older vending machine and its replacement must agree on a clear
// site before claim(). A one-metre road mask misses this music campus edge.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const part=(a,b)=>{
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);
  return src.slice(i,j);
};
const make=Function("G","R","claims",`
  const API={spots:{}},YARD={at:[],names:new Set(["vend"])},window={};
  const f=(z,x,y,w,yaw,i)=>z.st.push([x,y,w,yaw,i]);
  const ITEM={vend:{r:.65,f},other:{r:.65,f}};
  const rget=()=>0,gH=()=>50,groundY=gH,claim=(x,z,r)=>claims.push([x,z,r]);
  ${part("function ok(","const claim=")}
  ${part("function take(","/*")}
  ${part("function lay(","function lamps(")}
  return {API,YARD,placeItem};
`);
const yaw=.18697926991891076;
const edge={x:195.59077611081426,z:-19.099259621962382,yaw};
const inner={x:195.36770610908843,z:-20.278343916798864,yaw};
const R={isRoad:()=>false,isCrosswalk:()=>false,isSidewalk:()=>false,nearAsphalt:x=>x===edge.x};
function place(roads,kind="vend",anchored=false){
  const claims=[],G={buildingAt:()=>false,BYDONG:new Map([["55",{c:[edge.x,edge.z]}]])};
  const {API,YARD,placeItem}=make(G,roads,claims);
  const zone={st:[],yd:[],want:{},n:{},anchor:anchored?{[kind]:"55"}:null};
  const P={wall:[{...edge},{...inner}],open:[]};
  assert.equal(placeItem(zone,P,kind,1,"wall"),1);
  assert.equal(claims.length,1);
  const [x,z]=claims[0];
  if(kind==="vend"){
    assert.equal(zone.yd.length,1);
    assert.deepEqual(YARD.at[0].slice(1),zone.yd[0]);
    assert.deepEqual(zone.yd[0].slice(0,3),[x,50,z]);
  }
  assert.deepEqual(API.spots[kind][0].slice(0,2),[+x.toFixed(1),+z.toFixed(1)]);
  return x;
}
assert.equal(place(R),inner.x,"avoid the paved edge before claiming a vending site");
assert.equal(place(R,"vend",true),inner.x,"anchored machine uses the same clearance");
assert.equal(place(R,"other"),edge.x,"other pools retain their selection");
assert.equal(place({...R,nearAsphalt:undefined}),edge.x);
assert.equal(place(null),edge.x);
console.log("PASS zone vending site, pavement, anchored and fallback placement, shared ground");

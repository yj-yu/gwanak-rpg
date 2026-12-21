// node tests/entrance-eye.cjs
// Opening a building card while standing at a door must not make the first
// person camera jump down to the terrain hidden under the landing.
'use strict';
const assert=require("node:assert/strict");
const path=require("node:path");
const source=require("node:fs").readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const start=source.indexOf("const roleKey=window.__rpg&&window.__rpg.role;const eyeH=");
assert.ok(start>0);
const end=source.indexOf("if(fpv){",start);
assert.ok(end>start&&end-start<510);
const eye=new Function("P","window","hAt","footY",source.slice(start,end)+"return py;");
for(const [role,h] of [["student",1.65],["professor",1.65],["cat",.55]]){
  const p={x:48.05,z:383.26,inside:null},terrain=()=>63.81491,landing=64.59962;
  const sample=()=>eye(p,{__rpg:{role}},terrain,landing);
  const start=sample();
  assert.equal(start,landing+h);
  p.inside={dong:"62-1"};
  assert.equal(sample(),start,"opening the door card must keep the same eye level");
  p.inside=null;p.riding={};
  assert.equal(sample(),terrain()+2.35);
}
console.log("PASS stable eye level on the landing, including low animal views and unchanged shuttle height");

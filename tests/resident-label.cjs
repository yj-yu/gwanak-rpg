// node tests/resident-label.cjs
// Exercise the original player label builder and the resident role hook.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
function part(path,from,until){
  const s=fs.readFileSync(require.resolve("../"+path),"utf8");
  const i=s.indexOf(from),j=s.indexOf(until,i);
  assert(i>=0&&j>i);
  return s.slice(i,j);
}
const paint={measureText:()=>({width:32}),beginPath(){},rect(){},fill(){},fillText(){}};
const label=Function("THREE","window","document",`
  ${part("index.html","function labelTexture(","// Keep the sprite")}
  return makeLabel;
`)(T,{}, {createElement:()=>({getContext:()=>paint})});
const root=new T.Group(),other=label("Name"),player={obj:root};
root.add(other);
let created=0,maps=0,mats=0;
for(const asset of [other.material,other.material.map,other.geometry]){
  asset.addEventListener("dispose",()=>assert.fail("another tag or shared sprite geometry was released"));
}
const G={P:player,makeLabel(text){
  const s=label(text);created++;
  assert.equal(s.geometry,other.geometry);
  s.material.addEventListener("dispose",()=>{assert(!s.parent);mats++;});
  s.material.map.addEventListener("dispose",()=>{assert(!s.parent);maps++;});
  return s;
}};
const dogOn=Function("G",`let dogSprite=null;
  ${part("rpg-ids.js","function dogOn(","\n/*")}
  return dogOn;
`)(G);
for(let i=0;i<100;i++){
  dogOn(true);assert.equal(root.children.length,2);
  const dog=root.children[1];assert.deepEqual(dog.position.toArray(),[1.3,.9,.4]);
  dogOn(true);
  if(i%2)root.remove(root.children[1]); // The story may rebuild name tags first.
  dogOn(false);dogOn(false);
  assert.deepEqual(root.children,[other]);
}
console.log({created,maps,mats});
assert.equal(maps,created);assert.equal(mats,created);assert.equal(created,100);
dogOn(true);player.obj=new T.Group();dogOn(false);
assert.deepEqual(root.children,[other]);
assert.equal(maps,101);assert.equal(mats,101);
console.log("PASS 100 role changes and player replacement, no shared geometry disposed");

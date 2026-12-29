// node tests/landmark-flowers.cjs
// Per-vertex tint is a fraction of the seasonal material, independent of
// placement order. Include the original gate beds as well as Beodeulgol.
"use strict";
const assert=require("node:assert/strict");
const exercise=require("./landmark-water-init.cjs");
for(const [season,tint,legacy] of [["spring",0xffd84d,false],["winter",0xf2f5f8,true]]){
  const {scene}=exercise(true,b=>{
    b.document.body.dataset.season=season;
    b.location.search="?gfx=low"+(legacy?"&beds=0":"");
  }).__g;
  const groups=[];
  for(const name of ["lm-budle","lm-gateplaza"]){
    scene.getObjectByName(name).traverse(o=>{
      if(!o.isMesh||!o.material.vertexColors||o.material.color?.getHex()!==tint)return;
      const c=o.geometry.attributes.color;
      assert.ok(c?.count>100);
      let low=Infinity,high=-Infinity;
      for(let i=0;i<c.count;i++){
        assert.equal(c.getX(i),c.getY(i));assert.equal(c.getX(i),c.getZ(i));
        low=Math.min(low,c.getX(i));high=Math.max(high,c.getX(i));
      }
      assert.ok(Math.abs(low-.72)<1e-5&&high===1,name+" tint "+low+" to "+high);
      groups.push(name);
    });
  }
  assert.deepEqual(groups,legacy?["lm-budle","lm-gateplaza"]:["lm-budle"]);
}
console.log("PASS spring meadow and winter meadow with original gate beds");

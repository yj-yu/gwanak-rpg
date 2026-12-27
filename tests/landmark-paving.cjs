// node tests/landmark-paving.cjs
"use strict";
const assert=require("node:assert/strict");
const exercise=require("./landmark-water-init.cjs");
for(const requested of [undefined,"summer","autumn","winter"]){
  const canvases=[];
  const box=exercise(false,b=>{
    b.document.body.dataset.season=requested;
    const create=b.document.createElement;
    b.document.createElement=(...a)=>{const c=create(...a);canvases.push(c);return c;};
  });
  const season=requested||"spring",mats=new Set();
  box.__g.scene.traverse(o=>{if(o.material?.userData?.kind)mats.add(o.material);});
  assert.equal(mats.size,5);
  assert.equal(box.Landmarks.stats.season,season);
  const boards=()=>canvases.filter(c=>c.width===512&&c.height===512);
  const first=[...mats].map(m=>m.map);
  console.log(season,"paving canvases",boards().length,"used",mats.size);
  assert.equal(boards().length,mats.size,"an unused season was painted");
  assert(first.every(t=>boards().includes(t.image)));
  box.Landmarks._dbg.applySeason(season==="winter"?"summer":"winter");
  assert([...mats].every((m,i)=>m.map!==first[i]));
  box.Landmarks._dbg.applySeason(season);
  assert([...mats].every((m,i)=>m.map===first[i]));
}
console.log("PASS initial paving, game calendar fallback and season changes");

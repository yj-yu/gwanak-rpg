// node tests/gate-sidewalk.cjs
// Use the real plaza pass. Only the triangle test is replaced with a probe.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const file=fs.readFileSync(require.resolve("../gate-plaza.js"),"utf8");
const i=file.indexOf("if(R?._dbg?.root&&!API._swk)"),j=file.indexOf("  ST.sweeps=",i);
assert(i>0&&j>i);
const run=Function("T","R","API","filterTris",`
  const BB=[-3,-4,3,4],Y0=4,box3=new T.Box3();
  return function*(){let tri=0;${file.slice(i,j)} return tri;}
`);
const root=new T.Group(),pack=new T.Group();
pack.position.set(100,0,-15);pack.rotation.y=Math.PI/2;pack.scale.set(1,1,2);root.add(pack);
const add=(id,parent,x,z,bound=true)=>{
  const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);if(bound)g.computeBoundingSphere();
  const o=new T.Mesh(g);o.name="roads-sidewalk";o.userData.case=id;
  o.position.set(x,0,z);parent.add(o);return o;
};
add("near",root,0,0);add("far",root,50,0);
add("edge",root,-3.2,0);add("edgeZ",root,0,4.4);
add("old",root,12,12,false);
add("other",root,0,0).name="roads-asphalt";
add("world-near",pack,-15,-50);add("world-far",pack,0,0);
const hits=[];
const pass=run(T,{_dbg:{root}},{},function*(o,y){
  assert.equal(y,7);hits.push(o.userData.case);yield;return 2;
});
function drain(){const job=pass();for(;;){const next=job.next();if(next.done)return next.value;}}
const count=drain();
assert.deepEqual(hits,["world-near","near","edge","edgeZ","old"]);
assert.equal(count,10);assert.equal(drain(),0);
console.log("OK gate sidewalk bounds, transformed parents, edges, fallback and single pass");

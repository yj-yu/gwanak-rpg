// node tests/tree-view.cjs
// Change only camera.aspect, as index.html does when rotating a phone.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../trees.js"),"utf8");
function test(shift){
  const scope={THREE:T,MemDiet:{tableShift:shift},Render:{tier:"low"}};
  const code=src.replace("API.rows=ROWS;","API.inspect={grow,main,shade,list};API.rows=ROWS;");
  Function("window","document","location","navigator",code)(scope,{},{href:"https://local.invalid/",search:"?treeview=1"},{userAgent:""});
  const {inspect:I,rows:R}=scope.Trees;
  scope.Trees.parts().push({lods:[[0,30],[30,12],[42,6]]});
  const c=new T.PerspectiveCamera(67,1,.1,250);
  const renderer={properties:{get:()=>({})}};
  R.n=3;I.grow(3);
  R.x.set([0,16,-16]);R.z.fill(-24,0,3);
  R.on.fill(1,0,3);R.k.fill(1,0,3);R.r.fill(1,0,3);
  function draw(o){
    I.list(renderer,c,o,o===I.shade,c);
    const a=o.u.value.image.data,visible=[];
    for(let i=0;i<o.draws;i++){
      assert.equal(a[i],o.b[i]);
      for(let j=0;j<o.n[i];j++)visible.push(a[a[i]+j]);
    }
    assert.equal(visible.length,o.inst);
    return visible.sort((a,b)=>a-b);
  }
  for(const [w,h,ids] of [[360,740,[0]],[740,360,[0,1,2]],[360,740,[0]]]){
    c.aspect=w/h;c.updateProjectionMatrix();
    for(const o of [I.main,I.shade]){
      assert.deepEqual(draw(o),ids,"view "+w+"x"+h);
      const near=o.near;
      assert.deepEqual(draw(o),ids);
      assert.equal(o.near,near);
    }
  }
  console.log("PASS tree aspect and main/shadow visibility",1<<shift);
}
for(const shift of [8,9,10])test(shift);

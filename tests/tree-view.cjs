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
  const writes=[];
  const gl={pixelStorei(){},texSubImage2D(t,l,x,y,width,height,fmt,type,data,offset){
    assert.equal(offset,0);assert.equal(data,I.main.u.value.image.data);
    writes.push(width*height);
  }};
  const gpu={properties:{get:t=>({__version:t.version,__webglTexture:{}})},
    state:{activeTexture(){},bindTexture(){}},getContext:()=>gl};
  const width=1<<shift;
  c.aspect=1;c.updateProjectionMatrix();
  for(const n of [0,3,1,width-3,width,width+4,3]){
    R.n=n;R.x.fill(0,0,n);R.z.fill(-24,0,n);R.k.fill(1,0,n);R.on.fill(1,0,n);R.r.fill(1,0,n);
    scope.Trees.refresh();
    I.list(gpu,c,I.main,false,c);
    const seen=draw(I.main),table=I.main.u.value.image.data;
    assert.deepEqual(seen,Array.from({length:n},(_,i)=>i));
    if(n){
      assert.equal(writes.length,1);
      assert.equal(writes[0],n+Math.min(n,3)<=width?n+Math.min(n,3):width*Math.ceil((n+3)/width));
      assert(table[0]>=I.main.draws&&table[0]+n<=writes[0]);
    }else assert.deepEqual(writes,[]);
    writes.length=0;
    I.list(gpu,c,I.main,false,c);
    assert.deepEqual(writes,[],"cached view updated twice");
  }
  console.log("PASS tree aspect and main/shadow visibility",1<<shift);
}
for(const shift of [8,9,10])test(shift);

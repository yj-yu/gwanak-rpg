// node tests/tree-view.cjs
// Change only camera.aspect, as index.html does when rotating a phone.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../trees.js"),"utf8");
function test(shift){
  const scope={THREE:T,MemDiet:{tableShift:shift},Render:{tier:"low"}};
  const code=src.replace("API.rows=ROWS;","API.inspect={grow,main,shade,list,around};API.rows=ROWS;");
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
  let copy=I.main.u.value.image.data.slice();
  const gl={pixelStorei(){},texSubImage2D(t,l,x,y,width,height,fmt,type,data,offset){
    assert.equal(offset,0);assert.equal(data,I.main.u.value.image.data);
    copy.set(data.subarray(0,width*height));
    writes.push(width*height);
  }};
  const gpu={properties:{get:t=>({__version:t.version,__webglTexture:{}})},
    state:{activeTexture(){},bindTexture(){}},getContext:()=>gl};
  const width=1<<shift;
  c.aspect=1;c.updateProjectionMatrix();
  for(const n of [0,3,1,width-3,width,width+4,3,3]){
    const head=Math.min(3,n);
    const changed=n>0&&(copy[0]!==head||copy.subarray(head,head+n).some((v,i)=>v!==i));
    R.n=n;R.x.fill(0,0,n);R.z.fill(-24,0,n);R.k.fill(1,0,n);R.on.fill(1,0,n);R.r.fill(1,0,n);
    scope.Trees.refresh();
    I.list(gpu,c,I.main,false,c);
    const seen=draw(I.main),table=I.main.u.value.image.data;
    assert.deepEqual(seen,Array.from({length:n},(_,i)=>i));
    if(n){
      assert.equal(copy[0],head);
      assert.deepEqual(Array.from(copy.subarray(head,head+n)),seen);
    }
    if(changed){
      assert.equal(writes.length,1);
      assert.equal(writes[0],n+Math.min(n,3)<=width?n+Math.min(n,3):width*Math.ceil((n+3)/width));
      assert(table[0]>=I.main.draws&&table[0]+n<=writes[0]);
    }else assert.deepEqual(writes,[],"same draw offsets and tree ids");
    writes.length=0;
    I.list(gpu,c,I.main,false,c);
    assert.deepEqual(writes,[],"cached view updated twice");
  }
  // Same count and draw base, different order. Then invalidate the WebGL
  // handle while keeping the camera view and CPU table unchanged.
  R.z[1]=-21;
  scope.Trees.refresh();
  I.list(gpu,c,I.main,false,c);
  assert.deepEqual(writes.splice(0),[6]);
  assert.deepEqual(Array.from(copy.subarray(3,6)),[1,0,2]);
  for(const pass of [I.main,I.shade]){
    const texture=pass.u.value;
    for(const state of [{},{__version:texture.version-1,__webglTexture:{}}]){
      const version=texture.version;
      scope.Trees.refresh();
      I.list({properties:{get:()=>state}},c,pass,pass===I.shade,c);
      assert(texture.version>version,"missing or stale GPU table needs a full upload");
    }
    const current={properties:{get:()=>({__version:texture.version,__webglTexture:{}})}};
    scope.Trees.refresh();
    I.list(current,c,pass,pass===I.shade,c);
  }
  // Cross the camera's four-metre refresh threshold in both directions.
  // The scratch ordering of one pass must not be retained by the other.
  const main=I.main.near,shadow=I.shade.near;
  R.n=4600;I.grow(R.n);
  for(let i=0;i<R.n;i++){
    R.x[i]=(i%77-39)*4;R.z[i]=(Math.floor(i/77)-30)*4;
    R.k[i]=.42+(i%7)*.15;R.on[i]=i%13?1:0;
  }
  const reference=(x,z,r)=>{
    const items=[];
    for(let i=0;i<R.n;i++){
      const d=(R.x[i]-x)**2+(R.z[i]-z)**2;
      if(R.on[i]&&d<((r+5)*R.k[i]+5)**2)items.push([d,i]);
    }
    return items.sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
  };
  scope.Trees.refresh();
  let keep=[];
  for(const [x,z,r] of [[0,0,350],[0,0,46],[20,2,46],[999,222,46],[20,2,46]]){
    I.around(I.main,x,z,r);
    assert.equal(I.main.near===main,true,"reuse the candidate list after moving");
    assert.deepEqual(Array.from(main),reference(x,z,r));
    if(keep.length)assert.deepEqual(Array.from(shadow),keep);
    I.around(I.shade,x,z,80);
    assert.equal(I.shade.near===shadow,true);
    keep=reference(x,z,80);
    assert.deepEqual(Array.from(shadow),keep);
    assert.deepEqual(Array.from(main),reference(x,z,r));
  }
  const saved=Array.from(main);
  I.around(I.main,23.99,2,46);assert.deepEqual(Array.from(main),saved);
  I.around(I.main,24,2,46);assert.deepEqual(Array.from(main),reference(24,2,46));
  console.log("PASS tree aspect and main/shadow visibility",1<<shift);
}
for(const shift of [8,9,10])test(shift);

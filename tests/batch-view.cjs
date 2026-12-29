// node tests/batch-view.cjs
// Use the game's actual culling and sorting for both view and shadow lists.
"use strict";
const assert=require("node:assert/strict");
const T=require("../three.min.js"),src=require("node:fs").readFileSync(require.resolve("../static-batch.js"),"utf8");
let norms=0;
const maths=Object.create(Math);
maths.hypot=(...a)=>{if(a.length===3)norms++;return Math.hypot(...a);};
const Group=new Function("T","Math",src.slice(src.indexOf("const _s=new T.Sphere()"),src.indexOf("class Item{"))+"return Group;")(T,maths);
const group=new Group("test",null,[]);
group.isz=4;
const originals=Array.from({length:107},(_,i)=>{
  const ball={x:i<2?i*2-1:(i*37)%97-48,y:0,z:i<2?0:(i*13)%83-41,r:1};
  return {r:{ball,on:i!==57,vis:i!==13,o:{castShadow:!!(i%3)}},ib:24*i,live:()=>i===64?0:24};
});
group.items=originals.slice();
const view=new T.PerspectiveCamera(60,1.7,.1,140),shade=new T.OrthographicCamera(-30,30,30,-30,.1,100);
shade.position.set(-20,50,0);shade.lookAt(0,0,0);shade.updateMatrixWorld();
let reused=0,holds=0,steps=0,previous;
for(const x of [30,-30,0,0,9,4,0,-9,-5,0]){
  view.position.set(x,4,32);view.lookAt(0,0,0);view.updateMatrixWorld();
  group.sort(x,32);
  const distance=({r:{ball:b}})=>Math.hypot(x-b.x,32-b.z)-b.r;
  const sorted=originals.slice().sort((a,b)=>distance(a)-distance(b));
  assert.deepEqual(group.items,originals);
  assert.deepEqual(group.order,sorted,"ties follow source order");
  if(previous===group.order)reused++;
  previous=group.order;
  for(const cam of [view,shade,view,view]){
    view.zoom=view.zoom===1?1.2:1;
    view.updateProjectionMatrix();
    const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const shadow=cam===shade,L=shadow?group.shade:group.main;
    const rows=sorted.filter(({r,live})=>r.on&&r.vis&&(!shadow||r.o.castShadow)&&live()&&
      f.intersectsSphere(new T.Sphere(new T.Vector3(r.ball.x,r.ball.y,r.ball.z),r.ball.r)));
    for(let i=0;i<29;i++){
      const last=norms;
      group.pick(cam,L,shadow);
      if(i&&last===norms)holds++;
      if(i)steps++;
      assert.equal(L.n,rows.length);
      assert.equal(L.tri,rows.length*8);
      assert.deepEqual(Array.from(L.s.slice(0,L.n)),rows.map(q=>q.ib*4));
      assert(L.c.slice(0,L.n).every(n=>n===24));
    }
  }
}
console.log("same order storage",reused,"repeat views without plane work",holds,steps,"normalizations",norms);
assert.equal(reused,9);
assert.equal(holds,steps);
assert(norms<=6*40);
// Several materials share one static sphere. Their current ranges and
// visibility still change independently while the camera stays put.
let reads=0;
const ball={get x(){++reads;return 0;},y:0,z:0,r:2};
const shared={ball,vis:true,on:true,o:{castShadow:true}};
const multi=new Group("parts",null,[]);multi.isz=2;
let count=6;
multi.items=[{r:shared,ib:0,live:()=>count},{r:shared,ib:6,live:()=>3}];
view.position.set(0,0,12);view.lookAt(0,0,0);view.updateMatrixWorld();
multi.pick(view,multi.main,false);
const tested=reads;
assert(tested>0&&tested<=6,"one test per sphere with two materials: "+tested);
assert.equal(multi.main.n,2);
count=0;multi.pick(view,multi.main,false);
assert.equal(multi.main.n,1);assert.equal(multi.main.s[0],12);
shared.vis=false;multi.pick(view,multi.main,false);assert.equal(multi.main.n,0);
shared.vis=true;shared.on=false;multi.pick(view,multi.main,false);assert.equal(multi.main.n,0);
shared.on=true;shared.o.castShadow=false;multi.pick(view,multi.shade,true);assert.equal(multi.shade.n,0);
shared.o.castShadow=true;multi.pick(view,multi.shade,true);assert.equal(multi.shade.n,1);
assert.equal(reads,tested,"same matrices should reuse the sphere result");
view.matrixWorldInverse.elements[12]+=80;
multi.pick(view,multi.main,false);assert.equal(multi.main.n,0);
const rejected=reads;assert(rejected>tested);
multi.pick(view,multi.main,false);assert.equal(reads,rejected,"outside sphere");
view.matrixWorldInverse.elements[12]-=80;
multi.pick(view,multi.main,false);assert.equal(multi.main.n,1);
assert(reads>rejected);
console.log("shared view and material ranges",tested,rejected);

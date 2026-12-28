// node tests/tree-retire.cjs
// Drive the real source scan and its sliced updates without an animation loop.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../trees.js"),"utf8");
function setup(){
  const scene=new T.Scene(),scope={THREE:T,__g:{scene}};
  const expose=`
    PARTS=[{i:0,h:8.5,w:3,low:1,wide:4}];BY=SP.map(()=>[[0],[0]]);
    sea="summer";seaT=SEASON.summer;API.active=true;grow(1);
    API.testing={srcs,claims,check,queue,step,pools,zones,
      begin(){const q=queue.shift();q.wait=false;work=update(q);return work.next().done;}
    };
    API.rows=ROWS;`;
  new Function("window","document","location","navigator",src.replace("API.rows=ROWS;",expose))(
    scope,{},{href:"https://local.invalid/",search:"?treeview=1"},{userAgent:""});
  const trees=scope.Trees,{testing:I,rows:R}=trees;
  function make(parent=scene,x=0,n=1,crown=true,kind="broad",name="deck-crown"){
    const shape=new T.BoxGeometry();
    shape.userData.wood={kind,height:1,width:1,crownOnly:crown};
    const obj=new T.InstancedMesh(shape,new T.MeshBasicMaterial(),n);
    obj.name=name;obj.layers.mask=5;
    const m=new T.Matrix4();
    for(let i=0;i<n;i++)obj.setMatrixAt(i,m.makeScale(6,5,6).setPosition(x+i*4,crown?5:0,7));
    obj.instanceMatrix.needsUpdate=true;parent.add(obj);return obj;
  }
  function settle(){
    trees.scan();I.check();for(let i=0;i<8&&trees.busy();i++)I.step(100);
    assert(!trees.busy(),"source did not settle");
  }
  return {I,R,trees,scene,make,settle};
}
{
  const {I,R,trees,make,settle}=setup();
  for(let i=0;i<12;i++){
    const crown=make(undefined,12,8);
    settle();
    assert.equal(trees.count(),8,"a replacement is missing");
    assert.equal(I.claims.size,8);
    assert.equal(R.n,8,"rows are reusable");
    crown.removeFromParent();
    settle();
    assert.equal(trees.count(),0);
    assert.equal(I.srcs.size,0);
    assert.equal(crown.layers.mask,5);
    assert.equal(I.claims.size,0,"removed crown still owns a site");
  }
}
{
  // Suppressing a duplicate crown must not cancel the original.
  const {I,trees,make,settle}=setup();
  const original=make();settle();
  const duplicate=make();settle();
  assert.equal(trees.count(),1);assert.equal(I.claims.size,1);
  duplicate.removeFromParent();settle();
  assert.equal(trees.count(),1);assert.equal(I.claims.size,1);
  assert.equal([...I.claims.values()][0][4].o,original);
  original.visible=false;settle();
  assert.equal(trees.count(),0);assert.equal(I.claims.size,0);
  original.visible=true;settle();assert.equal(trees.count(),1);
}
console.log("PASS crown removal, replacement and duplicate ownership");

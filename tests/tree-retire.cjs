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
for(const start of [false,true]){
  const {I,R,trees,make,settle}=setup();
  const n=start?460:8,old=make(undefined,12,n);
  trees.scan();I.check();
  if(start){
    assert.equal(I.begin(),false);
    assert.equal(trees.count(),240);
  }
  old.removeFromParent();I.check();
  // If the first slice reserved rows, a direct planting can use them now.
  trees.set("live",Array.from({length:n},(_,i)=>({x:3000+4*i,y:0,z:7,h:5,w:4,sp:"oak"})));
  settle();
  assert.equal(I.srcs.size,0);assert.equal(I.claims.size,0,"late update recreated claims");
  assert.equal(trees.count(),n,"late update planted retired trees");
  assert.equal(R.n,n);
  for(let i=0;i<n;i++)assert.equal(R.x[i],3000+4*i,"late update overwrote a replacement");
  trees.set("live",[]);assert.equal(trees.count(),0);
}
console.log("PASS retirement while waiting and between slices");
for(const name of ["deck-crown","dress-broad","zm-trunk"]){
  const {I,R,trees,scene,make,settle}=setup();
  const outer=new T.Group(),group=new T.Group();scene.add(outer);outer.add(group);
  const source=make(group,6,16,true,"broad",name);
  settle();
  assert.equal(trees.count(),16);
  const cap=R.n;
  for(let i=0;i<10;i++){
    outer.visible=false;settle();
    assert.equal(I.srcs.size,1,"a temporarily hidden source should be kept");
    assert.equal(trees.count(),0);assert.equal(source.layers.mask,0);
    outer.removeFromParent();settle();
    assert.equal(I.srcs.size,0,"a detached ancestor retained the source");
    assert.equal(I.claims.size,0);
    assert.equal(source.layers.mask,5);assert.equal(trees.count(),0);
    outer.visible=true;scene.add(outer);settle();
    assert.equal(trees.count(),16);assert.equal(R.n,cap);
    assert.equal(source.layers.mask,0);
  }
  outer.removeFromParent();settle();
  assert.equal(trees.count(),0);assert.equal(I.srcs.size,0);
  assert.equal(I.pools.map.size,0);assert.equal(I.zones.map.size,0);
}
console.log("PASS nested foliage, pool and zone detach with a hidden ancestor");
for(const kind of ["broad","willow"])for(const how of ["hide","move","detach"]){
  const {I,trees,make,settle}=setup();
  const a=make(undefined,10);settle();
  const b=make(undefined,10.2,1,true,kind);settle();
  const [winner,other]=kind==="willow"?[b,a]:[a,b];
  const owner=()=>[...I.claims.values()].find(c=>Math.abs(c[1]-10)<1)?.[4].o;
  assert.equal(trees.count(),1);assert(owner()===winner);
  if(how==="move"){
    winner.setMatrixAt(0,new T.Matrix4().makeScale(6,5,6).setPosition(22,5,7));
    winner.instanceMatrix.needsUpdate=true;
  }else if(how==="hide")winner.visible=false;
  else winner.removeFromParent();
  settle();
  assert(owner()===other,"a surviving crown was never reconsidered");
  assert.equal(trees.near(10,7,1).length,1);
  assert.equal(trees.count(),how==="move"?2:1);
  if(how==="hide"){
    winner.visible=true;settle();assert.equal(trees.count(),1);
    if(kind==="willow")assert(owner()===winner);
  }
  winner.removeFromParent();other.removeFromParent();settle();
  assert.equal(I.srcs.size,0);assert.equal(I.claims.size,0);assert.equal(trees.count(),0);
}
console.log("PASS surviving crown after hiding, moving or detaching an overlapping source");
{
  // Roads may repack its visible cells and apply the spring tint on separate
  // ticks. A colour-only marker must still reach the tree at the same address.
  const {trees,R,make,settle}=setup();
  const row=make(undefined,-61,11,false,"broad","roads-tree");
  const c=row.instanceColor=new T.InstancedBufferAttribute(new Float32Array(33).fill(1),3);
  settle();
  const species=()=>Array.from({length:row.count},(_,i)=>trees.species[(R.a[i*12+3]>>6)&15]);
  const before=species(),i=before.findIndex(s=>s!=="cherry");
  assert(i>=0);
  const pos=R.x.slice(0,row.count),matrix=row.instanceMatrix.version;
  c.setXYZ(i,2,1,1);c.needsUpdate=true;settle();
  before[i]="cherry";
  assert.deepEqual(species(),before,"a colour-only cherry marker was skipped");
  assert.equal(row.instanceMatrix.version,matrix);
  assert.deepEqual(R.x.slice(0,row.count),pos);
  R.dirty=false;
  c.needsUpdate=true;settle();
  assert(!R.dirty,"an unchanged row was rewritten");
  c.setXYZ(i,1,1,1);c.needsUpdate=true;settle();
  assert.deepEqual(species(),before);
  assert.equal(trees.count(),row.count);
}
console.log("PASS late cherry markers without moving street trees");
{
  const {R,trees}=setup();
  const line=(name,x,n)=>trees.set(name,Array.from({length:n},(_,i)=>({sp:"oak",x:x+i*2,y:1,z:5,h:7})));
  line("left",0,4);line("middle",20,5);line("right",40,6);line("anchor",90,2);
  const a=R.a,anchor=a.slice(15*12,17*12);
  line("right",40,0);line("left",0,0);line("middle",20,0);
  line("joined",30,15);
  assert.equal(R.n,17,"neighbouring retired ranges were not reused");
  assert.deepEqual(a.slice(15*12,17*12),anchor,"a live neighbour moved");
  assert.equal(trees.count(),17);
  line("joined",30,0);line("anchor",90,0);
  assert.equal(R.n,0);assert.equal(R.free.length,0);
  for(let n=1;n<=96;n++){
    line("edge",100,n);
    assert.equal(R.n,n,"a growing line left an unused tail");
    assert.equal(R.a,a,"growing by one forced a new texture");
    assert.equal(trees.count(),n);
  }
  line("edge",100,0);assert.equal(R.n,0);
}
{
  const {I,make,settle,trees}=setup();
  const crown=make(undefined,12,8),normal=make(undefined,300,7,false);
  settle();
  assert.equal(I.srcs.get(crown).old,null,"a crown copied a transform that it never compares");
  assert.equal(I.srcs.get(normal).old.length,16*7);
  const m=new T.Matrix4().makeScale(6,5,6).setPosition(86,5,7);
  crown.setMatrixAt(0,m);crown.instanceMatrix.needsUpdate=true;
  settle();
  assert.equal(trees.near(86,7,.3).length,1);
  assert.equal(trees.near(12,7,.3).length,0);
  assert.equal(trees.count(),15);
}
console.log("PASS merged ranges, tail reuse and crown refresh");

// node tests/street-prescan.cjs
// Roadside furniture must not depend on where passers-by stand when the
// background builder gets its turn. Use the game's scene walk and grid.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);return src.slice(i,j);
}
const scan=Function("T","G","A","R",`
  ${part("function propGrid(","let preparation=")}
  const X0=0,Z0=0,X1=96,Z1=96,prepared={occupancy:propGrid(X1,Z1)},_S=new T.Vector3(),API={stats:{}};
  ${part("  const OW=Math.ceil(X1-X0),OH=Math.ceil(Z1-Z0),OCC=","  const busy=")}
  function* prescan(){
    ${part("  const root=new T.Group();root.name=\"streetscape\"","  let trees=0;")}
  }
  let steps=0;for(const _ of prescan())steps++;
  const occupied=[];
  for(let z=0;z<Z1;z++)for(let x=0;x<X1;x++)if(flags(x,z)&4)occupied.push(z*X1+x);
  return {occupied,n:API.stats.prescan,steps};
`);
function build(offset){
  const scene=new T.Scene(),G={scene},A={},R={};
  let reads=0;
  const moving=x=>{
    const root=new T.Group(),m=new T.SkinnedMesh(new T.BoxGeometry(.5,1.75,.44));
    m.getVertexPosition=(i,p)=>{reads++;return p.fromBufferAttribute(m.geometry.attributes.position,i);};
    root.add(m);root.position.set(x+offset,1,27);scene.add(root);
    return root;
  };
  if(offset!==null){
    G.P={obj:moving(4)};G.CATS=[{obj:moving(12)}];A.hikers=[{o:moving(20)}];
    G.npcs=[{obj:moving(28)}];G.buses=[{mesh:moving(36)}];A.traffic=[{o:moving(44)}];
  }
  const fixed=new T.Group();
  fixed.add(new T.Mesh(new T.BoxGeometry(1.5,1,.5)));
  fixed.position.set(67,.5,65);scene.add(fixed);
  const pole=new T.Mesh(new T.BoxGeometry(.5,2,.5));
  pole.position.set(58,1,44);scene.add(pole);
  return {...scan(T,G,A,R),reads};
}
const empty=build(null),a=build(0),b=build(4);
console.log("static, occupied, moved",[empty,a,b].map(r=>[r.n,r.reads,r.occupied.length]));
assert.equal(empty.n,2);
assert(empty.occupied.includes(65*96+67)&&empty.occupied.includes(44*96+58));
for(const r of [a,b]){
  assert.equal(r.reads,0,"moving characters are not street obstacles");
  assert.equal(r.n,empty.n);
  assert.deepEqual(r.occupied,empty.occupied);
}
// Once a group spans ten metres it must be visited child by child. Its
// remaining bounds are redundant, but later individual props still count.
for(const axis of ["x","z"]){
  let queries=0;
  const scene=new T.Scene(),group=new T.Group(),children=new T.Group();
  group.position.set(28,0,30);scene.add(group);
  const span=new T.Mesh(new T.BoxGeometry(1,1,1));
  span.scale[axis]=10;group.add(span);
  group.add(children);
  children.visible=false;
  for(let i=0;i<256;i++){
    const g=new T.BoxGeometry(.6,1.2,.5);
    g.computeBoundingBox=function(){queries++;T.BufferGeometry.prototype.computeBoundingBox.call(this);};
    children.add(new T.Mesh(g));
  }
  const post=new T.Mesh(new T.BoxGeometry(.7,2,.7));
  post.position.set(33,0,4);group.add(post);
  const result=scan(T,{scene},{},{});
  assert(result.occupied.includes(34*96+61),"later child skipped");
  assert.equal(queries,0,"unneeded group bounds on "+axis);
  // An instanced object's own bounds are different from its template.
  const scene2=new T.Scene(),small=new T.Group();
  small.position.set(12,0,32);scene2.add(small);
  const two=new T.InstancedMesh(new T.BoxGeometry(.5,1,.5),new T.MeshBasicMaterial(),2);
  two.setMatrixAt(0,new T.Matrix4().makeTranslation(3,0,5));
  two.setMatrixAt(1,new T.Matrix4().makeTranslation(5,0,5));
  small.add(two);small.rotation.y=Math.PI/2;
  const compact=scan(T,{scene:scene2},{},{});
  assert.equal(compact.n,1);assert(compact.occupied.includes(28*96+17));
}
console.log("PASS fixed furniture stays, player and passers-by leave no marks");

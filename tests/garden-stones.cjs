// node tests/garden-stones.cjs
// Preserve both the fallback mesh and the positions used by the detailed stone kit.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const s=fs.readFileSync(require.resolve("../garden.js"),"utf8");
function part(a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i);
  assert(i>0&&j>i,a);
  return s.slice(i,j);
}
const build=Function("T","root","gH","rr","points",`
  ${part("function propAttribute(","// A custom sign")}
  const M4=new T.Matrix4(),CC=new T.Color();
  ${part("const ROCKG=","if(POND){waterPoly")}
  for(const p of points)rock(...p);
  ${part("{const im=new T.InstancedMesh(ROCKG","G.scene.add(root);")}
`);
function rng(){let k=373;return ()=>((k=k*16807%2147483647)/2147483647);}
const gH=(x,z)=>.025*x+.6*z;
for(const n of [0,1,215,216,797,1535]){
  const points=Array.from({length:n},(_,i)=>[10-i/5,i/7,.3+i%13*.09,i%2?"#efca74":null,i%3===0?0:undefined]);
  const root=new T.Group(),rr=rng();
  build(T,root,gH,rng(),points);
  const im=root.getObjectByName("garden-rocks"),rows=im.userData.rocks;
  assert.equal(rows.length,n);assert.equal(im.count,n);
  if(!n)continue;
  const pose=new Float32Array(16*n),rgb=new Float32Array(3*n);
  for(const [i,[x,z,size,col,sink]] of points.entries()){
    const y=gH(x,z)-(sink??.12)*size;
    new T.Matrix4().makeRotationFromEuler(new T.Euler(rr()*.6,rr()*6.28,rr()*.6))
      .scale(new T.Vector3(size*(.9+rr()*.5),size*(.55+rr()*.3),size*(.8+rr()*.4)))
      .setPosition(x,y,z).toArray(pose,i*16);
    new T.Color(col||"#8d8a82").multiplyScalar(.85+rr()*.25).toArray(rgb,i*3);
    const q=rows[i];assert.deepEqual([q.x,q.y,q.z,q.s],[x,y,z,size]);
  }
  assert.deepEqual(im.instanceMatrix.array,pose);
  assert.deepEqual(im.instanceColor.array,rgb);
  assert(rows.every(q=>!q.m&&!q.c),"the detailed kit does not need copies of uploaded poses and colors");
}
console.log("PASS garden rock matrices, colors, page edges and replacement sites");

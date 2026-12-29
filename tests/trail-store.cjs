// node tests/trail-store.cjs
// Matrices share a single store even when the entrance filter removes non-contiguous rows.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../nature-kit.js"),"utf8");
const i=src.indexOf("K.cellInstancer="),j=src.indexOf("K.traceStreamSteps=",i);
assert(i>0&&j>i);
const K=Function("T","const K={};"+src.slice(i,j)+"return K;")(T);
let compared=0;
for(const [count,cap,radius] of [[8014,800,170],[10597,2000,300],[17,11,130]]){
  const data=new Float32Array(count*16),packed=[],individual=[],tmp=new T.Object3D();
  for(let i=0;i<count;i++){
    const x=(i%150)*7-525,z=Math.floor(i/150)*9-285,y=1+Math.cos(i)*50;
    const args=[x,y,z,i*.71,1+i%5,i%2?0:.98,.82,i*.035,-i*.08];
    tmp.position.set(x,y,z);tmp.rotation.set(args[7],args[3],args[8]);
    tmp.scale.set(...args.slice(4,7));tmp.updateMatrix();
    const ref=Float32Array.from(tmp.matrix.elements),m=K.mat(...args,data,i*16);
    assert.equal(typeof m,"number","a matrix per tree or rock");
    assert.equal(m,i*16);
    assert.deepEqual(data.subarray(m,m+16),ref);
    assert.deepEqual(K.mat(...args),ref);
    if(i%13===8)continue;
    const c=[i*.1,.38,i%15];
    packed.push({x,z,c:c.slice(),m});individual.push({x,z,c,m:ref});
  }
  const im=()=>{const a=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),cap);
    a.setColorAt(0,new T.Color());return a;};
  const a=im(),b=im(),u=K.cellInstancer(a,packed,radius,64,data),v=K.cellInstancer(b,individual,radius);
  const change=it=>it.c[1]=it.x*.5;
  for(let s=0;s<90;s++){
    if(s===51){u.recolor(change);v.recolor(change);}
    const x=s*15-610,z=Math.sin(s*.12)*90;
    assert.equal(u.fill(x,z),v.fill(x,z));
    assert.equal(a.count,b.count);compared+=a.count;
    for(const k of ["instanceMatrix","instanceColor"]){
      assert.deepEqual(a[k].array,b[k].array);
      assert.deepEqual(a[k].updateRanges,b[k].updateRanges);
      if(s%4===1){a[k].clearUpdateRanges();b[k].clearUpdateRanges();}
    }
  }
}
assert(compared>120000);
console.log("PASS packed trees, rocks, entrance gaps, old matrices and recolor",compared);

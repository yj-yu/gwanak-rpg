// node tests/pad-indices.cjs
// Preserve the source grid diagonals and the original draw order across cells.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const file=fs.readFileSync(require.resolve("../sports-pad.js"),"utf8");
const a=file.indexOf("    if(sparse){",file.indexOf("function gradeTerrain("));
const b=file.indexOf("    const H=new Float32Array(pos.count);",a);
assert(a>0&&b>a);
const build=Function("THREE","geo","nx","nz","sub","nearCell","weights","drops",
  "const sparse=true,cols=nx*sub;"+file.slice(a,b));
for(const [nx,nz,sub,limit] of [[4,3,2,8],[2,2,3,0],[1,1,3,1],[85,85,3,7200],[85,85,3,7225],[90,90,3,41]]){
  const cols=nx*sub,rows=nz*sub;
  const grid=new THREE.PlaneGeometry(10,10,cols,rows);
  const mask=Uint8Array.from({length:nx*nz},(_,i)=>i<limit&&i%5!==3?1:0);
  const w=new Float32Array(grid.attributes.position.count),drops=w.slice();
  if(nx>1){w[0]=1;drops[cols+sub+2]=.5;}
  const test=[0,1].map(()=>new THREE.BufferGeometry());
  const repeat=mask.slice();
  for(const [round,item] of test.entries()){
    const input=grid.index.array;
    item.setIndex(grid.index);
    const ref=[];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      if(!mask[j*nx+i])continue;
      let flat=true;
      const k=sub*(j*(cols+1)+i);
      for(let y=0;y<=sub;y++)for(let x=0;x<=sub;x++){
        const p=k+y*(cols+1)+x;
        if(w[p]||drops[p])flat=false;
      }
      if(flat){
        const east=k+sub,west=k+sub*(cols+1);
        ref.push(k,west,east,west,west+sub,east);
      }else for(let r=0;r<sub;r++){
        const first=((sub*j+r)*cols+sub*i)*6;
        ref.push(...input.subarray(first,first+sub*6));
      }
    }
    const expected=new THREE.BufferGeometry().setIndex(ref).index.array;
    const set=item.setIndex;
    item.setIndex=function(value){
      assert(!Array.isArray(value),"do not build an intermediate JavaScript index list");
      return set.call(this,value);
    };
    build(THREE,item,nx,nz,sub,repeat,w,drops);
    assert.deepEqual(item.index.array,expected);
    assert.deepEqual(repeat.map(n=>Number(n!==0)),mask);
    if(round===0)w.fill(.25);
  }
}
console.log("OK terrain indices: empty, flat, mixed, dropped stairs, remount, both index widths");

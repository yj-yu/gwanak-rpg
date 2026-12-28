// node tests/box-panels.cjs
// The placement and the corner order matter for trim textures, including
// doors without undersides and open-ended strips without either cap.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const env={THREE:require("../three.min.js")};
new Function("window",fs.readFileSync(require.resolve("../building-geometry.js"),"utf8"))(env);
const {boxPanels}=env.BuildingGeometry;
assert.equal(typeof boxPanels,"function");
const corners=[[1,0,-1],[1,0,1],[-1,0,1],[-1,0,-1],[1,1,-1],[1,1,1],[-1,1,1],[-1,1,-1]];
const order=[[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7],[7,4,5,6],[2,1,0,3]];
const normals=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];
const uv=[[0,0],[1,0],[1,1],[0,1]];
let seen=0;
function sample(count,w,h,d,r,nest=false){
  const q=[-21.5,135.25],y=37.125,c=Math.cos(r),s=Math.sin(r),faces=[];
  function put(a,...p){a.push(p);}
  let made=0;
  boxPanels(faces,q,y,w,h,d,r,count,put,n=>{
    if(nest&&!made)sample(4,.1,1,7,-.5);
    made++;
    return (x,y,z,u,v)=>[x,y,z,...n,u,v];
  });
  assert.equal(made,count);
  assert.equal(faces.length,count);
  faces.forEach((face,i)=>{
    const [nx,ny,nz]=normals[i];
    assert.equal(face.length,4);
    face.forEach((row,j)=>{
      const [a,b,e]=corners[order[i][j]],x=a*w/2,z=e*d/2;
      assert.deepEqual(row,[q[0]+x*c-z*s,y+b*h,q[1]+x*s+z*c,nx*c-nz*s,ny,nx*s+nz*c,...uv[j]]);
      seen++;
    });
  });
}
for(const n of [4,5,6])for(const a of [0,-1.17,Math.PI/2,Math.PI]){
  sample(n,12.25,4.75,.15,a,true);
  sample(n,.125,.0625,33,a);
}
console.log("PASS",seen,"corners with trim UVs and rotated normals");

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

// The tiled halls use distance along a wall. The museum also maps its soffit
// from world coordinates, with the diagonal through the original first corner.
const G=env.BuildingGeometry;
assert.equal(typeof G.tiledBox,"function");
for(const angle of [0,Math.PI/3,-2.022])for(const cap of [false,true]){
  const q=[72.5,-84.25],c=Math.cos(angle),s=Math.sin(angle),width=12.5,depth=9.25,height=4.5;
  const out=G.acc(),want=G.acc(),T=cap?4.8:4,shadow=cap ? .9 : .88;
  if(cap)G.tiledBox(out,q,100,width,height,depth,angle,.75,true,T,shadow);
  else G.tiledBox(out,q,100,width,height,depth,angle,.75);
  const refs=order.slice(0,5);
  if(cap)refs.push([3,2,1,0]);
  refs.forEach((ids,i)=>{
    const [a,b,d]=normals[i];
    G.quad(want,...ids.map(k=>{
      const [u,v,r]=corners[k],lx=u*width/2,lz=r*depth/2;
      const x=q[0]+lx*c-lz*s,y=100+v*height,z=q[1]+lx*s+lz*c;
      return [x,y,z,a*c-d*s,b,a*s+d*c,(b?x:lx+lz)/T,(b?z:y)/T,.75*(b>0?1:shadow)];
    }));
  });
  assert.deepEqual(out,want);
}
console.log("PASS tiled side, top and underside UVs with original indices");

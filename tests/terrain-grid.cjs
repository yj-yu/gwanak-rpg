// node tests/terrain-grid.cjs
// The full grid is needed during startup and again after the road cut.
// Every triangle and UV must agree with Three's rotated, translated plane.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const w={};
new Function("window","location","THREE",fs.readFileSync(require.resolve("../pond-terrain.js"),"utf8"))(w,{search:"?lm=0"},T);
const {bounds,hm}=require("../campus.json");
const [x0,z0,x1,z1]=bounds;
function test(cols,rows,sub,left,top){
  const sx=(x1-x0)/(hm.n-1)/sub,sz=(z1-z0)/(hm.n-1)/sub;
  const old=new T.PlaneGeometry(cols*sx,rows*sz,cols,rows);
  old.rotateX(-Math.PI/2);old.translate(left+cols*sx/2,0,top+rows*sz/2);
  const geo=w.PondTerrain.grid(bounds,left,top,sx,sz,cols,rows);
  assert.equal(geo.type,old.type);
  assert.deepEqual(geo.parameters,old.parameters);
  assert.deepEqual(geo.index.array,old.index.array);
  const {position:p,uv}=old.attributes;
  for(let k=0;k<p.count;k++)uv.setXY(k,(p.getX(k)-x0)/(x1-x0),1-(p.getZ(k)-z0)/(z1-z0));
  for(const g of [geo,old]){
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setY(i,25+Math.sin(pos.getX(i))+Math.cos(pos.getZ(i))*.15);
    g.computeVertexNormals();g.computeBoundingSphere();
  }
  for(const key of ["position","uv","normal"])assert.deepEqual(geo.attributes[key].array,old.attributes[key].array,key);
  assert.deepEqual(geo.boundingSphere,old.boundingSphere);
}
test(16,12,9,22,17);
test(126,177,8,-212.24,-390.63);
test(122,48,18,131.18,932.17);
test(168,112,24,76.3,144.6);
test(254,256,11,x0,z0);
test(255,255,17,230,130);
test(256,256,13,80.11,-120.1);
console.log("PASS exact positions, normals, UVs, indices and bounds on both index widths");
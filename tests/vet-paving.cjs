// node tests/vet-paving.cjs
// Isolate the actual hospital grid and shared, immediate-mode facade writer.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(path.resolve(__dirname,"..",f),"utf8");
const target={};new Function("window",read("building-geometry.js"))(target);
const {acc,quad}=target.BuildingGeometry,south=read("south-street-exteriors.js"),zone=read("zone-south.js");
const source=south.slice(south.indexOf("function hospitalPaving("),south.indexOf("function centralVetHospital("));
const {pave,TR,trimUV}=new Function("quad",[
  zone.match(/^const TR=.+/m)[0],zone.match(/^function trimUV.+/m)[0],
  source,"return {pave:hospitalPaving,TR,trimUV};"
].join("\n"))(quad);
// Fine rows at both ends, coarser in the middle. Check both tile seams
// around the white footway stripe, the camber and the width change.
const line=[[0,0,0,4.4],[1,0,0,4.4],[2,0,0,4.4],[5,0,0,4.4],[6,0,0,3.6]];
const surface=(x,z)=>40+.02*x*x+.03*Math.abs(z)+.1*Math.cos(x+z);
const out=acc();out.u1=[];let calls=0;
pave(out,line,3,(x,z)=>{calls++;return surface(x,z);});
const quads=3*4*24+2*14;
assert.equal(calls,3*5*25+3*15);
assert.equal(out.indices.length,6*quads);
assert.equal(out.p.length,12*quads);
assert.equal(out.u1.length,8*quads);
const colors=new Set();
for(let i=0;i<quads;i++){
  const [x,,z]=out.p.slice(i*12,i*12+3);
  const l=Math.round(12*(z/4.4+1)),foot=x>=1&&x<2&&l>=18;
  const tile=x>=5?TR.LG:foot&&l===18?TR.W:foot&&l<23?TR.BE:l===0||l===23?TR.LG:TR.RF;
  colors.add(tile);
  for(let k=0;k<4;k++){
    const a=(i*4+k)*3,t=(i*4+k)*2,[X,Y,Z]=out.p.slice(a,a+3);
    assert(Math.abs(Y-surface(X,Z)-.08)<1e-9);
    assert.deepEqual(out.u.slice(t,t+2),trimUV(tile,k===1||k===2?1:0,k>1?1:0));
    assert.deepEqual(out.n.slice(a,a+3),[0,1,0]);
  }
}
assert.equal(colors.size,4);
console.log("PASS: hospital driveway",calls,"height samples for",quads*4,"pavement corners");

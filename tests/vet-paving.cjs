// node tests/vet-paving.cjs
// Isolate the actual hospital grid and shared, immediate-mode facade writer.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(path.resolve(__dirname,"..",f),"utf8");
const target={};new Function("window",read("building-geometry.js"))(target);
const {acc,quad}=target.BuildingGeometry,south=read("south-street-exteriors.js"),zone=read("zone-south.js");
const source=south.slice(south.indexOf("function* hospitalPaving("),south.indexOf("function* centralVetHospital("));
const {pave,TR,trimUV,foyerEdges,foyerStops}=new Function("quad","window",[
  zone.match(/^const TR=.+/m)[0],zone.match(/^function trimUV.+/m)[0],
  source,"return {pave:hospitalPaving,TR,trimUV,foyerEdges,foyerStops};"
].join("\n"))(quad,target);
// Fine rows at both ends, coarser in the middle. Check both tile seams
// around the white footway stripe, the camber and the width change.
const line=[[0,0,0,4.4],[1,0,0,4.4],[2,0,0,4.4],[37,0,0,4.4],[38,0,0,3.6]];
const surface=(x,z)=>40+.02*x*x+.03*Math.abs(z)+.1*Math.cos(x+z);
const out=acc();out.u1=[];let calls=0;
let slices=0,sampled=0;
for(const _ of pave(out,line,3,(x,z)=>{calls++;return surface(x,z);})){
  assert(calls-sampled<=17*19);slices++;sampled=calls;
}
assert(slices>=4&&sampled===calls);
const rows=4+4+18+16+3,quads=rows*18;
assert.equal(calls,(rows+1)*19);
const advance=i=>out.p[i*18*12];
assert(advance(9)-advance(8)<.47,"break of slope under the rising lane");
assert(advance(27)-advance(26)>1.5,"long straight uses wider spans");
for(let row=1;row<rows;row++)for(let col=0;col<18;col++){
  const j=(row*18+col)*12,k=j-18*12;
  assert.deepEqual(out.p.slice(j,j+6),out.p.slice(k+9,k+12).concat(out.p.slice(k+6,k+9)),"matching edges across the full width");
}
assert.equal(out.indices.length,6*quads);
assert.equal(out.p.length,12*quads);
assert.equal(out.u1.length,8*quads);
const colors=new Set();
for(let i=0;i<quads;i++){
  const [x,,z]=out.p.slice(i*12,i*12+3);
  const l=Math.round(12*(z/4.4+1)),foot=x>=1&&x<2&&l>=18;
  const tile=x>=37?TR.LG:foot&&l===18?TR.W:foot&&l<23?TR.BE:l===0||l===23?TR.LG:TR.RF;
  colors.add(tile);
  for(let k=0;k<4;k++){
    const a=(i*4+k)*3,t=(i*4+k)*2,[X,Y,Z]=out.p.slice(a,a+3);
    assert(Math.abs(Y-surface(X,Z)-.08)<1e-9);
    assert.deepEqual(out.u.slice(t,t+2),trimUV(tile,k===1||k===2?1:0,k>1?1:0));
    assert.deepEqual(out.n.slice(a,a+3),[0,1,0]);
  }
}
assert.equal(colors.size,4);
// Rotate walk and collision into the actual vestibule's coordinate system.
const {p}=require("../campus.json").b.find(b=>b.wingOf==="80");
const [x,z]=p[10],[X,Z]=p[11],w=Math.hypot(X-x,Z-z),nx=(Z-z)/w,nz=(x-X)/w;
const mid=[(X+x)/2,(Z+z)/2],at=(u,d)=>[mid[0]+u*nz+d*nx,mid[1]-u*nx+d*nz];
const blocks=()=>foyerStops(foyerEdges,mid,[nx,nz]);
const stop=blocks();
for(const [side,end] of foyerEdges){
  assert(stop(...at(side,.25)));
  assert(stop(...at(side,end-.04)));
  assert(!stop(...at(side,end+.25)));
  assert(!stop(...at(side-.44,1)));
  const [a,b]=at(side,1),player={x:a,z:b};target.__g={P:player};
  const leave=blocks();
  assert(!leave(a,b),"an old save can leave the rail");
  [player.x,player.z]=at(0,2);
  assert(leave(a,b),"the rail is solid after leaving");
}
for(let t=0;t<=100;t++){
  assert(!stop(...at(-1.65+3.3*t/100,.64),.25),"sliding doors stay clear");
  const path=target.BuildingGeometry.hospitalAccess.foyer;
  for(let i=path.length-3;i<path.length;i++){
    const a=path[i-1],b=path[i];
    assert(!stop(a[0]+(b[0]-a[0])*t/100,a[1]+(b[1]-a[1])*t/100,.8));
  }
}
console.log("PASS: hospital driveway",calls,"height samples for",quads*4,"pavement corners");

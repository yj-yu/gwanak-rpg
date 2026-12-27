// node tests/pavement-heights.cjs
// Repeated faces share coordinates. Close samples on either side of a seam must stay distinct.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=code.indexOf("function* fitPavement("),b=code.indexOf("// Road widths and corner radii",a);
assert(a>0&&b>a);
const load=Function(`
const GP={widthSegments:6,heightSegments:6},X0=-3,Z0=-3,X1=3,Z1=3,gm={children:[],getObjectByName(){}};
const practice=null,researchGarage=null,garage917=null,courts=null,stadium=null,falls=null,pond=null,formerPool=null;
const sections=null,terrace=null,PCELL=new Uint8Array(36).fill(1),PN=3,vertexArrays=m=>[[m.p,3]];
`+code.slice(a,b)+"return fitPavement;");
const fit=load(),triangle=[[-.625,.125],[.5,.375],[.125,.9375]];
function repeat(n,base,slope){
  let reads=0;
  const terrain=(x,z)=>{reads++;return base+x*slope+z*.25;};
  const mesh={p:[],i:[]};
  for(let i=0;i<n;i++)for(const [x,z] of triangle){mesh.i.push(mesh.p.length/3);mesh.p.push(x,base+x*slope+z*.25+.02,z);}
  const prev=mesh.p.slice();
  for(const _ of fit(mesh,mesh.i.length,terrain)){}
  assert.deepEqual(mesh.p,prev);assert.deepEqual(mesh.i,Array.from({length:n*3},(_,j)=>j));
  assert(reads>0);
  return reads;
}
const once=repeat(1,3,.0625),many=repeat(144,42,.5);
assert.equal(repeat(1,8,.25),once);
const seen=new Set(),seam=(x,z)=>{seen.add(x);return x<0?1:2;};
const p=[],i=[];
for(const x of [-.00001,0,.00001,.0000100000001]){
  for(const z of [.125,.25,.375]){i.push(p.length/3);p.push(x,x<0?1:2,z);}
}
for(const _ of fit({p,i},i.length,seam)){}
for(const x of [-.00001,0,.00001,.0000100000001])assert(seen.has(x),"merged near "+x);
assert(many<once*24,"same sample read repeatedly: "+many+" for "+once);
console.log("PASS duplicated pavement, exact seam neighbours and independent height functions",once,many);
// A tree bed on a fold needs the same fit as the curb. The wall between
// the two ranges is not pavement and must stay intact.
const points=[.01,0,.01,.99,0,.01,.01,0,.99];
const mound=(x,z)=>x>.2&&x<.8&&z>.2&&z<.8?.35:0;
function piecewise(resume){
  const p=[...points,...points,...points],i=[0,1,2,3,4,5,6,7,8],mesh={p,i};
  for(const _ of fit(mesh,3,mound,.024,0,resume)){}
  assert.deepEqual(p.slice(0,27),[...points,...points,...points]);
  const wall=mesh.i.indexOf(3);
  assert(wall>3);
  assert.deepEqual(mesh.i.slice(wall,wall+3),[3,4,5]);
  const resolved=mesh.i.map(i=>p.slice(i*3,i*3+3));
  if(resume===undefined){
    assert.deepEqual(mesh.i.slice(wall+3),[6,7,8]);
  }else{
    assert.deepEqual(resolved.slice(wall+3),resolved.slice(0,wall));
  }
}
piecewise();
piecewise(6);
console.log("PASS fit a paving tail without subdividing a vertical wall");

// node tests/pavement-heights.cjs
// Repeated faces share coordinates. Close samples on either side of a seam must stay distinct.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=code.indexOf("function* fitPavement("),b=code.indexOf("// Road widths and corner radii",a);
assert(a>0&&b>a);
const load=Function("record",`
const GP={widthSegments:6,heightSegments:6},X0=-3,Z0=-3,X1=3,Z1=3,gm={children:[],getObjectByName(){}};
const practice=null,researchGarage=null,garage917=null,courts=null,stadium=null,falls=null,pond=null,formerPool=null;
const sections=null,terrace=null,PCELL=new Uint8Array(36).fill(1),PN=3,vertexArrays=m=>[[m.p,3]];
`+code.slice(a,b).replace("let previous=poly[","if(record)record(left,right);let previous=poly[")+"return fitPavement;");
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

// Folding the same slope repeatedly should need storage for the active
// recursion path only. The two children must never alias a live parent.
function folds(repeats){
  const work=new Set(),mesh={i:[],p:[]};
  let splits=0;
  const run=load((l,r)=>{assert.notEqual(l,r);work.add(l);work.add(r);splits++;});
  for(let f=0;f<repeats;f++){
    const n=mesh.p.length/3;mesh.i.push(n,n+1,n+2);mesh.p.push(...points);
  }
  for(const _ of run(mesh,mesh.i.length,mound)){}
  assert(splits>repeats);
  const size=mesh.i.length/repeats;
  assert(size>6&&size%3===0);
  const positions=mesh.i.map(v=>mesh.p.slice(v*3,v*3+3));
  const first=positions.slice(0,size);
  let area=0;
  for(let j=0;j<size;j+=3){
    const [[x,,z],[x1,,z1],[x2,,z2]]=first.slice(j,j+3);
    area+=(x1-x)*(z2-z)-(x2-x)*(z1-z);
  }
  assert(Math.abs(area-.98*.98)<1e-8,"lost triangle area");
  for(let j=size;j<positions.length;j+=size)assert.deepEqual(positions.slice(j,j+size),first);
  return work.size;
}
const single=folds(1);
assert(single>0);
assert.equal(folds(100),single,"split buffers grew with face count");
console.log("PASS bounded split buffers",single);

// An entrance apron is appended after the main road has already been
// fitted and clipped. Keep a large original prefix, even across yields.
function append(withWall){
  const prefix=Array.from({length:90000},(_,k)=>k%3);
  const p=[...points,...points,...points,...points],i=prefix.concat(3,4,5,6,7,8,9,10,11),mesh={p,i};
  const start=prefix.length;
  const expected={p:p.slice(),i:i.slice(start)};
  for(const _ of fit(expected,withWall?3:9,mound,.024,0,withWall?6:9)){}
  let steps=0;
  for(const _ of fit(mesh,start+(withWall?3:9),mound,.024,start,start+(withWall?6:9)))steps++;
  assert(steps>0);
  assert.deepEqual(mesh.p,expected.p);
  assert.deepEqual(mesh.i.slice(0,start),prefix);
  assert.deepEqual(mesh.i.slice(start),expected.i);
  assert(mesh.i===i,"copied an entire road to append an apron");
  const all=i.slice();
  for(const _ of fit(mesh,i.length,mound,.024,i.length)){}
  assert(mesh.i===i);
  assert.deepEqual(mesh.i,all);
}
append(false);append(true);
console.log("PASS untouched apron prefix and optional wall");

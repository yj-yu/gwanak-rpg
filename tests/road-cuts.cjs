// node tests/road-cuts.cjs
// A mapped wall crosses four bins. Clip each face once per wall triangle,
// including identical faces in the next road mesh. Preserve lane attributes.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
function extract(name){
  const a=code.indexOf(name),b=code.indexOf("\n}\n",a)+3;
  assert(a>=0&&b>a);
  return code.slice(a,b);
}
const wall={p:[[19,19],[21,19],[21,21],[19,21]],bb:[19,19,21,21]};
const passage={p:[[60,2],[72,2],[72,7],[60,7]],bb:[60,2,72,7]};
const G={B:[wall,passage],buildingAt(x,z){return this.B.find(b=>x>b.bb[0]&&z>b.bb[1]&&x<b.bb[2]&&z<b.bb[3]);}};
const roadMask=require("./road-mask.cjs")(80,48);
const mask=roadMask.inspect().fill(1),D={r:[{t:"road",p:[[61,4],[71,4]]}]};
let sets=0,tests=0;
class Meter extends Set{constructor(...a){super(...a);sets++;}}
const clip=Function("T","G","D","RAS","Set","visit",`
 const CAR=/road/,X0=0,Z0=0,RW_=80,RH_=48;
 const vertexArrays=m=>[[m.p,3],[m.u,2]];
 ${extract("function subtractFootprint(").replace("cutVertex){","cutVertex){visit();")}
 ${extract("function* trimAtBuildings(")}
 return trimAtBuildings;`)(T,G,D,roadMask,Meter,()=>tests++);
function make(n){
  const mesh={p:[],u:[],i:[]};
  function square(x,z,size){
    const j=mesh.p.length/3;
    for(const [a,b] of [[x,z],[x+size,z],[x+size,z+size],[x,z+size]]){
      mesh.p.push(a,2*a+b,b);mesh.u.push(a*2,b/2);
    }
    mesh.i.push(j,j+1,j+2,j+2,j+3,j);
  }
  for(let j=0;j<n;j++){
    square(18,18,4); // 12 square metres remain
    square(19.2,19.2,1); // entirely under the wall
    square(61,3,3); // mapped through road
    square(41,8,1); // empty bin
  }
  return mesh;
}
function area(m){
  let area=0;
  assert.equal(m.p.length/3,m.u.length/2);
  for(let j=0;j<m.i.length;j+=3){
    const [a,b,c]=m.i.slice(j,j+3).map(i=>{
      assert(i>=0&&i<m.p.length/3);
      const [x,y,z]=m.p.slice(i*3,i*3+3);
      assert(Math.abs(y-2*x-z)<1e-9);
      assert.equal(m.u[2*i],x*2);assert.equal(m.u[2*i+1],z/2);
      return [x,z];
    });
    area+=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
  }
  return area;
}
const count=64,first=make(count),second=make(count);
const initial=first.i;
const pauses=[...clip([first,second])];
assert(pauses.length>=6);
assert.deepEqual(first,second);
assert(Math.abs(area(first)-22*count)<1e-7);
assert.equal(mask[19*80+19],0);
assert.equal(mask[4*80+65],1);
assert(tests>0&&tests<32*count,"visited duplicate bins: "+tests);
assert(sets<5,"allocated a Set per overlapping face: "+sets);
assert(first.i===initial,"copied all road indices for local cuts");
// An entire deletion and an unchanged run after a growing cut exercise
// backward insertion across more than one scheduling slice.
const vanishes=make(1);vanishes.i=vanishes.i.slice(6,12);
const long=make(1);
for(let j=0;j<10000;j++)long.i.push(12,13,14);
const tail=long.i.slice(-30000),target=long.i;
const spare={p:[],i:[],u:[]};
const original=make(1);original.i=original.i.slice(-6);
const unchanged=original.i;
for(const _ of clip([vanishes,long,spare,original])){}
assert.equal(vanishes.i.length,0);assert.equal(spare.i.length,0);
assert.equal(original.i,unchanged);
assert(long.i===target);
assert.deepEqual(long.i.slice(-30000),tail);
assert.deepEqual(long.i.slice(0,-30000),first.i.slice(0,first.i.length/count).map(i=>i<16?i:i-(count-1)*16));
console.log("PASS building cuts, through roads, empty bins and in-place indices",sets,tests);

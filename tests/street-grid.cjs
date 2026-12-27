// node tests/street-grid.cjs
// Use the game's path raster and the public delayed placement API.
// Skip model setup, lighting and the GPU. Compare every flag with a flat map.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),D=require("../campus.json");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const source=read("streetscape.js"),game=read("index.html");
function part(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);return src.slice(i,j);
}
const w={};new Function("window",read("road-survey.js"))(w);
w.CampusWalkways={width:new Function("window",part(game,"const walkwayWidths=","const walkwaySurface=")+"\nreturn walkwayWidth;")(w)};
const [x0,z0,x1,z1]=D.bounds,width=Math.ceil(x1-x0),height=Math.ceil(z1-z0);
const dense=new Uint8Array(width*height);
function build(flat){
  const reference={
    mark(x,z,bits){dense[z*width+x]|=bits;},
    read(x,z){return dense[z*width+x];}
  };
  const grid=part(source,"// Paths, signs","  const detailed=window.StreetProps");
  const begin=part(source,"  /* 공간 해시","  /* 물(");
  const access=part(source,"  const notRoad=","  Object.assign(API,{doors");
  const tail=part(source,"  yield* CampusCars.placeSteps(","/* 기다리기:");
  const js=`${grid}
  }
  const prepared={};
  for(const _ of prepareStatic(D,prepared)){}
  function* place(){
    const [X0,Z0,X1,Z1]=D.bounds,ST={},root={},cars=[],LOW=true,FAR_C=0;
    const CampusCars={*placeSteps(){}},API={},R={isRoad:()=>false,isCrosswalk:()=>false};
    const G={buildingAt:()=>false},inWater=()=>false,gnd=()=>0;
    ${begin}
    ${access}
    Object.assign(out,{api:API,mark,busy,onPath,grid:prepared.occupancy});
    ${tail}
    for(const _ of place()){}
    return out;`;
  return new Function("D","window","out","reference",flat?js.replace("propGrid(OW,OH)","reference"):js)(D,
    w,{},reference);
}
const now=build(false);
// The real consumers call use() and ok() only after the generator has finished.
const site=[160.75,392.5];
now.api.use(...site,.4);
assert(!now.api.ok(...site,.4,{door:true,path:true,free:true}));
const ref=build(true);
assert.equal(ref.grid.read(1,1),dense[width+1]);
assert.equal(ref.grid.bytes,undefined);
ref.api.use(...site,.4);
let picks=0;
for(let i=0;i<4200;i++){
  const x=x0+((i*37+9)%width)+.2,z=z0+((i*83+33)%height)+.7;
  const r=[.18,.8,1.2,2.6][i%4],bits=1<<(i%5);
  assert.equal(now.api.ok(x,z,r),ref.api.ok(x,z,r));
  if(i%2)for(const f of [now,ref])f.mark(x,z,r,bits);
  if(i%3===0)for(const f of [now,ref])f.api.use(x,z,r);
  assert.equal(now.busy(x,z,r,bits),ref.busy(x,z,r,bits));
  assert.equal(now.onPath(x,z),ref.onPath(x,z));picks++;
}
for(const p of [[x0-3,z0],[x0,z1+4],[x1-1,z1-1]]){
  now.api.use(...p,1.5);ref.api.use(...p,1.5);assert(!now.api.ok(...p,.4));
}
let diff=0;
for(let z=0;z<height;z++)for(let x=0;x<width;x++)if(now.grid.read(x,z)!==dense[z*width+x])diff++;
assert.equal(diff,0);
assert(now.grid.bytes<dense.length/2);
console.log("PASS: delayed placement",{picks,diff,dense:dense.length,tiles:now.grid.bytes});

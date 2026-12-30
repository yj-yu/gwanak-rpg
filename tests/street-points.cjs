// node tests/street-points.cjs
// Replay both kerbs of each crossing. A new row must see older rows but
// cannot reject its own raised dots when placing the two inner strips.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const take=(a,b)=>{
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);return src.slice(i,j);
};
const near=take("const near=","const ST=API.stats");
const tactile=take("  function* tactile(){","  /* ── 노면에 맞추기");
const rows=[];
for(let n=0;n<200;n++){
  const x=n%20*16-160,z=Math.floor(n/20)*18-90;
  rows.push({x,z,width:3.6,dir:[1,0],banks:[[x,z-4],[x,z+4]]});
}
const out=[],stats=vm.runInNewContext(`
  let copies=0;const original=Array.prototype.slice;
  Array.prototype.slice=function(...args){copies+=this.length;return original.apply(this,args);};
  const window={},G={buildingAt:()=>false},R={isRoad:()=>false,isSidewalk:()=>true},shut=()=>false;
  function flush(id,x,z,yaw,rx,rz,kind,o){out.push({id,x,z,grp:o.grp});}
  ${near}
  ${tactile}
  for(const _ of tactile()){}
  copies;
`,{CW:rows.concat(rows),out});
assert.equal(out.length,rows.length*2*5);
for(let i=0;i<out.length;i+=5){
  const group=out.slice(i,i+5);
  assert.deepEqual(group.map(p=>p.id),Array(3).fill("tactile-dot4").concat(["tactile-line4","tactile-line4"]));
  assert(group.every(p=>p.grp&&p.grp===group[0].grp));
  assert.equal(group[1].x,rows[Math.floor(i/10)].x);
}
console.log("kerbs",rows.length*2,"tiles",out.length,"entries given to slice",stats);
assert.equal(stats,0,"do not duplicate every earlier row at each landing");

// Distances are strict. Check both signs of a cell boundary and prefixes
// including several later points in the same cell.
const grid=Function(near+"return streetPoints;")();
for(const size of [2,8,16]){
  const points=grid(size),ref=[];
  for(let i=0;i<64;i++){
    const p=[i%8*size-3*size-.5,Math.floor(i/8)*size-4*size];
    points.add(...p);ref.push(p);
  }
  assert.equal(points.length,ref.length);
  for(const [a,b] of ref)for(const x of [a,a+1,a+size*.55])
    for(const d of [.75,1,1.1,3,9,15])for(const end of [0,13,49,64]){
      const found=ref.some(([u,v],i)=>i<end&&(u-x)**2+(v-b)**2<d*d);
      assert.equal(points.near(x,b,d,end),found);
      if(end===64)assert.equal(points.near(x,b,d),found);
    }
}

// Sample the real display path. Exactly three samples are insufficient.
// A turn must carry the distance to the next point into the new segment.
const walkSource=take("  let walks=null;","  function* paths(){");
{
  const way={t:"footway",p:[[0,0],[6,0]]};
  const D={r:[way,{...way,displayPath:[[0,0],[3,0],[3,5]]},{...way,tu:true,displayPath:[[0,0],[40,0]]}]};
  const load=Function("window","D",walkSource+"return loadWalks;")({},D);
  const it=load();
  for(const _ of D.r)assert.equal(it.next().done,false);
  const {value:routes,done}=it.next();
  assert(done);assert.equal(routes.length,1);
  assert.deepEqual(routes[0].P,[0,0,1,0, 2,0,1,0, 3,1,0,1, 3,3,0,1]);
  assert.equal(routes[0].w,2.4);
  assert.equal(load().next().value,routes,"reuse the same path for lighting");
}

// The route passes an existing zone light at x=6 and a street light at 60.
// Folded matrices are available via a read-only view, including negative x.
function walk(useView,park){
  const a=new Float32Array(16*220);a[12]=6;a[14]=1.42;
  for(let i=1;i<220;i++)a[i*16+12]=-100-i;
  let reads=0,views=0;
  const M={get array(){reads++;return a;}};
  const mem=useView?{batchView(m){assert.equal(m,M);views++;return a;}}:null;
  const places=[];
  Function("window","za","visit","park",`
    const G={scene:{getObjectByName:()=>za}},S={lamps:[{x:60,z:0}]},D={a:park?[{n:"버들골",p:park}]:[]};
    const R={isRoad:()=>false,isCrosswalk:()=>false},plaza=()=>false,inCampus=()=>true,free=()=>true;
    const yawOf=Math.atan2,H=()=>0,stand=(id,x,y)=>visit([id,x,y]);
    D.r=[{t:"footway",p:[[0,0],[130,0]]}];
    ${walkSource}
    ${take("const pip=","const near=")}
    ${near}
    ${take("  function* paths(){","  /* ── 9.")}
    for(const _ of paths()){}
  `)({MemDiet:mem,CampusWalkways:{width:()=>2}},{instanceMatrix:M,count:220},p=>places.push(p),park);
  return {reads,views,places};
}
const plain=walk(false),folded=walk(true);
console.log("path",plain.places.map(p=>p[1]),"reads",plain.reads,folded.reads,"views",folded.views);
assert.deepEqual(plain.places.map(p=>p[1]),[22,76,102,128]);
assert.deepEqual(plain.places,folded.places);
assert.equal(plain.reads,1);
assert.equal(folded.reads,0);
assert.equal(folded.views,1);
const nearPark=walk(true,[[43,-1],[67,-1],[67,3],[43,3]]);
assert.deepEqual(nearPark.places.map(p=>p[1]),[22,32,42,52,66,76,102,128]);
assert.deepEqual(nearPark.places.filter(p=>p[0]==="lamp-bollard").map(p=>p[1]),[32,42,52,66,76]);
let coordReads=0;
const far=[[43,31],[67,31],[67,35],[43,35]].map(p=>new Proxy(p,{
  get(a,k){if(k==="0"||k==="1")coordReads++;return a[k];}
}));
assert.deepEqual(walk(true,far).places,plain.places);
console.log("distant park",coordReads);
assert(coordReads>0&&coordReads<=far.length*4,"avoid reading distant park vertices at each step");

const crossing=take("  const nearCW=","  // 인도 줄 위의 점");
const nearby=Function("Math","CW",near+crossing+"return nearCW;");
let hypot=0;
const math=Object.create(Math);
math.hypot=(x,z)=>{hypot++;return Math.hypot(x,z);};
const marks=rows.map((p,i)=>({x:p.x,z:p.z,length:(i%6+1)*3.75}));
marks.push({x:12,z:-.125,length:91});
const probe=nearby(math,marks);
function verify(x,z,d){
  const expected=marks.some(p=>Math.hypot(p.x-x,p.z-z)<d+p.length/2);
  assert.equal(probe(x,z,d),expected,[x,z,d].join(","));
}
for(const p of marks)for(const d of [3,5,8,14.5]){
  const r=d+p.length/2;
  verify(p.x,p.z+r,d);verify(p.x-r,p.z,d);
  verify(p.x,p.z-r+1e-8,d);verify(p.x+r+1e-8,p.z,d);
}
for(const v of [-32,-16,0,16,32])for(const e of [-.00001,0,.00001]){
  verify(v+e,v-e,7);verify(800+v,v+e,4);
}
assert.equal(nearby(math,[])(0,0,4),false);
const isolated=nearby(math,[{x:0,z:-32,length:40}]);
assert(isolated(0,-8.0000001,4));assert(!isolated(0,-8,4));
assert(nearby(math,[{x:0,z:0,length:Infinity}])(100,-1234,2));
assert(!isolated(0,1e20,4));
assert(isolated(0,1e20,1e22));
console.log("crossing distance calculations",hypot);
assert(hypot<30000,"do not check every distant crossing");

// Keep the nine metre clearance for transformers without searching every entrance.
const doorsInit=take("    const tr=[],","    const area=");
const doorClause=take("ra.dist-ra.half<-3||","||plaza(x,z)").slice("ra.dist-ra.half<-3||".length);
const makeDoor=Function("Math","S",near+doorsInit+"return (x,z)=>"+doorClause+";");
const single=makeDoor(math,{doors:[{x:0,z:-16}]});
assert(!single(0,-7));assert(single(0,-7.00000001));
assert(!makeDoor(math,null)(0,0));
const checkDoor=makeDoor(math,{doors:marks});
hypot=0;
for(const q of marks)for(const d of [-12,-9,-8.999999,0,8.999999,9,15]){
  const x=q.x+3,z=q.z+d;
  assert.equal(checkDoor(x,z),marks.some(p=>Math.hypot(p.x-x,p.z-z)<9));
}
console.log("entrance distance calculations",hypot);
assert(hypot<5000,"skip doors outside the nearby band");

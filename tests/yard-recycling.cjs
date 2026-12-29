// node tests/yard-recycling.cjs
// Hand off the real street layer to the yard kit. Only visible recycling
// sets strictly closer than 14 m should turn a replacement into a single bin.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const read=name=>fs.readFileSync(require.resolve("../"+name),"utf8");
const kit=read("kit.js"),src=read("kit-yard.js");
const a=kit.indexOf("  cell(i){"),b=kit.indexOf("  drop(i){",a);
const c=src.indexOf("function* swapStreet()"),d=src.indexOf('done("street",n);',c);
assert(a>0&&b>a&&c>0&&d>c);
const cell=Function("CELL","return ({"+kit.slice(a,b)+"}).cell;")(+kit.match(/const CELL=(\d+)/)[1]);
const build=Function("window","Kit","seat","SET","flip","done","yawOf",`
 const {floor,hypot}=Math,key=(x,z)=>x*8192+z,H=()=>0,veil=()=>{};
 ${src.slice(c,d)} done("street",n);}
 return swapStreet();`);
const F={ball:[],n:0,lim:[],part:[],home:[],idx:new Map([["sort-gen",1]]),cells:new Map()};
let reads=0;
const visible=[];
F.on=new Proxy(visible,{get(t,k){reads++;return t[k];}});
function put(x,z,v=1,part=1){
  const i=F.n++;F.ball.push(x,0,z,.4);F.part.push(part);visible.push(v);cell.call(F,i);
}
for(let i=0;i<1500;i++)put(400+i,500,1,i%4);
put(-40.1,-39.9);
put(40.1,40.1);
put(0,14);
put(40,-40,0);
put(39,-41,1,3);
const points=[[-39.9,-40.1],[39.9,39.9],[0,0],[0,.001],[40,-40],[99,0]];
function replay(){
  const calls=[],layers={bins:{items:points.map(([x,z])=>({x,z}))}};
  const w={Streetscape:{ready:true,layers}},set={bin:()=>calls.push(1),sort:()=>calls.push(3)};
  const gen=build(w,{families:{yard:F}},(x,z)=>[x,z],set,fn=>fn(),(k,n)=>assert.equal(n,points.length));
  for(const _ of gen){}
  return calls;
}
assert.deepEqual(replay(),[1,1,3,1,3,3]);
visible[1503]=1;
assert.deepEqual(replay(),[1,1,3,1,1,3]);
assert(reads<100,"visibility reads include distant objects: "+reads);
console.log("PASS yard recycling, visibility reads",reads);

// The first yield must bound work even on a layer with many items.
{
  const calls=[],angles=[];
  let touched=0,retired=0;
  const entries=Array.from({length:256},(_,i)=>({get x(){touched++;return 100+i;},z:300,e:i?Object.assign([i],{13:20}):null}));
  const w={Streetscape:{ready:true,layers:{bins:{items:entries}}}};
  const set={bin(){assert.fail("unexpected neighbour");},sort(x,z,a){calls.push([x,z,a]);}};
  const gen=build(w,{families:{yard:F}},(x,z)=>[x,z],set,fn=>{retired++;fn();},
    (k,n)=>assert.equal(n,entries.length),e=>{angles.push(e[0]);return e[0];});
  assert(!gen.next().done);
  assert.equal(touched,1,"the first slice read future rows");
  assert.equal(angles.length,0);
  assert.equal(retired,0);
  for(const _ of gen){}
  assert.equal(retired,1);
  assert.equal(angles.length,entries.length-1);
  assert.deepEqual(calls,entries.map((_,i)=>[100+i,300,i]));
}
console.log("PASS hand off street items one row at a time");

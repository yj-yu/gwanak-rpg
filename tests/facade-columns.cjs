// node tests/facade-columns.cjs
// Rows are emitted in part order by tools/blender/kit/facade_place.py.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict");
const file=fs.readFileSync(require.resolve("../kit-facade.js"),"utf8");
const start=file.indexOf("const ground="),end=file.indexOf("async function start(");
assert(start>0&&end>start);
const [head,...lines]=z.gunzipSync(fs.readFileSync(require.resolve("../kit/facade-place.gz"))).toString().trim().split("\n");
const j=JSON.parse(head),keys=["s","c","y","f","k","r"];
let walls=0,parts=0;
for(const line of lines)for(const row of JSON.parse(line)){
  const q=row[4];parts+=q.p.length;walls++;
  for(const key of keys){
    const values=q[key];if(!values)continue;
    const stride=key==="s"?4:2;
    assert.equal(values.length%stride,0);
    let prev=-1;
    for(let i=0;i<values.length;i+=stride){
      const next=values[i];
      assert(Number.isInteger(next)&&prev<next&&next<q.p.length,key+" column order");
      prev=next;
    }
  }
}
assert.equal(parts,j.n);
const N=65,A=()=>Array(N).fill(0);
const row={p:A(),u:A(),v:A(),d:A(),s:[],c:[1,0,32,1],y:[0,90,37,-90],f:[8,200],k:[20,42],r:[9,140]};
for(let i=0;i<N;i++)row.s.push(i,60+i,15,100);
let last=-1;
row.s=new Proxy(row.s,{get(a,k){if(typeof k==="string"&&/^\d+$/.test(k))last=Math.max(last,+k);return a[k];}});
const placed=[],batch={put:(k,x,y,z,o)=>placed.push(o),done(){}};
const build=Function("Kit","FAM","API","JSON",file.slice(start,end)+"return place;");
const wall=[0,0,10000,1,row],empty=[0,0,0,0,{p:[0],u:[0],v:[0],d:[0]}];
const place=build({batch:()=>batch},"facade",{stats:{placed:0,buildings:0}},{parse:()=>[wall,empty]});
const steps=place(null,{line:"",shift:0},{parts:["louver"],colors:[0,120],low:[],age:[1]});
steps.next();assert.equal(placed.length,12);
assert(last<4*12,"first slice decoded later sizes up to row "+Math.floor(last/4));
for(const _ of steps){}
assert.equal(placed.length,N+1);
for(let i=0;i<N;i++)assert.deepEqual(placed[i].size,[(60+i)/100,.15,1]);
assert.equal(placed[0].yaw,1.09);assert.equal(placed[37].yaw,.91);
assert.equal(placed[1].c,0);assert.equal(placed[32].c,120);
assert.equal(placed[8].far,200);assert.equal(placed[20].s,.42);
const [a,b]=[.07,.5];
assert.deepEqual(placed[9].q,[Math.sin(b)*Math.sin(a),Math.sin(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.cos(b)*Math.cos(a)]);
assert.deepEqual(placed[N],{yaw:0,wall:1,age:1});
console.log("OK facade sparse columns and first slice",walls,parts);

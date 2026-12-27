// node tests/road-crossfalls.cjs
// Independently enumerate the sections on each side of a steep bank.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const start=code.indexOf("\n  }\n",code.indexOf("function bound(a,b,limit"))+5;
const end=code.indexOf("// The smoothed sidewalk width",start);
assert(start>5&&end>start);
const build=Function("CH","gH","at","mappedWidth","sections","terrace","point","bound","fixedAxes","carriageways",
  "return (function*(){"+code.slice(start,end)+"})();");
const station=s=>({x:s,z:0,nx:0,nz:1,s,a:{h:2.2}});
const CH=[[0,3,4,11,15],[30,31,32,40],[60,270,274],[310],[321,321,323]].map(k=>({S:k.map(station)}));
const active=x=>x<9||x>10&&x<125||x>169&&x<312;
const bad=x=>x<.2||x>6&&x<9||x===10||x>30&&x<31.9||x>69&&x<95||x>236;
const width=(q,s)=>(s>0?4.3:3.6)+(Math.floor(q.x)%7)*.14;
const off=(c,s)=>station(s),point=(x,z)=>[x,z];
const expected=[],fixed=[],road=[],observed=[];
const sections={overlaps:(x,z,b,d)=>active((x+b)/2)};
for(const c of CH){
  const list=[];
  for(const [i,q] of c.S.entries()){
    list.push(q);
    for(let s=q.s+1.15;s<c.S[i+1]?.s-.3;s+=1.15)list.push(off(c,s));
  }
  const steep=q=>q&&active(q.x)&&bad(q.x);
  for(const [i,q] of list.entries()){
    if(!active(q.x)||![list[i-1],q,list[i+1]].some(steep))continue;
    const offsets=[0];
    for(const side of [-1,1]){
      const w=width(q,side)-.12,n=Math.ceil(w/1.2);
      for(let k=1;k<=n;k++)offsets.push(side*w*k/n);
    }
    offsets.sort((a,b)=>a-b);
    expected.push([q.x,offsets,c.S.includes(q)]);
  }
}
let checks=0,peak=0,count=0;
const sample=(x,z)=>{checks++;return bad(x)?z:0;};
function bind(p,q,v,to){
  if(to===fixed){fixed.push(p[0]);assert.equal(p[1],0);assert.equal(v,.1);}
  else if(to===road)road.push(p[0]);
  else{
    if(!observed.length||observed.at(-1)[0]!==p[0]||p[1]<=observed.at(-1)[1].at(-1))observed.push([p[0],[q[1]]]);
    observed.at(-1)[1].push(p[1]);
    assert.equal(v,.075*(p[1]-q[1]));
  }
}
const steps=build(CH,sample,off,width,sections,null,point,bind,fixed,road);
for(let step;!step?.done;){
  checks=0;step=steps.next();peak=Math.max(peak,checks);count++;
}
assert.deepEqual(observed,expected.map(a=>a.slice(0,2)));
assert.deepEqual(fixed,expected.map(a=>a[0]));
assert.deepEqual(road,expected.filter(a=>a[2]).flatMap(a=>Array(6).fill(a[0])));
assert(peak>0&&peak<=384,"unbounded road height samples before yielding: "+peak);
console.log("PASS crossfall constraints, neighbours and centreline",observed.length,"peak",peak,"steps",count);

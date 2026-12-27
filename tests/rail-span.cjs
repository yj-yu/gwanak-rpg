// node tests/rail-span.cjs
// Compare the sampled point and exercise repeated distances, both ends,
// backtracking and zero-length edges. Every distance uses the first match.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
function cut(a,b){
  const start=src.indexOf(a),stop=src.indexOf(b,start);
  assert(start>=0&&stop>start);
  return src.slice(start,stop);
}
const body=cut("const dist=","/*")+cut("function along(","const turn=");
const probe=body
  .replace("s[i]<d","(read(),s[i]<d)")
  .replace("s[mid]<d","(read(),s[mid]<d)");
let calls=0;
const along=Function("read",probe+"return along;")(()=>calls++);
const length=(a,b)=>Math.hypot(a[0]-b[0],a.at(-1)-b.at(-1));
function check(pts){
  const A=along(pts),s=[0];
  for(let i=1;i<pts.length;i++)s.push(s[i-1]+length(pts[i-1],pts[i]));
  assert.equal(A.len,s.at(-1));
  const ends=[0,A.len,-1,A.len+1,...s.slice(0,18)];
  for(let n=0;n<90;n++)ends.push(A.len*((n*433)%83)/83);
  for(const x of ends){
    let i=1;
    while(i<s.length-1&&s[i]<x)i++;
    const t=Math.max(0,Math.min(1,(x-s[i-1])/(s[i]-s[i-1]||1)));
    const p=pts[i-1].map((v,k)=>v+(pts[i][k]-v)*t);
    const old=calls;
    assert.deepEqual(A.at(x),p);
    assert(calls-old<=Math.ceil(Math.log2(pts.length))+1,"linear span search: "+(calls-old));
  }
}
check([[1,2],[3,4]]);
check([[0,0,0],[0,3,0],[2,1,2],[2,6,2],[9,2,4]]);
check([[0,0,4],[0,7,4],[0,6,4]]);
check(Array.from({length:4097},(_,i)=>[i*.7,.14,Math.sin(i)]));
assert(calls>100,"probe did not observe the distance comparisons");
console.log("PASS span lookup, repeated points and long curb",calls);

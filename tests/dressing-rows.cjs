// node tests/dressing-rows.cjs
// Check the feathered ground on both sides of a path, including holes across
// alternating rows. Empty samples must not inherit the row before last.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const begin=src.indexOf("const pip="),end=src.indexOf("const gy=",begin),
  start=src.indexOf("const GC="),stop=src.indexOf("const RS=",start);
assert(begin>=0&&end>begin&&start>=0&&stop>start);
const R={
  isRoad:(x,z)=>x>4&&x<13&&z>55||z>121&&z<132,
  isSidewalk:(x,z)=>z>76&&z<84||z>159&&x<20
};
const G={buildingAt:(x,z)=>x>9&&x<19&&z>20&&z<48};
let peak=0,bytes=0;
class Probe extends Float32Array{
  constructor(n){super(n);bytes+=this.byteLength;peak=Math.max(peak,this.byteLength);}
}
for(const step of [2.4,2.4*1.5]){
  const actual=[],expected=[];
  class Cells extends Map{
    set(k,c){if(c.q)actual.push(c.q);return super.set(k,c);}
  }
  const {ground}=Function("Map","Float32Array","R","G","Q",src.slice(begin,end)+src.slice(start,stop)+
    "return {ground};")(Cells,Probe,R,G,{step:step/2.4});
  const W=Math.ceil(36/step)+1,H=Math.ceil(192/step)+1;
  const al=(x,z)=>{
    if(x>=36||z>=192||R.isRoad(x,z)||R.isSidewalk(x,z))return 0;
    return Math.fround(Math.max(.03,Math.min(1,Math.min(x,z,36-x,192-z)/1.1)));
  };
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
    const x=i*step,z=j*step,X=(i+1)*step,Z=(j+1)*step;
    const a=al(x,z),b=al(X,z),c=al(X,Z),d=al(x,Z);
    if(a+b+c+d<.05||G.buildingAt(x+step/2,z+step/2)&&a*b*c*d>.9)continue;
    expected.push([x,z,step,a,b,c,d]);
  }
  const list=[[0,[0,0,360,0,0,1920,-360,0]]];
  const visits=Array.from(ground(list)).length;
  assert.equal(visits,2*H-1);
  const rows=actual.flat().map(q=>q.slice(4));
  assert.equal(rows.length,expected.length);
  for(let i=0;i<rows.length;i++)for(let j=0;j<7;j++)assert(Math.abs(rows[i][j]-expected[i][j])<1e-6);
}
console.log("alpha workspace",peak,bytes);
assert(peak>0&&peak<=16*2*4,"retained a full grid of ground opacity");

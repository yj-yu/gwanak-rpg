// node tests/road-grade-cells.cjs
// The coarse mesh stays available even while the fine grid is being built.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=src.indexOf("function baseGrade("),b=src.indexOf("/*",a);
assert(a>0&&b>a);
const math=Object.create(Math);
let floors=0;
math.floor=x=>{floors++;return Math.floor(x);};
const {grade,raw}=Function("Math",`
  const G={hAt:()=>-101},X0=0,X1=4,Z0=-1,Z1=3,GP={widthSegments:2,heightSegments:2};
  const terrace={heightAt:(x,z)=>x===-2?9:null},practiceHeight=(x,z)=>x===-3?8:null;
  const PCELL=[0,3,11,0],PN=2,PNX=5;
  const GA=new Float32Array(27).fill(-999),PH=new Float32Array(25);
  for(let i=0;i<9;i++)GA[3*i+1]=i*i;
  for(let i=0;i<25;i++)PH[i]=100+i*i;
  ${src.slice(a,b)}
  return {grade:baseGrade,raw:gH0};
`)(math);
function probe(f,x,z,expected,calls){
  floors=0;
  const y=f(x,z);
  assert(Math.abs(y-expected)<1e-8, [x,z,y,expected].join(" "));
  assert.equal(floors,calls,"cell lookups at "+x+","+z);
}
probe(grade,.5,-.5,2.5,2);
probe(grade,1.5,.5,10.5,2);
probe(grade,2,-1,104,2);
probe(grade,2.25,-.25,139,2);
probe(grade,2.75,-.25,146.5,2);
probe(raw,2,-1,1,2);
probe(raw,2.25,-.25,7,2);
probe(grade,0,1,200,2);
probe(grade,2,1,16,2);
probe(grade,4,3,64-39e-4-15e-4,2);
probe(grade,-1,0,-101,0);
probe(grade,-2,0,9,0);
probe(grade,-3,0,8,0);
console.log("PASS coarse, fine, original, seams and overrides");

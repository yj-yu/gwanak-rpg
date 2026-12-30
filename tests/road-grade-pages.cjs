// node tests/road-grade-pages.cjs
// Cover page boundaries, a skipped patch and seams shared by four refinements.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const i=src.indexOf("function* gradeCrossSections(){"),j=src.indexOf("sections=yield* gradeCrossSections();",i);
assert(i>0&&j>i);
const build=Function("LOW",`
  const X0=0,Z0=0,X1=100,Z1=90,GP={widthSegments:10,heightSegments:9};
  const PCELL=new Uint8Array(90).fill(1),baseGrade=(x,z)=>70+x*.25+z*.125;
  const CH=[],terrace=null,practice=null,aprons=[];
  const fineAprons=[{cx:50,cz:45,r:60,shoulder:1,distance:()=>0,
    target:(x,z)=>baseGrade(x,z)+(x<=10&&z<=10?0:3)}];
  ${src.slice(i,j)}
  const it=gradeCrossSections();let a;do{a=it.next();}while(!a.done);return a.value;`);
for(const low of [true,false]){
  const g=build(low),n=g.sub,pages=new Set(),seen=new Set();
  assert.equal(g.heightAt(5,5),undefined);
  for(let z=0;z<9;z++)for(let x=0;x<10;x++){
    if(!x&&!z)continue;
    const a=x*10+4,b=z*10+5;
    assert(Math.abs(g.heightAt(a,b)-(73+a*.25+b*.125))<1e-4);
    const r=g.sharedVertex(n*x+2,n*z+2);
    assert.equal(r.n,1);
    const page=r.levels[0],idx=r.indices[0];pages.add(page);
    assert(idx<page.length);
    const key=[...pages].indexOf(page)+":"+idx;
    assert(!seen.has(key));seen.add(key);
  }
  assert.equal(pages.size,3,"89 occupied cells should use three level pages");
  for(let z=1;z<9;z++)for(let x=1;x<10;x++){
    const r=g.sharedVertex(n*x,n*z),edge=x===1&&z===1;
    assert.equal(r.boundary,edge);assert.equal(r.n,edge?3:4);
    const height=70+10*x*.25+10*z*.125+(edge?0:3);
    for(let k=0;k<r.n;k++)assert.equal(r.levels[k][r.indices[k]],height);
  }
}
console.log("ok shared elevation pages, untouched tile, both grids and seams");

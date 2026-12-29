// node tests/street-boundary.cjs
// Include both endpoints of every real campus edge and horizontal grid
// lines. Keep the original even/odd test, with union across separate rings.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const {campus, r}=require("../campus.json");
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const part=(a,b)=>{
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);return src.slice(i,j);
};
const build=Function("D",part("const pip=","const near=")+part("  const low=(x,z,r)=>","  const PADS=")+"return inCampus;");
function inside(x,z,rings){
  return rings.some(p=>{
    let hit=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [a,b]=p[i],[c,d]=p[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
    }
    return hit;
  });
}
const square=(x,z)=>[[x,z],[x+96,z],[x+96,z+96],[x,z+96],[x,z]];
for(const rings of [[],[square(-50,-80),square(-95,-42),[]],campus]){
  let checks=0;
  const wrapped=rings.map(p=>p.map(q=>new Proxy(q,{get(a,k){if(k==="1")checks++;return a[k];}})));
  const test=build({campus:wrapped});
  const before=checks;let queries=0;
  function query(x,z){queries++;assert.equal(test(x,z),inside(x,z,rings));}
  for(const p of rings)for(const [x,z] of p){
    query(x,z);query(x-.001,z);query(x+.001,z);query(x,z-.001);query(x,z+.001);
  }
  for(let z=-1024;z<=1024;z+=16)for(let x=-980;x<1024;x+=62)query(x,z);
  if(rings===campus){
    for(const line of r)for(const p of line.p||[])query(p[0],p[1]);
    console.log("boundary queries",queries,"build reads",before,"z reads",checks-before);
    assert(checks-before<queries*100,"avoid testing distant edges at every site");
  }
}

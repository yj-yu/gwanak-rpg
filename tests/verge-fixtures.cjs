// node tests/verge-fixtures.cjs
// Replay the two verge sites where the metre-wide mask extends past the paving.
"use strict";
const assert=require("node:assert/strict");
const source=require("node:fs").readFileSync(require.resolve("../kit-street.js"),"utf8");
function part(a,b){
  const i=source.indexOf(a),j=source.indexOf(b,i);
  assert(i>0&&j>i);
  return source.slice(i,j);
}
const build=Function("R","put",
  "const API={list:{}},jit=()=>0,yawOf=()=>0,use=()=>{};"+
  part("  const surf=(x,z)=>","  const inCampus=")+
  part("  const uneven=","  const CH=")+
  part("  const sign=(id,","  const LAMP=")+
  "return {stand,sign};");
const near=(a,b)=>assert(Math.abs(a-b)<.00002,a+" != "+b);
for(const [lawn,bank] of [[80.75963,58.35121],[80.725,58.2764]]){
  const ground=(x,z)=>x>0?lawn:bank;
  const R={surfaceH:(x,z)=>ground(x,z)+.2,fixtureH:(x,z,kind)=>{
    assert.equal(kind,"ground");return ground(x,z);
  }};
  const x=69.9883,z=744.1894,sx=-158.3281,sz=540.7986;
  const rows=[],kit=build(R,(...a)=>rows.push(a));
  kit.stand("bollard-steel",x,z,0,.2);
  kit.sign("sign-noentry",sx,sz,0,1,2.2,.33);
  assert.deepEqual(rows.map(p=>p[0]),["bollard-steel","sign-post","sign-noentry","sign-back"]);
  near(rows[0][2],lawn);
  near(rows[1][2],bank);near(rows[2][2],bank+2.2);near(rows[3][2],bank+2.2);
  near(rows[1][4].size[1],2.53);
  for(const p of rows.slice(1)){near(p[1],sx);near(p[3],sz);}
  // Nearby paving, unrelated objects and older road builds keep their normal support.
  near(kit.stand("bollard-steel",x+1,z,0,.2),lawn+.2);
  near(kit.stand("bollard-granite",x,z,0,.2),lawn+.2);
  kit.sign("sign-stop",sx,sz,0,1,2.1,.3);
  near(rows.at(-3)[2],bank+.2);
  kit.sign("sign-noentry",sx,sz+.4,0,1,2.2,.33);
  near(rows.at(-3)[2],bank+.2);
  delete R.fixtureH;
  near(kit.stand("bollard-steel",x,z,0,.2),lawn+.2);
}
console.log("PASS: verge bases, sign panels and unaffected fixtures");

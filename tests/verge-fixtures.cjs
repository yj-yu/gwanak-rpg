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
// A 20 cm sidewalk cell can include a sloping pedestrian landing.
// These anchors are selected before the final street pass, which can skip
// one if another lamp was placed first. Check both the base and the row.
const paths=[
  ["lamp-bollard",513.013,191.536,8],
  ["lamp-garden",45.052,-422.651,12],
  ["lamp-garden",590.174,-69.636,10],
  ["lamp-garden",-221.35,-422.93,11]
];
for(const [id,x,z,cm] of paths){
  const rows=[],h=31.12;
  const R={surfaceH:()=>h+.2,fixtureH:(x,z,offset)=>h+offset/100};
  const kit=build(R,(...args)=>rows.push(args));
  near(kit.stand(id,x,z,0,.25,{c:0x3f464b}),h+cm/100);
  assert.deepEqual(rows,[[id,x,h+cm/100,z,{yaw:0,c:0x3f464b}]]);
  near(kit.stand(id,x,z+.1,0,.25),h+.2);
  near(kit.stand("lamp-6m",x,z,0,.25),h+.2);
  delete R.fixtureH;
  near(kit.stand(id,x,z,0,.25),h+.2);
}
{
  const x=-164.4516,z=166.1053,rows=[];
  const R={surfaceH:()=>31.2,fixtureH:(x,z,cm)=>31+cm/100};
  const kit=build(R,(...p)=>rows.push(p));
  const place=(id,dz=0)=>{rows.length=0;kit.sign(id,x,z+dz,0,1,2.2,.33);};
  place("sign-oneway");
  assert.deepEqual(rows.map(p=>p[0]),["sign-post","sign-oneway","sign-back"]);
  near(rows[0][2],31.08);
  for(const p of rows.slice(1)){near(p[2],31.08+2.2);near(p[1],x);near(p[3],z);}
  place("sign-noentry");near(rows[0][2],31.2);
  place("sign-oneway",.05);near(rows[0][2],31.2);
  delete R.fixtureH;
  place("sign-oneway");near(rows[0][2],31.2);
}
console.log("PASS: verge bases, sign panels and unaffected fixtures");

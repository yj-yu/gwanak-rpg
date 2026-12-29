// node tests/gate-apron-feet.cjs
// Check the plate against the measured centre of the visible sidewalk triangles in low and high.
"use strict";
const assert=require("node:assert/strict"),src=require("node:fs").readFileSync(require.resolve("../gate-plaza.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);return src.slice(i,j);
}
const draw=Function("R","deckY","roadY",`
  const API={},pb=[],G_CYL6=6;
  const cyl=(p,...args)=>p.push(args),box=cyl,contact=()=>{};
  ${part("const GP=","const GATE=")}
  ${part("function pip(x,z,P)","function edgeDist(")}
  ${part("const DG=\"","function bollard(")}
  return (x,z,y)=>{tLamp(x,z,.15,y);return pb;};
`);
const samples=[
  [-245.381,-493.659,.1095,.1082],[-243.471,-476.142,.1227,.1114],
  [-236.573,-460.482,.1089,.1114],[-229.674,-444.822,.1097,.1091]
];
const ground=18,eq=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" != "+b);
function parts(x,z,delta=0,custom,root=true){
  return draw({root},()=>ground,()=>ground+delta)(x,z,custom);
}
for(const [x,z,...levels] of samples){
  const ref=parts(x,z),placed=parts(x,z,.1);
  assert.equal(placed.length,10);
  // The shaft, crossbeam, both lamp heads and service hatch stay where they were.
  for(const i of [0,1,2,3,4,5,9])assert.deepEqual(placed[i],ref[i]);
  const plate=placed[7],bottom=plate[2]-plate[5]/2,top=bottom+plate[5];
  for(const y of levels){
    assert(bottom<=ground+y,"plate floats");
    assert(top>=ground+y+.035,"plate buried under sidewalk");
  }
  eq(placed[6][2]-.15,ground+.1);eq(placed[8][2],ground+.41);
  assert.deepEqual(parts(x,z,-.1),ref);
  assert.deepEqual(parts(x,z,.1,22),parts(x,z,0,22));
  assert.deepEqual(parts(x,z,.1,undefined,null),ref);
}
for(const [x,z] of [[-246.5,-510.94],[-214.36,-505.48],[-224.77,-451]])
  assert.deepEqual(parts(x,z,.1),parts(x,z));
console.log("PASS four covered plates, lamp heads, other paving, custom levels and disabled roads");

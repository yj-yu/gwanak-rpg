// node tests/street-lamp-feet.cjs
// Road cells outlast the visible kerb at these points. The steel lamp
// kits have a concrete base below their origin, the simple pole does not.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("  const CH=R.chains?"),end=src.indexOf("  const PADS=",start);
assert(start>0&&end>start);
const lamps=Function("window","R","kit","add",`
  const API={lamps:[]},surf=R.surfaceH,ryOf=Math.atan2,wob=()=>0;
  const L_glow="glow",L_lampT="tall",L_lampS="short",mark=()=>{},cnt=()=>{};
  ${src.slice(start,end)}
  return {lamp,list:API.lamps};
`);
const data=require("node:zlib").gunzipSync(fs.readFileSync(require.resolve("../kit/street.kit.gz")));
const parts=JSON.parse(data.subarray(8,8+data.readUInt32LE(4))).parts;
const base=new Map(parts.map(p=>[p.id,p.box[1]]));
const verges=[
  [-1087.7643,-942.7845,8],
  [-121.5049,1407.4654,8],
  [-131.683,1435.2515,8],
  [-166.6342,1530.8091,8],
  [-119.2865,1634.2585,8],
  [41.472,-773.6314,8],
  [620.488,-299.6205,6],
  [585.4832,-486.565,8],
  [36.5847,-761.0151,6],
  [-110.3662,-614.5493,6]
];
// A corner of the first footing is on a raised walk. The second has
// a separate driveway at 917. Neither may use the verge adjustment.
const raised=[[286.9782,-455.8729,8],[588.705,-423.2542,8],[0,0,6]];
for(const mode of ["kit","simple","legacy"]){
  const puts=[],glows=[],put=(...a)=>puts.push(a),ground=32;
  const R={surfaceH:()=>ground+.2};
  if(mode!=="legacy")R.fixtureH=(x,z,cm)=>ground+cm/100;
  const survey={lamps:[[12,21,8]],cut:()=>false};
  const {lamp,list}=lamps({Survey:survey},R,mode==="simple"?null:{put},
    (id,...a)=>id==="glow"?glows.push(a):put(id,...a));
  assert.equal(list[0].y,ground+.2);
  for(const site of [...verges,...raised]){
    const [x,z,h]=site,tall=h===8;
    lamp(tall,x,z,1,0);
    const [id,px,py,pz]=puts.at(-1),p=list.at(-1);
    assert.equal(id,mode==="simple"?(tall?"tall":"short"):"lamp-"+h+"m");
    assert.deepEqual([px,pz,p.x,p.z,p.y],[x,z,x,z,py]);
    assert.equal(glows.at(-1)[1],py+(tall?7.71:5.78));
    if(mode==="legacy"||raised.includes(site))assert.equal(py,ground+.2);
    else if(mode==="simple")assert.equal(py,ground);
    else{
      // Allow at least 4 cm on either side of the varying ground level.
      assert(py+base.get(id)<ground-.04&&py>ground+.04,"footing at "+x+","+z);
    }
  }
  assert.equal(puts.length,verges.length+raised.length);
  assert.equal(glows.length,puts.length+1);
}
console.log("PASS verge footings, raised walks, garage and simple poles");

// node tests/street-sign-feet.cjs
// Exercise the same mounting code for the post and both sides of each sign.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
function slice(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
const build=Function("R","kit","add","blocked",`
  const G={buildingAt:()=>false},surf=R.surfaceH,ryOf=()=>.3,wob=()=>0;
  const busy=()=>blocked,shut=()=>false,inside=()=>true,inWater=()=>false;
  const mark=(...a)=>add("occupancy",...a),cnt=()=>{},L_pole="pole",L_sign={cross:"cross",bump:"bump"};
  ${slice("  const rampKey=","  for(const row of [")}
  ${slice("  const PLATE=","  const bollard=")}
  return sign;
`);
const sites=[
  ["cross",348.38,-408.88,348.78,-408.78,0],
  ["cross",-192.94,-301.97,-194.84,-303.17],
  ["cross",-183.22,416.09,-183.42,415.69],
  ["bump",491.84,78.57,492.44,78.57],
  ["bump",456.3,71.21,456.3,70.61],
  ["bump",240.06,-456.35,240.56,-455.75],
  ["bump",244.96,-457.65,245.26,-456.65],
  ["bump",87.92,889.58,87.62,890.88]
];
const close=(x,y)=>assert(Math.abs(x-y)<1e-5,x+" != "+y);
for(const [kind,x,z,nx,nz,cm=19] of sites){
  const ground=(x,z)=>x*.032-z*.082,base=ground(nx,nz)+cm/100,high=kind==="cross"?2.45:2.3;
  const rows=[],add=(...args)=>rows.push(args);
  const R={isRoad:()=>false,isCrosswalk:()=>false,surfaceH:(x,z)=>ground(x,z)+.2,
    fixtureH:(x,z,h)=>ground(x,z)+h/100};
  const kit={put:add};
  const emit=build(R,kit,add,false);
  emit(kind,x,z,1,0,high);
  assert.deepEqual(rows.map(r=>r[0]),["sign-post","sign-"+kind,"sign-back","occupancy"]);
  for(const p of rows.slice(0,3)){close(p[1],nx);close(p[3],nz);}
  close(rows[0][2],base);close(rows[1][2],base+high);close(rows[2][2],base+high);
  close(rows[1][4].yaw,.3);close(rows[2][4].yaw,.3);
  assert.deepEqual(rows[3].slice(1,3),[nx,nz]);
  rows.length=0;
  build(R,null,add,false)(kind,x,z,1,0,high);
  close(rows[0][1],nx);close(rows[0][2],base);close(rows[0][3],nz);
  close(rows[1][1],nx+.05);close(rows[1][2],base+high);
  rows.length=0;
  emit(kind,x+.25,z,1,0,high);
  close(rows[0][1],x+.25);close(rows[0][2],R.surfaceH(x+.25,z));
  rows.length=0;
  build(R,kit,add,true)(kind,x,z,1,0,high);
  assert.equal(rows.length,0,"do not displace an existing object");
  delete R.fixtureH;
  emit(kind,x,z,1,0,high);
  close(rows[0][2],R.surfaceH(nx,nz));
}
// Unpaved verges use terrain height even when the metre-wide cell is marked as a kerb.
const verges=[
  ["cross",99.71,1270.3],
  ["cross",-994.04,-931.74],
  ["cross",-599.44,-871.85],
  ["cross",-544.6,-794.84],
  ["cross",-497.33,-844.35],
  ["cross",554.22,-20.89],
  ["cross",-154.15,-85.4],
  ["cross",-188.38,425.31],
  ["cross",-88.85,755.3],
  ["bump",-158.73,542.04],
  ["bump",-4.04,753.6]
];
for(const [kind,x,z] of verges){
  const a=[],add=(...row)=>a.push(row);
  const R={surfaceH:()=>55.2,fixtureH:(x,z,k)=>{assert.equal(k,"ground");return 55;}};
  const stand=build(R,{put:add},add,false);
  stand(kind,x,z,0,1,2.3);
  assert.equal(a[0][2],55,"base at "+x+","+z);
  for(const p of a.slice(1,3))assert.deepEqual(p.slice(1,4),[x,57.3,z]);
  stand(kind,x,z+.3,0,1,2.3);close(a.at(-4)[2],55.2);
  delete R.fixtureH;
  stand(kind,x,z,0,1,2.3);close(a.at(-4)[2],55.2);
}
// A ramp is lower than the surrounding 20 cm pavement. Move both panels with the pole.
for(const [x,z,cm] of [[-182.9136,170.1755,9],[-157.0567,471.2047,11]]){
  for(const kit of [true,false]){
    const rows=[],put=(...q)=>rows.push(q);
    const R={surfaceH:()=>31.2,fixtureH:(a,b,v)=>31+v/100};
    const place=build(R,kit?{put}:null,put,false);
    place("bump",x,z,0,1,2.3);
    close(rows[0][2],31+cm/100);
    close(rows[1][2],31+cm/100+2.3);
    if(kit)close(rows[2][2],rows[1][2]);
    assert.deepEqual(rows.at(-1).slice(0,3),["occupancy",x,z]);
    for(const [kind,dz] of [["cross",0],["bump",.05]]){
      rows.length=0;place(kind,x,z+dz,0,1,2.3);
      close(rows[0][2],31.2);
    }
    delete R.fixtureH;rows.length=0;place("bump",x,z,0,1,2.3);
    close(rows[0][2],31.2);
  }
}
console.log("PASS: sign bases, both panels, fallback and occupancy");

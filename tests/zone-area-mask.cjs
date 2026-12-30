// node tests/zone-area-mask.cjs
// Compare the placement raster with point queries, including centres on polygon edges.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const clip=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const build=Function("D","RX0","RZ0","RW","RH",`
  const R={};
  ${clip("let RAS=","const LMR=")}
  return {RAS,disc,rect,pip};
`);
const x0=-27,z0=-50,w=64,h=90;
const polygons=[
  // Concave with several crossings per row, then reversed and intersecting.
  [[-40,-46.5],[60,-46.5],[60,2],[-2.5,2],[-2.5,-30],[-15,-30],[-15,30],[-40,30]],
  [[2.5,-4.5],[-18,29.5],[8.5,17],[8.5,17],[31.5,9.5],[2.5,-4.5]],
  [[-3,40],[9,23],[1,18],[9,42]],
  [[-17,-40.5],[3,-40.5],[12,-40.5]],
  [[-80,-25],[-38,-44],[-31,-29]],
  [[.5+Number.EPSILON,0],[25,24],[.5,38]]
];
let reads=0;
for(const p of polygons)for(const path of [p,[...p].reverse()]){
  const points=new Proxy(path,{get(t,k){if(typeof k==="string"&&Number.isInteger(+k))reads++;return t[k];}});
  const data={r:[{t:"footway",p:[[-28,0],[126,0]]}],a:[{t:"water",p:points}]};
  const {RAS,pip,disc,rect}=build(data,x0,z0,w,h);
  const ref=build({r:data.r},x0,z0,w,h).RAS;
  const circles=[[-27.5,-50,1.4],[37.499,12.5,1],[3.1,-5.5,7],[0,0,0],[18,40,3.25]];
  for(const [x,z,r] of circles)disc(x,z,r,16);
  rect(-1,-4,90,6,8);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=x0+i+.5,z=z0+j+.5,k=j*w+i;
    if(pip(x,z,path))ref[k]|=2;
    if(x>=-1&&z>=-4&&z<7)ref[k]|=8;
    for(const [cx,cz,r] of circles)if(x-.5>=Math.floor(cx-r)&&x-.5<=Math.floor(cx+r)&&z-.5>=Math.floor(cz-r)&&z-.5<=Math.floor(cz+r)&&(cx-x)**2+(cz-z)**2<=r*r+.25)ref[k]|=16;
  }
  assert.deepEqual(RAS,ref);
}
assert(reads<polygons.reduce((n,p)=>n+p.length,0)*2*(2*h+5),"inspect each boundary once per row");
console.log("PASS zone coverage, half-open edges, clipped and concave shapes");

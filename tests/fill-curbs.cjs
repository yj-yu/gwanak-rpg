// node tests/fill-curbs.cjs
// The 102 lot has a long downhill edge. Test from above with a front-side material.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const {lot}=require("../fill.js");
const src=fs.readFileSync(require.resolve("../fill.js"),"utf8");
const i=src.indexOf("function lot(G)"),j=src.indexOf("  const C0=P",i);
assert(i>0&&j>i);
const build=Function("LOT","T","G","window",`
  const ST={},API={};
  ${src.slice(i,j)}}
  lot(G);return API.lotMesh;
`);
const {P,rows,stalls,SL,SA,T1,T2}=lot;
const top=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const grade=(x,z)=>.06*z-.013*x+.15*Math.sin(x*.69+z*.31);
for(const mode of ["flat","slope","fallback"]){
  const pavement=mode==="flat"?()=>42:grade;
  // Near an edge the walking height can use an adjacent sidewalk instead.
  const Roads=mode==="fallback"?undefined:{vehH:pavement,surfaceH:(x,z)=>pavement(x,z)+(x< -119?.15:0)};
  const scene=new T.Scene(),mesh=build(lot,T,{scene,hAt:pavement},{Roads});
  assert.equal(scene.children.length,1);
  assert.equal(mesh.material.side,T.FrontSide);
  const geo=mesh.geometry;
  for(const a of Object.values(geo.attributes))assert(a.array.every(Number.isFinite));
  const check=(s,t,h,tol)=>{
    const [x,z]=P(s,t),y=pavement(x,z);
    top.set(new T.Vector3(x,y+6,z),down);
    const hit=top.intersectObject(mesh,false)[0];
    assert(hit,"no front face at "+[s,t]);
    const lift=hit.point.y-y;
    assert(Math.abs(lift-h)<tol,"height at "+[s,t]+": "+lift);
  };
  const s0=SA+(SL-2*SA-lot.NS*2.5)/2;
  for(const {t0} of rows)for(let k=0;k<=lot.NS;k++){
    for(const off of [.25,1.7,3.3,4.75])check(s0+k*2.5,t0+off,.025,.021);
  }
  for(let s=SA+1;s<SL-SA-1;s+=3)check(s+.75,T1+8.25,.025,.021);
  for(const s of [3,42])check(s,lot.T0+.6,.025,.021);
  for(const st of stalls){
    const t=st.row+(rows.find(r=>r.t0===st.row).dir>0?.6:4.4);
    for(const ds of [-.7,0,.7])check(st.s+ds,t,.12,.02);
  }
  for(let s=.35;s<SL-.2;s+=.5){
    check(s,T2-.1,.15,.02);
    if(s>SA&&s<SL-SA)check(s,T1-.1,.15,.02);
  }
  for(let t=T1+.35;t<T2-.2;t+=.5)for(const s of [.1,SL-.1])check(s,t,.15,.02);
  const p=geo.attributes.position;
  assert(geo.index&&geo.index.count<3500);
  assert(p.count<1600);
  console.log(mode,p.count,geo.index.count/3);
}
console.log("PASS 102 lane paint, stop bars, wheel stops and sloping curbs");

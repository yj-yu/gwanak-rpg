// node tests/yard-spc-paving.cjs
// Compare the bin feet against the visible plaza triangles, not standingHeight.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=id=>fs.readFileSync(require.resolve("../"+id),"utf8");
const src=read("b200.js"),yard=read("kit-yard.js"),P=require("../campus.json").b.find(b=>b.d==="203").p;
function slice(s,a,b,base=0){
  const i=s.indexOf(a,base),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);return s.slice(i,j);
}
const build=src.indexOf("function buildSpc(");
const api={};
const triangles=[];
const quad=(out,...corners)=>{
  for(const k of [0,1,2,0,2,3])out.push(...corners[k].slice(0,3));
};
const pave=Function("API","P","G","window","quad","apron","Tm","trimUV",`
  ${src.includes("function spcPaving(")?slice(src,"function spcPaving(","function buildSpc("):""}
  ${slice(src,"const origin=P[3]","const block=",build)}
  ${slice(src,"const south=1.95","const lab=",build)}
  const door=.34*width;
  ${slice(src,"// East plaza","return count;",build)}
`);
const bins=Function("G","R","globalThis","put",`
  const {PI,sin,cos,atan2,hypot,min,max,abs,floor}=Math;
  ${slice(yard,"const hash=","const low=")}
  return {${slice(yard,"  sort(x,z,a,o=","  wheel(x,z,a,o=")}};
`);
const x=-200.4,z=404.005,yaw=1.738223;
const surface=(u,v)=>49.36+.0557*(u-x)+.211*(v-z);
const G={standingHeight:surface,buildingAt:()=>false},R={surfaceH:surface,groundHeight:surface,isRoad:(u,v)=>u>-195};
pave(api,P,G,{Roads:R},quad,triangles,triangles,()=>[0,0]);
const geom=new T.BufferGeometry();
geom.setAttribute("position",new T.Float32BufferAttribute(triangles,3));
const plaza=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide}));
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
function row(B200){
  const out=[];
  bins(G,R,{B200},(id,p,y,q,o)=>out.push({id,p,y,q,o})).sort(x,z,yaw,{n:4});
  assert.equal(out.length,4);return out;
}
const plain=row(),placed=row({...api,plaza});
let checked=0;
for(const [i,b] of placed.entries()){
  const {p,y,q,o}=b;
  assert.deepEqual({...b,y:0},{...plain[i],y:0});
  const rot=new T.Quaternion().setFromEuler(new T.Euler(o.tilt[0],o.yaw,o.tilt[1],"XZY"));
  for(const u of [-.215,.215])for(const v of [-.215,.215]){
    const t=new T.Vector3(u,0,v).applyQuaternion(rot);
    ray.set(new T.Vector3(p+t.x,60,q+t.z),down);
    const top=ray.intersectObject(plaza,false)[0].point.y;
    const gap=y+t.y-top;
    assert(gap<.008&&gap>-.03,`203 bin ${i} misses visible paving by ${gap} m`);
    checked++;
  }
}
assert.equal(checked,16);
assert.equal(api.spcPavingAt(-194,z),null,"road gap");
assert.equal(api.spcPavingAt(0,0),null,"outside");
assert.deepEqual(row({off:true}),plain);
console.log("PASS",checked,"feet on the actual 203 brick plaza layout");

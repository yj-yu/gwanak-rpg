// node tests/dressing-roof-grid.cjs
// Compare the exact centre sample in every half-metre cell with the polygon parity rule.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const B=require("../campus.json").b,keys=Object.keys(require("../kit/roof-layout.json").roofs);
const start=source.indexOf("const roofSig="),end=source.indexOf("const roofFar=",start);
const a=source.indexOf("const pip="),b=source.indexOf("const area=",a);
assert(start>0&&end>start&&a>0&&b>a);
const roofReads={reads:0};
const {roofGrid,pip,gardenCells}=Function("measure",`
  const RS=.5,LOW=true,cnt=()=>{};
  ${source.slice(a,b).replace("const box2=","const bounds=")}
  const box2=p=>{
    const box=bounds(p);
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i];
      p[i]={0:x,get 1(){measure.reads++;return z;}};
    }
    return box;
  };
  ${source.slice(start,end)}
  const levelOf=(_,k)=>k;return {roofGrid,pip,gardenCells};
`)(roofReads);
let total=0,old=0,visits=0,peak=0;
function check({p,c}){
  const before=roofReads.reads;
  const it=roofGrid({p,c,top:8,ground:0},[8,0,[8],[]]);
  let prev=before,g;
  for(;;){
    const t=it.next();peak=Math.max(peak,roofReads.reads-prev);prev=roofReads.reads;
    if(t.done){g=t.value;break;}
  }
  assert(g?.baked);
  const {nu,nv,u0,v0,mask,uv}=g,projected=p.map(([x,z])=>uv(x,z));
  const expected=new Uint8Array(nu*nv);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)
    expected[j*nu+i]=+pip(u0+(i+.5)*.5,v0+(j+.5)*.5,projected);
  assert.deepEqual(mask,expected);
  total+=nu*nv;old+=nu*nv*p.length;visits+=nv*p.length;
  assert(roofReads.reads-before<=nv*p.length*6,"edge coordinates must not be read again for every column");
}
const byDong=new Map(B.map(b=>[b.d,b]));
for(const key of keys)check(key[0]==="@"?B[+key.slice(1)]:byDong.get(key));
console.log("PASS",keys.length,"roofs",total,"cells",old,"->",visits,"edge tests, peak",peak,"coordinate reads");
for(const p of [
  [[0,0],[16,0],[16,4.25],[3.25,4.25],[3.25,12],[0,12],[0,0]],
  [[0,0],[19,0],[15,4.25],[9.25,1.25],[9.25,1.25],[5,4.25],[1,3.75]],
  [[0,0],[32,0],[32,8],[18.25,8],[18.25,1],[5.25,1],[5.25,8],[0,8]]
]){
  check({p,c:[0,0]});check({p:p.slice().reverse(),c:[5,3]});
}
console.log("PASS concave roofs, repeated points and exact edge contacts");

// The roof axes rotate with the building. Only occupied cells and points outside
// the garden bounds may skip the original point-in-polygon check.
for(const r of [0,.42,-1.3]){
  const c=Math.cos(r),s=Math.sin(r),g={c,s,u0:-12,v0:-9,cx:17,cz:19,occ:new Uint8Array(48*36)};
  const garden=[[14,17],[21,17],[21,21],[18,19],[17,22],[14,21]];
  const inside=gardenCells(g,()=>true,garden.map(p=>p.slice()));
  const before=roofReads.reads;
  let count=0;
  for(let j=0;j<36;j++)for(let i=0;i<48;i++){
    const k=j*48+i,u=g.u0+(i+.5)*.5,v=g.v0+(j+.5)*.5;
    g.occ[k]=+(k%5===1);
    const yes=!g.occ[k]&&pip(g.cx+u*c-v*s,g.cz+u*s+v*c,garden);
    assert.equal(inside(k,i,j),yes?k:null);
    if(yes)count++;
  }
  assert(count>0&&roofReads.reads-before<48*36*garden.length,"garden scans too many cells");
}
console.log("PASS partial and rotated roof gardens");

// Reuse the saved level map. With a freshly measured roof, a rim must not
// propagate through two consecutive empty cells in the same pass.
const l0=source.indexOf("const onLevel="),l1=source.indexOf("function roofSpot(",l0);
const s0=source.indexOf("lv=new Array(g.nu*g.nv)"),s1=source.indexOf("if(window.__roofBake){const r=",s0);
assert(l0>0&&l1>l0&&s0>0&&s1>s0);
const {expand,onLevel}=Function(`
  ${source.slice(l0,l1)}
  function* expand(g){
    const ${source.slice(s0,s1)}
    return {lv,wide};
  }
  return {expand,onLevel};
`)();
let layouts=0,cells=0;
function verify(g){
  const levels=Array.from(g.H,(y,i)=>g.baked||g.mask[i]?onLevel(g.levels,y):null);
  const expect=levels.slice();
  const {nu,nv}=g;
  if(!g.baked)for(let j=1;j<nv-1;j++)for(let i=1;i<nu-1;i++){
    const k=j*nu+i;if(levels[k])continue;
    for(const d of [-1,1,-nu,nu,-nu-1,-nu+1,nu-1,nu+1]){
      const l=levels[k+d];
      if(l&&(g.H[k]>l.y||!g.mask[k])){expect[k]=l;break;}
    }
  }
  const it=expand(g);let t;
  do{t=it.next();}while(!t.done);
  const {lv,wide}=t.value;
  assert.equal(wide.length,nu*nv);
  for(let k=0;k<wide.length;k++){
    assert.equal(lv[k],levels[k]);
    assert.equal(wide[k],expect[k]);
  }
  if(g.baked){
    assert.equal(lv===wide,true,"a saved roof must not copy the full grid to extend its rim");
    layouts++;cells+=nu*nv;
  }
}
const sample={nu:9,nv:8,H:new Float32Array(72).fill(1000),mask:new Uint8Array(72),levels:[{y:10},{y:11}]};
for(const k of [12,21,22,30,34,51]){sample.mask[k]=1;sample.H[k]=k===22?11:9.93;}
sample.mask[31]=1;sample.H[31]=11.4;
verify(sample);
for(const [key,{f}] of Object.entries(require("../kit/roof-layout.json").roofs)){
  if(!f)continue;
  const b=key[0]==="@"?B[+key.slice(1)]:byDong.get(key);
  const it=roofGrid({...b,p:b.p.map(a=>a.slice()),ground:27,top:27+f[0]},f);
  let t;do{t=it.next();}while(!t.done);
  assert(t.value?.baked);verify(t.value);
}
assert(layouts>0);
console.log("PASS saved roofs and measured edges",layouts,"layouts",cells,"cells");

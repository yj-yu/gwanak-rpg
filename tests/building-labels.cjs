// node tests/building-labels.cjs
// Compare a phone to eager labels across the actual campus. No DOM or GPU.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),D=require("../campus.json");
const html=require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
const i=html.indexOf("function updatePhotoLabel("),j=html.indexOf("/* ───────── 보행 그래프",i);
assert(i>0&&j>i);
const init=new Function("window","document","THREE","scene","NAMED","MOBILE","addEventListener",
  html.slice(i,j)+";return {makeLabel,showBuildingLabels,updatePhotoLabel};");
const list=D.b.filter(b=>b.in&&b.n&&!b.wingOf);
function build(mobile,lean){
  const a=list.map(b=>({label:b.n,c:b.c,top:b.h})),scene=new T.Scene();
  let count=0;
  const document={createElement(type){
    assert.equal(type,"canvas");count++;
    const g={measureText:s=>({width:s.length*23}),beginPath(){},rect(){},fill(){},
      fillText(s,x,y){this.strings.push([s,x,y]);},strings:[]};
    return {getContext:()=>g};
  }};
  const w={__lean:lean,FieldLink:{view:false}};
  const api=init(w,document,T,scene,a,mobile,()=>{});
  return {...api,w,a,count:()=>count};
}
const full=build(true,false),low=build(true,true);
assert(full.count()===list.length&&list.length>180);
assert.equal(build(false,true).count(),list.length);
assert.equal(low.count(),0);
let peak=0;
function at(x,z,zoom=82,photo=false){
  let active=0;
  for(const l of [low,full])l.showBuildingLabels({x,z},zoom,photo);
  for(let k=0;k<list.length;k++){
    const s=low.a[k].labelS,h=full.a[k].labelS;
    assert.equal(s.visible,h.visible);
    if(s.visible){
      assert(s.material.map);
      assert.deepEqual(s.scale.toArray(),h.scale.toArray());
      assert.deepEqual(s.material.map.image.getContext().strings,h.material.map.image.getContext().strings);
      assert.equal(s.matrix.elements[13],s.position.y);
    }
    if(s.material.map)active++;
  }
  peak=Math.max(peak,active);
}
at(-219,-438);
assert(low.count()<5);
for(const p of list)at(...p.c);
assert(peak<list.length/3);
const {c}=low.a[0],s=low.a[0].labelS;
at(...c);
const original=s.material.map,mark=low.count();
let disposed=0;
original.addEventListener("dispose",()=>disposed++);
s.material.opacity=.6;s.position.y+=3;
at(...c,20,true);assert(!s.visible);at(...c);
assert.equal(low.count(),mark);
assert.equal(s.material.map,original);
at(c[0]+205,c[1]);assert(!s.visible&&s.material.map===original);
at(c[0]+300,c[1]);assert.equal(s.material.map,null);assert.equal(disposed,1);
at(...c);assert.notEqual(s.material.map,original);
assert.equal(s.material.opacity,.6);
low.w.FieldLink.view=true;low.updatePhotoLabel(s);assert(!s.material.visible);
low.w.FieldLink.view=false;low.updatePhotoLabel(s);assert(s.material.visible);
low.a[0].collapsed=true;low.showBuildingLabels({x:c[0],z:c[1]},82,false);assert(!s.visible);
const m=low.makeLabel("A","B").material.map;
assert.equal(m.image.height,78);
s.material.map.dispose();s.material.map=m;
low.a[0].collapsed=false;
for(const dx of [400,0])low.showBuildingLabels({x:c[0]+dx,z:c[1]},82,false);
assert.equal(s.material.map,m);
console.log("PASS: building labels, eager",list.length,"peak on phone",peak);

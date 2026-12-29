// node tests/garden-props.cjs
// Keep leaf weights on vegetation. Paving and handrails don't read them.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=name=>fs.readFileSync(require.resolve("../"+name),"utf8");
const w={THREE:T,console,URLSearchParams,navigator:{userAgent:""},location:{search:""},
  screen:{width:360,height:720},matchMedia:()=>({matches:false}),addEventListener(){}};
w.window=w;
vm.runInNewContext(read("nature-kit.js"),w);
const K=w.NatureKit,src=read("garden.js");
const a=src.indexOf("function propAttribute("),b=src.indexOf("function* build(",a);
assert(a>=0&&b>a);
const {propBuffer,propsGeometry}=Function("window",src.slice(a,b)+"return {propBuffer,propsGeometry};")(w);
const slope=[[0,0,0],[.6,.24,0],[.6,.22,1],[0,0,1]];
const tile=new T.PlaneGeometry(),matrix=new T.Matrix4().makeTranslation(2,3,5);
function assemble(){
  const parts=propBuffer(),g=new T.BufferGeometry();
  K.box(parts,2,.5,7,.9,.45,.7,.32,"#a78162");
  K.quad(parts,...slope,"#d7cdc8");
  K.add(parts,tile,matrix,"#f3f4f5",[.1,.2,.6,.7]);
  K.rod(parts,[0,0,0],[.8,1,.7],.15,"#aba9a8");
  assert.ok(!parts.l,"a solid prop still reserved pages for leaf weights");
  for(const _ of propsGeometry(T,parts,g)){}
  assert.equal(g.index.count,36+6+6+72);
  assert.equal(g.attributes.leaf,undefined);
  return g;
}
const full=assemble();
const buf=K.Buf();
K.quad(buf,...slope,"#779356",null,.5);
K.add(buf,tile,matrix,"#439644",null,1);
const leaves=K.geo(buf).attributes.leaf;
assert.deepEqual(Array.from(leaves.array),[...Array(6).fill(.5),...Array(6).fill(1)]);
console.log("PASS garden solid and plant layouts",full.attributes.position.count);

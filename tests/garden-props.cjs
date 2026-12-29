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

// Exercise several full pages and one partial page. Compare to the formats
// used when MemDiet squeezes a finished static geometry before upload.
function row(packGeometry){
  w.MemDiet={packGeometry};
  const parts=propBuffer(),g=new T.BufferGeometry();
  for(let i=0;i<363;i++){
    K.box(parts,i,.5,7,.9,.45,.7,i*.011,"#a78162");
    K.quad(parts,...slope,"#d7cdc8");
  }
  let turns=0;
  for(const _ of propsGeometry(T,parts,g))turns++;
  return {g,turns};
}
const diet=read("mem-diet.js");
const flags=diet.slice(diet.indexOf("const T=window.THREE,QS="),diet.indexOf("const now="))+
  diet.match(/^API\.packGeometry=.*$/m)[0];
const enabled=Function("lean","search","const window={__lean:lean,THREE:{},WeakRef,WebGL2RenderingContext:{}},navigator={userAgent:''},location={search};"+
  flags+"return API.packGeometry;");
for(const [lean,query,on] of [[true,"",true],[true,"?diet=geo",true],[true,"?diet=canvas",false],
  [true,"?diet=0",false],[false,"?diet=1",false]])assert.equal(!!enabled(lean,query),on,query);
const base=row(enabled(false,"")),lean=row(enabled(true,""));
assert.equal(base.turns,lean.turns);
assert(base.turns>=15);
const srcG=base.g,dstG=lean.g;
const a0=srcG.attributes,a1=dstG.attributes;
assert(a0.normal.array instanceof Float32Array&&a0.color.array instanceof Float32Array);
assert(a1.normal.array instanceof Int8Array&&a1.normal.normalized);
assert(a1.color.isFloat16BufferAttribute&&a1.color.array instanceof Uint16Array);
assert.deepEqual(a0.position.array,a1.position.array);
assert.deepEqual(a0.uv.array,a1.uv.array);
assert.deepEqual(srcG.index.array,dstG.index.array);
assert.deepEqual(srcG.boundingSphere,dstG.boundingSphere);
assert.deepEqual(a1.normal.array,Int8Array.from(a0.normal.array,v=>Math.round(Math.min(1,Math.max(-1,v))*127)));
assert.deepEqual(a1.color.array,Uint16Array.from(a0.color.array,T.DataUtils.toHalfFloat));
assert.equal(a1.color.getX(0),T.DataUtils.fromHalfFloat(a1.color.array[0]));
console.log("PASS paged normals and colors",a1.position.count,lean.turns);

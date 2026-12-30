// node tests/avatar-face-buffer.cjs
// Use the real face material, atlas setup and release path. No GPU is needed.
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../koop/avatar/avatar.js"),"utf8");
const a=src.indexOf("  const ftMat ="), b=src.indexOf("  function faceSkin(",a);
assert(a>=0&&b>a);
let draws=0;
const renderer={capabilities:{isWebGL2:true}};
const {faceTex,releaseFT}=Function("THREE","globalThis","drawFT",`
  const midOf=()=>new THREE.Vector3(),M4=()=>new THREE.Matrix4(),faceSkin=()=>{};
  ${src.slice(a,b)}
  return {faceTex,releaseFT};
`)(T,{__game:{renderer}},()=>draws++);
function actor(){
  return {fm:new T.Mesh(),sp:{d:1,f:new T.Vector3(0,0,1),u:new T.Vector3(0,1,0)}};
}
const first=actor();
faceTex(first);
const {rt,sc,px}=first.ft;
assert.equal(sc.children.length,1);
assert.equal(sc.children[0],px);
assert.equal(px.material.depthTest,false);
assert.equal(px.material.depthWrite,false);
assert.equal(rt.depthBuffer,false,"a colour-only face must not allocate depth storage");
assert.deepEqual([rt.width,rt.height,rt.samples],[256,384,4]);
assert.equal(rt.texture.generateMipmaps,true);
assert.equal(rt.texture.minFilter,T.LinearMipmapLinearFilter);
faceTex(first,assert.fail);
assert.equal(draws,1);
assert.equal(releaseFT(first),rt);
const second=actor();
faceTex(second,()=>rt);
assert.equal(draws,2);
assert.equal(releaseFT(second),rt);
renderer.capabilities.isWebGL2=false;
faceTex(second,assert.fail);
assert(!second.ftOn&&second.fm.visible);
rt.dispose();
console.log("PASS colour-only face atlas, quality, reuse and fallback");

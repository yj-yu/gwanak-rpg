// node tests/wild-fx-lifetime.cjs
// A finished effect owns its material and canvas, not THREE.Sprite's shared quad.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const wild=fs.readFileSync(require.resolve("../wild.js"),"utf8");
function part(a,b){
  const i=wild.indexOf(a),j=wild.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return wild.slice(i,j);
}
const damage=new Set(),Labels={register:(k,s)=>damage.add(s),unregister:(k,s)=>damage.delete(s)};
const context=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>context)});
const document={createElement:()=>({getContext:()=>context})},scene=new THREE.Scene();
const api=new Function("window","Labels","G","document",
  part("const T=window.THREE,FS=","function label(g,txt")+
  part("function disposeObj(o)","function bake(")+
  part("const ETEX=new Map()","function fling(")+
  part("function disposeMon(m)","\n")+
  "const BT=null,mons=[];let tgt=null;return {popAt,fxTick,fxClear,disposeObj,disposeMon,geo,emo,FXMAX};"
)({THREE,Labels},Labels,{scene},document);
const tally=o=>{let n=0;o.addEventListener("dispose",()=>n++);return ()=>n;};
const hud=new THREE.Sprite(),shared=tally(hud.geometry),pt=new THREE.Vector3();
scene.add(hud);
for(let i=0;i<api.FXMAX+3;i++)api.popAt(pt,"-5","#fff",false);
assert.equal(scene.children.length,1+api.FXMAX);
const first=scene.children[1],material=tally(first.material),map=tally(first.material.map);
assert.equal(hud.geometry,first.geometry);
api.fxTick(1);
console.log("expired damage labels",damage.size,"shared quad disposals",shared());
assert.equal(material(),1);assert.equal(map(),1);
assert.equal(damage.size,0);assert.equal(shared(),0);
api.popAt(pt,"test","#fff",true);
api.popAt(pt,"+3","#fff",false);
api.fxClear();
assert.equal(shared(),0);assert.equal(damage.size,0);
const icon=api.emo("!"),keep=tally(icon.material.map);
api.disposeObj(icon);assert.equal(keep(),0);
const h=new THREE.Group(),own=new THREE.Mesh(new THREE.CircleGeometry(1,8));
const reusable=new THREE.Mesh(api.geo().box),freed=tally(own.geometry),kept=tally(reusable.geometry);
h.add(own,reusable);scene.add(h);api.disposeObj(h);
assert.equal(freed(),1);assert.equal(kept(),0);
const group=new THREE.Group(),label=api.emo("!");
const lt=label.material.map=new THREE.Texture(),tag=tally(lt),style=tally(label.material);
group.add(label);scene.add(group);api.disposeMon({g:group,label,lt});
assert.equal(tag(),1);assert.equal(style(),1);assert.equal(shared(),0);
assert.deepEqual(scene.children,[hud]);
console.log("PASS wild sprites, pooled icons, capacity, cancellation and owned geometry");

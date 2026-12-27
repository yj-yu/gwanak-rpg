// node tests/batch-material.cjs
// The batching shader is a variant of a shared campus material. Retiring it
// must notify its own renderer clients only, including on an aborted upload.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../static-batch.js"),"utf8");
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const root=new T.Group(),groups=new Map(),API={groups:[]};
const create=new Function("T","root","groups","API",`
  let serial=0;
  ${part("function variant(","function depthFor(")}
  ${part("class Group{","class Item{")}
  return (key,src)=>{
    const g=new Group(key,src,[],true,0);
    groups.set(key,g);API.groups.push(g);
    g.mat=variant(src,{value:null},0);
    g.depth=new T.MeshDepthMaterial();
    g.tex=new T.Texture();g.mesh=new T.Mesh(g.geo=new T.BufferGeometry(),g.mat);
    return g;
  };
`)(T,root,groups,API);
const material=new T.MeshBasicMaterial();
let original=0,variants=0,depth=0,textures=0,geometry=0,custom=0;
material.addEventListener("dispose",()=>original++);
material.dispose=function(){custom++;T.Material.prototype.dispose.call(this);};
for(let i=0;i<16;i++){
  const g=create(i,material);
  if(i%2)root.add(g.mesh);
  g.mat.addEventListener("dispose",e=>{assert.equal(e.target,g.mat);variants++;});
  g.depth.addEventListener("dispose",()=>depth++);
  g.tex.addEventListener("dispose",()=>textures++);
  g.geo.addEventListener("dispose",()=>geometry++);
  g.drop();
}
console.log({original,custom,variants,depth,textures,geometry,groups:groups.size});
assert.equal(original,0);assert.equal(custom,0);
for(const value of [variants,depth,textures,geometry])assert.equal(value,16);
assert.equal(root.children.length+groups.size+API.groups.length,0);
material.dispose();
assert.equal(original,1);assert.equal(custom,1);assert.equal(variants,16);

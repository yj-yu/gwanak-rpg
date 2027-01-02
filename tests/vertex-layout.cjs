// node tests/vertex-layout.cjs
// Three records a BufferAttribute's upload size by attribute identity.
// A recovered CPU array can be new even while the GL buffer is still live.
"use strict";
const assert=require("node:assert/strict");
const T=require("../three.min.js");
const src=require("node:fs").readFileSync(require.resolve("../mem-diet.js"),"utf8");
const i=src.indexOf("const squeezed=new WeakSet();"),end=src.indexOf("/*",i);
assert(i>0&&end>i);
const proto=T.BufferAttribute.prototype,initial=proto.onUploadCallback;
const make=on=>Function("T","on",`
  const slim=new WeakMap(),bufOf=new WeakMap(),API={},ST={};
  ${src.slice(i,end)}
  return {slim,bufOf,squeeze:API.squeeze};`)(T,on);
function shape(){
  const g=new T.PlaneGeometry(2,2,16,16);
  g.setIndex(new T.BufferAttribute(Uint32Array.from(g.index.array),1));
  g.setAttribute("color",new T.BufferAttribute(new Float32Array(3*g.attributes.position.count).fill(.5),3));
  return g;
}
const channels=g=>[g.attributes.normal,g.attributes.color,g.index];
const widths=g=>channels(g).map(a=>a.array.BYTES_PER_ELEMENT);
try{
  const disabled=make(()=>false),off=shape();
  disabled.squeeze(off);
  assert.equal(proto.onUploadCallback,initial);
  assert.deepEqual(widths(off),[4,4,4]);
  const {bufOf,squeeze}=make(()=>true),cold=shape();
  squeeze(cold);
  assert.deepEqual(widths(cold),[1,2,2]);
  for(const scenario of ["restored","other-renderer","shared"]){
    const g=shape(),attrs=channels(g);
    for(const a of attrs){
      if(scenario!=="other-renderer")bufOf.set(a.array,{});
      a.onUploadCallback();
      if(scenario!=="other-renderer")a.array=a.array.slice();
      assert.equal(bufOf.has(a.array),false);
    }
    const view=scenario==="shared"?new T.BufferGeometry().setAttribute("position",g.attributes.position)
      .setAttribute("normal",attrs[0]).setAttribute("color",attrs[1]).setIndex(attrs[2]):g;
    squeeze(view);
    assert.deepEqual(widths(view),[4,4,4],scenario);
    for(const [i,a] of channels(view).entries()){
      assert.equal(a,attrs[i]);
      const v=a.version;a.needsUpdate=true;
      assert.equal(a.version,v+1);
      a.onUploadCallback();
    }
    assert.deepEqual(widths(g),[4,4,4]);
  }
  const custom=shape(),a=custom.attributes.normal;
  let calls=0;
  a.onUpload(function(){assert.equal(this,a);calls++;});
  a.onUploadCallback();squeeze(custom);a.onUploadCallback();
  assert.equal(calls,2);
  assert.deepEqual(widths(custom),[4,2,2]);
  console.log("PASS upload layout after CPU replacement, second renderer, shared attributes, callbacks and cold compression");
}finally{proto.onUploadCallback=initial;}

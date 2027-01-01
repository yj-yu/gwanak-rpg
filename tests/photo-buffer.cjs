// node tests/photo-buffer.cjs
// Only run the local JPEG encoder. A synthetic canvas exercises retries without uploading anything.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const good="data:image/jpeg;base64,"+"a".repeat(400);
const src={width:1920,height:1080};
let draws=[], quality=[], buffers=[], fail;
function element(tag) {
  if(tag!=="canvas")return {};
  const c={width:0,height:0,getContext:()=>({drawImage(img,x,y,w,h){
    assert.equal(img,src);assert.equal(w,c.width);assert.equal(h,c.height);
    draws.push([w,h]);if(fail==="draw")throw Error("draw");
  }}),toDataURL(type,q){
    assert.equal(type,"image/jpeg");
    quality.push(q);
    if(fail==="encode")throw Error("encode");
    return fail==="reject" || fail==="retry" && draws.length<3 ? "data:," : good;
  }};
  buffers.push(c);return c;
}
const world={document:{createElement:element,head:{append(){}},documentElement:{lang:"en"}}};
world.window=world;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","etaverse-photo.js"),"utf8"),world);
for(const f of ["normal","retry","reject","draw","encode"]){
  draws=[];quality=[];buffers=[];fail=f;
  const encode=()=>world.EtaversePhoto.prepare(src);
  if(f==="normal"||f==="retry"){
    const out=encode(),expected=f==="normal"?[1280,720]:[664,373];
    assert.deepEqual([out.img,out.w,out.h],[good,...expected]);
    if(f==="retry"){
      assert.deepEqual(draws,[[1280,720],[922,518],[664,373]]);
      assert.deepEqual(quality,[.85,.72,.58,.45,.85,.72,.58,.45,.85]);
    }
  }else assert.throws(encode,f==="reject"?/jpeg/:new RegExp(f));
  assert.equal(buffers.length,1,"one workspace per capture");
  assert.equal(buffers[0].width*buffers[0].height,0,"release JPEG workspace on all exits");
  assert.deepEqual([src.width,src.height],[1920,1080],"the live game stays the same size");
}
console.log("Photo buffer: success, retry, failure and game canvas OK");

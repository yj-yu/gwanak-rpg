// node tests/avatar-cache.cjs
// Parse the shipped GLBs. Only I/O is redirected to local files.
"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {TextDecoder} = require("node:util");
const vm = require("node:vm");
const read = (name,encoding) => readFileSync(join(__dirname,"..",name),encoding);
const binary = name => {
  const b=read(name);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const box = {console:{warn(){},error:console.error}};
vm.runInNewContext(read("three.min.js","utf8"),box);
Function("window","TextDecoder",read("gltf-loader.js","utf8"))(box,TextDecoder);
const T=box.THREE, parser=new T.GLTFLoader();
const dir="avatar-assets/", manifest=JSON.parse(read(dir+"manifest.json","utf8"));
const parts=new Map(manifest.parts.map(p=>[p.id,{url:dir+p.file}]));
const code=read("koop/avatar/avatar.js","utf8");
const start=code.indexOf("const resA ="), end=code.indexOf("const doubleC =",start);
assert.ok(start>0 && end>start);
function cache(loader, fetch) {
  return Function("loader","fetch","parts","THREE","ADIR","TextDecoder",
    "const assetUrl=null, gltfC=new Map(), onSk=(s,fn)=>s.traverse(m=>{if(m.isSkinnedMesh)fn(m)});\n"+
    code.slice(start,end)+"\nreturn {fGltf,partGltf,gltfC};"
  )(loader,fetch,parts,T,dir,TextDecoder);
}
const local = async url => ({ok:true,arrayBuffer:async()=>binary(url)});
async function main(){
  let calls=0, bytes=0, retained=0, clips=0, meshes=0, last;
  const inspect = async url => {
    calls++;
    last=await parser.parseAsync(binary(url),"");
    bytes+=last.parser.extensions.KHR_binary_glTF.body.byteLength;
    return last;
  };
  const {fGltf,partGltf,gltfC}=cache({loadAsync:inspect},local);
  const compare = result => {
    assert.equal(result.scene,last.scene,"retain original skeleton and meshes");
    assert.equal(result.animations,last.animations,"retain original clips");
    retained+=result.parser?.extensions.KHR_binary_glTF.body.byteLength||0;
    const body=last.parser.extensions.KHR_binary_glTF.body;
    result.scene.traverse(o=>{
      if(!o.isSkinnedMesh)return;
      meshes++;
      for(const attr of [...Object.values(o.geometry.attributes),o.geometry.index]){
        if(attr)assert.notEqual((attr.data||attr).array.buffer,body);
      }
    });
    for(const clip of result.animations)for(const t of clip.tracks){
      assert.notEqual(t.times.buffer,body);
      assert.notEqual(t.values.buffer,body);
    }
    last=null;
  };
  for(const b of Object.values(manifest.bodies)){
    const url=dir+b.anims;
    const pending=fGltf(url);
    assert.equal(fGltf(url),pending,"share a pending skeleton download");
    const rig=await pending;
    compare(rig);
    clips+=rig.animations.length;
    assert.equal(await fGltf(url),rig);
  }
  const lite=binary(dir+"lite.bin"), size=new DataView(lite).getUint32(0,true);
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(lite,4,size)));
  const indices=new Uint16Array(lite,4+size);
  for(const {id} of manifest.parts){
    const full=await partGltf(id,false);
    compare(full);
    const old=[];
    full.scene.traverse(m=>{if(m.isSkinnedMesh)old.push(m.geometry.index);});
    const small=await partGltf(id,true);
    compare(small);
    assert.notEqual(full.scene,small.scene);
    let i=0;
    small.scene.traverse(m=>{
      if(!m.isSkinnedMesh)return;
      const [at,n]=head[id][i++];
      assert.equal(m.geometry.index.count,n);
      assert.ok(m.geometry.index.array.every((v,k)=>v===indices[at+k]),id);
    });
    assert.equal(i,head[id].length);
    i=0;
    full.scene.traverse(m=>{if(m.isSkinnedMesh)assert.equal(m.geometry.index,old[i++]);});
    assert.equal(await partGltf(id,true),small);
    assert.equal(await partGltf(id,false),full);
  }
  assert.equal(calls,Object.keys(manifest.bodies).length+manifest.parts.length*2);
  assert.equal(gltfC.size,calls);
  assert.ok(meshes>0 && clips>0 && bytes>0);
  console.log("GLBs, meshes, clips, BIN bytes parsed and retained via parser",calls,meshes,clips,bytes,retained);
  assert.equal(retained,0,"parsed assets must not keep parser BIN chunks");
  for(const lite of [false,true]){
    let tries=0;
    const failOnce = cache({loadAsync: async url=>{
      if(!tries++)throw Error("test error");
      return inspect(url);
    }},async()=>({ok:false}));
    const id=manifest.parts[0].id;
    let reason;
    try{await failOnce.partGltf(id,lite);}catch(e){reason=e.message;}
    assert.equal(reason,"test error");
    assert.equal(failOnce.gltfC.size,0);
    const ok=await failOnce.partGltf(id,lite);
    assert.equal(ok.scene,last.scene);
    assert.equal(ok.parser,undefined);
    assert.equal(tries,2);
  }
  console.log("Avatar cache, retry and lite fallback OK");
}
main().catch(error=>{console.error(error);process.exitCode=1;});

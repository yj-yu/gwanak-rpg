// node tests/trail-texture.cjs
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const T=require("../three.min.js"),url="terrain/trail-ground.jpg";
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const ground=read("mountain-terrain.js").replace("function loadEcology(G) {","window.start=loadEcology; function loadEcology(G) {");
function run(tier,cap,state="ready"){
  const requests=[],image={src:url,width:512,height:512};
  const renderer={capabilities:{getMaxAnisotropy:()=>cap}};
  class Loader {
    load(id,done){
      const texture=new T.Texture();
      if(id===url){
        requests.push(texture);
        if(!done||state!=="pending"){texture.image=image;texture.needsUpdate=true;done?.(texture);}
      }
      return texture;
    }
  }
  const w={THREE:{...T,TextureLoader:Loader},console,URLSearchParams,navigator:{userAgent:""},
    GFX:{tier},location:{search:""},screen:{width:1024,height:800},matchMedia:()=>({matches:false}),addEventListener(){}};
  w.window=w;
  vm.runInNewContext(ground,w);
  vm.runInNewContext(read("nature-kit.js"),w);
  if(state!=="absent")w.start({renderer});
  const floor=w.MountainTerrain.ecology.uniforms.gwEcoDuff.value;
  if(state==="released")Object.defineProperty(floor.source,"data",{get(){throw Error("unexpected texture readback");}});
  const trail=w.NatureKit.trailSoilTexture(renderer);
  const same=Math.min(tier==="low"?2:8,cap)===Math.min(8,cap);
  assert.equal(requests.length,state==="pending"||state==="released"&&!same?2:1,tier+" "+state+" "+cap);
  assert.strictEqual(w.NatureKit.trailSoilTexture(renderer),trail);
  assert.equal(trail.name,url);
  assert.equal(trail.anisotropy,Math.min(8,cap));
  assert.equal(trail.colorSpace,T.SRGBColorSpace);
  assert.equal(trail.wrapS,T.RepeatWrapping);
  assert.equal(trail.wrapT,T.RepeatWrapping);
  assert.ok(trail.version>0);
  if(state==="ready"||state==="released"){
    assert.equal(floor.anisotropy,Math.min(tier==="low"?2:8,cap));
    assert.equal(trail===floor,same);
    if(!same)assert.notStrictEqual(floor.source,trail.source);
  }
  if(state!=="released"||!same)assert.strictEqual(trail.image,image);
}
for(const tier of ["high","low"])for(const cap of [2,4,16])
  for(const state of ["ready","absent","pending","released"])run(tier,cap,state);
console.log("OK trail soil sampler, source lifetime and independent fallback (24 cases)");

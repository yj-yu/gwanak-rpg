// node tests/ground-tier.cjs
// Exercise the installed timer, material and paving callback without a browser.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=f=>fs.readFileSync(require.resolve("../"+f+".js"),"utf8");
const ground=src("ground-detail"),textures=src("textures");
const pavement=textures.slice(textures.indexOf("const tiles=async U=>"),textures.indexOf("try{if(await GD.install"));
const load=textures.split("\n").find(line=>line.startsWith("const load=src=>"));
const heavy=["gdArr","gdNrm","dAsph","dPave"];
function fixture(tier,loaded){
  const GFX={tier},window={THREE:T,GFX,__isMobile:true},material=new T.MeshLambertMaterial();
  const G={D:{bounds:[0,0,100,100],a:[],r:[],b:[]},scene:new T.Scene(),renderer:{capabilities:{getMaxAnisotropy:()=>4}}};
  const requests=[],pixels=new Uint8ClampedArray(512*256*4).fill(154);
  const ctx={putImageData(){},drawImage(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:()=>({data:pixels})};
  const document={body:{dataset:{}},createElement:()=>({getContext:()=>ctx})};
  class Image{
    set src(path){requests.push(path);this.width=this.height=512;queueMicrotask(()=>{if(loaded?.(path,GFX)===false)this.onerror();else this.onload();});}
  }
  let timer,now=0;
  const vars={window,GFX,document,Image,location:{search:""},navigator:{userAgent:"Mobile"},performance:{now:()=>now},
    setTimeout:fn=>queueMicrotask(fn),setInterval(fn,dt){assert.equal(dt,1000);assert(!timer);timer=fn;}};
  new Function(...Object.keys(vars),ground)(...Object.values(vars));
  const tiles=new Function("G","T","Image",load+"\n"+pavement+"\nreturn tiles;")(G,T,Image);
  const gd=window.GroundDetail,U=gd.uniforms;
  const start=async()=>assert.equal(await gd.install(G,{material},tiles),true);
  const tick=async(tier,n=1,ms=1000)=>{GFX.tier=tier;while(n--){now+=ms;await timer();}};
  function shader(low){
    assert.equal(gd.low,low);
    assert(material.customProgramCacheKey().endsWith(low?"|gd2L":"|gd2H"));
    const sh={...T.ShaderLib.lambert,uniforms:{}};
    material.onBeforeCompile(sh,G.renderer);
    for(const k of low?["gdPack","gdMask"]:[...heavy,"gdMask"]){
      assert(sh.fragmentShader.includes(k),k);
      assert(sh.uniforms[k].value?.isTexture,k);
      assert.equal(sh.uniforms[k],U[k]);
    }
  }
  return {tick,start,requests,U,shader,material,gd};
}
async function memory(){
  const {start,tick,requests,U,shader,material}=fixture("mid");
  await start();shader(false);
  const old=heavy.map(k=>U[k].value),mask=U.gdMask.value,dropped=[];
  const raw=old[0].image.data.byteLength+old[1].image.data.byteLength;
  assert.equal(raw,9437184);
  for(const [i,t] of old.entries())t.addEventListener("dispose",()=>dropped.push(heavy[i]));
  mask.addEventListener("dispose",()=>assert.fail("shared mask"));
  await tick("low",24);shader(true);
  const pack=U.gdPack.value,loaded=requests.length;
  pack.addEventListener("dispose",()=>assert.fail("fallback pack"));
  await tick("high");shader(false);
  assert.equal(requests.length,loaded);
  for(const [i,k] of heavy.entries())assert.equal(U[k].value,old[i]);
  await tick("low");await tick("ultralow",29);shader(true);
  assert.deepEqual(dropped,[]);
  const revision=material.version;
  await tick("low",35);
  assert.deepEqual(dropped.sort(),[...heavy].sort(),"retire unused high textures exactly once");
  for(const k of heavy)assert.equal(U[k].value,null,k);
  assert.equal(material.version,revision);assert.equal(requests.length,loaded);
  shader(true);
  await tick("mid");shader(false);
  for(const [i,k] of heavy.entries())assert.notEqual(U[k].value,old[i]);
  assert.equal(requests.length,loaded+8);
  await tick("low");shader(true);
  assert.equal(U.gdPack.value,pack);assert.equal(U.gdMask.value,mask);
  console.log("PASS ground tier",raw,"array bytes",dropped.length,"textures, cached return and cold rebuild");
}
async function delayedTimers(){
  const {start,tick,requests,U,shader}=fixture("mid");
  await start();await tick("low");shader(true);
  const dropped=[],loaded=requests.length;
  const watch=()=>heavy.forEach(k=>U[k].value.addEventListener("dispose",()=>dropped.push(k)));
  watch();
  // Background tabs or long frames can deliver very few callbacks in 30 s.
  await tick("ultralow",1,29999);assert.deepEqual(dropped,[]);
  await tick("low",1,1);
  assert.deepEqual(dropped.sort(),[...heavy].sort(),"expired high detail after two callbacks");
  assert.equal(requests.length,loaded);
  for(const k of heavy)assert.equal(U[k].value,null,k);
  await tick("mid");shader(false);
  const again=requests.length,first=U.gdArr.value;
  await tick("low");watch();
  // A burst of delayed callbacks must not expire a fresh cache.
  await tick("low",30,10);
  await tick("high",1,60000);shader(false);
  assert.equal(U.gdArr.value,first);
  assert.equal(requests.length,again);
  assert.equal(dropped.length,4);
  await tick("low");await tick("low",1,65000);await tick("low",2);
  assert.equal(dropped.length,8);
  assert.equal(requests.length,again);
  console.log("PASS delayed ground release, early return and burst callbacks");
}
async function switches(){
  const a=fixture("low");
  await a.start();a.shader(true);
  const v=a.material.version,n=a.requests.length,up=a.tick("mid");
  await a.tick("low");await up;
  assert.equal(a.gd.low,true,"discard superseded upgrade");
  assert.equal(a.material.version,v);
  assert.equal(a.requests.length,n+6,"skip paving after cancellation");
  assert.equal(a.U.gdArr.value,null);
  const b=fixture("mid");
  await b.start();b.shader(false);
  const rev=b.material.version,down=b.tick("low");
  await b.tick("high");await down;
  b.shader(false);assert.equal(b.material.version,rev);
  await b.tick("low");b.shader(true);
  const during=(path,gfx)=>{if(path.endsWith("/paver.jpg"))gfx.tier="low";};
  const c=fixture("low",during);
  await c.start();await c.tick("high");c.shader(true);
  await c.tick("mid");c.shader(false);
  const boot=fixture("mid",(path,gfx)=>{if(path.includes("worn"))gfx.tier="low";});
  await boot.start();boot.shader(true);assert.equal(boot.U.gdArr.value,null);
  await boot.tick("mid");boot.shader(true);
  console.log("PASS superseded upgrade, downgrade, paving and startup");
}
async function retry(){
  let missing="ground-worn.webp";
  const served=path=>!path.endsWith(missing);
  const a=fixture("mid",served);
  await a.start();a.shader(true);
  const attempts=(g,path)=>g.requests.filter(s=>s.endsWith(path)).length;
  await a.tick("mid",60);a.shader(true);
  assert.equal(attempts(a,missing),6,"one missing layer should not retry the whole set every second");
  assert.equal(a.requests.length,6*6+4);
  missing="none";
  await a.tick("mid",3);a.shader(false);
  const b=fixture("low",served);
  await b.start();missing="paver.jpg";
  await b.tick("high",122);b.shader(true);
  assert.equal(attempts(b,missing),6);
  assert.equal(attempts(b,"ground-worn.webp"),1);
  await b.tick("low");
  missing="none";await b.tick("mid");b.shader(false);
  const c=fixture("mid",served);
  await c.start();missing="asphalt.jpg";
  await c.tick("ultralow",60);c.shader(false);
  assert.equal(attempts(c,missing),1+5);
  missing="none";await c.tick("low",3);c.shader(true);
  console.log("PASS missing layers, paving and pack retries, manual reset and automatic recovery");
}
retry().then(switches).then(memory).then(delayedTimers).catch(e=>{console.error(e);process.exitCode=1;});

// node tests/room-surfaces.cjs
// The next room is assembled in slices. It can use the same floor as the
// previous one when the previous one is disposed, before finish() runs.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const T=require("../three.min.js"),location={href:"https://game.local/",search:""};
const images=[],win={THREE:T},requests=[];
let gate;
vm.runInNewContext(fs.readFileSync(require.resolve("../rooms-look.js"),"utf8"),{
  document:{},window:win,location,URL,URLSearchParams,console,
  fetch:async url=>{requests.push(url);return {blob:async()=>url};},
  createImageBitmap:async src=>{
    if(gate)await gate;
    const im={src,width:512,height:512,closed:0,close(){this.closed++;}};
    images.push(im);return im;
  }
});
const look=win.RoomLook;
function room(low){
  const def={},r={scene:new T.Scene()},c={def};
  look.tools(c,r,null,low);
  const sh={uniforms:{},vertexShader:"",fragmentShader:""};
  c.surf("terrazzo").onBeforeCompile(sh);
  c.surf("terrazzo",{s:2}); // same images, different material
  const maps=[sh.uniforms.gwA.value,sh.uniforms.gwN.value].filter(Boolean);
  return {maps,finish(){look.finish(r,def,low);return r.ready;},leave(){look.release(r);}};
}
(async()=>{
  for(const low of [true,false]){
    const count=low?1:2,start=requests.length;
    const a=room(low);await a.finish();
    const b=room(low);
    assert.equal(a.maps.length,count);assert.equal(a.maps[0],b.maps[0]);
    a.leave();
    for(const t of b.maps)assert.equal(t.image.closed,0,"texture in use by a room still being built");
    await b.finish();
    const failed=room(low);
    failed.leave(); // builder throws after using the floor
    for(const t of b.maps)assert.equal(t.image.closed,0,"failed room must not close the visible floor");
    b.leave();
    for(const t of b.maps)assert.equal(t.image.closed,1);
    assert.equal(requests.length-start,count);
  }
  // Decoding can finish after a builder has already failed. Reopening
  // must receive a separate bitmap even when the URL is identical.
  let resume;
  const start=images.length;
  gate=new Promise(ok=>{resume=ok;});
  const stale=room(true);
  await new Promise(ok=>setImmediate(ok));
  stale.leave();
  gate=null;
  const current=room(true);await current.finish();resume();
  await new Promise(ok=>setImmediate(ok));
  assert.notEqual(stale.maps[0],current.maps[0]);
  assert.equal(images.length-start,2);
  assert.equal(images.at(-1).closed,1);
  assert.equal(current.maps[0].image.closed,0);
  current.leave();
  assert.ok(images.every(i=>i.closed===1));
  // If a builder throws, finish() has not yet attached the stage or atlas
  // to the live room. Neither can be kept by the stage registry.
  const stages=[],maps=[];
  const src=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
  const assemble=Function("window","const LOW=()=>true,ro=null;\n"+
    src.slice(src.indexOf("function* assemble("),src.indexOf("function prepareActor("))+"\nreturn assemble;")(win);
  for(const finish of [false,true]){
    const c={def:{}},r={scene:new T.Scene()};
    const pre={
      stage:{mount(){},dispose(){stages.push(finish);}},
      light:finish?null:{tex:[{dispose(){maps.push("atlas");}}]}
    };
    if(finish){
      look.tools(c,r,pre,true);
      look.finish(r,c.def,true);await r.ready;look.release(r);
    }else{
      const steps=assemble({*build(){yield;throw Error("bad furniture");}},pre);
      assert.equal(steps.next().done,false);
      assert.throws(()=>steps.next(),/bad furniture/);
    }
  }
  assert.deepEqual(stages,[false,true],"finished and interrupted rooms both release their stage once");
  assert.deepEqual(maps,["atlas"]);
  console.log("ok shared room surfaces, builder failure and late decode");
})().catch(e=>{console.error(e);process.exitCode=1;});

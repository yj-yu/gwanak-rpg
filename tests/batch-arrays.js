// node tests/run.js tests/batch-arrays.js
// Contiguous meshes need no index. Mixed groups still need a complete one.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright");
function setup(){
  const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(50,2,.1,100);
  const renderer=new T.WebGLRenderer({antialias:false}),rows=[];
  renderer.setSize(320,160);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.BasicShadowMap;
  camera.position.set(0,3,10);camera.lookAt(0,0,0);
  const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(2,6,5);sun.castShadow=true;
  sun.shadow.mapSize.set(256,256);scene.add(sun,new T.AmbientLight(0xffffff,.3));
  for(const mixed of [false,true]){
    const mat=new T.MeshLambertMaterial({color:mixed?0x387fe2:0xec8634});
    for(let i=0;i<9;i++){
      const box=new T.BoxGeometry(1,1,1),g=mixed&&i%2?box:box.toNonIndexed();
      if(i===2)g.setDrawRange(6,30);
      const m=new T.Mesh(g,mat);
      m.position.set((i-4)*1.5,0,mixed?1:-1);m.castShadow=i!==0;
      rows.push(m);scene.add(m);
    }
  }
  const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshLambertMaterial());
  floor.rotation.x=-Math.PI/2;floor.position.y=-1;floor.receiveShadow=true;floor.userData.noBatch=true;
  scene.add(floor);
  window.queue=[];window.requestAnimationFrame=f=>queue.push(f);window.setInterval=()=>0;
  window.__g={renderer,scene,camera,rows};
  window.BuildQueue={slices(k,work){while(!work(Infinity)){} }};
  renderer.render(scene,camera);
}
function check(){
  const {renderer:r,scene:s,camera:c,rows}=__g,gl=r.getContext();
  const frame=()=>r.render(s,c);
  const capture=()=>{
    frame();const p=new Uint8Array(320*160*4);gl.readPixels(0,0,320,160,gl.RGBA,gl.UNSIGNED_BYTE,p);
    return [r.info.render.triangles,p.reduce((h,v)=>Math.imul(h^v,16777619),-2128831035)];
  };
  const scan=()=>{StaticBatch.scan();for(let i=0;StaticBatch.stats().busy&&i<1000;i++)queue.shift()();};
  const before=capture();scan();frame();scan();for(let i=0;i<8;i++)frame();
  const size=a=>{
    if(!a)return 0;
    gl.bindBuffer(gl.COPY_READ_BUFFER,a.buffer);
    const bytes=gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE);
    gl.bindBuffer(gl.COPY_READ_BUFFER,null);
    return bytes;
  };
  const after=capture(),groups=StaticBatch.groups.map(g=>({
    indexed:!!g.geo.index,source:g.items.some(it=>!!it.r.g.index),
    main:g.main.n,shadow:g.shade.n,bytes:size(g.geo.index)
  }));
  rows[4].visible=false;rows[10].visible=false;
  rows[6].geometry.setDrawRange(0,12);
  const hidden=capture();
  rows[4].visible=rows[10].visible=true;rows[6].geometry.setDrawRange(0,36);
  return {groups,before,after,hidden,again:capture(),gl:gl.getError(),stats:StaticBatch.stats()};
}
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    for(const multi of [true,false]){
      const p=await b.newPage(),errors=[];
      p.on("pageerror",e=>errors.push(e.message));
      p.on("console",m=>{if(m.type()==="error"||/INVALID_|\[static-batch\]/.test(m.text()))errors.push(m.text().slice(0,160));});
      const url=process.argv[2]+"?batchmd="+Number(multi);
      await p.route(url,r=>r.fulfill({contentType:"text/html",body:"<!doctype html>"}));await p.goto(url);
      for(const k of ["three.min.js","scene-rest.js"])await p.addScriptTag({path:path.resolve(k)});
      await p.evaluate(setup);
      await p.addScriptTag({path:path.resolve("static-batch.js")});
      const q=await p.evaluate(check);console.log(JSON.stringify({multi,q,errors}));
      assert.deepEqual(errors,[]);assert.equal(q.gl,0);assert.equal(q.groups.length,2);
      assert.deepEqual(q.after,q.before);assert.deepEqual(q.again,q.before);
      assert(q.hidden[0]<q.after[0]&&q.hidden[1]!==q.after[1]);
      assert(q.groups.every(g=>g.main>0&&g.shadow>0));
      assert.deepEqual(q.groups.map(g=>g.source).sort(),[false,true]);
      for(const g of q.groups){
        assert.equal(g.indexed,g.source);
        assert.equal(g.bytes,g.source?(9*36-6)*2:0);
      }
      if(!multi)assert(!q.stats.md);
      await p.close();
    }
    console.log("PASS arrays, mixed elements, shared draw ranges and shadows");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

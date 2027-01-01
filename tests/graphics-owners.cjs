// node tests/run.js tests/graphics-owners.cjs
// The outdoor renderer may share an outfit with a second renderer. Its
// retired GPU caches must not stay attached to a hidden mesh or shadow.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const errors=[],page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    page.on("pageerror",e=>errors.push(e.name+" "+e.message.slice(0,140)));
    page.on("console",m=>{if(m.type()==="error"||/INVALID_|WebGLProgram/.test(m.text()))errors.push(m.text().slice(0,160));});
    await page.route("**/owners.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("owners.html?server=off&diet=geo",process.argv[2]).href);
    const load=f=>page.addScriptTag({path:path.resolve(f)});
    await load("three.min.js");await load("scene-rest.js");
    await page.evaluate(()=>{
      const renderer=new THREE.WebGLRenderer({canvas:document.getElementById("c")});
      const camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20),scene=new THREE.Scene();
      renderer.setSize(96,96);camera.position.z=4;
      window.__g={renderer,camera,scene,P:{x:0,z:0}};
    });
    for(const name of ["mem-diet.js","static-batch.js"])await load(name);
    await page.waitForFunction(()=>window.MemDiet&&!MemDiet.off&&window.StaticBatch&&!StaticBatch.off);
    const result=await page.evaluate(async()=>{
      const {renderer:r,scene:s,camera:c}=__g,T=THREE,alt=new T.WebGLRenderer();
      alt.setSize(96,96);r.shadowMap.enabled=alt.shadowMap.enabled=true;
      const pause=ms=>new Promise(done=>setTimeout(done,ms)),cv=r.domElement;
      const gl=r.getContext(),other=alt.getContext();
      const sheet=new T.DataTexture(new Uint8Array([18,85,255,255]),1,1);
      sheet.needsUpdate=true;
      const shape=new T.BoxGeometry(.8,.8,.5),basic=()=>new T.MeshBasicMaterial({map:sheet,alphaTest:.3});
      const mat=basic(),mesh=new T.InstancedMesh(shape,mat,1);
      mesh.setMatrixAt(0,new T.Matrix4());mesh.castShadow=true;mesh.userData.noBatch=true;
      const sun=()=>{const light=new T.DirectionalLight();light.position.set(2,4,3);light.castShadow=true;
        light.shadow.mapSize.set(64,64);return light;};
      const light=sun(),outdoor=new T.Scene(),preview=new T.Scene(),rt=new T.WebGLRenderTarget(24,24);
      const ornament=new T.Mesh(new T.BoxGeometry(.4,.4,.4),basic());
      ornament.material.map=sheet.clone();ornament.material.map.needsUpdate=true;
      ornament.position.x=1;ornament.castShadow=true;ornament.userData.noBatch=true;
      s.add(ornament,light);
      const otherMesh=new T.InstancedMesh(shape,mat,1);
      otherMesh.setMatrixAt(0,new T.Matrix4());otherMesh.castShadow=true;
      preview.add(otherMesh,sun());
      outdoor.add(mesh,sun());
      let fired=0;
      const app=()=>fired++;
      const watched=[shape,mesh,mat,rt];
      for(const o of watched)o.addEventListener("dispose",app);
      const sizes=()=>[...watched,light.shadow.map,outdoor.children[1].shadow.map,ornament.material,sheet]
        .map(o=>o._listeners?.dispose?.length||0);
      const draw=(r,sc,g)=>{
        r.render(sc,c);
        const a=new Uint8Array(4);g.readPixels(48,48,1,1,g.RGBA,g.UNSIGNED_BYTE,a);
        return a[2];
      };
      function render(){
        r.render(s,c);
        r.setRenderTarget(rt);r.render(outdoor,c);r.setRenderTarget(null);
        return draw(r,outdoor,gl);
      }
      const neighbour=draw(alt,preview,other);
      const tex=alt.properties.get(sheet).__webglTexture;
      const blue=render();await pause(50);
      const first=sizes(),cycles=[];
      for(let i=0;i<4;i++){
        const ext=gl.getExtension("WEBGL_lose_context");
        await new Promise((ok,no)=>{
          const stop=setTimeout(()=>no(Error("restore timeout")),25000);
          cv.addEventListener("webglcontextlost",e=>{
            e.preventDefault();setTimeout(()=>ext.restoreContext(),120);
          },{once:true});
          cv.addEventListener("webglcontextrestored",()=>{clearTimeout(stop);ok();},{once:true});
          ext.loseContext();
        });
        await pause(55);
        const prior=sizes(),err=gl.getError(),pixel=render();
        await pause(60);
        cycles.push({prior,err,pixel,fired,sizes:sizes(),gl:gl.getError(),client:draw(alt,preview,other),
          shared:tex===alt.properties.get(sheet).__webglTexture&&other.isTexture(tex),
          app:watched.every(o=>o.hasEventListener("dispose",app)),alt:other.getError()});
      }
      for(const o of watched)o.dispose();
      sheet.dispose();
      const remaining=watched.map(o=>o._listeners.dispose.length),error=gl.getError(),altError=other.getError();
      alt.dispose();
      return {blue,neighbour,first,cycles,fired,remaining,error,altError};
    });
    console.log(JSON.stringify({result,errors:errors.slice(0,3)}));
    assert.deepEqual(errors,[]);assert(result.blue>190&&result.neighbour>190);
    for(const v of result.cycles){
      assert(v.shared&&v.app);assert.equal(v.fired,0);
      assert.equal(v.alt+v.err+v.gl,0);
      assert.equal(v.pixel,result.blue);assert.equal(v.client,result.neighbour);
      assert.deepEqual(v.sizes,result.first,"each context owns just one set of release functions");
    }
    assert.equal(result.fired,4);assert.deepEqual(result.remaining,[1,1,1,1]);
    assert.equal(result.error+result.altError,0);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// flock /tmp/pw.lock node tests/run.js tests/vertex-render.cjs
// Re-upload the same attribute on the shadow path after a CPU view changes.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader",
    "--enable-unsafe-swiftshader","--enable-low-end-device-mode"]});
  try{
    const page=await browser.newPage({viewport:{width:360,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const faults=[];
    page.on("pageerror",e=>faults.push(e.name));
    page.on("console",m=>{if(m.type()==="error"||/INVALID_|WebGLProgram/.test(m.text()))faults.push(m.type());});
    await page.route("**/vertex-layout.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("vertex-layout.html?diet=geo&server=off",process.argv[2]).href);
    await page.addScriptTag({path:path.resolve("three.min.js")});
    await page.evaluate(()=>{window.__lean=window.__isMobile=true;});
    await page.addScriptTag({path:path.resolve("mem-diet.js")});
    await page.addScriptTag({path:path.resolve("gltf-loader.js")});
    const avatar=require("node:fs").readFileSync("koop/avatar/avatar.js","utf8");
    const part=(name,end)=>{
      const a=avatar.indexOf("function* "+name+"("),b=avatar.indexOf(end,a);
      assert.ok(a>0&&b>a);return avatar.slice(a,b);
    };
    await page.addScriptTag({content:"const Mr=Math.round,Mh=Math.hypot;\n"+
      part("floatGeoG","// 셀 셰이딩")+part("smoothNormalsG","// 머리 피부 매끈하게")});
    const data=await page.evaluate(async()=>{
      const T=THREE,rows=[];
      for(const test of ["copy","preview","pants"]){
        const other=test!=="copy",pants=test==="pants";
        const target=other?document.createElement("canvas"):document.getElementById("c");
        const r=new T.WebGLRenderer({canvas:target});
        r.setSize(160,160);r.shadowMap.enabled=true;
        const scene=new T.Scene(),cam=new T.PerspectiveCamera(47,1,.1,10);
        cam.position.z=3;
        const sun=new T.DirectionalLight(0xffffff,2);
        sun.position.set(1,1,3);sun.castShadow=true;sun.shadow.mapSize.set(128,128);
        scene.add(sun,sun.target);
        let g,mat,attrs;
        if(pants){
          // The wardrobe draws this skinned part in a second WebGL context.
          const loaded=await new T.GLTFLoader().loadAsync("avatar-assets/parts/m-casual2-legs.glb");
          let m;loaded.scene.traverse(o=>{if(o.isSkinnedMesh)m=o;});
          g=m.geometry;
          for(const _ of floatGeoG(g)){}
          for(const _ of smoothNormalsG(g)){}
          m.material=mat=new T.MeshToonMaterial({color:0x7788aa});
          m.castShadow=true;scene.add(loaded.scene);
          cam.position.set(.05,.56,1.45);
          attrs=[g.attributes.normal];
        }else{
          mat=new T.MeshLambertMaterial({vertexColors:true});
          g=new T.PlaneGeometry(2,2,25,25);
          const m=new T.Mesh(g,mat);
          m.castShadow=true;scene.add(m);
          const color=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.5),3);
          g.setAttribute("color",color);g.setIndex(new T.BufferAttribute(Uint32Array.from(g.index.array),1));
          attrs=[g.attributes.normal,color,g.index];
        }
        const draw=()=>{
          r.render(scene,cam);
          const gl=r.getContext(),p=new Uint8Array(160*160*4);
          gl.readPixels(0,0,160,160,gl.RGBA,gl.UNSIGNED_BYTE,p);
          let hash=1,lit=0;
          for(const x of p){hash=Math.imul(hash^x,16777619);if(x&&x!==255)lit++;}
          return [hash,lit,gl.getError(),r.info.render.triangles];
        };
        try{
          const before=draw();
          // A CPU copy of the same shape, or an upload in a second canvas.
          if(!other)for(const a of attrs)a.array=a.array.slice();
          const known=attrs.map(a=>MemDiet._.bufOf.has(a.array));
          MemDiet.squeeze(g);
          for(const a of attrs)a.needsUpdate=true;
          const after=draw();
          rows.push({pants,before,after,known,bytes:attrs.map(a=>a.array.byteLength)});
        }finally{g.dispose();mat.dispose();sun.shadow.dispose();r.dispose();}
      }
      return rows;
    });
    for(const {pants,before,after,known,bytes} of data){
      assert.deepEqual(known,pants?[false]:[false,false,false]);
      assert.deepEqual(bytes,pants?[17904]:[8112,8112,15000]);
      assert.equal(before[2],0);assert.ok(before[1]>1000);
      assert.deepEqual(after,before);
    }
    assert.deepEqual(faults,[]);
    console.log("PASS shadow buffers and pixels stable",JSON.stringify(data));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

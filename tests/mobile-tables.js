// node tests/run.js tests/mobile-tables.js
// Use the actual scene viewers and the main renderer's memory limits.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const samples=[],errors=[];
 try{
  for(const key of ["kit","tree"]){
    const source=fs.readFileSync(path.resolve("tests/"+key+"view.html"),"utf8");
    const html=source.replace('<script src="../three.min.js"></script>','$&<script src="../mem-diet.js"></script>')
      .replace('new THREE.WebGLRenderer({','new THREE.WebGLRenderer({canvas:Object.assign(document.createElement("canvas"),{id:"c"}),');
    for(const shift of [9,8,10]){
      const page=await browser.newPage({viewport:{width:352,height:224}});
      const warnings=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{const msg=m.text();
        if(m.type()==="error"||/INVALID_|WebGLProgram|Trees bake/.test(msg))errors.push(msg.slice(0,144));
        if(msg.includes("DataTexture"))warnings.push(msg.slice(0,133));
      });
      await page.addInitScript(bits=>{window.__lean=true;window.__isMobile=true;window.BlackBox={safe:bits===8?2:0};},shift);
      await page.route("**/tests/"+key+"view.html*",route=>route.fulfill({contentType:"text/html",body:html}));
      await page.goto(new URL("tests/"+key+"view.html?server=off&gfx=low&treeview=1&diet=geo"+(shift===10?"&mobtex=full":""),process.argv[2]).href);
      await page.waitForFunction(()=>window.ready,null,{timeout:180000});
      const sample=await page.evaluate(async key=>{
        const gl=R.getContext(),frame=()=>{
          const image=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
          gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,image);
          let n=0,dark=0;
          for(let k=4;k<image.length;k+=4){if(image[k]!==image[k-4])n++;if(image[k]<128)dark++;}
          return [n,dark,gl.getError()];
        };
        const first=key==="kit"?{family:"green",parts:Array.from({length:532},(_,i)=>["turf-a","clover","turf-b","fern"][i%4]),low:true,gap:.15,lod:0}:
          {trees:Array.from({length:369},(_,i)=>({sp:["oak","cherry","zelkova"][i%3],x:(i%21-10)*4.3,z:-Math.floor(i/21)*5,h:6.7})),season:"summer",eye:[0,5,21],look:[0,4,-5]};
        const a=await view(first),pixels=frame();
        const b=await view(key==="kit"?{...first,lod:1}:{...first,far:true,season:"autumn"}),p2=frame();
        const size=t=>[t.image.width,t.image.height];
        const tables=key==="kit"?[Kit.families.green.uI.value,Kit.families.green.main.u.value,Kit.families.green.shade.u.value]:[Trees.uniforms.uTi.value];
        return {dims:tables.map(size),cap:gl.getParameter(gl.MAX_TEXTURE_SIZE),errors:[a.gl,b.gl],calls:[a.calls,b.calls],tri:[a.tris,b.tris],pixels,p2};
      },key);
      samples.push({key,shift,sample,warnings:warnings.length});console.log(key,shift,JSON.stringify(sample),JSON.stringify(warnings.slice(0,2)));
      if(process.argv[3])await page.screenshot({path:path.join(process.argv[3],key+"-"+shift+".png")});
      await page.close();
      assert(sample.dims.every(([w,h])=>w===(1<<shift)&&h>0));
      if(shift<10)assert.equal(sample.cap,1<<shift);else assert(sample.cap>=1024);
      assert(sample.errors.every(v=>v===0)&&sample.calls.every(v=>v>0));
      for(const [edges,dark,err] of [sample.pixels,sample.p2])assert(edges>48&&err===0);
      assert.deepEqual(warnings,[]);
    }
  }
  console.log("diagnostics",JSON.stringify(errors.slice(0,4)));
  assert.deepEqual(errors,[]);
  for(const key of ["kit","tree"]){
    const rows=samples.filter(v=>v.key===key).map(v=>v.sample);
    for(const r of rows.slice(1)){
      assert.deepEqual(r.calls,rows[0].calls);
      assert.deepEqual(r.tri,rows[0].tri);
    }
  }
  console.log("PASS main, shadow, distant trees, memory profile and full textures");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

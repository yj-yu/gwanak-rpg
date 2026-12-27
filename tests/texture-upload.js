// node tests/run.js tests/texture-upload.js
// Deleting the bound program is legal. Binding it a second time is not.
// Exercise the actual upload state guard with Chromium's WebGL driver.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const src=fs.readFileSync("mem-diet.js","utf8");
const i=src.indexOf("const deadP="),j=src.indexOf("const readTex=",i);
assert(i>0&&j>i);
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage();
    const run=await page.evaluate(source=>{
      const gl=document.createElement("canvas").getContext("webgl2");
      if(!gl)throw Error("WebGL2 unavailable");
      const guarded=new Function("gl","C2",source+"\nreturn guarded;")(gl,WebGL2RenderingContext.prototype);
      function program(){
        const p=gl.createProgram();
        for(const [k,body] of [[gl.VERTEX_SHADER,"void main(){gl_Position=vec4(1.0);}"],
          [gl.FRAGMENT_SHADER,"precision highp float;out vec4 c;void main(){c=vec4(1.0);}"]]){
          const shader=gl.createShader(k);
          gl.shaderSource(shader,"#version 300 es\n"+body);
          gl.compileShader(shader);gl.attachShader(p,shader);gl.deleteShader(shader);
        }
        gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
        return p;
      }
      const p=program(),q=program(),read=gl.getParameter.bind(gl);
      const tex2=gl.createTexture(),array=gl.createTexture(),buf=gl.createBuffer();
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex2);gl.bindTexture(gl.TEXTURE_2D_ARRAY,array);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,buf);gl.activeTexture(gl.TEXTURE3);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,13);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.useProgram(p);gl.deleteProgram(p);
      const bound=read(gl.CURRENT_PROGRAM)===p,retired=gl.getProgramParameter(p,gl.DELETE_STATUS);
      let checks=0,binds=0;
      const use=gl.useProgram.bind(gl);
      gl.getParameter=k=>{checks++;return read(k);};
      gl.useProgram=x=>{binds++;use(x);};
      const before=gl.getError();
      guarded(()=>{
        gl.activeTexture(gl.TEXTURE0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);
        gl.bindTexture(gl.TEXTURE_2D,null);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);
      },true);
      const upload={err:gl.getError(),checks,binds,
        program:read(gl.CURRENT_PROGRAM)===p,buf:read(gl.PIXEL_UNPACK_BUFFER_BINDING)===buf,
        row:read(gl.UNPACK_ROW_LENGTH),flip:read(gl.UNPACK_FLIP_Y_WEBGL),unit:read(gl.ACTIVE_TEXTURE)===gl.TEXTURE3};
      gl.activeTexture(gl.TEXTURE0);
      upload.tex2=read(gl.TEXTURE_BINDING_2D)===tex2;upload.array=read(gl.TEXTURE_BINDING_2D_ARRAY)===array;
      guarded(()=>gl.useProgram(q));
      const released=read(gl.CURRENT_PROGRAM)===null;
      gl.useProgram(q);guarded(()=>gl.useProgram(null));
      return {before,bound,retired,upload,released,program:read(gl.CURRENT_PROGRAM)===q,err:gl.getError()};
    },src.slice(i,j));
    console.log(JSON.stringify(run));
    assert(run.bound&&run.retired);assert.equal(run.before,0);
    const u=run.upload;
    assert.equal(u.err,0);assert.equal(u.binds,0);assert(u.checks<=14);
    assert(u.program&&u.buf&&u.row===13&&u.flip&&u.unit&&u.tex2&&u.array);
    assert(run.released&&run.program);assert.equal(run.err,0);
    console.log("PASS bound program and unrelated draw state untouched during upload");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

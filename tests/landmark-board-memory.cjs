// node tests/landmark-board-memory.cjs
// Only a distinct, completed mobile copy may replace the original canvas.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const exercise=require("./landmark-water-init.cjs");
const code=fs.readFileSync(require.resolve("../perf.js"),"utf8");
const a=code.indexOf("function guardMobileTextures()"),z=code.indexOf("function capRendererTextures()",a);
assert(a>0 && z>a);
const guard=Function("window","document","MOBILE","QS",code.slice(a,z)+"guardMobileTextures();");
for(const mode of ["desktop","full","error","mobile"]) {
  let board,copy,written=0,reads=0;
  const w=exercise(false,b=>{
    const create=b.document.createElement;
    b.document.createElement=type=>{
      const el=create(type);
      if(type!=="canvas")return el;
      el.tagName="CANVAS";
      const ctx=new Proxy({}, {get:(t,k)=>t[k]||(()=>{})});
      ctx.fillText=()=>{if(el===board)written++;};
      ctx.drawImage=src=>{
        if(src!==board)return;
        assert.equal(src.width,1024);
        assert(written>0,"empty board was copied");
        reads++;
        if(mode==="error")throw Error("no copy");
        copy=el;
      };
      el.getContext=()=>{if(el.width===1024 && el.height===1024)board=el;return ctx;};
      return el;
    };
    guard(b,b.document,mode!=="desktop",new URLSearchParams(mode==="full"?"mobtex=full":""));
  });
  const installed=new Set();
  w.__g.scene.traverse(o=>{if(o.material?.map)installed.add(o.material.map.image);});
  const used=mode==="mobile"?copy:board;
  assert(used && installed.has(used));
  assert.equal(used.width,mode==="mobile"?512:1024);
  assert.equal(used.height,used.width);
  assert.equal(reads,mode==="mobile"||mode==="error"?1:0);
  if(copy)assert.equal(board.width*board.height,0,"temporary sign canvas still has pixels");
  console.log("PASS",mode,"installed sign",used.width,"source",board.width);
}

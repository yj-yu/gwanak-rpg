// node tests/zone-atlas-memory.cjs
// Draw the same banner and follow the real mobile texture guard through publication.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const zone=read("zone-assets.js"),perf=read("perf.js");
function section(code,a,b){
  const from=code.indexOf(a),to=code.indexOf(b,from);
  assert(from>=0 && to>from,a);
  return code.slice(from,to);
}
const guard=Function("window","document","MOBILE","QS",
  section(perf,"function guardMobileTextures()","function capRendererTextures()")+"guardMobileTextures();");
const build=Function("T","document",[
  section(zone,"const AW=1024","function drawPosters("),
  'const signMat={},first=drawBanner("eng");',
  section(zone,"const atex=new T.CanvasTexture(acv);","/*"),
  "const API={},ZONES=[],RX0=0,RZ0=0,RW=1,RH=1,root={};",
  section(zone,"API._dbg={ZONES","API.stats={zones"),
  "return {first,signMat,dbg:API._dbg};"
].join("\n"));
for(const mode of ["desktop","full","failed","phone"]){
  const T={...require("../three.min.js")},canvases=[];
  const document={createElement(type){
    assert.equal(type,"canvas");
    const c={tagName:"CANVAS",words:[]};
    const ctx=new Proxy({
      measureText:()=>({width:220}),
      fillText:t=>c.words.push(t),
      drawImage:src=>{
        if(mode==="failed")throw Error("no copy");
        c.words=src.words.slice();
      }
    },{get:(o,k)=>o[k]??(()=>{})});
    c.getContext=()=>ctx;
    canvases.push(c);return c;
  }};
  guard({THREE:T},document,mode!=="desktop",new URLSearchParams(mode==="full"?"mobtex=full":""));
  const {first,signMat,dbg}=build(T,document);
  const live=signMat.map.image,small=mode==="phone";
  assert.equal(live,canvases[small?1:0]);
  assert.equal(live.width,small?512:1024);assert.equal(live.height,live.width);
  assert.equal(live.words.length,2);
  assert.equal(first,dbg.CELL.ban_eng);
  assert.equal(first.u1,511.5/1024);
  if(small)assert.equal(canvases[0].width*canvases[0].height,0,"duplicate full-size banner retained");
  assert.equal(dbg.atlas,live,"inspect the image on the material");
  console.log("PASS",mode,live.width,canvases[0].width);
}

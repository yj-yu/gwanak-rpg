// node tests/legend-retired-art.cjs
// Exercise the real story illustration renderer and error listener; no GPU required.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=n=>fs.readFileSync(path.join(__dirname,"..",n),"utf8");
const source=read("legends.js");
const start=source.indexOf("const retiredArt="),end=source.indexOf("function runStep(",start);
assert.ok(start>=0&&end>start,"retired art guard exists");
let handler=null,capture=false;
const doc={addEventListener(type,fn,cap){assert.equal(type,"error");handler=fn;capture=cap;}};
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const {artHTML}=new Function("document","E",source.slice(start,end)+";return {artHTML};")(doc,E);
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
for(const url of ["art/chuno-sunset-gate.jpg","art/gwanak-winter-snow-gate.jpg","./art/gwanak-winter-snow-gate.jpg?v=old","https://game.local/art/chuno-sunset-gate.jpg#old","ART/CHUNO-SUNSET-GATE.JPG"])check(artHTML(url)==="","blocked retired art "+url);
check(artHTML("")==="","empty art renders nothing");
check(artHTML("art/gwanak-library-spring.jpg").includes('src="art/gwanak-library-spring.jpg"'),"unrelated artwork unchanged");
check(capture&&typeof handler==="function","image errors captured");
let removed=0;handler({target:{tagName:"IMG",closest:s=>s===".lg-art"?{remove(){removed++;}}:null}});
check(removed===1,"failed story image removes entire figure");
handler({target:{tagName:"IMG",closest:()=>null}});handler({target:{tagName:"DIV"}});check(removed===1,"unrelated elements untouched");
// Those three packs have since been retired. Check every loadable pack and
// keep the saved-memory checks above, including URLs with old cache keys.
const files=JSON.parse(read("legends/index.json")).packs;
check(files.length>0&&new Set(files).size===files.length,"unique active packs");
for(const f of files){
 const raw=read("legends/"+f);const pack=JSON.parse(raw);
 check(!/chuno-sunset-gate\.jpg|gwanak-winter-snow-gate\.jpg/.test(raw),"no deleted image references "+f);
 if(pack.itemsOnly)check(Object.keys(pack.items||{}).length>0,"legacy items preserved "+f);
 else check(["legends","eggs","events","apparitions"].some(k=>Array.isArray(pack[k])&&pack[k].length>0),"content still present "+f);
}
console.log("PASS: "+checks+" story illustration checks");

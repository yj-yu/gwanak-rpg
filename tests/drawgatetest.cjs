#!/usr/bin/env node
/* 문지기(draw-gate.js): 새로 보이는 물체를 나눠 들이고, 잠시 뒤에는 문지기를 끈 것과 같은 화면이 되는지. node tests/drawgatetest.cjs [화면 폴더] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),out=process.argv[2],TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const b=await pw.chromium.launch({executablePath:["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),p=await b.newPage({viewport:{width:800,height:450}}),er=[];p.on("pageerror",e=>er.push(e.message.slice(0,200)));
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&gfx=low`,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.__g?.renderer&&window.GFX?.ready&&document.getElementById("loading")?.hidden,null,{timeout:400000});await p.waitForTimeout(20000);
  const R=[];for(const [i,[x,z]] of [[0,-300],[330,-120],[60,480]].entries()){
    const r=await p.evaluate(async([x,z])=>{const g=__g,w=ms=>new Promise(k=>setTimeout(k,ms));try{g.closeCard()}catch(e){}g.setSpeed(0);const h0=DrawGate.stats().held;Object.assign(g.P,{x,z,route:[],mt:null});await w(12000);
      const raf=window.requestAnimationFrame,q=[];window.requestAnimationFrame=f=>{q.push(f);return 0;};await w(700);const n=()=>{g.renderer.render(g.scene,g.camera);return [g.renderer.info.render.triangles,g.renderer.domElement.toDataURL("image/jpeg",.85)];};
      const a=n(),f=T=>T;DrawGate.off=true;const c=n();DrawGate.off=false;window.requestAnimationFrame=raf;for(const f of q)raf(f);return {a:a[0],c:c[0],held:DrawGate.stats().held-h0,u:a[1]};},[x,z]);
    if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,i+".jpg"),Buffer.from(r.u.split(",")[1],"base64"));}delete r.u;R.push(r);}
  const s=await p.evaluate(()=>DrawGate.stats());let bad=0;for(const [n,v] of [["나눠 들임",s.held>20&&s.in>20],["12초 뒤에는 끈 것과 같은 삼각형 수",R.every(r=>Math.abs(r.a-r.c)<=r.c*.01)],["오류 없음",!er.length]]){console.log(v?"  통과":"실패",n);if(!v)bad++;}console.log(JSON.stringify(R),JSON.stringify(s),er.slice(0,4));await b.close();sv.close();process.exit(bad?1:0);
});

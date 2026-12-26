#!/usr/bin/env node
/* 메모리 줄이기 전후 화면 비교: 같은 자리, 같은 카메라로 찍는다. node tests/dietshots.cjs <폴더> <이름> [주소에 더할 것, 끄려면 diet=0] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),[out="/tmp/dietshots",name="on",extra=""]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
// 자리: [플레이어 x,z, 눈 높이, 바라볼 x,z, 바라볼 높이]
const V=[[-56,200,14,-20,110,8],[40,330,22,60,470,12],[-10,-420,10,0,-560,8],[330,560,40,250,700,15],[0,0,60,0,300,0]];
if(process.env.ONLY)V.splice(0,99,V[+process.env.ONLY]);
sv.listen(0,"127.0.0.1",async()=>{
  const b=await pw.chromium.launch({executablePath:["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),p=await b.newPage({viewport:{width:960,height:540}}),er=[];p.on("pageerror",e=>{const t=e.message.slice(0,120)+" "+(e.stack||"").split("\n").slice(1,5).map(x=>x.trim().replace(/http.*\//,"")).join(" < ");if(!er.includes(t))er.push(t);});p.on("console",m=>{if(/mem-diet|static-batch|GL_INVALID|CONTEXT_LOST/.test(m.text()))er.push(m.text().slice(0,250));});
  await p.addInitScript(()=>{const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,a){if(/webgl2/.test(k)&&this.id==="c")a={...a,preserveDrawingBuffer:true};const g=gc.call(this,k,a);if(g&&this.id==="c"&&!g.__n){g.__n=1;
    for(const n of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){const o=g[n];g[n]=function(...b){if(window.__nodraw&&!(n==="drawArrays"&&b[2]===3))return;return o.apply(g,b);};}const ge=g.getExtension;g.getExtension=function(k){const e=ge.call(g,k);if(e&&/multi_draw/.test(k)&&!e.__m){e.__m=1;for(const n in e)if(typeof e[n]==="function"){const o=e[n];e[n]=function(...b){if(!window.__nodraw)return o.apply(e,b);};}}return e;};}return g;};window.__nodraw=true;});
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));if(p.routeWebSocket)await p.routeWebSocket(/workers\.dev/,w=>{try{w.close();}catch(e){}});
  await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&gfx=high&${extra}`,{waitUntil:"commit"});await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:300000});
  for(let i=0;i<300;i++){const s=await p.evaluate(()=>[window.IdleMods?IdleMods.done.length===IdleMods.list.length:true,window.BuildQueue?BuildQueue.pending:0]);if(s[0]&&!s[1]&&i>4)break;try{const e=p.getByRole("button",{name:/합격통지서를 내민다/});if(await e.isVisible())await e.click({timeout:1500});}catch(e){}await p.waitForTimeout(1500);}
  // 끝까지 기다린다: 다 짓고, 물체 수가 1분 넘게 그대로이고, 줄이기가 멎을 때까지. 못 끝내면 찍지 않고 실패한다(덜 된 화면끼리 견주면 헛일)
  await p.evaluate(v=>{Object.assign(__g.P,{x:v[0],z:v[1],route:[],mt:null});},V[0]);
  let same=0,last=null,ok=false;for(let i=0;i<600&&!ok;i++){await p.waitForTimeout(3000);const q=await p.evaluate(()=>{let n=0;__g.scene.traverse(()=>n++);const D=window.MemDiet,on=D&&!D.off,s=on?D.stats():null;return {n,b:(!window.IdleMods||IdleMods.done.length===IdleMods.list.length)&&!(window.BuildQueue?.pending>0),d:!on||s.geo>40&&!s.vault?.wait,geo:s?Math.round(s.geo/5):0};});
    const k=String(q.geo);same=q.b&&q.d&&k===last?same+1:0;last=k;ok=same>9;if(i%20===0)console.log("기다림",i*3,JSON.stringify(q));}
  if(!ok){console.log("오류 끝나지 않음",er.slice(0,8));await b.close();process.exit(2);}
  await p.waitForTimeout(8000);console.log(name,JSON.stringify(await p.evaluate(()=>{const s=window.MemDiet?.stats();if(s)delete s.woke;return s;})));
  for(let i=0;i<V.length;i++){const url=await p.evaluate(async v=>{const g=__g,w=ms=>new Promise(k=>setTimeout(k,ms));try{g.closeCard()}catch(e){}g.setSpeed(0);g.t=28*1440+780;Object.assign(g.P,{x:v[0],z:v[1],route:[],mt:null});await w(25000);
      const raf=window.requestAnimationFrame;let q=[];window.requestAnimationFrame=f=>{q.push(f);return 0;};await w(1500);const C=g.camera,y=g.hAt(v[0],v[1]);
      for(let k=0;k<3;k++){window.__nodraw=k<2;C.position.set(v[0],y+v[2],v[1]);C.lookAt(v[3],g.hAt(v[3],v[4])+v[5],v[4]);C.updateMatrixWorld();g.skyDome.position.copy(C.position);/* 하늘 돔은 게임 루프가 옮긴다. 안 옮기면 먼 산을 파고든다 */g.renderer.render(g.scene,C);await w(300);}
      const u=g.renderer.domElement.toDataURL("image/png");window.__nodraw=true;window.requestAnimationFrame=raf;for(const f of q)raf(f);return u;},V[i]);fs.writeFileSync(path.join(out,`${name}-${i}.png`),Buffer.from(url.split(",")[1],"base64"));console.log("찍음",i,JSON.stringify(await p.evaluate(()=>{const s=window.MemDiet?.stats();return !s||s.off?0:[s.pack?.n,s.held,s.geo,s.scrap,s.stream];})));}
  console.log("오류",er.slice(0,8));await b.close();sv.close();process.exit(er.length?1:0);
});

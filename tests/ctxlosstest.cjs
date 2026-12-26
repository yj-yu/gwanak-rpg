#!/usr/bin/env node
/* 그래픽 메모리를 빼앗겨도(context lost) 페이지를 다시 읽지 않고 제자리에서 화면을 되살리는지. node tests/ctxlosstest.cjs [주소에 더할 것] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),extra=process.argv[2]||"",TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const b=await pw.chromium.launch({executablePath:["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),c=await b.newContext({viewport:{width:390,height:700},isMobile:true,hasTouch:true}),p=await c.newPage(),er=[];let loads=0;
  p.on("pageerror",e=>er.push(e.message.slice(0,200)));p.on("framenavigated",f=>{if(f===p.mainFrame())loads++;});
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));if(p.routeWebSocket)await p.routeWebSocket(/workers\.dev/,w=>{try{w.close();}catch(e){}});
  await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&gfx=low&${extra}`,{waitUntil:"commit"});await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:300000});
  for(let i=0;i<60;i++){const s=await p.evaluate(()=>__g.renderer.info.render.frame);if(s>60)break;await p.waitForTimeout(1500);}await p.waitForTimeout(+process.env.WAIT||8000);
  const n0=loads,out=[];
  for(let k=0;k<2;k++){
    await p.evaluate(()=>{const g=__g.renderer.getContext();window.__lx=window.__lx||g.getExtension("WEBGL_lose_context");__lx.loseContext();});await p.waitForTimeout(3000);
    const lost=await p.evaluate(()=>__g.renderer.getContext().isContextLost());await p.evaluate(()=>__lx.restoreContext());await p.waitForTimeout(+process.env.BACK||15000);
    out.push(await p.evaluate(l=>{const R=__g.renderer,g=R.getContext(),f=R.info.render.frame;R.setRenderTarget(null);R.render(__g.scene,__g.camera);const s=new Uint8Array(4),set=new Set();for(let i=0;i<40;i++){g.readPixels(Math.floor(g.drawingBufferWidth*((i*7)%40)/40),Math.floor(g.drawingBufferHeight*i/40),1,1,g.RGBA,g.UNSIGNED_BYTE,s);set.add(s.join());}return {lost:l,back:!g.isContextLost(),colors:set.size,calls:R.info.render.calls,frame:f};},lost));}
  const T=[["잃은 것이 확인됨",out.every(o=>o.lost)],["제자리에서 되살아남",out.every(o=>o.back)],["화면이 다시 그려짐",out.every(o=>o.colors>8)],["페이지를 다시 읽지 않음",loads===n0],["오류 없음",!er.length]];
  console.log(JSON.stringify(out),"불러온 횟수",loads);let bad=0;for(const [n,ok] of T){console.log(ok?"  통과":"실패",n);if(!ok)bad++;}if(er.length)console.log(er.slice(0,6));await b.close();sv.close();process.exit(bad?1:0);
});

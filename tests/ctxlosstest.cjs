#!/usr/bin/env node
/* 그래픽 메모리를 빼앗겨도(context lost) 페이지를 다시 읽지 않고 제자리에서 화면을 되살리는지. node tests/ctxlosstest.cjs [주소에 더할 것] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),extra=process.argv[2]||"",TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const b=await pw.chromium.launch({executablePath:["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),c=await b.newContext({viewport:{width:390,height:700},isMobile:true,hasTouch:true}),p=await c.newPage(),er=[];let loads=0;
  p.on("pageerror",e=>er.push(e.message.slice(0,200)));p.on("framenavigated",f=>{if(f===p.mainFrame())loads++;});
  // 기다리는 동안은 그리기만 건너뛰어 빨리 돌린다(GEO 를 줄 때)
  if(process.env.GEO)await p.addInitScript(()=>{window.__nodraw=true;const P=WebGL2RenderingContext.prototype;for(const n of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){const o=P[n];P[n]=function(...b){if(!window.__nodraw)return o.apply(this,b);};}const ge=P.getExtension;P.getExtension=function(k){const e=ge.call(this,k);if(e&&/multi_draw/.test(k)&&!e.__m){e.__m=1;for(const n in e)if(typeof e[n]==="function"){const o=e[n];e[n]=function(...b){if(!window.__nodraw)return o.apply(e,b);};}}return e;};});
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));if(p.routeWebSocket)await p.routeWebSocket(/workers\.dev/,w=>{try{w.close();}catch(e){}});
  await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&gfx=low&${extra}`,{waitUntil:"commit"});await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:300000});
  for(let i=0;i<60;i++){const s=await p.evaluate(()=>__g.renderer.info.render.frame);if(s>60)break;await p.waitForTimeout(1500);}await p.waitForTimeout(+process.env.WAIT||8000);
  // The size also includes compressed arrays. They do not need a device
  // backup. Count distinct live, committed attributes before requiring
  // more than forty recoveries. Reading .array here would wake them up.
  let backed=0;
  if(process.env.GEO)for(let i=0;i<170;i++){
    try{
      const e=p.getByRole("button",{name:/합격통지서를 내민다/});
      if(await e.isVisible())await e.click({timeout:1500});
    }catch(e){}
    const v=await p.evaluate(limit=>{
      const s=MemDiet.stats(),attrs=new Set();
      const add=a=>{if(a&&MemDiet._.slim.get(a)?.key)attrs.add(a);};
      if(s.geo>limit&&s.vault.n>40&&!s.vault.wait)__g.scene.traverse(m=>{
        const g=m.geometry;if(!g?.attributes)return;
        add(g.index);for(const k in g.attributes)add(g.attributes[k]);
      });
      return {mb:s.geo,vault:s.vault,backed:attrs.size,build:window.BuildQueue?.pending};
    },+process.env.GEO);
    backed=v.backed;
    if(i%10===0||backed>40)console.log("정점",JSON.stringify(v));
    if(backed>40)break;
    await p.waitForTimeout(3000);
  }
  await p.evaluate(()=>{window.__nodraw=false;});const n0=loads,out=[];
  for(let k=0;k<2;k++){
    await p.evaluate(()=>{const g=__g.renderer.getContext();window.__lx=window.__lx||g.getExtension("WEBGL_lose_context");__lx.loseContext();});await p.waitForTimeout(3000);
    const lost=await p.evaluate(()=>__g.renderer.getContext().isContextLost());await p.evaluate(()=>__lx.restoreContext());await p.waitForTimeout(+process.env.BACK||15000);
    out.push(await p.evaluate(l=>{const R=__g.renderer,g=R.getContext(),f=R.info.render.frame;R.setRenderTarget(null);R.render(__g.scene,__g.camera);const s=new Uint8Array(4),set=new Set();for(let i=0;i<40;i++){g.readPixels(Math.floor(g.drawingBufferWidth*((i*7)%40)/40),Math.floor(g.drawingBufferHeight*i/40),1,1,g.RGBA,g.UNSIGNED_BYTE,s);set.add(s.join());}return {lost:l,back:!g.isContextLost(),colors:set.size,calls:R.info.render.calls,frame:f,err:g.getError()};},lost));}
  const T=[["잃은 것이 확인됨",out.every(o=>o.lost)],["제자리에서 되살아남",out.every(o=>o.back)],["화면이 다시 그려짐",out.every(o=>o.colors>8)],["그래픽 장치 오류 없음",out.every(o=>o.err===0)],["페이지를 다시 읽지 않음",loads===n0],["오류 없음",!er.length]];const V=await p.evaluate(()=>window.MemDiet?.stats().vault);console.log(JSON.stringify(V));if(process.env.GEO)T.push(["확정된 정점 백업을 충분히 준비",backed>40],["되살릴 수 있는 것만 놓음",await p.evaluate(()=>MemDiet.restores)],["놓았던 정점이 백업에서 그대로 돌아옴",V.back>40&&!V.bad/* 접어 둔 배열은 백업에서 돌아올 일이 없다 */]);
  console.log(JSON.stringify(out),"불러온 횟수",loads);let bad=0;for(const [n,ok] of T){console.log(ok?"  통과":"실패",n);if(!ok)bad++;}if(er.length)console.log(er.slice(0,6));await b.close();sv.close();process.exit(bad?1:0);
});

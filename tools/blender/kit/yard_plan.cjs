#!/usr/bin/env node
/* kit/yard-spots.json 다시 만들기: 게임을 화면 없이 한 번 띄워 yard_plan.js 를 돌린다. 도로나 건물 모형이 크게 바뀐 뒤에 한 번.
   node tools/blender/kit/yard_plan.cjs [내보낼 파일]      (띄우기 5~8분, 고르기 20~40분. 메모리를 아끼려고 그림은 1x1 로 받고 깊이만 그린다)
   진행은 화면에 찍히고, 도중에 끊겨도 마지막 1분까지의 결과가 <파일>.part 에 남는다 */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require(process.env.PLAYWRIGHT||"/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,"../../.."),OUT=path.resolve(process.argv[2]||path.join(ROOT,"kit/yard-spots.json")),t0=Date.now(),L=m=>console.log(((Date.now()-t0)/1000|0)+"s "+m);
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".wasm":"application/wasm"};
const DOT=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==","base64");
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(new URL(q.url,"http://x").pathname));if(/\.(png|jpe?g|webp)$/i.test(f)){r.setHeader("content-type","image/png");return r.end(DOT);}
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
sv.listen(+process.env.PORT||0,"127.0.0.1",async()=>{let b;try{
  const exe=process.env.CHROME||["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f));
  b=await pw.chromium.launch({executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(600000);p.on("pageerror",e=>L("오류 "+e.message.slice(0,200)));
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));
  await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&gfx=high&yardlog=1`,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.__g&&window.__g.renderer,null,{timeout:300000});L("게임 뜸");
  await p.evaluate(()=>{const r=__g.renderer,D=new THREE.MeshDepthMaterial();window.__realRender=r.render;let n=0;r.shadowMap.enabled=false;r.setSize(160,100,false);
    r.render=function(...a){if(a[0]!==__g.scene||n++%150)return;const s=a[0],o=s.overrideMaterial;s.overrideMaterial=D;try{return window.__realRender.apply(r,a);}finally{s.overrideMaterial=o;}};
    window.requestIdleCallback=f=>setTimeout(()=>f({timeRemaining:()=>30,didTimeout:false}),0);});
  for(let i=0;i<500;i++){const s=await p.evaluate(()=>window.KitYard?[KitYard.state,!!KitYard.ready,KitYard.error,BuildQueue.pending]:null);if(i%20===0)L(JSON.stringify(s));if(s&&s[0]==="off")throw new Error("부품을 못 받음: "+s[2]);if(s&&s[1]&&!s[3])break;
    for(const f of [()=>p.locator('#gm-title [data-a="new"]'),()=>p.getByRole("button",{name:/합격통지서를 내민다/})])try{const e=f();if(await e.isVisible())await e.click({timeout:1500});}catch(e){}
    await p.waitForTimeout(1500);}
  await p.evaluate(()=>{try{__g.closeCard();}catch(e){}__g.setSpeed(0);});L("자리 고르기 시작");
  await p.evaluate(fs.readFileSync(path.join(__dirname,"yard_plan.js"),"utf8"));await p.evaluate(()=>{YardPlan.run().then(n=>{YardPlan.fin=n;},e=>{YardPlan.fin=-1;YardPlan.error=String(e&&e.stack||e);});});
  const pack=J=>'{"v":1,"items":[\n'+J.items.map(q=>JSON.stringify(q)).join(",\n")+'\n],"fix":'+JSON.stringify(J.fix)+"}\n";
  for(;;){await p.waitForTimeout(60000);const s=await p.evaluate(()=>[YardPlan.fin,YardPlan.state,YardPlan.error||null,YardPlan.blind,YardPlan.out(),YardPlan.stop]);fs.writeFileSync(OUT+".part",pack(s[4]));L(s[1]+(s[2]?" 오류 "+s[2].slice(0,200):"")+(s[3]?" 못 본 곳 "+s[3]:""));
    if(s[2]||s[5]||s[0]<0)throw new Error(s[2]||"자리 고르기 중단");
    if(s[0]!=null){
      const result=await p.evaluate(()=>({log:YardPlan.log,stuck:YardPlan.stuck.length,seen:YardPlan.seen,odd:YardPlan.odd}));
      fs.renameSync(OUT+".part",OUT);console.log(JSON.stringify(result));break;
    }
  }
  }catch(e){console.error(String(e&&e.stack||e));process.exitCode=1;}await b?.close().catch(()=>{});sv.close();});

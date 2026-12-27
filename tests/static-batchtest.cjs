#!/usr/bin/env node
/* static-batch.js 시험: 묶어 그린 화면과 원래 화면이 같은지, 바뀐 물체가 풀리는지. node tests/static-batchtest.cjs [화면.png] */
const http=require("http"),fs=require("fs"),path=require("path");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),TY={".html":"text/html; charset=utf-8",".js":"text/javascript"};
const sv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{"content-type":TY[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(s);});
sv.listen(0,"127.0.0.1",async()=>{
  // 임시 일반 프로필로 실제 IndexedDB 복구를 검사한다. 비공개 창은 백업 한도에 걸릴 수 있다.
  const exe=process.env.CHROME||["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),b=await pw.chromium.launchPersistentContext("",{viewport:{width:640,height:400},executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--js-flags=--expose-gc"]});let bad=0;
  for(const q of ["","?batchmd=0"]){const p=await b.newPage(),er=[];p.on("console",m=>{if(m.type()==="warning"&&/static-batch/.test(m.text()))console.log(m.text().slice(0,400));});p.on("pageerror",e=>er.push(e.message));p.on("console",m=>{if((m.type()==="error"||m.type()==="warning")&&!/deprecated|favicon|404|Performance/.test(m.text()))er.push(m.text().slice(0,900));});
    await p.goto(`http://127.0.0.1:${sv.address().port}/tests/static-batch.html${q}`);await p.waitForFunction("window.ready");if(!await p.evaluate(()=>!!window.test)){console.log("화면 준비 실패",er);bad++;continue;}const r=await p.evaluate(()=>window.test());if(process.argv[2]&&!q)await p.screenshot({path:process.argv[2]});
    const ok=[["묶음이 생김",r.stats.groups>0&&r.stats.veiled>60],["화면이 같음",r.same[0]<250],["호출이 줄음",q?true:r.on[0]<r.off[0]*.4],["바뀐 뒤에도 같음",r.changed[0]<250],["움직인 것이 풀림",r.after.veiled<r.stats.veiled],["놓은 정점이 돌아옴",r.stored===16&&r.wake>10&&r.back<.009],["광선 검사",r.hits>0],["쉬는 물체 자리",r.rest.every(n=>n===0)],["오류 없음",!er.length&&!r.err&&!r.on[2]]];
    console.log(q||"다중 그리기",JSON.stringify(r));for(const [n,v] of ok){console.log(v?"  통과":"  실패",n);if(!v)bad++;}if(er.length)console.log([...new Set(er)].join("\n").slice(0,3000));await p.close();}
  await b.close();sv.close();process.exit(bad?1:0);
});

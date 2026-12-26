#!/usr/bin/env node
/* 튕김 기록기: 탭이 죽은 뒤 다시 열면 까닭을 가리고 알려 주는지. node tests/blackboxtest.cjs [화면 폴더] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),out=process.argv[2],TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const b=await pw.chromium.launch({executablePath:["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),c=await b.newContext({viewport:{width:390,height:760},isMobile:true,hasTouch:true}),er=[],T=[],ok=(n,v,x)=>{T.push(!!v);console.log(v?"  통과":"실패",n,x===undefined?"":JSON.stringify(x));};
  await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));const url=`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0`;
  let p=await c.newPage();p.on("pageerror",e=>er.push(e.message.slice(0,200)));
  const up=()=>p.waitForFunction(()=>window.__g?.renderer&&window.GFX?.ready&&window.BlackBox.me.mem?.tex>0,null,{timeout:300000});
  await p.goto(url,{waitUntil:"commit"});await up();const a=await p.evaluate(()=>({m:BlackBox.live(),safe:BlackBox.safe,tier:GFX.tier,n:BlackBox.hist.length}));ok("그림칩에 올린 양을 셈",a.m.tex>5&&a.m.buf>5&&a.m.sum>50,a);ok("처음에는 가벼운 모드가 아님",a.safe===0&&!a.n);
  // 새로고침은 튕김이 아니다
  await p.reload({waitUntil:"commit"});await up();const r=await p.evaluate(()=>({k:BlackBox.prev?.kind,note:!!document.getElementById("bbx-note"),safe:BlackBox.safe}));ok("새로고침은 튕김으로 세지 않음",r.k==="user"&&!r.note&&!r.safe,r);
  // 탭이 죽음: 마지막 기록에 닫은 흔적이 없는 상태를 만든다(진짜 죽이면 탭 번호가 남지 않는 시험 환경이라서)
  const die=async f=>{await p.evaluate(f=>{const m=BlackBox.me,o=Storage.prototype.setItem;const k=Object.keys(localStorage).find(k=>k.startsWith("gwanak.box.cur."));const d=JSON.parse(JSON.stringify(m));Object.assign(d,{bye:null,vis:true,play:true,stage:"play",beat:Date.now()},f);const t=JSON.stringify(d);o.call(localStorage,k,t);Storage.prototype.setItem=function(q,v){if(q!==k)return o.call(this,q,v);};},f||{});await p.reload({waitUntil:"commit"});await up();return p.evaluate(()=>({k:BlackBox.prev?.kind,safe:BlackBox.safe,tier:GFX.tier,mode:GFX.mode,saved:localStorage.getItem("gwanak.gfx.v1")}));};
  let d=await die();ok("게임 중 죽으면 메모리로 가림",d.k==="mem"&&d.safe===1,d);await p.waitForSelector("#bbx-note",{timeout:20000}).then(()=>ok("알림이 뜸",true),()=>ok("알림이 뜸",false));
  if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,"note.png")}).catch(()=>{});}
  await p.evaluate(()=>document.querySelector("#bbx-note [data-b=more]").click());ok("자세히 창",await p.evaluate(()=>!!document.querySelector("#bbx details")&&/gwanak-rpg black box/.test(BlackBox.report())));if(out)await p.screenshot({path:path.join(out,"panel.png")}).catch(()=>{});
  d=await die({lost:true});ok("그래픽 끊김으로 가림, 두 번째는 더 가볍게",d.k==="gpu"&&d.safe===2&&d.tier==="ultralow"&&!d.saved,d);
  d=await die({vis:false});ok("다른 앱을 보는 사이는 따로 셈",d.k==="bg",d);
  // 오류 기록
  await p.evaluate(()=>setTimeout(()=>{throw new Error("시험 오류");},0));await p.waitForTimeout(500);ok("오류를 적음",await p.evaluate(()=>BlackBox.me.ev.some(e=>e[1]==="error"&&/시험 오류/.test(e[2]))));
  ok("다른 오류 없음",!er.filter(e=>!/시험 오류/.test(e)).length,er.slice(0,4));await b.close();sv.close();process.exit(T.every(Boolean)?0:1);
});

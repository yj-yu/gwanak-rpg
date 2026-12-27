// 서버 없이 테스트 돌리기: http://game.local/ 요청을 이 폴더의 파일로 바로 답한다.
// 사용: node tests/run.js tests/playtest.js [출력폴더]   (테스트에는 URL로 http://game.local/index.html 이 넘어간다)
const path=require('path'),fs=require('fs');const pw=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.svg':'image/svg+xml','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
// 테스트가 실제 운영 서버(workers.dev)에 손님으로 붙지 않게 막는다. 붙으면 1.2초 뒤 함께하기 로비가 떠서 화면을 가린다(BUG-002). NET=1이면 허용
async function blockProdWS(target){if(process.env.NET||!target.routeWebSocket)return;await target.routeWebSocket(/workers\.dev/,ws=>{try{ws.close();}catch(_){}});}
async function serve(target){
  // 소프트웨어 그림칩은 압축 그림(BC7)을 읽는 것이 6배 느려 시험이 모두 시간을 넘긴다. 압축만 끈다(DIET=1 이면 켠다)
  if(process.env.DIET!=='1')await target.addInitScript(()=>{window.__dietTest='geo,scrap,canvas';});
  await blockProdWS(target);await target.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await target.route('http://game.local/**',route=>{const u=new URL(route.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));if(process.env.NO_ASSETS&&u.pathname==='/assets.js')return route.fulfill({status:200,contentType:'text/javascript',body:''});if(process.env.NO_RPG&&u.pathname==='/rpg.js')return route.fulfill({status:200,contentType:'text/javascript',body:''});
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return route.fulfill({status:404,body:'not found'});
  route.fulfill({status:200,contentType:TYPES[path.extname(f).toLowerCase()]||'application/octet-stream',body:fs.readFileSync(f)});});}
const launch=pw.chromium.launch.bind(pw.chromium);
// Playwright 브라우저가 설치되지 않은 환경(클라우드 세션)에서는 시스템 Chrome을 쓴다. CHROME=<경로>로 직접 지정할 수도 있다
const sysChrome=()=>{if(process.env.CHROME)return process.env.CHROME;try{if(fs.existsSync(pw.chromium.executablePath()))return null;}catch(_){}return ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(f=>fs.existsSync(f))||null;};
pw.chromium.launch=async o=>{const exe=sysChrome();if(exe)o=Object.assign({},o,{executablePath:exe});const b=await launch(o);const nc=b.newContext.bind(b),np=b.newPage.bind(b);
  b.newContext=async(...a)=>{const c=await nc(...a);await serve(c);return c;};
  b.newPage=async(...a)=>{const p=await np(...a);await serve(p);return p;};return b;};
const test=path.resolve(process.argv[2]);const out=process.argv[3]||'.';
process.argv=[process.argv[0],test,'http://game.local/index.html',out];
require(test);

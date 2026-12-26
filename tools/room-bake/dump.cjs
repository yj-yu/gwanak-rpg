#!/usr/bin/env node
// 빛 굽기 1단계: node dump.cjs <저장소> <동[@층][:갈래]> <출력.bin>   방 하나를 캠퍼스 없이 띄워 삼각형과 빛을 뽑는다(그리지 않으므로 빠르다). bake.py 가 부른다
const fs=require('fs'),path=require('path'),http=require('http');let pw;for(const p of ['playwright','/opt/node22/lib/node_modules/playwright'])try{pw=require(p);break;}catch(e){}
const [wt,where0,out]=process.argv.slice(2),own=/^danfung/.test(where0)?where0:null,where=own?'46':where0,[at,kind]=where.split(':'),[dong,floor]=at.split('@'),ROOT=path.resolve(wt);// 36동 동아리방(danfung, danfung-jam)은 미리보기 주소가 없어 다른 방을 띄운 뒤 갈아탄다
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const sv=http.createServer((r,s)=>{const f=path.join(ROOT,decodeURIComponent(r.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.statusCode=404;return s.end();}s.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(s);});
sv.listen(0,'127.0.0.1',async()=>{const b=await pw.chromium.launch({...(fs.existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
 try{const p=await b.newPage({viewport:{width:800,height:800}});p.on('pageerror',e=>console.error('쪽 오류',e.message.slice(0,300)));
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await p.goto(`http://127.0.0.1:${sv.address().port}/interior.html?interior=${dong}${floor?'&floor='+floor:''}${kind?'&k='+kind:''}&server=off&sw=0&roombake=0&gfx=high`,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.Rooms?.live?.()&&Rooms.state().calls>0,null,{timeout:300000});
   if(own){await p.addScriptTag({url:'room-danfung.js'});await p.evaluate(async id=>{await Rooms.prepare(Rooms.defs[id]);Rooms.open(id);},own);await p.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,own,{timeout:300000});}
   await p.waitForTimeout(500);
  const r=await p.evaluate(eval('('+fs.readFileSync(path.join(__dirname,'dump.js'),'utf8').replace(/^\/\*[\s\S]*?\*\/\s*/,'')+')'));
  fs.writeFileSync(out,Buffer.from(r.data,'base64'));fs.writeFileSync(out+'.json',JSON.stringify(r.J));console.log(r.J.id,'삼각형',r.J.tris,'(방 것',r.J.own+')','창',r.J.windows.length,'등',r.J.lamps.length,'옛 등',r.J.lights.length);
 }catch(e){console.error('실패',String(e).slice(0,600));bad=1;}await b.close();sv.close();process.exit(bad);});

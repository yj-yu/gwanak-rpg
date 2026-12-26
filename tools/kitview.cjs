#!/usr/bin/env node
/* 부품 상자(kit) 부품을 게임 없이 몇 초 만에 찍는다.
   node tools/kitview.cjs out.jpg '{"family":"street","parts":["bollard"],"lod":0,"dir":[-0.35,0.38,1],"zoom":1,"wall":true}' ['{...}' ...]
   여러 장이면 out-1.jpg, out-2.jpg ... 환경변수 KIT_OUT=<묶음 폴더>(기본 kit/), SIZE=1280x800, LOW=1(저품질) */
const http=require("http"),fs=require("fs"),path=require("path"),os=require("os");let pw;try{pw=require("playwright");}catch(e){pw=require(process.env.PLAYWRIGHT||"/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),KIT=path.resolve(process.env.KIT_OUT||path.join(ROOT,"kit")),[out,...jobs]=process.argv.slice(2);
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png"};
const sv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split("?")[0]);let f=u.startsWith("/kit/")?path.join(KIT,u.slice(5)):path.join(ROOT,u);if(u.startsWith("/kit/")&&!fs.existsSync(f))f=path.join(ROOT,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{"content-type":TY[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(s);});
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser"].find(f=>fs.existsSync(f));let b;const fail=[];
  try{
    b=await pw.chromium.launch({executablePath:process.env.CHROME||exe,args:["--no-sandbox","--use-angle=swiftshader","--use-gl=angle","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
    const [w,h]=(process.env.SIZE||"1280x800").split("x").map(Number),p=await b.newPage({viewport:{width:w,height:h}});
    p.on("console",m=>{if(m.type()==="error"||m.type()==="warning")fail.push(m.text().slice(0,1500));});p.on("pageerror",e=>fail.push(String(e).slice(0,600)));
    await p.goto(`http://127.0.0.1:${sv.address().port}/tests/kitview.html${process.env.LOW?"?gfx=low":""}`);await p.waitForFunction("window.ready",null,{timeout:60000});
    for(let i=0;i<jobs.length;i++){const o=JSON.parse(jobs[i]);if(process.env.LOW)o.low=1;const r=await p.evaluate(o=>window.view(o),o),f=jobs.length>1?out.replace(/(\.\w+)$/,`-${i+1}$1`):out;await p.screenshot({path:f,type:"jpeg",quality:90});console.log(f,JSON.stringify(r));}
  }catch(e){fail.push(String(e).slice(0,800));}
  if(fail.length)console.log("문제:",[...new Set(fail)].join("\n").slice(0,5000));await b?.close();sv.close();process.exit(fail.length?1:0);
});

#!/usr/bin/env node
/* 나무(trees.js)를 게임 없이 몇 초 만에 찍는다. 보기 화면은 tests/treeview.html
   node tools/treeview.cjs out.jpg '{"row":["zelkova","cherry"],"season":"spring","eye":[0,1.7,24],"look":[0,5,0]}' ['{...}' ...]
   여러 장이면 out-1.jpg ... 환경변수 SIZE=1280x800, LOW=1(저품질), MEAN=x,y,w,h(그 네모의 평균색도) */
const http=require("http"),fs=require("fs"),path=require("path");let pw;try{pw=require("playwright");}catch(e){pw=require(process.env.PLAYWRIGHT||"/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),[out,...jobs]=process.argv.slice(2);
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png"};
const sv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{"content-type":TY[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(s);});
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser"].find(f=>fs.existsSync(f));let b;const fail=[];
  try{
    b=await pw.chromium.launch({executablePath:process.env.CHROME||exe,args:["--no-sandbox","--use-angle=swiftshader","--use-gl=angle","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
    const [w,h]=(process.env.SIZE||"1280x800").split("x").map(Number),p=await b.newPage({viewport:{width:w,height:h}});
    p.on("console",m=>{if(m.type()==="error"||m.type()==="warning")/deprecated|ReadPixels|404/.test(m.text())||fail.push(m.text().replace(/\s+/g," ").slice(0,900));});p.on("pageerror",e=>fail.push(String(e).slice(0,600)));
    await p.goto(`http://127.0.0.1:${sv.address().port}/tests/treeview.html?treeview=1${process.env.LOW?"&gfx=low":""}${process.env.Q?"&"+process.env.Q:""}`);await p.waitForFunction("window.ready",null,{timeout:120000});
    for(let i=0;i<jobs.length;i++){const o=JSON.parse(jobs[i]),r=await p.evaluate(o=>window.view(o),o),f=jobs.length>1?out.replace(/(\.\w+)$/,`-${i+1}$1`):out;await p.screenshot({path:f,type:"jpeg",quality:90,timeout:120000});
      if(process.env.MEAN)r.mean=await p.evaluate(a=>window.mean(...a),process.env.MEAN.split(",").map(Number));console.log(f,JSON.stringify(r));}
  }catch(e){fail.push(String(e).slice(0,900));}
  if(fail.length)console.log("문제:",[...new Set(fail)].join("\n").slice(0,2600));await b?.close();sv.close();process.exit(fail.length?1:0);
});

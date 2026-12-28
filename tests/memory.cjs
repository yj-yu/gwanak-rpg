#!/usr/bin/env node
/* 메모리 재기: 게임을 띄워 다 불러온 뒤, 캠퍼스를 돌고 난 뒤 어디에 몇 MB 가 있는지 출처별로 적는다.
   node tests/memory.cjs <출력.json> [phone|laptop|desktop] [돌아볼 자리 수] [주소에 더할 것]
   - gpu: 살아 있는 버퍼, 텍스처(밉맵과 형식까지), 렌더 버퍼를 WebGL 호출에서 센다. 만든 파일도 적는다
   - heap: 자바스크립트 물체와 배열(ArrayBuffer)
   - canvas, image, audio: 살아 있는 2D 캔버스, 펼친 그림, 소리 파형
   - rss: 화면 프로세스와 그림칩 프로세스가 실제로 쓰는 메모리. 소프트웨어 그림칩은 그래픽 메모리도 여기 든다
   SHOT=폴더 면 정해진 자리를 찍는다(전후 비교용) */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(process.env.ROOT||path.join(__dirname,"..")),[out="/tmp/memory.json",cond="desktop",stops="8",extra=""]=process.argv.slice(2);
const COND={
  phone:{q:"",vp:{width:412,height:915},dpr:2.6,mobile:true,ua:"Mozilla/5.0 (Linux; Android 14; SM-A546N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",mem:6,cpu:8},
  laptop:{q:"gfx=mid",vp:{width:1366,height:768},dpr:1,mem:8,cpu:4},
  desktop:{q:"gfx=high",vp:{width:1920,height:1080},dpr:1,mem:16,cpu:12}}[cond];
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
const MB=v=>Math.round(v/1048576*10)/10;
function probe({mem,cpu}){
  try{Object.defineProperty(navigator,"deviceMemory",{get:()=>mem});Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>cpu});}catch(e){}
  Error.stackTraceLimit=30;
  const who=()=>{const l=(new Error().stack||"").split("\n").slice(3).map(s=>(/\/([\w.-]+\.(?:js|html))[^:]*:(\d+)/.exec(s)||[]).slice(1,3).join(":")).filter(s=>s&&!/^(three\.min|perf\.js|scene-rest)/.test(s));return l[0]||"?";};
  const M=window.__mem={buf:new Map(),tex:new Map(),rb:new Map(),canvas:[],image:[],audio:[],peak:0,now:0};
  const add=d=>{M.now+=d;if(M.now>M.peak)M.peak=M.now;};
  const ce=document.createElement;document.createElement=function(n,...a){const e=ce.call(this,n,...a);if(/^canvas$/i.test(n))M.canvas.push([new WeakRef(e),who()]);return e;};
  if(window.OffscreenCanvas){const O=window.OffscreenCanvas;window.OffscreenCanvas=class extends O{constructor(...a){super(...a);M.canvas.push([new WeakRef(this),who()]);}};}
  const cib=window.createImageBitmap;window.createImageBitmap=function(...a){const w=who();return cib.apply(this,a).then(b=>{M.image.push([new WeakRef(b),w]);return b;});};
  const I=window.Image;window.Image=function(...a){const e=new I(...a);M.image.push([new WeakRef(e),who()]);return e;};window.Image.prototype=I.prototype;
  const cns=document.createElementNS;document.createElementNS=function(ns,n,...a){const e=cns.call(this,ns,n,...a);if(n==="canvas")M.canvas.push([new WeakRef(e),who()]);else if(n==="img")M.image.push([new WeakRef(e),who()]);return e;};
  const AC=window.BaseAudioContext;if(AC){const d=AC.prototype.decodeAudioData;AC.prototype.decodeAudioData=function(...a){const w=who();return d.apply(this,a).then(b=>{M.audio.push([new WeakRef(b),w]);return b;});};const cb=AC.prototype.createBuffer;AC.prototype.createBuffer=function(...a){const b=cb.apply(this,a);M.audio.push([new WeakRef(b),who()]);return b;};}
  const BPP={0x8058:4,0x8C43:4,0x881A:8,0x8814:16,0x8229:1,0x822B:2,0x822D:2,0x822E:4,0x822F:4,0x8230:8,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8CAD:8,0x8C3A:4,0x8C3D:4,0x8051:3,0x8C41:3,0x1908:4,0x1907:4,0x1903:1,0x8227:2,0x8056:2,0x8057:2,0x8D62:2};
  // 압축 형식은 한 점에 몇 바이트인지(대략)
  const CB=f=>/^(37492|37493|37488|37489|33776|33777|35916|35840|36492e)$/.test(""+f)?.5:1;
  const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){const g=gc.call(this,k,...a);if(g&&/webgl/.test(k)&&!g.__mem){g.__mem=1;M.gl=g;
    const bound=t=>{const q={0x0DE1:0x8069,0x806F:0x806A,0x8C1A:0x8C1D,0x8513:0x8514}[t>=0x8515&&t<=0x851A?0x8513:t];return q?g.getParameter(q):null;};
    const bb=t=>g.getParameter({0x8892:0x8894,0x8893:0x8895,0x8F37:0x8F37,0x8F36:0x8F36,0x8A11:0x8A28,0x88EC:0x88EF,0x88EB:0x88ED}[t]||0x8894);
    const W=(n,f)=>{const o=g[n];if(!o)return;g[n]=function(...b){const r=o.apply(g,b);try{f(b,r);}catch(e){}return r;};};
    W("bufferData",b=>{const o=bb(b[0]);if(!o)return;const s=typeof b[1]==="number"?b[1]:b[1]?.byteLength||0,p=M.buf.get(o);add(s-(p?.s||0));M.buf.set(o,{s,w:who(),t:b[0]});});
    // 셈만 하고 그리지 않기(소프트웨어 그림칩이 느려서). 세모 하나짜리(후처리, 압축)는 그린다
    for(const n of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){const o=g[n];g[n]=function(...b){if(window.__nodraw&&!(n==="drawArrays"&&b[2]===3))return;return o.apply(g,b);};}
    const ge=g.getExtension;g.getExtension=function(k){const e=ge.call(g,k);if(e&&/multi_draw/.test(k)&&!e.__m){e.__m=1;for(const n in e)if(typeof e[n]==="function"){const o=e[n];e[n]=function(...b){if(!window.__nodraw)return o.apply(e,b);};}}return e;};
    const D=(n,m)=>{const o=g[n];g[n]=function(x){const p=m.get(x);if(p){add(-p.s);m.delete(x);}return o.call(g,x);};};D("deleteBuffer",M.buf);D("deleteTexture",M.tex);D("deleteRenderbuffer",M.rb);
    const T=(t,w,h,d,f,lv,all)=>{const o=bound(t);if(!o)return;let p=M.tex.get(o);if(!p)M.tex.set(o,p={s:0,w:who(),W:w,H:h,D:d||1,f,lv:{},t});if(all&&Object.keys(p.lv).length)return;const cube=t===0x8513&&all?6:1,key=all?"all":(t+":"+lv);let s=0;const b=BPP[f]??CB(f);if(all){p.W=w;p.H=h;p.D=d||1;for(let i=0;i<lv;i++)s+=Math.max(1,w>>i)*Math.max(1,h>>i)*(t===0x806F?Math.max(1,(d||1)>>i):(d||1))*b*cube;}else s=w*h*(d||1)*b;if(lv===0){p.W=w;p.H=h;}p.mips=all?lv>1:p.mips;add(s-(p.lv[key]||0));p.s+=s-(p.lv[key]||0);p.lv[key]=s;p.f=f;};
    W("texStorage2D",b=>T(b[0],b[3],b[4],1,b[2],b[1],true));W("texStorage3D",b=>T(b[0],b[3],b[4],b[5],b[2],b[1],true));
    W("texImage2D",b=>{if(b.length>6)T(b[0],b[3],b[4],1,b[2],b[1]);else{const i=b[5];T(b[0],i.videoWidth||i.naturalWidth||i.width,i.videoHeight||i.naturalHeight||i.height,1,b[2],b[1]);}});W("texImage3D",b=>T(b[0],b[3],b[4],b[5],b[2],b[1]));
    const CT=(t,lv,f,w,h,d,size)=>{const o=bound(t);if(!o)return;let p=M.tex.get(o);if(!p)M.tex.set(o,p={s:0,w:who(),lv:{},t});if(p.lv.gen){p.s-=p.lv.gen;add(-p.lv.gen);delete p.lv.gen;}const key=t+":"+lv;add(size-(p.lv[key]||0));p.s+=size-(p.lv[key]||0);p.lv[key]=size;p.f="압축 "+f;if(lv===0){p.W=w;p.H=h;p.D=d;}};
    W("compressedTexImage2D",b=>CT(b[0],b[1],b[2],b[3],b[4],1,typeof b[6]==="number"?b[6]:b[6].byteLength));W("compressedTexImage3D",b=>CT(b[0],b[1],b[2],b[3],b[4],b[5],typeof b[7]==="number"?b[7]:b[7].byteLength));
    W("generateMipmap",b=>{const p=M.tex.get(bound(b[0]));if(p&&!p.lv.all&&!p.lv.gen&&Object.keys(p.lv).length<2){const s=p.s/3;p.lv.gen=s;p.s+=s;p.mips=true;add(s);}});
    const R=(b,w,h,f,n)=>{const o=g.getParameter(0x8CA7);if(!o)return;const s=w*h*(BPP[f]||4)*Math.max(1,n),p=M.rb.get(o);add(s-(p?.s||0));M.rb.set(o,{s,w:who(),W:w,H:h,n,f});};
    W("renderbufferStorage",b=>R(b,b[2],b[3],b[1],1));W("renderbufferStorageMultisample",b=>R(b,b[3],b[4],b[2],b[1]));}return g;};
}
function census(){
  const M=window.__mem,sum=(m,f)=>{const o=new Map();let s=0;for(const v of m){const k=f(v),b=v.s;s+=b;const q=o.get(k)||[0,0];q[0]+=b;q[1]++;o.set(k,q);}return {bytes:s,by:[...o].map(([k,v])=>[k,v[0],v[1]]).sort((a,b)=>b[1]-a[1]).slice(0,60)};};
  const live=(l,f)=>{const a=[];for(const [r,w] of l){const o=r.deref();if(!o)continue;const s=f(o);if(s>0)a.push({s,w});}return a;};
  const file=v=>v.w,geo=new Set(),tx=new Map(),G=window.__g;
  // 씬에서 쓰는 텍스처 이름 찾기
  const rp=G.renderer.properties,names=new Map();G.scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k in m){const t=m[k];if(t&&t.isTexture){const p=rp.get(t).__webglTexture;if(p&&!names.has(p))names.set(p,(o.name||o.parent?.name||"?")+"."+k);}}});
  const T=[];for(const [t,v] of M.tex)T.push([v.s,v.w,v.W+"x"+v.H+"x"+v.D+(v.mips?"m":""),v.f,names.get(t)||""]);T.sort((a,b)=>b[0]-a[0]);
  let cpu=0;const arr=new Map(),A=new Set();const own=(o,g)=>{for(const k of [...Object.keys(g.attributes),"index"]){const a=k==="index"?g.index:g.attributes[k];if(!a||window.MemDiet?.slim?.(a.isInterleavedBufferAttribute?a.data:a))continue;const b=(a.array||a.data?.array)?.buffer;if(!b||A.has(b))continue;A.add(b);cpu+=b.byteLength;let n=o.name;for(let p=o.parent;!n&&p;p=p.parent)n=p.name;const q=arr.get(n)||[0,0];q[0]+=b.byteLength;q[1]++;arr.set(n,q);}};
  let objs=0;const each=o=>{objs++;if(o.geometry)own(o,o.geometry);for(const k of ["instanceMatrix","instanceColor"])if(o[k]&&!window.MemDiet?.slim?.(o[k])&&o[k].array&&!A.has(o[k].array.buffer)){A.add(o[k].array.buffer);cpu+=o[k].array.byteLength;}for(const c of o.children)each(c);};each(G.scene);
  // 그림칩 버퍼를 쥔 메시(놓아 준 배열의 버퍼 포함)
  const gb=new Map(),seenB=new Set(),D=window.MemDiet?._;if(D)G.scene.traverse(o=>{const g=o.geometry;if(!g)return;const L=Object.values(g.attributes);if(g.index)L.push(g.index);if(o.isInstancedMesh)L.push(o.instanceMatrix,o.instanceColor);for(let a of L){if(!a||a.isGLBufferAttribute)continue;a=a.isInterleavedBufferAttribute?a.data:a;const s=D.slim.get(a);let on=false,z=0;if(s){on=!!s.drop;z=s.bytes;}else{const b=D.bufOf.get(a.array);on=!!b&&M.buf.has(b);z=a.array?.byteLength||0;}if(!on||seenB.has(a))continue;seenB.add(a);let n=o.name;for(let p=o.parent;!n&&p;p=p.parent)n=p.name;n=(n||"?").replace(/[\d-]+$/,"")+(o.isInstancedMesh?" 인스턴스":"")+(o.layers.test!==G.camera.layers.test?" 묶임":"");const q=gb.get(n)||[0,0];q[0]+=z;q[1]++;gb.set(n,q);}});
  // 놓지 못한 큰 배열과 까닭
  const why=[],sw=new Set();if(D)G.scene.traverse(o=>{const g=o.geometry;if(!g)return;for(const k of [...Object.keys(g.attributes),"index"]){let a=k==="index"?g.index:g.attributes[k];if(!a||a.isGLBufferAttribute)continue;a=a.isInterleavedBufferAttribute?a.data:a;if(D.slim.has(a)||sw.has(a)||!a.array||a.array.byteLength<150000)continue;sw.add(a);const q=D.seenA.get(a);let n=o.name;for(let p=o.parent;!n&&p;p=p.parent)n=p.name;why.push([a.array.byteLength,n+"."+k,a.array.constructor.name,"올라감 "+!!D.bufOf.get(a.array),"쓰임 "+a.usage,q?"판 "+q.v+" 바뀜 "+q.n+" 깨움 "+(q.hot||0)+" 나이 "+Math.round((performance.now()-q.at)/1000):"-","보임 "+o.visible]);}});
  why.sort((a,b)=>b[0]-a[0]);
  return {why:why.slice(0,80),gpuMesh:{bytes:[...gb.values()].reduce((a,v)=>a+v[0],0),by:[...gb].map(([k,v])=>[k,v[0],v[1]]).sort((a,b)=>b[1]-a[1]).slice(0,60)},gpuNow:M.now,gpuPeak:M.peak,buffers:sum(M.buf.values(),file),textures:sum(M.tex.values(),file),renderbuffers:sum(M.rb.values(),v=>v.w+" "+v.W+"x"+v.H+"x"+v.n),bigTex:T.slice(0,90),texCount:T.length,
    canvas:sum(live(M.canvas,c=>window.MemDiet?._?.held.has(c)?0:c.width*c.height*4),file),image:sum(live(M.image,i=>(i.naturalWidth||i.width||0)*(i.naturalHeight||i.height||0)*4),file),audio:sum(live(M.audio,b=>b.length*b.numberOfChannels*4),file),
    geoCpu:{bytes:cpu,by:[...arr].map(([k,v])=>[k,v[0],v[1]]).sort((a,b)=>b[1]-a[1]).slice(0,50)},objects:objs,batch:window.StaticBatch?.stats(),tier:window.Render?.tier,rs:window.Render?.stats?.()};
}
function rss(){const o={};for(const p of fs.readdirSync("/proc")){if(!/^\d+$/.test(p))continue;try{const c=fs.readFileSync(`/proc/${p}/cmdline`,"utf8");if(!/chrom/.test(c))continue;const k=(/--type=([\w-]+)/.exec(c)||[])[1]||"browser",s=fs.readFileSync(`/proc/${p}/status`,"utf8");o[k]=(o[k]||0)+(+(/RssAnon:\s+(\d+)/.exec(s)||[])[1]||0)*1024;}catch(e){}}return o;}
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),b=await pw.chromium.launch({executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--js-flags=--expose-gc","--enable-precise-memory-info"]});
  try{
    if(process.env.VP){const [w,h]=process.env.VP.split("x").map(Number);COND.vp={width:w,height:h};}// 느린 그림칩에서는 작은 창으로(렌더 타깃만 작아진다)
    const c=await b.newContext({viewport:COND.vp,deviceScaleFactor:COND.dpr,userAgent:COND.ua,isMobile:!!COND.mobile,hasTouch:!!COND.mobile}),p=await c.newPage(),err=[];p.on("pageerror",e=>err.push(e.message.slice(0,200)));p.on("console",m=>{if(m.type()==="error"||/static-batch|mem-diet|CONTEXT_LOST/.test(m.text()))err.push("콘솔 "+m.text().slice(0,200));});
    await p.addInitScript(probe,{mem:COND.mem,cpu:COND.cpu});
    await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));if(p.routeWebSocket)await p.routeWebSocket(/workers\.dev/,w=>{try{w.close();}catch(e){}});
    const cdp=await c.newCDPSession(p),T0=Date.now(),R={cond,errors:err,steps:[]};await cdp.send("HeapProfiler.enable");
    const take=async(n)=>{await cdp.send("HeapProfiler.collectGarbage");await p.waitForTimeout(500);await cdp.send("HeapProfiler.collectGarbage");const h=await cdp.send("Runtime.getHeapUsage"),s=await p.evaluate(census);s.heap=h;s.rss=rss();s.name=n;R.steps.push(s);fs.writeFileSync(out,JSON.stringify(R,null,1));
      console.log(`\n[${n}] ${Math.round((Date.now()-T0)/1000)}초 tier ${s.tier} 물체 ${s.objects}\n  그래픽 ${MB(s.gpuNow)}MB (최고 ${MB(s.gpuPeak)}) = 버퍼 ${MB(s.buffers.bytes)} + 텍스처 ${MB(s.textures.bytes)}(${s.texCount}장) + 렌더 버퍼 ${MB(s.renderbuffers.bytes)}\n  힙 ${MB(h.usedSize)}MB, 배열 ${MB(h.backingStorageSize||0)}MB(기하 ${MB(s.geoCpu.bytes)}), 캔버스 ${MB(s.canvas.bytes)}MB, 그림 ${MB(s.image.bytes)}MB, 소리 ${MB(s.audio.bytes)}MB\n  프로세스`,Object.entries(s.rss).map(([k,v])=>k+" "+MB(v)+"MB").join(", "));return s;};
    await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&diettrace=1&${COND.q}&${extra}`,{waitUntil:"commit"});await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:300000});
    await p.evaluate(()=>{window.__nodraw=true;const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});
    let clicks=0;for(let i=0;i<500;i++){const s=await p.evaluate(()=>[window.IdleMods?IdleMods.done.length+"/"+IdleMods.list.length:"-",window.BuildQueue?BuildQueue.pending:0]);if(i%20===0)console.log("준비",s.join(" "));const [d,l]=s[0].split("/");if(d===l&&!s[1]&&i>4)break;
      for(const sel of ['#gm-title [data-a="new"]'])try{const e=p.locator(sel);if(await e.isVisible())await e.click({timeout:1500});}catch(e){}try{const e=p.getByRole("button",{name:/합격통지서를 내민다/});if(await e.isVisible())await e.click({timeout:1500});}catch(e){}await p.waitForTimeout(1500);}
    // 묶음이 다 만들어질 때까지
    for(let i=0;i<60;i++){const s=await p.evaluate(()=>window.StaticBatch?.stats());if(!s||s.off||s.groups&&!s.busy&&i>8)break;await p.waitForTimeout(2000);}
    const settle=async n=>{await p.evaluate(()=>{window.__nodraw=true;__g.renderer.render=window.__rr;});for(let i=0;i<n;i++){await p.waitForTimeout(2000);if(i%10===9&&process.env.V)console.log(i,JSON.stringify(await p.evaluate(()=>{const s=window.MemDiet?.stats();if(s)delete s.woke;return s;})));if(i>22&&await p.evaluate(()=>(!window.MemDiet||MemDiet.off||MemDiet.idle())))break;}
      await p.evaluate(d=>{window.__nodraw=!d;const r=__g.renderer;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};},!!process.env.SHOT);};
    const diet=async()=>{const d=await p.evaluate(()=>window.MemDiet?.stats());if(d&&!d.off){const w=Object.entries(d.woke||{}).sort((a,b)=>b[1]-a[1]);delete d.woke;R.log=await p.evaluate(()=>{const m={};for(const [w,n] of MemDiet.log){m[w]=(m[w]||0)+n;}return m;});console.log("  줄임",JSON.stringify(d));for(const [k,v] of w.slice(0,30))console.log("     ",v,k);}};
    await settle(+(process.env.SETTLE||60));
    await p.evaluate(()=>{try{__g.closeCard()}catch(e){}__g.setSpeed(0);__g.t=28*1440+780;});await take("다 불러온 뒤");await diet();
    const S=[[0,-300],[60,300],[60,1330],[620,140],[-150,-1100],[60,480],[300,-150],[-200,60],[330,620],[-60,-900],[120,1200],[420,260]].slice(0,+stops);
    for(let i=0;i<S.length;i++){await p.evaluate(async q=>{Object.assign(__g.P,{x:q[0],z:q[1],route:[],mt:null});const w=ms=>new Promise(r=>setTimeout(r,ms));await w(4000);__g.renderer.render=window.__rr;for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r));},S[i]);
      if(process.env.SHOT){fs.mkdirSync(process.env.SHOT,{recursive:true});await p.waitForTimeout(3000);await p.screenshot({path:path.join(process.env.SHOT,`${cond}-${i}.png`),timeout:240000}).catch(e=>console.log("찍기 실패",i));}
      await p.evaluate(()=>{const r=__g.renderer;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});}
    if(S.length){await settle(60);await take("캠퍼스를 돌고 난 뒤");await diet();}
    if(process.env.SNAP){const f=fs.createWriteStream(process.env.SNAP);cdp.on("HeapProfiler.addHeapSnapshotChunk",e=>f.write(e.chunk));await cdp.send("HeapProfiler.takeHeapSnapshot",{reportProgress:false});await new Promise(r=>f.end(r));}
    const s=R.steps[R.steps.length-1],top=(t,o,n=22)=>{console.log("\n"+t);for(const [k,v,c] of o.by.slice(0,n))console.log("  "+String(MB(v)).padStart(7)+"MB  "+String(c).padStart(5)+"  "+k);};
    top("그래픽 버퍼(만든 곳)",s.buffers);top("버퍼를 쥔 메시",s.gpuMesh,40);top("텍스처(만든 곳)",s.textures);top("렌더 버퍼",s.renderbuffers,10);console.log("\n큰 텍스처");for(const t of s.bigTex.slice(0,45))console.log("  "+String(MB(t[0])).padStart(7)+"MB",t.slice(1).join("  "));
    top("기하 배열(자바스크립트 쪽)",s.geoCpu,30);top("캔버스",s.canvas);top("그림",s.image);top("소리",s.audio,8);console.log("오류",err.slice(0,8));fs.writeFileSync(out,JSON.stringify(R,null,1));
  }catch(e){console.log("실패",String(e).slice(0,800));process.exitCode=1;}
  await b.close();sv.close();process.exit();
});

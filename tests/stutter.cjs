#!/usr/bin/env node
/* 끊김 찾기: 게임을 띄워 정해진 길을 달리게 하고, 화면이 멈칫할 만한 일을 모두 적는다.
   node tests/stutter.cjs <출력.json> [조건 phone|phonelow|laptop|desktop] [길 이름 walk|drive|warp|start|tour] [초]
   tour 는 캠퍼스의 모든 찻길과 넓은 보행로를 45m 마다 한 번씩 지나는 순회. TOUR=2/6 이면 여섯으로 나눈 것 가운데 둘째. 멈칫한 자리(좌표)와 그때 돌던 일을 spots 에 모은다
   - 주 스레드: 모든 콜백(rAF, 타이머, 유휴, 메시지, 이벤트, 약속)을 감싸 걸린 시간과 만든 파일을 적는다. 50ms 넘으면 끊김
   - 그림칩으로 보내는 일: 프레임마다 컴파일한 셰이더 수, 올린 텍스처와 버퍼 바이트, 밉맵 만들기, 그리기 호출
   소프트웨어 그림칩이라 실제 FPS 는 재지 않는다. 화면을 아주 작게(160x100) 두고 자바스크립트 쪽 비용만 본다. THROTTLE=4 면 CPU 를 네 배 느리게. */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),[out="/tmp/stutter.json",cond="desktop",route="walk",secs="40"]=process.argv.slice(2);
const COND={
  phone:{q:"",vp:{width:412,height:915},dpr:2.6,mobile:true,ua:"Mozilla/5.0 (Linux; Android 14; SM-A546N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",mem:6,cpu:8,thr:4},
  phonelow:{q:"",vp:{width:360,height:800},dpr:2,mobile:true,ua:"Mozilla/5.0 (Linux; Android 12; SM-A135N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",mem:3,cpu:8,thr:6},
  laptop:{q:"gfx=mid",vp:{width:1366,height:768},dpr:1,mem:8,cpu:4,thr:2},
  desktop:{q:"gfx=high",vp:{width:1920,height:1080},dpr:1,mem:16,cpu:12,thr:1}}[cond];
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
function probe({mem,cpu,nodraw}){
  try{Object.defineProperty(navigator,"deviceMemory",{get:()=>mem});Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>cpu});}catch(e){}
  const S=window.__st={on:false,frames:[],tasks:new Map(),long:[],prog:[],cur:null,uploads:[]};let depth=0;
  const who=()=>{const l=(new Error().stack||"").split("\n").slice(3).map(s=>(/\/([\w.-]+\.(?:js|html))[^:]*:(\d+)/.exec(s)||[]).slice(1,3).join(":")).filter(s=>s&&!/^(three\.min|perf\.js)/.test(s));return l[0]||"?";};
  const run=(kind,src,f,self,args)=>{
    if(!S.on||depth)return f.apply(self,args);depth++;const t=performance.now();try{return f.apply(self,args);}finally{depth--;const d=performance.now()-t,k=kind+" "+src,o=S.tasks.get(k)||{n:0,sum:0,max:0};o.n++;o.sum+=d;if(d>o.max)o.max=d;S.tasks.set(k,o);if(d>4&&S.cur)(S.cur.w||(S.cur.w=[])).push([k,Math.round(d*10)/10]);if(d>16)S.long.push([Math.round(performance.now()),k,Math.round(d*10)/10]);if(S.cur)S.cur.js+=d;}};
  const wrap=(o,name,i=0)=>{const g=o[name];if(!g)return;o[name]=function(...a){if(typeof a[i]==="function"){const f=a[i],s=who();a[i]=function(...b){return run(name,s,f,this,b);};}return g.apply(this,a);};};
  wrap(window,"setTimeout");wrap(window,"setInterval");wrap(window,"requestIdleCallback");
  const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(f){const s=who();return raf.call(window,t=>{
    if(S.on&&S._t!==t){S._t=t;if(S.cur)S.frames.push(S.cur);S.cur={t:Math.round(t),x:Math.round(window.__g?.P?.x||0),z:Math.round(window.__g?.P?.z||0),js:0,tex:0,buf:0,mip:0,prog:0,draw:0,tri:0};}return run("rAF",s,f,window,[t]);});};
  const add=EventTarget.prototype.addEventListener,rem=EventTarget.prototype.removeEventListener,map=new WeakMap();
  EventTarget.prototype.addEventListener=function(t,f,o){if(typeof f!=="function")return add.call(this,t,f,o);let w=map.get(f);if(!w){const s=who();w=function(e){return run("event:"+t,s,f,this,[e]);};map.set(f,w);}return add.call(this,t,w,o);};
  EventTarget.prototype.removeEventListener=function(t,f,o){return rem.call(this,t,map.get(f)||f,o);};
  const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){const g=gc.call(this,k,...a);if(g&&/webgl/.test(k)&&!g.__st){g.__st=1;
    const T=(n,fn)=>{const o=g[n];if(!o)return;g[n]=function(...b){if(S.on&&S.cur)fn(S.cur,b);return o.apply(g,b);};};
    const size=b=>{const s=b[b.length-1];if(ArrayBuffer.isView(s))return s.byteLength;if(s&&s.width)return s.width*s.height*4;return 0;};
    T("texImage2D",(c,b)=>{c.tex+=size(b);});T("texSubImage2D",(c,b)=>{c.tex+=ArrayBuffer.isView(b[8])?Math.min(b[8].byteLength,b[4]*b[5]*16):size(b);});T("texSubImage3D",(c,b)=>{c.tex+=size(b);});T("texImage3D",(c,b)=>{c.tex+=size(b);});
    T("bufferData",(c,b)=>{c.buf+=typeof b[1]==="number"?0:b[1]?.byteLength||0;});T("bufferSubData",(c,b)=>{c.buf+=b[2]?.byteLength||0;});T("generateMipmap",c=>{c.mip++;});
    T("linkProgram",c=>{c.prog++;S.prog.push([Math.round(performance.now()),who()]);});
    // 그리기는 세기만 하고 하지 않는다(소프트웨어 그림칩이 CPU 를 나눠 써 자바스크립트 시간이 부푸는 것을 막는다). DRAW=1 이면 그린다
    for(const n of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){const o=g[n];g[n]=function(...b){if(S.on&&S.cur){S.cur.draw++;S.cur.tri+=(n[4]==="E"?b[1]*(b[4]||1):b[2]*(b[3]||1))/3;}if(!nodraw)return o.apply(g,b);};}
    const ge=g.getExtension;g.getExtension=function(k){const e=ge.call(g,k);if(e&&/multi_draw/.test(k)&&!e.__st){e.__st=1;for(const n of ["multiDrawElementsInstancedWEBGL","multiDrawElementsWEBGL","multiDrawArraysInstancedWEBGL","multiDrawArraysWEBGL"]){const o=e[n];if(!o)continue;e[n]=function(...b){if(S.on&&S.cur)S.cur.draw++;if(!nodraw)return o.apply(e,b);};}}return e;};}return g;};
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(S.on)S.long.push([Math.round(e.startTime),"longtask",Math.round(e.duration)]);}).observe({entryTypes:["longtask"]});}catch(e){}
}
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),b=await pw.chromium.launch({executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  try{
    const c=await b.newContext({viewport:COND.vp,deviceScaleFactor:COND.dpr,userAgent:COND.ua,isMobile:!!COND.mobile,hasTouch:!!COND.mobile}),p=await c.newPage(),err=[];p.on("pageerror",e=>err.push(e.message.slice(0,200)));
    await p.addInitScript(probe,{mem:COND.mem,cpu:COND.cpu,nodraw:process.env.DRAW!=="1"});if(process.env.THREE)await p.route(/\/three\.min\.js/,r=>r.fulfill({status:200,contentType:"text/javascript",body:fs.readFileSync(process.env.THREE)}));// 함수 이름을 보려고 줄이지 않은 three.js 로
    await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));if(p.routeWebSocket)await p.routeWebSocket(/workers\.dev/,w=>{try{w.close();}catch(e){}});
    await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&${COND.q}`,{waitUntil:"commit"});await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:300000});
    const rate=+(process.env.THROTTLE||COND.thr),cdp=await c.newCDPSession(p),slow=async()=>{if(rate>1)await cdp.send("Emulation.setCPUThrottlingRate",{rate});};
    if(route==="start"){// 로딩 화면이 걷히고 첫 1분. 뒤에서 짓는 일이 가장 많은 때
      await slow();const t0=Date.now();for(let i=0;i<900;i++){for(const sel of ['#gm-title [data-a="new"]'])try{const e=p.locator(sel);if(await e.isVisible())await e.click({timeout:1500});}catch(e){}try{const e=p.getByRole("button",{name:/합격통지서를 내민다/});if(await e.isVisible())await e.click({timeout:1500});}catch(e){}
        if(await p.evaluate(()=>{const l=document.getElementById("loading"),t=document.getElementById("gm-title");return !!window.__g&&(!l||l.hidden)&&(!t||t.hidden||!t.isConnected||getComputedStyle(t).display==="none");}))break;await p.waitForTimeout(500);}
      console.log("로딩 화면이 걷힐 때까지",Math.round((Date.now()-t0)/1000)+"초(느리게 한 CPU)");}
    else{// 준비하는 동안은 그리지 않는다
    await p.evaluate(()=>{const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});
    for(let i=0;i<300;i++){const s=await p.evaluate(()=>[window.IdleMods?IdleMods.done.length===IdleMods.list.length:true,window.BuildQueue?BuildQueue.pending:0]);if(s[0]&&!s[1]&&i>4)break;
      for(const sel of ['#gm-title [data-a="new"]'])try{const e=p.locator(sel);if(await e.isVisible())await e.click({timeout:1500});}catch(e){}try{const e=p.getByRole("button",{name:/합격통지서를 내민다/});if(await e.isVisible())await e.click({timeout:1500});}catch(e){}await p.waitForTimeout(1500);}
    await slow();}
    await cdp.send("Performance.enable");const met=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));let M0=null,M1=null;
    await cdp.send("Profiler.enable");await cdp.send("Profiler.setSamplingInterval",{interval:400});let prof=null;await p.exposeFunction("__prof",async v=>{if(v){M0=await met();await cdp.send("Profiler.start");}else{prof=(await cdp.send("Profiler.stop")).profile;M1=await met();}});
    const r=await p.evaluate(async({route,secs,part})=>{
      const g=__g,r=g.renderer,S=window.__st;try{g.closeCard()}catch(e){}g.setSpeed(0);g.t=28*1440+780;if(window.__rr)r.render=window.__rr;const ss=r.setSize.bind(r);r.setSize=()=>{};ss(160,100,false);
      const P={walk:[[10,-560],[40,-440],[0,-300],[-20,-160],[60,-40],[120,120],[60,300],[20,480]],start:[[-245,-470],[-215,-380],[-190,-290],[-150,-200],[-120,-100],[-60,0],[20,60],[60,160]],drive:[[-150,-1100],[-60,-900],[60,-620],[150,-430],[330,-120],[420,260],[330,620],[180,900],[120,1200],[60,1400]],warp:[[0,-300],[60,1330],[620,140],[-150,-1100],[60,480],[300,-150]]}[route]||(()=>{
        const A=[];for(const q of g.D.r){if(q.tu||!q.p||!/^(service|residential|tertiary|secondary|primary|living_street|unclassified|pedestrian|footway)$/.test(q.t))continue;let L=0;for(let k=1;k<q.p.length;k++)L+=Math.hypot(q.p[k][0]-q.p[k-1][0],q.p[k][1]-q.p[k-1][1]);if(q.t==="footway"&&L<60)continue;let left=22;for(let k=1;k<q.p.length;k++){const a=q.p[k-1],b=q.p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(;left<l;left+=45)A.push([a[0]+(b[0]-a[0])*left/l,a[1]+(b[1]-a[1])*left/l]);left-=l;}}
        const o=[],rest=new Set(A.keys());let c=[0,-560];while(rest.size){let b=-1,m=1e9;for(const i of rest){const d=(A[i][0]-c[0])**2+(A[i][1]-c[1])**2;if(d<m){m=d;b=i;}}rest.delete(b);c=A[b];if(!o.length||Math.hypot(c[0]-o[o.length-1][0],c[1]-o[o.length-1][1])>14)o.push(c);}
        const [k,n]=(part||"1/1").split("/").map(Number);return o.slice(Math.floor((k-1)*o.length/n),Math.floor(k*o.length/n)+1);})();
      const speed=route==="walk"||route==="start"?6:24;let i=0,x=P[0][0],z=P[0][1];Object.assign(g.P,{x,z,route:[],mt:null});await new Promise(k=>setTimeout(k,route==="start"?200:6000));let objs=0,auto=0,vis=0;g.scene.traverse(o=>{objs++;if(o.matrixAutoUpdate)auto++;});g.scene.traverseVisible(()=>vis++);await window.__prof(true);S.on=true;const t0=performance.now();let last=t0;
      await new Promise(done=>{(function step(){const n=performance.now(),dt=Math.min(.1,(n-last)/1000);last=n;if(n-t0>secs*1000)return done();
        if(route==="warp"){const j=Math.floor((n-t0)/(secs*1000/P.length));if(j!==i&&j<P.length){i=j;Object.assign(g.P,{x:P[j][0],z:P[j][1],route:[],mt:null});}}
        else{const q=P[(i+1)%P.length],d=Math.hypot(q[0]-x,q[1]-z);if(d<2)i=(i+1)%P.length;else{x+=(q[0]-x)/d*speed*dt;z+=(q[1]-z)/d*speed*dt;Object.assign(g.P,{x,z,route:[],mt:null});}}
        setTimeout(step,30);})();});
      S.on=false;await window.__prof(false);const F=S.frames,q=(k,p)=>{const a=F.map(f=>f[k]).sort((a,b)=>a-b);return Math.round((a[Math.floor(a.length*p)]||0)*10)/10;};
      return {objects:[objs,auto,vis],frames:F.length,js:{p50:q("js",.5),p95:q("js",.95),p99:q("js",.99),max:q("js",.9999)},draw:{p50:q("draw",.5),max:q("draw",.9999)},tri:{p50:q("tri",.5),max:q("tri",.9999)},tex:{p99:q("tex",.99),max:q("tex",.9999),sum:F.reduce((a,f)=>a+f.tex,0)},buf:{p99:q("buf",.99),max:q("buf",.9999),sum:F.reduce((a,f)=>a+f.buf,0)},
        mips:F.reduce((a,f)=>a+f.mip,0),programs:F.reduce((a,f)=>a+f.prog,0),progBy:S.prog,points:P.length,spots:F.filter(f=>f.js>50||f.prog>0||f.tex>4e6).map(f=>({x:f.x,z:f.z,js:Math.round(f.js),prog:f.prog,tex:f.tex,buf:f.buf,w:(f.w||[]).sort((a,b)=>b[1]-a[1]).slice(0,4)})).slice(0,400),spikes:F.filter(f=>f.js>33||f.tex>2e6||f.buf>1.5e6||f.prog>0).slice(0,80),
        tasks:[...S.tasks].map(([k,o])=>[k,o.n,Math.round(o.sum),Math.round(o.max*10)/10]).sort((a,b)=>b[2]-a[2]).slice(0,60),worst:[...S.tasks].map(([k,o])=>[k,o.n,Math.round(o.sum),Math.round(o.max*10)/10]).sort((a,b)=>b[3]-a[3]).slice(0,40),long:S.long.filter(l=>l[2]>=50).slice(0,120),tier:window.Render?.tier,mem:performance.memory?.usedJSHeapSize};
    },{route,secs:+secs,part:process.env.TOUR});
    // 함수별로 스스로 쓴 시간(ms)
    if(prof){const T=new Map(),N=new Map(prof.nodes.map(n=>[n.id,n]));prof.samples.forEach((id,i)=>{const f=N.get(id).callFrame,k=(f.functionName||"(이름 없음)")+" "+f.url.split("/").pop().split("?")[0]+":"+(f.lineNumber+1);T.set(k,(T.get(k)||0)+(prof.timeDeltas[i]||0)/1000);});
      const M=new Map();for(const [k,v] of T){const m=k.split(" ").pop().split(":")[0]||k;M.set(m,(M.get(m)||0)+v);}
      const per=v=>Math.round(v/r.frames*1000)/1000;r.selfTop=[...T].sort((a,b)=>b[1]-a[1]).slice(0,60).map(([k,v])=>[k,per(v)]);r.fileTop=[...M].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>[k,per(v)]);}
    if(prof){// three 안쪽과 브라우저 함수가 쓴 시간을 부른 쪽(게임 파일)에 달아 준다
      const N=new Map(prof.nodes.map(n=>[n.id,n])),up=new Map();for(const n of prof.nodes)for(const c of n.children||[])up.set(c,n.id);const own=new Map(),O=new Map(),inner=/^(three\.min\.js|scene-rest\.js|)$/;
      const who=id=>{if(own.has(id))return own.get(id);const n=N.get(id),f=n.callFrame,u=f.url.split("/").pop().split("?")[0];let v=!/^https?:|^blob:/.test(f.url)||inner.test(u)?(up.has(id)?who(up.get(id)):f.functionName):f.functionName+" "+u+":"+(f.lineNumber+1);own.set(id,v);return v;};
      prof.samples.forEach((id,i)=>{const k=who(id);O.set(k,(O.get(k)||0)+(prof.timeDeltas[i]||0)/1000);});r.ownerTop=[...O].sort((a,b)=>b[1]-a[1]).slice(0,60).map(([k,v])=>[k,Math.round(v/r.frames*1000)/1000]);
      if(process.env.PROFILE)fs.writeFileSync(process.env.PROFILE,JSON.stringify(prof));}
    if(M0&&M1){const d=k=>Math.round((M1[k]-M0[k])*1000)/1000;r.dom={layouts:d("LayoutCount"),styles:d("RecalcStyleCount"),layoutMs:Math.round(d("LayoutDuration")*1000),styleMs:Math.round(d("RecalcStyleDuration")*1000),scriptMs:Math.round(d("ScriptDuration")*1000),taskMs:Math.round(d("TaskDuration")*1000),nodes:M1.Nodes,heapMB:Math.round(M1.JSHeapUsedSize/1048576)};}
    r.cond=cond;r.route=route;r.errors=err;fs.writeFileSync(out,JSON.stringify(r,null,1));
    console.log(cond,route,"tier",r.tier,"frames",r.frames,"js",JSON.stringify(r.js),"draw",JSON.stringify(r.draw),"tri",JSON.stringify(r.tri),"\n올린 텍스처",JSON.stringify(r.tex),"버퍼",JSON.stringify(r.buf),"밉맵",r.mips,"셰이더",r.programs,"긴 일",r.long.length,"오류",err.slice(0,3));
    console.log("물체",JSON.stringify(r.objects),"프레임당 ms, 파일별:",JSON.stringify(r.fileTop?.slice(0,22)));console.log("화면 배치",JSON.stringify(r.dom));console.log("부른 쪽별:");for(const t of (r.ownerTop||[]).slice(0,40))console.log("  ",t.join("  "));console.log("함수별:");for(const t of (r.selfTop||[]).slice(0,30))console.log("  ",t.join("  "));console.log("오래 쓰는 것:");for(const t of r.tasks.slice(0,16))console.log("  ",t.join("  "));console.log("한 번이 긴 것:");for(const t of r.worst.slice(0,16))console.log("  ",t.join("  "));
  }catch(e){console.log("실패",String(e).slice(0,600));process.exitCode=1;}
  await b.close();sv.close();process.exit();
});

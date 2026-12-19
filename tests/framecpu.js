// 플레이 중 프레임마다 쓰는 CPU(자바스크립트) 측정: node tests/run.js tests/framecpu.js <출력폴더>
// 휴대폰 화면(?gfx=low, 390x844, 터치)으로 부팅해 건물이 다 지어질 때까지 기다린 뒤, 걸어 다니며 SECS초(기본 10) 동안
//  - rAF 콜백, setTimeout/setInterval 콜백마다 걸린 시간(등록한 곳 기준 합계, 4ms 넘는 '튐' 횟수)
//  - renderer.render 한 번에 쓰는 CPU 시간
//  - CPU 프로파일 파일별, 함수별 self time, 긴 작업(50ms 넘는 것)
// 을 모은다. swiftshader라 GPU 시간은 실제 폰과 다르다. 자바스크립트 시간 비교(전후)에 쓴다. 결과: <출력폴더>/framecpu.json
// FRAME_Q="gfx=mid" 처럼 쿼리를 바꿀 수 있고 DESKTOP=1 이면 데스크톱 창 크기.
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2];const OUT=process.argv[3]||'.';
const SECS=+(process.env.SECS||10);const desk=!!process.env.DESKTOP;
const Q=['server=off',desk||process.env.GFX_DEFAULT?'':'gfx=low',process.env.FRAME_Q||''].filter(Boolean).join('&');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage(desk?{viewport:{width:1100,height:700}}:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const W=window;const on={v:false};W.__fc={on,cb:{},spikes:[],render:[],frames:[],lt:[]};
  const src=()=>{const s=(new Error().stack||'').split('\n');for(let i=3;i<s.length;i++){const l=s[i];if(!/__fc|addInitScript/.test(l))return l.replace(/^\s*at\s*/,'').replace(/https?:\/\/[^/]+\//,'').replace(/\?v=[^:]*/,'').slice(0,90);}return '?';};
  const wrap=(kind,cb,where)=>function(...a){if(!on.v)return cb.apply(this,a);const t=performance.now();try{return cb.apply(this,a);}finally{const d=performance.now()-t;const k=kind+' '+where;const r=__fc.cb[k]||(__fc.cb[k]={n:0,ms:0,max:0});r.n++;r.ms+=d;if(d>r.max)r.max=d;if(d>8)__fc.spikes.push([k,+d.toFixed(1)]);}};
  const raf=W.requestAnimationFrame.bind(W);W.requestAnimationFrame=cb=>raf(typeof cb==='function'?wrap('raf',cb,src()):cb);
  const st=W.setTimeout.bind(W);W.setTimeout=(cb,ms,...a)=>st(typeof cb==='function'?wrap('to',cb,src()):cb,ms,...a);
  const si=W.setInterval.bind(W);W.setInterval=(cb,ms,...a)=>si(typeof cb==='function'?wrap('iv',cb,src()):cb,ms,...a);
  try{new PerformanceObserver(l=>{if(on.v)for(const e of l.getEntries())__fc.lt.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({entryTypes:['longtask']});}catch(e){}
});
await p.goto(URL+'?'+Q,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.__g.renderer,null,{timeout:400000});
// 건물 빌드가 끝날 때까지(BuildQueue가 비고 새 모듈 ready가 6초 동안 없음)
let last=-1,stable=0;for(let i=0;i<300;i++){await p.waitForTimeout(500);const n=await p.evaluate(()=>{let c=0;for(const k of Object.keys(window)){let v;try{v=window[k];}catch(e){continue;}if(v&&typeof v==='object'&&v.ready===true)c++;}const bq=window.BuildQueue&&BuildQueue.stats();return c*1000+(bq?bq.pending:0);});if(n===last){if(++stable>=12)break;}else{stable=0;last=n;}}
await p.evaluate(()=>{for(const id of ['card','loading'])try{const e=document.getElementById(id);if(e)e.hidden=true;}catch(e){}});
await p.evaluate(()=>{const R=__g.renderer;const r0=R.render.bind(R);R.render=function(s,c){if(!__fc.on.v)return r0(s,c);const t=performance.now();try{return r0(s,c);}finally{__fc.render.push(performance.now()-t);}};});
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
// 걷기: 앞으로 걷다가 방향을 바꾼다
await p.evaluate(()=>{__fc.on.v=true;let lt=performance.now();const f=()=>{const n=performance.now();__fc.frames.push(n-lt);lt=n;if(__fc.on.v)requestAnimationFrame(f);};requestAnimationFrame(f);});
await cdp.send('Profiler.start');
const kd=k=>p.keyboard.down(k),ku=k=>p.keyboard.up(k);await kd('w');
for(let t=0;t<SECS;t+=2){await p.waitForTimeout(1500);await kd('a');await p.waitForTimeout(500);await ku('a');}
await ku('w');const {profile}=await cdp.send('Profiler.stop');
const res=await p.evaluate(()=>{__fc.on.v=false;const R=__g.renderer;const fr=__fc.frames.slice().sort((a,b)=>a-b),rr=__fc.render.slice().sort((a,b)=>a-b);
  const q=(a,x)=>a.length?+a[Math.min(a.length-1,Math.floor(a.length*x))].toFixed(2):null;const sum=a=>a.reduce((s,x)=>s+x,0);
  const cb=Object.entries(__fc.cb).map(([k,v])=>[k,v.n,+v.ms.toFixed(1),+v.max.toFixed(1)]).sort((a,b)=>b[2]-a[2]);
  const n=__fc.frames.length;
  return {frames:{n,p50:q(fr,.5),p90:q(fr,.9),p99:q(fr,.99)},render:{n:rr.length,p50:q(rr,.5),p90:q(rr,.9),max:q(rr,1),avg:+(sum(rr)/Math.max(1,rr.length)).toFixed(2)},
    jsPerFrame:+(sum(Object.values(__fc.cb).map(v=>v.ms))/Math.max(1,n)).toFixed(2),cb:cb.slice(0,30),spikes:__fc.spikes.slice(0,40),lt:__fc.lt,
    info:{calls:R.info.render.calls,tris:R.info.render.triangles,geo:R.info.memory.geometries,tex:R.info.memory.textures,prog:(R.info.programs||[]).length},
    scene:(()=>{let n=0,vis=0,mesh=0,auto=0,autoVis=0,inst=0,lights=0;const walk=(o,v)=>{n++;const vv=v&&o.visible;if(vv)vis++;if(o.isMesh||o.isLine||o.isPoints||o.isSprite){mesh++;}if(o.isInstancedMesh)inst++;if(o.isLight)lights++;if(o.matrixAutoUpdate){auto++;if(vv)autoVis++;}for(const c of o.children)walk(c,vv);};walk(__g.scene,true);return {n,vis,mesh,auto,autoVis,inst,lights};})(),
    slices:window.BuildQueue?BuildQueue.stats():null,
    timers:Object.keys(__fc.cb).filter(k=>/^iv /.test(k)).length};});
const umw=await p.evaluate(async()=>{const S=__g.scene;const snap=new Map();S.traverse(o=>{if(o.matrixAutoUpdate)snap.set(o,o.position.x+','+o.position.y+','+o.position.z+','+o.quaternion.x+','+o.quaternion.y+','+o.quaternion.w+','+o.scale.x);});
  await new Promise(r=>setTimeout(r,3000));let moved=0;for(const [o,k] of snap)if(k!==o.position.x+','+o.position.y+','+o.position.z+','+o.quaternion.x+','+o.quaternion.y+','+o.quaternion.w+','+o.scale.x)moved++;
  let t=performance.now();for(let i=0;i<20;i++)S.updateMatrixWorld();const ms=(performance.now()-t)/20;return {auto:snap.size,moved,updateMatrixWorldMs:+ms.toFixed(3)};});
const tri=await p.evaluate(async()=>{const R=__g.renderer,S=__g.scene;const agg={};let main=0,shadow=0,calls=[0,0];
  const tag=o=>{let x=o,path=[];while(x&&x!==S){if(x.name)path.push(x.name);x=x.parent;}return (path.reverse().slice(0,2).join('/')||o.type)+(o.material&&o.material.name?' ['+o.material.name+']':'');};
  const rbd=R.renderBufferDirect;R.renderBufferDirect=function(cam,scene,g,m,o,grp){const isSh=m&&(m.isMeshDepthMaterial||m.isMeshDistanceMaterial||m===o.customDepthMaterial);
    const idx=g.index;let cnt=idx?idx.count:(g.attributes.position?g.attributes.position.count:0);const dr=g.drawRange;cnt=Math.min(cnt,dr.count);if(grp)cnt=Math.min(cnt,grp.count);let t=cnt/3;if(o.isInstancedMesh)t*=o.count;if(o.isPoints||o.isLine)t=0;
    if(isSh){shadow+=t;calls[1]++;}else{main+=t;calls[0]++;}let k=tag(o);if(k==='Mesh'||k.startsWith('Mesh ['))k+=' #'+o.id+' '+(m&&m.type)+' '+Object.keys(g.attributes).join(',')+' ud:'+Object.keys(o.userData||{}).join(',')+' par:'+(o.parent&&(o.parent.name||o.parent.type))+' pos:'+[o.position.x,o.position.z].map(Math.round)+' inst:'+(o.isInstancedMesh?o.count:0);const a=agg[k]||(agg[k]=[0,0,0]);if(isSh)a[1]+=t;else a[0]+=t;a[2]++;return rbd.apply(this,arguments);};
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const one={main,shadow,calls:calls.slice()};const snap=JSON.parse(JSON.stringify(agg));
  await new Promise(r=>requestAnimationFrame(r));R.renderBufferDirect=rbd;
  return {frame2:{main:Math.round(main-one.main),shadow:Math.round(shadow-one.shadow),calls:[calls[0]-one.calls[0],calls[1]-one.calls[1]]},
    top:Object.entries(agg).map(([k,v])=>[k,[Math.round(v[0]-(snap[k]?snap[k][0]:0)),Math.round(v[1]-(snap[k]?snap[k][1]:0)),v[2]-(snap[k]?snap[k][2]:0)]]).sort((a,b)=>(b[1][0]+b[1][1])-(a[1][0]+a[1][1])).slice(0,30)};});
console.log('one frame tris',JSON.stringify(tri.frame2));for(const [k,v] of tri.top)console.log('   ',k,JSON.stringify(v));
console.log('updateMatrixWorld',JSON.stringify(umw));
const byId=new Map();for(const n of profile.nodes)byId.set(n.id,n);const self=new Map();const dt=profile.timeDeltas;
for(let i=0;i<profile.samples.length;i++)self.set(profile.samples[i],(self.get(profile.samples[i])||0)+(dt[i]||0));
const byFile={},byFn={};for(const [id,us] of self){const cf=byId.get(id).callFrame;const f=(cf.url||'('+cf.functionName+')').replace(/^.*\//,'').replace(/\?.*$/,'')||'(native)';byFile[f]=(byFile[f]||0)+us/1000;const k=f+':'+(cf.functionName||'(anon)')+':'+(cf.lineNumber+1);byFn[k]=(byFn[k]||0)+us/1000;}
const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>[k,Math.round(v)]);
const out={q:Q,secs:SECS,errs:errs.slice(0,8),...res,cpuFile:top(byFile,30),cpuFn:top(byFn,40)};
fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(OUT+'/framecpu.json',JSON.stringify(out,null,1));
console.log('Q',Q,'frames',JSON.stringify(out.frames),'render cpu',JSON.stringify(out.render),'js/frame',out.jsPerFrame,'ms');
console.log('info',JSON.stringify(out.info),'longtasks',out.lt.length,out.lt.reduce((s,x)=>s+x[1],0)+'ms');
console.log('callbacks (n, ms total, max)');for(const c of out.cb.slice(0,25))console.log('  ',c.join(' | '));
console.log('gfx',JSON.stringify(await p.evaluate(()=>{const s=window.GFX&&GFX.stats();return s&&{mode:s.mode,tier:s.tier,pr:s.pr,shadow:s.shadow,maxTex:__g.renderer.capabilities.maxTextureSize};})));
console.log('scene',JSON.stringify(out.scene),'bq',JSON.stringify(out.slices&&{pending:out.slices.pending,last:out.slices.log.slice(-12)}));
console.log('spikes',JSON.stringify(out.spikes.slice(0,20)));
console.log('cpu by file',JSON.stringify(out.cpuFile.slice(0,20)));
console.log('cpu by fn',JSON.stringify(out.cpuFn.slice(0,25)));
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');
await b.close();})();

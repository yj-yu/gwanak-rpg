// 쉬는 틈 모듈(idle-mods.js) 점검: 휴대폰 크기 창에서 건물 짓기 대기열이 오래 밀려 있어도 게임이 뜬 뒤 1~2분 안에 첫 모듈부터 읽기 시작하는지(정기 개선 5회차)
// 사용: flock /tmp/pw.lock node tests/run.js tests/idlemodstest.js /tmp/out
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.IdleMods,null,{timeout:240000});
const t0=Date.now();let st;
for(let i=0;i<60;i++){st=await p.evaluate(()=>({done:IdleMods.done.length,total:IdleMods.list.length,bq:window.BuildQueue?BuildQueue.pending:-1}));if(st.done>=1)break;await p.waitForTimeout(3000);}
const sec=Math.round((Date.now()-t0)/1000);let fail=0;
const ok=st.done>=1;if(!ok)fail++;console.log((ok?'OK   ':'FAIL ')+'첫 모듈 읽음 '+JSON.stringify(st)+' '+sec+'초');
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');console.log(fail?'FAILED '+fail:'ALL OK');await b.close();})();

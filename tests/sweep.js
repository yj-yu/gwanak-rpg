// 정기 점검(주기적 디버깅) 실행기. BUGS.md 「주기적 디버깅」 절의 1단계.
// 정적 검사(문법, JSON, 연결 누락) 뒤에 브라우저 스모크 테스트를 하나씩 차례로 돌리고, 결과를 표로 남긴다.
//
//   node tests/sweep.js [출력폴더] [옵션]
//     --quick          정적 검사 + 핵심 테스트 6개만 (약 10분)
//     --static         정적 검사만 (몇 초)
//     --only a,b       이름에 a 또는 b가 들어간 테스트만 (예: --only wild,explore)
//     --part 2/3       테스트 목록을 3등분한 것 중 둘째 묶음만 (나눠 돌릴 때)
//     --timeout 600    테스트 하나의 제한 시간(초, 기본 600)
//   끝나면 <출력폴더>/sweep-report.md, sweep-report.json 을 쓰고, 실패가 있으면 종료 코드 1.
//   NODE_PATH에 playwright가 없으면 npm 전역 경로를 알아서 붙인다. 브라우저가 없으면 tests/run.js가 시스템 Chrome을 쓴다.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const ROOT=path.resolve(__dirname,'..');
const args=process.argv.slice(2);const flag=n=>args.includes('--'+n);const opt=n=>{const i=args.indexOf('--'+n);return i>=0?args[i+1]:null;};
const OUT=path.resolve(args.find((a,i)=>!a.startsWith('--')&&!(i>0&&['--only','--part','--timeout'].includes(args[i-1])))||'/tmp/sweep');
fs.mkdirSync(OUT,{recursive:true});
const TIMEOUT=(+opt('timeout')||600)*1000;

/* ───────── 1. 정적 검사 ───────── */
const stat=[];const sOk=(name,ok,info)=>{stat.push({name,ok:!!ok,info:info||''});console.log(ok?'PASS':'FAIL','[정적]',name,ok?'':info||'');};
const rel=f=>path.relative(ROOT,f);
function walk(dir,ext,out=[]){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name==='node_modules'||e.name==='.git')continue;const f=path.join(dir,e.name);if(e.isDirectory())walk(f,ext,out);else if(ext.includes(path.extname(e.name)))out.push(f);}return out;}
async function staticChecks(){
  // 1) 문법: 루트, server, tests, tools의 .js/.mjs (압축 번들 제외)
  const skip=new Set(['three.min.js','gltf-loader.js']);const bad=[];let n=0;const tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'sweep-'));
  const js=[...fs.readdirSync(ROOT).filter(f=>f.endsWith('.js')&&!skip.has(f)).map(f=>path.join(ROOT,f)),...['server','tests','tools'].flatMap(d=>fs.existsSync(path.join(ROOT,d))?walk(path.join(ROOT,d),['.js','.mjs','.cjs']):[])];
  for(const f of js){n++;let target=f;const src=fs.readFileSync(f,'utf8');
    if(path.extname(f)==='.js'&&/^\s*(import\s|export\s)/m.test(src)){target=path.join(tmp,n+'.mjs');fs.writeFileSync(target,src);} // ES 모듈(server/)은 .mjs로 옮겨 검사
    const r=cp.spawnSync(process.execPath,['--check',target],{encoding:'utf8'});if(r.status!==0)bad.push(rel(f)+': '+(r.stderr||'').split('\n').filter(l=>/Error/.test(l))[0]);}
  try{fs.rmSync(tmp,{recursive:true,force:true});}catch(_){}
  sOk(`자바스크립트 문법 (${n}개 파일)`,!bad.length,bad.slice(0,5).join(' | '));
  // 2) JSON
  const jbad=[];const jsons=walk(ROOT,['.json']).filter(f=>!/[\\/]vendor[\\/]/.test(f));for(const f of jsons){try{JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){jbad.push(rel(f)+': '+e.message.slice(0,80));}}
  sOk(`JSON 형식 (${jsons.length}개 파일)`,!jbad.length,jbad.slice(0,5).join(' | '));
  // 3) index.html이 부르는 파일이 모두 있는가, 두 번 부르는 것은 없는가
  const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');const srcs=[...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"#?]+)"/g)].map(m=>m[1]).filter(s=>!/^https?:|^data:/.test(s));
  const miss=srcs.filter(s=>!fs.existsSync(path.join(ROOT,s)));const scripts=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]);const dup=scripts.filter((s,i)=>scripts.indexOf(s)!==i);
  sOk(`index.html이 부르는 파일 (${srcs.length}개)`,!miss.length&&!dup.length,[miss.length?'없음: '+miss.join(', '):'',dup.length?'중복: '+dup.join(', '):''].filter(Boolean).join(' / '));
  // 4) 루트의 게임 모듈이 index.html에 연결돼 있는가 (만들어 놓고 안 붙인 파일 찾기)
  // 실내 모듈은 파일 이름을 조합한다. 실제 출입구 코드가 읽고 등록한 방만 연결로 센다.
  let indoor=new Set();
  if(scripts.includes('indoor-access.js')){
    try{const scan=await require('./indoor-modules.cjs')();indoor=scan.requested;
      sOk('실내 경로 연결',true,scan.doors+'곳, 다른 층 '+scan.otherFloors+'개');}
    catch(e){sOk('실내 경로 연결',false,e.message);}
  }
  const rootJS=fs.readdirSync(ROOT).filter(f=>f.endsWith('.js'));
  const sources=new Map(rootJS.map(f=>[f,fs.readFileSync(path.join(ROOT,f),'utf8')]));
  const loose=rootJS.filter(f=>!indoor.has(f)&&!scripts.includes(f)&&!html.includes(f)&&!['landmarkshots.js'].includes(f)&&!rootJS.some(o=>o!==f&&sources.get(o).includes(f)));
  sOk('연결 안 된 모듈 없음',!loose.length,loose.join(', '));
  // 5) 전설 팩, 위키 목차가 가리키는 파일
  const lmiss=[];try{const idx=JSON.parse(fs.readFileSync(path.join(ROOT,'legends/index.json'),'utf8'));const list=Array.isArray(idx)?idx:(idx.packs||idx.files||[]);for(const p of list){const name=typeof p==='string'?p:(p.file||p.id);if(!name)continue;const f=name.endsWith('.json')?name:name+'.json';if(!fs.existsSync(path.join(ROOT,'legends',f)))lmiss.push('legends/'+f);}}catch(e){lmiss.push('legends/index.json: '+e.message);}
  try{const w=JSON.parse(fs.readFileSync(path.join(ROOT,'wiki/pages/index.json'),'utf8'));for(const g of w.groups||[])for(const p of g.pages||[])if(!fs.existsSync(path.join(ROOT,'wiki/pages',p.id+'.md')))lmiss.push('wiki/pages/'+p.id+'.md');}catch(e){lmiss.push('wiki/pages/index.json: '+e.message);}
  sOk('전설 팩, 위키 목차가 가리키는 파일',!lmiss.length,lmiss.join(', '));
  // 6) 저장 키가 서로 겹치지 않는가 (모듈마다 localStorage 키 하나)
  const keys={};for(const f of fs.readdirSync(ROOT).filter(f=>f.endsWith('.js')&&!skip.has(f)&&f!=='i18n-en.js')){const m=fs.readFileSync(path.join(ROOT,f),'utf8').match(/const KEY="(gwanak[-.\w]+)"/);if(m)(keys[m[1]]=keys[m[1]]||[]).push(f);}
  const clash=Object.entries(keys).filter(([,v])=>v.length>1).map(([k,v])=>k+' ← '+v.join(', '));
  sOk(`저장 키 중복 없음 (${Object.keys(keys).length}개)`,!clash.length,clash.join(' | '));
  // 7) 병합 충돌 표시가 남아 있지 않은가
  const conf=[];for(const f of [...walk(ROOT,['.js','.html','.md','.css']).filter(f=>!/three\.min|gltf-loader|[\\/]vendor[\\/]/.test(f))]){if(/^(<{7} |>{7} |={7}$)/m.test(fs.readFileSync(f,'utf8')))conf.push(rel(f));}
  sOk('병합 충돌 표시 없음',!conf.length,conf.slice(0,8).join(', '));
  // 8) 영어판: 영어 없는 새 문구가 없는가 (tests/i18ncheck.js)
  {const r=cp.spawnSync(process.execPath,[path.join(__dirname,'i18ncheck.js')],{encoding:'utf8'});const tail=(r.stdout||'').trim().split('\n').filter(l=>/영어 없는|^\S+:\S+\s/.test(l));sOk('영어판 새 문구 누락 없음 (i18ncheck)',r.status===0,tail.slice(0,6).join(' | '));}
}

/* ───────── 2. 브라우저 테스트 ───────── */
// 로컬 서버가 따로 필요하거나(enrolltest, multitest, shared-carstest) 그림만 찍는(*shots) 것은 뺀다
const SKIP=/shots\.js$|^run\.js$|^sweep\.js$|^_|^enrolltest\.js$|^multitest\.js$|^shared-carstest\.js$/;
const QUICK=['boot.js','rpgtest.js','playtest.js','jobstest.js','exploretest.js','wildtest.js'];
// 환경 변수가 있어야 도는 테스트: 없으면 건너뛴다(실패로 치지 않는다)
const NEEDS={}; // glbtest.js는 GLB가 없으면 models/ 안의 GLB를 쓴다(BUG-019)
const ENV={'exploretest.js':{NO_ASSETS:'1'},'wildtest.js':{NO_ASSETS:'1'},'goalstest.js':{NO_ASSETS:'1'}};
function listTests(){let t=fs.readdirSync(__dirname).filter(f=>(/test\.(js|mjs)$/.test(f)||f==='boot.js')&&!SKIP.test(f)).sort(); // 이름이 …test.js, …test.mjs인 것만(측정, 그림 도구 제외)
  t=['boot.js',...t.filter(f=>f!=='boot.js')];if(flag('quick'))t=t.filter(f=>QUICK.includes(f));
  const only=opt('only');if(only){const k=only.split(',').filter(Boolean);t=t.filter(f=>k.some(x=>f.includes(x)));}
  const part=opt('part');if(part){const [a,b]=part.split('/').map(Number);if(a>=1&&b>=a)t=t.filter((_,i)=>i%b===a-1);}return t;}
function nodePath(){let p=process.env.NODE_PATH||'';try{require.resolve('playwright');}catch(_){try{const g=cp.execSync('npm root -g',{encoding:'utf8'}).trim();p=p?p+path.delimiter+g:g;}catch(_){}}return p;}
function runOne(file,NODE_PATH){return new Promise(res=>{const t0=Date.now();if(NEEDS[file]&&!process.env[NEEDS[file]])return res({file,ok:true,skip:true,pass:0,fail:0,code:0,sec:0,why:'건너뜀: 환경 변수 '+NEEDS[file]+' 필요',fails:[]});const out=path.join(OUT,file.replace(/\.m?js$/,''));fs.mkdirSync(out,{recursive:true});let buf='',done=false;
  const ch=cp.spawn(process.execPath,file.endsWith('.mjs')?[path.join(__dirname,file)]:[path.join(__dirname,'run.js'),path.join(__dirname,file),out], // .mjs는 브라우저 없이 도는 서버 로직 테스트
    {cwd:ROOT,env:Object.assign({},process.env,{NODE_PATH},ENV[file]||{})});
  const fin=(code,why)=>{if(done)return;done=true;clearTimeout(timer);fs.writeFileSync(path.join(out,'output.txt'),buf);
    const lines=buf.split('\n');const cnt=re=>lines.reduce((s,l)=>s+(l.match(re)||[]).length,0);
    // 테스트마다 출력 모양이 다르다: "PASS 이름", "PASS | 이름", "[PASS] 이름" 줄을 센다
    const pass=lines.filter(l=>/^\[?PASS\b/.test(l.trim())).length,failL=lines.filter(l=>/^\[?FAIL\b/.test(l.trim()));
    const err=lines.filter(l=>/^(ERRORS |TEST ERROR|sim err)|Error: |예외/.test(l.trim())&&!/^\[?PASS\b/.test(l.trim()));
    const ok=!why&&code===0&&!failL.length&&!err.length;
    res({file,ok,pass,fail:failL.length,code,sec:Math.round((Date.now()-t0)/1000),why:why||'',fails:[...failL,...(failL.length?[]:err)].slice(0,8).map(l=>l.trim().slice(0,300))});};
  const timer=setTimeout(()=>{try{ch.kill('SIGKILL');}catch(_){}fin(null,'시간 초과 '+TIMEOUT/1000+'초');},TIMEOUT);
  ch.stdout.on('data',d=>buf+=d);ch.stderr.on('data',d=>buf+=d);ch.on('error',e=>fin(null,'실행 실패 '+e.message));ch.on('close',code=>fin(code));});}

(async()=>{const t0=Date.now();console.log('== 정적 검사');await staticChecks();
  const res=[];if(!flag('static')){const tests=listTests();const NP=nodePath();console.log(`== 브라우저 테스트 ${tests.length}개 (하나씩, 출력은 ${OUT})`);
    for(const f of tests){process.stdout.write(`… ${f} `);const r=await runOne(f,NP);res.push(r);console.log(`${r.skip?'SKIP':r.ok?'PASS':'FAIL'} (${r.pass} 통과${r.fail?', '+r.fail+' 실패':''}${r.why?', '+r.why:''}, ${r.sec}초)`);for(const l of r.fails)console.log('    '+l);}}
  let head='';try{head=cp.execSync('git log -1 --format="%h %s"',{cwd:ROOT,encoding:'utf8'}).trim();}catch(_){}
  const sBad=stat.filter(s=>!s.ok),tBad=res.filter(r=>!r.ok);const when=new Date().toISOString().replace('T',' ').slice(0,16)+' UTC';
  const md=[`# 정기 점검 결과`,``,`- 때: ${when}`,`- 커밋: ${head}`,`- 정적 검사: ${stat.length-sBad.length}/${stat.length} 통과`,`- 브라우저 테스트: ${res.length-tBad.length}/${res.length} 통과 (${Math.round((Date.now()-t0)/60000)}분)`,``,
    `## 정적 검사`,``,`| 항목 | 결과 | 내용 |`,`| --- | --- | --- |`,...stat.map(s=>`| ${s.name} | ${s.ok?'✅':'❌'} | ${s.info.replace(/\|/g,'/')} |`),``,
    ...(res.length?[`## 브라우저 테스트`,``,`| 테스트 | 결과 | 통과 | 실패 | 시간 | 비고 |`,`| --- | --- | --- | --- | --- | --- |`,...res.map(r=>`| ${r.file} | ${r.skip?'⏭️':r.ok?'✅':'❌'} | ${r.pass} | ${r.fail} | ${r.sec}초 | ${r.why} |`),``]:[]),
    ...(tBad.length?[`## 실패 내용`,``,...tBad.flatMap(r=>[`### ${r.file}`,``,...(r.fails.length?r.fails.map(l=>'- `'+l.replace(/`/g,"'")+'`'):['- 출력에 FAIL 줄 없음 (종료 코드 '+r.code+')']),`- 전체 출력: ${path.join(OUT,r.file.replace(/\.m?js$/,''),'output.txt')}`,``])]:[])].join('\n');
  fs.writeFileSync(path.join(OUT,'sweep-report.md'),md);fs.writeFileSync(path.join(OUT,'sweep-report.json'),JSON.stringify({when,head,static:stat,tests:res},null,1));
  console.log(`\n정적 ${stat.length-sBad.length}/${stat.length}, 테스트 ${res.length-tBad.length}/${res.length} 통과 → ${path.join(OUT,'sweep-report.md')}`);
  process.exit(sBad.length||tBad.length?1:0);})();

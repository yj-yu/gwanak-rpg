// 구슬 게이지와 월드 회복 구슬 스모크(orbs.js): 기본 시험관 표시, 캔버스 배치, 떨어진 구슬 흡수 회복, 회복 샘, 바/구슬 전환, 저장
// 사용: node tests/run.js tests/orbstest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&role=student&server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i).slice(0,300)]);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:760}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/orbs/i.test(m.text()))errs.push(m.text().slice(0,160));});
try{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.Orbs&&window.Vitals&&window.__rpg&&__rpg.started,null,{timeout:600000});await p.waitForTimeout(6000);
const r=await p.evaluate(async()=>{const g=__g,O=Orbs,V=Vitals,o={};g.closeCard();g.P.inside=null;
  o.mode=O.mode;o.cls=document.body.classList.contains('vt-orbs');
  const tubes=document.querySelectorAll('#ob-panel canvas.ob-d'),c=tubes[0],dpr=Math.min(2,devicePixelRatio||1);
  o.canvas=tubes.length;
  o.visible=!!(c&&c.getBoundingClientRect().width>0&&c.width===Math.round(188*dpr)&&c.height===Math.round(42*dpr)
    &&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x!==0));
  V.hp=V.max*0.4;const h0=V.hp;O.drop(g.P.x+3,g.P.z+3,2,["hp","hp"]);await new Promise(r=>setTimeout(r,8000));o.healed=V.hp>h0;o.left=O.drops().length;
  const s=O.springs()[0];o.springs=O.springs().length;if(s){g.P.x=s.x;g.P.z=s.z;await new Promise(r=>setTimeout(r,800));o.sprUsed=!O.springs()[0].ready;}
  O.setMode('bar');o.bar=!document.body.classList.contains('vt-orbs')&&!c?.isConnected;O.setMode('orb');o.reused=c?.isConnected&&document.querySelector('#ob-panel canvas')===c;o.saved=!!(RPGSave.collect().ext||{}).orbs;return o;});
ok('기본 시험관 표시',r.mode==='orb'&&r.cls&&r.canvas===1&&r.visible,r);ok('떨어진 구슬 흡수 회복',r.healed&&r.left===0,r);ok('회복 샘',r.springs>=4&&r.sprUsed,r);ok('바 전환, 저장',r.bar&&r.reused&&r.saved,r);
await p.screenshot({path:OUT+'/orbs.png'});
ok('페이지 오류 없음',!errs.length,errs);}catch(e){ok('실행',false,e.message);}
for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);await b.close();})();

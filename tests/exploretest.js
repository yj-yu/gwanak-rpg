// 관악 탐험 스모크 테스트: 안개 지도, 전망 포인트, 시간의 조각, 해태 물길, 보물 쪽지, 돌탑, 클로버, 저장
// 사용: NO_ASSETS=1 node tests/run.js tests/exploretest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/Explore|RPG/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-explore-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Explore&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();RPG._.R.queue.length=0;});
const calm=()=>p.evaluate(()=>{RPG._.R.queue.length=0;__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;});
const def=await p.evaluate(()=>{const X=Explore,g=__g;const free=c=>!g.buildingAt(c[0],c[1],0);return {reach:X.reach(),zones:X.ZONES.length,v:X.VISTA.length,f:X.FRAG.length,h:X.HAE.length,free:[...X.FRAG,...X.HAE,...X.VISTA].every(o=>free(o.c)),sep:X.FRAG.every((a,i)=>X.FRAG.every((b,j)=>i===j||Math.hypot(a.c[0]-b.c[0],a.c[1]-b.c[1])>5))};});
ok('만들어진 것: 칸 300개 이상, 구역 9, 전망 6, 조각 14, 해태 6, 모두 건물 밖',def.reach>300&&def.zones===9&&def.v===6&&def.f===14&&def.h===6&&def.free&&def.sep,def);
// 걷기 → 칸이 밝아진다
const fog=await p.evaluate(async()=>{const g=__g,X=Explore;const n0=X.cells.size;const nodes=g.NODES;let k=0;for(let i=0;i<nodes.length&&k<12;i+=Math.floor(nodes.length/14)){g.P.x=nodes[i][0];g.P.z=nodes[i][1];X.frame();k++;}return {n0,n1:X.cells.size,pct:X.totalPct()};});
ok('걸으면 안개가 걷힌다',fog.n1>=fog.n0+6&&fog.pct>0,fog);
// 전망 포인트
// 탐험 경험치로 레벨이 올랐다면 특성을 먼저 고른다. 카드가 열려 있으면 전망 안내는 기다린다.
await calm();
const vis=await p.evaluate(async()=>{
  const g=__g,X=Explore,v=X.VISTA[0],card=document.getElementById('card'),n0=X.cells.size;
  g.P.x=v.c[0]+2;g.P.z=v.c[1]+2;
  for(let i=0;i<30&&!X.S.vista.length;i++){
    if(!card.hidden)document.querySelector('#perkGrid button')?.click();
    X.frame();
    if(!X.S.vista.length)await new Promise(r=>setTimeout(r,200));
  }
  return {got:X.S.vista.length,add:X.cells.size-n0,t:document.getElementById('cwho').innerText,btn:[...document.querySelectorAll('#cacts button')].some(b=>/돌탑/.test(b.textContent))};
});
ok('전망 포인트: 도착하면 둘레 안개가 걷히고 돌탑 버튼',vis.got===1&&vis.add>=5&&/전망 포인트/.test(vis.t)&&vis.btn,vis);
// 돌탑: 가운데에서 올리면 단이 오른다
const tw=await p.evaluate(async()=>{[...document.querySelectorAll('#cacts button')].find(b=>/돌탑/.test(b.textContent)).click();let ups=0;for(let i=0;i<400&&ups<3;i++){await new Promise(r=>setTimeout(r,15));const d=document.getElementById('twDot');if(!d)break;const pos=parseFloat(d.style.left.replace('calc(',''));if(Math.abs(pos-50)<3){[...document.querySelectorAll('#cacts button')].find(b=>/돌 올리기/.test(b.textContent)).click();ups++;await new Promise(r=>setTimeout(r,200));}}
  const b=[...document.querySelectorAll('#cacts button')].find(b=>/그만 쌓기/.test(b.textContent));b&&b.click();return {ups,rec:Explore.S.tower,txt:document.getElementById('twTxt').textContent};});
ok('돌탑 쌓기: 박자를 맞추면 기록이 남는다',tw.ups>=2&&tw.rec>=2,tw);
// 시간의 조각 + 탐지기
await calm();
const fr=await p.evaluate(async()=>{const g=__g,X=Explore;const f=X.FRAG[1];g.P.x=f.c[0]+60;g.P.z=f.c[1];await new Promise(r=>setTimeout(r,700));RPG._.R.queue.length=0;document.getElementById('card').hidden=true;X.frame();const far=document.getElementById('exDet').innerText;g.P.x=f.c[0]+3;g.P.z=f.c[1]+2;await new Promise(r=>setTimeout(r,700));RPG._.R.queue.length=0;document.getElementById('card').hidden=true;X.frame();const nearT=document.getElementById('exDet').innerText;
  RPG._.R.queue.length=0;document.getElementById('card').hidden=true;const h=RPGX.hint('');const used=RPGX.interact();return {far,nearT,h,used,got:X.S.frag.length,t:document.getElementById('cwho').innerText,body:document.getElementById('cbody').innerText.slice(0,80)};});
ok('시간의 조각: 탐지기 신호가 세지고, E로 파면 연대기 한 줄',/신호|가까/.test(fr.far)&&/발밑/.test(fr.nearT)&&/파 보기/.test(fr.h)&&fr.used===true&&fr.got===1&&/시간의 조각/.test(fr.t),fr);
// 해태 물길
await calm();
const hae=await p.evaluate(()=>{const g=__g,X=Explore;const a=X.HAE[0],b=X.HAE[2];g.P.x=a.c[0]+2;g.P.z=a.c[1]+1;RPGX.interact();const one=[...document.querySelectorAll('#cacts button')].filter(x=>x.textContent.startsWith('→')).length;document.getElementById('card').hidden=true;
  g.P.x=b.c[0]+2;g.P.z=b.c[1]+1;RPGX.interact();const go=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith('→'));const t0=g.t;go&&go.click();return {one,two:!!go,n:X.S.hae.length,d:Math.hypot(g.P.x-a.c[0],g.P.z-a.c[1]),dt:g.t-t0};});
ok('해태 물길: 두 번째 석상부터 서로 오간다(5분)',hae.one===0&&hae.two&&hae.n===2&&hae.d<12&&hae.dt>=4,hae);
// 보물 쪽지
await calm();
const hunt=await p.evaluate(()=>{const g=__g,X=Explore;const h=X.newHunt();X.huntCard();const txt=document.getElementById('cbody').innerText;document.getElementById('card').hidden=true;const pay0=g.P.pay;
  for(let i=0;i<3;i++){const b=g.B[X.S.hunt?X.S.hunt.steps[X.S.hunt.i]:0];const d=g.NODES[b.door]||b.c;g.P.x=d[0]+3;g.P.z=d[1]+3;X.huntTick();document.getElementById('card').hidden=true;}
  return {steps:h.steps.length,clue:/번호/.test(txt),done:X.S.hunt===null,hunts:X.S.hunts,paid:g.P.pay-pay0};});
ok('보물 쪽지: 동 번호 문제 세 줄 → 보물',hunt.steps===3&&hunt.clue&&hunt.done&&hunt.hunts===1&&hunt.paid>=8000,hunt);
// 네잎클로버
await calm();
const cl=await p.evaluate(()=>{const g=__g,X=Explore;const c=g.BUDLE.p.reduce((s,q)=>[s[0]+q[0]/g.BUDLE.p.length,s[1]+q[1]/g.BUDLE.p.length],[0,0]);g.P.x=c[0];g.P.z=c[1];g.t=Math.floor(g.t/1440)*1440+12*60;const f=X.find();if(!f)return {err:'no clover'};f.run();const n=document.querySelectorAll('#clG button').length;[...document.querySelectorAll('#clG button')].find(b=>b.textContent==='🍀').click();return {hint:f.hint,n,got:X.S.clover};});
ok('네잎클로버: 버들골에서 36칸 중 하나',cl.n===36&&cl.got===1,cl);
// 수첩과 지도, 저장
await calm();
const ui=await p.evaluate(()=>{document.getElementById('exBtn').click();const cv=document.getElementById('exMap');const a={t:document.getElementById('cwho').innerText,cv:cv&&cv.width>100,zones:document.querySelectorAll('.exz>div').length,rank:Explore.rank(),pts:Explore.points()};
  [...document.querySelectorAll('#cacts button')].find(b=>/연대기/.test(b.textContent)).click();const ch=document.querySelectorAll('.exc li').length;__g.closeCard();window.dispatchEvent(new Event('beforeunload'));const sv=JSON.parse(localStorage.getItem('gwanak-explore-v1'));return {a,ch,sv:{cells:sv.cells.length,vista:sv.vista.length,frag:sv.frag.length,hae:sv.hae.length,hunts:sv.hunts}};});
ok('탐험 수첩: 지도, 구역, 연대기 14줄, 저장',/탐험 수첩/.test(ui.a.t)&&ui.a.cv&&ui.a.zones>=7&&ui.ch===14&&ui.sv.cells>10&&ui.sv.vista===1&&ui.sv.frag===1&&ui.sv.hae===2&&ui.sv.hunts===1,ui);
await p.evaluate(()=>{Explore.reveal(__g.P.x,__g.P.z,900);Explore.book();});await p.waitForTimeout(8000);await p.screenshot({path:OUT+'/탐험-수첩.png',timeout:150000});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');if(results.some(c=>!c))process.exitCode=1;}})();

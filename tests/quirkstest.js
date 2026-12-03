// 딴짓 도감(quirks.js)과 아재 교수 유행어 과외(memes.js) 스모크
// 사용: flock /tmp/pw.lock node tests/run.js tests/quirkstest.js /tmp/qk
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:720}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/quirks|memes/i.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{for(const k of ['gwanak-quirks-v1','gwanak-memes-v1'])localStorage.removeItem(k);}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g,null,{timeout:300000});await p.evaluate(()=>{if(!window.Memes&&!window.__memesLoading){const s=document.createElement('script');s.src='memes.js';document.head.appendChild(s);}});
await p.waitForFunction(()=>window.__g&&window.__rpg&&__rpg.started&&window.Quirks&&window.Memes&&window.FunHub&&document.getElementById('loading').hidden,null,{timeout:300000});
await p.waitForTimeout(1200);
const calm=()=>p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{RPG._.R.queue.length=0;}catch(_){}__g.P.inside&&__g.exitBuilding&&__g.exitBuilding();document.getElementById('card').hidden=true;document.querySelectorAll('.cl-ov,#core-ov,#fh-ov').forEach(e=>e.remove());});
await calm();
ok('놀거리에 딴짓 도감 등록',await p.evaluate(()=>!!FunHub.items.quirks&&Quirks.LIST.length>=15));
ok('자동 테스트에서는 타이머가 꺼져 있어 저절로 걸리지 않음',await p.evaluate(()=>Quirks.count()===0));
// 한 평가 안에서 위치를 바꾸며 step을 돌린다(그 사이 프레임이 없어 게임 루프가 끼어들지 않는다)
const r=await p.evaluate(()=>{const G=__g,P=G.P,Q=Quirks;const x0=P.x,z0=P.z;const out={};
  Q._reset();Q.step(1);
  for(let i=0;i<25;i++){P.x+=13;Q.step(1);}out.sprint=Q.has('sprint');            // 달리기 325m
  P.x=x0;P.z=z0;Q._reset();Q.step(1);
  for(let i=0;i<8;i++){P.x+=5;Q.step(1);}for(let i=0;i<47;i++)Q.step(1);out.npc=Q.has('npc');   // 40m 걷고 47초 가만히
  P.x=x0;P.z=z0;Q._reset();Q.step(1);
  for(let i=0;i<62;i++){P.x+=(i%2?-4:4);Q.step(1);}out.circle=Q.has('circle');    // 왔다 갔다 248m, 제자리
  P.x=x0;P.z=z0;Q._reset();Q.step(1);
  P.riding={x:P.x,z:P.z};Q.step(1);Q.step(2);P.riding=null;Q.step(1);out.hopoff=Q.has('hopoff');
  P.riding={x:P.x,z:P.z};Q.step(1);for(let i=0;i<20;i++){P.riding.x+=30;Q.step(1);}P.riding=null;Q.step(1);out.loop=Q.has('loop');
  P.inside=G.LIB;Q.step(1);Q.step(3);P.inside=null;Q.step(1);out.peek=Q.has('peek');
  // 노을 맛집: 정문보다 50m 높은 곳(hAt을 잠깐 바꿔 흉내), 18시, 가만히 31초
  {const hA=G.hAt,hO=G.hourOf,g=G.GATE;G.hAt=(x,z)=>Math.hypot(x-g[0],z-g[1])<5?0:80;G.hourOf=()=>18;P.x=x0;P.z=z0;Q._reset();Q.step(1);for(let i=0;i<32;i++)Q.step(1);out.dusk=Q.has('dusk');G.hAt=hA;G.hourOf=hO;}
  P.x=x0;P.z=z0;Q.step(1);
  out.sprintGone=Q.has('sprint');out.count=Q.count();return out;});
ok('달리기 300m → 1교시의 다리',r.sprint,r);
ok('가만히 45초 → NPC 의심',r.npc,r);
ok('왔다 갔다 → 제자리 등교',r.circle,r);
ok('셔틀 타자마자 내리기 → 하지만 빨랐죠',r.hopoff,r);
ok('셔틀 한 바퀴 → 순환선 관광객',r.loop,r);
ok('중도 4초 → 뒷공부 12초 컷',r.peek,r);
ok('해 질 녘 높은 곳에서 가만히 → 노을 맛집',r.dusk,r);
await calm();
const card=await p.evaluate(async()=>{for(let i=0;i<5;i++){Quirks.open();__g.closeCard();}Quirks.open();await new Promise(r=>setTimeout(r,200));const c=document.getElementById('card');
  return {shown:!c.hidden,items:c.querySelectorAll('.qk-it').length,hidden:c.querySelectorAll('.qk-it.no').length,meta:Quirks.has('meta'),txt:c.textContent.slice(0,60)};});
ok('도감 카드: 칸 전부 보이고 못 찾은 칸은 귀띔만, 다섯 번 열면 한 칸',card.shown&&card.items===await p.evaluate(()=>Quirks.LIST.length)&&card.hidden>0&&card.meta,card);
await p.screenshot({path:OUT+'/qk-card.png'});
await calm();
ok('자리 비움 3분 → 화면 보호기',await p.evaluate(async()=>{Quirks._afk(200);await new Promise(r=>setTimeout(r,1600));return Quirks.has('afk');}));
// 위 단계들이 _reset()으로 S를 비우므로 peek는 이미 지워졌다. 마지막에 걸린 afk와 meta가 저장됐는지 본다
ok('저장',await p.evaluate(async()=>{await new Promise(r=>setTimeout(r,500));const o=JSON.parse(localStorage.getItem('gwanak-quirks-v1')||'{}');return !!(o.got&&o.got.afk&&o.got.meta);}));
// 유행어 과외
await calm();
const tu=await p.evaluate(async()=>{const M=Memes;const bad=M.TUTOR.filter(t=>!M.M[t[0]]||t.length!==6).map(t=>t[0]);
  M.tutor();await new Promise(r=>setTimeout(r,150));const c=document.getElementById('card');const acts=[...document.querySelectorAll('#cacts button')].map(b=>b.textContent);
  const t=M.tutNext();const btn=[...document.querySelectorAll('#cacts button')].find(b=>b.textContent===t[2]);btn&&btn.click();await new Promise(r=>setTimeout(r,150));
  const after=c.textContent;return {bad,acts:acts.length,learned:Object.keys(M.S.tut||{}).length,shows:after.includes(t[5]),heard:!!M.S.heard[t[0]],again:M.S.tutDay!=null};});
ok('유행어 과외: 낱말 12개가 밈 사전에 있고, 정답을 고르면 교수가 배운다',tu.bad.length===0&&tu.acts===3&&tu.learned===1&&tu.shows&&tu.heard,tu);
await p.screenshot({path:OUT+'/qk-tutor.png'});
// 일화(썰): NPC에게 '재밌는 얘기 없어요?'
await calm();
const ta=await p.evaluate(async()=>{const M=Memes,g=__g;const n=g.npcs.find(n=>n.vis&&!n.inside&&!n.isCat&&n.name)||g.npcs[0];const ids=new Set(M.TALES.map(t=>t[0]));
  let cards=0;for(let i=0;i<5;i++){M.tale(n);await new Promise(r=>setTimeout(r,80));if(!document.getElementById('card').hidden)cards++;}
  const heard=Object.keys(M.S.tales||{}).length;M.taleBook();await new Promise(r=>setTimeout(r,80));const book=document.getElementById('card').textContent;
  const brag=JSON.stringify([M.TALES,M.JOKES,M.GAGS,Object.values(M.M)]).match(/전교 1등|수능 만점|과잠|학벌/g);
  return {n:M.TALES.length,uniq:ids.size,cards,heard,book:book.includes('썰 수첩'),brag};});
ok('일화: 36개 안팎, 하루 새 얘기 4개까지, 썰 수첩에 모임, 자랑 낱말 없음',ta.n>=30&&ta.uniq===ta.n&&ta.cards===5&&ta.heard===4&&ta.book&&!ta.brag,ta);
ok('오류 없음',errs.length===0,errs.slice(0,5));
}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(`\n${results.length-f}/${results.length} pass`);process.exit(f?1:0);})();

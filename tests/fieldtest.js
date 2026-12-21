// GPS 모드 스모크 테스트: 지도, 명소 로드, 캠퍼스 밖/신호 약함/이동 중에는 인증 안 됨, 현장 도장, 칭호, 저장, 산자락 밤 쉼, 발자국, 안내, 연습 모드, 본체 연결
// 사용: node tests/run.js tests/fieldtest.js [출력폴더]   (3D 본체를 띄우지 않아 금방 끝난다)
const {chromium}=require('playwright');
const BASE=process.argv[2].replace(/index\.html.*/,''),OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch();try{
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'field.html',{waitUntil:'commit'});await p.waitForFunction(()=>window.Field&&Field.M,null,{timeout:30000});await p.evaluate(()=>Field.ready);
const d0=await p.evaluate(()=>({n:Field.M.spots.length,ids:new Set(Field.M.spots.map(s=>s.id)).size,minR:Math.min(...Field.M.spots.map(s=>s.r)),st:Field.state(),bytes:JSON.stringify(Field.M).length,
  rt:(()=>{const ll=Field.toLL(120,-340),xz=Field.toXZ(ll[0],ll[1]);return Math.hypot(xz[0]-120,xz[1]+340);})(),gate:Field.toLL(Field.M.gate[0],Field.M.gate[1])}));
ok('로드: 명소 41곳, 반경 50m 이상, 지도 300KB 이하, 좌표 왕복 오차 없음, 정문 위경도가 관악',d0.n===41&&d0.ids===41&&d0.minR>=50&&d0.bytes<300000&&d0.rt<0.01&&Math.abs(d0.gate[0]-37.4656)<0.002&&Math.abs(d0.gate[1]-126.9483)<0.004&&d0.st.cellTotal>200,d0);
ok('첫 화면: 안내 창과 「위치 켜고 시작」, 위치는 아직 꺼짐',/GPS 모드/.test(d0.st.card||'')&&/위치 켜고 시작/.test(d0.st.card)&&!d0.st.tracking,d0.st);
await p.screenshot({path:OUT+'/field-intro.png'});
// 가짜 위치 넣기: 명소 좌표(m)를 위경도로 바꿔 Field.feed로
const feed=(id,o)=>p.evaluate(([id,o])=>{const F=Field;Field.hush();let x,z;if(Array.isArray(id)){x=id[0];z=id[1];}else{const s=F.M.spots.find(s=>s.id===id);x=s.c[0]+(o.dx||0);z=s.c[1]+(o.dz||0);}
  const ll=F.toLL(x,z);F.feed({lat:ll[0],lon:ll[1],acc:o.acc==null?8:o.acc,speed:o.speed==null?1:o.speed,t:o.t||Date.now()});return Object.assign(F.state(),{got:!Array.isArray(id)&&!!F.S.stamps[id],titles:F.S.titles.slice(),saved:JSON.parse(localStorage.getItem('gwanak-field-v1')||'null')});},[id,o||{}]);
const far=await p.evaluate(()=>{Field.feed({lat:37.5663,lon:126.9779,acc:10,speed:0,t:Date.now()});return Field.state();});
ok('캠퍼스 밖(시청): 남은 거리 안내, 도장 없음',/관악캠퍼스까지 \d+(\.\d)?km/.test(far.status)&&far.n===0,far);
const weak=await feed('lib',{acc:80});ok('신호 약함(±80m): 명소 안이어도 인증하지 않는다',!weak.got&&/신호 약함/.test(weak.status),weak);
const fast=await feed('lib',{acc:8,speed:9});ok('이동 중(시속 32km): 인증하지 않는다',!fast.got&&/이동 중/.test(fast.status),fast);
const hit=await feed('lib',{acc:8,speed:1,dx:20});
ok('현장 도장: 반경 안, 정확도 좋음, 걷는 속도면 저절로 찍힌다, 카드, 칭호, 저장',hit.got&&hit.n>=1&&/중앙도서관|관정관/.test(hit.card||'')&&hit.titles.includes('현장 답사 첫걸음')&&hit.saved&&hit.saved.stamps.lib&&/캠퍼스 안/.test(hit.status),hit);
await p.screenshot({path:OUT+'/field-stamp.png'});
const wild=await p.evaluate(()=>Field.M.spots.find(s=>s.wild).id);
await p.evaluate(()=>{Field._hour=22;});const nt=await feed(wild,{});await p.evaluate(()=>{Field._hour=13;});const dy=await feed(wild,{t:Date.now()+60000});
ok('산자락 명소: 밤(22시)에는 쉬고 낮에는 찍힌다',!nt.got&&dy.got,{nt:nt.got,dy:dy.got});
const c0=(await feed('gate',{})).cells;const c1=(await feed('gate',{dz:400,dx:200})).cells;
ok('발자국: 캠퍼스 안에서 밟은 60m 칸이 늘어난다',c1>c0&&c0>=1,{c0,c1});
const nav=await p.evaluate(()=>{const F=Field;F.pick('b301');const t=document.getElementById('card').textContent;document.querySelector('#card [data-x="go"]').click();return {t,target:F.target,st:F.state()};});
ok('안내: 안 가 본 곳은 이야기를 가리고, 「여기로 안내」로 목적지, 방향, 거리가 뜬다',/도착하면 열립니다/.test(nav.t)&&nav.target==='b301'&&/301동/.test(nav.st.next)&&/안내 중, .+쪽 \d/.test(nav.st.sub),nav);
await p.evaluate(()=>{document.getElementById('grip').click();});await p.waitForTimeout(150);
const rows=await p.evaluate(()=>({got:Field.state().n,n:document.querySelectorAll('#rows .row:not(.got)').length,all:document.querySelectorAll('#rows .row').length,tabs:document.querySelectorAll('.tabs [data-f]').length,first:document.querySelector('#rows .row .ds').textContent,open:document.body.classList.contains('open')}));
ok('목록: 안 가 본 곳이 가까운 순으로, 방향 화살표와 거리',rows.open&&rows.got>=3&&rows.all===41&&rows.tabs===6&&rows.n===41-rows.got&&/[↑↗→↘↓↙←↖] \d/.test(rows.first),rows);
await p.screenshot({path:OUT+'/field-list.png'});await p.evaluate(()=>{document.getElementById('grip').click();});
await p.waitForTimeout(200);await p.screenshot({path:OUT+'/field-map.png'});
// ── 2단계: 거리 재기, 꽃길, 씨앗, 큰 꽃, 돌아보기 ──
const walkTo=(x,z)=>p.evaluate(([x,z])=>{Field.hush();Field.simWalk(x,z);return Field.state();},[x,z]);
const jit=await p.evaluate(()=>{const F=Field,m0=F.S.m,f0=F.S.flowers,s=F.M.spots.find(s=>s.id==='acro');let t=F.me.t+600000;const a=F.toLL(s.c[0],s.c[1]);F.feed({lat:a[0],lon:a[1],acc:10,speed:null,t});
  for(let i=0;i<40;i++){t+=1000;const ll=F.toLL(s.c[0]+(i%5-2)*3,s.c[1]+(i%3-1)*5);F.feed({lat:ll[0],lon:ll[1],acc:10,speed:null,t});}
  const still=F.S.m-m0;t+=1000;const far=F.toLL(s.c[0]+300,s.c[1]);F.feed({lat:far[0],lon:far[1],acc:10,speed:null,t});// 1초에 300m: 튄 값
  return {still,jump:F.S.m-m0,flowers:F.S.flowers-f0};});
ok('거리 재기: 제자리 GPS 흔들림(40번)과 순간 이동은 거리, 꽃에 더하지 않는다',jit.still===0&&jit.jump===0&&jit.flowers===0,jit);
const w0=await p.evaluate(()=>Field.state());const acro=await p.evaluate(()=>Field.M.spots.find(s=>s.id==='acro').c);
await walkTo(acro[0],acro[1]);const wA=await p.evaluate(()=>Field.state());await walkTo(acro[0]+90,acro[1]);await walkTo(acro[0],acro[1]);const w1=await p.evaluate(()=>Field.state());
ok('꽃길: 걷는 속도로 180m 걸으면 거리와 꽃(12m마다)이 늘어난다',Math.abs((w1.m-wA.m)-180)<15&&w1.flowers-wA.flowers>=13&&w1.flowers-wA.flowers<=16,{dm:w1.m-wA.m,df:w1.flowers-wA.flowers});
const seeds=await p.evaluate(()=>{const F=Field,a=F.seedsToday(),b=F.seedsToday();const pip=(x,z,p)=>{let s=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))s=!s;}return s;};
  return {n:a.length,cells:new Set(a.map(q=>q.id)).size,same:JSON.stringify(a)===JSON.stringify(b),inC:a.every(q=>pip(q.x,q.z,F.M.campus)),list:a};});
ok('오늘의 씨앗: 12곳, 칸마다 하나, 캠퍼스 안 길 위, 날짜로 정해져 누구에게나 같다',seeds.n===12&&seeds.cells===12&&seeds.same&&seeds.inC,{n:seeds.n,cells:seeds.cells});
const sd=seeds.list[0];const g1=await walkTo(sd.x,sd.z);const lights0=g1.lights;
ok('씨앗 줍기: 30m 안에 들어가면 저절로 줍고 300m짜리로 자라기 시작한다',g1.grow.length>=1&&g1.grow.length<=3,g1.grow);
await walkTo(sd.x+60,sd.z+160);const g2=await walkTo(sd.x,sd.z);const g3=await walkTo(sd.x+60,sd.z+160);
ok('씨앗 기르기: 300m 넘게 걸으면 현장 빛알로 핀다',g3.lights>lights0,{l0:lights0,l:g3.lights,grow:g3.grow});
const lib=await p.evaluate(()=>Field.M.spots.find(s=>s.id==='lib').c);await walkTo(lib[0],lib[1]);const b0=(await p.evaluate(()=>Field.state())).bloomed;
for(let i=0;i<5;i++){await walkTo(lib[0]+80,lib[1]+20);await walkTo(lib[0]-60,lib[1]-10);}
const b1=await p.evaluate(()=>({n:Field.state().bloomed,lib:!!Field.S.bloomed.lib}));
ok('큰 꽃: 꽃은 가장 가까운 명소 하나를 키우고 30송이가 모이면 핀다(1.4km 걸어 1~6곳)',b1.n>b0&&b1.n<=6,{b0,b1});
await p.screenshot({path:OUT+'/field-flowers.png'});
const lb=await p.evaluate(async()=>{const F=Field;F.lookback();const c=document.getElementById('lbMap'),t=document.getElementById('card').textContent;const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let col=0;for(let i=0;i<px.length;i+=4)if(px[i]>200&&px[i+1]>120)col++;
  const m=document.getElementById('lbMemo');m.value='공대 오르막은 진짜였다';m.dispatchEvent(new Event('input',{bubbles:true}));const size=await F.postcard();const d=Object.keys(F.S.log)[0];return {t,col,size,memo:F.S.log[d].memo,st:F.S.log[d].st.length,p:F.S.log[d].p.length};});
await p.screenshot({path:OUT+'/field-lookback.png'});
ok('하루 돌아보기: 걸은 길 그림, 요약, 한 줄 일기, 엽서 그림이 만들어진다',/오늘 돌아보기/.test(lb.t)&&/걷고, 꽃 \d+송이, 도장 \d/.test(lb.t)&&lb.col>200&&lb.size>20000&&lb.memo==='공대 오르막은 진짜였다'&&lb.st>=3&&lb.p>50,{col:lb.col,size:lb.size,st:lb.st,p:lb.p});
await p.evaluate(()=>{Field.hush();});
// ── 3단계: 수집(숨은 역사, 전설, 동 번호, 쪽지, 업적) ──
const lore=await p.evaluate(()=>{const F=Field,L=F.LORE;return {h:L.hist.length,l:L.leg.length,n:L.notes.length,d:F.DONGS.length,a:F.ACH.length,allLore:L.leg.every(x=>x.lore&&x.c&&x.n),tales:L.leg.filter(x=>x.cat==='지어낸 괴담').length,srcOk:L.leg.filter(x=>x.cat==='실화').every(x=>x.src),risky:L.leg.filter(x=>/벙커|저류조|수영장|지하|맨홀|옥상/.test(x.n+x.teaser+x.lore)).length};});
const campusIds=await p.evaluate(()=>{
  const F=Field;
  const ids=F.DONGS.map(b=>b.d);
  const hall=F.M.spots.find(s=>s.id==="nocheon");
  return {unique:new Set(ids).size,hasBoth:ids.includes("73")&&ids.includes("100"),
    service:ids.filter(d=>["128","127-1","21-1","30-1","85-1","98-2"].includes(d)),
    hall:[hall.n,hall.c,hall.r]};
});
ok("공연장 두 곳의 동 번호와 풍산마당 객석, 관리 시설은 수집 대상에서 제외",
  campusIds.unique===181&&campusIds.hasBoth&&!campusIds.service.length&&
  JSON.stringify(campusIds.hall)===JSON.stringify(["풍산마당 객석",[416,396],50]),campusIds);
ok('수집품 글: 역사 14, 전설 60, 쪽지 61, 동 번호 181, 업적 23, 실화에는 근거, 위험한 장소를 떠올리게 하는 전설은 없음',lore.h===14&&lore.l===60&&lore.n===61&&lore.d===181&&lore.a===23&&lore.allLore&&lore.tales>=10&&lore.srcOk&&lore.risky===0,lore);
const col0=await p.evaluate(()=>Field.counts());
ok('걷는 동안 모인 것: 동 번호와 쪽지(씨앗 개화, 새 발자국)가 이미 늘어 있다',col0.dong>=8&&col0.notes>=1,col0);
const hs=await p.evaluate(()=>{const F=Field,h=F.LORE.hist.find(x=>!F.S.hist[x.id]);Field.hush();const far=F.toLL(h.c[0]+70,h.c[1]);F.feed({lat:far[0],lon:far[1],acc:8,speed:1,t:F.me.t+1e6});const miss=!!F.S.hist[h.id];
  Field.hush();const ll=F.toLL(h.c[0]+20,h.c[1]);F.feed({lat:ll[0],lon:ll[1],acc:8,speed:1,t:F.me.t+1e6});const cards=[];for(let i=0;i<9&&!document.getElementById('veil').hidden;i++){cards.push(document.getElementById('card').textContent);document.querySelector('#card [data-x="close"]').click();}
  return {miss,got:!!F.S.hist[h.id],y:h.y,cards:cards.map(t=>t.slice(0,40)),hit:cards.some(t=>t.includes('시간의 조각')&&t.includes(h.txt.slice(0,12))),closed:document.getElementById('veil').hidden};});
ok('숨은 역사: 70m에서는 못 찾고 45m 안에서 발견, 한꺼번에 찾은 것은 카드가 차례로 뜬다',!hs.miss&&hs.got&&hs.hit&&hs.closed,hs);
const lg=await p.evaluate(()=>{const F=Field,l=F.LORE.leg.find(x=>!F.S.leg[x.id]&&x.cat==='지어낸 괴담')||F.LORE.leg.find(x=>!F.S.leg[x.id]);Field.hush();const ll=F.toLL(l.c[0],l.c[1]+15);F.feed({lat:ll[0],lon:ll[1],acc:8,speed:1,t:F.me.t+1e6});
  const cards=[];for(let i=0;i<9&&!document.getElementById('veil').hidden;i++){cards.push(document.getElementById('card').textContent);document.querySelector('#card [data-x="close"]').click();}
  return {got:!!F.S.leg[l.id],cat:l.cat,hit:cards.some(t=>t.includes(l.n)&&t.includes(l.lore.slice(0,15))&&(l.cat!=='지어낸 괴담'||t.includes('지어낸 괴담')))};});
ok('전설: 이야기의 자리에 가면 열리고, 지어낸 괴담은 그렇게 밝힌다',lg.got&&lg.hit,lg);
const ac=await p.evaluate(()=>{const F=Field;Field.hush();const s=F.M.spots.find(s=>s.id==='b301'),ll=F.toLL(s.c[0],s.c[1]);F.feed({lat:ll[0],lon:ll[1],acc:8,speed:1,t:F.me.t+1e6});Field.hush();return F.counts().ach;});
ok('업적: 같은 날 정문과 301동 도장 → 「공대 오르막 정복」',ac.includes('hill'),ac);
const tb=await p.evaluate(()=>{const F=Field,o={};for(const k of ['hist','leg','dong','note','ach']){F.tab(k);o[k]={rows:document.querySelectorAll('#rows .row').length,txt:document.getElementById('rows').textContent.slice(0,400),chips:document.querySelectorAll('#rows .chips span').length,notes:document.querySelectorAll('#rows .notep').length};}
  o.badge=[...document.querySelectorAll('.tabs [data-f] small')].map(x=>x.textContent);F.tab('hist');return o;});
ok('수집첩 탭: 역사는 ???와 거리만(방향 없음), 전설 60줄, 동 번호 칩, 쪽지, 업적 23줄과 탭마다 개수',tb.hist.rows===14&&/\?\?\?/.test(tb.hist.txt)&&!/[↑↗→↘↓↙←↖]/.test(tb.hist.txt)&&tb.leg.rows===60&&tb.dong.chips>=8&&tb.note.notes>=1&&tb.ach.rows===23&&tb.badge.length===6&&/\/14$/.test(tb.badge[1]),{h:tb.hist.rows,l:tb.leg.rows,c:tb.dong.chips,n:tb.note.notes,a:tb.ach.rows,b:tb.badge});
await p.waitForTimeout(150);await p.screenshot({path:OUT+'/field-book.png'});await p.evaluate(()=>{Field.tab('ach');});await p.waitForTimeout(100);await p.screenshot({path:OUT+'/field-ach.png'});await p.evaluate(()=>{Field.tab('spot');document.getElementById('grip').click();});
// 연습 모드: 기록에 남지 않는다
await p.waitForTimeout(50);const before=await p.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return localStorage.getItem('gwanak-field-v1');});
const sm=await p.evaluate(()=>{Field.startSim();const s=Field.M.spots.find(s=>s.id==='su');const ll=Field.toLL(s.c[0],s.c[1]);Field.feed({lat:ll[0],lon:ll[1],acc:6,speed:1,t:Date.now()+5000});return {sim:Field.sim,n:Field.state().n,card:Field.state().card,st:Field.state().status};});
await p.waitForTimeout(100);const after=await p.evaluate(()=>localStorage.getItem('gwanak-field-v1'));
ok('연습 모드: 도장은 찍히지만 저장은 그대로',sm.sim&&sm.n>=1&&/연습/.test(sm.card||'')&&/연습 모드/.test(sm.st)&&before===after,sm);
// 다시 열면 기록이 이어진다
await p.reload({waitUntil:'commit'});await p.waitForFunction(()=>window.Field&&Field.M);await p.evaluate(()=>Field.ready);
const re=await p.evaluate(()=>Field.state());ok('다시 열기: 현장 도장, 발자국, 꽃, 빛알이 이어진다',re.n>=rows.got&&re.cells>=2&&re.flowers>=40&&re.lights>=1&&re.bloomed>=1,re);
const rc=await p.evaluate(()=>Field.counts());ok('다시 열기: 역사, 전설, 동 번호, 쪽지, 업적도 이어진다',rc.hist>=1&&rc.leg>=1&&rc.dong>=8&&rc.notes>=1&&rc.ach.includes('hill'),rc);
// 본체 연결(field-link.js): 3D를 띄우지 않고 시작 화면 메뉴와 칭호 반영만 확인
const q=await ctx.newPage();await q.goto(BASE+'tests/_f404.js',{waitUntil:'commit'}).catch(()=>{});
await q.setContent('<body><div id="gm-title"><nav><button data-a="new" class="gm-big">새로 시작</button><button data-a="settings" class="gm-big">설정</button></nav></div></body>');
const lk=await q.evaluate(async src=>{const given=[];window.RPGX={_story:{S:{title:'원래 칭호'},giveTitle(t){given.push(t);this.S.title=t;},setTag(){}}};window.__g={toast(){}};
  (0,eval)(src);const a=document.querySelector('#gm-title nav [data-field]');const n1=FieldLink.sync(),n2=FieldLink.sync();
  return {href:a&&a.getAttribute('href'),txt:a&&a.textContent,beforeSettings:a&&a.nextElementSibling&&a.nextElementSibling.dataset.a,given,n1,n2,keep:RPGX._story.S.title};},require('fs').readFileSync(require('path').join(__dirname,'..','field-link.js'),'utf8'));
ok('본체 연결: 시작 화면에 「GPS 모드」(설정 위), 현장 칭호를 한 번만 반영하고 달고 있던 칭호는 그대로',lk.href==='field.html'&&/현장 도장 \d+개/.test(lk.txt)&&lk.beforeSettings==='settings'&&lk.given.includes('현장 답사 첫걸음')&&lk.n1===lk.given.length&&lk.n2===0&&lk.keep==='원래 칭호',lk);
// 3D로 넘어가기와 실제 위치 연동
const u3=await p.evaluate(()=>{const F=Field;F.hush();const s=F.M.spots.find(s=>s.id==='lib'),ll=F.toLL(s.c[0],s.c[1]);F.feed({lat:ll[0],lon:ll[1],acc:8,speed:1,t:Date.now()});F.hush();return {url:F.url3d(),href:document.getElementById('to3d').getAttribute('href'),c:s.c};});
ok('현장 → 3D: 위 「3D」 버튼이 지금 자리(at=x,z)로 이어진다',/^index\.html\?at=-?\d+,-?\d+&gps=1$/.test(u3.url)&&u3.href===u3.url&&Math.abs(+u3.url.match(/at=(-?\d+)/)[1]-u3.c[0])<2,u3);
const gp=await q.evaluate(async src=>{const P={x:0,z:0,yaw:0,inside:{n:1},riding:null};let exited=0,card=null,acts=[];
  window.__g={P,D:{origin:[126.951,37.462],bounds:[-1148,-1105,972,1824]},toast(){},exitBuilding(){exited++;P.inside=null;},buildingAt:(x,z)=>(Math.abs(x-500)<20&&Math.abs(z-500)<20)?{c:[500,500]}:null,freeSpot:(x,z)=>[x+40,z],cardOpen:(t,s,h)=>{card=t+h;acts=[];},act:(l)=>acts.push(l),closeCard(){}};
  const L=FieldLink,G=L.gps,ll=(x,z)=>({lat:37.462-z/110574,lon:126.951+x/(111320*Math.cos(37.462*Math.PI/180))});
  document.body.insertAdjacentHTML('beforeend','<div id="hud"><div class="btns"></div></div>');const hud=L.addHud()&&!!document.getElementById('fieldBtn');L.menu();const menu={card,acts:acts.slice()};
  const started=G.start(true);const weak=G.feed({...ll(-238,-398),acc:90});const p0=[P.x,P.z];
  const good=G.feed({...ll(-238,-398),acc:8});const p1=[Math.round(P.x),Math.round(P.z)];
  G.feed({...ll(-228,-398),acc:8});await new Promise(r=>setTimeout(r,700));const p2=[Math.round(P.x),Math.round(P.z)];
  const out=G.feed({lat:37.5663,lon:126.9779,acc:8});const barOut=G.state().bar;
  G.feed({...ll(500,500),acc:8});await new Promise(r=>setTimeout(r,300));const p3=[Math.round(P.x),Math.round(P.z)];
  const bar=!!document.getElementById('field-gps');G.stop();return {hud,menu,started,weak,p0,good,p1,p2,out,barOut,p3,exited,bar,barAfter:!!document.getElementById('field-gps'),on:G.on};},'');
ok('3D 실제 위치 연동: HUD 「현장」 버튼과 메뉴, 약한 신호는 버림, 첫 값은 바로 이동, 이후엔 따라 걷기, 지도 밖은 무시, 건물 안으로는 안 들어감, 끄면 띠가 사라짐',
  gp.hud&&/실제 위치 연동/.test(gp.menu.card)&&gp.menu.acts.length===2&&gp.started&&!gp.weak&&gp.p0[0]===0&&gp.good&&gp.p1[0]===-238&&gp.p1[1]===-398&&gp.p2[0]===-228&&!gp.out&&/지도 밖/.test(gp.barOut)&&gp.p3[0]===540&&gp.exited===1&&gp.bar&&!gp.barAfter&&!gp.on,gp);
const idx=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
ok('index.html: ?mode=field 넘김 한 줄과 field-link.js가 붙어 있다',/mode=\(\?:field\|gps\)/.test(idx)&&/<script src="field-link\.js">/.test(idx));
ok('오류 없음',errs.length===0,errs);
}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`\n${f}개 실패`:`\n${results.length}개 모두 통과`);process.exit(f?1:0);})();

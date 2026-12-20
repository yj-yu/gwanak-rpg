// 건의함, 유머 손질 스모크 테스트: 건의 창 열기, 종류 고르기, 글자 입력 중 단축키 막기, 보내기(서버 흉내), 서버 없을 때 적어 두기, 채택 목록, 새내기 첫인사, 아재 퀴즈 수
// 사용: NO_ASSETS=1 node tests/run.js tests/suggesttest.js [출력폴더]
const {chromium}=require('playwright');
const BASE=process.argv[2],OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
// 1) 서버가 있는 척: http://fake.local/suggest 를 가로채 받은 본문을 모은다
{const ctx=await b.newContext({viewport:{width:1100,height:700}});const got=[];
 await ctx.route('http://fake.local/**',r=>{if(r.request().method()==='POST'){got.push(JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,seq:got.length,msg:'건의를 접수했어요. 고마워요!'})});}r.fulfill({status:404,body:''});});
 await ctx.route('http://game.local/suggest-hall.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{date:'2026-12-07',nick:'자하연오리',text:'공대생이 관악산보다 자주 오르는 산은? 계산',into:'아재 퀴즈'}])}));
 await ctx.routeWebSocket(/fake\.local/,ws=>{try{ws.close();}catch(_){}});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(BASE+'?rpg=1&jobs=all&server=ws://fake.local/ws',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__g,null,{timeout:300000});await p.evaluate(()=>{if(!window.Memes&&!window.__memesLoading){const s=document.createElement('script');s.src='memes.js';document.head.appendChild(s);}});
 await p.waitForFunction(()=>window.__g&&window.Suggest&&window.Memes&&window.RPGJobs&&document.getElementById('sugBtn'),null,{timeout:300000});await p.waitForTimeout(800);
 await p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{__net.closeLobby();}catch(_){}RPGJobs.begin('student',{quiet:true});__g.closeCard();});
 ok('서버 주소를 http로 바꿔 씀',await p.evaluate(()=>Suggest.base())==='http://fake.local');
 await p.evaluate(()=>document.getElementById('sugBtn').click());
 ok('HUD 버튼으로 건의 창이 열림',await p.evaluate(()=>!document.getElementById('card').hidden&&!!document.getElementById('sg-text')&&document.querySelectorAll('.sg-kinds button').length===5));
 await p.waitForFunction(()=>{const h=document.getElementById('sg-hall');return h&&!h.hidden;},null,{timeout:15000}).catch(()=>{});
 ok('채택된 건의 목록이 보임',await p.evaluate(()=>/자하연오리/.test(document.getElementById('sg-hall').textContent)));
 // 글자를 치는 동안 이동 키, 상호작용 키가 게임으로 새지 않는다
 const pos0=await p.evaluate(()=>[__g.P.x,__g.P.z]);
 await p.click('#sg-text',{timeout:15000});await p.keyboard.type('we are 1 e e w w',{delay:20});
 const typed=await p.evaluate(()=>({v:document.getElementById('sg-text').value,open:!document.getElementById('card').hidden&&!!document.getElementById('sg-text'),keys:Object.keys(__g.keys||{}).filter(k=>__g.keys[k])}));
 ok('입력 중 단축키가 먹지 않고 띄어쓰기도 됨',typed.v==='we are 1 e e w w'&&typed.open,typed);
 await p.evaluate(()=>{document.querySelector('.sg-kinds button[data-k=meme]').click();const t=document.getElementById('sg-text');t.value='요즘 다들 셔틀 놓치면 "산이 나를 부른다"고 해요';t.dispatchEvent(new Event('input'));document.getElementById('sg-nick').value='버들골곰';});
 await p.screenshot({path:`${OUT}/suggest-open.png`,timeout:120000}).catch(()=>{});
 await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>x.textContent==='보내기').click());
 await p.waitForFunction(()=>/접수 완료/.test(document.getElementById('cwho').textContent),null,{timeout:20000}).catch(()=>{});
 ok('보내면 서버가 종류, 글, 닉네임, 신분을 받음',got.length===1&&got[0].kind==='meme'&&/산이 나를 부른다/.test(got[0].text)&&got[0].nick==='버들골곰'&&got[0].role==='student',got);
 ok('접수 화면과 첫 건의 배지',await p.evaluate(()=>/접수 완료/.test(document.getElementById('cwho').textContent)&&__g.P.badges.has('suggest1')&&Suggest.S.sent===1));
 const cool=await p.evaluate(async()=>(await Suggest.send({kind:'joke',text:'바로 또 보내기 시험'})));
 ok('20초 안에 또 보내면 막음',cool.ok===false&&got.length===1,cool);
 // 아재 교수 퀴즈 결과 카드에 건의 버튼이 달리고, 문제 문장이 ref로 넘어간다
 const viaProf=await p.evaluate(()=>{Memes.quiz();const first=document.querySelector('#cacts button');first.click();const btn=[...document.querySelectorAll('#cacts button')].find(x=>/건의/.test(x.textContent));if(!btn)return {btn:false};btn.click();const r=document.querySelector('.sg-ref');return {btn:true,ref:r&&r.textContent,kind:document.querySelector('.sg-kinds button[aria-pressed=true]').dataset.k};});
 ok('아재 퀴즈 카드 → 건의 창(문제 문장 첨부)',viaProf.btn&&/→/.test(viaProf.ref||'')&&viaProf.kind==='joke',viaProf);
 // 게임 메뉴 캐릭터 쪽 버튼
 const viaMenu=await p.evaluate(()=>{__g.closeCard();GameMenu.open('char');const b=document.getElementById('gm-suggest');if(!b)return false;b.click();return !!document.getElementById('sg-text')&&!GameMenu.isOpen;});
 ok('게임 메뉴(Tab) 캐릭터 쪽 건의함 버튼',viaMenu);
 // 유머 손질: 새내기 첫인사 여러 벌, 아재 퀴즈 수, 로딩 문구
 const hum=await p.evaluate(()=>{__g.closeCard();const seen=new Set();for(let i=0;i<40;i++){RPGX._ids.issue('student');const q=document.querySelector('#cbody .jq');if(q)seen.add(q.textContent);}__g.closeCard();
   return {greets:seen.size,old:[...seen].some(s=>/웃을 걸세/.test(s)),jokes:Memes.JOKES.length,shape:Memes.JOKES.every(j=>j.length===4&&j.every(x=>typeof x==='string'&&x)),uniq:new Set(Memes.JOKES.map(j=>j[0])).size===Memes.JOKES.length,
     gags:LoadingLines.GAGS.length,extras:Memes.GAGS.length,added:Memes.GAGS.every(g=>LoadingLines.GAGS.includes(g)),gagUniq:new Set(LoadingLines.GAGS).size===LoadingLines.GAGS.length,tipSug:LoadingLines.TIPS.some(t=>/건의함/.test(t))};});
 ok('새내기 첫인사가 여러 벌이고 옛 문장은 없음',hum.greets>=3&&!hum.old,hum);
 ok('아재 퀴즈 70개 이상(겹치는 문제 없음), 로딩 문구 겹침 없음, 건의함 꿀팁',hum.jokes>=70&&hum.shape&&hum.uniq&&hum.gags>=70&&hum.extras===4&&hum.added&&hum.gagUniq&&hum.tipSug,hum);
 ok('페이지 오류 없음',errs.length===0,errs.slice(0,3));
 await ctx.close();}
// 2) 혼자 하기(?server=off): 보내지 않고 적어 둔다
{const p=await b.newPage({viewport:{width:390,height:780}});const errs=[];p.on('pageerror',e=>errs.push(e.message));let hit=0;p.on('request',r=>{if(/\/suggest$/.test(r.url()))hit++;});
 await p.goto(BASE+'?rpg=1&jobs=all&server=off',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__g&&window.Suggest&&window.RPGJobs,null,{timeout:300000});await p.waitForTimeout(600);
 const off=await p.evaluate(async()=>{try{GameMenu.hideTitle();}catch(_){}RPGJobs.begin('student',{quiet:true});__g.closeCard();const r=await Suggest.send({kind:'joke',text:'서버 없이 보내는 건의'});return {r,box:Suggest.S.outbox.length,base:Suggest.base(),saved:JSON.parse(localStorage.getItem('gwanak-suggest-v1')).outbox.length};});
 ok('[휴대폰, 혼자 하기] 서버 없이는 적어만 둠',off.r.ok&&off.r.kept&&off.box===1&&off.saved===1&&off.base===''&&hit===0,off);
 await p.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:120000}).catch(()=>{});await p.evaluate(()=>Suggest.open('place'));await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/suggest-mobile.png`,timeout:120000}).catch(()=>{});
 ok('[휴대폰] 창이 화면 안에 들어옴',await p.evaluate(()=>{const r=document.getElementById('card').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height<=innerHeight;}));
 ok('[휴대폰] 페이지 오류 없음',errs.length===0,errs.slice(0,3));}
}catch(e){ok('실행',false,String(e&&e.stack||e).slice(0,400));}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();

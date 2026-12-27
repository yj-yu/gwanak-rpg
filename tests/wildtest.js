// 관악 몬스터(wild.js) 스모크 테스트: 2D 대결 화면 없음, ?wild=on 강제 스폰(월드 3D), 그 자리 3D 턴제 겨루기 한 판, 도감 등록, 요정 수수께끼, 고양이, 도망, 저장, 스크린샷 2장
// 실행: NO_ASSETS=1 node tests/run.js tests/wildtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student&wild=on',OUT=process.argv[3]||'.';
const BOOT=+process.env.BOOT_TIMEOUT||300000;
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(/\[wild\]/.test(m.text()))errs.push('console: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-wild-v1');}catch(_){}});
p.setDefaultTimeout(120000);await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__wild&&window.__rpg&&__rpg.started,null,{timeout:BOOT});
await p.waitForFunction(()=>{const l=document.getElementById('loading');return !l||l.hidden||getComputedStyle(l).display==='none';},null,{timeout:BOOT}).catch(()=>{});await p.waitForTimeout(800);
const quiet=()=>p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;RPG._.R.nextEvt=1e12;if(__g.P.inside)__g.exitBuilding();if(__g.speed===0)__g.setSpeed(1);});
await quiet();await p.waitForTimeout(300);
const def=await p.evaluate(()=>{const W=__wild.WILD;return {n:W.length,models:W.filter(w=>!__wild.MODEL[w.id]).map(w=>w.id),noDog:!W.some(w=>/들개/.test(w.n)),box:!!document.getElementById('wild')};});
ok('명단 87종 이상, 모두 3D 모양, 2D 대결 화면 없음',def.n>=87&&!def.models.length&&def.noDog&&!def.box,def);

const rl=await p.evaluate(()=>{const g=__g;g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;void __wild.why;__wild.cooldown=0;const x0=g.P.x;const R0=Math.random;Math.random=()=>0.01;__wild.walk=0;__wild.frame(0.016);for(let i=0;i<30&&!__wild.mons.length;i++){g.P.x+=5;__wild.frame(0.016);}Math.random=R0;
  const n=__wild.mons.length,inScene=__wild.mons.every(m=>m.g.parent===g.scene),sp=g.speed;g.P.x=x0;__wild.clear();return {n,inScene,sp,why:__wild.why};});
ok('걷다가 3D 몬스터가 월드에 나타남(시간 안 멈춤)',rl.n>=1&&rl.inScene&&rl.sp>0,rl);

// 턴제(2026-11-30 "포켓몬식 전투를 유지해"): 다가가면 그 자리 3D에서 차례대로 겨룬다
const fight=await p.evaluate(async()=>{const g=__g,P=g.P,c=g.camera;g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;void __wild.why;let fx=P.x-c.position.x,fz=P.z-c.position.z;const L=Math.hypot(fx,fz)||1;fx/=L;fz/=L;
  const m=__wild.spawn('kick',{shiny:false,lv:5,at:[P.x+fx*6,P.z+fz*6]});const cx=c.position.x;
  // 첫 겨루기는 강한 상대 경고와 조작 안내가 끝나야 메뉴가 생긴다.
  const deadline=performance.now()+60000;
  while(!__wild.menu.length&&performance.now()<deadline)await new Promise(r=>setTimeout(r,200));
  let calls=0;m.g.traverse(o=>{if(o.isMesh||o.isSprite)calls++;});
  const el=document.getElementById('wl-turn');const hid=id=>{const e=document.getElementById(id);return !e||getComputedStyle(e).visibility==='hidden'||!e.getClientRects().length;};const clean=['hud','qn-tracker','toasts','hx-bar','hx-now'].every(hid)&&document.body.classList.contains('wl-fight');return {clean,st:m.st,tgt:__wild.target===m,B:!!__wild.B,ui:!!el&&!el.hidden,menu:__wild.menu,calls,camMoved:Math.abs(c.position.x-cx)>0.01,flat:!document.getElementById('wild'),why:__wild.why};});
ok('다가가면 턴제 겨루기 시작, 3D 무대 위 메뉴(기술, 가방, 📸, 살펴보기, 도망), 다른 패널 숨김, 그리기 호출 적음',fight.clean&&fight.st==='fight'&&fight.tgt&&fight.B&&fight.ui&&fight.menu.length===5&&/기술/.test(fight.menu[0])&&/가방/.test(fight.menu[1])&&/도망/.test(fight.menu[4])&&fight.calls<=16&&fight.flat,fight);
await p.screenshot({path:OUT+'/wild-fight.png'});
await p.setViewportSize({width:390,height:844});await p.evaluate(()=>document.getElementById('wl-turn').classList.add('ph'));await p.waitForTimeout(700);await p.screenshot({path:OUT+'/wild-fight-phone.png'});
await p.evaluate(()=>document.getElementById('wl-turn').classList.remove('ph'));await p.setViewportSize({width:1100,height:760});await p.waitForTimeout(300);
const win=await p.evaluate(async()=>{const W=__wild,m=W.target;W.fast=true;const idle=async()=>{await new Promise(r=>setTimeout(r,20));for(let i=0;i<3000&&W.B&&W.B.busy;i++)await new Promise(r=>setTimeout(r,10));};
  W.act(0);await idle();const moves=W.menu.slice();const h0=m.hp,my0=W.me.php;W.act(0);await idle();const d1=h0-m.hp,turn=m.turn,hurt=my0-W.me.php;
  let n=0,down=null;while(m.st==='fight'&&n<40){W.me.php=W.me.pmax;try{Vitals.heal(999);}catch(_){}if(/기술/.test(W.menu[0]))W.act(0);await idle();if(m.st!=='fight')break;W.act(0);await idle();n++;}down=m.st;const last=W.menu.slice();
  m.forceReg=true;W.act(0);await idle();const res=m.result,done=W.B&&W.B.done,end=W.menu.slice();W.close();W.fast=false;
  const saved=JSON.parse(localStorage.getItem('gwanak-wild-v1')||'{}');return {moves,d1,turn,hurt,n,down,last,res,done,end,reg:!!W.S.reg.kick,win:W.S.win,saved:!!(saved.reg&&saved.reg.kick),cls:document.body.classList.contains('wl-turn')||document.body.classList.contains('wl-fight')||getComputedStyle(document.getElementById('hud')).visibility==='hidden',why:W.why};});
ok('기술 4개와 뒤로, 내 기술 뒤 상대 차례(턴 증가)',win.moves.length>=5&&/뒤로/.test(win.moves[win.moves.length-1])&&win.d1>0&&win.turn===1,win);
ok('기세 꺾임(down, 드랍 고리) → 마지막 한 장 → 도감 등록, 저장, 끝내면 원래 화면',win.down==='down'&&/마지막/.test(win.last[0])&&win.res==='reg'&&win.done==='reg'&&win.reg&&win.win>=1&&win.saved&&!win.cls,win);
await p.waitForTimeout(1500);await quiet();await p.waitForTimeout(300);
const fy=await p.evaluate(async()=>{const W=__wild,P=__g.P;W.fast=true;const idle=async()=>{await new Promise(r=>setTimeout(r,20));for(let i=0;i<3000&&W.B&&W.B.busy;i++)await new Promise(r=>setTimeout(r,10));};
  const m=W.spawn('f_sha',{shiny:false,at:[P.x+5,P.z]});W.battle(m);await idle();const h0=m.hp;const qi=W.menu.findIndex(t=>t.includes('수수께끼'));W.act(qi);await idle();
  const q=m.w.quiz,labels=W.menu.slice();const right=labels.findIndex(t=>t.includes(q[1][q[2]]));W.act(right);await idle();const r={qi,h0,h1:m.hp,labels};W.finish(m,'flee');W.close();W.fast=false;return r;});
ok('요정 수수께끼 맞히면 기세가 크게 꺾임',fy.qi>=0&&fy.h1<fy.h0*0.7,fy);
await p.waitForTimeout(1500);
const cat=await p.evaluate(async()=>{const W=__wild;W.fast=true;const idle=async()=>{await new Promise(r=>setTimeout(r,20));for(let i=0;i<3000&&W.B&&W.B.busy;i++)await new Promise(r=>setTimeout(r,10));};for(let i=0;i<40;i++)W.frame(0.05);const P=__g.P;const m=W.spawn('cat',{shiny:false,at:[P.x+4,P.z]});W.battle(m);await idle();
  const labels=W.menu.slice();const my0=W.me.php;W.act(0);await idle();const hurt=my0-W.me.php;const f0=W.S.flee;W.act(3);await idle();const r={labels,hurt,fl:W.S.flee-f0,res:m.result,done:W.B?W.B.done:'closed'};W.close();W.fast=false;for(let i=0;i<40;i++)W.frame(0.05);return r;});
ok('고양이: 겨루기 기술 없음, 공격 안 함, 물러나기',!cat.labels.some(t=>/기술|반박|질문|밥약|휴강|벼락/.test(t))&&cat.hurt===0&&cat.fl===1&&cat.res==='flee'&&/flee|closed/.test(cat.done),cat);
await quiet();const keyb=await p.evaluate(()=>{const P=__g.P,W=__wild;W.fast=true;const q=W.force('m_fan',{shiny:false});const qok=!!q&&!!W.S.seen.m_fan&&W.battle(q)&&W.B.m===q;W.close();W.clear();const m=W.spawn('team',{shiny:false,at:[P.x+9,P.z]});return qok&&!!m;});
await p.keyboard.press('e');await p.waitForFunction(()=>__wild.B&&!__wild.B.busy,null,{timeout:60000}).catch(()=>{});await p.keyboard.press('Escape');await p.waitForFunction(()=>!__wild.B||__wild.B.done,null,{timeout:30000}).catch(()=>{});
const kb=await p.evaluate(()=>({done:__wild.B&&__wild.B.done}));await p.keyboard.press('Space');await p.waitForFunction(()=>!__wild.B,null,{timeout:30000}).catch(()=>{});
const kb2=await p.evaluate(()=>{const r={B:!!__wild.B};__wild.fast=false;return r;});
ok('퀘스트 몬스터(m_fan) 불러내기와 만남 기록, E로 겨루기, Esc로 도망, Space로 원래 화면',keyb&&kb.done==='flee'&&!kb2.B,{kb,kb2});
await p.evaluate(()=>__wild.openDex());await p.waitForTimeout(500);await p.screenshot({path:OUT+'/wild-dex.png'});
const dx=await p.evaluate(()=>document.getElementById('wl-dex').innerText);ok('도감에 등록 표시',/방치된 킥보드/.test(dx)&&/등록 완료/.test(dx),dx.slice(0,200));
// 도감 분류, 괴물 12종, 오늘의 몬스터, 크기 기록
const catz=await p.evaluate(()=>{const W=__wild,o={};o.n=W.WILD.length;o.cats=W.CATS.map(c=>W.WILD.filter(w=>W.catOf(w)===c[0]).length);o.mon=W.WILD.filter(w=>w.mon).every(w=>W.MODEL[w.id]&&W.QUIP[w.id]&&w.mv.length>=3&&w.sp);
  const f=W.featured();o.ft=!!f&&f.tier!==3&&!f.peace;const or=Math.random;let hit=0;try{const P=__g.P,x0=P.x,z0=P.z;for(let i=0;i<400;i++)if(W.pickWild().id===f.id)hit++;}finally{Math.random=or;}o.hit=hit;
  W.clear&&W.clear();const m=W.spawn('m_dust',{shiny:false,size:1.27,near:true});o.size=!!m&&Math.abs(m.g.scale.x-1.27)<1e-6;if(m){m.hp=0;m.st='down';m.downAt=performance.now();m.forceReg=true;W.target&&(W.target.m=m);}
  return o;});
ok('명단 87종, 분류 다섯(일상, 동물, 괴물 14, 요정 21, 전설), 괴물마다 모양과 혼잣말',catz.n>=87&&catz.cats.length===5&&catz.cats.every(n=>n>0)&&catz.cats[2]===14&&catz.cats[3]===21&&catz.mon,catz);
ok('크기가 개체마다 다르게 적용된다',catz.size,catz);
await p.evaluate(()=>{__wild.closeDex&&__wild.closeDex();__wild.openDex();});
const dx2=await p.evaluate(()=>({tabs:document.querySelectorAll('#wl-dex .wl-tabs button').length,cats:document.querySelectorAll('#wl-dex .wl-cat').length,today:/오늘의 몬스터/.test(document.getElementById('wl-dex').innerText)}));
await p.screenshot({path:OUT+'/wild-dex-cats.png'});
await p.evaluate(()=>{document.querySelector('#wl-dex .wl-tabs button[data-c="mon"]').click();});
const dx3=await p.evaluate(()=>({cats:document.querySelectorAll('#wl-dex .wl-cat').length,ents:document.querySelectorAll('#wl-dex .wl-ent').length}));
ok('도감: 분류 탭 여섯, 구역 다섯, 오늘의 몬스터, 괴물 탭을 누르면 14칸',dx2.tabs===6&&dx2.cats===5&&dx2.today&&dx3.cats===1&&dx3.ents===14,{dx2,dx3});
// 서식지: 모든 상대가 캠퍼스 어딘가, 어느 때인가에는 나올 수 있어야 한다. 소문, 기척, 등록 난이도
const hab=await p.evaluate(()=>{const W=__wild,P=__g.P,x0=P.x,z0=P.z,o={};const D=__g.D;const pts=[];for(const b of D.b)if(b.c)pts.push([b.c[0]+18,b.c[1]+18]);for(const q of D.poi)if(q.c)pts.push(q.c);for(const a of D.a)if(a.p&&a.p[0])pts.push(a.p[0]);
  for(const k of ['자운암','자하연','버들골','정문'])try{}catch(e){}
  const left=new Set(W.WILD.filter(w=>!w.quest).map(w=>w.id));const cs=[];for(const h of [2,5.5,7,8.8,12,14,17.5,19,21,23.5])for(const mo of [1,4,5,6,7,10,11,12])for(const rain of [false,true])cs.push({h,wd:h===2?0:2,mo,rain,role:'student'});cs.push({h:6,wd:0,mo:7,rain:false,role:'hiker'});
  const cnt=[];for(let i=0;i<pts.length&&left.size;i+=1){P.x=pts[i][0];P.z=pts[i][1];for(const w of W.WILD){if(!left.has(w.id))continue;for(const c of cs){let ok=false;try{ok=!!w.when(c);}catch(e){}if(ok){left.delete(w.id);break;}}}}
  // 자운암처럼 건물 자료 밖에 있는 곳
  for(const xy of [[278,1452]]){P.x=xy[0];P.z=xy[1];for(const w of W.WILD){if(!left.has(w.id))continue;for(const c of cs){let ok=false;try{ok=!!w.when(c);}catch(e){}if(ok){left.delete(w.id);break;}}}}
  o.left=[...left];
  // 한낮 평범한 자리에서 나올 수 있는 종류는 전체의 일부뿐이어야 한다(돌아다녀야 모인다)
  let mx=0,sum=0,n=0;const c0={h:14,wd:2,mo:4,rain:false,role:'student'};for(let i=0;i<pts.length;i+=7){P.x=pts[i][0];P.z=pts[i][1];let k=0;for(const w of W.WILD){try{if(w.when(c0))k++;}catch(e){}}mx=Math.max(mx,k);sum+=k;n++;}o.mx=mx;o.avg=+(sum/n).toFixed(1);
  P.x=x0;P.z=z0;o.clue=W.WILD.every(w=>W.CLUE[w.id]&&!W.CLUE[w.id].includes(w.n));
  const mk=id=>{W.clear();const m=W.spawn(id,{shiny:false,near:true});m.hp=0;m.st='down';return W.chance(m);};const sv=JSON.stringify(W.S.seen),rg=JSON.stringify(W.S.reg);
  o.c1=mk('m_dust');o.c3=mk('aplus');delete W.S.reg.m_dust;W.S.seen.m_dust=1;const a=mk('m_dust');W.S.seen.m_dust=1;W.clear();const m2=W.spawn('m_dust',{shiny:false,near:true});m2.hp=0;m2.st='down';W.S.seen.m_dust=6;o.fam=W.chance(m2)>W.chance(Object.assign(m2,{}))-1e-9;W.clear();
  const t=W.trace(true);o.trace=!!t;o.here=W.here().length;return o;});
ok('87종 모두 캠퍼스 어딘가에서 나올 수 있다',hab.left.length===0,hab.left);
ok('한자리에서 나오는 종류는 일부뿐(돌아다녀야 모인다)',hab.mx<=30&&hab.avg<=16,{mx:hab.mx,avg:hab.avg});
ok('소문이 87종 모두 있고 이름을 직접 말하지 않는다',hab.clue,hab);
ok('전설은 쓰러뜨려도 사진이 잘 흔들린다',hab.c3<0.6&&hab.c3<hab.c1,{c1:hab.c1,c3:hab.c3});
ok('기척: 지금 나올 수 있는 미등록 상대를 귀띔',hab.trace&&hab.here>=1,hab);
await p.evaluate(()=>{__wild.closeDex&&__wild.closeDex();__wild.openDex();});
const dx4=await p.evaluate(()=>{const t=document.getElementById('wl-dex').innerText;return {clue:/소문: /.test(t),here:/지금 이 자리/.test(t),hab:/서식지: /.test(t)};});
ok('도감: 못 만난 상대는 소문만, 지금 이 자리 안내',dx4.clue&&dx4.here&&!dx4.hab,dx4);
// 8차 새 얼굴 12종: 모델이 만들어지고 키가 알맞다
const nw=await p.evaluate(()=>{const W=__wild,T=THREE,ids=['dpark','rimball','m_metro','atm','tomato','iced','seatbag','ribbon','lastbus','wetpaint','m_gains','traytower'],o={};for(const id of ids){try{const w=W.BY[id];const g=W.buildFoe(w,false);g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g.userData.inner);const k=g.userData.inner.scale.y||1;o[id]=+((b.max.y-b.min.y)/k).toFixed(2);}catch(e){o[id]='ERR '+e.message;}}return o;});
ok('새 얼굴 12종 모델 생성, 키 0.7~2.4',Object.values(nw).every(v=>typeof v==='number'&&v>=.7&&v<=2.4),nw);
ok('오류 없음',!errs.length,errs);
}catch(e){console.log('FAIL exception',e.message);results.push(false);}finally{await b.close();}
const pass=results.filter(Boolean).length;console.log(`${pass}/${results.length} passed`);process.exit(pass===results.length?0:1);})();

// 표시, 편의 옵션과 🏆 행동 줄 버튼 점검(데스크톱, 휴대폰). 실행: flock /tmp/pw.lock node tests/run.js tests/uiopttest.js <출력폴더>
// 행동 줄에 🏆 랭킹이 보이고 누르면 랭킹 카드, 설정 창에 표시/편의 칸, 건물 이름표 끄기가 레이어로 숨기는지, 스크린샷 2장씩
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let fail=0;const res={};
for(const [name,vp,mob] of [['desk',{width:1280,height:780},false],['phone',{width:390,height:780},true]]){
  const ctx=await b.newContext({viewport:vp,isMobile:mob,hasTouch:mob});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'?server=off&gfx=low',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g&&__g.P&&document.getElementById('hx-rank'),null,{timeout:900000});
  await p.waitForTimeout(4000);
  const d=await p.evaluate(()=>{const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'&&r.right<=innerWidth+1;};
    const bar=[...document.querySelectorAll('#hx-bar>button')].filter(vis).map(e=>e.innerText.replace(/\s+/g,' ').trim());
    const rank=vis(document.getElementById('hx-rank'));
    document.getElementById('hx-rank').click();const card=!document.getElementById('card').hidden&&!!document.getElementById('sc-root');try{__g.closeCard();}catch(_){}
    __ui.openSettings();const disp=!!document.getElementById('uo-disp'),conv=!!document.getElementById('uo-conv'),nav=document.querySelectorAll('#ui-set .uo-nav button').length;
    UIOpt.set('lbBuilding','off');const s=__g.NAMED.find(b=>b.labelS).labelS;const hid=!__g.camera.layers.test(s.layers);UIOpt.set('lbBuilding','on');const back=__g.camera.layers.test(s.layers);
    return {bar,rank,card,disp,conv,nav,hid,back,labels:Object.fromEntries(Labels.KINDS.map(k=>[k,Labels.count(k)]))};});
  await p.screenshot({path:`${OUT}/uiopt_${name}_bar.png`}).catch(e=>console.log('shot skip',e.message.split('\n')[0]));
  await p.locator('#ui-set .uo-nav [data-tab=display]').click({timeout:120000});d.shown=await p.isVisible('#uo-disp');
  await p.screenshot({path:`${OUT}/uiopt_${name}_settings.png`}).catch(e=>console.log('shot skip',e.message.split('\n')[0]));
  d.errs=errs;res[name]=d;console.log(name,JSON.stringify(d));
  const pass=d.rank&&d.card&&d.disp&&d.conv&&d.nav>=5&&d.shown&&d.hid&&d.back;console.log(name,pass?'PASS':'FAIL');if(!pass)fail++;await ctx.close();}
fs.writeFileSync(OUT+'/uiopt.json',JSON.stringify(res,null,1));await b.close();process.exit(fail?1:0);})().catch(e=>{console.error(e);process.exit(2);});

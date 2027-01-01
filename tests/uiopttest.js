// 표시, 편의 옵션과 🏆 행동 줄 버튼 점검(데스크톱, 휴대폰). 실행: flock /tmp/pw.lock node tests/run.js tests/uiopttest.js <출력폴더>
// 행동 줄에 🏆 랭킹이 보이고 누르면 랭킹 카드, 설정 창에 표시/편의 칸, 건물 이름표 끄기가 레이어로 숨기는지, 스크린샷 2장씩
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let fail=0;const res={};
for(const [name,vp,mob] of [['desk',{width:1280,height:780},false],['phone',{width:390,height:780},true]]){
  const ctx=await b.newContext({viewport:vp,isMobile:mob,hasTouch:mob});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.setDefaultTimeout(+process.env.TAP_TIMEOUT||120000);
  const go=sel=>p.locator(sel).first()[mob?'tap':'click']();
  await p.goto(URL+'?server=off&role=student&tut=0&gfx=low',{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__rpg?.started&&document.getElementById('loading')?.hidden&&
    document.getElementById('hx-rank')&&window.__g?.NAMED?.some(b=>b.labelS),null,{timeout:900000});
  for(let n=0;n<4&&await p.locator('#card').isVisible();n++)await go('#cacts button.pri');
  await p.locator('#hx-rank').waitFor({state:'visible'});
  const d=await p.evaluate(()=>{
    const vis=el=>{
      const r=el.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el;
    };
    const bar=[...document.querySelectorAll('#hx-bar>button')].filter(vis).map(e=>e.innerText.replace(/\s+/g,' ').trim());
    return {bar,rank:vis(document.getElementById('hx-rank'))};
  });
  await p.screenshot({path:`${OUT}/uiopt_${name}_bar.png`});
  await go('#hx-rank');
  await p.locator('#card #sc-root').waitFor({state:'visible'});
  d.card=await p.isVisible('#card #sc-root');
  await go('#cacts button.pri');
  await go('#hx-more-btn');
  await go('#hx-more [data-cat=settings]');
  await go('#hx-more [data-id=ui-setBtn]');
  await go('#ui-set .uo-nav [data-tab=display]');
  d.shown=await p.isVisible('#uo-disp');
  d.disp=await p.locator('#uo-disp').count()===1;
  d.conv=await p.locator('#uo-conv').count()===1;
  d.nav=await p.locator('#ui-set .uo-nav button').count();
  const sprite=await p.evaluateHandle(()=>__g.NAMED.find(b=>b.labelS&&__g.camera.layers.test(b.labelS.layers))?.labelS);
  const visible=()=>sprite.evaluate(s=>__g.camera.layers.test(s.layers));
  await go('#uo-disp [data-uos=lbBuilding] [data-v=off]');
  d.hid=!await visible();
  await go('#uo-disp [data-uos=lbBuilding] [data-v=on]');
  d.back=await visible();
  await sprite.dispose();
  d.labels=await p.evaluate(()=>Object.fromEntries(Labels.KINDS.map(k=>[k,Labels.count(k)])));
  await p.screenshot({path:`${OUT}/uiopt_${name}_settings.png`});
  await go('#ui-setX');
  d.closed=!(await p.isVisible('#ui-set'));
  d.errs=errs;res[name]=d;console.log(name,JSON.stringify(d));
  const pass=d.rank&&d.card&&d.disp&&d.conv&&d.nav>=5&&d.shown&&d.hid&&d.back&&d.closed&&!errs.length;console.log(name,pass?'PASS':'FAIL');if(!pass)fail++;await ctx.close();}
fs.writeFileSync(OUT+'/uiopt.json',JSON.stringify(res,null,1));await b.close();process.exit(fail?1:0);})().catch(e=>{console.error(e);process.exit(2);});

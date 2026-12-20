// Local profile. Use the in-game meal, sleep and Continue buttons with a controlled day and door position.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const url=process.argv[2]+'?server=off', out=process.argv[3]||'.';
function check(){
  const g=__g,d=g.wday(),p=g.P;
  const ok=n=>!n.fixed&&/^(fresh|senior|grad|club)$/.test(n.arch);
  const slots=n=>(n.tt||[]).flatMap(c=>c.slots.filter(x=>x.d===d));
  let count=0,missing=0;
  for(const n of g.npcs.filter(ok))for(const s of slots(n)){
    count++;
    if(!n.sched.some(e=>e.b===s.b&&e.h1===s.e/60))missing++;
  }
  const want=p.tt.flatMap(c=>c.slots.filter(x=>x.d===d).map(x=>c.code+'@'+x.s)).sort();
  const got=p.classes.map(x=>x.code+'@'+Math.round(x.h*60)).sort();
  return {day:g.dayIdx(),count,missing,want,got,ate:!!p.ateMeal['점심'],speed:g.speed,pay:p.pay,x:p.x,z:p.z,role:__rpg.role};
}
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1100,height:760}}),errors=[];
    p.setDefaultTimeout(195000);
    p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,180));});
    const enter=async s=>{
      await p.goto(url+s,{waitUntil:'commit',timeout:200000});
      await p.waitForFunction(()=>window.__g&&window.RPGSave&&document.getElementById('loading').hidden,null,{timeout:360000});
    };
    await enter('');
    await p.locator('#roleGrid button[data-role=student]').click();
    await p.waitForFunction(()=>window.__rpg?.started&&__rpg.role==='student');
    await p.waitForFunction(()=>window.Balance?.ready&&Balance.state().day===0);
    const first=await p.evaluate(check);console.log('first',JSON.stringify(first));
    await p.evaluate(()=>{const g=__g;g.t=725;g.closeCard();g.enterBuilding(g.FOODS.find(b=>b.k==='food'));});
    const meal=p.locator('#cacts button').filter({hasText:/점심 먹기/}).first();
    await meal.click();
    assert((await p.evaluate(check)).ate);
    await p.evaluate(()=>{const g=__g;if(g.P.inside)g.exitBuilding();g.closeCard();g.t=22*60;g.enterBuilding(g.DORMS[0]);});
    await p.screenshot({path:path.join(out,'dorm.png')});
    await p.locator('#cacts button').filter({hasText:/^자기$/}).click();
    // Day-end living costs settle in a separate timer. Capture a consistent balance before saving.
    await p.waitForFunction(()=>Balance.state().living===1);
    const slept=await p.evaluate(check);console.log('slept',JSON.stringify(slept));assert.equal(slept.day,1);
    assert(await p.evaluate(()=>RPGSave.save('auto',true)));
    await enter('&title=1');
    const resume=p.locator('#gm-title [data-a=continue]');await resume.waitFor();
    await p.screenshot({path:path.join(out,'return.png')});
    await resume.click();
    await p.waitForFunction(()=>window.__rpg?.started&&!document.querySelector('#gm-title'));
    await p.waitForFunction(()=>window.Balance?.ready&&Balance.state().day===1);
    const again=await p.evaluate(check);console.log('continued',JSON.stringify(again));
    await p.screenshot({path:path.join(out,'after.png')});
    assert.deepEqual(errors,[]);assert.equal(first.day,0);
    for(const a of [slept,again]){
      assert.equal(a.day,1);assert.equal(a.role,'student');assert(a.count>0);
      assert.equal(a.missing,0);assert.deepEqual(a.got,a.want);assert.equal(a.ate,false);assert.equal(a.speed,1);
    }
    assert.equal(again.pay,slept.pay);
    // rpg-deep persists the position in metres to one decimal place.
    for(const coord of ['x','z'])assert.equal(again[coord],Number(slept[coord].toFixed(1)));
    assert.deepEqual(again.want,slept.want);
    assert.equal(again.count,slept.count);
    console.log('PASS new student, lunch, dorm sleep, autosave, Continue, NPC and class day');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

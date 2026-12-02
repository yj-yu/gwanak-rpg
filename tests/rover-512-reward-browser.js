// node tests/run.js tests/rover-512-reward-browser.js
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const context=await browser.newContext({viewport:{width:960,height:720}});
  const url=process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0";
  const open=async()=>{const p=await context.newPage();await p.goto(url,{waitUntil:"commit",timeout:120000});await p.waitForFunction(()=>window.__5f&&window.Vehicles?.claimRoverReward&&window.RPGSave?.ext?.vehicles&&window.Roads?.ready&&document.getElementById("loading").hidden,null,{timeout:300000});return p;};
  let page=await open();
  await page.evaluate(()=>{
    if(!RPG._.R.started)RPG._.startRole("grad");
    window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
    const slot=RPGSave.collect();slot.ext.vehicles={v:1,sel:"kei",own:{kei:{at:1,km:23,paid:470000}}};
    localStorage.setItem("gwanak.rpg.v2.1",JSON.stringify(slot));
  });
  assert.equal(await page.evaluate(()=>RPGSave.load("1")),true);
  const result=await page.evaluate(()=>{
    const btn=pattern=>Array.from(document.querySelectorAll("#cacts button")).find(x=>pattern.test(x.textContent));
    localStorage.setItem("gwanak-snupi-v1",JSON.stringify({v:1,n:{demo:5},day:{},found:{}}));
    if(Vehicles.roverRewardStatus()!=="ready")throw Error("same-tab restored demos not recognized");
    localStorage.removeItem("gwanak-snupi-v1");
    if(Vehicles.roverRewardStatus()!=="locked")throw Error("removed character demos still active");
    __5f.S.n.demo=4;__5f.lab(__5f.B);btn(/R-01/).click();
    const locked=Vehicles.roverRewardStatus()==="locked"&&!btn(/차고에 등록하기/);
    __5f.S.n.demo=5;__5f.lab(__5f.B);btn(/R-01/).click();
    const before=__g.P.pay;btn(/차고에 등록하기/).click();
    const s=RPGSave.collect().ext.vehicles;
    return {locked,claimed:Vehicles.roverRewardStatus(),unchanged:before===__g.P.pay,km:s.own.ray.km,paid:s.own.rover.paid,selected:s.sel,resale:Vehicles.resale("rover"),duplicate:Vehicles.claimRoverReward()};
  });
  assert.deepEqual(result,{locked:true,claimed:"claimed",unchanged:true,km:23,paid:0,selected:"rover",resale:0,duplicate:false});
  await page.evaluate(()=>{__g.closeCard();__g.P.inside=null;__g.P.x=__g.GATE[0]+10;__g.P.z=__g.GATE[1]+15;});
  await page.keyboard.press("v");
  await page.waitForFunction(()=>Vehicles.driving(),null,{timeout:15000});
  await page.keyboard.press("v");
  await page.waitForFunction(()=>!Vehicles.riding(),null,{timeout:15000});
  assert.equal(await page.evaluate(()=>RPGSave.save("2",true)),true);
  await page.close();page=await open();
  assert.equal(await page.evaluate(()=>RPGSave.load("2")),true);
  assert.deepEqual(await page.evaluate(()=>{const s=RPGSave.collect().ext.vehicles;return {reward:s.roverReward,km:s.own.ray.km,selected:s.sel,duplicate:Vehicles.claimRoverReward()};}),{reward:true,km:23,selected:"rover",duplicate:false});
  console.log("PASS: 512 room UI, legacy garage, claim, mount/dismount and reload");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

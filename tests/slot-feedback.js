// node tests/run.js tests/slot-feedback.js
// Real menu and slot I/O, synthetic character in a disposable browser context.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const read=f=>fs.readFileSync(f,"utf8");
const api=read("rpg-deep.js"),opts=read("ui-options.js");
function part(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
const io=part(api,"const VERSION=2,FORMAT","function serQuest(")+
  part(api,"function validate(o)","function apply(o,opt)")+
  part(api,"function save(slot,silent)","function exportFile(")+part(api,"function importFile(file,slot)","function schedToday(");
const quick=part(opts,"const T=(f,d)","function L(ko,en)")+part(opts,"function bind(root)","function inject(");
async function run(browser,width){
  const phone=width<700;
  const p=await browser.newPage({viewport:{width,height:phone?720:800},hasTouch:phone,isMobile:phone});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(23000);
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>${read("menus.css")}</style><body><div id="hud"><div class="btns"></div></div>
    <div id="quick"><button data-uoa="save1">Quick save</button></div>`}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const A={ROLES:{student:{name:"student",icon:""}}},R=window.__rpg={started:true};
    window.RPG={_:A};
    const msgs=[],sounds=[];
    const G=window.__g={P:{},speed:1,setSpeed(s){this.speed=s;},closeCard(){},toast:s=>msgs.push(s)};
    window.__audio={play:s=>sounds.push(s)};
    ${io}
    const sample={version:VERSION,format:FORMAT,savedAt:"2026-12-10T09:00:00Z",game:{t:4800,day:3},
      character:{role:"student",level:7,title:"Book",pos:{x:3,z:4}}};
    const ctl=window.caseData={msgs,sounds,sample,block:false,allow:true,
      read:s=>localStorage.getItem(KEY(s)),drain(){return {msgs:msgs.splice(0),sounds:sounds.splice(0),open:!!document.getElementById("gm-menu"),speed:G.speed}}};
    window.RPGSave={save,load,list,read,del,exportFile(){},importFile,SLOTS,collect:()=>sample,apply(){
      if(!ctl.allow)G.toast("load rejected");return ctl.allow;
    }};
    for(const s of ["auto","2"])save(s,true);
    for(const k of ["setItem","removeItem"]){
      const orig=Storage.prototype[k];Storage.prototype[k]=function(name,...args){
        if(ctl.block&&String(name).startsWith(KEY("")))throw new DOMException("Test","QuotaExceededError");
        return orig.call(this,name,...args);
      };
    }
    const L=k=>k;
    ${quick}
    bind(document.getElementById("quick"));
  })();`});
  await p.addScriptTag({content:read("menus.js")});
  await p.waitForSelector("#gm-btn");
  const act=el=>phone?el.tap():el.press("Enter");
  const row=i=>p.locator(".gm-save").nth(i);
  const button=(i,label)=>row(i).getByRole("button",{name:label,exact:true});
  const drain=()=>p.evaluate(()=>caseData.drain());
  const open=async()=>{await p.evaluate(()=>GameMenu.open("save"));await p.waitForSelector(".gm-save");await drain();};
  // A quick first input must keep focus, even after the dialog's initial focus step.
  await p.evaluate(()=>{
    GameMenu.open("save");
    const del=[...document.querySelectorAll(".gm-save")][2].querySelector(".acts button:last-child");
    del.focus();del.click();
  });
  await p.clock.fastForward(120);
  const early=await p.evaluate(()=>[!!document.activeElement.dataset.confirm,document.activeElement.id]);
  console.log(JSON.stringify({width,early}));
  assert.deepEqual(early,[true,""]);
  await p.keyboard.press("Escape");
  await open();
  await p.clock.fastForward(120);
  assert.equal(await p.evaluate(()=>document.activeElement.id),"gmt-save");
  const summary=await row(2).locator(".t,.m").allTextContents();
  const before=await p.evaluate(()=>[caseData.read("auto"),caseData.read("2")]);
  await act(button(1,"저장"));const ok=await drain();
  const touch=async i=>{await act(button(i,"지우기"));return drain();};
  const armed=async i=>row(i).locator("button[data-confirm]").count();
  const saved=await p.evaluate(()=>caseData.read("1"));
  const firstAsk=await touch(1);await p.clock.fastForward(6200);
  const afterWait=await touch(1);
  const stillHere=await p.evaluate(()=>caseData.read("1"));
  console.log(JSON.stringify({width,afterWait:afterWait.msgs,kept:stillHere===saved,armed:await armed(1)}));
  assert.equal(stillHere,saved,"expired confirmation must not remove the slot");
  assert.deepEqual(firstAsk.msgs,[]);assert.deepEqual(afterWait.msgs,[]);
  assert.equal(await armed(1),1);
  await touch(2);assert.equal(await armed(1),0);assert.equal(await armed(2),1);
  assert.equal(await armed(0),0);
  await p.keyboard.press("Escape");await open();
  assert.equal(await armed(2),0);
  await p.clock.fastForward(120);
  await p.evaluate(()=>window.I18N={L:(ko,en)=>en});
  if(phone)await touch(1);
  else{
    await button(1,"지우기").focus();
    await p.keyboard.down("Enter");await p.keyboard.down("Enter");await p.keyboard.up("Enter");
  }
  assert(await button(1,"Delete slot 1?").isVisible());
  assert.equal(await p.evaluate(()=>caseData.read("1")),saved);
  if(!phone){
    await p.keyboard.press("Tab");
    assert.equal(await armed(1),0);
  }
  await p.evaluate(()=>{delete window.I18N;caseData.sample.character.level=21;caseData.block=true;});
  await act(button(2,"덮어쓰기"));const denied=await drain();
  const confirm=await touch(2);
  await act(button(2,"2번 삭제 확인"));const failedDelete=await drain();
  const file=async data=>{
    await p.locator(".gm-page input[type=file]").setInputFiles({name:"local.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
    await p.waitForFunction(()=>caseData.msgs.length);return drain();
  };
  const invalid=await file({});
  await p.evaluate(()=>caseData.allow=false);
  await act(button(2,"불러오기"));const failedLoad=await drain();
  if(!failedLoad.open)await open();
  await p.evaluate(()=>caseData.allow=true);
  await act(button(2,"불러오기"));const loaded=await drain();
  await act(p.locator("#quick button"));const blockedQuick=await drain();
  const after=await p.evaluate(()=>[caseData.read("auto"),caseData.read("2")]);
  await p.evaluate(()=>{caseData.block=false;__rpg.started=false;});
  await act(p.locator("#quick button"));const empty=await drain();
  await p.evaluate(()=>{__rpg.started=true;});
  await open();
  await touch(1);
  const approve=button(1,"1번 삭제 확인");
  assert(await approve.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().right<=innerWidth+1));
  await act(approve);
  const removed=await drain();const deleted=await p.evaluate(()=>caseData.read("1")===null);
  const valid=await file(await p.evaluate(()=>caseData.sample));
  console.log(JSON.stringify({width,summary,ok,denied,confirm,failedDelete,invalid,failedLoad,loaded,blockedQuick,empty,removed,deleted,valid,errors}));
  assert.deepEqual(errors,[]);assert.deepEqual(before,after);
  assert.match(summary[0],/Lv 7/);assert.match(summary[1],/게임 4일째/);
  assert.deepEqual(ok.msgs,["저장했어요 (슬롯 1)"]);assert(ok.sounds.includes("coin"));
  assert.equal(denied.msgs.length,1);assert.match(denied.msgs[0],/저장 실패/);assert(!denied.sounds.includes("coin"));
  assert.deepEqual(blockedQuick.msgs,denied.msgs);assert.deepEqual(empty.msgs,["아직 저장할 게임이 없어요"]);
  assert.deepEqual(failedLoad.msgs,["load rejected"]);assert(failedLoad.open&&!failedLoad.sounds.includes("good"));
  assert.equal(loaded.msgs.length,1);assert.match(loaded.msgs[0],/Lv 7/);assert(!loaded.open&&loaded.sounds.includes("good"));assert.equal(loaded.speed,1);
  assert.equal(invalid.msgs.length,1);assert.match(invalid.msgs[0],/아니에요/);assert.deepEqual(valid.msgs,["가져왔어요"]);
  assert.equal(confirm.msgs.length,0);assert.equal(failedDelete.msgs.length,1);assert.match(failedDelete.msgs[0],/못했어요/);
  assert(deleted);assert.deepEqual(removed.msgs,["지웠어요"]);
  await p.evaluate(()=>{
    GameMenu.close();window.RPGSave=null;
    localStorage.setItem("gwanak.rpg.v1",JSON.stringify({role:"student",lv:6,t:1440,at:Date.now()}));
  });
  await open();
  const legacy=await row(0).locator(".t,.m").allTextContents();
  assert.match(legacy[0],/Lv 6/);assert.match(legacy[1],/게임 2일째/);
  assert.deepEqual(errors,[]);await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const width of [320,360,1080])await run(b,width);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

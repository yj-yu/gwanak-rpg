// Exercise the lobby button and actual save guard with a local clock and no server writes.
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../net.js'),'utf8');
function slice(a,b) {
  const i=source.indexOf(a), j=source.indexOf(b,i+1);
  assert.ok(i>=0&&j>i,a);
  return source.slice(i,j);
}
const save=slice('function saveNow(force)','function autoSave()');
const buttonCode=slice('  lob.querySelectorAll("button[data-unb]")','  { const a = lob.querySelector(".acts"),').split('\n').slice(1).join('\n');
function session(lang='ko') {
  let clock=40000,button,worn=1;
  const writes=[],timers=[],ST={dev:'qa',lastUp:100};
  const box=vm.createContext({
    ST,me:{id:'qa'},welcomed:true,holdSave:false,wantToast:false,saveSig:'',lastSaveAt:0,
    Date:{now:()=>clock},srvNow:()=>clock,window:{__rpg:{started:true}},gpsHidden:()=>false,
    RS:()=>({collect:()=>({character:{level:4}})}),lsBundle:()=>({o:{outfit:worn},full:true}),
    IL:{L:(ko,en)=>lang==='en'?en:ko},myPub:()=>({}),hash:s=>s,saveST(){},
    send:m=>{writes.push(m);return true;},G:{toast(){}},localStorage:{getItem:()=>null},PENDING:'qa',
    $:id=>{assert.equal(id,'net-save');return button;},
    setTimeout:(fn,delay)=>timers.push({fn,time:clock+delay})
  });
  vm.runInContext(save+'\nfunction open(){'+buttonCode+'\n}',box);
  return {box,ST,writes,change(){worn++;},open(){
    if(button)button.isConnected=false;
    button={disabled:false,isConnected:true,click(){if(!this.disabled)this.onclick();}};
    box.open();return button;
  },tick(n){
    clock+=n;
    while(timers.length&&timers[0].time<=clock)timers.shift().fn();
  }};
}
test('a manual click during cooldown cannot mark the new outfit as saved',()=>{
  const q=session();
  assert.ok(q.box.saveNow());
  q.tick(1200);q.change();
  const b=q.open();
  b.click();
  assert.equal(q.writes.length,1);
  assert.equal(q.ST.lastUp,40000);
  assert.equal(b.disabled,true);
  assert.match(b.textContent,/잠시/);
  q.tick(7299);
  assert.equal(b.disabled,true);
  q.tick(1);
  assert.equal(b.disabled,false);
  assert.equal(q.writes.length,1,'a timer may enable the button but must not force a save');
  b.click();b.click();
  assert.equal(q.writes.length,2);
  assert.equal(q.writes[1].force,1);
  assert.equal(JSON.parse(q.writes[1].blob).ls.outfit,2);
  assert.equal(b.disabled,true);
});
test('an autosave during an open menu cannot consume the next change',()=>{
  const q=session('en'),b=q.open();
  assert.equal(b.disabled,false);
  assert.ok(q.box.saveNow());
  q.change();q.tick(2000);b.click();
  assert.equal(q.writes.length,1);
  assert.equal(b.disabled,true);
  assert.match(b.textContent,/save/i);
  const fresh=q.open();
  q.tick(6500);
  assert.equal(fresh.disabled,false);
  assert.equal(q.box.saveNow(),true);
  assert.equal(q.writes[1].force,0);
  q.tick(9000);
  assert.equal(q.box.saveNow(),false,'deduplicate unchanged state');
});
test('the original pending recovery guard still rejects a manual save',()=>{
  const q=session();
  q.box.holdSave=true;q.box.localStorage.getItem=()=>'pending';
  q.open().click();
  assert.equal(q.writes.length,0);
  assert.equal(q.ST.lastUp,100);
  assert.equal(q.box.holdSave,true);
});

// Run: node tests/net-save-recovery.cjs
// Extract the real client save paths. No production storage, socket or player data.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","net.js"),"utf8");
function extract(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i,a);return source.slice(i,j);}
const translate=extract("const IL =","\n");
const code=extract("function saveNow(force)","function autoSave()")+extract("function applyBlob(","/* 새로 고침 뒤, 서버에서 받아 둔 진행")+extract("function applyPending()","// 게임 카드");
function scenario(mode){
  const store=new Map(),timers=[],writes=[],messages=[],PENDING="gwanak.net.pending",ST={dev:"qa",lastUp:1};
  const storage={get length(){return store.size;},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const remote={character:{role:"student",level:50}};
  let level=1,calls=0;
  const RS=()=>({collect:()=>({character:{role:"student",level}}),apply:o=>{calls++;if(mode.includes("success")||(mode==="delayed"&&calls>=3)){level=o.character.level;return true;}if(mode==="startup-timeout")return undefined;return false;}});
  const api=new Function("RS","G","localStorage","lsMine","PENDING","ST","me","saveST","setTimeout","window","gpsHidden","lsBundle","hash","send","myPub","srvNow","Date",
    translate+"let holdSave=false,welcomed=true,wantToast=false,saveSig='',lastSaveAt=0;"+code+";return {applyBlob,applyPending,saveNow,held:()=>holdSave};")
    (RS,{toast:m=>messages.push(m)},storage,k=>/^gwanak/.test(k)&&!/claude|net|audio|key|field-v\\d/i.test(k),PENDING,ST,{id:"qa"},()=>{},fn=>timers.push(fn),{__rpg:{started:true}},()=>false,()=>({o:{},full:true}),()=>42,o=>{writes.push(o);return true;},()=>({}),()=>100000,{now:()=>100000});
  if(mode.startsWith("startup")){storage.setItem(PENDING,JSON.stringify(remote));api.applyPending();}
  else api.applyBlob(JSON.stringify({kind:"bundle",v:1,rpg:remote,ls:{},lsFull:true}),123);
  let n=0;while(timers.length){assert.ok(++n<=250,"unbounded timers");timers.shift()();}
  const sent=api.saveNow(),pending=storage.getItem(PENDING);
  if(mode.includes("fail")||mode.includes("timeout")){
    assert.equal(sent,false,mode+" must not upload old progress");assert.equal(writes.length,0);
    assert.deepEqual(JSON.parse(pending),remote);assert.equal(api.held(),true);
  }else{
    assert.equal(sent,true);assert.equal(JSON.parse(writes[0].blob).rpg.character.level,50);
    assert.equal(pending,null);assert.equal(api.held(),false);
  }
}
for(const mode of ["fail","startup-fail","startup-timeout","success","startup-success","delayed"])scenario(mode);
console.log("PASS: 6 net save recovery scenarios");

/* A routine manual save must not bypass pending recovery; a failed collect
   must never replace the server blob with rpg:null. Keep ordinary explicit
   conflict resolution and pre-start public-only saves working. */
function sendScenario(mode) {
  const PENDING="gwanak.net.pending", writes=[], messages=[], ST={dev:"qa",lastUp:100};
  const store=new Map();
  const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  if(mode.startsWith("pending"))localStorage.setItem(PENDING,JSON.stringify({character:{level:50}}));
  const held=mode.startsWith("pending")||mode==="conflict-force";
  const started=mode!=="not-started-force";
  const RS=()=>({collect(){if(mode.startsWith("throw"))throw Error("test");if(mode.startsWith("null"))return null;return {character:{level:1}};}});
  const api=new Function("RS","G","localStorage","PENDING","ST","me","saveST","window","gpsHidden","lsBundle","hash","send","myPub","srvNow","Date","held",
    translate+"let holdSave=held,welcomed=true,wantToast=false,saveSig='',lastSaveAt=0;"+extract("function saveNow(force)","function autoSave()")+";return {saveNow,held:()=>holdSave};")
    (RS,{toast:m=>messages.push(m)},localStorage,PENDING,ST,{id:"qa"},()=>{},{__rpg:{started}},()=>false,()=>({o:{},full:true}),()=>42,o=>{writes.push(o);return true;},()=>({}),()=>100000,{now:()=>100000},held);
  const sent=api.saveNow(mode.endsWith("force"));
  if(mode.startsWith("pending")||mode.startsWith("throw")||mode.startsWith("null")){
    assert.equal(sent,false,mode);assert.equal(writes.length,0,mode);assert.equal(ST.lastUp,100,mode);
    if(mode.startsWith("pending")){assert.equal(api.held(),true);assert.equal(JSON.parse(localStorage.getItem(PENDING)).character.level,50);}
  }else{
    assert.equal(sent,true,mode);assert.equal(writes.length,1,mode);
    if(started)assert.equal(JSON.parse(writes[0].blob).rpg.character.level,1);
    else assert.equal(writes[0].blob,undefined);
  }
}
for(const mode of ["pending-auto","pending-force","throw-auto","throw-force","null-auto","null-force","normal-auto","normal-force","conflict-force","not-started-force"])sendScenario(mode);
console.log("PASS: 10 net save send guard scenarios");

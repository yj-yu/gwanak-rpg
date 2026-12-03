// Isolated actual net-rides.js; simulated vehicle adapter and transport, no live account.
// node tests/net-rides-lifecycletest.js [--browser] (Playwright for optional browser cases).
function run(source){
 let pass=0,fail=[];
 function assert(ok,label){if(ok)pass++;else fail.push(label);}
 function setup(ready=true,available=true){
   let now=100, hidden=false, entered=0, attempts=0, mounts=0, exits=0, invalidates=0, conditionWrites=0;
   let failLeave=false,failSync=false;
   const sent=[], w={}, P={x:0,z:0,yaw:0}, scene={add(m){m.parent=this;}};
   const mk=()=>({position:{y:0},parent:null,visible:true,removeFromParent(){this.parent=null;}});
   const D={on:false,shared:null,role:null};
   const V={_D:D,sharedReady:()=>ready,enterSharedWorld(){entered++;},sharedModel:()=>available?mk():null,
     sharedPlace(m,c){m.position.y=c.alt||0;},transition(){},sharedSeat(role,c,m,reason,body,index){
       if(!role){if(D.shared?.id===c.id){exits++;Object.assign(D,{on:false,shared:null,role:null});}return;}
       attempts++;if(!ready)return;mounts++;Object.assign(D,{on:true,shared:c,role,seatIndex:index});
     },setCondition(hp){conditionWrites++;if(D.shared)D.shared.hp=hp;},state:()=>({on:D.on,role:D.role,hp:100,x:0,z:0,yaw:0,v:0,alt:0,thrust:0,boost:false,roof:false})};
   const maps=[];
   class TrackedMap extends Map{constructor(...args){super(...args);maps.push(this);}}
   new Function("window","performance","Map",source)(w,{now:()=>now},TrackedMap);
   const api=w.createNetworkRides({G:{P,scene},send:m=>{sent.push(m);if(m.op==="sync"&&failSync){failSync=false;return false;}if(m.op==="leave"&&failLeave){failLeave=false;return false;}return true;},hidden:()=>hidden,actor:()=>null,exitAvatar:()=>({x:0,z:0}),invalidate:()=>invalidates++});
   return {api,w,V,D,sent,failNextLeave:()=>failLeave=true,failNextSync:()=>failSync=true,hasHit:id=>maps.some(m=>m.has(id)),setReady:v=>ready=v,setMesh:v=>available=v,setHidden:v=>hidden=v,tick(){now+=300;api.tick(now,.03);},stats:()=>({entered,attempts,mounts,exits,invalidates,conditionWrites})};
 }
 const row=(rev=1,driver="me",passengers=[],hp=100,id="own:me:rover",model="rover")=>({id,model,source:"owned",driver,passengers,hp,rev,v:0,x:0,z:0,yaw:0,alt:0});
 const sync=(s,c)=>s.api.receive({op:"sync",cars:[c]});
 const state=(s,c)=>s.api.receive({op:"state",car:c});
 for(const model of ["rover","quadruped","drone","roadster"]){
   const s=setup();s.api.connect(true,"me",1);sync(s,row(1,"me",[],100,"own:me:"+model,model));
   assert(s.stats().mounts===0,model+" before module");
   s.w.Vehicles=s.V;s.tick();
   assert(s.stats().mounts===1&&s.D.on,model+" late module restored");
   s.tick();s.tick();assert(s.stats().mounts===1,model+" no duplicate mount");
   assert(s.stats().entered===1,model+" enter shared world exactly once");
 }
 {
   const s=setup(false);s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   assert(s.stats().entered===0&&s.stats().attempts===0,"not initialized");
   s.setReady(true);s.tick();assert(s.stats().mounts===1&&s.stats().entered===1,"late init restored");
 }
 {
   const s=setup(true,false);s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   s.tick();assert(s.stats().mounts===0,"missing mesh not mounted");
   s.setMesh(true);s.tick();assert(s.stats().mounts===1,"late mesh restored");
   s.tick();assert(s.stats().mounts===1,"mesh mount not repeated");
 }
 {
   const s=setup();s.api.connect(true,"me",1);sync(s,row());
   state(s,row(2,"other",["me"]));s.w.Vehicles=s.V;s.tick();
   assert(s.stats().mounts===1&&s.D.role==="passenger","latest role restored");
 }
 for(const action of ["leave","gone","reset","channel","destroyed"]){
   const s=setup();s.api.connect(true,"me",1);sync(s,row());
   if(action==="leave")state(s,row(2,null));
   if(action==="gone")s.api.receive({op:"gone",id:row().id});
   if(action==="reset")s.api.reset();
   if(action==="channel")s.api.connect(true,"me",2);
   if(action==="destroyed")state(s,row(2,"me",[],0));
   s.w.Vehicles=s.V;s.tick();assert(s.stats().mounts===0,action+" cancels pending mount");
 }
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   assert(s.stats().mounts===1,"normal immediate mount");
   s.D.on=false;s.D.shared=null;s.D.role=null;s.tick();
   assert(s.stats().mounts===1,"completed mount not replayed after local forced exit");
 }
 {
   const s=setup(true,false);s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   Object.assign(s.D,{on:true,role:"driver",shared:{id:"old"}});
   s.tick();assert(!s.sent.some(m=>m.op==="pose"),"no pose from old vehicle while pending");
 }
 {
   const s=setup();s.api.connect(true,"me",1);sync(s,row());
   s.w.Vehicles=s.V;s.setHidden(true);s.tick();
   assert(s.stats().mounts===0,"hidden tick does not mount");
   state(s,row(2,null));s.setHidden(false);s.tick();
   assert(s.stats().mounts===0,"hidden leave acknowledgment cancels restore");
 }
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);s.setHidden(true);sync(s,row());
   assert(s.stats().mounts===0,"GPS-hidden sync must not move local avatar");
   s.tick();state(s,row(2,null));s.setHidden(false);s.tick();
   assert(s.stats().mounts===0,"GPS-hidden seat release stays released");
 }
 {
   const s=setup(true,false);s.w.Vehicles=s.V;s.api.connect(true,"me",1);
   const oldCar={id:"own:me:roadster",hp:100};
   Object.assign(s.D,{on:true,role:"driver",shared:oldCar});
   sync(s,row(1,"me",[],70));
   assert(oldCar.hp===100&&s.stats().conditionWrites===0,"pending seat health never changes previous car");
   state(s,row(2,"me",[],0));
   assert(oldCar.hp===100&&s.stats().conditionWrites===0,"pending wreck never damages previous car");
 }
 {
   const s=setup(true,false);s.w.Vehicles=s.V;s.api.connect(true,"me",1);
   Object.assign(s.D,{on:true,role:"driver",shared:{id:"old",hp:100}});
   sync(s,row());
   s.api.request("leave");
   const leave=s.sent.find(m=>m.op==="leave");
   assert(leave&&!Object.hasOwn(leave,"x"),"pending leave never sends previous vehicle pose");
 }
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   state(s,row(2,"me",[],55));
   assert(s.stats().conditionWrites>=1&&s.D.shared.hp===55,"mounted driver's condition still updated");
   s.api.request("leave");
   assert(s.sent.some(m=>m.op==="leave"&&Object.hasOwn(m,"x")),"mounted driver leave retains pose");
 }
 // Force the next car to load late while the previously rendered mount still exists.
 for(const action of ["reset","channel","gone","revoked"]){
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   s.setMesh(false);const next=row(1,"me",[],100,"own:me:drone","drone");
   state(s,next);
   assert(s.D.shared?.id===row().id&&s.api.mine()?.car.id===next.id,action+" pending swap");
   if(action==="reset")s.api.reset();
   if(action==="channel")s.api.connect(true,"me",2);
   if(action==="gone")s.api.receive({op:"gone",id:row().id});
   if(action==="revoked")state(s,row(2,null));
   assert(!s.D.on&&s.stats().exits===1,action+" stale rendered mount released");
   s.setMesh(true);s.tick();
   if(action==="gone"||action==="revoked")assert(s.D.shared?.id===next.id&&s.stats().mounts===2,action+" new seat still restored");
   else assert(!s.D.on&&s.stats().mounts===1,action+" no mount after disconnect");
 }
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   s.setMesh(false);const next=row(1,"other",["me"],100,"own:other:roadster","roadster");
   state(s,next);
   assert(s.D.shared?.id===row().id&&s.D.seatIndex===0,"pending passenger never changes previous driver seat index");
   s.setMesh(true);s.tick();
   assert(s.D.shared?.id===next.id&&s.D.role==="passenger"&&s.D.seatIndex===1,"new passenger gets correct index");
   state(s,row(2,"other",[],100,row().id));
   assert(s.D.shared?.id===next.id&&s.D.on,"revoking old row never exits new mount");
 }
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);sync(s,row());
   const id=row().id,other="departed-player";
   assert(s.api.hit(id,other,false),"first contact sent");
   s.tick();
   assert(s.hasHit(other)&&!s.api.hit(id,other,false),"collision throttled for first 300 ms");
   s.tick();
   assert(!s.hasHit(other),"expired collision key removed");
   assert(s.api.hit(id,other,false),"collision allowed after cooldown");
   for(let i=0;i<1000;i++)s.api.hit(id,"departed-"+i,false);
   s.tick();s.tick();
   assert(!s.hasHit("departed-0")&&!s.hasHit("departed-999"),"departed targets not retained in long session");
   s.api.reset();
   assert(!s.hasHit(other),"disconnect clears cooldowns");
 }

 // GPS can hide the avatar before the first server seat arrives, or while the
 // socket temporarily rejects a leave packet. Do not mount or spam retries.
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);
   s.setHidden(true);s.tick();sync(s,row());s.tick();s.tick();
   assert(s.sent.filter(m=>m.op==="leave").length===1,"late hidden seat released exactly once");
   assert(s.stats().mounts===0,"late hidden seat never mounts");
   const next=row(1,"me",[],100,"own:me:drone","drone");
   state(s,next);s.tick();s.tick();s.tick();s.tick();
   assert(s.sent.filter(m=>m.op==="leave"&&m.id===next.id).length===1,"changed hidden seat released");
 }
 {
   const s=setup();s.w.Vehicles=s.V;s.api.connect(true,"me",1);
   s.setHidden(true);sync(s,row());s.failNextLeave();s.tick();
   s.tick();s.tick();s.tick();
   assert(s.sent.filter(m=>m.op==="leave").length===1,"failed hidden leave retries paced");
   s.tick();
   assert(s.sent.filter(m=>m.op==="leave").length===2,"failed hidden leave retried");
   s.tick();s.tick();s.tick();s.tick();
   assert(s.sent.filter(m=>m.op==="leave").length===2,"successful hidden leave not repeated");
   state(s,row(2,null));s.setHidden(false);s.tick();
   assert(!s.D.on,"acknowledged hidden release never restores seat");
 }
 // A locally rejected initial sync must not leave the session permanently disabled.
 for(const hidden of [false,true]){
   const s=setup();s.w.Vehicles=s.V;s.setHidden(hidden);s.failNextSync();
   s.api.connect(true,"me",1);s.api.connect(true,"me",1);
   const count=()=>s.sent.filter(m=>m.op==="sync").length;
   s.tick();s.tick();s.tick();assert(count()===1,"sync retry paced, hidden="+hidden);
   s.tick();assert(count()===2,"rejected initial sync retried, hidden="+hidden);
   for(let i=0;i<8;i++)s.tick();
   assert(count()===2,"queued sync not repeated, hidden="+hidden);
   sync(s,row(1,null));s.setHidden(false);s.tick();
   assert(s.api.enabled(),"sync response enables session, hidden="+hidden);
 }
 {
   const s=setup();s.failNextSync();s.api.connect(true,"me",1);s.api.reset();
   for(let i=0;i<8;i++)s.tick();
   assert(s.sent.filter(m=>m.op==="sync").length===1,"reset cancels rejected sync retry");
 }
 {
   const s=setup();s.failNextSync();s.api.connect(true,"me",1);
   s.api.connect(true,"me",2);
   for(let i=0;i<8;i++)s.tick();
   assert(s.sent.filter(m=>m.op==="sync").length===2,"channel switch cancels old retry");
 }
 {
   const s=setup();s.failNextSync();s.api.connect(true,"me",1);
   sync(s,row(1,null));
   for(let i=0;i<8;i++)s.tick();
   assert(s.sent.filter(m=>m.op==="sync").length===1,"received snapshot cancels retry");
 }
 // A queued sync may never get a server snapshot (server load failure or lost response).
 {
   const s=setup();s.api.connect(true,"me",1);
   const count=()=>s.sent.filter(m=>m.op==="sync").length;
   for(let i=0;i<16;i++)s.tick();
   assert(count()===1,"queued sync waits five seconds for snapshot");
   s.tick();assert(count()===2,"missing snapshot retries");
   for(let i=0;i<33;i++)s.tick();
   assert(count()===2,"snapshot retry backs off ten seconds");
   s.tick();assert(count()===3,"second missing snapshot retries");
   for(let i=0;i<66;i++)s.tick();
   assert(count()===3,"snapshot retry backs off twenty seconds");
   s.tick();assert(count()===4,"third missing snapshot retries");
   for(let i=0;i<99;i++)s.tick();
   assert(count()===4,"snapshot retry caps at thirty seconds");
   s.tick();assert(count()===5,"capped interval retries");
   sync(s,row(1,null));
   for(let i=0;i<120;i++)s.tick();
   assert(count()===5&&s.api.enabled(),"snapshot stops retry");
 }
 {
   const s=setup();s.api.connect(true,"me",1);
   for(let i=0;i<17;i++)s.tick();
   s.api.connect(true,"me",2);
   const count=()=>s.sent.filter(m=>m.op==="sync").length;
   for(let i=0;i<16;i++)s.tick();
   assert(count()===3,"new channel resets old response timer");
   s.tick();assert(count()===4,"new channel retries after five seconds");
   s.api.reset();for(let i=0;i<120;i++)s.tick();
   assert(count()===4,"disconnect cancels missing snapshot retries");
 }
 return {pass,fail};
}
async function main(){
 const fs=require("node:fs"),path=require("node:path");
 const source=fs.readFileSync(path.join(__dirname,"..","net-rides.js"),"utf8");
 function check(label,res){console.log(label,res.pass+" passed",res.fail);if(res.fail.length)process.exitCode=1;}
 check("V8",run(source));
 if(process.argv.includes("--browser")){
   const {chromium}=require("playwright");
   const browser=await chromium.launch({headless:true});
   try{
     for(const options of [{viewport:{width:1280,height:720}},{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]){
       const page=await browser.newPage(options);
       try{check(options.isMobile?"mobile Chromium":"desktop Chromium",await page.evaluate(({src,fn})=>new Function("source",fn+";return run(source);")(src),{src:source,fn:run.toString()}));}
       finally{await page.close();}
     }
   }finally{await browser.close();}
 }
}
if(typeof module!=="undefined"&&require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});

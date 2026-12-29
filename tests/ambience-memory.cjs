// node tests/ambience-memory.cjs
// Exercise the real time, weather and distance transitions. The test decoder
// detaches the input buffer just as Web Audio does.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../ambience.js"),"utf8");
const settle=()=>new Promise(r=>setImmediate(r));
async function exercise(lean,callback){
  const net=[],decodes=[],loops=[],hooks={};
  const node=()=>({connect(n){this.next=n;},disconnect(){this.next=null;}});
  const param=()=>({value:0,setTargetAtTime(value){if(!this.hold)this.value=value;}});
  const ctx={state:"running",currentTime:0,
    createBufferSource(){
      const s={...node(),playbackRate:param(),start(when,offset){this.offset=offset;this.time=ctx.currentTime;},stop(){assert(!this.stopped);this.stopped=true;}};
      loops.push(s);return s;
    },
    createGain(){return {...node(),gain:param()};},
    decodeAudioData(bytes,ok){
      assert(bytes.byteLength>0);
      const id=new Uint8Array(bytes)[0];
      structuredClone(bytes,{transfer:[bytes]});decodes.push(id);
      const buffer={duration:30,id};
      if(callback){ok(buffer);return;}
      return Promise.resolve(buffer);
    }
  };
  if(!callback)ctx.createStereoPanner=()=>({...node(),pan:param()});
  let frame,now=0;
  const g={t:720,P:{inside:{k:"food",dong:"109"},x:0,z:0},hAt:()=>150,JAHA:{p:[[0,0]]}};
  const audio={ctx,bus:{amb:{},ambIn:{}},S:{}};
  const body={dataset:{season:"summer"},classList:{contains(){return false;}}};
  const w={__lean:lean,__audio:audio,__g:g};
  function fetch(url){
    const id=w.__amb.files.concat(w.__amb.calls).findIndex(n=>url.endsWith("/"+n+(callback?".mp3":".ogg")));
    assert(id>=0,url);net.push(id);
    return Promise.resolve({ok:true,arrayBuffer:()=>Uint8Array.of(id,1,2,3).buffer});
  }
  const doc={body,readyState:"complete",createElement:()=>({canPlayType:()=>callback?"":"probably"})};
  new Function("window","document","location","navigator","addEventListener","requestAnimationFrame","fetch",code)(
    w,doc,{search:"?server=off"},{webdriver:true},(k,f)=>{hooks[k]=f;},f=>{frame=f;},fetch);
  const rain=b=>hooks["gwanak:weather"]({detail:{rain:b,heavy:false}});
  const step=async s=>{
    ctx.currentTime+=s;
    for(let i=0;i<4;i++){frame(now+=250);await settle();}
  };
  const layers=()=>w.__amb.state().layers,live=()=>loops.filter(s=>!s.stopped).length;
  // A live AudioContext can be silent after the settings sliders change.
  // Include the one-shot bird calls on the hillside and the indoor bus.
  const room=g.P.inside;
  for(const silent of [{amb:0},{master:0},{mute:true}]){
    audio.S=silent;
    for(const inside of [room,null]){
      g.P.inside=inside;await step(1);
      assert.equal(net.length,0,"silent ambience requested "+net.length+" sound files");
      assert.equal(decodes.length,0);assert.equal(live(),0);
    }
  }
  g.P.inside=room;audio.S={master:.8,amb:.7,mute:false};
  await step(1);await step(1);
  assert(layers().birds.loaded&&layers().cicada.loaded&&layers().stream.loaded&&layers().cafeteria.loaded);
  const first=loops.find(s=>s.buffer.id===0),gain=first.next,tail=gain.next;
  assert(first.loop&&gain.gain.value>0);
  rain(true);g.t=22*60;
  await step(1);await step(1);
  assert(layers().rain.loaded&&layers().crickets.loaded&&layers().wind.loaded);
  assert.equal(live(),7);
  await step(12);
  assert.equal(live(),7,"allow a short detour");
  rain(false);g.t=720;
  await step(2);assert.equal(loops.length,7,"rapid return should reuse source");
  rain(true);g.t=22*60;
  await step(3);await step(18);
  assert(!first.stopped,"restart grace period after return");
  // A slow fade that is still audible at the cutoff must finish first.
  gain.gain.hold=true;gain.gain.value=.002;
  await step(35);assert(!first.stopped);
  gain.gain.hold=false;await step(1);
  console.log({lean,callback,live:live(),requests:net.length,decodes:decodes.length});
  assert.equal(live(),lean?4:7,"retire silent birds, cicadas and cafeteria only");
  assert.equal(layers().birds.loaded,!lean);
  assert.equal(w.__amb.level("birds"),0);
  if(lean){
    assert(first.stopped&&!first.next&&!gain.next);
    if(!callback)assert(!tail.next);
  }
  rain(false);g.t=720;
  await step(2);await step(1);
  assert(w.__amb.level("birds")>0);
  const current=loops.find(s=>s.buffer.id===0&&!s.stopped);
  assert(Math.abs(current.offset-(first.offset+current.time-first.time)%30)<1e-6);
  assert.equal(net.length,7,"never refetch a previously decoded layer");
  assert.equal(decodes.length,lean?10:7);
  audio.S.mute=true;await step(1);await step(5);
  assert.equal(live(),7,"keep the grace period for brief mutes");
  audio.S.mute=false;await step(1);
  assert(w.__amb.level("birds")>0);
  const known=net.length;
  audio.S.amb=0;await step(1);await step(35);
  assert.equal(live(),lean?0:7,"silent bus still decoding loops");
  audio.S.amb=.7;await step(1);await step(1);
  assert(w.__amb.level("birds")>0);
  assert.equal(net.length,known,"unmuting fetched a second copy");
  audio.S.ambRec=false;await step(1);await step(65);
  assert.equal(live(),lean?0:7);
  audio.S.ambRec=true;await step(1);await step(1);
  assert.equal(live(),lean?5:7);
  assert.equal(net.length,7);
  if(lean){
    audio.S.ambRec=false;
    await step(1);await step(31);
    assert.equal(live(),0);
    // Decoding can be asynchronous. Multiple consecutive checks must share
    // one in-flight decode of each of the five returning layers.
    const decode=ctx.decodeAudioData,held=[];
    ctx.decodeAudioData=(...a)=>{held.push(()=>{const p=decode(...a);if(p)p.then(a[1]);});};
    audio.S.ambRec=true;
    await step(3);await step(3);
    assert.equal(held.length,5);assert.equal(live(),0);
    // Use the callback interface on both simulated browser types here.
    for(const resume of held)resume();
    await settle();await step(1);
    assert.equal(live(),5);
    assert.equal(net.length,7);
    ctx.decodeAudioData=decode;
  }
  // Single calls use their own sound bank. Exercise the hill at midday,
  // a short detour, then a long indoor visit with no network on return.
  const amb=w.__amb,calls=()=>{
    const s=amb.state();
    return [s.crow.loaded,s.crow.flock,s.woodpecker.loaded,s.magpie.loaded];
  };
  body.dataset.season="spring";g.hAt=()=>85;g.P.inside=null;
  await step(1);await step(1);
  assert.deepEqual(calls(),[true,false,true,true]);
  assert.equal(amb.caw("crows"),false);
  await settle();
  assert(calls().every(Boolean));
  assert.equal(net.length,11);
  const decoded=()=>decodes.filter(id=>id>=7).length;
  assert.equal(decoded(),4);
  g.hAt=()=>165;await step(1);
  g.P.inside=room;await step(1);await step(21);
  g.P.inside=null;g.hAt=()=>85;await step(1);
  g.hAt=()=>165;await step(1);
  g.P.inside=room;await step(1);await step(14);
  assert(calls().every(Boolean),"short indoor visits evicted active sounds");
  await step(18);
  assert(calls().every(loaded=>loaded===!lean),"silent bird calls retained decoded buffers");
  g.hAt=()=>85;g.P.inside=null;await step(1);await step(1);
  assert.deepEqual(calls(),[true,!lean,true,true],"flock cannot play on the low slope");
  g.hAt=()=>165;g.P.riding=true;await step(1);
  assert.equal(calls()[1],!lean,"riding dampens the call below the flock threshold");
  g.P.riding=false;await step(1);
  assert(calls().every(Boolean));
  assert.equal(net.length,11,"returning outdoors fetched the calls again");
  assert.equal(decoded(),lean?8:4);
  assert(amb.caw("crows")&&amb.peck()&&amb.kkak());
  assert.equal(net.length,11);
  if(lean){
    // If re-decoding takes longer than the time left to the next call,
    // play it once when ready, without losing it or starting a second decode.
    g.hAt=()=>40;
    for(let i=0;i<100&&amb.state().magpie.next>1;i++)await step(1);
    assert(amb.state().magpie.next<=1);
    const n=amb.state().magpie.calls,play=loops.filter(s=>!s.loop);
    g.P.inside=room;await step(1);await step(33);
    assert(!amb.state().magpie.loaded);
    assert(play.length>0&&play.every(s=>!s.stopped),"a scheduled call was cancelled");
    const decode=ctx.decodeAudioData,pending=[];
    ctx.decodeAudioData=(...a)=>{
      if(new Uint8Array(a[0])[0]!==10)return decode(...a);
      pending.push(()=>{const p=decode(...a);if(p)p.then(a[1]);});
    };
    g.P.inside=null;for(let j=0;j<5;j++)await step(1);
    assert.equal(pending.length,1);
    assert.equal(amb.state().magpie.calls,n);
    pending[0]();await settle();await step(1);await step(1);
    assert.equal(amb.state().magpie.calls,n+1);
    assert.equal(net.length,11);
  }
}
(async()=>{
  await exercise(false,false);
  await exercise(true,true);
  await exercise(true,false);
  console.log("PASS");
})().catch(e=>{console.error(e);process.exitCode=1;});

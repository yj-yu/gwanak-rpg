// node tests/run.js tests/flash-notices.js
// Run the actual surprise mission and notification center with a fixed destination.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const read=name=>fs.readFileSync(name,"utf8");
function part(file,a,b){
  const s=read(file),i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const entry=part("index.html","function toast(t){","\n");
const sound=part("audio.js","function watchDom(){","if(document.readyState===");
const mission=part("tour.js","const FORT=","\n\n/*");
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:width===844?390:720},isMobile:width<960,hasTouch:width<960});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div>'}));
  await p.clock.install();await p.goto(url);
  await p.addScriptTag({content:`(()=>{
    const $=id=>document.getElementById(id),sounds=[],play=n=>sounds.push(n);
    window.__audio={play};window.__net={on:()=>{}};

    const G=window.__g={P:{},SM:{on:false},speed:1,toast,badge:(k)=>badges.push(k)};
    const card=document.createElement("div");card.id="card";card.hidden=true;document.body.appendChild(card);
    window.__rpg={started:true};window.UIOpt={noteOff:t=>t==="quest"&&state.mute};
    const PH={},GEO={},ppOpen=false,SEG={},P=()=>G.P,LM=[{id:"lib",name:"중앙도서관"}],POS={lib:{}},S={stamps:{},flash:4};
    const distTo=()=>110,near=()=>state.arrived,snd=play,points=[],tp=n=>points.push(n),badges=[];
    const save=()=>state.saved++,confetti=()=>state.party++;
    ${entry}
    ${sound}
    ${mission}
    window.state={sounds,points,badges,party:0,saved:0,toast,step:flashStep,
      begin(){FL.next=1;flashStep();},timeout(){FL.cur.end=performance.now()-1;flashStep();}};
    watchDom();
  })();`});
  for(const file of ["ui-notify.js","ui-phone.js","ui-refine.js"])await p.addScriptTag({content:read(file)});
  await p.clock.runFor(1200);
  async function sample(op){
    await p.evaluate(op);await p.clock.runFor(70);
    return p.evaluate(()=>{
      const hud=document.getElementById("tour-flash");
      return {timer:hud?.getClientRects().length?hud.textContent:"",
        shown:[...document.querySelectorAll("#nt-stack .nt-t")].filter(x=>x.getClientRects().length).map(x=>x.querySelector("b").textContent),
        unread:Notify.unread,sounds:state.sounds.splice(0),log:Notify.list().map(n=>n.title)};
    });
  }
  const begin=await sample(()=>{state.toast("불러왔어요: 새내기 Lv 1");state.begin();});
  await p.clock.runFor(46000);
  const end=await sample(()=>state.step());
  await p.clock.runFor(5000);
  const next=await sample(()=>state.begin());
  const riding=await sample(()=>{__g.P.riding=true;state.step();});
  await p.clock.runFor(5000);
  const muted=await sample(()=>{__g.P.riding=false;state.mute=true;state.begin();});
  await p.clock.runFor(1100);
  const back=await sample(()=>{state.mute=false;state.step();});
  await p.clock.runFor(1100);
  const quiet=await sample(()=>{Notify.dnd(true);state.step();});
  await sample(()=>state.timeout());
  await p.clock.runFor(5000);
  const win=await sample(()=>{Notify.dnd(false);state.begin();state.arrived=true;state.step();});
  const prize=await p.evaluate(()=>[state.points,state.badges,state.saved,state.party]);
  console.log(JSON.stringify({width,begin,end,next,riding,muted,back,quiet,win,prize,errors}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(begin.shown,["불러왔어요: 새내기 Lv 1"]);
  assert.equal(begin.unread,1);assert.equal(begin.sounds.length,1);
  assert.match(begin.timer,/중앙도서관, 45초/);assert(begin.log.some(t=>t.includes("깜짝 미션")));
  assert(end.log.some(t=>t.includes("시간 초과")));assert(riding.log.some(t=>t.includes("걸어서만")));
  for(const x of [end,riding,muted,quiet])assert.equal(x.timer,"");
  for(const x of [end,next,riding,muted,back,quiet]){
    assert.deepEqual(x.shown,[]);assert.deepEqual(x.sounds,[]);assert.equal(x.unread,1);
  }
  assert.match(next.timer,/45초/);assert.match(back.timer,/44초/);
  assert.equal(win.timer,"");assert.equal(win.shown.length,1);assert([37,38].includes(prize[0][0]));assert(win.shown[0].includes("성공! +"+prize[0][0]+"P"));
  assert.deepEqual(win.sounds,["badge"]);assert.equal(prize[0].length,1);assert.deepEqual(prize.slice(1),[["flash5"],1,1]);
  await p.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [360,844,1200])await check(b,w);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

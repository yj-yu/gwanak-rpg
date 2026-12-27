// flock /tmp/pw.lock node tests/run.js tests/flash-touch.js
// Real countdown code and HUD guard, with the small portrait panel bounds
// seen in a 360 x 740 new game. No account, server, or GPU required.
"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
const url=process.argv[2]+"?server=off",read=name=>fs.readFileSync(name,"utf8");
const src=read("tour.js"),guard=read("hud-guard.js");
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>0&&j>i);return src.slice(i,j);};
const css=cut("#tour-flash{position:fixed",".tour-conf{");
const flash=cut("function flashBusy(","function flashStep(")+cut("function flashHud(","\n\n/*");
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    const errors=[];p.on("pageerror",e=>errors.push(e.message));
    await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html>
      <html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>body{margin:0}div{box-sizing:border-box;position:fixed;left:8px}
      #hud{top:8px;width:200px;height:36px}#ob-panel{top:51px;width:171px;height:42px}
      #qn-tracker{top:100px;width:57px;height:32px}#pn-mini{left:auto;right:8px;top:8px;width:104px;height:150px}
      #net-event,#nt-stack,#nt-banner{width:230px;height:27px}
      ${css}</style><body class="phone touch">
      <div id="hud"></div><div id="ob-panel"></div><div id="qn-tracker"></div><div id="pn-mini"></div>
      <div id="net-event" hidden></div><div id="nt-stack"></div><div id="nt-banner"></div><div id="card" hidden></div>
      </body></html>`}));
    await p.goto(url);
    await p.addScriptTag({content:guard});
    await p.evaluate(src=>{
      window.__rpg={started:true};
      window.show=new Function(`
        const $=id=>document.getElementById(id),P=()=>({}),G={speed:1,SM:{}},FL={};
        const SEG={},GEO={},PH={},ppOpen=false;
        ${src}
        return (name,time)=>{FL.cur=name?{name}:null;flashHud(time);};
      `)();
      window.inspect=(name,t,event)=>{
        document.getElementById("net-event").hidden=!event;
        HudGuard.tick();
        window.show(name,t);
        const visible=["hud","ob-panel","pn-mini","qn-tracker","net-event","tour-flash","nt-banner","nt-stack"]
          .map(id=>document.getElementById(id)).filter(e=>e&&!e.hidden&&e.offsetWidth);
        const overlaps=[];
        for(const e of visible){
          const a=e.getBoundingClientRect();
          for(const b of visible){
            if(e===b||e.id!=="tour-flash"&&b.id!=="tour-flash")continue;
            const u=b.getBoundingClientRect();
            if(a.left<u.right&&a.right>u.left&&a.top<u.bottom&&a.bottom>u.top)overlaps.push([e.id,b.id]);
          }
        }
        const timer=document.getElementById("tour-flash"),r=timer.getBoundingClientRect();
        return {overlaps,hidden:timer.hidden,label:timer.textContent,clipped:timer.scrollWidth>timer.clientWidth,
          box:[r.top,r.left,r.right,r.bottom],banner:document.getElementById("nt-banner").getBoundingClientRect().top};
      };
    },flash);
    let cases=0;
    for(const [width,height] of [[360,740],[320,568],[390,844],[430,932]]){
      await p.setViewportSize({width,height});
      for(const event of [false,true])for(const name of ["관악산 계곡 입구","Entrance to the Gwanaksan Valley"]){
        const a=await p.evaluate(([n,e])=>inspect(n,48,e),[name,event]);
        const m=width+" "+JSON.stringify(a);
        assert(!a.hidden&&!a.overlaps.length&&!a.clipped,m);
        assert(a.box[1]>=0&&a.box[2]<=width&&a.box[3]<height,m);
        assert(a.label.includes("48"),m);
        const b=await p.evaluate(e=>inspect("",0,e),event);
        assert(b.hidden&&b.banner<a.banner,"space returned "+m);
        cases++;
      }
    }
    const end=await p.evaluate(()=>{
      show("관악산 계곡 입구",37);
      document.body.classList.add("ph-land");HudGuard.tick();
      const s=document.getElementById("tour-flash").style;
      return [s.top,s.left,s.right,s.transform];
    });
    assert.deepEqual(end,["","","",""]);
    assert.deepEqual(errors,[]);console.log("PASS",cases,"countdown placements, hiding and rotation");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

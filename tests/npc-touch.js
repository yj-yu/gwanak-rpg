// flock /tmp/pw.lock node tests/run.js tests/npc-touch.js
// Run the production phone controls and proximity prompt without a WebGL scene.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const read=file=>fs.readFileSync(file,"utf8");
const url=process.argv[2]+"?server=off",html=read("index.html");
const css=Array.from(html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi),m=>m[1]).join("\n");
const npc=read("npc-possess.js");
const a=npc.indexOf("function ensureHUD()"),b=npc.indexOf("function syncBar()",a);
assert(a>0&&b>a);
const prompt=npc.slice(a,b);
const contacts=read("campus-contact.js").match(/css\.textContent=("(?:[^"\\]|\\.)*#ped-punch(?:[^"\\]|\\.)*")/);
assert(contacts,"phone contact stylesheet");
const controls=["ped-punch","hx-ctx","hx-main","joy","hx-bar","ph-ride","hx-wheelb","hx-auto","ph-chatbtn"];
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:`<!doctype html>
    <html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1">
    <style>${css}</style><body class="touch">
    <div id="hud"><div class="btns"></div></div><div id="joy"></div>
    <button id="ped-punch" type="button">F</button><button id="runBtn"></button><div id="hint"><kbd>E</kbd>학생에게 말 걸기</div>
    <div id="card" hidden></div></body></html>`}));
  await p.goto(url);
  await p.addStyleTag({content:read("ui.css")});
  await p.addStyleTag({content:JSON.parse(contacts[1])});
  await p.evaluate(()=>{window.__g={P:{x:0,z:0,pay:1000,st:100},speed:1};window.__rpg={started:true,role:"student"};});
  for(const file of ["ui-polish.js","ui-phone.js"])await p.addScriptTag({content:read(file)});
  await p.waitForSelector("#hx-main",{timeout:6000});
  await p.evaluate(src=>{
    const render=new Function(`
      let hudWrap,nearEl,barEl,flashEl,nearLabel,nearAction,nearName;
      const $=id=>document.getElementById(id),L=x=>x,E=x=>x,T=(fn,f)=>f;
      const active=null,nearTarget={},G=__g,possess=()=>{},doSpecial=()=>{},release=()=>{},openInner=()=>{};
      ${src}
      ensureHUD();return nearEl;
    `);
    const btn=render();
    btn.classList.add("on");
    window.__activate=[];
    document.addEventListener("click",e=>{
      const id=e.target.closest("button")?.id;
      if(id==="np-near"||id==="hx-main"||id==="ped-punch"){window.__activate.push(id);e.stopImmediatePropagation();}
    },true);
    window.__label=(name,action)=>{
      if(btn.children.length===3){
        btn.children[0].textContent="👻 [G] "+name+" (Lv.7 새내기) "+action;
        btn.children[1].textContent=action;
        btn.children[2].textContent=name;
      }else btn.textContent="👻 [G] "+name+" (Lv.7 새내기) "+action;
    };
    window.__label("장현우","빙의하기");
  },prompt);
  let checks=0;
  for(const [width,height] of [[360,740],[320,568],[390,844],[430,932],[740,360],[844,390],[568,320]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(200);
    for(const size of ["s","m","l"]){
      const where=width+"x"+height+" "+size;
      await p.evaluate(size=>{HUD.size(size);PhoneUI.relayout();},size);
      for(const [name,action] of [["장현우","빙의"],["Very long name for a visitor","Possess"],["","Return"]]){
        const r=await p.evaluate(({controls,name,action})=>{
          window.__label(name,action);
          function box(id){const el=document.getElementById(id);if(!el)return;const {left:l,top:t,right:r,bottom:b,width:w,height:h}=el.getBoundingClientRect();
            if(w&&h&&getComputedStyle(el).visibility!=="hidden")return {id,l,t,r,b,w,h,x:(l+r)/2,y:(t+b)/2};
          }
          const ctx=document.getElementById("hx-ctx");if(ctx){ctx.hidden=false;ctx.textContent="장나래 (새내기)에게 말 걸기";}
          const btn=box("np-near"),main=box("hx-main"),fist=box("ped-punch");
          const other=controls.map(box).filter(Boolean);
          const hits=other.filter(o=>btn&&o.l<btn.r&&o.r>btn.l&&o.t<btn.b&&o.b>btn.t);
          for(const o of other)if(o.id!=="ped-punch"&&o.l<fist.r&&o.r>fist.l&&o.b>fist.t&&o.t<fist.b)hits.push(o);
          const top=o=>o&&document.elementFromPoint(o.x,o.y)?.closest("button")?.id;
          return {btn,main,fist,hits:hits.map(o=>o.id),e:top(main),g:top(btn),f:top(fist)};
        },{controls,name,action});
        const msg=where+" "+JSON.stringify(r);
        assert(r.main&&r.btn&&r.fist,msg);
        assert.equal(r.e,"hx-main",msg);assert.equal(r.g,"np-near",msg);
        assert.equal(r.f,"ped-punch",msg);assert(!r.hits.length,msg);
        assert(r.btn.w>=44&&r.btn.h>=44&&r.btn.l>=0&&r.btn.r<=width&&r.btn.t>=0&&r.btn.b<=height,msg);
        if(name==="장현우"){
          for(const b of [r.main,r.btn,r.fist])await p.touchscreen.tap(b.x,b.y);
          assert.deepEqual(await p.evaluate(()=>window.__activate.splice(0)),["hx-main","np-near","ped-punch"],where);
        }
        checks++;
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log("PASS",checks,"layouts with action, possession and contact buttons");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

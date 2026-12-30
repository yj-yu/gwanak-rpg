// node tests/run.js tests/chat-quiet.js
// Real notification, chat and join handlers with local events only.
"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(f+".js","utf8");
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);};
const net=read("net"),phone=read("ui-phone"),ui=read("ui");
const wire=cut(net,"/* ───────── 채팅, 이모트","/* 공지, 채널")+
  cut(net,"function renderChat()","function renderChip()")+
  'function receive(m){switch(m.t){'+cut(net,'case "join":','case "leave":')+'}}';
const hand=cut(phone,"const EMO=","// 알림 센터의");
const desk=cut(ui,'const mq=matchMedia("(max-width:760px)");const B=',"function kb()");
const common=read("ui-notify");
async function check(browser,w,h){
  const mobile=w<800,p=await browser.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]+"?server=off";
  await p.route(url,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="toasts"></div><div id="net-box"><div id="net-chat"></div></div>'}));
  await p.clock.install();
  await p.goto(url);
  await p.evaluate(({wire,view,mobile})=>{
    const setup=new Function("mobile",`
      const me={id:"me"},myCh=1,chatLog=[],events={},sounds=[],dname=m=>m.name;
      const on=(k,f)=>(events[k]??=[]).push(f),fire=(k,m)=>events[k]?.forEach(f=>f(m));
      const isBlocked=id=>id==="blocked",upsert=()=>null,players=()=>[],bumpChan=()=>{};
      const $=id=>document.getElementById(id),E=s=>String(s).replaceAll("<","&lt;"),esc=E;
      window.__net={me:()=>me,chat:()=>chatLog.slice(),status:()=>"online",on};
      window.__audio={play:n=>sounds.push(n)};window.__g={toast(){}};
      window.__uiLayout={state:{chat:{d:true,m:true}}};
      ${wire}
      window.feed={pushChat,receive,chatLog,fire,sounds};
      if(mobile)document.body.classList.add("phone");
      { ${view} }
    `);
    setup(mobile);
  },{mobile,wire,view:mobile?
    'const B=()=>document.body,L=x=>x,snd=()=>{},tick=()=>{},kb=()=>{},isOn=()=>true;'+hand+'buildChat();':
    desk+'init();'});
  await p.addScriptTag({content:common});await p.clock.fastForward(650);
  const snap=()=>p.evaluate(mobile=>{
    const get=s=>document.querySelector(s),pv=get(mobile?"#ph-chatpv":"#ui-chatPeek");
    return {shown:pv.hidden?"":pv.textContent,rows:pv.hidden?0:mobile?pv.children.length:1,
      count:Number(get(mobile?"#ph-chatbtn .nb":"#ui-chatTog .n")?.textContent)||0,
      bell:Notify.unread,toast:document.querySelectorAll(".nt-t").length,
      saved:feed.chatLog.length,chatSounds:feed.sounds.filter(n=>n==="chat").length,
      writes:window.writes||0,log:get(mobile?"#ph-chat .lg":"#net-chat").textContent};
  },mobile);
  await p.evaluate(mobile=>{
    window.writes=0;
    if(mobile)new MutationObserver(ms=>writes+=ms.length).observe(document.querySelector("#ph-chat .lg"),{childList:true});
    for(let i=0;i<6;i++)feed.pushChat({id:"p",name:"A",m:"history "+i,at:Date.now()},true);
    for(const [id,ch] of [["other",2],["blocked",1],["friend",1]])feed.receive({t:"join",char:{id,name:id,ch}});
    feed.pushChat({id:"me",name:"M",m:"mine"});
  },mobile);
  const arrival=await snap();
  const live=(text)=>p.evaluate(t=>feed.pushChat({id:"p",name:"P",m:t,at:Date.now()}),text);
  await live("first");const first=await snap();
  for(let i=0;i<6;i++)await live("more "+i);
  const burst=await snap();
  await p.clock.fastForward(3700);
  const quiet=await snap();
  await p.clock.fastForward(8000);await live("next");
  const next=await snap();
  await p.evaluate(phone=>document.getElementById(phone?"ph-chatbtn":"ui-chatTog").click(),mobile);
  const open=await snap();await live("while open");
  const active=await snap();
  await p.evaluate(phone=>{document.getElementById(phone?"ph-chatbtn":"ui-chatTog").click();Notify.dnd(true);},mobile);
  await p.clock.fastForward(11500);await live("quiet chat");
  const dnd=await snap();
  const event=await p.evaluate(()=>{
    feed.fire("event",{t:"bossUp",name:"Boss",spot:"Gate"});
    return document.querySelector("#nt-banner:not([hidden])")?.textContent.includes("Boss");
  });
  const brief=({log,...s})=>s;
  console.log(JSON.stringify({w,h,arrival:brief(arrival),first:brief(first),burst:brief(burst),quiet:quiet.shown,next:next.shown,open:open.saved,dnd:brief(dnd),event,errors}));
  assert.deepEqual(errors,[]);
  assert.equal(arrival.saved,8);assert.equal(arrival.shown,"");assert.equal(arrival.count,0);assert.equal(arrival.bell,0);assert.equal(arrival.toast,0);assert.equal(arrival.chatSounds,0);
  assert.equal(first.rows,1);assert.match(first.shown,/first/);assert.equal(first.count,1);
  assert.equal(burst.shown,first.shown);assert.equal(burst.writes,0);assert.equal(burst.count,7);assert.equal(burst.bell,0);assert.equal(burst.chatSounds,1);
  assert.equal(quiet.shown,"");assert.equal(next.rows,1);assert.match(next.shown,/next/);
  assert.equal(open.shown,"");assert.equal(open.count,0);assert.match(open.log,/more 5/);
  if(mobile){assert.match(open.log,/history 0/);assert.match(open.log,/friend/);assert.doesNotMatch(open.log,/blocked|other/);}
  assert.match(active.log,/while open/);assert.equal(active.count,0);
  assert.equal(dnd.shown,"");assert.equal(dnd.count,1);assert.equal(dnd.chatSounds,next.chatSounds);
  assert(event);await p.close();
}
(async()=>{const browser=await chromium.launch();try{for(const [w,h] of [[360,720],[320,568],[1200,760]])await check(browser,w,h);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

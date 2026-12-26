#!/usr/bin/env node
/* 탈것을 실제 게임에서 불러 타고 몰아 본다: 새 모양, 탄 사람, 바퀴, 내리기. node tests/ridegametest.cjs [화면 폴더] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),extra=process.argv[2]||"",TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const b=await pw.chromium.launch({executablePath:["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),c=await b.newContext({viewport:{width:1100,height:620}}),p=await c.newPage(),er=[];let loads=0;
  p.on("pageerror",e=>er.push(e.message.slice(0,200)));p.on("framenavigated",f=>{if(f===p.mainFrame())loads++;});
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));if(p.routeWebSocket)await p.routeWebSocket(/workers\.dev/,w=>{try{w.close();}catch(e){}});
  await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?rpg=1&server=off&tut=0&mode=single&role=student&sw=0&gfx=low`,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.Vehicles?.droneReady?.()&&window.RideModels&&window.RPGSave?.ext?.vehicles&&window.Roads?.ready&&document.getElementById("loading").hidden,null,{timeout:400000});
  const T=[],ok=(n,v,x)=>{T.push(!!v);console.log(v?"  통과":"실패",n,x===undefined?"":JSON.stringify(x));},out=process.argv[2];if(out)fs.mkdirSync(out,{recursive:true});
  await p.evaluate(()=>{if(!RPG._.R.started)RPG._.startRole("grad");GameMenu?.hideTitle?.();GameMenu?.close?.();__g.closeCard();const s=RPGSave.collect(),o={};for(const k of ["rover","quadruped","drone","pcx","sl63","roadster"])o[k]={at:1,km:1,paid:1000,hp:100};s.ext.vehicles={v:2,sel:"rover",own:o};localStorage.setItem("gwanak.rpg.v2.1",JSON.stringify(s));RPGSave.load("1");GameMenu?.hideTitle?.();__g.closeCard();__g.setSpeed(1);__g.t=28*1440+720;__g.P.pay=9e6;const P=__g.P;P.x=__g.GATE[0];P.z=__g.GATE[1];P.inside=null;P.mt=null;P.route=[];});await p.waitForTimeout(4000);
  for(const id of (process.env.IDS||"rover,quadruped,drone,pcx,sl63,roadster").split(",")){
    const r=await p.evaluate(async id=>{const w=ms=>new Promise(k=>setTimeout(k,ms));document.activeElement?.blur?.();for(let k=0;k<4&&!Vehicles.state().on;k++){try{__g.closeCard();}catch(e){}window.__sm=[Vehicles.summon(id),document.getElementById("toast")?.textContent];for(let i=0;i<40&&!(Vehicles.state().on&&!window.VehicleEntry?.boarding(__g.P.obj));i++)await w(200);}const s=Vehicles.state();return {on:s.on,id:s.id,why:window.__sm,x:__g.P.x,z:__g.P.z};},id);
    await p.keyboard.down(id==="drone"?"Space":"w");await p.waitForTimeout(6000);if(out)await p.screenshot({path:path.join(out,id+".png"),timeout:60000}).catch(()=>{});await p.keyboard.up(id==="drone"?"Space":"w");
    const m=await p.evaluate(()=>{let q=null;__g.scene.traverse(o=>{if(o.userData.ride&&o.userData.ride.rider.visible)q=o;});const r=q?.userData.ride;return {ride:r?.id,spin:r?.wheels?.[0].spin.rotation.x,disc:r?.discs?.[0].visible,hip:q?.userData.quad?.legs[0].hip.rotation.x,x:__g.P.x,z:__g.P.z,alt:Vehicles.state().alt};});
    const moved=Math.hypot(m.x-r.x,m.z-r.z);ok(id+" 타고 움직임",r.on&&r.id===id&&(moved>.3||m.alt>.5),{...m,why:r.on?0:r.why,moved:+moved.toFixed(1)});
    if(/rover|quad|drone/.test(id))ok(id+" 새 모양",m.ride===id&&(id!=="rover"||m.spin)&&(id!=="drone"||m.disc));
    await p.evaluate(async()=>{const w=ms=>new Promise(k=>setTimeout(k,ms));for(let i=0;i<90&&Vehicles.state().on;i++){if(i%30===0)Vehicles.dismount();await w(400);}});ok(id+" 내림",await p.evaluate(()=>!Vehicles.state().on));await p.waitForTimeout(1500);}
  ok("오류 없음",!er.length,er.slice(0,5));await b.close();sv.close();process.exit(T.every(Boolean)?0:1);
});

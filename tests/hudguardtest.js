// 휴대폰 HUD 겹침 막기(hud-guard.js) 점검: 아이폰 세로 화면에서 알림 줄, 긴급 배너가 HP 판과 미니맵을 덮지 않는지, 첫 입장 알림 조용히(ui-notify.js)
const pw=require('playwright');const URL=process.argv[2];
(async()=>{const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({...pw.devices['iPhone 13']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+(URL.includes('?')?'&':'?')+'server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Notify&&window.HudGuard,null,{timeout:180000});await p.waitForTimeout(5000);
const r=await p.evaluate(async()=>{const c=document.getElementById('card');if(c)c.hidden=true;
  Notify.push({type:'event',priority:3,title:'banner test'});Notify.push({type:'quest',title:'toast test'});
  await new Promise(f=>setTimeout(f,1400));HudGuard.tick();await new Promise(f=>setTimeout(f,300));
  const R=id=>{const e=document.getElementById(id);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return r.width?r:null;};
  const hit=(a,b)=>a&&b&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
  const hp=R('ob-panel')||R('hud'),mini=R('pn-mini'),bn=R('nt-banner'),t=document.querySelector('#nt-stack .nt-t');const tr=t&&t.getBoundingClientRect();
  return {phone:document.body.classList.contains('phone'),bannerHP:hit(bn,hp),bannerMini:hit(bn,mini),toastHP:hit(tr,hp),toastMini:hit(tr,mini)};});
console.log(JSON.stringify(r));const bad=!r.phone||r.bannerHP||r.bannerMini||r.toastHP||r.toastMini;
console.log(bad?'FAIL':'PASS');console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();process.exit(bad?1:0);})();

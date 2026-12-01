// 내 탈것, 레이싱(vehicles.js) 스모크: 구매 잔액 검증, 중복 구매 막기, 소환(차도만), 운전, 자동 정지, 저장 왕복, 사딸라 흥정, 레이싱 출발선 스크린샷
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/vehicletest.js /tmp/veh
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>console.log(c?'PASS':'FAIL',n,i);
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{const t=m.text();if(/Vehicles|RPG frame|RPG hint/.test(t))console.log('CONSOLE',t.slice(0,300));});
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Vehicles&&window.Roads&&Roads.ready&&window.RPG&&RPG._&&RPG._.R.started,null,{timeout:300000});await p.waitForTimeout(2500);
const close=()=>p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;if(!__g.speed)__g.setSpeed(1);});await close();
// 구매: 돈 모자람 → 거절, 돈 넣고 → 성공, 두 번째 → 거절
const buy=await p.evaluate(()=>{const g=__g;g.P.pay=1000;const a=Vehicles.buy('sedan');Balance.pass(()=>{g.P.pay=7000000;});const b=Vehicles.buy('sedan');const left=g.P.pay;const c=Vehicles.buy('sedan');const h=Vehicles.buy('sadalla');return {a,b,c,h,left};});
ok('구매: 잔액 검증, 중복 구매 막기, 사딸라는 상점에서 못 삼',!buy.a&&buy.b&&!buy.c&&!buy.h&&buy.left===500000,JSON.stringify(buy));
// 건물 안, 차도 먼 곳 소환 거절, 정문 근처 차도에서 소환
const sm=await p.evaluate(()=>{const g=__g;const L=g.LIB;g.P.x=L.c[0];g.P.z=L.c[1];g.P.inside=null;const far=Vehicles.summon();const s=g.GATE;g.P.x=s[0]+10;g.P.z=s[1]+15;const near=Vehicles.summon();const st=Vehicles.state();return {far,near,onRoad:st.onRoad,x:st.x,z:st.z};});
ok('소환: 차도 근처에서만',sm.near&&sm.onRoad,JSON.stringify(sm));
await close();
// 운전: W 누르고 3초
await p.evaluate(()=>{__g.npcs.forEach(n=>{n._vx=n.x;});});
const fps=await p.evaluate(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{const f=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r();};requestAnimationFrame(f);});return n/2;});console.log('fps',fps);
await p.keyboard.down('w');await p.waitForTimeout(8000);
const dr=await p.evaluate(()=>Vehicles.state());await p.screenshot({path:OUT+'/veh_drive.png'});await p.keyboard.up('w');
ok('운전: 앞으로 달림, 제한속도',dr.kmh>5&&dr.kmh<=33,JSON.stringify({kmh:dr.kmh,x:dr.x,z:dr.z,pitch:dr.pitch}));
// 사람 앞 자동 정지: NPC 하나를 차 앞 6m에 세운다
const ped=await p.evaluate(async()=>{
  const g=__g,S=Vehicles._D,n=g.npcs.find(n=>n.vis)||g.npcs[0];
  const original={x:n.x,z:n.z,loc:n.loc,dest:n.dest,path:n.path,sched:n.sched,vis:n.vis};
  const visible=n.obj.visible;
  try{
    // Keep the pedestrian on the street throughout the trial, including minute boundaries.
    Object.assign(n,{x:S.x+Math.sin(S.yaw)*7,z:S.z+Math.cos(S.yaw)*7,vis:true,
      loc:"WANDER",dest:null,path:[],sched:[{h0:0,h1:24,b:"WANDER"}]});
    n.obj.visible=true;S.v=20;Vehicles._keys.w=true;
    await new Promise(r=>setTimeout(r,5000));
    return {v:S.v,d:Math.hypot(n.x-S.x,n.z-S.z)};
  }finally{
    Vehicles._keys.w=false;Object.assign(n,original);n.obj.visible=visible;
  }
});
ok('보행자 앞 자동 정지(다치지 않음)',Math.abs(ped.v)<1&&ped.d>1.5,JSON.stringify(ped));
// 내리기, 저장 왕복
const sv=await p.evaluate(()=>{Vehicles.dismount();const o=RPGSave.collect();const e=o.ext.vehicles;Vehicles._S.own={};RPGSave.ext?0:0;const h=RPGSave;return {own:Object.keys(e.own),on:Vehicles.driving(),ext:!!e};});
ok('내리기, RPGSave ext.vehicles에 실림',!sv.on&&sv.own.includes('sedan'),JSON.stringify(sv));
// 사딸라 흥정: 사딸라만 6번
const sd=await p.evaluate(()=>{const g=__g;Vehicles.haggle(true);for(let i=0;i<6;i++){const btn=[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='사딸라!');if(!btn)break;btn.click();}
  const st=Vehicles.state();const again=Vehicles.buy('sadalla',{deal:true});return {own:st.own,sad:st.sadalla,again,pay:g.P.pay};});
ok('사딸라 흥정 → 5,400원 구입, 한 번만',sd.own.includes('sadalla')&&sd.sad&&!sd.again&&sd.pay===500000-5400,JSON.stringify(sd));
await close();
// 레이싱 출발선
const rc=await p.evaluate(()=>{Vehicles._S.sel='sedan';const ok=Vehicles.startRace('hill');return {ok,st:Vehicles.state().race,courses:Vehicles.courses()};});
await p.waitForTimeout(1500);await close();await p.screenshot({path:OUT+'/veh_race_start.png'});
ok('레이싱 시작(힐클라임)',rc.ok&&rc.st&&rc.st.phase==='count',JSON.stringify({st:rc.st,courses:rc.courses.map(c=>c.name+' '+c.len+'m')}));
await p.waitForFunction(()=>Vehicles.state().race&&Vehicles.state().race.phase==='run',null,{timeout:90000}).catch(()=>{});await p.keyboard.down('w');await p.waitForTimeout(6000);const rr=await p.evaluate(()=>Vehicles.state());await p.keyboard.up('w');
ok('레이스 진행: 타이머, 속도',rr.race&&rr.race.phase==='run'&&rr.race.t>1&&rr.kmh>10,JSON.stringify({race:rr.race,kmh:rr.kmh}));
await p.screenshot({path:OUT+'/veh_race_run.png'});
await p.evaluate(()=>Vehicles.stopRace());
// 빌리기: 경차 2시간, 한 대만, 팔 수 없음, 유지비 없음, 시간 지나면 반납
const rt=await p.evaluate(()=>{const g=__g;Vehicles.dismount(true);const p0=g.P.pay;const a=Vehicles.rent('kei');const fee=p0-g.P.pay;const b=Vehicles.rent('scooter');const own=Vehicles.owned().slice();
  const res=Vehicles.resale('kei');const left=Vehicles.rentLeft('kei');Vehicles._S.own.kei.rent=g.t-10;return {a,b,fee,own,res,left};});
await p.waitForTimeout(1500);const rt2=await p.evaluate(()=>Vehicles.owned());
ok('빌리기: 요금, 한 대만, 감가 0, 시간 지나면 반납',rt.a&&!rt.b&&rt.fee===15000&&rt.own.includes('kei')&&rt.res===0&&rt.left>=119&&!rt2.includes('kei'),JSON.stringify({rt,rt2}));
ok('페이지 오류 없음',!errs.length,errs.slice(0,4).join(' | '));
}catch(e){console.log('ERROR',e.message);}finally{await b.close();}})();

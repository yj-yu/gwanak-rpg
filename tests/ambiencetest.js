// 녹음 환경음(ambience.js) 점검: 낮 산비탈(새), 여름 낮(매미), 밤(풀벌레), 비, 자하연 물가(물소리), 겨울 산꼭대기(바람, 까마귀), 봄 산 숲(딱따구리), 겨울 낮 정문(까치)에서 겹이 받아지고 커지는지, 겨울 비(눈)에는 빗소리가 꺼지는지
// 사용: flock /tmp/pw.lock node tests/run.js tests/ambiencetest.js /tmp/out
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:600}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__audio&&window.__amb,null,{timeout:180000});await p.waitForTimeout(3000);
await p.evaluate(()=>{const c=document.getElementById('card');if(c)c.hidden=true;try{document.activeElement.blur();}catch(e){}__audio.unlock();__g.setSpeed&&__g.setSpeed(0);});
let fail=0;
const step=async(name,fn,check,wait)=>{await p.evaluate(fn);await p.waitForTimeout(wait||9000);const st=await p.evaluate(()=>__amb.state());const ok=check(st.layers);if(!ok)fail++;
  console.log((ok?'OK   ':'FAIL ')+name+' '+JSON.stringify(st));};
const at=h=>`const g=__g;g.t=Math.floor(g.t/1440)*1440+${h}*60;g.P.inside=null;`;
await step('여름 낮 자하연',new Function(at(13)+`document.body.dataset.season='summer';dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));const c=g.JAHA.p.reduce((a,q)=>[a[0]+q[0]/g.JAHA.p.length,a[1]+q[1]/g.JAHA.p.length],[0,0]);g.P.x=c[0]+20;g.P.z=c[1];`),
  L=>L.birds.loaded&&L.cicada.loaded&&L.stream.loaded&&L.cicada.gain>0.05&&L.stream.gain>0.05&&L.rain.gain<0.01,25000);
await step('가을 밤 정문',new Function(at(22)+`document.body.dataset.season='autumn';g.P.x=g.GATE[0];g.P.z=g.GATE[1];`),
  L=>L.crickets.loaded&&L.crickets.gain>0.05&&L.birds.gain<0.05&&L.cicada.gain<0.02&&L.stream.gain<0.05,15000);
await step('봄 비',new Function(at(12)+`document.body.dataset.season='spring';dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true,heavy:true}}));`),
  L=>L.rain.loaded&&L.rain.gain>0.2&&L.birds.gain<0.05);
await step('겨울 비(눈)',new Function(at(12)+`document.body.dataset.season='winter';`),L=>L.rain.gain<0.05);
await step('겨울 산 높은 곳(바람, 합성 바람 줄이기용 level)',new Function(at(12)+`document.body.dataset.season='winter';dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));let best=[0,0,-1e9];for(let x=-3000;x<=3000;x+=100)for(let z=-3000;z<=3000;z+=100){const h=g.hAt(g.GATE[0]+x,g.GATE[1]+z);if(h>best[2])best=[g.GATE[0]+x,g.GATE[1]+z,h];}g.P.x=best[0];g.P.z=best[1];window.__peak=best;`),
  L=>L.wind.loaded&&L.wind.gain>0.15,25000);
{const lv=await p.evaluate(()=>({lv:__amb.level('wind'),peak:window.__peak}));const ok=lv.lv>0.3;if(!ok)fail++;console.log((ok?'OK   ':'FAIL ')+'바람 level '+JSON.stringify(lv));}
{// 까마귀(4회차): 겨울 산 높은 곳 낮이면 crowK가 크고, 파일을 받은 뒤 caw()로 울고 무리 소리도 받는다
 const c=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<40&&!__amb.state().crow.loaded;i++)await w(500);
   const a=__amb.caw();__amb.caw('crows');for(let i=0;i<40&&!__amb.state().crow.flock;i++)await w(500);const b=__amb.caw('crows');return Object.assign(__amb.state().crow,{a,b});});
 const ok=c.k>0.5&&c.loaded&&c.flock&&c.a&&c.b&&c.calls>=2;if(!ok)fail++;console.log((ok?'OK   ':'FAIL ')+'까마귀 '+JSON.stringify(c));
 const g=await p.evaluate(()=>{__g.P.inside=__g.LIB;return new Promise(r=>setTimeout(()=>{r(__amb.state().crow.k);__g.P.inside=null;},1500));});
 if(g!==0)fail++;console.log((g===0?'OK   ':'FAIL ')+'건물 안에선 까마귀 없음 '+g);}
{// 딱따구리(5회차): 봄 산 숲 낮이면 wpK가 크고, 파일을 받은 뒤 peck()으로 드러밍, 비 오면 0
 const w=await p.evaluate(async()=>{const g=__g;g.t=Math.floor(g.t/1440)*1440+10*60;document.body.dataset.season='spring';dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));
   let best=null;for(let x=-2500;x<=2500;x+=100)for(let z=-2500;z<=2500;z+=100){const h=g.hAt(g.GATE[0]+x,g.GATE[1]+z);if(h>240&&h<330){best=[g.GATE[0]+x,g.GATE[1]+z,h];break;}}if(best){g.P.x=best[0];g.P.z=best[1];}
   const wt=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<60&&!__amb.state().woodpecker.loaded;i++)await wt(500);
   await wt(2500);const k0=__amb.state().woodpecker.k;const a=__amb.peck();const st=Object.assign(__amb.state().woodpecker,{k:k0});dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true}}));await wt(1500);const kr=__amb.state().woodpecker.k;
   dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));return Object.assign(st,{a,kr,h:best&&best[2]});});
 const ok=w.k>0.5&&w.loaded&&w.a&&w.calls>=1&&w.kr===0;if(!ok)fail++;console.log((ok?'OK   ':'FAIL ')+'딱따구리 '+JSON.stringify(w));}
{// 까치(6회차): 겨울 낮 정문 앞이면 mpK가 크고, 파일을 받은 뒤 kkak()으로 수다와 경계음, 산꼭대기와 밤엔 0
 const m=await p.evaluate(async()=>{const g=__g;g.t=Math.floor(g.t/1440)*1440+11*60;g.P.inside=null;document.body.dataset.season='winter';dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));
   g.P.x=g.GATE[0];g.P.z=g.GATE[1];const wt=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<60&&!__amb.state().magpie.loaded;i++)await wt(500);
   await wt(1500);const k0=__amb.state().magpie.k,h0=g.hAt(g.P.x,g.P.z);const a=__amb.kkak(),b=__amb.kkak('alarm');const st=Object.assign(__amb.state().magpie,{k:k0,a,b,h0});
   if(window.__peak){g.P.x=__peak[0];g.P.z=__peak[1];}await wt(1500);st.kPeak=__amb.state().magpie.k;
   g.P.x=g.GATE[0];g.P.z=g.GATE[1];g.t=Math.floor(g.t/1440)*1440+21*60;await wt(1500);st.kNight=__amb.state().magpie.k;return st;});
 const ok=m.k>0.5&&m.loaded&&m.a&&m.b&&m.calls>=2&&m.kPeak===0&&m.kNight===0;if(!ok)fail++;console.log((ok?'OK   ':'FAIL ')+'까치 '+JSON.stringify(m));}
{// 학생식당(7회차): 식당 건물 안 점심이면 cafeteria 겹이 크고(안쪽 버스 ambIn), 한밤엔 문 닫아 0, 도서관 안에선 0
 const c=await p.evaluate(async()=>{const g=__g,wt=ms=>new Promise(r=>setTimeout(r,ms));const B=(g.BYDONG&&g.BYDONG['109'])||(g.FOODS||[])[0];
   g.t=Math.floor(g.t/1440)*1440+12*60;dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));g.P.inside=B;
   for(let i=0;i<60&&!__amb.state().layers.cafeteria.loaded;i++)await wt(500);await wt(4000);const noon=__amb.state().layers.cafeteria;
   g.t=Math.floor(g.t/1440)*1440+23*60;await wt(4000);const night=__amb.state().layers.cafeteria;
   g.t=Math.floor(g.t/1440)*1440+12*60;g.P.inside=g.LIB;await wt(4000);const lib=__amb.state().layers.cafeteria;g.P.inside=null;
   return {b:B&&B.name,bus:!!(__audio.bus&&__audio.bus.ambIn),noon,night,lib};});
 const ok=c.bus&&c.noon.loaded&&c.noon.want>0.9&&c.noon.gain>0.15&&c.night.gain<0.02&&c.lib.want===0;if(!ok)fail++;console.log((ok?'OK   ':'FAIL ')+'학생식당 '+JSON.stringify(c));}
await step('설정에서 끄기',()=>{__audio.set('ambRec',false);},L=>Object.values(L).every(x=>x.gain<0.02));
await p.evaluate(()=>__audio.set('ambRec',true));
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');console.log(fail?'FAILED '+fail:'ALL OK');await b.close();})();

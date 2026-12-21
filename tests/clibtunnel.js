// 중앙도서관 통로, 포털 계단, 도라지, 중도 계단 확인: node tests/run.js tests/clibtunnel.js 출력폴더
// 걷기 스모크(본관 아래 통로, 관정관 포털 계단을 자동 이동으로 통과, 높이가 단을 따라 오르는지), 길찾기가 통로 선을 쓰는지, 스크린샷 4장
// clt_portal.png(광장에서 본 포털과 넓은 계단), clt_doraji.png(도라지 안), clt_steps.png(대계단 아래에서 올려다봄), clt_tunnel.png(통로 입구)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
p.on('console',m=>{const t=m.text();if(/CLIB|Shader|shader/.test(t))console.log(t.slice(0,500));});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.CentralLib&&CentralLib.ready&&window.Roads&&Roads.lift&&Roads.lift._clib,null,{timeout:300000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(500);
const pre=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;const TN=CentralLib.tunnel;
  const n0=g.nearestNode(TN.a[0],TN.a[1]),n1=g.nearestNode(TN.b[0],TN.b[1]);const path=g.astar(n0,n1)||[];
  return JSON.stringify({stats:CentralLib.stats,doraji:CentralLib.doraji,ginkgo:CentralLib.ginkgo,hooked:CentralLib.liftHooked,pathLen:path.length,
    pathDirect:path.length===2,tunnel:{L:TN.L,sIn:TN.sIn,sOut:TN.sOut},err:CentralLib.error||null});});
console.log(pre);
// 걷기: 경로점을 주고 자동 이동(P.mt, P.route)으로 지나간다. 막히면(진행 없음 8초) 실패
async function walk(name,pts){return await p.evaluate(async([name,pts])=>{const g=__g,P=g.P;P.inside=null;P.riding=null;P.x=pts[0][0];P.z=pts[0][1];P.st=100;P.route=pts.slice(2).map(q=>[q[0],q[1]]);P.mt=[pts[1][0],pts[1][1]];
    const end=pts[pts.length-1];let last=[P.x,P.z],stall=0,maxLift=-1e9,minLift=1e9,ys=[];const t0=performance.now();
    while(performance.now()-t0<90000){await new Promise(r=>setTimeout(r,250));const L=Roads.lift(P.x,P.z);maxLift=Math.max(maxLift,L);minLift=Math.min(minLift,L);ys.push(+(g.hAt(P.x,P.z)+L).toFixed(2));
      if(Math.hypot(P.x-end[0],P.z-end[1])<2)return {name,ok:true,secs:Math.round((performance.now()-t0)/1000),maxLift:+maxLift.toFixed(2),minLift:+minLift.toFixed(2),y0:ys[0],y1:ys[ys.length-1],objY:+P.obj.position.y.toFixed(2)};
      if(Math.hypot(P.x-last[0],P.z-last[1])<0.05){if(++stall>32)break;}else stall=0;last=[P.x,P.z];if(!P.mt&&!(P.route&&P.route.length))P.mt=[end[0],end[1]];}
    return {name,ok:false,at:[+P.x.toFixed(1),+P.z.toFixed(1)],blocked:!!g.buildingAt(P.x+Math.sin(P.yaw)*0.5,P.z+Math.cos(P.yaw)*0.5)};},[name,pts]);}
const tn=await p.evaluate(()=>{const TN=CentralLib.tunnel;const a=TN.at(-3,0),b=TN.at(TN.L+3,0),m=TN.at(TN.L/2,0);return [a,m,b];});
console.log(JSON.stringify(await walk('tunnel',tn)));
const pt=await p.evaluate(()=>{const F=CentralLib.frame;const P=(u,v)=>[F.O[0]+F.ax[0]*u+F.nn[0]*v,F.O[1]+F.ax[1]*u+F.nn[1]*v];return [[57,358],[62.2,362.2],[69.8,367.9],[94.1,383.9],[97,386]];});
console.log(JSON.stringify(await walk('portal',pt)));
// 벽은 막히는지: 통로 벽 바깥 1m, 코어 안
console.log(await p.evaluate(()=>{const TN=CentralLib.tunnel,g=__g;const w=TN.at(TN.L/2,TN.hw+1.5),c=CentralLib.core;const cc=[c.reduce((s,q)=>s+q[0],0)/c.length,c.reduce((s,q)=>s+q[1],0)/c.length];
  const b62=g.B.find(b=>b.dong==="62"),b621=g.B.find(b=>b.dong==="62-1");const pip=(x,z,pts)=>{let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
  const mid=TN.at(TN.L/2,0);return JSON.stringify({wallBlocked:pip(w[0],w[1],b62.p),tunnelOpen:!pip(mid[0],mid[1],b62.p),coreBlocked:pip(cc[0],cc[1],b621.p)});}));
// 스크린샷: 카메라 고정
await p.evaluate(()=>{const g=__g,r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
const shot=async(name,fn)=>{await p.evaluate(fn);await p.waitForTimeout(3500);await p.screenshot({path:OUT+'/'+name});};
await shot('clt_portal.png',()=>{const g=__g,F=CentralLib.frame;const P=(u,v)=>[F.O[0]+F.ax[0]*u+F.nn[0]*v,F.O[1]+F.ax[1]*u+F.nn[1]*v];const c=P(3,-48),t=P(5,0);g.P.x=c[0]+3;g.P.z=c[1];window.__cam=[c[0],g.hAt(c[0],c[1])+1.7,c[1],t[0],g.hAt(t[0],t[1])+7,t[1]];});
await shot('clt_doraji.png',()=>{const g=__g,d=CentralLib.doraji;const F=CentralLib._dj;g.P.x=d.x;g.P.z=d.z;window.__cam=[F.c[0],d.y+1.6,F.c[1],F.t[0],d.y+1.0,F.t[1]];});
await shot('clt_steps.png',()=>{const g=__g;const c=[24,316],t=[56,360];g.P.x=c[0];g.P.z=c[1];window.__cam=[c[0],g.hAt(c[0],c[1])+1.7,c[1],t[0],g.hAt(t[0],t[1])+8,t[1]];});
await shot('clt_tunnel.png',()=>{const g=__g,TN=CentralLib.tunnel;const c=TN.at(TN.sIn-9,0),t=TN.at(TN.sIn+20,0);g.P.x=c[0];g.P.z=c[1];window.__cam=[c[0],TN.floorAt(0)+1.7,c[1],t[0],TN.floorAt(TN.sIn+20)+1.4,t[1]];});
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,clib:CentralLib.stats.draws})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();

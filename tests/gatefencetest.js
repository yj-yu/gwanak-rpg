// 정문 옆 울타리(gate-fence.js) 확인: 통계, 난간 통과 시도(막혀야 함), 쥐구멍 통과(지나가야 함), 바깥에 갇혔을 때 길 안내, 스크린샷(사진 각도 항공, 난간 가까이, 위에서 전체).
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/gatefencetest.js 출력폴더   (Q='&gfx=low' 덧붙이기, SHOTS=0 이면 사진 없이)
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  p.on('console',m=>{const t=m.text();if(/GATE-FENCE/.test(t))console.log('console:',t.slice(0,600));});
  await p.goto(URL+'?server=off'+(process.env.Q||''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.GateFence&&(GateFence.ready||GateFence.error||GateFence.off),null,{timeout:+(process.env.BOOT||900000)});
  await p.waitForTimeout(+(process.env.WAIT||8000));await p.keyboard.press('Escape');
  const res={stats:await p.evaluate(()=>({stats:GateFence.stats,error:GateFence.error||null,holes:GateFence.holes,ends:[GateFence.line[0],GateFence.line[GateFence.line.length-1]]}))};
  console.log(JSON.stringify(res.stats));
  // 걷기 시험: 자동 걷기 목표(P.mt)를 난간 건너편에 두고 4초
  const walk=async(kind)=>p.evaluate(async kind=>{const G=__g,P=G.P,F=GateFence;if(P.inside&&G.exitBuilding)G.exitBuilding();G.setSpeed&&G.setSpeed(1);
    let x,z,wx,wz;if(kind==='hole'){const h=F.holes[0];x=h.x;z=h.z;wx=h.wx;wz=h.wz;}
    else{const L=F.line,i=Math.floor(L.length*(kind==='wall2'?0.8:0.3));const a=L[i-1],c=L[i+1];let tx=c[0]-a[0],tz=c[1]-a[1];const l=Math.hypot(tx,tz);tx/=l;tz/=l;wx=-tz;wz=tx;if(wx>0){wx=-wx;wz=-wz;}x=L[i][0];z=L[i][1];}
    const sx=x-wx*2.5,sz=z-wz*2.5,tx2=x+wx*5,tz2=z+wz*5;P.x=sx;P.z=sz;P.mt=[tx2,tz2];P.route=[];
    await new Promise(r=>setTimeout(r,4500));const side=(P.x-x)*wx+(P.z-z)*wz;return {kind,start:[+sx.toFixed(1),+sz.toFixed(1)],target:[+tx2.toFixed(1),+tz2.toFixed(1)],end:[+P.x.toFixed(1),+P.z.toFixed(1)],side:+side.toFixed(2),crossed:side>0,col:GateFence.stats.col};},kind);
  res.wall=await walk('wall');res.wall2=await walk('wall2');res.hole=await walk('hole');
  // 바깥에 갇혔을 때 길 안내가 뜨는지: 쥐구멍으로 나간 뒤(위 hole 걷기) 바깥에 더 머물러 본다
  res.hint=await p.evaluate(async()=>{const G=__g,P=G.P,F=GateFence;const h=F.holes[0];
    const seen=[];const o=G.toast;G.toast=m=>{seen.push(String(m));};
    P.mt=[h.x+h.wx*7,h.z+h.wz*7];P.route=[];      // 쥐구멍 바깥으로 7m 더
    await new Promise(r=>setTimeout(r,16000));G.toast=o;
    const side=(P.x-h.x)*h.wx+(P.z-h.z)*h.wz;
    return {at:[+P.x.toFixed(1),+P.z.toFixed(1)],side:+side.toFixed(2),seen:seen.slice(0,4),
            hinted:seen.some(s=>/울타리 바깥|outside the fence/.test(s))};});
  res.pass={wallBlocked:!res.wall.crossed&&!res.wall2.crossed,holePassed:res.hole.crossed,hinted:res.hint.hinted};
  console.log(JSON.stringify({wall:res.wall,wall2:res.wall2,hole:res.hole,hint:res.hint,pass:res.pass}));
  if(process.env.SHOTS!=='0'){
    await p.evaluate(()=>{for(const e of document.body.querySelectorAll('*')){if(e.tagName==='CANVAS'||e.querySelector('canvas'))continue;const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='absolute')e.style.display='none';}try{__g.scene.traverse(o=>{if(o.isSprite)o.visible=false;});}catch(_){}
      const g=__g;g.setSpeed(0);g.t=g.dayIdx()*1440+15*60;window.__fcCam=null;const rr=g.renderer,o=rr.render.bind(rr);rr.render=(s,cam)=>{const k=window.__fcCam;if(k&&cam.isPerspectiveCamera){cam.fov=k[6];cam.updateProjectionMatrix();cam.position.set(k[0],k[1],k[2]);cam.lookAt(k[3],k[4],k[5]);cam.updateMatrixWorld();}o(s,cam);};});
    const shots={
      photoangle:()=>{const D=Math.atan2(2.1,18),EX=Math.cos(D),EZ=-Math.sin(D),NX=Math.sin(D),NZ=Math.cos(D),w=(lx,lz)=>[-230.2+lx*EX+lz*NX,-484.6+lx*EZ+lz*NZ];const y0=__g.hAt(-230,-484);const c=w(0,-43),t=w(0,60);return [c[0],y0+18,c[1],t[0],y0+10.3,t[1],47];},
      near:()=>{const L=GateFence.line,i=Math.floor(L.length*0.42),a=L[i],c=L[i+14];const tx=c[0]-a[0],tz=c[1]-a[1],l=Math.hypot(tx,tz);let wx=-tz/l,wz=tx/l;if(wx>0){wx=-wx;wz=-wz;}const y=__g.hAt(a[0],a[1]);
        return [a[0]-wx*3.2-tx/l*2,y+1.7,a[1]-wz*3.2-tz/l*2,c[0]+wx*0.5,y+1.0,c[1]+wz*0.5,62];},
      over:()=>{const L=GateFence.line,m=L[L.length>>1];const y=__g.hAt(m[0],m[1]);return [m[0]+70,y+150,m[1]-60,m[0]-15,y,m[1],50];}};
    const only=(process.env.VIEWS||'').split(',').filter(Boolean);
    for(const [n,f] of Object.entries(shots)){if(only.length&&!only.includes(n))continue;await p.evaluate(`(()=>{const v=(${f.toString()})();__g.P.x=v[0];__g.P.z=v[2];window.__fcCam=v;})()`);
      await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/fence_${n}.png`});}}
  res.errors=errs.slice(0,5);fs.writeFileSync(`${OUT}/gatefence.json`,JSON.stringify(res,null,1));if(errs.length)console.log('errors',errs.slice(0,5));
  console.log(res.pass.wallBlocked&&res.pass.holePassed&&res.pass.hinted&&!res.stats.error?'PASS':'FAIL');await b.close();})();

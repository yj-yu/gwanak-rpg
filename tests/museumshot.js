// 박물관 70동(museum.js) 상태 + 스크린샷: node tests/run.js tests/museumshot.js 출력폴더
// museum_near.png: 서쪽 입구 앞(사진 photos/museum.jpg 와 비슷한 각도), museum_mid.png: 남서쪽 위 약 220m. MU_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:750}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/\[MU\]/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g?.P);
await p.evaluate(()=>{__g.P.x=40;__g.P.z=-300;});
await p.waitForFunction(()=>window.Museum70?.error||(window.Museum70?.ready&&window.Landmarks?.ready),null,{timeout:200000});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.MU_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:14)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  if(Museum70.error)throw Error(Museum70.error);
  const [x,z]=Museum70.stats.entMid,stone=Landmarks.get('museumstone');
  if(stone.x>=x||stone.z>=z||Math.hypot(stone.x-x,stone.z-z)>20)throw Error('Museum stele is outside the left side of the west forecourt');
  // Viewed from the west, the two stone piers stand in front of the central glazing.
  const ray=new THREE.Raycaster(),eye=new THREE.Vector3(),east=new THREE.Vector3(1,0,0);
  const hit=offset=>{
    ray.set(eye.set(x-8,Museum70.stats.Y0+1.3,z+offset),east);
    return ray.intersectObject(Museum70.mesh,false)[0];
  };
  const left=hit(-2.2),lobby=hit(.7),right=hit(2.7);
  if(left?.face.materialIndex!==0||right?.face.materialIndex!==0||lobby?.face.materialIndex!==2||
     lobby.distance<=Math.max(left.distance,right.distance)+.5)throw Error('Museum entrance lost its recessed glazing or stone piers');
  // An observer below the clerestory sees the underside past its west glass wall (x=84.5).
  const glassTop=Museum70.stats.Y0+17.3;
  ray.set(eye.set(84,glassTop-1,-280),new THREE.Vector3(0,1,0));
  const soffit=ray.intersectObject(Museum70.mesh,false)[0];
  if(soffit?.face.materialIndex!==1||Math.abs(soffit.point.y-glassTop)>.015)
    throw Error('Clerestory soffit does not meet the glass head');
  return JSON.stringify({stats:Museum70.stats});},night);
console.log(info);const Y=(JSON.parse(info).stats||{}).Y0||49;
const shots=[['near',[38,Y+1.7,-292,76,Y+6,-273]],['mid',[-40,Y+75,-430,98,Y+4,-268]]];
for(const [n,c] of shots){await p.evaluate(c=>{window.__cam=c;},c);await p.waitForTimeout(5000);
  console.log(n,await p.evaluate(()=>JSON.stringify({draws:Museum70.stats.draws,calls:__g.renderer.info.render.calls})));
  await p.screenshot({path:OUT+'/museum_'+n+(night?'_night':'')+'.png'});}
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();

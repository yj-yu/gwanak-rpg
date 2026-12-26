// 구역 단장(campus-dressing.js) 점검: node tests/run.js tests/dressingtest.js <출력폴더>   (GFX=low 로 휴대폰 품질, SHOT=1 이면 화면도 저장)
// 구역 읽기, 오류 없음, 나무와 소품이 건물, 차도, 출입구를 막지 않음, 옥상 설비가 옥상 면 위, 그리기 호출과 삼각형 예산을 본다. 브라우저 없는 빠른 점검은 tests/dressing-unit.cjs
const {chromium}=require('playwright'),path=require('path');
(async()=>{const url=process.argv[2],out=process.argv[3]||'.',low=process.env.GFX==='low';let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++;};
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:640,height:800}});const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/\[dress\]|WebGLProgram|shader/i.test(m.text())&&m.type()!=='log')errs.push(m.text().slice(0,300));});
  await p.goto(url+'?server=off&tut=0&mode=single&role=student&gfx='+(low?'low':'high'));await p.waitForFunction(()=>window.__g&&window.Roads&&Roads.ready,null,{timeout:240000});
  await p.evaluate(()=>{const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%40===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});
  await p.waitForFunction(()=>window.CampusDressing&&CampusDressing.ready,null,{timeout:240000});ok(!(await p.evaluate(()=>CampusDressing.error||CampusDressing.off)),'준비');
  // 총장잔디와 도서관 사이
  await p.evaluate(()=>{Object.assign(__g.P,{x:-40,z:160,route:[],mt:null});});
  await p.waitForFunction(()=>CampusDressing.zones.filter(z=>z.state==='ready').length>=3&&CampusDressing.stats.roofs>2,null,{timeout:240000}).catch(()=>{});await p.waitForTimeout(4000);
  const r=await p.evaluate(()=>{const D=CampusDressing,g=__g,R=Roads,o={stats:D.stats,zones:D.zones.map(z=>z.id+':'+z.state),err:D.zones.filter(z=>z.err).map(z=>z.err),bld:0,road:0,n:0,air:0};
    D.root.traverse(m=>{if(!m.isInstancedMesh||!/^dress-/.test(m.name))return;const a=m.instanceMatrix.array;for(let i=0;i<m.count;i++){const x=a[i*16+12],y=a[i*16+13],z=a[i*16+14];o.n++;if(g.buildingAt(x,z,0)){if(!/shrub/.test(m.name))o.bld++;continue;}if(R.isRoad(x,z)||R.isCrosswalk(x,z))o.road++;const h=R.groundHeight(x,z);if(y>h+.25||y<h-.8)o.air++;}});
    const I=g.renderer.info,cam=g.camera,m=v=>{D.root.visible=v;const k=I.autoReset;I.autoReset=false;I.reset();g.renderer.shadowMap.needsUpdate=true;window.__rr.call(g.renderer,g.scene,cam);const q=[I.render.calls,I.render.triangles];I.autoReset=k;return q;};const a=m(false),c=m(true);o.cost=[c[0]-a[0],c[1]-a[1]];return o;});
  console.log(JSON.stringify(r));ok(r.zones.filter(z=>/ready/.test(z)).length>=3&&!r.err.length&&!r.stats.error,'구역 '+r.zones.join(' '));ok(r.n>300&&!r.bld&&!r.road&&!r.air,`식물 ${r.n}, 건물 안 ${r.bld}, 차도 위 ${r.road}, 뜨거나 묻힘 ${r.air}`);
  ok(r.stats.roofItems>5,'옥상 설비 '+r.stats.roofItems);ok(r.cost[0]<=(low?25:45)&&r.cost[1]<=(low?125000:260000),'늘어난 호출과 삼각형 '+r.cost);ok(!errs.length,'오류 없음 '+errs.slice(0,3).join(' | '));
  if(process.env.SHOT)await p.screenshot({path:path.join(out,'dressing.png')});await b.close();process.exit(bad?1:0);})();

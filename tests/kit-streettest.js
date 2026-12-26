// 거리 설비(kit-street.js, streetscape.js 의 부품 상자 몫) 점검: node tests/run.js tests/kit-streettest.js <출력폴더>   (GFX=low 로 휴대폰 품질, SHOT=1 이면 화면도 저장)
// 두 묶음이 읽힘, 놓는 일이 끝남, 오류 없음, 차도와 건물과 횡단보도를 막지 않음, 뜨거나 묻히지 않음, 옛 그림이 접힘, 그리기 호출과 삼각형 예산을 본다
const {chromium}=require('playwright'),path=require('path');
(async()=>{const url=process.argv[2],out=process.argv[3]||'.',low=process.env.GFX==='low';let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++;};
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:low?{width:390,height:780}:{width:960,height:600}});const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/KIT-STREET|Kit:|WebGLProgram|shader/i.test(m.text())&&m.type()!=='log')errs.push(m.text().slice(0,300));});
  await p.goto(url+'?server=off&tut=0&mode=single&role=student&gfx='+(low?'low':'high'));await p.waitForFunction(()=>window.__g&&window.Roads&&Roads.ready,null,{timeout:300000});
  await p.evaluate(()=>{const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});
  await p.waitForFunction(()=>window.KitStreet&&(KitStreet.done||KitStreet.error||KitStreet.off),null,{timeout:420000}).catch(()=>{});
  const r=await p.evaluate(()=>{const K=window.KitStreet,o={off:K?.off,error:K?.error,ready:K?.ready,done:K?.done,stats:K?.stats,kit:Kit.stats(),bad:{road:[],building:[],cross:[],air:[],pad:[]},n:0};if(!K?.ready)return o;
    // 바닥에 묻힌 것, 벽에 단 것, 판과 글자는 자리 검사에서 뺀다
    const FLAT=/^(manhole|valve|gully|trench|wheelstop|speedbump|tactile|road-stud)/,HUNG=/^(sign-(back|cross|child|bump|speed30|nopark|noentry|stop|oneway|parking|nosmoke)|to-|arrow|num-|lamp-wall|flag)/,ONROAD=/^(delineator$|cone)/;
    for(const f of [Kit.families.street,Kit.families["street-util"]])for(let i=0;i<f.n;i++){if(!f.on[i])continue;const id=f.parts[f.part[i]].id,x=f.rows[i*12],y=f.rows[i*12+1],z=f.rows[i*12+2];o.n++;const at=[id,+x.toFixed(1),+z.toFixed(1)];
      if(HUNG.test(id))continue;const h=Roads.surfaceH(x,z);if(FLAT.test(id)){if(Math.abs(y-h)>.12)o.bad.air.push([...at,+(y-h).toFixed(2)]);continue;}
      if(__g.buildingAt(x,z,0))o.bad.building.push(at);if(!ONROAD.test(id)&&Roads.isRoad(x,z))o.bad.road.push(at);if(Roads.isCrosswalk(x,z))o.bad.cross.push(at);if(y>h+.3||y<h-.9)o.bad.air.push([...at,+(y-h).toFixed(2)]);
      if(window.GatePlaza?.onPaving?.(x,z,0))o.bad.pad.push(at);}
    // 옛 데칼(맨홀, 빗물받이)이 남았는가
    const g=Roads.root.children.find(c=>c.name==="roads-decal")?.geometry;let left=0;if(g){const ix=g.index.array,uv=g.attributes.uv.array;for(let t=0;t<ix.length;t+=3)if(ix[t]!==ix[t+1]&&(uv[ix[t]*2]+uv[ix[t+1]*2]+uv[ix[t+2]*2])/3<.5&&(uv[ix[t]*2+1]+uv[ix[t+1]*2+1]+uv[ix[t+2]*2+1])/3<.5)left++;}o.decals=left;
    return o;});
  console.log(JSON.stringify({stats:r.stats,kit:r.kit}));
  ok(!r.off&&!r.error&&r.ready&&r.done,`준비 ${r.ready} 끝 ${r.done} ${r.error||''}`);ok(!Object.keys(r.stats||{}).some(k=>/^error/.test(k)),'단계 오류 없음');
  ok(r.n>1500,'놓은 부품 '+r.n);for(const k in r.bad)ok(r.bad[k].length<=(k==='air'?r.n*.005:0),`${{road:'차도 위',building:'건물 안',cross:'횡단보도 위',air:'뜨거나 묻힘',pad:'정문 광장 위'}[k]} ${r.bad[k].length} ${JSON.stringify(r.bad[k].slice(0,6))}`);
  ok(r.decals===0,'남은 옛 맨홀과 빗물받이 그림 '+r.decals);
  // 비용: 정문 안, 행정관 앞, 공대 입구에서 두 묶음을 켜고 끈 차이
  const cost=await p.evaluate(async()=>{const g=__g,cam=g.camera,I=g.renderer.info,M=["street","street-util"].map(n=>Kit.families[n].mesh),out=[];
    for(const [x,z,lx,lz] of [[-196,-352,-170,-250],[-60,70,-120,130],[-104,700,-96,800]]){const y=Roads.surfaceH(x,z)+1.7;Object.assign(g.P,{x,z,route:[],mt:null});await new Promise(k=>setTimeout(k,1500));cam.position.set(x,y,z);cam.lookAt(lx,y,lz);cam.updateMatrixWorld(true);
      const m=v=>{M.forEach(o=>o.visible=v);const k=I.autoReset;I.autoReset=false;I.reset();g.renderer.shadowMap.needsUpdate=true;window.__rr.call(g.renderer,g.scene,cam);const q=[I.render.calls,I.render.triangles];I.autoReset=k;return q;};const a=m(false),c=m(true);out.push([c[0]-a[0],c[1]-a[1],a[0],a[1]]);}return out;});
  console.log('늘어난 호출, 삼각형, 바탕',JSON.stringify(cost));ok(cost.every(c=>c[0]<=4&&c[1]<=(low?60000:220000)),'그리기 비용');
  ok(!errs.length,'오류 없음 '+errs.slice(0,3).join(' | '));
  if(process.env.SHOT)await p.screenshot({path:path.join(out,'kit-street.png')});await b.close();process.exit(bad?1:0);})();

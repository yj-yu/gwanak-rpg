// 바위, 관목, 풀 부품(kit-nature.js) 점검: node tests/run.js tests/kit-naturetest.js <출력폴더>   (GFX=low 로 휴대폰 품질, SHOT=1 이면 화면도 저장)
// 부품 받기, 옛 관목과 바위 갈아 끼우기, 숲 바닥과 잔디 심기, 차도와 건물과 길을 비켜 가는지, 땅에 붙었는지, 계절 바꾸기, 보이는 개수와 삼각형을 본다
const {chromium}=require('playwright'),path=require('path');
(async()=>{const url=process.argv[2],out=process.argv[3]||'.',low=process.env.GFX==='low';let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++;};
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:low?{width:412,height:840}:{width:1280,height:800}});/* 좁은 화면은 휴대폰으로 친다 */const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/\[KitNature\]|^Kit|\[dress\]|WebGLProgram/i.test(m.text())&&m.type()!=='log')errs.push(m.text().slice(0,300));});
  await p.goto(url+'?server=off&tut=0&mode=single&role=student&gfx='+(low?'low':'high'));await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:400000});
  // 소프트웨어 그리기가 느려 준비하는 동안은 거의 그리지 않는다
  await p.evaluate(()=>{const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});
  await p.waitForFunction(()=>window.Roads?.ready&&window.KitNature&&(KitNature.live||KitNature.off)&&window.CampusDressing&&CampusDressing.ready,null,{timeout:600000});ok(await p.evaluate(()=>KitNature.live&&!KitNature.error),'준비');ok(await p.evaluate(()=>KitNature.stats().low)===low,'품질 단계 '+(low?'낮음':'높음'));
  // 자리로 옮기고 밀린 일을 다 시킨다
  const go=(x,z,yaw)=>p.evaluate(async([x,z,yaw])=>{const g=__g;Object.assign(g.P,{x,z,route:[],mt:null});const y=Roads.surfaceH(x,z)+1.6,at=[x+20*Math.sin(yaw),Roads.surfaceH(x+20*Math.sin(yaw),z-20*Math.cos(yaw))+1,z-20*Math.cos(yaw)];window.__eye={eye:[x,y,z],lookAt:at,fov:60,aspect:4/3};
    if(window.FieldLink&&!window.__fl){window.__fl=1;Object.defineProperty(FieldLink,'view',{get:()=>window.__eye});}
    const D=window.CampusDressing;for(let i=0,calm=0;i<60&&calm<3;i++){await new Promise(r=>setTimeout(r,350));const f=KitNature.flush(60000);calm=!f.left&&(!D||D.off||D.ready&&D.zones.every(z=>z.state!=='load'))?calm+1:0;}
    const cam=g.camera;Object.assign(cam,{fov:60,aspect:4/3});cam.position.set(x,y,z);cam.up.set(0,1,0);cam.lookAt(...at);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    const I=g.renderer.info,k=I.autoReset,one=()=>{I.autoReset=false;I.reset();g.renderer.shadowMap.needsUpdate=true;window.__rr.call(g.renderer,g.scene,cam);const q=[I.render.calls,I.render.triangles];I.autoReset=k;return q;},M=['green','nature'].map(n=>Kit.families[n].mesh);one();const on=one(),F=Kit.stats().families;for(const m of M)m.visible=false;const off=one();for(const m of M)m.visible=true;
    const o={cost:[on[0]-off[0],on[1]-off[1]],seen:F.green.main[1]+F.nature.main[1],tris:F.green.main[2]+F.nature.main[2],placed:F.green.placed+F.nature.placed,road:0,bld:0,air:0,n:0,kinds:{},stats:KitNature.stats(),error:KitNature.error||null};
    const small=/^(fern|leaf-pile|twigs|clover|dandelion|turf|meadow|weed|stone|stream-c|pebbles|sasa|kudzu|branch|log|stump)/;
    for(const n of ['green','nature']){const f=Kit.families[n];for(let i=0;i<f.n;i++){if(!f.on[i])continue;const id=f.parts[f.part[i]].id,X=f.rows[i*12],Y=f.rows[i*12+1],Z=f.rows[i*12+2];o.kinds[id]=(o.kinds[id]||0)+1;if(!small.test(id)||Math.hypot(X-x,Z-z)>200)continue;o.n++;if(Roads.isRoad(X,Z)||Roads.isCrosswalk(X,Z))o.road++;if(g.buildingAt(X,Z,0))o.bld++;const h=Roads.groundHeight(X,Z);if(Y>h+.4||Y<h-1)o.air++;}}
    return o;},[x,z,yaw]);
  const show=async n=>{if(process.env.SHOT){const d=await p.evaluate(()=>{const g=__g;window.__rr.call(g.renderer,g.scene,g.camera);return g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];});require('fs').writeFileSync(path.join(out,'kit-nature-'+n+'.jpg'),Buffer.from(d,'base64'));}};
  const cap=low?5000:20000;const judge=(o,n)=>{console.log(n,JSON.stringify({...o,kinds:undefined,stats:undefined}),JSON.stringify(o.kinds));ok(!o.error,n+' 오류 없음 '+(o.error||''));ok(o.n>(low?40:250)&&!o.road&&!o.bld&&!o.air,`${n} 심은 것 ${o.n}, 차도 위 ${o.road}, 건물 안 ${o.bld}, 뜨거나 묻힘 ${o.air}`);ok(o.seen<=cap&&o.tris<=(low?90000:320000)&&o.cost[0]<=6+80,`${n} 보이는 것 ${o.seen}개, 삼각형 ${o.tris}, 늘어난 호출 ${o.cost[0]}`);};
  // 봄, 관악산 자락 보행로
  await p.evaluate(()=>{document.body.dataset.season='spring';});const a=await go(205,1000,2.8);judge(a,'숲');ok((a.kinds['leaf-pile']||0)>20&&(a.kinds['twigs']||0)>5,'낙엽과 잔가지');await show('forest');
  const m=await go(-40,160,0);judge(m,'잔디');ok(m.stats.adopted>100,'갈아 끼운 것 '+m.stats.adopted);const hg=Object.entries(m.kinds).filter(([k])=>/^hedge/.test(k)).reduce((a,[,v])=>a+v,0);ok(hg>20&&(m.kinds.azalea||0)+(m.kinds['azalea-bloom']||0)>50,'단장의 생울타리 '+hg);await show('lawn');
  const hid=await p.evaluate(()=>{let h=0,s=0;__g.scene.traverse(o=>{if(!o.isInstancedMesh)return;if(o.userData.kitNature){h++;if(o.layers.mask)s++;}});return [h,s];});ok(hid[0]>3&&!hid[1],`옛 메시 ${hid[0]}개를 껐다`);
  // 계절: 가을에는 봄꽃이 없고, 겨울에는 앙상한 덤불이 나온다
  await p.evaluate(()=>{document.body.dataset.season='autumn';});const f=await go(205,1000,2.8);judge(f,'가을 숲');ok(f.stats.season===2&&!f.kinds['azalea-bloom'],'가을에 철쭉꽃 없음');await show('autumn');
  await p.evaluate(()=>{document.body.dataset.season='winter';});const w=await go(205,1000,2.8);judge(w,'겨울 숲');ok(w.stats.season===3&&(w.kinds['shrub-bare']||0)>5&&!w.kinds.weed,'겨울 덤불 '+(w.kinds['shrub-bare']||0));
  ok(!errs.length,'콘솔 오류 없음 '+errs.slice(0,3).join(' | '));await b.close();process.exit(bad?1:0);})();

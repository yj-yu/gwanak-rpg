// 고양이 역할을 골랐는데 사람 모델이 나오던 버그 회귀 테스트 (BUG-001)
// 사용: node tests/run.js tests/cattest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i)]);
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const look=p=>p.evaluate(()=>{const o=__g.P.obj;const m=o.userData.model;let h=0;if(m){const T=THREE;const bb=new T.Box3().setFromObject(m);h=+(bb.max.y-bb.min.y).toFixed(2);}
  return {role:__rpg.role,kind:o.userData.kind,scale:o.scale.x,h,assets:window.ASSETS&&ASSETS.stats.player};});
(async()=>{const b=await chromium.launch({args:ARGS});try{
  const ctx=await b.newContext({viewport:{width:1100,height:700}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.RPG&&window.RPG._&&window.ASSETS&&window.ASSETS.ready&&document.querySelector('#loading')?.hidden&&window.RPGSave&&window.Landmarks?.ready,null,{timeout:360000});await p.waitForTimeout(800);
  await p.evaluate(()=>{const b=document.querySelector('#roleGrid button[data-role=cat]');if(b)b.click();else RPG._.startRole('cat');}); // 고양이는 히든 신분이라 첫 화면에 없을 수 있다
  await p.waitForTimeout(2500); // 1초마다 도는 역할 감지 루프가 몸을 되돌리지 않는지 두 번 이상 기다린다
  const cat=await look(p);
  ok('고양이 역할 → 고양이 모델',cat.kind==='cat'&&cat.assets==='cat',cat);
  ok('고양이 크기: 사람보다 작다',cat.h>0.3&&cat.h<1.2,cat);
  await p.evaluate(()=>__g.closeCard());
  await p.waitForFunction(()=>__g.scene.getObjectByName('lm-jaha')?.children.some(o=>o.userData.lm),null,{timeout:120000});
  const view=await p.evaluate(async()=>{
    for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
    const {scene,camera,P,D}=__g,trees=[];
    scene.getObjectByName('lm-jaha').traverseVisible(o=>{if(o.isMesh&&o.userData.lm)trees.push(o);});
    const target=new THREE.Box3().setFromObject(P.obj.userData.model).getCenter(new THREE.Vector3());
    const ray=new THREE.Raycaster(camera.position,target.clone().sub(camera.position).normalize(),camera.near,target.distanceTo(camera.position)-.15);
    const [x,z]=D.a.find(a=>a.n==='자하연').p[0];
    const next=__g.standingHeight(x-Math.sin(__g.camYaw)*8,z-Math.cos(__g.camYaw)*8);
    return {trees:trees.length,hits:ray.intersectObjects(trees,false).length,atPond:x===P.x&&z===P.z,
      zoom:__g.camDist,ahead:next-Jahayeon.waterY};
  });
  ok('자하연 시작 위치, 나무에 가리지 않는 고양이',view.atPond&&view.trees>0&&!view.hits,view);
  await p.screenshot({path:OUT+'/cat_player.png'});
  ok('앞으로 걸으면 물가 데크로 연결',view.ahead>.28&&view.ahead<.6,view);
  // 다른 장소에서 이어 할 때는 자하연의 첫 시점이 끼어들면 안 된다.
  const loaded=await p.evaluate(()=>{
    const g=__g,save=RPGSave.collect();
    [save.character.pos.x,save.character.pos.z]=g.GATE;
    g.camYaw=.95;g.camPitch=.36;
    return RPGSave.apply(save)&&g.P.x===g.GATE[0]&&g.P.z===g.GATE[1]&&g.camYaw===.95&&g.camPitch===.36&&__rpg.role==='cat';
  });
  ok('다른 위치의 고양이 저장 불러오기와 시점 유지',loaded);
  // 고양이 → 학생으로 바꿔도 거인이 되지 않는다
  await p.evaluate(()=>RPG._.startRole('student'));await p.waitForTimeout(1500);
  const st=await look(p);
  ok('고양이 → 학생 전환: 사람 모델, 보통 크기',st.kind==='fresh'&&st.scale===1&&st.h>1.2&&st.h<2.6,st);
  ok('페이지 오류 없음',errs.length===0,errs.slice(0,3));
}catch(e){ok('실행',false,String(e).slice(0,300));}finally{await b.close();
  for(const r of results)console.log(r.join(' | '));process.exit(results.some(r=>r[0]==='FAIL')?1:0);}})();

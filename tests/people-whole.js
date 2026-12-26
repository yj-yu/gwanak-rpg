/* 사람이 온전히 그려지는지: node tests/run.js tests/people-whole.js <출력폴더>
   - 묶어 그리는 옷(npc-outfit)이 몸과 같은 자리에 그려지는 고리를 가졌는지(없으면 바지와 신발이 세계 원점에 그려져 사람이 투명해 보인다)
   - 머리카락, 얼굴, 가방을 정문 광장 정리(gate-plaza.js) 같은 다른 모듈이 숨기지 않았는지 */
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
  const ok=(n,c)=>{console.log((c?'통과 ':'실패 ')+n);if(!c)bad=1;};
  try{const p=await b.newPage({viewport:{width:480,height:320}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(URL+'?server=off&gfx=low',{waitUntil:'commit'});
    await p.waitForFunction(()=>window.__g&&window.CampusAvatar?.attached&&window.GatePlaza?.ready!==false,null,{timeout:240000});
    await p.waitForFunction(()=>{let n=0;__g.scene.traverse(o=>{if(o.name==='npc-outfit')n++;});return n>2;},null,{timeout:200000,polling:1000}).catch(()=>{});
    await p.waitForTimeout(12000);// 정문 광장 정리는 같은 자리에 두 번 보여야 숨기므로 그만큼 기다린다
    const r=await p.evaluate(()=>{const o={people:0,outfits:0,bare:[],gone:[]};__g.scene.traverse(q=>{
      if(q.name!=='koop-person'&&q.name!=='koop-player')return;o.people++;q.traverse(m=>{if(m.userData.gplazaHidden)o.gone.push(m.name);if(m.name==='npc-outfit')o.outfits++;
        if(m.isSkinnedMesh&&m.visible&&m.skeleton.update.name==='uploadPose'&&m.onBeforeRender.name!=='drawPose')o.bare.push(m.name);});});return o;});
    console.log(JSON.stringify(r));ok('사람과 묶은 옷이 있다',r.people>0&&r.outfits>0);ok('뼈 원점을 되돌리는 고리가 모든 옷에 있다',r.bare.length===0);ok('숨겨진 머리카락, 얼굴, 가방이 없다',r.gone.length===0);ok('오류 없음',!errs.length);if(errs.length)console.log(errs.slice(0,3));
    await p.screenshot({path:OUT+'/people.png'});
  }catch(e){console.log('실패',String(e).slice(0,300));bad=1;}await b.close();process.exit(bad);})();

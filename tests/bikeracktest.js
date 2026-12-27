// 자전거 거치대와 공유 탈것 주차구역(bike-rack.js) 브라우저 스모크 테스트
// 사용: flock /tmp/pw.lock node tests/run.js tests/bikeracktest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?server=off&title=1";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    let loads=0;p.on("framenavigated",f=>{if(f===p.mainFrame())loads++;});
    const timeout=Number(process.env.BOOT_TIMEOUT)||300000;
    await p.goto(URL,{waitUntil:"commit"});
    await p.locator("#gm-title [data-a=new]").click({timeout});
    await p.locator("#roleGrid [data-role=student]").click({timeout});
    await p.waitForFunction(()=>window.__g&&window.BikeRack&&BikeRack.ready&&window.__rpg&&__rpg.started&&__rpg.role==="student",null,{timeout});
    await p.waitForTimeout(600);
    await p.evaluate(()=>__g.closeCard());

    const d=await p.evaluate(()=>{
      const S=BikeRack.spots();
      const kinds={};for(const s of S)kinds[s.k]=(kinds[s.k]||0)+1;
      const bad=S.filter(s=>!isFinite(s.x)||!isFinite(s.z)||!s.k);
      const paint=__g.scene.getObjectByName("bikeRackPaint");
      // 실제 거치대 한 곳 옆에 서면 주차 가능, 멀리 떨어지면 불가
      const a=S.find(s=>s.k==="pm")||S[0];
      return {n:S.length,kinds,bad:bad.length,
        paint:!!paint,instances:paint?paint.count:0,
        near:BikeRack.inZone(a.x+2,a.z+2),
        far:BikeRack.inZone(a.x+800,a.z+800),
        nearestOk:!!(BikeRack.nearest(a.x,a.z)||{}).spot};
    });
    ok("주차 지점을 모두 읽었다(80곳 이상)",d.n>=80,d);
    ok("자전거 거치대와 킥보드 주차구역이 모두 있다",d.kinds.rack>=40&&d.kinds.pm>=25,d.kinds);
    ok("좌표와 종류가 빠진 항목이 없다",d.bad===0,d.bad);
    ok("바닥 표시 InstancedMesh 하나로 전부 그린다",d.paint&&d.instances===d.n,d);
    ok("구역 안팎 판정이 맞다",d.near===true&&d.far===false&&d.nearestOk,d);

    // 주차 지점은 캠퍼스에 고루 퍼져 있어야 한다(한 덩어리로 몰려 있으면 자료가 잘못된 것)
    const spread=await p.evaluate(()=>{
      const S=BikeRack.spots().filter(s=>s.k!=="rental");
      const xs=S.map(s=>s.x),zs=S.map(s=>s.z);
      // 캠퍼스 주요 구역마다 하나씩은 있어야 한다
      const has=(x,z,r)=>S.some(s=>Math.hypot(s.x-x,s.z-z)<r);
      return {w:Math.max(...xs)-Math.min(...xs),h:Math.max(...zs)-Math.min(...zs),
        eng:has(60,700,260),      // 공대
        dorm:has(630,60,260),     // 관악학생생활관
        lib:has(122,257,260),     // 중앙도서관
        named:S.filter(s=>s.n).length,en:S.filter(s=>s.en).length};
    });
    ok("캠퍼스 전역에 퍼져 있다",spread.w>600&&spread.h>900,spread);
    ok("공대, 기숙사, 중앙도서관 쪽에 모두 있다",spread.eng&&spread.dorm&&spread.lib,spread);
    ok("대부분 이름과 영문 이름이 있다",spread.named>=70&&spread.en>=70,spread);

    // 거치대 옆으로 가면 실제 거치대와 자전거가 놓인다
    const pr=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const far=BikeRack.props();
      const S=BikeRack.spots().filter(s=>s.k==="rack");
      let best=S[0],bc=0;
      for(const s of S){const c=S.filter(q=>Math.hypot(q.x-s.x,q.z-s.z)<120).length;if(c>bc){bc=c;best=s;}}
      window.Move.tp(best.x+4,best.z+4);
      for(let i=0;i<40;i++){await sleep(250);if(BikeRack.props().rack>0)break;}
      const near=BikeRack.props();
      const batches=__g.scene.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("bikeRack:"));
      const names=[["props","bike_rack"],["cycle"],["ebike"],["share"]].map(keys=>
        batches.filter(o=>keys.some(k=>o.name==="bikeRack:"+k)).length);
      return {far,near,names,at:best.n};
    });
    ok("거치대 옆에 가면 거치대와 자전거가 놓인다",pr.near.rack>0&&pr.near.bike>=pr.near.rack*2,pr);
    // 부품 상자로 그릴 때(kit-yard.js)는 묶음 하나가 모두 그리므로 통 이름과 개수 제한이 없다
    ok("소품은 종류마다 인스턴스 하나로만 그린다",pr.near.kit?pr.names.every(n=>n===0):pr.names.every(n=>n===1)&&pr.near.rack<=16&&pr.near.bike<=40&&pr.near.ebike<=20&&pr.near.share<=20,pr);

    // 공유 전기자전거: 주차구역에 세워져 있고, 탈 수 있고, 요금이 킥보드와 다르다
    // B 는 가장 가까운 탈것을 빌린다. 원하는 종류 옆에 서는 도우미
    await p.evaluate(()=>{
      // 그 자리에 놓인 그 종류의 좌표를 찾는다
      window.__findVeh=(sp,kind)=>{
        for(let a=0;a<360;a+=10)for(const r of [0.3,1,1.8,2.6,3.4]){
          const c=window.BikeRack.closest(sp.x+Math.cos(a*Math.PI/180)*r,sp.z+Math.sin(a*Math.PI/180)*r);
          if(c&&c.id===sp.id&&c.kind===kind)return c;}
        return null;};
      // 그 탈것 앞에 서서 바라본다(B 는 바라보는 것을 빌린다)
      window.__standBy=async kind=>{
        const sleep=ms=>new Promise(r=>setTimeout(r,ms));
        const B=window.BikeRack,M=window.Move;
        try{M.scooter(false,true);}catch(_){}
        await sleep(250);
        const sp=B.spots().find(s=>(B.stock(s)[kind]||0)>0);
        if(!sp)return null;
        M.tp(sp.x,sp.z);await sleep(1300);
        const t=window.__findVeh(sp,kind);
        if(!t)return null;
        __g.P.x=t.x+1.2;__g.P.z=t.z;
        __g.P.yaw=Math.atan2(t.x-__g.P.x,t.z-__g.P.z);
        await sleep(700);
        return B.front();};});

    const Move_up_share=await p.evaluate(()=>window.Move.VEH.share.up);
    const eb=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const Z=BikeRack.spots().filter(s=>s.k==="pm");
      let best=Z[0],bc=0;
      for(const s of Z){const c=Z.filter(q=>Math.hypot(q.x-s.x,q.z-s.z)<120).length;if(c>bc){bc=c;best=s;}}
      window.Move.tp(best.x+4,best.z+4);
      for(let i=0;i<40;i++){await sleep(250);if(BikeRack.props().ebike>0)break;}
      const parked=BikeRack.props().ebike;
      const V=window.Move.VEH.ebike;
      await window.__standBy("ebike");
      const pay0=__g.P.pay;
      const got=window.Move.ride(true);
      const st=window.Move.scooterState();
      window.Move.ride(false);
      return {parked,spec:V&&{share:V.share,mult:V.mult,up:V.up},got,kind:st.kind,
        unlock:st.cost.unlock,battery:Math.round(st.minsLeft),spent:pay0-__g.P.pay,
        mesh:!!BikeRack.props().kit||!!__g.scene.getObjectByName("bikeRack:ebike")};
    });
    ok("주차구역에 공유 전기자전거가 세워져 있다",eb.parked>0&&eb.mesh,eb);
    ok("전기자전거는 공유 탈것이고 언덕에 강하다",eb.spec&&eb.spec.share===true&&eb.spec.mult>3&&eb.spec.up<Move_up_share,eb);
    ok("전기자전거를 탈 수 있고 요금이 따로 매겨진다",eb.got===true&&eb.kind==="ebike"&&eb.unlock===600&&eb.battery===25,eb);

    // 탈 때 자세: 걷기 애니메이션이 아니라 페달, 발판 자세 (아바타 모델이 있을 때만 검사)
    const pose=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const rig=()=>{try{return __g.P.obj.userData.model.userData.rig;}catch(_){return null;}};
      if(!rig())return {skip:"아바타 모델 없음(NO_ASSETS)"};
      // 느린 기기에서 두 타이머가 같은 프레임을 보면 직전 자세도 안정된 것처럼 보인다.
      const rendered=async()=>{
        const frame=()=>__g.renderer.info.render.frame;
        let last=frame(),changes=0;
        const until=performance.now()+90000;
        while(changes<2){
          if(performance.now()>until)throw Error("ride pose did not render");
          await new Promise(requestAnimationFrame);
          const n=frame();if(n!==last){last=n;changes++;}
        }
      };
      const read=async k=>{await window.__standBy(k);
        const got=window.Move.ride(true);
        await rendered();
        const r=rig(),st=window.Move.scooterState();
        const v={got,kind:window.Move.S.vehicle,riding:st.riding,pay:__g.P.pay,
          lL:+r.lL.rotation.x.toFixed(3),lR:+r.lR.rotation.x.toFixed(3),aL:+r.aL.rotation.x.toFixed(3)};
        try{window.Move.scooter(false,true);}catch(_){}await sleep(500);return v;};
      const kick=await read("share"),bike=await read("ebike");
      await rendered();
      // 내린 뒤 걷기 애니메이션이 잦아들 때까지 가만히 둔다
      for(let i=0;i<20;i++){await sleep(250);const r1=rig();if(Math.abs(r1.lL.rotation.x)<0.05)break;}
      const r0=rig();
      return {kick,bike,off:{lL:r0.lL.rotation.x,lR:r0.lR.rotation.x}};
    });
    ok("탈 때는 걷기 동작 대신 발판, 페달 자세를 쓴다",
      !!pose.skip||(pose.kick.got&&pose.kick.riding&&pose.bike.got&&pose.bike.riding&&pose.kick.kind==="share"&&Math.abs(pose.kick.lL+0.26)<0.01&&Math.abs(pose.kick.lR-0.16)<0.01
        &&pose.bike.kind==="ebike"&&Math.abs((pose.bike.lL+pose.bike.lR)/2+0.5)<0.01
        &&Math.abs(pose.off.lL)<0.05),pose);

    // 주차구역 규칙: 구역에서만 빌리고 구역에서만 반납한다
    const rule=await p.evaluate(()=>{
      const a=BikeRack.spots().find(s=>s.k==="pm");
      const far=BikeRack.gate("start",a.x+500,a.z+500,"ebike");
      const near=BikeRack.gate("start",a.x+2,a.z+2,"ebike");
      const mine=BikeRack.gate("start",a.x+500,a.z+500,"bike");
      const e1=BikeRack.gate("end",a.x+500,a.z+500,"ebike");
      const e2=BikeRack.gate("end",a.x+500,a.z+500,"ebike");
      const ok=BikeRack.gate("end",a.x+2,a.z+2,"ebike");
      return {far:typeof far==="string",near:near===null,mine:mine===null,e1:typeof e1==="string",e2:e2===null,ok:ok===null,msg:far};
    });
    ok("공유 탈것은 주차구역에서만 빌린다",rule.far&&rule.near&&rule.mine,rule);
    ok("구역 밖 반납은 한 번 막고 두 번째에 견인으로 넘어간다",rule.e1&&rule.e2&&rule.ok,rule);

    // 거치대 앞에서는 내 자전거를 꺼내 타고, 🛴 버튼이 자리에 따라 바뀐다
    const spot=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const M=window.Move,B=window.BikeRack;
      const btn=()=>{const b=document.getElementById("hx-scoot");
        return b?{ico:b.firstChild.textContent,tip:b.querySelector(".tip").textContent}:null;};
      M.ride(false);M.ride(false);await sleep(300);
      const rack=B.spots().find(s=>s.k==="rack"&&!B.inZone(s.x,s.z,"pm"));
      const pm=B.spots().find(s=>s.k==="pm");
      if(!rack||!pm)return {skip:"거치대나 주차구역이 없음"};
      M.set("vehicle","share");M.tp(rack.x+1,rack.z+1);await sleep(1400);
      // 버튼은 0.7초마다 바뀌고 소품은 순간이동 뒤 몇 프레임 지나야 놓인다. 느린 환경(초당 2프레임쯤)에서는 8초까지 기다려 본다
      for(let i=0;i<16;i++){const q=btn();if(!q||/빌리기|Rent/.test(q.tip))break;await sleep(500);}
      const atRack=B.offer(__g.P.x,__g.P.z),rackBtn=btn();
      const got=M.ride(true);await sleep(500);
      const kind=M.S.vehicle;
      M.ride(false);await sleep(400);
      return {atRack,rackBtn,got,kind,hasBtn:!!rackBtn};
    });
    ok("거치대 앞에서 B를 누르면 공유 자전거를 빌린다",
      !!spot.skip||(spot.atRack&&spot.atRack.kind==="cycle"&&spot.got===true&&spot.kind==="cycle"),spot);
    ok("버튼이 내 앞에 선 탈것을 보여 준다",
      !!spot.skip||!spot.hasBtn||(spot.rackBtn.ico==="🚲"&&/빌리기|Rent/.test(spot.rackBtn.tip)),spot);

    // 같은 주차구역에서도 킥보드 옆이면 킥보드, 전기자전거 옆이면 전기자전거
    const pick=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const B=window.BikeRack,M=window.Move;
      const btn=()=>{const b=document.getElementById("hx-scoot");
        return b?{ico:b.firstChild.textContent,tip:b.querySelector(".tip").textContent}:null;};
      const sp=B.spots().filter(s=>s.k==="pm").find(s=>{const t=B.stock(s);return t.share>0&&t.ebike>0;});
      if(!sp)return {skip:"킥보드와 전기자전거가 같이 선 자리가 없음"};
      M.set("vehicle","share");M.tp(sp.x,sp.z);await sleep(1500);
      const out={};
      for(const k of ["share","ebike"]){
        const t=window.__findVeh(sp,k);
        if(!t){out[k]={kind:null,btn:null};continue;}
        __g.P.x=t.x+1.5;__g.P.z=t.z;__g.P.yaw=Math.atan2(t.x-__g.P.x,t.z-__g.P.z);
        await sleep(900);
        const o=B.front();out[k]={kind:o&&o.kind,btn:btn()};
      }
      return out;
    });
    ok("한 주차구역에서도 바로 앞에 선 탈것을 빌린다",
      !!pick.skip||(pick.share.kind==="share"&&pick.ebike.kind==="ebike"
        &&pick.share.btn.ico==="🛴"&&pick.ebike.btn.ico==="🚴"),pick);

    // 구역 밖에서는 내릴 수도 없다: 탈것을 바꿔서 빠져나가지 못하고, 두고 가면 견인료를 낸다
    const away=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const M=window.Move,a=BikeRack.spots().find(s=>s.k==="pm");
      await window.__standBy("ebike");
      const got=M.ride(true);await sleep(400);
      let out=null;
      for(const d of [[300,300],[-300,300],[300,-300],[-300,-300],[500,0],[0,500]]){
        const x=a.x+d[0],z=a.z+d[1];if(!BikeRack.inZone(x,z)){out=[x,z];break;}}
      if(!out)return {skip:"구역 밖 자리를 못 찾음"};
      __g.P.x=out[0];__g.P.z=out[1];await sleep(400);
      const was=M.S.vehicle;                                   // 빌린 탈것
      const pay0=__g.P.pay;
      M.set("vehicle","bike");                                 // 1) 바꿔서 빠져나가기
      const kept=M.S.vehicle===was&&!!M.scooterState().riding;
      const freeSoFar=pay0-__g.P.pay;
      const down=M.ride(false);await sleep(400);               // 2) 한 번 더 누르면 견인
      return {got,kept,freeSoFar,down,fee:pay0-__g.P.pay,riding:!!M.scooterState().riding,FEE:BikeRack.FEE};
    });
    ok("구역 밖에서는 탈것을 바꿔서 공짜로 내릴 수 없다",
      !!away.skip||(away.got===true&&away.kept===true&&away.freeSoFar===0),away);
    ok("구역 밖에 두고 가면 견인료를 낸다",
      !!away.skip||(away.down===false&&!away.riding&&away.fee>=away.FEE),away);

    // 쓰러져서 억지로 내릴 때도 견인료가 걸린다(vitals.js 가 쓰는 길)
    const forced=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const M=window.Move,a=BikeRack.spots().find(s=>s.k==="pm");
      await window.__standBy("ebike");
      const got=M.ride(true);await sleep(400);
      let out=null;
      for(const d of [[300,300],[-300,300],[300,-300],[-300,-300],[500,0],[0,500]]){
        const x=a.x+d[0],z=a.z+d[1];if(!BikeRack.inZone(x,z)){out=[x,z];break;}}
      if(!out)return {skip:"구역 밖 자리를 못 찾음"};
      __g.P.x=out[0];__g.P.z=out[1];await sleep(400);
      const pay0=__g.P.pay;
      M.scooter(false,true);await sleep(400);                  // 묻지 않고 내린다
      return {got,riding:!!M.scooterState().riding,fee:pay0-__g.P.pay,FEE:BikeRack.FEE};
    });
    ok("묻지 않고 내려도 견인료는 그대로 낸다",
      !!forced.skip||(forced.got===true&&!forced.riding&&forced.fee>=forced.FEE),forced);

    // 빌리면 그 자리에 세워 둔 전기자전거가 한 대 줄어든다
    const vanish=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const Z=BikeRack.spots().filter(s=>s.k==="pm");
      let best=Z[0],bc=0;
      for(const s of Z){const c=Z.filter(q=>Math.hypot(q.x-s.x,q.z-s.z)<120).length;if(c>bc){bc=c;best=s;}}
      await window.__standBy("ebike");
      // 자리를 옮긴 직후에는 아직 옛 자리의 수가 남아 있다. 두 번 같은 값이 나올 때까지 기다린다
      let before=-1;
      for(let i=0,prev=-2;i<60;i++){await sleep(300);const n=BikeRack.props().ebike;
        if(n>0&&n===prev){before=n;break;}prev=n;}
      window.Move.ride(true);
      await sleep(1800);
      const during=BikeRack.props().ebike;
      window.Move.ride(false);
      await sleep(1800);
      const after=BikeRack.props().ebike;
      return {before,during,after};
    });
    ok("빌리면 세워 둔 것이 한 대 줄고 반납하면 돌아온다",vanish.during===vanish.before-1&&vanish.after===vanish.before,vanish);

    // 큰 지도(M)의 자전거 레이어: 범례 칩이 있고, 껐다 켜면 그림이 달라져야 한다
    const map=await p.evaluate(async()=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      document.getElementById("ui-mapBtn").click();await sleep(700);
      const cv=document.querySelector("#ui-map canvas");
      const chip=document.querySelector('[data-mf="bike"]');
      if(!cv||!chip)return {chip:!!chip,canvas:!!cv};
      // 거치대 테두리 색(킥보드 파랑, 자전거 회청, 따릉이 초록) 픽셀을 센다
      const MK=[[61,123,214],[111,127,138],[46,158,107]];
      const snap=()=>{const d=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data;let n=0;
        for(let i=0;i<d.length;i+=4)for(const m of MK)if(Math.abs(d[i]-m[0])<10&&Math.abs(d[i+1]-m[1])<10&&Math.abs(d[i+2]-m[2])<10){n++;break;}
        return n;};
      const on=snap();
      chip.click();await sleep(700);const off=snap();
      chip.click();await sleep(700);const on2=snap();
      const lab=chip.textContent.trim();
      document.getElementById("ui-mapX").click();
      return {chip:true,canvas:true,on,off,on2,lab,pressed:chip.getAttribute("aria-pressed")};
    });
    ok("지도 범례에 자전거 칩이 있다",map.chip&&/자전거|Bikes/.test(map.lab||""),map);
    ok("지도에 주차 지점 표시가 그려지고 칩으로 끌 수 있다",map.on>300&&map.off<map.on/3&&map.on2>300,map);

    ok("새로고침 없이 1배속 유지",loads===1&&await p.evaluate(()=>__g.speed===1));
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();if(!results.length||!results.every(Boolean))process.exitCode=1;console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();

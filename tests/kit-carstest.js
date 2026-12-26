// 블렌더로 만든 차(fleet-kit.js, kit/cars*.kit.gz): 옛 모양에서 갈아입기, 문, 좌석, 바퀴, 찌그러짐, 멀어지면 한 덩이, 주차 묶음, 빌리고 돌려주기.
// 게임을 띄우지 않고 tests/kitview.html 위에서 본다. 사용: flock /tmp/pw.lock node tests/run.js tests/kit-carstest.js <출력폴더>
const assert=require("node:assert/strict"),fs=require("fs"),path=require("path");const {chromium}=require("playwright");
const OUT=process.argv[3]||".",LOW=!!process.env.LOW;
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:700}}),errors=[];
    page.on("pageerror",e=>errors.push(String(e)));page.on("console",m=>{if(m.type()==="error"||m.type()==="warning"){const t=m.text();if(!/deprecated|GL Driver|favicon|404/.test(t))errors.push(t.slice(0,600));}});
    await page.goto(new URL("tests/kitview.html"+(LOW?"?gfx=low":""),process.argv[2]).href);await page.waitForFunction("window.ready");
    const root=new URL(".",process.argv[2]).href,add=async f=>{await page.addScriptTag({url:root+f});};
    for(const f of ["gltf-loader.js","fleet-specs.js","fleet-roadster.js","fleet-details.js","fleet-police-model.js","fleet-shuttle.js","fleet-generic.js","fleet-models.js","fleet-door-batch.js","fleet-drive-ext.js","campus-cars.js"])await add(f);
    // 부품 상자를 받기 전에 만든 차와 주차장
    await page.evaluate(()=>{
      window.__g={scene:S,camera:C,P:{x:0,z:0},speed:1};C.position.set(0,2,14);C.updateMatrixWorld();
      window.early={};for(const id of ["avante","sonata","shuttle","bongo","g_van","cybertruck"]){const m=early[id]=FleetModels.create(id,undefined,true);S.add(m);FleetModels.occupant(m,1,true);FleetModels.door(m,1,.5);}
      window.poses=[];for(let i=0;i<60;i++)poses.push({x:-90+(i%12)*3+.3*(i%5),y:.2,z:-40-Math.floor(i/12)*9,ry:i%2?0:Math.PI,rx:.02});poses.push({x:-85,y:.2,z:32,ry:.4});// 마지막은 조사 자료의 버스 자리
      window.lot=CampusCars.place(S,poses,true,420);
    });
    const before=await page.evaluate(()=>({old:lot.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("parked-")&&o.name!=="parked-contact").length}));assert.ok(before.old>=3,"옛 주차 묶음이 없다");
    await add("fleet-kit.js");
    assert.equal(await page.evaluate(()=>FleetKit.load()),true,"묶음을 못 받았다");await page.waitForTimeout(700);
    const r=await page.evaluate(async()=>{
      const check=(ok,m)=>{if(!ok)throw Error(m);},near=(a,b,e=1e-4)=>Math.abs(a-b)<e,out={};
      // 1. 이미 나와 있던 차가 갈아입었는지: 연 문, 탄 사람
      for(const [id,m] of Object.entries(early)){
        const kit=id!=="cybertruck";check(!!m.userData.kit===kit,id+" 갈아입기");if(!kit)continue;
        const door=m.getObjectByName(id==="shuttle"?"bus-door-0--1":"door-1"),man=m.getObjectByName("occupant-1");
        check(door&&door.visible&&(Math.abs(door.rotation.y)>.3||door.userData.mode==="slide"),id+" 연 문이 닫혔다");check(man&&near(man.position.z,m.userData.seats[1][2]),id+" 탄 사람 자리");
        FleetModels.door(m,1,0);const lid=m.getObjectByName("closed-doors");check(lid?.visible&&!door.visible,id+" 닫힌 문 묶음");check(m.children.filter(o=>o.name==="body").length===1,id+" 차체가 겹침");
      }
      // 2. 차종마다: 좌석, 문, 발판, 크기, 나눠 쓰는 모양
      for(const id of FleetKit.ids){
        const a=FleetModels.create(id,undefined,true),b=FleetModels.create(id,undefined,true),spec=FleetSpecs[id];S.add(a);
        check(a.getObjectByName("body").geometry===b.getObjectByName("body").geometry,id+" 모양을 나눠 쓰지 않는다");
        const box=new THREE.Box3();a.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.name==="distant")box.setFromBufferAttribute(o.geometry.attributes.position);});const size=box.getSize(new THREE.Vector3());
        check(Math.abs(size.z-spec.length)<.34,id+" 길이 "+size.z.toFixed(2)+" / "+spec.length);check(box.min.y>-.03&&box.min.y<.04,id+" 바닥 "+box.min.y.toFixed(3));out[id]=[+size.x.toFixed(2),+size.y.toFixed(2),+size.z.toFixed(2)];
        for(const d of a.children.filter(o=>/^(bus-)?door-/.test(o.name))){const q=d.geometry.boundingBox,l=q.max.z-q.min.z;check(l>.25&&l<1.75,id+" "+d.name+" 문 조각 길이 "+l.toFixed(2));}
        const seen=new Set();for(let i=0;i<spec.seats;i++){const s=FleetModels.seat(a,i),e=FleetModels.entry(a,i);check(s&&e&&[...s.toArray(),...e.toArray()].every(Number.isFinite),id+" 좌석 "+i);check(Math.abs(s.x)<spec.width/2&&Math.abs(s.z)<spec.length/2,id+" 좌석이 밖 "+i);seen.add(s.toArray().join());FleetModels.door(a,i,1);FleetModels.door(a,i,0);}
        check(seen.size===spec.seats,id+" 좌석이 겹침");
        const c=a.userData.wheelContact;check(c.front>0&&c.rear<0&&c.track>1,id+" 바퀴 자리");
        // 바퀴가 구르고 앞바퀴만 꺾인다
        const rig=FleetDriveExt.wheelRig(a),im=a.children.filter(o=>o.name==="wheels");check(rig&&im.reduce((n,o)=>n+o.count,0)===4,id+" 바퀴 넷");
        const m0=new THREE.Matrix4(),v=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);rig.update(.33*Math.PI/2*(im[0].userData.rig[0][1]/.33),0);im[0].getMatrixAt(0,m0);v.copy(up).transformDirection(m0);check(v.z>.99,id+" 바퀴가 거꾸로 구른다");
        rig.update(0,-.4);const front=im.find(o=>o.userData.rig.some(q=>q[4])),k=front.userData.rig.findIndex(q=>q[4]);front.getMatrixAt(k,m0);v.set(1,0,0).transformDirection(m0);check(Math.abs(v.z)>.3,id+" 앞바퀴가 안 꺾인다");
        const L=FleetKit.lens(a);check(L[0].length===7&&L[1].length===7&&L[0][2]>1.5&&L[1][2]<-1.5,id+" 등 자리");S.remove(a);
      }
      // 3. 멀어지면 한 덩이만 그린다
      const car=FleetModels.create("g_suv",0xe9eae8,true,FleetKit.look("g_suv",3,4));S.add(car);car.position.set(0,0,4);car.updateMatrixWorld(true);FleetKit.levels();
      const drawn=()=>car.children.filter(o=>o.visible&&o.layers.mask&1).map(o=>o.name).sort().join();const n0=drawn();car.position.z=-60;car.updateMatrixWorld(true);FleetKit.levels();const n1=drawn();car.position.z=-160;car.updateMatrixWorld(true);FleetKit.levels();const far=car.getObjectByName("distant").geometry.index.count/3;car.position.z=4;car.updateMatrixWorld(true);FleetKit.levels();
      check(n1==="distant"&&drawn()===n0&&n0.includes("body"),"거리 단계 "+n0+" / "+n1);check(far<760,"먼 단계 삼각형 "+far);S.remove(car);out.near=n0;out.far=far;
      // 4. 주차장: 부품 상자로 옮겨졌는지, 빌리고 돌려주기, 숨기기
      const f=Object.values(Kit.families).filter(f=>f.name.startsWith("cars")),count=()=>f.reduce((n,q)=>{for(let i=0;i<q.n;i++)n+=q.on[i];return n;},0);
      const total=count();check(total>poses.length*6,"주차된 차가 안 놓였다 "+total);check(![...CampusCars.parked(-85,32,3)].length&&f.some(q=>q.idx.has("bus-mid")&&q.part.subarray(0,q.n).includes(q.idx.get("bus-mid"))),"서 있는 버스");check(lot.children.every(o=>!o.isInstancedMesh||o.name==="parked-contact"||o.layers.mask===0),"옛 묶음이 남아 있다");
      const c=[...CampusCars.parked()].find(c=>c.model==="g_sedan"||c.model==="g_large"),mesh=CampusCars.claim(c);check(mesh?.userData.kit&&count()<total-5,"빌린 차가 주차장에 남아 있다");S.add(mesh);
      CampusCars.leave(c,c.x,c.z,c.ry);CampusCars.release(c);check(count()===total,"돌려준 차가 안 돌아왔다 "+count()+" / "+total);
      lot.visible=false;await new Promise(k=>setTimeout(k,500));check(count()===0,"숨긴 주차장이 보인다 "+count());lot.visible=true;await new Promise(k=>setTimeout(k,500));check(count()===total,"다시 안 보인다");
      out.instances=total;for(const m of Object.values(early))S.remove(m);return out;
    });
    // 그림: 주차장과 움직이는 차. 셰이더 오류는 errors 에 잡힌다
    for(const [n,o] of Object.entries({lot:{eye:[-96,3.2,-30],look:[-78,.8,-46]},live:{eye:[7,2.2,9],look:[0,.8,0],live:1},bus:{eye:[-.5,2.4,3.5],look:[7,1.3,-6.5],live:1},night:{eye:[7,2.2,9],look:[0,.8,0],live:1,night:1}})){
      await page.evaluate(async o=>{
        if(o.live&&!window.show){window.show=[["avante",-3,0],["sonata",0,0],["sorento",3,0],["bongo",-6.5,-1],["shuttle",8,-6],["modely",-3,-7],["g_van",0,-7]].map(([id,x,z])=>{const m=FleetModels.create(id,undefined,true);m.position.set(x,0,z);S.add(m);FleetModels.occupant(m,0,true);if(id==="sorento"){for(const i of [0,1,2,3])FleetModels.door(m,i,.9);FleetModels.setActiveLights(m,true);}if(id==="g_van")for(const i of [2,3])FleetModels.door(m,i,1);if(id==="shuttle"){FleetModels.door(m,1,1);FleetModels.door(m,10,1);}m.updateMatrixWorld(true);return m;});ground.position.y=0;}
        C.fov=46;C.updateProjectionMatrix();C.position.set(...o.eye);C.lookAt(...o.look);C.updateMatrixWorld();FleetKit.levels();const s=16;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:1,far:200});sun.shadow.camera.updateProjectionMatrix();sun.target.position.set(...o.look);sun.position.set(o.look[0]+32,46,o.look[2]+40);sun.target.updateMatrixWorld();
        const k=o.night?1:0;sun.intensity=k?.05:3.1;hemi.intensity=k?.1:.55;sky.material.uniforms.k.value=k?.03:1;env();Kit.uniforms.uKitS.value.x=k;FleetModels.setLights(k,k);Kit.eye.copy(C.position);R.render(S,C);R.render(S,C);
      },o);
      await page.screenshot({path:path.join(OUT,"kit-cars-"+n+(LOW?"-low":"")+".jpg"),type:"jpeg",quality:90});
    }
    assert.deepEqual(errors,[]);console.log("PASS 블렌더 차: 갈아입기, 문, 좌석, 바퀴, 거리 단계, 주차 묶음",JSON.stringify(r));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

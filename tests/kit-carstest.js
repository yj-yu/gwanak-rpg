// 블렌더로 만든 차(fleet-kit.js, kit/cars*.kit.gz).
// 1. 브라우저 없이 몇 초: 게임 스크립트를 순서대로 읽고 실제 묶음을 켠 뒤 fleet-handlingtest.js 의 검사 본문(바퀴 닿기, 찌그러짐과 수리, 한 문으로 함께 타기)을 새 모양으로 돌린다.
//    달리다가 갈아입기, 모는 차의 제동등 재질, 등 자리, 나눠 굽기도 본다. node --expose-gc tests/kit-carstest.js --node [low] 로 교체한 도형의 회수까지 확인한다.
// 2. tests/kitview.html 위에서: 갈아입기, 문, 좌석, 바퀴, 멀어지면 한 덩이, 주차 묶음, 빌리고 돌려주기, 그림. 사용: flock /tmp/pw.lock node tests/run.js tests/kit-carstest.js <출력폴더>
const assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const OUT=process.argv[3]||".",LOW=!!process.env.LOW;
async function driveCheck(LOW){
  const ROOT=path.join(__dirname,".."),T=require("../three.min.js"),vm=require("vm");global.window=global;global.THREE=T;global.addEventListener=()=>{};global.innerWidth=1400;global.innerHeight=900;console.warn=()=>{};
  const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==="data"?new Uint8ClampedArray(4*512*512):any(),set:()=>true,apply:any,construct:any});
  const el=()=>({style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},children:[],width:64,height:64,append(){},appendChild(){},remove(){},setAttribute(){},getAttribute:()=>null,addEventListener(){},removeEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getContext:any,toDataURL:()=>""});
  global.document={baseURI:"http://x/index.html",hidden:false,currentScript:null,head:el(),body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
  global.location={search:"?server=off&gfx="+(LOW?"low":"high"),href:"http://x/index.html"};global.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
  global.fetch=async u=>{const f=path.join(ROOT,decodeURIComponent(new URL(String(u),"http://x/").pathname));if(!f.endsWith(".kit.gz"))return {ok:false,status:404};const b=fs.readFileSync(f);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};};
  const load=f=>{document.currentScript={src:"http://x/"+f,getAttribute:()=>null};vm.runInThisContext(fs.readFileSync(path.join(ROOT,f),"utf8"),{filename:f});};
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.5,.1,2000);camera.position.set(0,2,9);camera.updateMatrixWorld();
  const person=()=>{const g=new T.Group(),rig={};g.add(new T.Mesh(new T.BoxGeometry(.4,1.7,.3),new T.MeshBasicMaterial()));for(const k of ["aL","aR","lL","lR"])g.add(rig[k]=new T.Group());Object.assign(g.userData,{model:g,rig});return g;};
  global.__g={scene,camera,speed:1,P:{x:0,z:0,obj:person()},person,hAt:()=>0,standingHeight:()=>0,walkable:()=>true,buildingAt:()=>null,renderer:{domElement:el(),capabilities:{isWebGL2:true},getContext:()=>({getExtension:()=>null,isContextLost:()=>false}),render(){}}};
  global.Roads={ready:true,vehH:()=>0,isRoad:()=>true};global.ASSETS={makePerson:person,forget(){},disposeCharacter(){}};
  const jobs=[],drain=()=>{let n=0;while(jobs.length){if(jobs[0](0))jobs.shift();if(++n>1e5)throw Error("끝나지 않는 일");}return n;};global.BuildQueue={get pending(){return jobs.length;},slices:(name,fn)=>{jobs.push(fn);}};
  for(const f of ["fleet-specs.js","fleet-coast.js","fleet-roadster.js","fleet-details.js","fleet-shuttle.js","fleet-police-model.js","fleet-generic.js","fleet-models.js","campus-cars.js","kit.js","vehicle-pose.js","vehicle-entry.js","fleet-drive-ext.js","vehicles.js"])load(f);
  // 묶음을 받기 전에 이미 달리던 차와 세워만 둔 소품
  const old=Vehicles.sharedModel({model:"avante"}),prop=FleetModels.parked("bongo");scene.add(old);FleetModels.setActiveLights(old,true);const rig=FleetDriveExt.wheelRig(old);rig.update(1,0);FleetModels.door(old,0,.6);const plain=prop.geometry;assert(!old.userData.kit);
  // A moving car keeps its steering handle when the kit replaces the old mesh.
  const retired=(g=>[g,g.attributes.position,g.attributes.normal].map(q=>new WeakRef(q)))(old.getObjectByName("body").geometry);
  for(const f of ["fleet-kit.js","car-lights.js","fleet-door-batch.js"])load(f);// index.html 의 data-idle 순서
  assert.equal(await FleetKit.load(),true,"묶음을 못 받았다");assert.equal(FleetKit.stats().shapes.length,0,"묶음을 받는 순간 한꺼번에 굽는다");
  const steps=drain(),shapes=FleetKit.stats().shapes.length;assert(steps>shapes*20,"굽는 걸음이 크다 "+steps);await FleetShuttle.ready;drain();
  const skin=(m,re)=>m.children.filter(o=>o.isMesh&&re.test(o.name)).map(o=>[].concat(o.material)[0].name);
  assert(old.userData.kit&&prop.geometry!==plain,"갈아입지 않았다");assert(Math.abs(old.getObjectByName("door-0").rotation.y)>.4,"갈아입으며 문이 닫혔다");assert(skin(old,/^(body|door-|wheels)/).every(n=>n==="fleet-kit-driven"),"모는 차 재질");
  const wheel=old.children.find(o=>o.name==="wheels"),was=wheel.instanceMatrix.array.slice();rig.update(.4,.3);assert(was.some((v,i)=>Math.abs(v-wheel.instanceMatrix.array[i])>.01),"갈아입은 뒤 바퀴가 안 돈다");
  FleetModels.setActiveLights(old,false);assert(!skin(old,/./).includes("fleet-kit-driven"),"내린 뒤에도 제동등이 켜진다");scene.remove(old);
  if(global.gc){
    for(let i=0;i<10;i++){await new Promise(done=>setImmediate(done));global.gc();}
    const retained=retired.map(q=>!!q.deref());
    console.log("old wheel buffers after replacement",retained);
    assert.deepEqual(retained,[false,false,false]);
    const prev=wheel.instanceMatrix.version;
    rig.update(.5,-.23);assert(wheel.instanceMatrix.version>prev);
  }
  // fleet-handlingtest.js 의 검사 본문 그대로. 새 모양이 쓰였는지도 센다
  const src=fs.readFileSync(path.join(__dirname,"fleet-handlingtest.js"),"utf8"),open="const rows = await page.evaluate(",a=src.indexOf(open)+open.length,b=src.indexOf(");\n    assert.deepEqual(pageErrors,[]);",a);assert(a>open.length&&b>a,"fleet-handlingtest.js 의 본문을 못 찾았다");
  const real=Vehicles.sharedModel,seen={};Vehicles.sharedModel=c=>{const m=real(c);seen[c.model]=!!m.userData.kit;return m;};const rows=await vm.runInThisContext("("+src.slice(a,b)+")")();Vehicles.sharedModel=real;assert.deepEqual(FleetKit.ids.filter(id=>!seen[id]),[],"옛 모양으로 검사한 차");
  for(const id of FleetKit.ids){
    // 몰다가 부딪히고 고치면 재질과 바퀴가 돌아온다
    const m=real({model:id});scene.add(m);FleetModels.setActiveLights(m,true);const r=FleetDriveExt.wheelRig(m),mats=()=>skin(m,/./).join();r.update(.5,.2);const m0=mats();Vehicles.paintCondition(m,30);FleetModels.door(m,0,.5);FleetModels.door(m,0,0);r.update(.5,-.2);Vehicles.paintCondition(m,100);assert.equal(mats(),m0,id+" 고친 뒤 재질");FleetModels.setActiveLights(m,false);scene.remove(m);
    // 밤 불빛을 놓는 자리(car-lights.js)가 빛나는 앞등과 뒷등 면 안에 있다
    const L=FleetKit.lens(m),v=new T.Vector3();for(const [i,kind,name] of [[0,3,"앞등"],[1,4,"뒷등"]]){
      const box=new T.Box3();for(const o of m.children){const g=o.isMesh&&!o.isInstancedMesh&&o.name!=="distant"&&o.geometry.attributes,q=g?.aSurf;if(q)for(let k=0;k<q.count;k++)if(q.getW(k)===kind&&g.position.getX(k)+o.position.x>.05)box.expandByPoint(v.fromBufferAttribute(g.position,k).add(o.position));}
      if(box.isEmpty()){assert(LOW&&id==="shuttle"&&i===1,id+" "+name+" 빛나는 면이 없다");continue;}// 휴대폰 단계의 버스 뒷등은 색만 있다
      assert(box.distanceToPoint(v.set(Math.abs(L[i][0]+L[i][3])/2,(L[i][1]+L[i][4])/2,(L[i][2]+L[i][5])/2))<.1,id+" "+name+" 자리가 어긋났다");
    }
  }
  console.log("PASS 새 모양으로 운전 검사("+(LOW?"휴대폰 단계":"높음")+"): "+rows.length+"종 가운데 새 모양 "+Object.values(seen).filter(Boolean).length+"종, 본 "+shapes+"개를 "+steps+"걸음에 나눠 구움");
}
if(process.argv.includes("--node")){setTimeout(()=>{console.error("60초 넘김");process.exit(1);},60000);driveCheck(process.argv.includes("low")).then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});}
else (async()=>{
  for(const t of LOW?["low"]:["high","low"])require("child_process").execFileSync(process.execPath,[__filename,"--node",t],{stdio:"inherit"});
  const {chromium}=require("playwright");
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

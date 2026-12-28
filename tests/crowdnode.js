// 캠퍼스 인파(crowd.js) 빠른 검증(브라우저 없이 vm + 진짜 three.min.js): node tests/crowdnode.js
// 시간대 밀도(새벽 < 점심), 행인 생성과 길 따라 걷기, 그리는 수, 분신 원경, 배율(?crowd), 설정 단계, 대사
"use strict";
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=path.resolve(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}else console.log('ok  ',m);};
const {pathToFileURL,fileURLToPath}=require('url');
const base=pathToFileURL(ROOT+'/').href;
// 브라우저의 fetch 대신 저장소 안의 시민 GLB와 동작만 읽는다. 실제 로더와 셰이더 속성을 쓴다.
function asset(url){
  const file=fileURLToPath(url);
  if(!file.startsWith(path.join(ROOT,'avatar-assets','citizens')+path.sep))throw Error(file);
  return fs.readFileSync(file);
}
// The game classifies the device before loading Crowd. A narrow desktop
// window and a touchscreen can have the same CSS width.
const perf=fs.readFileSync(path.join(ROOT,'perf.js'),'utf8');
const start=perf.indexOf("const SMALLWIN="),stop=perf.indexOf("window.__isMobile=MOBILE;",start);
if(start<0||stop<start)throw Error("device check in perf.js");
const device=perf.slice(start,stop+"window.__isMobile=MOBILE;".length);
async function boot(search,width,touch=false){
  const store={};let rafs=[];
  const win={innerWidth:width||1280,innerHeight:760,navigator:{userAgent:'node',webdriver:true},location:{search:search||''},
    localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},
    document:{baseURI:base,getElementById:()=>null,createElement:()=>({}),hidden:false,addEventListener(){}},
    addEventListener(){},dispatchEvent(){},requestAnimationFrame:f=>{rafs.push(f);return 1;},performance:{now:()=>Date.now()},console,setTimeout:(f)=>{f();return 0;},setInterval:()=>0,
    URL,URLSearchParams,ArrayBuffer,TextDecoder,Math,Date,JSON,Float32Array,Uint16Array,Uint32Array,Int32Array,Uint8Array,Array,Object,Map,Set,WeakMap,isFinite,parseFloat,parseInt,String,Number,Symbol,Error,Promise};
  win.screen={width:win.innerWidth,height:win.innerHeight};
  win.matchMedia=q=>({matches:q==='(pointer:coarse)'?touch:q==='(hover:hover) and (pointer:fine)'&&!touch});
  win.window=win;win.self=win;win.globalThis=win;
  const ctx=vm.createContext(win);
  vm.runInContext("(()=>{"+device+"})();",ctx,{filename:"perf.js"});
  vm.runInContext(fs.readFileSync(path.join(ROOT,'three.min.js'),'utf8'),ctx,{filename:'three.min.js'});
  const T=win.THREE;
  vm.runInContext(fs.readFileSync(path.join(ROOT,'gltf-loader.js'),'utf8'),ctx);
  T.GLTFLoader.prototype.loadAsync=function(url){const buf=asset(url);return this.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'');};
  // 격자 길 그래프 600m x 600m, 20m 간격
  const NODES=[],ADJ=[],N=31;for(let i=0;i<N;i++)for(let j=0;j<N;j++){NODES.push([i*20-300,j*20-300,0]);ADJ.push([]);}
  const id=(i,j)=>i*N+j;for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(i+1<N){ADJ[id(i,j)].push([id(i+1,j),20]);ADJ[id(i+1,j)].push([id(i,j),20]);}if(j+1<N){ADJ[id(i,j)].push([id(i,j+1),20]);ADJ[id(i,j+1)].push([id(i,j),20]);}}
  const nearestNode=(x,z)=>{const i=Math.max(0,Math.min(N-1,Math.round((x+300)/20))),j=Math.max(0,Math.min(N-1,Math.round((z+300)/20)));return id(i,j);};
  let astarN=0;const astar=(a,b)=>{astarN++;const [ai,aj]=[Math.floor(a/N),a%N],[bi,bj]=[Math.floor(b/N),b%N];const p=[];let i=ai,j=aj;p.push(id(i,j));while(i!==bi){i+=Math.sign(bi-i);p.push(id(i,j));}while(j!==bj){j+=Math.sign(bj-j);p.push(id(i,j));}return p;};
  const mk=(label,x,z)=>({label,c:[x,z],door:nearestNode(x,z)});
  let tmin=12*60;
  const scene=new T.Scene();const camera=new T.PerspectiveCamera(60,1280/760,0.5,3000);camera.position.set(0,60,120);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const G={NODES,ADJ,astar,nearestNode,scene,camera,P:{x:0,z:0},npcs:new Array(72).fill(0).map((_,i)=>({id:i})),hAt:()=>0,buildingAt:()=>false,
    FOODS:[mk('학식A',-100,0),mk('학식B',100,40)],LECTS:[mk('강의1',0,-150),mk('강의2',150,-100),mk('강의3',-150,-120)],LIBS:[mk('도서관',0,100)],LIB:mk('중앙도서관',0,110),LABS:[mk('301동',250,250)],
    DORMS:[mk('기숙사',-250,250)],CLUBS:[mk('동아리',60,160)],SU:mk('학생회관',-60,40),ADMIN:mk('행정관',40,-40),GATE:[-250,-280],JAHA:{p:[[0,0],[20,0],[20,20]]},BUDLE:{p:[[200,-200],[220,-200],[220,-180]]},
    hourOf:()=>(tmin%1440)/60,wday:()=>0,get speed(){return 1;}};
  win.__g=G;win.ASSETS={ready:true,looks:null,spots:{trail:[[280,-250]]}};
  vm.runInContext(fs.readFileSync(path.join(ROOT,'crowd.js'),'utf8'),ctx,{filename:'crowd.js',importModuleDynamically:vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER});
  for(let i=0;i<600&&!win.Crowd.ready;i++)await new Promise(done=>setTimeout(done,5));
  if(!win.Crowd.ready)throw Error('Crowd 초기화 실패');
  const C=win.Crowd;let now=Date.now();
  const step=(n,dtms)=>{for(let k=0;k<n;k++){now+=dtms||33;const fs_=rafs;rafs=[];win.performance.now=()=>now;for(const f of fs_)f(now);}};
  return {win,C,G,T,step,setT:v=>{tmin=v;},astarN:()=>astarN,store};
}
async function checkBatches(T){
  // The seven models share one index. Verify every non-empty combination,
  // including a group that wraps around the end of the buffer.
  const mod=await import('../koop/crowd-body.js');
  const body=await mod.loadCrowdBody(T,new URL('avatar-assets/citizens/',base));
  const kinds=Object.values(body.arch).map(a=>a.k);
  const mesh=body.makeBatch(kinds.length);
  const {index,attributes,drawRange}=mesh.geometry;
  const n=body.geometry.drawRange.count;
  const counts=(start,count)=>{
    const bins=new Uint32Array(16);
    for(let i=start;i<start+count;i++)bins[attributes.aKc.getX(index.getX(i))>>4]++;
    return bins;
  };
  const all=counts(0,n),c=Array(4).fill([1,1,1]);
  let total=0,wrapped=0;
  for(let bits=1;bits<1<<kinds.length;bits++){
    const active=kinds.filter((_,i)=>bits&(1<<i));
    active.forEach((k,i)=>body.writeInst(mesh,i,0,0,0,0,{h:1,w:1,k,c,fl:0},0,0));
    body.finishBatch(mesh,active.length);
    const {start,count}=drawRange;
    if(start<0||start+count>index.count||count>n||count%3)throw Error('범위를 벗어난 인덱스 '+bits);
    const hit=counts(start,count);
    if(!active.every(k=>all[k]>0&&hit[k]===all[k]))throw Error('체형 누락이나 중복 '+bits);
    if(active.length===1&&count!==all[active[0]])throw Error('단일 체형 범위 '+bits);
    if(start+count>n)wrapped++;
    total++;
  }
  ok(total===127&&wrapped>0,'일곱 체형의 모든 조합에서 각 몸을 한 번씩 그릴 수 있음');
  mesh.dispose();mesh.geometry.dispose();body.geometry.dispose();
  body.material.dispose();body.depth.dispose();body.uniforms.uB.value.dispose();
}
async function test(){
// 1) 점심 데스크톱
{const {C,G,step,astarN,win}=await boot('',1280);
  await checkBatches(win.THREE);
  ok(C&&C.ready,'Crowd 준비');const s0=C.stats();ok(s0.pool===200,'데스크톱 보통 풀 200 (한낮 최대 160): '+s0.pool);ok(s0.hotspots>=10,'핫스팟 '+s0.hotspots);
  ok(s0.active>=100&&s0.active<=160,'점심 활동 인원 '+s0.active+' (목표 '+s0.target+')');ok(s0.total===72+s0.active,'이야기 NPC 72 + 인파 = '+s0.total);
  step(400,33);const s1=C.stats();ok(astarN()>0,'길찾기 사용 '+astarN()+'회, 캐시 '+s1.paths);ok(s1.drawn[0]+s1.drawn[1]>0,'그리는 사람 '+s1.drawn.join('+'));
  const im=G.scene.children.filter(o=>o.isInstancedMesh&&o.name==='crowd');ok(im.length===2,'인스턴스 메시 2개(가까운 사람, 먼 사람)');
  const kinds=new Set();
  for(const m of im)for(let i=0;i<m.count;i++){
    const k=Math.floor(m.geometry.attributes.iAnim.getZ(i)/32);
    kinds.add(k);
    const scale=m.instanceMatrix.array[i*16+5];
    if(!(scale>=.96999&&scale<=1.03001))throw Error('미터 단위 모델에 키 보정 중복: '+k+' '+scale);
  }
  ok(kinds.size>=2,'서로 다른 체형의 원본 키와 개인차 보존');
  ok(im[0].geometry.attributes.aKc.array.every(x=>x%16<8),'마스크와 전화가 모든 사람에게 붙지 않음');
  for(const m of im){
    const a=m.geometry.attributes;
    ok(!a.iC4&&m.customDepthMaterial,'색상과 동작 정보, 그림자 재질');
    const data=a.iAnim.data;
    ok(data.stride===15&&[a.iC0,a.iC1,a.iC2,a.iC3].every((v,j)=>v.data===data&&v.offset===j*3),'색상과 걸음 정보가 한 버퍼에 있음');
    for(const [attr,stride] of [[m.instanceMatrix,16],[data,15]]){
      const ranges=attr.updateRanges;
      if(ranges.length!==1||ranges[0].start!==0||ranges[0].count!==m.count*stride)
        throw Error('화면 밖 인원까지 전송하거나 범위가 누적됨');
    }
  }
  // 이동 확인: 행인 위치가 바뀐다
  const pos0=JSON.stringify(im[0].instanceMatrix.array.slice(12,15));step(60,33);ok(JSON.stringify(im[0].instanceMatrix.array.slice(12,15))!==pos0||im[1].count>0,'행인이 걷는다');
  // 분신 원경
  C.setGhosts([{id:'g1',x:5,z:10,yaw:0,mv:true,c:{id:'g1',role:'student',look:{kind:'c',top:'#ff0000',bot:'#00ff00',skin:'#f1d2b3',hair:'#111111',hat:'cap',back:'ecobag'}}}]);step(2,33);
  ok(C.stats().ghosts===1,'분신 원경 1명 받음');
  const caps=C.ghostCaps();ok(caps.full>=6&&caps.lod>=100,'데스크톱 분신: 전체 모습 '+caps.full+'명, 원경 '+caps.lod+'명');
  ok(C.ghostLine({id:'x',role:'grad'}).length>8,'대사: '+C.ghostLine({id:'x',role:'grad'}));
  // 일반 행인이 없는 곳에서 동일한 분신을 가까이, 멀리, 꾸미기 로드 전후에 표시한다.
  G.camera.position.set(1200,1,1210);G.camera.lookAt(1200,1,1200);G.camera.updateMatrixWorld();
  const c={id:'sample',role:'student',sex:'m',look:{av1:'bad',av2:'w000000000000000'}};
  const sample={id:c.id,c,x:1200,z:1200,yaw:0};
  C.setGhosts([sample]);step(2);
  ok(im[0].count===1&&im[1].count===0&&im[0].instanceMatrix.array[5]===1,'꾸미기 준비 전에는 시민 원본 크기');
  win.CampusAvatar={status:'ready',decode:t=>t===c.look.av2?{body:'f',ht:2,bw:-1,colors:{top:'#ff0000'},acc:{glasses:true}}:null};
  for(const [i,m] of im.entries()){
    sample.z=1200-i*120;step(2);
    const {attributes:a,index,drawRange:r}=m.geometry;
    const active=index.array.subarray(r.start,r.start+r.count);
    ok(m.count===1&&im[1-i].count===0&&active.length>0&&active.every(j=>a.aKc.getX(j)>>4===3),'이 묶음에 있는 체형만 그리기 '+i);
    const y=m.instanceMatrix.array[5],w=m.instanceMatrix.array[0]/y;
    ok(Math.abs(y*1.62-1.61*1.08)<1e-6&&Math.abs(w-.94)<1e-6,'꾸미기 기준 키와 너비 '+i);
    ok(a.iC0.getX(0)===1&&a.iC0.getY(0)===0&&(a.iAnim.getZ(0)&16)!==0,'윗옷과 안경 보존 '+i);
  }
  // 같은 분신의 좌표만 바뀌면 차림 직렬화가 없어야 한다. 한 필드를 직접 고쳐도 갱신한다.
  let strings=0;
  win.JSON={parse:JSON.parse,stringify(v){strings++;return JSON.stringify(v);}};
  for(let i=0;i<30;i++){sample.c={...c,look:{...c.look}};sample.x+=.02;step(1,16);}
  ok(strings===0,'멀리 있는 분신의 차림을 프레임마다 직렬화하지 않음');
  const colors=im[1].geometry.attributes.iC0;
  sample.c.look.av2='';sample.c.look.top='#00ff00';step(1);
  ok(colors.getY(0)===1&&colors.getX(0)===0,'같은 객체의 옷 변경 반영');
  sample.c.look={top:'#0000ff',face:'glass'};step(1);
  ok(colors.getZ(0)===1&&(im[1].geometry.attributes.iAnim.getZ(0)&16)!==0,'새 차림의 색과 안경 반영');
  win.JSON=JSON;
  C.setGhosts([]);step(1);ok(im.every(m=>!m.visible&&m.count===0),'분신이 떠난 뒤 빈 묶음 숨김');
  C.set('high');ok(C.stats().pool===320,'많음 단계 풀 320: '+C.stats().pool);C.set('low');ok(C.stats().pool===100,'낮음 단계 풀 100');}
// 2) 새벽은 적게
{const b=await boot('',1280);b.setT(3*60);b.step(40,33);const night=b.C.stats();ok(night.target<40,'새벽 목표 '+night.target+'명 (점심보다 적게)');}
// 3) 휴대폰
{const {C}=await boot('',390);const s=C.stats();ok(!s.mobile&&s.pool===200,'마우스가 있는 좁은 창 '+s.pool);}
{const {C}=await boot('',390,true);const s=C.stats();ok(s.mobile&&s.pool===33,'휴대폰 풀 33 (한낮 최대 26): '+s.pool);ok(s.total<=100&&s.total>=60+20,'휴대폰 합계 '+s.total);const caps=C.ghostCaps();ok(caps.full<=8&&caps.lod<=40,'휴대폰 분신 '+caps.full+'+'+caps.lod);}
// 4) 배율, 끄기
{const {C}=await boot('?crowd=0.5',1280);ok(C.stats().pool===100,'?crowd=0.5 풀 100');}
{const {C,G}=await boot('?crowd=0',1280);ok(C.off&&C.ready&&C.ghostCaps().lod===0,'?crowd=0 끔(분신은 예전처럼 40명 전체 모습)');ok(!G.scene.children.some(o=>o.name==='crowd'),'끄면 메시 없음');}
console.log(fails?`\n${fails}개 실패`:'\n모두 통과');process.exitCode=fails?1:0;
}
const originalFetch=global.fetch;
global.fetch=async url=>new Response(asset(url));
test().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{global.fetch=originalFetch;});

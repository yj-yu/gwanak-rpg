// 거리 보충 부품(street-more, street-stop)과 답사로 놓은 자리 점검. 게임을 띄우지 않고 평평한 바닥에 구역 자료를 그대로 놓아 본다. 40초 안팎
// 사용: node tests/run.js tests/street-moretest.js 출력폴더      로드뷰와 같은 자리, 같은 방위에서 찍은 그림을 남긴다(눈으로 견줄 때 쓴다)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),zlib=require('zlib');const OUT=process.argv[3]||'.',ROOT=path.resolve(__dirname,'..'),FAM=['street-more','street-stop'];
const kit=f=>{const b=zlib.gunzipSync(fs.readFileSync(`${ROOT}/kit/${f}.kit.gz`)),n=b.readUInt32LE(4);return JSON.parse(b.subarray(8,8+n).toString());};
const zones=fs.readdirSync(ROOT+'/dressing').filter(f=>/^z\d+\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(`${ROOT}/dressing/${f}`,'utf8')));
// 자리: [이름, 눈 x,z, 방위, 세로 시야, 기울기(아래가 +)]
const VIEWS=[['순환도로 운동장 앞',-202,-278,170,90,0],['64동 앞',-187,-189,350,90,0],['4.19 탑 앞',-172,-101.8,170,90,0],['31동 정류장',-153.3,540.6,80,80,0],['222동 가스함',194.7,-221.9,170,90,4],['5동 북쪽',338.2,44.2,179,90,8],['자전거 보관소',-240,-436,248,80,0],['야구장 스탠드',47,-590,262,80,-4],['학교 기둥',88.6,1370,250,90,-4]];
(async()=>{const fail=[],ok=(c,m)=>{console.log(c?'  통과':'  실패',m);if(!c)fail.push(m);};fs.mkdirSync(OUT,{recursive:true});
  const K=Object.fromEntries(FAM.map(f=>[f,kit(f)])),count={};
  for(const f of FAM){const J=K[f],kb=fs.statSync(`${ROOT}/kit/${f}.kit.gz`).size/1024;ok(kb<=300,`${f} ${J.parts.length}종 ${kb.toFixed(0)}KB(300KB 이하)`);ok(J.atlas&&fs.existsSync(`${ROOT}/kit/${J.atlas}`),`${f} 그림판 ${J.atlas}`);
    const air=J.parts.filter(p=>p.id!=='flag-twin'&&p.id!=='banner-span'&&p.box[1]>.02);ok(!air.length,'땅에 닿는다 '+air.map(p=>p.id));ok(J.parts.every(p=>p.lods.length===3),'단계 셋');
    for(const z of zones)for(const id in z.kit?.[f]||{})count[id]=(count[id]||0)+z.kit[f][id].length;}
  const have=new Set(FAM.flatMap(f=>K[f].parts.map(p=>p.id))),idle=[...have].filter(id=>!count[id]);ok(!idle.length,'만든 부품은 모두 어딘가에 놓였다 '+idle);console.log('  놓은 수',JSON.stringify(count));
  const S={};new Function('window',fs.readFileSync(ROOT+'/survey-data.js','utf8'))(S);const L=S.SurveyData.lamps;ok(L.length>200&&L.length%3===0&&L.every(Number.isInteger),`밤 불빛 자리 ${L.length/3}곳`);
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1000,height:627}}),errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  await p.goto('http://game.local/tests/kitview.html');await p.waitForFunction('window.ready');const roads=JSON.parse(fs.readFileSync(ROOT+'/campus.json','utf8')).r.filter(r=>/service|tertiary|secondary|primary|trunk|residential/.test(r.t)).map(r=>r.p),half=S.SurveyData.roads;
  const R=JSON.parse(fs.readFileSync(ROOT+'/campus.json','utf8')).r;const wide=new Map(half.map(q=>[JSON.stringify(R[q[0]].p),q[1]/10]));
  const n=await p.evaluate(async({zones,roads,wide})=>{// campus-dressing.js 의 parts() 와 같은 셈으로 놓는다
    const W=new Map(wide),by={};for(const z of zones)for(const f in z.kit||{})for(const id in z.kit[f])for(const r of z.kit[f][id])(by[f]=by[f]||[]).push([id,...r]);
    const V=[],I=[];for(const P of roads){const h=W.get(JSON.stringify(P))||2.8;for(let i=1;i<P.length;i++){const [a,c]=P[i-1],[d,e]=P[i],l=Math.hypot(d-a,e-c)||1,nx=-(e-c)/l*h,nz=(d-a)/l*h,o=V.length/3;V.push(a+nx,.01,c+nz,a-nx,.01,c-nz,d+nx,.01,e+nz,d-nx,.01,e-nz);I.push(o,o+2,o+1,o+1,o+2,o+3);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x3c3e40,roughness:.95,side:THREE.DoubleSide}));m.receiveShadow=true;S.add(m);ground.scale.setScalar(20);
    let n=0;for(const f in by){if(f==='green'||f==='nature')continue;const F=await Kit.load(f),B=Kit.batch(f);if(!F)continue;for(const [id,X,Z,yaw,s,c] of by[f]){const P=F.parts[F.idx.get(id)];if(!P)throw new Error('부품 없음 '+id);const b=P.box,k=s?s/100:1,o={yaw:Math.PI-yaw*Math.PI/180};const w=(b[3]-b[0])*k,h=(b[4]-Math.max(0,b[1]))*k;if(P.mode)o.size=id==='sign-post'?[.1,2.6*k,1]:P.mode===1?[w,1,1]:P.mode===2?[w,h,1]:[w,h,(b[5]-b[2])*k];else if(s)o.s=k;if(c!=null&&c>=0)o.c=c;B.put(id,X/10,/^sign-(back|cross|child|bump|speed30|nopark|noentry|stop|oneway|parking|nosmoke)$/.test(id)?2.25:0,Z/10,o);n++;}B.done();}
    return n;},{zones:zones.map(z=>({kit:z.kit})),roads,wide:[...wide]});ok(n>1000,`구역 자료의 부품 ${n}개를 놓았다`);
  let i=0;for(const [name,x,z,pan,fov,tilt] of VIEWS){const r=await p.evaluate(async([x,z,pan,fov,tilt])=>{const a=pan*Math.PI/180,t=tilt*Math.PI/180;C.fov=fov;C.updateProjectionMatrix();C.position.set(x,2.3,z);C.lookAt(x+Math.sin(a)*Math.cos(t),2.3-Math.sin(t),z-Math.cos(a)*Math.cos(t));C.updateMatrixWorld();
      const q=new THREE.Vector3(x+Math.sin(a)*22,0,z-Math.cos(a)*22);Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();sun.target.position.copy(q);sun.position.copy(q).add(new THREE.Vector3(70,100,60));sun.target.updateMatrixWorld();sky.position.set(x,0,z);
      Kit.eye.copy(C.position);document.getElementById('t').textContent='';for(let k=0;k<3;k++){R.render(S,C);await new Promise(r=>setTimeout(r,250));}R.info.reset();R.info.autoReset=false;R.render(S,C);const o={calls:R.info.render.calls,tris:R.info.render.triangles};R.info.autoReset=true;return o;},[x,z,pan,fov,tilt]);
    await p.screenshot({path:`${OUT}/more-${++i}.jpg`,type:'jpeg',quality:86});console.log(`  ${i} ${name}`,JSON.stringify(r));}
  ok(!errs.length,'오류 없음 '+errs.join(' '));await b.close();console.log(fail.length?'실패 '+fail.length:'모두 통과');process.exit(fail.length?1:0);
})();

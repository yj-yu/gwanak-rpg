// 난간, 울타리, 옹벽 겉면 놓기(kit-rail.js) 점검. 게임을 띄우지 않고 작은 가짜 땅(찻길, 보도, 3m 낭떠러지, 계단, 담)에서 돌린다. 30초 안팎
// 사용: node tests/run.js tests/kit-railtest.js 출력폴더       GAME=1 이면 게임 전체에서 놓은 수와 오류도 본다(몇 분)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const URL=process.argv[2],OUT=process.argv[3]||'.',ROOT=path.resolve(__dirname,'..');
const world=()=>{// 찻길 x 0~6, 보도 6~9, 그 바깥 x 9.6 부터 3m 꺼진다. 서쪽은 x -1 부터 비탈이 솟는다. z 0~120
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),h=(x,z)=>10+z*.03-3*cl((x-9.6)/1.2,0,1)+2.4*cl((-.8-x)/2.4,0,1),road=(x,z)=>x>0&&x<6&&z>0&&z<120,walk=(x,z)=>x>=6&&x<9&&z>0&&z<120;
  const S=[];for(let z=2;z<=118;z+=4)S.push({x:3,z,nx:1,nz:0,tx:0,tz:1,s:z-2,a:{h:3,camp:1,major:1}});
  const chain={id:1,len:116,S,trimS:[0,0],trimE:[0,0]},run={c:chain,side:1,pts:S.map(q=>({x:q.x,z:q.z,ux:1,uz:0,h:3,ws:3,mit:1,s:q.s,top:.15,major:1}))};
  const steps={t:'steps',p:[[30,20],[30,28]]},fence=[[40,10],[40,40]],wall=[[50,10],[50,30]];
  window.__g={scene:Kit.scene,camera:Kit.camera,renderer:Kit.renderer,P:{x:6,z:60},B:[{dong:'1',bb:[20,20,24,24],p:[[20,20],[24,20],[24,24],[20,24]]}],BYDONG:new Map(),buildingAt:()=>null,hAt:h,D:{r:[steps],b:[],bounds:[-400,-400,400,1300]}};
  window.Roads={ready:true,groundHeight:h,surfaceH:(x,z)=>h(x,z)+(walk(x,z)?.2:road(x,z)?.05:0),vehH:(x,z)=>h(x,z)+.05,isRoad:road,isSidewalk:walk,isCrosswalk:()=>false,blocked:(x,z)=>road(x,z)||walk(x,z),chains:()=>[chain],runs:()=>[run],
    kerbs:()=>[[0,Float32Array.from(run.pts.flatMap(q=>[6,q.z,1,0,q.z>=50&&q.z<=54?.02:.15,3]))],[1,Float32Array.from(S.flatMap(q=>[0,q.z,-1,0,.13,0]))]]};
  window.CampusWalkways={width:()=>2};window.CampusRoadSurvey={ways:{}};
  const L=[];for(let z=60;z<84;z+=4)L.push({x:-.6,z,e:[0,0,1,0, 0,1,0,0, 1,0,0,0, -.6,h(-.6,z)+.05,z,1]});window.Streetscape={ready:true,layers:{rail:{items:L,mesh:{count:L.length,visible:true}}}};
  window.RetainingWalls={ready:true};window.GateFence={ready:true,panels:[[[60,h(60,10),10],[60,h(60,12),12]],[[60,h(60,12),12],[60,h(60,14),14]]]};
  window.RealDetails={ready:true,lines:{osm:[['fence',fence],['wall',wall]],logs:[[[70,10],[70,14],[70,18]]],hide(){window.hidOld=1;},hideStairs(){window.hidStairs=1;}}};
  window.CampusFootbridges={rails:[{half:1.5,surface:'concrete',rows:[0,2,4,6,8].map(d=>({x:80,z:d,nx:1,nz:0,top:14,d}))}]};
  const rise=.16;window.Landmarks={ready:true,exteriorStairRuns:p=>[[p[0],p[1]]],profileForSteps:()=>({n:20,d:.4,rows:Array.from({length:20},(_,k)=>[10.6+(k+1)*rise,10.6+(k+1)*rise])}),
    stairFloor:(x,z)=>Math.abs(x-30)<=1&&z>=20&&z<=28?10.6+(Math.min(19,Math.floor((z-20)/.4))+1)*rise:undefined};
  window.LibStair={on:false};window.said=[];
};
const measure=()=>{const f=Kit.families.rail,o={n:0,by:{},bad:[],long:[],lean:[],off:[]},gy=Roads.groundHeight;for(let i=0;i<f.n;i++){if(!f.on[i])continue;const a=i*12,R=f.rows,p=f.parts[f.part[i]],id=p.id;o.n++;o.by[id]=(o.by[id]||0)+1;for(let k=0;k<11;k++)if(!Number.isFinite(R[a+k])){o.bad.push(id);break;}
    if(/^panel|^pane|^strip|^net/.test(id)&&R[a+8]>3.3)o.long.push(id+' '+R[a+8].toFixed(1));if(/^post/.test(id)&&Math.hypot(R[a+4],R[a+6])>.03)o.lean.push(id);
    if(id==='post-ss'&&Math.abs(R[a]-30)<1.2){const fl=Landmarks.stairFloor(R[a],R[a+2]);if(fl!=null&&Math.abs(R[a+1]-fl)>.02)o.off.push('계단 '+(R[a+1]-fl).toFixed(2));o.onStair=(o.onStair||0)+1;}
    const y=R[a+1]-gy(R[a],R[a+2]);if(/^post|^panel/.test(id)&&R[a]<72&&Math.abs(R[a]-30)>3&&(y>.9||y<-.6))o.off.push(id+' '+y.toFixed(2)+' @'+R[a].toFixed(1)+','+R[a+2].toFixed(1));}
  return {...o,fills:KitRail.fills.map(([k,Q])=>[k,...Q[0],...Q[Q.length-1]]),stats:KitRail.stats,done:[...(KitRail.done||[])],hidOld:!!window.hidOld,hidStairs:!!window.hidStairs,old:window.Streetscape.layers.rail.mesh.visible,calls:f.main.draws};};
(async()=>{const fail=[],ok=(c,m)=>{console.log(c?'  통과':'  실패',m);if(!c)fail.push(m);};const res={};
  const src=fs.readFileSync(ROOT+'/kit-rail.js','utf8');const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const open=async(q='')=>{const p=await b.newPage({viewport:{width:900,height:560}}),errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));p.on('console',m=>{if(/\[RAIL\]/.test(m.text())&&m.type()==='warning')errs.push(m.text().slice(0,300));});await p.goto(URL.replace('index.html','tests/kitview.html'+q));await p.waitForFunction('window.ready');p.errs=errs;return p;};
  {const p=await open();await p.evaluate(world);await p.addScriptTag({url:'/kit-rail.js'});
    await p.waitForFunction(()=>KitRail.failed||KitRail.done&&['street','site','gate','osm','bridge','stairs','library','rocks','drops','toes','kerbs'].every(k=>KitRail.done.has(k)),null,{timeout:60000});
    const parts=await p.evaluate(()=>Kit.families.rail.parts.map(q=>q.id)),used=[...new Set([...src.matchAll(/"((?:post|panel|pane|strip|net|pipe|bar|rail|loop|rope|wbeam|end|refl|stone|skin|block|cope|weep|boulder|step|stringer|cheek|kerb|gutter|ditch|edge|gate)(?:-[a-z]+)?)"/g)].map(m=>m[1]))].filter(k=>k.includes('-'));
    const none=used.filter(k=>!parts.includes(k));ok(parts.length>=50,`부품 ${parts.length}개`);ok(!none.length,'코드에서 부르는 부품이 묶음에 다 있다 '+none);
    let m=res.world=await p.evaluate(measure);const c=(...k)=>k.reduce((s,q)=>s+(m.by[q]||0),0);
    ok(!m.stats.error&&!p.errs.length,'오류 없음 '+(m.stats.error||'')+p.errs.join(' '));ok(!m.bad.length,'숫자가 아닌 자리 없음 '+m.bad.slice(0,4));
    ok(!m.long.length,'난간 한 칸이 3.3m 를 넘지 않는다 '+m.long.slice(0,4));ok(!m.lean.length,'기둥은 비탈에서도 곧다 '+m.lean.slice(0,4));ok(!m.off.length&&m.onStair>8,'기둥과 칸이 땅과 디딤판에 붙어 있다 '+m.off.slice(0,4));
    ok(c('post-wbeam')>=9&&c('wbeam')>=5&&c('end-wbeam')===2&&!m.old,`가드레일 교체(기둥 ${c('post-wbeam')}, 빔 ${c('wbeam')}, 옛 메시 숨김)`);ok(c('net-link')>=20&&c('skin-form')>=10&&m.hidOld,'지도 울타리와 담 겉판');
    ok((m.stats.fillRail||0)>80&&m.stats.fillRail<130&&m.fills.every(q=>q[1]>8&&q[1]<10),`난간은 낭떠러지 옆에만 ${m.stats.fillRail||0}m`);ok((m.stats.gutterM||0)>30,`비탈 아래 측구 ${m.stats.gutterM||0}m`);ok((m.stats.handrail||0)+(m.stats.twin||0)>10&&m.hidStairs,`계단 손잡이 ${m.stats.handrail||0}m`);
    // 가까운 칸: 카메라가 오면 놓이고 멀어지면 거둔다
    const at=async(x,z)=>{await p.evaluate(([x,z])=>{Kit.camera.position.set(x,12,z);},[x,z]);await p.waitForTimeout(1800);return p.evaluate(measure);};
    const near=await at(4,60),k=q=>(q.by['kerb-granite']||0)+(q.by['kerb-conc']||0)+(q.by['kerb-chip']||0)+(q.by['kerb-nick']||0)+(q.by['kerb-drop']||0);ok(k(near)>60&&(near.by['kerb-drop']||0)>0,`가까운 경계석 ${k(near)}개, 낮춘 것 ${near.by['kerb-drop']||0}개`);
    const shot=async(n,e,l)=>{await p.evaluate(([e,l])=>{const C=Kit.camera,g=new THREE.PlaneGeometry(140,140,280,280);g.rotateX(-Math.PI/2);g.translate(20,0,50);const P=g.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,Roads.surfaceH(P.getX(i),P.getZ(i)));g.computeVertexNormals();if(!window.gr)Kit.scene.add(window.gr=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x6f7a5c,roughness:.95})));C.fov=60;C.position.set(...e);C.lookAt(...l);C.updateProjectionMatrix();C.updateMatrixWorld();Kit.eye.copy(C.position);Kit.renderer.render(Kit.scene,C);},[e,l]);await p.waitForTimeout(900);await p.evaluate(()=>Kit.renderer.render(Kit.scene,Kit.camera));await p.screenshot({path:`${OUT}/kit-rail-${n}.jpg`,type:'jpeg',quality:85});};
    await shot('street',[3.2,13.6,52],[8.4,12.2,60]);await shot('stairs',[27,12.4,17],[30.5,11.6,24]);
    const far=await at(4,-300);ok(k(far)===0,'멀어지면 거둔다');const again=await at(4,60);ok(k(again)===k(near)&&again.n===near.n,`돌아오면 같은 수(${again.n})`);
    const twice=await p.evaluate(()=>{const f=Kit.families.rail,c=()=>f.on.reduce((a,b)=>a+b,0),r=[[90,0],[92,0],[94,0],[96,0]],a=c();KitRail.fence('greenmesh',1.8,r,()=>{});const b=c();KitRail.fence('greenmesh',1.8,r,()=>{});return [b-a,c()-b];});ok(twice[0]>8&&twice[1]===0,'구역을 다시 지어도 울타리는 한 번만 '+twice);
    // 답사에서 새로 만든 난간 여섯과 마름모 축대: 모양마다 제 부품이 놓인다
    const seen=await p.evaluate(()=>{const f=Kit.families.rail,c=()=>{const o={};for(let i=0;i<f.n;i++)if(f.on[i]){const id=f.parts[f.part[i]].id;o[id]=(o[id]||0)+1;}return o;},a=c();
      Object.entries({slat:1,ring:1,hoop:1,twobar:.93,balr:1.05,loop:.7}).forEach(([t,h],k)=>KitRail.fence(t,h,[[100+k*2.2,20],[100+k*2.2,26],[101+k*2.2,32]],()=>{}));
      const r=[[116,20],[116,24],[116,28],[116,32]],N=r.map(()=>[-1,0]),lo=r.map(q=>Roads.groundHeight(...q));KitRail.wall('diamond',.92,r,N,lo,lo.map(v=>v+.92),.17,()=>{},{survey:1,top:'conc'});
      const b=c(),o={};for(const k in b)if(b[k]!==(a[k]||0))o[k]=b[k]-(a[k]||0);return o;});
    ok(['panel-slat','panel-ring','panel-hoop','panel-balr','panel-ped'].every(k=>seen[k]>=5)&&seen['post-twobar']>=6&&seen['pipe-paint']>=10&&seen['skin-diamond']>=6,'답사 난간과 축대 '+JSON.stringify(seen));
    // 담 종류와 끝면: 답사한 stone 은 켜쌓기, gyeonchi 는 골쌓기. 끝마다 겉판과 같은 돌이 선다. 몸체는 단장(campus-dressing.js)이 그리므로 여기서는 잿빛 상자로 대신한다
    const ends=await p.evaluate(async()=>{const T=THREE,W=[['stone',0x8f8d84,'granite'],['gyeonchi',null,'granite'],['rubble',null,'conc'],['block',null,'none'],['brick',0xa5674f,'conc'],['render',0xdedbd4,'tile'],['stone',0xcdbf9f,'none'],['diamond',null,'conc']],f=Kit.families.rail,n0=f.n;
      W.forEach(([t,c,top],i)=>{const x=140+i*3,r=[[x,20],[x,22],[x,24],[x,26]],N=r.map(()=>[-1,0]),lo=r.map(q=>Roads.groundHeight(...q)),h=1.5;const m=new T.Mesh(new T.BoxGeometry(.34,h,5.92),new T.MeshLambertMaterial({color:0xa8a49b}));m.position.set(x,lo[1]+h/2-.03,23);__g.scene.add(m);KitRail.wall(t,h+i*.001,r,N,lo,lo.map(v=>v+h),.17,()=>{},{survey:1,top,c:c??undefined});});
      await new Promise(k=>setTimeout(k,800));const by={};for(let i=0;i<f.n;i++)if(f.on[i]&&f.rows[i*12]>138&&f.rows[i*12]<164){const id=f.parts[f.part[i]].id;by[id]=(by[id]||0)+1;}return by;});
    ok(ends['ashlar-a']+ends['ashlar-b']>=12&&ends['stone-a']+ends['stone-b']+ends['stone-c']>=6&&ends['end-ashlar']>=12&&ends['end-rubble']>=2&&ends['end-block']>=2&&ends['end-brick']>=2,'켜쌓기, 골쌓기, 담 끝면 '+JSON.stringify(ends));
    await shot('ends',[137.5,10.0,14.5],[148,7.9,21.5]);await shot('ends2',[158,10.2,14.5],[152,7.9,21.5]);
    await shot('seen',[95.5,10.4,17.5],[106,8.1,26]);await shot('diamond',[112.2,9.4,21],[116,8.2,25]);await p.close();}
  {const p=await open();await p.evaluate(world);await p.evaluate(()=>{Kit.load=()=>new Promise(k=>setTimeout(()=>k(null),700));});await p.addScriptTag({url:'/kit-rail.js'});const r=await p.evaluate(async()=>{let n=0;const a=KitRail.fence('greenmesh',1.8,[[0,0],[2,0],[4,0],[6,0]],()=>n++);await new Promise(k=>setTimeout(k,1500));return {a,n,failed:KitRail.failed,old:Streetscape.layers.rail.mesh.visible,b:KitRail.fence('greenmesh',1.8,[[0,0],[2,0]],()=>n++)};});ok(r.a===true&&r.failed&&r.n===1&&r.old&&r.b===false,'부품을 못 받으면 옛 모양이 그대로 '+JSON.stringify(r));await p.close();}
  if(process.env.GAME){const p=await b.newPage({viewport:{width:900,height:560}});await p.goto(URL+'?server=off'+(process.env.Q||''),{waitUntil:'commit'});await p.waitForFunction(()=>window.KitRail&&(KitRail.off||KitRail.failed||KitRail.ready),null,{timeout:900000});
    const g=res.game=await p.evaluate(()=>({st:KitRail.stats,f:KitRail.failed,off:KitRail.off,kit:Kit.stats()}));console.log(JSON.stringify(g));ok(!g.f&&!g.off&&!g.st.error&&!g.st.nearError&&!(g.st.skipped||[]).length,'게임에서 모두 놓임 '+(g.st.error||g.st.skipped||''));}
  res.fail=fail;fs.writeFileSync(`${OUT}/kit-rail.json`,JSON.stringify(res,null,1));await b.close();console.log(fail.length?`실패 ${fail.length}건`:'모두 통과');process.exit(fail.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});

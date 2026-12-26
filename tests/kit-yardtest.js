// 건물 앞과 마당 물건(kit-yard.js) 점검
//   node tests/kit-yardtest.js                                  브라우저 없이 자료만(1초): 부품 이름, 자리 목록, 묶음 크기
//   flock /tmp/pw.lock node tests/run.js tests/kit-yardtest.js  게임을 띄워 바꿔 끼우기, 겹침, 빌리기, 차단기까지
const fs=require("fs"),path=require("path"),zlib=require("zlib");const ROOT=path.resolve(__dirname,"..");
const results=[];const ok=(n,c,i="")=>{results.push(!!c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)).slice(0,900));};
const read=f=>fs.readFileSync(path.join(ROOT,f));

/* ───── 자료 ───── */
const FAM=["yard","yard-ride","yard-booth","yard-green","yard-moto"],IDS={};let bytes=0;
for(const f of FAM){const raw=read(`kit/${f}.kit.gz`);bytes+=raw.length;const b=zlib.gunzipSync(raw),J=JSON.parse(b.subarray(8,8+b.readUInt32LE(4)));for(const p of J.parts)IDS[p.id]={f,p};
  ok(`${f}: 단계마다 삼각형이 줄고, 묶음이 330KB 안`,raw.length<330*1024&&J.parts.every(p=>p.lods.every((l,i)=>!i||l[1]<=p.lods[i-1][1])),{kb:raw.length>>10,bad:J.parts.filter(p=>p.lods.some((l,i)=>i&&l[1]>p.lods[i-1][1])).map(p=>p.id)});
  if(J.atlas)ok(`${f}: 그림판이 있다`,fs.existsSync(path.join(ROOT,"kit",J.atlas)));}
ok("부품이 70개 넘고 모두 합쳐 1.4MB 안",Object.keys(IDS).length>=70&&bytes<1.4*1048576,{n:Object.keys(IDS).length,kb:bytes>>10});
const src=read("kit-yard.js").toString("utf8");
{const used=new Set([...src.matchAll(/put\("([a-z][a-z-]+[a-z])"/g)].map(m=>m[1]));for(const m of src.matchAll(/"((?:bench|board|sort|bin|vend|kick|moto|bike|rack|stake|locker|plant|planter)-[a-z]+)"/g))used.add(m[1]);for(const x of ["bench-","papers-","sheets-","planter-"])used.delete(x);
  const miss=[...used].filter(k=>!IDS[k]);ok("모듈이 부르는 부품이 묶음에 모두 있다",used.size>50&&!miss.length,{n:used.size,miss});}
{const kinds=new Set([...src.slice(src.indexOf("const SET=API.SET={"),src.indexOf("function papers(")).matchAll(/^\s{2}([a-zA-Z]+)[(:]/gm)].map(m=>m[1]));let J=null;try{J=JSON.parse(read("kit/yard-spots.json"));}catch(e){}
  ok("늘릴 자리 목록이 있고 차림 이름이 모두 맞다",J&&J.items.length>=100&&J.items.every(q=>kinds.has(q[0])&&q.slice(1,4).every(Number.isFinite)),J&&{n:J.items.length,bad:J.items.filter(q=>!kinds.has(q[0])).slice(0,4)});
  if(J){const s=read("kit/yard-spots.json").length;ok("자리 목록이 120KB 안",s<120*1024,s);
    let near=0;const g=new Map();for(const [k,x,z,,o] of J.items){const key=Math.round(x/2)+","+Math.round(z/2);if(g.has(key)&&Math.hypot(g.get(key)[0]-x,g.get(key)[1]-z)<.3)near++;g.set(key,[x,z]);}ok("같은 자리에 두 번 놓지 않는다",near===0,near);}}
ok("가운뎃점이 없다",!/·/.test(src+read("kit/SOURCES.md").toString("utf8")));
ok("쉬는 틈 목록에서 campus-dressing.js 보다 먼저 읽는다",/kit-yard\.js[^"]*campus-dressing\.js/.test(/data-idle="([^"]+)"/.exec(read("index.html").toString("utf8"))[1]));

/* ───── 게임 ───── */
const URL0=process.argv[2];
if(!/^http/.test(URL0||"")){const bad=results.filter(r=>!r).length;console.log(bad?`실패 ${bad}`:`자료 점검 통과 ${results.length}`);process.exit(bad?1:0);}
const {chromium}=require("playwright");const OUT=process.argv[3]||".";
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:960,height:600}}),errs=[];p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>{if(/\[YARD\]|Kit:/.test(m.text()))errs.push(m.text().slice(0,300));});
    await p.goto(URL0+"?server=off&tut=0&mode=single&role=student&gfx="+(process.env.GFX||"low"),{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:300000});
    // 준비하는 동안은 드문드문 그린다(소프트웨어 렌더링)
    await p.evaluate(()=>{const r=__g.renderer,f=r.render;let n=0;r.render=function(...a){if(n++%30===0||window.__draw)return f.apply(r,a);};});
    await p.waitForFunction(()=>window.KitYard&&(KitYard.ready||KitYard.state==="off"),null,{timeout:600000});
    const s=await p.evaluate(()=>({state:KitYard.state,err:KitYard.error,tick:KitYard.tickError||null,st:KitYard.stats,kit:Kit.stats().families}));
    ok("부품을 받아 놓았다",s.state==="ready"&&!s.err&&!s.tick,s);
    ok("물건이 4000개 넘게 놓였다",s.st.parts>4000,s.st.parts);
    ok("종류마다 바꿔 끼웠다",["real","zone","assets","details","street","shelter"].every(k=>s.st.swap[k]>0),s.st.swap);
    ok("뺀 자리가 다섯에 하나를 넘지 않는다",s.st.dropped<Object.values(s.st.swap).reduce((a,v)=>a+(+v||0),0)*.2,{d:s.st.dropped,w:s.st.swap});
    const q=await p.evaluate(()=>{
      const o={old:[],road:[],inside:[],vend:0,vendN:0},S=Streetscape.layers||{},G=__g;
      for(const k of ["rack","bike","bins","bin","vend","board","moto","aframe"])for(const m of [S[k]?.mesh,S[k]?.farMesh])if(m&&m.layers.mask)o.old.push(k);
      G.scene.traverse(m=>{if(/^(real-yard|za-yard|za-yard-signs)$/.test(m.name)&&m.visible)o.old.push(m.name);if(/^stop-(shelters|glass)$/.test(m.name)&&m.layers.mask)o.old.push(m.name);});
      const road=/^(gate-|pay-|moto|kick|papers|sheets|board|sign-map|banner|stop-)/;
      for(const [n,f] of Object.entries(Kit.families)){if(!/^yard/.test(n))continue;for(let i=0;i<f.n;i++){if(!f.on[i])continue;const a=i*12,x=f.rows[a],z=f.rows[a+2],id=f.parts[f.part[i]].id;if(!road.test(id)&&Roads.isRoad(x,z))o.road.push([id,+x.toFixed(1),+z.toFixed(1)]);if(!/^(board-wall|papers|sheets|locker|util|vend|chair|banner)/.test(id)&&G.buildingAt(x,z,-.6))o.inside.push([id,+x.toFixed(1),+z.toFixed(1)]);}}
      const F=Kit.families["yard-booth"],V=["vend-can","vend-glass","vend-coffee"].map(k=>F.idx.get(k));for(const r of ASSETS.spots.vend){if(r[0]>1e5)continue;o.vendN++;for(let i=0;i<F.n;i++)if(F.on[i]&&V.includes(F.part[i])&&Math.hypot(F.rows[i*12]-r[0],F.rows[i*12+2]-r[1])<1.2){o.vend++;break;}}
      o.roadN=o.road.length;o.insideN=o.inside.length;o.road=o.road.slice(0,8);o.inside=o.inside.slice(0,8);return o;});
    ok("옛 모양이 남지 않았다",!q.old.length,q.old);ok("차도 위에 선 물건이 없다",q.roadN===0,q);ok("건물 속에 박힌 물건이 없다",q.insideN===0,q);ok("자판기 상호작용 자리에 자판기가 있다",q.vendN>0&&q.vend===q.vendN,q);
    const r=await p.evaluate(async()=>{
      const zz=ms=>new Promise(r=>setTimeout(r,ms)),B=BikeRack,o={placed:B.props().placed,kit:B.props().kit};try{window.GameMenu?.hideTitle();__g.closeCard();}catch(e){}
      const sp=B.spots().find(s=>s.k!=="pm"&&(B.stock(s).cycle||0)>1&&s._v?.length);if(!sp)return o;Move.tp(sp.x,sp.z);await zz(600);const c=B.closest(sp.x,sp.z);__g.P.x=c.x+1.1;__g.P.z=c.z;__g.P.yaw=Math.atan2(c.x-__g.P.x,c.z-__g.P.z);await zz(400);__g.P.pay=99999;
      o.got=Move.ride(true);await zz(1600);const v=__g.P.obj.children.find(m=>m.name==="mvVehicle");o.mesh=v?[!!v.userData.yard,v.children.length]:null;o.after=B.props().placed;Move.ride(false);await zz(600);o.back=B.props().placed;
      const g=KitYard.gates[0];o.gates=KitYard.gates.length;if(g){__g.camera.position.set(g.mx,g.y+4,g.mz+6);__g.P.x=g.mx;__g.P.z=g.mz;for(let i=0;i<24&&g.open<.9;i++){__g.camera.position.set(g.mx,g.y+4,g.mz+6);await zz(300);}o.open=g.open;}
      return o;});
    ok("거치대와 주차구역에 빌릴 탈것이 100대 넘게 섰다",r.kit&&r.placed>100,r);ok("빌리면 그 자리에서 한 대 사라지고 돌려주면 다시 선다",r.got===true&&r.after===r.placed-1&&r.back===r.placed,r);
    ok("타는 탈것도 부품 모양이다",r.mesh&&r.mesh[0]&&r.mesh[1]===2,r);ok("차단기가 가까이 가면 올라간다",r.gates>=8&&r.open>.9,r);
    const d=await p.evaluate(async()=>{window.__draw=1;const z=ms=>new Promise(r=>setTimeout(r,ms));Move.tp(-25,262);await z(2500);const F=Kit.stats().families;window.__draw=0;return Object.fromEntries(Object.entries(F).filter(([k])=>/^yard/.test(k)).map(([k,v])=>[k,v.main]));});
    ok("학생회관 앞에서 마당 부품이 25만 삼각형 안이다",Object.values(d).reduce((a,v)=>a+v[2],0)<250000,d);console.log("그리기(묶음마다 [조각, 개수, 삼각형])",JSON.stringify(d));
    ok("오류가 없다",!errs.length,errs.slice(0,5));
    await p.screenshot({path:path.join(OUT,"kit-yard.jpg"),type:"jpeg",quality:80}).catch(()=>{});
  }catch(e){ok("끝까지 돌았다",false,String(e&&e.stack||e));}
  await b.close();const bad=results.filter(r=>!r).length;console.log(bad?`실패 ${bad}/${results.length}`:`통과 ${results.length}`);process.exit(bad?1:0);
})();

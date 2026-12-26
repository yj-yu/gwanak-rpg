// 외벽 부품(kit-facade.js, kit/facade.kit.gz, kit/facade-place.gz) 점검
// 사용: node tests/kit-facadetest.js            자료만(브라우저 없이 1초): 부품 이름, 크기, 자리 값, 용량
//       node tests/run.js tests/kit-facadetest.js [출력폴더]   게임을 띄워 벽에 실제로 붙었는지, 그리기 호출, 조각 시간까지
const fs=require("fs"),path=require("path"),zlib=require("zlib"),ROOT=path.resolve(__dirname,"..");
let bad=0;const ok=(n,c,i="")=>{if(!c)bad++;console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
const kit=zlib.gunzipSync(fs.readFileSync(path.join(ROOT,"kit/facade.kit.gz"))),J=JSON.parse(kit.subarray(8,8+kit.readUInt32LE(4)).toString()),L=zlib.gunzipSync(fs.readFileSync(path.join(ROOT,"kit/facade-place.gz"))).toString().split("\n"),P=JSON.parse(L[0]),ids=new Map(J.parts.map(p=>[p.id,p]));
P.b=P.b.map(([i,d,x,z,t],k)=>({i,d,t,w:JSON.parse(L[k+1])}));// 첫 줄은 표, 다음은 한 줄에 건물 하나
const size=f=>fs.statSync(path.join(ROOT,f)).size;
ok("묶음 파일 400KB 이하",size("kit/facade.kit.gz")<400*1024,size("kit/facade.kit.gz"));ok("자리 자료 260KB 이하",size("kit/facade-place.gz")<260*1024,size("kit/facade-place.gz"));
ok("놓는 부품이 모두 묶음에 있다",P.parts.every(p=>ids.has(p)),P.parts.filter(p=>!ids.has(p)));
let n=0,wrong=[];for(const b of P.b)for(const [ox,oz,yaw,y0,q] of b.w){n+=q.p.length;const sized=new Set();if(q.s)for(let i=0;i<q.s.length;i+=4)sized.add(q.s[i]);
  q.p.forEach((p,i)=>{const m=ids.get(P.parts[p]);if(!m)return;if(m.s&&!sized.has(i))wrong.push([b.d,P.parts[p],"크기 없음"]);if(![q.u[i],q.v[i],q.d[i]].every(Number.isFinite))wrong.push([b.d,P.parts[p],"값"]);if(q.v[i]<0||q.d[i]<-7500||q.d[i]>4500)wrong.push([b.d,P.parts[p],q.v[i],q.d[i]]);});}
ok("한 줄이 60KB 이하(한 번에 읽는 양)",L.every(l=>l.length<60000),Math.max(...L.map(l=>l.length)));ok("적힌 개수와 같다",P.n===n,[P.n,n]);ok("자리 값이 모두 쓸 수 있다",!wrong.length,wrong.slice(0,6));ok("60동 넘게 놓였다",P.b.length>60&&n>4000,{b:P.b.length,n});
const glass=["301","302","62-1","151"];ok("유리 건물에는 실외기가 거의 없다",glass.every(d=>{const b=P.b.find(b=>b.d===d);return !b||b.w.reduce((a,w)=>a+w[4].p.filter(p=>/^ac-[12]fan/.test(P.parts[p])).length,0)<12;}));
if(process.argv[2]&&/^http/.test(process.argv[2]))(async()=>{
  const {chromium}=require("playwright"),b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{const p=await b.newPage({viewport:{width:900,height:560}}),errs=[];p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>{if(m.type()==="error"||/KitFacade|Kit /.test(m.text()))errs.push(m.text().slice(0,200));});
    await p.goto(process.argv[2]+"?server=off&tut=0&mode=single&role=student&sw=0",{waitUntil:"commit"});await p.waitForFunction(()=>window.__g&&__g.renderer,null,{timeout:400000});
    await p.evaluate(()=>{const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};window.requestIdleCallback=f=>setTimeout(()=>f({timeRemaining:()=>30,didTimeout:false}),0);});// 소프트웨어 렌더링이 느려 모듈 짓기가 막히지 않게 드문드문 그린다
    await p.waitForFunction(()=>window.KitFacade&&KitFacade.ready,null,{timeout:800000});
    const r=await p.evaluate(()=>{const f=Kit.families.facade,G=__g,T=THREE,ray=new T.Raycaster(),out={stats:KitFacade.stats,waiting:KitFacade.waiting(),n:f.n,hit:0,miss:[],tried:0};
      // 벽에 붙는 부품을 골라 1.2m 앞에서 벽 쪽으로 광선을 쏜다
      const wall=new Set(["dp-round","dp-rect","ac-bracket","vent-cap","louver","box-elec","door-steel","conduit","hole-cap","coping"].map(id=>f.idx.get(id)));
      const meshes=[];G.scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.visible&&!o.userData.kit&&o.geometry?.attributes?.position)meshes.push(o);});
      for(let k=0,i=0;i<f.n&&out.tried<60;i+=Math.max(1,Math.floor(f.n/900))){if(!wall.has(f.part[i])||!f.on[i])continue;k++;const R=f.rows,a=i*12,q=new T.Quaternion(R[a+4],R[a+5],R[a+6],Math.sqrt(Math.max(0,1-R[a+4]**2-R[a+5]**2-R[a+6]**2))),n=new T.Vector3(0,0,1).applyQuaternion(q);
        const o=new T.Vector3(R[a],R[a+1]+(f.parts[f.part[i]].id==="coping"?-.3:.25),R[a+2]).addScaledVector(n,1.2);ray.set(o,n.clone().negate());ray.far=1.6;const near=meshes.filter(m=>{const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();return g.boundingSphere.center.clone().applyMatrix4(m.matrixWorld).distanceTo(o)<g.boundingSphere.radius+2;});
        const h=ray.intersectObjects(near,false);out.tried++;if(h.some(x=>Math.abs(x.distance-1.2)<.14))out.hit++;else out.miss.push([f.parts[f.part[i]].id,+o.x.toFixed(1),+o.y.toFixed(1),+o.z.toFixed(1),h[0]&&+(h[0].distance-1.2).toFixed(2)]);}
      return out;});
    ok("모두 놓였다",r.stats.placed>3000&&!r.stats.skipped.length,{...r.stats,waiting:r.waiting});ok("8ms 넘게 걸린 조각이 드물다(3ms 씩 나눠 놓는다. 바쁜 시험 기계에서 끼어든 시간을 감안해 8%까지)",r.stats.slow<=Math.max(2,r.stats.steps*.08),{slow:r.stats.slow,steps:r.stats.steps,max:r.stats.max,ms:r.stats.ms});
    ok("부품 뒤에 실제 벽이 있다(표본 9할 이상)",r.hit>=r.tried*.9,{hit:r.hit,tried:r.tried,miss:r.miss.slice(0,8)});const lamp=await p.evaluate(async()=>{const G=__g,out=[];G.setSpeed?.(0);for(const [m,on] of [[23*60,1],[13*60,0]]){G.t=28*1440+m;let v=-1;for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,1000));v=Kit.uniforms.uKitS.value.x;if(on?v>.8:v<.1)break;}out.push(+v.toFixed(2));}return out;});
    ok("밤에는 현관 등이 켜지고 낮에는 꺼진다",lamp[0]>.8&&lamp[1]<.1,lamp);ok("오류 없음",!errs.length,errs.slice(0,5));
  }catch(e){ok("끝까지 돌았다",false,String(e).slice(0,300));}await b.close();process.exit(bad?1:0);
})();else process.exitCode=bad?1:0;

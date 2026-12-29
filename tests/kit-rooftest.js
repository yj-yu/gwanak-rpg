/* 옥상 설비(kit-roof.js, kit/roof-layout.json) 점검
   node tests/kit-rooftest.js                              자리표와 놓기만, 브라우저 없이 몇 초
   node tests/run.js tests/kit-rooftest.js <출력폴더>       게임 안에서도 본다(GFX=low 휴대폰 품질, SHOT=1 화면 저장) */
"use strict";
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),ROOT=path.resolve(__dirname,'..'),rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++;};
const url=/^http/.test(process.argv[2]||'')?process.argv[2]:null,out=process.argv[3]||'.';

const parts=()=>['roof','roof-more'].flatMap(f=>{const b=zlib.gunzipSync(fs.readFileSync(path.join(ROOT,`kit/${f}.kit.gz`))),n=b.readUInt32LE(4);return JSON.parse(b.subarray(8,8+n).toString('utf8')).parts;});
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const edge=(x,z,P)=>{let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return m;};

// 진짜 kit.js 와 kit-roof.js 를 화면 없이 돌려 무엇이 어디에 놓이는지 본다
async function place(roofs,BY){
  const puts=[],err=[],w={location:{search:'?gfx=low',href:'http://x/'},document:{currentScript:{src:'http://x/kit.js'},hidden:false},navigator:{userAgent:''},performance,URLSearchParams,URL,Response,Blob,ReadableStream,DecompressionStream,TextDecoder,addEventListener(){},setTimeout:(f,t)=>setTimeout(f,0),clearTimeout,setInterval(){},Math,Map,Set,JSON,Object,Array,Promise,console:{warn:(...a)=>err.push(a.map(q=>q&&q.stack||q).join(' ')),log(){}},
    fetch:async u=>{const f=String(u).replace(/^http:\/\/x\//,'').split('?')[0],b=fs.readFileSync(path.join(ROOT,f));return {ok:true,json:async()=>f==='kit/roof-layout.json'?{roofs}:JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};}};w.window=w.self=w.globalThis=w;vm.createContext(w);vm.runInContext(rd('three.min.js'),w);err.length=0;
  w.RoofKit={on:true,own:d=>!!roofs[d]};vm.runInContext(rd('kit.js'),w,{filename:'kit.js'});w.Kit.scene={add(){}};w.Kit.renderer={domElement:new EventTarget(),capabilities:{isWebGL2:true},getContext:()=>({getExtension:()=>null,isContextLost:()=>false})};{const orig=w.Kit.batch;w.Kit.batch=n=>{const b=orig(n),put=b.put;b.put=(id,x,y,z,o={})=>{puts.push([id,x,y,z,o]);return put(id,x,y,z,o);};return b;};}
  const cam={position:{x:0,y:0,z:0},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,500,0,1]}};w.__g={scene:null,camera:cam,BYDONG:BY,B:[...BY.values()]};vm.runInContext(rd('kit-roof.js').replace('window.__g.scene&&','').replace('G.scene.add(m)','0'),w,{filename:'kit-roof.js'});const K=w.KitRoof;for(let i=0;i<600&&!K.ready;i++)await new Promise(r=>setTimeout(r,10));
  return {w,K,puts,err,cam};
}

async function plain(){
  const J=JSON.parse(rd('kit/roof-layout.json')).roofs,D=JSON.parse(rd('campus.json')),own=/dongs:new Set\("([^"]+)"/.exec(rd('buildings.js'))[1].split(' '),keys=Object.keys(J);
  ok(own.length===keys.length&&own.every(d=>J[d]),`buildings.js 의 RoofKit 동 목록이 자리표와 같음 ${own.length} / ${keys.length}`);
  const PT=parts(),mode=Object.fromEntries(PT.map(p=>[p.id,p.s||'']));
  const BY=new Map();for(const b of D.b)if(b.d&&!BY.has(b.d))BY.set(b.d,{dong:b.d,p:b.p,c:b.c,h:b.h,ground:100,top:100+b.h});
  D.b.forEach((b,i)=>{if(!b.d)BY.set('@'+i,{dong:null,i,p:b.p,c:b.c,h:b.h,ground:100,top:100+b.h});});// 동 번호 없는 건물
  const {w,K,puts,err,cam}=await place(J,BY);
  const N=keys.reduce((n,d)=>n+J[d].items.length,0);ok(K.ready&&!K.stats.error&&!err.length,'오류 없이 놓음 '+(K.stats.error||err[0]||''));ok(K.stats.roofs===keys.length&&K.stats.items===N,`${K.stats.roofs}동, 항목 ${K.stats.items} / ${N}, 부품 ${puts.length}`);
  // Count only real initial placements, before near-roof floors are added.
  const initial=w.Kit.families.roof,extra=w.Kit.families['roof-more']?.n||0;
  ok(K.stats.parts>0&&initial?.n+extra===K.stats.parts&&initial.cap>=initial.n&&initial.cap<=K.stats.parts*1.3,
    `옥상 배치 표 ${initial?.n} / ${initial?.cap}`);
  ok(puts.every(q=>q[0] in mode),'모르는 부품 없음 '+[...new Set(puts.filter(q=>!(q[0] in mode)).map(q=>q[0]))]);
  ok(puts.every(([,x,y,z,o])=>[x,y,z,...(o.size||[]),...(o.q||[]),...[].concat(o.s??[])].every(Number.isFinite)&&(o.size||[].concat(o.s??[])).every(v=>v>0)),'자리와 크기가 올바른 수');
  const st=new Set(PT.filter(p=>p.s).map(p=>p.id));ok(puts.every(q=>!st.has(q[0])||q[4].size),'늘어나는 부품에는 크기가 있음');
  const kinds=new Set(K.kinds),odd=[],off=[],far=[];for(const d of keys){const r=J[d],b=BY.get(d);if(!b){odd.push(d);continue;}if(r.y.length!==r.items.length)odd.push(d+' y');
    r.items.forEach((q,i)=>{if(!kinds.has(q[0]))odd.push(d+' '+q[0]);if(d!=='62-1'&&!pip(q[1],q[2],b.p)&&edge(q[1],q[2],b.p)>.6)off.push(`${d}:${q[0]}`);const y=[].concat(r.y[i])[0];if(!(y>1.5&&y<b.h+36))far.push(`${d}:${q[0]} ${y}`);});}
  ok(!odd.length,'종류와 높이 줄 '+odd.slice(0,6));ok(!off.length,'설비 가운데가 건물 밖인 것(62-1 은 모듈 건물이 외곽선보다 넓어 뺌) '+off.slice(0,8));ok(!far.length,'높이가 이상한 것(비탈 건물은 땅에서 36m 까지 더 높다) '+far.slice(0,8));
  // 구워 둔 바닥 면(f): 칸 안에 들고, 설비가 앉은 높이와 맞는다. 다시 구우려면 게임에서 __roofBake=1 로 CampusDressing.rebuild() 하고 roofAt(동).f 를 모은다
  {const F=keys.filter(d=>J[d].f),out=[],lift=[];for(const d of F){const r=J[d],[,,lv,q]=r.f,P=BY.get(d).p;let bl=0,an=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const x=P[i][0]-P[j][0],z=P[i][1]-P[j][1],l=Math.hypot(x,z);if(l>bl){bl=l;an=Math.atan2(z,x);}}
      const c=Math.cos(an),s=Math.sin(an),[X,Z]=BY.get(d).c,U=P.map(p=>[(p[0]-X)*c+(p[1]-Z)*s,-(p[0]-X)*s+(p[1]-Z)*c]),w=(Math.max(...U.map(a=>a[0]))-Math.min(...U.map(a=>a[0])))*2+5,h=(Math.max(...U.map(a=>a[1]))-Math.min(...U.map(a=>a[1])))*2+5;
      for(let k=0;k<q.length;k+=5)if(!(lv[q[k]]>1&&q[k+1]>=0&&q[k+2]>=0&&q[k+3]>0&&q[k+4]>0&&q[k+1]+q[k+3]<=w&&q[k+2]+q[k+4]<=h)){if(!/^62/.test(d))out.push(d);break;}/* 62, 62-1 은 모듈이 외곽선을 바꾼다 */
      r.items.forEach((it,i)=>{if(!r.on?.includes(i)&&!Array.isArray(r.y[i])&&!lv.some(y=>Math.abs(y-r.y[i])<.2))lift.push(`${d}:${it[0]} ${r.y[i]}`);});}
    ok(F.length>keys.length*.9&&!out.length,`구워 둔 바닥 면 ${F.length}동 `+out.slice(0,6));ok(lift.length<=N*.03,`바닥 면과 높이가 다른 설비 ${lift.length} `+lift.slice(0,6));}
  // 바닥 표정: 평평한 지붕 칸 하나로
  const d=keys.find(k=>J[k].items.length>4),b=BY.get(d),x0=Math.min(...b.p.map(p=>p[0])),z0=Math.min(...b.p.map(p=>p[1])),nu=Math.ceil((Math.max(...b.p.map(p=>p[0]))-x0)*2)+2,nv=Math.ceil((Math.max(...b.p.map(p=>p[1]))-z0)*2)+2,g={c:1,s:0,cx:0,cz:0,u0:x0-.5,v0:z0-.5,nu,nv,mask:new Uint8Array(nu*nv),occ:new Uint8Array(nu*nv)},lv={y:b.top},n0=puts.length;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)if(pip(g.u0+(i+.5)/2,g.v0+(j+.5)/2,b.p))g.mask[j*nu+i]=1;K.mark(d,g);const occ=g.occ.reduce((a,v)=>a+v,0);for(const _ of K.near(d,b,g,(q,k)=>q.mask[k]?lv:null));
  const F=puts.slice(n0),c=id=>F.filter(q=>q[0]===id).length;ok(occ>20&&c('seam')>4&&c('stain')>2,`${d}동 바닥: 이음 ${c('seam')}, 물 자국 ${c('stain')}, 드레인 ${c('drain')}`);
  // 밑에서 안 보이는 것 쉬기: 위에서는 모두 켜지고, 땅에서는 난간 뒤 낮은 것이 꺼지고, 다시 올라가면 되돌아온다
  const f=w.Kit.families.roof,on=()=>{let n=0;for(let i=0;i<f.n;i++)n+=f.on[i];return n;};K.sight(true);const up=on();cam.matrixWorld.elements[13]=101.7;K.sight(true);const dn=on();cam.matrixWorld.elements[13]=500;K.sight(true);ok(up===f.n&&dn<up*.95&&dn>up*.2&&on()===up,`시선 가림: 위 ${up}, 땅 ${dn}, 다시 위 ${on()}`);
  // 자리표에 아직 안 쓰는 종류까지 하나씩 놓아 본다
  const all=[...K.kinds].map((k,i)=>[k,b.c[0]+i%6*4-10,b.c[1]+Math.floor(i/6)*4-10,k==='pvf'?6:5,3,3,20]),T2=await place({[d]:{base:'grey',items:all,y:all.map(q=>q[0]==='pvf'?[20,.1,.05]:20)}},BY),got=new Set(T2.puts.map(q=>q[0])),left=PT.map(p=>p.id).filter(id=>!got.has(id)&&!['seam','stain','drain','cap-metal','ac-side1','ac-side2','ac-top2','hatch'].includes(id));
  ok(!T2.err.length&&!T2.K.stats.error&&T2.K.stats.items===all.length,`종류 ${all.length}가지 모두 놓임 ${T2.err[0]||T2.K.stats.error||''}`);ok(!left.length,'놓는 종류가 없는 부품 '+left);
  const kb=fs.statSync(path.join(ROOT,'kit/roof.kit.gz')).size/1024;ok(kb<300,`묶음 ${kb.toFixed(0)}KB, 부품 ${PT.length}`);
}

async function game(){
  const {chromium}=require('playwright'),low=process.env.GFX==='low',b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:640,height:640}}),errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/\[kit-roof\]|\[dress\] roof|WebGLProgram|Kit:/i.test(m.text())&&m.type()!=='log')errs.push(m.text().slice(0,300));});
  await p.goto(url+'?server=off&tut=0&mode=single&role=student&gfx='+(low?'low':'high'));await p.waitForFunction(()=>window.__g&&window.Roads&&Roads.ready,null,{timeout:240000});
  await p.evaluate(()=>{const r=__g.renderer;window.__rr=r.render;let n=0;r.render=function(...a){if(n++%40===0||a[0]!==__g.scene)return window.__rr.apply(r,a);};});
  await p.waitForFunction(()=>window.KitRoof&&KitRoof.ready,null,{timeout:400000});
  await p.evaluate(()=>{Object.assign(__g.P,{x:-60,z:300,route:[],mt:null});});await p.waitForFunction(()=>window.CampusDressing&&CampusDressing.stats.roofs>3,null,{timeout:240000}).catch(()=>{});await p.waitForTimeout(3000);
  const r=await p.evaluate(()=>{const f=Kit.families.roof,g=__g,o={st:KitRoof.stats,kit:Kit.stats().families.roof,dress:CampusDressing.stats,levels:[]};
    // 가까이 가 본 동에서 구운 높이와 잰 지붕 면의 차이
    for(const [d,R] of KitRoof.roofs){const L=CampusDressing.roofAt(d);if(!L)continue;for(const a of R.at){let m=9;for(const [y] of L.levels)m=Math.min(m,Math.abs(y+.03-a[3]));o.levels.push([d,a[0],+m.toFixed(2)]);}}
    const cam=g.camera;cam.position.set(20,g.hAt(20,420)+60,430);cam.lookAt(-60,g.hAt(-60,320)+12,320);cam.updateMatrixWorld();const I=g.renderer.info,cost=v=>{f.mesh.visible=v;const k=I.autoReset;I.autoReset=false;I.reset();g.renderer.shadowMap.needsUpdate=true;window.__rr.call(g.renderer,g.scene,cam);const q=[I.render.calls,I.render.triangles];I.autoReset=k;return q;};
    const on=cost(true),off=cost(false);f.mesh.visible=true;o.cost=[on[0]-off[0],on[1]-off[1]];return o;});
  console.log(JSON.stringify({...r,levels:r.levels.filter(q=>q[2]>.2).slice(0,20)}));ok(r.st.roofs>100&&!r.st.error,`옥상 ${r.st.roofs}동, 항목 ${r.st.items}, 부품 ${r.st.parts}`);ok(r.levels.length>10&&r.levels.filter(q=>q[2]>.3).length<=r.levels.length*.15,`지붕 면에서 30cm 넘게 뜨거나 묻힌 항목 ${r.levels.filter(q=>q[2]>.3).length} / ${r.levels.length} (옥탑 위에 얹은 것 포함)`);
  ok((r.st.fixed||0)<=20,'놓은 뒤 높이를 고친 항목 '+(r.st.fixed||0));ok(r.cost[0]<=(low?8:14)&&r.cost[1]<=(low?60000:140000),'늘어난 호출과 삼각형 '+r.cost);ok(!errs.length,'오류 없음 '+errs.slice(0,3).join(' | '));
  if(process.env.SHOT)await p.screenshot({path:path.join(out,'kit-roof.png')});await b.close();
}
(async()=>{await plain();if(url)await game();process.exit(bad?1:0);})();

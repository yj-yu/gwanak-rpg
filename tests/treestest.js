#!/usr/bin/env node
/* trees.js 가 다른 모듈의 나무를 넘겨받는 규칙 점검. 게임 없이(tests/treeview.html 위에 가짜 장면을 만들어) 1분 안: node tests/treestest.js
   숲 메시, 구역 단장 색으로 종 알아내기, 수관만 있는 나무와 원기둥 줄기, 겹친 수관, 넘어뜨리기, 치우기, 숨기기, 떼어 내기, 철 바꾸기 */
const http=require("http"),fs=require("fs"),path=require("path");let pw;try{pw=require("playwright");}catch(e){pw=require(process.env.PLAYWRIGHT||"/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,"..");
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript",".webp":"image/webp"};
const sv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{"content-type":TY[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(s);});
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),fail=[];let b,out;
  try{
    b=await pw.chromium.launch({executablePath:process.env.CHROME||exe,args:["--no-sandbox","--use-angle=swiftshader","--use-gl=angle","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
    const p=await b.newPage({viewport:{width:320,height:200}});p.on("pageerror",e=>fail.push(String(e).slice(0,400)));p.on("console",m=>{if(m.type()==="error"||/Trees/.test(m.text()))/404|deprecated/.test(m.text())||fail.push(m.text().slice(0,400));});
    await p.goto(`http://127.0.0.1:${sv.address().port}/tests/treeview.html?treeview=1&gfx=low`);await p.waitForFunction("window.ready",null,{timeout:120000});
    out=await p.evaluate(async()=>{
      const T=THREE,bad=[],say=(c,m)=>{if(!c)bad.push(m);},wait=ms=>new Promise(k=>setTimeout(k,ms)),box=new T.BoxGeometry(1,1,1);
      const season=async s=>{document.body.dataset.season=s;await wait(700);for(let i=0;i<200&&Trees.busy();i++)await wait(50);};
      const settle=async()=>{Trees.scan();await wait(650);for(let i=0;i<200&&Trees.busy();i++)await wait(50);};
      const make=(name,wood,n,fill,parent)=>{const g=box.clone();if(wood)g.userData={wood};const m=new T.InstancedMesh(g,new T.MeshLambertMaterial(),n);m.name=name;const o=new T.Object3D(),c=new T.Color();for(let i=0;i<n;i++){o.rotation.set(0,0,0);o.scale.set(1,1,1);c.set(0xffffff);fill(o,i,c);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c);}(parent||S).add(m);return m;};
      await season("spring");
      window.__g={scene:S,renderer:R,camera:C,P:{x:0,z:0},campusTrees:null,hAt:()=>0};window.Forest={densAt:(x,z)=>x<-500?1:0};window.Roads={surfaceH:()=>0};
      const base=()=>Trees.count(),b0=base();
      // 1 숲과 공원
      const wood=k=>({kind:k,height:8.1,width:7.3,crownOnly:false,shrub:false}),broad=make("",wood("broad"),300,(o,i)=>{o.position.set(i<150?-600-(i%15)*6:600+(i%15)*6,0,Math.floor(i/15)*6);o.scale.setScalar(i%50===0?0:1);});
      const shrub=make("hedge",{kind:"boxwood",height:1,width:1,shrub:true},20,(o,i)=>o.position.set(i,0,900));
      await settle();say(base()-b0===294,"숲 나무 수 "+(base()-b0));say(broad.layers.mask===0,"원래 메시를 숨기지 않음");say(shrub.layers.mask!==0,"관목까지 가져감");
      const near=Trees.near(-640,60,400);say(near.length>100&&near.filter(t=>t.sp==="oak").length>near.length*.4,"숲은 참나무가 많아야 "+near.filter(t=>t.sp==="oak").length+"/"+near.length);
      // 2 구역 단장의 색과 폭에서 종 알아내기
      const TR={zelkova:[.88,["#9fd36a",.25]],cherry:[.95,[["#ffd1e0","#ffc2d6","#fbe3ec","#f7b6cc"],.82]],maple:[.82,["#b2d873",.35]],ginkgo:[.52,["#c2de70",.4]],oak:[.76,["#aacb66",.3]],magnolia:[.74,[["#faf3ea","#f6e3e6"],.85]],pine:[.66],metasequoia:[.42,["#b9d67a",.35]],fir:[.46]},c2=new T.Color(),K=Object.keys(TR);
      const paint=(k,r,c)=>{const t=TR[k],h=(r*7919)%1;c.setRGB(.80+.17*h,.83+.17*h,.80+.17*h);const q=t[1];if(!q){if(k==="fir")c.multiply(c2.setRGB(.80,.90,.90));return;}const l=Array.isArray(q[0])?q[0][Math.floor(h*q[0].length)]:q[0];c.lerp(c2.set(l),q[1]*(.8+.2*((h*13)%1)));};
      const pool=(name,list,W,H)=>make(name,null,list.length*40,(o,i,c)=>{const k=list[Math.floor(i/40)],h=10,w=h*TR[k][0]*(.9+.2*((i*.37)%1));o.position.set(K.indexOf(k)*30,0,2000+(i%40)*8);o.scale.set(w/W,h/H,w/W);paint(k,((i*.7391)%1),c);});
      const d1=pool("dress-broad",["zelkova","cherry","maple","ginkgo","oak","magnolia"],7.3,8.1),d2=pool("dress-pine",["pine","metasequoia","fir"],6.13,9.2);await settle();
      const score={};for(const k of K){const l=Trees.near(K.indexOf(k)*30,2160,170).filter(t=>Math.abs(t.x-K.indexOf(k)*30)<1);score[k]=+(l.filter(t=>t.sp===k).length/Math.max(1,l.length)).toFixed(2);}
      for(const k of K)say(score[k]>.95,k+" 알아보기 "+score[k]);
      // 구역 단장은 움직일 때마다 차례를 바꿔 다시 채운다: 나무가 깜박이지 않고 자리표도 그대로여야 한다
      {const A=d1.instanceMatrix.array,C=d1.instanceColor.array,n=d1.count,a0=A.slice(),c0=C.slice(),before=base(),st=Trees.stamp;let low=1e9;
        for(let i=0;i<n;i++){A.set(a0.subarray((n-1-i)*16,(n-i)*16),i*16);C.set(c0.subarray((n-1-i)*3,(n-i)*3),i*3);}d1.instanceMatrix.needsUpdate=true;d1.instanceColor.needsUpdate=true;
        for(let i=0;i<40;i++){await new Promise(requestAnimationFrame);low=Math.min(low,base());}say(low===before,"차례만 바뀌었는데 나무가 사라짐 "+low+"/"+before);say(Trees.stamp===st,"차례만 바뀌었는데 자리표를 고쳐 씀");
        d1.count=n-40;await settle();say(base()===before-40,"둘레를 벗어난 나무 "+(before-base()));d1.count=n;await settle();say(base()===before,"돌아온 나무 "+base()+"/"+before);}
      await season("summer");const again=Trees.near(30,2160,170).filter(t=>Math.abs(t.x-30)<1);say(again.every(t=>t.sp==="cherry"),"여름에도 벚나무로 남아야");
      // 3 수관만 있는 나무: 줄기 하나에 하나, 원기둥은 치운다
      const gr=new T.Group();S.add(gr);const tg=new T.CylinderGeometry(.4,.5,1,7).translate(0,.5,0),trunk=new T.InstancedMesh(tg,new T.MeshLambertMaterial(),4),o=new T.Object3D();trunk.name="deck-trunk";for(let i=0;i<4;i++){o.position.set(3000+i*12,0,0);o.scale.set(.5,4,.5);o.updateMatrix();trunk.setMatrixAt(i,o.matrix);}gr.add(trunk);
      const n0=base(),crown=make("deck-crown",{kind:"broad",height:1,width:1,crownOnly:true},8,(o,i)=>{o.position.set(3000+(i>>1)*12+(i&1?.5:0),6,i&1?.3:0);o.scale.set(6,5,6);},gr);await settle();
      say(base()-n0===4,"겹친 수관은 한 그루여야 "+(base()-n0));say(trunk.instanceMatrix.array[5]===0&&trunk.instanceMatrix.array[12]===3000,"원기둥 줄기를 치우지 않음");const one=Trees.near(3000,0,2)[0];say(one&&Math.abs(one.h-8.5)<.2,"수관 나무 키 "+one?.h);
      gr.visible=false;await settle();say(base()===n0,"숨긴 묶음의 나무가 남음");gr.visible=true;await settle();say(base()-n0===4,"다시 보인 묶음의 나무 "+(base()-n0));
      // 3-2 구역 소품(zone-match.js): 줄기와 수관이 따로, 구역이 바뀌면 통째로 다시 채운다. 원기둥은 그리지 않고 줄기 하나가 나무 하나
      {const zg=new T.Group(),c=new T.Color(),list=[["zelkova",9,"#5b4a3c",.75],["plane",9,"#9c958a",.75],["cherry",8,"#4a3830",.7],["maple",7,"#5b4a3c",.55],["ginkgo",10,"#5b4a3c",.38],["pine",9,"#5b4a3c",.5],["willow",10,"#5b4a3c",.62]];S.add(zg);
        const im=(name,g,kind)=>{const m=new T.InstancedMesh(g,new T.MeshLambertMaterial(),40);if(kind)m.geometry.userData={wood:{kind,height:1,width:1,crownOnly:true}};m.name=name;m.count=0;m.setColorAt(0,c.set(0xffffff));zg.add(m);return m;},M={trunk:im("zm-trunk",tg.clone()),crown:im("zm-crown",box.clone(),"broad"),pine:im("zm-pineCrown",box.clone(),"pine"),skirt:im("zm-skirt",box.clone(),"willow")};
        const fill=on=>{const n={trunk:0,crown:0,pine:0,skirt:0},add=(k,x,y,z,sx,sy,col)=>{o.rotation.set(0,0,0);o.position.set(x,y,z);o.scale.set(sx,sy,sx);o.updateMatrix();M[k].setMatrixAt(n[k],o.matrix);M[k].setColorAt(n[k]++,c.set(col||0xffffff));};
          for(const zone of on)list.forEach(([sp,h,col,cw],i)=>{const x=5000+zone*200+i*12,z=30;cw*=h;add("trunk",x,2,z,.08*h,h*(sp==="pine"?.5:sp==="willow"?.42:.48),col);if(sp==="pine")for(let q=0;q<3;q++)add("pine",x+(q?h*.18:0),2+h*(.55+q*.16),z,h*.5,h*.2);else if(sp==="willow"){add("crown",x,2+h*.82,z,cw,h*.42);add("skirt",x,2+h*.86,z,cw,h*.62);}else{add("crown",x,2+h*.48+cw*.32,z,cw,cw*.72);if(h>7)add("crown",x+cw*.3,2+h*.48+cw*.5,z,cw*.6,cw*.5);}});
          for(const k in M){M[k].count=n[k];M[k].visible=n[k]>0;M[k].instanceMatrix.needsUpdate=true;}};
        const z0=base();fill([0]);await settle();const got=Trees.near(5036,30,60).sort((a,b)=>a.x-b.x);say(base()-z0===7,"구역 나무 수 "+(base()-z0));say(got.map(t=>t.sp).join()===list.map(l=>l[0]).join(),"구역 나무 종 "+got.map(t=>t.sp));say(got.every((t,i)=>Math.abs(t.h-list[i][1])<.3&&Math.abs(t.y-2)<.01),"구역 나무 키 "+got.map(t=>t.h));say(Object.values(M).every(m=>m.layers.mask===0),"구역 원기둥 줄기를 그대로 그림");
        fill([1,0]);let low=1e9;for(let i=0;i<30;i++){await new Promise(requestAnimationFrame);low=Math.min(low,base());}await settle();say(low>=z0+7,"구역이 늘 때 나무가 깜박임 "+(low-z0));say(base()-z0===14,"구역 둘 "+(base()-z0));fill([1]);await settle();say(base()-z0===7,"떠난 구역의 나무 "+(base()-z0));zg.removeFromParent();await settle();say(base()===z0,"구역을 떼어 냄 "+(base()-z0));}
      // 4 넘어뜨리기와 치우기
      const row=()=>{const Rw=Trees.rows;for(let i=0;i<Rw.n;i++)if(Rw.on[i]&&Math.abs(Rw.x[i]-606)<.01&&Math.abs(Rw.z[i])<200&&Math.abs(Rw.a[i*12+2]-60)<.01)return i;return -1;},r0=row();say(r0>=0,"찾는 나무 없음");
      o.position.set(606,0,60);o.scale.setScalar(1);o.rotation.set(0,0,Math.PI/2);o.updateMatrix();broad.setMatrixAt(151,o.matrix);broad.instanceMatrix.needsUpdate=true;await settle();
      {const a=Trees.rows.a,i=row();say(i>=0&&Math.hypot(a[i*12+4],a[i*12+6])>.5,"넘어진 나무가 서 있음");}
      const n1=base();broad.setMatrixAt(151,new T.Matrix4().makeScale(0,0,0));broad.instanceMatrix.needsUpdate=true;await settle();say(base()===n1-1,"치운 나무가 남음");
      broad.count=100;await settle();say(base()<n1-150,"count 를 줄여도 남음");d1.removeFromParent();d2.removeFromParent();const n2=base();await settle();say(base()<=n2-360,"떼어 낸 메시의 나무가 남음 "+(n2-base()));
      {const n3=base();gr.removeFromParent();await settle();say(base()===n3-4,"떼어 낸 묶음 안의 나무가 남음 "+(n3-base()));S.add(gr);await settle();say(base()===n3,"다시 붙인 묶음 "+(base()-n3));}
      // 5 밑가지 올리기: 찻길 3m 안의 나무와 로드뷰로 본 가로수만. 바늘잎나무는 그대로, 어린나무는 키의 0.36배까지
      {const at=x=>Trees.near(x,0,.5)[0],T2=(x,sp,h)=>({sp,x,y:0,z:0,h});window.CampusDressing={seen:x=>x===9050};Trees.set("lift",[T2(9006,"ginkgo",8),T2(9012,"ginkgo",8),T2(9050,"zelkova",8.4),T2(8994.5,"pine",4),T2(9005.5,"maple",4),{...T2(9100,"ginkgo",8),up:2.5}]);
        say(at(9006).up===0,"길을 놓기 전인데 밑가지를 올림");say(Math.abs(at(9050).up-2.8)<.01,"로드뷰로 본 가로수 "+at(9050).up);say(at(9100).up===2.5,"적은 높이 "+at(9100).up);
        window.Roads={surfaceH:()=>0,ready:true,isRoad:x=>Math.abs(x-9000)<4};await wait(700);say(Math.abs(at(9006).up-2.9)<.11,"길이 놓인 뒤 길가 은행나무 "+at(9006).up);say(at(9012).up===0,"길에서 먼 나무까지 올림");say(at(8994.5).up===0,"소나무까지 올림");say(Math.abs(at(9005.5).up-1.4)<.06,"어린 단풍 "+at(9005.5).up);
        say(at(9006).sp==="ginkgo"&&at(9005.5).sp==="maple","종 번호가 바뀜");Trees.set("lift",null);}
      await season("winter");await season("autumn");const s=Trees.stats();say(!s.errors,"오류 "+s.errors+" "+(s.error||""));
      return {bad,score,trees:s.trees,sources:s.sources,season:s.season};
    });
  }catch(e){fail.push(String(e).slice(0,900));}
  if(out){console.log(JSON.stringify({...out,bad:undefined}));fail.push(...out.bad);}await b?.close();sv.close();console.log(fail.length?"실패:\n"+[...new Set(fail)].join("\n"):"통과");process.exit(fail.length?1:0);
});

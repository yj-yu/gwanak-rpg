#!/usr/bin/env node
/* 외벽 부품 자리잡기 1단계: 게임을 한 번 띄워 캠퍼스 건물 둘레의 실제 메시를 동마다 파일 하나로 받아 적는다.
   node tools/blender/kit/facade_dump.cjs <받을 폴더> [동 번호 ...] [--part=1/3]      (10분 안팎, 화면은 그리지 않는다)
   메모리가 모자라 도중에 꺼지면 --part 로 나눠 폴더를 따로 받고, 폴더마다 facade_place.py <폴더> --patch 를 돌린다.
   벽은 그대로고 다른 부품 묶음(kit-*.js)이 놓은 것만 바뀌었으면 --boxes 로 상자 자리만 새로 받는다(kit.json, 3분 안팎).
   건물 모듈마다 벽을 짓는 방법이 달라서(묶음 메시, 가까이 갈 때 생기는 창틀) 외곽선만으로는 벽 면을 알 수 없다. 그래서 동마다
   가까이 가서 창 부품까지 세운 뒤 둘레 6m 안 삼각형을 세계 좌표로 모은다. 다른 부품 묶음(kit-*.js 가 놓은 난간, 의자, 분리수거함 등)은
   네모 상자로 함께 적어 그 앞뒤에는 붙이지 않게 한다. 다음 단계는 facade_scan.py, facade_place.py.
   결과: b<i>.bin(정점, 삼각형), index.json(동, 재질, 물체 이름), t<n>.webp(재질 그림), h<i>.f32(바닥 높이 1m 격자) */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require(process.env.PLAYWRIGHT||"/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,"../../.."),[OUT0,...REST]=process.argv.slice(2),ONLY=REST.filter(a=>!a.startsWith("--")),PART=(/--part=(\d+)\/(\d+)/.exec(REST.join(" "))||[0,1,1]).slice(1).map(Number);if(!OUT0){console.error("받을 폴더를 적어 주세요");process.exit(2);}
const OUT=path.resolve(OUT0);fs.mkdirSync(OUT,{recursive:true});
const TY={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".css":"text/css; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".wasm":"application/wasm"};
const sv=http.createServer(async(q,r)=>{const u=new URL(q.url,"http://x");
  if(q.method==="POST"){const f=path.basename(u.pathname),w=fs.createWriteStream(path.join(OUT,f));q.pipe(w);w.on("finish",()=>r.end("ok"));return;}
  const f=path.join(ROOT,decodeURIComponent(u.pathname));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}
  r.setHeader("content-type",TY[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(r);});
const t0=Date.now(),L=m=>console.log(((Date.now()-t0)/1000|0)+"s "+m);
sv.listen(0,"127.0.0.1",async()=>{let b;const err=[];
  try{
    const exe=process.env.CHROME||["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f));
    b=await pw.chromium.launch({executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
    const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(600000);p.on("pageerror",e=>err.push(e.message.slice(0,200)));p.on("console",m=>{if(/context lost|context restored/i.test(m.text()))err.push(m.text().slice(0,160));});
    await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));
    await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?server=off&tut=0&mode=single&role=student&sw=0&gfx=high&kitfacade=0&bq=0&batch=0&rest=0`,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.__g.renderer,null,{timeout:300000});L("게임 뜸");
    await p.evaluate(()=>{const r=__g.renderer;window.__realRender=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__realRender.apply(r,a);};window.requestIdleCallback=f=>setTimeout(()=>f({timeRemaining:()=>30,didTimeout:false}),0);r.setSize(160,100,false);});
    for(let i=0;i<300;i++){const s=await p.evaluate(()=>({idle:window.IdleMods?IdleMods.done.length+"/"+IdleMods.list.length:"",bq:window.BuildQueue?BuildQueue.pending:0,not:["ZoneArts","ZoneEng","ZoneSouth","ZoneHumSoc","ZoneNatsci","IBKCenter","SKHall","B200","B138","B300","BUILDINGS","RealDetails","ZoneAssets","SculptureStudios"].filter(k=>!(window[k]&&(window[k].ready||k==="SculptureStudios")))}));
      if(i%8===0)L(JSON.stringify(s));const [d,n]=s.idle.split("/");if(d===n&&!s.bq&&!s.not.length)break;
      for(const sel of ['#gm-title [data-a="new"]'])try{const e=p.locator(sel);if(await e.isVisible())await e.click({timeout:1500});}catch(e){}
      try{const e=p.getByRole("button",{name:/합격통지서를 내민다/});if(await e.isVisible())await e.click({timeout:1500});}catch(e){}
      await p.waitForTimeout(1500);}
    L("모듈 준비");
    await p.evaluate(setup,ONLY);
    if(REST.includes("--boxes")){await p.waitForTimeout(15000);L("상자 "+await p.evaluate(()=>window.FD.boxes()));await b.close();sv.close();process.exit(0);}
    const all=await p.evaluate(()=>window.FD.stops.length),first=Math.floor(all*(PART[0]-1)/PART[1]),stops=Math.floor(all*PART[0]/PART[1]);L("둘러볼 곳 "+first+"~"+stops+" / "+all);
    for(let i=first;i<stops;i++){const r=await p.evaluate(i=>window.FD.visit(i),i);if(i%5===0||r.n===0)L(`${i+1}/${stops} ${JSON.stringify(r)}`);}
    L("재질 그림");const r=await p.evaluate(()=>window.FD.finish());L(JSON.stringify(r));
  }catch(e){err.push("FATAL "+(e.stack||e));}
  if(err.length)console.log("문제:",[...new Set(err)].slice(0,8).join("\n"));await b?.close();sv.close();process.exit(err.some(e=>/^FATAL/.test(e))?1:0);
});
function setup(only){
  const G=window.__g,T=THREE,R=G.renderer,PAD=6,FD=window.FD={objs:[],mats:[],texs:[],b:[],stops:[]},matId=new Map(),texId=new Map(),objId=new Map();
  try{G.closeCard?.();}catch(e){}G.setSpeed?.(0);if(window.FieldLink)Object.defineProperty(window.FieldLink,"view",{get:()=>window.streetReviewCamera});
  const post=(n,d)=>fetch("/"+n,{method:"POST",body:d}).then(r=>r.text()),sleep=ms=>new Promise(k=>setTimeout(k,ms));
  const want=G.B.filter(b=>b.inCampus&&b.p.length>2&&(!only.length||only.includes(b.dong)));
  // 40m 안에 건물이 들어오게 가까운 것끼리 묶어 돈다
  const left=new Set(want);
  while(left.size){const s=[...left][0],near=[...left].filter(b=>Math.hypot(b.c[0]-s.c[0],b.c[1]-s.c[1])<45);for(const b of near)left.delete(b);FD.stops.push(near);}
  const tid=t=>{if(!t||!t.isTexture)return -1;if(!texId.has(t)){texId.set(t,FD.texs.length);FD.texs.push(t);}return texId.get(t);};
  const xf=t=>{if(!t)return null;if(t.matrixAutoUpdate)t.updateMatrix();return Array.from(t.matrix.elements,v=>+v.toFixed(6));};
  const mid=m=>{if(!matId.has(m)){matId.set(m,FD.mats.length);let key="";try{key=String(m.customProgramCacheKey()).slice(0,60);}catch(e){}
      FD.mats.push({type:m.type,name:m.name,color:m.color?m.color.getHexString():"ffffff",rough:m.roughness,metal:m.metalness,map:tid(m.map),mapM:xf(m.map),rm:tid(m.roughnessMap),rmM:xf(m.roughnessMap),em:m.emissiveMap?1:0,tr:m.transparent?1:0,op:m.opacity,at:m.alphaTest,side:m.side,vc:m.vertexColors?1:0,key,ud:Object.keys(m.userData||{}).join(",")});}return matId.get(m);};
  const seen=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
  const M=new T.Matrix4(),N=new T.Matrix3(),I=new T.Matrix4(),S=new T.Sphere(),V=new T.Vector3();
  FD.skip={};
  // 다른 부품 묶음이 놓인 상자들: 하나에 정수(cm) 12개 [모서리 x,y,z, 세 변]. 나무와 차는 뺀다
  const kitBoxes=(x0,z0,x1,z1)=>{const out=[],q=new T.Quaternion(),v=new T.Vector3();
    for(const [name,f] of Object.entries(window.Kit?.families||{})){if(!f.n||/facade|tree|nature|veg|car|leaf/.test(name))continue;const R=f.rows,B=f.ball;
      for(let i=0;i<f.n;i++){if(!f.on[i])continue;const c=i*4,r=B[c+3];if(B[c]+r<x0||B[c]-r>x1||B[c+2]+r<z0||B[c+2]-r>z1)continue;
        const a=i*12,p=f.parts[f.part[i]],b=p.box,S=[R[a+8],R[a+9],R[a+10]],lo=[0,1,2].map(k=>b[k]*S[k]),hi=[0,1,2].map(k=>b[k+3]*S[k]);
        if(p.mode>0){lo[0]=-S[0]/2;hi[0]=S[0]/2;}if(p.mode>1){lo[1]=0;hi[1]=S[1];}if(p.mode===3){lo[2]=-S[2]/2;hi[2]=S[2]/2;}
        q.set(R[a+4],R[a+5],R[a+6],Math.sqrt(Math.max(0,1-R[a+4]**2-R[a+5]**2-R[a+6]**2)));const w=(x,y,z)=>v.set(x,y,z).applyQuaternion(q).toArray();
        const o=w(...lo);out.push(...[o[0]+R[a],o[1]+R[a+1],o[2]+R[a+2],...w(hi[0]-lo[0],0,0),...w(0,hi[1]-lo[1],0),...w(0,0,hi[2]-lo[2])].map(e=>Math.round(e*100)));}}
    return out;};
  FD.boxes=async()=>{const o={};let n=0;for(const b of want){const k=kitBoxes(b.bb[0]-2.5,b.bb[1]-2.5,b.bb[2]+2.5,b.bb[3]+2.5);if(k.length){o[b.i]=k;n+=k.length/12;}}await post("kit.json",JSON.stringify(o));return n;};
  FD.visit=async i=>{
    const set=FD.stops[i],cx=set.reduce((a,b)=>a+b.c[0],0)/set.length,cz=set.reduce((a,b)=>a+b.c[1],0)/set.length;let y=0;try{y=Roads.surfaceH(cx,cz);}catch(e){}
    Object.assign(G.P,{x:cx,z:cz,route:[],mt:null});window.streetReviewCamera={eye:[cx,y+30,cz],lookAt:[cx+1,y,cz+30],fov:60,aspect:1.6};G.camera.position.set(cx,y+30,cz);
    let calm=0;for(let k=0;k<60&&calm<4;k++){await sleep(250);G.camera.position.set(cx,y+30,cz);calm=window.BuildQueue?.pending?0:calm+1;}
    G.scene.updateMatrixWorld(true);const list=[];
    G.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes?.position||!o.material)return;const vis=seen(o);
      if(!vis&&!/facade|glaz|frame|canopy|near|detail/i.test(o.name))return;
      if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();S.copy(o.geometry.boundingSphere);if(!o.isInstancedMesh){S.applyMatrix4(o.matrixWorld);if(Math.hypot(S.center.x-cx,S.center.z-cz)>S.radius+140)return;}list.push([o,vis]);});
    let tot=0;
    for(const b of set){const [x0,z0,x1,z1]=[b.bb[0]-PAD,b.bb[1]-PAD,b.bb[2]+PAD,b.bb[3]+PAD],pos=[],nor=[],uv=[],col=[],tri=[],lab=[];let nv=0;
      const near=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
      const add=(o,vis,mw,oid)=>{const g=o.geometry,P=g.attributes.position,Q=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color,ix=g.index,ms=Array.isArray(o.material)?o.material:[o.material];
        const gs=Array.isArray(o.material)&&g.groups.length?g.groups:[{start:0,count:Infinity,materialIndex:0}],dr=g.drawRange,end=Math.min(ix?ix.count:P.count,dr.start+dr.count);N.getNormalMatrix(mw);const map=new Map();
        const vtx=k=>{let q=map.get(k);if(q!==undefined)return q;q=nv++;map.set(k,q);V.fromBufferAttribute(P,k).applyMatrix4(mw);pos.push(V.x,V.y,V.z);if(Q){V.fromBufferAttribute(Q,k).applyMatrix3(N).normalize();nor.push(V.x*127,V.y*127,V.z*127);}else nor.push(0,127,0);
          uv.push(U?U.getX(k):0,U?U.getY(k):0);for(let a=0;a<3;a++)col.push(C?Math.max(0,Math.min(255,(a===0?C.getX(k):a===1?C.getY(k):C.getZ(k))*255)):255);return q;};
        for(const s of gs){const m=ms[s.materialIndex]||ms[0];if(!m||m.visible===false)continue;const id=mid(m);
          for(let k=Math.max(s.start,dr.start);k+2<Math.min(end,s.start+s.count)+0&&k+2<end;k+=3){const a=ix?ix.getX(k):k,c=ix?ix.getX(k+1):k+1,d=ix?ix.getX(k+2):k+2;
            let hit=false;for(const w of [a,c,d]){V.fromBufferAttribute(P,w).applyMatrix4(mw);if(near(V.x,V.z)){hit=true;break;}}
            if(!hit){// 큰 삼각형: 가운데나 상자 겹침으로
              let ax=1e9,az=1e9,bx=-1e9,bz=-1e9;for(const w of [a,c,d]){V.fromBufferAttribute(P,w).applyMatrix4(mw);ax=Math.min(ax,V.x);bx=Math.max(bx,V.x);az=Math.min(az,V.z);bz=Math.max(bz,V.z);}if(ax>x1||bx<x0||az>z1||bz<z0)continue;}
            tri.push(vtx(a),vtx(c),vtx(d));lab.push(id,oid|(vis?0:32768));if(tri.length>6e6)return;}}};
      for(const [o,vis] of list){
        if(!objId.has(o)){objId.set(o,FD.objs.length);const m=[].concat(o.material)[0];FD.objs.push({n:o.name,p:o.parent?.name||"",t:o.type,m:m?.name||m?.type,ud:Object.keys(o.userData||{}).join(","),c:o.count||0,tri:(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3|0,b:o===b.mesh||undefined});}
        const oid=objId.get(o);
        if(o.isInstancedMesh){const s=o.geometry.boundingSphere;let n=0;const each=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;
          for(let k=0;k<o.count;k++){o.getMatrixAt(k,I);M.multiplyMatrices(o.matrixWorld,I);V.copy(s.center).applyMatrix4(M);if(!near(V.x,V.z))continue;const w=Math.hypot(M.elements[0],M.elements[1],M.elements[2]);if(w<1e-5)continue;if(++n*each>400000){FD.skip[o.name||oid]=1;break;}add(o,vis,M.clone(),oid);}}
        else{S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);if(S.center.x+S.radius<x0||S.center.x-S.radius>x1||S.center.z+S.radius<z0||S.center.z-S.radius>z1)continue;add(o,vis,o.matrixWorld,oid);}}
      const nt=tri.length/3,buf=new ArrayBuffer(16+nv*(12+3+8+3)+(4-(nv*26)%4)%4+nt*12+nt*4),h=new Uint32Array(buf,0,4);h[0]=nv;h[1]=nt;let at=16;
      new Float32Array(buf,at,nv*3).set(pos);at+=nv*12;new Float32Array(buf,at,nv*2).set(uv);at+=nv*8;new Int8Array(buf,at,nv*3).set(nor);at+=nv*3;new Uint8Array(buf,at,nv*3).set(col);at+=nv*3;at+=(4-at%4)%4;h[2]=at;new Uint32Array(buf,at,nt*3).set(tri);at+=nt*12;new Uint16Array(buf,at,nt*2).set(lab);
      await post("b"+b.i+".bin",buf);tot+=nt;
      const gx=Math.ceil(x1-x0)+1,gz=Math.ceil(z1-z0)+1,H=new Float32Array(gx*gz*2);for(let q=0;q<gz;q++)for(let w=0;w<gx;w++){const x=x0+w,z=z0+q;let s=0,g=0;try{s=Roads.surfaceH(x,z);g=Roads.groundHeight(x,z);}catch(e){s=g=G.hAt(x,z);}H[(q*gx+w)*2]=s;H[(q*gx+w)*2+1]=g;}
      await post("h"+b.i+".f32",H);
      const nd=k=>k!=null&&G.NODES[k]?[G.NODES[k][0],G.NODES[k][1]]:null;
      FD.b.push({i:b.i,dong:b.dong,name:b.name,fl:b.fl,h:b.h,H:b.H,top:b.top,ground:b.ground,k:b.k,style:b.style,layer:b.layer||0,shelter:b.shelterType||0,wing:b.wingOf||0,custom:!!b.custom,door:nd(b.door),propDoor:nd(b.propDoor),walk:b.walkEntry||null,my:b.mesh.position.y,p:b.mesh?.userData?.facadeOutline||b.p,bb:b.bb,c:b.c,nt,nv,kit:kitBoxes(x0+3,z0+3,x1-3,z1-3),grid:[x0,z0,gx,gz]});}
    await FD.read();return {n:set.length,tri:tot,black:out.filter(o=>o.black).length||undefined,names:set.map(b=>b.dong||b.name||b.i).join(" ")};};
  // 재질 그림은 처음 만났을 때 바로 읽는다(나중에 그림칩에서 내려가거나 비워지는 일이 있다)
  const RT=new T.WebGLRenderTarget(4,4),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene(),mt=new T.ShaderMaterial({uniforms:{t:{value:null},s:{value:0}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:"uniform sampler2D t;uniform float s;varying vec2 u;void main(){vec4 c=texture2D(t,u);if(s>.5)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c.rgb));gl_FragColor=vec4(c.rgb,1.);}",depthTest:false}),q=new T.Mesh(new T.PlaneGeometry(2,2),mt);sc.add(q);q.frustumCulled=false;
  const out=FD.out=[];
  FD.read=async()=>{const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;
    for(let i=out.length;i<FD.texs.length;i++){const t=FD.texs[i],im=t.image||{};let w=im.width||im.videoWidth||1024,h=im.height||im.videoHeight||1024;const k=Math.min(1,2048/Math.max(w,h));w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k));
      try{const go=()=>{RT.setSize(w,h);mt.uniforms.t.value=t;mt.uniforms.s.value=t.colorSpace===T.SRGBColorSpace?1:0;R.setRenderTarget(RT);window.__realRender.call(R,sc,cam);const px=new Uint8Array(w*h*4);R.readRenderTargetPixels(RT,0,0,w,h,px);R.setRenderTarget(null);let mx=0;for(let a=0;a<px.length;a+=52)mx=Math.max(mx,px[a&~3],px[(a&~3)+1],px[(a&~3)+2]);return [px,mx];};
        let [px,mx]=go();if(mx<3&&!t.isRenderTargetTexture){t.needsUpdate=true;await sleep(50);[px,mx]=go();}// 비었으면 원본에서 한 번 더 올려 본다
        const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d",{willReadFrequently:true}),d=g.createImageData(w,h);for(let y=0;y<h;y++)d.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);g.putImageData(d,0,0);
        const bl=await new Promise(k=>c.toBlob(k,"image/webp",.92));await post("t"+i+".webp",bl);out.push({w,h,wrap:[t.wrapS,t.wrapT],flip:t.flipY,srgb:mt.uniforms.s.value,src:(im.constructor||{}).name,...(mx<3?{black:1}:{})});}catch(e){out.push({err:String(e).slice(0,120)});}}
    R.toneMapping=tm;};
  FD.finish=async()=>{await FD.read();
    await post("index.json",JSON.stringify({b:FD.b,mats:FD.mats,texs:out,objs:FD.objs,skip:FD.skip,roads:G.D.r.map(r=>({t:r.t,p:r.p})),stats:{eng:window.ZoneEng?.stats,nat:window.ZoneNatsci?.stats}}));
    return {b:FD.b.length,mats:FD.mats.length,texs:out.length,bad:out.filter(o=>o.err).length,black:out.filter(o=>o.black).length,objs:FD.objs.length,skip:Object.keys(FD.skip)};};
}

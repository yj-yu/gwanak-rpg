/* asset-lib.js — CC0 에셋 라이브러리 window.AssetLib (2026-11-29 에셋 라이브러리 스레드)
   목록: models/cc0/library.json (tools/asset_lib_build.py가 만든다). 모델: models/cc0/lib/<id>.glb
   모든 모델은 텍스처 없이 정점색, 메시 하나, 바닥 y=0, 가운데 x=z=0, 앞 +Z, 단위 m.
   그래서 재질 하나(assets.js의 정점색 Lambert MAT)를 같이 쓰고, InstancedMesh로 바로 찍을 수 있다.
   처음 로딩에는 아무것도 받지 않는다. get()을 처음 부를 때 그 모델만 받고 캐시한다.

   API (자세한 건 project/memory/gwanak-asset-lib.md)
   - AssetLib.list(cat?)            → Promise<[{id,name,cat,size,tris,bytes,...}]>
   - AssetLib.get(id)               → Promise<{id, entry, geometry, material, make()}>  (지연 로딩, 캐시)
   - AssetLib.make(id, {tint})      → Promise<THREE.Mesh>  (기하, 재질 공유. tint는 색 곱)
   - AssetLib.instance(id, list, {parent, ground, shadow, far, dynamic}) → Promise<THREE.InstancedMesh>
       list: [{x,y,z,ry,s,color}] 또는 THREE.Matrix4. y를 비우면 땅 높이(__g.hAt). far(m)를 주면 카메라가 멀면 숨긴다.
   - AssetLib.setAt(im, i, t)       → 인스턴스 하나 다시 놓기(움직이는 것)
   - AssetLib.near(x, z, r, fn)     → 플레이어가 r m 안에 처음 들어올 때 fn() 한 번(지연 배치). {cancel()}
   - AssetLib.remove(obj)           → 씬에서 빼고 인스턴스 버퍼 정리(공유 기하는 남김), AssetLib.unload(id) → 기하까지 정리
   - AssetLib.stats                 → {loaded, bytes, tris, inst, instances, ms}
   캠퍼스 꾸미기(이 파일 아래쪽): 도서관, 학생회관 앞 자전거 거치대와 자전거, 정문 광장 비둘기, 버들골 까치,
   아크로폴리스 가장자리 축제 천막과 현수막 틀, 강아지 산책 주민 2명. 모두 근처(200m)에 가야 받는다.
   ?alib=0 이면 꾸미기를 끈다(라이브러리 API는 그대로). */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=location.search;
const AL=window.AssetLib={ready:false,items:null,stats:{loaded:0,bytes:0,tris:0,inst:0,instances:0,ms:0}};
const BASE="models/cc0/";
let libP=null,ldP=null,MAT=null;const cache=new Map(),tinted=new Map();
const G=()=>window.__g;
function lib(){return libP||(libP=fetch(BASE+"library.json").then(r=>r.json()).then(j=>{AL.items=j.items;AL.ready=true;return j.items;}));}
function loader(){if(T.GLTFLoader)return Promise.resolve(new T.GLTFLoader());
  return ldP||(ldP=new Promise(res=>{const s=document.createElement("script");s.src="gltf-loader.js";s.onload=()=>res(T.GLTFLoader?new T.GLTFLoader():null);s.onerror=()=>res(null);document.head.appendChild(s);}));}
function mat(){if(MAT)return MAT;const A=window.ASSETS;MAT=(A&&A._lib&&A._lib.MAT)||new T.MeshLambertMaterial({vertexColors:true});return MAT;}
function tintMat(c){const k=new T.Color(c).getHexString();if(!tinted.has(k)){const m=mat().clone();m.color=new T.Color(c);tinted.set(k,m);}return tinted.get(k);}
AL.list=cat=>lib().then(it=>Object.keys(it).map(id=>Object.assign({id},it[id])).filter(e=>!cat||e.cat===cat));
AL.get=id=>{if(cache.has(id))return cache.get(id);
  const p=lib().then(items=>{const e=items[id];if(!e)throw new Error("AssetLib: 없는 id "+id);
    return loader().then(ld=>{if(!ld)throw new Error("AssetLib: GLTFLoader 없음");const t0=performance.now();
      return new Promise((res,rej)=>ld.load(BASE+e.file,gl=>{let geo=null;gl.scene.traverse(o=>{if(o.isMesh&&!geo)geo=o.geometry;});
        if(!geo)return rej(new Error("AssetLib: 메시 없음 "+id));
        gl.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.dispose)o.material.dispose();});
        geo.computeBoundingSphere();AL.stats.loaded++;AL.stats.bytes+=e.bytes||0;AL.stats.tris+=e.tris||0;AL.stats.ms+=Math.round(performance.now()-t0);
        const a={id,entry:e,geometry:geo,material:mat(),make:o=>{const m=new T.Mesh(geo,o&&o.tint!=null?tintMat(o.tint):mat());m.name="alib:"+id;return m;}};res(a);},undefined,rej));});});
  p.catch(()=>cache.delete(id));cache.set(id,p);return p;};
AL.make=(id,o)=>AL.get(id).then(a=>a.make(o));
AL.preload=ids=>Promise.all(ids.map(id=>AL.get(id).catch(()=>null)));
const M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3();
function matOf(t){if(t&&t.isMatrix4)return t;const g=G();const RS=window.Roads&&Roads.ready&&Roads.surfaceH;const y=t.y!=null?t.y:RS?Roads.surfaceH(t.x,t.z):(g&&g.hAt?g.hAt(t.x,t.z):0);// 보이는 면(인도 연석, 고른 노면)
  E.set(t.rx||0,t.ry||0,t.rz||0);Q.setFromEuler(E);const s=t.s||1;S.set(t.sx||s,t.sy||s,t.sz||s);V.set(t.x||0,y,t.z||0);return M4.compose(V,Q,S);}
AL.setAt=(im,i,t)=>{im.setMatrixAt(i,matOf(t));im.instanceMatrix.needsUpdate=true;if(t&&t.color!=null&&im.instanceColor){im.setColorAt(i,new T.Color(t.color));im.instanceColor.needsUpdate=true;}};
const FAR=[];
AL.instance=(id,list,o={})=>AL.get(id).then(a=>{const n=Math.max(1,list.length);const im=new T.InstancedMesh(a.geometry,o.tint!=null?tintMat(o.tint):a.material,n);
  im.name="alib:"+id;im.count=list.length;im.userData.assetId=id;im.userData.__pfDone=1;// placement-fix 일괄 검사 제외(직접 빈자리를 골랐다)
  if(o.dynamic)im.instanceMatrix.setUsage(T.DynamicDrawUsage);
  list.forEach((t,i)=>{im.setMatrixAt(i,matOf(t));if(t&&t.color!=null)im.setColorAt(i,new T.Color(t.color));});
  if(im.instanceColor)for(let i=0;i<list.length;i++)if(list[i]&&list[i].color==null)im.setColorAt(i,new T.Color(1,1,1));
  im.computeBoundingSphere();im.castShadow=!!o.shadow;im.receiveShadow=false;
  const par=o.parent||(G()&&G().scene);if(par)par.add(im);
  if(o.far){
    const entry={o:im,far:o.far},cam=G()?.camera;
    if(cam)updateDistance(entry,cam.position);
    FAR.push(entry);
  }
  AL.stats.inst++;AL.stats.instances+=list.length;return im;});
AL.remove=obj=>{if(!obj)return;if(obj.parent)obj.parent.remove(obj);obj.traverse(o=>{if(o.isInstancedMesh){o.dispose();AL.stats.inst--;AL.stats.instances-=o.count;}});
  for(let i=FAR.length-1;i>=0;i--)if(FAR[i].o===obj)FAR.splice(i,1);};
AL.unload=id=>{const p=cache.get(id);if(!p)return;cache.delete(id);p.then(a=>{a.geometry.dispose();AL.stats.loaded--;}).catch(()=>{});};
// 근처에 가면 한 번 부르기 + 먼 것 숨기기 (0.7초마다 한 번, 매 프레임 일 없음)
// Instanced bounds are in mesh space; a translated parent can move the whole batch.
const farCenter=new T.Vector3();
function updateDistance(entry,position){
  const mesh=entry.o;
  if(mesh.boundingSphere){farCenter.copy(mesh.boundingSphere.center);mesh.localToWorld(farCenter);}
  else mesh.getWorldPosition(farCenter);
  mesh.visible=Math.hypot(position.x-farCenter.x,position.z-farCenter.z)<entry.far;
}
const NEAR=[];
AL.near=(x,z,r,fn)=>{const h={x,z,r,fn,done:false,cancel(){h.done=true;}};NEAR.push(h);return h;};
setInterval(()=>{const g=G();if(!g||!g.camera)return;const c=g.camera.position,p=g.P||c;
  for(const h of NEAR){if(h.done)continue;if(Math.hypot(p.x-h.x,p.z-h.z)<h.r){h.done=true;try{h.fn();}catch(e){console.warn("AssetLib near",e);}}}
  for(const f of FAR)updateDistance(f,c);},700);

/* ═════════ 캠퍼스 꾸미기 ═════════ */
if(/[?&]alib=0/.test(QS))return;
const LOW=(navigator.hardwareConcurrency||8)<=4||(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
let s0=51721;const rnd=()=>{s0=(s0*16807)%2147483647;return (s0-1)/2147483646;};
function ok(x,z,r){const g=G();if(g.buildingAt&&g.buildingAt(x,z,r))return false;const R=window.Roads;if(R&&R.ready&&(R.isRoad(x,z)||(R.isCrosswalk&&R.isCrosswalk(x,z))))return false;return true;}
function door(b){const g=G();if(!b||b.door==null||!g.NODES[b.door])return null;const d=g.NODES[b.door],dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1;return {x:d[0],z:d[1],nx:dx/l,nz:dz/l};}
const root=new T.Group();root.name="asset-lib";root.userData.__pfDone=1;
AL.scene={root,sites:[]};
function start(){const g=G();if(!g||!g.scene||!g.NODES||!window.ASSETS||!ASSETS.ready)return setTimeout(start,600);g.scene.add(root);
  try{bikes(g);}catch(e){console.warn("AssetLib bikes",e);}
  try{birds(g);}catch(e){console.warn("AssetLib birds",e);}
  try{festival(g);}catch(e){console.warn("AssetLib festival",e);}
  try{walkers(g);}catch(e){console.warn("AssetLib walkers",e);}}
setTimeout(start,1500);

// 1) 자전거 거치대와 자전거: 중앙도서관, 학생회관 문 옆 (zone-assets의 경영, 사회대 거치대와 다른 곳)
function bikes(g){for(const b of [g.LIB,g.SU].filter(Boolean)){const rack=window.BuildingGeometry?.libraryApron?.(b)?.rack;
  const d=rack||door(b);if(!d)continue;
  const tx=-d.nz,tz=d.nx;
  if(rack&&![-2,0,2].every(k=>ok(d.x+tx*k,d.z+tz*k,1.2)))continue;
  let site=rack||null;
  for(const off of [6,-6,9,-9,12,-12])for(const out of [6,8,10]){if(site)break;const x=d.x+d.nx*out+tx*off,z=d.z+d.nz*out+tz*off;
    if([-2,0,2].every(k=>ok(x+tx*k,z+tz*k,1.2)))site={x,z};}
  if(!site)continue;const ry=Math.atan2(tx,tz)-Math.PI/2;// 거치대 x축을 건물 벽과 나란히
  AL.scene.sites.push({kind:"bikes",x:site.x,z:site.z,b:b.name});
  AL.near(site.x,site.z,200,()=>{const y=rack?g.standingHeight(site.x,site.z):g.hAt(site.x,site.z);const c=Math.cos(ry),s=Math.sin(ry);const A=[],Bv=[];
    for(let i=0;i<5;i++){if(rnd()<0.25)continue;const lx=-1.6+i*0.8,x=site.x+lx*c,z=site.z-lx*s;(rnd()<0.5?A:Bv).push({x,y,z,ry:ry+(rnd()-0.5)*0.12,color:[0xffffff,0xd8e6ff,0xffe0d8,0xe8ffe0][i%4]});}
    AL.instance("bike_rack",[{x:site.x,y,z:site.z,ry}],{parent:root,far:170});
    if(A.length)AL.instance("bicycle",A,{parent:root,far:150});if(Bv.length)AL.instance("bicycle_b",Bv,{parent:root,far:150});});}}

// 2) 새 무리: 정문 광장 비둘기, 버들골 까치. details.js 비둘기(식당, 학생회관, 도서관 문 앞)에서 40m 넘게 떨어진 곳만
function birds(g){const avoid=[...(g.FOODS||[]),g.SU,g.LIB].filter(Boolean).map(door).filter(Boolean);
  const far=(x,z)=>avoid.every(d=>Math.hypot(d.x-x,d.z-z)>40);
  const flock=(id,cx,cz,n,R)=>{let tries=0;const L=[];while(L.length<n&&tries++<80){const a=rnd()*6.28,r=rnd()*R,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(ok(x,z,0.4)&&far(x,z))L.push({hx:x,hz:z,x,z,y:0,yaw:rnd()*6.28,ph:rnd()*6,fly:0,vx:0,vz:0,vy:0});}
    if(L.length<3)return;AL.scene.sites.push({kind:id,x:cx,z:cz,n:L.length});
    AL.near(cx,cz,200,()=>AL.instance(id,L.map(b=>({x:b.x,z:b.z,ry:b.yaw})),{parent:root,dynamic:true,far:120}).then(im=>{let last=performance.now();
      im.onBeforeRender=()=>{const now=performance.now(),dt=Math.min(0.1,(now-last)/1000);last=now;const p=g.P||g.camera.position,t=now/1000;
        L.forEach((b,i)=>{
          if(!b.fly&&Math.hypot(p.x-b.x,p.z-b.z)<5){b.fly=4+rnd()*4;const a=Math.atan2(b.z-p.z,b.x-p.x)+(rnd()-0.5);b.vx=Math.cos(a)*5;b.vz=Math.sin(a)*5;b.vy=3;b.yaw=Math.atan2(b.vx,b.vz);}
          if(b.fly>0){b.fly-=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y=Math.max(0,b.y+b.vy*dt);b.gy=null;if(b.fly<=0){b.fly=0;b.x=b.hx+(rnd()-0.5)*3;b.z=b.hz+(rnd()-0.5)*3;b.y=0;}}
          if(b.gy==null)b.gy=g.hAt(b.x,b.z);
          const peck=b.fly?0:Math.max(0,Math.sin(t*2.2+b.ph))*0.35;
          AL.setAt(im,i,{x:b.x,y:b.gy+b.y+(b.fly?Math.sin(t*20+i)*0.05:0),z:b.z,ry:b.yaw+(b.fly?0:Math.sin(t*0.4+b.ph)*0.6),rx:peck});});
        im.computeBoundingSphere();};}));};
  const gp=window.Landmarks&&Landmarks.list?Landmarks.list().find(l=>/정문/.test(l.name)):null;
  const gx=gp?gp.x:(g.GATE&&g.GATE[0]),gz=gp?gp.z:(g.GATE&&g.GATE[1]);
  if(gx!=null)flock("pigeon",gx+4,gz+16,LOW?6:10,6);
  if(g.BUDLE&&g.BUDLE.p){let sx=0,sz=0;for(const q of g.BUDLE.p){sx+=q[0];sz+=q[1];}flock("magpie",sx/g.BUDLE.p.length,sz/g.BUDLE.p.length,LOW?4:6,10);}}

// 3) 축제 부스 틀: 아크로폴리스 광장 가장자리에 빈 천막 3동, 현수막 틀, 파라솔 탁자
function festival(g){const lm=window.Landmarks&&Landmarks.list?Landmarks.list().find(l=>l.id==="acro"):null;const cx=lm?lm.x:45,cz=lm?lm.z:262;
  // The point 16 m east of the plaza centre is now the sloping median.
  // Leave both stair flights clear and use the Student Center side instead.
  const flights=!!window.Landmarks?.acroWidth;
  let site=null;
  if(flights){
    const x=8.8,z=280.2,len=Math.hypot(cx-x,cz-z);
    const tx=(cz-z)/len,tz=(x-cx)/len;
    if([-4,0,4].every(o=>ok(x+tx*o,z+tz*o,2)))site={x,z,tx,tz};
  }else for(const r of [16,20,24,12])for(let k=0;k<12&&!site;k++){const a=k/12*6.28,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;const tx=-Math.sin(a),tz=Math.cos(a);
    if([-4,0,4].every(o=>ok(x+tx*o,z+tz*o,2)))site={x,z,tx,tz,a};}
  if(!site)return;AL.scene.sites.push({kind:"festival",x:site.x,z:site.z});
  AL.near(site.x,site.z,200,()=>{const ry=Math.atan2(cx-site.x,cz-site.z);// 앞이 광장 가운데를 본다
    AL.instance("canopy",[-1,0,1].map(o=>({x:site.x+site.tx*o*3.3,z:site.z+site.tz*o*3.3,ry,color:o?0xffffff:0xfff0e0})),{parent:root,far:180});
    const reach=flights?16/Math.hypot(cx-site.x,cz-site.z):1;
    const fx=site.x+(cx-site.x)*reach*.18+site.tx*6.5,fz=site.z+(cz-site.z)*reach*.18+site.tz*6.5;
    AL.make("banner_frame").then(m=>{const grp=new T.Group();grp.add(m);const cv=document.createElement("canvas");cv.width=512;cv.height=128;const c=cv.getContext("2d");
      c.fillStyle="#f7f7f2";c.fillRect(0,0,512,128);c.fillStyle="#1f4e8c";c.font="bold 46px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(I18N.L("관악 축제 부스 자리","Festival booth spot"),256,52);
      c.fillStyle="#555";c.font="26px sans-serif";c.fillText(I18N.L("동아리, 학과 신청은 학생회관에서","Clubs and departments sign up at the Student Center"),256,100);
      const pl=new T.Mesh(new T.PlaneGeometry(3.86,0.96),new T.MeshLambertMaterial({map:new T.CanvasTexture(cv)}));pl.position.set(0,1.75,0.03);grp.add(pl);
      grp.position.set(fx,g.standingHeight(fx,fz),fz);grp.rotation.y=ry;grp.userData.__pfDone=1;root.add(grp);FAR.push({o:grp,far:160});});
    const P=[];const T2=[];for(const o of [-1,1]){const x=site.x+(cx-site.x)*reach*.3+site.tx*o*2.2,z=site.z+(cz-site.z)*reach*.3+site.tz*o*2.2;if(ok(x,z,1.2)){P.push({x,z});T2.push({x,z});}}
    if(P.length){AL.instance("parasol",P,{parent:root,far:150});AL.instance("cafe_table",T2,{parent:root,far:120});}
    const bx=site.x+site.tx*5.6,bz=site.z+site.tz*5.6;if(ok(bx,bz,0.5))AL.instance("trash_bin",[{x:bx,z:bz,ry}],{parent:root,far:110});});}

// 4) 강아지 산책 주민 2명: 버들골, 정문 쪽 보행로를 오간다. 사람은 assets.js 모델(걷기 동작 자동), 강아지는 라이브러리
function walkers(g){if(!g.astar||!g.nearestNode||!ASSETS.makePerson)return;const ends=[];
  if(g.BUDLE&&g.BUDLE.p){const p=g.BUDLE.p;ends.push([p[0],p[Math.floor(p.length/2)]]);}
  const gp=window.Landmarks&&Landmarks.list?Landmarks.list().find(l=>/정문/.test(l.name)):null;if(gp)ends.push([[gp.x+10,gp.z+10],[gp.x+70,gp.z+90]]);
  ends.slice(0,LOW?1:2).forEach(([a,b],k)=>{const path=g.astar(g.nearestNode(a[0],a[1]),g.nearestNode(b[0],b[1]));if(!path||path.length<3)return;
    const pts=path.map(n=>g.NODES[n]);let len=0;const cum=[0];for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);cum.push(len);}
    if(len<20)return;AL.scene.sites.push({kind:"dogwalk",x:pts[0][0],z:pts[0][1],len:Math.round(len)});
    AL.near(pts[0][0],pts[0][1],Math.max(200,len*0.6),()=>{const man=ASSETS.makePerson(k?"admin":"hiker");man.userData.__pfDone=1;root.add(man);
      AL.make("dog",{tint:k?0x6b4a2e:0xf2e6d0}).then(dog=>{dog.userData.__pfDone=1;root.add(dog);
        const lg=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);const leash=new T.Line(lg,new T.LineBasicMaterial({color:k?0xc0392b:0x2c3e50}));leash.frustumCulled=false;root.add(leash);
        let s=rnd()*len,dir=1,last=performance.now(),pause=0;const at=d=>{let i=1;while(i<cum.length-1&&cum[i]<d)i++;const f=(d-cum[i-1])/((cum[i]-cum[i-1])||1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f];};
        let off=[0.7,0.0],cullT=0;const tick=()=>{const now=performance.now(),dt=Math.min(0.1,(now-last)/1000);last=now;
          if(document.hidden){requestAnimationFrame(tick);return;}
          if(!man.visible&&now-cullT<250){requestAnimationFrame(tick);return;}cullT=now;
          const c=g.camera.position,vis=Math.hypot(c.x-man.position.x,c.z-man.position.z)<160;man.visible=dog.visible=leash.visible=vis;
          if(vis){if(pause>0)pause-=dt;else{s+=dir*1.05*dt;if(s>len||s<0){dir=-dir;s=Math.max(0,Math.min(len,s));pause=2+rnd()*3;}}
            const p=at(s),q=at(Math.max(0,Math.min(len,s+dir*0.5)));const yaw=Math.atan2(q[0]-p[0],q[1]-p[1]);
            man.position.set(p[0],g.hAt(p[0],p[1]),p[1]);man.rotation.y=yaw;
            const dpt=at(Math.max(0,Math.min(len,s+dir*1.4)));const sx=Math.cos(yaw)*off[0],sz=-Math.sin(yaw)*off[0];const dx=dpt[0]+sx,dz=dpt[1]+sz;
            const sn=pause>0?0:Math.abs(Math.sin(now/120))*0.04;dog.position.set(dx,g.hAt(dx,dz)+sn,dz);dog.rotation.y=pause>0?yaw+Math.sin(now/900)*0.8:yaw;
            const hand=new T.Vector3(0.28,0.9,0.1).applyEuler(man.rotation).add(man.position);const col=new T.Vector3(0,0.36,0.28).applyEuler(dog.rotation).add(dog.position);
            const pa=lg.attributes.position;pa.setXYZ(0,hand.x,hand.y,hand.z);pa.setXYZ(1,col.x,col.y,col.z);pa.needsUpdate=true;}
          requestAnimationFrame(tick);};tick();});});});}
})();

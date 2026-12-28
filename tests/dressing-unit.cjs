/* 단장 엔진을 브라우저 없이 돌려 본다: node tests/dressing-unit.cjs   (약 20초)
   실제 campus.json 건물과 길, 실제 dressing/*.json 을 가짜 장면(완만한 비탈, 상자 건물)에 지어 오류, NaN, 빈 결과, 자리 규칙(건물, 차도, 출입구, 옥상 높이)을 본다 */
"use strict";
const fs=require('fs'),path=require('path'),vm=require('vm'),ROOT=path.resolve(__dirname,'..'),rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
let bad=0;const ok=(c,m)=>{console.log((c?'통과 ':'실패 ')+m);if(!c)bad++;};
const D=JSON.parse(rd('campus.json')),low=process.argv.includes('low');
const w={location:{search:low?'?gfx=low':'?gfx=high'},document:{hidden:false,body:{dataset:{season:process.env.SEASON||'spring'}},currentScript:null,createElement:()=>({getContext:()=>({clearRect(){},drawImage(){},getImageData:(a,b,W,H)=>({data:new Uint8ClampedArray(W*H*4)})})})},
  performance,URLSearchParams,console,setTimeout,clearTimeout,Promise,Math,Float32Array,Uint8Array,Int8Array,Uint16Array,Uint32Array,Float64Array,Uint8ClampedArray,Map,Set,Object,JSON,Date,
  Image:class{set src(v){setTimeout(()=>this.onload(),0);}},fetch:async u=>({ok:true,json:async()=>JSON.parse(rd(u.split('?')[0]))})};
const timers=[];w.setInterval=f=>timers.push(f);w.window=w.self=w.globalThis=w;vm.createContext(w);
vm.runInContext(rd('three.min.js'),w);vm.runInContext(rd('fleet-specs.js'),w);const T=w.THREE;
const h=(x,z)=>x*.03+z*.02+Math.sin(x*.05)*.8,scene=new T.Scene();
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const seg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};
const B=D.b.map((b,i)=>{const xs=b.p.map(q=>q[0]),zs=b.p.map(q=>q[1]),bb=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],ground=Math.min(...b.p.map(q=>h(...q))),top=ground+b.h;
  const s=new T.Shape(b.p.map(q=>new T.Vector2(q[0],-q[1]))),g=new T.ExtrudeGeometry(s,{depth:b.h,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,ground,0);const mesh=new T.Mesh(g,new T.MeshLambertMaterial());scene.add(mesh);mesh.updateMatrixWorld();return {i,p:b.p,c:b.c,bb,ground,top,dong:b.d,mesh,door:null};});
const at=(x,z)=>B.find(b=>x>=b.bb[0]&&x<=b.bb[2]&&z>=b.bb[1]&&z<=b.bb[3]&&pip(x,z,b.p))||null;
const WD={service:2.6,secondary:6,primary:8,trunk:8,tertiary:4.5,residential:3},cells=new Map();
for(const r of D.r)if(WD[r.t]&&!r.tu)for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],W=WD[r.t];for(let x=Math.floor((Math.min(a[0],b[0])-W)/20);x<=(Math.max(a[0],b[0])+W)/20;x++)for(let z=Math.floor((Math.min(a[1],b[1])-W)/20);z<=(Math.max(a[1],b[1])+W)/20;z++){const k=x+','+z;(cells.get(k)||cells.set(k,[]).get(k)).push([a,b,W]);}}
const road=(x,z)=>(cells.get(Math.floor(x/20)+','+Math.floor(z/20))||[]).some(([a,b,W])=>seg(x,z,a,b)<W);
w.Roads={ready:true,isRoad:(x,z,major)=>!major&&road(x,z),isSidewalk:()=>false,isCrosswalk:()=>false,blocked:road,groundHeight:h,surfaceH:h,vehH:h,roadAt:()=>null,treeSpots:()=>[[0,0]],
  fitTrailGeometrySteps:function*(fill){const b={p:[],n:[],u:[],c:[],i:[],v(x,y,z,a,c,d,u,v,r,g,bl){this.p.push(x,y,z);this.n.push(a,c,d);this.u.push(u,v);this.c.push(r,g,bl);return this.p.length/3-1;},tri(a,c,d){this.i.push(a,c,d);}};yield* fill(b);const g=new T.BufferGeometry();for(const [k,a,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(b.i);return g;}};
{const d=new T.Mesh(new T.SphereGeometry(2600,16,12),new T.MeshLambertMaterial());d.name='하늘 돔';scene.add(d);d.updateMatrixWorld();}
const plane=(W,H)=>new T.PlaneGeometry(W,H,4,4);const mt=new Map();w.WoodlandTrees={geometry:k=>{const g=plane(5,8);g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(25*4),4));return g;},material:k=>{if(!mt.has(k)){const m=new T.MeshLambertMaterial();m.name='woodland-'+k;mt.set(k,m);}return mt.get(k);}};
const cars=[];w.CampusCars={parked:function*(){},place(r,p){cars.push(...p);}};vm.runInContext(rd('fleet-specs.js'),w,{filename:'fleet-specs.js'});w.FleetModels={};
const cam={position:new T.Vector3(0,20,0)};w.__g={B,D,scene,NODES:[],hAt:h,buildingAt:at,BYDONG:new Map(B.filter(b=>b.dong).map(b=>[b.dong,b])),camera:cam,P:{obj:null},dayIdx:()=>28,campusTrees:{broad:{},pine:{}},renderer:{capabilities:{isWebGL2:true}}};
const err=[];w.console={log(){},warn:(...a)=>err.push(a.map(q=>q&&q.stack||q).join(' ')),error:(...a)=>err.push(a.join(' '))};
vm.runInContext(rd('campus-dressing.js'),w,{filename:'campus-dressing.js'});
const C=w.CampusDressing,sleep=t=>new Promise(r=>setTimeout(r,t));
(async()=>{for(let i=0;i<200&&!C.ready;i++)await sleep(50);ok(C.ready&&!C.error&&!C.off,'준비 '+(C.error||''));const t0=Date.now();
  const orig=Date.now;for(let k=0;k<400;k++){const z=C.zones.find(q=>q.state==='wait'||q.state==='load');if(z)cam.position.set((z.bb[0]+z.bb[2])/2,20,(z.bb[1]+z.bb[3])/2);for(const f of timers)f();await sleep(2);if(!z)break;}
  await sleep(1000);for(const b of B)if(b.dong){}
  // 옥상: 자료가 있는 건물마다 찾아간다
  for(const f of fs.readdirSync(path.join(ROOT,'dressing')).filter(f=>/^z/.test(f)))for(const d of Object.keys(JSON.parse(rd('dressing/'+f)).roofs||{})){const b=w.__g.BYDONG.get(d);cam.position.set(b.c[0],20,b.c[1]);for(let i=0;i<3&&!C.roofAt(d);i++){for(const g of timers)g();await sleep(1);}}
  await sleep(1000);for(const f of timers)f();
  const s=C.stats;console.log(JSON.stringify(s),((Date.now()-t0)/1000).toFixed(1)+'초');
  const expected=JSON.parse(rd('dressing/index.json')).zones;
  ok(expected.length>0&&C.zones.length===expected.length&&C.zones.every(z=>z.state==='ready'),'모든 구역 '+C.zones.filter(z=>z.state!=='ready').map(z=>z.id+z.state+(z.err||'')));ok(!err.length&&!s.error,'오류 없음 '+err.slice(0,3).join('\n')+(s.error||''));
  let nan=0,trees=0,badTree=0,low0=0,tris=0;C.root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;for(const a of Object.values(g.attributes))for(let i=0;i<a.array.length;i++)if(!Number.isFinite(a.array[i])){nan++;break;}
    if(o.isInstancedMesh){const m=o.instanceMatrix.array;for(let i=0;i<o.count*16;i++)if(!Number.isFinite(m[i])){nan++;break;}if(/broad|pine/.test(o.name))for(let i=0;i<o.count;i++){const x=m[i*16+12],z=m[i*16+14];trees++;if(at(x,z)||road(x,z))badTree++;if(Math.abs(m[i*16+13]-h(x,z))>.3)low0++;}}
    else tris+=(g.index||g.attributes.position).count/3;});
  ok(!nan,'NaN 없음 '+nan);ok(trees>50&&!badTree&&!low0,`나무 ${trees}, 건물이나 차도 위 ${badTree}, 땅에서 뜬 것 ${low0}`);
  ok(s.roofs>40&&s.roofItems>200,`옥상 ${s.roofs}동, 설비 ${s.roofItems}, 못 놓음 ${s.roofSkip||0}, 못 잰 동 ${s.roofMissed||''}`);
  let lv=0;for(const b of B){const r=b.dong&&C.roofAt(b.dong);if(r&&Math.abs(r.levels[0][0]-b.top)>.02)lv++;}ok(!lv,'옥상 높이가 지붕과 같음 '+lv);
  let up=0,down=0;
  C.root.traverse(o=>{
    if(o.name!=='dress-solid')return;
    const {attributes:a,index}=o.geometry,n=a.normal.array,d=a.aD.array;
    for(let j=0;j<index.count;j+=3){
      const i=3*index.getX(j);
      if(d[i+2]===15||d[i+2]===3){
        if(n[i+1]>100)up++;else if(n[i+1]<-100)down++;
      }
    }
  });
  ok(up>500&&down<up*.001,`옥상 바닥이 위를 봄 ${up}, 뒤집힘 ${down}`);
  ok(cars.length>10&&cars.every(c=>!at(c.x,c.z)),'차 '+cars.length);{const m=cars.filter(c=>!c.still).map(c=>w.FleetSpawn.parkedModel(c.x,c.z));ok(cars.some(c=>c.still==='coach')&&m.includes('g_truck')&&m.includes('g_van'),'차급: 버스 '+cars.filter(c=>c.still).length+', '+[...new Set(m)].join(' '));}ok(tris>1000,'병합 메시 삼각형 '+Math.round(tris));
  await C.rebuild();for(let k=0;k<20;k++){for(const f of timers)f();await sleep(30);}ok(C.zones.some(z=>z.state==='ready')&&!C.stats.error,'다시 짓기');
  process.exit(bad?1:0);})();

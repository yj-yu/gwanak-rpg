/* fleet-kit.js: 블렌더로 만든 상표 없는 차(kit/cars*.kit.gz, 만드는 도구 tools/blender/kit/cars.py)를 게임의 차에 입힌다. window.FleetKit
   - 세워 둔 차(campus-cars.js)는 부품 상자(kit.js)로 한 번에 그린다. 차 한 대 = 차체 왼쪽 반, 거울로 뒤집은 오른쪽 반("이름~", x 배율 -1), 바퀴 넷, 실내.
   - 타거나 움직이는 차(fleet-models.js)는 같은 모양을 보통 메시로 꺼내 쓴다. 문은 따로 열리고 바퀴는 따로 돈다.
     가까우면 차체, 문, 유리, 실내, 바퀴로 나눠 그리고 멀면 통째로 구운 한 덩이(distant)만 그린다.
   - 차종 이름, 치수, 좌석 수(fleet-specs.js, 서버와 공유)는 그대로다. 여기서는 이름마다 어떤 모양을 쓸지만 정한다.
   - 휴대폰(낮음)은 가까운 단계가 없는 작은 묶음(cars-lo, cars-big-lo)만 받는다.
   받기 전이거나 못 받으면 옛 모양을 그대로 쓴다. ?kitcars=0 이나 ?kit=0 이면 끈다. 점검 tests/kit-carstest.js */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(window.location?.search||"");
const API=window.FleetKit={off:!T||!!window.__bare||!window.Kit||window.Kit.off||QS.get("kitcars")==="0",ready:false,has:()=>false,when:()=>Promise.resolve(false)};
if(API.off)return;

/* ───────── 이름마다 쓸 모양 ─────────
   b 차체, w 바퀴(여럿이면 자리마다 돌려 쓴다), k 배율, c 기본 색, x 더 얹는 부품 [부품, x, y, z], share 자리에서 뽑히는 몫(천분율), only 칠을 이 색들로만 */
const TRUCK=[.54,.675,-2.55,.74,.675,-2.55,.09],WHITE=0xe4e6e4;
const SHAPES={
  avante:[{b:"car-compact",w:["wheel-a"],c:0x445eac}],grandeur:[{b:"car-large",w:["wheel-b"],c:0x583638}],
  sonata:[{b:"car-mid",w:["wheel-d"],c:0xb0bbc4,x:[["taxi-sign",0,1.436,-.14]]}],tucson:[{b:"car-suv-s",k:1.045,w:["wheel-c"],c:0xb9afa1}],
  sorento:[{b:"car-suv",k:1.01,w:["wheel-e"],c:0x637078}],ray:[{b:"car-city",w:["wheel-c"],c:0x97b5aa}],modely:[{b:"car-ev",k:1.065,w:["wheel-b"],c:0xd7e0e6}],
  bongo:[{b:"truck-cab",w:["wheel-steel"],c:0xe1e4e2,x:[["truck-box",0,0,0]],lr:TRUCK}],shuttle:[{b:"bus-large",w:["wheel-steel"],c:0xe5e7e2}],
  g_sedan:[{b:"car-compact",w:["wheel-a","wheel-c","wheel-d"]}],
  g_large:[{b:"car-large",w:["wheel-b","wheel-d"],share:560},{b:"car-mid",w:["wheel-d","wheel-b"],share:440}],
  g_suv:[{b:"car-suv",w:["wheel-e","wheel-b"],share:600},{b:"car-suv-s",k:1.03,w:["wheel-c","wheel-a"],share:400}],
  g_hatch:[{b:"car-ev",k:.955,w:["wheel-b","wheel-d"]}],g_kei:[{b:"car-city",w:["wheel-c","wheel-a"]}],g_van:[{b:"car-van",w:["wheel-d","wheel-b"]}],
  g_truck:[{b:"truck-cab",w:["wheel-steel"],x:[["truck-bed",0,0,0]],lr:TRUCK,share:560},{b:"truck-cab",w:["wheel-steel"],x:[["truck-box",0,0,0]],lr:TRUCK,only:[WHITE],share:330},
    {b:"truck-cab",w:["wheel-steel"],x:[["truck-press",0,0,0]],lr:TRUCK,only:[WHITE,0x3f7a58],share:110}]
};
const SCENE={coach:[{b:"bus-mid",w:["wheel-steel"],c:0xe9ebe8}],liner:[{b:"bus-large",w:["wheel-steel"],c:0xe5e7e2}]};// 서 있기만 하는 중형 버스(campus-cars.js 가 자리를 정한다)
const lowNow=()=>{const t=window.Render?.tier;return t?t==="low"||t==="ultralow":QS.get("gfx")==="low"||!!window.__isMobile;};
const LOW=lowNow(),fams=[];
const famOf=id=>fams.find(f=>f.idx.has(id));
const metaOf=b=>famOf(b)?.D.J.cars?.[b];
const usable=(id,v)=>{const s=SHAPES[id]?.[v];return !!s&&!!metaOf(s.b)&&(s.x||[]).every(x=>famOf(x[0]))&&!!famOf(s.w[0]);};
API.has=id=>SCENE[id]?!!metaOf(SCENE[id][0].b):!!SHAPES[id]&&SHAPES[id].every((_,v)=>usable(id,v));
API.ids=Object.keys(SHAPES);

/* ───────── 자리마다 다르게: 모양, 바퀴, 튼 앞바퀴, 때 ───────── */
function bits(x,z,salt){let n=Math.imul(Math.round(x*10)+salt*977,73856093)^Math.imul(Math.round(z*10)-salt*131,19349663);n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);return ((n^(n>>>15))>>>0)/4294967296;}
API.look=(id,x,z)=>{
  const list=SHAPES[id]||SCENE[id];if(!list)return null;let v=0,t=bits(x,z,1)*1000;
  if(list.length>1)for(v=0;v<list.length-1&&(t-=list[v].share)>=0;v++);
  const s=list[v],u=bits(x,z,2),r=bits(x,z,3),seed=Math.floor(bits(x,z,5)*256),steer=r<.34?(r/.34-.5)*.9:0;
  return {v,w:Math.floor(u*s.w.length),rim:u*7%1<.26?0x44484c:u*13%1<.3?0xd6d9db:0xaeb3b6,steer,age:.06+.62*bits(x,z,4)**2,seed};
};
API.paint=(id,look,paint)=>{const o=SHAPES[id]?.[look?.v||0]?.only;return !o||paint===undefined||o.includes(paint)?paint:o[(look?.seed||0)%8===7&&o[1]?1:0];};

/* ───────── 부품을 보통 모양(BufferGeometry)으로 ─────────
   정점: 자리, 법선, 색(선형), surf(거칠기, 금속, 그늘, 종류). 종류 0 보통, 1 차 칠, 2 짙은 유리, 3 앞등, 4 미등, 5 제동등, 8 표시등, 15 맑은 덮개, 16 짙게 비치는 유리 */
const lin=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const ROLE=[0,3,4,5,0,0,8];
const EYE=new T.Matrix4(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3();
// list: [{id,lod,m(행렬),mirror}], pick(문 번호)->넣을지, glass: 0 비치지 않는 것만, 1 비치는 것만, 2 한 덩이(유리도 막힌 것으로), 3 막힌 것 다음에 비치는 것(그룹 둘)
// 삼각형 700개마다 쉰다: 큰 차체도 한 프레임을 잡아먹지 않는다. bake 는 쉬지 않고 끝까지 굽는다
const BITE=2100;
const drain=it=>{for(;;){const r=it.next();if(r.done)return r.value;}};
const bake=(...a)=>drain(bakeSteps(...a));
function* bakeSteps(list,pick,glass,pivot){
  let nv=0;const src=[];
  for(const o of list){
    const f=famOf(o.id);if(!f)continue;const p=f.parts[f.idx.get(o.id)],L=p.lods[Math.min(o.lod,p.lods.length-1)];
    src.push({o,D:f.D,e:p.e/32767,L});nv+=L[3];if(o.mirror){const q=f.parts[f.idx.get(o.id+"~")];if(q){const M=q.lods[Math.min(o.lod,q.lods.length-1)];src.push({o,D:f.D,e:p.e/32767,L:M,flip:true});nv+=M[3];}}
  }
  const P=new Float32Array(nv*3),N=new Int8Array(nv*4),C=new Uint16Array(nv*3),S=new Uint8Array(nv*4),K=new Uint8Array(nv),parts=[[],[]],TB=Kit.uniforms.uKitM.value;let n=0;
  for(const {o,D,e,L,flip} of src){
    const bus=o.id.startsWith("bus-");// 버스 뒷등은 한 칸이 미등과 제동등을 겸한다
    const map=new Int32Array(L[3]).fill(-1),E=(o.m||EYE).elements,sx=flip?-1:1;
    const vert=i=>{
      const j=i-L[2];let k=map[j];if(k>=0)return k;k=map[j]=n++;
      const x=D.P[i*4]*e*sx,y=D.P[i*4+1]*e,z=D.P[i*4+2]*e,a=D.N[i*4]*sx,b=D.N[i*4+1],c=D.N[i*4+2],w=D.P[i*4+3],m=w&63,A=TB[m*2],B=TB[m*2+1],role=Math.floor(D.X[i*2+1]/65535*16),kind=B.w;
      P[k*3]=E[0]*x+E[4]*y+E[8]*z+E[12]-(pivot?pivot[0]:0);P[k*3+1]=E[1]*x+E[5]*y+E[9]*z+E[13]-(pivot?pivot[1]:0);P[k*3+2]=E[2]*x+E[6]*y+E[10]*z+E[14]-(pivot?pivot[2]:0);
      const u=E[0]*a+E[4]*b+E[8]*c,v=E[1]*a+E[5]*b+E[9]*c,t=E[2]*a+E[6]*b+E[10]*c,l=127/(Math.hypot(u,v,t)||1);N[k*4]=Math.round(u*l);N[k*4+1]=Math.round(v*l);N[k*4+2]=Math.round(t*l);
      let R=A.x,g=kind===10?1:kind===1||kind>14&&glass===2?2:kind>14?kind:kind===2?8:0;if(role&&g<2)g=bus&&role===3?4:ROLE[role]||g;if(role===6)g=8;
      for(let h=0;h<3;h++){let q=lin[D.C[i*4+h]];if(g===2)q=[.012,.016,.018][h]+q*.10;C[k*3+h]=Math.min(65535,Math.round(q*65535));}
      if(g===2)R=.045;S[k*4]=Math.round(R*255);S[k*4+1]=Math.round(A.y*255);S[k*4+2]=D.N[i*4+3]+127;S[k*4+3]=g;K[k]=w&16384?1:0;return k;
    };
    const door=i=>{const u=Math.floor(D.X[i*2]/65535*16);return u&&flip?u+1:u;};
    for(const c of [0,1]){// 막힌 면, 비치는 면
      if(glass<2&&c!==glass)continue;const a=L[0]+(c?L[1]:0),b=a+(c?L[4]||0:L[1]),out=parts[glass===2?0:c];
      const bite=(i,end)=>{for(;i<end;i+=3)if(!pick||pick(door(D.idx[i])))out.push(vert(D.idx[i]),vert(D.idx[i+1]),vert(D.idx[i+2]));};
      for(let i=a;i<b;i+=BITE){bite(i,Math.min(b,i+BITE));yield;}
    }
  }
  if(!n)return null;
  const g=new T.BufferGeometry(),I=new (n>65535?Uint32Array:Uint16Array)(parts[0].length+parts[1].length);I.set(parts[0]);I.set(parts[1],parts[0].length);
  g.setAttribute("position",new T.BufferAttribute(P.slice(0,n*3),3));g.setAttribute("normal",new T.BufferAttribute(N.slice(0,n*4),4,true));g.setAttribute("aSurf",new T.BufferAttribute(S.slice(0,n*4),4));
  g.setIndex(new T.BufferAttribute(I,1));if(glass===3){g.addGroup(0,parts[0].length,0);if(parts[1].length)g.addGroup(parts[0].length,parts[1].length,1);}
  g.computeBoundingSphere();g.computeBoundingBox();g.userData.base=C.slice(0,n*3);g.userData.tint=K.slice(0,n);return g;
}
// 칠한 색마다 색 줄만 따로 둔다. 자리와 법선은 같은 버퍼를 나눠 쓴다
function painted(g,hex){
  if(!g)return null;const all=g.userData.all||(g.userData.all=new Map()),key=hex??0xffffff;if(all.has(key))return all.get(key);
  const C=g.userData.base.slice(),K=g.userData.tint,t=[lin[key>>16&255],lin[key>>8&255],lin[key&255]],o=new T.BufferGeometry();
  for(let i=0;i<K.length;i++)if(K[i])for(let h=0;h<3;h++)C[i*3+h]=Math.round(C[i*3+h]*t[h]);
  for(const n of ["position","normal","aSurf"])o.setAttribute(n,g.attributes[n]);o.setAttribute("color",new T.BufferAttribute(C,3,true));o.setIndex(g.index);for(const q of g.groups)o.addGroup(q.start,q.count,q.materialIndex);
  o.boundingSphere=g.boundingSphere.clone();o.boundingBox=g.boundingBox.clone();all.set(key,o);return o;
}

/* ───────── 재질: kit.js 와 같은 거칠기, 그늘, 유리. 앞등과 제동등은 fleet-models.js 의 밤과 제동 값을 따른다 ───────── */
const SURF_V="attribute vec4 aSurf;varying vec4 vSurf;\n",KIND="float fk=floor(vSurf.w+.5);";
function surface(brake,name){
  const m=LOW?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true}),U=FleetModels.uniforms;m.name=name;m.userData.gwTree=1;m.userData.gpKind="car";
  m.onBeforeCompile=sh=>{
    sh.uniforms.fleetNight=U.night;sh.uniforms.fleetBrake=brake;
    sh.vertexShader=SURF_V+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvSurf=vec4(aSurf.xyz/255.,aSurf.w);");
    let f="varying vec4 vSurf;uniform float fleetNight,fleetBrake;\n"+sh.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
{${KIND}
if(fk==3.)totalEmissiveRadiance+=vec3(.78,.91,1.)*(.34+2.6*fleetNight);
else if(fk==4.)totalEmissiveRadiance+=vec3(.10,.001,.003)+vec3(.42,.004,.008)*fleetNight+vec3(1.1,.004,.02)*fleetBrake;
else if(fk==5.)totalEmissiveRadiance+=vec3(1.5,.006,.026)*fleetBrake;
else if(fk==8.)totalEmissiveRadiance+=diffuseColor.rgb*(.10+1.6*fleetNight);}`)
      .replace("#include <aomap_fragment>",`#include <aomap_fragment>
{float ao=mix(1.,vSurf.z,.92);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(1.,ao,.35);
#if defined(STANDARD)
reflectedLight.indirectSpecular*=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+ao,exp2(-16.*vSurf.x-1.))-1.+ao,0.,1.);
#endif
}`);
    if(!LOW)f=f.replace("#include <roughnessmap_fragment>","float roughnessFactor=max(vSurf.x,.045);").replace("#include <metalnessmap_fragment>","float metalnessFactor=vSurf.y;")
      .replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>\n{${KIND}if(fk==2.)material.specularColor=vec3(.085,.10,.105);else if(fk==1.)material.specularColor=max(material.specularColor,vec3(.055));}`);
    sh.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>"fleetKit1"+(LOW?"L":"");return m;
}
function pane(){
  const o={vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true},m=LOW?new T.MeshLambertMaterial(o):new T.MeshStandardMaterial(o);m.name="fleet-kit-glass";m.userData.gwTree=1;m.userData.gpKind="car";
  m.onBeforeCompile=sh=>{
    sh.vertexShader=SURF_V+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvSurf=vec4(aSurf.xyz/255.,aSurf.w);");
    let f="varying vec4 vSurf;\n"+sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>\n{${KIND}diffuseColor.rgb=mix(fk==15.?vec3(.030,.040,.040):vec3(.010,.012,.014),diffuseColor.rgb*.25,.4);}`)
      .replace("#include <opaque_fragment>",`{${KIND}float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);diffuseColor.a=clamp((fk==16.?.62:.20)+f*.7,0.,.96);}\n#include <opaque_fragment>`);
    if(!LOW)f=f.replace("#include <roughnessmap_fragment>","float roughnessFactor=.045;").replace("#include <metalnessmap_fragment>","float metalnessFactor=0.;").replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.085,.10,.105);");
    sh.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>"fleetKitGlass1"+(LOW?"L":"");return m;
}
let MAT=null;
const materials=()=>MAT||(MAT={body:surface(FleetModels.uniforms.zero,"fleet-kit"),mine:surface(FleetModels.uniforms.brake,"fleet-kit-driven"),glass:pane()});
// 내가 모는 차만 제동등이 켜진다(fleet-models.js setActiveLights 가 부른다)
API.active=(root,on)=>{if(!MAT||!root)return;const a=on?MAT.body:MAT.mine,b=on?MAT.mine:MAT.body;root.traverse(o=>{if(!o.isMesh)return;if(o.material===a)o.material=b;else if(Array.isArray(o.material)&&o.material[0]===a)o.material=pair(b);});};
const pairs=new Map(),pair=m=>{if(!pairs.has(m))pairs.set(m,[m,MAT.glass]);return pairs.get(m);};

/* ───────── 움직이는 차 한 대의 본 ───────── */
const shapes=new Map(),pots=new Map();// 다 구운 본, 굽는 중인 본
const at=(k,x,y,z,yaw=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(_v.set(x*k,y*k,z*k),_q.setFromEuler(_e.set(0,yaw,0)),_s.set(sx*k,sy*k,sz*k)).clone();
function wheelsOf(s,M,k,look){// [부품, x, y, z, 오른쪽인지, 앞바퀴인지, 너비 배율, 배율]
  const out=[],w=s.w[(look?.w||0)%s.w.length];
  for(const e of [0,1])for(const side of [1,-1]){const back=M.rearWheel&&!e,R=back?M.rearR:M.R,q=R/.33*k;out.push([back?M.rearWheel:w,side*M.tr[e]*k,R*k,M.ax[e]*k,side<0?1:0,e,q*(back?1:M.ws),q]);}
  return out;
}
function shapeOf(id,v){if(!shapes.has(id+":"+v))drain(cook(id,v));return shapes.get(id+":"+v);}
// 한 차종의 본을 나눠 굽는다. 여러 곳에서 같은 본을 찾아도 한 냄비를 이어서 젓는다. 다 구우면 shapes 에 남는다
function* cook(id,v){
  for(const key=id+":"+v;!shapes.has(key);){
    let pot=pots.get(key);if(!pot)pots.set(key,pot=recipe(id,v));
    if(pot.next().done)pots.delete(key);else yield;
  }
}
function* recipe(id,v){
  const s=SHAPES[id][v],M=metaOf(s.b),k=s.k||1,bus=id==="shuttle",body=lod=>[{id:s.b,lod,m:at(k,0,0,0),mirror:true},...(s.x||[]).map(([p,x,y,z])=>({id:p,lod,m:at(k,x,y,z)}))],o={s,M,k};
  o.body=yield* bakeSteps(body(0),u=>!u,0);yield;o.panes=yield* bakeSteps(body(0),u=>!u,1);o.doors=[];yield;
  const leaves=[];// [이름, 조각 번호, 축, 자료]
  if(bus){const {gates,sill}=FleetShuttle;gates.forEach(([a,b],g)=>[-1,1].forEach((side,j)=>leaves.push(["bus-door-"+g+"-"+side,1+2*g+j,[-1.25,sill,side<0?a:b],{}])));}
  else M.doors.forEach((d,row)=>[1,-1].forEach((side,j)=>leaves.push(["door-"+(row*2+j),row*2+j+1,[side*d[0]*k,d[1]*k,d[2]*k],{side,mode:M.slide&&row===1?"slide":"swing"}])));
  for(const [name,piece,pivot,data] of leaves){const geo=yield* bakeSteps(body(0),u=>u===piece,3,pivot);if(geo)o.doors.push({name,geo,pivot,data});yield;}
  o.cabin=yield* bakeSteps(M.cab.map(([p,x,y,z,sx,sy,sz])=>({id:p,lod:0,m:at(k,x,y,z,0,sx,sy,sz)})),null,2);
  const solid=lod=>bakeSteps([...body(lod),...wheelsOf(s,M,k).map(([p,x,y,z,r,,a,b])=>({id:p,lod,m:new T.Matrix4().compose(_v.set(x,y,z),_q.setFromEuler(_e.set(0,r?Math.PI:0,0)),_s.set(a,b,b)).clone()}))],null,2);
  yield;const lumps=[null,yield* solid(1),yield* solid(2)];o.solid=lod=>lumps[lod];yield;
  for(const w of [...s.w,M.rearWheel])if(w&&!wheelGeo.has(w+":0")){const g=yield* bakeSteps([{id:w,lod:0}],null,2);wheelGeo.set(w+":0",g);yield;}
  const n=FleetSpecs[id].seats;o.seats=M.seats.map(p=>p.map(q=>q*k));
  if(n===6&&o.seats.length<6){const [x,y,z]=o.seats[2];o.seats=[...o.seats.slice(0,4),[x*.92,y+.03,z-.68],[-x*.92,y+.03,z-.68]];}
  while(o.seats.length<n)o.seats.push([0,o.seats[2][1],o.seats[2][2]]);
  o.seats.length=n;const L=(a,f)=>a?a.map((q,i)=>q*k):f;o.lens=[L(M.lf),L(s.lr||M.lr)];o.contact={front:M.ax[1]*k,rear:M.ax[0]*k,track:(M.tr[0]+M.tr[1])*k};
  shapes.set(id+":"+v,o);
}
API.cook=(id,look)=>cook(id,look?.v||0);
const wheelGeo=new Map();
function wheelShape(id,lod){const key=id+":"+lod;if(!wheelGeo.has(key))wheelGeo.set(key,bake([{id,lod}],null,2));return wheelGeo.get(key);}
// FleetModels.template 이 부른다. 돌려주는 것은 옛 모양과 같은 이름의 부분들(body, door-N, windscreen, cabin)에 wheels 와 distant 를 더한 것
API.build=(id,finish,look)=>{
  const v=look?.v||0,o=shapeOf(id,v),{s,M,k}=o,mat=materials(),hue=API.paint(id,look,finish??s.c??0xe9eae8),root=new T.Group();
  root.name=id;root.userData={fleetId:id,seats:o.seats,wheelContact:o.contact,kit:{v,hue,far:0}};
  const mesh=(name,geo,m,shade=true)=>{const q=new T.Mesh(geo,m);q.name=name;q.castShadow=q.receiveShadow=shade;root.add(q);return q;};
  mesh("body",painted(o.body,hue),mat.body);
  for(const d of o.doors){const q=mesh(d.name,painted(d.geo,hue),pair(mat.body));q.position.fromArray(d.pivot);Object.assign(q.userData,d.data);}
  const p=o.panes&&mesh("windscreen",painted(o.panes),mat.glass);if(p){p.castShadow=false;p.renderOrder=2;}
  const c=o.cabin&&mesh(id==="shuttle"?"shuttle-interior":"cabin",painted(o.cabin),mat.body);if(c){c.castShadow=false;c.userData.interior=true;}
  const rows=new Map();for(const w of wheelsOf(s,M,k,look)){if(!rows.has(w[0]))rows.set(w[0],[]);rows.get(w[0]).push(w.slice(1));}
  for(const [part,rig] of rows){
    const im=new T.InstancedMesh(painted(wheelShape(part,0),M.rearWheel?0xdcdedb:look?.rim??0xb4b8bb),mat.body,rig.length);im.name="wheels";im.userData.rig=rig;im.castShadow=im.receiveShadow=true;im.raycast=()=>{};
    turn(im,0,0);root.add(im);
  }
  const far=mesh("distant",painted(o.solid(1),hue),mat.body);far.layers.mask=0;far.raycast=()=>{};far.userData.interior=true;return root;
};
API.lens=root=>{const q=root?.userData?.kit;return q?shapeOf(root.userData.fleetId,q.v).lens:null;};
// 바퀴: 구른 각도와 앞바퀴 조향. 오른쪽 바퀴는 반 바퀴 돌려 놓았으므로 거꾸로 구른다
function turn(im,angle,steer){
  im.userData.rig.forEach(([x,y,z,right,front,w,r],i)=>{
    _q.setFromEuler(_e.set(0,(front?steer:0)+(right?Math.PI:0),0,"YXZ"));_m.compose(_v.set(x,y,z),_q.multiply(_q2.setFromAxisAngle(X,right?-angle:angle)),_s.set(w,r,r));im.setMatrixAt(i,_m);
  });
  im.instanceMatrix.needsUpdate=true;
}
const _q2=new T.Quaternion(),X=new T.Vector3(1,0,0);
API.wheelRig=root=>{
  const list=root?.children?.filter(o=>o.isInstancedMesh&&o.userData.rig);if(!list?.length)return null;
  let angle=0,last=NaN;const R=list[0].userData.rig[0][1]||.33;
  return {count:4,release(){},update(travel,steerRad=0){
    const s=Math.max(-.62,Math.min(.62,-steerRad));if(!travel&&Math.abs(last-s)<1e-4)return;last=s;angle=(angle+travel/R)%(Math.PI*2);for(const im of list)turn(im,angle,s);
  }};
};

/* ───────── 가까우면 나눠 그리고 멀면 한 덩이만 ───────── */
const live=[],SPLIT=LOW?17:30,THIN=LOW?46:78;
const hold=o=>typeof WeakRef==="function"?new WeakRef(o):{deref:()=>o};
API.track=root=>{if(root.userData.kit&&!live.some(w=>w.deref()===root))live.push(hold(root));};
function levels(){
  const cam=window.__g?.camera;if(!cam)return;const e=cam.matrixWorld.elements,zoom=Math.max(1,(cam.projectionMatrix.elements[5]||1.732)/1.732);
  for(let i=live.length-1;i>=0;i--){
    const root=live[i].deref();if(!root){live.splice(i,1);continue;}
    if(!root.parent)continue;
    const w=root.matrixWorld.elements,d=Math.hypot(w[12]-e[12],w[13]-e[13],w[14]-e[14])/zoom,q=root.userData.kit,big=root.userData.fleetId==="shuttle"?1.7:1,was=q.far||0;
    const far=d<SPLIT*big*(was?1:1.12)?0:d<THIN*big*(was===2?.94:1)?1:2;if(far===was)continue;
    const lump=root.children.find(o=>o.name==="distant");if(!lump)continue;q.far=far;
    for(const o of root.children)o.layers.mask=o===lump?(far?1:0):far?0:1;
    if(far&&!(root.userData.conditionHP<=70))lump.geometry=painted(shapeOf(root.userData.fleetId,q.v).solid(far),q.hue);// 찌그러진 차는 자기 모양을 지킨다
  }
}
API.levels=levels;

/* ───────── 세워 둔 차를 부품 상자에 놓기 ───────── */
const UP=new T.Vector3(0,1,0);
// p: 자리(x,y,z,rx,ry,rz), hue: 칠. 돌려주는 것은 [묶음 이름, 번호] 목록. batches 는 묶음마다 Kit.batch 하나
API.place=(batches,id,look,p,hue,reach)=>{
  const s=(SHAPES[id]||SCENE[id])[look.v],M=metaOf(s.b),k=s.k||1,out=[],q=new T.Quaternion().setFromEuler(_e.set(p.rx||0,p.ry||0,p.rz||0,"YXZ")),far=LOW?reach/.6:reach;
  const put=(part,x,y,z,turned,sx,sy,sz,c,age,lim)=>{
    const f=famOf(part);if(!f)return;const b=batches[f.name]||(batches[f.name]=Kit.batch(f.name));_v.set(x,y,z).applyQuaternion(q);const r=turned||q,o={q:[r.x,r.y,r.z,r.w],s:[sx,sy,sz],age,seed:look.seed,far:lim};if(c!==undefined)o.c=c;
    out.push(b,b.put(part,p.x+_v.x,p.y+_v.y,p.z+_v.z,o));if(f.idx.has(part+"~")){out.push(b,b.put(part+"~",p.x+_v.x,p.y+_v.y,p.z+_v.z,{...o,s:[-sx,sy,sz]}));}
  };
  hue??=s.c;put(s.b,0,0,0,null,k,k,k,hue,look.age,far);for(const [part,x,y,z] of s.x||[])put(part,x*k,y*k,z*k,null,k,k,k,hue,look.age,far);
  for(const [part,x,y,z,right,front,w,r] of wheelsOf(s,M,k,look))put(part,x,y,z,q.clone().multiply(_q.setFromAxisAngle(UP,(right?Math.PI:0)+(front?look.steer:0))),w,r,r,M.rearWheel?0xdcdedb:look.rim,look.age,Math.min(far,LOW?300:210));
  for(const [part,x,y,z,sx,sy,sz] of M.cab)put(part,x*k,y*k,z*k,null,sx*k,sy*k,sz*k,undefined,0);
  return out;
};

/* ───────── 받기 ───────── */
// 차 칠은 넓은 판에 얼룩이 비치지 않게 결을 끈다(kit.js 의 carpaint 줄을 실행 중에 바꾼다)
function polish(){const M=Kit.uniforms.uKitM.value,i=2*(Kit.uniforms.uKitM.value.length/2-3);if(M[i+1]?.w===10){M[i].set(.15,.06,0,1);M[i+1].set(0,0,.20,10);}}
let job=null;
API.load=()=>job||(job=(async()=>{
  const tail=LOW?"-lo":"";let ok=false;
  for(const n of ["cars","cars-big"]){
    const f=await Kit.load(n+tail);if(!f)continue;fams.push(f);if(!ok)polish();ok=true;API.ready=true;
    const ids=API.ids.filter(id=>API.has(id)&&!done.has(id));for(const id of ids)done.add(id);
    window.FleetModels?.kitReady?.(ids);window.CampusCars?.kitReady?.(API.has("coach")?[...ids,"coach"]:ids);
  }
  if(ok){setInterval(levels,280);warm();}return ok;
})());
// 나머지 차종의 본도 쉬는 틈에 미리 굽는다. 세워 둔 차에 처음 탈 때 한꺼번에 굽느라 멈칫하지 않게
function warm(){
  const job=(function*(){for(const id of API.ids)if(API.has(id))for(let v=0;v<SHAPES[id].length;v++){yield* cook(id,v);yield;}})();
  window.BuildQueue?.slices?.("kit-fleet-shapes",deadline=>{do{if(job.next().done)return true;}while(performance.now()<deadline);return false;});
}
const done=new Set();
API.when=async id=>{await API.load();return API.has(id);};
API.stats=()=>({ready:API.ready,low:LOW,families:fams.map(f=>f.name),live:live.length,shapes:[...shapes.keys()]});
API.load();
})();

/* 거리 소품 모양과 재질 (street-props.js) window.StreetProps
   가로등, 볼라드, 쓰레기통, 자판기, 거치대, 자전거, 게시판, 정류장 쉼터를 실제 치수(m)와 이음새대로 코드 도형으로 만든다.
   치수는 국내에서 흔한 규격(가로등 8m와 6m, 볼라드 지름 114mm 높이 0.9m, 가드레일 폭 0.35m 등)이고 학교의 특정 제품을 잰 값은 아니다(추정).
   재질은 정점마다 aSurf(거칠기, 금속, 나뭇결, 칠)로 적어 한 재질로 그린다. 바닥 쪽 흙때, 빗물 자국, 도장 바램은 셰이더가 넣는다.
   품질 '낮음'은 같은 모양을 Lambert 로 그린다. ?props=0 은 예전 상자 모양. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
if(QS.get("props")==="0")return;
const LOW=QS.get("gfx")==="low"||!!window.__isMobile||/Android|iPhone|iPad/i.test(navigator.userAgent);
// 거칠기, 금속, 나뭇결, 인스턴스 색을 받는 칠
const F={galv:[.46,.72,0,0],steel:[.26,.88,0,0],coat:[.42,.12,0,0],tint:[.38,.05,0,1],plastic:[.58,0,0,0],rubber:[.92,0,0,0],wood:[.74,0,1,0],conc:[.94,0,0,0],glossy:[.12,.05,0,0],paper:[.9,0,0,0],retro:[.3,.1,0,0]};
// Pack through a byte view so a native word fill has the same RGBA order on either endianness.
const surfaceWords={};
for(const [name,channels] of Object.entries(F)){
  const bytes=Uint8Array.from(channels,v=>Math.round(v*255));
  surfaceWords[name]=new Uint32Array(bytes.buffer)[0];
}
const col=new T.Color(),V=(x,y,z)=>new T.Vector3(x,y,z);
const BOX=new T.BoxGeometry(1,1,1);
// 두께 없는 판: 눕힌 것(XZ)과 옆으로 선 것(YZ)
const PL=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),PZ=new T.PlaneGeometry(1,1).rotateY(Math.PI/2);
function kit(){
  const list=[];
  const api={
    add(geo,c,f="coat",m){
      // 같은 틀을 여러 번 쓴다. 모양을 바꾸지 않고 마지막 배열에 바로 펼친다.
      const {position,normal}=geo.attributes;
      list.push([position,normal,geo.index,c,surfaceWords[f],m]);return api;
    },
    at(geo,c,f,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
      return api.add(geo,c,f,new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));
    },
    box(c,f,x,y,z,w,h,d,rx=0,ry=0,rz=0){return api.at(BOX,c,f,x,y,z,rx,ry,rz,w,h,d);},
    // 세운 원기둥. y 는 밑면
    cyl(c,f,x,y,z,r0,r1,h,n=10,open=true){return api.at(new T.CylinderGeometry(r1,r0,h,n,1,open),c,f,x,y+h/2,z);},
    disc(c,f,x,y,z,r,n=10,rx=-Math.PI/2,ry=0){return api.at(new T.CircleGeometry(r,n),c,f,x,y,z,rx,ry);},
    // 두 점을 잇는 원형 관 또는 각재
    rod(c,f,a,b,r,n=6,r2=r){
      const A=V(...a),B=V(...b),d=B.clone().sub(A),L=d.length();
      const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.divideScalar(L));
      return api.add(new T.CylinderGeometry(r2,r,L,n,1,true),c,f,new T.Matrix4().compose(A.add(B).multiplyScalar(.5),q,V(1,1,1)));
    },
    tube(c,f,pts,r,seg=8,n=6,closed=false){return api.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),closed,"catmullrom",.35),seg,r,n,closed),c,f);},
    face(c,f,x,y,z,w,h,ry=0,rx=0,rz=0){return api.at(new T.PlaneGeometry(w,h),c,f,x,y,z,rx,ry,rz);},
    // 길이 방향(X)으로 뽑은 단면
    extrude(c,f,prof,x0,x1,smooth=true){
      const p=[],n=[];
      for(let i=1;i<prof.length;i++){
        const [ya,za]=prof[i-1],[yb,zb]=prof[i],l=Math.hypot(yb-ya,zb-za)||1,N=[0,-(zb-za)/l,(yb-ya)/l];
        for(const v of [[x0,ya,za],[x1,ya,za],[x1,yb,zb],[x0,ya,za],[x1,yb,zb],[x0,yb,zb]]){p.push(...v);n.push(...N);}
      }
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));
      return api.add(g,c,f);
    },
    done(){
      let n=0;for(const [p,,idx] of list)n+=idx?idx.count:p.count;
      const pos=new Float32Array(n*3),nor=new Float32Array(n*3),cc=new Float32Array(n*3),sf=new Uint8Array(n*4),words=new Uint32Array(sf.buffer);let o=0;
      const point=new T.Vector3(),dir=new T.Vector3(),normalMatrix=new T.Matrix3();
      for(const [p,normal,idx,c,f,m] of list){
        const k=idx?idx.count:p.count;
        if(m)normalMatrix.getNormalMatrix(m);
        col.set(c);words.fill(f,o,o+k);
        for(let i=0;i<k;i++){
          const from=idx?idx.getX(i):i,to=(o+i)*3;
          point.fromBufferAttribute(p,from);dir.fromBufferAttribute(normal,from);
          if(m){point.applyMatrix4(m);dir.applyNormalMatrix(normalMatrix);}
          point.toArray(pos,to);dir.toArray(nor,to);col.toArray(cc,to);
        }
        o+=k;
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));
      g.setAttribute("color",new T.BufferAttribute(cc,3));g.setAttribute("aSurf",new T.BufferAttribute(sf,4,true));
      g.computeBoundingSphere();g.computeBoundingBox();return g;
    }
  };
  return api;
}
const vertexHead=`#include <common>
attribute vec4 aSurf;
varying vec4 vSurf;
varying vec4 vProp;`;
const vertexColor=`#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
if(aSurf.w<.5)vColor.xyz=color.xyz;
#endif`;
const vertexBegin=`#include <begin_vertex>
vSurf=aSurf;vProp=vec4(position,.35);
#ifdef USE_INSTANCING
vProp.w=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
#endif`;
const fragHead=`#include <common>
varying vec4 vSurf;
varying vec4 vProp;
float propHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float propNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(propHash(i),propHash(i+vec2(1,0)),f.x),mix(propHash(i+vec2(0,1)),propHash(i+vec2(1,1)),f.x),f.y);}
float propGrime=0.;`;
// 바닥에서 30cm 안쪽에 튄 흙, 세로로 흐른 빗물, 자리마다 다른 바램
const fragColor=`#include <color_fragment>
{
  vec2 q=vec2(vProp.x+vProp.z*1.31,vProp.y);
  float away=1.-smoothstep(9.,26.,length(vViewPosition));
  float n=away>.01?propNoise(q*vec2(19.,7.)+vProp.w*40.):.5,s=away>.01?propNoise(vec2(q.x*31.+vProp.w*17.,q.y*1.3)):.5;
  if(vSurf.z>.5){
    float g=propNoise(vec2(vProp.x*2.6+vProp.w*9.,(vProp.y+vProp.z)*74.));
    diffuseColor.rgb*=mix(1.,.66+.58*g,away)*vec3(1.,.985,.96);
  }
  float low=smoothstep(.34,.0,vProp.y);
  propGrime=clamp(low*(.26+.5*n)+(s*s*.20-.03)*(1.-vSurf.y*.4)+vProp.w*.05,0.,.72);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.118,.092),propGrime*.62);
}`;
const fragRough=`#include <roughnessmap_fragment>
roughnessFactor=mix(vSurf.x,.92,propGrime);`;
const fragMetal=`#include <metalnessmap_fragment>
metalnessFactor=vSurf.y*(1.-propGrime*.8);`;
function decorate(m,lit){
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace("#include <common>",vertexHead).replace("#include <color_vertex>",vertexColor).replace("#include <begin_vertex>",vertexBegin);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",fragHead).replace("#include <color_fragment>",fragColor);
    if(lit)sh.fragmentShader=sh.fragmentShader.replace("#include <roughnessmap_fragment>",fragRough).replace("#include <metalnessmap_fragment>",fragMetal);
  };
  m.customProgramCacheKey=()=>"street-prop-"+(lit?"pbr":"low")+"-1";
  return m;
}
const material=LOW?decorate(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false)
  :decorate(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:.9}),true);
material.name="street-props";
const glazing=LOW?new T.MeshLambertMaterial({color:0x8fa3a6,transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide})
  :new T.MeshStandardMaterial({color:0x6f8586,transparent:true,opacity:.26,roughness:.07,metalness:0,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.3});

const G1="#8d9396",G2="#6d7477",DK="#3b4145",ST="#c3c7c8",BK="#1b1d1f",CN="#9b9891";
const bolts=(k,r,y,n=4,c=G2)=>{for(let i=0;i<n;i++){const a=(i+.5)*2*Math.PI/n;k.cyl(c,"galv",r*Math.cos(a),y,r*Math.sin(a),.014,.012,.035,6,false);}};
// 가로등: 테이퍼 기둥, 점검구, 굽은 팔, 방열 핀 달린 LED 등기구. 팔은 +Z
function lamp(H,arm,r0,r1,head){
  const k=kit(),top=H-.30;
  k.box(CN,"conc",0,.02,0,.52,.09,.52).box(G2,"galv",0,.075,0,.36,.022,.36);bolts(k,.205,.08);
  k.cyl(G1,"galv",0,.08,0,r0*1.28,r0*1.22,.10,10).cyl(G1,"galv",0,.18,0,r0,r1,top-.18,10);
  k.box(G2,"galv",0,.78,-r0*.99,.10,.30,.016).box(DK,"galv",.032,.80,-r0*.99-.010,.012,.03,.008);
  k.cyl(G2,"galv",0,top-.10,0,r1*1.18,r1*1.18,.14,10);
  k.tube(G1,"galv",[[0,top-.02,0],[0,H-.13,arm*.10],[0,H-.045,arm*.34],[0,H-.055,arm*.72]],r1*.72,7,7);
  const z=arm,y=H-.06;
  k.box("#4a5054","coat",0,y,z-head*.10,.27,.062,head).box("#4a5054","coat",0,y-.004,z-head*.72,.11,.075,.20);
  for(let i=0;i<4;i++)k.box("#3e4448","coat",-.09+i*.06,y+.042,z-head*.05,.010,.026,head*.62);
  k.box("#d9dbd6","glossy",0,y-.034,z-head*.05,.215,.012,head*.74);
  return k.done();
}
const shapes={
  lampTall:()=>lamp(7.86,1.72,.088,.052,.74),
  lampShort:()=>lamp(5.91,1.05,.074,.045,.58),
  // 주황 차선규제봉: 우레탄 기둥, 고무 받침, 반사 띠 셋
  delineator(){
    const k=kit();k.cyl("#2a2b2c","rubber",0,0,0,.125,.105,.035,12).disc("#2a2b2c","rubber",0,.035,0,.105,12);
    k.cyl("#c8431d","plastic",0,.035,0,.048,.040,.70,12).cyl("#b53a18","plastic",0,.735,0,.040,.020,.022,12).disc("#b53a18","plastic",0,.757,0,.020,8);
    for(const y of [.40,.52,.64])k.cyl("#d8d9d4","retro",0,y,0,.0452,.0438,.055,12);return k.done();
  },
  // 스테인리스 볼라드 지름 114mm, 높이 0.9m
  bollard(){
    const k=kit();k.cyl("#8b8f91","steel",0,0,0,.095,.092,.016,14).disc("#8b8f91","steel",0,.016,0,.092,14);
    k.cyl(ST,"steel",0,.012,0,.057,.057,.86,14).cyl(ST,"steel",0,.872,0,.057,.040,.026,14).disc(ST,"steel",0,.898,0,.040,14);
    k.cyl("#d6b23a","retro",0,.62,0,.0578,.0578,.07,14).cyl("#25282a","retro",0,.69,0,.0578,.0578,.035,14).cyl("#d6b23a","retro",0,.725,0,.0578,.0578,.07,14);
    return k.done();
  },
  // 표지 기둥(높이 1 단위, 자리마다 늘려 쓴다): 지름 60.5mm 도금 강관
  pole:()=>kit().cyl(G1,"galv",0,-.03,0,.0303,.0303,1.03,10).disc(G1,"galv",0,1,0,.0303,10).cyl(G2,"galv",0,.955,0,.036,.036,.012,8).cyl(G2,"galv",0,.86,0,.036,.036,.012,8).cyl(CN,"conc",0,-.02,0,.13,.12,.035,10,false).done(),
  // 가드레일 4m 마디: W 단면 빔, 지름 140mm 지주, 간격재, 이음 볼트
  rail(){
    const k=kit(),c="#a9afb1",p=[[.46,-.012],[.475,.0],[.505,.012],[.54,.062],[.575,.066],[.605,.014],[.635,.010],[.665,.066],[.70,.062],[.735,.012],[.765,0],[.78,-.012]];
    k.extrude(c,"galv",p,-2.02,2.02);
    k.extrude("#989ea0","galv",p.map(([y,z])=>[y,z+.005]),1.86,2.02);
    for(const x of [-1,1]){
      k.cyl(G1,"galv",x,-.9,-.165,.07,.07,1.72,10).disc(G2,"galv",x,.82,-.165,.074,10);
      k.box(G2,"galv",x,.62,-.062,.11,.20,.10).cyl(G2,"galv",x,.61,.006,.017,.017,.02,6,false);
    }
    for(const y of [.505,.735])for(const x of [1.90,1.97])k.box(DK,"galv",x,y,.024,.024,.024,.012);
    return k.done();
  },
  // U자 자전거 거치대(203동 기록의 모양): 스테인리스 관 여섯, 바닥 채널
  rack(){
    const k=kit();
    for(const z of [-.27,.27])k.box("#7d8386","galv",0,.022,z,3.2,.044,.05);
    for(let i=0;i<6;i++){
      const x=-1.35+i*.54;k.tube(ST,"steel",[[x,.03,-.27],[x,.52,-.27],[x,.70,-.16],[x,.70,.16],[x,.52,.27],[x,.03,.27]],.019,8,5);
      for(const z of [-.27,.27])k.box("#8b9194","galv",x,.047,z,.09,.008,.078);
    }
    return k.done();
  },
  bike(){
    const k=kit(),w=.545,R=.335;
    const tor=new T.TorusGeometry(R-.019,.019,4,16),rim=new T.TorusGeometry(R-.045,.010,3,16);
    for(const z of [w,-.52]){
      k.at(tor,"#1d1e1f","rubber",0,R,z,0,Math.PI/2).at(rim,"#aeb3b5","steel",0,R,z,0,Math.PI/2);
      for(let i=0;i<7;i++)k.at(PZ,"#9da2a4","steel",0,R,z,i*Math.PI/7,0,0,1,(R-.05)*2,.004);
      k.rod("#6f7578","steel",[-.045,R,z],[.045,R,z],.017,6);
    }
    const t=(a,b,r=.016)=>k.rod("#ffffff","tint",a,b,r,5),head=[0,.86,.33],bb=[0,.29,-.07],seat=[0,.74,-.21];
    t([0,.70,.375],bb,.019);t([0,.80,.345],seat,.015);t(bb,seat,.016);t([0,.68,.383],head,.021);
    for(const s of [-1,1]){t([s*.045,R,-.52],[s*.03,bb[1],bb[2]],.010);t([s*.045,R,-.52],[s*.02,seat[1]-.03,seat[2]],.009);k.rod("#2b2d2f","coat",[s*.045,R,w],[s*.03,.70,.385],.011,5);}
    k.rod(ST,"steel",seat,[0,.88,-.255],.013,6).box("#17181a","rubber",0,.90,-.27,.13,.055,.16).box("#17181a","rubber",0,.90,-.14,.055,.04,.14);
    k.rod(ST,"steel",head,[0,.97,.30],.013,6).tube(ST,"steel",[[-.29,1.0,.12],[-.20,1.01,.27],[0,.98,.32],[.20,1.01,.27],[.29,1.0,.12]],.011,8,5);
    for(const s of [-1,1]){k.rod("#17181a","rubber",[s*.29,1,.12],[s*.265,1.004,.21],.017,6).box("#2a2c2e","plastic",s*.11,bb[1]+s*.13,bb[2]-s*.10,.09,.018,.055).rod("#8f9496","steel",[s*.06,...bb.slice(1)],[s*.07,bb[1]+s*.13,bb[2]-s*.10],.009,5);}
    k.at(new T.CircleGeometry(.082,14),"#5d6264","steel",.052,bb[1],bb[2],0,Math.PI/2).box("#2a2c2e","plastic",.058,.335,-.30,.008,.05,.44,.10);
    // 앞 바구니와 흙받이, 받침 다리
    const wire="#55595b";
    for(const y of [.86,.80,.74])for(const m of [-1,1])k.at(PZ,wire,"coat",m*.15,y,.55,0,0,0,1,.009,.24).face(wire,"coat",0,y,.55+m*.12,.30,.009);
    for(let i=0;i<4;i++)for(const m of [-1,1])k.face(wire,"coat",-.105+i*.07,.80,.55+m*.12,.006,.12).at(PZ,wire,"coat",m*.15,.80,.46+i*.06,0,0,0,1,.12,.006);
    k.at(PL,wire,"coat",0,.74,.55,0,0,0,.30,1,.24);
    for(const [z,a,b] of [[w,.7,2.6],[-.52,.35,2.5]])for(let i=0;i<4;i++){const u=a+(b-a)*(i+.5)/4,r=R+.022,l=(b-a)/4*r*1.06;k.at(PL,"#26282a","plastic",0,R+r*Math.sin(u),z-r*Math.cos(u),u-Math.PI/2,0,0,.05,1,l);}
    k.rod("#6f7578","steel",[.05,.30,-.46],[.15,.01,-.40],.009,5);
    return k.done();
  },
  // 분리수거함 두 칸: 스테인리스 몸통, 색 뚜껑, 투입구, 문 틈
  bins(){
    const k=kit();
    for(const [x,c,slot] of [[-.33,"#5a6166",.30],[.33,"#2b5c93",.17]]){
      for(const a of [-1,1])for(const b of [-1,1])k.box(DK,"galv",x+a*.235,.045,b*.185,.05,.09,.05);
      k.box("#a9aeb0","steel",x,.47,0,.56,.76,.46).box(BK,"rubber",x,.47,.2312,.500,.005,.001).box("#b7bbbd","steel",x,.42,.234,.505,.56,.008).box(BK,"rubber",x,.42,.2385,.512,.57,.0005);
      k.box("#b4b8ba","steel",x,.42,.2405,.492,.55,.004).cyl(DK,"steel",x+.19,.42,.25,.012,.012,.03,8,false);
      k.box(c,"coat",x,.895,0,.585,.10,.485).box(c,"coat",x,.965,-.045,.575,.05,.385,.09);
      k.box(BK,"rubber",x,.90,.2435,slot,slot>.2?.045:.052,.004).box("#dfe1de","paper",x,.60,.2432,.20,.13,.002).box(c,"paper",x,.635,.2446,.20,.045,.001);
    }
    return k.done();
  },
  // 둥근 쓰레기통: 세로 살 스테인리스 통, 테두리로 접힌 봉투
  bin(){
    const k=kit(),n=16;k.cyl(DK,"galv",0,0,0,.20,.20,.05,14,false).cyl("#63696c","steel",0,.05,0,.225,.225,.72,14);
    for(let i=0;i<n;i++){const a=i*2*Math.PI/n;k.box(ST,"steel",.236*Math.cos(a),.42,.236*Math.sin(a),.006,.72,.042,0,-a);}
    for(const y of [.07,.76])k.cyl(ST,"steel",0,y,0,.244,.244,.035,16);
    k.cyl("#dfe2e1","glossy",0,.70,0,.250,.246,.10,14).cyl("#141516","rubber",0,.60,0,.12,.222,.20,14);return k.done();
  },
  // 자판기: 폭 0.98 높이 1.83 깊이 0.78. 상표 없는 병과 캔, 버튼, 투입구, 배출구
  vend(){
    const k=kit(),z=.39;
    for(const x of [-.42,.42])for(const d of [-.32,.32])k.cyl(DK,"galv",x,0,d,.028,.028,.06,8);
    k.box("#ffffff","tint",0,.945,0,.98,1.77,.78).box("#202326","coat",0,.075,.36,.94,.09,.05).box("#d6d8d8","coat",0,1.835,0,1.0,.02,.80);
    k.box("#15181a","glossy",-.03,1.29,z+.004,.82,.90,.012).box("#c9ced0","steel",-.03,1.747,z+.012,.85,.018,.02).box("#c9ced0","steel",-.03,.838,z+.012,.85,.018,.02);
    const cs=["#a62b25","#e4e2da","#2e5f9c","#d9a92f","#3c7a48","#7b4a2b","#c7c9ca","#17191b"];
    for(let r=0;r<3;r++){
      const y=1.10+r*.245;k.box("#e9ecec","glossy",-.03,y-.085,z+.012,.79,.012,.012);
      for(let i=0;i<9;i++){const x=-.38+i*.0875,c=cs[(i*5+r*3)%8],h=r===2?.165:.125;
        k.face(c,"glossy",x,y+h/2-.075,z+.0125,.058,h).face("#dcdedd","steel",x,y+h-.070,z+.0128,.040,.012).face("#eef0ef","paper",x,y-.093,z+.0135,.040,.013).face(i%4===3?"#a02a22":"#e8ebea","glossy",x,y-.118,z+.0135,.030,.014);}
    }
    k.box("#c6cacb","steel",.415,1.03,z+.006,.10,.40,.012).box(BK,"rubber",.415,1.15,z+.0135,.010,.05,.004).box("#20262a","glossy",.415,1.06,z+.0135,.066,.036,.004).box("#80868a","steel",.415,.92,z+.0135,.05,.045,.006);
    k.box("#24282b","plastic",-.05,.50,z+.006,.62,.20,.014).box("#0d0e0f","rubber",-.05,.49,z+.014,.54,.13,.004).box("#31363a","plastic",-.05,.525,z+.020,.53,.055,.008,-.2);
    k.box("#ffffff","tint",0,.28,z+.006,.90,.20,.010);
    return k.done();
  },
  // 게시판: 알루미늄 틀, 코르크 판, 압정으로 꽂은 종이, 투명 처마
  board(){
    const k=kit();
    for(const x of [-1.25,1.25])k.box(CN,"conc",x,.03,0,.34,.10,.34).box(G1,"galv",x,1.16,0,.076,2.24,.076).box(G2,"galv",x,.09,0,.17,.014,.17);
    k.box("#5b6063","coat",0,1.6,-.012,2.44,1.24,.036).box("#a98a5e","paper",0,1.6,.010,2.34,1.14,.010);
    for(const y of [.99,2.21])k.box(ST,"steel",0,y,.010,2.44,.040,.062);for(const x of [-1.20,1.20])k.box(ST,"steel",x,1.6,.010,.040,1.24,.062);
    k.box("#51585c","coat",0,2.33,.07,2.78,.018,.46,.14).box(G2,"galv",0,2.275,.03,2.62,.045,.045);
    const cs=["#efeade","#f1f1ee","#ddb7a4","#bccbd8","#c8d6bd","#e2d18f","#d3bccb"];
    for(let i=0;i<13;i++){
      const r=i%2,x=-1.02+i*.17,y=1.32+r*.52+((i*37)%7-3)*.012,w=.21+((i*3)%4)*.028,h=w*1.414,q=(((i*13)%7)-3)*.012;
      k.face(cs[(i*3)%7],"paper",x,y,.018+i*.0006,w,h,0,0,q);
      for(let l=0;l<3;l++)k.face(l?"#8b8c8a":"#4c5154","paper",x,y+h*(.30-l*.17),.0186+i*.0006,w*(l?.72:.6),l?.012:.030,0,0,q);
      k.face("#a02a22","glossy",x,y+h*.46,.020+i*.0006,.012,.012);
    }
    return k.done();
  },
  // 배달 스쿠터: 발판이 낮은 언더본, 뒤 배달통
  moto(){
    const k=kit(),R=.235,tor=new T.TorusGeometry(R-.045,.045,6,16);
    for(const z of [.62,-.60]){k.at(tor,"#191a1b","rubber",0,R,z,0,Math.PI/2);k.at(new T.CylinderGeometry(R-.075,R-.075,.05,14),"#83898c","steel",0,R,z,0,0,Math.PI/2);k.at(new T.CylinderGeometry(.045,.045,.11,8),"#4a4f52","steel",0,R,z,0,0,Math.PI/2);}
    const loft=(c,f,rows)=>{const p=[],m=10;const at=([z,y,w,h],i)=>{const a=i*2*Math.PI/m,cx=Math.cos(a),sy=Math.sin(a);return [Math.sign(cx)*Math.abs(cx)**.75*w,y+Math.sign(sy)*Math.abs(sy)**.75*h,z];};
      const ix=[];
      for(const row of rows)for(let i=0;i<m;i++)p.push(...at(row,i));
      for(let r=1;r<rows.length;r++)for(let i=0;i<m;i++){const a=(r-1)*m+i,b=(r-1)*m+(i+1)%m;ix.push(a,b+m,b,a,a+m,b+m);}
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();k.add(g,c,f);};
    loft("#ffffff","tint",[[-.90,.66,.02,.02],[-.84,.66,.09,.05],[-.60,.62,.155,.10],[-.28,.56,.165,.14],[-.12,.48,.15,.15],[-.06,.42,.10,.10]]);
    loft("#ffffff","tint",[[.24,.36,.06,.04],[.30,.52,.18,.20],[.36,.66,.21,.24],[.44,.76,.19,.20],[.52,.83,.12,.12],[.57,.85,.04,.04]]);
    loft("#ffffff","tint",[[.36,.43,.03,.02],[.46,.50,.07,.02],[.62,.515,.075,.022],[.78,.47,.07,.02],[.88,.38,.03,.015]]);
    loft("#17181a","rubber",[[-.80,.73,.03,.02],[-.66,.755,.13,.045],[-.35,.76,.145,.05],[-.10,.735,.11,.04],[-.04,.72,.03,.02]]);
    k.box("#26292b","plastic",0,.27,.10,.32,.07,.44).box("#1b1d1f","rubber",0,.31,.10,.30,.012,.40).box("#3f4447","coat",-.02,.27,-.36,.22,.17,.36);
    for(const s of [-1,1]){k.rod(G1,"steel",[s*.075,R,.62],[s*.07,.66,.46],.018,6).rod("#17181a","rubber",[s*.20,1.02,.36],[s*.33,1.02,.33],.019,6).rod("#2a2c2e","coat",[s*.20,1.03,.38],[s*.25,1.22,.36],.007,5).box("#202325","plastic",s*.27,1.245,.36,.12,.08,.022).rod("#2a2c2e","coat",[s*.13,.62,-.62],[s*.12,R,-.60],.016,6);}
    k.rod(G2,"steel",[0,.80,.46],[0,1.02,.37],.024,7).rod(G2,"steel",[-.22,1.02,.37],[.22,1.02,.37],.013,6).box("#22262a","plastic",0,1.03,.40,.18,.07,.11);
    k.box("#dfe6e8","glossy",0,.86,.565,.15,.085,.03,-.35).box("#97211f","glossy",0,.69,-.905,.13,.045,.02).box("#d58a25","glossy",-.12,.69,-.88,.05,.035,.02).box("#d58a25","glossy",.12,.69,-.88,.05,.035,.02);
    k.rod("#6b7073","steel",[.15,.24,-.20],[.17,.30,-.78],.042,8,.050).box("#e6e8e3","paper",0,.52,-.93,.20,.11,.008,.12);
    k.box("#35393c","galv",0,.80,-.66,.34,.018,.40).box("#8e2420","plastic",0,1.03,-.68,.44,.42,.42).box("#7b1d1a","plastic",0,1.245,-.68,.455,.025,.435).box("#1b1d1f","rubber",0,1.06,-.892,.06,.05,.008);
    k.rod(G2,"steel",[.12,.22,-.10],[.20,.01,-.02],.011,5);
    return k.done();
  },
  // 접이식 입간판: 나무 틀, 칠판, 경첩, 분필 자국
  aframe(){
    const k=kit();
    for(const s of [1,-1]){
      const a=-s*.24,q=(y,d)=>[0,y,s*(.30-y*.245+d)];
      const slab=(c,f,x,y,w,h,t,d=0)=>{const p=q(y,d);k.box(c,f,x,p[1],p[2],w,h,t,a);};
      for(const x of [-.275,.275])slab("#7b5a39","wood",x,.52,.05,1.04,.028);
      slab("#7b5a39","wood",0,1.01,.50,.06,.028);slab("#7b5a39","wood",0,.17,.50,.05,.028);slab("#262b2a","paper",0,.59,.50,.80,.012);
      for(const [y,w,c] of [[.84,.30,"#d9d6c8"],[.72,.36,"#b9bab0"],[.63,.24,"#b9bab0"],[.50,.32,"#c69a5a"],[.40,.20,"#b9bab0"]])slab(c,"paper",0,y,w,.018,.002,.0085);
    }
    for(const x of [-.2,.2])k.box("#8d8f8e","steel",x,1.045,.045,.05,.012,.07);
    for(const x of [-.275,.275])k.rod("#8d8f8e","steel",[x,.45,-.18],[x,.45,.18],.004,4);
    return k.done();
  }
};
// 등받이 벤치: 합성목 널, 주물 다리. 길이 1.6m, 앞 +Z
function bench(){
  const k=kit(),w="#80603f";
  for(let i=0;i<4;i++)k.box(i%2?w:"#775838","wood",0,.445,-.155+i*.108,1.6,.034,.092);
  for(let i=0;i<3;i++)k.box(i%2?"#775838":w,"wood",0,.60+i*.108,-.235-i*.022,1.6,.090,.032,-.20);
  for(const x of [-.62,.62]){
    k.box("#2e3336","coat",x,.40,.0,.045,.04,.46).box("#2e3336","coat",x,.21,.19,.045,.42,.05,.06).box("#2e3336","coat",x,.21,-.19,.045,.42,.05,-.10).box("#2e3336","coat",x,.64,-.265,.045,.46,.034,-.20);
    k.box("#2e3336","coat",x,.012,.20,.07,.024,.11).box("#2e3336","coat",x,.012,-.215,.07,.024,.11);
    for(let i=0;i<4;i++)k.box("#a5a9ab","steel",x,.4635,-.155+i*.108,.014,.003,.014);
  }
  return k.done();
}
// 정류장 쉼터: 폭 4.2m 깊이 1.5m. 유리는 따로(투명 재질)
function shelter(){
  const k=kit(),fr="#4a5054",y0=.03;
  k.box(CN,"conc",0,-.19,-.05,4.5,.44,1.95);
  for(const x of [-1.95,1.95]){
    for(const z of [-.66,.42])k.box(G2,"galv",x,y0+.008,z,.20,.016,.18).box(fr,"coat",x,1.24,z,.085,2.44,.085);
    k.box(fr,"coat",x,2.40,-.12,.07,.07,1.16);
    for(const y of [.32,2.12])k.box(fr,"coat",x,y,-.12,.034,.040,1.0);
    // 처마까지 뻗은 받침 팔
    k.rod(fr,"coat",[x,2.16,.42],[x,2.45,.80],.022,6);
  }
  for(const x of [-.65,.65])k.box(fr,"coat",x,1.22,-.66,.05,1.86,.05);
  for(const y of [.32,2.12])k.box(fr,"coat",0,y,-.66,3.82,.046,.046);
  for(const z of [-.66,.42])k.box(fr,"coat",0,2.44,z,4.0,.08,.07);
  // 앞이 살짝 들린 지붕과 물받이, 밑면 보
  k.box("#8b9194","coat",0,2.545,-.02,4.36,.045,1.78,-.045).box("#5b6165","coat",0,2.555,.885,4.40,.095,.035).box("#5b6165","coat",0,2.47,-.925,4.40,.085,.06);
  for(const x of [-2.19,2.19])k.box("#5b6165","coat",x,2.535,-.02,.03,.075,1.80,-.045);
  for(const x of [-1.3,0,1.3])k.box("#71777a","coat",x,2.495,-.02,.045,.045,1.72,-.045);
  k.box("#e6e7e2","glossy",0,2.49,.18,1.9,.022,.09).rod(G2,"galv",[2.05,2.44,-.93],[2.05,.10,-.93],.026,7);
  // 의자
  for(let i=0;i<4;i++)k.box(i%2?"#7d5d3c":"#745536","wood",0,.455,-.46+i*.098,2.9,.032,.084);
  for(const x of [-1.25,0,1.25])k.box(fr,"coat",x,.42,-.31,.05,.035,.38).box(fr,"coat",x,.225,-.31,.05,.39,.05).box(G2,"galv",x,y0+.006,-.31,.14,.012,.14);
  for(const x of [-.46,.46])k.tube(ST,"steel",[[x,.47,-.45],[x,.66,-.43],[x,.67,-.20],[x,.47,-.16]],.012,8,5);
  // 노선 안내판(글자 없음)
  k.box(fr,"coat",1.30,1.42,-.615,.92,1.16,.05).box("#e2e4e0","paper",1.30,1.36,-.587,.82,.90,.006).box("#2a5d9e","paper",1.30,1.90,-.587,.82,.13,.006);
  for(let i=0;i<4;i++){const y=1.70-i*.20;k.box(["#2a5d9e","#3f8455","#b8862c","#a5433a"][i],"paper",1.30,y,-.583,.70,.014,.003);for(let j=0;j<7;j++)k.box("#f4f5f2","paper",.98+j*.107,y,-.5815,.022,.022,.002).box("#8b9092","paper",.98+j*.107,y-.045,-.5815,.012,.05,.002);}
  return k.done();
}
function shelterGlass(){
  const k=kit();
  for(const x of [-1.30,0])k.face("#ffffff","glossy",x,1.22,-.66,1.24,1.76);
  k.face("#ffffff","glossy",1.30,1.22,-.665,1.24,1.76);
  for(const x of [-1.95,1.95])k.face("#ffffff","glossy",x,1.22,-.12,1.0,1.76,Math.PI/2);
  return k.done();
}
// 인스턴스 색이 없는 자리에 쓰려고 칠 부분에 색을 굳힌다
function dye(g,hex){
  const c=g.attributes.color,s=g.attributes.aSurf;col.set(hex);
  for(let i=0;i<c.count;i++)if(s.getW(i)>.5)c.setXYZ(i,col.r,col.g,col.b);
  return g;
}
// 거치대와 자전거 한 대만 만들고 색과 방향은 최종 배열 안에서 바꾼다.
function rackBikes(){
  const parts=assembleRack();
  let step;
  do{step=parts.next();}while(!step.done);
  return step.value;
}
rackBikes.steps=assembleRack;
function* assembleRack(){
  const slots=[[0,false,"#23272a"],[2,true,"#35608f"],[5,false,"#b9bcbb"]];
  const rack=shapes.rack();
  yield;
  const bike=shapes.bike();
  yield;
  const out=new T.BufferGeometry();
  for(const [key,a] of Object.entries(bike.attributes)){
    const start=rack.attributes[key].array;
    const all=new a.array.constructor(start.length+slots.length*a.array.length);
    all.set(start);
    out.setAttribute(key,new T.BufferAttribute(all,a.itemSize,a.normalized));
  }
  // A view has no bounds to recalculate after each transform. Only the
  // completed batch needs bounds, once all three bikes are in position.
  const view=new T.BufferGeometry();
  for(const [j,[i,flip,hex]] of slots.entries()){
    for(const [key,a] of Object.entries(bike.attributes)){
      const start=rack.attributes[key].array.length+j*a.array.length;
      const slice=out.attributes[key].array.subarray(start,start+a.array.length);
      slice.set(a.array);
      view.setAttribute(key,new T.BufferAttribute(slice,a.itemSize,a.normalized));
    }
    dye(view,hex);if(flip)view.rotateY(Math.PI);
    view.translate(-1.35+i*.54+.06,0,flip?-.08:.08);
    yield;
  }
  view.dispose();bike.dispose();rack.dispose();
  out.computeBoundingSphere();out.computeBoundingBox();return out;
}
window.StreetProps={material,glazing,shapes,bench,shelter,shelterGlass,rackBikes,vend:()=>dye(shapes.vend(),"#a83228"),low:LOW};
})();

/* 인문대, 사회대, 경영대, 법대 구역 건물 (zone-humsoc.js), 2026-11-29 구역 건물 에셋 작업
   일반 상자로만 있던 동을 사진(나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진, 참고만) 특징에 맞춘 절차 모델로 다시 짓는다.
   맡은 동: 인문관 1, 2, 3, 4(신양인문학술정보관), 5, 6, 7(인문대학), 8(두산인문관), 14(인문관 7), 사회과학관 16, 신양사회과학학술정보관 16-1,
            LG경영관 59(서쪽 끝 59-1 매니지먼트센터 포함, 58동은 sk-hall.js 몫), 동원생활관 113, 법학관 15, 법학관 2 17, 근대법학교육100주년기념관 84.
            자하연 옆 해방터(포장 광장, 게시판)와 아방궁(벽돌 기둥 퍼걸러 쉼터).
   외관(사진에서 읽은 것)
   - 인문관 1~3, 5~7: 1970년대 동. 흰 콘크리트 층 띠와 기둥 틀 사이에 짙은 갈색 벽돌, 벽돌 속 네모 창, 깊이 내민 지붕 처마. 5동은 1층 유리.
     1~7동 사이 연결 통로는 대학이 안내한 층에 둔다.
   - 4동: 파랑, 청록, 회색 유리 모자이크 외벽, 1층 흰 기둥과 유리. 8동: 황갈색 벽돌과 좁은 세로 창 줄. 14동: 나무색 세로 루버, 맨 위 유리층, 1층 유리 필로티.
   - 16동: 83동 쪽 후면의 밝은 패널과 가로 창, 옥상 태양광 열. 16-1동: 흰 틀과 가로 띠창, 1층 유리.
   - 58동: 동쪽 구관 붉은 벽돌 6층, 서쪽 신관 밝은 회색 패널과 세로 창(1990 구관, 나무위키). 59동: 짙은 반사 유리 커튼월 7층(1998, 나무위키).
     59-1: 2019 서측 6층 신축, 연분홍 회색 석재와 좁은 세로 창, 2, 3층 58동 신관과 구름다리(나무위키).
   - 113동: 베이지 석재 격자와 청록 유리. 15동: 밝은 회색 패널과 세로 핀, 맨 위 유리 띠. 17동: 붉은 벽돌과 흰 틀, 가운데 유리 줄, 주황 처마. 84동: 2층 석재.
   공식 자료(사진은 관찰용). 4동 외관·5층은 서울대 백서 인쇄 45쪽, 8동 외관·6층은 준공 기록,
   16-1동 외관은 개관 당시 지상 4층과 발전기금 보고서 인쇄 20쪽을 따랐다. 사회복지학과의
   2026년 2월 학위복 안내로 현재 5층 사용을 확인했다. 해당 층의 외부 위치·형상은 미확인이다.
   72동 서암법학관 6층과 철골 유리 외벽: https://librarian.nl.go.kr/LI/contents/L30201000000.do?id=45932&schM=view
   59-1동 공용부와 증축동: https://www.snubiz.ac.kr/7
   https://socialwelfare.snu.ac.kr/notice/?bmode=view&idx=169606882
   https://www.snu.ac.kr/webdata/uploads/kor/file/2020/02/24th_vision_change.pdf
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=108773&md=v
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=75810&md=v
   https://www.snu.or.kr/new/wp-content/uploads/2020/12/2020_SNUF_30Y.pdf
   14동 6층 테라스 사진: https://humanities.snu.ac.kr/community/department?bbsidx=3485&md=v
   연결층과 3~5동 개방형 구름다리: https://www.snu.ac.kr/snunow/snu_story?bbsidx=79798&md=v
   추정: 이외 층수(사진에서 센 값), 16동 유리 원통 위치, 해방터와 아방궁 자리(인문대 동 사이 빈터, 자하연 북동쪽 물가 빈터).
   가까운 외벽: 벽돌 박공과 교실 띠창(1~3, 5~7), 반투명 금속 유리 패널(4), 어두운 세로 창(8),
         돌출 목재 핀(14), 슬래브에서 물린 띠창(16-1), 법학관의 벽돌 창과 핀 차양(17)은 개구부 단면과 새시로 모델링한다.
         출처 https://humanities.snu.ac.kr/fund/introduction 및 위 학교 자료. 사진에서 보이지 않는 면의 세부 배열·깊이는 추정.
   구조: 동마다 b.mesh 의 geometry, material 만 바꾼다(재질 하나, 그리기 호출 1). b.p(충돌, 길찾기), 문, 건물 카드, 실내 진입, 이름표는 그대로.
         해방터와 아방궁은 같은 재질의 메시 하나(호출 1). 외벽 색상, 창 발광, 거칠기와 금속성은 기기별로 미리 구운 텍스처를 공유한다.
         가까운 거리에서는 벽 안쪽의 깊이와 창턱을 그리고, 멀리서는 같은 크기·재질의 유리와 창살을 사용하는 인덱스로 전환한다. 밤 창은 NightLights.patch(world 칸).
   ?humsoc=0 이면 아무것도 하지 않는다(buildings.js 가 일반 상자로 짓는다).
   API: window.ZoneHumSoc = { ready, off, owns(b), stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.ZoneHumSoc={ready:false,off:QS.get("humsoc")==="0",stats:{},owns:()=>false};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 동별 설정 ─────────
   ty: 외벽 종류, nf: 지상 층수(사진에서 셈, 추정), fh: 층고, g: 1층 유리 */
const register="서울시 건축물대장 표제부(2024-11-19), 관악 동번호 대조";
const CFG={
 "1":{ty:"hum",nf:4,fh:3.7},"2":{ty:"hum",nf:4,fh:3.7},"3":{ty:"hum",nf:4,fh:3.7},"5":{ty:"hum",nf:4,fh:3.7,g:1},
 "6":{ty:"hum",nf:4,fh:3.7},"7":{ty:"hum",nf:4,fh:3.7},
 "4":{ty:"mosaic",nf:4,fh:3.93,g:1,floorSource:register},
 "8":{ty:"tan",nf:6,fh:3.99,floorSource:register},
 "14":{ty:"wood",nf:6,fh:4.80,g:1,floorSource:register},
 "16":{ty:"punch",nf:6,fh:3.8,floorSource:register},"16-1":{ty:"ribbon",nf:3,usableFloors:5,fh:4.13,g:1,floorSource:"층수는 2026년 서울대 학위복 대여 안내 기준. 5층 외관은 확인되지 않아 높이는 개관 당시 사진으로 추정"},
 "59":{ty:"dark",nf:7,fh:4.25,floorSource:register,annex:{nf:6,ty:"mgmt"}},
// 57, 57-1, 83 은 zone-south.js 몫(겹치지 않게 뺌)
 "72":{ty:"lawlib",nf:6,fh:4.0,g:1,floorSource:"법학도서관 사서의 서암법학관 운영 기록, 지상 6층·지하 1층"},"@자하연식당":{ty:"jaha",nf:3,fh:3.9,floorSource:register},
 "113":{ty:"dongwon",nf:4,fh:4.12,g:1,floorSource:register},"15":{ty:"grayfin",nf:5,fh:4.0,g:1,floorSource:register},"17":{ty:"redframe",nf:6,fh:4.23,floorSource:register},"84":{ty:"stone",nf:3,fh:3.72,floorSource:register}};

API.owns=b=>!!(b&&!(b.dong==="72"&&window.LawLib&&!LawLib.off)&&((b.dong&&CFG[b.dong])||CFG["@"+b.name]));// 72동은 law-library.js 가 켜져 있으면 그쪽 몫

// 16-1동은 계단참 위로 세 층(현관층, 유리층 둘)이고 그 아래는 그늘진 필로티 주차층이다(카카오 로드뷰 2026-08, 남서쪽 회전교차로).
// 꼭대기는 앞길에서 약 17.4m(대장 17.25m, 필로티까지 네 층). 맨 위 유리층은 천장보다 open 만큼 더 열리고 그 위를 두꺼운 들보가 덮는다.
const RIB_TOP={cap:2.4,open:.95};

/* ───────── 지오메트리 도우미(b200.js 와 같은 방식) ───────── */
function Acc(){return {p:[],n:[],u:[],c:[],ix:[],far:[],mode:"both"};}
// Only the cafe canopy, painted trim and law school planters edit columns
// after emission. Keep those calculations at their original precision.
function shellLists(dong,ty){
  const column=FacadeOpening.pageColumns?.(false);
  if(!column)return Acc();
  const tint=dong==="16"||dong==="16-1",cafe=ty==="jaha";
  return {p:cafe?[]:column(Float32Array),n:column(Float32Array),u:tint?[]:column(Float32Array),
    c:tint||cafe||ty==="redframe"?[]:column(Float32Array),
    ix:column(Uint32Array),far:column(Uint32Array),mode:"both"};
}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
function polygon(A,verts){
  const [a,b,c,d]=verts;
  const left=BuildingGeometry.winding(a,b,c),right=d?BuildingGeometry.winding(a,c,d):0;
  if(!left&&!right)return;
  const first=A.p.length/3,indices=A.mode==="far"?A.far:A.ix;
  for(const v of verts)vtx(A,v);
  if(left)indices.push(first,first+(left>0?1:2),first+(left>0?2:1));
  if(right)indices.push(first,first+(right>0?2:3),first+(right>0?3:2));
}
function tri(A,a,b,c){polygon(A,[a,b,c]);}
function quad(A,a,b,c,d){polygon(A,[a,b,c,d]);}
// 한 동에서 아틀라스의 어느 칸만 색을 맞춘다: 노출 콘크리트(16-1), 흰 석재(16). hit(열, 행, 칸 안 u, v)
function tint(A,hit,rgb){
  for(let i=0;i<A.c.length/3;i++){
    const u=A.u[i*2]*4,v=(1-A.u[i*2+1])*NR,col=Math.floor(u),row=Math.floor(v);
    if(hit(col,row,u-col,v-row))for(let k=0;k<3;k++)A.c[i*3+k]*=rgb[k];
  }
}
const WHITE_TRIM=(c,r,u,v)=>c===3&&r===3&&u<1/3&&v<1/3,LIGHT_MEMBER=(c,r,u,v)=>c===1&&r===6&&u>=.5&&u<.75&&v>.5;
function toGeo(A){
  const g=new T.BufferGeometry(),vertices=A.p.length/3;
  for(const [attr,values,size] of [["position",A.p,3],["normal",A.n,3],["uv",A.u,2],["color",A.c,3]]){
    const out=new T.Float32BufferAttribute(values.move?values.length:values,size);
    if(values.move)values.move(out.array,0);
    g.setAttribute(attr,out);
  }
  // Keep the permanent prefix for close windows without staging both lists in JS.
  if(A.far.length||A.ix.move){
    const Index=vertices>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute;
    const indices=new Index(A.ix.length+A.far.length,1);
    if(A.ix.move){
      A.far.move(indices.array,A.ix.length);
      A.ix.move(indices.array,0);
    }else{
      indices.array.set(A.ix);indices.array.set(A.far,A.ix.length);
    }
    g.setIndex(indices);
  }else g.setIndex(A.ix);
  g.addGroup(0,g.index.count,0);g.computeBoundingSphere();g.computeBoundingBox();return g;
}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return [Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz),[a[0]+dx*t,a[1]+dz*t]];}
function polyDist(x,z,P){let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length])[0]);return d;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function outN(a,c,P){const n=normRaw(a,c);const mx=(a[0]+c[0])/2+n[0]*0.2,mz=(a[1]+c[1])/2+n[1]*0.2;return pip(mx,mz,P)?[-n[0],-n[1]]:n;}
function area(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];}return s/2;}
// 다각형 정리: 겹친 점, 거의 일직선인 점 빼기
function clean(P){let Q=[];for(const q of P){const l=Q[Q.length-1];if(!l||Math.hypot(l[0]-q[0],l[1]-q[1])>0.4)Q.push([q[0],q[1]]);}
  if(Q.length>2&&Math.hypot(Q[0][0]-Q[Q.length-1][0],Q[0][1]-Q[Q.length-1][1])<0.4)Q.pop();
  for(let it=0;it<3;it++){const R=[];for(let i=0;i<Q.length;i++){const a=Q[(i-1+Q.length)%Q.length],b=Q[i],c=Q[(i+1)%Q.length];
      const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(cr>0.25||Q.length-(Q.length-R.length)<=3)R.push(b);}Q=R.length>=3?R:Q;}
  return Q;}
// 바깥으로 d 민 다각형(마이터, 날카로운 꼭짓점은 줄임)
function offsetPoly(p,d){const n=p.length,out=[];const s=area(p)>0?1:-1;
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const n1=normRaw(a,b).map(v=>v*s),n2=normRaw(b,c).map(v=>v*s);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.4,mx*n1[0]+mz*n1[1]),1,2.2);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}
  return out;}


/* ───────── 텍스처 아틀라스 4×7(한 칸 = 3.6m × 3.8m, 한 층 한 칸) ─────────
   0 인문 벽돌 띠 1 인문 1층 유리 2 유리 모자이크 3 황갈 벽돌 세로창 4 나무 루버 5 흰 네모창 6 흰 띠창 7 붉은 벽돌 창
   8 연회색 패널 세로창 9 짙은 반사 유리 10 베이지 석재 창 11 청록 유리 12 회색 핀 유리 13 석재 패널 14 1층 유리 15 마감 3×3 */
const TL={HUM:0,HUMG:1,MOS:2,TAN:3,WOOD:4,PUNCH:5,RIB:6,RED:7,PANEL:8,DARK:9,BEIGE:10,GREEN:11,FIN:12,STONE:13,GLASS:14,TRIM:15,METAL:16,STRIPE:17,ORANGE:18,JAHA:19,BROWN:20,CLAY:21,RUST:22,CLAD:23,LITES:24,MEMBERS:25,SAND:26,ENTRY:27};
const NR=7;// Two additional rows store material finishes and plain glass for the recessed facade.
// 마감 3×3: 0 흰 콘크리트 1 옥상 회색 2 짙은 금속 3 주황 처마 4 게시판 5 나무 6 붉은 벽돌 포장 7 밝은 회색 포장 8 붉은 벽돌 기둥
const TR={WHITE:0,ROOF:1,METAL:2,ORANGE:3,BOARD:4,WOOD:5,PAVR:6,PAVG:7,BRICK:8};
const BAY=3.6;
// 8동 막힌 벽돌 베이는 같은 칸의 창 사이 재료를 샘플링한다.
function tileUV(t,fu,fv){if(t&64)fu=0.39+fu*0.19;const flip=t&32;t&=31;if(flip)fu=1-fu;const col=t&3,row=t>>2;return [(col+0.004+fu*0.992)/4,1-(row+1)/NR+(0.004+fv*0.992)/NR];}
function trimUV(r,fu,fv){const col=r%3,row=(r/3)|0;const u0=3/4,v0=0;// 칸 15 = 4열 4행 마지막
  return [u0+(col+0.06+fu*0.88)/12,1-(v0+3)/NR-(row+1)/(3*NR)+(0.06+fv*0.88)/(3*NR)];}
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
// Generated by tools/bake_humsoc_atlases.cjs for an uncached, offline first visit.
const fallbackAtlasImages=["data:image/webp;base64,UklGRrAJAABXRUJQVlA4WAoAAAAQAAAAPwAAbwAAQUxQSIcAAAABcOS2kSP9/78zs+Wqsntz6ngaRAQDt40UpctMh08oyyN9VAXI5FvVSXyfOV8yPqmBhs6RpF8hHjh7J9QnJBkmqVhK0v8BgMue7gmPiKgZYfXkfGK8DgDY5gAOA4A6DaWJlCVJVop47etGz6h/5vBdn5/E8Ubik3LU/2XejqB71a92uvNfowAAVlA4IAIJAADwJwCdASpAAHAAPjEWiEOiIQm9VxYQAYJZACdMoR0z8B5h1Rfrv4q9QHSfI07Aem73X+oj8q+wB/cf6n04/M5+vHrfeiL9ifYA/vf+K9Un/k+zf6B3loftP8M/+I/51rU8K/on43eavkT8ve0P7tepn4CIk3eH+Z8z/934l/C7xg+AL13/iPyq4snnv9L/zn5q+gNqU94fM+/wHqP/kv93/L/RS+s/7L1Mf7X6Kn+96KPrD/t+4p+tZZiivNz3EAqiN7KZ6LKikNFkY+/AgT5GCo34kiWYai0BDltMeX1ZOnvodNBOlDHH+Jesc6wVpdRrV76HpcBKuXZlzZMdHv3gVJEDL41v9KqSQ+WykSu4Db315kctSQCPuhbd92K+b58U9ui7qknGZ3Z3lDW+Ht9vd51+oy8Ohyy5EasoUp8sqlpFmFLvG7UAAP70Gsu4Q3pfMK/6yux9TzoamxcYMSmOPM6rqNLuWxdVgqBf/11f/Q4e39WkH/OhURql/b8O/LD/+1g03YLfDsHjh2AP3ek+ygPtSx1mgeSignwgP8klzxigH0ai5016sLKm5laF5Yf4CO/ud2MpLHSlypsAGdRpMzwxorow8xAyyYkqOikrYLoyjIlnvk/ftjs3WailKmH0JG5B+64sF1/xsFEK5gyxiRhB6m5HrAB18atMau7jKsT0k75NjdnpQt5LhS0PyJahOA+oOqxb/RNzmapO+e6JYCzvAXgsoDaSy4HAsWfO7txKJ9009ojhNOe6tjvpdCOCgTKewqFYFJV9fDUBl4WP7Ri5yDqeqfHax/S/QMunaQqi+nQxPqJ2yz6Wpw2a1A88Oqwo8EyWaJD3opcGemBg6Izh3PKkT0w5kUK8Z+Fvc8rrpitAI9UobRy9Phuxo+h/pyXnH0O+3bzslq0dusvJUikPa2W+GfkGPlFbtpt0VedTnClrfgtzD29WCQ/V7xTutKveUsNAXLHYd8IhFd1USRDC7QTGBLHTP0NoNbC1CxcvLft3OeLu0smbgfrAF5Y3nkBVr/DPfe+I2swtGRjUAZJAiu8llXNNj0lq/AapdGrn2W/U7YMIVxzrG4+elamKhVkKwPnhYBIP9UxqghMORj1B5RlDx8yUezIoi5952dG6IpYgz6x/uFxE4PC1PSkPb1m8TpmclpfipiSIf+acYYxdG/GASz1gUgP64oZWL5eJxHj9wKw+SQJgPDJgzSoRETtkpywwWuofI7OyzjDIMBvebpLoGU/xCPnJA661pwe3PnIRcZmGAGH58SSAT3x4zUPjBcsZvmx4/hJmB1syhu0sfEAqfQc5z4pex4xU4hlTT8i3t3jvksd5KGgcXxfM4ds3uIF4xb/BTH8vKcKYDL4p0KoNCslWxxXRBdiKCngMfoqDb3Xlf/UWbapyZe1J8Q1TU9WLntnLSdEfGOSq3n99kGKhWVfY6rB2O2KT7SM9KN6R++9VOJCXGFUG5pGNHKErtyJAv2/PO26I1rt7m9km8mkCdttJl/NgdFib8xD7hmwdjQ5WoHo8spgXc/l/ZR2T4/dwiDLTgdB633aOLJxGn2FHq0kLAiHDsLWqpQT8tED6cbJKTa7IsYcAJ5vW1cjZN2t2rfPddwBHEABprJJIrdnhOSrML4JgAgE3S9MyhmepR57Ne5BRODGcGLGEG31q0AGA5aSHKb9F2U8v6ZS1Yk4PbSwzpyuERv+J2Zrzg5YZ8TyFDCFP/69S/S5WuucrtcqBS5IXycwjc0x+x0K10HNcQGMoQw4xaUAz0hN3bY/GBZCy0joIKnwCK5tTi0N7nakX1VrdB0C9t4qAsJe2SORg5anDHJZtR4P/naoawi/irqG3jg3cP0KnGfXHTyvwsZrAS4dLE0YyrNlCozBqYZtuBPvane1idrO5HCBUnWDIxdY9CpKYTkB9PztOj3yVlkQ0ufhhx+T+iSZo4UyiamBfMjcdN4uL75lM+ccrnycwEmsECH85d8PZAhOT71ijee5XbyMNpP9Q0Y0werSBJmgCP6gtI/vCnGoFGbk1KF6oSaku3cTGH9aqQLnpul9IOCCQa7W5RBcO0vI0P5S1HBSPvd5CPc9bByNh7XOMabt3J9zZNf8Dk6WQNwyt0J5mfss84Njcz2OwPemEH4xfixLewgf+60zhKILsgVOStbx7sPvv/Hh/pXe0Maqm9b78FPdcn7NNONAAATRzikzaATPOF+P0511l9gdBlkuoE0VeU/GaNuHOkmVC//4IDxTvXKFOV+f01TXA6mBy8g60o3TrZFOsi5FuxwfKmonN34/R4+our7HRz08IRZSRWJNCiKM771OggHdHqXbV2DxVpnYAl+OkQ2zVL6J2TUT4K8pvaLGv/OcJuHQnRkfctVFQMyGa+Wzes9uF+3igOFOwWJhXaQ+uW9+5HHBXLRawMn/4PGRlucb2SD3gxG1gtBRynqzW3pqPnRei/oC2VR48hxhtO2+Tuc2wuqWxmyHFlmkqdygPvjjHF5Sx25aDS15s8rEZiOWWaPQct5IUhDlq/k/ECTXsCpNqCOWvMsvgfmfSTNqK18D1z/EtE9mRRrM+acvhF5wVxbzgb3vX04u0Zd06euJzUBi9APPHa0FH18JhLBFjqWua5w2C+ByvwtUmnZ5POi9t4xVeGBMuF8Bbx5zihM4U5VDiPM5hEgwU+mn7uy2Hrh+Tsq/31UdjdJ40Q4zPVRJ5UtOCI9Xc/cbuW3dvGs0nQF/6Hd/H/aXUCEDyNmOpHbZPniTOyKWh9Us0IsP9I3iD1Abz4ipEQ/fX3ExTHt+CsCyu3rncZL9NndZe8oKqiO5TOD4dilbnksCZaXW5ome1pj0ECc5/J2cSvrV678f/9Set//+XJ/9Df/66z/8czf//dN18WvU8ZgpT0s3vdTVL6bIaHg3egzvyEPq/oZQKD1L5G1BgDBAJL4B2lljqZ9ELyPoBWHwlU1esVIqnXM9DwvmIU1BR7MEd00MhP6TKTp8e5APkodXwA9+mAPM2WF312dIjikB7/sx4ZyRF0po4ApmzIO04J9qZXLUvTLCbHg6J4zDXd3uHC2zpPnjnqI4q501/UUAAAA==","data:image/webp;base64,UklGRs4GAABXRUJQVlA4TMIGAAAvH8ANAA0gattGbb/J8Qd8AxHR/wlodG8rqpsqDSq/03zcugO2rzQBCwRo26RnkrS7vAaO2kiSpIQw/NENhHvWaqX61cuBbSRJavpBEIDyD0u2AmBGg20jSYrqTnuQf2zv/0XwHmP/J4CgkhEGDOCzkpjKgPExiAECoFJlMnw1EHgYyHpGzweYvUlIVldd4G8UD8UvhEnlEOzUQiglhJ2nkS4IKkpBUM5uG3Ar4e/BwcGCmG1k7otYDsJSQgf7/0OS9Pv9q6q1c7Zt20xtRzYz32X2XWTbtm3b5rKN//8fdPfgkH9maqtrZlaUa9tWbSt97nPO/e7urngITkQERIkIqDllEiABd73y9tmLjm3bqm2lj/XdgZDQXWtglaUQ716sCj/CQnf7eu+KCQCDCLEuCf1UPJG9r92P9xhv1XToR7vpu+77uIc/KcBqrmbXsyt01MQ6x6y3qMqAUz7e20UM25gwvVrEZ9u87aAPW/etRRM5tpigWq3Jpw1YnQhhh+yOv2/xMiPBMddvPXw2wWRhgTZhWtoEPq9oqq0NgI/ysYSQe14eZ371yuGB14/ZoHZM7RTtAX6W3YaBgPXT0jq8XZo3k91QaRtAZCrCePryxdod83QJBl2TCSArH44Yb+eWqIgUobtJR1w4L7bgt384cPIL6UCTncouDhy7/PSX+PV3v20xPvjZOTCLUt/l8esK4CPuiWIgMyF/qPAPvwHoqjHPridOCzQSE3XCeLsoseJcaOZxKT8lgBn6DpxQKXg1xZN6/FJ9v3GBmZW0xbutngcTK6OsCvIYXPXMZ3Plp/vOtwlOVNML63mtzRoS8UCs+F+t1w1//fzq9m9xcgjUrfhbK8AH7ZqCwFOCHY+vMWKlViShtLpn9r/VRHvA4kuZSCWMUDVKgCEBSBqNZBEhFlE4mmDD8JC0ou581Z3jCm3rSZPU+pLl214qbBT7WL7JvA2qYcQikrC9ueL2uxdztVoQUmSf7z6REnYBmhjNdt8qF1z8/DDx6gU3XBoUp2EkMazyBFrq38yBzIj6TJyYKrvf/FZtYw5p9qjsnhbBTjWXBDuBvkPghTJmmNRc16a+FBxgWpVVnQ+rpZYaRYWPDL8YD3/ru1MxcZxRnqt1SWvUeglplDI1V/xaaZwAErF09uKCXwvAIli9tOUqUrGkw+JfOqZjXaBVaDdCIkOQTNIU6eRxaWV9kJaCnw6zzqm+3BUEAeNg1bus/bmWfb1mhcQ32th+U3nrFXHRza+WWrjKVz7t8M8v8/3Z76d3/p4wSYv+Z/JxYRJUkKDVprF+v/HM/GjdxAfVNuu1z+dHAsoiRAhIKZ75weTkXHVTmMq0p66uhLD+8d3y1FJZvbsbKvL5v1qVC3Ps9KBSgFbjAcaGJUkg1bC0Akx65N7h2wcHPhtij0qrJEHRmpl0nvn0/HXUC4dwxPSo10NLbm/Cf0vuIBZFRVwOiRCCMDWRBcIhBimlMvmsElPFyPRiEXn7erXMhvDDIZeMpqk0PykyBaFopk471TBT+cNlmyEIy95eCVotTBIcYbIl9vIAmuJd1+cDzTIiDsPiJaVec8z3BGw1xgA9lKFzLtYLE04GxZr3dojjuC2MIOkA+ClLq+qykM5+ccj2/Cwxo0Zz8s8fIuFJweA46/hPB2yeTCmBsDGvbsFjiDvgGj8RIVZHpqLrwut5mb+meOIUQivNtb2ycF8GvTmPz5PGIkhYfHvSXKabT1Y2YytsGvHRTdFKlZD04m7BMN8/p/zItoRgTLUJRt2sWrMWs5iVjnQrlmtqInmEpEmxQkqnuf4v7M/N//eVEKGl0N2+7WDotXkmreiatqU8uHHhyT8rxQhHIb3WYUnbUDTTwVWxCTDQPUnnS8s2DgFGvx9SCAwWoZ8BKkaJQ5psP3fT/H15Y5Q4f+j0eoGOBqdV22nP+UGDfGvHeVHB6mxvF4K1TvirD4awC4sRyMpNgI1Pvs6b/1Oxk39vuPxd6cStBf789dK7R8EkhateP5TOXuyAcMd6uPPCCGJd41JPEElWK+DO20eQwNbUqDOnNQdw4+XL3mGXk18x4T/ZPbzoKAVYagG+4u+fPf+N2v/NdcHnA1I7xkmXP334/oNNT97nkfvzQSWYKnMoc8QIx8gYHWPe/Ooy7U50DkQlfjyjUgwkhYiBHgkDtgiPH/2/+t8vCe0N0VWibRgYH4fxcYZeGbL/zx4pXkPiAFSYwJZBWzds+kaWBj4JQ3jl4y89E1MzfV7qfFGqRAwahDGetT5FaVrJgDJIIqTgko8wM81IrTDYc3kGMCDyzqpBS/ivBw==","data:image/webp;base64,UklGRrICAABXRUJQVlA4TKUCAAAvD8AGAAEzbds0exP+jMchov9JBexCbb7SgaJGkpR+r3+Re8x8QiL6H8QaY4x0i8bqr1xvYX9fo4ecbdtM21X/vt/M3ie2bTupXNno7Npmm8q2k0oVe9u27aWzZ+aLQops266tjHXeeXXfJ2c6EFXUoNA5ahw6Q0ewqODpQHAUfYgS3M/p3r8jPypN/HRt60dMUNsqJmxwfEofeWDfumtrrmd9zpd9w1VGY4P+AqgnVblV8A0z+WE0HPyQliuQlADAAIH6DkCqw6Jqgrg97QyoavkIKti3SYqZerLOQkW7N7cCjeRV/+a793EBV+VbvUP3GqpNtu29iFEmT4dl12bceB9H41RP8cHDRcNnlzxmUybPh4GPuz75mC7JJQhpdbhcCwCTBujZcOfgnYPPhkrrn+lOie0BX9+TlJrWvq28RZ+Had/SmLhybh16PWTSrkCy8dmxq9l82Pdf9YONgkABIUqy+tXye8mw7BMhLLKt/Vr9naLYXWK8HW9Lb6lkKJVyZFZob06cKaRT9t2MIpjN/143pnou1Zvx1MWJn+/1vTOT8ak4+7ZrIFvH50SVHDx0Yby0OHTBKlESW758BUipGYHm0KHTe3e3n+x0ny8bpDWoiO8CGiodTaHuelC3XXP0XYlRW0H5X3YKjWOzH3aUFrehH7Nmmvp6OhlDK+/Gzou1dsdauOvjnklJIb/YKJPijRArmr6OWRmf8niyrbK4fU8uKr9cE2KWexVHdjt2xYnxGcWFYP5TBWR2SQGLQLkCgBKbAAAKCADUFwoYAgAlAAIAlS8FQTyH0GW0kw9ADkGQdk9SNM557/ubM/V/9v5/taVKZGov31RqRfuVMhb3GOJnZrKlAAIFQZJYGsQEWCEmXSrXCpWnGJCYECgAhEpgQBr8DwA="];
async function decodeAtlasImage(url){
  const image=new Image();
  image.decoding="async";
  image.src=url;
  await image.decode();
  return image;
}
async function loadAtlasImage(url){
  if(typeof createImageBitmap==="function"){
    const response=await fetch(url);
    if(!response.ok)throw new Error("HTTP "+response.status+" "+url);
    const blob=await response.blob();
    try{
      // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap sources.
      return await createImageBitmap(blob,{imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"});
    }catch{/* Older bitmap decoders may only support the image element path. */}
  }
  return decodeAtlasImage(url);
}
async function loadAtlas(){
  const channels=["color","emissive","roughness-metalness"];
  let images;
  // Mirror the 512px longest-side cap that perf.js applies to mobile canvases.
  const capped=!!T.__mobGuarded;
  const tiers=MOBILE||capped?["-small"]:["","-small"];
  for(const suffix of tiers){
    const jobs=channels.map(channel=>{
      const size=capped&&channel==="color"?"-capped":suffix;
      return loadAtlasImage("tex/humsoc-"+channel+size+".webp");
    });
    try{images=await Promise.all(jobs);break;}
    catch{
      // Release late bitmaps without holding up the fallback.
      for(const job of jobs)job.then(image=>image.close?.(),()=>{});
    }
  }
  if(!images)images=await Promise.all(fallbackAtlasImages.map(decodeAtlasImage));
  const textures=images.map((image,i)=>{
    const texture=new T.Texture(image);
    texture.flipY=!(typeof ImageBitmap!=="undefined"&&image instanceof ImageBitmap);
    if(i<2)texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    texture.needsUpdate=true;
    return texture;
  });
  return {map:textures[0],emi:textures[1],rmt:textures[2]};
}

/* ───────── 짓기 ───────── */
let G=null,gh=null;
function boxT(A,q,y0,w,h,d,ry,side,top,k){// side/top: 타일 번호(0~14) 또는 마감 칸(100+r)
  BuildingGeometry.boxPanels(A,q,y0,w,h,d,ry,6,quad,n=>{
    const tt=n[1]!==0?top:side;
    return (x,y,z,u,v)=>{
      const t=tt>=100?trimUV(tt-100,u,v):tileUV(tt,u,v);
      return [x,y,z,n[0],n[1],n[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.55:0.9)];
    };
  });
}
const TRM=r=>100+r;
// The same atlas is used by the night shader. Positive d is outwards, away from the room.
function localBay(A,origin,e,y0,w,h,light) {
  const ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L,nx=e.n[0],nz=e.n[1];
  const face=(corners,n,surface,lightFactor=1,glass=false)=>{
    const norm=[ux*n[0]+nx*n[2],n[1],uz*n[0]+nz*n[2]];
    const vs=corners.map(([x,y,d],i)=>{
      const uv=surface>=40?tileUV(glass?TL.LITES:TL.MEMBERS,((surface%4)+.08+(i===1||i===2?.84:0))/4,
        ((Math.floor((surface-40)/4)%2)+.08+(i>=2?.84:0))/2):
        tileUV(surface,clamp(x/w,.007,.993),clamp(y/h,.007,.993));
      return [origin[0]+ux*x+nx*d,y0+y,origin[1]+uz*x+nz*d,...norm,...uv,light*lightFactor];
    });
    quad(A,...vs);
  };
  const panel=(l,r,b,t,d,surface,k=1,glass=false)=>{
    if(r-l>.001&&t-b>.001)face([[l,b,d],[r,b,d],[r,t,d],[l,t,d]],[0,0,1],surface,k,glass);
  };
  // Exposed front and both sides of a blade; embedded back sits in the glazing frame.
  const blade=(x,w0,lo,hi,d0,d1,material)=>{
    panel(x-w0/2,x+w0/2,lo,hi,d1,material);
    for(const side of [-1,1]){
      const xx=x+side*w0/2;
      face([[xx,lo,d0],[xx,lo,d1],[xx,hi,d1],[xx,hi,d0]],[side,0,0],material,.83);
    }
    face([[x-w0/2,hi,d0],[x+w0/2,hi,d0],[x+w0/2,hi,d1],[x-w0/2,hi,d1]],[0,1,0],material);
  };
  return {face,panel,blade};
}
// Distant buildings keep their close-up jobs until the first visit.
// Share only the read-only opening dimensions within the same building.
function sameBars(a,b){
  if(a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function windowProfile(A,s){
  const list=A.windowProfiles??=[];
  for(let i=list.length-1;i>=0;i--){
    const p=list[i];
    if(p.left===s.left&&p.right===s.right&&p.bottom===s.bottom&&p.top===s.top&&
       p.depth===s.depth&&p.frame===s.frame&&p.frameDepth===s.frameDepth&&
       p.sillProjection===s.sillProjection&&p.sillThickness===s.sillThickness&&
       p.reveal===s.reveal&&p.blind===s.blind&&sameBars(p.verticals,s.verticals)&&sameBars(p.horizontals,s.horizontals))return p;
  }
  list.push(s);return s;
}
function fenestration(A,pa,e,w,h,y0,config,tl,f,k,nb,light) {
  const kind=tl&31,ty=config.ty,dong=config.id;
  // The two upper window bands over the stairs of 16-1 sit behind one white surround.
  // Keep the structural recess at both viewing distances.
  const boxedFront=e.ribbonFront&&f>=config.nf-2;
  if(boxedFront){
    const outer=localBay(A,pa,e,y0,w,h,light),depth=.94;
    const last=f===config.nf-1,lo=(last?.06:.27)*h,hi=last?h+RIB_TOP.open:.94*h;
    const left=(k===0&&e.frameStart) ? .44 : 0;
    const right=(k===nb-1&&e.frameEnd) ? w-.44 : w;
    outer.panel(0,w,0,lo,0,42);
    if(last)outer.panel(0,w,.95*h,hi,-depth,40,.45);else outer.panel(0,w,hi,h,0,42);
    outer.panel(0,left,lo,hi,0,42);outer.panel(right,w,lo,hi,0,42);
    outer.face([[left,lo,0],[right,lo,0],[right,lo,-depth],[left,lo,-depth]],[0,1,0],42);
    outer.face([[left,hi,0],[right,hi,0],[right,hi,-depth],[left,hi,-depth]],[0,-1,0],42,.78);
    for(const [x,n,edge] of [[left,1,left>0],[right,-1,right<w]]){
      if(edge)outer.face([[x,lo,0],[x,hi,0],[x,hi,-depth],[x,lo,-depth]],[n,0,0],42,.85);
    }
    pa=[pa[0]-e.n[0]*depth,pa[1]-e.n[1]*depth];
  }
  const {face,panel,blade}=localBay(A,pa,e,y0,w,h,light);
  const selector=hash(k+1,f+7,e.i+1);
  const end=e.end,topFloor=f===config.nf-1;
  // Metadata chooses a real building family. Dimensions, profiles and pane divisions are in metres.
  let wall=TL.CLAD,frame=40,glass=0,depth=.24,frameSize=.065,rails=[.5],transoms=[],sill=.055;
  let l=.10,r=.90,b=.25,t=.81;
  const open=(l,r,b,t,opts={})=>{
    if(r-l<.055||t-b<.06)return;
    const g=40+glass+((opts.blind??(selector<.22&&glass!==2))?4:0);
    const settings=windowProfile(A,{left:l,right:r,bottom:b,top:t,depth,frame:frameSize,frameDepth:Math.min(.075,depth*.52),
      verticals:rails,horizontals:transoms,sillProjection:sill,sillThickness:.06,...opts});
    A.windowJobs.push({pa,e,w,h,y0,light,g,frame,reveal:opts.reveal??wall,sill:opts.sill??frame,settings});
    // Beyond the close viewing range the aperture keeps its dimensions, glass and muntins.
    // Omit the return and sill profiles, which are smaller than a pixel there.
    A.mode="far";panel(l,r,b,t,-.018,g,1.04,true);
    const bar=settings.frame*.86;
    for(const frac of settings.verticals){const x=l+(r-l)*frac;panel(x-bar/2,x+bar/2,b,t,-.005,frame);}
    for(const frac of settings.horizontals){const y=b+(t-b)*frac;panel(l,r,y-bar/2,y+bar/2,-.009,frame);}
    A.mode="both";openingCount++;
  };
  // Punch the surrounding cladding before generating any jamb. All recesses have an open mouth.
  const hole=(l,r,b,t,options={})=>{
    const L=l*w,R=r*w,B=b*h,T=t*h;
    panel(0,w,0,B,0,wall);panel(0,w,T,h,0,wall);
    panel(0,L,B,T,0,wall);panel(R,w,B,T,0,wall);
    open(L,R,B,T,options);
  };
  const pond=ty==="jaha"&&e.n[1]>.77&&e.n[0]<-.35&&e.L>30;
  const cafe=pond&&k===nb-2,bank=pond&&k===0;
  const grade=cafe?config.cafe.base:bank?config.bank.base:y0+.025;
  if((cafe||bank)&&y0<grade+2.72&&y0+h>grade||(ty==="dongwon"&&e.i===6&&f===0)){
    // One pair of glazed leaves crosses the sloping bank floor datum. Clip the two wall bays
    // independently, then emit the entire frame and its handles once at the real threshold.
    const base=grade-y0,head=base+2.72,lo=Math.max(0,base),hi=Math.min(h,head);
    wall=cafe?42:40;frame=41;glass=2;depth=.18;frameSize=.052;rails=[.5];transoms=[.81];sill=0;
    panel(0,w,0,lo,0,wall);panel(0,w,hi,h,0,wall);
    panel(0,.04*w,lo,hi,0,wall);panel(.96*w,w,lo,hi,0,wall);
    if(base>=0){
      open(.04*w,.96*w,base,head,{blind:false});
      for(const u of [.45,.55])blade(w*u,.045,base+.71,base+1.23,-.15,-.04,41);
    }
    return;
  }
  if((dong==="6"||dong==="7")&&(f===2||f===3)){
    const target=dong==="6"?[319.90,159.47]:[316.44,164.70];
    const [distance,center]=segDist(...target,e.a,e.c);
    const u=(center[0]-pa[0])*(e.c[0]-e.a[0])/e.L+(center[1]-pa[1])*(e.c[1]-e.a[1])/e.L;
    if(distance<.52&&u>=0&&u<w){
      // The covered passage meets an interior portal in both classroom wings.
      const l=Math.max(.10,u-1.00),r=Math.min(w-.10,u+1.00),hi=h-.45,back=-1.85;
      panel(0,w,hi,h,0,42);panel(0,l,0,hi,0,42);panel(r,w,0,hi,0,42);
      for(const [x,n] of [[l,1],[r,-1]])face([[x,0,0],[x,0,back],[x,hi,back],[x,hi,0]],[n,0,0],42,.85);
      face([[l,0,0],[r,0,0],[r,0,back],[l,0,back]],[0,1,0],42);
      face([[l,hi,0],[r,hi,0],[r,hi,back],[l,hi,back]],[0,-1,0],42);
      panel(l,r,0,hi,back,40,.74);
      for(const x of [l+.055,(l+r)*.5,r-.055])blade(x,.045,0,hi,back,back+.06,41);
      return;
    }
  }
  if(ty==="stone"&&kind===TL.STONE){
    // The 2024 photograph of the curved granite wall shows a low run of windows and horizontal stone joints.
    const lowLights=e.n[0]>.52&&f===0;
    if(lowLights){wall=TL.SAND;frame=41;glass=2;rails=[.5];sill=.06;hole(.10,.90,.23,.58,{depth:.25,reveal:42,blind:false});}
    else panel(0,w,0,h,0,TL.SAND,.94);
    for(let row=1;row<=5;row++){
      const y=row*h/6;
      if(!lowLights||y<h*.23||y>h*.58)panel(0,w,y,y+.019,.008,41,.72);
    }
    return;
  }
  if((ty==="dark"&&e.n[0]<-.96&&pa[0]>155&&pa[0]<162)||
     (ty==="mgmt"&&e.n[0]>.96&&pa[0]>145&&pa[0]<151)){
    // Adjacent views east of the research arcade show two plain stone
    // returns across the steps, with a single slit on the faculty stair core.
    panel(0,w,0,h,0,42,ty==="dark"?.98:.80);
    for(let y=.82;y<h;y+=.86)panel(0,w,y,y+.018,.012,41,.72);
    panel(w*.48,w*.48+.018,0,h,.013,41,.78);
    if(ty==="dark"&&k===Math.floor(nb*.45))panel(w*.30,w*.62,0,h,.026,40,.59,true);
    return;
  }
  if(ty==="ribbon"&&f<0){
    // Open parking undercroft: a shaded back wall behind the round of columns.
    panel(0,w,0,h,0,40,.42);panel(0,w,.80*h,.80*h+.05,.02,41,.40);return;
  }
  if(ty==="elevator"){
    wall=42;frame=41;glass=3;depth=.065;frameSize=.052;rails=[.5];transoms=[];sill=0;
    hole(.007,.993,.014,.986,{reveal:41,blind:false});return;
  }
  if(ty==="punch"&&e.n[1]<-.91){
    // 16동 북쪽 끝벽(카카오 로드뷰 2026-08, 박물관 앞길): 밝은 회색 평판 두 장 사이에 짙은 계단창 띠가 땅에서 처마까지 선다.
    // 띠는 북동 모서리에서 한 칸 들어가 있고, 뒤로 물러난 B동의 짧은 끝벽에는 창이 없다.
    if(e.L<15||k!==(e.c[0]>e.a[0]?nb-2:1)){panel(0,w,0,h,0,TL.CLAD);return;}
    const l=.11*w,r=.89*w,back=-.58;
    panel(0,l,0,h,0,TL.CLAD);panel(r,w,0,h,0,TL.CLAD);
    for(const [x,n] of [[l,1],[r,-1]])face([[x,0,0],[x,0,back],[x,h,back],[x,h,0]],[n,0,0],42,.70);
    panel(l,r,0,h,back,42,.72,true);
    for(const x of [l+.05,l+(r-l)*.36,r-.05])blade(x,.09,0,h,back,back+.13,40);
    panel(l,r,.47*h,.47*h+.09,back+.10,40);
    panel(l,r,0,.17,back+.36,41,.78);face([[l,.17,back],[r,.17,back],[r,.17,back+.36],[l,.17,back+.36]],[0,1,0],41,.8);
    if(topFloor)face([[l,h,0],[r,h,0],[r,h,back],[l,h,back]],[0,-1,0],42,.7);
    return;
  }
  if(ty==="punch"&&e.n[0]>.9&&e.n[1]>.12){
    // 16동 동쪽 벽(같은 로드뷰, 박물관 모퉁이): 밝은 회색 평벽에 짙은 틀의 넓은 세 짝 창이 고르게 늘어선다.
    // 북쪽 동 모서리(6m 짜리 짧은 변)는 민벽 4m 다음에 푸른 유리 띠가 현관 위로 꼭대기까지 선다.
    // B동(가장 긴 변)은 북쪽 모서리 두 칸에만 좁은 창이 하나씩 있다.
    const q=e.a[1]<e.c[1]?k:nb-1-k,tower=e.L<15,flip=e.a[1]>e.c[1];
    const span=(a,b)=>flip?[1-b,1-a]:[a,b];
    wall=TL.CLAD;glass=2;frame=40;depth=.20;frameSize=.075;transoms=[];sill=.05;rails=[.22,.78];
    if(tower&&q===0){panel(0,w,0,h,0,TL.CLAD);return;}
    if(tower&&q===1){
      const [a,b]=span(.26,.97);rails=[.33,.67];sill=0;depth=.12;
      if(f>1){glass=3;transoms=[.5];hole(a,b,0,topFloor?.86:1,{reveal:40,blind:false});}
      else{
        transoms=[.74];hole(a,b,.02,.80,{reveal:40,blind:false});
        const L=(a-.05)*w,R=(b+.05)*w,y=.84*h;panel(L,R,y,y+.22,.95,42);
        for(const [t,n] of [[y+.22,1],[y,-1]])face([[L,t,0],[R,t,0],[R,t,.95],[L,t,.95]],[0,n,0],42,n>0?1:.7);
        for(const [x,n] of [[L,-1],[R,1]])face([[x,y,0],[x,y,.95],[x,y+.22,.95],[x,y+.22,0]],[n,0,0],42,.85);
      }
      return;
    }
    if(e.L>48&&q<2){
      rails=[];const [a,b]=q?span(.64,.97):span(.37,.70);
      hole(a,b,.34,.74,{blind:false});if(!q)blade((flip?.92:.08)*w,.13,0,h,0,.14,42);return;
    }
    hole(.08,.92,.36,.72,{blind:false});
    if(e.L<48&&q===0)blade((flip?.985:.015)*w,.13,0,h,0,.14,42);// 유리 띠 옆 홈통
    return;
  }
  if(ty==="grayfin"&&f<config.nf-1&&e.n[0]>.45&&e.n[1]>.45&&e.L>28){
    wall=TL.CLAD;frame=41;glass=0;frameSize=.073;depth=.13;rails=[.5];transoms=[];sill=.03;
    hole(.026,.974,.18,.76,{reveal:41,blind:false});
    panel(.028*w,.972*w,.025*h,.169*h,.018,43,.94,true);
    panel(.028*w,.972*w,.78*h,.97*h,.018,43,.96,true);
    return;
  }
  if(ty==="grayfin"&&f>0){
    const midX=pa[0]+(e.c[0]-e.a[0])*w/(2*e.L);
    // SNU Law Magazine vol.4, pp.4–7. The southwest end has punched openings in a solid face.
    if((e.end&&midX<49)||(!e.end&&e.n[0]>.48&&midX<48)){
      wall=42;frame=41;glass=0;rails=[.48];transoms=[.76];depth=.38;sill=.065;
      hole(.22,.77,.32,.77,{blind:false});return;
    }
  }
  if(ty==="mgmt"&&f>=config.loungeBottom+2){
    // SNU Business 2020 / Economist 2022. Isolated silver vertical strips cross the stone panel courses.
    wall=TL.SAND;glass=0;frame=41;rails=[];transoms=[.23];sill=0;depth=.20;
    const longStrip=f>=4?(k%7<3||k%7===5):(k%7===0||k%7===3);
    if(longStrip)hole(.32,.70,.013,.984,{reveal:42,blind:false});else panel(0,w,0,h,0,wall);
    return;
  }
  if(ty==="jaha" && f>=0){
    // Cafeteria/bank: rectangular white concrete grid above the dark arcaded banking hall.
    wall=f===0?40:42;frame=f===0?40:41;glass=f===0?2:0;depth=f===0?.62:.27;rails=[.5];transoms=f===0?[.70]:[.57];sill=.035;
    if(f>0){transoms=[.32,.65];rails=[];depth=pond&&k===0?1.16:.32;}
    hole(f===0?.17:.055,f===0?.83:.945,f===0?.015:.07,f===0?.89:.955,{blind:false});return;
  }
  if(dong==="2"&&e.n[1]<-.80&&e.L>22){
    const local=gh(pa[0]+e.n[0]*.6,pa[1]+e.n[1]*.6);
    if(local>=y0-.72&&local<y0+h-1.05){
      wall=TL.BROWN;frame=41;glass=2;depth=.26;rails=[.5];transoms=[];sill=.04;
      const lower=Math.max(.15,(local+.44-y0)/h),upper=.91;
      hole(.055,.945,lower,upper,{blind:false});
      const count=Math.max(3,Math.round(w*.89/.18));
      for(let j=1;j<count;j++)blade((.055+.89*j/count)*w,.038,lower*h,upper*h,-.108,-.055,41);
      return;
    }
  }
  if(ty==="hum" && kind===TL.HUM){
    wall=TL.BROWN;glass=f===config.nf-1?0:3;frame=topFloor?40:41;depth=topFloor?.21:.32;
    const midX=pa[0]+(e.c[0]-e.a[0])*w/(2*e.L),midZ=pa[1]+(e.c[1]-e.a[1])*w/(2*e.L);
    if(dong==="1" && f>=0 && Math.hypot(midX-149.3,midZ-192.4)<5.5){
      wall=42;frame=41;glass=1;frameSize=.056;sill=0;depth=.22;rails=[.5];transoms=[.27];
      hole(.012,.988,.075,.966,{reveal:42,blind:false});
      // Half-landings and the sloping concrete stringer remain visible through the corner glazing.
      const left=(f%2?.72:.24)*h,right=h-left,offset=-.10;
      face([[.08*w,left,offset],[.92*w,right,offset],[.92*w,right+.095,offset],[.08*w,left+.095,offset]],
        [0,0,1],42,.82);return;
    }
    if(end){
      // 3, 5, 6 and 7 have broad blind brick end panels. At 7 the stair landings form a vertical slot.
      if(dong==="7" && k===Math.floor(nb/2) && f>=0){
        // The two landing slots have solid chest walls and open, dark returns.
        panel(0,.16*w,0,h,0,wall);panel(.84*w,w,0,h,0,wall);
        panel(.16*w,.84*w,0,.52*h,0,42);panel(.16*w,.84*w,.91*h,h,0,42);
        for(const [x,dir] of [[.16*w,1],[.84*w,-1]])
          face([[x,.52*h,0],[x,.52*h,-2.3],[x,.91*h,-2.3],[x,.91*h,0]],[dir,0,0],42,.75);
        face([[.16*w,.52*h,0],[.84*w,.52*h,0],[.84*w,.52*h,-2.3],[.16*w,.52*h,-2.3]],[0,1,0],42,.77);
        panel(.16*w,.84*w,.50*h,.92*h,-2.28,40,.64);return;
      }
      if(dong==="5"&&k===nb-2&&f>=1){
        // The end staircase has one continuous silver-lined strip of landing windows.
        wall=TL.BROWN;frame=41;glass=1;depth=.33;rails=[.50];transoms=[.32,.79];
        hole(.20,.80,.035,.965,{reveal:42,blind:false});return;
      }
      panel(0,w,0,h,0,wall);return;
    }
    const narrow=topFloor||(dong==="3"&&e.n[0]>-.50)||dong==="7"||f<0;
    if(f<0 && selector>.48){panel(0,w,0,h,0,wall);return;}
    if(narrow){l=.20;r=.80;b=.33;t=.78;transoms=[];}
    else{l=.085;r=.915;b=.37;t=.905;rails=dong==="1"?[.52]:[.41];transoms=[];}
    hole(l,r,b,t,{reveal:narrow?wall:42});
    return;
  }
  if(kind===TL.MOS){
    // 4: frosted glass squares are set against shadow joints, with scattered clear, opening panels.
    panel(0,w,0,h,-.15,40);
    for(let j=0;j<3;j++){
      const cuts=(k+j+e.i)%3===1?[0,.25,.73,1]:[0,.5,1];
      for(let i=1;i<cuts.length;i++){
        const L=w*cuts[i-1]+.018,R=w*cuts[i]-.018,B=h*j/3+.019,T=h*(j+1)/3-.019;
        const variation=hash(k*7+i,f*3+j,e.i),d=-.025-.05*variation;
        if(variation<.20){frame=40;glass=1;frameSize=.038;rails=[];transoms=[];sill=0;open(L,R,B,T,{depth:.136,reveal:41,blind:false});}
        else panel(L,R,B,T,d,45+Math.floor(variation*3)%3,.88+.17*variation);
      }
    }return;
  }
  if(kind===TL.TAN){
    wall=TL.CLAY;frame=40;glass=2;depth=.33;sill=0;
    if(e.entrance && f===0 && Math.abs(k-(nb-1)*.47)<1.12){
      frame=40;glass=2;rails=[.5];transoms=[.76];hole(.01,.99,.005,.98,{depth:1.45,reveal:wall,blind:false});return;
    }
    if(tl&64 || f<=0){panel(0,w,0,h,0,wall);return;}
    const widths=[.30,.44,.19,.53,.26],size=widths[(k+e.i)%widths.length];
    const left=(k%3===1?.72:.19)*(1-size);
    rails=size>.38?[.57]:[];transoms=[.30,.86];
    hole(left,left+size,.025,.975,{reveal:40,blind:false});
    const l=left*w,r=(left+size)*w,projection=.20+(k%3)*.13;
    // Folded dark sheet-metal reveals alternate with the brick piers of Doosan Humanities Hall.
    // Their outer return is opaque, leaving the narrower operating sash visible beyond it.
    if(k%3===1&&f>=2){
      const x=l-.17;
      face([[x,.024*h,projection],[l,.024*h,0],[l,.979*h,0],[x,.979*h,projection]],[0,0,1],40,.71);
    }
    for(const x of [l,r])blade(x,.074,.022*h,.98*h,-.045,projection,40);
    panel(l,r,.022*h,.022*h+.082,projection,40);
    face([[l,.98*h,0],[r,.98*h,0],[r,.98*h,projection],[l,.98*h,projection]],[0,1,0],40);
    return;
  }
  if(ty==="wood"&&f>=1&&f<config.nf-1&&(e.n[1]<-.70||e.n[0]>.78)){
    // Humanities 14: the northeast bank sees reddish infill and narrow
    // punched lights. The wood screen belongs on the opposite frontage.
    const x=pa[0]+(e.c[0]-e.a[0])*w/(2*e.L);
    wall=TL.CLAY;frame=41;glass=3;depth=.30;frameSize=.065;rails=[];transoms=[.73];sill=.055;
    if(e.end||x>372.5){
      panel(0,w,0,h,0,TL.RUST,.92);
      panel(0,w,h-.29,h-.22,.145,41,.84);
    }
    else {const a=k%3===1?.19:.49;hole(a,a+.31,.09,.91,{blind:false});}
    panel(0,w,h-.23,h,.13,42);
    // East service terrace. Pale slab ends and exposed vertical drainage divide the red-brown piers.
    if(!e.end&&(k===1||k===nb-3)){
      blade(.082,.087,0,h,.14,.256,41);
      for(const y of [.24,.83])blade(.082,.13,h*y,h*y+.046,.12,.27,41);
    }
    return;
  }
  if(kind===TL.WOOD){
    wall=42;frame=40;glass=0;rails=[.5];transoms=[.23];depth=.28;sill=0;
    hole(.012,.988,.045,.96);
    const count=Math.max(1,Math.round(w/(e.end?1.1:.92)));
    for(let j=0;j<count;j++)blade((j+.5)*w/count,.14,f>=2?0:.04*h,h,-.19,.46,43);
    return;
  }
  if(kind===TL.STONE){
    if(ty==="stone"){panel(0,w,0,h,0,TL.SAND,.96);return;}
    panel(0,w,0,h,0,TL.CLAD);return;
  }
  if(ty==="stone"&&e.n[0]>.88&&f===0){
    // East courtyard: glazing continues around the bend below the pale stone band.
    wall=TL.SAND;glass=2;rails=[.50];transoms=[.73];frame=41;
    hole(.035,.965,.035,.84,{depth:.40,reveal:42,blind:false});return;
  }
  if(ty==="stone"){
    // 84: a two-storey fin screen over the recessed entrance in an otherwise stone wall.
    wall=TL.SAND;frame=41;glass=2;depth=.55;sill=0;rails=[.5];transoms=[];
    hole(.015,.985,.02,.985,{reveal:41,blind:false});
    for(let j=0;j<6;j++)if(f>0||k!==Math.floor(nb/2))blade((j+.5)*w/6,.065,.03*h,h,-.43,.19,41);
    return;
  }
  switch(kind){
    case TL.PUNCH:
      wall=TL.CLAD;glass=0;depth=topFloor?.34:.24;rails=[];transoms=[];
      // 16: two tall individual lights per structural bay, separated by a stone pier.
      panel(0,w,0,h*.22,0,wall);panel(0,w,h*.84,h,0,wall);
      for(const [a,b] of [[0,.085],[.43,.57],[.915,1]])panel(a*w,b*w,.22*h,.84*h,0,wall);
      for(const [a,b] of [[.085,.43],[.57,.915]])open(a*w,b*w,h*.22,h*.84,{horizontals:[.22]});
      return;
    case TL.RIB:
      if(boxedFront){
        wall=40;frame=40;glass=1;rails=[.5];transoms=[.56,.79];depth=.08;sill=0;
        hole(.008,.992,.105,.95,{reveal:40,blind:false});
        // Dark horizontal louvre racks stand in the recess over the upper part of each glazed storey.
        for(let j=0;j<5;j++){
          const y=(.60+j*.075)*h;
          panel(0,w,y,y+.055,.62,40,.86);
          face([[0,y,.24],[w,y,.24],[w,y,.62],[0,y,.62]],[0,-1,0],40,.55);
          face([[0,y+.055,.24],[w,y+.055,.24],[w,y+.055,.62],[0,y+.055,.62]],[0,1,0],40,.95);
        }
        blade(.05*w,.06,.57*h,.93*h,.05,.64,40);return;
      }
      wall=42;frame=40;glass=1;sill=0;rails=[.47];transoms=[.53,.81];
      if(end){
        depth=.65;hole(k===0?.15:.004,k===nb-1?.85:.996,.14,.96,{reveal:42});
        for(const x of [.27,.78])blade(x*w,.093,.15*h,.97*h,-.38,.18,40);
      }else{
        depth=.33;hole(.02,.98,.13,.93,{reveal:41});
        blade(.11*w,.19,.10*h,.98*h,-.13,.36,41);
      }return;
    case TL.RED:
      wall=TL.RUST;frame=40;glass=0;l=.10;r=.90;b=.26;t=.78;depth=.31;rails=[.33];transoms=[.73];sill=.065;break;
    case TL.FIN:
      wall=ty==="redframe"?42:TL.CLAD;frame=41;glass=3;l=.025;r=.975;b=.18;t=.86;depth=.24;
      rails=[.49];transoms=ty==="grayfin"?[]:[.23];sill=0;break;
    case TL.PANEL:
      wall=TL.SAND;glass=2;frame=40;l=.2;r=.54;b=.03;t=.97;rails=[];transoms=[.30];depth=.33;sill=0;break;
    case TL.DARK:
      wall=40;glass=2;l=.005;r=.995;b=.008;t=.992;rails=[.5];transoms=[.46];depth=.042;frameSize=.025;sill=0;break;
    case TL.GREEN:
      wall=ty==="lawlib"?42:41;frame=40;glass=1;l=.005;r=.995;b=.025;t=.975;
      rails=ty==="lawlib"?[.32,.66]:[.5];transoms=ty==="redframe"?[.34]:[.20];depth=ty==="lawlib"?.095:.16;frameSize=.038;sill=0;break;
    case TL.BEIGE:
      wall=TL.CLAD;frame=41;glass=1;l=.05;r=.95;b=.12;t=.86;rails=[.24,.50,.76];transoms=[.72];depth=.34;break;
    case TL.JAHA:
      wall=42;frame=41;glass=1;l=.042;r=.958;b=.09;t=.91;rails=[.25,.50,.75];transoms=[.27,.70];depth=.27;sill=0;break;
    default: // Glass doors and floors set inside a portico; 5 has a glazed ground-floor wall.
      wall=42;frame=41;glass=3;l=.018;r=.982;b=.02;t=.94;rails=[.34,.67];transoms=[.76];depth=.22;frameSize=.062;sill=0;
  }
  hole(l,r,b,t);
}
let openingCount=0;
// 사진에서 식별되는 입면을 기준으로 앞뒤 방향을 고른다. 실제 사진에는 도면상의 방위가 없다.
const courtFocus={"1":[145,181],"2":[154,169],"3":[180,152],"5":[270,158],"6":[269,158],"7":[270,158]};
function edgeFrame(P,a,b){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const n=outN(a,b,P),angle=Math.atan2(dz,dx);
  return {length,n,angle,point:(u,d)=>[a[0]+dx*u+n[0]*d,a[1]+dz*u+n[1]*d]};
}
function entrySteps(A,edge,fraction,landing,width,minimumRise){
  const u=edge.length*fraction,stone=TRM(TR.PAVG),nosing=TRM(TR.WHITE);
  const grade=gh(...edge.point(u,4)),rise=Math.max(minimumRise,landing-grade),steps=Math.min(25,Math.ceil(rise/.165));
  const top=Math.max(landing,grade+minimumRise);
  for(let i=0;i<steps;i++){
    const q=edge.point(u,.25+(i+.5)*.31),ground=gh(...q)-.12,height=top-i*rise/steps-ground;
    if(height>0)boxT(A,q,ground,width,height,.32,edge.angle,nosing,stone,.95);
  }
  boxT(A,edge.point(u,-.16),top-.16,width,.18,1.13,edge.angle,nosing,stone,.95);
}
// Surveyed exterior doors from the Seoul campus accessibility map. Position is
// the survey point projected on the surveyed wing; the widths come from the photos.
const courtyardDoors={
  "1":{point:[89.76,179.57],division:[.20,.50,.80],steps:0,depth:.25},
  "2":{point:[202.33,182.93],division:[.16,.50,.84],steps:3,depth:.38,brow:.70},
  "3":{point:[212.49,172.60],division:[.14,.50,.86],steps:1,depth:.29,brow:.58},
  "4":{point:[196.57,134.80],division:[.16,.39,.63,.84],steps:3,depth:.22},
  "5":{point:[237.18,183.20],division:[.25,.50,.75],steps:3,depth:.46,rail:true},
  "6":{point:[297.32,144.19],division:[.18,.50,.82],steps:3,depth:.40,brow:.64},
  "7":{point:[273.95,225.09],division:[.17,.39,.62,.84],steps:3,depth:.60},
  "8":{point:[254.37,196.4],division:[.19,.50,.81],steps:0,depth:.35,dark:true}
};
function courtyardDoorBay(P,door){
  if(!door)return null;
  let best=null;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],e=edgeFrame(P,a,b);
    if(e.length<2.2)continue;
    const [distance,point]=segDist(...door.point,a,b);
    if(best&&best.distance<=distance)continue;
    const bays=Math.max(1,Math.round(e.length/BAY));
    const k=Math.min(bays-1,Math.floor(Math.hypot(point[0]-a[0],point[1]-a[1])/e.length*bays));
    const mid=(k+.5)*e.length/bays,grade=gh(...e.point(mid,.75));
    best={...door,i,k,distance,e,mid,base:grade+.065+door.steps*.15};
  }
  return best;
}
function surveyedDoor(A,pa,e,width,height,y0,door,arcade,shade,wall){
  const floor=door.base-y0,head=floor+2.49;
  if(head<=0||floor>=height)return false;
  const setback=arcade?1.65:0,depth=door.depth+setback,dark=door.dark?40:41;
  const {panel,face,blade}=localBay(A,pa,e,y0,width,height,shade);
  const left=.09*width,right=.91*width;
  const lo=Math.max(0,floor),hi=Math.min(height,head);
  panel(0,width,0,lo,-setback,wall);panel(0,width,hi,height,-setback,wall);
  panel(0,left,lo,hi,-setback,wall);panel(right,width,lo,hi,-setback,wall);
  for(const [x,dir] of [[left,1],[right,-1]])
    face([[x,lo,-setback],[x,lo,-depth],[x,hi,-depth],[x,hi,-setback]],[dir,0,0],42,.80);
  if(floor<0)return true;
  // Model the frame, sidelights, top light and two pull handles at the threshold.
  // Splitting the cladding above lets the entrance cross the hillside floor datum.
  panel(left,right,floor,head,-depth,door.dark?41:43,.96,true);
  if(door.brow||door.rail||door.id==="7"){
    for(const x of [left-.085,right+.085])blade(x,.17,floor,head+.20,-setback-.04,-setback+.07,42);
  }
  for(const fraction of [0,...door.division,1])
    blade(left+(right-left)*fraction,.058,floor,head,-depth,-depth+.062,dark);
  for(const [y,thickness] of [[floor,.055],[floor+2.10,.067],[head-.07,.07]])
    panel(left,right,y,y+thickness,-depth+.067,dark);
  const center=(left+right)/2;
  for(const x of [center-.13,center+.13]){
    blade(x,.032,floor+.76,floor+1.17,-depth+.07,-depth+.155,dark);
    panel(x-.031,x+.031,floor+.73,floor+.78,-depth+.16,dark);
  }
  face([[left,head,-depth],[right,head,-depth],[right,head,-setback],[left,head,-setback]],[0,-1,0],42,.79);
  const stone=TRM(TR.PAVG),white=TRM(TR.WHITE),w=right-left,angle=door.e.angle;
  function box(at,offset,y,span,h,d,mat){boxT(A,door.e.point(door.mid+at,offset),y,span,h,d,angle,mat,mat,.97);}
  if(door.brow)box(0,.2-setback,door.base+2.49,w+.29,.34,door.brow+setback,white);
  box(0,(-depth+.66)/2,door.base-.16,w+.20,.16,depth+.66,stone);
  for(let i=0;i<door.steps;i++)box(0,.82+i*.32,door.base-.16*(i+2),w+.22,.165,.33,stone);
  if(door.rail){
    const metal=TRM(TR.METAL);
    for(const d of [.22,1.48])box(-w*.46,d,door.base-.23,.055,1.03,.055,metal);
    box(-w*.46,.85,door.base+.80,.059,.055,1.36,metal);
  }
  const tactileWidth=Math.max(2,Math.round(w*.66/.30));
  for(let i=0;i<tactileWidth;i++){
    const dx=(i-tactileWidth/2)*.30;
    function corner(u,d,fu,fv){
      const pt=door.e.point(door.mid+dx+u,.17+d);
      return [pt[0],door.base+.015,pt[1],0,1,0,...tileUV(TL.ENTRY,fu,fv),.97];
    }
    quad(A,corner(0,0,.758,.025),corner(.295,0,.995,.025),
      corner(.295,.295,.995,.975),corner(0,.295,.758,.975));
  }
  if(!API.surveyDoors)API.surveyDoors={};
  API.surveyDoors[door.id]={position:[...door.e.point(door.mid,0)],normal:e.n,height:door.base};
  return true;
}
function entryEdge(c,e,mid,nb,k,f){
  if(c.ty==="mgmt"&&f>=c.loungeBottom&&f<c.loungeBottom+2&&e.L>8)return "lounge";
  if(c.ty==="dark"&&e.n[0]>.85&&mid[0]>184)
    return k>=Math.ceil(nb*.72)?"stone":f<=0?"covered":"";
  if(c.ty==="lawlib"&&e.n[0]<-.55&&e.n[1]>.50&&e.L>23)
    return f<2?(k<Math.round(nb*.45)?"screen":"portal"):"";
  if(c.ty==="wood"&&e.end&&e.n[0]<-.55&&f<=1)return f===1?"whiteBand":"covered";
  if(c.ty==="tan"&&e.entrance&&f<=1&&k>=1&&k<=2)return "pass";
  return "";
}
// The 2025 access survey locates this doorway between Humanities 1 and 2.
// The two door leaves sit back from the concrete brow; the adjoining stair bay rises above it.
function isPassage250Edge(a,b){
  return segDist(139.35,180.48,a,b)[0]<.55&&Math.hypot(a[0]-b[0],a[1]-b[1])>13;
}
function entrance250(B){
  const A=B.A,P=B.P,idx=P.findIndex((p,i)=>isPassage250Edge(p,P[(i+1)%P.length]));
  if(idx<0)return;
  const a=P[idx],b=P[(idx+1)%P.length],e=edgeFrame(P,a,b),bay=e.length/Math.round(e.length/BAY);
  const start=bay*2,width=e.length-start,door=bay*2,from=(u,d)=>e.point(start+u,d);
  const base=gh(...from(door,1.75))+.53,top=B.parts[0].YT;
  const frame={a,c:b,L:e.length,n:e.n};
  const {panel,face,blade}=localBay(A,from(0,0),frame,base,width,top-base,1);
  const box=(u,d,y,w,h,deep,mat)=>boxT(A,from(u,d),base+y,w,h,deep,e.angle,TRM(mat),TRM(mat),.96);
  const point=(u,d,y,n,uv)=>{const p=from(u,d);return [p[0],y,p[1],...n,...uv,.96];};
  function pane(l,r,bottom,height,d,u0,u1){
    const n=[e.n[0],0,e.n[1]];
    quad(A,point(l,d,base+bottom,n,tileUV(TL.ENTRY,u0,0)),point(r,d,base+bottom,n,tileUV(TL.ENTRY,u1,0)),
      point(r,d,base+height,n,tileUV(TL.ENTRY,u1,1)),point(l,d,base+height,n,tileUV(TL.ENTRY,u0,1)));
  }
  // Dark-green stair glazing in an aluminium frame. Its horizontal rails mark the landings.
  pane(0,bay,-1,top-base,-.13,.51,.74);
  for(const u of [.09,bay-.08])blade(u,.16,-1,top-base,-.18,.045,41);
  for(let y=.22;y<top-base;y+=1.73)panel(.12,bay-.12,y,y+.07,-.07,41,.82);
  const doorLeft=bay+.27,doorRight=width-.22;
  for(const u of [bay+.03,width-.045])blade(u,.17,-1,top-base,-.26,.09,42);
  panel(bay+.085,doorLeft,-1,top-base,-.20,42);
  panel(doorRight,width-.08,-1,top-base,-.20,42);
  panel(doorLeft,doorRight,-1,.03,-.17,42);
  const glass=2.44;
  const fractions=[0,.23,.50,.77,1];
  // The four leaves have two different widths. Keep their university seals
  // square at the same physical height, extending only the glass on either side.
  const crestWidth=(glass-.03)*.15;
  for(let n=1;n<fractions.length;n++){
    const l=doorLeft+(doorRight-doorLeft)*fractions[n-1],r=doorLeft+(doorRight-doorLeft)*fractions[n];
    const start=(l+r-crestWidth)/2,end=start+crestWidth;
    pane(l,start,.03,glass,-.23,.018,.19);
    pane(start,end,.03,glass,-.23,.19,.31);
    pane(end,r,.03,glass,-.23,.31,.482);
  }
  for(const part of [0,.23,.50,.77,1]){
    const x=doorLeft+(doorRight-doorLeft)*part;
    blade(x,.065,0,glass,-.24,-.13,41);
  }
  panel(doorLeft,doorRight,2.11,2.18,-.12,41);
  for(const [x0,x1] of [[doorLeft,doorLeft+(doorRight-doorLeft)*.23],[doorLeft+(doorRight-doorLeft)*.77,doorRight]])
    panel(x0,x1,.85,.9,-.12,41);
  face([[doorLeft,glass,-.24],[doorRight,glass,-.24],[doorRight,glass,.46],[doorLeft,glass,.46]],[0,-1,0],40);
  box((doorLeft+doorRight)/2,.07,glass,doorRight-doorLeft+.16,.58,.80,TR.WHITE);
  // Window strip over the doorway. The school survey shows a smooth white board between floors.
  for(let y=glass+.58;y<top-base;y+=B.c.fh){
    const upper=Math.min(y+B.c.fh,top-base);
    panel(doorLeft,doorRight,y,upper,-.14,43,.82,true);
    for(let u=doorLeft+.46;u<doorRight;u+=1.14)blade(u,.06,y,upper,-.15,-.035,41);
    panel(doorLeft,doorRight,Math.max(y,upper-.52),upper,.025,42);
  }
  const mid=(doorLeft+doorRight)/2,sw=doorRight-doorLeft;
  // The accessibility photograph shows low granite cheeks each side of the three treads.
  for(const side of [-1,1]){
    const u=mid+side*(sw*.5+.12);
    for(let j=0;j<3;j++)box(u,1.64+j*.33,-.58,.22,.66-j*.14,.33,TR.PAVG);
  }
  // Header and presence sensor are attached to the lintel above the automatic leaves.
  box(mid,-.065,2.27,sw-.08,.14,.16,TR.METAL);
  box(mid,.035,2.34,.19,.075,.08,TR.ROOF);
  box(mid,.72,-.15,sw,.18,1.81,TR.PAVG);
  for(let i=0;i<3;i++)box(mid,1.75+i*.32,-.33-i*.16,sw,.18,.34,TR.PAVG);
  const up=[0,1,0],blocks=Math.round(sw*.74/.30);
  for(let j=0;j<blocks;j++){
    const l=mid+(j-blocks/2)*.30;
    quad(A,point(l,1.12,base+.038,up,tileUV(TL.ENTRY,.758,.025)),point(l+.296,1.12,base+.038,up,tileUV(TL.ENTRY,.995,.025)),
      point(l+.296,1.41,base+.038,up,tileUV(TL.ENTRY,.995,.975)),point(l,1.41,base+.038,up,tileUV(TL.ENTRY,.758,.975)));
  }
  const floor=(u,d,fu,fv)=>{const p=from(u,d);return point(u,d,gh(...p)+.065,up,trimUV(TR.PAVG,fu,fv));};
  for(let x=doorLeft-.65;x<doorRight+.45;x+=1.00)for(let d=2.4;d<6.35;d+=1)
    quad(A,floor(x,d,0,0),floor(x+.998,d,1,0),floor(x+.998,d+1,1,1),floor(x,d+1,0,1));
  for(let j=0;j<blocks;j++){
    const l=mid+(j-blocks/2)*.30;
    const dot=(u,d,fu,fv)=>point(u,d,gh(...from(u,d))+.082,up,tileUV(TL.ENTRY,fu,fv));
    quad(A,dot(l,3.18,.758,.025),dot(l+.296,3.18,.995,.025),dot(l+.296,3.47,.995,.975),dot(l,3.47,.758,.975));
  }
  for(const d of [.32,1.10,1.86])box(doorLeft+.13,d,-.05,.045,.95,.045,TR.METAL);
  box(doorLeft+.13,1.09,.85,.065,.065,1.72,TR.METAL);
}
// OSM includes the short neck with Humanities 7. Aerial imagery shows the classroom roof
// ending before it, and the university documents enclosed connections on floors three and four.
function sevenClassrooms(P){
  const anchor=[309.9,152.8],normal=[-.555,.832],dist=p=>(p[0]-anchor[0])*normal[0]+(p[1]-anchor[1])*normal[1]-6.2;
  const result=[];
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],da=dist(a),db=dist(b);
    if(da>=0)result.push(a);
    if((da<0)!==(db<0)){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  return clean(result);
}
// 벽: 변마다 칸(약 3.6m) × 층. 칸 아래는 지면 - 0.6m 까지만
function walls(A,P,o){let n=0;const axis=longest(P);
  const door=courtyardDoorBay(P,courtyardDoors[o.config.id]);if(door)door.id=o.config.id;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);
    if(o.config.ty==="mgmt"&&nn[1]>.92&&L>15)continue;
    const passageDoor=o.config.id==="2"&&isPassage250Edge(a,c);
    const nb=Math.max(1,Math.round(L/BAY));const e={a,c,L,n:nn,i,entrance:i===axis.i,end:Math.abs(((c[0]-a[0])*Math.cos(axis.ry)+(c[1]-a[1])*Math.sin(axis.ry))/L)<.56};
    if(o.config.ty==="ribbon"){
      const facesSteps=n=>n[0]<-.65&&n[1]>.55;
      e.ribbonFront=facesSteps(nn);
      if(e.ribbonFront){
        e.frameStart=!facesSteps(outN(P[(i+P.length-1)%P.length],a,P));
        e.frameEnd=!facesSteps(outN(c,P[(i+2)%P.length],P));
      }
    }
    for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      if(passageDoor&&k>=2)continue;
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
      for(let f=o.f0;f<o.f1;f++){const y0=o.Y0+f*o.fh,y1=y0+o.fh;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=o.tile(e,md,f,k,nb);if(tl<0)continue;
        const shade=(0.86+0.14*Math.abs(nn[0]))*(f<=0?0.92:1);
        const cfg=o.config,w=L/nb,feature=entryEdge(cfg,e,md,nb,k,f),court=courtFocus[cfg.id];
        const facingCourt=court&&!e.end&&e.L>18&&nn[0]*(court[0]-md[0])+nn[1]*(court[1]-md[1])>1;
        const arcade=f===0&&facingCourt&&["1","2","3","5","6"].includes(cfg.id);
        if(door&&i===door.i&&k===door.k&&surveyedDoor(A,pa,e,w,o.fh,y0,door,arcade,shade,cfg.ty==="hum"?TL.BROWN:42)){n++;continue;}
        if(feature==="stone"||feature==="whiteBand"){
          const {panel}=localBay(A,pa,e,y0,w,o.fh,shade);
          panel(0,w,0,o.fh,0,42);
          for(const level of [.32,.66,.99])panel(0,w,level*o.fh,level*o.fh+.018,.011,41,.69);
        }else if(feature||arcade){
          const setback=feature==="pass"?6.2:feature==="portal"?3.1:feature==="screen"?1.35:feature==="lounge"?2.75:feature==="covered"?2.65:1.65;
          const room=[pa[0]-nn[0]*setback,pa[1]-nn[1]*setback];
          const {face,blade,panel}=localBay(A,pa,e,y0,w,o.fh,shade);
          if(feature==="pass"){
            // The deep two-storey entrance has a shaded back wall, not a glazed upper floor.
            const {panel:back}=localBay(A,room,e,y0,w,o.fh,shade);
            back(0,w,0,o.fh,0,40,.64);
            if(f===0){back(.15*w,.85*w,0,.75*o.fh,.02,42,.78,true);back(.49*w,.51*w,0,.76*o.fh,.04,40);}
          }else if(feature==="screen"&&f===0){
            panel(0,w,0,o.fh,0,42);
            for(const y of [.33,.66,.99])panel(0,w,y*o.fh,y*o.fh+.02,.015,41,.74);
          }else fenestration(A,room,e,w,o.fh,y0,cfg,TL.GLASS,f,k,nb,shade*.83);
          if((feature==="lounge"?f===cfg.loungeBottom+1:(feature!=="pass"&&feature!=="portal")||f===1))face([[0,o.fh,0],[w,o.fh,0],[w,o.fh,-setback],[0,o.fh,-setback]],[0,-1,0],42,.84);
          if(feature==="screen"&&f===1){
            for(let i=0;i<6;i++)blade((i+.5)*w/6,.11,0,o.fh,-.38,.16,41);
          }
          if((feature==="portal"&&k===nb-1)||(feature==="covered"&&k%3===0)||(feature==="lounge"&&k%2===0)||arcade&&k%2===0)
            blade(.17,.34,0,o.fh,-.40,.10,42);
          if(feature==="lounge"&&f===cfg.loungeBottom+1){
            const {panel:back}=localBay(A,room,e,y0,w,o.fh,shade);
            back(0,w,0,.58,.035,40,.81);
          }
          if(feature==="portal"&&f===1)panel(0,w,o.fh-.45,o.fh,0,42);
          for(const [x,dir,idx] of [[0,1,k-1],[w,-1,k+1]]){
            const same=arcade?idx>=0&&idx<nb:idx>=0&&idx<nb&&entryEdge(cfg,e,md,nb,idx,f)===feature;
            if(!same)face([[x,0,0],[x,0,-setback],[x,o.fh,-setback],[x,o.fh,0]],[dir,0,0],feature==="pass"?TL.CLAY:42,.72);
          }
        }else fenestration(A,pa,e,w,o.fh,y0,cfg,tl,f,k,nb,shade);
        n++;}}}
  return n;}
// 띠(처마, 층 슬래브): 바깥으로 d, y0~y1. par>0 이면 안쪽 파라펫 면과 윗면까지
function ring(A,P,d,y0,y1,r,par){const Q=offsetPoly(P,d),I=par?offsetPoly(P,-0.3):null;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);const L=Math.hypot(qc[0]-qa[0],qc[1]-qa[1]);
    const TV=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(r,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,TV(qa,y0,no[0],0,no[1],0,0,0.92),TV(qc,y0,no[0],0,no[1],1,0,0.92),TV(qc,y1,no[0],0,no[1],1,1,0.95),TV(qa,y1,no[0],0,no[1],0,1,0.95));
    quad(A,TV(a,y0,0,-1,0,0,0,0.5),TV(qa,y0,0,-1,0,0,1,0.5),TV(qc,y0,0,-1,0,1,1,0.5),TV(c,y0,0,-1,0,1,0,0.5));
    if(par){const ia=I[i],ic=I[j];quad(A,TV(qa,y1,0,1,0,0,0,1),TV(qc,y1,0,1,0,1,0,1),TV(ic,y1,0,1,0,1,1,1),TV(ia,y1,0,1,0,0,1,1));
      quad(A,TV(ia,par,-no[0],0,-no[1],0,0,0.75),TV(ic,par,-no[0],0,-no[1],1,0,0.75),TV(ic,y1,-no[0],0,-no[1],1,1,0.8),TV(ia,y1,-no[0],0,-no[1],0,1,0.8));}
    else quad(A,TV(a,y1,0,1,0,0,0,1),TV(c,y1,0,1,0,1,0,1),TV(qc,y1,0,1,0,1,1,1),TV(qa,y1,0,1,0,0,1,1));}}
function roof(A,P,y,r,k){let ix;try{ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);}catch(e){return;}
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%6)+6)%6/6,((v[1]%6)+6)%6/6);return [v[0],y,v[1],0,1,0,t[0],t[1],k||0.92];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
// 다각형 안의 한 점(무게중심이 밖이면 가장 큰 삼각형 중심)
function inner(P){let cx=0,cz=0;for(const q of P){cx+=q[0];cz+=q[1];}cx/=P.length;cz/=P.length;if(pip(cx,cz,P)&&polyDist(cx,cz,P)>4)return [cx,cz];
  let best=null,bd=-1;try{for(const [i,j,l] of T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[])){const x=(P[i][0]+P[j][0]+P[l][0])/3,z=(P[i][1]+P[j][1]+P[l][1])/3;const d=polyDist(x,z,P);if(d>bd){bd=d;best=[x,z];}}}catch(e){}
  return best||[cx,cz];}
function longest(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={a,c,L,i,ry:Math.atan2(c[1]-a[1],c[0]-a[0])};}return best;}

/* 외벽 종류 → 칸 고르기 */
function tileFn(ty,cfg,P,nf){const L0=longest(P);
  return (e,md,f,k,nb)=>{const fl=hash(f+7,k,e.i)<0.5?32:0;
    switch(ty){
      case "hum":return (f===0&&cfg.g&&e.L>12&&k%4!==3)?TL.HUMG:TL.HUM|fl;
      case "mosaic":return f<=0?TL.GLASS:TL.MOS|fl;
      case "tan":{
        const blindEnd=(k===0||k===nb-1)&&e.L>16;
        return blindEnd||f<0||((f+k+e.i)%6===0)?TL.TAN|64:TL.TAN|fl;
      }
      case "wood":return (f<=0||f===nf-1)?TL.GLASS:TL.WOOD;
      case "punch":return f<=0&&e.L>20&&k>=nb/2-1&&k<=nb/2?TL.GLASS:TL.PUNCH;
      case "ribbon":return f<=0?TL.GLASS:TL.RIB;
      case "sk":return md[0]<95?(f<=0?TL.GLASS:TL.PANEL|fl):TL.RED;// 서쪽 신관 회색 패널, 동쪽 구관 벽돌(나무위키: 구관 = 붉은 벽돌, 동측)
      case "dark":return TL.DARK;
      case "hall":return TL.STONE;
      case "mgmt":return f<=0?TL.GLASS:TL.PANEL|fl;
      case "beige":return e.L<16?TL.GREEN:(f<=0&&k%3===1?TL.GLASS:TL.BEIGE);
      case "grayfin":return f===nf-1?TL.GLASS:(f<=0?TL.GLASS:TL.FIN);
      case "redframe":{
        // The two glazed bays sit towards the SE end of the longer courtyard wing.
        const spine=Math.floor(nb*.58),front=e.i===L0.i;
        if(f< -1)return -1;
        if(front&&f<=0&&k>=spine-1&&k<=spine+1)return -1;
        if(front&&k>=spine&&k<=spine+1)return TL.GREEN;
        return f>=nf-2?TL.FIN:TL.RED;
      }
      case "lawlib":return f<=0?TL.GLASS:TL.GREEN;
      case "media":return md[0]>52?(f<=0&&k%3===1?TL.GLASS:TL.METAL):(f<=0?TL.GLASS:TL.GREEN);
      case "stripe":return f<=0&&k%3===1?TL.GLASS:TL.STRIPE|fl;
      case "orange":return e.L<14?TL.STRIPE:(f<=0?TL.GLASS:TL.ORANGE|fl);
      case "jaha":return f<=0?TL.DARK:TL.JAHA;
      case "stone":{
        const middle=Math.abs(k-(nb-1)/2);
        const upperDoor=e.n[0]<.02&&e.n[1]<-.52&&e.L>16&&f===2&&middle<1.12;
        const forecourt=e.n[0]>.88&&md[1]>-40.3&&md[1]<-21.1;
        return (f>=0&&e.i===L0.i&&middle<1.6)||forecourt&&f>=0||upperDoor?TL.GLASS:TL.STONE;
      }}
    return TL.PUNCH;};}

// The plaza in front of Law 15 stands on a separate three-storey building.
// Campus map 15-1 and the 2024 front elevation show two pairs of round columns.
function woocheonCourt(A,main){
  const a=[-7.92,-53.81],c=[29.08,-14.21],len=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const tx=(c[0]-a[0])/len,tz=(c[1]-a[1])/len,normal=[-tz,tx],angle=Math.atan2(tz,tx);
  const at=(u,d)=>[a[0]+tx*u+normal[0]*d,a[1]+tz*u+normal[1]*d];
  const left=20.5,right=40.5,base=gh(...at((left+right)/2,.7))+.35,height=11.6,head=7.80;
  const {panel,face}=localBay(A,a,{a,c,L:len,n:normal},base,len,height,1);
  const stone=42,metal=40,pale=TRM(TR.WHITE);
  const slab=(u,d,y,w,h,deep,mat,k=1)=>boxT(A,at(u,d),base+y,w,h,deep,angle,mat,mat,k);
  const stonework=(u0,u1,v0,v1,d=0)=>{
    panel(u0,u1,v0,v1,d,stone,1.05);
    const courses=Math.ceil((v1-v0)/.75);
    for(let row=0;row<courses;row++){
      const y=v0+row*.75,h=Math.min(v1,y+.75);
      if(row)panel(u0,u1,y,y+.017,d+.003,metal,.72);
      for(let x=u0+1.15*(row%2+1);x<u1;x+=2.30)panel(x,x+.016,y,h,d+.004,metal,.80);
    }
  };
  const glazing=(u0,u1,v0,v1,depth,bays)=>{
    panel(u0,u1,v0,v1,depth,42,.82,true);
    for(let j=0;j<=bays;j++){
      const x=u0+(u1-u0)*j/bays;slab(x,depth+.025,v0,.068,v1-v0,.085,TRM(TR.METAL));
    }
    slab((u0+u1)/2,depth+.025,v0+(v1-v0)*.32,u1-u0,.07,.085,TRM(TR.METAL));
  };
  // Lower wings are open and set behind the continuous stone lintel.
  for(const [l,r] of [[right,len]]){
    stonework(l,r,4.08,head);stonework(l,l+.40,-1.5,4.08);
    glazing(l+.40,r,-.75,3.90,-2.36,Math.max(3,Math.round((r-l)/2.7)));
    slab((l+r)/2,-1.25,3.89,r-l,.22,2.60,pale,.85);
    slab((l+r)/2,-.21,.28,r-l,.10,.10,TRM(TR.METAL));
  }
  // The northwest opening beside the paired columns belongs to Woocheon
  // Hall (15-1). Cars pass underneath a glazed bridge behind the stone fascia.
  const laneLeft=1.3,laneRight=left-.86,median=(laneLeft+laneRight)*.5,rear=-9.6,apron=.88+11*.68;
  stonework(laneLeft,laneRight,6.86,head);
  // The piers run up to the fascia. Stopping them at the lintel left a dark notch at both corners.
  stonework(.05,laneLeft,-1.8,head);stonework(laneRight,left,-1.8,head);
  glazing(laneLeft,laneRight,3.25,6.64,-3.10,8);
  slab(median,-4.0,2.98,laneRight-laneLeft,.28,2.48,pale,.86);
  for(const u of [laneLeft,laneRight]){
    slab(u,-4.85,-2.5,.38,9.45,9.7,pale,.76);
    for(const y of [1.5,3.0,4.5])slab(u,-3.56,y,.42,.03,6.9,TRM(TR.METAL),.75);
  }
  slab(median,rear,-2.3,laneRight-laneLeft,5.35,.28,TRM(TR.METAL),.38);
  const pavement=(u,d)=>{const p=at(u,d);return gh(...p)+.085;};
  const vertex=(u,d,h,t)=>{
    const p=at(u,d);return [p[0],pavement(u,d)+h,p[1],0,1,0,...trimUV(t,.45,.52),.90];
  };
  for(let d=rear;d<apron;d+=1){
    const d1=Math.min(apron,d+1);
    for(let u=laneLeft;u<laneRight;u+=1){
      const u1=Math.min(laneRight,u+1);quad(A,vertex(u,d,0,TR.ROOF),vertex(u1,d,0,TR.ROOF),
        vertex(u1,d1,0,TR.ROOF),vertex(u,d1,0,TR.ROOF));
    }
  }
  for(let i=0;i<15;i++){
    const d=-7.7+i*.54,foot=pavement(median,d)-base;
    slab(median,d,foot,.55,.18,.55,i%2?TRM(TR.WHITE):TRM(TR.BOARD),i%2?.86:.56);
  }
  const arrow=laneRight-3;
  for(const [l,r,from,to] of [[-.105,.105,-1.1,.61],[-.32,.32,.45,.62]]){
    quad(A,vertex(arrow+l,from,.02,TR.WHITE),vertex(arrow+r,from,.02,TR.WHITE),
      vertex(arrow+r,to,.02,TR.WHITE),vertex(arrow+l,to,.02,TR.WHITE));
  }
  tri(A,vertex(arrow-.42,.57,.02,TR.WHITE),vertex(arrow+.42,.57,.02,TR.WHITE),vertex(arrow,1.38,.02,TR.WHITE));
  stonework(0,len,head,height);
  for(const start of [left+.75,right-4.90]){
    for(let j=0;j<4;j++){
      const x=start+j*1.05;
      panel(x,x+.39,head+1.1,height-.68,.012,43,.63,true);
      slab(x+.19,.105,head+1.06,.48,.10,.22,pale);
    }
  }
  slab((left+right)/2,.10,head-.10,right-left+.9,.25,.39,pale);
  slab((left+right)/2,-2.20,head-.26,right-left,.24,4.55,pale,.79);
  slab((left+right)/2,-3.0,3.80,right-left,.45,5.55,pale,.87);
  glazing(left+.35,right-.36,4.25,head-.25,-3.30,10);
  const center=(left+right)/2,clear=3.05;
  glazing(left+.68,center-clear,.30,3.80,-5.65,3);
  glazing(center+clear,right-.68,.30,3.80,-5.65,3);
  // The centre is a passage: the brick research building can be seen through it.
  // Its lintel and corridor flank the view to the rear court.
  slab(center,-9.10,3.60,clear*2+.62,.30,12.0,pale,.81);
  for(const u of [center-clear,center+clear])slab(u,-10.32,.02,.27,3.6,9.40,pale,.85);
  slab(center,-10.15,.04,clear*2+.17,.20,9.2,TRM(TR.PAVG));
  for(const u of [left+.48,left+2.35,right-2.35,right-.48]){
    const p=at(u,-.34),radius=.54;
    for(let seg=0;seg<28;seg++){
      const t=seg*Math.PI/14,q=(seg+1)*Math.PI/14,m=(t+q)/2,cs=Math.cos(m),sn=Math.sin(m);
      const vert=(r,theta,y,f)=>{const uv=trimUV(TR.WHITE,f,(y+.42)/(head+.42));
        return [p[0]+r*Math.cos(theta),base+y,p[1]+r*Math.sin(theta),cs,0,sn,...uv,seg%2?.87:.97];};
      for(let h=1;h<head-.45;h+=.95){
        const pt=(theta,y,f)=>{const z=vert(radius+.006,theta,y,f);z[z.length-1]=.64;return z;};
        quad(A,pt(t,h,0),pt(q,h,1),pt(q,h+.019,1),pt(t,h+.019,0));
      }
      for(const [lo,hi,rad] of [[-.42,.53,.65],[.53,head-.32,radius],[head-.32,head,.66]])
        quad(A,vert(rad,t,lo,0),vert(rad,q,lo,1),vert(rad,q,hi,1),vert(rad,t,hi,0));
    }
  }
  for(const u of [left,right])slab(u,-2.78,-.28,.35,head,5.55,pale,.81);
  slab((left+right)/2,-2.75,.03,right-left,.23,5.7,TRM(TR.PAVG));
  for(let j=0;j<3;j++)slab((left+right)/2,.21+.35*j,-.17*(j+1),right-left+.38,.26,.36,TRM(TR.PAVG));
  const terraceDepth=17.8;
  slab(len/2,-terraceDepth/2,height-.18,len,.21,terraceDepth,TRM(TR.PAVG));
  slab(len,-terraceDepth/2,-1.2,.38,height+1.2,terraceDepth,pale);
  // 16-1동을 마주 보는 끝벽: 앞쪽 9m 아래가 열린 필로티이고 위는 줄눈 있는 흰 석재에 세로 창 다섯 개씩 두 줄(카카오 로드뷰 2026-08).
  const porch=9,porchTop=3.9;
  slab(0,-(porch+terraceDepth)/2,-1.2,.38,height+1.2,terraceDepth-porch,pale);
  slab(0,-porch/2,porchTop,.38,height-porchTop,porch,pale);
  slab(0,-.34,-1.2,.44,porchTop+1.2,.68,pale);
  {
    const p0=at(-.195,-terraceDepth),p1=at(-.195,0),end=localBay(A,p0,{a:p0,c:p1,L:terraceDepth,n:[-tx,-tz]},base,terraceDepth,height,1);
    const cover=(l,r,lo,hi)=>{
      end.panel(l,r,lo,hi,.004,stone,1.06);
      for(let row=Math.ceil((lo+.01)/.75);row*.75<hi;row++)end.panel(l,r,row*.75,row*.75+.017,.008,metal,.72);
      for(let row=Math.floor(lo/.75);row*.75<hi;row++)for(let x=1.15*(((row%2)+2)%2+1);x<r;x+=2.3)
        if(x>l)end.panel(x,x+.016,Math.max(lo,row*.75),Math.min(hi,row*.75+.75),.009,metal,.80);
    };
    cover(0,terraceDepth-porch,-1.2,porchTop);cover(0,terraceDepth,porchTop,height);
    for(const y of [4.95,8.15])for(let j=0;j<5;j++){
      const x=terraceDepth-2.6-j*2.25;
      end.panel(x-.33,x+.33,y,y+2.05,.014,43,.60,true);end.panel(x-.33,x+.33,y+1.45,y+1.50,.02,metal);
      slab(-.24,x-terraceDepth,y-.10,.16,.10,.80,pale);
    }
  }
  for(let j=0;j<Math.ceil(len/2.0);j++){
    const w=Math.min(2,len-j*2),u=j*2+w/2;
    panel(u-w/2,u+w/2,height+.02,height+.68,-.4,43,1.30,true);
    slab(u-w/2,-.4,height,.044,.72,.055,TRM(TR.METAL));
  }
  slab(len/2,-.4,height+.68,len,.055,.075,TRM(TR.METAL));
  main.wings=[{dong:"15-1",name:"우천법학관",top:base+height,at:at((left+right)/2,2),
    p:[at(0,0),at(len,0),at(len,-terraceDepth),at(0,-terraceDepth)]}];
  const field=(x,z)=>[(x-a[0])*tx+(z-a[1])*tz,(x-a[0])*normal[0]+(z-a[1])*normal[1]];
  API.lawGarageFloor=(x,z)=>{
    if(main.collapsed||!main.mesh.visible)return;
    const [u,d]=field(x,z);
    if(u>=laneLeft&&u<=laneRight&&d>=rear&&d<=apron)return pavement(u,d);
  };
  API.lawCourtAt=(x,z)=>{
    if(main.collapsed||!main.mesh.visible||x< -11||x>49||z< -71||z> -12)return null;
    const [u,d]=field(x,z);
    if(u<0||u>len||d>0||d< -terraceDepth)return null;
    if(u>laneLeft+.22&&u<laneRight-.22&&d>rear+.20)return Math.abs(u-median)<.34&&d<.22?main:null;
    if(u>left+.56&&u<right-.56&&(d> -5.54||Math.abs(u-center)<clear-.16)){
      for(const column of [left+.48,left+2.35,right-2.35,right-.48]){
        if(Math.hypot(u-column,d+.34)<.56)return main;
      }
      return null;
    }
    return d< -2.22||u<.43||u>len-.43||Math.abs(u-left)<.31||Math.abs(u-right)<.31?main:null;
  };
  if(window.Roads?.lift){
    const prior=Roads.lift;
    Roads.lift=(x,z)=>{
      if(!main.collapsed&&main.mesh.visible&&x> -10&&x<47&&z> -69&&z< -12){
        const [u,d]=field(x,z);
        if(u>left+.24&&u<right-.24&&(d> -5.59||Math.abs(u-center)<clear-.16&&d> -14.7)&&d<1.08){
          const y=base+(d<0?.26:.09-.17*Math.floor(d/.35));
          return Math.max(gh(x,z),y)-G.hAt(x,z);
        }
      }
      return prior(x,z);
    };
  }
  // The red pedestrian approach and its grey stone bollards follow the street grade.
  for(let j=0;j<Math.ceil(len/1.12);j++){
    const u0=j*1.12,u1=Math.min(len,u0+1.12);
    for(let k=0;k<11;k++){
      const d0=.88+k*.68,d1=d0+.68,red=d0<4.7,mat=red?TR.PAVR:TR.PAVG;
      const point=(u,d,fu,fv)=>{const q=at(u,d),y=Math.max(gh(...q),window.Roads?.surfaceH?.(...q)||0);
        return [q[0],y+.108,q[1],0,1,0,...trimUV(mat,fu,fv),red?.83:.91];};
      for(const [lo,hi] of [[u0,Math.min(u1,laneLeft)],[Math.max(u0,laneRight),u1]]){
        if(hi>lo)quad(A,point(lo,d0,0,0),point(hi,d0,1,0),point(hi,d1,1,1),point(lo,d1,0,1));
      }
    }
    if(j>7&&j%4===0&&(u0<laneLeft||u0>laneRight)){const q=at(u0,4.8);boxT(A,q,gh(...q)+.10,.48,.54,.48,angle,TRM(TR.METAL),pale,.79);}
  }
}
function gRange(P){let mx=-1e9,mn=1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const n=outN(a,c,P);
    for(const t of [0,0.5]){const x=a[0]+(c[0]-a[0])*t+n[0]*1,z=a[1]+(c[1]-a[1])*t+n[1]*1;const h=gh(x,z);mx=Math.max(mx,h);mn=Math.min(mn,h);}}return [mn,mx];}

// 한 덩어리(다각형 P, 설정 c) 짓기 → 꼭대기 높이
// 59-1 looking north from the parking lane, Naver September 2025:
// one dark podium under the silvery window slots and two inset balcony bays.
// Across the service lane the new stone research wing ends at x~147.
// The faculty building keeps its rounded northern lecture hall. The steps
// visible between the two published facades open up to the sky.
function businessWings(raw){
  const atStreet=x=>[x,raw[1][1]+(x-raw[1][0])*(raw[2][1]-raw[1][1])/(raw[2][0]-raw[1][0])];
  const west=[raw[0],raw[1],atStreet(146.7),[148.4,-340.8],raw[15],...raw.slice(16)];
  const east=[atStreet(158.15),...raw.slice(2,5),[148.4,-340.8],[147.9,-334.7],[159.55,-333.6]];
  // 북쪽 둥근 강의실은 본관과 따로 낮고 밝은 돌이다(거리뷰 2025-09-09 관찰). 항공사진에서 본관 그림자 안에
  // 둥근 지붕이 통째로 들어간다. 두 층 높이는 추정.
  const hall=[...raw.slice(4,16),[148.4,-340.8]];
  return {west,east,hall};
}
function businessCourt(A,b){
  const a=[146.7,-313.2],v=[.9963,.0863],inner=[.0863,-.9963];
  const pt=(u,d)=>[a[0]+v[0]*u+inner[0]*d,a[1]+v[1]*u+inner[1]*d];
  const base=gh(...pt(5.42,-2.14)),landing=base+.76;
  const vertex=(u,d,h)=>{const q=pt(u,d);return [q[0],h,q[1],0,1,0,...trimUV(TR.PAVG,(u%2+2)%2/2,(d%2+2)%2/2),.87];};
  const rise=d=>d<0?base+.19*(4-Math.min(3,Math.floor(-d/.51))):Math.max(landing,gh(...pt(5.42,d))+.07);
  for(let i=0;i<4;i++){const d=-1.785+i*.51;
    boxT(A,pt(5.52,d),base-.10,10.98,rise(d)-base+.10,.52,Math.atan2(v[1],v[0]),TRM(TR.PAVG),TRM(TR.WHITE),.83);}
  for(let d=0;d<18;d+=1)quad(A,vertex(.13,d,rise(d)),vertex(11.0,d,rise(d)),vertex(11,d+1,rise(d+1)),vertex(.13,d+1,rise(d+1)));
  const field=(x,z)=>[(x-a[0])*v[0]+(z-a[1])*v[1],(x-a[0])*inner[0]+(z-a[1])*inner[1]];
  API.businessCourtFloor=(x,z)=>{
    if(b.collapsed||!b.mesh.visible)return;
    const [u,d]=field(x,z);if(u>=.13&&u<=11&&d>=-2.04&&d<=18)return rise(d);
  };
}
function managementArrival(A,P,roofY){
  const i=P.findIndex((a,i)=>{
    const b=P[(i+1)%P.length],n=outN(a,b,P);return n[1]>.92&&Math.hypot(b[0]-a[0],b[1]-a[1])>15;
  });
  if(i<0)return;
  let start=P[i],end=P[(i+1)%P.length];if(start[0]>end[0])[start,end]=[end,start];
  const edge=edgeFrame(P,start,end),w=edge.length,base=gh(...edge.point(w*.70,2.4))+.03;
  const frame={a:start,c:end,L:w,n:edge.n},H=roofY-base;
  const {face,panel,blade}=localBay(A,start,frame,base,w,H,1);
  const podium=3.92,stone=42,metal=40,depth=1.65;
  const point=(u,v,z)=>[u,v,z];
  const soffit=(l,r,y,inset,k)=>face([point(l,y,.12),point(r,y,.12),point(r,y,-inset),point(l,y,-inset)],[0,-1,0],metal,k);
  // The back wall is a dark shopfront. Low take-off follows the local grade.
  panel(0,w,-2.1,podium,-depth,41,.75,true);
  const backLights=Math.ceil(w/1.36);
  for(let j=0;j<=backLights;j++)blade(w*j/backLights,.066,-1.6,podium,-depth,-depth+.08,metal);
  for(const y of [2.61,3.24])panel(0,w,y,y+.068,-depth+.092,metal);
  for(const frac of [.20,.33,.46,.59,.72]){
    const p=edge.point(w*frac,-.4),foot=gh(...p)-.16;
    boxT(A,p,foot,.57,base+podium-foot,.73,edge.angle,TRM(TR.WHITE),TRM(TR.WHITE),.95);
    for(const y of [1.08,2.62])panel(w*frac-.285,w*frac+.285,y,y+.014,-.009,metal,.65);
  }
  // The east service street turns here from open columns into solid stone.
  for(const [lo,hi] of [[0,.16],[.75,1]]){
    panel(w*lo,w*hi,-1.6,podium,.065,stone,.92);
    for(let x=w*lo+.84;x<w*hi;x+=1.15)panel(x,x+.020,-1.6,podium,.078,metal,.73);
    for(let y=-.8;y<podium;y+=.91)panel(w*lo,w*hi,y,y+.018,.077,metal,.77);
    for(let j=0;j<(lo===0?1:2);j++){
      const x=w*lo+2.05+j*4.78;
      panel(x,x+.64,-.02,podium-.17,.078,43,.82,true);
      for(const y of [.42,2.78])panel(x,x+.64,y,y+.045,.089,metal);
    }
  }
  soffit(0,w,podium,depth,.69);
  // The southern undercroft has a dark projecting folded-metal fascia and reveals above each pier.
  const l=w*.158,r=w*.754,lip=.49;
  panel(l,r,podium-.12,podium+.57,lip,40,.76);
  face([[l,podium-.12,lip],[r,podium-.12,lip],[r,podium-.12,-.09],[l,podium-.12,-.09]],[0,-1,0],40,.64);
  for(let u=l;u<r;u+=1.10)panel(u,u+.021,podium-.12,podium+.57,lip+.008,41,.83);
  for(const [u,n] of [[l,-1],[r,1]])
    face([[u,podium-.12,.09],[u,podium-.12,lip],[u,podium+.57,lip],[u,podium+.57,.09]],[n,0,0],40,.79);
  panel(0,w,podium,podium+.58,.10,metal,.79);
  const seam=(x,b,t,z)=>panel(x-.009,x+.009,b,t,z,41,.77);
  for(let j=1;j<w/1.1;j++)seam(j*1.1,podium,podium+.58,.108);
  const sill=podium+.59,levels=Math.max(3,Math.round((H-sill)/4.25)),storey=(H-sill)/levels;
  const nBays=Math.round(w/2.6),bays=Array.from({length:nBays+1},(_,j)=>j/nBays);
  for(let j=1;j<bays.length;j++){
    const l=w*bays[j-1],r=w*bays[j],span=r-l;
    for(let f=0;f<levels;f++){
      const lo=sill+f*storey,hi=lo+storey,balcony=j===bays.length-5&&(f===0||f===1);
      const left=l+span*(j%2?.22:.34),right=r-span*(j%2?.21:.25);
      const bottom=lo+.115,top=hi-.17;
      if(balcony){
        const inset=1.20;
        panel(l,r,lo,hi,-inset,metal,.57);soffit(l,r,hi,inset,.65);
        for(const [x,dir] of [[l,1],[r,-1]])
          face([[x,lo,.03],[x,lo,-inset],[x,hi,-inset],[x,hi,.03]],[dir,0,0],stone,.80);
        for(const y of [.32,.58,.91])panel(l,r,lo+y,lo+y+.033,.035,metal);
        for(const x of [l+.06,r-.06])blade(x,.045,lo,lo+.97,-.04,.07,metal);
        continue;
      }
      panel(l,r,lo,bottom,.02,stone,.98);panel(l,r,top,hi,.02,stone,.98);
      panel(l,left,bottom,top,.02,stone,.98);panel(right,r,bottom,top,.02,stone,.98);
      for(const x of [l,right+.41*(r-right)])seam(x,lo,hi,.028);
      const split=lo+storey*(j%2?.36:.58);
      panel(right,r,split,split+.014,.028,41,.74);
      const leftJoint=lo+storey*(j%2?.58:.37);
      panel(l,left,leftJoint,leftJoint+.014,.028,41,.72);
      const settings={left,right,bottom,top,depth:.225,frame:.05,frameDepth:.07,
        verticals:[],horizontals:j%2?[.19,.70]:[.30],sillProjection:.035};
      FacadeOpening.write((part,vs,n)=>face(vs,n,part==="glass"?43:part==="reveal"?41:metal,
        part==="glass"?1.18:part==="reveal"?.74:.97,part==="glass"),settings);
      if(f===0||f===levels-1){
        // Bright metal jambs project just beyond the grey stone and continue through the lintel joint.
        for(const x of [left,right])blade(x,.079,lo+.04,hi-.05,.022,.107,41);
      }
      if(j%2&&span>2.4)blade(left+(right-left)*.5,.046,bottom,bottom+(top-bottom)*.70,-.19,-.115,metal);
    }
  }
  // Asphalt comes to the bases of the columns; preserve the crossfall along the lane.
  const floor=(u,z,fu,fv)=>{const p=edge.point(u,z),uv=trimUV(TR.ROOF,fu,fv);
    return [p[0],gh(...p)+.071,p[1],0,1,0,...uv,.67];};
  for(let j=0;j<backLights;j++){
    const a=w*j/backLights,b=w*(j+1)/backLights;
    quad(A,floor(a,-depth,0,0),floor(b,-depth,1,0),floor(b,1.19,1,1),floor(a,1.19,0,1));
  }
  API.managementArrival={position:edge.point(w*.65,0),normal:edge.n,base};
}
function jahayeonFront(A,P,c,Y0,fh){
  // The lower plaza meets the bank at the NW corner. The long pond-side walk
  // rises to the first-floor-above-ground dining entrance at its other end.
  const long=longest(P),edge=edgeFrame(P,long.a,long.c);
  const bays=Math.round(long.L/BAY),cafeU=(bays-1.5)*edge.length/bays;
  const wall=(u,d)=>edge.point(u,d),ground=(u,d)=>gh(...wall(u,d));
  const toe=3.63,landing=1.19,count=6,run=(toe-landing)/count;
  const half=2.24,origin=wall(cafeU,0),apron=5.75;
  const lower=Math.max(...[-half,0,half].map(offset=>ground(cafeU+offset,toe)))+.065;
  const floor=lower+count*.161,plantings=[];
  const surface=d=>d<landing?floor:Math.max(lower,floor-(Math.floor((d-landing)/run)+1)*.161);
  const box=(u,d,y,w,h,depth,t,k=1)=>boxT(A,wall(u,d),y,w,h,depth,edge.angle,t,t,k);
  const white=TRM(TR.WHITE),stone=TRM(TR.PAVG),metal=TRM(TR.METAL);
  const fromGround=(u,d,w,depth,top,t)=>{const base=Math.min(ground(u,d)-.38,top-.10);box(u,d,base,w,top-base,depth,t);};
  fromGround(cafeU,landing/2,half*2,landing+.018,floor,stone);
  for(let j=0;j<count;j++){
    const d=landing+(j+.5)*run,y=surface(d);
    fromGround(cafeU,d,half*2,run+.012,y,stone);
    box(cafeU,d+run/2-.012,y-.045,half*2,.046,.034,white);
  }
  // A graded apron meets the cross-sloping pond walk at either end of its outer edge.
  const apronEnd=u=>ground(cafeU+u,apron)+.055;
  const apronY=(u,d)=>{
    const l=u<0?-half:0,r=l+half,side=(u-l)/half;
    const t=(d-toe)/(apron-toe),left=apronEnd(l),right=apronEnd(r);
    return side>=t?lower+(right-lower)*t:lower+(left-lower)*t+(right-left)*side;
  };
  for(const l of [-half,0]){
    const r=l+half,vertex=(u,d,tu,tv)=>{const q=wall(cafeU+u,d);return [q[0],apronY(u,d),q[1],0,1,0,...trimUV(TR.PAVG,tu,tv),.87];};
    quad(A,vertex(l,toe,0,0),vertex(r,toe,1,0),vertex(r,apron,1,1),vertex(l,apron,0,1));
  }
  for(const side of [-1,1]){
    const u=side*half,l=wall(cafeU+u,toe),r=wall(cafeU+u,apron),nx=side*Math.cos(edge.angle),nz=side*Math.sin(edge.angle);
    const v=(q,y,tu,tv)=>[q[0],y,q[1],nx,0,nz,...trimUV(TR.PAVG,tu,tv),.78];
    quad(A,v(l,gh(...l)-.20,0,0),v(r,gh(...r)-.20,1,0),v(r,apronY(u,apron),1,1),v(l,lower,0,1));
  }
  // Sloping stone cheeks alongside the terrace and brick planting beds at its foot.
  const tilt=(start,x,z,fall)=>{
    for(let i=start;i<A.p.length;i+=3)A.p[i+1]-=fall*((A.p[i]-x)*edge.n[0]+(A.p[i+2]-z)*edge.n[1]);
  };
  for(const side of [-1,1]){
    const u=cafeU+side*(half+.18),start=A.p.length,at=wall(u,landing);
    fromGround(u,(toe+landing)/2,.36,toe-landing,floor+.44,white);
    tilt(start,...at,.31);
    fromGround(u,.60,.36,1.20,floor+.45,white);
    const planter=u+side*1.05,base=ground(planter,2.50);
    box(planter,2.50,base-.24,1.78,.90,2.30,TRM(TR.BRICK));
    box(planter,2.50,base+.66,1.56,.044,2.08,TRM(TR.WOOD),.56);
    for(const d of [1.75,2.27,2.83,3.18]){
      const [x,z]=wall(planter+side*.12*Math.cos(d*5),d);
      plantings.push({x,z,y:base+.66,height:.60+.11*Math.sin(d*3),width:.72,color:0x809952});
    }
  }
  for(const [offset,d,height] of [[-4.4,2.8,5.05],[5.14,2.45,6.25]]){
    const [x,z]=wall(cafeU+offset,d);
    plantings.push({x,z,y:gh(x,z)-.07,height,width:height*.52,color:0x809b62});
  }
  const base=floor+2.65,canopy=2.82;
  // Sloping burgundy sheet, deeper front valance and exposed transverse ribs.
  const burgundy=(d,y,width,height,depth)=>{
    const first=A.p.length,colors=A.c.length;box(cafeU,d,y,width,height,depth,white);
    tilt(first,...origin,.115);
    for(let j=colors;j<A.c.length;j+=3){A.c[j]*=.51;A.c[j+1]*=.071;A.c[j+2]*=.125;}
  };
  burgundy(canopy*.5,base,5.20,.092,canopy);
  burgundy(canopy-.049,base-.11,5.20,.18,.098);
  for(const d of [.32,1.08,1.89,2.66])box(cafeU,d,base-.085-d*.115,5.02,.085,.046,metal,.72);
  for(const u of [cafeU-2.58,cafeU+2.58])box(u,.45,floor,.35,2.92,.39,white);
  const prev=edgeFrame(P,P[P.length-1],P[0]),backU=Math.max(1.7,prev.length-2.08);
  const bankU=edge.length/(2*bays),bank=Y0+.045;
  for(const [e,u,w] of [[edge,bankU,4.38],[prev,backU,3.96]]){
    const slab=(u,d,y,w,h,dep)=>boxT(A,e.point(u,d),y,w,h,dep,e.angle,metal,metal,.57);
    slab(u,.38,bank+2.59,w,.92,.76);
    for(const v of [-1,1])slab(u+v*(w/2-.23),.27,bank-.19,.46,2.81,.54);
  }
  c.cafe={e:edge,u:cafeU,base:floor,cap:base-canopy*.115,depth:canopy,plantings};
  c.bank={e:edge,u:bankU,base:bank,end:prev,endU:backU};
  // Keep a close, uphill view below the cafe awning. Limit the elevation
  // along the sight line to the outer lip or side edge, whichever comes first.
  const tx=Math.cos(edge.angle),tz=Math.sin(edge.angle),lip=c.cafe.cap-.14;
  API.jahaView=(target,dx,dz,dy)=>{
    const x=target.x-origin[0],z=target.z-origin[1],d=x*edge.n[0]+z*edge.n[1],u=x*tx+z*tz;
    if(d<0||d>=canopy||Math.abs(u)>=2.6||target.y>lip||G.BYDONG.get("109")?.collapsed)return dy;
    const out=dx*edge.n[0]+dz*edge.n[1],side=dx*tx+dz*tz;
    if(out<=0)return dy;
    const end=Math.min((canopy-d)/out,side?(Math.sign(side)*2.6-u)/side:Infinity);
    const room=Math.max(.1,lip-target.y-.36);
    if(dy*end<=room)return dy;
    const safe=room/Math.hypot(end*Math.hypot(dx,dz),room);
    const fade=Math.max(0,(Math.abs(u)-half)/(2.6-half));
    return safe+(dy-safe)*fade;
  };
  API.jahaSteps=(x,z)=>{
    const dx=x-origin[0],dz=z-origin[1],along=dx*Math.cos(edge.angle)+dz*Math.sin(edge.angle),d=dx*edge.n[0]+dz*edge.n[1];
    if(Math.abs(along)>half||d<0||d>apron)return null;
    return d<=toe?surface(d):apronY(along,d);
  };
}

function mass(A,P,c,Y0,gmin){const nf=c.nf,fh=c.fh;const FMIN=-Math.min(4,Math.max(0,Math.ceil((Y0-(gmin-0.6))/fh-0.02)));
  const YT=Y0+nf*fh;
  if(c.ty==="mgmt")c.loungeBottom=Math.min(0,Math.floor((gRange(P)[0]-Y0)/fh+.35));
  const recessed=c.ty==="mosaic"||c.ty==="ribbon";
  if(c.ty==="jaha")jahayeonFront(A,P,c,Y0,fh);
  const tile=tileFn(c.ty,c,P,nf);
  let nw=walls(A,P,{config:c,Y0,fh,f0:recessed?1:FMIN,f1:c.ty==="wood"?nf-1:nf,tile});
  if(c.ty==="mgmt")managementArrival(A,P,YT);
  if(recessed){
    const lobby=offsetPoly(P,c.ty==="mosaic"?-0.85:-1.1);
    nw+=walls(A,lobby,{config:c,Y0,fh,f0:FMIN,f1:1,tile});
    ring(A,lobby,c.ty==="mosaic"?0.90:1.15,Y0+fh-0.18,Y0+fh,TR.WHITE,0);
  }
  let top=YT;
  if(c.ty==="hum"){// 층마다 흰 슬래브 띠, 깊은 처마, 2칸마다 흰 기둥
    for(let f=Math.max(1,FMIN+1);f<nf;f++)ring(A,P,0.3,Y0+f*fh-0.08,Y0+f*fh+0.62,TR.WHITE,0);
    // Deep cantilever slabs at 3/5/6 and the exposed rafter ends along the garden.
    const overhang=({"1":1.42,"2":1.02,"3":1.66,"5":1.48,"6":1.48,"7":1.19})[c.id]||1.1;
    ring(A,P,overhang,YT,YT+.38,TR.WHITE,YT+.14);top=YT+.56;
    ring(A,P,overhang+.06,YT+.38,top,TR.WHITE,0);
    for(let i=0;i<P.length;i++){
      const e=edgeFrame(P,P[i],P[(i+1)%P.length]);if(e.length<16)continue;
      const beams=Math.max(2,Math.round(e.length/(c.id==="3"?3.1:4.2)));
      for(let j=0;j<beams;j++)
        boxT(A,e.point((j+.5)*e.length/beams,overhang*.49),YT-.22,.19,.25,overhang+.12,e.angle,TRM(TR.WHITE),TRM(TR.WHITE),.85);
    }
    // White eave drains at the ends of the projecting classroom roofs.
    if(c.id==="3"||c.id==="6"){
      for(let i=0;i<P.length;i++){
        const a=P[i],b=P[(i+1)%P.length],edge=edgeFrame(P,a,b);
        if(edge.length<24)continue;
        const frame={a,c:b,L:edge.length,n:edge.n},trim=TRM(TR.WHITE);
        const {face}=localBay(A,a,frame,YT,edge.length,fh,.87);
        for(let u=2.1;u<edge.length-1;u+=7.7){
          const d=overhang-.12;
          // Paired raking brackets under the deep soffit survive in the near and far meshes.
          for(const side of [-1,1]){
            const x=u+side*.055;
            face([[x,-.88,.06],[x,-.73,.06],[x,-.10,d],[x,-.23,d]],[side,0,0],42);
          }
        }
        boxT(A,edge.point(edge.length*.5,overhang+.055),YT+.21,edge.length+.05,.13,.135,
          edge.angle,trim,trim,.85);
        if(c.id==="6"){
          const u=edge.length-.38,q=edge.point(u,.13),base=gh(...q)-.06;
          boxT(A,q,base,.104,YT-base,.104,edge.angle,TRM(TR.METAL),TRM(TR.METAL),.83);
          for(let y=base+.78;y<YT-.31;y+=2.18)
            boxT(A,q,y,.15,.046,.145,edge.angle,TRM(TR.WHITE),TRM(TR.METAL),.86);
        }
      }
    }
    for(let i=0;i<P.length;i++){const a=P[i],cc=P[(i+1)%P.length];const L=Math.hypot(cc[0]-a[0],cc[1]-a[1]);if(L<8 || Math.abs(Math.cos(Math.atan2(cc[1]-a[1],cc[0]-a[0])-longest(P).ry))<.56)continue;const n=outN(a,cc,P);const nb=Math.max(1,Math.round(L/BAY));const ry=Math.atan2(cc[1]-a[1],cc[0]-a[0]);
      for(let k=2;k<nb;k+=2){const t=k/nb,p=[a[0]+(cc[0]-a[0])*t+n[0]*0.18,a[1]+(cc[1]-a[1])*t+n[1]*0.18];const g0=Math.max(Y0+FMIN*fh,gh(p[0]+n[0],p[1]+n[1])-0.4);boxT(A,p,g0,0.42,YT-g0,0.36,ry,TRM(TR.WHITE),TRM(TR.WHITE),0.97);}}}
  else if(c.ty==="tan"){
    ring(A,P,0.06,YT,YT+0.18,TR.METAL,YT+0.02);top=YT+0.18;
    for(let f=1;f<nf;f++)ring(A,P,0.07,Y0+f*fh-0.09,Y0+f*fh+0.04,TR.METAL,0);
  }
  else if(c.ty==="mosaic"||c.ty==="ribbon"){
    // 4동의 얇은 알루미늄 테두리, 16-1동의 두꺼운 백색 프레임과 돌출된 상층.
    const boxed=c.ty==="ribbon",cap=boxed?RIB_TOP.cap:0.18,open=boxed?RIB_TOP.open:0;
    ring(A,P,boxed?0.32:0.09,YT+open,YT+cap,boxed?TR.WHITE:TR.METAL,YT+0.04);
    top=YT+cap;
    const center=inner(P);
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(len<7)continue;
      const n=outN(a,b,P),ry=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const front=n[0]*( -46-center[0])+n[1]*(-40-center[1])>0;
      const bays=Math.max(2,Math.round(len/(boxed?6:4.5)));
      for(let j=0;j<bays;j++){
        const t=(j+0.5)/bays;
        const foot=[a[0]+(b[0]-a[0])*t-n[0]*0.25,a[1]+(b[1]-a[1])*t-n[1]*0.25];
        const y=gh(...foot)-0.15;
        if(c.id==="4"&&API.surveyDoors?.[4]&&Math.hypot(foot[0]-API.surveyDoors[4].position[0],foot[1]-API.surveyDoors[4].position[1])<1.85)continue;
        if(y<Y0+fh)boxT(A,foot,y,0.33,Y0+fh-y,0.42,ry,TRM(TR.WHITE),TRM(TR.WHITE),0.97);
      }
      // The side and rear walls close the strip that stays open above the front glazing.
      if(boxed&&!(n[0]<-.65&&n[1]>.55))localBay(A,a,{a,c:b,L:len,n},YT,len,fh,.95).panel(0,len,0,open,0,42);
      if(boxed&&front){
        for(const q of [a,b])boxT(A,q,Y0+fh,0.46,(nf-1)*fh+cap,0.70,ry,TRM(TR.WHITE),TRM(TR.WHITE),1);
      }
    }
    if(boxed){
      ring(A,P,0.22,Y0+fh-0.13,Y0+fh+0.48,TR.WHITE,0);
      const edge=P.map((a,i)=>edgeFrame(P,a,P[(i+1)%P.length]))
        .filter(e=>e.length>14).sort((a,b)=>(b.n[1]-.6*b.n[0])-(a.n[1]-.6*a.n[0]))[0];
      if(edge){
        // The granite flight climbs beside the south corner. Pines hide the rest of the front.
        const near=Math.hypot(edge.point(0,0)[0]+10.6,edge.point(0,0)[1]+62.4)<Math.hypot(edge.point(edge.length,0)[0]+10.6,edge.point(edge.length,0)[1]+62.4);
        entrySteps(A,edge,near?.107:.893,Y0+.18,4.4,1.6);
      }
    }
  }
  else if(c.ty==="wood"){
    // 6층의 덮인 야외 테라스. 인문대 쪽을 향한 긴 변의 유리벽을 뒤로 물린다.
    const west=P.map((a,i)=>{
      const b=P[(i+1)%P.length],n=outN(a,b,P);
      return {a,b,n,i,len:Math.hypot(a[0]-b[0],a[1]-b[1])};
    }).filter(e=>e.len>30).sort((a,b)=>a.n[0]-b.n[0])[0];
    const upper=P.map(q=>q.slice()),deck=YT-fh;
    if(west){
      for(const i of [west.i,(west.i+1)%P.length]){
        upper[i][0]-=west.n[0]*3.0;upper[i][1]-=west.n[1]*3.0;
      }
      const ry=Math.atan2(west.b[1]-west.a[1],west.b[0]-west.a[0]);
      const mid=[(west.a[0]+west.b[0])/2,(west.a[1]+west.b[1])/2];
      boxT(A,[mid[0]-west.n[0]*1.5,mid[1]-west.n[1]*1.5],deck-0.12,west.len,0.18,3.1,ry,TRM(TR.WHITE),TRM(TR.WOOD),1);
      for(const h of [0.48,0.93])boxT(A,mid,deck+h,west.len,0.055,0.06,ry,TRM(TR.METAL),TRM(TR.METAL),1);
      for(let k=0;k<=6;k++){
        const t=k/6,q=[west.a[0]*(1-t)+west.b[0]*t,west.a[1]*(1-t)+west.b[1]*t];
        boxT(A,q,deck,0.39,fh,0.45,ry,TRM(TR.WHITE),TRM(TR.WHITE),1);
      }
    }
    nw+=walls(A,upper,{config:c,Y0,fh,f0:nf-1,f1:nf,tile});
    ring(A,P,0.55,YT,YT+0.55,TR.WHITE,YT+0.15);top=YT+0.55;
    ring(A,P,0.3,Y0+fh-0.1,Y0+fh+0.35,TR.WHITE,0);ring(A,P,0.3,deck-0.1,deck+0.20,TR.WHITE,0);
  }
  else if(c.ty==="redframe"){
    // 17동 사진: https://namu.wiki/w/파일:서울대%20법학강의동%202.jpg
    // 6층 사용 근거: https://law.snu.ac.kr/bbs/board.php?bo_table=normal_board&wr_id=7406
    const front=longest(P),white=TRM(TR.WHITE),metal=TRM(TR.METAL);
    const upper=YT-2*fh;
    ring(A,P,.24,upper-.16,upper+.13,TR.WHITE,0);
    ring(A,P,.48,YT-.15,YT+.12,TR.WHITE,0);
    ring(A,P,.24,YT+.12,YT+1.08,TR.ORANGE,YT+.2);top=YT+1.08;
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const n=outN(a,b,P),ry=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const nb=Math.max(1,Math.round(length/BAY)),bay=length/nb;
      const pt=(u,d)=>[a[0]+Math.cos(ry)*u+n[0]*d,a[1]+Math.sin(ry)*u+n[1]*d];
      const box=(u,d,y,w,h,depth,face,cover=face,k=1)=>boxT(A,pt(u,d),y,w,h,depth,ry,face,cover,k);
      const spine=Math.floor(nb*.58),start=spine*bay,end=(spine+2)*bay;
      // An opaque silver spandrel rises between the two courses of glass, behind the white piers.
      for(let k=0;k<nb;k++){
        const u=(k+.5)*bay,atSpine=i===front.i&&k>=spine&&k<=spine+1;
        if(atSpine)continue;
        box(u,.08,upper+fh-.97,bay-.10,1.54,.16,white,white,.79);
        box(u,.055,upper+1.12,bay-.12,.065,.115,white);
        // Perforated pale screens cover the middle sash, leaving the clerestory visible.
        for(let j=0;j<8;j++)box(u+.12,.17,upper+fh+.54+j*.147,bay*.67,.072,.105,white,white,.78);
      }
      for(let k=0;k<=nb;k++){
        if(i===front.i&&k>=spine&&k<=spine+2)continue;
        box(k*bay,.22,upper,.30,2*fh,.43,white);
      }
      if(i!==front.i)continue;
      // Open away the front wall across three bays and recess the lobby behind a white portal.
      const entry=start-bay,entryWidth=end-entry,mid=(entry+end)/2,depth=3.25;
      const threshold=Y0-fh,ceiling=Y0+fh;
      const ground=gh(...pt(mid,.3));
      const lobbyBase=Math.min(ground-.4,threshold-.4);
      for(let k=0;k<3;k++){
        const u=entry+(k+.5)*bay;
        box(u,-depth,lobbyBase,bay,threshold-lobbyBase,.28,metal);
        box(u,-depth,threshold,bay,fh,.28,TL.GLASS,metal,.78);
        box(u,-depth,Y0,bay,fh,.28,TL.DARK,metal,.87);
      }
      box(mid,-depth+.20,Y0-.20,entryWidth,.33,.36,white,white,.85);
      for(const u of [entry,end])box(u,-depth/2,ground-.25,.25,ceiling-ground+.25,depth,metal,white,.79);
      box(mid,-depth/2,ceiling-.37,entryWidth,.37,depth+.1,white,white,.89);
      box(mid,-depth/2,threshold-.18,entryWidth,.24,depth,TRM(TR.PAVG),TRM(TR.PAVG));
      const stairGround=gh(...pt(mid,2.5));
      const count=Math.min(9,Math.max(1,Math.ceil((threshold-stairGround)/.17)));
      for(let j=0;j<count;j++){
        const tread=(j+.5)*.32,base=gh(...pt(mid,tread))-.12;
        const level=threshold-(j/count)*Math.max(0,threshold-stairGround);
        if(level>base)box(mid,tread,base,entryWidth+.18,level-base,.34,white,TRM(TR.PAVG),.92);
      }
      // Matched rows of tapered evergreen planters flank the front steps in the law school's photographs.
      for(const side of [-1,1])for(const d of [3.9,6.75,9.60]){
        const q=pt(mid+side*(entryWidth*.48+1.3),d),base=gh(...q)+.025;
        const vertex=(theta,r,h,shade)=>[q[0]+Math.cos(theta)*r,base+h,q[1]+Math.sin(theta)*r,
          Math.cos(theta),.13,Math.sin(theta),...trimUV(TR.WHITE,.5,.5),shade];
        for(const [rb,rt,lo,hi,leaf] of [[.39,.55,0,.47,false],[.52,.61,.48,.93,true],[.61,.46,.93,1.35,true],[.46,.15,1.35,2.31,true],[.15,.025,2.31,2.62,true]]){
          const first=A.c.length;
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4,b=a+Math.PI/4,shade=.78+.14*Math.cos(a-.7);
            quad(A,vertex(a,rb,lo,shade),vertex(b,rb,lo,shade),vertex(b,rt,hi,shade),vertex(a,rt,hi,shade));
          }
          const tint=leaf?[.105,.234,.080]:[.67,.56,.39];
          for(let j=first;j<A.c.length;j++)A.c[j]*=tint[(j-first)%3];
        }
      }
      for(const u of [start,end]){
        const base=gh(...pt(u,.3))-.12;
        box(u,.26,base,.59,top-base,.55,metal,metal,.76);
      }
      const coreMid=(start+end)/2,coreWidth=end-start;
      for(let f=1;f<nf;f++)box(coreMid,.24,Y0+f*fh-.28,coreWidth,.49,.49,metal,metal,.73);
      box(coreMid,.23,YT-.15,coreWidth+.59,top-YT+.15,.57,metal,metal,.76);
    }
  }
  else if(c.ty==="grayfin"){ring(A,P,0.35,YT,YT+0.9,TR.WHITE,YT+0.2);top=YT+0.9;
  // 15동 2005년 증축 사진: 교실벽에서 돌출된 유리 승강기와 강의실 창 위의 수평 차양.
    const front=P.map((a,i)=>edgeFrame(P,a,P[(i+1)%P.length])).filter(e=>e.n[0]>.45&&e.n[1]>.45&&e.length>28)[0];
    if(front){
      const reversed=front.point(0,0)[0]>front.point(front.length,0)[0];
      const u=front.length*(reversed?.17:.83);
      // Round silver shafts and sunshades are paired across the teaching
      // wing in the university photograph. The glazing above runs past them.
      const start=reversed?.28:.07,stop=reversed?.93:.72;
      for(let k=0;k<7;k++){
        const along=front.length*(start+(stop-start)*k/6),q=front.point(along,.23);
        const foot=Math.max(Y0-.75,gh(...q)-.20),head=Y0+(nf-1)*fh-.21;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4,b=(i+1)*Math.PI/4,n=(a+b)/2;
          const v=(t,y,fu,fv)=>[q[0]+.24*Math.cos(t),y,q[1]+.24*Math.sin(t),
            Math.cos(n),0,Math.sin(n),...trimUV(TR.WHITE,fu,fv),.8];
          quad(A,v(a,foot,0,0),v(b,foot,1,0),v(b,head,1,1),v(a,head,0,1));
        }
        if(k===6)continue;
        const center=along+front.length*(stop-start)/12;
        for(let row=0;row<5;row++)boxT(A,front.point(center,.32),head-1.95+row*.28,2.72,.074,.38,front.angle,TRM(TR.METAL),TRM(TR.METAL),.94);
        // The renovated lecture wing has separate golden venetian blinds at ground level.
        const width=front.length*(stop-start)/6-.47;
        for(let row=0;row<8;row++)boxT(A,front.point(center,-.055),Y0+.67+row*.175,width,.094,.083,
          front.angle,TRM(TR.WOOD),TRM(TR.WOOD),.99);
      }
      boxT(A,front.point(front.length*.5,.43),YT-.074,front.length+.83,.24,1.08,
        front.angle,TRM(TR.WHITE),TRM(TR.METAL),.92);
      const q=(x,d)=>front.point(u+x,d),wide=4.15,depth=2.48;
      const tower=[q(-wide/2,-.05),q(wide/2,-.05),q(wide/2,depth),q(-wide/2,depth)];
      const foot=Math.min(...tower.map(p=>gh(...p)))-.16,cap=top+.65,count=nf*2+1;
      const cfg={ty:"elevator",nf:count};
      nw+=walls(A,tower,{config:cfg,Y0:foot,fh:(cap-foot)/count,f0:0,f1:count,tile:()=>TL.GREEN});
      for(let i=0;i<=count;i++)ring(A,tower,.045,foot+(cap-foot)*i/count-.055,foot+(cap-foot)*i/count+.075,TR.METAL,0);
      boxT(A,q(0,depth*.51),cap+.08,wide+0.12,1.06,depth+.13,front.angle,TRM(TR.METAL),TRM(TR.ROOF),.73);
      for(let i=0;i<6;i++)boxT(A,q(0,depth+.08),cap+.20+i*.14,wide-.22,.048,.13,front.angle,TRM(TR.ROOF),TRM(TR.METAL),.8);
      top=cap+1.14;
      const towards=front.point(0,0)[0]<front.point(front.length,0)[0]?-1:1;
      for(let f=1;f<nf;f++){
        const y=Y0+(f+.79)*fh;
        for(let j=0;j<4;j++)boxT(A,q(towards*4.0,.17+j*.19),y,3.25,.085,.09,front.angle,TRM(TR.METAL),TRM(TR.METAL),.91);
      }
    }
  }
  else if(c.ty==="dark"){
    ring(A,P,0.05,YT,YT+0.6,TR.METAL,YT+0.2);top=YT+0.6;
    // The LG main hall rear, seen across the loading court: a charcoal-clad blind screen,
    // turning into the taller strip of pale stone at the outside corner.
    for(let i=0;i<P.length;i++){
      const e=edgeFrame(P,P[i],P[(i+1)%P.length]);
      if(e.n[1]>-.84||e.length<8||e.point(e.length/2,0)[0]<153)continue;
      const base=YT-fh*1.72;
      boxT(A,e.point(e.length*.49,.094),base,e.length*.97,YT-base,.21,e.angle,TRM(TR.ROOF),TRM(TR.METAL),.63);
      for(let j=1;j<5;j++)boxT(A,e.point(e.length*j/5,.206),base,.027,YT-base,.034,e.angle,TRM(TR.METAL),TRM(TR.METAL),.68);
    }
  }
  else if(c.ty==="lawlib"){
    // National Library of Korea, Law Library front. Square stone portal, slatted side bay and broad approach.
    const front=P.map((a,i)=>edgeFrame(P,a,P[(i+1)%P.length])).find(e=>e.n[0]<-.55&&e.n[1]>.50&&e.length>23);
    if(front){
      entrySteps(A,front,.72,Y0+.43,front.length*.48,1.35);
      boxT(A,front.point(front.length*.5,.42),Y0+2*fh-.24,front.length+.65,.40,1.1,front.angle,TRM(TR.WHITE),TRM(TR.WHITE),1);
    }
    ring(A,P,.14,YT,YT+.26,TR.METAL,YT+.12);top=YT+.26;
  }
  else if(c.ty==="stone"){
    // KIA's architect description: separate first/third-storey entrances, granite quarter circle and skylit rooms.
    // The light granite band continues over the courtyard glazing. Below the
    // blue-gray fins a shallow landing projects over the brick plaza.
    for(let i=0;i<P.length;i++){
      const f=edgeFrame(P,P[i],P[(i+1)%P.length]);
      if(f.n[0]<.74||f.length<3)continue;
      boxT(A,f.point(f.length*.5,.23),Y0+fh-.12,f.length,.36,.52,f.angle,TRM(TR.WHITE),TRM(TR.WHITE),.93);
      boxT(A,f.point(f.length*.5,.41),Y0+.04,f.length,.16,.90,f.angle,TRM(TR.METAL),TL.CLAD,.84);
    }
    // Orthophoto shows five radial rooflights on the upper half of the sector.
    ring(A,P,.15,YT,YT+.7,TR.WHITE,YT+.2);top=YT+.7;
    const origin=[81.0,-28.0],r=26;
    for(const a of [-.86,-.62,-.39,-.16,.065]){
      const q=[origin[0]+r*Math.cos(a),origin[1]+r*Math.sin(a)];
      if(!pip(...q,P))continue;
      boxT(A,q,YT+.16,4.4,.23,.96,a,TRM(TR.WHITE),TRM(TR.METAL),1);
      boxT(A,q,YT+.40,4.10,.14,.69,a,TRM(TR.METAL),TL.DARK,.91);
    }
  }
  else if(c.ty==="jaha"){
    ring(A,P,.23,YT,YT+.56,TR.WHITE,YT+.12);top=YT+.56;

  }
  // 16동은 층 띠도 튀어나온 처마도 없는 평벽이다. 벽면 그대로 올라가 얇은 두겁으로 끝난다.
  else if(c.ty==="punch"){ring(A,P,.03,YT,YT+.45,TR.WHITE,YT+.1);top=YT+.45;}
  else{ring(A,P,0.3,YT,YT+0.9,TR.WHITE,YT+0.2);top=YT+0.9;
    if(c.ty==="ribbon")for(let f=1;f<nf;f++)ring(A,P,0.1,Y0+f*fh-0.05,Y0+f*fh+0.2,TR.WHITE,0);}
  // In the 1/2 courtyard photo the glazed staircase turns the corner and projects above the eaves.
  if(c.id==="4"){
    // Stand-off stainless frames around the sheltered garden seats in the SNU courtyard photograph.
    const front=P.map((a,i)=>edgeFrame(P,a,P[(i+1)%P.length]))
      .filter(e=>e.length>16).sort((a,b)=>b.n[1]-a.n[1])[0];
    if(front){
      const steel=TRM(TR.METAL);
      for(const center of [front.length*.27,front.length*.66]){
        const half=Math.min(3.2,front.length*.14);
        const y=gh(...front.point(center,1.27))+.04,top=y+2.83;
        const points=[[-half,0],[-half,2.36],[-half+.06,2.58],[-half+.22,2.75],[-half+.45,2.83],
          [half-.45,2.83],[half-.22,2.75],[half-.06,2.58],[half,2.36],[half,0]];
        for(let j=0;j+1<points.length;j++){
          const [l,b]=points[j],[r,t]=points[j+1],len=Math.hypot(r-l,t-b);
          const normal=[-(t-b)/len*.055,(r-l)/len*.055];
          const shape=[[-1,l,b],[-1,r,t],[1,r,t],[1,l,b]];
          const a=front.point(center,1.27),f={a,c:front.point(center+1,1.27),L:1,n:front.n};
          const {face}=localBay(A,a,f,y,1,top-y,.92);
          for(const sign of [-1,1])face(shape.map(([s,u,v])=>[u+s*normal[0],v+s*normal[1],sign*.05]),[0,0,sign],41);
        }
        boxT(A,front.point(center,.32),y+.45,half*1.23,.11,.44,front.angle,TRM(TR.WOOD),TRM(TR.WOOD),.82);
        for(const o of [-.65,.65])boxT(A,front.point(center+half*o*.72,.32),y,.089,.45,.34,front.angle,steel,steel,.71);
      }
    }
  }
  if(c.id==="1"){
    const i=P.reduce((best,q,j)=>Math.hypot(q[0]-149.3,q[1]-192.4)<Math.hypot(P[best][0]-149.3,P[best][1]-192.4)?j:best,0);
    const corner=P[i],left=P[(i+P.length-1)%P.length],right=P[(i+1)%P.length];
    const on=(p,d)=>{const length=Math.hypot(p[0]-corner[0],p[1]-corner[1]);return [(p[0]-corner[0])*d/length,(p[1]-corner[1])*d/length];};
    const a=on(left,3.65),b=on(right,5.20),Q=[[...corner],[corner[0]+a[0],corner[1]+a[1]],
      [corner[0]+a[0]+b[0],corner[1]+a[1]+b[1]],[corner[0]+b[0],corner[1]+b[1]]];
    const lo=YT+.53,height=1.75;
    nw+=walls(A,Q,{config:{ty:"courtcore",nf:1},Y0:lo,fh:height,f0:0,f1:1,tile:()=>TL.GREEN});
    roof(A,Q,lo+height,TR.ROOF);ring(A,Q,.10,lo+height-.07,lo+height+.12,TR.WHITE,lo+height+.01);
    top=lo+height+.12;
  }
  roof(A,P,YT+0.15,TR.ROOF,0.9);
  // 옥상: 계단실, 실외기
  const ip=inner(P),L0=longest(P);if(c.ty!=="stone"&&!window.RoofKit?.own(c.id==="@자하연식당"?"109":c.id)/*i18n-skip*/&&polyDist(ip[0],ip[1],P)>3.5){boxT(A,ip,YT+0.15,Math.min(7,polyDist(ip[0],ip[1],P)*1.4),3.1,4.5,L0.ry,TRM(TR.WHITE),TRM(TR.ROOF),0.97);
    for(let k=0;k<4;k++){const p=[ip[0]+Math.cos(L0.ry)*(5+k*1.6),ip[1]+Math.sin(L0.ry)*(5+k*1.6)];if(pip(p[0],p[1],P)&&polyDist(p[0],p[1],P)>1.5)boxT(A,p,YT+0.15,1.2,1.0,0.8,L0.ry,TRM(TR.METAL),TRM(TR.METAL),0.85);}}
  return {top,FMIN,YT,nw};}

// 113동. 도로에서 왼쪽은 완만히 휜 녹색 유리, 오른쪽은 깊게 물린 식당 띠창과 콘크리트 차양이다.
function dongwonHall(A,P,c,y){
  const fh=c.fh,top=y+c.nf*fh;
  const west0=[43.2,-349.9],west1=[41.1,-324.5],southEnd=[89.5,-319.5];
  const arc=Array.from({length:11},(_,i)=>{
    const t=i/10;return [west0[0]*(1-t)+west1[0]*t-1.6*Math.sin(t*Math.PI),west0[1]*(1-t)+west1[1]*t];
  });
  const footprint=[...arc,southEnd,...P.filter(v=>v[0]>45&&v[1]<-329)];
  const front=[west1,southEnd],n=outN(...front,footprint),length=Math.hypot(southEnd[0]-west1[0],southEnd[1]-west1[1]);
  const ry=Math.atan2(southEnd[1]-west1[1],southEnd[0]-west1[0]),face=(t,d)=>[west1[0]+(southEnd[0]-west1[0])*t+n[0]*d,west1[1]+(southEnd[1]-west1[1])*t+n[1]*d];
  const trim=(t,d,lo,w,h,depth,r)=>boxT(A,face(t,d),lo,w,h,depth,ry,TRM(r),TRM(r),1);
  const nw=walls(A,footprint,{config:c,Y0:y,fh,f0:0,f1:c.nf,tile:(e,mid,f,k)=>{
    if(e.i<arc.length-1)return TL.GREEN;
    if(e.i===arc.length-1)return mid[0]<55?TL.STONE:TL.GREEN;
    return f===0?TL.GLASS:TL.BEIGE;
  }});
  for(let f=0;f<c.nf;f++){
    const lo=y+f*fh+.67;
    // 밝은 모서리 벽에서 창 네 짝이 한 묶음으로 이어지는 가로 개구부.
    boxT(A,face(.115,.085),lo,6.8,2.02,.13,ry,TL.GREEN,TRM(TR.METAL),1.1);
  }
  for(const lo of Array.from({length:c.nf},(_,i)=>y+(i+1)*fh)){
    trim(.652,.59,lo-.35,length*.695,.74,1.55,TR.WHITE);
  }
  for(let k=0;k<7;k++){
    const t=.319+k*.107,base=y+fh-.08;
    trim(t,.40,base,.37,top-base,.67,TR.WHITE);
  }
  for(let k=0;k<5;k++)trim(.307,.48,y+k*fh*.61,.96,.12,.67,TR.METAL);
  trim(.307,.32,y,.90,top-y+.3,.66,TR.WHITE);
  const porch=face(.45,1.28);
  boxT(A,porch,y+fh-.55,6.8,.34,3.3,ry,TRM(TR.METAL),TRM(TR.ROOF),1.0);
  for(const t of [.396,.504])trim(t,2.32,y,.22,fh-.48,.22,TR.METAL);
  // 통유리 곡면의 기둥과 파라펫 아래의 가는 청록 띠는 곡률을 그대로 따른다.
  for(let i=0;i<arc.length-1;i++){
    const a=arc[i],b=arc[i+1],dir=Math.atan2(b[1]-a[1],b[0]-a[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const normal=outN(a,b,footprint),q=[(a[0]+b[0])/2+normal[0]*.09,(a[1]+b[1])/2+normal[1]*.09];
    for(const h of [.48,fh,2*fh,c.nf*fh-.47])boxT(A,q,y+h,L+.02,.13,.12,dir,TRM(TR.METAL),TRM(TR.METAL),.90);
  }
  // August 2026 street view: the west-facing ground-floor shopfront sits below the green glazing.
  const storefront=edgeFrame(footprint,arc[6],arc[7]),shopCenter=storefront.point(storefront.length*.49,.18);
  boxT(A,shopCenter,y+2.77,4.35,.73,.58,storefront.angle,TRM(TR.METAL),TRM(TR.METAL),.42);
  c.storefront=storefront;
  roof(A,footprint,top+.10,TR.ROOF,.91);ring(A,footprint,.12,top,top+.31,TR.WHITE,top+.11);
  return {YT:top,top:top+.31,FMIN:0,nw};
}

function useMesh(b,geo,mats){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mats;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  // The placeholder may already be frozen. Its base offset is not part of this world-space mesh.
  m.updateMatrix();m.castShadow=true;m.receiveShadow=true;m.userData.humsoc=1;m.updateMatrixWorld(true);return m;}

function nightK(){const N=window.NightLights;try{if(N){if(typeof N.windowK==="function")return +N.windowK()||0;}}catch(e){}
  return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

// 두 다각형 사이 가장 가까운 점 쌍
function nearest(P,Q){let best={d:1e9};for(const [X,Y,sw] of [[P,Q,0],[Q,P,1]])for(const v of X)for(let i=0;i<Y.length;i++){const [d,p]=segDist(v[0],v[1],Y[i],Y[(i+1)%Y.length]);if(d<best.d)best=sw?{d,a:p,b:v}:{d,a:v,b:p};}return best;}
// Link elevation follows the two actual landing levels, including the split level across the ravine.
function bridge(A,pa,pb,y0,h,open=false,endY=y0,social=false){
  const dx=pb[0]-pa[0],dz=pb[1]-pa[1],L=Math.hypot(dx,dz),tx=dx/L,tz=dz/L,angle=Math.atan2(dz,dx);
  const pos=(u,v)=>[pa[0]+tx*u-tz*v,pa[1]+tz*u+tx*v],base=u=>y0+(endY-y0)*u/L;
  const slab=(y,width,thickness,r)=>{
    const Q=(u,v,z,n,i)=>{const q=pos(u,v),uv=trimUV(r,(i===1||i===2)?1:0,i>=2?1:0);return [q[0],base(u)+y+z,q[1],...n,...uv,.92];};
    const w=width/2,len=L+.3,start=-.15,grade=(endY-y0)/L,mag=Math.hypot(1,grade);
    const up=[-tx*grade/mag,1/mag,-tz*grade/mag],side=[-tz,0,tx];
    for(const [k,n] of [[0,up.map(v=>-v)],[thickness,up]])quad(A,Q(start,-w,k,n,0),Q(len,-w,k,n,1),Q(len,w,k,n,2),Q(start,w,k,n,3));
    for(const sign of [-1,1]){const n=side.map(v=>v*sign);quad(A,Q(start,w*sign,0,n,0),Q(len,w*sign,0,n,1),Q(len,w*sign,thickness,n,2),Q(start,w*sign,thickness,n,3));}
  };
  slab(-.28,3.6,.32,TR.WHITE);slab(h-.16,3.9,.20,TR.ROOF);
  if(social){
    // Seoul accessibility survey, 6–7 connector: illuminated ceiling panels are set
    // between perforated silver slats. Attach them to the underside of each passage.
    const pale=TRM(TR.WHITE),metal=TRM(TR.METAL);
    const n=Math.max(2,Math.round(L/.32));
    for(let j=0;j<n;j++){
      const u=(j+.5)*L/n;
      boxT(A,pos(u,0),base(u)+h-.235,.039,.074,2.86,angle,metal,metal,.73);
    }
    for(const f of [.22,.73]){
      const u=f*L;
      boxT(A,pos(u,0),base(u)+h-.258,.31,.025,.61,angle,pale,pale,1.12);
    }
  }
  const bays=Math.max(1,Math.ceil(L/(open?3.25:social?2.2:1.5))),span=L/bays;
  for(const side of [-1,1]){
    for(let i=0;i<=bays;i++){
      const u=i*span,q=pos(u,side*1.47);
      boxT(A,q,base(u),open?.105:.075,h,open?.105:.10,angle,TRM(TR.METAL),TRM(TR.METAL),.91);
      if(i===bays)continue;
      const u1=u+span,glass=!open;
      const e={a:pos(u,side*1.47),c:pos(u1,side*1.47),L:span,n:[-tz*side,tx*side]};
      const {face}=localBay(A,e.a,e,base(u),span,h,1),dy=base(u1)-base(u);
      if(social){
        // White waist wall, inset wood-toned reveal and the ribbon of windows in the access survey.
        const strip=(lo,hi,d,mat,glass=false)=>face([[0,lo,d],[span,lo+dy,d],[span,hi+dy,d],[0,hi,d]],[0,0,1],mat,.95,glass);
        strip(.025,1.00,.02,42);strip(1.0,1.12,.03,43);
        strip(1.12,h-.39,-.125,41,true);strip(h-.39,h-.26,.012,43);strip(h-.26,h-.13,.02,42);
        face([[0,1.10,.025],[span,1.10+dy,.025],[span,1.10+dy,-.14],[0,1.10,-.14]],[0,1,0],43,.95);
        // The interior side is visible from inside the enclosed connector.
        const inner=(lo,hi,d,mat,glass=false)=>face([[0,lo,d],[span,lo+dy,d],[span,hi+dy,d],[0,hi,d]],[0,0,-1],mat,.92,glass);
        inner(.02,.99,-.18,42);inner(.99,1.11,-.19,43);
        inner(1.11,h-.39,-.13,41,true);inner(h-.39,h-.26,-.19,43);inner(h-.26,h-.15,-.18,42);
        boxT(A,pos(u+span*.5,side*1.42),base(u+span*.5)+1.10,.068,h-1.48,.115,angle,TRM(TR.WOOD),TRM(TR.WOOD),.91);
        continue;
      }
      if(glass)face([[0,.30,-.07],[span,.30+dy,-.07],[span,h-.16+dy,-.07],[0,h-.16,-.07]],[0,0,1],41,.92,true);
      for(const y of open?[.57,1.06]:[.27,1.02,h-.2])
        face([[0,y,.018],[span,y+dy,.018],[span,y+dy+.075,.018],[0,y+.075,.018]],[0,0,1],41);
    }
  }
}

// Transcriptions from the exterior photographs linked in project/docs/building-survey.md.
// Each glyph is painted once. The commemorative inscription follows the radial stone bays.
function* addWallLettering(built) {
  const labels=[],anchors={};
  function place(dong,text,edge,u,y,width,height,depth,color,options={}) {
    const [x,z]=edge.point(u,depth),[nx,nz]=edge.n;
    const label={dong,text,x,y,z,nx,nz,width,height,color,...options};
    labels.push(label);
    (anchors[dong]||=[]).push({text,x,y,z,nx,nz,width,height});
  }
  function edgeNear(B,p) {
    const i=B.P.reduce((best,a,i,P)=>segDist(...p,a,P[(i+1)%P.length])[0]<
      segDist(...p,P[best],P[(best+1)%P.length])[0]?i:best,0);
    return edgeFrame(B.P,B.P[i],B.P[(i+1)%B.P.length]);
  }
  const ends=[
    ["1",[146,204],.79,-1.5,.08,"#e4e3dc",.77],
    ["3",[236,109],.84,.27,1.75,"#647077",.56],
    ["5",[243,189],.84,-1.4,.12,"#d5d5cf",.73],
    ["6",[292,126],.16,-1.6,.13,"#edece1",.81],
    ["7",[277,226],.80,-2.2,.12,"#f6f3dd",.78],
    ["17",[54,-91],.48,.66,.31,"#252326",.64],
    ["59",[193,-324],.64,-1.0,.20,"#eaebe7",1.02]
  ];
  for(const [id,anchor,fraction,offset,depth,color,h] of ends){
    const B=built[id];if(!B)continue;
    const edge=edgeNear(B,anchor);
    place(id,id,edge,edge.length*fraction,B.parts[0].YT+offset,h*.79*id.length,h,depth,color);
  }
  if(built["16-1"]){
    // The number sits on the deep front beam, above the granite steps at the south corner.
    const B=built["16-1"],e=edgeNear(B,[-15,-67.4]),a=e.point(0,0),south=Math.hypot(a[0]+10.6,a[1]+62.4)<3;
    place("16-1","16-1",e,south?3:e.length-3,B.parts[0].YT+(RIB_TOP.cap+RIB_TOP.open)/2,2.5,.80,.36,"#e6e5df");
  }
  if(built["16"]?.accessRoom){
    const {front,u,base}=built["16"].accessRoom;
    place("16","16 CSS",front,u,base+2.12,2.30,.56,-.115,"#42494a");
    place("16","사회과학대학",front,u,base+1.55,3.04,.52,-.115,"#42494a");
  }
  if(built["8"]){
    const B=built["8"],axis=longest(B.P),e=edgeFrame(B.P,axis.a,axis.c);
    // Recess begins at bay 1. The wall to its left carries two lines of metal lettering.
    const bay=e.length/Math.round(e.length/BAY),u=bay*.54;
    place("8","두산인문관",e,u,B.Y0+2.10,2.8,.58,.105,"#b7b9b6");
    place("8","DOOSAN",e,u,B.Y0+2.76,1.52,.31,.11,"#d3d7d5",{italic:true});
  }
  if(built["84"]){
    const B=built["84"],outer=B.P.map((a,i)=>edgeFrame(B.P,a,B.P[(i+1)%B.P.length]))
      .filter(e=>e.n[0]>.65).sort((a,b)=>b.point(0,0)[1]-a.point(0,0)[1]);
    const origin=[81,-28],word="近代法學敎育百周年紀念館",middle=.07;
    function radial(text,angle,y,w,h,color){
      const px=origin[0]+37.5*Math.cos(angle),pz=origin[1]+37.5*Math.sin(angle);
      let near=null;
      for(const e of outer){
        const [distance,q]=segDist(px,pz,e.point(0,0),e.point(e.length,0));
        if(!near||distance<near.distance)near={e,q,distance};
      }
      if(!near)return;
      const start=near.e.point(0,0),u=Math.hypot(near.q[0]-start[0],near.q[1]-start[1]);
      place("84",text,near.e,u,y,w,h,.12,color,{serif:true});
    }
    for(let i=0;i<word.length;i++)radial(word[i],middle+(word.length/2-i-.5)*.046,B.parts[0].YT-1.08,1.21,1.12,"#4d4130");
    radial("1895-1995",middle,B.parts[0].YT-2.22,5.80,.66,"#a33532");
    radial("84",.55,B.parts[0].YT-1.26,1.51,.85,"#333b55");
    const e=edgeNear(B,[97,-48]);
    place("84","法大同窓紀念館",e,e.length*.5,B.Y0+2*B.c.fh+2.76,5.65,.73,.32,"#bc9d5e",{bg:"#292e36",serif:true});
  }
  if(built["@자하연식당"]){
    const {cafe,bank}=built["@자하연식당"].c;
    place("109","NH농협은행",bank.e,bank.u,bank.base+3.06,3.15,.54,.78,"#efece0");
    place("109","365 Auto Bank",bank.end,bank.endU,bank.base+3.06,3.12,.44,.78,"#ede5d2",{italic:true});
    place("109","cafe 느티나무 자하연점",cafe.e,cafe.u,cafe.cap-.025,4.0,.23,cafe.depth+.02,"#fff7e8",{bg:"#8d4547"});
  }
  if(built["113"]){
    const B=built["113"],e=B.c.storefront;
    if(e){
      const u=e.length*.49,y=B.Y0+3.14;
      place("113","Preppers",e,u-.66,y,2.54,.51,.51,"#48ac88");
      place("113","DIET FOOD",e,u+1.27,y-.04,1.26,.27,.51,"#29332d",{bg:"#deddd0"});
    }
  }
  if(!labels.length)return {};
  const styles=new Map();
  for(const l of labels){const key=[l.text,l.color,l.bg,l.italic,l.serif,l.width/l.height].join("|");l.key=key;if(!styles.has(key))styles.set(key,l);}
  const cellWidth=512,cellHeight=96,columns=2,rows=Math.ceil(styles.size/columns);
  const [canvas,ctx]=cv(cellWidth*columns,cellHeight*rows);
  let slot=0;
  for(const l of styles.values()){
    yield;
    l.slot=slot++;const x=(l.slot%columns)*cellWidth,y=Math.floor(l.slot/columns)*cellHeight;
    const ratio=l.width/l.height;
    const h=Math.min(76,496/ratio),w=h*ratio;
    l.uv=[(x+cellWidth/2-w/2)/canvas.width,1-(y+cellHeight/2+h/2)/canvas.height,(x+cellWidth/2+w/2)/canvas.width,1-(y+cellHeight/2-h/2)/canvas.height];
    if(l.bg){ctx.fillStyle=l.bg;ctx.fillRect(x+cellWidth/2-w/2,y+cellHeight/2-h/2,w,h);}
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=(l.italic?"italic ":"")+"700 "+h*(l.bg?55/76:68/76)+'px '+(l.serif?'"AppleMyungjo","Noto Serif CJK KR",serif':'"Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif');
    ctx.fillStyle="rgba(24,24,22,.72)";SignLettering.line(ctx,l.text,x+cellWidth/2+1.4,y+cellHeight/2+3,w*.94);
    ctx.fillStyle=l.color;SignLettering.line(ctx,l.text,x+cellWidth/2,y+cellHeight/2,w*.94);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.28,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const byDong={};
  for(const l of labels){
    const A=byDong[l.dong]||(byDong[l.dong]=Acc());
    const [u0,v0,u1,v1]=styles.get(l.key).uv;
    const V=(u,v,tu,tv)=>[l.x+l.nz*u,l.y+v,l.z-l.nx*u,l.nx,0,l.nz,tu,tv,1];
    quad(A,V(-l.width/2,-l.height/2,u0,v0),V(l.width/2,-l.height/2,u1,v0),V(l.width/2,l.height/2,u1,v1),V(-l.width/2,l.height/2,u0,v1));
  }
  const meshes={};
  for(const [id,A] of Object.entries(byDong)){
    const B=built[id==="109"?"@자하연식당":id],mesh=new T.Mesh(toGeo(A),mat);
    mesh.name="exterior-inscriptions-"+id;B.b.mesh.add(mesh);meshes[id]=mesh;
  }
  API.wallInscriptions=anchors;
  return meshes;
}

/* 13동 북쪽 보행 데크(카카오 로드뷰 2026-07): 차도 북쪽 보도 전체가 적갈색 널이고 바깥쪽에 밤색 나무 난간 세 줄,
   12동 쪽 끝은 쉼터로 넓어진다. 폭과 길이는 로드뷰에서 어림한 값. 끄기 ?hsdeck=0 */
function deckWalk(X){
  const a=[200.1,317.9],b=[294.6,276.5],L=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;
  const at=(s,d)=>[a[0]+tx*s+tz*d,a[1]+tz*s-tx*d],angle=Math.atan2(tz,tx),sh=window.Roads?.surfaceH||gh;
  const s0=9,s1=100.5,step=1.5,inner=2.9,edge=5.25,wide=2.8,n=Math.ceil((s1-s0)/step),ys=[];
  const outer=s=>edge+wide*clamp((s-84)/2,0,1);
  const S=i=>Math.min(s1,s0+i*step),start=X.c.length;
  for(let i=0;i<=n;i++)ys.push(Math.max(sh(...at(S(i),3.3)),sh(...at(S(i),4.3)))+.05);
  const height=s=>{const f=clamp((s-s0)/step,0,n-.001),i=Math.floor(f);return ys[i]+(ys[i+1]-ys[i])*(f-i);};
  const V=(s,d,y,nx,ny,nz,fu,fv,k)=>{const p=at(s,d);return [p[0],y,p[1],nx,ny,nz,...trimUV(TR.WOOD,fu,fv),k];};
  for(let i=0;i<n;i++){
    const l=S(i),r=S(i+1),ol=outer(l),or=outer(r),rows=Math.max(4,Math.round((ol-inner)/.6));
    for(let j=0;j<rows;j++){
      const f0=j/rows,f1=(j+1)/rows,k=.86+.12*hash(i,j,13);
      quad(X,V(l,inner+(ol-inner)*f0,ys[i],0,1,0,0,0,k),V(r,inner+(or-inner)*f0,ys[i+1],0,1,0,1,0,k),
        V(r,inner+(or-inner)*f1,ys[i+1],0,1,0,1,1,k),V(l,inner+(ol-inner)*f1,ys[i],0,1,0,0,1,k));
    }
    for(const [d0,d1,sign] of [[ol,or,1],[inner,inner,-1]]){
      const drop=(s,d)=>Math.min(gh(...at(s,d)),height(s))-.15;
      quad(X,V(l,d0,drop(l,d0),tz*sign,0,-tx*sign,0,0,.5),V(r,d1,drop(r,d1),tz*sign,0,-tx*sign,1,0,.5),
        V(r,d1,ys[i+1],tz*sign,0,-tx*sign,1,.3,.5),V(l,d0,ys[i],tz*sign,0,-tx*sign,0,.3,.5));
    }
  }
  const wood=TRM(TR.WOOD);
  function rail(line){
    for(let i=1;i<line.length;i++){
      const [sa,da]=line[i-1],[sb,db]=line[i],len=Math.hypot(sb-sa,db-da),count=Math.max(1,Math.round(len/1.8));
      for(let j=0;j<=count;j++){
        if(j===count&&i<line.length-1)continue;
        const s=sa+(sb-sa)*j/count,q=at(s,da+(db-da)*j/count);
        boxT(X,q,height(s)-.05,.125,1.17,.125,angle,wood,wood,.60);
      }
      for(let j=0;j<count;j++){
        const s=sa+(sb-sa)*(j+.5)/count,p=at(sa+(sb-sa)*j/count,da+(db-da)*j/count),r=at(sa+(sb-sa)*(j+1)/count,da+(db-da)*(j+1)/count);
        for(const y of [.30,.62,.94])boxT(X,at(s,da+(db-da)*(j+.5)/count),height(s)+y,Math.hypot(r[0]-p[0],r[1]-p[1]),.10,.05,Math.atan2(r[1]-p[1],r[0]-p[0]),wood,wood,.64);
      }
    }
  }
  const boards=X.c.length;
  const e=edge-.12;
  rail([[s0+.2,e],[13,e]]);rail([[16.5,e],[84,e],[86,e+wide],[s1-.2,e+wide],[s1-.2,e]]);
  // 널은 빛바랜 적갈색, 난간은 짙은 밤색으로(같은 나무 칸을 꼭짓점 색으로 바꾼다)
  for(let i=start;i<X.c.length;i++)X.c[i]*=(i<boards?[.60,1.12,1.55]:[.50,.66,.95])[i%3];
  if(window.Roads?.lift){
    const prior=Roads.lift;
    Roads.lift=(x,z)=>{
      const got=prior(x,z);if(x<203||x>296||z<266||z>318)return got;
      const s=(x-a[0])*tx+(z-a[1])*tz,d=(x-a[0])*tz-(z-a[1])*tx;
      return s>s0&&s<s1&&d>inner&&d<outer(s)?Math.max(got||0,height(s)-G.hAt(x,z)):got;
    };
  }
  API.stats.deck13={length:s1-s0,sections:n};
}

/* 13동 앞뒤 길의 건물 쪽 평행 주차(카카오 로드뷰 2026-07: 남북 양쪽 모두 건물 쪽에 한 줄로 이어 서 있다).
   게임 차도는 4.1m라 차도 안에 세우면 길이 막힌다. 건물 쪽 보도를 아스팔트 주차 띠로 덮고 그 위에 세운다. */
const PARK13=[{a:[200.1,317.9],b:[294.6,276.5],side:1,s:[22,86],d:[2.15,3.8],at:2.72},
  {a:[212.8,345.3],b:[305.1,301.4],side:-1,s:[15,92],...(window.Survey&&!Survey.off?{d:[-1.05,1.0],at:-.05}:{d:[2.15,4.3],at:3.05})}];
const lane13=q=>{const L=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),tx=(q.b[0]-q.a[0])/L,tz=(q.b[1]-q.a[1])/L;
  return {tx,tz,at:(s,d)=>[q.a[0]+tx*s-tz*d*q.side,q.a[1]+tz*s+tx*d*q.side]};};
function parkingStrips(X){
  const sh=window.Roads?.surfaceH||gh;
  for(const q of PARK13){
    if(q.side<0&&window.Survey&&!Survey.off)continue;// 뒤쪽 줄의 바닥과 칸 선은 구역 자료(roads, bays)가 그린다
    const {at}=lane13(q),[d0,d1]=q.d,n=Math.ceil((q.s[1]-q.s[0])/2);
    const V=(s,d,mat,fu,fv,k,up=.03)=>{const p=at(s,d);return [p[0],sh(...at(s,(d0+d1)/2))+up,p[1],0,1,0,...trimUV(mat,fu,fv),k];};
    for(let i=0;i<n;i++){
      const l=q.s[0]+i*2,r=l+2;
      quad(X,V(l,d0,TR.ROOF,0,0,.52),V(r,d0,TR.ROOF,1,0,.52),V(r,d1,TR.ROOF,1,1,.52),V(l,d1,TR.ROOF,0,1,.52));
      if(i%3===0)quad(X,V(l,d0,TR.WHITE,0,0,.9,.036),V(l+.12,d0,TR.WHITE,1,0,.9,.036),V(l+.12,d1,TR.WHITE,1,1,.9,.036),V(l,d1,TR.WHITE,0,1,.9,.036));
    }
  }
}
/* 13동 뒤(남동쪽) 현관(카카오 로드뷰 1212805189, 2026-07): 낮은 계단 다섯 단과 콘크리트 단, 오른쪽으로 휘어 내려가는 경사로,
   바깥을 감싸는 굽은 흰 벽과 스테인리스 세로살 난간. a 는 문 가운데에서 북동쪽으로, w 는 벽에서 길 쪽으로 잰 m. 값은 로드뷰에서 잰 것이다. */
function rearPorch13(X){
  const o=[236.0,327.35],t=[.9127,-.4086],n=[.4086,.9127],at=(a,w)=>[o[0]+t[0]*a+n[0]*w,o[1]+t[1]*a+n[1]*w],ry=Math.atan2(t[1],t[0]);
  const sh=window.Roads?.surfaceH||gh,base=sh(...at(-.9,5.2)),floor=base+.78,W=TRM(TR.WHITE),PV=TRM(TR.PAVG),ST=W;
  const slab=(a0,a1,w0,w1,y0,y1,side=W,top=PV,k=1)=>boxT(X,at((a0+a1)/2,(w0+w1)/2),y0,a1-a0,y1-y0,w1-w0,ry,side,top,k);
  const V=(p,y,N,u,v,k,m=TR.WHITE)=>[p[0],y,p[1],...N,...trimUV(m,u,v),k];
  // 두 점을 잇는 벽: 위가 비스듬해도 된다
  function fence(p,q,lo0,lo1,hi0,hi1,th,k=1){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]),m=[-(q[1]-p[1])/L,(q[0]-p[0])/L],s=(r,d)=>[r[0]+m[0]*d*th/2,r[1]+m[1]*d*th/2];
    for(const d of [-1,1]){const N=[m[0]*d,0,m[1]*d];quad(X,V(s(p,d),lo0,N,0,0,.92*k),V(s(q,d),lo1,N,1,0,.92*k),V(s(q,d),hi1,N,1,1,.92*k),V(s(p,d),hi0,N,0,1,.92*k));}
    quad(X,V(s(p,-1),hi0,[0,1,0],0,0,k),V(s(q,-1),hi1,[0,1,0],1,0,k),V(s(q,1),hi1,[0,1,0],1,1,k),V(s(p,1),hi0,[0,1,0],0,1,k));
  }
  // 세로살 난간
  function rails(line,h=.92){
    for(let i=1;i<line.length;i++){
      const [p,y0]=line[i-1],[q,y1]=line[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]),c=Math.max(1,Math.round(L/.145));
      for(const v of [.12,h])fence(p,q,y0+v-.02,y1+v-.02,y0+v+.02,y1+v+.02,.045,.70);
      for(let j=0;j<c;j++){const f=j/c,b=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],y=y0+(y1-y0)*f,big=j===0?.034:.018;boxT(X,b,y,big,h,big,ry,ST,ST,.60);}
    }
  }
  slab(-1.95,1.3,0,3.46,base-.6,floor);slab(0,2.55,3.46,5.1,base-.6,floor-.004);
  for(let i=0;i<4;i++)slab(-1.72,0,3.46,3.46+.30*(4-i),base-.4,base+.156*(i+1),W,PV,.98);
  // 경사로
  const end=8.5,yEnd=sh(...at(end,5.1))+.02,ramp=a=>floor+(yEnd-floor)*Math.max(0,Math.min(1,(a-2.55)/(end-2.55)));
  for(let i=0;i<6;i++){const a=2.55+(end-2.55)*i/6,b=2.55+(end-2.55)*(i+1)/6,w1=x=>x<6?6.12:6.12-.24*(x-6),q=(x,w,u,v)=>V(at(x,w),ramp(x),[0,1,0],u,v,.96,TR.PAVG);quad(X,q(a,4.4,0,0),q(b,4.4,1,0),q(b,w1(b),1,1),q(a,w1(a),0,1));}
  // 바깥 굽은 벽과 난간, 안쪽 벽과 난간
  const lip=[[0,5.2],[.28,5.86],[.9,6.16],[2.55,6.24]];for(let i=1;i<lip.length;i++){const [a,w]=lip[i-1],[b,v]=lip[i];quad(X,V(at(a,5.09),floor-.004,[0,1,0],0,0,1,TR.PAVG),V(at(b,5.09),floor-.004,[0,1,0],1,0,1,TR.PAVG),V(at(b,v),floor-.004,[0,1,0],1,1,1,TR.PAVG),V(at(a,w),floor-.004,[0,1,0],0,1,1,TR.PAVG));}
  const rim=[[0,3.7],[0,5.2],[.28,5.86],[.9,6.16],[2.5,6.24],[4.2,6.24],[5.9,6.18],[7.1,5.95],[8.5,5.62]].map(([a,w])=>[at(a,w),ramp(a)]);
  for(let i=1;i<rim.length;i++)fence(rim[i-1][0],rim[i][0],sh(...rim[i-1][0])-.4,sh(...rim[i][0])-.4,rim[i-1][1]+.16,rim[i][1]+.16,.18);
  for(const [p,y] of rim.slice(1,-1)){const lo=sh(...p)-.4;boxT(X,p,lo,.165,y+.159-lo,.165,ry,W,W,.97);}// 꺾이는 자리의 틈을 메운다
  rails(rim.map(([p,y])=>[p,y+.16]));
  const back=[[1.3,.5],[1.3,2.5],[1.75,3.55],[2.6,4.2],[5,4.4],[8.1,4.4]].map(([a,w])=>[at(a,w),ramp(a)]);
  for(let i=1;i<back.length;i++)fence(back[i-1][0],back[i][0],sh(...back[i-1][0])-.4,sh(...back[i][0])-.4,back[i-1][1]+(i<4?.42:.14),back[i][1]+(i<3?.42:.14),.16);
  rails(back.slice(3).map(([p,y])=>[p,y+.14]));
  // 계단 왼쪽 벽
  fence(at(-1.95,0),at(-1.95,3.4),base-.5,base-.5,floor+.62,floor+.62,.2);fence(at(-1.95,3.4),at(-1.95,5.0),base-.5,base-.5,floor+.62,base+.42,.2);
  // 유리문과 흰 문틀, 오른쪽 벽돌 벽
  slab(-1.3,1.3,.03,.06,floor,floor+2.36,TL.GLASS,TL.GLASS,.62);
  for(const a of [-1.3,-.42,.45,1.3])slab(a-.05,a+.05,.03,.13,floor,floor+2.42,W,W);slab(-1.35,1.35,.03,.13,floor+2.36,floor+2.52,W,W);slab(1.36,1.75,.0,.5,floor,floor+2.5,TRM(TR.BRICK),TRM(TR.BRICK),.62);
  if(window.Roads?.lift){
    const prior=Roads.lift;
    Roads.lift=(x,z)=>{
      const got=prior(x,z);if(x<232||x>247||z<322||z>335)return got;
      const a=(x-o[0])*t[0]+(z-o[1])*t[1],w=(x-o[0])*n[0]+(z-o[1])*n[1];let y=null;
      if(w>-.2&&w<3.46&&a>-1.95&&a<1.3||w>=3.46&&w<6.12&&a>0&&a<2.55)y=floor;
      else if(a>-1.72&&a<=0&&w>=3.46&&w<4.66)y=base+.156*Math.max(1,4-Math.floor((w-3.46)/.30));
      else if(a>=2.55&&a<end&&w>4.4&&w<6.1)y=ramp(a);
      return y===null?got:Math.max(got||0,y-G.hAt(x,z));
    };
  }
}
function parkCars13(){
  const cars=window.CampusCars,fleet=window.FleetSpawn,sh=window.Roads?.surfaceH;
  if(!cars?.place||!fleet?.parkedModel||!sh)return false;
  // 보도에 이미 서 있는 가로수와 가로등 자리는 비운다
  const taken=[],stack=G.scene.children.slice();
  while(stack.length){
    const o=stack.pop();stack.push(...o.children);
    if(!o.isInstancedMesh||!o.count||o.userData.gwGrass)continue;
    // Only inspect occupied positions. Keep a folded matrix recoverable.
    const a=o.instanceMatrix,m=window.MemDiet?.batchView?.(a)??a.array,e=o.matrixWorld.elements;
    for(let j=0;j<o.count*16;j+=16){const x=m[j+12]+e[12],z=m[j+14]+e[14];if((m[j]||m[j+5])&&x>205&&x<305&&z>270&&z<346)taken.push([x,z]);}
  }
  const poses=[];
  PARK13.forEach((q,row)=>{
    const {tx,tz,at}=lane13(q),count=Math.floor((q.s[1]-q.s[0])/6);
    for(let i=0;i<count;i++){
      if(hash(i,row,71)>.74||row&&Math.abs(q.s[0]+3.1+i*6-32)<8.6)continue;// 뒤 현관 계단과 경사로 앞은 비운다
      const c=at(q.s[0]+3.1+i*6,q.at);
      if(taken.some(t=>Math.abs((t[0]-c[0])*tx+(t[1]-c[1])*tz)<2.9&&Math.abs((t[1]-c[1])*tx-(t[0]-c[0])*tz)<1.35)||G.buildingAt?.(...c,.9))continue;
      // CampusCars assigns the parked model from the station coordinates.
      const [x,z]=c;
      poses.push({x,z,y:sh(x,z)+.05,ry:Math.atan2(tx,tz)+(hash(i,row,5)<.2?Math.PI:0),rx:0,rz:0});
    }
  });
  if(poses.length)cars.place(G.scene,poses,!MOBILE,MOBILE?170:240);
  API.stats.cars13=poses.length;return true;
}

function* build(at){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,roughness:1,metalness:1,roughnessMap:at.rmt,metalnessMap:at.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:at.emi,emissiveIntensity:0,envMapIntensity:0.9});
  if(env())MF.envMap=env();
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=em;MF.needsUpdate=true;}});
  if(window.NightLights){try{NightLights.patch(MF,{kind:"general",world:{w:BAY,h:3.8,y0:0},base:1,seed:1600});}catch(e){}}
  if(window.WallWear){
    const K=WallWear.K,cls=[];
    for(const id of [TL.HUM,TL.RED])cls[id]=K.BRICK;
    cls[TL.TAN]=[K.BRICK,.22,.068];for(const id of [TL.BROWN,TL.CLAY,TL.RUST])cls[id]=[K.BRICK,.226,.075];
    for(const id of [TL.PUNCH,TL.PANEL,TL.BEIGE,TL.STONE,TL.CLAD,TL.SAND])cls[id]=K.STONE;
    for(const id of [TL.HUMG,TL.RIB,TL.FIN,TL.GLASS,TL.JAHA])cls[id]=K.PAINT;
    for(const id of [TL.TRIM,TL.MEMBERS])cls[id]=WallWear.part(K.PAINT);
    for(const id of [TL.METAL,TL.STRIPE,TL.ORANGE])cls[id]=K.METAL;
    WallWear.patch(MF,{name:"humsoc",cells:[4,NR],size:[BAY,3.8],inset:[.004,.004],cls});
  }
  const built={};const meshes=[],lods=[];let tris=0,farTris=0,extraDetail=0;
  // A bridge only needs the other footprint and its floor level. Collect
  // those first so we never keep an entire district of JS vertex lists.
  let sites=0;
  for(const dong in CFG){
    if(sites++%4===0)yield;
    if(dong==="72"&&window.LawLib&&!LawLib.off)continue;const b=dong[0]==="@"?G.B.find(o=>o.name===dong.slice(1)):(G.BYDONG&&G.BYDONG.get(dong));if(!b||(dong[0]!=="@"&&b.dong!==dong)){API.stats["miss_"+dong]=1;continue;}
    const c={...CFG[dong],id:dong};const P0=dong==="7"?sevenClassrooms(clean(b.p)):clean(b.p);if(P0.length<3)continue;
    // The shared bounding box and grid still cover each inset ground-floor polygon.
    if(dong==="7")b.p=P0;
    const [gmin,gmax]=gRange(P0);const Y0=(c.ty==="jaha"?gh(...P0[0]):c.ty==="dongwon"||c.ty==="stone"||c.ty==="punch"?gmin:gmax)+0.1;
    built[dong]={b,P:P0,c,Y0,gmin};
  }
  let nBr=0;
  const links=[["1","2",2,1],["2","3",1,1],["2","3",3,3],["2","3",4,4],["3","4",2,2],["3","5",4,3,true],["5","6",3,2],["6","7",3,3],["6","7",4,4]];
  for(const dong in built){
    yield;
    const site=built[dong],{b,P:P0,c,Y0,gmin}=site;
    const A=shellLists(dong,c.ty);A.windowJobs=[];
    let parts=[[P0,c]];
    if(c.annex){
      const {west,east,hall}=businessWings(b.p);
      parts=[[east,c],[west,{...c,...c.annex,annex:null}],[hall,{...c,nf:2,ty:"hall",annex:null}]];
      b.walkThrough=(x,z)=>!pip(x,z,west)&&!pip(x,z,east)&&!pip(x,z,hall);
    }
    let top=-1e9,fmin=0,nw=0;const info=[];
    for(const [P,cc] of parts){const r=cc.ty==="dongwon"?dongwonHall(A,P,cc,Y0):mass(A,P,cc,Y0,gmin);top=Math.max(top,r.top);fmin=Math.min(fmin,r.FMIN);nw+=r.nw;info.push({P,c:cc,YT:r.YT});}
    site.A=A;site.parts=info;
    const management=info.find(part=>part.c.ty==="mgmt");
    if(management){b.wings=[{dong:"59-1",name:"경영연구소·산학협동관",p:management.P,top:management.YT}];businessCourt(A,b);}
    if(c.floorSource)b.floorSource=c.floorSource;
    b.fl=c.usableFloors||c.nf;b.h=c.ty==="ribbon"?window.CampusRegister?.[dong]?.height??17.25:c.nf*c.fh+1;b.ground=gmin;b.top=top;b.H=top-gmin;if(b.labelS)b.labelS.position.y=top+5;
    API.stats[dong]={nf:c.nf,Y0:+Y0.toFixed(1),lower:-fmin,walls:nw};
    yield;
    /* 특징 부품 */
    if(dong==="15")woocheonCourt(built["15"].A,built["15"].b);
    if(dong==="2")entrance250(built["2"]);
    // 정치외교학부 2026년 1월 15일 공지의 B동 후면 항공사진. 83동 쪽 직선 구간에는
    // 옥상 태양광 패널이 평행하게 놓이고 남쪽 끝 2층 문 앞에는 짧은 덮개가 붙는다.
    // https://psir.snu.ac.kr/event/B260115025334
    if(dong==="16"){
      const B=built["16"],edge=longest(B.P),n=outN(edge.a,edge.c,B.P);
      const ux=Math.cos(edge.ry),uz=Math.sin(edge.ry);
      const at=(u,v)=>[edge.a[0]+ux*u+n[0]*v,edge.a[1]+uz*u+n[1]*v];
      const roofY=B.parts[0].YT+0.45,center=inner(B.P);
      const front=edgeFrame(B.P,edge.a,edge.c);
      const endU=edge.a[1]>edge.c[1]?4.7:edge.L-4.7;
      const accessBase=B.parts[0].YT+.19;
      boxT(B.A,at(endU,-2.25),accessBase,8.3,2.98,4.22,edge.ry,TL.CLAD,TRM(TR.ROOF),.96);
      boxT(B.A,at(endU,-2.25),accessBase+2.98,8.5,.15,4.43,edge.ry,TRM(TR.WHITE),TRM(TR.ROOF),.95);
      const doorU=endU+(front.n[1]*ux-front.n[0]*uz)*2.57;
      boxT(B.A,at(doorU,-.10),accessBase,1.02,1.97,.10,edge.ry,TRM(TR.METAL),TRM(TR.METAL),.85);
      boxT(B.A,at(doorU,.31),accessBase+2.06,1.58,.12,.95,edge.ry,TRM(TR.ROOF),TRM(TR.METAL),.92);
      B.accessRoom={front,u:endU,base:accessBase};
      if(!window.RoofKit?.own("16"))for(let u=5;u<edge.L-4;u+=5.4){// kit-roof.js 가 태양광을 놓는다
        if(Math.abs(u-endU)<5.7)continue;
        for(let col=0;col<4;col++){
          const v=-4-col*2.8,point=at(u,v);
          const corners=[at(u-1.5,v-1.3),at(u+1.5,v-1.3),at(u+1.5,v+1.3),at(u-1.5,v+1.3)];
          if(!corners.every(p=>pip(...p,B.P))||Math.hypot(point[0]-center[0],point[1]-center[1])<7)continue;
          boxT(B.A,point,roofY,3.1,0.14,2.72,edge.ry,TRM(TR.METAL),TRM(TR.WHITE),0.89);
          for(const half of [-0.75,0.75]){
            const V=(du,dv,x,z)=>{
              const p=at(u+half+du,v+dv);
              return [p[0],roofY+0.16,p[1],0,1,0,...trimUV(TR.METAL,x,z),0.83];
            };
            quad(B.A,V(-0.72,-1.29,0,0),V(0.72,-1.29,1,0),V(0.72,1.29,1,1),V(-0.72,1.29,0,1));
          }
        }
      }
      const southEnd=edge.a[1]>edge.c[1]?3:edge.L-3;
      const canopy=at(southEnd,1.1);
      boxT(B.A,canopy,gh(...canopy)+3.0,5.6,0.20,2.35,edge.ry,TRM(TR.METAL),TRM(TR.ROOF),0.94);
    }
    // 83동: 곡면 금속 정면 앞 높은 흰 원기둥 둘과 그 위 처마(사진 118)
    if(dong==="83"){const B=built["83"];let be=null;for(let i=0;i<B.P.length;i++){const a=B.P[i],c=B.P[(i+1)%B.P.length];const n=outN(a,c,B.P),L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>5&&(!be||n[0]>be.n[0]))be={a,c,n,L};}
      if(be){const ry=Math.atan2(be.c[1]-be.a[1],be.c[0]-be.a[0]),yt=B.Y0+2*B.c.fh;const m=[(be.a[0]+be.c[0])/2,(be.a[1]+be.c[1])/2];
        for(const t of [-0.32,0.32]){const p=[m[0]+(be.c[0]-be.a[0])*t+be.n[0]*4.5,m[1]+(be.c[1]-be.a[1])*t+be.n[1]*4.5];const g0=gh(p[0],p[1])-0.3;
          const N=8;for(let i=0;i<N;i++){const a0=i/N*6.283,a1=(i+1)/N*6.283,am=(a0+a1)/2,r=0.55;const q0=[p[0]+Math.cos(a0)*r,p[1]+Math.sin(a0)*r],q1=[p[0]+Math.cos(a1)*r,p[1]+Math.sin(a1)*r];
            const V=(q,y,fu,fv)=>{const tt=trimUV(TR.WHITE,fu,fv);return [q[0],y,q[1],Math.cos(am),0,Math.sin(am),tt[0],tt[1],0.98];};quad(B.A,V(q0,g0,0,0),V(q1,g0,1,0),V(q1,yt,1,1),V(q0,yt,0,1));}}
        boxT(B.A,[m[0]+be.n[0]*2.6,m[1]+be.n[1]*2.6],yt,be.L+3,0.7,6.2,ry,TRM(TR.METAL),TRM(TR.ROOF),1);}}
    // 서울대뉴스가 기록한 연결층. 두 건물 외벽 사이에 틈이 있는 경우만 연결부를 그린다.
    for(const [from,to,floorA,floorB,open] of links){
      if(from!==dong)continue;
      const a=built[from],b=built[to];
      if(!a||!b)continue;
      // At a projecting corner the nearest OSM vertex can fall at the end of a wall.
      // Set bridge mouths within the facing bays. Touching wings share the internal connection.
      const anchors={"1-2":[[143.8,190.31],[144.7,188.02]],"6-7":[[319.90,159.47],[316.44,164.70]],"2-3":[[201.6,179.9],[207.7,169.7]],"3-4":[[214.7,137.4],[210.8,134.9]],"3-5":[[223.5,162.7],[236.9,170.8]]};
      const known=anchors[from+"-"+to],nr=known?{a:known[0],b:known[1],d:Math.hypot(known[0][0]-known[1][0],known[0][1]-known[1][1])}:nearest(a.P,b.P);
      if(nr.d<0.6||nr.d>32)continue;
      bridge(a.A,nr.a,nr.b,a.Y0+(floorA-1)*a.c.fh,3.5,open,b.Y0+(floorB-1)*b.c.fh,from==="6"&&to==="7");
      nBr++;
    }
    // 59-1 ↔ 58동 신관 구름다리(2, 3층)
    const b58=G.BYDONG&&G.BYDONG.get("58");if(dong==="59"&&b58){const W=built["59"].parts[1]?built["59"].parts[1].P:built["59"].P;const nr=nearest(W,clean(b58.p));
      if(nr.d>1&&nr.d<30){bridge(built["59"].A,nr.a,nr.b,built["59"].Y0+built["59"].c.fh,2*3.8);nBr++;API.stats.skybridge=+nr.d.toFixed(1);}}
    if(dong==="16-1")tint(built["16-1"].A,(...q)=>WHITE_TRIM(...q)||LIGHT_MEMBER(...q),[.80,.78,.735]);
    if(dong==="16")tint(built["16"].A,(c,r,u,v)=>c===3&&r===5||WHITE_TRIM(c,r,u,v)||LIGHT_MEMBER(c,r,u,v),[1.22,1.26,1.38]);// 새로 칠한 밝은 회색 벽
    yield;
    const permanent=A.ix.length;
    site.prepared={geo:toGeo(A),jobs:A.windowJobs,permanent};
    site.A=null;
  }
  // Keep the same handoff order. Every roof height is available before the
  // first replacement mesh is passed to the renderer.
  for(const d in built){
    yield;
    const B=built[d],{geo,jobs,permanent}=B.prepared;
    B.prepared=null;
    if(!meshes.length){
      // Keep the old facade on the live building mesh while its replacement
      // program links. Every district facade uses this material and vertex layout.
      const replacement=new T.Mesh(geo,MF);
      replacement.castShadow=replacement.receiveShadow=true;
      yield replacement;
    }
    const m=useMesh(B.b,geo,[MF]);meshes.push(m);
    if(B.c.cafe&&window.WoodlandTrees){
      const shrubs=WoodlandTrees.instances("broad",B.c.cafe.plantings);
      shrubs.name="jahayeon-cafe-planters";m.add(shrubs);
    }
    const radius=Math.hypot(B.b.bb[2]-B.b.bb[0],B.b.bb[3]-B.b.bb[1])/2;
    const distance=()=>Math.hypot(G.camera.position.x-B.b.c[0],G.camera.position.z-B.b.c[1])-radius;
    function* closeWindows(){
      const A=FacadeOpening.windowBatch?.(geo)||Acc();
      for(const job of jobs){
        const {pa,e,w,h,y0,light,g,frame,reveal,sill,settings}=job;
        const {face}=localBay(A,pa,e,y0,w,h,light);
        FacadeOpening.write((part,points,n)=>{
          if(part==="glass")face(points,n,g,1.04,true);
          else face(points,n,part==="reveal"?reveal:part==="sill"?sill:frame,part==="reveal"?(n[1]<0?.61:.80):1);
        },settings);
        yield;
      }
      jobs.length=0;
      if(A.geometry)return yield* A.geometry();
      return toGeo(A);
    }
    const farCount=geo.index.count/3;
    const update=jobs.length?FacadeOpening.streamFacade(B.b,geo,permanent,MOBILE?74:124,distance,closeWindows,
      count=>{extraDetail+=count-farCount;API.stats.tris=tris+extraDetail;}):null;
    lods.push({b:B.b,distance,update});
    tris+=farCount;farTris+=farCount;
  }
  yield;
  API.stats.bridges=nBr;

  /* ───────── 해방터(인문대 동 사이 포장 광장, 게시판), 아방궁(퍼걸러 쉼터) ───────── */
  const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  const isSidewalk=(x,z)=>window.Roads?.isSidewalk?.(x,z);
  const bAt=(x,z,p)=>!!(G.buildingAt&&G.buildingAt(x,z,p||0));
  const WAT=(G.D.a||[]).filter(a=>a.t==="water"),jaha=WAT.find(a=>a.n==="자하연")?.p;
  const water=WAT.map(({p})=>{
    const bb=[Infinity,Infinity,-Infinity,-Infinity];
    for(const [x,z] of p){
      bb[0]=Math.min(bb[0],x);bb[1]=Math.min(bb[1],z);
      bb[2]=Math.max(bb[2],x);bb[3]=Math.max(bb[3],z);
    }
    return {p,bb};
  });
  const outside=(bb,x,z,pad)=>x<bb[0]-pad||x>bb[2]+pad||z<bb[1]-pad||z>bb[3]+pad;
  const wet=(x,z)=>water.some(({p,bb})=>!outside(bb,x,z,2.5)&&(pip(x,z,p)||polyDist(x,z,p)<2.5));
  function clearance(x,z,limit){
    let d=limit;
    for(const b of G.B){
      if(outside(b.bb,x,z,d)||Math.abs(b.c[0]-x)>140||Math.abs(b.c[1]-z)>140)continue;
      if(pip(x,z,b.p))return 0;
      d=Math.min(d,polyDist(x,z,b.p));
    }
    return d;
  }
  const X=Acc();
  // 해방터 자리: 2, 3, 5, 7, 8동 사이에서 건물과 가장 먼 점(추정)
  const roadD=(x,z,R)=>{for(let r=2;r<=R;r+=2)for(let a=0;a<6.28;a+=0.52)if(isRoad(x+Math.cos(a)*r,z+Math.sin(a)*r))return r;return R+2;};
  let hb=null;
  const roadRadius=16;
  plazaSearch: for(let x=196;x<=262;x+=2){
    yield;
    for(let z=160;z<=222;z+=2){
      if(isRoad(x,z)||isSidewalk(x,z)||wet(x,z))continue;
      // The road probe caps the score at roadRadius+2. Equal scores keep the first point.
      const wall=clearance(x,z,roadRadius+2);
      if(hb&&wall<=hb.d)continue;
      const d=Math.min(wall,roadD(x,z,roadRadius));
      if(!hb||d>hb.d)hb={x,z,d};
      if(hb.d===roadRadius+2)break plazaSearch;
    }
  }
  let nPave=0,nBoard=0;
  if(hb&&hb.d>6){const Rr=Math.min(22,hb.d+6),cell=2;
    // 가운데에서 차도, 인도, 건물에 막히지 않고 이어지는 칸만(길 건너편으로 번지지 않게)
    const ok=(x,z)=>Math.hypot(x+1-hb.x,z+1-hb.z)<=Rr&&!bAt(x+1,z+1,0.6)&&!isRoad(x+1,z+1)&&!isSidewalk(x+1,z+1)&&!wet(x+1,z+1)&&!isRoad(x+1+1.5,z+1)&&!isRoad(x+1-1.5,z+1)&&!isRoad(x+1,z+1+1.5)&&!isRoad(x+1,z+1-1.5);
    const k0=[Math.round(hb.x/cell)*cell-1,Math.round(hb.z/cell)*cell-1],seen=new Set([k0.join()]),Qf=[k0],cells=[];
    let visited=0;
    while(Qf.length){
      if(visited++%16===0)yield;
      const [x,z]=Qf.pop();if(!ok(x,z))continue;cells.push([x,z]);
      for(const [dx,dz] of [[cell,0],[-cell,0],[0,cell],[0,-cell]]){const q=[x+dx,z+dz],kk=q.join();if(!seen.has(kk)){seen.add(kk);Qf.push(q);}}
    }
    for(const [x,z] of cells){
      if(nPave%16===0)yield;
      const xc=x+1,zc=z+1;
      const u=Math.round((xc-hb.x)/cell),v=Math.round((zc-hb.z)/cell);const red=((u+v)%6+6)%6===0||((u-v)%6+6)%6===0;const r=red?TR.PAVR:TR.PAVG;
      const C=[[x,z],[x+cell,z],[x+cell,z+cell],[x,z+cell]].map((p,i)=>{const t=trimUV(r,i===1||i===2?1:0,i>=2?1:0);return [p[0],gh(p[0],p[1])+0.07,p[1],0,1,0,t[0],t[1],1];});quad(X,C[0],C[1],C[2],C[3]);nPave++;}
    // 게시판 셋: 광장 가장자리, 가운데를 보게
    for(let k=0;k<3;k++){const a=-0.9+k*0.55,d=Rr-3;const p=[hb.x+Math.cos(a)*d,hb.z+Math.sin(a)*d];if(bAt(p[0],p[1],1.5)||isRoad(p[0],p[1]))continue;const ry=a+Math.PI/2,y=gh(p[0],p[1]);
      boxT(X,p,y+0.7,3.0,1.6,0.12,ry,TRM(TR.BOARD),TRM(TR.METAL),1);boxT(X,p,y+2.3,3.2,0.12,0.4,ry,TRM(TR.METAL),TRM(TR.METAL),1);
      for(const s of [-1.45,1.45])boxT(X,[p[0]+Math.cos(ry)*s,p[1]+Math.sin(ry)*s],y-0.2,0.1,2.6,0.1,ry,TRM(TR.METAL),TRM(TR.METAL),0.9);nBoard++;}
    // 해방터 중앙 석조 원형(팔각) 화단 단 + 4면 목재 벤치 쉼터 (보행로 난간 바깥 열린 광장, 추가 그리기 호출 0)
    {const hx=hb.x-4.2,hz=hb.z+2.2,cy=gh(hx,hz);
      if(!bAt(hx,hz,3.2)&&!isRoad(hx,hz)){
        const corners=[-2.2,2.2].flatMap(dx=>[-2.2,2.2].map(dz=>gh(hx+dx,hz+dz)));
        const bottom=Math.min(...corners)-0.12,top=Math.max(cy+0.48,Math.max(...corners)+0.14);
        boxT(X,[hx,hz],bottom,4.4,top-bottom,4.4,0,TRM(TR.WHITE),TRM(TR.PAVG),0.96);
        boxT(X,[hx,hz],top,3.2,0.34,3.2,Math.PI/4,TRM(TR.BRICK),TRM(TR.PAVR),0.95);
        for(const [dx,dz,ry] of [[0,2.55,0],[0,-2.55,0],[2.55,0,Math.PI/2],[-2.55,0,Math.PI/2]]){
          const bx=hx+dx,bz=hz+dz,by=gh(bx,bz);
          boxT(X,[bx,bz],by+0.4,2.8,0.08,0.52,ry,TRM(TR.WOOD),TRM(TR.WOOD),1);
          for(const s of [-1.05,1.05]){
            const leg=[bx+Math.cos(ry)*s,bz+Math.sin(ry)*s],base=gh(...leg)-0.1;
            boxT(X,leg,base,0.1,by+0.4-base,0.44,ry,TRM(TR.METAL),TRM(TR.METAL),0.9);
          }}}}
    API.stats.haebang={x:hb.x,z:hb.z,r:Rr,cells:nPave,boards:nBoard};}
  // 아방궁: 자하연 북동쪽 물가 빈터(추정), 붉은 벽돌 기둥 넷과 짙은 금속 보, 반투명 지붕 판
  let ab=null;const JA=jaha?[jaha.reduce((s,q)=>s+q[0],0)/jaha.length,jaha.reduce((s,q)=>s+q[1],0)/jaha.length]:[97,151];
  for(let a=-1.4;a<=1.4;a+=0.1){
    yield;
    for(let r=26;r<=44;r+=2){
      const s=Math.abs(r-30)+Math.abs(a)*4;
      if(ab&&s>=ab.s)continue;
      const x=JA[0]+Math.cos(a)*r,z=JA[1]+Math.sin(a)*r;
      if(isRoad(x,z)||isSidewalk(x,z)||wet(x,z)||clearance(x,z,7)<=6)continue;
      ab={x,z,s,ry:a};
    }
  }
  if(ab){const y=gh(ab.x,ab.z),ry=ab.ry,cs=Math.cos(ry),sn=Math.sin(ry);const P=(u,v)=>[ab.x+u*cs-v*sn,ab.z+u*sn+v*cs];
    for(const [u,v] of [[-2.2,-3.2],[2.2,-3.2],[-2.2,3.2],[2.2,3.2]]){const p=P(u,v);const g0=gh(p[0],p[1])-0.3;boxT(X,p,g0,0.6,y+2.9-g0,0.6,ry,TRM(TR.BRICK),TRM(TR.WHITE),1);}
    for(const u of [-2.2,2.2])boxT(X,P(u,0),y+2.9,0.25,0.35,7.4,ry,TRM(TR.METAL),TRM(TR.METAL),1);
    for(let v=-3.4;v<=3.41;v+=0.85)boxT(X,P(0,v),y+3.25,5.4,0.12,0.12,ry,TRM(TR.METAL),TRM(TR.METAL),1);
    boxT(X,P(0,0),y+3.37,5.6,0.05,7.6,ry,TL.GLASS,TRM(TR.ROOF),1);
    for(const v of [-1.5,1.5]){const p=P(0,v);const g0=gh(p[0],p[1]);boxT(X,p,g0+0.42,1.8,0.08,0.45,ry,TRM(TR.WOOD),TRM(TR.WOOD),1);for(const s of [-0.7,0.7])boxT(X,P(s,v),g0,0.08,0.42,0.4,ry,TRM(TR.METAL),TRM(TR.METAL),0.9);}
    API.stats.abang={x:+ab.x.toFixed(1),z:+ab.z.toFixed(1)};}
  if(QS.get("hsdeck")!=="0"){yield;deckWalk(X);parkingStrips(X);rearPorch13(X);yield;}
  let extra=null;if(X.p.length){extra=new T.Mesh(toGeo(X),MF);extra.name="humsoc-extra";extra.receiveShadow=true;extra.castShadow=true;tris+=X.ix.length/3;farTris+=X.ix.length/3;}

  /* 매 0.3초: 밤 창, 먼 거리에서만 광장 숨김 */
  // Humanities notice 3823: construction/road closure on the 7–9 side starts 25 April 2026.
  // The alignment is inferred from the two footprints. No as-built fence elevations are available.
  const fenceAcc=Acc(),works=built["7"];
  let fence=null;
  if(works){
    const run=[[289.1,232.0],[329.8,164.5]],dx=run[1][0]-run[0][0],dz=run[1][1]-run[0][1];
    const length=Math.hypot(dx,dz),angle=Math.atan2(dz,dx),count=Math.ceil(length/2.5);
    for(let i=0;i<count;i++){
      if(i%8===0)yield;
      const u=(i+.5)/count,q=[run[0][0]+dx*u,run[0][1]+dz*u],y=gh(...q);
      boxT(fenceAcc,q,y-.13,length/count+.025,2.17,.085,angle,TRM(TR.WHITE),TRM(TR.METAL),.81);
      const joint=[run[0][0]+dx*i/count,run[0][1]+dz*i/count];
      boxT(fenceAcc,joint,gh(...joint)-.14,.065,2.24,.14,angle,TRM(TR.METAL),TRM(TR.METAL),1);
    }
    fence=new T.Mesh(toGeo(fenceAcc),MF);fence.name="humanities-7-works";fence.receiveShadow=true;
    fence.visible=false;
  }
  const inscriptions=yield* addWallLettering(built);
  const inscriptionMeshes=Object.values(inscriptions);
  if(extra)G.scene.add(extra);
  if(fence)G.scene.add(fence);
  const NEAR=MOBILE?450:700;
  const tick=()=>{try{MF.emissiveIntensity=nightK()*1.15;
      const camera=G.camera.position;
      for(const lod of lods){
        if(lod.b.ch)continue;
        const dist=lod.distance();
        lod.update?.();
        const sign=inscriptions[lod.b.dong||(lod.b.name==="자하연식당"?"109":"")];
        if(sign)sign.visible=dist<100;
      }
      if(extra&&hb){const c=G.camera.position;extra.visible=Math.hypot(c.x-hb.x,c.z-hb.z)<NEAR+200;}
      if(fence){
        const day=G.dayIdx(),near=Math.hypot(camera.x-310,camera.z-196)<NEAR;
        fence.visible=day>=54&&day<=485&&near&&!works.b.ch;
        API.stats.workFence=fence.visible;
      }
      API.stats.draws=meshes.filter(m=>m.visible).length+inscriptionMeshes.filter(m=>m.visible&&m.parent.visible).length+(extra&&extra.visible?1:0)+(fence&&fence.visible?1:0);}catch(err){}};
  setInterval(tick,300);tick();
  if(QS.get("hsdeck")!=="0"){let tries=0;const later=()=>{try{if(!parkCars13()&&tries++<60)setTimeout(later,1500);}catch(e){console.warn("[HUMSOC] cars",e);}};setTimeout(later,MOBILE?6000:3000);}
  API.material=MF;API.extra=extra;API.built=Object.keys(built);API.stats.openings=openingCount;API.stats.farTris=Math.round(farTris);API.stats.tris=Math.round(tris+extraDetail);API.stats.tex=at.map.image.width;
  API.ready=true;console.log("[HUMSOC]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&g.BYDONG){G=g;
    function fail(e){console.warn("[HUMSOC]",e);API.error=String(e&&e.stack||e);API.ready=true;}
    function queueBuildings(at){
      const parts=build(at);
      let waiting=false;
      function step(deadline){
        if(waiting)return false;
        try{
          do{
            const {value:replacement,done}=parts.next();
            if(done)return true;
            if(replacement&&deadline!==Infinity){
              waiting=window.Render?.prepareDetail?.(replacement,{keepVisible:true,onReady(){waiting=false;}});
              if(waiting)return false;
            }
          }while(performance.now()<deadline);
          return false;
        }
        catch(e){fail(e);return true;}
      }
      if(window.BuildQueue?.slices)BuildQueue.slices("HUMSOC-exteriors",step);else step(Infinity);
    }
    const load=()=>loadAtlas().then(queueBuildings).catch(fail);
    const go=window.BuildQueue?BuildQueue.wrap("HUMSOC",load,{dong:"58"}):load;
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();

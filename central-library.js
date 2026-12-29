/* 중앙도서관 본관(62동)과 관정관(62-1동). ?clib=0이면 buildings.js의 기본 모형을 쓴다.
   기존 b.mesh와 상호작용을 유지한다. 두 동은 한 재질과 저마다의 원근 메시를 사용한다.
   - 서울대학교 도서관 친구들 https://friends.snu.ac.kr/?page_id=25
     본관의 2.44×1.95m 루버, 패독 단면도와 관정관의 1.25m 모듈을 참조했다.
   - 포스코 뉴스룸, 스틸로 만들어낸 반짝이는 도서관, 서울대학교 관정관
     장변 165m, 폭 30m, 6~8층의 112.5m 트러스, 16도 접힌 금속판과 유리.
   본관 통로, 관정관 포털, 도라지는 아래의 보행면과 건물 판정을 함께 사용한다.
   앞 광장은 landmarks.js, 두 대계단은 lib-stairs.js가 맡는다.
   출처와 배치 기록은 project/memory/gwanak-buildings.md, 치수와 접지 검사는 tests/library-scale.cjs 참조.
   API: window.CentralLib = {ready, off, stats, frame, tunnel, doraji, ginkgo, walkTop(x,z), S()} */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.CentralLib={ready:false,off:QS.get("clib")==="0",stats:{}};
if(API.off)return;
// 관정관 남동쪽 화단과 보행로. 카카오 로드뷰 2026-07(1212805280, 1212805286): 주차 칸 뒤로 바위 두른 관목 화단이
// 거의 평평하게 11m 이어지고, 50cm 높은 포장 보행로 안쪽에 유리 난간이 서서 그 너머로 하늘이 보인다. 고도 자료(16m 칸)는
// 여기를 건물 쪽으로 6m 꺼지는 비탈로 뭉갠다. 보행로 높이는 사진에서 잰 추정. 양 끝은 계단 높이로 내려간다.
const TERRACE={o:[74.4,377.7],u:[.728753,-.684777],n:[.684777,.728753],rise:.5};
TERRACE.at=(u,v)=>[TERRACE.o[0]+TERRACE.u[0]*u+TERRACE.n[0]*v,TERRACE.o[1]+TERRACE.u[1]*u+TERRACE.n[1]*v];
API.terrace=TERRACE;
(window.RoadSmoothPads=window.RoadSmoothPads||[]).push({name:"kwanjeong-terrace",edge:3,level:126,
  poly:[TERRACE.at(18,13.6),TERRACE.at(116,13.6),TERRACE.at(116,31),TERRACE.at(18,31)],
  levelFn:(x,z,level)=>{
    const h=window.__g?.hAt;if(!h)return level;
    const u=(x-TERRACE.o[0])*TERRACE.u[0]+(z-TERRACE.o[1])*TERRACE.u[1],v=(x-TERRACE.o[0])*TERRACE.n[0]+(z-TERRACE.o[1])*TERRACE.n[1];
    let lane=0;for(const d of [-8,0,8])lane+=h(...TERRACE.at(Math.max(18,Math.min(116,u+d)),40))/3;
    const s=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},w=s((u-14)/26)*s((122-u)/34),base=h(x,z);
    return base+(lane+TERRACE.rise*s((25.5-v)/4)-base)*w;
  }});
// Estimate the final few metres of the pedestrian approach from the
// existing plaza junction to gate 5. Append it only to the walking graph,
// before any characters are placed. Original OSM node indices stay stable.
API.entranceLink=roads=>{
  const path=roads.find(r=>r.t==="pedestrian"&&r.p.some(([x,z])=>x===44.1&&z===373.1));
  if(path)return {t:"footway",p:[[44.1,373.1],[46.84,382.33]]};
};

const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 2D 도우미 (buildings.js 와 같은 규약: area>0 이면 바깥 법선 = (dz,-dx)) ───────── */
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;};
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function edgeDist(x,z,p){let m=1e9;for(let i=0;i<p.length;i++)m=Math.min(m,segD(x,z,p[i],p[(i+1)%p.length]));return m;}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05)o.push(q);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.05)o.pop();return o;}
// d>0 안쪽, d<0 바깥쪽으로 옮긴 외곽선(마이터)
function offsetRaw(p,d){const s=Math.sign(area(p))||1,n=p.length,o=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1)||1,l2=Math.hypot(...e2)||1;
    const n1=[-e1[1]/l1*s,e1[0]/l1*s],n2=[-e2[1]/l2*s,e2[0]/l2*s];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=Math.hypot(...m);if(ml<1e-3)m=n1;else m=[m[0]/ml,m[1]/ml];
    const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(0.3,m[0]*n1[0]+m[1]*n1[1]),Math.abs(d)*2.5);o.push([b[0]+m[0]*k,b[1]+m[1]*k]);}return o;}
function inset(p,d){const o=offsetRaw(p,d);const s=Math.sign(area(p));for(const q of o)if(!pip(q[0],q[1],p)||edgeDist(q[0],q[1],p)<d*0.5)return null;
  if(Math.sign(area(o))!==s||Math.abs(area(o))<Math.abs(area(p))*0.3)return null;return o;}

/* ───────── 지오메트리 누적기: position, normal, fuv(벽 가로 m, 높이 m), ck(재질 종류) ───────── */
// The shell and distant panels are append-only, like the streamed street wall.
// Store each column in its final format. Old bundles use the flat-array path.
function Acc(capacity=1024){
  const column=FacadeOpening.pageColumns?.(false,capacity);
  return column?{p:column(Float32Array),n:column(Int8Array,x=>Math.round(127*x)),
    f:column(Float32Array),k:column(Uint8Array),indices:column(Uint32Array)}:{p:[],n:[],f:[],k:[],indices:[]};
}
function vertex(A,p,n,f,k){A.p.push(...p);A.n.push(...n);A.f.push(...f);A.k.push(k);}
function cross(a,b,c){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
}
function tri(A,P,N,F,k){
  if(!cross(...P).some(Boolean))return;
  const start=A.k.length;for(let i=0;i<3;i++)vertex(A,P[i],N,F[i],k);
  A.indices.push(start,start+1,start+2);
}
function face4(A,P,N,F,k){
  const first=cross(P[0],P[1],P[2]),second=cross(P[0],P[2],P[3]);
  const f=first.some(Boolean),s=second.some(Boolean);
  if(!f&&!s)return;
  const c=f?first:second,forward=c[0]*N[0]+c[1]*N[1]+c[2]*N[2]>=0;
  if(!f||!s){
    const corners=f?[0,1,2]:[0,2,3];
    if(!forward)corners.reverse();
    tri(A,corners.map(i=>P[i]),N,corners.map(i=>F[i]),k);return;
  }
  const i=A.k.length;for(let j=0;j<4;j++)vertex(A,P[j],N,F[j],k);
  if(forward)A.indices.push(i,i+1,i+2,i,i+2,i+3);else A.indices.push(i,i+2,i+1,i,i+3,i+2);
}
// 벽: a,c=[x,z], n=[nx,nz] 바깥 법선. 접선 (nz,-nx)을 따라 한 칸(pitch)씩 좌표가 1 증가한다.
function wall(A,a,c,ya0,yc0,ya1,yc1,n,k,fy,off,pitch=1){if(ya1-ya0<0.02&&yc1-yc0<0.02)return;const Tx=n[1],Tz=-n[0];off=off||0;const sa=(a[0]*Tx+a[1]*Tz+off)/pitch,sc=(c[0]*Tx+c[1]*Tz+off)/pitch;
  face4(A,[[a[0],ya0,a[1]],[c[0],yc0,c[1]],[c[0],yc1,c[1]],[a[0],ya1,a[1]]],[n[0],0,n[1]],[[sa,fy(ya0,ya0)],[sc,fy(yc0,yc0)],[sc,fy(yc1,yc0)],[sa,fy(ya1,ya0)]],k);}
// 땅에 닿는 벽: 지형을 따라가도록 최대 seg m 마다 나눈다(아래 = 지면 - 0.8, 사이에서 뜨지 않게)
function wallG(A,a,c,bot,top,n,k,fy,seg,off,pitch){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const m=Math.max(1,Math.ceil(L/(seg||5)));
  for(let i=0;i<m;i++){const t0=i/m,t1=(i+1)/m;const p0=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],p1=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
    wall(A,p0,p1,bot(p0[0],p0[1]),bot(p1[0],p1[1]),top(p0[0],p0[1]),top(p1[0],p1[1]),n,k,fy,off,pitch);}}
// 수평 면: contour [x,z][], holes, y(x,z) 함수 또는 수, up=true 면 위를 봄. fuv = (x, z)
function cap(A,contour,holes,y,up,k){const yF=typeof y==="function"?y:()=>y;const toV=p=>new T.Vector2(p[0],p[1]);let C=contour.map(toV);if(T.ShapeUtils.isClockWise(C))C.reverse();
  const Hs=(holes||[]).map(h=>{let v=h.map(toV);if(!T.ShapeUtils.isClockWise(v))v.reverse();return v;});
  const faces=T.ShapeUtils.triangulateShape(C,Hs);const all=C.concat(...Hs);const N=[0,up?1:-1,0];
  for(const f of faces){const a=all[f[0]],b=all[f[1]],c=all[f[2]];const P=v=>[v.x,yF(v.x,v.y),v.y],U=v=>[v.x,v.y];
    const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);
    if((cr>0)===up)tri(A,[P(a),P(b),P(c)],N,[U(a),U(b),U(c)],k);else tri(A,[P(a),P(c),P(b)],N,[U(a),U(c),U(b)],k);}}
// Paving, steps and the deck have texture coordinates and vertex colours.
// They do not share the wall material or its indexed format.
function detailLists(){
  const column=FacadeOpening.pageColumns?.(false,512);
  return column?{p:column(Float32Array),n:column(Float32Array),u:column(Float32Array),c:column(Float32Array)}:{p:[],n:[],u:[],c:[]};
}
function detailGeometry(a){
  const g=new T.BufferGeometry();
  for(const [name,values,width] of [["position",a.p,3],["normal",a.n,3],["uv",a.u,2],["color",a.c,3]]){
    const data=new Float32Array(values.length);
    if(values.move)values.move(data,0);else data.set(values);
    g.setAttribute(name,new T.BufferAttribute(data,width));
  }
  g.computeBoundingSphere();
  return g;
}
function toGeo(A,base,facade){
  const parts=facade?[A,facade]:[A],count=parts.reduce((sum,p)=>sum+p.k.length,0);
  const draw=parts.reduce((sum,p)=>sum+p.indices.length,0);
  const pos=new Float32Array(count*3),normal=new Int8Array(count*3),fuv=new Float32Array(count*2);
  const ck=new Uint8Array(count),indices=count>65535?new Uint32Array(draw):new Uint16Array(draw);
  let vertexOffset=0,indexOffset=0;
  for(const p of parts){
    const vertices=p.k.length,elements=p.indices.length;
    if(p.p.move){
      p.p.move(pos,vertexOffset*3);p.n.move(normal,vertexOffset*3);
      p.f.move(fuv,vertexOffset*2);p.k.move(ck,vertexOffset);
      p.indices.move(indices,indexOffset,vertexOffset);
    }else{
      pos.set(p.p,vertexOffset*3);fuv.set(p.f,vertexOffset*2);ck.set(p.k,vertexOffset);
      for(let i=0;i<p.n.length;i++)normal[vertexOffset*3+i]=Math.round(127*p.n[i]);
      for(let i=0;i<elements;i++)indices[indexOffset+i]=vertexOffset+p.indices[i];
    }
    vertexOffset+=vertices;indexOffset+=elements;
  }
  for(let i=1;i<pos.length;i+=3)pos[i]-=base;
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  g.setAttribute("normal",new T.BufferAttribute(normal,3,true));g.setAttribute("ck",new T.BufferAttribute(ck,1));
  g.setAttribute("fuv",new T.BufferAttribute(fuv,2));g.setAttribute("uv",g.getAttribute("fuv"));
  g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere();
  API.stats.tris=(API.stats.tris||0)+draw/3;return g;
}

/* ───────── 공유 재질: MeshStandard + 셰이더 무늬 (텍스처 0장) ─────────
   ck: 0 관정관 외벽(패널+파란 유리 픽셀), 1 짙은 유리층, 2 포털, 상자 밑면, 3 옥상, 4 두겁(샴페인 금속), 5 어두운 석재, 6 옥상 정원
       10 본관 창 띠(깊은 창 + 차양 띠), 11 세로 루버, 12 노출 콘크리트, 13 옥상, 14 필로티 안 유리벽, 15 회랑 천장
       18,19 관정관 금속판, 21 유리, 22 본관 차양 옆면, 23 창틀, 24 창유리, 25,26 기단, 27 세로 루버 뒤 유리
       33 본관 광장 쪽 외벽, 34 돌출된 창틀, 35 원경의 창 띠 */
// 서울대 중앙도서관 설계 자료(https://friends.snu.ac.kr/?page_id=25).
// 관정관의 1.25m 모듈을 반으로 접는다. 2.25m 패널 위아래의 잔여 높이는 끝 단에서 흡수한다.
const GW_WIDTH=1.25,GW_HEIGHT=2.25,GW_PANE=.4;
const WIN_W=2.44,WIN_H=1.95,WIN_DEPTH=.58,WIN_PITCH=2.62;
// Four rows face Acropolis. Projections estimated from the SNU Commons competition photograph.
const ACRO_ROWS=4,ACRO_LIP=.52,ACRO_BAND=.14;
function bayCount(length,louver){
  // 벽 길이는 OSM 그대로 두고 남는 폭을 콘크리트 벽에 분배한다. 2.62m 간격과 최소 두께 .12m는 사진 기반 추정. 옆면의 세로 루버는 별도 간격.
  return Math.max(1,louver?Math.round(length/1.24):Math.min(Math.round(length/WIN_PITCH),Math.floor(length/(WIN_W+.12))));
}
const U={uNight:{value:0},uBoxH:{value:27},uTop:{value:90},uFloor:{value:4.5}};
const GLSL_COMMON=`
uniform float uNight;uniform float uBoxH;uniform float uTop;uniform float uFloor;
varying vec2 vF;varying float vK;varying vec3 vWP;varying vec3 vWN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
// 밤 창 섞기(night-lights.js 와 같은 생각): 층마다 켜진 비율과 밝기, 주된 빛 색(전구색 50%, 주광 35%, 형광 연청 15%)이 다르고 창 넷 중 하나는 층 색과 다르다
float nlOcc(float fl){return mix(0.3,1.6,h21(vec2(fl*1.9,8.8)));}
vec3 nlW(vec2 id,float fl){float lvl=mix(0.6,1.15,h21(vec2(fl*0.73,4.1)));float pk=h21(vec2(fl,2.7));if(h21(id+vec2(8.3,1.9))<0.25)pk=h21(id+vec2(3.3,7.7));
  vec3 col=pk<0.5?vec3(1.0,0.80,0.56):pk<0.85?vec3(0.80,0.82,0.86):vec3(0.70,0.82,0.88);return col*lvl*(0.8+0.4*h21(id+vec2(5.1,0.3)));}

// One recess and glazing profile for the street mesh and the distant wall.
// The frame remains visible without aliasing a sub-pixel divider into a solid line.
// The gate looks into the actual 1F layout. Trace from the glass (in
// metres) to the first wall, floor or ceiling. No second scene or texture.
vec3 clLobby(vec2 p,vec2 dir,float blur) {
  vec2 span=vec2(dir.x<0.?p.x+2.85:7.45-p.x,dir.y<0.?p.y:3.82-p.y);
  vec2 t=span/max(abs(dir),vec2(.00001));
  float d=max(0.,min(21.02,min(t.x,t.y)));
  vec2 q=p+d*dir;
  float z=17.7-d,x=q.x,y=q.y;
  vec3 wall=vec3(.32,.28,.21),shade=vec3(.028,.026,.024);
  vec3 col=wall;
  float px=clamp(blur+.0016*d,.002,.18);
  if(t.y<t.x&&t.y<21.02){
    vec2 uv=vec2(x,z)/(dir.y>0.?vec2(1.25,1.66):vec2(.8,1.2));
    vec2 edge=abs(fract(uv)-.5);
    float lamp=length(edge);
    float seam=1.-smoothstep(.0,px,.5-max(edge.x,edge.y));
    if(dir.y>0.){
      col=vec3(.45,.412,.35)*(.85+.25*(1.-lamp));
      col+=vec3(2.,1.93,1.75)*(1.-smoothstep(.045,.046+px,lamp))*min(1.,.067/px);
    }else{
      col=vec3(.31,.268,.228)*(.91+.12*h21(floor(uv)));
      if(abs(x)<2.352&&d<1.86)col=shade;
    }
    col*=1.-seam*min(.36,.004/px);
    col*=.44+.56*smoothstep(.0,1.,min(min(7.45-x,x+2.85),21.02-d));
  }else{
    col*=.52+.48*smoothstep(.0,.85,min(y,3.82-y));
    if(y<.132)col=shade;
    if(t.x<21.02){
      col*=.77+.23*abs(sin(1.89*z));
      if(x<0.&&z<3.32)col=vec3(.105,.076,.047);
      // Framed landscape prints along the right wall.
      float offset=mod(z-2.48,2.64)-1.32;
      if(x>0.&&z>2.48&&z<15.68&&abs(offset)<.64&&abs(y-1.61)<.925){
        col=vec3(.4,.42,.386);
        if(abs(offset)>.608||abs(y-1.61)>.89)col=shade;
        else if(abs(offset)<.57&&y>.93&&y<1.98+.12*sin(offset*4.+floor(z/2.64)))col=vec3(.034,.097,.109);
      }
    }else if(abs(x-4.472)<1.91){
      col=vec3(.19,.094,.042);
      float u=abs(x-4.472);
      if(u<1.224&&y<2.59)col=u<1.11&&u>.02&&y<2.41?vec3(.14,.16,.17):shade;
    }else if(abs(x-.05)<1.5&&abs(y-2.48)<.343){
      col=shade;
      if(abs(y-2.46)<.04&&abs(x)<1.1)col=vec3(.75,.58,.32);
    }
  }
  // Reception desk at (-2.16, 8.92), including its top and inner edge.
  float frontX=p.x+6.49*dir.x;
  float hit=frontX> -1.5665||frontX< -2.7535?
    (clamp(frontX,-2.7535,-1.5665)-p.x)/(abs(dir.x)<.00001?.00001:dir.x):6.49;
  if(hit>=6.49&&hit<=min(d,11.07)&&p.y+dir.y*hit<.907){
    float height=p.y+dir.y*hit;
    col=height>.778?vec3(.71,.48,.23):vec3(.176,.088,.036)*(.68+.32*smoothstep(.0,.31,height));
  }else if(dir.y<0.){
    float top=(.907-p.y)/dir.y;
    if(top>=6.49&&top<=min(d,11.07)&&abs(p.x+dir.x*top+2.16)<.5935)col=vec3(.56,.37,.207);
  }
  return col;
}
// Acropolis elevation. F.x follows the bay count in both levels of detail.
// The joints and the darker underside of the sill survive without shadows.
vec3 clPanel(vec2 uv,float grain){
  float drop=uTop-uv.y;
  vec2 px=max(fwidth(uv),vec2(.001));
  float s=fract(uv.x),edge=min(s,1.-s);
  float joint=1.-smoothstep(.009-px.x*.45,.009+px.x*.45,edge);
  joint*=min(1.,.053/px.x);
  float stain=vn2(vec2(uv.x*6.,uv.y*.46));
  float strip=1.-smoothstep(.055,.16,edge);
  if(drop<1.11){
    return vec3(.255,.246,.235)*grain*(.73+.45*stain)*(1.-.35*joint-.13*strip);
  }
  float d=mod(drop-(uFloor+${WIN_H})*.5-${ACRO_BAND}+.002,uFloor);
  float rim=1.-smoothstep(.15,.55,d);
  float belt=1.-smoothstep(.018,.064+px.y,abs(d-1.61));
  vec3 base=vec3(.49,.474,.44)*grain*(.81+.27*stain);
  base*=.953+.094*h21(vec2(floor(uv.x),floor((drop+uFloor*.5)/uFloor)));
  return base*(1.-.39*joint-.145*strip-.18*belt)*(.98-.47*rim);
}
vec3 clGlazing(vec2 p,vec2 id,vec2 px,bool fin,out float glass){
  vec2 margins=.5-abs(p-.5);
  vec2 edge=smoothstep(vec2(.036,.045)-px*.5,vec2(.036,.045)+px*.5,margins);
  float rail=1.-smoothstep(.017-.5*px.x,.017+.5*px.x,abs(p.x-.5));
  glass=fin?1.:edge.x*edge.y*(1.-rail*min(1.,.06/px.x));
  vec3 tint=mix(vec3(.018,.05,.072),vec3(.064,.143,.189),h21(id));
  tint*=.38+.62*smoothstep(.04,.47,1.-p.y);
  tint*=.72+.28*smoothstep(.027,.28,min(p.x,1.-p.x));
  return mix(vec3(.024,.047,.047),tint,glass);
}
`;
const FRAG_MAIN=`
float clR=-1.0,clM=-1.0,clTilt=0.0;vec3 clE=vec3(0.0);
{
  vec2 F=vF;float k=vK+0.5;vec3 c=vec3(0.7);
  vec3 Vw=normalize(cameraPosition-vWP);vec3 Nw=normalize(vWN);vec3 Tw=normalize(vec3(Nw.z,0.0,-Nw.x)+1e-5);
  float vnn=max(dot(Vw,Nw),0.18),vt=dot(Vw,Tw),vy=Vw.y;
  float grain=0.9+0.1*vn2(F*vec2(1.7,1.3))+0.04*(h21(floor(F*24.0))-0.5);
  bool screen=k<1.0||(k>28.&&k<30.);
  if(screen||(k>=18.0&&k<22.0)){
    // 거리와 무관하게 같은 열과 반 단의 엇갈림, 같은 유리와 금속을 쓴다.
    float skin=k<28.?uBoxH:(k<29.?33.75:20.25);
    float rows=floor(skin/${GW_HEIGHT}+.5),odd=mod(floor(F.x),2.);
    float y=(F.y-.5*(skin-rows*${GW_HEIGHT}))/${GW_HEIGHT};
    vec2 grid=vec2(F.x,screen?clamp(y,0.,rows-.001)+odd*.5:F.y);
    vec2 id=floor(grid),d=.5-abs(fract(grid)-.5);
    bool pane=screen?id.y>=odd&&id.y<rows&&mod(id.y+rows+floor(id.x*.5),2.)>.5&&fract(grid.x)>${GW_PANE}:k>=21.;
    if(pane){
      c=mix(vec3(.38,.51,.62),vec3(.60,.71,.79),h21(id));
      clR=.23;clM=.22;if(screen)clTilt=.267;
      if(h21(id+3.)<.48)clE=vec3(.87,.76,.53)*uNight*.48;
    }else{
      bool gold=screen?fract(grid.x)<.5:k<19.;
      c=(gold?vec3(.55,.43,.285):vec3(.52,.41,.275))*(.90+.13*h21(id));
      clR=.49;clM=.28;
      if(screen)clTilt=gold?-.267:.267;
    }
    // Panel joints are narrower than one pixel on much of the mobile view.
    vec2 px=max(fwidth(F),vec2(.001));if(screen)px.y/=${GW_HEIGHT};
    vec2 seam=1.-smoothstep(vec2(0.),vec2(.012,.006)+px*.5,d);
    seam*=min(vec2(1.),vec2(.035,.018)/px);
    c*=1.-.53*max(seam.x,seam.y);
  }else if(k<2.0){
    // 짙은 유리층: 1.5m 멀리언, 4.5m 트랜섬
    float mx=fract(F.x/1.5),my=fract(F.y/4.5);
    c=vec3(0.07,0.10,0.12);clR=0.06;clM=0.7;
    if(mx<0.04||my<0.025){c=vec3(0.20,0.21,0.22);clR=0.4;clM=0.5;}
    else{vec2 wi=floor(vec2(F.x/1.5,F.y/4.5));if(h21(wi)<min(0.95,0.75*nlOcc(wi.y+20.0)))clE=nlW(wi,wi.y+20.0)*uNight*0.85;}
  }else if(k<3.0){
    // 포털 천장, 상자 밑면: 어두운 금속 천장 + 줄 조명
    // 로드뷰 2026-07: 검은 금속판이고 낮에는 조명 줄이 보이지 않는다. 조명은 밤에만 켠다.
    float lx=fract(F.x/3.0);c=vec3(.052,.052,.055)*(.85+.3*h21(floor(F/vec2(3.,1.2))))*grain;clR=.55;clM=.35;
    if(fract(F.y/1.2)<.02||lx<.012)c*=.5;
    if(lx<0.05)clE=vec3(1.0,0.92,0.75)*uNight;
  }else if(k<4.0){
    c=vec3(0.52,0.52,0.50)*grain;if(fract(F.x/6.0)<0.01||fract(F.y/6.0)<0.01)c*=0.8;clR=0.9;clM=0.0;
  }else if(k<5.0){
    c=vec3(0.74,0.65,0.48)*grain;clR=0.35;clM=0.6;
  }else if(k<6.0){
    // 짙은 회색 석재 기단(사진 lib-ref3): 1.8x0.9m 판석, 줄마다 반 장 엇갈림, 판마다 미세한 색차. 26m마다 유리 출입구(높이 3.2m)
    float ri=floor(F.y/0.9);float sx=F.x/1.8+0.5*mod(ri,2.0);float vv=h21(vec2(floor(sx),ri));
    c=vec3(0.29,0.29,0.30)*(0.9+0.18*vv)*grain;if(fract(F.y/0.9)<0.025||fract(sx)<0.012)c*=0.62;clR=0.5+0.15*vv;clM=0.05;
    float ex=fract((F.x+5.0)/26.0);
    if(F.y>0.15&&F.y<3.2&&ex<0.2){float gx=fract(F.x/1.3);c=vec3(0.08,0.10,0.11);clR=0.06;clM=0.7;
      if(gx<0.04||F.y>3.05||abs(F.y-2.35)<0.03){c=vec3(0.18,0.18,0.19);clR=0.4;}else clE=vec3(1.0,0.88,0.66)*(0.12+0.8*uNight);}
  }else if(k<7.0){
    // 본관 옥상. F는 관정관 장변을 따른 좌표(m). 선형 색공간에서
    // 회색 화강석과 잔디를 구분하고 멀리서는 이음새를 평균으로 보낸다.
    vec2 px=max(fwidth(F),vec2(.001));
    if(F.y<15.4||F.y>=27.2){
      vec2 plank=vec2(F.x/.17,F.y/3.4);
      plank.y+=.5*mod(floor(plank.x),2.);
      c=vec3(.238,.122,.06)*(.79+.31*h21(floor(plank)))*grain;
      float edge=min(fract(plank.x),1.-fract(plank.x))*.17;
      float gap=1.-smoothstep(.0,.005+px.x,edge);
      c*=1.-.67*gap*min(1.,.011/px.x);
    }else if(F.y>20.9&&F.y<25.1&&F.x> -20.8&&F.x<54.2){
      c=mix(vec3(.052,.12,.009),vec3(.204,.29,.034),vn2(F*.71));
      c*=grain*(.86+.23*vn2(F*5.8));
    }else{
      vec2 tile=F/.22,d=min(fract(tile),1.-fract(tile));
      vec2 edge=1.-smoothstep(vec2(.0),.014+px/.22,d);
      edge*=min(vec2(1.),.012/px);
      c=vec3(.095,.096,.099)*(.79+.34*h21(floor(tile)))*grain;
      c*=1.-.55*max(edge.x,edge.y);
    }
    clR=.91;clM=.0;
  }else if(k<12.0||k>35.){
    // 본관. F.x는 벽마다 실제 창 개수로 정규화된다. 기둥 사이 창과 짧은 면의 세로 루버.
    bool front=k>35.,fin=k>11.&&!front;
    float f=(uTop-F.y)/uFloor,bw=fin?1.24:${WIN_PITCH};
    vec2 id=floor(vec2(F.x,f));
    vec2 size=fin?vec2(bw-.32,uFloor-.85):vec2(${WIN_W},${WIN_H});
    vec2 d=vec2((fract(F.x)-.5)*bw,(.5-fract(f))*uFloor+(fin?.205:0.));
    // Differentiate the continuous coordinates, not the jumps at bay boundaries.
    vec2 px=max(fwidth(vec2(F.x*bw,F.y))/size,vec2(.001));
    vec3 conc=front?clPanel(F,grain):vec3(.74,.71,.64)*grain;
    c=conc;clR=.85;clM=0.;
    if(f>0.&&all(lessThan(abs(d),size*.5))){
      vec2 p=(d-(fin?.50:${WIN_DEPTH})*vec2(vt,vy)/vnn)/size+.5;
      if(all(greaterThan(p,vec2(0.)))&&all(lessThan(p,vec2(1.)))){
        float glazing;
        c=clGlazing(p,id,px,fin,glazing);clR=.32;clM=.07;
        if(h21(id+8.)<.5)clE=vec3(.96,.85,.68)*uNight*.58*glazing;
      }else if(front){
        c=vec3(.30,.27,.23)*grain;
      }else if(!fin&&(p.x<0.||p.x>1.)){
        c=vec3(.56,.20,.081)*grain;clR=.76;clM=.02;
      }else c=conc*.54;
    }
  }else if(k<13.0){
    c=vec3(0.74,0.71,0.64)*grain;clR=0.85;clM=0.0;
  }else if(k<14.0){
    c=vec3(0.55,0.55,0.53)*grain;if(fract(F.x/5.0)<0.012||fract(F.y/5.0)<0.012)c*=0.82;clR=0.9;clM=0.0;
  }else if(k<15.0){
    // 필로티 안쪽 유리벽(1.6m 멀리언), 아래 화강석 띠
    float mx=fract(F.x/1.6);c=vec3(0.09,0.13,0.14);clR=0.07;clM=0.7;
    if(mx<0.05){c=vec3(0.16,0.20,0.20);clR=0.4;}else clE=vec3(1.0,0.86,0.62)*uNight*0.7;
    if(F.y<0.45){c=vec3(0.40,0.39,0.37)*grain;clR=0.7;clM=0.0;clE=vec3(0.0);}
  }else if(k<16.0){
    // 회랑 천장: 밝은 콘크리트 + 3m 격자 보 + 밤 조명
    c=vec3(0.80,0.78,0.72)*grain;clR=0.9;clM=0.0;vec2 g=fract(F/3.0);if(g.x<0.06||g.y<0.06)c*=0.78;
    if(length(g-0.5)<0.07)clE=vec3(1.0,0.9,0.7)*(0.05+0.9*uNight);
  }else if(k<17.0){
    // 본관 아래 통로 벽(F = 통로 길이 m, 바닥 위 높이 m): 밝은 석재 판 1.2x0.6, 짙은 걸레받이, 2.6m 높이 간접 조명 띠
    vec2 g=vec2(fract(F.x/1.2),fract(F.y/0.6));c=vec3(0.79,0.76,0.70)*(0.94+0.08*h21(floor(vec2(F.x/1.2,F.y/0.6))))*grain;
    if(g.x<0.012||g.y<0.02)c*=0.8;clR=0.6;clM=0.0;
    if(F.y<0.28)c=vec3(0.24,0.24,0.25)*grain;
    if(abs(F.y-2.6)<0.06){c=vec3(1.0,0.95,0.86);clE=vec3(1.0,0.9,0.72)*(0.55+0.5*uNight);}
    else if(F.y>2.66)c*=0.86;
  }else if(k<18.0){
    // 통로 천장(F = 길이, 가로): 짙은 회색 루버, 가운데 줄 조명, 6m 간격 원형 등
    c=vec3(0.30,0.30,0.31)*grain;if(fract(F.x/0.3)<0.25)c*=0.7;clR=0.7;clM=0.2;
    if(abs(F.y)<0.12){c=vec3(1.0,0.97,0.9);clE=vec3(1.0,0.93,0.8)*(0.9+0.4*uNight);}
    else if(length(vec2(fract(F.x/6.0)-0.5,0.0)*6.0+vec2(0.0,abs(F.y)-2.1))<0.16){c=vec3(1.0);clE=vec3(1.0,0.9,0.72)*(0.7+0.5*uNight);}
  }else if(k<23.0){
    c=vec3(.56,.20,.081)*grain;clR=.76;clM=.02;
  }else if(k<24.0){
    c=vec3(.10,.22,.22);clR=.40;clM=.32;
  }else if(k>33.0){
    c=k<34.?clPanel(F,grain):vec3(.57,.53,.46)*grain;
    clR=.86;clM=.0;
  }else if(k>30.0&&k<33.0){
    if(k<31.0){
      vec2 tile=F/vec2(1.5,.72);tile.x+=.5*mod(floor(tile.y),2.);
      vec2 edge=min(fract(tile),1.-fract(tile));
      c=vec3(.171,.157,.142)*grain*(.87+.24*h21(floor(tile)));
      c*=.77+.23*smoothstep(.001,.014,min(edge.x,edge.y));
      c*=.82+.18*smoothstep(0.,3.,F.y);clR=.68;clM=.09;
    }else if(k<32.0){
      float reflection=.11+.54*pow(1.-min(vnn,1.),3.);
      c=vec3(.017,.034,.05)*(.68+.32*vnn);
      clE=clLobby(F,-vec2(vt,vy)/vnn,length(cameraPosition-vWP)*.00175)
        *vec3(.84,.92,.97)*mix(.83,1.01,uNight)*(1.-reflection);
      clR=.32;clM=.23;
    }else{
      vec2 tile=F*vec2(1.,2.);tile.x+=.5*mod(floor(tile.y),2.);
      vec2 edge=min(fract(tile),1.-fract(tile));
      c=vec3(.56,.515,.445)*grain*(.84+.23*h21(floor(tile)));
      c*=.76+.24*smoothstep(.001,.018,min(edge.x,edge.y));
      if(abs(abs(F.x-20.)-5.5)<.5)c*=vec3(.57,.48,.42);
      clR=.89;clM=.0;
    }
  }else if(k<25.0||k>27.){
    float glazing;
    c=clGlazing(fract(F),floor(F),max(fwidth(F),vec2(.001)),k>27.,glazing);clR=.32;clM=.07;
    if(h21(floor(F)+8.)<.5)clE=vec3(.96,.85,.68)*uNight*.58*glazing;
  }else{
    float bay=floor(F.x/1.55);
    c=k<26.0?vec3(.075,.165,.15):vec3(.038,.066,.078);
    if(k>=26.){
      float head=step(3.16,F.y);
      c*=.76+.24*head+.26*clamp(F.y/4.,.0,1.);
      if(abs(F.y-3.16)<.046||abs(F.y-1.08)<.024||F.y<.115)c*=.38;
    }
    c*=.90+.14*h21(vec2(bay,2.0));
    if(fract(F.x/1.55)<.025)c*=.57;
    clR=.28;clM=.26;
  }
  diffuseColor.rgb=c;
}`;
let LOW=false;
function makeMat(){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:0.8,metalness:0.0,envMapIntensity:1.0});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 fuv;attribute float ck;varying vec2 vF;varying float vK;varying vec3 vWP;varying vec3 vWN;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvF=fuv;vK=ck;vWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\n"+GLSL_COMMON)
      .replace("#include <map_fragment>","#include <map_fragment>\n"+FRAG_MAIN)
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nif(clR>=0.0)roughnessFactor=clR;")
      .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nif(clM>=0.0)metalnessFactor=clM;")
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n#ifndef CL_LOW\nif(abs(clTilt)>0.0){vec3 nw=normalize(normalize(vWN)*0.93+normalize(vec3(vWN.z,0.0,-vWN.x)+1e-5)*clTilt);normal=normalize((viewMatrix*vec4(nw,0.0)).xyz);}\n#endif")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=clE;");};
  m.customProgramCacheKey=()=>"clib4"+(LOW?"L":"");return m;}

/* ───────── 작은 캔버스 텍스처(기둥, 설비, 계단) ───────── */
function cv(N){const c=document.createElement("canvas");c.translate=false;c.width=c.height=N;return [c,c.getContext("2d")];}
function tx(c,r){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(r)t.repeat.set(r,r);return t;}
function concTex(base){const N=128,[c,g]=cv(N);g.fillStyle=base;g.fillRect(0,0,N,N);sd=hashS(base);
  for(let i=0;i<1600;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*N,rnd()*N,2,2);}
  g.fillStyle="rgba(0,0,0,.12)";g.fillRect(0,0,N,2);g.fillRect(0,0,2,N);return tx(c);}
function graniteTex(){const N=128,[c,g]=cv(N);g.fillStyle="#a9a59d";g.fillRect(0,0,N,N);sd=4242;
  for(let i=0;i<3200;i++){const v=rnd();g.fillStyle=v<0.4?"rgba(60,58,55,.4)":v<0.75?"rgba(150,146,140,.4)":"rgba(225,222,215,.4)";g.fillRect(rnd()*N,rnd()*N,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(40,38,35,.45)";g.fillRect(0,0,N,1);g.fillRect(0,0,1,N);g.fillRect(64,0,1,N);return tx(c);}
function hashS(s){let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h||1;}

/* 상자(계단 디딤판): 중심 x,z, 방향 ry, 크기 w(가로) d(깊이), 위 y1 아래 y0. uv 는 m 단위, 정점색으로 옆면 어둡게 */
function boxInto(S,cx,cz,ry,w,d,y0,y1){const ca=Math.cos(ry),sa=Math.sin(ry);const P=(lx,lz,y)=>[cx+lx*ca+lz*sa,y,cz-lx*sa+lz*ca];
  const hw=w/2,hd=d/2;const C=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
  const push=(pts,n,uvs,k)=>{const idx=[0,1,2,0,2,3];for(const i of idx){S.p.push(...pts[i]);S.n.push(...n);S.u.push(...uvs[i]);S.c.push(k,k,k);}};
  const top=C.map(q=>P(q[0],q[1],y1));const up=[0,1,0];
  // 위: 반시계(위에서 볼 때) 순서가 되도록 감김 확인
  const e1=[top[1][0]-top[0][0],top[1][2]-top[0][2]],e2=[top[2][0]-top[0][0],top[2][2]-top[0][2]];const cy=e1[1]*e2[0]-e1[0]*e2[1];
  const tp=cy>0?top:[top[0],top[3],top[2],top[1]];push(tp,up,tp.map(q=>[q[0],q[2]]),1);
  for(let i=0;i<4;i++){const a=C[i],b=C[(i+1)%4];const nx=(b[1]-a[1]),nz=-(b[0]-a[0]);const l=Math.hypot(nx,nz);let n=[nx/l*ca+nz/l*sa,0,-nx/l*sa+nz/l*ca];
    const A0=P(a[0],a[1],y0),B0=P(b[0],b[1],y0),B1=P(b[0],b[1],y1),A1=P(a[0],a[1],y1);const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    // 바깥을 보게(중심에서 멀어지는 쪽)
    const mx=(A0[0]+B0[0])/2-cx,mz=(A0[2]+B0[2])/2-cz;if(mx*n[0]+mz*n[2]<0)n=n.map(v=>-v);
    const ex=[B0[0]-A0[0],0,B0[2]-A0[2]],ey=[0,1,0];const cr=[ex[1]*ey[2]-ex[2]*ey[1],ex[2]*ey[0]-ex[0]*ey[2],ex[0]*ey[1]-ex[1]*ey[0]];
    const pts=(cr[0]*n[0]+cr[2]*n[2])>=0?[A0,B0,B1,A1]:[B0,A0,A1,B1];push(pts,n,[[0,y0],[L,y0],[L,y1],[0,y1]],0.72);}}

function* foldedWall(A,a,c,n,yB,yT){
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const axis=[(c[0]-a[0])/length,(c[1]-a[1])/length];
  const P=(x,y,d)=>[a[0]+axis[0]*x+n[0]*d,y,a[1]+axis[1]*x+n[1]*d];
  const columns=Math.max(1,Math.round(length/GW_WIDTH)),pitch=length/columns;
  const rows=Math.round((yT-yB)/GW_HEIGHT),start=yB+(yT-yB-rows*GW_HEIGHT)/2;
  const rise=pitch*.5*Math.tan(16*Math.PI/180);
  for(let i=0;i<columns;i++){
    if(i%4===0)yield;
    const left=i*pitch,right=(i+1)*pitch,odd=i%2;
    for(let row=0;row<rows+odd;row++){
      const lo=start+(row-.5*odd)*GW_HEIGHT;
      const low=row?lo:yB,high=row+1===rows+odd?yT:lo+GW_HEIGHT;
      // 닿는 모서리를 공유한다. 원경에서 깜박이던 틈은 재질에서 폭을 제한해 표현한다.
      function leaf(x0,x1,d0,d1,kind){
        const slope=(d1-d0)/(x1-x0),norm=Math.hypot(1,slope);
        const N=[(n[0]-slope*axis[0])/norm,0,(n[1]-slope*axis[1])/norm];
        const u=x0/pitch,v=x1/pitch;
        face4(A,[P(x0,low,d0),P(x1,low,d1),P(x1,high,d1),P(x0,high,d0)],N,
          [[u,row],[v,row],[v,row+1],[u,row+1]],kind);
      }
      // 로드뷰: 유리는 접힌 두 면 가운데 한 면(폭 60%)에만 들어가고 나머지는 모두 샴페인 금속판이다.
      const pane=row>=odd&&row<rows&&(row+rows+Math.floor(i/2))%2===1,peak=left+pitch*(pane?GW_PANE:.5);
      leaf(left,peak,0,rise,18);
      leaf(peak,right,rise,0,pane?21:19);
      for(const [y,ny] of [[low,-1],[high,1]]){
        const cap=[P(left,y,0),P(peak,y,rise),P(right,y,0)];
        if(ny*(axis[0]*n[1]-axis[1]*n[0])<0)cap.reverse();
        tri(A,cap,[0,ny,0],[[0,0],[.5,1],[1,0]],19);
      }
    }
  }
}

function* mainLibraryWindows(A,a,c,n,baseAt,wallTop,T0,story,louver,levels,joint){
  const front=!!joint;
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]),axis=[(c[0]-a[0])/length,(c[1]-a[1])/length];
  const count=bayCount(length,louver),pitch=length/count;
  wall(A,a,c,wallTop,wallTop,T0,T0,n,front?33:12,y=>y,front?a[1]*n[0]-a[0]*n[1]:0,front?pitch:1);
  // A ribbon of projecting concrete frames. Two continuous strips per
  // storey close the top and bottom of the returns and share the wall batch.
  const lip=ACRO_LIP,band=ACRO_BAND;
  if(front){
    const outer=([x,z])=>[x+n[0]*lip,z+n[1]*lip],L=outer(a),R=outer(c);
    const ledge=(lo,hi,up)=>{
      const y=up?hi:lo;
      wall(A,L,R,lo,lo,hi,hi,n,34,y=>y);
      face4(A,[[a[0],y,a[1]],[c[0],y,c[1]],[R[0],y,R[1]],[L[0],y,L[1]]],
        [0,up?1:-1,0],[[0,0],[length,0],[length,lip],[0,lip]],34);
    };
    for(let i=0;i<ACRO_ROWS;i++){
      const center=wallTop-(i+.5)*story,bottom=center-WIN_H/2,top=center+WIN_H/2;
      ledge(bottom-band,bottom,false);ledge(top,top+band,true);
      for(const [p,q,sign] of [[a,L,-1],[c,R,1]]){
        if(Math.hypot(p[0]-joint[0],p[1]-joint[1])<.1)continue;
        wall(A,p,q,bottom-band,bottom-band,top+band,top+band,
          [sign*axis[0],sign*axis[1]],34,y=>y);
      }
    }
  }
  for(let bay=0;bay<count;bay++){
    if(bay%3===0)yield;
    const s=bay*pitch,x=a[0]+axis[0]*s,z=a[1]+axis[1]*s;
    const g0=levels?levels[bay]:baseAt(x,z),g1=levels?g0:baseAt(x+axis[0]*pitch,z+axis[1]*pitch);
    for(let top=wallTop;top>Math.min(g0,g1)+.01;top-=story){
      const floor=top-story;
      if(floor<Math.max(g0,g1)-.02){
        wall(A,[x,z],[x+axis[0]*pitch,z+axis[1]*pitch],Math.min(top,g0),Math.min(top,g1),top,top,n,12,y=>y);
        break;
      }
      const inset=louver?.16:(pitch-WIN_W)/2;
      const opening={left:inset,right:pitch-inset,bottom:louver?.22:(story-WIN_H)/2,top:louver?story-.63:(story+WIN_H)/2,
        depth:louver?.50:WIN_DEPTH,frame:.045};
      if(pitch<inset*2+.1){wall(A,[x,z],[x+axis[0]*pitch,z+axis[1]*pitch],floor,floor,top,top,n,12,y=>y);continue;}
      const emit=(kind,points,normal)=>{
        const N=[axis[0]*normal[0]+n[0]*normal[2],normal[1],axis[1]*normal[0]+n[1]*normal[2]];
        const panel=front&&kind==="wall"&&points[0][1]!==opening.bottom;
        const world=points.map(([u,v,d])=>{
          if(front){
            if(!panel)d+=lip;
            else if(v===opening.bottom)v-=band;
            else if(v===opening.top)v+=band;
          }
          return [x+axis[0]*u+n[0]*d,floor+v,z+axis[1]*u+n[1]*d];
        });
        const fuv=kind==="glass"?points.map(([u,v])=>[
          bay+.002+.996*(u-inset)/(pitch-2*inset),(wallTop-top)/story+.002+.996*(v-opening.bottom)/(opening.top-opening.bottom)
        ]):points.map(([u,v],i)=>[panel?bay+u/pitch:s+u,world[i][1]]);
        const material=kind==="glass"?(louver?27:24):front?(panel?33:34):
          kind==="frame"?23:kind==="reveal"&&!louver&&normal[0]!==0?22:12;
        face4(A,world,N,fuv,material);
      };
      window.FacadeOpening.surround(emit,pitch,story,opening);
      // 깊은 벽면과 유리는 실제로 파고, 본관의 가는 검은 틀은 유리 재질에서 그린다.
      window.FacadeOpening.write(emit,opening,louver?"all":"inset");
    }
  }
}


// 양쪽 진입부는 길의 높이를 유지한다. 내부는 디딤판 앞뒤의 지형 삼각형과
// 보행용 높이를 모두 덮는다. 디딤 폭은 30cm 이상, 한 단의 높이는 16cm다.
function tunnelProfile(TN,hAt,surface){
  const RS=.16,NS=Math.max(8,Math.floor(TN.L/.30)),ds=TN.L/NS;
  const tops=[],gmins=[],rise=h=>Math.ceil((h+.03)/RS);
  const y0=hAt(...TN.a),y1=hAt(...TN.b);
  const start=rise(Math.max(y0,hAt(...TN.at(.25,0))));
  const end=rise(Math.max(y1,hAt(...TN.at(TN.L-.25,0))));
  let prevMin,prevMax;
  for(let j=0;j<=NS;j++){
    const s=j*ds;
    let lo=Infinity,hi=y0+(y1-y0)*j/NS;
    for(let i=-2;i<=2;i++){
      const [x,z]=TN.at(s,i*TN.hw/2),mesh=surface(x,z),h=hAt(x,z);
      hi=Math.max(hi,mesh,h);lo=Math.min(lo,mesh,h);
    }
    if(j){
      // 높이를 단 수로 표현해 오차가 누적되지 않게 한다.
      const need=rise(Math.max(prevMax,hi)+.02);
      tops.push(Math.min(need,start+j-1,end+NS-j));
      gmins.push(Math.min(prevMin,lo));
    }
    prevMax=hi;prevMin=lo;
  }
  // 높은 칸을 낮추면 경사면이 다시 드러난다. 이웃한 낮은 칸을 한 단 이내까지 끌어올린다.
  for(let j=1;j<NS;j++)tops[j]=Math.max(tops[j],tops[j-1]-1);
  for(let j=NS-2;j>=0;j--)tops[j]=Math.max(tops[j],tops[j+1]-1);
  for(let j=0;j<NS;j++)tops[j]*=RS;
  const jOf=s=>clamp(Math.floor(s/TN.L*NS),0,NS-1);TN.floorAt=s=>tops[jOf(s)];
  const ceilAt=s=>{let m=-1e9;for(let j=jOf(s-5);j<=jOf(s+5);j++)m=Math.max(m,tops[j]);return m+3.7;};TN.ceilAt=ceilAt;
  return {NS,tops,gmins,jOf,ceilAt};
}

function run(G){
  const t0=performance.now();const hAt=G.hAt,scene=G.scene;
  // 보행 높이와 지형 삼각형의 높이가 경사면에서 다르다. 받침과 벽 하단은 낮은 쪽까지 묻는다.
  const surface=window.Roads?.groundHeight||(G.campusHeight?((x,z)=>G.campusHeight(x,z,undefined,true)):hAt);
  const foundation=(x,z)=>Math.min(hAt(x,z),surface(x,z));
  const B62=G.B.find(b=>b.dong==="62"),B621=G.B.find(b=>b.dong==="62-1");if(!B62||!B621){API.error="no 62/62-1";API.ready=true;return;}
  LOW=MOBILE||(window.Render&&Render.tier==="low");const MAT=makeMat();if(LOW)MAT.defines={CL_LOW:""};
  // 유리 갈래는 거칠기(clR)가 0.34 이하다. 나머지 면만 풍화하고, 석재 벽에 실내 칸이 비치던 유령 창을 막는다
  window.WallWear?.patch(MAT,{name:"library",kind:WallWear.K.AUTO,mask:"wwGl=step(0.0,clR)*step(clR,0.34);wwOpq=1.0-wwGl;"});
  const facadeLods=[];
  function installFacade(b,body,panels,edges,detail){
    const base=b.mesh.position.y,permanent=body.indices.length,far=toGeo(body,base,panels);
    b.mesh.geometry.dispose();b.mesh.geometry=far;b.mesh.material=MAT;
    const distance=()=>{const [x0,z0,x1,z1]=b.bb,{x,z}=G.camera.position;
      return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));};
    facadeLods.push(FacadeOpening.streamFacade(b,far,permanent,MOBILE?180:260,distance,function*(){
      // Only the recessed facade is streamed. Keep the original shell while
      // transferring the compact columns, including the shared uv/fuv layer.
      const street=Acc(2048);
      for(const args of edges)yield* detail(street,...args);
      if(!street.p.move)return toGeo(street,base);
      const g=new T.BufferGeometry(),count=street.k.length,draw=street.indices.length;
      const pos=new Float32Array(street.p.length);
      street.p.move(pos,0);
      for(let i=0;i<count;i++){pos[i*3+1]-=base;if(i%8192===8191)yield;}
      g.setAttribute("position",new T.BufferAttribute(pos,3));
      for(const [name,list,Type,width] of [["normal",street.n,Int8Array,3],["ck",street.k,Uint8Array,1],["fuv",street.f,Float32Array,2]]){
        const values=new Type(list.length);
        list.move(values,0);
        g.setAttribute(name,new T.BufferAttribute(values,width,name==="normal"));
        yield;
      }
      g.setAttribute("uv",g.getAttribute("fuv"));
      const indices=count>65535?new Uint32Array(draw):new Uint16Array(draw);
      street.indices.move(indices,0);
      g.setIndex(new T.BufferAttribute(indices,1));
      yield* FacadeOpening.staticBounds(g);
      API.stats.tris=(API.stats.tris||0)+draw/3;
      return g;
    }));
  }
  const COLS=[],ROOFI=[],roofTrees=[];// [x,y0,z,sx,sy,sz,ry,(color)]
  const STEP=detailLists();
  /* 걷는 높이 목록: 회전 사각형(계단 디딤판, 통로 바닥, 데크). 위 높이는 수 또는 함수(lz). 8m 격자로 찾는다. Roads.lift 감싸기로 사람, NPC 높이에 더한다 */
  const WALK=[],WG=new Map(),WC=8;
  const addWalk=(cx,cz,ry,w,d,top,tag)=>{const ca=Math.cos(ry),sa=Math.sin(ry),r=Math.hypot(w,d)/2;const o={cx,cz,ca,sa,hw:w/2,hd:d/2,top,tag};WALK.push(o);
    for(let gx=Math.floor((cx-r)/WC);gx<=Math.floor((cx+r)/WC);gx++)for(let gz=Math.floor((cz-r)/WC);gz<=Math.floor((cz+r)/WC);gz++){const k=gx+","+gz;if(!WG.has(k))WG.set(k,[]);WG.get(k).push(o);}return o;};
  const walkHit=(x,z)=>{const l=WG.get(Math.floor(x/WC)+","+Math.floor(z/WC));if(!l)return null;let best=null,stair;
    for(const w of l){const dx=x-w.cx,dz=z-w.cz;const lx=dx*w.ca-dz*w.sa,lz=dx*w.sa+dz*w.ca;if(Math.abs(lx)>w.hw||Math.abs(lz)>w.hd)continue;
      let t;
      if(w.start&&window.Landmarks?.hasStairProfile?.(w.start)){
        // The drawn treads replace the provisional height and width. Keep
        // the walk entry for resting, but discard its invisible side strips.
        if(stair===undefined)stair=window.Landmarks.stairFloor(x,z)??null;
        if(stair===null)continue;
        t=stair;
      }else t=typeof w.top==="function"?w.top(lz,lx):w.top;
      if(!best||t>best.y)best={y:t,w};
    }
    // The mapped flight by the pond overlaps the cafeteria's own treads.
    // Leave the entrance to Roads once the detailed stairs have been built.
    if(best?.w.tag==="steps"&&window.ZoneHumSoc?.jahaSteps?.(x,z)!=null)return null;
    // 양 끝의 열린 계단이 언덕과 만나는 가장자리에서는 노출된 지면 위를 걷는다.
    if(best?.w.openSlope)best.y=Math.max(best.y,surface(x,z));
    return best;};
  API.walkTop=(x,z)=>{const h=walkHit(x,z);return h?h.y:null;};
  /* 본관 아래 통로: OSM highway=pedestrian, tunnel=yes 선(본관 외곽선 안을 지나는 30m 넘는 구간) */
  const p62=clean(B62.p);let TP=null;const D0=G.D||{};
  for(const r of (D0.r||[])){if(!r.tu||!/pedestrian|footway|path|corridor/.test(r.t))continue;for(let i=0;i+1<r.p.length&&!TP;i++){const a=r.p[i],c=r.p[i+1];if(Math.hypot(c[0]-a[0],c[1]-a[1])>30&&pip((a[0]+c[0])/2,(a[1]+c[1])/2,p62))TP=[a,c];}if(TP)break;}
  if(!TP)TP=[[59.1,345],[140.7,265.8]];
  const TN={a:TP[0],b:TP[1],L:Math.hypot(TP[1][0]-TP[0][0],TP[1][1]-TP[0][1]),hw:3.2};TN.t=[(TP[1][0]-TP[0][0])/TN.L,(TP[1][1]-TP[0][1])/TN.L];TN.l=[-TN.t[1],TN.t[0]];
  TN.at=(s,d)=>[TN.a[0]+TN.t[0]*s+TN.l[0]*d,TN.a[1]+TN.t[1]*s+TN.l[1]*d];
  TN.sd=(x,z)=>{const dx=x-TN.a[0],dz=z-TN.a[1];return [dx*TN.t[0]+dz*TN.t[1],dx*TN.l[0]+dz*TN.l[1]];};
  TN.sIn=null;TN.sOut=null;for(let s=0;s<=TN.L;s+=0.25){const q=TN.at(s,0);if(pip(q[0],q[1],p62)){if(TN.sIn===null)TN.sIn=s;TN.sOut=s;}}
  if(TN.sIn===null){TN.sIn=0;TN.sOut=TN.L;}
  TN.inBand=(x,z,pad)=>{const [s,d]=TN.sd(x,z);return s>TN.sIn-3&&s<TN.sOut+3&&Math.abs(d)<TN.hw+(pad||0);};
  API.tunnel=TN;
  // 통로 양쪽의 유리는 벽 안으로 들어간 카메라의 최소 거리만큼 물린다.
  // 통로 벽과 바닥, 통행 판정에는 원래 폭을 쓴다.
  const glassCut=TN.hw+1.15;
  const cutBand=(a,c)=>{const [sa,da]=TN.sd(a[0],a[1]),[sc,dc]=TN.sd(c[0],c[1]);if(Math.abs(dc-da)<1e-6)return Math.abs(da)<glassCut&&sa>TN.sIn-6&&sa<TN.sOut+6?[]:[[a,c]];
    let ta=(-glassCut-da)/(dc-da),tb=(glassCut-da)/(dc-da);if(ta>tb){const t=ta;ta=tb;tb=t;}ta=clamp(ta,0,1);tb=clamp(tb,0,1);if(tb-ta<1e-4)return [[a,c]];
    const sm=sa+(sc-sa)*(ta+tb)/2;if(sm<TN.sIn-6||sm>TN.sOut+6)return [[a,c]];const Pt=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];const out=[];if(ta>0.002)out.push([a,Pt(ta)]);if(tb<0.998)out.push([Pt(tb),c]);return out;};

  /* ── 관정관 좌표계: OSM 띠의 가장 긴 변을 u 축, v 는 본관 반대쪽(+) ── */
  const pS=clean(B621.p);let bi=0,bl=0;for(let i=0;i<pS.length;i++){const q=pS[(i+1)%pS.length];const L=Math.hypot(q[0]-pS[i][0],q[1]-pS[i][1]);if(L>bl){bl=L;bi=i;}}
  const O=pS[bi],q1=pS[(bi+1)%pS.length];const ax=[(q1[0]-O[0])/bl,(q1[1]-O[1])/bl];let nn=[-ax[1],ax[0]];
  {const c=B62.c;if((c[0]-O[0])*nn[0]+(c[1]-O[1])*nn[1]>0)nn=[-nn[0],-nn[1]];}
  const P=(u,v)=>[O[0]+ax[0]*u+nn[0]*v,O[1]+ax[1]*u+nn[1]*v];
  const UV=(x,z)=>[(x-O[0])*ax[0]+(z-O[1])*ax[1],(x-O[0])*nn[0]+(z-O[1])*nn[1]];
  let vMax=0;for(const q of pS)vMax=Math.max(vMax,UV(q[0],q[1])[1]);
  // 거꾸로 감긴 띠(u 축이 반대)면 SW 끝이 u=bl 쪽: 터널 계단 위치로 SW 끝(포털 쪽)을 찾는다
  const D=G.D||{};let tun=null;for(const r of (D.r||[])){if(r.t!=="steps"||!r.tu)continue;for(const q of r.p){const [u,v]=UV(q[0],q[1]);if(u>-20&&u<bl+20&&v>-30&&v<vMax+30){tun=r.p;break;}}if(tun)break;}
  if(!tun)tun=[[62.2,362.2],[69.8,367.9],[94.1,383.9]];
  let tu=0;{let n=0;for(let i=0;i+1<tun.length;i++){const a=UV(...tun[i]),c=UV(...tun[i+1]);if((a[1]-0)*(c[1]-0)<=0||(a[1]-vMax)*(c[1]-vMax)<=0){tu+=(a[0]+c[0])/2;n++;}}tu=n?tu/n:6;}
  const flip=tu>bl/2;// 터널이 반대쪽 끝이면 u 를 뒤집는다
  const PU=(u,v)=>flip?P(bl-u,v):P(u,v);const uOf=(x,z)=>{const u=UV(x,z)[0];return flip?bl-u:u;};
  const tuC=flip?bl-tu:tu;
  const V0=vMax-30,V1=vMax;// 폭 30m(본관 쪽으로)
  const U1=bl,U0=U1-165; // 포스코 건물 개요에 나온 165m 장변
  const PU0=tuC-13,PU1=tuC+11;// 포털(터널 계단이 지나는 곳): 사진 lib-ref3 비율로 넓힌 12m 계단이 다 들어가게
  const {ground:gMinStrip,top:yT}=BuildingGeometry.libraryRoof("62-1",pS,hAt);
  // 유태용, 관정관 건축이야기(2016) 2쪽은 최고 높이 42.75m, 13쪽은 1층부터 지붕까지 37.5m다.
  // 여기서는 기존 띠 최저 지면을 최고 높이의 기준으로 유지한다. 상부 세 층은 112.5m 트러스에 걸친다.
  // Gate 5 faces the plaza. The recess and the bay sizes are estimates
  // from the outdoor photograph on p.20 and the ground floor plan.
  const gateU=U0+14.4,gateV=V0+1.5,width=5.6,depth=1.8;
  const gateL=gateU-width/2,gateR=gateU+width/2;
  const legU=U0+30,coreL=U0+5.75,coreRgt=legU-1.25;
  const groundAt=(u,v)=>{const pt=PU(u,v);return Math.max(surface(...pt),hAt(...pt));};
  let threshold=-Infinity;
  for(let j=0;j<=8;j++)for(const v of [gateV,gateV+depth]){
    threshold=Math.max(threshold,groundAt(gateL+width*j/8,v)+.06);
  }
  const lintel=threshold+3.35;
  // The current 1F (Gate 5 and gallery) is B1 at 100.50 in the section
  // on p.13. The present 2F study garden is the old 1F at 105.00.
  // Upper reading floor 135.75, roof slab 142.50. Match the 42.75 m
  // overall height on the existing site datum with the roof plant.
  const roof=threshold+42,yB=roof-6*GW_HEIGHT,yR=roof-.9;
  const legY=roof-15*GW_HEIGHT;
  U.uBoxH.value=roof-yB;
  // Leave by the same door. The centre of the 165 m span points sideways
  // from here. Other sides of this building keep the normal exit rule.
  const porch=BuildingGeometry.libraryPorch(B62.p);
  let porchLimit=null;
  API.exitStep=(b,o)=>{
    if(b===B62&&porch&&Math.hypot(o[0]-porch.walkEntry[0],o[1]-porch.walkEntry[1])<4)
      return [-Math.cos(porch.yaw),Math.sin(porch.yaw)];
    if(b!==B621||Math.abs(uOf(...o)-gateU)>width/2+.5)return null;
    const d=UV(...o)[1]-gateV;
    return d>=-2.5&&d<=depth?[-nn[0],-nn[1]]:null;
  };
  {const A=Acc(),edges=[],distant=Acc(128);const g=(x,z)=>foundation(x,z)-0.8;
    const rect=(a,b)=>[PU(a,V0),PU(b,V0),PU(b,V1),PU(a,V1)];
    const box=rect(U0,U1),leg=rect(U0,legU),span=rect(legU,U1),s=Math.sign(area(box))||1;
    const nOf=(a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);return [s*dz/L,-s*dx/L];};
    // Split both long faces at a whole 1.25 m bay. Keep the panel
    // phase and the stagger of the glazing identical at both distances.
    const screen=(r,i,lo,hi,kind)=>{
      const a=r[i],b=r[(i+1)%4],n=nOf(a,b);
      const first=s>0?b:a,last=s>0?a:b;
      wall(distant,first,last,lo,lo,hi,hi,n,kind,y=>y-lo,first[1]*n[0]-first[0]*n[1],GW_WIDTH);
      edges.push([first,last,n,lo,hi]);
    };
    for(const i of [0,1,2])screen(span,i,yB,roof,0);
    for(const i of [0,2,3])screen(leg,i,legY,roof,28);
    screen(leg,1,legY,yB,29);
    cap(A,span,null,yB,false,2);
    cap(A,leg,null,legY,false,2);
    const ib=offsetRaw(box,0.35);cap(A,ib,null,yR,true,3);cap(A,box,[ib],roof,true,4);
    for(let i=0;i<4;i++){const a=ib[i],c=ib[(i+1)%4];const n=nOf(a,c);wall(A,a,c,yR,yR,roof,roof,[-n[0],-n[1]],4,y=>y);}
    // 하부 기단(띠 안, 포털 북동쪽 + 남서쪽 코어): 땅에서 상자 밑까지 짙은 회색 석재와 유리 출입구(사진 lib-ref3). 무늬 높이는 블록 최저 지면 기준
    const blk=(u0,u1,v0,v1,k,top=yB)=>{const r=[PU(u0,v0),PU(u1,v0),PU(u1,v1),PU(u0,v1)];const sr=Math.sign(area(r))||1;const gm=Math.min(...r.map(q=>hAt(q[0],q[1])));
      for(let i=0;i<4;i++){const a=r[i],c=r[(i+1)%4];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);wallG(A,a,c,g,()=>top,[sr*dz/L,-sr*dx/L],k,y=>y-gm,5,i*11);}return r;};
    // 회랑 아래는 뚫려 있다. 로드뷰에서는 보행로 높이의 바닥 끝에 청록 유리 난간이 서고 그 너머로 하늘이 보인다.
    // 예전에는 회랑 밑까지 막힌 벽이라 주차장에서 건물이 땅까지 내려온 것처럼 보였다.
    const v0=Math.max(V1-vMax+1.2,1.2),v1=V1-2.6,coreEnd=48,endCore=U1-15;// 로드뷰 1212805286, 1212805298: 회색 끝 벽은 북동쪽 끝 15m 안쪽부터
    let deck=-Infinity;for(let u=coreEnd+6;u<=88;u+=4)deck=Math.max(deck,surface(...PU(u,V1+2)));
    deck=Math.min(deck+.25,yB-7.2);
    const baseR=blk(coreEnd,endCore,v0,v1,30,deck);
    cap(A,baseR,null,deck,true,32);
    // 예전 하부 벽은 끝 코어와 같은 면에 겹쳐 청록 줄무늬가 깜박였다. 끝 코어 앞에서 멈춘다.
    // 포털 옆 짙은 돌벽 덩어리(계단실). 회랑은 이 벽에서 시작한다. 길이는 사진에서 잰 추정.
    blk(PU1,coreEnd,v0,V1-2.4,30);
    const guard=(a,b)=>{
      const p=PU(...a),q=PU(...b),n=nOf(p,q);
      for(const sign of [1,-1])wall(A,p,q,deck,deck,deck+2.6,deck+2.6,[sign*n[0],sign*n[1]],25,y=>y-deck);
      const L=Math.hypot(q[0]-p[0],q[1]-p[1]),m=Math.round(L/3.1);
      COLS.push([(p[0]+q[0])/2,deck+2.58,(p[1]+q[1])/2,L,.07,.12,Math.atan2(-(q[1]-p[1]),q[0]-p[0]),0x9fb0ac]);
      for(let i=0;i<=m;i++)COLS.push([p[0]+(q[0]-p[0])*i/m,deck,p[1]+(q[1]-p[1])*i/m,.07,2.6,.10,Math.atan2(-(q[1]-p[1]),q[0]-p[0]),0x7f918d]);
    };
    guard([coreEnd,v1-.1],[endCore,v1-.1]);guard([coreEnd,v0+.1],[endCore,v0+.1]);
    API.deck=deck;
    blk(endCore,U1-1.2,V0+2,V1-2.6,5);
    // Follow the actual recess up to the glass in both the model
    // and the collision contour.
    const flank=[[coreL,gateV],[gateL,gateV],[gateL,gateV+depth],[gateR,gateV+depth],
      [gateR,gateV],[coreRgt,gateV],[coreRgt,V1-3],[gateR,V1-3],
      [gateR,0],[coreL,0]];
    const facade=flank.map(q=>PU(...q));
    // Recessed handles, jambs and the 0.5 m near plane all need clearance.
    // Preserve the full width of the glazing and the two central door leaves.
    const coreR=flank.map(([u,v],i)=>{
      if(i<1||i>4)return PU(u,v);
      return PU(u+(i<=2?1:-1),v-(i===2||i===3?1:0));
    });
    for(let i=0;i<facade.length;i++){
      const a=facade[i],b=facade[(i+1)%facade.length],n=nOf(a,b);
      wallG(A,a,b,g,()=>i>=1&&i<=3?lintel:legY,n,i===2?31:30,y=>y-threshold,2,
        i===2?((a[1]+b[1])*n[0]-(a[0]+b[0])*n[1])*.5:0);
    }
    const a=facade[1],b=facade[4];
    wall(A,a,b,lintel,lintel,legY,legY,nOf(a,b),30,y=>y-threshold);
    cap(A,facade.slice(1,5),null,lintel,false,30);
    API.gate5={front:PU(gateU,gateV),glass:PU(gateU,gateV+depth),width,depth,threshold,lintel};
    // Both the stone surface and walking height use the same triangles.
    // Ease the height of the landing back into the slope at either edge.
    const ry=Math.atan2(-(flip?-1:1)*ax[1],(flip?-1:1)*ax[0]);
    addWalk(...PU(gateU,gateV+depth/2),ry,width,depth+.002,threshold,"gate5");
    const {cols,rows,step,half,len,contains}=BuildingGeometry.libraryForecourt;
    API.inForecourt=contains;
    const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
    const endGrade=Array.from({length:cols+1},(_,i)=>surface(...PU(gateU+(i-cols/2)*step,gateV-len)));
    const sideGrade=Array.from({length:rows+1},(_,j)=>surface(...PU(gateU-9.1,gateV+(j-rows)*step)));
    const sample=(i,j)=>{
      const u=(i-cols/2)*step,v=(j-rows)*step;
      const q=PU(gateU+u,gateV+v);
      // Fade below the circular paving from landmarks.js at the uphill corner.
      const radius=Math.hypot(q[0]-49.94,q[1]-353.42);
      const outside=ease((radius-13.4)/1.35);
      const base=surface(...q)+.034+.033*outside;
      // Fan the landing out towards the plaza and blend into the terrain.
      const mix=ease((half-Math.abs(u))/4.6)*outside;
      // The west path bends around the corner. Limit the fill from both
      // open edges so the turn does not become a hump or a drop.
      const end=endGrade[i]+.067+.36*(len+v);
      const west=sideGrade[j]+.067+.34*(u+9.1);
      const slope=Math.hypot(v,Math.max(0,Math.abs(u)-width/2),1.4)-1.4;
      const target=Math.min(threshold-.16*slope,threshold+.216*(radius-27.64),end,west);
      const y=j===rows&&Math.abs(u)<=width/2?threshold:base+Math.max(0,target-base)*mix;
      return [q[0],y,q[1]];
    };
    const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>sample(i,j)));
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      face4(A,[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]],
        [0,1,0],[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],32);
    }
    // Share the apron vertices across the threshold. A single long
    // edge here can leave a thin crack at the door on float32 hardware.
    const seam=grid[rows];
    const back=i=>{const q=PU(gateU+(i-cols/2)*step,gateV+depth);return [q[0],threshold,q[1]];};
    const first=Math.round((half-width/2)/step);
    for(let i=first;i<cols-first;i++){
      const v=rows+depth/step;
      face4(A,[seam[i],seam[i+1],back(i+1),back(i)],[0,1,0],
        [[i,rows],[i+1,rows],[i+1,v],[i,v]],32);
    }
    const landing=(lz,lx)=>{
      const u=clamp((lx+half)/step,0,cols),v=clamp((lz*s+len/2)/step,0,rows);
      const i=Math.min(cols-1,Math.floor(u)),j=Math.min(rows-1,Math.floor(v)),a=u-i,b=v-j;
      const q=grid[j],r=grid[j+1];
      return q[i][1]*(1-Math.max(a,b))+r[i+1][1]*Math.min(a,b)+
        (a>b?q[i+1][1]*(a-b):r[i][1]*(b-a));
    };
    addWalk(...PU(gateU,gateV-len/2),ry,half*2,len,landing,"gate5");
    // A continuous glazed gallery hangs below the screen. Its underside is
    // visible from the uphill car park, with a clear slot over the lower roof.
    const gallery=[PU(coreEnd,V0+3.5),PU(endCore,V0+3.5),PU(endCore,V1-2.3),PU(coreEnd,V1-2.3)];
    for(let i=0;i<4;i++){
      const a=gallery[i],b=gallery[(i+1)%4],normal=nOf(a,b);
      wall(A,a,b,yB-4.7,yB-4.7,yB-.65,yB-.65,normal,26,y=>y-(yB-4.7));
      wall(A,a,b,yB-5.05,yB-5.05,yB-4.7,yB-4.7,normal,4,y=>y);
    }
    cap(A,gallery,null,yB-5.05,false,2);
    for(let u=coreEnd;u<endCore;u+=1.55){
      const q=PU(u,V1-2.25);
      COLS.push([q[0],yB-4.7,q[1],.065,4.05,.10,Math.atan2(-ax[1],ax[0]),0x818887]);
    }
    // 포털: 북동쪽 유리층 앞에 메가 기둥 두 개, 천장에 가로 보
    for(const v of [V1-1.2,Math.max(V1-vMax+1.2,1.2)]){const q=PU(PU1-0.9,v);const gq=hAt(q[0],q[1]);COLS.push([q[0],gq-0.3,q[1],1.8,yB-gq+0.3,1.8,Math.atan2(ax[0],ax[1]),0x5c5c60]);}
    for(let v=V0+3;v<V1-1;v+=6){const q=PU((PU0+PU1)/2,v);COLS.push([q[0],yB-1.1,q[1],PU1-PU0,1.1,0.6,Math.atan2(ax[0],ax[1])+Math.PI/2,0x3e3e40]);}
    API.frame={O,ax,nn,flip,bl,U0,U1,V0,V1,PU0,PU1,yB,yT,roof,legU,legY,tuC};
    // 옥상 설비: 남서쪽 큰 설비 박스(사진), 북동쪽 작은 박스, 실외기 줄
    const rb=(u0,u1,v0,v1,h,col)=>{const q=PU((u0+u1)/2,(v0+v1)/2);ROOFI.push([q[0],yR,q[1],u1-u0,h,v1-v0,Math.atan2(-ax[1],ax[0]),col]);};
    rb(-14,8,V0+6,V0+18,yT-yR,0xc9c8c2);rb(120,126,V0+8,V0+16,Math.min(3,yT-yR),0xbdbcb6);rb(38,44,V0+10,V0+14,Math.min(2.6,yT-yR),0xb5b5b0);
    // Four long grey strips and their transverse seams are visible in the roof image.
    for(const v of [V0+4.5,V0+9.8,V0+15.1,V0+20.4]){
      rb(9,U1-9,v,v+1.08,.23,0x929797);
      for(let u=12;u<U1-9;u+=6.5)rb(u,u+.10,v-.04,v+1.12,.27,0xb9baba);
    }
    if(!window.RoofKit?.own("62-1"))for(let i=0;i<14;i++){
      const u=1+(i%7)*1.4,v=V0+21+Math.floor(i/7)*2.2;
      rb(u,u+1.05,v,v+.8,.95,0xd4d6d4);
    }
    installFacade(B621,A,distant,edges,foldedWall);
    // 높이, 이름표
    B621.en="Kwanjeong Library";B621.fl=8;B621.floorSource="서울대 중앙도서관 층별안내 8층";B621.ground=gMinStrip;B621.h=B621.H=yT-gMinStrip;B621.top=yT;if(B621.labelS)B621.labelS.position.y=yT+5;
    // 충돌: 포털 부분을 비우고(지나갈 수 있게) 띠의 북동쪽만 b.p, 남서쪽 코어는 buildingAt 감싸기로
    const keep=pS.filter(q=>uOf(q[0],q[1])>PU1+1);const np=[PU(PU1,0),PU(PU1,vMax)];
    const nP=keep.length>=2?clean(np.concat(keep)):null;
    if(nP&&nP.length>=3){const ctr=[0,0];for(const q of nP){ctr[0]+=q[0]/nP.length;ctr[1]+=q[1]/nP.length;}
      const ord=nP.slice().sort((a,b)=>Math.atan2(a[1]-ctr[1],a[0]-ctr[0])-Math.atan2(b[1]-ctr[1],b[0]-ctr[0]));
      // 북동쪽 띠 + 남서쪽 코어를 한 고리로(두 조각을 같은 선분으로 오가 잇는다: 짝홀 판정에서 그 선분은 상쇄). 그래서 index.html 의 플레이어 충돌도 코어를 막는다
      const ring=ord.concat([ord[0]],coreR,[coreR[0]]);
      B621._clibP=B621.p;B621.p=ring;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of ring){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}B621.bb=[x0,z0,x1,z1];}
    API.core=coreR;API.base=baseR;}

  /* ── 본관 ── */
  {const p=clean(B62.p);const s=Math.sign(area(p))||1;const {ground,g25,top:T0}=BuildingGeometry.libraryRoof("62",p,hAt,threshold);
    // 패독 단면도(1972)의 상부 층 간격 4.5m를 기준으로 근사한다. 옥상 바닥은 관정관 5층과 잇는다.
    const FLR=4.5,wallTop=T0-1.1,yRf=T0-1.0;
    U.uTop.value=wallTop;U.uFloor.value=FLR;
    const A=Acc(),edges=[],distant=Acc(128),g=(x,z)=>foundation(x,z)-.8;
    const nOf=(a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);return [s*dz/L,-s*dx/L];};
    let inner=null;for(const d of [3.2,2.6,2.0])if(!inner)inner=inset(p,d);
    const fyA=y=>y;
    // 지면의 굴곡을 그대로 천장에 옮기지 않는다. 창 한 칸 단위로 층을 정하고 같은 높이는 한 면으로 묶는다.
    const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    // 통로 입구의 회랑 하부가 계단 위 천장을 침범하지 않게 한다.
    const passage=tunnelProfile(TN,hAt,surface);
    const clearance=q=>{
      if(!TN.inBand(...q,1))return hAt(...q)+2.3;
      const [s]=TN.sd(...q);
      return Math.max(hAt(...q)+4.1,TN.ceilAt(s)+.05);
    };
    const levels=inner&&p.map((a,i)=>{
      const c=p[(i+1)%p.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]),count=bayCount(L,L<10.5);
      const datum=wallTop-.55;
      if(porch&&i>=11)return Array(count).fill(datum-ACRO_ROWS*FLR);
      return Array.from({length:count},(_,b)=>{
        const y=Math.max(clearance(lerp(a,c,b/count)),clearance(lerp(a,c,(b+.5)/count)),clearance(lerp(a,c,(b+1)/count)));
        return datum-clamp(Math.floor((datum-y)/FLR),1,5)*FLR;
      });
    });
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length,a=p[i],c=p[j],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.05)continue;
      const joint=porch&&i>=11&&levels?p[12]:null;
      const n=nOf(a,c),louv=L<10.5,k=joint?35:louv?11:10,first=s>0?c:a,last=s>0?a:c;
      const pitch=L/bayCount(L,louv),off=first[1]*n[0]-first[0]*n[1];
      const row=levels&&levels[i];
      edges.push([first,last,n,g,wallTop,T0,FLR,louv,row&&s>0?row.slice().reverse():row,joint]);
      if(!row)wallG(distant,first,last,g,()=>T0,n,k,fyA,6,off,pitch);
      else{
        const prev=levels[(i+p.length-1)%p.length];
        let bottom=prev[prev.length-1];
        for(let b=0,end;b<row.length;b=end){
          const y=row[b];
          end=b+1;while(end<row.length&&row[end]===y)end++;
          const u=b/row.length,v=end/row.length;
          const x0=lerp(a,c,u),x1=lerp(a,c,v),q0=lerp(inner[i],inner[j],u),q1=lerp(inner[i],inner[j],v);
          wall(distant,x0,x1,y,y,T0,T0,n,k,fyA,off,pitch);
          const soffit=[x0,x1,q1,q0];
          face4(A,soffit.map(([x,z])=>[x,y,z]),[0,-1,0],soffit,15);
          if(bottom!==y){
            const low=Math.min(bottom,y),high=Math.max(bottom,y);
            wall(A,x0,q0,low,low,high,high,y>bottom?nOf(x0,q0):nOf(q0,x0),12,fyA);
          }
          for(const [v0,v1] of cutBand(q0,q1))wallG(A,v0,v1,g,()=>y,n,14,(h,foot)=>h-foot-.8,4,i*3.1);
          bottom=y;
        }
      }
      if(joint)continue;
      // 층간 차양은 한쪽 끝이라도 회랑에 뜨는 층에는 달지 않는다.
      const ymin=row?Math.max(...row):Math.max(hAt(...a),hAt(...c));
      for(let f=1;f<12;f++){const y=wallTop-f*FLR;if(y<ymin+.5)break;
        const o=0.6;const a2=[a[0]+n[0]*o,a[1]+n[1]*o],c2=[c[0]+n[0]*o,c[1]+n[1]*o];
        // 이웃 변과 모서리가 이어지게: 마이터 대신 모서리에서 양쪽으로 o 만큼 늘림
        const e=[(c[0]-a[0])/L,(c[1]-a[1])/L];const a3=[a2[0]-e[0]*o,a2[1]-e[1]*o],c3=[c2[0]+e[0]*o,c2[1]+e[1]*o];
        wall(A,a3,c3,y-0.55,y-0.55,y+0.05,y+0.05,n,12,fyA);
        face4(A,[[a[0],y+0.05,a[1]],[c[0],y+0.05,c[1]],[c3[0],y+0.05,c3[1]],[a3[0],y+0.05,a3[1]]],[0,1,0],[[0,0],[L,0],[L,o],[0,o]],12);
        face4(A,[[a[0],y-0.55,a[1]],[c[0],y-0.55,c[1]],[c3[0],y-0.55,c3[1]],[a3[0],y-0.55,a3[1]]],[0,-1,0],[[0,0],[L,0],[L,o],[0,o]],12);}}
    // 파라펫 안쪽, 두겁, 옥상
    const ip=offsetRaw(p,0.35);cap(A,ip,null,yRf,true,13);cap(A,p,[ip],T0,true,12);
    for(let i=0;i<ip.length;i++){const a=ip[i],c=ip[(i+1)%ip.length];const n=nOf(a,c);wall(A,a,c,yRf,yRf,T0,T0,[-n[0],-n[1]],12,fyA);}
    // 기둥 밑면 전체가 경사면에 묻히도록 하고, 기둥 머리는 수평 보에 닿게 한다.
    if(levels)for(let i=0;i<p.length;i++){
      if(porch&&i>=11)continue;
      const a=p[i],c=p[(i+1)%p.length],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<4)continue;
      const n=nOf(a,c),m=Math.max(1,Math.round(L/6.5)),row=levels[i];
      for(let j=0;j<=m;j++){
        if((j===0||j===m)&&L<8)continue;
        const t=j/m,x=a[0]+dx*t-n[0]*.6,z=a[1]+dz*t-n[1]*.6;if(TN.inBand(x,z,.9))continue;
        const top=row[Math.min(row.length-1,Math.floor(t*row.length))];
        let foot=foundation(x,z);
        for(const u of [-.48,.48])for(const v of [-.48,.48])foot=Math.min(foot,foundation(x+u*n[0]+v*n[1],z+u*n[1]-v*n[0]));
        COLS.push([x,foot-.3,z,.95,top-foot+.3,.95,Math.atan2(dx,dz),0xd8d3c8]);
      }
    }
    if(porch&&levels){
      const {at,bay,mid,yaw,door,side,front,post}=porch;
      const a=Math.sin(yaw),b=Math.cos(yaw),base=surface(...at(door,2.8));
      const sill=base+.154,soffit=wallTop-.55-ACRO_ROWS*FLR;
      const block=(u,v,w,d,y0,y1,color)=>{
        const [x,z]=at(u,v);COLS.push([x,y0,z,d,y1-y0,w,yaw,color]);
      };
      // The columns form one continuous row across the two mapped edges.
      // Keep the sill, spandrel and the windows above it horizontal.
      for(let i=0;i<10;i++){
        const u=mid+(i-4.5)*bay;
        let foot=base-.44;
        for(const du of [-.53,.53])for(const v of [1.64,2.76])
          foot=Math.min(foot,foundation(...at(u+du,v))-.25);
        block(u,2.2,1.02,1.04,foot,soffit,0xf2f2eb);
      }
      block(mid,3.05,bay*9,.37,sill+2.54,soffit-1.32,0xbcbfbd);
      block(mid,3.01,bay*9,.52,sill+2.5,sill+2.58,0x6a7474);

      // A sheltered pair of glass doors under the sixth full bay.
      const white=0xffffff,bronze=0x445052;
      const glass=(u,v,du,dv,n)=>{
        const start=at(door+u,v),end=at(door+u+du,v+dv);
        const off=-start[0]*n[1]+start[1]*n[0];
        wall(A,start,end,sill-.085,sill-.085,sill+2.64,sill+2.64,n,14,h=>h-sill+.46,off,.75);
      };
      // Recess the middle pair. The side panels, mullions and the two
      // access lanes are real geometry, also visible on the low tier.
      for(const sign of [-1,1]){
        glass(sign*1.2,1.72,sign*1.2,0,[-b,a]);
        glass(sign*2.4,1.72,0,1.5,[a*sign,b*sign]);
        block(door+sign*1.19,2.45,.095,1.52,sill,sill+2.56,bronze);
        block(door+sign*2.4,1.70,.095,.12,sill,sill+2.56,bronze);
        block(door+sign*1.8,1.65,1.14,.018,sill+1.1,sill+1.153,0xe5eaeb);
      }
      for(const i of [-1,0,1]){
        const u=door+i*1.01;
        block(u,2.56,.17,1.09,sill,sill+.92,0x929d9b);
        block(u,2.56,.21,1.13,sill+.92,sill+.982,bronze);
        block(u,2.09,.12,.12,sill+.982,sill+1.01,0x8bebc5);
      }
      block(door,1.71,4.88,.17,sill+2.46,sill+2.59,bronze);
      block(door,2.43,4.9,1.56,sill+2.57,sill+2.87,0xa6b2b1);
      block(door,1.71,4.9,.19,sill,sill+.035,0x909992);

      // The light fascia projects over the top of the right-hand stair.
      const under=sill+2.74,width=5.48,end=front-.55,depth=2.4-end;
      block(door,end+depth/2,width,depth,under,under+.225,white);
      block(door,end+depth/2,width+.11,depth+.11,under+.225,under+.317,white);
      for(const sign of [-1,1])for(const v of [front,1.29]){
        const u=door+sign*side;
        block(u,v,post,post,Math.min(base,foundation(...at(u,v)))-.4,under,white);
      }
      // The same granite surface supports the visible feet and the door.
      const [x,z]=at(mid,.82);
      boxInto(STEP,x,z,yaw,5.12,5.4*bay,base-.53,sill);
      addWalk(x,z,yaw,5.12,5.4*bay,sill,"forecourt");
      const [cx,cz]=at(door,end+depth/2);
      porchLimit=(target,dx,dz,dy,dist)=>{
        if(dy<=0||target.y>=under||B62.collapsed)return dist;
        const t=(under-target.y)/dy;
        if(t>dist+.35)return dist;
        const x=target.x+t*dx-cx,z=target.z+t*dz-cz;
        return Math.abs(x*a+z*b)<width/2+.18&&Math.abs(x*b-z*a)<depth/2+.18
          ?Math.min(dist,Math.max(1.15,t-.45)):dist;
      };
    }
    // Gate 9 opens onto the main library's roof garden on Kwanjeong 5F.
    const yard=BuildingGeometry.libraryGarden(),[west,east,rim]=yard.edge;
    const toRoof=(x,z)=>PU(U1-46.875-x,V1-15-z);
    const pitch=Math.atan2(-ax[1],ax[0]);
    const piece=(x,z,w,d,y,h,col)=>{
      const [a,b]=toRoof(x,z);
      ROOFI.push([a,yRf+y,b,w,h,d,pitch,col]);
    };
    const terrace=(x0,x1,z0,z1,h)=>{
      const corners=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
      const pts=corners.map(([x,z])=>{const [a,b]=toRoof(x,z);return [a,yRf+h,b];});
      face4(A,pts,[0,1,0],corners,6);
    };
    terrace(west,east,13.1,yard.lip,.024);
    terrace(west,east,yard.crest,rim,yard.deck+.024);
    terrace(-10.8,yard.gate[0],3,13.1,.024);
    for(const [a,b,z0,z1] of yard.beds){
      const h=z0>20?1.02:.84;
      piece((a+b)/2,(z0+z1)/2,b-a,z1-z0,0,h,0x454442);
      piece((a+b)/2,(z0+z1)/2,b-a-.14,z1-z0-.14,h,.07,0x67783d);
    }
    for(const x of yard.stairs)for(let i=0;i<yard.rises;i++)
      piece(x,yard.lip+(i+.5)*yard.run,yard.width,yard.run,0,(i+1)*yard.step+.024,0x8a613d);
    for(const [x,z] of yard.benches){
      piece(x,z,6,.64,.33,.15,0x945826);
      for(const dx of [-2.4,2.4])piece(x+dx,z,.12,.53,0,.33,0x393738);
    }
    for(const [x,z,h] of yard.trees){
      const [a,b]=toRoof(x,z),foot=z>20?1.09:.91;
      piece(x,z,.114,.114,foot,h*.76,0x84745b);
      roofTrees.push([a,yRf+foot+h*.68,b,.52,h*.365,.47,x,h>2.62?0x65873a:0x779740]);
    }
    for(const x of [west,east])piece(x,32.35,.12,rim-yard.lip,0,1.67,0x505355);
    piece((west+east)/2,rim,east-west,.13,0,1.71,0x565956);
    const lobby=(a,b,front)=>{
      const points=[[a,2.55],[b,2.55],[b,front],[a,front]].map(p=>toRoof(...p));
      cap(A,points,null,yRf+4.9,true,13);
      for(let i=0;i<4;i++){
        const p=points[i],q=points[(i+1)%4];
        const len=Math.hypot(q[0]-p[0],q[1]-p[1]);
        const n=[(q[1]-p[1])/len,(p[0]-q[0])/len];
        wall(A,p,q,yRf,yRf,yRf+4.66,yRf+4.66,n,26,y=>y-yRf);
        wall(A,p,q,yRf+4.66,yRf+4.66,yRf+4.9,yRf+4.9,n,4,y=>y);
      }
    };
    lobby(-11.4,yard.gate[0],3.55);
    lobby(yard.gate[0],57.5,13.05);
    API.garden={floor:yRf,door:toRoof(...yard.gate),lawn:yard.lawn,trees:yard.trees.length};
    // 옥상 설비, 안테나(앞쪽 날개)
    // The two pale, square plant rooms are separated by an open length of roof.
    const RY=yRf,ry0=Math.atan2(ax[0],ax[1]);
    for(const [a,b] of yard.plant){
      const [x,z]=toRoof(a,b);
      ROOFI.push([x,RY,z,15.1,4.05,15.4,ry0,0xc4c0b8]);
      ROOFI.push([x,RY+4.05,z,15.45,.19,15.72,ry0,0xe0dcd1]);
      const back=[x-nn[0]*4.3,z-nn[1]*4.3];
      ROOFI.push([back[0],RY+4.24,back[1],5.9,1.15,6.85,ry0,0xb9b5a9]);
      for(let k=0;k<7;k++){
        const u=k*.76-2.28;
        ROOFI.push([x+ax[0]*u+nn[0]*7.64,RY+.60,z+ax[1]*u+nn[1]*7.64,.13,2.46,.36,ry0,0x626460]);
      }
    }
    {let fa=p[0],fd=1e9;for(const q of p){const [u,v]=UV(q[0],q[1]);const d=uOf(q[0],q[1])+(-v)*0.2;if(d<fd){fd=d;fa=q;}}// 포털에서 먼, 앞 날개 꼭짓점 쪽
      const cx=fa[0]+(B62.c[0]-fa[0])*0.12,cz=fa[1]+(B62.c[1]-fa[1])*0.12;if(!window.RoofKit?.own("62")&&pip(cx,cz,p)){ROOFI.push([cx,RY,cz,0.22,9,0.22,0,0x9ea4a8]);ROOFI.push([cx+2.2,RY,cz+1.5,0.16,6,0.16,0,0x9ea4a8]);ROOFI.push([cx+1.1,RY,cz+0.7,1.6,1.4,1.2,ry0,0xc0c0bb]);}}
    // 본관 아래 통로 바닥과 석재 벽, 천장과 입구 인방
    {const {NS,tops,gmins,jOf,ceilAt}=passage;
      const ry=Math.atan2(TN.t[0],TN.t[1]);let run=null,nT=0;
      const flush=()=>{if(!run)return;const s0=run.j0*TN.L/NS,s1=(run.j1+1)*TN.L/NS,sm=(s0+s1)/2;const q=TN.at(sm,0);
        boxInto(STEP,q[0],q[1],ry,TN.hw*2+0.5,s1-s0+0.02,run.gmin-0.6,run.top);
        // 회전 좌표를 왕복해도 벽과 디딤판이 만나는 선을 포함한다.
        const step=addWalk(q[0],q[1],ry,TN.hw*2+1e-6,s1-s0+.02,run.top,"tunnel");
        step.openSlope=s0<TN.sIn||s1>TN.sOut;nT++;run=null;};
      for(let j=0;j<NS;j++){if(run&&Math.abs(run.top-tops[j])<1e-3){run.j1=j;run.gmin=Math.min(run.gmin,gmins[j]);}else{flush();run={j0:j,j1:j,top:tops[j],gmin:gmins[j]};}}flush();
      const sA=Math.max(0,TN.sIn-0.2),sB=Math.min(TN.L,TN.sOut+0.2);const st=[];for(let s=sA;s<sB;s+=2)st.push(s);st.push(sB);
      // 통로 천장을 이루는 같은 2m 간격의 단면을 쓴다. 두 입구 바깥 7m에서 서서히 풀어 준다.
      const overhead=st.map(ceilAt);
      const xMin=Math.min(TN.a[0],TN.b[0])-10,xMax=Math.max(TN.a[0],TN.b[0])+10;
      const zMin=Math.min(TN.a[1],TN.b[1])-10,zMax=Math.max(TN.a[1],TN.b[1])+10;
      const ceiling=s=>{
        const i=clamp(Math.floor((s-sA)*.5),0,st.length-2);
        return overhead[i]+(overhead[i+1]-overhead[i])*clamp((s-st[i])/(st[i+1]-st[i]),0,1);
      };
      TN.cameraLimit=(target,dx,dz,dy,dist)=>{
        if(porchLimit&&target.x>49&&target.x<81&&target.z>266&&target.z<299)
          dist=porchLimit(target,dx,dz,dy,dist);
        if(target.x<xMin||target.x>xMax||target.z<zMin||target.z>zMax||B62.collapsed)return dist;
        const x=target.x-TN.a[0],z=target.z-TN.a[1],s=x*TN.t[0]+z*TN.t[1];
        const edge=Math.max(sA-s,s-sB,0)/7;
        if(edge>=1||Math.abs(x*TN.l[0]+z*TN.l[1])>=TN.hw)return dist;
        // 카메라가 천장을 뚫기 직전의 거리를 보간한다. 보행면과 사용자의 줌 설정은 바꾸지 않는다.
        let a=ceiling(s)-target.y-.38;
        if(a<=0||a>5)return dist;
        const ds=dx*TN.t[0]+dz*TN.t[1];
        for(let q=0;q<dist;){
          const r=Math.min(dist,q+2),b=ceiling(s+ds*r)-target.y-dy*r-.38;
          if(b<=0){
            const hit=Math.max(1.15,q+(r-q)*a/(a-b));
            return hit+(dist-hit)*edge*edge*(3-2*edge);
          }
          q=r;a=b;
        }
        return dist;
      };
      for(let i=0;i+1<st.length;i++){const s0=st[i],s1=st[i+1];let fmin=1e9;for(let j=jOf(s0);j<=jOf(s1);j++)fmin=Math.min(fmin,tops[j]);const c0=overhead[i],c1=overhead[i+1],f0=TN.floorAt(s0),f1=TN.floorAt(s1);
        for(const sg of [-1,1]){const d=sg*TN.hw;const p0=TN.at(s0,d),p1=TN.at(s1,d);const N=[-sg*TN.l[0],0,-sg*TN.l[1]];
          face4(A,[[p0[0],fmin-0.3,p0[1]],[p1[0],fmin-0.3,p1[1]],[p1[0],c1,p1[1]],[p0[0],c0,p0[1]]],N,[[s0,fmin-0.3-f0],[s1,fmin-0.3-f1],[s1,c1-f1],[s0,c0-f0]],16);}
        const a0=TN.at(s0,-TN.hw),a1=TN.at(s1,-TN.hw),b0=TN.at(s0,TN.hw),b1=TN.at(s1,TN.hw);
        face4(A,[[a0[0],c0,a0[1]],[a1[0],c1,a1[1]],[b1[0],c1,b1[1]],[b0[0],c0,b0[1]]],[0,-1,0],[[s0,-TN.hw],[s1,-TN.hw],[s1,TN.hw],[s0,TN.hw]],17);}
      for(const [s,sg] of [[sA,-1],[sB,1]]){const c=ceilAt(s),q=TN.at(s,0),top=Math.max(c+0.4,Math.min(hAt(q[0],q[1])+4.5,wallTop-3)+0.3);const p0=TN.at(s,-TN.hw-0.3),p1=TN.at(s,TN.hw+0.3);
        face4(A,[[p0[0],c,p0[1]],[p1[0],c,p1[1]],[p1[0],top,p1[1]],[p0[0],top,p0[1]]],[sg*TN.t[0],0,sg*TN.t[1]],[[-TN.hw,0],[TN.hw,0],[TN.hw,top-c],[-TN.hw,top-c]],5);}
      API.stats.tunnelTreads=nT;API.stats.tunnelLen=+(sB-sA).toFixed(1);API.stats.tunnelRise=+(tops[NS-1]-tops[0]).toFixed(2);}
    installFacade(B62,A,distant,edges,mainLibraryWindows);
    B62.fl=6;B62.floorSource="서울대 62동 공간 도면 · 본관 6층";
    B62.ground=ground;B62.h=B62.H=T0-ground;B62.top=T0;if(B62.labelS)B62.labelS.position.y=T0+5;
    // 충돌: 통로 띠(|d| < 폭/2)를 비운 두 조각을 한 고리로(같은 선분 왕복으로 이어 짝홀 판정에서 상쇄). index.html 의 플레이어 충돌이 b.p 를 그대로 쓴다
    {const clipH=(poly,sg)=>{const out=[];const f=q=>sg*TN.sd(q[0],q[1])[1]-TN.hw;for(let i=0;i<poly.length;i++){const P0=poly[i],P1=poly[(i+1)%poly.length];const f0=f(P0),f1=f(P1);if(f0>=0)out.push(P0);
        if((f0>=0)!==(f1>=0)){const t=f0/(f0-f1);out.push([P0[0]+(P1[0]-P0[0])*t,P0[1]+(P1[1]-P0[1])*t]);}}return clean(out);};
      const PA=clipH(p,1),PB=clipH(p,-1);const ring=PA.length>=3&&PB.length>=3?PA.concat([PA[0]],PB,[PB[0]]):PA.length>=3?PA:PB;
      if(ring.length>=3){B62._clibP=B62.p;B62.p=ring;}}
    API.main={T0,g25,inner:!!inner};}

  /* ── 포털 터널 계단: OSM 계단 선을 따라 폭 12m(사진 lib-ref3 비율: 개구부를 거의 다 채움), 디딤 0.4m, 단 높이 0.16m 로 지형을 계단화(같은 높이는 참으로 합침).
     디딤판마다 걷는 높이를 등록해 캐릭터가 단을 따라 오른다. 손잡이: 양 끝 + 가운데 두 줄(세 갈래), 0.95m 높이 스테인리스 ── */
  {const W=12,TD=0.4,RS=0.16;let n=0;const RAILC=0xb9bec3;
    for(let i=0;i+1<tun.length;i++){const a=tun[i],c=tun[i+1];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.5)continue;const ry=Math.atan2(dx,dz);
      const m=Math.max(1,Math.round(L/TD));let run=null;const runs=[];
      const flush=()=>{if(!run)return;const tm=(run.t0+run.t1)/2;const x=a[0]+dx*tm,z=a[1]+dz*tm;const len=(run.t1-run.t0)*L;
        boxInto(STEP,x,z,ry,W,len+0.02,run.gmin-0.6,run.top);addWalk(x,z,ry,W,len+0.02,run.top,"portal");runs.push(run);n++;run=null;};
      for(let j=0;j<m;j++){const t0=j/m,t1=(j+1)/m,tm=(t0+t1)/2;const x=a[0]+dx*tm,z=a[1]+dz*tm;
        let gmax=-1e9,gmin=1e9;for(const sx of [-W/2,-W/4,0,W/4,W/2]){const ux=dz/L*sx,uz=-dx/L*sx;const h=hAt(x+ux,z+uz);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
        const top=Math.ceil((gmax+0.03)/RS)*RS;
        if(run&&Math.abs(run.top-top)<1e-3){run.t1=t1;run.gmin=Math.min(run.gmin,gmin);}else{flush();run={t0,t1,top,gmin};}}
      flush();
      const topAt=t=>{const f=t/L;for(const r of runs)if(f>=r.t0-1e-6&&f<=r.t1+1e-6)return r.top;return runs.length?runs[runs.length-1].top:hAt(a[0],a[1]);};
      for(const o of [-W/2+0.3,-W/6,W/6,W/2-0.3]){const ox=dz/L*o,oz=-dx/L*o;
        for(let t=0.4;t<=L-0.3;t+=2.4){const x=a[0]+dx/L*t+ox,z=a[1]+dz/L*t+oz;const y=topAt(t);COLS.push([x,y,z,0.06,0.95,0.06,ry,RAILC]);}
        const t0=0.4,t1=L-0.3,ya=topAt(t0)+0.92,yb=topAt(t1)+0.92,hl=Math.hypot(t1-t0,yb-ya),tm=(t0+t1)/2;
        COLS.push([a[0]+dx/L*tm+ox,(ya+yb)/2-0.03,a[1]+dz/L*tm+oz,0.06,0.06,hl,ry,RAILC,-Math.atan2(yb-ya,t1-t0)]);}}
    API.stats.treads=n;}

  /* ═════ 도서관 둘레: 중도 계단 걷기 높이와 옆벽, 본관 앞 정원(둥근 향나무, 관목), 원형 화단 은행나무, 도라지(도서관 라운지) ═════ */
  const EX2=[];const BASE=G.BASE||40;
  // landmarks.js 계단 빌더와 같은 높이 규칙(바닥 메시 삼각형 보간 gH, STEP_LIFT 0.14, stairPlan)
  const HM=D0.hm,BD=D0.bounds;
  const gH=(x,z)=>{if(!HM||!BD)return hAt(x,z);const [X0,Z0,X1,Z1]=BD,GN=HM.n,HV=HM.v;const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
    const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;};
  const stairPlan=(L2,dh)=>{let n;if(L2<12)n=Math.max(2,Math.round(L2/0.42));else n=clamp(Math.round(dh/0.13),Math.ceil(L2/4.5),Math.floor(L2/0.4));n=Math.min(n,70);
    const rise=clamp(dh/n,L2>18?0.1:0.07,Math.max(dh+0.5,L2>18?n*0.1:0)/n);return {n,rise,d:L2/n};};
  const CL=[(B62.c[0]+B621.c[0])/2,(B62.c[1]+B621.c[1])/2];const BIG=[];let nStepW=0;
  for(const r of (D0.r||[])){if(r.t!=="steps"||r.tu)continue;
    for(let i=1;i<r.p.length;i++){let a=r.p[i-1],b=r.p[i];const L2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L2<1.2)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      if(Math.hypot(mx-CL[0],mz-CL[1])>280||G.buildingAt(mx,mz,0.6))continue;
      if(window.Roads?.animalStairFor?.(a,b))continue;// 69동 도로 계단은 실측한 양쪽 차도 높이에 연결한다.
      if(window.LibStair&&LibStair.owns(a,b))continue;// 중도 대계단은 lib-stairs.js 가 짓고 걷는 높이도 맡는다(?libstairs=0 이면 예전대로)
      const stairGround=window.Roads?.groundHeight||gH;
      let ya=stairGround(...a),yb=stairGround(...b);if(ya>yb){[a,b]=[b,a];[ya,yb]=[yb,ya];}const S=stairPlan(L2,yb-ya);const W=L2>30?10:L2>18?5:2.8;
      const ux=(b[0]-a[0])/L2,uz=(b[1]-a[1])/L2,ry=Math.atan2(ux,uz);
      const top=lz=>ya+0.14+Math.min(S.n,Math.max(0,Math.floor((lz+L2/2)/S.d))+1)*S.rise;
      const w=addWalk(mx,mz,ry,W,L2,top,"steps");nStepW++;
      w.start=r.p[i-1];w.acro=!!window.Landmarks?.acroStair?.(a,b);
      if(W>=10){const o={a,b,L2,ux,uz,ya,yb,S,W,ry,mx,mz,w,library:w.acro||edgeDist(mx,mz,p62)<28};w.big=o;BIG.push(o);}}}
  API.stats.stepWalk=nStepW;API.stats.bigSteps=BIG.length;
  // 사진 lib-ref4 의 대계단(학생회관 앞에서 원형 광장, 관정관 포털 쪽으로 오르는 계단): 중점이 (42,343) 근처인 넓은 계단
  const REF4=BIG.filter(o=>Math.hypot(o.mx-42.5,o.mz-343)<14);
  for(const o of REF4){// 양옆 화강석 옆벽(경사 상판), 아래 끝은 땅속으로
    for(const sg of [-1,1]){const ox=-o.uz*sg*(o.W/2+0.28),oz=o.ux*sg*(o.W/2+0.28);const y0=o.ya+0.62,y1=o.yb+0.62,hl=o.L2+0.4;
      COLS.push([o.mx+ox,(y0+y1)/2-0.75,o.mz+oz,0.42,0.9,hl,o.ry,0xcfc9bd,-Math.atan2(y1-y0,o.L2)]);
      COLS.push([o.mx+ox,(y0+y1)/2-0.06,o.mz+oz,0.5,0.08,hl+0.05,o.ry,0xb9b3a7,-Math.atan2(y1-y0,o.L2)]);}}

  /* 정원: 본관 앞(대계단과 본관 사이)과 대계단 건너편. 둥근 향나무(토피어리)와 낮은 관목 무더기. 길, 광장, 건물, 도로를 피한다. InstancedMesh 1개 */
  const ACRO=[[1,262],[63,202],[104,247],[64,288],[39,311],[6,321],[-15,278]];
  const CPm=[[50.7,341.1],[65.4,356.6],[52.1,368.7],[37.6,353.1],[43.9,347.6]];const CC=[CPm.reduce((s,q)=>s+q[0],0)/5,CPm.reduce((s,q)=>s+q[1],0)/5];
  const PATHS=[];for(const r of (D0.r||[])){if(/trunk|primary$/.test(r.t))continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(Math.hypot(m[0]-CL[0],m[1]-CL[1])<200)PATHS.push([a,b,r.t==="steps"?(Math.hypot(b[0]-a[0],b[1]-a[1])>30?5.6:Math.hypot(b[0]-a[0],b[1]-a[1])>18?3.2:2):2.2]);}}
  const nearPath=(x,z)=>{for(const [a,b,w] of PATHS)if(segD(x,z,a,b)<w)return true;return false;};
  const RD=window.Roads;const onRoad=(x,z)=>!!(RD&&RD.ready&&((RD.isRoad&&RD.isRoad(x,z))||(RD.isSidewalk&&RD.isSidewalk(x,z))||(RD.isCrosswalk&&RD.isCrosswalk(x,z))));
  const TOPI=[];sd=4077;
  const gardenOK=(x,z)=>!(G.buildingAt(x,z,1.3)||pip(x,z,ACRO)||Math.hypot(x-CC[0],z-CC[1])<16||nearPath(x,z)||onRoad(x,z)||TN.inBand(x,z,2));
  for(const o of REF4){for(let t=-2;t<o.L2+6;t+=1.6)for(const sg of [-1,1])for(let dd=o.W/2+1.6;dd<o.W/2+15;dd+=1.5){
      const jx=(rnd()-0.5)*0.9,jz=(rnd()-0.5)*0.9;const x=o.a[0]+o.ux*t-o.uz*sg*dd+jx,z=o.a[1]+o.uz*t+o.ux*sg*dd+jz;
      const cl=Math.sin(x*0.45)*Math.cos(z*0.38)+0.35*Math.sin(x*1.3+z*0.7);if(cl<-0.2||rnd()<0.25)continue;if(!gardenOK(x,z))continue;
      const juni=rnd()<0.55;const s=juni?0.6+rnd()*0.45:0.4+rnd()*0.3;const g=gH(x,z);
      TOPI.push([x,g+s*(juni?0.72:0.45),z,s*(juni?1.0:1.35),s*(juni?0.86:0.6),s*(juni?1.0:1.2),rnd()*6,juni?(rnd()<0.5?0x34552f:0x3d6236):(rnd()<0.5?0x4f7a3a:0x5d8742)]);}}
  if(TOPI.length>220)TOPI.length=220;
  // Keep the random sequence outside the work area unchanged.
  for(let i=TOPI.length-1;i>=0;i--){
    const [x,,z]=TOPI[i],v=UV(x,z)[1]-gateV;
    if(v>-19.4&&v<depth+1.2&&Math.abs(uOf(x,z)-gateU)<15.2)TOPI.splice(i,1);
  }
  TOPI.push(...roofTrees);
  if(TOPI.length){const geo=new T.IcosahedronGeometry(1,1);const tm=new T.MeshLambertMaterial({color:0xffffff});const im=new T.InstancedMesh(geo,tm,TOPI.length);const o3=new T.Object3D(),col=new T.Color();
    TOPI.forEach((r,i)=>{o3.position.set(r[0],r[1],r[2]);o3.rotation.set(0,r[6],0);o3.scale.set(r[3],r[4],r[5]);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);im.setColorAt(i,col.set(r[7]));});
    im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);EX2.push(im);}
  API.stats.topiary=TOPI.length;

  /* ── 도라지 아틀라스(캔버스 512, 내려받는 파일 0): 나무 데크, 격자 천장 + 다운라이트, 스테인리스, 표지판, 흰 칸, 빛 칸 ── */
  const AT=512;const [acv,ag]=cv(AT),[ecv,eg]=cv(AT);eg.fillStyle="#000";eg.fillRect(0,0,AT,AT);
  const RG=(x,y,w,h)=>({u0:(x+2)/AT,u1:(x+w-2)/AT,v0:1-(y+h-2)/AT,v1:1-(y+2)/AT});
  {sd=909;// 데크(2m 칸에 판 14장): 회갈색 판, 판마다 색차, 판 사이 어두운 틈, 나뭇결
    for(let i=0;i<14;i++){const y=i*256/14;const v=0.85+rnd()*0.3;ag.fillStyle=`rgb(${Math.round(122*v)},${Math.round(106*v)},${Math.round(90*v)})`;ag.fillRect(0,y,256,256/14);
      for(let k=0;k<30;k++){ag.fillStyle=`rgba(60,45,35,${0.05+rnd()*0.08})`;ag.fillRect(rnd()*256,y+rnd()*256/14,20+rnd()*60,1);}
      ag.fillStyle="rgba(30,24,20,.85)";ag.fillRect(0,y,256,1.6);const cut=rnd()*256;ag.fillRect(cut,y,1.5,256/14);}}
  {// 천장(2.4m 칸): 흰 판 0.6m 격자, 가운데 원형 다운라이트
    ag.fillStyle="#e9e7e2";ag.fillRect(256,0,256,256);ag.strokeStyle="rgba(150,148,142,.6)";ag.lineWidth=1.2;for(let i=0;i<=4;i++){ag.beginPath();ag.moveTo(256+i*64,0);ag.lineTo(256+i*64,256);ag.stroke();ag.beginPath();ag.moveTo(256,i*64);ag.lineTo(512,i*64);ag.stroke();}
    ag.fillStyle="#bdbab4";ag.beginPath();ag.arc(384,128,13,0,7);ag.fill();ag.fillStyle="#fffaf0";ag.beginPath();ag.arc(384,128,10,0,7);ag.fill();
    eg.fillStyle="#fff6e4";eg.beginPath();eg.arc(384,128,10,0,7);eg.fill();}
  {// 스테인리스(분리수거함 앞면: 투입구 셋)
    const gr=ag.createLinearGradient(0,256,256,256);gr.addColorStop(0,"#b9bdc1");gr.addColorStop(0.5,"#d9dcdf");gr.addColorStop(1,"#aeb2b6");ag.fillStyle=gr;ag.fillRect(0,256,256,128);
    for(let i=0;i<120;i++){ag.fillStyle=`rgba(255,255,255,${rnd()*0.12})`;ag.fillRect(rnd()*256,256,1,128);}
    for(let i=0;i<3;i++){const x=12+i*82;ag.fillStyle="#2b2d30";ag.fillRect(x+10,272,60,28);ag.fillStyle="#555a5f";ag.fillRect(x+4,268,72,3);ag.fillStyle="#7c8186";ag.fillRect(x+3,256,2,128);
      ag.fillStyle=["#2f7fbf","#3a9a5a","#c9922e"][i];ag.fillRect(x+22,312,36,10);}}
  {// 표지판 '도라지'
    ag.fillStyle="#3b3e42";ag.fillRect(256,256,256,128);ag.strokeStyle="#9aa0a6";ag.lineWidth=3;ag.strokeRect(262,262,244,116);
    ag.fillStyle="#f2f0ea";ag.font="bold 58px 'Noto Sans KR','Malgun Gothic',sans-serif";ag.textAlign="center";ag.textBaseline="middle";ag.fillText("도 라 지",384,322);}
  ag.fillStyle="#ffffff";ag.fillRect(0,384,256,128);eg.fillStyle="#ffffff";eg.fillRect(132,388,120,120);
  const R_WOOD=RG(0,0,256,256),R_CEIL=RG(256,0,256,256),R_STEEL=RG(0,256,256,128),R_SIGN=RG(256,256,256,128),R_WHITE=RG(0,388,120,120),R_GLOW=RG(132,388,120,120);
  // The existing atlas has one unused rectangle. Letter the small
  // plaque beside the glass without a second texture or a sprite.
  const gateLabel=window.I18N?.L?.("관정관","Kwanjeong")||"관정관";
  ag.fillStyle="#514d49";ag.fillRect(256,384,256,128);
  ag.textAlign="left";ag.textBaseline="middle";ag.fillStyle="#e6d6ae";
  ag.font="600 41px sans-serif";ag.fillText(gateLabel,276,426,214);
  ag.fillStyle="#e6dbc1";ag.font="500 24px sans-serif";ag.fillText("GATE 5",278,474);
  const R_GATE=RG(256,384,256,128);
  const amap=new T.CanvasTexture(acv);amap.colorSpace=T.SRGBColorSpace;amap.anisotropy=4;const aemi=new T.CanvasTexture(ecv);aemi.colorSpace=T.SRGBColorSpace;

  // 쌓개: q4(네 점, 법선, uv 4, 색) 감김 자동, wbox(중심, 축 A, 반길이 ha, 반폭 hb, 아래, 위, 색, uv 칸, 앞(+A)칸, 뒤(-A)칸)
  const DA=detailLists();
  const q4=(S,P,N,UV,col)=>{const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];const ord=(cx*N[0]+cy*N[1]+cz*N[2])>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
    for(const i of ord){S.p.push(P[i][0],P[i][1],P[i][2]);S.n.push(N[0],N[1],N[2]);S.u.push(UV[i][0],UV[i][1]);S.c.push(col[0],col[1],col[2]);}};
  const ruv=r=>[[r.u0,r.v0],[r.u1,r.v0],[r.u1,r.v1],[r.u0,r.v1]];
  const C3=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
  const wbox=(S,c,A,ha,hb,h0,h1,col,r,rF,rB)=>{const B=[-A[1],A[0]];col=Array.isArray(col)?col:C3(col);
    const faces=[[A,ha,hb,rF||r],[[-A[0],-A[1]],ha,hb,rB||r],[B,hb,ha,r],[[-B[0],-B[1]],hb,ha,r]];
    for(const [n,dn,hw,rr] of faces){const fc=[c[0]+n[0]*dn,c[1]+n[1]*dn];const R=[n[1],-n[0]];
      q4(S,[[fc[0]-R[0]*hw,h0,fc[1]-R[1]*hw],[fc[0]+R[0]*hw,h0,fc[1]+R[1]*hw],[fc[0]+R[0]*hw,h1,fc[1]+R[1]*hw],[fc[0]-R[0]*hw,h1,fc[1]-R[1]*hw]],[n[0],0,n[1]],ruv(rr),col);}
    const K=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+A[0]*ha*i+B[0]*hb*j,c[1]+A[1]*ha*i+B[1]*hb*j]);
    q4(S,K.map(k=>[k[0],h1,k[1]]),[0,1,0],ruv(r),col);q4(S,K.map(k=>[k[0],h0,k[1]]),[0,-1,0],ruv(r),col);};
  // Metal frames and push bars sit in the recess, clear of the walk.
  {
    const front=[-nn[0],-nn[1]],back=gateV+depth;
    const detail=(u,v,w,d,y,h,col,face)=>wbox(DA,PU(gateU+u,v),front,d/2,w/2,
      threshold+y,threshold+y+h,col,R_WHITE,face);
    for(const i of [-2,-1,0,1,2])detail(i*width/4,back-.053,.062,.093,0,3.35,0x514e4b);
    for(const y of [.045,2.44,3.26])detail(0,back-.068,width,.106,y,.084,0x716d65);
    for(const sign of [-1,1]){
      detail(sign*.145,back-.152,.037,.045,.77,.67,0xd9cbbb);
      for(const y of [.80,1.41])detail(sign*.145,back-.098,.04,.1,y,.035,0xb9ae9e);
      detail(sign*1.28,gateV+.50,.65,.18,3.295,.052,0xfff8e9,R_GLOW);
    }
    detail(0,back-.018,width,.028,.9,.066,0x97a8ac);
    detail(-width/2-1.63,gateV-.052,2.46,.094,.43,1.2,0xfefbf6,R_GATE);
  }
  const addGeo=(S,geo,m4,col,r)=>{const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(m4);const p=g.attributes.position.array,n=g.attributes.normal.array;col=C3(col);
    const uu=(r.u0+r.u1)/2,vv=(r.v0+r.v1)/2;for(let i=0;i<p.length/3;i++){S.p.push(p[i*3],p[i*3+1],p[i*3+2]);S.n.push(n[i*3],n[i*3+1],n[i*3+2]);S.u.push(uu,vv);S.c.push(col[0],col[1],col[2]);}g.dispose();};
  const M4=new T.Matrix4(),QQ=new T.Quaternion(),VV=new T.Vector3(),SS=new T.Vector3();
  const mat4=(x,y,z,ry,sx,sy,sz)=>M4.compose(VV.set(x,y,z),QQ.setFromAxisAngle(new T.Vector3(0,1,0),ry||0),SS.set(sx,sy,sz));

  /* 원형 광장 은행나무와 원형 화단(사진 lib-ref2, lib-ref3): real-details.js 에 은행나무, 원형 화단이 없어 여기서. 광장 가운데에서 계단길을 비켜 4.5m */
  {const off=[-ax[0],-ax[1]];let x=CC[0]+off[0]*4.5,z=CC[1]+off[1]*4.5;
    if(!G.buildingAt(x,z,2.6)){const g=gH(x,z);const mo=new Date().getMonth()+1;const autumn=mo>=10&&mo<=11,winter=mo===12||mo<=2;
      const ring=new T.CylinderGeometry(2.3,2.3,0.55,28,1,true);addGeo(DA,ring,mat4(x,g+0.2,z,0,1,1,1),0xc9c3b6,R_WHITE);ring.dispose();
      const inR=new T.CylinderGeometry(2.05,2.05,0.55,28,1,true);inR.scale(-1,1,1);{const nA=inR.attributes.normal;for(let i=0;i<nA.array.length;i++)nA.array[i]*=-1;}addGeo(DA,inR,mat4(x,g+0.2,z,0,1,1,1),0xb5afa3,R_WHITE);inR.dispose();
      const cap=new T.RingGeometry(2.05,2.3,28);cap.rotateX(-Math.PI/2);addGeo(DA,cap,mat4(x,g+0.475,z,0,1,1,1),0xd8d2c5,R_WHITE);cap.dispose();
      const soil=new T.CircleGeometry(2.05,24);soil.rotateX(-Math.PI/2);addGeo(DA,soil,mat4(x,g+0.38,z,0,1,1,1),winter?0x6d6252:0x4e7a38,R_WHITE);soil.dispose();
      if(!winter){
        const canopy=WoodlandTrees.instances("broad",[{x,y:g+.3,z,height:8.4,width:4.7,color:autumn?0xffd14b:0xf3f8da}]);
        canopy.name="library-ginkgo";canopy.castShadow=true;canopy.receiveShadow=true;scene.add(canopy);EX2.push(canopy);
      }else{
        const tr=new T.CylinderGeometry(.15,.24,7.2,6,1,true);tr.translate(0,3.6,0);
        addGeo(DA,tr,mat4(x,g+.3,z,0,1,1,1),0x6b5a48,R_WHITE);tr.dispose();
        const br=new T.CylinderGeometry(0.03,0.07,2.6,5);for(let i=0;i<7;i++){const a=i*0.9;M4.compose(VV.set(x+Math.sin(a)*0.5,g+3+i*0.55,z+Math.cos(a)*0.5),QQ.setFromEuler(new T.Euler(0.7*Math.cos(a),0,-0.7*Math.sin(a))),SS.set(1,1,1));addGeo(DA,br,M4,0x5d4e3e,R_WHITE);}br.dispose();}
      API.ginkgo=[+x.toFixed(1),+z.toFixed(1)];}}

  /* ── 도라지(도서관 라운지): 위치 추정. 서울대 '서울대의 명소를 사진과 함께'(snu.ac.kr bbsidx=79835): 통로 난간에 걸터앉거나 계단 주변을 서성이던 학생들을 위해
     2007년 도서관 리모델링 때 만든 휴게 공간, 이름은 '도서관 라운지'를 줄인 말. 층, 위치는 공개 자료에서 못 찾아, 사진(doraji-ref: 지붕 덮인 테라스, 유리 난간 너머 숲)과
     '계단 주변'에 맞춰 관정관 포털 계단 옆 본관 북쪽 날개 앞(통로 선에서 8m 넘게 떨어진 10~30m 변 중 포털 계단 아래 끝에 가장 가까운 변)에 둔다 ── */
  const DJ={};
  {let best=null;for(let i=0;i<p62.length;i++){const a=p62[i],c=p62[(i+1)%p62.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<10||L>30)continue;const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];
      if(Math.abs(TN.sd(m[0],m[1])[1])<10)continue;const d=Math.hypot(m[0]-tun[0][0],m[1]-tun[0][1]);if(!best||d<best.d)best={a,c,L,d};}
    if(best){const {a,c,L}=best;const e=[(c[0]-a[0])/L,(c[1]-a[1])/L];let n=[e[1],-e[0]];const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];if(pip(m[0]+n[0],m[1]+n[1],p62))n=[-n[0],-n[1]];
      const Wd=(x,y)=>[a[0]+e[0]*x+n[0]*y,a[1]+e[1]*x+n[1]*y];const DEP=6.9;
      let gmax=-1e9,gmin=1e9;for(let x=0;x<=L;x+=1.5)for(let y=0;y<=DEP;y+=1.5){const q=Wd(x,y);const h=hAt(q[0],q[1]);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
      const dY=gmax+0.3,cY=dY+3.4,X0=0.3,X1=L-0.3;
      const ent=Math.hypot(...Wd(0,3).map((v,i)=>v-CC[i]))<Math.hypot(...Wd(L,3).map((v,i)=>v-CC[i]))?0:1;const xe=ent?X1:X0,se=ent?1:-1,xf=ent?X0:X1;
      Object.assign(DJ,{a,e,n,L,Wd,dY,cY,X0,X1,DEP,xe,se});
      const WHITE=R_WHITE;
      // 데크 받침(석재) + 나무 데크 2m 칸
      wbox(DA,Wd(L/2,DEP/2-0.05),e,(X1-X0)/2,(DEP-0.2)/2,gmin-0.4,dY-0.03,0x8d8a83,WHITE);
      for(let x=X0;x<X1-1e-3;x+=2)for(let y=0.2;y<DEP-0.2-1e-3;y+=2){const x1=Math.min(x+2,X1),y1=Math.min(y+2,DEP-0.2);const P=[Wd(x,y),Wd(x1,y),Wd(x1,y1),Wd(x,y1)].map(q=>[q[0],dY,q[1]]);
        const r=R_WOOD,fu=(x1-x)/2,fv=(y1-y)/2;q4(DA,P,[0,1,0],[[r.u0,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0+(r.v1-r.v0)*fv],[r.u0,r.v0+(r.v1-r.v0)*fv]],[1,1,1]);}
      // 천장 판(위는 회색 슬래브, 아래는 격자 천장 2.4m 칸 + 다운라이트), 가장자리 띠
      wbox(DA,Wd(L/2,DEP/2),e,L/2,DEP/2,cY,cY+0.5,0xd6d3cc,WHITE);
      for(let x=0;x<L-1e-3;x+=2.4)for(let y=0;y<DEP-1e-3;y+=2.4){const x1=Math.min(x+2.4,L),y1=Math.min(y+2.4,DEP);const P=[Wd(x,y),Wd(x1,y),Wd(x1,y1),Wd(x,y1)].map(q=>[q[0],cY-0.012,q[1]]);
        const r=R_CEIL,fu=(x1-x)/2.4,fv=(y1-y)/2.4;q4(DA,P,[0,-1,0],[[r.u0,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0+(r.v1-r.v0)*fv],[r.u0,r.v0+(r.v1-r.v0)*fv]],[1,1,1]);}
      // 정사각 기둥(바깥 줄 셋 + 본관 쪽 둘)
      for(const [x,y] of [[0.9,DEP-0.45],[L/2,DEP-0.45],[L-0.9,DEP-0.45],[L*0.3,0.45],[L*0.7,0.45]])wbox(DA,Wd(x,y),e,0.27,0.27,dY-0.05,cY,0xe8e4db,WHITE);
      // X자 매달린 조명 둘: 짙은 회색 상자 두 개를 엇갈려, 밑면은 빛, 매단 줄
      for(const fx of [0.36,0.68]){const c=Wd(L*fx,DEP*0.5);for(const ang of [0.62,-0.62]){const A=[e[0]*Math.cos(ang)-n[0]*Math.sin(ang),e[1]*Math.cos(ang)-n[1]*Math.sin(ang)];
          wbox(DA,c,A,1.45,0.14,cY-0.95,cY-0.72,0x2c2d2f,WHITE);const B=[-A[1],A[0]];const K=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+A[0]*1.38*i+B[0]*0.09*j,cY-0.955,c[1]+A[1]*1.38*i+B[1]*0.09*j]);q4(DA,K,[0,-1,0],ruv(R_GLOW),[1,1,1]);
          for(const s2 of [-1,1])wbox(DA,[c[0]+A[0]*1.2*s2,c[1]+A[1]*1.2*s2],A,0.012,0.012,cY-0.72,cY,0x222222,WHITE);}}
      // 스테인리스 분리수거함(본관 쪽 먼 끝) + 초록 통 + 작은 회색 통
      {const fxx=xf===X0?X0+1.3:X1-1.3;const c=Wd(fxx,0.65);wbox(DA,c,n,0.3,0.88,dY,dY+1.06,0xffffff,R_STEEL,R_STEEL);
        wbox(DA,c,n,0.34,0.92,dY+1.06,dY+1.1,0x9ea3a8,WHITE);
        const c2=Wd(fxx-se*1.55,0.6);wbox(DA,c2,n,0.26,0.26,dY,dY+0.95,0x2e8a6e,WHITE);const c3=Wd(fxx-se*2.2,0.55);wbox(DA,c3,n,0.2,0.2,dY,dY+0.8,0x8c9196,WHITE);}
      // 표지판 '도라지': 입구 쪽 천장에 매달림(앞, 뒤 모두 글자)
      {const c=Wd(xe-se*1.6,DEP-1.6);const A=[e[0]*se,e[1]*se];wbox(DA,c,A,0.035,0.62,cY-1.25,cY-0.68,0xffffff,WHITE,R_SIGN,R_SIGN);
        for(const s2 of [-1,1])wbox(DA,[c[0]-A[1]*0.5*s2,c[1]+A[0]*0.5*s2],A,0.01,0.01,cY-0.68,cY,0x222222,WHITE);}
      // 유리 난간: 바깥 줄 전체, 먼 끝 전체, 입구 끝은 바깥쪽 일부만. 위 손잡이, 기둥은 스테인리스
      const GL={p:[],n:[],u:[],c:[]};const rail=(x0,y0,x1,y1)=>{const p0=Wd(x0,y0),p1=Wd(x1,y1);const len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(len<0.3)return;const A=[(p1[0]-p0[0])/len,(p1[1]-p0[1])/len];
        const nn2=[A[1],-A[0]];q4(GL,[[p0[0],dY+0.08,p0[1]],[p1[0],dY+0.08,p1[1]],[p1[0],dY+1.02,p1[1]],[p0[0],dY+1.02,p0[1]]],[nn2[0],0,nn2[1]],[[0,0],[1,0],[1,1],[0,1]],[1,1,1]);
        wbox(DA,[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],A,len/2,0.04,dY+1.02,dY+1.08,0xc3c7cb,WHITE);wbox(DA,[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],A,len/2,0.05,dY,dY+0.1,0x6f7377,WHITE);
        for(let t=0;t<=len+1e-3;t+=1.6){const q=[p0[0]+A[0]*Math.min(t,len),p0[1]+A[1]*Math.min(t,len)];wbox(DA,q,A,0.025,0.025,dY,dY+1.04,0xb7bbbf,WHITE);}};
      rail(X0+0.1,DEP-0.25,X1-0.1,DEP-0.25);rail(xf,0.3,xf,DEP-0.25);rail(xe,DEP-2.1,xe,DEP-0.25);
      // 입구 디딤 계단(데크가 땅보다 높으면)
      {const q=Wd(xe+se*1.2,2.0);const gE=hAt(q[0],q[1]);const nS=clamp(Math.ceil((dY-gE)/0.17)-1,0,12);const rise=(dY-gE)/(nS+1);
        for(let k=1;k<=nS;k++){const x=xe+se*(0.32*(k-0.5));const c=Wd(x,1.9);const top=dY-k*rise;wbox(DA,c,e,0.17,1.7,gE-0.4,top,0xb8b2a6,WHITE);addWalk(c[0],c[1],Math.atan2(e[0],e[1]),3.4,0.34,top,"doraji");}
        DJ.steps=nS;}
      addWalk(...Wd(L/2,DEP/2-0.05),Math.atan2(e[0],e[1]),DEP-0.2,X1-X0,dY,"doraji");
      // X자 벤치(InstancedMesh): 나무 판 둘을 엇갈려 놓고 짙은 다리
      const BG={p:[],n:[],u:[],c:[]};for(const ang of [0.5,-0.5]){const A=[Math.cos(ang),Math.sin(ang)];wbox(BG,[0,0],A,1.2,0.21,0.38,0.47,0x8a6c50,WHITE);for(const s2 of [-0.72,0.72])wbox(BG,[A[0]*s2,A[1]*s2],A,0.1,0.18,0,0.38,0x2e2c2a,WHITE);}
      const bg=new T.BufferGeometry();bg.setAttribute("position",new T.Float32BufferAttribute(BG.p,3));bg.setAttribute("normal",new T.Float32BufferAttribute(BG.n,3));bg.setAttribute("color",new T.Float32BufferAttribute(BG.c,3));
      const spots=[[0.27,3.3,0.2],[0.52,3.7,-0.15],[0.77,3.25,0.35]];const bim=new T.InstancedMesh(bg,new T.MeshLambertMaterial({vertexColors:true}),spots.length);const o3=new T.Object3D();DJ.seats=[];
      const ryE=Math.atan2(e[0],e[1]);spots.forEach((sp,i)=>{const q=Wd(L*sp[0],sp[1]);o3.position.set(q[0],dY,q[1]);o3.rotation.set(0,ryE+Math.PI/2+sp[2],0);o3.updateMatrix();bim.setMatrixAt(i,o3.matrix);
        for(const ang of [0.5,-0.5])for(const s2 of [-0.6,0.6]){const v=new T.Vector3(Math.cos(ang)*s2,0,Math.sin(ang)*s2).applyMatrix4(o3.matrix);DJ.seats.push([v.x,v.z]);}});
      bim.instanceMatrix.needsUpdate=true;bim.castShadow=true;bim.receiveShadow=true;bim.computeBoundingSphere();scene.add(bim);EX2.push(bim);
      const gg=new T.BufferGeometry();gg.setAttribute("position",new T.Float32BufferAttribute(GL.p,3));gg.setAttribute("normal",new T.Float32BufferAttribute(GL.n,3));gg.computeBoundingSphere();
      const glass=new T.Mesh(gg,new T.MeshStandardMaterial({color:0xd3e8e2,transparent:true,opacity:0.24,roughness:0.05,metalness:0.1,depthWrite:false,side:T.DoubleSide}));glass.renderOrder=2;scene.add(glass);EX2.push(glass);
      API._dj={c:Wd(xe-se*0.9,1.0),t:Wd(xf+se*0.0,DEP+1.5)};
      DJ.inDeck=(x,z)=>{const dx=x-a[0],dz=z-a[1];const lx=dx*e[0]+dz*e[1],ly=dx*n[0]+dz*n[1];return lx>X0&&lx<X1&&ly>0&&ly<DEP-0.2;};
      API.doraji={x:+Wd(L/2,DEP/2)[0].toFixed(1),z:+Wd(L/2,DEP/2)[1].toFixed(1),y:+dY.toFixed(2),ground:[+gmin.toFixed(1),+gmax.toFixed(1)],steps:DJ.steps,len:+L.toFixed(1)};}}
  const djMat=new T.MeshLambertMaterial({map:amap,vertexColors:true,emissive:0xffffff,emissiveMap:aemi,emissiveIntensity:0.6});
  if(DA.p.length){const g=detailGeometry(DA);
    const m=new T.Mesh(g,djMat);m.castShadow=true;m.receiveShadow=true;scene.add(m);EX2.push(m);API.stats.djTris=g.attributes.position.count/3;}

  /* ── InstancedMesh: 기둥, 보(1) + 옥상 설비, 안테나(1) ── */
  const unit=new T.BoxGeometry(1,1,1);unit.translate(0,0.5,0);
  const mkIM=(list,mat,shadow)=>{const im=new T.InstancedMesh(unit,mat,Math.max(1,list.length));const o=new T.Object3D();const col=new T.Color();
    list.forEach((r,i)=>{o.position.set(r[0],r[1],r[2]);o.rotation.set(r[8]||0,r[6]||0,0,"YXZ");o.scale.set(r[3],r[4],r[5]);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.set(r[7]||0xffffff));});
    im.count=list.length;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=shadow;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);return im;};
  const colMat=new T.MeshLambertMaterial({color:0xffffff,map:concTex("#e4e0d8")});colMat.map.repeat.set(1,1);
  const roofMat=new T.MeshLambertMaterial({color:0xffffff,map:concTex("#e8e8e4")});
  const IMC=mkIM(COLS,colMat,true),IMR=mkIM(ROOFI,roofMat,!LOW);
  // 계단 메시
  const sg=detailGeometry(STEP);window.MemDiet?.scrap(STEP);
  const gt=graniteTex();gt.repeat.set(1/1.2,1/1.2);const stepMat=new T.MeshLambertMaterial({color:0xffffff,map:gt,vertexColors:true});
  const steps=new T.Mesh(sg,stepMat);steps.receiveShadow=true;scene.add(steps);
  steps.name="library-paving";IMC.name="library-structure";
  // Fixed architectural elements straddle the footprint by design. Moving
  // the bases as loose props leaves the readers and lintels in midair.
  IMC.userData.__pfDone=1;
  const extras=[IMC,IMR,steps].concat(EX2);

  /* ── 남서쪽 코어 충돌: __g.buildingAt 감싸기(움직임, 소품 정리가 이걸 씀). 포털은 비어 있어 지나갈 수 있다 ── */
  if(API.core&&!G.buildingAt._clib){const orig=G.buildingAt;const core=API.core;let cx0=1e9,cz0=1e9,cx1=-1e9,cz1=-1e9;for(const q of core){cx0=Math.min(cx0,q[0]);cx1=Math.max(cx1,q[0]);cz0=Math.min(cz0,q[1]);cz1=Math.max(cz1,q[1]);}
    // 소품 정리(pad>0)는 본관 통로 띠, 도라지 데크, 은행나무 화단에 아무것도 놓지 않게 막는다. 움직임(pad 0)은 그대로 지나간다
    const gk=API.ginkgo;const f=(x,z,pad)=>{const r=orig(x,z,pad);if(r)return r;pad=pad||0;
      if(pad>0&&(TN.inBand(x,z,pad)||(DJ.inDeck&&DJ.inDeck(x,z))||(gk&&Math.hypot(x-gk[0],z-gk[1])<2.4+pad)))return B62;
      if(x<cx0-pad||x>cx1+pad||z<cz0-pad||z>cz1+pad)return null;if(pip(x,z,core)||(pad>0&&edgeDist(x,z,core)<pad))return B621;return null;};
    f._clib=1;G.buildingAt=f;}

  /* ── 도라지 발견, 앉기(E): 도라지 벤치, 중도 계단. 체력은 Balance.gate 를 거친다. 기존 몸짓 앉기 자세(Emote.pose sit) 재사용 ── */
  const SK="gwanak-clib-v1";let SV={v:1,found:0,dsit:0,ssit:0};try{const o=JSON.parse(localStorage.getItem(SK)||"null");if(o&&o.v===1)SV=Object.assign(SV,o);}catch(_){}
  const saveSV=()=>{try{localStorage.setItem(SK,JSON.stringify(SV));}catch(_){}};API.S=()=>SV;
  const say=(t)=>{try{if(window.Notify&&typeof Notify.push==="function"){Notify.push({text:t,src:"clib"});return;}}catch(_){}try{G.toast(t);}catch(_){}};
  function titles(){try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;if(X._clib)return true;X._clib=1;
    X._more.TITLES.push(["clib_doraji","도라지 캐는 사람",()=>!!SV.found,"도서관 라운지 '도라지'를 찾음"],["clib_steps","중도 계단 멍 장인",()=>SV.ssit>=5,"중도 계단에 다섯 번 앉아 멍때리기"]);return true;}catch(_){return false;}}
  {let k=0;const tt=()=>{if(!titles()&&k++<40)setTimeout(tt,1000);};tt();}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("clib",{collect:()=>JSON.parse(JSON.stringify(SV)),apply:o=>{if(o&&o.v===1){SV=Object.assign(SV,o);saveSV();}}});}catch(_){}
  function discover(){const P=G.P;if(!P||SV.found||!DJ.inDeck||P.inside)return;if(!DJ.inDeck(P.x,P.z))return;SV.found=1;saveSV();
    say("📚 새 장소: 도라지. '도서관 라운지'를 줄여 부르던 학생들 말이 그대로 이름이 됐다. 벤치에서 E로 쉬어 가요");
    try{const X=window.RPGX;X&&X._more&&X._more.checkTitles&&X._more.checkTitles();}catch(_){}}
  const onBig=(x,z)=>{const h=walkHit(x,z);if(h&&h.w.big)return h.w.big;const LS=window.LibStair;if(LS&&LS.ready&&LS.big&&LS.inStair(x,z))return LS.big;return null;};
  const examTime=()=>{const d=new Date(),m=d.getMonth()+1,dd=d.getDate();return (m===4&&dd>=14)||(m===6&&dd>=8&&dd<=22)||(m===10&&dd>=14&&dd<=31)||(m===12&&dd>=5&&dd<=20);};
  const STEP_LINES=["계단 아래로 아크로가 내려다보인다. 아무 생각도 안 하기로 했다.","관악산 능선에 구름이 걸렸다. 다음 수업까지 10분.","비둘기 한 마리가 옆 단에 앉았다. 서로 모른 척.","누가 기타를 친다. 아는 노래인데 제목이 기억 안 난다.","해가 계단 돌을 데워 놨다. 엉덩이가 따뜻하다."];
  const EXAM_LINES=["시험기간이다. 계단에 앉은 사람마다 손에 커피가 들려 있다.","중도 자리를 못 잡은 사람들이 계단에 모였다. 동지애가 느껴진다.","오픈북이었으면 좋겠다는 생각을 열한 번째 했다."];
  // The same rest action also appears on wide steps at other buildings.
  const COMMON_STEPS=STEP_LINES.slice(1),COMMON_EXAMS=[EXAM_LINES[0],EXAM_LINES[2]];
  const atLibrary=o=>o.library||o===window.LibStair?.big;
  function sitPose(){try{window.Emote&&Emote.pose&&Emote.pose("sit",{hold:true});}catch(_){}}
  function rest(target,amt){const P=G.P;let g=amt;try{if(window.Balance&&Balance.gate)g=Balance.gate("rest",target,amt,"st");}catch(_){}g=Math.max(0,Math.round(g||0));P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+g);return g;}
  function sitDoraji(){const P=G.P;let best=null,bd=1e9;for(const q of DJ.seats||[]){const d=Math.hypot(q[0]-P.x,q[1]-P.z);if(d<bd){bd=d;best=q;}}
    if(best&&bd<4){P.x=best[0];P.z=best[1];}P.yaw=Math.atan2(DJ.n[0],DJ.n[1]);P.mt=null;if(P.route)P.route=[];sitPose();try{G.skipMinutes(10);}catch(_){}
    const g=rest("doraji",12);SV.dsit++;saveSV();G.toast(`도라지 벤치에 앉았다. 유리 난간 너머로 나뭇잎이 흔들린다.${g?` 체력 +${g}`:" (오늘은 충분히 쉬었다)"}`);try{G.markSide();}catch(_){}}
  function sitSteps(o){const P=G.P;P.yaw=Math.atan2(-o.ux,-o.uz);P.mt=null;if(P.route)P.route=[];sitPose();try{G.skipMinutes(10);}catch(_){}
    const library=atLibrary(o),exam=examTime()&&Math.random()<0.6;
    const lines=library?(exam?EXAM_LINES:STEP_LINES):(exam?COMMON_EXAMS:COMMON_STEPS);
    const g=rest("libsteps",8),text=lines[Math.floor(Math.random()*lines.length)];
    if(library){SV.ssit++;saveSV();}
    const gain=g?` 체력 +${g}`:"";
    G.toast(library?`🪜 중도 계단에 앉아 멍때리기. ${text}${gain}`:`🪜 계단에 앉아 쉬기. ${text}${gain}`);try{G.markSide();}catch(_){}
    try{const X=window.RPGX;X&&X._more&&X._more.checkTitles&&X._more.checkTitles();}catch(_){}}
  (function wireE(k){const WX=window.RPGX;if(!WX){if(k<60)setTimeout(()=>wireE(k+1),400);return;}if(WX._clibE)return;WX._clibE=1;
    const sitting=()=>{try{return window.Emote&&Emote.sitting&&Emote.sitting();}catch(_){return false;}};
    const where=()=>{const P=G.P;if(!P||P.inside||P.riding||sitting())return null;if(DJ.inDeck&&DJ.inDeck(P.x,P.z))return "dj";let fb=null;try{fb=G.facing;}catch(_){}if(fb)return null;const o=onBig(P.x,P.z);return o?o:null;};
    const bi=WX.interact,bh=WX.hint;
    WX.interact=(...a)=>{const w=where();if(w==="dj"){sitDoraji();return true;}if(w){sitSteps(w);return true;}return bi?bi(...a):undefined;};
    WX.hint=(h,...a)=>{const w=where();if(w==="dj")return "<kbd>E</kbd> 도라지 벤치에 앉아 쉬기";if(w)return atLibrary(w)?"<kbd>E</kbd> 중도 계단에 앉아 멍때리기":"<kbd>E</kbd> 계단에 앉아 쉬기";return bh?bh(h,...a):undefined;};})(0);

  /* ── 매 0.3초: 밤 불빛, 거리 숨김, 품질 단계 ── */
  const FAR=MOBILE?450:700;// 일반 시야 거리 안에서는 숨기지 않는다(사용자 결정 2026-11-29)
  const C0=[(B62.c[0]+B621.c[0])/2,(B62.c[1]+B621.c[1])/2];
  const tick=()=>{try{const cp=G.camera.position;const d=Math.hypot(cp.x-C0[0],cp.z-C0[1]);const near=d<FAR;for(const o of extras)o.visible=near;
      for(const update of facadeLods)update();
      let e=0;const bm=G.MATS&&G.MATS.brick&&G.MATS.brick[1];if(bm)e=bm.emissiveIntensity;else if(G.hourOf){const h=G.hourOf();e=(h>=19||h<6)?0.8:0;}
      U.uNight.value=clamp(e/0.75,0,1)*(window.NightLights?NightLights.level("library",0.62):1);
      const low=MOBILE||(window.Render&&Render.tier==="low");if(low!==LOW){LOW=low;MAT.defines=low?{CL_LOW:""}:{};MAT.needsUpdate=true;}
      if(!scene.environment&&!MAT.envMap&&window.BUILDINGS&&BUILDINGS._env){MAT.envMap=BUILDINGS._env;MAT.needsUpdate=true;}
      djMat.emissiveIntensity=0.06+0.42*U.uNight.value;
      // 걷는 높이: Roads.surfaceH(현재 보행 기준)와 Roads.lift(호환)를 모두 감싼다
      if(window.Roads&&Roads.surfaceH&&!Roads.surfaceH._clib){const origS=Roads.surfaceH;const sf=(x,z)=>{const h=walkHit(x,z);return h?h.y:origS(x,z);};sf._clib=1;Roads.surfaceH=sf;API.surfaceHooked=true;}
      if(window.Roads&&Roads.lift&&!Roads.lift._clib){const orig=Roads.lift;const lf=(x,z)=>{const h=walkHit(x,z);return h?h.y-hAt(x,z):orig(x,z);};lf._clib=1;Roads.lift=lf;API.liftHooked=true;}
      discover();
      API.stats.draws=2+(near?3+EX2.length:0);API.stats.near=near;}catch(err){console.warn("[CLIB] tick",err);}};
  setInterval(tick,300);tick();
  API.stats.ms=Math.round(performance.now()-t0);API.stats.cols=COLS.length;API.stats.roofItems=ROOFI.length;API.stats.yB=+yB.toFixed(1);API.stats.yT=+yT.toFixed(1);API.stats.low=LOW;
  API.ready=true;console.log("[CLIB]",JSON.stringify(API.stats));
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.scene&&G.camera&&G.hAt&&G.buildingAt){const f=()=>{try{run(G);}catch(e){console.warn("[CLIB]",e);API.error=String(e);API.ready=true;}};if(window.BuildQueue)BuildQueue.add("CLIB",f,{dong:"62"});else f(); /* 첫 화면 뒤 가까운 것부터(perf.js BuildQueue) */}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();

/* nature-kit.js — 야외식물원(garden.js)과 등산로(trails.js)가 같이 쓰는 도구 (2026-11-29, 식물원, 등산로 스레드)
   - 정점 버퍼 도우미(B): three 도형을 행렬, 정점색, uv(아틀라스 칸), leaf 값과 함께 하나의 버퍼로 모음 → 메시 하나 = 그리기 호출 하나
   - 관목(꽃 점), 바위, 공유 나무 아틀라스용 계절색
   - leaf 속성: 1 이면 인스턴스 색을 받고(수관, 꽃), 0 이면 정점색 그대로(줄기). 줄기가 단풍색으로 물들지 않게 하는 셰이더 고리
   - 아틀라스: 안내판 글자를 캔버스 한 장에 그려 소품 메시와 같은 재질로(호출 수 늘리지 않음). 왼쪽 위 8px 은 흰 칸(글자 없는 면)
   - 거리 인스턴서: 위치가 많고 넓게 퍼진 인스턴스(등산로 나무, 바위)를 64m 칸으로 나눠, 카메라 둘레 칸만 InstancedMesh 앞쪽에 채운다
   - 물 재질: 고인 물(연못, 호수, 반사), 흐르는 물(계곡, 잔물결 노멀맵이 물길 방향으로 흐름)
   - 계절 색: body.dataset.season(spring, summer, autumn, winter)
   API: window.NatureKit */
(function(){
"use strict";
const T=window.THREE;if(!T){window.NatureKit=null;return;}
const QS=new URLSearchParams(location.search);
const MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<760;
const LOW=QS.get("gfx")==="low"||MOBILE;
const K=window.NatureKit={T,MOBILE,LOW};
const tr=s=>(window.I18N&&I18N.t)?I18N.t(s):s;K.tr=tr;
// 결정적 난수
K.rng=seed=>{let s=(seed>>>0)%2147483647||1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};};
K.season=()=>{const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";};
K.pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
K.segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1e-9;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};
K.lineDist=(x,z,P)=>{let m=1e9;for(let i=0;i<P.length-1;i++){const d=K.segDist(x,z,P[i],P[i+1]);if(d<m)m=d;}return m;};
K.polyDist=(x,z,P)=>{let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const d=K.segDist(x,z,P[j],P[i]);if(d<m)m=d;}return m;};
K.chaikin=(P,n,closed)=>{let A=P;for(let k=0;k<n;k++){const B=[];const L=A.length;for(let i=0;i<(closed?L:L-1);i++){const a=A[i],b=A[(i+1)%L];B.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);}if(!closed){B.unshift(A[0]);B.push(A[L-1]);}A=B;}return A;};
// 폴리라인을 step m 간격으로 다시 찍기 → [{x,z,s,tx,tz}]
K.resample=(P,step)=>{const out=[];let s=0,next=0;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-6)continue;
    while(next<=s+L){const t=(next-s)/L;out.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,s:next});next+=step;}s+=L;}
  const e=P[P.length-1],l=out[out.length-1];if(l&&s-l.s>step*0.3)out.push({x:e[0],z:e[1],s});
  for(let i=0;i<out.length;i++){const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)];let tx=b.x-a.x,tz=b.z-a.z;const l2=Math.hypot(tx,tz)||1;out[i].tx=tx/l2;out[i].tz=tz/l2;}return out;};

/* ───────── 버퍼 ───────── */
const M4=new T.Matrix4(),N3=new T.Matrix3(),V=new T.Vector3(),VN=new T.Vector3(),CC=new T.Color();
let trailSoil;
K.trailSoilTexture=renderer=>{
  if(!trailSoil){
    trailSoil=new T.TextureLoader().load("terrain/trail-ground.jpg");
    trailSoil.colorSpace=T.SRGBColorSpace;trailSoil.wrapS=trailSoil.wrapT=T.RepeatWrapping;
    trailSoil.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  }
  return trailSoil;
};
K.WHITE_UV=[2/1024,1-2/1024];// 아틀라스(1024) 왼쪽 위 흰 칸
K.Buf=function(){return {p:[],n:[],c:[],u:[],l:[]};};
function packedVec3(attribute){
  return attribute?.itemSize===3&&attribute.array instanceof Float32Array&&
    !attribute.isInterleavedBufferAttribute&&!attribute.normalized;
}
// Write the three.js position and normal transforms directly into each destination page.
// Indexed sources expand in their original triangle order.
function appendSolid(b,geo,m,leaf){
  const positions=geo.attributes.position.array,normals=geo.attributes.normal.array;
  const index=geo.index&&geo.index.array,count=index?index.length:geo.attributes.position.count;
  if(!count)return;
  let po=b.p.reserve(count),no=b.n.reserve(count),co=b.c.reserve(count),uo=b.u.reserve(count);
  const lo=b.l.reserve(count),p=b.p.page,n=b.n.page,c=b.c.page,u=b.u.page;
  const a=m.elements,t=N3.getNormalMatrix(m).elements,r=CC.r,g=CC.g,blue=CC.b;
  b.l.page.fill(leaf,lo,lo+count);
  const whiteU=K.WHITE_UV[0],whiteV=K.WHITE_UV[1];
  for(let i=0;i<count;i++){
    const off=(index?index[i]:i)*3,x=positions[off],y=positions[off+1],z=positions[off+2];
    const w=1/(a[3]*x+a[7]*y+a[11]*z+a[15]);
    p[po++]=(a[0]*x+a[4]*y+a[8]*z+a[12])*w;
    p[po++]=(a[1]*x+a[5]*y+a[9]*z+a[13])*w;
    p[po++]=(a[2]*x+a[6]*y+a[10]*z+a[14])*w;
    const nx=normals[off],ny=normals[off+1],nz=normals[off+2];
    const vx=t[0]*nx+t[3]*ny+t[6]*nz,vy=t[1]*nx+t[4]*ny+t[7]*nz,vz=t[2]*nx+t[5]*ny+t[8]*nz;
    const scale=1/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1);
    n[no++]=vx*scale;n[no++]=vy*scale;n[no++]=vz*scale;
    c[co++]=r;c[co++]=g;c[co++]=blue;
    u[uo++]=whiteU;u[uo++]=whiteV;
  }
}
// geo 를 버퍼에: m 행렬, col 색(문자열/Color/함수(x,y,z)→[r,g,b]), uv: null(흰 칸) | [u0,v0,u1,v1] 면 평면 투영(geo 로컬 xy 를 0..1 로), leaf 값
K.add=function(b,geo,m,col,uv,leaf){const fn=typeof col==="function"?col:null,lf=leaf==null?0:leaf;
  if(!fn){if(Array.isArray(col))CC.setRGB(col[0],col[1],col[2]);else CC.set(col||"#ffffff");}
  const pos=geo.attributes.position,norm=geo.attributes.normal;
  if(b.p.reserve&&!fn&&!uv&&packedVec3(pos)&&packedVec3(norm)){
    appendSolid(b,geo,m,lf);return b;
  }
  const g=geo.index?geo.toNonIndexed():geo;if(!g.attributes.normal)g.computeVertexNormals();
  const P=g.attributes.position,Nn=g.attributes.normal,UV=g.attributes.uv;N3.getNormalMatrix(m);
  for(let i=0;i<P.count;i++){V.fromBufferAttribute(P,i);const lx=V.x,ly=V.y,lz=V.z;V.applyMatrix4(m);VN.fromBufferAttribute(Nn,i).applyMatrix3(N3).normalize();b.p.push(V.x,V.y,V.z);b.n.push(VN.x,VN.y,VN.z);
    if(fn){const c=fn(lx,ly,lz,V.x,V.y,V.z);b.c.push(c[0],c[1],c[2]);}else b.c.push(CC.r,CC.g,CC.b);
    if(uv&&UV){b.u.push(uv[0]+(uv[2]-uv[0])*UV.getX(i),uv[1]+(uv[3]-uv[1])*UV.getY(i));}else b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l.push(lf);}
  if(g!==geo)g.dispose();return b;};
// 상자(축 정렬, 회전 ry) 빠르게
const BOX=new T.BoxGeometry(1,1,1).toNonIndexed();
const boxRotation=new T.Euler();
K.box=function(b,cx,cy,cz,sx,sy,sz,ry,col,rx,rz){M4.makeRotationFromEuler(boxRotation.set(rx||0,ry||0,rz||0,"YXZ"));M4.scale(V.set(sx,sy,sz));M4.setPosition(cx,cy,cz);return K.add(b,BOX,M4,col);};
// 두 점 사이 막대(원기둥 n 각 또는 상자)
const CYL6=new T.CylinderGeometry(1,1,1,6,1,false).toNonIndexed();
const rodRotation=new T.Quaternion(),rodUp=new T.Vector3(0,1,0),rodCenter=new T.Vector3(),rodScale=new T.Vector3();
K.rod=function(b,a,c,r,col,box){const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-4;V.set(dx/L,dy/L,dz/L);rodRotation.setFromUnitVectors(rodUp,V);
  M4.compose(rodCenter.set((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2),rodRotation,rodScale.set(r,L,r));return K.add(b,box?BOX:CYL6,M4,col);};
// 사각 면(네 점, 반시계) — 리본, 데크 판
K.quad=function(b,A,Bp,C,D,col,uv,leaf){const p=[A,Bp,C,A,C,D];const ux=uv?[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]]:null;
  const e1=[Bp[0]-A[0],Bp[1]-A[1],Bp[2]-A[2]],e2=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];let nx=e2[1]*e1[2]-e2[2]*e1[1],ny=e2[2]*e1[0]-e2[0]*e1[2],nz=e2[0]*e1[1]-e2[1]*e1[0];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;if(ny<0&&!uv){nx=-nx;ny=-ny;nz=-nz;}
  const cs=Array.isArray(col)&&Array.isArray(col[0])?col:null;if(!cs)CC.set(col);
  for(let k=0;k<6;k++){const q=p[k];b.p.push(q[0],q[1],q[2]);b.n.push(nx,ny,nz);if(cs){const c=cs[[0,1,2,0,2,3][k]];b.c.push(c[0],c[1],c[2]);}else b.c.push(CC.r,CC.g,CC.b);if(ux)b.u.push(ux[k][0],ux[k][1]);else b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l.push(leaf||0);}return b;};
K.geo=function(b){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(b.u,2));g.setAttribute("leaf",new T.Float32BufferAttribute(b.l,1));g.computeBoundingSphere();return g;};

/* ───────── 재질 ───────── */
// 인스턴스 색은 leaf 만큼만 받는다(줄기, 바위 받침은 정점색 그대로)
K.leafMat=function(opt){const m=new T.MeshLambertMaterial(Object.assign({color:0xffffff,vertexColors:true},opt||{}));
  m.onBeforeCompile=sh=>{sh.vertexShader="attribute float leaf;\n"+sh.vertexShader.replace("#include <color_vertex>",
    "#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n vColor = vec3( 1.0 );\n#endif\n#ifdef USE_COLOR\n vColor *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, leaf );\n#endif");};
  m.customProgramCacheKey=()=>"natkit-leaf"+(m.flatShading?"f":"");return m;};
K.propsMat=function(atlasTex){const m=new T.MeshStandardMaterial({vertexColors:true,map:atlasTex||null,roughness:0.82,metalness:0.04});m.customProgramCacheKey=()=>"natkit-props";return m;};
// 잔물결 노멀맵(캔버스 256)
let RIP=null,rippleWork=null;
function* makeRipple(){const N=256,c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d"),im=g.createImageData(N,N);
  const h=(x,y)=>Math.sin(x*0.098+Math.sin(y*0.05)*1.3)*0.6+Math.sin((x+y)*0.074)*0.5+Math.sin((x*0.6-y)*0.123)*0.35+Math.sin(y*0.196+Math.sin(x*0.049)*2)*0.3;
  // Adjacent normal samples share heights. Keep one real-valued scanline on each side.
  const fill=(row,y)=>{for(let i=0;i<N+2;i++)row[i]=h(i-1,y);};
  let prev=new Float64Array(N+2),row=new Float64Array(N+2),next=new Float64Array(N+2);
  fill(prev,-1);fill(row,0);
  for(let y=0;y<N;y++){fill(next,y+1);
    for(let x=0;x<N;x++){const dx=row[x+2]-row[x],dy=next[x+1]-prev[x+1];const l=Math.hypot(dx,dy,1.6);const i=(y*N+x)*4;im.data[i]=128+127*(-dx/l);im.data[i+1]=128+127*(-dy/l);im.data[i+2]=128+127*(1.6/l);im.data[i+3]=255;}
    const old=prev;prev=row;row=next;next=old;
    if((y&7)===7)yield;
  }
  g.putImageData(im,0,0);
  const texture=new T.CanvasTexture(c);texture.wrapS=texture.wrapT=T.RepeatWrapping;return texture;
}
K.rippleSteps=function*(){
  while(!RIP){
    if(!rippleWork)rippleWork=makeRipple();
    let row;try{row=rippleWork.next();}catch(e){rippleWork=null;throw e;}
    if(row.done){RIP=row.value;rippleWork=null;}else yield;
  }
  return RIP;
};
K.ripple=()=>{if(RIP)return RIP;const work=K.rippleSteps();let step;do{step=work.next();}while(!step.done);return step.value;};
K.pondMat=function(){const r=K.ripple().clone();r.needsUpdate=true;r.repeat.set(0.08,0.08);
  const m=new T.MeshStandardMaterial({color:0x2a3a30,roughness:0.06,metalness:0.6,normalMap:r,normalScale:new T.Vector2(0.18,0.18),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  m.customProgramCacheKey=()=>"natkit-pond";m.userData.rip=r;return m;};
K.streamMat=function(){const r=K.ripple().clone();r.needsUpdate=true;
  const m=new T.MeshStandardMaterial({color:0x486458,roughness:0.24,metalness:0.08,envMapIntensity:0.8,normalMap:r,normalScale:new T.Vector2(0.32,0.32),transparent:true,opacity:0.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  m.customProgramCacheKey=()=>"natkit-stream";m.userData.rip=r;return m;};

/* ───────── 아틀라스(안내판 글자) ───────── */
K.atlas=function(W,H){const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");g.fillStyle="#ffffff";g.fillRect(0,0,8,8);
  let x=8,y=0,rowH=8;const A={canvas:c,g,W,H,tex:null};
  // w×h 칸을 잡고 fn(g,x,y,w,h) 로 그림 → uv [u0,v0,u1,v1] (three uv: 아래가 0)
  A.draw=(w,h,fn)=>{if(x+w>W){x=0;y+=rowH+2;rowH=0;}if(y+h>H)return [K.WHITE_UV[0],K.WHITE_UV[1],K.WHITE_UV[0],K.WHITE_UV[1]];const X=x,Y=y;g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();fn(g,X,Y,w,h);g.restore();x+=w+2;rowH=Math.max(rowH,h);
    return [X/W,1-(Y+h)/H,(X+w)/W,1-Y/H];};
  A.finish=()=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;A.tex=t;return t;};
  return A;};
// 글자 여러 줄 맞춰 쓰기
K.text=function(g,lines,x,y,w,h,o){o=o||{};g.textAlign=o.align||"center";g.textBaseline="middle";const n=lines.length;const lh=h/n;
  lines.forEach((ln,i)=>{const t=typeof ln==="string"?{t:ln}:ln;let fs=Math.floor(lh*(t.k||0.62));g.font=(t.w||"700")+" "+fs+"px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    while(g.measureText(t.t).width>w*0.92&&fs>8){fs-=1;g.font=(t.w||"700")+" "+fs+"px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";}
    g.fillStyle=t.c||o.c||"#fff";g.fillText(t.t,o.align==="left"?x+w*0.04:x+w/2,y+lh*(i+0.5));});};

/* ───────── 나무, 덤불 도형 ───────── */
const jit=(g,amt,seed)=>{const r=K.rng(seed),P=g.attributes.position,map=new Map();for(let i=0;i<P.count;i++){const k=P.getX(i).toFixed(3)+","+P.getY(i).toFixed(3)+","+P.getZ(i).toFixed(3);let d=map.get(k);if(!d){d=[(r()-.5)*amt,(r()-.5)*amt,(r()-.5)*amt];map.set(k,d);}P.setXYZ(i,P.getX(i)+d[0],P.getY(i)+d[1],P.getZ(i)+d[2]);}g.computeVertexNormals();return g;};
const ico=(r,d)=>new T.IcosahedronGeometry(r,d);
// 관목 덩이: 덩이(leaf 0.25, 녹색 고정 + 인스턴스 색 조금) + 꽃 점(leaf 1). flowers=0 이면 점 없음
K.shrubGeo=function(detail,flowers){const b=K.Buf(),d=detail==null?1:detail;
  {const g=jit(ico(0.6,d),0.14,511);M4.makeScale(1,0.72,1);M4.setPosition(0,0.36,0);K.add(b,g,M4,(lx,ly,lz,x,y)=>{const k=0.55+0.5*Math.max(0,Math.min(1,y/0.8));return [0.30*k,0.48*k,0.22*k];},null,0.25);g.dispose();}
  {const g=jit(ico(0.42,0),0.1,527);M4.makeScale(1,0.75,1);M4.setPosition(0.35,0.34,0.2);K.add(b,g,M4,(lx,ly,lz,x,y)=>{const k=0.6+0.5*Math.max(0,Math.min(1,y/0.7));return [0.28*k,0.46*k,0.2*k];},null,0.25);g.dispose();}
  if(flowers){const r=K.rng(733),dot=new T.OctahedronGeometry(0.095,0);for(let i=0;i<flowers;i++){const a=r()*Math.PI*2,u=Math.acos(1-r()*0.9),R=0.6;const x=Math.cos(a)*Math.sin(u)*R,z=Math.sin(a)*Math.sin(u)*R,y=0.36+Math.cos(u)*R*0.72+0.03;
    M4.makeScale(1,0.7,1);M4.setPosition(x,y,z);K.add(b,dot,M4,"#ffffff",null,1);}dot.dispose();}
  return K.geo(b);};
// 바위: 일그러진 이십면체(leaf 1 → 인스턴스 색이 회색)
K.rockGeo=function(detail){const b=K.Buf();const g=jit(ico(0.6,detail==null?0:detail),0.32,977);M4.makeScale(1,0.62,0.85);M4.setPosition(0,0.12,0);K.add(b,g,M4,(lx,ly,lz,x,y)=>{const k=0.72+0.35*Math.max(0,Math.min(1,(y+0.2)/0.7));return [k,k,k];},null,1);g.dispose();return K.geo(b);};

/* ───────── 계절 색 ───────── */
// 나무 종류별 [봄, 여름, 가을, 겨울] HSL 범위 → 색
const PAL={
  zelkova:[[0.25,0.5,0.42],[0.27,0.42,0.28],[0.08,0.62,0.42],[0.08,0.12,0.36]],
  oak:[[0.24,0.48,0.40],[0.26,0.40,0.26],[0.10,0.55,0.34],[0.08,0.14,0.33]],
  maple:[[0.22,0.5,0.42],[0.25,0.45,0.30],[0.01,0.72,0.42],[0.06,0.12,0.34]],
  redmaple:[[0.99,0.55,0.34],[0.98,0.5,0.28],[0.0,0.75,0.38],[0.05,0.15,0.32]],
  ginkgo:[[0.21,0.55,0.46],[0.23,0.45,0.34],[0.13,0.85,0.52],[0.1,0.12,0.36]],
  cherry:[[0.95,0.55,0.82],[0.26,0.38,0.30],[0.05,0.55,0.40],[0.06,0.12,0.34]],
  pine:[[0.30,0.36,0.24],[0.31,0.36,0.21],[0.30,0.30,0.22],[0.29,0.25,0.24]],
  willow:[[0.22,0.52,0.44],[0.24,0.42,0.32],[0.15,0.55,0.45],[0.12,0.15,0.4]],
  shrub:[[0.27,0.45,0.34],[0.29,0.42,0.26],[0.12,0.5,0.32],[0.15,0.15,0.3]]};
const SI={spring:0,summer:1,autumn:2,fall:2,winter:3};
K.treeColor=function(kind,r,out){const s=SI[K.season()]??1,p=(PAL[kind]||PAL.zelkova)[s];return WoodlandTrees.tint((out||new T.Color()).setHSL((p[0]+(r()-0.5)*0.035+1)%1,Math.max(0,Math.min(1,p[1]+(r()-0.5)*0.12)),Math.max(0,Math.min(1,p[2]+(r()-0.5)*0.08))));};
K.seasonIdx=()=>SI[K.season()]??1;

/* ───────── 거리 인스턴서 ─────────
   items: [{m:Float32Array(16), c:[r,g,b], x, z}] → 64m 칸. tick(cam) 에서 카메라가 12m 넘게 움직였으면 반경 안 칸만 앞쪽에 채움 */
K.cellInstancer=function(im,items,radius,cell){cell=cell||64;const cells=new Map();for(const it of items){const k=Math.floor(it.x/cell)+","+Math.floor(it.z/cell);let a=cells.get(k);if(!a){a=[];cells.set(k,a);}a.push(it);}
  const MA=im.instanceMatrix.array,CA=im.instanceColor?im.instanceColor.array:null,cap=im.instanceMatrix.count;let lx=1e9,lz=1e9;const st={shown:0,total:items.length,cap};
  function fill(cx,cz,force){if(!force&&Math.hypot(cx-lx,cz-lz)<12)return false;lx=cx;lz=cz;let n=0;const r2=(radius+cell*0.71)**2,R=Math.ceil(radius/cell)+1,ci=Math.floor(cx/cell),cj=Math.floor(cz/cell);
    const order=[];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=cells.get((ci+i)+","+(cj+j));if(!a)continue;const mx=(ci+i+0.5)*cell-cx,mz=(cj+j+0.5)*cell-cz,d2=mx*mx+mz*mz;if(d2>r2)continue;order.push([d2,a]);}
    order.sort((p,q)=>p[0]-q[0]);
    for(const [,a] of order){for(const it of a){if(n>=cap)break;MA.set(it.m,n*16);if(CA){CA[n*3]=it.c[0];CA[n*3+1]=it.c[1];CA[n*3+2]=it.c[2];}n++;}if(n>=cap)break;}
    im.count=n;im.instanceMatrix.needsUpdate=true;if(CA)im.instanceColor.needsUpdate=true;st.shown=n;return true;}
  return {fill,st,items,recolor(fn){for(const it of items)fn(it);lx=1e9;}};};
// 행렬 하나를 Float32Array(16)로
const O3=new T.Object3D();K.mat=(x,y,z,ry,sx,sy,sz,rx,rz)=>{O3.position.set(x,y,z);O3.rotation.set(rx||0,ry||0,rz||0);O3.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);O3.updateMatrix();return Float32Array.from(O3.matrix.elements);};

/* ───────── 물줄기 찾기 ─────────
   guide(폴리라인)를 4m 마다 가로질러 ±maxOff 안에서 '땅 높이 + 거리 비용 + 벌점'이 가장 낮은 곳(골짜기 바닥)을 고르고,
   옆을 자주 바꾸지 않게 같은 쪽을 조금 우대한 뒤 중앙값, 평균으로 다듬는다. minOff 안은 비움(길 위로 흐르지 않게, 건너는 곳은 다리). */
K.traceStreamSteps=function*(guide,o){const S=K.resample(guide,o.step||4);const off=[];let prev=0;
  for(const s of S){const nx=-s.tz,nz=s.tx;let best=null;
    for(let d=-o.maxOff;d<=o.maxOff;d+=1){if(Math.abs(d)<(o.minOff||0))continue;const x=s.x+nx*d,z=s.z+nz*d;let c=o.gH(x,z)+(o.wDist||0.035)*Math.abs(d)+(o.cost?o.cost(x,z):0);if(prev&&Math.sign(d)!==Math.sign(prev))c+=o.flip==null?1.6:o.flip;if(!best||c<best[0])best=[c,d];}
    const d=best?best[1]:(o.minOff||0);off.push(d);prev=d;if((off.length&7)===0)yield;}
  let a=off.map((_,i)=>{const w=off.slice(Math.max(0,i-2),i+3).sort((p,q)=>p-q);return w[w.length>>1];});
  for(let k=0;k<3;k++)a=a.map((_,i)=>{let s=0,n=0;for(let j=-3;j<=3;j++){const v=a[i+j];if(v!=null){s+=v;n++;}}return s/n;});
  const pts=S.map((s,i)=>[s.x-s.tz*a[i],s.z+s.tx*a[i]]);return K.chaikin(pts,2,false);};
K.traceStream=function(guide,o){
  const steps=K.traceStreamSteps(guide,o);let row;
  do{row=steps.next();}while(!row.done);
  return row.value;
};
// 두 폴리라인 교차점들 [{x,z,ia,ib,ta,tb}]
K.crossings=function(A,B){const out=[];for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1];const minx=Math.min(a[0],b[0]),maxx=Math.max(a[0],b[0]),minz=Math.min(a[1],b[1]),maxz=Math.max(a[1],b[1]);
    for(let j=0;j<B.length-1;j++){const c=B[j],d=B[j+1];if(Math.max(c[0],d[0])<minx||Math.min(c[0],d[0])>maxx||Math.max(c[1],d[1])<minz||Math.min(c[1],d[1])>maxz)continue;
      const rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],den=rx*sz-rz*sx;if(Math.abs(den)<1e-9)continue;const qx=c[0]-a[0],qz=c[1]-a[1],t=(qx*sz-qz*sx)/den,u=(qx*rz-qz*rx)/den;
      if(t>=0&&t<=1&&u>=0&&u<=1){const L=Math.hypot(sx,sz)||1;out.push({x:a[0]+rx*t,z:a[1]+rz*t,ia:i,ib:j,btx:sx/L,btz:sz/L});}}}return out;};
// 선분 공간 해시(가까운 길 찾기)
K.segHash=function(lines,cell){
  cell=cell||10;
  const rows=new Map();
  // Include the eight neighbouring cells at construction. Each point query then
  // visits each candidate once, even when the segment crosses a grid boundary.
  lines.forEach((points,line)=>{
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],segment={a,b,line};
      const x0=Math.floor(Math.min(a[0],b[0])/cell)-1,x1=Math.floor(Math.max(a[0],b[0])/cell)+1;
      const z0=Math.floor(Math.min(a[1],b[1])/cell)-1,z1=Math.floor(Math.max(a[1],b[1])/cell)+1;
      for(let z=z0;z<=z1;z++){
        let row=rows.get(z);
        if(!row){row=new Map();rows.set(z,row);}
        for(let x=x0;x<=x1;x++){
          let bucket=row.get(x);
          if(!bucket){bucket=[];row.set(x,bucket);}
          bucket.push(segment);
        }
      }
    }
  });
  return {dist(x,z,skip){
    const bucket=rows.get(Math.floor(z/cell))?.get(Math.floor(x/cell));
    let nearest=1e9;
    if(bucket)for(const s of bucket)if(s.line!==skip)
      nearest=Math.min(nearest,K.segDist(x,z,s.a,s.b));
    return nearest;
  }};
};
/* ───────── 정자 ─────────
   호수공원 육각정 자하정(garden.js)을 뽑아 낸 공통 모델. 버퍼 b 에 기둥, 마루, 난간, 창방(초록, 붉은 띠), 기와 지붕, 추녀, 현판, 계단을 넣는다.
   다각정(n 6, 8): 자하정과 같은 두 겹 기와 원뿔 지붕, 절병통. 사각정(rect): 기왓골 띠가 있는 우진각 지붕(정사각이면 모임지붕 + 절병통),
   처마 끝이 살짝 들리고 가운데가 오목하다.
   o: { x, z, y: 마루 높이, ry: 앞 방향(라디안, 앞 = (cos ry, sin ry)),
        n, R: 다각정 변 수, 마루 반지름 | rect: [hu, hv] 사각정 기둥 줄 반폭(앞뒤, 좌우), bu, bv: 칸 수(없으면 3.2m 간격),
        colH: 기둥 높이(2.55), rs: 지붕 크기 배율(1), pk: 기둥 굵기 배율(1), floor: 마루판 넣기,
        open(u, v): 난간을 비울 변(가운데 점의 로컬 좌표, 기본 앞쪽 가운데 칸), dancheong: 기둥머리, 창방에 단청 점,
        plaque: 아틀라스 uv(앞 처마 밑 현판), plaqueK: 현판 크기 배율, stepTo: 앞 계단 아래 높이(없으면 계단 없음), stepW }
   돌려줌: { pillars: [[x,z]](둘레 순서), pr: 기둥 반지름, CT: 기둥 머리 높이, top: 지붕 꼭대기, floorTop, local(x,z) → [u,v],
            inFloor(x,z, pad), steps: {u0, n, run, rise, w} | null } */
K.pavilion=function(b,o){const box=K.box,rod=K.rod;const x=o.x,z=o.z,FY=o.y,ry0=o.ry||0,rs=o.rs||1,pk=o.pk||1,colH=o.colH||2.55,CT=FY+colH;
  const PIL=o.pil||"#9b2f22",BAL=o.bal||"#7f2a1e",GRN="#2f6f5f",RED="#c24a32",CEIL="#3d7a66",EAVE="#3a3d40",RIDGE="#2c2f31";
  const fx=Math.cos(ry0),fz=Math.sin(ry0),px=-fz,pz=fx;const W=(u,v)=>[x+fx*u+px*v,z+fz*u+pz*v];
  const local=(X,Z)=>{const dx=X-x,dz=Z-z;return [dx*fx+dz*fz,dx*px+dz*pz];};
  const DAN=["#d9a441","#2b6fa8","#efe8d6","#c24a32","#3f8a5a"];
  const out={pillars:[],pr:0.13*pk,CT,local,floorTop:FY+0.05,steps:null};
  // 한 변(창방 띠) 위 단청: 양끝 머리초(색 점 셋), 가운데 금단 점 하나
  const danSide=(a,c,ox,oz)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz)||1,ry=Math.atan2(-dz,dx);
    const at=(t,k,col,s)=>box(b,a[0]+dx*t+ox*(0.13*pk+0.02),CT-0.1+k,a[1]+dz*t+oz*(0.13*pk+0.02),s*0.32,0.12,0.03,ry,col);
    const t0=Math.min(0.2,0.25/L);for(const [ts,sg] of [[t0,1],[1-t0,-1]])[DAN[0],DAN[1],DAN[2]].forEach((col,i)=>at(ts+sg*i*0.32/L,0,col,1));
    if(L>2.4)at(0.5,0,DAN[3],1.2);};
  const pillarHead=(X,Z)=>{box(b,X,CT+0.04,Z,0.34*pk,0.16,0.34*pk,-ry0,"#b8923e");};
  const rails=(a,c)=>{rod(b,[a[0],FY+0.72,a[1]],[c[0],FY+0.72,c[1]],0.05,PIL,true);rod(b,[a[0],FY+0.2,a[1]],[c[0],FY+0.2,c[1]],0.04,PIL,true);
    const nb=Math.max(3,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/0.42));for(let t=1;t<nb;t++){const u=t/nb;rod(b,[a[0]+(c[0]-a[0])*u,FY+0.2,a[1]+(c[1]-a[1])*u],[a[0]+(c[0]-a[0])*u,FY+0.72,a[1]+(c[1]-a[1])*u],0.025,BAL,true);}};
  const bands=(a,c)=>{rod(b,[a[0],CT-0.1,a[1]],[c[0],CT-0.1,c[1]],0.12,GRN,true);rod(b,[a[0],CT+0.1,a[1]],[c[0],CT+0.1,c[1]],0.1,RED,true);};
  // 계단: 앞 가장자리 u0 에서 바깥으로, stepTo 높이까지
  const steps=u0=>{if(o.stepTo==null)return;const H=FY-o.stepTo;if(H<0.08)return;const n=Math.max(1,Math.round(H/0.17)),rise=H/n,run=0.3,w=o.stepW||1.8;
    for(let k=0;k<n;k++){const top=FY-(k+1)*rise,h=top-o.stepTo+0.06;const c=W(u0+(k+0.5)*run,0);box(b,c[0],top-h/2,c[1],run+0.02,h,w,-ry0,k%2?"#9d9a92":"#a7a39a");}
    out.steps={u0,n,run,rise,w};};
  if(!o.rect){const n=o.n||6,R=o.R||2.9,st=2*Math.PI/n;const ang=k=>ry0+st/2+k*st;const rot=Math.PI/2-ry0-st/2;const M=new T.Matrix4();
    if(o.floor){{const g=new T.CylinderGeometry(R+0.25,R+0.25,0.28,n);g.rotateY(rot);M.makeTranslation(x,FY-0.14,z);K.add(b,g,M,"#8a5a3a");g.dispose();}
      {const g=new T.CylinderGeometry(R+0.1,R+0.1,0.06,n);g.rotateY(rot);M.makeTranslation(x,FY+0.02,z);K.add(b,g,M,"#b08a5e");g.dispose();}}
    const P=k=>{const a=ang(k);return [x+Math.cos(a)*R*0.86,z+Math.sin(a)*R*0.86];};
    for(let k=0;k<n;k++){const p=P(k);rod(b,[p[0],FY,p[1]],[p[0],CT,p[1]],0.13*pk,PIL);out.pillars.push(p);if(o.dancheong)pillarHead(p[0],p[1]);}
    for(let k=0;k<n;k++){const a=ang(k),c=ang(k+1),A=P(k),C=P(k+1),mid=(a+c)/2;const lm=[Math.cos(mid-ry0)*R*0.86*Math.cos(st/2),Math.sin(mid-ry0)*R*0.86*Math.cos(st/2)];
      const open=o.open?o.open(lm[0],lm[1]):Math.abs(Math.atan2(Math.sin(mid-ry0),Math.cos(mid-ry0)))<0.3;
      if(!open)rails(A,C);bands(A,C);if(o.dancheong)danSide(A,C,Math.cos(mid),Math.sin(mid));}
    {const g=new T.ConeGeometry(R+1.25*rs,1.0*rs,n,1,true);g.rotateY(rot);M.makeTranslation(x,CT+0.55*rs,z);K.add(b,g,M,(lx,ly,lz)=>{const k=0.75+0.12*Math.sin(Math.atan2(lz,lx)*40);return [0.3*k,0.32*k,0.34*k];});g.dispose();}
    {const g=new T.ConeGeometry(R*0.78,1.5*rs,n,1,true);g.rotateY(rot);M.makeTranslation(x,CT+1.55*rs,z);K.add(b,g,M,(lx,ly,lz)=>{const k=0.78+0.12*Math.sin(Math.atan2(lz,lx)*30);return [0.31*k,0.33*k,0.35*k];});g.dispose();}
    {const g=new T.CircleGeometry(R+1.2*rs,n);g.rotateX(Math.PI/2);g.rotateY(rot);M.makeTranslation(x,CT+0.06,z);K.add(b,g,M,CEIL);g.dispose();}
    for(let k=0;k<n;k++){const a=ang(k),ex=x+Math.cos(a)*(R+1.3*rs),ez=z+Math.sin(a)*(R+1.3*rs);rod(b,[x+Math.cos(a)*(R+0.4*rs),CT+0.45*rs,z+Math.sin(a)*(R+0.4*rs)],[ex,CT+0.42*rs,ez],0.09*rs,EAVE,true);rod(b,[ex,CT+0.42*rs,ez],[ex+Math.cos(a)*0.35*rs,CT+0.68*rs,ez+Math.sin(a)*0.35*rs],0.07*rs,EAVE,true);
      rod(b,[x,CT+2.25*rs,z],[x+Math.cos(a)*(R+1.2*rs),CT+0.07*rs,z+Math.sin(a)*(R+1.2*rs)],0.06*rs,RIDGE,true);}
    rod(b,[x,CT+2.2*rs,z],[x,CT+2.75*rs,z],0.14*rs,"#5d6063");{const g=new T.SphereGeometry(0.2*rs,8,6);M.makeTranslation(x,CT+2.8*rs,z);K.add(b,g,M,"#5d6063");g.dispose();}
    out.top=CT+3*rs;
    if(o.plaque){const pq=o.plaqueK||1;M.makeRotationY(-ry0+Math.PI/2);M.setPosition(x+fx*(R*0.86+0.14),CT+0.35*rs,z+fz*(R*0.86+0.14));M.scale(new T.Vector3(1.1*pq,0.42*pq,0.06));K.add(b,BOX,M,"#ffffff",o.plaque);}
    const ap=(R+0.25)*Math.cos(st/2);out.inFloor=(X,Z,pad)=>{const [u,v]=local(X,Z);for(let k=0;k<n;k++){const m=ang(k)+st/2-ry0;if(u*Math.cos(m)+v*Math.sin(m)>ap+(pad||0))return false;}return true;};
    steps(ap);return out;}
  /* 사각정 */
  const hu=o.rect[0],hv=o.rect[1],bu=o.bu||Math.max(1,Math.round(2*hu/3.2)),bv=o.bv||Math.max(1,Math.round(2*hv/3.2));
  if(o.floor){const cc=W(0,0);box(b,cc[0],FY-0.14,cc[1],2*hu+0.5,0.28,2*hv+0.5,-ry0,"#8a5a3a");
    let i=0;for(let v=-hv-0.1;v<hv+0.1;v+=0.3,i++){const c=W(0,v+0.14);box(b,c[0],FY+0.015,c[1],2*hu+0.4,0.03,0.27,-ry0,i%2?"#b08a5e":"#a7804f");}}
  // 둘레 기둥(둘레 순서): 앞(+u) 변 → 왼(+v) 변 → 뒤 → 오른
  const ring=[];for(let j=0;j<bv;j++)ring.push([hu,-hv+2*hv*j/bv]);for(let i=0;i<bu;i++)ring.push([hu-2*hu*i/bu,hv]);for(let j=0;j<bv;j++)ring.push([-hu,hv-2*hv*j/bv]);for(let i=0;i<bu;i++)ring.push([-hu+2*hu*i/bu,-hv]);
  const bayV=2*hv/bv,dOpen=o.open||((u,v)=>u>hu-0.01&&Math.abs(v)<bayV*0.75);
  for(const [u,v] of ring){const p=W(u,v);rod(b,[p[0],FY,p[1]],[p[0],CT,p[1]],0.13*pk,PIL);out.pillars.push(p);if(o.dancheong)pillarHead(p[0],p[1]);}
  for(let k=0;k<ring.length;k++){const a=ring[k],c=ring[(k+1)%ring.length],A=W(a[0],a[1]),C=W(c[0],c[1]);const mu=(a[0]+c[0])/2,mv=(a[1]+c[1])/2;
    if(!dOpen(mu,mv))rails(A,C);bands(A,C);if(o.dancheong){const on=Math.abs(mu)>=hu-0.01?[Math.sign(mu),0]:[0,Math.sign(mv)];danSide(A,C,fx*on[0]+px*on[1],fz*on[0]+pz*on[1]);}}
  // 지붕: 처마 사각(ov 내밈)에서 용마루까지, 기왓골 띠(밝고 어두운 줄), 처마 끝 들림, 가운데 오목
  const ov=1.25*rs,uE=hu+ov,vE=hv+ov,ye=CT+0.12,slope=0.62,upK=0.32*rs;const mn=Math.min(uE,vE),yr=ye+mn*slope;
  const Lv=vE-mn,Lu=uE-mn;// 용마루 반길이(긴 축 방향)
  const R0=[Lu,Lv],R1=[-Lu,-Lv];// 용마루 양끝(로컬 u,v)
  const RF=[0.3,0.32,0.34];const C1=RF,C2=RF.map(v=>v*0.8);
  const V3=(u,v,y)=>{const p=W(u,v);return [p[0],y,p[1]];};
  const triUp=(A,B2,C)=>{const e1=[B2[0]-A[0],B2[1]-A[1],B2[2]-A[2]],e2=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];
    let P3=[A,B2,C];if(ny<0){nx=-nx;ny=-ny;nz=-nz;P3=[A,C,B2];}const l=Math.hypot(nx,ny,nz)||1;return [P3,[nx/l,ny/l,nz/l]];};
  const push=(A,B2,C,col)=>{const [P3,nn]=triUp(A,B2,C);for(const q of P3){b.p.push(q[0],q[1],q[2]);b.n.push(nn[0],nn[1],nn[2]);b.c.push(col[0],col[1],col[2]);b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l.push(0);}};
  const lift=t=>upK*Math.pow(Math.abs(2*t-1),4);
  // e0,e1: 처마 모서리(로컬 u,v), t0,t1: 위 끝(용마루 끝, 삼각면이면 같은 점)
  const face=(e0,e1,t0,t1)=>{const L=Math.hypot(e1[0]-e0[0],e1[1]-e0[1]);const N=Math.max(4,Math.round(L/0.42));
    const pt=(t,s)=>{const bu_=e0[0]+(e1[0]-e0[0])*t,bv_=e0[1]+(e1[1]-e0[1])*t,by=ye+lift(t);const tu=t0[0]+(t1[0]-t0[0])*t,tv=t0[1]+(t1[1]-t0[1])*t;
      const u=bu_+(tu-bu_)*s,v=bv_+(tv-bv_)*s;let y=by+(yr-by)*s;y-=0.16*rs*Math.sin(Math.PI*s)*(1-0.6*Math.abs(2*t-1));return V3(u,v,y);};
    for(let i=0;i<N;i++){const ta=i/N,tb=(i+1)/N,col=i%2?C2:C1;for(const [s0,s1] of [[0,0.45],[0.45,1]]){const A=pt(ta,s0),B2=pt(tb,s0),C=pt(tb,s1),D=pt(ta,s1);push(A,B2,C,col);push(A,C,D,col);}
      // 처마 끝 서까래 띠(초록)
      const A=pt(ta,0),B2=pt(tb,0);K.quad(b,[A[0],A[1]-0.2*rs,A[2]],[B2[0],B2[1]-0.2*rs,B2[2]],B2,A,i%3===1&&o.dancheong?"#d9a441":GRN);}
    // 내림마루: 처마 모서리 → 용마루 끝
    const c0=pt(0,0),c1=pt(0,1);rod(b,[c0[0],c0[1]+0.08,c0[2]],[c1[0],c1[1]+0.08,c1[2]],0.08*rs,RIDGE,true);};
  const E=[[uE,-vE],[uE,vE],[-uE,vE],[-uE,-vE]];
  const top=(e)=>Lv>0?(e[1]>0?R0:R1):(e[0]>0?R0:R1);
  face(E[0],E[1],top(E[0]),top(E[1]));face(E[1],E[2],top(E[1]),top(E[2]));face(E[2],E[3],top(E[2]),top(E[3]));face(E[3],E[0],top(E[3]),top(E[0]));
  // 천장(반자), 추녀 끝, 용마루, 절병통
  {const cc=W(0,0);box(b,cc[0],CT+0.08,cc[1],2*uE-0.3,0.04,2*vE-0.3,-ry0,CEIL);}
  for(const [su,sv] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const a=V3(su*uE,sv*vE,ye+upK),d=V3(su*(uE+0.3*rs),sv*(vE+0.3*rs),ye+upK+0.26*rs);rod(b,a,d,0.08*rs,EAVE,true);}
  if(Lu>0.05||Lv>0.05){const a=V3(R0[0],R0[1],yr+0.1*rs),c=V3(R1[0],R1[1],yr+0.1*rs);rod(b,a,c,0.16*rs,RIDGE,true);for(const q of [a,c])box(b,q[0],q[1]+0.22*rs,q[2],0.3*rs,0.5*rs,0.3*rs,-ry0,"#45494c");out.top=yr+0.5*rs;}
  else{const a=V3(0,0,yr);rod(b,[a[0],yr-0.05,a[2]],[a[0],yr+0.5*rs,a[2]],0.14*rs,"#5d6063");const g=new T.SphereGeometry(0.2*rs,8,6);const M=new T.Matrix4().makeTranslation(a[0],yr+0.55*rs,a[2]);K.add(b,g,M,"#5d6063");g.dispose();out.top=yr+0.75*rs;}
  if(o.plaque){const pq=o.plaqueK||1;const c=W(hu+0.16,0);const M=new T.Matrix4().makeRotationY(-ry0+Math.PI/2);M.setPosition(c[0],CT+0.35*rs,c[1]);M.scale(new T.Vector3(1.1*pq,0.42*pq,0.06));K.add(b,BOX,M,"#ffffff",o.plaque);}
  out.inFloor=(X,Z,pad)=>{const [u,v]=local(X,Z),p=pad||0;return Math.abs(u)<=hu+0.25+p&&Math.abs(v)<=hv+0.25+p;};
  steps(hu+0.25);return out;};

K.ready=true;
})();

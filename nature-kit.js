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
    const url="terrain/trail-ground.jpg",max=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const soil=window.MountainTerrain?.ecology?.uniforms?.gwEcoDuff?.value;
    if(soil?.name===url&&soil.anisotropy===max)return trailSoil=soil;
    // 숲의 필터 한도가 다르면 원본 그림만 재사용한다. 회수한 그림은 GPU에서 다시 읽지 않는다.
    const image=soil?.name===url&&Object.getOwnPropertyDescriptor(soil.source,"data")?.value;
    if(image){trailSoil=new T.Texture(image);trailSoil.needsUpdate=true;}
    else trailSoil=new T.TextureLoader().load(url);
    trailSoil.name=url;trailSoil.colorSpace=T.SRGBColorSpace;trailSoil.wrapS=trailSoil.wrapT=T.RepeatWrapping;
    trailSoil.anisotropy=max;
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
// Paged garden props keep shared corners. Flat buffers still receive triangle order.
function appendSolid(b,geo,m,leaf){
  const positions=geo.attributes.position.array,normals=geo.attributes.normal.array;
  let index=geo.index&&geo.index.array;
  const vertices=geo.attributes.position.count;
  if(index&&b.faces&&index.length>vertices){
    b.faces(index,vertices);index=null;
  }
  const count=index?index.length:vertices;
  if(!count)return;
  let po=b.p.reserve(count),no=b.n.reserve(count),co=b.c.reserve(count),uo=b.u.reserve(count);
  const p=b.p.page,n=b.n.page,c=b.c.page,u=b.u.page;
  const a=m.elements,t=N3.getNormalMatrix(m).elements,r=CC.r,g=CC.g,blue=CC.b;
  if(b.l){const lo=b.l.reserve(count);b.l.page.fill(leaf,lo,lo+count);}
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
    if(uv&&UV){b.u.push(uv[0]+(uv[2]-uv[0])*UV.getX(i),uv[1]+(uv[3]-uv[1])*UV.getY(i));}else b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l?.push(lf);}
  if(g!==geo)g.dispose();return b;};
// 상자(축 정렬, 회전 ry) 빠르게
const boxSource=new T.BoxGeometry(1,1,1),BOX=boxSource.toNonIndexed();
const boxRotation=new T.Euler();
K.box=function(b,cx,cy,cz,sx,sy,sz,ry,col,rx,rz){M4.makeRotationFromEuler(boxRotation.set(rx||0,ry||0,rz||0,"YXZ"));M4.scale(V.set(sx,sy,sz));M4.setPosition(cx,cy,cz);return K.add(b,b.faces?boxSource:BOX,M4,col);};
// 두 점 사이 막대(원기둥 n 각 또는 상자)
const rodSource=new T.CylinderGeometry(1,1,1,6,1,false),CYL6=rodSource.toNonIndexed();
const rodRotation=new T.Quaternion(),rodUp=new T.Vector3(0,1,0),rodCenter=new T.Vector3(),rodScale=new T.Vector3();
K.rod=function(b,a,c,r,col,box){const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-4;V.set(dx/L,dy/L,dz/L);rodRotation.setFromUnitVectors(rodUp,V);
  M4.compose(rodCenter.set((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2),rodRotation,rodScale.set(r,L,r));return K.add(b,b.faces?(box?boxSource:rodSource):(box?BOX:CYL6),M4,col);};
// 사각 면(네 점, 반시계) — 리본, 데크 판
const QUAD=[0,1,2,0,2,3];
K.quad=function(b,A,Bp,C,D,col,uv,leaf){
  const p=[A,Bp,C,D],indexed=!!b.faces;
  if(indexed)b.faces(QUAD,4);
  const e1=[Bp[0]-A[0],Bp[1]-A[1],Bp[2]-A[2]],e2=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];let nx=e2[1]*e1[2]-e2[2]*e1[1],ny=e2[2]*e1[0]-e2[0]*e1[2],nz=e2[0]*e1[1]-e2[1]*e1[0];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;if(ny<0&&!uv){nx=-nx;ny=-ny;nz=-nz;}
  const cs=Array.isArray(col)&&Array.isArray(col[0])?col:null;if(!cs)CC.set(col);
  for(let k=0;k<(indexed?4:6);k++){
    const j=indexed?k:QUAD[k],q=p[j];
    b.p.push(q[0],q[1],q[2]);b.n.push(nx,ny,nz);
    if(cs){const c=cs[j];b.c.push(c[0],c[1],c[2]);}else b.c.push(CC.r,CC.g,CC.b);
    if(uv)b.u.push(uv[j===1||j===2?2:0],uv[j<2?1:3]);else b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);
    b.l?.push(leaf||0);
  }
  return b;
};
K.geo=function(b){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(b.u,2));g.setAttribute("leaf",new T.Float32BufferAttribute(b.l,1));g.computeBoundingSphere();return g;};

/* ───────── 재질 ───────── */
// 인스턴스 색은 leaf 만큼만 받는다(줄기, 바위 받침은 정점색 그대로)
// 관목(K.shrubGeo)의 잎 카드는 활엽 아틀라스를 읽고, 바위처럼 카드가 아닌 면은 예전처럼 정점색만 쓴다
K.leafMat=function(opt){const leaves=window.WoodlandTrees&&!(opt&&opt.map)?{map:WoodlandTrees.material("broad").map,alphaTest:.36,side:T.DoubleSide}:{};
  const m=new T.MeshLambertMaterial(Object.assign({color:0xffffff,vertexColors:true},leaves,opt||{}));
  m.onBeforeCompile=sh=>{if(leaves.map)leafCards(sh);sh.vertexShader="attribute float leaf;\n"+sh.vertexShader.replace("#include <color_vertex>",
    "#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n vColor = vec3( 1.0 );\n#endif\n#ifdef USE_COLOR\n vColor *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, leaf );\n#endif");};
  m.customProgramCacheKey=()=>"natkit-leaf"+(m.flatShading?"f":"")+(leaves.map?"+":"");return m;};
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
  lines.forEach((ln,i)=>{const t=typeof ln==="string"?{t:ln}:ln;
    const max=w*.92,initial=Math.floor(lh*(t.k||.62)),weight=t.w||"700";
    const font=size=>weight+" "+size+"px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    g.font=font(initial);
    const width=g.measureText(t.t).width;
    if(width>max&&initial>8){
      // Probe the proportional fit first. Verify the next pixel as hinting
      // and fallback fonts can shift the boundary in either direction.
      let lo=8,hi=initial,guess=Math.min(hi-1,Math.max(9,Math.floor(initial*max/width))),first=true;
      while(hi-lo>1){
        g.font=font(guess);
        const fits=g.measureText(t.t).width<=max;
        if(fits)lo=guess;else hi=guess;
        guess=first?guess+(fits?1:-1):Math.floor((lo+hi)/2);
        first=false;
      }
      g.font=font(lo);
    }
    g.fillStyle=t.c||o.c||"#fff";g.fillText(t.t,o.align==="left"?x+w*0.04:x+w/2,y+lh*(i+0.5));});};

/* ───────── 나무, 덤불 도형 ───────── */
const jit=(g,amt,seed)=>{const r=K.rng(seed),P=g.attributes.position,map=new Map();for(let i=0;i<P.count;i++){const k=P.getX(i).toFixed(3)+","+P.getY(i).toFixed(3)+","+P.getZ(i).toFixed(3);let d=map.get(k);if(!d){d=[(r()-.5)*amt,(r()-.5)*amt,(r()-.5)*amt];map.set(k,d);}P.setXYZ(i,P.getX(i)+d[0],P.getY(i)+d[1],P.getZ(i)+d[2]);}g.computeVertexNormals();return g;};
const ico=(r,d)=>new T.IcosahedronGeometry(r,d);
// 관목: 잎 카드로 덮은 자연형 덩이(leaf 0.25, 잎 사진 색 + 인스턴스 색 조금) + 꽃 송이(leaf 1, 인스턴스 색이 초록이면 숨는다). 폭 1.25, 높이 0.8. K.leafMat 과 같이 쓴다
// 정점색 3칸과 leaf 값을 붙여 K.leafMat 으로 그릴 수 있게 한다
function forLeafMat(b,ratio,h,w,weight){
  const g=b.build(ratio,h,w,0,{kind:"azalea",height:h,width:w,shrub:true}),c=g.attributes.color,rgb=new Float32Array(c.count*3),leaf=new Float32Array(c.count);
  for(let i=0;i<c.count;i++){rgb[i*3]=c.getX(i);rgb[i*3+1]=c.getY(i);rgb[i*3+2]=c.getZ(i);leaf[i]=weight(i);}
  g.setAttribute("color",new T.BufferAttribute(rgb,3));g.setAttribute("leaf",new T.BufferAttribute(leaf,1));return g;
}
// 화단용 작은 포기(폭 1, 높이 1, 원점은 밑). flower: 꽃 송이 칸, 아니면 잎 칸. K.leafMat 과 같이 쓴다
K.tuftGeo=function(flower){
  const b=new VegBuffer(SHRUBS.azalea);
  for(let i=0;i<3;i++){const a=i*2.1+.4;b.puff([Math.cos(a)*.16,flower?.62+.12*i:.40+.10*i,Math.sin(a)*.16],flower?.74:.86,flower?.62:.80,flower?10:6,[Math.cos(a)*.4,1,Math.sin(a)*.4],.82+.09*i,false,a);}
  return forLeafMat(b,1,1,1,()=>flower?.88:.55);};
K.shrubGeo=function(detail,flowers){
  const sp=SHRUBS.azalea,b=new VegBuffer(sp),r=K.rng(511),n0=()=>b.count;shrub(b,sp,r,false,detail===0?18:30);const plain=n0();
  const rf=K.rng(733);// 가까운 꼴과 먼 꼴의 꽃 자리가 같다
  for(let i=0;i<(flowers||0);i++){const a=i*GOLD,q=.18+.24*rf(),y=.92-q*.9;b.puff([Math.cos(a)*q,y,Math.sin(a)*q],.24,.24,10,[Math.cos(a)*.6,1,Math.sin(a)*.6],1,false,a);}
  return forLeafMat(b,1,.8,1.25,i=>i<plain?.25:1);};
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

/* ───────── 나무와 관목 모양 (2026-12-24) ─────────
   index.html 의 WoodlandTrees 를 이어받아 같은 이름, 같은 인자로 새 모양을 준다. 이 파일보다 먼저 만들어진 나무는 adopt() 가 찾아 바꾼다.
   - 잎은 잔가지 묶음 카드(tools/bake_woodland_atlases.py)이고, 노멀은 수관 바깥쪽으로 굽혀 둥글게 음영이 진다. 수관 안쪽은 정점색으로 어둡다.
   - 먼 모양(그루당 삼각형 40~58개, 잎 카드가 늘 화면을 본다)과 가까운 모양(약 350~560개, 카드가 고정) 두 벌. 카메라에서 가까운 몇 그루만 가까운 모양으로 그리고
     (HERO, 종마다 그리기 호출 하나, 그림자는 먼 모양이 맡는다) 같은 자리의 먼 모양은 셰이더가 접는다. ?veg=0 이면 가까운 모양을 쓰지 않는다.
   - 계절: 겨울에는 낙엽수 잎 카드의 uv 를 맨가지 칸으로 옮긴다. 분홍 인스턴스 색(봄 벚나무)은 셰이더가 꽃 칸을 읽는다.
   사용법: K.plantTrees, K.plantShrubs, K.plantHedges, WoodlandTrees.geometry(종, 높이, 폭) */
// cells: 잎 칸, twig: 겨울 맨가지 칸, bark: 수피 반쪽, ratio: 높이/폭, [p, q]: 수관 옆모습 sin(πs^p)^q
const SPECIES={
  zelkova:{cells:[0,1],twig:[8,9],ratio:1.12,shape:[1.16,.42],low:.31,lump:1.45},
  cherry:{cells:[4,0],twig:[9,8],bark:1,ratio:.92,shape:[1,.46],low:.30,lean:1.6,lump:1.3},
  maple:{cells:[2],twig:[8,9],ratio:1.0,shape:[.92,.5],low:.27,lean:1.3,lump:1.2},
  ginkgo:{cells:[3],twig:[9,8],ratio:1.75,shape:[.62,.8],low:.17,leader:1},
  oak:{cells:[1,0,4],twig:[8,9],ratio:1.2,shape:[1.08,.42],low:.30,lump:1.7},
  magnolia:{cells:[6,4],twig:[9,8],ratio:1.25,shape:[.8,.55],low:.2},
  willow:{cells:[11],twig:[8,9],ratio:1.12,shape:[1.3,.5],low:.2,hang:1},
  plane:{cells:[2,1],twig:[8,9],ratio:1.25,shape:[1.05,.42],low:.28,lump:1.5},
  buckeye:{cells:[4,1],twig:[9,8],ratio:1.6,shape:[.72,.6],low:.2,leader:1},
  crape:{cells:[0],twig:[8,9],bark:1,ratio:1.05,shape:[1.3,.5],low:.36,lean:2,lump:1.4},
  pine:{needle:1,cells:[0,1,4],ratio:1.5,form:"pads"},
  fir:{needle:1,cells:[2,7,11],bark:1,ratio:1.95,form:"cone",rise:-.16},
  metasequoia:{needle:1,cells:[3,10],twig:[8,9],bark:1,ratio:2.5,form:"cone",rise:.3,flare:1.2},
  juniper:{needle:1,cells:[5,6],bark:1,ratio:1.7,form:"cone",rise:0}};
const ALIAS={broad:"zelkova",redmaple:"maple",zel:"zelkova",acer:"maple"};
const SHRUBS={
  boxwood:{cells:[7],box:.62,h:.75,w:.95},euonymus:{cells:[6,7],box:.7,h:1.1,w:1.2},
  yew:{needle:1,cells:[5,6],box:.4,h:1.3,w:1.1},azalea:{cells:[6],wild:1,h:.7,w:1.15,bloom:1},wild:{cells:[0,6],twig:[8,9],wild:1,h:1.1,w:1.4},
  pinepad:{needle:1,cells:[0,1,4],wild:1,h:1.6,w:3}};
const HEDGE_LEN=1.1;
Object.assign(PAL,{redmaple:[[.01,.42,.30],[.01,.36,.24],[.0,.62,.34],[.05,.15,.32]],
  metasequoia:[[.23,.42,.42],[.26,.36,.30],[.055,.52,.36],[.06,.14,.34]],magnolia:[[.24,.42,.42],[.27,.36,.30],[.11,.45,.38],[.08,.1,.36]],
  fir:[[.33,.26,.30],[.34,.24,.26],[.33,.22,.26],[.33,.16,.30]],juniper:[[.29,.34,.28],[.29,.33,.25],[.28,.28,.24],[.24,.22,.26]],
  plane:[[.24,.48,.42],[.25,.42,.30],[.10,.55,.40],[.08,.12,.36]],buckeye:[[.25,.48,.40],[.27,.44,.27],[.11,.62,.40],[.08,.12,.36]],crape:[[.17,.42,.38],[.27,.40,.29],[.03,.64,.40],[.07,.16,.42]]});
const speciesOf=kind=>SPECIES[kind]?kind:ALIAS[kind]||"zelkova";
const vegKind=(kind,o)=>o&&SHRUBS[kind]?kind:speciesOf(kind);

const SMALL=LOW||/^(ultra)?low$/.test(QS.get("gfx")||"");
// 정점 하나: 위치, 노멀, 아틀라스 uv, 음영(정점색), 칸 안 좌표와 갈래(0 수피, 1 낙엽수 잎, 2 늘푸른 잎, 관목은 +0.25)
class VegBuffer{
  constructor(sp,near){this.p=[];this.n=[];this.u=[];this.c=[];this.v=[];this.cell=[];this.i=[];this.f=[];this.sp=sp;this.flag=(sp.twig||sp.bloom?1:2)+(sp.h?.25:0);this.near=near;}
  get count(){return this.p.length/3;}
  vertex(p,n,u,v,color,lu=0,lv=0,flag=0,cell=255,face=[0,0,0,0],high=0){
    const l=Math.hypot(n[0],n[1],n[2])||1;
    this.p.push(p[0],p[1],p[2]);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.u.push(u,v);
    if(typeof color==="number")this.c.push(color,color,color,1);else this.c.push(color[0],color[1],color[2],1);
    this.v.push(lu,lv,flag,this.near?-1-high:2+high);this.f.push(face[0],face[1],face[2],face[3]);this.cell.push(cell);
  }
  // 가지: 점 목록을 따라 원통. radius(t, 각) 로 뿌리목 벌어짐까지. 수피는 마디마다 뒤집어 이어 붙인다
  limb(points,radius,sides,color){
    const start=this.count,half=(this.sp.bark||0)*.5,n=points.length-1;
    for(let k=0;k<=n;k++){
      const a=points[Math.max(0,k-1)],b=points[Math.min(n,k+1)],d=unit(sub(b,a)),x=unit(cross(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)),y=cross(d,x),t=k/n;
      for(let s=0;s<=sides;s++){
        const w=s/sides*Math.PI*2,c=Math.cos(w),q=Math.sin(w),r=radius(t,w),o=[x[0]*c+y[0]*q,x[1]*c+y[1]*q,x[2]*c+y[2]*q];
        this.vertex([points[k][0]+o[0]*r,points[k][1]+o[1]*r,points[k][2]+o[2]*r],o,half+.004+s/sides*.492,k%2?.245:.004,color(t));
      }
    }
    for(let k=0;k<n;k++)for(let s=0;s<sides;s++){const a=start+k*(sides+1)+s,b=a+sides+1;this.i.push(a,a+1,b,a+1,b+1,b);}
  }
  // 잎 카드: 밑동 쪽에서 up 방향으로 자란다. facing 은 카드가 보는 쪽, shade(p) → [노멀, 음영]
  card(center,up,facing,w,h,cell,shade,bend=0,flip=false){
    const f=unit(facing),k=dot(up,f),u=unit([up[0]-f[0]*k,up[1]-f[1]*k,up[2]-f[2]*k]),r=cross(u,f),start=this.count;
    const u0=(cell%4)/4,v0=1-((cell>>2)+1)/4;
    for(let j=0;j<4;j++){
      const a=j===1||j===2?1:0,b=j>1?1:0,x=(a-.5)*w,y=(b-.5)*h,z=(a===b?1:-1)*bend;
      const p=[center[0]+r[0]*x+u[0]*y+f[0]*z,center[1]+r[1]*x+u[1]*y+f[1]*z,center[2]+r[2]*x+u[2]*y+f[2]*z],[n,ao]=shade(p),lu=.012+(flip?1-a:a)*.976,lv=.012+b*.976;
      this.vertex(p,n,u0+lu*.25,v0+lv*.25,ao,lu,lv,this.flag,cell);
    }
    this.i.push(start,start+1,start+2,start,start+2,start+3);
  }
  // gwVeg.w: 먼 모양 2 + 카드 높이, 가까운 모양 -1 - 카드 높이. gwCard: 카드 가운데 점과 폭(0 이면 고정된 면)
  // 화면을 보는 잎 덩이. 셰이더가 가운데 점에서 펼친다. upright 면 세로축으로만 돈다(전나무 층).
  // 여기 적은 네 꼭짓점은 그림자용으로, 비스듬히 세워 둔다
  puff(c,w,h,cell,n,ao,upright=false,turn=0){
    const start=this.count,x=[Math.cos(turn),0,Math.sin(turn)],tilt=upright?0:.45,u=[-x[2]*Math.sin(tilt),Math.cos(tilt),x[0]*Math.sin(tilt)],u0=(cell%4)/4,v0=1-((cell>>2)+1)/4;
    for(let j=0;j<4;j++){
      const a=j===1||j===2?1:0,b=j>1?1:0,q=(a-.5)*w,y=(b-.5)*h,lu=.012+a*.976,lv=.012+b*.976;
      this.vertex([c[0]+x[0]*q+u[0]*y,c[1]+u[1]*y,c[2]+x[2]*q+u[2]*y],n,u0+lu*.25,v0+lv*.25,ao*(.84+.22*b),lu,lv,this.flag,cell,[c[0],c[1],c[2],upright?-w:w],h);
    }
    this.i.push(start,start+1,start+2,start,start+2,start+3);
  }
  // 만든 모양(폭 1, 높이 ratio)을 높이 h, 폭 w 로. 노멀은 역비율
  build(ratio,h,w,dy,wood){
    const g=new T.BufferGeometry(),P=this.p,N=this.n,sy=h/ratio;
    for(let i=0;i<P.length;i+=3){
      P[i]*=w;P[i+1]=P[i+1]*sy+dy;P[i+2]*=w;
      const x=N[i]/w,y=N[i+1]/sy,z=N[i+2]/w,l=Math.hypot(x,y,z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l;
    }
    for(let i=0;i<this.f.length;i+=4){if(!this.f[i+3])continue;this.f[i]*=w;this.f[i+1]=this.f[i+1]*sy+dy;this.f[i+2]*=w;this.f[i+3]*=w;const m=this.near?-1:2;this.v[i+3]=m+(this.v[i+3]-m)*sy;}
    for(const [name,data,size] of [["position",P,3],["normal",N,3],["uv",this.u,2],["color",this.c,4],["gwVeg",this.v,4],["gwCard",this.f,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(this.i);g.computeBoundingSphere();
    g.userData.wood=Object.assign(wood,{cells:Uint8Array.from(this.cell),bare:false});
    return g;
  }
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const GOLD=2.39996;

// 활엽수: 줄기가 갈라져 수관 껍질까지 뻗고, 잎 카드는 울퉁불퉁한 껍질을 따라 앉는다
function broadTree(b,sp,near,crownOnly,r){
  const H=sp.ratio,low=crownOnly?0:sp.low,span=1-low,[p,q]=sp.shape,lump=sp.lump||1,f1=r()*6,f2=r()*6,spare=Array.from({length:48},r);
  const mid=(low+span*.5)*H,half=span*.5*H;
  const profile=s=>Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(s,p))),q);
  const reach=(a,s)=>.5*profile(s)*(1-.11*lump+lump*(.10*Math.cos(3*a+f1+3*s)+.07*Math.cos(5*a+f2-5*s)));
  const shade=v=>{
    const x=v[0]/.5,y=(v[1]-mid)/half,z=v[2]/.5,d=Math.hypot(x,y,z),t=(v[1]/H-low)/span;
    return [[x,y*.9+.22,z],(.46+.54*ramp(.25,1,d))*(.80+.24*ramp(0,.8,t))];
  };
  const bark=sp.bark?.92:1;
  if(!crownOnly||near){
    const base=.021,lean=(sp.lean||1)*.018,fork=(low+.10)*H,trunk=[];
    if(!crownOnly){
      const rings=near?6:1,sides=near?8:4,soil=.075*H/(fork+.075*H);// 땅과 만나는 t
      for(let k=0;k<=rings;k++){const t=near?[0,.75*soil,1.15*soil,.32,.5,.75,1][k]:k,y=-.075*H+t*((near?fork:H*.66)+.075*H);trunk.push([Math.sin(t*2.6+f1)*lean*t,y,Math.cos(t*2.2+f2)*lean*t]);}
      b.limb(trunk,(t,a)=>base*(near?1.20-.40*t+(sp.flare||1)*Math.exp(-Math.max(0,t-soil)*11)*(.62+.34*Math.cos(5*a+f1)):1.45-1.15*t),sides,t=>bark*(.82+.18*ramp(0,.25,t))*(1-.28*ramp(.7,1,t)));
    }
    const top=near&&trunk[trunk.length-1]||[0,fork,0],n=near?(sp.leader?8:6):crownOnly?0:2;
    for(let k=0;k<n;k++){
      const a=f1+k*GOLD,s=sp.leader?.15+.75*k/n:.52+.34*((k*.618)%1),R=reach(a,s)*(near?.80:.62),y=(low+span*s)*H;
      const from=sp.leader?[0,Math.min(y-.10,top[1]+(H*.8-top[1])*k/n),0]:[top[0],top[1]-(near?.03*(k%3):.02),top[2]];
      const tip=[Math.cos(a)*R,y,Math.sin(a)*R],elbow=[from[0]*.4+tip[0]*.42,from[1]+(tip[1]-from[1])*.62,from[2]*.4+tip[2]*.42];
      b.limb(near?[from,elbow,tip]:[from,tip],t=>base*(near?.62:.5)*(1-.8*t)*(sp.leader?.7:1),near?4:3,t=>bark*(.72-.2*t));
    }
    if(sp.leader&&near)b.limb([top,[0,H*.62,0],[0,H*.93,0]],t=>base*.8*(1-.85*t),5,()=>bark*.7);
  }
  if(!sp.hang){// 잎 덩이 자리는 두 모양이 같다. 먼 모양은 덩이마다 화면을 보는 카드 한 장, 가까운 모양은 카드 예닐곱 장을 둥글게 두른다
    const N=crownOnly?(SMALL?16:22):SMALL?14:20,size=SMALL?.47:.41;// 낮음은 덩이를 줄이고 조금 크게(그루당 삼각형 12개 덜)
    for(let i=0;i<N;i++){
      const t=(i+.5)/N,s=.5-.5*Math.cos(Math.PI*(.21+.72*t)),a=i*GOLD+f2,inner=i%6===5,k=inner?.35:.74,R=Math.max(0,reach(a,s)-.10)*(k+.12*spare[i*2])/.86,y=low+span*(.5+(s-.5)*.76),w=size*(.74+.50*spare[i*2+1]);
      const c=[Math.cos(a)*R,y*H,Math.sin(a)*R],[n]=shade([c[0]*1.3,mid+(c[1]-mid)*1.25,c[2]*1.3]),dark=(.44+.56*ramp(.08,.40,R))*(.70+.34*t);// 수관 안쪽과 밑은 그늘
      if(!near){b.puff(c,w,w*.94,sp.cells[i%sp.cells.length],n,dark,false,a+.8);continue;}
      // 작은 카드 여러 장이 덩이를 둥글게 이룬다. 카드가 화면을 보므로 옆에서 본 종이가 드러나지 않는다
      const m=inner?4:9,rad=w*(.36+.12*r()),dir=unit(n),x=unit(cross(Math.abs(dir[1])>.9?[1,0,0]:[0,1,0],dir)),q=cross(dir,x);
      for(let j=0;j<m;j++){
        const g=j*GOLD+i,z=1-1.35*(j+.5)/m,e=Math.sqrt(1-z*z),o=[0,1,2].map(k=>dir[k]*z+(x[k]*Math.cos(g)+q[k]*Math.sin(g))*e),k=.85+.3*r(),cw=w*(.34+.24*r());
        b.puff([c[0]+o[0]*rad*k,c[1]+o[1]*rad*k*.9,c[2]+o[2]*rad*k],cw,cw*.94,sp.cells[(i+j)%sp.cells.length],[n[0]*.8+o[0]*.5,n[1]*.8+o[1]*.5,n[2]*.8+o[2]*.5],dark*(.70+.36*ramp(-.8,1,z*.5+o[1]*.6))*(.93+.14*r()),false,g);
      }
    }return;
  }
  for(let i=0,N=near?110:20;i<N;i++){// 버들: 껍질에서 늘어진 가지
    const t=(i+.5)/N,s=Math.max(.05,Math.min(.95,.5-.5*Math.cos(Math.PI*(.06+.90*t)))),a=i*GOLD+(r()-.5)*.5,w=(near?.20:.42)*(.82+.4*r()),drop=w*(near?1.9:1.35);
    const R=reach(a,s)*(near?.90:.74)*(.94+.12*r()),c=[Math.cos(a)*R,(low+span*(.5+(s-.5)*(near?.94:.80)))*H-drop*.22,Math.sin(a)*R];
    b.card(c,[Math.cos(a)*.25,-1,Math.sin(a)*.25],[Math.cos(a)+(r()-.5)*.9,.12,Math.sin(a)+(r()-.5)*.9],w*.8,drop,sp.cells[0],shade,w*.06,r()<.5);
  }
}
// 소나무(적송): 굽은 줄기, 위로 갈수록 붉은 껍질, 가지 끝마다 납작한 잎 구름이 층을 이룬다
function pineTree(b,sp,near,crownOnly,r){
  const H=sp.ratio,f=r()*6,low=crownOnly?0:.40;
  const axis=t=>[.055*Math.sin(t*3.6+f)-.055*Math.sin(f),t*H,.045*Math.sin(t*2.9+f*1.7)-.045*Math.sin(f*1.7)];
  const color=t=>{const k=ramp(.22,.5,t);return [(.72+.42*k)*(1-.1*t),(.74+.09*k)*(1-.1*t),(.76-.12*k)*(1-.1*t)];};
  if(!crownOnly){
    const pts=[],n=near?9:2;for(let k=0;k<=n;k++)pts.push(axis(-.06+k/n*1.0));
    b.limb(pts,(t,a)=>.0185*(1.12-.80*t+(near?Math.exp(-Math.max(0,t-.06)*22)*(.62+.34*Math.cos(5*a+f)):.25*(1-t))),near?8:3,color);
  }
  const n=near?12:7;
  for(let k=0;k<n;k++){
    const t=k/(n-1),h=low+(.93-low)*Math.pow(t,.85),a=f+k*GOLD,R=k===n-1?.03:(.31-.13*t)*(.80+.34*r())*(near?1:.78),at=axis(Math.min(1,h)),pad=(.225-.05*t)*(.9+.2*r());
    const c=[at[0]+Math.cos(a)*R,h*H+.02,at[2]+Math.sin(a)*R];
    if(near&&k<n-1){const from=axis(Math.max(.28,h-.10+.02*r()));b.limb([from,[(from[0]+c[0])*.5,from[1]+(c[1]-from[1])*.35-.01,(from[2]+c[2])*.5],[c[0],c[1]-.02,c[2]]],q=>.0092*(1.1-.75*q),4,()=>color(h*.9));}
    const shade=v=>{const x=(v[0]-c[0])/pad,y=(v[1]-c[1])/(pad*.62),z=(v[2]-c[2])/pad;return [[x*.7+v[0]*.8,y*.55+.62,z*.7+v[2]*.8],.44+.60*ramp(-.95,.75,y)];};
    if(!near){
      const n0=[c[0]*.9,.55,c[2]*.9];for(let j=0;j<2;j++){const w=a+(j?1.5:-1.3),d=pad*.42;b.puff([c[0]+Math.cos(w)*d,c[1]+pad*(j?.16:.02),c[2]+Math.sin(w)*d],pad*2.05,pad*1.30,sp.cells[(k+j)%3],n0,.80+.16*j,false,w);}
      continue;
    }
    const m=10;
    for(let j=0;j<m;j++){
      const w=a+(near?j*GOLD:(j?1.35:-.5)+r()*.4),d=near?(j%4===3?.25:.62)*pad:pad*.18,out=[Math.cos(w),0,Math.sin(w)],size=near?pad*1.08:pad*1.95;
      const rise=near?.35+.55*r():.5,roll=(near?(j%3-1)*.75:(j?.8:-.55))+(r()-.5)*.4,side=[-out[2],0,out[0]];
      const up=[out[0],rise,out[2]],n0=unit([-out[0]*rise,1,-out[2]*rise]),face=[n0[0]*Math.cos(roll)+side[0]*Math.sin(roll),n0[1]*Math.cos(roll),n0[2]*Math.cos(roll)+side[2]*Math.sin(roll)];
      b.card([c[0]+out[0]*d,c[1]+size*.10,c[2]+out[2]*d],up,face,size*1.12,size*.92,sp.cells[(k+j)%3],shade,size*.05,r()<.5);
    }
  }
}
// 전나무, 메타세쿼이아: 곧은 줄기에 가지가 층층이 돌려난 원뿔
function coneTree(b,sp,near,crownOnly,r){
  const H=sp.ratio,low=crownOnly?.02:sp.twig?.13:.09,f=r()*6;
  if(!crownOnly)b.limb([-.05,0,.05,.3,.65,.985].filter((_,k)=>near||k===0||k===5).map(t=>[0,t*H,0]),(t,a)=>.021*(1.06-t)*(1+(sp.flare||1)*Math.exp(-t*(near?16:5))*(near?.7+.35*Math.cos(6*a):.4)),near?7:3,()=>.86);
  if(!near){// 층마다 화면을 보는 치마 두 장: 아래로 넓은 가지 묶음이 겹쳐 원뿔이 된다
    const layers=9;
    for(let k=0;k<layers;k++){
      const t=k/(layers-1),R=(.5*Math.pow(1-t,sp.twig?.72:.84)+.05)*(.92+.16*r()),y=low+(.90-low)*Math.pow(t,.95),h=H*(sp.twig?.27:.24)*(1-.35*t);
      for(let j=0;j<2;j++){const a=f+k*2.1+j*Math.PI,d=R*.22;b.puff([Math.cos(a)*d,y*H+h*(.30+.14*j),Math.sin(a)*d],R*(j?1.7:2.05),h,sp.cells[(k+j)%sp.cells.length],[Math.cos(a)*.35,.42,Math.sin(a)*.35],.66+.34*t+.08*j,true,a+.6);}
    }return;
  }
  const layers=sp.twig?15:14,per=5;
  for(let k=0;k<layers;k++){
    const t=k/(layers-1),y=low+(.95-low)*Math.pow(t,.92),R=.5*Math.pow(1-t,sp.twig?.72:.86)*(.90+.2*r())+.055,rise=sp.rise+.55*t*t;
    for(let j=0;j<per;j++){
      const a=f+k*1.9+(j+(r()-.5)*.35)/per*Math.PI*2,L=R*(.88+.24*r()),out=[Math.cos(a),0,Math.sin(a)],side=[-out[2],0,out[0]],up=unit([out[0],rise,out[2]]),n0=unit([-out[0]*rise,1,-out[2]*rise]);
      const shade=v=>{const d=Math.hypot(v[0],v[2])/(R+.01);return [[v[0]/R*.95,.42,v[2]/R*.95],(.42+.60*ramp(.05,.95,d))*(.86+.2*t)];};
      for(const roll of [.92,-.80]){
        const face=[n0[0]*Math.cos(roll)+side[0]*Math.sin(roll),n0[1]*Math.cos(roll),n0[2]*Math.cos(roll)+side[2]*Math.sin(roll)],w=.92*L;
        b.card([up[0]*L*.5,y*H+up[1]*L*.5,up[2]*L*.5],up,face,w,L*1.06,sp.cells[(k+j)%sp.cells.length],shade,0,r()<.5);
      }
    }
  }
  const top=v=>[[v[0]*3,.6,v[2]*3],1];
  for(const a of [f,f+1.57])b.card([0,H*.945,0],[0,1,0],[Math.cos(a),0,Math.sin(a)],.17,H*.12,sp.cells[0],top);
}
// 관목: 짙은 속 덩어리를 잎 카드 껍질이 덮는다. box 가 클수록 다듬은 네모꼴, wild 는 가지가 사방으로 뻗은 자연형
function shrub(b,sp,r,hedge,cards){
  const f=r()*6,box=sp.box||0,core=sp.cells[sp.cells.length>1&&!sp.needle&&!sp.wild?1:0],u0=(core%4)/4+.075,v0=1-((core>>2)+1)/4+.075;
  const surface=(a,s)=>{// s 0 바닥 .. 1 꼭대기
    const y=s*.96,e=sp.wild?.62:.5-.32*box,c=Math.cos(a),q=Math.sin(a),k=Math.pow(Math.max(0,1-Math.pow(Math.max(0,(s-.25)/.75),2+box*5)),e)*(.86+.14*ramp(0,.3,s));
    const m=1/Math.pow(Math.pow(Math.abs(c),2+box*3)+Math.pow(Math.abs(q),2+box*3),1/(2+box*3)),w=sp.wild?1+.10*Math.cos(3*a+f)+.07*Math.cos(5*a-f):1;
    return [c*k*m*w*.46,y,q*k*m*w*.46];};
  const shade=v=>{const d=Math.hypot(v[0],v[2])/.5;return [[v[0]*2,(v[1]-.35)*1.3+.25,v[2]*2],(.50+.52*ramp(0,.85,v[1]))*(.72+.3*ramp(.2,.95,Math.max(d,v[1])))];};
  const solid=(p,ao)=>{const [n]=shade(p);b.vertex(p,n,u0+(p[0]+.5)*.1,v0+p[1]*.1,ao,.3+(p[0]+.5)*.4,.3+p[1]*.4,b.flag,core);};
  if(hedge){// 마디 하나: x 로 HEDGE_LEN, 폭 z 1, 높이 1
    const L=.5,wall=(corners,n,ao)=>{const s0=b.count;corners.forEach((p,k)=>b.vertex(p,n,u0+(k===1||k===2?.12:0),v0+(k>1?.12:0),ao[k>1?1:0],.3,.3,b.flag,core));b.i.push(s0,s0+1,s0+2,s0,s0+2,s0+3);};
    for(const q of [-1,1]){wall([[-L*q,0,.40*q],[L*q,0,.40*q],[L*q,.88,.41*q],[-L*q,.88,.41*q]],[0,.3,q],[.36,.62]);wall([[L*q,0,.40*q],[L*q,0,-.40*q],[L*q,.88,-.41*q],[L*q,.88,.41*q]],[q,.3,0],[.36,.62]);}
    wall([[-L,.88,.41],[L,.88,.41],[L,.88,-.41],[-L,.88,-.41]],[0,1,0],[.78,.78]);
    for(let i=0;i<24;i++){
      const x=(((i*.5698)%1)-.5)*.98,w=.44*(.85+.3*r()),cell=sp.cells[i%sp.cells.length];
      if(i%3===2){const z=(i%9<3?-1:i%9<6?0:1)*.30;b.puff([x,.84,z],w,w*.55,cell,[0,1,z*1.4],.96+.1*r(),true,(r()-.5)*.6);continue;}
      const q=i%3?1:-1,y=.15+.60*((i*.7549)%1);b.puff([x,y,q*.40],w,w*.92,cell,[0,.28,q],(.62+.42*y)*(.92+.16*r()),true,(r()-.5)*.5);
    }return;
  }
  if(!sp.wild||sp.bloom){
    const sides=6,rows=[0,.45,.84],s0=b.count,k=sp.wild?.72:.86;
    for(const s of rows)for(let j=0;j<=sides;j++){const p=surface(j/sides*6.2832,s);solid([p[0]*k,p[1]*k,p[2]*k],.32+.36*s);}
    solid([0,.96*k,0],.74);
    for(let m=0;m<2;m++)for(let j=0;j<sides;j++){const a=s0+m*(sides+1)+j,c=a+sides+1;b.i.push(a,c,a+1,a+1,c,c+1);}
    for(let j=0;j<sides;j++)b.i.push(s0+2*(sides+1)+j,s0+3*(sides+1),s0+2*(sides+1)+j+1);
  }
  const N=cards||(sp.wild?30:34);// 잎 덩이는 화면을 본다: 둥근 어깨에서 카드 끝이 꽃잎처럼 들뜨지 않는다
  for(let i=0;i<N;i++){
    const t=(i+.5)/N,s=Math.min(1,.10+.94*Math.pow(t,.78)),a=i*GOLD+f,p=surface(a,s),w=(sp.wild?.42:.40)*(.80+.40*r()),k=sp.wild?.80:.86;
    const c=[p[0]*k,Math.max(w*.40,p[1]*k),p[2]*k],[n,ao]=shade(p);
    b.puff(c,w,w,sp.cells[i%sp.cells.length],n,ao*(.90+.2*r()),false,a+.8);
  }
}
const FORMS={pads:pineTree,cone:coneTree};
const vegTemplates=new Map(),vegGeometries=new Set();
function vegGeometry(kind,height=1,width=1,crownOnly=false,near=false){
  const key=[kind,height,width,crownOnly,near].join("/");let g=vegTemplates.get(key);if(g)return g;
  const hedge=/-hedge$/.test(kind),name=hedge?kind.slice(0,-6):kind,sh=SHRUBS[name],species=sh?name:speciesOf(kind),sp=sh||SPECIES[species];
  const b=new VegBuffer(sp,near),r=K.rng(1409+species.length*97+species.charCodeAt(0)*13);
  if(sh)shrub(b,sp,r,hedge);else(FORMS[sp.form]||broadTree)(b,sp,near,crownOnly,r);
  const ratio=sh?1:sp.ratio;
  g=b.build(ratio,height,width,crownOnly?-height/2:0,{kind,height,width,crownOnly,shrub:!!sh,near});
  if(bareSeason)bare(g,true);
  vegTemplates.set(key,g);vegGeometries.add(g);return g;
}
// 아주 먼 나무(그루당 삼각형 16개)
function miniTree(kind,height,width){
  const key="mini/"+kind+height+"/"+width;let g=vegTemplates.get(key);if(g)return g;
  const sp=SPECIES[kind],b=new VegBuffer(sp,false),H=sp.ratio,pads=kind==="pine";
  b.limb([[0,-.03*H,0],[pads?.03:0,H*.62,0]],t=>.026*(1.2-.6*t),3,()=>.8);
  const P=pads?[[0,.88,0,.44,.30],[.17,.72,.08,.52,.30],[-.17,.64,-.06,.54,.30],[.03,.52,-.14,.46,.26],[-.05,.79,.15,.42,.26]]:[[0,.80,0,.56,.42],[.20,.60,.10,.58,.46],[-.20,.62,-.08,.58,.46],[.02,.46,-.18,.54,.40],[-.02,.52,.20,.54,.42]];
  P.forEach(([x,y,z,w,h],i)=>b.puff([x,y*H,z],w,h*H,sp.cells[i%sp.cells.length],[x*3,.35+(y-.5)*1.6,z*3],.62+.46*(y-.4),false,i*1.3));
  g=b.build(H,height,width,0,{kind,height,width,crownOnly:false,shrub:false,near:false});if(bareSeason)bare(g,true);
  vegTemplates.set(key,g);vegGeometries.add(g);return g;
}
// 겨울: 낙엽수 잎 카드를 맨가지 칸으로 옮긴다(그림자와 먼 나무 그림도 같은 uv 를 읽는다)
let bareSeason=false;
function bare(g,on){
  const wood=g.userData.wood;if(!wood||wood.bare===on)return;
  const sp=SHRUBS[wood.kind.replace(/-hedge$/,"")]||SPECIES[speciesOf(wood.kind)];if(!sp.twig)return;
  // 다른 모듈이 clone 한 도형은 userData 를 같이 쓰므로 제 것으로 떼어 둔다
  g.userData=Object.assign({},g.userData,{wood:Object.assign({},wood,{bare:on})});
  const uv=g.attributes.uv,veg=g.attributes.gwVeg;
  for(let i=0,n=0;i<uv.count;i++){
    const leaf=wood.cells[i];if(leaf===255)continue;const card=n++>>2;
    if(on&&wood.near&&card%5>2){uv.setXY(i,.001,.999);continue;}// 잎이 진 수관은 성글다(빈 칸을 읽어 사라진다)
    const cell=on?sp.twig[card%2]:leaf;
    uv.setXY(i,(cell%4)/4+veg.getX(i)*.25,1-((cell>>2)+1)/4+veg.getY(i)*.25);
  }
  uv.needsUpdate=true;
}

/* 재질: 두 아틀라스(활엽, 침엽) 재질 객체는 index.html 이 만든 것을 그대로 쓰고 셰이더 고리만 바꾼다 */
const U_HERO={value:new T.Vector4(0,0,0,0)},U_TONE={value:new T.Vector4(1,1,1,0)},ATLAS=SMALL?512:1024;
let barkNormal=null;
const VEG_VERTEX=`#include <color_vertex>
// 잎 카드 안 좌표, 카드마다 다른 수, 카드 안에 잎 그림을 몇 번 나눠 찍을지(먼 모양은 카드가 커서 더 잘게). 0 은 솎지 않는 면
vGwSpray = vec4( gwVeg.xy, fract( dot( gwCard.xyz, vec3( 37.7, 17.3, 91.3 ) ) ), gwCard.w == 0.0 ? ( fract( gwVeg.z ) > 0.1 ? 0.0 : 1.0 ) : fract( gwVeg.z ) > 0.1 ? 1.4 : gwVeg.w > 0.0 ? 2.7 : 1.7 );
#if defined( USE_COLOR_ALPHA ) && defined( USE_MAP )
vGwBloom = vec2( 0.0 );
if ( gwVeg.z < 0.5 ) vColor.rgb = color.rgb;
#ifdef USE_INSTANCING_COLOR
else if ( gwVeg.z > 1.5 ) vColor.rgb *= vec3( 1.22, 1.30, 1.34 );
else {
  // 분홍 = 봄 벚나무, 철쭉(roads.js 는 빨강 2로 표시). 잎 칸 대신 꽃 칸
  if ( instanceColor.r > 1.5 || ( instanceColor.r - instanceColor.g > 0.09 && instanceColor.b > instanceColor.g * 1.02 ) ) {
    // 관목은 꽃 송이 사이로 잎이 보인다(속 덩어리는 늘 잎). 물감 같은 분홍이 되지 않게 채도를 낮춘다
    bool gwBush = fract( gwVeg.z ) > 0.1;
    if ( ! gwBush || ( gwCard.w != 0.0 && vGwSpray.z < 0.56 ) ) {
      vGwBloom.x = 1.0; vMapUv = vec2( 0.25, 0.5 ) + gwVeg.xy * 0.25;
      vec3 gwPetal = instanceColor.r > 1.5 ? vec3( 1.0, 0.86, 0.89 ) : mix( vec3( 1.0 ), instanceColor / max( instanceColor.r, 0.01 ), clamp( ( instanceColor.r - instanceColor.g ) * 1.8, 0.35, 1.0 ) * ( gwBush ? 0.66 : 1.0 ) );
      vColor.rgb = gwPetal * ( gwBush ? color.rgb * 0.72 : 0.26 + 0.62 * color.rgb );
    } else vColor.rgb = color.rgb * vec3( 1.2, 1.25, 1.4 );
  } else { vGwBloom.y = smoothstep( 0.025, 0.24, instanceColor.r - instanceColor.g ); vColor.rgb *= mix( gwTone.rgb, vec3( 1.0 ), vGwBloom.y ) * mix( 1.0, 0.9 / max( 0.3, color.g ), gwTone.a ); }
}
#endif
#endif`;
// 화면을 보는 카드는 네 꼭짓점이 모두 가운데 점에서 출발한다. render.js 의 바람, 흔들림이 begin_vertex 를 바꿔도 카드가 찌그러지지 않는다
const VEG_START=`vec3 gwFrom = ( gwVeg.w > 2.0001 || gwVeg.w < - 1.0001 ) && gwCard.w != 0.0 ? gwCard.xyz : position;
#define position gwFrom
#include <begin_vertex>
#undef position`;
// 잎 덩이를 화면 쪽으로 펼친다. 관목은 속 덩어리에 카드가 잘려 줄이 생기지 않게 카메라 쪽으로 조금 당긴다
const VEG_FACE=`if ( ( gwVeg.w > 2.0001 || gwVeg.w < - 1.0001 ) && gwCard.w != 0.0 ) {
  vec4 gwMid = vec4( transformed, 1.0 ); vec2 gwOff = ( gwVeg.xy - 0.5 ) * vec2( abs( gwCard.w ), gwVeg.w > 0.0 ? gwVeg.w - 2.0 : - gwVeg.w - 1.0 );
  #ifdef USE_INSTANCING
    gwMid = instanceMatrix * gwMid; gwOff *= vec2( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ) );
  #endif
  vec3 gwUp = vec3( 0.0, 1.0, 0.0 ), gwRight = vec3( 1.0, 0.0, 0.0 );
  if ( gwCard.w < 0.0 ) { gwUp = normalize( viewMatrix[1].xyz ); gwRight = normalize( cross( gwUp, vec3( 0.0, 0.0, 1.0 ) ) + vec3( 1e-4, 0.0, 0.0 ) ); }
  else { float gwA = ( fract( gwCard.x * 37.7 + gwCard.z * 91.3 ) - 0.5 ) * 1.9; gwUp = vec3( sin( gwA ), cos( gwA ), 0.0 ); gwRight = vec3( gwUp.y, - gwUp.x, 0.0 ); }
  vec3 gwOut = gwRight * gwOff.x + gwUp * gwOff.y;
  mvPosition = modelViewMatrix * gwMid; mvPosition.xyz += gwOut;
  if ( fract( gwVeg.z ) > 0.1 ) mvPosition.xyz -= normalize( mvPosition.xyz ) * abs( gwOff.x ) * 0.9; gl_Position = projectionMatrix * mvPosition;
  #ifndef FLAT_SHADED
    vNormal = normalize( vNormal + gwOut * ( fract( gwVeg.z ) > 0.1 ? 0.30 : 0.40 ) / max( 0.01, abs( gwOff.x ) + abs( gwOff.y ) ) );
  #endif
}`;
const VEG_FOLD=`#include <project_vertex>
${VEG_FACE}
#ifdef USE_INSTANCING
if ( gwVeg.w > 1.5 && fract( gwVeg.z ) < 0.1 ) { vec4 gwAt = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); if ( distance( gwAt.xz, gwHero.xy ) < gwHero.z ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }
#endif`;
// 햇빛: 앞면은 조금 감싸고, 뒤에서 온 빛은 잎을 지나 노랗게 비친다. 해를 마주 보면 더 밝다
const VEG_LIGHT=`#include <lights_lambert_pars_fragment>
#undef RE_Direct
void gwLeafLight( const in IncidentLight light, const in vec3 point, const in vec3 n, const in vec3 eye, const in vec3 coat, const in LambertMaterial surface, inout ReflectedLight total ) {
  float facing = dot( n, light.direction );
  if ( gwLeaf < 0.5 ) { total.directDiffuse += saturate( facing ) * light.color * BRDF_Lambert( surface.diffuseColor ); return; }
  float through = saturate( 0.35 - facing * 0.65 ) , sun = saturate( - dot( eye, light.direction ) );
  vec3 pass = vec3( 0.84, 0.92, 0.55 ) * through * ( 0.34 + 0.66 * sun * sun );
  total.directDiffuse += ( saturate( facing * 0.82 + 0.18 ) + pass ) * light.color * BRDF_Lambert( surface.diffuseColor );
}
#define RE_Direct gwLeafLight`;
const SPRAY_NOISE=`float gwHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float gwNoise( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( gwHash( i ), gwHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gwHash( i + vec2( 0.0, 1.0 ) ), gwHash( i + vec2( 1.0 ) ), f.x ), f.y ); }
`;
const VEG_MAP=`#ifdef USE_MAP
gwLeaf = step( 0.25, vMapUv.y );
float gwTile = 1.0; vec2 gwUv = vMapUv, gwBox = floor( vMapUv * 4.0 );
bool gwSpray = gwLeaf > 0.5 && vGwSpray.w > 0.5 && ! ( gwBox.y == 1.0 && gwBox.x < 1.5 );// 겨울 맨가지 칸은 그대로
if ( gwSpray && gwSprayK > 0.9 && vGwSpray.w > 1.1 ) { // 카드 한 장에 잎 뭉치 한 덩이가 아니라 작은 뭉치 여럿을 찍는다
  gwTile = vGwSpray.w; gwUv = ( gwBox + 0.09 + 0.82 * fract( vGwSpray.xy * gwTile + vGwSpray.z * vec2( 7.3, 3.1 ) ) ) * 0.25;
}
#if __VERSION__ >= 300
diffuseColor *= textureGrad( map, gwUv, dFdx( vMapUv ) * gwTile, dFdy( vMapUv ) * gwTile );
#else
diffuseColor *= texture2D( map, gwUv );
#endif
#if __VERSION__ >= 300
{ // 밉맵에서 알파가 옅어진 만큼 되돌려 먼 잎이 앙상해지지 않게
  vec2 gwDx = dFdx( vMapUv ) * gwTile * ${ATLAS.toFixed(1)}, gwDy = dFdy( vMapUv ) * gwTile * ${ATLAS.toFixed(1)};
  diffuseColor.a *= 1.0 + 0.24 * clamp( 0.5 * log2( max( dot( gwDx, gwDx ), dot( gwDy, gwDy ) ) ), 0.0, 5.0 );
  // 옆에서 본 카드는 종이처럼 보이는 줄이 되므로 지운다
  vec3 gwFlat = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) );
  if ( gwLeaf > 0.5 ) diffuseColor.a *= smoothstep( 0.12, 0.46, abs( dot( gwFlat, normalize( vViewPosition ) ) ) ) * smoothstep( 0.5, 1.7, length( vViewPosition ) );// 눈앞을 가리는 잎도 비운다
  // 잎 덩이 사이 빈틈: 카드 안을 손바닥만 하게 솎고 가장자리는 더 성기게 해 둥근 비늘 꼴을 없앤다. 화소보다 잘아지면 그만둔다
  float gwFine = gwSprayK * ( 1.0 - smoothstep( 0.05, 0.16, length( fwidth( vGwSpray.xy ) ) ) );
  if ( gwSpray && gwFine > 0.01 ) {
    vec2 gwP = vGwSpray.xy * 5.7 + vGwSpray.z * 57.0; float gwN = gwNoise( gwP );
    ${SMALL?"":"gwN = gwN * 0.68 + gwNoise( gwP * 2.7 + 9.1 ) * 0.32;"}
    gwN += clamp( dot( diffuseColor.rgb, vec3( 0.22, 0.67, 0.11 ) ) * 7.0 - 0.7, -0.6, 0.6 ) * 0.34 * step( vGwBloom.x, 0.5 );// 잎마다 밝기가 달라 자른 자리가 잎 모양을 따른다
    float gwRim = dot( vGwSpray.xy - 0.5, vGwSpray.xy - 0.5 ) * 4.0, gwCut = mix( 0.20, 0.54, smoothstep( 0.15, 1.0, gwRim ) );
    diffuseColor.a *= mix( 1.0, smoothstep( gwCut - 0.07, gwCut + 0.07, gwN ), gwFine );
    diffuseColor.rgb *= mix( 1.0, 0.74 + 0.46 * smoothstep( gwCut, gwCut + 0.34, gwN ), gwFine );
  }
}
#endif
#ifdef USE_COLOR_ALPHA
if ( gwLeaf > 0.5 && vGwBloom.y > 0.0 ) { // 단풍: 사진의 초록은 버리고 명암만 남겨 인스턴스 색을 입힌다
  float gwL = dot( diffuseColor.rgb, vec3( 0.22, 0.67, 0.11 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, gwL * 5.4 * mix( vec3( dot( vColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), vColor.rgb, 0.80 ), vGwBloom.y );
}
#endif
#endif`;
// 나무 밑은 그늘이라도 잎을 지난 빛이 돈다(그림자를 받지 않는 옅은 빛)
const VEG_GLOW=`#include <emissivemap_fragment>
#if NUM_DIR_LIGHTS > 0
totalEmissiveRadiance += diffuseColor.rgb * directionalLights[ 0 ].color * mix( vec3( 0.05, 0.052, 0.042 ), vec3( 0.11, 0.115, 0.075 ), gwLeaf );
#endif`;
const VEG_BARK=`#include <normal_fragment_begin>
normal *= faceDirection; nonPerturbedNormal = normal;
#if defined( GW_BARK_N ) && defined( USE_MAP ) && __VERSION__ >= 300
if ( vMapUv.y < 0.25 ) {
  vec3 gwQ0 = dFdx( - vViewPosition ), gwQ1 = dFdy( - vViewPosition ); vec2 gwS0 = dFdx( vMapUv ), gwS1 = dFdy( vMapUv );
  vec3 gwT = gwQ0 * gwS1.y - gwQ1 * gwS0.y, gwB = gwQ1 * gwS0.x - gwQ0 * gwS1.x; float gwDet = gwS0.x * gwS1.y - gwS1.x * gwS0.y;
  vec2 gwN = texture2D( gwBark, vec2( vMapUv.x, vMapUv.y * 2.0 + gwBarkRow ) ).xy * 2.0 - 1.0; gwN *= sign( gwDet ) * 0.9;
  float gwLt = max( dot( gwT, gwT ), dot( gwB, gwB ) );
  if ( gwLt > 0.0 ) normal = normalize( normal + ( gwT * gwN.x + gwB * gwN.y ) * inversesqrt( gwLt ) );
}
#endif`;
function vegShader(shader,needle){
  shader.uniforms.gwHero=U_HERO;shader.uniforms.gwTone=U_TONE;
  shader.vertexShader="attribute vec4 gwVeg;\nattribute vec4 gwCard;\nuniform vec4 gwHero;\nuniform vec4 gwTone;\nvarying vec2 vGwBloom;\nvarying vec4 vGwSpray;\n"+shader.vertexShader.replace("#include <color_vertex>",VEG_VERTEX).replace("#include <begin_vertex>",VEG_START).replace("#include <project_vertex>",VEG_FOLD);
  let head="varying vec2 vGwBloom;\nvarying vec4 vGwSpray;\nfloat gwLeaf = 1.0;\n"+SPRAY_NOISE+"const float gwSprayK = "+(needle?"0.45":"1.0")+";\n";
  if(barkNormal){shader.uniforms.gwBark={value:barkNormal};head="#define GW_BARK_N\nuniform sampler2D gwBark;\nconst float gwBarkRow = "+(needle?"0.0":"0.5")+";\n"+head;}
  shader.fragmentShader=head+shader.fragmentShader.replace("#include <lights_lambert_pars_fragment>",VEG_LIGHT).replace("#include <map_fragment>",VEG_MAP).replace("#include <normal_fragment_begin>",VEG_BARK).replace("#include <emissivemap_fragment>",VEG_GLOW);
}

const planted=new Set(),PAINT=new T.Color();
// K.leafMat 용: 카드 면만 잎 사진을 읽고 둥근 노멀을 쓴다. 꽃 송이는 초록 인스턴스에서 접는다
function leafCards(sh){
  sh.vertexShader="attribute vec4 gwVeg;\nattribute vec4 gwCard;\nvarying vec4 vGwCard;\n"+sh.vertexShader.replace("#include <begin_vertex>",VEG_START).replace("#include <project_vertex>","#include <project_vertex>\nvec3 gwRound = normalize( transformedNormal );\n"+VEG_FACE.replace("#ifndef FLAT_SHADED\n    vNormal = normalize( vNormal +","#if 1\n    gwRound = normalize( gwRound +")+
    "\nvGwCard = vec4( gwRound, step( 1.5, gwVeg.w ) );\n#ifdef USE_INSTANCING_COLOR\nif ( leaf > 0.9 && gwVeg.w > 1.5 && instanceColor.g >= instanceColor.r ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );\n#endif");
  sh.fragmentShader="varying vec4 vGwCard;\n"+sh.fragmentShader.replace("#include <map_fragment>","diffuseColor *= mix( vec4( 1.0 ), texture2D( map, vMapUv ), vGwCard.w );")
    .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nif ( vGwCard.w > 0.5 ) normal = normalize( vGwCard.xyz );");
}
const Woodland=window.WoodlandTrees;
if(Woodland)(function(){
  const original={geometry:Woodland.geometry,material:Woodland.material};
  if(!SMALL&&QS.get("veg")!=="0"){
    barkNormal=new T.TextureLoader().load("tex/woodland-bark-n.webp");barkNormal.anisotropy=4;
  }
  const isNeedle=kind=>{const name=String(kind).replace(/-hedge$/,"");return !!(SHRUBS[name]||SPECIES[speciesOf(name)]).needle;};
  const materials=[false,true].map(needle=>{
    const m=original.material(needle?"pine":"broad");
    m.alphaTest=.36;m.onBeforeCompile=shader=>vegShader(shader,needle);
    m.customProgramCacheKey=()=>"woodland-veg4"+(needle?"n":"b")+(barkNormal?"+":"");
    delete m.userData.gwTree;// render.js 가 바람을 다시 입힌다(새 도형을 보면 treeTick 이 부른다)
    m.needsUpdate=true;return m;
  });
  Woodland.material=kind=>materials[isNeedle(kind)?1:0];
  Woodland.geometry=(kind,height,width,crownOnly)=>vegGeometry(kind,height,width,!!crownOnly);
  // 키 작은 "나무"는 관목이다. 넓고 납작한 소나무 수관은 가지 끝 잎 덩이다
  const shortKind=(kind,height,width,crownOnly)=>SHRUBS[kind]?kind:height<2.3?(isNeedle(kind)?"yew":width>height*1.25?"azalea":"euonymus"):crownOnly&&kind==="pine"&&height<width*.8?"pinepad":kind;
  Woodland.instances=(kind,placements,crownOnly=false)=>{
    let h=0,w=0;for(const p of placements){h=Math.max(h,p.height);w=Math.max(w,p.width);}
    const shape=placements.length?shortKind(kind,h,w,crownOnly):kind;
    const mesh=new T.InstancedMesh(vegGeometry(shape,1,1,crownOnly),Woodland.material(shape),placements.length),o=new T.Object3D(),color=new T.Color();
    placements.forEach(({x,y,z,width,height,depth,yaw,color:paint},i)=>{
      o.position.set(x,y,z);o.rotation.y=yaw??i*GOLD;o.scale.set(width,height,depth??width);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
      const tone=.83+.17*((i*53)%97)/96;
      mesh.setColorAt(i,paint==null?color.setRGB(.98*tone,tone,.97*tone):Woodland.tint(color.set(paint)));
    });
    mesh.computeBoundingSphere();return mesh;
  };

  /* 이 파일보다 먼저 만들어진 나무와, 색칠한 공 모양 관목을 새 모양으로 */
  const olds=[];for(const kind of ["broad","pine","willow"])for(const crown of [false,true]){const g=original.geometry(kind,1,1,crown);g.computeBoundingBox();olds.push({kind,crown,g,box:g.boundingBox});}
  const M=new T.Matrix4(),size=(b,k)=>b.max[k]-b.min[k];
  function recognise(g){
    const P=g.attributes.position,U=g.attributes.uv;if(!P||!U)return null;
    if(!g.boundingBox)g.computeBoundingBox();const B=g.boundingBox;let best=null;
    for(const o of olds){
      const Q=o.g.attributes.position;if(Q.count!==P.count||o.g.attributes.uv.getY(0)!==U.getY(0))continue;
      const w=size(B,"x")/size(o.box,"x"),h=size(B,"y")/size(o.box,"y"),dy=B.min.y-o.box.min.y*h;let e=0;
      for(let i=0;i<P.count;i+=3)e+=Math.abs(P.getY(i)-Q.getY(i)*h-dy)/h;
      if(!best||e<best.e)best={e,kind:o.kind,crown:o.crown,h,w,dy};
    }
    return best;
  }
  const replaced=new WeakMap();
  // campus-dressing.js 의 먼 나무는 옛 아틀라스 자리(그림 전체가 나무 한 그루)를 읽는 십자판이라, 새 아틀라스에서는 흰 꽃 칸이 막대사탕처럼 보였다.
  // 줄기 하나와 잎 덩이 몇 개로 된 가장 싼 꼴(삼각형 16개)로 바꾼다
  function farCross(g){
    const P=g.attributes.position,U=g.attributes.uv;if(!P||!U||P.count!==8||g.attributes.gwVeg||Math.abs(U.getY(0)-.25)>.01)return null;
    if(!g.boundingBox)g.computeBoundingBox();const B=g.boundingBox,h=B.max.y,pine=U.getX(1)-U.getX(0)<.75;
    let w=0;for(let i=0;i<8;i++)w=Math.max(w,2*Math.hypot(P.getX(i),P.getZ(i)));
    return miniTree(pine?"pine":"zelkova",h,w);
  }
  function upgrade(mesh){
    const g=mesh.geometry;let next=replaced.get(g);
    if(!next){
      const found=recognise(g);if(!found)return false;
      let tall=0,wide=0;if(mesh.isInstancedMesh)for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,M);const e=M.elements;tall=Math.max(tall,Math.abs(e[5])*found.h);wide=Math.max(wide,Math.hypot(e[0],e[2])*found.w);}
      const near=v=>Math.round(v*1000)/1000,base=mesh.userData.woodKind||found.kind,kind=tall?shortKind(base,tall,wide,found.crown):base;
      next=vegGeometry(kind,near(found.h),near(found.w),found.crown);
      if(Math.abs(found.dy)>.002)next=next.clone().translate(0,found.dy,0);
      replaced.set(g,next);
    }
    mesh.geometry=next;if(mesh.isInstancedMesh&&mesh.boundingSphere)mesh.computeBoundingSphere();
    if(mesh.geometry.userData.wood.kind!==undefined&&isNeedle(mesh.geometry.userData.wood.kind)!==(mesh.material===materials[1])&&materials.includes(mesh.material))mesh.material=Woodland.material(mesh.geometry.userData.wood.kind);
    return true;
  }
  // 정이십면체나 둥근 덩어리에 초록 인스턴스 색만 칠한 관목(대계단 화단, 도서관 앞, 구역 화단)
  const green=c=>c.g>c.r*1.05&&c.g>c.b*1.1,CX=new T.Color();
  function dressSolid(mesh){
    const g=mesh.geometry,m=mesh.material;if(!mesh.instanceColor||!mesh.count||Array.isArray(m)||m.map||m.flatShading||!m.isMeshLambertMaterial)return;
    const round=g===solidBush||g.type==="IcosahedronGeometry"&&g.parameters.detail===1;if(!round)return;
    let n=0;const step=Math.max(1,mesh.count>>4);let k=0;for(let i=0;i<mesh.count;i+=step,k++){mesh.getColorAt(i,CX);if(green(CX))n++;}
    if(n<k*.6)return;
    if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,h=size(b,"y"),w=size(b,"x"),key="solid/"+b.min.y.toFixed(3)+"/"+h.toFixed(3)+"/"+w.toFixed(3);
    let shell=vegTemplates.get(key);if(!shell){shell=vegGeometry("boxwood",h,w).clone().translate(0,b.min.y,0);vegTemplates.set(key,shell);}
    mesh.geometry=shell;mesh.material=Woodland.material("boxwood");
    for(let i=0;i<mesh.count;i++){mesh.getColorAt(i,CX);mesh.setColorAt(i,Woodland.tint(CX.multiplyScalar(1.6)));}
    mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
  }
  let solidBush=null;const oldBush=Woodland.bushGeometry;
  Woodland.bushGeometry=()=>solidBush||(solidBush=oldBush());
  if(oldBush)solidBush=oldBush();

  // render.js 의 먼 나무 판은 구운 초록 그림에 인스턴스 색을 그대로 곱해 벚꽃과 단풍이 갈색이 된다.
  // 가까운 나무와 같이 명암만 남겨 색을 입히고 줄기는 물들이지 않는다(기존 고리 뒤에 이어 붙임). 아틀라스 왼쪽 반(소나무 칸)은 꽃도 단풍도 없다
  function dressImpostor(mesh){
    const m=mesh.material;if(m.userData.gwVeg)return;m.userData.gwVeg=1;const hook=m.onBeforeCompile,key=m.customProgramCacheKey;
    m.onBeforeCompile=function(sh,renderer){hook.call(this,sh,renderer);sh.fragmentShader=sh.fragmentShader.replace("diffuseColor.rgb *= vGwC * gwTint",
      "float gwCrown=smoothstep(0.22,0.36,vMapUv.y);float gwWarm=smoothstep(0.025,0.24,vGwC.r-vGwC.g)*gwCrown*step(0.5,vMapUv.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(0.22,0.67,0.11))*4.2),gwWarm);diffuseColor.rgb *= mix(vec3(1.0),vGwC,gwCrown) * gwTint");};
    m.customProgramCacheKey=function(){return key.call(this)+"|veg";};m.needsUpdate=true;
  }

  /* 가까운 나무: 카메라 둘레의 몇 그루를 정밀한 모양으로 */
  const HERO={cap:SMALL?8:19,range:SMALL?20:34,meshes:new Map(),x:1e9,z:1e9,at:0,shown:0};
  let sources=[];const E=new T.Matrix4(),at=new T.Vector3();
  const heroOn=QS.get("veg")!=="0";
  function adopt(){
    const G=window.__g;if(!G||!G.scene)return;sources=[];
    G.scene.traverse(o=>{
      if(!o.isMesh||!o.geometry||o.userData.gwHero)return;const m=o.material;
      if(o.userData.gwImp&&o.geometry.attributes.gwC){dressImpostor(o);return;}
      if(!o.geometry.userData.wood){
        if(m&&m.name&&m.name.startsWith("woodland-")){if(!upgrade(o)){const far=farCross(o.geometry);if(!far)return;o.geometry=far;}}else{if(o.isInstancedMesh)dressSolid(o);if(!o.geometry.userData.wood)return;}
      }
      const g=o.geometry,wood=g.userData.wood;vegGeometries.add(g);if(wood.bare!==bareSeason)bare(g,bareSeason);
      if(o.isInstancedMesh&&!wood.shrub&&!wood.near)sources.push(o);
    });
    HERO.at=0;
  }
  const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
  function heroes(){
    const G=window.__g,view=window.FieldLink?.view,c=view?.eye?{x:view.eye[0],z:view.eye[2]}:G.camera.position,now=performance.now();
    if(Math.hypot(c.x-HERO.x,c.z-HERO.z)<2&&now-HERO.at<1500)return;
    HERO.x=c.x;HERO.z=c.z;HERO.at=now;
    const found=[],R=HERO.range;
    for(const o of sources){
      if(!o.parent||!o.geometry.userData.wood||!visible(o))continue;const a=o.instanceMatrix.array;o.updateWorldMatrix(true,false);const w=o.matrixWorld.elements,plain=w[0]===1&&w[10]===1;
      for(let i=0;i<o.count;i++){
        const j=i*16;if(a[j]===0&&a[j+5]===0)continue;let x=a[j+12]+w[12],z=a[j+14]+w[14];
        if(!plain){at.set(a[j+12],a[j+13],a[j+14]).applyMatrix4(o.matrixWorld);x=at.x;z=at.z;}
        const d=Math.hypot(x-c.x,z-c.z);if(d<R)found.push([d,o,i]);
      }
    }
    found.sort((p,q)=>p[0]-q[0]);
    const n=Math.min(HERO.cap,found.length);U_HERO.value.set(c.x,c.z,found.length>n?found[n][0]-.005:R,0);
    for(const h of HERO.meshes.values())h.count=0;
    for(let k=0;k<n;k++){
      const [d,o,i]=found[k];if(d>=U_HERO.value.z)continue;
      const g=o.geometry,key=g.uuid+o.material.uuid+o.receiveShadow;let h=HERO.meshes.get(key);
      if(!h){
        const wood=g.userData.wood;let fine=vegGeometry(wood.kind,wood.height,wood.width,wood.crownOnly,true);
        if(!g.boundingBox)g.computeBoundingBox();const base=vegGeometry(wood.kind,wood.height,wood.width,wood.crownOnly);if(!base.boundingBox)base.computeBoundingBox();
        const dy=g.boundingBox.min.y-base.boundingBox.min.y;if(Math.abs(dy)>.002){fine=fine.clone().translate(0,dy,0);vegGeometries.add(fine);}
        h=new T.InstancedMesh(fine,o.material,HERO.cap);h.instanceColor=new T.InstancedBufferAttribute(new Float32Array(HERO.cap*3).fill(1),3);
        h.name="veg-near";h.frustumCulled=false;h.castShadow=false;h.receiveShadow=o.receiveShadow;h.count=0;Object.assign(h.userData,{gwHero:1,gwImp:1,__pfDone:1,bedsDone:1,lm:1});
        G.scene.add(h);HERO.meshes.set(key,h);
      }
      o.getMatrixAt(i,E);E.premultiply(o.matrixWorld);h.setMatrixAt(h.count,E);
      if(o.instanceColor)h.instanceColor.array.set(o.instanceColor.array.subarray(i*3,i*3+3),h.count*3);else h.instanceColor.array.fill(1,h.count*3,h.count*3+3);
      h.count++;
    }
    HERO.shown=0;for(const h of HERO.meshes.values()){h.visible=h.count>0;HERO.shown+=h.count;if(h.count){h.instanceMatrix.needsUpdate=true;h.instanceColor.needsUpdate=true;}}
  }
  // 새 잎이 돋는 봄은 밝은 연두, 가을에 아직 물들지 않은 잎은 누르스름하다
  const TONES={spring:[1.96,1.92,2.64],summer:[1.60,1.66,2.20],autumn:[1.52,1.38,1.10],winter:[1.1,1.1,1.1]};let season="";
  function seasons(){
    const s=K.season();if(s===season)return;season=s;U_TONE.value.set(...(TONES[s]||TONES.summer),s==="winter"?.75:0);// 겨울은 잎 그늘을 걷는다
    bareSeason=s==="winter";for(const g of vegGeometries)bare(g,bareSeason);for(const m of planted)paint(m);HERO.at=0;
  }
  const t0=performance.now();let nextAdopt=0;
  function tick(now){
    requestAnimationFrame(tick);if(document.hidden||!window.__g)return;
    try{
      if(now>nextAdopt){nextAdopt=now+(now-t0<120000?2500:9000);seasons();adopt();}
      // trees.js 가 나무를 맡으면 가까운 나무 모양을 따로 그리지 않는다(관목, 생울타리는 그대로)
      const taken=window.Trees&&window.Trees.active;
      if(taken){if(HERO.shown){for(const h of HERO.meshes.values()){h.count=0;h.visible=false;}HERO.shown=0;U_HERO.value.z=0;}}
      else if(heroOn)heroes();
    }catch(e){if(!tick.warned){tick.warned=1;console.warn("[veg]",e);}}
  }
  seasons();adopt();if(window.requestAnimationFrame)requestAnimationFrame(tick);
  K.veg={hero:HERO,adopt,season:seasons,sources:()=>sources,geometry:vegGeometry};
})();

/* 단장 엔진, 구역 모듈용: 목록을 종마다 InstancedMesh 하나로 */
const spot=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);};
function paint(mesh){
  const {kind,tones}=mesh.userData.veg,s=K.seasonIdx(),sp=SHRUBS[kind];
  tones.forEach((t,i)=>{
    const k=.80+.24*t;
    if(!sp)K.treeColor(kind,K.rng(1+Math.floor(t*1e6)),PAINT).multiplyScalar(k);
    else if(sp.bloom&&s===0&&t>.35)PAINT.set(["#e0679b","#c9426f","#f0b7cd","#f4eef0"][Math.floor(t*37)%4]);
    else if(sp.bloom&&s>=2)PAINT.setRGB(.86*k,.56*k,.40*k);
    else PAINT.setRGB((.94+.1*t)*k,k,(.88+.1*(1-t))*k);
    mesh.setColorAt(i,PAINT);
  });
  mesh.instanceColor.needsUpdate=true;
}
function plantKind(kind,list,o,place){
  const mesh=new T.InstancedMesh(vegGeometry(kind,1,1),WoodlandTrees.material(kind),list.length),at=new T.Object3D(),tones=[];
  list.forEach((item,i)=>{at.rotation.set(0,0,0);tones.push(place(at,item));at.updateMatrix();mesh.setMatrixAt(i,at.matrix);});
  mesh.name=(o.name||"plants")+"-"+kind;mesh.castShadow=o.shadow!==false&&!LOW;mesh.receiveShadow=true;mesh.userData.veg={kind:kind.replace(/-hedge$/,""),tones};mesh.userData.__pfDone=1;
  mesh.setColorAt(0,PAINT.setRGB(1,1,1));paint(mesh);planted.add(mesh);mesh.addEventListener("dispose",()=>planted.delete(mesh));mesh.computeBoundingSphere();return mesh;
}
const byKind=(list,name)=>{const m=new Map();for(const t of list){const k=name(t.sp);if(!m.has(k))m.set(k,[]);m.get(k).push(t);}return m;};
K.plantTrees=(list,o={})=>[...byKind(list,sp=>sp==="redmaple"?sp:speciesOf(sp))].map(([kind,items])=>plantKind(kind,items,o,(at,t)=>{
  const a=t.tone??spot(t.x,t.z),b=spot(t.z,t.x+3.1),h=t.h||8,w=t.w||h/SPECIES[speciesOf(kind)].ratio*(.86+.28*b);
  at.position.set(t.x,t.y,t.z);at.rotation.set((b-.5)*.07,t.yaw??a*6.2832,(a-.5)*.07);at.scale.set(w,h,w*(.92+.16*a));return a;}));
K.plantShrubs=(list,o={})=>[...byKind(list,sp=>SHRUBS[sp]?sp:"wild")].map(([kind,items])=>plantKind(kind,items,Object.assign({shadow:false},o),(at,t)=>{
  const sp=SHRUBS[kind],a=t.tone??spot(t.x,t.z),b=spot(t.z,t.x+3.1),w=t.w||sp.w*(.85+.3*a);
  at.position.set(t.x,t.y-.03,t.z);at.rotation.set(0,t.yaw??b*6.2832,0);at.scale.set(w,t.h||sp.h*(.85+.3*b),t.d||w*(.9+.2*b));return a;}));
K.plantHedges=(rows,o={})=>{
  const list=[];
  for(const row of rows){
    const sp=SHRUBS[row.sp]&&!SHRUBS[row.sp].wild?row.sp:row.sp==="azalea"?"azalea":"boxwood",h=row.h||.8,w=row.w||.8,P=row.p;
    for(let i=1;i<P.length;i++){
      const [ax,az]=P[i-1],[bx,bz]=P[i],L=Math.hypot(bx-ax,bz-az);if(L<.2)continue;const n=Math.max(1,Math.round(L/HEDGE_LEN));
      for(let k=0;k<n;k++){const t=(k+.5)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;list.push({sp,x,z,h,w,len:L/n,yaw:Math.atan2(-(bz-az),bx-ax)+(k%2?Math.PI:0),y:typeof o.y==="function"?o.y(x,z):o.y||0});}
    }
  }
  return [...byKind(list,sp=>sp+"-hedge")].map(([kind,items])=>plantKind(kind,items,o,(at,t)=>{
    const a=spot(t.x,t.z);at.position.set(t.x,t.y-.06,t.z);at.rotation.set(0,t.yaw,0);at.scale.set(t.len*1.04,t.h*(.97+.06*a)+.06,t.w);return a;}));
};
K.plantHedge=(sp,points,o={})=>K.plantHedges([{sp,h:o.h,w:o.w,p:points}],o)[0];

/* ───────── 거리 인스턴서 ─────────
   store가 있으면 m은 그 배열의 시작점, 없으면 Float32Array(16)이다.
   items: [{m, c:[r,g,b], x, z}] → 64m 칸. tick(cam) 에서 카메라가 12m 넘게 움직였으면 반경 안 칸만 앞쪽에 채움 */
K.cellInstancer=function(im,items,radius,cell,store){
  cell=cell||64;
  const rows=new Map(),order=[],previous=[];
  for(const it of items){
    const x=Math.floor(it.x/cell),z=Math.floor(it.z/cell);
    let row=rows.get(z);if(!row)rows.set(z,row=new Map());
    let block=row.get(x);if(!block)row.set(x,block={d:0,list:[]});
    block.list.push(it);
  }
  const MA=im.instanceMatrix.array,CA=im.instanceColor?.array,cap=im.instanceMatrix.count;
  const st={shown:0,total:items.length,cap},r2=(radius+cell*.71)**2,R=Math.ceil(radius/cell)+1;
  let lx=1e9,lz=1e9;
  function changed(a,start,end){
    // 빈 목록이 먼저 그려질 수도 있으므로 버전 0부터 변경 범위를 모은다.
    const p=a.updateRanges[0],from=start*a.itemSize,to=end*a.itemSize;
    if(p){
      const last=Math.max(to,p.start+p.count);
      p.start=Math.min(p.start,from);p.count=last-p.start;
    }else a.addUpdateRange(from,to-from);
    a.needsUpdate=true;
  }
  function fill(cx,cz,force){
    if(!force&&Math.hypot(cx-lx,cz-lz)<12)return false;
    lx=cx;lz=cz;order.length=0;
    const ci=Math.floor(cx/cell),cj=Math.floor(cz/cell);
    for(let j=cj-R;j<=cj+R;j++){
      const row=rows.get(j);if(!row)continue;
      const mz=(j+.5)*cell-cz;
      for(let i=ci-R;i<=ci+R;i++){
        const block=row.get(i);if(!block)continue;
        const mx=(i+.5)*cell-cx,d=mx*mx+mz*mz;
        if(d<=r2){block.d=d;order.push(block);}
      }
    }
    order.sort((p,q)=>p.d-q.d);
    // 같은 칸이 같은 순서로 이어지는 앞부분은 그대로 둔다. 뒤쪽 칸의 크기는 다를 수 있다.
    let n=0,used=0,first=-1;
    for(const block of order){
      if(n>=cap)break;
      if(first<0&&!force&&previous[used]===block){n=Math.min(cap,n+block.list.length);used++;continue;}
      if(first<0)first=n;
      previous[used++]=block;
      for(const it of block.list){
        if(n>=cap)break;
        if(store){const p=n*16,o=it.m;for(let k=0;k<16;k++)MA[p+k]=store[o+k];}
        else MA.set(it.m,n*16);
        if(CA){
          // Old rows carry their own color. Packed rows keep RGB next to the matrix.
          const rgb=it.c||store,i=it.c?0:it.m+16;
          CA[n*3]=rgb[i];CA[n*3+1]=rgb[i+1];CA[n*3+2]=rgb[i+2];
        }
        n++;
      }
    }
    previous.length=used;
    im.count=st.shown=n;
    if(first>=0){
      changed(im.instanceMatrix,first,n);
      if(CA)changed(im.instanceColor,first,n);
    }
    return true;
  }
  return {fill,st,items,recolor(fn){for(const it of items)fn(it);previous.length=0;lx=1e9;}};
};
// 등산로는 묶음 배열에 바로 쓰고 원소 단위 시작점을 넘긴다. 개별 호출은 기존처럼 행렬을 받는다.
const O3=new T.Object3D();
K.mat=(x,y,z,ry,sx,sy,sz,rx,rz,out,offset=0)=>{
  O3.position.set(x,y,z);O3.rotation.set(rx||0,ry||0,rz||0);
  O3.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);
  O3.updateMatrix();
  if(out){O3.matrix.toArray(out,offset);return offset;}
  return O3.matrix.toArray(new Float32Array(16));
};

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
  const push=(A,B2,C,col)=>{const [P3,nn]=triUp(A,B2,C);for(const q of P3){b.p.push(q[0],q[1],q[2]);b.n.push(nn[0],nn[1],nn[2]);b.c.push(col[0],col[1],col[2]);b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l?.push(0);}};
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

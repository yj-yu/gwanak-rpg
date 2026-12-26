/* 빛 굽기 1단계(브라우저 안에서 돈다): 지금 열린 방의 움직이지 않는 삼각형과 빛깔, 창과 등, 바닥 높이를 한 덩어리로 돌려준다. bake.cjs 가 부른다 */
async()=>{
  const T=THREE,r=Rooms.live(),def=r.def,K=r.look,b=def.bounds,H=def.bake?.h||def.h||2.6,V=[],C=[],pad=.8,lo=[b.x0-pad,-1.2,b.z0-pad],hi=[b.x1+pad,H+pad,b.z1+pad];
  if(!r)throw Error("방이 열려 있지 않다");
  const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,put=(P,c)=>{for(let a=0;a<3;a++){let m=1e9,M=-1e9;for(let i=0;i<3;i++){m=Math.min(m,P[i*3+a]);M=Math.max(M,P[i*3+a]);}if(M<lo[a]||m>hi[a])return;}for(const v of P)V.push(v);C.push(c[0],c[1],c[2]);};
  // 그림의 평균 색(선형)
  const avg=new Map(),cv=document.createElement("canvas");cv.width=cv.height=16;const cx=cv.getContext("2d",{willReadFrequently:true});
  const mean=t=>{if(!t?.image)return [1,1,1];if(avg.has(t))return avg.get(t);let o=[1,1,1];try{cx.clearRect(0,0,16,16);cx.drawImage(t.image,0,0,16,16);const d=cx.getImageData(0,0,16,16).data;o=[0,0,0];let n=0;for(let i=0;i<1024;i+=4){const w=d[i+3]/255;n+=w;for(let k=0;k<3;k++)o[k]+=lin(d[i+k]/255)*w;}o=n>8?o.map(v=>v/n):[1,1,1];}catch(e){}avg.set(t,o);return o;};
  const SL={};
  const color=m=>{const s=m.userData.surf,c=m.color?[m.color.r,m.color.g,m.color.b]:[.7,.7,.7];
    if(s){const q=new T.Color(s.c),[name]=[s.name];if(s.tint)return [q.r,q.g,q.b];const a=SL[name]||[s.lum,s.lum,s.lum];return [a[0]*q.r,a[1]*q.g,a[2]*q.b];}
    const t=mean(m.map);return [c[0]*t[0],c[1]*t[1],c[2]*t[2]];};
  // 표면 결은 그림에서 평균 색을 읽는다
  for(const n of K?.surfs||[])if(!/-n$/.test(n)){const im=new Image();im.src="tex/in/"+n+".webp";await im.decode().catch(()=>{});SL[n]=mean({image:im});}
  const M=new T.Matrix4(),I=new T.Matrix4(),v=new T.Vector3(),stage=new Set();for(const n of ["mesh","mesh2"])for(const f of [...(new Set((K?.parts||[]).map(p=>p[0])))].map(n=>r.stage?.family(n)))if(f?.[n])stage.add(f[n]);
  const people=new Set([r.avatar?.grp,r.actor?.obj,r.person?.actor?.obj,r.shade]);let skipped=0;
  const walk=o=>{if(!o.visible||people.has(o)||o.userData.live||o.userData.noBake||stage.has(o)||o.isSkinnedMesh)return;
    if(o.isMesh&&o.geometry?.attributes?.position){const g=o.geometry,p=g.attributes.position,ix=g.index,ms=Array.isArray(o.material)?o.material:[o.material],n=ix?ix.count:p.count,N=o.isInstancedMesh?o.count:1,groups=Array.isArray(o.material)&&g.groups.length?g.groups:[{start:0,count:n,materialIndex:0}];
      for(const q of groups){const m=ms[q.materialIndex||0];if(!m||m.transparent&&(m.opacity??1)<.93||m.isShaderMaterial||m.isMeshBasicMaterial&&!m.map&&0){skipped++;continue;}if(m.blending===T.AdditiveBlending)continue;
        const c0=color(m),vc=m.vertexColors&&g.attributes.color,flip=m.side===T.BackSide;
        for(let i=0;i<N;i++){M.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,I);M.multiply(I);}let ic=c0;if(o.isInstancedMesh&&o.instanceColor){const a=o.instanceColor.array;ic=[c0[0]*a[i*3],c0[1]*a[i*3+1],c0[2]*a[i*3+2]];}const det=M.determinant()<0!==flip;
          for(let k=q.start;k<Math.min(q.start+q.count,n);k+=3){const P=[],c=[0,0,0];for(let j=0;j<3;j++){const w=det&&j?3-j:j,e=ix?ix.getX(k+w):k+w;v.fromBufferAttribute(p,e).applyMatrix4(M);P.push(v.x,v.y,v.z);if(vc){c[0]+=vc.getX(e)/3;c[1]+=vc.getY(e)/3;c[2]+=vc.getZ(e)/3;}}put(P,vc?[ic[0]*c[0],ic[1]*c[1],ic[2]*c[2]]:ic);}}}}
    for(const c of o.children)walk(c);};
  r.scene.updateMatrixWorld(true);for(const o of r.scene.children)walk(o);const own=C.length/3;
  // 블렌더 부품: 자리표에서 바로 편다(멀리 단계 말고 가운데 단계 모양)
  const KM=["paint","galv","stainless","alu","iron","concrete","granite","brick","wood","plastic","rubber","asphalt","glass","tile","rock","soil","bark","lamp","retro","photo","sign","chrome","rust","copper","fabric","solar","plaster","panel","mesh","blind","dark","water","moss","paper","leaf","carpaint","clear","tinted"],open=new Set(["clear","tinted","mesh"]);
  const L8=x=>{x/=255;return x*x*(x*.305306+.682171)+x*.0125228;};
  for(const n of new Set((K?.parts||[]).map(p=>p[0]))){const f=r.stage.family(n),D=f.D,R=f.rows;
    for(let i=0;i<f.n;i++){if(!f.on[i])continue;const p=f.parts[f.part[i]],L=p.lods[Math.min(1,p.lods.length-1)],a=i*12,bits=R[a+3],mode=p.mode,S=[R[a+8],R[a+9],R[a+10]],q=[R[a+4],R[a+5],R[a+6]];q[3]=Math.sqrt(Math.max(0,1-q[0]*q[0]-q[1]*q[1]-q[2]*q[2]));const ci=R[a+11],t=[ci>>16&255,ci>>8&255,ci&255].map(L8);
      const at=e=>{const m0=D.P[e*4+3],m=m0&16383,tint=m0>=16384,ay=(m>>6)/255;let x=D.P[e*4]/32767*p.e,y=D.P[e*4+1]/32767*p.e,z=D.P[e*4+2]/32767*p.e;const X=D.X[e*2]/65535,Y=D.X[e*2+1]/65535;
        if(mode===0){x*=S[0];y*=S[1];z*=S[2];}else if(mode===2&&S[2]<0){x+=(X-.5)*S[0];y=y*-S[2]+Y*S[1];}else if(mode===1){y*=S[1];z*=S[2];x+=(X-.5)*S[0];}else{x+=(X-.5)*S[0];y+=Y*S[1];if(mode===3)z+=(ay-.5)*S[2];else z*=S[2];}
        const cx=q[1]*z-q[2]*y+q[3]*x,cy=q[2]*x-q[0]*z+q[3]*y,cz=q[0]*y-q[1]*x+q[3]*z;return [x+2*(q[1]*cz-q[2]*cy)+R[a],y+2*(q[2]*cx-q[0]*cz)+R[a+1],z+2*(q[0]*cy-q[1]*cx)+R[a+2],[0,1,2].map(k=>L8(D.C[e*4+k])*(tint?t[k]:1)),KM[m&63]];};
      for(let k=L[0];k<L[0]+L[1];k+=3){const A=at(D.idx[k]),B=at(D.idx[k+1]),E=at(D.idx[k+2]);if(open.has(A[4])||A[4]==="lamp")continue;put([A[0],A[1],A[2],B[0],B[1],B[2],E[0],E[1],E[2]],[0,1,2].map(j=>(A[3][j]+B[3][j]+E[3][j])/3));}}}
  // 바닥 높이(계단, 단이 있는 방): 5cm 가 아니라 지도 칸마다 굽는 쪽에서 물을 수 있게 25cm 격자로
  let level=null;if(def.level){const s=.1,nx=Math.ceil((b.x1-b.x0)/s)+1,nz=Math.ceil((b.z1-b.z0)/s)+1;level={s,nx,nz,h:[]};for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)level.h.push(+(def.level(Math.min(b.x1-.001,b.x0+i*s),Math.min(b.z1-.001,b.z0+j*s))||0).toFixed(3));}
  // 옛 방: c.window, c.lamp 가 없으면 방이 단 실시간 등을 빛으로 쓴다
  const lights=[];if(!(K?.lamps.length||K?.windows.length))r.scene.traverse(o=>{if(o.isPointLight||o.isSpotLight){const p=new T.Vector3().setFromMatrixPosition(o.matrixWorld);lights.push({x:p.x,y:p.y,z:p.z,c:[o.color.r,o.color.g,o.color.b],i:o.intensity});}});
  const W=(K?.windows||[]).map(w=>({...w})),Lm=(K?.lamps||[]).map(l=>{const c=new T.Color(l.c);return {...l,c:[c.r,c.g,c.b]};});
  const J={id:def.light||def.id,box:[b.x0,0,b.z0,b.x1,H,b.z1],windows:W,lamps:Lm,lights,sun:def.sun||null,spawn:def.spawn||{x:0,z:0},level,own,tris:C.length/3,skipped,bake:def.bake||{}};
  const f=new Float32Array(V),c=new Float32Array(C),u=new Uint8Array(f.byteLength+c.byteLength);u.set(new Uint8Array(f.buffer),0);u.set(new Uint8Array(c.buffer),f.byteLength);let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return {J,data:btoa(s)};
}

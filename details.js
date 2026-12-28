/* 관악 3D 깨알 디테일 (details.js) — assets.js 가 준비되면 불러온다.
   공유 킥보드, 소화전, 볼라드, 맨홀, 파라솔 테이블, 게시판 포스터, 방향 안내판, 현수막,
   비둘기 무리(가까이 가면 날아감), 자하연 오리, 정문 셔틀 줄, 기숙사 택배 상자, 화분, 캠퍼스 지도 안내판.
   모두 장식이며 게임 로직, 충돌에는 영향이 없다. 정적인 것은 InstancedMesh, 움직이는 것은 매 프레임 행렬만 갱신. */
(function(){
"use strict";
function go(){
  const A=window.ASSETS,G=window.__g,R=window.Roads;
  if(!A?.ready||!A._lib||A.furnitureReady===false||!G||R&&!R.ready&&!R.off&&!R.error)return setTimeout(go,300);
  const work=run(A,G),report=e=>{A.detailError=String(e);console.warn("DETAILS",e);};
  if(A.buildYard)return A.buildYard(work,report);
  try{while(!work.next().done){}}catch(e){report(e);}
}
go();
// Keep the two wheels on one slope. A fallen handle lies about 1.16 m
// to the left of the deck, with a slightly different reach in the two models.
function kickGround(G){
  const e=new THREE.Euler(),R=window.Roads;
  function pose(m,[x,z,a],down,stand=0){
    const s=Math.sin(a),c=Math.cos(a),H=G.standingHeight;
    const lo=H(x-.46*s,z-.46*c),hi=H(x+.46*s,z+.46*c);
    const y=(lo+hi)*.5,k=(hi-lo)/.92;
    let side=0;
    if(down)side=(y+.32*k-H(x-1.16*c+.32*s,z+1.16*s+.32*c))/1.16;
    if(!m){
      if(Math.abs(k)>.16||Math.abs(H(x,z)-y)>.015||Math.abs(side)>.16)return false;
      function safe(u,v,margin){
        const p=x+u*c+v*s,q=z-u*s+v*c;
        return !R?.isRoad?.(p,q)&&!R?.isSidewalk?.(p,q)&&!R?.isParkingApron?.(p,q)&&!R?.isCrosswalk?.(p,q)&&
          !G.buildingAt(p,q,margin)&&Math.abs(H(p,q)-y-k*v-side*u)<.029;
      }
      for(let end=-1;end<=1;end+=2){
        if(!safe(0,end*.62,.12)||!safe(0,end*.38,.14))return false;
        if(!safe(.08,end*.49,0)||!safe(-.08,end*.49,0)||!safe(.08,end*.38,0)||!safe(-.08,end*.38,0))return false;
        const u=.34*end;
        for(const v of [0,.18,.39,.6]){
          if(G.buildingAt(x+u*c+v*s,z-u*s+v*c,0))return false;
        }
      }
      return !down||safe(-.14,0,.25)&&safe(-1.18,.18,.13)&&safe(-1.16,.48,.11);
    }
    e.set(-Math.atan(k),a,down?1.406+Math.atan(side):stand,"YXZ");
    return m.makeRotationFromEuler(e).setPosition(x,y+(down?.07:0),z);
  }
  const probe=[0,0,0];
  pose.fit=(q,x,z,fallen=false)=>{
    // The kerb mask is sampled in 1 m cells. Leave room for a diagonal edge.
    if(R?.isSidewalk&&(R.isSidewalk(x+1,z)||R.isSidewalk(x-1,z)||R.isSidewalk(x,z+1)||R.isSidewalk(x,z-1)||
        R.isSidewalk(x+.22,z+.22)||R.isSidewalk(x+.22,z-.22)||R.isSidewalk(x-.22,z+.22)||R.isSidewalk(x-.22,z-.22)))return false;
    probe[0]=x;probe[1]=z;
    for(let j=0;j<4;j++){
      probe[2]=q[2]+j*Math.PI/2;
      if(pose(null,probe,fallen)){q[2]=probe[2];return true;}
    }
    return false;
  };
  return pose;
}
// The detailed wooden pot reaches .56 m at its corners. Test the rim too,
// since a clear centre can hide a kerb, a lane edge or a wall.
function potFooting(G,x,z){
  const R=window.Roads,H=G.standingHeight,h=H(x,z);
  // A level landing is still part of the stairs, even after a bench moves.
  const stair=window.Landmarks?.stairFloor;
  if(G.buildingAt(x,z,.68)||R?.isSidewalk?.(x,z)||window.Move?.onSteps?.(x,z)||stair?.(x,z)!=null)return false;
  if(R?.isRoad&&(R.isRoad(x+1.3,z)||R.isRoad(x-1.3,z)||R.isRoad(x,z+1.3)||R.isRoad(x,z-1.3)))return false;
  const dx=(H(x+.5,z)-H(x-.5,z)),dz=(H(x,z+.5)-H(x,z-.5));
  if(dx*dx+dz*dz>.18*.18)return false;
  function clear(u,v){
    return !R?.isRoad?.(u,v)&&!R?.isParkingApron?.(u,v)&&!R?.isCrosswalk?.(u,v)&&
      !R?.isSidewalk?.(u,v)&&!G.buildingAt(u,v,0)&&stair?.(u,v)==null&&Math.abs(H(u,v)-h-(u-x)*dx-(v-z)*dz)<.022;
  }
  if(!(clear(x+.57,z)&&clear(x-.57,z)&&clear(x,z+.57)&&clear(x,z-.57)&&
    clear(x+.4,z+.4)&&clear(x-.4,z+.4)&&clear(x+.4,z-.4)&&clear(x-.4,z-.4)&&
    clear(x,z+.45)&&clear(x,z-.45)))return false;
  if(R?.nearAsphalt&&(R.nearAsphalt(x+.4,z+.4)||R.nearAsphalt(x+.4,z-.4)||
    R.nearAsphalt(x-.4,z+.4)||R.nearAsphalt(x-.4,z-.4)))return false;
  return [-Math.atan(dz),Math.atan(dx/Math.sqrt(1+dz*dz))];
}
function* run(A,G){
const T=THREE,L=A._lib,{part,merge,box,cyl,ICO,CONE,MAT}=L;L.setSeed(8080);const rnd=L.rnd,pick=L.pick;const scene=G.scene,route=A._route;
const M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),V=new T.Vector3(),ONE=new T.Vector3(1,1,1);
const free=(x,z,p=0.8)=>!G.buildingAt(x,z,p);
const inst=(geo,pl,shadow=true)=>{
  if(!pl.length)return 0;
  const im=new T.InstancedMesh(geo,MAT,pl.length);
  pl.forEach(([x,z,yaw,dy,dx,dz],i)=>{
    if(dx!=null)Q.setFromUnitVectors(Y,V.set(dx,.84,dz).normalize());
    else Q.setFromAxisAngle(Y,yaw||0);
    M.compose(V.set(x,G.standingHeight(x,z)+(dy||0),z),Q,ONE);
    im.setMatrixAt(i,M);
  });
  im.castShadow=shadow;im.receiveShadow=true;scene.add(im);return pl.length;
};
const doorsOf=list=>list.map(b=>A.propDoor(G,b)).filter(Boolean);
const at=(d,f,s)=>[d.x+d.nx*f+d.nz*s,d.z+d.nz*f-d.nx*s];
const stats={};const SP=A.spots=A.spots||{};
function txtTex(lines,w,h,bg,fg,size){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign="center";g.textBaseline="middle";
  lines.forEach((t,i)=>{g.font=`bold ${size}px 'IBM Plex Sans KR','Do Hyeon',sans-serif`;g.fillText(t,w/2,h*(i+1)/(lines.length+1));});const tx=new T.CanvasTexture(c);tx.anisotropy=2;return tx;}
const LIBS=(G.LIBS||[]),FOODS=(G.FOODS||[]),DORMS=(G.DORMS||[]),LECTS=(G.LECTS||[]);

// A tab opened before versioned loading may still request this file
// after a deployment. Keep safe existing spots until that tab reloads.
function legacySites(){
  const R=window.Roads;
  const place=(x,z,r)=>!R?.isRoad?.(x,z)&&!R?.isCrosswalk?.(x,z)&&
    !R?.isSidewalk?.(x,z)&&!R?.isParkingApron?.(x,z)&&free(x,z,r)?[x,z]:null;
  function* settle(rows,r){
    let n=0;
    for(const q of rows)if(place(q[0],q[1],r))rows[n++]=q;
    rows.length=n;
  }
  return {place,settle};
}
const {place,settle}=A.propSites?.(G,SP)||legacySites();

let kickRows;
/* 1) 공유 킥보드: 길가에 아무렇게나 (일부는 넘어져 있음) */
{const geo=merge([box("#1f1f1f",0,0.1,0,0.16,0.05,0.95),cyl("#111",0,0.1,0.42,0.1,0.06,0,0,Math.PI/2),cyl("#111",0,0.1,-0.42,0.1,0.06,0,0,Math.PI/2),box("#1f1f1f",0,0.62,0.44,0.05,1.05,0.05,-0.1),box("#2bd46a",0,1.12,0.48,0.5,0.04,0.04),box("#2bd46a",0,0.14,0,0.17,0.02,0.6)]);
  const up=[],down=[];for(let s=10;s<route.len;s+=22+rnd()*30){const p=route.at(s),sd=rnd()<0.5?-1:1,off=sd*(7.2+rnd()*1.5);const x=p.x-p.dz*off,z=p.z+p.dx*off;if(!free(x,z))continue;(rnd()<0.25?down:up).push([x,z,rnd()*6.28]);}kickRows=up;
  for(const d of doorsOf(LECTS.slice(0,50)))if(rnd()<0.35){const [x,z]=at(d,5.5,-6+rnd()*2);if(free(x,z))up.push([x,z,rnd()*6.28]);}
  yield* settle(up,.53);yield* settle(down,1.23);
  const pose=kickGround(G);
  for(const rows of [up,down]){
    const fallen=rows===down,im=new T.InstancedMesh(geo,MAT,Math.max(1,rows.length));
    let n=0;
    for(const q of rows){
      yield;
      const fit=(x,z)=>pose.fit(q,x,z,fallen);
      let site=fit(q[0],q[1])?q:place(q[0],q[1],fallen?1.23:.64,fit);
      if(!site){
        yield;
        const x=q[0],z=q[1],r=fallen?.95:.54;
        for(let j=0;!site&&j<4;j++){
          const d=(j+.5)*Math.PI/2;
          site=place(x+Math.cos(d)*2.2,z+Math.sin(d)*2.2,r,fit);
          yield;
        }
      }
      if(!site)continue;
      q[0]=site[0];q[1]=site[1];
      im.setMatrixAt(n,pose(M,q,fallen));rows[n++]=q;
    }
    rows.length=im.count=n;
    if(fallen){
      im.instanceMatrix.setUsage(T.DynamicDrawUsage);
      stats.kickDown=n;SP.kickDown={list:rows,im,upright:pose};
    }else{
      im.name="detail-kick";im.userData.__pfDone=1;
      im.castShadow=im.receiveShadow=true;stats.kick=n;
    }
    scene.add(im);
  }
}

yield;
/* 2) 소화전, 볼라드, 맨홀: 차도 따라 */
{const hyd=merge([cyl("#c0392b",0,0.4,0,0.13,0.8),cyl("#c0392b",0,0.82,0,0.15,0.06),part(ICO,"#c0392b",0,0.88,0,0,0,0,0.24,0.16,0.24),cyl("#d8d8d8",0.16,0.55,0,0.05,0.1,0,0,Math.PI/2),cyl("#d8d8d8",-0.16,0.55,0,0.05,0.1,0,0,Math.PI/2)]);
  const bol=merge([cyl("#e9edf0",0,0.4,0,0.09,0.8),cyl("#f1c40f",0,0.62,0,0.095,0.08)]);const man=merge([cyl("#3b3f44",0,0.03,0,0.42,0.04),box("#2c3034",0,0.055,0,0.6,0.01,0.05),box("#2c3034",0,0.055,0,0.05,0.01,0.6)]);
  const R=window.Roads;
  // Crossings include sloped kerbs. Check the approach on both sides before
  // placing an upright post on the level part of the pavement.
  function clear(x,z,r,tx,tz){
    if(R?.isRoad?.(x,z)||R?.isCrosswalk?.(x,z)||R?.isParkingApron?.(x,z)||window.SportsPads?.overpassUnder?.(x,z)>0)return false;
    if(R?.isCrosswalk&&(R.isCrosswalk(x-1.4,z)||R.isCrosswalk(x+1.4,z)||R.isCrosswalk(x,z-1.4)||R.isCrosswalk(x,z+1.4)))return false;
    if(tx!=null&&R?.isSidewalk?.(x,z)&&(!R.isSidewalk(x-tx,z-tz)||!R.isSidewalk(x+tx,z+tz)))return false;
    const q=R?.roadAt?.(x,z);
    if((q&&q.dist<q.half+r)||!free(x,z,r))return false;
    // Centre tests miss a diagonal kerb. Check the base and leave room for
    // the hydrant's side fittings, even outside the one-metre road mask.
    const h=G.standingHeight(x,z),hydrant=tx!=null,d=hydrant?.14:.1;
    const level=(u,v)=>!R?.isRoad?.(u,v)&&Math.abs(G.standingHeight(u,v)-h)<.046;
    for(let s=-1;s<=1;s+=2){
      const e=d*s,t=e*.707;
      if(!level(x+e,z)||!level(x,z+e)||!level(x+t,z+t)||!level(x+t,z-t))return false;
      if(hydrant&&!R?.isSidewalk?.(x,z)&&R?.isRoad&&(R.isRoad(x+.65*s,z)||R.isRoad(x,z+.65*s)||R.isRoad(x+.46*s,z+.46)||R.isRoad(x+.46*s,z-.46)))return false;
    }
    return true;
  }
  const H=[],B=[],MH=[];let k=0;for(let s=0;s<route.len;s+=15){const p=route.at(s);k++;
    if(k%5===0){
      yield;
      const near=R?.roadAt?.(p.x,p.z),off=near?near.half+.94:6.2;
      for(const delta of [0,3,-3,6,-6]){
        const pt=delta?route.at(s+delta):p;
        const x=pt.x-pt.dz*off,z=pt.z+pt.dx*off;
        if(clear(x,z,.35,pt.dx,pt.dz)){H.push([x,z,0]);break;}
      }
    }
    if(k%4===2){
      const x=p.x+p.dz*1.2,z=p.z-p.dx*1.2;
      // The 84 cm cover spans at most two one-metre mask cells per axis.
      if(R?.isCrosswalk&&(R.isCrosswalk(x-.42,z-.42)||R.isCrosswalk(x+.42,z-.42)||
        R.isCrosswalk(x-.42,z+.42)||R.isCrosswalk(x+.42,z+.42)))continue;
      // Plain asphalt sits 5 cm above the roadbed. Leave raised humps clear.
      const h=R?.groundHeight||G.standingHeight;
      if(R?.groundHeight&&Math.abs(G.standingHeight(x,z)-h(x,z)-.05)>.003)continue;
      // The rim spans 1 to 5 cm in the model. Set its middle into the grade.
      MH.push([x,z,0,-.03,h(x-.42,z)-h(x+.42,z),h(x,z-.42)-h(x,z+.42)]);
    }
  }
  // Keep the boarding edge clear. Place the short rows past the shelter, parallel to the kerb.
  for(const st of G.STOPS){
    yield;
    const a=st.shel?.[0];
    if(!Number.isFinite(a?.tx)){
      const [cx,cz]=st.c;
      for(let i=-3;i<=3;i++)if(clear(cx+i*1.4,cz+4.5,.3))B.push([cx+i*1.4,cz+4.5,0]);
      continue;
    }
    for(const t of [-7.2,-5.8,-4.4,-3,4.7,6.1,7.5]){
      const d=a.sd*(a.half+.8);
      const x=a.cx+d*a.nx+t*a.tx,z=a.cz+d*a.nz+t*a.tz;
      if(Math.hypot(x-st.c[0],z-st.c[1])<=1)continue;
      if(clear(x,z,.3)){B.push([x,z,0]);continue;}
      // On a narrow kerb, allow a small shift away from traffic.
      if(R?.isSidewalk?.(x,z)&&!R?.isRoad?.(x,z)){
        const u=x+a.sd*.38*a.nx,v=z+a.sd*.38*a.nz;
        if(R.isSidewalk(u,v)&&Math.hypot(u-st.c[0],v-st.c[1])>1&&clear(u,v,.3))B.push([u,v,0]);
      }
    }
  }
  stats.hydrant=inst(hyd,H);stats.bollard=inst(bol,B);stats.manhole=inst(man,MH,false);}

yield;
/* 3) 파라솔 테이블: 식당, 학생회관, 도서관 앞 */
{
  const colors=["#e74c3c","#2e86de","#27ae60","#f39c12"].map(c=>new T.Color(c));
  const rows=colors.map(()=>[]);
  let n=0;
  for(const d of doorsOf([...FOODS,G.SU,...LIBS].filter(Boolean)))for(let i=0;i<3;i++){
    const [x,z]=d.porch?at(d,6,-1.2+i*3.5):at(d,7+((i%2)*3),-4+i*3.4);
    if(free(x,z,1.5))rows[(n++)%colors.length].push([x,z,rnd()*6]);
  }
  for(const group of rows)yield* settle(group,1.43);
  SP.parasol=rows.flat();
  stats.parasol=SP.parasol.length;
  // Each chair has its own foot on the slope. Share the three shapes across
  // colours and keep all parts together for the replacement in kit-yard.
  const parts=A.parasolParts=[];
  if(stats.parasol){
    function batch(name,geometry,count){
      const im=new T.InstancedMesh(geometry,MAT,count);
      im.name=name;im.castShadow=im.receiveShadow=true;
      im.userData.__pfDone=1;scene.add(im);parts.push(im);return im;
    }
    const count=stats.parasol;
    const table=batch("detail-table",merge([cyl("#ddd",0,.72,0,.5,.04),cyl("#888",0,.36,0,.04,.72),cyl("#ccc",0,1.4,0,.025,1.4)]),count);
    const shade=batch("detail-parasol",merge([part(CONE,"#fff",0,2.25,0,0,0,0,2.4,.55,2.4),cyl("#fff",0,2,0,1.2,.04)]),count);
    const chair=batch("detail-chair",merge([box("#f5f5f5",0,.45,0,.4,.05,.4),
      box("#f5f5f5",Math.cos(.4)*.18,.7,Math.sin(.4)*.18,.06,.45,.4,0,-.4,0),
      box("#aaa",0,.225,0,.04,.45,.04)]),4*count);
    let j=0;
    rows.forEach((group,k)=>{
      for(const [x,z,yaw] of group){
        Q.setFromAxisAngle(Y,yaw);M.compose(V.set(x,G.standingHeight(x,z),z),Q,ONE);
        table.setMatrixAt(j,M);shade.setMatrixAt(j,M);shade.setColorAt(j,colors[k]);
        for(let i=0;i<4;i++){
          const a=yaw-i*Math.PI/2,px=x+Math.cos(.4-a)*.85,pz=z+Math.sin(.4-a)*.85;
          Q.setFromAxisAngle(Y,a);M.compose(V.set(px,G.standingHeight(px,pz),pz),Q,ONE);
          chair.setMatrixAt(j*4+i,M);
        }
        j++;
      }
    });
  }
}

yield;
/* 4) 게시판 포스터 (동아리 모집, 학생회, 스터디, 분실물) */
{const POST=[["#ff6b6b","밴드 동아리","신입 부원 모집"],["#4ecdc4","스터디 구함","토익 900 목표"],["#ffd93d","학생회 선거","3월 둘째 주"],["#6c5ce7","분실물","에어팟 찾아요"],["#ff9f43","창업 경진대회","상금 500만"],["#1dd1a1","등산 동아리","관악산 정기산행"],["#ee5253","방 양도","녹두 원룸"],["#54a0ff","특강","AI와 미래"]];
  const c=document.createElement("canvas");c.translate=false;c.width=512;c.height=256;const g=c.getContext("2d");g.fillStyle="#7b5a3c";g.fillRect(0,0,512,256);g.fillStyle="#c9a77c";g.fillRect(10,10,492,236);
  for(let i=0;i<8;i++){const [bg,t1,t2]=POST[i],x=18+(i%4)*123,y=18+Math.floor(i/4)*116,r=(i%3-1)*0.04;g.save();g.translate(x+55,y+52);g.rotate(r);g.fillStyle=bg;g.fillRect(-54,-50,108,100);g.fillStyle="#fff";g.textAlign="center";g.font="bold 17px sans-serif";g.fillText(t1,0,-12);g.font="13px sans-serif";g.fillText(t2,0,14);g.fillStyle="#e74c3c";g.beginPath();g.arc(0,-44,4,0,7);g.fill();g.restore();}
  const tex=new T.CanvasTexture(c);const face=new T.Mesh(new T.PlaneGeometry(2.4,1.2),new T.MeshLambertMaterial({map:tex}));
  const frame=merge([box("#5d4330",0,1.3,-0.04,2.6,1.4,0.06),box("#5d4330",-1.2,0.6,-0.04,0.08,1.2,0.08),box("#5d4330",1.2,0.6,-0.04,0.08,1.2,0.08),box("#3e3e3e",0,2.08,0,2.8,0.08,0.3)]);
  let n=0;
  for(const d of doorsOf([...LECTS.slice(0,30),G.SU].filter(Boolean))){
    yield;
    if(n>=14)break;
    const [sx,sz]=at(d,4,6);if(!free(sx,sz,.6))continue;
    const site=place(sx,sz,1.41);if(!site)continue;
    const [x,z]=site,yaw=Math.atan2(d.nx,d.nz),dx=Math.cos(yaw),dz=-Math.sin(yaw);
    // Local x follows the beam. The front of the poster stays aligned with the door.
    const foot=u=>G.standingHeight(x+dx*u-.04*d.nx,z+dz*u-.04*d.nz);
    const lo=foot(-1.2),hi=foot(1.2);
    (SP.board=SP.board||[]).push(site);
    const g2=new T.Group(),fr=new T.Mesh(frame,MAT),fc=face.clone();
    fr.castShadow=true;fc.position.y=1.3;g2.add(fr,fc);
    g2.position.set(x,(lo+hi)*.5,z);g2.rotation.set(0,yaw,Math.atan2(hi-lo,2.4),"YXZ");
    g2.userData.__pfDone=1;scene.add(g2);n++;
  }
  stats.board=n;}

/* 5) 방향 안내판: 주요 갈림길에 파란 표지 */
{const KEY=[G.LIB,G.SU,G.ADMIN,...FOODS.slice(0,2)].filter(Boolean);let n=0;
  for(const frac of [0.08,0.22,0.38,0.52,0.66,0.8]){yield;const p=route.at(route.len*frac),off=7.5,x=p.x-p.dz*off,z=p.z+p.dx*off;if(!free(x,z))continue;
    const g2=new T.Group();const near=KEY.map(b=>({b,d:Math.hypot(b.c[0]-x,b.c[1]-z)})).sort((a,b)=>a.d-b.d).slice(0,3);
    // 그리기 호출을 줄이려고(표지 하나에 19 → 2) 판 몸통은 기둥과 한 메시, 글자 면은 판 세 장을 한 캔버스(가로 띠 3줄)에 모아 한 메시로
    const rows=near.length||1,cv=document.createElement("canvas");cv.translate=false;cv.width=256;cv.height=48*rows;const cg=cv.getContext("2d");const bodies=[],fp=[],fn=[],fu=[],fi=[];
    near.forEach((o,i)=>{const lab=(o.b.label||o.b.name||"").replace(/^\d+동\s*/,"").slice(0,9);const ang=Math.atan2(o.b.c[0]-x,o.b.c[1]-z);
      cg.fillStyle="#1f4e8c";cg.fillRect(0,i*48,256,48);cg.fillStyle="#fff";cg.textAlign="center";cg.textBaseline="middle";cg.font="bold 22px 'IBM Plex Sans KR','Do Hyeon',sans-serif";cg.fillText(`${lab} ${Math.round(o.d/10)*10}m`,128,i*48+24);
      const px=Math.sin(ang)*0.6,py=2.7-i*0.32,pz=Math.cos(ang)*0.6,ry=ang-Math.PI/2;bodies.push(box("#1f4e8c",px,py,pz,1.3,0.24,0.04,0,ry,0));
      const v0=1-(i+1)/rows,v1=1-i/rows,cs=Math.cos(ry),sn=Math.sin(ry);
      for(const sd of [1,-1]){const b0=fp.length/3,nx=sn*sd,nz=cs*sd;// 앞면(+z), 뒷면(-z, 뒤에서 읽히게 좌우 뒤집음)
        for(const [lx,ly,u,v] of [[-0.65,-0.12,0,v0],[0.65,-0.12,1,v0],[0.65,0.12,1,v1],[-0.65,0.12,0,v1]]){const qx=lx*sd,qz=0.0205*sd;fp.push(px+qx*cs+qz*sn,py+ly,pz-qx*sn+qz*cs);fn.push(nx,0,nz);fu.push(u,v);}
        fi.push(b0,b0+1,b0+2,b0,b0+2,b0+3);}});
    g2.add(new T.Mesh(merge([cyl("#7f8c8d",0,1.5,0,0.06,3),...bodies]),MAT));
    if(fp.length){const fg=new T.BufferGeometry();fg.setAttribute("position",new T.Float32BufferAttribute(fp,3));fg.setAttribute("normal",new T.Float32BufferAttribute(fn,3));fg.setAttribute("uv",new T.Float32BufferAttribute(fu,2));fg.setIndex(fi);fg.computeBoundingSphere();
      const ft=new T.CanvasTexture(cv);ft.anisotropy=2;g2.add(new T.Mesh(fg,new T.MeshLambertMaterial({map:ft})));}
    // The sign beside the engineering overpass stands outside the rail, at court level.
    const path=window.Roads?.tennisBridge?.walkHeight?.(x,z);
    g2.position.set(x,path??G.standingHeight(x,z),z);
    if(path!=null)g2.userData.__pfDone=1;
    scene.add(g2);n++;(SP.dirsign=SP.dirsign||[]).push([x,z]);}
  stats.dirsign=n;}

/* 6) 현수막: 가로등 사이 (축제, 입학 환영, 선거) */
{const BAN=["새내기 여러분 환영합니다","봄 축제 5월 셋째 주","총학생회 선거 투표하세요","도서관 시험기간 24시간 개방","셔틀 줄은 정문 오른쪽으로"];let n=0;
  for(const frac of [0.04,0.18,0.3,0.47,0.62]){yield;const p=route.at(route.len*frac),off=8.5,x=p.x-p.dz*off,z=p.z+p.dx*off;if(!free(x,z,2))continue;const t=BAN[n%BAN.length];const tx=txtTex([t],512,64,["#ffffff","#fff3c4","#e8f6ff"][n%3],"#c0392b",34);
    // The fabric is level. The two posts, 4.8 m apart, may have different lengths.
    const yaw=Math.atan2(p.dx,p.dz)+Math.PI/2,y=G.standingHeight(x,z);
    const poles=merge([-2.4,2.4].map(u=>{
      const foot=G.standingHeight(x+Math.cos(yaw)*u,z-Math.sin(yaw)*u)-y;
      return cyl("#888",u,(3.2+foot)/2,0,.05,3.2-foot);
    }));
    const g2=new T.Group();g2.add(new T.Mesh(poles,MAT));const cl=new T.Mesh(new T.PlaneGeometry(4.6,0.6),new T.MeshLambertMaterial({map:tx,side:T.DoubleSide}));cl.position.y=2.7;g2.add(cl);
    g2.position.set(x,y,z);g2.rotation.y=yaw;
    g2.userData.__pfDone=1; // A single bounding-box correction would lift the downhill post.
    scene.add(g2);(SP.banner=SP.banner||[]).push([x,z,t]);n++;}
  stats.banner=n;}

yield;
/* 7) 화분, 택배 상자, 커피컵 */
{const pot=merge([cyl("#8d6e63",0,0.3,0,0.45,0.6,0,0,0,L.CYL6),part(ICO,"#4f8a3a",0,0.85,0,0,0,0,0.9,0.7,0.9),part(ICO,"#e84393",0.2,1.05,0.15,0,0,0,0.18,0.15,0.18),part(ICO,"#fdcb6e",-0.2,1.0,-0.1,0,0,0,0.16,0.13,0.16)]);
  const boxes=merge([box("#c9a36b",0,0.2,0,0.6,0.4,0.45),box("#b88e55",0.1,0.55,0.05,0.45,0.3,0.4),box("#d8b77f",-0.45,0.15,0.1,0.35,0.3,0.3),box("#fff",0,0.21,0.226,0.2,0.12,0.005),box("#3a7bd5",0,0.401,0,0.6,0.003,0.08)]);
  const cup=merge([cyl("#f3efe6",0,0.06,0,0.04,0.12),cyl("#5a3a28",0,0.125,0,0.042,0.012),cyl("#2e7d32",0,0.06,0,0.0415,0.04)]);
  const P1=[],P2=[],P3=[];for(const d of doorsOf([...LECTS.slice(0,40),...LIBS,G.ADMIN].filter(Boolean))){for(const s of [-2.2,2.2]){const [x,z]=at(d,1.6,s);if(free(x,z,0.3))P1.push([x,z,0]);}}
  for(const d of doorsOf(DORMS)){const [x,z]=at(d,2,1.8);if(free(x,z,0.3))P2.push([x,z,rnd()*6]);}
  // Keep the seeded choice tied to its entrance even if a bench was skipped.
  G.NAMED.slice(0,80).forEach((b,i)=>{
    if(!A.propDoor(G,b)||rnd()>=.3)return;
    const yaw=rnd()*6,seat=SP.bench?.find(q=>q[3]===i);
    if(seat)P3.push([seat[0],seat[1],yaw,window.StreetProps ? .462 : .48]);
  });
  const fits=A.potFooting=potFooting.bind(null,G);
  const pots=new T.InstancedMesh(pot,MAT,Math.max(1,P1.length)),angle=new T.Euler();
  let count=0;
  for(const q of P1){
    yield;
    let tilt;
    const ok=(x,z)=>tilt=fits(x,z);
    let p=place(q[0],q[1],.58,ok);
    if(!p&&A.propSites){
      yield;
      p=place(q[0]+.7,q[1]+.7,.58,ok);
    }
    if(!A.propSites&&p&&!ok(p[0],p[1]))continue;
    if(!p)continue;
    const [x,z]=p;
    angle.set(tilt[0],0,tilt[1]);
    pots.setMatrixAt(count++,M.makeRotationFromEuler(angle).setPosition(x,G.standingHeight(x,z),z));
  }
  stats.pot=pots.count=count;
  if(count){
    pots.name="detail-pots";pots.userData.__pfDone=1;
    pots.castShadow=pots.receiveShadow=true;scene.add(pots);
  }
  yield* settle(P2,.66);
  // The stack extends further left than right. Fit both load-bearing boxes
  // on a single plane, keeping the search point at the centre of the stack.
  const stacks=new T.InstancedMesh(boxes,MAT,Math.max(1,P2.length));
  const R=window.Roads,H=G.standingHeight,rot=new T.Euler();
  // A stack leaning away at its base can still touch the wall higher up.
  const p=boxes.attributes.position,corners=[];
  for(let i=0;i<p.count;i++){
    V.fromBufferAttribute(p,i);
    if(!corners.some(v=>v.equals(V)))corners.push(V.clone());
  }
  let kept=0;
  for(const q of P2){
    yield;
    const a=q[2],s=Math.sin(a),c=Math.cos(a);
    const fit=(x,z)=>{
      if(R?.isRoad&&(R.isRoad(x+1.25,z)||R.isRoad(x-1.25,z)||R.isRoad(x,z+1.25)||R.isRoad(x,z-1.25)))return false;
      const h=H(x,z);
      const dx=(H(x+.3*c,z-.3*s)-H(x-.625*c,z+.625*s))/.925;
      const dz=(H(x+.24*s,z+.24*c)-H(x-.225*s,z-.225*c))/.465;
      if(dx*dx+dz*dz>.18*.18)return false;
      function clear(u,v){
        const p=x+u*c+v*s,t=z-u*s+v*c;
        return !R?.isRoad?.(p,t)&&!R?.isSidewalk?.(p,t)&&!R?.isCrosswalk?.(p,t)&&!R?.isParkingApron?.(p,t)&&
          !G.buildingAt(p,t,0)&&Math.abs(H(p,t)-h-u*dx-v*dz)<.026;
      }
      if(!clear(-.63,-.06)||!clear(-.63,.26))return false;
      for(const u of [-.3,.31])if(!clear(u,-.23)||!clear(u,.25))return false;
      rot.set(-Math.atan(dz),a,Math.atan(dx/Math.sqrt(1+dz*dz)),"YXZ");
      M.makeRotationFromEuler(rot).setPosition(x,h,z);
      for(const v of corners){
        V.copy(v).applyMatrix4(M);
        if(G.buildingAt(V.x,V.z,0))return false;
      }
      return true;
    };
    const p=fit(q[0],q[1])?q:A.propSites&&place(q[0],q[1],.66,fit);
    if(!p)continue;
    q[0]=p[0];q[1]=p[1];P2[kept]=q;
    stacks.setMatrixAt(kept++,M);
  }
  P2.length=stacks.count=stats.parcel=kept;SP.parcel=P2;
  if(kept){
    stacks.name="detail-parcel";stacks.userData.__pfDone=1;
    stacks.castShadow=stacks.receiveShadow=true;scene.add(stacks);
  }
  const cim=new T.InstancedMesh(cup,MAT,Math.max(1,P3.length));
  cim.name="detail-cups";cim.userData.__pfDone=1;
  cim.instanceMatrix.setUsage(T.DynamicDrawUsage);
  P3.forEach(([x,z,yaw,h],i)=>cim.setMatrixAt(i,M.makeRotationY(yaw).setPosition(x,G.standingHeight(x,z)+h,z)));
  cim.count=P3.length;scene.add(cim);SP.cup={list:P3,im:cim};stats.cup=P3.length;
}

// KitYard uses this row as the signal to swap all of the above together.
SP.kick=kickRows;
yield;
/* 8) 정문 안내도. 교표와 연못을 비우고 동쪽에 둔다. E 상호작용도 같은 좌표를 쓴다. */
{
  const [gx,gz]=A.gate?[A.gate.position.x,A.gate.position.z]:G.GATE;
  const plaza=window.GatePlaza&&!GatePlaza.off&&A.gate;
  const x=gx+(plaza?12:6),z=gz+12;
  const c=document.createElement("canvas");c.translate=false;c.width=512;c.height=320;
  const g=c.getContext("2d"),en=window.I18N?.lang==="en";
  const navy="#153769",orange="#c64b1c";
  g.fillStyle=navy;g.fillRect(0,0,512,320);
  g.fillStyle="#fff";g.font="bold 24px sans-serif";
  g.fillText(en?"Gwanak Campus":"관악캠퍼스 안내도",18,34);
  g.font="bold 15px sans-serif";g.textAlign="right";g.fillText(en?"SNU":"서울대학교",494,32);
  g.textAlign="left";g.fillStyle="#fbfaf7";g.fillRect(6,50,500,264);
  // 기존 512×320 텍스처 한 장. 지도는 북쪽이 위, 두 축이 같은 축척이다.
  const D=G.D,[x0,z0,x1,z1]=D.bounds,s=Math.min(236/(x1-x0),246/(z1-z0));
  const X=u=>132+(u-(x0+x1)/2)*s,Z=v=>182+(v-(z0+z1)/2)*s;
  const trace=pts=>{
    g.moveTo(X(pts[0][0]),Z(pts[0][1]));
    for(let i=1;i<pts.length;i++)g.lineTo(X(pts[i][0]),Z(pts[i][1]));
  };
  g.fillStyle="#dbe7db";g.fillRect(12,56,240,252);
  g.save();g.beginPath();g.rect(12,56,240,252);g.clip();
  g.beginPath();
  for(const r of D.r)if(/^(service|residential|primary|secondary|tertiary|trunk|unclassified)$/.test(r.t)&&r.p?.length>1)trace(r.p);
  g.lineWidth=1.4;g.strokeStyle="#fff";g.stroke();
  g.fillStyle="#617781";g.beginPath();
  for(const b of D.b)if(b.p?.length>=3){trace(b.p);g.closePath();}
  g.fill();g.restore();
  g.fillStyle=navy;g.font="bold 15px sans-serif";g.fillText("N",22,91);
  g.beginPath();g.moveTo(28,60);g.lineTo(22,75);g.lineTo(34,75);g.closePath();g.fill();
  g.fillRect(21,294,s*500,3);g.font="13px sans-serif";g.fillText("500 m",21,291);
  const pin=(i,pos,title)=>{
    const marker=(u,v)=>{
      g.beginPath();g.arc(u,v,10,0,Math.PI*2);
      g.fillStyle=i?navy:orange;g.fill();g.strokeStyle="#fff";g.lineWidth=1.5;g.stroke();
      g.fillStyle="#fff";g.font="bold 14px sans-serif";g.textAlign="center";g.fillText(i||"•",u,v+5);
    };
    const y=90+60*i;
    marker(X(pos[0]),Z(pos[1]));marker(278,y);
    g.textAlign="left";g.fillStyle=i?navy:orange;g.font="bold 19px sans-serif";g.fillText(title,298,y+7,198);
  };
  pin(0,[x,z],en?"You are here":"현위치");
  const sites=[["149","대운동장","Stadium"],["62","중앙도서관","Central Library"],["301","제1공학관","Engineering I"]];
  sites.forEach(([id,ko,name],i)=>{const b=D.b.find(b=>b.d===id);if(b)pin(i+1,b.c,en?name:ko);});
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const board=new T.Group();board.name="gate-mapboard";
  board.add(new T.Mesh(merge([box("#2c3e50",0,1.45,0,3.3,2.2,.1),
    box("#2c3e50",-1.5,.45,0,.12,1.2,.12),box("#2c3e50",1.5,.45,0,.12,1.2,.12)]),MAT));
  // 앞뒤 UV가 각각 바로 읽히는 한 메시. 기존 테두리에서 양면을 1cm씩 띄운다.
  const face=new T.Mesh(new T.BoxGeometry(3.1,1.95,.12),new T.MeshLambertMaterial({map:tex}));
  face.position.y=1.45;board.add(face);
  const ground=window.GatePlaza?.walkHeight?.(x,z)??G.standingHeight?.(x,z)??G.hAt(x,z);
  board.position.set(x,ground,z);board.rotation.y=Math.atan2(gx-x,gz-z);
  scene.add(board);stats.mapboard=1;SP.mapboard=[[x,z]];
}

/* ── 움직이는 것들 ── */
yield;
/* 9) 비둘기 무리: 식당, 학생회관 앞에서 콕콕, 가까이 가면 날아오름 */
const birdGeo=merge([part(ICO,"#8e9aa6",0,0.14,0,0,0,0,0.3,0.18,0.18),part(ICO,"#6b7785",0.13,0.25,0,0,0,0,0.13,0.13,0.13),box("#5f6b78",-0.17,0.17,0,0.1,0.04,0.12),part(CONE,"#d68910",0.21,0.24,0,0,0,-Math.PI/2,0.03,0.06,0.03),box("#8fd19e",0.1,0.2,0,0.06,0.06,0.15),box("#c0392b",0.02,0.03,0.03,0.02,0.06,0.02),box("#c0392b",0.02,0.03,-0.03,0.02,0.06,0.02)]);
const birds=[];for(const d of doorsOf([...FOODS,G.SU,G.LIB].filter(Boolean)).slice(0,8)){const [cx,cz]=at(d,6,-2);if(!free(cx,cz,1))continue;for(let i=0;i<6;i++){const a=rnd()*6.28,r=0.5+rnd()*2;birds.push({hx:cx,hz:cz,x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,y:0,yaw:rnd()*6.28,ph:rnd()*6,fly:0,vx:0,vz:0});}}
const bim=new T.InstancedMesh(birdGeo,MAT,Math.max(1,birds.length));// The active range can switch courtyards. An initial bounding sphere would stay at the first flock.
const birdSpan={start:0,count:0};
bim.visible=false;bim.count=0;bim.frustumCulled=false;
bim.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(bim);stats.pigeon=birds.length;
/* 10) 자하연 오리 */
const duckGeo=merge([part(ICO,"#f5f5f0",0,0.12,0,0,0,0,0.42,0.22,0.26),part(ICO,"#2e7d32",0.18,0.3,0,0,0,0,0.16,0.16,0.15),box("#f39c12",0.29,0.29,0,0.1,0.03,0.06),box("#ffffff",0.2,0.2,0,0.06,0.12,0.08),part(CONE,"#f5f5f0",-0.24,0.18,0,0,0,Math.PI/2.6,0.12,0.14,0.12)]);
const ducks=[];let jc=null;SP.birds=null;if(G.JAHA&&G.JAHA.p){const pts=G.JAHA.p;let sx=0,sz=0;for(const p of pts){sx+=p[0];sz+=p[1];}jc=[sx/pts.length,sz/pts.length];let rmin=1e9;for(const p of pts)rmin=Math.min(rmin,Math.hypot(p[0]-jc[0],p[1]-jc[1]));const R=Math.max(2,rmin*0.55);
  for(let i=0;i<5;i++)ducks.push({a:i*1.25,r:R*(0.5+rnd()*0.5),w:0.08+rnd()*0.05,y:G.hAt(jc[0],jc[1])+0.05});}
const dim=new T.InstancedMesh(duckGeo,MAT,Math.max(1,ducks.length));dim.visible=false;dim.count=ducks.length;dim.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(dim);stats.duck=ducks.length;
yield;
/* 11) 정문 셔틀 줄: 평일 아침 8~10시, 저녁 5~7시 */
/* 정류장마다 셔틀 대기줄(2026-11-29 배치 정합): placement-fix.js 가 맞춘 쉼터(s.shel) 옆 인도에서 연석과 나란히, 도로 쪽을 보고 선다.
   정문 10명, 큰 정류장(302동, 301동, 법과대, 기숙사삼거리) 6명, 나머지 3명. 쉼터 정보가 없으면 정문 하나만 예전 방식. 150m 밖은 숨김. */
const queue=[];{const KIND=["fresh","fresh","senior","grad","fresh","senior","fresh","grad","fresh","tour"];const PF=window.PlacementFix;const ok=(x,z)=>!PF||!PF.okAt||PF.okAt(x,z,0.3);
  const BIG={gate:10,d302:6,d301:6,law:6,dorm3:6};
  for(const [si,st] of G.STOPS.entries()){const sh=st.shel&&st.shel[0];const n=BIG[st.id]||3;
    let x0,z0,ux,uz,fx,fz;// 줄 시작점, 줄 방향(연석과 나란히), 바라보는 방향(도로 쪽)
    if(sh){fx=Math.sin(sh.ry);fz=Math.cos(sh.ry);ux=-fz;uz=fx;x0=sh.x+fx*0.45+ux*2.6;z0=sh.z+fz*0.45+uz*2.6;}
    else if(si===0){const [cx,cz]=st.c;let bp=null,bd=1e9;for(const p of G.busPts.slice(0,20)){const d=Math.hypot(p[0]-cx,p[1]-cz);if(d<bd){bd=d;bp=p;}}const ax=bp?cx-bp[0]:1,az=bp?cz-bp[1]:0,al=Math.hypot(ax,az)||1;fx=-ax/al;fz=-az/al;ux=-fz;uz=fx;x0=cx-fx*2.5+ux*2;z0=cz-fz*2.5+uz*2;}
    else continue;
    let k=0;for(let i=0;i<n*2&&k<n;i++){const t=i*0.85;let x=x0+ux*t,z=z0+uz*t;if(!ok(x,z)){x=x0-ux*(t+5.2);z=z0-uz*(t+5.2);if(!ok(x,z))continue;}
      L.setSeed(7000+si*97+k*31);
      const m=(L.buildWaiting||L.buildPerson)(KIND[(k+si)%KIND.length]);
      const px=x+(rnd()-.5)*.15,pz=z+(rnd()-.5)*.15;
      m.position.set(px,G.standingHeight(px,pz),pz);
      m.rotation.y=Math.atan2(fx,fz)+(rnd()-.5)*.6;
      m.visible=m.matrixWorldAutoUpdate=false;
      m.userData.q={x,z,i:k,n};
      queue.push(m);k++;yield;
    }
  }
  yield* fitLine(window.Roads);
  for(const [i,m] of queue.entries()){
    if((i&7)===0)yield;
    // These places have already passed the stop clearance test. A later
    // raster-based sweep would undo the lower kerb at the crossing.
    if(PF?.okAt)m.userData.__pfDone=1;
    scene.add(m);
  }
  function* fitLine(R){
    if(!R?.kerbs||!R.fixtureH||!R.groundHeight)return;
    const strips=R.takeKerbs?.("queue")||R.kerbs();
    // Index only the waiting people. Scan the existing kerb strips once,
    // before publishing the line. No road triangles or index survive this pass.
    const cells=new Map(),cell=(x,z)=>Math.floor(x/16)+65536*Math.floor(z/16);
    for(const m of queue){
      const p=m.position,{x,y,z}=p;
      if(!R.isSidewalk?.(x,z)||R.isRoad?.(x,z)||R.isCrosswalk?.(x,z))continue;
      if(Math.abs(y-R.fixtureH(x,z,"curb"))>.01)continue;
      const hit={p,d2:25};
      for(const dx of [-8,8])for(const dz of [-8,8]){
        const id=cell(x+dx,z+dz);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(hit);
      }
    }
    if(!cells.size)return;
    let work=0;
    for(const [kind,a] of strips){
      if(kind)continue;
      for(let i=6;i<a.length;i+=6){
        if((++work&255)===0)yield;
        const x=a[i-6],z=a[i-5],dx=a[i]-x,dz=a[i+1]-z;
        const list=cells.get(cell(x+dx*.5,z+dz*.5));if(!list)continue;
        const l2=dx*dx+dz*dz;if(!l2)continue;
        for(const hit of list){
          const p=hit.p,px=p.x-x,pz=p.z-z,r=(px*dx+pz*dz)/l2;
          if(r<-.18||r>1.18)continue;
          const t=Math.max(0,Math.min(1,r)),u=px-dx*t,v=pz-dz*t,d2=u*u+v*v;
          if(d2>=hit.d2)continue;
          const mix=k=>a[i-6+k]+(a[i+k]-a[i-6+k])*t;
          const across=u*mix(2)+v*mix(3),width=mix(5);
          if(across<=.05||across>width+.55)continue;
          hit.d2=d2;
          p.y=R.groundHeight(p.x,p.z)+(across>width?0:.05+mix(4));
        }
      }
    }
  }
}
stats.queue=queue.length;

yield;
/* 12) 계절 디테일 (2026-11-29): tour.js 가 정한 계절(document.body.dataset.season, 없으면 게임 날짜)에 맞춰
   활엽수 수관 색(봄 벚꽃 분홍, 가을 단풍, 겨울 눈 덮임, 침엽수는 겨울에 눈), 길가 더미(벚꽃잎, 낙엽, 눈), 겨울 눈사람.
   꽃잎, 낙엽, 눈 파티클과 지붕, 땅 색은 tour.js 몫이라 여기서는 건드리지 않는다. */
const SEA={cur:null,trees:null,stats:{}};A.season=SEA;
{// 쌓인 꽃잎, 낙엽, 눈은 땅 기울기에 맞춰 눕힌 얇은 자리다: 가운데는 빽빽하고 가장자리로 갈수록 낱장이 흩어진다(솟은 덩어리는 비탈에서 떠 보였다)
  const mound=new T.CircleGeometry(1,20).rotateX(-Math.PI/2),drift={};
  const scatter=s=>{if(drift[s])return drift[s];const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d");let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;
    const [n,w,h]=s==="winter"?[700,9,6.5]:s==="autumn"?[1100,5.2,2.7]:[1500,3.3,2.1];
    for(let i=0;i<n;i++){const a=r()*6.283,d=Math.pow(r(),.68)*120*(.82+.18*Math.sin(a*3+1)),v=200+55*r()|0;g.save();g.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);g.rotate(r()*6.283);g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(0,0,w*(.7+.5*r()),h*(.7+.5*r()),0,0,6.283);g.fill();g.restore();}
    const t=drift[s]=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  const ML=[];for(let s=6;s<route.len;s+=9+rnd()*14){const p=route.at(s),sd=rnd()<0.5?-1:1,off=sd*(6.6+rnd()*2.2);const x=p.x-p.dz*off,z=p.z+p.dx*off;if(free(x,z,0.6))ML.push([x,z,rnd()*6.28,0.8+rnd()*0.7]);}
  for(const d of doorsOf([...LECTS.slice(0,40),...LIBS,...DORMS,G.SU].filter(Boolean)))if(rnd()<0.5){const [x,z]=at(d,3+rnd()*3,(rnd()-0.5)*8);if(free(x,z,0.5))ML.push([x,z,rnd()*6.28,0.6+rnd()*0.5]);}
  if(SP.jaha){for(let i=0;i<10;i++){const a=rnd()*6.28,r=10+rnd()*8,x=SP.jaha[0]+Math.cos(a)*r,z=SP.jaha[1]+Math.sin(a)*r;if(free(x,z,0.5))ML.push([x,z,rnd()*6.28,0.7+rnd()*0.6]);}}
  const mm=new T.MeshLambertMaterial({color:"#ffffff",map:scatter("spring"),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,alphaTest:.03});const mim=new T.InstancedMesh(mound,mm,Math.max(1,ML.length));mim.count=ML.length;mim.receiveShadow=true;mim.visible=false;
  // go() already waited for the grading pass, or its fallback. Sample only that surface.
  const R=window.Roads,roads=R?.ready&&!R.off&&!R.error?R:null;
  const H=roads?.groundHeight||G.hAt;
  const lean=new T.Quaternion(),up=new T.Vector3(),scale=new T.Vector3(),white=new T.Color();
  for(let i=0;i<ML.length;i++){
    if((i&15)===0)yield;
    const [x,z,yaw,radius]=ML[i],size=radius*(1.15+rnd()*.5),depth=.6+rnd()*.35;
    const e=.7,dx=(H(x+e,z)-H(x-e,z))/(2*e),dz=(H(x,z+e)-H(x,z-e))/(2*e);
    Q.setFromAxisAngle(Y,yaw).premultiply(lean.setFromUnitVectors(Y,up.set(-dx,1,-dz).normalize()));
    const k=Math.hypot(dx,dz)>.35?0:size;
    M.compose(V.set(x,H(x,z)+.035,z),Q,scale.set(k,1,k*depth));
    mim.setMatrixAt(i,M);mim.setColorAt(i,white);
  }
  roads?.clearInstances?.(mim,.8);
  scene.add(mim);
  // 눈사람: 기숙사, 학생회관, 도서관 앞
  const snowGeo=merge([part(ICO,"#f7fbff",0,0.55,0,0,0,0,1.1,1.05,1.1),part(ICO,"#f7fbff",0,1.35,0,0,0,0,0.8,0.78,0.8),part(ICO,"#f7fbff",0,1.95,0,0,0,0,0.56,0.55,0.56),
    part(CONE,"#ff8a1f",0,1.95,0.36,Math.PI/2,0,0,0.09,0.32,0.09),box("#222",-0.1,2.05,0.25,0.06,0.06,0.04),box("#222",0.1,2.05,0.25,0.06,0.06,0.04),...[0,1,2].map(i=>box("#222",0,1.2+i*0.17,0.39,0.06,0.06,0.04)),
    cyl("#c0392b",0,1.66,0,0.33,0.12),box("#c0392b",0.18,1.5,0.24,0.12,0.32,0.05,0.2),cyl("#2f6db3",0,2.28,0,0.22,0.24),cyl("#2f6db3",0,2.17,0,0.32,0.04),
    box("#6b4f36",-0.62,1.45,0,0.6,0.05,0.05,0,0,0.5),box("#6b4f36",0.62,1.45,0,0.6,0.05,0.05,0,0,-0.5)]);
  const SN=[];for(const d of doorsOf([...DORMS.slice(0,4),G.SU,G.LIB].filter(Boolean))){const [x,z]=at(d,4.5,-3);if(free(x,z,0.6))SN.push([x,z,Math.atan2(d.nx,d.nz)]);}
  yield* settle(SN,.92);
  snowGeo.computeBoundingBox();
  const foot=snowGeo.boundingBox.min.y;
  const sim=new T.InstancedMesh(snowGeo,MAT,Math.max(1,SN.length));
  sim.count=SN.length;sim.castShadow=true;sim.visible=false;
  // The winter action reads the same coordinates. Do not move just the mesh in a later sweep.
  sim.name="detail-snowmen";sim.userData.__pfDone=1;
  SN.forEach(([x,z,yaw],i)=>{
    Q.setFromAxisAngle(Y,yaw);
    M.compose(V.set(x,G.standingHeight(x,z)-foot,z),Q,ONE);
    sim.setMatrixAt(i,M);
  });
  scene.add(sim);SP.snowman=SN;
  const PAL={spring:["#f8e1e8","#f4d2dc","#fbeef1","#efc6d3"],autumn:["#e2742b","#c9471f","#f0b32f","#a8551e","#d98c2b"],winter:["#ffffff","#f3f7fb","#e9f0f6"]};
  const snap=m=>{if(!m)return null;if(!m.userData.seaOrig||m.userData.seaGeo!==m.geometry.uuid){m.userData.seaOrig=m.instanceColor.array.slice();m.userData.seaGeo=m.geometry.uuid;}return m.userData.seaOrig;};
  const col=new T.Color(),c2=new T.Color();let hseed=1;const hr=()=>{hseed=(hseed*16807)%2147483647;return hseed/2147483647;};
  function tint(m,fn){const o=snap(m);if(!o)return;const a=m.instanceColor.array;hseed=4321;for(let i=0;i<m.count;i++){col.setRGB(o[i*3],o[i*3+1],o[i*3+2]);fn(col,i,hr());a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b;}m.instanceColor.needsUpdate=true;}
  function apply(s){const tr=G.campusTrees;SEA.trees=!!tr;
    if(tr){tint(tr.broad,(c,i,r)=>{if(s==="spring"&&r<0.11)c.lerp(c2.set(PAL.spring[i%4]),0.8);else if(s==="spring")c.lerp(c2.set("#9fd36a"),0.25);
        else if(s==="autumn"&&r<0.82)c.lerp(c2.set(PAL.autumn[i%5]),0.78);else if(s==="winter")c.lerp(c2.set(r<0.6?"#eef3f7":"#8a7a68"),r<0.6?0.7:0.55);});
      tint(tr.pine,(c,i,r)=>{if(s==="winter")c.lerp(c2.set("#f2f6fa"),r<0.7?0.55:0.25);else if(s==="autumn")c.lerp(c2.set("#6b6a2a"),0.12);});}
    const pal=PAL[s];mim.visible=!!pal;if(pal){mm.map=scatter(s);ML.forEach((l,i)=>mim.setColorAt(i,col.set(pal[i%pal.length])));if(mim.instanceColor)mim.instanceColor.needsUpdate=true;}
    sim.visible=s==="winter";SEA.cur=s;SEA.stats={season:s,trees:!!tr,mounds:pal?ML.length:0,snowmen:s==="winter"?SN.length:0};}
  const monthSeason=()=>{try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "summer";}};
  let geoKey="";SEA.apply=apply;SEA.check=()=>{const s=document.body.dataset.season||monthSeason();const tr=G.campusTrees;const k=tr?tr.broad.geometry.uuid+tr.pine.geometry.uuid:"";if(s!==SEA.cur||k!==geoKey){geoKey=k;apply(s);}};
  setInterval(()=>{try{SEA.check();}catch(e){}},2000);setTimeout(()=>{try{SEA.check();}catch(e){}},500);stats.mound=ML.length;stats.snowman=SN.length;}

let last=performance.now(),qCullT=0;const _be=new T.Euler(),_bs=new T.Vector3(1,1,1);
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
  const rdt=Math.min(0.1,(now-last)/1000);last=now;try{const sp=G.speed,dt=rdt*(sp>0?Math.min(sp,4):0),P=G.P,cam=G.camera&&G.camera.position;
  // 비둘기: 카메라 160m 안일 때만 갱신 및 표시
  let drawn=0;
  for(const b of birds){
    if(cam&&b.fly<=0){
      const dx=cam.x-b.x,dz=cam.z-b.z;
      if(dx*dx+dz*dz>25600)continue;
    }
    const dx=P.x-b.x,dz=P.z-b.z;
    if(b.fly<=0&&dx*dx+dz*dz<4.5*4.5&&!P.inside){
      b.fly=3+rnd()*1.5;
      const a=Math.atan2(b.z-P.z,b.x-P.x)+(rnd()-0.5);
      b.vx=Math.sin(a)*6;b.vz=Math.cos(a)*6;b.yaw=Math.atan2(b.vz,b.vx)*-1;
      if(A.onPigeon)try{A.onPigeon(b);}catch(_){}
    }
    if(b.fly>0){
      b.fly-=rdt;b.x+=b.vx*rdt;b.z+=b.vz*rdt;b.y=Math.min(9,b.y+rdt*5);
      if(b.fly<=0){
        const a=rnd()*6.28,r=0.5+rnd()*2;
        b.x=b.hx+Math.cos(a)*r;b.z=b.hz+Math.sin(a)*r;b.y=0;
      }
      b.ground=G.standingHeight(b.x,b.z);
    }else{
      b.ground??=G.standingHeight(b.x,b.z);
      b.ph+=dt*(2+rnd());if(rnd()<0.01*(sp>0?1:0))b.yaw+=(rnd()-0.5)*2;
    }
    const peck=b.fly>0?0:Math.max(0,Math.sin(b.ph*3))*0.5;
    Q.setFromEuler(_be.set(0,b.yaw,-peck));
    const flap=b.fly>0?1+Math.sin(now/40)*0.15:1;
    M.compose(V.set(b.x,b.ground+b.y,b.z),Q,_bs.set(1,flap,1));
    bim.setMatrixAt(drawn++,M);
  }
  bim.visible=drawn>0;bim.count=drawn;
  if(drawn){
    // Three clears the ranges after uploading. Several ticks can share one render.
    const attr=bim.instanceMatrix;
    birdSpan.count=drawn*attr.itemSize;
    if(attr.updateRanges?.length===0)attr.updateRanges.push(birdSpan);
    attr.needsUpdate=true;
  }
  // 오리: 자하연 180m 안일 때만 갱신 및 표시
  if(ducks.length&&jc){const nearDuck=!cam||Math.hypot(cam.x-jc[0],cam.z-jc[1])<180;dim.visible=nearDuck;
    if(nearDuck){ducks.forEach((d,i)=>{d.a+=d.w*dt;const x=jc[0]+Math.cos(d.a)*d.r,z=jc[1]+Math.sin(d.a)*d.r;Q.setFromAxisAngle(Y,-d.a);M.compose(V.set(x,d.y+Math.sin(now/600+i)*0.03,z),Q,ONE);dim.setMatrixAt(i,M);});dim.instanceMatrix.needsUpdate=true;}}
  // 셔틀 줄: 0.25초마다 가시성 갱신
  if(now-qCullT>250){
    qCullT=now;
    const h=G.hourOf(),wk=(G.wday?G.wday():0)<5;
    const busy=wk&&((h>=8&&h<10)||(h>=17&&h<19));
    const low=window.GFX?.tier==="low",shadow=low?45:90,extra=low?35:70;
    for(const m of queue){
      const {q,waiting}=m.userData;
      const nq=busy?q.n:(h>=7&&h<22?Math.min(2,q.n-1):0);
      const dx=cam?cam.x-q.x:0,dz=cam?cam.z-q.z:0;
      m.visible=m.matrixWorldAutoUpdate=q.i<nq&&dx*dx+dz*dz<150*150;
      if(waiting&&m.visible){
        const d2=cam?m.position.distanceToSquared(cam):0;
        waiting.torso.castShadow=d2<shadow*shadow;
        if(waiting.acc)waiting.acc.visible=d2<extra*extra;
      }
    }
  }
}catch(e){}requestAnimationFrame(tick);}
requestAnimationFrame(tick);
SP.birds=birds;SP.jaha=jc;A.details=stats;try{const fs=document.createElement('script');fs.src='fun.js';fs.onerror=()=>{};document.body.appendChild(fs);}catch(e){}console.log("[DETAILS] ready",JSON.stringify(stats));
}
})();

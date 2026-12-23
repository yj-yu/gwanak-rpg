/* Plant the central lawn in the 906 residence courtyard once its paving and tree atlas are ready. */
(function () {
  "use strict";
  const roads=window.Roads;
  if(!roads||roads.off)return;
  function plant(){
    if(!window.CampusWalkways?.surfacesReady){
      window.addEventListener("gwanak:pavedwalkways",plant,{once:true});
      return;
    }
    if(!roads.root?.getObjectByName("roads-walkway-residence-lawn"))return;
    const g=window.__g,T=window.THREE,kit=window.NatureKit,trees=g.campusTrees;
    if(!trees?.broad?.userData.woodlandReady){
      window.addEventListener("gwanak:woodland-ready",plant,{once:true});
      return;
    }
    if(!kit?.plantTrees)return;
    const garden=new T.Group();garden.name="906-courtyard-planting";
    const ground=(x,z)=>roads.groundHeight(x,z);
    for(const mesh of kit.plantTrees([{sp:"maple",x:619.38,y:ground(619.38,-42.74),z:-42.74,h:4.3,w:3.7}],{name:"906-courtyard"}))garden.add(mesh);
    const low=[[621.55,-45.62],[620.77,-45.25],[619.97,-44.93],[622.7,-40.4],[621.83,-40.02],[620.97,-39.78]];
    for(const mesh of kit.plantShrubs(low.map(([x,z])=>({sp:"euonymus",x,z,y:ground(x,z),h:.9,w:1.4})),{name:"906-courtyard"}))garden.add(mesh);
    g.scene.add(garden);
  }
  plant();

  // 900동 북쪽 잔디(2013년 10월 거리뷰: 1층 유리가 보일 만큼 낮은 관목들). zone-south.js 가 건물 메시에 섞어 만든 색 공 24개를
  // 같은 자리에서 접고 잎 카드 관목으로 바꾼다. 자리 계산은 zone-south.js graduateNorthCourt 와 같다. ?veg=0 과 상관없이 늘 바꾼다.
  function northCourt(tries){
    const g=window.__g,kit=window.NatureKit,b=g?.BYDONG?.get("900");
    if(!b)return tries<240&&setTimeout(northCourt,500,tries+1);
    if(!(b.custom&&b.mesh&&kit?.plantShrubs&&window.ZoneSouth?.ready))return tries<240&&setTimeout(northCourt,500,tries+1);
    let a=b.p[3],c=b.p[4];const w=Math.hypot(c[0]-a[0],c[1]-a[1]);let n=[(c[1]-a[1])/w,-(c[0]-a[0])/w];
    const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];if((mid[0]+n[0]-b.c[0])**2+(mid[1]+n[1]-b.c[1])**2<(mid[0]-b.c[0])**2+(mid[1]-b.c[1])**2)n=[-n[0],-n[1]];
    if((c[0]-a[0])*n[1]-(c[1]-a[1])*n[0]<0)[a,c]=[c,a];
    const ux=(c[0]-a[0])/w,uz=(c[1]-a[1])/w,spots=[];
    for(let j=0;j<24;j++){
      const u=.16+(w+1.0)*j/24,d=7.6+2.18*Math.sin(2.39*j),r=.76+.32*(.5+.5*Math.cos(j*2.8));
      spots.push([a[0]+ux*u+n[0]*d,a[1]+uz*u+n[1]*d,r,j]);
    }
    const T=window.THREE,v=new T.Vector3(),inverse=new T.Matrix4();let folded=0;
    b.mesh.updateWorldMatrix(true,true);
    b.mesh.traverse(o=>{
      const P=o.isMesh&&!o.isInstancedMesh&&o.geometry?.attributes.position;if(!P)return;inverse.copy(o.matrixWorld).invert();let touched=false;
      for(let i=0;i<P.count;i++){
        v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);
        for(const [x,z,r] of spots){
          const floor=roads.groundHeight(x,z);
          if(v.y<floor-.35||v.y>floor+2.6||(v.x-x)**2+(v.z-z)**2>(r*1.06)**2||(v.y<floor+.12&&(v.x-x)**2+(v.z-z)**2>.01))continue;
          v.set(x,floor-1,z).applyMatrix4(inverse);P.setXYZ(i,v.x,v.y,v.z);touched=true;folded++;break;
        }
      }
      if(touched)P.needsUpdate=true;
    });
    if(!folded)return;
    // 높이는 사진대로 허리에서 가슴 사이, 여섯에 하나는 단풍 든 낮은 떨기
    const list=spots.map(([x,z,r,j])=>({sp:j%6===2?"azalea":j%3?"euonymus":"boxwood",x,z,y:roads.groundHeight(x,z),h:.55+r*.75,w:r*1.9,tone:(j*.618)%1}));
    for(const mesh of kit.plantShrubs(list,{name:"900-court"})){mesh.castShadow=true;g.scene.add(mesh);}
  }
  northCourt(0);
})();

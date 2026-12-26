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

  // 900동 북쪽 화단: 길과 건물 사이에 5m 안팎의 활엽수가 줄지어 서서 1층 유리를 거의 가린다(카카오 로드뷰 2026년 7월).
  // 자리는 zone-south.js graduateNorthCourt 와 같은 좌표(면을 따라 u, 면에서 바깥으로 d). 그루마다 다른 종은 추정.
  function northCourt(tries){
    const g=window.__g,kit=window.NatureKit,b=g?.BYDONG?.get("900");
    if(!(b?.custom&&b.mesh&&kit?.plantShrubs&&kit.plantTrees&&window.ZoneSouth?.ready))return tries<240&&setTimeout(northCourt,500,tries+1);
    let a=b.p[3],c=b.p[4];const w=Math.hypot(c[0]-a[0],c[1]-a[1]);let n=[(c[1]-a[1])/w,-(c[0]-a[0])/w];
    const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];if((mid[0]+n[0]-b.c[0])**2+(mid[1]+n[1]-b.c[1])**2<(mid[0]-b.c[0])**2+(mid[1]-b.c[1])**2)n=[-n[0],-n[1]];
    if((c[0]-a[0])*n[1]-(c[1]-a[1])*n[0]<0)[a,c]=[c,a];
    const ux=(c[0]-a[0])/w,uz=(c[1]-a[1])/w,at=(u,d)=>{const x=a[0]+ux*u+n[0]*d,z=a[1]+uz*u+n[1]*d;return {x,z,y:roads.groundHeight(x,z)};};
    const trees=[[2.2,9.3,4.7,"maple"],[5.6,8.1,5.4,"zelkova"],[9.3,9.6,4.9,"maple"],[12.6,8.3,5.6,"zelkova"],[16.2,9.8,5.0,"maple"],[19.8,8.6,5.7,"zelkova"]]
      .map(([u,d,h,sp])=>({sp,...at(u,d),h,w:h*.92}));
    const low=[];for(let j=0;j<16;j++)low.push({sp:j%3?"euonymus":"boxwood",...at(.4+1.33*j,10.9+.55*Math.sin(j*2.39)),h:.75+.3*(j*.618%1),w:1.35,tone:(j*.618)%1});
    for(const mesh of kit.plantTrees(trees,{name:"900-court"}))g.scene.add(mesh);
    for(const mesh of kit.plantShrubs(low,{name:"900-court"})){mesh.castShadow=true;g.scene.add(mesh);}
  }
  northCourt(0);
})();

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

  // 카카오 로드뷰(2026년 7월)에서 본 자리에 한 그루씩 심는다. 단장 엔진은 보도와 잔디 섬을 비켜 가므로 여기서 직접 심는다.
  // 900동 앞: 길가 난간 바로 뒤에 5m 안팎의 활엽수가 줄지어 서서 1층 유리를 거의 가린다. 자리는 zone-south.js graduateNorthCourt 와 같은 좌표
  // (면을 따라 u, 면에서 바깥으로 d). 낙성대로 915동과 946동 쪽 보도의 찻길 쪽 가장자리에는 은행나무, 918동 앞 잔디 섬에는 낮은 단풍.
  // 종과 높이, 난간 뒤 둘째 줄은 추정.
  function streetTrees(tries){
    const g=window.__g,kit=window.NatureKit,b=g?.BYDONG?.get("900");
    if(!(b?.custom&&b.mesh&&kit?.plantShrubs&&kit.plantTrees&&window.ZoneSouth?.ready))return tries<240&&setTimeout(streetTrees,500,tries+1);
    let a=b.p[3],c=b.p[4];const w=Math.hypot(c[0]-a[0],c[1]-a[1]);let n=[(c[1]-a[1])/w,-(c[0]-a[0])/w];
    const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];if((mid[0]+n[0]-b.c[0])**2+(mid[1]+n[1]-b.c[1])**2<(mid[0]-b.c[0])**2+(mid[1]-b.c[1])**2)n=[-n[0],-n[1]];
    if((c[0]-a[0])*n[1]-(c[1]-a[1])*n[0]<0)[a,c]=[c,a];
    const ux=(c[0]-a[0])/w,uz=(c[1]-a[1])/w,on=(x,z)=>({x,z,y:roads.groundHeight(x,z)}),at=(u,d)=>on(a[0]+ux*u+n[0]*d,a[1]+uz*u+n[1]*d);
    const trees=[[9.0,17.4,5.2,"maple"],[12.6,16.2,5.6,"zelkova"],[15.9,17.6,5.0,"maple"],[19.0,16.4,5.6,"zelkova"],[5.6,13.4,4.8,"maple"],[14.4,12.2,5.4,"zelkova"]]
      .map(([u,d,h,sp])=>({sp,...at(u,d),h,w:h*.92}));
    // 두 찻길 가운데 선(OSM)에서 4.2m, 연석 바로 뒤. 반쪽 폭이 달라져도 차도에는 서지 않게 바깥으로 물린다
    const along=(line,z)=>{for(let i=1;i<line.length;i++){const [p,q]=[line[i-1],line[i]];if(z>=p[1]&&z<=q[1])return p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1]);}return line[0][0];};
    const east=[[600.8,-468.1],[606.5,-387.5],[610.8,-317.6]],west=[[598.1,-387],[603,-316.8]];
    for(const [line,side,rows] of [[east,1,[-404.5,-396.5,-379.5,-371,-362.5,-354,-345.5]],[west,-1,[-361.5,-332.5,-324.5]]])rows.forEach((z,i)=>{
      let x=along(line,z)+side*4.2;for(let k=0;k<8;k++){const r=roads.roadAt?.(x,z);if(!r||r.dist>=r.half+.4)break;x+=side*.1;}
      const h=7.2+((i*37+(side>0?11:0))%5)*.45;trees.push({sp:"ginkgo",x,z,y:roads.surfaceH(x,z),h,w:h*.46});
    });
    for(const [x,z,h] of [[619.9,129.0,5.1],[621.2,131.9,4.6],[623.9,137.6,5.3],[625.8,141.7,4.7]])trees.push({sp:"maple",x,z,y:roads.surfaceH(x,z),h,w:h*.8});
    const low=[];for(let j=0;j<16;j++)low.push({sp:j%3?"euonymus":"boxwood",...at(.4+1.33*j,19.5+.45*Math.sin(j*2.39)),h:.75+.3*(j*.618%1),w:1.35,tone:(j*.618)%1});
    for(const mesh of kit.plantTrees(trees,{name:"residence-street"}))g.scene.add(mesh);
    for(const mesh of kit.plantShrubs(low,{name:"900-court"})){mesh.castShadow=true;g.scene.add(mesh);}
  }
  streetTrees(0);
})();

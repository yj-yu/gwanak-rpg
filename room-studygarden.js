/* Kwanjeong 2F, Study Garden. A fictional conservatory and botany study
   activity for the game, not a survey. All geometry and maps are room-owned. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-studygarden"])return;
const {L}=PlayKit;
Rooms.register("gw-studygarden",{
  dong:"62-1",floor:2,first:true,batch:true,icon:"🌿",
  n:L("관정관 스터디가든","Kwanjeong Study Garden"),
  sub:L("2층, 나뭇잎을 관찰하고 식물 노트를 채워 보세요","2F, study the leaves and complete the field journal"),
  bounds:{x0:-8,x1:8,z0:-6.8,z1:6.8},h:5.6,
  spawn:{x:0,z:5.05,cam:0,pitch:-.084},
  cams:[
    {id:"canopy",n:L("나무 그늘","Canopy"),pos:[1.4,1.21,.95],look:[-.4,2.78,-1.45]},
    {id:"journal",n:L("식물 노트","Journal"),pos:[3.8,1.28,2.68],look:[4.47,.835,1.85]},
    {id:"gallery",n:L("정원 전경","Garden"),pos:[-6.88,3.77,-5.81],look:[.1,1.65,1.05]},
    {id:"lift",n:L("8층 열람실","8F reading room"),use:"lift"}
  ],
  build(c){
    const {TH:T,scene,low,box,cyl,panel,tex,mat,solid,spot}=c;
    const en=window.I18N?.lang==="en",h=PlayKit.hour(),night=h<6||h>=19,rain=PlayKit.rain();
    const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const pi=Math.PI,tau=pi*2,sides=[-1,1],no={cast:false},treeZ=-1.17;
    let seed=6212;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const grain=tex(512,128,(g,w,h)=>{
      g.fillStyle="#c49462";g.fillRect(0,0,w,h);
      for(let j=0;j<1750;j++){
        const x=rand()*660-150,y=rand()*h;
        g.lineWidth=.2+rand()*.8;g.strokeStyle=rand()<.5?"#55280325":"#ffedcc2a";
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+55,y+rand()*4-2,x+50+rand()*110,y+rand()-.5);g.stroke();
      }
    });
    const oak=mat(0xfff2db,.57,{map:grain}),walnut=mat(0x966747,.69,{map:grain});
    const fern=mat(0x225245),mint=mat(0x507e70),clay=mat(0xb2603a),slate=mat(0x263438,.46);
    const brass=mat(0xc8974e,.32,{metalness:.34}),steel=mat(0x9da6a7,.39,{metalness:.26});
    const ivory=mat(0xf7f2df),plaster=mat(0xe3ded2),paper=mat(0xfff8dc),strip=basic(0xfff2ca);
    const floor=tex(low?640:1024,low?544:870,(g,w,h)=>{
      g.scale(w/16,h/13.6);g.translate(8,6.8);
      g.fillStyle="#807665";g.fillRect(-8,-6.8,16,13.6);
      for(let i=-8;i<8;i++)for(let j=-7;j<7;j++){
        const k=158+Math.floor(rand()*14);
        g.fillStyle="rgb("+k+","+(k-5)+","+(k-14)+")";g.fillRect(i,j,.986,.986);
        g.fillStyle="#fffeee48";g.fillRect(i,j,.986,.018);
      }
      if(!night&&!rain){
        g.save();g.transform(1,0,-.43,1,0,-6.8);
        const sun=g.createLinearGradient(0,0,0,12);
        sun.addColorStop(0,"#fff6dfcd");sun.addColorStop(.62,"#ffeda68a");sun.addColorStop(1,"#ffecd900");
        g.fillStyle=sun;g.shadowColor="#ffe7a994";g.shadowBlur=6;
        for(let x=-8;x<5;x+=1.2)for(let i=0;i<3;i++)g.fillRect(x,.22+i*3.5,1.125,3.38);
        g.restore();
        for(let j=0;j<250;j++){
          const a=tau*rand(),r=2.3*Math.sqrt(rand());g.fillStyle="#262b1722";
          g.beginPath();g.ellipse(-1.39+r*Math.cos(a),1.18+r*Math.sin(a),.19,.079,a,0,tau);g.fill();
        }
      }
      function shade(x,z,w,d,k){
        g.save();g.translate(x,z);g.scale(w,d);g.globalAlpha=k;
        const a=g.createRadialGradient(0,0,.08,0,0,1);a.addColorStop(0,"#190f09");
        a.addColorStop(.55,"#1f120bbf");a.addColorStop(1,"#1c120700");
        g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
      }
      shade(0,treeZ,2.95,2.95,.92);
      for(const s of sides){
        shade(s*5.11,0,2.18,3.85,.76);
        shade(s*7.9,0,.88,9,.55);shade(0,s*6.72,10,.72,.43);
        shade(s*4.62,6.17,3.71,.84,.58);
        for(const f of sides)for(const z of [-1.6,0,1.6])shade(s*5.11+f*1.088,z,.54,.56,.86);
      }
      const img=g.getImageData(0,0,w,h),data=img.data;
      for(let i=0;i<data.length;i+=4){
        const k=(rand()-.5)*11+(rand()<.013?38:0);data[i]+=k;data[i+1]+=k;data[i+2]+=k;
      }
      g.putImageData(img,0,0);
    });
    c.shell({floor:mat(0xffffff,.5,{map:floor}),wall:plaster,ceil:plaster,
      lights:[],amb:night?.87:1.32,sky:0xfffaee,ground:0xcdad8e});
    const sunlight=new T.DirectionalLight(night?0x9bbcff:rain?0xc8ddea:0xffe8bc,night?.52:rain?1.14:2.26);
    sunlight.position.set(3.5,8,-7);scene.add(sunlight);
    if(!low&&!night){
      sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
      Object.assign(sunlight.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.6,far:28});
      sunlight.shadow.bias=-.00037;sunlight.shadow.normalBias=.022;
    }
    const bounce=new T.DirectionalLight(0xffedcd,.89);bounce.position.set(-3,3,6);scene.add(bounce);
    const warm=new T.PointLight(0xffd89d,12,7,1.65);warm.position.set(.1,3.52,1.07);scene.add(warm);
    // A glazed roof lantern and an oak grid give off soft indirect light.
    const sky=basic(night?0x24384c:rain?0xe1edf3:0xe5f8ff);
    panel(6.42,10.62,sky,0,5.56,-.83,{rx:pi/2});
    for(let i=-3;i<=3;i++)box(.092,.19,10.84,ivory,i*1.065,5.432,-.83,no);
    for(let i=-3;i<=3;i++)box(6.6,.226,.085,ivory,0,5.414,-.83+i*1.771,no);
    for(const s of sides){
      for(let i=0;i<23;i++)box(.083,.218,13.6,oak,s*(3.31+i*.203),5.478,0,no);
      box(.069,.022,13.6,strip,3.27*s,5.331,0,no);
      box(.235,.3,13.6,ivory,s*3.1,5.442,0,no);
      for(let i=0;i<37;i++)box(.124,3.82,.123,oak,s*7.92,2.26,-6.48+i*.36,no);
      box(.18,.29,13.6,walnut,7.88*s,.15,0,no);
      box(.22,.13,13.6,oak,7.846*s,4.2,0,no);
      box(.18,.033,13.6,strip,7.833*s,4.113,0,no);
    }
    // A tiled mountain-and-courtyard vista through the north wall.
    const park=tex(1024,512,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,0,h*.7);
      grad.addColorStop(0,night?"#0f2039":rain?"#87969c":"#6aa6c9");
      grad.addColorStop(1,night?"#606b82":"#fff8cb");g.fillStyle=grad;g.fillRect(0,0,w,h);
      for(let layer=0;layer<4;layer++){
        g.beginPath();g.moveTo(0,h);
        for(let i=0;i<=w;i+=2){
          const y=131+layer*43+19*Math.sin(i*.009+layer)+11*Math.cos(i*.027+layer)+4*Math.sin(i*.041)+rand()*5;
          g.lineTo(i,y);
        }
        g.lineTo(w,h);g.closePath();g.fillStyle=(night?["#414e67","#2e3d56","#1f3045","#182b3a"]:["#acc4c6","#98b8b4","#739689","#557875"])[layer];g.fill();
      }
      for(let k=0;k<5;k++){
        const x=k*198+rand()*55,y=276+rand()*43;
        g.fillStyle=night?"#263142":"#e7dbc9";g.fillRect(x,y,145,162);
        for(let i=0;i<9;i++)for(let j=0;j<5;j++){
          g.fillStyle=night?(rand()<.33?"#ffdd94":"#425163"):"#738992";g.fillRect(x+4+i*15.7,y+8+j*23,11.8,15);
        }
      }
      for(let i=0;i<103;i++){
        const a=rand()*w,b=288+rand()*130+i*.68;
        for(let j=0;j<186;j++){
          const x=rand()*92-46,y=rand()*100-50;
          if(x*x+y*y>2380)continue;
          const light=night?8:32;
          g.fillStyle="hsl("+(65+rand()*62)+",31%,"+(light-y*.139+rand()*12)+"%)";
          g.beginPath();g.arc(a+x,b+y,1.3+rand()*7.4,0,tau);g.fill();
        }
      }
      g.fillStyle=night?"#131f2b33":"#f6f8f223";g.fillRect(0,0,w,h);
    });
    panel(12.07,5.31,basic(0xffffff,park),-1.93,2.73,-6.763);
    for(let i=0;i<=10;i++){
      const x=-7.95+i*1.2;
      box(.077,5.45,.175,slate,x,2.75,-6.64,no);
      box(.029,5.4,.033,brass,x+.022,2.75,-6.54,no);
    }
    for(const y of [.26,2.91,5.25])box(12.14,.079,.146,slate,-1.93,y,-6.633,no);
    box(12.14,.213,.245,oak,-1.93,.131,-6.632,no);
    function sign(main,sub,w,h,x,y,z,ry=0){
      const face=tex(768,192,(g,W,H)=>{
        g.fillStyle="#123936";g.fillRect(0,0,W,H);g.fillStyle="#d6ae6b";g.fillRect(0,H-5,W,5);
        g.textAlign="center";g.font="bold 81px sans-serif";g.fillStyle="#fff4d9";g.fillText(main,384,96,724);
        g.font="bold 32px sans-serif";g.fillStyle="#eac999";g.fillText(sub,384,154,674);
      });
      box(w+.046,h+.041,.088,brass,x,y,z,no);
      panel(w,h,basic(0xffffff,face),x,y,z+Math.cos(ry)*.049,{ry});
    }
    // Brass-trimmed lift on the garden wall, separate from the campus exit.
    box(3.91,5.54,.33,walnut,6.03,2.777,-6.616,no);
    for(let j=0;j<21;j++)box(.082,5.42,.14,oak,4.236+j*.181,2.75,-6.398,no);
    box(2.15,2.71,.313,slate,5.95,1.355,-6.257,no);
    for(const s of sides){
      box(.893,2.47,.081,steel,5.95+s*.459,1.241,-6.059,no);
      box(.092,2.64,.132,brass,5.95+s*.995,1.324,-6.048,no);
      box(.018,2.42,.026,ivory,5.95+s*.779,1.24,-6.011,no);
    }
    box(2.1,.067,.12,strip,5.95,2.523,-6.034,no);
    box(.226,.45,.08,slate,4.582,1.202,-6.277,no);
    cyl(.056,.056,.034,strip,4.582,1.235,-6.215,{rx:pi/2,cast:false});
    sign(en?"8F Reading Room":L("8층 열람실","8F Reading Room"),"↑   8A     /     KWANJEONG",2.35,.579,5.95,3.121,-6.132);
    solid(4.06,8,-6.8,-6.005);
    spot({id:"lift",x:5.95,z:-5.66,r:.915,n:L("8층 열람실로 이동","Go to the 8F reading room"),fn(){
      IndoorAccess.goFloor("gw-studygarden","gw-kwanjeong");return false;
    }});
    for(const s of sides){
      box(.928,2.632,.147,fern,.475*s,1.328,6.686,no);
      box(.697,1.579,.049,steel,.475*s,1.527,6.583,no);
      box(.062,.679,.055,brass,.191*s,1.216,6.538,no);
      box(.114,2.793,.214,walnut,1.021*s,1.395,6.63,no);
      box(6.81,3.94,.17,oak,4.547*s,2.013,6.69,no);
    }
    sign(en?"Campus exit":L("캠퍼스로","Campus exit"),"2F    /    EXIT",1.68,.429,0,3.048,6.59,pi);
    spot({id:"exit",x:0,z:6.633,r:.596,n:L("밖으로 나가기","Go outside"),fn(){Rooms.close();return false;}});

    // Circular seating doubles as the rim of a layered planting island.
    const round={seg:low?48:72,cast:false};
    cyl(1.642,1.642,.443,walnut,0,.226,treeZ,round);
    cyl(1.756,1.756,.087,oak,0,.478,treeZ,round);
    cyl(1.729,1.729,.027,strip,0,.422,treeZ,round);
    cyl(1.261,1.261,.194,fern,0,.567,treeZ,round);
    cyl(1.281,1.281,.039,brass,0,.678,treeZ,round);
    cyl(1.232,1.232,.034,mat(0x344122),0,.71,treeZ,round);
    for(let i=0;i<75;i++){
      const a=tau*i/75;
      box(.078,.34,.054,oak,Math.sin(a)*1.637,.227,treeZ+Math.cos(a)*1.637,{ry:a,cast:false});
    }
    for(let i=-4;i<=4;i++){
      const x=i*.389,z=Math.sqrt(1.756**2-Math.max(0,Math.abs(x)-.1945)**2);
      solid(x-.195,x+.195,treeZ-z,treeZ+z);
    }
    sign(en?"Study Garden":L("스터디가든","Study Garden"),"02     /     KWANJEONG",1.53,.392,0,.846,treeZ+1.297);
    for(const s of sides)box(.043,.213,.048,brass,s*.546,.612,treeZ+1.279,no);
    // Tapered living branches, each the exact distance between two forks.
    const bark=mat(0x7b5940,.84,{map:grain});
    const V=T.Vector3,up=new V(0,1,0),temp=new V();
    function branch(a,b,r){
      temp.subVectors(b,a);
      const stick=cyl(.76,1,temp.length()+r*.37,bark,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,{seg:8});
      stick.scale.x*=r;stick.scale.z*=r;stick.quaternion.setFromUnitVectors(up,temp.normalize());
    }
    // Curved lanceolate leaves, folded along the midrib. One geometry,
    // one draw call for the crown and low rosettes, even on mobile.
    const vertices=[],indices=[],colors=[];
    const width=[.015,.27,.305,.24,.008],bend=[0,.085,.119,.103,-.018];
    for(let y=0;y<5;y++)for(let x=-1;x<=1;x++){
      const w=width[y]*x;
      vertices.push(w,y/4,bend[y]+Math.abs(w)*.265);
      const tone=x===0?1.13:x===1?.9:.98;
      colors.push(tone,tone,tone);
      if(y>0&&x<1){const a=(y-1)*3+x+1;indices.push(a,a+1,a+3,a+1,a+4,a+3);}
    }
    const blade=new T.BufferGeometry();
    blade.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    blade.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    blade.setIndex(indices);blade.computeVertexNormals();
    const leaves=new T.InstancedMesh(blade,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),low?1500:2600);
    const leafPose=new T.Object3D(),tint=new T.Color();
    let count=0;
    function leaf(p,az,pitch,len,w,shade){
      leafPose.position.copy(p);leafPose.rotation.set(pitch,az,rand()*.43-.215,"YXZ");
      leafPose.scale.set(w,len,len);leafPose.updateMatrix();
      leaves.setMatrixAt(count,leafPose.matrix);
      tint.setHSL(.246+rand()*.102,.48+rand()*.31,shade*.65+.074*rand());
      leaves.setColorAt(count++,tint);
    }
    const root=new V(0,.686,treeZ),fork=new V(-.089,1.407,treeZ+.086);
    branch(root,fork,.139);
    for(let i=0;i<9;i++){
      const a=tau*i/9;
      branch(new V(0,1.021,treeZ),new V(.331*Math.sin(a),.69,treeZ+.331*Math.cos(a)),.058);
    }
    for(let i=0;i<9;i++){
      const a=i*2.3999,k=i/8,sin=Math.sin(a),cos=Math.cos(a);
      const elbow=new V((.36-.23*k)*sin,2.026+k*.715,treeZ+(.39-.27*k)*cos);
      const stem=new V(elbow.x+sin*(.59-.47*k),2.211+k*1.92,elbow.z+cos*(.64-.52*k));
      branch(fork,elbow,.041+k*.028);branch(elbow,stem,.036+k*.016);
      for(let j=0;j<5;j++){
        const b=a+(j-2)*.556,l=.686+rand()*.27-k*.22;
        const end=new V(stem.x+Math.sin(b)*l,stem.y+.178+.367*rand(),stem.z+Math.cos(b)*l);
        branch(stem,end,.021);
        const n=low?4:7;
        for(let f=0;f<n;f++){
          const theta=b+(f-n*.5)*.411;
          const tip=new V(end.x+.273*Math.sin(theta),end.y+rand()*.285-.09,end.z+.273*Math.cos(theta));
          branch(end,tip,.0086);
          for(let v=0;v<6;v++)leaf(tip,v*2.4+theta,.45+rand()*1.77,.173+rand()*.17,.166+rand()*.137,.21+k*.095);
        }
      }
    }
    for(let i=0;i<(low?33:52);i++){
      const a=i*2.3999,r=.29+Math.sqrt(rand())*.8;
      const p=new V(Math.sin(a)*r,.711,treeZ+Math.cos(a)*r);
      if(Math.abs(p.x)<.95)p.z=Math.min(p.z,treeZ+.61);
      for(let j=0;j<10;j++)leaf(p,j*2.4+a,.18+j*.144,.34+(1.33-r)*.553+rand()*.173,.213+rand()*.205,.21);
    }
    leaves.count=count;leaves.castShadow=!low;leaves.receiveShadow=!low;
    leaves.computeBoundingSphere();scene.add(leaves);
    // A pair of offset brass pendant rings near the roof lantern.
    const lit=mat(0xfff5ce,.35,{emissive:0xffd27b,emissiveIntensity:1.81});
    for(const [r,y] of [[2.61,4.117],[2.93,4.69]]){
      for(const [rad,dy,m] of [[.045,.05,brass],[.032,0,lit]]){
        const tube=new T.TorusGeometry(r,rad,7,low?68:96);
        c.add(new T.Mesh(tube,m),0,y+dy,treeZ,{rx:pi/2,cast:false});
      }
      for(let i=0;i<6;i++){
        const a=i*pi/3;
        box(.012,5.55-y,.012,slate,Math.sin(a)*r,(5.55+y)/2,treeZ+Math.cos(a)*r,no);
      }
    }
    const garden=c.visitData.garden||(c.visitData.garden={lights:true,studied:false,recorded:false});
    function setLights(on){
      garden.lights=on;
      warm.intensity=on?12:0;lit.emissiveIntensity=on?1.81:0;
      lit.color.setHex(on?0xfff5ce:0x928570);
    }
    setLights(garden.lights);
    spot({id:"lamps",x:-3.495,z:2.389,r:.84,n:L("펜던트 조명 조절","Toggle pendant lights"),fn(){
      setLights(!garden.lights);
      return garden.lights?L("나무 위에 둥근 조명이 켜졌어요.","The rings above the tree are glowing."):L("둥근 조명을 껐어요.","The rings are off.");
    }});
    // Study tables with soft upholstered seats, brushed metal fittings and stationery.
    const hues=[fern,mint,clay];
    for(const s of sides){
      const x=5.11*s;
      solid(x-1.387,x+1.387,-2.437,2.437);
      box(1.611,.093,4.859,oak,x,.751,0);
      box(1.548,.092,4.768,walnut,x,.674,0);
      box(.196,.063,4.445,brass,x,.812,0,no);
      for(const k of sides){
        for(const d of sides)box(.092,.679,.111,slate,x+k*.663,.341,d*2.218);
        for(const [j,z] of [-1.6,0,1.6].entries()){
          const u=x+k*1.119,m=hues[(j+(s===k?1:0))%3];
          box(.46,.092,.495,m,u,.445,z);
          box(.064,.305,.487,m,u+k*.224,.8,z,{rz:-k*.092});
          for(const a of sides)for(const b of sides)box(.034,.41,.034,walnut,u+a*.167,.209,z+b*.196,no);
          for(const a of sides)box(.036,.245,.04,walnut,u+k*.195,.557,z+a*.173,no);
          box(.196,.008,.137,slate,x,.849,z+.13,no);
          for(const a of sides)box(.052,.008,.062,ivory,x+a*.042,.858,z+.13,no);
          if(k===-1&&s===1&&j===2)continue;
          if(j===0||k===s){
            const book=c.group(x+k*.487,.799,z+.038,k*pi/2+rand()*.256);
            box(.197,.049,.273,m,0,.026,0,{to:book});
            box(.19,.039,.264,paper,.007,.026,0,{to:book});
            box(.111,.002,.048,brass,0,.052,-.063,{to:book,cast:false});
            box(.027,.053,.256,clay,-.067,.028,0,{to:book,cast:false});
          }
          if(j!==1){
            cyl(.042,.033,.122,ivory,x+k*.266,.862,z+.322);
            cyl(.038,.037,.003,walnut,x+k*.266,.925,z+.322,no);
            cyl(.039,.037,.058,fern,x+k*.266,.857,z+.322,no);
          }
        }
      }
      for(const z of [-1.6,0,1.6]){
        cyl(.009,.009,2.8,slate,x,4.145,z,no);
        cyl(.06,.06,.198,brass,x,2.701,z,no);
        cyl(.113,.271,.242,fern,x,2.514,z);
        cyl(.257,.257,.015,lit,x,2.39,z,no);
      }
      // Window-facing discussion bench and low relief wall slats.
      const back=s*4.632;
      solid(back-2.36,back+2.36,5.781,6.8);
      box(4.728,.393,.775,walnut,back,.202,6.225);
      box(4.726,.119,.787,mint,back,.448,6.225);
      for(let j=-2;j<=2;j++)box(.907,.577,.129,fern,back+j*.937,.802,6.491,{rx:.05});
      for(let j=-15;j<=15;j++)box(.066,2.561,.07,walnut,back+j*.147,2.414,6.553,no);
      box(4.676,.054,.11,strip,back,3.587,6.501,no);
    }
    box(.173,.127,.115,slate,-4.271,.851,2.236,no);
    box(.087,.036,.059,lit,-4.271,.927,2.236,no);

    // A short field exercise. The drawing appears only after inspecting
    // the tree. Repaint the existing paper map rather than swapping meshes.
    function write(g,w,h){
      g.fillStyle="#fff6dc";g.fillRect(0,0,w,h);
      g.fillStyle="#b0a07830";for(let i=0;i<14;i++)g.fillRect(15,86+i*31,w-30,1.8);
      g.fillStyle="#426450";g.font="bold 36px serif";
      g.fillText(en?"Field notes":L("식물 관찰 기록","Field notes"),25,58,279);
      g.font="bold 24px sans-serif";g.fillStyle="#9c6533";
      g.fillText("KWANJEONG   /   02",386,55);
      g.font="26px sans-serif";g.fillStyle="#303e35";
      const lines=garden.recorded?
        (en?["Glossy oval leaf","Clear central vein","Smooth edge"]:
          [L("윤기 나는 타원형 잎","Glossy oval leaf"),L("선명한 가운데 잎맥","Clear central vein"),L("매끈한 잎 가장자리","Smooth edge")]):
        (en?["Shape","Veins","Margin"]:[L("잎 모양","Shape"),L("잎맥","Veins"),L("잎 가장자리","Margin")]);
      for(let j=0;j<lines.length;j++)g.fillText(lines[j],29,137+j*93,259);
      g.fillStyle="#45331a24";g.fillRect(316,0,12,h);
      g.fillStyle="#3f734b";g.font="bold 23px sans-serif";
      g.fillText("No. 062-1",24,460);
      if(!garden.recorded)return;
      g.save();g.translate(421,404);g.rotate(.38);
      g.fillStyle="#57854d";g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(-119,-61,-93,-194,0,-292);
      g.bezierCurveTo(93,-194,119,-61,0,0);g.fill();
      g.strokeStyle="#d0d987";g.lineWidth=4;g.beginPath();g.moveTo(0,31);g.lineTo(0,-281);
      for(const k of sides)for(let i=0;i<7;i++){
        const y=-32-28*i;g.moveTo(0,y);g.lineTo(k*(47+24*Math.sin(i*.66)),y-44);
      }
      g.stroke();g.restore();
    }
    const notes=tex(640,512,write);
    const book=c.group(4.59,.8,1.738,-.896);
    box(.467,.032,.361,fern,0,.018,0,{to:book});
    box(.449,.023,.348,paper,0,.036,0,{to:book});
    panel(.443,.342,basic(0xffffff,notes),0,.048,0,{rx:-pi/2,to:book});
    box(.016,.013,.173,slate,.241,.012,.01,{to:book,ry:-.201});
    box(.017,.016,.039,brass,.224,.013,.098,{to:book,ry:-.201});
    spot({id:"leaves",x:0,z:1.017,r:.862,n:L("나뭇잎 관찰하기","Examine the leaves"),fn(){
      garden.studied=true;
      return L("타원형 잎의 가장자리가 매끈하고 가운데 잎맥이 또렷해요. 오른쪽 책상에 기록해 보세요.",
        "Smooth oval leaves with a clear central vein. Record the finding at the desk on the right.");
    }});
    spot({id:"notebook",x:3.549,z:1.91,r:.947,n:L("식물 노트 작성하기","Complete the journal"),fn(){
      if(!garden.studied)return L("정원 한가운데에 있는 나무부터 살펴보세요.","First inspect the tree in the centre of the garden.");
      if(!garden.recorded){
        garden.recorded=true;const canvas=notes.image;
        write(canvas.getContext("2d"),canvas.width,canvas.height);notes.needsUpdate=true;
      }
      Rooms.setCam("journal");
      return L("관찰한 잎의 모양과 잎맥을 노트에 그려 넣었어요.","You sketched the leaf and its veins in the field journal.");
    }});
    c.host({key:"study-garden",role:"grad",top:"#b68d4e",x:-2.664,z:-3.167,dir:.53,
      name:L("식물을 관찰하는 학생과 대화","Talk to the botany student"),
      lines:[L("가장자리랑 잎맥을 먼저 봐. 오른쪽 책상에 내 노트를 펴 뒀어.","Start at the edges and veins. My notebook is open on the right desk."),
        L("조용한 자리가 필요하면 창가 끝 엘리베이터로 8층에 올라가 봐.","For a quiet seat, take the lift beside the windows to the eighth floor.")]});
    solid(-2.831,-2.497,-3.316,-3.018);
  }
});
})();

/* Student Center (63). A playable interpretation of the cafeteria, not a surveyed plan.
   The meal and dishes live only for the duration of the visit. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit)return;
const {L}=PlayKit;
const en=()=>window.I18N?.lang==="en";
Rooms.register("gw-dining",{
  n:L("학생회관 식당","Student Center Cafeteria"),icon:"🍚",dong:"63",floor:1,
  sub:L("왼쪽 배식대에서 식판을 먼저 받아요","Pick up a tray at the left counter"),
  enter:L("학관 식당 들어가기","Enter the cafeteria"),
  batch:true,first:true,pitch:.06,bounds:{x0:-9,x1:9,z0:-6.5,z1:6.5},h:4.2,
  spawn:{x:0,z:4.72,yaw:0,cam:0},
  cams:[
    {id:"hall",n:L("식당 전경","Dining hall"),pos:[-8.4,2.6,5.6],look:[.2,1.2,-2.6]},
    {id:"menu",n:L("오늘의 메뉴","Lunch menu"),pos:[-.85,1.63,-2.9],look:[-1.59,1.04,-4.24]},
    {id:"seat",n:L("내 자리","My seat"),pos:[1.65,1.4,1],look:[2.28,.82,0]}
  ],build
});
function build(c){
  const {TH,scene,low,box:B,cyl:C,panel:P,mat:M}=c,pi=Math.PI;
  let seed=6331;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const unlit=(map,color=0xffffff)=>new TH.MeshBasicMaterial({map,color,toneMapped:false});
  const oak=c.tex(384,256,(g,w,h)=>{
    g.fillStyle="#d4965e";g.fillRect(0,0,w,h);
    for(let i=0;i<3900;i++){
      g.fillStyle=i%3?"rgba(70,36,18,.08)":"rgba(255,232,179,.21)";
      g.fillRect(rand()*w-45,rand()*h,rand()*113,.25+rand());
    }
  });
  const tableTop=M(0xffffff,.46,{map:c.tex(512,224,(g,w,h)=>{
    g.drawImage(oak.image,0,0,w,h);
    const shadow=(x,z,sx,sz,d)=>{
      g.save();g.translate(w*(.5+x/2.32),h*(.5+z/1.01));g.scale(sx,sz);
      const r=g.createRadialGradient(0,0,0,0,0,1);
      r.addColorStop(0,"rgba(25,14,6,"+d+")");r.addColorStop(1,"rgba(25,14,6,0)");
      g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
    };
    shadow(.5,.01,55,34,.87);shadow(.253,0,22,20,.81);
    shadow(0,-.62,270,72,.48);shadow(0,.62,270,72,.48);
  })});
  const wood=M(0xffffff,.42,{map:oak}),ink=M(0x203034,.54),cream=M(0xf6edd8,.63),tile=M(0x326459,.32);
  const metal=M(0xb9c2bf,.37,{metalness:.3}),ceramic=M(0xfaf7ee,.18),clay=M(0xb85530,.49);
  const lit=M(0xffebbc,.6,{emissive:0xffdea4,emissiveIntensity:2.8});
  const tables=[-6.45,-2.65,2.65,6.45],rows=[0,3.58];
  const floor=c.tex(1024,768,(g,w,h)=>{
    g.scale(w/18,h/13);g.translate(9,6.5);
    g.fillStyle="#80796c";g.fillRect(-9,-6.5,18,13);
    for(let i=-12;i<12;i++)for(let j=-9;j<9;j++){
      g.fillStyle="hsl(38,17%,"+(70+rand()*5)+"%)";g.fillRect(i*.75,j*.75,.744,.744);
    }
    for(let i=0;i<26500;i++){
      g.fillStyle=i%2?"#38282029":"#ffffff55";g.fillRect(rand()*18-9,rand()*13-6.5,.03,.02);
    }
    // Oblique afternoon light and window mullions. Baked into the terrazzo.
    const sun=g.createLinearGradient(-9,0,-.8,0);sun.addColorStop(0,"#ffefbace");sun.addColorStop(1,"#fff4c08c");
    g.fillStyle=sun;
    for(let i=-6;i<=4;i+=2){
      g.beginPath();g.moveTo(-9,i);g.lineTo(-1,i+2);g.lineTo(-1,i+3.86);g.lineTo(-9,i+1.86);g.fill();
    }
    function shade(x,z,w,d,a){
      g.save();g.translate(x,z);g.scale(w,d);
      const grad=g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,"rgba(43,28,18,"+a+")");grad.addColorStop(1,"rgba(43,28,18,0)");
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(const x of tables)for(const z of rows){
      shade(x,z,2.3,1.7,.64);
      for(const a of [-1,1])for(const b of [-1,1]){
        shade(x+a*.55,z+b*.72,.57,.67,.5);
        for(const u of [-1,1])for(const v of [-1,1])shade(x+a*.55+u*.19,z+b*.18+b*.54+v*.18,.105,.1,.82);
        shade(x+a*.95,z+b*.31,.16,.14,.78);
      }
    }
    shade(0,-4.2,10,1.25,.72);
    for(const x of [-7.68,7.68])shade(x,-3.41,.67,.58,.87);
    for(let i=0;i<10;i++)shade(-6.2+i*1.38,-4.06,1.5,.74,.49);
    for(const x of [-9,9])shade(x,0,1.25,13,.53);
    shade(0,6.55,19,.62,.57);
  });
  const wall=c.tex(384,384,(g,w,h)=>{
    g.fillStyle="#566961";g.fillRect(0,0,w,h);
    for(let i=0;i<6;i++)for(let j=0;j<12;j++){
      g.fillStyle="hsl(165,26%,"+(30+rand()*10)+"%)";g.fillRect(i*64+1,j*32+1,62,30);
      g.fillStyle="#ffffff29";g.fillRect(i*64+1,j*32+1,62,1.8);
    }
  },11,2.6);
  c.shell({floor:M(0xffffff,.64,{map:floor}),wall:cream,ceil:0xe6dfcd,lights:[],amb:1.38,sky:0xfffafa,ground:0xe6c6ac});
  const sunlight=new TH.DirectionalLight(0xffefdb,1.85);sunlight.position.set(-6,7,3);
  if(!low){
    sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
    Object.assign(sunlight.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:26});
    sunlight.shadow.normalBias=.018;sunlight.shadow.bias=-.00045;
  }
  scene.add(sunlight);
  for(const x of [-3.36,3.36]){
    const down=new TH.PointLight(0xffd298,8,5,1.83);
    down.position.set(x,2.4,-4.96);scene.add(down);
  }
  const fill=new TH.DirectionalLight(0xd2ebff,.56);fill.position.set(6,3,-1);scene.add(fill);
  P(18,4.2,M(0xffffff,.33,{map:wall}),0,2.1,-6.48);
  // A continuous ribbon window. Leave the painted skyline visible while trees decode.
  const sky=c.tex(512,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#81c0f1");grad.addColorStop(.65,"#f7fdff");grad.addColorStop(1,"#b8ca99");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle="#adc1bb";for(let i=0;i<512;i++)g.fillRect(i,100+18*Math.sin(i*.034)+rand()*5,1,120);
    for(let i=0;i<5;i++){
      const y=118+rand()*40;g.fillStyle="#f2e8da";g.fillRect(i*101,y,94,100);
      for(let j=0;j<4;j++){g.fillStyle="#899eae";g.fillRect(i*101+3,y+6+j*16,88,9);}
    }
  });
  P(13,3.38,unlit(sky),-8.969,2.04,0,{ry:pi/2});
  const crowns=c.group(0,0,0);crowns.userData.live=true;crowns.visible=false;
  const trees=new TH.TextureLoader().load("tex/gate-zelkova.webp",()=>{crowns.visible=true;});trees.colorSpace=TH.SRGBColorSpace;
  const leaves=unlit(trees,0xebf4de);leaves.alphaTest=.44;
  for(const z of [-4.9,-1.7,1.45,4.8])P(3.3,3.25,leaves,-8.925,1.995,z,{ry:pi/2,to:crowns});
  const pane=M(0xdcedfa,.17,{transparent:true,opacity:.175,depthWrite:false});
  P(13,3.38,pane,-8.90,2.04,0,{ry:pi/2});
  for(let z=-6;z<=6;z+=2)B(.17,3.65,.073,ink,-8.81,2,z,{cast:false});
  for(const y of [.32,2.93,3.72])B(.17,.09,13,ink,-8.81,y,0,{cast:false});
  B(.38,.09,13,wood,-8.78,.29,0,{cast:false});
  for(const z of [-4.94,-1.48,1.79,5.24]){
    B(18,.27,.32,cream,0,4.03,z,{cast:false});
    B(16,.035,.06,lit,0,3.883,z,{cast:false});
  }
  // Bent plywood seats. All 32 chairs share two profiles.
  function rounded(w,h,d,r){
    const a=w*.5,b=h*.5,s=new TH.Shape();
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    const geo=new TH.ExtrudeGeometry(s,{depth:d,curveSegments:low?2:3,
      bevelEnabled:!low,bevelThickness:.006,bevelSize:.006,bevelSegments:1});
    geo.clearGroups();geo.translate(0,0,-d*.5);return geo;
  }
  const seatGeo=rounded(.45,.445,.04,.063),backGeo=rounded(.45,.22,.029,.055);
  // Separate pools of light above each table.
  for(const x of tables)for(const z of rows){
    C(.011,.011,1.39,ink,x,3.5,z,{cast:false});
    C(.098,.098,.055,ink,x,4.171,z,{cast:false});
    C(.056,.056,.12,metal,x,2.855,z,{cast:false});
    C(.353,.357,.024,ink,x,2.569,z,{cast:false,seg:24});
    C(.115,.355,.25,x<0?tile:clay,x,2.69,z,{cast:false,seg:24});
    C(.34,.34,.015,lit,x,2.551,z,{cast:false,seg:24});
    B(2.32,.073,1.01,wood,x,.742,z);
    P(2.319,1.009,tableTop,x,.779,z,{rx:-pi/2});
    B(2.22,.055,.87,ink,x,.677,z);
    for(const a of [-1,1])for(const b of [-1,1]){
      B(.068,.66,.068,ink,x+a*.95,.33,z+b*.31);
      const X=x+a*.55,Z=z+b*.72;
      const back=(x<0?tile:clay);
      c.add(new TH.Mesh(seatGeo,back),X,.447,Z,{rx:-pi/2});
      c.add(new TH.Mesh(backGeo,back),X,.78,Z+b*.235,{rx:b*.125});
      for(const u of [-1,1])for(const v of [-1,1]){
        B(.034,.43,.034,ink,X+u*.19,.215,Z+v*.18,{rz:u*.05});
        if(v===b)B(.029,.355,.029,ink,X+u*.19,.60,Z+v*.192,{rx:b*.12});
      }
    }
    B(.26,.13,.145,cream,x+.5,.844,z);
    B(.145,.038,.021,ceramic,x+.5,.926,z,{rz:.08});
    C(.042,.038,.113,metal,x+.255,.837,z);
    C(.034,.034,.004,ink,x+.255,.895,z);
    c.solid(x-1.16,x+1.16,z-1.01,z+1.01);
  }
  // Service line, tile backsplash, pass-through, rail, inset counter and queue signs.
  B(13.34,.88,1.1,wood,0,.44,-4.44);
  B(13.55,.095,1.2,cream,0,.925,-4.44);
  B(13.37,.11,.06,ink,0,.062,-3.875);
  for(let i=-37;i<=37;i++)B(.045,.74,.05,wood,i*.177,.49,-3.87);
  B(13.26,.025,.045,lit,0,.855,-3.846);
  B(13.36,.8,.6,metal,0,.4,-6.1);
  B(13.45,.085,.67,cream,0,.84,-6.1);
  B(13.82,.79,1.77,tile,0,2.99,-4.94);
  B(13.88,.078,1.79,wood,0,2.565,-4.94);
  B(13.6,.038,.07,lit,0,2.507,-4.12);
  for(const x of [-6.73,-3.38,0,3.38,6.73]){
    B(.105,2.56,.105,ink,x,1.28,-4.24);
    B(.18,4.2,.5,wood,x,2.1,-5.42);
  }
  c.solid(-9,9,-6.5,-3.84);
  c.host({key:"cafeteria",role:"staff",top:"#ece3ce",x:-4.46,z:-5.37,dir:.11,tx:-4.1,tz:-3.5,
    name:L("배식대에 물어보기","Ask the cafeteria staff"),
    lines:[L("식판은 1번에 있어요. 비빔밥과 김밥 중에 골라 주세요.","Grab a tray at counter 1, then choose bibimbap or gimbap."),
      L("오늘은 63번 자리가 비었어요. 다 드시면 오른쪽 끝에 반납해 주세요.","Table 63 is free today. Please return your tray at the far right.")]});
  const stations=[-5.05,-1.68,1.68,5.05];
  const names=[L("식판 받기","Trays"),L("비빔밥","Bibimbap"),L("김밥","Gimbap"),L("식기 반납","Tray return")];
  const labels=["TRAYS","BIBIMBAP","GIMBAP","TRAY RETURN"];
  for(const [i,x] of stations.entries()){
    const map=c.tex(512,112,g=>{
      g.fillStyle="#133f39";g.fillRect(0,0,512,112);g.fillStyle="#f8b961";g.font="bold 64px sans-serif";g.fillText("0"+(i+1),26,78);
      g.fillRect(130,21,2,70);g.fillStyle="#fff4e0";g.font="bold 46px sans-serif";g.fillText(en()?labels[i]:names[i],158,63,345);
      g.font="bold 19px sans-serif";g.fillStyle="#dfdfc6";g.fillText(en()?"GWANAK    /    63":labels[i],161,92);
    });
    P(3.22,.70,unlit(map),x,3,-4.045);
    B(1.84,.115,.48,metal,x,1.98,-5.94);
    for(let i=-2;i<=2;i++){
      C(.14,.1,.17,ceramic,x+i*.325,2.12,-5.91);
      C(.112,.092,.17,metal,x+i*.325,.98,-6.08);
    }
  }
  for(const x of [-1.68,1.68]){
    for(let i=-2;i<=2;i++){
      B(.5,.065,.54,metal,x+i*.575,1,-4.64);
      B(.468,.018,.505,[tile,clay,cream,clay,tile][i+2],x+i*.575,1.038,-4.64);
    }
    B(3.02,.04,.51,metal,x,1.575,-4.64);
    B(2.96,.036,.05,lit,x,1.553,-4.45);
    for(const d of [-1,1])B(.052,.63,.054,metal,x+d*1.45,1.27,-4.47);
    P(2.88,.43,pane,x,1.338,-4.36,{rx:.11});
  }
  const tray=M(0x4b6460,.34),black=M(0x20271b,.24),egg=M(0xffad20,.3),green=M(0x609b3e,.44),red=M(0xcf4627,.34);
  for(const x of [-5.5,-4.76,5.05])for(let i=0;i<7;i++)B(.57,.026,.355,tray,x,1+.032*i,-4.23);
  for(const x of [-4.1,4.1]){
    C(.104,.09,.23,metal,x,1.09,-4.16);
    for(let n=0;n<12;n++)C(.007,.007,.29,wood,x+.065*Math.cos(n),1.23,-4.16+.065*Math.sin(n),{rz:.12*Math.cos(n)});
  }
  const creamRice=M(0xfaf0dd,.84);
  function meal(x,y,z,choice){
    const group=c.group(x,y,z),o={to:group,seg:18};
    B(.57,.015,.012,tray,0,.018,-.17,o);
    B(.57,.015,.012,tray,0,.018,.17,o);
    for(const i of [-1,1])B(.011,.017,.35,tray,.281*i,.019,0,o);
    B(.57,.022,.355,tray,0,0,0,o);
    C(.141,.107,.069,ceramic,-.073,.043,.011,o);
    if(!choice){
      C(.124,.125,.023,creamRice,-.073,.079,.011,o);
      for(let i=0;i<30;i++){
        const t=2*pi*i/30;
        B(.05+rand()*.025,.014,.015,[red,green,egg,black,green,red][Math.floor(i/5)],-.073+Math.cos(t)*.085,.098+rand()*.007,.011+Math.sin(t)*.085,{to:group,ry:-t+rand()*.36});
      }
      C(.061,.066,.014,ceramic,-.073,.109,.011,o);
      C(.028,.03,.019,egg,-.074,.124,.011,o);
    }else{
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const X=-.073+i*.065,Z=.011+j*.065;
        C(.032,.032,.04,black,X,.095,Z,o);
        C(.028,.028,.003,creamRice,X,.116,Z,o);
        C(.016,.016,.003,i===1?green:egg,X,.118,Z,o);
        B(.011,.003,.013,red,X+.006,.12,Z,o);
      }
    }
    for(const j of [-1,1]){
      C(.071,.053,.065,cream,.161,.044,j*.079,o);
      C(.063,.06,.008,j>0?clay:red,.161,.075,j*.079,o);
    }
    for(let i=0;i<17;i++)B(.014,.009,.012,[creamRice,green,black][i%3],.122+rand()*.076,.08,.046+rand()*.065,{to:group,ry:i});
    for(let i=0;i<10;i++)B(.023,.015,.016,[egg,red,clay][i%3],.126+rand()*.068,.08,-.115+rand()*.067,{to:group,ry:i});
    for(const i of [0,1])B(.007,.009,.23,metal,.247+i*.014,.018,0,o);
    return group;
  }

  // A complete serving is a single draw even while visibility changes.
  const dishMat=M(0xffffff,.49,{vertexColors:true});
  function combine(g){
    const positions=[],colors=[],normals=[],indices=[];
    g.children.forEach(m=>{
      m.updateMatrix();
      const geom=m.geometry.clone().applyMatrix4(m.matrix),p=geom.attributes.position,n=geom.attributes.normal;
      const start=positions.length/3,rgb=m.material.color;
      for(const index of geom.index.array)indices.push(start+index);
      for(let i=0;i<p.count;i++){
        positions.push(p.getX(i),p.getY(i),p.getZ(i));
        normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(rgb.r,rgb.g,rgb.b);
      }
      geom.dispose();
    });
    g.clear();
    const geo=new TH.BufferGeometry();
    for(const [name,data] of [["position",positions],["normal",normals],["color",colors]])
      geo.setAttribute(name,new TH.Float32BufferAttribute(data,3));
    geo.setIndex(indices);
    c.add(new TH.Mesh(geo,dishMat),0,0,0,{to:g});
    return g;
  }
  combine(meal(-1.68,.987,-4.084,0));combine(meal(1.68,.987,-4.084,1));
  const courses=[combine(meal(2.18,.795,0,0)),combine(meal(2.18,.795,0,1))];
  for(const group of courses){group.userData.live=true;group.visible=false;}
  // A backlit cartouche above the kitchen. Printed panels repeat the same mountain line.
  const mast=c.tex(512,96,g=>{
    g.fillStyle="#133f39";g.fillRect(0,0,512,96);
    g.font="900 71px sans-serif";g.fillStyle="#ffbc61";g.fillText("63",20,75);
    g.fillStyle="#fff4dd";g.font="bold 47px sans-serif";g.fillText(en()?"STUDENT CENTER":L("학생회관 식당","Student Center Cafeteria"),135,67,352);
  });
  B(4.74,.85,.15,wood,0,3.79,-4.09);
  P(4.6,.782,unlit(mast),0,3.79,-4);
  const mural=c.tex(512,256,(g,w,h)=>{
    g.fillStyle="#efd7ae";g.fillRect(0,0,w,h);g.fillStyle="#df6c39";
    g.beginPath();g.arc(156,94,61,0,pi*2);g.fill();
    ["#e3a766","#439180","#24665d","#103c37"].forEach((col,j)=>{
      g.fillStyle=col;g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i+=4)g.lineTo(i,113+34*j+Math.sin(i*.02+j*3.3)*33+Math.cos(i*.039+j)*14+rand()*3);
      g.lineTo(w,h);g.closePath();g.fill();
    });
    g.fillStyle="#fff5db";g.font="bold 22px sans-serif";g.fillText("G W A N A K     /     6 3",25,228);
  });
  const print=unlit(mural);
  for(const side of [-1,1]){
    B(4.61,2.34,.13,wood,side*5.4,2.2,6.396);
    P(4.48,2.18,print,side*5.4,2.2,6.315,{ry:pi});
    B(1.3,2.52,.10,tile,side*.66,1.26,6.419);
    B(1.15,1.66,.055,ink,side*.66,1.506,6.346);
    B(1.05,1.56,.05,metal,side*.66,1.51,6.307);
    B(.034,.47,.09,lit,side*.189,1.14,6.207);
    for(let n=0;n<11;n++)B(.066,4.17,.097,wood,side*(1.405+.12*n),2.1,6.415);
    B(9,.115,.066,ink,side*4.5,.058,6.41);
  }
  const out=c.tex(256,64,g=>{
    g.fillStyle="#176559";g.fillRect(0,0,256,64);g.fillStyle="#fffbef";g.font="700 37px sans-serif";g.fillText("↓    E X I T",24,46);
  });
  P(1.06,.27,unlit(out),0,2.82,6.406,{ry:pi});
  c.spot({id:"exit",x:0,z:6.28,r:.57,n:L("밖으로 나가기","Go outside"),fn:()=>{Rooms.close();return false;}});
  // Oak dado, a continuous upholstered bench, hanging prints and large planters.
  B(.13,1.37,13,wood,8.91,.685,0);
  B(.6,.44,8.77,tile,8.615,.22,1.06);
  B(.13,.6,8.77,tile,8.8,.697,1.06);
  c.solid(8.31,9,-3.32,5.45);
  for(const z of [-1.97,2.99]){
    B(.145,2.17,4.24,wood,8.905,2.655,z);
    P(4.05,2,print,8.813,2.655,z,{ry:-pi/2});
  }
  // Palm fronds share the same folded blade. Silhouette stays detailed on phones.
  const blade=new TH.BufferGeometry();
  blade.setAttribute("position",new TH.Float32BufferAttribute([0,0,0,-.087,.44,.17,0,.55,.17,.087,.44,.17,0,.65,.64],3));
  blade.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);blade.computeVertexNormals();
  const plant=M(0x386b35,.67,{side:TH.DoubleSide});
  for(const x of [-7.68,7.68]){
    C(.36,.265,.65,clay,x,.325,-3.41);
    C(.327,.327,.04,ink,x,.65,-3.41);
    for(let i=0;i<(low?12:20);i++){
      const leaf=new TH.Mesh(blade,plant);
      leaf.scale.setScalar(.7+rand()*.58);leaf.rotation.order="YXZ";
      c.add(leaf,x,.635,-3.41,{ry:i*2.41,rx:rand()*.99-.68,cast:false});
    }
    c.solid(x-.36,x+.36,-3.78,-3.05);
  }
  // The table number marks the player's seat. The selected meal and empty dishes
  // switch in place. The action chain is repeatable but never pays out currency.
  const reserved=c.tex(192,96,g=>{
    g.fillStyle="#e99e3f";g.fillRect(0,0,192,96);
    g.fillStyle="#152e2a";g.font="bold 72px sans-serif";g.fillText("63",45,75);
  });
  const badge=unlit(reserved);
  for(const [x,z,ry] of [[1.479,0,-pi/2],[2.11,-.51,pi]]){
    P(.41,.21,badge,x,.683,z,{ry});
  }
  const empty=c.group(2.18,.795,0);empty.visible=false;empty.userData.live=true;
  B(.57,.022,.355,tray,0,0,0,{to:empty});
  C(.14,.107,.069,ceramic,-.073,.043,.011,{to:empty});
  C(.117,.117,.01,cream,-.073,.078,.011,{to:empty});
  let held=false,choice=-1,done=false;
  const reminder=()=>done?L("오른쪽 04번에 식판을 반납해요","Return the dishes at counter 04 on the right"):
    choice>=0?L("가운데 통로 오른쪽 63번 자리에 음식이 나왔어요","Your meal is ready at table 63 on the right of the center aisle"):
    held?L("02번 비빔밥이나 03번 김밥을 골라요","Choose bibimbap at 02 or gimbap at 03"):
    L("왼쪽 01번에서 먼저 식판을 받아요","Get a tray from counter 01 on the left");
  for(const [i,x] of stations.entries())c.spot({id:["tray","bibimbap","gimbap","return"][i],x,z:-3.49,r:1.19,n:names[i],fn(){
    if(i===0)held=true;
    if((i===1||i===2)&&held&&choice===-1){
      choice=i-1;courses[choice].visible=true;
    }
    if(i===3&&done){
      held=false;choice=-1;done=false;empty.visible=false;
      return L("잘 먹었습니다! 식판은 반납대에 포개 두었어요.","All done! You stacked your tray at the return station.");
    }
    return reminder();
  }});
  c.spot({id:"eat",x:1.22,z:0,r:.95,n:L("63번 자리에서 식사하기","Eat at table 63"),fn(){
    if(choice<0||done)return reminder();
    courses[choice].visible=false;empty.visible=true;done=true;
    return choice===0?L("고추장에 비빈 따뜻한 밥 한 그릇을 비웠어요. 04번에 식판을 반납해요.","You finished a warm bowl of bibimbap. Return your tray at 04."):
      L("김밥과 따뜻한 국물로 한 끼를 마쳤어요. 04번에 식판을 반납해요.","Gimbap and hot soup hit the spot. Return your tray at 04.");
  }});
}
})();

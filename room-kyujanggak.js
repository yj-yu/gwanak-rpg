/* Kyujanggak, 103. A visitor gallery imagined for the game. The panorama and
   folio illustrations are original. No manuscript scans or archival facsimiles. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-kyujanggak"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
const tall=window.innerWidth/window.innerHeight<.86;
Rooms.register("gw-kyujanggak",{
  dong:"103",batch:true,first:true,icon:"📜",
  n:L("규장각 고서 전시실","Kyujanggak Book Gallery"),
  sub:L("가운데 책상에서 그림책을 펼쳐 보세요","Explore the illustrated book at the central desk"),
  bounds:{x0:-7,x1:7,z0:-7,z1:7},h:5.2,spawn:{x:0,z:5.1,cam:0,pitch:-.063},
  cams:[
    {id:"book",n:L("그림책","Folio"),pos:tall?[0,3.3,-1.11]:[0,2.26,-1.62],look:[0,1.22,-2.2]},
    {id:"art",n:L("산수 병풍","Landscape"),pos:tall?[0,2.35,3.75]:[0,2.23,-1.79],look:[0,2.12,-6.43]},
    {id:"gallery",n:L("전시실 전경","Overview"),pos:[5.83,3.36,5.42],look:[-.91,1.59,-1.51]},
    {id:"turn",n:L("책장 넘기기","Turn page"),use:"folio"}
  ],
  build(c){
    const {TH:T,scene,mat,tex,box:B,cyl:C,panel:P,solid,spot}=c;
    const en=window.I18N?.lang==="en";
    const basic=(map,color=0xffffff)=>new T.MeshBasicMaterial({map,color,toneMapped:false});
    const beam=(w,h,d,m,x,y,z,ry=0)=>B(w,h,d,m,x,y,z,{cast:false,ry});
    const circle=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();};
    const sequence=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    const random=sequence(103);
    const dark=mat(0x271d18,.6),bronze=mat(0xb48647,.34,{metalness:.32}),
      gold=mat(0xe3b460,.42),red=mat(0x8d3324),green=mat(0x296258),indigo=mat(0x283843),
      tea=mat(0xc89742),ivory=mat(0xf0dcb0),paper=mat(0xffeac1),ink=mat(0x171a1c);
    const grain=tex(512,128,(g,w,h)=>{
      g.fillStyle="#ac6c45";g.fillRect(0,0,w,h);
      for(let k=0;k<950;k++){
        const y=random()*h,x=random()*w-95;
        g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+40,y-4*random(),x+72,y+3*random(),x+164,y);
        g.strokeStyle=k%2?"#38130f2e":"#ffcf863d";g.lineWidth=.1+random();g.stroke();
      }
    });
    const timber=mat(0xeaceb2,.59,{map:grain}),walnut=mat(0x977463,.52,{map:grain});
    const floor=tex(c.low?640:1024,c.low?640:1024,(g,w,h)=>{
      g.scale(w/14,h/14);g.translate(7,7);
      g.fillStyle="#291710";g.fillRect(-7,-7,14,14);
      for(let k=-28;k<28;k++)for(let j=-4;j<=3;j++){
        const x=k*.25,z=j*2+(k%3)*.47;
        g.fillStyle="hsl("+(23+random()*7)+",39%,"+(37+random()*11)+"%)";g.fillRect(x,z,.245,1.99);
        for(let n=0;n<10;n++){g.fillStyle="#3a180f22";g.fillRect(x+.241*random(),z,.007,.65+random());}
      }
      const pool=(x,z,a,b,col)=>{
        g.save();g.translate(x,z);g.scale(a,b);
        const f=g.createRadialGradient(0,0,.15,0,0,1);f.addColorStop(0,col);f.addColorStop(1,"transparent");
        g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
      };
      g.fillStyle="#4d3230";g.fillRect(-1.12,-3.26,2.24,10.26);
      for(let j=0;j<17000;j++){
        g.fillStyle=j%2?"#ce9a6530":"#25110946";
        g.fillRect(random()*2.2-1.1,-3.24+10.24*random(),.021,.035);
      }
      for(const s of sides){
        for(const x of [.95,1.04]){g.fillStyle="#be935b";g.fillRect(x*s,-3.24,.018,10.24);}
        for(let k=0;k<34;k++){
          g.save();g.translate(.82*s,-3.1+k*.303);g.rotate(pi/4);
          g.lineWidth=.018;g.strokeStyle="#b49460";g.strokeRect(-.049,-.049,.098,.098);g.restore();
        }
        for(const z of [-2.53,2.53]){
          g.save();g.transform(-s,.26,0,1,7*s,z-1.18);
          const ray=g.createLinearGradient(0,0,5,0);
          ray.addColorStop(0,"#ffe8b091");ray.addColorStop(1,"#ffe8b000");g.fillStyle=ray;
          for(let i=0;i<6;i++)for(let j=0;j<6;j++)g.fillRect(.84*i,j*.397,.776,.348);
          g.restore();
        }
        for(const z of [-4.6,0,4.6]){
          pool(3.35*s,z,1.13,.96,"#130801ef");
          pool(2.26*s,z,1.96,2.4,"#ffc46555");
          pool(6.92*s,z,1.67,2.9,"#180a03fa");
        }
        pool(4.91*s,0,1.34,2.8,"#140703ef");
      }
      pool(0,-6.51,6.6,1.84,"#1c0e06e3");pool(0,-2.2,2.72,1.45,"#110802ef");
      pool(0,7.32,8.9,1.25,"#190801dc");
      for(const s of sides)for(const f of sides)pool(s*1.27,-2.2+f*.52,.28,.25,"#130602ff");
    });
    // Polychrome ceiling coffers. A single repeating rosette sits inside each beam square.
    const coffers=tex(256,256,(g,w,h)=>{
      g.translate(128,128);g.fillStyle="#173937";g.fillRect(-128,-128,w,h);
      for(const [r,col] of [[115,"#d9a64f"],[103,"#6eb4a5"],[89,"#993d2e"]]){
        g.strokeStyle=col;g.lineWidth=5;g.strokeRect(-r,-r,r*2,r*2);
      }
      for(let k=0;k<8;k++){
        g.rotate(pi/4);g.beginPath();g.ellipse(0,43,18,32,0,0,2*pi);
        g.fillStyle=k%2?"#59a699":"#d2ae68";g.fill();g.lineWidth=3;g.strokeStyle="#152f37";g.stroke();
        circle(g,0,59,7,"#893a2c");
      }
      circle(g,0,0,26,"#ffcb74");circle(g,0,0,19,"#a64b3a");circle(g,0,0,9,"#efe1c4");
    },12,12);
    c.shell({floor:mat(0xffffff,.55,{map:floor}),wall:mat(0xcaa883),ceil:mat(0xffffff,.81,{map:coffers}),
      amb:1.47,sky:0xffecce,ground:0xffc89a,lights:[]});
    const side=new T.DirectionalLight(0xffdeb2,1.06);side.position.set(-6,7,3);scene.add(side);
    const wash=new T.DirectionalLight(0xfff0ce,.87);wash.position.set(2,3,-4);scene.add(wash);
    const key=new T.PointLight(0xffdb9e,7.8,6,2);key.position.set(0,3.41,-1.48);scene.add(key);
    for(let i=-6;i<=6;i++){
      beam(.078,.115,14,walnut,i*14/12,5.13,0);
      beam(14,.117,.078,walnut,0,5.13,i*14/12);
    }
    const bays=[-4.6,0,4.6];
    for(const z of bays){
      beam(14,.33,.39,red,0,4.82,z);
      beam(14,.118,.45,green,0,4.62,z);
      beam(14,.033,.46,gold,0,4.55,z);
    }
    const hanji=tex(128,256,(g,w,h)=>{
      const f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,"#e59647");f.addColorStop(.48,"#fffcef");f.addColorStop(1,"#efa449");
      g.fillStyle=f;g.fillRect(0,0,w,h);for(let i=0;i<34;i++){g.fillStyle="#90522743";g.fillRect(0,i*7.6,w,1.4);}
      for(let i=0;i<6;i++){g.fillStyle="#b15c2348";g.fillRect(i*w/6,0,1,h);}
    });
    const lit=basic(hanji);
    for(const s of sides){
      const x=s*3.35;
      beam(.48,.38,14,green,x,4.81,0);
      beam(.38,.07,14,red,x,4.59,0);
      for(const z of bays){
        const stone=mat(0x71675a);
        C(.339,.399,.225,stone,x,.115,z);
        C(.262,.289,.152,bronze,x,.287,z);
        C(.188,.233,3.96,red,x,2.31,z,{seg:18});
        for(const h of [.42,3.72,4.05])C(.247,.241,.044,bronze,x,h,z);
        for(let i=0;i<4;i++)beam(.55+.3*i,.128,.55+.18*i,[green,red,green,walnut][i],x,4.09+i*.13,z);
        solid(x-.31,x+.31,z-.31,z+.31);
        const a=2.21*s;
        C(.014,.014,1.26,dark,a,3.98,z);
        C(.231,.231,.58,lit,a,3.17,z,{seg:12,cast:false});
        for(const f of sides){
          C(.219,.219,.06,dark,a,3.17+.303*f,z,{seg:12,cast:false});
          C(.144,.144,.07,bronze,a,3.17+.354*f,z,{seg:12,cast:false});
        }
        C(.013,.045,.186,red,a,2.691,z);
      }
    }
    // Timber stacks with sewn volumes in three colours, interrupted by softly lit lattice windows.
    const windows=tex(256,384,(g,w,h)=>{
      const f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,"#ebd9b7");f.addColorStop(.56,"#fff8df");f.addColorStop(1,"#b79b7c");
      g.fillStyle=f;g.fillRect(0,0,w,h);
      for(let i=0;i<210;i++)circle(g,176+random()*80,random()*320,5+random()*18,"#68623c0d");
      g.fillStyle="#5e432a";
      for(let i=0;i<=10;i++)g.fillRect(i*25.6-1,0,2,h);
      for(let i=0;i<=15;i++)g.fillRect(0,i*25.6-1,w,2);
    });
    const silk=basic(windows),cloth=[tea,green,indigo,red],no={cast:false};
    function bundle(x,y,z,count,ry){
      const pivot=c.group(x,y,z,ry);
      for(let j=0;j<count;j++){
        const a=j*.077,off=(random()-.5)*.025;
        B(.47,.076,.327,cloth[(random()*4)|0],off,a+.038,0,{to:pivot,cast:false});
        B(.455,.053,.321,ivory,off,a+.037,.007,{to:pivot,cast:false});
        B(.074,.048,.009,paper,off+.139,a+.043,.176,{to:pivot,cast:false});
      }
    }
    for(const s of sides){
      const a=-s*pi/2;
      for(const z of [-2.53,2.53]){
        P(2.48,3.18,silk,s*6.96,2.55,z,{ry:a});
        for(const u of [-1,0,1])beam(.14,3.4,.083,walnut,s*6.91,2.55,z+1.15*u);
        for(const f of sides)beam(.23,.106,2.5,timber,s*6.88,2.55+1.55*f,z);
      }
      for(const z of [-5.1,0,5.1]){
        const x=s*6.62;
        B(.12,3.69,2.47,dark,s*6.91,1.85,z,no);
        for(let i=-1;i<=1;i++)beam(.62,3.65,.088,timber,x,1.825,z+i*1.18);
        for(let i=0;i<=5;i++){
          const y=.41+i*.623;
          beam(.655,.091,2.5,walnut,x,y,z);
          if(i===5)continue;
          for(let j=0;j<4;j++)bundle(x-.093*s,y+.046,z+(j-1.5)*.566,2+(random()*4|0),a);
        }
        beam(.698,.069,2.59,bronze,x,3.59,z);
        beam(.772,.127,2.64,walnut,x,3.68,z);
        solid(x-.354,x+.354,z-1.31,z+1.31);
      }
      // Narrow island cases, each with a raised brass lip and glass canopy.
      const x=s*4.96;
      B(1.05,.145,3.24,walnut,x,.085,0);B(.913,.772,3.117,timber,x,.49,0);
      B(1.06,.099,3.28,dark,x,.898,0);B(.924,.017,3.16,green,x,.961,0);
      const glass=mat(0xd4edfd,.2,{transparent:true,opacity:.125,depthWrite:false});
      B(1.02,.012,3.231,glass,x,1.367,0,no);
      for(const f of sides){
        beam(.021,.022,3.246,bronze,x+.49*f,1.37,0);
        for(const q of sides)beam(.023,.411,.023,bronze,x+.49*f,1.16,1.589*q);
      }
      for(const z of [-1,0,1])bundle(x,.971,z,3,a);
      solid(x-.53,x+.53,-1.64,1.64);
    }
    // Original ink-and-mineral landscape. Draw the panorama as six consecutive
    // strips so a mountain or a pine can cross the physical folds.
    function landscape(g,style){
      const rng=sequence(103+style),autumn=style===1,winter=style===2;
      const sky=g.createLinearGradient(0,0,0,512);
      sky.addColorStop(0,winter?"#284760":autumn?"#853c33":"#10494e");
      sky.addColorStop(.61,winter?"#dfeafa":"#f2cf95");sky.addColorStop(1,"#fdf5d2");
      g.fillStyle=sky;g.fillRect(0,0,1024,512);
      circle(g,284,121,42,winter?"#fff9dc":"#ec5933");
      circle(g,755,97,32,"#fff9dc");
      for(let j=0;j<51;j++){
        const x=rng()*1090,y=45+rng()*168;
        g.fillStyle="#fff8d425";g.beginPath();g.ellipse(x,y,20+rng()*120,1+rng()*3,0,0,pi*2);g.fill();
      }
      const palette=winter?["#ccdced","#a0bbce","#7e9ab2","#557691","#355266","#203c4e"]:
        autumn?["#edd3a4","#d5a169","#cd7843","#974637","#6b3534","#3b3436"]:
        ["#bedaac","#82b09b","#438683","#276261","#153e42","#112d32"];
      for(let j=0;j<6;j++){
        g.beginPath();g.moveTo(0,510);
        for(let x=0;x<=1024;x+=2){
          const y=201+j*43-(65*Math.cos((x-512+j*17)/35)+28*Math.cos(x/16+j)+12*Math.sin(x/8))*(.84-j*.065)-rng()*5;
          g.lineTo(x,y);
        }
        g.lineTo(1024,510);g.closePath();
        g.fillStyle=palette[j];g.fill();g.strokeStyle="#fff1bdab";g.lineWidth=1.65;g.stroke();
        g.save();g.clip();
        for(let k=0;k<490;k++){
          const x=rng()*1024,y=120+rng()*360;
          g.beginPath();g.moveTo(x,y);g.lineTo(x+rng()*13-8,y+8+rng()*17);
          g.strokeStyle=k%2?"#092b342e":"#ffeebb25";g.lineWidth=.78+rng();g.stroke();
        }
        g.restore();
      }
      for(const s of sides){
        g.save();g.translate(s>0?0:1024,0);g.scale(s,1);
        g.beginPath();g.moveTo(33,512);g.bezierCurveTo(122,455,77,347,129,228);
        g.strokeStyle="#33251a";g.lineWidth=21;g.stroke();
        for(let j=0;j<10;j++){
          const x=j%2?38+rng()*34:136+rng()*94,y=173+j*22;
          g.beginPath();g.moveTo(128-j*3,y+54);g.lineTo(x,y);
          g.strokeStyle="#35291e";g.lineWidth=8;g.stroke();
          for(let i=0;i<16;i++){
            const r=8+rng()*19,X=x+(rng()-.5)*103,Y=y-rng()*20;
            circle(g,X,Y,r,winter?"#d5e6ed":"#bf9f54");circle(g,X,Y+3,r,autumn?"#923324":winter?"#213d48":"#102c2b");
          }
        }
        g.restore();
      }
      g.fillStyle=winter?"#8fbacc":"#467b76";g.fillRect(0,455,1024,57);
      for(let i=0;i<135;i++){
        const x=rng()*1024,y=458+rng()*54;
        g.strokeStyle="#fff1baaf";g.lineWidth=1.75;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8,y-6,x+18,y);g.stroke();
      }
    }
    B(13.895,4.77,.09,indigo,0,2.38,-6.928,no);
    B(8.29,.179,1.05,walnut,0,.095,-6.33);
    solid(-4.145,4.145,-7,-5.805);
    const art=tex(1024,512,g=>landscape(g,0));
    const face=basic(art);
    for(let k=0;k<6;k++){
      const angle=k%2?.19:-.19;
      const pivot=c.group((k-2.5)*1.22,2.22,-6.404,angle);
      const strip=new T.PlaneGeometry(1.166,3.674),uv=strip.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+k)/6);
      B(1.238,4.03,.068,walnut,0,0,0,{to:pivot,cast:false});
      B(1.194,3.963,.02,bronze,0,0,.041,{to:pivot,cast:false});
      c.add(new T.Mesh(strip,face),0,0,.056,{to:pivot,cast:false});
    }
    const sign=tex(768,192,(g,w,h)=>{
      g.fillStyle="#16262a";g.fillRect(0,0,w,h);g.strokeStyle="#deb271";g.lineWidth=5;g.strokeRect(12,12,w-24,h-24);
      g.fillStyle="#ffdfa2";g.font="bold 96px serif";g.textAlign="center";
      g.fillText((en?"Kyujanggak":L("규 장 각","Kyujanggak")),w/2,123,w-64);
      g.font="22px serif";g.fillText("K Y U J A N G G A K    /    1 0 3",w/2,166);
    });
    B(2.84,.738,.116,walnut,0,3.83,-4.32,no);P(2.764,.669,basic(sign),0,3.83,-4.251);
    for(const s of sides)beam(.043,.45,.043,bronze,s*1.1,4.37,-4.32);
    spot({id:"screen",x:0,z:-5.58,n:L("병풍 조명 바꾸기","Change screen lighting"),r:.84,fn(){
      const dim=face.color.r===1;
      face.color.setHex(dim?0xaedafa:0xffffff);
      key.intensity=dim?3.24:7.8;Rooms.setCam("art");
      return dim?L("푸른빛 아래 겹겹이 놓인 능선을 따라가 보세요.","Trace the layers of ridges in the cool light."):
        L("따뜻한 빛이 돌아오고 소나무의 금빛 윤곽이 드러납니다.","Warm light reveals the gold outlines of the pines.");
    }});

    // Low lacquered table, a slanted reading cradle and visitor bookplate.
    const z=-2.2;
    B(3.052,.097,1.312,timber,0,.968,z);
    B(2.923,.052,1.259,bronze,0,.901,z);
    B(2.901,.217,1.178,walnut,0,.766,z);
    B(2.902,.042,1.181,gold,0,.803,z);
    for(const s of sides){
      for(const f of sides){
        B(.156,.736,.146,walnut,1.273*s,.373,z+f*.52);
        B(.189,.068,.169,bronze,1.273*s,.078,z+f*.52);
        B(.23,.076,.205,timber,1.273*s,.64,z+f*.52);
      }
      B(.058,.233,1.256,walnut,s*1.5,.941,z);
      // The underside rises towards the back. Keep the supports behind the
      // reading surface so they cannot cover the corners of either page.
      B(.105,.25,.102,walnut,s*.599,1.14,z-.26);
      B(.119,.026,.124,bronze,s*.599,1.032,z-.26);
    }
    solid(-1.54,1.54,z-.67,z+.67);
    bundle(-1.116,1.018,z,3,.17);
    B(.219,.026,.203,red,1.127,1.032,z+.247);
    B(.177,.019,.161,dark,1.127,1.053,z+.247);
    B(.125,.11,.125,bronze,1.049,1.076,z-.057);
    C(.039,.063,.09,gold,1.049,1.172,z-.057);
    B(.146,.053,.091,bronze,1.049,1.228,z-.057);
    const cradle=c.group(0,1.227,z);
    cradle.rotation.x=-1.076;
    B(1.704,.89,.05,green,0,0,-.061,{to:cradle});
    B(1.64,.855,.039,tea,0,0,-.029,{to:cradle});
    for(const s of sides){
      B(.77,.796,.067,ivory,s*.39,0,.025,{to:cradle});
      for(let k=0;k<5;k++)B(.033,.016,.066,red,s*.785,k*.153-.306,.028,{to:cradle,cast:false});
    }
    const titles=[
      (en?"Painted hills":L("산수 그림책","Painted hills")),(en?"Autumn ridges":L("단풍이 드는 날","Autumn ridges")),(en?"Pines in snow":L("눈 내린 솔숲","Pines in snow"))
    ];
    const lines=[
      L("산등성이 사이로 금실처럼 이어지는 선을 찾았나요?","Can you find the thread of gold between the ridges?"),
      L("나뭇잎이 붉어지니 멀리 있던 능선이 가까워 보여요.","Red foliage brings the distant peaks closer."),
      L("눈을 이고 선 소나무가 보이나요? 오른쪽에 기념 도장이 있어요.","See the snow on the pines? There is a souvenir seal on the right.")
    ];
    let page=0,sealed=false;
    function paint(g,w,h){
      g.fillStyle="#e8c792";g.fillRect(0,0,w,h);
      const rng=sequence(1314+page);
      for(const a of [0,w/2]){
        const f=g.createLinearGradient(a,0,a+512,0);
        f.addColorStop(0,a?"#926239":"#f5dfa9");f.addColorStop(.16,"#fff1c9");f.addColorStop(.85,"#f6e4ba");
        f.addColorStop(1,a?"#f5dfa9":"#926239");g.fillStyle=f;g.fillRect(a,0,512,h);
        for(let i=0;i<2500;i++){g.fillStyle="#5f33101d";g.fillRect(a+512*rng(),h*rng(),rng()*3.2,1);}
        g.strokeStyle="#714a2f";g.lineWidth=2;g.strokeRect(a+30,25,452,462);
        g.lineWidth=1;g.strokeRect(a+38,33,436,446);
      }
      g.save();g.translate(54,49);g.scale(.394,.81);landscape(g,page);g.restore();
      g.textAlign="center";g.fillStyle="#36251a";g.font="bold 52px serif";g.fillText(titles[page],768,208,400);
      g.fillStyle="#704524";g.font="22px serif";g.fillText((en?"Kyujanggak Gallery":L("규장각 전시실","Kyujanggak Gallery")),768,271,398);
      g.fillText("0"+(page+1)+"  /  03",768,347);
      if(sealed){
        g.save();g.translate(904,400);g.rotate(-.13);g.fillStyle="#a7331b";g.fillRect(-48,-48,96,96);
        g.strokeStyle="#ffe5b5";g.lineWidth=3;g.strokeRect(-42,-42,84,84);
        g.fillStyle="#ffe5b5";g.font="bold 30px serif";g.fillText((en?"103":L("기념","103")),0,10,74);g.restore();
      }
    }
    const pages=tex(1024,512,paint);
    P(1.55,.787,basic(pages),0,0,.061,{to:cradle});
    const flip=c.group(0,0,.064,0,cradle);flip.userData.live=true;flip.visible=false;
    const sheet=mat(0xffedbc,.92,{side:T.DoubleSide});
    P(.771,.787,sheet,.386,0,0,{to:flip});
    const repaint=()=>{paint(pages.image.getContext("2d"),1024,512);pages.needsUpdate=true;};
    const motion=!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let progress=1;
    c.anim((t,dt)=>{
      if(!flip.visible)return;
      progress=Math.min(1,progress+dt*2.9);
      flip.rotation.y=-pi*progress*progress*(3-2*progress);
      if(progress>=1)flip.visible=false;
    });
    spot({id:"folio",x:-.38,z:-1.382,r:.86,n:L("그림책 넘기기","Turn the illustrated page"),fn(){
      page=(page+1)%titles.length;repaint();progress=0;flip.visible=motion;flip.rotation.y=0;
      Rooms.setCam("book");return lines[page];
    }});
    spot({id:"seal",x:1.16,z:-1.389,r:.73,n:L("기념 도장 찍기","Stamp the gallery book"),fn(){
      Rooms.setCam("book");
      if(sealed)return L("오른쪽 아래에 기념 도장을 찍어 두었어요.","Your stamp is in the lower right corner.");
      sealed=true;repaint();return L("전시용 그림책에 기념 도장을 찍었어요.","You stamped the gallery’s illustrated book.");
    }});
    c.host({key:"kyujanggak",role:"grad",top:"#274543",x:-2.461,z:-2.49,dir:.29,
      name:L("전시 안내원과 대화","Talk to the guide"),
      lines:[L("정조가 세운 왕실 도서관 규장각에서 시작된 이야기예요.","This story begins with Kyujanggak, the royal library founded by King Jeongjo."),
        L("가운데 그림책은 체험용이에요. 책장을 넘기면 같은 산의 계절이 바뀌어요.","The gallery book is for visitors. Turn the pages to see the same hills in different seasons.")]});
    solid(-2.611,-2.311,-2.64,-2.34);
    // Screened back wall and double doors.
    for(const s of sides){
      B(.95,2.79,.14,walnut,.492*s,1.396,6.889,no);
      P(.795,1.718,silk,.492*s,1.78,6.807,{ry:pi});
      C(.064,.064,.081,bronze,.172*s,1.037,6.78,{rx:pi/2,seg:12});
      B(.218,4.59,.218,walnut,1.123*s,2.295,6.851,no);
      for(let k=0;k<4;k++){
        const x=s*(1.968+k*1.38);
        B(1.367,2.803,.116,timber,x,1.405,6.877,no);
        P(1.248,2.361,silk,x,1.493,6.805,{ry:pi});
        beam(.073,3.58,.218,walnut,x-.68*s,1.79,6.827);
      }
    }
    beam(14,.21,.26,walnut,0,2.87,6.833);
    const out=tex(384,96,(g,w,h)=>{
      g.fillStyle="#183e36";g.fillRect(0,0,w,h);g.fillStyle="#fff3cd";g.font="bold 56px sans-serif";
      g.textAlign="center";g.fillText((en?"EXIT":L("나가는 곳","EXIT")),w/2,68,344);
    });
    P(1.26,.316,basic(out),0,3.195,6.78,{ry:pi});
    spot({id:"exit",x:0,z:6.67,r:.66,n:L("전시실 나가기","Leave the gallery"),fn(){Rooms.close();return false;}});
  }
});
})();

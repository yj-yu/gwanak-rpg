/* Central Library, Bldg 62. A playable interpretation of a reading room,
   not a survey of the building. All surfaces and props belong to this visit. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-library"])return;
const {L}=PlayKit;
Rooms.register("gw-library",{
  dong:"62",batch:true,first:true,icon:"📚",pitch:.025,
  n:L("중앙도서관 열람실","Central Library reading room"),
  sub:L("62동 본관, 창가의 서가","Bldg 62, Main Library stacks"),
  enter:L("열람실 들어가기","Enter the reading room"),
  h:4.1,bounds:{x0:-6,x1:6,z0:-8,z1:8},spawn:{x:0,z:6.1,yaw:Math.PI,cam:0},
  cams:[
    {id:"stacks",n:L("서가","Stacks"),pos:[4.88,1.52,2.6],look:[5.6,1.38,-.5]},
    {id:"desks",n:L("열람석","Reading desks"),pos:[-1.12,1.38,4.92],look:[-3,1.06,3.58]},
    {id:"window",n:L("관악산 창가","Window seats"),pos:[4.63,1.63,-5.77],look:[-.8,1.52,-7.3]},
    {id:"heritage",n:L("4층 전시실","Exhibits on 4F"),walk:"up",yaw:Math.PI,pitch:.02},
    {id:"media",n:L("1층 미디어월","Media wall on 1F"),walk:"media",yaw:Math.PI,pitch:.03}
  ],
  build(c){
    const {TH:T,mat,scene,low}=c,pi=Math.PI;
    const hour=PlayKit.hour(),night=hour<6||hour>=19,dusk=!night&&(hour<8||hour>=17),rain=PlayKit.rain();
    let seed=62;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const deskX=2.96,rows=[-4,0,4],sides=[-1,1];
    const oak=mat(0xa35e2f),ebony=mat(0x31362f),brass=mat(0xb18c52,.3,{metalness:.54}),plaster=mat(0xe3dfd6);
    const basic=(map,v=0xffffff)=>new T.MeshBasicMaterial({color:v,map,toneMapped:false});
    const box=c.box;
    const beam=(x,y,z,w,h,d,m)=>box(w,h,d,m,x,y,z,{cast:false});
    const grain=c.tex(512,128,(g,W,H)=>{
      g.fillStyle="#b58050";g.fillRect(0,0,W,H);
      for(let i=0;i<1500;i++){
        const x=rand()*W,y=rand()*H;
        g.strokeStyle=rand()<.5?"#431c0a20":"#ffdf9e28";g.lineWidth=.2+rand()*.95;g.beginPath();g.moveTo(x,y);
        g.quadraticCurveTo(x+55,y-3*rand(),x+150+rand()*130,y+.7);g.stroke();
      }
    });
    const wood=mat(0xffffff,.53,{map:grain}),walnut=mat(0x9f8878,.65,{map:grain});
    // Bake parquet seams, contact occlusion, window shadows and pools of daylight
    // in the same UV basis as the floor, including on phones without shadow maps.
    const floor=c.tex(low?512:1024,low?512:1024,(g,W,H)=>{
      const patch=(x,z,w,d,ink)=>{g.fillStyle=ink;g.fillRect(x-w/2,z-d/2,w,d);};
      const shade=(x,z,w,d,ink)=>{
        g.save();g.translate(x,z);g.scale(w,d);
        const a=g.createRadialGradient(0,0,.15,0,0,1);a.addColorStop(0,ink);a.addColorStop(1,"transparent");patch(0,0,2,2,a);g.restore();
      };
      g.scale(W/12,H/16);g.translate(6,8);patch(0,0,12,16,"#534435");
      for(let i=-30;i<30;i++)for(let j=-5;j<=5;j++){
        const x=(i+.5)*.2,z=j*1.85+(i%3)*.61;
        patch(x,z,.196,1.838,"hsl(32,31%,"+(44+rand()*10)+"%)");
        for(let k=0;k<8;k++)patch(x+rand()*.17-.09,z,.006,1.83,"#5d331018");
      }
      patch(0,0,2.28,16,"#384b4c");
      for(let i=0;i<24000;i++)patch((rand()-.5)*2.28,(rand()-.5)*16,.024,.013,rand()>.5?"#faf0c224":"#16212a40");
      for(const s of sides){
        patch(s*1.05,0,.019,16,"#c9a66f");patch(s*1.0,0,.008,16,"#c9a66f");
        const a=g.createLinearGradient(s*4.9,0,s*5.68,0);a.addColorStop(0,"transparent");a.addColorStop(1,"#130b06e5");
        patch(s*5.47,0,1.2,16,a);
      }
      if(!night&&!rain){
        g.save();g.transform(1,0,.46,1,0,-8);
        for(let i=-4;i<4;i++)patch(i*1.45+.72,2.97,1.37,4.09,"#ffdf9a72");
        for(let i=-4;i<4;i++)patch(i*1.45+.72,5.75,1.37,1.2,"#ffdf9a59");g.restore();
      }
      for(const s of sides)for(const z of rows){
        shade(s*deskX,z,2.35,2,"#190c03d6");
        for(const d of sides)for(const t of sides){
          shade(s*deskX+t*.74,z+d*.92,.59,.46,"#241708da");
          for(const cx of sides)for(const cz of sides)
            shade(s*deskX+t*.74+cx*.187,z+d*.894+cz*.167,.09,.11,"#140e06f0");
          shade(s*deskX+t*1.34,z+d*.42,.26,.2,"#1e1408cc");
        }
      }
      shade(0,-7.9,8,1,"#240d0385");
      for(const t of sides){
        shade(t*1.63,-6.83,.58,.44,"#251608bc");shade(t*4.95,7.26,.6,.5,"#251608b2");
      }
      const wash=g.createLinearGradient(0,-8,0,8);
      wash.addColorStop(0,"#1b0e068c");wash.addColorStop(.09,"#1b0e0600");
      wash.addColorStop(.68,"#1b0e0600");wash.addColorStop(1,"#170c0785");
      patch(0,0,12,16,wash);
    });
    const soffit=c.tex(256,512,(g,w,h)=>{
      const a=g.createLinearGradient(0,0,w,0);
      for(const [t,col] of [[0,"#736558"],[.16,"#d5d2c4"],[.24,"#ffeaca"],[.39,"#d4c7b4"],[.5,"#a39888"],[.61,"#d4c7b4"],[.76,"#ffeaca"],[.84,"#d5d2c4"],[1,"#736558"]])a.addColorStop(t,col);
      g.fillStyle=a;g.fillRect(0,0,w,h);
      for(let i=-2;i<=2;i++){
        const y=h/2+i*3.55*h/16,b=g.createLinearGradient(0,y-12,0,y+12);
        b.addColorStop(0,"transparent");b.addColorStop(.5,"#33281bac");b.addColorStop(1,"transparent");
        g.fillStyle=b;g.fillRect(0,y-12,w,24);
      }
    });
    const floorMat=mat(0xffffff,.63,{map:floor});
    c.shell({floor:floorMat,wall:plaster,ceil:mat(0xffffff,.78,{map:soffit}),amb:night?.93:1.31,sky:night?0xacc7e4:0xfff8f0,ground:0xe5c29a,lights:[]});
    const sun=new T.DirectionalLight(night?0xaac8ff:rain?0xc4dcf8:0xffedce,night?.59:rain?1.23:2.31);
    sun.position.set(-4.5,7,-9);sun.target.position.set(0,0,1);
    if(!low){
      sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00024;sun.shadow.normalBias=.01;
      Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:30});
    }
    scene.add(sun,sun.target);
    const fill=new T.DirectionalLight(0xffe2bd,night?.92:1.01);fill.position.set(2,4,4);scene.add(fill);
    // One continuous hill panorama across the deep-set library windows.
    const hills=c.tex(1024,384,(g,W,H)=>{
      const sky=g.createLinearGradient(0,0,0,H*.72);
      sky.addColorStop(0,night?"#132542":rain?"#a2b5bf":dusk?"#9aabc8":"#74bbdf");
      sky.addColorStop(1,night?"#677796":dusk?"#ffc880":"#fffde9");g.fillStyle=sky;g.fillRect(0,0,W,H);
      for(let k=0;k<4;k++){
        const cols=night?["#3e5268","#293e51","#263c44","#18282c"]:["#a3b8bd","#72979c","#517578","#304f42"];
        const Y=x=>H*(.38+.103*k+.073*Math.sin((x+79*k)*.009)+.028*Math.cos(x*.032+k)+.013*Math.sin(x*.072-k));
        g.fillStyle=cols[k];g.beginPath();g.moveTo(0,H);
        for(let x=0;x<=W;x++)g.lineTo(x,Y(x)-rand()*(k*2+1));g.lineTo(W,H);g.fill();
        for(let j=0;j<2600;j++){
          const x=rand()*W,y=Y(x)+rand()*(H-Y(x)),r=1+rand()*(k*2+1);
          g.fillStyle=night?"#0e182722":rand()<.5?"#d0c16c26":"#092c3c20";g.fillRect(x,y,r,r);
        }
      }
      for(let i=0;i<16;i++){
        const x=rand()*W,y=H*(.76+rand()*.2),w=rand()*80+28;
        g.fillStyle=night?"#26323b":"#c5bcb1";g.fillRect(x,y,w,H-y);
        for(let r=0;r<5;r++)for(let j=3;j<w-4;j+=8){
          g.fillStyle=night&&rand()<.55?"#ffd194":"#45616d";g.fillRect(x+j,y+r*9+3,5,5);
        }
      }
      if(!night){
        const bloom=g.createRadialGradient(199,49,8,199,49,420);
        bloom.addColorStop(0,dusk?"#fff3cfff":"#fffde2db");
        bloom.addColorStop(.22,dusk?"#ffd383a8":"#fffbd689");bloom.addColorStop(1,"#ffefcd00");
        g.fillStyle=bloom;g.fillRect(0,0,W,H);
        for(let i=0;i<55;i++){
          const x=rand()*W,y=rand()*H*.24,t=18+rand()*166;
          const halo=g.createRadialGradient(x,y,0,x,y,t);
          halo.addColorStop(0,"#ffffff68");halo.addColorStop(1,"#ffffff00");
          g.save();g.translate(x,y);g.scale(1,.11);g.translate(-x,-y);
          g.fillStyle=halo;g.fillRect(x-t,y-t,t*2,t*2);g.restore();
        }
      }
      for(let i=0;i<260;i++){
        const x=rand()*W,y=H-rand()*33;
        for(let k=0;k<24;k++){
          g.fillStyle=night?"#16273995":rand()>.55?"#75884177":"#30553791";
          g.beginPath();g.arc(x+rand()*52-26,y-rand()*18,3+rand()*7,0,2*pi);g.fill();
        }
      }
    });
    c.panel(11.83,3.2,basic(hills),0,2.19,-7.96);
    const trim=mat(0x1e3939,.4);
    for(let i=-4;i<=4;i++)beam(i*1.47,2.2,-7.84,.082,3.29,.24,trim);
    for(const y of [.58,2.99,3.8])beam(0,y,-7.84,11.94,.083,.26,trim);
    beam(0,.28,-7.88,12,.56,.24,walnut);
    const blind=c.group(0,3.76,-7.63);blind.userData.live=true;
    const linen=c.tex(128,256,(g,w,h)=>{
      g.fillStyle="#efe7ce";g.fillRect(0,0,w,h);
      g.fillStyle="#53433130";
      for(let j=0;j<h;j+=4)g.fillRect(0,j,w,1);
    },8,2);
    const shade=mat(0xf2ecdc,.88,{map:linen,transparent:true,opacity:.78,depthWrite:false});
    const fabric=c.panel(11.85,2.9,shade,0,-1.45,0,{to:blind});
    fabric.name="linen-screen";box(11.88,.06,.04,brass,0,-2.9,0,{to:blind,cast:false});
    let target=.036;blind.scale.y=target;
    const maxSun=sun.intensity;
    c.anim((t,dt)=>{
      if(Math.abs(target-blind.scale.y)<.001)return;
      blind.scale.y+=(target-blind.scale.y)*(1-Math.exp(-5*dt));
      sun.intensity=maxSun*(1-.72*blind.scale.y);floorMat.color.setScalar(1-.32*blind.scale.y);
    });
    box(11.82,.09,.59,wood,0,.75,-7.53);c.solid(-6,6,-8,-7.23);
    for(let i=-3;i<=3;i++)beam(i*1.7,.36,-7.56,.07,.72,.45,walnut);
    c.solid(3.45,3.85,-6.78,-6.38);
    c.host({key:"reader",role:"grad",top:"#5e7d74",x:3.65,z:-6.58,dir:2.86,
      name:L("창가의 대학원생과 대화","Talk to the graduate student"),
      lines:[L("저기 능선이 보이죠? 해 질 무렵에는 저 자리에서 노을이 책장까지 들어와요.","See that ridge? At sunset the light reaches the shelves from this window."),
        L("빨간 식물도감은 왼쪽 서가에 있어요. 가운데 책상에서 펼쳐 보세요.","The red field guide is on the left shelf. Open it at the middle desk.")]});
    c.spot({id:"shade",x:0,z:-7.1,n:L("블라인드 조절","Adjust the shade"),fn(){
      target=target<.5?1:.036;
      return target===1?L("블라인드를 내렸어요.","Shade lowered."):L("블라인드를 올렸어요.","Shade raised.");
    }});
    // A single curved, veined leaf blade and one instance buffer for all four trees.
    const pots=[[-1.63,-6.83],[1.63,-6.83],[-4.95,7.26],[4.95,7.26]];
    const blade=new T.PlaneGeometry(.19,.51,4,8),verts=blade.attributes.position;
    for(let i=0;i<verts.count;i++){
      const t=verts.getY(i)/.51+.5,x=verts.getX(i)*Math.sin(pi*t);
      verts.setXYZ(i,x,t*.51,.092*Math.sin(t*pi)-Math.abs(x)*.49);
    }
    blade.computeVertexNormals();
    const leafMat=mat(0xffffff,.7,{side:T.DoubleSide}),perPot=low?28:54;
    const leaves=new T.InstancedMesh(blade,leafMat,pots.length*perPot);
    leaves.userData.live=true;leaves.name="library-figs";
    const o=new T.Object3D(),leafInk=new T.Color();
    let k=0;
    for(const [x,z] of pots){
      c.solid(x-.25,x+.25,z-.25,z+.25);
      c.cyl(.264,.19,.435,plaster,x,.222,z,{seg:20});
      c.cyl(.268,.268,.047,plaster,x,.42,z,{seg:20});
      c.cyl(.235,.235,.02,mat(0x301e17),x,.437,z,{seg:20});
      c.cyl(.212,.2,.038,brass,x,.057,z,{seg:20});
      for(let j=0;j<3;j++){
        const X=x+.087*Math.sin(2*pi*j/3),Z=z+.087*Math.cos(2*pi*j/3),h=j===0?1.07:.78;
        c.cyl(.008,.025,h,walnut,X,.44+h*.5,Z,{seg:6});
        for(let i=j;i<perPot;i+=3){
          const t=i/perPot,f=2.39996*i+.2;
          o.position.set(X,.55+(h-.12)*t,Z);
          o.rotation.set(1.3+.38*rand()-.85*t,f,-.39+.75*rand(),"YXZ");
          o.scale.setScalar(.65+rand()*.42);
          o.updateMatrix();leaves.setMatrixAt(k,o.matrix);
          leafInk.setHSL(.232+.093*rand(),.37+.28*rand(),.046+.123*t+.088*rand());leaves.setColorAt(k++,leafInk);
        }
      }
    }
    scene.add(leaves);
    // Shelves use one illustrated atlas for hundreds of individually shaded spines.
    // Real shelves, dividers and book blocks give the rows depth at oblique angles.
    const spines=c.tex(1024,512,(g,W,H)=>{
      const inks=["#7e3d2f","#a8553c","#d9c69d","#dbc394","#34706d","#233842","#d4dad7","#657058","#ddddcc","#9b753e","#c19963","#6a4547"];
      g.fillStyle="#2b1b13";g.fillRect(0,0,W,H);
      for(let j=0;j<5;j++){
        let ink=inks[0],h=78;
        for(let x=2;x<W;){
          const w=7+(rand()*13|0),b=(j+1)*102-2;
          if(rand()<.58){h=60+rand()*38;ink=inks[rand()*inks.length|0];}
          g.fillStyle=ink;g.fillRect(x,b-h,w-1,h);
          g.fillStyle="#fff3d778";g.fillRect(x+1,b-h+1,1,h);
          g.fillStyle="#21110f61";g.fillRect(x+w-3,b-h,2,h);
          g.fillStyle=rand()<.5?"#fff2c6":"#191627";
          for(let t=0;t<6;t++)g.fillRect(x+w*.32,b-h+6+t*4,w*.32,rand()*3);
          if(rand()<.9){g.fillStyle="#eee6cf";g.fillRect(x+1,b-13,w-3,9);g.fillStyle=rand()<.5?"#a46236":"#357887";g.fillRect(x+1,b-10,w-3,2);}
          x+=w+(rand()>.92?11:0);
        }
        const a=g.createLinearGradient(0,j*102,0,j*102+102);
        a.addColorStop(0,"#150e0de0");a.addColorStop(.53,"transparent");a.addColorStop(1,"#1b0c0975");g.fillStyle=a;g.fillRect(0,j*102,W,102);
      }
    });
    const books=mat(0xffffff,.76,{map:spines}),deep=mat(0x301e17);
    const bright=mat(0xfff9e6,.2,{emissive:0xffe7ab,emissiveIntensity:2.1});
    for(const s of sides){
      c.solid(s*5.55,s*6,-8,8);
      for(let i=-1;i<=1;i++){
        const z=i*5.08,ry=-s*pi/2;
        beam(s*5.88,1.43,z,.22,2.86,5.08,deep);
        c.panel(5.02,2.4,books,s*5.69,1.44,z,{ry});
        for(let j=0;j<6;j++)beam(s*5.74,.24+j*.48,z,.44,.044,5.08,wood);
        for(let j=0;j<4;j++)beam(s*5.69,1.41,z-2.52+j*1.26,.39,2.84,.05,wood);
        beam(s*5.71,.1,z,.44,.2,5.08,walnut);
        beam(s*5.71,2.78,z,.48,.24,5.08,walnut);
        beam(s*5.54,2.643,z,.032,.018,5,bright);
        for(let j=0;j<(low?12:24);j++){
          const zh=z-2.47+rand()*4.94,level=j%5;
          const m=[oak,ebony,plaster,trim,walnut][rand()*5|0];
          const h=.31+rand()*.09;
          beam(s*5.65,.262+level*.48+h/2,zh,.19,h,.057,m);
          beam(s*5.55,.33+level*.48,zh,.009,.055,.047,plaster);
        }
      }
      beam(s*5.95,3.48,0,.09,1.18,16,plaster);
      beam(s*5.73,3.93,0,.56,.31,16,wood);
      beam(s*5.46,3.77,0,.055,.042,16,bright);
    }
    // Coffered concrete ceiling and parallel brass pendants, clear of the window.
    for(let i=-2;i<=2;i++){
      beam(0,3.89,i*3.55,12,.39,.24,plaster);
      beam(0,3.675,i*3.55,12,.055,.24,walnut);
    }
    for(const s of sides){
      for(const x of [1.44,4.42])beam(s*x,3.97,0,.12,.27,16,plaster);
      for(let j=0;j<10;j++)beam(s*(1.59+.3*j),4.008,0,.07,.16,16,wood);
    }
    for(const z of rows){
      for(const s of sides){
        const x=s*deskX;
        box(2.76,.09,.17,brass,x,2.69,z);
        beam(x,2.636,z,2.7,.027,.148,bright);
        for(const t of sides)beam(x+t*1.09,3.36,z,.012,1.32,.012,ebony);
      }
    }
    // A low, warm reading light reaches the tabletop even with shadows disabled.
    const pool=c.tex(256,128,(g,w,h)=>{
      g.save();g.scale(w,h);
      const a=g.createRadialGradient(.5,.5,.045,.5,.5,.5);
      a.addColorStop(0,"#ffd990b3");a.addColorStop(.5,"#ffbd4c66");a.addColorStop(1,"#ffce6900");
      g.fillStyle=a;g.fillRect(0,0,1,1);g.restore();
    });
    const glow=new T.MeshBasicMaterial({map:pool,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.8});
    const jade=mat(0x0b4a39,.23,{emissive:0x0a8d58,emissiveIntensity:.5});
    const deskBulb=mat(0xf9f3dc,.3,{emissive:0xffcb71,emissiveIntensity:1.4});
    const leather=mat(0x284744,.85),paper=mat(0xeee7d5),red=mat(0x8c3825),slate=mat(0x273349);
    // Floating seat, walnut back and narrow tube legs. All chairs share materials.
    function chair(x,z,f){
      box(.46,.06,.43,walnut,x,.43,z);
      box(.43,.05,.39,leather,x,.48,z);
      for(const a of sides){
        for(const b of sides)beam(x+a*.187,.21,z+b*.167,.021,.42,.022,ebony);
        beam(x+a*.187,.633,z+f*.186,.021,.43,.024,ebony);
      }
      box(.455,.23,.048,wood,x,.809,z+f*.2,{rx:.1*f});
      box(.419,.195,.02,leather,x,.809,z+f*.173,{rx:.1*f});
      c.solid(x-.23,x+.23,z-.22,z+.22);
    }
    const spread=c.tex(512,320,(g,w,h)=>{
      g.fillStyle="#efe8cd";g.fillRect(0,0,w,h);
      for(let p=0;p<2;p++){
        const x=28+p*256;
        g.fillStyle="#184544";
        if(!p){g.font="600 17px serif";g.fillText("GWANAKSAN",x,36);}
        else{
          for(let j=0;j<5;j++){
            g.beginPath();g.moveTo(x,125);
            for(let i=0;i<202;i++)g.lineTo(x+i,52+10*j+14*Math.sin(i*.05+j)+rand()*7);
            g.lineTo(x+202,125);g.fillStyle=["#92b0b7","#7d999e","#557877","#3e6566","#244340"][j];g.fill();
          }
        }
        g.fillStyle="#252624";
        for(let j=0;j<(p?17:28);j++)g.fillRect(x,52+j*8+(p?90:0),j%6===5?125:165+rand()*35,2);
        const a=g.createLinearGradient(256,0,p?301:211,0);a.addColorStop(0,"#55321790");a.addColorStop(1,"transparent");
        g.fillStyle=a;g.fillRect(p?256:211,0,45,h);
      }
    });
    const pages=mat(0xffffff,.87,{map:spread});
    function journal(x,z,to){
      box(.52,.012,.33,red,x,.786,z,{to});
      box(.505,.024,.316,paper,x,.803,z,{to});
      c.panel(.505,.316,pages,x,.816,z,{rx:-pi/2,to});
      box(.016,.002,.34,red,x-.142,.818,z+.015,{to});
    }
    function pile(x,z){
      for(let i=0;i<3;i++){
        const y=.779+i*.043,ry=rand()*.33-.165;
        box(.2,.039,.269,[slate,red,trim][i],x,y+.02,z,{ry});
        box(.199,.027,.247,paper,x-.004,y+.02,z,{ry});
      }
    }
    for(const s of sides)for(const z of rows){
      const x=deskX*s;
      box(3.01,.072,1.19,wood,x,.74,z);
      box(2.82,.082,1.07,walnut,x,.666,z);
      c.solid(x-1.5,x+1.5,z-.6,z+.6);
      for(const a of sides){
        const seatX=x+a*.74;
        for(const f of sides){
          box(.075,.65,.075,walnut,x+a*1.34,.325,z+f*.42);
          box(.08,.063,.08,brass,x+a*1.34,.04,z+f*.42);
          chair(seatX,z+f*.894,f);
        }
        c.panel(1.47,1.13,glow,seatX,.778,z,{rx:-pi/2});
        // Double-sided opal shades and brass spines.
        box(.214,.016,.143,brass,seatX,.787,z);
        box(.195,.012,.119,ebony,seatX,.802,z);
        box(.024,.414,.024,brass,seatX,1.01,z);
        box(.63,.035,.164,deskBulb,seatX,1.177,z);
        box(.68,.062,.19,jade,seatX,1.224,z);
        box(.63,.021,.153,jade,seatX,1.265,z);
        for(const f of sides)beam(seatX+f*.329,1.218,z,.018,.091,.194,brass);
      }
      pile(x+s*.26,z-.314);
      if(z!==0)journal(x-s*.74,z+.332);
      if((s<0&&z<=0)||(s>0&&z===4)){
        const l=x+s*.73;
        box(.373,.019,.234,ebony,l,.79,z+.36);
        for(let i=0;i<5;i++)beam(l,.801,z+.283+i*.023,.332,.005,.015,slate);
        const screen=c.group(l,.802,z+.242);screen.rotation.x=-.255;
        box(.373,.235,.013,ebony,0,.117,0,{to:screen});
        box(.351,.207,.002,trim,0,.119,.008,{to:screen,cast:false});
        for(let i=0;i<6;i++){
          const w=.08+rand()*.16;
          box(w,.004,.002,i===0?bright:paper,-.13+w*.5,.174-i*.019,.01,{to:screen,cast:false});
        }
      }
    }
    // A different study kit on each desk. The room only needs one batch per material.
    for(const s of sides)for(const z of rows){
      const x=s*(deskX+1.18);
      c.cyl(.046,.044,.24,slate,x,.9,z+.16,{seg:14});
      c.cyl(.046,.046,.019,brass,x,1.024,z+.16,{seg:14});
      c.cyl(.045,.045,.041,slate,x,1.051,z+.16,{seg:14});
      for(let i=0;i<3;i++){
        const a=.45+i*.25;
        beam(x-.19*s,.79+i*.027,z-.32,.23,.022,.297,[trim,paper,red][i]);
        if(i===2)box(.15,.006,.01,brass,x-.19*s,.86,z-.32,{ry:a});
      }
      for(let i=0;i<2;i++){
        const X=s*(deskX-.24+i*.061);
        box(.014,.011,.176,i?brass:red,X,.785,z+.33,{ry:-.11});
        box(.012,.011,.027,ebony,X+.011,.785,z+.232,{ry:-.11});
      }
    }
    for(const s of sides)for(let j=0;j<3;j++){
      const id=(s<0?j+1:6-j),number='0'+id,txt=c.tex(256,64,(g)=>{
        g.fillStyle="#143a38";g.fillRect(0,0,256,64);
        g.strokeStyle="#efcc8e";g.lineWidth=2;g.strokeRect(4,4,248,56);
        g.fillStyle="#fff0c3";g.textAlign="center";g.font="bold 29px serif";
        g.fillText(number+"    /    "+id+"00 – "+id+"99",128,42);
      });
      c.panel(.819,.205,basic(txt),s*5.46,2.783,(j-1)*5.08,{ry:-s*pi/2});
    }
    // Framed ridge print, access doors and a mechanical clock behind the reader.
    const print=basic(hills);
    for(const s of sides){
      box(3.18,1.5,.098,walnut,s*3.65,1.88,7.91);
      box(3.09,1.41,.027,plaster,s*3.65,1.88,7.85);
      c.panel(2.77,1.09,print,s*3.65,1.88,7.829,{ry:pi});
      box(1.23,2.64,.1,walnut,s*.63,1.32,7.92);
      box(1.093,1.57,.013,trim,s*.63,1.703,7.86);
      beam(s*.147,1.15,7.822,.035,.78,.054,brass);
      beam(s*3.6,.14,7.931,4.69,.28,.088,walnut);
    }
    box(2.67,.14,.17,oak,0,2.706,7.88);
    c.spot({id:"exit",x:0,z:7.8,r:.65,n:L("밖으로 나가기","Go outside"),fn:()=>{Rooms.close();return false;}});
    const way=basic(c.tex(192,152,(g,w,h)=>{
      g.fillStyle="#262930";g.fillRect(0,0,w,h);g.textAlign="center";g.fillStyle="#fff2cc";
      g.font="bold 58px sans-serif";g.fillText("4F",w/2,77);
      g.font="19px sans-serif";g.fillText("HERITAGE",w/2,116);
    }));
    c.panel(.606,.478,way,-1.67,1.526,7.809,{ry:pi});
    c.spot({id:"up",x:-1.68,z:7.165,r:.79,pick:[-1.67,1.526,7.809,.606,.478,.087],
      n:L("4층 전시실로","4F exhibits"),fn(){
        IndoorAccess.goFloor(c.def.id,"gw-heritage");return false;
      }});
    const downstairs=basic(c.tex(192,152,(g,w,h)=>{
      g.fillStyle="#262930";g.fillRect(0,0,w,h);g.textAlign="center";g.fillStyle="#b8effa";
      g.font="bold 58px sans-serif";g.fillText("1F",w/2,77);
      g.font="19px sans-serif";g.fillText("SNU COMMONS",w/2,116);
    }));
    c.panel(.606,.478,downstairs,1.67,1.526,7.809,{ry:pi});
    c.spot({id:"media",x:1.68,z:7.165,r:.79,pick:[1.67,1.526,7.809,.606,.478,.087],
      n:L("1층 미디어월로","1F media wall"),fn(){
        IndoorAccess.goFloor(c.def.id,"gw-mediahall");return false;
      }});
    const clockTex=c.tex(256,256,(g)=>{
      g.fillStyle="#f4efde";g.fillRect(0,0,256,256);g.translate(128,128);g.fillStyle="#172523";
      for(let i=0;i<60;i++){g.fillRect(-1.5,98,3,i%5?6:16);g.rotate(pi/30);}
      for(let i=1;i<=12;i++){g.font="bold 21px sans-serif";g.textAlign="center";g.fillText(i+"",77*Math.sin(i*pi/6),8-77*Math.cos(i*pi/6));}
      g.font="bold 10px sans-serif";g.fillText("SEOUL",0,36);
      for(const [k,l,w] of [[hour/12,57,6],[hour%1,84,3]]){
        g.save();g.rotate(k*2*pi);g.fillRect(-w*.5,-l,w,l+10);g.restore();
      }
    });
    c.cyl(.42,.42,.111,brass,0,3.244,7.847,{seg:40,rx:pi/2});
    c.add(new T.Mesh(new T.CircleGeometry(.392,40),basic(clockTex)),0,3.244,7.787,{ry:pi,cast:false});
    const sig=c.tex(512,112,(g)=>{
      g.fillStyle="#183c38";g.fillRect(0,0,512,112);
      g.strokeStyle="#d1af6b";g.lineWidth=2;g.strokeRect(6,6,500,100);
      g.fillStyle="#efd7a2";g.font="bold 46px serif";g.textAlign="center";g.fillText("CENTRAL LIBRARY",256,55);
      g.font="20px sans-serif";g.fillText("62     /     SEOUL NATIONAL UNIVERSITY",256,88);
    });
    c.panel(2.32,.51,basic(sig),0,3.12,-5.2);
    for(const s of sides)beam(s*.837,3.71,-5.212,.011,.715,.011,ebony);
    // Book hunt: select a field guide, take it to the reading desk, then reshelve it.
    const guide=c.group(-5.48,1.39,.1,pi/2);guide.userData.live=true;
    box(.22,.32,.042,red,0,0,0,{to:guide});
    for(const y of [-.123,.123])box(.195,.009,.005,brass,0,y,.024,{to:guide});
    box(.113,.045,.004,paper,0,.029,.024,{to:guide});
    const openBook=c.group(-2.22,0,.333);openBook.userData.live=true;openBook.visible=false;
    journal(0,0,openBook);
    let held=false,read=false,lights=true;
    c.spot({id:"guide",x:-5.17,z:.1,n:L("관악산 식물도감","Gwanaksan field guide"),fn(){
      if(!held){held=true;guide.visible=false;return L("도감을 꺼냈어요. 가운데 줄의 빈 열람석으로 가져가세요.","Field guide in hand. Take it to an empty seat in the middle row.");}
      if(!read)return L("가운데 줄 왼쪽 책상에서 도감을 펼쳐 보세요.","Open the guide at the left desk in the middle row.");
      held=read=false;guide.visible=true;openBook.visible=false;
      return L("도감을 제자리에 꽂았어요.","You put the field guide back on the shelf.");
    }});
    c.spot({id:"read",x:-1.234,z:.398,n:L("도감 펼치기","Read the field guide"),r:.83,fn(){
      if(!held)return L("왼쪽 서가 가운데의 붉은 도감을 찾아보세요.","Find the red book halfway along the left shelves.");
      read=true;openBook.visible=true;
      return L("소나무는 바늘잎이 두 장씩, 잣나무는 다섯 장씩 모여 납니다. 다 읽으면 서가에 돌려주세요.","Red pine needles grow in pairs. Korean pine needles grow in fives. Return the guide when finished.");
    }});
    c.spot({id:"lamps",x:1.24,z:4,n:L("열람등 스위치","Reading light switch"),r:.82,fn(){
      lights=!lights;deskBulb.emissiveIntensity=lights?1.4:0;jade.emissiveIntensity=lights?.5:0;glow.opacity=lights?.8:0;
      return lights?L("열람등을 켰어요.","Reading lights on."):L("열람등을 껐어요.","Reading lights off.");
    }});
  }
});
})();

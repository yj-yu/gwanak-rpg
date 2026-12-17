/* Public foyer vignettes. Original floor plans for gameplay, not surveys.
   The garden is the campus museum photograph credited in photos/photos.json (CC0). */
(function(){
"use strict";
function create(dong,label,kind){
  const {L}=window.PlayKit;
  const translate=s=>window.I18N?.lang==="en"?(window.I18N.t?.(s)||s):s;
  let seed=27;
  for(const ch of String(dong||label))seed=(Math.imul(31,seed)+ch.codePointAt(0))>>>0;
  const science=kind==="science",gallery=kind==="gallery",social=kind==="social";
  const accent=science?0x126574:gallery?0x9d341e:social?0x43533e:[0x205365,0x655259,0x465d4e][seed%3];
  const ex=science?L("빛의 궤도","Orbits of light"):gallery?L("겹친 시간","Layers of time"):social?L("책의 탑","Tower of books"):L("관악의 능선","Gwanak ridgeline");
  return {
    dong,icon:"🏛️",first:true,batch:true,n:label||L("{s}동 로비","Bldg {s} lobby",dong),
    sub:L("로비 기획전, {s}","Lobby exhibition, {s}",translate(ex)),
    h:4.5,bounds:{x0:-6.6,x1:6.6,z0:-5.6,z1:5.6},spawn:{x:0,z:3.72,yaw:0,cam:0,pitch:.03},
    cams:[{id:"exhibit",n:ex,pos:[-3.05,1.48,.85],look:[-1.18,1.52,-1.13]},
      {id:"lounge",n:L("창가","Window seats"),pos:[4.5,1.48,3.89],look:[-4.6,1.5,-.6]},
      {id:"sculpture",walk:"sculpture",n:L("회전 작품","Sculpture"),yaw:0,pitch:-.09},
      {id:"lighting",walk:"lighting",n:L("조명","Lighting"),yaw:0,pitch:.09},
      {id:"palette",walk:"palette",n:L("벽화","Triptych"),yaw:-Math.PI/2,pitch:-.135},
      {id:"exit",walk:"exit",n:L("출구","Exit"),yaw:Math.PI,pitch:-.12}],
    build(c){
      const {TH:T,scene,mat,tex,group,panel,solid,spot}=c,pi=Math.PI;
      let s=seed;
      const rnd=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
      const box=(w,h,d,m,x,y,z,to,ry=0)=>{
        return c.box(w,h,d,m,x,y,z,{to,ry,cast:false});};
      const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const dark=mat(0x263036,.39),ink=mat(0x151f22,.47),stone=mat(0xe6dfcc,.76),bronze=mat(0xc89d61,.31,{metalness:.24}),
        gold=mat(0xe5ae58,.29,{metalness:.15}),oak=mat(0xad784c,.66),upholstery=mat(accent,.94),light=basic(0xffefc3),paper=mat(0xfff5dd,.92);
      // Baked perspective window light, plus stone chips, joint grout, column and cushion shadows.
      const floor=tex(c.low?512:1024,c.low?512:1024,(g,w,h)=>{
        g.scale(w/13.2,h/11.2);g.fillStyle="#585854";g.fillRect(0,0,13.2,11.2);
        for(let y=0;y<10;y++)for(let x=0;x<12;x++){
          const v=123+Math.floor(12*rnd());g.fillStyle='rgb('+v+','+(v+3)+','+(v+4)+')';g.fillRect(x*1.1,y*1.12,1.089,1.109);
          g.fillStyle="#ffffff46";g.fillRect(x*1.1,y*1.12,1.09,.012);
        }
        const daylight=g.createLinearGradient(0,0,12,0);
        daylight.addColorStop(0,"#e8f3fb9a");daylight.addColorStop(.4,"#deeaf534");daylight.addColorStop(1,"#18242718");
        g.fillStyle=daylight;g.fillRect(0,0,13.2,11.2);
        g.save();g.transform(1,.46,0,1,.22,-.15);g.shadowColor="#ffd49880";g.shadowBlur=7;
        const ray=g.createLinearGradient(0,0,8,0);ray.addColorStop(0,"#fffaca6c");ray.addColorStop(1,"#ffe7b528");
        g.fillStyle=ray;for(let k=0;k<7;k++)for(const [x,b] of [[0,2],[2.18,4.5]])g.fillRect(x,k*1.6,b,1.46);
        g.restore();
        for(const side of [0,1])for(const u of [0,1]){
          const l=side?11.2:13.2,a=u*l,d=u?-.85:.85;
          const grad=g.createLinearGradient(side?0:a,side?a:0,side?0:a+d,side?a+d:0);
          grad.addColorStop(0,"#170f078c");grad.addColorStop(.23,"#1a16102e");grad.addColorStop(1,"#19150900");
          g.fillStyle=grad;g.fillRect(0,0,13.2,11.2);
        }
        const ao=(x,z,a,b,opacity)=>{
          g.save();g.translate(6.6+x,5.6+z);g.scale(a,b);g.globalAlpha=opacity;
          const grad=g.createRadialGradient(0,0,.12,0,0,1);
          grad.addColorStop(0,"#150f0a");grad.addColorStop(.5,"#150f0aae");grad.addColorStop(1,"#0a0a0a00");
          g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
        };
        ao(-1.18,-1.16,1.68,1.56,.85);
        g.fillStyle="#22180a84";g.beginPath();g.arc(5.42,4.44,1.023,0,2*pi);g.fill();
        g.fillStyle="#291a11a5";g.fillRect(6.9,1.88,4.39,1.16);ao(-.52,-.94,1.9,1,.25);
        ao(2.6,-3.12,3.6,1.08,.89);ao(2.4,-3.06,2.78,.62,.93);
        for(let j=0;j<2;j++)ao(-4.9,-1.54+j*3.28,1.1,2.23,.79);
        ao(-3.59,.04,1.06,1.04,.6);ao(5.36,-4,1.3,1.1,.74);ao(-5.33,4.25,1.3,1.1,.74);
        const im=g.getImageData(0,0,w,h),p=im.data;
        for(let i=0;i<p.length;i+=4){const v=(rnd()-.5)*14+(rnd()<.021?35:0);p[i]+=v;p[i+1]+=v;p[i+2]+=v;}
        g.putImageData(im,0,0);
      });
      floor.anisotropy=4;
      const plaster=tex(128,256,(g,w,h)=>{
        const wallShade=g.createLinearGradient(0,0,0,h);
        for(const [at,color] of [[0,"#807669"],[.17,"#f2e6d2"],[.59,"#e2dcd2"],[.96,"#baaea1"],[1,"#635a4a"]])wallShade.addColorStop(at,color);
        g.fillStyle=wallShade;g.fillRect(0,0,w,h);
      });
      c.shell({floor:mat(0xffffff,.5,{map:floor}),ceil:0xa89783,wall:mat(0xffffff,.9,{map:plaster}),lights:[],amb:1.56,sky:0xfff8ea,ground:0xc8c5be});
      const sun=new T.DirectionalLight(0xffebcf,2.06);sun.position.set(-8,7,3);scene.add(sun);
      const fill=new T.DirectionalLight(0xe1f0ff,.83);fill.position.set(2,2,-5);scene.add(fill);
      const glow=new T.PointLight(0xffd797,8,7,2);glow.position.set(1.67,3.15,-3.61);scene.add(glow);
      const lamp=new T.PointLight(0xffedd4,5.8,5,2);lamp.position.set(-1.18,3.51,-1.16);scene.add(lamp);
      // One picture plate behind a glazed facade, no new camera or render target.
      const garden=basic(0xe7f6ff);
      new T.TextureLoader().load("photos/museum.jpg",out=>{
        if(!garden.userData.closed){
          out.colorSpace=T.SRGBColorSpace;garden.map=out;garden.needsUpdate=true;
        }else out.dispose();
      });
      garden.addEventListener("dispose",()=>{garden.userData.closed=true;});
      panel(11.2,4.05,garden,-6.57,2.24,0,{ry:pi/2});
      for(let i=0;i<=7;i++){
        box(.15,4.5,.068,dark,-6.47,2.25,-5.6+i*1.6);
        box(.02,4.5,.015,bronze,-6.39,2.25,-5.57+i*1.6);
      }
      for(const h of [.26,1.14,3.63,4.27])box(.15,.066,11.2,dark,-6.47,h,0);
      box(.32,.26,11.2,stone,-6.43,.13,0);
      for(let i=0;i<5;i++)box(.3,.02,11.19,paper,-6.39,4.2-.098*i,0).rotation.z=-.3;
      // Reception wall in ribbed oak and inset bronze.
      const wood=tex(256,512,(g,w,h)=>{
        g.fillStyle=["#986546","#b18560","#a87851"][seed%3];g.fillRect(0,0,w,h);
        for(let i=0;i<1300;i++){g.strokeStyle=rnd()<.48?"#401d0e13":"#ffdda218";g.lineWidth=rnd()*1.5;
          const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8*rnd()-4,y+46,x,y+60+rnd()*140);g.stroke();}
        for(let i=0;i<4;i++){g.fillStyle="#240e0870";g.fillRect(i*64,0,7,h);g.fillStyle="#ffdf9e62";g.fillRect(i*64+7,0,2,h);}
        const shade=g.createLinearGradient(0,0,0,h);
        shade.addColorStop(0,"#ffedadb8");shade.addColorStop(.18,"#ffe9b700");shade.addColorStop(.75,"#180a0010");shade.addColorStop(1,"#180a00c0");
        g.fillStyle=shade;g.fillRect(0,0,w,h);
      },14,1);
      panel(13.2,4.5,mat(0xffffff,.71,{map:wood}),0,2.25,-5.574);
      for(let i=0;i<56;i++)box(.026,4.5,.067,oak,i*13.2/56-6.58,2.25,-5.54);
      box(13.2,.1,.19,bronze,0,.05,-5.48);box(13.2,.028,.27,light,0,4.37,-5.41);
      function placard(w,h,face,x,y,z,ry=0){
        const t=tex(512,Math.max(96,Math.round(512*h/w)),face);
        return panel(w,h,basic(0xffffff,t),x,y,z,{ry});
      }
      const name=translate(label||L("{s}동","Building {s}",dong));
      box(6.19,1.66,.155,dark,2.27,2.57,-5.38);
      placard(6.05,1.52,(g,w,h)=>{
        g.fillStyle="#193438";g.fillRect(0,0,w,h);g.fillStyle="#ddb26c";g.font="500 11px sans-serif";
        g.fillText("SEOUL NATIONAL UNIVERSITY",22,29);g.fillRect(22,41,w-44,1);
        g.fillStyle="#fffaef";g.font="bold 34px sans-serif";g.fillText(name,22,91,w-118);
        g.fillStyle="#e6c999";g.font="bold 32px serif";g.fillText("1F",w-73,92);
      },2.27,2.57,-5.299);
      box(4.32,.81,.83,dark,2.53,.45,-3.12);
      for(let i=0;i<43;i++)box(.071,.79,.058,oak,.432+i*.1,.45,-2.68);
      box(4.27,.04,.08,light,2.53,.821,-2.645);
      box(4.51,.12,1.07,stone,2.53,.92,-3.12);
      box(1.46,.32,.061,ink,2.53,.49,-2.62);
      placard(1.4,.26,(g,w,h)=>{g.fillStyle="#16272c";g.fillRect(0,0,w,h);g.fillStyle="#fbe5b0";g.font="36px sans-serif";g.textAlign="center";g.fillText("I N F O R M A T I O N",w/2,60,w-20);},2.53,.49,-2.588);
      solid(.27,4.8,-3.68,-2.58);
      box(.47,.038,.27,ink,1.83,1,-3.14);box(.07,.37,.059,dark,1.83,1.17,-3.14);
      box(.78,.44,.049,ink,1.83,1.395,-3.15);
      placard(.727,.383,(g,w,h)=>{
        g.fillStyle="#102a32";g.fillRect(0,0,w,h);g.fillStyle="#a9e7ea";g.font="bold 36px sans-serif";
        g.fillText("LOBBY LIGHTS",32,61);g.fillStyle="#ebb967";g.fillRect(32,110,w*.62,15);
        for(let i=0;i<6;i++){g.fillStyle="#47656e";g.fillRect(32+i*74,149,62,53);}
      },1.83,1.395,-3.124);
      for(let i=0;i<4;i++)box(.32,.022,.23,i%2?upholstery:paper,3.54,1+i*.023,-2.96,null,i*.1);
      solid(3.35,3.76,-4.35,-3.96);
      c.host({key:"guide",role:"admin",top:"#3f5749",x:3.55,z:-4.16,dir:-.25,tx:3.55,tz:-2.28,
        name:L("안내 데스크에 물어보기","Talk to the guide"),
        lines:[L("가운데 작품에 다가가면 직접 회전시켜 볼 수 있어요.","Walk up to the central piece to rotate it yourself."),
          L("오른쪽 벽의 그림은 색을 바꿀 수 있어요. 조명도 바꿔 보세요.","Change the colors of the art on the right wall and try a different lighting setting.")]});
      spot({id:"lighting",x:1.83,z:-1.83,pick:[1.83,1.36,-3.11,.84,.56,.17],n:L("조명 전환","Switch lighting"),fn(){
        const on=sun.intensity>1;sun.intensity=on ? .53:2.06;glow.intensity=on?3:8;lamp.intensity=on?12:5.8;
        garden.color.set(on?0x7c9cac:0xe7f6ff);
        return on?L("전시 조명","Exhibit lighting"):L("일반 조명","Daylighting");
      }});
      // Entrance doors and exposed ceiling rafters.
      box(13.2,.14,.12,dark,0,.07,5.52);
      for(const side of [-1,1]){
        box(1.16,2.91,.135,dark,side*.6,1.455,5.49);
        box(1.02,2.48,.03,upholstery,side*.6,1.47,5.398);
        box(.038,.82,.09,bronze,side*.11,1.25,5.32);
        box(.18,4.5,1,oak,side*6.46,2.25,5.06);
      }
      box(2.5,.055,.12,light,0,2.94,5.43);
      const transom=tex(128,256,(g,w,h)=>{
        const tint=g.createLinearGradient(0,0,0,h);
        tint.addColorStop(0,"#364548");tint.addColorStop(.4,"#aec1be");tint.addColorStop(.64,"#798f92");tint.addColorStop(1,"#34484a");g.fillStyle=tint;g.fillRect(0,0,w,h);
        for(let j=0;j<w;j+=3){g.fillStyle="#e7eded24";g.fillRect(j,0,1,h);}
        g.fillStyle="#fffbe561";g.fillRect(0,h*.46,w,15);
        g.fillStyle="#eefbf64c";g.fillRect(0,h*.42,w,4);
      });
      const glass=basic(0xffffff,transom);
      for(const a of [-1,1]){
        panel(.91,2.31,glass,.62*a,1.47,5.37,{ry:pi});
        box(.075,2.98,.115,bronze,1.22*a,1.49,5.4);
        for(let i=0;i<8;i++)box(.042,4.5,.091,oak,(1.6+.14*i)*a,2.25,5.5);
      }
      placard(.72,.23,(g,w,h)=>{
        g.fillStyle="#17654b";g.fillRect(0,0,w,h);g.fillStyle="#fff";g.font="bold 86px sans-serif";g.textAlign="center";g.fillText("↑  EXIT",w/2,111);
      },0,3.22,5.46,pi);
      for(let j=0;j<25;j++)box(13.2,.12,.12,oak,0,4.414,-5.28+j*.44);
      for(let i=0;i<4;i++){
        box(.18,.08,10.98,dark,-4.53+i*3,4.296,0);
        box(.132,.014,10.85,light,-4.53+i*3,4.25,0);
      }
      for(const [x,z] of [[-5.33,4.25],[5.36,-4]]){
        c.cyl(.4,.29,.62,stone,x,.31,z);c.cyl(.376,.376,.045,ink,x,.61,z);
        c.cyl(.019,.063,1.95,oak,x,1.55,z);
        const leaf=new T.SphereGeometry(1,7,5);
        const greens=[mat(0x204936),mat(0x426a34),mat(0x708947)];
        for(let k=0;k<34;k++){
          const a=k*2.4,r=.135+rnd()*.18,o=c.add(new T.Mesh(leaf,greens[k%3]),x+Math.sin(a)*r,1.18+k*.039,z+Math.cos(a)*r,{ry:a,rx:.58-rnd()*.93,cast:false});
          o.scale.set(.133,.025,.37);
        }
        solid(x-.32,x+.32,z-.32,z+.32);
      }
      // Window lounge.
      for(let j=0;j<2;j++){
        const z=-1.54+j*3.28;
        box(.93,.31,2.33,ink,-4.9,.24,z);box(.21,.74,2.42,upholstery,-5.32,.61,z);
        for(let k=-1;k<=1;k++){
          box(.91,.16,.785,upholstery,-4.8,.45,z+.8*k);
          box(.19,.5,.785,upholstery,-5.17,.78,z+.8*k).rotation.z=.11;
        }
        for(let a of [-1,1])box(1.01,.21,.092,oak,-4.89,.51,z+1.23*a);
        solid(-5.46,-4.29,z-1.29,z+1.29);
      }
      c.cyl(.28,.38,.52,dark,-3.59,.26,.04);c.cyl(.61,.61,.06,stone,-3.59,.55,.04);
      solid(-4.14,-3.03,-.49,.57);
      box(.34,.06,.27,upholstery,-3.46,.61,.1,null,.25);
      c.cyl(.054,.044,.125,paper,-3.82,.645,-.09);c.cyl(.047,.047,.004,oak,-3.82,.708,-.09);
      spot({id:"exit",x:0,z:4.86,r:.51,pick:[0,1.5,5.38,2.49,2.88,.13],n:L("밖으로 나가기","Go outside"),fn:()=>{window.Rooms.close();return false;}});
      // Rotating exhibit. The moving components use one instance draw per finish.
      const px=-1.18,pz=-1.16;
      c.cyl(.93,.98,.12,bronze,px,.06,pz,{seg:40});c.cyl(.86,.85,.56,stone,px,.38,pz,{seg:40});
      c.cyl(.87,.87,.038,dark,px,.69,pz,{seg:40});c.cyl(.84,.84,.03,light,px,.714,pz,{seg:40});
      solid(px-.84,px+.84,pz-.84,pz+.84);
      for(const [y,r] of [[3.57,1.02],[3.86,.72]]){
        for(let j=0;j<3;j++){
          const a=j*pi*2/3+.3;
          box(.013,4.45-y,.013,ink,px+Math.cos(a)*r,(4.45+y)*.5,pz+Math.sin(a)*r);
        }
        c.add(new T.Mesh(new T.TorusGeometry(r,.036,6,52),bronze),px,y,pz,{rx:pi/2,cast:false});
        c.add(new T.Mesh(new T.TorusGeometry(r,.027,6,52),light),px,y-.032,pz,{rx:pi/2,cast:false});
      }
      const art=group(px,.741,pz);art.userData.live=true;
      const batch=(geo,material,n,pose)=>{
        const mesh=new T.InstancedMesh(geo,material,n);
        for(let i=0;i<n;i++){const p=new T.Object3D();pose(p,i);p.updateMatrix();mesh.setMatrixAt(i,p.matrix);}
        art.add(mesh);
      };
      const unit=new T.BoxGeometry(1,1,1);
      if(science){
        const sphere=new T.SphereGeometry(1,16,10);
        const rim=new T.TorusGeometry(.92,.021,8,54);
        const count=3+seed%3;
        const align=(p,i)=>{p.rotation.order="YXZ";p.rotation.y=i*pi/count;p.rotation.x=.35;};
        batch(rim,bronze,count,(p,i)=>{align(p,i);p.position.y=1;});
        batch(sphere,upholstery,count,(p,i)=>{
          align(p,i);p.position.set(.92*Math.cos(i*1.32),.92*Math.sin(i*1.32),0).applyQuaternion(p.quaternion);
          p.position.y+=1;p.scale.setScalar(.114);
        });
        batch(sphere,gold,1,p=>{p.scale.setScalar(.37);p.position.y=1;});
        batch(unit,dark,1,p=>{p.position.y=.33;p.scale.set(.031,.67,.031);});
      }else if(social){
        const count=17+seed%4;
        function book(p,i){p.position.y=.052+i*.102;p.rotation.y=i*.21;
          p.scale.set(1.14,.1,.72);}
        batch(unit,paper,count,(p,i)=>{book(p,i);p.scale.set(1.1,.066,.68);});
        batch(unit,upholstery,count*2,(p,i)=>{book(p,i>>1);p.position.y+=i%2 ? .042:-.042;p.scale.y=.016;});
        batch(unit,bronze,count,(p,i)=>{book(p,i);p.translateX(-.548);p.scale.x=.044;});
      }else if(gallery){
        const n=20+seed%8;
        const panelPose=(p,i)=>{p.position.y=.05+i*1.91/n;p.rotation.y=i*.113;p.scale.set(1.29,.053,.58);};
        batch(unit,bronze,n,(p,i)=>panelPose(p,i));
        batch(unit,upholstery,n,(p,i)=>{panelPose(p,i);p.scale.set(1.12,.03,.55);p.position.y+=.037;});
      }else{
        const n=17;
        const heights=(i,k)=>.38+Math.max(0,1-Math.hypot(i-8,k-8)/10)*(.82+.31*Math.sin(i*.97+seed)+.37*Math.cos(k*.52));
        batch(unit,upholstery,n*n,(p,i)=>{const x=i%n,z=Math.floor(i/n),h=heights(x,z);
          p.position.set((x-8)*.068,h/2,(z-8)*.068);p.scale.set(.06,h,.06);});
        batch(unit,gold,n*n,(p,i)=>{const x=i%n,z=Math.floor(i/n);
          p.position.set((x-8)*.068,heights(x,z)+.024,(z-8)*.068);p.scale.set(.061,.048,.061);});
      }
      let moving=true;
      c.anim((t,dt)=>{if(moving)art.rotation.y+=dt*.33;});
      spot({id:"sculpture",x:px,z:1.22,r:.99,pick:[px,1.48,pz,1.89,2.92,1.89],n:L("{s} 회전 제어","Control {s}",translate(ex)),fn(){
        moving=!moving;
        return moving?L("작품이 다시 회전합니다.","The sculpture is turning again."):L("작품을 멈췄습니다. 가까이에서 살펴보세요.","The sculpture is still. Step closer to see the details.");
      }});
      // The same local exhibition can be viewed in three colorways. Repaint
      // two existing maps on demand, keeping the material and geometry stable.
      const palettes=[["#112c39","#e7bc6b","#d06c49","#d9d2c8"],["#efdbbd","#7e4136","#e69851","#4e6456"],["#b8cfd1","#16394a","#efefdf","#33708b"]];
      let current=seed%palettes.length;
      function paint(g,w,h){
        const p=palettes[current];
        g.fillStyle=p[0];g.fillRect(0,0,w,h);
        if(science||gallery){
          // Periodic trajectories in the research wings, fan folds in the art studios.
          g.save();g.translate(w/2,h/2);g.scale(w,h);
          if(science){
            for(let j=0;j<27;j++){
              g.beginPath();g.lineWidth=.0022;g.strokeStyle=p[1+j%3];
              for(let i=0;i<=300;i++){
                const a=i*pi/150;
                g.lineTo(.427*Math.cos(a*(2+seed%4)+j*.036),.41*Math.sin(a*3+j*.046));
              }
              g.stroke();
            }
          }else{
            for(let j=0;j<33;j++){
              g.rotate(.16+seed%6*.013);
              g.fillStyle=p[(j+1)%4];g.fillRect(-.43,-.26,.86,.52);
              g.fillStyle=p[j%4];g.fillRect(-.4,-.23,.8,.46);
              g.scale(.945,.945);
            }
          }
          g.restore();return;
        }
        g.fillStyle=p[1];g.beginPath();g.arc(w*(.35+.06*(seed%4)),h*.32,h*.216,0,2*pi);g.fill();
        for(let j=0;j<8;j++){
          const y=h*(.47+j*.078);
          g.beginPath();g.moveTo(0,h);
          for(let i=0;i<=240;i++){
            const u=i/240;
            g.lineTo(w*u,y+h*(.093*Math.sin(u*6+j+seed)+.035*Math.sin(u*12.5+j*2)+.012*Math.cos(u*36+j)));
          }
          g.lineTo(w,h);g.closePath();g.fillStyle=p[(2+j)%4];g.fill();
        }
      }
      const wallArt=placard(4.56,2.8,paint,-3.79,2.35,-5.225);
      box(4.69,2.93,.08,bronze,-3.79,2.35,-5.277);box(4.82,3.09,.18,ink,-3.79,2.35,-5.41);
      const right=[];
      for(let j=0;j<3;j++){
        const z=(j-1)*2.84;
        box(.15,2.31,2.34,dark,6.48,2.13,z);box(.07,2.2,2.25,paper,6.37,2.13,z);
        const t=tex(256,256,(g,w,h)=>paint(g,w,h));
        t.repeat.x=1/3;t.offset.x=j/3;
        right.push(t);
        panel(2.03,1.96,basic(0xffffff,t),6.33,2.13,z,{ry:-pi/2});
        box(.19,.11,1.25,bronze,6.29,3.42,z);box(.12,.021,1.16,light,6.26,3.36,z);
      }
      solid(6.27,6.6,-4.12,4.12);
      spot({id:"palette",x:3.08,z:0,r:1.02,pick:[6.31,2.13,0,.18,2.2,7.85],n:L("그림 색감 바꾸기","Change the palette"),fn(){
        current=(current+1)%palettes.length;
        for(const t of [wallArt.material.map,...right]){
          const canvas=t.image;paint(canvas.getContext("2d"),canvas.width,canvas.height);t.needsUpdate=true;
        }
        return [L("능선의 밤","Night on the ridge"),L("가을 볕","Autumn light"),L("푸른 새벽","Blue dawn")][current];
      }});
    }
  };
}
window.AtriumRoom={create};
})();

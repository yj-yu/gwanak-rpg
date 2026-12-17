/* Fine Arts 52, room 210. Wheel room, clay dust and shelves:
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=117967&md=v
   Wood kiln site: https://health.snu.ac.kr/일반공지/?mod=document&uid=4682
   The adjoining kiln bay, door, proportions, view and instant firing are
   invented for play. All textures and turning profiles are generated here. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pottery"])return;
const {L}=PlayKit,pi=Math.PI;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const wheel=L("물레","Wheel"),glaze=L("유약","Glaze"),kiln=L("가마","Kiln"),
  show=L("전시대","Display"),exit=L("출구","Exit");
const guide=(id,n,pitch,yaw=0)=>({id,n,walk:id,pitch,yaw});
Rooms.register("gw-pottery",{
  dong:"52",floor:2,first:true,batch:true,icon:"🏺",n:L("52동 210호 물레실","Ceramics Studio 210"),
  sub:L("물레로 빚고 유약을 골라 옆방 가마에서 구워 보세요","Shape the clay, choose a glaze and fire it next door"),
  bounds:{x0:-6,x1:10,z0:-5,z1:5},h:4.1,spawn:{x:-1,z:3.12,cam:0,pitch:.075},
  cams:[guide("wheel",wheel,.29),guide("glaze",glaze,.27),guide("kiln",kiln,.11),
        guide("show",show,.055),guide("exit",exit,0,pi)],
  build(c){
    const {TH:T,scene,mat:M,box:B,cyl:C,panel:P,solid,spot,tex,add,low}=c;
    const hour=PlayKit.hour(),night=hour<6||hour>=19,wet=PlayKit.rain();
    let seed=210;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const iron=M(0x274140,.48),oak=M(0xa66a3e),honey=M(0xe3b579),ivory=M(0xfff3d8),
      copper=M(0xb7613e),brick=M(0x87492e),dark=M(0x322621),brass=M(0xd29748,.38),
      lamp=flat(0xfff1ca),off={cast:false};
    function label(s,x,y,z,w,ry=0){
      const map=tex(512,96,(g,W,H)=>{
        g.fillStyle="#173d3a";g.fillRect(0,0,W,H);g.strokeStyle="#eab566";
        g.lineWidth=4;g.strokeRect(5,5,W-10,H-10);
        g.font="bold 56px sans-serif";g.textAlign="center";g.textBaseline="middle";
        g.fillStyle="#fff0cb";g.fillText(tr(s),W/2,H/2,460);
      });
      P(w,w*96/512,flat(0xffffff,map),x,y,z,{ry});
    }
    const floor=tex(low?768:1536,low?480:960,(g,w,h)=>{
      g.scale(w/16,h/10);g.translate(6,5);
      g.fillStyle="#998777";g.fillRect(-6,-5,16,10);
      for(let i=-6;i<10;i++)for(let j=-5;j<5;j++){
        g.fillStyle=i<4?"hsl(35,20%,"+(70+rand()*5)+"%)":"hsl(23,20%,"+(45+rand()*6)+"%)";
        g.fillRect(i,j,.986,.986);
      }
      for(let i=0;i<3500;i++){
        const a=rand()*pi*2,r=rand()*2;
        g.fillStyle="rgba(255,250,231,.32)";
        g.fillRect(-1+r*Math.sin(a),-1+r*Math.cos(a),rand()*.06,rand()*.05);
      }
      for(const [x,z,w,d] of [[-1,-1,1.3,1],[-4,-1,1.8,1],[2,-3,2.2,1],[7,-2,2.7,2],[-1,-4.6,6,.8]]){
        g.save();g.translate(x,z);g.scale(w,d);
        const a=g.createRadialGradient(0,0,0,0,0,1);
        a.addColorStop(0,"#271605aa");a.addColorStop(1,"#27160500");g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
      }
      if(!night&&!wet){
        g.transform(1,0,-.45,1,0,0);g.fillStyle="#fff3c457";
        for(let i=0;i<6;i++)for(let j=0;j<2;j++)g.fillRect(-4.7+i*1.27,-3.5+j*1.74,1.19,1.65);
      }
    });
    c.shell({floor:M(0xffffff,.9,{map:floor}),wall:0xe0d6bc,ceil:0xeee4d4,
      lights:[],amb:night?.83:wet?1.27:1.55,sky:night?0x92adf0:0xfff8ee});
    const sun=new T.DirectionalLight(night?0xffdfaf:wet?0xe0eeff:0xffedd3,night?1.25:1.55);
    sun.position.set(4,7,night?3:-6);scene.add(sun);
    const fill=new T.DirectionalLight(0xfff3db,.82);fill.position.set(-4,3,5);scene.add(fill);
    const view=tex(1024,256,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,night?"#15274b":wet?"#8f9fa8":"#67b8e1");
      sky.addColorStop(1,night?"#836678":wet?"#e5e3d6":"#ffeece");
      g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let i=0;i<3;i++){
        g.fillStyle=night?["#374567","#243449","#172d34"][i]:["#839ca3","#597e7c","#405d50"][i];
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w;x+=4)g.lineTo(x,83+35*i+28*Math.sin(x/98+i*3)+8*Math.sin(x/23)+rand()*6);
        g.lineTo(w,h);g.fill();
      }
      for(let i=0;i<4;i++){
        const x=i*300-70,y=157+rand()*40;
        g.fillStyle=night?"#4d4544":"#d2b99e";g.fillRect(x,y,218,140);
        for(let j=0;j<10;j++)for(let k=0;k<4;k++){
          g.fillStyle=night&&rand()>.42?"#ffdb8d":"#41585a";g.fillRect(x+7+j*21,y+7+20*k,15,13);
        }
      }
      for(let i=0;i<220;i++){
        g.fillStyle=night?"#1f3232":rand()>.5?"#728148":"#4e7045";
        g.beginPath();g.arc(rand()*w,240+rand()*38,rand()*29,0,pi*2);g.fill();
      }
      if(wet)for(let i=0;i<700;i++){g.fillStyle="#ffffff48";g.fillRect(rand()*w,rand()*h,1,rand()*14);}
    });
    P(9.6,2.6,flat(0xffffff,view),-1,2.38,-4.96);
    for(let i=0;i<=6;i++)B(.07,2.72,.12,iron,-5.8+1.6*i,2.38,-4.87);
    for(const y of [1.07,2.97,3.69])B(9.7,.08,.14,iron,-1,y,-4.87);
    for(const z of [-3.7,-.4,3]){
      B(16,.22,.18,oak,2,3.98,z);
      for(const x of [-4,-1,2,7]){
        C(.018,.018,.47,iron,x,3.69,z,off);
        C(.105,.34,.2,iron,x,3.4,z,off);C(.29,.29,.04,lamp,x,3.29,z,off);
      }
    }
    // Walk through the opening in either direction. Side walls stop both
    // taps and the third-person camera, while the lintel stays overhead.
    for(const [a,b] of [[-5,.5],[3.3,5]]){
      B(.22,4.1,b-a,ivory,4,2.05,(a+b)/2);c.partition(3.89,4.11,a,b);
      B(.27,.17,b-a,iron,4,.09,(a+b)/2);
    }
    for(const z of [.5,3.3])B(.32,3,.12,oak,4,1.5,z);
    B(.26,1.18,2.8,oak,4,3.51,1.9);
    label(kiln,3.84,3.23,1.9,2,-pi/2);label(wheel,4.16,3.23,1.9,2,pi/2);
    for(const s of [-1,1]){
      B(1.13,2.7,.12,iron,-1+s*.58,1.35,4.91);
      B(.93,1.48,.13,oak,-1+s*.58,1.73,4.89);
      B(.055,.48,.08,brass,-1+s*.13,1.18,4.76);
    }
    label(exit,-1,2.97,4.83,1.86,pi);
    spot({id:"exit",n:exit,x:-1,z:4.18,r:.42,pick:[-1,1.4,4.9,2.3,2.8,.2],fn(){Rooms.close();return false;}});
    // Revolve both sides of the clay wall so the lip and interior remain
    // visible from above. Reuse the same three meshes on every shelf.
    const profiles=[
      [[.16,0],[.16,.05],[.3,.14],[.4,.29],[.41,.45],[.36,.6],[.23,.73],[.17,.77],[.17,.82]],
      [[.15,0],[.16,.06],[.26,.14],[.31,.32],[.29,.51],[.19,.64],[.1,.72],[.1,.99],[.14,1.05]],
      [[.16,0],[.16,.07],[.26,.09],[.34,.14],[.41,.21],[.47,.32],[.49,.39],[.5,.46],[.52,.49]]
    ];
    const lathe=segments=>profiles.map(q=>{
      const path=[[0,0],...q,...q.slice(1).reverse().map(([r,y])=>[r-.032,y]),[0,.06]];
      return new T.LatheGeometry(path.map(([r,y])=>new T.Vector2(r,y)),segments);
    });
    const forms=lathe(low?28:44),mini=lathe(low?10:16);
    const colors=[0x52a998,0x264f8e,0xf8e9c7],paints=colors.map(col=>M(col,.2));
    const names=[L("달항아리","Moon jar"),L("긴목병","Long-neck vase"),L("사발","Bowl")];
    const hues=[L("청자빛","Celadon"),L("쪽빛","Indigo"),L("백자빛","Porcelain white")];
    const pot=(i,m,x,y,z,k)=>{
      const o=add(new T.Mesh((k<.5?mini:forms)[i],m),x,y,z,off);o.scale.setScalar(k);return o;
    };
    for(const x of [-4.55,-1.42,1.71]){
      for(const s of [-1,1])B(.07,1.94,.47,iron,x+s*1.5,.97,-4.48);
      for(let j=0;j<4;j++){
        const y=.16+.53*j;B(3.05,.06,.53,oak,x,y,-4.48);
        for(let i=0;i<6;i++)pot((i+j)%3,[ivory,paints[0],honey,paints[1],copper][Math.floor(rand()*5)],x+(i-2.5)*.48,y+.03,-4.46,.29+rand()*.16);
      }
    }
    solid(-6,3.26,-5,-4.15);
    function table(x,z,w,h,d){
      B(w,.105,d,oak,x,h-.055,z);B(w,.025,d,honey,x,h,z);
      for(const a of [-1,1])for(const b of [-1,1])B(.085,h-.08,.085,iron,x+a*(w/2-.1),h/2-.04,z+b*(d/2-.1));
      solid(x-w/2,x+w/2,z-d/2,z+d/2);
    }
    table(-4,-1,2.36,.86,1.14);
    for(let i=0;i<3;i++){
      const x=-4+(i-1)*.7;
      C(.3,.25,.32,ivory,x,1.03,-1,{seg:24});C(.284,.284,.025,paints[i],x,1.2,-1,{seg:24});
      C(.018,.018,.6,oak,x+.14,1.32,-1,{rz:-.31});
    }
    label(glaze,-4,.74,-.41,1.43);
    const marker=B(.52,.04,.1,brass,-4.7,.9,-.49);marker.userData.live=true;marker.visible=false;
    for(const x of [-1,-4,2]){
      const z=x===-1?-1:2.58;
      C(.43,.51,.69,iron,x,.35,z);C(.6,.54,.17,ivory,x,.76,z,{seg:32});
      C(.47,.47,.07,dark,x,.88,z,{seg:32});C(.45,.45,.04,honey,x,.932,z,{seg:32});
      solid(x-.58,x+.58,z-.58,z+.58);
      if(x!==-1)pot(x===2?2:1,copper,x,.96,z,.62);
    }
    label(wheel,-1,.6,-.38,1.14);
    // The wheel alone morphs between equal-length lathe profiles. Keep
    // the finished pieces and batches on the original static geometries.
    const lump=forms[0].clone().scale(1,.23,1);
    for(const attr of ["position","normal"])lump.morphAttributes[attr]=forms.map(g=>g.attributes[attr]);
    const clay=add(new T.Mesh(lump,new T.MeshStandardMaterial({color:0xb46e50,roughness:.75})),-1,.96,-1,off);
    clay.scale.setScalar(.78);clay.userData.live=true;
    const weights=clay.morphTargetInfluences,from=[0,0,0];
    const preview=pot(0,paints[0],-4,.94,-.53,.33);
    preview.userData.live=true;preview.visible=false;
    const stripe=B(.085,.008,.32,copper,-1,.958,-.74);stripe.userData.live=true;
    table(2,-3,2.9,.91,1.21);label(show,2,.8,-2.37,1.95);
    // Leave enough distance to frame all three plinths on portrait phones.
    B(2.92,1.63,.075,iron,2,1.7,-3.56);
    B(2.82,1.52,.08,honey,2,1.7,-3.55);
    B(2.76,1.46,.085,ivory,2,1.7,-3.54);
    const gallery=[];
    for(let i=0;i<3;i++){
      const x=2+(i-1)*.94;
      C(.436,.436,.13,iron,x,.985,-3);
      C(.42,.42,.032,brass,x,1.064,-3);
      const piece=pot(0,new T.MeshStandardMaterial({roughness:.19}),x,1.08,-3,.82);
      piece.userData.live=true;piece.visible=false;gallery.push(piece);
    }
    // Brick vault and offset chimney in the adjoining workshop.
    const kx=7;
    B(3.46,2.17,2.7,dark,kx,1.09,-2.94);
    B(1.16,2.45,1.22,brick,7.93,2.85,-3.83);
    for(let j=0;j<8;j++)for(let i=-4;i<=4;i++){
      if(j>0&&j<6&&Math.abs(i)<2)continue;
      B(.379,.243,.17,(i+j)%3?brick:copper,kx+i*.39,.136+j*.26,-1.53,off);
    }
    for(let i=0;i<15;i++){
      const a=pi*(i+.5)/15;
      B(.37,.27,2.86,i%2?brick:copper,kx+1.66*Math.cos(a),2.09+1.66*Math.sin(a),-2.94,{rz:a});
    }
    C(1.64,1.64,2.78,dark,kx,2.08,-2.94,{rx:pi/2,seg:32});
    label(kiln,kx,2.44,-1.51,1.72);
    solid(5.14,8.86,-4.49,-1.18);
    for(let i=0;i<24;i++)C(.109,.109,1.22,i%2?oak:honey,9.47,.12+.22*Math.floor(i/4),-1.95+(i%4)*.23,{rz:pi/2,seg:8});
    solid(8.84,10,-2.1,-1);
    const embers=flat(0x692810);
    B(1.17,1.29,.045,embers,kx,.91,-1.5);
    for(let i=0;i<7;i++)B(.04,1.31,.07,iron,kx+(i-3)*.18,.91,-1.43);
    const glow=new T.PointLight(0xff8028,0,4,2);glow.position.set(kx,.88,-.95);scene.add(glow);
    const flames=[];
    for(let i=0;i<8;i++){
      const f=C(0,.087,.8,i%2?lamp:brass,kx+(i-3.5)*.137,.67,-1.47,{seg:6});
      f.userData.live=true;flames.push(f);
    }
    let shape=-1,color=-1,spin=0,heat=0;
    const finished=[];
    const busy=L("가마가 식는 중이에요.","The kiln is cooling.");
    const start=L("먼저 물레에서 흙을 빚어 보세요.","Shape the clay at the wheel first.");
    const outcome=({shape,color})=>tr(hues[color])+"  "+tr(names[shape]);
    spot({id:"wheel",n:L("모양 빚기","Shape clay"),x:-1,z:.52,r:.58,pick:[-1,.94,-1,1.21,1.88,1.21],fn(){
      if(heat)return busy;
      shape=(shape+1)%3;spin=2;
      for(let i=0;i<3;i++)from[i]=weights[i];
      preview.geometry=forms[shape];
      return tr(names[shape])+"  /  "+tr(L("다시 누르면 모양이 바뀌어요.","Press again to reshape."));
    }});
    spot({id:"glaze",n:L("유약 고르기","Choose glaze"),x:-4,z:.57,r:.62,pick:[-4,.97,-1,2.36,1.24,1.14],fn(){
      if(heat)return busy;
      if(shape<0)return start;
      color=(color+1)%3;marker.visible=true;marker.position.x=-4+(color-1)*.7;
      preview.material=paints[color];preview.visible=true;
      clay.material.color.setHex(colors[color]);clay.material.roughness=.29;
      return outcome({shape,color})+"  /  "+tr(L("옆방 가마로 가세요.","Head to the kiln next door."));
    }});
    spot({id:"kiln",n:L("가마에서 굽기","Fire the pot"),x:7,z:.65,r:.68,pick:[7,1.55,-1.55,3.4,3.1,.36],fn(){
      if(heat)return busy;
      if(shape<0)return start;
      if(color<0)return L("유약을 먼저 골라 주세요.","Choose a glaze first.");
      heat=2.1;clay.visible=marker.visible=preview.visible=false;
      return tr(L("굽는 중","Firing"))+"  /  "+outcome({shape,color});
    }});
    spot({id:"show",n:L("전시대 둘러보기","View collection"),x:2,z:1.12,r:1.08,pick:[2,1.03,-3,2.9,2,1.21],fn(){
      if(!finished.length)return heat?busy:L("여기에 마지막 세 작품을 전시할 수 있어요.","Your last three pieces will be displayed here.");
      return finished.map(outcome).join("  /  ");
    }});
    c.anim((t,dt)=>{
      if(spin>0){
        spin=Math.max(0,spin-dt);stripe.rotation.y+=spin*dt*6;
        const u=Math.min(1,(2-spin)/.62),ease=u*u*(3-2*u);
        for(let i=0;i<3;i++)weights[i]=from[i]+((shape===i?1:0)-from[i])*ease;
        stripe.position.set(-1+.26*Math.sin(stripe.rotation.y),.958,-1+.26*Math.cos(stripe.rotation.y));
      }
      if(!heat)return;
      heat=Math.max(0,heat-dt);
      const power=Math.sin(heat*pi/2.1);
      glow.intensity=power*(4+.5*Math.cos(t*29));
      embers.color.setRGB(.14+power*.85,.025+power*.21,.005);
      for(let i=0;i<flames.length;i++){
        const f=flames[i];f.scale.y=.14+power*(.68+.27*Math.sin(i*4+t*19));f.position.y=.28+f.scale.y/2;
      }
      if(heat)return;
      finished.push({shape,color});if(finished.length>3)finished.shift();
      finished.forEach((p,i)=>{
        const mesh=gallery[[1,0,2][i]];mesh.visible=true;mesh.geometry=forms[p.shape];mesh.material.color.setHex(colors[p.color]);
      });
      Rooms.note(tr(L("전시대에 놓았어요.","Placed on the display."))+"  "+outcome({shape,color}));
      shape=color=-1;weights.fill(0);clay.visible=true;
      clay.material.color.setHex(0xb46e50);clay.material.roughness=.75;
    });
    solid(-3.04,-2.54,-2.96,-2.46);
    c.host({key:"pottery",role:"student",x:-2.79,z:-2.71,dir:.5,top:"#557b70",
      name:L("도예 전공생에게 묻기","Ask the ceramics student"),lines:[
        L("물레를 다시 돌리면 항아리와 병, 사발을 번갈아 빚을 수 있어요.","Turn the wheel again to switch between a jar, vase and bowl."),
        L("실제로는 건조와 초벌에 시간이 오래 걸려요. 여기선 잠깐이면 돼요.","Drying and bisque firing take time in real life. Here it only takes a moment.")
      ]});
  }
});
})();

/* 151 MoA. SNU event 178235 places galleries on 2F and 3F.
   Trusses and channel glass follow moa.js. Dimensions, circulation,
   views and artworks are original interpretations, not a measured plan. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-moa"])return;
const {L}=PlayKit,pi=Math.PI;
const sculpture=L("2층 조각 전시실","2F Sculpture"),light=L("3층 빛 전시실","3F Light");
for(const upper of [false,true]){
  const id=upper?"gw-moalight":"gw-moa",other=upper?"gw-moa":"gw-moalight";
  Rooms.register(id,{
    dong:"151",first:true,batch:true,icon:"🎨",
    n:upper?L("미술관 3층  빛의 숲","MoA 3F  Forest of Light"):L("미술관 2층  매듭","MoA 2F  Knot"),
    sub:upper?L("빛의 숲 사이로 걸어 보세요","Walk between the hanging lights"):
      L("매듭의 색을 바꿔 3층으로 가져가세요","Pick a colour for the knot and take it upstairs"),
    bounds:{x0:-8,x1:8,z0:-7,z1:7},h:5,
    spawn:{x:0,z:5.5,cam:0,pitch:-.035},
    cams:[
      {id:"side",n:upper?L("숲길","Path"):L("옆모습","Profile"),pos:upper?[2,1.65,3]:[3.7,1.75,1.8],look:[0,1.9,-1.35]},
      {id:"colour",n:L("색 바꾸기","Change colour"),use:"palette"},
      {id:"motion",n:upper?L("파동","Wave"):L("회전","Rotate"),use:upper?"wave":"sculpture"},
      {id:"lift",n:upper?sculpture:light,use:"lift"}
    ],
    build(c){
      const {TH:T,scene,mat,tex,box,cyl,panel,solid,spot,low,visitData:data}=c;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const steel=mat(0x263036,.35,{metalness:.34}),ash=mat(0xb97e50,.6),white=mat(0xe4e1d7);
      const led=flat(0xffefce),off={cast:false},sides=[-1,1];
      const colors=[0xff542d,0x14cbbd,0x9664ff];
      const names=[L("노을빛","Sunset"),L("청록빛","Teal"),L("보랏빛","Violet")];
      data.hue??=0;
      const accent=upper?flat(colors[data.hue]):mat(colors[data.hue],.26,{metalness:.18});
      const tile=tex(256,256,(g,w,h)=>{
        g.fillStyle=upper?"#29303d":"#bfbab0";g.fillRect(0,0,w,h);
        let seed=151;
        const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        for(let i=0;i<5000;i++){
          g.fillStyle=i%2?"#fffbef26":"#11141a21";g.fillRect(rand()*w,rand()*h,rand()*3,rand()*2);
        }
        g.strokeStyle="#171a2244";g.strokeRect(0,0,w,h);
      },8,7);
      c.shell({floor:mat(0xffffff,.45,{map:tile}),wall:upper?0x182132:white,ceil:upper?steel:white,
        lights:[],sky:upper?0xbddaff:0xfffaf1,ground:0xd2c2af,amb:upper?.81:1.52,openFront:true});
      const sun=new T.DirectionalLight(0xfff5d9,2);
      sun.position.set(-4,7,-5);scene.add(sun);
      if(!low){
        sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
        Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-9,top:9,near:.1,far:24});
        sun.shadow.normalBias=.018;sun.shadow.bias=-.0003;
      }
      const fill=new T.DirectionalLight(0xffede1,upper?.54:1.35);
      fill.position.set(4,4,6);scene.add(fill);
      // A translucent channel-glass screen with ridgelines behind it.
      const hills=flat(0xffffff,tex(low?768:1536,384,(g,w,h)=>{
        g.scale(w/1536,1);
        const sky=g.createLinearGradient(0,0,0,h);
        sky.addColorStop(0,"#8ac4e6");sky.addColorStop(.6,"#fff5dd");sky.addColorStop(1,"#80938b");
        g.fillStyle=sky;g.fillRect(0,0,1536,h);
        for(let j=0;j<5;j++){
          g.fillStyle=["#99b4c4","#7fa4a8","#658887","#4c716d","#305452"][j];
          g.beginPath();g.moveTo(0,h);
          for(let x=0;x<=1536;x+=2){
            const y=138+j*48+46*Math.sin(.006*x+j*1.3)+21*Math.sin(.021*x+j)+6*Math.sin(.054*x)+j*Math.cos(.71*x);
            g.lineTo(x,y);
          }
          g.lineTo(1536,h);g.fill();
        }
        for(let x=0;x<1536;x+=24){
          g.fillStyle="#e2fcff45";g.fillRect(x,0,21,h);
          g.fillStyle="#ffffff91";g.fillRect(x,0,2,h);
          g.fillStyle="#28454c60";g.fillRect(x+22,0,2,h);
        }
      }));
      panel(16,5,hills,0,2.5,-7);
      const glow=flat(0xffffff,tex(128,128,g=>{
        const grad=g.createRadialGradient(64,64,0,64,64,64);
        grad.addColorStop(0,upper?"#ffffffa8":"#121622b0");grad.addColorStop(1,upper?"#ffffff00":"#12162200");
        g.fillStyle=grad;g.fillRect(0,0,128,128);
      }));
      glow.transparent=true;glow.depthWrite=false;
      if(upper)glow.blending=T.AdditiveBlending;
      let last="";
      function daylight(){
        const h=PlayKit.hour(),wet=PlayKit.rain(),night=h<6||h>=19,dusk=h<8||h>=17;
        const key=[wet,night,dusk].join();
        if(key===last)return;
        last=key;
        hills.color.setHex(night?0x213250:wet?0x97adb8:dusk?0xffb07a:0xffffff);
        sun.color.setHex(wet||night?0xafccff:dusk?0xffac70:0xfff5d9);
        sun.intensity=(night?.18:wet?.76:dusk?1.5:2.35)*(upper?.35:1);
        sun.position.x=h<12?-4:4;
      }
      daylight();
      let next=1;
      c.anim(t=>{if(t>next){daylight();next=t+1;}});
      for(let i=0;i<4;i++){
        const x=-6+i*4;
        box(.19,6.09,.17,steel,x,2.5,-6.78,{rz:(i%2?1:-1)*.685,cast:false});
        box(.1,5,.16,steel,x+2,2.5,-6.82,off);
      }
      for(const y of [.19,4.77])box(16,.31,.38,steel,0,y,-6.75,off);
      for(let i=-6;i<=6;i++){
        box(16,.14,.08,steel,0,4.91,i,off);
        if(i%2===0)for(const s of sides)box(5.8,.04,.061,led,4*s,4.816,i,off);
      }
      // Two recessed doors. Signs face the walker even at phone height.
      function sign(x,y,z,label,back){
        const map=tex(512,128,(g,w,h)=>{
          g.fillStyle="#17232d";g.fillRect(0,0,w,h);
          g.textAlign="center";g.font="bold 53px sans-serif";g.fillStyle="#fffce5";
          g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,256,82,466);
        });
        panel(2.32,.58,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
      }
      for(const back of [true,false]){
        const x=back?0:6,z=back?6.76:-6.45,s=back?-1:1;
        box(2.64,3.34,.42,steel,x,1.67,z,off);
        for(const d of sides){
          box(1.08,2.48,.06,mat(0x869298,.34,{metalness:.34}),x+d*.55,1.25,z+s*.23,off);
          box(.028,2.48,.06,led,x+d*1.115,1.25,z+s*.24,off);
        }
        sign(x,2.90,z+s*.23,back?L("나가는 곳","Exit"):upper?sculpture:light,back);
        solid(x-1.32,x+1.32,z-.29,z+.29);
      }
      spot({id:"exit",x:0,z:6.43,r:.52,n:L("미술관 나가기","Leave MoA"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:6,z:-6.1,r:1,n:upper?sculpture:light,fn(){IndoorAccess.goFloor(id,other);return false;}});
      // A colour applied here also lights the other gallery until the visit ends.
      box(.78,.99,.6,steel,2.75,.495,3.5);
      for(let i=0;i<3;i++)cyl(.088,.088,.048,flat(colors[i]),2.52+i*.23,1.017,3.5,off);
      box(.73,.06,.02,accent,2.75,.84,3.81,off);
      solid(2.36,3.14,3.2,3.8);
      function colour(){
        const hex=colors[data.hue];accent.color.setHex(hex);
        if(upper)glow.color.setHex(hex);
      }
      colour();
      spot({id:"palette",x:2.75,z:3.88,n:L("작품 색 바꾸기","Change artwork colour"),fn(){
        data.hue=(data.hue+1)%3;colour();return names[data.hue];
      }});
      for(const s of sides){
        for(const d of sides)box(.13,.42,.7,steel,s*5.45+d,.21,4.25);
        for(let i=-2;i<=2;i++)box(2.8,.105,.146,ash,s*5.45,.47,4.25+i*.16);
        solid(s*5.45-1.4,s*5.45+1.4,3.85,4.65);
      }
      if(!upper){
        // A continuous enamel tube, balanced on a low turntable.
        panel(5,5,glow,0,.006,-1,{rx:-pi/2});
        cyl(1.68,1.68,.16,steel,0,.08,-1,{seg:48});
        cyl(1.6,1.6,.12,white,0,.22,-1,{seg:48});
        cyl(.13,.19,1.4,steel,0,.94,-1);
        const knot=c.add(new T.Mesh(new T.TorusKnotGeometry(1.02,.195,low?112:220,low?10:18,2,3),accent),0,1.99,-1);
        knot.userData.live=true;
        solid(-1.48,1.48,-2.48,.48);solid(-.82,.82,-2.68,.68);solid(-1.68,1.68,-1.82,-.18);
        let target=0;
        c.anim((t,dt)=>{knot.rotation.y+=(target-knot.rotation.y)*(1-Math.exp(-3*dt));});
        spot({id:"sculpture",x:0,z:.82,n:L("매듭 돌리기","Turn the knot"),fn(){
          target+=pi/3;return L("끊어지지 않는 한 줄이에요. 옆으로 걸으며 끝을 찾아보세요.","One continuous line. Walk around it and try to find an end.");
        }});
        // Reliefs made from overlapping wooden fins on opposite walls.
        for(const s of sides){
          box(.17,3.4,7,steel,s*7.79,2.36,-1,off);
          for(let i=0;i<48;i++){
            const h=1.6+1.19*Math.sin(.17*i+s);
            box(.27,h,.098,i%5===0?accent:ash,s*7.59,2.36+.29*Math.sin(.35*i),-4.19+.136*i,{ry:.26,cast:false});
          }
          solid(s*7.4,s*8,-4.5,2.5);
        }
        spot({id:"lighting",x:-7.2,z:-1,n:L("벽면 조명 전환","Switch wall lighting"),fn(){
          fill.intensity=fill.intensity>1?.45:1.35;
          return L("나무 사이로 보이는 색을 따라가 보세요.","Follow the colour between the wooden fins.");
        }});
      }else{
        // One animated instanced mesh. The centre aisle and two cross aisles
        // remain clear. Floor halos are cheap even with shadows disabled.
        const rows=[-4.35,-1.35,1.65],count=low?16:32;
        // Frosted tube, dim cap and bright tip in one small shared texture.
        accent.map=tex(32,128,(g,w,h)=>{
          const shade=g.createLinearGradient(0,0,0,h);
          for(const [stop,col] of [[0,"#434343"],[.23,"#777"],[.78,"#ddd"],[.95,"#fff"],[1,"#aaa"]])
            shade.addColorStop(stop,col);
          g.fillStyle=shade;g.fillRect(0,0,w,h);
          for(let i=0;i<4;i++){
            g.fillStyle="#ffffff4d";g.fillRect(1+i*8,0,1,h);
          }
        });
        const rods=c.add(new T.InstancedMesh(new T.CylinderGeometry(.033,.033,1,8),accent,6*count),0,0,0,off);
        rods.userData.live=true;rods.frustumCulled=false;
        rods.instanceMatrix.setUsage(T.DynamicDrawUsage);
        const tmp=new T.Object3D();
        for(const s of sides)for(const z of rows){
          box(4.9,.14,.85,steel,s*3.8,.07,z,off);
          box(4.9,.15,.85,steel,s*3.8,4.85,z,off);
          panel(7.6,3.3,glow,s*3.8,.007,z,{rx:-pi/2});
          solid(s*3.8-2.45,s*3.8+2.45,z-.425,z+.425);
        }
        let phase=0,running=true;
        function ripple(){
          let i=0;
          for(const s of sides)for(const z of rows)for(let j=0;j<count;j++){
            const f=j/(count-1),a=f*9+phase+s*z;
            const h=2.74+1.08*Math.sin(a)+.33*Math.cos(a*2+z);
            tmp.position.set(s*(1.48+4.64*f),4.79-h/2,z+.28*Math.sin(f*11));
            tmp.scale.y=h;tmp.updateMatrix();rods.setMatrixAt(i++,tmp.matrix);
          }
          rods.instanceMatrix.needsUpdate=true;
        }
        ripple();
        c.anim((t,dt)=>{if(running){phase+=dt*1.55;ripple();}});
        spot({id:"wave",x:1.25,z:1.65,n:L("파동 멈추기 또는 재생","Pause or resume the wave"),fn(){
          running=!running;return running?L("빛이 다시 흘러요.","The lights are moving again."):L("멈춘 파도 사이를 걸어 보세요.","Walk between the frozen waves.");
        }});
        for(const s of sides)for(let i=0;i<48;i++)
          box(.07,.04,.19,i%6?led:accent,s*7.91,2.29+1.22*Math.sin(i*.22+s),-5.94+i*.25,off);
      }
      c.host({key:id,role:"grad",top:"#355870",x:-2.65,z:3.44,dir:.65,
        name:L("전시 안내원과 대화","Talk to the gallery guide"),
        lines:[upper?L("오른쪽 첫 줄에서 빛을 멈추고 옆길로 들어가 보세요.","Pause the first row on your right and take a side path."):
          L("오른쪽 버튼으로 매듭을 물들여 보세요. 3층에서도 고른 색이 이어져요.","Use the buttons on your right to tint the knot. Your colour follows you upstairs."),
          L("창가 오른쪽에 다른 층으로 가는 엘리베이터가 있어요.","The lift is on the right by the window.")]});
      solid(-2.83,-2.47,3.25,3.63);
    }
  });
}
})();

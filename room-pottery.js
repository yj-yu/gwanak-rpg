/* 52동 210호 물레실.
   Source: www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=117965 (2013, three photos of the ceramics studio: class, wheel work, shelves).
   From the photos: cream walls, a floor whitened by kaolin, hung twin tube lights, plywood shelves on black rods packed with
   white bisque, grey tube racks on casters, electric wheels with a grey steel body and yellow splash pan, white plastic chairs, blinds.
   The wood fired kiln of the article stands outside. The electric kiln room next door is an estimate, like the 9.3 x 7.8 m plan.
   Firing in two seconds is for play. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pottery"])return;
const {L}=PlayKit,pi=Math.PI;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const wheel=L("물레","Wheel"),glaze=L("유약","Glaze"),kiln=L("가마","Kiln"),
  show=L("전시대","Display"),exit=L("출구","Exit");
const guide=(id,n,pitch,yaw=0)=>({id,n,walk:id,pitch,yaw});
const X0=-5.4,WX=4,X1=8.3,Z0=-4,Z1=3.8,H=3.2,KX=6.2,KZ=-3.28;
Rooms.register("gw-pottery",{
  dong:"52",floor:2,first:true,batch:true,icon:"🏺",n:L("52동 210호 물레실","Ceramics Studio 210"),
  kits:["in-art-craft","indoor","indoor-fix","indoor-door"],
  sub:L("물레로 빚고 유약을 골라 옆방 가마에서 구워 보세요","Shape the clay, choose a glaze and fire it next door"),
  bounds:{x0:X0,x1:X1,z0:Z0,z1:Z1},h:H,spawn:{x:-1,z:2.75,cam:0,pitch:.10},
  cams:[guide("wheel",wheel,.60),guide("glaze",glaze,.42),guide("kiln",kiln,.20),
        guide("show",show,.26),guide("exit",exit,0,pi)],
  build(c){
    const {TH:T,scene,mat:M,box:B,cyl:C,panel:P,solid,spot,add,low,surf,part}=c,A=ArtRooms(c);
    let seed=210;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false}),off={cast:false};
    const put=(id,x,y,z,o={})=>part(id,x,y,z,{age:.08,...o});
    const cream=surf("paint",{c:0xece6d2}),white=surf("paint",{c:0xeeece6}),galv=M(0xa9aeb0,.42,{metalness:.6}),ink=M(0x1d1f21,.5),tube=flat(0xfffaf0);
    studio();
    /* ── 방: 바닥, 벽, 창, 등, 물레, 선반 ── */
    function studio(){
      const cx=(X0+X1)/2,W=X1-X0,D=Z1-Z0,cz=(Z0+Z1)/2;
      A.quads([[X0,WX,Z0,Z1]],surf("conc",{c:0xbdbeb7}),{floor:true});A.quads([[WX,X1,Z0,Z1]],surf("conc",{c:0xa3a29b}),{floor:true});
      B(W+.4,.12,D+.4,white,cx,H+.06,cz,off);B(.34,.42,D,white,-1,H-.21,cz,off);B(.5,.34,D-.4,white,WX-.42,H-.17,cz,off);// 보와 네모 덕트
      B(W+.4,H,.2,cream,cx,H/2,Z1+.1);B(.2,H,D,cream,X1+.1,H/2,cz);
      // 뒷벽: 가로로 긴 창과 흰 블라인드. 한 칸만 걷혀 숲이 보인다
      const wx0=-4.9,wx1=3.5,y0=1.0,y1=2.72;B(W+.4,y0,.2,cream,cx,y0/2,Z0-.1);B(W+.4,H-y1,.2,cream,cx,(H+y1)/2,Z0-.1);B(wx0-X0+.2,y1-y0,.2,cream,(X0-.2+wx0)/2,(y0+y1)/2,Z0-.1);B(X1+.2-wx1,y1-y0,.2,cream,(X1+.2+wx1)/2,(y0+y1)/2,Z0-.1);
      B(wx1-wx0,.04,.30,white,(wx0+wx1)/2,y0+.02,Z0-.03);const n=7,w=(wx1-wx0)/n,blind=A.out(flat(0xf3f1e8));
      for(let i=0;i<=n;i++)B(.055,y1-y0,.08,white,wx0+w*i,(y0+y1)/2,Z0-.13,off);for(const y of [y0+.06,y1-.03])B(wx1-wx0,.05,.08,white,(wx0+wx1)/2,y,Z0-.13,off);
      for(let i=0;i<n;i++){const x=wx0+w*(i+.5),h=i===2?.42:i===5?1.1:y1-y0-.06;B(w-.03,h,.012,blind,x,y1-.02-h/2,Z0-.055,off);B(w-.02,.05,.05,white,x,y1-.02,Z0-.05,off);B(w-.05,.022,.022,white,x,y1-.02-h,Z0-.055,off);for(let k=1;k<h/.24;k++)B(w-.04,.004,.004,white,x,y1-.02-k*.24,Z0-.047,off);c.window(x,y1-h/2-.02,Z0-.04,w-.05,h,{ry:0});}
      // 서쪽 끝벽: 검은 틀 창 둘
      const zs=[-2.35,1.55],ww=1.9;let a=Z0;for(const z of [...zs,null]){const b=z==null?Z1:z-ww/2;B(.2,H,b-a,cream,X0-.1,H/2,(a+b)/2);if(z!=null){B(.2,.95,ww,cream,X0-.1,.475,z);B(.2,H-2.6,ww,cream,X0-.1,(H+2.6)/2,z);B(.28,.035,ww+.06,white,X0-.07,.965,z,off);a=z+ww/2;
        for(const k of [-1,0,1])B(.07,1.65,.05,ink,X0-.12,1.775,z+k*(ww/2-.025),off);for(const y of [.99,2.0,2.575])B(.07,.05,ww,ink,X0-.12,y,z,off);c.window(X0-.05,1.78,z,ww-.1,1.5,{ry:pi/2,sky:1});}}
      A.sky(-48,5,0,110,40,pi/2,14);A.sky(0,5,-52,110,40,0,14);A.woods([-13,-9.6,-6,1.5,-9,9],90,2.6,{seed:52,ry:pi/2});A.woods([-9,9,-6,1.6,-13,-9.4],70,2.8,{seed:21});
      // 가마실 사이 벽, 문구멍
      for(const [p,q] of [[Z0,1.15],[2.65,Z1]]){B(.2,H,q-p,cream,WX,H/2,(p+q)/2);c.partition(WX-.1,WX+.1,p,q);}B(.2,H-2.25,1.5,cream,WX,(H+2.25)/2,1.9);
      for(const z of [1.15,2.65])B(.26,2.25,.06,M(0x7d8387,.45),WX,1.125,z);B(.26,.06,1.56,M(0x7d8387,.45),WX,2.25,1.9);B(.045,2.12,.72,M(0x8d9a9c,.5),WX+.50,1.07,1.13,{ry:pi/2});solid(WX+.1,WX+.9,1.05,1.2);
      A.sign([kiln],WX-.11,2.52,1.9,.9,.24,{ry:-pi/2,bg:"#a23a24",fg:"#ffffff"});A.sign([L("210호 물레실","210 Ceramics Studio")],WX+.11,2.52,1.9,1.2,.24,{ry:pi/2,bg:"#26405a",fg:"#ffffff"});
      // 두 등짜리 흰 갓 형광등, 카세트 에어컨
      for(const x of [-4.1,-2.35,.55,2.4])for(const z of [-2.7,-.2,2.2]){const y=H-.34;B(1.3,.055,.10,white,x,y,z,off);B(1.3,.012,.28,white,x,y-.03,z,{...off,rx:0});for(const s of [-1,1]){B(1.3,.012,.09,white,x,y-.052,z+s*.165,{...off,rx:s*.5});C(.013,.013,1.2,tube,x,y-.06,z+s*.07,{rz:pi/2,seg:8,cast:false});C(.008,.008,.30,white,x+s*.45,y+.16,z,{seg:6,cast:false});}c.lamp(x,y-.08,z,1.2,.2,{c:0xfffaf0,i:7,down:1});}
      for(const z of [-2.6,.2,2.6]){const x=6.2,y=H-.10;B(1.3,.05,.2,white,x,y,z,off);for(const s of [-1,1])C(.013,.013,1.2,tube,x,y-.04,z+s*.06,{rz:pi/2,seg:8,cast:false});c.lamp(x,y-.06,z,1.2,.2,{c:0xfffaf0,i:7,down:1});}
      put("ac-cassette",-2.9,H,1.05,{age:.04});put("ac-cassette",1.5,H,1.05,{age:.04});
      // 문
      put("door-wood",-1,0,Z1,{yaw:pi,c:0xd9cfbd});A.sign([exit],-1,2.42,Z1-.012,.62,.18,{ry:pi,bg:"#148a4a",fg:"#ffffff",glow:1});
      // 물레와 흰 의자, 물통, 스탠드
      const seat=(x,z,yaw)=>{put("chair-stack",x,0,z,{yaw,c:0xe8e6df});solid(x-.24,x+.24,z-.26,z+.26);};
      const W8=[[-4.6,-3.12,0],[-3.2,-3.12,0],[-1.75,-3.12,0],[-.3,-3.12,0],[-4.5,1.95,pi],[-3.05,1.95,pi],[.75,2.05,pi]];
      W8.forEach(([x,z,yaw],i)=>{put("wheel-elec",x,0,z,{yaw,c:i%3===2?0xe8e6df:0xe39a2b});solid(x-.34,x+.34,z-.32,z+.32);seat(x+.04,z+(yaw?-1:1)*.74,yaw+pi+(i%3-1)*.18);if(i%2)put("bucket",x-.48,0,z+(yaw?-.1:.1),{c:[0xe4e4df,0x7f8a92,0x2f5f9e][i%3]});if(i%3===0)put("pot-cyl",x,.50,z,{c:0x9a8672,s:.9});if(i===1)put("pot-bowl",x,.50,z,{c:0x9a8672,s:.8});if(i<4&&i%2===0)put("lamp-clamp",x+.36,1.05,Z0+.06,{yaw:.2});});
      put("wheel-elec",-1,0,-1,{c:0xe39a2b});solid(-1.34,-.66,-1.32,-.70);put("bucket",-1.52,0,-1.05,{c:0xe4e4df});put("bats",-.36,0,-1.22);solid(-1.68,-1.34,-1.22,-.88);
      // 벽 선반(검은 봉과 합판)에 초벌 기물
      const kinds=["pot-tea","pot-cup","pot-bowl","pot-cyl","pot-jar","plates","pot-bottle"],tone=[0xeeebe4,0xe8e2d6,0xf1f0ea,0xe2d8c8,0xeae6dc,0xdccfbd,0x9fb3a0,0x6b4a33];
      const wide={"pot-tea":.14,"pot-cup":.10,"pot-bowl":.33,"pot-cyl":.13,"pot-jar":.22,plates:.25,"pot-bottle":.18,"pot-moon":.32};
      function pots(x,y,z,len,ry,deep,moon){// 선반 한 단을 채운다
        const ax=Math.cos(ry),az=-Math.sin(ry),group=rand()<.55?kinds[rand()*7|0]:null;let u=-len/2+.05;
        while(u<len/2-.08){const id=moon&&rand()<.5?"pot-moon":group||kinds[rand()*7|0],k=.82+.28*rand(),w=wide[id]*k;if(u+w>len/2-.02)break;const t=tone[rand()<.86?rand()*6|0:6+(rand()*2|0)];
          for(const d of w<.16&&deep>.24?[-.07,.075]:[0]){const px=u+w/2,dz=d*(deep/.30)+(rand()-.5)*.02;put(id,x+px*ax+dz*Math.sin(ry),y,z+px*az+dz*Math.cos(ry),{s:k,yaw:rand()*6.28,c:t,age:.03});}u+=w+.008+rand()*.022;}
      }
      const hang=(x,z,len,ry)=>{put("shelf-hang",x,0,z,{yaw:ry,size:[len,1,1]});for(let i=0;i<5;i++)pots(x+Math.sin(ry)*.17,.422+.36*i,z+Math.cos(ry)*.17,len-.3,ry,.30,i===4||i===1);};
      hang(-4.62,Z1,1.5,pi);hang(-3.08,Z1,1.5,pi);hang(.95,Z1,1.6,pi);hang(2.58,Z1,1.6,pi);hang(WX-.1,-1.95,1.8,-pi/2);hang(WX-.1,-.12,1.8,-pi/2);
      solid(X0,-2.3,Z1-.34,Z1);solid(.1,WX,Z1-.34,Z1);solid(WX-.44,WX,-2.9,.85);
      const cart=(x,z,ry)=>{put("rack-cart",x,0,z,{yaw:ry});for(let i=0;i<6;i++)for(const d of [-.14,.14])pots(x+Math.sin(ry)*d,.216+.28*i,z+Math.cos(ry)*d,1.16,ry,.27,i===5);};
      cart(1.35,-3.55,0);cart(2.72,-3.55,0);solid(.68,3.38,Z0,-3.2);cart(7.86,.7,-pi/2);cart(7.86,2.1,-pi/2);solid(7.5,X1,0,2.8);
      // 유약 탁자와 작업대, 흙 봉지
      put("table-work",-4,0,-.95,{size:[1.9,.74,.8]});solid(-4.95,-3.05,-1.35,-.55);
      put("table-work",2.45,0,2.35,{size:[1.7,.74,.8]});solid(1.6,3.3,1.95,2.75);put("clay-tools",2.1,.742,2.2);put("bats",2.95,.742,2.4,{s:.9});put("pot-bowl",2.5,.742,2.5,{c:0x9a8672,s:.9});seat(2.2,1.55,.1);
      for(const [x,y,z,r] of [[-4.6,.217,-.95,.1],[-4.2,.217,-.9,-.1],[-4.42,.357,-.93,.3],[-3.6,.217,-.98,.05],[2.1,.217,2.35,0],[2.5,.217,2.3,.2]])put("clay-bag",x,y,z,{yaw:r});
      put("bucket",3.05,.217,2.35,{c:0x2f5f9e,s:.9});put("lamp-clamp",-4.88,.74,-1.25,{yaw:.7});
    }

    spot({id:"exit",n:exit,x:-1,z:2.95,r:.42,pick:[-1,1.1,Z1-.02,1.1,2.2,.2],fn(){Rooms.close();return false;}});
    // Revolve both sides of the clay wall so the lip and interior remain
    // visible from above. The wheel, the preview and the display share them.
    const profiles=[
      [[.16,0],[.16,.05],[.3,.14],[.4,.29],[.41,.45],[.36,.6],[.23,.73],[.17,.77],[.17,.82]],
      [[.15,0],[.16,.06],[.26,.14],[.31,.32],[.29,.51],[.19,.64],[.1,.72],[.1,.99],[.14,1.05]],
      [[.16,0],[.16,.07],[.26,.09],[.34,.14],[.41,.21],[.47,.32],[.49,.39],[.5,.46],[.52,.49]]
    ];
    const forms=profiles.map(q=>{
      const path=[[0,0],...q,...q.slice(1).reverse().map(([r,y])=>[r-.032,y]),[0,.06]];
      return new T.LatheGeometry(path.map(([r,y])=>new T.Vector2(r,y)),low?26:40);
    });
    const colors=[0x7fa893,0x2f4f86,0xf1ede0],paints=colors.map(col=>M(col,.16)),SIZE=.36;
    const names=[L("달항아리","Moon jar"),L("긴목병","Long-neck vase"),L("사발","Bowl")];
    const hues=[L("청자빛","Celadon"),L("쪽빛","Indigo"),L("백자빛","Porcelain white")];
    const pot=(i,m,x,y,z,k)=>{
      const o=add(new T.Mesh(forms[i],m),x,y,z);o.scale.setScalar(k);return o;
    };
    // Glaze buckets on the table, a strip of fired test tiles behind them
    for(let i=0;i<3;i++){const x=-4+(i-1)*.56;put("bucket",x,.742,-1.0,{c:0xe4e4df,s:.82});C(.112,.112,.01,paints[i],x,.918,-1.0,{seg:24,cast:false});
      for(let k=0;k<3;k++)B(.05,.09,.012,paints[i],x+(k-1)*.07,.80,-.70,{rx:-.35});}
    A.sign([glaze],-4,.62,-.545,.5,.14,{bg:"#26405a",fg:"#ffffff"});
    const marker=B(.17,.012,.05,M(0xe39a2b,.4),-4.56,.75,-.60);marker.userData.live=true;marker.visible=false;
    // The wheel alone morphs between equal-length lathe profiles.
    const lump=forms[0].clone().scale(1,.23,1);
    for(const attr of ["position","normal"])lump.morphAttributes[attr]=forms.map(g=>g.attributes[attr]);
    const clay=add(new T.Mesh(lump,new T.MeshStandardMaterial({color:0x9a8672,roughness:.42})),-1,.50,-1);
    clay.scale.setScalar(SIZE);clay.userData.live=true;
    const weights=clay.morphTargetInfluences,from=[0,0,0];
    const preview=pot(0,paints[0],-3.28,.742,-.80,.24);
    preview.userData.live=true;preview.visible=false;
    const stripe=B(.02,.006,.10,M(0x7a6857,.5),-1,.503,-.88);stripe.userData.live=true;
    // Display: a plywood table with a white backdrop and three banding wheels
    put("table-work",2,0,-.75,{size:[1.8,.74,.72]});solid(1.1,2.9,-1.12,-.38);A.sign([show],2,.62,-.385,.6,.14,{bg:"#26405a",fg:"#ffffff"});
    B(1.7,.66,.012,surf("paint",{c:0xf4f3ee}),2,1.08,-1.05);B(1.74,.025,.025,A.steel,2,1.41,-1.05,off);for(const s of [-1,1])B(.02,.68,.02,A.steel,2+s*.86,1.08,-1.06,off);
    const gallery=[];
    for(let i=0;i<3;i++){
      const x=2+(i-1)*.52;
      C(.05,.08,.05,ink,x,.767,-.72);C(.14,.14,.014,A.steel,x,.80,-.72,{seg:28});
      const piece=pot(0,new T.MeshStandardMaterial({roughness:.16}),x,.807,-.72,SIZE);
      piece.userData.live=true;piece.visible=false;gallery.push(piece);
    }
    // Kiln room: two electric kilns. The left one opens after firing.
    put("kiln-elec",KX,0,KZ);put("kiln-elec",KX+1.45,0,KZ);put("kiln-door",KX+1.45-.45,.60,KZ+.52);solid(KX-.55,KX+2.1,Z0,KZ+.62);solid(KX-.75,KX-.35,KZ+.5,KZ+1.36);
    C(.07,.07,H-2.05,galv,KX,(H+2.05)/2,KZ,{seg:14,cast:false});C(.07,.07,H-2.05,galv,KX+1.45,(H+2.05)/2,KZ,{seg:14,cast:false});
    B(.9,1.5,.42,M(0x8b929b,.5),4.7,.75,-3.7);for(let i=0;i<9;i++)B(.42,.022,.36,surf("plaster",{c:0xc9bfa6}),4.7,1.515+i*.026,-3.7,{ry:(i%3-1)*.05});solid(4.1,5.2,Z0,-3.45);
    A.sign([{t:L("고온 주의","Hot surface"),s:1.1},{t:L("구운 뒤 100도 아래에서 엽니다","Open below 100°C after firing"),s:.7}],KX+.725,2.36,Z0+.012,1.12,.36,{bg:"#f2c230",fg:"#1d1f21"});
    const door=c.partMesh("kiln-door");door.position.set(KX-.45,.60,KZ+.52);scene.add(door);door.userData.live=true;const AJAR=-1.92;door.rotation.y=AJAR;
    const embers=flat(0x3a1a10),core=P(.55,.69,embers,KX,1.05,KZ-.285);core.userData.live=true;
    const eye=flat(0x2a1a12),peep=C(.018,.018,.004,eye,.45,.45,.128,{to:door,rx:pi/2,seg:14,cast:false});peep.userData.live=true;
    const inside=pot(0,new T.MeshStandardMaterial({roughness:.2,emissive:0xff5a14,emissiveIntensity:0}),KX,.71,KZ+.02,.27);inside.userData.live=true;inside.visible=false;
    let shape=-1,color=-1,spin=0,heat=0;
    const finished=[];
    const busy=L("가마가 식는 중이에요.","The kiln is cooling.");
    const start=L("먼저 물레에서 흙을 빚어 보세요.","Shape the clay at the wheel first.");
    const outcome=({shape,color})=>tr(hues[color])+"  "+tr(names[shape]);
    spot({id:"wheel",n:L("모양 빚기","Shape clay"),x:-1,z:.12,r:.58,pick:[-1,.5,-1,.8,1.1,.9],fn(){
      if(heat)return busy;
      shape=(shape+1)%3;spin=2;
      for(let i=0;i<3;i++)from[i]=weights[i];
      preview.geometry=forms[shape];
      return tr(names[shape])+"  /  "+tr(L("다시 누르면 모양이 바뀌어요.","Press again to reshape."));
    }});
    spot({id:"glaze",n:L("유약 고르기","Choose glaze"),x:-4,z:.28,r:.62,pick:[-4,.8,-.95,1.9,1.0,.9],fn(){
      if(heat)return busy;
      if(shape<0)return start;
      color=(color+1)%3;marker.visible=true;marker.position.x=-4+(color-1)*.56;
      preview.material=paints[color];preview.visible=true;
      clay.material.color.setHex(colors[color]);clay.material.roughness=.2;
      return outcome({shape,color})+"  /  "+tr(L("옆방 가마로 가세요.","Head to the kiln next door."));
    }});
    spot({id:"kiln",n:L("가마에서 굽기","Fire the pot"),x:KX+.25,z:-1.0,r:.68,pick:[KX,1.0,KZ,1.2,2.0,1.4],fn(){
      if(heat)return busy;
      if(shape<0)return start;
      if(color<0)return L("유약을 먼저 골라 주세요.","Choose a glaze first.");
      heat=2.6;clay.visible=marker.visible=preview.visible=false;
      inside.geometry=forms[shape];inside.material.color.setHex(colors[color]);inside.visible=true;
      return tr(L("굽는 중","Firing"))+"  /  "+outcome({shape,color});
    }});
    spot({id:"show",n:L("전시대 둘러보기","View collection"),x:2,z:.62,r:.9,pick:[2,1.0,-.75,1.8,1.5,.9],fn(){
      if(!finished.length)return heat?busy:L("여기에 마지막 세 작품을 전시할 수 있어요.","Your last three pieces will be displayed here.");
      return finished.map(outcome).join("  /  ");
    }});
    c.anim((t,dt)=>{
      if(spin>0){
        spin=Math.max(0,spin-dt);stripe.rotation.y+=spin*dt*6;
        const u=Math.min(1,(2-spin)/.62),ease=u*u*(3-2*u);
        for(let i=0;i<3;i++)weights[i]=from[i]+((shape===i?1:0)-from[i])*ease;
        stripe.position.set(-1+.09*Math.sin(stripe.rotation.y),.503,-1+.09*Math.cos(stripe.rotation.y));
      }
      if(!heat)return;
      heat=Math.max(0,heat-dt);
      // The door swings shut, the coils glow through the peephole, then it opens on a cooling pot.
      const t1=2.6-heat,shut=Math.min(1,t1/.45)*Math.min(1,heat/.55),e=shut*shut*(3-2*shut),power=Math.min(1,Math.max(0,(t1-.3)/.6))*(heat<.5?heat/.5:1);
      door.rotation.y=AJAR*(1-e);
      embers.color.setRGB(.14+power*.95,.04+power*.30,.02+power*.05);eye.color.setRGB(.16+power,.08+power*.45,.05+power*.12);
      inside.material.emissiveIntensity=power*.9;
      if(heat)return;
      inside.visible=false;
      finished.push({shape,color});if(finished.length>3)finished.shift();
      finished.forEach((p,i)=>{
        const mesh=gallery[[1,0,2][i]];mesh.visible=true;mesh.geometry=forms[p.shape];mesh.material.color.setHex(colors[p.color]);
      });
      Rooms.note(tr(L("전시대에 놓았어요.","Placed on the display."))+"  "+outcome({shape,color}));
      shape=color=-1;weights.fill(0);clay.visible=true;
      clay.material.color.setHex(0x9a8672);clay.material.roughness=.42;
    });
    solid(-2.46,-2.02,-1.62,-1.18);
    c.host({key:"pottery",role:"student",x:-2.24,z:-1.4,dir:.6,top:"#557b70",
      name:L("도예 전공생에게 묻기","Ask the ceramics student"),lines:[
        L("물레를 다시 돌리면 항아리와 병, 사발을 번갈아 빚을 수 있어요.","Turn the wheel again to switch between a jar, vase and bowl."),
        L("실제로는 건조와 초벌에 시간이 오래 걸려요. 여기선 잠깐이면 돼요.","Drying and bisque firing take time in real life. Here it only takes a moment.")
      ]});
    A.done();
  }
});
})();

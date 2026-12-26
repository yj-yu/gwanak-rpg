/* 자하연식당(109동) 2층 학생식당과 3층 교직원식당. 층과 운영은 생협 안내(snuco.snu.ac.kr/식당안내: 2층 268석, 3층 148석).
   3층 창가의 짙은 갈회색 미닫이창과 굵은 가로틀, 밝은 참나무 식탁, 단추 누빈 나무 의자, 상자 칸막이와 2층의 분홍 식판, 흰 상판은
   https://place.map.kakao.com/16045596 의 사진을 눈으로 보고 맞췄다. 방의 폭과 줄 수, 배식대, 천장은 어림이다.
   차와 메뉴 고르기, 승강기, 연못 풍경은 이 방의 놀이라서 식비나 저장에 영향이 없다. 부품 묶음은 tools/blender/kit/in_food.py */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-jahayeon"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1],off={cast:false};
const en=()=>window.I18N?.lang==="en",say=s=>en()&&window.I18N.t?I18N.t(s):s;
const student=L("자하연 2층 학생식당","Jahayeon 2F Student Dining");
const staff=L("자하연 3층 교직원식당","Jahayeon 3F Faculty and Staff Dining");
const pond=L("자하연 물가","Pond view");
for(const upper of [false,true]){
  const id=upper?"gw-staffdining":"gw-jahayeon",other=upper?"gw-jahayeon":"gw-staffdining";
  const counter=upper?L("찻잎 고르기","Choose tea"):L("메뉴 고르기","Choose lunch");
  const seat=upper?L("창가 찻상","Tea table"):L("창가 자리","Window seat");
  const lift=upper?L("2층 학생식당","2F Student Dining"):L("3층 교직원식당","3F Staff Dining");
  Rooms.register(id,{
    dong:"109",floor:upper?3:2,n:upper?staff:student,icon:"🍲",first:true,batch:true,
    kits:upper?["in-food","indoor-fix","indoor-door","indoor-floor","indoor-small"]:["in-food","in-food-serve","indoor-fix","indoor-door","indoor-floor"],
    sub:L("왼쪽에서 고르고 창가에서 맛보세요","Choose at the left counter and try it by the window"),
    h:2.8,bounds:{x0:-10,x1:10,z0:-7,z1:7},
    spawn:{x:0,z:4.93,cam:0,pitch:.08},liftSpawn:{x:8,z:4.9,cam:.74,pitch:.09},
    cams:[
      {id:"order",walk:"order",n:counter,pitch:.12},
      {id:"seat",walk:"seat",n:seat,pitch:.44},
      {id:"view",walk:"view",n:pond,pitch:upper?.38:.26},
      {id:"lift",walk:"lift",n:lift,yaw:pi,pitch:-.05},
      {id:"exit",walk:"exit",n:L("출구","Exit"),yaw:pi,pitch:-.05}
    ],
    build(c){
      const {TH:T,box:B,mat:M,panel:P,solid,spot,visitData:data}=c,H=2.8;
      const put=(id,x,y,z,o)=>c.part(id,x,y,z,Object.assign({age:.06},o));
      let seed=109;
      const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const FRAME=0x5a5148,OAKT=0xc99a5a,CREAM=0xcdbf9f,STEEL=0xc9cdcf,DARK=0x2b2f33;
      const options=upper?[L("녹차","Green tea"),L("유자차","Citron tea")]:[L("오늘의 정식","Set meal"),L("치즈돈가스","Cheese cutlet")];
      // 글자판 한 장: 이름판, 고를 것 둘, 승강기, 출구, 층 표시
      const R={name:[0,0,512,96],a:[0,96,512,96],b:[0,192,512,96],lift:[512,0,512,96],exit:[512,96,256,96],floor:[768,96,256,96],week:[512,192,220,300],note:[732,192,292,150]};
      const ink=upper?"#4a3020":"#1f5c49",paper=upper?"#f4ead6":"#f3f5f3";
      const sheet=c.tex(1024,512,g=>{
        const put=(r,bg,fg,s,px)=>{g.fillStyle=bg;g.fillRect(...r);g.fillStyle=fg;g.font="800 "+px+"px system-ui,sans-serif";g.textAlign="center";g.fillText(say(s),r[0]+r[2]/2,r[1]+r[3]*.68,r[2]-24);};
        put(R.name,ink,"#fff",upper?L("차 한 잔","Tea service"):L("자하연 한 그릇","Jahayeon Kitchen"),52);
        put(R.a,paper,ink,options[0],50);put(R.b,paper,ink,options[1],50);
        put(R.lift,"#25313a","#fff",lift,46);put(R.exit,"#1f7a4c","#fff",L("출구","Exit"),46);put(R.floor,"#25313a","#ffd98a",upper?"3F":"2F",52);
        g.fillStyle="#fdfdfb";g.fillRect(...R.week);g.fillStyle=ink;g.fillRect(512,192,220,42);g.fillStyle="#fff";g.font="800 24px system-ui,sans-serif";g.fillText(say(L("주간 식단","This week")),622,222,200);
        for(let i=0;i<5;i++)for(let j=0;j<6;j++)for(let k=0;k<3;k++){g.fillStyle=j?"#5a646c":ink;g.fillRect(524+i*41,246+j*40+k*9,16+rand()*17,4);}
        g.fillStyle="#fbf8ef";g.fillRect(...R.note);g.fillStyle="#3a3a38";g.font="700 21px system-ui,sans-serif";
        [L("다 드신 식판은 퇴식구로","Trays go to the return window"),L("물과 수저는 직접 챙겨 주세요","Help yourself to water and cutlery"),L("창문은 가볍게 여닫아 주세요","Please open the windows gently")].forEach((s,i)=>g.fillText(say(s),878,236+i*42,276));
      });
      const print=flat(0xffffff,sheet);
      function card(w,h,r,x,y,z,ry=0){
        const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;
        for(let i=0;i<4;i++)u.setXY(i,(r[0]+u.getX(i)*r[2])/1024,1-(r[1]+r[3]-u.getY(i)*r[3])/512);
        return c.add(new T.Mesh(g,print),x,y,z,{ry,cast:false});
      }
      // 틀: 바닥, 천장, 세 벽
      const floor=c.floor(P(20,14,upper?c.surf("deco-oak",{c:0xd9b48a}):c.surf("porcelain",{c:0x8f8f8b}),0,0,0,{rx:-pi/2}));floor.name="floor";
      P(20,14,upper?c.surf("paint",{c:0xf1ede4}):c.surf("ceil-tile",{c:0xf1f1ed}),0,H,0,{rx:pi/2});
      const paint=c.surf("paint",{c:upper?0xe6dcc6:0xecebe5});
      P(20,H,paint,0,H/2,7,{ry:pi});for(const s of sides)P(14,H,paint,s*10,H/2,0,{ry:-s*pi/2});
      if(upper){// 참나무 허리벽
        const w=c.surf("wood-panel",{c:0xc49a6a});for(const s of sides){P(14,1,w,s*9.985,.5,0,{ry:-s*pi/2});put("bar-wood",s*9.97,1,0,{yaw:-s*pi/2,size:[14,.05,.05],c:0xb98a55});}
        for(const [a,b] of [[-10,-1.3],[1.3,6.7],[9.3,10]]){P(b-a,1,w,(a+b)/2,.5,6.985,{ry:pi});put("bar-wood",(a+b)/2,1,6.97,{yaw:pi,size:[b-a,.05,.05],c:0xb98a55});}
      }else for(const s of sides)put("skirt",s*9.995,0,0,{yaw:-s*pi/2,size:[14,1.2,1],c:0x3a3c3e});
      const watch=vista(c,upper,flat,rand);
      // 창: 짙은 갈회색 틀. 허리 높이의 굵은 가로틀 아래는 낮은 미닫이, 위는 큰 붙박이
      const sill=.80,mid=1.30,top=2.52,glass=M(0xdcebf2,.1,{transparent:true,opacity:.10,depthWrite:false});
      B(20,sill,.16,c.surf("paint",{c:upper?0xe6dcc6:0xecebe5}),0,sill/2,-7,off);put("bar-wood",0,sill,-6.9,{size:[20,.035,.30],c:upper?0xe2d3b4:0xe9e6dd});
      B(20,H-top,.16,paint,0,(H+top)/2,-7,off);
      for(let i=0;i<=10;i++)put("bar-metal",-10+i*2,sill+.03,-6.98,{size:[.10,top-sill-.02,.13],c:FRAME});
      for(const [y,h,d] of [[sill+.03,.05,.12],[mid,.11,.15],[top-.05,.05,.12]])put("bar-metal",0,y,-6.98,{size:[20,h,d],c:FRAME});
      for(let i=0;i<10;i++){
        const x=-9+i*2;for(const s of sides){const u=x+s*.47;for(const e of sides)put("bar-metal",u+e*.455,sill+.08,-6.985+s*.02,{size:[.045,mid-sill-.08,.035],c:FRAME});for(const y of [sill+.08,mid-.045])put("bar-metal",u,y,-6.985+s*.02,{size:[.95,.045,.035],c:FRAME});}
        const drop=[.42,.18,.30,.12,.5,.16,.2,.12,.34,.46][i];put("blind-roll",x,top-drop,-6.86,{size:[1.86,drop,1],c:upper?0xd8d2c0:0xc9c6bb});
        c.window(x,(sill+top)/2,-7,1.9,top-sill,{ry:0,sky:1});
      }
      P(20,top-sill,glass,0,(sill+top)/2,-7,off);
      // 등
      const down=(x,z,col)=>{put("downlight",x,H,z,{c:col});c.lamp(x,H-.012,z,.12,.12,{c:col,i:1.5,down:1});};
      if(upper)for(let i=0;i<10;i++)for(let j=0;j<7;j++)down(-9+i*2,-6+j*2,0xffdfae);
      else for(let i=0;i<8;i++)for(let j=0;j<5;j++){const x=-8.6+i*2.46,z=-5.6+j*2.6;put("light-panel",x,H,z,{size:[1.195,0,.295],c:0xffffff});c.lamp(x,H-.012,z,1.18,.28,{c:0xfff8ec,i:1,down:1});}
      for(const [x,z] of [[-5.6,-4],[4.4,-3.2],[-5.6,3],[4.4,3]])put("ac-cassette",x,H,z,{});
      for(let i=0;i<4;i++)put(i%2?"smoke":"sprinkler",-7.5+i*5,H,.4,{});

      // 식탁
      const row=(kind,tc,x,z,n,len,wid,gap,chair,cc,reach)=>{// x 방향으로 n 개를 이은 줄
        for(let i=0;i<n;i++)put(kind,x+(i-(n-1)/2)*len,0,z,{size:[len-.004,upper?.73:.72,wid],c:tc});
        const k=Math.round(n*len/gap);
        for(let j=0;j<k;j++)for(const s of sides)put(chair,x+(j-(k-1)/2)*n*len/k+(rand()-.5)*.05,0,z+s*reach+(rand()-.5)*.04,{yaw:(s>0?pi:0)+(rand()-.5)*.1,c:cc,seed:Math.floor(rand()*255)});
        solid(x-n*len/2-.03,x+n*len/2+.03,z-reach-.27,z+reach+.27);
      };
      if(upper){
        // 창가: 식탁 끝을 창에 붙이고 상자 칸막이로 나눈 네 사람 자리
        const by=x=>{
          put("table-oakd",x,0,-6.02,{yaw:pi/2,size:[1.3,.73,.8],c:OAKT});put("table-set",x-.1,.73,-6.45,{yaw:.1});if(rand()<.6)put("kettle",x+.2,.73,-6.35,{yaw:rand()*6});
          for(const s of sides)for(const z of [-6.28,-5.68])put("chair-tuft",x+s*.60,0,z,{yaw:-s*pi/2+(rand()-.5)*.08,c:CREAM,seed:Math.floor(rand()*255)});
          solid(x-.9,x+.9,-6.75,-5.35);
        };
        const wall=x=>{put("bar-wood",x,0,-6.1,{size:[.22,.90,1.3],c:0xb58450});put("bar-wood",x,.90,-6.1,{size:[.34,.045,1.4],c:0x8a5f3f});solid(x-.18,x+.18,-6.8,-5.4);};
        for(const x of [-8.8,-6.6,-4.4,3.4,8.7])by(x);for(const x of [-7.7,-5.5,-3.3,4.55,7.6])wall(x);
        for(const z of [-3.1,-.7,1.7])for(const x of [-2.55,2.55,5.0,8.0]){if(x<0&&z>1)continue;row("table-oakd",OAKT,x,z,1,1.3,.8,.64,"chair-tuft",CREAM,.62);put("table-set",x+.1,.73,z,{yaw:.2});}
        for(const x of [-8.3,-5.9,-3.5,3.3])row("table-oakd",OAKT,x,4.35,1,1.3,.8,.64,"chair-tuft",CREAM,.62);
        put("plant-palm",9.2,0,3.6,{s:.8,c:0xefece4});put("plant-fig",1.35,0,6.45,{c:0x4a4d50});
      }else{
        for(const z of [-3.62,-1.66,.30,2.26,4.22])for(const [x,n] of [[-2.4,2],[2.4,2],[7,4]]){if(x===7&&z>4)continue;row("table-snuco",0xefede7,x,z,n,1.2,.75,.6,"chair-snuco",0xe5e2d8,.58);}
        row("table-snuco",0xefede7,-7,4.22,4,1.2,.75,.6,"chair-snuco",0xe5e2d8,.58);row("table-snuco",0xefede7,-6.9,-5.45,4,1.2,.75,.6,"chair-snuco",0xe5e2d8,.58);
        put("planter-rail",-4.5,0,1.5,{yaw:pi/2});put("planter-rail",-4.5,0,2.7,{yaw:pi/2});put("planter-end",-4.5,0,.9,{yaw:pi});put("planter-end",-4.5,0,3.3,{});solid(-4.72,-4.28,.86,3.34);
        put("plant-fig",9.4,0,6.3,{s:.9,c:0xefece4});
      }

      // 고르는 자리(왼쪽). 2층은 배식대, 3층은 찻상 찬장
      const cx=-7.09,cz=-.43;
      if(upper){
        P(5.5,H,c.surf("wood-panel",{c:0xc49a6a}),cx,H/2,-1.66);B(5.5,H,.12,c.surf("wood-panel",{c:0xb98d5f}),cx,H/2,-1.74,off);
        put("bar-wood",cx,.08,cz,{size:[5.2,.80,.72],c:0xb58450});put("bar-dark",cx,0,cz,{size:[5.1,.08,.62],c:DARK});put("bar-stone",cx,.88,cz,{size:[5.34,.05,.84],c:0xe6e4de});for(let i=-2;i<=2;i++)put("bar-dark",cx+i*.86,.12,cz+.362,{size:[.008,.72,.004],c:0x4a3424});
        for(const y of [1.30,1.66]){put("bar-wood",cx,y,-1.46,{size:[4.4,.03,.34],c:0x8a5f3f});for(let i=0;i<13;i++)put(i%3===1?"cup":"mug",cx-2.05+i*.34,y+.03,-1.46,{yaw:rand()*6,c:[0x8fa39a,0xefece4,0x6f8f86][i%3]});}
        for(const x of [-8.31,-5.87]){put("tea-set",x,.93,cz,{c:x<-7?0x8f9a34:0xd98a26});put("kettle",x+.62,.93,cz-.1,{yaw:.6});}
        for(let i=0;i<6;i++)put("cup",-7.55+.09*i,.93,cz-.16+.04*(i%2),{c:0xefece4});
        put("napkin",-7.0,.93,cz-.05,{});card(3,.5,R.name,cx,2.42,-1.65);solid(-9.84,-4.33,-1.83,.02);
      }else{
        const KZ=-3.72;P(5.5,H,c.surf("tile-white",{c:0xe6e9e7}),cx,H/2,KZ+.07);B(.12,H,2.1,paint,-4.4,H/2,-2.75,off);put("bar-white",-4.33,.1,-2.75,{yaw:pi/2,size:[2.1,H-.1,.02],c:0xeeeeea});B(5.6,H,.12,paint,cx,H/2,KZ);P(5.6,H,paint,cx,H/2,KZ-.07,{ry:pi});
        put("serve-front",cx,0,cz,{size:[5.3,1,1],c:0x4a4d50});for(const x of [-8.42,-5.76])put("serve-glass",x,.9,cz+.1,{size:[2.6,1,1]});
        ["rice","meat","kimchi","namul","stew","soup"].forEach((k,i)=>put("pan-"+k,-9.3+.36*i,.9,cz-.11,{}));["fry","fry","salad","kimchi","rice","stew"].forEach((k,i)=>put("pan-"+k,-6.65+.36*i,.9,cz-.11,{}));
        for(const [y,h] of [[1.75,.06],[2.35,.06]])put("bar-steel",cx,y,-.76,{size:[5.36,h,.07],c:STEEL});for(const x of [-9.74,-4.43])put("bar-steel",x,.9,-.76,{size:[.06,H-.9,.07],c:STEEL});
        for(let i=0;i<5;i++){put("bar-white",-9.24+i*1.075,1.81,-.76,{size:[1.06,.54,.02],c:0xa9c6bf});put("bar-white",-9.24+i*1.075,2.41,-.755,{size:[1.066,H-2.41,.03],c:0x3f7f6a});}
        put("range-pots",-8.3,0,-3.2,{});put("shelf-steel",-6.1,0,-3.4,{});put("hood-steel",-8.3,H,-3.1,{size:[1.9,1,1]});for(const x of [-8.3,-5.9]){put("light-panel",x,H,-1.9,{size:[1.195,0,.295],c:0xffffff});c.lamp(x,H-.012,-1.9,1.18,.28,{c:0xffffff,i:1,down:1});}
        card(1.9,.34,R.name,-8.1,2.60,-.735);card(.5,.68,R.week,-4.2,1.6,-2.4,pi/2);solid(-9.94,-4.28,-3.8,.02);
        put("tray-cart",-9.45,0,1.25,{yaw:pi/2});solid(-9.85,-9.05,.7,1.8);put("water",-9.72,0,2.5,{yaw:pi/2,c:0xf1f1ee});solid(-9.95,-9.45,2.25,2.75);
      }
      for(let i=0;i<2;i++)card(1.24,.232,options[i]===options[0]?R.a:R.b,upper?-7.09:-6.35,upper?2.06-.26*i:2.21-.26*i,upper?-1.648:-.735);
      const pointer=B(1.24,.026,.02,flat(0xff9a3a),upper?-7.09:-6.35,0,upper?-1.64:-.728,off);pointer.userData.live=true;const base=upper?1.93:2.08;

      // 승강기와 출구
      put("elev-frame",8,0,6.99,{yaw:pi,size:[.95,2.15,1]});for(const s of sides)put("elev-leaf",8+s*.238,.01,7.04,{yaw:pi,size:[.474,2.14,1]});put("elev-panel",7.2,1.1,6.99,{yaw:pi});card(1.5,.28,R.lift,8,2.55,6.985,pi);card(.3,.112,R.floor,8,2.31,6.96,pi);
      for(const s of sides){put("leaf-glass",s*.49,.01,6.96,{yaw:pi,size:[.97,2.2,1]});put("pull-bar",s*.10,1.05,6.95,{yaw:pi,size:[1,.6,1]});}
      put("frame-door",0,0,6.99,{yaw:pi,size:[2.0,2.24,1],c:upper?0x5a4636:0x8c9094});P(2,2.2,flat(0x4a4d50),0,1.1,6.992,{ry:pi});put("exit-sign",0,2.5,6.99,{yaw:pi});
      put("hydrant-box",3.2,0,6.99,{yaw:pi,c:upper?0xe4e0d4:0xc9cccd});put("extinguisher",2.65,0,6.75,{yaw:pi});put("clock",-4.4,2.25,6.99,{yaw:pi});card(.9,.46,R.note,-2.6,1.55,6.985,pi);
      solid(-1.17,1.17,6.52,7);solid(6.83,9.17,6.7,7);solid(2.4,3.6,6.6,7);
      spot({id:"exit",x:0,z:5.79,r:.33,n:L("식당 나가기","Leave dining hall"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:8,z:5.32,r:.72,n:lift,fn(){IndoorAccess.goFloor(id,other);return false;}});

      // 창가 자리에 차리기. 고른 것은 층을 옮겨도 나갈 때까지 남는다
      const order=data[id]??={choice:-1,served:false},ty=upper?.73:.72,tz=-6.42;
      if(upper){put("table-oakd",0,0,tz,{size:[2.1,.73,.8],c:OAKT});for(const x of [-.55,.55])put("chair-tuft",x,0,-5.86,{yaw:pi+(x<0?.12:-.1),c:CREAM});}
      else for(const x of [-.6,.6]){put("table-snuco",x,0,tz,{size:[1.196,.72,.75],c:0xefede7});put("chair-snuco",x*1.1,0,-5.88,{yaw:pi+x*.2,c:0xe5e2d8});}
      solid(-1.25,1.25,-6.83,-5.62);
      const dishes=upper?[put("tea-set",0,ty,-6.36,{c:0x8f9a34}),put("tea-set",0,ty,-6.36,{c:0xd98a26})]:["meal-snuco","meal-cutlet"].map(k=>put(k,0,ty,-6.36,{}));
      let progress=1;
      const windowSpot=spot({id:"seat",x:0,z:-5.19,r:.65,n:seat,fn(){
        if(order.choice<0)return L("먼저 왼쪽 카운터에서 골라 주세요.","Choose at the counter on the left first.");
        if(order.served)return L("카운터에서 다른 맛도 골라 보세요.","Try the other choice at the counter.");
        order.served=true;progress=0;refresh();
        return upper?L("따뜻한 차를 따랐어요. 연못에 오리가 보여요.","Tea is ready. Look for ducks on the pond."):
          L("한 상 차렸어요. 오른쪽 창가에서 오리를 찾아보세요.","Lunch is ready. Look for ducks by the right window.");
      }});
      function refresh(){
        pointer.visible=order.choice>=0;pointer.position.y=base-.26*order.choice;
        dishes.forEach((d,i)=>d.hide(!(order.served&&i===order.choice)));
        windowSpot.n=order.served?options[order.choice]:upper?L("차 따르기","Pour tea"):L("식판 놓기","Set down lunch");
      }
      refresh();
      spot({id:"order",x:-7.09,z:1.47,r:.76,pick:[cx,1.4,cz,5.2,2.4,1],n:counter,fn(){
        order.choice=(order.choice+1)%2;order.served=false;refresh();
        return upper?(order.choice?L("유자차를 골랐어요. 창가 찻상으로 가세요.","Citron tea selected. Walk to the tea table."):L("녹차를 골랐어요. 창가 찻상으로 가세요.","Green tea selected. Walk to the tea table.")):
          (order.choice?L("치즈돈가스를 골랐어요. 창가로 가세요.","Cheese cutlet selected. Walk to the window."):L("정식을 골랐어요. 창가로 가세요.","Set meal selected. Walk to the window."));
      }});
      c.anim((t,dt)=>{
        if(progress>=1||order.choice<0)return;
        progress=Math.min(1,progress+dt*1.35);dishes[order.choice].set(0,ty+.10*(1-progress)**2,-6.36+.3*(1-progress)**2);
      });
      spot({id:"view",x:6,z:-6.15,r:.75,n:L("오리 지켜보기","Watch the ducks"),fn(){
        watch();return L("오리 두 마리가 물살을 가르며 다가와요.","Two ducks paddle into view.");
      }});
      c.host({key:id,role:upper?"prof":"student",x:-2.16,z:5.64,dir:1.74,top:upper?"#655544":"#9b3924",
        name:upper?L("교수와 대화","Talk to a professor"):L("학생과 대화","Talk to a student"),
        lines:[L("왼쪽 카운터를 한 번 더 누르면 메뉴가 바뀌어요.","Use the counter again to change your selection."),
          L("오른쪽 끝 창가에 서면 오리가 헤엄치는 모습이 잘 보여요.","The far right window is a good spot to watch the ducks.")]});
      solid(-2.35,-1.97,5.46,5.82);
    }
  });
}
// An open wall and separate planes for the distant ridges, shore and water.
// No external scenery downloads, second renderer or reflection pass.
function vista(c,upper,flat,rand){
  const {TH:T,box:B,panel:P,cyl:C,tex,low}=c;
  const y=upper?-6.9:-3.4;
  const sky=flat(0xffffff,tex(1536,512,(g,w,h)=>{
    const f=g.createLinearGradient(0,0,0,h);
    f.addColorStop(0,"#73b5e8");f.addColorStop(.62,"#e2f5ff");g.fillStyle=f;g.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){
      g.fillStyle=["#89aec7","#688d99","#517c7d","#315c56"][i];
      g.beginPath();g.moveTo(0,h);
      for(let x=0;x<=w;x++){
        const v=260+i*53+37*Math.sin(.009*x+i*1.6)+18*Math.cos(.019*x)+7*Math.sin(.046*x+i)+rand()*(4+i*2);
        g.lineTo(x,v);
      }
      g.lineTo(w,h);g.fill();
    }
  }));
  P(300,60,sky,0,y+25,-39);
  const water=flat(0xffffff,tex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,"#224f49");grad.addColorStop(.36,"#529088");grad.addColorStop(.8,"#6fabb2");grad.addColorStop(1,"#366e78");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<11000;i++){
      g.fillStyle=i%2?"#dcfff433":"#16505433";
      g.fillRect(rand()*w,rand()*h,rand()*16+1,rand()*1.3+.34);
    }
  },3,1));
  P(90,28,water,0,y,-20,{rx:-pi/2});
  const M=(col,_,x)=>{const m=flat(col,x?.map||null);if(x?.vertexColors)m.vertexColors=true;return m;};
  const shore=M(0x9c8a70),trunk=M(0x4a3324),stone=M(0x6d6e66);
  B(92,1.1,5,shore,0,y+.04,-33,off);
  B(92,1,4,shore,0,y+.1,-8,off);
  for(let i=-31;i<=31;i++){
    B(1.3,.54+rand()*.49,1.14,stone,i*1.12,y+.26,-30.65+rand()*.25,{ry:rand()*.62,cast:false});
  }
  for(const s of sides){
    B(32,.92,23,shore,29.45*s,y+.1,-20,off);
    for(let i=0;i<23;i++){
      B(1.14,.8+rand()*.53,1.27,stone,s*(13.63+Math.sin(i*.46)*.6),y+.18,-31+i,{ry:rand()*.8,cast:false});
    }
  }
  const season=PlayKit.season();
  const palette=season==="autumn"?[0xc4744a,0xc98d4a,0xc7b45a,0xa3604a]:
    season==="spring"?[0x7fa66a,0x9bbb70,0xe6b9b4,0x6f9a68]:[0x7d9c74,0x8dac78,0x6d8f72,0x9cb683];
  // 나무는 잎 그림 카드 두 장을 엇갈려 세운다. 묶어 그려서 호출 하나
  const leaf=flat(0xffffff);leaf.alphaTest=.42;leaf.side=T.DoubleSide;const spots=[],crowns=new T.InstancedMesh(new T.PlaneGeometry(),leaf,96);crowns.visible=false;crowns.userData.live=true;
  leaf.map=new T.TextureLoader().load("tex/gate-zelkova.webp",()=>{crowns.visible=true;})||null;if(leaf.map)leaf.map.colorSpace=T.SRGBColorSpace;
  const mtx=new T.Matrix4(),tone=new T.Color();
  function tree(x,z,h,i){
    const size=h*1.75+rand()*1.2,turn=rand()*pi;C(.09,.17,h,trunk,x,y+h/2,z,off);
    for(let j=0;j<2;j++){const n=spots.length;if(n>=crowns.count)return;spots.push(1);mtx.makeRotationY(turn*.3+j*pi/2.2);crowns.setMatrixAt(n,mtx.scale(new T.Vector3(size,size,1)).setPosition(x,y+h*.62+size*.28,z+j*.03));crowns.setColorAt(n,tone.setHex(palette[i%4]).lerp(new T.Color(0xffffff),.35).multiplyScalar(1.5));}
  }
  for(let i=-11;i<=11;i++)tree(i*3.33,-34+rand(),3.4+rand()*2.4,i+11);
  for(const s of sides)for(let i=0;i<8;i++)tree(s*(14.95+rand()),-9-i*3,3.8+rand()*1.83,i);
  c.scene.add(crowns);
  const glow=flat(0xffdfa4);
  for(let i=-6;i<=6;i++){
    C(.055,.067,2.46,trunk,i*5,y+1.72,-31,off);
    B(.33,.51,.33,glow,i*5,y+3,-31,off);
  }
  // 창 바로 앞의 나무(사진처럼 층 높이에 잎이 닿는다). 오리를 보는 오른쪽 창은 비워 둔다
  for(const [x,z,h] of [[-9.4,-12.6,5.4],[-5.2,-13.8,6],[-1.6,-12.2,5]])tree(x,z,h+(upper?2.6:0),Math.abs(Math.round(x)));
  crowns.count=spots.length;// 자리를 주지 않은 잎은 방 한가운데에 검게 남는다
  const reflected=flat(0xffd382,tex(128,256,g=>{
    for(let i=0;i<340;i++){
      const a=rand(),w=rand()*(10+a*28);
      g.fillStyle="rgba(255,255,255,"+(.72*(1-a))+")";
      g.fillRect(64+(rand()-.5)*a*68-w/2,a*256,w,2);
    }
  },5,1));
  reflected.transparent=true;reflected.depthWrite=false;
  const glints=P(25,6,reflected,0,y+.006,-27.38,{rx:-pi/2});
  glints.userData.live=true;
  const wake=flat(0xcde9da);
  wake.transparent=true;wake.opacity=.7;wake.depthWrite=false;
  const body=M(0xe2d7ba),head=M(0x175046),beak=M(0xfab23a);
  const ducks=sides.map(s=>{
    const d=c.group(0,y+.02,-17);
    d.userData.live=true;
    const o={to:d,cast:false};
    C(.215,.15,.24,body,0,.11,0,o).scale.z*=1.83;
    C(.127,.118,.23,head,0,.32,.23,o);
    B(.142,.047,.17,beak,0,.301,.4,o);
    for(const i of sides)B(.036,.014,1.35,wake,i*.39,.008,-.61,{...o,ry:-i*.36});
    return d;
  });
  // One animated surface for rain rings instead of an object per drop.
  const ripples=flat(0xffffff,tex(256,256,g=>{
    g.strokeStyle="#ddfaff";g.lineWidth=1.5;
    for(let i=0;i<36;i++){
      g.beginPath();g.arc(rand()*256,rand()*256,2+rand()*6,0,pi*2);g.stroke();
    }
  },5,4));
  ripples.depthWrite=false;ripples.transparent=true;
  const rain=P(26,20,ripples,0,y+.009,-20,{rx:-pi/2});
  rain.userData.live=true;
  let next=0,until=-1,clock=0,focus=0;
  c.anim((t,dt)=>{
    clock=t;
    focus+=((t<until?1:0)-focus)*(1-Math.exp(-dt*.82));
    for(let i=0;i<2;i++){
      const d=ducks[i],a=t*.19+i*.22;
      const x=(1-focus)*8*Math.sin(a)+focus*(5.3+i*1.36+.26*Math.sin(a));
      const z=(1-focus)*(-20+3.6*Math.cos(a))+focus*(-16.8-i*1.7+.52*Math.cos(a));
      const dx=x-d.position.x,dz=z-d.position.z;
      if(dx*dx+dz*dz>1e-8)d.rotation.y=Math.atan2(dx,dz);
      d.position.set(x,y+.027+.012*Math.sin(t*3+i),z);
    }
    if(glints.visible)reflected.map.offset.x=.03*Math.sin(t*2.7);
    water.map.offset.x=.011*Math.sin(t*.69)+.004*Math.cos(t*1.48);
    if(rain.visible){
      const frame=Math.floor(t*6);
      ripples.map.offset.set(frame*.327%1,frame*.619%1);
      ripples.opacity=.22+.12*Math.sin(12*t);
    }
    if(t<next)return;next=t+1;
    const hour=PlayKit.hour(),night=hour<6||hour>=19,wet=PlayKit.rain(),dusk=hour<8||hour>=17;
    const tint=night?0x213765:wet?0x9eacbd:dusk?0xffaa75:0xffffff;
    rain.visible=wet;
    glints.visible=night||dusk;reflected.opacity=night?.82:.45;
    leaf.color.setScalar(night?.16:wet?.72:1);
    for(const m of [stone,shore,trunk,body,head,beak])m.color.setHex(m.userData.base??=m.color.getHex()).multiplyScalar(night?.26:wet?.77:1);
    sky.color.setHex(tint);water.color.setHex(tint);
    glow.color.setHex(night||dusk?0xffdc85:0xdde0cf);
    wake.opacity=night?.23:.68;
  });
  return ()=>{until=clock+12;};
}
})();

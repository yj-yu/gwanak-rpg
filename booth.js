/* 관악 축제 부스 타이쿤 + 쉬는 시간 10분 (booth.js, window.Booth). idle-mods.js가 게임이 뜬 뒤 쉬는 틈에 읽는다(minigames.js의 작은 화면 틀을 쓴다).
   1) 🍳 축제 부스 타이쿤 (학생회관 건물 카드 + 축제 주간엔 학생회관 앞 3D 부스 천막에서 E):
      - 저녁 18시부터 자정까지(실제 90초) 먹거리 부스를 맡는다. 철판 세 칸에 파전, 떡볶이, 어묵을 올리고 식혜는 바로 보온판으로.
      - 파전은 반쯤 익으면 '뒤집기!', 다 익으면 눌러서 보온판으로. 너무 두면 탄다(눌러서 버림).
      - 보온판 음식은 먼저 온 손님 중 주문한 사람에게 저절로 간다. 기다린 만큼 팁.
      - 오늘의 특선(판마다 한 품목 1.5배), 단골 손님 1명(성공 시 두 배 값 + 보너스), 고양이 손님(어묵, 값 대신 나뭇잎).
      - 철판 지글지글 파티클과 연기, 떠나는 손님 표정. 축제 주간(RPGLife.semNow().id==="fest")엔 매출 1.5배 + 학생회관 앞 3D 부스 천막과 부원 NPC.
      - 동아리에 들어 있으면 그 동아리 부스가 되고 첫 판에 동아리 점수와 낭만.
   2) 🏃‍♂️ 쉬는 시간 10분 (강의동 건물 카드, 기획 문서에 이름만 있던 놀이):
      - 50분 종이 치고 다음 정각 수업까지 단 10분! 인문대에서 자연대, 경영대에서 공대처럼 캠퍼스를 가로질러 다음 강의동에 닿아야 한다.
      - 3레인(왼쪽 길, 가운데 길, 오른쪽 지름길)을 좌우(←/→, A/D, 화면 탭)로 바꾸며 달리고, ↑/W/스페이스/전력질주 단추로 숨을 써서 가속한다.
      - 길 위 장애물(전단지 동아리원, 산책 오리 가족, 셔틀 긴 줄, 언덕 계단)은 피하고, 자판기 캔커피(숨 회복), 지름길 화살표(거리 단축), 셔틀 탑승(3초 무적 질주)은 챙긴다.
      - 정각 전에 도착하면 제시간 출석! 남은 시간과 챙긴 커피로 점수를 매긴다.
   비하 없는 웃음(CLAUDE.md) 기준으로 썼다. 진행은 localStorage "gwanak-booth-v1". 테스트: tests/boothtest.js */
(function(){
"use strict";
if(window.__booth)return;window.__booth=true;
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const KEY="gwanak-booth-v1";
let G=null,MG=null,X=null,ready=false;
const D=Object.assign({best:0,plays:0,day:-9,served:0,cat:0,clean:0,rush:{best:0,plays:0,day:-9,ontime:0,coffee:0}},(()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||"{}");if(!o.rush)o.rush={best:0,plays:0,day:-9,ontime:0,coffee:0};return o;}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
const won=n=>Math.round(n).toLocaleString("ko-KR")+"원";
const emoji=(c,e,x,y,sz)=>{c.font=`${sz||26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,x,y);c.textBaseline="alphabetic";};
const text=(c,t,x,y,f,col,al)=>{c.font=f||"13px sans-serif";c.fillStyle=col||"#2a1a0c";c.textAlign=al||"left";c.fillText(t,x,y);};
const fest=()=>{try{return window.RPGLife.semNow().id==="fest";}catch(_){return false;}};
const club=()=>{try{const C=window.Clubs.state();return (C.joined&&C.joined[0])||null;}catch(_){return null;}};
const clubName=id=>{try{return window.Clubs.nm(id);}catch(_){return "";}};

/* ───────── 1) 축제 부스 타이쿤: 메뉴, 손님, 사건 ───────── */
// cook: 익는 데 걸리는 초, flip: 반쯤에서 뒤집어야 함, inst: 철판 없이 바로 보온판
const ITEMS=[
  {id:"jeon",e:"🥞",n:"파전",cook:5,flip:true,price:6000,burn:"파전이 타기 시작했다!",sp:"오늘의 특선: 해물파전 1.5배!"},
  {id:"tteok",e:"🥘",n:"떡볶이",cook:4,price:4000,burn:"떡볶이가 졸아붙기 시작했다!",sp:"오늘의 특선: 로제떡볶이 1.5배!"},
  {id:"eomuk",e:"🍢",n:"어묵",cook:2.5,price:2000,burn:"어묵이 퉁퉁 불기 시작했다!",sp:"오늘의 특선: 꽃게어묵 1.5배!"},
  {id:"sik",e:"🥤",n:"식혜",inst:true,price:2000,sp:"오늘의 특선: 살얼음 식혜 1.5배!"}];
const BY={};ITEMS.forEach((it,i)=>{BY[it.id]=it;it.i=i;});
const READY=3.2,FLIPWAIT=2.6,SLOTS=3,WARM=4,DUR=90;
// w: 나올 확률 무게, pat: 기다리는 초, tip: 팁 배율, menu: 주문하는 것, max: 최대 개수
const KINDS=[
  {k:"fresh",e:"🧑‍🎓",n:"새내기",w:26,pat:17,tip:1,max:2,lines:["파전 맛집이라고 들었어요!","과 선배가 여기 꼭 가 보래요","축제는 처음이에요, 뭐가 맛있어요?"]},
  {k:"grad",e:"🧑‍🔬",n:"대학원생",w:18,pat:15,tip:1,max:3,lines:["연구실 사람들이랑 나눠 먹을 거예요","실험 걸어 두고 잠깐 나왔어요","포장 되죠? 다 같이 먹으려고요"]},
  {k:"hiker",e:"🧓",n:"등산객",w:14,pat:22,tip:1.2,max:2,lines:["산에서 내려왔더니 출출하네","학생들 장사 솜씨 좀 볼까","정상보다 여기가 더 붐비는구먼"]},
  {k:"alum",e:"👔",n:"졸업한 선배",w:9,pat:18,tip:2,max:3,lines:["우리 때도 딱 이 자리에 부스가 있었지","후배들 장사하는 거 보니 뿌듯하네","잔돈은 동아리 회비에 보태요"]},
  {k:"kid",e:"🧒",n:"동네 꼬마",w:10,pat:14,tip:1,max:1,menu:["eomuk","sik"],lines:["어묵 하나 주세요!","엄마가 하나만 사 먹으래요"]},
  {k:"prof",e:"👩‍🏫",n:"교수",w:8,pat:19,tip:1.5,max:2,lines:["수업 시간보다 다들 눈이 반짝이네요","연구실 학생들 몫까지 주세요","이 파전은 A+ 줘야겠어요"]},
  {k:"staff",e:"🧑‍🔧",n:"축제 진행 요원",w:9,pat:12,tip:1.3,max:2,lines:["교대 시간이 10분뿐이에요","무대 뒤에 갖다줄 거예요, 빨리요!"]},
  {k:"cat",e:"🐱",n:"고양이",w:4,pat:16,tip:0,max:1,menu:["eomuk"],lines:["냥.","(어묵 쪽을 빤히 본다)"]}];
const KW=KINDS.reduce((s,k)=>s+k.w,0);
const PUNS=["전(煎)공필수","파전설","재수강 없는 떡볶이","어묵고 가세요","공강엔 파전","떡볶이는 사랑을 싣고","학점은 B, 파전은 A+","관악산 어묵 정상","식혜는 셀프가 아닙니다"];
const EVENTS=[
  {id:"stage",at:[24,36],msg:"🎤 무대 공연이 끝났다! 사람들이 몰려온다",fx:st=>{st.rushT=22;st.queue=Math.min(4,st.queue+2);}},
  {id:"rain",at:[50,62],msg:"🌧️ 소나기! 손님이 뜸해지지만 다들 느긋해진다",fx:st=>{st.rainT=12;}},
  {id:"song",at:[40,70],msg:"🎶 옆 부스가 떼창을 시작했다. 우리 줄도 흥이 오른다",fx:st=>{st.cheerT=10;}},
  {id:"senior",at:[30,75],msg:"🙌 동아리 선배가 응원 와서 보온판을 싹 비워 줬다",fx:st=>{st.warm.forEach(id=>{st.rev+=BY[id].price;});st.bonusN+=st.warm.length;st.warm=[];}},
  {id:"gas",at:[45,70],msg:"🔥 가스 불이 세졌다! 한동안 빨리 익는다",fx:st=>{st.fireT=10;}}];

function boothGame(opts){opts=opts||{};const W=360,H=432,GX=10,GY=232,GW=108,GH=98,BY0=360;let st=null;
  const CX=[62,180,298];
  const say=(t,s)=>{st.msg=t;st.msgT=s||2;};
  const isFest=opts.fest!=null?!!opts.fest:fest();
  const mult=isFest?1.5:1;
  function pickKind(force){if(force)return KINDS.find(k=>k.k===force)||KINDS[0];let r=rr()*KW;for(const k of KINDS){r-=k.w;if(r<=0)return k;}return KINDS[0];}
  function spawn(force){const free=[0,1,2].filter(i=>!st.cust.some(c=>c.slot===i));if(!free.length){st.queue=Math.min(4,st.queue+1);return null;}
    const K=pickKind(force);const menu=K.menu||ITEMS.map(i=>i.id);const n=1+Math.floor(rr()*(K.max+(isFest?0.6:0)));const order=[];
    for(let i=0;i<Math.min(K.max,n);i++)order.push(!K.menu&&st.spec&&rr()<0.38?st.spec:pk(menu));
    order.sort((a,b)=>BY[a].i-BY[b].i);const late=1-0.3*Math.min(1,st.clock/(DUR-10));
    const vip=!force&&!st.vipDone&&st.clock>28&&K.k!=="cat"&&rr()<0.22;if(vip)st.vipDone=true;
    const pat=K.pat*late*(st.rainT>0?1.35:1)*(isFest?0.95:1)*(vip?0.9:1);
    const c={slot:free[0],K,order,got:order.map(()=>false),pat,pat0:pat,line:vip?"소문 듣고 왔어요! 기대할게요":pk(K.lines),sayT:2.2,out:false,leave:0,happy:false,pay:0,t:st.clock,vip};st.cust.push(c);return c;}
  function free(){for(let k=0;k<SLOTS;k++)if(!st.grill[k])return k;return -1;}
  function put(i){if(!st||st.over)return false;const it=ITEMS[i];if(!it)return false;
    if(it.inst){if(st.warm.length>=WARM){say("보온판이 꽉 찼다. 먼저 손님에게 나가길 기다리자",1.6);return false;}st.warm.push(it.id);MG.snd("click");return true;}
    const k=free();if(k<0){say("철판 세 칸이 다 찼다",1.4);return false;}st.grill[k]={id:it.id,p:0,flipped:false,wait:0,ready:0,burnt:false};st.started++;MG.snd("click");return true;}
  function tapSlot(k){if(!st||st.over)return;const s=st.grill[k];if(!s)return;const it=BY[s.id];
    if(s.burnt){st.grill[k]=null;st.burnt++;say(pk(["탄 건 부원들 간식으로…","까맣게 탔다. 다음엔 조금 일찍!","연기가 났다. 옆 부스가 웃는다"]),1.4);return;}
    if(it.flip&&!s.flipped&&s.p>=0.45){s.flipped=true;s.p=Math.max(s.p,0.5);st.flips++;MG.snd("good");if(st.flips===1)say("휙! 노릇한 면이 올라왔다",1.2);return;}
    if(s.p>=1){if(st.warm.length>=WARM){say("보온판이 꽉 찼다",1.2);return;}st.warm.push(s.id);st.grill[k]=null;MG.snd("good");return;}
    say(it.flip&&!s.flipped?"아직 뒤집기엔 이르다":"아직 덜 익었다",0.9);}
  function serve(){for(let w=0;w<st.warm.length;w++){const id=st.warm[w];let best=null;
      for(const c of st.cust){if(c.out)continue;const j=c.order.findIndex((o,q)=>o===id&&!c.got[q]);if(j<0)continue;if(!best||c.t<best.c.t)best={c,j};}
      if(!best)continue;best.c.got[best.j]=true;st.fx.push({e:BY[id].e,x0:40+w*44,y0:204,x1:CX[best.c.slot],y1:76,t:0});st.warm.splice(w,1);w--;
      const c=best.c;if(c.got.every(Boolean))pay(c);}}
  function itemPrice(id){return Math.round(BY[id].price*(st&&st.spec===id?1.5:1)/100)*100;}
  function pay(c){const base=c.order.reduce((s,id)=>s+itemPrice(id),0)*(c.vip?1.5:1);const f=Math.max(0,c.pat/c.pat0);
    const tip=Math.round(base*0.3*f*c.K.tip*(st.cheerT>0?1.3:1)/100)*100;const sum=c.K.k==="cat"?0:Math.round((base+tip)*mult/100)*100;
    c.out=true;c.leave=1.2;c.happy=true;c.pay=sum;st.rev+=sum;st.served++;if(c.K.k==="cat"){st.cat++;c.line="(나뭇잎 한 장을 두고 갔다)";}else if(c.vip)c.line="역시 소문대로네요! 단골 할게요";else c.line=pk(["잘 먹을게요!","대박 나세요!","내년에도 올게요","냄새 따라왔는데 성공이다"]);c.sayT=1.2;
    st.combo++;if(st.combo>=5&&st.combo%5===0)say(`연속 ${st.combo}명 만족! 줄이 줄지 않는다`,1.6);MG.snd("coin");}
  function end(){st.over=true;const f=first();const n=st.rev,rec=n>D.best;if(rec)D.best=n;D.served+=st.served;D.cat+=st.cat;if(st.burnt===0&&st.served>=10)D.clean++;
    st.result=n>=200000?"전설의 부스. 내년 축제 지도에 별표가 붙었다":n>=120000?"완판! 재료가 먼저 떨어졌다":n>=50000?"본전은 넘겼다. 다들 뿌듯한 얼굴이다":"남은 파전은 부원들이 맛있게 나눠 먹었다";
    const parts=[`매출 ${won(n)}`];if(rec)parts.push("새 기록!");parts.push(`손님 ${st.served}명`);if(st.missed)parts.push(`돌아간 손님 ${st.missed}명`);if(st.burnt)parts.push(`탄 것 ${st.burnt}개`);
    if(f){MG.xp(Math.min(60,10+st.served*2),"축제 부스");const fee=Math.round(n*0.1/100)*100;if(fee>0){MG.pay(fee);parts.push(`수고비 ${won(fee)}`);}
      const cid=club();if(cid){try{const C=window.Clubs.state();C.pts[cid]=(C.pts[cid]||0)+Math.min(10,2+Math.floor(st.served/2));}catch(_){}}
      try{window.Clubs&&Clubs.addRoman&&Clubs.addRoman(Math.min(8,2+st.served/4),"축제 부스");}catch(_){}}
    if(n>=150000)MG.title("부스 매출왕");if(st.burnt===0&&st.served>=10)MG.title("철판의 장인");if(st.cat>0)MG.title("고양이 단골집");save();
    parts.push(st.result);MG.tip(parts.join(", "));MG.sub(`최고 ${won(D.best)}`);MG.snd(n>=50000?"badge":"click");}
  function first(){const f=D.day!==G.dayIdx();D.day=G.dayIdx();D.plays++;return f;}
  const cid=club(),cn=cid?clubName(cid):"";
  const g={id:"booth",title:"🍳 축제 부스 타이쿤",w:W,h:H,buttons:[["다시",()=>g.start()]],
   start(){const ev=EVENTS.slice().sort(()=>rr()-0.5).slice(0,2).map(e=>({e,t:e.at[0]+rr()*(e.at[1]-e.at[0]),done:false}));
     const spItem=opts.spec!==undefined?opts.spec:(opts.noSpec?null:pk(ITEMS).id);
     st={clock:0,rev:0,served:0,missed:0,burnt:0,flips:0,started:0,cat:0,combo:0,bonusN:0,queue:0,grill:[null,null,null],warm:[],cust:[],fx:[],sparks:[],next:1.2,ev,rushT:0,rainT:0,cheerT:0,fireT:0,over:false,msg:"",msgT:0,
       pun:pk(PUNS),spec:spItem,vipDone:false};
     MG.tip("재료를 눌러 철판에 올리고(1~4), 다 익으면 그 칸을 눌러 보온판으로(Q W E). 파전은 반쯤 익으면 한 번 뒤집기! 보온판 음식은 주문한 손님에게 저절로 간다.");
     MG.sub(`최고 ${won(D.best)}`);say(isFest?"🎉 축제 주간! 손님이 많고 매출 1.5배":spItem?BY[spItem].sp:cn?`${cn} 부스 개장!`:"부스 개장! 첫 손님을 기다린다",2.4);},
   put,tapSlot,spawn,
   key(k,down,rep){if(!down||rep)return false;const n="1234".indexOf(k);if(n>=0){put(n);return true;}const s="qwe".indexOf(String(k).toLowerCase());const s2="ㅂㅈㄷ".indexOf(k);const q=s>=0?s:s2;if(q>=0){tapSlot(q);return true;}return false;},
   tap(x,y){if(!st||st.over)return;if(y>=BY0&&y<=BY0+64){const i=Math.floor((x-8)/86);if(i>=0&&i<4)put(i);return;}
     if(y>=GY&&y<=GY+GH){const k=Math.floor((x-GX)/(GW+6));if(k>=0&&k<SLOTS)tapSlot(k);return;}
     for(const c of st.cust)if(Math.abs(x-CX[c.slot])<56&&y>44&&y<176){c.sayT=1.6;}},
   step(dt){if(!st)return;st.clock+=dt;st.msgT-=dt;for(const f of st.fx)f.t+=dt;st.fx=st.fx.filter(f=>f.t<0.35);
     for(const p of st.sparks){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}st.sparks=st.sparks.filter(p=>p.t<p.d);
     if(st.over)return;
     if(st.clock>=DUR){st.cust.forEach(c=>{if(!c.out){c.out=true;c.leave=1;}});end();return;}
     st.rushT-=dt;st.rainT-=dt;st.cheerT-=dt;st.fireT-=dt;
     for(const v of st.ev)if(!v.done&&st.clock>=v.t){v.done=true;v.e.fx(st);say(v.e.msg,2.6);}
     // 손님 오기: 기본 4초쯤, 몰릴 때 2.4초, 소나기 7초, 축제면 조금 더 자주
     st.next-=dt;if(st.next<=0){let base=st.rushT>0?2.4:st.rainT>0?7:4.1;if(isFest)base*=0.82;base*=1-0.25*Math.min(1,st.clock/(DUR-10));if(st.clock>DUR-10)base*=1.6;st.next=base*(0.75+rr()*0.5);spawn();}
     if(st.queue>0&&st.cust.filter(c=>!c.out).length<3&&[0,1,2].some(i=>!st.cust.some(c=>c.slot===i))){st.queue--;spawn();}
     const heat=st.fireT>0?1.45:1;
     for(let k=0;k<SLOTS;k++){const s=st.grill[k];if(!s)continue;
       if(rr()<dt*7){const gx=GX+k*(GW+6)+20+rr()*(GW-40),gy=GY+22+rr()*26;st.sparks.push({x:gx,y:gy,vx:(rr()-0.5)*14,vy:-18-rr()*16,t:0,d:0.45,c:s.burnt?"#555":s.p>=1?"#9ff5b8":"#ffd37a"});}
       if(s.burnt)continue;const it=BY[s.id];
       if(s.p<1){if(it.flip&&!s.flipped&&s.p>=0.5){s.wait+=dt*heat;if(s.wait>FLIPWAIT){s.burnt=true;say("파전 아랫면이 탔다! 반쯤 익으면 뒤집기",1.6);}}
         else s.p=Math.min(1,s.p+dt*heat/it.cook);}
       else{s.ready+=dt*heat;if(s.ready>READY){s.burnt=true;say(it.burn,1.3);}}}
     serve();
     for(const c of st.cust){c.sayT-=dt;if(c.out){c.leave-=dt;continue;}c.pat-=dt;if(c.pat<=0){c.out=true;c.leave=1.2;c.happy=false;c.line=pk(["줄이 길어서 다음에 올게요","공연 시작해서 먼저 가 볼게요","친구가 불러서요, 미안해요!"]);c.sayT=1.2;st.missed++;st.combo=0;}}
     st.cust=st.cust.filter(c=>!(c.out&&c.leave<=0));},
   draw(c){c.fillStyle=st.rainT>0?"#6d7f8f":"#2b3550";c.fillRect(0,0,W,H);
     // 천막 줄무늬와 전구 줄
     for(let i=0;i<12;i++){c.fillStyle=i%2?"#f6efe1":"#d9534f";c.fillRect(i*30,0,30,16);}c.fillStyle="rgba(0,0,0,.18)";c.fillRect(0,16,W,3);
     for(let i=0;i<9;i++){const on=((i+Math.floor(st.clock*3))%2)===0;c.fillStyle=on?"#ffe88a":"rgba(255,232,138,.35)";c.beginPath();c.arc(20+i*40,18,3,0,7);c.fill();}
     const hh=18+st.clock/DUR*6,hr=Math.min(24,Math.floor(hh)),mi=hr>=24?0:Math.floor((hh-hr)*60/10)*10;
     text(c,`${String(hr).padStart(2,"0")}:${String(mi).padStart(2,"0")}`,10,38,"700 15px sans-serif","#ffe9a8");
     text(c,won(st.rev),W-10,38,"700 15px sans-serif","#ffe9a8","right");
     text(c,st.pun,W/2,38,"700 12px sans-serif","#f6efe1","center");if(isFest)emoji(c,"🎉",W/2+c.measureText(st.pun).width/2+12,33,13);
     if(st.rainT>0){c.strokeStyle="rgba(220,235,255,.5)";c.lineWidth=1;for(let i=0;i<40;i++){const x=(i*53+st.clock*90)%W,y=(i*97+st.clock*300)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+9);c.stroke();}}
     // 손님
     for(const cu of st.cust){const x=CX[cu.slot];const fade=cu.out?Math.max(0,cu.leave/1.2):1;c.globalAlpha=fade;
       c.fillStyle=cu.vip?"#fff0c2":"#fffaf0";c.beginPath();if(c.roundRect)c.roundRect(x-54,50,108,36,8);else c.rect(x-54,50,108,36);c.fill();
       if(cu.vip)text(c,"★단골",x-48,47,"700 10px sans-serif","#ffd36b","left");
       cu.order.forEach((id,j)=>{const ox=x-((cu.order.length-1)*30)/2+j*30;c.globalAlpha=fade*(cu.got[j]?0.35:1);emoji(c,BY[id].e,ox,68,22);if(cu.got[j]){c.globalAlpha=fade;text(c,"✓",ox+8,80,"700 13px sans-serif","#1d8a4a","center");}});c.globalAlpha=fade;
       emoji(c,cu.out?(cu.happy?"😋":"😮‍💨"):cu.K.e,x,122,34);
       if(!cu.out){const f=Math.max(0,cu.pat/cu.pat0);c.fillStyle="rgba(0,0,0,.35)";c.fillRect(x-40,146,80,7);c.fillStyle=f>0.5?"#5fd0b8":f>0.25?"#f0b33a":"#e9776b";c.fillRect(x-40,146,80*f,7);}
       else if(cu.happy&&cu.pay)text(c,"+"+won(cu.pay),x,152,"700 13px sans-serif","#ffe9a8","center");
       if(cu.sayT>0){c.font="11px sans-serif";const t=cu.line,w=Math.min(118,c.measureText(t).width+10);c.fillStyle="rgba(10,16,26,.85)";c.fillRect(x-w/2,158,w,18);text(c,t,x,171,"11px sans-serif","#fff","center");}
       c.globalAlpha=1;}
     if(st.queue>0)text(c,`줄 +${st.queue}명`,W-10,186,"11px sans-serif","#ffe9a8","right");
     if(st.combo>=3)text(c,`${st.combo}연속`,10,186,"700 11px sans-serif","#9ff5b8","left");
     // 보온판
     c.fillStyle="#8a6a4a";c.fillRect(8,188,W-16,34);c.fillStyle="#6e5238";c.fillRect(8,218,W-16,4);text(c,"보온판",W-14,209,"700 11px sans-serif","#f6efe1","right");
     for(let w=0;w<WARM;w++){c.fillStyle="rgba(255,255,255,.12)";c.fillRect(20+w*44,192,40,26);if(st.warm[w])emoji(c,BY[st.warm[w]].e,40+w*44,205,22);}
     // 철판
     for(let k=0;k<SLOTS;k++){const x=GX+k*(GW+6),s=st.grill[k];c.fillStyle="#3a3a3e";c.fillRect(x,GY,GW,GH);c.fillStyle="#55555c";c.fillRect(x+4,GY+4,GW-8,GH-30);
       text(c,"QWE"[k],x+8,GY+18,"700 11px sans-serif","#aab","left");
       if(!s){text(c,"빈 칸",x+GW/2,GY+42,"12px sans-serif","#99a","center");}
       else{const it=BY[s.id];const ready=s.p>=1&&!s.burnt;const needFlip=it.flip&&!s.flipped&&s.p>=0.5&&!s.burnt;
         if(ready){const a=0.35+0.3*Math.sin(st.clock*10);c.fillStyle=`rgba(95,208,140,${a})`;c.fillRect(x+4,GY+4,GW-8,GH-30);}
         if(needFlip){const a=0.35+0.35*Math.sin(st.clock*14);c.fillStyle=`rgba(240,179,58,${a})`;c.fillRect(x+4,GY+4,GW-8,GH-30);}
         c.globalAlpha=s.burnt?0.55:1;emoji(c,s.burnt?"💨":it.e,x+GW/2,GY+36,s.burnt?30:32);c.globalAlpha=1;
         if(s.burnt)text(c,"탔다! 눌러서 버리기",x+GW/2,GY+62,"700 10px sans-serif","#ffb0a0","center");
         else if(needFlip)text(c,"뒤집기!",x+GW/2,GY+62,"700 12px sans-serif","#ffe9a8","center");
         else if(ready)text(c,"다 익음! 누르기",x+GW/2,GY+62,"700 11px sans-serif","#c9ffd9","center");
         // 익음 막대: 주황(익는 중), 초록(먹기 좋음, 줄어듦), 빨강(탐)
         c.fillStyle="rgba(0,0,0,.4)";c.fillRect(x+6,GY+GH-20,GW-12,10);
         if(s.burnt){c.fillStyle="#7a2a20";c.fillRect(x+6,GY+GH-20,GW-12,10);}
         else if(s.p<1){c.fillStyle="#f0a03a";c.fillRect(x+6,GY+GH-20,(GW-12)*s.p,10);if(it.flip){c.fillStyle="#fff";c.fillRect(x+6+(GW-12)*0.5-1,GY+GH-22,2,14);}if(needFlip){c.fillStyle="#e9776b";c.fillRect(x+6,GY+GH-12,(GW-12)*Math.min(1,s.wait/FLIPWAIT),2);}}
         else{c.fillStyle="#5fd08c";c.fillRect(x+6,GY+GH-20,(GW-12)*Math.max(0,1-s.ready/READY),10);}}}
     for(const p of st.sparks){c.globalAlpha=Math.max(0,1-p.t/p.d);c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,2,0,7);c.fill();}c.globalAlpha=1;
     if(st.fireT>0)text(c,"🔥 불 세게",W-12,GY-4,"700 11px sans-serif","#ffb36b","right");
     // 메시지 줄
     if(st.msgT>0&&st.msg){c.font="12px sans-serif";const w=Math.min(W-12,c.measureText(st.msg).width+16);c.fillStyle="rgba(10,16,26,.9)";c.fillRect((W-w)/2,GY+GH+4,w,22);text(c,st.msg,W/2,GY+GH+19,"12px sans-serif","#fff","center");}
     // 재료 단추
     ITEMS.forEach((it,i)=>{const x=8+i*86,sp=st.spec===it.id;c.fillStyle=sp?"#fff2c6":"#f6efe1";c.fillRect(x,BY0,80,64);c.fillStyle=sp?"#f0a020":"#d9534f";c.fillRect(x,BY0,80,5);emoji(c,it.e,x+40,BY0+26,26);
       text(c,it.n,x+40,BY0+52,"700 12px sans-serif","#2a1a0c","center");text(c,String(i+1),x+6,BY0+18,"700 11px sans-serif","#9a8a78","left");
       if(sp)text(c,"특선",x+74,BY0+18,"700 9px sans-serif","#c86400","right");
       text(c,won(itemPrice(it.id)),x+40,BY0+63,"9px sans-serif","#6b5a48","center");});
     for(const f of st.fx){const k=Math.min(1,f.t/0.35);emoji(c,f.e,f.x0+(f.x1-f.x0)*k,f.y0+(f.y1-f.y0)*k-Math.sin(k*Math.PI)*30,20);}
     if(st.over)MG.banner(c,W,won(st.rev),st.result);},
   get state(){return st;}};
  return g;}

/* ───────── 2) 쉬는 시간 10분 (강의동 사이 연강 이동 레이스) ───────── */
const COURSES=[
  {from:"인문대 3동",to:"자연대 28동",dist:420,tag:"자하연 옆길을 가로질러"},
  {from:"경영대 58동",to:"공대 301동",dist:480,tag:"캠퍼스 끝에서 꼭대기까지"},
  {from:"사회대 16동",to:"사범대 11동",dist:390,tag:"잔디광장을 돌아 언덕 위로"},
  {from:"음대 54동",to:"법학관 15동",dist:410,tag:"버들골 옆 계단길을 따라"},
  {from:"농생대 200동",to:"인문대 8동",dist:440,tag:"순환도로를 따라 한달음에"}];
const OBJS=[
  {k:"flyer",e:"📋",n:"동아리 홍보",bad:true,slow:0.36,t:1.3,say:"\"전단지 한 장만 받아 주세요!\""},
  {k:"duck",e:"🦆",n:"오리 가족 산책",bad:true,slow:0.28,t:1.4,say:"오리 가족이 길을 건넌다. 기다려 주자"},
  {k:"line",e:"🧍",n:"셔틀 대기 줄",bad:true,slow:0.38,t:1.3,say:"셔틀 줄이 인도를 가로막았다!"},
  {k:"stair",e:"🪜",n:"가파른 계단",bad:true,slow:0.42,t:1.3,say:"계단 구간! 숨이 가빠진다"},
  {k:"coffee",e:"🥫",n:"자판기 캔커피",bad:false,stam:42,pts:15,say:"시원한 캔커피! 숨이 확 트인다"},
  {k:"cut",e:"⚡",n:"건물 안 지름길",bad:false,jump:32,pts:20,say:"구름다리 지름길! 30m는 아꼈다"},
  {k:"bus",e:"🚌",n:"셔틀 문 열림",bad:false,bus:2.8,pts:25,say:"마침 셔틀 문이 열렸다! 한 정거장 점프"}];

function breakGame(opts){opts=opts||{};const W=360,H=420,LIM=35;let st=null;
  const LX=[100,180,260];
  const say=(t,s)=>{st.msg=t;st.msgT=s||1.6;};
  function move(d){if(!st||st.over)return;const nl=Math.max(0,Math.min(2,st.lane+d));if(nl!==st.lane){st.lane=nl;MG.snd("click");}}
  function spawnObj(forceK){const used=st.objs.filter(o=>o.y<135).map(o=>o.lane);const free=[0,1,2].filter(l=>!used.includes(l));if(!free.length)return null;
    const lane=pk(free);let O=forceK?OBJS.find(x=>x.k===forceK):null;
    if(!O){const good=rr()<0.30;const pool=OBJS.filter(x=>x.bad!==good);O=pk(pool);}
    const o={lane,y:58,O,hit:false};st.objs.push(o);return o;}
  function firstR(){const f=D.rush.day!==G.dayIdx();D.rush.day=G.dayIdx();D.rush.plays++;return f;}
  function end(arrived){st.over=true;st.arrived=arrived;const left=Math.max(0,LIM-st.clock);
    const sc=arrived?Math.round(100+left*6+st.coffee*15+st.cuts*20-st.hits*8):Math.max(10,Math.round(st.dist/st.course.dist*70));
    st.score=sc;const f=firstR();const rec=sc>D.rush.best;if(rec)D.rush.best=sc;if(arrived)D.rush.ontime++;D.rush.coffee+=st.coffee;
    st.result=!arrived?"교수님과 뒷문에서 눈이 마주쳤다. 다음엔 지름길로!":left>=10?"일찍 도착해서 창가 명당에 앉았다!":left>=3?"종 치기 직전 세이프! 숨을 고르며 자리에 앉았다":"문을 열자마자 출석 호명이 내 차례였다. 극적 세이프!";
    if(f)MG.xp(Math.min(55,12+Math.round(sc/4)),"쉬는 시간 10분");
    if(arrived&&left>=10)MG.title("연강의 달인");if(D.rush.ontime>=5)MG.title("캠퍼스 지름길 박사");save();
    const bp=[arrived?"출석 성공!":"지각!",`${sc}점`];if(rec)bp.push("새 기록!");bp.push(`캔커피 ${st.coffee}개`,`장애물 ${st.hits}번`,st.result);MG.tip(bp.join(", "));MG.sub(`최고 ${D.rush.best}점`);MG.snd(arrived?"badge":"click");}
  const g={id:"break10",title:"🏃‍♂️ 쉬는 시간 10분",w:W,h:H,buttons:[["◀ 왼쪽",()=>move(-1),false,true],["⚡ 전력질주",v=>{if(st)st.sprint=!!v;},true,false,true],["오른쪽 ▶",()=>move(1),false,true],["다시",()=>g.start()]],
   start(){const c=opts.course||pk(COURSES);
     st={course:c,clock:0,dist:0,lane:1,x:LX[1],stam:100,sprint:false,exhaust:0,slowT:0,slowMul:1,busT:0,objs:[],next:0.7,coffee:0,cuts:0,hits:0,score:0,over:false,arrived:false,msg:"",msgT:0};
     MG.tip("←/→(화면 왼쪽/오른쪽 탭)로 길을 바꾸고, ↑/스페이스(전력질주 단추)로 가속! 전단지, 오리 가족, 셔틀 줄은 피하고 캔커피, 지름길, 셔틀은 챙기자.");
     MG.sub(`최고 ${D.rush.best}점`);say(`${c.from} → ${c.to} (${c.dist}m), ${c.tag}!`,2.2);},
   move,spawnObj,setSprint(v){if(st)st.sprint=!!v;},
   key(k,down){if(!st)return false;if(k==="ArrowLeft"||k==="a"||k==="A"||k==="ㅁ"){if(down)move(-1);return true;}
     if(k==="ArrowRight"||k==="d"||k==="D"||k==="ㅇ"){if(down)move(1);return true;}
     if(k==="ArrowUp"||k==="w"||k==="W"||k==="ㅈ"||k===" "){st.sprint=down;return true;}return false;},
   tap(x,y){if(!st||st.over)return;if(x<W*0.36)move(-1);else if(x>W*0.64)move(1);else{st.sprint=true;st.tapSprint=0.45;}},
   step(dt){if(!st||st.over)return;st.clock+=dt;st.msgT-=dt;if(st.tapSprint>0){st.tapSprint-=dt;if(st.tapSprint<=0)st.sprint=false;}
     st.slowT-=dt;st.busT-=dt;st.exhaust-=dt;
     const sprinting=st.sprint&&st.exhaust<=0&&st.stam>2&&st.busT<=0;
     if(sprinting){st.stam=Math.max(0,st.stam-36*dt);if(st.stam<=2){st.exhaust=1.6;st.sprint=false;say("헉헉… 숨이 차서 잠깐 걸어야 한다",1.4);}}
     else st.stam=Math.min(100,st.stam+(st.exhaust>0?22:28)*dt);
     let spd=11.8;if(st.busT>0)spd=25;else if(sprinting)spd=19.5;else if(st.exhaust>0)spd=8.5;
     if(st.slowT>0&&st.busT<=0)spd*=st.slowMul;
     st.dist=Math.min(st.course.dist,st.dist+spd*dt);
     st.x+=(LX[st.lane]-st.x)*Math.min(1,dt*14);
     st.next-=dt;if(st.next<=0){st.next=(0.55+rr()*0.42)*(13/Math.max(9.5,spd));spawnObj();}
     const py=334;
     for(const o of st.objs){o.y+=spd*11.5*dt;
       if(!o.hit&&Math.abs(o.y-py)<24&&o.lane===st.lane){o.hit=true;const O=o.O;
         if(O.bad){if(st.busT>0){say("🚌 셔틀을 타고 그대로 통과!",1.0);}else{st.hits++;st.slowT=O.t;st.slowMul=O.slow;if(O.k==="stair")st.stam=Math.max(0,st.stam-18);say(O.say,1.4);MG.snd("click");}}
         else{if(O.stam)st.stam=Math.min(100,st.stam+O.stam);if(O.jump){st.dist=Math.min(st.course.dist,st.dist+O.jump);st.cuts++;}if(O.bus)st.busT=O.bus;if(O.k==="coffee")st.coffee++;say(O.say,1.4);MG.snd("good");}}}
     st.objs=st.objs.filter(o=>o.y<H+30&&!(o.hit&&!o.O.bad));
     if(st.dist>=st.course.dist){end(true);return;}
     if(st.clock>=LIM){end(false);}},
   draw(c){c.fillStyle="#78a86a";c.fillRect(0,0,W,H);
     // 길과 가로수
     c.fillStyle="#515a63";c.fillRect(54,48,W-108,H-48);
     c.fillStyle="#d8cfb8";c.fillRect(46,48,8,H-48);c.fillRect(W-54,48,8,H-48);
     c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=2;c.setLineDash([14,14]);c.lineDashOffset=-(st.dist*11)%28;
     for(const x of [140,220]){c.beginPath();c.moveTo(x,52);c.lineTo(x,H);c.stroke();}c.setLineDash([]);
     for(let i=0;i<6;i++){const ty=60+((i*64+st.dist*11)%(H-50));emoji(c,"🌳",24,ty,22);emoji(c,"🌳",W-24,ty,22);}
     // 상단 시계와 남은 거리
     c.fillStyle="#182630";c.fillRect(0,0,W,48);
     const sec=50*60+Math.min(600,Math.floor(st.clock/LIM*600)),mm=Math.floor(sec/60),ss=sec%60;
     const late=st.clock>LIM*0.75;
     text(c,`10:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`,10,22,"700 15px sans-serif",late?"#ff8b7b":"#ffe9a8");
     text(c,`${st.course.from} → ${st.course.to}`,10,40,"11px sans-serif","#c8d6dc");
     const rem=Math.max(0,Math.ceil(st.course.dist-st.dist));
     text(c,`남은 ${rem}m`,W-10,22,"700 15px sans-serif","#fff","right");
     // 진행 막대와 숨 막대
     c.fillStyle="rgba(255,255,255,.18)";c.fillRect(W-118,29,108,10);c.fillStyle="#5fd08c";c.fillRect(W-118,29,108*(st.dist/st.course.dist),10);
     // 길 위 물체
     for(const o of st.objs){const x=LX[o.lane],t=0.72+0.28*Math.min(1,(o.y-58)/280);
       c.fillStyle=o.O.bad?"rgba(220,70,60,.28)":"rgba(80,210,140,.32)";c.beginPath();c.arc(x,o.y,18*t,0,7);c.fill();
       emoji(c,o.O.e,x,o.y,Math.round(26*t));text(c,o.O.n,x,o.y+22*t,"700 10px sans-serif","#fff","center");}
     // 달리는 학생
     const py=334,bob=Math.sin(st.dist*1.4)*4;
     c.fillStyle="rgba(0,0,0,.28)";c.beginPath();c.ellipse(st.x,py+18,16,6,0,0,7);c.fill();
     emoji(c,st.busT>0?"🚌":st.exhaust>0?"🥵":"🏃",st.x,py+bob,36);
     // 숨(기력) 게이지
     c.fillStyle="rgba(16,26,34,.82)";c.fillRect(14,H-36,130,22);
     text(c,"숨",22,H-21,"700 11px sans-serif","#ffe9a8");
     c.fillStyle="rgba(255,255,255,.18)";c.fillRect(40,H-30,96,10);
     c.fillStyle=st.exhaust>0?"#e9776b":st.stam>35?"#5fd0b8":"#f0b33a";c.fillRect(40,H-30,96*(st.stam/100),10);
     if(st.msgT>0&&st.msg){c.font="12px sans-serif";const w=Math.min(W-16,c.measureText(st.msg).width+16);c.fillStyle="rgba(10,16,26,.9)";c.fillRect((W-w)/2,H-66,w,22);text(c,st.msg,W/2,H-51,"12px sans-serif","#fff","center");}
     if(st.over)MG.banner(c,W,st.arrived?`출석 성공! ${st.score}점`:`지각… ${st.score}점`,st.result);},
   get state(){return st;}};
  return g;}

/* ───────── 3) 축제 주간 3D 부스 거리 (학생회관 앞 한 메시 천막 + 부원 NPC) ───────── */
let festTents=null,festPt=null,festSpots;
function updateFestStreet(){if(!window.THREE||!G||!G.scene||!G.SU)return;const on=fest();
  if(on&&!festTents){try{const T=window.THREE,[ux,uz]=G.SU.fairCourt.normal;
    festTents=new T.Group();const TP=[],TN=[],TC=[];const cols=[0xd9534f,0xf0a03a,0x5cb85c];
    for(let i=0;i<3;i++){const [x,z]=festSpots[i];
      const y=G.hAt(x,z);if(i===1)festPt=[x,z];
      const g=new T.Object3D();g.position.set(x,y,z);g.rotation.y=Math.atan2(ux,uz);g.updateMatrix();
      const part=(geo,ox,oy,oz,ry,col)=>{const m0=new T.Object3D();m0.position.set(ox,oy,oz);m0.rotation.y=ry;m0.updateMatrix();const m=new T.Matrix4().multiplyMatrices(g.matrix,m0.matrix);
        const q=geo.index?geo.toNonIndexed():geo;q.applyMatrix4(m);const c=new T.Color(col),pa=q.attributes.position,na=q.attributes.normal;
        for(let k=0;k<pa.count;k++){TP.push(pa.getX(k),pa.getY(k),pa.getZ(k));TN.push(na.getX(k),na.getY(k),na.getZ(k));TC.push(c.r,c.g,c.b);}if(q!==geo)q.dispose();geo.dispose();};
      part(new T.BoxGeometry(3.4,1,2.0),0,0.5,0,0,0xfff6e5);part(new T.BoxGeometry(2.6,0.18,0.9),0,1.08,0.2,0,0x3a3a3e);
      part(new T.ConeGeometry(2.6,1.5,4),0,3.1,0,Math.PI/4,cols[i]);
      for(const s of [-1,1])part(new T.CylinderGeometry(0.06,0.06,2.3,5),s*1.5,2.1,0,0,0x777777);}
    const tg=new T.BufferGeometry();tg.setAttribute("position",new T.Float32BufferAttribute(TP,3));tg.setAttribute("normal",new T.Float32BufferAttribute(TN,3));tg.setAttribute("color",new T.Float32BufferAttribute(TC,3));tg.computeBoundingSphere();
    const tm=new T.Mesh(tg,new T.MeshLambertMaterial({vertexColors:true}));tm.castShadow=true;tm.receiveShadow=true;festTents.add(tm);
    festTents.name="festBoothTents";G.scene.add(festTents);}catch(e){console.warn("festTents",e);festTents=false;}}
  if(festTents)festTents.visible=on;}

/* ───────── 붙이기 ───────── */
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.spot||!MG.open||!G.SU||!G.NODES||!G.NODES.length||!window.RPG||!window.RPG._){setTimeout(boot,300);return;}
  MG.spot({id:"booth",label:"🍳 축제 부스 타이쿤",test:b=>b===G.SU,make:()=>boothGame()});
  MG.spot({id:"break10",label:"🏃‍♂️ 쉬는 시간 10분",test:b=>b.k==="lecture",make:()=>breakGame()});
  MG.register({id:"booth",icon:"🍳",name:"축제 부스 타이쿤",where:"학생회관 건물 카드 (축제 주간엔 학관 앞 부스 천막, 매출 1.5배)",best:()=>D.best?`최고 ${won(D.best)}`:""});
  MG.register({id:"break10",icon:"🏃‍♂️",name:"쉬는 시간 10분",where:"강의동 건물 카드",best:()=>D.rush.best?`최고 ${D.rush.best}점`:""});
  const court=G.SU.fairCourt;
  festSpots=[-5.4,0,5.4].map(along=>court.spot(14,along));
  try{if(MG.mkNpc){
    const [x,z]=festSpots[1],[nx,nz]=court.normal;
    const c=G.freeSpot(x-nx*1.45,z-nz*1.45,x,z);
    MG.mkNpc({id:"festcook",label:"축제 부스 당번 (E)",look:"student",col:"#e76f51",c,h:[10,23],when:fest,
      calls:["파전 방금 뒤집었어요!","축제 주간이라 손님이 끝이 없네요","철판 맡아 줄 사람 구해요!"],
      run:()=>{G.cardOpen("축제 부스 당번","학생회관 앞 먹거리 부스",`<p>"지금 철판 세 칸이 쉴 틈이 없어요! 파전은 반쯤 익었을 때 뒤집고, 식혜는 보온판으로 바로 내면 돼요. 축제 주간이라 매출도 1.5배예요!"</p>`);
        G.act("🍳 철판 맡을게요!",()=>{G.closeCard();MG.open(boothGame());},true);G.act("다음에요",G.closeCard);},hint:"축제 부스 당번: 축제 부스 타이쿤"});}}catch(_){}
  const bf=X.frame;let lastT=0;X.frame=(...a)=>{const r=bf?bf(...a):undefined;const now=performance.now();if(now-lastT>1500){lastT=now;updateFestStreet();}return r;};
  try{X._more.TITLES.push(["mg_booth","부스 매출왕",()=>D.best>=150000,"축제 부스 매출 15만 원"],["mg_booth_clean","철판의 장인",()=>D.clean>=1,"하나도 안 태우고 손님 10명"],["mg_booth_cat","고양이 단골집",()=>D.cat>=1,"고양이 손님에게 어묵 대접"],["mg_break_fast","연강의 달인",()=>D.rush.best>=180,"쉬는 시간 10분 180점"],["mg_break_5","캠퍼스 지름길 박사",()=>D.rush.ontime>=5,"쉬는 시간 10분 제시간 출석 5번"]);}catch(_){}
  try{const Lx=window.Lexicon;if(Lx&&Lx.W){if(!Lx.W.some(w=>w[0]==="boothpun"))Lx.W.push(["boothpun","부스 이름 말장난","축제 먹거리 부스는 해마다 이름으로 먼저 승부를 본다. 학과 이름이나 수업 용어를 비튼 말장난이 많다.","맛은 그다음이다. 아니, 맛도 중요하다.",()=>D.plays>=1]);
    if(!Lx.W.some(w=>w[0]==="break10"))Lx.W.push(["break10","연강 10분 마라톤","인문대에서 공대, 경영대에서 자연대처럼 먼 건물로 연강을 잡으면 쉬는 시간 10분이 전력질주 마라톤이 된다.","수강신청 때는 시간표만 보고 건물 사이 거리는 개강 날 알게 된다.",()=>D.rush.plays>=1]);}}catch(_){}
  ready=true;window.Booth={D,ITEMS,KINDS,EVENTS,PUNS,COURSES,OBJS,game:boothGame,breakGame,open:o=>MG.open(boothGame(o)),openBreak:o=>MG.open(breakGame(o)),updateFestStreet,get festPt(){return festPt;},get ready(){return ready;}};}
boot();
})();

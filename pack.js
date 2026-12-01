/* 팩차기 (pack.js, window.PackGame). lexicon.js 다음에 로드한다.
   05학번 선배 NPC가 학생회관 앞 잔디에 서 있다가 "팩차기 하지 않을래?" 하고 부른다. E로 말을 걸면 작은 화면이 떠서 팩차기를 한다.
   팩차기: 다 마신 우유팩을 납작하게 접어 제기처럼 차는 놀이. 2000년대 대학 잔디밭의 흔한 풍경이었다.
   - 혼자 차기: 떨어지는 팩 밑으로 가서(←→ 또는 화면 누른 자리) 발 높이에 왔을 때 찬다(스페이스, 화면 누르기). 가운데로 맞히면 곧게 뜬다.
   - 주고받기: 선배와 번갈아 찬다. 내가 차면 선배 쪽으로 날아가고 선배가 되받아 찬다. 선배도 가끔 놓친다(나이 탓을 한다).
   - 최고 기록, 하루 첫 판 보상, 칭호. 선배의 기록(혼자 37개)을 넘으면 접은 우유팩을 물려받는다.
   선배는 지어낸 인물이고 이름이 없다. 상표가 있는 우유팩은 그리지 않는다.
   게임 중에는 캠퍼스 시간이 멈추고, 키 입력이 본 게임으로 새지 않게 막는다. 진행은 localStorage "gwanak-pack-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-pack-v1",SENIOR_BEST=37;
let G=null,A=null,R=null,X=null;
const S=Object.assign({plays:0,best:0,rally:0,day:-9,met:false,heir:false},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
window.__pack=S;
const xp=(n,why)=>{try{A.xp(n,why);}catch(_){}};const pay=n=>{try{A.pay(n);}catch(_){G.P.pay+=n;}};
const title=t=>{try{X._story.giveTitle(t);}catch(_){}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};

/* ───────── 05학번 선배 ───────── */
let SR=null;
const CALLS=["팩차기 하지 않을래?","야, 거기! 한 명 모자라!","우유 다 마셨지? 팩 줘 봐.","05학번 때는 이게 e스포츠였어.","다리 풀고 가라~"];
function spot(){const b=G.SU;const d=G.NODES[b.door]||b.c;const f=G.freeSpot(d[0]+14,d[1]+10,b.c[0],b.c[1]);return [f[0],f[1]];}
function upgradeSenior(s){if(s.model)return true;const AS=window.ASSETS;if(!AS?.ready||!AS.makePerson)return false;
  try{const m=AS.makePerson("senior",{hair:"#282321",top:"#3f6fb5",bot:"#53505a",shoe:"#eeeeee",h:1.04,extra:["varsity","roundglass","backpack","smile"],packc:"#72553a"},2005);
    if(!m)return false;m.scale.multiplyScalar(1/s.obj.scale.x);s.obj.add(m);
    for(const c of s.simple){s.obj.remove(c);c.material?.dispose?.();}s.simple=[];s.model=m;return true;
  }catch(_){return false;}}
function mkSenior(){const o=G.person("#3f6fb5"),simple=o.children.slice();
  const T=window.THREE;const pack=new T.Mesh(new T.BoxGeometry(0.22,0.05,0.22),new T.MeshLambertMaterial({color:0xf4f4ee}));pack.position.set(0.35,0.5,0.3);o.add(pack);
  if(G.makeLabel){const t=G.makeLabel("05학번 선배 (E)");t.scale.multiplyScalar(0.32/o.scale.x);t.position.y=2.9/o.scale.y;o.add(t);window.Labels&&Labels.register("npc",t);}
  const c=spot();o.position.set(c[0],G.hAt(c[0],c[1]),c[1]);o.visible=false;G.scene.add(o);SR={obj:o,pack,c,simple,nextCall:0};upgradeSenior(SR);}
const here=()=>{const h=G.hourOf();return h>=10&&h<19;};
const nearSr=r=>SR&&SR.obj.visible&&Math.hypot(G.P.x-SR.c[0],G.P.z-SR.c[1])<r;
function talk(){S.met=true;save();const first=S.plays===0;
  G.cardOpen("05학번 선배","학생회관 앞 잔디, 화석",`<p>"${E(first?"어, 거기! 팩차기 하지 않을래? 한 명이 모자라서.":pk(["또 왔네! 한 판 하지 않을래?","오늘은 몇 개 찰 거야? 내 기록은 "+SENIOR_BEST+"개.","팩 접어 놨어. 차자."]))}"</p><p class="note">내 최고 기록: 혼자 ${S.best}개, 주고받기 ${S.rally}번${S.heir?", 접은 우유팩 물려받음":""}</p>`);
  G.act("좋아요! (혼자 차기)",()=>{G.closeCard();open("solo");},true);G.act("선배랑 주고받기",()=>{G.closeCard();open("rally");});
  G.act("팩차기가 뭐예요?",()=>{$("cbody").innerHTML=`<p>"요즘 애들은 모르나? 다 마신 우유팩을 납작하게 접어서 제기처럼 차는 거야. 땅에 떨어뜨리면 끝. 우리 땐 수업 끝나면 잔디밭마다 이거 하는 무리가 있었어."</p><p class="note">떨어지는 팩 밑으로 가서, 발 높이에 왔을 때 찬다. 가운데로 맞히면 곧게 뜨고 빗맞으면 옆으로 튄다.</p>`;});
  G.act("다음에요",G.closeCard);}

/* ───────── 작은 화면 ───────── */
const W=360,Hh=420,GY=366,FOOT=[292,352];
let ov=null,cv=null,cx=null,raf=0,st=null,speed0=1;
function injectCSS(){const c=document.createElement("style");c.textContent=`#pkOv{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(6,12,18,.55)}
#pkOv .box{width:min(380px,94vw);background:#12222c;border:1px solid #34505c;border-radius:16px;padding:10px 10px 12px;color:#f6efe1;box-shadow:0 18px 50px rgba(0,0,0,.5)}
#pkOv h3{margin:2px 4px 6px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline}#pkOv h3 small{font-weight:400;color:#a9b8b4;font-size:12px}
#pkOv canvas{display:block;width:100%;border-radius:10px;touch-action:none;background:#8fd0e8}
#pkOv .row{display:flex;gap:6px;margin-top:8px}#pkOv button{flex:1;min-height:42px;border:0;border-radius:10px;font-size:15px;background:#26404b;color:#f6efe1;cursor:pointer}#pkOv button.pri{background:#f0b33a;color:#1b1305;font-weight:700}
#pkOv .tip{font-size:12px;color:#a9b8b4;margin:6px 4px 0;min-height:1.3em}`;document.head.appendChild(c);}
function keyBlock(e){if(!ov)return;e.stopPropagation();const k=e.key;if(e.type==="keydown"){if(k==="ArrowLeft"||k==="a"||k==="A")st.kl=true;else if(k==="ArrowRight"||k==="d"||k==="D")st.kr=true;else if(k===" "||k==="ArrowUp"||k==="w"||k==="W"||k==="Enter"){e.preventDefault();kick();}else if(k==="Escape")close();}
  else if(e.type==="keyup"){if(k==="ArrowLeft"||k==="a"||k==="A")st.kl=false;else if(k==="ArrowRight"||k==="d"||k==="D")st.kr=false;}}
function open(mode){if(ov)close();try{speed0=G.speed||1;G.setSpeed(0);}catch(_){}
  ov=document.createElement("div");ov.id="pkOv";ov.innerHTML=`<div class="box" role="dialog" aria-label="팩차기"><h3><span>🥛 팩차기, ${mode==="rally"?"선배와 주고받기":"혼자 차기"}</span><small id="pkBest"></small></h3><canvas id="pkCv" width="${W}" height="${Hh}"></canvas><div class="tip" id="pkTip">←→ 또는 화면을 눌러 움직이고, 스페이스, 화면 누르기로 찬다</div><div class="row"><button type="button" id="pkGo" class="pri">찬다!</button><button type="button" id="pkAgain">다시</button><button type="button" id="pkX">그만</button></div></div>`;
  document.body.appendChild(ov);cv=$("pkCv");cx=cv.getContext("2d");
  for(const t of ["keydown","keyup","keypress"])window.addEventListener(t,keyBlock,true);
  const px=e=>{const r=cv.getBoundingClientRect();return (e.clientX-r.left)/r.width*W;};
  cv.addEventListener("pointerdown",e=>{e.preventDefault();st.tx=px(e);kick();});cv.addEventListener("pointermove",e=>{if(e.buttons||e.pointerType==="mouse")st.tx=px(e);});
  $("pkGo").onclick=()=>kick();$("pkAgain").onclick=()=>start(mode);$("pkX").onclick=close;start(mode);}
function close(){if(!ov)return;cancelAnimationFrame(raf);for(const t of ["keydown","keyup","keypress"])window.removeEventListener(t,keyBlock,true);ov.remove();ov=null;try{G.setSpeed(speed0||1);}catch(_){}}
function start(mode){cancelAnimationFrame(raf);{const o=ov&&ov.querySelector(".mgRate");if(o)o.remove();}st={mode,clock:0,n:0,over:false,px:W*0.62,tx:null,kl:false,kr:false,leg:0,cool:0,t:performance.now(),say:mode==="rally"?"받아라!":"간다~",sayT:1.6,flash:"",flashT:0,turn:"me",
    pack:{x:mode==="rally"?70:W*0.5,y:150,vx:mode==="rally"?150:20+rr()*40,vy:-380,rot:0,vr:6},sx:64,sleg:0,wind:0};
  $("pkBest").textContent=mode==="rally"?`최고 ${S.rally}번`:`최고 ${S.best}개, 선배 ${SENIOR_BEST}개`;$("pkTip").textContent="←→ 또는 화면을 눌러 움직이고, 스페이스, 화면 누르기로 찬다";loop();}
function say(t,sec){st.say=t;st.sayT=sec||1.6;}
function kick(){if(!st||st.over)return;if(st.clock<st.cool)return;st.cool=st.clock+0.23;st.leg=1;const p=st.pack;const dx=p.x-st.px;
  if(Math.abs(dx)>48||p.y<FOOT[0]||p.y>FOOT[1]+6||p.vy<-60)return; // 헛발질
  const sweet=Math.abs(dx)<13&&p.y>312&&p.y<342;st.n++;snd("hit");
  if(st.mode==="rally"){p.vy=-(620+rr()*60);p.vx=-(150+rr()*70)+dx*1.2;st.turn="senior";}
  else{p.vy=-(sweet?690:600+rr()*130);p.vx=dx*(sweet?2.2:5.5)+(rr()-.5)*(sweet?30:120)+st.wind;}
  p.vr=(rr()-.5)*14;st.flash=sweet?"착!":"툭";st.flashT=0.45;
  if(st.mode==="solo"){if(st.n===10)say("오, 좀 하는데?");if(st.n===20)say("슬슬 바람 분다~");if(st.n===30)say("야… 너 몇 학번이야?");if(st.n===SENIOR_BEST)say("어어, 내 기록…");if(st.n===SENIOR_BEST+1)say("…졌다. 화석은 물러간다.",2.4);if(st.n===60)say("이건 장학금 줘야 돼.");if(st.n===100)say("전설이다. 전설.",3);
    if(st.n>=20)st.wind=(rr()-.5)*Math.min(160,(st.n-15)*5);}}
function seniorKick(){const p=st.pack;st.sleg=1;const miss=rr()<Math.min(0.3,0.03+st.n*0.006);if(miss){say(pk(["아이고 무릎이…","어제 회식을 해서…","05학번은 여기까지다…"]),2.2);st.seniorMiss=true;return;}
  snd("hit");p.vy=-(600+rr()*90);const land=W*0.45+rr()*(W*0.45);const tAir=2*(-p.vy)/1400+0.25;p.vx=(land-p.x)/tAir;p.vr=(rr()-.5)*14;st.turn="me";if(st.n&&st.n%8===0)say(pk(["좋아 좋아!","이 맛이지!","더 높게!","집중!"]));}
function end(reason){st.over=true;const first=S.day!==G.dayIdx();S.plays++;S.day=G.dayIdx();let msg;
  if(st.mode==="rally"){const n=st.n;const rec=n>S.rally;if(rec)S.rally=n;msg=reason==="senior"?`선배가 놓쳤다! 주고받기 ${n}번${rec?", 새 기록":""}. "한 판 더?"`:`주고받기 ${n}번${rec?", 새 기록!":""}. "괜찮아, 팩은 원래 떨어지는 거야."`;
    if(first)xp(Math.min(60,10+n*3),"팩차기");if(reason==="senior"){xp(20,"선배를 이김");pay(2000);}if(n>=15)title("환상의 호흡");}
  else{const n=st.n;const rec=n>S.best;if(rec)S.best=n;msg=`${n}개${rec?", 새 기록!":""} ${n>SENIOR_BEST?"선배 기록을 넘었다!":n>=20?"\"제법인데?\"":n>=5?"\"처음치곤 괜찮네.\"":"\"…다리가 굳었네. 다시!\""}`;
    if(first)xp(Math.min(80,8+n*2),"팩차기");if(n>=10)title("팩차기 새내기");if(n>=30)title("잔디밭의 발");if(n>=50)title("05학번이 인정한 발");if(n>=100)title("팩차기의 신");
    if(n>SENIOR_BEST&&!S.heir){S.heir=true;pay(10000);title("접은 우유팩의 계승자");try{G.post("05학번 선배","내 팩차기 기록이 깨졌다. 이제 진짜 졸업해야 하나");}catch(_){}msg+=" 선배가 십 년 넘게 쓴 접은 우유팩을 물려줬다. (+10,000원)";}}
  save();$("pkTip").textContent=msg;try{window.MiniGames&&window.MiniGames.rateRow("pack","🥛 팩차기",ov.querySelector(".box"));}catch(_){}$("pkBest").textContent=st.mode==="rally"?`최고 ${S.rally}번`:`최고 ${S.best}개, 선배 ${SENIOR_BEST}개`;}
function step(dt){const p=st.pack;st.clock+=dt;
  if(st.tx!=null){const d=st.tx-st.px;st.px+=Math.sign(d)*Math.min(Math.abs(d),340*dt);if(Math.abs(d)<2)st.tx=null;}
  if(st.kl)st.px-=300*dt;if(st.kr)st.px+=300*dt;st.px=Math.max(st.mode==="rally"?130:24,Math.min(W-24,st.px));
  st.leg=Math.max(0,st.leg-dt*5);st.sleg=Math.max(0,st.sleg-dt*5);st.sayT-=dt;st.flashT-=dt;if(st.over)return;
  const g=1400+Math.min(500,st.n*8);p.vy+=g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
  if(p.x<14){p.x=14;p.vx=Math.abs(p.vx)*0.5;}if(p.x>W-14){p.x=W-14;p.vx=-Math.abs(p.vx)*0.5;}
  if(st.mode==="rally"&&st.turn==="senior"&&!st.seniorMiss&&p.vy>0&&p.y>FOOT[0]+14&&p.x<130)seniorKick();
  if(p.y>=GY){p.y=GY;end(st.seniorMiss?"senior":"me");}}
function draw(){const c=cx,p=st.pack;const g=c.createLinearGradient(0,0,0,GY);g.addColorStop(0,"#7cc4e8");g.addColorStop(1,"#d6f0f4");c.fillStyle=g;c.fillRect(0,0,W,GY);
  c.fillStyle="#b9d6c0";c.beginPath();c.moveTo(0,250);c.lineTo(70,200);c.lineTo(150,235);c.lineTo(230,180);c.lineTo(300,225);c.lineTo(W,195);c.lineTo(W,GY);c.lineTo(0,GY);c.fill(); // 관악산
  c.fillStyle="#c9c2b2";c.fillRect(214,236,96,74);c.fillStyle="#8d8778";for(let i=0;i<4;i++)for(let j=0;j<3;j++)c.fillRect(222+i*22,244+j*22,12,12); // 학생회관
  c.fillStyle="#6fb35a";c.fillRect(0,GY-56,W,56+Hh-GY);c.fillStyle="#5da04b";c.fillRect(0,GY,W,Hh-GY);
  const man=(x,col,leg,flip,lbl)=>{c.save();c.translate(x,GY);c.fillStyle="rgba(0,0,0,.18)";c.beginPath();c.ellipse(0,2,20,5,0,0,7);c.fill();c.strokeStyle="#2b3a44";c.lineWidth=5;c.lineCap="round";
    c.beginPath();c.moveTo(-4*flip,-30);c.lineTo(-7*flip,0);c.stroke();c.beginPath();c.moveTo(4*flip,-30);c.lineTo(4*flip+leg*20*flip,-leg*22);c.stroke();
    c.fillStyle=col;c.fillRect(-11,-66,22,38);c.fillStyle="#f1d2b3";c.beginPath();c.arc(0,-78,11,0,7);c.fill();if(lbl){c.fillStyle="#fff";c.font="600 11px sans-serif";c.textAlign="center";c.fillText(lbl,0,-26);}c.restore();};
  man(st.sx,"#3f6fb5",st.sleg,1,"05");man(st.px,"#e9776b",st.leg,-1,"");
  c.fillStyle="rgba(0,0,0,.15)";c.beginPath();c.ellipse(p.x,GY+2,10*(1-Math.min(.6,(GY-p.y)/500)),3,0,0,7);c.fill();
  c.save();c.translate(p.x,p.y-8);c.rotate(p.rot);c.fillStyle="#fbfbf5";c.fillRect(-11,-8,22,16);c.fillStyle="#4a90d9";c.fillRect(-11,-8,22,5);c.strokeStyle="#9aa";c.lineWidth=1;c.strokeRect(-11,-8,22,16);c.restore();
  if(!st.over&&p.vy>0&&p.y>FOOT[0]-60){c.strokeStyle="rgba(255,255,255,.55)";c.setLineDash([4,4]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x,GY);c.stroke();c.setLineDash([]);}
  c.fillStyle="#12222c";c.font="700 40px sans-serif";c.textAlign="center";c.fillText(st.n,W/2,54);c.font="12px sans-serif";c.fillText(st.mode==="rally"?"주고받은 횟수":"찬 개수",W/2,72);
  if(st.flashT>0){c.fillStyle=st.flash==="착!"?"#d9480f":"#555";c.font="700 20px sans-serif";c.fillText(st.flash,st.px,GY-100);}
  if(st.sayT>0&&st.say){c.font="13px sans-serif";const w=c.measureText(st.say).width+16;const bx=Math.min(W-w-6,Math.max(6,st.sx-10));c.fillStyle="#fff";c.fillRect(bx,GY-128,w,24);c.fillStyle="#12222c";c.textAlign="left";c.fillText(st.say,bx+8,GY-111);}
  if(st.over){c.fillStyle="rgba(10,20,28,.55)";c.fillRect(0,150,W,70);c.fillStyle="#fff";c.font="700 22px sans-serif";c.textAlign="center";c.fillText(st.seniorMiss?"선배가 놓쳤다!":"떨어졌다!",W/2,182);c.font="13px sans-serif";c.fillText("'다시'를 누르면 한 판 더",W/2,205);}}
/* 화면이 느려도(저사양, 휴대폰) 놀이 속도는 그대로: 지난 실제 시간만큼 1/120초씩 잘게 나눠 계산한다. 0.25초 넘게 밀리면 버린다 */
function sim(dt){let left=Math.min(0.25,dt);while(left>1e-6){const h=Math.min(1/120,left);step(h);left-=h;}}
function loop(){if(!ov)return;const now=performance.now();const dt=(now-st.t)/1000;st.t=now;if(!st.manual)sim(dt);draw();raf=requestAnimationFrame(loop);}

/* ───────── 붙이기 ───────── */
let tickT=0,ready=false;
function frame(){if(!ready||!SR)return;const now=performance.now();if(now-tickT<600)return;tickT=now;const P=G.P;const vis=R.started&&here()&&Math.hypot(P.x-SR.c[0],P.z-SR.c[1])<320;SR.obj.visible=vis;if(!vis)return;if(!SR.model&&now>(SR.nextModelTry||0)){SR.nextModelTry=now+3000;upgradeSenior(SR);}
  SR.obj.rotation.y=Math.atan2(P.x-SR.c[0],P.z-SR.c[1]);SR.pack.position.y=0.5+Math.abs(Math.sin(now/260))*0.5;
  if(!ov&&!P.inside&&now>SR.nextCall&&Math.hypot(P.x-SR.c[0],P.z-SR.c[1])<38&&document.getElementById("card").hidden){SR.nextCall=now+45000;try{SR.n=SR.n||{obj:SR.obj};G.say(SR.n,pk(CALLS));SR.bubEnd=now+4500;}catch(_){G.toast("05학번 선배: \""+pk(CALLS)+"\"");}}
  if(SR.n&&SR.n.bubble&&now>SR.bubEnd){SR.obj.remove(SR.n.bubble);try{SR.n.bubble.material.map.dispose();SR.n.bubble.material.dispose();}catch(_){}SR.n.bubble=null;}}
function boot(){X=window.RPGX;G=window.__g;if(!X||!G||!window.THREE||!window.RPG||!window.RPG._||!X._story||!G.SU||!G.NODES||!G.NODES.length){setTimeout(boot,180);return;}
  A=window.RPG._;R=window.__rpg;try{mkSenior();}catch(e){console.warn("Pack build",e);return;}injectCSS();
  const bi=X.interact,bh=X.hint,bf=X.frame;
  X.interact=(...a)=>{if(!ov&&R.started&&!G.P.inside&&!G.P.riding&&$("card").hidden&&nearSr(6)){talk();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(R.started&&!G.P.inside&&!G.P.riding&&nearSr(6))return "<kbd>E</kbd> 05학번 선배: 팩차기 하지 않을래?";return bh?bh(h,...a):undefined;};
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("Pack frame",e);}return r;};
  try{if(window.Lexicon&&!window.Lexicon.W.some(w=>w[0]==="pack"))window.Lexicon.W.push(["pack","팩차기","다 마신 우유팩을 납작하게 접어 제기처럼 차는 놀이.","2000년대 잔디밭마다 이걸 하는 무리가 있었다. 05학번 선배가 아직도 한다.",()=>S.plays>=1]);}catch(_){}
  try{X._more.TITLES.push(["pk_30","잔디밭의 발",()=>S.best>=30,"팩차기 30개"],["pk_heir","접은 우유팩의 계승자",()=>S.heir,"05학번 선배의 기록 넘기"]);}catch(_){}
  ready=true;window.PackGame={S,open,close,talk,kick,start,sim,get state(){return st},get senior(){return SR},SENIOR_BEST,frame};}
boot();
})();

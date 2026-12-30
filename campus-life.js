/* 관악 생활 (campus-life.js, window.CampusLife) — 캠퍼스 곳곳의 작은 사건, 특별한 사람들, 숨은 재미.
   데이터는 campus-life.json(사건 incidents, 특별 NPC npcs, 숨은 방 rooms, 몸짓 이스터에그 emotes).
   괴담(밤, 비, 새벽에만 보이는 현상), 괴담 퀘스트, 이스터에그 글은 전설 팩 legends/clife-campus-ghosts.json에 있고 legends.js가 띄운다.
   장소와 조건은 legends.js 형식을 그대로 쓴다(Legends.place, Legends.cond, chance는 그날 하루 한 번 굴림).
   ── 하는 일 ──
   1) 사건: 조건이 맞고 플레이어 220m 안인 사건 중 가까운 것 최대 3개(휴대폰, 품질 낮음 2개)만 지도에 연출(작은 새 떼, 종이 날림, 사람 무리, 소품, 불빛, 무지개).
      다가가 E로 참여하면 선택지 카드, 보상은 Balance.grant("explore","clife:<id>"). 사건마다 게임 하루 한 번. 희귀 사건은 하루 1%.
   2) 특별 NPC 12명: 실존 인물이 아닌 '서울대 전설의 인물 원형' 가상 캐릭터. 시간대별 일정(장소), 대사, 3단계 부탁, 처음 만나면 도감 기록.
      모습은 ASSETS.makePerson(종류, 꾸미기) 재사용. 140m 안 가까운 5명만 그린다. 일정이 건물 안이면 숨고 건물 카드에 '찾아가기' 버튼.
      부탁 단계 목표는 P.quests(kind "clife")에 넣어 QuestNav가 길을 안내한다.
   3) 숨은 방 3곳(건물 카드 버튼), 몸짓 이스터에그 5개(Emote.play 감싸기) → Legends.egg(id).
   5) 보스전 4개(bosses): 부탁을 끝낸 자리지기 할아버지, 별점 다섯, 정상 교수, 시계 노인은 조건(밤/시험 기간, 점심, 새벽, 자정 전)에서 '⚔️ 도전'.
      wild.js의 턴제 겨루기(Wild.spawn에 상대 객체를 직접 넘김, 다가가면 차례대로 기술 고르기)를 그대로 쓴다. 기세를 다 꺾으면 승리: 칭호, 명물 아이템(처음 한 번), 하루 한 번.
   6) 미담(kindness) 10개: 특별 NPC가 누군가를 돕는 장면이 가끔 지도에 일어나고, 참여하면 미담 수첩 기록 + 그 NPC와 인연(3번마다 인맥 보너스).
   4) 도감: 놀거리(🎐)의 '🏮 관악 생활 도감'. 인물, 괴담(clife 목격담과 괴담 퀘스트), 사건, 숨은 재미.
   성능: 사건 판정 0.5초마다, 연출은 InstancedMesh 위주(사건 하나에 그리기 1~8번), 멀어지면 바로 dispose. NPC는 거리 안에서만 보인다.
   자동 테스트(navigator.webdriver)에서는 알림, 자동 카드 없이 조용히 진행(?clife=1이면 켬). ?clife=0 이면 아무것도 안 한다.
   규칙: 실존 인물 이름, 얼굴, 발언 금지(모두 가상 인물). 저장 localStorage "gwanak-clife-v1".
   API: window.CampusLife = {S, D, open(), close(), active(), npcs(), talk(id), join(id), spawnNear(id), reset()} */
(function(){
"use strict";
if(/[?&]clife=0/.test(location.search))return;
const KEY="gwanak-clife-v1";
const QUIET=!!navigator.webdriver&&!/[?&](rpg|clife)=1/.test(location.search);
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const hashS=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(e){}};
const tr=s=>{try{return window.I18N&&I18N.t?I18N.t(s):s;}catch(e){return s;}};
const fmt=(s,...a)=>{let i=0;return s.replace(/\{s\}/g,()=>a[i++]);};
const S0=()=>({v:1,met:{},talk:{},tday:{},q:{},qdone:{},inc:{},incDay:{},seenRare:{},emo:{},kind:{},bond:{},boss:{},bossDay:{}});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
let G=null,X=null,D=null,LG=null,T=null;
const H=()=>G.hourOf(),DAY=()=>G.dayIdx();
const LOW=()=>{try{return /low/.test(document.body.dataset.gfx||"")||/[?&]gfx=low/.test(location.search)||matchMedia("(max-width:700px)").matches;}catch(e){return false;}};
const MAXD=220,FAR=320;

/* ───────── 보상 ───────── */
function fx(f,key){if(!f)return [];const out=[];const R=window.RPG&&window.RPG._;
  try{const xp=f.xp||0,money=f.pay>0?f.pay:0,rep=f.rep||0;
    if(window.Balance&&Balance.grant&&(xp||money||rep)){Balance.grant("explore","clife:"+key,{xp,money,rep});}
    else{if(xp&&R&&R.xp)R.xp(xp,"관악 생활");if(money)G.P.pay+=money;if(rep)G.P.rep+=rep;}
    if(xp)out.push(fmt2("경험치 +{#}",xp));if(money)out.push(fmt2("관악페이 +{#}원",money));if(rep)out.push(fmt2("인맥 +{#}",rep));
    if(f.pay<0){G.P.pay=Math.max(0,G.P.pay+f.pay);out.push(fmt2("관악페이 −{#}원",-f.pay));}
    if(f.st&&R&&R.st){R.st(f.st);out.push(fmt2(f.st>0?"체력 +{#}":"체력 −{#}",Math.abs(f.st)));}
    if(f.badge)G.badge(f.badge[0],f.badge[1]);
    snd("good");G.markSide&&G.markSide();}catch(e){console.warn("[clife] fx",e);}
  return out;}
function fmt2(s,n){return tr(s.replace("{#}",String(n)));}
const fxLine=a=>a.length?`<p class="note">${a.map(E).join(", ")}</p>`:"";
const cardHidden=()=>{const c=$("card");return !c||c.hidden;};
function show(fn){if(QUIET){try{fn(true);}catch(e){}return;}if(cardHidden())fn();else setTimeout(()=>show(fn),1200);}
function card(title,sub,html,btns){G.cardOpen(title,sub,`<div class="cl-card">${html}</div>`);for(const [l,f,p] of (btns||[["계속",G.closeCard,true]]))G.act(l,f,p);}
const toast=s=>{if(QUIET)return;try{window.FunHub&&FunHub.notify?FunHub.notify(s,{src:"관악 생활"}):G.toast(s);}catch(e){}};
const egg=id=>{try{window.Legends&&Legends.egg(id);}catch(e){}};

/* ───────── 공유 재료 ───────── */
let MAT=null;
function mats(){if(MAT)return MAT;const T3=THREE;MAT={lam:new T3.MeshLambertMaterial({color:"#ffffff"}),
  paper:new T3.MeshLambertMaterial({color:"#ffffff",side:T3.DoubleSide}),
  glow:new T3.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:0.9,depthWrite:false}),
  box:new T3.BoxGeometry(1,1,1),plane:new T3.PlaneGeometry(0.26,0.34),sph:new T3.SphereGeometry(0.16,8,6)};return MAT;}
const col=c=>new THREE.Color(c);
/* 새, 고양이, 오리 등 몸+머리 InstancedMesh 두 개 */
const FLOCK={pigeon:[0.22,0.2,0.36,0.14],duck:[0.34,0.28,0.5,0.2],cat:[0.26,0.26,0.56,0.24],magpie:[0.2,0.18,0.42,0.13],snowduck:[0.36,0.3,0.48,0.24],cap:[0.4,0.06,0.4,0]};
function mkFlock(p,g){const m=mats(),n=p.n||8,sz=FLOCK[p.what]||FLOCK.pigeon,cs=[].concat(p.c||"#888");
  const body=new THREE.InstancedMesh(m.box,m.lam,n),head=sz[3]?new THREE.InstancedMesh(m.box,m.lam,n):null;
  const st=[];for(let i=0;i<n;i++){const a=i/n*6.283+rr(),r=p.line?0:1.2+rr()*2.6;
    st.push({x:p.line?(i-n/2)*0.9:Math.cos(a)*r,z:p.line?0:Math.sin(a)*r,y:p.fly?2+rr()*4:0,ph:rr()*6,a:rr()*6.28,c:col(cs[i%cs.length])});
    body.setColorAt(i,st[i].c);if(head)head.setColorAt(i,p.what==="magpie"||p.what==="pigeon"?col("#2a2e33"):st[i].c);}
  g.add(body);if(head)g.add(head);const o=new THREE.Object3D();
  return t=>{const leave=g.userData.leave;for(let i=0;i<n;i++){const s=st[i];
      if(!p.still){if(p.fly||leave){s.a+=0.012;const R=p.what==="cap"?6:3.5;s.x=Math.cos(s.a+i)*R;s.z=Math.sin(s.a+i)*R;s.y=(p.fly?3+Math.sin(t*1.5+s.ph):0)+(leave||0)*6;}
        else{s.y=Math.max(0,Math.sin(t*4+s.ph))*0.18;if(p.line){s.x+=0.006;if(s.x>n/2)s.x=-n/2;}else if(Math.sin(t*0.7+s.ph)>0.97){s.x+=(rr()-0.5)*0.3;s.z+=(rr()-0.5)*0.3;}}}
      o.position.set(s.x,s.y+sz[1]/2,s.z);o.rotation.set(0,p.line?Math.PI/2:s.a+(p.fly?Math.PI/2:0),0);o.scale.set(sz[0],sz[1],sz[2]);o.updateMatrix();body.setMatrixAt(i,o.matrix);
      if(head){o.translateZ(0.5);o.position.y+=sz[1]*0.6;o.scale.set(sz[3],sz[3],sz[3]);o.updateMatrix();head.setMatrixAt(i,o.matrix);}}
    body.instanceMatrix.needsUpdate=true;if(head)head.instanceMatrix.needsUpdate=true;};}
function mkPaper(p,g){const m=mats(),n=Math.round((p.n||30)*(LOW()?0.5:1)),cs=[].concat(p.c);const im=new THREE.InstancedMesh(m.plane,m.paper,n);
  const st=[];for(let i=0;i<n;i++){st.push({x:(rr()-0.5)*9,y:rr()*5,z:(rr()-0.5)*9,r:rr()*6,s:0.4+rr()*0.6});im.setColorAt(i,col(cs[i%cs.length]));}
  g.add(im);const o=new THREE.Object3D();
  return (t,dt)=>{for(let i=0;i<n;i++){const s=st[i];s.y-=dt*s.s;s.x+=Math.sin(t+s.r)*dt*0.8;s.r+=dt*2;if(s.y<0.02){if(g.userData.leave)s.y=0.02;else{s.y=4+rr()*2;s.x=(rr()-0.5)*9;s.z=(rr()-0.5)*9;}}
      o.position.set(s.x,s.y,s.z);o.rotation.set(s.r,s.r*0.7,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);}im.instanceMatrix.needsUpdate=true;};}
function mkGlow(p,g){const m=mats(),n=p.n||5,cs=[].concat(p.c);const im=new THREE.InstancedMesh(m.sph,m.glow,n);const st=[];
  for(let i=0;i<n;i++){st.push({a:rr()*6.28,r:1+rr()*3,y:1+rr()*2,ph:rr()*6});im.setColorAt(i,col(cs[i%cs.length]));}g.add(im);const o=new THREE.Object3D();
  return (t,dt)=>{for(let i=0;i<n;i++){const s=st[i];
      if(p.rain){s.y-=dt*14;s.a+=dt*0.1;if(s.y<-2)s.y=30+rr()*20;o.position.set(Math.cos(s.a)*s.r*6+s.y*0.6,s.y,Math.sin(s.a)*s.r*6);o.scale.set(1,3,1);}
      else{if(p.sweep||p.fly)s.a+=dt*(p.fly?1.6:0.5);o.position.set(Math.cos(s.a)*s.r,s.y+Math.sin(t*2+s.ph)*(p.fly?0.8:0.25),Math.sin(s.a)*s.r);o.scale.setScalar(p.fly?2.2:1);}
      o.updateMatrix();im.setMatrixAt(i,o.matrix);}im.instanceMatrix.needsUpdate=true;};}
/* 소품 묶음: [가로, 높이, 깊이, 색, x, z, 회전] */
const SETS={stage:[[10,1,6,"#3a3f4a",0,-6],[0.6,4,0.6,"#222",-4.6,-8.6],[0.6,4,0.6,"#222",4.6,-8.6],[10,0.4,0.6,"#222",0,-8.6,0,4],[1,1.6,1,"#111",-5.6,-3],[1,1.6,1,"#111",5.6,-3]],
  bikes:[[0.1,0.9,1.6,"#2b5f8a",-3,0,1.2],[0.1,0.9,1.6,"#b5322a",-2,0,1.2],[0.1,0.9,1.6,"#222",-1,0,1.25],[0.1,0.9,1.6,"#f0b33a",0,0,1.3],[0.1,0.9,1.6,"#5ec2b0",1,0,1.3],[0.1,0.9,1.6,"#eee",2,0,1.35]],
  mat:[[3.4,0.03,2.6,"#5ec2b0",0,0],[0.4,0.3,0.3,"#f0b33a",0.6,0.3],[0.5,0.2,0.3,"#e9776b",-0.5,-0.4]],
  boxes:[[0.8,0.6,0.6,"#c9a06b",0,0],[0.6,0.5,0.6,"#b88d5a",0.9,0.1],[0.7,0.5,0.5,"#c9a06b",0.3,0.8],[0.5,0.4,0.5,"#d8b27c",0.2,0.1,0,0.6],[1,0.7,0.7,"#b88d5a",-0.9,0.4],[0.6,0.4,0.4,"#c9a06b",-0.7,0.3,0,0.7]],
  table:[[2.4,0.08,0.9,"#f3f1ea",0,0,0,0.75],[0.08,0.75,0.08,"#888",-1.1,-0.35],[0.08,0.75,0.08,"#888",1.1,0.35],[0.4,0.2,0.3,"#e9776b",-0.5,0,0,0.9],[0.4,0.2,0.3,"#5ec2b0",0.4,0,0,0.9]],
  umbrellas:[[0.6,0.9,0.6,"#555",0,0],[0.04,1.1,0.04,"#cfe8ff",-0.15,0.1],[0.04,1.1,0.04,"#cfe8ff",0.1,-0.1],[0.04,1.1,0.04,"#cfe8ff",0.2,0.15],[0.04,1.1,0.04,"#2b2f3a",-0.05,-0.2]],
  chairs:[[0.5,0.5,0.5,"#2b2f3a",-2,0],[0.5,0.5,0.5,"#2b2f3a",-0.8,0.2],[0.5,0.5,0.5,"#2b2f3a",0.4,-0.1],[0.4,0.3,0.1,"#111",-2,0,0,0.75],[0.3,0.4,0.3,"#3f8a4a",0.4,-0.1,0,0.75]],
  openumb:[]};
(function(){const cs=["#e9776b","#f0b33a","#5ec2b0","#3b5b8a","#d62839","#8a6fd1","#ffffff","#ff9ec7"];for(let i=0;i<10;i++){const a=i/10*6.28;SETS.openumb.push(["U",0,0,cs[i%cs.length],Math.cos(a)*3+(i%2),Math.sin(a)*2.2]);}})();
function mkProps(p,g){
  if(p.set==="truck"){const truck=FleetModels.parked("bongo");truck.position.z=-3;g.add(truck);return null;}
  const set=SETS[p.set]||[];const T3=THREE;const geos=[];
  for(const s of set){let mesh;if(s[0]==="U"){const ge=new T3.ConeGeometry(0.75,0.45,8,1,true);geos.push(ge);mesh=new T3.Mesh(ge,new T3.MeshLambertMaterial({color:s[3],side:T3.DoubleSide}));mesh.position.set(s[4],0.25,s[5]);mesh.rotation.set(1.1,0,(rr()-0.5)*0.6);}
    else{mesh=new T3.Mesh(mats().box,new T3.MeshLambertMaterial({color:s[3]}));mesh.scale.set(s[0],s[1],s[2]);mesh.position.set(s[4],(s[7]||0)+s[1]/2,s[5]);mesh.rotation.y=s[6]||0;}
    mesh.userData.own=true;g.add(mesh);}
  g.userData.geos=(g.userData.geos||[]).concat(geos);return null;}
function mkArc(p,g){const cs=["#ff4d4d","#ffa94d","#ffe14d","#6bdc6b","#4da6ff","#8a6fd1"];const geos=[];
  for(let k=0;k<2;k++)cs.forEach((c,i)=>{const ge=new THREE.TorusGeometry(60+k*9-i*1.1,0.55,4,40,Math.PI);geos.push(ge);
    const m=new THREE.Mesh(ge,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:k?0.18:0.32,depthWrite:false}));m.position.set(0,-6,-90);m.userData.own=true;g.add(m);});
  g.userData.geos=geos;return null;}
function mkCrowd(p,g,id){const A=window.ASSETS;const n=p.n||4,ppl=[];
  for(let i=0;i<n;i++){let o;try{if(A&&A.makePerson)o=A.makePerson(p.kind||"fresh",{});}catch(e){}if(!o)o=G.person(pk(["#e9776b","#5ec2b0","#f0b33a","#3b5b8a"]));
    let x,z,ry;if(p.shape==="ring"){const a=i/n*6.283;x=Math.cos(a)*2.2;z=Math.sin(a)*2.2;ry=-a-Math.PI/2;}else if(p.shape==="line"){x=(i-n/2)*0.9;z=2;ry=Math.PI/2;}else{x=(rr()-0.5)*3;z=(rr()-0.5)*3;ry=rr()*6.28;}
    o.position.set(x,0,z);o.rotation.y=ry;o.userData.crowd=true;g.add(o);ppl.push(o);}
  if(p.sign&&G.makeLabel){const s=G.makeLabel(p.sign);s.scale.multiplyScalar(0.3);s.position.set(ppl[0].position.x,2.6,ppl[0].position.z);g.add(s);}
  return t=>{for(let i=0;i<ppl.length;i++)ppl[i].position.y=Math.max(0,Math.sin(t*3+i))*0.04;};}
function mkNpcPart(p,g){const def=D.npcs.find(x=>x.id===p.id);if(!def)return null;let o=null;try{const A=window.ASSETS;if(A&&A.makePerson)o=A.makePerson(def.kind,{extra:def.extra,top:def.top});}catch(e){}
  if(!o)o=G.person(def.top);o.position.set(0.9,0,0);o.rotation.y=-Math.PI/2;o.userData.crowd=true;g.add(o);
  if(G.makeLabel){const s=G.makeLabel(def.emoji+" "+def.name);s.scale.multiplyScalar(0.26);s.position.set(0.9,2.5,0);g.add(s);}return null;}
const MK={flock:mkFlock,paper:mkPaper,glow:mkGlow,props:mkProps,arc:mkArc,crowd:mkCrowd,npc:mkNpcPart};
const ALLI=()=>D.incidents.concat(D.kindness||[]);
function disposeGroup(g){mats();G.scene.remove(g);g.traverse(o=>{
    if(o.userData.crowd&&o.userData.rig){
      window.ASSETS?.disposeCharacter?.(o);
      o.userData.rig=null;
    }
    if(o.isInstancedMesh){o.dispose&&o.dispose();}else if(o.isMesh&&o.userData.own&&o.material&&o.material!==MAT.lam&&o.material!==MAT.glow)o.material.dispose();
    if(o.isSprite&&o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});
  for(const ge of (g.userData.geos||[]))ge.dispose();
  g.clear(); // 끝난 사람은 다음 아바타 후보에서 뺀다.
}

/* ───────── 사건 ───────── */
const ACT=new Map();// id → {d,g,x,z,ups,leaveT}
const doneToday=d=>S.incDay[d.id]===DAY();
function spot(pl,id,off){let [x,z]=pl.b&&pl.door?pl.door:pl.c;const a=(hashS(id)%628)/100;const r=off==null?(pl.b?7:4):off;x+=Math.cos(a)*r;z+=Math.sin(a)*r;
  if(G.buildingAt&&G.buildingAt(x,z,1)){const f=G.freeSpot(x,z,pl.c[0],pl.c[1]);x=f[0];z=f[1];}return [x,z];}
function spawn(d){const pl=LG.place(d.at);if(!pl)return null;const [x,z]=spot(pl,d.id);const g=new THREE.Group();g.position.set(x,G.hAt(x,z),z);g.rotation.y=(hashS(d.id)%628)/100;
  const ups=[];for(const p of d.look||[]){const f=MK[p.k];if(!f)continue;try{const u=f(p,g,d.id);if(u)ups.push(u);}catch(e){console.warn("[clife] look",d.id,e);}}
  if(G.makeLabel){const s=G.makeLabel(d.emoji+" "+d.name);s.scale.multiplyScalar(0.32);s.position.y=d.id==="doublerainbow"?6:4.2;g.add(s);}
  G.scene.add(g);const o={d,g,x,z,ups,leaveT:0};ACT.set(d.id,o);return o;}
function despawn(id){const o=ACT.get(id);if(!o)return;try{disposeGroup(o.g);}catch(e){}ACT.delete(id);}
let incT=0,noticed={};
function incTick(){const p=G.P,max=LOW()?2:3;const cands=[];
  for(const d of ALLI()){if(doneToday(d)&&!ACT.has(d.id))continue;const pl=LG.place(d.at);if(!pl||!pl.c||!isFinite(pl.c[0]))continue;
    const dist=Math.hypot(p.x-pl.c[0],p.z-pl.c[1]);if(dist>(ACT.has(d.id)?FAR:MAXD))continue;
    if(!ACT.has(d.id)&&!LG.cond(d.when,"cl_"+d.id))continue;cands.push([dist,d]);}
  cands.sort((a,b)=>a[0]-b[0]);const want=new Set(cands.slice(0,max).map(c=>c[1].id));
  for(const id of [...ACT.keys()]){const o=ACT.get(id);if(!want.has(id)&&!o.leaveT)despawn(id);}
  for(const [dist,d] of cands.slice(0,max)){if(ACT.has(d.id))continue;spawn(d);
    const day=DAY();if(noticed[d.id]!==day&&dist<130){
      noticed[d.id]=day;if(QUIET)continue;
      const rare=d.cat==="희귀",title=rare?tr("✨ 아주 드문 일이 근처에서 일어나고 있다"):fmt(tr("근처에서 무슨 일이: {s}"),tr(d.emoji+" "+d.name));
      if(window.Notify?.push)Notify.push({type:"event",title,action:"inc",discovery:!rare});else toast(title);}}}
function nearInc(){const p=G.P;if(p.inside||p.riding)return null;let best=null,bd=7.5;for(const o of ACT.values()){if(o.leaveT||doneToday(o.d))continue;const dd=Math.hypot(p.x-o.x,p.z-o.z);if(dd<bd){bd=dd;best=o;}}return best;}
function join(id,pickI){const o=ACT.get(id)||(()=>{const d=ALLI().find(x=>x.id===id);return d?{d,x:0,z:0,g:null}:null;})();if(!o)return false;const d=o.d;
  if(doneToday(d)){toast(tr("오늘은 이미 함께했다. 내일 또 일어날지도."));return false;}
  const choose=i=>{const c=d.ch[i];S.incDay[d.id]=DAY();S.inc[d.id]=(S.inc[d.id]||0)+1;if(d.cat==="희귀")S.seenRare[d.id]=Date.now();save();
    const got=fx(c.fx,d.id);if(o.g){o.g.userData.leave=0.01;o.leaveT=performance.now();}
    if(d.cat==="미담"){S.kind[d.id]=(S.kind[d.id]||0)+1;if(d.npc)S.bond[d.npc]=(S.bond[d.npc]||0)+1;save();const k=Object.keys(S.kind).length;if(k===3)G.badge("cl_kind3",tr("관악 미담 수집가"));if(k===(D.kindness||[]).length)G.badge("cl_kindall",tr("관악의 따뜻한 손"));
      if(d.npc&&S.bond[d.npc]%3===0)fx({rep:1},"bond:"+d.npc);}
    const n=Object.keys(S.inc).filter(k=>D.incidents.some(x=>x.id===k)).length;if(n===5)G.badge("cl_inc5","관악 사건 반장");if(n===15)G.badge("cl_inc15","관악 사건 해결사");if(n===D.incidents.length&&d.cat!=="미담")G.badge("cl_incall","관악의 모든 하루");
    return `<p>${E(c.txt)}</p>`+fxLine(got);};
  if(pickI!=null||QUIET){choose(pickI||0);return true;}
  card(d.emoji+" "+d.name,d.cat,`<p>${E(d.b)}</p>`,d.ch.map((c,i)=>[c.label,()=>{const h=choose(i);card(d.emoji+" "+d.name,d.cat,h,[["계속",G.closeCard,true]]);},i===0]));snd("rumor");return true;}
function incFrame(rdt){const t=performance.now()/1000;for(const [id,o] of ACT){if(o.leaveT){o.g.userData.leave=Math.min(1,(performance.now()-o.leaveT)/3000);if(o.g.userData.leave>=1){despawn(id);continue;}}
    const dd=Math.hypot(G.P.x-o.x,G.P.z-o.z);o.g.visible=dd<FAR&&!G.P.inside;if(!o.g.visible||dd>160)continue;for(const u of o.ups)u(t,Math.min(rdt,0.05));}}

/* ───────── 특별 NPC ───────── */
const NP=[];// {def,o,x,z,path,key,pl,inB,label}
function entryNow(def){const h=H();for(const e of def.sched)if(h>=e[0]&&h<e[1])return e;return null;}
function npcTarget(n,e){const pl=LG.place(e[2]);if(!pl)return null;const s=spot(pl,n.def.id,pl.b?5+(hashS(n.def.id)%4):2+(hashS(n.def.id)%5));return {pl,x:s[0],z:s[1],inB:e[3]&&pl.b?pl.b:null};}
function mkNpcMesh(n){const def=n.def,A=window.ASSETS;let o;
  try{if(A&&A.makePerson){o=new THREE.Group();const m=A.makePerson(def.kind,{extra:def.extra,top:def.top});o.add(m);}}catch(e){o=null;}
  if(!o){o=G.person(def.top);}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.06,6,20),new THREE.MeshBasicMaterial({color:"#ffcf5a"}));ring.rotation.x=Math.PI/2;ring.position.y=0.05;ring.userData.own=true;o.add(ring);
  if(G.makeLabel){const s=G.makeLabel(def.emoji+" "+def.name);s.scale.multiplyScalar(0.28);s.position.y=2.5;o.add(s);n.label=s;window.Labels&&Labels.register("npc",s);}
  G.scene.add(o);return o;}
function npcTick(){const p=G.P;
  for(const n of NP){const e=entryNow(n.def);const key=e?n.def.sched.indexOf(e)+"@"+DAY():null;
    if(key!==n.key){n.key=key;n.tgt=e?npcTarget(n,e):null;n.path=[];
      if(n.tgt){const far=Math.hypot(p.x-n.x,p.z-n.z)>180&&Math.hypot(p.x-n.tgt.x,p.z-n.tgt.z)>180;
        if(n.x==null||far){n.x=n.tgt.x;n.z=n.tgt.z;}
        else{try{const a=G.nearestNode(n.x,n.z),b=G.nearestNode(n.tgt.x,n.tgt.z);const ph=G.astar(a,b);if(ph&&ph.length<400)n.path=ph.map(i=>G.NODES[i]).concat([[n.tgt.x,n.tgt.z]]);}catch(err){}
          if(!n.path.length)n.path=[[n.tgt.x,n.tgt.z]];}}}}
  // 그릴 사람: 바깥, 140m 안, 가까운 5명
  const vis=NP.filter(n=>n.tgt&&!n.tgt.inB&&n.x!=null&&!p.inside&&Math.hypot(p.x-n.x,p.z-n.z)<140).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z)).slice(0,LOW()?3:5);
  for(const n of NP){const want=vis.includes(n)&&!n.boss;if(want&&!n.o)n.o=mkNpcMesh(n);if(n.o)n.o.visible=want;
    if(want&&!S.met[n.def.id]&&!n.hinted&&Math.hypot(p.x-n.x,p.z-n.z)<30){n.hinted=1;toast(fmt(tr("👀 저기 {s}"),tr(n.def.name)));}}}
function npcFrame(rdt){const dt=Math.min(rdt,0.05);
  for(const n of NP){if(!n.tgt||n.x==null)continue;
    if(n.path.length&&!n.talking){const [tx,tz]=n.path[0];const dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz),sp=1.35*(G.speed>1?Math.min(G.speed,6):1);
      if(d<0.4)n.path.shift();else{const s=Math.min(d,sp*dt);n.x+=dx/d*s;n.z+=dz/d*s;n.ry=Math.atan2(dx,dz);}}
    if(n.o&&n.o.visible){n.o.position.set(n.x,G.hAt(n.x,n.z),n.z);if(n.ry!=null)n.o.rotation.y=n.ry;}}}
function nearNpc(){const p=G.P;if(p.inside||p.riding||BOSS)return null;let best=null,bd=3.4;for(const n of NP){if(!n.o||!n.o.visible||n.boss)continue;const d=Math.hypot(p.x-n.x,p.z-n.z);if(d<bd){bd=d;best=n;}}return best;}
function meet(n){if(S.met[n.def.id])return;S.met[n.def.id]={day:DAY(),t:Date.now()};save();fx({xp:10},"meet:"+n.def.id);toast(fmt(tr("도감에 기록: {s}"),tr(n.def.name)));
  const k=Object.keys(S.met).length;if(k===3)G.badge("cl_met3","관악 사람 구경꾼");if(k===D.npcs.length){G.badge("cl_metall","관악의 모든 얼굴");}}
function talk(id,back){const n=typeof id==="string"?NP.find(x=>x.def.id===id):id;if(!n)return false;const def=n.def;meet(n);back=back||G.closeCard;n.talking=true;setTimeout(()=>{n.talking=false;},8000);
  if(n.o&&G.P){n.ry=Math.atan2(G.P.x-n.x,G.P.z-n.z);}
  const i=(S.talk[def.id]||0)%def.lines.length;S.talk[def.id]=(S.talk[def.id]||0)+1;
  if(S.tday[def.id]!==DAY()){S.tday[def.id]=DAY();fx({xp:5},"talk:"+def.id);}save();
  const q=def.quest,qi=S.q[def.id],btns=[];let note="";
  btns.push(["💬 이야기 더 듣기",()=>talk(n,back),true]);
  if(!S.qdone[def.id]){if(qi==null)btns.push([fmt(tr("🤝 부탁 들어주기: {s}"),tr(q.name)),()=>{S.q[def.id]=0;save();syncQuest();const st=q.steps[0];card(def.emoji+" "+def.name,q.name,`<p>${E(st.title)}</p>`,[["계속",back,true]]);}]);
    else{const st=q.steps[qi];if(st.talk)btns.push(["✅ 다녀왔어요",()=>finishQuest(n,back)]);else note=fmt(tr("진행 중: {s}"),tr(st.title));}}
  const bb=bossOf(n);if(bb&&bossReady(n))btns.push([fmt(tr("⚔️ 도전: {s}"),tr(bb.n)),()=>{card(bb.e+" "+bb.n,def.name,`<p>${E(bb.intro)}</p><p class="note">${E(bb.d)}</p>`,[[fmt(tr("⚔️ 도전: {s}"),tr(bb.n)),()=>startBoss(n),true],["인사하고 헤어진다",back]]);}]);
  btns.push(["📖 관악 생활 도감",()=>{G.closeCard();open("people");}]);btns.push(["인사하고 헤어진다",back]);
  card(def.emoji+" "+def.name,def.title,`<p>"${E(def.lines[i])}"</p>${note?`<p class="note">${E(note)}</p>`:""}`,btns);snd("rumor");return true;}
function finishQuest(n,back){const def=n.def,q=def.quest;const st=q.steps[q.steps.length-1];S.qdone[def.id]={day:DAY(),t:Date.now()};delete S.q[def.id];save();
  const got=fx(q.reward,"quest:"+def.id);syncQuest();const k=Object.keys(S.qdone).length;if(k===6)G.badge("cl_q6","관악 해결사");if(k===D.npcs.length){G.badge("cl_qall","관악 모두의 부탁");try{const s=window.RPGX&&RPGX._story;if(s&&s.S&&!s.S.titles.includes("관악 모두의 친구"))s.S.titles.push("관악 모두의 친구");}catch(e){}}
  G.post&&G.post("관악당봇",`누군가 ${def.name}의 부탁을 들어줬다고 합니다`);
  const html=`<p>${E(st.txt)}</p><p><b>${E(tr("부탁 완료!"))}</b></p>`+fxLine(got);if(QUIET)return;card(def.emoji+" "+def.name,q.name,html,[["계속",back||G.closeCard,true]]);}
function questTick(){for(const n of NP){const qi=S.q[n.def.id];if(qi==null)continue;const st=n.def.quest.steps[qi];if(!st||st.talk)continue;const pl=LG.place(st.at);
    if(pl&&LG.atPlace(pl)){S.q[n.def.id]=qi+1;save();syncQuest();fx({xp:12},"qstep:"+n.def.id+qi);const nx=n.def.quest.steps[qi+1];
      show(q=>{if(q)return;card(n.def.emoji+" "+n.def.quest.name,`${qi+1}/${n.def.quest.steps.length}`,`<p>${E(st.txt)}</p>`+(nx?`<p class="note">${E(fmt(tr("다음: {s}"),tr(nx.title)))}</p>`:""));});}}}
function syncQuest(){if(!G||!G.P)return;const p=G.P;p.quests=(p.quests||[]).filter(q=>!(q.rpg&&q.kind==="clife"));
  for(const n of NP){const qi=S.q[n.def.id];if(qi==null)continue;const st=n.def.quest.steps[qi];if(!st)continue;let target=null;
    if(st.talk){if(n.tgt&&n.tgt.inB)target=n.tgt.inB;else if(n.x!=null)target={c:[n.x,n.z],top:G.hAt(n.x,n.z)-6,label:n.def.name,point:true,r:4};}
    else{const pl=LG.place(st.at);if(pl)target=pl.b||{c:pl.c,top:G.hAt(pl.c[0],pl.c[1])-6,label:pl.label,point:true,r:pl.r};}
    if(!target)continue;p.quests.push({rpg:true,kind:"clife",type:"rpg",target,title:`${n.def.emoji} ${n.def.quest.name} ${qi+1}/${n.def.quest.steps.length}: ${st.title}`,from:{name:n.def.name,rel:0},done:false});}
  G.markSide&&G.markSide();}

/* ───────── 보스전: 부탁을 끝낸 전설의 인물 4명과 wild.js 턴제 겨루기로 겨룬다 ───────── */
const bossOf=n=>(D.bosses||[]).find(b=>b.npc===n.def.id);
let BOSS=null;// {n,b,m,won}
function bossReady(n){const b=bossOf(n);return !!b&&!!S.qdone[n.def.id]&&S.bossDay[b.id]!==DAY()&&LG.cond(b.when,b.id);}
function regBoss(b,def){const W=window.Wild;if(!W)return false;if(!W.MODEL[b.id])W.MODEL[b.id]=inner=>{let o=null;try{const A=window.ASSETS;if(A&&A.makePerson)o=A.makePerson(def.kind,{extra:def.extra,top:def.top});}catch(e){}
    if(!o)o=G.person(def.top);o.scale.multiplyScalar(1.35/2.6);inner.add(o);};
  try{const X2=window.RPGX&&RPGX._;if(X2&&X2.ITEMS&&!X2.ITEMS[b.item.id])X2.ITEMS[b.item.id]={n:b.item.n,slot:b.item.slot,fx:b.item.fx,d:b.item.d};}catch(e){}return true;}
function startBoss(n){const b=bossOf(n),W=window.Wild;if(!b||!W||!W.spawn){return false;}if(S.bossDay[b.id]===DAY()){toast(tr("오늘은 이미 겨뤘다. 내일 또."));return false;}
  regBoss(b,n.def);const w={id:b.id,n:b.n,e:b.e,tier:3,hp:b.hp,atk:b.atk,weak:b.weak,res:b.res,lr:b.lr,mv:b.mv,d:b.d};
  const a=(hashS(b.id)%628)/100,x=n.x+Math.cos(a)*3,z=n.z+Math.sin(a)*3;let m=null;try{m=W.spawn(w,{at:[x,z],shiny:false,near:true});}catch(e){console.warn("[clife] boss",e);}
  if(!m){toast(tr("지금은 겨룰 수 없다. 근처에 다른 상대가 많다."));return false;}
  S.bossDay[b.id]=DAY();save();BOSS={n,b,m,won:false};n.boss=true;if(n.o)n.o.visible=false;G.closeCard();return true;}
function bossStep(){if(!BOSS)return;const W=window.Wild,{n,b,m}=BOSS;const alive=W&&W.mons&&W.mons.includes(m);
  if(!BOSS.won&&(m.st==="down"||m.result==="reg"||m.result==="win")){BOSS.won=true;bossWin(n,b);}
  if(!alive||m.st==="leave"){if(!BOSS.won)show(q=>{if(q)return;card(b.e+" "+b.n,n.def.name,`<p>${E(b.lose)}</p>`);});n.boss=false;BOSS=null;}}
function bossWin(n,b){const first=!S.boss[b.id];S.boss[b.id]=(S.boss[b.id]||0)+1;save();
  const got=fx({xp:first?120:40,rep:first?3:1},"boss:"+b.id);let extra="";
  if(first){try{const X2=window.RPGX&&RPGX._;if(X2&&X2.give){X2.give(b.item.id,true);extra+=`<p class="note">${E(fmt(tr("아이템: {s}"),tr(b.item.n)))}</p>`;}}catch(e){}
    try{const st=window.RPGX&&RPGX._story;if(st&&st.S){if(!st.S.titles.includes(b.title))st.S.titles.push(b.title);st.S.title=b.title;}}catch(e){}extra+=`<p class="note">${E(fmt(tr("칭호 획득: {s}"),tr(b.title)))}</p>`;
    G.badge("clb_"+b.id,b.title);if(D.bosses.every(x=>S.boss[x.id]))G.badge("cl_bossall",tr("관악 전설 보스 사냥꾼"));G.post&&G.post("관악당봇",`누군가 ${b.n}에서 ${n.def.name}을(를) 이겼다고 합니다`);}
  show(q=>{if(q)return;setTimeout(()=>show(()=>card(b.e+" "+fmt(tr("이겼다! {s}"),tr(b.n)),n.def.name,`<p>${E(b.win)}</p>`+extra+fxLine(got))),2500);});}

/* ───────── 숨은 방, 몸짓 ───────── */
function bcard(b){for(const r of D.rooms){const rb=G.BYDONG&&G.BYDONG.get(r.dong);if(rb===b)G.act(r.btn,()=>{egg(r.egg);card("🚪 "+r.title,"숨은 방",`<p>${E(r.txt)}</p>`,[["계속",()=>{try{G.renderBuildingCard(b);}catch(e){G.closeCard();}},true]]);});}
  for(const n of NP){if(n.tgt&&n.tgt.inB===b)G.act(fmt(tr("👤 {s} 찾아가기"),tr(n.def.name)),()=>talk(n,()=>{try{G.renderBuildingCard(b);}catch(e){G.closeCard();}}));}}
const emoLog=[];let sitT=0;
function onEmote(id){const now=performance.now();emoLog.push([id,now]);while(emoLog.length>12)emoLog.shift();
  for(const m of D.emotes){if(m.e!==id||m.sit)continue;const pl=LG.place(m.at);if(!pl||!LG.atPlace(pl)||!LG.cond(m.when,m.egg))continue;
    const n=m.n||1,cnt=emoLog.filter(x=>x[0]===id&&now-x[1]<(m.win||10)*1000).length;if(cnt>=n)egg(m.egg);}}
function sitTick(dt){let sit=false;try{sit=window.Emote&&Emote.sitting();}catch(e){}if(!sit){sitT=0;return;}sitT+=dt;
  for(const m of D.emotes){if(!m.sit||sitT<m.sit)continue;const pl=LG.place(m.at);if(pl&&LG.atPlace(pl))egg(m.egg);}}
function wrapEmote(){const Em=window.Emote;if(!Em||Em._cl)return !!(Em&&Em._cl);const o=Em.play;Em.play=function(id){const r=o.apply(this,arguments);try{if(r!==false)onEmote(id);}catch(e){}return r;};Em._cl=true;return true;}

/* ───────── 도감 ───────── */
let tab="people";
function css(){if($("cl-css"))return;const s=document.createElement("style");s.id="cl-css";s.textContent=`
#cl-pp{position:fixed;inset:0;z-index:8;background:#0b131bb8;display:grid;place-items:center;padding:12px}
#cl-pp .box{box-sizing:border-box;width:min(720px,100%);max-height:min(86vh,820px);overflow:auto;background:var(--panel,#1b2733f0);border:1px solid var(--line,#3a4b5c);border-radius:14px;padding:14px 16px;color:var(--ink,#f3ecd9);font-family:var(--body,system-ui)}
#cl-pp h2{font-weight:400;margin:0 0 4px;font-size:22px;color:#ffd99a}
#cl-pp .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#cl-pp .tabs button{padding:5px 10px;border-radius:999px;border:1px solid var(--line,#3a4b5c);background:transparent;color:inherit;cursor:pointer}
#cl-pp .tabs button.on{background:#ffcf5a33;border-color:#ffcf5a}
#cl-pp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
#cl-pp .it{border:1px solid var(--line,#3a4b5c);border-radius:10px;padding:9px 10px;background:#0f1a24aa}
#cl-pp .it.done{border-color:#ffcf5aaa;background:#2d2618aa}
#cl-pp .it b{display:block;margin-bottom:3px}#cl-pp .it small{color:var(--muted,#a7b3bd);display:block;line-height:1.45;margin-top:2px}
#cl-pp .x{float:right}#cl-pp h3{font-size:14px;margin:12px 0 6px;color:#ffd99a}
@media (max-width:520px){#cl-pp .grid{grid-template-columns:1fr}}`;document.head.appendChild(s);}
function placeLabel(at){if(!at)return "";const pn=D.placeNames||{};if(at.dong){const b=G.BYDONG&&G.BYDONG.get(at.dong);return b?(b.label||b.name||at.dong+"동"):at.dong+"동";}
  if(at.area)return at.area;if(at.key)return {BUDLE:"버들골",GATE:"정문",JAHA:"자하연",LIB:"중앙도서관"}[at.key]||at.key;if(at.hike)return {top:"관악산 정상",entry:"관악산 입구",dulle:"둘레길"}[at.hike]||at.hike;return "";}
const hh=h=>{const m=Math.round((h%1)*60);return Math.floor(h)+(m?":"+String(m).padStart(2,"0"):"");};
function bodyHTML(){const L=window.Legends;let h="";
  if(tab==="people"){h=`<div class="grid">${D.npcs.map(def=>{const met=S.met[def.id],qd=S.qdone[def.id],qa=S.q[def.id]!=null;
      return `<div class="it ${met?"done":""}"><b>${E(def.emoji)} ${met?E(def.name):E(tr("??? 아직 못 만난 사람"))}</b><small>${met?E(def.bio):E(def.title)}</small>
       ${met?`<small>${E(tr("몇 시에 어디 있나"))}</small><small>${def.sched.map(e=>`${hh(e[0])}~${hh(e[1])} ${E(tr(placeLabel(e[2])))}${e[3]?" "+E(tr("(안)")):""}`).join("<br>")}</small>`:`<small>${E(fmt(tr("어디서 볼 수 있나: {s}"),tr(placeLabel(def.sched[0][2]))))}</small>`}
       ${(()=>{const b=(D.bosses||[]).find(x=>x.npc===def.id);if(!b||!met)return "";return `<small>⚔️ ${E(b.n)}: ${S.boss[b.id]?E(fmt2("이긴 횟수 {#}",S.boss[b.id])):qd?E(fmt(tr("도전 조건: {s}"),LG.whenText(b.when)||tr("밤이나 시험 기간"))):E(tr("부탁을 끝내면 도전할 수 있다"))}</small>`;})()}
       ${S.bond[def.id]?`<small>💛 ${E(fmt2("인연 {#}",S.bond[def.id]))}</small>`:""}
       ${qd?`<small>✅ ${E(tr("부탁 완료"))}: ${E(def.quest.name)}</small>`:qa?`<small>⏳ ${E(tr("부탁 진행 중"))}: ${E(def.quest.steps[S.q[def.id]].title)}</small>`:""}</div>`;}).join("")}</div>`;}
  else if(tab==="ghost"){const aps=L?L.L.apparitions.filter(a=>a._pack==="clife"):[];const seen=a=>L&&Object.keys(L.S.seen).some(k=>k===a.id||k.indexOf(a.id+"@")===0);
    const lgs=L?L.L.legends.filter(l=>l._pack==="clife"):[];
    h=`<div class="grid">${aps.map(a=>`<div class="it ${seen(a)?"done":""}"><b>👻 ${seen(a)?E(a.title):E(tr("??? 아직 못 본 괴담"))}</b><small>${seen(a)?E(a.txt):E(fmt(tr("귀띔: {s}"),tr(a.hint)))}</small><small>${E(tr(placeLabel(a.at)))}${L&&a.when&&L.whenText(a.when)?", "+E(L.whenText(a.when)):""}</small></div>`).join("")}</div>
     <h3>${E(tr("전설 도감의 괴담 퀘스트"))}</h3><div class="grid">${lgs.map(l=>`<div class="it ${L.S.done[l.id]?"done":""}"><b>${E(l.emoji)} ${E(l.name)}</b><small>${L.S.done[l.id]?E(tr("풀림")):E(tr("안 풀림"))}: ${E(l.teaser)}</small></div>`).join("")}</div>`;}
  else if(tab==="inc"){const row=d=>`<div class="it ${S.inc[d.id]?"done":""}"><b>${E(d.emoji)} ${S.inc[d.id]||d.cat!=="희귀"?E(d.name):E(tr("??? 아직 못 겪은 사건"))}</b><small>${E(tr(placeLabel(d.at)))}${L&&L.whenText(d.when)?", "+E(L.whenText(d.when)):""}</small>${S.inc[d.id]?`<small>${E(fmt2("겪은 횟수 {#}",S.inc[d.id]))}</small>`:""}</div>`;
    h=`<div class="grid">${D.incidents.filter(d=>d.cat!=="희귀").map(row).join("")}</div><h3>${E(tr("희귀 사건"))}</h3><p class="note">${E(tr("하루 1% 확률. 운이 좋으면 마주친다."))}</p><div class="grid">${D.incidents.filter(d=>d.cat==="희귀").map(row).join("")}</div>`;}
  else if(tab==="kind"){const ks=D.kindness||[];h=`<p class="note">${E(tr("함께한 미담 {#}/{#}".replace("{#}",String(Object.keys(S.kind).length)).replace("{#}",String(ks.length))))}</p><div class="grid">${ks.map(d=>{const f=S.kind[d.id],nd=D.npcs.find(x=>x.id===d.npc);
      return `<div class="it ${f?"done":""}"><b>${E(d.emoji)} ${f?E(d.name):E(tr("??? 아직 못 본 미담"))}</b><small>${f?E(d.b):E(nd?nd.emoji+" "+tr(nd.name):"")}</small><small>${E(tr(placeLabel(d.at)))}${L&&L.whenText(d.when)?", "+E(L.whenText(d.when)):""}</small></div>`;}).join("")}</div>`;}
  else{const gs=L?L.L.eggs.filter(g=>g._pack==="clife"):[];h=`<h3>${E(tr("숨은 방과 몸짓"))}</h3><div class="grid">${gs.map(g=>{const f=L.S.eggs[g.id];return `<div class="it ${f?"done":""}"><b>🥚 ${f?E(g.name):"???"}</b><small>${f?E(g.txt):E(fmt(tr("귀띔: {s}"),tr(g.hint)))}</small></div>`;}).join("")}</div>`;}
  return h;}
function counts(){const L=window.Legends;const aps=L?L.L.apparitions.filter(a=>a._pack==="clife"):[],gs=L?L.L.eggs.filter(g=>g._pack==="clife"):[];
  return [Object.keys(S.met).length,D.npcs.length,aps.filter(a=>Object.keys(L.S.seen).some(k=>k===a.id||k.indexOf(a.id+"@")===0)).length,aps.length,Object.keys(S.inc).filter(k=>D.incidents.some(x=>x.id===k)).length,D.incidents.length,gs.filter(g=>L.S.eggs[g.id]).length,gs.length];}
function render(){const el=$("cl-pp");if(!el)return;const c=counts();let s="만난 인물 {#}/{#}, 본 괴담 {#}/{#}, 겪은 사건 {#}/{#}, 숨은 재미 {#}/{#}";for(const v of c)s=s.replace("{#}",String(v));
  el.innerHTML=`<div class="box"><button type="button" class="x">${E(tr("닫기"))}</button><h2>${E(tr("🏮 관악 생활 도감"))}</h2><small style="color:var(--muted)">${E(tr("캠퍼스를 걷다 보면 특별한 사람을 만나고, 밤과 비와 새벽엔 괴담이 보이고, 곳곳에서 작은 사건이 일어나요."))}</small>
   <p style="margin:6px 0">${E(tr(s))}</p><div class="tabs">${[["people","인물"],["ghost","괴담"],["inc","사건"],["kind","미담 수첩"],["fun","숨은 재미"]].map(([k,n])=>`<button type="button" data-tab="${k}" class="${tab===k?"on":""}">${E(tr(n))}</button>`).join("")}</div><div>${bodyHTML()}</div></div>`;}
function open(t){if(!G||!D)return;css();if(t)tab=t;let el=$("cl-pp");if(!el){el=document.createElement("div");el.id="cl-pp";document.body.appendChild(el);
    el.addEventListener("click",e=>{if(e.target===el||e.target.closest(".x")){close();return;}const b=e.target.closest("[data-tab]");if(b){tab=b.dataset.tab;render();}});}
  el.hidden=false;render();snd("open");}
function close(){const el=$("cl-pp");if(el)el.hidden=true;}

/* ───────── 고리 ───────── */
let acc=0,acc2=0;
function frame(rdt){if(!D||!LG)return;acc+=rdt;acc2+=rdt;
  if(acc>0.5){acc=0;try{incTick();}catch(e){console.warn("[clife] inc",e);}try{npcTick();}catch(e){console.warn("[clife] npc",e);}}
  try{bossStep();}catch(e){console.warn("[clife] boss",e);}
  if(acc2>1){try{questTick();sitTick(acc2);if(Object.keys(S.q).length)syncQuest();}catch(e){console.warn("[clife] q",e);}acc2=0;}
  try{incFrame(rdt);npcFrame(rdt);}catch(e){}}
function hint(){const i=nearInc();if(i)return `<kbd>E</kbd> ${E(i.d.emoji)} ${E(i.d.name)}`;const n=nearNpc();if(n)return `<kbd>E</kbd> ${E(n.def.emoji)} ${E(n.def.name)}`;return null;}
function interact(){const i=nearInc();if(i){join(i.d.id);return true;}const n=nearNpc();if(n){talk(n);return true;}return false;}
async function loadData(){try{const r=await fetch("campus-life.json",{cache:"no-cache"});if(r.ok){const j=await r.json();if(window.I18N&&I18N.data)I18N.data(j);return j;}}catch(e){console.warn("[clife] data",e);}return null;}
async function wire(){X=window.RPGX;G=window.__g;LG=window.Legends;
  if(!X||!G||!G.scene||!G.P||!LG||!LG.loaded||!window.RPG||!window.RPG._||!LG.place({dong:"62"})){setTimeout(wire,300);return;}
  if(!D)D=await loadData();if(!D){return;}
  for(const def of D.npcs)NP.push({def,o:null,x:null,z:null,path:[],key:null,tgt:null});
  const bf=X.frame,bb=X.bcard,bi=X.interact,bh=X.hint;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;frame(a[0]||0.016);return r;};
  X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{bcard(b);}catch(e){console.warn("[clife] bcard",e);}return r;};
  X.interact=(...a)=>{try{if(interact()){G.offerWalkEntry?.();return true;}}catch(e){console.warn("[clife] E",e);}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{let m=null;try{m=hint();}catch(e){}return m||(bh?bh(h,...a):undefined);};
  const t=setInterval(()=>{if(wrapEmote())clearInterval(t);},1000);setTimeout(()=>clearInterval(t),60000);
  try{window.FunHub&&FunHub.add("clife",{label:"🏮 관악 생활 도감",sub:"특별한 사람들, 괴담, 사건, 숨은 재미",fn:()=>open(),badge:()=>Object.keys(S.met).length+"/"+D.npcs.length});}catch(e){}
  syncQuest();}
window.CampusLife={get S(){return S;},get D(){return D;},open,close,talk,join,
  active:()=>[...ACT.keys()],npcs:()=>NP.map(n=>({id:n.def.id,x:n.x,z:n.z,vis:!!(n.o&&n.o.visible),inB:!!(n.tgt&&n.tgt.inB)})),
  spawnNear(id){const d=D&&ALLI().find(x=>x.id===id);if(!d)return false;despawn(id);const o=spawn(d);return !!o;},
  reset(){S=S0();save();for(const id of [...ACT.keys()])despawn(id);syncQuest();}};
wire();
})();

/* 재미 더하기 3 (fun-together.js) — window.FunCombo, window.FunTogether
   project/memory/balance-audit.md '재미 아이디어 10'의 4, 5, 6, 10. fun-more.js(FunMore.addBonus, onKind) 위에 얹는다.
   4) 전투 손맛: 상성 표(논리 INT, 친화 CHA, 근성 STA × 몬스터 분류 일상, 동물, 괴물, 요정, 전설)와 연승 콤보.
      이기면 열기 +1(최대 5), 한 칸마다 전투 경험치 +5%(최대 +25%). 지면 한 칸만 식고, 쉬면 실제 4분마다 한 칸씩 천천히 식는다(한 번에 사라지지 않음).
      wild.js는 고치지 않는다(턴제 개편 중). 승리는 (가) wild.js가 FunCombo.win(foe)를 부르거나 'gwanak:battle' 이벤트를 쏘면 그것으로,
      (나) 아직 안 부르면 localStorage "gwanak-wild-v1"의 win 수가 늘어난 것을 보고 센다. (가)가 한 번이라도 오면 (나)는 멈추고 보너스는 wild.js 몫(FunCombo.mul()).
   5) 학기 회고 카드: 게임 4주(28일)마다 그동안 한 일(걸은 거리, 오른 레벨, 많이 한 활동, 이긴 겨루기, 함께한 사람)을 카드로. 캔버스 그림을 내려받기(외부 업로드 없음),
      기기가 지원하면 공유 시트. 놀거리에서 지금까지의 회고도 볼 수 있다.
   6) 선배 모드: 내가 Lv 20 이상이고 60m 안 파티원이 나보다 10레벨 넘게 낮으며 그 사람이 움직이고 있으면, 2분마다 인맥 +1과 필요 경험치 2%.
      실제 하루 30분어치까지. 새내기 쪽은 fun-boost.js 파티 따라잡기가 이미 돕는다. 서버는 그대로(로스터 위치와 레벨만 읽음).
   10) 친구 둘이 함께 깨는 주간 과제: 실제 주마다 과제 셋. 파티원이 60m 안에 있을 때 한 활동만 센다(둘이 각자 자기 화면에서 같이 쌓인다).
      과제마다 보상, 신분이 다른 파티원과 하면 50% 더. 혼자 하기면 '파티를 맺으면 진행돼요' 안내만(손해 없음).
   자동 테스트(navigator.webdriver)에서는 알림을 쉰다(?fm=1이면 켬).
   저장: RPGSave.register("funtogether") {v, retro:{p, base, hist:[]}, sen:{d,n,tot}, duo:{w, prog:{}, done:{}}}, 기기 localStorage "gwanak.funcombo.v1" {heat, at, direct}
   API: window.FunCombo = {AFF, CATS, KINDS, catOf(foe), affinity(kind, foe), win(foe), lose(), mul(), heat(), state()}
        window.FunTogether = {retro(), openRetro(), retroPNG(), duo(), openDuo(), seniorRate(), _tick()} */
(function(){
"use strict";
if(window.FunTogether)return;
const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>a[i]==null?"":String(a[i++]));}return s;};
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const QUIET=!!navigator.webdriver&&!/[?&]fm=1/.test(location.search);
let G=null,A=null,R=null;
const off=()=>!R||!R.started||R.role==="president"||T(()=>window.Cheat.free,false);
const needAt=lv=>T(()=>A.needAt(lv),lv<=10?60+40*lv:lv<=40?460+20*(lv-10):1060+12*(lv-40));
function note(title,text,icon,act){if(QUIET)return;try{if(window.Notify&&Notify.push){Notify.push({type:"reward",title,text:text||"",icon:icon||"✨",priority:1,key:"ft:"+title,action:act});return;}}catch(_){}T(()=>G.toast(title+(text?", "+text:"")));}
function give(n,why){n=Math.round(n);if(n<1)return 0;const f=()=>A.xp(Math.max(1,Math.round(n/T(()=>A.mulEff(),1))),why);T(()=>{if(window.Balance&&Balance.pass)Balance.pass(f);else f();});return n;}

/* ── 4) 상성과 연승 콤보 ── */
const KINDS={INT:L("논리","Logic"),CHA:L("친화","Charm"),STA:L("근성","Grit")};
const CATS={daily:L("일상","Everyday"),animal:L("동물","Animal"),mon:L("괴물","Monster"),fairy:L("요정","Fairy"),legend:L("전설","Legend")};
/* 약점 1.25, 조금 잘 먹힘 1.15, 보통 1, 내성 0.8. 기술 하나가 모든 상대에 좋지 않게 둘 강하고 하나 약하게 */
const AFF={INT:{daily:1.15,animal:0.8,mon:1,fairy:1.25,legend:1},CHA:{daily:1.15,animal:1.25,mon:0.8,fairy:1,legend:1},STA:{daily:1,animal:1,mon:1.25,fairy:0.8,legend:1.15}};
const catOf=w=>!w?"daily":typeof w==="string"?(CATS[w]?w:T(()=>catOf(Wild.BY[w]),"daily")):w.tier===3?"legend":w.fairy?"fairy":w.mon?"mon":w.animal?"animal":"daily";
function affinity(kind,foe){const k=String(kind||"").toUpperCase();const c=catOf(foe);const m=(AFF[k]&&AFF[k][c])||1;
  return {mul:m,cat:c,tag:m>=1.2?"weak":m>1?"good":m<1?"resist":"",text:m>=1.2?L("약점을 찔렀다!","Hit a weak spot!"):m>1?L("잘 먹힌다","Effective"):m<1?L("잘 안 먹힌다","Not very effective"):""};}
const LSC="gwanak.funcombo.v1";const CMB={MAX:5,STEP:0.05,COOL_MS:240000};
let C={heat:0,at:0,direct:0};try{Object.assign(C,JSON.parse(localStorage.getItem(LSC)||"{}"));}catch(_){}
const saveC=()=>{try{localStorage.setItem(LSC,JSON.stringify(C));}catch(_){}};
function cool(){if(C.heat<=0||!C.at)return;const k=Math.floor((Date.now()-C.at)/CMB.COOL_MS);if(k>0){C.heat=Math.max(0,C.heat-k);C.at+=k*CMB.COOL_MS;if(C.heat===0)C.at=0;saveC();}}
const heat=()=>{cool();return C.heat;};
const mul=()=>1+CMB.STEP*heat();
function fire(type){try{dispatchEvent(new CustomEvent("gwanak:combo",{detail:{type,heat:C.heat,mul:mul()}}));}catch(_){}}
function win(foe,o){cool();C.heat=Math.min(CMB.MAX,C.heat+1);C.at=Date.now();if(!(o&&o.auto))C.direct=1;saveC();fire("win");
  if(C.heat>=2&&!off())note(L("🔥 {#}연승","🔥 {#} wins in a row",C.heat),L("전투 경험치 +{#}%. 쉬면 천천히 식어요","+{#}% battle XP. It cools slowly when you rest",Math.round((mul()-1)*100)),"🔥");return mul();}
function lose(o){cool();C.heat=Math.max(0,C.heat-1);C.at=C.heat?Date.now():0;if(!(o&&o.auto))C.direct=1;saveC();fire("lose");return mul();}
addEventListener("gwanak:battle",e=>{const d=e&&e.detail||{};if(d.result==="win")win(d.foe);else if(d.result==="lose")lose();});
let wildWin=null,wildLose=null;
function pollWild(){if(C.direct)return;let o=null;try{o=JSON.parse(localStorage.getItem("gwanak-wild-v1")||"null");}catch(_){}if(!o)return;
  const w=+o.win||0,l=+o.lose||0;if(wildWin!=null){if(w>wildWin)for(let i=0;i<Math.min(3,w-wildWin);i++)win(null,{auto:1});if(l>wildLose)lose({auto:1});}wildWin=w;wildLose=l;}
window.FunCombo={AFF,CATS,KINDS,CFG:CMB,catOf,affinity,win,lose,mul,heat,state:()=>({heat:heat(),mul:mul(),direct:!!C.direct})};

/* ── 6) 선배 모드 ── */
const SEN={LV:20,GAP:10,R:60,EVERY:120,DAY_MIN:30};
let senLast={},senAcc=0;
function juniors(peek){const NW=window.NetWho;if(!NW||!NW.party||R.lv<SEN.LV)return [];const pt=T(()=>NW.party(),null);if(!pt||!pt.m||pt.m.length<2)return [];
  const ps=T(()=>NW._people().list,[])||[];const out=[];
  for(const id of pt.m){const p=ps.find(q=>q.id===id);if(!p||p.x==null||Math.hypot(p.x-G.P.x,p.z-G.P.z)>SEN.R)continue;if((+p.lv||1)>R.lv-SEN.GAP)continue;
    if(peek){out.push(p);continue;}const was=senLast[id];senLast[id]={x:p.x,z:p.z};if(was&&Math.hypot(was.x-p.x,was.z-p.z)>=4)out.push(p);}
  return out;}
const seniorRate=()=>T(()=>juniors(true).length>0,false);
function seniorTick(dt){if(off())return;const js=juniors();if(!js.length)return;const d=new Date().toDateString();if(S.sen.d!==d)S.sen={d,n:0,tot:S.sen.tot||0};
  if(S.sen.n>=SEN.DAY_MIN*60)return;if(!S.sen.n)note(L("🧑‍🏫 선배 모드","🧑‍🏫 Senior mode"),L("{s}님 곁에서 같이 다니면 인맥과 경험치가 조금씩 쌓여요","Stick with {s} to earn a little fame and XP",js[0].label||js[0].name||""),"🧑‍🏫");
  S.sen.n+=dt;S.sen.tot=(S.sen.tot||0)+dt;senAcc+=dt;
  if(senAcc>=SEN.EVERY){senAcc-=SEN.EVERY;T(()=>Balance.pass(()=>{G.P.rep+=1;}));give(needAt(R.lv)*0.02,L("선배 모드","Senior mode"));
    const m=Math.floor(S.sen.tot/60);if(m>=60&&!S.sen.t60){S.sen.t60=1;note(L("🧑‍🏫 든든한 선배","🧑‍🏫 Reliable senior"),L("새내기 곁에서 1시간을 함께했어요","You spent an hour helping newcomers"),"🧑‍🏫");}}}

/* ── 10) 주간 친구 과제 ── */
const weekKey=()=>Math.floor((Date.now()/864e5+3)/7);
const POOL=[
  {id:"battle",k:"battle",n:3,e:"⚔️",t:L("같이 몬스터 겨루기 이기기","Win monster battles together")},
  {id:"explore",k:"explore",n:5,e:"🧭",t:L("같이 탐험 보상 받기","Earn exploring rewards together")},
  {id:"quest",k:"quest",n:3,e:"📜",t:L("같이 부탁, 의뢰 끝내기","Finish requests together")},
  {id:"study",k:"study",n:3,e:"📚",t:L("같이 공부하기","Study together")},
  {id:"work",k:"work",n:3,e:"💼",t:L("같이 일하기","Work together")},
  {id:"time",k:"",n:20,e:"⏱️",t:L("가까이서 같이 보낸 시간(분)","Minutes spent side by side")},
  {id:"walk",k:"",n:1000,e:"👣",t:L("같이 걸은 거리(m)","Meters walked together")}];
function duoTasks(w){w=w==null?weekKey():w;const a=POOL.slice();const out=[];let h=(w*2654435761)>>>0;while(out.length<3){h=(h*1103515245+12345)>>>0;out.push(a.splice(h%a.length,1)[0]);}return out;}
function partnerNear(){const NW=window.NetWho;if(!NW||!NW.partyNear)return null;if(!(T(()=>NW.partyNear(G.P.x,G.P.z,60),0)>0))return null;
  const pt=T(()=>NW.party(),null);const ps=T(()=>NW._people().list,[])||[];const me=T(()=>__net.me().id,null);
  for(const id of (pt&&pt.m)||[]){if(id===me)continue;const p=ps.find(q=>q.id===id);if(p&&p.x!=null&&Math.hypot(p.x-G.P.x,p.z-G.P.z)<=60)return p;}return null;}
function duoRoll(){const w=weekKey();if(S.duo.w!==w)S.duo={w,prog:{},done:{}};}
function duoAdd(id,v,p){if(off())return;duoRoll();const t=duoTasks().find(x=>x.id===id);if(!t||S.duo.done[id])return;
  S.duo.prog[id]=Math.min(t.n,(S.duo.prog[id]||0)+v);if(S.duo.prog[id]<t.n)return;S.duo.done[id]=1;
  const mixed=p&&p.role&&p.role!==R.role;const k=mixed?1.5:1;const won=Math.round(8000*k/100)*100,xp=Math.round(needAt(R.lv)*0.08*k);
  T(()=>Balance.pass(()=>{G.P.pay+=won;}));give(xp,L("주간 친구 과제","Weekly buddy task"));T(()=>__audio.play("badge"));
  note(L("🤝 주간 친구 과제","🤝 Weekly buddy task"),L("{s} {s} 완료: +{#} XP, 관악페이 +{s}원{s}","{s} {s} done: +{#} XP, +{s} won{s}",t.e,t.t,xp,won.toLocaleString(),mixed?L(" (서로 다른 신분 보너스)"," (mixed roles bonus)"):""),"🤝",openDuo);
  if(duoTasks().every(x=>S.duo.done[x.id])){const Cm=window.Cosmetics;const pool=Cm?Object.values(Cm.ITEMS||{}).filter(it=>it.get&&(it.get.drop||it.get.shop)&&!Cm.owned(it.id)):[];
    const it=pool.length?pool[Math.floor(Math.random()*pool.length)]:null;if(it)T(()=>Cm.grant(it.id,L("주간 친구 과제","Weekly buddy task"),true));
    note(L("🤝 이번 주 과제를 다 깼어요","🤝 All buddy tasks cleared"),it?L("함께한 기념: {s}","A keepsake: {s}",it.icon+" "+it.n):L("다음 주에 새 과제가 나와요","New tasks next week"),"🎉");}}
function duo(){duoRoll();return duoTasks().map(t=>({...t,have:S.duo.prog[t.id]||0,done:!!S.duo.done[t.id]}));}
function openDuo(){if(!G)return;const on=T(()=>__net.status(),"off")==="online";const pt=T(()=>NetWho.party(),null);
  const rows=duo().map(t=>`<li>${t.e} ${E(t.t)} <b>${Math.floor(t.have)}/${t.n}</b>${t.done?" ✅":""}</li>`).join("");
  const tip=!on?L("함께하기에 들어가 친구와 파티를 맺으면 진행돼요. 혼자 해도 손해는 없어요","Join online play and form a party with a friend to make progress. No loss if you play solo")
    :!pt?L("👥 접속자 탭에서 친구를 파티에 초대해 보세요","Invite a friend to a party from the 👥 players tab")
    :L("파티원이 60m 안에 있을 때 한 일만 세요. 신분이 다르면 보상 50% 더","Only counts while a party member is within 60 m. Mixed roles get 50% more");
  G.cardOpen(L("🤝 주간 친구 과제","🤝 Weekly buddy tasks"),L("실제 주마다 새 과제","New tasks every real week"),`<ul>${rows}</ul><p class="note">${E(tip)}</p>`);
  if(on&&window.NetWho&&!window.NetWho.off)G.act(L("👥 접속자","👥 Players"),()=>{G.closeCard();T(()=>NetWho.open());});G.act(L("닫기","Close"),()=>G.closeCard(),true);}

/* ── 5) 학기 회고 ── */
const PERIOD=28;
const period=()=>Math.floor(T(()=>G.dayIdx(),0)/PERIOD);
function freshBase(){return {lv:R.lv,role:R.role,dist:0,kinds:{},win:T(()=>(JSON.parse(localStorage.getItem("gwanak-wild-v1")||"{}")||{}).win||0,0),seeds:T(()=>Collect.got.size,0),pals:{},duo:0};}
function retro(){const b=S.retro.base||freshBase();const top=Object.entries(b.kinds).sort((a,c)=>c[1]-a[1]).slice(0,3);
  const KM=T(()=>FunMore.KM,{});const wnow=T(()=>(JSON.parse(localStorage.getItem("gwanak-wild-v1")||"{}")||{}).win||0,0);
  return {n:S.retro.p+1,lv0:b.lv,lv:R.lv,dist:Math.round(b.dist),top:top.map(([k,v])=>({k,e:(KM[k]||{}).e||"✨",n:(KM[k]||{}).n||k,v})),win:Math.max(0,wnow-b.win),seeds:Math.max(0,T(()=>Collect.got.size,0)-b.seeds),pals:Object.keys(b.pals).length,duo:b.duo||0};}
function retroLines(r){return [
  ["👣",L("걸은 거리","Distance walked"),r.dist>=1000?(r.dist/1000).toFixed(1)+" km":r.dist+" m"],
  ["⬆️",L("레벨","Level"),r.lv0===r.lv?"Lv "+r.lv:"Lv "+r.lv0+" → "+r.lv],
  ["⚔️",L("이긴 겨루기","Battles won"),String(r.win)],
  ["✨",L("주운 빛알","Light Seeds found"),String(r.seeds)],
  ["👥",L("함께한 사람","People you played with"),String(r.pals)],
  ...r.top.map((t,i)=>[t.e,i?L("자주 한 일","Also did often"):L("가장 많이 한 일","Did the most"),t.n])];}
function retroPNG(r){r=r||retro();const W=720,H=960;const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");if(!x)return null;
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#1d3557");g.addColorStop(1,"#0f1724");x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle="#f0b33a";x.fillRect(40,40,W-80,6);x.textAlign="center";x.fillStyle="#fff6df";x.font="bold 44px system-ui,sans-serif";x.fillText(L("학기 회고","Semester recap"),W/2,120);
  x.font="26px system-ui,sans-serif";x.fillStyle="#cfd8e3";x.fillText(L("{#}번째 4주, {s}","Block {#} of 4 weeks, {s}",r.n,T(()=>G.P.name||__net.me().name,"")||"SNU Online"),W/2,165);
  x.textAlign="left";let y=240;for(const [e,k,v] of retroLines(r)){x.font="40px system-ui,sans-serif";x.fillText(e,70,y);x.font="26px system-ui,sans-serif";x.fillStyle="#9fb0c4";x.fillText(k,140,y-14);
    x.font="bold 32px system-ui,sans-serif";x.fillStyle="#fff6df";x.fillText(String(v),140,y+22);y+=88;}
  x.textAlign="center";x.font="22px system-ui,sans-serif";x.fillStyle="#8fa1b5";x.fillText(L("관악 RPG, SNU Online","Gwanak RPG, SNU Online"),W/2,H-50);return cv;}
function downloadRetro(){const r=retro();const cv=retroPNG(r);if(!cv)return;const name="gwanak-recap-"+r.n+".png";
  cv.toBlob(b=>{if(!b)return;const f=T(()=>new File([b],name,{type:"image/png"}),null);
    if(f&&navigator.canShare&&T(()=>navigator.canShare({files:[f]}),false)){navigator.share({files:[f],title:L("학기 회고","Semester recap")}).catch(()=>{});return;}
    const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);},"image/png");}
function openRetro(r){if(!G)return;r=r||retro();const rows=retroLines(r).map(([e,k,v])=>`<li>${e} ${E(k)}: <b>${E(v)}</b></li>`).join("");
  const hist=(S.retro.hist||[]).slice(-3).reverse().map(h=>`<li>${E(L("{#}번째: Lv {#}, {s}","Block {#}: Lv {#}, {s}",h.n,h.lv,h.dist>=1000?(h.dist/1000).toFixed(1)+" km":h.dist+" m"))}</li>`).join("");
  G.cardOpen(L("📜 학기 회고","📜 Semester recap"),L("게임 4주마다 한 장","One card every 4 game weeks"),`<ul>${rows}</ul>${hist?`<p class="note">${E(L("지난 회고","Earlier recaps"))}</p><ul>${hist}</ul>`:""}`);
  G.act(L("🖼️ 그림으로 저장","🖼️ Save as image"),downloadRetro);G.act(L("닫기","Close"),()=>G.closeCard(),true);}
let lastPos=null;
function retroTick(){if(!S.retro.base)S.retro.base=freshBase();const p=period();if(S.retro.p==null||S.retro.p<0)S.retro.p=p;
  if(p>S.retro.p){const r=retro();(S.retro.hist=S.retro.hist||[]).push({n:r.n,lv:r.lv,dist:r.dist,win:r.win});if(S.retro.hist.length>12)S.retro.hist.shift();
    S.retro.p=p;S.retro.base=freshBase();if(!off()&&r.dist+r.win+r.top.length>0){note(L("📜 학기 회고","📜 Semester recap"),L("지난 4주 동안 한 일을 정리했어요","Here's what you did in the last 4 weeks"),"📜",()=>openRetro(r));}}
  const P=G.P;if(lastPos&&!P.inside){const d=Math.hypot(P.x-lastPos[0],P.z-lastPos[1]);if(d<60&&d>0.05){S.retro.base.dist+=d;const pn=partnerNear();if(pn){duoAdd("walk",d,pn);}}}lastPos=[P.x,P.z];
  const ps=T(()=>NetWho._people().list,[])||[];for(const q of ps)if(q.d!=null&&q.d<25&&q.id)S.retro.base.pals[q.id]=1;
  const ks=Object.keys(S.retro.base.pals);if(ks.length>200)delete S.retro.base.pals[ks[0]];}

/* ── 연결 ── */
let S={v:1,retro:{p:-1,base:null,hist:[]},sen:{d:"",n:0,tot:0},duo:{w:-1,prog:{},done:{}}};
function boot(){G=window.__g;A=window.RPG&&window.RPG._;R=window.__rpg;if(!G||!G.P||!A||!R||!window.RPGSave||!window.FunMore){setTimeout(boot,300);return;}
  try{RPGSave.register("funtogether",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{S={v:1,retro:{p:-1,base:null,hist:[]},sen:{d:"",n:0,tot:0},duo:{w:-1,prog:{},done:{}}};if(o&&o.v===1)Object.assign(S,o);lastPos=null;}});}catch(_){}
  FunMore.addBonus(k=>k==="battle"&&!C.direct?mul()-1:0);
  FunMore.onKind((k,xp)=>{if(!R.started)return;if(S.retro.base&&k)S.retro.base.kinds[k]=(S.retro.base.kinds[k]||0)+1;
    const pn=partnerNear();if(!pn)return;for(const t of duoTasks())if(t.k===k)duoAdd(t.id,1,pn);});
  const addHub=()=>{if(!window.FunHub)return false;
    FunHub.add("duo",{label:L("🤝 주간 친구 과제","🤝 Weekly buddy tasks"),sub:L("둘이 파티를 맺고 같이 깨는 과제 셋","Three tasks to clear with a party buddy"),fn:openDuo,badge:()=>{const d=T(duo,[]);return d.length?d.filter(t=>t.done).length+"/"+d.length:"";}});
    FunHub.add("retro",{label:L("📜 학기 회고","📜 Semester recap"),sub:L("게임 4주 동안 한 일, 그림으로 저장","What you did over 4 game weeks, save as an image"),fn:()=>openRetro()});return true;};
  let ht=0;const tryHub=()=>{if(!addHub()&&ht++<15)setTimeout(tryHub,2000);};tryHub();
  let n=0,pt=0;setInterval(()=>{n++;if(n%3===0)pollWild();if(!R.started)return;retroTick();
    if(n%5===0){const pn=partnerNear();if(pn&&!off()){pt+=5;if(pt>=60){pt-=60;duoAdd("time",1,pn);}if(S.retro.base)S.retro.base.duo=(S.retro.base.duo||0)+5;}}
    if(n%10===0)seniorTick(10);},1000);
  console.log("[FunTogether] ready");}
window.FunTogether={get S(){return S;},retro,openRetro,retroPNG,downloadRetro,duo,duoTasks,openDuo,seniorRate,juniors,weekKey,SEN,_duoAdd:duoAdd,_senior:seniorTick,_retroTick:retroTick,_pollWild:pollWild};
boot();
})();

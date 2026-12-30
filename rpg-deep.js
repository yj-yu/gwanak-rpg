/* 관악 RPG 4차(심화): 스킬 트리, 집중력, 상태이상이 있는 턴제 전투 2.0, 동료(파티), 재료 채집과 제작,
   로그라이트 던전 '301동 지하 실험실', 저장 v2(슬롯, 자동 저장, 파일 내보내기/가져오기, window.RPGSave).
   화면(메뉴)은 menus.js가 맡고, 여기서는 시스템, 데이터 API와 최소한의 카드 화면을 둔다.
   저장 형식 문서: SAVE_FORMAT.md */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
let G=null,A=null,R=null,W=null,S=null,M=null,X=null;
const D={sp:0,spGot:0,skills:{},party:[],mat:{},dungeonDay:-1,walk:0,lastPos:null,battles:0,wins:0};
window.__rpgd=D;
const rank=id=>D.skills[id]||0;
const stat=k=>X._.stat(k);

/* ───────── 스킬 트리 ─────────
   branch: body/mind/social(공통) + sig(역할 고유). tier 1→3, req는 선행 스킬 */
const SK=(id,n,d,branch,tier,req,max,kind,cost,extra)=>({id,n,d,branch,tier,req,max,kind,cost:cost||0,...(extra||{})});
const SKILLS_COMMON=[
 SK("stairs","계단 단련","체력 +1 (등급마다)","body",1,[],3,"passive"),
 SK("sprint","전력 질주","전투: 체력×3+10 피해","body",2,["stairs"],1,"active",10,{dmg:()=>stat("STA")*3+10}),
 SK("iron","철인","걷기 체력 소모 10% 감소 (등급마다)","body",3,["sprint"],2,"passive"),
 SK("prep","예습","지능 +1 (등급마다)","mind",1,[],3,"passive"),
 SK("logic","논리 폭격","전투: 지능×4 피해","mind",2,["prep"],1,"active",15,{dmg:()=>stat("INT")*4}),
 SK("insight","통찰","얻는 경험치 +5% (등급마다)","mind",3,["logic"],3,"passive"),
 SK("greet","인사성","매력 +1 (등급마다)","social",1,[],3,"passive"),
 SK("persuade","설득","전투: 상대가 받는 피해 +40% (2턴)","social",2,["greet"],1,"active",12,{fx:{vuln:2}}),
 SK("lead","리더십","동료 공격력 +20% (등급마다), 동료 최대 3명","social",3,["persuade"],2,"passive")];
const SIG={
 student:[SK("cram","벼락치기","전투: 지능×5+5 피해","sig",1,[],1,"active",20,{dmg:()=>stat("INT")*5+5}),SK("rollcall","출석 체크","전투: 체력 25 회복","sig",2,["cram"],1,"active",10,{heal:25}),SK("scholar","장학생","운 +2","sig",3,["rollcall"],1,"passive")],
 grad:[SK("allnight","몰입","전투: 다음 3번 공격 1.5배","sig",1,[],1,"active",15,{fx:{power:3}}),SK("databomb","데이터 폭탄","전투: 지능×6 피해","sig",2,["allnight"],1,"active",25,{dmg:()=>stat("INT")*6}),SK("mentalarmor","멘탈 갑옷","받는 피해 15% 감소","sig",3,["databomb"],1,"passive")],
 prof:[SK("barrage","폭풍 질문","전투: 매력×4 피해 + 1턴 기절","sig",1,[],1,"active",20,{dmg:()=>stat("CHA")*4,fx:{stun:1}}),SK("cancel","휴강 공지","전투: 상대 2턴 기절","sig",2,["barrage"],1,"active",18,{fx:{stun:2}}),SK("eminence","석학의 위엄","주는 피해 10% 증가","sig",3,["cancel"],1,"passive")],
 staff:[SK("rulebook","규정 안내","전투: 상대 공격력 30% 감소 (3턴)","sig",1,[],1,"active",12,{fx:{weak:3}}),SK("reject","결재 반려","전투: 매력×5 피해","sig",2,["rulebook"],1,"active",20,{dmg:()=>stat("CHA")*5}),SK("clockout","꾸준한 리듬","전투: 3턴마다 체력 10 회복","sig",3,["reject"],1,"passive")],
 hiker:[SK("pole","등산 스틱 찌르기","전투: 체력×5 피해","sig",1,[],1,"active",15,{dmg:()=>stat("STA")*5}),SK("ion","이온음료 한 모금","전투: 체력 35 회복","sig",2,["pole"],1,"active",15,{heal:35}),SK("mountain","산신령","체력 +2","sig",3,["ion"],1,"passive")],
 driver:[SK("horn","경적","전투: 상대 1턴 기절","sig",1,[],1,"active",15,{fx:{stun:1}}),SK("brake","급정거","전투: 체력×4+매력×2 피해","sig",2,["horn"],1,"active",20,{dmg:()=>stat("STA")*4+stat("CHA")*2}),SK("noacc","무사고 운전","받는 피해 15% 감소","sig",3,["brake"],1,"passive")],
 cook:[SK("ladle","국자 스매시","전투: 체력×3+매력×2 피해","sig",1,[],1,"active",14,{dmg:()=>stat("STA")*3+stat("CHA")*2}),SK("bowl","든든한 한 그릇","전투: 체력 40 회복","sig",2,["ladle"],1,"active",18,{heal:40}),SK("kitchen","주방의 열기","배식 러시 제한 시간 +2초, 받는 피해 10% 감소","sig",3,["bowl"],1,"passive")],
 cat:[SK("punch","냥냥펀치","전투: 운×5 피해, 두 번 때림","sig",1,[],1,"active",10,{dmg:()=>stat("LUK")*5,hits:2}),SK("purr","골골송","전투: 체력 30 회복","sig",2,["punch"],1,"active",15,{heal:30}),SK("ninelives","아홉 목숨","전투에서 한 번 쓰러져도 체력 30으로 일어남","sig",3,["purr"],1,"passive")],
 rider:[SK("wheelie","윌리","전투: 체력×4 피해, 두 번 들이받음","sig",1,[],1,"active",15,{dmg:()=>stat("STA")*4,hits:2}),SK("dongmemo","동 번호 암기","전투: 상대 1턴 기절 (길을 잃게 만든다)","sig",2,["wheelie"],1,"active",14,{fx:{stun:1}}),SK("hotpack","보온 가방","전투: 체력 35 회복","sig",3,["dongmemo"],1,"active",18,{heal:35})],
 guard:[SK("flash","손전등 비추기","전투: 상대 2턴 기절","sig",1,[],1,"active",16,{fx:{stun:2}}),SK("whistle","호루라기","전투: 상대가 받는 피해 +40% (2턴)","sig",2,["flash"],1,"active",12,{fx:{vuln:2}}),SK("nothing","아무것도 없습니다","전투: 매력×4+체력×3 피해","sig",3,["whistle"],1,"active",22,{dmg:()=>stat("CHA")*4+stat("STA")*3})],
 duck:[SK("quack","꽥!","전투: 운×4 피해, 세 번 쪼기","sig",1,[],1,"active",12,{dmg:()=>stat("LUK")*4,hits:3}),SK("splash","물장구","전투: 상대 공격력 30% 감소 (3턴)","sig",2,["quack"],1,"active",12,{fx:{weak:3}}),SK("preen","깃털 고르기","전투: 체력 30 회복","sig",3,["splash"],1,"active",14,{heal:30})]};

const SIGNAME={cook:"조리사의 기술",student:"새내기의 기술",grad:"대학원생의 기술",prof:"교수의 기술",staff:"교직원의 기술",hiker:"등산객의 기술",driver:"기사의 기술",cat:"고양이의 기술",rider:"라이더의 기술",guard:"지킴이의 기술",duck:"오리의 기술"};
const BRANCHN={body:"몸",mind:"두뇌",social:"사교",sig:"역할"};
const skillsFor=()=>[...SKILLS_COMMON,...(SIG[R.role]||(A.ROLES[R.role]||{}).sig||SIG.student)];
const skill=id=>skillsFor().find(s=>s.id===id);
function canLearn(id){const s=skill(id);if(!s||D.sp<1||rank(id)>=s.max)return false;return s.req.every(r=>rank(r)>0);}
function learn(id){if(!canLearn(id))return false;D.sp--;D.skills[id]=rank(id)+1;
  const bump={stairs:["STA",1],prep:["INT",1],greet:["CHA",1],scholar:["LUK",2],mountain:["STA",2]}[id];if(bump)W.stats[bump[0]]+=bump[1];
  G.toast("스킬 습득: "+skill(id).n+(skill(id).max>1?` ${rank(id)}단계`:""));A.renderUI();return true;}
function skillCard(back){const list=skillsFor();const by=b=>list.filter(s=>s.branch===b).sort((a,b)=>a.tier-b.tier);
  const col=b=>`<div class="doc"><h4>${E(b==="sig"?SIGNAME[R.role]||(A.ROLES[R.role]||{}).sigName||"역할":BRANCHN[b])}</h4>${by(b).map(s=>{const r=rank(s.id),ok=canLearn(s.id),lock=!s.req.every(q=>rank(q)>0);
    return `<div style="margin:4px 0"><button type="button" data-sk="${s.id}" ${ok?"":"disabled"} style="width:100%;text-align:left">${lock?"🔒 ":r?"✅ ":""}<b>${E(s.n)}</b> ${s.max>1?`${r}/${s.max}`:""} ${s.kind==="active"?`<small>(집중력 ${s.cost})</small>`:""}<br><small>${E(s.d)}</small></button></div>`;}).join("")}</div>`;
  G.cardOpen("🌳 스킬 트리",`남은 스킬 포인트 ${D.sp}, 레벨업마다 1점`,`<div class="docs">${col("body")}${col("mind")}</div><div class="docs">${col("social")}${col("sig")}</div><p class="note">액티브 스킬은 전투에서 집중력을 써서 사용해요.</p>`);
  document.querySelectorAll("#cbody [data-sk]").forEach(b=>b.onclick=()=>{learn(b.dataset.sk);skillCard(back);});G.act("닫기",back||G.closeCard,true);}

/* ───────── 재료와 제작 ───────── */
const MATS={paper:"과제 종이",bean:"커피콩",wire:"전선 조각",yarn:"실뭉치",herb:"관악산 약초",fur:"고양이 털",chip:"고장 난 칩"};
const RECIPES=[
 {id:"jokbo",n:"족보 노트",need:{paper:3,bean:1},item:{n:"족보 노트",slot:"acc",fx:{INT:3},d:"선배들의 지혜. 지능 +3"}},
 {id:"badge",n:"공대 회로 배지",need:{wire:3,chip:1},item:{n:"공대 회로 배지",slot:"acc",fx:{INT:1,LUK:2},d:"반짝이는 LED. 지능 +1, 운 +2"}},
 {id:"stick",n:"수제 등산 지팡이",need:{herb:2,wire:1},item:{n:"수제 등산 지팡이",slot:"acc",fx:{STA:3},d:"관악산 나무와 전선 손잡이. 체력 +3"}},
 {id:"scarf",n:"실뭉치 목도리",need:{yarn:3},item:{n:"실뭉치 목도리",slot:"body",fx:{CHA:2,STA:1},d:"자하연 오작교 실로 뜬 목도리. 매력 +2, 체력 +1"}},
 {id:"cookie",n:"에너지 쿠키",need:{bean:1,herb:1},item:{n:"에너지 쿠키",slot:"use",st:40,d:"체력 +40"}},
 {id:"churu",n:"만능 츄르",need:{fur:1,herb:1},item:{n:"만능 츄르",slot:"use",st:60,d:"체력 +60 (고양이에게 최고)"}},
 {id:"helmet",n:"실험실 안전모",need:{chip:2,wire:2},item:{n:"실험실 안전모",slot:"head",fx:{STA:2,INT:1},d:"지하 실험실 필수품. 체력 +2, 지능 +1"}},
 {id:"thermos",n:"보온 텀블러",need:{bean:3,wire:1},item:{n:"보온 텀블러",slot:"acc",fx:{STA:1,CHA:1,LUK:1},d:"하루 종일 따뜻한 커피. 체력, 매력, 운 +1"}}];
function addMat(k,n){D.mat[k]=(D.mat[k]||0)+(n||1);}
function canCraft(r){return Object.entries(r.need).every(([k,n])=>(D.mat[k]||0)>=n);}
function craft(rid){const r=RECIPES.find(x=>x.id===rid);if(!r||!canCraft(r))return false;for(const [k,n] of Object.entries(r.need))D.mat[k]-=n;
  const id="cr_"+r.id;X._.ITEMS[id]=r.item;X._.give(id,true);A.xp(15,"제작");G.toast("제작 완료: "+r.n);return true;}
function craftCard(back){const mats=Object.keys(MATS).map(k=>`${E(MATS[k])} ${D.mat[k]||0}`).join(", ");
  G.cardOpen("🛠️ 제작","재료를 모아 장비와 소모품 만들기",`<p class="note">가진 재료: ${mats}</p><div class="perks" id="craftGrid"></div><p class="note">재료는 캠퍼스를 걷다 보면 장소에 따라 주워요(산: 약초, 공대: 전선, 도서관: 종이, 식당: 커피콩, 자하연: 실뭉치). 지하 실험실에선 칩이 나와요.</p>`);
  for(const r of RECIPES){const b=document.createElement("button");b.type="button";b.disabled=!canCraft(r);b.innerHTML=`<b>${E(r.n)}</b>, ${Object.entries(r.need).map(([k,n])=>`${E(MATS[k])} ${D.mat[k]||0}/${n}`).join(", ")}<br><small>${E(r.item.d)}</small>`;
    b.onclick=()=>{craft(r.id);craftCard(back);};$("craftGrid").appendChild(b);}
  G.act("닫기",back||G.closeCard,true);}
function gatherTick(){const P=G.P;if(P.inside||P.riding)return;if(D.lastPos){const d=Math.hypot(P.x-D.lastPos[0],P.z-D.lastPos[1]);if(d<30)D.walk+=d;}D.lastPos=[P.x,P.z];
  if(D.walk<160)return;D.walk=0;if(rr()>0.4)return;const near=(c,r)=>c&&Math.hypot(P.x-c[0],P.z-c[1])<r;
  let k=null;if(G.hAt(P.x,P.z)+G.BASE>140)k="herb";else if(P.z>600)k="wire";else if(G.LIB&&near(G.LIB.c,140))k="paper";else if(G.FOODS.some(f=>near(f.c,70)))k="bean";
  else{const a=G.D.a.find(a=>a.n==="자하연");if(a&&near(a.p[0],90))k="yarn";}if(!k)k=R.role==="cat"?"fur":pk(["paper","bean"]);addMat(k);G.toast("재료 주움: "+MATS[k]);}

/* ───────── 동료 ───────── */
const COMP={fresh:{m:"응원",d:"피해 8+",dmg:8},senior:{m:"족보 공유",d:"피해 12+",dmg:12},grad:{m:"코드 리뷰",d:"피해 15+",dmg:15},prof:{m:"추천서",d:"체력 12 회복",heal:12},
 club:{m:"공연",d:"다음 공격 1.5배",power:1},staff:{m:"밥 더 주기",d:"체력 15 회복",heal:15},tour:{m:"카메라 플래시",d:"30% 확률로 기절",stun:0.3}};
const maxParty=()=>rank("lead")>=2?3:2;
function npcById(id){return G.npcs.find(n=>n.id===id);}
function recruit(n){if(D.party.length>=maxParty()){G.toast(`동료는 최대 ${maxParty()}명`);return false;}if(D.party.some(p=>p.id===n.id))return false;
  D.party.push({id:n.id,name:n.name,arch:n.arch,bond:1});n.follow=true;G.toast(`${n.name}이(가) 동료가 됐다!`);G.post("관악당봇",`${n.name} 님이 누군가의 파티에 합류`);A.xp(15,"동료");return true;}
function dismiss(id){const n=npcById(id);if(n){n.follow=false;n.path=[];}D.party=D.party.filter(p=>p.id!==id);}
function followTick(rdt){const P=G.P;D.party.forEach((p,i)=>{const n=npcById(p.id);if(!n)return;if(P.inside){if(n.vis){n.vis=false;n.obj.visible=false;}return;}
  if(n.loc){if(n.loc.occ)n.loc.occ--;n.loc=null;}n.dest=null;n.path=[];n.vis=true;n.obj.visible=true;
  const a=Math.atan2(P.x-n.x,P.z-n.z);const tx=P.x-Math.sin(P.yaw+(i?0.6:-0.6))*2.6,tz=P.z-Math.cos(P.yaw+(i?0.6:-0.6))*2.6;const d=Math.hypot(tx-n.x,tz-n.z);
  if(d>60){n.x=tx;n.z=tz;}else if(d>0.4){const sp=Math.min(d,Math.max(4,d*2)*rdt);n.x+=(tx-n.x)/d*sp;n.z+=(tz-n.z)/d*sp;n.obj.rotation.y=a;}});}
function partyCard(back){G.cardOpen("👥 동료",`최대 ${maxParty()}명, 친해진 사람(친밀도 2 이상)에게 말을 걸어 데려갈 수 있어요`,`<div class="perks" id="partyGrid"></div>${D.party.length?"":'<p class="note">아직 동료가 없어요.</p>'}`);
  for(const p of D.party){const c=COMP[p.arch]||COMP.fresh;const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${E(p.name)}</b> (${E((G.ARCH[p.arch]||{}).label||p.arch)}), 유대 ${p.bond}<br><small>전투 기술: ${E(c.m)}, ${E(c.d)}, 눌러서 보내기</small>`;b.onclick=()=>{dismiss(p.id);partyCard(back);};$("partyGrid").appendChild(b);}
  G.act("닫기",back||G.closeCard,true);}

/* ───────── 전투 2.0 ───────── */
function battle(foes,opt){opt=opt||{};const P=G.P;const role=R.role;D.battles++;
  const B={foes:foes.map(f=>({...f,max:f.hp,st:{}})),me:{st:{},focus:30+stat("INT")*2,maxF:50+stat("INT")*3},turn:0,log:[],revived:false};B.me.focus=Math.min(B.me.focus,B.me.maxF);
  const alive=()=>B.foes.filter(f=>f.hp>0);const tgt=()=>alive()[0];
  const dmgMul=()=>(B.me.st.power>0?1.5:1)*(rank("eminence")?1.1:1);
  const hurt=(f,d,label)=>{const v=f.st.vuln>0?1.4:1;d=Math.round(d*v*dmgMul());const crit=rr()<0.06+stat("LUK")*0.02+(X.luck?X.luck():0);if(crit)d=Math.round(d*1.6);f.hp-=d;B.log.push(`${label}! ${f.n}에게 ${d}${crit?" (치명타)":""}`);if(B.me.st.power>0)B.me.st.power--;};
  const draw=()=>{const f=tgt();
    G.cardOpen(opt.title||"전투",`턴 ${B.turn+1}${opt.sub?", "+opt.sub:""}`,
     `${B.foes.map(f=>`<div class="row"><span>${f.hp>0?"":"💀 "}${E(f.n)}${Object.entries(f.st).filter(([k,v])=>v>0).map(([k,v])=>` <small class="note">${{stun:"기절",weak:"약화",vuln:"흔들림"}[k]}${v}</small>`).join("")}</span><span>${Math.max(0,Math.round(f.hp))}/${f.max}</span></div><div class="bar"><i style="width:${100*Math.max(0,f.hp)/f.max}%;background:var(--rose)"></i></div>`).join("")}
      <div class="row" style="margin-top:6px"><span>나, 체력</span><span>${Math.round(P.st)}/${(window.Vitals?Vitals.stMax:100)}</span></div><div class="bar"><i style="width:${Math.min(100,P.st/(window.Vitals?Vitals.stMax:100)*100)}%"></i></div>
      <div class="row"><span>집중력</span><span>${Math.round(B.me.focus)}/${B.me.maxF}</span></div><div class="bar"><i style="width:${100*B.me.focus/B.me.maxF}%;background:#7f9cff"></i></div>
      ${D.party.length?`<p class="note">동료: ${D.party.map(p=>E(p.name)+"("+E((COMP[p.arch]||COMP.fresh).m)+")").join(", ")}</p>`:""}
      <ul class="note" style="margin:6px 0 0;padding-left:18px">${B.log.slice(-5).map(x=>`<li>${E(x)}</li>`).join("")}</ul>`);
    const main={student:"INT",grad:"INT",prof:"CHA",staff:"CHA",hiker:"STA",driver:"STA",cat:"LUK",rider:"STA",guard:"CHA",duck:"LUK",cook:"STA"}[role]||(A.ROLES[role]||{}).main||"INT";
    G.act(`공격`,()=>{hurt(f,8+stat(main)*2+rr()*8,"공격");after();},true);
    for(const s of skillsFor().filter(s=>s.kind==="active"&&rank(s.id))){const mp=s.branch==="tree"&&window.Vitals;const b=G.act(mp?`${s.n} (MP ${s.cost})`:`${s.n} (${s.cost})`,()=>useSkill(s));if(mp?Vitals.mp<s.cost:B.me.focus<s.cost)b.disabled=true;}
    G.act("방어",()=>{B.me.st.guard=1;B.me.focus=Math.min(B.me.maxF,B.me.focus+10);B.log.push("방어 자세. 집중력 +10");after();});
    const items=[...new Set(W.bag.filter(id=>X._.ITEMS[id]&&X._.ITEMS[id].slot==="use"&&X._.ITEMS[id].st))].slice(0,2);for(const id of items)G.act(X._.ITEMS[id].n,()=>{X._.useItem(id);B.log.push(X._.ITEMS[id].n+" 사용");after();});
    if(!opt.noFlee)G.act("도망",()=>{if(rr()<0.6){B.log.push("도망쳤다");end(false,true);}else{B.log.push("도망 실패!");after();}});};
  const useSkill=s=>{if(s.branch==="tree"&&window.Vitals){if(!Vitals.spendMP(s.cost,s.n))return draw();}else B.me.focus-=s.cost;const f=tgt();if(s.dmg){for(let i=0;i<(s.hits||1);i++)if(f.hp>0)hurt(f,s.dmg(),s.n);}
    if(s.heal){A.st(s.heal);B.log.push(`${s.n}: 체력 +${s.heal}`);}
    if(s.fx){if(s.fx.stun)f.st.stun=(f.st.stun||0)+s.fx.stun;if(s.fx.weak)f.st.weak=s.fx.weak;if(s.fx.vuln)f.st.vuln=s.fx.vuln;if(s.fx.power)B.me.st.power=s.fx.power;if(!s.dmg)B.log.push(s.n+"!");}
    after();};
  const after=()=>{// 동료 차례
    for(const p of D.party){const c=COMP[p.arch]||COMP.fresh;const f=tgt();if(!f)break;const mul=1+0.2*rank("lead");
      if(c.dmg){const d=Math.round((c.dmg+p.bond*2+rr()*5)*mul);f.hp-=d;B.log.push(`${p.name}의 ${c.m}: ${d}`);}if(c.heal){A.st(c.heal);B.log.push(`${p.name}의 ${c.m}: 체력 +${c.heal}`);}
      if(c.power)B.me.st.power=Math.max(B.me.st.power||0,1);if(c.stun&&rr()<c.stun){f.st.stun=1;B.log.push(`${p.name}의 ${c.m}: 눈부셔서 기절!`);}}
    if(!alive().length)return end(true);
    // 상대 차례
    for(const f of alive()){if(f.st.stun>0){f.st.stun--;B.log.push(`${f.n}은(는) 기절해 있다`);continue;}
      let d=f.atk[0]+rr()*(f.atk[1]-f.atk[0])-stat("STA")*0.5;if(f.st.weak>0){d*=0.7;f.st.weak--;}if(B.me.st.guard){d/=2;B.me.st.guard=0;}if(rank("mentalarmor")||rank("noacc"))d*=0.85;if(rank("kitchen"))d*=0.9;
      d=Math.max(1,Math.round(d));A.st(-d);try{window.Vitals&&Vitals.hurt(Math.round(d*.4),{src:"battle",soft:true,quiet:true});}catch(_){}B.log.push(`${f.n}: ${pk(f.moves)} (−${d})`);if(f.st.vuln>0)f.st.vuln--;}
    B.turn++;B.me.focus=Math.min(B.me.maxF,B.me.focus+6);if(rank("clockout")&&B.turn%3===0){A.st(10);B.log.push("꾸준한 리듬: 체력 +10");}
    if(P.st<=0){if(rank("ninelives")&&!B.revived){B.revived=true;A.st(30);B.log.push("아홉 목숨! 다시 일어났다");}else return end(false);}
    draw();};
  const end=(win,fled)=>{if(win){D.wins++;for(const p of D.party)p.bond++;}if(opt.onEnd)opt.onEnd(win,fled,B);else{G.cardOpen(win?"승리!":"패배",opt.title||"",`<p>${win?"이겼다!":fled?"일단 물러났다.":"쓰러졌다… 체력 15로 정신을 차렸다."}</p>`);if(!win&&!fled)P.st=Math.max(P.st,15);G.act("확인",G.closeCard,true);}};
  draw();return B;}

/* ───────── 던전: 301동 지하 실험실 ───────── */
const FOES=[{n:"폭주 로봇청소기",hp:45,atk:[5,10],moves:["발목을 들이받았다","먼지를 뿜었다"]},{n:"종이 씹는 프린터",hp:55,atk:[6,11],moves:["용지 걸림 공격","토너 가루 살포"]},
 {n:"야간 경비 드론",hp:50,atk:[7,12],moves:["서치라이트 눈부심","경고음 사이렌"]},{n:"무한 루프 버그",hp:60,atk:[6,13],moves:["같은 말을 반복했다","스택을 넘치게 했다"]},
 {n:"과열된 GPU 서버",hp:70,atk:[8,14],moves:["뜨거운 바람을 뿜었다","팬 소음 공격"]},{n:"깨어난 실험용 쥐 로봇",hp:40,atk:[5,9],moves:["미로를 그렸다","치즈를 요구했다"]}];
const BOSS={n:"지하 서버실의 AI 조교",hp:180,atk:[10,17],moves:["'그 답은 틀렸습니다' 공격","과제 마감을 1시간 앞당겼다","정답을 환각했다","출석을 다시 불렀다"]};
function scaleFoe(f,fl){const k=1+0.12*(R.lv-1)+0.1*fl;return {...f,hp:Math.round(f.hp*k),atk:[Math.round(f.atk[0]*(1+0.05*R.lv)),Math.round(f.atk[1]*(1+0.05*R.lv))]};}
function startDungeon(back){if(D.dungeonDay===G.dayIdx()){G.toast("지하 실험실은 하루 한 번만. 내일 다시 오세요");return;}D.dungeonDay=G.dayIdx();
  const run={fl:1,loot:{},xp:0};const N=5;
  const room=()=>{if(run.fl>N)return finish(true);if(run.fl===N){G.cardOpen(`🕳️ 지하 ${run.fl}층`,"서버실 문 앞",`<p>차가운 공기. 모니터 수십 대가 동시에 켜지며 합성 음성이 말한다. "출석을 부르겠습니다."</p>`);G.act("⚔️ 보스와 싸운다",()=>fightRoom(true),true);G.act("돌아간다",()=>finish(false));return;}
    const doors=[];const pool=["fight","fight","treasure","rest","event"];for(let i=0;i<3;i++)doors.push(pk(pool));
    const L={fight:"⚔️ 전투",treasure:"💰 보물 상자",rest:"🛋️ 휴게실",event:"❓ 수상한 방"};
    G.cardOpen(`🕳️ 301동 지하 ${run.fl}층`,`체력 ${Math.round(G.P.st)}, 문을 하나 고르세요`,`<p>${E(pk(["복도 끝에서 기계음이 들린다.","형광등 하나가 깜빡인다.","바닥에 케이블이 뱀처럼 깔려 있다.","누군가 남긴 쪽지: '밤 12시 이후 서버실 출입 금지'"]))}</p>`);
    doors.forEach((d,i)=>G.act(`${i+1}번 문: ${L[d]}`,()=>enter(d),i===0));G.act("탈출하기 (지금까지 얻은 것 챙김)",()=>finish(false));};
  const enter=d=>{if(d==="fight")return fightRoom(false);
    if(d==="treasure"){const k=pk(["chip","wire","wire","paper","bean"]);const n=1+Math.floor(rr()*2);run.loot[k]=(run.loot[k]||0)+n;const m=rr()<0.3?3000:0;if(m)G.P.pay+=m;G.cardOpen("💰 보물 상자","",`<p>${E(MATS[k])} ×${n}${m?`, 관악페이 ${m.toLocaleString()}원`:""}</p>`);G.act("다음 층으로",()=>{run.fl++;room();},true);return;}
    if(d==="rest"){A.st(30);G.cardOpen("🛋️ 휴게실","",`<p>누가 두고 간 소파와 믹스커피. 체력 +30</p>`);G.act("다음 층으로",()=>{run.fl++;room();},true);return;}
    const ev=pk([["버려진 자판기","동전을 넣어 볼까?",()=>{if(rr()<0.5){A.st(25);return "음료가 두 개 나왔다! 체력 +25";}G.P.pay-=1000;return "돈만 먹었다. −1,000원";}],
      ["잠긴 연구실","창문 너머로 칩이 보인다",()=>{if(stat("INT")+rr()*6>8){run.loot.chip=(run.loot.chip||0)+2;return "비밀번호를 추리해 냈다(지능). 칩 ×2";}A.st(-10);return "경보가 울려 도망쳤다. 체력 −10";}],
      ["화이트보드의 수식","누군가 풀다 만 문제",()=>{run.xp+=40;return "끝까지 풀었다. 경험치 +40";}]]);
    G.cardOpen("❓ "+ev[0],"",`<p>${E(ev[1])}</p>`);G.act("해 본다",()=>{const t=ev[2]();$("cbody").innerHTML=`<p>${E(t)}</p>`;$("cacts").innerHTML="";G.act("다음 층으로",()=>{run.fl++;room();},true);},true);G.act("지나간다",()=>{run.fl++;room();});};
  const fightRoom=boss=>{const foes=boss?[scaleFoe(BOSS,run.fl)]:(rr()<0.4?[scaleFoe(pk(FOES),run.fl),scaleFoe(pk(FOES),run.fl)]:[scaleFoe(pk(FOES),run.fl)]);
    battle(foes,{title:boss?"보스: "+BOSS.n:"지하 실험실 전투",sub:`지하 ${run.fl}층`,onEnd:(win,fled)=>{if(win){run.xp+=boss?150:35;const k=pk(["chip","wire"]);run.loot[k]=(run.loot[k]||0)+1;if(boss)return finish(true,true);
        G.cardOpen("승리!",`지하 ${run.fl}층`,`<p>${E(MATS[k])} 획득.</p>`);G.act("다음 층으로",()=>{run.fl++;room();},true);G.act("탈출하기",()=>finish(false));}
      else finish(false,false,!fled);}});};
  const finish=(cleared,bossWin,down)=>{for(const [k,n] of Object.entries(run.loot))addMat(k,n);if(run.xp)A.xp(run.xp,"던전");if(down)G.P.st=Math.max(G.P.st,15);
    if(bossWin){const id="ai_chip";X._.ITEMS[id]={n:"AI 조교의 핵심 칩",slot:"acc",fx:{INT:3,LUK:2},d:"지하 서버실 보스의 전리품. 지능 +3, 운 +2"};X._.give(id,true);G.badge("dungeon","지하 실험실 정복");G.post("관악당봇","301동 지하 서버실의 AI 조교가 쓰러졌다는 소문");}
    G.cardOpen(bossWin?"🏆 지하 실험실 정복!":cleared?"탐험 종료":down?"쓰러져서 실려 나왔다":"탈출",`도달 ${Math.min(run.fl,N)}층`,`<p>얻은 재료: ${Object.entries(run.loot).map(([k,n])=>E(MATS[k])+" ×"+n).join(", ")||"없음"}, 경험치 ${run.xp}</p>${bossWin?"<p>전리품: <b>AI 조교의 핵심 칩</b></p>":""}`);
    G.act("밖으로",back||G.closeCard,true);};
  G.skipMinutes(10);room();}

/* ───────── 저장 v2 ───────── */
const lookOf=()=>(A.ROLES[R.role]||{}).look||(R.role==="staff"?"admin":R.role==="student"?"fresh":R.role==="cook"?"staff":R.role);
// 확장 상태: 다른 모듈이 RPGSave.register(key,{collect,apply})로 붙이면 저장 파일의 ext[key]에 들어간다(버전 2 그대로, 없어도 읽힘)
const EXT={};let pendingExt=null;
function register(key,h){EXT[key]=h;if(pendingExt&&key in pendingExt){try{h.apply(pendingExt[key]);}catch(e){console.warn("RPGSave ext "+key,e);}}}
const VERSION=2,FORMAT="gwanak-rpg-save",KEY=s=>"gwanak.rpg.v2."+s,SLOTS=["auto","1","2","3"];
function serQuest(q){const t=q.target;const tgt=t&&t.i!=null&&G.B[t.i]===t?{b:t.i}:t&&t.c?{c:[t.c[0],t.c[1]],label:t.label||""}:typeof t==="string"?{cat:t}:null;
  return {rpg:!!q.rpg,kind:q.kind||null,type:q.type,title:q.title,done:!!q.done,boss:q.boss||null,issue:q.issue||null,from:q.from&&q.from.id!=null?{npc:q.from.id}:{name:q.from?q.from.name:""},target:tgt,reward:q.reward||null,ask:q.ask||null};}
function deQuest(o){let target=null;if(o.target){if(o.target.b!=null)target=G.B[o.target.b];else if(o.target.cat)target=o.target.cat;else if(o.target.c)target={c:o.target.c,top:G.hAt(o.target.c[0],o.target.c[1])-6,label:o.target.label,point:true};}
  let from=o.from&&o.from.npc!=null?npcById(o.from.npc):null;if(!from)from={name:(o.from&&o.from.name)||"",rel:0};
  const q={rpg:o.rpg,kind:o.kind,type:o.type,title:o.title,done:o.done,target,from};if(o.boss)q.boss=o.boss;if(o.issue)q.issue=o.issue;if(o.reward)q.reward=o.reward;if(o.ask)q.ask=o.ask;
  if(!o.rpg&&from.id!=null&&!o.done)from.quest=q;return q;}
function collect(){const P=G.P;const ro=A.ROLES[R.role]||{};
  // Experimental Yeongeon is not loaded at boot. Keep v2 saves resumable in
  // Gwanak while retaining the player's current inventory and progression.
  const region=window.Yeongeon;
  const point=region?.active?region.departure?.point:[P.x,P.z];
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw Error("Invalid Gwanak save position");
  return {format:FORMAT,version:VERSION,savedAt:new Date().toISOString(),game:{day:G.dayIdx(),minute:Math.floor(G.t%1440),t:G.t},
   character:{role:R.role,roleName:ro.name,rank:X._more?X._more.rankOf():null,level:R.lv,xp:R.xp,title:S.title||null,titles:S.titles.slice(),achievements:[...M.titles],perks:[...R.perks],
     stats:{...W.stats},skills:{...D.skills},sp:D.sp,spGot:D.spGot,st:Math.round(P.st),gpa:P.gpa,rep:P.rep,money:P.pay,major:P.major||null,dept:R.dept||null,club:R.club||null,
     pos:{x:+point[0].toFixed(1),z:+point[1].toFixed(1)},look:lookOf(),timetable:(P.tt||[]).map(c=>c.code),lab:R.lab?R.lab.i:null,office:R.office?R.office.i:null},
   inventory:{bag:W.bag.slice(),equipped:{...W.eq},materials:{...D.mat},customItems:Object.fromEntries(Object.entries(X._.ITEMS).filter(([k])=>/^cr_|^ai_chip$/.test(k)))},
   progress:{counters:{...R.cnt},roleStats:{...R.s},stamps:[...R.stamps],climb:R.climb,events:[...R.evDone],bosses:[...W.boss],
     story:{done:[...S.done],active:S.story,step:S.step,shinyFound:S.found},more:{...Object.fromEntries(Object.entries(M).filter(([k,v])=>typeof v!=="object"||Array.isArray(v))),turf:[...M.turf]},
     badges:[...P.badges],dex:{buildings:[...P.dexB],foods:[...P.dexF],cats:[...P.dexC]},quests:P.quests.map(serQuest),dungeonDay:D.dungeonDay,battles:D.battles,wins:D.wins},
   party:D.party.map(p=>({...p})),ext:Object.fromEntries(Object.entries(EXT).map(([k,h])=>{try{return [k,h.collect()];}catch(e){console.warn("RPGSave ext "+k,e);return [k,null];}}))};}
function validate(o){if(!o||o.format!==FORMAT)return "관악 RPG 저장 파일이 아니에요";if(o.version!==VERSION)return `지원하지 않는 버전(${o.version})`;if(!o.character||!Object.prototype.hasOwnProperty.call(A.ROLES,o.character.role))return "역할 정보가 없어요";if(!o.game||!Number.isFinite(o.game.t))return "게임 시간 정보가 없거나 잘못되었어요";if(!o.character.pos||!Number.isFinite(o.character.pos.x)||!Number.isFinite(o.character.pos.z))return "위치 정보가 없거나 잘못되었어요";return null;}
function apply(o,opt){opt=opt||{};if(!G)G=window.__g;if(window.Yeongeon?.active){G.toast("관악 셔틀로 돌아온 뒤 저장을 불러와 주세요.");return false;}/* 시작 화면(역할 고르기 전)에서도 불러올 수 있게: G는 원래 start 고리에서만 잡혔다 (BUG-004) */const err=validate(o);if(err){G.toast(err);return false;}const c=o.character,p=o.progress||{},inv=o.inventory||{},P=G.P;
  if(inv.customItems)Object.assign(X._.ITEMS,inv.customItems);
  const v1={t:o.game.t,role:c.role,dept:c.dept,lv:c.level,xp:c.xp,perks:c.perks,s:p.roleStats,cnt:p.counters,stamps:p.stamps,climb:p.climb,club:c.club,evDone:p.events,lab:c.lab,office:c.office,
    P:{x:c.pos.x,z:c.pos.z,st:c.st,gpa:c.gpa,rep:c.rep,pay:c.money,major:c.major,tt:c.timetable},W:{stats:c.stats,bag:inv.bag,eq:inv.equipped,boss:p.bosses},
    S:{done:(p.story||{}).done||[],titles:c.titles,title:c.title,found:(p.story||{}).shinyFound||0,story:(p.story||{}).active,step:(p.story||{}).step},M:{...(p.more||{}),titles:c.achievements||[]}};
  if(opt.keepTime)v1.t=G.t;
  X._more.restore(v1,opt.fromSlot);
  D.skills={...(c.skills||{})};D.sp=c.sp||0;D.spGot=c.spGot??Math.max(0,(c.level||1)-1);D.mat={...(inv.materials||{})};D.dungeonDay=p.dungeonDay??-1;D.battles=p.battles||0;D.wins=p.wins||0;
  for(const q of D.party){const n=npcById(q.id);if(n)n.follow=false;}D.party=(o.party||[]).filter(q=>{const n=npcById(q.id);return n&&n.name===q.name;});for(const q of D.party)npcById(q.id).follow=true;
  if(p.badges)P.badges=new Set(p.badges);if(p.dex){P.dexB=new Set(p.dex.buildings);P.dexF=new Set(p.dex.foods);P.dexC=new Set(p.dex.cats);}
  if(p.quests){P.quests=p.quests.map(deQuest).filter(q=>q.target!==null||q.done);}
  try{X._story.syncQuest();}catch(_){}
  R.dexB=P.dexB.size;R.met=G.npcs.filter(n=>n.met).length;R.qdone=P.quests.filter(q=>q.done&&!q.rpg).length;
  pendingExt=o.ext||{};for(const [k,h] of Object.entries(EXT)){try{h.apply(pendingExt[k]);}catch(e){console.warn("RPGSave ext "+k,e);}}
  G.markSide();A.renderUI();return true;}
function save(slot,silent){if(!R.started)return false;slot=slot==null?"auto":slot;
  // 시작 화면이 떠 있는 동안 뒤에서 저절로 시작된 판이 이어하기 칸(자동 저장)을 덮지 않게 한다
  if(slot==="auto"&&document.getElementById("gm-title"))return false;try{localStorage.setItem(KEY(slot),JSON.stringify(window.RPGSave.collect()));if(!silent)G.toast(`저장했어요 (${slot==="auto"?"자동":"슬롯 "+slot})`);return true;}catch(e){if(!silent)G.toast("저장 실패: 브라우저 저장소가 막혀 있어요");return false;}}
function read(slot){try{const j=JSON.parse(localStorage.getItem(KEY(slot))||"null");return j&&!validate(j)?j:null;}catch(_){return null;}}
function v1toV2(j){// rpg-more.js의 옛 자동 저장(gwanak.rpg.v1)을 v2로
  return {format:FORMAT,version:VERSION,savedAt:new Date(j.at||Date.now()).toISOString(),game:{day:Math.floor(j.t/1440),minute:Math.floor(j.t%1440),t:j.t},
   character:{role:j.role,level:j.lv,xp:j.xp,title:j.S&&j.S.title,titles:(j.S&&j.S.titles)||[],achievements:(j.M&&j.M.titles)||[],perks:j.perks||[],stats:j.W.stats,skills:{},sp:Math.max(0,j.lv-1),st:j.P.st,gpa:j.P.gpa,rep:j.P.rep,money:j.P.pay,major:j.P.major,dept:j.dept,club:j.club,pos:{x:j.P.x,z:j.P.z},timetable:j.P.tt,lab:j.lab,office:j.office},
   inventory:{bag:j.W.bag,equipped:j.W.eq,materials:{}},progress:{counters:j.cnt,roleStats:j.s,stamps:j.stamps,climb:j.climb,events:j.evDone,bosses:j.W.boss,story:{done:j.S.done,active:j.S.story,step:j.S.step,shinyFound:j.S.found},more:j.M},party:[]};}
function load(slot){let j=read(slot);if(!j&&slot==="auto"){try{const o=JSON.parse(localStorage.getItem("gwanak.rpg.v1")||"null");if(o&&o.v===1)j=v1toV2(o);}catch(_){}}if(!j){G.toast("빈 슬롯이에요");return false;}
  const ok=window.RPGSave.apply(j,{fromSlot:true});if(ok){const c=j.character;G.closeCard();G.toast(`불러왔어요: ${c.roleName||A.ROLES[c.role]?.name||c.role} Lv ${c.level}`);}return ok;}
function list(){return SLOTS.map(s=>{let j=read(s);if(!j&&s==="auto"){try{const o=JSON.parse(localStorage.getItem("gwanak.rpg.v1")||"null");if(o&&o.v===1)j=v1toV2(o);}catch(_){}}
  return {slot:s,empty:!j,role:j&&j.character.role,roleName:j&&(j.character.roleName||(A.ROLES[j.character.role]||{}).name),level:j&&j.character.level,title:j&&j.character.title,day:j&&j.game.day+1,savedAt:j&&j.savedAt};});}
function del(slot){try{localStorage.removeItem(KEY(slot));return true;}catch(_){return false;}}
function exportFile(slot){const j=slot?read(slot):window.RPGSave.collect();if(!j){G.toast("내보낼 저장이 없어요");return;}
  const blob=new Blob([JSON.stringify(j,null,1)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download=`gwanak-rpg-${j.character.role}-Lv${j.character.level}-${j.savedAt.slice(0,10)}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);G.toast("저장 파일을 내려받았어요");}
function importFile(file,slot){return new Promise(res=>{const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const err=validate(j);if(err){G.toast(err);return res(false);}
  if(slot){localStorage.setItem(KEY(slot),JSON.stringify(j));G.toast("슬롯 "+slot+"에 가져왔어요");return res(true);}res(window.RPGSave.apply(j));}catch(e){G.toast("파일을 읽지 못했어요");res(false);}};r.readAsText(file);});}
function schedToday(){const P=G.P,L=[],bn=b=>b?(b.label||b.name||""):"",add=(h,m,b,what)=>L.push({h,m,b,what});const lab=R.lab?bn(R.lab):"301동",office=R.office?bn(R.office):"행정관",food=G.FOODS[0]?bn(G.FOODS[0]):"학생회관";
  const cls=(P.classes||[]).map(c=>({h:Math.floor(c.h),m:Math.round((c.h%1)*60),b:c.room||bn(c.b),what:(R.role==="prof"?"강의: ":"수업: ")+c.name}));
  const r=R.role;if(r==="student"){L.push(...cls);add(12,0,food,"점심");add(18,30,G.LIB?bn(G.LIB):"중앙도서관","도서관 공부");}
  else if(r==="grad"){add(10,0,lab,"연구실 출근");L.push(...cls);add(12,30,food,"점심");add(22,0,lab,"실험 마무리");}
  else if(r==="prof"){add(9,0,office,"연구실");L.push(...cls);add(12,0,food,"교수 점심");add(16,0,office,"면담 시간");}
  else if(r==="staff"){add(9,0,office,"민원 창구 근무");add(12,0,food,"점심");add(13,0,office,"결재 처리");add(18,0,"정문","퇴근");}
  else if(r==="hiker"){add(7,0,"정문","관악산 입구");add(9,30,"관악산","능선 등반");add(12,0,"연주대","정상 도착");add(15,0,food,"하산 후 식사");}
  else if(r==="driver"){add(8,0,"정문","셔틀 운행 시작");add(12,0,food,"점심");add(13,0,"정문","오후 운행");add(19,0,"정문","운행 종료");}
  else if(r==="cook"){add(6,30,food,"재료 손질");add(7,30,food,"아침 배식");add(11,30,food,"점심 배식");add(15,0,"자하연","휴식");add(17,30,food,"저녁 배식");add(19,30,"정문","퇴근");}
  else if(r==="cat"){add(8,0,"자하연","햇볕 쬐기");add(12,0,food,"밥 얻어먹기");add(15,0,G.LIB?bn(G.LIB):"중앙도서관","낮잠");add(21,0,"자하연","밤 산책");}
  else{const ro=A.ROLES[r]||{};const sc=typeof ro.sched==="function"?ro.sched():ro.sched;if(Array.isArray(sc))for(const x of sc)add(x.h,x.m||0,x.b||"",x.what||"");else{L.push(...cls);add(12,0,food,"점심");}}
  return L.sort((a,b)=>a.h*60+a.m-(b.h*60+b.m)).slice(0,8);}
function grant(g){g=g||{};const P=G.P;if(g.money)P.pay+=Math.round(g.money);for(const id of g.items||[])if(X._.ITEMS[id])X._.give(id,true);for(const [k,n] of Object.entries(g.materials||{}))if(MATS[k])addMat(k,n);
  if(g.xp)A.xp(Math.round(g.xp),"부재중");const lines=[g.note,g.xp?`경험치 +${Math.round(g.xp)}`:"",g.money?`관악페이 ${Math.round(g.money).toLocaleString()}원`:"",...(g.items||[]).filter(id=>X._.ITEMS[id]).map(id=>X._.ITEMS[id].n),...Object.entries(g.materials||{}).filter(([k])=>MATS[k]).map(([k,n])=>MATS[k]+" ×"+n)].filter(Boolean);
  if(g.silent){G.toast(lines.join(", "));}else{G.cardOpen("📔 부재중 일기",g.title||"내가 없는 동안 캐릭터가 지낸 하루",`<ul>${lines.map(x=>`<li>${E(x)}</li>`).join("")}</ul>`);G.act("확인",G.closeCard,true);}A.renderUI();return true;}
function presence(){const P=G.P,ro=A.ROLES[R.role]||{};return {sched:schedToday(),role:R.role,roleName:ro.name,rank:X._more?X._more.rankOf():null,level:R.lv,title:S.title||null,look:lookOf(),pos:{x:+P.x.toFixed(1),z:+P.z.toFixed(1)},yaw:+P.yaw.toFixed(2),inside:P.inside?P.inside.label:null,party:D.party.map(p=>p.name)};}
function saveCard(back){const L=list();G.cardOpen("💾 저장, 불러오기","자동 저장은 20초마다. 파일로 내보내면 다른 기기에서도 이어할 수 있어요",`<div class="perks" id="slotGrid"></div><input type="file" id="impFile" accept="application/json,.json" hidden>`);
  for(const s of L){const d=document.createElement("div");d.className="doc";d.innerHTML=`<h4>${s.slot==="auto"?"자동 저장":"슬롯 "+s.slot}</h4>${s.empty?'<p class="note">비어 있음</p>':`<p>${E(s.roleName||"")} Lv ${s.level}${s.title?", "+E(s.title):""}, ${s.day}일째<br><small class="note">${E(new Date(s.savedAt).toLocaleString())}</small></p>`}<div class="btns"></div>`;
    const bb=d.querySelector(".btns");const mk=(t,f,dis)=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.disabled=!!dis;b.onclick=f;bb.appendChild(b);};
    if(s.slot!=="auto")mk("여기에 저장",()=>{save(s.slot);saveCard(back);},!R.started);mk("불러오기",()=>load(s.slot),s.empty);mk("파일로 내보내기",()=>exportFile(s.slot),s.empty);if(s.slot!=="auto")mk("지우기",()=>{del(s.slot);saveCard(back);},s.empty);$("slotGrid").appendChild(d);}
  $("impFile").onchange=e=>{const f=e.target.files[0];if(f)importFile(f).then(ok=>{if(ok)G.closeCard();});};
  G.act("파일에서 가져오기",()=>$("impFile").click());if(R.started)G.act("지금 상태 내보내기",()=>exportFile(null));G.act("닫기",back||G.closeCard,true);}
window.RPGSave={VERSION,FORMAT,SLOTS,collect,apply,validate,save,load,read,list,del,exportFile,importFile,presence,grant,schedToday,saveCard,register,ext:EXT};

/* ───────── 캐릭터 허브 카드 ───────── */
function hub(){const P=G.P,ro=A.ROLES[R.role]||{};const back=hub;
  G.cardOpen(`${ro.icon||""} ${X._more?X._more.rankOf():ro.name}, Lv ${R.lv}`,`${S.title?"「"+S.title+"」, ":""}${R.xp}/${A.need()} XP, 스킬 포인트 ${D.sp}`,
   `<div class="docs"><div class="doc"><h4>능력치</h4>${["STA","INT","CHA","LUK"].map(k=>`<div><span>${{STA:"체력",INT:"지능",CHA:"매력",LUK:"운"}[k]}</span><b>${stat(k)}</b></div>`).join("")}</div>
    <div class="doc"><h4>기록</h4><div><span>전투</span><b>${D.wins}/${D.battles} 승</b></div><div><span>동료</span><b>${D.party.length}명</b></div><div><span>재료</span><b>${Object.values(D.mat).reduce((a,b)=>a+b,0)}개</b></div><div><span>칭호</span><b>${S.titles.length}</b></div></div></div>`);
  G.act(`🌳 스킬${D.sp?` (${D.sp})`:""}`,()=>skillCard(back),D.sp>0);G.act("🎒 가방",()=>X._.bagCard());G.act("🛠️ 제작",()=>craftCard(back));G.act("👥 동료",()=>partyCard(back));
  if(X._more)G.act("🏷️ 칭호",()=>X._more.titleCard());
  if(window.RPGLife){G.act("📌 의뢰",()=>RPGLife.boardCard());G.act("📅 달력",()=>RPGLife.calendarCard());G.act("📚 도감",()=>RPGLife.dexCard());G.act("🧺 꾸러미",()=>RPGLife.bundleCard());}G.act("📜 역할, 목표",()=>{const b=$("rpgBtn");b&&b.click();});G.act("💾 저장",()=>saveCard(back));G.act("닫기",G.closeCard);}

/* ───────── 연결 ───────── */
const open=tab=>{if(window.GameMenu&&window.GameMenu.open){try{return window.GameMenu.open(tab);}catch(e){console.warn(e);}}
  ({char:hub,skills:()=>skillCard(),craft:()=>craftCard(),party:()=>partyCard(),save:()=>saveCard(),bag:()=>X._.bagCard(),ach:()=>X._more.titleCard()}[tab]||hub)();};
function boot(){X=window.RPGX;if(!X||!X._more||!X._story||!window.RPG||!window.RPG._){setTimeout(boot,50);return;}
  A=window.RPG._;R=window.__rpg;W=window.__rpgw;S=window.__rpgs;M=window.__rpgm;
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",()=>{G=window.__g;});
  const spSync=()=>{let n=0;while(D.spGot<R.lv-1){D.sp++;D.spGot++;n++;}if(n&&R.started)G.toast(`스킬 포인트 +${n} (K: 스킬 트리)`);};
  X.xpMul=((f)=>()=>(f?f():1)*(1+0.05*rank("insight")))(base.xpMul);
  X.staRefund=((f)=>()=>(f?f():0)+0.1*rank("iron"))(base.staRefund);
  chain("storyTalk",t=>{if(D.party.some(p=>p.id===t.id)){G.act("동료에서 보내기",()=>{dismiss(t.id);G.closeCard();});return;}
    if((t.rel||0)>=2&&t.arch!=="staff"||(t.rel||0)>=4)G.act("👥 동료로 데려가기",()=>{if(recruit(t))G.closeCard();});});
  chain("bcard",b=>{if(/제1공학관/.test(b.name||"")||b.dong==="301")G.act(D.dungeonDay===G.dayIdx()?"🕳️ 지하 실험실 (내일 다시)":"🕳️ 지하 실험실 탐험 (던전)",()=>startDungeon(()=>G.P.inside?G.renderBuildingCard(G.P.inside):G.closeCard()));});
  chain("frame",rdt=>{if(!G||!R.started)return;spSync();gatherTick();if(D.party.length)followTick(rdt||0.016);});
  chain("picker",()=>{const L=list().filter(s=>!s.empty);if(!L.length)return;const best=L.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt)))[0];
    const btn=document.createElement("button");btn.type="button";btn.className="pri";btn.textContent=`▶ 이어하기: ${best.roleName} Lv ${best.level}`;btn.onclick=()=>load(best.slot);$("cacts").appendChild(btn);
    const b2=document.createElement("button");b2.type="button";b2.textContent="💾 저장 슬롯";b2.onclick=()=>saveCard(()=>A.rolePicker());$("cacts").appendChild(b2);});
  const bs=base.statusHTML;X.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">스킬, 동료, 재료</h4><p>${Object.keys(D.skills).length?Object.entries(D.skills).map(([k,v])=>E((skill(k)||{n:k}).n)+(v>1?" "+v:"")).join(", "):"배운 스킬 없음"}, 동료 ${D.party.map(p=>E(p.name)).join(", ")||"없음"}</p>`;
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,300);return;}if($("charBtn"))return;const b=document.createElement("button");b.type="button";b.id="charBtn";b.className="ui-keep";b.textContent="캐릭터";b.onclick=()=>open("char");;btns.insertBefore(b,btns.firstChild);};add();
  // 단축키(Tab, I, K, Q, Esc)는 menus.js가 맡는다. 메뉴가 없을 때만 I/K를 대신 연다.
  addEventListener("keydown",e=>{if(window.GameMenu)return;if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(!R.started||G.SM.on)return;
    if(k==="i"){hub();e.preventDefault();}if(k==="k"){skillCard();e.preventDefault();}});
  X._deep={open,D,SKILLS:SKILLS_COMMON,SIG,skillsFor,skill,learn,canLearn,MATS,RECIPES,craft,canCraft,addMat,COMP,recruit,dismiss,battle,startDungeon,hub,skillCard,craftCard,partyCard,saveCard,FOES,BOSS};}
boot();
// 5차 생활 모듈(rpg-life.js): index.html에 태그가 없으면 문서 로드 뒤 여기서 붙인다(태그가 있으면 건너뜀)
(function loadLife(){const go=()=>{if(window.__rpgLife||document.querySelector('script[src*="rpg-life.js"]'))return;const sc=document.createElement("script");sc.src="rpg-life.js";document.head.appendChild(sc);};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else setTimeout(go,0);})();
})();

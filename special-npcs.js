/* 특수 인물 (special-npcs.js, special-npcs.json) — window.SpecialNPC
   사용자 "특수 NPC들 아이디어들도 내서 하나씩 추가해보자", "특수 NPC들 아주 웃기게 만들어줘".
   캠퍼스 곳곳에 정해진 시간, 날씨에만 나타나는 별난 사람들. 모두 지어낸 인물이고 별명만 있다.
   - 모습: assets.js makePerson(kind, 차림)으로 입히고, 머리 위에 ⭐ 이름표와 움직이는 이모지(몸 개그)를 띄운다.
   - 출몰(haunts): 실제 캠퍼스 자리(b:동 번호, poi:이름, a:구역, jq:직업 수첩 장소, stop:셔틀 정류장, cat:고양이)와 시간대, 요일, 날씨.
   - 대화: E(휴대폰은 행동 버튼)로 카드. 친밀도(하루 첫 방문 +1, 선물 +2, 부탁 완료 +2)로 단계 0~3, 단계마다 인사가 바뀐다.
     비, 밤, 새벽, 시험 기간, 주말, 내 신분에 따라 다른 한마디. 다른 특수 인물 뒷담(about).
   - 부탁(quest.kind): visit(장소를 차례로 들르기), pick(카드 고르기 판), bet(학식 예언 내기), react(반응 속도), ride(셔틀 타 보기), story(옛날 이야기 모으기).
     첫 완료 보상(xp, 돈, 칭호, 꾸미기, 기념품) 뒤로는 하루 한 번 작은 보상.
   - 수첩: 놀거리(FunHub)의 '⭐ 특수 인물 수첩'. 만난 사람은 자리와 시간, 친밀도, 기념품. 못 만난 사람은 힌트만.
   글자는 자료의 {n, en} 짝에서 언어에 맞는 쪽을 바로 고른다(영어판은 의역).
   저장: localStorage "gwanak-snpc-v1" + RPGSave.register("snpc"). ?snpc=0 이면 끈다.
   API: window.SpecialNPC = {S, D, list, talk(id), open(), place(at), active(id), frame(), give(id), _t:{arrive, setLv}} */
(function(){
"use strict";
if(window.SpecialNPC)return;
if(/[?&]snpc=0/.test(location.search)){window.SpecialNPC={off:true};return;}
const EN=()=>!!(window.I18N&&I18N.lang==="en");
const L=(k,e)=>EN()?e:k;
const F=(t,...v)=>String(t).replace(/\{(\d)\}/g,(_,i)=>v[+i]);
const tx=o=>o==null?"":typeof o==="string"?o:(EN()&&o.en!=null?o.en:o.n);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);
const rr=()=>Math.random(),pk=a=>a&&a.length?a[Math.floor(rr()*a.length)]:null;
const KEY="gwanak-snpc-v1",LV=[0,2,5,9],NEAR=6,SHOW=260;
let G=null,A=null,R=null,X=null,D=null,ready=false;
const S0=()=>({v:1,m:{},q:null});
let S=S0();try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const st=id=>S.m[id]||(S.m[id]={fp:0,day:-9,visits:0,giftDay:-9,done:0,qday:-9,met:false});
const lvOf=id=>{const f=st(id).fp;let l=0;for(let i=0;i<LV.length;i++)if(f>=LV[i])l=i;return l;};
const toast=t=>{try{G.toast(t);}catch(_){}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const day=()=>T(()=>G.dayIdx(),0),hour=()=>T(()=>G.hourOf(),12);
const W={rain:false};addEventListener("gwanak:weather",e=>{W.rain=!!(e.detail&&e.detail.rain);});
const isExam=()=>T(()=>{const e=Mind.eventToday();return !!e&&/^exam/.test(e.id);},false);
const role=()=>T(()=>R.role||RPG._.R.role,"");
const byId=id=>D&&D.npcs.find(n=>n.id===id);

/* ───────── 자리 ───────── */
function cen(p){return [p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];}
function place(at){if(!at||!G)return null;const i=at.indexOf(":"),k=at.slice(0,i),v=at.slice(i+1);
  if(k==="b"){const b=T(()=>G.BYDONG.get(v),null);if(!b)return null;const d=G.NODES[b.door]||b.c;return {c:[d[0],d[1]],b,label:b.label||b.name};}
  if(k==="poi"){const p=T(()=>G.poiBy(new RegExp(v)),null);return p?{c:[p.c[0],p.c[1]],label:p.n}:null;}
  if(k==="a"){const a=T(()=>G.D.a.find(x=>x.n===v),null);return a?{c:cen(a.p),label:a.n}:null;}
  if(k==="jq"){const p=T(()=>JobQuests.place(v),null);if(!p)return null;const c=p.door!=null?G.NODES[p.door]:p.c;return c?{c:[c[0],c[1]],label:p.label||p.name}:null;}
  if(k==="stop"){const s=T(()=>G.SH.stopById(v),null);return s?{c:[s.c[0],s.c[1]],label:s.name}:null;}
  if(k==="cat"){const c=T(()=>G.CATS.find(x=>x.name===v),null);return c?{c:[c.x,c.z],label:c.name,live:c}:null;}
  return null;}
function inH(h){if(!h)return true;const x=hour();return h[1]>24?(x>=h[0]||x<h[1]-24):(x>=h[0]&&x<h[1]);}
function hauntNow(n){const q=S.q;if(q&&q.id===n.id&&q.goes!=null){const s=n.quest.steps[q.goes];if(s)return {at:s.at,goes:true};}
  const wd=T(()=>G.wday(),0);
  for(const h of n.haunts){if(h.days&&!h.days.includes(wd))continue;if(h.wx==="rain"&&!W.rain)continue;if(h.wx==="dry"&&W.rain)continue;if(!inH(h.h))continue;return h;}return null;}

/* ───────── 몸 ───────── */
const RT={};// id → {obj, c, at, emo, bub, bubEnd, nextCall, hop}
function emoSprite(ch){const T3=window.THREE;const c=document.createElement("canvas");c.width=c.height=96;const g=c.getContext("2d");g.font="72px serif";g.textAlign="center";g.textBaseline="middle";g.fillText(ch,48,54);
  const s=new T3.Sprite(new T3.SpriteMaterial({map:new T3.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(0.8,0.8,1);return s;}
// Special NPCs can appear before ASSETS is ready. Keep the fallback until
// a complete humanoid is available; never dispose the shared base geometry.
function personModel(n){const AS=window.ASSETS,lk=n.look||{};if(!AS||!AS.ready||!AS.makePerson)return null;
  let seed=2166136261;for(const c of n.id)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  return T(()=>AS.makePerson(lk.kind||"senior",lk,seed),null);}
function upgradeBody(n,r,now){if(!r.simple||now<(r.nextModelTry||0))return;
  r.nextModelTry=now+3000;const body=personModel(n);if(!body)return;
  const old=r.body;body.position.y=old.position.y;r.obj.add(body);r.obj.remove(old);r.body=body;r.simple=false;
  old.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material))o.material.dispose();});}
function build(n){const T3=window.THREE;const o=new T3.Group();const lk=n.look||{};
  let body=personModel(n);const simple=!body;
  if(!body){body=G.person(lk.top||"#888");body.scale.setScalar(1);}o.add(body);
  try{const t=G.makeLabel("⭐ "+tx(n.name),tx(n.tag));t.scale.multiplyScalar(0.32);t.position.y=2.55;o.add(t);window.Labels&&Labels.register("npc",t);}catch(_){}
  const emo=emoSprite(n.emoji||"⭐");emo.position.y=3.25;o.add(emo);
  o.visible=false;G.scene.add(o);return {obj:o,emo,body,simple,c:null,at:null,nextCall:0,hop:0};}
function bubble(r,text){try{if(r.bub){r.obj.remove(r.bub);r.bub.material.map.dispose();r.bub.material.dispose();}const s=G.makeLabel(text);s.scale.multiplyScalar(0.5);s.position.y=3.9;r.obj.add(s);r.bub=s;r.bubEnd=performance.now()+4500;}catch(_){}}
function spot(h){const p=place(h.at);if(!p)return null;if(p.live)return [p.c[0]+1.5,p.c[1]+1.5];
  const o=h.off||(h.at.startsWith("stop:")?[1.6,1.6]:[6,4]);const f=T(()=>G.freeSpot(p.c[0]+o[0],p.c[1]+o[1],p.b?p.b.c[0]:p.c[0]-1,p.b?p.b.c[1]:p.c[1]-1),null);return f?[f[0],f[1]]:[p.c[0]+o[0],p.c[1]+o[1]];}

/* ───────── 대사 고르기 ───────── */
function ctxKeys(){const h=hour(),k=[];if(W.rain)k.push("rain");if(h>=20||h<4)k.push("night");if(h>=4&&h<7)k.push("dawn");if(isExam())k.push("exam");if(T(()=>G.wday(),0)>=5)k.push("weekend");if(T(()=>window.Festival&&Festival.active(),null))k.push("festival");const ro=role();if(ro)k.push("role:"+ro);return k;}
function reactLine(n){const R0=n.react||{};const ks=ctxKeys().filter(k=>R0[k]&&R0[k].length);if(!ks.length)return null;return tx(pk(R0[pk(ks)]));}
function gossip(n){const ab=n.about||{};const ids=Object.keys(ab).filter(id=>byId(id));if(!ids.length)return null;const met=ids.filter(id=>st(id).met);const id=pk(met.length&&rr()<0.7?met:ids);
  return {id,line:tx(ab[id]),met:st(id).met};}

/* ───────── 보상 ───────── */
function grantXP(n,xp,money,tag){let got=null;try{if(window.Balance&&Balance.grant)got=Balance.grant("quest","snpc:"+n.id+":"+tag,{xp:xp||0,money:money||0,why:tx(n.name)});}catch(_){}
  if(!got){try{if(xp)A.xp(xp,tx(n.name));if(money)A.pay(money);}catch(_){}}}
function give(n,rw,first){const out=[];if(!rw)return out;
  grantXP(n,rw.xp,rw.pay,first?"first":"day"+day());if(rw.xp)out.push("+"+rw.xp+" XP");if(rw.pay)out.push("+"+rw.pay.toLocaleString()+L("원"," won"));
  if(first&&rw.title){try{I18N.L(rw.title.n,rw.title.en);X._story.giveTitle(rw.title.n);}catch(_){}out.push(L("칭호 ","Title ")+"'"+tx(rw.title)+"'");}
  if(first&&rw.cos){const ok=T(()=>Cosmetics.grant(rw.cos,tx(n.name)),false);if(ok){const it=T(()=>Cosmetics.ITEMS[rw.cos],null);out.push(L("꾸미기 ","Cosmetic ")+(it?it.icon+" "+(EN()?T(()=>I18N.t(it.n),it.n):it.n):rw.cos));}}
  if(first&&rw.keep){st(n.id).keep=true;out.push(L("기념품 ","Keepsake ")+"'"+tx(rw.keep.n)+"'");}
  save();return out;}
function fpAdd(n,k){const s=st(n.id),l0=lvOf(n.id);s.fp+=k;save();const l1=lvOf(n.id);if(l1>l0){toast(F(L("⭐ {0}와(과) 더 친해졌다 ({1}단계)","⭐ You and {0} got closer (level {1})"),tx(n.name),l1+1));snd("ok");}}

/* ───────── 카드 ───────── */
const LVN=()=>[L("처음 본 사이","Strangers"),L("아는 사이","Acquaintances"),L("친한 사이","Friends"),L("절친","Best friends")];
const hearts=id=>{const l=lvOf(id);return "♥".repeat(l+1)+"♡".repeat(3-l);};
function para(t,cls){return `<p class="${cls||"snq"}">${E(t)}</p>`;}
function portraitHTML(n){return n&&n.portrait?`<figure class="sn-art" style="margin:0 0 10px;text-align:center"><img src="${E(n.portrait)}" alt="${E(tx(n.name))}" loading="lazy" style="max-width:100%;max-height:240px;width:auto;height:auto;object-fit:contain;border-radius:10px;display:inline-block;box-shadow:0 2px 10px rgba(0,0,0,.32)"></figure>`:"";}
function open(n,html){const s=st(n.id);G.cardOpen((n.emoji||"⭐")+" "+tx(n.name),hearts(n.id)+" "+LVN()[lvOf(n.id)],portraitHTML(n)+html);}
function talk(n){if(typeof n==="string")n=byId(n);if(!n)return;const s=st(n.id),r=RT[n.id];if(r)r.hop=1;
  const first=!s.met;s.met=true;if(s.day!==day()){s.day=day();s.visits++;if(!first)fpAdd(n,1);}save();
  // 내기, 부탁 결과가 먼저
  if(n.quest&&n.quest.kind==="bet"&&s.bet&&day()>=s.bet.day){betResolve(n);return;}
  const lv=lvOf(n.id);let line;
  if(first)line=tx(n.intro);else{const gl=n.greet[Math.min(lv,n.greet.length-1)];line=tx(pk(gl));}
  let html=para(line);const rl=!first&&rr()<0.6?reactLine(n):null;if(rl)html+=para(rl);
  const q=S.q&&S.q.id===n.id?S.q:null;
  if(q&&q.i>=n.quest.steps.length){finish(n);return;}
  if(q)html+=`<p class="note">${E(L("부탁 진행 중: ","Errand: ")+tx(n.quest.steps[q.i].label))}</p>`;
  open(n,html);acts(n);G.offerWalkEntry?.();}
function acts(n){const s=st(n.id),Q=n.quest,lv=lvOf(n.id);
  if(Q&&Q.kind!=="story"&&!(S.q&&S.q.id===n.id)){const can=lv>=(Q.minLv||0);if(can){const again=s.done>0;
      if(!again||s.qday!==day()||Q.kind==="react")G.act((Q.emoji||"❗")+" "+tx(again?(Q.again||Q.offer):Q.offer),()=>startQuest(n),true);}
    else G.act("🔒 "+F(L("친해지면 ({0}단계)","When closer (level {0})"),(Q.minLv||0)+1),()=>{$("cbody").innerHTML=portraitHTML(n)+para((Q.locked?tx(Q.locked):L("아직은 좀…","Not yet...")));});}
  if(S.q&&S.q.id===n.id)G.act(L("부탁 그만두기","Drop the errand"),()=>{S.q=null;save();talk(n);});
  for(const ex of n.extras||[])if(lv>=(ex.minLv||0))G.act((ex.emoji||"💬")+" "+tx(ex.label),()=>extra(n,ex));
  if(n.gift&&s.giftDay!==day())G.act("🎁 "+tx(n.gift.label)+` (${n.gift.cost.toLocaleString()}${L("원","")}${EN()?" won":""})`,()=>gift(n));
  if(n.about&&Object.keys(n.about).some(id=>byId(id)))G.act(L("👥 다른 별난 사람들은요?","👥 Any other odd folks around?"),()=>{const g=gossip(n);if(!g)return;const o=byId(g.id);
    $("cbody").innerHTML=portraitHTML(n)+para(g.line)+`<p class="note">${E(g.met?(o.emoji+" "+tx(o.name)):L("수첩에 새 힌트: ","New hint in your notebook: ")+tx(o.hint))}</p>`;if(!g.met){st(g.id).heard=true;save();}});
  G.act(L("잘 있어요","See you"),G.closeCard);}
function gift(n){const s=st(n.id),g=n.gift;const P=G.P;if((P.pay||0)<g.cost){$("cbody").innerHTML=portraitHTML(n)+para(L("지갑이 텅 비었다. 마음만 전했다.","Your wallet is empty. You offer your heartfelt intentions instead."));return;}
  P.pay-=g.cost;s.giftDay=day();fpAdd(n,2);snd("coin");$("cbody").innerHTML=portraitHTML(n)+para(tx(pk(g.thanks)));$("cacts").innerHTML="";acts(n);}

/* ───────── 부탁 ───────── */
function startQuest(n,force){const Q=n.quest;const k=Q.kind;
  if((k==="visit"||k==="ride")&&S.q&&S.q.id!==n.id&&!force){const o=byId(S.q.id);$("cbody").innerHTML=portraitHTML(n)+para(F(L("지금은 {0}의 부탁을 하는 중이다. 둘 다 하기엔 다리가 두 개뿐이다.","You're already on an errand for {0}. You only have two legs."),o?tx(o.name):"?"));$("cacts").innerHTML="";
    G.act(L("그 부탁은 접고 이걸로","Drop that one, take this"),()=>startQuest(n,true),true);G.act(L("나중에","Later"),G.closeCard);return;}
  if(k==="visit"||k==="ride"){S.q={id:n.id,i:0,goes:Q.npcGoes?0:null,day:day(),rode:false};save();
    $("cbody").innerHTML=portraitHTML(n)+para(tx(Q.start))+`<p class="note">${E(L("다음: ","Next: ")+tx(Q.steps[0].label))}</p>`;$("cacts").innerHTML="";G.act(L("알겠어요","Got it"),G.closeCard,true);return;}
  if(k==="pick")return pickRun(n,0,0);
  if(k==="bet")return betOffer(n);
  if(k==="react")return reactOpen(n);
  if(k==="story")return extra(n,{kind:"story"});}
function finish(n){const Q=n.quest,s=st(n.id);const first=!s.done;s.done++;s.qday=day();if(S.q&&S.q.id===n.id)S.q=null;fpAdd(n,2);
  const out=give(n,first?Q.reward:Q.daily,first);save();snd("ok");
  open(n,para(tx(first?Q.end:(Q.endAgain||Q.end)))+(out.length?`<p class="note">${E(out.join(", "))}</p>`:""));G.act(L("하하","Ha"),G.closeCard,true);}
function arrive(i){const q=S.q;const n=byId(q.id);const sp=n.quest.steps[i];q.i=i+1;if(n.quest.npcGoes)q.goes=q.i<n.quest.steps.length?q.i:null;save();snd("ok");
  const last=q.i>=n.quest.steps.length;const nx=last?F(L("{0}에게 돌아가 말하기","Go back and tell {0}"),tx(n.name)):tx(n.quest.steps[q.i].label);
  if(n.quest.npcGoes&&last){finish(n);return;}
  try{G.cardOpen((n.emoji||"⭐")+" "+tx(sp.label),tx(n.name),portraitHTML(n)+para(tx(sp.arrive))+`<p class="note">${E(L("다음: ","Next: ")+nx)}</p>`);G.act(L("좋아","OK"),G.closeCard,true);}catch(_){toast(tx(sp.arrive));}}
function questTick(){const q=S.q;if(!q)return;const n=byId(q.id);if(!n||!n.quest){S.q=null;return;}const Q=n.quest;if(q.i>=Q.steps.length)return;
  if(!$("card").hidden||G.P.inside)return;const sp=Q.steps[q.i];
  if(Q.kind==="ride"&&sp.at==="ride"){if(T(()=>Shuttle.status(),null))arrive(q.i);return;}
  if(Q.npcGoes){const r=RT[n.id];if(r&&r.obj.visible&&r.c&&Math.hypot(G.P.x-r.c[0],G.P.z-r.c[1])<(sp.r||10))arrive(q.i);return;}
  const p=place(sp.at);if(p&&Math.hypot(G.P.x-p.c[0],G.P.z-p.c[1])<(sp.r||22))arrive(q.i);}

/* pick: 카드 고르기 판. rounds:[{q, opts:[{t, ok, say}]}], pass 이상 맞히면 성공 */
function pickRun(n,i,score){const Q=n.quest;const rounds=Q.rounds;const N=Math.min(Q.per||3,rounds.length);
  if(i===0){S._pk=rounds.map((_,j)=>j).sort(()=>rr()-0.5).slice(0,N);}
  const ord=S._pk;if(i>=ord.length){const pass=score>=(Q.pass||N);
    if(pass){finish(n);const c=$("cbody");c.innerHTML=`<p class="note">${E(F(L("{0}개 중 {1}개","{1} of {0}"),N,score))}</p>`+c.innerHTML;}
    else{open(n,para(tx(Q.fail))+`<p class="note">${E(F(L("{0}개 중 {1}개. 다시 해 볼 수 있다.","{1} of {0}. You can try again."),N,score))}</p>`);G.act(L("다시","Again"),()=>pickRun(n,0,0),true);G.act(L("나중에","Later"),G.closeCard);}return;}
  const rd=rounds[ord[i]];open(n,para(tx(rd.q))+`<p class="note">${E((i+1)+" / "+ord.length)}</p>`);
  const opts=rd.opts.map((o,j)=>[o,j]).sort(()=>rr()-0.5);
  for(const [o] of opts)G.act(tx(o.t),()=>{const ok=!!o.ok;snd(ok?"ok":"no");open(n,para((ok?"⭕ ":"❌ ")+tx(o.say)));G.act(L("다음","Next"),()=>pickRun(n,i+1,score+(ok?1:0)),true);});}

/* bet: 학식 예언 내기 (내일 점심 첫 메뉴). 예언은 절반쯤 맞는다 */
function lunchOn(d){return T(()=>{const M=RPGLife.MENU["점심"];return M[(d*3)%M.length];},null);}
const dishT=s=>EN()?T(()=>I18N.t(s),s):s;
function betOffer(n){const s=st(n.id),Q=n.quest;const tom=day()+1,real=lunchOn(tom);if(!real){$("cbody").innerHTML=para(L("…오늘은 식판이 흐리다.","...The tray is cloudy today."));return;}
  let guess=real;if(rr()>=0.5){const M=T(()=>RPGLife.MENU["점심"],[real]);const o=M.filter(x=>x!==real);if(o.length)guess=pk(o);}
  s.pending={day:tom,dish:guess};save();
  open(n,para(tx(pk(Q.chant)))+para(F(L("\"내일 점심은… {0}! 틀림없어. 아마도.\"","\"Tomorrow's lunch is... {0}! Guaranteed. Probably.\""),dishT(guess)))+`<p class="note">${E(L("맞으면 건 돈의 두 배. 내일 다시 와서 결과를 듣는다.","Win double if he's right. Come back tomorrow for the verdict."))}</p>`);
  for(const a of Q.stakes)G.act(F(L("{0}원 걸기","Bet {0} won"),a.toLocaleString()),()=>{if((G.P.pay||0)<a){$("cbody").innerHTML=para(L("돈이 모자라다. 예언가가 측은하게 본다.","Not enough money. The prophet looks at you with pity."));return;}
    G.P.pay-=a;s.bet={day:tom,dish:guess,amt:a};s.qday=day();delete s.pending;save();snd("coin");open(n,para(tx(pk(Q.sealed))));G.act(L("내일 봐요","See you tomorrow"),G.closeCard,true);},a===Q.stakes[0]);
  G.act(L("구경만 할게요","Just watching"),G.closeCard);}
function betResolve(n){const s=st(n.id),Q=n.quest,b=s.bet;const real=lunchOn(b.day);const win=real===b.dish;s.bet=null;s.qday=day();
  let html=para(F(L("그날 점심은 {0}. 예언은 {1}.","Lunch that day: {0}. Prophecy: {1}."),dishT(real),dishT(b.dish)),"note");
  if(win){s.wins=(s.wins||0)+1;T(()=>A.pay(b.amt*2));html+=para(tx(pk(Q.win)))+`<p class="note">${E("+"+(b.amt*2).toLocaleString()+L("원"," won"))}</p>`;fpAdd(n,1);
    if(s.wins>=3&&!s.done){s.done=1;const out=give(n,Q.reward,true);html+=para(tx(Q.end))+`<p class="note">${E(out.join(", "))}</p>`;}}
  else{const k=s.losses=(s.losses||0);s.losses++;html+=para(tx(Q.excuses[Math.min(k,Q.excuses.length-1)]));if(k>=Q.excuses.length-1)html+=`<p class="note">${E(L("(핑계가 바닥났다. 처음부터 다시 쓴다.)","(He has run out of excuses. He starts recycling them.)"))}</p>`;if(s.losses>=Q.excuses.length)s.losses=0;}
  save();open(n,html);G.act(L("또 걸어요","Bet again"),()=>betOffer(n),true);G.act(L("그만","Enough"),G.closeCard);}

/* react: 수강신청 반응 속도. 10:00:00이 되는 순간 누른다 */
let RX=null;
function reactCSS(){if($("snpcRxCss"))return;const c=document.createElement("style");c.id="snpcRxCss";c.textContent=`#snpcRx{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(6,12,18,.55)}
#snpcRx .box{width:min(360px,92vw);background:#10202a;border:1px solid #34505c;border-radius:16px;padding:14px;color:#f6efe1;text-align:center}
#snpcRx .clk{font:700 44px ui-monospace,monospace;margin:10px 0;letter-spacing:1px}#snpcRx .clk.go{color:#5ee08a}
#snpcRx button{min-height:56px;width:100%;border:0;border-radius:12px;font-size:20px;font-weight:700;background:#f0b33a;color:#1b1305;cursor:pointer;margin-top:6px}
#snpcRx button.x{background:#26404b;color:#f6efe1;font-size:15px;min-height:40px}#snpcRx .tip{font-size:13px;color:#a9b8b4;min-height:2.6em}
.snq{margin:.35em 0}`;document.head.appendChild(c);}
function reactOpen(n){G.closeCard();reactCSS();const Q=n.quest;let sp0=1;try{sp0=G.speed||1;G.setSpeed(0);}catch(_){}
  const ov=document.createElement("div");ov.id="snpcRx";ov.innerHTML=`<div class="box" role="dialog"><b>${E(tx(Q.title))}</b><div class="clk" id="snpcClk">09:59:57.00</div><div class="tip" id="snpcTip">${E(tx(Q.how))}</div><button type="button" id="snpcGo">${E(L("신청","Register"))}</button><button type="button" class="x" id="snpcX">${E(L("닫기","Close"))}</button></div>`;
  document.body.appendChild(ov);const t0=performance.now()+1200+rr()*2600;RX={n,ov,t0,done:false,sp0,raf:0};
  const kb=e=>{if(!RX)return;e.stopPropagation();if(e.type==="keydown"&&(e.key===" "||e.key==="Enter")){e.preventDefault();press();}if(e.key==="Escape")close();};
  for(const t of ["keydown","keyup","keypress"])window.addEventListener(t,kb,true);RX.kb=kb;
  const tick=()=>{if(!RX||RX.done)return;const now=performance.now(),left=RX.t0-now;const el=$("snpcClk");
    if(left>0){const sec=59-Math.floor(left/1000);const cs=99-Math.floor((left%1000)/10);el.textContent=`09:59:${String(Math.max(0,sec)).padStart(2,"0")}.${String(Math.max(0,cs)).padStart(2,"0")}`;}
    else{el.textContent="10:00:00.00";el.classList.add("go");}RX.raf=requestAnimationFrame(tick);};tick();
  $("snpcGo").onclick=press;$("snpcGo").onpointerdown=e=>{e.preventDefault();press();};$("snpcX").onclick=close;
  function close(){if(!RX)return;cancelAnimationFrame(RX.raf);for(const t of ["keydown","keyup","keypress"])window.removeEventListener(t,RX.kb,true);RX.ov.remove();try{G.setSpeed(RX.sp0||1);}catch(_){}const nn=RX.n;RX=null;}
  RX.close=close;}
function press(at){if(!RX||RX.done)return;const n=RX.n,Q=n.quest,s=st(n.id);const now=at!=null?at:performance.now();const ms=Math.round(now-RX.t0);RX.done=true;
  const tip=$("snpcTip");let msg;
  if(ms<0){msg=tx(pk(Q.early));}
  else{const first=!s.done;s.best=s.best==null?ms:Math.min(s.best,ms);
    T(()=>Scores.report("snpc.sugang",ms,{better:"low",unit:"ms",name:L("수강신청 반응","Course sign-up reflex")}));
    msg=(ms+" ms. ")+tx(pk(ms<200?Q.fast:ms<400?Q.ok:Q.slow));
    if(s.qday!==day()){const out=ms<=(Q.goal||300)?(()=>{const f=!s.done;s.done++;s.qday=day();fpAdd(n,2);return give(n,f?Q.reward:Q.daily,f);})():[];if(out.length)msg+=" "+out.join(", ");if(ms<=(Q.goal||300)&&first)msg+=" "+tx(Q.end);}
    save();}
  if(tip)tip.textContent=msg;const g=$("snpcGo");if(g){g.textContent=L("다시","Again");g.onpointerdown=null;g.onclick=()=>{RX.close();reactOpen(n);};}
  try{window.MiniGames&&window.MiniGames.rateRow&&window.MiniGames.rateRow("snpc_sugang","⏱️ "+tx(Q.title),RX.ov.querySelector(".box"));}catch(_){}
  return ms;}

/* 특별 버튼(extras): kind별 짧은 놀이 */
function extra(n,ex){const s=st(n.id);const k=ex.kind;let html="";
  if(k==="lines"){html=para(tx(pk(ex.lines)));}
  else if(k==="shuttle"){html=shuttleLine(n,ex);}
  else if(k==="story"){html=storyLine(n,ex);}
  else if(k==="quack"){const q=pk(ex.quacks);html=`<p class="snq"><b>${E(tx(q.duck))}</b></p>`+para("→ "+tx(q.t));}
  $("cbody").innerHTML=html;try{const r=RT[n.id];if(r)r.hop=1;}catch(_){}}
function shuttleLine(n,ex){const P=G.P;const stops=T(()=>G.SH.STOPS,[]);let best=null;for(const s of stops){const d=Math.hypot(s.c[0]-P.x,s.c[1]-P.z);if(!best||d<best[0])best=[d,s];}
  if(!best)return para(L("셔틀이 오늘은 쉬나 보네.","Looks like the shuttle took the day off."));
  const nb=T(()=>Shuttle.nextBus(best[1].id),null);
  if(!nb||nb.min==null)return para(tx(pk(ex.none)));
  const m=Math.round(nb.min);const lnK=nb.lineName||L("셔틀","shuttle");const nm=EN()?T(()=>I18N.t(best[1].name),best[1].name):best[1].name;const ln=nb.lineName?(EN()?T(()=>I18N.t(nb.lineName),nb.lineName):nb.lineName):"";
  return para(F(L("\"{0} 정류장, {1}. {2}분 뒤야. 기사 양반 오늘 컨디션 보니 {2}분 하고 십 초.\"","\"{0} stop, {1}. {2} minutes. And judging by the driver's mood today, {2} minutes and ten seconds.\""),nm,ln||lnK,m))+para(tx(pk(ex.after)));}
function storyLine(n,ex){const s=st(n.id);const F=T(()=>SNUFacts.MORE,[])||[];if(!F.length)return para(L("…기억이 안 나네. 학번도 기억이 안 나.","...Can't remember. Can't remember my student number either."));
  s.story=(s.story||0)+1;const f=F[(s.story*7+day())%F.length];save();
  let html=para(tx(pk(ex.open)))+`<p class="snq">${E((x=>EN()?T(()=>I18N.t(x),x):x)(f.x||f.a||""))}</p>`+para(tx(pk(ex.close)));
  const need=ex.need||5;if(s.story===need&&n.quest&&n.quest.kind==="story"&&!s.done){s.done=1;s.qday=day();fpAdd(n,2);const out=give(n,n.quest.reward,true);html+=para(tx(n.quest.end))+`<p class="note">${E(out.join(", "))}</p>`;}
  else if(n.quest&&n.quest.kind==="story"&&!s.done)html+=`<p class="note">${E(F(L("들은 이야기 {0}/{1}","Stories heard {0}/{1}"),s.story,need))}</p>`;
  return html;}

/* ───────── 수첩 ───────── */
function hauntText(n){const H=n.haunts.map(h=>{const p=place(h.at);const nm=p?(EN()?T(()=>I18N.t(p.label),p.label):p.label):h.at;const t=h.h?` ${h.h[0]}${L("시","h")}~${h.h[1]>24?h.h[1]-24:h.h[1]}${L("시","h")}`:"";const w=h.wx==="rain"?L(" (비 오는 날)"," (rainy days)"):"";const d=h.days?L(" 평일"," weekdays"):"";return nm+t+(h.days&&h.days.length===5?d:"")+w;});return H.join(", ");}
function notebook(){if(!D)return;const rows=D.npcs.map(n=>{const s=st(n.id);if(!s.met){return `<div class="doc" style="opacity:.75">❔ <b>???</b><br><small>${E(s.heard?tx(n.hint):L("아직 들은 소문이 없다. ","No rumors yet. ")+tx(n.hint).slice(0,EN()?28:14)+"…")}</small></div>`;}
  return `<div class="doc">${n.emoji} <b>${E(tx(n.name))}</b> <small>${hearts(n.id)} ${E(LVN()[lvOf(n.id)])}</small><br><small>📍 ${E(hauntText(n))}</small>${s.keep&&n.quest&&n.quest.reward&&n.quest.reward.keep?`<br><small>🎁 ${E(tx(n.quest.reward.keep.n))}: ${E(tx(n.quest.reward.keep.d))}</small>`:""}${S.q&&S.q.id===n.id?`<br><small>❗ ${E(tx(n.quest.steps[Math.min(S.q.i,n.quest.steps.length-1)].label))}</small>`:""}</div>`;}).join("");
  const met=D.npcs.filter(n=>st(n.id).met).length;
  G.cardOpen(L("⭐ 특수 인물 수첩","⭐ Odd Folks Notebook"),F(L("만난 사람 {0}/{1}","Met {0}/{1}"),met,D.npcs.length),`<p class="note">${E(L("캠퍼스에는 정해진 때에만 나타나는 별난 사람들이 있다. 머리 위 ⭐를 찾아보자.","Some odd folks only show up at certain times. Look for the ⭐ over their heads."))}</p><div class="roles">${rows}</div>`);
  G.act(L("닫기","Close"),G.closeCard,true);}

/* ───────── 매 프레임 ───────── */
let tickT=0,qT=0;
function frame(){if(!ready)return;const now=performance.now();const P=G.P;
  for(const id in RT){const r=RT[id];if(!r.obj.visible)continue;r.emo.position.y=3.25+Math.sin(now/300+id.length)*0.12;const n=byId(id);const an=n.anim||"bob";
    if(an==="spin")r.emo.material.rotation=Math.sin(now/500)*0.6;else if(an==="shake")r.emo.material.rotation=Math.sin(now/60)*0.25*(Math.sin(now/900)>0.6?1:0);
    if(r.hop>0){r.hop=Math.max(0,r.hop-0.04);r.body.position.y=Math.sin(r.hop*Math.PI)*0.35;}
    if(r.bub&&now>r.bubEnd){r.obj.remove(r.bub);try{r.bub.material.map.dispose();r.bub.material.dispose();}catch(_){}r.bub=null;}}
  if(now-tickT<500)return;tickT=now;
  for(const n of D.npcs){const h=R.started?hauntNow(n):null;let r=RT[n.id];
    if(!h){if(r)r.obj.visible=false;continue;}
    if(!r){const p=place(h.at);if(!p||Math.hypot(P.x-p.c[0],P.z-p.c[1])>SHOW+60)continue;r=RT[n.id]=build(n);}
    if(r.at!==h.at||(h.at.startsWith("cat:")&&now-(r.catT||0)>4000)){const c=spot(h);if(!c){r.obj.visible=false;continue;}r.c=c;r.at=h.at;r.catT=now;}
    const d=Math.hypot(P.x-r.c[0],P.z-r.c[1]);const vis=d<SHOW&&!P.inside;r.obj.visible=vis;if(!vis)continue;
    // Steps and terraces can finish after the NPC appears. Refresh at
    // the existing half-second visibility check, leaving the pose alone.
    const [x,z]=r.c;
    r.obj.position.set(x,G.standingHeight?.(x,z)??G.hAt(x,z),z);
    upgradeBody(n,r,now);
    r.obj.rotation.y=Math.atan2(P.x-r.c[0],P.z-r.c[1]);
    if(d<32&&d>NEAR&&now>r.nextCall&&$("card").hidden){r.nextCall=now+40000+rr()*20000;const rl=rr()<0.4?reactLine(n):null;bubble(r,rl||tx(pk(n.calls)));}}
  if(now-qT>900){qT=now;try{questTick();}catch(e){console.warn("SNPC quest",e);}}}
function nearest(){let best=null;for(const id in RT){const r=RT[id];if(!r.obj.visible||!r.c)continue;const d=Math.hypot(G.P.x-r.c[0],G.P.z-r.c[1]);if(d<NEAR&&(!best||d<best[0]))best=[d,id];}return best?byId(best[1]):null;}

/* ───────── 붙이기 ───────── */
function navProvider(){const q=S.q;if(!q)return [];const n=byId(q.id);if(!n||!n.quest)return [];const Q=n.quest;
  if(q.i<Q.steps.length){const sp=Q.steps[q.i];if(sp.at==="ride")return [];let c=null;if(Q.npcGoes){const r=RT[n.id];c=r&&r.c;if(!c){const p=place(sp.at);c=p&&p.c;}}else{const p=place(sp.at);c=p&&p.c;}
    return c?[{id:"snpc:"+n.id+":"+q.i,title:"⭐ "+tx(sp.label),sub:tx(n.name),kind:"side",x:c[0],z:c[1]}]:[];}
  const r=RT[n.id];const h=hauntNow(n);if(!h)return [];const c=r&&r.c||(place(h.at)||{}).c;return c?[{id:"snpc:"+n.id+":back",title:"⭐ "+F(L("{0}에게 돌아가기","Back to {0}"),tx(n.name)),kind:"side",x:c[0],z:c[1]}]:[];}
function boot(){X=window.RPGX;G=window.__g;if(!X||!G||!window.THREE||!window.RPG||!RPG._||!G.NODES||!G.NODES.length||!G.BYDONG||!X._story){setTimeout(boot,250);return;}
  A=RPG._;R=window.__rpg||A.R;
  fetch("special-npcs.json",{cache:"no-cache"}).then(r=>r.json()).then(j=>{D=j;try{window.I18N&&I18N.data&&I18N.data(j);}catch(_){}
    const bi=X.interact,bh=X.hint,bf=X.frame;
    X.interact=(...a)=>{if(R.started&&!G.P.inside&&!G.P.riding&&$("card").hidden&&!RX){const n=nearest();if(n){talk(n);return true;}}return bi?bi(...a):undefined;};
    X.hint=(h,...a)=>{if(R.started&&!G.P.inside&&!G.P.riding){const n=nearest();if(n)return `<kbd>E</kbd> ⭐ ${E(tx(n.name))}: ${E(tx(n.hintE||n.tag))}`;}return bh?bh(h,...a):undefined;};
    X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("SNPC frame",e);}return r;};
    try{window.QuestNav&&QuestNav.register(navProvider,"special-npcs");}catch(_){}
    try{window.RPGSave&&RPGSave.register("snpc",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S0(),o);save();}}});}catch(_){}
    (function hub(k){if(window.FunHub&&FunHub.add){FunHub.add("snpc",{label:L("⭐ 특수 인물 수첩","⭐ Odd Folks Notebook"),sub:L("캠퍼스의 별난 사람들","Campus characters"),fn:notebook});return;}if(k<40)setTimeout(()=>hub(k+1),1500);})(0);
    ready=true;console.log("[SpecialNPC]",D.npcs.length);
  }).catch(e=>console.warn("SNPC load",e));}
window.SpecialNPC={get S(){return S;},get D(){return D;},get RT(){return RT;},list:()=>D?D.npcs.map(n=>n.id):[],talk,open:notebook,notebook,place,hauntNow:id=>hauntNow(byId(id)),frame,press,
  // 카메라가 멀리 있어도 대화 안내가 가리키는 인물은 그리도록 같은 판정을 내준다.
  get talkTarget(){const n=nearest();return n?RT[n.id].obj:null;},
  active:id=>{const r=RT[id];return !!(r&&r.obj.visible);},lvOf,st,_t:{arrive,setLv:(id,l)=>{st(id).fp=LV[l];save();},questTick,betResolve,lunchOn,reset:()=>{S=S0();save();}}};
boot();
})();

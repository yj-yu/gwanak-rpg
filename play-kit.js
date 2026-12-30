/* 놀이 공용 도구 (play-kit.js) — window.PlayKit
   낚시, 텃밭, 합주, 체육대회, 라디오 같은 '깊이 있는 놀이' 모듈이 같이 쓰는 작은 도구 묶음. 혼자서는 화면에 아무것도 만들지 않는다.
   - L(ko,en,...값): I18N.L 짝을 등록하고 {s}, {#} 자리를 값으로 채운 한국어를 돌려준다(영어판은 화면 번역기가 틀로 바꾼다).
   - store(name,fresh): localStorage gwanak-<name>-v1 + RPGSave.register(name) 저장. 돌려주는 객체의 .S가 상태, .save()가 저장.
   - cap(kind,def): Balance 하루 상한 종류를 더한다. grant(kind,target,{xp,money,rep,why}): Balance가 있으면 그쪽, 없으면 그대로.
   - score(kind,value,{better,unit}): 랭킹 고리. window.Scores.report가 있으면 부르고, 없으면 'gwanak:score' 이벤트를 보낸다.
   - item(id,def,n): 가방 아이템(RPGX._.ITEMS 등록 후 give). def.material이 있고 window.Items가 있으면 제작 재료로도 넣는다.
   - spot(test,fn,hint): E 상호작용과 힌트 고리 하나에 모아 단다(모듈마다 RPGX 체인을 늘리지 않게).
   - entry(id,{icon,label,sub,fn,badge}): 놀거리 묶음(FunHub)과 HUD 더보기에 입구 하나.
   - keys(fn): 카드가 열려 있는 동안만 키 입력을 받는다(미니게임용). 돌려준 함수를 부르면 해제.
   - sign(x,z,lines,opt): 양면 표지판(350m 밖 숨김). */
(function(){
"use strict";
if(window.PlayKit)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
function L(ko,en,...a){try{if(window.I18N&&I18N.L)I18N.L(ko,en);}catch(_){}if(!a.length)return ko;let i=0;return ko.replace(/\{[s#]\}/g,()=>{const v=a[i++];return v==null?"":String(v);});}
const G=()=>window.__g,R=()=>window.__rpg,X=()=>window.RPGX;
const day=()=>T(()=>G().dayIdx(),0),hour=()=>T(()=>G().hourOf(),12);
/* 게임 날짜(2026-03-02 시작)의 계절 */
function season(){const m=new Date(2026,2,2+day()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}
const SEASON_KO={spring:L("봄","Spring"),summer:L("여름","Summer"),autumn:L("가을","Autumn"),winter:L("겨울","Winter")};
const rain=()=>T(()=>!!G().RAIN.visible,false);
const won=n=>Math.round(n).toLocaleString("ko-KR")+L("원"," won");
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const toast=t=>{try{G().toast(t);}catch(_){}};
const card=(t,s,h)=>G().cardOpen(t,s,h);
const act=(l,f,p)=>G().act(l,f,p);
function near(x,z,r){const P=T(()=>G().P,null);return !!P&&!P.inside&&Math.hypot(P.x-x,P.z-z)<r;}

/* ── 저장 ── */
const STORES={};
function store(name,fresh){const KEY="gwanak-"+name+"-v1";const o={S:fresh(),save(){try{localStorage.setItem(KEY,JSON.stringify(o.S));}catch(_){}}};
  try{const v=JSON.parse(localStorage.getItem(KEY)||"null");if(v&&v.v===o.S.v)o.S=Object.assign(fresh(),v);}catch(_){}
  STORES[name]={o,fresh};regSaves();return o;}
let saveTry=0;
function regSaves(){if(!(window.RPGSave&&RPGSave.register)){if(saveTry++<120)setTimeout(regSaves,500);return;}
  for(const [name,{o,fresh}] of Object.entries(STORES)){if(STORES[name].reg)continue;STORES[name].reg=1;
    try{RPGSave.register(name,{collect:()=>JSON.parse(JSON.stringify(o.S)),apply:v=>{if(v&&v.v===o.S.v){o.S=Object.assign(fresh(),v);o.save();}}});}catch(_){}}}

/* ── 보상 ── */
const CAPQ={};
function cap(kind,def){CAPQ[kind]=def;try{const C=window.Balance&&Balance.caps;if(C&&!C[kind])C[kind]=def;}catch(_){}}
setInterval(()=>{try{const C=window.Balance&&Balance.caps;if(C)for(const k in CAPQ)if(!C[k])C[k]=CAPQ[k];}catch(_){}},3000);
function grant(kind,target,o){o=o||{};const g=G();let got=null;
  try{if(window.Balance&&Balance.grant){if(CAPQ[kind]&&!Balance.caps[kind])Balance.caps[kind]=CAPQ[kind];got=Balance.grant(kind,target,o);}}catch(_){}
  if(!got){got={};if(o.money&&g){g.P.pay+=o.money;got.money=o.money;}if(o.xp){try{RPG._.xp(o.xp,o.why||"");got.xp=o.xp;}catch(_){}}if(o.rep&&g){g.P.rep=(g.P.rep||0)+o.rep;got.rep=o.rep;}}
  return {xp:got.xp||0,money:got.money||0,rep:got.rep||0,askMoney:o.money||0,askXp:o.xp||0};}
function gotTxt(r){const a=[];if(r.money)a.push("+"+won(r.money));if(r.xp)a.push("+"+r.xp+" XP");if(r.rep)a.push(L("인맥 +{#}","Network +{#}",r.rep));return a.join(", ");}
/* score(kind,value,{better:'high'|'low',unit}): 랭킹 공통 API. 없으면 'gwanak:score' 이벤트 */
function score(kind,value,o){o=Object.assign({better:"high"},o||{});const d=Object.assign({kind,value},o);
  try{if(window.Scores&&typeof Scores.report==="function"){Scores.report(kind,value,o);return d;}}catch(_){}
  try{window.dispatchEvent(new CustomEvent("gwanak:score",{detail:d}));}catch(_){}return d;}
function item(id,def,n){n=n||1;let ok=false;
  try{const XX=X();if(XX&&XX._&&XX._.ITEMS){if(!XX._.ITEMS[id])XX._.ITEMS[id]=def;for(let i=0;i<n;i++)XX._.give(id,true);ok=true;}}catch(_){}
  try{if(def&&def.material&&window.Items){const I=window.Items;(I.give||I.add||function(){}).call(I,def.material,n);}}catch(_){}
  return ok;}
function hasItem(id){return T(()=>X()._.W.bag.filter(b=>b===id).length,0);}
function takeItem(id,n){n=n||1;const bag=T(()=>X()._.W.bag,null);if(!bag||bag.filter(b=>b===id).length<n)return false;for(let i=0;i<n;i++)bag.splice(bag.indexOf(id),1);return true;}

/* ── E 상호작용 ── */
const SPOTS=[];let hooked=false;
function spot(test,fn,hint){SPOTS.push({test,fn,hint});hook();}
function hook(){if(hooked)return;const XX=X();if(!XX){setTimeout(hook,400);return;}hooked=true;
  const bi=XX.interact,bh=XX.hint;
  XX.interact=(...a)=>{const c=$("card");if(!c||c.hidden){for(const s of SPOTS){if(T(()=>R().started,false)&&T(s.test,false)){try{s.fn();}catch(e){console.warn("PlayKit spot",e);}return true;}}}return bi?bi(...a):undefined;};
  XX.hint=(h,...a)=>{for(const s of SPOTS){if(T(()=>R().started,false)&&T(s.test,false))return `<kbd>E</kbd> `+E(typeof s.hint==="function"?s.hint():s.hint);}return bh?bh(h,...a):undefined;};}

/* ── 입구 ── */
function entry(id,o){let n=0;(function w(){let a=false,b=false;
  try{if(window.FunHub&&FunHub.add){FunHub.add(id,{label:o.icon+" "+o.label,sub:o.sub,fn:o.fn,badge:o.badge});a=true;}}catch(_){}
  try{if(window.HUD&&HUD.register){HUD.register("pk-"+id,{icon:o.icon,name:o.label,fn:o.fn,title:o.sub});b=true;}}catch(_){}
  if((!a||!b)&&n++<40)setTimeout(w,1500);})();}

/* ── 미니게임 키 ── */
function keys(fn){const h=e=>{const c=$("card");if(!c||c.hidden){off();return;}const r=fn(e);if(r===true){e.preventDefault();e.stopPropagation();}};
  const off=()=>{removeEventListener("keydown",h,true);};addEventListener("keydown",h,true);return off;}

/* ── 표지판 ── */
const SIGNS=[];
let signBox,wood;
function sign(x,z,lines,opt){opt=opt||{};const TH=window.THREE,g=G();if(!TH||!g||!g.scene)return null;
  const c=document.createElement("canvas");c.width=256;c.height=128;const k=c.getContext("2d");k.fillStyle=opt.bg||"#2f5d2a";k.fillRect(0,0,256,128);k.fillStyle=opt.fg||"#f6f1e2";
  k.textAlign="center";k.font="bold 34px sans-serif";k.fillText(lines[0]||"",128,52,240);k.font="20px sans-serif";k.fillText(lines[1]||"",128,92,240);
  const tex=new TH.CanvasTexture(c);tex.colorSpace=TH.SRGBColorSpace||tex.colorSpace;
  const grp=new TH.Group();
  if(!signBox){
    signBox=new TH.BoxGeometry();
    const {normal,uv}=signBox.attributes;
    for(let i=0;i<normal.count;i++)if(!normal.getZ(i))uv.setXY(i,0,0);
    wood=new TH.MeshLambertMaterial({color:0x5a3d22});
  }
  const post=new TH.Mesh(signBox,wood);post.scale.set(.12,1.43,.12);post.position.y=.715;
  const face=new TH.Mesh(signBox,new TH.MeshBasicMaterial({map:tex}));face.scale.set(1.3,.65,.06);face.position.y=1.75;
  grp.add(post,face);grp.position.set(x,T(()=>g.hAt(x,z),0),z);grp.rotation.y=opt.ry||0;grp.name="pk-sign";g.scene.add(grp);SIGNS.push(grp);return grp;}
setInterval(()=>{const g=G();if(!g||!g.P)return;for(const s of SIGNS)s.visible=Math.hypot(s.position.x-g.P.x,s.position.z-g.P.z)<350;},1000);

function ready(fn){(function w(){const g=G();if(g&&g.P&&g.NODES&&g.scene&&R()&&X()){try{fn(g);}catch(e){console.warn("PlayKit ready",e);}return;}setTimeout(w,500);})();}

window.PlayKit={L,E,T,G,R,X,day,hour,season,SEASON_KO,rain,won,snd,toast,card,act,near,store,cap,grant,gotTxt,score,item,hasItem,takeItem,spot,entry,keys,sign,ready,_spots:SPOTS};
})();

// 특수 인물 자료 검사 (Node만): node tests/snpcnode.js
// 출몰 자리가 지도에 있는지, 대사 단계와 부탁 흐름이 끝까지 이어지는지, 보상이 올바른지, 모든 글에 영어 짝이 있는지, 가운뎃점이 없는지.
"use strict";
const fs=require("fs"),path=require("path");const ROOT=path.resolve(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(ROOT,f),"utf8");
const D=JSON.parse(rd("special-npcs.json"));const C=JSON.parse(rd("campus.json"));
const html=rd("index.html"),jq=rd("jobquests.js");
const STOPS=[...html.slice(html.indexOf("const STOP_DEF=")).slice(0,3000).matchAll(/\["([a-z0-9]+)","/g)].map(m=>m[1]);
const JQ=new Set([...((jq.match(/const KEYS=\[([^\]]*)\]/)||[])[1]||"").matchAll(/"(\w+)"/g)].map(m=>m[1]).concat([...jq.matchAll(/^ (\w+):\(\)=>/mg)].map(m=>m[1])));
// The KO-OP update retired cosmetics.js. Preserve the historical identifiers
// that were present in its last catalog (29c0f676) without granting old outfits.
const legacyCos={"menu":"tray","seat":"bookpile","sugang":"ledshoe","duck":"duckpack","barefoot":"hikeboot","lost":"pdumbrella","mc":"mic","catclub":"trcat","eraser":"magnifier"};
const CATS=["치즈","까망","삼색이"];
let fail=0;const bad=(id,m)=>{fail++;console.log("FAIL",id,m);};
function atOK(at){const i=at.indexOf(":"),k=at.slice(0,i),v=at.slice(i+1);
  if(at==="ride")return true;
  if(k==="b")return C.b.some(b=>b.d===v||(b.al||[]).includes(v));
  if(k==="poi")return C.poi.some(p=>p.n&&new RegExp(v).test(p.n));
  if(k==="a")return C.a.some(a=>a.n===v);
  if(k==="jq")return JQ.has(v);
  if(k==="stop")return STOPS.includes(v);
  if(k==="cat")return CATS.includes(v);return false;}
function pairs(o,id,p){ // {n,en} 짝 검사, 가운뎃점 검사
  if(typeof o==="string"){if(/·/.test(o))bad(id,"가운뎃점 "+p);return;}
  if(Array.isArray(o)){o.forEach((x,j)=>pairs(x,id,p+"["+j+"]"));return;}
  if(o&&typeof o==="object"){if(typeof o.n==="string"&&/[가-힣]/.test(o.n)&&!(typeof o.en==="string"&&o.en&&!/[가-힣]/.test(o.en)))bad(id,"영어 짝 없음 "+p+" "+o.n.slice(0,30));
    for(const k in o){if(k==="at")continue;pairs(o[k],id,p+"."+k);}}}
const ids=new Set();const T=x=>x&&typeof x.n==="string"&&typeof x.en==="string";
for(const n of D.npcs){const id=n.id;if(ids.has(id))bad(id,"id 중복");ids.add(id);
  if(!T(n.name)||!T(n.hint)||!T(n.intro)||!T(n.tag))bad(id,"name/hint/intro/tag");
  if(!n.emoji)bad(id,"emoji");if(!n.look||!n.look.kind)bad(id,"look");
  if(!n.haunts||!n.haunts.length)bad(id,"haunts 없음");for(const h of n.haunts||[]){if(!atOK(h.at))bad(id,"지도에 없는 자리 "+h.at);if(h.h&&!(h.h[0]<h.h[1]))bad(id,"시간 "+h.h);}
  // The three portrait NPCs reuse one greeting at all four levels (see talk()).
  const levels=["seopyeong","shasoon","seopyeong_handsome"].includes(id)?1:4;
  if(!Array.isArray(n.greet)||n.greet.length!==levels||n.greet.some(g=>!Array.isArray(g)||!g.length||!g.every(T)))bad(id,"인사 단계나 번역 누락");
  if(!n.calls||!n.calls.length)bad(id,"calls");
  for(const k in n.react||{})if(!/^(rain|night|dawn|exam|weekend|festival|role:\w+)$/.test(k))bad(id,"react 키 "+k);
  if(n.gift&&!(n.gift.cost>0&&n.gift.cost<=5000&&T(n.gift.label)&&n.gift.thanks.length))bad(id,"gift");
  for(const ex of n.extras||[]){if(!["lines","shuttle","story","quack"].includes(ex.kind))bad(id,"extra kind "+ex.kind);if(!T(ex.label))bad(id,"extra label");}
  const Q=n.quest;if(Q){const k=Q.kind;if(!["visit","pick","bet","react","ride","story"].includes(k))bad(id,"quest kind "+k);
    if(!T(Q.offer)||!T(Q.end))bad(id,"quest offer/end");
    if(k==="visit"||k==="ride"){if(!Q.steps||!Q.steps.length)bad(id,"steps");for(const s of Q.steps||[]){if(!atOK(s.at))bad(id,"step 자리 "+s.at);if(!T(s.label)||!T(s.arrive))bad(id,"step label/arrive");}if(!T(Q.start))bad(id,"start");}
    if(k==="pick"){if(!Q.rounds||Q.rounds.length<(Q.per||3))bad(id,"rounds");for(const r of Q.rounds||[]){if(!r.opts.some(o=>o.ok))bad(id,"정답 없는 판 "+r.q.n.slice(0,20));if(!r.opts.every(o=>T(o.t)&&T(o.say)))bad(id,"opt");}if(!T(Q.fail))bad(id,"fail");}
    if(k==="bet"&&!(Q.stakes&&Q.excuses&&Q.excuses.length>=3&&Q.win&&Q.chant&&Q.sealed))bad(id,"bet");
    if(k==="react"&&!(T(Q.title)&&T(Q.how)&&Q.early&&Q.fast&&Q.ok&&Q.slow))bad(id,"react");
    if(k==="story"&&!(n.extras||[]).some(e=>e.kind==="story"))bad(id,"story extra 없음");
    const rw=Q.reward;if(!rw)bad(id,"reward 없음");else{if(!(rw.xp>0&&rw.xp<=400))bad(id,"xp");if(rw.pay&&!(rw.pay>0&&rw.pay<=30000))bad(id,"pay");if(rw.cos!==legacyCos[id])bad(id,"이전 꾸미기 연결이 바뀜");if(rw.title&&!T(rw.title))bad(id,"title");if(rw.keep&&!(T(rw.keep.n)&&T(rw.keep.d)))bad(id,"keep");}
    if(Q.daily&&!(Q.daily.xp<=80&&(Q.daily.pay||0)<=5000))bad(id,"daily 너무 큼");}
  pairs(n,id,"");}
for(const id in legacyCos)if(!D.npcs.some(n=>n.id===id&&n.quest?.reward?.cos===legacyCos[id]))bad(id,"기존 부탁 보상 누락");
for(const n of D.npcs)for(const o in n.about||{})if(!ids.has(o))bad(n.id,"about 없는 인물 "+o);
console.log(D.npcs.length+"명, "+(fail?fail+"개 실패":"모두 통과"));process.exit(fail?1:0);

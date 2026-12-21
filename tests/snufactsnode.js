// 관악 실화 팩(legends/snufacts-*.json)과 관악 상식 더하기(snu-facts.js) 빠른 검사. 브라우저 없이 node만.
// 실행: node tests/snufactsnode.js   (p14node.js와 같은 방식: 장소가 실제 캠퍼스 자료에 있는지, 영어 사전, legends.js로 단계 진행)
const fs=require('fs'),path=require('path');const R=path.resolve(__dirname,'..');
const res=[];const ok=(n,c,i='')=>res.push([c?'PASS':'FAIL',n,i]);
const idx=JSON.parse(fs.readFileSync(R+'/legends/index.json','utf8'));
const FILES=idx.packs.filter(f=>/^snufacts-/.test(f));
ok('index.json에 실화 팩 '+FILES.length+'개',FILES.length>=1&&FILES.every(f=>fs.existsSync(R+'/legends/'+f)));
const packs=FILES.map(f=>JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8')));
// 다른 팩과 id가 겹치지 않는지
const others=idx.packs.filter(f=>!/^snufacts-/.test(f)).map(f=>JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8')));
const oid=new Set();for(const p of others)for(const k of ['legends','events','eggs','apparitions'])for(const x of (p[k]||[]))oid.add(x.id);
const oitem=new Set();for(const p of others)for(const k in (p.items||{}))oitem.add(k);
const obadge=new Set(JSON.stringify(others).match(/"badge":\["[^"]+"/g)||[]);
const dup=[];for(const p of packs){if(others.some(o=>o.id===p.id))dup.push('pack '+p.id);for(const k of ['legends','events','eggs','apparitions'])for(const x of (p[k]||[]))if(oid.has(x.id))dup.push(x.id);
  for(const k in (p.items||{}))if(oitem.has(k))dup.push('item '+k);for(const b of (JSON.stringify(p).match(/"badge":\["[^"]+"/g)||[]))if(obadge.has(b))dup.push(b);}
ok('id, 아이템, 배지가 다른 팩과 겹치지 않음',dup.length===0,dup.join(','));
const C=JSON.parse(fs.readFileSync(R+'/campus.json','utf8'));
const dongs=new Set(C.b.map(b=>b.d).filter(Boolean)),areas=new Set(C.a.map(a=>a.n)),pois=C.poi.map(p=>p.n||''),names=C.b.map(b=>b.n||'');
const HIKE=['entry','dulle','yaksu','jaun','pagoda','camp','top'],KEYS=['LIB','SU','ADMIN','GATE','BUDLE','JAHA'];
const good=a=>a.dong?dongs.has(a.dong):a.area?areas.has(a.area):a.hike?HIKE.includes(a.hike):a.key?KEYS.includes(a.key):a.poi?pois.some(n=>new RegExp(a.poi).test(n)):a.name?names.some(n=>new RegExp(a.name).test(n)):!!a.rpg;
const bad=[];const itemIds=new Set(['seat','americano','kimbap','choco','energy']);for(const p of packs)for(const k in (p.items||{}))itemIds.add(k);
for(const p of packs){for(const l of p.legends){l.steps.forEach((s,i)=>{if(!good(s.at))bad.push(l.id+'#'+i);for(const c of (s.choices||[]))if(c.fx&&c.fx.item&&!itemIds.has(c.fx.item))bad.push('item '+c.fx.item);if(s.fx&&s.fx.item&&!itemIds.has(s.fx.item))bad.push('item '+s.fx.item);});}
  for(const k of ['eggs','apparitions'])for(const g of (p[k]||[]))if(!good(g.at))bad.push(g.id);}
ok('장소와 아이템이 모두 실제로 있음',bad.length===0,bad.join(','));
const txt=JSON.stringify(packs)+fs.readFileSync(R+'/snu-facts.js','utf8');ok('가운뎃점 없음',txt.indexOf('·')<0);
ok('출처(src)가 모든 전설에',packs.every(p=>p.legends.every(l=>l.src&&l.src.length>10)));
global.window={};eval(fs.readFileSync(R+'/i18n-en.js','utf8'));const EN=Object.assign({},window.I18N_EN);const miss=[];
// 손으로 쓴 사전(i18n-en-2.js)과 팩의 en 필드도 영어로 센다(i18n.js의 pairsOf와 같은 규칙)
{const ctx={window:{}};ctx.I18N={add:o=>Object.assign(EN,o)};new Function('I18N','window',fs.readFileSync(R+'/i18n-en-2.js','utf8'))(ctx.I18N,ctx.window);}
{const pairs=(ko,en)=>{if(typeof ko==='string'&&typeof en==='string'){EN[ko]=en;return;}if(Array.isArray(ko)&&Array.isArray(en)){for(let i=0;i<ko.length&&i<en.length;i++)pairs(ko[i],en[i]);return;}if(ko&&en&&typeof ko==='object'&&typeof en==='object')for(const k in en)pairs(ko[k],en[k]);};
 const col=o=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(col);return;}const en=o.en;if(typeof en==='string'){const m=typeof o.n==='string'?o.n:typeof o.name==='string'?o.name:null;if(m)EN[m]=en;}else if(en&&typeof en==='object'&&!Array.isArray(en))pairs(o,en);for(const k in o)if(k!=='en')col(o[k]);};col(packs);}
const walkSkip=new Set(['en']);
const walk=(o,k)=>{if(typeof o==='string'){if(/[가-힣]/.test(o)&&['name','title','txt','label','teaser','lore','src','about','memo','t','n','d','toast','b','hint'].includes(k)&&!EN[o])miss.push(o.slice(0,30));}else if(Array.isArray(o))o.forEach(x=>walk(x,k==='lines'?'txt':k==='badge'?'t':k));else if(o&&typeof o==='object')for(const kk in o)if(kk!=='at'&&kk!=='when'&&!walkSkip.has(kk))walk(o[kk],kk);};
walk(packs,'');
// 관악 상식 문제
const fake={FACTS:[{id:'f_motto',q:'교훈 \'VERITAS LUX MEA\'의 뜻은?',a:'진리는 나의 빛',w:['a','b'],x:'x'}]};
global.window={RPGLife:fake};global.setInterval=()=>0;global.clearInterval=()=>{};eval(fs.readFileSync(R+'/snu-facts.js','utf8'));
const MORE=window.SNUFacts.MORE;for(const f of MORE)for(const s of [f.q,f.a,...f.w,f.x])if(!EN[s])miss.push(s.slice(0,30));
ok('영어 번역 빠짐 없음',miss.length===0,miss.slice(0,5).join(' | '));
ok('상식 문제 '+MORE.length+'개가 퀴즈에 들어감',fake.FACTS.length===1+MORE.length&&MORE.every(f=>f.w.length===2&&!f.w.includes(f.a)));
window.SNUFacts.put();ok('두 번 넣어도 겹치지 않음',fake.FACTS.length===1+MORE.length);
// legends.js를 가짜 게임 위에서 돌려 단계 진행 확인
const store={};const noop=()=>{};
global.window={RPG:{_:{R:{role:'student'},xp:noop,st:noop}}};Object.defineProperty(globalThis,"navigator",{value:{webdriver:true},configurable:true,writable:true});global.location={search:''};
global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}};
global.document={addEventListener:noop,getElementById:()=>null,querySelector:()=>null,createElement:()=>({}),head:{appendChild:noop},body:{appendChild:noop}};
global.addEventListener=noop;global.fetch=async()=>({ok:false});global.performance={now:()=>Date.now()};
eval(fs.readFileSync(R+'/legends.js','utf8'));const Lg=window.Legends;const badges=[];
const P={x:0,z:0,quests:[],pay:0,rep:0};let day=3;
const G={P,hourOf:()=>12,dayIdx:()=>day,wday:()=>2,dateOf:d=>'3월 '+d+'일',badge:(a,b)=>badges.push(a),post:noop,toast:noop,cardOpen:noop,act:noop,closeCard:noop,hAt:()=>0,NAMED:[],B:[],BYDONG:new Map(),D:{a:[]},poiBy:()=>null,markSide:noop};
window.RPG.init(G);for(const p of packs)Lg.add(p);
for(const p of packs)for(const l of p.legends){for(let i=0;i<l.steps.length+3&&!Lg.S.done[l.id];i++){Lg.fire(l.id);day++;}
  ok('단계 진행 '+l.id+' ('+l.steps.length+'단계)',!!Lg.S.done[l.id]&&!!Lg.S.mem[l.id],JSON.stringify(Lg.S.step[l.id]));}
ok('배지',badges.includes('lg_sf_gown')&&badges.includes('lg_sf_kyu')&&badges.includes('lg_sf2_ban')&&badges.includes('lg_sf2_gwanaksa')&&badges.includes('lg_sf3_hum')&&badges.includes('lg_sf3_vet'));
let f=0;for(const r of res){console.log(r[0],r[1],r[2]?'  '+r[2]:'');if(r[0]==='FAIL')f++;}
console.log(f?f+' FAIL':'ALL PASS');process.exit(f?1:0);

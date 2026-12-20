// 전설 14집 이후 모든 팩 빠른 검사 (브라우저 없이 node만): JSON, 장소가 실제 캠퍼스 자료에 있는지, 영어 사전, legends.js로 단계 진행과 회상 카드.
// 실행: node tests/p14node.js   (tests/p14test.js는 브라우저로 같은 것을 본다)
const fs=require('fs'),path=require('path');const R=path.resolve(__dirname,'..');
const res=[];const ok=(n,c,i='')=>res.push([c?'PASS':'FAIL',n,i]);
const idx=JSON.parse(fs.readFileSync(R+'/legends/index.json','utf8'));
const NEW=idx.packs.filter(f=>+(/^p(\d+)/.exec(f)||[0,0])[1]>=14);
ok('index.json에 새 팩 '+NEW.length+'개',NEW.length>=4&&NEW.every(f=>fs.existsSync(R+'/legends/'+f)));
const packs=NEW.map(f=>JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8')));
const C=JSON.parse(fs.readFileSync(R+'/campus.json','utf8'));
const dongs=new Set(C.b.map(b=>b.d).filter(Boolean)),areas=new Set(C.a.map(a=>a.n)),pois=C.poi.map(p=>p.n||'');
const HIKE=['entry','dulle','yaksu','jaun','pagoda','camp','top'],KEYS=['LIB','SU','ADMIN','GATE','BUDLE','JAHA'];
const inside=([x,z])=>x>=C.bounds[0]&&z>=C.bounds[1]&&x<=C.bounds[2]&&z<=C.bounds[3];
const point=a=>Array.isArray(a.c)&&a.c.length===2&&a.c.every(Number.isFinite)&&inside(a.c);
const ROLES=['student','grad','prof','staff','hiker','driver','cat','duck','cook','exchange','gosi','alum','visitor','resident','pungsu','rider','guard'];
const all=[].concat(...packs.map(p=>p.legends));const ids=new Set();const bad=[];
for(const p of packs)for(const l of p.legends){if(ids.has(l.id))bad.push('dup '+l.id);ids.add(l.id);
  for(const [i,s] of l.steps.entries()){const a=s.at;const good=a.dong?dongs.has(a.dong):a.area?areas.has(a.area):a.hike?HIKE.includes(a.hike):a.key?KEYS.includes(a.key):a.poi?pois.some(n=>new RegExp(a.poi).test(n)):a.name?C.b.some(b=>new RegExp(a.name).test(b.n||'')):!!a.rpg||point(a);if(!good)bad.push(l.id+'#'+i);}
  for(const r of ((l.when||{}).role||[]))if(!ROLES.includes(r))bad.push('role '+r);}
const allIds=new Set([].concat(...idx.packs.map(f=>(JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8')).legends||[]).map(l=>l.id))));
for(const l of all){const a=(l.when||{}).after;if(a&&!ids.has(a)&&!allIds.has(a))bad.push('after '+a);}
const CORE=['seat','americano','kimbap','choco','energy'];const itemIds=new Set(CORE);for(const p of packs)for(const k in (p.items||{}))itemIds.add(k);
for(const p of packs){for(const sh of (p.shops||[])){if(!(sh.at.dong&&dongs.has(sh.at.dong)))bad.push('shop '+sh.id);for(const [id,pr] of sh.sell)if(!itemIds.has(id)||!(pr>0))bad.push('sell '+id);}
  for(const g of (p.eggs||[]))if(g.fx&&g.fx.item&&!itemIds.has(g.fx.item))bad.push('egg item '+g.fx.item);
  for(const l of p.legends)for(const s of l.steps)for(const c of (s.choices||[]))if(c.fx&&c.fx.item&&!itemIds.has(c.fx.item)&&!['clubkey','oldlens'].includes(c.fx.item))bad.push('item '+c.fx.item);}
const WILDS=new Set((fs.readFileSync(R+'/wild.js','utf8').match(/^ \{id:"([a-z0-9_]+)"/gm)||[]).map(x=>x.slice(6,-1)));
const SPECS=new Set((fs.readFileSync(R+'/rpg-peak.js','utf8').match(/\{id:"([a-z_0-9]+)",n:"/g)||[]).map(x=>x.slice(5,-5)));
const SKS=['study','body','hand','talk','nav'];
const chkC=(c,w)=>{if(!c||typeof c!=='object')return;if(c.spec)for(const x of [].concat(c.spec))if(!SPECS.has(x))bad.push(w+' spec '+x);if(c.skill)for(const k in c.skill)if(!SKS.includes(k))bad.push(w+' skill '+k);
  if(c.item&&!itemIds.has(c.item))bad.push(w+' need item '+c.item);if(c.wildseen&&!WILDS.has(c.wildseen))bad.push(w+' wild '+c.wildseen);for(const x of (c.any||[]))chkC(x,w);if(c.not)chkC(c.not,w);};
// An epilogue may read a choice from its explicit prerequisite.
const byId=new Map(all.map(l=>[l.id,l]));
for(const p of packs)for(const l of p.legends){const flags=new Set();
  for(const source of [l,byId.get(l.when?.after)].filter(Boolean))for(const s of source.steps)for(const c of (s.choices||[]))for(const f of [].concat(c.flag||[]))flags.add(f);
  l.steps.forEach((s,i)=>{const w=l.id+'#'+i;chkC(s.when,w);chkC(s.if,w);if(s.fx&&s.fx.spawn&&!WILDS.has(s.fx.spawn))bad.push(w+' spawn '+s.fx.spawn);
    const fl=JSON.stringify(s.if||{}).match(/"flag":"([^"]+)"/g)||[];for(const x of fl){const f=x.slice(8,-1);if(!flags.has(f))bad.push(w+' unknown flag '+f);}
    for(const c of (s.choices||[])){chkC(c.need,w);if(c.use&&!itemIds.has(c.use))bad.push(w+' use '+c.use);if(c.fx&&c.fx.skill)for(const k in c.fx.skill)if(!SKS.includes(k))bad.push(w+' fx skill '+k);}
    if(s.choices&&s.choices.length&&s.choices.every(c=>c.need))bad.push(w+' 모든 선택지가 잠김');});}
for(const p of packs)for(const l of p.legends)if(l.reward&&l.reward.item&&!itemIds.has(l.reward.item)&&!['clubkey','oldlens'].includes(l.reward.item))bad.push('reward item '+l.reward.item);
for(const p of packs)for(const k in (p.items||{}))if(/^m_/.test(k)&&!p.items[k].material)bad.push('material tag '+k);
const shopN=[].concat(...packs.map(p=>p.shops||[])).length,itemN=packs.reduce((n,p)=>n+Object.keys(p.items||{}).length,0);
ok('명물 아이템 15개 이상, 가게 '+shopN+'곳',itemN>=15&&shopN>=4,itemN+'');
ok('장소, 신분, 선행 조건이 모두 실제로 있음',bad.length===0,bad.join(','));
ok('p14+p15 전설 30개 이상, p16 14개',packs[0].legends.length+packs[1].legends.length>=30&&packs[2].legends.length===14);
const txt=JSON.stringify(packs);ok('가운뎃점 없음',txt.indexOf('·')<0);
global.window={};eval(fs.readFileSync(R+'/i18n-en.js','utf8'));const EN=Object.assign({},window.I18N_EN);
new Function("I18N",fs.readFileSync(R+"/i18n-en-2.js","utf8"))({add:o=>Object.assign(EN,o)});
{const pr=(k,e)=>{if(typeof k==='string'&&typeof e==='string')EN[k]=e;else if(Array.isArray(k)&&Array.isArray(e))k.forEach((x,i)=>pr(x,e[i]));else if(k&&e&&typeof k==='object'&&typeof e==='object')for(const q in e)pr(k[q],e[q]);};
 const co=o=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(co);return;}if(typeof o.en==='string'&&typeof (o.n||o.name)==='string')EN[o.n||o.name]=o.en;else if(o.en&&typeof o.en==='object')pr(o,o.en);for(const q in o)if(q!=='en')co(o[q]);};co(packs);} /* 데이터 en 필드도 영어로 친다(i18n.js pairsOf와 같은 규칙) */
const miss=[],missFull=[];
const walk=(o,k)=>{if(typeof o==='string'){if(/[가-힣]/.test(o)&&['name','title','txt','label','teaser','lore','src','about','memo','t','n','d','toast','b','hint'].includes(k)&&!EN[o]){miss.push(o.slice(0,30));missFull.push(o);}}else if(Array.isArray(o))o.forEach(x=>walk(x,k==='lines'?'txt':k==='badge'?'t':k));else if(o&&typeof o==='object')for(const kk in o)if(kk!=='at'&&kk!=='when'&&kk!=='en')walk(o[kk],kk);};
walk(packs,'');if(process.env.MISS)fs.writeFileSync(process.env.MISS,JSON.stringify(miss.length?missFull:[],null,1));ok('영어 번역 빠짐 없음',miss.length===0,miss.slice(0,5).join(' | '));
// legends.js를 가짜 게임 위에서 돌려 단계 진행 확인
const store={};const noop=()=>{};
global.window={RPG:{_:{R:{role:'student'},xp:noop,st:noop}}};Object.defineProperty(globalThis,"navigator",{value:{webdriver:true},configurable:true,writable:true});global.location={search:''};
global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}};
global.document={addEventListener:noop,getElementById:()=>null,querySelector:()=>null,createElement:()=>({}),head:{appendChild:noop},body:{appendChild:noop}};
global.addEventListener=noop;global.fetch=async()=>({ok:false});global.performance={now:()=>Date.now()};
eval(fs.readFileSync(R+'/legends.js','utf8'));const Lg=window.Legends;const badges=[];
const P={x:0,z:0,quests:[],pay:0,rep:0};
const G={P,hourOf:()=>12,dayIdx:()=>3,wday:()=>2,dateOf:d=>'3월 '+d+'일',badge:(a,b)=>badges.push(a),post:noop,toast:noop,cardOpen:noop,act:noop,closeCard:noop,hAt:()=>0,NAMED:[],B:[],BYDONG:new Map(),D:{a:[]},poiBy:()=>null,markSide:noop};
window.RPG.init(G);for(const p of packs)Lg.add(p);
window.RPG._.R.role='student';ok('legends.js가 가게를 읽음',Lg.L.shops.length>=5,String(Lg.L.shops.length));for(const id of [...ids].filter(i=>['umbrella_trip','regular_tray','sem_hiker','underlined_book'].includes(i)||!/^(half_board|regular_return)/.test(i)&&Lg.L.legends.find(x=>x.id===i)._pack>='p18')){const l=Lg.L.legends.find(x=>x.id===id);const seen=[];for(let i=0;i<l.steps.length+1&&!Lg.S.done[id];i++){Lg.fire(id);seen.push(Lg.S.step[id]);}
  const br=l.steps.some(x=>x.if);ok('단계 진행 '+id+' ('+l.steps.length+'단계'+(br?', 분기':'')+')',!!Lg.S.done[id]&&seen.slice(0,-1).every((v,i)=>br?v>(i?seen[i-1]:0):v===i+1),JSON.stringify(seen));}
{const l=Lg.L.legends.find(x=>x.id==='lost_thesis');ok('분기: 첫 선택(행정관) 깃발과 건너뛴 단계',Lg.S.done.lost_thesis&&Lg.S.flags.th_admin&&!Lg.S.flags.th_ask&&Lg.S.flags.th_prof,JSON.stringify(Lg.S.flags));}
ok('분기: 동아리 공연 길',Lg.S.done.club_rescue&&Lg.S.flags.cl_show&&!Lg.S.flags.cl_booth);
ok('조건: 솜씨, 아이템, 전직 없으면 막힘',!Lg.cond({skill:{talk:2}},'x')&&!Lg.cond({item:'dejawa'},'x')&&!Lg.cond({spec:['desk']},'x'));
global.window.Grow=global.Grow={lv:k=>k==='talk'?3:0,Z:{apptOk:2}};ok('조건: 솜씨 레벨, 인연 약속',Lg.cond({skill:{talk:2}},'x')&&!Lg.cond({skill:{hand:1}},'x')&&Lg.cond({appts:2},'x'));
global.window.RPGX=global.RPGX={_:{W:{bag:['dejawa'],eq:{}}}};ok('조건: 가방 아이템',Lg.cond({item:'dejawa'},'x'));
ok('회상 카드와 선택 결말',!!(Lg.S.mem.sem_hiker&&Lg.S.mem.sem_hiker.end&&Lg.S.mem.regular_tray));
ok('배지',badges.includes('lg_umbrella')&&badges.includes('lg_sem_hiker'));
window.RPG._.R.role='alum';ok('신분 이야기 이어짐 (조리원 편 뒤 동문 편)',Lg.cond({role:['alum'],after:'regular_tray'},'x'));
window.RPG._.R.role='grad';ok('선행 안 풀면 막힘',!Lg.cond(Lg.L.legends.find(x=>x.id==='half_board_b').when,'x'));
for(const r of res)console.log(r.join('  '));const f=res.filter(r=>r[0]==='FAIL').length;console.log(f?f+' FAIL':'ALL PASS');process.exit(f?1:0);

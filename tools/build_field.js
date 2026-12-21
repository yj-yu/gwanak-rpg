// 현장 모드(field.html)용 가벼운 지도 만들기: campus.json + tour.js 명소 목록 → field-map.json
// 사용: node tools/build_field.js      (campus.json이나 tour.js의 LM이 바뀌면 다시 돌린다)
// 고도(hm), POI, 건물 재질을 빼고 좌표를 정수로 줄여 휴대폰에서 빨리 뜨게 한다.
const fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const D=JSON.parse(fs.readFileSync(path.join(ROOT,'campus.json'),'utf8'));
const src=fs.readFileSync(path.join(ROOT,'tour.js'),'utf8');
const a0=src.indexOf('const LM=[');const a1=src.indexOf('\n];',a0);
if(a0<0||a1<0)throw new Error('tour.js에서 LM 목록을 찾지 못했다');
const LM=new Function('return '+src.slice(a0+'const LM='.length,a1+2))();

const pip=(x,z,p)=>{let s=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))s=!s;}return s;};
const CAMPUS=D.campus[0];const inCampus=c=>pip(c[0],c[1],CAMPUS);
const R=v=>Math.round(v);const RP=p=>p.map(q=>[R(q[0]),R(q[1])]);
// 점이 많은 선은 2m보다 가까운 점을 건너뛴다
const thin=p=>{const o=[p[0]];for(let i=1;i<p.length-1;i++){const l=o[o.length-1];if(Math.hypot(p[i][0]-l[0],p[i][1]-l[1])>=2)o.push(p[i]);}if(p.length>1)o.push(p[p.length-1]);return o;};

/* 명소 위치: tour.js resolve()와 같은 규칙 */
const B=D.b.map(b=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of b.p){x0=Math.min(x0,q[0]);z0=Math.min(z0,q[1]);x1=Math.max(x1,q[0]);z1=Math.max(z1,q[1]);}return {...b,bb:[x0,z0,x1,z1],inC:inCampus(b.c)};});
const BYDONG=new Map();for(const b of B){if(b.d){if(!BYDONG.has(b.d))BYDONG.set(b.d,b);for(const a of b.al||[])if(!BYDONG.has(a))BYDONG.set(a,b);}}
const NAMED=B.filter(b=>b.n&&b.inC);
const poiBy=re=>D.poi.find(p=>p.n&&re.test(p.n));
const GATE=(poiBy(/^서울대정문$/)||{c:[-237,-398]}).c;
function resolve(L){const a=L.at;let b=null,c=null,r=L.r||0,poly=null;
  if(a.gate){c=GATE.slice();r=r||26;}
  else if(a.dong)b=BYDONG.get(a.dong);
  else if(a.name)b=NAMED.find(x=>a.name.test(x.n||''));
  // The old stop keeps its own location in transit data.
  else if(Array.isArray(a.seats))c=a.seats.slice();
  else if(a.poi){const p=poiBy(a.poi);if(p)c=p.c.slice();}
  else if(a.area){const A=D.a.find(x=>x.n===a.area);if(A){poly=A.p;let sx=0,sz=0;for(const p of A.p){sx+=p[0];sz+=p[1];}c=[sx/A.p.length,sz/A.p.length];let m=0;for(const p of A.p)m=Math.max(m,Math.hypot(p[0]-c[0],p[1]-c[1]));r=r||Math.min(70,Math.max(22,m*0.6));}}
  else if(a.c)c=a.c.slice();
  else if(a.near)c=a.near.slice();
  if(b){c=b.c.slice();r=r||Math.min(60,Math.max(22,Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2+10));}
  if(!c)return null;r=r||22;if(L.noPoly)poly=null;return {c,r,poly,dong:b&&b.d||null};}

const spots=[];const miss=[];
for(const L of LM){const q=resolve(L);if(!q){miss.push(L.id);continue;}
  const out=!inCampus(q.c);
  spots.push({id:L.id,n:L.name,cat:L.cat,rare:L.rare||1,c:[R(q.c[0]),R(q.c[1])],
    r:Math.max(50,R(q.r)),           // 넉넉한 상호작용 반경: 게임(22m~)보다 넓게. 포켓몬GO가 40m→80m로 넓혀 굳힌 것과 같은 이유(편의, 안전), 캠퍼스는 촘촘해 50m
    poly:q.poly?RP(thin(q.poly)):undefined,dong:q.dong||undefined,d:L.d,
    out:out||undefined,
    wild:(out&&/자연|숨은/.test(L.cat))||undefined});} // 캠퍼스 밖 산자락: 밤에는 쉰다

const AREA_T={water:'w',park:'g',garden:'g',pitch:'p',stadium:'p',wood:'f'};
const out={v:1,origin:D.origin,k:[111320*Math.cos(D.origin[1]*Math.PI/180),110574],bounds:D.bounds.map(R),
  campus:RP(thin(CAMPUS)),
  b:B.map(b=>({p:RP(b.p),d:b.d||undefined,mapOnly:/(?:창고|위험물옥내저장소|관리실)$/.test(b.n||"")||undefined,n:b.inC?(b.n||undefined):undefined,c:[R(b.c[0]),R(b.c[1])],i:b.inC?1:undefined})),
  r:D.r.map(r=>({t:/path|footway|steps|pedestrian|track|cycleway/.test(r.t)?0:1,p:RP(thin(r.p))})).filter(r=>r.p.length>1),
  a:D.a.filter(a=>AREA_T[a.t]).map(a=>({t:AREA_T[a.t],n:a.n||undefined,p:RP(thin(a.p))})),
  spots,gate:[R(GATE[0]),R(GATE[1])],attr:'지도 © OpenStreetMap 기여자 (ODbL)'};

/* ── 수집품 글: field-lore.json (지도와 따로 받아 첫 화면을 늦추지 않는다) ──
   새 사실을 쓰지 않는다. 전부 이미 게임에 있는 글을 그대로 옮긴다: 시간의 조각(explore.js FRAG), 전설(legends/*.json), 쪽지 잡학(tour.js TRIVIA). */
const at2=(a)=>{ // 전설 단계의 at → 좌표. 걸어서 갈 수 없는 형식(hike, rpg)은 null
  if(!a)return null;const KEYS={ADMIN:'60',LIB:'62',SU:'63'};let b=null,c=null;
  if(a.dong)b=BYDONG.get(a.dong);else if(a.key&&KEYS[a.key])b=BYDONG.get(KEYS[a.key]);
  else if(a.name){const re=new RegExp(a.name);b=NAMED.find(x=>re.test(x.n||''));}
  else if(a.poi){const p=poiBy(new RegExp(a.poi));if(p)c=p.c.slice();}
  else if(a.area){const A=D.a.find(x=>x.n===a.area);if(A){let sx=0,sz=0;for(const q of A.p){sx+=q[0];sz+=q[1];}c=[sx/A.p.length,sz/A.p.length];}}
  else if(a.c)c=a.c.slice();
  if(b)c=b.c.slice();return c?[R(c[0]),R(c[1])]:null;};
// 시간의 조각: 글은 explore.js에서 읽고, 자리는 같은 장소를 가리키는 표로
const ex=fs.readFileSync(path.join(ROOT,'explore.js'),'utf8');
const HWHERE={'1975':{area:'버들골'},'1977':{c:GATE},'1993':{area:'대운동장'},'1998':{area:'자하연'},'2003':{dong:'200'},'2004':{area:'테니스장 1-3'},'2011':{area:'공대폭포'},'2015':{dong:'63'},'2021':{dong:'302'},'2022':{dong:'60'},'2024':{area:'대운동장',off:[60,-60]},'2025':{dong:'62'},'2026':{area:'서울대 정문 예술 공원'},'기숙사':{area:'관악사 (학부생활관)'}};
const hist=[];for(const m of ex.matchAll(/^ \["([^"]+)","([^"]+)",\(\)=>.*?,"([^"]+)"\],?\]?;?$/gm)){const w=HWHERE[m[1]];const c=w&&at2(w);if(!c)continue;hist.push({id:'h'+m[1],y:m[1],where:m[2],txt:m[3],c:w.off?[c[0]+w.off[0],c[1]+w.off[1]]:c});}
// 전설: 걸어서 닿는 첫 장소에서 열린다. 실제 세계로 사람을 보내는 모드라, 지하, 폐허, 옥상 같은 곳을 떠올리게 하는 전설은 뺀다
const RISKY=/벙커|저류조|수영장|지하|맨홀|옥상|폐허|출입 ?금지/;
const leg=[];const skipped=[];
for(const f of JSON.parse(fs.readFileSync(path.join(ROOT,'legends/index.json'),'utf8')).packs){let P;try{P=JSON.parse(fs.readFileSync(path.join(ROOT,'legends',f),'utf8'));}catch(_){continue;}
  for(const L of P.legends||[]){if(leg.some(x=>x.id===L.id))continue;if(RISKY.test([L.name,L.teaser,L.lore].join(' '))){skipped.push(L.name);continue;}
    let c=null;for(const st of L.steps||[]){c=at2(st.at);if(c)break;}if(!c||!L.lore){skipped.push(L.name);continue;}
    if(!inCampus(c)&&Math.hypot(c[0]-GATE[0],c[1]-GATE[1])>150){skipped.push(L.name);continue;}// 캠퍼스 안(정문 앞 포함)만
    leg.push({id:L.id,n:L.name,cat:L.cat,e:L.emoji||'📜',teaser:L.teaser||'',lore:L.lore,src:L.src||'',c});}}
const t0=src.indexOf('const TRIVIA=[');const t1=src.indexOf('\n];',t0);const notes=t0<0?[]:new Function('return '+src.slice(t0+'const TRIVIA='.length,t1+2))();
const lore=JSON.stringify({v:1,hist,leg,notes});fs.writeFileSync(path.join(ROOT,'field-lore.json'),lore);
console.log('field-lore.json',(lore.length/1024).toFixed(0)+'KB','역사',hist.length,'전설',leg.length,'(뺌 '+skipped.length+')','쪽지',notes.length,'동',new Set(B.filter(b=>b.d&&b.inC).map(b=>b.d)).size);
const js=JSON.stringify(out);fs.writeFileSync(path.join(ROOT,'field-map.json'),js);
console.log('field-map.json',(js.length/1024).toFixed(0)+'KB','명소',spots.length+'/'+LM.length,miss.length?'못 찾음: '+miss.join(','):'',
  '캠퍼스 밖',spots.filter(s=>s.out).map(s=>s.n+(s.wild?'(밤 쉼)':'')).join(', '));

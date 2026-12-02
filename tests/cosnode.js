// 칭호(titles.js)와 개성 꾸미기(cosmetics.js) 빠른 검증(브라우저 없이 vm): node tests/cosnode.js
// 진짜 three.min.js + assets.js + custom.js 로 새 꾸미기마다 몸을 만들어 본다. look.acc 압축, 서버 칸 제한, 칭호 수와 카운터, 획득도 본다.
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');const rd=f=>fs.readFileSync(path.join(root,f),'utf8');
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,c?'':String(i).slice(0,300)]);};
const store={};
const el=()=>({style:{setProperty(){}},remove(){},setAttribute(){},appendChild(){},addEventListener(){},querySelector:()=>null,getContext:()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):()=>{}}),classList:{toggle(){}}});
const toasts=[];
const P={x:0,z:0,yaw:0,inside:null,riding:null,pay:20000,gpa:3,rep:0,st:100,dexB:new Set(),dexF:new Set(),dexC:new Set(),badges:new Set(),obj:null};
const R={role:"student",lv:1,started:true,cnt:{meals:0,study:0,attend:0,guide:0,desk:0,club:0,summit:0}};
const story={S:{titles:[],title:null},setTag(){}};
let hour=12;
const win={};
Object.assign(win,{window:win,URLSearchParams,navigator:{webdriver:true},location:{search:""},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}},
  document:{createElement:el,getElementById:()=>null,head:el(),body:el(),addEventListener(){},querySelector:()=>null,documentElement:{}},
  addEventListener(){},removeEventListener(){},dispatchEvent(){},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,requestAnimationFrame:()=>0,performance:{now:()=>Date.now()},
  fetch:()=>Promise.reject(new Error('no')),console,Math,JSON,Date,Promise,Object,Array,Set,Map,String,Number,Float32Array,Uint16Array,Uint32Array,Int32Array,Uint8Array,Int8Array,Int16Array,Uint8ClampedArray,Float64Array,ArrayBuffer,DataView,WeakMap,Symbol,Proxy,Reflect,Error,TypeError,RangeError,isFinite,isNaN,parseFloat,parseInt,Boolean,Function,RegExp,devicePixelRatio:1,innerWidth:1280,innerHeight:800,
  __rpg:R,__rpgs:story.S,RPGX:{_story:story,_:{ITEMS:{},W:{bag:[],eq:{}}},_more:{M:{quizOk:0,snack:0}}},RPG:{_:{xp(){},roleOf:()=>({tag:"새내기"})}}});
win.self=win;win.globalThis=win;
const ctx=vm.createContext(win);
const run=f=>vm.runInContext(rd(f),ctx,{filename:f});
run('three.min.js');run('assets.js');run('custom.js');run('items-data.js');run('cosmetics.js');run('titles.js');
const C=win.Custom,CO=win.Cosmetics,TT=win.Titles,A=win.ASSETS,T=win.THREE;
const G={P,npcs:[],buses:[],GATE:[0,0],BUDLE:{p:[[500,500],[510,500],[510,510]]},JAHA:{p:[[-300,0],[-290,0],[-290,10]]},LIB:null,hAt:()=>10,hourOf:()=>hour,dayIdx:()=>1,nearStop:()=>null,
  toast:m=>toasts.push(m),cardOpen(){},act(){return {};},makeLabel:()=>new T.Sprite(new T.SpriteMaterial()),scene:new T.Scene()};
P.obj=new T.Group();win.__g=G;

// ── 꾸미기 ──
ok('Cosmetics, Titles 로드',!!(C&&CO&&TT&&A&&A.hooks));
const items=Object.values(CO.ITEMS);
ok('새 꾸미기 60개 이상',items.length>=60,items.length);
const slots=[...new Set(items.map(i=>i.slot))];
ok('슬롯 10가지(모자, 얼굴, 상의, 하의, 신발, 등, 손, 친구, 효과, 발자국)',['hat','face','fit','bt','foot','back','hand','pet','fx','trail'].every(s=>slots.includes(s)),slots.join(','));
ok('id는 영문 소문자 숫자 12자 이내(서버 sanitizeLook)',items.every(i=>/^[a-z0-9]{1,12}$/.test(i.id)),items.filter(i=>!/^[a-z0-9]{1,12}$/.test(i.id)).map(i=>i.id));
ok('기존 항목과 id 겹침 없음',items.every(i=>C.OPTS[i.slot].filter(o=>o[0]===i.id).length===1));
ok('옷장 칸에 들어감',items.every(i=>C.OPTS[i.slot].some(o=>o[0]===i.id)));
ok('얻는 길이 다 있음',items.every(i=>Object.keys(i.get).length>0&&CO.howOf(i).length>0||i.get.free));
const kinds=new Set();for(const i of items)for(const k of Object.keys(i.get))kinds.add(k);
ok('얻는 길 여러 가지(상점, 제작, 칭호, 랭킹, 퀘스트, 드랍, 계절)',['shop','craft','title','rank','legend','drop','season'].every(k=>kinds.has(k)),[...kinds].join(','));
ok('칭호 보상 꾸미기의 칭호가 실제로 있음',items.filter(i=>i.get.title).every(i=>TT.BYID[i.get.title]),items.filter(i=>i.get.title&&!TT.BYID[i.get.title]).map(i=>i.id+':'+i.get.title));
ok('제작 레시피가 items-data에 들어감',items.filter(i=>i.get.craft).every(i=>win.ItemsData.RECIPES.some(r=>r.id==='cos_'+i.id)));
const matOk=items.filter(i=>i.get.craft).every(i=>Object.keys(i.get.craft[1]).every(m=>win.ItemsData.MAT[m]));
ok('제작 재료가 실제 재료',matOk);
const shopIds=win.ItemsData.SHOPS.map(s=>s.id);ok('상점 id가 실제 상점',items.filter(i=>i.get.shop).every(i=>shopIds.includes(i.get.shop[0]))&&Object.values(CO.DYE_SHOP).every(d=>shopIds.includes(d[0])));
// 메시: 모든 항목을 몸에 붙여 만들어 보기(전부 열기)
C.unlockAll=true;
const tri=m=>{let n=0;m.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count/3;});return n;};
const base=C.avatar({kind:"c"});const t0=tri(base);let bad=[],grow=0,maxTri=0;
for(const it of items){if(it.slot==='trail')continue;try{const m=C.avatar({kind:"c",[it.slot]:it.id});const n=tri(m);if(!(n>t0))bad.push(it.id+'(no mesh)');grow++;maxTri=Math.max(maxTri,n-t0);}catch(e){bad.push(it.id+':'+e.message);}}
ok('모든 새 꾸미기가 메시로 붙음',bad.length===0,bad.join(', '));
ok('소품은 저폴리(한 항목 400삼각형 이하)',maxTri<=400,maxTri);
const full=C.avatar({kind:"c",hat:"fband",face:"topglass",fit:"deptjk",bt:"cargo",foot:"hikeboot",back:"duckpack",hand:"dejawa",pet:"petchip",fx:"fxbulb"});
const meshes=[];full.traverse(o=>{if(o.isMesh)meshes.push(o);});
ok('다 입어도 메시 6개(몸통, 소품 합친 것 1, 팔다리 4)',meshes.length===6,meshes.length);
ok('재질 하나 공유',new Set(meshes.map(m=>m.material)).size===1);
ok('팔다리의 회전축이 각 메시의 원점', ['lL','lR','aL','aR'].every(k=>full.userData.rig[k].isMesh&&full.userData.rig[k].parent===full));
ok('소품 메시는 몸통 자식(먼 거리 숨김 대상)',!!(full.userData.rig.acc&&full.userData.rig.acc.parent===full.userData.rig.torso));
const lite=A.makePerson("fresh",{extra:["fband","deptjk","snutee","petboar"],lite:true}),rich=A.makePerson("fresh",{extra:["fband","deptjk","snutee","petboar"]});
ok('품질 낮음(lite)은 더 가벼움',tri(lite)<tri(rich),tri(lite)+' vs '+tri(rich));
// 손 소품은 팔 메시, 신발은 기본 신발 대신
const hb=C.avatar({kind:"c",foot:"hikeboot"}),sh=C.avatar({kind:"c"});ok('등산화가 기본 신발을 대신함',tri(hb.userData.rig.lL)>tri(sh.userData.rig.lL));
// ── look.acc 압축 ──
C.set('hand','dejawa');C.set('handc','#5ec2b0');C.set('petc','#ff8fc4');C.set('trail','trduck');C.setMeta('tpos','d');
const look=C.pub();
ok('acc 12자 이내',typeof look.acc==='string'&&look.acc.length<=12,look.acc);
const u=C.unpack(look.acc);ok('acc 되풀기(손색, 친구색, 발자국, 칭호 자리)',u.handc==='#5ec2b0'&&u.petc==='#ff8fc4'&&u.trail==='trduck'&&u.tpos==='d',JSON.stringify(u));
const SERVER=["kind","hs","fit","face","back","hand","bt","foot","neck","pet","fx"];
ok('서버가 받는 칸만으로도 새 id가 통과(정규식)',SERVER.every(k=>look[k]==null||/^[a-z0-9]{1,12}$/.test(look[k])));
const other=C.avatar(look);ok('남의 모습에 발자국 정보',other&&other.userData.trail==='trduck');
ok('Titles.posOf가 아래 자리 읽음',TT.posOf(look)==='d');
// 염료: 없으면 못 고름, 사면 열림
C.unlockAll=false;C.set('hatc','#d4af37');ok('염료 없으면 금빛 못 씀',C.S.hatc!=='#d4af37');
CO.giveDye('gold',true);C.set('hatc','#d4af37');ok('염료 받으면 금빛 씀',C.S.hatc==='#d4af37');
// 상점 상자 → 가방 → 옷장
win.RPGX._.ITEMS={};
// ── 칭호 ──
ok('칭호 80개 이상',TT.LIST.length>=80,TT.LIST.length);
ok('숨은 칭호 있음',TT.hiddenCount()>=10,TT.hiddenCount());
ok('칭호 id 겹침 없음',new Set(TT.LIST.map(t=>t.id)).size===TT.LIST.length);
ok('칭호 이름 겹침 없음',new Set(TT.LIST.map(t=>t.n)).size===TT.LIST.length);
ok('이름 20자 이내(서버 title 칸)',TT.LIST.every(t=>t.n.length<=20),TT.LIST.filter(t=>t.n.length>20).map(t=>t.n));
ok('등급 5가지 다 쓰임',['c','u','r','e','l'].every(g=>TT.LIST.some(t=>t.g===g)));
ok('요청한 칭호들',['학식 감별사','셔틀 놓친 자','버들골 낮잠왕','자하연 오리 친구','도서관 붙박이','깔딱고개 정복자','데자와 중독(?)','수강신청 광클러','새벽 3시의 공대생','비 맞은 우산 수집가','고양이 집사 1급','길치 탈출','관악산 다람쥐 친구','조별과제 구원자','지각 마스터(?)','미담 제조기'].every(n=>TT.LIST.some(t=>t.n===n)));
// 행동으로 얻기: 학식 30끼
R.cnt.meals=30;TT.check();TT.check();
ok('학식 30끼 → 학식 감별사',story.S.titles.includes('학식 감별사')&&TT.has('meal30'),story.S.titles.join(','));
ok('처음 얻으면 칭호를 단다',!!story.S.title);
TT.bump('busmiss',10);TT.check();ok('셔틀 10번 놓침 → 셔틀 놓친 자',TT.has('busmiss'));
CO.ITEMS.ledshoe&&ok('칭호 보상 꾸미기가 열림(불빛 운동화)',CO.isOpen('ledshoe'));
TT.setTitle('셔틀 놓친 자');ok('칭호 바꿔 달기',story.S.title==='셔틀 놓친 자'&&TT.value('tswitch')>=1);
ok('등급 색',/^#[0-9a-f]{6}$/i.test(TT.color('셔틀 놓친 자'))&&TT.color('없는 칭호')==='#f0b33a');
// 칭호 패를 이름표에 붙이기
const tag=new T.Sprite(new T.SpriteMaterial());tag.scale.set(6,1.7,1);tag.position.y=3;const s1=TT.attach(tag,'셔틀 놓친 자','u');
ok('칭호 패는 이름표 자식, 위',s1&&s1.parent===tag&&s1.position.y>0.5);
const tag2=new T.Sprite(new T.SpriteMaterial());tag2.scale.set(6,1.7,1);tag2.position.y=3;const s2=TT.attach(tag2,'셔틀 놓친 자','d',true);
ok('아래 자리면 칭호 패는 아래, 이름표는 올라감',s2.position.y<-0.5&&tag2.position.y>3);
ok('같은 칭호 텍스처는 함께 씀',s1.material===TT.attach(new T.Sprite(),'셔틀 놓친 자','u').material);
// 저장 크기
ok('저장이 작음(칭호 2KB, 꾸미기 2KB 안쪽)',JSON.stringify(TT.collect()).length<2048&&JSON.stringify(CO.collect()).length<2048,JSON.stringify(TT.collect()).length+','+JSON.stringify(CO.collect()).length);
// 가운뎃점, 상표
for(const f of ['titles.js','cosmetics.js','custom.js']){const s=rd(f);ok(f+' 가운뎃점 없음',!s.includes('·'));ok(f+' 상표 없음',!/(나이키|아디다스|크록스|스타벅스|GS25|Nike|Adidas|Crocs)/i.test(s));}
for(const r of results)console.log(r.filter(Boolean).join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:`ALL PASS (${results.length})`);process.exit(f?1:0);

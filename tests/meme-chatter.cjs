// node tests/meme-chatter.cjs
// Exercise the actual loading cache and RPG hooks without a network or live save.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const loading=read('loading.js'),memes=read('memes.js');
const store=new Map([
  ['snurpg-loading-extra',JSON.stringify({g:['old extra'],t:['tip']})],
  ['gwanak-memes-v1',JSON.stringify({v:1,heard:{iris:2},quiz:{1:{ok:true}},talkN:5})]
]);
let now=99000,place='',fallback=0,speech=[],actions=[],current='';
const actor={name:'Kim',vis:true,x:1,z:2,bubT:0,obj:{visible:true,getObjectByName:k=>k==='koop-person'}};
const card={hidden:true};
const g={P:{x:0,z:0},STOPS:[],speed:1,scene:{},dayIdx:()=>2,
  say(n,line){assert.equal(n,actor);speech.push(line);},
  act(label,fn){actions.push({label,fn});},
  cardOpen(title,sub,body){current=body;actions=[];},closeCard(){}};
const ctx=vm.createContext({Math:Object.assign(Object.create(Math),{random:()=>0}),console,
  performance:{now:()=>now},document:{getElementById:id=>id==='card'?card:id==='mm-css'?{}:null,querySelector:()=>null},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},setInterval(){},setTimeout(){},
  RPG:{_:{},chatter(){fallback++;},talk(){g.act('original',()=>{});}},RPGX:{_:{ITEMS:{}}},THREE:{},__g:g,
  Legends:{place:p=>p,atPlace:p=>(p.area||p.key||p.dong||(p.poi&&'gate'))===place,add(){}},
  CampusAvatar:{attached:true,isOpen:false},GameMenu:{isOpen:false}});
ctx.window=ctx;
vm.runInContext(read('npc-board.js'),ctx);
const campus=ctx.MIND_BOARD.slice();
vm.runInContext(loading,ctx);
assert(!ctx.LoadingLines.GAGS.includes('old extra'));
assert(!ctx.LoadingLines.TIPS.includes('tip'),'retired menu instructions should not return');
const tips=ctx.LoadingLines.TIPS.length;
const count=ctx.LoadingLines.GAGS.length;
vm.runInContext(memes,ctx);
const m=ctx.Memes;
// Only the selected campus anecdotes should enter the ordinary post feed.
// Repeated loads and the English client must not add them a second time.
const posted=ctx.MIND_BOARD.slice(campus.length);
assert.deepEqual(ctx.MIND_BOARD.slice(0,campus.length),campus);
assert.equal(posted.length,4);
assert.equal(new Set(posted.map(p=>p.t)).size,4);
for(const p of posted){
  assert(p.tags.length && p.c.length===1);
  assert(p.t.length+p.c[0].length<80);
}
for(const keyword of ['목차','붕어빵','눈사람','종이 강아지'])assert(posted.some(p=>p.t.includes(keyword)));
vm.runInContext(memes,ctx);
assert.equal(ctx.MIND_BOARD.length,campus.length+4);
const enBoard=vm.createContext({I18N:{lang:'en'},console,setTimeout(){},setInterval(){},
  localStorage:{getItem(){return null;},setItem(){}}, MIND_BOARD:[]});
enBoard.window=enBoard;
vm.runInContext(memes,enBoard);
assert(enBoard.Memes);
assert.equal(enBoard.MIND_BOARD.length,0);
assert.equal(m.GAGS.length,4);
assert.equal(ctx.LoadingLines.GAGS.length,count+4);
assert(!ctx.LoadingLines.GAGS.some(x=>/엑박|무한 루프 감지|GPS 재연결/.test(x)),'avoid fake loading errors');
assert(ctx.LoadingLines.GAGS.some(x=>x.startsWith('수강신청')));
assert.equal(new Set(ctx.LoadingLines.GAGS).size,ctx.LoadingLines.GAGS.length);
vm.runInContext(loading,ctx);
assert.equal(ctx.LoadingLines.GAGS.length,count+4);
assert(m.GAGS.every(s=>ctx.LoadingLines.GAGS.includes(s)));
assert.equal(ctx.LoadingLines.TIPS.length,tips+3);
const tryLine=()=>ctx.RPG.chatter([actor]);
tryLine();
assert.equal(fallback,1,'no out-of-context joke in an ordinary street');
place='LIB';
for(const [obj,k,v] of [[actor,'bubT',3],[actor.obj,'visible',false],[card,'hidden',false],
  [ctx.CampusAvatar,'isOpen',true],[ctx.GameMenu,'isOpen',true],[g,'speed',0],
  [g.P,'riding',true],[actor,'z',30],[actor.obj,'getObjectByName',()=>null]]){
  const prev=obj[k];obj[k]=v;tryLine();obj[k]=prev;
}
assert.equal(speech.length,0);
const expected=[['LIB','고양이'],['자하연','오리'],['SU','공강'],['gate','301동'],['stop','조별과제']];
for(const [area,word] of expected){
  place=area;g.STOPS=area==='stop'?[{c:[0,0]}]:[];
  if(speech.length){now+=89000;assert.notEqual(tryLine(),true);now+=1000;}
  assert.equal(tryLine(),true);
  assert(speech.at(-1).includes(word),speech.at(-1));
}
for(const [area] of expected){
  place=area;g.STOPS=area==='stop'?[{c:[0,0]}]:[];
  now+=93000;assert.notEqual(tryLine(),true,'no repeat on the same day');
}
assert.equal(speech.length,expected.length);
assert.equal(m.S.heard.iris,2);
assert.equal(m.S.quiz[1].ok,true);
ctx.RPG.talk(actor);
assert.equal(actions[0].label,'original');
assert(!actions.some(a=>a.label.includes('유행어')));
actions.find(a=>a.label.includes('얘기')).fn();
actions.find(a=>a.label.includes('유행어')).fn();
assert.equal(m.S.talkN,6);
assert.equal(speech.length,expected.length,'reading the card should not repeat the line in a bubble');
assert(!current.includes('간첩'));
// Answer both ways. Result cards and rewards must not depend on a 3D speech bubble.
ctx.document.body={appendChild(){}};
ctx.document.createElement=()=>({setAttribute(){},remove(){}});
ctx.Suggest={open(){}};
g.badge=()=>{};
g.P.pay=123;
for(const ok of [true,false]){
  const day=ok?2:3;g.dayIdx=()=>day;
  m.quiz();
  const joke=m.JOKES.find(j=>current.includes(' '+j[0]+'</p>'));
  assert(joke,current);
  actions.find(a=>a.label===joke[ok?1:2]).fn();
  assert(current.includes('<b>A.</b>'));
  assert(actions.some(a=>a.label.includes('건의')));
  assert.equal(g.P.pay,1123);
  assert.equal(JSON.parse(store.get('gwanak-memes-v1')).quiz[day].ok,ok);
  const t=m.tutNext();
  m.tutor();
  actions.find(a=>a.label===t[ok?2:3]).fn();
  assert.equal(JSON.parse(store.get('gwanak-memes-v1')).tutDay,day);
  assert(actions.some(a=>a.label==='닫기'));
}
console.log('PASS situational chatter, quiet interfaces, saved dictionary, loading extras');

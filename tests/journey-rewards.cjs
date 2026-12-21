'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const src=fs.readFileSync('core-loop.js','utf8');
const items=['medal','cape','gradcap','pethaetae','wings','crown','halo','megaphone','fxfire'];
function run(modern){
 const saved={v:1,jp:{tier:4,maxTier:12,pts:27,skin:'gold'},album:{claimed:[10,25,50]}};
 const ctx={document:{readyState:'loading',getElementById:()=>null,querySelector:()=>null},
  localStorage:{getItem:k=>k==='gwanak-core-v1'?JSON.stringify(saved):null}, addEventListener(){},navigator:{webdriver:true}, location:{search:''},
  setInterval(){},setTimeout(){},clearTimeout(){}, console};
 ctx.window=ctx;
 if(modern)ctx.CampusAvatar={isOpen:false};else ctx.Custom={UNLOCK:Object.fromEntries(items.map(k=>[k,[k,()=>false]]))};
 vm.runInNewContext(src,ctx);
 const C=ctx.CoreLoop;
 const body={innerHTML:'',querySelectorAll(){return []},querySelector(){return null},addEventListener(){}};
 const render=tab=>{C.render(body,tab);return body.innerHTML};
 const initial=JSON.stringify(C.S);
 const pass=render('pass'),album=render('album');
 assert.equal((pass.match(/<li /g)||[]).length,30);
 assert.equal((pass.match(/지난 학기에 받음/g)||[]).length,8);
 assert.match(album,/✔ 25%/);
 assert.doesNotMatch(album,/✔ 75%/);
 if(modern){
   assert.doesNotMatch(pass+album,/꾸미기/);
   for(const name of ['메달','망토','학사모','해태','날개','왕관','천사 고리'])assert.ok(pass.includes(name+' 도장'));
   assert.match(album,/메가폰 도장/);
   assert.match(album,/불꽃 도장/);
 }else{
   assert.match(pass,/꾸미기 메달/);
   assert.match(album,/꾸미기 메가폰/);
   assert.match(album,/꾸미기 불꽃 효과/);
 }
 assert.equal(JSON.stringify(C.S),initial);
}
run(true);run(false);
console.log("Journey, album and legacy wardrobe passed");

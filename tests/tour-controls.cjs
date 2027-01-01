'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../tour.js'),'utf8');
const dismiss=source.indexOf('function dismissShot(');
const photoStart=source.indexOf('function photo(on)',dismiss);
const start=source.indexOf('addEventListener("keydown"',photoStart);
const end=source.indexOf('function placeName()',start);
assert.ok(dismiss>=0&&photoStart>dismiss&&start>photoStart&&end>start);
function camera(){
  const result={hidden:false,children:["preview"],replaceChildren(){this.children.length=0;}},PH={on:true},G={SM:{on:false}},GEO={on:false};
  let key,shots=0;
  const photo=()=>{PH.on=!PH.on;};
  new Function('addEventListener','$','PH','G','GEO','photo','shoot',source.slice(dismiss,photoStart)+source.slice(start,end))(
    (type,fn)=>{if(type==='keydown')key=fn;},id=>id==='tp-res'?result:null,PH,G,GEO,photo,()=>{shots++;});
  function press(value,tagName='BUTTON',inside=false){
    const target={tagName,closest:s=>inside&&s==='#tp-res'?result:null};
    key({key:value,target,preventDefault(){}});
  }
  return {result,PH,G,press,shots:()=>shots};
}
test('a hidden result that still owns focus cannot intercept O',()=>{
  const {press,result,PH}=camera();
  result.hidden=true;
  press('o','BUTTON',true);
  assert.equal(PH.on,false);
});
test('the open result protects the shutter and Escape dismisses it first',()=>{
  const {press,result,PH,shots}=camera();
  press('Enter');press('o');
  assert.deepEqual([shots(),PH.on,result.hidden],[0,true,false]);
  press('Escape','INPUT',true);
  assert.deepEqual([PH.on,result.hidden],[true,true]);
  assert.equal(result.children.length,0);
  press('Escape');
  assert.equal(PH.on,false);
});
test('text fields and smash mode still keep their own keys',()=>{
  const {press,result,PH,G}=camera();
  result.hidden=true;
  for(const tag of ['TEXTAREA','INPUT','SELECT'])press('o',tag);
  assert.equal(PH.on,true);
  G.SM.on=true;press('p');assert.equal(PH.on,true);
});

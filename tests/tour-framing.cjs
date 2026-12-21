// Use the game's Three.js camera and mission predicates. No rendering or saved game required.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const THREE=require('../three.min.js');
const source=fs.readFileSync(path.resolve(__dirname,'../tour.js'),'utf8');
const block=(from,to)=>{
  const start=source.indexOf(from),end=source.indexOf(to,start);
  assert.ok(start>=0&&end>start,from);
  return source.slice(start,end);
};
const translations=new Map();
const window={I18N:{L(ko,en){translations.set(ko,en);return ko;}}};
const missions=new Function('window',block(source.includes('const L=(ko,en)')?'const L=(ko,en)':'const SNAPS=[','\n];')+'\n];return SNAPS;')(window).filter(m=>m.lm);
const check=new Function('G','THREE','P','S','POS','SNAPS','hour',
  'const realSeason=()=>"summer", today=()=>"today";\n'+block('function inFrame(','function shoot(')+'\nreturn snapCheck();');
function shoot(m,range,center){
  const camera=new THREE.PerspectiveCamera(55,16/10,.1,1000);
  const G={camera,hAt:()=>0,BASE:0,wday:()=>1};
  const P=()=>({x:range,z:0});
  camera.position.set(range+10,4,0);
  camera.lookAt(center?0:range+30,2,0);
  camera.updateMatrixWorld();
  const saved={snap:{}},pos={[m.lm]:{c:[0,0]}};
  const hour=()=>m.id==='walkroad'?19:m.id==='kjgarden'?12:22;
  return check(G,THREE,P,saved,pos,[m],hour).length;
}
test('only a framed landmark within the mission radius counts',()=>{
  assert.ok(missions.length>=10);
  for(const m of missions){
    assert.equal(shoot(m,Math.hypot(40,10),false),0,m.id);
    assert.equal(shoot(m,Math.hypot(40,10),true),1,m.id);
    assert.equal(shoot(m,m.dist+1,true),0,m.id);
  }
});
test('the notebook gives the distance and camera instruction in both languages',()=>{
  for(const m of missions){
    assert.ok(m.hint.includes(m.dist+'m')&&m.hint.includes('화면'),m.id);
    const en=translations.get(m.hint);
    assert.ok(en?.includes(m.dist+' m')&&/center/i.test(en),m.id);
  }
});

// node tests/persona-restore.cjs
// Use the actual RPGSave extension. No timer may run between restore and an immediate second save.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'..','persona.js'), 'utf8');
let ext;
const player = {major:'화학부',tt:[{code:'001'}]};
const rpg = {started:true,role:'student',dept:'사회복지학과'};
const store = new Map();
const ctx = vm.createContext({
  __g:{P:player,npcs:[],COURSES:[]}, __rpg:rpg, __rpgw:{}, RPG:{_:{}}, RPGX:{},
  RPGSave:{ register(k,hook) { if (k === 'persona') ext = hook; } },
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  document:{getElementById:k=>k === 'psStyle'?{}:null,querySelector:()=>null,addEventListener(){}},
  MutationObserver:class { observe(){} }, addEventListener(){}, setTimeout(){}, setInterval(){}, console
});
ctx.window = ctx;
vm.runInContext(source,ctx);
assert(ext && ctx.Persona.ready);
const data = {...ext.collect(),born:1780058910123,chosen:true,major:{college:'자연과학대학',dept:'화학부'}};
ext.apply(data);
assert.equal(rpg.dept,player.major,'restore student department before the first timer tick');
assert.equal(ext.collect().born,data.born,'preserve the original date in milliseconds');
assert.equal(JSON.parse(store.get('gwanak.persona.v1')).born,data.born);
assert.deepEqual(player.tt,[{code:'001'}]);
rpg.dept = '수리과학부';
rpg.role = 'prof';
ext.apply(data);
assert.equal(rpg.dept,'수리과학부','a professor has a separate department');
rpg.role = 'student';
player.major = rpg.dept;
ext.apply(data);
assert.equal(rpg.dept,player.major,'a stale extension must not override the chosen major');
ext.apply({...data,major:null});
assert.equal(rpg.dept,player.major);
console.log('PASS immediate student department and full timestamp, professor and other major intact');

// node tests/legend-journal.cjs
// Read a v1 journal with steps that no longer exist. Never migrate, delete or reward them.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const noop = () => {};
const key = 'gwanak-legends-v1';
const progress = {v:1, seed:123, done:{solved:{day:3}}, flags:{keep:true},
  step:{old:29,invalid:-1,live:0,other:1},mem:{solved:{t:'Saved note'}}};
const store = new Map([[key,JSON.stringify(progress)]]);
const warn = [], panel = {innerHTML:''};
const ctx = {
  RPG:{_:{R:{role:'student'}}}, location:{search:''}, navigator:{webdriver:true},
  console:{warn:(...args)=>warn.push(args.join(' '))}, performance:{now:()=>1000},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  document:{getElementById:id=>id==='lg-pp'?panel:null,addEventListener:noop},
  addEventListener:noop, setTimeout:noop, setInterval:noop, clearInterval:noop
};
ctx.window = ctx;
vm.runInNewContext(read('legends.js'), ctx, {filename:'legends.js'});
const g = {P:{x:1,z:0,quests:[{title:'Keep me'}]},hourOf:()=>12,dayIdx:()=>4,dateOf:()=>'3/6',hAt:()=>0};
const book = ctx.Legends;
ctx.RPG.init(g);
book.add({id:'sample',name:'Campus',legends:['old','invalid','live','other','solved','secret'].map(id=>({
  id,name:id+' name',teaser:'A rumor',lore:'Description',src:'Source text',
  steps:[{at:{c:[20,0]},title:'First step'},{at:{c:[40,0]},title:'Second step'}]
}))});
const before = store.get(key);
book.render();
assert.match(panel.innerHTML,/old name/);
assert.match(panel.innerHTML,/기록은 보관됩니다/);
assert.doesNotMatch(panel.innerHTML,/data-nav="(?:old|invalid)"/);
assert.doesNotMatch(panel.innerHTML,/secret name/);
assert.match(panel.innerHTML,/data-nav="live"/);
assert.match(panel.innerHTML,/data-nav="other"/);
assert.match(panel.innerHTML,/solved name/);
assert.equal(g.P.quests.length,3);
assert.match(ctx.RPG.hint(),/live name/);
assert.deepEqual(warn,[]);
book.filter({tab:'today'});
book.render();
assert.doesNotMatch(panel.innerHTML,/data-nav="(?:old|invalid)"/);
assert.match(panel.innerHTML,/data-nav="live"/);
assert.equal(book.fire('old'),false);
assert.equal(book.fire('invalid'),false);
assert.equal(store.get(key),before);
for(const k of ['step','flags','mem','done']) assert.deepEqual(JSON.parse(JSON.stringify(book.S[k])),progress[k]);
console.log('PASS journal rendering, active quest hints and preserved records');

// Search only what the player is allowed to read, in either the original or display language.
const labels = {'solved name':'The Observatory','secret name':'Unrevealed Title','Description':'A clear night'};
ctx.I18N = {lang:'en', t:s=>labels[s]||s};
function find(q) {
  book.filter({tab:'legend',q});
  book.render();
  return panel.innerHTML;
}
assert.match(find('THE OBSERVATORY'),/solved name/);
assert.match(find('solved name'),/solved name/);
assert.match(find('clear night'),/solved name/);
assert.doesNotMatch(find('Unrevealed Title'),/class="it /);
assert.doesNotMatch(find('secret name'),/class="it /);
ctx.I18N.lang='ko';
assert.match(find('solved name'),/solved name/);
assert.equal(store.get(key),before);
console.log('PASS original and localized searches without revealing locked entries');

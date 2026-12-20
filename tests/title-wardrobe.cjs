// node tests/title-wardrobe.cjs — real title selector with a minimal DOM.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const source = fs.readFileSync("titles.js", "utf8");
const parts = JSON.parse(fs.readFileSync("avatar-assets/manifest.json")).parts.map(p => p.id);
function session(previous) {
  const events = {}, ids = {};
  const elem = () => ({
    setAttribute(){}, addEventListener(k,f){events[k] = f;}, appendChild(){},
  });
  let saved;
  const env = {
    document:{head:elem(),body:elem(),createElement:elem,getElementById:k => ids[k] ||= elem()},
    localStorage:{getItem:() => JSON.stringify(previous),setItem:(k,v) => {saved = JSON.parse(v);}},
    navigator:{webdriver:true},setInterval(){},setTimeout(f){f();},clearTimeout(){},addEventListener(){},
    __rpg:{started:true}, RPGX:{_story:{S:{titles:["old"],title:"old"}}},
  };
  env.window = env;
  vm.runInNewContext(source,env);
  const t = env.Titles;
  const select = pos => events.click({target:{closest:() => ({dataset:{pos}})}});
  const which = () => ids["ttp-cur"].innerHTML.match(/data-pos="([ud])" class="on"/)?.[1];
  t.open();
  return {t, select, which, saved:() => saved, env};
}
const a = session({v:1, c:{cos:9, outfit:3, rnd:2},got:{meal5:1234}});
assert.equal(a.which(),"u");
a.select("d");
assert.equal(a.which(),"d","Below name must work without the old Custom module");
assert.equal(a.t.posOf({acc:a.t.positionToken()}),"d");
assert.equal(a.t.posOf({acc:"k00000u"}),"u");
assert.equal(a.t.posOf({av1:"abcd"}),"u");
assert.equal(a.t.posOf({acc:"kabc00d"}),"d","old player label");
a.t.recordOutfit(parts.slice(0,4));
a.t.recordOutfit(parts.slice(0,4));
assert.equal(a.t.value("outfit"),5);
assert.equal(a.t.value("cos"),13,"count distinct parts, keep old progress");
assert.equal(a.t.value("rnd"),2);
const b = session(a.saved());
assert.equal(b.which(),"d");
assert.equal(b.t.S.got.meal5,1234);
b.t.recordOutfit(parts.slice(0,4));
assert.equal(b.t.value("cos"),13,"same parts after reload");
b.t.recordOutfit(parts.slice(2,6));
assert.equal(b.t.value("cos"),15);
b.select("u");
assert.equal(b.which(),"u");
assert.equal(b.t.posOf({acc:b.t.positionToken()}),"u");
assert.equal(b.env.RPGX._story.S.title,"old");
const c = session();
c.env.__rpg.started = false;
c.t.recordOutfit(parts.slice(0,4));
assert.equal(c.t.value("outfit"),0,"no student in a menu preview");
c.env.__rpg.started = true;
for(let i=0;i<parts.length;i+=4)c.t.recordOutfit(parts.slice(i,i+4));
assert.ok(c.t.value("cos")>=50 && c.t.value("outfit")>=20);
const data=c.saved();
c.t.apply({v:1,c:{},got:{}});
assert.equal(c.t.value("cos"),0,"separate character");
c.t.apply(data);
assert.ok(c.t.value("cos")>=50);
console.log("PASS title positioning and wardrobe progress, including legacy counters, reload and restore");

// Apply a real server bundle without changing pages, then trigger another local write.
const net = fs.readFileSync("net.js","utf8");
const extract = (i,j) => {
  const begin=net.indexOf(i), end=net.indexOf(j,begin);
  assert(begin>=0 && end>begin);
  return net.slice(begin,end);
};
const receipt = extract("const LS_SKIP =", "function myLook()") + extract("function applyBlob(", "/* 새로 고");
const transferred = session({v:1,c:{outfit:2,cos:4},got:{meal5:5}});
const db = new Map(), ledger="gwanak-titles-v1";
const take = transferred.env, incoming={v:1,c:{outfit:18,cos:14},got:{meal30:17},worn:parts.slice(0,4),tagPosition:"d"};
let accepted = true;
Object.assign(take,{localStorage:{
  get length(){return db.size;}, key:i=>Array.from(db.keys())[i],
  getItem:k=>db.get(k)??null, setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
}, ST:{},me:{id:"test"},G:{toast(){}}, saveST(){}, PENDING:"pending",RS:()=>({apply:()=>accepted}),setTimeout:()=>{}});
vm.runInNewContext("let holdSave=false;"+receipt,take);
const send = (ls,lsFull=false) => take.applyBlob(JSON.stringify({ls,lsFull,rpg:{character:{role:"student"}}}),1);
send({[ledger]:JSON.stringify(incoming)},true);
assert.equal(JSON.parse(db.get(ledger)).c.outfit,18,"storage contains the received counter");
assert.equal(transferred.t.value("outfit"),18,"in-memory counters must follow a successful server load");
assert.equal(transferred.t.has("meal30"),true);
assert.equal(transferred.t.has("meal5"),false);
assert.equal(transferred.t.posOf({acc:transferred.t.positionToken()}),"d");
transferred.t.recordOutfit(parts.slice(0,4));
assert.equal(transferred.t.value("cos"),14);
assert.equal(transferred.t.value("outfit"),19);
send({});
assert.equal(transferred.t.value("outfit"),19,"a partial reply with no titles makes no change");
accepted=false;
send({[ledger]:JSON.stringify({v:1,c:{outfit:100},got:{}})});
assert.equal(transferred.t.value("outfit"),19,"a rejected game save must not replace the title counters");
accepted=true;
send({[ledger]:"{"});
assert.equal(transferred.t.value("outfit"),19,"a malformed ledger is ignored");
take.RPGX._story.S.titles = [transferred.t.name("meal5")];
send({},true);
assert.equal(transferred.t.has("meal5"),true,"keep earned names even in old character-only saves");
assert.equal(transferred.t.has("meal30"),false);
assert.equal(transferred.t.value("outfit"),0,"a full character switch must not mix counters");
assert.equal(transferred.t.posOf({acc:transferred.t.positionToken()}),"u");
console.log("PASS server load without page refresh, partial and rejected transfers");

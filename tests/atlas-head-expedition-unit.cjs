"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root,file),"utf8");
const file = "atlas-head-expedition.json", id = "atlas0_head_expedition", item = "atlas0_scale_model";
const pack = JSON.parse(read("legends/"+file)), legend = pack.legends[0];
const index = JSON.parse(read("legends/index.json"));
assert.equal(index.packs.filter(x=>x===file).length,1);
assert.deepEqual(legend.steps.map(s=>s.at.dong),["138","301","62","63","138"]);
const flags = legend.steps.slice(1,4).map(s=>s.choices[0].flag);
assert.equal(new Set(flags).size,3);
assert.deepEqual(legend.steps[4].choices[0].need.flag,flags);
function translations(obj) {
  if (!obj || typeof obj !== "object") return;
  if (Array.isArray(obj)) return obj.forEach(translations);
  for (const [k,v] of Object.entries(obj)) {
    if(k==="en") continue;
    if(typeof v==="string" && /[가-힣]/.test(v)) {
      assert.equal(typeof obj.en?.[k],"string",k+" needs English");
      assert.ok(obj.en[k].trim().length);
    } else translations(v);
  }
}
translations(pack);
const source=read("legends.js"), ls=new Map(), awards={items:[],xp:0,titles:[]}, buttons=[];
const buildings=new Map(["138","301","62","63"].map((d,i)=>[d,{c:[i*100,0],label:d,door:i}]));
function boot() {
  const G={P:{x:0,z:0,quests:[],pay:0,rep:0},BYDONG:buildings,NODES:[...buildings.values()].map(b=>b.c),
    dayIdx:()=>1,cardOpen:()=>{buttons.length=0;},closeCard:()=>{buttons.length=0;},
    act:(label,fn)=>buttons.push({label,fn}),toast:()=>{},post:()=>{},badge:()=>{},renderBuildingCard:()=>{}};
  const C={console,Date,performance:{now:()=>100000},location:{search:"?legend=1"},navigator:{webdriver:false},
    document:{getElementById:()=>null,addEventListener:()=>{}},localStorage:{getItem:k=>ls.get(k)??null,setItem:(k,v)=>ls.set(k,v)},
    setTimeout:()=>0,setInterval:()=>0,clearInterval:()=>{},addEventListener:()=>{},RPG:{_:{R:{role:"grad"},xp:n=>awards.xp+=n}},
    RPGX:{_:{ITEMS:{},give:id=>awards.items.push(id)},_story:{S:{titles:awards.titles}}}};
  C.window=C;vm.createContext(C);new vm.Script(source,{filename:"legends.js"}).runInContext(C);
  C.RPG.init(G);C.Legends.add(JSON.parse(JSON.stringify(pack)));
  const at=(dong)=>{buttons.length=0;const b=buildings.get(dong);G.P.inside=b;[G.P.x,G.P.z]=b.c;C.RPG.bcard(b);return buttons.slice();};
  const click=(label)=>{const btn=buttons.find(b=>b.label.includes(label));assert.ok(btn,"missing "+label);btn.fn();};
  const visit=(i)=>{const step=legend.steps[i];at(step.at.dong);click(step.title);click(step.choices[0].label);G.closeCard();};
  return {C,G,at,click,visit};
}
let t=boot();
assert.equal(t.at("301").length,0,"cannot start from the first fragment");
t.visit(0);
assert.equal(t.C.Legends.S.step[id],1);
assert.equal(t.at("62").length,0,"out-of-order fragment refused");
t.visit(1);
assert.equal(t.C.Legends.S.flags[flags[0]],true);
assert.equal(t.C.Legends.S.step[id],2);
t=boot();
assert.equal(t.C.Legends.S.step[id],2,"resume from real storage");
assert.equal(t.C.Legends.S.flags[flags[0]],true);
assert.equal(t.at("301").length,0,"previous fragment cannot be collected twice");
t.visit(2);t.visit(3);
assert.ok(flags.every(f=>t.C.Legends.S.flags[f]));
assert.equal(t.C.Legends.S.step[id],4);
delete t.C.Legends.S.flags[flags[1]];
t.at("138");t.click(legend.steps[4].title);t.click(legend.steps[4].choices[0].label);
assert.equal(t.C.Legends.S.step[id],4,"missing fragment blocks final reward");
assert.equal(awards.items.length,0);
t.C.Legends.S.flags[flags[1]]=true;
t.click(legend.steps[4].choices[0].label);
assert.ok(t.C.Legends.S.done[id]);
assert.deepEqual(awards.items,[item]);
assert.ok(awards.titles.includes(legend.reward.title));
assert.ok(t.C.Legends.S.mem[id]);
const xp=awards.xp;
t=boot();
assert.ok(t.C.Legends.S.done[id],"completion persists");
assert.equal(t.at("138").length,0,"no repeat claim");
assert.deepEqual(awards.items,[item]);
assert.equal(awards.xp,xp);
console.log("PASS: Atlas pack registration, bilingual fields, actual Legends engine ordered fragments, reload, locked final reward and one-time completion");

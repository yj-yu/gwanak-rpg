// node tests/continue-slot.cjs
// The title must choose by save time, not by the order of the slots.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../menus.js"),"utf8");
const start=source.indexOf("function savedTime("),end=source.indexOf("/* ─",start);
assert.ok(start>=0&&end>start);
const first=source.indexOf("function lastSave("),last=source.indexOf("function hasContinue(",first);
assert.ok(first>=0&&last>first);
const choose=new Function("SAVE","showTitle","toast","L","document",
  source.slice(first,last)+source.slice(start,end)+"\ncontinueLast();");
const unexpected=()=>assert.fail("unexpected fallback while loading a valid slot");
const auto={slot:"auto",role:"student",savedAt:"2026-12-16T04:00:00.000Z"};
const manual={slot:"1",role:"student",savedAt:"2026-12-16T13:00:01+09:00"};
const legacy={slot:"2",role:"student",savedAt:Date.parse(manual.savedAt)+1};
const empty={slot:"3",savedAt:legacy.savedAt+1000};
for(const [slots,expected] of [
  [[auto,manual],"1"],[[auto,manual,legacy,empty],"2"],
  [[{...auto,savedAt:null},manual],"1"],[[auto,{...manual,savedAt:auto.savedAt}],"auto"],
  [[manual,{...auto,savedAt:legacy.savedAt}],"auto"]
]){
  const loaded=[];
  choose(()=>({list:()=>slots,load:s=>{loaded.push(s);return true;}}),unexpected,unexpected);
  assert.deepEqual(loaded,[expected]);
}
// A failed load must return to the title instead of silently starting over.
for(const slots of [[manual,auto],[],[empty]]){
  const seen=[];
  choose(()=>({list:()=>slots,load:s=>{seen.push(s);return false;}}),
    ()=>seen.push("title"),()=>seen.push("warning"),ko=>ko,{querySelectorAll:()=>[]});
  assert.deepEqual(seen,slots.includes(manual)?["1","title","warning"]:["title","warning"]);
}
console.log("PASS: Continue selects the newest valid role across ISO and legacy slots");

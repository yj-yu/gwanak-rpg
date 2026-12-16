// node tests/continue-slot.cjs
// The title must choose by save time, not by the order of the slots.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../menus.js"),"utf8");
const start=source.indexOf("function savedTime("),end=source.indexOf("/* ─",start);
assert.ok(start>=0&&end>start);
const choose=new Function("SAVE","G","toast",source.slice(start,end)+"\ncontinueLast();");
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
  choose(()=>({list:()=>slots,load:s=>loaded.push(s)}),{},()=>{});
  assert.deepEqual(loaded,[expected]);
}
console.log("PASS: Continue selects the newest valid role across ISO and legacy slots");

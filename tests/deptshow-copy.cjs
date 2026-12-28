// node tests/deptshow-copy.cjs
// Execute the same language scripts the browser would select, then open every card.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const source=read("deptshow.js");
function cards(lang){
  const scripts=[],out=[],env=vm.createContext({
    URLSearchParams,location:{search:"?lang="+lang},addEventListener(){},
    MutationObserver:class{observe(){}},
    document:{readyState:"loading",documentElement:{},head:{appendChild(){}},
      addEventListener(){},getElementById(){},createElement(){return {};},
      write:s=>scripts.push(...Array.from(s.matchAll(/src="([^"?]+)/g),m=>m[1]))},
    __g:{cardOpen(...row){out.push(row);},act(){}}
  });
  env.window=env;
  vm.runInContext(read("i18n.js"),env,{filename:"i18n.js"});
  assert.equal(scripts.length,lang==="ko"?0:2);
  for(const f of scripts)vm.runInContext(read(f),env,{filename:f});
  vm.runInContext(source,env,{filename:"deptshow.js"});
  const d=env.DeptShow,seen=new Set();
  for(const row of d.LIST){
    assert(d.view(row[0]));
    assert.equal(out.at(-1)[0],row[1]+" "+row[2][lang==="en"?1:0]);
    for(const pair of row.slice(4,7)){
      const ko=pair[0],text=lang==="en"?pair[1]:ko;
      assert(text&&(/[가-힣]/.test(text)===(lang==="ko")),row[0]);
      const esc=text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
      assert(out.at(-1)[2].includes(esc),row[0]);
      seen.add(text);
    }
  }
  assert.equal(d.count(),d.LIST.length);
  return {out,seen};
}
const ko=cards("ko"),en=cards("en");
assert(ko.out.length>=37&&ko.out.length===en.out.length);
for(const text of en.seen)assert(!source.includes(JSON.stringify(text)),"English card text also ships in the Korean boot script");
console.log("PASS",ko.out.length,"cards per language, no English blurbs in the Korean payload");

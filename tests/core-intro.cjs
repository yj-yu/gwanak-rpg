// node tests/core-intro.cjs
// The 250 ms progress check must not replace a button under focus or a finger.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../core-loop.js"),"utf8");
const anchor="window.CoreLoop={get S()";
assert(src.includes(anchor));
let writes=0;
const byId=new Map(),calls=[],warnings=[];
function create(){
  return {classList:{toggle(){},add(){},remove(){}},style:{},remove(){},setAttribute(){},
    set innerHTML(html){
      this.content=html;
      if(this.id!=="core-pill")return;
      writes++;this.nodes={".cl-pmain":{setAttribute(k,v){this[k]=v;}}};
      for(const name of ["go","skip"]){
        const sel='[data-a="'+name+'"]';
        if(html.includes(sel.slice(1,-1)))this.nodes[sel]={};
      }
    },
    querySelector(s){return this.nodes[s]||null;}
  };
}
const document={readyState:"loading",hidden:false,createElement:create,
  getElementById:id=>byId.get(id),body:{appendChild(e){byId.set(e.id,e);},classList:{add(){},remove(){}}}};
const w={document,navigator:{webdriver:true},location:{search:"?server=off&core=1"},
  __uiPrefs:{calm:true},__g:{P:{x:100,z:99},SU:{c:[20,40]},JAHA:{p:[[91,13]]}},
  __rpg:{started:true,role:"student",lv:1,xp:0},Explore:{HAE:[{c:[1,2]}]},
  QuestNav:{track:k=>calls.push("track "+k),autoTo:k=>calls.push("go "+k)},
  console:{warn(...a){warnings.push(a.map(String).join(" "));}},
  localStorage:{getItem(){return null;},setItem(){}},setTimeout(){return 1;},clearTimeout(){},addEventListener(){}};
w.window=w;
vm.runInNewContext(src.replace(anchor,"G=window.__g;window.introTest={introTick,pill,navGoals};"+anchor),w);
const {introTick,pill,navGoals}=w.introTest;
const step=()=>introTick({}),intro=()=>w.CoreLoop.S.intro;
const target=()=>navGoals().find(q=>q.id==="core:intro");
step();
const panel=byId.get("core-pill"),main=()=>panel.querySelector(".cl-pmain");
assert(!panel.hidden&&panel.content.includes("1/4"));
const start=writes,focus=main(),go=panel.querySelector('[data-a="go"]');
for(let i=0;i<240;i++)step();
console.log("unchanged",writes-start);
assert.equal(main(),focus,"unchanged progress dropped keyboard focus");
assert.equal(panel.querySelector('[data-a="go"]'),go);
assert.equal(writes,start);
go.onclick();assert.deepEqual(calls.slice(-2),["track core:intro","go core:intro"]);
assert.equal(focus["aria-expanded"],"true");
main().onclick();assert(intro().min);assert.equal(main(),focus);assert.equal(focus["aria-expanded"],"false");
const folded=main();step();assert.equal(main(),folded);
main().onclick();assert(!intro().min);assert.equal(main(),focus);assert.equal(focus["aria-expanded"],"true");
assert.equal(target().x,1);
w.Explore.HAE[0].c=[106,99];assert.equal(target().x,106);
step();assert.equal(intro().step,1);assert(panel.content.includes("2/4"));
introTick({met:1});assert.equal(intro().step,2);assert(panel.content.includes("셔틀"));
for(const [style,text,x] of [["social","학생회관 가 보기",20],["achieve","학식 먹기",20],["story","자하연",91],["explore","셔틀",undefined]]){
  intro().style=style;pill();
  assert(panel.content.includes(text));assert.equal(target()?.x,x);
}
introTick({rides:1});assert(panel.content.includes("4/4"));
w.CoreLoop.S.day.opened=true;step();assert(panel.hidden&&intro().done);
w.CoreLoop.reset();step();
panel.querySelector('[data-a="skip"]').onclick();
assert(intro().done&&intro().skipped&&panel.hidden);
assert.deepEqual(warnings,[]);
console.log("PASS persistent buttons, current destinations, all four styles and completion");

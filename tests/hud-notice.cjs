// node tests/hud-notice.cjs — 실제 화면 안내 관찰자에 글 분리와 아이콘 삽입이 만든 연속 변경을 전달한다.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"..","ui-refine.js"),"utf8");
const body=src.slice(src.indexOf("const DOT="),src.indexOf("/* 7.",src.indexOf("function watch()")));
let cb;
class Observer {
  constructor(fn){cb=fn}
  observe(el,opts){assert(opts.childList&&opts.characterData&&opts.subtree)}
}
const hits=[];
function line(id){
  return {id,dataset:{},nodeType:1,children:[],closest:()=>null,
    querySelectorAll(){hits.push(id);return []},
    insertBefore(span,next){this.children.splice(this.children.indexOf(next),0,span)}};
}
function text(el,value){
  const t={nodeType:3,nodeValue:value,parentNode:el,splitText(at){
    const rest=text(el,this.nodeValue.slice(at));this.nodeValue=this.nodeValue.slice(0,at);
    el.children.splice(el.children.indexOf(this)+1,0,rest);return rest;
  }};return t;
}
const doc={createElement:()=>({}),createTreeWalker(el){
  const texts=el.children.filter(n=>n.nodeType===3);
  return {nextNode:()=>texts.shift()};
}};
const a=line("hx-now"),b=line("hint");
new Function("document","NodeFilter","MutationObserver","$","svg",body+"\nwatch();")(
  doc,{SHOW_TEXT:4},Observer,id=>id===a.id?a:id===b.id?b:null,k=>"<"+k+">");
hits.length=0;
const t=text(a,"📚 수업 \u00b7 🚌 셔틀 🏆 순위");
a.children.push(t);
b.children.push(text(b,"말 걸기"));
const records=(...targets)=>targets.map(target=>({target}));
cb(records(a,t,t,a));
hits.length=0;
cb(records(a,t,t,a,b,b,{nodeType:3,parentNode:null}));
assert.deepEqual(hits,["hx-now","hint"],"한 묶음에서 같은 줄을 연이어 다시 훑었다");
const printed=()=>a.children.map(n=>n.innerHTML??n.nodeValue).join("");
assert.equal(printed(),"<book> 수업, <bus> 셔틀 <rank> 순위");
hits.length=0;
cb(records(a,b,t));
assert.deepEqual(hits,["hx-now","hint","hx-now"],"별도 변경과 중간에 다른 줄이 끼면 다시 확인");
assert.equal(printed(),"<book> 수업, <bus> 셔틀 <rank> 순위");
const sep=text(b,"🚌 📚 \u00b7 수업");
b.children=[sep];
cb(records(b,b,sep,sep));
assert.equal(b.children.map(n=>n.innerHTML??n.nodeValue).join(""),"<bus> 📚, 수업","구분 기호가 붙은 다음 글은 아이콘으로 바꾸지 않음");
console.log("HUD notice OK");

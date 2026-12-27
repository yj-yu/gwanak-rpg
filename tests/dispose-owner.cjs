// node tests/dispose-owner.cjs
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const src=fs.readFileSync(path.resolve(__dirname,"..","mem-diet.js"),"utf8");
const a=src.indexOf("function retireTextures("),b=src.indexOf("function start(){",a);
const retire=a<0?()=>{}:new Function(src.slice(a,b)+"\nreturn retireTextures;")();
function run(witness){
  const map=new T.Texture(),label=new T.Texture(),other=new T.Texture(),target=new T.Texture();
  let events=0,stale=0;
  const props=new WeakMap(),renderer={properties:{get:x=>props.get(x)||{},remove:x=>props.delete(x)}};
  const app=()=>events++,old=e=>{if(props.get(e.target)?.__webglInit)stale++;};
  const records=[{t:{deref:()=>undefined}}];
  for(const t of [other,label,map,target]){
    if(t===other||t===label||!witness)t.addEventListener("dispose",app);
    if(t===label||t===map){
      props.set(t,{__webglInit:true});t.addEventListener("dispose",old);
    }
    records.push({t:new WeakRef(t)});
  }
  props.set(target,{__webglTexture:{}});
  target.addEventListener("dispose",app);
  retire(renderer,records);
  assert.equal(events,0);
  assert.equal(props.has(target),true);
  if(witness)assert(!label.hasEventListener("dispose",old));
  for(const t of [map,label,other,target])t.dispose();
  console.log("stale disposal",stale,"application handlers",events);
  assert.equal(stale,0);
  assert.equal(events,witness?3:4);
}
run(false);run(true);assert(a>=0&&b>a);

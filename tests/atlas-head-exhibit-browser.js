"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});try{
  const p=await browser.newPage({viewport:{width:960,height:720}});
  await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0",{waitUntil:"commit",timeout:120000});
  await p.waitForFunction(()=>window.AtlasHeadExhibit?.refresh&&window.Legends?.loaded&&window.__g?.P&&document.getElementById("loading")?.hidden,null,{timeout:300000});
  const result=await p.evaluate(()=>{
    const A=AtlasHeadExhibit,S=Legends.S,G=__g,id="atlas0_head_expedition";
    const keys=["atlas0_optical","atlas0_acoustic","atlas0_shell"];
    const saved={step:{...S.step},done:{...S.done},flags:{...S.flags},x:G.P.x,z:G.P.z,inside:G.P.inside};
    const out=[];
    try{
      delete S.done[id];for(const k of keys)S.flags[k]=true;
      G.P.inside=null;
      for(const [stage,dong,kind] of [[1,"301","optical"],[2,"62","acoustic"],[3,"63","shell"],[4,"138","head"]]){
        S.step[id]=stage;const b=G.BYDONG.get(dong);
        if(!b)throw Error("missing building "+dong);
        [G.P.x,G.P.z]=b.c;
        const root=A.refresh();
        if(!root)throw Error("no exhibit at "+dong);
        out.push({name:root.name,attached:root.parent===G.scene,expected:kind,finite:Number.isFinite(root.position.y)});
      }
      S.done[id]=true;delete S.step[id];
      if(A.refresh()?.name!=="atlas0-head")throw Error("completed exhibit missing");
      G.P.inside={};if(A.refresh()!==null)throw Error("indoors exhibit visible");
    }finally{
      S.step=saved.step;S.done=saved.done;S.flags=saved.flags;
      G.P.x=saved.x;G.P.z=saved.z;G.P.inside=saved.inside;A.clear();
    }
    return out;
  });
  assert.equal(result.length,4);
  for(const x of result)assert.ok(x.attached&&x.finite&&x.name==="atlas0-"+x.expected,JSON.stringify(x));
  console.log("PASS: Atlas virtual fragments and reconstructed head at real campus buildings");
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

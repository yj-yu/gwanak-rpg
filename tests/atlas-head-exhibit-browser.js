"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});try{
  const fs=require("node:fs"),path=require("node:path");
  const p=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[];
  p.on("pageerror",e=>{errors.push(e.message);if(errors.length>20)errors.shift();});
  // Keep the real idle loader and campus, but remove unrelated optional modules
  // from this test fixture. Assert the production registration before doing so.
  const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
  const idle=/(<script src="idle-mods\.js" data-idle=")([^"]+)(")/;
  const match=html.match(idle);
  assert.ok(match&&match[2].split(/\s+/).filter(x=>x==="atlas-head-exhibit.js").length===1,
    "Atlas must be registered exactly once in the production idle loader");
  const focused=html.replace(idle,(_,a,list,b)=>a+"atlas-head-exhibit.js"+b);
  await p.route("http://game.local/index.html?*",r=>r.fulfill({contentType:"text/html",body:focused}));
  await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0",{waitUntil:"commit",timeout:120000});
  try{
    await p.waitForFunction(()=>window.__g?.P&&window.Legends&&document.getElementById("loading")?.hidden,null,{timeout:240000});
    await p.evaluate(()=>Legends.load());
    await p.waitForFunction(()=>window.AtlasHeadExhibit?.refresh&&window.IdleMods?.done.includes("atlas-head-exhibit.js")&&window.Legends?.loaded,null,{timeout:120000});
  }catch(e){
    console.error("Atlas startup diagnostics:",JSON.stringify(await p.evaluate(()=>({
      world:!!window.__g?.P,loading:document.getElementById("loading")?.hidden,
      legends:!!window.Legends,loaded:window.Legends?.loaded,
      exhibit:!!window.AtlasHeadExhibit,modules:window.IdleMods?.done,
      loadMessage:document.getElementById("loadmsg")?.textContent
    })).catch(()=>null)),errors);
    throw e;
  }
  const result=await p.evaluate(()=>{
    const A=AtlasHeadExhibit,S=Legends.S,G=__g,id="atlas0_head_expedition";
    const keys=["atlas0_optical","atlas0_acoustic","atlas0_shell"];
    if(!Legends.L.legends.some(l=>l.id===id))throw Error("Atlas quest pack did not load");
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
        const {x,y,z}=root.position;
        const place=Legends.place({dong,r:35});
        if(!place||!G.walkable(x,z)||G.buildingAt(x,z,0)||Math.abs(y-G.hAt(x,z)-.08)>1e-5)throw Error("unsafe exhibit at "+dong);
        if(!(Math.hypot(x-place.c[0],z-place.c[1])<35||(place.door&&Math.hypot(x-place.door[0],z-place.door[1])<10)))throw Error("exhibit outside quest range at "+dong);
        if(A.refresh()!==root)throw Error("exhibit rebuilt without a stage change");
        out.push({name:root.name,attached:root.parent===G.scene,expected:kind,finite:Number.isFinite(y)});
      }
      S.done[id]=true;delete S.step[id];
      if(A.refresh()?.name!=="atlas0-head")throw Error("completed exhibit missing");
      const completed=A.refresh();
      G.P.inside={};if(A.refresh()!==null||completed.parent!==null)throw Error("indoors exhibit visible");
      G.P.inside=null;if(A.refresh()?.name!=="atlas0-head")throw Error("revisit did not restore head");
      G.P.x+=1000;if(A.refresh()!==null)throw Error("distant exhibit visible");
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

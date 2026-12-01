// NPC 개성 아트웍 & 스타일링 스튜디오(npc-art.js) 브라우저 검증
// 사용: node tests/run.js tests/npcarttest.js [출력폴더]
"use strict";
const {chromium}=require("playwright");
const URL=process.argv[2]+"?wild=off&server=off",OUT=process.argv[3]||".";
const ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"];
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,260)));if(!c)fail++;};

(async()=>{
  const b=await chromium.launch({args:ARGS});
  try{
    const ctx=await b.newContext({viewport:{width:1280,height:720}});
    const p=await ctx.newPage();const errs=[];
    p.on("pageerror",e=>errs.push(e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.NpcArt&&window.NpcArt.ready&&window.ASSETS&&window.ASSETS.ready,null,{timeout:180000});
    const res=await p.evaluate(()=>{
      const n=__g.npcs.find(x=>x.vis)||__g.npcs[0];
      const p1=NpcArt.applyPreset(n,"painter");
      const url=NpcArt.portraitURL(n);
      const opened=NpcArt.openStudio(n,"pre");
      const isOpen=NpcArt.isOpen();
      const cat=__g.CATS&&__g.CATS[0];
      if(cat)NpcArt.setArt(cat,{catHat:"crown",catNeck:"bell"},{quiet:true});
      return {p1,hasUrl:url.startsWith("data:image/png"),opened,isOpen,catArt:!!(cat&&cat.model&&cat.model.userData.awake&&cat.model.userData.awake.userData.catArt)};
    });
    await p.waitForTimeout(350);
    await p.screenshot({path:OUT+"/npc_art_studio.png"});
    await p.evaluate(()=>NpcArt.closeStudio(false));
    ok("브라우저 NPC 프리셋 적용 + 2D 초상화 + 스튜디오 3D/2D 미리보기 + 고양이 3D 소품 정상",
      res.p1&&res.hasUrl&&res.opened&&res.isOpen&&res.catArt,res);
    ok("페이지 오류 없음",errs.length===0,errs);
  }finally{await b.close();}
  process.exit(fail?1:0);
})();

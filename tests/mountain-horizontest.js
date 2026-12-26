// node tests/run.js tests/mountain-horizontest.js 출력폴더
// 산 생태 자료, 능선 나무 요철, 먼 동네가 셰이더 오류 없이 붙고 캠퍼스 안을 침범하지 않는지 본다.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:640,height:400}}),errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("console",message=>{if(/WebGLProgram|\[horizon\]|\[forest\]/.test(message.text()))errors.push(message.text().slice(0,300));});
    await page.goto(process.argv[2]+"?server=off&gfx=high&mode=single&role=student&tut=0",{waitUntil:"domcontentloaded",timeout:120000});
    await page.waitForFunction(()=>window.MountainHorizon?.ready&&MountainTerrain.ecology.ready,null,{timeout:300000});
    const result=await page.evaluate(()=>{
      const read=(mesh,name)=>mesh.geometry.getAttribute(name).array,H=MountainHorizon;
      let inside=0,bad=0;
      for(const mesh of [H.forest,H.town]){
        const p=read(mesh,"iP");
        for(let i=0;i<p.length;i+=4){
          if(!Number.isFinite(p[i]+p[i+1]+p[i+2]+p[i+3]))bad++;
          if(Forest.campAt(p[i],p[i+2])>.5)inside++;
        }
      }
      return {inside,bad,stats:H.stats,season:MountainTerrain.ecology.season,draws:[H.forest,H.town].length};
    });
    console.log(JSON.stringify(result));
    assert.equal(result.bad,0);assert.equal(result.inside,0);
    assert(result.stats.trees>3000&&result.stats.town>1500);
    assert.deepEqual(errors,[]);
    console.log("PASS");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

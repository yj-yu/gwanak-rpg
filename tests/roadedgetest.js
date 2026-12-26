// 경계석, 측구, 노면 마모 점검: node tests/run.js tests/roadedgetest.js <출력폴더>
// 켬과 끔(?roadedge=0&roadwear=0)에서 걷는 높이와 길 그래프가 같은지, 셰이더 오류와 NaN 정점, 그리기 호출 증가가 없는지 본다.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  const read=async extra=>{
    const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/WebGLProgram|shader error|\[ROADS\]/i.test(m.text()))errors.push(m.text().slice(0,300));});
    const url=new URL(process.argv[2]);
    url.search="mode=single&role=student&server=off&tut=0&gfx=low"+extra;
    await page.goto(url.href,{waitUntil:"commit"});
    await page.waitForFunction(()=>window.Roads?.ready,null,{timeout:300000});
    const result=await page.evaluate(()=>{
      const heights=[],[x0,z0,x1,z1]=__g.D.bounds;
      for(let x=x0+20;x<x1;x+=23)for(let z=z0+20;z<z1;z+=23)heights.push(+Roads._dbg.RAS[Math.floor(z-z0)*Roads._dbg.RW_+Math.floor(x-x0)],+Roads.groundHeight(x,z).toFixed(4));
      let meshes=0,bad=0;
      Roads.root.traverse(o=>{
        if(!o.isMesh||!/^roads-(asphalt|sidewalk|plain|decal)$/.test(o.name))return;
        meshes++;if(o.geometry.attributes.position.array.some(v=>!Number.isFinite(v)))bad++;
      });
      return {error:Roads.error,heights,meshes,bad,graph:Roads.stats.graph,edgeKm:Roads.stats.edgeKm};
    });
    await page.close();
    assert.deepEqual(errors,[]);assert.equal(result.error,undefined);assert.equal(result.bad,0,"NaN 정점");
    return result;
  };
  try{
    const on=await read(""),off=await read("&roadedge=0&roadwear=0");
    assert.ok(on.edgeKm>10,"경계석이 없다");assert.equal(off.edgeKm,0);
    assert.deepEqual(on.heights,off.heights,"걷는 높이가 달라졌다");
    assert.deepEqual(on.graph,off.graph,"보행 그래프가 달라졌다");
    // 경계석은 연석과 같은 묶음에 들어간다. 차도가 있으나 표시가 없던 칸에서만 묶음이 새로 생길 수 있다
    assert.ok(on.meshes<=off.meshes+4,`도로 메시 ${off.meshes} → ${on.meshes}`);
    console.log("PASS",{edgeKm:on.edgeKm,meshes:[off.meshes,on.meshes]});
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

// node tests/run.js tests/mobile-signs.cjs
// Build the actual lettering and inspect the image on the material, not
// the source canvas. A phone can receive a snapshot of an empty source.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright"),campus=require("../campus.json");
const file=name=>path.join(__dirname,"..",name);
async function inspect(browser,phone,full){
  const page=await browser.newPage({viewport:phone?{width:360,height:740}:{width:1440,height:960},
    isMobile:phone,hasTouch:phone,userAgent:phone?"Android Mobile":"Desktop"});
  const problems=[];
  page.on("pageerror",e=>problems.push(e.message));
  try{
    await page.route("http://game.local/boards.html*",r=>r.fulfill({contentType:"text/html",
      body:'<meta name="viewport" content="width=device-width"><canvas id="c"></canvas>'}));
    await page.goto("http://game.local/boards.html?server=off&bq=0"+(full?"&mobtex=full":""));
    for(const k of ["three.min.js","perf.js","sign-lettering.js"])await page.addScriptTag({path:file(k)});
    await page.evaluate(D=>{
      const camera=new THREE.PerspectiveCamera();camera.position.set(999,91,999);
      window.__g={D,scene:new THREE.Scene(),camera,B:[{dong:"80",inCampus:true,c:[10,80],door:0},
        {dong:"80-1",inCampus:true,c:[50,160],door:1}],NODES:[[15,80],[50,168]]};
      window.Landmarks={ready:true};window.ASSETS={ready:true};window.RPGX={};
      const make=document.createElement.bind(document);
      window.boards=[];
      document.createElement=(...args)=>{
        const node=make(...args);
        if(node instanceof HTMLCanvasElement)boards.push(node);
        return node;
      };
    },campus);
    await page.addScriptTag({path:file("landmarks2.js")});
    await page.waitForFunction(()=>Landmarks2.ready,null,{timeout:15000});
    const report=await page.evaluate(()=>{
      const {signSlots,numberSlots,bus}=Landmarks2.stats;
      let signs,stones;
      __g.scene.getObjectByName("landmarks2").traverse(m=>{
        const c=m.material?.map?.image;
        if(c?.width!==c?.height||!c)return;
        if(m.isInstancedMesh)stones=c;else signs=c;
      });
      function printed(c,n,cols,h){
        const g=c.getContext("2d"),k=c.width/1024;
        let count=0;
        for(let i=0;i<n;i++){
          const p=g.getImageData(Math.ceil(i%cols*c.width/cols)+1,Math.ceil(Math.floor(i/cols)*h*k)+1,
            Math.floor(c.width/cols)-3,Math.floor(h*k)-3).data;
          let lo=255,hi=0;
          for(let j=0;j<p.length;j+=4)if(p[j+3]){lo=Math.min(lo,p[j]);hi=Math.max(hi,p[j]);}
          if(hi-lo>40)count++;
        }
        return count;
      }
      return {bus,signSlots,numberSlots,guard:!!THREE.__mobGuarded,
        signs:printed(signs,signSlots,2,48),stones:printed(stones,numberSlots,10,1024/21),
        sizes:boards.filter(c=>c.width===c.height&&c.width>=512).map(c=>c.width)};
    });
    const small=phone&&!full,size=small?512:1024;
    console.log({phone,full,...report});
    assert.deepEqual(problems,[]);
    assert.equal(report.guard,small);
    assert(report.bus>0&&report.signSlots>0&&report.numberSlots===2);
    assert.equal(report.signs,report.signSlots);assert.equal(report.stones,report.numberSlots);
    assert.deepEqual(report.sizes,[size,size]);
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    for(const [phone,full] of [[true,false],[false,false],[true,true]])await inspect(browser,phone,full);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
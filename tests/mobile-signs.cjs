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
      const draw=CanvasRenderingContext2D.prototype.fillText;
      window.lettering=[];
      CanvasRenderingContext2D.prototype.fillText=function(text,...args){
        const {e,f}=this.getTransform();
        lettering.push({c:this.canvas,text,e,f});return draw.call(this,text,...args);
      };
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
      const faces=new Set(),stops=Landmarks2.list().filter(s=>s.id==="bus");
      const names=new Map();
      __g.scene.getObjectByName("landmarks2").traverse(m=>{
        const c=m.material?.map?.image;
        if(c?.width!==c?.height||!c)return;
        if(m.isInstancedMesh){stones=c;return;}
        signs=c;
        const {position:p,uv}=m.geometry.attributes;
        for(let i=0;i<p.count;i+=6){
          let x=0,z=0,l=1,r=0,t=1,b=0;
          for(let j=i;j<i+6;j++){
            x+=p.getX(j);z+=p.getZ(j);
            const u=uv.getX(j),v=1-uv.getY(j);
            l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);
          }
          const box=[l,t,r,b].map(a=>Math.round(a*c.width));
          faces.add(box.join(","));
          const stop=stops.find(s=>Math.hypot(s.x-x/6,s.z-z/6)<.05);
          if(stop){
            const lines=lettering.filter(q=>q.c===c&&q.e>box[0]&&q.e<box[2]&&q.f>box[1]&&q.f<box[3]);
            names.set(stop,lines.map(q=>q.text).join("/"));
          }
        }
      });
      function printed(c,n,cols,h,boxes){
        const g=c.getContext("2d"),k=c.width/1024;
        let count=0;
        for(let i=0;i<n;i++){
          const [left,top,right,bottom]=boxes?boxes[i]:
            [Math.ceil(i%cols*c.width/cols),Math.ceil(Math.floor(i/cols)*h*k),
             Math.floor((i%cols+1)*c.width/cols),Math.floor((Math.floor(i/cols)+1)*h*k)];
          const p=g.getImageData(left+1,top+1,right-left-3,bottom-top-3).data;
          let lo=255,hi=0;
          for(let j=0;j<p.length;j+=4)if(p[j+3]){lo=Math.min(lo,p[j]);hi=Math.max(hi,p[j]);}
          if(hi-lo>40)count++;
        }
        return count;
      }
      return {bus,signSlots,numberSlots,guard:!!THREE.__mobGuarded,
        signs:printed(signs,faces.size,0,0,[...faces].map(s=>s.split(",").map(Number))),
        named:names.size,unique:new Set(names.values()).size,
        gate:stops.filter(s=>s.name.endsWith("서울대정문")).sort((a,b)=>a.x-b.x).map(s=>names.get(s)),
        stones:printed(stones,numberSlots,10,1024/21),
        sizes:boards.filter(c=>c.width===c.height&&c.width>=512).map(c=>c.width)};
    });
    const small=phone&&!full,size=small?512:1024;
    console.log({phone,full,...report});
    assert.deepEqual(problems,[]);
    assert.equal(report.guard,small);
    assert(report.bus>0&&report.signSlots>0&&report.numberSlots===2);
    assert.equal(report.named,report.bus);
    assert.deepEqual(report.gate,["서울대정문/5511, 5513, 5516, 5518","서울대정문/5512, 5516, 5518"]);
    assert.equal(report.unique,23);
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
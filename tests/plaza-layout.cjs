// node tests/run.js tests/plaza-layout.cjs
// The normal gate, planted paving and the usable side of the campus map.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180));});
    const lang=process.env.PLAZA_LANG==='en'?'en':'ko';
    await page.goto(process.argv[2]+'?role=student&server=off&gfx=low&tut=0&lang='+lang,{waitUntil:'commit'});
    await page.waitForFunction(()=>window.__g&&document.querySelector('#loading')?.hidden&&
      window.ASSETS?.spots?.mapboard&&window.FUN&&window.GatePlaza?.ready&&window.Landmarks?.ready&&
      window.LibStair?.ready&&window.CentralLib?.ready&&window.GfxBeauty?.stats().flowers>0,null,{timeout:300000});
    const result=await page.evaluate(()=>{
      const g=window.__g,scene=g.scene,T=THREE,board=scene.getObjectByName('gate-mapboard');
      const [x,z]=ASSETS.spots.mapboard[0],[cx,cz,width]=GatePlaza.stats.mark;
      board.updateWorldMatrix(true,true);
      const ray=new T.Raycaster();
      const map=board.children.find(o=>o.material.map);
      const facing=sign=>{
        const origin=board.localToWorld(new T.Vector3(.5*sign,1.45,2*sign));
        const dir=new T.Vector3(0,0,-sign).transformDirection(board.matrixWorld);
        ray.set(origin,dir);
        const hit=ray.intersectObject(board,true)[0];
        return hit?.object===map&&hit.uv.x>.5;
      };
      const overlaps=[];
      const m=new T.Matrix4();
      for(const name of ['gfx-beauty-tufts','gfx-beauty-flowers']){
        const mesh=scene.getObjectByName(name);
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,m);
          const a=m.elements[12],b=m.elements[14];
          if(!m.elements[5])continue;
          if(GatePlaza.onPaving(a,b)||Landmarks.blocksFlowerbed(a,b,0)||
            LibStair.inStair(a,b)||CentralLib.walkTop(a,b)!=null)overlaps.push([name,i,a,b]);
        }
      }
      // Start beside the sign. Exercise the actual input and interaction handlers below.
      g.P.x=x+1.6;g.P.z=z+1.6;g.P.mt=null;g.P.route=[];
      return {front:facing(1),back:facing(-1),visible:board.visible&&board.children.every(o=>o.visible),
        matches:Math.hypot(board.position.x-x,board.position.z-z)<.01,
        clear:Math.hypot(cx-x,cz-z)>width/Math.SQRT2+1.65,
        overlaps,flowers:GfxBeauty.stats().flowers,language:I18N.lang};
    });
    assert.equal(result.language,lang);
    assert.ok(result.visible&&result.matches&&result.clear);
    assert.ok(result.front&&result.back,'readable, unmirrored map on both faces');
    assert.deepEqual(result.overlaps,[]);
    await page.keyboard.press('e');
    await page.locator('#card').waitFor({state:'visible',timeout:60000});
    const heading=await page.locator('#cwho').innerText();
    assert.match(heading,lang==='en'?/campus guide map/i:/캠퍼스 안내도/);
    assert.deepEqual(errors,[]);
    console.log('PASS',result,heading);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// CHROME=/path/to/chrome node tests/mobile-minimap.cjs
// Exercise the real mobile texture wrapper, campus bounds and minimap without booting the game.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const file = name => path.join(__dirname, '..', name);
const html = fs.readFileSync(file('index.html'), 'utf8');
function section(start, end) {
  const at = html.indexOf(start), stop = html.indexOf(end, at + 1);
  assert(at >= 0 && stop > at, start);
  return html.slice(at, stop);
}
const source = [
  section('const TEXM=', '{const soilColors='),
  section('tex.__keep2d=true', 'const gg=new THREE.Plane'),
  section('const mini=$("mini")', '// 퀘스트 표시'),
].join('\n');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await page.setContent('<meta name="viewport" content="width=device-width"><canvas id="c"></canvas><canvas id="mini" width="340" height="380"></canvas>');
    await page.addScriptTag({path:file('three.min.js')});
    await page.evaluate(() => {
      window.timers = [];
      window.setInterval = fn => timers.push(fn);
      window.testTime = 20;
      Object.defineProperty(performance, 'now', {value:()=>testTime});
    });
    await page.addScriptTag({path:file('perf.js')});
    const {bounds,campus,b} = require('../campus.json');
    const result = await page.evaluate(({source,bounds,campus,b}) => {
      const fixture = new Function('D',`
        const [X0,Z0,X1,Z1]=D.bounds, MOBILE=true, LOWMEM=false, $=id=>document.getElementById(id);
        const P={x:-730,z:1050,quests:[]}, B=D.b, npcs=[], buses=[], miniTrails=new Map();
        const camYaw=0, fallsMapWater=null, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
        ${source}
        return {P,B,npcs,buses,drawMini,mini,mc,tex,tc,groundTex,miniGround,miniTile};
      `)({bounds,campus,b});
      const {P,B,npcs,buses,drawMini,mini,mc,tex,tc,groundTex} = fixture;
      const kept=new WeakSet();window.MemDiet={keep:c=>kept.add(c)};
      tc.fillStyle='#81a36e';tc.fillRect(0,0,tex.width,tex.height);
      const wide=document.createElement('canvas');wide.width=1024;wide.height=128;
      const copy=new THREE.CanvasTexture(wide);
      window.__g={renderer:{properties:{get:()=>({__webglTexture:{}})}}};
      window.testTime+=6000;
      for (const cb of timers) cb();
      const dims=c=>[c.width,c.height];
      let paints=0;
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
        if(img===tex)paints++;
        return draw.call(this,img,...args);
      };
      const rgb=(x,y)=>Array.from(mc.getImageData(x,y,1,1).data.slice(0,3));
      drawMini();
      const terrain=rgb(250,190);
      npcs.push({x:P.x+88,z:P.z,vis:true});
      buses.push({x:P.x,z:P.z+44});
      P.quests.push({target:{c:[P.x+999,P.z]}});
      drawMini();
      const markers=[rgb(210,190),rgb(170,210),rgb(334,190)];
      for(let i=0;i<50;i++){P.x+=.44;drawMini();}
      const walk=[paints,rgb(200,190)];
      P.x+=900;drawMini();
      const teleported=paints;
      B.push({p:[[42,0],[62,0],[62,18],[42,18]].map(([x,z])=>[P.x+x,P.z+z])});
      drawMini();
      const added=rgb(194,194);
      B.pop();drawMini();
      mini.width=220;drawMini();
      mini.hidden=true;P.z+=800;drawMini();
      const hidden=paints;
      mini.hidden=false;groundTex.needsUpdate=true;drawMini();drawMini();
      return {hidden,kept:kept.has(tex)&&fixture.miniTile.__keep2d,shared:fixture.miniGround().c===tex,source:dims(tex),ground:dims(groundTex.image),wide:dims(wide),copy:dims(copy.image),
        terrain,markers,walk,teleported,added,paints};
    },{source,bounds,campus,b});
    assert.deepEqual(result.source,[741,1024]);
    assert.deepEqual(result.ground,result.source);
    assert.deepEqual(result.wide,[1024,128]);
    assert.deepEqual(result.copy,[512,64]);
    assert.deepEqual(result.terrain,[129,163,110]);
    assert.deepEqual(result.markers,[[27,39,51],[46,139,87],[240,179,58]]);
    assert.deepEqual(result.walk,[1,[27,39,51]]);
    assert.equal(result.teleported,2);
    assert.deepEqual(result.added,[107,90,64]);
    assert.equal(result.hidden,5);
    assert.equal(result.paints,6);
    assert.equal(result.shared,true);
    assert.equal(result.kept,true);
    console.log('Mobile terrain, texture sources, minimap cache and live markers passed.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});

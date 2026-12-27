// node tests/forest-geometry.cjs — actual tree templates and a small, offline terrain fixture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const forest=read('forest.js');
// Let the real terrain loader own the shared crown and litter maps. Skip
// the full mountain mesh in this small terrain fixture.
const mountain=read('mountain-terrain.js').replace('function loadEcology(G) {',
  'window.startEcology=loadEcology; function loadEcology(G) {');
const woodland=[...read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(([,src])=>src.includes('window.WoodlandTrees ='))[1];

function check(tier,mobile,webgl2) {
  let tick,now=10;
  const images=[],textures=[];
  const canvas={getContext:()=>new Proxy({}, {get:(_,key)=>{
    if(key==='getImageData'||key==='createImageData')return (a,b,w=a,h=b)=>({data:new Uint8ClampedArray(w*h*4)});
    return ()=>{};
  }})};
  const scene=new T.Scene();
  const ground=new T.Mesh(new T.PlaneGeometry(1000,1000),new T.MeshLambertMaterial({map:new T.Texture()}));
  scene.add(ground);
  const ctx={
    THREE:{...T,ImageLoader:class {load(url){images.push(url);}},TextureLoader:class {load(url,done){textures.push({url,done});}}},
    navigator:{webdriver:true}, __isMobile:mobile, GFX:{tier},
    document:{createElement:()=>canvas,body:{dataset:{season:'spring'}}},
    location:{search:'?gfx='+tier}, URLSearchParams, console, performance:{now:()=>now},
    addEventListener(){}, matchMedia:()=>({matches:mobile}), setTimeout(){}, setInterval(fn,ms){if(ms===1000)tick=fn;}, fetch:()=>new Promise(()=>{}),
    __g:{scene, D:{bounds:[-64,-64,64,64],a:[],b:[],r:[]},hAt:()=>0,
      renderer:{domElement:new EventTarget(),capabilities:{isWebGL2:webgl2,getMaxAnisotropy:()=>4}}}
  };
  ctx.window=ctx;
  vm.runInNewContext(woodland,ctx);
  const kit=ctx.WoodlandTrees;
  for(const [kind,limit] of [['pine',34],['broad',46],['willow',46]]) {
    for(const crown of [false,true]) {
      const g=kit.geometry(kind,8,6,crown);
      assert.equal(g,kit.geometry(kind,8,6,crown));
      assert.ok(g.index.count/3<=limit);
      assert.equal(g.attributes.color.itemSize,4);
      for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
      const triangle=new T.Triangle();
      for(let i=0;i<g.index.count;i+=3){
        triangle.setFromAttributeAndIndices(g.attributes.position,...g.index.array.subarray(i,i+3));
        assert.ok(triangle.getArea()>1e-6);
      }
      g.computeBoundingBox();
      assert.ok(g.boundingBox.min.y<0 && g.boundingBox.max.y>=(crown?4:8));
    }
    kit.material(kind);
  }
  assert.equal(images.length,2);
  const low=/^(ultra)?low$/.test(tier);
  assert.ok(images.every(url=>url.endsWith('-small.webp')===(low||mobile)));

  vm.runInNewContext(mountain,ctx);
  ctx.startEcology(ctx.__g);
  assert.deepEqual(textures.map(t=>t.url),['tex/canopy-256.jpg','terrain/trail-ground.jpg',
    (low||mobile)?'terrain/gwanak-ecology-small.webp':'terrain/gwanak-ecology.webp']);
  vm.runInNewContext(forest,ctx);
  const stats=ctx.Forest.stats();
  assert.equal(stats.errors,0);
  assert.equal(stats.maskBytes,16*16*5);
  assert.equal(stats.tier,low?'low':tier);
  const sh={...T.ShaderLib.lambert,uniforms:{}};
  ground.material.onBeforeCompile(sh);
  // The browser can return a live GL context while texture data is still
  // being restored. Trail and ridge updates must wait for the game canvas.
  const canopy=sh.uniforms.gwFM.value,img=canopy.image,bytes=img.data;
  const before=canopy.version;
  bytes.fill(192);
  let reads=0;
  Object.defineProperty(img,"data",{configurable:true,get(){reads++;return bytes;}});
  ctx.__gwCtxLost=true;
  ctx.Forest.carve([[-12,-12,7]]);
  ctx.Forest.carve([[12,12,7]]);
  assert.equal(reads,0,"the old GPU texture is unavailable");
  assert.equal(canopy.version,before);
  const fresh=new Uint8Array(bytes.length).fill(224);
  Object.defineProperty(img,"data",{configurable:true,value:fresh});
  ctx.__gwCtxLost=false;
  const cv=ctx.__g.renderer.domElement;
  cv.dispatchEvent(new Event("webglcontextrestored"));
  assert.equal(canopy.version,before+1);
  const green=(i,j)=>fresh[(j*16+i)*4+1];
  assert.equal(green(6,6),0);assert.equal(green(9,9),0);assert.equal(green(0,0),224);
  cv.dispatchEvent(new Event("webglcontextrestored"));
  assert.equal(canopy.version,before+1);
  ctx.Forest.carve([[4,-28,6]]);
  assert.equal(canopy.version,before+2);assert.equal(green(8,4),0);
  const mask=sh.uniforms.gwFCm.value;
  assert.equal(mask.format,webgl2?T.RedFormat:T.LuminanceFormat);
  assert.equal(mask.image.data.length,16*16);
  const shared=ctx.MountainTerrain.ecology.uniforms;
  assert.equal(sh.uniforms.gwEcoCrown,shared.gwEcoCrown);
  assert.equal(sh.uniforms.gwEcoDuff,shared.gwEcoDuff);
  const tiles=textures.map(()=>new T.Texture());
  textures.forEach((t,i)=>t.done(tiles[i]));
  assert.equal(shared.gwEcoCrown.value,tiles[0]);
  assert.equal(shared.gwEcoDuff.value,tiles[1]);
  assert.equal(shared.gwEco.value,tiles[2]);
  assert.equal(ctx.Forest.stats().ecology,true);
  assert.equal(tiles[0].anisotropy,low||mobile?2:4);
  now=800;tick();
  assert.equal(textures.length,low?3:4);
  // A granite tile arriving after a change to low quality must be freed,
  // while the ground and trees continue to use the original shared maps.
  if(low){ctx.GFX.tier='mid';tick();}
  assert.deepEqual(textures.slice(3).map(t=>t.url),['tex/granite.jpg']);
  ctx.GFX.tier='ultralow';
  let released=0;
  textures[3].done({dispose(){released++;}});
  assert.equal(released,1);
  assert.equal(ctx.Forest.stats().granite,false);
  assert.equal(sh.uniforms.gwEcoCrown.value,tiles[0]);
  assert.equal(ctx.Forest.stats().errors,0);
}
check('high',false,true);
check('mid',true,true);
check('low',true,false);
check('ultralow',false,true);
console.log('PASS: shared woodland meshes, quality tiers, single-channel masks and late texture loads');

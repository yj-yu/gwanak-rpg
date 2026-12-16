// node tests/forest-geometry.cjs — actual tree templates and a small, offline terrain fixture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const forest=read('forest.js');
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
    addEventListener(){}, setInterval(fn){tick=fn;}, fetch:()=>new Promise(()=>{}),
    __g:{scene, D:{bounds:[-64,-64,64,64],a:[],b:[],r:[]},hAt:()=>0,
      renderer:{capabilities:{isWebGL2:webgl2,getMaxAnisotropy:()=>4}}}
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

  vm.runInNewContext(forest,ctx);
  const stats=ctx.Forest.stats();
  assert.equal(stats.errors,0);
  assert.equal(stats.maskBytes,16*16*5);
  assert.equal(stats.tier,low?'low':tier);
  const sh={...T.ShaderLib.lambert,uniforms:{}};
  ground.material.onBeforeCompile(sh);
  const mask=sh.uniforms.gwFCm.value;
  assert.equal(mask.format,webgl2?T.RedFormat:T.LuminanceFormat);
  assert.equal(mask.image.data.length,16*16);
  now=800; tick();
  assert.equal(textures[0].url,low?'tex/canopy-256.jpg':'tex/canopy.jpg');
  assert.equal(textures.length,low?1:2);
  // A download started under the old quality must not undo an intervening change.
  ctx.GFX.tier=low?'mid':'ultralow';
  let released=0;
  textures[0].done({dispose(){released++;}});
  assert.equal(released,1);
  assert.equal(ctx.Forest.stats().tex,'');
}
check('high',false,true);
check('mid',true,true);
check('low',true,false);
check('ultralow',false,true);
console.log('PASS: shared woodland meshes, quality tiers, single-channel masks and late texture loads');

// node tests/humsoc-atlas.cjs
// A failed channel must release both earlier and later bitmaps without
// waiting for the slow one before switching to the smaller or offline set.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const s=fs.readFileSync(require.resolve("../zone-humsoc.js"),"utf8");
const i=s.indexOf("const fallbackAtlasImages="),j=s.indexOf("let G=null,gh=null;",i);
assert(i>0&&j>i);
const load=Function("T","MOBILE","Image","ImageBitmap","fetch","createImageBitmap",
  s.slice(i,j)+"\nreturn loadAtlas();");
const tick=()=>new Promise(ok=>setImmediate(ok));
async function check(mobile,capped,fail,slow,html=false){
  const made=[],urls=[];
  let release,refuse;
  const wait=new Promise(ok=>{release=ok;});
  const loss=new Promise(ok=>{refuse=ok;});
  class Bitmap {
    constructor(url){this.url=url;this.closed=0;made.push(this);}
    close(){this.closed++;}
  }
  class Img {async decode(){this.url=this.src;}}
  const fetch=async url=>{
    const k=urls.push(url)-1;
    if(k===fail)await loss;
    return {ok:k!==fail,status:503,blob:async()=>({url,k})};
  };
  const decode=async({url,k})=>{
    if(k===slow)await wait;
    if(html)throw Error("use img");
    return new Bitmap(url);
  };
  let result;
  const job=load({Texture:T.Texture,SRGBColorSpace:T.SRGBColorSpace,__mobGuarded:capped},
    mobile,Img,Bitmap,fetch,decode).then(a=>result=a);
  await tick();
  if(fail>=0){
    assert.equal(result,undefined);
    assert.equal(made.length,html?0:1);
    refuse();
    await tick();
    assert.ok(result,"do not block the fallback on a late decode");
    if(!html)assert.equal(made[0].closed,1,"unused image ready before the failure");
  }
  release();await job;await tick();
  const selected=[result.map,result.emi,result.rmt];
  const offline=fail>=0&&(mobile||capped);
  assert.equal(urls.length,fail>=0&&!offline?6:3);
  const channels=["color","emissive","roughness-metalness"];
  for(const [index,t] of selected.entries()){
    if(offline)assert.ok(t.image.url.startsWith("data:image/webp;"));
    else{
      const suffix=capped&&!index?"-capped":mobile||capped||fail>=0?"-small":"";
      assert.equal(t.image.url,"tex/humsoc-"+channels[index]+suffix+".webp");
    }
    assert.equal(t.flipY,html||offline);
    assert.equal(t.anisotropy,4);
    assert.equal(t.colorSpace,index<2?T.SRGBColorSpace:T.NoColorSpace);
  }
  for(const b of made)assert.equal(b.closed,selected.some(t=>t.image===b)?0:1,b.url);
  assert.equal(made.length,html?0:fail<0?3:offline?2:5);
}
(async()=>{
  for(const [mobile,capped] of [[false,false],[true,false],[true,true],[false,true]]){
    for(const img of [false,true]){
      await check(mobile,capped,-1,-1,img);
      for(let fail=0;fail<3;fail++)await check(mobile,capped,fail,(fail+1)%3,img);
    }
  }
  console.log("PASS 32 atlas cases, including a late image and the offline fallback");
})().catch(e=>{console.error(e);process.exitCode=1;});

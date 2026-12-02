// Actual WebGL A/B: ASSET_BASE=<original ref> node tests/run.js tests/cc0-event-props-browser.js <outdir>
const assert=require("node:assert/strict"),fs=require("node:fs"),cp=require("node:child_process"),path=require("node:path");
const {chromium}=require("playwright");
const ids=["stall","canopy","parasol","banner_frame","tent"],base=process.env.ASSET_BASE||"fe7dc005e2d48407ac1bcba3c3a8664b20ce478d",out=process.argv[3]||".";
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const mobile=process.env.MOBILE_AB==="1";
  const p=await b.newPage({viewport:{width:480,height:360},deviceScaleFactor:1,...(mobile?{isMobile:true,hasTouch:true}: {})});
  const errors=[];p.on("pageerror",e=>errors.push(String(e)));
  await p.route("http://game.local/asset-pack-test.html*",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><style>body{margin:0}</style><body></body>"}));
  await p.goto("http://game.local/asset-pack-test.html?alib=0");
  for(const s of ["three.min.js","gltf-loader.js","asset-lib.js"])await p.addScriptTag({url:"http://game.local/"+s});
  for(const id of ids){
   const original=cp.execFileSync("git",["show",base+":models/cc0/lib/"+id+".glb"]).toString("base64");
   const meta=await p.evaluate(async({id,original})=>{
    const T=THREE,after=await AssetLib.get(id),data=Uint8Array.from(atob(original),x=>x.charCodeAt(0));
    const gl=await new Promise((res,rej)=>new T.GLTFLoader().parse(data.buffer,"",res,rej));
    let before;gl.scene.traverse(o=>{if(o.isMesh&&!before)before=o.geometry;});
    if(!before)throw Error("original missing mesh");
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(480,360);renderer.setPixelRatio(1);
    document.body.replaceChildren(renderer.domElement);
    const scene=new T.Scene();scene.background=new T.Color(0xc9dce9);
    scene.add(new T.HemisphereLight(0xffffff,0x707070,1.0));
    const sun=new T.DirectionalLight(0xffffff,1.5);sun.position.set(3,5,4);scene.add(sun);
    before.computeBoundingBox();const center=before.boundingBox.getCenter(new T.Vector3()),size=before.boundingBox.getSize(new T.Vector3()),d=Math.max(size.x,size.y,size.z);
    const cam=new T.PerspectiveCamera(35,480/360,0.01,100);cam.position.copy(center).add(new T.Vector3(1.3,0.8,1.8).multiplyScalar(d));cam.lookAt(center);
    const im=new T.InstancedMesh(before,after.material,1);im.setMatrixAt(0,new T.Matrix4());scene.add(im);
    const draw=geo=>{im.geometry=geo;renderer.render(scene,cam);const ctx=renderer.getContext(),px=new Uint8Array(480*360*4);ctx.readPixels(0,0,480,360,ctx.RGBA,ctx.UNSIGNED_BYTE,px);return px;};
    const x=draw(before),y=draw(after.geometry);let sum=0,changed=0;
    for(let i=0;i<x.length;i+=4)for(let k=0;k<3;k++){const delta=Math.abs(x[i+k]-y[i+k]);sum+=delta;if(delta>8)changed++;}
    draw(before);
    window.packAB={draw,before,after:after.geometry,renderer,im};
    return {mean:sum/(480*360*3),changed:changed/(480*360*3),count:after.geometry.attributes.position.count,expected:before.attributes.position.count,index:after.geometry.index.count,expectedIndex:before.index.count,normalNormalized:after.geometry.attributes.normal.normalized,triangles:renderer.info.render.triangles};
   },{id,original});
   await p.locator("canvas").screenshot({path:path.join(out,id+"-before.png")});
   await p.evaluate(()=>packAB.draw(packAB.after));
   await p.locator("canvas").screenshot({path:path.join(out,id+"-after.png")});
   assert.equal(meta.count,meta.expected,id+" vertex count");assert.equal(meta.index,meta.expectedIndex,id+" index count");assert.equal(meta.normalNormalized,true,id+" normalized normals");assert.equal(meta.triangles,meta.index/3,id+" drawn triangle count");
   assert.ok(meta.mean<0.25&&meta.changed<0.005,id+" visual delta "+JSON.stringify(meta));
   console.log(mobile?'mobile':'desktop',id,meta);
   await p.evaluate(()=>{packAB.im.dispose();packAB.before.dispose();packAB.renderer.dispose();packAB.renderer.forceContextLoss();delete window.packAB;});
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});

// 창밖 그림 촬영 서버: node tools/room-view/server.cjs <저장소> <포트> [gfx=high]   게임을 한 번 띄워 두고 /shot 요청마다 찍는다(README.md)
const fs=require('fs'),path=require('path'),http=require('http');const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ROOT=path.resolve(process.argv[2]),PORT=+process.argv[3],Q=process.argv[4]||'gfx=high';
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.cjs':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm'};
let page,state={ready:false,errors:[],log:[]};
const survey=JSON.parse(fs.readFileSync(path.join(ROOT,'project/reviews/campus-realism/field-review/survey/street-cameras.json')));
http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x');
 if(u.pathname==='/status'){r.end(JSON.stringify(state));return;}
 if(u.pathname==='/eval'){let b='';for await(const c of q)b+=c;try{const v=await page.evaluate(b);r.end(JSON.stringify(v===undefined?null:v));}catch(e){r.statusCode=500;r.end(String(e));}return;}
 if(u.pathname==='/shot'){let b='';for await(const c of q)b+=c;try{const o=JSON.parse(b);fs.mkdirSync(o.out,{recursive:true});const names=[];
  for(const c of o.cams){const v=typeof c==='string'?survey.find(s=>s.d===c):c;if(!v){names.push('unknown '+c);continue;}
   const d=await page.evaluate(shoot,Object.assign({w:o.w||960,h:o.h||600,min:o.min,wait:o.wait||700},v));d.img.forEach((s,i)=>fs.writeFileSync(path.join(o.out,v.name+(i?'-w':'-b')+'.png'),Buffer.from(s,'base64')));names.push([v.name,d.info]);}
  r.end(JSON.stringify(names));}catch(e){r.statusCode=500;r.end(String(e&&e.stack||e));}return;}
 let f=path.join(ROOT,decodeURIComponent(u.pathname));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;r.end();return;}
 r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);
}).listen(PORT,'127.0.0.1');
async function shoot(v){const g=window.__g,rad=Math.PI/180,T=THREE;
 if(v.min!=null)g.t=120*1440+v.min;const land=window.CentralLib?.gate5?.threshold;
 const eye=[v.eye[0],(v.level!=null?land+v.level:v.eye[1]),v.eye[2]],az=v.az*rad,p=(v.pitch??-12)*rad,lookAt=[eye[0]+50*Math.cos(p)*Math.sin(az),eye[1]+50*Math.sin(p),eye[2]-50*Math.cos(p)*Math.cos(az)];
 const fov=v.fov,aspect=1;Object.assign(g.P,{x:eye[0],z:eye[2],route:[],mt:null});window.streetReviewCamera={eye,lookAt,fov,aspect};
 g.renderer.render=window.__realRender;g.renderer.setSize(96,96,false);if(document.body.dataset.season!=='summer')document.body.dataset.season='summer';if(g.P.obj)g.P.obj.visible=false;
 await new Promise(r=>setTimeout(r,v.wait||1500));
 const cam=g.camera,sc=g.scene,sky=g.skyDome.visible,bg=sc.background,far=cam.far,hid=[];
 sc.traverse(o=>{if(o!==g.skyDome&&o.visible&&(o.isPoints||o.isSprite)){hid.push(o);o.visible=false;}});
 if(v.hide)for(const n of v.hide){const o=sc.getObjectByName(n);if(o&&o.visible){hid.push(o);o.visible=false;}}
 g.renderer.setSize(v.w,v.w,false);const now0=performance.now();performance.now=()=>now0;const cv=document.createElement('canvas');cv.width=cv.height=v.w;const x=cv.getContext('2d'),out=[];
 g.skyDome.visible=false;
 for(const c of [0x000000,0x8c8c8c]){const K=new T.Color(c);K.copy=K.setRGB=K.lerp=K.lerpColors=function(){return this;};sc.background=K;Object.assign(cam,{fov,aspect,near:v.near||.3});cam.position.fromArray(eye);cam.up.set(0,1,0);cam.lookAt(...lookAt);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);g.renderer.render(sc,cam);x.drawImage(g.renderer.domElement,0,0,v.w,v.w);out.push(cv.toDataURL('image/png').split(',')[1]);}
 delete performance.now;g.renderer.setSize(96,96,false);g.skyDome.visible=sky;sc.background=bg;for(const o of hid)o.visible=true;
 return {img:out,info:{eye,season:document.body.dataset.season,day:window.GFX?._sky?.day,tris:g.renderer.info.render.triangles}};}
const PPID=+process.env.SHOT_PARENT||0;/* watch parent */if(PPID)setInterval(()=>{try{process.kill(PPID,0);}catch(e){try{BR&&BR.close();}catch(_){}setTimeout(()=>process.exit(0),1500);}},2000);let BR=null;
(async()=>{const t0=Date.now(),L=m=>{state.log.push(((Date.now()-t0)/1000|0)+'s '+m);};
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 BR=b;b.on('disconnected',()=>process.exit(1));page=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});page.on('pageerror',e=>state.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/WebGLProgram|shader/i.test(m.text()))state.errors.push('C '+m.text().slice(0,300));});
 await page.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await page.goto('http://127.0.0.1:'+PORT+'/index.html?server=off&tut=0&mode=single&role=student&sw=0&'+Q,{waitUntil:'commit'});
 await page.waitForFunction(()=>window.__g&&window.__g.renderer,null,{timeout:300000});L('g');
 // 준비하는 동안은 그리지 않는다(소프트웨어 렌더링이 느려 모듈 읽기가 막힌다)
 await page.evaluate(()=>{const r=__g.renderer;window.__realRender=r.render;let n=0;r.render=function(...a){if(n++%60===0||a[0]!==__g.scene)return window.__realRender.apply(r,a);};window.requestIdleCallback=(f)=>setTimeout(()=>f({timeRemaining:()=>30,didTimeout:false}),0);r.setSize(160,100,false);});
 for(let i=0;i<400;i++){const s=await page.evaluate(()=>({idle:window.IdleMods?IdleMods.done.length+'/'+IdleMods.list.length:'',bq:window.BuildQueue?BuildQueue.pending:null,not:['ZoneArts','ZoneEng','ZoneSouth','ZoneHumSoc','ZoneNatsci','IBKCenter','SKHall','Forest','B200','B138','B300','BUILDINGS','RealDetails','ZoneAssets','SculptureStudios'].filter(k=>!(window[k]&&(window[k].ready||k==='SculptureStudios')))}));
  if(i%6===0)L(JSON.stringify(s));const [d,n]=s.idle.split('/');if(d===n&&!s.bq&&!s.not.length){L('all ready');break;}
  for(const sel of ['#gm-title [data-a="new"]'])try{const e=page.locator(sel);if(await e.isVisible())await e.click({timeout:1500});}catch(e){}
  try{const e=page.getByRole('button',{name:/합격통지서를 내민다/});if(await e.isVisible())await e.click({timeout:1500});}catch(e){}
  await page.waitForTimeout(1500);}
 await page.evaluate(()=>{const g=window.__g;try{g.closeCard()}catch(e){}g.setSpeed(0);g.t=28*1440+780;try{window.President?.setWeather?.('clear')}catch(e){}
  for(const k of ['lbNpc','lbMe','lbMarker','lbLandmark','lbDong','lbTour'])window.UIOpt?.set(k,false);window.UIOpt?.set('lbBuilding','off');window.QuestNav?.set('marker',false);window.QuestNav?.set('trail',false);
  if(window.FieldLink)Object.defineProperty(window.FieldLink,'view',{get:()=>window.streetReviewCamera});g.renderer.setPixelRatio(1);});
 state.ready=true;L('ready');})().catch(e=>{state.errors.push('FATAL '+(e.stack||e));});

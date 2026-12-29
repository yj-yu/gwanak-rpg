// 식물원, 등산로 Node 배치 검증(브라우저 없이): NODE_PATH=/opt/node22/lib/node_modules node tests/gardensim.js
// Node 배치 검증: three.min.js + 가짜 DOM 으로 garden.js, trails.js build 를 돌린다
const fs=require('fs'),vm=require('vm');const ROOT=require('path').resolve(__dirname,'..');
const D=JSON.parse(fs.readFileSync(ROOT+'/campus.json'));
const ctx2d=new Proxy({},{get(t,k){if(k==='measureText')return ()=>({width:10});if(k==='getImageData')return (x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});if(k==='createImageData')return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});if(k in t)return t[k];return ()=>{};},set(t,k,v){t[k]=v;return true;}});
const document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:()=>({width:0,height:0,getContext:()=>ctx2d,style:{}}),body:{dataset:{season:'autumn'}}};
const timers=[];const win={document,navigator:{userAgent:'node'},screen:{width:1920,height:1080},location:{search:''},performance,console,setTimeout:(f,t)=>{timers.push(f);return 0;},setInterval:f=>f,URLSearchParams,Math,JSON,Map,Set,Float32Array,Uint8Array,Uint8ClampedArray,Int32Array,Uint16Array,Uint32Array,Array,Object,Proxy,addEventListener(){},dispatchEvent(){},fetch:null};
win.window=win;win.self=win;win.globalThis=win;vm.createContext(win);
vm.runInContext(fs.readFileSync(ROOT+'/three.min.js','utf8'),win);
if(!win.THREE)throw 'no THREE';
const treeScript=[...fs.readFileSync(ROOT+'/index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(([,src])=>src.includes('window.WoodlandTrees ='));
vm.runInContext(treeScript[1],win);
// D 를 전역 렉시컬로: garden 의 dig 가 typeof D 를 본다
vm.runInContext('var D=null;',win);win.D=D;
for(const f of ['nature-kit.js','garden.js','trails.js']){
  let src=fs.readFileSync(ROOT+'/'+f,'utf8');
  if(f==='trails.js'){
    // Inspect only lengths so this harness never keeps the inputs alive.
    src=src.replace('API.shown=()',`
      window.trailScratch=[ends.size,!!trailDist,W.p.length,W.u.length,W.i.length,ROCKS.length];
      API.shown=()`);
  }
  vm.runInContext(src,win,{filename:f});
}
// 높이: index.html hAt 과 같은 식(dig 뒤)
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=40;const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function hAt(x,z){const u=cl((x-X0)/(X1-X0),0,1)*(GN-1),v=cl((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;return HV[r*GN+c]*(1-fu)*(1-fv)+HV[r*GN+c+1]*fu*(1-fv)+HV[(r+1)*GN+c]*(1-fu)*fv+HV[(r+1)*GN+c+1]*fu*fv-BASE;}
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const T=win.THREE;const scene=new T.Scene();
const bounds=D.b.map(({p})=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];});
let trailSlices=0,sawSoil=false;
win.BuildQueue={add:(name,run)=>timers.push(run),slices(name,step){
  function run(){const done=step(-Infinity);if(name==='TRAILS'){
    trailSlices++;if(!win.Trails.ready&&win.Trails.root?.getObjectByName('trails-soil'))sawSoil=true;
  }if(!done)timers.push(run);}timers.push(run);
}};
win.__g={scene,camera:{position:{x:-270,y:60,z:100}},D,hAt,BASE,renderer:{capabilities:{getMaxAnisotropy:()=>1}},P:{},poiBy:re=>D.poi.find(p=>p.n&&re.test(p.n)),buildingAt:(x,z,pad)=>D.b.find((b,i)=>{const [x0,z0,x1,z1]=bounds[i];if(x<x0-pad||x>x1+pad||z<z0-pad||z>z1+pad)return false;return pip(x,z,b.p)||pad>0;})||null};
win.ASSETS={ready:true};win.Roads={off:true};
// dig 은 로드할 때 tryDig: __g 없고 D 있음 → 이미 되었나?
console.log('dig',JSON.stringify(win.Garden.stats.dig));
for(let k=0;k<10000&&timers.length;k++){const f=timers.shift();try{f();}catch(e){console.log('timer err',e&&e.stack);}}
console.log('GARDEN',win.Garden.ready,win.Garden.error||'');console.log('TRAILS',win.Trails.ready,win.Trails.error||'');
let calls=0;scene.traverse(o=>{if(o.isMesh)calls++;});console.log('meshes',calls);console.log('GSTATS',JSON.stringify(win.Garden.stats));console.log('TSTREAMS',JSON.stringify(win.Trails.stats.streams),win.Trails.stats.bridges,win.Trails.stats.pools.length);

// Each trailhead's sign is visible from the path while distant prop meshes are culled.
const assert=require('node:assert/strict');
// Paving, sign panels and pavilion pieces share one mesh. Do not expand
// shared vertices into a separate set of attributes per triangle corner.
assert.ok(win.Garden.ready&&!win.Garden.error,win.Garden.error);
{
  const geo=win.Garden.root.getObjectByName('garden-props').geometry;
  const {index,attributes}=geo,n=attributes.position.count;
  assert.ok(index&&index.count>n,'garden props lost their shared vertices');
  assert.equal(index.count%3,0);
  for(const v of index.array)assert.ok(v<n,'out-of-range garden index');
  let bytes=index.array.byteLength,flat=0;
  // The props use a standard material. Flower instances below still use leaf.
  assert.ok(!attributes.leaf,'unused instance weight on paths and railings');
  for(const name of ['position','normal','color','uv']){
    const a=attributes[name];
    assert.equal(a.count,n,name);
    assert.ok(a.array.every(Number.isFinite),name);
    bytes+=a.array.byteLength;
    flat+=a.itemSize*4*index.count;
  }
  assert.ok(bytes<flat*.85,'repeated garden corners '+bytes+' of '+flat);
}
assert.ok(win.Trails.ready&&!win.Trails.error,win.Trails.error);
assert.ok(trailSlices>1&&sawSoil,'Trail beds should be available before decoration finishes');
const soil=win.Trails.root.getObjectByName('trails-soil').geometry;
const water=win.Trails.root.getObjectByName('trails-water').geometry;
assert.ok(soil.index.count>soil.attributes.position.count);
assert.ok(water.index.count>water.attributes.position.count);
assert.equal(water.attributes.position.count,win.Trails.stats.waterVerts);
assert.ok(win.Trails.stats.rocks>0&&win.Trails.paths.length>0);
assert.deepEqual(Array.from(win.trailScratch),[0,false,0,0,0,0],"trail construction data kept by live callbacks");
const props=scene.getObjectsByProperty('name','trails-props');
for(const {geometry:g} of props)assert.ok(g.index.count>0&&g.attributes.position.count<g.index.count);
assert.ok(props.length>1);
assert.equal(new Set(props.map(mesh=>mesh.material)).size,1);
scene.updateMatrixWorld(true);
const camera=new T.PerspectiveCamera(55,1,.5,4000);
const heads=win.Trails.courses.map(course=>course.head);
for(const [x,z] of heads){
  const y=hAt(x,z);
  camera.position.set(x+3,y+2,z+4);camera.lookAt(x,y+1.5,z);camera.updateMatrixWorld();
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const visible=props.filter(mesh=>frustum.intersectsObject(mesh));
  assert.ok(visible.length<props.length);
  const ray=new T.Raycaster(new T.Vector3(x,y+4,z),new T.Vector3(0,-1,0),0,4);
  assert.ok(ray.intersectObjects(visible,false).some(hit=>hit.point.y>y+1));
}

// One bed instance buffer serves the whole range. Flowers have leaf weight 1.
const plants=win.Garden.root.getObjectByName('garden-plants');
const detailed=plants.geometry,matrices=plants.instanceMatrix,colors=plants.instanceColor;
win.__g.camera=camera; win.__g.renderer.domElement={clientHeight:800};
camera.position.copy(plants.boundingSphere.center);camera.position.z-=plants.boundingSphere.radius+250;
win.Garden._vis();
const distant=plants.geometry;
assert.ok(distant.attributes.position.count<detailed.attributes.position.count);
function flowerPositions(geometry){
  const {position,leaf}=geometry.attributes,points=[];
  for(let i=0;i<leaf.count;i++)if(leaf.getX(i)===1)points.push(position.getX(i),position.getY(i),position.getZ(i));
  return points;
}
const flowers=flowerPositions(detailed);
assert.equal(flowers.length,8*4*3);
assert.deepEqual(flowerPositions(distant),flowers);
camera.zoom=5;camera.updateProjectionMatrix();win.Garden._vis();
assert.equal(plants.geometry,detailed);
camera.zoom=1;camera.updateProjectionMatrix();camera.position.copy(plants.boundingSphere.center);win.Garden._vis();
assert.equal(plants.geometry,detailed);assert.equal(plants.instanceMatrix,matrices);assert.equal(plants.instanceColor,colors);

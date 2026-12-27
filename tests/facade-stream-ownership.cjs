// Run: node tests/facade-stream-ownership.cjs
// Real Three.js and FacadeOpening with a synthetic two-material facade.
// Tests index ownership and async handoff, not campus GPU rendering.
const T = require('../three.min.js');
global.window = global; global.THREE = T;
require('../facade-opening.js');
let checks=0;
function check(ok,label){if(!ok)throw Error(label);checks++;}
function eq(a,b,label){check(JSON.stringify(a)===JSON.stringify(b),label);}
const jobs=[];
global.BuildQueue={slices(name,step,priority){jobs.push({step,priority});}};
function geometry(depths, materials){
  const g=new T.BufferGeometry(),p=[],u=[],ix=[];
  depths.forEach((z,i)=>{
    const k=i*4;
    p.push(0,0,z,1,0,z,1,1,z,0,1,z);
    u.push(0,0,1,0,1,1,0,1);
    ix.push(k,k+1,k+2,k,k+2,k+3);
    g.addGroup(i*6,6,materials[i]);
  });
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  const uv=new T.Float32BufferAttribute(u,2);
  g.setAttribute('uv',uv);g.setAttribute('uv1',uv);
  g.setIndex(ix);return g;
}
const quad=i=>[i,i+1,i+2,i,i+2,i+3];
function fixture(){
  // Each material has a permanent wall and a far-only flat window.
  const far=geometry([0,0,0,0],[0,0,1,1]);
  const detail=geometry([-.24,-.30],[0,1]);
  const b={name:'QA-stream',mesh:new T.Mesh(far)};
  let distance=150,ready=0;
  const update=FacadeOpening.streamFacade(b,far,new Map([[0,6],[1,6]]),100,
    ()=>distance,function*(){yield;return detail;},()=>ready++);
  const job=jobs.shift();
  return {far,detail,b,update,job,move(d){distance=d;update();},ready:()=>ready};
}
const a=fixture(),original=Array.from(a.far.index.array);
check(a.job.priority()===Infinity,'far job not prioritized');
a.move(20);check(a.job.priority()===20,'near job prioritized');
check(a.job.step(-Infinity)===false,'job yields before detail ready');
check(a.b.mesh.geometry===a.far,'far remains installed while building');
a.move(150);
check(a.job.step(Infinity)===true,'finish after leaving range');
check(a.ready()===1,'one ready callback');
check(a.b.mesh.geometry===a.far,'teleport out keeps far geometry');
eq(Array.from(a.far.index.array),original,'original far index preserved');
check(a.far.drawRange.count===24,'far draw count unchanged');
a.move(20);const near=a.b.mesh.geometry;
check(near!==a.far,'near replaces far on reentry');
eq(Array.from(near.index.array),[...quad(0),...quad(16),...quad(8),...quad(20)],'only permanent and recessed faces in near index');
eq(near.groups.map(g=>[g.start,g.count,g.materialIndex]),[[0,12,0],[12,12,1]],'material draw ranges disjoint');
check(near.attributes.uv===near.attributes.uv1,'shared night UV alias preserved');
check(near.attributes.position===a.far.attributes.position,'far and near share position buffer');
check(Math.abs(near.attributes.position.getZ(16)+.24)<1e-6,'first glazing depth preserved');
check(Math.abs(near.attributes.position.getZ(20)+.30)<1e-6,'second glazing depth preserved');
a.move(101);check(a.b.mesh.geometry===a.far,'leave range restores far');
a.move(20);check(a.b.mesh.geometry===near&&a.ready()===1,'reentry reuses completed geometry');
const b=fixture(),replacement=geometry([0],[0]);
b.move(20);check(b.job.step(-Infinity)===false,'second fixture yields');
b.b.mesh.geometry=replacement;
check(b.job.step(Infinity)===true,'retire replaced facade job');
b.update();check(b.b.mesh.geometry===replacement,'never overwrite newer building mesh');
check(b.ready()===0,'retired job cannot announce ready');
check(b.far.attributes.position.count===16,'retired job leaves original buffer unchanged');
// The library may finish its distant shell before buildings.js fills in the
// common preview material. Exercise that order using the library's own layout.
{
  const fs=require('node:fs'),source=name=>fs.readFileSync(require.resolve('../'+name+'.js'),'utf8');
  const mod=source('central-library'),fill=source('buildings');
  const start=mod.indexOf('function toGeo('),end=mod.indexOf('\n}',start);
  const first=fill.indexOf('for(const b of B){const g=b.custom&&'),last=fill.indexOf('GRIME_T=grimeTex();',first);
  check(start>0&&end>start&&first>0&&last>first,'library and preview initializer');
  const toGeo=new Function('T','API',mod.slice(start,end+2)+';return toGeo;')(T,{stats:{}});
  const prepare=new Function('T','B',fill.slice(first,last));
  const surface=z=>({p:[0,0,z,1,0,z,0,1,z],n:[0,0,1,0,0,1,0,0,1],k:[2,2,2],f:[0,0,1,0,0,1],indices:[0,1,2]});
  const shell=geometry([0],[0]);shell.userData.campusShell=true;
  for(const dong of ['62','62-1']){
    const far=toGeo(surface(0),0,surface(0)),b={dong,custom:true,mesh:new T.Mesh(far)};
    const refresh=FacadeOpening.streamFacade(b,far,3,180,()=>3,function*(){yield;return toGeo(surface(-.2),0);});
    const job=jobs.shift();refresh();job.step(-Infinity);
    prepare(T,[{custom:true,mesh:new T.Mesh(shell)},b]);
    check(job.step(Infinity),dong+' can install close windows after generic preview pass');
    refresh();
    const g=b.mesh.geometry;
    check(g!==far&&g.index.count===6&&g.attributes.fuv===g.attributes.uv,'preserve facade UV alias');
    check(!far.attributes.color&&!far.attributes.blit&&g.attributes.ck.count===9,'only library attributes');
    check(g.attributes.position.getZ(6)<-.19,'recessed library glass');
  }
  check(shell.attributes.color.getX(0)===1&&shell.attributes.blit.getX(0)===1,'plain preview keeps neutral paint');
}
// Keep the distant facade active while joining a large recessed window mesh.
// Count the individual index reads the JavaScript loop performs per work slice.
for(const indexed of [true,false]){
  const far=geometry([0],[0]),n=90000;
  const detail=new T.BufferGeometry();
  detail.setAttribute("position",new T.BufferAttribute(new Float32Array(n*3),3));
  const uv=new T.BufferAttribute(new Float32Array(n*2),2);
  detail.setAttribute("uv",uv);detail.setAttribute("uv1",uv);
  detail.addGroup(0,n/2,0);detail.addGroup(n/2,n/2,0);
  let reads=0,peak=0;
  if(indexed){
    detail.setIndex(new T.BufferAttribute(Uint32Array.from({length:n},(_,i)=>n-i-1),1));
    detail.index.array=new Proxy(detail.index.array,{get(a,k){
      if(typeof k==="string"&&/^\d+$/.test(k))reads++;
      return Reflect.get(a,k,a);
    }});
  }
  const b={name:"wide",mesh:new T.Mesh(far)};
  const update=FacadeOpening.streamFacade(b,far,6,50,()=>10,function*(){return detail;});
  const job=jobs.shift();
  let done=false,turns=0;
  while(!done){
    check(b.mesh.geometry===far,"no partial close facade");
    reads=0;done=job.step(-Infinity);peak=Math.max(peak,reads);
    if(++turns>500)throw Error("index merge stalled");
  }
  const mesh=update.finish(),ix=mesh.index.array;
  check(ix instanceof Uint32Array&&ix.length===n+6,"wide near index");
  check(ix.subarray(6).every((k,i)=>k===4+(indexed?n-1-i:i)),"complete near index order");
  check(mesh.groups.length===1&&mesh.groups[0].count===n+6,"window material continuity");
  check(peak<=8192,"near index loop read "+peak+" entries in one slice");
  check(turns>=Math.ceil(n/8192),"spread implicit and explicit indices over scheduled work");
}
console.log('PASS: '+checks+' streamed facade ownership checks');

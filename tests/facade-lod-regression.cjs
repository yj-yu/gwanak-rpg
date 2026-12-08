// Run: node tests/facade-lod-regression.cjs
// Actual Three.js geometry and FacadeInstances; synthetic two-building fixture.
// This checks draw-range ownership, not a rendered campus or GPU benchmark.
const THREE = require('../three.min.js');
global.window = global;
window.THREE = THREE;
require('../facade-opening.js');
require('../facade-instances.js');
let checks = 0;
function check(ok, label) { if (!ok) throw Error(label); checks++; }
const eq = (a,b,label) => check(JSON.stringify(a)===JSON.stringify(b),label);
const jobs = [];
window.BuildQueue = {slices(name, step) { jobs.push(step); }};
const scene = new THREE.Scene(), mat = new THREE.MeshStandardMaterial();
const lod = window.FacadeInstances.create((tile,u,v)=>[u,v],true);
lod.define(0,{left:.7,right:2.9,bottom:.8,top:3,depth:.24,glassTile:1,
  frameColor:'#888888',revealColor:'#999999'});
const geo = new THREE.BufferGeometry();
const acc = {indices:[0,1,2]};
const make = (name,x) => ({name,bb:[x,0,x+3.6,4],mesh:new THREE.Mesh()});
const a=make('QA-A',0), b=make('QA-B',300);
lod.begin(a,acc);lod.record(a,acc,0,[0,0],[3.6,0],[0,1],0,3.8);
const flatA=[3,4,5,3,5,6];acc.indices.push(...flatA,7,8,9);
lod.begin(b,acc);lod.record(b,acc,0,[303.6,0],[300,0],[0,1],0,3.8);
const flatB=[10,11,12,10,12,13];acc.indices.push(...flatB);
const roof=[14,15,16];acc.indices.push(...roof);
geo.setIndex(acc.indices);geo.addGroup(0,18,0);geo.addGroup(18,3,1);
const shell=new THREE.Mesh(geo,[mat,mat]);scene.add(shell);
lod.bind(shell,[a,b],scene);
const g={camera:{position:{x:150,z:0}}};
const active=()=>Array.from(geo.index.array.slice(0,geo.groups[0].count));
const names=()=>scene.children.filter(o=>o.name.startsWith('facade-')).map(o=>o.name).sort();
const fixed=[0,1,2,7,8,9];
function state(flats, expectedNames,label){
  eq(active(),fixed.concat(...flats),label+' flat draw range');
  eq(names(),expectedNames.sort(),label+' detail ownership');
  eq(Array.from(geo.index.array.slice(18,21)),roof,label+' roof unchanged');
  eq(geo.groups[1].count,3,label+' roof draw range');
}
const detail=n=>['facade-glazing-'+n,'facade-profiles-'+n];
function move(x,mobile=false){g.camera.position.x=x;lod.update(g,mobile);}
function drain(){while(jobs.length){const job=jobs.shift();check(job(Infinity)===true,'queued detail completes');}}
state([flatA,flatB],[],'far');
move(0);state([flatA,flatB],[],'before async build');drain();
state([flatB],detail('QA-A'),'near A');
let glass=scene.getObjectByName('facade-glazing-QA-A');
check(glass.geometry.attributes.position.array.some((v,i)=>i%3===2&&Math.abs(v+.24)<1e-5),'A recessed glazing');
check(glass.geometry.attributes.uv1.count===glass.geometry.attributes.position.count,'night UV preserved');
move(115);state([flatB],detail('QA-A'),'desktop hysteresis');
move(123);state([flatA,flatB],[],'desktop exit');
move(300);drain();state([flatA],detail('QA-B'),'near mirrored B');
glass=scene.getObjectByName('facade-glazing-QA-B');
check(glass.geometry.attributes.position.array.some((v,i)=>i%3===2&&Math.abs(v+.24)<1e-5),'B recessed glazing');
move(380,true);state([flatA,flatB],[],'mobile exit');
move(300,true);state([flatA],detail('QA-B'),'mobile reentry');
b.collapsed=true;move(300,true);state([flatA,flatB],[],'collapsed B');
check(lod.stats.residentDetails===0,'distant/collapsed detail released');
b.collapsed=false;move(0);move(150);drain();state([flatA,flatB],[],'abandoned queue');
move(0);drain();state([flatB],detail('QA-A'),'rebuild A');

// Interrupt a partially built multi-bay facade, then check disposal and re-entry.
{
  const s=new THREE.Scene(),owner=make('QA-partial',0),a2={indices:[]};
  const l2=window.FacadeInstances.create((tile,u,v)=>[u,v],true);
  l2.define(0,{left:.7,right:2.9,bottom:.8,top:3,depth:.24,glassTile:1,
    frameColor:'#888888',revealColor:'#999999'});
  l2.begin(owner,a2);
  const flats=[0,1,2,0,2,3,4,5,6,4,6,7],fixed=[8,9,10];
  for(let i=0;i<2;i++){
    l2.record(owner,a2,0,[i*3.6,0],[(i+1)*3.6,0],[0,1],0,3.8);
    a2.indices.push(...flats.slice(i*6,i*6+6));
  }
  a2.indices.push(...fixed);
  const g2=new THREE.BufferGeometry();g2.setIndex(a2.indices);g2.addGroup(0,15,0);
  const mesh=new THREE.Mesh(g2,mat);s.add(mesh);l2.bind(mesh,[owner],s);
  const camera={camera:{position:{x:0,z:0}}};
  const move2=x=>{camera.camera.position.x=x;l2.update(camera,false);};
  const visible=()=>Array.from(g2.index.array.slice(0,g2.groups[0].count));
  const details=()=>s.children.filter(o=>o.name.startsWith('facade-'));
  const disposed=[],dispose=THREE.BufferGeometry.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose=function(){disposed.push(this);return dispose.call(this);};
  try{
    move2(0);const partial=jobs.shift();
    check(partial(-Infinity)===false,'multi-bay build yields after first bay');
    eq(visible(),fixed.concat(flats),'partial build keeps both atlas bays');
    check(details().length===0&&l2.stats.residentDetails===0,'unpublished detail not visible or resident');
    move2(300);
    check(disposed.length===1&&disposed[0]!==g2,'far move disposes unpublished detail only');
    check(partial(Infinity)===true,'abandoned partial job retires');
    eq(visible(),fixed.concat(flats),'abandon leaves full atlas intact');
    move2(0);drain();
    eq(visible(),fixed,'completed detail removes both flat bays');
    check(details().length===2&&l2.stats.builtDetails===1&&l2.stats.residentDetails===1,'exactly one complete detail published');
    const glazing=s.getObjectByName('facade-glazing-QA-partial');
    check(glazing.geometry!==disposed[0]&&glazing.geometry.attributes.uv1.count===glazing.geometry.attributes.position.count,'fresh detail has complete night UVs');
    const xs=glazing.geometry.attributes.position.array;
    check(xs.some((v,i)=>i%3===0&&v>3.6),'second bay geometry exists after restart');
    move2(300);
    check(disposed.includes(glazing.geometry)&&l2.stats.residentDetails===0,'completed detail released');
    eq(visible(),fixed.concat(flats),'final far state has only atlas faces');
    check(details().length===0&&!disposed.includes(g2),'original shell preserved');
  }finally{THREE.BufferGeometry.prototype.dispose=dispose;}
}

console.log('PASS: '+checks+' facade LOD geometry checks');

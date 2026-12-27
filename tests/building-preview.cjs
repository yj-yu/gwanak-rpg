// node tests/building-preview.cjs
// Exercise the real boot loop before the district models arrive.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const THREE = require('../three.min.js');
const D = require('../campus.json');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const index = read('index.html');
const start = index.indexOf('const B=[];\nD.b.forEach(');
const end = index.indexOf('const NAMED=B.filter',start);
assert.ok(start >= 0 && end > start);
const scene = new THREE.Scene();
const context = vm.createContext({ THREE, D, scene, styleOf:()=>'stone', MATS:{stone:new THREE.MeshBasicMaterial()} });
context.window = context;
vm.runInContext(read('campus-register.js'),context);
vm.runInContext(read('building-geometry.js'),context);
const {BuildingGeometry:geometry,CampusRegister:register} = context;
const build = vm.runInContext('(hAt,campusHeight=hAt)=>{'+index.slice(start,end)+'\nreturn B;}',context);
const close = (a,b) => assert.ok(Math.abs(a-b)<.0001, a+' != '+b);
const snapshot = JSON.stringify(D.b);

for (const terrain of [()=>50, (x,z)=>50+.032*x+.071*z]) {
  const result = build(terrain);
  const tower = result.find(b=>b.dong==='302');
  assert.equal(tower.fl,10,'302 must start with its registered ten floors');
  close(tower.h,39.7);
  let approaches = 0, corrected = 0, libraries = 0, halls = 0, museums = 0;
  const apartments = [];
  for (const b of result) {
    const raw=D.b[b.i], heights=b.p.map(([x,z])=>terrain(x,z));
    const low=Math.min(...heights), high=Math.max(...heights);
    const profile=geometry.shellProfile(raw,low,high,terrain);
    if(raw.d==='60'){
      const o=geometry.administration(raw.p);assert(o);
      const {W,LU,LW,UC,bay,passage,columns}=o;
      const slab=o.datum((u,w)=>terrain(...W(u,w)))+7.6;
      close(b.top,slab+12.8);close(b.fl,5);close(b.h,20.4);
      assert.deepEqual(b.walkEntry,W(UC,.045));assert(b.walkThrough(...b.walkEntry));
      assert(!b.walkThrough(...W(UC,1.22)),"do not walk through the vestibule");
      assert(!b.walkThrough(...W(o.commons,1.49)));
      assert(!b.walkThrough(...W(UC,LW/2)));
      assert(!b.walkThrough(...W(passage-bay+1,LW/2),1));
      assert(b.walkThrough(...W(passage-bay+1,LW/2),.32));
      for(const [u,w] of columns)assert(!b.walkThrough(...W(u,w)));
      const [a,d]=D.r[504].p,ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0);
      b.mesh.updateMatrixWorld();
      for(let j=0;j<=44;j++){
        const [x,z]=a.map((v,k)=>v+(d[k]-v)*j/44),w=o.wOf(x,z);
        if(w<.01||w>LW-.03)continue;
        assert(b.walkThrough(x,z,.35),"doorway and footprint match before detail loads");
        ray.set(new THREE.Vector3(x,terrain(x,z)+1.56,z),up);
        const hit=ray.intersectObject(b.mesh)[0];assert(hit,"underside above path");
        close(hit.point.y,slab);
      }
      for(const [u,w] of [[passage-2.2,LW/2],[passage+2.2,LW/2]]){
        const [x,z]=W(u,w),step=W(u+1,w);
        ray.set(new THREE.Vector3(x,terrain(x,z)+1.5,z),new THREE.Vector3(step[0]-x,0,step[1]-z));
        const hit=ray.intersectObject(b.mesh)[0];assert(hit,"a side wall at the second bay");
        // The midpoint intersects a granite column before the opposite wall.
        close(hit.distance,(u<passage?passage-.5:passage+bay)-u);
      }
      const mesh=b.mesh.geometry;
      assert.equal(mesh.groups.length,2);assert(mesh.index.count<=3*222);
      assert.equal(b.walkThrough(...W(LU-.1,LW-.3)),false);
      assert.equal(geometry.administration(raw.p.slice(1)),null);
      assert.equal(geometry.administration(raw.p.slice().reverse()),null);
      approaches++;continue;
    }
    if(raw.d==='63'){
      const scene=b.mesh,mesh=scene.geometry,base=terrain(-21.8,309.5)+.12;
      const r=register[raw.d];
      assert.equal(r.floors,6);
      assert.equal(b.fl,r.floors);close(b.h,r.height);close(b.top,base+26.7);
      close(b.H,b.top-low);
      assert.equal(mesh.groups.length,2);assert.ok(mesh.index.count/3<=110);
      assert.equal(profile.parts.length,4);
      scene.updateMatrixWorld();
      for(const [x,z,h] of [[-6,320,8.8],[-41,278,16.6],[-13,335,24.4],[-41,315,26.7]]){
        const ray=new THREE.Raycaster(new THREE.Vector3(x,200,z),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(scene,false)[0];
        assert.ok(hit);close(hit.point.y,base+h);
      }
      for(const part of profile.parts.slice(1)){
        assert.ok(part.raised);
        close(part.h+part.drop+(part.fl?2*profile.parts.indexOf(part):6)*profile.step,r.height);
      }
      halls++;
      continue;
    }
    if(raw.d==='62'||raw.d==='62-1'){
      const main=raw.d==='62', landing=terrain(50.317987,381.948622)+.06;
      assert.equal(b.fl,main?6:8,'library floors before detail at '+raw.d);
      close(b.top,main?Math.max(landing+19,high+7):low+42.75);
      close(b.h,b.top-low);
      const mesh=b.mesh.geometry,old=geometry.shell(b.p,raw.h+high-low,false);
      mesh.computeBoundingBox();
      close(b.mesh.position.y+mesh.boundingBox.max.y,b.top);
      assert.deepEqual(mesh.index.array,old.index.array);
      old.dispose();
      libraries++;
      continue;
    }
    if (!raw.d && /^[A-I]$/.test(raw.n) && raw.c[0]>500 && raw.c[1]<-550) {
      apartments.push(raw.n);
      assert.equal(b.fl,5,raw.n+' needs five storeys before the district loads');
      close(b.h,14.95);
      close(b.top,low+.08+14.95);
      const mesh=b.mesh.geometry,old=geometry.shell(b.p,raw.h+high-low,false);
      mesh.computeBoundingBox();
      close(mesh.boundingBox.max.y+b.mesh.position.y,b.top);
      assert.deepEqual(mesh.index.array,old.index.array);
      old.dispose();
      assert.equal(geometry.shellProfile({...raw,c:[0,0]},low,high,terrain),null);
      assert.equal(geometry.shellProfile({...raw,n:'J'},low,high,terrain),null);
      continue;
    }
    if (!profile) {
      assert.equal(b.fl,raw.fl);
      assert.equal(b.h,raw.h);
      continue;
    }
    if(raw.d==='80-1'){
      assert.equal(b.fl,4);
      close(b.h,14.6);
      assert.equal(b.floorSource,'서울시 건축물대장 표제부');
      // A linear hillside has its average exactly at each edge midpoint.
      let sum=0,perimeter=0;
      for(let i=0;i<raw.p.length;i++){
        const [x,z]=raw.p[i],[u,v]=raw.p[(i+1)%raw.p.length];
        const length=Math.hypot(u-x,v-z);
        sum+=terrain((x+u)/2,(z+v)/2)*length;perimeter+=length;
      }
      close(b.top,sum/perimeter+14.6);
      b.mesh.geometry.computeBoundingBox();
      close(b.mesh.geometry.boundingBox.max.y+b.mesh.position.y,b.top);
      continue;
    }
    const r=register[b.dong];
    assert.ok(r && r.height && r.floors);
    assert.equal(b.fl,r.floors);
    if(raw.d==='153'){
      assert.equal(b.fl,5);
      close(b.h,23.58);
      close(b.top,geometry.perimeterGrade(raw.p,terrain)+23.58);
    }
    if(raw.d==='151'){
      // The register gives 16 m. For the cantilever, follow the 17.5 m
      // exterior described by Lamberts and used by the detailed MoA mesh.
      // https://www.lamberts.info/en/project/national-university-museum-of-art
      const plan=geometry.artMuseum(b.p),{W,datum,front,door}=plan;
      const landing=datum((u,w)=>terrain(...W(u,w)));
      close(r.height,16);
      close(b.h,17.5);close(b.top,landing+17.5);close(b.H,b.top-low);
      assert.equal(profile.parts.length,3);
      assert(profile.parts[0].raised);
      assert.deepEqual(b.walkEntry,W(front+1.33,door));
      close(b.entryDistance(...b.walkEntry),0);
      assert.equal(b.entryDistance(...W(front-1,door)),Infinity);
      assert.equal(b.walkThrough(...W(front-1,door)),false);
      for(const w of [2.25,21.5])for(let u=0;u<60;u+=.25)assert(b.walkThrough(...W(u,w)));
      const mesh=b.mesh.geometry;
      mesh.computeBoundingBox();
      close(mesh.boundingBox.max.y+b.mesh.position.y,b.top);
      close(mesh.boundingBox.min.y+b.mesh.position.y,low-.3);
      assert.equal(mesh.groups.length,2);
      museums++;
      continue;
    }
    if(raw.d==='70'){
      const entry=geometry.museumEntrance(raw.p);
      close(b.top,Math.max(low,Math.min(high,entry.datum(terrain)))+14.4);
      close(b.entryDistance(...b.walkEntry),0);
      close(entry.cx,71.159485);
      close(entry.cz,-280.604);
      close(Math.hypot(b.walkEntry[0]-entry.cx,b.walkEntry[1]-entry.cz),1.42);
    }
    if(raw.d==='103'){
      close(b.top,high+21.25);
      const q=geometry.archiveEntrance(raw.p);
      close(b.entryDistance(...q.walkEntry),0);
      close(b.walkEntry[0],-79.618265);
      close(b.walkEntry[1],-61.164135);
    }
    corrected++;
    close(b.h,r.height);
    assert.ok(b.top>=low+r.height-.001 && b.top<=high+r.height+.001);
    close(b.H,b.top-low);
    const mesh=b.mesh.geometry;
    mesh.computeBoundingBox();
    close(mesh.boundingBox.max.y+b.mesh.position.y,b.top);
    close(mesh.boundingBox.min.y+b.mesh.position.y,low-.3);
    const old=geometry.shell(b.p,raw.h+high-low,false);
    assert.deepEqual(mesh.index.array,old.index.array);
    assert.equal(mesh.attributes.position.count,old.attributes.position.count);
    const uv=mesh.attributes.uv, i=mesh.index.getX(mesh.groups[1].start);
    close((uv.getY(i)-uv.getY(i+2))*b.h/mesh.boundingBox.max.y,3.8*b.fl);
    old.dispose();
  }
  assert.equal(corrected,77);
  assert.equal(museums,1);
  assert.equal(libraries,2);
  assert.equal(halls,1);
  assert.equal(approaches,1);
  assert.equal(apartments.sort().join(''),'ABCDEFGHI');
  assert.equal(JSON.stringify(D.b),snapshot);
  for (const b of result) {scene.remove(b.mesh);b.mesh.geometry.dispose();}
}
for (const input of [{d:'62-1'},{d:'63'},{d:'16-1'},{d:'302',layer:1},{d:'302',wingOf:'301'},
                     {d:'302',shelterType:'gazebo'},{d:'_test'}]) {
  assert.equal(geometry.shellProfile(input,5,10),null);
}
// Opting out of a district must keep the ordinary boot shells.
const off=vm.createContext({THREE,location:{search:'?clib=0&zs=0&zarts=0&admin=0&moa=0'},URLSearchParams});
off.window=off;
vm.runInContext(read('building-geometry.js'),off);
for(const b of D.b.filter(b=>b.d==='60'||b.d==='62'||b.d==='62-1'||b.d==='63'||b.d==='151'||b.d==='80-1'||/^[A-I]$/.test(b.n))){
  assert.equal(off.BuildingGeometry.shellProfile(b,50,50,()=>50),null);
}
// With the engineering module present, one visible tower and its lower wings
// replace the single full-height block before the road model is ready.
Object.assign(context,{location:{search:''},URLSearchParams,navigator:{userAgent:'node'},
  innerWidth:1080,innerHeight:820,setTimeout(){},setInterval(){},addEventListener(){}});
vm.runInContext(read('eng-towers.js'),context);
assert.equal(context.EngTowers.ready,false);
const early=build(()=>50);
for (const [id,probes] of [
  ['301',[[125,1288,17.08],[121,1340,17.08],[128,1380,73.47]]],
  ['302',[[128,1450,30.3],[126,1501,27.5],[120,1522,39.7]]]
]) {
  const b=early.find(x=>x.dong===id), mesh=b.mesh, geo=mesh.geometry;
  const simple=geometry.shell(b.p,b.H+.3,false);
  assert.ok(geo.index.count<=simple.index.count);
  simple.dispose();
  assert.equal(geo.groups.length,2);
  assert.equal(geo.groups[0].count,geo.groups[1].start);
  assert.equal(geo.groups[1].start+geo.groups[1].count,geo.index.count);
  mesh.updateMatrixWorld();
  for (const [x,z,roof] of probes){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,200,z),new THREE.Vector3(0,-1,0));
    const hit=ray.intersectObject(mesh,false)[0];
    assert.ok(hit,'missing roof on '+id+' over '+x+', '+z);
    close(hit.point.y,50+roof);
  }
}
for(const b of early){scene.remove(b.mesh);b.mesh.geometry.dispose();}
assert.equal(JSON.stringify(D.b),snapshot);
context.CampusRegister=undefined;
assert.equal(geometry.shellProfile({d:'302'},5,10),null);
console.log('PASS campus shell grades, floor spacing and bounded triangle counts on level and sloping sites');

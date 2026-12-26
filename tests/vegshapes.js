// 나무, 관목 모양 검사(브라우저 없이): node tests/vegshapes.js
// 삼각형 예산, NaN 없는 정점, 겨울 맨가지, 옛 도형 알아보기, 단장 함수(plantTrees, plantShrubs, plantHedges)
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),ROOT=require('path').resolve(__dirname,'..');
const document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:()=>({getContext:()=>null,style:{}}),body:{dataset:{season:'summer'}}};
const win={document,navigator:{userAgent:'node'},screen:{width:1920,height:1080},location:{search:''},performance,console,setTimeout(){},setInterval(){},URLSearchParams};
win.window=win;win.self=win;win.globalThis=win;vm.createContext(win);
const run=(src,filename)=>vm.runInContext(src,win,{filename});
run(fs.readFileSync(ROOT+'/three.min.js','utf8'),'three.min.js');
run([...fs.readFileSync(ROOT+'/index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([,s])=>s.includes('window.WoodlandTrees ='))[1],'index.html');
const T=win.THREE,W=win.WoodlandTrees,scene=new T.Scene();
// nature-kit.js 보다 먼저 만들어진 나무(본문 숲, 가로수)
const before=(kind,h,w,crown,scale)=>{const m=new T.InstancedMesh(W.geometry(kind,h,w,crown),W.material(kind),1);m.setMatrixAt(0,new T.Matrix4().makeScale(scale,scale,scale));m.setColorAt(0,new T.Color(1,1,1));scene.add(m);return m;};
const pine=before('pine',9.2,6.13,false,1),broad=before('broad',8.1,7.3,false,1),bush=before('broad',1,1,false,1.4);
win.__g={scene,camera:{position:{x:0,y:2,z:0}}};
run(fs.readFileSync(ROOT+'/nature-kit.js','utf8'),'nature-kit.js');
const K=win.NatureKit,tris=g=>g.index.count/3;
const sound=g=>{for(const n of ['position','normal','uv','color'])for(const v of g.attributes[n].array)assert.ok(Number.isFinite(v),n);for(const i of g.index.array)assert.ok(i<g.attributes.position.count);};
assert.equal(pine.geometry.userData.wood.kind,'pine');assert.equal(broad.geometry.userData.wood.kind,'broad');assert.equal(bush.geometry.userData.wood.kind,'euonymus');
for(const m of [pine,broad]){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;assert.ok(b.max.y>7&&b.max.y<11&&b.min.y<0,'높이가 옛 나무와 비슷해야 한다');}
// 옛 도형 46, 34개의 1.3배 안
for(const kind of ['zelkova','cherry','maple','redmaple','ginkgo','oak','magnolia','willow','pine','fir','metasequoia']){
  const far=W.geometry(kind,8,6),near=K.veg.geometry(kind,8,6,false,true);sound(far);sound(near);
  assert.ok(tris(far)<=(/pine|fir|meta/.test(kind)?44:60),kind+' '+tris(far));assert.ok(tris(near)<=620,kind+' '+tris(near));
  assert.equal(W.geometry(kind,8,6),far,'같은 도형을 다시 쓴다');
}
const list=[['zelkova',0],['ginkgo',9],['pine',18],['zelkova',30]].map(([sp,x])=>({sp,x,y:3,z:5,h:8}));
const trees=K.plantTrees(list,{name:'t'});assert.equal(trees.map(m=>m.name+m.count).join(),'t-zelkova2,t-ginkgo1,t-pine1');
for(const m of trees)for(const v of [...m.instanceMatrix.array,...m.instanceColor.array])assert.ok(Number.isFinite(v));
const shrubs=K.plantShrubs(['boxwood','euonymus','yew','azalea','wild'].map((sp,i)=>({sp,x:i,y:0,z:0})));for(const m of shrubs){sound(m.geometry);assert.ok(tris(m.geometry)<=105);}
const [hedge]=K.plantHedges([{sp:'boxwood',h:.7,w:.8,p:[[0,0],[11,0],[11,5.5]]}],{y:x=>x*.1});assert.equal(hedge.count,15);sound(hedge.geometry);
// 겨울: 낙엽수 잎 카드는 맨가지 칸(v 0.25~0.5)을 읽고 소나무는 그대로
const rows=g=>{const u=g.attributes.uv,v=g.attributes.gwVeg,s=new Set();for(let i=0;i<u.count;i++)if(v.getZ(i)>.5)s.add(Math.floor(u.getY(i)*4));return [...s].sort();};
const pineRows=rows(W.geometry('pine',8,6)),zelkova=W.geometry('zelkova',8,6);assert.deepEqual(rows(zelkova),[3]);
document.body.dataset.season='winter';K.veg.season();assert.deepEqual(rows(zelkova),[1]);assert.deepEqual(rows(W.geometry('pine',8,6)),pineRows);
document.body.dataset.season='autumn';K.veg.season();assert.deepEqual(rows(zelkova),[3]);
// 셰이더 문장이 줄 주석에 먹히지 않았는지(한 번 그래서 잎이 모두 사라졌다), 카드가 펼쳐지는 문장이 살아 있는지
for(const m of [W.material('broad'),W.material('pine'),K.leafMat({flatShading:true})]){
  const sh={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};m.onBeforeCompile(sh);
  for(const line of (sh.vertexShader+'\n'+sh.fragmentShader).split('\n')){const k=line.indexOf('//');assert.ok(k<0||!line.slice(k).includes(';'),line);}
  assert.match(sh.vertexShader,/mvPosition\.xyz \+= gwOut;[\s\S]*\n?.*gl_Position = projectionMatrix \* mvPosition;/);assert.match(sh.vertexShader,/#define position gwFrom\n#include <begin_vertex>\n#undef position/);
}
const g=K.shrubGeo(1,8);sound(g);assert.equal(g.attributes.leaf.count,g.attributes.position.count);assert.ok(tris(g)<164,'옛 관목보다 가볍다');
console.log('vegshapes ok',{shrubGeo:tris(g),hedge:tris(hedge.geometry)});

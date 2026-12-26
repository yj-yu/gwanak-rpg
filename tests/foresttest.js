// 숲(forest.js) 점검: node tests/run.js tests/foresttest.js 출력폴더
// 나무는 옛 그리기(?trees=0)로 본다. 새 나무 엔진이 숲을 넘겨받는 규칙은 tests/treesadopt.cjs
// 마스크, 나무 솎기(숲 안쪽 나무는 빼고 길가만), 길가 고리, 지붕 셰이더, 능선 띠가 붙었는지, 고리 나무가 차도, 인도, 건물 위에 없는지 본다.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const args=process.env.CHROME_ANGLE?['--use-angle='+process.env.CHROME_ANGLE]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await chromium.launch({args});
const p=await b.newPage({viewport:{width:800,height:500}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[forest\]|THREE\.WebGLProgram/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off&wild=off&gfx=high&trees=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Forest&&Forest.ready&&window.Roads&&Roads.ready&&window.GFX&&GFX.ready,null,{timeout:300000});
await p.waitForFunction(()=>Forest.stats().ridge);
await p.evaluate(()=>{__g.P.x=-205;__g.P.z=330;});await p.waitForTimeout(6000);
const r=await p.evaluate(()=>{const s=Forest.stats();let bad=0,n=0;const m=new THREE.Matrix4(),v=new THREE.Vector3();
  __g.scene.traverse(o=>{if(!o.userData.gwImp||!o.isInstancedMesh||o.geometry.attributes.gwC)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);v.setFromMatrixPosition(m);n++;if(Roads.blocked(v.x,v.z,0)||__g.buildingAt(v.x,v.z,0))bad++;}});
  return {s,near:n,bad};});
// After late courtyards and buildings finish, both the source and distant
// instances must agree on hidden trees. Near copies stream matrix and color.
await p.waitForFunction(()=>!window.BuildQueue?.pending,null,{timeout:60000});
await p.waitForFunction(()=>{
  const g=window.__g,near=[],far=g.scene.children.find(o=>o.userData.gwImp&&o.geometry.attributes.gwC);
  if(!far)return false;
  let offset=0;
  for(const mesh of [g.campusTrees.pine,g.campusTrees.broad]){
    for(let i=0;i<mesh.count;i++){
      const j=i*16,a=mesh.instanceMatrix.array,x=a[j+12],z=a[j+14];
      if(a[j+5]===0){
        if(far.instanceMatrix.array[(offset+i)*16+5]!==0)return false;
      }else if(Roads.blocked(x,z,0)||g.buildingAt(x,z,0))return false;
    }
    offset+=mesh.count;
  }
  for(const o of g.scene.children)if(o.userData.gwImp&&o!==far)near.push(o);
  return near.length===2&&near.every(o=>o.instanceMatrix.usage===THREE.DynamicDrawUsage&&o.instanceColor.usage===THREE.DynamicDrawUsage);
},null,{timeout:10000,polling:500});
// Adjacent sectors must cover the entire index once at both resolutions. A
// reflection camera inside the main render must not inherit its hidden sectors.
function ridgeState(){
  const g=window.__g,parts=g.scene.getObjectsByProperty("name","forest-ridge");
  if(parts.length<2)return {ok:false};
  const first=parts[0].geometry,point=new THREE.Vector3();
  let end=0,complete=true;
  for(const part of parts){
    const geo=part.geometry,{start,count}=geo.drawRange;
    complete&&=start===end&&count>0&&geo.index===first.index&&geo.attributes.position===first.attributes.position;
    end=start+count;
    for(let i=start;i<end;i++){
      point.fromBufferAttribute(geo.attributes.position,geo.index.getX(i));
      if(!geo.boundingBox.containsPoint(point)){complete=false;break;}
    }
  }
  const flags=()=>parts.map(part=>part.visible).join(",");
  function camera(direction){
    const cam=new THREE.PerspectiveCamera(50,1.4,.1,40000);
    cam.position.set(0,200,0);cam.lookAt(300*direction,100,0);cam.updateMatrixWorld();
    return cam;
  }
  const left=camera(-1),right=camera(1),original=flags();
  const begin=cam=>g.scene.onBeforeRender(g.renderer,g.scene,cam,null);
  const finish=cam=>g.scene.onAfterRender(g.renderer,g.scene,cam);
  begin(right);const rightOnly=flags();finish(right);
  begin(left);const leftOnly=flags();
  begin(right);const nested=flags();finish(right);const restored=flags();finish(left);
  return {triangles:end/3,sectors:parts.length,ok:complete&&end===first.index.count&&leftOnly!==rightOnly&&
    nested===rightOnly&&restored===leftOnly&&flags()===original};
}
r.treeTriangles=await p.evaluate(()=>{
  const {pine,broad}=__g.campusTrees;
  const far=__g.scene.children.find(o=>o.userData.gwImp&&o.geometry.attributes.gwC);
  return {pine:pine.geometry.index.count/3,broad:broad.geometry.index.count/3,far:far.geometry.index.count/3,
    maps:!!(pine.material.map?.image&&broad.material.map?.image),
    shared:Roads.streetTrees.material.map===broad.material.map};
});
r.ridgeHigh=await p.evaluate(ridgeState);
await p.evaluate(()=>GFX.set("low"));
await p.waitForFunction(high=>__g.scene.getObjectByName("forest-ridge").geometry.index.count<high*3,r.ridgeHigh.triangles);
r.ridgeLow=await p.evaluate(ridgeState);
console.log(JSON.stringify(r));const trees=r.treeTriangles;const ok=trees.maps&&trees.shared&&trees.pine<=34&&trees.broad<=46&&trees.far===2&&r.ridgeHigh.ok&&r.ridgeLow.ok&&r.s.canopy&&r.s.ridge&&r.s.thin&&r.s.thin.after<r.s.thin.before&&r.s.ring[0]+r.s.ring[1]>0&&r.bad===0&&!errs.length;
if(errs.length)console.log('errors',errs.slice(0,6));console.log(ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1);})();

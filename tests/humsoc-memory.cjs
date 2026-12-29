// node tests/humsoc-memory.cjs
// Real footprints, height grid and facade builders. The renderer only needs
// to supply an empty atlas to exercise both distance levels.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../three.min.js"),campus=require("../campus.json");
const read=file=>fs.readFileSync(path.resolve(__dirname,"..",file),"utf8");
function height(x,z){
  const [x0,z0,x1,z1]=campus.bounds,n=campus.hm.n;
  const u=(x-x0)/(x1-x0)*(n-1),v=(z-z0)/(z1-z0)*(n-1);
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,k=j*n+i,a=campus.hm.v;
  return (a[k]*(1-s)+a[k+1]*s)*(1-t)+(a[k+n]*(1-s)+a[k+n+1]*s)*t-40;
}
function exercise(source,phone){
  const B=campus.b.map(b=>({dong:b.d,name:b.n,p:b.p.map(q=>q.slice()),c:b.c.slice(),mesh:new T.Mesh(),
    bb:[Math.min(...b.p.map(q=>q[0])),Math.min(...b.p.map(q=>q[1])),Math.max(...b.p.map(q=>q[0])),Math.max(...b.p.map(q=>q[1]))]}));
  const BYDONG=new Map();for(const b of B)if(!BYDONG.has(b.dong))BYDONG.set(b.dong,b);
  const camera=new T.PerspectiveCamera();camera.position.set(-244,40,-440);
  const g={B,BYDONG,camera,scene:new T.Scene(),hAt:height};
  const queue=new Map();
  const w={THREE:T,__isMobile:phone,BuildQueue:{slices(name,step){queue.set(name,step);}}};
  for(const mod of ["building-geometry.js","facade-opening.js"])new Function("window","THREE",read(mod))(w,T);
  const windowBatch=w.FacadeOpening.windowBatch;
  let batches=0;
  w.FacadeOpening.windowBatch=wall=>{
    assert(wall?.attributes?.normal&&wall.attributes.color,"use the installed wall format");
    ++batches;
    return windowBatch(wall);
  };
  const end=source.indexOf("  API.stats.bridges=nBr;");
  assert(end>0);
  const body=source.slice(0,end).replace("const built={};","const built=window.data={};")+
    "return {built,levels:lods,nBr};}\nG=window.g;window.task=build({map:null,rmt:null,emi:null});})();";
  w.g=g;
  new Function("window","location","navigator","addEventListener","FacadeOpening","BuildingGeometry",body)(
    w,{search:""},{userAgent:phone?"Android":"desktop"},()=>{},w.FacadeOpening,w.BuildingGeometry);
  let maxScalars=0,maxLists=0,turns=0,ready;
  const walls=new Map();
  for(;;){
    const r=w.task.next();
    ++turns;if(r.done){ready=r.value;break;}
    assert(turns<500);
    const pending=Object.values(w.data).filter(b=>b.A);
    maxLists=Math.max(maxLists,pending.length);
    let count=0;
    for(const b of pending)for(const k of ["p","n","u","c","ix","far"])count+=b.A[k].length;
    maxScalars=Math.max(maxScalars,count);
    for(const [id,b] of Object.entries(w.data)){
      if(!b.A)continue;
      const a=b.A;
      assert(a.n.move&&a.ix.move&&a.far.move,"unbounded wall columns at "+id);
      if(b.c.ty!=="jaha")assert(a.p.move,"position "+id);
      if(id!=="16"&&id!=="16-1")assert(a.u.move,"uv "+id);
      walls.set(id,["p","n","u","c","ix","far"].map(k=>a[k]).filter(s=>s.move));
    }
  }
  assert.equal(walls.size,ready.levels.length);
  for(const columns of walls.values())for(const col of columns)assert.equal(col.length,0,"wall column not released");
  walls.clear();
  // Capture only the close-up windows. Equal profiles on one building
  // should not keep their own settings and two bar arrays until visited.
  const write=w.FacadeOpening.write,profiles=new Map();
  let reused=0;
  w.FacadeOpening.write=(emit,s,part)=>{
    const key=JSON.stringify(s),previous=profiles.get(key);
    if(previous){
      assert.strictEqual(s,previous,"duplicate window settings on one facade");
      reused++;
    }else profiles.set(key,s);
    return write(emit,s,part);
  };
  let bytes=0,far=0,near=0,peak=0,checked=0;
  function finish(level){
    if(!level.update)return;
    profiles.clear();
    const step=queue.get("facade-"+(level.b.dong||level.b.name));
    assert.equal(typeof step,"function");
    const read=T.Vector3.prototype.fromBufferAttribute;
    let reads=0,iterations=0;
    T.Vector3.prototype.fromBufferAttribute=function(a,i){++reads;return read.call(this,a,i);};
    try{
      let done;
      do {
        reads=0;done=step(-Infinity);
        peak=Math.max(peak,reads);
        assert(++iterations<50000,"unfinished "+level.b.dong);
      }while(!done);
    }finally{T.Vector3.prototype.fromBufferAttribute=read;}
    ++checked;
    return level.update.finish();
  }
  for(const level of ready.levels){
    const f=level.b.mesh.geometry,detail=finish(level);
    const check=(geo,label)=>{
      assert(geo.index?.count>0);
      for(const [k,a] of Object.entries({...geo.attributes,index:geo.index})){
        bytes+=a.array.byteLength;
        if(k==="position")assert(a.array.every(Number.isFinite));
        if(k!=="index")assert.equal(a.count,geo.attributes.position.count,label);
      }
    };
    check(f,"far");far+=f.index.count/3;
    if(detail){check(detail,"near");near+=detail.index.count/3;
      assert(detail.boundingBox&&detail.boundingSphere&&Number.isFinite(detail.boundingSphere.radius));
      for(const k of ["position","normal","color","uv"])assert(detail.attributes[k].array instanceof Float32Array);
      assert(detail.index.array.every(i=>i<detail.attributes.position.count));}
  }
  console.log(JSON.stringify({phone,buildings:ready.levels.length,bridges:ready.nBr,maxLists,maxScalars,turns,bytes,far,near,checked,peak}));
  assert(reused>0,"exercise repeated windows");
  assert.equal(batches,checked);
  assert(checked>=15&&peak>0,"near window jobs");
  assert(peak<=8192,"position reads between two yields "+peak);
  assert.equal(maxLists,1,"only one building holds unconverted vertex lists");
  assert(ready.levels.length>=18&&ready.nBr>=10);
  assert(far>100000&&near>far);
  for(const [d,site] of Object.entries(w.data)){
    const b=site.b;assert(b.mesh.userData.humsoc&&b.top>b.ground,d);
    assert(!site.A&&!site.prepared,"released "+d);
  }
}
// Keep the distant glass as the final range without a second JS index list.
const original=read("zone-humsoc.js");
// Only identical windows can share the pending record.
{
  const start=original.indexOf("function sameBars("),end=original.indexOf("function fenestration(",start);
  assert(start>0&&end>start);
  const profile=Function(original.slice(start,end)+"return windowProfile;")();
  const A={},make=()=>({left:.1,right:2,bottom:1,top:2.8,depth:.2,frame:.06,frameDepth:.07,
    verticals:[.33,.66],horizontals:[.5],sillProjection:.04,sillThickness:.06});
  const first=profile(A,make());
  for(const [key,v] of Object.entries(make())){
    const other=make();
    if(Array.isArray(v))other[key][0]+=.01;
    else other[key]+=.01;
    assert.notEqual(profile(A,other),first,key);
  }
  assert.notEqual(profile(A,{...make(),horizontals:[]}),first);
  assert.equal(profile(A,make()),first);
  assert.notEqual(profile({},make()),first,"profiles must not keep another building alive");
}
const from=original.indexOf("function Acc("),end=original.indexOf("function pip(",from);
assert(from>0&&end>from);
const {Acc,toGeo}=Function("T",original.slice(from,end)+"return {Acc,toGeo}")(T);
for(const vertices of [3,65535,65536,70333]){
  const a=Acc(),last=vertices-1;
  a.p=new Float32Array(3*vertices);
  a.n=a.c=new Float32Array(a.p.length);a.u=new Float32Array(2*vertices);
  a.ix.push(0,1,2);
  a.far.push(0,2,last);
  const reference=new T.BufferGeometry().setIndex([...a.ix,...a.far]);
  a.ix.concat=()=>{throw Error("temporary JS copy of the far indices");};
  const mesh=toGeo(a);
  assert.equal(mesh.index.constructor,reference.index.constructor);
  assert.deepEqual(mesh.index.array,reference.index.array);
  assert.deepEqual(mesh.groups,[{start:0,count:6,materialIndex:0}]);
  assert.equal(a.ix.length,3,"preserve the close-up prefix");
  a.far.length=0;
  const plain=toGeo(a);
  assert.deepEqual(plain.index.array,new Uint16Array([0,1,2]));
}
for(const phone of [true,false])exercise(read("zone-humsoc.js"),phone);

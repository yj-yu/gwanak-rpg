// node tests/dressing-range.cjs
// Replay actual tree coordinates before nudging. Compare both shared views
// with the full 48 m cell scan, including thinning and equal-distance ties.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=src.indexOf("const PC="),j=src.indexOf("const _c=",i);
assert(i>0&&j>i);
let calls=0,full=0;
const math=Object.create(Math);
math.hypot=(x,z)=>{calls++;return Math.hypot(x,z);};
const Pool=new Function("T","Math",`
  const root=new T.Group(),LOW=true,_c=new T.Color();
  ${src.slice(i,j)}
  return Pool;
`)(T,math);
const points=[];
const dir=path.join(__dirname,"..","dressing");
for(const f of fs.readdirSync(dir).filter(s=>/^z\d+\.json$/.test(s)).sort()){
  const J=JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));
  for(const L of [J.trees,J.seenTrees])for(const a of Object.values(L||{})){
    let x=0,z=0;
    for(let n=0;n<a.length;n+=3){x+=a[n];z+=a[n+1];points.push([x/10,z/10]);}
  }
}
assert(points.length>500);
const stops=[[-215,-428],[67.35,207.65],[754.4,-714.6],[61,391],[611.9,111.8],[55,1221],[0,0],[-24,24],[24,-24]];
let shown=0;
for(const [near,far,thin] of [[55,380,200],[115,640,330]]){
  const make=(r0,r1,limit)=>new Pool("t",new T.PlaneGeometry(),new T.MeshBasicMaterial(),{
    r0,r1,thin:limit,color(k,v,s,c){c.setRGB(k,v,.25);return 0;}
  });
  const a=make(0,near),b=make(near,far,thin),cells=new Map();
  b.cells=a.cells;
  const all=points.concat([near,far,thin].flatMap(x=>[x-.001,x,x+.001,-x].map(v=>[v,0])));
  for(const [k,[x,z]] of all.entries()){
    const v=k%3/2,m=new T.Matrix4().makeTranslation(x,k,z);
    a.add(m.elements,x,z,null,k%5,v);
    const u=Math.floor(x/48),w=Math.floor(z/48),id=u+","+w;
    if(!cells.has(id))cells.set(id,{x:(u+.5)*48,z:(w+.5)*48,rows:[]});
    cells.get(id).rows.push([Math.fround(x),Math.fround(z),k,v]);
  }
  for(const [cx,cz] of stops)for(const p of [a,b]){
    const want=[],{r0,r1,thin=1e9}=p.o,pad=48*.71,pick=[];
    for(const l of cells.values()){
      const d=Math.hypot(l.x-cx,l.z-cz);full++;
      if(d<=r1+pad&&d>=r0-pad)pick.push([d,l]);
    }
    for(const [d,l] of pick.sort((x,y)=>x[0]-y[0]))for(const [x,z,k,v] of l.rows){
      if(!(d>r0+pad&&d<r1-pad&&d<thin-pad)){
        const q=Math.hypot(x-cx,z-cz);full++;
        if(q<r0||q>=r1||q>thin&&v>.5)continue;
      }
      want.push(k);
    }
    p.fill(cx,cz,"spring");
    assert.equal(p.shown,want.length);
    const ids=Array.from({length:p.shown},(_,k)=>p.mesh.instanceMatrix.array[k*16+13]);
    assert.deepEqual(ids,want);
    shown+=ids.length;
  }
  a.dispose();b.dispose();
}
console.log({trees:points.length,shown,full,calls});
assert(calls<full*.6,"skip distant cells before computing distance");

// node tests/road-mask.cjs
// Exercise the shipped mask constructor, including the real debug array view.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const start=src.indexOf("const RW_=Math.ceil("),end=src.indexOf("function stamp(ax,az,",start);
assert(start>0&&end>start);
const build=Function("X1","Z1","Uint8Array","Uint16Array","Uint32Array",
  "const X0=0,Z0=0;"+src.slice(start,end)+"return RAS;");
const make=module.exports=(w,h,count=()=>{})=>{
  const track=T=>class extends T {constructor(n){super(n);count(this.byteLength);}};
  return build(w,h,...[Uint8Array,Uint16Array,Uint32Array].map(track));
};
if(require.main===module){
  const {roadIslands}=require("../flowerbeds.js");
  let bytes=0;
  const campus=make(2121,2931,n=>bytes+=n);
  assert(bytes<256*1024,"empty road grid allocated "+bytes+" bytes");
  for(let x=0;x<2121;x++)campus.stamp(x,400,1);
  assert(bytes<256*1024);
  for(const [w,h] of [[16,16],[33,35],[512,513],[513,467],[4097,33]]){
    const m=make(w,h),raw=new Uint8Array(w*h);
    const write=(x,y,b)=>{m.stamp(x,y,b);if(b)raw[x+y*w]|=b;else raw[x+y*w]=0;};
    for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16){
      write(x,y,1);write(x,y,16);write(x,y,2);
      if((x+y)%80===0)write(x,y,0);
    }
    for(let x=0;x<w;x++)write(x,h-1,32);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.equal(m.cell(x,y),raw[x+w*y]);
    assert.deepEqual([...roadIslands(m,w,h,true)],[...roadIslands(raw,w,h,true)]);
    const dense=m.inspect();
    assert(dense instanceof Uint8Array);
    assert.equal(Buffer.compare(dense,raw),0);
    assert.equal(m.inspect(),dense);
    dense[1]=4;assert.equal(m.cell(1,0),4);
    m.stamp(1,0,8);assert.equal(dense[1],12);
    m.stamp(1,0,0);assert.equal(dense[1],0);
  }
  // A narrow island starts on the first cell of a tile surrounded by roads.
  const w=257,h=51,m=make(w,h),raw=new Uint8Array(w*h);
  for(const x of [15,31,159,238])for(let y=15;y<=18;y++)for(let i=x;i<=x+3;i++){
    if(i!==x&&i!==x+3&&y!==15&&y!==18)continue;
    m.stamp(i,y,3);raw[i+y*w]=3;
  }
  const islands=[...roadIslands(m,w,h,true)];
  assert.equal(islands.filter(Boolean).length,4);
  assert.deepEqual(islands,[...roadIslands(raw,w,h,true)]);
  // Across the 256th tile, an empty strip and a tile boundary must not
  // change the painted runs or create gaps in the middle of a crossing.
  const drawStart=src.indexOf("const W13="),drawEnd=src.indexOf("map.needsUpdate=true;}}catch",drawStart);
  assert(drawStart>0&&drawEnd>drawStart);
  const paint=Function("RAS","RW_","RH_","ctx","EDGES",
    "const kx=1,kz=1;let painted=0;return (function*(){"+src.slice(drawStart,drawEnd)+"})();");
  const width=513,height=291,grid=make(width,height),flat=new Uint8Array(width*height);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    if(i>=176&&i<224)continue;
    const bits=((i+j)%19<11?1:4)|((i%79)<6?8:0);
    grid.stamp(i,j,bits);
    flat[j*width+i]=bits;
  }
  function paintRows(r,edges){
    const rows=[],ctx={fillRect(...v){rows.push(this.fillStyle,...v);}};
    for(const _ of paint(r,width,height,ctx,edges))rows.push(null);
    return rows;
  }
  for(const edges of [true,false]){
    const ref=paintRows({cell:(i,j)=>flat[j*width+i],next:i=>i},edges);
    assert(ref.length>1000);
    assert.deepEqual(paintRows(grid,edges),ref);
  }
  console.log("PASS sparse road readings, page boundaries, debug writes and island order");
}

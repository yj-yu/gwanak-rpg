// node tests/dressing-colors.cjs
// Changing seasons must repaint shared cells without replacing their storage.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=src.indexOf("const PC="),j=src.indexOf("const _c=",i);
assert(i>0&&j>i);
const Pool=new Function("T",`
  const root=new T.Group(),LOW=true,_c=new T.Color();
  ${src.slice(i,j)}
  return Pool;
`)(T);
let calls=0;
function pair(sp){
  function make(){
    return new Pool("season",new T.PlaneGeometry(),new T.MeshBasicMaterial(),{
      r1:150,sp,color(k,v,s,c){calls++;c.setRGB(k/8,v,s==="spring"?.25:.75);return s==="spring"?k:k+4;}
    });
  }
  const a=make(),b=make();b.cells=a.cells;
  const put=i=>a.add(new T.Matrix4().makeTranslation(i,4,i).elements,i,i,null,i,i/4);
  put(1);put(2);
  const cell=a.cells.values().next().value;
  const run=(s,n)=>{
    const before=calls;a.fill(0,0,s);b.fill(0,0,s);
    assert.equal(calls-before,n,"each change paints once for both views");
    for(const p of [a,b]){
      const m=p.mesh;assert.equal(m.count,n);
      for(let t=0;t<n;t++){
        assert.deepEqual(Array.from(m.instanceColor.array.slice(t*3,t*3+3)),[(t+1)/8,(t+1)/4,s==="spring"?.25:.75]);
        if(sp)assert.equal(m.geometry.attributes.aSp.array[t],t+(s==="spring"?1:5));
      }
    }
  };
  run("spring",2);
  const c=cell.c,ids=cell.a;
  run("winter",2);run("spring",2);
  assert(cell.c===c,"the season replaced the whole color array");
  if(sp)assert(cell.a===ids);else assert(!cell.a,"a tree has no species attribute");
  put(3);run("winter",3);assert.notEqual(cell.c,c);
  assert.equal(cell.c.length,9);if(sp)assert.equal(cell.a.length,3);
  a.dispose();b.dispose();
}
pair(false);pair(true);
console.log("PASS shared tree and leaf colors on season change and cell growth");

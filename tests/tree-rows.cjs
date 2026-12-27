// node tests/tree-rows.cjs
// Exercise the actual tree tables without starting an animation loop.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../trees.js"),"utf8");
function test(shift){
  const scope={THREE:T,MemDiet:{tableShift:shift}};
  const code=src.replace("API.rows=ROWS;","seaT=SEASON.summer;API.inspect={grow,mark,repaint,flush,main,shade};API.rows=ROWS;");
  new Function("window","document","location","navigator",code)(scope,{},{href:"https://local.invalid/",search:"?treeview=1"},{userAgent:""});
  const {inspect:I,rows:R,uniforms:U}=scope.Trees;
  const w=1<<(shift||10),calls=[],props={__webglTexture:{},__version:0};
  const gl={pixelStorei(){},texSubImage2D(target,level,x,y,width,h,fmt,type,data,offset){
    assert.equal(x,0);assert.equal(width,w);assert.equal(data,R.a);assert.equal(offset,y*w*4);
    calls.push([y,h]);
  }};
  const renderer={getContext:()=>gl,properties:{get:()=>props},state:{activeTexture(){},bindTexture(){}}};
  const check=expected=>{I.flush(renderer);assert.deepEqual(calls.splice(0),expected);I.flush(renderer);assert.deepEqual(calls,[]);};
  I.grow(512);
  const t=U.uTi.value;
  for(const tex of [t,I.main.u.value,I.shade.u.value])assert.equal(tex.image.width,w);
  props.__version=t.version;
  I.mark(Math.floor(w/3));
  check([[0,2]]);
  const last=R.cap-1;
  I.mark(last);I.mark(last);
  check([[t.image.height-1,1]]);
  R.n=w;R.on[0]=1;R.a[0]=13;
  I.repaint();check([[0,3]]);
  R.n++;I.repaint();check([[0,4]]);
  I.mark(0);I.grow(R.cap+1);
  const next=U.uTi.value;
  assert.notEqual(next,t);assert.equal(next.image.width,w);assert.equal(R.a[0],13);check([]);
  props.__version=-1;
  I.mark(w);check([]);
  props.__version=next.version;
  I.mark(w);I.mark(0);
  check([[0,1],[3,1]]);
  console.log("PASS tree rows",w,"growth, repaint and upload offsets");
}
for(const shift of [9,8,undefined])test(shift);

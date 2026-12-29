// node tests/inscription-atlas.cjs
// The science and engineering groups share an atlas. Keep the same logical
// positions on the UV grid, including the very narrow equipment panels.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../zone-natsci.js"),"utf8");
const start=src.indexOf("window.CampusInscriptions="),end=src.indexOf("if(API.off)return;",start);
assert.ok(start>0&&end>start);
function build(guarded){
  const T={...require("../three.min.js"),__mobGuarded:guarded},window={};
  const labels=[],stack=[],boards=[];
  let x=0,y=0,s=1,t=1;
  const ctx=new Proxy({
    scale(a,b){s*=a;t*=b;},translate(a,b){x+=s*a;y+=t*b;},
    save(){stack.push([x,y,s,t]);},restore(){[x,y,s,t]=stack.pop();},
    measureText(v){return {width:v.length*20};},
    fillText(v,u,w){labels.push([v,x+s*u,y+t*w,s,t]);}
  },{get:(o,k)=>o[k]??(()=>{})});
  const document={createElement(k){
    assert.equal(k,"canvas");
    const board={getContext:()=>ctx};
    boards.push(board);return board;
  }};
  Function("window",fs.readFileSync(require.resolve("../sign-lettering.js"),"utf8"))(window);
  Function("window","document","T","SignLettering",src.slice(start,end))(window,document,T,window.SignLettering);
  const api=window.CampusInscriptions,root=new T.Group();
  for(const id of ["25-entry","139-dials","43-2-entry","32-fence"]){
    const batch={};
    api.place(batch,id,[7,20],[0,1],4,2,.85);
    api.mount(root,batch);
  }
  assert.equal(boards.length,1);
  const m=root.children[0].material;
  for(const o of root.children)assert.equal(o.material,m);
  assert.equal(m.map.image,boards[0]);
  const size=guarded?512:1024;
  assert.deepEqual([boards[0].width,boards[0].height],[size,size]);
  assert.ok(labels.some(a=>a[0]==="25동")&&labels.some(a=>a[0]==="E43-2"));
  assert.equal(stack.length,0);
  return {text:labels.map(([v,...values])=>[v,...values.map(k=>k/size)]),
    geom:root.children.map(o=>Object.values(o.geometry.attributes).map(a=>a.array))};
}
const full=build(false),small=build(true);
assert.deepEqual(small,full);
console.log("PASS shared campus inscriptions",full.text.length,full.geom.length);

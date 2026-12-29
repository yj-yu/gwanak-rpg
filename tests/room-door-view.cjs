// node tests/room-door-view.cjs
// Return the door image immediately, after the scene is disposed, or not at all.
"use strict";
const TH=require("../three.min.js"),fs=require("node:fs"),assert=require("node:assert/strict");
const uploads=require("./_room-uploads.cjs")(TH);
const src=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
const start=src.indexOf("tex(w,h,draw,"),end=src.indexOf("add(m,x,y,z,",start);
assert(start>0&&end>start);
const dispose=Function("window",src.slice(src.indexOf("function dispose(r)"),src.indexOf("function prepareActor("))+"\nreturn dispose;")({});
for(const [file,gate] of [["room-studygarden",5],["room-mediahall",1]]){
  const code=fs.readFileSync(require.resolve("../"+file+".js"),"utf8");
  const line=code.split("\n").find(l=>l.includes("tex/view/gate"+gate+".webp"));
  assert(line);
  for(const low of [false,true])for(const state of ["late","ready","failed"]){
    let deliver,released=0;
    const base="https://local.invalid/"+file+".js?v=123";
    const T={...TH,TextureLoader:class{
      load(url,done,progress,fail){
        assert.equal(url,"https://local.invalid/tex/view/gate"+gate+".webp");
        const t=new TH.Texture();
        t.addEventListener("dispose",()=>released++);
        deliver=()=>{
          if(state==="failed"){fail();return;}
          t.image={width:1100,height:550};t.needsUpdate=true;done(t);
        };
        return t;
      }
    }};
    const c=Function("window","TH","return ({"+src.slice(start,end)+"});")({MemDiet:uploads},T);
    const scene=new TH.Scene(),m=new TH.MeshBasicMaterial(),version=m.version;
    scene.add(new TH.Mesh(new TH.PlaneGeometry(2,1),m));
    Function("T","base","base_","view","street","low","c",line)(T,base,base,m,m,low,c);
    if(state==="late")dispose({scene});
    deliver();
    if(state!=="ready"){
      assert.equal(m.map,null,file+" "+state+" must not change the closed door material");
      assert.equal(m.version,version);
    }else{
      assert.equal(m.map.colorSpace,TH.SRGBColorSpace);
      assert.equal(m.map.anisotropy,gate===5&&low?2:4);
      assert.equal(m.version,version+1);
    }
    assert.equal(uploads.pending(),0,file+" background prefetch");
    if(state!=="late")dispose({scene});
    assert.equal(released,state==="failed"?0:1,file+" "+state+" texture lifetime");
  }
}
console.log("PASS both entrances, early exit, normal completion and failed image");

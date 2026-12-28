// node tests/zone-beds.cjs
// The rim shares a prototype. Only the baked bottoms may follow the slope.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const src=read("zone-assets.js"),lib=read("assets.js");
const build=Function("THREE","groundY",`
  ${lib.slice(lib.indexOf("const T=THREE;"),lib.indexOf("\n",lib.indexOf("const cyl=")))}
  ${src.slice(src.indexOf("const M4=new T.Matrix4()"),src.indexOf("const lw="))}
  const API={},labels=[],drawBanner=()=>0,C_BOOTH=()=>0,C_SMALL=()=>0;
  const quad=(z,c,x,y,v,yaw,u,b)=>labels.push(y+b);
  ${src.slice(src.indexOf("const ICO0="),src.indexOf("const TOR="))}
  ${src.slice(src.indexOf("const P_="),src.indexOf("const BIKEC="))}
  ${src.slice(src.indexOf("const ITEM="),src.indexOf("function placeItem("))}
  return (kind,x,z,yaw)=>{
    labels.length=0;const a={st:[],sm:[],fl:[]};
    lay(a,kind,x,groundY(x,z),z,yaw,0);
    const list=a.st.concat(a.sm);
    return {list,plants:a.fl,labels:labels.slice(),g:mergeBaked(list)};
  };
`);
for(const slope of [0,.17,-.18]){
  const h=(x,z)=>100+slope*x-.8*slope*z,make=build(T,h);
  for(const kind of ["bed","roundBed"]){
    let model,snapshot;
    for(const yaw of [0,Math.PI/4,1.13,-.47]){
      const {list,plants,g}=make(kind,5,-7,yaw);
      assert.equal(list.length,1);
      const p=list[0],base=p.geo.attributes.position,baked=g.attributes.position;
      if(!model){model=p.geo;snapshot=base.array.slice();}
      assert.equal(p.geo,model);assert.deepEqual(base.array,snapshot);
      assert.deepEqual(plants,[[kind,5,p.y,-7,yaw,0]]);
      assert.equal(base.count,baked.count);
      if(!slope)assert.equal(p.y,h(5,-7)-.02);
      let feet=0;
      for(let i=0;i<base.count;i++){
        const y=baked.getY(i),ground=h(baked.getX(i),baked.getZ(i));
        if(base.getY(i)<.001){feet++;assert(y<ground-.005,kind+" does not reach the slope");}
        else{
          assert(Math.abs(y-p.y-base.getY(i))<.00002,"level cap");
          assert(y>ground+.02,"buried rim");
        }
      }
      assert(feet>0);
      g.dispose();
    }
    model.dispose();
  }
}
for(const kind of ["banner","booth"]){
  const terrain=(x,z)=>37+.12*x-.13*z,make=build(T,terrain);
  for(const yaw of [0,.85,-1.75]){
    const {g,list,labels}=make(kind,2,6,yaw);
    const base=list[0],raw=base.geo.attributes.position,pos=g.attributes.position;
    assert.equal(pos.count,raw.count);
    let supports=0;
    for(let i=0;i<pos.count;i++){
      if(raw.getY(i)<.001){
        assert(pos.getY(i)<terrain(pos.getX(i),pos.getZ(i)),kind+" floating leg");
        supports++;
      }else assert(Math.abs(pos.getY(i)-base.y-raw.getY(i))<.00002,"unmodified upper assembly");
    }
    assert(supports>0);
    assert.deepEqual(labels,kind==="banner"?[base.y+2.62,base.y+2.62]:[base.y+2.18]);
    g.dispose();
  }
}
console.log("PASS flower beds, banner and booth supports, sign heights and shared shapes");

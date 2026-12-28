// node tests/zone-beds.cjs
// The rim shares a prototype. Only the baked bottoms may follow the slope.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const src=read("zone-assets.js"),lib=read("assets.js");
const build=Function("THREE","groundY",`
  ${lib.slice(lib.indexOf("const T=THREE;"),lib.indexOf("\n",lib.indexOf("const cyl=")))}
  ${src.slice(src.indexOf("const M4=new T.Matrix4()"),src.indexOf("/* 글씨 아틀라스"))}
  const API={},labels=[],drawBanner=()=>0,C_BOOTH=()=>0,C_SMALL=()=>0,C_PAINT=()=>0;
  const quad=(z,c,x,y,v,yaw,u,b)=>labels.push(y+b);
  ${src.slice(src.indexOf("const ICO0="),src.indexOf("\n",src.indexOf("const TOR=")))}
  ${src.slice(src.indexOf("const P_="),src.indexOf("const BIKEC="))}
  ${src.slice(src.indexOf("const ITEM="),src.indexOf("function placeItem("))}
  return (kind,x,z,yaw)=>{
    labels.length=0;const a={st:[],sm:[],fl:[],dyn:{}};
    lay(a,kind,x,groundY(x,z),z,yaw,0);
    const list=a.st.concat(a.sm);
    const g=mergeBaked(list);
    return {list,staticCount:a.st.length,plants:a.fl,pads:a.dyn.pads,labels:labels.slice(),g:g.index?g.toNonIndexed():g};
  };
`);
for(const slope of [0,.17,-.18]){
  const h=(x,z)=>100+slope*x-.8*slope*z,make=build(T,h);
  for(const yaw of [0,.3,-.92,Math.PI/2]){
    const {list,pads,g}=make("dronePad",5,-7,yaw);
    const raw=list[0].geo.attributes.position,p=g.attributes.position,base=list[0].y;
    assert.deepEqual(pads,[[5,base,-7]]);
    if(!slope)assert.equal(base,100,"level landing");
    let top=0,bottom=0,mark=0;
    for(let i=0;i<raw.count;i++){
      const a=raw.getY(i),y=p.getY(i),ground=h(p.getX(i),p.getZ(i));
      if(a<0){assert(y<ground,"floating pad edge");bottom++;}
      else{
        assert(Math.abs(y-base-a)<.00002,"level pad and markings");
        if(Math.abs(a-.05)<.00001){assert(y>ground+.01,"buried deck");top++;}
        if(Math.abs(a-.06)<.00001){assert(y>ground+.02,"buried H");mark++;}
      }
    }
    assert(bottom&&top&&mark);
    g.dispose();
  }
  for(const kind of ["solar","gasCage"])for(const yaw of [0,.61,Math.PI/2,-1.83]){
    const {list,g}=make(kind,5,-7,yaw);
    const raw=list[0].geo.attributes.position,pos=g.attributes.position,base=list[0].y;
    let feet=0,top=0;
    if(!slope)assert.equal(base,100);
    for(let i=0;i<raw.count;i++){
      const x=raw.getX(i),y=raw.getY(i),z=raw.getZ(i);
      const h0=h(pos.getX(i),pos.getZ(i)),Y=pos.getY(i);
      if(Math.abs(y)<.0001){
        assert(Y<h0,"raised equipment foot");
        feet++;
      }else assert(Math.abs(Y-base-y)<.00002,"preserve equipment height");
      if(kind==="gasCage"&&Math.abs(y-.08)<.0001){
        assert(Y>h0+.01,"buried cage floor");top++;
      }
      // The three pairs of posts are 6 cm across, centred on z = +/- 0.55.
      if(kind==="solar"&&Math.abs(Math.abs(z)-.55)>.029&&Math.abs(Math.abs(z)-.55)<.031&&y>.5){
        const d=(y-(z>0?1:1.45))*Math.cos(.55)+(z-(z>0?.35:-.4))*Math.sin(.55);
        assert(Math.abs(d)<.02,"post must terminate inside the panel");
        top++;
      }
    }
    assert(feet>0&&top>0);
    if(kind==="solar")assert.equal(top,6*18,"all six post tops");
    g.dispose();
  }
  for(const yaw of [0,.33,1.27,-1.71]){
    const {list,g}=make("crates",5,-7,yaw),p=g.attributes.position;
    let start=0;
    for(const row of list){
      const src=row.geo.attributes.position;
      let feet=0;
      for(let i=0;i<src.count;i++){
        const j=start+i,y=p.getY(j),ground=h(p.getX(j),p.getZ(j));
        if(src.getY(i)<.001){assert(y<ground-.005,"floating crate corner");feet++;}
        else{
          assert(y>ground+.01,"crate buried in slope");
          assert(Math.abs(y-row.y-src.getY(i))<.00002,"level freight");
        }
      }
      assert(feet>0);
      start+=src.count;
    }
    assert.equal(start,p.count);
    assert.equal(list.length,2,"independent supports for the two stacks");
    const [a,b]=list;
    assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(.95,.15))<1e-6);
    if(slope)assert(Math.abs(a.y-b.y)>.005,"separate elevations");
    g.dispose();
  }
  // A painting stays visible 40 m beyond small props. It needs its frame
  // in the permanent zone mesh, with a separate rear leg and level ledge.
  for(const yaw of [0,.57,-.85,2.1]){
    const {list,staticCount,labels,g}=make("easel",5,-7,yaw),p=g.attributes.position;
    assert.equal(staticCount,1,"canvas would outlast the easel");
    assert.equal(list.length,3,"easel, stool and case have separate bases");
    const frame=list[0],a=frame.geo.attributes.position;
    assert.deepEqual(labels,[frame.y+1.3]);
    const feet=[];
    for(let leg=0;leg<3;leg++){
      let minX=1,maxX=-1,minZ=1,maxZ=-1,n=0,near=0;
      for(let i=leg*36;i<(leg+1)*36;i++){
        const y=a.getY(i),z=a.getZ(i),x=a.getX(i);
        if(y<.001){
          minX=Math.min(x,minX);maxX=Math.max(x,maxX);
          minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ);n++;
        }else{
          const d=(y-1.3)*Math.sin(.12)+(z-.05)*Math.cos(.12);
          assert(d<-.009,"support pokes through canvas");
          if(Math.abs(d+.015)<.006)near++;
        }
      }
      assert(n&&near,"leg must touch both ground and backing");
      feet.push([(minX+maxX)/2,(minZ+maxZ)/2]);
    }
    assert(feet[1][0]-feet[0][0]>.55&&feet[0][1]-feet[2][1]>.65,"tripod footprint");
    let offset=0;
    for(const part of list){
      const raw=part.geo.attributes.position;
      let contact=0;
      for(let i=0;i<raw.count;i++,offset++){
        const y=p.getY(offset),floor=h(p.getX(offset),p.getZ(offset));
        if(raw.getY(i)<.001){assert(y<floor,"dangling leg or case");contact++;}
        else assert(y>floor+.025,"buried paint supplies");
      }
      assert(contact);
    }
    assert.equal(offset,p.count);g.dispose();
  }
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
// A terrain triangle can dip between samples along the exposed edge.
{
  const h=(x,z)=>100-Math.max(0,.035-.14*Math.abs(x-5.2675)-.15*Math.abs(z+6.665),
    .035-.21*Math.abs(x-4.225)-.15*Math.abs(z+6.5));
  const {list,g}=build(T,h)("crates",5,-7,0),pos=g.attributes.position;
  let start=0;
  for(const [i,row] of list.entries()){
    const end=start+row.geo.attributes.position.count;
    let bottom=Infinity;
    for(let j=start;j<end;j++)bottom=Math.min(bottom,pos.getY(j));
    const w=i ? .35 : .535,d=i ? .35 : .335;
    for(let k=-8;k<=8;k++){
      assert(bottom<h(row.x+k*w/8,row.z+d)-.005,"gap along support edge");
    }
    assert.equal(row.y,100,"do not lift the freight");
    start=end;
  }
  g.dispose();
}
for(const kind of ["banner","booth","umb"]){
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
    assert.deepEqual(labels,kind==="banner"?[base.y+2.62,base.y+2.62]:kind==="booth"?[base.y+2.18]:[]);
    g.dispose();
  }
}
for(const slope of [0,.16,-.13]){
  const terrain=(x,z)=>37+slope*(x-.9*z),make=build(T,terrain);
  for(const yaw of [0,.85,-1.75]){
    const {g,list,labels}=make("weather",2,6,yaw),pos=g.attributes.position;
    assert.equal(list.length,2);
    assert.equal(list[0].y,list[1].y);
    if(!slope)assert.equal(list[0].y,37-.03);
    assert.deepEqual(labels,[list[0].y+.9]);
    let offset=0,corner=0,side=0,top=0,sensor=0;
    for(const item of list){
      const raw=item.geo.attributes.position;
      for(let j=0;j<raw.count;j++,offset++){
        const x=raw.getX(j),y=raw.getY(j),z=raw.getZ(j),b=pos.getY(offset);
        const h=terrain(pos.getX(offset),pos.getZ(offset));
        if(y<.001)assert(b<h,"instrument pad floats");
        else assert(Math.abs(b-item.y-y)<.00002,"level instruments");
        if(y>.059&&y<.061){top++;assert(b>h+.01,"buried pad");}
        if(Math.abs(y-.7)<.001&&Math.abs(z-2.035)<.001){
          if(Math.abs(x-2.035)<.001)corner++;
          if(Math.abs(x-1.035)<.001)side++;
        }
        if(Math.abs(y-1.05)<.001&&Math.abs(z+1)<.13)sensor=Math.max(sensor,x);
      }
    }
    assert.equal(offset,pos.count);
    assert(top&&side);
    assert.equal(corner,side,"one fence post per corner");
    assert(sensor>.96&&sensor<=1,"instrument box meets mast");
    g.dispose();
  }
}
console.log("PASS flower beds, banners, booths, instrument stations, drone pads, equipment and shared shapes");

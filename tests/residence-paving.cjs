// node tests/residence-paving.cjs [high]
// Both service roads at 903 had two differently subdivided surfaces.
// Sample the actual rendered triangles, including the edges of the warm finish.
"use strict";
const assert=require("node:assert/strict");
(async()=>{
  const low=!process.argv.includes("high"),w=await require("./_campus.cjs")({low,mountSports:true}),R=w.Roads;
  assert(R.ready);
  const faces=[];
  R.root.traverse(m=>{
    const plain=m.name==="roads-plain";
    if(!m.isMesh||(!plain&&m.name!=="roads-asphalt"))return;
    const g=m.geometry,{position:p,color}=g.attributes,ix=g.index?.array;
    for(let i=0;i<(ix?.length??p.count);i+=3){
      const a=ix?ix[i]:i,b=ix?ix[i+1]:i+1,c=ix?ix[i+2]:i+2;
      const x=p.getX(a),z=p.getZ(a),u=p.getX(b)-x,v=p.getZ(b)-z,U=p.getX(c)-x,V=p.getZ(c)-z,det=u*V-v*U;
      if(x+Math.min(0,u,U)>625||x+Math.max(0,u,U)<598||z+Math.min(0,v,V)>126||z+Math.max(0,v,V)<97||Math.abs(det)<1e-9)continue;
      // Green strips are merged with markings and kerbs into roads-plain.
      if(plain&&![a,b,c].some(j=>color.getX(j)<color.getY(j)&&color.getY(j)>1.5*color.getZ(j)))continue;
      const y=p.getY(a),warm=color.getX(a)>1.25*color.getY(a);
      faces.push({x,z,u,v,U,V,det,y,dy:p.getY(b)-y,dY:p.getY(c)-y,warm,plain});
    }
  });
  function surface(x,z){
    let warm=-Infinity,base=-Infinity,lawn=-Infinity;
    for(const f of faces){
      const u=((x-f.x)*f.V-(z-f.z)*f.U)/f.det,v=((z-f.z)*f.u-(x-f.x)*f.v)/f.det;
      if(u<-.000001||v<-.000001||u+v>1.000001)continue;
      const y=f.y+u*f.dy+v*f.dY;
      if(f.plain)lawn=Math.max(lawn,y);else if(f.warm)warm=Math.max(warm,y);else base=Math.max(base,y);
    }
    return {warm,base,lawn};
  }
  let total=0,holes=0,overlap=0,step=0,blocked=0;
  for(const [x,dx,dz,half] of [[614.65,-23.3,-49.9,2],[609.16,11.5,24.9,2.1]]){
    const len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len;
    for(let i=-55;i<=55;i++)for(let j=-8;j<=8;j++){
      const t=i*.2,q=(half-.22)*j/8,X=x+t*tx-q*tz,Z=112+t*tz+q*tx;
      const {warm,base,lawn}=surface(X,Z);
      if(lawn>warm)blocked++;
      if(!Number.isFinite(warm)||warm<=Math.max(base,R.groundHeight(X,Z)))holes++;
      if(Number.isFinite(base))overlap++;
      step=Math.max(step,Math.abs(R.vehH(X,Z)-warm));total++;
    }
    for(const t of [-12,12]){
      const {warm,base}=surface(x+t*tx,112+t*tz);
      assert(Number.isFinite(base)&&!Number.isFinite(warm),"keep the two ends grey");
    }
  }
  console.log(low?"low":"high",{total,holes,overlap,step,blocked});
  assert.equal(blocked,0,"median above a travel lane");
  assert.equal(holes,0);assert.equal(overlap,0);assert(step<.034);
})().catch(e=>{console.error(e);process.exitCode=1;});

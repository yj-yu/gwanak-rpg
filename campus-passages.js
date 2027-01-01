/* 학교 시설지도와 동별 사진의 연결통로. 양 끝점은 캠퍼스 지도 좌표(m)이고 폭·단면은 사진 비례값이다. */
(() => {
  "use strict";
  const spans = [
    {id:"252", ends:["10","11"], a:[393.3,206.8], b:[388.6,216.0], width:3.20, clearance:.10, levels:4, bays:3, frame:0x526269, slab:0xc8c6ba, glass:0x7f9e9d, belt:.25, transom:2.26, entrance:true},
    {id:"253", ends:["22","23"], a:[16.2,394.6], b:[8.3,411.8], width:3.75, clearance:2.8, levels:2, bays:10, frame:0x536765, slab:0x8d9a96, glass:0x87aaa5, belt:.21, transom:2.46},
    {id:"254", ends:["25","27"], a:[-94.5,392.5], b:[-78.8,398.6], width:3.5, clearance:3.15, levels:1, bays:7, frame:0x9da9a1, slab:0xe1ded0, glass:0xb4c7bc, belt:.55, transom:2.24, supports:true},
    {id:"255", ends:["51","52"], a:[158.5,-171.0], b:[170.7,-171.6], width:3.85, clearance:3.62, levels:2, bays:5, frame:0x2d3839, slab:0x454947, glass:0x91a9ab, belt:.32, transom:1.69}
  ];
  function build(game, span, metal, glazing) {
    const T=window.THREE;
    const dx=span.b[0]-span.a[0], dz=span.b[1]-span.a[1], length=Math.hypot(dx,dz);
    const tx=dx/length, tz=dz/length, rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(dz,dx));
    const ground=(x,z)=>window.Roads?.groundHeight?.(x,z)??game.hAt(x,z);
    const center=[(span.a[0]+span.b[0])/2,(span.a[1]+span.b[1])/2];
    const sill=ground(...center)+span.clearance, floorHeight=3.22, depth=span.width, step=length/span.bays;
    const solid=[], glass=[], brick=[];
    function piece(out,u,v,y,l,h,w,color) {
      const here=new T.Vector3(span.a[0]+u*tx-v*tz,y+h/2,span.a[1]+u*tz+v*tx);
      out.push([new T.Matrix4().compose(here,rotation,new T.Vector3(l,h,w)),color]);
    }
    for(let f=0;f<=span.levels;f++){
      const floor=sill+f*floorHeight;
      piece(solid,length/2,0,floor-.18,length+.25,.18,depth+.17,span.slab);
      if(f===span.levels)break;
      for(const sign of [-1,1]){
        const v=sign*depth/2;
        piece(solid,length/2,v,floor,length,span.belt,.16,span.slab);
        piece(solid,length/2,v,floor+span.transom,length,.077,.145,span.frame);
        piece(solid,length/2,v,floor+floorHeight-.26,length,.095,.16,span.frame);
        for(let j=0;j<=span.bays;j++){
          piece(solid,j*step,v,floor+span.belt,.085,floorHeight-.18-span.belt,.147,span.frame);
          if(j<span.bays)piece(glass,(j+.5)*step,v-sign*.05,floor+span.belt,step-.075,floorHeight-.18-span.belt,.033,span.glass);
        }
        piece(solid,length/2,v-sign*.18,floor+.91,length,.046,.051,span.frame);
        // The view across 51's court shows the additional dark transom in the taller upper lights.
        if(span.id==="255"){
          piece(solid,length/2,v,floor+2.56,length,.063,.136,span.frame);
          piece(solid,length/2,v,floor+.88,length,.11,.17,span.frame);
        }
        if(span.id==="253"){
          // The green curtain wall has an opaque double channel at each slab
          // and paired smaller upper lights above full-height central panes.
          piece(solid,length/2,v,floor+.40,length,.11,.20,span.frame);
          piece(solid,length/2,v,floor+2.93,length,.056,.17,span.frame);
          for(let j=0;j<span.bays;j++)piece(solid,(j+.5)*step,v,floor+2.46,.045,.56,.13,span.frame);
        }
      }
    }
    if(span.id==="255")piece(solid,length/2,0,sill+span.levels*floorHeight-.04,length+.23,.64,depth+.31,span.slab);
    // 10·11동 사이의 오목한 접합부는 도로층에서 유리 쌍문으로 들어간다.
    if(span.entrance){
      const v=-depth/2-.06,width=length*.65,mid=length*.49;
      const front=v-1.84;
      for(let floor=1;floor<span.levels;floor++){
        const y=sill+floor*floorHeight;
        piece(brick,mid,front,y+.05,width,1.70,.19,0xffffff);
        for(const side of [-1,1])piece(brick,mid+side*width*.49,(front+v)/2,y+.05,.16,1.70,v-front,0xffffff);
        piece(solid,mid,front,y+1.75,width,.12,.19,span.slab);
        piece(solid,mid,front,y+floorHeight-.22,width,.21,.20,span.slab);
        for(let i=0;i<=4;i++)piece(solid,mid+width*(i/4-.5),front,y+1.86,.069,1.18,.105,span.frame);
        for(let i=0;i<4;i++)piece(glass,mid+width*((i+.5)/4-.5),front+.06,y+1.86,width/4-.06,1.16,.035,span.glass);
      }
      for(const u of [mid-width/2+.13,mid+width/2-.13]){
        piece(solid,u,front,sill,.37,span.levels*floorHeight,.42,span.slab);
        piece(solid,u,(front+v)/2,sill+span.levels*floorHeight-.25,.39,.29,v-front,span.slab);
      }
      piece(solid,mid,(front+v)/2,sill+span.levels*floorHeight-.23,width+.10,.27,v-front+.18,span.slab);
      // The white entrance canopy returns to the brick jambs. Three seams
      // in its sloping top and two knee braces are visible from the east road.
      for(const fraction of [-.32,0,.32])piece(solid,mid+width*fraction,front-.29,sill+2.725,.034,.031,1.35,0x9d9a94);
      for(const side of [-1,1]){
        piece(solid,mid+side*(width/2-.18),front-.25,sill+2.32,.13,.14,.88,0x9c9e99);
        piece(solid,mid+side*(width/2-.18),front+.04,sill+2.08,.13,.28,.22,0x8d928d);
      }
      piece(solid,mid,front-.20,sill+2.48,width+.44,.23,1.51,span.slab);
      for(const side of [-1,1]){
        piece(solid,mid+side*(width/2-.13),front-.64,sill,.22,2.48,.26,span.slab);
        piece(solid,mid+side*(width/2-.17),front-.76,sill+.62,.055,.064,2.0,span.frame);
      }
      const landingAt=(u,vv)=>ground(span.a[0]+u*tx-vv*tz,span.a[1]+u*tz+vv*tx);
      const first=landingAt(mid,front-2.26),door=sill+.07;
      for(let i=0;i<5;i++){
        const rise=door+(first-door)*i/4;
        piece(solid,mid,front-.73-i*.35,rise-.28,width-.56,.28,.38,span.slab);
        piece(solid,mid,front-.90-i*.35,rise+.008,width-.57,.024,.065,0xb8ac8e);
      }
      piece(solid,mid,v,sill+.025,2.26,.075,.24,span.slab);
      for(const u of [mid-1.1,mid,mid+1.1])piece(solid,u,v,sill+.10,.065,2.2,.10,span.frame);
      piece(solid,mid,v,sill+2.28,2.26,.095,.11,span.frame);
      for(const u of [mid-.14,mid+.14])piece(solid,u,v-.08,sill+.96,.041,.41,.052,0xadb1ae);
    }
    if(span.supports){
      for(const sign of [-1,1]){
        const u=length*.78,v=sign*(depth/2-.23),x=span.a[0]+u*tx-v*tz,z=span.a[1]+u*tz+v*tx,y=ground(x,z)-.1;
        if(sill>y)piece(solid,u,v,y,.26,sill-y,.28,span.slab);
      }
    }
    const group=new T.Group(),unit=new T.BoxGeometry(1,1,1);
    group.name="campus-passage-"+span.id;
    if(span.id==="253"){
      // The west roadview shows the white tank and ribbed cabinet together
      // inside a green mesh fence on the 22 side of the passage.
      const x=3.72,z=407.59,base=ground(x,z)+.07;
      const profile=[[.47,0],[.70,.20],[.90,.50],[.98,.77],[.98,4.90],[.94,5.12],[.75,5.36],[.46,5.48],[.20,5.51]];
      const tank=new T.InstancedMesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16),metal,1);
      tank.setMatrixAt(0,new T.Matrix4().makeTranslation(x,base,z));tank.setColorAt(0,new T.Color(0xe3e3d9));
      tank.name="chemistry-court-cylinder";tank.castShadow=true;tank.receiveShadow=true;tank.computeBoundingSphere();group.add(tank);
      const frame=(x,z,y,angle,w,h,d,color)=>{
        solid.push([new T.Matrix4().compose(new T.Vector3(x,y+h*.5,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),new T.Vector3(w,h,d)),color]);
      };
      for(let j=0;j<7;j++)frame(4.79+j*.128,409.78,base+.22,0,.046,4.57,.89,0xbac2c2);
      for(const y of [.38,2.44,4.68])frame(5.15,409.79,base+y,0,.99,.063,.93,0xa0aaaa);
      const fence=(a,b)=>{
        const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
        const n=Math.max(1,Math.round(len/1.32)),g=ground((a[0]+b[0])/2,(a[1]+b[1])/2);
        for(let j=0;j<=n;j++){const t=j/n;frame(a[0]+dx*t,a[1]+dz*t,g-.1,angle,.064,1.65,.064,0x709c4e);}
        for(let j=0;j<n*6;j++){const t=(j+.5)/(n*6);frame(a[0]+dx*t,a[1]+dz*t,g+.12,angle,.017,1.38,.017,0x77946d);}
        for(let j=0;j<=6;j++)frame((a[0]+b[0])/2,(a[1]+b[1])/2,g+.12+j*.23,angle,len,j===6?.048:.016,.021,0x799c60);
      };
      for(const [a,b] of [[[1.77,406.43],[2.42,411.02]],[[2.42,411.02],[6.15,410.46]],[[1.77,406.43],[4.69,406.01]]])(window.SolidLines||=[]).push([...a,...b,1.6]);
      fence([1.77,406.43],[2.42,411.02]);fence([2.42,411.02],[6.15,410.46]);fence([1.77,406.43],[4.69,406.01]);
    }

    const batches=[[solid,metal],[glass,glazing]];
    if(brick.length){
      const canvas=document.createElement("canvas");canvas.width=256;canvas.height=64;
      const ctx=canvas.getContext("2d"),colors=["#594a42","#605149","#554a44","#65554b"];
      ctx.fillStyle="#84776d";ctx.fillRect(0,0,256,64);
      for(let row=0;row<10;row++)for(let i=-1;i<16;i++){
        ctx.fillStyle=colors[(i+row*7+20)%4];ctx.fillRect(i*16+(row%2)*8+1,row*6.4+.6,15.1,5.6);
      }
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(8,game.renderer.capabilities.getMaxAnisotropy());
      batches.push([brick,new T.MeshStandardMaterial({map,roughness:.91})]);
    }
    for(const [parts,material] of batches){
      const mesh=new T.InstancedMesh(unit,material,parts.length);
      parts.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(tint));});
      mesh.castShadow=material!==glazing;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
    }
    game.scene.add(group);
    return {group,center,owners:span.ends.map(id=>game.BYDONG.get(id))};
  }
  // 13/current-kakao.jpg (July 2026). A single enclosed gallery runs over
  // the steps between 13 and 20. Both ends share the adjoining wall outlines.
  function pharmacyBridge(game,solidMaterial,glassMaterial) {
    const raw=game.D.b.find(b=>b.osmWay===300587512),b=raw&&game.B.find(b=>b.p===raw.p);
    if(!b)return;
    const T=window.THREE,p=b.p,shape=new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)));
    const slab=new T.ExtrudeGeometry(shape,{depth:.19,bevelEnabled:false});
    slab.rotateX(-Math.PI/2);
    const skin=new T.MeshStandardMaterial({color:0xd4d4cb,roughness:.76});
    b.mesh.geometry.dispose();b.mesh.geometry=slab;b.mesh.material=skin;
    const height=3.56,roof=new T.Mesh(slab,skin);
    roof.position.y=height-.19;roof.castShadow=true;roof.receiveShadow=true;b.mesh.add(roof);
    b.H=height;b.top=b.mesh.position.y+height;
    const trim=[],windows=[],posts=[];
    function beam(batch,x,z,width,depth,y,h,yaw,color) {
      const transform=new T.Matrix4().compose(new T.Vector3(x,y+h/2,z),
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),new T.Vector3(width,h,depth));
      batch.push([transform,color]);
    }
    for(const [a,c,near13] of [[p[0],p[1],.79],[p[2],p[3],.21]]){
      const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx);
      const bays=Math.round(len/1.7),pitch=len/bays;
      const at=(batch,t,w,depth,y,h,color)=>beam(batch,a[0]+dx*t,a[1]+dz*t,w,depth,y,h,yaw,color);
      at(trim,.5,len,.19,.16,.63,0xdbdbd3);
      at(trim,.5,len,.16,.79,.10,0x627269);
      at(trim,.5,len,.17,2.44,.065,0x485953);
      at(trim,.5,len,.19,2.81,.57,0xe0dfd7);
      for(let j=0;j<bays;j++){
        at(windows,(j+.5)/bays,pitch-.065,.048,.89,1.92,0x8fafa4);
        at(trim,(j+.5)/bays,.045,.10,1.02,1.42,0x687973);
        at(trim,j/bays,.075,.17,.85,1.98,0x4d5c55);
      }
      at(trim,1,.075,.17,.85,1.98,0x4d5c55);
      const x=a[0]+dx*near13,z=a[1]+dz*near13,cx=(x+b.c[0])*.5,cz=(z+b.c[1])*.5;
      const inward=Math.hypot(cx-x,cz-z)||1,px=x+(cx-x)*.35/inward,pz=z+(cz-z)*.35/inward;
      const base=(window.Roads?.groundHeight?.(px,pz)??game.hAt(px,pz))-b.mesh.position.y-.12;
      beam(trim,px,pz,.42,.48,base,-base,yaw,0xcecfc7);posts.push([px,pz]);
    }
    const unit=new T.BoxGeometry(1,1,1);
    for(const [batch,mat] of [[trim,solidMaterial],[windows,glassMaterial]]){
      const mesh=new T.InstancedMesh(unit,mat,batch.length);
      batch.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color));});
      mesh.castShadow=mat===solidMaterial;mesh.receiveShadow=true;mesh.computeBoundingSphere();b.mesh.add(mesh);
    }
    b.walkThrough=(x,z)=>posts.every(([px,pz])=>Math.hypot(x-px,z-pz)>.3);
  }
  function init(){
    const game=window.__g,T=window.THREE;
    if(!game?.BYDONG||!game.camera){setTimeout(init,150);return;}
    const qStart=window.BuildQueue?BuildQueue.wrap("PASSAGES",{dong:"10"},start):start;
    if(!window.Roads?.ready&&!window.Roads?.off&&window.Roads?.whenReady){Roads.whenReady(qStart);return;}
    qStart();
    function start(){
      const metal=new T.MeshStandardMaterial({roughness:.64,metalness:.12});
      const glass=new T.MeshStandardMaterial({roughness:.16,metalness:.14,transparent:true,opacity:.40,depthWrite:false,envMap:game.scene.environment});
      pharmacyBridge(game,metal,glass);
      const sites=spans.map(s=>build(game,s,metal,glass));
      const update=()=>{const p=game.camera.position;for(const {group,center,owners} of sites){
        group.visible=owners.every(b=>b&&!b.collapsed&&!b.ch)&&Math.hypot(p.x-center[0],p.z-center[1])<370;
      }};
      update();setInterval(update,220);
    }
  }
  init();
})();

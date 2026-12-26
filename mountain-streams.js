/* Channel centrelines come from OSM. Small cross-sections depict exposed
   gravel and a shallow wetted channel; the map does not report water depth. */
window.MountainStreams={
  mount(g,streams){
    if(!streams?.length||g.scene.getObjectByName("gwanak-mountain-streams"))return;
    const T=THREE,areas=new Map();
    const [west,north,east,south]=g.D.bounds;
    const ground=g.hAt;
    const gravel=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
    const front=new T.MeshPhongMaterial({color:0x48675d,specular:0x87938b,shininess:52,transparent:true,opacity:.62,depthWrite:false});
    const back=front.clone();back.side=T.BackSide;
    const water=[back,front];
    const rock=new T.MeshLambertMaterial({color:0xffffff,flatShading:true});
    const stoneGeo=new T.DodecahedronGeometry(1),color=new T.Color(),pose=new T.Object3D();
    function tile(x,z){
      const key=Math.floor(x/160)+","+Math.floor(z/160);
      if(!areas.has(key))areas.set(key,{bed:[],wet:[],colors:[],stones:[]});
      return areas.get(key);
    }
    function writeStrip(area,a,b,c,d,lift,band){
      const wet=band===undefined,out=wet?area.wet:area.bed;
      const emit=(poly,height)=>{
        for(let i=1;i<poly.length-1;i++)for(const [x,z] of [poly[0],poly[i],poly[i+1]]){
          out.push(x,height(x,z)+lift,z);
          if(!wet){
            const light=(band===1?.34:.42)+.065*Math.sin(x*.9+z*.73);
            color.setRGB(light,light*.95,light*.80,T.SRGBColorSpace);area.colors.push(color.r,color.g,color.b);
          }
        }
      };
      MountainTerrain.drapePolygon([a,b,c],emit);
      MountainTerrain.drapePolygon([b,d,c],emit);
    }
    for(const stream of streams){
      const pts=stream.p;
      let travel=0,prev=null,seed=Number(stream.id)>>>0;
      const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      function section(x,z,nx,nz){
        // Garden and Trails already own the waterways inside the campus.
        if(x>=west && x<=east && z>=north && z<=south){prev=null;return;}
        const width=Math.min(12,Math.max(1.1,stream.width||(stream.name==="도림천"?3.5:1.8)));
        const half=width*(.5+.09*Math.sin(travel*.11)),offset=.18*Math.sin(travel*.23);
        const point=k=>[x+(k+offset)*half*nx,z+(k+offset)*half*nz];
        const left=-.42-.13*Math.sin(travel*.21),right=.39+.11*Math.cos(travel*.27);
        const bed=[point(-1),point(left),point(right),point(1)];
        const wet=[bed[1],bed[2]];
        if(prev){
          const area=tile(x,z);
          // A strip joining two heights can cut through an intervening DEM
          // ridge. Clip its triangles to those of the terrain, as the trails do.
          for(let i=0;i<3;i++)
            writeStrip(area,prev.bed[i],prev.bed[i+1],bed[i],bed[i+1],.05,i);
          writeStrip(area,prev.wet[0],prev.wet[1],wet[0],wet[1],.085);
          if(rand()<.55){
            const edge=(rand()<.5?-1:1)*(.36+.65*rand()),[px,pz]=point(edge),p=[px,ground(px,pz)+.03,pz];
            area.stones.push({p,r:(.12+rand()**2*.52)*Math.min(1,width/2.8),y:rand()*6,l:.42+.28*rand()});
          }
        }
        prev={bed,wet};
      }
      for(let j=1;j<pts.length;j++){
        const [x,z]=pts[j-1],[bx,bz]=pts[j],dx=bx-x,dz=bz-z,dist=Math.hypot(dx,dz);
        if(dist<.05)continue;
        const n=Math.ceil(dist/2.2);
        if(!prev)section(x,z,-dz/dist,dx/dist);
        for(let i=1;i<=n;i++){
          travel+=dist/n;
          section(x+i*dx/n,z+i*dz/n,-dz/dist,dx/dist);
        }
      }
    }
    const root=new T.Group();root.name="gwanak-mountain-streams";
    for(const area of areas.values()){
      for(const [verts,mat] of [[area.bed,gravel],[area.wet,water]]){
        const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));
        if(mat===gravel)geo.setAttribute("color",new T.Float32BufferAttribute(area.colors,3));
        else{
          // At bends, opposing slopes overlap in a low camera view. Draw the
          // back faces first, with fixed materials so Three can reuse each program.
          geo.addGroup(0,verts.length/3,0);
          geo.addGroup(0,verts.length/3,1);
        }
        geo.computeVertexNormals();const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;root.add(mesh);
      }
      if(area.stones.length){
        const mesh=new T.InstancedMesh(stoneGeo,rock,area.stones.length);
        area.stones.forEach(({p,r,y,l},i)=>{
          pose.position.set(...p);pose.rotation.set(.14,y,.11);pose.scale.set(1.4*r,.52*r,r);pose.updateMatrix();
          mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,color.setRGB(l,l*.97,l*.90,T.SRGBColorSpace));
        });
        // kit-nature.js 가 이 이름과 자리 목록을 보고 스캔한 시냇돌로 바꾼다(못 받으면 이 돌을 그대로 그린다)
        mesh.name="mountain-stream-stones";mesh.userData.stones=area.stones;
        mesh.receiveShadow=true;root.add(mesh);
      }
    }
    g.scene.add(root);
  }
};

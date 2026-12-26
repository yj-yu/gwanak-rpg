/* Load the waterfall stonework and overhanging trees on the first approach. */
if(window.EngineeringFalls)window.EngineeringFalls.buildBackdrop = function (onRd,bAt) {
  "use strict";
  const T=THREE,{wall,lip,toe,waterY,crestY,bankHeight}=window.EngineeringFalls;
  let seed=4190;
  const rnd=()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646;};

  // Irregular fieldstone faces share one mesh. Staggered seeds are clipped
  // against their neighbours in metres, then fitted to the curved, battered wall.
  const distances=[0];
  for(let i=1;i<wall.length;i++)distances.push(distances[i-1]+Math.hypot(wall[i][0]-wall[i-1][0],wall[i][1]-wall[i-1][1]));
  const span=distances.at(-1),height=lip[1]-waterY+.3;
  function facePoint(s,v,out){
    let i=1;while(i<wall.length-1&&s>distances[i])i++;
    const a=wall[i-1],b=wall[i],t=(s-distances[i-1])/(distances[i]-distances[i-1]);
    const z=a[1]+t*(b[1]-a[1]),f=v/height;
    return [a[0]+t*(b[0]-a[0])-(1-f)*(lip[0]-toe[0])-.12-out,
      waterY-.3+f*(crestY(z)-waterY+.3),z];
  }
  const seeds=[],cols=Math.ceil(span/.84),rows=Math.ceil(height/.68);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)seeds.push([
    (i+.5+(rnd()-.5)*.66)*span/cols,(j+.5+(rnd()-.5)*.76)*height/rows]);
  const xyz=[],uv=[],rgb=[],col=new T.Color();
  function tri(a,b,c,color){
    col.set(color);
    for(const p of [a,b,c]){xyz.push(...p);uv.push((p[2]+.3*p[0])/2.5,p[1]/2.5);rgb.push(col.r,col.g,col.b);}
  }
  const stones=["#d2c6b8","#a89a8d","#bcb7aa","#b2a79a","#979189","#c2bda9","#c4beb9","#b3a199","#a99f89"];
  for(const [s,v] of seeds){
    let ring=[[0,0],[span,0],[span,height],[0,height]];
    for(const [q,h] of seeds){
      const du=q-s,dv=h-v;if(Math.abs(du)>2.4||Math.abs(dv)>2||(!du&&!dv))continue;
      const side=p=>(p[0]-(s+q)*.5)*du+(p[1]-(v+h)*.5)*dv,clipped=[];
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length],da=side(a),db=side(b);
        if(da<=0)clipped.push(a);
        if((da<0)!==(db<0)){const t=da/(da-db);clipped.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
      }
      ring=clipped;
    }
    const tone=stones[Math.floor(rnd()*stones.length)],rough=.10+rnd()*.15;
    const edge=ring.map(([u,h])=>facePoint(u,h,0));
    const crown=ring.map(([u,h])=>facePoint(s+(u-s)*.80,v+(h-v)*.79,rough+rnd()*.08));
    const core=facePoint(s,v,rough+.09);
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      tri(edge[i],edge[j],crown[j],tone);tri(edge[i],crown[j],crown[i],tone);tri(crown[i],crown[j],core,tone);
    }
  }
  for(let i=0,n=Math.ceil(span/.72);i<n;i++){
    const a=facePoint(span*i/n,height,0),b=facePoint(span*(i+1)/n,height,0);
    if(Math.abs((a[2]+b[2])/2-lip[2])<.95)continue;
    const back=p=>[p[0]+1.8,bankHeight(p[0]+1.8,p[2])+.015,p[2]],c=back(a),d=back(b);
    tri(a,c,d,stones[i%stones.length]);tri(a,d,b,stones[i%stones.length]);
  }
  const rockFace=new T.BufferGeometry();
  rockFace.setAttribute("position",new T.Float32BufferAttribute(xyz,3));rockFace.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  rockFace.setAttribute("color",new T.Float32BufferAttribute(rgb,3));rockFace.computeVertexNormals();
  const granite=new T.TextureLoader().load("terrain/trail-bedrock.jpg");
  granite.colorSpace=T.SRGBColorSpace;granite.anisotropy=4;
  granite.wrapS=granite.wrapT=T.RepeatWrapping;
  const rockWall=new T.Mesh(rockFace,new T.MeshLambertMaterial({map:granite,vertexColors:true,side:T.DoubleSide}));
  rockWall.name="lm-fall-wall";rockWall.receiveShadow=rockWall.castShadow=true;
  // The broadleaf stand overhangs the north wall. Reuse the photographic pine
  // and zelkova materials so leaf cut-outs and stems match the adjacent woods.
  function plantBanks(){
    const pose=new T.Object3D(),tint=new T.Color(.84,.89,.79);
    const real=window.Trees&&!Trees.off,trees=window.__g.campusTrees;if(!real&&(!trees?.broad?.userData.woodlandReady||!window.Forest?.makeParkCrown))return;
    const groups={pine:[],broad:[],scrub:[]};
    const plant=(kind,x,z,size)=>{if(!onRd(x,z,1.35)&&!bAt(x,z,1))
      groups[kind].push([x,bankHeight(x,z)-(kind==="scrub"?0:.25),z,size]);};
    for(const [kind,x,z,s] of [
      ["pine",188,904.6,.88],["broad",193.7,905.1,.84],["broad",198,906.7,.86],
      ["pine",201,906.8,.67],["broad",205,908.8,.80],["broad",206.2,917.7,.51],
      ["pine",207.5,923.4,.63],["broad",204,927.4,.57],["broad",197.4,929.6,.75],
      ["broad",186.5,936.5,.72],["pine",171.5,904.6,.73],["broad",179,904.9,.82]])plant(kind,x,z,s);
    for(let i=0;i<52;i++){
      const t=i/51,side=i%3?-1:1,z=side<0?905.2+t*6.6:922.3+t*7.7;
      plant("scrub",192+t*8+Math.sin(i*12.8)*2.8,z+Math.cos(i*9.3)*1.2,.85+.65*Math.sin(i*5.4));
    }
    if(real){// 둑의 나무는 trees.js 가, 덤불은 kit-nature.js 가 심는다
      Trees.set("lm-fall-bank",["pine","broad"].flatMap(kind=>groups[kind].map(([x,y,z,size],i)=>({sp:kind==="pine"?"pine":["oak","zelkova","maple"][i%3],form:1,x,y,z,h:size*(kind==="pine"?11:10.5)}))));
      window.KitNature?.loaded.then(ok=>{const E=ok&&KitNature.group("lm-fall-bank");if(E)for(const [x,y,z,size] of groups.scrub)E.bush("wild",x,y-.06,z,{w:Math.max(.7,size*1.5),h:Math.max(.55,size*1.15)});});
      return;
    }
    for(const kind of Object.keys(groups)){
      const list=groups[kind],small=kind==="scrub",source=small?trees.broad:trees[kind];
      if(!list.length)continue;
      const mesh=new T.InstancedMesh(small?Forest.makeParkCrown():source.geometry,source.material,list.length);
      list.forEach(([x,y,z,size],i)=>{const sx=small?size*2.7:size,sy=small?size*1.55:size;
        pose.position.set(x,y+(small?sy*.40:0),z);pose.rotation.y=i*2.399;pose.scale.set(sx,sy,sx);pose.updateMatrix();
        mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,tint);});
      mesh.name="lm-fall-bank-"+kind;mesh.castShadow=mesh.receiveShadow=true;rockWall.add(mesh);
    }
  }
  if(window.Trees&&!Trees.off||window.__g.campusTrees?.broad?.userData.woodlandReady)plantBanks();
  else addEventListener("gwanak:woodland-ready",plantBanks,{once:true});
  return rockWall;
};

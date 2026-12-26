/* Near-ground details in the July 2026 residence and research park photographs.
   Reuse local pavement chunks and one instanced mesh per occupied part of campus. */
(() => {
  "use strict";
  const roads=window.Roads,details=window.EastRoadDetails;
  if(!roads||roads.off||!details)return;
  function build(){
    if(window.ZoneSouth&&!ZoneSouth.ready&&!ZoneSouth.off&&!ZoneSouth.error){
      addEventListener("zonesouth:ready",build,{once:true});return;
    }
    if(!window.CampusWalkways?.surfacesReady){
      addEventListener("gwanak:pavedwalkways",build,{once:true});return;
    }
    const T=THREE,ground=roads.groundHeight,surface=roads.surfaceH;
    const batches=new Map(),axis=new T.Vector3(1,0,0);
    const stone=0xa6a299,metal=0xa8b1ae;
    const key=(x,z)=>Math.floor(x/90)+","+Math.floor(z/90);
    function beam(a,b,h,w,color){
      const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start),len=d.length();
      if(len<.01)return;
      const q=new T.Quaternion().setFromUnitVectors(axis,d.divideScalar(len));
      const matrix=new T.Matrix4().compose(start.add(end).multiplyScalar(.5),q,new T.Vector3(len,h,w));
      const id=key(a[0],a[2]);if(!batches.has(id))batches.set(id,[]);
      batches.get(id).push([matrix,color]);
    }
    function curb(points){
      for(let j=1;j<points.length;j++){
        const [a,b]=[points[j-1],points[j]].map(([x,z])=>[x,ground(x,z)+.046,z]);
        beam(a,b,.10,.14,stone);
      }
    }
    curb([[705.0,-163.76],[709.3,-163.95],[711.3,-164.55],[712.5,-165.4]]);
    curb([[704.96,-160.44],[708.9,-160.65],[710.6,-160.2],[712.45,-159.19]]);
    const lawn=roads.root.getObjectByName("roads-walkway-residence-lawn")?.material||
      new T.MeshLambertMaterial({color:0x80915e});
    for(const {dong,ring} of details.medians){
      roads.addRoadDetailMesh("east-"+dong+"-median",b=>{
        const ids=ring.map(([x,z])=>b.v(x,ground(x,z)+.135,z,0,1,0,x/2,z/2,1,1,1));
        for(const [a,c,d] of T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[]))
          b.tri(ids[a],ids[c],ids[d],[0,1,0]);
      },lawn);
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        beam([a[0],ground(...a)+.08,a[1]],[b[0],ground(...b)+.08,b[1]],.16,.16,stone);
      }
    }
    // The information board stands inside the north tip, facing the cross aisle.
    const signPoint=(w,h)=>[609.38+.906*w,ground(609.38,106)+h,106-.423*w];
    for(const side of [-.38,.38])beam(signPoint(side,0),signPoint(side,1.12),.055,.055,0x53565a);
    beam(signPoint(-.42,.77),signPoint(.42,.77),.69,.07,0xe1dfd6);
    beam(signPoint(-.42,.39),signPoint(.42,.39),.24,.075,0x576271);
    curb([[589.4,-369.3],[590,-368.3],[591.4,-367.6],[593.8,-367.3]]);
    // Cubical granite bollards at the edge of the agricultural college stair plaza.
    const crossings=roads.crossings();
    for(let z=463.5;z<=495;z+=2.55){
      const x=-174.06+.205*(z-463)-.40;
      if(crossings.some(c=>c.banks.some(([bx,bz])=>Math.hypot(x-bx,z-bz)<2.05)))continue;
      const h=surface(x,z)+.245;
      beam([x-.285,h,z+.059],[x+.285,h,z-.059],.49,.57,0xb9b7b0);
    }
    // 낙성대 쪽 후문 요금소(카카오 로드뷰 2025년 7월): 가운데 초소 섬과 양옆 차단기 섬. al 은 길을 따라 남쪽, ac 는 가운데에서 동쪽(m)
    {
      const at=(al,ac)=>[616.2+.18*al+.984*ac,-262+.984*al-.18*ac],Y=0xd9a916,K=0x2a2c2e,W=0xe6e7e4;
      const box=(p,q,ac,y,h,w,c)=>{const [x,z]=at(p,ac),[u,v]=at(q,ac);beam([x,surface(x,z)+y,z],[u,surface(u,v)+y,v],h,w,c);};// 길 비탈을 따라 눕는 상자
      const post=(al,ac,y0,y1,w,c)=>{const [x,z]=at(al,ac),h=surface(x,z);beam([x,h+y0,z],[x,h+y1,z],w,w,c);};
      const island=(p,q,ac,w)=>{box(p,q,ac,.09,.2,w-.2,0xa3a199);
        for(let k=0,a=p;a<q-.01;k++,a+=.55)for(const s of [-1,1])box(a,Math.min(q,a+.55),ac+s*(w/2-.07),.11,.25,.14,k%2?K:Y);
        for(const a of [p,q]){const n=Math.max(1,Math.round(w/.4));for(let k=0;k<n;k++)box(a-.09,a+.09,ac-w/2+w*(k+.5)/n,.11,.25,w/n,k%2?K:Y);}};
      const barrier=(al,ac,s)=>{post(al,ac,.2,1.2,.36,W);post(al,ac,1.2,1.3,.4,K);// 차단기 몸통과 세워 둔 막대
        const [x,z]=at(al,ac),h=surface(x,z),P=t=>[x+.984*s*t*.34,h+1.05+t*2.9,z-.18*s*t*.34];for(let k=0;k<6;k++)beam(P(k/6),P((k+1)/6),.07,.09,k%2?0xb4402f:0xf1f0ea);};
      island(0,8.6,0,1.4);island(-1.6,10,3.42,.5);island(.2,11.2,-3.42,.5);
      // 초소: 흰 몸통, 어두운 창 띠, 회색 지붕, 파란 전광판
      const base=Math.max(surface(...at(2.6,0)),surface(...at(5,0))),room=(p,q,y,h,w,c)=>{const [x,z]=at(p,0),[u,v]=at(q,0);beam([x,base+y,z],[u,base+y,v],h,w,c);};
      room(2.6,5,.65,1.05,1.24,W);room(2.68,4.92,1.62,.9,1.14,0x2b3338);room(2.6,5,2.2,.3,1.24,W);room(2.35,5.25,2.4,.1,1.5,0x9aa0a2);
      for(const [p,q] of [[2.6,2.72],[4.88,5]])for(const s of [-1,1]){const a=at(p,s*.57),b=at(q,s*.57);beam([a[0],base+1.62,a[1]],[b[0],base+1.62,b[1]],.9,.11,W);}
      room(2.4,2.56,2.68,.42,1.46,0x27397c);room(2.37,2.4,2.68,.22,1.2,0x8fb0e8);
      // 섬 앞쪽: 요금 계산기, 카메라 기둥, 파란 안내판
      post(1.7,.14,.2,1.55,.46,W);post(1.46,.14,.95,1.4,.3,K);post(.95,-.42,.2,2.05,.13,K);box(.3,.35,-.3,.62,.8,.66,0x2e6094);
      post(.7,-3.42,.2,2.0,.14,K);barrier(2.3,-3.42,-1);post(5.4,-3.42,.2,1.15,.26,W);post(8.4,-3.42,.2,1.3,.26,W);
      post(-.5,3.42,.2,1.35,.28,W);box(1.0,1.1,3.42,1.15,1.9,.42,0x27365a);barrier(2.9,3.42,1);post(6.2,3.42,.2,1.25,.26,W);
      barrier(6.4,.36,1);barrier(6.4,-.36,-1);
    }
    // Two distinct signed boarding bays: the blue outline is at the residence
    // junction, and the rear gate uses a white closed box beside its bus stop.
    const stops=[
      {x:502.97,z:132.14,dx:-.4099,dz:-.9122,width:2.72,tint:[.24,.58,.70]},
      {x:599.57,z:-340.60,dx:.0696,dz:.9976,width:2.75,tint:[.84,.83,.79]},
      {x:604.3,z:-547,dx:.0697,dz:-.9976,width:2.75,tint:[.84,.83,.79],plain:true},// 가족생활동 북행: 흰 칸만
      // 대학원생활관 양쪽 정류장의 파란 칸(1212805079, 1212805091)
      {x:565.5,z:-46.7,dx:.6278,dz:-.7784,width:2.72,tint:[.24,.58,.70]},
      {x:512.3,z:2.0,dx:-.6156,dz:.7880,width:2.72,tint:[.24,.58,.70]}
    ];
    const at=(s,along,across)=>[s.x+along*s.dx-across*s.dz,s.z+along*s.dz+across*s.dx];
    const paint=new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    roads.addRoadDetailMesh("east-markings",batch=>{
      function stripe(x,z,bx,bz,width,tint){
        const len=Math.hypot(bx-x,bz-z),nx=-(bz-z)/len*width/2,nz=(bx-x)/len*width/2;
        const ids=[[x+nx,z+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[x-nx,z-nz]].map(([px,pz])=>{
          const h=Math.max(ground(px,pz)+.021,surface(px,pz)+.012);
          return batch.v(px,h,pz,0,1,0,px,pz,...tint);
        });
        batch.quad(...ids,[0,1,0]);
      }
      const white=[.84,.83,.79],yellow=[.83,.58,.11];
      for(const s of stops){
        const half=s.width/2;
        for(const side of [-half,half])stripe(...at(s,-8.5,side),...at(s,8.5,side),.12,s.tint);
        for(const tip of [-8.5,8.5])stripe(...at(s,tip,-half),...at(s,tip,half),.12,s.tint);
      }
      // Sidewalk crosses the garage opening, with the length of each bar across the footpath.
      for(let i=0;i<12;i++){
        const z=-296.94+i*.97,x=368.16+(z+297)*.033;
        stripe(x-1.17,z,x+1.17,z-.077,.46,white);
      }
      // Research park parking rows are perpendicular to the surveyed central aisle.
      for(const side of [-1,1]){
        const edge=z=>702.6-(z+453.3)*.020+side*3.25;
        for(let z=-460.0;z<=-423;z+=2.55){
          const x=edge(z);stripe(x,z,x+side*4.65,z+side*.093,.10,white);
        }
        stripe(edge(-460),-460,edge(-424.3),-424.3,.10,white);
      }
      // The two marked spaces against 920 flank its entrance; leave the steps and ramp clear.
      const f=details.welfare;
      if(f){
        const p=(u,v)=>[f.a[0]+f.u[0]*u+f.n[0]*v,f.a[1]+f.u[1]*u+f.n[1]*v];
        for(const offset of [1.25,3.75,13.25,15.75]){
          const a=p(offset,1.45),b=p(offset,5.8);stripe(...a,...b,.085,white);
        }
        const a=p(13.25,5.80),b=p(15.75,5.80);stripe(...a,...b,.08,white);
      }
      const p=details.aprons.find(a=>a.dong==="916").ring;
      const a=p[0],b=p[1];stripe(a[0]+2.00,a[1],b[0]+2.00,b[1],.14,yellow);
    },paint);
    // Each syllable occupies a square, aligned with the direction of travel.
    // A single transparent atlas keeps the original Hangul character proportions.
    const glyphs="버스정류장",canvas=document.createElement("canvas"); /*i18n-skip*/
    canvas.width=640;canvas.height=128;
    const ctx=canvas.getContext("2d");ctx.font='900 102px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfdfd6";
    for(let i=0;i<glyphs.length;i++)ctx.fillText(glyphs[i],64+128*i,64);
    const lettering=new T.CanvasTexture(canvas);lettering.colorSpace=T.SRGBColorSpace;lettering.anisotropy=4;
    const letters=new T.MeshLambertMaterial({map:lettering,transparent:true,alphaTest:.12,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3});
    roads.addRoadDetailMesh("east-boarding-text",b=>{
      for(const s of stops)if(!s.plain)for(let i=0;i<glyphs.length;i++){
        const along=3.95-i*1.975,half=.78,uv=(i+1)/5;
        const vs=[[along+half,-half,i/5,1],[along+half,half,uv,1],[along-half,half,uv,0],[along-half,-half,i/5,0]]
          .map(([a,w,u,v])=>{const [x,z]=at(s,a,w);return b.v(x,surface(x,z)+.018,z,0,1,0,u,v,1,1,1);});
        b.quad(...vs,[0,1,0]);
      }
    },letters);
    const frame=details.welfare;
    if(frame){
      const {a,u,n,y}=frame;
      const start=9.45,end=13.16,inner=.57,outer=1.52;
      const world=(s,t)=>[a[0]+u[0]*s+n[0]*t,a[1]+u[1]*s+n[1]*t];
      const toe=ground(...world(end,(inner+outer)/2))+.025;
      const rampY=(s,t)=>{
        const [x,z]=world(s,t),height=ground(x,z)+.025;
        return Math.max(height,y+(toe-y)*(s-start)/(end-start));
      };
      // Match the existing landing height. The right-hand toe fades flush with
      // the sloping asphalt. Use the same ruled surface under the player's feet.
      const rows=Array.from({length:13},(_,i)=>start+(end-start)*i/12);
      const material=new T.MeshLambertMaterial({color:0xc4c1b8,vertexColors:true});
      roads.addWalkwayMesh("east-920-ramp",batch=>{
        const vertex=(s,t,h)=>{const [x,z]=world(s,t);return batch.v(x,h,z,0,1,0,s,t,1,1,1);};
        for(let i=1;i<rows.length;i++){
          const s=rows[i-1],e=rows[i];
          const q=[[s,inner],[e,inner],[e,outer],[s,outer]];
          batch.quad(...q.map(([s,t])=>vertex(s,t,rampY(s,t))),[0,1,0]);
          for(const t of [inner,outer]){
            const fixed=(s,h)=>vertex(s,t,h);
            batch.quad(fixed(s,rampY(s,t)),fixed(e,rampY(e,t)),fixed(e,ground(...world(e,t))-.025),
              fixed(s,ground(...world(s,t))-.025),[n[0],0,n[1]]);
          }
        }
      },material,false);
      const railPoint=(s,h)=>{const [x,z]=world(s,outer);return [x,rampY(s,outer)+h,z];};
      for(const h of [.55,.86]){
        for(let i=1;i<rows.length;i++)beam(railPoint(rows[i-1],h),railPoint(rows[i],h),.047,.047,metal);
      }
      for(let i=0;i<=4;i++){const s=start+(end-start)*i/4;beam(railPoint(s,0),railPoint(s,.86),.05,.05,metal);}
      // Interpolate the triangles of the actual deck, including their slight crossfall.
      details.rampHeight=(x,z)=>{
        if(x<700||x>709||z< -202||z> -193)return null;
        const s=(x-a[0])*u[0]+(z-a[1])*u[1],t=(x-a[0])*n[0]+(z-a[1])*n[1];
        if(s<start||s>end||t<inner||t>outer)return null;
        const i=Math.min(11,Math.floor((s-start)/(end-start)*12)),l=rows[i],r=rows[i+1];
        const f=(s-l)/(r-l),g=(t-inner)/(outer-inner);
        const h00=rampY(l,inner),h11=rampY(r,outer);
        return f>g?h00+(rampY(r,inner)-h00)*(f-g)+(h11-h00)*g:
          h00+(rampY(l,outer)-h00)*(g-f)+(h11-h00)*f;
      };
    }
    const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshLambertMaterial(),color=new T.Color();
    for(const boxes of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,boxes.length);
      boxes.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));});
      mesh.name="east-pedestrian-fixtures";mesh.userData.__pfDone=1;mesh.receiveShadow=true;mesh.computeBoundingSphere();__g.scene.add(mesh);
    }
    // Three light-trunked trees in the 918 island and the canopy tree in the
    // photographed 916 sidewalk. The shared tree atlas provides seasonal foliage.
    function plant(){
      const template=__g.campusTrees?.broad,instances=[[619.25,127.26,3.3],[622.34,133.83,3.65],[625.76,141.12,3.05],[592.7,-379.45,5.4],
        [611.9,111.8,3.2,3.55],[613.5,115.25,.76,1.15],[610.3,108.4,.60,1.06],[615.05,118.55,.67,1.16]];
      if(window.Trees&&!Trees.off){// 키 2m 넘는 것은 trees.js, 낮은 것은 kit-nature.js
        Trees.set("east-residence-trees",instances.filter(t=>t[2]>2).map(([x,z,h,width],i)=>({sp:i===3?"zelkova":"maple",x,y:surface(x,z)-.04,z,h:h*1.25,w:(width||h*.36)*2.2})));
        window.KitNature?.loaded.then(ok=>{const E=ok&&KitNature.group("east-residence");if(E)for(const [x,z,h,width] of instances)if(h<=2)E.bush("euonymus",x,surface(x,z)-.05,z,{w:width*1.3,h:h*1.35});});
        return;
      }
      if(!template?.userData.woodlandReady){
        addEventListener("gwanak:woodland-ready",plant,{once:true});return;
      }
      if(!window.Forest?.makeParkCrown)return;
      const crown=new T.InstancedMesh(Forest.makeParkCrown(),template.material,instances.length);
      const trunks=new T.InstancedMesh(new T.CylinderGeometry(.078,.125,1,7),new T.MeshLambertMaterial({color:0x544a3e}),instances.length);
      const o=new T.Object3D();
      instances.forEach(([x,z,h,width],i)=>{
        const base=surface(x,z),r=width||h*.36;
        o.position.set(x,base+h*.32,z);o.rotation.y=0;o.scale.set(1,h*.64,1);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);
        o.position.y=base+h*(width ? .58 : .73);o.rotation.y=i*2.37;o.scale.set(r,h*(width ? .84 : .36),r*.88);o.updateMatrix();crown.setMatrixAt(i,o.matrix);
        crown.setColorAt(i,color.setRGB(.64,.79-i*.025,.57));
      });
      for(const mesh of [trunks,crown]){mesh.name="east-residence-trees";mesh.userData.__pfDone=1;mesh.castShadow=true;mesh.computeBoundingSphere();__g.scene.add(mesh);}
    }
    plant();details.ready=true;
  }
  roads.whenReady(build);
})();

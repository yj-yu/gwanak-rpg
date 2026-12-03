// The campus map uses one photograph for buildings 52-2 and 207. The adjoining
// roofs have separate one-storey register entries (6.35 m and 3.50 m).
(function () {
  "use strict";
  function build(G) {
    const T=window.THREE, tall=G.BYDONG.get("52-2"), low=G.BYDONG.get("207");
    if (!tall || !low) return;
    const axis = new T.Vector2(tall.p[1][0]-tall.p[0][0], tall.p[1][1]-tall.p[0][1]).normalize();
    const ground = window.Roads?.groundHeight || G.hAt;
    const level = Math.max(...[...tall.p, ...low.p].map(p => ground(...p))) + .08;
    const unit = new T.BoxGeometry(1, 1, 1);
    const material = new T.MeshStandardMaterial({vertexColors:true, roughness:.82, metalness:.16});
    const invisible = new T.MeshBasicMaterial({visible:false});
    const floors = [];
    const eave = 5.25, ridge = tall.h, steel = "#5b676d", flange = "#8a969a";

    for (const building of [tall,low]) {
      const main = building === tall;
      const length = Math.hypot(building.p[1][0]-building.p[0][0],building.p[1][1]-building.p[0][1]);
      const width = Math.hypot(building.p[3][0]-building.p[0][0],building.p[3][1]-building.p[0][1]);
      const half = width/2, end = length/2;
      const at = (u,v) => [building.c[0]+axis.x*u-axis.y*v, building.c[1]+axis.y*u+axis.x*v];
      const local = (x,z) => [(x-building.c[0])*axis.x+(z-building.c[1])*axis.y,
        -(x-building.c[0])*axis.y+(z-building.c[1])*axis.x];
      const position=[], normal=[], colors=[], indices=[], solids=[];
      // One indexed mesh per building includes the undersides, beams and yard.
      function panel(u,v,y,w,d,h,color,grade=0) {
        const tint=new T.Color(color), src=unit.attributes.position, ns=unit.attributes.normal;
        const start=position.length/3;
        for(let i=0;i<src.count;i++){
          const across=src.getZ(i)*d,[x,z]=at(u+src.getX(i)*w,v+across);
          position.push(x,level+y+(.5+src.getY(i))*h+across*grade,z);
          const ny=ns.getY(i),nu=ns.getX(i),nv=ns.getZ(i)-ny*grade;
          const len=Math.hypot(nu,ny,nv);
          normal.push((nu*axis.x-nv*axis.y)/len,ny/len,(nu*axis.y+nv*axis.x)/len);
          colors.push(tint.r,tint.g,tint.b);
        }
        for(const i of unit.index.array)indices.push(start+i);
      }
      function obstacle(u,v,w,d){solids.push([u,v,w/2,d/2]);}

      // The centre slab is level, its outer 2.25 m descends to the terrain at
      // the edge. Adjacent slabs share their seam and exact walk mesh heights.
      const xs=[-end,-end+2.25,0,end-2.25,end];
      const zs=main?[-half,0,half-2.25,half]:[-half,-half+2.25,0,half];
      const slab=zs.map(v=>xs.map(u=>{
        const blend=Math.min(1,Math.max(0,Math.min(end-Math.abs(u),main?half-v:v+half)/2.25));
        const terrain=ground(...at(u,v))+.045;
        return terrain+(level-terrain)*blend;
      }));
      const tint=new T.Color("#b4b3a5");
      for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
        const first=position.length/3;
        for(const [dx,dz] of [[0,0],[0,1],[1,0],[1,1]]){
          const [x,z]=at(xs[i+dx],zs[j+dz]);
          position.push(x,slab[j+dz][i+dx],z);normal.push(0,1,0);colors.push(tint.r,tint.g,tint.b);
        }
        indices.push(first,first+1,first+2,first+2,first+1,first+3);
      }
      // A paved loading apron joins each open gable to the service lane.
      // Stop at the existing sidewalk or asphalt so its markings remain visible.
      if(window.Roads?.isRoad){
        const strips=Math.ceil(width),steps=6,first=position.length/3;
        const apron=new T.Color("#aaa99c");
        for(let j=0;j<=strips;j++){
          const v=width*j/strips-half;
          let span=0;
          while(span<18&&!Roads.isRoad(...at(end+span,v))&&!Roads.isSidewalk(...at(end+span,v)))span+=.25;
          for(let i=0;i<=steps;i++){
            const [x,z]=at(end+span*i/steps,v);
            position.push(x,ground(x,z)+.035,z);normal.push(0,1,0);colors.push(apron.r,apron.g,apron.b);
            if(i<steps&&j<strips){
              const a=first+j*(steps+1)+i,b=a+steps+1;
              indices.push(a,b,a+1,a+1,b,b+1);
            }
          }
        }
      }
      function floor(x,z){
        const [u,v]=local(x,z);
        if(u < -end || u > end || v < -half || v > half)return null;
        const i=xs.findIndex((val,i)=>i<xs.length-1&&u<=xs[i+1]);
        const j=zs.findIndex((val,j)=>j<zs.length-1&&v<=zs[j+1]);
        const a=(u-xs[i])/(xs[i+1]-xs[i]),b=(v-zs[j])/(zs[j+1]-zs[j]);
        const row=slab[j],next=slab[j+1];
        return a+b<=1?row[i]+a*(row[i+1]-row[i])+b*(next[i]-row[i]):
          next[i+1]+(1-a)*(next[i]-next[i+1])+(1-b)*(row[i+1]-next[i+1]);
      }
      floors.push({building,floor});

      if(main){
        const pitch=(ridge-eave)/half;
        for(const side of [-1,1]){
          const span=half+.35,mid=side*span/2,grade=-side*pitch;
          panel(0,mid,ridge-span*pitch/2-.12,length+.7,span,.12,"#96b0bd",grade);
          // Blue folded fascia and galvanized rafters are visible from the open gable.
          for(const u of [-end-.27,end+.27])
            panel(u,mid,ridge-span*pitch/2-.21,.16,span,.21,"#27749e",grade);
          panel(0,side*span,eave-.25,length+.70,.12,.22,"#366d88");
          for(let u=-end+.38;u<end;u+=(length-.76)/3)
            panel(u,mid,ridge-span*pitch/2-.38,.19,span,.23,steel,grade);
          for(let v=.9;v<half;v+=1.5){
            panel(0,side*v,ridge-v*pitch-.19,length,.075,.09,flange);
            panel(0,side*v,ridge-v*pitch-.005,length+.68,.055,.045,"#8ba5b4");
          }
        }
        panel(0,0,ridge-.065,length+.7,.21,.065,"#367ba2");
      }else{
        const h=building.h-.018*(width+.32)/2;
        panel(0,0,h-.14,length+.35,width+.32,.14,"#d4cbb5",.018);
        for(let u=-end+.35;u<end;u+=(length-.7)/3)
          panel(u,0,h-.31,.14,width,.14,steel,.018);
        for(let v=-half+.5;v<half;v+=1.4)
          panel(0,v,h-.21+v*.018,length,.09,.09,"#939592");
        // The back room and door sit behind the open loading bay.
        panel(-end+2.1,0,0,3.7,width-.55,2.9,"#b5ab90");obstacle(-end+2.1,0,3.7,width-.55);
        panel(-end+3.98,-.65,.08,.055,1.45,2.20,"#4d5e61");
        panel(-end+4.02,-.65,1.26,.055,1.18,.8,"#91b5b3");
      }

      const count=main?4:3;
      for(let k=0;k<count;k++){
        const u=-end+.40+(length-.80)*k/(count-1);
        for(const side of [-1,1]){
          const v=side*(half-.34);
          const foot=floor(...at(u,v))-level;
          const top=main?eave-.19:building.h-.018*(width+.32)/2-.20+v*.018;
          panel(u,v,foot,.23,.18,top-foot,steel);obstacle(u,v,.25,.25);
          for(const edge of [-.095,.095])panel(u,v+edge,foot,.32,.045,top-foot,flange);
        }
      }
      if(main){
        // Crane runway, bridge and maintenance rail seen beneath the eaves.
        for(const v of [-half+.42,half-.42]){
          panel(0,v,3.88,length-.65,.20,.34,steel);
          panel(0,v,3.84,length-.65,.37,.08,flange);
        }
        const bridge=2.30;
        panel(bridge,0,4.04,.44,width-.55,.32,"#747f80");
        panel(bridge+.30,0,4.08,.32,width-.65,.07,"#8e9692");
        panel(bridge+.45,0,4.71,.045,width-.65,.05,flange);
        for(let v=-half+.42;v<half;v+=1.5)panel(bridge+.45,v,4.15,.045,.045,.56,flange);
        panel(bridge,-.9,3.76,.44,.43,.34,"#757367");
        // The bridge carries a rail-side walkway and a hanging hoist block.
        for(const rail of [-.15,.15])panel(bridge+rail,-.90,3.02,.035,.035,.75,"#3c4850");
        panel(bridge,-.9,2.88,.40,.21,.20,"#a7954f");
        // Offcuts have chipped corners and unequal top faces, as in the working yard.
        for(const [u,v,w,d,h] of [[2.8,3.6,1.15,.84,.80],[.4,3.9,1.43,.88,.57],
              [-2.6,3.6,.87,1.16,.87],[4.65,3.7,.71,.84,.45],[-3.0,-3.6,1.26,.84,.72]]){
          const y=floor(...at(u,v));
          panel(u,v,y-level,w+.13,d+.13,.10,"#907458");
          const ring=[[-.44,-.50],[.36,-.48],[.50,-.29],[.48,.36],[.29,.50],[-.39,.46],[-.50,.22],[-.49,-.31]];
          const point=(i,top)=>{
            const [a,b]=ring[i%ring.length],scale=top?.91:1,[x,z]=at(u+a*w*scale,v+b*d*scale);
            return new T.Vector3(x,y+.1+(top?h*(.89+.06*((i%8)%3)):0),z);
          };
          const stoneFace=(a,b,c)=>{
            const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize();
            const start=position.length/3,tone=new T.Color("#c8c6b8").multiplyScalar(.91+.09*Math.abs(n.z));
            for(const p of [a,b,c]){position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);colors.push(tone.r,tone.g,tone.b);}
            indices.push(start,start+1,start+2);
          };
          const [cx,cz]=at(u,v);
          for(let i=0;i<ring.length;i++){
            const a=point(i,false),b=point(i+1,false),c=point(i,true),d=point(i+1,true);
            stoneFace(a,c,b);stoneFace(b,c,d);stoneFace(c,new T.Vector3(cx,y+h+.1,cz),d);
          }
          obstacle(u,v,w,d);
        }
        const benchY=floor(...at(-4.8,-2.4))-level;
        panel(-4.8,-2.4,benchY+.73,2.15,.95,.14,"#8e775c");
        for(const du of [-.86,.86])for(const dv of [-.36,.36])
          panel(-4.8+du,-2.4+dv,benchY,.11,.11,.74,steel);
        obstacle(-4.8,-2.4,2.15,.95);
      }else{
        const u=2.3,v=.8,y=floor(...at(u,v))-level;
        panel(u,v,y+.13,1.15,.80,.54,"#b5a240");
        for(const corner of [-.43,.43])for(const side of [-.42,.42])
          panel(u+corner,v+side,y,.29,.12,.29,"#333c3d");
        panel(u-.48,v,y+.50,.09,.82,.70,"#494c47");obstacle(u,v,1.15,.95);
      }

      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(position,3));
      geo.setAttribute("normal",new T.Float32BufferAttribute(normal,3));
      geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
      const mesh=new T.Mesh(geo,material);
      mesh.name="sculpture-studio-"+building.dong;mesh.receiveShadow=true;mesh.castShadow=true;
      building.mesh.material=invisible;
      mesh.position.y=-building.mesh.position.y;building.mesh.add(mesh);
      building.top=level+building.h;
      building.walkThrough=(x,z,pad=0)=>{
        const [u,v]=local(x,z);
        return !solids.some(([a,b,w,d])=>Math.abs(u-a)<w+pad&&Math.abs(v-b)<d+pad);
      };
    }
    unit.dispose();
    window.SculptureStudios={floorAt(x,z){
      for(const {building,floor} of floors){
        if(building.collapsed)continue;
        const y=floor(x,z);if(y!=null)return y;
      }
      return null;
    }};
  }
  window.PlayKit.ready(g=>{
    if(window.Roads&&!Roads.off)Roads.whenReady(()=>build(g));else build(g);
  });
})();

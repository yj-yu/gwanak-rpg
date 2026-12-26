/* 행정관 앞 잔디광장의 스누베어. 실제로는 입학·졸업 등 행사 기간에 설치한다.
   https://www.snu.ac.kr/snunow/events?bbsidx=164981&md=v
   남색 점퍼, 앞·옆·뒷모습과 제작 높이 4.5m: https://www.abr.co.kr/?bmode=view&idx=163933805
   2026년 잔디광장 설치 사진: https://edukorea.news/archives/20842
   게임에서는 상시 포토존으로 재현했다. 광장 내 지점·방향은 사진을 바탕으로 추정했다. */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('lm') === '0') return;

  // 학교 실물 정면 사진 https://www.snu.ac.kr/80th-anniversary/assets/pr-02-jUsBbmMD.jpg
  // 2026-08-08 설치 보도 https://edukorea.news/archives/20842, 사진 행사 마감 12-31
  // https://ece.snu.ac.kr/community/campus-life?bbsidx=58069&md=v
  // The landmark lawn is a separate triangulated surface above the campus terrain.
  function lawnHeight(g) {
    const lawn=g.scene.getObjectByName('lm-chongjang');
    const paving=lawn?.children.filter(mesh=>mesh.isMesh && mesh.renderOrder===-1) || [];
    for(const mesh of paving) mesh.updateWorldMatrix(true,false);
    // 글자 다섯 개의 발밑 수천 점을 잔디 전체에 광선으로 물으면 휴대폰에서 3초 넘게 멈춘다.
    // 곰과 글자 둘레의 삼각형만 1m 칸에 나눠 담아 두고 그 칸만 본다. 결과는 같다.
    const X0=-90,Z0=100,N=80,cells=new Map(),v=[0,1,2].map(()=>new THREE.Vector3());
    for(const mesh of paving){
      const position=mesh.geometry.attributes.position,index=mesh.geometry.index;
      const array=position.array,plain=!position.isInterleavedBufferAttribute&&!position.normalized,size=position.itemSize;
      const count=index?index.count:position.count,order=index?.array;
      for(let t=0;t+2<count;t+=3){
        for(let k=0;k<3;k++){
          const at=order?order[t+k]:t+k;
          if(plain)v[k].set(array[at*size],array[at*size+1],array[at*size+2]);else v[k].fromBufferAttribute(position,at);
          v[k].applyMatrix4(mesh.matrixWorld);
        }
        const [a,b,c]=v,area=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x),side=mesh.material.side;
        // 위에서 내려다보는 광선이 맞는 면만(뒷면은 양면 재질일 때만)
        if(Math.abs(area)<1e-9||side!==THREE.DoubleSide&&(area<0)===(side===THREE.BackSide))continue;
        const x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)-X0)),x1=Math.min(N-1,Math.floor(Math.max(a.x,b.x,c.x)-X0));
        const z0=Math.max(0,Math.floor(Math.min(a.z,b.z,c.z)-Z0)),z1=Math.min(N-1,Math.floor(Math.max(a.z,b.z,c.z)-Z0));
        if(x0>x1||z0>z1)continue;
        const tri=[a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,area];
        for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const key=z*N+x,list=cells.get(key);if(list)list.push(tri);else cells.set(key,[tri]);}
      }
    }
    return (x,z)=>{
      const ground=window.Roads?.groundHeight?.(x,z) ?? g.hAt(x,z);
      let top=-Infinity;
      for(const t of cells.get(Math.floor(z-Z0)*N+Math.floor(x-X0))||[]){
        const q=((x-t[0])*(t[8]-t[2])-(z-t[2])*(t[6]-t[0]))/t[9],r=((t[3]-t[0])*(z-t[2])-(t[5]-t[2])*(x-t[0]))/t[9];
        if(q<-1e-7||r<-1e-7||q+r>1+1e-7)continue;
        const y=t[1]+q*(t[4]-t[1])+r*(t[7]-t[1]);if(y<=ground+3&&y>top)top=y;
      }
      return Math.max(ground,top);
    };
  }

  function addAnniversaryLetters(g, bear, heading, floor) {
    const T=THREE, sign=new T.Group();
    sign.name='snu-80-photozone';
    const forwardX=Math.sin(heading), forwardZ=Math.cos(heading);
    // 학교 사진에서 글자는 잔디 위, 곰은 뒤쪽 테라스 위에 선다. 거리와 높이는 사진 비례 추정값.
    sign.position.set(bear.position.x+18*forwardX,0,bear.position.z+18*forwardZ);
    sign.rotation.y=heading;

    // 세리프 SNU와 원 세 개의 숫자. 양면과 옆면을 가진 독립 글자로 잔디에 세운다.
    const s=new T.Shape();
    s.moveTo(.76,.96);s.bezierCurveTo(.59,1.045,.32,1.06,.16,.94);
    s.bezierCurveTo(-.04,.8,-.006,.59,.15,.48);s.bezierCurveTo(.25,.40,.48,.34,.55,.26);
    s.bezierCurveTo(.66,.125,.52,.072,.38,.077);s.bezierCurveTo(.22,.08,.1,.17,.04,.30);
    s.lineTo(.01,.30);s.lineTo(.02,.07);s.bezierCurveTo(.20,-.017,.49,-.057,.66,.058);
    s.bezierCurveTo(.84,.17,.86,.37,.73,.51);s.bezierCurveTo(.60,.64,.38,.65,.26,.76);
    s.bezierCurveTo(.16,.85,.24,.94,.37,.95);s.bezierCurveTo(.52,.98,.66,.87,.73,.76);
    s.lineTo(.76,.76);s.closePath();
    const n=new T.Shape();
    const corners=[[0,1.01],[.24,1.01],[.86,.25],[.86,.86],[.85,.96],[.79,1.01],
      [1.04,1.01],[.99,.96],[.97,.86],[.97,0],[.81,0],[.17,.79],[.17,.15],
      [.19,.05],[.25,0],[-.01,0],[.05,.055],[.055,.15],[.055,.88],[.045,.95]];
    corners.forEach(([x,y],i)=>i?n.lineTo(x,y):n.moveTo(x,y));n.closePath();
    const u=new T.Shape();
    u.moveTo(0,1.01);u.lineTo(.32,1.01);u.quadraticCurveTo(.26,.97,.256,.90);
    u.lineTo(.256,.43);u.bezierCurveTo(.256,.17,.38,.098,.55,.098);
    u.bezierCurveTo(.78,.098,.88,.23,.88,.43);u.lineTo(.88,.91);u.quadraticCurveTo(.88,.98,.81,1.01);
    u.lineTo(1.08,1.01);u.quadraticCurveTo(1.02,.97,1.018,.9);u.lineTo(1.018,.42);
    u.bezierCurveTo(1.018,.15,.84,-.005,.55,-.005);u.bezierCurveTo(.19,-.005,.054,.135,.054,.42);
    u.lineTo(.054,.91);u.quadraticCurveTo(.055,.97,0,1.01);u.closePath();
    const hole=(cx,cy,rx,ry)=>{const path=new T.Path();path.absellipse(cx,cy,rx,ry,0,2*Math.PI,true);return path;};
    const eight=new T.Shape();
    eight.moveTo(.5,1.39);
    eight.bezierCurveTo(.06,1.39,-.045,.92,.27,.715);eight.bezierCurveTo(-.12,.56,-.066,0,.49,0);
    eight.bezierCurveTo(1.05,0,1.12,.55,.735,.715);eight.bezierCurveTo(1.045,.94,.939,1.39,.5,1.39);
    eight.holes.push(hole(.50,1.026,.258,.252),hole(.496,.375,.344,.291));
    const zero=new T.Shape();zero.absellipse(.486,.428,.487,.428,0,Math.PI*2,false);
    zero.holes.push(hole(.486,.428,.331,.306));

    const enamel=new T.MeshStandardMaterial({color:0x15346a,roughness:.56});
    const edge=new T.MeshStandardMaterial({color:0x0a1d40,roughness:.62});
    const scale=1.12, centers=[['S',s,0],['N',n,.90],['U',u,2.04],['8',eight,3.38],['0',zero,4.47]];
    for(const [label,shape,left] of centers) {
      const geo=new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.006,
        bevelSize:.006,bevelSegments:1,curveSegments:15});
      geo.computeBoundingBox();
      const width=geo.boundingBox.max.x-geo.boundingBox.min.x;
      const offset=(left-2.72)*scale, mid=offset+(geo.boundingBox.min.x+width/2)*scale;
      const x=sign.position.x+mid*forwardZ, z=sign.position.z-mid*forwardX;
      const letter=new T.Mesh(geo,[enamel,edge]);
      letter.name='snu-80-'+label;letter.scale.setScalar(scale);
      // Stand the whole rigid letter on the lawn. For N this also seats both serifs.
      const across=(floor(x+forwardZ*.5,z-forwardX*.5)-floor(x-forwardZ*.5,z+forwardX*.5));
      const along=(floor(x+forwardX*.2,z+forwardZ*.2)-floor(x-forwardX*.2,z-forwardZ*.2))/.4;
      letter.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-across,1,-along).normalize());
      letter.position.set(offset,0,-.075);
      const pt=new T.Vector3(), positions=geo.attributes.position, bottom=geo.boundingBox.min.y;
      let lift=-Infinity;
      for(let i=0;i<positions.count;i++){
        if(positions.getY(i)>bottom+.025) continue;
        pt.fromBufferAttribute(positions,i).multiplyScalar(scale).applyQuaternion(letter.quaternion).add(letter.position);
        const wx=sign.position.x+pt.x*forwardZ+pt.z*forwardX, wz=sign.position.z-pt.x*forwardX+pt.z*forwardZ;
        lift=Math.max(lift,floor(wx,wz)-pt.y);
      }
      letter.position.y=lift;
      letter.castShadow=letter.receiveShadow=true;
      sign.add(letter);
    }
    g.scene.add(sign);
    // 학기 첫날은 2026-03-02. 아래 구간은 확인 가능한 공개일과 이벤트 종료일이며 철거일은 미공개.
    const asGameDay=(month,day)=>(Date.UTC(2026,month-1,day)-Date.UTC(2026,2,2))/86400000;
    const first=asGameDay(8,8),last=asGameDay(12,31);
    const update=()=>{const day=g.dayIdx();sign.visible=(day>=first && day<=last)||window.FieldLink?.view?.exhibit==="snu80";};
    update();window.addEventListener("gwanak:galleryview",update);setInterval(update,750);
  }

  function build() {
    const g = window.__g;
    if (!g || !g.scene) return setTimeout(build, 200);
    if (window.Landmarks && !Landmarks.ready && !Landmarks.off) {
      window.addEventListener('landmarks:ready',build,{once:true});
      return;
    }
    const T = THREE;
    const bear = new T.Group();
    bear.name = 'snu-bear';
    const lawnX = -56, lawnZ = 136;
    const floor=lawnHeight(g), heading=Math.atan2(.692,.722);
    bear.position.set(lawnX,0,lawnZ);
    bear.rotation.y=heading;

    const fur = '#eee9d9', sleeve = '#e9e9e8', rib = '#292736', nose = '#372822';
    const body = new T.MeshStandardMaterial({vertexColors: true, roughness: .87});
    const parts = [], normals = [], colors = [], indices = [];
    const transform = new T.Object3D(), tint = new T.Color();
    function addPart(geo, color, center, scale = [1,1,1], rotation = [0,0,0]) {
      transform.position.fromArray(center);
      transform.scale.fromArray(scale);
      transform.rotation.set(...rotation);
      transform.updateMatrix();
      const mesh = geo.clone().applyMatrix4(transform.matrix);
      const offset = parts.length / 3;
      const attr = mesh.attributes;
      parts.push(...attr.position.array);
      normals.push(...attr.normal.array);
      tint.set(color);
      for (let i = 0; i < attr.position.count; i++) colors.push(tint.r, tint.g, tint.b);
      for (const i of mesh.index.array) indices.push(offset+i);
      mesh.dispose();
    }

    const rounded = new T.SphereGeometry(1, 20, 14);
    // A softly squared inflatable panel. Use its implicit-surface normal so the UV seam stays smooth.
    function cushion(power) {
      const geo = new T.SphereGeometry(1, 32, 20), p = geo.attributes.position, n = geo.attributes.normal;
      const v = new T.Vector3();
      for (let i=0; i<p.count; i++) {
        const a = [p.getX(i), p.getY(i), p.getZ(i)];
        const signed = (x,k) => Math.sign(x)*Math.pow(Math.abs(x),k);
        p.setXYZ(i, ...a.map(x => signed(x,power)));
        v.set(...a.map(x => signed(x,2-power))).normalize();
        n.setXYZ(i,v.x,v.y,v.z);
      }
      return geo;
    }
    const panel = cushion(.80);
    function puff(color,x,y,z,rx,ry,rz,rotation=[0,0,0],geo=rounded) {
      addPart(geo,color,[x,y,z],[rx,ry,rz],rotation);
    }
    function line(color, points, radius) {
      const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
      addPart(new T.TubeGeometry(path,12,radius,8,false),color,[0,0,0]);
    }
    // Elliptical horizontal sections. The UV seam is under the left sleeve.
    function sections(rows) {
      const pos=[], uv=[], index=[], segments=64;
      const bottom=rows[0][0], height=rows.at(-1)[0]-bottom;
      rows.forEach(([y,rx,rz],j) => {
        for (let i=0; i<=segments; i++) {
          const u=i/segments, angle=(u-.25)*2*Math.PI;
          pos.push(rx*Math.sin(angle), y, rz*Math.cos(angle));
          uv.push(u,(y-bottom)/height);
          if (j && i) {
            const d=j*(segments+1)+i, a=d-segments-2;
            index.push(a,a+1,d,a,d,d-1);
          }
        }
      });
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const normal=geo.attributes.normal, v=new T.Vector3(), other=new T.Vector3();
      rows.forEach((_,j) => {
        const a=j*(segments+1), b=a+segments;
        v.fromBufferAttribute(normal,a).add(other.fromBufferAttribute(normal,b)).normalize();
        normal.setXYZ(a,v.x,v.y,v.z);
        normal.setXYZ(b,v.x,v.y,v.z);
      });
      return geo;
    }
    // Seated haunches, forward legs, and the small tail visible from the culture hall.
    puff(fur,0,.93,-.025,1.09,.95,.83,[0,0,0],panel);
    puff(fur,0,.40,-.85,.27,.39,.26);
    for (const side of [-1,1]) {
      puff(fur,side*.79,.62,.55,.55,.57,.83,[0,side*.22,0],panel);
      puff(fur,side*1.02,.88,1.08,.64,.90,.45,[0,side*.25,side*-.10],panel);
    }

    const jacket = sections([[1.38,.99,.76],[1.43,1.065,.845],[1.60,1.09,.86],
      [1.85,1.08,.84],[2.13,1.065,.83],[2.45,.99,.78],[2.68,.90,.73],
      [2.84,.82,.655],[2.98,.71,.60],[3.08,.67,.56],[3.11,.64,.55]]);
    function texture(width,height,paint) {
      const canvas=document.createElement('canvas');
      canvas.width=width; canvas.height=height;
      paint(canvas.getContext('2d'));
      const map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(4,g.renderer.capabilities.getMaxAnisotropy());
      return map;
    }
    const jacketMap=texture(1024,512,ctx => {
      const dye=ctx.createLinearGradient(0,0,0,512);
      dye.addColorStop(0,'#343247'); dye.addColorStop(.65,'#2f2e46'); dye.addColorStop(1,'#333145');
      ctx.fillStyle=dye; ctx.fillRect(0,0,1024,512);
      for (const [y,h,c] of [[0,29,rib],[6,15,sleeve],[463,49,rib],[475,22,sleeve]]) {
        ctx.fillStyle=c; ctx.fillRect(0,y,1024,h);
      }
      ctx.fillStyle='#444059'; ctx.fillRect(246,26,20,486);
      ctx.fillStyle='#353348'; ctx.fillRect(248,26,15,486);
      for (const y of [55,167,300,442]) {
        ctx.fillStyle='#acacaf'; ctx.beginPath(); ctx.ellipse(256,y,4.6,8.0,0,0,2*Math.PI); ctx.fill();
        ctx.fillStyle='#d6d7d7'; ctx.beginPath(); ctx.ellipse(255,y-1.8,2.6,4.8,0,0,2*Math.PI); ctx.fill();
      }
      ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle='#e1e3df';
      ctx.save(); ctx.translate(332,145); ctx.scale(.72,1);
      ctx.font='bold 94px Georgia,serif'; ctx.strokeStyle='#828190'; ctx.lineWidth=5;
      ctx.strokeText('S',0,0); ctx.fillText('S',0,0); ctx.restore();
      ctx.lineCap='round'; ctx.strokeStyle='#e0e1dc'; ctx.lineWidth=6;
      for (const side of [-1,1]) {
        ctx.beginPath(); ctx.moveTo(256+side*137,335); ctx.lineTo(256+side*152,411); ctx.stroke();
      }
      ctx.font='34px Georgia,serif'; ctx.fillStyle='#e0dfdc';
      // Each letter follows the arc printed across the back of the jacket.
      const letters="SEOUL NAT'L", spacing=13.3;
      [...letters].forEach((c,i) => {
        const x=(i-(letters.length-1)/2)*spacing;
        ctx.save(); ctx.translate(768+x,146+x*x*.008);
        ctx.rotate(Math.atan(x*.016)); ctx.scale(.75,1); ctx.fillText(c,0,0); ctx.restore();
      });
      ctx.save(); ctx.translate(768,273); ctx.scale(.78,1);
      ctx.font='40px Georgia,serif'; ctx.fillText('UNIV.',0,0); ctx.restore();
    });
    const coat=new T.Mesh(jacket,new T.MeshStandardMaterial({map:jacketMap,roughness:.80}));
    coat.castShadow=coat.receiveShadow=true;
    bear.add(coat);

    // The outward-sloping sleeves end in black-and-white striped cuffs and cream paws.
    for (const side of [-1,1]) {
      const mount=[side*.78,2.71,-.01], slant=Math.atan2(.91,-.415)*-side;
      const scaleRows=(rows)=>rows.map(([t,depth,thick])=>[t,thick,depth]);
      const cut=(rows,color)=>addPart(sections(scaleRows(rows)),color,mount,[1,1,1],[0,0,slant]);
      cut([[-.19,.31,.34],[.0,.44,.45],[.22,.47,.45],[.52,.44,.40],
        [.62,.432,.393],[.69,.445,.39],[.81,.397,.37],[1.09,.34,.33]],sleeve);
      cut([[1.08,.34,.33],[1.13,.343,.336],[1.155,.34,.33]],rib);
      cut([[1.154,.34,.33],[1.221,.337,.33]],sleeve);
      cut([[1.22,.338,.33],[1.278,.326,.322]],rib);
      puff(fur,side*2.055,2.127,.005,.31,.306,.320,[0,0,side*-.4],panel);
    }

    // Ears sit behind the broad head; the nose, eye highlights and smile follow the front surface.
    for (const side of [-1,1]) puff(fur,side*.635,4.125,-.235,.325,.35,.245);
    const head=panel.clone(), hp=head.attributes.position, hn=head.attributes.normal;
    // Blend the muzzle into the front head panel as on the inflatable. Offsetting along Z
    // also gives the exact surface normal and depth for the printed smile and eyes.
    function faceDepth(x,y) {
      const q=2/.80, a=x/.915, b=(y-3.70)/.764;
      return .005+.694*Math.pow(Math.max(0,1-Math.abs(a)**q-Math.abs(b)**q),1/q)
        +.198*Math.exp(-((x/.39)**2)-(((y-3.54)/.31)**2));
    }
    for(let i=0;i<hp.count;i++) {
      if(hp.getZ(i)<.10) continue;
      const x=hp.getX(i)*.915, y=3.70+hp.getY(i)*.764, step=.0001;
      hp.setZ(i,(faceDepth(x,y)-.005)/.694);
      if(hp.getZ(i)>.24){
        const dx=(faceDepth(x+step,y)-faceDepth(x-step,y))/(2*step);
        const dy=(faceDepth(x,y+step)-faceDepth(x,y-step))/(2*step);
        const v=new T.Vector3(-dx*.915,-dy*.764,.694).normalize(); hn.setXYZ(i,v.x,v.y,v.z);
      }
    }
    puff(fur,0,3.70,.005,.915,.764,.694,[0,0,0],head);
    for (const side of [-1,1]) {
      const x=side*.405, z=faceDepth(x,3.91);
      puff('#211e23',x,3.91,z,.111,.072,.042,[0,side*.40,side*-.45]);
      puff('#efeee4',x-.024,3.934,z+.036,.021,.013,.009);
    }
    const noseZ=faceDepth(0,3.70);
    puff(nose,0,3.71,noseZ,.128,.093,.065);
    puff(nose,0,3.655,noseZ+.018,.075,.076,.046);
    const stitch=(points,radius)=>line('#302824',points.map(([x,y])=>[x,y,faceDepth(x,y)+.011]),radius);
    stitch([[0,3.67],[0,3.57],[0,3.48],[0,3.42]],.017);
    stitch([[-.325,3.51],[-.21,3.448],[0,3.42],[.21,3.448],[.325,3.51]],.019);

    // Print the three-line English name directly over the curved, turned-out right sole.
    const sole=panel.clone(), p=sole.attributes.position;
    const uv=sole.attributes.uv;
    for (let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)*.5,.5+p.getY(i)*.5);
    const ink=texture(512,512,ctx => {
      ctx.fillStyle='#26253b'; ctx.textAlign='center'; ctx.textBaseline='middle';
      for (const [word,y,size] of [['SEOUL',202,82],['NATIONAL',265,58],['UNIVERSITY',318,51]]) {
        ctx.save(); ctx.translate(254,y); ctx.scale(.96,.77); ctx.font=size+'px Arial,sans-serif';
        ctx.fillText(word,0,0); ctx.restore();
      }
    });
    // Draw only the front hemisphere of the sole; the same panel and transform keep the ink flush.
    const active=[];
    const id=sole.index.array;
    for(let i=0;i<id.length;i+=3) if(p.getZ(id[i])+p.getZ(id[i+1])+p.getZ(id[i+2])>0)
      active.push(id[i],id[i+1],id[i+2]);
    sole.setIndex(active);
    const print=new T.Mesh(sole,new T.MeshStandardMaterial({map:ink,alphaTest:.30,roughness:.87,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    print.position.set(-1.02,.88,1.08); print.rotation.set(0,-.25,.10); print.scale.set(.64,.90,.45);
    bear.add(print);
    const solid=new T.BufferGeometry();
    for (const [name,array] of [['position',parts],['normal',normals],['color',colors]])
      solid.setAttribute(name,new T.Float32BufferAttribute(array,3));
    solid.setIndex(indices); solid.computeBoundingSphere();
    const figure=new T.Mesh(solid,body);
    figure.castShadow=figure.receiveShadow=true;
    bear.add(figure);
    // Fit one rigid rotation through the bottom of the haunch and both forward soles.
    const contacts=[new T.Vector3(0,-.020,-.025),new T.Vector3(-1.074,-.021,1.066),new T.Vector3(1.074,-.021,1.066)];
    const surface=contacts.map(point=>{
      const v=point.clone().applyQuaternion(bear.quaternion);
      v.y=floor(lawnX+v.x,lawnZ+v.z); return v;
    });
    const up=new T.Vector3(0,1,0);
    const plane=new T.Plane().setFromCoplanarPoints(...surface);
    if(plane.normal.y<0) plane.negate();
    bear.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(up,plane.normal));
    const haunch=contacts[0].clone().applyQuaternion(bear.quaternion);
    bear.position.y=floor(lawnX+haunch.x,lawnZ+haunch.z)-haunch.y;
    g.scene.add(bear);
    addAnniversaryLetters(g,bear,heading,floor);
  }
  build();
})();

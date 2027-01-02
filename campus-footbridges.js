/* Outdoor crossings in the campus OSM survey. Building galleries keep their own geometry. */
(() => {
  "use strict";
  function build(g,roads,walks,ways,owned,segmentKey,materials){
    const T=window.THREE, ground=roads.groundHeight;
    // 143–20/21 and the 2–3/3–5 humanities galleries are already built by the façade modules.
    const galleries=new Set([435329616,167983607,167983610]);
    // These engineering and science links have endpoints on the mapped building walls.
    // The shared T junction between 34, 35 and 43-1 follows the continuous 43-1–34 span.
    const contacts=new Map([[167606288,["56","22"]],[1485386285,["43-1","34"]],[179742152,[null,"35"]],
      [1485386284,["34","36"]],[1485386286,["36","37"]]]);
    // 공대 35동 앞길을 건너는 콘크리트 다리와 그 서쪽 끝 연결부(로드뷰 1213022540, 2026-08). 찻길에서 6m 남짓 위에 난간벽까지 한 덩어리인 2m 높이 보가 지나가고
    // 길 양옆에 굵은 네모 기둥이 둘씩 선다. 쇠 난간은 없다.
    const heavy=new Set([179742152,1485386285]),BEAM=0xbab6ab;
    const key=p=>p.join(","), landings=new Map(),plans=[],streetSidewalks=[];
    const routed=ways.filter(({road,tags})=>!galleries.has(tags.id)&&!road.p.slice(1).every((b,i)=>owned.has(segmentKey(road.p[i],b))));
    routed.sort((a,b)=>Number(a.tags.id===179742152)-Number(b.tags.id===179742152));
    const pathLength=p=>p.slice(1).reduce((s,b,i)=>s+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
    function buildingLanding(p,dong){
      const b=g.BYDONG.get(dong),base=ground(...p);
      if(!b)return base;
      const storey=(b.top-b.ground)/Math.max(1,b.fl||Math.round(b.H/3.5));
      return b.ground+Math.max(1,Math.round((base+3.0-b.ground)/storey))*storey;
    }
    const footings=[],railing=[],lines=[];// 난간은 부품 상자(kit-rail.js)가 바꿔 끼울 수 있게 따로 묶는다
    function furniture(a,b,w,h,color,list=railing){
      const d=new T.Vector3(...b).sub(new T.Vector3(...a)),len=d.length();if(len<.02)return;
      const mid=new T.Vector3(...a).lerp(new T.Vector3(...b),.5);
      list.push([new T.Matrix4().compose(mid,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.normalize()),
        new T.Vector3(w,h,len)),color]);
    }
    for(const {road,tags,index} of routed){
      const dining=tags.id===252233242;
      const solid=heavy.has(tags.id),p=road.p,total=pathLength(p),width=Math.max(solid?3.9:dining?3.85:0,walks.width(road,index)),half=width/2;
      if(total<.1)continue;
      const first=p[0],last=p.at(-1),ends=contacts.get(tags.id),rural=road.t==="path";
      const outdoor=!ends;
      const level=p=>Math.max(ground(...p),roads.surfaceH(...p));
      let y0=landings.get(key(first))??(ends?.[0]?buildingLanding(first,ends[0]):level(first));
      let y1=ends?.[1]?buildingLanding(last,ends[1]):level(last);
      if(solid)y0=y1=level([64.6,623.8])+6.15;
      // The 75-1 bridge is level with the cafeteria porch. The west service
      // road passes underneath; it cannot determine the height of this deck.
      if(dining)y0=window.B75?.f751?.Y1??y1;
      const surface=tags.bridge==="boardwalk"?"wood":rural?"earth":"concrete",rows=[];
      let s=0,onStreet=0;
      for(let j=1;j<p.length;j++){
        const a=p[j-1],b=p[j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        if(len<.05)continue;
        const n=Math.ceil(len/1.35),nx=-dz/len,nz=dx/len;
        for(let k=j===1?0:1;k<=n;k++){
          const t=k/n,x=a[0]+dx*t,z=a[1]+dz*t,d=s+len*t;
          const bank=Math.max(ground(x,z),ground(x+nx*half,z+nz*half),ground(x-nx*half,z-nz*half));
          const top=Math.max(bank+.035,y0+(y1-y0)*d/total+.035);
          const row={x,z,d,nx,nz,top};
          rows.push(row);if(roads.isSidewalk(x,z))onStreet++;
          if(ends&&k===n)landings.set(key(b),top-.035);
        }
        s+=len;
      }
      if(rows.length<2)continue;
      if(tags.footway==="sidewalk"&&onStreet>=rows.length*.70){
        streetSidewalks.push({points:p,width});continue;
      }
      plans.push({rows,half:solid?half-.05:half,surface,outdoor,dining});if(!solid)lines.push({rows,half,surface});
      const side=(r,o,h)=>[r.x+r.nx*o,r.top+h,r.z+r.nz*o];
      if(solid){
        const main=tags.id===179742152,at=d=>rows.reduce((q,r)=>Math.abs(r.d-d)<Math.abs(q.d-d)?r:q);
        for(const sign of [-1,1])furniture(side(at(main?1.6:0),sign*(half-.15),.06),side(rows.at(-1),sign*(half-.15),.06),.30,2.02,BEAM,footings);
        for(const d of main?[8.4,19.8,30.2]:[1.6,total-1.6])for(const sign of [-1,1]){
          const c=side(at(d),sign*(half-.5),-.9);furniture([c[0],ground(c[0],c[2])-.4,c[2]],c,.92,.92,BEAM,footings);
        }
        for(const d of main?[8.4,19.8,30.2]:[])furniture(side(at(d),-half+.2,-.62),side(at(d),half-.2,-.62),.7,.62,0xa39f95,footings);
        continue;
      }
      for(const sign of [-1,1]){
        let prev=rows[0];
        for(let k=0;k<rows.length;k++){
          const r=rows[k];if(k&&r.d-prev.d<2.0&&k!==rows.length-1)continue;
          const o=sign*(half-.042);
          if(r.d>.12&&total-r.d>.12)furniture(side(r,o,-.04),side(r,o,.99),.07,.07,0x515a5a);
          if(k){for(const h of [.47,.99])furniture(side(prev,o,h),side(r,o,h),.052,.055,0x67716f);}
          prev=r;
        }
        // Keep supports out of through traffic. Slabs and side girders span the crossing.
        for(const r of rows.filter((r,k)=>k%9===4)){
          const a=side(r,sign*(half-.20),-.20),y=ground(a[0],a[2]);
          if(a[1]-y>.85&&!roads.isRoad(a[0],a[2])&&!roads.isSidewalk(a[0],a[2]))
            furniture([a[0],y-.08,a[2]],a,.25,.25,0x96948c,footings);
        }
      }
    }
    for(const surface of ["wood","earth","concrete"]){
      roads.addWalkwayMesh("bridge-"+surface,out=>{
        for(const plan of plans.filter(p=>p.surface===surface)){
          let prev;
          for(const r of plan.rows){
            const pts=[-plan.half,plan.half].map(w=>{
              const x=r.x+r.nx*w,z=r.z+r.nz*w;
              const top=out.v(x,r.top,z,0,1,0,w/1.8,r.d/(surface==="wood"?1:2),1,1,1);
              const bot=out.v(x,r.top-.19,z,0,-1,0,w/1.8,r.d/2,.6,.60,.57);
              return {top,bot};
            });
            if(prev){
              out.quad(prev[0].top,prev[1].top,pts[1].top,pts[0].top,[0,1,0]);
              out.quad(prev[0].bot,prev[1].bot,pts[1].bot,pts[0].bot,[0,-1,0]);
              for(let k=0;k<2;k++){
                const sign=2*k-1;out.quad(prev[k].top,prev[k].bot,pts[k].bot,pts[k].top,[r.nx*sign,0,r.nz*sign]);
              }
            }
            prev=pts;
          }
        }
      },materials[surface],false);
    }
    const API=window.CampusFootbridges;API.rails=lines;
    for(const [name,list] of [["campus-footbridge-supports",footings],["campus-footbridge-rails",railing]]){
      if(!list.length)continue;
      const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),list.length);
      list.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(col));});
      mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=list===footings;mesh.computeBoundingSphere();g.scene.add(mesh);
      if(list===railing)API.railMesh=mesh;
    }
    // Connect ground approaches, including the 75-1 porch. Separate building galleries
    // never replace the ground. At a road crossing preserve the lower walking lane
    // wherever there is a separate elevated deck.
    const stream=new Map(),cell=24,at=(x,z)=>Math.floor(x/cell)+128*Math.floor(z/cell);
    for(const plan of plans.filter(p=>p.outdoor))for(let k=1;k<plan.rows.length;k++){
      const a=plan.rows[k-1],b=plan.rows[k],dx=b.x-a.x,dz=b.z-a.z;
      const h=plan.half,segment={a,dx,dz,ds:b.d-a.d,dy:b.top-a.top,half:h,dining:plan.dining};
      for(let ix=Math.floor((Math.min(a.x,b.x)-h)/cell);ix<=Math.floor((Math.max(a.x,b.x)+h)/cell);ix++)
        for(let iz=Math.floor((Math.min(a.z,b.z)-h)/cell);iz<=Math.floor((Math.max(a.z,b.z)+h)/cell);iz++){
          const key=ix+128*iz;if(!stream.has(key))stream.set(key,[]);stream.get(key).push(segment);
        }
    }
    walks.groundDeckHeight=(x,z,streetHeight)=>{
      const spans=stream.get(at(x,z));if(!spans)return;
      for(const {a,dx,dz,ds,dy,half,dining} of spans){
        if(Math.abs(x-a.x)>ds+half||Math.abs(z-a.z)>ds+half)continue;
        const t=((x-a.x)*dx+(z-a.z)*dz)/(ds*ds);
        if(t>=0&&t<=1&&Math.abs((x-a.x)*dz-(z-a.z)*dx)<=half*ds){
          const deck=a.top+t*dy;
          if(dining&&streetHeight){
            const road=streetHeight(x,z);
            if(deck-road<1.38)return deck;
            // Retain the upper level for a player walking across the bridge.
            // Motor vehicles and players approaching on the lower road stay below.
            if(g.P?.obj&&Math.hypot(x-g.P.x,z-g.P.z)<2.5&&g.P.obj.position.y>=deck-1.32)return deck;
            return;
          }
          if(!streetHeight||Math.abs(deck-streetHeight(x,z))<=.5)return deck;
        }
      }
    };
    return streetSidewalks;
  }
  window.CampusFootbridges={build};
})();

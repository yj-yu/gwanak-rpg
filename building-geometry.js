// Indexed exterior geometry. Keep separate vertices wherever normals or texture
// coordinates meet a seam, but share the diagonal of each rectangular panel.
(function () {
  'use strict';
  const T = window.THREE;

  // The provisional roof should not jump by several floors while its district
  // is built. Use only single-building register records checked against the
  // dedicated models. These are grades on the GAME footprint (low, halfway up,
  // high), not surveyed elevations. Never write back to campus.json.
  const previewBase = new Map();
  for (const id of '16 25-1 26 38 42 42-1 44-1 48 49 52-1 56 57 65 69 76 81 83 84 85 101 113 131 133 139-1 143 312 314 316 500'.split(' ')) previewBase.set(id, 0);
  for (const id of '43-2 98 104 125-1 152-1 221 302 313 918 933 935 941-1'.split(' ')) previewBase.set(id, .5);
  for (const id of '8 12 14 17 20 28 32-1 47 59 80 82 86 97 104-1 127 129 132 137-1 139 141 152 153 200 203 301 310 903 904 931 932 934 940 943 946'.split(' ')) previewBase.set(id, 1);

  // Share the library's two elevation datums with central-library.js, including
  // on cold loads when the boot loop can run before that script is available.
  const query = window.location?.search ? new URLSearchParams(window.location.search) : null;
  const libraryEnabled = query?.get('clib') !== '0';
  // The Acropolis facade has two collinear edges in the surveyed footprint.
  // The original 1F plan has nine full 7.5 m bays across the glazed lobby.
  function libraryPorch(p) {
    if(!libraryEnabled||p?.length!==13)return null;
    const [x,z]=p[11],dx=p[0][0]-x,dz=p[0][1]-z,length=Math.hypot(dx,dz);
    if(Math.hypot(x-104.5,z-248.9)>.6||Math.hypot(p[0][0]-39.1,p[0][1]-309)>.6)return null;
    const a=dx/length,b=dz/length;
    if(Math.abs((p[12][0]-x)*b-(p[12][1]-z)*a)>.12)return null;
    const bay=7.5,mid=length/2,door=mid+bay,side=2.31,front=-3.2,post=.32;
    const at=(u,v)=>[x+a*u+b*v,z+b*u-a*v];
    const walkEntry=at(door,-1.55);
    const postAt=(px,pz,pad=0)=>{
      const u=Math.abs((px-x)*a+(pz-z)*b-door),v=(px-x)*b-(pz-z)*a;
      return Math.abs(u-side)<post/2+pad&&Math.abs(v-front)<post/2+pad;
    };
    // The old map node is the last stair. Keep the number stone, seating
    // and rack on the apron and out of both approaches to the glass.
    const outside=(u,v)=>{
      const [x,z]=at(u,v);
      return {x,z,nx:-b,nz:a};
    };
    const furniture=outside(door+2.2*bay,0);
    const rack=outside(mid-bay,-3.8);
    const marker=outside(door-.75*bay,-3.9);
    return {at,bay,mid,door,side,front,post,yaw:Math.atan2(a,b),walkEntry,postAt,furniture,rack,marker};
  }
  // The tunnel replaces b.p with a split collision ring. Furniture
  // installed before and after that cut follows the same street frontage.
  function libraryApron(b) {
    return b?.dong==="62"?libraryPorch(b._clibP||b.p):null;
  }
  // Keep the foot of the colonnade level before generating roads, plaza,
  // treads and shells. Work on the active ground mesh only. The saved map
  // and the original elevations used to restore checkpoints stay intact.
  function prepareLibraryCourt(data,campusHeight,base) {
    const view=libraryPorch(data.b.find(b=>b.d==="62")?.p);
    if(!view)return;
    const {v,n}=data.hm,[x0,z0,x1,z1]=data.bounds;
    const sx=(x1-x0)/(n-1),sz=(z1-z0)/(n-1);
    if(!(sx>11&&sx<12&&sz>16&&sz<17))return;
    const {door,at}=view,[x,z]=at(0,0),[dx1,dz1]=at(1,0),a=dx1-x,b=dz1-z;
    const y=campusHeight(...at(door,2.8),v,true)+base;
    if(!Number.isFinite(y))return;
    for(let j=Math.ceil((245-z0)/sz);j<=(316-z0)/sz;j++){
      for(let i=Math.ceil((36-x0)/sx);i<=(113-x0)/sx;i++){
        const dx=x0+i*sx-x,dz=z0+j*sz-z;
        const u=dx*a+dz*b,w=dx*b-dz*a;
        // The right-hand landing projects beyond the line of the front columns.
        const nearStairs=u>6*view.bay&&u<9*view.bay;
        if(u<11||u>80||w>15)continue;
        if(w>=-10)v[j*n+i]=y;
        else if(nearStairs&&w>=-14){
          // Leave room for the final rise under the treads. Extending the
          // flat court here would create a step at the foot of the hill.
          const k=j*n+i;
          v[k]=Math.min(y,Math.max(y-1.25,v[k]));
        }
      }
    }
  }
  function libraryRoof(dong, polygon, hAt, landing) {
    const heights = polygon.map(([x,z])=>hAt(x,z)).sort((a,b)=>a-b);
    const ground = heights[0];
    if (dong === '62-1') return {ground, top:ground+42.75};
    const g25 = heights[Math.floor(heights.length/4)];
    // The main building's garden meets Kwanjeong 5F at 118.50, 18 m
    // above gate 5. Allow a metre for the parapet. Keep clearance over
    // the uphill service side on other terrain profiles.
    return {ground, g25, top:Math.max((landing??libraryLanding(hAt))+19,heights[heights.length-1]+7)};
  }

  // The campus map groups A through I under 122. The seven register entries
  // agree on height and storeys but do not identify nine separate addresses.
  // Match the district's existing footprints by both name and map position.
  const housingCenters = new Map([
    ['A', [543.7, -556.6]],
    ['B', [578.6, -583.1]],
    ['C', [522.7, -579.5]],
    ['D', [570.3, -613.9]],
    ['E', [527.0, -638.7]],
    ['F', [566.5, -665.2]],
    ['G', [523.1, -665.2]],
    ['H', [560.7, -688.3]],
    ['I', [532.1, -707.0]]
  ]);
  const facultyHousing = {
    floors:5, height:14.95,
    matches(name,center) {
      const c = housingCenters.get(name);
      return !!(c && center && Math.hypot(center[0]-c[0],center[1]-c[1])<3);
    }
  };
  const south = query?.get('zs');
  const showHousing = !south || south === '1' || south.split(',').includes('122');

  // Road and tree meshes can be ready before the library is built. Use
  // Gate 5's centre and local axes on the campus footprint from first draw.
  const libraryForecourt = (() => {
    const x0=47.044881,z0=382.554241,ux=.728753064,uz=-.684776586;
    const cols=40,rows=26,step=.7,half=cols*step/2,len=rows*step;
    function contains(x,z) {
      if (!libraryEnabled || Math.abs(z-z0)>24 || Math.abs(x-x0)>24) return false;
      const dx=x-x0,dz=z-z0,v=dz*ux-dx*uz;
      return v<=0 && v>=-len && Math.abs(dx*ux+dz*uz)<=half;
    }
    return {cols,rows,step,half,len,contains};
  })();

  // Gate 5's uphill glass jamb on the campus footprint. Use the higher
  // of actor grade and the visible terrain triangle, as at the real door.
  function libraryLanding(hAt,campusHeight=hAt) {
    const x=50.317987,z=381.948622;
    return Math.max(hAt(x,z),campusHeight(x,z,undefined,true))+.06;
  }
  // Metres in the same frame as the 8A window view. Gate 9 comes from the
  // library's 5F guide. The rear plant rooms follow the roof in the architect's
  // p.24 plan. Internal dimensions and planting intervals are photo estimates.
  function libraryGarden() {
    const gate=[34.5,8.2],lawn=[-20.8,54.2,20.9,25.1];
    const stairs=[-14,8,30.8,49.2],beds=[],trees=[];
    const benches=[[-3,19.6],[23,19.6],[42,19.6],[-19,26.4],[.8,26.4],[16.2,26.4],[37.5,26.4]];
    const rises=6,step=.15,run=.34,width=3.6;
    const lip=27.2,deck=step*rises,crest=lip+rises*run;
    for(const [z0,z1] of [[15.4,18.8],[lip,30.6]]){
      let a=-24.9;
      for(const x of stairs.concat(60)){
        const b=x-width/2;
        beds.push([a,b,z0,z1]);
        const n=Math.max(1,Math.floor((b-a)/3.4));
        for(let i=0;i<n;i++){
          const j=trees.length;
          trees.push([a+(i+.5)*(b-a)/n,(z0+z1)/2+.43*Math.sin(j*3.7),2.6+.57*Math.cos(j*2.2)]);
        }
        a=x+width/2;
      }
    }
    return {gate,lawn,stairs,beds,benches,trees,rises,step,run,width,lip,deck,crest,
      plant:[[-1.2,53.9],[33.45,53.9]],edge:[-24.9,58.2,37.5]};
  }
  // Student Center 63. 1F, 4F and 6F plans published in December 2025:
  // https://gsep.snu.ac.kr/boards/notice/39100/detail/news/notice/
  // Keep the mapped lower footprint. The 6.8 m grid sets the study and
  // club wings. The fit to the map, projecting edges and levels between
  // the ground and the 26.7 m register height (102212779) are estimates.
  const artsEnabled=query?.get('zarts')!=='0';
  function studentPorch(length) {
    const bays=Math.max(1,Math.round(length/3.6)),l=1-4/bays,r=1-1/bays;
    return {l,r,split:l+(r-l)*.43};
  }
  function studentCenter(p) {
    if (!artsEnabled || p?.length!==14) return null;
    const [x,z]=p[2],dx=p[0][0]-x,dz=p[0][1]-z,len=Math.hypot(dx,dz);
    if (Math.abs(len-59.29)>.5 || Math.hypot(x+4.8,z-345.6)>.5) return null;
    const at=(a,b)=>[x+(dx*a-dz*b)/len,z+(dz*a+dx*b)/len];
    const bay=6.8,u=3.36,v=.42,right=u+8*bay,front=v+3*bay;
    const high=[at(u,v),at(right,v),at(right,front),at(u,front)];
    // In front of the club wing the street turns by about 1.6 degrees.
    const street=Math.atan2(1.31,47.62),span=7*bay;
    const middle=[high[0],high[1],at(right,39.43),at(84.2,39.43),at(84.2,40.8),
      at(88.7,40.8),at(88.7,54.4),at(84.2,54.4),at(36.2+span*Math.cos(street),
        61.8+span*Math.sin(street)),at(36.2,61.8),at(u+5*bay,front),high[3]];
    const plant=[at(u+6*bay,v+bay),at(u+7*bay,v+bay),at(u+7*bay,front),at(u+6*bay,front)];
    const step=3.9,par=1,h=26.7;
    const part=(p,fl,top,raised=false)=>({p,fl,h:fl?fl*step+par:h-6*step,drop:h-top,raised});
    // Compute the walk target with the first shell, before the sliced facade build.
    // Edge 4 faces the courtyard. Keep its road node and street grade unchanged.
    const [ax,az]=p[4],ex=p[5][0]-ax,ez=p[5][1]-az,width=Math.hypot(ex,ez);
    const {l,split}=studentPorch(width),t=(l+split)/2;
    const walkEntry=Math.abs(width-37.53)<.5
      ?[ax+ex*t-.24*ez/width,az+ez*t+.24*ex/width]:undefined;
    return {fl:6,h,step,par,walkEntry,entry:[-21.8,309.5],parts:[part(p,2,2*step+par),
      part(middle,2,4*step+par,true),part(high,2,6*step+par,true),part(plant,0,h,true)]};
  }

  // 60 keeps its two-bay link to the library while Roads and the detailed
  // facade load. Share axes, thresholds, piers and collision in both builds.
  const adminSection={FH:3.8,NF:5,LOWF:2,EAVEH:1.4};
  function administration(p) {
    if(query?.get("admin")==="0"||query?.get("bld")==="0"||p?.length!==6)return null;
    const [PA,PB,pc,PD]=p;
    if(Math.hypot(PA[0]+14.4,PA[1]-243.8,PB[0]-.7,PB[1]-259.5,
      pc[0]-62.8,pc[1]-200.1,PD[0]-47.6,PD[1]-184.4)>.5)return null;
    const RECESS=3.4,COLW=1;
    const LU=Math.hypot(PD[0]-PA[0],PD[1]-PA[1]),LW=Math.hypot(PB[0]-PA[0],PB[1]-PA[1]);
    const eU=[(PD[0]-PA[0])/LU,(PD[1]-PA[1])/LU],eW=[(PB[0]-PA[0])/LW,(PB[1]-PA[1])/LW];
    const W=(u,w)=>[PA[0]+eU[0]*u+eW[0]*w,PA[1]+eU[1]*u+eW[1]*w];
    // Twelve front piers. The two-bay through route on the 1F plan is
    // 2.5 bays to the right of the lobby when seen from the lawn.
    const UC=LU/2,bay=7.2,nB=12,PIL=bay,passage=UC-2.5*bay;
    const west=passage-PIL,east=passage+PIL,commons=UC+2*bay;
    const doors=[
      {id:"exit",u:UC,half:3.277,w:.98},
      {id:"lounge",u:commons,half:1.775,w:1.385}
    ];
    const det=eU[0]*eW[1]-eU[1]*eW[0];
    const uOf=(x,z)=>((x-PA[0])*eW[1]-(z-PA[1])*eW[0])/det;
    const wOf=(x,z)=>((z-PA[1])*eU[0]-(x-PA[0])*eU[1])/det;
    const columns=[];
    for(let i=0;i<nB;i++)columns.push([UC+(i-5.5)*bay,.9]);
    for(const w of [8.24,10.98,LW-.63])columns.push([passage,w]);
    const walkThrough=(x,z,pad=0)=>{
      const u=uOf(x,z),w=wOf(x,z),r=Math.max(.19,pad);
      if(w>=RECESS-.16-r&&(u<west+.13+r||u>east-.13-r))return false;
      if(w<RECESS)for(const d of doors)if(Math.abs(u-d.u)<d.half+.06+r&&w>=d.w-.085-r)return false;
      for(const [a,c] of columns)if(Math.abs(a-u)<COLW*.5+r&&Math.abs(c-w)<COLW*.5+r)return false;
      return true;
    };
    const datum=g=>Math.max(g(commons,-2.48)+.665,g(UC,0)+.27,g(passage,0)+.28);
    return {RECESS,COLW,LU,LW,eU,eW,W,UC,bay,nB,passage,west,east,
      commons,doors,det,uOf,wOf,columns,datum,walkThrough,walkEntry:W(UC,.045)};
  }

  function administrationShell(p,low,hAt) {
    const plan=administration(p);
    if(!plan||!hAt)return null;
    const {FH,NF,LOWF,EAVEH}=adminSection;
    const {RECESS,COLW,LU,LW,W,west,east,doors,columns,datum,walkThrough,walkEntry}=plan;
    const ground=datum((u,w)=>hAt(...W(u,w))),h=NF*FH+EAVEH;
    if(!Number.isFinite(ground))return null;
    const slab=h-LOWF*FH;
    const parts=[{p,raised:true,fl:NF-LOWF,h:slab,drop:0}];
    // Cross the upper shell by a centimetre so no cap is coplanar with its soffit.
    function base(u0,u1,w0,w1){
      parts.push({p:[W(u0,w0),W(u0,w1),W(u1,w1),W(u1,w0)],fl:LOWF,h:LOWF*FH,drop:slab-.01});
    }
    base(0,west,RECESS,LW);base(east,LU,RECESS,LW);
    for(const {u,half,w} of doors)base(u-half,u+half,w,RECESS+.01);
    for(const [u,w] of columns)base(u-COLW/2,u+COLW/2,w-COLW/2,w+COLW/2);
    return {fl:NF,H:ground+h-low,h,walkThrough,walkEntry,parts};
  }

  // 151. The two narrow ends face Gwanak-ro (u=0) and the entrance
  // terrace (u=LU). w increases towards the hillside and the service court.
  // Plan scale from the built outline and OMA P-1, not the old 5F extrusion.
  // https://arquitecturaviva.com/works/museo-de-la-universidad-nacional-de-seul-10
  // East passage dimensions, Jeong Ukju, Landscape Architecture Korea 2015.04.
  // https://lak.co.kr/greenn/view.php?ca=all&cid=959
  function artMuseum(p) {
    if(query?.get("moa")==="0"||query?.get("bld")==="0"||p?.length!==4)return null;
    const [P0,P1,P2]=p;
    const LU=Math.hypot(P0[0]-P1[0],P0[1]-P1[1]),LW=Math.hypot(P2[0]-P1[0],P2[1]-P1[1]);
    if(Math.abs(LU-60)>.5||Math.abs(LW-24)>.5)return null;
    const eU=[(P0[0]-P1[0])/LU,(P0[1]-P1[1])/LU],eW=[(P2[0]-P1[0])/LW,(P2[1]-P1[1])/LW];
    const W=(u,w)=>[P1[0]+eU[0]*u+eW[0]*w,P1[1]+eU[1]*u+eW[1]*w];
    const det=eU[0]*eW[1]-eU[1]*eW[0];
    if(det>-.99)return null;
    const uOf=(x,z)=>((x-P1[0])*eW[1]-(z-P1[1])*eW[0])/det;
    const wOf=(x,z)=>((z-P1[1])*eU[0]-(x-P1[0])*eU[1])/det;
    const UC=LU/2,back=UC-12.25,front=UC+11.25,west=3.75,east=20.45;
    const tunnel={a:UC-10,b:UC+10,side:east+2.2,wall:.32,clear:2.8};
    const door=16.88,walkEntry=W(front+1.33,door);
    // R756 runs in front of the museum. Its first segment is oblique
    // to the walls, so the outer edge follows the same line in plan.
    const limit=w=>92.58+.273*w;
    const paved=(x,z)=>{
      if(x< -141||x> -66||z< -525||z> -427)return false;
      const u=uOf(x,z),w=wOf(x,z);
      return w>=0&&w<=24.3&&u>=0&&u<=limit(w)+.4;
    };
    const seats=[50.9,54.6].map(u=>({u,w:3.48,len:2.6,width:.58}));
    const rail={u:50.15,end:LU-.41,w:.89,r:.145};
    const walkThrough=(x,z,pad=0)=>{
      const u=uOf(x,z),w=wOf(x,z),r=Math.max(.21,pad);
      if(u>=back-r&&u<=front+r&&w>=west-r&&w<=east+r)return false;
      if(u>=rail.u-r&&u<=rail.end+r&&Math.abs(w-rail.w)<=rail.r+r)return false;
      for(const s of seats)if(u>=s.u-r&&u<=s.u+s.len+r&&w>=s.w-r&&w<=s.w+s.width+r)return false;
      return !(u>=tunnel.a-r&&u<=tunnel.b+r&&w>=tunnel.side-r&&w<=tunnel.side+tunnel.wall+r);
    };
    // The campus road is higher than the park. Use this same interior datum
    // for the boot mesh, the entrance paving and the 17.5 m roof.
    const datum=g=>g(front+2,door)+.32;
    return {LU,LW,eU,eW,W,UC,uOf,wOf,back,front,west,east,tunnel,door,seats,rail,limit,paved,walkThrough,walkEntry,datum};
  }

  function museumShell(p,low,hAt) {
    const plan=artMuseum(p);
    if(!plan||!hAt)return null;
    const {W,back,front,west,east,tunnel,walkThrough,walkEntry,datum}=plan;
    const ground=datum((u,w)=>hAt(...W(u,w))),h=17.5,H=ground+h-low;
    const rect=(a,b,c,d)=>[W(b,c),W(a,c),W(a,d),W(b,d)];
    const parts=[
      {p,raised:true,fl:2,h:11.45,drop:0},
      {p:rect(back,front,west,east),fl:1,h:6.05,drop:11.45},
      {p:rect(tunnel.a,tunnel.b,tunnel.side,tunnel.side+tunnel.wall),fl:1,h:6.05,drop:11.45}
    ];
    // Exclude the tunnels under the glass wings and the rear of the
    // service core, even if a player turns to face its wall.
    const entryDistance=(x,z)=>plan.uOf(x,z)<front-.05||Math.abs(plan.wOf(x,z)-plan.door)>3.24?
      Infinity:Math.hypot(x-walkEntry[0],z-walkEntry[1]);
    return {fl:3,H,h,walkThrough,walkEntry,entryDistance,parts};
  }

  // Museum 70 has a corner nearest the road beside the rounded wing.
  // The glass doors are on the west face, across two nearly collinear
  // edges: from the break in the stone at z=-287 to the south pier.
  function museumEntrance(p) {
    if(query?.get("museum")==="0"||query?.get("bld")==="0"||!p?.length)return null;
    const i=p.findIndex(([x,z])=>Math.hypot(x-71.2,z+281.2)<.5);
    if(i<0)return null;
    const middle=p[i],a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];
    const north=a[1]<b[1]?a:b,south=north===a?b:a;
    const z=-287;
    if(north[1]>=z||Math.hypot(south[0]-70.7,south[1]+274.7)>.6)return null;
    const t=(z-middle[1])/(north[1]-middle[1]);
    const x=middle[0]+t*(north[0]-middle[0]);
    const w=Math.hypot(south[0]-x,south[1]-z);
    const dx=(south[0]-x)/w,dz=(south[1]-z)/w;
    if(dz<.99||Math.abs(w-12.34)>.6)return null;
    const cx=x+dx*w*.52,cz=z+dz*w*.52;
    const at=(u,v)=>[cx+u*dx-v*dz,cz+u*dz+v*dx];
    const walkEntry=at(0,1.42);
    function entryDistance(x,z) {
      const u=(x-cx)*dx+(z-cz)*dz,v=-(x-cx)*dz+(z-cz)*dx;
      return Math.abs(u)>2.42||v<-.04 ? Infinity : Math.hypot(u,v-1.42);
    }
    // Use the door end of the slope. The back of the building is uphill.
    const datum=hAt=>Math.max(hAt(...at(0,0)),hAt(x,z),hAt(...south))+.035;
    return {at,cx,cz,w,dx,dz,nx:-dz,nz:dx,walkEntry,entryDistance,datum};
  }

  // The pavement extends straight to the edge of the west road. A
  // visitor already in this lane need not walk back to the road node.
  function museumApproach(from,to) {
    const b=window.__g?.BYDONG?.get("70"),end=b?.walkEntry;
    if(!end)return false;
    const same=pt=>Math.abs(pt[0]-end[0])<.01&&Math.abs(pt[1]-end[1])<.01;
    const pt=same(to)?from:same(from)?to:null;
    if(!pt)return false;
    const door=museumEntrance(b.p);
    if(!door)return false;
    const x=pt[0]-door.cx,z=pt[1]-door.cz;
    const u=x*door.dx+z*door.dz,v=x*door.nx+z*door.nz;
    return Math.abs(u)<1.9&&v>=0&&v<=42.1;
  }

  // B1 at 103 faces the paved court off walkway 727. Both adjacent
  // walls share the vertex nearest the road node. Align the entrance
  // with the recessed 11.54 m span, independent of winding or load order.
  function archiveEntrance(p) {
    if(query?.get("kyu")==="0"||query?.get("bld")==="0"||!p?.length)return null;
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[a,b]=p[(i+1)%p.length];
      const cx=(a+x)*.5,cz=(b+z)*.5,w=Math.hypot(a-x,b-z);
      if(Math.hypot(cx+78.55,cz+60)>.55||Math.abs(w-11.54)>.6)continue;
      const dx=(a-x)/w*Math.sign(a-x),dz=(b-z)/w*Math.sign(a-x);
      if(dx<.65||dz>-.55)continue;
      const at=(u,v)=>[cx+u*dx+v*dz,cz+u*dz-v*dx];
      const walkEntry=at(0,1.58);
      function entryDistance(x,z) {
        const u=(x-cx)*dx+(z-cz)*dz,v=(x-cx)*dz-(z-cz)*dx;
        return Math.abs(u)>2.55||v<-.03 ? Infinity : Math.hypot(u,v-1.58);
      }
      return {at,cx,cz,w,dx,dz,nx:dz,nz:-dx,walkEntry,entryDistance};
    }
    return null;
  }

  // Use the same perimeter-weighted reference elevation before and after
  // streaming a registered facade on a hill.
  function perimeterGrade(P0,gh){
    let total=0,perimeter=0;
    for(let i=0;i<P0.length;i++){
      const a=P0[i],c=P0[(i+1)%P0.length],edge=Math.hypot(c[0]-a[0],c[1]-a[1]);
      total+=edge*(gh(...a)+4*gh((a[0]+c[0])/2,(a[1]+c[1])/2)+gh(...c))/6;perimeter+=edge;
    }
    return total/perimeter;
  }
  const veterinaryAnnex={floors:4,height:14.6,floorSource:"서울시 건축물대장 표제부"};

  function shellProfile(source, low, high, hAt, campusHeight) {
    if (source.wingOf || source.layer > 0 || source.shelterType) return null;
    if (source.d==='80-1' && source.p?.length>=3 && hAt &&
        (!south || south==='1' || south.split(',').includes('80-1'))) {
      const {floors:fl,height:h,floorSource}=veterinaryAnnex;
      const datum=perimeterGrade(source.p,hAt);
      if(Number.isFinite(datum))return {fl,h,H:h+datum-low,floorSource};
    }
    if (source.d==='70' && hAt) {
      const entry=museumEntrance(source.p);
      if(!entry)return null;
      const record=window.CampusRegister?.["70"];
      const h=record?.height??14.4,fl=record?.floors??2;
      const y=Math.max(low,Math.min(high,entry.datum(hAt)));
      return {fl,h,H:h+y-low,walkEntry:entry.walkEntry,entryDistance:entry.entryDistance};
    }
    if (source.d==='103') {
      const entry=archiveEntrance(source.p);
      if(!entry)return null;
      // Use the high side of the plinth for the registered roof height.
      const record=window.CampusRegister?.["103"];
      const h=record?.height??source.h,fl=record?.floors??source.fl;
      if(!(h>0&&fl>0))return null;
      return {fl,h,H:h+high-low,
        walkEntry:entry.walkEntry,entryDistance:entry.entryDistance};
    }
    if (source.d==='151') return museumShell(source.p,low,hAt);
    if (source.d==='60') return administrationShell(source.p,low,hAt);
    if (source.d==='63' && hAt) {
      const hall=studentCenter(source.p);
      if (hall) return {...hall,H:hAt(...hall.entry)+.12+hall.h-low};
    }
    if (libraryEnabled && (source.d === '62' || source.d === '62-1') && hAt && source.p?.length >= 3) {
      const landing=source.d==='62' ? libraryLanding(hAt,campusHeight) : undefined;
      const {ground, top} = libraryRoof(source.d, source.p, hAt, landing);
      const porch=source.d==='62'&&libraryPorch(source.p);
      const profile={fl:source.d === '62' ? 6 : 8, h:top-ground, H:top-low};
      if(porch){profile.walkEntry=porch.walkEntry;profile.postAt=porch.postAt;}
      return profile;
    }
    if (showHousing && !source.d && facultyHousing.matches(source.n,source.c)) {
      // As in the detailed facade, start 8 cm above the downhill corner.
      return {fl:facultyHousing.floors, h:facultyHousing.height, H:facultyHousing.height+.08};
    }
    const base = previewBase.get(source.d);
    if (base == null) return null;
    const entry = window.CampusRegister?.[source.d];
    if (!(entry?.height > 0 && entry.floors > 0)) return null;
    // The provisional span includes the downhill plinth. h is the registered
    // height above the reference level, H includes the exposed plinth.
    const profile = {fl:entry.floors, h:entry.height, H:entry.height+(high-low)*base};
    if(source.d==="153" && hAt && source.p?.length>=3 && (!south || south==="1" || south.split(",").includes("153"))){
      const datum=perimeterGrade(source.p,hAt);
      if(Number.isFinite(datum))profile.H=entry.height+datum-low;
    }
    if (hAt && (source.d === '301' || source.d === '302')) {
      const parts = window.EngTowers?.previewMassing?.(source.d, hAt, low+profile.H);
      if (parts?.length && parts.every(m=>m.top>low)) {
        const roof = Math.max(...parts.map(m=>m.top));
        profile.H = roof-low;
        profile.parts = parts.map(m=>({p:m.p, drop:roof-m.top}));
      }
    }
    return profile;
  }

  function addShell(out, footprint, height, underside, profile) {
    const {p,n,uv,indices,sides}=out;
    // The starting facade repeats every 3.8 UV units. Keep full storeys
    // between the registered base and roof, even on a steep site.
    const topV = profile ? -3.8 * profile.fl : 1-height;
    const base = profile?.raised ? height-profile.h : 0;
    const bottomV = profile ? topV * (1-(height-base)/profile.h) : 1;
    const points = [];
    for (const [x,z] of footprint) {
      const last = points[points.length-1];
      if (!last || last.x !== x || last.y !== -z) points.push(new T.Vector2(x,-z));
    }
    if (!T.ShapeUtils.isClockWise(points)) points.reverse();
    const faces = T.ShapeUtils.triangulateShape(points, []);
    function cap(y, up) {
      const start = p.length / 3;
      for (const a of points) { p.push(a.x,y,-a.y); n.push(0,up,0); uv.push(a.x,a.y); }
      for (const [a,b,c] of faces) indices.push(start+a,start+(up>0?b:c),start+(up>0?c:b));
    }
    if (underside) cap(base,-1);
    cap(height,1);
    out.caps = indices.length;
    for (let i=0; i<points.length; i++) {
      const a=points[i], b=points[(i+points.length-1)%points.length];
      const dx=Math.fround(b.x)-Math.fround(a.x), dz=Math.fround(a.y)-Math.fround(b.y), len=Math.hypot(dx,dz);
      if (!len) continue;
      const start=p.length/3, useX=Math.abs(b.x-a.x)>Math.abs(a.y-b.y);
      const u=useX?a.x:a.y, v=useX?b.x:b.y;
      p.push(a.x,base,-a.y, b.x,base,-b.y, b.x,height,-b.y, a.x,height,-a.y);
      uv.push(u,bottomV, v,bottomV, v,topV, u,topV);
      for (let k=0;k<4;k++) n.push(-dz/len,0,dx/len);
      sides.push(start,start+1,start+3,start+1,start+2,start+3);
    }
  }

  function shell(footprint, height, underside, profile) {
    const p=[], n=[], uv=[], indices=[];
    const parts=profile?.parts;
    const out={p,n,uv,indices,sides:parts?[]:indices,caps:0};
    if(parts){
      // All roofs precede the walls in the index so both buildings keep
      // the same two material groups as a single shell.
      for(const part of parts) addShell(out,part.p,height-part.drop,part.raised,part.h?part:profile);
      indices.push(...out.sides);
    }else addShell(out,footprint,height,underside,profile);
    const caps=out.caps;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.addGroup(0,caps,0);
    g.addGroup(caps,indices.length-caps,1);
    g.userData.campusShell=true;
    return g;
  }

  function acc(rgb=false) { return {p:[],n:[],u:[],c:[],indices:[],rgb}; }
  function vertex(out,v) {
    out.p.push(v[0],v[1],v[2]); out.n.push(v[3],v[4],v[5]); out.u.push(v[6],v[7]);
    if(out.u1){const first=out.rgb?11:9;out.u1.push(v[first]??0,v[first+1]??0);}
    out.c.push(v[8],out.rgb?(v[9]??v[8]):v[8],out.rgb?(v[10]??v[8]):v[8]);
  }
  function winding(a,b,c) {
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    if (x===0 && y===0 && z===0) return 0;
    return x*a[3]+y*a[4]+z*a[5]<0 ? -1 : 1;
  }
  function tri(out,a,b,c) {
    const sign=winding(a,b,c);
    if (!sign) return;
    const start=out.p.length/3;
    vertex(out,a); vertex(out,b); vertex(out,c);
    out.indices.push(start,start+(sign>0?1:2),start+(sign>0?2:1));
  }
  function quad(out,a,b,c,d) {
    const left=winding(a,b,c), right=winding(a,c,d);
    if (!left || !right) {
      if (left) tri(out,a,b,c);
      if (right) tri(out,a,c,d);
      return;
    }
    const i=out.p.length/3;
    vertex(out,a);vertex(out,b);vertex(out,c);vertex(out,d);
    out.indices.push(i,i+(left>0?1:2),i+(left>0?2:1),i,i+(right>0?2:3),i+(right>0?3:2));
  }
  // Flat-shaded landmark builders supply triangles in material order, usually two per
  // panel. Merge matching corners of neighbouring triangles while the source is at hand.
  function flatParts(parts,{windowKey=false,tile=false}={}) {
    const maximum=parts.reduce((sum,part)=>sum+part.p.length/3,0);
    // Keep just a signed normal per triangle while counting unique corners.
    // -128 cannot occur when a unit component is scaled to [-127,127].
    const faces=new Int8Array(maximum),Index=maximum>65535?Uint32Array:Uint16Array;
    const indices=new Index(maximum),g=new T.BufferGeometry();
    let count=0,used=0,face=0;
    for(const [material,part] of parts.entries()){
      const p=part.p,u=part.u||part.r,c=part.c,first=used,previous=new Int32Array(3);
      let nx0,ny0,nz0;
      function equal(values,size,i,j){
        for(let k=0;k<size;k++)if(values[i*size+k]!==values[j*size+k])return false;
        return true;
      }
      for(let i=0;i<p.length/3;i+=3,face+=3){
        const base=i*3,dx=p[base+3]-p[base],dy=p[base+4]-p[base+1],dz=p[base+5]-p[base+2];
        const ux=p[base+6]-p[base],uy=p[base+7]-p[base+1],uz=p[base+8]-p[base+2];
        const x=dy*uz-dz*uy,y=dz*ux-dx*uz,z=dx*uy-dy*ux,len=Math.hypot(x,y,z);
        if(len<1e-12){faces[face]=-128;nx0=null;continue;}
        const nx=Math.round(x/len*127),ny=Math.round(y/len*127),nz=Math.round(z/len*127);
        faces[face]=nx;faces[face+1]=ny;faces[face+2]=nz;
        const coplanar=nx===nx0&&ny===ny0&&nz===nz0;
        for(let v=i;v<i+3;v++){
          let reuse=-1;
          if(coplanar)for(let j=i-3;j<i;j++){
            if(equal(p,3,v,j)&&equal(u,2,v,j)&&equal(c,3,v,j)&&
               (!windowKey||part.w[v]===part.w[j])&&(!tile||equal(part.t,4,v,j))){reuse=previous[j-i+3];break;}
          }
          if(reuse>=0){indices[used++]=reuse;continue;}
          indices[used++]=count++;
        }
        nx0=nx;ny0=ny;nz0=nz;for(let k=0;k<3;k++)previous[k]=indices[used-3+k];
      }
      if(used>first)g.addGroup(first,used-first,material);
    }
    const pos=new Float32Array(count*3),normal=new Int8Array(count*3),uv=new Float32Array(count*2);
    const tint=new T.Float16BufferAttribute(count*3,3),color=tint.array;
    const wk=windowKey?new Float32Array(count):null,atlas=tile?new Float32Array(count*4):null;
    let next=0,corner=0;
    face=0;
    for(const part of parts){
      const p=part.p,u=part.u||part.r,c=part.c;
      for(let i=0;i<p.length/3;i+=3,face+=3){
        if(faces[face]===-128)continue;
        for(let v=i;v<i+3;v++){
          const j=indices[corner++];
          if(j<next)continue;
          next++;
          for(let k=0;k<3;k++){
            pos[j*3+k]=p[v*3+k];
            normal[j*3+k]=faces[face+k];
            color[j*3+k]=T.DataUtils.toHalfFloat(c[v*3+k]);
          }
          uv[j*2]=u[v*2];uv[j*2+1]=u[v*2+1];
          if(wk)wk[j]=part.w[v];
          if(atlas)for(let k=0;k<4;k++)atlas[j*4+k]=part.t[v*4+k];
        }
      }
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('color',tint);
    if(wk)g.setAttribute('wk',new T.BufferAttribute(wk,1));
    if(atlas)g.setAttribute('tile',new T.BufferAttribute(atlas,4));
    g.setIndex(new T.BufferAttribute(count<=65535&&Index===Uint32Array?
      new Uint16Array(indices.subarray(0,used)):maximum===used?indices:indices.slice(0,used),1));
    g.computeBoundingSphere();g.computeBoundingBox();window.MemDiet?.scrap(...parts);return g;
  }
  // Add optional frame/trim geometry only when its owning building is in range.
  // The parent holds the far shell and all walk/click geometry throughout the transition.
  function nearObject(name,parent,building,camera,range,generate) {
    let mesh=null,steps=null;
    const distance=()=>{
      if(building.collapsed||building.ch||!building.mesh.visible||!parent.visible)return Infinity;
      const [x0,z0,x1,z1]=building.bb,{x,z}=camera.position;
      return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
    };
    function step(deadline){
      steps??=generate();
      do{
        const item=steps.next();
        if(item.done){
          mesh=item.value;generate=null;steps=null;
          mesh.visible=distance()<range;parent.add(mesh);return true;
        }
      }while(performance.now()<deadline);
      return false;
    }
    const queue=window.BuildQueue;
    queue?.slices?.(name,step,()=>{const d=distance();return d<range?d:Infinity;});
    return ()=>{
      const active=distance()<range;
      if(!mesh&&active&&!queue?.slices)step(Infinity);
      if(mesh)mesh.visible=active;
      return !!mesh?.visible;
    };
  }
  function distanceToBuilding(b) {
    const p=window.__g.camera.position,bb=b.bb;
    return Math.hypot(Math.max(0,bb[0]-p.x,p.x-bb[2]),Math.max(0,bb[1]-p.z,p.z-bb[3]));
  }
  // Generate a custom near model one bay at a time. Keep the far model installed
  // throughout teleports, construction and building destruction.
  function nearModel(b,far,range,generate,ready) {
    let near=null,iterator=null;
    function owned(){return !b.ch&&!b.collapsed&&b.mesh.visible&&(b.mesh.geometry===far||(near&&b.mesh.geometry===near));}
    function update(){
      if(owned())b.mesh.geometry=near&&distanceToBuilding(b)<range?near:far;
      return near!==null&&b.mesh.geometry===near;
    }
    BuildQueue.slices('facade-'+(b.dong||b.i),deadline=>{
      iterator??=generate();
      let result;
      do{result=iterator.next();}while(!result.done&&performance.now()<deadline);
      if(!result.done)return false;
      near=result.value;generate=null;iterator=null;
      ready?.(near);ready=null;update();return true;
    },()=>{if(!owned())return Infinity;const d=distanceToBuilding(b);return d<range?d:Infinity;});
    return update;
  }

  // Retain the surveyed opening in the wall. Close it with one pane in the far
  // variant and replace that pane with its original recessed profile on approach.
  function openings() {
    const windows=[];
    return {
      add(emit,profile){windows.push({emit,profile});},
      models(groups){
        // Each material has its own shell prefix, followed by its far-only glass.
        const permanent=new Map(groups.map(([a,material])=>[material,a.indices.length]));
        function pack() {
          const geometry=window.FacadeOpening.geometry(groups);
          for(const [a] of groups){
            a.p.length=a.n.length=a.u.length=a.c.length=a.indices.length=0;
            if(a.u1)a.u1.length=0;
          }
          return geometry;
        }
        for(const {emit,profile:{left:l,right:r,bottom:b,top:t}} of windows){
          emit('glass',[[l,b,0],[r,b,0],[r,t,0],[l,t,0]],[0,0,1]);
        }
        const far=pack();
        function* detailed(){
          for(const {emit,profile} of windows){window.FacadeOpening.write(emit,profile);yield;}
          windows.length=0;
          return pack();
        }
        return {far,permanent,detailed};
      }
    };
  }
  // The program is shared across facades. Each building updates its own light color.
  function addFillLight(material, fillColor) {
    material.onBeforeCompile = shader => {
      shader.uniforms.shFill = fillColor;
      shader.fragmentShader = 'uniform vec3 shFill;\n' + shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
{float sk=1.0;
#if NUM_DIR_LIGHTS > 0
sk=1.0-0.75*max(dot(normal,directionalLights[0].direction),0.0);
#endif
reflectedLight.indirectDiffuse+=shFill*sk*BRDF_Lambert(material.diffuseColor);}`
      );
    };
    material.customProgramCacheKey = () => 'building-fill-light';
    return material;
  }
  // Shared centre lines for the approach from the Gwanak-ro footpath.
  // The visitor map gives the order of the turns, not survey coordinates.
  // The far ends line up with the two existing entrance meshes.
  const hospitalAccess=(()=>{
    const drive=[[63,-734.9],[73.4,-735.5],[107.8,-729.1],[132.7,-723.3],[148.6,-719.4],[159,-716.6],[165.5,-715.1],[169,-714]];
    const foyer=drive.concat([[171.7,-707.3],[172.1,-697.7],[175.3,-688.2],[178.2,-681],[179.73,-679.83]]);
    const wing=drive.slice(0,6).concat([[157,-711.3],[153.7,-706.2],[150.98,-702.3]]);
    const junction=drive[0];
    const near=p=>p[0]>67&&p[0]<188&&p[1]>-743&&p[1]<-676;
    function route(from,to,connect,clear){
      if(!near(from)&&!near(to))return null;
      const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      // Walk either direction, including a start anywhere on the driveway.
      function attach(p){
        if(!near(p))return null;
        let gate=null,best=7.5;
        for(const list of [foyer,wing])for(let i=1;i<list.length;i++){
          const a=list[i-1],b=list[i],x=b[0]-a[0],z=b[1]-a[1];
          const u=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z)));
          const foot=[a[0]+u*x,a[1]+u*z],gap=dist(p,foot);
          if(gap>=best||!clear(p,foot))continue;
          gate=[...list.slice(0,i),foot,p];best=gap;
        }
        return gate;
      }
      const a=attach(from),b=attach(to);
      if(!a&&!b)return null;
      if(dist(from,to)<30&&clear(from,to,true))return [to];
      let path;
      if(a&&b){
        let i=1;
        while(i<Math.min(a.length,b.length)&&dist(a[i],b[i])<.01)i++;
        // A partial segment on the same lane may be joined directly.
        // At the fork, keep the turn out of the parking bays.
        const [x,z]=a[i-1],l=a[i],r=b[i];
        const collinear=l&&r&&Math.abs((l[0]-x)*(r[1]-z)-(l[1]-z)*(r[0]-x))<.01;
        const join=collinear&&clear(l,r,true)?i:i-1;
        path=a.slice(join).reverse().concat(b.slice(i));
      }else if(b){
        const approach=connect(from,junction);
        if(!approach)return null;
        path=[from,...approach,...b.slice(1)];
      }else{
        const exit=connect(junction,to);
        if(!exit)return null;
        path=a.reverse().concat(exit);
      }
      const steps=[];
      let prev=from;
      for(const p of path.slice(1)){
        if(dist(prev,p)<.0001)continue;
        if(!clear(prev,p))return null;
        steps.push(p.slice(0,2));prev=p;
      }
      return steps.length?steps:[to];
    }
    // Mask only the public approach and both entrances. Keep the
    // sample indices stable for tree instancing, distant trees and NPCs.
    const board=[72.8,-741.95],approach=[[58.4,-734.45],...drive];
    const court=[approach[0],...foyer];
    function paved(x,z){
      if(x<52||x>186||z< -744||z> -674)return false;
      for(const list of [court,wing])for(let i=list===wing?6:1;i<list.length;i++){
        const [u,v]=list[i-1],dx=list[i][0]-u,dz=list[i][1]-v;
        const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
        if((x-u-t*dx)**2+(z-v-t*dz)**2<(list===wing?13:28))return true;
      }
      return (x-board[0])**2+(z-board[1])**2<8;
    }
    return {drive,foyer,wing,route,paved,board,approach};
  })();

  // Both the science district and BldPlus use these same footprint rules.
  // Keep the original winding, the longest edge tie break and the mitre limit.
  const footprint=(()=>{
    function pip(x,z,P){
      let inside=false;
      for(let i=0,j=P.length-1;i<P.length;j=i++){
        const a=P[i],b=P[j];
        if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
      }
      return inside;
    }
    function area(P){
      let a=0;
      for(let i=0;i<P.length;i++){
        const p=P[i],q=P[(i+1)%P.length];
        a+=p[0]*q[1]-q[0]*p[1];
      }
      return a/2;
    }
    // Roof rings sum the closing edge first. Keep that order for thin insets.
    function ringArea(p){
      let a=0;
      for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
      return a/2;
    }
    function cleanRing(p){
      const o=[];
      for(const q of p){
        const l=o[o.length-1];
        if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05)o.push(q);
      }
      if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.05)o.pop();
      return o;
    }
    function segDist(x,z,a,b){
      const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));
      return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);
    }
    function edgeDist(x,z,p){
      let m=1e9;
      for(let i=0;i<p.length;i++)m=Math.min(m,segDist(x,z,p[i],p[(i+1)%p.length]));
      return m;
    }
    // Positive d points inward. Each edge contributes to two adjacent miters.
    function offsetRaw(p,d){
      const n=p.length,o=[];
      if(!n)return o;
      const s=Math.sign(ringArea(p))||1;
      function inward(a,b){
        const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
        return [-dz/l*s,dx/l*s];
      }
      const first=inward(p[n-1],p[0]);
      let prev=first;
      for(let i=0;i<n;i++){
        const b=p[i],next=i+1===n?first:inward(b,p[i+1]);
        let x=prev[0]+next[0],z=prev[1]+next[1];
        const len=Math.hypot(x,z);
        if(len<1e-3){x=prev[0];z=prev[1];}
        else{x/=len;z/=len;}
        const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(0.3,x*prev[0]+z*prev[1]),Math.abs(d)*2.5);
        o.push([b[0]+x*k,b[1]+z*k]);
        prev=next;
      }
      return o;
    }
    function normRaw(a,c){
      const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz)||1;
      return [dz/L,-dx/L];
    }
    function outN(a,c,P){
      const n=normRaw(a,c);
      if(pip((a[0]+c[0])/2+n[0]*.15,(a[1]+c[1])/2+n[1]*.15,P)){
        n[0]=-n[0];n[1]=-n[1];
      }
      return n;
    }
    function offsetPoly(P,d){
      const n=P.length,out=[];
      if(!n)return out;
      // Every edge is shared by two corners, including the closing edge.
      const first=outN(P[n-1],P[0],P);
      let prev=first;
      for(let i=0;i<n;i++){
        const p=P[i],next=i+1===n?first:outN(p,P[i+1],P);
        let x=prev[0]+next[0],z=prev[1]+next[1];
        const L=Math.hypot(x,z);
        if(L<.001){x=prev[0];z=prev[1];}else{x/=L;z/=L;}
        const k=Math.max(1,Math.min(2.5,1/Math.max(.35,x*prev[0]+z*prev[1])));
        out.push([p[0]+x*d*k,p[1]+z*d*k]);
        prev=next;
      }
      return out;
    }
    // Short or nearly straight edges would break a facade into tiny bays.
    function clean(P0,tol){
      let P=P0.map(p=>[p[0],p[1]]);tol=tol||.04;
      for(let it=0;it<3;it++){
        const Q=[];
        for(let i=0;i<P.length;i++){
          const a=P[(i-1+P.length)%P.length],b=P[i],c=P[(i+1)%P.length];
          const L1=Math.hypot(b[0]-a[0],b[1]-a[1]),L2=Math.hypot(c[0]-b[0],c[1]-b[1]);
          if(L2<.6)continue;
          const cr=Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/(L1*L2||1);
          if(cr<tol&&L1>.01)continue;
          Q.push(b);
        }
        if(Q.length<3||Q.length===P.length)break;
        P=Q;
      }
      return P;
    }
    function frame(P){
      let longest=-1,start,end,cx=0,cz=0;
      for(let i=0;i<P.length;i++){
        const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(L>longest){longest=L;start=a;end=b;}
        cx+=a[0];cz+=a[1];
      }
      cx/=P.length;cz/=P.length;
      const ax=[(end[0]-start[0])/longest,(end[1]-start[1])/longest],ay=[-ax[1],ax[0]];
      let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;
      for(const p of P){
        const s=(p[0]-cx)*ax[0]+(p[1]-cz)*ax[1],t=(p[0]-cx)*ay[0]+(p[1]-cz)*ay[1];
        s0=Math.min(s0,s);s1=Math.max(s1,s);t0=Math.min(t0,t);t1=Math.max(t1,t);
      }
      const sc=(s0+s1)/2,tc=(t0+t1)/2;
      const c=[cx+ax[0]*sc+ay[0]*tc,cz+ax[1]*sc+ay[1]*tc];
      return {ax,ay,c,len:s1-s0,wid:t1-t0,ry:Math.atan2(ax[1],ax[0]),
        at:(s,t)=>[c[0]+ax[0]*s+ay[0]*t,c[1]+ax[1]*s+ay[1]*t]};
    }
    return {pip,area,normRaw,outN,offsetPoly,clean,frame,ringArea,cleanRing,segDist,edgeDist,offsetRaw};
  })();

  // 건물의 상자마다 같은 여섯 면과 무늬 좌표를 만들지 않는다. 밑면은 높이 0이고 윗면은 1이다.
  const boxFaces=[
    [[1,0,0],[[.5,0,-.5],[.5,0,.5],[.5,1,.5],[.5,1,-.5]]],
    [[-1,0,0],[[-.5,0,.5],[-.5,0,-.5],[-.5,1,-.5],[-.5,1,.5]]],
    [[0,0,1],[[.5,0,.5],[-.5,0,.5],[-.5,1,.5],[.5,1,.5]]],
    [[0,0,-1],[[-.5,0,-.5],[.5,0,-.5],[.5,1,-.5],[-.5,1,-.5]]],
    [[0,1,0],[[-.5,1,-.5],[.5,1,-.5],[.5,1,.5],[-.5,1,.5]]],
    [[0,-1,0],[[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5]]]
  ];
  // 면 순서는 옆 4장, 윗면, 아랫면이다. 각 건물의 색과 창 무늬, 삼각형 순서는 그대로 쓴다.
  // 박물관과 우석경제관 처마 밑은 다른 모서리부터 그려 대각선과 무늬 방향을 맞춘다.
  const boxBase=boxFaces[5][1];
  const tiledFaces=boxFaces.slice(0,5);
  tiledFaces.push([boxFaces[5][0],[boxBase[3],boxBase[0],boxBase[1],boxBase[2]]]);
  function boxPanels(A,q,y0,w,h,d,ry,count,quad,style,faces=boxFaces){
    const c=Math.cos(ry),s=Math.sin(ry);
    function corner(make,p,u,v){
      const x=p[0]*w,y=p[1]?h:0,z=p[2]*d;
      return make(q[0]+x*c-z*s,y0+y,q[1]+x*s+z*c,u,v,x,y,z);
    }
    for(let i=0;i<count;i++){
      const face=faces[i],n=face[0],vs=face[1];
      const make=style([n[0]*c-n[2]*s,n[1],n[0]*s+n[2]*c]);
      quad(A,corner(make,vs[0],0,0),corner(make,vs[1],1,0),corner(make,vs[2],1,1),corner(make,vs[3],0,1));
    }
  }

  // 벽은 부품 안의 가로 거리와 실제 높이, 수평면은 캠퍼스 좌표로 타일을 잇는다.
  function tiledBox(A,q,y0,w,h,d,ry,k,underside=false,scale=4,shade=.88){
    boxPanels(A,q,y0,w,h,d,ry,underside?6:5,quad,n=>{
      const value=k*(n[1]>0?1:shade);
      return (x,y,z,u,v,lx,ly,lz)=>[x,y,z,n[0],n[1],n[2],(n[1]?x:lx+lz)/scale,(n[1]?z:y)/scale,value];
    },tiledFaces);
  }

  window.BuildingGeometry={boxPanels,tiledBox,footprint,hospitalAccess,veterinaryAnnex,perimeterGrade,shell,shellProfile,archiveEntrance,museumEntrance,museumApproach,artMuseum,administration,adminSection,studentCenter,studentPorch,libraryPorch,libraryApron,prepareLibraryCourt,libraryRoof,libraryLanding,libraryForecourt,libraryGarden,facultyHousing,acc,tri,quad,winding,flatParts,nearObject,nearModel,distanceToBuilding,openings,addFillLight};
})();

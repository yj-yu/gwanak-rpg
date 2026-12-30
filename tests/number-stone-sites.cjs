// node tests/number-stone-sites.cjs [--map [--high]]
// Replay number stones with unobstructed, fallback and fully occupied sites.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const campus=require("../campus.json"),src=fs.readFileSync(require.resolve("../landmarks2.js"),"utf8");
const start=src.indexOf("const stones=[];"),end=src.indexOf("const SGEO=",start);
assert(start>0&&end>start);
const place=Function("G","clear","window",`
  const numSlot=()=>0,use=()=>{};
  ${src.slice(start,end)}
  return stones;
`);
// Door nodes and confirmed centres of three-bin rows. The first and last
// bins reach a further half metre from the row centre in each direction.
const sites=[
  ["15",[77.3,-24.6],null,[81.272,-26.587]],
  ["16-1",[-27.8,-83.8],null,[-30.032,-87.639]],
  ["19",[137.7,643.5],null,[134.203,638.568]],
  ["21-1",[72.6,503.3],null,[76.66,505.1]],
  ["25-1",[-179.8,352.4],null,[-182.408,348.806]],
  ["27",[-105.5,418.8],null,[-109.781,419.981]],
  ["29",[218.4,649.3],null,[216.081,651.688]],
  ["30",[-36.9,564.8]],
  ["33",[-53,659.1],null,[-49.656,664.137]],
  ["35",[122.5,605.2],null,[125.565,601.986]],
  ["39",[6.8,802.8],null,[4.207,808.262]],
  ["40",[52,850]],
  ["43",[75.5,520.2],null,[77.693,516.338]],
  ["43-1",[7.9,563.9],null,[4.632,564.53]],
  ["43-2",[4.2,539.8],null,[1.672,543.451]],
  ["45",[159.2,869.9],null,[157.11,865.982]],
  ["5",[287.7,126.2],[287.42,122.59]],
  ["50",[146.4,-100.6],null,[148.758,-95.032]],
  ["53",[216.4,-153.8],null,[218.122,-157.893]],
  ["55",[181.8,-45.1],null,[184.4,-41.5]],
  ["56-1",[70.4,430.9],null,[72.722,434.685]],
  ["57",[183.9,-415.9],[179.3423,-416.6689]],
  ["8",[263.3,225.5]],
  ["11",[392,236.7],[393.1601,233.4195]],
  ["7",[321.5,180.9],null,[322.52,176.58]],
  ["14",[346.3,136.9],null,[347.22,141.24]],
  ["18",[138,592.7],null,[134.25,590.32]],
  ["28",[-78.2,497.3],null,[-82.64,497.1]],
  ["36",[8.8,736.8],null,[9.53,741.18]],
  ["49",[261.4,-157.4],null,[257.28,-155.75]],
  ["58",[89.3,-433.5],null,[86.41,-435.152]],
  ["60",[19.6,200.8]],
  ["62-1",[94.1,383.9],null,[95.483,388.12]],
  ["64",[-160.2,-189.4],null,[-159.532,-185.01]],
  ["72",[44.6,10.9],null,[41.566,14.143]],
  ["74",[174,21],null,[177.945,23.039]],
  ["75-1",[-201.7,607.1],[-201.17,602.23],[-196.267,609.754]],
  ["80-1",[137.3,-671.8],null,[136.263,-665.843]],
  ["84",[84.2,-32.6],null,[80.881,-29.65]],
  ["85",[260.5,-571.9],null,[259.65,-565.914]],
  ["97",[-29.8,-444.6],null,[-26.235,-441.952]],
  ["98-2",[11.3,-530.8],null,[13.095,-534.862]],
  ["104",[188.3,774.1],null,[187.844,769.683]],
  ["107-1",[408,771],null,[405.072,767.661]],
  ["109",[117.1,101.3]],
  ["113",[33.2,-347.6],null,[27.991,-344.531]],
  ["125-1",[763.7,-644.7],null,[757.673,-645.179]],
  ["128",[726.7,-706.4],null,[731.36,-710.25]],
  ["129",[-155.6,472.6],null,[-157.777,468.729]],
  ["130",[-24.8,891.4],null,[-27.873,892.679]],
  ["133",[-70,854.1],null,[-72.256,850.275]],
  ["138",[337.3,706.4],null,[341.741,706.43]],
  ["150",[-63.6,-521.5],null,[-60.248,-518.587]],
  ["200",[-257.2,495.3],null,[-260.957,492.932]],
  ["201",[-199.7,549.4],null,[-198.97,545.02]],
  ["203",[-245.6,432.9],null,[-242.517,436.096]],
  ["300",[138.3,1221.63],null,[134.346,1223.651]],
  ["301",[103.8,1356.4],null,[101.365,1360.114]],
  ["310",[12,1483.9],null,[15.535,1488.806]],
  ["314",[132,1140],null,[133.93,1136.001]],
  ["331",[-116,1414.4],null,[-120.494,1410.355]],
  ["901",[566,19.2],null,[565.09,23.546]],
  ["918",[634.4,164.8],null,[631.66,168.3]],
  ["920",[709.8,-235.9],null,[706.2,-238.5]],
  ["921",[711.9,-122.4],null,[716.205,-121.31]],
  ["924",[745.9,-162.8],null,[745.914,-159.471]],
  ["925",[686.7,-232.6],null,[689.565,-235.993]],
  ["940",[769.4,-400.8],null,[775.411,-401.454]],
  ["943",[805.3,-476],null,[802.353,-472.678]]
];
function first(id,point,skip=0){
  const b=campus.b.find(row=>row.d===id);
  const d=campus.r.flatMap(r=>r.p).find(p=>p[0]===point[0]&&p[1]===point[1]);
  assert(b&&d,id);
  return place({B:[{...b,dong:id,inCampus:true,door:0}],NODES:[d]},()=>skip--<=0,{})[0];
}
// A stone beside the wrong facade misdirects pedestrians even on level ground.
function facadeDistance(site,id){
  const P=campus.b.find(b=>b.d===id).p;
  let nearest=Infinity;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const [x,z]=P[j],dx=P[i][0]-x,dz=P[i][1]-z;
    const u=Math.max(0,Math.min(1,((site.x-x)*dx+(site.z-z)*dz)/(dx*dx+dz*dz||1)));
    nearest=Math.min(nearest,Math.hypot(site.x-x-u*dx,site.z-z-u*dz));
  }
  return nearest;
}
// Yard kit scooters arrive after the number stones. Reserve the full row
// (0.62 m spacing and up to 7 cm jitter) plus both footprint radii.
const scooters=require("../kit/yard-spots.json").items.filter(([k])=>k==="kicks");
assert(scooters.length>0);
const adjacent={"53":"52","80-1":"71","150":"98","901":"902","921":"922","943":"940"};
const checks=[];
for(const [id,door,bins,edge] of sites){
  const a=first(id,door),b=first(id,door,1);
  assert(a&&b&&a.dong===id&&b.dong===id,id);
  for(const s of [a,b]){
    for(const [,x,z,,opts] of scooters){
      const extent=((opts?.n||2)-1)*.31+.07+.67;
      assert(Math.hypot(s.x-x,s.z-z)>extent+.56,id+" overlaps the scooter row");
    }
    if(bins)assert(Math.hypot(s.x-bins[0],s.z-bins[1])>1.65,id+" overlaps the bins");
    // The parked scooter and independent street signs can appear after
    // the stone. Keep both candidate plinths outside their footprints.
    if(id==="28"){
      assert(Math.hypot(s.x+85.1074,s.z-498.8393)>1.5,"28 parked scooter");
      assert(Math.hypot(s.x+85.2344,s.z-499.7367)>1.1,"28 freestanding sign");
    }
    if(id==="40"){
      assert(Math.hypot(s.x-56.1226,s.z-848.9583)>1.1,"40 freestanding sign");
      assert(Math.hypot(s.x-56.2856,s.z-850.7509)>1.1,"40 no-smoking sign");
      assert(Math.hypot(s.x-58.2483,s.z-850.9128)>1.8,"40 bike rack");
      assert(Math.hypot(s.x-55.7062,s.z-853.2135)>1.2,"40 bin");
    }
    if(id==="75-1"){
      // Tables can arrive after the marker. These centres are from the
      // loaded deck. Allow any seat angle and all chair detail levels.
      for(const [x,z] of [[-197.527,610.989],[-196.762,602.891],[-198.991,599.216]]){
        const chair=.98+Math.hypot(.278,.29),base=Math.hypot(.5,.25);
        assert(Math.hypot(s.x-x,s.z-z)>chair+base+.15,"75-1 plinth intersects the outdoor seating area");
      }
      assert(Math.hypot(s.x+198.202,s.z-608.787)>1.5,"coffee machine");
      assert(Math.hypot(s.x+196.863,s.z-610.325)>1.1,"menu board");
    }
    if(id==="310"){
      // The east entrance has a wheelchair ramp on the north and
      // freestanding supports to the south. Keep clear of the projecting feet.
      const P=campus.b.find(b=>b.d===id).p;
      let span=0,ux,uz;
      for(let i=0;i<P.length;i++){
        const [x,z]=P.at(i-1),dx=P[i][0]-x,dz=P[i][1]-z,len=Math.hypot(dx,dz);
        if(len>span){span=len;ux=dx*Math.sign(dz)/len;uz=Math.abs(dz)/len;}
      }
      const along=([x,z])=>ux*(x-door[0])+uz*(z-door[1]);
      const a=along([s.x,s.z]),east=uz*(s.x-door[0])-ux*(s.z-door[1]);
      assert(a>8.9&&a<15&&facadeDistance(s,id)>.8,"310 entrance clearance");
      const wing=Math.max(...P.map(along))-8.15,bays=Math.round(wing/5.6);
      for(let i=0;i<bays;i++)
        assert(Math.hypot(a-8.15-(i+.5)*wing/bays,east+2.48)>1.35,"310 column footing");
    }else assert(Math.hypot(s.x-door[0],s.z-door[1])<11,id);
    if(id==="5"){
      assert(Math.hypot(s.x-284.67,s.z-120.52)>1.4,"steel bin at 5");
      assert(Math.abs(s.ry-Math.PI/3)<.003,"5 follows the contour");
    }
    if(id==="5"||id==="8")assert(facadeDistance(s,id)<facadeDistance(s,id==="5"?"6":"7"),
      id+" sits across the shared corner");
    if(adjacent[id])assert(facadeDistance(s,id)+1<facadeDistance(s,adjacent[id]),
      id+" marker closer to the wrong building "+adjacent[id]);
    if(edge)assert(Math.hypot(s.x-edge[0],s.z-edge[1])>(id==="7"?1.15:.3),id+" on the terrain break");
    checks.push(s);
  }
  assert(Math.hypot(a.x-b.x,a.z-b.z)>1.5,id+" fallback needs separate space");
  assert.equal(first(id,door,100),undefined);
}
// Keep both spots clear of the raised IBK paving and the sorting row.
// The fallback near 15 must also leave room for the marker at 84.
{
  const ibk=fs.readFileSync(require.resolve("../ibk-center.js"),"utf8"),b=campus.b.find(v=>v.d==="64");
  const i=ibk.indexOf("const pts=b.p"),j=ibk.indexOf("};",ibk.indexOf("const toLocal=",i));
  assert(i>0&&j>i);
  const local=Function("b","x","z",ibk.slice(i,j+2)+"return toLocal(x,z)[1];");
  const front=+ibk.match(/,PV0=(-?[\d.]+)/)[1];
  for(const a of checks.filter(s=>s.dong==="64")){
    assert(local(b,a.x,a.z)+.6<front,"64 by the raised paving");
    assert(Math.hypot(a.x+168.597,a.z+187.095)>1.9,"64 by the sorting row");
  }
  for(const a of checks.filter(s=>s.dong==="15"))for(const b of checks.filter(s=>s.dong==="84"))
    assert(Math.hypot(a.x-b.x,a.z-b.z)>2.6,"15 and 84 share a site");
}
// The lower 80-1 parking row is built by the hospital, outside Roads.
// Use the same wall tangent and the actual paint extents from vetParkingWing.
{
  const src=fs.readFileSync(require.resolve("../zone-south.js"),"utf8");
  const loop=src.slice(src.indexOf("function* vetParkingWing(")).match(/for\(let u=.*?surveyPaving\(Tm,at,.*?;/)?.[0];
  assert(loop,"80-1 painted spaces");
  const [,a,b]=campus.b.find(t=>t.d==="80-1").p,dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
  const lines=[];
  Function("w","surveyPaving","const Tm={},at=null,TR={W:1};"+loop)(w,(_,at,l,r,d,e)=>lines.push([l,r,d,e]));
  assert(lines.length>1);
  for(const m of checks.filter(t=>t.dong==="80-1")){
    const c=Math.cos(m.ry),s=Math.sin(m.ry);
    for(const u of [-.5,.5])for(const v of [-.25,.25]){
      const x=m.x+c*u+s*v-a[0],z=m.z-s*u+c*v-a[1];
      const along=(x*dx+z*dz)/w,off=(z*dx-x*dz)/w;
      assert(off>.4&&off<lines[0][2]-.12,"80-1 plinth inside a parking bay or against the wall");
      // In wall coordinates the last bin reaches 34.354 m. The vertical
      // sign is at (35.2, 2.2) and projects 0.12 m toward the wall.
      assert(along>34.46&&along<lines.at(-1)[1],"clear the rock border and all three bins");
      assert(Math.abs(along-35.2)>.4||off<1.98,"clear the entrance sign");
    }
  }
}
// Dressing adds surfaces outside the route graph. Also check the rails,
// planters and brick path that pass nearest to the selected door nodes.
const edges={
  "58":[require("../dressing/src/z02.json").walks,"grey",163.3,-439.6],
  "97":[require("../dressing/src/z01.json").shrubs,"euonymus",19.1,-447,true],
  "133":[require("../dressing/src/z12.json").walks,"redbrick",-90.8,775.4],
  "18":[require("../dressing/src/z13.json").fences,"balr",133.9,606.8],
  "28":[require("../dressing/src/z09.json").ground,"concrete",-77.3,500.4,true],
  "49":[require("../dressing/src/z05.json").shrubs,"azalea",244,-170.5,true],
  "918":[require("../dressing/src/z15.json").walks,"redbrick",628.4,156]
};
function dressing({dong,x,z}){
  if(!edges[dong])return;
  const [rows,kind,X,Z,closed]=edges[dong];
  const row=rows.find(q=>(q.t||q.sp)===kind&&q.p[0][0]===X&&q.p[0][1]===Z);
  assert(row,dong+" registered feature");
  let inside=false;
  for(let i=closed?0:1;i<row.p.length;i++){
    const [u,v]=row.p.at(i-1),[a,b]=row.p[i],dx=a-u,dz=b-v;
    const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
    assert(Math.hypot(x-u-dx*t,z-v-dz*t)>.65+(row.w||0)/2,dong+" too close to "+kind);
    if(closed&&(v>z)!==(b>z)&&x<u+dx*(z-v)/dz)inside=!inside;
  }
  assert(!inside,dong+" in "+kind);
}
for(const s of checks)dressing(s);
// Keep normal offsets and the central library's separate entrance datum.
const G={B:[{dong:"62",inCampus:true,door:0,c:[3,0]}],NODES:[[3,10]]};
const [ordinary]=place(G,()=>true,{});
assert.deepEqual([ordinary.x,ordinary.z],[6.6,12.6]);
const marker={x:5,z:8,nx:0,nz:-1};
const [library]=place(G,()=>true,{BuildingGeometry:{libraryApron:()=>({marker})}});
assert.deepEqual([library.x,library.z],[5,8]);
// Check the drawn plinth, not just its placement transform. The steepest
// measured corner at 104-1 is 16 cm below the old foot. The 75-1 slab
// is 28 cm deep and the transform already sits 4 cm below the surface.
const shape=Function("T",src.slice(src.indexOf("const M4=new T.Matrix4()"),src.indexOf("const xf="))+
  src.slice(end,src.indexOf("const stoneIM="))+"return SGEO;")(require("../three.min.js"));
const p=shape.attributes.position;
let bottom=Infinity,rim=-Infinity;
for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))>.49){
  bottom=Math.min(bottom,p.getY(i));rim=Math.max(rim,p.getY(i));
}
assert(Math.abs(rim-.12)<1e-6,"flat ground must expose the same width and height");
assert(bottom<-.16&&bottom>-.24,"support the downhill corners without piercing the cafeteria slab");
console.log("PASS number stones",checks.length,"sites with occupied alternatives");

async function map(low){
  const before=["building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js","parking-917.js","parking-220.js","engineering-falls.js","road-survey.js","survey-data.js","survey.js","road-east-details.js","road-engineering-details.js","road-wear.js"];
  const w=await require("./_campus.cjs")({low,mountSports:true,before}),R=w.Roads,g=w.__g;
  assert(R.ready&&!R.error);
  // The visible asphalt may extend beyond isRoad at a junction. Filter
  // meshes once, then also test the full plinth against the rendered edges.
  const T=w.THREE,paving=[],ray=new T.Raycaster();
  // At 75-1 the walking deck is several metres above the path underneath.
  // Use its drawn surface, not the ground height or the top of the canopy.
  Object.assign(w,{__isMobile:low,__rpg:{started:true},dispatchEvent(){},addEventListener(){},Event,CustomEvent});
  for(const b of g.B)if(!b.mesh){b.mesh=new T.Mesh();g.scene.add(b.mesh);}
  w.WoodlandTrees.instances=()=>new T.Group();
  w._run("sign-lettering.js");
  w._run("b75.js");
  for(let i=0;i<100&&!w.B75.ready&&!w.B75.error;i++)await new Promise(resolve=>setTimeout(resolve,50));
  const deck=g.scene.getObjectByName("b75-pave");
  assert(w.B75.ready&&deck,"cafeteria entrance deck");
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{
    if(o.isMesh&&/^roads-(asphalt|sidewalk|plain)$/.test(o.name))
      paving.push([o,new T.Box3().setFromObject(o)]);
  });
  assert(paving.some(([o])=>o.name==="roads-asphalt"));
  ray.ray.direction.set(0,-1,0);
  let samples=0,lo=Infinity,hi=-Infinity;
  for(const {x,z,ry,dong} of checks){
    const c=Math.cos(ry),s=Math.sin(ry),base=R.surfaceH(x,z)-.04;
    // Include 25 cm around the plinth near traffic and the library stairs.
    const pad=(dong==="62-1"||dong==="901"||dong==="943") ? .25 : 0,reach=Math.hypot(.5+pad,.25+pad)+.01;
    const local=paving.filter(([,b])=>x>=b.min.x-reach&&x<=b.max.x+reach&&
      z>=b.min.z-reach&&z<=b.max.z+reach).map(([o])=>o);
    for(let u=-.5-pad;u<=.5+pad;u+=.125)for(let v=-.25-pad;v<=.25+pad;v+=.125){
      const X=x+c*u+s*v,Z=z-s*u+c*v,gap=base-R.surfaceH(X,Z);
      ray.ray.origin.set(X,base+1,Z);
      if(dong==="75-1"){
        const {EA,t,n,sEnt,Y1,DW}=w.B75.f751,dx=X-EA[0],dz=Z-EA[1];
        assert(Math.abs(dx*t[0]+dz*t[1]-sEnt)>3.1,"keep the entrance clear");
        assert(dx*n[0]+dz*n[1]<DW-.3,"inside the deck railing");
        const top=ray.intersectObject(deck,false)[0]?.point.y;
        assert(Math.abs(top-Y1)<.001&&Math.abs(top-base-.04)<.001,"deck under the full 75-1 plinth");
      }
      assert(!ray.intersectObjects(local,false).some(t=>Math.abs(t.point.y-base)<1),dong+" on paving");
      assert(!R.isRoad(X,Z)&&!R.isCrosswalk(X,Z)&&!R.isSidewalk(X,Z)&&
        !R.isParkingApron(X,Z)&&!g.buildingAt(X,Z,.1),dong+" occupied");
      assert(gap<=0&&gap>=-.08,dong+" unsupported at "+[X,Z,gap]);
      lo=Math.min(lo,gap);hi=Math.max(hi,gap);samples++;
    }
  }
  let hillside=0;
  for(const [id,door] of [["56",[30.2,449.2]],["104-1",[211.1,802.9]],["107-3",[403.1,847.7]],["82",[245.9,-13.1]]]){
    const {x,z,ry}=first(id,door),c=Math.cos(ry),s=Math.sin(ry),foot=R.surfaceH(x,z)-.04+bottom;
    for(let u=-.5;u<=.5;u+=.125)for(let v=-.25;v<=.25;v+=.125){
      assert(foot<=R.surfaceH(x+c*u+s*v,z-s*u+c*v),id+" above slope");
      hillside++;
    }
  }
  // The library also supplies stair heights that can be below the lawn.
  // Test both the early surface above and the fully mounted entrance here.
  w.ASSETS={ready:true,spots:{kick:[]}};
  g.GATE=g.D.poi.find(p=>p.n==="서울대정문").c;
  w.WoodlandTrees.tint=c=>c;
  w._run("facade-opening.js");
  w._run("lib-stairs.js");
  w._run("landmarks.js");
  for(let t=0;t<100&&!w.Landmarks.ready;t++)await new Promise(done=>setTimeout(done,80));
  assert(w.Landmarks.ready&&w.Landmarks.stats.steps>0,"mapped stair profiles");
  w._run("central-library.js");
  const lib=w.CentralLib;
  assert(lib.ready&&!lib.error&&lib.walkTop(90.159,382.518)!=null,"portal stairs");
  let stairs=0;
  for(const {x,z,ry} of checks.filter(s=>s.dong==="62-1")){
    const c=Math.cos(ry),s=Math.sin(ry),base=R.surfaceH(x,z)-.04;
    for(let u=-.75;u<=.75;u+=.125)for(let v=-.5;v<=.5;v+=.125){
      const X=x+c*u+s*v,Z=z-s*u+c*v;
      assert(lib.walkTop(X,Z)==null,"62-1 overlaps a library stair or landing");
      assert(Math.abs(base-R.groundHeight(X,Z))<=.08,"62-1 below the lawn");
      stairs++;
    }
  }
  // On exterior stairs a plinth can appear level while it blocks the path.
  const flights=checks.filter(s=>["5","8","28","30","40","60","109"].includes(s.dong));
  assert.equal(flights.length,14);
  for(const {x,z,ry,dong} of flights){
    const c=Math.cos(ry),s=Math.sin(ry);
    for(let i=-5;i<=5;i++)for(let j=-3;j<=3;j++){
      const X=x+c*i/8+s*j/8,Z=z-s*i/8+c*j/8;
      assert(w.Landmarks.stairFloor(X,Z)==null&&lib.walkTop(X,Z)==null,
        dong+" on the steps at "+[X,Z]);
    }
  }
  // The hall installs a separate paved forecourt. Keep the steps, the
  // lounge approach and the route along the front of the building open.
  const hall=checks.filter(q=>q.dong==="60");
  assert.equal(hall.length,2);
  const early=hall.map(q=>R.surfaceH(q.x,q.z)-.04);
  w.BuildQueue={wrap:(_,build)=>build,slices(){}};
  w.setInterval=()=>0;
  w._run("admin-hall.js");
  for(let i=0;i<100&&!w.AdminHall.ready&&!w.AdminHall.error;i++)await new Promise(done=>setTimeout(done,60));
  assert(w.AdminHall.ready&&!w.AdminHall.error,w.AdminHall.error||"hall not ready");
  const plan=w.BuildingGeometry.administration(g.BYDONG.get("60").p);
  const lounge=plan.doors.find(d=>d.id==="lounge");
  const path=g.D.r.find(r=>r.t==="footway"&&r.p.some(([x,z])=>x===-3.3&&z===221.9)&&r.p.some(([x,z])=>x===19.6&&z===200.8));
  assert(path,"front path");
  for(const [idx,{x,z,ry}] of hall.entries()){
    const c=Math.cos(ry),s=Math.sin(ry),base=R.surfaceH(x,z)-.04;
    for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
      const X=x+c*i/8+s*j/8,Z=z-s*i/8+c*j/8;
      const u=plan.uOf(X,Z),v=plan.wOf(X,Z);
      assert(u>lounge.u+lounge.half+.25&&v< -2.48&&v> -6.4,"hall entrance or steps");
      for(let k=1;k<path.p.length;k++){
        const [a,b]=path.p[k-1],dx=path.p[k][0]-a,dz=path.p[k][1]-b;
        const t=Math.max(0,Math.min(1,((X-a)*dx+(Z-b)*dz)/(dx*dx+dz*dz||1)));
        assert(Math.hypot(X-a-t*dx,Z-b-t*dz)>1.5,"hall walk");
      }
      const top=w.AdminHall.floorAt(X,Z);
      assert(top!=null&&Math.abs(top-R.surfaceH(X,Z))<.001,"hall surface");
      for(const y of [base,early[idx]])assert(y<=top&&top-y<=.08,"hall plinth spans both load orders");
    }
  }
  assert.equal(stairs,234);
  console.log("PASS portal",stairs);
  console.log("PASS hillside",hillside);
  console.log("PASS",low?"low":"high",samples,"points",lo,hi);
}
if(process.argv.includes("--map"))map(!process.argv.includes("--high"))
  .then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});

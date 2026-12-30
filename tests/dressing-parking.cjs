// node tests/dressing-parking.cjs
// Invoke the zone parking pass without WebGL. A station's x,z are also its vehicle identity.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
require("../fleet-specs.js");
const source=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const first=source.indexOf("const parkQ="),last=source.indexOf("/* ───────── 9)",first);
assert(first>0&&last>first);
const make=new Function("window","R","G","CampusCars","FleetSpawn",`
  const PH=new Map(),key=()=>0,bldDist=()=>Infinity,treeNear=()=>false;
  const strSeed=()=>0,Q={cars:170,load:300},root={},cnt=()=>{},LOW=true,sy=R.surfaceH;
  ${source.slice(first,last)}
  const near=()=>G.eye;
  return (l,x=l[0][0],z=l[0][1])=>park({l,c:"0,0",x,z});
`);
// The camera is behind the student standing near the east hospital parking bay.
// A different zone begins 10 m from the camera. Parking has a lower priority
// there unless a vehicle in this group is already within reach of the player.
{
  const R={isRoad:()=>false,isSidewalk:()=>false,isCrosswalk:()=>false,roadAt:()=>null,surfaceH:()=>59};
  const loading={hidden:false},G={buildingAt:()=>false,P:{x:178,z:-702},eye:[176.75,-691.8]};
  const win={document:{getElementById:()=>loading},FleetSpawn};
  let checked=false;
  const cars=win.CampusCars={*parked(){},place(_,rows,shadow,reach,rank){
    assert.equal(rank(),300);
    loading.hidden=true;
    const normal=rank();
    assert.equal(rows.length,2);
    assert(normal<10,"car next to player must precede the next zone");
    G.P.inside=true;assert(rank()>10);G.P.inside=false;
    win.FieldLink={view:{eye:[176.75,60,-691.8]}};
    assert(rank()>10);delete win.FieldLink;
    G.P.x+=25;assert(rank()>10,"walking away cancels the boost");
    G.P.x-=25;assert.equal(rank(),normal);
    G.P.riding=true;assert(rank()>10);G.P.riding=false;
    loading.hidden=false;checked=true;
  }};
  const run=make(win,R,G,cars,FleetSpawn);
  run([[182.5,-703.3,120,"sedan"],[171,-702.5,170,"van"]],176.75,-702.9);
  assert(checked);
}
// The survey rows at 310 leave the east aisle open. Consume the original
// sedan slot so cars later in this group retain their model and station.
{
  const placed=[],CampusCars={*parked(){},place(_,rows){placed.push(...rows);}};
  const R={roadAt:()=>null,isSidewalk:()=>false,isRoad:()=>false,isCrosswalk:()=>false,surfaceH:()=>170};
  const run=make({CampusCars,FleetSpawn},R,{buildingAt:()=>false},CampusCars,FleetSpawn);
  const row=require("../dressing/z14.json").carRows.find(r=>r[0]===280&&r[1]===14420);
  const [x,a,,b,yaw,n]=row;
  const next=[93.6,1469.3,358,"sedan"];
  run([[84,1450,yaw,"sedan"],next]);
  const control=placed.at(-1);
  assert.equal(FleetSpawn.parkedModel(control.x,control.z),"g_sedan");
  placed.length=0;
  const line=Array.from({length:n},(_,i)=>[x/10,(a+(b-a)*i/(n-1))/10,yaw,i===2?"sedan":"suv"]);
  run([...line,next]);
  assert.deepEqual(placed,[control],"310 through aisle occupied or next station changed");
  placed.length=0;
  run([[21.03,1451,0,"sedan"],[32.25,1451,90,"sedan"],[28,1480,90,"suv"]]);
  assert.equal(placed.length,3,"preserve adjacent bays and other rows");
}
// 55: the first authored sedan sits over the stone at (185.4, -43.1).
// Keep the next SUV, hatchback and sedan at their original model-hashed poses.
{
  const placed=[],CampusCars={*parked(){},place(_,rows){placed.push(...rows);}};
  const R={roadAt:()=>null,isSidewalk:()=>false,isRoad:()=>false,isCrosswalk:()=>false,surfaceH:()=>59};
  const run=make({CampusCars,FleetSpawn},R,{buildingAt:()=>false},CampusCars,FleetSpawn);
  const rows=require("../dressing/z05.json").cars.map(([x,z,a,k])=>[x/10,z/10,a,["sedan","suv","hatch"][k]]);
  const entry=rows.find(([x,z])=>x===186&&z===-41);
  assert.equal(entry[3],"sedan");
  const next=rows.filter(([x,z])=>x>=160&&z>=-160&&x<320&&z<0).filter(r=>r!==entry);
  assert(next.some(([x,z])=>x===186.5&&z===-33.5));
  next.push([210,-70,0,"sedan"]);
  run([[210,-80,0,"sedan"],...next]);
  const control=placed.splice(1);
  assert.equal(control.length,next.length);
  placed.length=0;
  run([entry,...next]);
  assert(!placed.some(c=>Math.abs(c.x-185.4)<1.2&&Math.abs(c.z+43.1)<2.8),"55 sedan covers entrance marker");
  assert.deepEqual(placed,control,"neighbouring vehicle identity or pose changed");
}
let cases=0;
function state(kind,yaw,mode="soil",single=true){
  const surface=(x,z)=>5+x*.08-z*.12;
  let reads=0;
  const R={isRoad:()=>false,isSidewalk:()=>false,isCrosswalk:()=>mode==="cross",roadAt:()=>null,
    blocked:(x,z,r)=>mode==="asphalt"||mode==="edge"&&r>0,isParkingApron:()=>mode==="paint",
    groundHeight:surface,vehH:(x,z)=>{reads++;return surface(x,z)+(mode==="deck"?2:.05);}};
  const placed=[];
  const cars={*parked(){},place(_,items,shadow,reach,rank){
    assert.equal(reach,170);
    assert.equal(rank(),300,"keep parking out of the initial loading wait");
    loading.hidden=true;
    assert.equal(rank(),5,"rank by the nearby parking group before the next district");
    G.eye=[x+6,z+8];assert.equal(rank(),10,"follow the active camera");
    placed.push(...items);
  }};
  const x=-70.3,z=5.1,G={buildingAt:()=>false,eye:[x+3,z+4]};
  const loading={hidden:false},document={getElementById:id=>id==="loading"?loading:null};
  const build=make({CampusCars:cars,FleetSpawn,document},R,G,cars,FleetSpawn);
  const rows=[[x,z,yaw,kind]];
  if(!single)rows.push([x+.18,z+.2,yaw,kind]);
  build(rows);
  if(mode==="cross"){assert.equal(placed.length,0);return;}
  assert.equal(placed.length,1);
  const p=placed[0],still=kind==="bus"?"coach":kind==="bigbus"?"liner":undefined;
  assert.equal(p.still,still);
  const id=({sedan:"g_large",suv:"g_suv",van:"g_van",truck:"g_truck",hatch:"g_hatch",compact:"g_kei"})[kind];
  let ax=x,az=z;
  if(!still)for(let i=0;i<81;i++){
    const a=x+((i%9)-4)*.1,b=z+(Math.floor(i/9)-4)*.1;
    if(FleetSpawn.parkedModel(a,b)===id){ax=a;az=b;break;}
  }
  assert.equal(p.x,ax);assert.equal(p.z,az);
  assert.equal(p.ry,Math.PI-yaw*Math.PI/180);
  const lift=mode==="asphalt"||mode==="paint" ? .05:mode==="deck"?2:mode==="edge" ? .025:0;
  const sx=Math.sin(p.ry),cz=Math.cos(p.ry);
  for(const u of [-.78,.78])for(const d of [-1.3,1.5]){
    const h=p.y-d*Math.sin(p.rx)+u*Math.cos(p.rx)*Math.sin(p.rz);
    const target=surface(ax+u*cz+d*sx,az-u*sx+d*cz)+lift;
    assert(Math.abs(h-target-.02)<.006,kind+" "+mode+" "+yaw+" gap "+(h-target));
  }
  assert.equal(reads,4,"sample the axles once during placement");
  cases++;
}
for(const kind of ["sedan","suv","compact","hatch","van","truck","bus","bigbus"])
 for(const mode of ["soil","paint","asphalt","edge","deck"])
  for(const yaw of [0,40,90,152,253,330])state(kind,yaw,mode);
state("sedan",13,"cross");
state("compact",11,"soil",false);
console.log("PASS",cases,"parked poses, original station and model selection, crossing and duplicate guards");

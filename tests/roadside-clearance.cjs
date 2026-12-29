// node tests/roadside-clearance.cjs
// Check the shipped placements against the surveyed roads, including
// asphalt outside the one-metre mask. Do not reject lane markers or gates.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),zlib=require("node:zlib");
const read=f=>require("../dressing/"+f+".json");
const kits=new Map();
function box(f,id){
  if(!kits.has(f)){
    const bytes=zlib.gunzipSync(fs.readFileSync(require.resolve("../kit/"+f+".kit.gz")));
    kits.set(f,JSON.parse(bytes.toString("utf8",8,8+bytes.readUInt32LE(4))).parts);
  }
  return kits.get(f).find(v=>v.id===id).box;
}
(async()=>{
  const w=await require("./_campus.cjs")({low:!process.argv.includes("high")}),R=w.Roads;
  assert.ok(R.ready,"road build did not finish");
  const list=[],errors=[];
  // The 955 steps end at the centre of service road 940 between the
  // residence halls. Check the coarse handrail shown before the kit loads.
  {
    const src=fs.readFileSync(require.resolve("../real-details.js"),"utf8");
    const start=src.indexOf("const STEP_LIFT="),end=src.indexOf("// 2-3b)",start);
    assert(start>=0&&end>start);
    const stair=w._D.r[955];
    assert.equal(stair.t,"steps");
    assert.ok(stair.p.some(p=>R.isRoad(...p)),"the mapped end reaches the road");
    const D={bounds:w._D.bounds,r:{entries:()=>[[955,stair]]}};
    const run=Function("window","D","R","LOW","rails",`
      const [X0,Z0,X1,Z1]=D.bounds,bAt=window.__g.buildingAt;
      const C={},CNT={},chunk=()=>({rails}),gH=R.groundHeight;
      const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
      function* place(name,steps){yield* steps();}
      const box=(_,x,y,z,w,h,d,ry=0,rx=0)=>({x,z,w,d,ry,rx});
      return function*(){${src.slice(start,end)}};
    `);
    for(const low of [true,false]){
      const rails=[];
      for(const _ of run(w,D,R,low,rails)()){}
      // The upper end on 848 used to overlap the last regular support in
      // both quality modes. On some flights the short span doubled back.
      const ridge=[],side={bounds:w._D.bounds,r:{entries:()=>[[848,w._D.r[848]]]}};
      for(const _ of run(w,side,R,low,ridge)()){}
      const spans=ridge.filter(p=>p.w===.055);
      assert(spans.length>=20,"the long set of stairs still has handrails");
      for(const p of spans)assert(p.d*Math.cos(p.rx)>=.18-1e-8,"reversed or doubled stair posts on 848");
      // A post can stand on rendered asphalt even in a clear 1 m cell.
      // Use the same triangle tests as other fixtures for both ends.
      for(const wi of low?[955,556]:[955,556,368]){
        const row=wi===955?rails:[];
        if(wi!==955)for(const _ of run(w,{bounds:D.bounds,r:{entries:()=>[[wi,w._D.r[wi]]]}},R,low,row)()){}
        const posts=row.filter(p=>p.w===.05);
        assert(posts.length>=2,"retain stair rail "+wi);
        for(const {x,z} of [posts[0],posts.at(-1)]){
          const points=[[x,z]];
          for(const dx of [-.025,.025])for(const dz of [-.025,.025])points.push([x+dx,z+dz]);
          list.push({key:"stair rail "+wi+" "+x+","+z,x,z,points,rail:true});
        }
      }
      const posts=rails.filter(p=>p.w===.05);
      assert(posts.length>=7,"retain the handrail along the stairs");
      const [[bx,bz],[ax,az]]=stair.p,L=Math.hypot(bx-ax,bz-az);
      for(const p of posts){
        const s=((p.x-ax)*(bx-ax)+(p.z-az)*(bz-az))/L;
        assert(s>6,"keep the concrete walking strip outside 900 clear");
      }
      assert.equal(rails.length,2*posts.length-1,"connect all retained posts");
      for(const p of rails){
        const length=p.d*Math.cos(p.rx),n=Math.ceil(length*10);
        for(let i=0;i<=n;i++){
          const t=(i/n-.5)*length;
          assert(!R.isRoad(p.x+t*Math.sin(p.ry),p.z+t*Math.cos(p.ry)),"handrail in service road 940");
        }
      }
    }
  }
  // The concrete strip outside building 28 follows a service road and
  // ends at the side of the stairway. Neither surface is a driveway.
  {
    const hit=q=>q.t==="concrete"&&q.p.some(([x,z])=>x===-64.5&&z===497.2);
    const raw=read("src/z09").ground.find(hit);
    assert(raw,"retain the forecourt at 28");
    const i=read("src/z09").ground.findIndex(hit),[kind,deltas]=read("z09").ground[i];
    let px=0,pz=0;
    const path=[];
    for(let j=0;j<deltas.length;j+=2)path.push([(px+=deltas[j])/10,(pz+=deltas[j+1])/10]);
    assert.equal(kind,6);assert.deepEqual(path,raw.p);
    const stair=w._D.r[298],[[ax,az],[bx,bz]]=stair.p;
    assert.equal(stair.t,"steps");
    const width=w.CampusWalkways.width(stair,298),len=Math.hypot(bx-ax,bz-az);
    const u=(bx-ax)/len,v=(bz-az)/len;
    let area=0;
    for(let j=0;j<path.length;j++){
      const [x,z]=path[j],[a,b]=path[(j+1)%path.length];
      const n=Math.ceil(Math.hypot(a-x,b-z)*10);
      area+=x*b-z*a;
      for(let k=0;k<n;k++){
        const X=x+(a-x)*k/n,Z=z+(b-z)*k/n;
        const t=(X-ax)*u+(Z-az)*v,s=(Z-az)*u-(X-ax)*v;
        assert(t<0||t>len||Math.abs(s)>width/2,"concrete over a stair tread");
        assert(!R.isRoad(X,Z)&&!R.isCrosswalk(X,Z),"concrete over traffic");
        const r=R.roadAt(X,Z);
        assert(!r||r.dist>r.half,"concrete over the edge of the road");
      }
    }
    assert(Math.abs(area)/2>100,"keep the apron between the stairs and the east entrance");
  }
  function check(zone,family,id,count){
    const rows=read(zone).kit[family][id],src=read("src/"+zone).kit.filter(r=>r[0]===id);
    assert.equal(rows.length,count,zone+" "+id);
    assert.deepEqual(rows.map(a=>a.slice(0,3)),src.map(([,x,z,yaw])=>[Math.round(x*10),Math.round(z*10),yaw]));
    const b=box(family,id);
    // Check the lamp plinth or board post base, excluding the overhead arms.
    const foot={"light-cross":.21,"lamp-bell":.25,"lamp-globe2":.25,"lamp-disc":.17,"lamp-6m":.18,"board-mid":.12}[id];
    for(const [X,Z,deg,percent] of rows){
      const x=X/10,z=Z/10,a=Math.PI-deg*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
      const key=zone+" "+id+" "+x+","+z;
      if(R.isRoad(x,z)||R.isCrosswalk(x,z)||w.__g.buildingAt(x,z,.2))errors.push(key+" blocked");
      // The granite seat stretches along X only. Its recessed plinth
      // reaches the ground, so the top of a ramp matters even off the road.
      const seat=id==="bench-stone"||id==="bench-back"||id==="plinth",scale=(percent||100)/100;
      const width=(foot||b[3])*scale,depth=(foot||b[5])*(id==="bench-stone"?1:scale),points=[];
      // Both edges and centre, along the full width of the part.
      const left=(foot?-foot:b[0])*scale,back=(foot?-foot:b[2])*(id==="bench-stone"?1:scale);
      for(let i=0;i<=Math.ceil((width-left)*8);i++){
        const u=Math.min(width,left+i/8);
        for(const v of [back,0,depth])points.push([x+u*c+v*s,z-u*s+v*c]);
      }
      if((seat||foot)&&points.some(([a,b])=>R.isCrosswalk(a,b)))errors.push(key+" across landing");
      list.push({key,x,z,points,seat,floor:R.groundHeight(x,z)});
    }
    return rows;
  }
  check("z04","street-more","light-cross",4);
  check("z05","street-more","lamp-bell",1);
  check("z08","street-more","lamp-globe2",1);
  // The granite pairs flank the paths near 12 and 13. Check their 25 cm
  // bases, including the high-detail terrain at the north end of the steps.
  const granite=check("z08","street","bollard-granite",4);
  for(const [X,Z] of granite){
    const x=X/10,z=Z/10,y=R.surfaceH(x,z);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,u=x+.125*Math.cos(a),v=z+.125*Math.sin(a);
      if(R.isRoad(u,v)||R.isSidewalk(u,v)||R.isParkingApron(u,v)||R.isCrosswalk(u,v)){errors.push("granite on pavement "+x+","+z);break;}
      if(Math.abs(y-R.groundHeight(u,v))>.030){errors.push("granite slope "+x+","+z);break;}
    }
  }
  for(const i of [0,2]){
    const [a,b]=granite[i],[c,d]=granite[i+1];
    assert(Math.hypot(a-c,b-d)/10-.25>1,"keep the path open between the posts");
  }
  // The direction sign belongs on the small island between the two lanes.
  check("z11","street-more","guide-blue",1);
  // The one-metre road mask misses the edge of winding traffic islands.
  // Check the surveyed line with its width before the renderer trims it.
  function checkLine(P,key,half){
    for(let i=1;i<P.length;i++){
      const [x,z]=P[i-1],dx=P[i][0]-x,dz=P[i][1]-z,L=Math.hypot(dx,dz);
      assert(L>.01,key+" length");
      // Stay inside the 4 m broad phase used in the triangle loop below.
      const n=Math.ceil(L/6);
      for(let k=0;k<n;k++){
        const points=[],steps=Math.ceil(L/n*12),t=(k+.5)/n;
        for(let j=0;j<=steps;j++){
          const u=(k+j/steps)/n,X=x+u*dx,Z=z+u*dz;
          for(const d of [-half,0,half])points.push([X-d*dz/L,Z+d*dx/L]);
        }
        if(points.some(([a,b])=>w.__g.buildingAt(a,b,0)))errors.push(key+" in building");
        list.push({key,x:x+t*dx,z:z+t*dz,points});
      }
    }
  }
  function barrier(zone,group,material,half,count,inArea){
    const src=read("src/"+zone)[group],packed=read(zone)[group];
    let seen=0;
    for(const [j,line] of src.entries()){
      if(line.t!==material||!line.p.some(([x,z])=>inArea(x,z)))continue;
      seen++;
      const key=zone+" "+material+" "+j,f=packed[j][2],P=[];
      for(let i=0,x=0,z=0;i<f.length;i+=2)P.push([(x+=f[i])/10,(z+=f[i+1])/10]);
      assert.deepEqual(P,line.p,key+" survey");
      checkLine(P,key,half);
    }
    assert.equal(seen,count,zone+" "+material+" missing");
  }
  barrier("z09","walls","gyeonchi",.21,12,(x,z)=>x>114&&x<143&&z>441&&z<510);
  const join=read("src/z09").walls.filter(v=>v.t==="gyeonchi").at(-1).p.at(-1);
  assert(read("src/z11").walls.some(v=>v.t==="gyeonchi"&&v.p[0].every((x,i)=>x===join[i])),"lost divider joint");
  barrier("z11","walls","gyeonchi",.21,5,(x,z)=>x>103&&x<116&&z>508&&z<538);
  barrier("z09","fences","bal",.06,1,(x,z)=>x>196&&x<205&&z>349&&z<356);
  function planting(zone,x,z,closed=false){
    const row=read(zone).shrubs.find(q=>q[3][0]===Math.round(10*x)&&q[3][1]===Math.round(10*z));
    const src=read("src/"+zone).shrubs.find(q=>q.p[0][0]===x&&q.p[0][1]===z);
    const key=zone+" planting at "+x+","+z;
    assert(row?.[4]&&src?.bed,key+" missing bed");
    const f=row[4],bed=[];
    for(let i=0,X=0,Z=0;i<f.length;i+=2)bed.push([(X+=f[i])/10,(Z+=f[i+1])/10]);
    assert.deepEqual(bed,src.bed,key+" survey");
    if(closed){assert.equal(bed.length,0,key+" must stay empty");return;}
    assert(bed.length>2,key);
    checkLine([...bed,bed[0]],key,.10);
    return bed;
  }
  assert.deepEqual(planting("z09",142.5,440.7),planting("z09",145,441.6),"divider beds must agree");
  planting("z11",115,510,true);
  planting("z13",283,620,true);
  planting("z12",-60.8,1050);
  planting("z14",66,1328.5);
  planting("z07",75.5,414);
  const east310=read("src/z14");
  const strip=p=>p.some(([x,z])=>x>30&&x<44&&z>1430&&z<1482);
  for(const group of [east310.ground.filter(o=>o.t==="soil"),east310.groves]){
    const {p}=group.find(o=>strip(o.p));
    checkLine([...p,p[0]],"310 eastern strip",.25);
  }
  checkLine(east310.trees.filter(([sp,x,z])=>sp==="cherry"&&x>29&&x<44&&z>=1446&&z<=1470).map(t=>t.slice(1,3)),"310 row",.40);
  check("z12","street-more","lamp-disc",5);
  // The vent lid and both canopy feet at dorm 924 must stay clear of
  // the service lane, even if their centre is already off the asphalt.
  const [[rx,rz]]=check("z16","yard-ride","rack-roof",1);
  const [,vx,vz,yaw]=read("src/z16").props.find(p=>p[0]==="vent");
  assert(read("z16").props.some(([id,x,z,a])=>id===5&&x===Math.round(vx*10)&&z===Math.round(vz*10)&&a===yaw));
  const a=yaw*Math.PI/180,dx=.95*Math.cos(a),dz=.95*Math.sin(a);
  checkLine([[vx-dx,vz-dz],[vx+dx,vz+dz]],"924 vent",.75);
  if(Math.hypot(rx/10-vx,rz/10-vz)<3.3)errors.push("924 vent blocks canopy");
  for(const [x,z] of [[rx/10,rz/10],[vx,vz]]){
    if(w.__g.buildingAt(x,z,1.9)||R.blocked(x,z,.35))errors.push("924 fixture on road or building");
    if(Math.hypot(x-727.5,z+165)>5)errors.push("924 fixture left the forecourt");
  }

  check("z13","street-more","lamp-bell",4);
  // The surveyed road mask does not include the parallel bays at 138.
  // Sample the physical fixtures and both tree trunks against the rendered lot.
  check("z13","street","lamp-6m",2);
  check("z13","street","bollard-steel",1);
  check("z13","street-util","hydrant",1);
  check("z13","facade","ac-2fan",1);
  barrier("z13","fences","timber",.10,1,(x,z)=>x>320&&x<336&&z>650&&z<664);
  const north138=read("src/z13").trees.filter(([t,x,z])=>
    t==="maple"&&x>322&&x<331&&z>648&&z<662||t==="zelkova"&&x>316&&x<321&&z>669&&z<675);
  assert.equal(north138.length,2);
  for(const [t,x,z] of north138){
    const row=read("z13").seenTrees[t];
    let X=0,Z=0,found=false;
    for(let i=0;i<row.length;i+=3){
      X+=row[i];Z+=row[i+1];
      if(X/10===x&&Z/10===z)found=true;
    }
    assert(found,t+" at 138 missing from packed survey");
    checkLine([[x-.32,z],[x+.32,z]],"138 "+t,.32);
  }
  check("z05","yard-green","plinth",2);
  check("z07","yard-green","plinth",2);
  check("z10","yard","bench-back",3);
  check("z07","yard","bench-stone",2);
  check("z10","yard","bench-stone",6);
  check("z13","street","sign-dong",2);
  check("z13","rail","edge-rock",6);
  check("z14","street-more","lamp-globe4",3);
  check("z14","street-stop","stop-timber",1);
  // Two one-way roads at 903. The gap between the surfaces is narrower
  // than the lamp base even where the one-metre mask shows open ground.
  check("z15","street","lamp-6m",2);
  check("z15","yard","board-mid",1);
  check("z09","street-more","board-long",1);
  // The first scooter of a row can sit on asphalt even when its centre is clear.
  // Use the game's spacing and jitter for each pair of wheels.
  const yard=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
  let parked=0;
  const row=new Function("kick","const {sin,cos,min,floor}=Math;"+
    yard.slice(yard.indexOf("const hash="),yard.indexOf("const H="))+
    "return ({"+yard.slice(yard.indexOf("  kicks("),yard.indexOf("  motos("))+"}).kicks;"
  )((x,z,a)=>{
    const points=[[x,z]];
    for(const f of [-.43,.43])for(const w of [-.04,.04]){
      points.push([x+f*Math.sin(a)+w*Math.cos(a),z+f*Math.cos(a)-w*Math.sin(a)]);
    }
    list.push({key:"parking scooter "+x+","+z,x,z,points});
    parked++;
  });
  const extra=JSON.parse(fs.readFileSync(require.resolve("../kit/yard-spots.json"),"utf8"));
  for(const [name,x,z,a,o] of extra.items)if(name==="kicks")row(x,z,a*Math.PI/180,o);
  assert.ok(parked>=3,"parked scooter group missing");
  const posts=check("z14","street-more","banner-post",3),spans=check("z14","street-more","banner-span",2);
  for(const [i,[x,z]] of spans.entries()){
    const [a,b]=posts.slice(i,i+2);
    if(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-68)>.15||x*2!==a[0]+b[0]||z*2!==a[1]+b[1])
      errors.push("banner "+i+" not centred between 6.8 m supports");
  }
  // Feed the shipped tables to the game's placement loop. Only intercept
  // the final batch insert, so the chosen ground and sign offsets are real.
  const script=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
  const fixtures=[],bins=new Map(),cell=(x,z)=>x*4096+z,scale=8;
  // Read the footing caps from the actual packed solids in the local frame
  // of the board or seat. The support points include each load-bearing edge.
  const Bag=new Function("_c",script.slice(script.indexOf("const SC="),script.indexOf("const frame="))+";return Bag;")(new w.THREE.Color());
  const pads=new Map();
  function addSolid(x,z,bag){pads.set(x+","+z,bag.pack());}
  function padTop({p,n},id,x,z,yaw){
    const long=id==="board-long";
    const c=Math.cos(yaw),s=Math.sin(yaw),tops=long?[[],[],[]]:[[],[]];
    const [leg,half,z0,z1]=long?[2.39,.085,-.085,.085]:id==="bench-back"?[.65,.036,-.295,.291]:id==="board-big"?[1,.03,-.50,.42]:[.70,.08,-.08,.08];
    const top=Math.max(...p.filter((_,i)=>i%3===1)),bottom=Math.min(...p.filter((_,i)=>i%3===1));
    for(let i=0;i<p.length;i+=3)if(n[i+1]>100){
      const X=p[i],Z=p[i+2],u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c;
      const centre=long&&Math.abs(u)<1;
      tops[centre?2:+(u>0)].push([centre?u:Math.abs(u)-leg,v]);
      assert.equal(p[i+1],top);
      const ground=R.groundHeight(X,Z);
      assert(ground>bottom&&top>=ground-.001&&top-ground<(long ? .60 : .19),id+" unsupported foot at "+X+","+Z);
      assert(!R.isRoad(X,Z)&&!R.isSidewalk(X,Z)&&!R.isParkingApron(X,Z)&&!R.isCrosswalk(X,Z)&&!w.__g.buildingAt(X,Z,.1));
    }
    for(const side of tops){
      assert.equal(side.length,4);
      const U=side.map(q=>q[0]),V=side.map(q=>q[1]);
      assert(Math.min(...U)<-half&&Math.max(...U)>half&&Math.min(...V)<z0&&Math.max(...V)>z1,id+" short cap");
    }
    return top;
  }
  const batch={put(id,x,y,z,o){
    const plate=/^sign-(back|nopark|noentry)$/.test(id);
    assert.equal(!!o.wall,plate,id+" plate");
    const base=y-(plate?2.25:id==="gate-arm" ? .92 : 0);
    const v={id,x,z,base,floor:R.groundHeight(x,z)};
    const supports=pads.get(x+","+z);
    if(supports){
      const top=padTop(supports,id,x,z,o.yaw);
      assert(Math.abs(base-top)<.0001,id+" detached from the caps");
      v.floor=Math.max(v.floor,top);
    }else if(id==="sign-bldg"){
      // Both 16 cm footplates need support, including the actual yaw jitter.
      const c=Math.cos(o.yaw),s=Math.sin(o.yaw),k=o.s||1;
      let gap=0,blocked=false;
      for(const side of [-.7,.7])for(const dx of [-.08,0,.08])for(const dz of [-.08,0,.08]){
        const u=side+dx,X=x+k*(u*c+dz*s),Z=z+k*(-u*s+dz*c);
        gap=Math.max(gap,Math.abs(base-R.groundHeight(X,Z)));
        if(R.isRoad(X,Z)||R.isSidewalk(X,Z)||R.isCrosswalk(X,Z)||R.isParkingApron(X,Z)||w.__g.buildingAt(X,Z,.08))blocked=true;
      }
      if(blocked||!(gap<.03))errors.push(id+" "+x+","+z+" footing "+gap.toFixed(3)+" blocked "+blocked);
    }
    if(id==="board-long"){
      assert(supports,"the three posts need support between the two service roads");
      const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
      // The eave and both ends follow the small yaw variation of the actual model.
      const points=[];
      for(let i=-25;i<=25;i++)for(const v of [-.391,0,.370]){
        const u=2.502*i/25,X=x+c*u+s*v,Z=z-s*u+c*v;
        assert(!R.isRoad(X,Z)&&!R.isSidewalk(X,Z)&&!R.isCrosswalk(X,Z)&&!R.isParkingApron(X,Z)&&!w.__g.buildingAt(X,Z,.25));
        points.push([X,Z]);
      }
      list.push({key:"z09 board eave",x,z,points,eave:true});
    }
    if(id==="stop-timber"){
      // The foundation extends from -0.43 to +0.03. Include the small yaw
      // variation the game adds and check the whole floor, not the wider roof.
      const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
      let lo=Infinity,hi=-Infinity;
      for(let i=-24;i<=24;i++)for(let j=-10;j<=10;j++){
        const u=2.55*i/24,v=1.025*j/10,X=x+c*u+s*v,Z=z-s*u+c*v;
        const h=R.groundHeight(X,Z)-base;
        lo=Math.min(lo,h);hi=Math.max(hi,h);
        assert(!R.isRoad(X,Z)&&!R.isSidewalk(X,Z)&&!w.__g.buildingAt(X,Z,0));
      }
      console.log("301 shelter ground range (mm)",Math.round(lo*1000),Math.round(hi*1000));
      if(!(lo>-.16&&hi<.03))errors.push("301 shelter floor exposed or buried");
    }
    // Raised crossings stand on a separate deck above the asphalt.
    const drive=R.vehH(x,z);
    if(drive>v.floor+.08)v.floor=drive;
    const key=cell(Math.floor(x/scale),Math.floor(z/scale));
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(v);
    fixtures.push(v);
  }};
  const place=new Function("R","Kit","sy","Bag","addSolid",
    "const KP=[],gen=0,cnt=()=>{};"+
    script.slice(script.indexOf("function* place("),script.indexOf("\n",script.indexOf("const PLATE=")))+
    "\nreturn place;")(R,{batch:()=>batch},R.surfaceH,Bag,addSolid);
  for(const zone of read("index").zones){
    const data=read(zone.id),src=read("src/"+zone.id);
    for(const [family,group] of Object.entries(data.kit||{})){
      for(const [id,list] of Object.entries(group)){
        const checked=zone.id==="z09"&&id==="board-long"||zone.id==="z14"&&id==="stop-timber"||zone.id==="z12"&&id==="bollard-steel"||zone.id==="z15"&&(id==="board-mid"||id==="lamp-6m")||/^(delineator|guard-bear|trench-1m|plinth|gate-box|gate-arm|sign-post|sign-back|sign-nopark|sign-noentry|lamp-bell|guide-big|lamp-twin|mirror|chevron)$/.test(id);
        const rows=checked?list:list.filter(([X,Z,,,,foot])=>foot||
          id==="sign-bldg"&&(zone.id==="z07"&&Z>1550&&Z<1800||zone.id==="z08"&&Z>2950&&Z<3150));
        if(!rows.length)continue;
        for(const [X,Z,,,,foot] of rows){
          const raw=src.kit.find(r=>r[0]===id&&Math.round(10*r[1])===X&&Math.round(10*r[2])===Z);
          assert.ok(raw,zone.id+" "+id+" source");
          assert.equal(foot,raw[4]?.foot,zone.id+" "+id+" contact");
        }
        const f={idx:new Map([[id,0]]),parts:[{box:box(family,id)}]};
        for(const _ of place(family,f,{[id]:rows},0)){}
      }
    }
  }
  assert.equal(fixtures.filter(o=>o.id==="stop-timber").length,1);
  assert.equal(fixtures.filter(o=>o.id==="sign-bldg").length,4);
  assert.equal(fixtures.filter(o=>o.id==="board-long").length,1);
  assert.equal(pads.size,5,"sloped footings");
  const verge=fixtures.filter(o=>o.z>100&&o.z<115&&o.x>600&&o.x<615&&(o.id==="board-mid"||o.id==="lamp-6m"));
  assert.equal(verge.length,2);
  assert(Math.abs(Math.hypot(verge[0].x-verge[1].x,verge[0].z-verge[1].z)-Math.hypot(.6,1.3))<1e-6);
  const posts39=fixtures.filter(o=>o.id==="bollard-steel"&&o.x>=70&&o.x<=73&&o.z>745&&o.z<747);
  assert.equal(posts39.length,4,"walkway at building 39");
  assert.ok(fixtures.length>830,"missing road posts");
  let triangles=0;
  R._dbg.root.traverse(m=>{
    const walk=m.name==="roads-sidewalk";
    if(!m.isMesh||(!walk&&m.name!=="roads-asphalt"))return;
    const g=m.geometry,p=g.attributes.position,idx=g.index?.array;
    for(let k=0;k<(idx?.length??p.count);k+=3){
      const a=idx?idx[k]:k,b=idx?idx[k+1]:k+1,c=idx?idx[k+2]:k+2;
      const x=p.getX(a),z=p.getZ(a),u=p.getX(b)-x,v=p.getZ(b)-z,U=p.getX(c)-x,V=p.getZ(c)-z;
      const det=u*V-v*U;
      if(Math.abs(det)<1e-9)continue;
      if(!walk)triangles++;
      const lx=x+Math.min(0,u,U)-4,hx=x+Math.max(0,u,U)+4,lz=z+Math.min(0,v,V)-4,hz=z+Math.max(0,v,V)+4;
      for(let i=Math.floor((lx+4)/scale);i<=Math.floor((hx-4)/scale);i++){
        for(let j=Math.floor((lz+4)/scale);j<=Math.floor((hz-4)/scale);j++){
          const near=bins.get(cell(i,j));
          if(!near)continue;
          for(const o of near){
            const s=((o.x-x)*V-(o.z-z)*U)/det,t=((o.z-z)*u-(o.x-x)*v)/det;
            if(s>=0&&t>=0&&s+t<=1)o.floor=Math.max(o.floor,(1-s-t)*p.getY(a)+s*p.getY(b)+t*p.getY(c));
          }
        }
      }
      for(const o of list){
        if((o.hit&&!walk)||o.x<lx||o.x>hx||o.z<lz||o.z>hz)continue;
        if(walk&&!o.eave&&!o.rail){
          if(!o.seat)continue;
          const s=((o.x-x)*V-(o.z-z)*U)/det,t=((o.z-z)*u-(o.x-x)*v)/det;
          if(s>=0&&t>=0&&s+t<=1)o.floor=Math.max(o.floor,(1-s-t)*p.getY(a)+s*p.getY(b)+t*p.getY(c));
          continue;
        }
        for(const [X,Z] of o.points){
          const s=((X-x)*V-(Z-z)*U)/det,t=((Z-z)*u-(X-x)*v)/det;
          if(s>=0&&t>=0&&s+t<=1){o.hit=true;errors.push(o.key+(walk?" on sidewalk":" on asphalt"));break;}
        }
      }
    }
  });
  for(const o of list)if(o.seat){
    const gap=R.surfaceH(o.x,o.z)-o.floor;
    if(!Number.isFinite(gap)||Math.abs(gap)>.04)errors.push(o.key+" base offset "+gap.toFixed(3));
  }
  const ramps=new Set(["guard-bear -261.6,-503.6","plinth -171.5,473","plinth -171.1,475","plinth -170.7,477.1"]);
  for(const o of fixtures){
    const diff=o.base-o.floor;
    if(posts39.includes(o)&&Math.abs(diff)>.018)errors.push(o.id+" 39 ground gap "+diff.toFixed(3));
    if(verge.includes(o)&&Math.abs(diff)>.018)errors.push(o.id+" 903 ground gap "+diff.toFixed(3));
    const ramp=ramps.delete(o.id+" "+o.x+","+o.z);
    if(!Number.isFinite(diff)||Math.abs(diff)>(ramp ? .01 : .08))
      errors.push(o.id+" "+o.x+","+o.z+" support "+diff.toFixed(3));
  }
  assert.equal(ramps.size,0,"lost lowered kerb fixtures");
  assert.ok(triangles>0,"asphalt missing");
  assert.ok(!errors.length,errors.join("\n"));
  console.log("PASS",list.length,"placements,",fixtures.length,"fixture bases,",triangles,"asphalt triangles");
})().catch(e=>{console.error(e);process.exitCode=1;});

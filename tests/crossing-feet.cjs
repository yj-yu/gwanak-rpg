// node tests/crossing-feet.cjs [high]
// Measure the final rendered sidewalk, including the slope beside each zebra.
// Run with --print after editing the map to regenerate the centimetre table.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("  /* ── 2. 횡단보도"),end=src.indexOf("  for(const [x,z] of R.libraryArrivalBollards",start);
assert(start>0&&end>start);
const run=Function("R","G","bollard",
  "const CW=R.crossings(),shut=()=>false,busy=()=>false,mark=()=>{},cnt=()=>{},sign=()=>{},surf=R.surfaceH;"+
  "return (function*(){"+src.slice(start,end)+"})();");
const key=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);
async function measure(low){
  const before=["building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js","parking-917.js","parking-220.js","engineering-falls.js","road-survey.js","survey-data.js","survey.js","road-east-details.js","road-engineering-details.js","road-wear.js"];
  const w=await require("./_campus.cjs")({low,mountSports:true,before}),R=w.Roads;
  assert(R.ready&&!R.error);
  const records=[],cells=new Map();
  function add(x,y,z){
    const p={x,y,z,ground:R.groundHeight(x,z),base:R.surfaceH(x,z),deck:-Infinity,signal:false};
    const k=key(x,z);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(p);records.push(p);return p;
  }
  for(const step of run(R,w.__g,add)){}
  const posts=records.slice();
  // Check the full base at the tight bends, including the two near the main gate.
  const corners=[
    [-161.05,165.19],
    [-195.21,-302.04],
    [-137.25,-396.23],
    [226.59,907.73],
    [81.7,-451.37],
    [-854.27,-952.58],
    [-844.59,-953.31],
    [-1003.34,-960.61],
    [353.04,-411.96],
    [192.65,-462.08],
    [369.1,658.4],
    [227.26,899.82],
    [610.03,-508.63],
    [-92.92,-428.21],
    [-404.88,-743],
    [-408.67,-733.75],
    [-422.02,-727.74],
    [-572.09,-851.55],
    [-568.91,-861.3],
    [-550.41,-882.2],
    [-553.79,-872.6],
    [-840.53,-954.28],
    [-846.56,-985.54],
    [-843.44,-976.66],
    [-1003.76,-970.35],
    [-146.21,-617.68],
    [-137.54,-606.92],
    [-128.37,-586.26],
    [-138.19,-594.99]
  ];
  const verges=[[-1001.86,-931.93],[100.3,1517.9],[-154.49,-76.51],[266.71,829.44],[361.22,661.77],
    [-191.16,-292.89],[-125.64,613.89],[223.4,904.7],[100.47,1277.18],
    [-909.55,-984.44],[-844.93,-948.82],[-604.83,-877.85],[-599.31,-873.01],
    [-544.53,-796],[-498.03,-843.42],[-493.82,-838.96],[553.36,-21.73],
    [166.3,-438.79],[-155.31,-85.27],[-137.95,20.73],[-95.44,-431.96],
    [628.9,-175.91],[629.57,-182.66],[-96.73,201.75],[-149.67,493.16],
    [-166.56,407.51],[-188.72,417.4],[-187.29,424.87],[-89.87,755.89]
  ];
  for(const p of posts){
    p.verge=verges.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<.02);
    if(!p.verge&&!corners.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<.02))continue;
    p.rim=[];
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8;
      p.rim.push(add(p.x+.13*Math.cos(a),p.y,p.z+.13*Math.sin(a)));
    }
  }
  // At the crossing by 153, the smaller of the two guides sits next to
  // the raised walk. Check its whole concrete base, including a 4 cm margin.
  const near=(x,z)=>Math.hypot(x-83.4,z+451.4)<1;
  const signs=require("../dressing/z01.json").kit["street-more"]["guide-blue"];
  const src=require("../dressing/src/z01.json").kit.filter(([id])=>id==="guide-blue");
  assert.equal(signs.length,3);
  assert.deepEqual(signs.map(([x,z,a,s,,foot])=>[x,z,a,s,foot]),
    src.map(([,x,z,a,o])=>[Math.round(10*x),Math.round(10*z),a,Math.round(100*o.s),o.foot]));
  const [X,Z,deg,s,,foot]=signs.find(([x,z])=>near(x/10,z/10));
  const x=X/10,z=Z/10,k=s/100,y=foot?R.fixtureH(x,z,foot):R.surfaceH(x,z);
  const angle=Math.PI-deg*Math.PI/180+((Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1)-.5)*.03;
  const guide=[],margin=[];
  for(const pad of [0,.04])for(let i=-10;i<=10;i++)for(let j=-3;j<=3;j++){
    const u=i*(.55*k+pad)/10,v=j*(.18*k+pad)/3;
    const point=add(x+u*Math.cos(angle)+v*Math.sin(angle),y,z-u*Math.sin(angle)+v*Math.cos(angle));
    (pad?margin:guide).push(point);
  }
  const postPath=new w._T.Triangle(),probe=new w._T.Vector3(),hit=new w._T.Vector3();
  function checkMast(a,i,j,k){
    // Only compare the mast at bollard height. The box above a pedestrian
    // signal extends beyond the shaft and can safely project over the walk.
    const x=a[i],z=a[i+2];
    postPath.a.fromArray(a,i);postPath.b.fromArray(a,j);postPath.c.fromArray(a,k);
    for(const p of posts){
      if(Math.abs(p.x-x)>1||Math.abs(p.z-z)>1)continue;
      probe.set(p.x,p.y+.45,p.z);postPath.closestPointToPoint(probe,hit);
      if(hit.distanceToSquared(probe)<.098**2)p.mast=true;
    }
  }
  R.root.traverse(mesh=>{
    const signal=mesh.name==="roads-signal",asphalt=mesh.name==="roads-asphalt";
    if(!mesh.isMesh||(!signal&&!asphalt&&mesh.name!=="roads-sidewalk"))return;
    const a=mesh.geometry.attributes.position.array,ix=mesh.geometry.index.array;
    for(let t=0;t<ix.length;t+=3){
      const i=ix[t]*3,j=ix[t+1]*3,k=ix[t+2]*3,x0=a[i],z0=a[i+2];
      if(signal)checkMast(a,i,j,k);
      const xmin=Math.floor(Math.min(x0,a[j],a[k])/8),xmax=Math.floor(Math.max(x0,a[j],a[k])/8);
      const zmin=Math.floor(Math.min(z0,a[j+2],a[k+2])/8),zmax=Math.floor(Math.max(z0,a[j+2],a[k+2])/8);
      for(let x=xmin;x<=xmax;x++)for(let z=zmin;z<=zmax;z++){
        const points=cells.get(x*65536+z);if(!points)continue;
        const u=a[j]-x0,v=a[j+2]-z0,r=a[k]-x0,s=a[k+2]-z0,det=u*s-r*v;
        if(Math.abs(det)<1e-8)continue;
        for(const q of points){
          const dx=q.x-x0,dz=q.z-z0,du=(dx*s-dz*r)/det,dv=(dz*u-dx*v)/det;
          if(du<0||dv<0||du+dv>1)continue;
          if(signal)q.signal=true;
          else if(asphalt)q.road=true;
          else q.deck=Math.max(q.deck,a[i+1]+du*(a[j+1]-a[i+1])+dv*(a[k+1]-a[i+1]));
        }
      }
    }
  });
  const overlap=guide.concat(margin).filter(q=>Number.isFinite(q.deck)||q.road||q.signal).length;
  assert.equal(overlap,0,"keep the smaller 153 guide off the curb and road");
  // Check the top and bottom of the actual footing, not the safety margin.
  for(const q of guide){
    assert(y-.285*k<q.ground,"guide base floating above the slope");
    assert(y+.015*k>q.ground,"guide base buried in the slope");
  }
  const T=w._T;
  for(const i of [0,6,73,140,146]){
    const q=guide[i],ray=new T.Raycaster(new T.Vector3(q.x,100,q.z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObject(R.terrain,false)[0];
    assert(hit&&Math.abs(hit.point.y-q.ground)<.002,"rendered slope under the guide");
  }
  assert(posts.length>260);
  return posts;
}
(async()=>{
  const print=process.argv.includes("--print"),low=!process.argv.includes("high");
  const list=await measure(low);
  const address=p=>Math.round(p.x*100)+","+Math.round(p.z*100);
  if(print){
    const other=new Map((await measure(!low)).map(p=>[address(p),p]));
    const rows=new Map();
    for(const p of list){
      const q=other.get(address(p));
      if(!q||[p,q].some(a=>a.rim||a.signal||!Number.isFinite(a.deck)||a.base-a.deck<.02))continue;
      const h=Math.floor(100*Math.min(p.deck-p.ground,q.deck-q.ground));
      if(h<5||h>18)continue;
      if(!rows.has(h))rows.set(h,[h]);
      rows.get(h).push(+p.x.toFixed(2),+p.z.toFixed(2));
    }
    console.log(JSON.stringify([...rows.values()].sort((a,b)=>a[0]-b[0])));
    return;
  }
  const lane=list.filter(p=>p.road&&!Number.isFinite(p.deck));
  console.log({bareAsphalt:lane.map(address)});
  assert.equal(lane.length,0,"keep crossing bollards off bare asphalt");
  // Roadside cells can extend beyond the actual end of the pavement.
  const suspended=list.filter(p=>!p.signal&&!Number.isFinite(p.deck)&&p.y-p.ground>.035);
  assert.deepEqual(suspended.map(address),[],"post has neither pavement nor terrain support");
  assert.deepEqual(list.filter(p=>p.mast).map(address),[],"keep steel bases clear of signal masts");
  const moved=list.filter(p=>p.rim);
  assert.equal(list.length,288,"omit only the narrow tip");
  assert.equal(moved.filter(p=>p.verge).length,29);
  for(const p of moved.filter(p=>p.verge))assert.equal(p.y,p.ground,"base at "+address(p));
  assert.equal(moved.filter(p=>!p.verge).length,29);
  assert(!list.some(q=>Math.hypot(q.x-227.11,q.z-899.87)<.03));
  assert(moved.some(q=>q.x===81.7&&q.z===-451.37));
  assert(!list.some(q=>Math.hypot(q.x-79.57,q.z+447.39)<.5));
  for(const p of moved)for(const q of p.rim){
    assert(!q.signal&&!q.road,"clear lane at "+address(p));
    assert.equal(Number.isFinite(q.deck),Number.isFinite(p.deck),"seat entire foot at "+address(p));
  }
  let adjusted=0,floating=0,worst=0;
  for(const p of list){
    const d=p.y-p.deck;
    if(p.y===p.ground&&!Number.isFinite(p.deck)){assert(!p.road&&!p.signal);continue;}
    if(p.y!==p.base){
      adjusted++;
      assert(!p.signal&&Number.isFinite(d)&&d<=.003&&d>=-.04,"seat on ramp at "+address(p));
      assert(p.y<p.base&&p.y>p.ground,"keep footing above terrain");
    }
    if(!p.signal&&Number.isFinite(d)&&d>.035){floating++;worst=Math.max(worst,d);}
  }
  console.log({low,count:list.length,adjusted,floating,worst});
  assert.equal(floating,0,"keep posts on the physical ramp");
  assert(adjusted>180);
})().catch(e=>{console.error(e);process.exitCode=1;});

// node tests/camera-resolution.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const source=(file,begin,end)=>{
  const text=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const i=text.indexOf(begin),j=text.indexOf(end,i);
  assert(i>=0&&j>i);
  return text.slice(i,j);
};
const resolution=source('render.js','const DRS={','function requestAutoTier(');
function run(search,pace){
  const ratios=[];
  return new Function('QS','navigator','document','performance','ratios','window',`
    let tier='mid',P={pr:1.25},tierChange=null,now=0;
    const R={getPixelRatio:()=>ratios.at(-1)||P.pr,setPixelRatio:r=>ratios.push(r)};
    ${resolution}
    return {
      frames(n,dt){for(let i=0;i<n;i++)drsStep(dt,now+=dt*1000);return DRS.scale;},
      reset(){resetResolution();return DRS.scale;},
      ratios
    };
  `)(new URLSearchParams(search),{webdriver:false},{hidden:false,getElementById:()=>null},{now:()=>0},ratios,{Pace:pace});
}
const r=run('');
assert.equal(r.frames(90,1/60),1);
assert.equal(r.frames(1,.21),1);
assert.equal(r.frames(120,1/60),1);
assert.equal(r.ratios.length,0,'one long frame must not reallocate the buffer');
assert.equal(r.frames(50,1/25),.92);
assert.equal(r.frames(280,1/60),1,'recover on a 60 Hz display');
assert.deepEqual(r.ratios,[1.25*.92,1.25]);
assert.equal(r.frames(50,1/25),.92);
assert.equal(r.frames(360,1/60),.92,'do not bounce after a failed upgrade');
assert.equal(r.frames(1200,1/60),1);
assert.equal(r.frames(450,1/25),.72);
assert.equal(r.reset(),1);
assert.equal(run('drs=0').frames(400,1/22),1);

// At a deliberate 30 Hz cadence, hitting 30 Hz should not blur nearby facades.
const phone=run('',{interval:1000/30});
assert.equal(phone.frames(240,1/30),1);
assert.equal(phone.ratios.length,0);
assert.equal(phone.frames(32,1/16),.92,'sustained slow frames still reduce resolution');
assert.equal(phone.frames(145,1/30),1,'recover on a 30 Hz budget');

const input=source('index.html','let camYaw=','let drag=null;');
for(const mobile of [true,false]){
  const probe=new Function('MOBILE',`
    const SM={on:false},P={yaw:.26},camera={fov:55,position:{set(x,y,z){this.z=z}},lookAt(){}};
    const hAt=()=>0,window={};
    let solid=false;
    const buildingAt=(x,z)=>solid&&z>=5?{top:12}:null;
    ${input}
    return {
      view:()=>[camDist,camPitch],
      toggle(){setFpv(true);setFpv(false);},
      underBridge(free){
        solid=false;
        window.ZoneNatsci={bridgeCameraLimit:()=>3.9};
        followCamera({x:151,y:70,z:418},0,1,.34,1/60,free);
        return camera.position.z-418;
      },
      tick(wall,free=false){solid=wall;followCamera({x:0,y:2,z:0},0,1,0,1/60,free);return camera.position.z;}
    };
  `)(mobile);
  const original=probe.view(),distance=mobile?12:10;
  assert.equal(original[0],distance);
  assert.equal(probe.tick(false),distance);
  const limited=probe.tick(true);
  assert.ok(limited>2&&limited<5);
  assert.equal(probe.tick(true),limited);
  const release=probe.tick(false);
  assert.ok(release>limited&&release<distance);
  assert.equal(probe.tick(true,true),distance);
  assert.ok(Math.abs(probe.underBridge(false)-3.9)<1e-6);
  assert.equal(probe.underBridge(true),distance);
  probe.toggle();
  assert.deepEqual(probe.view(),original);
}
console.log('PASS: frame pacing, 60 Hz recovery, wall clearance, first-person return');

// Cap late-created speech bubbles and frozen matrices as well as player labels.
const T=require('../three.min.js');
const hook=source('polish.js','const CAP=', 'function css()');
const {fit,attach,player}=new Function('innerHeight','THREE', `
  ${hook}
  T=THREE;V=new T.Vector3();WS=new T.Vector3();
  G={P:{obj:new T.Group()},camDist:12};
  return {fit,attach,player:G.P.obj};
`)(844,T);
const camera=new T.PerspectiveCamera(55,390/844,.1,100);
camera.updateMatrixWorld();
for(const frozen of [false,true]){
  const s=new T.Sprite();
  s.scale.set(8,2,1);
  s.position.set(1,1,-6);
  if(!frozen)player.add(s);
  s.updateMatrix();
  s.matrixAutoUpdate=!frozen;
  attach(s,false);
  s.onBeforeRender(null,null,camera);
  const projected=s.matrixWorld.elements[5]*844/(12*Math.tan(55*Math.PI/360));
  assert.ok(Math.abs(projected-(frozen?30:22))<.001);
  s.position.z=-120;s.updateMatrix();
  s.onBeforeRender(null,null,camera);
  assert.equal(s.scale.y,2,'distant labels recover their original world size');
}
console.log('PASS: close-up label sizes and frozen matrices');

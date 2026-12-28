// node tests/incident-figures.cjs
// Exercise current campus events and the real person registry. No network,
// save data, or player model is used. Avatar selection is run independently.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const files={assets:read("assets.js"),life:read("campus-life.js"),crowd:read("koop/campus.js")};
function part(src,from,to){
  const a=src.indexOf(from),b=src.indexOf(to,a);
  assert(a>=0&&b>a,from);
  return src.slice(a,b);
}
const data=JSON.parse(read("campus-life.json"));
function start(avatars,fallback){
  const w={},P={x:0,z:0,obj:new T.Group()},G={scene:new T.Scene(),camera:new T.PerspectiveCamera(),P,hAt:()=>0,dayIdx:()=>1};
  const doc={body:{dataset:{gfx:"low"}}},loc={search:""};
  const src=files.assets;
  const end=src.indexOf("if(document.currentScript?.hasAttribute");
  assert(end>0);
  Function("THREE","window","document","location","GFX",src.slice(0,end)+"window.rigs=RIGS;})();")(T,w,doc,loc,{tier:"low"});
  const A=w.ASSETS,live=A.makePerson("fresh",{},123);
  let shared=0;
  live.userData.rig.torso.material.addEventListener("dispose",()=>shared++);
  const body=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
  for(const r of [body,mat])r.addEventListener("dispose",()=>shared++);
  G.person=()=>{const g=new T.Group();g.add(new T.Mesh(body,mat));return g;};
  if(fallback)A.makePerson=()=>null;
  const crowd=files.crowd;
  const actors=avatars&&Function("G","P","window","T",`
    const low=()=>true;
    ${part(crowd,"const GONE =","function syncPlayerHost()")}
    ${part(crowd,"const extra = new Set()","const B36 =")}
    ${part(crowd,"function candidates()","function valid(r)")}
    wrapMakePerson();
    return {extra,sweep,candidates};
  `)(G,P,w,T);
  const demo={...data,incidents:data.incidents.filter(d=>d.id==="shuttlefull"),
    kindness:data.kindness.filter(d=>d.id==="k_wallet")};
  const time={now:()=>5100};
  assert(files.life.indexOf("const NP=[]")>0);
  const events=Function("window","THREE","document","location","navigator","ctx","data","performance","localStorage",
    files.life.slice(0,files.life.indexOf("const NP=[]"))+
    "G=ctx;D=data;LG={place:()=>({c:[0,0]}),cond:()=>true};window.api={incTick,incFrame,ACT};})();"
  );
  events(w,T,doc,loc,{webdriver:true},G,demo,time,{getItem:()=>null,setItem(){assert.fail("save");}});
  return {w,A,G,actors,live,shared:()=>shared,...w.api};
}
function cycle(avatars,fallback,cycles=4){
  const {w,A,G,actors,live,shared,incTick,incFrame,ACT}=start(avatars,fallback);
  let n=0,bytes=0,disposed=0,total=0,held=0;
  const released=new WeakSet();
  for(let j=0;j<cycles;j++){
    G.P.x=0;incTick();incFrame(.016);assert.equal(ACT.size,2);
    const people=[];
    for(const {g}of ACT.values())for(const o of g.children)if(o.userData.crowd){
      people.push(o);n++;
      assert.equal(!!o.userData.rig,!fallback);
      if(!fallback)o.traverse(m=>{
        if(!m.isMesh)return;
        total++;
        for(const a of Object.values(m.geometry.attributes))bytes+=a.array.byteLength;
        m.geometry.addEventListener("dispose",e=>{
          assert(!released.has(e.target),"duplicate disposal");
          released.add(e.target);disposed++;
        });
      });
    }
    assert.equal(people.length,10);
    if(actors){actors.sweep();actors.candidates();assert(actors.extra.size>=10);}
    if(j%2){
      for(const o of ACT.values())o.leaveT=1500;
      incFrame(.016);
    }else{
      G.P.x=450;incTick();
    }
    assert.equal(ACT.size,0);
    assert.equal(G.scene.children.length,0);
    if(actors)actors.candidates();
    held+=people.filter(p=>p.parent).length;
    assert(w.rigs.has(live));assert.equal(shared(),0);
  }
  const result={n,total,disposed,bytes,held,extra:actors?actors.extra.size:0,rigs:w.rigs.size-1};
  console.log(avatars?"avatar":"plain",fallback?"fallback":"person",result);
  assert.equal(held,0,"departed people still attached to the discarded incident");
  assert.equal(result.extra,0,"stale selection candidates");
  assert.equal(result.rigs,0,"departed people in walk registry");
  assert.equal(disposed,total,"release each private mesh once");
  A.disposeCharacter(live);
}
cycle(false,false);
cycle(true,false);
cycle(true,true);

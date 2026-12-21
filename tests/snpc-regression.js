// Run: node tests/snpc-regression.js
// Headless behavior test with a minimal scene and card adapter, no WebGL.
async function run(source,data){
  let checks=0;
  const ok=(v,msg)=>{if(!v)throw Error(msg);checks++;};
  class Group{
    constructor(){this.children=[];this.position={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z});}};this.rotation={};this.scale={setScalar(){},set(){},multiplyScalar(){}};}
    add(o){this.children.push(o);}
    remove(o){this.children=this.children.filter(c=>c!==o);}
    traverse(f){f(this);for(const c of this.children)c.traverse?c.traverse(f):f(c);}
  }
  let materialDisposals=0,geometryDisposals=0,clock=1000,created=0,attempts=0;
  const cells={card:{hidden:true},cbody:{innerHTML:""},cacts:{innerHTML:""}};
  const buttons=[];const P={x:0,z:0,inside:null};
  const G={P,NODES:[[0,0]],BYDONG:new Map([["62-1",{door:0,c:[0,0]}]]),scene:new Group(),
    person(){const g=new Group();g.add({isMesh:true,material:{dispose(){materialDisposals++;}},geometry:{dispose(){geometryDisposals++;}}});return g;},
    makeLabel(){return new Group();},hAt(){return 0;},freeSpot(x,z){return [x,z];},dayIdx(){return 5;},hourOf(){return 12;},wday(){return 1;},
    cardOpen(t,sub,html){cells.cbody.innerHTML=html;buttons.length=0;cells.card.hidden=false;},act(t,fn){buttons.push({t,fn});},closeCard(){cells.card.hidden=true;},toast(){}};
  class Sprite extends Group{constructor(m){super();this.material=m;}}
  const THREE={Group,Sprite,SpriteMaterial:class{},CanvasTexture:class{}};
  const RPG={_:{R:{started:true},xp(){},pay(){}}};
  const window={__g:G,THREE,RPG,RPGX:{_story:{giveTitle(){}}}};
  const document={getElementById:k=>cells[k],createElement:()=>({getContext:()=>({fillText(){}})})};
  const storage={getItem(){return null;},setItem(){}};
  const perf={now:()=>clock};
  const fetch=async()=>({json:async()=>data});
  new Function("window","location","localStorage","addEventListener","setTimeout","document","performance","fetch","RPG",source)(window,{search:""},storage,()=>{},()=>{},document,perf,fetch,RPG);
  for(let i=0;i<8;i++)await Promise.resolve();
  const K=window.SpecialNPC;ok(K.D===data,"NPC data loaded");
  K.frame();const ids=["seopyeong","shasoon","seopyeong_handsome"];
  ok(ids.every(id=>K.RT[id]?.simple),"three library NPCs initially use fallback");
  const feetMatch=()=>ids.every(id=>{
    const a=K.RT[id],p=a.obj.position;
    return p.x===a.c[0]&&p.z===a.c[1]&&p.y===(G.standingHeight?.(...a.c)??G.hAt(...a.c));
  });
  ok(feetMatch(),"initial terrain without the road module");
  G.standingHeight=(x,z)=>.86+x*.01+z*.02;
  clock=1600;K.frame();
  ok(feetMatch(),"visible NPCs must follow the raised paving when it loads");
  G.standingHeight=()=>0;
  clock=2200;K.frame();
  ok(feetMatch(),"a zero-height walking surface is valid");
  const r=K.RT.shasoon,old=r.body;r.body.position.y=.17;
  window.ASSETS={ready:true,makePerson(kind,look,seed){attempts++;if(attempts<=3)throw Error("assets temporarily incomplete");created++;const m=new Group();m.seed=seed;return m;}};
  clock=4500;K.frame();ok(r.body===old&&r.simple,"failed upgrade keeps fallback");
  clock=5000;K.frame();ok(attempts===3,"retry throttled");
  clock=8000;K.frame();ok(ids.every(id=>!K.RT[id].simple),"all visible NPCs upgrade after assets become available");
  ok(r.body!==old&&r.obj.children.includes(r.body)&&!r.obj.children.includes(old),"old body replaced without removing labels");
  ok(r.body.position.y===.17,"body pose preserved");
  ok(materialDisposals===3&&geometryDisposals===0,"only private fallback materials disposed");
  ok(new Set(ids.map(id=>K.RT[id].body.seed)).size===3,"stable distinct appearance seeds");
  clock=12000;K.frame();ok(created===3,"no repeat allocation");
  P.x=10000;clock=13000;K.frame();ok(ids.every(id=>!K.active(id)),"distant NPCs hidden");
  G.standingHeight=(x,z)=>.38+x*.02+z*.05;
  P.x=0;clock=14000;K.frame();ok(ids.every(id=>K.active(id)),"returning NPCs reuse their models");
  ok(feetMatch(),"NPCs return to the current surface without resetting their pose");
  const quest=data.npcs.find(n=>n.id==="shasoon").quest;
  const other={id:"fossil",i:0,day:5};K.S.q=other;
  K.talk("shasoon");buttons.find(b=>b.t.includes(quest.offer.n)).fn();
  for(let i=0;i<quest.per;i++){
    const option=quest.rounds.flatMap(x=>x.opts).find(o=>o.ok&&buttons.some(b=>b.t===o.t.n));
    ok(!!option,"valid quiz answer offered");
    buttons.find(b=>b.t===option.t.n).fn();buttons.find(b=>b.t==="다음").fn();
  }
  ok(K.st("shasoon").done===1,"mediation quest completes");
  ok(K.S.q===other,"completing a quiz preserves another NPC's active errand");
  K.talk("shasoon");ok(!buttons.some(b=>b.t.includes(quest.again.n)),"daily repeat cannot be claimed twice");
  return checks;
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),path=require("node:path");
  const root=path.join(__dirname,"..");
  run(fs.readFileSync(path.join(root,"special-npcs.js"),"utf8"),JSON.parse(fs.readFileSync(path.join(root,"special-npcs.json"),"utf8"))).then(n=>console.log("PASS "+n+" checks")).catch(e=>{console.error(e);process.exitCode=1;});
}

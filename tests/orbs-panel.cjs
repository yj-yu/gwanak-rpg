// node tests/orbs-panel.cjs. Exercise the real draw loop without starting a 3D scene.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../orbs.js"), "utf8");

function play(tier, calm) {
  let time=1000, nextFrame, resize, reads=0, paints=0, scales=0, transform=0;
  const canvases=[], labels=[], noop=()=>{};
  const ctx=new Proxy({
    clearRect(){ paints++; labels.length=0; },
    setTransform(x){ transform=x; },
    createLinearGradient(){return {addColorStop:noop};},
    fillText(t){labels.push(t);}
  }, {get:(obj,k)=>obj[k] || noop});
  function element(tag) {
    const cls=new Set(), el={
      classList:{toggle(k,on){if(on)cls.add(k);else cls.delete(k);},remove:k=>cls.delete(k),contains:k=>cls.has(k)},
      style:{}, dataset:{}, appendChild(c){c.parentNode=this;c.isConnected=true;},
      append(...nodes){nodes.forEach(c=>this.appendChild(c));},
      remove(){this.parentNode=null;this.isConnected=false;},
      set width(w){this.w=w;scales++;},get width(){return this.w;},
      getContext:()=>ctx
    };
    if(tag==="canvas")canvases.push(el);
    return el;
  }
  const body=element(),storage=new Map();
  const env={
    document:{createElement:element,head:element(),body,getElementById:()=>null,querySelector:()=>null},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    performance:{now:()=>time},addEventListener(k,f){if(k==="resize")resize=f;},
    requestAnimationFrame:f=>nextFrame=f,setInterval:noop,
    THREE:{},__g:{P:{st:72}},__rpg:{started:true},Render:{tier},__uiPrefs:{calm},
    Vitals:{hp:85,get max(){reads++;return 100;},mp:36,mpMax:50,stMax:110},devicePixelRatio:1
  };
  env.window=env;
  vm.runInNewContext(source,env);
  const step=dt=>{time+=dt;nextFrame();};
  step(0);
  const c=canvases.find(c=>c.className==="ob-d");
  assert.equal(c.parentNode.id,"ob-panel");
  assert(c.parentNode.isConnected);
  assert.deepEqual(labels,["HP","85/100","MP","36/50","ST","72/110"]);
  reads=0;
  for(let i=0;i<100;i++)step(10);
  const polls=reads, stable=paints;
  env.devicePixelRatio=2;resize();step(100);
  const doubled=[c.width,c.height,transform];
  env.Vitals.hp=24;step(100);
  const hurt=[c.width,c.height,transform,labels[1]];
  const n=scales;
  for(let i=0;i<30;i++)resize();
  step(100);
  const resized=scales-n;
  env.devicePixelRatio=1.25;resize();step(100);
  const fractional=[c.width,c.height,transform];
  env.Orbs.setMode("bar");
  assert(!c.parentNode.isConnected);
  reads=0;
  for(let i=0;i<100;i++)step(10);
  const barReads=reads;
  env.Orbs.setMode("orb");
  env.Orbs.reattach();
  assert(c.parentNode.isConnected);
  assert.equal(JSON.parse(storage.get("gwanak.orbs.v1")).mode,"orb");
  env.document.hidden=true;
  reads=0;step(500);
  assert.equal(reads,0);
  console.log({tier,calm,canvases:canvases.length,polls,stable,doubled,hurt,resized,fractional,barReads});
  assert.deepEqual(doubled,[376,84,2]);
  assert.deepEqual(hurt,[376,84,2,"24/100"]);
  assert.deepEqual(fractional,[235,53,1.25]);
  assert.equal(canvases.length,1);
  assert.equal(stable,1);
  assert.equal(resized,0);
  assert.equal(barReads,0);
  assert(polls>0&&polls<=(tier==="low"||calm?12:30));
}
play("low",false);
play("high",false);
play("high",true);

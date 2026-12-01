// node tests/pve-foot-pack-regression.js
function run(wild,pack){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
 const P={x:0,z:0},G={P,SM:{on:false},buildingAt:()=>false},window={Vehicles:{riding:()=>false}};
 const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<=i)throw Error(a);return s.slice(i,j);};
 const gate=new Function("G","gy","window",cut(wild,"function canEncounter(","function labelDraw(")+";return {canEncounter,offFoot};")(G,()=>0,window);
 const m={x:5,z:0,st:"idle"};
 ok(gate.canEncounter(m,7),"walking");G.SM.on=true;ok(!gate.canEncounter(m,7),"scooter");G.SM.on=false;
 window.Vehicles.riding=()=>true;ok(!gate.canEncounter(m,7),"vehicle");window.Vehicles.riding=()=>false;
 P.riding=true;ok(!gate.canEncounter(m,7),"shuttle");P.riding=false;P.inside=true;ok(!gate.canEncounter(m,7),"indoors");P.inside=false;
 ok(wild.includes("BT||offFoot()"),"manual search gate");ok(wild.includes("return !!(offFoot()"),"auto gate");
 let blocked=false,rolls=0,traces=0;
 const step=new Function("G","busy","roll","trace", "let lx=null,lz=null,walk=0,walk2=0;const AUTO_OFF=false,forceRoll=false,S={freq:2},mons=[],STEP=55,cd=0,MAXN=3,now=()=>100,calm=()=>true;"+cut(wild,"function rollStep(","function target(")+";return {step:rollStep,walk:()=>walk,trace:()=>walk2};")(G,()=>blocked,()=>rolls++,()=>traces++);
 step.step();P.x=30;step.step();ok(step.walk()===30,"walk counted");blocked=true;P.x=45;step.step();ok(step.walk()===0&&step.trace()===0,"transport clears progress");blocked=false;P.x=50;step.step();ok(step.walk()===5,"fresh walking distance");P.x=200;step.step();ok(step.walk()===0&&step.trace()===0,"teleport clears progress");P.x=230;step.step();P.x=260;step.step();ok(rolls===1&&step.walk()===5,"walking still rolls");
 const mesh=()=>({material:{dispose(){this.disposed=true;}}});const a=mesh(),b=mesh(),prop=mesh();const obj={children:[a,b,prop],scale:{x:1.25},add(m){this.children.push(m);},remove(m){this.children=this.children.filter(c=>c!==m);}};
 let calls=0;const model={scale:{multiplyScalar(v){this.factor=v;}}},AS={ready:false,makePerson(){calls++;return model;}};
 const upgrade=new Function("window",cut(pack,"function upgradeSenior(","function mkSenior(")+";return upgradeSenior;")({ASSETS:AS});const senior={obj,simple:[a,b]};
 ok(!upgrade(senior)&&obj.children.length===3,"late assets fallback");AS.ready=true;AS.makePerson=()=>{throw Error("load");};ok(!upgrade(senior)&&obj.children.length===3,"failure retains fallback");AS.makePerson=()=>{calls++;return model;};
 ok(upgrade(senior)&&obj.children.includes(model)&&obj.children.includes(prop),"upgrade retains prop");ok(!obj.children.includes(a)&&!obj.children.includes(b)&&a.material.disposed&&b.material.disposed,"remove only fallback");ok(model.scale.factor===.8,"world scale");ok(upgrade(senior)&&calls===1,"no duplicate model");ok(pack.includes("upgradeSenior(SR)")&&pack.includes("SR.nextModelTry=now+3000"),"initial and delayed upgrade");
 return n;
}
if(typeof module!=="undefined"&&require.main===module){const fs=require("node:fs"),p=require("node:path");console.log("PASS "+run(fs.readFileSync(p.join(__dirname,"../wild.js"),"utf8"),fs.readFileSync(p.join(__dirname,"../pack.js"),"utf8"))+" checks");}

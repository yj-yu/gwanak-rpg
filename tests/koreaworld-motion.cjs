// Run with node tests/koreaworld-motion.cjs. Real campus GLBs, no network or renderer.
const fs=require("node:fs"),path=require("node:path");
function harness(T,source){
 const line=k=>source.split("\n").find(l=>l.includes(" const "+k+"="));
 const section=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<=i)throw Error("Missing "+a);return source.slice(i,j);};
 return new Function("T","qs","hatHair","outerShell",section(" // KO-OP motion vendor begins"," // KO-OP motion vendor ends")+"\n"+["V","PROP","reshape","tick","gaitRate"].map(line).join("\n")+"\n"+section(" function play("," function fit(")+"\n"+section(" // Campus motion adapter begins"," // Campus motion adapter ends")+"\nreturn {KoreaMotion,bindLegRig,stepCampusMotion,restoreMotion,clearMotion,gaitRate};")(T,{get:()=>null},()=>{},()=>{});
}
async function exercise(T,source,loadRig){
 const h=harness(T,source);let frames=0,worst=0;
 for(const body of ["m","f"])for(const hz of [30,60,120]){
  const {model,animations}=await loadRig(body),wrapper=new T.Group(),host=new T.Group();
  host.position.set(742,12,-284);host.rotation.y=1.17;host.add(wrapper);wrapper.add(model);wrapper.scale.set(.86,1.12,.86);
  const bones=new Map();model.traverse(o=>bones.set(o.name,o));
  const mixer=new T.AnimationMixer(model),actions={};for(const name of ["Idle","Walk","Run","Wave","Death"])actions[name.toLowerCase()]=mixer.clipAction(animations.find(c=>c.name===name));
  const inst={model,body,mixer,wrapper,actions,clip:null,shape:[],bones:Object.fromEntries(bones),legRig:h.bindLegRig(bones)};
  if(!inst.legRig)throw Error("Missing ankle rig");
  const base=wrapper.position.clone(),dt=1/hz;
  const frame=(name,ground,vy,speed,busy=false,seat=0,isPlayer=true)=>{
   const rate=speed&&ground&&(name==="run"||name==="walk")?h.gaitRate(inst,name,speed,.8,1.7):1;
   if(!h.stepCampusMotion(inst,dt,name,rate,{onGround:ground,vy,yaw:host.rotation.y},speed,busy,seat,isPlayer))throw Error("Adapter rejected rig");
   for(const b of inst.motionLayer.ins.pb)if(!Number.isFinite(b.quaternion.lengthSq()))throw Error("nonfinite "+body+" "+b.name);
   if(!busy&&seat===0&&["idle","walk","run"].includes(name))for(const k of ["L","R"]){
    const rig=inst.legRig[k];const gap=rig.l.localToWorld(rig.ankle.clone()).distanceTo(rig.f.getWorldPosition(new T.Vector3()));worst=Math.max(worst,gap);if(gap>.0005)throw Error("Ankle gap "+body+" "+name+" "+gap);
   }
   if(host.position.x!==742||host.position.y!==12)throw Error("host moved");frames++;
  };
  for(const [name,speed] of [["idle",0],["walk",5],["run",10],["walk",5],["idle",0]])for(let i=0;i<hz;i++)frame(name,true,0,speed);
  for(let i=0;i<hz;i++)frame("run",false,5.2-10.4*i/hz,0);
  for(let i=0;i<hz;i++)frame("idle",true,0,0);
  for(let i=0;i<hz;i++)frame("run",false,5.2-10.4*i/hz,6);
  for(let i=0;i<hz;i++)frame("idle",true,0,0);
  for(let i=0;i<hz;i++)frame("idle",true,0,0,true,1);
  for(const f of inst.motionLayer.motion.fidgets){
   inst.motionLayer.motion.force="fidget:"+f;
   for(let i=0;i<hz*2;i++)frame("idle",true,0,0,false,0,false);
  }
  inst.motionLayer.motion.force=null;
  frame("wave",true,0,0,true);
  h.clearMotion(inst);if(!wrapper.position.equals(base)||inst.motionLayer!==null)throw Error("Pooling left visual offset");
 }
 return {frames,worst};
}
async function main(){const root=path.resolve(__dirname,".."),T=require(path.join(root,"three.min.js"));global.window={THREE:T};global.ProgressEvent??=class {};require(path.join(root,"gltf-loader.js"));const source=fs.readFileSync(path.join(root,"campus-avatar.js"),"utf8");const result=await exercise(T,source,async body=>{const bytes=fs.readFileSync(path.join(root,"avatar-assets","anims-"+body+".glb"));const glb=await new Promise((ok,fail)=>new T.GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"",ok,fail));return {model:glb.scene,animations:glb.animations};});console.log("KoreaWorld motion:",result);}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});

// Run: node tests/flash-hud-regression.cjs
// Execute the real HUD functions with a minimal DOM, no WebGL or server.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,"..");
const source=fs.readFileSync(path.join(root,"tour.js"),"utf8");
function extract(name,next){const a=source.indexOf("function "+name+"("),b=source.indexOf(next,a);assert.ok(a>=0&&b>a,"source boundary "+name);return source.slice(a,b);}
const code=extract("flashBusy","\nfunction flashStep")+"\n"+extract("flashHud","\n\n/*");
const nodes={card:{hidden:true}},p={inside:false,riding:false},G={SM:{on:false},speed:1},FL={cur:null};
let writes=0,layouts=0,drive=false;
const window={__rpg:{started:false},Vehicles:{riding:()=>drive},HudGuard:{tick(){layouts++;}}};
const document={createElement(){let msg="";return {hidden:false,get textContent(){return msg;},set textContent(v){msg=v;writes++;}};},body:{appendChild(el){nodes[el.id]=el;}}};
const api=new Function("document","window","$","P","G","PH","GEO","ppOpen","SEG","FL","const __rpg=window.__rpg;"+code+";return {flashHud,flashBusy};")(document,window,id=>nodes[id],()=>p,G,{on:false},{on:false},false,{run:false},FL);
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
api.flashHud(50);check(!nodes["tour-flash"],"no inactive popup");
FL.cur={name:"아크로폴리스 광장",id:"acro",secs:80};api.flashHud(67.2);
check(!nodes["tour-flash"],"no popups on the title screen");
check(layouts===0,"inactive flash skips layout");
window.__rpg.started=true;api.flashHud(67.2);
const el=nodes["tour-flash"];
check(el.textContent==="⚡ 아크로폴리스 광장, 68초"&&!el.hidden,"compact destination and timer only");
api.flashHud(67.1);check(writes===1,"unchanged second does not rewrite DOM");
api.flashHud(66.2);check(el.textContent.endsWith("67초")&&writes===2,"timer updates once per second");
check(layouts===1,"layout once on show, never on countdown ticks");
drive=true;check(api.flashBusy(),"vehicle blocks surprise mission scheduling");api.flashHud(66);check(el.hidden,"vehicle hides active HUD");
drive=false;p.riding=true;api.flashHud(65);check(el.hidden,"bus hides HUD");
p.riding=false;nodes.card.hidden=false;api.flashHud(64);check(el.hidden,"card hides HUD");
check(layouts===2,"layout once on hide even while busy");
nodes.card.hidden=true;api.flashHud(63);check(!el.hidden&&el.textContent.endsWith("63초"),"walking restores HUD");
check(layouts===3,"layout on restore");
FL.cur=null;api.flashHud();check(el.hidden,"finished mission hides HUD");
check(layouts===4,"clear reserved space on finish");
check(source.includes("#tour-flash[hidden],body.ui-clean #tour-flash{display:none!important}"),"hidden and clean mode override");
const siteSources=fs.readdirSync(root).filter(name=>/\.(?:html|js)$/.test(name))
  .map(name=>fs.readFileSync(path.join(root,name),"utf8"));
for(const name of ["chuno-sunset-gate.jpg","gwanak-winter-snow-gate.jpg"]){
  check(!fs.existsSync(path.join(root,"art",name)),"inaccurate gate art stays removed: "+name);
  check(!siteSources.some(text=>text.includes(name)),"inaccurate gate art not referenced");
}
console.log("PASS: "+checks+" flash HUD and gate art checks");

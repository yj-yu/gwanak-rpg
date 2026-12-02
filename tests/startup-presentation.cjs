// Runs real startup source functions with a minimal DOM. No network or game-world boot.
// node tests/startup-presentation.cjs
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=n=>fs.readFileSync(path.join(__dirname,"..",n),"utf8");
const loading=read("loading.js"),menus=read("menus.js"),field=read("field-link.js"),mode=read("mode.js");
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
function node(){const classes=new Set(),attrs={};return {style:{},hidden:false,children:[],textContent:"",attrs,classList:{add:n=>classes.add(n),contains:n=>classes.has(n)},appendChild(el){this.children.push(el);},setAttribute(k,v){attrs[k]=String(v);}};}
const nodes={"#loadfill":node(),"#loadpct":node(),"#loadstage":node(),".ll-track":node()};
const box=node();box.firstElementChild=node();const msg=node();
const document={head:node(),getElementById:id=>id==="loading"?box:id==="loadmsg"?msg:null,createElement:()=>Object.assign(node(),{querySelector:s=>nodes[s]})};
let observe,disconnected=false;
class MutationObserver{constructor(fn){observe=fn;}observe(){}disconnect(){disconnected=true;}}
const win={MutationObserver};
new Function("document","window","MutationObserver","setInterval","setTimeout",loading)(document,win,MutationObserver,()=>{throw Error("unexpected recurring animation")},()=>{throw Error("unexpected loading delay")});
const L=win.LoadingLines;
check(nodes["#loadpct"].textContent==="0%","initial progress");
check(box.firstElementChild.children.length===1,"one compact loading bar");
L.progress(40,"지도 데이터 준비");check(nodes["#loadpct"].textContent==="40%"&&nodes["#loadstage"].textContent==="지도 데이터 준비","real stage and progress");
L.progress(20);check(nodes["#loadpct"].textContent==="40%","never goes backwards");
L.progress(Infinity);check(nodes["#loadpct"].textContent==="40%","invalid progress ignored");
L.progress(150);check(nodes["#loadpct"].textContent==="99%","cannot finish prematurely");
let complete=0;L.finish(()=>{complete++;box.hidden=true});check(complete===1&&box.hidden&&nodes["#loadpct"].textContent==="100%"&&disconnected,"completion is immediate");
L.progress(12);check(nodes["#loadpct"].textContent==="100%","late updates ignored");
check(!loading.includes('id="loadgag"')&&!loading.includes('className="ll-key"'),"no rotating logo or gag element");
const title=menus.slice(menus.indexOf("function showTitle()"),menus.indexOf("function hideTitle()"));
check(!title.includes('class="stripe"')&&!title.includes('class="tag"')&&!title.includes("<small>"),"title copy and ornament removed");
for(const action of ["continue","new","load","lobby","settings"])check(title.includes('data-a="'+action+'"'),"preserve title action "+action);
check(mode.includes('data-m="multi"')&&mode.includes('data-m="single"'),"preserve mode choices");
check(field.includes('GPS 모드 <small>')&&field.includes('a.href="field.html"'),"GPS title entry links to same page");
check(field.includes('const FKEY="gwanak-field-v1",KEY="gwanak-field-link-v1"'),"preserve field saves");
check(read("field.html").includes("<title>관악 GPS 모드</title>")&&read("field.js").includes("<h1>GPS 모드</h1>"),"GPS page naming");
const redirect=read("index.html").match(/<script>(if\(\/\[\?&\]mode=.*?location\.replace\("field\.html"\);)<\/script>/)?.[1];
check(!!redirect,"GPS redirect source");
for(const [query,expected] of [["?mode=field",true],["?mode=gps",true],["?mode=single",false],["?mode=multi",false]]){let dest=null;new Function("location",redirect)({search:query,replace:v=>{dest=v}});check((dest==="field.html")===expected,"redirect "+query);}
console.log("PASS: "+checks+" startup presentation checks");

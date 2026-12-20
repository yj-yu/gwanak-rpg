// Runs real startup source functions with a minimal DOM. No network or game-world boot.
// node tests/startup-presentation.cjs
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=n=>fs.readFileSync(path.join(__dirname,"..",n),"utf8");
const loading=read("loading.js"),menus=read("menus.js"),field=read("field-link.js"),mode=read("mode.js");
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
check(loading.includes('class="ll-trail"')&&loading.includes('role="progressbar"')&&loading.includes('setAttribute("aria-valuenow",v)')&&loading.includes('setInterval(nextGag,'),"trail progress and rotating loading lines");
const title=menus.slice(menus.indexOf("function showTitle()"),menus.indexOf("function hideTitle()"));
// A saved character's role and level are part of the Continue button.
function menu(main,other){
  const env={G:{speed:1,setSpeed(){}},$:()=>null,hasContinue:()=>!!main,lastSave:()=>main,otherSave:()=>other,
    E:String,L:k=>k,OTHER_BTN:()=> "다른 모드",setTimeout(){},
    document:{createElement(){return {setAttribute(){},querySelectorAll(){return [];}};},body:{appendChild(){},classList:{add(){}}}}};
  return new Function(...Object.keys(env),"let titleEl,speedBefore;"+title+";showTitle();return titleEl.innerHTML;")(...Object.values(env));
}
const fresh=menu(null,null), resumed=menu({roleName:"새내기",level:6},{name:"강연",lv:8,mode:"multi"});
check(!fresh.includes('class="stripe"')&&!fresh.includes('class="tag"')&&!fresh.includes("<small>"),"no title ornament or unrelated captions");
check(!fresh.includes('data-a="continue"')&&!fresh.includes('data-a="other"'),"no empty Continue actions");
check(/data-a="continue"[^>]*>[^<]*<small>새내기 Lv 6<\/small>/.test(resumed),"current character preview");
check(/data-a="other"[^>]*>[^<]*<small>강연 Lv 8<\/small>/.test(resumed),"other mode preview");
for(const action of ["continue","new","load","lobby","settings"])check(title.includes('data-a="'+action+'"'),"preserve title action "+action);
check(mode.includes('data-m="multi"')&&mode.includes('data-m="single"'),"preserve mode choices");
check(field.includes('GPS 모드 <small>')&&field.includes('a.href="field.html"'),"GPS title entry links to same page");
check(field.includes('const FKEY="gwanak-field-v1",KEY="gwanak-field-link-v1"'),"preserve field saves");
check(read("field.html").includes("<title>관악 GPS 모드</title>")&&read("field.js").includes("<h1>GPS 모드</h1>"),"GPS page naming");
const redirect=read("index.html").match(/<script>(if\(\/\[\?&\]mode=.*?location\.replace\("field\.html"\);)<\/script>/)?.[1];
check(!!redirect,"GPS redirect source");
for(const [query,expected] of [["?mode=field",true],["?mode=gps",true],["?mode=single",false],["?mode=multi",false]]){let dest=null;new Function("location",redirect)({search:query,replace:v=>{dest=v}});check((dest==="field.html")===expected,"redirect "+query);}
console.log("PASS: "+checks+" startup presentation checks");

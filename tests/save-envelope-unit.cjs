// Run: node tests/save-envelope-unit.cjs
// Executes the real save validation, migration and import functions without touching player storage.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","rpg-deep.js"),"utf8");
function extract(name,next){const i=source.indexOf("function "+name+"("),j=source.indexOf("\nfunction "+next+"(",i);assert.ok(i>=0&&j>i,name);return source.slice(i,j);}
let writes=0,applies=0,restores=0;const messages=[];
class Reader{readAsText(file){this.result=file;this.onload();}}
const G={P:{},toast:m=>messages.push(m)};
const api=new Function("A","G","X","window","localStorage","FileReader",
 'const FORMAT="gwanak-rpg-save",VERSION=2,KEY=s=>"gwanak.rpg.v2."+s;'+
 extract("validate","apply")+extract("apply","save")+extract("v1toV2","load")+extract("importFile","schedToday")+
 ';return {validate,apply,v1toV2,importFile};')(
 {ROLES:{student:{name:"Student"}}},G,{_more:{restore(){restores++;}}},
 {RPGSave:{apply(){applies++;return true;}}},{setItem(){writes++;}},Reader);
const valid={format:"gwanak-rpg-save",version:2,game:{t:0},character:{role:"student",pos:{x:0,z:-5}}};
const legacy={v:1,t:1441,role:"student",lv:4,xp:20,P:{x:12,z:-3,pay:500},W:{stats:{},bag:["book"],eq:{}},S:{}};
const bad=[null,{}, {...valid,version:3},{...valid,character:{...valid.character,role:"toString"}},
 {...valid,game:undefined},{...valid,game:{t:"0"}},{...valid,game:{t:Infinity}},
 {...valid,character:{role:"student"}},{...valid,character:{role:"student",pos:{x:null,z:0}}},
 {...valid,character:{role:"student",pos:{x:0,z:NaN}}}];
(async()=>{
 assert.equal(api.validate(valid),null);
 const migrated=api.v1toV2(legacy);
 assert.equal(api.validate(migrated),null);assert.equal(migrated.game.day,1);
 assert.deepEqual(migrated.character.pos,{x:12,z:-3});assert.equal(migrated.character.money,500);
 assert.deepEqual(migrated.inventory.bag,["book"]);assert.equal(migrated.character.sp,3);
 for(const sample of bad){assert.ok(api.validate(sample));assert.equal(api.apply(sample),false);
  assert.equal(await api.importFile(JSON.stringify(sample),"1"),false);}
 assert.equal(writes,0);assert.equal(applies,0);assert.equal(restores,0);
 assert.equal(await api.importFile(JSON.stringify(valid),"1"),true);assert.equal(writes,1);
 assert.equal(await api.importFile(JSON.stringify(valid)),true);assert.equal(applies,1);
 console.log("save envelope: 10 malformed cases rejected, v1 migration and v2 import passed");
})().catch(e=>{console.error(e);process.exitCode=1;});

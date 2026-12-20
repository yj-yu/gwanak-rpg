// 패러디 극장 빠른 검사 (브라우저 없이 node): node tests/parodynode.js
// parody.js 로드, 퀘스트 id가 팩에 있는지, 반응 줄, 칭호, 이전 꾸미기 퀘스트의 진행 보존, 가운뎃점.
const fs=require('fs'),vm=require('vm'),path=require('path');const R=path.resolve(__dirname,'..');
const res=[];const ok=(n,c,i='')=>res.push([c?'PASS':'FAIL',n,i]);
const store={};const ctx={console,performance:{now:()=>Date.now()},setInterval:()=>0,setTimeout:()=>0,navigator:{webdriver:true},location:{search:''},
  localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R+'/parody.js','utf8'),ctx,{filename:'parody.js'});
const P=ctx.Parody;ok('Parody 로드',!!P);const st=P.stats();
const packs=['p27-parody-tropes.json','p28-campus-parody.json','p29-genre-parody.json'].map(f=>JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8')));
// The December trim removed five quests. Compare the shipped packs to
// the active list, not the original number of jokes the mod opened with.
const idx=JSON.parse(fs.readFileSync(R+'/legends/index.json','utf8'));
ok('index.json에 세 팩',['p27-parody-tropes.json','p28-campus-parody.json','p29-genre-parody.json'].every(f=>idx.packs.includes(f)));
const quests=packs.flatMap(p=>p.legends.map(l=>l.id)),ids=new Set(quests);
ok('세 팩의 21개 퀘스트와 완료 목록이 일치',ids.size===21&&ids.size===quests.length&&
  new Set(P.PD).size===ids.size&&P.PD.length===ids.size&&P.PD.every(i=>ids.has(i)));
ok('모든 퀘스트에 NPC 반응',P.PD.every(i=>P.REACT[i]?.length)&&Object.keys(P.REACT).every(id=>ids.has(id)));
const lines=packs.flatMap(p=>p.chatter.flatMap(c=>c.lines));
ok('잡담 49줄에 중복이나 빈 줄 없음',lines.length===49&&new Set(lines).size===lines.length&&lines.every(l=>l.trim()));
ok('로딩 문구, 칭호, 내레이션',st.gags===11&&new Set(P.GAGS).size===st.gags&&st.tips>=5&&st.titles===3&&st.narration>=10,JSON.stringify(st));
// These IDs unlocked outfits in the final pre-KO-OP catalog (29c0f676).
// The outfits have been retired, but completed quests must still count.
const legacy=["pd_news","pd_umbrella","pd_lootbox","pd_fetch"];
ctx.Legends={S:{done:Object.fromEntries(legacy.map(id=>[id,true]))}};
ok('이전 꾸미기 퀘스트 네 가지의 완료 기록 유지',legacy.every(id=>ids.has(id))&&P.count()===4);
ctx.Legends.S.done.other=true;
ok('다른 종류의 퀘스트는 제외',P.count()===4);
for(const id of P.PD)ctx.Legends.S.done[id]=true;
ok('전체 완료와 칭호 조건',P.count()===ids.size&&P.TITLES.map(t=>t.need).join(',')==='5,15,'+ids.size);
const all=JSON.stringify(packs)+fs.readFileSync(R+'/parody.js','utf8');ok('가운뎃점 없음',all.indexOf('·')<0);
for(const r of res)console.log(r.join('  '));const f=res.filter(r=>r[0]==='FAIL').length;console.log(f?f+' FAIL':'ALL PASS');process.exit(f?1:0);

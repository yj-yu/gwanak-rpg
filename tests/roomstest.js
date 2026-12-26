// 작은 실내 공간(rooms.js)과 36동 단풍 동방, 합주실(room-danfung.js) 브라우저 검증
// 사용: node tests/run.js tests/roomstest.js [출력폴더]. 가까이 1장, 방 전체 1장씩 찍어 빠진 면과 겹침을 눈으로 본다.
"use strict";
const {chromium}=require("playwright");
const URL=process.argv[2]+"?wild=off&server=off",OUT=process.argv[3]||".";
const ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"];
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,260)));if(!c)fail++;};
(async()=>{
  const b=await chromium.launch({args:ARGS});
  try{
    const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();const errs=[];
    p.on("pageerror",e=>errs.push(e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.Rooms&&Rooms.ready&&window.RoomDanfung,null,{timeout:300000});
    const r1=await p.evaluate(()=>({ok:Rooms.open("danfung"),st:Rooms.state(),ck:Rooms.check(),indoor:window.__indoor,sign:!!Rooms.defs.danfung.signPos}));
    // 캠퍼스에서 곧장 열면 간단한 방이 먼저 보이고, 부품을 다 받으면 같은 방이 다시 열린다
    await p.waitForFunction(()=>Rooms.state().room==="danfung"&&(Rooms.live().look?.parts.length||0)>20,null,{timeout:120000});
    await p.waitForTimeout(500);await p.screenshot({path:OUT+"/rooms_danfung_near.png"});
    await p.evaluate(()=>Rooms.setCam("wide"));await p.waitForTimeout(500);await p.screenshot({path:OUT+"/rooms_danfung_wide.png"});
    ok("동방 열림, 표지판, 닿지 않는 곳 없음",r1.ok&&r1.st.room==="danfung"&&r1.indoor&&r1.sign&&!r1.ck.spawnBlocked&&!r1.ck.unreachable.length,r1);
    await p.evaluate(()=>Rooms.use("tojam"));await p.waitForFunction(()=>Rooms.state().room==="danfung-jam",null,{timeout:120000});
    const r2=await p.evaluate(()=>({st:Rooms.state(),ck:Rooms.check()}));
    await p.waitForTimeout(400);await p.screenshot({path:OUT+"/rooms_jam_near.png"});
    await p.evaluate(()=>Rooms.setCam("wide"));await p.waitForTimeout(500);await p.screenshot({path:OUT+"/rooms_jam_wide.png"});
    ok("합주실 이동, 닿지 않는 곳 없음",r2.st.room==="danfung-jam"&&!r2.ck.spawnBlocked&&!r2.ck.unreachable.length,r2);
    const r3=await p.evaluate(()=>{Rooms.use("drums");return {tried:RoomDanfung.tried,playing:RoomDanfung.playing};});
    ok("드럼 잡기",r3.tried.drums===1&&r3.playing==="drums",r3);
    await p.keyboard.press("Escape");
    const r4=await p.evaluate(()=>({open:Rooms.isOpen(),indoor:window.__indoor}));
    ok("Esc로 나가면 캠퍼스로 돌아옴",!r4.open&&!r4.indoor,r4);
    ok("브라우저 페이지 오류 없음",errs.length===0,errs);
  }finally{await b.close();}
  process.exit(fail?1:0);
})();

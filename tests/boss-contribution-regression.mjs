// node tests/boss-contribution-regression.mjs
import assert from "node:assert/strict";
import { World } from "../server/world.js";

let t = 1_000_000;
const realNow = Date.now;
Date.now = () => t;
let checks = 0;
function check(condition, label) { assert.ok(condition, label); checks++; }
function setup(hp = 400) {
  const boss = { id: "b-test", name: "Test boss", k: "midterm", hp, max: 400, spot: "test", hit: {}, sAt: t };
  const messages = [];
  const players = ["a","b","c"].map(id => ({st: {id, ch: id === "c" ? 2 : 1, x: 0, z: 0}, send: s => messages.push([id, JSON.parse(s)])}));
  const world = {
    bosses: new Map([[1,boss]]), chars: new Map(), conns: players,
    bcastCh(ch,m) { messages.push([ch,m]); }, saveEv(){}, ensureGoal(){return {k:"walk"};}
  };
  function hit(i, id = boss.id, d = 99999, lv = 1) {
    const conn = players[i];
    World.prototype.hit.call(world,conn,{id:conn.st.id,lv},{id,d},()=>{});
  }
  return {boss, messages, hit};
}
try {
  {
    const {boss,hit,messages}=setup();
    // A attacks every 500ms; B keeps the 50% cap active with one hit every 20s.
    for(let i=0;i<100;i++){t+=500;hit(0);if(i%40===0)hit(1);}
    check(boss.hit.a>200,"active attacker still deals damage beyond normal share");
    check(boss.hit.b>0,"occasional teammate still contributes");
    for(let i=100;i<360 && boss.hp>0;i++){t+=500;hit(0);if(i%40===0)hit(1);}
    check(boss.hp===0,"intermittent teammate cannot indefinitely stall boss");
    check(Object.values(boss.hit).reduce((a,b)=>a+b,0)===400,"contributions exactly match starting HP");
    check(messages.filter(([id,m])=>id==="a"&&m.t==="bossDown").length===1,"winner receives a single result");
    check(!messages.some(([id,m])=>id==="c"&&m.t==="bossDown"),"other channel receives no victory");
  }
  {
    const {boss,hit}=setup();
    hit(0);
    check(boss.hp>=392&&boss.hp<=396,"server ignores client damage and uses normal level-one damage");
    const hp=boss.hp;
    t+=449;hit(0);check(boss.hp===hp,"450ms character cooldown unchanged");
    t+=1;hit(0);check(boss.hp<hp,"attack allowed at 450ms");
    const hp2=boss.hp;
    t+=500;hit(0,"wrong-id");hit(2);check(boss.hp===hp2,"wrong boss and other channel rejected");
    for(let i=0;i<150&&boss.hp>0;i++){t+=500;hit(0);}
    check(boss.hp===0&&boss.hit.a===400,"solo damage and final contribution remain exact");
  }
  {
    const {boss,hit,messages}=setup(1);
    boss.hit.a=399; t+=500;hit(0);
    check(boss.hp===0&&boss.hit.a===400,"finishing hit records only remaining HP");
    const down=messages.find(([id,m])=>id==="a"&&m.t==="bossDown")[1];
    check(down.mine===400&&down.rank[0].dmg===400,"rank and reward contribution are exact");
    t+=500;hit(0);check(messages.filter(([id,m])=>id==="a"&&m.t==="bossDown").length===1,"defeated boss cannot pay twice");
  }
  console.log("boss contribution regression:",checks,"passed");
} finally { Date.now=realNow; }

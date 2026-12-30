// 관악 캠퍼스에 KO-OP(yj-yu/koreaworld-rpg) 아바타, 모션, 꾸미기 창을 붙이는 다리.
// 플레이어는 KO-OP 아바타 매니저가 직접 입히고 움직인다. 꾸미기 화면은 관악의 저장과 카메라에 맞췄다.
// NPC, 등산객, 다른 플레이어, 기타 모듈이 만든 사람은 같은 매니저의 makeDouble로 입힌다.
// 캠퍼스 길찾기, 일정, 퀘스트, 역할은 그대로 관악 것이 정하고 여기서는 몸과 동작만 맡는다.
import { setNpcTemplates, hashString, pickCitizenArchetype, realSpd, realHs, planAt, stepNeighborGreeting } from './npc/core.js';
import { citizenAvatar } from './npc/citizen-avatar.js';
import { dailyNeeds, planOutings } from './npc/daily-life.js';
import { schedulePace, streetPace } from './npc/pace.js';
import { idleCue, stepGait } from './npc/gait.js';
import { pedestrianFlow } from './npc/walking.js';
import { batchOutfit } from './avatar/outfit-batch.js';
import { collection } from './avatar/collection.js';

/* ---------------- 대학생 위주로: 꾸미기 추천 이름, 코디 칩, 학생 NPC 옷 ---------------- */
// 완성 코디(썸네일은 순서대로 looks.webp 칸)는 옷은 그대로 두고 이름만 캠퍼스 하루로 바꾼다
const CAMPUS_NAMES = [['과잠 입은 날', 'Varsity day'], ['전시 과제', 'Gallery assignment'], ['자하연 산책', 'Jahayeon stroll'], ['잔디밭 피크닉', 'Lawn picnic'],
  ['조교 출근길', 'TA on the way in'], ['축제 무대', 'Festival stage'], ['공대 실습실', 'Engineering lab'], ['소개팅 날', 'Blind date'], ['자전거 등교', 'Bike to class'], ['운동장 한 바퀴', 'Track lap']];
collection.forEach((c, i) => { if (CAMPUS_NAMES[i]) c.label = CAMPUS_NAMES[i]; });
// 색 코디 칩(옷 모양 + 세 색)
const L = (ko, en) => (window.I18N?.L ? I18N.L(ko, en) : ko);
globalThis.__koopLooks = body => {
  const make = (name, outfit, top, bottom, shoes) => { const id = body + '-' + outfit; return { name, parts: { top: id + '-top', legs: id + '-legs', feet: id + '-feet' }, colors: { top, bottom, shoes } }; };
  return [
    make(L('도서관 가는 길', 'Off to the library'), body === 'm' ? 'casualhoodie' : 'casual', '#5b6e8c', '#2b3342', '#ece6da'),
    make(L('학관 점심', 'Lunch at the Student Center'), body === 'm' ? 'casual2' : 'casual', '#e8d5b0', '#4a5a6e', '#f2efe8'),
    make(L('발표 날', 'Presentation day'), 'suit', '#3d4a63', '#262c3a', '#1a1d24'),
    make(L('동아리 공연', 'Club show'), 'punk', '#2f2a3a', '#1f1d26', '#d8d2e6'),
  ];
};
// 학생 NPC는 시민 체형(청년)의 옷 한 벌만 입지 않고, 캠퍼스 학생 옷 가운데서 고른다(색은 시민 규칙 그대로)
const STUDENT_FIT = {
  m: [['casualhoodie', 'casual2', 'casualhoodie', 'varsity'], ['casualhoodie', 'casual2', 'casualhoodie', ''], ['casual2', 'casual2', 'casual2', 'stripe'],
    ['casual2', 'worker', 'casual2', ''], ['casualhoodie', 'casualhoodie', 'casualhoodie', 'track'], ['adventurer', 'casual2', 'worker', '']],
  f: [['casual', 'casual', 'casual', ''], ['casual', 'formal', 'casual', 'stripe'], ['formal', 'formal', 'formal', ''], ['casual', 'casual', 'casual', 'track'],
    ['suit', 'casual', 'suit', ''], ['adventurer', 'casual', 'casual', '']],
};
// 머리: 시민 규칙은 성별마다 두 가지 머리뿐이라 학생들이 다 같은 사람처럼 보였다. 옷장에 있는 머리 모양을 [얼굴 바탕, 머리]로 고루 쓴다
const STUDENT_HAIR = {
  m: [['m-suit-head', 'm-volume'], ['m-casualhoodie-head'], ['m-suit-head', 'm-crop'], ['m-suit-head'], ['m-casualhoodie-head', 'm-casual2-head'], ['m-suit-head', 'm-volume'], ['m-casualhoodie-head', 'm-crop'], ['m-casualhoodie-head', 'm-volume'], ['m-suit-head', 'm-casualhoodie-head'], ['m-suit-head', 'm-crop'], ['m-suit-head', 'm-wolf']],
  f: [['f-casual-head', 'f-layer'], ['f-casual-head'], ['f-casual-head', 'f-lowpony'], ['f-suit-head'], ['f-casual-head', 'f-soldier-head'], ['f-casual-head', 'f-curl'], ['f-casual-head', 'f-adventurer-head'], ['f-suit-head', 'f-layer'], ['f-casual-head', 'f-soldier-head']],
};
const VARSITY = ['#1f3a5f', '#203a2e', '#5a1f2b', '#26262c', '#3a2f55'];
function dressStudent(av, seed) {
  const b = av.body === 'f' ? 'f' : 'm', set = STUDENT_FIT[b], [top, legs, feet, trim] = set[(seed >>> 7) % set.length];
  av.top = `${b}-${top}-top`; av.legs = `${b}-${legs}-legs`; av.feet = `${b}-${feet}-feet`;
  av.trim = trim; if (trim === 'varsity') av.colors = { ...av.colors, top: VARSITY[(seed >>> 11) % VARSITY.length] };
  const hairs = STUDENT_HAIR[b], [head, hair] = hairs[(seed >>> 17) % hairs.length]; av.head = head; av.hair = hair || null;
  if (av.acc?.glasses && (seed >>> 21) % 4 === 0) { av.acc = { ...av.acc }; delete av.acc.glasses; }// 안경은 셋에 하나쯤
  if ((seed >>> 13) % 3 === 0) av.acc = { ...av.acc, back: ['backpack', ['#242830', '#3b4a5e', '#5a3a2e', '#2e4a3a'][(seed >>> 15) % 4]] };
  return av;
}
const STUDENT_ROLES = new Set(['fresh', 'senior', 'club', 'student', 'exchange']);

const here = p => new URL(p, import.meta.url).href;
const getJson = async p => { const r = await fetch(here(p)); if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// 새 외형 체계에는 옛 프로필이나 네 칸의 코디를 가져오지 않는다.
// 착용 중인 외형만 기존처럼 캐릭터와 동기화하고, 코디와 표시 모드는 이 브라우저에 둔다.
const wardrobeKeys = new Map([
  ['seoulworld.avatar.v1', 'gwanak.avatar.koop.v2'],
  ['seoulworld.avatar.looks.v1', 'koop.gwanak.looks.v2'],
  ['seoulworld.skin.v1', 'koop.gwanak.skin.v2'],
]);
// 캠퍼스 역할 -> KO-OP 시민(나이, 직업). 나이는 역할에 맞춘 추정 범위
const ROLES = { fresh: [19, 22, '대학생'], senior: [22, 25, '대학생'], grad: [24, 32, '대학원생'], prof: [38, 65, '교수'], club: [20, 26, '대학생'],
  staff: [30, 62, '직원'], admin: [28, 60, '직원'], tour: [22, 74, '방문객'], hiker: [35, 72, '방문객'], student: [19, 25, '대학생'], cook: [35, 62, '직원'],
  guard: [40, 66, '직원'], librarian: [30, 60, '직원'], driver: [35, 62, '직원'], rider: [22, 45, '직원'], exchange: [20, 26, '대학생'] };
// 관악 걸음은 게임 배속 때문에 실제보다 약 6배 빠르다. 동작은 실제 걸음 속도로 맞춘다(발 미끄러짐은 클립 속도 상한으로 줄인다)
const WORLD_K = 6, WALK = 1.45, RUN = 3.3;

export async function createCampusAvatars(G, { THREE = window.THREE, low = () => false, preview = false } = {}) {
  const T = THREE;
  const [cfg, tpl] = await Promise.all([getJson('./data/avatar-ui.json'), getJson('./data/npc/templates.json')]);
  // plainView(): 휴대폰과 낮은 화질이면 KO-OP이 가벼운 부품(lite.bin)을 쓰고 디테일 버전(신발 끈, 시계)을 빼게 한다
  const env = { tod: 'day', get quality() { return low() ? 'low' : 'high'; } };
  const game = globalThis.__game = {
    get renderer() { return G.renderer || null; }, env,
    get weather() { return { mode: weatherMode() } },
    get hour() { return G.hourOf ? G.hourOf() : 12; },
    get hourSeconds() { return 600 / Math.max(1, G.speed || 1); },
    avatar: null, ensureAvatar: () => Promise.resolve(game.avatar),
  };
  function weatherMode() { const w = G.weather?.mode || window.Weather?.mode; return typeof w === 'string' ? w : G.RAIN?.visible ? 'rain' : 'clear'; }
  const ls = {
    get(k, fb) {
      try {
        const v = JSON.parse(localStorage.getItem(wardrobeKeys.get(k) || k));
        if (k === 'seoulworld.avatar.looks.v1' && !Array.isArray(v)) return fb;
        return v ?? fb;
      } catch { return fb; }
    },
    set(k, v) { localStorage.setItem(wardrobeKeys.get(k) || k, JSON.stringify(v)); },
  };
  globalThis.__koopLib = {
    THREE: T, GLTFLoader: T.GLTFLoader, getSh: () => cfg,
    lruG: (m, k) => { const v = m.get(k); if (v !== undefined) { m.delete(k); m.set(k, v); } return v; },
    mkEl: (tag, props, parent) => { const e = document.createElement(tag); Object.assign(e, props || {}); parent?.appendChild(e); return e; },
    ldJ: (k, fb) => ls.get(k, fb), svJ: (k, v) => ls.set(k, v),
    makeGeo: pk => { const g = new T.BufferGeometry(); for (const [k, a, n] of cfg.ui.stS.ga) if (pk[k]) g.setAttribute(a, new T.BufferAttribute(pk[k], n)); if (pk.idx) g.setIndex(new T.BufferAttribute(pk.idx, 1)); g.computeBoundingSphere(); return g; },
  };
  if (!document.getElementById('koop-avatar-css')) {
    const l = document.createElement('link'); l.id = 'koop-avatar-css'; l.rel = 'stylesheet'; l.href = here('./avatar/avatar.css'); document.head.appendChild(l);
  }
  const AV = await import('./avatar/avatar.js?v=3');
  await AV.loadAvatarMeta(); AV.setAvatarUi(cfg.avatarUi);
  const P = G.P || { x: 0, z: 0, yaw: 0 };
  const host = new T.Group(); host.name = 'koop-player';
  const pos = new T.Vector3();
  // 꾸미기 창은 KO-OP 플레이어 상태(st)로 카메라를 돌린다. 관악 카메라 값에 그대로 잇는다
  const st = {
    get pos() { return pos.set(P.x, P.obj ? P.obj.position.y : 0, P.z); },
    get yaw() { return P.yaw || 0; }, set yaw(v) {},
    get camYaw() { return G.camYaw ?? 0; }, set camYaw(v) { if (Number.isFinite(v)) G.camYaw = v; },
    camPitch: 0, camDist: 2.6, lastMouse: 0, mode: 'walk', car: { pos: new T.Vector3(), yaw: 0 },
  };
  const mgr = AV.createAvatarManager({
    st, camera: preview ? null : G.camera, coll: { push: () => null },
    skins: { casual: host }, getPerson: () => host, setSkinMode: () => {}, setMode: () => {},
    onOutfitSaved: parts => { if (!preview) window.Titles?.recordOutfit?.(parts); },
    onRandomOutfit: () => { if (!preview && window.__rpg?.started) window.Titles?.bump?.('rnd'); },
    assetUrl: p => here('../' + p), onToast: t => { try { G.toast?.(t); } catch {} },
  });
  game.avatar = mgr;
  const api = { mgr, AV, profileKey: wardrobeKeys.get('seoulworld.avatar.v1') };

  /* ---------------- 플레이어 ---------------- */
  const NONHUMAN = () => window.ASSETS?.NONHUMAN || {};
  const playerHuman = () => !NONHUMAN()[window.ASSETS?.stats?.player];
  const GONE = 31;
  function banish(m) {
    if (!m || m.userData._avGone) return;
    m.userData._avGone = true; window.ASSETS?.forget?.(m);
    const go = o => { if (o.name === 'koop-player' || o.userData?.koop) return; if (o.isMesh || o.isLine || o.isPoints || o.isSprite) o.layers.set(GONE); for (const c of o.children) go(c); };
    go(m);
  }
  function hidePlaceholders(obj) {
    if (!obj) return;
    const n = obj.children.length; if (obj.userData._phN === n) return; obj.userData._phN = n;
    for (const c of obj.children) if (c.isMesh && (c.geometry?.type === 'CylinderGeometry' || c.geometry?.type === 'SphereGeometry') && c.position.y > .3 && c.position.y < 1.6) { c.visible = false; c.layers.set(GONE); }
  }
  let lastPx = P.x, lastPz = P.z, moveHold = 0;
  function syncPlayerHost() {
    const obj = P.obj; if (!obj) return false;
    const m = obj.userData.model;
    const human = playerHuman();
    if (host.parent !== obj) obj.add(host);
    // 동물로 놀 때도 옷장 안에서는 사람 옷을 미리 본다. 동물의 움직임 등록은 유지한다.
    if (!human && !mgr.wardrobeOpen) { host.visible = false; if (m) m.visible = true; return false; }
    if (m && m.visible) { m.visible = false; if (human) window.ASSETS?.forget?.(m); }
    if (!m) hidePlaceholders(obj);
    const s = 1 / Math.max(.001, obj.scale.y || 1); host.scale.set(s, s, s);
    host.visible = true;
    return true;
  }
  const vel = new T.Vector3();
  const state = { mode: 'walk', onGround: true, vy: 0, yaw: 0, lifeChat: null, seat: null };
  function stepPlayer(dt) {
    const human = syncPlayerHost();
    const dx = P.x - lastPx, dz = P.z - lastPz, d = Math.hypot(dx, dz); lastPx = P.x; lastPz = P.z;
    if (!human) return;
    const moved = d > .002 && d < 4;
    moveHold = moved ? .12 : Math.max(0, moveHold - dt);
    const ms = window.Move?.state?.();
    const riding = !!(P.riding || window.Vehicles?.riding?.() || window.Taxi?.riding?.() || (ms && ms.ride && ms.rideOk) || window.AirRides?.riding?.());
    const air = window.RoeJump?.motionState?.() || { onGround: true, vy: 0 };
    const blocked = riding || P.contactActive || P.inside;
    const spd = blocked || moveHold <= 0 ? 0 : (P.running ? RUN : WALK);
    const yaw = P.yaw || 0;
    vel.set(Math.sin(yaw) * spd, 0, Math.cos(yaw) * spd);
    state.yaw = yaw; state.onGround = air.onGround !== false; state.vy = air.vy || 0;
    mgr.update(dt, state, null, vel);
  }

  /* ---------------- 다른 사람들(NPC, 등산객, 멀티 상대, 기타) ---------------- */
  setNpcTemplates(tpl);
  const agents = new WeakMap();
  function agentFor(key, role, uid) {
    let a = agents.get(key); if (a) return a;
    const seed = hashString(uid), [lo, hi, occupation] = ROLES[role] || ROLES.fresh;
    const npc = { uuid: uid, sex: seed % 2 ? tpl.ch.sx[1] : tpl.ch.sx[0], age: lo + (seed >>> 4) % (hi - lo + 1), occupation, districtShort: 'Gwanak', plan: [] };
    const arch = pickCitizenArchetype(npc), hM = realHs(npc, seed, 1.68) * 1.68;
    const avatar = citizenAvatar(npc, arch, seed, hM);
    if (STUDENT_ROLES.has(role) || (role === 'grad' && seed % 2)) dressStudent(avatar, seed);
    a = { npc, arch, avatar, hM, hs: hM / 1.68, hs0: seed, spd: realSpd(npc), p: (seed % 1000) / 1000, gesture: 'none', wt: 0, grT: 0, hdY: 0, pq: .5, wf: 1 };
    agents.set(key, a); return a;
  }
  const npcAgent = n => agentFor(n, n.arch || 'fresh', 'gwanak-campus-' + n.id);

  // 캠퍼스 NPC의 걸음(속도, 비켜 가기, 인사)은 KO-OP 시민 규칙을 쓴다. 경로와 목적지는 관악 것이 정한다
  const canStep = (x, z) => Number.isFinite(x) && Number.isFinite(z) && (!G.walkable || G.walkable(x, z)) && !(G.buildingAt && G.buildingAt(x, z));
  const flow = pedestrianFlow(canStep);
  let seconds = 0, active = [];
  function planOf(n) {
    const classify = b => b === n.home ? ['home_rest', 'home', 1] : b === 'LUNCH' || b === n.pref ? ['lunch_local', 'work', 1] : b === 'WANDER' ? ['park_leisure', 'leisure', 0] : ['work_focus', 'work', 1];
    return (n.sched || []).filter(s => Number.isFinite(s.h0) && Number.isFinite(s.h1) && s.h1 > s.h0).map(s => { const [activity, key, inside] = classify(s.b); return [s.h0, s.h1, activity, key, 1, inside, activity]; }).sort((a, b) => a[0] - b[0]);
  }
  function beginFrame(npcs, dt) {
    if (!(dt > 0)) return;
    seconds += dt;
    const hour = G.hourOf(), day = G.dayIdx?.() || 0, wet = /rain|snow/.test(weatherMode());
    active = [];
    for (const n of npcs) {
      if (!n.vis || n.loc || n.contactActive || !n.obj || Math.hypot(n.x - P.x, n.z - P.z) > 260) continue;
      const a = npcAgent(n);
      if (a.sched !== n.sched || a.day !== day) { a.sched = n.sched; a.day = day; a.npc.plan = planOutings(planOf(n), a.hs0, day, a.npc.age); }
      if (a.minute !== Math.floor(hour * 60)) {
        a.minute = Math.floor(hour * 60); a.row = planAt(a.npc, hour); a.needs = dailyNeeds(a.npc, hour);
        a.pq = clamp(.48 + (.5 - a.needs.ene) * .35, 0, 1);
        const p = n.path?.at(-1), dist = p ? Math.hypot(p[0] - n.x, p[1] - n.z) : 0;
        schedulePace(a, a.row, hour, dist);
      }
      a.x = n.x; a.z = n.z; a.y = n._hy ?? n.obj.position.y; a.yaw = n.obj.rotation.y;
      a.activity = n.path?.length ? 'commute_transit' : a.row?.[2] || 'park_leisure';
      a.wt = n.path?.length ? 0 : 100; a.talkT = n.bubT > 0 ? 1 : 0; a._wet = wet;
      active.push(a);
    }
    flow.frame(active, dt); stepNeighborGreeting(active, seconds, dt, { maxDistM: 2.3, maxPairs: 2 });
  }
  function walk(n, dt) {
    if (!(dt > 0) || !n.path?.length) return false;
    const a = agents.get(n); if (!a?._walk || !active.includes(a)) return false;
    if (a.grT > 0) return true;
    const [tx, tz] = n.path[0], dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
    if (d < .001) { n.x = tx; n.z = tz; n.path.shift(); return true; }
    const fx = dx / d, fz = dz / d; a._tx = tx; a._tz = tz;
    const speed = streetPace(a, dt, a._wet, Math.hypot(n.x - P.x, n.z - P.z) < 2.6, fx, fz);
    if (speed * dt >= d) { n.x = tx; n.z = tz; n.path.shift(); return true; }
    const w = flow.steer(a, fx, fz, speed, dt);
    const s = Math.min(d, speed * dt * w.scale), x = n.x + w.fx * s, z = n.z + w.fz * s;
    if (d > 1 && s > 0 && canStep(x, z) && Math.hypot(tx - x, tz - z) < d) { n.x = x; n.z = z; return true; }
    if (w.scale < .05 && !w.yielding) return true;
    const step = Math.min(d, speed * dt * (w.yielding ? .3 : Math.max(.1, w.scale)));
    n.x += fx * step; n.z += fz * step; return true;
  }

  // 다른 모듈이 만드는 옛 인형(G.person, ASSETS.makePerson)은 자리와 충돌 판정용으로만 남기고 보이지 않게 한다
  const extra = new Set(), known = new Set();
  const isCylinderPerson = o => {
    if (!o?.isGroup || !o.children || o.children.length < 2) return false;
    let cyl = false, sph = false;
    for (const c of o.children) { if (!c.isMesh) continue; if (c.geometry?.type === 'CylinderGeometry' && c.position.y > .3 && c.position.y < 1) cyl = true; else if (c.geometry?.type === 'SphereGeometry' && c.position.y > 1.1 && c.position.y < 1.6) sph = true; }
    return cyl && sph;
  };
  if (typeof G.person === 'function' && !G.person.__koop) {
    const orig = G.person;
    const wrapped = function (...args) { const g = orig.apply(this, args); if (g) { hidePlaceholders(g); g.userData._oldPerson = true; extra.add(g); } return g; };
    wrapped.__koop = true; G.person = wrapped;
  }
  function wrapMakePerson() {
    const A = window.ASSETS; if (!A || typeof A.makePerson !== 'function' || A.makePerson.__koop) return;
    const orig = A.makePerson;
    const w = function (...args) { const g = orig.apply(this, args); try { if (g?.userData?.rig) extra.add(g); } catch {} return g; };
    w.__koop = true; A.makePerson = w;
  }
  const rigKids = g => { let n = 0; for (const c of g.children) if (c.userData?.rig) n++; return n; };
  const shown = o => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === G.scene) return true; } return false; };
  function ownedElsewhere(h) {
    const p = h.parent; if (!p) return false;
    if (h.userData?.rig && extra.has(p) && rigKids(p) === 1) return true;
    if (h.userData?.noAvatar || p.userData?.noAvatar) return true;
    if (p === P.obj || p.userData?.model === h) return true;
    const peers = window.__net?.avatars?.();
    if (peers) for (const a of peers) if (a && (a.root === p || a.body === h)) return true;
    return false;
  }
  function sweep() {
    known.clear(); known.add(P.obj);
    for (const n of G.npcs || []) if (n?.obj) known.add(n.obj);
    for (const hk of window.ASSETS?.hikers || []) if (hk?.o) known.add(hk.o);
    for (const a of window.__net?.avatars?.() || []) if (a?.root) known.add(a.root);
    const visit = (o, depth) => {
      if (!o || o.userData?.koop || known.has(o) || o.userData?.noAvatar) return;
      if (o.userData?.rig && !o.userData.contactPose) {
        banish(o);
        extra.add(o.parent && o.parent !== G.scene && !known.has(o.parent) && rigKids(o.parent) === 1 ? o.parent : o); return;
      }
      if (isCylinderPerson(o)) { hidePlaceholders(o); extra.add(o); return; }
      if (depth < 2 && o.children?.length && o.children.length < 20) for (const ch of o.children) if (ch.isGroup) visit(ch, depth + 1);
    };
    for (const ch of G.scene.children) if (ch.isGroup) visit(ch, 0);
  }

  const limits = () => low() ? { npc: 9, peer: 4, range: 55 } : { npc: 22, peer: 10, range: 95 };
  const dressed = new Map(), loading = new Set(), retryAt = new WeakMap(), scratch = new T.Vector3();
  let building = 0, choose = 0, sweepT = 0, lastSceneN = -1, frameNo = 0;
  const B36 = /^[vw][0-9a-z]{15}$/;
  function peerProfile(a) {
    const l = a.c?.look || {};
    for (const t of [l.av1, l.av2, l.av3]) if (typeof t === 'string' && B36.test(t)) { const p = mgr.untok(t); if (p) return { p, key: t }; }
    const ag = agentFor(a.root, a.c?.role === 'prof' ? 'prof' : a.c?.role === 'staff' ? 'staff' : 'student', 'peer:' + a.id);
    return { p: ag.avatar, key: 'seed:' + a.id };
  }
  function profileOf(c) {
    if (c.kind === 'peer') return peerProfile(c.obj);
    if (c.kind === 'npc') return { p: npcAgent(c.obj).avatar, key: 'npc' };
    if (c.kind === 'hiker') return { p: agentFor(c.obj, 'hiker', 'hiker:' + c.idx).avatar, key: 'hiker' };
    const role = c.host.userData?.kind || c.host.userData?.role || 'fresh';
    return { p: agentFor(c.host, role, 'extra:' + c.host.uuid).avatar, key: 'extra' };
  }
  function candidates() {
    const out = [], cp = G.camera.position, L = limits();
    // nearestTalkable(6) uses player distance. A long zoom or people behind
    // the player must not crowd the nearest conversation partner out of the cap.
    const walking = !P.inside && !P.riding;
    const target = walking && window.SpecialNPC?.talkTarget;
    let partner = null, special = null, closest = 6 * 6;
    for (const a of window.__net?.avatars?.() || []) {
      if (!a?.root?.visible || !a.body || !a.root.parent || NONHUMAN()[a.c?.role]) continue;
      if (a.body.visible) { a.body.visible = false; }
      if (a.veh || a.c?.inside) continue;
      a.root.getWorldPosition(scratch);
      out.push({ kind: 'peer', key: a.root, host: a.root, obj: a, d: scratch.distanceTo(cp) });
    }
    for (const n of G.npcs || []) {
      if (!n?.obj?.parent) continue;
      const m = n.obj.userData.model;
      if (m) banish(m); hidePlaceholders(n.obj);
      if (!n.obj.visible) continue;
      n.obj.getWorldPosition(scratch);
      const item = { kind: 'npc', key: n.obj, host: n.obj, obj: n, d: scratch.distanceTo(cp) };
      out.push(item);
      if (walking && n.vis) {
        const x = n.x - P.x, z = n.z - P.z, d2 = x*x + z*z;
        if (d2 < closest) { partner = item; closest = d2; }
      }
    }
    (window.ASSETS?.hikers || []).forEach((hk, idx) => {
      if (!hk?.o?.parent || hk.contactActive) return;
      banish(hk.o); hk.o.getWorldPosition(scratch);
      out.push({ kind: 'hiker', key: hk.o, host: null, obj: hk, idx, d: scratch.distanceTo(cp) });
    });
    for (const h of extra) {
      if (!h.parent) { if (!h.userData?.rig || (h.userData._avSeen = (h.userData._avSeen || 0) + 1) > 40) extra.delete(h); continue; }
      if (ownedElsewhere(h)) { extra.delete(h); continue; }
      if (!h.userData?.rig && rigKids(h) > 1) { extra.delete(h); for (const c of h.children) if (c.userData?.rig) extra.add(c); continue; }
      if (h === P.obj || !shown(h)) continue;
      hidePlaceholders(h); if (h.userData?.rig) banish(h); for (const ch of h.children) if (ch.userData?.rig) banish(ch);
      h.getWorldPosition(scratch);
      const item = { kind: 'extra', key: h, host: h, obj: h, d: scratch.distanceTo(cp) };
      out.push(item);
      // The special NPC can be represented by its group or by the body under it.
      if (target && (h === target || h.parent === target)) special = item;
    }
    const near = (o, r) => o === special || o === partner || o.d < r * (dressed.has(o.key) ? 1.15 : 1);
    const rank = o => o === special ? -2 : o === partner ? -1 : o.d * (dressed.has(o.key) ? .85 : 1);
    const order = (a, b) => rank(a) - rank(b);
    return out.filter(o => o.kind === 'peer' && near(o, L.range * 1.3)).sort(order).slice(0, L.peer)
      .concat(out.filter(o => o.kind !== 'peer' && near(o, L.range)).sort(order).slice(0, L.npc));
  }
  function valid(r) {
    if (r.kind === 'peer') return !!(r.obj.root?.visible && r.obj.root.parent && !NONHUMAN()[r.obj.c?.role] && !r.obj.veh);
    if (r.kind === 'hiker') return !!(r.obj.o?.parent && !r.obj.contactActive);
    return !!(r.host?.parent && shown(r.host));
  }
  // 몸을 붙일 곳: NPC, 멀티 상대는 자기 묶음 아래. 등산객과 묶음 안 인형은 장면에 두고 매 프레임 자리를 맞춘다
  function attach(r) {
    const o = r.d.obj;
    if (r.kind === 'peer' || r.kind === 'npc' || (r.kind === 'extra' && !r.host.userData?.rig)) {
      const h = r.kind === 'peer' ? r.obj.root : r.host;
      h.add(o); r.follow = null;
      const s = h.scale; o.scale.set(r.base.x / (s.x || 1), r.base.y / (s.y || 1), r.base.z / (s.z || 1)); o.position.set(0, r.foot / (s.y || 1), 0);
      o.rotation.set(0, r.kind === 'peer' ? (r.obj.yaw || 0) - (r.obj.root.rotation.y || 0) : 0, 0);
    } else {
      r.follow = r.kind === 'hiker' ? r.obj.o : r.host;
      (r.kind === 'extra' ? r.host.parent : G.scene).add(o);
    }
  }
  function place(r) {
    const f = r.follow; if (!f) { if (r.kind === 'peer') r.d.obj.rotation.y = (r.obj.yaw || 0) - (r.obj.root.rotation.y || 0); return; }
    r.d.obj.position.set(f.position.x, f.position.y + r.foot, f.position.z); r.d.obj.rotation.y = f.rotation.y;
  }
  function dress(c) {
    if (dressed.has(c.key) || loading.has(c.key) || building || (retryAt.get(c.key) || 0) > performance.now()) return false;
    const { p, key } = profileOf(c);
    loading.add(c.key); building++;
    const still = () => wanted.has(c.key);
    mgr.makeDouble(p, { stillNeeded: still, batchOutfit, deferFace: true }).then(d => {
      if (!d) return;
      if (!still() || !valid({ ...c })) { d.dispose(); return; }
      d.obj.userData.koop = true; d.obj.name = 'koop-person';
      const r = { d, kind: c.kind, key: c.key, obj: c.obj, host: c.host, idx: c.idx, look: key, base: d.obj.scale.clone(), foot: d.obj.position.y, last: new T.Vector3(), first: true, acc: 0, speed: 0, lookT: .5 };
      attach(r); place(r); dressed.set(c.key, r);
    }).catch(e => { retryAt.set(c.key, performance.now() + 10000); console.warn('[KOOP avatar] crowd', e?.message || e); })
      .finally(() => { loading.delete(c.key); building--; });
    return true;
  }
  function undress(key) { const r = dressed.get(key); if (!r) return; dressed.delete(key); r.d.obj.removeFromParent(); r.d.dispose(); }
  let wanted = new Set();
  function animate(r, dt, dist) {
    place(r);
    // 거리별로 뼈 계산을 줄인다: 25m 안 매 프레임, 55m 안 두 번에 한 번, 그 밖 네 번에 한 번
    const stride = dist < 25 ? 1 : dist < 55 ? 2 : 4;
    r.acc += dt; if (stride > 1 && frameNo % stride) return;
    const sdt = Math.min(.25, r.acc); r.acc = 0;
    if (r.kind === 'peer' && (r.lookT -= sdt) <= 0) {
      r.lookT = .5; const k = peerProfile(r.obj).key;
      if (k !== r.look) { undress(r.key); return; }
    }
    if (r.kind === 'hiker') { const day = G.hourOf() >= 6.5 && G.hourOf() < 18; r.d.obj.visible = day; if (!day) return; }
    const src = r.follow || (r.kind === 'peer' ? r.obj.root : r.host);
    src.getWorldPosition(scratch);
    if (r.first) { r.last.copy(scratch); r.first = false; }
    const moved = Math.hypot(scratch.x - r.last.x, scratch.z - r.last.z); r.last.copy(scratch);
    const v = moved < 30 ? moved / Math.max(sdt, 1e-3) : 0;
    r.speed += (v - r.speed) * Math.min(1, sdt * 6);
    let spd = 0;
    if (r.kind === 'peer') spd = r.speed > 11 ? RUN : r.speed > .4 ? WALK : 0;
    else if (moved > .004) spd = clamp(r.speed / WORLD_K, .9, 2.1);
    const n = r.kind === 'npc' ? r.obj : null;
    if (n && dist < (low() ? 16 : 28)) {
      // 가까운 캠퍼스 NPC는 KO-OP 시민 동작(잔동작, 고개 돌리기, 인사)까지 입힌다
      const a = npcAgent(n), moving = spd > 0;
      a.x = scratch.x; a.z = scratch.z; a._gy = scratch.y; a.yaw = n.obj.rotation.y;
      a.wt = moving ? 0 : 100; a.talkT = n.bubT > 0 ? 1 : 0; a.wv = a.grT > .8 ? 1 : 0;
      try {
        a.gesture = idleCue(a, sdt, moving || !!a.talkT || a.grT > 0, /rain|snow/.test(weatherMode()), G.hourOf());
        stepGait(a, moving ? spd * sdt : 0, sdt, moving);
        let target = 0;
        if (a.grW) target = clamp(angle(Math.atan2(a.grW.x - a.x, a.grW.z - a.z), a.yaw), -1.05, 1.05);
        else if (Math.hypot(P.x - a.x, P.z - a.z) < 4) { const h = angle(Math.atan2(P.x - a.x, P.z - a.z), a.yaw); if (Math.abs(h) < 1.25) target = h; }
        a.hdY += (target - a.hdY) * Math.min(1, sdt * 3.5);
        r.d.step(sdt, a.gaitSpeed || 0, a.wv > 0 ? 'wave' : undefined, a);
        return;
      } catch (e) { /* 시민 동작이 맞지 않는 몸은 기본 걷기로 */ }
    }
    r.d.step(sdt, spd);
  }

  /* ---------------- 실내(rooms.js) 손님과 나 ---------------- */
  async function roomActor(visitor, stillNeeded) {
    const p = visitor ? agentFor(visitor, visitor.role === 'prof' ? 'prof' : 'fresh', 'host:' + (visitor.key || visitor.role)).avatar : undefined;
    // The room has a different WebGL context. Keep the face mesh instead
    // of sampling the outdoor renderer's private texture.
    const d = await mgr.makeDouble(p, { batchOutfit, stillNeeded, deferFace: true });
    if (!d) return null;
    const obj = new T.Group(); obj.add(d.obj); obj.visible = false;
    return { obj, pose(x, z, yaw, moving, visible, dt, waving) {
      obj.visible = visible; if (!visible) return;
      obj.position.set(x, 0, z); obj.rotation.y = yaw;
      d.step(dt, moving ? WALK : 0, waving ? 'wave' : undefined);
    }, release() { obj.removeFromParent(); d.dispose(); } };
  }

  /* ---------------- 꾸미기 창 카메라 ---------------- */
  let wasOpen = false;
  const look = new T.Vector3();
  function frameCamera(camera) {
    const open = mgr.wardrobeOpen;
    if (open) {
      // 1인칭이나 셔틀 탑승 중에는 게임이 매 프레임 몸을 숨긴다. 미리보기에서만 몸을 보인다.
      // 탑승 동작 중에는 몸이 버스 문까지 걸어가므로 지도 좌표와 잠시 다르다.
      if (P.obj) { P.obj.visible = true; look.copy(P.obj.position); }
      else look.set(P.x, 0, P.z);
      look.y += 1.6;
      const yaw = st.camYaw, dist = st.camDist || 2.6;
      camera.position.set(look.x + Math.sin(yaw) * dist, look.y, look.z + Math.cos(yaw) * dist);
      camera.lookAt(look); camera.updateProjectionMatrix();
    } else if (wasOpen) camera.updateProjectionMatrix();
    wasOpen = open;
  }
  // 꾸미는 동안 캔버스를 끌면 관악 카메라 대신 KO-OP 미리보기만 돈다. 걷기 키도 막는다
  addEventListener('pointerdown', e => { if (mgr.wardrobeOpen && e.target?.id === 'c') e.stopPropagation(); }, true);
  addEventListener('pointermove', e => { if (mgr.wardrobeOpen && e.target?.id === 'c') e.stopPropagation(); }, true);

  /* ---------------- 한 프레임 ---------------- */
  function step(rawDt) {
    const dt = Math.min(.1, Math.max(0, Number(rawDt) || 0));
    if (dt <= 0) return;
    frameNo++;
    const h = G.hourOf?.() ?? 12; env.tod = h < 6 || h >= 19 ? 'night' : h >= 17 ? 'sunset' : 'day';
    wrapMakePerson();
    stepPlayer(dt);
    const sn = G.scene.children.length;
    if ((sweepT -= dt) <= 0 || sn !== lastSceneN) { sweepT = 2; lastSceneN = sn; sweep(); }
    if ((choose -= dt) <= 0) {
      const pick = candidates(); wanted = new Set(pick.map(c => c.key));
      for (const k of [...dressed.keys()]) if (!wanted.has(k)) undress(k);
      let more = false;
      for (const c of pick) { if (dressed.has(c.key) || loading.has(c.key)) continue; if (!dress(c)) { more = true; break; } }
      choose = more ? .12 : .3;
    }
    const paused = G.speed === 0, cp = G.camera.position;
    for (const [k, r] of dressed) {
      if (!valid(r)) { undress(k); continue; }
      if (paused && r.kind !== 'peer') { place(r); continue; }
      const p = r.follow ? r.follow.position : (r.kind === 'peer' ? r.obj.root.position : r.host.position);
      animate(r, dt, p.distanceTo(cp));
    }
  }
  return { ...api, step, beginFrame, walk, roomActor, frameCamera,
    get dressed() { return [...dressed.values()].map(r => ({ kind: r.kind, clip: r.d.obj.visible })); }, host };
}

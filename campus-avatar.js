/* 통합 스켈레탈 캐릭터 시스템 (campus-avatar.js)
   - 원본: yj-yu/kaist-rpg@7c7c30600a2aee082c7ac619340b1f3f1d022389 (Quaternius Ultimate Modular Men/Women CC0 + three.js r160 GLTFLoader MIT).
   - 플레이어, 가까운 멀티 상대, 캠퍼스 NPC와 등산객이 같은 62관절 리그와 의상 코드를 쓴다.
   - assets.js는 비인간 역할과 종전 외형을 맡는다. 저장 키 etaverse.avatar.v1. */
(function(){
 "use strict";
 const T=window.THREE;
 if(!T)return;
 /* KoreaWorld motion controller, yj-yu/koreaworld-rpg@04c13156ff0faea3ea36a3091f818b8f36478954
    public/avatar/avatar-motion.js (blob 499843d4ecc489e52498d3cf47cefb6a6b897ade).
MIT License

Copyright (c) 2026 Youngjae Yu and SeoulWorld RPG Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
 */
 // KO-OP motion vendor begins
 const KoreaMotion=(()=>{
// 아바타 절차 모션(점프, 낙하, 착지, 앉기, 걷기 기울기, 가만히 있을 때 잔동작)과 모션 크리틱
// avatar.js가 클립(Idle/Walk/Run)을 돌린 뒤 overlay(ins)로 덧입힌다. 브라우저 없이 tests/avatar-motion.mjs가 같은 코드를 시험한다.
const { max: Mx, min: Mn, abs: Ma, hypot: Mh, floor: Mf, random: Mrnd0, sin: Ms, cos: Mc, PI } = Math;
const PB = ['UpperArmL', 'UpperArmR', 'LowerArmL', 'LowerArmR', 'UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'Torso', 'Head', 'FootL', 'FootR', 'WristL', 'WristR'];

// Walk and Run contact the ground with the same foot at phases .10 and .50
// in both shipped animation sets. Match fractional cycles, including the fade.
function switchClip(ins, key, rate = 1) {
  const next = ins.ac[key] || ins.ac.idle;
  if (!next) return;
  const name = ins.ac[key] ? key : 'idle';
  if (ins.cl === name) { next.setEffectiveTimeScale(rate); return; }
  const old = ins.ac[ins.cl];
  next.reset().setEffectiveTimeScale(rate).setEffectiveWeight(1).play();
  if (old && old !== next) {
    if ((ins.cl === 'walk' && name === 'run') || (ins.cl === 'run' && name === 'walk')) {
      const a = old.getClip().duration, b = next.getClip().duration;
      next.time = ((old.time / a + (name === 'run' ? .4 : .6)) % 1) * b;
      old.setEffectiveTimeScale(rate * a / b);
    }
    old.crossFadeTo(next, .16, false);
  }
  ins.cl = name;
}

// Quaternius feet have independent Root tracks. Preserve the bind-space
// ankle socket when blending clips and applying a crouch or landing pose.
function bindAnkles(pb) {
  return [0, 1].map(i => {
    const shin = pb[6 + i], foot = pb[10 + i];
    return shin && foot ? shin.worldToLocal(foot.getWorldPosition(foot.position.clone())) : null;
  });
}

function createMotion(THREE, opt = {}) {
  const Mrnd = opt.random || Mrnd0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const _m = new THREE.Matrix4(), _r = [new THREE.Matrix4(), new THREE.Matrix4()], _pq = new THREE.Quaternion(), _aq = new THREE.Quaternion(), _iq = new THREE.Quaternion();
  // 부모 기준으로 바꾼 월드 축 회전: 뼈 로컬 축이 어떻게 놓였든 몸 기준으로 같은 방향으로 돈다
  const rotW = (b, axis, ang) => { if (!ang || !b) return; b.parent.getWorldQuaternion(_pq); _aq.setFromAxisAngle(axis, ang); b.quaternion.premultiply(_iq.copy(_pq).invert().multiply(_aq).multiply(_pq)); };
  // 절차 모션: 클립(Idle/Walk/Run) 위에 몸의 앞,옆,위 축(월드)으로 덧입힌다. 팔다리 로컬 축은 좌우와 체형마다 달라서
  // 로컬 오일러 부호만 뒤집으면 한쪽 팔이 몸 안으로 파고든다. 그래서 팔, 몸통, 머리, 다리 모두 몸 기준 축으로 돌린다.
  // mo: air 공중 시간, vy 수직 속도, jv 점프 종류, lead 앞발, landS 착지 세기, still 가만히 선 시간, fid 지금 하는 잔동작
  const mo = { air: 0, vy: 0, fallW: 0, jumpW: 0, landT: 0, landD: .32, landS: 1, hitT: 0, t: 0, force: null, sitT: 0, sitW: 0, jv: 0, lead: 0,
    still: 0, idleW: 0, swW: 0, swB: 0, swC: 0, swPh: 0, pit: 0, fid: null, fidN: 5, fid0: '', look: [0, 0], lookC: [0, 0], lookN: 2, moveW: 0, runW: 0, yaw: null, turn: 0, sym: false };
  const ease = (a, b, k) => a + (b - a) * Mn(1, k), sm = x => (x = Mn(1, Mx(0, x)), x * x * (3 - 2 * x)), cl1 = x => Mn(1, Mx(-1, x));
  const _Fw = V3(), _Rt = V3(), _Up = V3(0, 1, 0), _d = V3(), _ax = V3(), _p1 = V3(), _p2 = V3(), _tg = V3();
  // 포즈: a 팔 [바깥으로, 앞으로, 팔꿈치, 아래팔 목표 위쪽, 안쪽, 뒤쪽] (0 왼팔, 1 오른팔), to,hd [숙임, 돌림, 기울임], F 허벅지 앞, K 무릎, dy 엉덩이 높이
  const P = { a: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], to: [0, 0, 0], hd: [0, 0, 0], F: [0, 0], K: [0, 0], dy: 0 };
  const clrP = () => { for (const a of P.a) a.fill(0); P.to.fill(0); P.hd.fill(0); P.F.fill(0); P.K.fill(0); P.dy = 0; };
  function addP(w, q) {
    if (!(w > 1e-3)) return;
    if (q.a) for (let i = 0; i < 2; i++) if (q.a[i]) for (let j = 0; j < 6; j++) P.a[i][j] += (q.a[i][j] || 0) * w;
    for (const k of ['to', 'hd']) if (q[k]) for (let j = 0; j < 3; j++) P[k][j] += (q[k][j] || 0) * w;
    for (const k of ['F', 'K']) if (q[k]) for (let j = 0; j < 2; j++) P[k][j] += (q[k][j] || 0) * w;
    if (q.dy) P.dy += q.dy * w;
  }
  const both = a => [a, a];
  // 가만히 서 있을 때 가끔 하는 잔동작: 이름: [길이 초, 포즈(u 진행 0~1, t 시간, s 좌우 +-1)]
  const swipeTime = t => t - (t < 2.5 ? 1.55 : 3.05);
  const swipe = t => {
    const x = swipeTime(t);
    return sm(x / .21) * sm((.53 - x) / .32);
  };
  const FIDS = {
    phone: [5.2, (u, t) => {
      const scroll = swipe(t), read = sm((t - .3) * 2) * sm((4.9 - t) * 2);
      return { a: [[.02, .83, 1.84, .44, .64], [.01, .62 + scroll * .08, 1.9, .28 + scroll * .31, 1.01]],
        hd: [.38 * read - scroll * .045, .08, -.035], to: [.1, .035, 0] };
    }],
    shade: [3.1, (u, t, s) => {
      const turn = s * .28 * Ms(PI * 2 * u);
      return { a: [[.4, 2.58, 2.4, 2.95, 3.1], null], hd: [-.21, turn, -.06], to: [-.04, .6 * turn, 0] };
    }],
    sleeve: [2.6, (u, t) => {
      const pull = .5 - .5 * Mc(10 * t);
      return { a: [[.06, .57, 1.65, -.12, .68], [.08, .63 + .19 * pull, 1.8, .12, 1.82 - .35 * pull]],
        hd: [.48, .19, .09], to: [.08, .12, 0] };
    }],
    breathe: [3.5, u => {
      const lift = Ms(PI * u) ** 2;
      return { a: both([.15 * lift, -.16 * lift, .1]), to: [-.12 * lift, 0, 0], hd: [-.23 * lift, 0, 0] };
    }],
    watch: [2.6, (u, t) => ({ a: [[.25, .65, 1.9, .3, 1.3, .1], null], hd: [.45, .3, 0], to: [.06, .08, 0] })],
    scratch: [2.3, (u, t) => ({ a: [null, [1.7, .45, 2.4, 1.6, 1.1 + Ms(t * 17) * .25]], hd: [.12, 0, -.14] })],
    stretch: [2.8, (u, t) => ({ a: both([2.75, .15, .12]), to: [-.12, 0, 0], hd: [-.32, 0, 0] })],
    look: [3.2, (u, t, s) => ({ to: [0, .3 * s, 0], hd: [-.04, .65 * s * sm(u * 3), 0] })],
    neck: [2.6, u => ({ hd: [.06, 0, Ms(u * PI * 2) * .34] })],
    rub: [2.2, (u, t) => ({ a: [[.05, .35 + Ms(t * 15) * .05, 1.9, .1, 1.2], [.05, .35 - Ms(t * 15) * .05, 1.9, .1, 1.2]], hd: [.22, 0, 0] })],
    hips: [2.8, () => ({ a: both([.58, -.15, 1.6, -.4, 1, 1.4]), to: [-.04, 0, .04] })],
    bounce: [1.9, (u, t) => { const b = .5 - .5 * Mc(t * 9); return { F: [.09 * b, .09 * b], K: [.2 * b, .2 * b], dy: -.04 * b, a: both([.08, .05 * b, .1]) }; }],
    shrug: [1.6, u => { const b = Ms(PI * Mn(1, u * 1.6)); return { a: both([.3 * b, .2 * b, .9 * b, 0, .3]), hd: [-.05 * b, 0, .08 * b] }; }],
  };
  const FIDK = Object.keys(FIDS);
  // 점프 종류: 0 힘껏(두 팔 앞위로 휘두르고 무릎 당김), 1 달리며 한 발 앞(팔은 다리와 엇갈림), 2 만세(두 팔 위로, 발뒤꿈치 엉덩이 쪽)
  function jumpP(v, ph, ld) {
    if (v === 1) {
      const F = [0, 0], K = [0, 0], a = [[.2, 0, .45], [.2, 0, .45]];
      F[ld] = 1.05; K[ld] = .55; F[1 - ld] = -.35; K[1 - ld] = 1.15; a[ld][1] = -.55; a[1 - ld][1] = 1.05; a[1 - ld][2] = .75;
      return { a, F, K, to: [.14, 0, 0], hd: [-.1, 0, 0] };
    }
    if (v === 2) return { a: both([2.35 - .25 * ph, .4, .25]), to: [-.08, 0, 0], hd: [-.3, 0, 0], F: [.18, .18], K: [1.35 - .5 * ph, 1.35 - .5 * ph] };
    const q = 1 - ph; return { a: both([.2 + .6 * q, .45 + 1.6 * ph, .35 + .2 * q]), to: [.08 * ph - .04, 0, 0], hd: [-.12, 0, 0], F: [.2 + .65 * q, .2 + .65 * q], K: [.25 + 1.05 * q, .25 + 1.05 * q] };
  }
  const startJump = (spd, v) => { mo.lead ^= 1; mo.jv = v != null ? v : spd > 2.9 ? 1 : Mrnd() < .3 && mo.jv !== 2 ? 2 : 0; };
  const startFid = (k, s) => {
    if (!k) {
      const game = globalThis.__game;
      const sun = !['night', 'sunset'].includes(game?.env?.tod) && !['rain', 'snow'].includes(game?.weather?.mode);
      const pool = FIDK.filter(x => x !== mo.fid0 && (sun || x !== 'shade'));
      k = pool[Mf(Mrnd() * pool.length)];
    }
    mo.fid = { k, t: 0, s: s || (Mrnd() < .5 ? -1 : 1) }; mo.fid0 = k; };

  // 헤엄 자세. 몸을 눕힌 뒤라 '앞으로 든 팔'(f)은 몸 기준 머리 위쪽이고, 몸통 숙임 축(Rt)은 그대로라 팔돌리기는 f 하나로 된다.
  // 키프레임 [진행, 값] 사이를 부드럽게 잇는다
  const kf = (u, K) => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [u0, a] = K[i - 1], [u1, b] = K[i]; return a + (b - a) * sm((u - u0) / Mx(1e-3, u1 - u0)); } return K[K.length - 1][1]; };
  function swimP(w, wb, wc, ph, t) {
    // 입영(제자리에서 떠 있기): 팔은 옆으로 벌려 물을 누르듯 앞뒤로 젓고, 다리는 번갈아 자전거 페달
    const wt = Mx(0, w - wb - wc);
    if (wt > .01) {
      const a = Ms(t * 4.2), l = Ms(t * 3.1);
      addP(wt, { a: [[1.05, .25 + a * .35, .55, -.4, .2], [1.05, .25 - a * .35, .55, -.4, .2]], F: [.55 + l * .3, .55 - l * .3], K: [1.05 - l * .4, 1.05 + l * .4], hd: [-.12, 0, 0], to: [.04, 0, 0] });
    }
    // 평영: 0~.3 팔을 벌려 바깥으로, .3~.5 가슴 쪽으로 끌어모으고, .5~.7 앞으로 쭉 뻗으며 무릎 접기, .7~.85 발차기, 나머지는 미끄러지기
    if (wb > .01) {
      const f = kf(ph, [[0, 3], [.3, 2.65], [.5, 1.8], [.7, 3], [1, 3]]), o = kf(ph, [[0, .12], [.3, .85], [.5, .35], [.7, .12], [1, .12]]);
      const e = kf(ph, [[0, 0], [.3, .45], [.5, 1.9], [.7, 0], [1, 0]]), K = kf(ph, [[0, .05], [.45, .1], [.68, 1.85], [.84, .05], [1, .05]]), F = kf(ph, [[0, 0], [.45, .05], [.68, .75], [.84, 0], [1, 0]]);
      addP(wb, { a: both([o, f, e, -1, .9]), F: [F, F], K: [K, K], hd: [kf(ph, [[0, -.55], [.4, -.95], [.7, -.5], [1, -.55]]), 0, 0], to: [kf(ph, [[0, 0], [.45, -.22], [.7, 0], [1, 0]]), 0, 0] });
    }
    // 자유형: 두 팔이 반 바퀴 엇갈려 계속 돈다(물속에서 당기고, 등 위로 팔꿈치를 높여 되돌림). 몸은 당기는 팔 쪽으로 구르고, 두 번 저을 때 한 번 숨쉬기로 고개를 돌린다
    if (wc > .01) {
      const arm = u => { const r = u > .5 ? Ms(PI * (2 * u - 1)) : 0; return [.12 + .3 * r, PI - 2 * PI * u, .35 + 1.25 * r, -1, 0]; };
      const kk = Ms(t * 9.5), br = Ms(PI * Mx(0, Mn(1, (ph - .1) / .35))) * (Mf(t * .625) % 2 ? 0 : 1);
      addP(wc, { a: [arm(ph), arm((ph + .5) % 1)], F: [.22 * kk, -.22 * kk], K: [.25 + .2 * kk, .25 - .2 * kk], to: [0, 0, .38 * Ms(2 * PI * ph)], hd: [.1, 0, .9 * br] });
    }
  }

  function buildP(S) {
    clrP();
    const { fallW: fw, jumpW: jw, sitW: sw, t } = mo, lw = mo.landT > 0 ? Ms(PI * Mn(1, mo.landT / mo.landD)) : 0;
    if (fw > .01) {
      const sL = Ms(t * 13) * .45, sR = Ms(t * 13 + 2.1) * .45, pL = Ms(t * 9) * .55;
      // 낙하: 팔은 옆으로 번쩍 들고 허우적, 다리는 자전거 페달처럼 번갈아
      addP(fw, { a: [[1.25 + sL, .25 * Ms(t * 7), .5 + sR], [1.25 + sR, .25 * Ms(t * 7 + 1.3), .5 + sL]], F: [.35 - pL, .35 + pL], K: [.7 - pL * .6, .7 + pL * .6], to: [-.18, 0, 0], hd: [-.25, Ms(t * 5) * .2, 0] });
    }
    if (jw > .01) addP(jw * (1 - fw), jumpP(mo.jv, Mn(1, Mx(0, mo.vy / 7)), mo.lead));
    // 앉기: 허벅지 앞으로 90도, 정강이 아래로, 손은 무릎 쪽(벤치,의자, city-interact가 매 프레임 sit()을 부름)
    if (mo.reach) addP(mo.reach, { a: both([.14, 1.12, .55]), hd: [.08, 0, 0] });
    if (sw > .01) addP(sw, { F: [1.5, 1.5], K: [1.5, 1.5], a: both([.1, .45, .7]), dy: -.45 });
    // 착지: 무릎 굽혀 웅크리고 몸통 앞으로, 팔은 앞으로 내밀어 균형
    if (lw > .01) addP(lw * mo.landS, { a: both([.3, .55, .55]), F: [.7, .7], K: [1.25, 1.25], to: [.32, 0, 0], hd: [-.2, 0, 0], dy: -.2 });
    if (mo.swW > .01) swimP(mo.swW, mo.swB, mo.swC, mo.swPh, t);
    // 걷기,달리기: 빠를수록 앞으로 기울고, 돌 때는 도는 쪽으로 몸을 눕히고 고개를 먼저 돌린다
    const tr = mo.turn * (1 - fw);
    addP(1, { to: [.03 * mo.moveW + .09 * mo.runW, .12 * tr, -.16 * tr * (.4 + mo.runW)], hd: [-.02 * mo.runW, .3 * tr, 0] });
    // 가만히: 숨쉬기, 몸무게 옮기기, 가끔 두리번, 잔동작
    const iw = mo.idleW;
    if (iw > .01) {
      addP(iw, { to: [Ms(t * 1.7) * .018, Ms(t * .31) * .035, Ms(t * .43) * .03], hd: [mo.lookC[1], mo.lookC[0], Ms(t * .37) * .02], a: both([.03 + Ms(t * 1.7) * .02, 0, .08]) });
      const fd = mo.fid && FIDS[mo.fid.k];
      if (fd) { const u = mo.fid.t / fd[0]; addP(iw * sm(mo.fid.t / .45) * sm((fd[0] - mo.fid.t) / .5), fd[1](u, mo.fid.t, mo.fid.s, S)); }
    }
    let n = P.dy * P.dy; for (const a of P.a) for (const v of a) n += v * v; for (const v of [...P.to, ...P.hd, ...P.F, ...P.K]) n += v * v;
    return n > 1e-6;
  }

  // Turn the hand toward a world-space target without assuming the wrist bind axes.
  const aimHand = (wrist, tip, target, weight) => {
    if (!tip) return;
    wrist.getWorldPosition(_p1);
    _d.subVectors(tip.getWorldPosition(_p2), _p1).normalize();
    target.sub(_p1).normalize();
    _ax.crossVectors(_d, target);
    if (_ax.lengthSq() > 1e-6) rotW(wrist, _ax.normalize(), _d.angleTo(target) * weight);
  };

  function overlay(ins, citizen) {
    const [aL, aR, fL, fR, uL, uR, lL, lR, to, hd, ftL, ftR, wL, wR] = ins.pb;
    for (const f of [ftL, ftR]) if (f) f.matrixAutoUpdate = true;
    // 헤엄: 발을 축으로 몸 전체를 앞으로 눕히고(평영 66도, 자유형 80도), 몸 가운데가 제자리에 오게 뒤로 민다
    if (!citizen) { ins.w.rotation.x = mo.pit; ins.w.position.z = -.9 * Ms(mo.pit); }
    ins.m.updateMatrixWorld(true);
    ins.w.getWorldDirection(_Fw); _Fw.y = 0; _Fw.normalize(); _Rt.crossVectors(_Up, _Fw).normalize();
    // 팔이 몸 어느 쪽에 붙었는지(+1 오른쪽 축, -1 반대): 좌우 대칭은 이 부호로만 만든다
    const S = [aL, aR].map((u, i) => u && to ? Math.sign(u.getWorldPosition(_p1).sub(to.getWorldPosition(_p2)).dot(_Rt)) || (i ? -1 : 1) : (i ? -1 : 1));
    ins.S = S;
    const on = buildP(S);
    if (citizen) {
      // 거리 인물의 루트는 길 위의 월드 좌표다. 군중 셰이더와 같은 자세와 시선을 뼈에만 더한다.
      // Driver overlays use the same joint axes and foot correction as seated citizens.
      if (citizen.driverSeat) addP(citizen.driverSeat, { F: [1.36, 1.36], K: [1.1, 1.1], a: both([.13, .85, .65]) });
      if (citizen.knock) addP(1, { a: [[.12, 0, .14], [.15, .72 + .53 * citizen.knock, .96, .65]], to: [.13, -.12, 0] });
      const q = citizen.pq || 0, lean = q < .5 ? -q * .14 : (q - .5) * .44;
      P.to[0] += lean;
      P.hd[0] += lean * .25;
      if (Ma(citizen.hdY || 0) > .01) P.hd[1] = citizen.hdY;
    } else ins.w.position.y = ins.wy + P.dy;
    if (ins.phone) ins.phone.visible = false;
    if (!on && !ins.ankles && !citizen) return;
    // 발 뼈는 Root에 붙은 IK식이라 무릎을 굽혀도 안 따라온다: 덧입히기 전 정강이 기준 상대 행렬을 재 두었다가 다시 붙인다
    const feet = ins.feet ||= [[lL, ftL, ins.ankles?.[0]], [lR, ftR, ins.ankles?.[1]]].filter(([l, f]) => l && f);
    // 팔꿈치와 손목은 폭 보정 전의 동일 배율에서 푼다. 비균일 배율로
    // 회전 축을 추출하면 손끝이 화면 바깥으로 간다. 휴대폰도 같은 부모라
    // 계산을 마친 뒤 폭을 돌려놔도 손과 화면의 상대 위치는 유지된다.
    const scale = ins.w.scale, sx = scale.x, sz = scale.z;
    if (mo.fid?.k === 'phone') scale.x = scale.z = scale.y;
    ins.w.updateMatrixWorld(true);
    feet.forEach(([l, f, socket], i) => {
      _r[i].copy(l.matrixWorld).invert().multiply(f.matrixWorld);
      if (socket) _r[i].setPosition(socket);
    });
    if (to) { rotW(to, _Rt, P.to[0]); rotW(to, _Up, P.to[1]); rotW(to, _Fw, P.to[2]); to.updateMatrixWorld(true); }
    if (hd) { rotW(hd, _Rt, P.hd[0]); rotW(hd, _Up, P.hd[1]); rotW(hd, _Fw, P.hd[2]); }
    [[aL, fL, wL], [aR, fR, wR]].forEach(([u, l, wr], i) => {
      if (!u) return; const [o, f, e, tu, ti, tb] = P.a[i], s = S[i];
      u.parent.updateMatrixWorld(true);
      rotW(u, _Fw, s * o); rotW(u, _Rt, -f);
      if (!l || Ma(e) < 1e-3) return;
      // 팔꿈치: 아래팔이 목표 방향(앞 + 위 tu + 안쪽 ti - 뒤 tb) 쪽으로 접히게 축을 그때그때 구하고, 목표를 지나쳐 꺾이지 않게 e는 최대치로만 쓴다
      u.updateMatrixWorld(true); l.getWorldPosition(_p1); (wr || l.children[0])?.getWorldPosition(_p2);
      _d.subVectors(_p2, _p1).normalize();
      _tg.copy(_Fw).multiplyScalar(1 - tb).addScaledVector(_Up, tu).addScaledVector(_Rt, -s * ti).normalize();
      _ax.crossVectors(_d, _tg); if (_ax.lengthSq() < 1e-4) _ax.crossVectors(_d, _Up);
      if (_ax.lengthSq() > 1e-6) rotW(l, _ax.normalize(), Mn(e, _d.angleTo(_tg)));
    });
    if (mo.fid?.k === 'phone' && wL && mo.idleW > .05) {
      const t = mo.fid.t, lift = sm(t * 4) * sm((FIDS.phone[0] - t) * 4) * mo.idleW;
      if (lift > .01) {
        const phone = ins.phone ||= makePhone(THREE, ins.w);
        phone.visible = true;
        ins.w.worldToLocal(wL.getWorldPosition(phone.position));
        phone.position.x -= .045 * S[0];
        phone.position.y += .075;
        phone.position.z += .037;
        phone.scale.setScalar(lift);
        const stroke = swipe(t);
        phone.rotation.set(.58 - stroke * .06, -.08, -.03);
        const grip = sm((lift - .7) / .3);
        aimHand(wL, wL.getObjectByName('Index3L'), phone.localToWorld(_tg.set(-.035, .05, .024)), grip);
        // Aim the pad, not the last joint, at the glass. As the wrist turns
        // during the swipe, the pad moves about 3 mm closer to the screen.
        // Roll onto the glass just before scrolling, then lift for the return.
        // Keep the pad inside the lower bezel through the idle sway.
        const x = swipeTime(t);
        const touch = .0025 * sm(1 + x / .15) * sm((.3 - x) / .1) * (1 - stroke);
        aimHand(wR, wR?.getObjectByName('Index3R'), phone.localToWorld(_tg.set(.002, -.038 + stroke * .05 + touch, -.014 - .003 * stroke + touch)), grip);
        // Wrap the left thumb around the rim before bending it back onto
        // the glass, clear of the scrolling finger. Targets in phone metres.
        if (!ins.grip) {
          ins.grip = [];
          const bind = (joint, target, weight) => {
            if (joint?.children[0]) ins.grip.push([joint, joint.quaternion.clone(), target, weight]);
          };
          bind(wL.getObjectByName('Thumb1L'), [.074, .018, -.026], 1);
          bind(wL.getObjectByName('Thumb2L'), [.018, .041, -.019], 1);
          const back = [-.02, -.05, .01], rest = [-.1, -.05, -.05];
          for (const name of ['Index', 'Middle', 'Ring', 'Pinky']) {
            bind(wL.getObjectByName(name + '2L'), back, .55);
            if (name !== 'Index') bind(wR?.getObjectByName(name + '2R'), rest, .55);
          }
        }
        for (const [joint, saved, target, weight] of ins.grip) {
          saved.copy(joint.quaternion);
          aimHand(joint, joint.children[0], phone.localToWorld(_tg.fromArray(target)), grip * weight);
        }
        const scroll = sm((t - 1.56) / .32) + sm((t - 3.06) / .32);
        if (phone.userData.scroll !== scroll) {
          const pos = phone.geometry.attributes.position;
          for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
            const y = -.098 + (i + scroll) * .023 + (j === 1 || j >= 4 ? .012 : 0);
            pos.setY(phone.userData.rows + i * 6 + j, Mn(.064, Mx(-.06, y)));
          }
          pos.needsUpdate = true;
          phone.userData.scroll = scroll;
        }
      }
    }
    if (mo.fid?.k === 'sleeve' && wL && wR) {
      const t = mo.fid.t, weight = sm(t / .45) * sm((FIDS.sleeve[0] - t) / .5) * mo.idleW;
      aimHand(wR, wR.getObjectByName('Index3R'), wL.getWorldPosition(_tg).addScaledVector(_Up, .078), weight);
    }
    if (scale.x !== sx || scale.z !== sz) {
      scale.x = sx; scale.z = sz;
      ins.w.updateWorldMatrix(true, false);
    }
    // 다리는 체형마다 로컬 축이 달라 몸 기준 좌우축(월드)으로 돌린다: 허벅지는 앞으로, 정강이는 뒤로 접기
    [[uL, lL], [uR, lR]].forEach(([u, l], i) => { if (!u || !l || (!P.F[i] && !P.K[i])) return; rotW(u, _Rt, -P.F[i]); u.updateMatrixWorld(true); rotW(l, _Rt, P.K[i]); });
    // 오른발 뼈는 거울 행렬이라 decompose하면 뒤집힌다: 행렬을 그대로 넣는다
    feet.forEach(([l, f], i) => { l.updateWorldMatrix(true, false); f.matrix.copy(_m.copy(f.parent.matrixWorld).invert().multiply(l.matrixWorld).multiply(_r[i])); f.matrixAutoUpdate = false; f.matrixWorldNeedsUpdate = true; });
  }

  // 모션 크리틱: 지금 자세를 몸 기준 좌표로 재서 손이 몸통,머리에 파고들었는지, 대칭이어야 할 자세가 한쪽으로 쏠렸는지 본다
  function critique(act) {
    if (!act) return null;
    const [aL, aR, , , , , , , to, hd, , , wL, wR] = act.pb, out = [];
    act.m.updateMatrixWorld(true);
    const o = to.getWorldPosition(V3()), loc = b => { const v = b.getWorldPosition(V3()).sub(o); return [v.dot(_Rt), v.y, v.dot(_Fw)]; };
    const sc = act.w.getWorldScale(V3()).y || 1, hL = wL && loc(wL), hR = wR && loc(wR), H = hd && loc(hd), sh = aL && aR ? Ma(loc(aL)[0] - loc(aR)[0]) : .3 * sc;
    for (const [n, h] of [['L', hL], ['R', hR]]) {
      if (!h) continue;
      // 몸통: 어깨 폭 절반보다 안쪽, 엉덩이에서 가슴 위까지, 앞뒤 두께 안
      if (Ma(h[0]) < sh * .32 && h[1] > -sh * .9 && h[1] < sh * .75 && h[2] > -sh * .3 && h[2] < sh * .28) out.push({ k: 'handInBody', side: n });
      if (H && Math.hypot(h[0] - H[0], h[1] - H[1] - sh * .3, h[2] - H[2]) < sh * .32) out.push({ k: 'handInHead', side: n });
    }
    if (mo.sym && hL && hR) { const dx = Ma(hL[0] + hR[0]), dy = Ma(hL[1] - hR[1]), dz = Ma(hL[2] - hR[2]); if (Mx(dx, dy, dz) > sh * .45) out.push({ k: 'asym', d: +Mx(dx, dy, dz).toFixed(3) }); }
    return { issues: out, hands: { L: hL?.map(v => +v.toFixed(3)), R: hR?.map(v => +v.toFixed(3)) }, shoulder: +sh.toFixed(3), state: { jv: mo.jv, fid: mo.fid?.k || null, sym: mo.sym } };
  }


  // 상태 갱신: 공중, 착지, 앉기, 돌기, 가만히 선 시간과 잔동작. 반환 hold는 Idle 클립을 깔아야 하는지
  function step(dt, state, fleet, spd, busy) {
    mo.reach = state.seat?.reach || 0;
    const f = mo.force;
    // 시험용 강제 모션: 'jump' 'jump:2' 'fall' 'land' 'sit' 'hit' 'fidget:watch' 'swim:0'(입영) 'swim:1'(평영) 'swim:2'(자유형)
    const [fm, fa] = typeof f === 'string' ? f.split(':') : [];
    mo.t += dt;
    // 헤엄(public/swim이 st.swimP를 채운다): k 0 입영, 1 평영, 2 자유형, ph 젓기 진행 0~1
    const sw = fm === 'swim' ? { on: true, k: +fa || 0, ph: (mo.t * [.45, .714, .625][+fa || 0]) % 1 } : state.swimP, inW = !!sw?.on;
    mo.swW = ease(mo.swW, inW ? 1 : 0, dt * 4); mo.swB = ease(mo.swB, inW && sw.k === 1 ? 1 : 0, dt * 2.5); mo.swC = ease(mo.swC, inW && sw.k === 2 ? 1 : 0, dt * 2.5);
    if (sw) mo.swPh = sw.ph;
    mo.pit = mo.swW * (.08 + 1.07 * mo.swB + 1.32 * mo.swC);
    const walkAir = state.mode === 'walk' && !state.onGround && !fleet?.paraOpen && !inW;
    if (walkAir) { if (mo.air === 0) startJump(spd); mo.air += dt; mo.vy = state.vy ?? 0; }
    else if (mo.air > 0) {
      // 짧게 뛰면 살짝, 오래 떨어질수록 깊게 웅크린다
      if (mo.air > .15 && mo.vy < -2.5) { mo.landS = Mn(1.15, .4 + mo.air * .5); mo.landD = mo.landT = .22 + Mn(.2, mo.air * .12); }
      if (mo.vy < -17) mo.hitT = .7; mo.air = 0;
    }
    if (fm === 'jump' && fa != null && mo.jv !== +fa) startJump(0, +fa);
    if (fm === 'land') { mo.landS = 1; mo.landD = .32; mo.landT = .16; }
    mo.landT = Mx(0, mo.landT - (fm === 'land' ? 0 : dt)); mo.hitT = fm === 'hit' ? .3 : Mx(0, mo.hitT - dt);
    const falling = fm === 'fall' || (walkAir && mo.air > .3 && mo.vy < -3), jumping = fm === 'jump' || (walkAir && !falling && mo.vy > 0);
    mo.sitT = fm === 'sit' ? .2 : Mx(0, mo.sitT - dt); mo.sitW = ease(mo.sitW, mo.sitT > 0 ? 1 : 0, dt * 9);
    mo.fallW = ease(mo.fallW, falling ? 1 : 0, dt * 8); mo.jumpW = ease(mo.jumpW, jumping ? 1 : 0, dt * 10);
    // 돌기: 몸 방향 변화량(라디안/초)
    const yw = state.yaw ?? 0; let dy = mo.yaw == null ? 0 : yw - mo.yaw; mo.yaw = yw;
    dy = Math.atan2(Ms(dy), Mc(dy)) / Mx(dt, 1e-3);
    const grounded = state.mode === 'walk' && !walkAir && !fleet?.paraOpen && !inW && mo.swW < .5;
    mo.moving = spd > (mo.moving ? .22 : .35);
    mo.running = spd > (mo.running ? 2.5 : 2.9); // 걷기 1.4, 달리기 5 m/s 사이(Run 클립 제 속도 약 3 m/s)
    mo.moveW = ease(mo.moveW, grounded && mo.moving ? 1 : 0, dt * 5); mo.runW = ease(mo.runW, grounded && mo.running ? 1 : 0, dt * 4);
    mo.turn = ease(mo.turn, grounded ? cl1(dy * .25) * (.35 + .65 * mo.moveW) : 0, dt * 6);
    // 가만히 선 시간이 쌓이면 잔동작을 고르고, 움직이면 바로 풀어 준다
    const idle = grounded && !busy && !mo.moving && !mo.sitT && !mo.landT && !mo.hitT && !jumping && !falling;
    mo.still = idle ? mo.still + dt : 0;
    if (state.gesture !== mo.hint) {
      mo.hint = state.gesture;
      if (idle && Object.hasOwn(FIDS, mo.hint)) {
        startFid(mo.hint);
        mo.still = 1;
        mo.idleW = 1;
      }
    }
    if (fm === 'fidget' && Object.hasOwn(FIDS, fa) && (!mo.fid || mo.fid.k !== fa)) { startFid(fa, 1); mo.still = Mx(mo.still, 1); mo.idleW = 1; }
    mo.idleW = ease(mo.idleW, mo.still > .5 ? 1 : 0, dt * (idle ? 2.5 : 8));
    if (mo.idleW < .05) mo.fid = null;
    else if (mo.fid) { mo.fid.t += dt; if (mo.fid.t > FIDS[mo.fid.k][0]) mo.fid = fm === 'fidget' ? (mo.fid.t = 0, mo.fid) : null; }
    else if (!mo.hint && mo.idleW > .9 && (mo.fidN -= dt) <= 0) { startFid(); mo.fidN = 5 + Mrnd() * 8; }
    if ((mo.lookN -= dt) <= 0) { mo.lookN = 2.2 + Mrnd() * 4; mo.look = Mrnd() < .35 ? [0, 0] : [(Mrnd() - .5) * 1.1, (Mrnd() - .5) * .22]; }
    const lk = mo.fid ? 0 : 1; for (let i = 0; i < 2; i++) mo.lookC[i] = ease(mo.lookC[i], mo.look[i] * lk, dt * 2.2);
    mo.sym = mo.idleW < .1 && mo.moveW < .02 && Ma(mo.turn) < .05 && ((mo.jumpW > .9 && mo.jv !== 1) || mo.landT > 0 || mo.sitW > .9) && mo.fallW < .05;
    return { hold: inW || mo.swW > .05 || walkAir || falling || jumping || mo.landT > 0 || mo.sitT > 0, fly: !!fleet?.paraOpen };
  }
  return { mo, step, overlay, critique, fidgets: FIDK, set force(v) { mo.force = v || null; }, sit() { mo.sitT = .2; } };
}

// 걷기, 달리기 클립의 제 속도(디딘 발이 뒤로 밀리는 속도, 키 1.74/1.61 m 기준으로 잰 값, tests/avatar-motion.mjs가 다시 잰다): 남 걷기 1.34, 달리기 3.02,
// 여 걷기 .97, 달리기 2.23 m/s. 재생 속도 = 실제 속도 / 제 속도라야 발이 미끄러지지 않는다. 범위 밖은 보폭이 달라야 하므로 자른다
const CLIP_V = { m: [1.34, 3.02], f: [.97, 2.23] };
const clipRateOf = (body, spd, run) => Math.min(run ? 2.4 : 1.7, Math.max(run ? .8 : .55, spd / (CLIP_V[body] || CLIP_V.m)[run]));

// 한 시민의 클립 위에 플레이어와 같은 회전, 발목 고정, 호흡과 잔동작을 입힌다.
// 배율은 이동축(z) 기준이다. 짧은 보폭의 인물이 같은 거리를 가려면 발을 더 자주 디딘다.
function stepCitizenMotion(THREE, ins, dt, spd, clip, a) {
  const motion = ins.citizenMotion ||= createMotion(THREE);
  const state = ins.citizenState ||= { mode: 'walk', onGround: true };
  state.yaw = a.yaw;
  state.gesture = a.gesture;
  const busy = a.gesture === 'none' || !!clip || a.talkT > 0 || a.chat || a.grT > 0;
  motion.step(dt, state, null, spd, busy);
  const run = a.gaitMode === 2 || (a.gaitMode == null && motion.mo.running);
  const moving = a.gaitMode == null ? motion.mo.moving : a.gaitMode > 0;
  const key = clip || (moving ? run ? 'run' : 'walk' : 'idle');
  const scale = ins.w.scale.z / ins.sc0;
  const rate = !clip && moving ? clipRateOf(ins.p.body, spd / Mx(.4, scale), +run) : 1;
  const pq = ins.pq ||= ins.pb.map(b => b?.quaternion.clone());
  for (let i = 0; i < pq.length; i++) ins.pb[i]?.quaternion.copy(pq[i]);
  restoreGrip(ins);
  switchClip(ins, key, rate);
  ins.mx.update(dt);
  for (const [bone, v] of ins.sh) bone.scale.copy(v);
  for (let i = 0; i < pq.length; i++) pq[i]?.copy(ins.pb[i].quaternion);
  motion.overlay(ins, a);
}

function restoreGrip(ins) {
  if (ins.phone?.visible && ins.grip) for (const [joint, saved] of ins.grip) joint.quaternion.copy(saved);
}

// One small opaque mesh, built only on first use. Screen faces the owner (-Z).
function makePhone(T, parent) {
  const g = new T.BoxGeometry(.074, .15, .009).toNonIndexed();
  const p = Array.from(g.attributes.position.array), c = p.map((_, i) => [.018, .023, .035][i % 3]);
  g.dispose();
  const rect = (x, y, z, w, h, rgb) => {
    for (const i of [0, 2, 1, 1, 2, 3]) {
      p.push(x + (i & 1) * w, y + (i >> 1) * h, z);
      c.push(...rgb);
    }
  };
  rect(-.033, -.068, -.0046, .066, .136, [.04, .12, .19]);
  const rows = p.length / 3;
  for (let i = 0; i < 7; i++) rect(i % 2 ? -.028 : -.014, -.052, -.0048, .042, .012, i % 2 ? [.48, .64, .8] : [.31, .83, .61]);
  rect(-.011, -.065, -.0048, .022, .002, [.8, .8, .8]);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const phone = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true }));
  phone.name = 'handheld-phone';
  phone.userData.rows = rows;
  parent.add(phone);
  return phone;
}

return {PB,bindAnkles,createMotion,restoreGrip};
 })();
 // KO-OP motion vendor ends
 const L=(ko,en)=>{try{return window.I18N?.L?window.I18N.L(ko,en):ko;}catch(_){return ko;}};
 const SCRIPT_SRC=document.currentScript?.src||location.href;
 const ROOT=new URL("./avatar-assets/",SCRIPT_SRC);
 const KEY="etaverse.avatar.v1", INTRO="etaverse.avatar.intro";
 const PARTS=["head","top","legs","feet"], COLORS=["hair","top","bottom","shoes","skin"];
 const colorOfPart={head:"hair",top:"top",legs:"bottom",feet:"shoes"};
 const names={head:["얼굴","Head"],top:["상의","Top"],legs:["하의","Bottoms"],feet:["신발","Shoes"],hair:["머리 색","Hair color"],bottom:["하의 색","Bottoms color"],shoes:["신발 색","Shoe color"],skin:["피부","Skin"],topc:["상의 색","Top color"]};
 const CAT=window.AvatarCatalog||null;
 const SWATCH={
  hair:["#1d1b1a","#2b211c","#3a2618","#4a3b33","#6b4426","#8d6240","#b18a53","#d9c27a","#e8dec4","#8a8a8a","#d0d4dc","#6a2d3a","#b2443a","#e07a9a","#8c6bbf","#3a528a","#2f7d6e"],
  top:["#f2f2f2","#d8d2c4","#2b2f36","#14161b","#0f0f70","#1a5fb4","#5d8fd6","#2f7d5b","#5a8f4e","#c0392b","#722637","#e9a23b","#e87a4a","#8e5ab5","#d47fa6","#8c6d52"],
  bottom:["#1f2430","#14161b","#344b5e","#4b6d96","#5d5a52","#7a6a55","#d8d2c4","#f0eee8","#3c4a3a","#6b2d2d","#9aa7b8","#4a3b33"],
  shoes:["#f2f2f2","#1d1d1d","#6b4426","#c0392b","#1a5fb4","#7a7a7a","#e9a23b","#2f7d5b","#d8d2c4","#e07a9a"],
  skin:["#f6d7bd","#f1c9a5","#e0b48d","#cead87","#b98d66","#9c7150","#7a5238","#5b3a28"]
 };
 const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};
 const qs=new URLSearchParams(location.search),classic=false;
 const V=(x,y,z)=>new T.Vector3(x,y??x,z??x);
 // FootL/R are independent targets. Scaling the thigh displaces the shin by 5–6 cm.
 const PROP=qs.get("avatarprop")==="real"?null:[[/^Head$/,V(1.28)],[/^UpperArm[LR]$/,V(1.12,1,1.12)]];
 const reshape=inst=>{for(const [b,v] of inst.shape)b.scale.copy(v);};
 const gaitRate=(inst,clip,v,lo,hi)=>{const f=inst?.body==="f",run=clip==="run",nat=run?(f?2.23:2.75):(f?.94:1.16),top=run?1.5:1.45,amp=1+(top-1)*Math.min(1,Math.max(0,(v-nat)/(nat*(run?3:2))));if(inst)inst.strideAmp=amp;return Math.min(hi,Math.max(lo,v/(nat*amp)));};
 const tick=(inst,dt)=>{restoreStride(inst);inst.mixer.update(dt);reshape(inst);stride(inst,dt);};
 const AVATAR_HEIGHT=1.84;

 /* ---------- 목록 ---------- */
 const bodies=new Map(),parts=new Map(),presets=new Map();let order=[],everyday=null,unlocks={};
 const allOpen=true; // 모든 헤어·의상 부품을 처음부터 자유롭게 조합
 const needOf=p=>unlocks[p?.outfit]||0, level=()=>window.__rpg?.lv||1, locked=p=>!allOpen&&needOf(p)>level();
 let clipNames={idle:"Idle",walk:"Walk",run:"Run",interact:"Interact",death:"Death"};
 const url=f=>new URL(f,ROOT).href;
 function register(def={}){
  for(const [id,b] of Object.entries(def.bodies||{}))bodies.set(id,{id,...b,url:url(b.anims)});
  for(const p of def.parts||[]){if(!p.id||!p.file||!PARTS.includes(p.slot))continue;if(!parts.has(p.id))order.push(p.id);parts.set(p.id,{...p,url:url(p.file)});}
  for(const p of def.presets||[])if(p.id)presets.set(p.id,p);
  return true;
 }
 const listFor=(body,slot)=>order.map(id=>parts.get(id)).filter(p=>p.body===body&&p.slot===slot);
 function firstPreset(body){return [...presets.values()].find(p=>!body||p.body===body);}
 const LOCK_LEGS=new Set(["m-casualhoodie","m-beach","f-punk","f-adventurer","f-scifi","f-medieval","f-witch","f-soldier"]);

 /* ---------- 얼굴/헤어/확장 카탈로그 정의 (KAIST와 동일 규격 + 확장) ---------- */
 const FACES=[["원래 눈","Original"],["또렷한 눈","Bright eyes"],["반짝 눈","Sparkly eyes"],["일자눈","Line eyes"],["웃는 눈","Smiling eyes"],["점 눈","Dot eyes"],["윙크","Wink"],["졸린 눈","Sleepy eyes"],
  ["고양이 눈","Cat eyes"],["강아지 눈","Puppy eyes"],["속눈썹","Lashes"],["까만 눈동자","Dark eyes"],["파란 눈동자","Blue eyes"],["초록 눈동자","Green eyes"],["놀란 눈","Surprised"]];
 const BROWS=[["원래 눈썹","Original"],["일자 눈썹","Straight"],["둥근 눈썹","Arched"],["짙은 눈썹","Bold"],["처진 눈썹","Worried"],["올라간 눈썹","Determined"]];
 const MOUTHS=[["입 없음","No mouth"],["미소","Smile"],["고양이 입","Cat mouth"],["활짝 웃음","Big grin"],["오 입","Little o"],["메롱","Tongue out"],["뾰로통","Pout"],["일자 입","Flat"]];
 const CHEEKS=[["맨 볼","Plain"],["볼터치","Blush"],["주근깨","Freckles"],["점","Beauty mark"]];
 const TIES=[["안 묶음","Down"],["똥머리","Top bun"],["양쪽 똥머리","Space buns"],["포니테일","Ponytail"],["양갈래","Pigtails"],["낮은 똥머리","Low bun"]];
 const HAIR_TARGETS=new Set(["m-casualhoodie-head","m-casual2-head","m-suit-head","m-beach-head","m-adventurer-head","m-king-head","f-casual-head","f-suit-head","f-adventurer-head","f-scifi-head","f-soldier-head","f-witch-head"]);
 const GLB_HAIR_STYLES=[
  ["m-casualhoodie-head","짧은 곱슬","Short curls"],["m-casual2-head","보송 곱슬","Fluffy curls"],["m-suit-head","옆 가르마","Side part"],["m-beach-head","삐죽 머리","Spiky"],["m-adventurer-head","덥수룩 머리","Shaggy"],
  ["f-casual-head","단발","Bob"],["f-suit-head","옆 단발","Side bob"],["f-adventurer-head","묶은 머리","Tied back"],["f-soldier-head","긴 생머리","Long straight"],["f-scifi-head","넘긴 머리","Swept back"]];
 const HAIR_STYLES=GLB_HAIR_STYLES.concat(CAT?.PROC_HAIRS||[]);
 const isProcHair=id=>!!(CAT?.isProcHair?.(id));
 const hairSwap=p=>p&&p.hair&&!isProcHair(p.hair)&&p.hair!==p.head&&HAIR_TARGETS.has(p.head)&&GLB_HAIR_STYLES.some(h=>h[0]===p.hair)&&parts.has(p.hair)?p.hair:null;
 const OUTERS=CAT?.OUTERS||[["none","안 입기","None",null,0]];
 const PATTERNS=CAT?.PATTERNS||[["solid","무지","Solid"]];
 const HATS=CAT?.HATS||[["none","없음","None"]];
 const GLASSES=CAT?.GLASSES||[["none","없음","None"]];
 const NECKS=CAT?.NECKS||[["none","없음","None"]];
 const BAGS=CAT?.BAGS||[["none","없음","None"]];
 const HANDS=CAT?.HANDS||[["none","빈손","Empty"]];
 const VARSITY_COLLEGES=CAT?.VARSITY_COLLEGES||[];
 const SLOTS_KEY="etaverse.avatar.slots.v1";

 function normalize(raw){
  raw=raw&&typeof raw==="object"?raw:{};
  let base=presets.get(raw.outfit)||presets.get(raw.preset)||null;
  let body=bodies.has(raw.body)?raw.body:base?.body||firstPreset()?.body||[...bodies.keys()][0];
  if(!base||base.body!==body)base=firstPreset(body)||{};
  const out={version:2,body,preset:presets.has(raw.preset)?raw.preset:base.id||null,colors:{}};
  for(const s of PARTS){const want=parts.get(raw[s]),fallback=parts.get(base[s]);out[s]=want?.body===body&&want.slot===s?want.id:(fallback?.body===body&&fallback.slot===s?fallback.id:listFor(body,s)[0]?.id);}
  const lo=parts.get(out.legs)?.outfit;if(LOCK_LEGS.has(out.body+"-"+lo)&&parts.get(out.feet)?.outfit!==lo){const f=listFor(body,"feet").find(p=>p.outfit===lo);if(f)out.feet=f.id;}
  out.hair=typeof raw.hair==="string"&&HAIR_STYLES.some(h=>h[0]===raw.hair)&&HAIR_TARGETS.has(out.head)?raw.hair:null;
  out.varsity=raw.varsity===true;
  out.outer=OUTERS.some(o=>o[0]===raw.outer)?raw.outer:"none";
  out.pat=PATTERNS.some(o=>o[0]===raw.pat)?raw.pat:"solid";
  out.hat=HATS.some(o=>o[0]===raw.hat)?raw.hat:"none";
  out.glass=GLASSES.some(o=>o[0]===raw.glass)?raw.glass:"none";
  out.neck=NECKS.some(o=>o[0]===raw.neck)?raw.neck:"none";
  out.bag=BAGS.some(o=>o[0]===raw.bag)?raw.bag:"none";
  out.hand=HANDS.some(o=>o[0]===raw.hand)?raw.hand:"none";
  out.hScale=typeof raw.hScale==="number"&&Number.isFinite(raw.hScale)?Math.min(1.12,Math.max(0.88,Math.round(raw.hScale*100)/100)):1;
  out.wScale=typeof raw.wScale==="number"&&Number.isFinite(raw.wScale)?Math.min(1.12,Math.max(0.90,Math.round(raw.wScale*100)/100)):1;
  out.face=Number.isInteger(raw.face)&&raw.face>=0&&raw.face<FACES.length?raw.face:1;
  for(const [k,l] of [["brow",BROWS],["mouth",MOUTHS],["cheek",CHEEKS],["tie",TIES]])out[k]=Number.isInteger(raw[k])&&raw[k]>=0&&raw[k]<l.length?raw[k]:0;
  for(const k of COLORS){const x=raw.colors?.[k];if(typeof x==="string"&&/^#[0-9a-f]{6}$/i.test(x))out.colors[k]=x.toLowerCase();}
  return out;
 }
 function wardrobeParts(draft,slot){
  const list=listFor(draft.body,slot).filter(p=>!locked(p)||p.id===draft[slot]);
  const lo=parts.get(draft.legs)?.outfit;
  return slot==="feet"&&LOCK_LEGS.has(draft.body+"-"+lo)?list.filter(p=>p.id===draft.feet):list;
 }
 const sameParts=(a,b)=>a&&b&&a.body===b.body&&PARTS.every(s=>a[s]===b[s])&&(hairSwap(a)||null)===(hairSwap(b)||null);

 /* ---------- 멀티 인코딩 (KAIST / univ-rpg-template과 동일 포맷) ---------- */
 const c3=h=>h?h.slice(1).match(/../g).map(x=>(parseInt(x,16)>>4).toString(16)).join(""):"zzz";
 const c6=s=>s==="zzz"?undefined:"#"+[...s].map(c=>c+c).join("");
 const idx=id=>order.indexOf(id).toString(36).padStart(2,"0");
 const MAIN=/^a[a-z][0-9a-z]{8}(?:[0-9a-f]{3}|zzz){2}$/,EXTRA=/^aw[0-9a-z](?:[0-9a-f]{3}|zzz){3}[0-9a-z]{0,4}$/,HAIRC=/^ax[0-9a-z]{2,7}$/;
 function axCode(p){const ext=["0",...[p.brow,p.mouth,p.cheek,p.tie].map(v=>((v|0)%36).toString(36))].join("").replace(/0+$/,"");return hairSwap(p)||ext?["ax"+(hairSwap(p)?idx(p.hair):"zz")+ext]:[];}
 function encode(p){if(!p||PARTS.some(s=>order.indexOf(p[s])<0))return [];const c=p.colors;
  return ["a"+p.body+PARTS.map(s=>idx(p[s])).join("")+c3(c.top)+c3(c.hair),"aw"+((p.face|0)+(p.varsity?16:0)).toString(36)+c3(c.bottom)+c3(c.skin)+c3(c.shoes)].concat(axCode(p));}
 function decode(list){
  const a=(list||[]).find(x=>MAIN.test(x)),b=(list||[]).find(x=>EXTRA.test(x));
  if(!a)return null;const raw={body:a[1],colors:{top:c6(a.slice(10,13)),hair:c6(a.slice(13,16))}};
  PARTS.forEach((s,i)=>{raw[s]=order[parseInt(a.slice(2+i*2,4+i*2),36)];});
  const hx=(list||[]).find(x=>HAIRC.test(x));if(hx&&hx.slice(2,4)!=="zz")raw.hair=order[parseInt(hx.slice(2,4),36)];
  if(hx)["brow","mouth","cheek","tie"].forEach((k,i)=>{raw[k]=parseInt(hx[5+i]||"0",36);});
  if(b){const f=parseInt(b[2],36);raw.face=f%16;raw.varsity=f>=16;["bottom","skin","shoes"].forEach((k,i)=>{raw.colors[k]=c6(b.slice(3+i*3,6+i*3));});}
  return normalize(raw);
 }

 const BLACK_HAIR="#1d1b1a",HAIR_MIX=[BLACK_HAIR,BLACK_HAIR,BLACK_HAIR,BLACK_HAIR,BLACK_HAIR,BLACK_HAIR,"#2b211c","#2b211c","#3a2618","#6b4426","#4a3b33"],krHair=n=>HAIR_MIX[(n>>>0)%HAIR_MIX.length];
 const CROWD_FACES=[1,1,2,2,4,9,10,11,11,12];
 const ARCH_OUTFITS={prof:["suit","formal"],admin:["suit","casual"],staff:["worker","casual"],hiker:["adventurer","casual","casualhoodie"],tour:["casual","beach","casual2"]};
 const CROWD_PROC_M=["p-twoblock","p-comma","p-dandy","p-curtain","p-crew","p-wolf","p-slickback","p-shaggy"];
 const CROWD_PROC_F=["p-longwave","p-hime","p-ccurl","p-medium","p-braid","p-highpony","p-halfup","p-messybun","p-lowpony","p-bobwave"];
 const CROWD_OUTERS=["none","none","none","blackpad","whitepad","camelcoat","navycoat","trench","fleece","cardigan","denim","hoodzip","parka","pinkpad"];
 const CROWD_PATS=["solid","solid","solid","stripe","plaid","argyle","houndstooth","denim","rugby","grad","block","campus"];
 const CROWD_HATS=["none","none","none","none","cap","beanie","bucket","beret","headphones"];
 const CROWD_NECKS=["none","none","none","none","lanyard","scarf_cream","scarf_red","tie"];
 const CROWD_BAGS=["none","none","backpack","backpack","tote","cross"];
 const CROWD_HANDS=["none","none","none","none","coffee","tumbler","book"];
 function seeded(seed,arch,hintColors){
  const h=hash(seed),bl=[...bodies.keys()],body=bl[h%bl.length],raw={body,colors:{}};
  const pref=ARCH_OUTFITS[arch]||everyday;
  PARTS.forEach((s,i)=>{let l=listFor(body,s);const e=l.filter(p=>!pref||pref.includes(p.outfit));if(e.length)l=e;
   let j=(h>>>(3+i*5))%l.length;if(l[j]?.outfit==="punk"&&((h>>>(8+i))&7))j=(j+1)%l.length;
   raw[s]=l[j]?.id;});
  const g=hash(seed+"/face"),g2=hash(seed+"/style");
  if(HAIR_TARGETS.has(raw.head)){
   const pickHair=g2&7;
   if(pickHair<4&&CAT){const pl=body==="m"?CROWD_PROC_M:CROWD_PROC_F;raw.hair=pl[(g2>>>3)%pl.length];}
   else if(pickHair<6){const hs=GLB_HAIR_STYLES.filter(x=>x[0][0]===body);raw.hair=hs[(h>>>14)%hs.length][0];}
  }
  raw.face=CROWD_FACES[(h>>>19)%CROWD_FACES.length];
  raw.mouth=[0,0,0,1,1,1,2,4,7,3][g%10];raw.brow=(g>>>4)%3?0:1+(g>>>6)%5;raw.cheek=[0,0,0,0,1,1,2,3][(g>>>9)%8];raw.tie=(!isProcHair(raw.hair)&&(g>>>12)%4===0)?1+(g>>>14)%5:0;
  raw.outer=arch==="grad"&&((g2>>>8)%4===0)?"labcoat":CROWD_OUTERS[(g2>>>8)%CROWD_OUTERS.length];
  raw.pat=raw.outer==="none"?CROWD_PATS[(g2>>>13)%CROWD_PATS.length]:"solid";
  raw.hat=CROWD_HATS[(g2>>>18)%CROWD_HATS.length];
  raw.glass=((g2>>>22)%6===0)?((g2>>>25)%2?"horn":"round"):"none";
  raw.neck=CROWD_NECKS[(g>>>17)%CROWD_NECKS.length];
  raw.bag=CROWD_BAGS[(g2>>>26)%CROWD_BAGS.length];
  raw.hand=CROWD_HANDS[(g>>>22)%CROWD_HANDS.length];
  raw.hScale=0.96+((g>>>26)%9)*0.01;
  raw.varsity=(arch==="fresh"||arch==="senior"||arch==="club")&&raw.outer==="none"&&((g2>>>28)%5===0);
  raw.colors.hair=hintColors?.hair||krHair(h>>>23);
  raw.colors.skin=hintColors?.skin||SWATCH.skin[1+(h>>>26)%5];
  raw.colors.top=hintColors?.top||(raw.varsity?SCHOOL_MAIN:SWATCH.top[(g2>>>5)%SWATCH.top.length]);
  if(hintColors?.bottom)raw.colors.bottom=hintColors.bottom;
  if(hintColors?.shoes)raw.colors.shoes=hintColors.shoes;
  return normalize(raw);
 }

 /* ---------- GLTF 로딩, 스무딩, 재질 캐시, 유휴 풀 ---------- */
 let loader=null,loaderReady=null;
 const files=new Map();
 function ensureLoader(){
  if(loader)return Promise.resolve(loader);
  if(T.GLTFLoader){loader=new T.GLTFLoader();return Promise.resolve(loader);}
  // Multiple outfit pieces request the same loader on the first indoor
  // frame. Share the script's load event, even on slow devices.
  if(loaderReady)return loaderReady;
  loaderReady=new Promise((resolve,reject)=>{
   const existing=document.querySelector('script[src*="gltf-loader.js"]');
   const s=existing||document.createElement("script");
   let timer;
   const finish=()=>{
    clearTimeout(timer);s.removeEventListener("load",finish);s.removeEventListener("error",finish);
    if(T.GLTFLoader){loader=new T.GLTFLoader();resolve(loader);}
    else{if(!existing)s.remove();reject(Error("gltf-loader.js load failed"));}
   };
   s.addEventListener("load",finish);s.addEventListener("error",finish);
   if(!existing){s.src="gltf-loader.js";document.head.appendChild(s);}
   // A script owned by another module might already have failed before
   // the listener was attached. Bound that wait and retry with our own tag.
   else timer=setTimeout(()=>{
    if(T.GLTFLoader)return finish();
    s.removeEventListener("load",finish);s.removeEventListener("error",finish);
    const retry=document.createElement("script");retry.src="gltf-loader.js";
    retry.onload=retry.onerror=finish;document.head.appendChild(retry);
   },15000);
  }).catch(error=>{loaderReady=null;throw error;});
  return loaderReady;
 }
 const fetchGltf=u=>{
  if(!files.has(u))files.set(u,ensureLoader().then(ld=>ld.loadAsync(u)).catch(e=>{files.delete(u);throw e;}));
  return files.get(u);
 };
 const isSkin=n=>/^skin/i.test(n||""),isFace=n=>/^(eye|eyes|eyebrows|brown)$/i.test(n||""),isEyeMat=n=>/^(eye|eyes|brown)$/i.test(n||""),isHairMat=n=>/hair/i.test(n||"");
 function mainMaterial(mesh){
  const g=mesh.geometry,mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];let best=-1,size=-1;
  const groups=g.groups.length?g.groups:[{start:0,count:g.index?g.index.count:g.attributes.position.count,materialIndex:0}];
  for(const gr of groups){const m=mats[gr.materialIndex];if(!m||isSkin(m.name)||isFace(m.name))continue;if(gr.count>size){size=gr.count;best=gr.materialIndex;}}
  return best;
 }
 const paints=new Map();
 function paintFor(src,hex,dark,pat){
  const p=pat&&pat!=="solid"?pat:"";
  const key=src.uuid+"|"+(hex||"")+(dark?"d":"")+(p?"|"+p:"");let m=paints.get(key);
  if(!m){
   m=src.clone();
   if(p&&CAT){
    const baseHex=hex||(m.color?"#"+m.color.getHexString():"#d8dde6");
    const tex=CAT.patternTexture(p,baseHex);
    if(tex){m.map=tex;if(m.color)m.color.set("#ffffff");}
   }else if(hex&&m.color){m.color.set(hex);if(dark)m.color.multiplyScalar(.72);}
   paints.set(key,m);
  }
  return m;
 }
 const pool=new Map(),measured=new Map();
 const partsKey=p=>p.body+":"+PARTS.map(s=>p[s]).join(",")+"|"+(hairSwap(p)||"");
 function smooth(g){
  if(g.userData.smooth||!g.attributes.normal)return;g.userData.smooth=true;
  const pos=g.attributes.position,nor=g.attributes.normal,sum=new Map(),key=i=>Math.round(pos.getX(i)*2e3)+","+Math.round(pos.getY(i)*2e3)+","+Math.round(pos.getZ(i)*2e3);
  const keys=new Array(pos.count);
  for(let i=0;i<pos.count;i++){const k=keys[i]=key(i);let a=sum.get(k);if(!a)sum.set(k,a=[0,0,0]);a[0]+=nor.getX(i);a[1]+=nor.getY(i);a[2]+=nor.getZ(i);}
  const out=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){const a=sum.get(keys[i]),l=Math.hypot(a[0],a[1],a[2])||1;out[i*3]=a[0]/l;out[i*3+1]=a[1]/l;out[i*3+2]=a[2]/l;}
  g.setAttribute("normal",new T.BufferAttribute(out,3));
 }

 /* ---------- 눈/표정/머리 묶음/과잠 배지 (공유 지오메트리·재질) ---------- */
 const front=(m,n)=>Object.assign(m,{polygonOffset:true,polygonOffsetFactor:-n,polygonOffsetUnits:-n*4});
 const flat=(c,n)=>front(new T.MeshLambertMaterial({color:c}),n);
 const eyeInk=flat(0x231d1c,4),eyeWhite=flat(0xfbfaf6,4),pupil=flat(0x141214,6),eyeShine=flat(0xffffff,7),lashInk=flat(0x1f1a1a,7),hideMat=new T.MeshBasicMaterial({visible:false});
 const IRIS={brown:flat(0x6b4128,5),dark:flat(0x2b2220,5),blue:flat(0x3f7fc4,5),green:flat(0x3f8f62,5)};
 const blush=front(new T.MeshLambertMaterial({color:0xff8a8a,transparent:true,opacity:.42,depthWrite:false}),3);
 const G={ball:new T.SphereGeometry(1,16,12),half:new T.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),box:new T.BoxGeometry(1,1,1),arc:new T.TorusGeometry(1,.22,6,14,Math.PI),lash:new T.TorusGeometry(1,.13,5,16,Math.PI),disc:new T.CircleGeometry(1,20)};
 const mouthInk=flat(0x4a2424,5),mouthIn=flat(0x7a2b33,5),tongueMat=flat(0xff8f9f,7),teethMat=flat(0xfbfaf6,6),freckleMat=flat(0xa86e52,5),browMats=new Map();
 const browMat=hex=>{if(!browMats.has(hex))browMats.set(hex,flat(new T.Color(hex).multiplyScalar(.8),6));return browMats.get(hex);};
 const semi=new T.CircleGeometry(1,16,Math.PI,Math.PI),lip=new T.TorusGeometry(1,.34,6,16,Math.PI);
 const eyeSpots=new Map(),hairCache=new Map(),tucked=new WeakSet(),hatFits=new Map();
 const HAT_Y=1.735;
 const headSpace=src=>{const hi=src.skeleton.bones.findIndex(b=>b.name==="Head");return hi<0?null:new T.Matrix4().multiplyMatrices(src.skeleton.boneInverses[hi],src.bindMatrix);};
 function tuck(src,spot,mm){
  const g=src.geometry;if(tucked.has(g))return;tucked.add(g);
  const m=mm||headSpace(src);if(!m)return;
  const inv=m.clone().invert(),pos=g.attributes.position,v=new T.Vector3(),q=new T.Vector3(),{d,right,up,fwd}=spot;
  let n=0;
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(m);
   for(const e of [spot.l,spot.r]){q.copy(v).sub(e);const x=q.dot(right),y=q.dot(up),z=q.dot(fwd);
    if(Math.abs(x)<.34*d&&y>-.3*d&&y<.4*d&&z>-.25*d){v.addScaledVector(fwd,-.35*d-z);v.applyMatrix4(inv);pos.setXYZ(i,v.x,v.y,v.z);n++;break;}}
  }
  if(n)pos.needsUpdate=true;
 }
 const faceRay=new T.Raycaster(),faceSide=new T.MeshBasicMaterial({side:T.DoubleSide});
 function faceSurface(spot,scene){
  const list=[],v=new T.Vector3();
  scene.traverse(o=>{if(!o.isSkinnedMesh||!isSkin(o.material?.name))return;const m=headSpace(o);if(!m)return;const pos=o.geometry.attributes.position,a=new Float32Array(pos.count*3);
   for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m);a[i*3]=v.x;a[i*3+1]=v.y;a[i*3+2]=v.z;}
   const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));if(o.geometry.index)g.setIndex(Array.from({length:o.geometry.index.count},(_,k)=>o.geometry.index.getX(k)));list.push(new T.Mesh(g,faceSide));});
  spot.surf=list;spot.depths=new Map();
 }
 function faceDepth(spot,x,y){
  if(!spot.surf?.length)return null;const k=x.toFixed(2)+","+y.toFixed(2);if(spot.depths.has(k))return spot.depths.get(k);
  const mid=spot.l.clone().add(spot.r).multiplyScalar(.5),o=mid.addScaledVector(spot.right,x*spot.d).addScaledVector(spot.up,y*spot.d).addScaledVector(spot.fwd,3*spot.d);
  faceRay.set(o,spot.fwd.clone().negate());const hit=faceRay.intersectObjects(spot.surf,false)[0],z=hit?3-hit.distance/spot.d:null;spot.depths.set(k,z);return z;
 }
 function findEyes(partId,src){
  if(eyeSpots.get(partId))return eyeSpots.get(partId);
  let out=null;
  try{
   const g=src.geometry,pos=g.attributes.position,mats=Array.isArray(src.material)?src.material:[src.material];
   const hi=src.skeleton.bones.findIndex(b=>b.name==="Head");
   const whole={start:0,count:g.index?g.index.count:pos.count,materialIndex:0};
   const grp=(g.groups.length?g.groups:[whole]).filter(gr=>isEyeMat(mats[gr.materialIndex]?.name)).sort((a,b)=>a.count-b.count)[0];
   if(hi>=0&&grp&&grp.count<=600){
    const m=new T.Matrix4().multiplyMatrices(src.skeleton.boneInverses[hi],src.bindMatrix),v=new T.Vector3(),Larr=[],Rarr=[];
    for(let k=grp.start;k<grp.start+grp.count;k++){const i=g.index?g.index.getX(k):k;v.fromBufferAttribute(pos,i).applyMatrix4(m);(v.x>=0?Larr:Rarr).push(v.clone());}
    const mean=a=>a.reduce((s,x)=>s.add(x),new T.Vector3()).multiplyScalar(1/a.length);
    if(Larr.length&&Rarr.length){
     const l=mean(Larr),r=mean(Rarr),right=r.clone().sub(l),d=right.length();right.normalize();
     const fwd=new T.Vector3(0,0,1).transformDirection(m);fwd.addScaledVector(right,-fwd.dot(right)).normalize();
     const up=new T.Vector3().crossVectors(fwd,right).normalize();if(up.y<0)up.negate();
     if(d>1e-4)out={l,r,right,fwd,up,d};
    }
   }
  }catch(_){out=null;}
  if(out)eyeSpots.set(partId,out);return out;
 }
 function hairGeos(srcId,scene,dstId,dst){
  const key=srcId+">"+dstId;if(hairCache.has(key))return hairCache.get(key);
  let ss=null;const list=[];
  scene.traverse(o=>{if(!o.isSkinnedMesh)return;if(!ss)ss=findEyes(srcId,o);if(isHairMat(o.material?.name))list.push(o);});
  const out=[];
  if(ss){
   const basis=s=>new T.Matrix4().makeBasis(s.right,s.up,s.fwd).scale(new T.Vector3(s.d,s.d,s.d)).setPosition(s.l.clone().add(s.r).multiplyScalar(.5));
   const M=basis(dst).multiply(basis(ss).invert()),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
   for(const o of list){const g=o.geometry,m=new T.Matrix4().multiplyMatrices(M,headSpace(o)),pos=g.attributes.position,nor=g.attributes.normal;nm.getNormalMatrix(m);
    const P=new Float32Array(pos.count*3),N=new Float32Array(pos.count*3),keep=new Uint8Array(pos.count);
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m);P.set([v.x,v.y,v.z],i*3);if(nor){n.fromBufferAttribute(nor,i).applyMatrix3(nm).normalize();N.set([n.x,n.y,n.z],i*3);}
     const mid=v.clone().sub(dst.l.clone().add(dst.r).multiplyScalar(.5));keep[i]=mid.dot(dst.up)<-.45*dst.d&&mid.dot(dst.fwd)>-.1*dst.d&&Math.abs(mid.dot(dst.right))<.95*dst.d?0:1;}
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(P,3));if(nor)geo.setAttribute("normal",new T.BufferAttribute(N,3));
    const ix=[];const src=g.index?g.index.array:null,cnt=src?src.length:pos.count;
    for(let t=0;t<cnt;t+=3){const a=src?src[t]:t,b=src?src[t+1]:t+1,c=src?src[t+2]:t+2;if(keep[a]&&keep[b]&&keep[c])ix.push(a,b,c);}
    if(!ix.length)continue;geo.setIndex(ix);if(!nor)geo.computeVertexNormals();if(PROP)smooth(geo);
    tuck({geometry:geo},dst,new T.Matrix4());out.push({geo,mat:o.material});}
  }
  hairCache.set(key,out);return out;
 }
 function fitHat(key,list,frame){
  if(hatFits.has(key))return hatFits.get(key);
  const inv=frame.matrix.clone().invert(),hair=list.map(h=>({geo:h.geo,m:new T.Matrix4().multiplyMatrices(inv,h.m)}));
  const v=new T.Vector3();let rb=0,top=1.75,rx=.11,bz=-.12;
  for(const h of hair){const pos=h.geo.attributes.position;for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(h.m);if(v.y>1.66&&v.y<1.82)rb=Math.max(rb,Math.hypot(v.x,v.z+.01));top=Math.max(top,v.y);if(v.y>1.58&&v.y<1.75){rx=Math.max(rx,Math.abs(v.x));bz=Math.min(bz,v.z);}}}
  const s=Math.min(1.6,Math.max(1.05,rb/.13));
  const out={s,top,rx,bz};hatFits.set(key,out);return out;
 }
 const EYE={
  1:{w:.19,h:.225,iris:"brown",r:.145},2:{w:.21,h:.26,iris:"brown",r:.175,blush:1,shine:1.2},
  8:{w:.21,h:.17,iris:"brown",r:.135,tilt:.28,lash:1},9:{w:.2,h:.235,iris:"brown",r:.16,tilt:-.22},
  10:{w:.19,h:.225,iris:"brown",r:.145,lash:1,lower:1},11:{w:.19,h:.225,iris:"dark",r:.155},12:{w:.19,h:.225,iris:"blue",r:.145},
  13:{w:.19,h:.225,iris:"green",r:.145},14:{w:.22,h:.27,iris:"brown",r:.09,shine:.7}};
 function faceGroup(spot,face,x={}){
  const grp=new T.Group();grp.name="avatar-face";if(!spot||!(face||x.brow||x.mouth||x.cheek))return grp;
  const {d}=spot,basis=new T.Matrix4().makeBasis(spot.right,spot.up,spot.fwd),q=new T.Quaternion().setFromRotationMatrix(basis);
  let ax=spot.right,af=spot.fwd,qe=q,exact=false;
  const put=(geo,mat,c,sx,sy,sz,ox=0,oy=0,oz=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.scale.set(sx*d,sy*d,sz*d);
   o.position.copy(c).addScaledVector(ax,ox*d).addScaledVector(spot.up,oy*d).addScaledVector(af,(oz+.07)*d);o.renderOrder=2;
   o.quaternion.copy(qe);if(rz)o.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),rz));if(exact)o.quaternion.normalize();grp.add(o);return o;};
  for(const [side,c] of [[-1,spot.l],[1,spot.r]]){
   const turn=new T.Quaternion().setFromAxisAngle(spot.up,side*.32);ax=spot.right.clone().applyQuaternion(turn);af=spot.fwd.clone().applyQuaternion(turn);qe=turn.clone().multiply(q);exact=false;
   const wink=face===6&&side>0,e=EYE[face]||(face===6&&!wink?EYE[1]:null);
   if(e){
    const t=(e.tilt||0)*-side,sh=e.shine||1;
    put(G.disc,eyeWhite,c,e.w,e.h,1,0,0,0,t);
    put(G.disc,IRIS[e.iris],c,e.r,e.r*1.12,1,0,-.012,.006);
    put(G.disc,pupil,c,e.r*.48,e.r*.54,1,0,-.012,.012);
    put(G.disc,eyeShine,c,e.r*.36*sh,e.r*.36*sh,1,e.r*.35,e.r*.38,.018);
    put(G.disc,eyeShine,c,e.r*.17*sh,e.r*.17*sh,1,-e.r*.35,-e.r*.42,.018);
    put(G.lash,lashInk,c,e.w*1.04,e.h*1.02,.4,0,0,.014,t);
    if(e.lash){put(G.box,lashInk,c,.08,.022,.01,side*e.w*.98,e.h*.62,.016,side*.55);put(G.box,lashInk,c,.06,.018,.01,side*e.w*.8,e.h*.88,.016,side*.9);}
    if(e.lower)put(G.box,lashInk,c,e.w*.9,.012,.01,0,-e.h*.98,.014);
    if(e.blush)put(G.disc,blush,c,.15,.08,1,side*.1,-.44,.02);
   }
   else if(face===3)put(G.box,eyeInk,c,.32,.045,.04);
   else if(face===4||wink){put(G.arc,eyeInk,c,.15,.15,.08,0,-.04,0);if(face===4)put(G.disc,blush,c,.15,.08,1,side*.1,-.42,.02);}
   else if(face===5){put(G.disc,eyeInk,c,.08,.095,1);put(G.disc,eyeShine,c,.028,.028,1,.025,.03,.008);}
   else if(face===7){put(G.half,eyeInk,c,.19,.13,.06,0,-.02,0,Math.PI);put(G.box,eyeInk,c,.42,.04,.04,0,-.02,.01);}
   exact=true;const o=side,bm=x.brow&&browMat(x.hair||"#2b211c"),ex=side*.5;
   const dz=(qx,qy,base)=>{const f=faceDepth(spot,ex+qx,qy);return f==null?base:Math.max(base,f-.07+.025);};
   const bz=dz(o*.02,.37,.012),cz=dz(o*.1,-.44,.02);
   if(x.brow===1)put(G.box,bm,c,.32,.075,.03,o*.02,.37,bz);
   else if(x.brow===2)put(G.arc,bm,c,.18,.12,.1,o*.01,.3,bz);
   else if(x.brow===3)put(G.box,bm,c,.36,.12,.03,o*.02,.38,bz);
   else if(x.brow===4)put(G.box,bm,c,.32,.075,.03,o*.02,.37,bz,-o*.32);
   else if(x.brow===5)put(G.box,bm,c,.32,.08,.03,o*.02,.35,bz,o*.32);
   if(x.cheek===1&&!(e&&e.blush)&&face!==4)put(G.disc,blush,c,.15,.08,1,o*.1,-.44,cz);
   else if(x.cheek===2)for(const [a,b] of [[-.07,-.4],[0,-.45],[.07,-.4],[.03,-.5]])put(G.disc,freckleMat,c,.026,.026,1,o*(.06+a),b,cz);
   else if(x.cheek===3&&side>0)put(G.disc,eyeInk,c,.022,.022,1,o*.16,-.52,cz);
  }
  exact=true;
  if(x.mouth){
   ax=spot.right;af=spot.fwd;qe=q;const mid=spot.l.clone().add(spot.r).multiplyScalar(.5),y=-.76,f=faceDepth(spot,0,y),z=f==null?-.04:f-.07+.03,m=x.mouth;
   if(m===1)put(lip,mouthInk,mid,.17,.12,.06,0,y,z,Math.PI);
   else if(m===2)for(const sx of [-1,1])put(lip,mouthInk,mid,.085,.075,.06,sx*.085,y,z,Math.PI);
   else if(m===3){put(semi,mouthIn,mid,.19,.16,1,0,y+.04,z);put(G.disc,tongueMat,mid,.1,.05,1,0,y-.06,z+.004);put(G.box,teethMat,mid,.32,.035,.01,0,y+.025,z+.006);}
   else if(m===4)put(G.disc,mouthIn,mid,.065,.08,1,0,y-.01,z);
   else if(m===5){put(lip,mouthInk,mid,.15,.1,.06,0,y,z,Math.PI);put(G.disc,tongueMat,mid,.06,.075,1,.045,y-.1,z+.004);}
   else if(m===6)put(lip,mouthInk,mid,.09,.07,.06,0,y-.04,z);
   else if(m===7)put(G.box,mouthInk,mid,.18,.035,.02,0,y,z);
  }
  return grp;
 }
 const tieMats=new Map(),tieBand=new T.MeshStandardMaterial({color:"#e0607e",roughness:.6});
 function tieGroup(kind,hex,fit){
  const g=new T.Group();g.name="avatar-tie";let m=tieMats.get(hex);if(!m)tieMats.set(hex,m=new T.MeshStandardMaterial({color:hex,roughness:.85}));
  const add=(geo,mat,x,y,z)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=false;g.add(o);return o;};
  const ball=r=>new T.SphereGeometry(r,12,8),band=r=>new T.TorusGeometry(r,.009,6,12),top=Math.min(1.87,fit?.top||1.82),RX=Math.min(.16,fit?.rx||.12),BZ=Math.max(-.18,fit?.bz||-.13);
  if(kind===1){add(ball(.056),m,0,top+.02,-.035).scale.set(1,.88,1);add(band(.036),tieBand,0,top-.015,-.03).rotation.x=Math.PI/2;g.userData.top=1;}
  else if(kind===2){for(const x of [-1,1]){add(ball(.045),m,x*.075,top-.005,-.02);add(band(.03),tieBand,x*.068,top-.04,-.02).rotation.set(Math.PI/2,0,-x*.5);}g.userData.top=1;}
  else if(kind===3){add(ball(.022),tieBand,0,1.69,BZ-.003);const t=add(new T.CapsuleGeometry(.034,.15,4,8),m,0,1.6,BZ-.035);t.rotation.x=.3;add(ball(.028),m,0,1.505,BZ-.06);}
  else if(kind===4){for(const x of [-1,1]){add(ball(.019),tieBand,x*(RX+.004),1.625,-.045);const t=add(new T.CapsuleGeometry(.03,.11,4,8),m,x*(RX+.013),1.54,-.055);t.rotation.z=x*.12;}}
  else if(kind===5){add(ball(.052),m,0,1.62,BZ-.025).scale.set(1,.9,.85);add(band(.032),tieBand,0,1.64,BZ+.002);}
  return g;
 }
 const SCHOOL_MAIN="#0f0f70",SCHOOL_ACCENT="#d4af37";
 let badgeTex=null;
 function badgeTexture(){
  if(badgeTex)return badgeTex;const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
  x.fillStyle="#f4f1e8";x.beginPath();x.arc(64,64,60,0,7);x.fill();x.lineWidth=8;x.strokeStyle=SCHOOL_ACCENT;x.stroke();
  x.fillStyle=SCHOOL_MAIN;x.font="900 40px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("SNU",64,68);
  badgeTex=new T.CanvasTexture(c);badgeTex.colorSpace=T.SRGBColorSpace;return badgeTex;
 }
 function varsityBadge(cs){
  const g=new T.Group();g.name="avatar-varsity";const d=cs.d;
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(cs.right.clone().normalize(),cs.up.clone().normalize(),cs.fwd.clone().normalize()));
  const patch=new T.Mesh(G.disc,new T.MeshLambertMaterial({map:badgeTexture(),transparent:true}));patch.scale.setScalar(.55*d);
  patch.position.copy(cs.p).addScaledVector(cs.right.clone().normalize(),-.55*d).addScaledVector(cs.up.clone().normalize(),.15*d).addScaledVector(cs.fwd.clone().normalize(),.03*d);patch.quaternion.copy(q);g.add(patch);
  return g;
 }
 function hairHexOf(inst,p){if(p.colors?.hair)return p.colors.hair;let best=null,n=-1;for(const pc of inst.pieces){if(pc.slot!=="head"||!pc.mesh.visible)continue;const s=pc.src.find(m=>isHairMat(m.name)&&m.color),c=pc.mesh.geometry.attributes.position.count;if(s&&c>n){n=c;best=s;}}return best?"#"+best.color.getHexString():"#2b211c";}
 function dropOwnedAppearance(inst,key){
  const group=inst[key];if(!group)return;
  group.removeFromParent();
  for(const mesh of group.children){if(key==="tieObj")mesh.geometry?.dispose();else if(key==="badge")mesh.material?.dispose();}
  inst[key]=null;
 }
 function setAvatarShadows(inst,enabled){
  for(const pc of inst.pieces)pc.mesh.castShadow=enabled;
  for(const sh of inst.shells||[])sh.castShadow=enabled;
 }
 function paint(inst,p){
  const fx={brow:p.brow|0,mouth:p.mouth|0,cheek:p.cheek|0,hair:p.brow?hairHexOf(inst,p):""},fk=(p.face|0)+"|"+(inst.headId||"")+"|"+[fx.brow,fx.mouth,fx.cheek,fx.hair].join();
  if(inst.faceKey!==fk){inst.faceKey=fk;inst.faceObj?.removeFromParent();inst.faceObj=null;
   const head=inst.pieces.find(x=>x.slot==="head"),bone=inst.model.getObjectByName("Head");
   if(head&&bone&&(p.face||fx.brow||fx.mouth||fx.cheek)){const spot=inst.spot;if(spot){inst.faceObj=faceGroup(spot,p.face|0,fx);bone.add(inst.faceObj);}}
   inst.look="";}
  const hHex=hairHexOf(inst,p);
  const phk=(isProcHair(p.hair)?p.hair:"")+"|"+(isProcHair(p.hair)?hHex:"")+"|"+(inst.skullFrame?.uuid||"");
  if(inst.procHairKey!==phk){
   inst.procHairKey=phk;
   inst.procHairObj?.removeFromParent();inst.procHairObj=null;
   const useProc=isProcHair(p.hair)&&!!CAT&&!!inst.skullFrame;
   for(const pc of inst.pieces){
    if(pc.slot==="head"&&!pc.swap&&pc.src.some(m=>isHairMat(m.name)))pc.mesh.visible=!useProc&&!inst.parts.hair;
   }
   if(useProc){inst.procHairObj=CAT.buildProcHair(p.hair,hHex);inst.skullFrame.add(inst.procHairObj);}
  }
  const tk=(p.tie|0)+"|"+(p.tie?hHex:"")+"|"+(inst.skullFrame?.uuid||"");
  if(inst.tieKey!==tk){inst.tieKey=tk;dropOwnedAppearance(inst,"tieObj");if(p.tie&&inst.skullFrame){inst.tieObj=tieGroup(p.tie|0,hHex,inst.hatFit);inst.skullFrame.add(inst.tieObj);}}
  // 모자·안경·목·가방·손 소품 (모자는 skullFrame, 안경은 눈 앞 headFrame, 목·가방은 chestBone, 손은 Wrist.R)
  const hatId=p.hat||"none";
  if(inst.hatKey!==hatId){inst.hatKey=hatId;inst.hatObj?.removeFromParent();inst.hatObj=null;if(hatId!=="none"&&CAT&&inst.skullFrame){inst.hatObj=CAT.buildHat(hatId);if(inst.hatObj)inst.skullFrame.add(inst.hatObj);}}
  const glassId=p.glass||"none";
  if(inst.glassKey!==glassId){inst.glassKey=glassId;inst.glassObj?.removeFromParent();inst.glassObj=null;if(glassId!=="none"&&CAT&&inst.headFrame){inst.glassObj=CAT.buildGlasses(glassId);if(inst.glassObj)inst.headFrame.add(inst.glassObj);}}
  const neckId=p.neck||"none";
  if(inst.neckKey!==neckId){inst.neckKey=neckId;inst.neckObj?.removeFromParent();inst.neckObj=null;if(neckId!=="none"&&CAT&&inst.chestBone){inst.neckObj=CAT.buildNeck(neckId);if(inst.neckObj)inst.chestBone.add(inst.neckObj);}}
  const bagId=p.bag||"none";
  if(inst.bagKey!==bagId){inst.bagKey=bagId;inst.bagObj?.removeFromParent();inst.bagObj=null;if(bagId!=="none"&&CAT&&inst.chestBone){inst.bagObj=CAT.buildBag(bagId);if(inst.bagObj)inst.chestBone.add(inst.bagObj);}}
  const handId=p.hand||"none";
  if(inst.handKey!==handId){inst.handKey=handId;inst.handObj?.removeFromParent();inst.handObj=null;if(handId!=="none"&&CAT&&inst.handBone){inst.handObj=CAT.buildHandProp(handId);if(inst.handObj)inst.handBone.add(inst.handObj);}}
  // 아우터 스키닝 껍질
  const outerId=p.outer||"none";
  if(inst.outerKey!==outerId){
   inst.outerKey=outerId;
   for(const sh of inst.shells||[])sh.removeFromParent();
   inst.shells=[];
   const oDef=OUTERS.find(o=>o[0]===outerId);
   if(oDef&&oDef[3]&&oDef[4]>0&&CAT){
    const mat=CAT.getShellMat(oDef[3],outerId);
    for(const pc of inst.pieces){
     if(pc.slot!=="top"||!pc.mesh.geometry.attributes.normal||!pc.mesh.geometry.attributes.skinIndex)continue;
     const sh=new T.SkinnedMesh(CAT.getShellGeo(pc.mesh,oDef[4]),mat);
     sh.name="avatar-outer";sh.position.copy(pc.mesh.position);sh.quaternion.copy(pc.mesh.quaternion);sh.scale.copy(pc.mesh.scale);
     pc.mesh.parent.add(sh);sh.bind(pc.mesh.skeleton,pc.mesh.bindMatrix);
     sh.frustumCulled=false;sh.castShadow=pc.mesh.castShadow;inst.shells.push(sh);
    }
   }
  }
  const patId=p.pat||"solid";
  const key=JSON.stringify(p.colors)+"|"+(p.face|0)+"|"+(p.varsity?1:0)+"|"+(p.brow|0)+"|"+patId;if(inst.look===key)return;inst.look=key;
  dropOwnedAppearance(inst,"badge");
  if(p.varsity&&inst.chestSpot&&inst.chestBone){inst.badge=varsityBadge(inst.chestSpot);inst.chestBone.add(inst.badge);}
  if(p.varsity&&!p.colors.top)p={...p,colors:{...p.colors,top:SCHOOL_MAIN}};
  const isHair=n=>/hair|moustache/i.test(n||""),hasHair=inst.pieces.some(pc=>pc.slot==="head"&&pc.src.some(s=>isHair(s.name)));
  for(const pc of inst.pieces){
   const hex=p.colors[colorOfPart[pc.slot]],skinHex=p.colors.skin,tint=(s,i)=>pc.slot==="head"?hasHair&&isHair(s.name):i===pc.main;
   const usePat=pc.slot==="top"&&patId!=="solid"?patId:"";
   const m=pc.src.map((s,i)=>isSkin(s.name)?paintFor(s,skinHex,/darker/i.test(s.name)):tint(s,i)?paintFor(s,hex,false,usePat):pc.slot==="head"&&p.face&&inst.spot&&isEyeMat(s.name)&&i!==pc.main?hideMat:pc.slot==="head"&&p.brow&&inst.spot&&/eyebrow/i.test(s.name)?hideMat:s);
   pc.mesh.material=m.length>1?m:m[0];
  }
 }

 const isLowTier=()=>{
  if(window.RoomPreview?.low||window.GFX?.tier==="low")return true;
  try{return matchMedia("(pointer:coarse)").matches&&innerWidth<900;}catch(_){return false;}
 };

 async function make(profile){
  const key=partsKey(profile),spare=pool.get(key)?.pop();
  if(spare){setAvatarShadows(spare,!isLowTier());return spare;}
  const body=bodies.get(profile.body);
  const hairId=hairSwap(profile);
  const [base,hairGltf,...pg]=await Promise.all([fetchGltf(body.url),hairId?fetchGltf(parts.get(hairId).url):null,...PARTS.map(s=>fetchGltf(parts.get(profile[s]).url))]);
  if(!["idle","walk","run"].every(k=>base.animations.some(c=>c.name===clipNames[k])))throw Error("missing locomotion clips");
  const model=base.scene.clone(true),byName=new Map();model.traverse(o=>{if(o.name)byName.set(o.name,o);});
  const pieces=[];let skin=0,headId=null,spot=null;
  PARTS.forEach((slot,i)=>{
   pg[i].scene.traverse(src=>{
    if(!src.isSkinnedMesh)return;
    if(PROP)smooth(src.geometry);
    const mesh=new T.SkinnedMesh(src.geometry,src.material);mesh.name=src.name;
    mesh.position.copy(src.position);mesh.quaternion.copy(src.quaternion);mesh.scale.copy(src.scale);
    (byName.get(src.parent?.name)||model).add(mesh);
    const bones=src.skeleton.bones.map(b=>byName.get(b.name));
    if(bones.some(b=>!b))throw Error("bone mismatch in "+profile[slot]);
    mesh.bind(new T.Skeleton(bones,src.skeleton.boneInverses),src.bindMatrix);
    mesh.castShadow=!isLowTier();mesh.receiveShadow=false;mesh.frustumCulled=false;
    const src2=Array.isArray(src.material)?src.material:[src.material];
    pieces.push({mesh,src:src2,slot,main:mainMaterial(src)});skin++;
    if(slot==="head"){headId=profile.head;spot=spot||findEyes(profile.head,src);}
   });
  });
  if(!skin)throw Error("missing skin");
  if(spot)pg[PARTS.indexOf("head")].scene.traverse(src=>{if(src.isSkinnedMesh&&!isSkin(src.material?.name)&&!isFace(src.material?.name))tuck(src,spot);});
  if(spot&&!spot.surf)faceSurface(spot,pg[PARTS.indexOf("head")].scene);
  const headBone=byName.get("Head");
  if(hairId&&spot&&headBone){const hg=hairGeos(hairId,hairGltf.scene,profile.head,spot);
   if(hg.length){for(const pc of pieces)if(pc.slot==="head"&&pc.src.some(m=>isHairMat(m.name)))pc.mesh.visible=false;
    for(const {geo,mat} of hg){const mesh=new T.Mesh(geo,mat);mesh.name="avatar-hair";mesh.castShadow=!isLowTier();headBone.add(mesh);pieces.push({mesh,src:[mat],slot:"head",main:0,swap:true});}}}
  const shape=[];if(PROP)for(const [re,v] of PROP){model.traverse(o=>{if(re.test(o.name)&&!o.isMesh)shape.push([o,v]);});}
  for(const [b,v] of shape)b.scale.copy(v);
  if(!measured.has(profile.body)){model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model,true);measured.set(profile.body,{height:box.max.y-box.min.y,minY:box.min.y});}
  const {height,minY}=measured.get(profile.body);
  if(!Number.isFinite(height)||height<.8||height>3)throw Error("invalid character bounds");
  const wrapper=new T.Group();wrapper.name="etaverse-avatar";wrapper.add(model);
  const mixer=new T.AnimationMixer(model),actions={};
  for(const [k,n] of Object.entries(clipNames)){const c=base.animations.find(x=>x.name===n);if(!c)continue;const a=mixer.clipAction(c);
   if(k==="death"){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}
   if(/^punch|^hit$|^wave$/.test(k)){a.setLoop(T.LoopOnce,1);}
   actions[k]=a;}
  let headFrame=null,skullFrame=null,hatFit=null;
  if(spot&&headBone){
   const k=spot.d/.096,mid=spot.l.clone().add(spot.r).multiplyScalar(.5);
   const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(spot.right,spot.up,spot.fwd));
   const basePos=mid.clone().sub(new T.Vector3(0,1.666,.125).multiplyScalar(k).applyQuaternion(q));
   skullFrame=new T.Group();skullFrame.name="avatar-skull-frame";skullFrame.quaternion.copy(q);skullFrame.scale.setScalar(k);skullFrame.position.copy(basePos);headBone.add(skullFrame);
   headFrame=new T.Group();headFrame.name="avatar-head-frame";headFrame.quaternion.copy(q);headFrame.scale.setScalar(k);headFrame.position.copy(basePos).addScaledVector(spot.fwd,.12*spot.d);headBone.add(headFrame);
   headFrame.updateMatrix();
   const list=[];for(const pc of pieces){if(pc.slot!=="head"||!pc.mesh.visible||pc.src.every(m=>isSkin(m.name)||isFace(m.name)))continue;
    list.push({geo:pc.mesh.geometry,m:pc.swap?new T.Matrix4():headSpace(pc.mesh)});}
   hatFit=fitHat(profile.head+"|"+(hairId||""),list,headFrame);
  }
  let chestSpot=null;const chest=byName.get("Chest");
  const topSrc=pieces.filter(x=>x.slot==="top"&&!x.src.every(m=>isSkin(m.name))).sort((a,b)=>b.mesh.geometry.attributes.position.count-a.mesh.geometry.attributes.position.count)[0]?.mesh;
  if(chest&&topSrc&&spot){try{const sk=topSrc.skeleton,ci=sk.bones.findIndex(b=>b.name==="Chest");
   if(ci>=0){const m=new T.Matrix4().multiplyMatrices(sk.boneInverses[ci],topSrc.bindMatrix),pos=topSrc.geometry.attributes.position,v=new T.Vector3();
    const hm=new T.Matrix4().multiplyMatrices(sk.boneInverses[sk.bones.findIndex(b=>b.name==="Head")],topSrc.bindMatrix),rel=new T.Matrix4().copy(m).multiply(hm.clone().invert());
    const fwd=spot.fwd.clone().transformDirection(rel),up=spot.up.clone().transformDirection(rel),right=spot.right.clone().transformDirection(rel);
    let best=null,bd=-1e9;for(let i=0;i<pos.count;i+=3){v.fromBufferAttribute(pos,i).applyMatrix4(m);const h=v.dot(up);if(Math.abs(h)>spot.d*.9)continue;const f=v.dot(fwd)-Math.abs(v.dot(right))*.6;if(f>bd){bd=f;best=v.clone();}}
    if(best)chestSpot={p:best,fwd,up,right,d:spot.d};}}catch(_){chestSpot=null;}}
  const handBone=byName.get("Wrist.R")||byName.get("LowerArm.R")||null;
  return {key,parts:{body:profile.body,head:profile.head,top:profile.top,legs:profile.legs,feet:profile.feet,hair:hairId},headId,spot,headFrame,skullFrame,hatFit,chestSpot,chestBone:chest,handBone,faceKey:null,faceObj:null,procHairKey:null,procHairObj:null,tieKey:null,tieObj:null,hatKey:"none",hatObj:null,glassKey:"none",glassObj:null,neckKey:"none",neckObj:null,bagKey:"none",bagObj:null,handKey:"none",handObj:null,outerKey:"none",shells:[],badge:null,shape,body:profile.body,wrapper,model,mixer,actions,pieces,height,minY,skin,clip:null,look:"",legRig:bindLegRig(byName)};
 }

 function release(inst){
  if(inst.motionLayer)clearMotion(inst);
  restoreStride(inst);inst.strideState=null;inst.groundProbe=null;
  inst.strideFrom=inst.appliedStride=inst.strideAmp=1;
  inst.mixer.stopAllAction();inst.clip=null;inst.wrapper.removeFromParent();inst.wrapper.rotation.set(0,0,0);inst.wrapper.position.set(0,0,0);
  let idleCount=0;for(const [k,entries] of pool){if(entries.length)idleCount+=entries.length;else pool.delete(k);}
  const list=pool.get(inst.key)||[];
  if(list.length<6&&idleCount<36){list.push(inst);pool.set(inst.key,list);}
  else{
   dropOwnedAppearance(inst,"tieObj");dropOwnedAppearance(inst,"badge");
   inst.procHairObj?.removeFromParent();inst.hatObj?.removeFromParent();inst.glassObj?.removeFromParent();inst.neckObj?.removeFromParent();inst.bagObj?.removeFromParent();inst.handObj?.removeFromParent();
   for(const sh of inst.shells||[])sh.removeFromParent();
   inst.mixer.uncacheRoot(inst.model);for(const p of inst.pieces)p.mesh.skeleton?.dispose();
  }
 }
 function play(inst,name,rate=1){
  if(!inst.actions[name])name="idle";
  const next=inst.actions[name];if(!next)return;
  next.setEffectiveTimeScale(rate);
  if(inst.clip===name)return;
  const old=inst.actions[inst.clip];next.reset().setEffectiveWeight(1).play();
  // Left heel contact is at Walk 10%, Run 50%. Blend stride length with the clips.
  inst.strideFrom=old&&(name==="walk"||name==="run"||name==="idle")?inst.appliedStride||1:1;
  if(old&&((name==="run"&&inst.clip==="walk")||(name==="walk"&&inst.clip==="run"))){
   const phase=old.time/old.getClip().duration;
   next.time=((phase+(name==="run"?.4:.6))%1)*next.getClip().duration;
   old.setEffectiveTimeScale(rate*old.getClip().duration/next.getClip().duration);
  }
  if(old&&old!==next)old.crossFadeTo(next,.16,false);
  inst.clip=name;
 }
 const qa=new T.Quaternion();
 function restoreStride(inst){
  const st=inst.strideState;if(!st?.active)return;
  for(const [o,v] of st.saved)(v.isQuaternion?o.quaternion:o.position).copy(v);
  st.active=false;
 }
 function bindLegRig(byName){
  const hips=byName.get("UpperLegL")?.parent;
  if(!hips?.parent)return null;
  function side(k){
   const u=byName.get("UpperLeg"+k),l=byName.get("LowerLeg"+k),f=byName.get("Foot"+k);
   if(!u||!l||!f||l.parent!==u||u.parent!==hips||f.parent!==hips.parent)return null;
   const ankle=l.worldToLocal(f.getWorldPosition(new T.Vector3()));
   if(!(ankle.length()>.01&&l.position.length()>.01))return null;
   return {u,l,f,ankle};
  }
  const L=side("L"),R=side("R");
  return L&&R?{hips,L,R}:null;
 }
 function aim(bone,from,to){
  if(from.lengthSq()<1e-12||to.lengthSq()<1e-12)return;
  bone.quaternion.premultiply(qa.setFromUnitVectors(from.normalize(),to.normalize())).normalize();
 }
 const legAxis=new T.Vector3(),pole=new T.Vector3(),knee=new T.Vector3(),tmpLeg=new T.Vector3();
 const invHip=new T.Quaternion(),invThigh=new T.Quaternion();
 // Two-bone IK in Root space preserves the sampled knee direction.
 function stride(inst,dt){
  const g=inst.legRig,amp=inst.strideAmp||1,lift=inst.lift||0,dip=inst.dip||0;
  inst.strideAmp=1;
  if(!g)return;
  const sample=inst.actions?.[inst.clip],mix=sample?.getEffectiveWeight?.()??1;
  const from=inst.strideFrom||1;
  const swing=inst.appliedStride=from+(amp-from)*mix;
  const ground=inst.groundProbe;
  if(!ground&&inst.strideState)for(const i of inst.strideState.legs)i.floor=0;
  if(swing<1.001&&lift<.001&&dip<.001&&mix>=.9999&&!ground)return;
  const h=g.hips;
  const st=inst.strideState??={active:false,
   saved:[[h,new T.Vector3()],...[g.L,g.R].flatMap(b=>[[b.u,new T.Quaternion()],[b.l,new T.Quaternion()],[b.f,new T.Vector3()]])],
   legs:[g.L,g.R].map(b=>({b,H:new T.Vector3(),F:new T.Vector3(),floor:0}))};
  for(const [o,v] of st.saved)v.copy(v.isQuaternion?o.quaternion:o.position);
  st.active=true;
  invHip.copy(h.quaternion).invert();
  const root=h.parent;
  let scale=1;
  if(ground){
   root.updateWorldMatrix(true,false);
   const e=root.matrixWorld.elements;
   scale=Math.max(.01,Math.hypot(e[4],e[5],e[6]));
  }
  let drop=0;
  for(const i of st.legs){
   const {b,H,F}=i;
   H.copy(b.u.position).applyQuaternion(h.quaternion).add(h.position);
   F.copy(b.f.position);
   F.z+=(F.z-h.position.z)*(swing-1);
   F.y+=lift;
   if(ground){
    const p=tmpLeg.copy(F).applyMatrix4(root.matrixWorld);
    const y=ground(p.x,p.z,inst.groundY);
    const delta=Number.isFinite(y)?y-inst.groundY:0;
    const contact=Math.max(0,Math.min(1,(.17-b.f.position.y)/.12));
    const target=Math.abs(delta)<=.26?delta*contact/scale:0;
    i.floor+=(target-i.floor)*(1-Math.exp(-32*dt));
    F.y+=i.floor;
   }
   i.a=b.l.position.length();i.c=b.ankle.length();
   i.reach=.9999*(i.a+i.c);
   const x=F.x-H.x,z=F.z-H.z;
   drop=Math.max(drop,H.y-F.y-Math.sqrt(Math.max(0,i.reach*i.reach-x*x-z*z)));
  }
  drop=Math.min(drop,.085)+dip;
  h.position.y-=drop;
  for(const {b,H,F,a,c,reach} of st.legs){
   H.y-=drop;
   const D=legAxis.subVectors(F,H);
   const len=D.length(),d=Math.min(reach,Math.max(Math.abs(a-c)+1e-4,len));
   if(len<1e-8)D.set(0,-1,0);else D.multiplyScalar(1/len);
   F.copy(H).addScaledVector(D,d);
   D.applyQuaternion(invHip);
   const upper=tmpLeg.copy(b.l.position).applyQuaternion(b.u.quaternion);
   pole.copy(upper).addScaledVector(D,-upper.dot(D));
   if(pole.lengthSq()<1e-7){
    pole.set(0,0,1).applyQuaternion(invHip);pole.addScaledVector(D,-pole.dot(D));
    if(pole.lengthSq()<1e-7)pole.set(0,1,0).cross(D);
   }
   const along=(a*a+d*d-c*c)/(2*d),out=Math.sqrt(Math.max(0,a*a-along*along));
   knee.copy(D).multiplyScalar(along).addScaledVector(pole.normalize(),out);
   pole.copy(D).multiplyScalar(d).sub(knee);
   aim(b.u,upper,knee);
   pole.applyQuaternion(invThigh.copy(b.u.quaternion).invert());
   aim(b.l,tmpLeg.copy(b.ankle).applyQuaternion(b.l.quaternion),pole);
   b.f.position.copy(F);
  }
 }
 function fit(inst,h,p){const hs=p?.hScale||1,ws=p?.wScale||1,s=(h*hs)/inst.height;inst.wrapper.scale.set(s*ws,s,s*ws);inst.wrapper.position.set(0,-inst.minY*s,0);}

 // Campus motion adapter begins
 // Retain Gwanak collision, speed calibration and ground IK. Restore
 // each additive pose before the mixer samples again or the rig is pooled.
 function restoreMotion(inst){
  const layer=inst.motionLayer;
  if(!layer?.active)return;
  KoreaMotion.restoreGrip(layer.ins);
  for(let i=0;i<layer.ins.pb.length;i++)layer.ins.pb[i].quaternion.copy(layer.saved[i]);
  for(const f of layer.feet){f.b.matrixAutoUpdate=f.auto;f.b.matrix.copy(f.matrix);f.b.matrixWorldNeedsUpdate=true;}
  if(layer.ins.phone)layer.ins.phone.visible=false;
  if(layer.rootActive){inst.wrapper.position.copy(layer.rootPos);inst.wrapper.rotation.copy(layer.rootRot);layer.rootActive=false;}
  layer.active=false;
 }
 function clearMotion(inst){
  restoreMotion(inst);
  const layer=inst.motionLayer;
  if(layer?.ins.phone){const phone=layer.ins.phone;phone.removeFromParent();phone.geometry.dispose();phone.material.dispose();}
  inst.motionLayer=null;
 }
 function motionLayer(inst){
  if(inst.motionLayer)return inst.motionLayer;
  if(inst.motionUnavailable)return null;
  const pb=KoreaMotion.PB.map(n=>inst.model.getObjectByName(n));
  if(!inst.legRig||!pb.every(Boolean)){inst.motionUnavailable=true;return null;}
  const ins={pb,m:inst.model,w:inst.wrapper,ankles:[inst.legRig.L.ankle,inst.legRig.R.ankle]};
  return inst.motionLayer={ins,motion:KoreaMotion.createMotion(T),saved:pb.map(b=>b.quaternion.clone()),
   feet:[pb[10],pb[11]].map(b=>({b,auto:true,matrix:new T.Matrix4()})),active:false,rootActive:false,
   rootPos:new T.Vector3(),rootRot:new T.Euler()};
 }
 function stepCampusMotion(inst,dt,name,rate,state,spd,busy,seat=0,player=false){
  restoreMotion(inst);
  const layer=motionLayer(inst);
  if(!layer)return false;
  const motion=layer.motion,ins=layer.ins,locomotion=name==="idle"||name==="walk"||name==="run";
  const blocked=busy||!locomotion||seat>.01;
  // Campus travel is faster than city walking: use the chosen gait while
  // grounded, actual speed when jumping. Keep existing clip playback rates.
  const motionSpeed=blocked?0:!state.onGround?spd:name==="run"?Math.max(3.1,spd):name==="walk"?1.4:0;
  const step=motion.step(dt,{...state,mode:blocked?"other":"walk"},null,motionSpeed,blocked);
  if(!blocked&&step.hold){name="idle";rate=1;inst.strideAmp=1;}
  play(inst,name,rate);tick(inst,dt);
  if(blocked)return true;
  inst.wrapper.updateWorldMatrix(true,true);
  for(let i=0;i<ins.pb.length;i++)layer.saved[i].copy(ins.pb[i].quaternion);
  for(const f of layer.feet){f.auto=f.b.matrixAutoUpdate;f.matrix.copy(f.b.matrix);}
  if(player){layer.rootActive=true;layer.rootPos.copy(inst.wrapper.position);layer.rootRot.copy(inst.wrapper.rotation);ins.wy=inst.wrapper.position.y;}
  layer.active=true;
  motion.overlay(ins,player?undefined:{});
  return true;
 }
 // Campus motion adapter ends

 /* ---------- 관악 RPG 본체 연결 ---------- */
  // The indoor renderer uses its own transform and mixer. The outfit and
  // pooled meshes use the same ownership rules as the wardrobe preview.
  async function makeRoomActor(profile,visitor){
   const p=visitor?seeded("host:"+visitor.key,visitor.role,{top:visitor.top}):profile;
   if(visitor){
    p.hat=p.bag=p.neck=p.hand=p.outer="none";p.varsity=false;p.pat="solid";
    if(visitor.role==="prof")p.glass="round";
   }
   const inst=await make(p);
   try{
    paint(inst,p);fit(inst,1.72,p);inst.clip=null;inst.wrapper.visible=true;
    const obj=new T.Group();obj.add(inst.wrapper);obj.visible=false;
    return {obj,pose(x,z,yaw,moving,visible,dt,waving){
     obj.visible=visible;if(!visible)return;
     obj.position.set(x,0,z);obj.rotation.y=yaw;
     play(inst,waving?"wave":moving?"walk":"idle",moving?1.22:1);tick(inst,dt);
    },release(){obj.removeFromParent();release(inst);}};
   }catch(error){release(inst);throw error;}
  }

 // Shared read-only startup. The direct room page needs neither a world
 // player nor a wardrobe, and must never persist a default outfit.
 function readProfile(){
  return fetch(url("manifest.json")).then(r=>{if(!r.ok)throw Error("manifest "+r.status);return r.json();}).then(m=>{
   clipNames={...clipNames,...m.clips};everyday=m.everyday||null;unlocks={...(m.unlocks||{})};
   register(m);
   if(CAT?.EXTRA_PRESETS)register({presets:CAT.EXTRA_PRESETS});
   if(!parts.size||!bodies.size)throw Error("no character parts");
   let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY));}catch(_){}
   const first=normalize(saved);if(!saved)first.colors.hair=BLACK_HAIR;
   return first;
  });
 }
 if(window.RoomPreview){
  let outfit=null;
  window.CampusAvatar={
   get attached(){return !!outfit;},
   get profile(){return structuredClone(outfit);},
   roomActor:visitor=>makeRoomActor(outfit,visitor),
   pending:readProfile().then(p=>{outfit=p;return true;}).catch(e=>{
    console.warn("[CampusAvatar] preview",e);return false;
   })
  };
  return;
 }

 function boot(G){
  const P=G.P;
  const A=()=>window.ASSETS;
  const isNonHuman=kind=>!!(A()?.NONHUMAN&&A().NONHUMAN[kind]);
  const playerIsHuman=()=>!isNonHuman(A()?.stats?.player);
  const shown=o=>{for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===G.scene)return true;}return false;};

  let profile=null,initialProfile=null,status=classic?"classic":"loading",error="",pending=null,player=null,playerAttached=false;
  let lastPx=P.x,lastPz=P.z,pSpeed=0,wavePending=0;

  function hideClassicModel(m){if(m&&m.visible){m.visible=false;A()?.forget?.(m);}}
  // NPC, 등산객, 고정 NPC의 옛 인형은 visible이 아니라 그리기 레이어에서 뺀다. 주인 모듈이 매 프레임 visible을 다시 켜서(등산객의 낮밤 표시 등)
  // 옛 인형이 새 캐릭터와 겹쳐 반짝였고, 인형이 곧 host인 고정 NPC는 우리가 끈 visible 때문에 새 캐릭터가 입혀졌다 벗겨졌다 했다
  const GONE=31;
  function banish(m){
   if(!m||m.userData._avGone)return;
   m.userData._avGone=true;A()?.forget?.(m);
   const go=o=>{if(o.name==="etaverse-avatar")return;if(o.isMesh||o.isLine||o.isPoints||o.isSprite)o.layers.set(GONE);for(const c of o.children)go(c);};
   go(m);
  }
  function hidePlaceholderMeshes(obj){
   if(!obj)return;
   const n=obj.children.length;
   if(obj.userData._phN===n)return;
   obj.userData._phN=n;
   for(let i=0;i<n;i++){const c=obj.children[i];if(c.isMesh&&(c.geometry?.type==="CylinderGeometry"||c.geometry?.type==="SphereGeometry")&&c.position.y>0.3&&c.position.y<1.6){c.visible=false;c.layers.set(GONE);}}
  }

  function syncPlayerHost(){
   const obj=P.obj;if(!obj)return;
   const human=playerIsHuman();
   const m=obj.userData.model;
   if(!human){
    if(player?.wrapper.parent)player.wrapper.removeFromParent();
    if(m)m.visible=true;
    playerAttached=false;
    return;
   }
   // 옛 사각 인형은 로딩 중에도 노출하지 않아 변신처럼 보이지 않게 통일
   hideClassicModel(m);
   if(!m)hidePlaceholderMeshes(obj);
   if(!player)return;
   if(player.wrapper.parent!==obj){
    obj.add(player.wrapper);
    fit(player,AVATAR_HEIGHT/Math.max(.001,obj.scale.y||1),profile);
    setAvatarShadows(player,!isLowTier());
   }
   playerAttached=true;
  }

  let loads=0;
  async function wear(p){
   const id=++loads;status="loading";error="";
   try{
    const inst=sameParts(player?.parts,p)?player:await make(p);
    if(id!==loads){if(inst!==player)release(inst);return false;}
    if(inst.motionLayer)restoreMotion(inst);
    paint(inst,p);
    profile=p;
    if(inst!==player){play(inst,"idle");inst.mixer.update(0);const old=player;player=inst;if(old){old.wrapper.removeFromParent();release(old);}syncPlayerHost();}
    else if(playerAttached&&P.obj){fit(player,AVATAR_HEIGHT/Math.max(.001,P.obj.scale.y||1),p);}
    status="ready";
    return true;
   }catch(e){if(id===loads){status=player?"ready":"failed";error=String(e.message||e);console.warn("[CampusAvatar] fallback:",error);}return false;}
  }
  function apply(raw){if(classic)return Promise.resolve(false);pending=wear(normalize(raw));return pending;}
  function persist(){
   try{localStorage.setItem(KEY,JSON.stringify(profile));}catch(_){return false;}
   try{localStorage.setItem(INTRO,"1");}catch(_){}
   return true;
  }
  function netLook(){
   if(classic||!profile||!parts.size)return null;
   const codes=encode(profile);if(!codes.length)return null;
   const out={av1:codes[0]};if(codes[1])out.av2=codes[1];if(codes[2])out.av3=codes[2];
   return out;
  }

  /* ---------- 주변 NPC, 등산객, 특수 NPC, 멀티 상대 (통합 3D 캐릭터 + 최적화 예산 관리) ---------- */
  const dressed=new Map(),loading=new Set(),dressRetry=new WeakMap(),scratch=new T.Vector3();
  const extraHumans=new Set(),_known=new Set();
  let wanted=new Set(),choose=0.1,sweepT=0,lastSweepN=-1,frameIdx=0;
  function isCylinderPerson(o){
   if(!o||!o.isGroup||!o.children||o.children.length<2)return false;
   let cyl=false,sph=false;
   for(const c of o.children){
    if(!c.isMesh)continue;
    if(c.geometry?.type==="CylinderGeometry"&&c.position.y>0.3&&c.position.y<1.0)cyl=true;
    else if(c.geometry?.type==="SphereGeometry"&&c.position.y>1.1&&c.position.y<1.6)sph=true;
   }
   return cyl&&sph;
  }
  // G.person()으로 새로 생성되는 모든 옛 원기둥+구 인형을 가로채 즉시 숨기고 3D 아바타 후보로 등록
  if(!classic&&typeof G.person==="function"&&!G.person.__avatarWrapped){
   const origPerson=G.person;
   const wrapped=function(...args){
    const g=origPerson.apply(this,args);
    if(g){hidePlaceholderMeshes(g);g.userData._oldPerson=true;extraHumans.add(g);}
    return g;
   };
   wrapped.__avatarWrapped=true;
   G.person=wrapped;
  }
  // ASSETS.makePerson으로 만든 사람(줄 선 사람, 고정 NPC, 행사 인파)도 만들어질 때 바로 후보로 올린다.
  // 훑기는 장면 바로 아래 두 단계, 자식 20개 미만인 묶음만 봐서 줄이나 무리 속 사람은 옛 인형으로 남았다
  function wrapMakePerson(){
   const a=A();if(classic||!a||typeof a.makePerson!=="function"||a.makePerson.__avatarWrapped)return;
   const orig=a.makePerson;
   const w=function(...args){const g=orig.apply(this,args);try{if(g&&g.userData?.rig)extraHumans.add(g);}catch(_){}return g;};
   w.__avatarWrapped=true;a.makePerson=w;
  }
  const rigKids=g=>{let n=0;for(const c of g.children)if(c.userData?.rig)n++;return n;};
  function ownedElsewhere(host){ // 이야기 NPC, 플레이어, 다른 플레이어의 몸은 각자 경로로 입힌다
   const p=host.parent;if(!p)return false;
   if(host.userData?.rig&&extraHumans.has(p)&&rigKids(p)===1)return true; // 묶음째 이미 올라 있음
   if(host.userData?.noAvatar||p.userData?.noAvatar)return true;
   if(p===P.obj||p.userData?.model===host)return true;
   const peers=window.__net?.avatars?.();
   if(peers)for(const a of peers)if(a&&(a.root===p||a.body===host))return true;
   return false;
  }
  function sweepOldHumans(){
   _known.clear();_known.add(P.obj);
   if(G.npcs)for(const n of G.npcs)if(n?.obj)_known.add(n.obj);
   if(A()?.hikers)for(const hk of A().hikers)if(hk?.o)_known.add(hk.o);
   const peers=window.__net?.avatars?.();
   if(peers)for(const a of peers)if(a?.root)_known.add(a.root);
   const visit=(o,depth)=>{
    if(!o||o.name==="etaverse-avatar"||_known.has(o))return;
    if(o.userData?.noAvatar)return;
    if(o.userData?.rig&&!o.userData.contactPose){
     banish(o);
     // 한 묶음에 사람이 여럿이면(줄, 무리) 묶음이 아니라 사람마다 따로 입힌다
     const host=o.parent&&o.parent!==G.scene&&!_known.has(o.parent)&&rigKids(o.parent)===1?o.parent:o;
     extraHumans.add(host);return;
    }
    if(isCylinderPerson(o)){
     hidePlaceholderMeshes(o);
     extraHumans.add(o);return;
    }
    if(depth<2&&o.children&&o.children.length&&o.children.length<20){
     for(const ch of o.children)if(ch.isGroup)visit(ch,depth+1);
    }
   };
   for(const ch of G.scene.children)if(ch.isGroup)visit(ch,0);
   for(const h of extraHumans)if(!h.parent&&!h.userData?.rig)extraHumans.delete(h);
  }
  function getLimits(){
   const low=isLowTier();
   return {budget:{peer:low?6:16,npc:low?14:32},range:{peer:low?75:130,npc:low?65:110}};
  }
  function peerLookOf(a){
   const l=a.c?.look;
   if(l&&(l.av1||l.av2||l.av3)){const dec=decode([l.av1,l.av2,l.av3].filter(Boolean));if(dec)return dec;}
   return seeded("peer:"+a.id,a.c?.role,{top:l?.top||l?.body,hair:l?.hair,skin:l?.skin,bottom:l?.bot,shoes:l?.shoe});
  }
  function npcLookOf(c){
   if(c.kind==="hiker")return seeded("hiker:"+c.idx,"hiker");
   if(c.kind==="extra")return seeded("extra:"+c.host.uuid,c.host.userData?.kind||"senior");
   return seeded("npc:"+c.obj.id,c.obj.arch||"fresh");
  }
  function candidates(){
   const out=[],cp=G.camera.position,{budget,range}=getLimits();
   // 1) 멀티플레이 상대: 인간 역할의 옛 사각 몸은 항상 숨겨 변신 현상 제거
   const peers=window.__net?.avatars?.();
   if(peers)for(const a of peers){
    if(!a||!a.root||!a.root.visible||!a.body||!a.root.parent)continue;
    if(isNonHuman(a.c?.role))continue;
    hideClassicModel(a.body);
    if(a.veh||a.c?.inside)continue;
    a.root.getWorldPosition(scratch);
    out.push({kind:"peer",key:a.root,host:a.body,root:a.root,obj:a,d:scratch.distanceTo(cp)});
   }
   // 2) 캠퍼스 NPC: 모든 인간 NPC의 옛 사각·원기둥 몸을 즉시 숨김 (원거리는 깔끔하게 컬링)
   if(G.npcs)for(const n of G.npcs){
    if(!n||!n.obj||!n.obj.parent)continue;
    const m=n.obj.userData.model;
    if(m&&m.userData?.rig)banish(m);
    hidePlaceholderMeshes(n.obj);
    if(!n.obj.visible)continue;
    n.obj.getWorldPosition(scratch);
    out.push({kind:"npc",key:n.obj,host:n.obj,model:m||null,obj:n,d:scratch.distanceTo(cp)});
   }
   // 3) 등산객
   if(A()?.hikers)A().hikers.forEach((hk,idx)=>{
    if(!hk||!hk.o||!hk.o.parent||hk.contactActive)return;
    banish(hk.o);
    hk.o.getWorldPosition(scratch);
    out.push({kind:"hiker",key:hk.o,host:null,model:hk.o,obj:hk,idx,d:scratch.distanceTo(cp)});
   });
   // 4) 특수 NPC·미니게임·동아리·교수 등 기타 모듈의 인간 NPC
   for(const host of extraHumans){
    if(!host.parent){if(!host.userData?.rig||(host.userData._avSeen=(host.userData._avSeen||0)+1)>40)extraHumans.delete(host);continue;}
    if(ownedElsewhere(host)){extraHumans.delete(host);continue;}
    if(!host.userData?.rig&&rigKids(host)>1){extraHumans.delete(host);for(const c of host.children)if(c.userData?.rig)extraHumans.add(c);continue;}
    if(host===P.obj||!shown(host))continue;
    hidePlaceholderMeshes(host);
    if(host.userData?.rig)banish(host);
    for(const ch of host.children)if(ch.userData?.rig)banish(ch);
    host.getWorldPosition(scratch);
    out.push({kind:"extra",key:host,host,model:host.userData?.model||null,obj:host,d:scratch.distanceTo(cp)});
   }
   const pickPeer=out.filter(o=>o.kind==="peer"&&o.d<range.peer*(dressed.has(o.key)?1.15:1))
    .sort((a,b)=>(a.d*(dressed.has(a.key)?.85:1))-(b.d*(dressed.has(b.key)?.85:1))).slice(0,budget.peer);
   const pickNpc=out.filter(o=>(o.kind==="npc"||o.kind==="hiker"||o.kind==="extra")&&o.d<range.npc*(dressed.has(o.key)?1.15:1))
    .sort((a,b)=>(a.d*(dressed.has(a.key)?.85:1))-(b.d*(dressed.has(b.key)?.85:1))).slice(0,budget.npc);
   return pickPeer.concat(pickNpc);
  }
  function validCandidate(r){
   if(r.kind==="peer")return !!(r.obj.root?.visible&&r.obj.root.parent&&r.obj.body===r.host&&!isNonHuman(r.obj.c?.role)&&!r.obj.veh);
   if(r.kind==="hiker")return !!(r.obj.o?.parent&&!r.obj.contactActive);
   if(r.kind==="extra")return !!(r.host?.parent&&shown(r.host));
   return !!(r.host?.parent&&shown(r.host));
  }
  function dress(c){
   if(dressed.has(c.key)||loading.has(c.key)||(dressRetry.get(c.key)||0)>performance.now())return false;
   let look=c.kind==="peer"?peerLookOf(c.obj):npcLookOf(c);
   loading.add(c.key);
   make(look).then(inst=>{
    loading.delete(c.key);dressRetry.delete(c.key);
    if(!wanted.has(c.key)){release(inst);return;}
    if(c.kind==="peer"){
     if(!c.obj.root?.visible||c.obj.body!==c.host||isNonHuman(c.obj.c?.role)){release(inst);return;}
     const latest=peerLookOf(c.obj);
     if(!sameParts(look,latest)){release(inst);return;}
     look=latest;
    }else if(c.kind==="npc"||c.kind==="extra"){
     if(!c.host?.parent||!shown(c.host)){release(inst);return;}
    }else if(c.kind==="hiker"){
     if(!c.obj.o?.parent||c.obj.contactActive){release(inst);return;}
    }
    paint(inst,look);play(inst,"idle");inst.mixer.update(0);
    const rec={inst,kind:c.kind,key:c.key,obj:c.obj,host:c.host,model:c.model,last:new T.Vector3(),speed:0,first:true,accDt:0,lookT:0.5,lookKey:JSON.stringify(look)};
    if(c.kind==="peer"){
     c.root.add(inst.wrapper);fit(inst,AVATAR_HEIGHT,look);inst.wrapper.rotation.y=c.obj.yaw||0;
     hideClassicModel(c.host);
     setAvatarShadows(inst,!isLowTier()&&c.d<35);
    }else if(c.kind==="npc"||c.kind==="extra"){
     const attachTo=(c.kind==="extra"&&c.host.userData?.rig&&c.host.parent)?c.host.parent:c.host;
     attachTo.add(inst.wrapper);
     if(attachTo===c.host)fit(inst,AVATAR_HEIGHT/Math.max(.001,c.host.scale.y||1),look);
     else{fit(inst,AVATAR_HEIGHT,look);inst.wrapper.position.copy(c.host.position);inst.wrapper.position.y-=inst.minY*inst.wrapper.scale.y;inst.wrapper.rotation.y=c.host.rotation.y;}
     banish(c.model);hidePlaceholderMeshes(c.host);
     setAvatarShadows(inst,false);
    }else if(c.kind==="hiker"){
     G.scene.add(inst.wrapper);fit(inst,AVATAR_HEIGHT,look);
     inst.wrapper.position.set(c.obj.o.position.x,c.obj.o.position.y-inst.minY*inst.wrapper.scale.y,c.obj.o.position.z);
     inst.wrapper.rotation.y=c.obj.o.rotation.y;
     banish(c.model);
     setAvatarShadows(inst,false);
    }
    dressed.set(c.key,rec);
   }).catch(e=>{loading.delete(c.key);dressRetry.set(c.key,performance.now()+10000);console.warn("[CampusAvatar] crowd fallback:",e.message||e);});
   return true;
  }
  function undress(key){
   const r=dressed.get(key);if(!r)return;dressed.delete(key);
   // 범위를 벗어난 인간 NPC/상대는 옛 사각 인형으로 되돌리지 않고 깔끔하게 숨김 유지
   release(r.inst);
  }
  function animateEntity(r,dt,dist){
   // 4단계 거리별 애니메이션 틱 간격(CPU 스키닝 절감): <25m 60Hz, 25~55m 30Hz, 55~85m 15Hz, 85m+ 10Hz
   const stride=dist<25?1:dist<55?2:dist<85?4:6;
   r.accDt+=dt;
   const skip=stride>1&&(frameIdx%stride)!==0;
   // 위치와 방향은 매 프레임 맞춘다. 예전엔 애니메이션 틱에 묶여 25m 밖 등산객과 고정 NPC가 초당 10~30번만 움직여 덜덜 끊겨 보였다
   if(skip){
    if(r.kind==="hiker"){const o=r.obj.o;if(r.inst.wrapper.visible){r.inst.wrapper.position.set(o.position.x,o.position.y-r.inst.minY*r.inst.wrapper.scale.y,o.position.z);r.inst.wrapper.rotation.y=o.rotation.y;}}
    else if(r.kind==="extra"&&r.inst.wrapper.parent!==r.host){r.inst.wrapper.position.copy(r.host.position);r.inst.wrapper.position.y-=r.inst.minY*r.inst.wrapper.scale.y;r.inst.wrapper.rotation.y=r.host.rotation.y;}
    else if(r.kind==="peer")r.inst.wrapper.rotation.y=r.obj.yaw||0;
    return;
   }
    const stepDt=r.accDt;r.accDt=0;
    if(r.inst.motionLayer)restoreMotion(r.inst);

   if(r.kind==="peer"){
    r.obj.root.getWorldPosition(scratch);
    r.inst.wrapper.rotation.y=r.obj.yaw||0;
    hideClassicModel(r.host);
    if((r.lookT=(r.lookT||0)-stepDt)<=0){
     r.lookT=0.5;
     const look=peerLookOf(r.obj),k=JSON.stringify(look);
     if(k!==r.lookKey){if(sameParts(look,r.inst.parts)){paint(r.inst,look);r.lookKey=k;}else{undress(r.key);return;}}
    }
   }else if(r.kind==="hiker"){
    const day=G.hourOf()>=6.5&&G.hourOf()<18;
    r.inst.wrapper.visible=day;
    if(!day)return;
    scratch.copy(r.obj.o.position);
    r.inst.wrapper.position.set(scratch.x,scratch.y-r.inst.minY*r.inst.wrapper.scale.y,scratch.z);
    r.inst.wrapper.rotation.y=r.obj.o.rotation.y;
    banish(r.model);
   }else{
    r.host.getWorldPosition(scratch);
    banish(r.model);hidePlaceholderMeshes(r.host);
    if(r.kind==="extra"&&r.inst.wrapper.parent!==r.host){
     r.inst.wrapper.position.copy(r.host.position);
     r.inst.wrapper.position.y-=r.inst.minY*r.inst.wrapper.scale.y;
     r.inst.wrapper.rotation.y=r.host.rotation.y;
    }
   }
   if(r.first){r.last.copy(scratch);r.first=false;}
   const moved=Math.hypot(scratch.x-r.last.x,scratch.z-r.last.z);
   const v=moved/Math.max(stepDt,1e-3);
   r.last.copy(scratch);
   const campusWalk=r.kind==="npc"&&!r.obj.contactActive;
   if(moved>.004&&moved<30)r.hold=.3;
   else r.hold=campusWalk?0:Math.max(0,(r.hold||0)-stepDt);
   let clip="idle";
   if(r.hold>0){
    if(r.kind==="peer"){ // 다른 플레이어만 달리기를 가린다(걷기 8, 달리기 14m/s). 경계에서 오락가락하지 않게 넉넉한 문턱
     r.speed+=(Math.min(v,20)-r.speed)*Math.min(1,stepDt*4);
     clip=r.clipWas==="run"?(r.speed<9.5?"walk":"run"):(r.speed>12?"run":"walk");
    }else clip="walk";
   }
   r.clipWas=clip;
   const rate=campusWalk&&clip==="walk"?gaitRate(r.inst,clip,3.2,.8,2.2):1;
    // Additional poses only close to the camera; retain the original NPC
    // routes and distance-based mixer schedule everywhere else.
    const near=dist<(isLowTier()?18:30),busy=!!(r.obj.contactActive||(clip==="idle"&&(r.obj.bubT>0||r.inst.handObj)));
    const yaw=r.kind==="peer"?r.obj.yaw||0:r.kind==="hiker"?r.obj.o.rotation.y:r.host.rotation.y;
    if(!near){if(r.inst.motionLayer)clearMotion(r.inst);play(r.inst,clip,rate);tick(r.inst,stepDt);}
    else if(!stepCampusMotion(r.inst,Math.min(.2,stepDt),clip,rate,{onGround:true,vy:0,yaw},Math.min(v,20),busy)){
     play(r.inst,clip,rate);tick(r.inst,stepDt);
    }
  }

  /* ---------- 메인 프레임 동기화 (index.html frame 루프에서 동일 rdt로 호출, 떨림 제거) ---------- */
  let pClip="idle",moveHold=0;
  // Initialize the donor citizen runtime after the campus avatar is ready.
  // The existing campus models remain the fallback until a donor model is built.
  let koopLoad=null,koopNpc=null,koopDelay=0;
  function ensureKoopNpc(dt){
   if(koopNpc||koopLoad||classic||status!=="ready")return;
   koopDelay+=dt;if(koopDelay<2)return;
   koopLoad=import(new URL("./koop/adapter.js",SCRIPT_SRC).href).then(m=>m.createCampusNpc(G)).then(n=>{
    koopNpc=window.KoopCampusNPC=n;
   }).catch(e=>console.warn("[KOOP NPC] fallback:",e.message||e));
  }
  function step(rawDt){
   const dt=Math.min(.1,Math.max(0,Number(rawDt)||0));
   if(classic||dt<=0)return;
   frameIdx++;
   wrapMakePerson();
    if(player?.motionLayer)restoreMotion(player);
    syncPlayerHost();
    if(!parts.size)return;
   if(player&&playerAttached&&P.obj.visible){
    const dx=P.x-lastPx,dz=P.z-lastPz;
    const dist=Math.hypot(dx,dz);
    const moved=dist>0.002&&dist<4;
    if(moved)moveHold=0.12;else moveHold=Math.max(0,moveHold-dt);
    const ms=window.Move?.state?.();
    const riding=!!(P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.()||(ms&&ms.ride&&ms.rideOk));
     const airborne=window.RoeJump?.motionState?.()||{onGround:true,vy:0};
     const blocked=!!(riding||P.contactActive||P.inside||G.SM?.on||ms?.free?.fly||window.AirRides?.riding?.());
     if(blocked||moved||moveHold>0||!airborne.onGround||window.Vitals?.fainting?.())wavePending=0;
     let clip="idle",rate=1;
     if(window.Vitals?.fainting?.()){clip="death";rate=1;}
     else if(wavePending>0){clip="wave";wavePending=Math.max(0,wavePending-dt);rate=1;}
    else if(riding||moveHold<=0){clip="idle";rate=1;}
    else{
     clip=P.running?"run":"walk";
     rate=gaitRate(player,clip,P.running?14:8,.85,P.running?1.7:1.6);
    }
    player.groundY=P.obj.position.y;
     player.groundProbe=!blocked&&airborne.onGround&&clip!=="death"?G.standingHeight:null;
     const busy=blocked||!!(clip==="idle"&&player.handObj&&airborne.onGround);
     if(!stepCampusMotion(player,dt,clip,rate,{...airborne,yaw:P.yaw},moved?Math.min(20,dist/Math.max(dt,.001)):0,busy,0,true)){
      play(player,clip,rate);tick(player,dt);
     }
     pClip=player.clip;
    }else if(player?.motionLayer)clearMotion(player);
   lastPx=P.x;lastPz=P.z;
   const sn=G.scene.children.length;
   if((sweepT-=dt)<=0||sn!==lastSweepN){sweepT=2.0;lastSweepN=sn;sweepOldHumans();}
   if((choose-=dt)<=0){
    const pick=candidates();wanted=new Set(pick.map(c=>c.key));
    for(const key of [...dressed.keys()])if(!wanted.has(key))undress(key);
    // 프레임 히치 방지: 90ms당 신규 GLB 장착 1명으로 분산
    let started=0,more=false;
    for(const c of pick){if(dressed.has(c.key)||loading.has(c.key))continue;if(started>=1){more=true;break;}if(dress(c))started++;}
    choose=more?.09:.25;
   }
   ensureKoopNpc(dt);
   const paused=G.speed===0;
   const cp=G.camera.position;
   for(const [key,r] of dressed){
    if(!validCandidate(r)){undress(key);continue;}
    if(paused&&r.kind!=="peer")continue;
    const pos=r.kind==="peer"?r.obj.root.position:r.kind==="hiker"?r.obj.o.position:r.host.position;
    animateEntity(r,dt,pos.distanceTo(cp));
   }
   if(koopNpc)koopNpc.render(paused?0:dt,dressed,isLowTier());
  }

  /* ---------- 최신형 3D 캐릭터 스튜디오 UI (2컬럼 탭 + 3점 조명 + 카메라/포즈 + 3슬롯 저장) ---------- */
  const css=document.createElement("style");css.textContent=`
#avatar-wardrobe{box-sizing:border-box;margin:auto;inset:0;position:fixed;width:min(940px,94vw);height:min(680px,90dvh);padding:0;border:1px solid rgba(148,163,184,.24);border-radius:20px;background:rgba(13,18,30,.95);color:#f1f5f9;font:13.5px/1.4 system-ui,-apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 24px 64px rgba(0,0,0,.62),0 0 0 1px rgba(255,255,255,.06) inset;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);z-index:9999;overflow:hidden}
#avatar-wardrobe[open]{display:flex;flex-direction:column}
#avatar-wardrobe::backdrop{background:rgba(5,9,18,.62);backdrop-filter:blur(4px)}
#avatar-wardrobe .aw-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-bottom:1px solid rgba(148,163,184,.16);background:rgba(255,255,255,.02);flex:0 0 auto}
#avatar-wardrobe .aw-hd-t{display:flex;align-items:baseline;gap:10px;min-width:0}
#avatar-wardrobe h2{margin:0;font-size:17px;font-weight:700;letter-spacing:-.02em;color:#fff}
#avatar-wardrobe .aw-sub{font-size:12px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#avatar-wardrobe .aw-x{width:32px;height:32px;border:1px solid rgba(148,163,184,.22);border-radius:10px;background:rgba(255,255,255,.05);color:#cbd5e1;font-size:16px;cursor:pointer;display:grid;place-items:center;flex:0 0 auto;transition:background .15s,color .15s}
#avatar-wardrobe .aw-x:hover{background:rgba(255,255,255,.14);color:#fff}
#avatar-wardrobe .aw-body{display:flex;flex:1;min-height:0;overflow:hidden}
#avatar-wardrobe .aw-left{width:356px;flex:0 0 356px;display:flex;flex-direction:column;border-right:1px solid rgba(148,163,184,.14);background:radial-gradient(ellipse at 50% 24%,rgba(59,130,246,.22),rgba(15,23,42,.92) 72%);padding:12px;gap:10px;position:relative}
#avatar-wardrobe .aw-stage{position:relative;flex:1;min-height:0;border-radius:14px;overflow:hidden;border:1px solid rgba(148,163,184,.18);background:radial-gradient(circle at 50% 30%,rgba(96,165,250,.18),rgba(15,23,42,.55) 68%,rgba(8,12,22,.85))}
#avatar-wardrobe #avatar-preview{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
#avatar-wardrobe #avatar-preview:active{cursor:grabbing}
#avatar-wardrobe .aw-cam{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:4px;flex-wrap:wrap;pointer-events:none}
#avatar-wardrobe .aw-pose{position:absolute;bottom:8px;left:8px;right:8px;display:flex;gap:4px;justify-content:center;flex-wrap:wrap;pointer-events:none}
#avatar-wardrobe .aw-pill{pointer-events:auto;padding:4px 9px;border:1px solid rgba(148,163,184,.28);border-radius:999px;background:rgba(15,23,42,.74);color:#cbd5e1;font:600 11.5px/1.2 inherit;cursor:pointer;backdrop-filter:blur(6px);transition:all .14s}
#avatar-wardrobe .aw-pill:hover{background:rgba(30,41,59,.92);color:#fff}
#avatar-wardrobe .aw-pill[aria-pressed=true]{background:#2563eb;border-color:#60a5fa;color:#fff;box-shadow:0 0 12px rgba(37,99,235,.45)}
#avatar-wardrobe .aw-slots{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;flex:0 0 auto}
#avatar-wardrobe .aw-slot{display:flex;align-items:center;gap:4px;padding:4px 6px;border:1px solid rgba(148,163,184,.2);border-radius:10px;background:rgba(255,255,255,.04)}
#avatar-wardrobe .aw-slot-load{flex:1;min-width:0;border:0;background:none;color:#e2e8f0;font:600 11.5px/1.2 inherit;text-align:left;cursor:pointer;padding:3px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#avatar-wardrobe .aw-slot-load:disabled{opacity:.42;cursor:default}
#avatar-wardrobe .aw-slot-save{border:1px solid rgba(148,163,184,.25);border-radius:6px;background:rgba(37,99,235,.22);color:#bfdbfe;font:600 10.5px/1 inherit;padding:4px 6px;cursor:pointer}
#avatar-wardrobe .aw-slot-save:hover{background:#2563eb;color:#fff}
#avatar-wardrobe .aw-right{flex:1;min-width:0;display:flex;flex-direction:column;overflow:hidden;background:rgba(15,21,35,.6)}
#avatar-wardrobe .aw-tabs{display:flex;gap:4px;padding:10px 14px 8px;border-bottom:1px solid rgba(148,163,184,.14);overflow-x:auto;flex:0 0 auto;scrollbar-width:none}
#avatar-wardrobe .aw-tabs::-webkit-scrollbar{display:none}
#avatar-wardrobe .aw-tab{flex:0 0 auto;padding:7px 12px;border:1px solid transparent;border-radius:10px;background:rgba(255,255,255,.04);color:#94a3b8;font:600 12.5px/1.2 inherit;cursor:pointer;transition:all .14s;white-space:nowrap}
#avatar-wardrobe .aw-tab:hover{background:rgba(255,255,255,.09);color:#e2e8f0}
#avatar-wardrobe .aw-tab[aria-selected=true]{background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;border-color:rgba(147,197,253,.4);box-shadow:0 4px 14px rgba(37,99,235,.32)}
#avatar-wardrobe .aw-scroll{flex:1;min-height:0;overflow-y:auto;padding:14px 16px;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.3) transparent}
#avatar-wardrobe .aw-sec{margin:0 0 14px}
#avatar-wardrobe .aw-sec:last-child{margin-bottom:4px}
#avatar-wardrobe .aw-sec-h{display:flex;align-items:center;justify-content:space-between;margin:0 0 7px;font-size:12px;font-weight:700;color:#94a3b8;letter-spacing:.02em;text-transform:uppercase}
#avatar-wardrobe .aw-grid{display:flex;flex-wrap:wrap;gap:6px}
#avatar-wardrobe .aw-chip{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:5px 10px;border:1px solid rgba(148,163,184,.22);border-radius:10px;background:rgba(255,255,255,.05);color:#e2e8f0;font:500 12.5px/1.2 inherit;cursor:pointer;transition:all .12s}
#avatar-wardrobe .aw-chip:hover:not(:disabled){background:rgba(255,255,255,.11);border-color:rgba(148,163,184,.42);color:#fff}
#avatar-wardrobe .aw-chip:disabled{opacity:.42;cursor:default}
#avatar-wardrobe .aw-chip[aria-pressed=true]{background:rgba(37,99,235,.28);border-color:#60a5fa;color:#fff;font-weight:600;box-shadow:0 0 0 1px rgba(96,165,250,.35) inset}
#avatar-wardrobe .aw-dot{width:11px;height:11px;border-radius:50%;border:1px solid rgba(255,255,255,.45);flex:0 0 11px}
#avatar-wardrobe .aw-tag{font-size:10px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.1);color:#cbd5e1}
#avatar-wardrobe .aw-sw{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#avatar-wardrobe .aw-sw button{width:24px;height:24px;border-radius:50%;border:2px solid rgba(255,255,255,.85);box-shadow:0 1px 4px rgba(0,0,0,.45);padding:0;cursor:pointer;transition:transform .12s,box-shadow .12s}
#avatar-wardrobe .aw-sw button:hover{transform:scale(1.14)}
#avatar-wardrobe .aw-sw button[aria-pressed=true]{box-shadow:0 0 0 2.5px #60a5fa,0 0 10px rgba(96,165,250,.65);transform:scale(1.1)}
#avatar-wardrobe .aw-sw input{width:26px;height:26px;padding:0;border:1px solid rgba(148,163,184,.35);border-radius:6px;background:none;cursor:pointer}
#avatar-wardrobe .aw-slider{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid rgba(148,163,184,.18);border-radius:12px;background:rgba(255,255,255,.04);margin-bottom:8px}
#avatar-wardrobe .aw-slider label{flex:0 0 74px;font-weight:600;font-size:12.5px;color:#e2e8f0}
#avatar-wardrobe .aw-slider input[type=range]{flex:1;accent-color:#3b82f6;cursor:pointer}
#avatar-wardrobe .aw-slider output{flex:0 0 42px;text-align:right;font:700 12.5px/1 ui-monospace,monospace;color:#93c5fd}
#avatar-wardrobe .aw-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 16px;border-top:1px solid rgba(148,163,184,.16);background:rgba(10,14,24,.94);flex:0 0 auto;flex-wrap:wrap}
#avatar-wardrobe .aw-status{font-size:12px;color:#94a3b8;min-height:1.2em}
#avatar-wardrobe .aw-acts{display:flex;gap:8px;flex-wrap:wrap}
#avatar-wardrobe .aw-bar button{min-height:38px;padding:7px 14px;border:1px solid rgba(148,163,184,.28);border-radius:10px;background:rgba(255,255,255,.07);color:#e2e8f0;font:600 13px/1 inherit;cursor:pointer;transition:all .14s}
#avatar-wardrobe .aw-bar button:hover:not(:disabled){background:rgba(255,255,255,.14);color:#fff}
#avatar-wardrobe .aw-bar .aw-ok{background:linear-gradient(135deg,#1d4ed8,#2563eb);border-color:#60a5fa;color:#fff;box-shadow:0 4px 16px rgba(37,99,235,.4)}
#avatar-wardrobe .aw-bar .aw-ok:hover:not(:disabled){filter:brightness(1.1)}
@media (max-width:760px){
 #avatar-wardrobe{width:calc(100vw - 10px);height:92dvh;border-radius:16px}
 #avatar-wardrobe .aw-sub{display:none}
 #avatar-wardrobe .aw-body{flex-direction:column}
 #avatar-wardrobe .aw-left{width:auto;flex:0 0 232px;border-right:0;border-bottom:1px solid rgba(148,163,184,.16);padding:8px;gap:6px}
 #avatar-wardrobe .aw-slots{gap:4px}
 #avatar-wardrobe .aw-scroll{padding:10px 12px}
 #avatar-wardrobe .aw-bar{padding:8px 12px}
}`;
  document.head.append(css);
  const dialog=document.createElement("dialog");dialog.id="avatar-wardrobe";dialog.setAttribute("aria-labelledby","avatar-wardrobe-title");
  document.body.append(dialog);
  let draft=null,before=null,activeTab="presets";
  dialog.addEventListener("close",()=>{
   stageClose();
   if(dialog.returnValue!=="ok"&&before)apply(before);
   before=null;
  });
  function el(tag,txt,parent,cls){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;parent?.append(e);return e;}
  const CAM_VIEWS={
   full:{pos:[0,1.08,4.65],look:[0,.88,0]},
   face:{pos:[0,1.62,1.65],look:[0,1.56,0]},
   upper:{pos:[0,1.38,2.65],look:[0,1.26,0]},
   back:{pos:[0,1.15,4.2],look:[0,.92,0]}
  };
  const stage={canvas:null,renderer:null,scene:null,camera:null,inst:null,raf:0,spin:0,drag:null,token:0,last:0,camMode:"full",pose:"idle",autoSpin:qs.get("avatarspin")!=="0",camPos:new T.Vector3(0,1.08,4.65),camLook:new T.Vector3(0,.88,0)};
  function loadSlots(){try{const a=JSON.parse(localStorage.getItem(SLOTS_KEY)||"[]");return Array.isArray(a)?a:[];}catch(_){return [];}}
  function saveSlot(i,p){const a=loadSlots();a[i]=structuredClone(p);try{localStorage.setItem(SLOTS_KEY,JSON.stringify(a));}catch(_){}}
  function stageOpen(){
   if(stage.renderer)return;
   const c=stage.canvas||(stage.canvas=document.createElement("canvas"));c.id="avatar-preview";c.setAttribute("role","img");c.setAttribute("aria-label",L("캐릭터 미리보기","Character preview"));
   try{stage.renderer=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true});}catch(_){stage.renderer=null;return;}
   stage.renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));stage.renderer.outputColorSpace=G.renderer?.outputColorSpace||stage.renderer.outputColorSpace;
   // 3점 스튜디오 조명 (헤미스피어 + 따뜻한 키 라이트 + 쿨 림 라이트)
   const sc=stage.scene=new T.Scene();
   sc.add(new T.HemisphereLight(0xf0f6ff,0x334155,1.65));
   const keyLight=new T.DirectionalLight(0xfff4e2,2.1);keyLight.position.set(2.4,3.8,3.2);sc.add(keyLight);
   const rimLight=new T.DirectionalLight(0x7cc4ff,1.35);rimLight.position.set(-2.5,2.6,-2.8);sc.add(rimLight);
   const disc=new T.Mesh(new T.CircleGeometry(.76,36),new T.MeshBasicMaterial({color:0x0f172a,transparent:true,opacity:.48}));disc.rotation.x=-Math.PI/2;sc.add(disc);
   const ring=new T.Mesh(new T.RingGeometry(.72,.77,40),new T.MeshBasicMaterial({color:0x60a5fa,transparent:true,opacity:.42,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.003;sc.add(ring);
   stage.camera=new T.PerspectiveCamera(27,1,.1,20);
   stage.camMode="full";stage.pose="idle";stage.autoSpin=qs.get("avatarspin")!=="0";
   stage.camPos.set(0,1.08,4.65);stage.camLook.set(0,.88,0);
   stage.camera.position.copy(stage.camPos);stage.camera.lookAt(stage.camLook);
   c.onpointerdown=e=>{if(stage.canvas!==c||stage.drag!==null||e.button!==0)return;stage.drag={id:e.pointerId,x:e.clientX};stage.autoSpin=false;try{c.setPointerCapture?.(e.pointerId);}catch(_){stage.drag=null;}};
   c.onpointermove=e=>{if(stage.canvas!==c||stage.drag?.id!==e.pointerId)return;stage.spin+=(e.clientX-stage.drag.x)*.012;stage.drag.x=e.clientX;};
   c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(stage.canvas===c&&stage.drag?.id===e.pointerId)stage.drag=null;};
   stage.last=performance.now();
   let lastW=0,lastH=0;
   const targetPos=new T.Vector3(),targetLook=new T.Vector3();
   const loop=now=>{stage.raf=requestAnimationFrame(loop);const dt=Math.min(.1,(now-stage.last)/1000);stage.last=now;
    const w=c.clientWidth|0,h=c.clientHeight|0;if(!w||!h)return;
    if(w!==lastW||h!==lastH){stage.renderer.setSize(w,h,false);lastW=w;lastH=h;stage.camera.aspect=w/h;stage.camera.updateProjectionMatrix();}
    const v=CAM_VIEWS[stage.camMode]||CAM_VIEWS.full;
    targetPos.set(v.pos[0],v.pos[1],v.pos[2]);targetLook.set(v.look[0],v.look[1],v.look[2]);
    const k=1-Math.exp(-dt*9);
    stage.camPos.lerp(targetPos,k);stage.camLook.lerp(targetLook,k);
    stage.camera.position.copy(stage.camPos);stage.camera.lookAt(stage.camLook);
    if(stage.drag==null&&stage.autoSpin)stage.spin+=dt*.45;
    if(stage.inst){stage.inst.wrapper.rotation.y=stage.spin;play(stage.inst,stage.pose,1);tick(stage.inst,dt);}
    stage.renderer.render(stage.scene,stage.camera);};
   stage.raf=requestAnimationFrame(loop);
  }
  function stageShow(p){
   if(!stage.renderer)return;const id=++stage.token;
   const swap=inst=>{if(id!==stage.token){release(inst);return;}paint(inst,p);
    if(stage.inst&&stage.inst!==inst){stage.inst.wrapper.removeFromParent();release(stage.inst);}
    stage.inst=inst;fit(inst,1.75,p);stage.scene.add(inst.wrapper);inst.clip=null;play(inst,stage.pose,1);};
   if(stage.inst&&sameParts(stage.inst.parts,p)){paint(stage.inst,p);fit(stage.inst,1.75,p);return;}
   make(p).then(swap).catch(e=>console.warn("[CampusAvatar] preview:",e.message||e));
  }
  function stageClose(){
   cancelAnimationFrame(stage.raf);stage.token++;stage.drag=null;
   if(stage.inst){stage.inst.wrapper.removeFromParent();release(stage.inst);stage.inst=null;}
   if(stage.renderer){stage.renderer.dispose();stage.renderer.forceContextLoss?.();stage.renderer=null;}
   stage.canvas?.remove();stage.canvas=null;
  }
  function preview(skipRender){draft=normalize(draft);apply(draft);if(skipRender)stageShow(draft);else render();}
  function render(){
   const prevScroll=dialog.querySelector(".aw-scroll")?.scrollTop||0;
   dialog.replaceChildren();
   // 헤더
   const hd=el("div",null,dialog,"aw-hd");
   const hdt=el("div",null,hd,"aw-hd-t");
   const heading=el("h2",L("3D 캐릭터 스튜디오","3D Character Studio"),hdt);heading.id="avatar-wardrobe-title";
   el("span",L("에타버스 통합 캐릭터 · 기기에 자동 저장","ETAVERSE Unified Avatar · Saved on device"),hdt,"aw-sub");
   const closeBtn=el("button","✕",hd,"aw-x");closeBtn.type="button";closeBtn.setAttribute("aria-label",L("닫기","Close"));closeBtn.onclick=()=>dialog.close("cancel");

   // 본문 2컬럼
   const body=el("div",null,dialog,"aw-body");
   const left=el("div",null,body,"aw-left");
   const stageBox=el("div",null,left,"aw-stage");
   if(stage.canvas)stageBox.append(stage.canvas);stageShow(draft);

   // 카메라 앵글 컨트롤
   const camBar=el("div",null,stageBox,"aw-cam");
   for(const [id,ko,en] of [["full","전신","Full"],["face","얼굴","Face"],["upper","상체","Upper"],["back","뒷모습","Back"]]){
    const b=el("button",L(ko,en),camBar,"aw-pill");b.type="button";b.setAttribute("aria-pressed",String(stage.camMode===id));
    b.onclick=()=>{stage.camMode=id;if(id==="back"){stage.spin=Math.PI;stage.autoSpin=false;}else if(id==="face"||id==="upper"){stage.spin=0;stage.autoSpin=false;}render();};
   }
   // 포즈 & 자동회전 컨트롤
   const poseBar=el("div",null,stageBox,"aw-pose");
   for(const [id,ko,en] of [["idle","서기","Idle"],["walk","걷기","Walk"],["run","달리기","Run"],["wave","인사","Wave"]]){
    const b=el("button",L(ko,en),poseBar,"aw-pill");b.type="button";b.setAttribute("aria-pressed",String(stage.pose===id));
    b.onclick=()=>{stage.pose=id;if(stage.inst){stage.inst.clip=null;play(stage.inst,id,1);}render();};
   }
   const spinBtn=el("button",stage.autoSpin?"⟳":"⏸",poseBar,"aw-pill");spinBtn.type="button";spinBtn.title=L("자동 회전","Auto spin");spinBtn.setAttribute("aria-pressed",String(stage.autoSpin));
   spinBtn.onclick=()=>{stage.autoSpin=!stage.autoSpin;render();};

   // 나만의 코디 3슬롯
   const slotsBar=el("div",null,left,"aw-slots");
   const savedSlots=loadSlots();
   for(let si=0;si<3;si++){
    const sl=el("div",null,slotsBar,"aw-slot");
    const has=!!savedSlots[si];
    const lb=el("button",has?L(`슬롯 ${si+1}`,`Slot ${si+1}`):L(`빈 슬롯 ${si+1}`,`Empty ${si+1}`),sl,"aw-slot-load");
    lb.type="button";lb.disabled=!has;
    lb.onclick=()=>{if(!savedSlots[si])return;draft=normalize(savedSlots[si]);preview();};
    const sb=el("button",L("저장","Save"),sl,"aw-slot-save");sb.type="button";
    sb.onclick=()=>{saveSlot(si,draft);render();};
   }

   // 오른쪽 탭 & 컨트롤 영역
   const right=el("div",null,body,"aw-right");
   const tabBar=el("div",null,right,"aw-tabs");tabBar.setAttribute("role","tablist");
   const TABS=[
    ["presets","✨ 코디","✨ Presets"],
    ["hair","💇 헤어","💇 Hair"],
    ["face","😊 얼굴","😊 Face"],
    ["outfit","👕 의상","👕 Outfit"],
    ["props","🎒 소품","🎒 Props"],
    ["body","📏 체형","📏 Body"]
   ];
   for(const [tid,ko,en] of TABS){
    const t=el("button",L(ko,en),tabBar,"aw-tab");t.type="button";t.setAttribute("role","tab");t.setAttribute("aria-selected",String(activeTab===tid));
    t.onclick=()=>{activeTab=tid;render();};
   }
   const scroll=el("div",null,right,"aw-scroll");

   const addSection=(ko,en)=>{const sec=el("div",null,scroll,"aw-sec");el("div",L(ko,en),sec,"aw-sec-h");return sec;};
   const addSwatch=(parent,k,ko,en)=>{
    const sec=el("div",null,parent,"aw-sec");el("div",L(ko,en),sec,"aw-sec-h");
    const sw=el("div",null,sec,"aw-sw");
    const orig=el("button","",sw);orig.type="button";orig.title=L("원래 색","Original");orig.setAttribute("aria-label",orig.title);orig.style.background="conic-gradient(#e33,#ec3,#3c6,#38e,#a3e,#e33)";orig.setAttribute("aria-pressed",String(!draft.colors[k]));
    orig.onclick=()=>{const c={...draft.colors};delete c[k];draft={...draft,colors:c};preview();};
    for(const hex of SWATCH[k]){const b=el("button","",sw);b.type="button";b.style.background=hex;b.setAttribute("aria-label",hex);b.setAttribute("aria-pressed",String(draft.colors[k]===hex));
     b.onclick=()=>{draft={...draft,colors:{...draft.colors,[k]:hex}};preview();};}
    const pick=el("input",null,sw);pick.type="color";pick.value=draft.colors[k]||"#888888";pick.setAttribute("aria-label",L("직접 고르기","Custom color"));
    pick.onchange=()=>{draft={...draft,colors:{...draft.colors,[k]:pick.value.toLowerCase()}};preview();};
   };
   const addKeyGrid=(ko,en,field,list,colorIdx)=>{
    const sec=addSection(ko,en),grid=el("div",null,sec,"aw-grid");
    for(const item of list){
     const b=el("button",null,grid,"aw-chip");b.type="button";b.setAttribute("aria-pressed",String(draft[field]===item[0]));
     if(colorIdx!=null&&item[colorIdx]){const d=el("span",null,b,"aw-dot");d.style.background=item[colorIdx];}
     el("span",L(item[1],item[2]),b);
     b.onclick=()=>{draft={...draft,preset:null,[field]:item[0]};preview();};
    }
   };
   const addIdxGrid=(ko,en,field,list)=>{
    const sec=addSection(ko,en),grid=el("div",null,sec,"aw-grid");
    list.forEach((item,idx)=>{
     const b=el("button",L(item[0],item[1]),grid,"aw-chip");b.type="button";b.setAttribute("aria-pressed",String((draft[field]|0)===idx));
     b.onclick=()=>{draft={...draft,[field]:idx};preview();};
    });
   };

   if(activeTab==="presets"){
    const sec=addSection("추천 코디 프리셋","Curated Presets"),grid=el("div",null,sec,"aw-grid");
    for(const pr of presets.values()){
     const shutP=PARTS.some(s=>locked(parts.get(pr[s])));
     const b=el("button",null,grid,"aw-chip");b.type="button";b.disabled=shutP;
     b.setAttribute("aria-pressed",String(draft.preset===pr.id&&PARTS.every(s=>draft[s]===pr[s])));
     el("span",(shutP?"🔒 ":"")+L(...pr.label),b);
     el("span",pr.body==="f"?L("여","F"):L("남","M"),b,"aw-tag");
     b.onclick=()=>{draft=normalize({...pr,preset:pr.id,face:draft.face,brow:draft.brow,mouth:draft.mouth,cheek:draft.cheek,tie:draft.tie,hScale:draft.hScale,wScale:draft.wScale,colors:{...pr.colors,hair:draft.colors.hair||pr.colors?.hair||BLACK_HAIR}});preview();};
    }
    if(VARSITY_COLLEGES.length){
     const vsec=addSection("단과대 과잠 원클릭","SNU College Varsity"),vgrid=el("div",null,vsec,"aw-grid");
     for(const [ko,en,hex] of VARSITY_COLLEGES){
      const b=el("button",null,vgrid,"aw-chip");b.type="button";
      b.setAttribute("aria-pressed",String(!!draft.varsity&&draft.outer==="none"&&draft.colors.top===hex.toLowerCase()));
      const d=el("span",null,b,"aw-dot");d.style.background=hex;
      el("span",L(ko,en),b);
      b.onclick=()=>{draft={...draft,preset:null,varsity:true,outer:"none",pat:"solid",colors:{...draft.colors,top:hex.toLowerCase()}};preview();};
     }
    }
   }else if(activeTab==="hair"){
    addSwatch(scroll,"hair","머리 색","Hair Color");
    if(HAIR_TARGETS.has(draft.head)){
     const sec=addSection(`헤어 스타일 (${HAIR_STYLES.length+1}종)`,`Hairstyles (${HAIR_STYLES.length+1})`),grid=el("div",null,sec,"aw-grid");
     const origBtn=el("button",L("원래 머리","Original"),grid,"aw-chip");origBtn.type="button";origBtn.setAttribute("aria-pressed",String(!draft.hair));
     origBtn.onclick=()=>{draft={...draft,hair:null};preview();};
     for(const h of HAIR_STYLES){
      if(!isProcHair(h[0])&&!parts.has(h[0]))continue;
      if(h[0]===draft.head)continue;
      const b=el("button",L(h[1],h[2]),grid,"aw-chip");b.type="button";b.setAttribute("aria-pressed",String(draft.hair===h[0]));
      b.onclick=()=>{draft={...draft,hair:h[0]};preview();};
     }
    }
    addIdxGrid("머리 묶음 (장식)","Hair Ties","tie",TIES);
   }else if(activeTab==="face"){
    const gsec=addSection("성별 / 체형 타입","Gender / Body Type"),ggrid=el("div",null,gsec,"aw-grid");
    for(const [id,b] of bodies){
     const x=el("button",L(...(b.label||[id,id])),ggrid,"aw-chip");x.type="button";x.setAttribute("aria-pressed",String(draft.body===id));
     x.onclick=()=>{if(draft.body===id)return;draft=normalize({body:id,face:draft.face,brow:draft.brow,mouth:draft.mouth,cheek:draft.cheek,hScale:draft.hScale,wScale:draft.wScale,colors:draft.colors});preview();};
    }
    const hsec=addSection("기본 얼굴형","Base Head"),hgrid=el("div",null,hsec,"aw-grid");
    for(const p of wardrobeParts(draft,"head")){
     const b=el("button",L(...(p.label||[p.id,p.id])),hgrid,"aw-chip");b.type="button";b.setAttribute("aria-pressed",String(draft.head===p.id));
     b.onclick=()=>{draft={...draft,preset:null,head:p.id};preview();};
    }
    addSwatch(scroll,"skin","피부 톤","Skin Tone");
    addIdxGrid("눈","Eyes","face",FACES);
    addIdxGrid("눈썹","Eyebrows","brow",BROWS);
    addIdxGrid("입","Mouth","mouth",MOUTHS);
    addIdxGrid("볼 / 주근깨","Cheeks","cheek",CHEEKS);
   }else if(activeTab==="outfit"){
    for(const slot of ["top","legs","feet"]){
     const sec=addSection(names[slot][0],names[slot][1]),grid=el("div",null,sec,"aw-grid");
     for(const p of wardrobeParts(draft,slot)){
      const b=el("button",L(...(p.label||[p.id,p.id])),grid,"aw-chip");b.type="button";b.setAttribute("aria-pressed",String(draft[slot]===p.id));
      b.onclick=()=>{draft={...draft,preset:null,[slot]:p.id};preview();};
     }
    }
    if(OUTERS.length>1)addKeyGrid(`아우터 (${OUTERS.length}종)`,`Outerwear (${OUTERS.length})`,"outer",OUTERS,3);
    if(PATTERNS.length>1)addKeyGrid(`옷 무늬 (${PATTERNS.length}종)`,`Patterns (${PATTERNS.length})`,"pat",PATTERNS,null);
    {
     const vsec=addSection("과잠 배지","Varsity Badge"),vgrid=el("div",null,vsec,"aw-grid");
     for(const [on,ko,en] of [[false,"안 입기","Off"],[true,"서울대 과잠","SNU Varsity"]]){
      const b=el("button",L(ko,en),vgrid,"aw-chip");b.type="button";b.setAttribute("aria-pressed",String(!!draft.varsity===on));
      b.onclick=()=>{draft={...draft,varsity:on};preview();};
     }
    }
    addSwatch(scroll,"top","상의 색","Top Color");
    addSwatch(scroll,"bottom","하의 색","Bottoms Color");
    addSwatch(scroll,"shoes","신발 색","Shoe Color");
   }else if(activeTab==="props"){
    if(HATS.length>1)addKeyGrid(`모자 / 머리장식 (${HATS.length}종)`,`Hats & Headwear (${HATS.length})`,"hat",HATS,null);
    if(GLASSES.length>1)addKeyGrid(`안경 / 마스크 (${GLASSES.length}종)`,`Glasses & Mask (${GLASSES.length})`,"glass",GLASSES,null);
    if(NECKS.length>1)addKeyGrid(`목도리 / 넥타이 (${NECKS.length}종)`,`Neck & Scarves (${NECKS.length})`,"neck",NECKS,null);
    if(BAGS.length>1)addKeyGrid(`가방 / 등 장식 (${BAGS.length}종)`,`Bags & Back (${BAGS.length})`,"bag",BAGS,null);
    if(HANDS.length>1)addKeyGrid(`손 소품 (${HANDS.length}종)`,`Hand Props (${HANDS.length})`,"hand",HANDS,null);
   }else if(activeTab==="body"){
    const sec=addSection("체형 비율","Body Proportions");
    const addRange=(ko,en,key,min,max)=>{
     const row=el("div",null,sec,"aw-slider");
     el("label",L(ko,en),row);
     const inp=el("input",null,row);inp.type="range";inp.min=String(min);inp.max=String(max);inp.step="1";inp.value=String(Math.round((draft[key]||1)*100));
     const out=el("output",inp.value+"%",row);
     inp.oninput=()=>{const v=Number(inp.value)/100;out.textContent=inp.value+"%";draft={...draft,[key]:v};preview(true);};
    };
    addRange("키","Height","hScale",88,112);
    addRange("체격","Build","wScale",90,112);
    const rbtn=el("button",L("기본 체형으로 초기화","Reset proportions"),sec,"aw-chip");rbtn.type="button";
    rbtn.onclick=()=>{draft={...draft,hScale:1,wScale:1};preview();};
   }

   // 하단 고정 액션 바
   const bar=el("div",null,dialog,"aw-bar");
   const msg=el("span",status==="loading"?L("캐릭터 불러오는 중…","Loading character…"):status==="failed"?L("불러오지 못했습니다. 다른 부품을 골라 보세요.","Could not load. Try another part."):"",bar,"aw-status");msg.setAttribute("role","status");
   pending?.then(done=>{if(dialog.open&&msg.isConnected)msg.textContent=!done?L("불러오지 못했습니다. 다른 부품을 골라 보세요.","Could not load. Try another part."):"";});
   const acts=el("div",null,bar,"aw-acts");
   const btn=(text,fn,cls)=>{const b=el("button",text,acts,cls);b.type="button";b.onclick=fn;return b;};
   btn(L("🎲 무작위","🎲 Random"),()=>{
    const bl=[...bodies.keys()],bId=bl[Math.floor(Math.random()*bl.length)],raw={body:bId,colors:{}};
    for(const s of PARTS){const l=listFor(bId,s).filter(p=>!locked(p));raw[s]=l[Math.floor(Math.random()*l.length)]?.id;}
    const rnd=n=>Math.floor(Math.random()*n);raw.face=rnd(FACES.length);
    draft=normalize(raw);
    for(const k of COLORS)if(Math.random()<.7)draft.colors[k]=SWATCH[k][rnd(SWATCH[k].length)];
    draft.colors.hair=krHair(Math.random()*1e6);
    if(HAIR_TARGETS.has(draft.head)&&Math.random()<.85)draft.hair=HAIR_STYLES[rnd(HAIR_STYLES.length)][0];
    draft.outer=Math.random()<.45?OUTERS[rnd(OUTERS.length)][0]:"none";
    draft.pat=draft.outer==="none"&&Math.random()<.55?PATTERNS[rnd(PATTERNS.length)][0]:"solid";
    draft.hat=Math.random()<.35?HATS[rnd(HATS.length)][0]:"none";
    draft.glass=Math.random()<.25?GLASSES[rnd(GLASSES.length)][0]:"none";
    draft.neck=Math.random()<.3?NECKS[rnd(NECKS.length)][0]:"none";
    draft.bag=Math.random()<.45?BAGS[rnd(BAGS.length)][0]:"none";
    draft.hand=Math.random()<.3?HANDS[rnd(HANDS.length)][0]:"none";
    draft.brow=Math.random()<.5?0:rnd(BROWS.length);draft.mouth=rnd(MOUTHS.length);draft.cheek=Math.random()<.5?0:rnd(CHEEKS.length);
    draft.tie=!isProcHair(draft.hair)&&Math.random()<.35?rnd(TIES.length):0;
    draft.hScale=Math.round((0.94+Math.random()*0.12)*100)/100;
    draft.wScale=Math.round((0.95+Math.random()*0.10)*100)/100;
    draft.preset=null;preview();
   });
   btn(L("취소","Cancel"),()=>dialog.close("cancel"));
   const ok=btn(L("✅ 이 모습으로","✅ Use this look"),async()=>{ok.disabled=true;const done=await apply(draft);
    if(!dialog.open||!ok.isConnected)return;
    ok.disabled=false;
    if(!done){msg.textContent=L("불러오지 못했습니다. 다른 부품을 골라 보세요.","Could not load. Try another part.");return;}
    if(!persist()){msg.textContent=L("외형을 저장하지 못했습니다.","Could not save your look.");return;}
    wavePending=1.6;dialog.close("ok");},"aw-ok");

   if(prevScroll)scroll.scrollTop=prevScroll;
  }
  function open(){
   if(dialog.open||!parts.size||classic)return;
   if(document.querySelector("dialog[open]"))return;
   try{window.Custom?.isOpen&&window.Custom.close();}catch(_){}
   try{window.GameMenu?.close?.();}catch(_){}
   const baseline=profile||initialProfile;
   before=baseline?structuredClone(baseline):null;draft=normalize(baseline||{});
   dialog.returnValue="";stageOpen();render();
   dialog.showModal();
  }

  function close(){if(dialog.open)dialog.close("cancel");}
  function toggle(){if(dialog.open)close();else open();}

  window.CampusAvatar={
   roomActor:visitor=>playerAttached&&profile?makeRoomActor(profile,visitor):Promise.resolve(null),
   get status(){return status;},get error(){return error;},get profile(){return structuredClone(profile);},
   get clip(){return player?.clip==null?null:clipNames[player.clip];},get model(){return player?.model||null;},get mixer(){return player?.mixer||null;},
   get skinCount(){return player?.skin||0;},get pending(){return pending;},get attached(){return playerAttached;},
   get isOpen(){return dialog.open;},
   get parts(){return order.map(id=>{const p=parts.get(id);return {id,body:p.body,slot:p.slot,label:p.label};});},
   get presets(){return [...presets.values()].map(p=>({id:p.id,body:p.body,label:p.label}));},
   get dressed(){return [...dressed.values()].map(r=>({kind:r.kind,parts:r.inst.key,clip:r.inst.clip}));},
   get poolSize(){let n=0;for(const v of pool.values())n+=v.length;return n;},
   register,encode,decode,normalize,netLook,step,
   apply:async raw=>{const ok=await apply(raw);if(ok)persist();return ok;},
   open,close,toggle
  };

  if(classic)return;
  pending=readProfile().then(first=>{
   initialProfile=first;return wear(first);
  }).catch(e=>{status="failed";error=String(e.message||e);console.warn("[CampusAvatar] fallback:",error);return false;});
 }

 const wait=setInterval(()=>{if(window.__g&&window.__g.P&&window.__g.P.obj){clearInterval(wait);boot(window.__g);}},150);
})();

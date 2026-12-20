// 아바타 절차 모션(점프, 낙하, 착지, 앉기, 걷기 기울기, 가만히 있을 때 잔동작)과 모션 크리틱
// avatar.js가 클립(Idle/Walk/Run)을 돌린 뒤 overlay(ins)로 덧입힌다. 브라우저 없이 tests/avatar-motion.mjs가 같은 코드를 시험한다.
import { STYLES, STY, nearPose, crossOk } from '../npc/walk-style.js';
const { max: Mx, min: Mn, abs: Ma, hypot: Mh, floor: Mf, random: Mrnd0, sin: Ms, cos: Mc, PI } = Math;
export const PB = ['UpperArmL', 'UpperArmR', 'LowerArmL', 'LowerArmR', 'UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'Torso', 'Head', 'FootL', 'FootR', 'WristL', 'WristR'];

// Walk and Run contact the ground with the same foot at phases .10 and .50
// in both shipped animation sets. Match fractional cycles, including the fade.
// In an interrupted crossfade the returning action can already carry most
// of the weight. Resume it at its current time, even during a quick pivot.
const FADE = .16;
function resumeWeight(ins, next, dt) {
  const left = Mx(0, ins.resumeEnd - next.getMixer().time - dt);
  next.setEffectiveWeight(1 - left / FADE);
  if (!left) ins.resumeEnd = 0;
}
export function switchClip(ins, key, rate = 1, dt = 0) {
  const next = ins.ac[key] || ins.ac.idle;
  if (!next) return;
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 1;
  const name = ins.ac[key] ? key : 'idle';
  if (ins.cl === name) {
    next.setEffectiveTimeScale(safeRate);
    if (ins.resumeEnd) resumeWeight(ins, next, dt);
    return;
  }
  const old = ins.ac[ins.cl];
  const interrupted = old && old.getEffectiveWeight?.() < 1;
  const weight = interrupted && next.isRunning() ? next.getEffectiveWeight() : 0;
  if (!weight) {
    next.reset();
    // Leaving a conversation mid-step. The last rendered foot matrices
    // still hold the landing pose in Root space, with +Z forward.
    if (!interrupted && ins.stopping && ins.cl === 'idle' && name === 'walk') {
      const l = ins.pb[10].matrix.elements[14], r = ins.pb[11].matrix.elements[14];
      const left = l > r, p = ins.stopping;
      let phase = left ? .1 : .6;
      // A fast reversal can trap the trailing foot behind the shin.
      // If both heels are well forward, free the longer stride first.
      if (p.reverse) {
        const pivot = left === (p.turn > 0);
        if (pivot) phase += .05;
        if (Mn(l,r) > .1) p.swing = left ? 0 : 1;
        else if (pivot) p.swing = left ? 1 : 0;
      }
      next.time = phase * next.getClip().duration;
    }
  }
  next.setEffectiveTimeScale(safeRate).setEffectiveWeight(1).play();
  ins.resumeEnd = 0;
  if (old && old !== next) {
    if ((ins.cl === 'walk' && name === 'run') || (ins.cl === 'run' && name === 'walk')) {
      const a = old.getClip?.().duration || 0, b = next.getClip?.().duration || 0;
      if (a > 0 && b > 0) {
        const ot = Number.isFinite(old.time) ? old.time : 0;
        next.time = (((ot / a + (name === 'run' ? .4 : .6)) % 1) + 1) % 1 * b;
        old.setEffectiveTimeScale(safeRate * a / b);
      }
    }
    if (interrupted) {
      // Preserve each outgoing contribution, including a third pose if
      // switching between walk, idle and run within a single fade.
      const duration = FADE * (1 - weight);
      for (const k in ins.ac) {
        const a = ins.ac[k];
        if (a === next || !a.enabled || !a.isScheduled()) continue;
        if (!duration || !a.getEffectiveWeight()) a.stop();
        else a.setEffectiveWeight(a.getEffectiveWeight()).fadeOut(duration);
      }
      ins.resumeEnd = next.getMixer().time + duration;
      resumeWeight(ins, next, dt);
    } else old.crossFadeTo(next, FADE, false);
  }
  ins.cl = name;
}

// Quaternius feet have independent Root tracks. Preserve the bind-space
// ankle socket when blending clips and applying a crouch or landing pose.
export function bindAnkles(pb) {
  return [0, 1].map(i => {
    const shin = pb[6 + i], foot = pb[10 + i];
    return shin && foot ? shin.worldToLocal(foot.getWorldPosition(foot.position.clone())) : null;
  });
}

export function createMotion(THREE, opt = {}) {
  const Mrnd = opt.random || Mrnd0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const _m = new THREE.Matrix4(), _r = [new THREE.Matrix4(), new THREE.Matrix4()], _pq = new THREE.Quaternion(), _aq = new THREE.Quaternion(), _iq = new THREE.Quaternion();
  // 부모 기준으로 바꾼 월드 축 회전: 뼈 로컬 축이 어떻게 놓였든 몸 기준으로 같은 방향으로 돈다
  const rotW = (b, axis, ang) => { if (!ang || !b) return; b.parent.getWorldQuaternion(_pq); _aq.setFromAxisAngle(axis, ang); b.quaternion.premultiply(_iq.copy(_pq).invert().multiply(_aq).multiply(_pq)); };
  // 절차 모션: 클립(Idle/Walk/Run) 위에 몸의 앞,옆,위 축(월드)으로 덧입힌다. 팔다리 로컬 축은 좌우와 체형마다 달라서
  // 로컬 오일러 부호만 뒤집으면 한쪽 팔이 몸 안으로 파고든다. 그래서 팔, 몸통, 머리, 다리 모두 몸 기준 축으로 돌린다.
  // mo: air 공중 시간, vy 수직 속도, jv 점프 종류, lead 앞발, landS 착지 세기, still 가만히 선 시간, fid 지금 하는 잔동작
  const mo = { air: 0, vy: 0, fallW: 0, jumpW: 0, landT: 0, landD: .32, landS: 1, hitT: 0, t: 0, force: null, seatRequested: false, seatPhase: 0, seatStyle: 1, sitW: 0, jv: 0, lead: 0,
    still: 0, idleW: 0, swW: 0, swB: 0, swC: 0, swPh: 0, pit: 0, fid: null, fidN: 5, fid0: '', look: [0, 0], lookC: [0, 0], lookN: 2, moveW: 0, runW: 0, yaw: null, turn: 0, sym: false };
  const ease = (a, b, k) => a + (b - a) * Mn(1, k), sm = x => (x = Mn(1, Mx(0, x)), x * x * (3 - 2 * x)), cl1 = x => Mn(1, Mx(-1, x));
  const _Fw = V3(), _Rt = V3(), _Up = V3(0, 1, 0), _d = V3(), _ax = V3(), _p1 = V3(), _p2 = V3(), _tg = V3();
  // 포즈: a 팔 [바깥으로, 앞으로, 팔꿈치, 아래팔 목표 위쪽, 안쪽, 뒤쪽] (0 왼팔, 1 오른팔), to,hd [숙임, 돌림, 기울임], F 허벅지 앞, K 무릎, dy 엉덩이 높이
  const P = { a: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], to: [0, 0, 0], hd: [0, 0, 0], F: [0, 0], K: [0, 0], turn: [0,0], dy: 0 };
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
    phone: [5.2, (u, t, side, ins) => {
      const scroll = swipe(t), read = sm((t - .3) * 2) * sm((4.9 - t) * 2);
      // Extend the supporting arm instead of hunching over the screen.
      // A deeper torso extends both arms along Z, while a larger head
      // brings the eyes closer. Leave a small downward angle for the eyes.
      const scale = ins.w.scale, head = ins.pb[9]?.scale.y || 1;
      const pitch = Mn(.57, Mx(.32, .45 * (1 + head - scale.z / Mx(.001, scale.y))));
      return { a: [[-.22, 1.4, .54, .03, .5], null],
        hd: [pitch * read - scroll * .01, .02, -.035], to: [0, .035, 0] };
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
    // 입김으로 손 녹이기: 모은 두 손을 입 앞으로 올려 두 번 불고 내린다
    warm: [2.6, (u, t) => { const up = sm(u * 4) * sm((1 - u) * 4), puff = .5 - .5 * Mc(t * 7); return { hd: [.1 - .07 * puff * up, 0, 0], to: [.05 * up, 0, 0] }; }], // 손은 warmHands IK
    // 하품: 고개와 윗몸을 젖혔다 돌아오고, 빈손으로 입을 가린다 (손은 yawnHand IK)
    yawn: [3.4, u => { const o = sm(u * 3) * sm((1 - u) * 2.5); return { hd: [-.3 * o, 0, .05 * o], to: [-.06 * o, 0, 0], a: both([.12 * o, 0, 0]) }; }],
    // 기침: 손으로 입을 가리고 고개와 윗몸을 두세 번 앞으로 짧게 숙인다 (손은 yawnHand IK, 입 앞)
    cough: [1.9, (u, t) => { const o = sm(u * 5) * sm((1 - u) * 4), k = Math.max(0, Ms(t * 13)) ** 3 * o; return { hd: [.08 * o + .16 * k, 0, 0], to: [.04 * o + .09 * k, 0, 0] }; }],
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

  function buildP(ins, sitDy, nod, laugh = 0, lauT = 0) {
    clrP();
    const { fallW: fw, jumpW: jw, sitW: sw, t } = mo, lw = mo.landT > 0 ? Ms(PI * Mn(1, mo.landT / mo.landD)) : 0;
    if (fw > .01) {
      const sL = Ms(t * 13) * .45, sR = Ms(t * 13 + 2.1) * .45, pL = Ms(t * 9) * .55;
      // 낙하: 팔은 옆으로 번쩍 들고 허우적, 다리는 자전거 페달처럼 번갈아
      addP(fw, { a: [[1.25 + sL, .25 * Ms(t * 7), .5 + sR], [1.25 + sR, .25 * Ms(t * 7 + 1.3), .5 + sL]], F: [.35 - pL, .35 + pL], K: [.7 - pL * .6, .7 + pL * .6], to: [-.18, 0, 0], hd: [-.25, Ms(t * 5) * .2, 0] });
    }
    if (jw > .01) addP(jw * (1 - fw), jumpP(mo.jv, Mn(1, Mx(0, mo.vy / 7)), mo.lead));
    if (mo.reach) addP(mo.reach, { a: both([.14, 1.12, .55]), hd: [.08, 0, 0] });
    if (sw > 0) {
      // Shift forward as the knees bend, then settle with a gentle breath.
      const lean = .11 + mo.seatStyle * .059 + .015 * Ms(t * 1.7) + 1.2 * (1 - sw);
      const ph = ins?.sphW || 0; // 앉아서 휴대폰: 고개를 숙이고 몸을 조금 앞으로
      addP(sw, { to: [lean + .07 * ph, .15 * mo.lookC[0] * (1 - ph), (mo.seatStyle - 1.5) * .014], hd: [mo.lookC[1] * (1 - ph) - lean * .45 + .42 * ph, mo.lookC[0] * (1 - ph), 0], dy: sitDy });
    }
    // 착지: 무릎 굽혀 웅크리고 몸통 앞으로, 팔은 앞으로 내밀어 균형
    if (lw > .01) addP(lw * mo.landS, { a: both([.3, .55, .55]), F: [.7, .7], K: [1.25, 1.25], to: [.32, 0, 0], hd: [-.2, 0, 0], dy: -.2 });
    if (mo.swW > .01) swimP(mo.swW, mo.swB, mo.swC, mo.swPh, t);
    // 걷기,달리기: 빠를수록 앞으로 기울고, 돌 때는 도는 쪽으로 몸을 눕히고 고개를 먼저 돌린다
    const tr = mo.turn * (1 - fw);
    addP(1, { to: [.03 * mo.moveW + .09 * mo.runW, .12 * tr, -.16 * tr * (.4 + mo.runW)], hd: [-.02 * mo.runW, .3 * tr, 0] });
    if (nod) { P.to[0] += .035 * nod; P.hd[0] += .16 * nod; }
    if (laugh > .01) { const b = Ms(lauT * 28) * .5 + .5; P.to[0] -= (.05 + .03 * b) * laugh; P.hd[0] -= (.16 + .06 * b) * laugh; } // 웃음: 젖히고 들썩임
    if (mo.listenPitch) P.hd[0] += mo.listenPitch * (1 - mo.idleW);
    if (mo.listenYaw) P.hd[1] += mo.listenYaw * (1 - mo.idleW);
    // 가만히: 숨쉬기, 몸무게 옮기기, 가끔 두리번, 잔동작
    const iw = mo.idleW;
    if (iw > .01) {
      addP(iw, { to: [Ms(t * 1.7) * .018, Ms(t * .31) * .035, Ms(t * .43) * .03], hd: [mo.lookC[1], mo.lookC[0], Ms(t * .37) * .02], a: both([.03 + Ms(t * 1.7) * .02, 0, .08]) });
      // 짝다리: 오래 서 있으면 한쪽 다리에 몸무게를 싣고 다른 무릎을 살짝 굽히며 몸통은 받친 다리 쪽으로 기운다. 사람마다 7~14초에 한 번 바꾼다 (추정)
      const per = 7 + ((ins.w?.id || 0) * 2654435761 >>> 0) % 8, sw2 = Mx(-1, Mn(1, Ms(2 * PI * (t / per + (ins.w?.id || 0) * .37)) * 3)), sh = iw * (mo.shiftW || 0) * (mo.fid ? .5 : 1) * (1 - (mo.sitW || 0));
      if (sh > .01) addP(sh, { F: [.08 * Mx(0, sw2), .08 * Mx(0, -sw2)], K: [.3 * Mx(0, sw2), .3 * Mx(0, -sw2)], to: [0, 0, -.035 * sw2] });
      const fd = mo.fid && FIDS[mo.fid.k];
      if (fd) { const u = mo.fid.t / fd[0]; addP(iw * sm(mo.fid.t / .45) * sm((fd[0] - mo.fid.t) / .5), fd[1](u, mo.fid.t, mo.fid.s, ins)); }
    }
    // 걸으며 휴대폰 화면 보기(walk-style.js screen): 서서 보는 잔동작과 같은 자세, 같은 시계(1~4.3초를 되풀이)
    if (mo.walkPhone > .01) addP(mo.walkPhone * (1 - iw), FIDS.phone[1](0, mo.walkPhoneT, 1, ins));
    if (mo.readF) {
      const w = sm(mo.readF);
      P.to[0] += .08*w;
      P.hd[0] = ease(P.hd[0], .39 - .1*sw + .018*Ms(t*2), w);
      P.hd[1] = ease(P.hd[1], .09*Ms(t*1.6), w);
    }
    let n = P.dy * P.dy; for (const a of P.a) for (const v of a) n += v * v; for (const v of [...P.to, ...P.hd, ...P.F, ...P.K]) n += v * v;
    return n > 1e-6;
  }

  // Turn the hand toward a world-space target without assuming the wrist bind axes.
  const aimHand = (wrist, tip, target, weight, roll = 0) => {
    if (!tip) return;
    wrist.getWorldPosition(_p1);
    _d.subVectors(tip.getWorldPosition(_p2), _p1).normalize();
    target.sub(_p1).normalize();
    _ax.crossVectors(_d, target);
    if (_ax.lengthSq() > 1e-6) rotW(wrist, _ax.normalize(), _d.angleTo(target) * weight);
    if (roll) rotW(wrist, target, roll * weight);
  };

  // Solve the elbow triangle in world space. The palm axes for both
  // rigs are +Y toward the knuckles, -Z into the palm.
  const armPose = (fixed = false) => ({ fixed, start: V3(), dir: V3(), bend: V3(), hand: new THREE.Quaternion() });
  // The occupied arm is solved at full weight after the torso pose.
  // Its three cached matrices are current. Pass the inverse parent
  // rotation down the chain instead of updating every finger twice.
  function alignBone(b, child, from, to) {
    _d.copy(child.position).normalize().applyQuaternion(b.quaternion);
    _ax.subVectors(to,from).normalize().applyQuaternion(_pq);
    b.quaternion.premultiply(_aq.setFromUnitVectors(_d,_ax));
    _pq.premultiply(_iq.copy(b.quaternion).invert());
  }
  function reach(upper, elbow, wrist, { start, dir, bend, hand, fixed, raise = 0 }, goal, weight, out = 0) {
    const hi = (fixed ? _p1.setFromMatrixPosition(elbow.matrixWorld) : elbow.getWorldPosition(_p1)).distanceTo(start);
    const lo = (fixed ? _p2.setFromMatrixPosition(wrist.matrixWorld) : wrist.getWorldPosition(_p2)).distanceTo(_p1);
    const d = dir.subVectors(goal,start).length();
    if (d < .001) return false;
    dir.multiplyScalar(1 / d);
    const along = Mn(hi, Mx(-hi, (hi * hi - lo * lo + d * d) / (2 * d)));
    bend.copy(_Fw).multiplyScalar(-.6).addScaledVector(_Up,raise-1).addScaledVector(_Rt, out);
    bend.addScaledVector(dir,-bend.dot(dir)).normalize();
    bend.multiplyScalar(Math.sqrt(Mx(0,hi * hi - along * along))).addScaledVector(dir,along).add(start);
    if (fixed) {
      _pq.setFromRotationMatrix(_m.extractRotation(upper.parent.matrixWorld)).invert();
      alignBone(upper,elbow,start,bend);
      alignBone(elbow,wrist,bend,goal);
      wrist.quaternion.multiplyQuaternions(_pq,hand);
      return true;
    }
    aimHand(upper,elbow,bend,weight);
    aimHand(elbow,wrist,goal,weight);
    wrist.parent.getWorldQuaternion(_pq);
    wrist.quaternion.slerp(hand.premultiply(_pq.invert()),weight);
    return true;
  }

  function holdUmbrella(ins, canopy, width) {
    const from = canopy.exchange;
    if (!from) return gripShaft(ins,canopy,ins.item ? 1 : 0,canopy.weight,0,width);
    // The free hand comes up from below. Keep one full grasp while
    // the other releases, also when playing the handover backwards.
    const t = canopy.t, give = sm((1-t)/.55), take = sm(t/.45);
    if (give) gripShaft(ins,canopy,from,give, .044*sm((t-.16)/.2));
    if (take) gripShaft(ins,canopy,-from,take,-.064*sm((.79-t)/.25));
  }

  function gripShaft(ins, canopy, sideHint, weight, rise = 0, sourceWidth) {
    const [left,right,el,er] = ins.pb, wl = ins.pb[12], wr = ins.pb[13];
    if (!left || !right || !el || !er || !wl || !wr) return;
    const arm = ins.rainArm ||= armPose();
    const { start, dir, bend, hand } = arm;
    // Solve in an unstretched rig. Body width scales X and Z together, but
    // world-space rotations through a nonuniform parent skew the wrist.
    const root = ins.w, width = root.scale.x, ratio = root.scale.y / (sourceWidth || width);
    const goal = _tg.set(canopy.x, canopy.y - .77 + rise, canopy.z);
    if (ratio !== 1) {
      root.getWorldPosition(_p1);
      goal.x = _p1.x + (goal.x - _p1.x) * ratio;
      goal.z = _p1.z + (goal.z - _p1.z) * ratio;
      root.scale.x = root.scale.z = root.scale.y;
    }
    const useLeft = sideHint ? sideHint > 0 : left.getWorldPosition(_p1).distanceToSquared(goal) < right.getWorldPosition(_p2).distanceToSquared(goal);
    const upper = useLeft ? left : right, elbow = useLeft ? el : er, wrist = useLeft ? wl : wr;
    // Wrist bind axes in both avatar rigs: +Y toward the knuckles, -Z
    // toward the palm. Hold the shaft inside the fingers, thumb side up.
    const side = useLeft ? 'L' : 'R', s = useLeft ? 1 : -1;
    // Set the desired palm orientation in world space. The grip is just
    // proximal to the metacarpal heads (147 to 152 mm on the middle ray).
    upper.getWorldPosition(start);
    const span = Mn(1, Mx(0, (Ma(_p1.subVectors(goal,start).dot(_Rt)) - .30) * 5));
    // Folded pose: turn about the same shaft as the instance, then keep
    // the lowered elbow wide enough to pass a jacket or a shopping bag.
    const drop=canopy.drop||0;
    if (canopy.solo) {
      const x=.16-.09*Ma(canopy.tilt||0)-.907*drop;
      dir.copy(_Fw).multiplyScalar(Math.sqrt(1-x*x)).addScaledVector(_Rt,s*x);
    }
    else {
      // Angle the palms toward each other at the exchange and turn the
      // wrist outward only at full lateral extension. Keep elbows apart.
      const k = canopy.mix;
      if (k) goal.y -= k*Mx(0,Mn(.022,goal.y-start.y-.14));
      const out = k == null ? 0 : sm((.19-_p1.dot(_Fw))/.19)*sm((s*canopy.side-.3)/.18);
      const share = k == null ? 1 : Mx(k*span,out);
      const cross = ins.item && k ? .82 * sm((.16-canopy.side)/.31) : canopy.exchange ? 2.4*k*(1-k) : 0;
      dir.copy(_Rt).multiplyScalar(s*(.28-cross + share*(.50 + span*.21))).addScaledVector(_Fw,.96-share*(.334+span*.55)-.74*out).normalize();
    }
    bend.copy(_Up).multiplyScalar(s);
    hand.setFromRotationMatrix(_m.makeBasis(bend,dir,_ax.crossVectors(bend,dir)));
    if (canopy.tilt) hand.premultiply(_aq.setFromAxisAngle(_Fw,canopy.tilt));
    if (canopy.pitch) hand.premultiply(_aq.setFromAxisAngle(_Rt,canopy.pitch));
    wrist.getWorldScale(_p1);
    goal.sub(_p2.set(0,.123*_p1.y,-.029*_p1.z).applyQuaternion(hand));
    // Bring a free hand up in front of its own hip before crossing.
    if (weight < 1 && canopy.exchange) {
      const x = _p1.subVectors(goal,start).dot(_Rt);
      goal.addScaledVector(_Rt,(s*.21-x)*(1-weight)).addScaledVector(_Fw,(.35+canopy.mix*Mx(0,.20-canopy.tz))*(1-weight));
    }
    arm.raise=.94*drop;
    if (!reach(upper,elbow,wrist,arm,goal,weight,canopy.mix ? s*canopy.mix*.35 : .57*s*drop)) { root.scale.x = root.scale.z = width; return; }
    closeHand(arm, wrist, side, weight,ins.p.body);
    root.scale.x = root.scale.z = width;
  }

  function closeHand(arm, wrist, side, weight,shaft) {
    const s = side === 'L' ? 1 : -1;
    const male=shaft==='m', fingers = arm[side] ||= [];
    if (!fingers.length) {
      const bind = (name, joint, x, y, z) => {
        const b = wrist.getObjectByName(name + joint + side);
        if (!b?.children[0]) return;
        fingers.push([b,b.quaternion.clone(),V3(x*s,y,z)]);
        // The run clip clenches the fingertips through the handle.
        if (shaft && joint===3) {
          const tip=b.children[0];
          fingers.push([tip,tip.quaternion.clone(),null,new THREE.Quaternion()]);
        }
      };
      for (const [name,x] of [['Index',.024],['Middle',0],['Ring',-.027],['Pinky',-.05]]) {
        bind(name,2,x,male ? .143 : .14,male ? -.04 : -.044);
        bind(name,3,x,male ? .122 : .11,male ? -.066 : -.047);
      }
      bind('Thumb',1,.038,.094,-.036);
      bind('Thumb',2,.017,.112,-.052);
    }
    arm.other = arm.active;
    arm.active = fingers;
    // A closed grip stays in wrist space. Reuse its rotations instead of
    // repeatedly aiming the individual finger joints under the umbrella.
    for (const pose of fingers) {
      const [b,saved,point,hold]=pose;
      saved.copy(b.quaternion);
      if (hold) b.quaternion.slerp(hold,weight);
      else {
        if (shaft && weight===1) b.quaternion.identity();
        aimHand(b,b.children[0],wrist.localToWorld(_tg.copy(point)),weight);
        if (shaft && weight===1) pose[3]=b.quaternion.clone();
      }
    }
  }

  const BAG_Z = Math.PI / 2;
  function holdItem(ins, citizen, width) {
    const { item, w:root } = ins, { cane, drop } = item;
    const upper = ins.pb[1], elbow = ins.pb[3], wrist = ins.pb[13];
    const arm = ins.itemArm ||= armPose(true);
    const { start, hand, dir, bend } = arm;
    const k = root.scale.y, sit = mo.sitW || 0, floor = citizen._gy || 0;
    start.setFromMatrixPosition(upper.matrixWorld);
    const swing = _p1.setFromMatrixPosition(wrist.matrixWorld).sub(start).dot(_Fw) / k;
    let x = -.293, z = .085 + .49*swing;
    let y = start.y - (.48 - .25*swing*swing) * k;
    const seat = citizen.st;
    let tuck = 0;
    if (seat?.trail) {
      const offset = (citizen.x-seat.x)*Ms(seat.yaw) + (citizen.z-seat.z)*Mc(seat.yaw);
      tuck = sm((1.34-Ma(offset))/.48) * sm(1-Mc(citizen.yaw-seat.yaw));
    }
    const run = citizen.gaitMode === 2 ? 1-(citizen.fadeWeight || 0)
      : citizen.fadeMode === 2 ? citizen.fadeWeight : 0;
    const carry=!cane && !sit ? run : 0;
    if (cane) {
      const t = ((citizen.p || 0) + .83) % 1, move = mo.moveW || 0;
      // Plant the tip for a quarter stride, less when running. The shoulder,
      // wrist and cane still rotate above that fixed support point.
      const stride = ease(CLIP_V.m[0]*4/3,CLIP_V.m[1]*.8,run) / (ins.sc0 || 1);
      const stance = .25-.065*run, air = Mx(0,(t-stance)/(1-stance));
      const step = stride * (stance*.5 - t + sm(air)) * move * (1-tuck);
      item.rotation.x = -.075 - .265*sit - step + .065*tuck;
      const lift = Ms(air*PI);
      y = floor + .008 + k * (drop*Mc(item.rotation.x) + move*.08*lift*(.16+.84*lift));
      z = .182 + .438*sit - .1*tuck + .12*move*(1-tuck) + step + drop*Ms(item.rotation.x);
      x = -.273 - .077*sit + .038*tuck;
    } else {
      if (carry) {
        // Leaning forward moves the shoulder ahead of the hips. Let the
        // grip follow so the elbow doesn't lock at the front of a stride.
        const lead=_p2.subVectors(start,root.position).dot(_Fw)/k;
        x+=.018*carry;
        z=ease(z,.8*lead+.08+.4*swing,carry);
        y+=.01*carry*k;
      }
      // Draw a bag inward before passing an armrest on the right.
      x += .038*tuck - .171*sit;
      y += .143*tuck;
      z = ease(z,.113,tuck);
      item.rotation.x = -.4 * swing * (1-sit) - (.035+.22*swing)*carry;
      z = ease(z, .088, sit);
      y = ease(y, floor + (mo.seatHeight || .462) + .015 + drop*k, sit) + .63*k*sit*(1-sit);
    }
    const goal = _tg.copy(root.position).addScaledVector(_Rt, x*k).addScaledVector(_Fw, z*k);
    // At a table the next chair is only .70 m away. Keep the handle
    // beside the chair and angle the cane under the table, clear of the rim.
    const table = mo.tableYaw != null && sit;
    if (table) {
      const yaw=mo.tableYaw, r=k/width;
      const turn = citizen.transfer;
      const clear = turn && mo.seatHeight < .6 ? sm(turn.elapsed*6) * (cane ? sm((1-turn.turn)*3) : 1) : 0;
      const ahead = ease(cane ? .14 : .095, .025, clear);
      const span = .29 + (cane ? .035 : .07) * clear;
      goal.x=ease(goal.x,root.position.x+(citizen.x-root.position.x-span*Mc(yaw)+ahead*Ms(yaw))*r,sit);
      goal.z=ease(goal.z,root.position.z+(citizen.z-root.position.z+span*Ms(yaw)+ahead*Mc(yaw))*r,sit);
      item.rotation.x=ease(item.rotation.x,cane ? (mo.seatHeight>.6 ? -.20 : -.92 + .39*clear) : 0,sit);
      y=ease(y,floor+(cane ? .013+k*drop*Mc(item.rotation.x) : (mo.seatHeight || .462)+.03),sit);
    }
    // Yaw around the table normal before tilting the cane.
    if (table || item.rotation.y) {
      let turn = table ? mo.tableYaw - citizen.yaw : 0;
      if (Ma(turn) > PI) turn -= Math.round(turn / (2 * PI)) * (2 * PI);
      item.rotation.set(item.rotation.x, turn * sit, 0, 'YXZ');
    }
    // 비를 맞으며 걸으면 가방을 머리 위로 눕혀 든다: 가방 손은 머리 오른쪽 위, 가방은 머리 위를 가로지르고 다른 손이 끝을 받친다
    const sb = !cane && !sit && !table ? ins.bagSh || 0 : 0;
    item.rotation.z = sb * BAG_Z;
    if (sb > .01) {
      ins.pb[9].getWorldPosition(_p2).addScaledVector(_Up, .24 * k).addScaledVector(_Rt, -.15 * k).addScaledVector(_Fw, -.02 * k);
      goal.x += (_p2.x - goal.x) * sb; goal.z += (_p2.z - goal.z) * sb; y += (_p2.y - y) * sb;
    }
    goal.y = y;
    // Knuckles down along the strap, palm toward the leg.
    const pitch = table ? ease(.204, -.21, sit) : .204 + (cane ? .35*sit : (.18+.2*swing)*carry);
    bend.copy(_Fw).multiplyScalar(-Mc(pitch)).addScaledVector(_Up,-Ms(pitch));
    dir.copy(_Up).multiplyScalar(-Mc(pitch)).addScaledVector(_Fw,Ms(pitch));
    const angle = table ? ease(.11, .28, sit) : .11 + (cane ? .24 : .68)*sit + .15*carry;
    dir.multiplyScalar(Mc(angle)).addScaledVector(_Rt,-Ms(angle));
    hand.setFromRotationMatrix(_m.makeBasis(bend,dir,_ax.crossVectors(bend,dir)));
    goal.sub(_p2.set(0,.123*k,-.029*k).applyQuaternion(hand));
    // Lead with the elbow while the cane is swinging under the table.
    arm.raise = (table ? (cane ? .05 : .38) : .77)*sit + (cane ? (table ? 2.6 : .3) : 1.35)*sit*(1-sit) + .6*sb;
    const spread = table ? (cane ? .19 : .52) : (cane ? .46 : .34);
    if (!reach(upper,elbow,wrist,arm,goal,1,-.65+spread*sit)) return;
    if (!arm.active) {
      // Unlike the umbrella grip these fingers never release or change
      // sides. Cache the solved shape in wrist space for the whole clip.
      closeHand(arm,wrist,'R',1);
      for (const [b,q] of arm.active) q.copy(b.quaternion);
    } else for (const [b,q] of arm.active) b.quaternion.copy(q);
    root.worldToLocal(wrist.localToWorld(item.position.set(0,.123,-.029)));
  }

  // Both sides of a conversation. Index the steps by actual yaw so slower turns
  // and low frame rates don't slide both feet between independent timers.
  function stepPivot(cue, yaw, delta, dt, blocked) {
    if (blocked) { mo.pivot = null; return; }
    let p = mo.pivot;
    if (!p && cue && Ma(cue.arc) > .17) {
      if (delta * cue.arc < 0 || Ma(delta) > .26) delta = 0;
      const arc = cue.arc + delta, count = Ma(arc) < 1.7 ? 2 : 4;
      p = mo.pivot = { cue, first: arc > 0 ? 0 : 1, start: yaw - delta,
        count, step: arc / count, angle: [0,0], lift: [0,0], fade: 1 };
    }
    if (!p) return;
    if (p.cue !== cue || p.cut || p.fade < 1 || Ma(yaw + cue.arc - p.start - p.count*p.step) > .03) {
      // A cancelled conversation at rest sets the lifted foot down first.
      // On a new stride let the mixed clip take over immediately instead.
      if (!mo.moving && p.fade === 1) {
        if (!p.cut) {
          p.a = p.angle[0] - delta;
          p.b = p.angle[1] - delta;
          p.initial = p.lift[p.swing];
        }
        p.cut = (p.cut || 0) + dt / .18;
        if (p.cut >= 2) { mo.pivot = null; return; }
        const j = Mf(p.cut), u = p.cut - j, i = p.swing ^ j, start = i ? p.b : p.a;
        p.angle[i] = start * (1 - sm(u));
        p.angle[1-i] = j ? 0 : i ? p.a : p.b;
        p.lift[1-i] = 0;
        p.lift[i] = (j ? 0 : p.initial * (1 - sm(u))) + .032 * sm(Ma(start) * 2.3) * Ms(PI*u) ** 2;
        p.sway = (i ? .47 : -.47) * p.lift[i];
        p.drop = .012 * (1 - sm(p.cut - 1)) + .20 * p.lift[i];
        return;
      }
      const fade = Mx(0,p.fade - dt / .18), k = sm(fade) / sm(p.fade);
      if (!fade) { mo.pivot = null; return; }
      p.fade = fade; p.sway *= k; p.drop *= k;
      for (let i = 0; i < 2; i++) { p.lift[i] = Mx(0, p.lift[i] - dt * 1.4); p.angle[i] = (p.angle[i] - delta * .65) * k; }
      return;
    }
    const q = Mx(0, (yaw - p.start) / p.step), n = p.count;
    if (q >= n - .001 || Ma(cue.arc) < .001) { mo.pivot = null; return; }
    // Subtract the body's yaw from each shoe. In one pair of steps each
    // shoe swings through twice the step angle, then holds a fixed bearing.
    const j = Mf(q), u = q - j, i = (j + p.first) & 1;
    // Put both feet down briefly during weight transfer. On slow phones
    // a single rendered interval can span the end of one step and the next.
    const v = Mx(0,Mn(1,(u-.07)/.86)), size = Mn(1, Ma(p.step) * 1.6), up = Ms(PI * v) ** 2 * size;
    p.swing = i;
    p.angle[i] = (2 * sm(v) - u - (j & 1)) * p.step;
    p.angle[1-i] = ((j & 1) - u) * p.step;
    p.lift[i] = .047 * up; p.lift[1-i] = 0;
    p.sway = (i ? .022 : -.022) * up;
    p.drop = .012 * size * sm(Mn(q,n-q) * 2) + .01 * up;
  }
  // Walk can finish with the opposite foot forward to Idle. Recover the
  // last rendered soles before updating their matrices. Both shipped rigs
  // key static landing transforms in Root space, shared across body sizes.
  function finishStep(ins, p) {
    if (!p.feet) {
      const tracks = ins.ac.idle.getClip().tracks;
      p.feet = [10,11].map(j => {
        const f = ins.pb[j], key = k => tracks.find(t => t.name === f.name + k)?.values;
        const pos = key('.position'), rot = key('.quaternion');
        return { from: V3().setFromMatrixPosition(f.matrix), rotation: f.quaternion.clone().setFromRotationMatrix(f.matrix),
          to: pos ? V3().fromArray(pos) : f.position.clone(), end: rot ? f.quaternion.clone().fromArray(rot) : f.quaternion.clone() };
      });
      // When the heels are level, settle onto the leading shoe.
      const left = p.feet[0].from, right = p.feet[1].from;
      p.first = left.y-right.y > .05*(left.z-right.z) ? 0 : 1;
      const support = p.feet[1-p.first], normal = V3(0,0,-1).applyQuaternion(support.rotation);
      support.flat = new THREE.Quaternion().setFromUnitVectors(normal,_Up).multiply(support.rotation);
      p.compress = Mn(.095,Mx(.036,support.from.y - .021) + .037 * sm((support.from.z-.08)*4));
      // A trailing right leg cannot pass the forward left shoe in one step
      // on narrow rigs. Land wider first, then bring that foot forward.
      if (p.first && support.from.z > -.12 && support.from.x - p.feet[1].to.x < .16) {
        p.third = true;
        p.cue.stop = .54;
      }
    }
    const t = p.time / .2, weight = p.weight = 1 - (p.release || 0);
    const last = p.third ? Mx(0,Mn(1,(p.time-.4)/.14)) : 1;
    p.drop = (p.compress * sm(t*2.15) * sm((2-t)*1.75) + .014 * (1-last)) * weight;
    for (let i = 0; i < 2; i++) {
      const f = ins.pb[10+i], a = p.feet[i];
      const u = Mn(1,Mx(0,t - (i === p.first ? 0 : 1)));
      a.phase = sm(u);
      a.out = i && p.third ? a.phase * (1-sm(last)) : 0;
      p.lift[i] = (.042 * Ms(PI*u) ** 2 + (i && p.third ? .023 * Ms(PI*last) ** 2 : 0)) * Mx(0,1-3*(p.release||0));
      _aq.copy(a.rotation);
      if (a.flat) _aq.slerp(a.flat,sm(t*2.3));
      f.quaternion.slerp(_aq.slerp(a.end, a.phase),weight);
    }
  }

  // Two-bone IK, preserving the idle knee pole and the mirrored ankle socket.
  function pivotLeg(ins, p, hip, knee, i, ratio) {
    const a = _p1.setFromMatrixPosition(hip.matrixWorld), b = _p2.setFromMatrixPosition(knee.matrixWorld);
    const c = _tg.setFromMatrixPosition(_r[i]).applyMatrix4(knee.matrixWorld);
    const root = ins.w.matrixWorld.elements, x = c.x - root[12], z = c.z - root[14];
    const tuck = 1 - 5 * p.lift[i], cs = Mc(p.angle[i]) * tuck, sn = Ms(p.angle[i]) * tuck;
    // Approximate shoe support in rig metres from the 21 GLB soles.
    // +Y points to the toe. Include pitch and roll during an idle crossfade.
    const f = ins.pb[10+i].matrixWorld.elements;
    const sole = root[13] + .0229 * ins.w.scale.y + .052 * Ma(f[1]) + Mx(-.212 * f[5], .036 * f[5]);
    if (!p.feet && !p.drop && !p.angle[i] && !p.lift[i] && c.y >= sole) return;
    const goal = p.goal ||= V3();
    goal.set(root[12] + x*cs + z*sn, Mx(c.y, sole) + p.drop + p.lift[i], root[14] + z*cs - x*sn)
      .addScaledVector(_Fw, p.sway * ratio).addScaledVector(_Rt, -p.sway * ratio);
    if (p.feet) {
      // Lower the sole as the heel rolls down. Leave a few mm for the
      // skinned heel on a fully extended stride. Manual input fades this out.
      const l = p.feet[i], v = _ax.lerpVectors(l.from,l.to,l.phase).applyMatrix4(ins.pb[10+i].parent.matrixWorld);
      v.addScaledVector(_Rt, (i ? -1 : 1) * p.lift[i] - .072*l.out).addScaledVector(_Fw,-.15*l.out);
      if (p.release) {
        const dx = v.x - root[12], dz = v.z - root[14];
        v.x = root[12] + dx*cs + dz*sn;
        v.z = root[14] + dz*cs - dx*sn;
      }
      const heel = l.flat ? .0036 * sm((Ma(l.from.z)-.13)*6) * (1-l.phase) : 0;
      v.y = Mx(sole+p.drop+heel,v.y - (l.flat ? .034*sm(p.time*12) : 0)) + p.lift[i];
      if (p.release) v.y = Mx(sole+p.drop, v.y - .25*p.release);
      goal.lerp(v,p.weight);
      if (p.swing === i) {
        const up = Ms(PI*p.release) ** 2;
        goal.x += (a.x-goal.x) * .52 * up;
        goal.z += (a.z-goal.z) * .52 * up;
        goal.y += .04 * up;
      }
    }
    const pole = p.pole ||= V3();
    const hi = b.distanceTo(a), lo = c.distanceTo(b);
    _d.subVectors(c,a).normalize();
    pole.subVectors(b,a); pole.addScaledVector(_d,-_d.dot(pole));
    if (p.feet && p.feet[i].flat)
      pole.normalize().lerp(_ax.setFromMatrixColumn(ins.pb[10+i].matrixWorld,1).normalize(), .8 * sm(p.time*9) * (1-p.feet[i].phase) * p.weight);
    const len = _d.subVectors(goal,a).length();
    if (len < .001) return;
    _d.multiplyScalar(1 / len);
    const along = Mx(-hi, Mn(hi, (hi*hi - lo*lo + len*len) / (2*len)));
    pole.addScaledVector(_d,-pole.dot(_d)).normalize()
      .multiplyScalar(Math.sqrt(Mx(0,hi*hi - along*along))).addScaledVector(_d,along);
    b.sub(a);
    _ax.crossVectors(b,pole);
    if (_ax.lengthSq() > 1e-12) rotW(hip,_ax.normalize(),b.angleTo(pole));
    hip.updateMatrixWorld(true);
    b.setFromMatrixPosition(knee.matrixWorld);
    c.setFromMatrixPosition(_r[i]).applyMatrix4(knee.matrixWorld).sub(b);
    goal.sub(b); _ax.crossVectors(c,goal);
    if (_ax.lengthSq() > 1e-12) rotW(knee,_ax.normalize(),c.angleTo(goal));
  }

  // Solve the vertical chain in the sagittal plane. Keep the lateral spread
  // of the idle clip. On a high stool the thighs still need seat support,
  // so allow the feet to hang when the floor is out of comfortable reach.
  function seatLeg(hip, knee, i, sitDy, turn) {
    const a = _p1.setFromMatrixPosition(hip.matrixWorld);
    const b = _p2.setFromMatrixPosition(knee.matrixWorld);
    const ankle = _tg.setFromMatrixPosition(_r[i]).applyMatrix4(knee.matrixWorld);
    let lift = 0;
    P.turn[i] = 0;
    // In a low chair turn one shoe at a time. The hip and toes follow
    // the same bearing, with the free shoe just clear of the floor.
    if (turn?.sitting && turn.turn && mo.seatHeight < .6) {
      const count = Ma(turn.sweep) > 2.4 ? 6 : Ma(turn.sweep) > 1.25 ? 4 : 2;
      const q = count * turn.elapsed/turn.duration, j = Mf(q), t = q-j;
      const swing = ((j + (turn.sweep > 0 ? 0 : 1)) & 1) === i;
      const planted = swing ? 2 * ease(sm(t), t, .38) - (j & 1) : j & 1;
      P.turn[i] = ((j + planted) / count - turn.turn) * turn.sweep;
      if (swing) lift = .029 * Ms(PI*t)**2;
    }
    const drop = a.y - ankle.y + P.dy - lift;
    ankle.sub(b);
    b.sub(a);
    const f = b.dot(_Fw), k = ankle.dot(_Fw);
    const thigh = Mh(f, b.y), shin = Mh(k, ankle.y);
    if (!thigh || !shin) return;
    const angle = Math.atan2(k, -ankle.y);
    // A park bench can be a high seat for a child. Use the final drop and
    // actual limb lengths, not the catalogue height of the chair.
    const high = sm(((drop + sitDy - P.dy - shin) / thigh - .30) * 4);
    const step = (mo.seatStyle & 1 ? -.1 : .1) - .055;
    const tuck = ease(angle, (i ? step : -step) - .28 * high, mo.sitW);
    const bend = Mx((1.27 + .22 * high) * mo.sitW, Math.acos(cl1((drop - shin * Mc(tuck)) / thigh)));
    P.F[i] = bend - Math.atan2(f, -b.y);
    P.K[i] = P.F[i] + angle - tuck;
    // 다리 꼬기: 위 다리 허벅지를 더 들어 아래 허벅지 위에 얹고 몸 가운데로 돌린다. 정강이는 같은 만큼 접혀 수직으로 걸리고 발은 바닥에서 뜬다
    const cw = mo.crossW || 0;
    if (cw > .001 && i === mo.crossTop) { const side = (i ? -1 : 1) * (mo.legS || 1); P.F[i] += .42 * cw; P.K[i] += .42 * cw; P.turn[i] -= side * .3 * cw; }
  }

  // Rest the hands on the actual thighs, palms angled down and inward.
  // Hold the wrist height relative to the knee as the torso breathes.
  function restHand(ins, i, side, dinner) {
    const upper = ins.pb[i], elbow = ins.pb[i+2], wrist = ins.pb[i+12];
    if (!upper || !elbow || !wrist) return;
    const arm = ins.lapArm ||= armPose();
    const { start, dir, bend, hand } = arm;
    const a = ins.pb[i+4].getWorldPosition(_p1), b = ins.pb[i+6].getWorldPosition(_p2);
    const len = a.distanceTo(b);
    // The skirt bridges both thighs and ends above the knees. Keep the
    // fingers inside the hem, following the slope of each side of the fold.
    // Fractions of the posed thigh, sampled offline across seat heights.
    const skirt = ins.p?.legs === 'f-formal-legs';
    // On shorter thighs the hands cover more of the fold. Move the
    // palms apart and relax the elbows clear of the backpack straps.
    const short = skirt ? sm((.478 - len) * 10.75) : 0;
    const span = skirt ? (i ? .235 + .06*short : .325 - .065*short) : (i ? .36 : .5) + (mo.seatStyle & 2 ? .025 : -.01) * side;
    const lift = skirt ? (i ? .363 + .049*short : .293 + .022*short) : .243;
    const goal = _tg.copy(a).lerp(b, span).addScaledVector(_Up, len * lift)
      .addScaledVector(_Rt, side * (skirt ? len * (i ? .027 + .031*short : .098*short) : .012));
    // Bring long sleeves back from the lip of the dining table.
    if (dinner && !skirt) {
      const x = Ms(mo.tableYaw), z = Mc(mo.tableYaw);
      const back = Mx(0,(goal.x-dinner.x)*x + (goal.z-dinner.z)*z - .18);
      goal.x -= x*back; goal.z -= z*back;
    }
    // Bring the hands round the rising knees before lowering them. The
    // same arc plays backwards when standing, with no clip or state added.
    if (skirt && mo.sitW < 1) {
      const arc = len * (1 - mo.sitW);
      goal.addScaledVector(_Rt, side * arc * .3).addScaledVector(_Up, arc * .42).addScaledVector(_Fw, arc * .4);
    }
    dir.subVectors(b,a).addScaledVector(_Rt, -side * (skirt ? len * (i ? .2 + .137*short : .166 - .11*short) : .075))
      .addScaledVector(_Up, skirt ? len * (i ? -.011 + .028*short : .027 + .01*short) : -.053).normalize();
    bend.crossVectors(dir, _Up).normalize();
    if (skirt) bend.applyAxisAngle(dir, -side * (i ? .29 - .06*short : .23 - .217*short));
    hand.setFromRotationMatrix(_m.makeBasis(bend, dir, _ax.crossVectors(bend,dir)));
    upper.getWorldPosition(start);
    reach(upper,elbow,wrist,arm,goal,sm(mo.seatPhase * 1.4),side * (.26 + .7*short));
  }

  // The two hands meet the lower corners before the book rises. Attach it to
  // the same root as the wrists so width changes preserve the grip.
  function readBook(ins, sides) {
    const { w, pb } = ins, book = mo.book;
    if (!pb[0] || !pb[1] || !pb[2] || !pb[3] || !pb[12] || !pb[13]) return;
    const arm = ins.pageArm ||= { ...armPose(), center: V3(), normal: V3(), along: V3() };
    const { start, dir, bend, hand, center, normal, along } = arm;
    const k = w.scale.y, grip = sm(mo.readF * 2.2), lift = sm((mo.readF - .46) / .54);
    const tilt = .22 + lift * (.18 + .018*Ms(mo.t*1.35));
    normal.copy(_Up).multiplyScalar(Mc(tilt)).addScaledVector(_Fw,-Ms(tilt));
    along.copy(_Fw).multiplyScalar(Mc(tilt)).addScaledVector(_Up,Ms(tilt));
    center.copy(pb[0].getWorldPosition(_p1)).lerp(pb[1].getWorldPosition(_p2),.5);
    // Draw the book in as it rises. The elbows stay bent, wrists in line with the forearms.
    center.addScaledVector(_Fw, (.34 - .02*lift)*k).addScaledVector(_Up, (-.254 + .144*lift)*k);
    if (book) {
      if (book.parent !== w) w.add(book);
      book.position.copy(center).applyMatrix4(_m.copy(w.matrixWorld).invert());
      book.rotation.x = -tilt;
      book.visible = grip >= .999;
    }
    for (let i = 0; i < 2; i++) {
      const side = sides[i], wrist = pb[i+12];
      const goal = _tg.copy(center).addScaledVector(_Rt, side*.120*k)
        .addScaledVector(normal,(ins.p?.body==='f'?-.025:-.020)*k).addScaledVector(along,-.172*k);
      dir.copy(along).addScaledVector(_Rt,-side*.065).addScaledVector(normal,-.016).normalize();
      bend.crossVectors(normal,dir).normalize().applyAxisAngle(dir,side*.22);
      hand.setFromRotationMatrix(_m.makeBasis(bend,dir,_ax.crossVectors(bend,dir)));
      pb[i].getWorldPosition(start);
      reach(pb[i],pb[i+2],wrist,arm,goal,grip,side*.36);
      // Roll the thumb around the fore-edge. The metacarpal stays under
      // the cover while the pad rests on the outer margin of the page.
      const digits = arm[i] ||= [[.177,.026,-.102],[.156,.04955,-.095],[.128,.0495,-.083]].map(([x,y,z],j) => {
        const b = wrist.getObjectByName('Thumb' + (j+1) + (i ? 'R' : 'L'));
        return b?.children[0] && [b,b.quaternion.clone(),x,y,z];
      }).filter(Boolean);
      arm.active = true;
      for (const [bone, saved, x, y, z] of digits) {
        saved.copy(bone.quaternion);
        goal.copy(center).addScaledVector(_Rt,x*side*k).addScaledVector(normal,y*k).addScaledVector(along,z*k);
        aimHand(bone,bone.children[0],goal,grip);
      }
    }
  }

  // The bowl belongs to the table, the lips to this particular head.
  // Reach with the free arm. A cane or bag keeps its own hand.
  function eat(ins, spoon, i, side, width) {
    const {pb,sp,w} = ins, upper=pb[i], elbow=pb[i+2], wrist=pb[i+12];
    if (!sp || !upper || !elbow || !wrist || !pb[9]) return;
    const arm = ins.mealArm ||= {...armPose(), tip:V3(), axis:V3(), grip:V3()};
    const {start,dir,bend,hand,tip,axis,grip} = arm;
    const snack=spoon===ins.skewer;
    const weight=(spoon.weight+sm(spoon.weight))*.5, lift=spoon.lift;
    const arc=weight<1 ? Ms(PI*weight) : 0;
    const ratio=w.scale.y/width, root=w.position;
    if (sp.lips) tip.copy(sp.lips);
    else tip.copy(sp.l).lerp(sp.r,.5).addScaledVector(sp.u,-.76*sp.d);
    tip.addScaledVector(sp.f,(snack ? .034 : .058)*sp.d);
    if (snack) tip.addScaledVector(sp.u,-.04*sp.d);
    upper.getWorldPosition(start);
    pb[9].localToWorld(tip);
    if (snack) {
      const scale=w.scale.y, turn=spoon.turn, done=spoon.done;
      tip.lerp(_p1.copy(start).addScaledVector(_Rt,(-.094+turn*.26+.095*done)*side*scale)
        .addScaledVector(_Fw,(.242+.16*done)*scale).addScaledVector(_Up,(-.055-.238*done)*scale),1-lift);
      axis.copy(_Rt).multiplyScalar(-side*(.31+.37*lift+turn-.16*done))
        .addScaledVector(_Fw,-.16-.58*lift+.84*done).addScaledVector(_Up,.94-.35*lift-.27*done).normalize();
    } else {
      tip.lerp(_p1.set(root.x+(spoon.x-root.x)*ratio,spoon.y,root.z+(spoon.z-root.z)*ratio),1-lift);
      tip.addScaledVector(_Up,.03*Ms(PI*lift));
      axis.copy(_Rt).multiplyScalar(-side*.83).addScaledVector(_Fw,-.48-.39*lift).addScaledVector(_Up,-.43+.55*lift).normalize();
      if (spoon.pick<1) axis.lerp(spoon.rest,1-sm(spoon.pick)).normalize();
    }
    bend.copy(axis).multiplyScalar(side);
    dir.copy(_Fw).addScaledVector(_Up,.12+lift*.52);
    dir.addScaledVector(bend,-dir.dot(bend)).normalize();
    hand.setFromRotationMatrix(_m.makeBasis(bend,dir,_ax.crossVectors(bend,dir)));
    wrist.getWorldScale(_p1);
    const goal=_tg.copy(tip);
    if (snack) {
      // Align the lip-facing edge of the top fold, not the stick.
      const k=_p1.y*lift;
      goal.addScaledVector(axis,-.176*_p1.y)
        .addScaledVector(dir,.012*k).addScaledVector(_ax,-.0245*k);
    } else {
      goal.addScaledVector(axis,-.146*ratio);
      goal.y=tip.y-.146*axis.y;
    }
    if (snack) _p2.copy(spoon.position); else _p2.set(0,.123,-.029);
    goal.sub(_p2.multiply(_p1).applyQuaternion(hand));
    if (weight<1) {
      if (snack) goal.lerp(wrist.getWorldPosition(_p1),1-weight)
        .addScaledVector(_Rt,side*.094*arc).addScaledVector(_Fw,.098*arc);
      else {
        // Pass the table edge on the outside before extending over it.
        const high=sm((start.y-spoon.y)*6.4);
        goal.lerp(wrist.getWorldPosition(_p1),1-weight).addScaledVector(_Fw,-.23*arc).addScaledVector(_Up,(.068+.078*high)*arc*sm((weight-.15)*2.5))
          .addScaledVector(_Rt,side*(.138+.018*high)*arc);
      }
      hand.slerp(wrist.getWorldQuaternion(_pq),1-weight);
    }
    arm.fixed=snack || weight===1; // wrist.getWorldScale refreshed the arm chain
    arm.raise=snack ? .1 : .96-.32*arc;
    if (!reach(upper,elbow,wrist,arm,goal,sm(weight*11),.35*side)) return;
    if (weight<1) {
      const fore=dir.subVectors(wrist.getWorldPosition(_p1),elbow.getWorldPosition(_p2)).normalize();
      _d.set(0,1,0).applyQuaternion(wrist.getWorldQuaternion(_pq));
      rotW(wrist,bend.crossVectors(_d,fore).normalize(),_d.angleTo(fore)*arc);
    }
    if (!arm.active) {
      closeHand(arm,wrist,i?'R':'L',1);
      for (const f of arm.active) { f[2]=f[0].quaternion.clone(); f[0].quaternion.copy(f[1]); }
    }
    const curl=snack ? sm(weight*1.6) : weight;
    for (const [bone,saved,q] of arm.active) {
      saved.copy(bone.quaternion);
      if (curl===1) bone.quaternion.copy(q); else bone.quaternion.slerp(q,curl);
    }
    arm.held=true;
    if (snack || weight<1) return;
    wrist.localToWorld(grip.set(0,.123,-.029));
    grip.x=root.x+(grip.x-root.x)/ratio;
    grip.z=root.z+(grip.z-root.z)/ratio;
    spoon.place(grip,axis);
  }

  // 뒷짐(두 손을 허리 뒤에서 포갬)과 통화(왼손을 귀에): 손목 목표점으로 팔을 푼다. 팔꿈치는 뒤, 바깥쪽.
  // 추운 날 서서 입김으로 손 녹이기: 모은 두 손을 입 앞 4~6 cm로 올리고, 오가며 살짝 비빈다
  // 말하며 손짓: 한 손을 허리 앞 25 cm, 옆으로 15 cm에 들고 말 마디(b)마다 손목을 들었다 내린다. 가방이 있으면 왼손
  function shieldHead(ins, w, S) {
    const [aL, aR, fL, fR, , , , , , hd, , , wL, wR] = ins.pb, i = 0;
    if (!aL || !fL || !wL || !hd || w < .01) return;
    const size = ins.w.scale.y, arm = (ins.wsArm ||= [armPose(), armPose()])[i];
    aL.getWorldPosition(arm.start); wL.getWorldQuaternion(arm.hand);
    hd.getWorldPosition(_tg).addScaledVector(_Up, .27 * size).addScaledVector(_Fw, .07 * size).addScaledVector(_Rt, S[i] * .05 * size);
    // 가방을 머리 위로 든 사람은 이 손으로 가방 끝을 받친다
    if (ins.bagSh > .01) _tg.lerp(hd.getWorldPosition(_p2).addScaledVector(_Up, .24 * size).addScaledVector(_Rt, .15 * size).addScaledVector(_Fw, .06 * size), ins.bagSh);
    // 낮은 해를 마주 보고 걸으면 손바닥을 눈썹 위 차양처럼 댄다 (머리 위가 아니라 이마 앞)
    if (ins.shV > .01) _tg.lerp(hd.getWorldPosition(_p2).addScaledVector(_Up, .235 * size).addScaledVector(_Fw, .13 * size).addScaledVector(_Rt, S[i] * .04 * size), ins.shV);
    arm.raise = .6;
    reach(aL, fL, wL, arm, _tg, w, S[i] * .8);
    arm.raise = 0;
    if (ins.shV > .01) rotW(wL, _Fw, S[i] * 1.3 * w * ins.shV); // 차양: 손바닥이 아래로, 손가락이 이마를 가로지르게
  }
  function talkHand(ins, w, S, b) {
    const [aL, aR, fL, fR, uL, uR, , , , , , , wL, wR] = ins.pb, i = ins.item ? 0 : 1;
    if (!aL || !aR || !fL || !fR || !wL || !wR || !uL || !uR) return;
    const size = ins.w.scale.y, arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
    u.getWorldPosition(arm.start); wr.getWorldQuaternion(arm.hand);
    (i ? uR : uL).getWorldPosition(_tg).addScaledVector(_Up, (.16 + .07 * b) * size).addScaledVector(_Fw, (.26 + .03 * b) * size).addScaledVector(_Rt, S[i] * (.06 + .03 * b) * size);
    arm.raise = 0;
    reach(u, l, wr, arm, _tg, w, S[i] * .25);
    if (ins.pq?.[12 + i]) wr.quaternion.slerp(ins.pq[12 + i], w * .8);
  }
  // 앉아서 휴대폰 보기: 두 손을 무릎에 둔 자세에서 왼손을 배꼽 높이, 몸 앞 26 cm로 올린다. 화면과 오른손 검지는 걸으며 보기와 같은 코드가 맡는다
  function seatPhone(ins, w, S) {
    const [aL, , fL, , uL, uR, , , , , , , wL] = ins.pb;
    if (!aL || !fL || !wL || !uL || !uR || w < .01) return;
    restHand(ins, 0, S[0]);
    if (!ins.item) restHand(ins, 1, S[1]);
    const size = ins.w.scale.y, arm = (ins.wsArm ||= [armPose(), armPose()])[0];
    aL.getWorldPosition(arm.start); wL.getWorldQuaternion(arm.hand);
    uL.getWorldPosition(_tg).lerp(uR.getWorldPosition(_p2), .5).addScaledVector(_Up, .22 * size).addScaledVector(_Fw, .26 * size).addScaledVector(_Rt, S[0] * .03 * size);
    arm.raise = 0;
    reach(aL, fL, wL, arm, _tg, w, S[0] * .3);
  }
  // 손잡고 걷기: 보호자는 왼손, 아이는 오른손을 둘 사이 한 점(citizen.hH, 월드 좌표)으로 뻗는다. 손목은 아래팔과 일직선
  function holdHands(ins, H, i, w, S) {
    const [aL, aR, fL, fR, , , , , , , , , wL, wR] = ins.pb;
    if (!aL || !aR || !fL || !fR || !wL || !wR || w < .01 || (i && ins.item)) return;
    const arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
    u.getWorldPosition(arm.start); wr.getWorldQuaternion(arm.hand);
    arm.raise = 0;
    reach(u, l, wr, arm, _tg.set(H.x, H.y, H.z), w, S[i] * .35);
    const q = clipQ(ins, 'idle', wr, 0, _iq);
    if (q) wr.quaternion.slerp(q, w);
  }
  // 장바구니 끌개 끌기: 왼손을 엉덩이 높이 조금 위, 몸 뒤 20 cm, 바깥 14 cm 손잡이에 둔다 (팔을 뒤로 내려 끄는 자세)
  function pullTrolley(ins, w, S) {
    const [aL, , fL, , uL, , , , , , , , wL] = ins.pb;
    if (!aL || !fL || !wL || !uL || w < .01) return;
    const size = ins.w.scale.y, arm = (ins.wsArm ||= [armPose(), armPose()])[0];
    aL.getWorldPosition(arm.start); wL.getWorldQuaternion(arm.hand);
    uL.getWorldPosition(_tg).addScaledVector(_Up, .02 * size).addScaledVector(_Fw, -.2 * size).addScaledVector(_Rt, S[0] * .14 * size);
    arm.raise = 0;
    reach(aL, fL, wL, arm, _tg, w, S[0] * .3);
    const q = clipQ(ins, 'idle', wL, 0, _iq);
    if (q) wL.quaternion.slerp(q, w);
  }
  // 유모차 밀기: 두 손(가방이 있으면 빈손 하나)을 골반 위 10 cm, 몸 앞 30 cm 손잡이에 둔다. 손잡이 폭 46 cm라 두 손은 엉덩이 관절보다 조금 바깥
  function pushStroller(ins, w, S) {
    const [aL, aR, fL, fR, uL, uR, , , , , , , wL, wR] = ins.pb;
    if (!aL || !aR || !fL || !fR || !wL || !wR || !uL || !uR || w < .01) return;
    const size = ins.w.scale.y;
    for (const i of [0, 1]) {
      if (i && ins.item) continue;
      const arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
      u.getWorldPosition(arm.start); wr.getWorldQuaternion(arm.hand);
      (i ? uR : uL).getWorldPosition(_tg).addScaledVector(_Up, .13 * size).addScaledVector(_Fw, .3 * size).addScaledVector(_Rt, S[i] * .12 * size);
      arm.raise = 0;
      reach(u, l, wr, arm, _tg, w, S[i] * .2);
      // 손목은 아래팔과 일직선으로 펴서 손잡이를 위에서 쥔다 (늘어뜨린 손목이 꺾여 보이지 않게)
      const q = clipQ(ins, 'idle', wr, 0, _iq);
      if (q) wr.quaternion.slerp(q, w);
    }
  }
  function warmHands(ins, w, S) {
    const [aL, aR, fL, fR, , , , , , hd, , , wL, wR] = ins.pb;
    if (!aL || !aR || !fL || !fR || !wL || !wR || !hd || w < .01) return;
    const size = ins.w.scale.y, mouth = hd.getWorldPosition(ins.wsMouth ||= V3()).addScaledVector(_Up, .06 * size).addScaledVector(_Fw, .12 * size), rub = Ms(mo.fid.t * 14) * .012 * size;
    for (const i of [0, 1]) {
      if (i && ins.item) continue;
      const arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
      u.getWorldPosition(arm.start); wr.getWorldQuaternion(arm.hand);
      _tg.copy(mouth).addScaledVector(_Rt, S[i] * .022 * size).addScaledVector(_Up, -.12 * size + (i ? rub : -rub)).addScaledVector(_Fw, .01 * size);
      arm.raise = 0;
      reach(u, l, wr, arm, _tg, w, S[i] * .12);
      if (ins.pq?.[12 + i]) wr.quaternion.slerp(ins.pq[12 + i], w); // 손목을 펴서 손가락이 위를 향하게 (아래팔과 한 줄)
      arm.raise = undefined;
    }
  }
  // 하품할 때 입 가리기: 빈손(가방을 들었으면 왼손, 아니면 오른손) 하나를 입 앞 3 cm로 올리고 손가락을 위로 편다
  function yawnHand(ins, w, S) {
    const [aL, aR, fL, fR, , , , , , hd, , , wL, wR] = ins.pb;
    if (!aL || !aR || !fL || !fR || !wL || !wR || !hd || w < .01) return;
    const i = ins.item ? 0 : 1, size = ins.w.scale.y, arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
    u.getWorldPosition(arm.start); wr.getWorldQuaternion(arm.hand);
    _tg.copy(hd.getWorldPosition(ins.wsMouth ||= V3())).addScaledVector(_Up, -.085 * size).addScaledVector(_Fw, .105 * size).addScaledVector(_Rt, S[i] * .01 * size);
    arm.raise = 0;
    reach(u, l, wr, arm, _tg, w, S[i] * .12);
    if (ins.pq?.[12 + i]) wr.quaternion.slerp(ins.pq[12 + i], w);
    arm.raise = undefined;
  }
  // 팔짱 (군중 굽기 walk-style rig 'cross'와 같은 자리): 두 손목을 가슴 아래 앞에서 반대쪽 팔 앞으로 건넨다. 왼팔이 조금 더 앞
  function crossArms(ins, w, S) {
    const [aL, aR, fL, fR, , , , , , , , , wL, wR] = ins.pb;
    if (!aL || !aR || !fL || !fR || !wL || !wR || w < .01) return;
    const size = ins.w.scale.y, mid = aL.getWorldPosition(ins.wsChest ||= V3()).add(aR.getWorldPosition(_p2)).multiplyScalar(.5);
    for (const i of [0, 1]) {
      const arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
      u.getWorldPosition(arm.start); wr.getWorldQuaternion(arm.hand);
      _tg.copy(mid).addScaledVector(_Up, -.15 * size).addScaledVector(_Fw, (i ? .07 : .095) * size).addScaledVector(_Rt, -S[i] * .19 * size);
      arm.raise = 0;
      reach(u, l, wr, arm, _tg, w, S[i] * 1.1);
      // 손은 반대쪽 팔 밑으로 들어가 거의 안 보인다: 주머니 손처럼 손목 쪽으로 접는다 (walkStyle이 매 프레임 원래 크기로 되돌림)
      const base = (ins.wsWs ||= [wL.scale.clone(), wR.scale.clone()])[i];
      wr.scale.copy(base).multiplyScalar(1 - .7 * sm((w - .3) / .5));
      arm.raise = undefined;
    }
  }
  function styleReach(ins, k, w, S) {
    const [aL, aR, fL, fR, uL, uR, , , to, hd, , , wL, wR] = ins.pb;
    if (!aL || !aR || !fL || !fR || !wL || !wR || !uL || !uR || !hd) return;
    const hip = uL.getWorldPosition(ins.wsHip ||= V3()).add(uR.getWorldPosition(_p2)).multiplyScalar(.5), size = ins.w.scale.y;
    const arms = (k === STY.behind || k === STY.pocket) && !ins.item ? [0, 1] : [0];
    for (const i of arms) {
      const arm = (ins.wsArm ||= [armPose(), armPose()])[i], [u, l, wr] = i ? [aR, fR, wR] : [aL, fL, wL];
      u.getWorldPosition(arm.start);
      wr.getWorldQuaternion(arm.hand);
      arm.raise = 0; // 통화 자세가 남긴 팔꿈치 들기를 지운다
      if (k === STY.pocket) {
        // 바지 앞주머니: 그쪽 엉덩관절 조금 아래 앞. 손은 주머니 속이라 손목이 주머니 입구에 온다
        (i ? uR : uL).getWorldPosition(_tg).addScaledVector(_Up, -.03 * size).addScaledVector(_Fw, .075 * size).addScaledVector(_Rt, S[i] * .035 * size);
        reach(u, l, wr, arm, _tg, w, S[i] * 1.1);
        // 손가락이 허벅지 위에 펼쳐져 보이지 않게 손을 손목 쪽으로 접어 넣는다 (walkStyle이 매 프레임 원래 크기로 되돌림)
        const base = (ins.wsWs ||= [wL.scale.clone(), wR.scale.clone()])[i];
        wr.scale.copy(base).multiplyScalar(1 - .72 * sm((w - .3) / .5));
      } else if (k === STY.behind) {
        _tg.copy(hip).addScaledVector(_Up, .13 * size).addScaledVector(_Fw, -.17 * size).addScaledVector(_Rt, S[i] * .035 * size);
        reach(u, l, wr, arm, _tg, w, S[i] * .9);
      } else {
        // 손목은 귀 옆 조금 아래, 휴대폰은 귀와 뺨에 세워 댄다 (머리 뼈 원점은 목 위)
        const ear = hd.getWorldPosition(arm.ear ||= V3()).addScaledVector(_Up, .085 * size);
        _tg.copy(ear).addScaledVector(_Rt, S[i] * .115 * size).addScaledVector(_Up, -.07 * size).addScaledVector(_Fw, -.005 * size);
        arm.raise = .55;
        reach(u, l, wr, arm, _tg, w, S[i] * .7);
        const ph = ins.callPhone ||= makePhone(THREE, ins.w);
        ph.visible = w > .5;
        ins.w.worldToLocal(ph.position.copy(ear).addScaledVector(_Rt, S[i] * .085 * size).addScaledVector(_Fw, .015 * size));
        ph.rotation.set(0, S[i] * PI / 2, -.35 * S[i]);
        ph.scale.setScalar(1);
      }
    }
  }
  function overlay(ins, citizen) {
    const [aL, aR, fL, fR, uL, uR, lL, lR, to, hd, ftL, ftR, wL, wR] = ins.pb;
    if (!citizen && mo.arrive) {
      if (ftL && ftR && ins.ac?.idle && !ftL.matrixAutoUpdate && !ftR.matrixAutoUpdate) finishStep(ins,mo.arrive);
      else { mo.arrive.cue.stop = 0; mo.arrive = null; }
    }
    if (!citizen) ins.stopping = mo.arrive;
    for (const f of [ftL, ftR]) if (f) f.matrixAutoUpdate = true;
    // 헤엄: 발을 축으로 몸 전체를 앞으로 눕히고(평영 66도, 자유형 80도), 몸 가운데가 제자리에 오게 뒤로 민다
    if (!citizen) { ins.w.rotation.x = mo.pit; ins.w.position.z = -.9 * Ms(mo.pit); }
    ins.m.updateMatrixWorld(true);
    ins.w.getWorldDirection(_Fw); _Fw.y = 0; _Fw.normalize(); _Rt.crossVectors(_Up, _Fw).normalize();
    // 팔이 몸 어느 쪽에 붙었는지(+1 오른쪽 축, -1 반대): 좌우 대칭은 이 부호로만 만든다
    const S = [aL, aR].map((u, i) => u && to ? Math.sign(u.getWorldPosition(_p1).sub(to.getWorldPosition(_p2)).dot(_Rt)) || (i ? -1 : 1) : (i ? -1 : 1));
    ins.S = S;
    // 허벅지 관절에서 바지 아랫면까지 약 10cm. 의자 높이와 체형에 맞춰
    // 관절을 좌판에 정렬하고 앉는 동작의 가중치로 서서히 내린다.
    const seated = mo.sitW > 0 && uL && uR && lL && lR;
    const snack=ins.skewer?.weight && !seated && ins.skewer;
    if (snack && citizen.snack) {
      // The stall's clock survives streaming out of the close rig.
      const seed=citizen.hs0, age=citizen.snack-.9-(seed&7)*.108, cycle=3.6+(seed>>3&7)*.075;
      const n=Mx(0,Mf(age/cycle)), phase=age-n*cycle;
      snack.lift=n<3?sm(phase/.88)*sm((1.99-phase)/.8):0;
      snack.done=sm((age-2*cycle-1.64)/1.07);
      snack.turn=.03*((seed>>7&7)-3.5)+.041*Ms(age*1.21);
      const g=snack.geometry;
      g.setDrawRange(0,Mx(snack.bare,g.attributes.position.count-2*snack.fold*(n+(phase>1.33))));
    }
    let sitDy = 0, shift = 0;
    let wsW = 0;
    const wsK = ins.wsShow ?? citizen?.ws; // 지금 보여 주는 스타일 (walkStyle이 바꿀 때 풀었다 잡는다)
    if (seated) {
      mo.seatStyle = citizen ? citizen.hs0 & 3 : 1;
      const hips = (uL.getWorldPosition(_p1).y + uR.getWorldPosition(_p2).y) * .5;
      const stature = ins.w.scale.y / (ins.sc0 || 1);
      const height = mo.seatHeight ?? .462;
      sitDy = height + .099 * Mn(1, stature) - (hips - ins.w.matrixWorld.elements[13] + ins.wy);
      // Shorter thighs need to start nearer the front of a deep bench.
      // On a high stool the legs dangle and the hips stay centred.
      const edge = Mn(.085, Mx(0, 1 - stature)) * (1 - sm((height - .5) * 6));
      // A walking citizen already transfers weight at the world anchor.
      // A table is already directly ahead of the knees.
      const approach = mo.tableYaw != null ? .40 * mo.sitW : .34 * sm(mo.seatPhase * 4);
      shift = (citizen?.st?.trail ? 0 : approach * (1 - mo.sitW)) + edge * mo.sitW;
    }
    const p = !seated && (mo.pivot || !citizen && (mo.arrive || mo.moveW > .01 && !mo.air && !mo.landT && !mo.hitT && mo.swW < .01
      && ins.ac?.idle?.isRunning?.() && (ins.ac.walk?.isRunning?.() || ins.ac.run?.isRunning?.())
      && (ins.plant ||= { angle: [0,0], lift: [0,0], sway: 0, drop: 0 })));
    const on = buildP(ins, sitDy, citizen ? citizen.nodWeight : mo.listenNod, citizen?.lauW, citizen?.lauT);
    if (p) {
      if (citizen) {
        // The street rig already carries its full world transform. Apply
        // the same local shift as the player without moving the path anchor.
        ins.w.position.addScaledVector(_Rt,p.sway).addScaledVector(_Fw,-p.sway);
        ins.w.position.y -= p.drop;
      } else {
        ins.w.position.x = p.sway;
        ins.w.position.z -= p.sway;
      }
      P.dy -= p.drop;
      P.to[2] -= p.sway * 1.6;
    } else if (!citizen) ins.w.position.x = 0;
    if (citizen) {
      // 거리 인물의 루트는 길 위의 월드 좌표다. 군중 셰이더와 같은 자세와 시선을 뼈에만 더한다.
      // Driver overlays use the same joint axes and foot correction as seated citizens.
      if (citizen.driverSeat) addP(citizen.driverSeat, { F: [1.36, 1.36], K: [1.1, 1.1], a: both([.13, .85, .65]) });
      if (citizen.knock) addP(1, { a: [[.12, 0, .14], [.15, .72 + .53 * citizen.knock, .96, .65]], to: [.13, -.12, 0] });
      // 걸음걸이 개성: 주머니, 뒷짐, 통화, 파워워킹 팔과 몸 흔들림 (걷는 동안만)
      // 서 있을 때도 뒷짐, 주머니, 통화 자세는 유지한다 (버릇 동작을 하는 동안은 비켜 준다)
      const still = wsK === STY.behind || wsK === STY.pocket || wsK === STY.call ? (1 - mo.moveW) * (ins.wsSt ?? 1) : 0;
      wsW = wsK && !seated && !citizen.knock ? (mo.moveW * (1 - mo.runW) + still) * (ins.wsFade ?? 1) : 0;
      if (ins.tkW > .01) {
        const t = ins.tkT, E = citizen.b5?.[2] || 0, amp = Mn(1.5, Mx(.5, 1 + .3 * E)), phrase = sm(((t * .55 + (citizen.hs0 % 7) / 7) % 1) * 5) * sm((1 - (t * .55 + (citizen.hs0 % 7) / 7) % 1) * 2.5);
        ins.tkB = Ms(t * 2 * PI * 1.7) ** 2 * phrase * amp; // 손은 talkHand IK
        addP(ins.tkW, { hd: [-.04 * ins.tkB, 0, 0] });
      }
      let wsP = wsW > .01 && nearPose(wsK, citizen.p || 0);
      if (wsP?.a && wsK === STY.pocket) wsP = { ...wsP, a: null }; // 주머니 손은 IK(styleReach)가 맡는다, 가방 든 오른손은 그대로
      if (wsP) addP(wsW, wsP);
      const q = citizen.pq || 0, lean = citizen.spoon ? .16*citizen.spoon.lift**3 : q < .5 ? -q * .14 : (q - .5) * .44;
      P.to[0] += lean;
      P.hd[0] += lean * .25;
      if (citizen.tps && !mo.sitW) { const k = citizen.hs0 & 63; P.to[0] += .04; P.to[2] += .07 * Ms(mo.t * 1.6 + k); P.hd[2] += .05 * Ms(mo.t * 1.1 + k); } // 한잔한 사람: 윗몸과 고개가 좌우로 흔들린다
      if (snack) {
        P.to[0]+=.076*snack.weight*snack.lift;
        P.hd[0]+=(.23-.15*snack.lift-.18*snack.done)*snack.weight;
      }
      if (citizen.spoon) {
        const take=Ms(PI*sm(citizen.spoon.weight));
        P.to[0]-=.24*take;
        P.hd[0]+=.31-.22*citizen.spoon.lift+.20*take;
      }
      if (Ma(citizen.hdY || 0) > .01 || seated && (citizen.chat || citizen.hdY != null && mo.tableYaw != null)) P.hd[1] = citizen.hdY || 0;
      if (seated && mo.seatTalk) {
        const shoulder = mo.seatTalk * (citizen.hdY || 0) * .18;
        P.to[1] += shoulder;
        P.hd[1] -= shoulder;
        P.hd[0] -= mo.seatTalk * .2;
      }
    } else ins.w.position.y = ins.wy + P.dy;
    // Clear the front edge while the knees are still flexing. Restore the
    // original anchor even when a cached double finishes standing up.
    if (seated || ins.wasSeated) {
      if (!citizen) ins.w.position.z += shift;
      else if (Number.isFinite(citizen._gy)) {
        ins.w.position.y = citizen._gy + ins.wy + P.dy;
        if (Number.isFinite(citizen.x) && Number.isFinite(citizen.z)) {
          ins.w.position.x = citizen.x + _Fw.x * shift;
          ins.w.position.z = citizen.z + _Fw.z * shift;
        }
      }
      ins.wasSeated = !!seated;
    }
    if (ins.phone) ins.phone.visible = false;
    if (!on && !ins.ankles && !citizen && !p) return;
    // 발 뼈는 Root에 붙은 IK식이라 무릎을 굽혀도 안 따라온다: 덧입히기 전 정강이 기준 상대 행렬을 재 두었다가 다시 붙인다
    const feet = ins.feet ||= [[lL, ftL, ins.ankles?.[0]], [lR, ftR, ins.ankles?.[1]]].filter(([l, f]) => l && f);
    // 팔꿈치와 손목은 폭 보정 전의 동일 배율에서 푼다. 비균일 배율로
    // 회전 축을 추출하면 손끝이 화면 바깥으로 간다. 휴대폰도 같은 부모라
    // 계산을 마친 뒤 폭을 돌려놔도 손과 화면의 상대 위치는 유지된다.
    const scale = ins.w.scale, sx = scale.x, sz = scale.z;
    const wsReach = wsW > .01 && (wsK === STY.behind || wsK === STY.call || wsK === STY.pocket); // 가방은 오른손: 뒷짐은 왼손만, 통화는 원래 왼손
    const crossW = citizen && wsK === STY.reserved && crossOk(citizen.arch) && !ins.item && !seated && !citizen.knock ? (1 - mo.moveW) * (ins.wsSt ?? 1) * (ins.wsFade ?? 1) * (mo.fid ? 1 - (mo.idleW || 0) : 1) : 0; // 서 있는 조용한 사람은 팔짱 (버릇 동작 중에는 푼다)
    if (ins.item || p || seated || snack || wsReach || crossW > .01 || ins.stW > .01 || ins.tlW > .01 || ins.hhW > .01 || ins.sbW > .01 || ins.smW > .01 || mo.readF || mo.fid?.k === 'phone' || mo.fid?.k === 'sleeve') scale.x = scale.z = scale.y;
    ins.w.updateMatrixWorld(true);
    feet.forEach(([l, f, socket], i) => {
      _r[i].copy(l.matrixWorld).invert().multiply(f.matrixWorld);
      if (socket) _r[i].setPosition(socket);
      if (seated && !i && mo.crossW > .001) mo.legS = Math.sign(uL.getWorldPosition(_p1).sub(uR.getWorldPosition(_p2)).dot(_Rt)) || 1;
      if (seated) seatLeg(i ? uR : uL, l, i, sitDy, citizen?.transfer);
      else if (p && socket && (i ? uR : uL)) pivotLeg(ins, p, i ? uR : uL, l, i, scale.y / sx);
    });
    if (to) { rotW(to, _Rt, P.to[0]); rotW(to, _Up, P.to[1]); rotW(to, _Fw, P.to[2]); to.updateMatrixWorld(true); }
    if (hd) { rotW(hd, _Rt, P.hd[0]); rotW(hd, _Up, P.hd[1]); rotW(hd, _Fw, P.hd[2]); }
    // Match the crowd's relaxed shoulder angle while the wrist hangs
    // well below the shoulder. A raised hand (wave, umbrella, phone) stays free.
    const hem = (ins.p?.legs === 'f-formal-legs' ? .14 : (ins.item && ins.p?.body==='f' || ins.p?.legs==='m-worker-legs') ? .068 : 0) * (1-mo.sitW) * (1-mo.swW);
    [[aL, fL, wL], [aR, fR, wR]].forEach(([u, l, wr], i) => {
      if (!u || (i && ins.item)) return;
      const [o, f, e, tu, ti, tb] = P.a[i], s = S[i];
      u.parent.updateMatrixWorld(true);
      const out = hem && wr ? hem * sm(((u.matrixWorld.elements[13] - wr.matrixWorld.elements[13]) / scale.y - .14) * 6) : 0;
      rotW(u, _Fw, s * (o + out)); rotW(u, _Rt, -f);
      // A non-uniform parent skews the world quaternion. Keep the arm
      // unit-length so the umbrella solver still reaches the same grip.
      if (out && scale.x !== scale.y) u.quaternion.normalize();
      if (!l || Ma(e) < 1e-3) return;
      // 팔꿈치: 아래팔이 목표 방향(앞 + 위 tu + 안쪽 ti - 뒤 tb) 쪽으로 접히게 축을 그때그때 구하고, 목표를 지나쳐 꺾이지 않게 e는 최대치로만 쓴다
      u.updateMatrixWorld(true); l.getWorldPosition(_p1); (wr || l.children[0])?.getWorldPosition(_p2);
      _d.subVectors(_p2, _p1).normalize();
      _tg.copy(_Fw).multiplyScalar(1 - tb).addScaledVector(_Up, tu).addScaledVector(_Rt, -s * ti).normalize();
      _ax.crossVectors(_d, _tg); if (_ax.lengthSq() < 1e-4) _ax.crossVectors(_d, _Up);
      if (_ax.lengthSq() > 1e-6) rotW(l, _ax.normalize(), Mn(e, _d.angleTo(_tg)));
    });
    // The eating hand has to lower the skewer before it can draw a folded umbrella.
    const lift=citizen?.liftGrip;
    if (lift) lift.blocked=!!(snack && (ins.item || lift.right));
    const canopy = citizen?.passGrip || citizen?.sharedCanopy || citizen?.soloCanopy || (!lift?.blocked && lift);
    if (wsReach && !canopy) styleReach(ins, wsK, wsW, S);
    if (crossW > .01 && !canopy) crossArms(ins, crossW, S);
    if (ins.stW > .01 && citizen && !canopy && !seated) pushStroller(ins, ins.stW, S);
    if (ins.tlW > .01 && citizen && !canopy && !seated) pullTrolley(ins, ins.tlW, S);
    if (ins.hhW > .01 && ins.hhH && citizen && !canopy && !seated) holdHands(ins, ins.hhH, citizen.hih ? 1 : 0, ins.hhW, S);
    else if (ins.sbW > .01 && ins.sbH && citizen && !canopy && !seated) holdHands(ins, ins.sbH, 0, ins.sbW, S); // 장 본 봉지: 왼손을 봉지 손잡이 점으로
    else if (ins.smW > .01 && ins.smH && citizen && !canopy && !seated) holdHands(ins, ins.smH, 0, ins.smW, S); // 담배: 왼손이 허리 앞과 입 사이를 오간다
    if (ins.tkW > .01 && citizen && !canopy && !(ins.stW > .5) && !(ins.tlW > .5) && !(ins.hhW > .5) && !(ins.sbW > .5) && !(ins.smW > .5)) talkHand(ins, ins.tkW, S, ins.tkB || 0);
    if (ins.shW > .01 && citizen && !canopy) shieldHead(ins, ins.shW * mo.moveW, S);
    if ((mo.fid?.k === 'yawn' || mo.fid?.k === 'cough') && !canopy) { const u = mo.fid.t / FIDS[mo.fid.k][0]; yawnHand(ins, sm(u * 4) * sm((1 - u) * 3) * mo.idleW, S); }
    if (mo.fid?.k === 'warm' && !canopy) { const u = mo.fid.t / FIDS.warm[0]; warmHands(ins, sm(u * 4) * sm((1 - u) * 4) * mo.idleW, S); }
    else if (ins.callPhone) ins.callPhone.visible = false;
    if (canopy && !seated && !ins.item) holdUmbrella(ins,canopy,sx);
    const sitPhone = seated && ins.sphW > .01 && !canopy && citizen;
    if (sitPhone) seatPhone(ins, ins.sphW, S);
    const idlePhone = !sitPhone && mo.fid?.k === 'phone' && mo.idleW > .01, walkPhone = !sitPhone && !idlePhone && mo.walkPhone > .01;
    if (!canopy && (idlePhone || walkPhone || sitPhone) && wL) {
      const t = sitPhone ? mo.sphT : walkPhone ? mo.walkPhoneT : mo.fid.t, pw = sitPhone ? ins.sphW : walkPhone ? mo.walkPhone : mo.idleW, lift = sm(t * 4) * sm((FIDS.phone[0] - t) * 4) * pw;
      if (lift > .01) {
        const phone = ins.phone ||= makePhone(THREE, ins.w);
        phone.visible = true;
        ins.w.worldToLocal(wL.getWorldPosition(phone.position));
        phone.position.x -= .055 * S[0];
        phone.position.y += .105;
        phone.position.z += .018;
        // Solve at full size even as the prop comes into view. Shrinking
        // the grip target toward the wrist caused a snap during the draw.
        phone.scale.setScalar(1);
        const stroke = swipe(t);
        phone.rotation.set(.58 - stroke * .06, -.08, -.03);
        const grip = sm(t / .45) * sm((FIDS.phone[0] - t) / .5) * pw;
        aimHand(wL, wL.getObjectByName('Index3L'), phone.localToWorld(_tg.set(.034, .057, .039)), grip, -1.22);
        // Reach after raising the phone, then lift off the glass on the
        // return stroke. Measure the index ray on this rig so that aiming
        // the fingertip doesn't drive the rest of the hand through the case.
        const point = ins.item ? 0 : sm((t - .17) / .48) * sm((FIDS.phone[0] - t - .17) / .42) * pw;
        if (point && aR && fR && wR) {
          const arm = ins.phoneArm ||= armPose();
          const index = arm.index ||= wR.getObjectByName('Index3R');
          if (index) {
            const { start, hand, dir } = arm;
            const rest = arm.rest ||= new THREE.Quaternion().setFromEuler(new THREE.Euler(-2.54, -.29, -2.38));
            aR.getWorldPosition(start);
            phone.getWorldQuaternion(hand).multiply(rest);
            wR.worldToLocal(index.getWorldPosition(dir)).multiply(wR.getWorldScale(_p2)).applyQuaternion(hand);
            const x = swipeTime(t);
            const touch = sm(1 + x / .15) * sm((.3 - x) / .1);
            const off = sm((x - .24) / .12) * sm((.6 - x) / .24);
            const goal = phone.localToWorld(_tg.set(-.024, -.032 + stroke * .05, -.0295 + .002 * touch - .01 * off));
            reach(aR, fR, wR, arm, goal.sub(dir), point, sitPhone ? -.2 : -1.2);
          }
        }
        // Wrap the left thumb around the rim before bending it back onto
        // the glass, clear of the scrolling finger. Targets in phone metres.
        if (!ins.grip) {
          ins.grip = [];
          const bind = (joint, target, weight) => {
            if (joint?.children[0]) ins.grip.push([joint, joint.quaternion.clone(), target, weight]);
          };
          bind(wL.getObjectByName('Thumb1L'), ins.item ? [.047,-.018,-.026] : [.0555, .005, -.0285], 1);
          if (ins.item) ins.grip.thumb = [.011,0,0];
          bind(wL.getObjectByName('Thumb2L'), ins.grip.thumb || [.025, .0535, -.023], 1);
          const back = [-.02, -.06, .012];
          for (const name of ['Index', 'Middle', 'Ring', 'Pinky']) {
            bind(wL.getObjectByName(name + '2L'), back, .52);
            if (!ins.item && name !== 'Index') {
              bind(wR?.getObjectByName(name + '2R'), null, -1.4);
              bind(wR?.getObjectByName(name + '3R'), null, -1.25);
            }
          }
        }
        // One-handed read. Slide the thumb over the glass, lift on return.
        if (ins.grip.thumb) {
          const x = swipeTime(t), pad = ins.grip.thumb;
          pad[1] = -.01 + .048*stroke;
          pad[2] = -.021 + .005*stroke - .012*sm((x-.18)*8)*sm((.62-x)*7);
        }
        for (const [joint, saved, target, weight] of ins.grip) {
          saved.copy(joint.quaternion);
          if (target) aimHand(joint, joint.children[0], phone.localToWorld(_tg.fromArray(target)), grip * weight);
          else joint.rotateX(point * weight);
        }
        phone.scale.setScalar(lift);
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
    if (!canopy && mo.fid?.k === 'sleeve' && wL && wR) {
      const t = mo.fid.t, weight = sm(t / .45) * sm((FIDS.sleeve[0] - t) / .5) * mo.idleW;
      // Approximate sleeve radius plus pad thickness in rig metres. Hold the
      // palm flat and intersect the finger reach sphere with the cuff line.
      const radius = ins.p?.top?.includes('hoodie') ? .072 : ins.p?.top === 'f-casual-top' ? .054 : .060;
      const tip = wR.getObjectByName('Middle3R');
      if (tip && fL) {
        const cuff = wL.getWorldPosition(_tg);
        const axis = fL.getWorldPosition(_ax).sub(cuff).normalize();
        const up = _d.copy(_Up).addScaledVector(axis, -axis.y).normalize();
        const hand = wR.getWorldPosition(_p1);
        const reach = tip.getWorldPosition(_p2).distanceTo(hand);
        cuff.addScaledVector(up, radius * scale.y);
        const along = _p2.subVectors(hand, cuff).dot(axis);
        const travel = Math.sqrt(Mx(0, reach * reach - _p2.lengthSq() + along * along));
        rotW(wR, _d.subVectors(tip.getWorldPosition(_p2), hand).normalize(), -1.42 * weight);
        aimHand(wR, tip, cuff.addScaledVector(axis, Mx(0, along + travel)), weight);
      }
    }
    // 다리는 체형마다 로컬 축이 달라 몸 기준 좌우축(월드)으로 돌린다: 허벅지는 앞으로, 정강이는 뒤로 접기
    [[uL, lL], [uR, lR]].forEach(([u, l], i) => { if (!u || !l || (!P.F[i] && !P.K[i])) return; rotW(u, _Rt, -P.F[i]); u.updateMatrixWorld(true); rotW(l, _Rt, P.K[i]); if (seated && P.turn[i]) rotW(u, _Up, P.turn[i]); });
    // 오른발 뼈는 거울 행렬이라 decompose하면 뒤집힌다: 행렬을 그대로 넣는다
    feet.forEach(([l, f], i) => {
      l.updateWorldMatrix(true, false);
      _m.copy(f.parent.matrixWorld).invert().multiply(l.matrixWorld).multiply(_r[i]);
      if (seated) {
        // Point the toes toward the front of the bench. Keep the soles level
        // without decomposing the mirrored right ankle.
        const toe = _tg.setFromMatrixColumn(f.matrixWorld, 1);
        const yaw = Math.atan2(toe.dot(_Rt), toe.dot(_Fw));
        _p1.setFromMatrixPosition(_m);
        f.matrix.premultiply(_m.makeRotationY(((i ? -.12 : .15) - yaw) * mo.sitW + P.turn[i])).setPosition(_p1);
      } else if (p) {
        _p1.setFromMatrixPosition(_m);
        f.matrix.premultiply(_m.makeRotationY(p.angle[i])).setPosition(_p1);
      } else f.matrix.copy(_m);
      f.matrixAutoUpdate = false;
      f.matrixWorldNeedsUpdate = true;
    });
    // If a shower puts the umbrella in the other hand, finish lowering
    // this elbow. Never replace a grip on the shaft or a bag.
    if (snack && (!canopy || !ins.item && ins.rainArm?.active===ins.rainArm?.L)) {
      const side=ins.item?0:1;
      eat(ins,snack,side,S[side],sx);
    }
    if (seated && ins.cl !== 'wave' && !(mo.readF > .46) && !(ins.sphW > .01 && citizen)) {
      const spoon = citizen?.spoon, side = ins.item ? 0 : 1;
      const table = mo.tableYaw != null && citizen;
      if (!spoon || side || spoon.weight<1) restHand(ins, 0, S[0],table);
      if (!ins.item && (!spoon || spoon.weight<1)) restHand(ins, 1, S[1],table);
      if (spoon) eat(ins,spoon,side,S[side],sx);
    }
    if (mo.readF && !citizen && !ins.item) readBook(ins, S);
    if (ins.item) holdItem(ins, citizen, sx);
    if (scale.x !== sx || scale.z !== sz) {
      scale.x = sx; scale.z = sz;
      ins.w.updateWorldMatrix(true, false);
    }
    if (canopy && (seated || ins.item)) holdUmbrella(ins,canopy);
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
    dt = Number.isFinite(dt) && dt > 0 ? Mn(dt, .25) : 0;
    spd = Number.isFinite(spd) && spd >= 0 ? spd : 0;
    state ||= {};
    mo.reach = state.seat?.reach || 0;
    const f = mo.force;
    // 시험용 강제 모션: 'jump' 'jump:2' 'fall' 'land' 'sit' 'hit' 'fidget:watch' 'swim:0'(입영) 'swim:1'(평영) 'swim:2'(자유형)
    const [fm, fa] = typeof f === 'string' ? f.split(':') : [];
    mo.t += dt;
    // 헤엄(public/swim이 st.swimP를 채운다): k 0 입영, 1 평영, 2 자유형, ph 젓기 진행 0~1
    const sw = fm === 'swim' ? { on: true, k: +fa || 0, ph: (mo.t * [.45, .714, .625][+fa || 0]) % 1 } : state.swimP, inW = !!sw?.on;
    mo.swW = ease(mo.swW, inW ? 1 : 0, dt * 4); mo.swB = ease(mo.swB, inW && sw.k === 1 ? 1 : 0, dt * 2.5); mo.swC = ease(mo.swC, inW && sw.k === 2 ? 1 : 0, dt * 2.5);
    if (sw && Number.isFinite(sw.ph)) mo.swPh = sw.ph;
    mo.pit = mo.swW * (.08 + 1.07 * mo.swB + 1.32 * mo.swC);
    const walkAir = state.mode === 'walk' && !state.onGround && !fleet?.paraOpen && !inW;
    if (walkAir) { if (mo.air === 0) startJump(spd); mo.air += dt; mo.vy = Number.isFinite(state.vy) ? state.vy : 0; }
    else if (mo.air > 0) {
      // 짧게 뛰면 살짝, 오래 떨어질수록 깊게 웅크린다
      if (mo.air > .15 && mo.vy < -2.5) { mo.landS = Mn(1.15, .4 + mo.air * .5); mo.landD = mo.landT = .22 + Mn(.2, mo.air * .12); }
      if (mo.vy < -17) mo.hitT = .7; mo.air = 0;
    }
    if (fm === 'jump' && fa != null && mo.jv !== +fa) startJump(0, +fa);
    if (fm === 'land') { mo.landS = 1; mo.landD = .32; mo.landT = .16; }
    mo.landT = Mx(0, mo.landT - (fm === 'land' ? 0 : dt)); mo.hitT = fm === 'hit' ? .3 : Mx(0, mo.hitT - dt);
    const falling = fm === 'fall' || (walkAir && mo.air > .3 && mo.vy < -3), jumping = fm === 'jump' || (walkAir && !falling && mo.vy > 0);
    const sitting = fm === 'sit' || mo.seatRequested;
    mo.seatRequested = false;
    if (sitting || mo.sitW || state.benchPhase != null) {
      mo.seatPhase = state.benchPhase ?? Mn(1, Mx(0, mo.seatPhase + (sitting ? dt : -dt) / .38));
      mo.sitW = sm(mo.seatPhase);
    }
    mo.fallW = ease(mo.fallW, falling ? 1 : 0, dt * 8); mo.jumpW = ease(mo.jumpW, jumping ? 1 : 0, dt * 10);
    // 돌기: 몸 방향 변화량(라디안/초)
    const yw = Number.isFinite(state.yaw) ? state.yaw : (mo.yaw ?? 0); let dy = mo.yaw == null ? 0 : yw - mo.yaw; mo.yaw = yw;
    dy = Math.atan2(Ms(dy), Mc(dy)) / Mx(dt, 1e-3);
    const grounded = state.mode === 'walk' && !walkAir && !fleet?.paraOpen && !inW && mo.swW < .5;
    const walked = mo.moving;
    mo.moving = spd > (mo.moving ? .22 : .35);
    mo.running = spd > (mo.running ? 2.5 : 2.9); // 걷기 1.4, 달리기 5 m/s 사이(Run 클립 제 속도 약 3 m/s)
    mo.moveW = ease(mo.moveW, grounded && mo.moving ? 1 : 0, dt * 5); mo.runW = ease(mo.runW, grounded && mo.running ? 1 : 0, dt * 4);
    mo.turn = ease(mo.turn, grounded ? cl1(dy * .25) * (.35 + .65 * mo.moveW) : 0, dt * 6);
    // Let the phone lower first. Ease out of a nod if movement cuts in.
    if (state.lifeChat || mo.arrive || mo.listenPitch || mo.listenYaw || mo.listenNod || mo.pivot) {
      const cue = grounded && !mo.moving && !sitting && !mo.hitT && !mo.landT && state.lifeChat;
      const blocked = !grounded || sitting || mo.sitW > 0 || mo.landT || mo.hitT;
      if (walked && cue?.arc != null && !cue.standing && !blocked && !mo.arrive && !mo.pivot) {
        cue.stop = .4;
        mo.arrive = { cue, time: 0, sway: 0, angle: [0,0], lift: [0,0] };
      }
      const a = mo.arrive;
      if (a) {
        if (mo.moving || a.release) {
          // updateWalk steers at 12 times the yaw error. Only catch a
          // near about-face on the first frame of player input.
          if (!a.release && !mo.running && Ma(dy) > 30) a.reverse = true;
          a.release = (a.release || 0) + dt/FADE;
          a.turn = (a.turn || 0) - dy * dt;
          // A settled stance can absorb more of a sudden change of heading
          // than a running stride or a crossfade still in flight.
          const hold = a.time >= FADE && !mo.running ? cl1(a.turn * .65) * 1.2 : cl1(a.turn) * .54;
          a.angle[0] = a.angle[1] = hold * (1-a.release);
        } else a.time += dt;
        if (blocked || (a.release ? a.release >= 1 : a.time >= a.cue.stop)) mo.arrive = null;
      }
      if (mo.pivot || !mo.arrive && cue?.arc) stepPivot(cue, yw, dy * dt, dt, blocked);
      mo.listenPitch = ease(mo.listenPitch || 0, cue?.pitch || 0, Mn(dt, .06) * 6);
      if (!cue && Ma(mo.listenPitch) < .001) mo.listenPitch = 0;
      mo.listenYaw = ease(mo.listenYaw || 0, cue?.yaw || 0, Mn(dt, .06) * 9);
      mo.listenNod = cue ? cue.nod || 0 : ease(mo.listenNod || 0, 0, dt * 12);
      if (!cue && Ma(mo.listenYaw) + mo.listenNod < .001) mo.listenYaw = mo.listenNod = 0;
    }
    // 가만히 선 시간이 쌓이면 잔동작을 고르고, 움직이면 바로 풀어 준다
    const reading = state.home?.room?.act;
    if (reading?.book || mo.readF) {
      mo.book = reading?.book;
      mo.readF = mo.book ? Mn(1, (mo.readF || 0) + dt*1.7, .46 + (reading.dur - reading.t)*1.4) : Mx(0, mo.readF - dt*3);
      if (mo.book) { mo.fid = null; mo.idleW = 0; }
    }
    const idle = grounded && !busy && !mo.readF && !mo.moving && !sitting && !mo.landT && !mo.hitT && !jumping && !falling;
    mo.still = idle ? mo.still + dt : 0;
    // 짝다리 무게: 2.5초 넘게 가만히 서 있고 제자리 돌기 중이 아닐 때만 천천히 싣는다
    mo.shiftW = ease(mo.shiftW || 0, idle && mo.still > 2.5 && !mo.pivot && !mo.arrive && Ma(mo.turn) < .03 && !state.lifeChat ? 1 : 0, dt * 1.5);
    if (state.gesture !== mo.hint) {
      mo.hint = state.gesture;
      if (idle && Object.hasOwn(FIDS, mo.hint)) {
        startFid(mo.hint);
        mo.still = 1;
        mo.idleW = 1;
      }
    }
    if (fm === 'fidget' && Object.hasOwn(FIDS, fa) && (!mo.fid || mo.fid.k !== fa)) { startFid(fa, 1); mo.still = Mx(mo.still, 1); mo.idleW = 1; }
    // Lower an outstretched phone hand at a bounded rate when walking
    // interrupts reading. Exponential decay put most of the reach in the
    // first two frames as the torso crossed into the walk clip.
    mo.idleW = !idle && mo.fid?.k === 'phone' ? Mx(0, mo.idleW - 3.3 * dt)
      : ease(mo.idleW, mo.still > .5 ? 1 : 0, dt * (idle ? 2.5 : 8));
    if (mo.idleW < (mo.fid?.k === 'phone' ? .01 : .05)) mo.fid = null;
    else if (mo.fid) { mo.fid.t += dt; if (mo.fid.t > FIDS[mo.fid.k][0]) mo.fid = fm === 'fidget' ? (mo.fid.t = 0, mo.fid) : null; }
    else if (!mo.hint && mo.idleW > .9 && (mo.fidN -= dt) <= 0) { startFid(); mo.fidN = 5 + Mrnd() * 8; }
    if ((mo.lookN -= dt) <= 0) { mo.lookN = 2.2 + Mrnd() * 4; mo.look = Mrnd() < .35 ? [0, 0] : [(Mrnd() - .5) * 1.1, (Mrnd() - .5) * .22]; }
    const lk = mo.fid ? 0 : 1; for (let i = 0; i < 2; i++) mo.lookC[i] = ease(mo.lookC[i], mo.look[i] * lk, dt * 2.2);
    mo.sym = mo.idleW < .1 && mo.moveW < .02 && Ma(mo.turn) < .05 && ((mo.jumpW > .9 && mo.jv !== 1) || mo.landT > 0 || mo.sitW > .9) && mo.fallW < .05;
    return { hold: inW || mo.swW > .05 || walkAir || falling || jumping || mo.landT > 0 || sitting, fly: !!fleet?.paraOpen };
  }
  return { mo, step, overlay, critique, fidgets: FIDK, set force(v) { mo.force = v || null; }, sit(height, yaw) { mo.seatHeight = height; mo.tableYaw = yaw; mo.seatRequested = true; } };
}

// 걷기, 달리기 클립의 제 속도(디딘 발이 뒤로 밀리는 속도, 키 1.74/1.61 m 기준으로 잰 값, tests/avatar-motion.mjs가 다시 잰다): 남 걷기 1.34, 달리기 3.02,
// 여 걷기 .97, 달리기 2.23 m/s. 재생 속도 = 실제 속도 / 제 속도라야 발이 미끄러지지 않는다. 범위 밖은 보폭이 달라야 하므로 자른다
export const CLIP_V = { m: [1.34, 3.02], f: [.97, 2.23] };
export const clipRateOf = (body, spd, run, scale = 1) => {
  const s = Number.isFinite(spd) && spd >= 0 ? spd / Mx(.4, Number.isFinite(scale) ? scale : 1) : 0;
  // Each cycle is two steps. The female clips are 25% longer, so a
  // shared playback cap made brisk, short strides skate along the ground.
  // Keep walking within .6 to 2.8 steps/s and the sprint ceiling unchanged.
  const rate = s / (CLIP_V[body] || CLIP_V.m)[run ? 1 : 0];
  if (run) return Mn(2.4, Mx(.8, rate));
  const secondsPerStep = body === 'f' ? 5 / 6 : 2 / 3;
  return Mn(2.8 * secondsPerStep, Mx(.6 * secondsPerStep, rate));
};

// 한 시민의 클립 위에 플레이어와 같은 회전, 발목 고정, 호흡과 잔동작을 입힌다.
// 배율은 이동축(z) 기준이다. 짧은 보폭의 인물이 같은 거리를 가려면 발을 더 자주 디딘다.
export function stepCitizenMotion(THREE, ins, dt, spd, clip, a) {
  dt = Number.isFinite(dt) && dt > 0 ? Mn(dt, .25) : 0;
  spd = Number.isFinite(spd) && spd >= 0 ? spd : 0;
  const motion = ins.citizenMotion ||= createMotion(THREE);
  const state = ins.citizenState ||= { mode: 'walk', onGround: true };
  state.yaw = a.yaw;
  state.gesture = a.gesture;
  if (ins.item) {
    if (a.gesture === 'sleeve') state.gesture = 'watch';
    if (a.gesture === 'scratch' || a.gesture === 'rub') state.gesture = 'neck';
  }
  state.lifeChat = a.talkT > 0 ? a.chatGaze : a.meetTurn;
  // The same phase drives the crowd, close-up rig and root in both
  // directions, including a close-up streamed in while getting up.
  state.benchPhase = a.st?.rest ? a.st.seatPhase : null;
  if (state.benchPhase != null) motion.mo.seatHeight = a.st.seatHeight;
  // A cached diner re-entering the street has no chair to rise from.
  else if (!a.sit && ins.w.visible === false && a.fadeMode !== -2) state.benchPhase = 0;
  // A close-up can first stream in between the chair and the aisle,
  // after the normal seated state was cleared.
  if (a.transfer && a.transfer.stand < 1) {
    state.benchPhase = 1 - a.transfer.stand;
    motion.mo.seatHeight = a.transfer.height;
    motion.mo.tableYaw = a.yaw;
  }
  if (a.sit && a.st?.seatHeight > 0) {
    // An avatar streaming in partway through a rest inherits the crowd pose.
    if (a.gaitMode === -2) motion.mo.seatPhase = a.fadeMode == null || !Number.isFinite(a.fadeTime) ? 1 : (a.fadeTime - dt) / .38;
    const talk = motion.mo.seatTalk || 0;
    motion.mo.seatTalk = talk + ((a.chat ? 1 : 0) - talk) * Mn(1, dt * 5);
    // Keep the furniture axes for the whole release after stepGuest clears a.st.
    motion.sit(a.st.seatHeight, a.st.tableYaw);
  } else if (motion.mo.seatTalk) motion.mo.seatTalk = 0;
  // After the canopy folds, lower the arm from its last actual grip.
  const rain=ins.rainArm;
  if (rain) {
    if (rain.down) for (const [b,,rest] of rain.from) if (rest) b.quaternion.copy(rest);
    if (!ins.w.visible || a.sit || a.snack || a.soloCanopy || a.liftGrip || a.sharedCanopy || a.passGrip) rain.down=0;
    else if (rain.active && !rain.other) {
      const i=+(rain.active===rain.R);
      rain.down=1;
      rain.from=[i,i+2,i+12].map(j=>[ins.pb[j],ins.pb[j].quaternion.clone()]);
      for (const [b,rest] of rain.active) rain.from.push([b,b.quaternion.clone(),rest]);
    }
  }
  if (ins.skewer?.weight || rain?.down) state.gesture='none';
  const busy = state.gesture === 'none' || !!clip || a.talkT > 0 || a.chat || a.grT > 0;
  motion.step(dt, state, null, spd, busy);
  const run = a.gaitMode === 2 || (a.gaitMode == null && motion.mo.running);
  const moving = a.gaitMode == null ? motion.mo.moving : a.gaitMode > 0;
  if (ins.skewer) {
    const k=ins.skewer, eating=a.snack>0 && !moving && !clip && !a.soloCanopy;
    const clear=motion.mo.sitW || motion.mo.fid || a.passGrip || a.sharedCanopy;
    const want=eating ? Mx(0,Mn(1,Mn(a.snack,14-a.snack)*1.6)) : 0;
    k.weight=clear ? 0 : !ins.w.visible ? want : Mx(k.weight-dt*2,Mn(want,k.weight+dt*1.6));
    k.visible=eating && k.weight>.65;
  }
  const key = clip || (moving ? run ? 'run' : 'walk' : 'idle');
  const scale = ins.w.scale.z / (ins.sc0 || 1);
  const rate = !clip && moving ? clipRateOf(ins.p.body, spd, +run, scale * (run ? 1 : ins.wsS?.[6] || 1)) : 1;
  const pq = ins.pq ||= ins.pb.map(b => b?.quaternion.clone());
  for (let i = 0; i < pq.length; i++) ins.pb[i]?.quaternion.copy(pq[i]);
  restoreGrip(ins);
  // The near manager reveals the double only after this first step.
  // Skip a fresh Idle fade from an unrelated pose, even on a cache hit.
  const action = ins.ac[key], handoff = ins.w.visible === false && action &&
    (key === 'wave' ? a.waveAge > 0 : !clip && a.fadeMode == null && Number.isFinite(a.p));
  if (handoff) { ins.mx.stopAllAction(); ins.cl = null; }
  switchClip(ins, key, rate, dt);
  if (handoff) {
    if (ins.item?.cane) motion.mo.moveW = +moving;
    const duration = action.getClip().duration;
    action.time = key === 'wave' ? Mn(duration - .001, a.waveAge)
      : duration * (moving ? (a.p + (run ? .4 : 0)) % 1 : a.idlePhase || 0);
  }
  ins.mx.update(handoff ? 0 : dt);
  // Keep the dormant crowd stride on the same foot for the return trip.
  if (a._av && moving && spd > .05 && !clip && action)
    a.p = (action.time / action.getClip().duration + (run ? .6 : 0)) % 1;
  for (const [bone, v] of ins.sh) bone.scale.copy(v);
  for (let i = 0; i < pq.length; i++) pq[i]?.copy(ins.pb[i].quaternion);
  walkStyle(THREE, ins, a, motion, moving && !run && !clip, dt);
  motion.overlay(ins, a);
  if (rain?.down) {
    const u=rain.down=Mx(0,rain.down-dt*2.2);
    for (const [b,q,rest] of rain.from) b.quaternion.slerp(q,rest ? Mx(0,2*u-1)**2 : u*u*(3-2*u));
  }
}

// 걸음걸이 개성(walk-style.js 번호 a.ws): 클립의 팔 회전을 Idle 첫 장면 기준으로 늘리거나 줄이고(흔들기 폭),
// Run 클립의 같은 위상 팔을 섞어 팔꿈치를 굽힌다(파워워킹, 서두름). 물건을 든 오른팔과 우산 팔은 그대로 둔다.
// 화면 보며 걷기는 서서 보는 휴대폰 잔동작과 같은 팔, 소품, 손가락을 쓴다 (mo.walkPhone).
// q의 회전각만 k배 한다 (k>1이면 더 크게 흔든다)
function qPow(q, k) {
  if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
  const half = Math.acos(Mn(1, q.w)), s = Math.sin(half);
  if (s < 1e-5) return q;
  const h = half * k, f = Math.sin(h) / s;
  return q.set(q.x * f, q.y * f, q.z * f, Math.cos(h));
}
function clipQ(ins, key, bone, t, out) {
  const memo = ins.wsTrack ||= new Map(), id = key + bone.name;
  let it = memo.get(id);
  if (it === undefined) {
    const tr = ins.ac?.[key]?.getClip?.().tracks.find(x => x.name === bone.name + '.quaternion');
    memo.set(id, it = tr ? tr.createInterpolant() : null);
  }
  return it ? out.fromArray(it.evaluate(t)) : null;
}
function walkStyle(THREE, ins, a, motion, walking, dt) {
  // 자세(뒷짐, 주머니, 통화 손, 몸 기울기)는 옛 스타일을 0.3초에 걸쳐 풀고 새 스타일을 0.3초에 걸쳐 잡는다
  const want = a.ws | 0;
  if (ins.wsShow === undefined) { ins.wsShow = want; ins.wsF = 1; }
  if (want !== ins.wsShow) { ins.wsF -= dt * 3.3; if (ins.wsF <= 0) { ins.wsF = 0; ins.wsShow = want; } }
  else ins.wsF = Mn(1, ins.wsF + dt * 3.3);
  ins.wsFade = ins.wsF * ins.wsF * (3 - 2 * ins.wsF);
  if (ins.wsWs) { ins.pb[12]?.scale.copy(ins.wsWs[0]); ins.pb[13]?.scale.copy(ins.wsWs[1]); }
  // 말하는 쪽 손짓: 말하는 동안 한 손(가방이 있으면 왼손)을 허리 앞에 들고 말 마디에 맞춰 까딱인다. 외향적일수록 크게
  ins.tkW = (ins.tkW || 0) + ((a.talkT > 0 && a.say && !a.sit && !motion.mo.fid ? 1 - motion.mo.moveW : 0) - (ins.tkW || 0)) * Mn(1, dt * 4);
  ins.tkT = ins.tkW > .01 ? (ins.tkT || 0) + dt : 0;
  ins.stW = (ins.stW || 0) + ((a.strl && !a.sit ? 1 : 0) - (ins.stW || 0)) * Mn(1, dt * 3);
  ins.tlW = (ins.tlW || 0) + ((a.trl && !a.sit ? 1 : 0) - (ins.tlW || 0)) * Mn(1, dt * 3);
  ins.hhW = (ins.hhW || 0) + ((a.hH && !a.sit ? 1 : 0) - (ins.hhW || 0)) * Mn(1, dt * 4);
  if (a.hH) ins.hhH = a.hH;
  ins.sbW = (ins.sbW || 0) + ((a.sbH && !a.sit ? 1 : 0) - (ins.sbW || 0)) * Mn(1, dt * 4);
  if (a.sbH) ins.sbH = a.sbH;
  ins.smW = (ins.smW || 0) + ((a.smH && !a.sit ? 1 : 0) - (ins.smW || 0)) * Mn(1, dt * 4);
  if (a.smH) ins.smH = a.smH; // 손을 놓을 때는 마지막 점에서 풀어 내린다
  ins.sphW = (ins.sphW || 0) + ((a.sph && a.sit && a.st?.tableYaw == null && !a.spoon && !a.snack && !(a.talkT > 0) ? 1 : 0) - (ins.sphW || 0)) * Mn(1, dt * 2.5);
  { const mo = motion.mo, x = a.xl && a.sit && mo.sitW > .9 && ins.p?.legs !== 'f-formal-legs' && !mo.turn?.sitting ? 1 : 0; // 다리 꼬기 (치마는 손 자리 때문에 뺀다)
    if (x && a.xl - 1 !== mo.crossTop && mo.crossW > .02) mo.crossW = Mx(0, mo.crossW - dt * 1.2); else { if (x) mo.crossTop = a.xl - 1; mo.crossW = (mo.crossW || 0) + (x - (mo.crossW || 0)) * Mn(1, dt * 1.6); } }
  if (ins.sphW > .01) motion.mo.sphT = motion.mo.sphT >= 1 && motion.mo.sphT < 4.3 ? motion.mo.sphT + dt : 1; // 화면을 넘기는 1~4.3초 구간을 되풀이
  ins.wsSt = (ins.wsSt ?? 1) + ((motion.mo.fid ? 0 : 1) - (ins.wsSt ?? 1)) * Mn(1, dt * 4); // 버릇 동작 동안 자세를 풀었다가 다시 잡는다
  const mo = motion.mo, S0 = STYLES[a.ws | 0] || STYLES[0];
  // 팔 흔들기, 달리기 팔, 보폭은 스타일이 바뀌어도 0.4초쯤에 걸쳐 따라가 튀지 않는다
  const S = ins.wsS ||= [, S0[1], S0[2], S0[3], , , S0[6]], ks = Mn(1, dt * 2.5);
  for (const i of [1, 2, 3, 6]) S[i] += (S0[i] - S[i]) * ks;
  const umbrella = a.soloCanopy || a.sharedCanopy || a.passGrip || a.liftGrip || ins.rainArm?.down;
  // 우산 없이 비를 맞으며 걸으면 한 손을 이마 위로 올려 가린다 (가방이 있으면 빈손, 통화 중이면 하지 않음)
  ins.shV = (ins.shV || 0) + ((a.vis && !a.wet ? 1 : 0) - (ins.shV || 0)) * Mn(1, dt * 3);
  ins.shW = (ins.shW || 0) + (((a.wet || a.vis) && walking && !umbrella && a.ws !== STY.call && a.ws !== STY.screen && !a.cane ? 1 : 0) - (ins.shW || 0)) * Mn(1, dt * 3);
  // 가방을 든 사람 절반쯤(추정)은 손 대신 가방을 머리 위로 든다
  ins.bagSh = ins.item && !ins.item.cane && ins.item.name === 'citizen-carry' && ((a.hs0 >>> 3) % 20) < 11 ? ins.shW : 0;
  // 화면 보며 걷기: 1~4.3초 구간을 되풀이해 두 번 넘기고 다시 처음으로
  const phone = walking && ins.wsShow === STY.screen && !umbrella && !a.snack && !mo.fid;
  mo.walkPhone = Mx(0, Mn(1, (mo.walkPhone || 0) + (phone ? dt * 2.5 : -dt * 3)));
  if (mo.walkPhone > 0) mo.walkPhoneT = mo.walkPhoneT >= 1 && mo.walkPhoneT < 4.3 ? mo.walkPhoneT + dt : 1;
  const w = mo.moveW * (1 - mo.runW);
  if (!walking || w < .01 || !ins.ac?.walk) return;
  const T = ins.wsQ ||= [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
  // 보폭: 넓적다리와 정강이 회전을 Idle 쪽으로 줄이거나 늘린다. 발걸음 빠르기는 clipRateOf에 같은 배를 넘겨 발이 미끄러지지 않게 맞춘다
  const k = 1 + (S[6] - 1) * w;
  if (Ma(k - 1) > .005) for (const bi of [4, 5, 6, 7]) {
    const b = ins.pb[bi], idle = b && clipQ(ins, 'idle', b, 0, T[0]);
    if (idle) b.quaternion.copy(idle).multiply(qPow(T[2].copy(idle).invert().multiply(b.quaternion), k));
  }
  if (umbrella) return;
  const walk = ins.ac.walk, wd = walk.getClip().duration, rd = ins.ac.run?.getClip().duration;
  const runT = rd ? ((walk.time / wd + .4) % 1) * rd : 0;
  for (const side of [0, 1]) {
    if (side && ins.item) continue;
    const sw = 1 + ((side ? S[2] : S[1]) - 1) * w, rn = S[3] * w;
    if (Ma(sw - 1) < .01 && rn < .01) continue;
    for (const bi of [side, side + 2]) {
      const b = ins.pb[bi];
      if (!b) continue;
      const idle = clipQ(ins, 'idle', b, 0, T[0]);
      if (!idle) continue;
      const q = T[1].copy(b.quaternion);
      if (rn > .01 && rd) { const r = clipQ(ins, 'run', b, runT, T[2]); if (r) q.slerp(r, rn); }
      const d = qPow(T[2].copy(idle).invert().multiply(q), sw);
      b.quaternion.copy(idle).multiply(d);
    }
  }
}

export function restoreGrip(ins) {
  if (ins.mealArm?.held) {
    for (const [bone,saved] of ins.mealArm.active) bone.quaternion.copy(saved);
    ins.mealArm.held=false;
  }
  if (ins.pageArm?.active) {
    for (let i=0;i<2;i++) for (const [b,q] of ins.pageArm[i]) b.quaternion.copy(q);
    ins.pageArm.active = false;
  }
  if (ins.rainArm?.active) {
    for (const [joint,saved] of ins.rainArm.active) joint.quaternion.copy(saved);
    if (ins.rainArm.other) for (const [joint,saved] of ins.rainArm.other) joint.quaternion.copy(saved);
    ins.rainArm.other = ins.rainArm.active = null;
  }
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

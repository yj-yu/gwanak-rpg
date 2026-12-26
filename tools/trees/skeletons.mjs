// 나무 뼈대(trees/trees.bin.gz)를 만든다. trees-grow.js 가 읽어 단계별 모양으로 키운다.
//   node tools/trees/skeletons.mjs <koreaworld-rpg 폴더> [출력 폴더]
// 은행, 느티, 버즘 첫 그루와 소나무 짓는 법은 KO-OP(yj-yu/koreaworld-rpg, public/models/street-trees.bin, scripts/pack-street-trees.mjs)에서
// 가져왔다(뼈대의 원본은 bikenyc). 나머지는 여기서 키운다: 넓은잎나무는 수관 모양 안에 흩어 둔 점을 향해 가지가 뻗는 방식(space colonization),
// 전나무와 메타세쿼이아는 돌려난 가지. 키, 폭, 가지 꼴은 눈대중이다.
// 잔가지마다 하늘이 얼마나 열렸는지(sky)와 열린 쪽(open)을 미리 재어 둔다. 게임은 이것으로 수관 안쪽 그늘과 해가 드는 쪽을 낸다.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';

const KOOP = process.argv[2], OUT = process.argv[3] || new URL('../../trees/', import.meta.url).pathname;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const len = v => Math.hypot(...v), unit = v => { const m = len(v) || 1; return v.map(c => c / m); };
const add = (a, b, s = 1) => a.map((v, k) => v + b[k] * s), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rng = seed => { const f = () => (seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0, ((seed ^ seed >>> 14) >>> 0) / 4294967296); f(); f(); return f; };
const turn = (v, axis, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(v, axis) * (1 - c), x = cross(axis, v); return v.map((q, k) => q * c + x[k] * s + axis[k] * d); };

// ───────── 넓은잎나무: 수관 안에 흩어 둔 점으로 가지가 뻗는다 ─────────
// high 키, bole 첫 갈래 높이, r 밑동 반지름, env(t, az) 높이 비율 t 에서 수관 반지름 m, base 수관 밑 높이 비율, limbs 첫 가지 [높이, 방위, 올려본각, 길이]
// spray {size, gap, flat(1 이면 잎이 층층이 눕는다)}, up 위로 자라려는 힘, leader 곧은 가운데 줄기
function broad(o) {
  const chance = rng(o.seed), about = r => (chance() - .5) * 2 * r, H = o.high, step = o.step || .24;
  const X = [], par = [], dir = [], lean = [about(.05), about(.05)], w1 = chance() * 6, w2 = chance() * 6, wob = o.wobble ?? 1;
  const node = (p, q, d) => { X.push(p); par.push(q); dir.push(d); return X.length - 1; };
  const axis = y => { const t = y / H; return [H * (lean[0] * t + wob * (.012 * Math.sin(t * 5 + w1) - .012 * Math.sin(w1))), y, H * (lean[1] * t + wob * (.012 * Math.sin(t * 6 + w2) - .012 * Math.sin(w2)))]; };
  const top = o.leader ? H * o.leader : o.bole, stem = [];
  for (let y = 0, last = -1; y <= top + 1e-6; y += step) { last = node(axis(y), last, [0, 1, 0]); stem.push(last); }
  for (const [y, az, el, L] of o.limbs(chance, about)) {
    let q = stem[clamp(Math.round(y / step), 1, stem.length - 1)], p = X[q], d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
    const bend = (o.rise ?? .9) / Math.max(1, L / step), k0 = chance() * 6;
    for (let i = 0; i < L / step; i++) {
      d = unit([d[0] + about(.10) + .05 * Math.sin(i * .7 + k0), d[1] + bend * (1 - d[1]) + about(.07), d[2] + about(.10) + .05 * Math.cos(i * .6 + k0)]);
      p = add(p, d, step); q = node(p, q, d);
    }
  }
  // 점: 껍질 쪽에 더 많이. 잎 덩이 사이 빈 곳이 생기게 작은 공 몇 개 자리는 비운다
  const P = [], holes = Array.from({ length: o.holes ?? 9 }, () => { const t = mix(o.base, .95, chance()), a = chance() * TAU, R = o.env(t, a) * mix(.55, 1.05, chance()); const c = axis(t * H); return [c[0] + Math.cos(a) * R, t * H, c[2] + Math.sin(a) * R, mix(.5, 1.0, chance()) * H / 12]; });
  for (let tries = 0; P.length < o.points && tries < o.points * 12; tries++) {
    const t = mix(o.base, 1, chance() ** (o.lowest ?? .9)), a = chance() * TAU, R = o.env(t, a); if (R <= 0) continue;
    const q = R * chance() ** (o.shell ?? .36), c = axis(t * H), p = [c[0] + Math.cos(a) * q, t * H, c[2] + Math.sin(a) * q];
    if (holes.some(h => Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]) < h[3])) continue;
    P.push(p);
  }
  const reach = o.reach || 2.6, kill = o.kill || .42, near = P.map(() => [1e9, -1]); let fresh = X.map((_, i) => i);
  for (let round = 0; round < 90 && fresh.length; round++) {
    for (let k = 0; k < P.length; k++) if (P[k]) for (const i of fresh) { const d = Math.hypot(P[k][0] - X[i][0], P[k][1] - X[i][1], P[k][2] - X[i][2]); if (d < near[k][0]) near[k] = [d, i]; }
    const pull = new Map();
    for (let k = 0; k < P.length; k++) { if (!P[k]) continue; const [d, i] = near[k]; if (d < kill) { P[k] = null; continue; } if (d > reach * (round < 6 ? 1.8 : 1)) continue; const v = unit(sub(P[k], X[i])), s = pull.get(i); if (s) for (let j = 0; j < 3; j++) s[j] += v[j]; else pull.set(i, v.slice()); }
    fresh = [];
    for (const [i, v] of pull) {
      const u = unit(v), d = unit([u[0] + dir[i][0] * .55 + about(.10), u[1] + dir[i][1] * .55 + (o.up ?? .12), u[2] + dir[i][2] * .55 + about(.10)]), p = add(X[i], d, step);
      if (X.some((q, j) => par[j] === i && Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < step * .55)) continue;
      fresh.push(node(p, i, d));
    }
  }
  return finish(X, par, o, chance, about);
}
// 마디 나무 → 굵기(가지 굵기의 합), 매끈하게, 사슬로 나누고 잔가지를 단다
function finish(X, par, o, chance, about) {
  const n = X.length, kids = X.map(() => []); for (let i = 1; i < n; i++) if (par[i] >= 0) kids[par[i]].push(i);
  // 한 마디짜리 곁눈은 잔가지 그림이 대신한다
  for (let i = n - 1; i > 0; i--) if (!o.keep && !kids[i].length && par[i] >= 0 && kids[par[i]].length > 1 && chance() < .75) { kids[par[i]] = kids[par[i]].filter(k => k !== i); par[i] = -2; }
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < n; i++) if (par[i] >= 0 && kids[i].length) { const m = kids[i][0], a = X[par[i]], b = X[m]; if (X[i][1] > .8) X[i] = X[i].map((v, k) => v * .5 + (a[k] + b[k]) * .25); }
  const e = o.pipe || 2.35, tip = o.tip || .0042, R = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { if (par[i] === -2) continue; let s = 0; for (const k of kids[i]) s += R[k] ** e; R[i] = kids[i].length ? Math.max(tip, (s + tip ** e * .12) ** (1 / e)) : tip; }
  if (o.da) { const all = R[0] / tip - 1; for (let i = 0; i < n; i++) R[i] = tip + (o.r - tip) * Math.max(0, (R[i] / tip - 1) / all) ** o.da; }// 달린 가지 수의 거듭제곱: 굵은 가지가 끝까지 굵은 벚나무
  else { const g = Math.log(o.r / tip) / Math.log(R[0] / tip); for (let i = 0; i < n; i++) R[i] = tip * (R[i] / tip) ** g; }
  const chains = [], todo = [[0, -1]];
  while (todo.length) {
    let [i, from] = todo.pop(); const c = []; if (from >= 0) c.push([...X[from], Math.min(R[from] * .8, R[i] * 1.25)]);
    for (; i !== undefined;) { c.push([...X[i], R[i]]); const k = kids[i].slice().sort((a, b) => R[b] - R[a]); for (const q of k.slice(1)) todo.push([q, i]); i = k[0]; }
    if (c.length > 1) chains.push(c);
  }
  const sprays = [], S = o.spray, thin = S.on || .0125;
  for (const c of chains) {
    let s = S.gap * chance(), side = chance() * TAU;
    for (let i = 1; i < c.length; i++) {
      const a = c[i - 1], b = c[i], d = sub(b, a).slice(0, 3), L = len(d), t = unit(d), last = i === c.length - 1;
      if (b[3] < thin) for (; s < L; s += S.gap * mix(.7, 1.3, chance())) { side += 2.4 + about(.5); twig(add(a.slice(0, 3), t, s), t, side, .80, S.size * mix(.72, 1.06, chance())); }
      s -= Math.min(s, L); if (last && S.tips !== 0) { twig(b.slice(0, 3), t, chance() * TAU, .18, S.size * mix(.85, 1.15, chance())); if (S.tips > 1) twig(b.slice(0, 3), t, side + 1.6, .62, S.size * mix(.75, 1.05, chance())); }
    }
  }
  function twig(at, t, az, off, size) {
    const x = unit(cross(Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], t)), y = cross(t, x), out = x.map((v, k) => v * Math.cos(az) + y[k] * Math.sin(az));
    const along = unit([t[0] * (1 - off * .45) + out[0] * off, t[1] * (1 - off * .45) + out[1] * off + (S.up ?? .16), t[2] * (1 - off * .45) + out[2] * off]);
    sprays.push({ at, along, face: faceOf(along, chance() < (S.flat ?? .5) ? about(.6) : about(1.6)), size });
  }
  return { chains, sprays };
}
// 카드가 보는 쪽: 위를 보다가 줄기 둘레로 roll 만큼 돈다
const faceOf = (along, roll) => { let f = [-along[0] * along[1], 1 - along[1] * along[1], -along[2] * along[1]]; if (len(f) < .05) f = [1, 0, 0]; f = unit(f); f = unit(add(f, along, -dot(f, along))); return turn(f, along, roll); };
const ring = (n, y0, y1, el0, el1, L0, L1, twist = 2.4) => (chance, about) => { const a0 = chance() * TAU; return Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0; return [mix(y0, y1, t) + about(.08), a0 + i * twist + about(.28), mix(el0, el1, t) + about(.10), mix(L0, L1, t) * (.85 + .3 * chance())]; }); };
const lobes = (seed, k = .14) => { const c = rng(seed * 77 + 5), a = c() * 6, b = c() * 6, d = c() * 6; return (t, az) => 1 + k * (Math.cos(2 * az + a) * .6 + Math.cos(3 * az + b + 3 * t) * .8 + Math.cos(5 * az + d - 5 * t) * .5); };
// 옆모습: 밑 base 에서 꼭대기 1 까지, 가장 넓은 곳 peak
const dome = (R, base, peak, low, seed, k, p = 1.9) => { const w = lobes(seed, k); return (t, az) => { if (t < base || t > 1) return 0; const v = t > peak ? (1 - ((t - peak) / (1 - peak)) ** p) ** .5 : mix(low, 1, Math.sin((t - base) / (peak - base) * Math.PI / 2)); return R * v * w(t, az); }; };

// ───────── 왕벚나무: 낮게 갈라진 굵은 가지 서넛이 옆으로 퍼져 위가 납작한 우산꼴 ─────────
// 꽃(여름에는 잎)은 납작한 구름 덩이로만 붙는다. 우산꼴 안에 덩이 자리를 서로 떨어뜨려 흩어 두고 안쪽 것부터 가까운 가지에 이어 붙인다.
// 그래서 덩이마다 가지가 닿고, 덩이 사이로 검은 가지와 하늘이 보이며, 바깥 아래 덩이는 가지째 늘어진다
// high 키, wide 수관 반지름, bole 갈라지는 높이, limbs 굵은 가지 수, clouds 덩이 수, gap 덩이 사이
function sakura(o) {
  const chance = rng(o.seed), about = k => (chance() - .5) * 2 * k, H = o.high, W = o.wide, X = [], par = [], dir = [], a0 = chance() * TAU, lean = [about(.10), about(.10)];
  const node = (p, q) => { X.push(p); par.push(q); dir.push(q < 0 ? [0, 1, 0] : unit(sub(p, X[q]))); return X.length - 1; };
  const roof = q => H * (.97 - .25 * q ** 2.2), floor = q => H * (.55 - .20 * q * q);// q: 가운데 0, 가장자리 1
  let last = -1; const n0 = Math.round(o.bole / .22); for (let i = 0; i <= n0; i++) { const t = i / n0; last = node([lean[0] * o.bole * t * t + .035 * Math.sin(t * 4 + a0), t * o.bole, lean[1] * o.bole * t * t + .035 * Math.cos(t * 3.4 + a0)], last); }
  const trunk = last;
  // 굵은 가지: 비스듬히 오르다 눕는다. 번갈아 높고 낮게 두 층
  for (let i = 0; i < o.limbs; i++) {
    const from = trunk - (i ? 1 + i % 3 : 0), b = X[from], az0 = a0 + i / o.limbs * TAU + about(.22), end = W * mix(.72, .84, chance()), y1 = H * (i % 2 ? .70 : .60) + about(.15), w = chance() * 6, m = Math.round(end / .25); let q = from;
    for (let k = 1; k <= m; k++) { const t = k / m, az = az0 + .22 * Math.sin(t * 4.4 + w) - .22 * Math.sin(w) + (k % 2 ? .035 : -.035), d = end * t; q = node([b[0] + Math.cos(az) * d, b[1] + (y1 - b[1]) * (1 - (1 - t) ** 2.1), b[2] + Math.sin(az) * d], q); }
  }
  for (let i = 0; i < 2; i++) {// 가운데서 위로 서는 가지 둘
    const from = trunk - i, b = X[from], az = a0 + (i + .5) * Math.PI + about(.4), end = W * .34, y1 = H * mix(.80, .87, chance()), m = Math.round((y1 - b[1]) / .25); let q = from;
    for (let k = 1; k <= m; k++) { const t = k / m, d = end * t ** 1.35, a = az + .5 * Math.sin(t * 3); q = node([b[0] + Math.cos(a) * d, b[1] + (y1 - b[1]) * t, b[2] + Math.sin(a) * d], q); }
  }
  const C = [];
  for (let tries = 0; tries < 9000 && C.length < o.clouds; tries++) {
    const q = Math.sqrt(chance()) * 1.0, az = chance() * TAU, top = roof(q) - .22 - chance() * .35, hang = q > .72 && chance() < .30, y = hang ? floor(q) - chance() * .45 : chance() < .58 ? top : mix(q < .5 ? mix(floor(q), top, .62) : floor(q) + .2, top, chance());
    const w = 1 + .10 * Math.cos(2 * az + a0) + .07 * Math.cos(5 * az - a0), p = [Math.cos(az) * q * W * w, y, Math.sin(az) * q * W * w];
    if (C.some(c => Math.hypot(c[0] - p[0], (c[1] - p[1]) * 1.7, c[2] - p[2]) < o.gap)) continue; C.push(p);
  }
  C.sort((p, q) => Math.hypot(p[0], p[2]) + Math.abs(p[1] - o.bole) * .35 - Math.hypot(q[0], q[2]) - Math.abs(q[1] - o.bole) * .35);
  const small = [];
  for (const c of C) {
    let best = 1e9, at = trunk; const out = Math.hypot(c[0], c[2]);
    for (let i = trunk + 1; i < X.length; i++) { const v = sub(c, X[i]), d = len(v) || .01; if (Math.hypot(X[i][0], X[i][2]) > out + .15) continue; const cost = d * (1 + .85 * (1 - dot(v, dir[i]) / d)); if (cost < best) { best = cost; at = i; } }
    const a = X[at], v = sub(c, a), d = len(v), m = Math.max(1, Math.round(d / .26)), mid = add(add(a, dir[at], d * .40), [0, 1, 0], d * (c[1] < a[1] ? .20 : .02)); let q = at;
    for (let k = 1; k <= m; k++) { const t = k / m, p = [0, 1, 2].map(i => a[i] * (1 - t) ** 2 + 2 * mid[i] * t * (1 - t) + c[i] * t * t); q = node(k < m ? p.map(e => e + about(.035)) : p, q); }
    if (d > 1.15) small.push(X[at + 0 === q ? q : q - Math.floor(m * .45)]);
  }
  const { chains } = finish(X, par, { ...o, tip: .0055, pipe: 1, da: .56, spray: { size: 1, gap: 1e9, on: 0, tips: 0 }, keep: 1 }, chance, about), sprays = [];
  const cloud = (c, R) => {// 가운데서 바깥으로 뻗는 잔가지 뭉치. 위아래로 눌려 있다
    const n = Math.max(4, Math.round(R * R * 13 + 1.5)), w = chance() * 6, h = Math.hypot(c[0], c[2]) || 1;
    for (let k = 0; k < n; k++) {
      const v = 1 - (k + .5) / n * 1.55, a = w + k * 2.39996, q = Math.sqrt(1 - v * v), b = [Math.cos(a) * q, v * .52, Math.sin(a) * q], along = unit([b[0] + c[0] / h * .28 + about(.18), b[1] + .08 + about(.16), b[2] + c[2] / h * .28 + about(.18)]);
      sprays.push({ at: add(c, b, R * .30), along, face: faceOf(along, about(1.5)), size: clamp(R * mix(.94, 1.18, chance()), .44, .84) });
    }
  };
  for (const c of C) cloud(c, mix(.52, .74, chance())); for (const c of small) if (c) cloud(add(c, [0, 1, 0], .05), mix(.38, .48, chance()));
  return { chains, sprays };
}

// ───────── 전나무, 메타세쿼이아 ─────────
function conifer(o) {
  const chance = rng(o.seed), about = r => (chance() - .5) * 2 * r, H = o.high, chains = [], sprays = [], w = chance() * 6;
  const axis = t => [H * .006 * Math.sin(t * 6 + w), t * H, H * .006 * Math.cos(t * 5 + w)], rad = t => mix(o.r, .008, t ** .82);
  chains.push(Array.from({ length: 40 }, (_, i) => [...axis(i / 39 * .985), rad(i / 39)]));
  let az = chance() * 6;
  for (let y = o.first * H; y < H * .975; y += o.whorl * mix(1, .62, y / H)) {
    const t = (y / H - o.first) / (1 - o.first), n = o.per;
    for (let i = 0; i < n; i++) {
      const a = az + i / n * TAU + about(.22), L = (o.wide * (1 - t) ** o.shape * mix(1, 1, t) + .22) * (.80 + .34 * chance()), t0 = clamp((y + about(.12)) / H, 0, .97), b = axis(t0), el = mix(o.el[0], o.el[1], t ** 1.3) + about(.08), m = Math.max(4, Math.round(L / .3)), pts = [];
      for (let k = 0; k <= m; k++) { const s = k / m, d = L * s, h = d * Math.tan(el) - o.sag * L * Math.sin(s * Math.PI * .8) * (1 - t) + o.lift * L * s * s * s; pts.push([b[0] + Math.cos(a + .1 * s) * d, b[1] + h, b[2] + Math.sin(a + .1 * s) * d, mix(Math.min(rad(t0) * .5, .008 + L * .0085), .004, s)]); }
      chains.push(pts);
      // 가지 양옆으로 번갈아 잔가지, 끝에 하나
      const gap = o.gap * mix(1, .8, t), cnt = Math.max(1, Math.round(L / gap));
      for (let k = 0; k < cnt; k++) for (const sd of o.pair ? [1, -1] : [k % 2 ? 1 : -1]) {
        const s = clamp((k + .55 + about(.2)) / cnt, .12, .96), j = Math.min(m - 1, Math.floor(s * m)), p = pts[j].slice(0, 3).map((v, q) => mix(v, pts[j + 1][q], s * m - j)), d = unit(sub(pts[j + 1], pts[j]).slice(0, 3));
        const out = unit(cross([0, 1, 0], d)).map(v => v * sd), q = mix(.95, .55, s) + about(.15), along = unit([d[0] * Math.cos(q) + out[0] * Math.sin(q), d[1] * Math.cos(q) + (o.hang ?? 0) + about(.12), d[2] * Math.cos(q) + out[2] * Math.sin(q)]);
        sprays.push({ at: p, along, face: faceOf(along, about(o.roll)), size: Math.min(o.size, .34 + L * .42) * mix(1, .74, s) * mix(.85, 1.12, chance()) });
      }
      const e = unit(sub(pts[m], pts[m - 1]).slice(0, 3)); sprays.push({ at: pts[m - 1].slice(0, 3), along: e, face: faceOf(e, about(o.roll)), size: Math.min(o.size, .34 + L * .4) * mix(.8, 1, chance()) });
    }
    az += 1.3 + about(.3);
  }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const along = unit([Math.cos(a) * .22, 1, Math.sin(a) * .22]); sprays.push({ at: axis(.965), along, face: faceOf(along, i * 1.05), size: o.size * .62 }); }
  return { chains, sprays };
}

// ───────── 버들: 넓은잎나무 가지 끝에서 긴 가지가 땅 가까이까지 늘어진다 ─────────
// clear 는 늘어진 끝이 땅에서 떨어진 높이, long 은 늘어진 길이. 겉에 있는 가지일수록 길게 늘어진다
function willow(o) {
  const t = broad(o), chance = rng(o.seed + 9), about = r => (chance() - .5) * 2 * r, tips = t.sprays.map(s => s.at), sprays = [], wide = Math.max(...tips.map(p => Math.hypot(p[0], p[2])));
  tips.forEach((p, i) => {
    if (i % (o.thin || 2)) return;
    const out = unit([p[0], 0, p[2]]), rim = Math.hypot(p[0], p[2]) / wide, L = Math.min(p[1] - o.clear * mix(.6, 1.9, chance()), mix(...o.long, chance()) * mix(.45, 1, rim)); if (L < .6) return;
    const pts = [[...p, .0055]], m = Math.max(3, Math.round(L / .5)); let d = unit([out[0] * .8 + about(.3), .35, out[2] * .8 + about(.3)]), q = p;
    for (let k = 0; k < m; k++) { d = unit([d[0] * .50 + about(.03), mix(d[1], -1, .66), d[2] * .50 + about(.03)]); q = add(q, d, L / m); pts.push([...q, mix(.005, .003, k / m)]); }
    t.chains.push(pts);
    for (let k = 0; k < m; k += k ? 2 : 1) { const a = pts[k].slice(0, 3), b = pts[Math.min(m, k + 2)].slice(0, 3), along = unit(sub(b, a)); sprays.push({ at: a, along, face: faceOf(along, about(3)), size: mix(.98, 1.28, chance()) * (k + 2 > m ? .82 : 1) }); }
  });
  return { chains: t.chains, sprays };
}

// ───────── 층층이 다듬은 향나무: 줄기 둘레에 납작하고 둥근 잎 덩이를 어긋나게 얹는다 ─────────
// pads: [높이, 옆으로 비낀 거리, 반지름, 두께 반]. 잔가지는 덩이 겉에 붙어 바깥을 보고(가위로 다듬은 겉), 열에 셋은 밖으로 뻗어 가장자리를 살린다
function topiary({ seed, high, r, pads, card = .36 }) {
  const chance = rng(seed), about = k => (chance() - .5) * 2 * k, chains = [], sprays = [], w = chance() * 6;
  const axis = t => [.10 * Math.sin(t * 5.2 + w) - .10 * Math.sin(w), t * high * .93, .08 * Math.cos(t * 4.4 + w) - .08 * Math.cos(w)];
  chains.push(Array.from({ length: 26 }, (_, i) => [...axis(i / 25), mix(r, r * .28, i / 25)]));
  pads.forEach(([y, off, R, H], i) => {
    const a0 = w + i * 2.55, b = axis(clamp((y - .16) / (high * .93))), c = [b[0] + Math.cos(a0) * off, y, b[2] + Math.sin(a0) * off];
    if (off > .05) chains.push([0, .35, .7, 1].map(u => [mix(b[0], c[0], u), mix(b[1], y - H * .35, u * (2 - u)), mix(b[2], c[2], u), mix(r * .5, r * .22, u)]));
    for (let k = 0; k < 5; k++) { const a = a0 + k * 1.257 + about(.2); chains.push([0, .5, 1].map(u => [c[0] + Math.cos(a) * R * .72 * u, y - H * mix(.35, .05, u), c[2] + Math.sin(a) * R * .72 * u, mix(r * .24, .006, u)])); }
    const n = Math.max(14, Math.round((R * R * 6.4 + R * H * 7) / (card * card) * 1.9));
    for (let k = 0; k < n; k++) {
      // 겉넓이에 고르게: 위와 옆은 빽빽하게, 밑은 성기게
      const v = 1 - (k + .5) / n * 1.62, a = k * 2.39996 + w, s = Math.sqrt(Math.max(0, 1 - v * v)), bump = 1 + .07 * Math.sin(a * 3 + i) + .05 * Math.sin(a * 5 + v * 4);
      const at = [c[0] + Math.cos(a) * s * R * bump, y + v * H, c[2] + Math.sin(a) * s * R * bump], nor = unit([Math.cos(a) * s / R, v / H * .9, Math.sin(a) * s / R]);
      const spike = chance() < .20, t0 = unit(cross(nor, [Math.sin(a), about(.4), -Math.cos(a)])), t = t0[1] < -.1 ? t0.map(q => -q) : t0, size = card * mix(.86, 1.16, chance());
      const along = spike ? unit(add(nor, [about(.5), .25 + about(.3), about(.5)])) : unit(add(t, [about(.7), about(.4), about(.7)])), face = spike ? turn(unit(cross(along, [about(1), 1, about(1)])), along, about(1.5)) : unit(add(nor, [about(.45), about(.35), about(.45)]));
      const f = unit(add(face, along, -dot(face, along))), root = spike ? add(at, along, -size * .62) : add(add(at, along, -size * .5), nor, -.05);
      // 덩이 위쪽은 하늘이 열리고 밑과 윗덩이 그늘은 어둡다
      const over = pads.slice(i + 1).reduce((m, [y2, , R2]) => Math.max(m, clamp(R2 / R) * clamp(1 - (y2 - y) / .9)), 0);
      sprays.push({ at: root, along, face: f, size, sky: clamp((.30 + .70 * clamp(v * .62 + .46)) * (1 - .34 * over * clamp(1 - s))), open: unit([nor[0], nor[1] + .35, nor[2]]) });
    }
  });
  for (const c of chains) for (const p of c) p[4] = .45;
  return { chains, sprays, lit: true };
}

// ───────── 적송 (KO-OP scripts/pack-street-trees.mjs 의 redPine 을 고쳐 씀) ─────────
// 휘어 오르는 맨줄기, 올랐다가 눕는 굵은 가지, 그 끝에 납작하고 둥근 잎 구름. low 첫 가지 높이, limbs 가지 수, spread 폭
function redPine({ seed, high: HIGH, low = .52, limbs: LIMBS = 11, spread = 1, lean = 1, r0 = .175 }) {
  const chance = rng(seed), about = r => (chance() - .5) * 2 * r, chains = [], sprays = [], f1 = chance() * 6, f2 = chance() * 6;
  const bx = t => .045 * Math.sin(t * 4.4 + f1) + .02 * Math.sin(t * 9 + 1 + f2), bz = t => .03 * Math.sin(t * 5.6 + .6 + f2);
  const trunkAt = t => [HIGH * lean * (bx(t) - bx(0)), t * HIGH * .93, HIGH * lean * (bz(t) - bz(0))], trunkR = t => mix(r0, .05, t ** .85);
  chains.push(Array.from({ length: 48 }, (_, i) => [...trunkAt(i / 47), trunkR(i / 47)]));
  function pad(limb, from, wide, r) {
    const tip = limb[limb.length - 1], heading = Math.atan2(tip[2] - limb[from][2], tip[0] - limb[from][0]), twigs = Math.round(5 + wide * 3.4);
    for (let k = 0; k < twigs; k++) {
      const t = k / (twigs - 1), root = limb[Math.round(mix(from, limb.length - 1, t))], side = k % 2 ? 1 : -1, trn = heading + side * mix(1.35, .25, t) + about(.25), L = wide * mix(.95, .6, t) * (.8 + chance() * .35), pts = [];
      for (let i = 0; i <= 4; i++) { const s = i / 4, a = trn - side * s * .35 + about(.08); pts.push([root[0] + Math.cos(a) * L * s, root[1] + L * (.1 * s + .16 * s * s) + about(.015), root[2] + Math.sin(a) * L * s, mix(Math.min(.0118, r * .34), .0045, s)]); }
      chains.push(pts);
      const steps = Math.max(2, Math.round(L / .27));
      for (let i = 1; i <= steps; i++) {
        const s = i / steps, p = pts[Math.round(s * 4)], a = trn - side * s * .35 + (i === steps ? about(.3) : (i % 2 ? 1 : -1) * (.75 + chance() * .4));
        for (let j = 0; j < 2; j++) { const b = a + (j ? about(.9) : 0), rise = j ? .55 + chance() * .5 : .12 + chance() * .2, along = unit([Math.cos(b), rise, Math.sin(b)]); sprays.push({ at: [p[0], p[1] - (j ? .02 : .05), p[2]], along, face: faceOf(along, j ? 1.1 + about(.5) : about(.6)), size: .62 + chance() * .20 }); }
      }
    }
  }
  for (let i = 0; i < LIMBS; i++) {
    const t = i / (LIMBS - 1), s = mix(low, .985, t ** .9), base = trunkAt(s), a0 = i * 2.4 + f1 + about(.3), reach = spread * mix(3.1, 1.15, t ** 1.2) * (.80 + chance() * .4), pts = [], bow = mix(.1, .42, t), kink = about(.55), r = Math.min(trunkR(s) * .62, mix(.062, .03, t) * Math.sqrt(spread));
    for (let k = 0; k <= 11; k++) { const u = k / 11, a = a0 + kink * Math.sin(u * 5) * .6 + (k ? about(.05) : 0); pts.push([base[0] + Math.cos(a) * reach * u, base[1] + reach * (bow * Math.sin(u * 2.1) + .05 * Math.sin(u * 8 + i) * (k ? 1 : 0)), base[2] + Math.sin(a) * reach * u, mix(r, .009, u)]); }
    chains.push(pts); pad(pts, reach > 2 ? 6 : 4, mix(1.15, .8, t) * (.85 + chance() * .3), r);
    if (reach > 1.9) { const from = pts[4], sd = i % 2 ? 1 : -1, fork = Array.from({ length: 7 }, (_, k) => { const u = k / 6, a = a0 + sd * (.75 + .25 * u); return [from[0] + Math.cos(a) * 1.25 * u, from[1] + .3 * u + .12 * u * u, from[2] + Math.sin(a) * 1.25 * u, mix(r * .6, .008, u)]; }); chains.push(fork); pad(fork, 3, .8, r * .7); }
  }
  for (let i = 0; i < 4 + LIMBS / 6; i++) { const s = low * mix(.50, .95, i / 4 - Math.floor(i / 4) + chance() * .12), a = i * 2.2 + f2, L = .3 + chance() * .5, p = trunkAt(s); chains.push([0, .5, 1].map(u => [p[0] + Math.cos(a) * L * u, p[1] + L * (.25 * u - .1 * u * u), p[2] + Math.sin(a) * L * u, mix(.022, .009, u)])); }
  return { chains, sprays };
}

// ───────── KO-OP 뼈대 읽기 ─────────
const koop = (() => {
  if (!KOOP) throw Error('koreaworld-rpg 폴더를 주세요');
  const b = fs.readFileSync(path.join(KOOP, 'public/models/street-trees.bin')), n = b.readUInt32LE(0), heads = JSON.parse(b.subarray(4, 4 + n)), v = b.subarray(4 + n);
  return name => {
    const h = heads.find(q => q.name === name), chains = [], sprays = []; let at = h.woodAt;
    for (let c = 0; c < h.chains; c++) { const m = v.readUInt16LE(h.lengthsAt + c * 2), pts = []; for (let i = 0; i < m; i++, at += 10) pts.push([v.readInt16LE(at) / 1200, v.readInt16LE(at + 2) / 1200, v.readInt16LE(at + 4) / 1200, v.readUInt16LE(at + 6) / 1e5]); if (m > 1) chains.push(pts); }
    for (let s = 0; s < h.sprays; s++) { const o = h.spraysAt + s * 22, d = i => v.readInt8(o + i) / 127; sprays.push({ at: [0, 2, 4].map(k => v.readInt16LE(o + k) / 1200), along: unit([d(6), d(7), d(8)]), face: unit([d(9), d(10), d(11)]), size: v.readUInt8(o + 15) / 150 }); }
    return { chains, sprays };
  };
})();
// 뼈대 하나를 다르게: 굵은 가지마다 줄기 둘레로 다른 각도만큼 돌리고 조금 눕히거나 세운다
function vary(t, seed, k = 1) {
  const chance = rng(seed), H = Math.max(...t.chains[0].map(p => p[1])), twist = (chance() - .5) * 1.6 * k, squash = 1 + (chance() - .5) * .16 * k;
  const w = [chance() * 6, chance() * 6], move = p => { const s = p[1] / H, a = twist * s * 2 + .35 * k * Math.sin(s * 5 + w[0]), c = Math.cos(a), q = Math.sin(a), b = .05 * k * s * s * H; return [p[0] * c - p[2] * q + b * Math.sin(w[1]), p[1] * squash, p[0] * q + p[2] * c + b * Math.cos(w[1]), ...p.slice(3)]; };
  const spin = (v, y) => { const e = .01, a = move([0, y, 0]), b = move([v[0] * e, y + v[1] * e, v[2] * e]); return unit(sub(b, a).slice(0, 3)); };
  return { chains: t.chains.map(c => c.map(move)), sprays: t.sprays.map(s => ({ ...s, at: move(s.at).slice(0, 3), along: spin(s.along, s.at[1]), face: spin(s.face, s.at[1]) })) };
}

// 잔가지에서 또 갈라진 잔가지: 카드 하나가 큰 잎 한 장처럼 뭉쳐 보이지 않게 작은 카드로 나눠 퍼뜨린다.
// 여기서는 그늘을 재는 데만 쓰고 저장하지 않는다. tree-grow.js 가 같은 규칙(첫 줄의 k: 몇 갈래, 크기)으로 다시 나눈다
function split(t, seed, times, size) {
  const chance = rng(seed), out = [];
  for (const s of t.sprays) {
    out.push({ ...s, size: s.size * size });
    for (let k = 1; k < times + (chance() < times % 1 ? 1 : 0); k++) {
      const x = unit(cross(Math.abs(s.along[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s.along)), y = cross(s.along, x), a = k * 2.4 + chance() * 1.6, q = .55 + chance() * .55, o = x.map((v, i) => v * Math.cos(a) + y[i] * Math.sin(a));
      const along = unit(s.along.map((v, i) => v * Math.cos(q) + o[i] * Math.sin(q) + (i === 1 ? .10 : 0))), at = add(s.at, s.along, s.size * (.10 + .46 * chance()));
      out.push({ child: true, at, along, face: faceOf(along, (chance() - .5) * 2.4), size: s.size * size * (.78 + .34 * chance()) });
    }
  }
  return { chains: t.chains, sprays: out };
}

// ───────── 하늘 열림: 잔가지가 채운 칸을 여러 쪽으로 지나가며 잰다 ─────────
function shade(t, leafy) {
  const C = .4, g = new Map(), key = (x, y, z) => (Math.floor(x / C) + 512) * 1048576 + (Math.floor(y / C) + 64) * 1024 + Math.floor(z / C) + 512;
  for (const s of t.sprays) for (let i = 0; i < 6; i++) { const u = (i + .5) / 6, w = ((i * .618) % 1 - .5) * .7, x = cross(s.along, s.face), p = add(add(s.at, s.along, s.size * u), x, s.size * w), k = key(...p); g.set(k, (g.get(k) || 0) + s.size * s.size * leafy / 6); }
  const N = 40, D = Array.from({ length: N }, (_, i) => { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const look = (p, self) => { const b = [0, 0, 0]; let sky = 0, all = 0; for (const d of D) { let tau = 0; for (let s = self; s < 7; s += C) tau += g.get(key(p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s)) || 0; const T = Math.exp(-tau / (C * C) * .50), w = Math.max(0, d[1] + .45); sky += T * w; all += w; for (let k = 0; k < 3; k++) b[k] += T * d[k]; } b[1] += .25; return [sky / all, unit(b)]; };
  for (const s of t.sprays) { const [sky, open] = look(add(s.at, s.along, s.size * .55), .5); s.sky = sky; s.open = open; }
  let hi = 0; const a = t.sprays.map(s => s.sky).sort((p, q) => p - q); hi = a[Math.floor(a.length * .96)] || 1; for (const s of t.sprays) s.sky = clamp(s.sky / hi);
  for (const c of t.chains) for (const p of c) p[4] = clamp(look(p, .3)[0] / hi);
}
// 곧은 데 놓인 점은 뺀다
function thinChain(c, slack) {
  const keep = c.map((_, i) => i === 0 || i === c.length - 1), st = [[0, c.length - 1]];
  while (st.length) { const [a, b] = st.pop(), p = c[a], q = c[b], d = sub(q, p), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9; let w = slack, at = -1; for (let i = a + 1; i < b; i++) { const o = c[i], t = clamp(((o[0] - p[0]) * d[0] + (o[1] - p[1]) * d[1] + (o[2] - p[2]) * d[2]) / L), e = Math.hypot(o[0] - p[0] - t * d[0], o[1] - p[1] - t * d[1], o[2] - p[2] - t * d[2]) + Math.abs(o[3] - p[3] - t * d[3]) * 2; if (e > w) { w = e; at = i; } } if (at > 0) { keep[at] = true; st.push([a, at], [at, b]); } }
  return c.filter((_, i) => keep[i]);
}

// ───────── 종 ─────────
const D = Math.PI / 180;
const zelk = seed => ({ seed, high: 12.4, bole: 2.3, r: .20, base: .24, points: 1250, up: .16, limbs: ring(6, 1.8, 2.3, 46 * D, 66 * D, 2.6, 3.4), env: dome(5.5, .24, .66, .34, seed, .13, 2.1), spray: { size: .86, gap: .40, flat: .55 }, kill: .44 });
const maple = seed => ({ seed, high: 6.4, bole: 1.1, r: .115, base: .20, points: 800, up: .04, rise: .55, limbs: ring(6, .8, 1.2, 32 * D, 62 * D, 1.5, 2.1), env: dome(3.0, .20, .55, .55, seed, .14, 2.2), spray: { size: .62, gap: .32, flat: .85, up: .04 }, kill: .34, step: .19, reach: 1.9 });
const oak = seed => ({ seed, high: 11.2, bole: 2.3, r: .19, base: .22, points: 1080, up: .08, limbs: ring(8, 2.0, 5.2, 22 * D, 58 * D, 2.6, 1.9), leader: .52, env: dome(4.5, .22, .58, .50, seed, .18, 2.0), spray: { size: .90, gap: .42, flat: .45 }, kill: .46, holes: 13 });
// 칠엽수: 곧은 줄기에 아래가 넓은 원뿔 꼴, 굵은 가지. 배롱나무: 밑동에서 여러 줄기가 벌어지는 부채꼴
const buck = seed => ({ seed, high: 8.0, bole: 1.7, r: .125, base: .19, points: 520, up: .10, limbs: ring(9, 1.6, 6.0, 16 * D, 52 * D, 1.9, .8), leader: .88, env: dome(2.35, .17, .30, .80, seed, .10, 1.25), spray: { size: .98, gap: .56, flat: .72, up: .10 }, kill: .46, step: .22, holes: 7, tip: .0062 });
const crape = seed => ({ seed, high: 4.0, bole: .34, r: .082, base: .36, points: 560, up: .16, rise: .35, wobble: 2.2, limbs: ring(5, .12, .34, 58 * D, 80 * D, 1.7, 2.1), env: dome(1.85, .34, .66, .42, seed, .16, 2.1), spray: { size: .60, gap: .30, flat: .30, up: .30, tips: 2 }, kill: .27, step: .15, reach: 1.5, holes: 8 });
const oakF = seed => ({ seed, high: 13.6, bole: 6.2, r: .135, base: .42, points: 640, up: .20, wobble: 1.6, limbs: ring(7, 5.4, 9.6, 34 * D, 62 * D, 1.5, 1.2), leader: .78, env: dome(2.7, .42, .76, .42, seed, .22, 1.8), spray: { size: .92, gap: .44, flat: .45 }, kill: .46, holes: 8 });
const TREES = [
  // 이름, 종, 꼴(0 가로수와 정원, 1 숲), 만들기, 잎 밀도
  ['zelk-a', 'zelkova', 0, () => koop('zelk')], ['zelk-b', 'zelkova', 0, () => broad(zelk(5))], ['zelk-c', 'zelkova', 0, () => broad({ ...zelk(14), high: 11.6, env: dome(5.9, .24, .62, .42, 14, .15, 2) })],
  ['cherry-a', 'cherry', 0, () => sakura({ seed: 5, high: 6.8, bole: 1.6, r: .185, wide: 4.5, limbs: 4, clouds: 62, gap: 1.12 })], ['cherry-b', 'cherry', 0, () => sakura({ seed: 12, high: 7.4, bole: 1.8, r: .20, wide: 4.9, limbs: 5, clouds: 70, gap: 1.14 })], ['cherry-c', 'cherry', 0, () => sakura({ seed: 27, high: 6.1, bole: 1.4, r: .165, wide: 4.2, limbs: 3, clouds: 54, gap: 1.10 })],
  ['ginkgo-a', 'ginkgo', 0, () => koop('gink')], ['ginkgo-b', 'ginkgo', 0, () => vary(koop('gink'), 4)],
  ['maple-a', 'maple', 0, () => broad(maple(2))], ['maple-b', 'maple', 0, () => broad({ ...maple(9), high: 5.8 })],
  ['oak-a', 'oak', 0, () => broad(oak(6))], ['oak-b', 'oak', 0, () => broad({ ...oak(12), high: 12 })],
  ['oak-f1', 'oak', 1, () => broad(oakF(3))], ['oak-f2', 'oak', 1, () => broad({ ...oakF(7), high: 12.4, bole: 5.2, env: dome(3.1, .38, .72, .45, 7, .24, 1.8), base: .38 })],
  ['magnolia-a', 'magnolia', 0, () => broad({ seed: 4, high: 7.4, bole: 1.0, r: .12, base: .16, points: 640, up: .22, limbs: ring(9, .9, 4.2, 30 * D, 58 * D, 1.5, 1.0), leader: .66, env: dome(2.5, .15, .44, .62, 4, .10, 1.7), spray: { size: .80, gap: .40, flat: .35, up: .3 }, kill: .40, step: .21 })],
  ['plane-a', 'plane', 0, () => koop('plan')],
  ['willow-a', 'willow', 0, () => willow({ seed: 5, high: 9.6, bole: 2.4, r: .21, base: .38, points: 520, up: .14, limbs: ring(6, 1.9, 2.5, 42 * D, 64 * D, 2.4, 3.0), env: dome(3.9, .38, .70, .50, 5, .10, 2), spray: { size: .8, gap: .42 }, kill: .5, clear: .9, long: [2.2, 6.2], thin: 1 })],
  ['pine-a', 'pine', 0, () => redPine({ seed: 5, high: 10.6 })], ['pine-b', 'pine', 0, () => redPine({ seed: 23, high: 9.4, low: .42, limbs: 13, spread: 1.12, lean: 1.5 })], ['pine-c', 'pine', 0, () => redPine({ seed: 31, high: 11.6, low: .50, limbs: 13, spread: 1.0, lean: 1.1 })],
  ['pine-f1', 'pine', 1, () => redPine({ seed: 42, high: 14.2, low: .64, limbs: 11, spread: .86, lean: .9, r0: .165 })], ['pine-f2', 'pine', 1, () => redPine({ seed: 57, high: 13.0, low: .60, limbs: 10, spread: .92, lean: 1.3, r0: .155 })],
  ['fir-a', 'fir', 0, () => conifer({ seed: 3, high: 13.5, r: .17, first: .10, whorl: .56, per: 5, wide: 2.75, shape: .82, el: [-6 * D, 34 * D], sag: .10, lift: .12, gap: .46, pair: 1, size: .80, roll: .55 })], ['fir-b', 'fir', 0, () => conifer({ seed: 9, high: 12.0, r: .15, first: .13, whorl: .56, per: 5, wide: 2.9, shape: .92, el: [-2 * D, 38 * D], sag: .12, lift: .14, gap: .40, pair: 1, size: .78, roll: .6 })],
  ['meta-a', 'metasequoia', 0, () => conifer({ seed: 6, high: 17, r: .23, first: .13, whorl: .42, per: 4, wide: 2.55, shape: .72, el: [14 * D, 52 * D], sag: .02, lift: .10, gap: .46, pair: 1, size: .86, roll: 1.4, hang: -.10 })],
  ['plane-b', 'plane', 0, () => vary(koop('plan'), 11, 1.1)],
  ['buckeye-a', 'buckeye', 0, () => broad(buck(4))], ['buckeye-b', 'buckeye', 0, () => broad({ ...buck(13), high: 6.8, env: dome(2.2, .19, .34, .82, 13, .12, 1.35) })],
  ['crape-a', 'crape', 0, () => broad(crape(6))], ['crape-b', 'crape', 0, () => broad({ ...crape(15), high: 3.5, env: dome(1.75, .32, .62, .46, 15, .18, 2) })],
  ['juniper-a', 'juniper', 0, () => topiary({ seed: 3, high: 3.0, r: .062, pads: [[.66, .13, .74, .30], [1.20, .17, .67, .28], [1.72, .15, .57, .27], [2.20, .11, .46, .26], [2.66, 0, .35, .27]] })],
  ['juniper-b', 'juniper', 0, () => topiary({ seed: 8, high: 2.8, r: .066, pads: [[.74, .17, .80, .33], [1.36, .20, .68, .31], [1.92, .13, .54, .29], [2.44, 0, .40, .30]] })],
];
const TALL = new Set(['willow', 'buckeye', 'crape', 'juniper', 'cherry']);// 다 키운 잎의 꼭대기를 키로 적는 종: 늘어지거나 누운 잔가지가 꼭대기라 먼 그림판의 윗부분이 잘렸다
const SPLIT = { zelkova: [2.0, .80], cherry: [1.7, .92], maple: [1.8, .84], ginkgo: [2.0, .80], oak: [2.2, .82], magnolia: [2.2, .84], plane: [2.0, .82], pine: [1.25, .92], metasequoia: [1, .95], fir: [1, 1], willow: [1, 1], buckeye: [1.7, .84], crape: [2.0, .84], juniper: [1, 1] };
const LEAFY = { pine: .75, fir: .8, metasequoia: .55, ginkgo: .55, willow: .5, oak: .85, plane: .85, maple: .8, buckeye: .85, crape: .7 };

// ───────── 묶기: 같은 종류의 값끼리 모아 압축이 잘 되게 ─────────
const heads = [], S = { len: [], x: [], y: [], z: [], r: [], s: [], px: [], py: [], pz: [], al: [], fa: [], op: [], sz: [], sk: [] };
const u16 = (a, v) => a.push(v & 65535), zig = v => v << 1 ^ v >> 31, oct = d => { const s = Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]); let x = d[0] / s, z = d[2] / s; if (d[1] < 0) [x, z] = [(1 - Math.abs(z)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (z < 0 ? -1 : 1)]; return [Math.round((x * .5 + .5) * 255), Math.round((z * .5 + .5) * 255)]; };
// 방향과 하늘 열림은 눈금을 성기게 한다(3도 안팎). 눈에 띄지 않고 파일이 7분의 1쯤 준다
const snap = (v, k) => Math.min(255, Math.round(v / k) * k);
const rcode = r => clamp(Math.round(34 * Math.log2(r / .002)), 0, 255), Q = 125; // 8 mm 눈금
for (const [name, sp, form, make] of TREES) {
  const raw = make(), t = split(raw, 77 + heads.length, ...SPLIT[sp]); if (!raw.lit) shade(t, LEAFY[sp] || .7);// 다듬은 향나무는 덩이가 작아 하늘 열림을 직접 적는다
  const all = t.sprays.length; t.sprays = t.sprays.filter(s => !s.child);
  t.chains = t.chains.map(c => thinChain(c, c[0][3] > .05 ? .012 : .018)).sort((a, b) => 0);
  let high = 0, wide = 0, sum = 0, cy = 0; const top = [];
  for (const s of t.sprays) { const e = add(s.at, s.along, s.size * .85); high = Math.max(high, e[1]); wide = Math.max(wide, Math.hypot(e[0], e[2])); cy += e[1]; sum++; top.push(Math.hypot(e[0], e[2])); }
  cy /= sum; top.sort((a, b) => a - b); const lo = t.sprays.map(s => s.at[1]).sort((a, b) => a - b)[Math.floor(sum * .03)];
  heads.push({ n: name, sp, f: form, h: +high.toFixed(2), w: +top[Math.floor(sum * .94)].toFixed(2), cy: +cy.toFixed(2), lo: +lo.toFixed(2), c: t.chains.length, s: sum, k: SPLIT[sp] });
  for (const c of t.chains) { S.len.push(c.length); let b = [0, 0, 0], r0 = 0, s0 = 0; for (const p of c) { const q = [0, 1, 2].map(k => Math.round(p[k] * Q)); u16(S.x, zig(q[0] - b[0])); u16(S.y, zig(q[1] - b[1])); u16(S.z, zig(q[2] - b[2])); b = q; const r = rcode(p[3]), s = Math.round(p[4] * 63); S.r.push(r - r0 & 255); S.s.push(s - s0 & 255); r0 = r; s0 = s; } }
  let b = [0, 0, 0]; for (const s of t.sprays) { const q = s.at.map(v => Math.round(v * Q)); u16(S.px, zig(q[0] - b[0])); u16(S.py, zig(q[1] - b[1])); u16(S.pz, zig(q[2] - b[2])); b = q; S.al.push(...oct(s.along).map(v => snap(v, 3))); const f0 = faceOf(s.along, 0), a = Math.atan2(dot(cross(f0, s.face), s.along), dot(f0, s.face)); S.fa.push(Math.round((a / TAU + 1) * 64) * 4 & 255); S.op.push(...oct(s.open).map(v => snap(v, 8))); S.sz.push(snap(clamp(s.size * 150, 0, 255), 3)); S.sk.push(snap(s.sky * 255, 4)); }
  console.log(name.padEnd(11), sp.padEnd(12), 'h', high.toFixed(1), 'w', heads.at(-1).w, 'cy', cy.toFixed(1), 'lo', lo.toFixed(1), 'chains', t.chains.length, 'pts', t.chains.flat().length, 'sprays', sum, 'cards', all, 'sky', (t.sprays.reduce((a, s) => a + s.sky, 0) / sum).toFixed(2));
}
// 16비트 값은 아래 바이트와 위 바이트를 따로 모은다
const cut = a => Buffer.concat([Buffer.from(a.map(v => v & 255)), Buffer.from(a.map(v => v >> 8))]), pair = a => Buffer.concat([Buffer.from(a.filter((_, i) => i % 2 === 0)), Buffer.from(a.filter((_, i) => i % 2))]);
const parts = [cut(S.len), cut(S.x), cut(S.y), cut(S.z), Buffer.from(S.r), Buffer.from(S.s), cut(S.px), cut(S.py), cut(S.pz), pair(S.al), Buffer.from(S.fa), pair(S.op), Buffer.from(S.sz), Buffer.from(S.sk)];
const pack = () => { const J = Buffer.from(JSON.stringify({ v: 1, by: 'KO-OP (yj-yu/koreaworld-rpg), bikenyc, gwanak-rpg. CC-BY-SA-4.0', q: Q, chains: S.len.length, points: S.r.length, sprays: S.sz.length, trees: heads })), n = Buffer.alloc(4); n.writeUInt32LE(J.length); return Buffer.concat([n, J, ...parts]); };
globalThis.self = globalThis; createRequire(import.meta.url)('../../tree-grow.js');
{ const b = pack(), had = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }); const j = self.TreeGrow.jobs, h = await j.open(''), B = j.build([0, 1], h.map(() => false)); globalThis.fetch = had; heads.forEach((t, i) => { if (TALL.has(t.sp)) t.h = Math.ceil(B.ext[i][1] * 100 + 2) / 100; }); }
const raw = pack(), gz = gzipSync(raw, { level: 9 });
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'trees.bin.gz'), gz);
console.log('trees.bin.gz', raw.length, '→', gz.length);

#!/usr/bin/env python3
"""잔가지 그림(trees/sprays.webp, sprays-s.webp)을 만든다. trees.js 가 읽는다.

낱잎 사진(ambientCG LeafSet, CC0)을 잔가지에 실제 크기로 하나씩 붙여 입체로 놓고 앞에서 본 모습을 찍는다.
은행잎, 단풍잎, 꽃잎, 바늘잎, 겨울 가지는 여기서 그린다. 칸마다 네 가지를 적는다:
  밝기(0.30 아래는 가지, 위는 잎), 덮음(알파), 잎 하나하나의 기울기 x, y
색은 넣지 않는다. 종과 철의 색은 게임이 입힌다.

사용: python3 tools/trees/sprays.py <LeafSet 폴더들이 있는 곳> [출력 폴더] [--sheet 미리보기.jpg]
받을 것: LeafSet001 003 010 013 014 016 022 024 (1K-PNG)
"""
import sys, os, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

args = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = args[0]
OUT = args[1] if len(args) > 1 else os.path.join(os.path.dirname(__file__), '../../trees')
SHEET = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
if SHEET in args: args.remove(SHEET)
S = 1152            # 그리는 크기. 셋으로 나눠 384 로 줄인다
CELL, SMALL = 384, 192
TWIG_TOP = .24      # 이 밝기 아래는 가지


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


class Cell:
    """x -0.5..0.5, y 0..1(밑동이 0), z 는 보는 쪽"""

    def __init__(self, seed):
        self.r = np.random.default_rng(seed)
        self.z = np.full((S, S), -9., np.float32)
        self.l = np.zeros((S, S), np.float32)
        self.n = np.zeros((S, S, 2), np.float32)

    def put(self, p, l, n):
        """점 구름을 깊이 비교로 찍는다"""
        ix = ((p[:, 0] + .5) * S).astype(int)
        iy = ((1 - p[:, 1]) * S).astype(int)
        ok = (ix >= 0) & (iy >= 0) & (ix < S) & (iy < S)
        ix, iy, z, l, n = ix[ok], iy[ok], p[ok, 2], l[ok], n[ok]
        o = np.argsort(z, kind='stable')
        ix, iy, z, l, n = ix[o], iy[o], z[o], l[o], n[o]
        k = z > self.z[iy, ix]
        ix, iy = ix[k], iy[k]
        self.z[iy, ix] = z[k]
        self.l[iy, ix] = l[k]
        self.n[iy, ix] = n[k]

    def tube(self, pts, r0, r1, shade=.62, knots=0, green=0.):
        """가지: 점을 잇는 굵은 선. green 이면 잎 밝기로 적는다(잎 달린 햇가지)"""
        pts = np.asarray(pts, float)
        d = np.diff(pts, axis=0)
        L = np.linalg.norm(d, axis=1)
        n = max(2, int(L.sum() * S * 1.5))
        t = np.concatenate([[0], np.cumsum(L)]) / max(L.sum(), 1e-6)
        s = np.linspace(0, 1, n)
        c = np.stack([np.interp(s, t, pts[:, k]) for k in range(3)], 1)
        g = unit(np.gradient(c, axis=0)[:, :2])
        side = np.stack([-g[:, 1], g[:, 0]], 1)
        rad = r0 + (r1 - r0) * s ** .8
        if knots:
            rad = rad * (1 + .5 * np.maximum(0, np.sin(s * knots * math.pi)) ** 14)
        w = max(3, int(max(r0, r1) * S * 3) | 1)
        for u in np.linspace(-1, 1, w):
            q = c.copy()
            q[:, :2] += side * (rad * u)[:, None]
            q[:, 2] += rad * math.sqrt(max(0, 1 - u * u))
            light = np.full(n, (shade * (.72 + .28 * math.sqrt(max(0, 1 - u * u)))) * TWIG_TOP / .72)
            light *= 1 + .12 * np.sin(np.arange(n) * .07 + self.r.random() * 6)
            light = np.minimum(light, TWIG_TOP * .98)
            self.put(q, light / TWIG_TOP * green if green else light, side * u * .8)

    def needles(self, base, dirs, length, width, shade, tipshade, curve=0.):
        """바늘잎 여럿을 한꺼번에. base, dirs: n x 3"""
        n = len(base)
        m = max(6, int(np.max(length) * S * 1.3))
        t = np.linspace(0, 1, m)
        up = np.array([0, 0, 1.])
        d = unit(dirs)
        bend = np.cross(d, self.r.normal(size=(n, 3)))
        p = base[:, None] + (d[:, None] * t[None, :, None] + bend[:, None] * (t ** 2)[None, :, None] * curve) * length[:, None, None]
        side = unit(np.cross(d, up) + 1e-6)
        nor = unit(np.cross(side, d))
        nor *= np.sign(nor[:, 2:3] + 1e-9)
        ks = [0] if width * S < 1.2 else np.linspace(-1, 1, max(2, int(width * S)))
        for u in ks:
            q = p + side[:, None] * (width * .5 * u * (1 - .55 * t ** 3))[None, :, None]
            q[..., 2] += .004 * (1 - abs(u))
            l = (shade[:, None] * (1 - t[None]) + tipshade[:, None] * t[None]) * (1 - .12 * u)
            nn = np.repeat((nor[:, None, :2] + side[:, None, :2] * u * .35), m, 1)
            self.put(q.reshape(-1, 3), l.reshape(-1), nn.reshape(-1, 2))

    def leaf(self, tex, at, along, face, size, droop=0., fold=.25, light=1., twist=0.):
        """잎 한 장: 밑동 at 에서 along 으로, 보는 면 face"""
        lum, alpha, bx = tex
        h, w = lum.shape
        k = size * S / h * 1.6
        nv, nu = max(8, int(h * k)), max(6, int(w * k))
        v = (np.arange(nv) + .5) / nv
        u = (np.arange(nu) + .5) / nu
        iv = np.minimum(h - 1, ((1 - v) * h).astype(int))
        iu = np.minimum(w - 1, (u * w).astype(int))
        a = alpha[np.ix_(iv, iu)] > .5
        L = lum[np.ix_(iv, iu)]
        d0 = unit(along)
        f0 = np.asarray(face, float)
        f0 = unit(f0 - d0 * np.dot(f0, d0))
        ang = -droop * v
        d = d0[None] * np.cos(ang)[:, None] + f0[None] * np.sin(ang)[:, None]
        f = f0[None] * np.cos(ang)[:, None] - d0[None] * np.sin(ang)[:, None]
        c = np.asarray(at)[None] + np.cumsum(d, 0) * (size / nv)
        b = np.cross(d, f)
        if twist:
            q = twist * v
            b, f = b * np.cos(q)[:, None] + f * np.sin(q)[:, None], f * np.cos(q)[:, None] - b * np.sin(q)[:, None]
        x = (u - bx) * size * w / h
        s = np.sign(x)
        p = c[:, None] + b[:, None] * (x * math.cos(fold))[None, :, None] + f[:, None] * (np.abs(x) * math.sin(fold))[None, :, None]
        nn = f[:, None] * math.cos(fold) - b[:, None] * (s * math.sin(fold))[None, :, None]
        flip = np.where(nn[..., 2] < 0, -1, 1)
        back = np.where(nn[..., 2] < 0, 1.10, 1.)   # 잎 뒷면은 조금 희다
        nn = nn * flip[..., None]
        self.put(p[a], (np.clip(L * light * back, .02, 1.6))[a], nn[a][:, :2])

    def done(self, ao=.5, reach=.05):
        """겹친 잎 사이 그늘을 얹고 줄인다 → 밝기, 덮음, nx, ny (0..1)"""
        a = self.z > -8
        leaf = a & (self.l > TWIG_TOP)
        zz = np.where(a, self.z, np.nan)
        lo = np.nanmin(zz) if a.any() else 0
        zf = np.where(a, self.z, lo)
        near = ndi.maximum_filter(zf[::4, ::4], size=int(reach * S / 4) | 1)
        near = ndi.gaussian_filter(near, reach * S / 8)
        near = np.kron(near, np.ones((4, 4)))[:S, :S]
        gap = np.clip((near - zf) / .16, 0, 1)
        l = self.l.copy()
        l[leaf] *= (1 - ao * gap[leaf])
        k = S // CELL
        box = lambda q: q.reshape(CELL, k, CELL, k, *q.shape[2:]).mean((1, 3))
        cov = box(a.astype(float))
        # 잎은 0.30..1, 가지는 0..0.24
        enc = np.where(leaf, .30 + .70 * np.clip(l / 1.45, 0, 1), np.clip(l, 0, TWIG_TOP))
        enc = box(enc * a) / np.maximum(cov, 1e-6)
        nn = box(self.n * a[..., None]) / np.maximum(cov, 1e-6)[..., None]
        for q in (enc, nn[..., 0], nn[..., 1]):
            m = cov > .02
            mean = (q * cov)[m].sum() / max(cov[m].sum(), 1e-6)
            # 빈 곳은 가까운 잎 색으로 채워 작은 밉에서 가장자리가 검어지지 않게
            idx = ndi.distance_transform_edt(~m, return_distances=True, return_indices=True)
            q[:] = np.where(m, q, q[idx[1][0], idx[1][1]] * np.exp(-idx[0] / 12) + mean * (1 - np.exp(-idx[0] / 12)))
        return np.stack([enc, cov, nn[..., 0] * .5 + .5, nn[..., 1] * .5 + .5], -1)


# ───────── 낱잎 ─────────
def sheet(name, keep=None):
    """사진 한 장에서 낱잎을 오려 낸다. 밝기는 잎 가운데 값을 0.8 로"""
    c = np.asarray(Image.open(f'{SRC}/{name}/{name}_1K-PNG_Color.png').convert('RGB')).astype(float) / 255
    o = np.asarray(Image.open(f'{SRC}/{name}/{name}_1K-PNG_Opacity.png').convert('L')).astype(float) / 255
    lab, n = ndi.label(o > .5)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = lab[sl] == i + 1
        if m.sum() < 6000:
            continue
        lin = c[sl] ** 2.2 @ np.array([.25, .65, .10])
        a = (o[sl] * m)
        med = np.median(lin[a > .9])
        lum = np.clip(.8 * (lin / med) ** .62, .25, 1.5)
        row = a[-max(3, a.shape[0] // 40):].sum(0)
        bx = (row * np.arange(len(row))).sum() / max(row.sum(), 1e-6) / len(row)
        out.append((lum, a, bx))
    out = [out[i] for i in keep] if keep else out
    assert out, name
    return out


def palmate(seed, lobes=((0, 1.), (36, .93), (72, .72), (112, .40)), n=300):
    """단풍잎: 뾰족한 갈래 일곱"""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:n, 0:n] / n
    x = x - .5
    y = 1 - y
    by = .30
    a, lum = np.zeros((n, n)), np.full((n, n), .78)
    vein = np.zeros((n, n))
    for deg, ln in lobes:
        for sgn in ((1, -1) if deg else (1,)):
            q = math.radians(deg * sgn + r.normal() * 3)
            L = ln * .68 * (1 + r.normal() * .04)
            u = (x * math.sin(q) + (y - by) * math.cos(q)) / L
            w = x * math.cos(q) - (y - by) * math.sin(q)
            edge = .105 * np.sin(np.pi * np.clip(u, 0, 1) ** .62) ** .85 * (1 + .10 * np.sin(u * 46))
            a = np.maximum(a, ((np.abs(w) < edge) & (u > 0) & (u < 1)).astype(float))
            vein = np.maximum(vein, np.exp(-(w / .006) ** 2) * (u > 0) * (u < .92))
    a = np.maximum(a, ((x ** 2 + (y - by) ** 2) < .07 ** 2).astype(float))
    a = np.maximum(a, ((np.abs(x) < .010) & (y < by)).astype(float))
    lum = lum + .30 * vein + r.normal(size=(n, n)) * .02
    return lum, a, .5


def fan(seed, n=300):
    """은행잎: 부채꼴, 가운데가 갈라짐"""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:n, 0:n] / n
    x = x - .5
    y = 1 - y
    by = .34
    q = np.arctan2(x, y - by)
    d = np.hypot(x, y - by)
    half = math.radians(66 + r.normal() * 5)
    rim = .56 * (1 + .05 * np.sin(q * 9 + seed) + .03 * np.sin(q * 23 + seed * 2)) * (1 - .22 * (np.abs(q) / half) ** 3)
    notch = r.uniform(.16, .42) * np.exp(-((q - r.normal() * .05) / .07) ** 2)
    a = ((np.abs(q) < half) & (d < rim * (1 - notch))).astype(float)
    a = np.maximum(a, ((np.abs(x) < .010) & (y < by + .02)).astype(float))
    lum = .80 + .09 * np.sin(q * 70) * np.clip(d * 3, 0, 1) - .12 * (d < .1) + .08 * (d / .56)
    return lum, a, .5


def petal(seed, n=120, notch=.10, wide=.42, spoon=1.):
    y, x = np.mgrid[0:n, 0:n] / n
    x = x - .5
    y = 1 - y
    e = wide * np.sin(np.pi * np.clip(y, 0, 1) ** spoon) ** .55
    a = ((np.abs(x) < e) & (y < 1 - notch * np.exp(-(x / .05) ** 2))).astype(float)
    lum = .80 + .42 * np.clip(y * 1.6, 0, 1) - .03 * np.abs(np.sin(x * 40))
    return lum, a, .5


# ───────── 잔가지 틀 ─────────
def grow(c, sides=9, angle=(38, 62), reach=.44, wander=.05, sub=2, zig=.0, low=.10, top=.94, depth=.16, taper=.55, r0=.0062):
    """가운데 줄기와 어긋나게 난 옆가지, 그 옆가지의 잔가지. 돌려줌: [(점들, 굵기, 몇째 가지)]"""
    r, out = c.r, []

    def line(p, d, L, n, bend, z):
        pts, d = [np.array(p, float)], np.array(d, float)
        for i in range(n):
            d = d + np.array([r.normal() * wander + bend[0], r.normal() * wander + bend[1], r.normal() * wander * .6])
            d = unit(d)
            q = d * L / n
            if zig:
                q[:2] += np.array([-d[1], d[0]]) * zig * (1 if i % 2 else -1) * L / n
            pts.append(pts[-1] + q)
        return np.array(pts)
    main = line([0, 0, 0], [r.normal() * .05, 1, 0], top, 16, (0, .01), 0)
    out.append((main, r0, 0))
    for i in range(sides):
        t = low + (1 - low - .06) * (i + r.uniform(-.2, .2)) / max(1, sides - 1)
        t = min(.95, max(.05, t))
        k = t * 16
        j = int(k)
        p = main[j] + (main[min(16, j + 1)] - main[j]) * (k - j)
        s = 1 if i % 2 else -1
        q = math.radians(r.uniform(*angle)) * (1 - .25 * t)
        ln = reach / max(.55, math.sin(q)) * (1 - t) ** taper * (.72 + .42 * r.random()) * (1 if t > .16 else .78)
        ln = max(.09, ln)
        b = line(p, [s * math.sin(q), math.cos(q), r.uniform(-1, 1) * depth * 2], ln, 9, (0, .05), 0)
        out.append((b, r0 * .55, 1))
        for m in range(sub if ln > .15 else 1 if ln > .11 else 0):
            tt = .30 + .55 * (m + r.random() * .6) / max(1, sub)
            j = int(tt * 9)
            d = unit(b[min(9, j + 1)] - b[j])
            q2 = math.radians(r.uniform(35, 60)) * (1 if (m + i) % 2 else -1)
            dd = [d[0] * math.cos(q2) - d[1] * math.sin(q2), d[0] * math.sin(q2) + d[1] * math.cos(q2), r.uniform(-1, 1) * depth * 2.5]
            out.append((line(b[j], dd, ln * r.uniform(.30, .52), 6, (0, .04), 0), r0 * .36, 2))
    return fit_twigs(out)


def fit_twigs(out, wide=.425, high=.885):
    """잎까지 칸 안에 들어오게 줄인다. 밑동은 그대로"""
    a = np.concatenate([p for p, _, _ in out])
    kx, ky = min(1, wide / np.abs(a[:, 0]).max()), min(1, high / a[:, 1].max())
    return [(p * [kx, ky, 1], r, o) for p, r, o in out]


def dress(c, twigs, leaves, size, gap, start=.12, tilt=(26, 22), droop=.35, fold=.25, fork=(48, 70), petiole=.18, tipleaf=True, jitter=.22):
    """가지마다 어긋나게 잎을 단다. size, gap 은 칸 단위"""
    r, jobs = c.r, []
    for pts, rad, order in twigs:
        d = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        L = d.sum()
        t = np.concatenate([[0], np.cumsum(d)])
        s, k = L * (start if order else max(start, .10)) + gap * r.random(), int(r.random() * 2)
        while s < L or tipleaf:
            tip = s >= L
            q = min(s, L)
            p = np.array([np.interp(q, t, pts[:, j]) for j in range(3)])
            e = np.array([np.interp(min(L, q + .01), t, pts[:, j]) - np.interp(max(0, q - .01), t, pts[:, j]) for j in range(3)])
            e = unit(e)
            a = 0 if tip else math.radians(r.uniform(*fork)) * (1 if k % 2 else -1)
            along = np.array([e[0] * math.cos(a) - e[1] * math.sin(a), e[0] * math.sin(a) + e[1] * math.cos(a), e[2] + r.normal() * .22])
            along = unit(along)
            side = np.cross(along, [0, 0, 1.])
            roll, pitch = math.radians(r.normal() * tilt[0]), math.radians(r.normal() * tilt[1])
            face = np.array([0, 0, 1.]) * math.cos(roll) + side * math.sin(roll)
            along = unit(along * math.cos(pitch) + np.array([0, 0, 1.]) * math.sin(pitch))
            z = size * (1 + r.normal() * jitter) * (.75 + .35 * min(1, (L - q) / (.2 + 1e-6)) if not tip else .8)
            z = max(size * .45, z)
            jobs.append((p, along, face, z))
            k += 1
            if tip:
                break
            s += gap * r.uniform(.7, 1.3)
    r.shuffle(jobs)
    for p, along, face, z in jobs:
        q = p + along * z * petiole
        c.tube([p, q], .0014, .0011, .62, 0, .80)
        c.leaf(leaves[int(r.random() * len(leaves))], q, along, face, z, droop * r.uniform(.2, 1.6), fold * r.uniform(.4, 1.4), max(.55, 1 + r.normal() * .16), r.normal() * .25)


def wood(c, twigs, thick=1., knots=0, green=0., back=0.):
    for pts, rad, order in twigs:
        c.tube(pts - np.array([0, 0, back]), rad * thick, rad * thick * (.40 if order == 0 else .5), .62 - .06 * order, knots, green)


# ───────── 칸 ─────────
def broad(seed, sheetf, size, gap, twig={}, **kw):
    def make():
        c = Cell(seed)
        t = grow(c, **twig)
        # 잎 달린 가지는 가늘고 잎 뒤에 숨는다. 어둡고 굵으면 카드 한 장이 잎맥 있는 큰 잎 하나로 보인다
        wood(c, t, .72, 0, .62, .022)
        dress(c, t, sheetf(), size, gap, **kw)
        return c.done()
    return make


def bare(seed, thick=1., knots=0, fine=0, **twig):
    def make():
        c = Cell(seed)
        t = grow(c, **twig)
        wood(c, t, thick, knots)
        if fine:   # 더 잔 가지
            for pts, rad, order in [q for q in t if q[2]]:
                n = max(1, int(np.linalg.norm(pts[-1] - pts[0]) * fine))
                for i in range(n):
                    j = 1 + int(c.r.random() * (len(pts) - 2))
                    d = unit(pts[min(len(pts) - 1, j + 1)] - pts[j])
                    q = math.radians(c.r.uniform(35, 60)) * (1 if i % 2 else -1)
                    e = np.array([d[0] * math.cos(q) - d[1] * math.sin(q), d[0] * math.sin(q) + d[1] * math.cos(q), c.r.normal() * .3])
                    L = c.r.uniform(.03, .085)
                    c.tube([pts[j], pts[j] + e * L * .55, pts[j] + e * L + np.array([0, .012, 0])], .0017, .0011, .52)
        return c.done(ao=0)
    return make


def blossom(seed, twig, flower, gap, per, petals, spread, light=1.):
    """벚꽃: 가지를 따라 네댓 송이씩 모여 핀다"""
    def make():
        c = Cell(seed)
        r = c.r
        t = grow(c, **twig)
        wood(c, t, .9)
        P = [petal(i, notch=.13) for i in range(3)]
        for pts, rad, order in t:
            d = np.linalg.norm(np.diff(pts, axis=0), axis=1)
            tt, L = np.concatenate([[0], np.cumsum(d)]), d.sum()
            s = L * .10
            while s < L:
                p = np.array([np.interp(s, tt, pts[:, j]) for j in range(3)])
                for k in range(int(r.integers(per[0], per[1] + 1))):
                    out = unit(np.array([r.normal(), r.normal(), abs(r.normal()) * .9 + .15]))
                    at = p + out * spread * r.uniform(.5, 1.15)
                    c.tube([p, at], .0009, .0008, .60)
                    face = unit(out + np.array([0, 0, .55]) + r.normal(size=3) * .25)
                    x = unit(np.cross(face, [.3, 1, .2]))
                    y = np.cross(face, x)
                    a0, size, lt = r.random() * 6, flower * r.uniform(.42, .56), light * (1 + r.normal() * .06)
                    for m in range(petals):
                        a = a0 + m * 2 * math.pi / petals
                        dd = unit(x * math.cos(a) + y * math.sin(a) + face * .28)
                        c.leaf(P[m % 3], at, dd, face, size, -.35, .12, lt)
                    c.needles(np.repeat(at[None], 7, 0), unit(face + r.normal(size=(7, 3)) * .5), np.full(7, size * .42), .0016, np.full(7, .80), np.full(7, 1.0))
                s += gap * r.uniform(.6, 1.4)
        return c.done(ao=.35)
    return make


def magnolia_bloom(seed):
    def make():
        c = Cell(seed)
        r = c.r
        t = grow(c, sides=7, angle=(30, 48), sub=1, reach=.36, taper=.4, r0=.0075)
        wood(c, t, 1.05)
        P = [petal(i, notch=0, wide=.30, spoon=1.25) for i in range(3)]
        for pts, rad, order in t:
            if order == 2 and r.random() < .4:
                continue
            tip, d = pts[-1], unit(pts[-1] - pts[-2] + np.array([0, .10, 0]))
            size = r.uniform(.105, .135)
            opened = r.uniform(.25, .85)
            x = unit(np.cross(d, [.2, .1, 1]))
            y = np.cross(d, x)
            for ring, (cnt, o) in enumerate(((3, .35), (3, .7), (3, 1.))):
                for m in range(cnt):
                    a = m * 2 * math.pi / cnt + ring * 1.05 + r.normal() * .1
                    out = x * math.cos(a) + y * math.sin(a)
                    q = opened * o
                    c.leaf(P[m % 3], tip, unit(d * math.cos(q) + out * math.sin(q)), unit(out * math.cos(q) - d * math.sin(q)) * -1, size, -.5, .30, 1 + r.normal() * .05)
        return c.done(ao=.35)
    return make


def pine(seed, needle=.125, shoots=11, lean=.0):
    """적송: 햇가지 끝에 솔잎 두 가닥씩, 붓처럼 앞으로 쏠린다"""
    def make():
        c = Cell(seed)
        r = c.r
        t = grow(c, sides=shoots, angle=(35, 58), sub=1, reach=.36, low=.16, top=.84, depth=.24, taper=.42, r0=.0085)
        wood(c, t, 1.0)
        for pts, rad, order in t:
            d = np.linalg.norm(np.diff(pts, axis=0), axis=1)
            tt, L = np.concatenate([[0], np.cumsum(d)]), d.sum()
            back = min(L, .15 if order else .20)
            n = int(170 * back / .15 * (1 if order < 2 else .8))
            s = L - back * r.random(n) ** 1.15
            p = np.stack([np.interp(s, tt, pts[:, j]) for j in range(3)], 1)
            e = unit(pts[-1] - pts[-2])
            a = r.random(n) * 6.283
            x = unit(np.cross(e, [.1, .2, 1]))
            y = np.cross(e, x)
            old = (L - s) / back
            q = np.radians(14 + 46 * old + r.normal(size=n) * 9)
            dd = e[None] * np.cos(q)[:, None] + (x[None] * np.cos(a)[:, None] + y[None] * np.sin(a)[:, None]) * np.sin(q)[:, None]
            dd[:, 1] += .10
            ln = needle * r.uniform(.72, 1.12, n) * (1 - .25 * (s >= L - .01))
            deep = np.clip(.62 + .5 * dd[:, 2], .30, 1.)
            c.needles(p, dd, ln, .0030, (.42 + .30 * deep) * (1 - .15 * old), .80 + .35 * deep, .10)
        return c.done(ao=.45, reach=.07)
    return make


def comb(seed, needle, step, width, flat, twig, droop=0., shade=(.62, .95)):
    """전나무, 메타세쿼이아: 가지 양옆으로 짧은 바늘잎이 빗살처럼"""
    def make():
        c = Cell(seed)
        r = c.r
        t = grow(c, **twig)
        wood(c, t, .9)
        for pts, rad, order in t:
            if order == 0 and droop:
                continue
            d = np.linalg.norm(np.diff(pts, axis=0), axis=1)
            tt, L = np.concatenate([[0], np.cumsum(d)]), d.sum()
            n = int(L / step)
            if n < 3:
                continue
            s = np.linspace(.02, 1, n) * L
            p = np.stack([np.interp(s, tt, pts[:, j]) for j in range(3)], 1)
            e = unit(np.stack([np.interp(np.minimum(L, s + .01), tt, pts[:, j]) - np.interp(np.maximum(0, s - .01), tt, pts[:, j]) for j in range(3)], 1))
            w = np.stack([-e[:, 1], e[:, 0], np.zeros(n)], 1)
            for sg in ((1, -1) if flat else (1, -1, 0)):
                q = np.radians(62 + r.normal(size=n) * 8)[:, None]
                o = w * sg if sg else np.array([[0, 0, 1.]]) * .8 + w * r.normal(size=(n, 1)) * .5
                dd = e * np.cos(q) + o * np.sin(q) + np.array([[0, 0, 1.]]) * r.normal(size=(n, 1)) * (.12 if flat else .3)
                env = np.sin(np.pi * np.clip(s / L * .86 + .12, 0, 1)) ** .5
                c.needles(p, dd, needle * env * r.uniform(.85, 1.1, n), width, np.full(n, shade[0]) * r.uniform(.85, 1.1, n), np.full(n, shade[1]) * r.uniform(.9, 1.1, n), .05)
        return c.done(ao=.45)
    return make


def willow(seed):
    """버들: 길게 늘어진 가지에 가는 잎"""
    def make():
        c = Cell(seed)
        r = c.r
        t = []
        for i in range(8):
            x = (i - 3.5) * .055 + r.normal() * .01
            pts, d = [np.array([x * .15, 0, r.normal() * .02])], unit([x * 2.2, 1, r.normal() * .2])
            L = r.uniform(.62, .97)
            for k in range(14):
                d = unit(d + np.array([-pts[-1][0] * .25 + r.normal() * .05, .35, r.normal() * .04]))
                pts.append(pts[-1] + d * L / 14)
            t.append((np.array(pts), .0034, 1))
        t = fit_twigs(t, .36, .86)
        wood(c, t, .8, 0, .62, .012)
        dress(c, t, sheet('LeafSet013', [1, 2, 3, 4]), .115, .020, start=.08, tilt=(38, 16), droop=.25, fold=.12, fork=(16, 34), petiole=.03)
        return c.done()
    return make


ZIG = dict(sides=7, angle=(40, 64), sub=2, zig=.10, reach=.50, taper=.30, depth=.22)
OPEN = dict(sides=6, angle=(36, 62), sub=2, reach=.50, taper=.30, r0=.0070, depth=.22)
L001, L003 = (lambda: sheet('LeafSet001')), (lambda: sheet('LeafSet003') + sheet('LeafSet014', [1, 2, 4]))
MAPLE, GINKGO = (lambda: [palmate(i) for i in range(4)]), (lambda: [fan(i) for i in range(5)])
# 이름, 만들기. 순서는 trees.js 의 LAYER 와 같다
CELLS = [
    ('zelk-a', broad(11, L001, .070, .0140, ZIG, droop=.30, fork=(42, 78))),
    ('zelk-b', broad(12, L001, .066, .0138, dict(ZIG, sides=8, reach=.46), droop=.35, fork=(42, 78))),
    ('cherry-a', broad(21, L003, .104, .0215, OPEN, droop=.55, tilt=(30, 26))),
    ('cherry-b', broad(22, L003, .100, .0210, dict(OPEN, sides=7), droop=.60, tilt=(32, 26))),
    ('bloom-a', blossom(31, dict(OPEN, sides=9), .050, .034, (3, 5), 5, .034)),
    ('bloom-b', blossom(32, dict(OPEN, sides=10, reach=.40), .050, .032, (3, 5), 5, .034)),
    ('ginkgo-a', broad(41, GINKGO, .086, .0165, dict(sides=6, angle=(32, 56), sub=1, reach=.42, taper=.25, r0=.0075, depth=.22), droop=.2, fold=.10, fork=(30, 86), tilt=(34, 26))),
    ('ginkgo-b', broad(42, GINKGO, .082, .0160, dict(sides=7, angle=(34, 58), sub=1, reach=.44, taper=.30, r0=.0075, depth=.22), droop=.2, fold=.10, fork=(30, 86), tilt=(34, 26))),
    ('maple-a', broad(51, MAPLE, .078, .0170, dict(OPEN, sides=7), droop=.45, fold=.10, tilt=(26, 22), petiole=.05)),
    ('maple-b', broad(52, MAPLE, .074, .0165, dict(OPEN, sides=8, reach=.46), droop=.45, fold=.10, tilt=(26, 22), petiole=.05)),
    ('oak-a', broad(61, lambda: sheet('LeafSet016'), .128, .0290, dict(OPEN, sides=6), droop=.35, tilt=(32, 26), petiole=.03)),
    ('oak-b', broad(62, lambda: sheet('LeafSet016'), .120, .0280, dict(OPEN, sides=6, reach=.46), droop=.40, tilt=(32, 26), petiole=.03)),
    ('magnolia', broad(71, lambda: sheet('LeafSet022', [1, 2, 4, 5]), .140, .0330, dict(OPEN, sides=6), droop=.35, tilt=(32, 26), petiole=.05)),
    ('magnolia-bloom', magnolia_bloom(72)),
    ('plane', broad(81, lambda: sheet('LeafSet010'), .165, .0420, dict(OPEN, sides=6), droop=.55, fold=.15, tilt=(32, 26), petiole=.02)),
    ('willow', willow(91)),
    ('pine-a', pine(101)),
    ('pine-b', pine(102, .118, 13)),
    ('fir', comb(111, .046, .0052, .0036, False, dict(sides=15, angle=(44, 58), sub=2, reach=.40, taper=.55, low=.06, depth=.10, wander=.03, r0=.0068))),
    ('meta-a', comb(121, .034, .0048, .0040, True, dict(sides=24, angle=(52, 68), sub=0, reach=.26, taper=.18, low=.05, depth=.16, wander=.04, r0=.0050), droop=1.)),
    ('meta-b', comb(122, .036, .0048, .0040, True, dict(sides=18, angle=(40, 60), sub=2, reach=.38, taper=.35, low=.06, depth=.16, wander=.04, r0=.0050), droop=1.)),
    ('bare-fine', bare(131, .82, fine=46, **ZIG)),
    ('bare', bare(132, .95, fine=20, **OPEN)),
    ('bare-stub', bare(133, 1.0, knots=22, sides=6, angle=(28, 44), sub=1, reach=.30, taper=.3, r0=.0075)),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    done = []
    for name, make in CELLS:
        if ONLY and name not in ONLY:
            continue
        q = make()
        done.append((name, q))
        print(name, 'cover %.2f' % q[..., 1].mean(), flush=True)
    if SHEET:
        n = len(done)
        w = min(6, n)
        im = Image.new('RGB', (w * CELL, -(-n // w) * CELL))
        for i, (name, q) in enumerate(done):
            l, a = q[..., 0], q[..., 1:2]
            leafy = np.clip((l - .24) / .08, 0, 1)[..., None]
            v = np.clip((l - .30) / .70 * 1.45, 0, 2)[..., None]
            nx, ny = (q[..., 2:3] - .5) * 2, (q[..., 3:4] - .5) * 2
            nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
            sun = np.clip(nx * .45 + ny * .60 + nz * .66, 0, 1) * 1.1 + .25
            tint = np.array([.95, .80, .84]) if 'bloom' in name else np.array([.13, .22, .05]) if name[:2] in ('pi', 'fi') else np.array([.17, .30, .055])
            rgb = (tint * v * leafy + np.array([.30, .24, .19]) * l[..., None] * 1.6 * (1 - leafy)) * sun
            bg = np.array([.35, .50, .78])
            rgb = np.clip(rgb * a + bg * (1 - a), 0, 1) ** (1 / 2.2)
            im.paste(Image.fromarray((rgb * 255).astype(np.uint8)), (i % w * CELL, i // w * CELL))
        im.save(SHEET, quality=90)
    if ONLY:
        return
    # 한 장에: 밝기 묶음, 덮음 묶음, 그 아래 절반 크기 기울기 x | y. 모두 회색조라 색 압축에 뭉개지지 않는다
    W = 6
    H = -(-len(done) // W)
    for size, file, quality in ((CELL, 'sprays.webp', 46), (SMALL, 'sprays-s.webp', 56)):
        half = size // 2
        big = np.zeros((H * size * 2 + H * half, W * size), np.uint8)

        def fit(p, n):
            k = CELL // n
            return p.reshape(n, k, n, k).mean((1, 3))
        for i, (name, q) in enumerate(done):
            x, y = i % W, i // W
            cov = q[..., 1]
            for ch, y0 in ((0, 0), (1, H * size)):
                big[y0 + y * size:y0 + (y + 1) * size, x * size:(x + 1) * size] = np.round(fit(q[..., ch], size) * 255)
            for ch in (2, 3):
                x0 = (ch - 2) * W * half + x * half
                y0 = H * size * 2 + y * half
                big[y0:y0 + half, x0:x0 + half] = np.round(fit(q[..., ch], half) * 255)
        Image.fromarray(big, 'L').save(os.path.join(OUT, file), quality=quality, method=6)
        print(file, big.shape, os.path.getsize(os.path.join(OUT, file)))


main()

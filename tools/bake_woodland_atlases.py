"""나무, 관목 아틀라스 굽기 (nature-kit.js 의 WoodlandTrees 가 쓴다).

아틀라스 한 장: 위 3/4 은 4 x 3 칸의 가지 묶음(잎 카드), 아래 1/4 은 수피 두 가지(왼쪽 반, 오른쪽 반, 가로로 이어짐).
  broad  0 느티 1 느티(다른 가지) 2 단풍 3 은행 / 4 벚 5 벚꽃 6 철쭉 7 회양목 / 8 맨가지 9 맨가지(다른 가지) 10 꽃송이 11 버들
         수피: 느티나무 | 벚나무
  pine   0 소나무 1 소나무(다른 가지) 2 전나무 3 메타세쿼이아 / 4 소나무 5 주목 6 주목(다른 가지) 7 전나무(다른 가지) /
         8 메타 맨가지 9 메타 맨가지 10 메타세쿼이아(다른 가지) 11 전나무
         수피: 소나무 | 메타세쿼이아
수피 노멀(woodland-bark-n.webp)은 broad 두 칸이 위, pine 두 칸이 아래.

원본은 모두 CC0 이고 저장소에 넣지 않는다(tex/SOURCES.md). 내려받아 푼 폴더를 인자로 준다:
  python3 tools/bake_woodland_atlases.py <src>
  <src>/leaf/LeafSet0NN/LeafSet0NN_1K-PNG_{Color,Opacity}.png   ambientCG 010 014 019 022 024
  <src>/bark/<이름>_{Diffuse,nor_gl}.jpg                          Poly Haven japanese_zelkova_bark sakura_bark pine_bark metasequoia_bark
"""
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

TEXTURES = Path(__file__).resolve().parents[1] / "tex"
CELL = 256
HI = 1024  # 칸 하나를 이 크기로 그린 뒤 줄인다


def to_linear(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def cutouts(src, name, minimum=1500):
    """잎 묶음 사진에서 잎을 하나씩 떼어 낸다(잎자루가 아래)."""
    base = src / "leaf" / name / f"{name}_1K-PNG_"
    rgb = np.asarray(Image.open(f"{base}Color.png").convert("RGB"), np.float32) / 255
    alpha = np.asarray(Image.open(f"{base}Opacity.png").convert("L"), np.float32) / 255
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > .4).astype(np.uint8))
    out = []
    for i in range(1, count):
        x, y, w, h, area = stats[i]
        if area < minimum:
            continue
        box = np.s_[y:y + h, x:x + w]
        out.append(np.dstack([to_linear(rgb[box]), alpha[box] * (labels[box] == i)]).astype(np.float32))
    return out


class Cell:
    def __init__(self, seed):
        self.rgb = np.zeros((HI, HI, 3), np.float32)
        self.a = np.zeros((HI, HI), np.float32)
        self.r = np.random.default_rng(seed)
        self.round = True

    def over(self, rgb, a, x0, y0):
        h, w = a.shape
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(HI, x0 + w), min(HI, y0 + h)
        if X1 <= X0 or Y1 <= Y0:
            return
        part = np.s_[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        dst = self.rgb[Y0:Y1, X0:X1]
        dst += (rgb[part] - dst) * a[part][..., None]
        d = self.a[Y0:Y1, X0:X1]
        d += (1 - d) * a[part]

    def stamp(self, leaf, x, y, size, angle, shade, squash=1.0, hue=0.0):
        """잎자루를 (x, y)에 두고 angle 방향(0 = 위, 시계 방향)으로 size 길이만큼 뻗게 찍는다."""
        # 칸 끝에서 네모나게 잘리지 않게, 들쭉날쭉한 타원 밖으로 나가는 잎은 달지 않는다
        tx, ty = (x + math.sin(angle) * size) / HI - .5, (y - math.cos(angle) * size) / HI - .5
        around = math.atan2(ty, tx)
        if self.round and math.hypot(tx, ty) > .465 + .025 * math.sin(around * 7) + .02 * math.sin(around * 13 + 1):
            return
        h, w = leaf.shape[:2]
        k = size / h
        c, s = math.cos(angle), math.sin(angle)
        A = np.array([[c * k * squash, -s * k], [s * k * squash, c * k]], np.float32)
        corners = np.array([[-w / 2, -h], [w / 2, -h], [w / 2, 0], [-w / 2, 0]], np.float32) @ A.T
        lo, hi = corners.min(0), corners.max(0)
        W, H = int(hi[0] - lo[0]) + 3, int(hi[1] - lo[1]) + 3
        M = np.hstack([A, (1 - lo - A @ np.array([w / 2, h], np.float32))[:, None]]).astype(np.float32)
        pre = leaf.copy()
        pre[..., :3] *= pre[..., 3:]
        img = cv2.warpAffine(pre, M, (W, H), flags=cv2.INTER_LINEAR)
        a = np.clip(img[..., 3], 0, 1)
        rgb = img[..., :3] / np.maximum(a, .02)[..., None]
        self.over(rgb * shade * np.array([1 + hue, 1, 1 - hue], np.float32), a, int(x + lo[0]), int(y + lo[1]))

    def line(self, pts, w0, w1, color):
        """끝으로 가늘어지는 가지."""
        p = np.array(pts, np.float32)
        pad = int(w0) + 3
        x0, y0 = (p.min(0) - pad).astype(int)
        x1, y1 = (p.max(0) + pad).astype(int)
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        q = ((p - [x0, y0]) * 16).astype(int)
        n = len(q) - 1
        for i in range(n):
            w = max(1, round(w0 + (w1 - w0) * i / max(1, n)))
            cv2.line(m, tuple(int(v) for v in q[i]), tuple(int(v) for v in q[i + 1]), 255, w, cv2.LINE_AA, 4)
        self.over(np.broadcast_to(np.asarray(color, np.float32), m.shape + (3,)), m.astype(np.float32) / 255, x0, y0)

    def finish(self, target, contrast=1.0):
        """줄이고, 투명한 곳까지 잎 색을 번지게 하고, 평균 색을 target(sRGB 0..255)에 맞춘다."""
        a = cv2.resize(self.a, (CELL, CELL), interpolation=cv2.INTER_AREA)
        pre = cv2.resize(self.rgb, (CELL, CELL), interpolation=cv2.INTER_AREA)  # 빈 바탕(0) 위에 겹쳤으므로 이미 알파가 곱해져 있다
        rgb = pre / np.maximum(a, .02)[..., None]
        solid = a > .5
        want = to_linear(np.array(target, np.float32) / 255)
        lum = rgb @ np.array([.22, .67, .11], np.float32)
        # 밝기 무늬는 남기고 색조는 목표 쪽으로 당긴다
        rel = .35 * rgb / rgb[solid].mean(0) + .65 * (lum / lum[solid].mean())[..., None]
        rgb = want * np.maximum(rel, 1e-4) ** contrast
        rgb *= want.mean() / rgb[solid].mean()
        # 칸 가장자리는 비운다(밉맵에서 옆 칸이 새어 들지 않게)
        e = np.minimum(np.arange(CELL), np.arange(CELL)[::-1])
        a = a * np.clip((np.minimum(e[:, None], e[None, :]) - 1) / 5, 0, 1)
        fill, weight = rgb * a[..., None], a.copy()
        for s in (3, 9, 27, 81):
            bf, bw = cv2.GaussianBlur(fill, (0, 0), s), cv2.GaussianBlur(weight, (0, 0), s)
            miss = (weight < .35) & (bw > 1e-5)
            fill[miss] = bf[miss] / bw[miss][:, None] * .35
            weight[miss] = .35
        out = fill / np.maximum(weight, 1e-4)[..., None]
        return np.dstack([to_srgb(np.where((a > .5)[..., None], rgb, out)), a])


def curve(r, x, y, angle, length, bend, n=9):
    pts = [(x, y)]
    for _ in range(n):
        angle += bend / n + r.normal(0, .05)
        x += math.sin(angle) * length / n
        y -= math.cos(angle) * length / n
        pts.append((x, y))
    return pts, angle


def bough(seed, leaves, size, count=11, step=30, wood=(.055, .04, .028), spread=.85, layers=3,
          squash=(.55, 1.0), droop=0.0, hue=.12):
    """활엽 가지 묶음: 밑에서 올라온 가지가 갈라지고 잔가지 양쪽으로 잎이 어긋나게 붙는다."""
    c = Cell(seed)
    r = c.r
    for layer in range(layers):
        tone = .42 + .58 * layer / max(1, layers - 1)
        for b in range(count):
            lean = ((b + .5) / count - .5) * 2 * spread + r.normal(0, .10)
            length = HI * .84 * (1 - .34 * abs(lean) / spread) * (.62 + .38 * r.random())
            stem, _ = curve(r, HI * (.5 + .05 * r.normal()), HI * (.90 - .1 * r.random()), lean * .62, length,
                            lean * .55 + droop * np.sign(lean))
            c.line(stem, 9, 3, np.array(wood) * tone * 1.3)
            items = []
            for i in range(2, len(stem)):
                (x, y), (px, py) = stem[i], stem[i - 1]
                along = math.atan2(x - px, py - y)
                for side in (-1, 1):
                    twig, end = curve(r, x, y, along + side * (.75 + .25 * r.random()), HI * (.13 + .09 * r.random()), -side * .3, 5)
                    c.line(twig, 4, 2, np.array(wood) * tone * 1.5)
                    n = max(2, int(HI * .17 / step))
                    for k in range(n):
                        q = twig[int((k + 1) / n * (len(twig) - 1))]
                        items.append((q[0], q[1], end + (-1) ** k * (.75 + .3 * r.random()) + droop * .4))
                    items.append((*twig[-1], end))
            r.shuffle(items)
            # 밑동의 가지 다발이 검은 반점으로 보이지 않게 잎으로 가린다
            for _ in range(int(9 * 60 / step)):
                a = r.random() * 2 * math.pi
                d = HI * .24 * math.sqrt(r.random())
                items.append((HI * .5 + d * 1.35 * math.cos(a), HI * .76 + d * math.sin(a) * .7, r.normal(0, 1.5)))
            for x, y, a in items:
                shade = tone * (.72 + .5 * r.random()) * (.80 + .34 * (1 - y / HI))
                c.stamp(leaves[r.integers(len(leaves))], x, y, size * (.72 + .5 * r.random()), a + r.normal(0, .22),
                        shade, squash[0] + (squash[1] - squash[0]) * r.random(), r.normal(0, hue))
    return c


def dense(seed, leaves, size, n, radius=.47, hue=.1, dark=.35, squash=(.6, 1.0)):
    """관목 겉껍질: 잎이 사방으로 난 촘촘한 덩어리. 가장자리는 잎 모양대로 들쭉날쭉하다."""
    c = Cell(seed)
    r = c.r
    for i in range(n):
        t = i / n
        d = radius * math.sqrt(r.random()) * (1 - .06 * t)
        a = r.random() * 2 * math.pi
        rad = d * (.94 + .07 * math.sin(a * 5 + seed) + .05 * math.sin(a * 9)) - size / HI * .35
        x, y = HI * (.5 + rad * math.cos(a)), HI * (.52 + rad * math.sin(a))
        out = math.atan2(math.cos(a), -math.sin(a)) + r.normal(0, .9 if d < radius * .7 else .5)
        c.stamp(leaves[r.integers(len(leaves))], x, y, size * (.7 + .5 * r.random()), out,
                (dark + (1 - dark) * t) * (.74 + .5 * r.random()), squash[0] + (squash[1] - squash[0]) * r.random(), r.normal(0, hue))
    return c


def pine(seed, tufts, spread=1.0):
    """소나무: 잔가지 끝마다 바늘잎 다발. 다발이 겹쳐 구름 같은 덩이가 된다."""
    c = Cell(seed)
    r = c.r
    nodes = []
    for b in range(9):
        lean = (b / 8 - .5) * 2
        stem, end = curve(r, HI * .5, HI * .97, lean * .95 * spread, HI * (.74 - .20 * abs(lean)) * (.8 + .25 * r.random()), lean * .35)
        c.line(stem, 12, 4, (.10, .058, .032))
        for i in range(3, len(stem)):
            x, y = stem[i]
            nodes.append((x, y, end))
            for side in (-1, 1):
                twig, e2 = curve(r, x, y, end + side * .8, HI * (.09 + .08 * r.random()), -side * .5, 4)
                c.line(twig, 6, 3, (.09, .055, .032))
                nodes += [(*twig[-1], e2), (*twig[2], e2 - side * .2)]
    nodes = [q for q in nodes if math.hypot(q[0] / HI - .5, q[1] / HI - .52) < .385]  # 다발이 칸 끝에서 잘리지 않게
    r.shuffle(nodes)
    total = min(tufts, len(nodes))
    for i, (x, y, a) in enumerate(nodes[:total]):
        t = i / total
        tone = (.36 + .64 * t) * (.8 + .4 * r.random())
        for _ in range(58):
            aa = a + r.normal(0, .74)
            L = 92 * (.65 + .5 * r.random()) * (1 - .22 * min(1.6, abs(aa - a)))
            needle, _ = curve(r, x + r.normal(0, 7), y + r.normal(0, 7), aa, L, r.normal(0, .18), 2)
            v = tone * (.62 + .7 * r.random())
            c.line(needle, 4, 3, np.array([.075, .125, .052]) * v * np.array([1 + r.normal(0, .14), 1, 1 + r.normal(0, .16)]))
    return c


def spray(seed, sprigs, layers, size, angle=1.0, taper=.75, wood=(.06, .04, .025), sag=.12):
    """전나무, 메타세쿼이아: 가운데 가지에서 깃처럼 마주 난 곁가지. 밑(줄기 쪽)이 넓고 끝으로 갈수록 좁다."""
    c = Cell(seed)
    r = c.r
    for layer in range(layers):
        tone = .45 + .55 * layer / max(1, layers - 1)
        c.round = False
        stem, _ = curve(r, HI * (.5 + r.normal(0, .02)), HI * .97, r.normal(0, .03), HI * .80, r.normal(0, .08), 16)
        c.line(stem, 11, 3, np.array(wood) * tone)
        for i in range(1, len(stem)):
            t = i / (len(stem) - 1)
            for side in (-1, 1):
                L = size * (1 - taper * t ** 1.25) * (.8 + .35 * r.random())
                c.stamp(sprigs[r.integers(len(sprigs))], *stem[i], L, side * (angle - .35 * t + sag + r.normal(0, .12)),
                        tone * (.72 + .5 * r.random()), .75 + .35 * r.random(), r.normal(0, .07))
        c.stamp(sprigs[0], *stem[-1], size * .42, 0, tone, .9)
    return c


def feather(seed):
    """메타세쿼이아 잔가지 한 줄: 부드러운 바늘잎이 마주 난다."""
    r = np.random.default_rng(seed)
    H, W = 420, 150
    a = np.zeros((H, W), np.uint8)
    for i in range(34):
        t = i / 33
        y = H - 12 - t * (H - 40)
        L = 60 * math.sin(math.pi * (.16 + .80 * t)) ** .6 * (.9 + .2 * r.random())
        for side in (-1, 1):
            cv2.line(a, (W // 2, int(y)), (int(W / 2 + side * L), int(y - L * (.42 + .1 * r.random()))), 255, 8, cv2.LINE_AA)
    rgb = np.empty((H, W, 3), np.float32)
    rgb[:] = (.16, .26, .07)
    rgb *= np.clip(1.15 - .5 * np.abs(np.linspace(-1, 1, W)), 0, 2)[None, :, None]
    cv2.line(a, (W // 2, H - 1), (W // 2, 26), 255, 5, cv2.LINE_AA)
    rgb[:, W // 2 - 2:W // 2 + 3] = (.17, .15, .06)
    return np.dstack([rgb, a.astype(np.float32) / 255]).astype(np.float32)


def ginkgo(seed):
    """부채꼴 잎, 가운데가 갈라지고 잎맥이 퍼진다."""
    r = np.random.default_rng(seed)
    N = 240
    pts = [(N / 2, N * .72)]
    for i in range(41):
        t = i / 40 * 2 - 1
        R = N * (.58 - .22 * math.exp(-(t / .07) ** 2) + .018 * math.sin(i * 2.1) - .05 * abs(t) ** 3)
        pts.append((N / 2 + math.sin(t * 1.12) * R * .84, N * .72 - math.cos(t * 1.12) * R))
    a = np.zeros((N, N), np.uint8)
    cv2.fillPoly(a, [np.array(pts, np.float32).round().astype(np.int32)], 255, cv2.LINE_AA)
    cv2.line(a, (N // 2, int(N * .70)), (N // 2 + int(r.normal(0, 8)), N - 1), 255, 6, cv2.LINE_AA)
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    vein = .90 + .10 * np.sin(np.arctan2(xx - N / 2, N * .72 - yy) * 46)
    rad = np.hypot(xx - N / 2, yy - N * .72) / (N * .6)
    rgb = np.dstack([.20 * vein, .30 * vein, .075 * vein]) * (.82 + .3 * rad)[..., None]
    return np.dstack([rgb, a.astype(np.float32) / 255]).astype(np.float32)


def blossom(seed, notch=.16, throat=(.72, .30, .36)):
    """다섯 꽃잎. 인스턴스 색이 곱해지므로 거의 흰색."""
    N = 200
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    x, y = (xx - N / 2) / (N / 2), (yy - N / 2) / (N / 2)
    ang, rad = np.arctan2(y, x) + r.random() * 6, np.hypot(x, y)
    p = np.abs(((ang / (2 * math.pi) * 5) % 1) - .5) * 2  # 0 꽃잎 가운데, 1 사이
    a = np.clip((.97 * (1 - .52 * p ** 3) * (1 - notch * np.exp(-(p / .12) ** 2)) - rad) * 26, 0, 1)
    v = np.clip(.86 + .16 * rad - .16 * p ** 2, 0, 1.05)
    core = np.exp(-(rad / .20) ** 2)[..., None]
    rgb = np.dstack([v, v * .93, v * .95]) * (1 - core) + np.array(throat) * core
    return np.dstack([rgb, a]).astype(np.float32)


def twigs(seed, wood=(.115, .088, .068), narrow=False):
    c = Cell(seed)
    r = c.r

    def grow(x, y, a, L, w, d):
        pts, e = curve(r, x, y, a, L, r.normal(0, .3), 7)
        c.line(pts, w, max(3, w * .6), np.array(wood) * (.75 + .5 * r.random()))
        if d == 0:
            return
        for k in range(4 if d > 1 else 3):
            q = pts[min(2 + int((len(pts) - 2) * (k + r.random()) / 4), len(pts) - 1)]
            grow(*q, e + (-1) ** k * (.42 + .35 * r.random()), L * (.52 + .16 * r.random()), w * .6, d - 1)
        grow(*pts[-1], e + r.normal(0, .15), L * .6, w * .6, d - 1)

    for lean in ((-.12, .1) if narrow else (-.75, -.32, .05, .42, .8)):
        grow(HI * .5, HI * .98, lean, HI * (.52 if narrow else .43), 16, 3)
    return c


def strips(src, kind, names, size, treat):
    """수피 두 가지를 반씩, 결이 서도록. 가로 끝을 겹쳐 섞어 이음새를 없앤다."""
    width, height = size
    out = []
    for i, name in enumerate(names):
        a = np.asarray(Image.open(src / "bark" / f"{name}_{kind}.jpg").convert("RGB"), np.float32) / 255
        n = a.shape[1]
        a, k = a[:n // 2], n // 8
        ramp = np.linspace(0, 1, k)[None, :, None]
        a = np.concatenate([a[:, :k] * ramp + a[:, n - k:] * (1 - ramp), a[:, k:n - k]], 1)
        out.append(treat(cv2.resize(a, (width // 2, height), interpolation=cv2.INTER_AREA).astype(np.float32), i))
    return np.concatenate(out, 1)


def bark(src, names, tint):
    def treat(a, i):
        a = to_linear(a)
        low = cv2.GaussianBlur(a, (0, 0), 60)
        a = a * (a.mean((0, 1)) / np.maximum(low, 1e-3)) ** .7
        return to_srgb(a * to_linear(np.array(tint[i], np.float32) / 255) / a.mean((0, 1)))
    return strips(src, "Diffuse", names, (1024, 256), treat)


def bark_normal(src, names):
    def treat(a, _):
        a = a * 2 - 1
        a[..., :2] *= 1.6
        return a / np.linalg.norm(a, axis=2, keepdims=True) * .5 + .5
    return strips(src, "nor_gl", names, (512, 128), treat)


def save(cells, trunk, name):
    sheet = np.zeros((CELL * 4, CELL * 4, 4), np.float32)
    for i, cell in enumerate(cells):
        y, x = i // 4 * CELL, i % 4 * CELL
        sheet[y:y + CELL, x:x + CELL] = cell
    sheet[CELL * 3:, :, :3] = trunk
    sheet[CELL * 3:, :, 3] = 1

    def write(a, suffix, quality):
        Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8), "RGBA").save(
            TEXTURES / f"woodland-{name}-atlas{suffix}.webp", quality=quality, alpha_quality=78, method=6, exact=True)
    write(sheet, "", 80)
    # 작은 판: 알파를 곱해 줄여야 가장자리가 물들지 않는다. 잎이 가늘어지지 않게 알파를 조금 올린다
    w = np.maximum(sheet[..., 3:], .02)
    half = lambda a: cv2.resize(a, (512, 512), interpolation=cv2.INTER_AREA)
    write(np.dstack([to_srgb(half(to_linear(sheet[..., :3]) * w) / half(w)[..., None]), half(sheet[..., 3]) * 1.08]), "-small", 78)


def main(src):
    oval, serrate, maple = cutouts(src, "LeafSet024"), cutouts(src, "LeafSet014"), cutouts(src, "LeafSet010")
    # 벌레 먹거나 누렇게 뜬 잎은 뺀다
    glossy = [p for p in cutouts(src, "LeafSet022") if p[p[..., 3] > .5][:, 0].mean() < p[p[..., 3] > .5][:, 1].mean() * .55]
    sprigs = [np.ascontiguousarray(np.rot90(p, -1)) for p in cutouts(src, "LeafSet019", 4000)]
    fans, feathers = [ginkgo(i) for i in range(4)], [feather(i) for i in range(3)]
    blooms, azaleas = [blossom(i) for i in range(4)], [blossom(20 + i, .02, (.80, .42, .48)) for i in range(4)]
    strands = [cv2.resize(p, None, fx=.42, fy=1.15) for p in serrate]

    head = Cell(41)
    for i in range(46):
        d, a = .36 * math.sqrt((i * 7 % 46 + .5) / 46), head.r.random() * 6.28
        head.stamp(azaleas[i % 4], HI * (.5 + d * math.cos(a)), HI * (.60 + d * math.sin(a)), 210, 0,
                   .62 + .38 * i / 46, .7 + .3 * head.r.random())
    broad = [
        bough(1, serrate + oval, 66, 9, 36, layers=2).finish((80, 99, 50)),
        bough(2, serrate + oval, 62, 8, 34, spread=1.0, layers=2).finish((78, 97, 49)),
        bough(3, maple, 84, 8, 46, spread=.95, layers=2).finish((90, 108, 50)),
        bough(4, fans, 76, 8, 42, spread=.75, layers=2).finish((101, 120, 58)),
        bough(5, oval, 76, 8, 40, spread=1.0, layers=2).finish((76, 96, 49)),
        bough(31, blooms, 60, 9, 32, (.05, .036, .032), squash=(.6, 1), hue=.02).finish((236, 220, 223)),
        dense(6, glossy, 96, 900).finish((80, 98, 54)),
        dense(7, glossy, 54, 2600, hue=.08).finish((66, 86, 45)),
        twigs(8).finish((112, 100, 88)),
        twigs(9).finish((106, 95, 84)),
        head.finish((238, 232, 233)),
        bough(11, strands, 96, 9, 26, spread=.45, droop=.05, squash=(.8, 1)).finish((104, 123, 64)),
    ]
    rust = (.12, .075, .05)
    needle = [
        pine(1, 88).finish((66, 84, 54), 1.05),
        pine(2, 92, 1.15).finish((64, 82, 52), 1.05),
        spray(3, sprigs, 3, 360, .95).finish((58, 74, 50)),
        spray(4, feathers, 3, 330, 1.0, .6).finish((78, 100, 52)),
        pine(5, 80, .8).finish((68, 86, 54), 1.05),
        dense(6, sprigs, 150, 620, dark=.3).finish((54, 74, 44)),
        dense(7, sprigs, 130, 700, dark=.3).finish((52, 72, 43)),
        spray(8, sprigs, 3, 400, 1.1, .7).finish((56, 72, 49)),
        twigs(9, rust, True).finish((112, 88, 70)),
        twigs(10, rust, True).finish((108, 86, 69)),
        spray(11, feathers, 3, 300, .9, .55).finish((76, 98, 51)),
        spray(12, sprigs, 4, 330, .85).finish((59, 76, 51)),
    ]
    trunks = ("japanese_zelkova_bark", "sakura_bark"), ("pine_bark", "metasequoia_bark")
    save(broad, bark(src, trunks[0], ((122, 110, 98), (92, 80, 74))), "broad")
    save(needle, bark(src, trunks[1], ((118, 90, 72), (112, 84, 68))), "pine")
    normal = np.concatenate([bark_normal(src, t) for t in trunks])
    Image.fromarray((normal * 255).round().astype(np.uint8)).save(TEXTURES / "woodland-bark-n.webp", quality=82, method=6)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))

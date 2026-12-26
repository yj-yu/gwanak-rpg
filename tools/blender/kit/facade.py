"""외벽 부품 묶음(facade): 실외기, 홈통, 배관, 환기구, 창 부속, 문과 캐노피, 등과 함, 비상계단, 사다리.

원점은 벽 면(y=0) 위, 아래 가운데. 앞은 -Y. 예외: ac-bracket(윗면이 원점, 실외기 발이 앉는 높이), canopy-*, duct-rise(깊이 가운데가 원점).
색이 "@#..." 인 면은 놓을 때 준 색을 곱한다. 그림이 있는 표지(notice-*, fire-inlet)는 kit/facade-atlas.webp 를 쓴다.
치수 근거는 kit/SOURCES.md. 놓기는 facade_place.py(자리 자료)와 kit-facade.js.
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from functools import partial
from kitlib import *

W = partial(part, ground="wall", smooth=61)  # 넓은 면은 평평하고 모따기만 둥글게 보이는 매끈각(정점도 아낀다)
IVORY, STEEL, GALV, DK = "@#e6e3da", "#c9ccce", "#a9afb1", "#2a2d2f"
F = (90, 0, 0)  # +Z 를 앞(-Y)으로 눕힌다


# ── 도우미 ─────────────────────────
def pick(b, *v): return v[b.lod]


def bolt(b, x, y, z, r=.007, h=.004, mat="stainless", color="#b9bdc0", rot=F):
    if b.lod == 0:
        with b.at((x, y, z), rot): b.raw([(r*math.cos(i*math.pi/3), r*math.sin(i*math.pi/3), k) for k in (0, h) for i in range(6)], [[i, (i+1) % 6, 6+(i+1) % 6, 6+i] for i in range(6)]+[[6, 7, 8, 9, 10, 11]], mat, color, smooth=20)


def A(v, d=.5): return v if isinstance(v, tuple) else (d, v)


def bar(b, X0, X1, Y0, Y1, Z0, Z1, mat="paint", color="#888888", skip=""):
    """늘어나는 상자. 값은 숫자(가운데, 아래, 가운데 깊이에서 잰 거리)나 (붙는 자리 0~1, 거리). skip 에 든 면("+y-z")은 뺀다"""
    X, Y, Z = (A(X0), A(X1)), (A(Y0), A(Y1)), (A(Z0, 0), A(Z1, 0)); V, N = [], []
    for k in range(2):
        for j in range(2):
            for i in range(2): V.append((X[i][1], Y[j][1], Z[k][1])); N.append((X[i][0], Z[k][0], Y[j][0]))
    f = {"-z": [0, 2, 3, 1], "+z": [4, 5, 7, 6], "-y": [0, 1, 5, 4], "+y": [2, 6, 7, 3], "-x": [0, 4, 6, 2], "+x": [1, 3, 7, 5]}
    drop = {skip[i:i+2] for i in range(0, len(skip), 2)}
    b.raw(V, [q for k, q in f.items() if k not in drop], mat, color, anchors=N)


def flat(b, X0, X1, Z0, Z1, y, mat="paint", color="#888888"):
    bar(b, X0, X1, y, y+.001, Z0, Z1, mat, color, skip="+y+z-z+x-x")


def ext(b, prof, axis, p0, p1, mat="paint", color="#888888", closed=True, caps="", fix=(.5, 0, .5), smooth=None):
    """단면을 늘어나는 길이로 민다. axis "z": 단면 (x, y), "x": 단면 (y, z), 반시계. p0, p1 = (붙는 자리, 거리)"""
    V, N, k = [], [], len(prof)
    for a, o in (p0, p1):
        for u, v in prof:
            if axis == "z": V.append((u, v, o)); N.append((fix[0], a, fix[2]))
            else: V.append((o, u, v)); N.append((a, fix[1], fix[2]))
    f = [[i, (i+1) % k, k+(i+1) % k, k+i] for i in range(k if closed else k-1)]
    if "0" in caps: f.append(list(range(k))[::-1])
    if "1" in caps: f.append(list(range(k, 2*k)))
    b.raw(V, f, mat, color, smooth, anchors=N)


def circ(r, n, cx=0, cy=0, a0=0, a1=360):
    full = a1-a0 >= 360; m = n if full else n+1
    return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)), cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(m)]


def stack(b, rings, n, cx, cy, z, mat, color, fx=.5, smooth=None):
    """세로 관 둘레의 고리(반지름, 높이) 목록. z 는 붙는 자리"""
    V = [(cx+r*math.cos(2*math.pi*i/n), cy+r*math.sin(2*math.pi*i/n), h) for r, h in rings for i in range(n)]
    b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(len(rings)-1) for i in range(n)], mat, color, smooth, anchors=[(fx, z, .5)]*len(V))


def tube(b, path, r, n=8, mat="plastic", color="#888888", smooth=80, caps=False):
    """굽은 관. 단면 틀이 돌아가지 않게 이어서 민다(kitlib 의 tube 는 수직에서 꺾일 때 조여진다)"""
    P = [Vector(p) for p in path]; T = [(P[i+1]-P[i]).normalized() for i in range(len(P)-1)]; V = []
    N = Vector((0, 0, 1)) if abs(T[0].z) < .9 else Vector((0, 1, 0)); N = (N-T[0]*N.dot(T[0])).normalized()
    for i, p in enumerate(P):
        a, c = T[max(0, i-1)], T[min(len(T)-1, i)]; t = (a+c).normalized(); B = a.cross(N)
        for k in range(n):
            w = 2*math.pi*(k+.5)/n; d = (N*math.cos(w)+B*math.sin(w))*r; V.append((p+d-a*(d.dot(t)/max(.5, a.dot(t))))[:])  # 두 토막이 만나는 이등분면
        if (a-c).length > 1e-6: N = a.rotation_difference(c) @ N; N = (N-c*N.dot(c)).normalized()
    f = [[j*n+k, j*n+(k+1) % n, (j+1)*n+(k+1) % n, (j+1)*n+k] for j in range(len(P)-1) for k in range(n)]
    if caps: f += [list(range(n))[::-1], [(len(P)-1)*n+k for k in range(n)]]
    b.raw(V, f, mat, color, smooth)


def plate_hole(b, x0, x1, z0, z1, cx, cz, r, n, y, mat, color):
    """둥근 구멍이 난 앞판"""
    V, F_ = [], []; ang = [2*math.pi*(i+.5)/n for i in range(n)]; out = []
    for a in ang:
        c, s = math.cos(a), math.sin(a); t = min((x1-cx)/c if c > 1e-6 else (x0-cx)/c if c < -1e-6 else 9, (z1-cz)/s if s > 1e-6 else (z0-cz)/s if s < -1e-6 else 9); out.append([cx+c*t, cz+s*t])
    for X, Z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1)):
        i = min(range(n), key=lambda i: (out[i][0]-X)**2+(out[i][1]-Z)**2); out[i] = [X, Z]
    for i, a in enumerate(ang): V.append((cx+r*math.cos(a), y, cz+r*math.sin(a))); V.append((out[i][0], y, out[i][1]))
    for i in range(n): j = (i+1) % n; F_.append([2*i, 2*i+1, 2*j+1, 2*j])
    b.raw(V, F_, mat, color)


# ── 실외기 ─────────────────────────
def fan(b, cx, cz, r, y, depth=.10, grille="#d3d0c7", spin=0, k0=6):
    """팬: 구멍 안쪽, 날개, 보호망. 앞은 -Y"""
    n = pick(b, 20, 12, 10)
    with b.at((cx, y, cz), F):
        if b.lod == 2: b.lathe([(r, .002), (0, .002)], n, mat="dark", color="#4b4e4f", caps="none", start=18); return
        b.lathe([(r, 0), (r, -depth), (0, -depth)], n, mat="dark", color="#232526", caps="none", start=180/n)
        for k in range(3):
            V = []; m = 3 if b.lod == 0 else 1
            for i in range(m+1):
                q = .22+.70*i/m; sw = .60*(i/m); w = .34+.20*i/m
                for s in (-1, 1): t = math.radians(spin+k*120)+sw+s*w; V.append((r*q*math.cos(t), r*q*math.sin(t), -depth*.50+s*depth*.22))
            b.raw(V, [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(m)], "plastic", "#55585a", smooth=80)
        b.lathe([(r*.25, -depth), (r*.22, -depth*.25), (0, -depth*.2)], n//2, mat="plastic", color="#606365", caps="none")
        k = k0 if b.lod == 0 else min(3, k0); wr = .0035 if b.lod == 0 else .0065
        for i in range(k):
            q = r*(.20+.80*(i+.35)/k); b.lathe([(q+wr, .006), (q-wr, .0085)], n, mat="plastic", color=grille, caps="none", start=180/n)
        m = 6 if b.lod == 0 else 3; wb = .005 if b.lod == 0 else .009
        for k in range(m):
            with b.at((0, 0, .0095), (0, 0, spin+k*360/m)): b.quad((r*.14, -wb/2, .001), (r, -wb/2, 0), (r, wb/2, 0), (r*.14, wb/2, .001), "plastic", grille)
        b.lathe([(r*.18, .009), (r*.13, .014), (0, .015)], n//2, mat="plastic", color=grille, caps="none")
        b.lathe([(r*1.07, 0), (r*1.05, .010), (r*.995, .010), (r*.98, -.004)], n, mat="plastic", color=grille, caps="none", start=180/n)


def fins(b, w, h, at, rot, n):
    """옆, 뒤에 보이는 방열판과 보호 살"""
    with b.at(at, rot):
        b.quad((-w/2, 0, 0), (w/2, 0, 0), (w/2, 0, h), (-w/2, 0, h), "dark", pick(b, "#3b3f41", "#4a4e50", "#5e6263"))
        if b.lod == 0:
            for i in range(n): x = -w/2+w*(i+.5)/n; b.quad((x-.003, -.003, 0), (x+.003, -.003, 0), (x+.003, -.003, h), (x-.003, -.003, h), "alu", "#8b9092")
        for j in range(pick(b, 5, 3, 0)): z = h*(j+.5)/pick(b, 5, 3, 1); b.quad((-w/2, -.007, z-.005), (w/2, -.007, z-.005), (w/2, -.007, z+.005), (-w/2, -.007, z+.005), "plastic", "#d3d0c7")


def outdoor(b, w, d, h, fans, xs):
    """벽걸이, 스탠드용 실외기. 원점은 몸통 한가운데 바닥(발 아래)"""
    f, foot = .04, w*.31
    if b.lod == 2:
        b.box(w, d, h-f, (0, 0, f), mat="paint", color=IVORY, open="-z")
        for cx, cz, r in fans: fan(b, cx, cz, r, -d/2)
        b.box(w*.8, d*.8, f, mat="dark", color="#3a3d40", open="-z+z"); return
    for s in (-1, 1):
        b.box(.06, d+.06, .010, (s*foot, 0, f-.010), mat="galv", color="#aeb3b5")
        b.box(.05, .05, f-.010, (s*foot, -d/2+.01, 0), mat="rubber", color="#26282a", open="-z+z")
        if b.lod == 0: b.box(.05, .05, f-.010, (s*foot, d/2-.01, 0), mat="rubber", color="#26282a", open="-z+z"); bolt(b, s*foot, -d/2-.018, f, .009, .009, rot=(0, 0, 0))
    b.box(w, d-.006, .03, (0, 0, f), mat="paint", color="@#cbc8bf", bevel=.003, open="+z")
    z0, z1 = f+.034, h-.032; y = -d/2+.004
    b.box(w-.010, d-.012, z1-z0+.004, (0, .001, z0-.002), mat="paint", color=IVORY, open="-z+z-y", bevel=.004 if b.lod == 0 else 0)
    # 앞판: 팬마다 구멍 난 판, 오른쪽 압축기 칸 판
    e = .0025; zs = [z0]+[(fans[i][1]+fans[i+1][1])/2 for i in range(len(fans)-1)]+[z1]
    for i, (cx, cz, r) in enumerate(fans): plate_hole(b, -w/2+.004, xs-e, zs[i]+(e if i else 0), zs[i+1]-(e if i < len(fans)-1 else 0), cx, cz, r, pick(b, 20, 12, 10), y, "paint", IVORY); fan(b, cx, cz, r, y, spin=20+45*i)
    b.quad((xs+e, y, z0), (w/2-.004, y, z0), (w/2-.004, y, z1), (xs+e, y, z1), "paint", IVORY)
    b.quad((xs-.02, y+.008, z0), (xs+.02, y+.008, z0), (xs+.02, y+.008, z1), (xs-.02, y+.008, z1), "dark", "#2b2d2e")
    for z in zs[1:-1]: b.quad((-w/2+.006, y+.008, z-.02), (xs, y+.008, z-.02), (xs, y+.008, z+.02), (-w/2+.006, y+.008, z+.02), "dark", "#2b2d2e")
    b.box(w+.004, d+.004, .032, (0, 0, h-.032), mat="paint", color=IVORY, bevel=.007, seg=pick(b, 2, 1, 1), open="-z")
    fins(b, d*.70, z1-z0-.05, (-w/2+.002, .02, z0+.025), (0, 0, -90), 9)
    b.box(.035, .17, .25, (w/2+.012, .02, z0+.03), mat="plastic", color=IVORY, bevel=.010)
    if b.lod == 0:
        x = (xs+w/2)/2
        b.quad((x-.05, y-.001, h*.60), (x+.05, y-.001, h*.60), (x+.05, y-.001, h*.60+.075), (x-.05, y-.001, h*.60+.075), "paper", "#f1f1ec")
        for q, (c, a, z, t) in enumerate((("#3b7f57", .05, .058, .017), ("#33373a", .038, .040, .004), ("#33373a", .030, .028, .004), ("#8a8f92", .022, .014, .004))): b.quad((x-.05+(.0 if q == 0 else .010), y-.0018, h*.60+z), (x+(.05 if q == 0 else -.05+.01+2*a), y-.0018, h*.60+z), (x+(.05 if q == 0 else -.05+.01+2*a), y-.0018, h*.60+z+t), (x-.05+(.0 if q == 0 else .010), y-.0018, h*.60+z+t), "paper", c)
        for sx in (-w/2+.02, xs+.016, w/2-.02):
            for z in (z0+.018, z1-.018): bolt(b, sx, y, z, .005, .003)
        b.box(.004, .10, .03, (w/2-.003, 0, z1-.10), mat="dark", color="#3a3d3f")


@W("ac-1fan", size="M", ao=.7)
def ac1(b, lod):
    """1팬 실외기 870 x 650 x 330"""
    outdoor(b, .87, .33, .65, [(-.125, .335, .222)], .17)


@W("ac-2fan", size="M", ao=.7)
def ac2(b, lod):
    """2팬 실외기 950 x 1380 x 330"""
    outdoor(b, .95, .33, 1.38, [(-.13, .395, .235), (-.13, 1.005, .235)], .20)


@part("ac-vrf", size="M", smooth=61, ao=.8)
def acv(b, lod):
    """시스템 실외기 1240 x 1690 x 760. 위로 부는 팬 둘"""
    w, d, h = 1.24, .76, 1.69; c, z0, z1 = "@#d9d8d2", .10, 1.60
    if lod == 2:
        b.box(w, d, h-.09, (0, 0, .09), mat="paint", color=c, open="-z"); b.box(w*.94, d*.9, .09, mat="dark", color="#3a3d40", open="-z+z")
        b.quad((-w/2+.05, -d/2-.002, .80), (w/2-.05, -d/2-.002, .80), (w/2-.05, -d/2-.002, 1.52), (-w/2+.05, -d/2-.002, 1.52), "dark", "#414547")
        for s in (-1, 1):
            b.quad((s*(w/2+.002), -s*(d/2-.05), .22), (s*(w/2+.002), s*(d/2-.05), .22), (s*(w/2+.002), s*(d/2-.05), 1.52), (s*(w/2+.002), -s*(d/2-.05), 1.52), "dark", "#414547")
            with b.at((s*.30, 0, h), (-90, 0, 0)): fan(b, 0, 0, .265, 0)
        return
    for s in (-1, 1): b.box(.10, d, .06, (s*.42, 0, 0), mat="galv", color="#a9afb1", bevel=.004)
    b.box(w, d, .06, (0, 0, .05), mat="paint", color="@#bfbeb8", bevel=.004)
    for sx in (-1, 1):
        for sy in (-1, 1): b.box(.05, .05, z1-z0, (sx*(w/2-.025), sy*(d/2-.025), z0), mat="paint", color=c, bevel=.006, open="-z+z")
    b.box(w-.10, .02, .71, (0, -d/2+.012, z0), mat="paint", color=c, bevel=.004)
    b.box(w-.10, .02, .06, (0, -d/2+.012, z1-.06), mat="paint", color=c)
    fins(b, w-.10, .72, (0, -d/2+.03, .80), (0, 0, 0), 14)
    for s in (-1, 1): fins(b, d-.10, z1-z0-.05, (s*(w/2-.03), 0, z0+.02), (0, 0, s*90), 7)
    fins(b, w-.10, z1-z0-.05, (0, d/2-.03, z0+.02), (0, 0, 180), 0)
    b.box(w+.004, d+.004, .05, (0, 0, z1), mat="paint", color=c, bevel=.008)
    for s in (-1, 1):
        b.lathe([(.300, z1+.049), (.292, h), (.266, h), (.266, h-.03)], pick(b, 20, 12, 8), (s*.30, 0, 0), mat="paint", color=c, caps="none", start=180/pick(b, 20, 12, 8))
        with b.at((s*.30, 0, h-.006), (-90, 0, 0)): fan(b, 0, 0, .268, 0, .034, "#c9c8c2", 30+s*20, 4)
    if lod == 0:
        for s in (-1, 1):
            b.box(.11, .012, .03, (s*.30, -d/2-.002, .62), mat="plastic", color="#3a3d3f", bevel=.004)
            for z in (.16, .74): bolt(b, s*.54, -d/2+.002, z, .006, .003)
        b.box(.004, .006, .66, (0, -d/2+.001, z0+.01), mat="dark", color="#5a5d5e")
        for i in range(3): b.box(.09, .012, .05, (-.12+.12*i, -d/2+.003, .13), mat="dark", color="#4a4d4e")


@W("ac-bracket", size="S", stretch="x")
def acb(b, lod):
    """벽 받침대: ㄱ형강 팔 둘. 폭(size x)은 실외기 발 간격. 원점은 윗면"""
    c = "#a3a9ab"; t = .004
    for s in (0, 1):
        b.anchor(s)
        if lod == 2:
            b.quad((-.02, -.46, 0), (.02, -.46, 0), (.02, 0, 0), (-.02, 0, 0), "galv", c); b.quad((-.02, -.44, -.03), (.02, -.44, -.03), (.02, -.44, 0), (-.02, -.44, 0), "galv", c)
            for q in (-1, 1): b.raw([(q*.015, -.44, -.03), (q*.015, 0, -.36), (q*.015, 0, -.32), (q*.015, -.42, 0)][::q], [[0, 1, 2, 3]], "galv", c)
            continue
        b.box(.04, .47, t, (0, -.235, -t), mat="galv", color=c); b.box(t, .47, .04, (-.018, -.235, -.04), mat="galv", color=c)
        b.box(.04, t, .40, (0, -.002, -.40), mat="galv", color=c); b.box(t, .04, .40, (-.018, -.02, -.40), mat="galv", color=c)
        L = math.hypot(.38, .33); b.box(t, L, .035, (-.013, -.205, -.215), (-math.degrees(math.atan2(.33, .38)), 0, 0), mat="galv", color=c, center=True)
        if lod == 0:
            for z in (-.07, -.34): bolt(b, .006, -.004, z, .010, .008)
            bolt(b, 0, -.40, 0, .009, .010, rot=(0, 0, 0)); bolt(b, 0, -.14, 0, .009, .010, rot=(0, 0, 0))
    if lod < 2:
        for y in (-.045, -.44): bar(b, (0, 0), (1, 0), y-.015, y+.015, -.008, -.004, "galv", c)
    b.anchor()


@W("ac-rack", size="S")
def acr(b, lod):
    """창 밖에 매다는 실외기 난간 틀 1000 x 480 x 820(안에 1팬 실외기가 앉는다). 원점은 바닥 살 윗면"""
    c = "@#d5d8d9"; w, d, h = 1.02, .50, .80; r = .012
    def rod(p, q, n=4, rr=r): tube(b, [p, q], rr, n, "plastic", c)
    X, Y = w/2-r, -d+r
    if lod == 2:
        for z in (0, h): b.quad((-X, Y, z-.011), (X, Y, z-.011), (X, Y, z+.011), (-X, Y, z+.011), "plastic", c)
        for i in range(9): x = -X+2*X*i/8; q = .008 if i % 8 else .011; b.quad((x-q, Y, 0), (x+q, Y, 0), (x+q, Y, h), (x-q, Y, h), "plastic", c)
        for s in (-1, 1):
            for z in (0, h): b.raw([(s*X, Y, z-.011), (s*X, 0, z-.011), (s*X, 0, z+.011), (s*X, Y, z+.011)][::-s], [[0, 1, 2, 3]], "plastic", c)
        for y in (-.15, -.35): b.quad((-X, y-.03, 0), (X, y-.03, 0), (X, y+.03, 0), (-X, y+.03, 0), "plastic", c)
        return
    n = pick(b, 6, 4, 4)
    for z in (0, h): tube(b, [(-X, 0, z), (-X, Y, z), (X, Y, z), (X, 0, z)], r, n, "plastic", c)
    for i in range(pick(b, 9, 9, 6)): x = -X+2*X*i/8; rod((x, Y, 0), (x, Y, h), pick(b, 5, 3, 3), .008 if i % 8 else r)
    for s in (-1, 1):
        for y in (-.02, -d*.36, -d*.68): rod((s*X, y, 0), (s*X, y, h), pick(b, 5, 3, 3), .008 if y < -.03 else r)
    for y in (-.10, -.20, -.30, -.40): b.box(w-.03, .03, .004, (0, y, -.004), mat="plastic", color=c)
    if lod == 0:
        for s in (-1, 1):
            for z in (0, h): b.box(.07, .005, .07, (s*(X-.02), -.0025, z-.035), mat="plastic", color=c); bolt(b, s*(X-.035), -.005, z+.018, .007, .006)


@part("ac-base", size="XS", stretch="xy", smooth=30)
def acbase(b, lod):
    """실외기 콘크리트 받침. 비탈에서 수평을 잡는다. 폭과 높이가 늘어나고 깊이는 420. 원점은 아래 가운데"""
    c, e, d = "@#b9b5ab", .014, .21
    if lod == 2: bar(b, (0, 0), (1, 0), -d, d, (0, 0), (1, 0), "concrete", c, skip="-z"); return
    bar(b, (0, 0), (1, 0), -d, d, (0, 0), (1, -e), "concrete", c, skip="-z+z")
    V, N = [], []
    for k, z in ((0, -e), (e, 0)):
        for (x, sx), y in (((0, 1), -1), ((1, -1), -1), ((1, -1), 1), ((0, 1), 1)): V.append((sx*k, y*(d-k), z)); N.append((x, 1, .5))
    b.raw(V, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], "concrete", c, smooth=20, anchors=N)


@W("ac-tail", size="S")
def act(b, lod):
    """실외기 오른쪽 밸브에서 벽으로 들어가는 배관과 물받이 호스. 원점은 실외기 바닥 가운데 뒤의 벽(실외기 몸통 가운데는 벽에서 0.28m)"""
    n = pick(b, 6, 4, 3); c = "@#dcd8cc"; k = pick(b, 2, 2, 1)
    P = [(.44, -.27, .17), (.53, -.27, .155), (.575, -.20, .22), (.585, -.09, .36), (.585, -.045, .50), (.585, .02, .585)]
    tube(b, spline(P, k), .025, n, "fabric", c)
    if lod < 2:
        tube(b, spline([(.44, -.24, .11), (.52, -.24, .10), (.555, -.18, .18), (.545, -.08, .34), (.545, -.04, .50), (.55, .02, .57)], k), .016, n, "fabric", c)
        tube(b, spline([(.36, -.22, .05), (.40, -.20, -.02), (.42, -.10, -.12), (.42, -.025, -.24), (.42, -.018, -.50)], k), .009, pick(b, 5, 3, 3), "plastic", "#b9bcb8")
        b.lathe([(.062, 0), (.058, .012), (.020, .016)], pick(b, 12, 8, 6), (.568, 0, .575), F, "plastic", IVORY, caps="none")
    if lod == 0:
        for t in (.34, .47): b.lathe([(.045, 0), (.047, .008), (.045, .016)], 8, (.567, -.075+(t-.34)*.25, t), mat="fabric", color="@#b9b5a8", caps="none")


@W("ac-line", size="XS", stretch="xy")
def acl(b, lod):
    """테이프로 감은 냉매 배관 두 줄(세로, 길이 size y)"""
    c = "@#d9d5c9"
    if lod == 2:
        b.raw([(-.05, 0, 0), (-.03, -.055, 0), (.045, -.05, 0), (.055, 0, 0)]*2, [[i, i+1, i+5, i+4] for i in range(3)], "fabric", c, smooth=80, anchors=[(.5, 0, .5)]*4+[(.5, 1, .5)]*4); return
    n = pick(b, 8, 5, 3)
    for x, r in ((-.022, .026), (.030, .018)):
        zs = [0, .12, .27, .43, .58, .74, .88, 1] if lod == 0 else [0, 1]; V, N = [], []
        for j, z in enumerate(zs):
            q = r*(1+.09*((j*7) % 3-1))*(1 if lod == 0 else 1.02); o = .004*math.sin(j*2.3+x*50)*(lod == 0)
            for i in range(n): a = 2*math.pi*i/n; V.append((x+o+q*math.cos(a), -(r+.010)+q*math.sin(a), 0)); N.append((.5, z, .5))
        b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(len(zs)-1) for i in range(n)], "fabric", c, smooth=80, anchors=N)
    for z in (.18, .66):
        b.anchor(.5, z); b.raw([(-.066, -.001, -.010), (-.050, -.052, -.010), (-.022, -.064, -.010), (.034, -.050, -.010), (.056, -.030, -.010), (.066, -.001, -.010)]+[(-.066, -.001, .010), (-.050, -.052, .010), (-.022, -.064, .010), (.034, -.050, .010), (.056, -.030, .010), (.066, -.001, .010)], [[i, i+1, i+7, i+6] for i in range(5)], "galv", GALV)
    b.anchor()


@W("ac-trunk", size="XS", stretch="xy")
def actr(b, lod):
    """냉매 배관 커버(플라스틱 몰딩 77 x 64, 세로)"""
    c = "@#e9e5dc"; p = [(-.0385, 0), (-.034, -.050), (-.022, -.064), (.022, -.064), (.034, -.050), (.0385, 0)]
    if lod == 2: ext(b, [p[0], (-.028, -.058), (.028, -.058), p[5]], "z", (0, 0), (1, 0), "plastic", c, closed=False, smooth=80); return
    ext(b, p, "z", (0, .071 if lod == 0 else 0), (1, -.071), "plastic", c, closed=False, smooth=50)  # 이음 덮개 속에 든 끝은 그늘 값이 검어 긴 면이 물든다. 덮개 밖에서 시작한다
    q = [(x*1.10, y*1.06) for x, y in p]
    for z in ((0, .5, 1) if lod == 0 else (1,)):
        o = (0, .07) if z == 0 else (-.035, .035) if z == .5 else (-.07, 0)
        ext(b, q, "z", (z, o[0]), (z, o[1]), "plastic", c, closed=False, caps="01", smooth=50)


@W("ac-drain", size="XS", stretch="xy", cast=False)
def acd(b, lod):
    """물받이 호스. 아래 끝이 앞으로 휘어 바닥에 닿는다"""
    n = pick(b, 6, 4, 3); r = .010; c = "#c3c5bf"; V, N = [], []; P = [(0, -.10, 0, .012), (0, -.055, 0, .016), (.004, -.020, 0, .07), (-.006, -.014, .35, 0), (.005, -.014, .7, 0), (0, -.014, 1, 0)] if lod < 2 else [(0, -.016, 0, 0), (0, -.016, 1, 0)]
    for j, (x, y, z, o) in enumerate(P):
        for i in range(n): a = 2*math.pi*i/n; up = j < 2 and lod < 2; V.append((x+r*math.cos(a), y+(0 if up else r*math.sin(a)), o+(r*math.sin(a) if up else 0))); N.append((.5, z, .5))
    b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(len(P)-1) for i in range(n)], "plastic", c, smooth=80, anchors=N)


# ── 홈통, 배관 ─────────────────────────
@W("dp-round", size="XS", stretch="xy")
def dpr(b, lod):
    """원형 선홈통 한 층(바깥지름 114). 위 끝에 이음 고리, 고정 띠 둘. 벽과 30mm"""
    r = .057; y = -(r+.03); c = "@#d4d6d4"
    if lod == 2: ext(b, circ(r, 4, 0, y, 170, 370), "z", (0, 0), (1, 0), "paint", c, closed=False, smooth=80); return
    n = pick(b, 12, 8, 4); ext(b, circ(r, n, 0, y), "z", (0, 0), (1, 0), "paint", c)
    stack(b, [(r, -.085), (r+.006, -.078), (r+.006, -.004), (r, .001)], n, 0, y, 1, "paint", c)
    for z in (.2, .72):
        if lod == 0: stack(b, [(r, -.014), (r+.004, -.013), (r+.004, .013), (r, .014)], n, 0, y, z, "galv", GALV)
        b.anchor(.5, z); b.box(.03, .032, .026, (0, -.016, -.013), mat="galv", color=GALV, open="-y+y")
        if lod == 0:
            b.box(.075, .004, .04, (0, -.002, -.020), mat="galv", color=GALV, open="+y")
            for s in (-1, 1): bolt(b, s*.027, -.004, 0, .006, .004)
    b.anchor()


@W("dp-rect", size="XS", stretch="xy")
def dpq(b, lod):
    """사각 선홈통 한 층(금속 110 x 80). 접은 이음과 고정 띠"""
    w, d, g, e = .055, .08, .025, .006; c = "@#d4d6d4"; p = [(-w, -g), (-w, -g-d+e), (-w+e, -g-d), (w-e, -g-d), (w, -g-d+e), (w, -g)]
    if lod == 2: ext(b, [(-w, -g), (-w, -g-d), (w, -g-d), (w, -g)], "z", (0, 0), (1, 0), "paint", c, closed=False); return
    ext(b, p, "z", (0, 0), (1, 0), "paint", c, closed=False, smooth=50)
    q = [(x*1.07, -g+(y+g)*1.05) for x, y in p]; ext(b, q, "z", (1, -.07), (1, 0), "paint", c, closed=False, caps="0", smooth=50)
    for z in (.22, .74):
        s = [(-w-.03, -.001), (-w-.030, -.005), (-w-.004, -.006), (-w-.004, -g-d-.004), (w+.004, -g-d-.004), (w+.004, -.006), (w+.030, -.005), (w+.03, -.001)]
        ext(b, s, "z", (z, -.012), (z, .012), "galv", GALV, closed=False, smooth=30)
        if lod == 0:
            for k in (-1, 1): b.anchor(.5, z); bolt(b, k*(w+.018), -.006, 0, .006, .004)
    b.anchor()


@W("dp-head", size="S")
def dph(b, lod):
    """루프드레인 물받이통(깔때기). 원점은 아래 구멍(선홈통 위 끝), 위에서 벽을 뚫고 나온 물구멍이 붙는다"""
    c = "@#cfd2d0"; y = -.087; t = .055
    def tier(z, w, d): return [(-w/2, -.004, z), (-w/2, -.004-d, z), (w/2, -.004-d, z), (w/2, -.004, z)]
    R = [tier(0, .13, .14), tier(.03, .13, .14), tier(.17, .30, .21), tier(.34, .30, .21)]
    V = [p for r in R for p in r]; b.raw(V, [[j*4+i, j*4+i+1, j*4+i+5, j*4+i+4] for j in range(3) for i in range(3)], "paint", c, smooth=30)
    if lod == 2: b.quad(*tier(.335, .30, .21), "dark", "#2b2d2e"); b.box(.16, .11, .09, (0, -.055, .37), mat="paint", color=c, open="+y"); return
    b.quad(*[(x, yy, .30) for x, yy, _ in tier(0, .29, .20)], "dark", "#2b2d2e")
    for s in (-1, 1): b.box(.012, .222, .03, (s*.153, -.111, .318), mat="paint", color=c, bevel=.003)
    b.box(.318, .012, .03, (0, -.217, .318), mat="paint", color=c, bevel=.003)
    b.box(.17, .13, .10, (0, -.065, .36), mat="paint", color=c, bevel=.004, open="+y"); b.quad((-.075, -.1305, .368), (.075, -.1305, .368), (.075, -.1305, .452), (-.075, -.1305, .452), "dark", "#1f2122")
    if lod == 0:
        b.box(.26, .004, .16, (0, -.002, .33), mat="paint", color=c)
        for s in (-1, 1): bolt(b, s*.11, -.004, .47)


@W("dp-foot", size="S", ground=True)
def dpf(b, lod):
    """선홈통 바닥 엘보와 콘크리트 물받이 돌. 원점은 바닥. 위 끝 높이 0.42"""
    r, y = .057, -.087; c = "@#d4d6d4"; n = pick(b, 12, 8, 5)
    tube(b, [(0, y, .42), (0, y, .20), (0, y-.03, .135), (0, y-.09, .095), (0, y-.17, .085)] if lod < 2 else [(0, y, .42), (0, y, .15), (0, y-.17, .085)], r, n, "paint", c)
    if lod < 2:
        b.lathe([(r, .33), (r+.007, .335), (r+.007, .415), (r, .42)], n, (0, y, 0), mat="paint", color=c, caps="none")
        with b.at((0, y-.172, .0845), (97, 0, 0)): b.lathe([(r, -.004), (r-.006, -.004), (r-.006, -.05), (0, -.05)], n, mat="dark", color="#232526", caps="none")
    V = [(-.17, -.17, 0), (.17, -.17, 0), (.17, -.62, 0), (-.17, -.62, 0), (-.16, -.18, .075), (.16, -.18, .075), (.16, -.60, .05), (-.16, -.60, .05), (-.11, -.20, .072), (.11, -.20, .072), (.11, -.60, .046), (-.11, -.60, .046), (-.09, -.22, .03), (.09, -.22, .03), (.09, -.60, .012), (-.09, -.60, .012)]
    f = [[0, 1, 5, 4], [1, 2, 6, 5], [3, 0, 4, 7], [4, 5, 9, 8], [5, 6, 10, 9], [7, 4, 8, 11], [8, 9, 13, 12], [9, 10, 14, 13], [11, 8, 12, 15], [12, 13, 14, 15], [2, 3, 15, 14], [2, 14, 10, 6], [15, 3, 7, 11]]
    b.raw(V, [q[::-1] for q in f], "concrete", "#b5b1a7", smooth=30)


@W("gutter", size="S", stretch="x")
def gut(b, lod):
    """처마 물받이(금속 상자형 120 x 110). 원점은 뒤 윗면 아래"""
    c = "@#c9ccca"; p = [(0, .11), (0, .004), (-.004, 0), (-.105, 0), (-.118, .012), (-.126, .098), (-.134, .104), (-.134, .114), (-.122, .114)]
    if lod == 2: ext(b, [(0, .11), (0, 0), (-.11, 0), (-.13, .112)][::-1], "x", (0, 0), (1, 0), "paint", c, closed=False); flat(b, (0, 0), (1, 0), .10, .112, -.128, "paint", c); return
    ext(b, p[::-1], "x", (0, 0), (1, 0), "paint", c, closed=False, smooth=50)
    ext(b, [(-.004, .10), (-.010, .010), (-.110, .012), (-.122, .112)], "x", (0, 0), (1, 0), "paint", "@#9da19f", closed=False, smooth=30)
    for i in range(pick(b, 6, 3, 0)): b.anchor((i+.5)/pick(b, 6, 3, 1)); b.box(.022, .13, .004, (0, -.066, .110), mat="galv", color=GALV)
    b.anchor(1); b.raw([(0, y*1.03-.001, z*1.02-.003) for y, z in p[:7]]+[(-.05, y*1.03-.001, z*1.02-.003) for y, z in p[:7]], [[i, i+1, i+8, i+7] for i in range(6)], "paint", c, smooth=50) if lod == 0 else None; b.anchor()


@W("pipe", size="XS", stretch="xy")
def pip_(b, lod):
    """노출 강관(바깥지름 48.6, 세로). 가스는 노랑, 소방은 빨강, 물은 회색으로 물들인다"""
    r, y = .0243, -.052; c = "@#ffffff"
    if lod == 2: ext(b, circ(r, 2, 0, y, 180, 360), "z", (0, 0), (1, 0), "paint", c, closed=False, smooth=100); return
    n = pick(b, 9, 6, 3); ext(b, circ(r, n, 0, y), "z", (0, 0), (1, 0), "paint", c)
    if lod == 0: stack(b, [(r, -.05), (r+.006, -.044), (r+.006, -.006), (r, 0)], n, 0, y, 1, "paint", c)
    b.anchor(.5, .5); b.box(.09, .028, .022, (0, -.014, -.011), mat="galv", color=GALV, open="+y")
    if lod == 0: b.raw([(x, yy, z) for z in (-.004, .004) for x, yy in [(-.032, -.028)]+[(q[0]*1.25, y+(q[1]-y)*1.25) for q in circ(r, 5, 0, y, 180, 360)]+[(.032, -.028)]], [[i, i+1, i+9, i+8] for i in range(7)], "stainless", STEEL)
    b.anchor()


@W("pipe-elbow", size="XS")
def pel(b, lod):
    """노출 강관이 벽으로 꺾여 들어가는 끝. 원점은 관이 올라오다 꺾이는 높이의 벽"""
    r, y, R = .0243, -.052, .052; n = pick(b, 9, 6, 3); m = pick(b, 5, 3, 2)
    P = [(0, y, -.09)]+[(0, y+R-R*math.cos(math.radians(90*i/m)), -R+R*math.sin(math.radians(90*i/m))) for i in range(m+1)]+[(0, .01, 0)]
    tube(b, P, r, n, "paint", "@#ffffff")
    if lod < 2: b.lathe([(r+.004, -.10), (r+.004, -.05), (r, -.046)], n, (0, y, 0), mat="paint", color="@#ffffff", caps="none"); b.lathe([(.046, 0), (.043, .006), (r, .008)], n, (0, 0, 0), F, "paint", "@#ffffff", caps="none")


@W("gas-meter", size="M")
def gas(b, lod):
    """도시가스 계량기와 밸브, 노란 배관. 바닥에서 올라온 관(왼쪽)이 계량기를 지나 오른쪽 위로 나간다. 계량기 가운데 높이 1.75"""
    Y, r, y = "#e3b11f", .0205, -.12; n = pick(b, 6, 4, 3); g = "#d2d3cc"
    if lod == 2:
        b.box(.25, .17, .30, (0, -.13, 1.55), mat="paint", color=g)
        for P in ([(-.24, y, 0), (-.24, y, 1.98), (-.065, y, 1.98), (-.065, y, 1.85)], [(.065, y, 1.85), (.065, y, 1.98), (.24, y, 1.98), (.24, y, 2.35)]): tube(b, P, r, 3, "paint", Y)
        return
    L = [(-.24, y, 0), (-.24, y, 1.93), (-.225, y, 1.975), (-.18, y, 1.985), (-.11, y, 1.985), (-.075, y, 1.97), (-.065, y, 1.93), (-.065, y, 1.84)]; tube(b, L, r, n, "paint", Y)
    tube(b, [(-x, q, z) for x, q, z in L[3:][::-1]]+[(.22, y, 1.985), (.24, y, 2.02), (.24, y, 2.35)], r, n, "paint", Y)
    # 몸통: 눌러 만든 앞뒤 껍데기와 테
    b.box(.25, .15, .27, (0, y-.01, 1.55), mat="paint", color=g, bevel=.028, seg=pick(b, 2, 1, 1)); b.box(.272, .012, .292, (0, y-.01, 1.539), mat="paint", color=g, bevel=.004)
    b.box(.12, .012, .055, (0, y-.088, 1.72), mat="plastic", color="#2c2f31", bevel=.003); b.box(.10, .03, .03, (0, y-.01, 1.82), mat="paint", color=g)
    for s in (-1, 1): b.lathe([(.030, 0), (.030, .035), (r, .045)], 6 if lod == 0 else 5, (s*.065, y, 1.825), mat="paint", color="#c79a1a", caps="none", smooth=30)
    # 볼 밸브와 손잡이
    for z in (1.18, 1.70):
        b.lathe([(r, -.055), (.029, -.05), (.029, -.028), (.036, -.022), (.036, .022), (.029, .028), (.029, .05), (r, .055)] if lod == 0 else [(r, -.055), (.034, -.03), (.034, .03), (r, .055)], n, (-.24, y, z), mat="paint", color="#d8a81d", caps="none")
        b.box(.020, .008, .13, (-.24, y-.048, z-.012), mat="paint", color="#e8c02c" if z > 1.3 else "#b3261e", bevel=.002); b.cyl(.008, .02, (-.24, y-.03, z), F, "stainless", STEEL, n=5)
    # 받침
    for x, z in ((-.24, .55), (-.24, 1.45), (.24, 2.18)):
        b.box(.05, .10, .03, (x, -.05, z), mat="galv", color=GALV); b.box(.09, .005, .06, (x, -.0025, z-.015), mat="galv", color=GALV)
    b.box(.32, .004, .04, (0, -.012, 1.90), mat="galv", color=GALV)
    if lod == 0:
        for i in range(5): b.quad((-.045+.019*i, y-.0945, 1.737), (-.031+.019*i, y-.0945, 1.737), (-.031+.019*i, y-.0945, 1.758), (-.045+.019*i, y-.0945, 1.758), "paper", "#e9e9e4" if i < 4 else "#c9372c")
        b.quad((-.07, y-.0862, 1.60), (.07, y-.0862, 1.60), (.07, y-.0862, 1.68), (-.07, y-.0862, 1.68), "paper", "#eceae2"); b.quad((-.07, y-.0868, 1.663), (.07, y-.0868, 1.663), (.07, y-.0868, 1.68), (-.07, y-.0868, 1.68), "paper", "#d9a81e")


# ── 환기 ─────────────────────────
@W("vent-cap", size="XS")
def vcap(b, lod):
    """둥근 후드캡(스테인리스, 바깥지름 160). 아래쪽이 트여 있다. 원점은 가운데 높이의 벽"""
    n = pick(b, 14, 9, 6); c = "#c3c7c9"
    if lod == 2: b.lathe([(.088, 0), (.074, .075), (0, .095)], n, (0, 0, 0), F, "stainless", c, caps="none", start=30); return
    b.lathe([(.095, 0), (.095, .004), (.080, .006), (.080, .045), (.070, .078), (.040, .100), (0, .106)], n, (0, 0, 0), F, "stainless", c, caps="none", smooth=50)
    b.quad((-.052, -.012, -.0815), (.052, -.012, -.0815), (.052, -.074, -.0705), (-.052, -.074, -.0705), "dark", "#1c1e1f", two=True)
    if lod == 0:
        for i in range(5): y = -.018-.011*i; b.quad((-.05, y, -.0835+.0018*i), (.05, y, -.0835+.0018*i), (.05, y-.003, -.0835+.0018*i), (-.05, y-.003, -.0835+.0018*i), "stainless", c, two=True)
        for a in (45, 135, 225, 315): bolt(b, .088*math.cos(math.radians(a)), -.004, .088*math.sin(math.radians(a)), .004, .002)


@W("vent-fan", size="S")
def vfan(b, lod):
    """벽 환풍기 바깥 셔터 330 x 330: 살짝 들린 날개 여섯. 원점은 아래 가운데"""
    w, h, c = .34, .34, "@#dfe0dc"
    if lod == 2: b.box(w, .05, h, (0, -.025, 0), mat="plastic", color=c, open="+y"); b.quad((-w/2+.03, -.051, .03), (w/2-.03, -.051, .03), (w/2-.03, -.051, h-.03), (-w/2+.03, -.051, h-.03), "plastic", "#a3a5a2"); return
    for s in (-1, 1): b.box(.028, .055, h, (s*(w/2-.014), -.0275, 0), mat="plastic", color=c, open="+y")
    for z in (0, h-.028): b.box(w-.056, .055, .028, (0, -.0275, z), mat="plastic", color=c, open="+y+x-x")
    b.quad((-w/2+.02, -.006, .02), (w/2-.02, -.006, .02), (w/2-.02, -.006, h-.02), (-w/2+.02, -.006, h-.02), "dark", "#222425")
    for i in range(6):
        z = .034+i*.046; t = .020+.004*((i*5) % 3); b.quad((-w/2+.03, -.020-t, z), (w/2-.03, -.020-t, z), (w/2-.03, -.016, z+.050), (-w/2+.03, -.016, z+.050), "plastic", c)
        if lod == 0: b.quad((-w/2+.03, -.012-t, z), (w/2-.03, -.012-t, z), (w/2-.03, -.020-t, z), (-w/2+.03, -.020-t, z), "plastic", "#b7b9b5", two=True)
    if lod == 0:
        for sx in (-1, 1):
            for z in (.014, h-.014): bolt(b, sx*(w/2-.014), -.055, z, .005, .002)


@W("louver", size="S", stretch="xy")
def louv(b, lod):
    """사각 환기 루버. 틀 50mm, 빗날 14장"""
    c = "@#c6c9c9"; f, d = .05, .045
    if lod == 2:
        flat(b, (0, 0), (1, 0), (0, 0), (1, 0), -d, "paint", c)
        for k in range(6): z = (k+.5)/6; flat(b, (0, f), (1, -f), (z, -.007+f*(1-2*z)), (z, .007+f*(1-2*z)), -d-.002, "dark", "#6d7071")
        for s in (0, 1): bar(b, (s, 0), (s, 0), -d, 0, (0, 0), (1, 0), "paint", c, skip="-y+y+z-z"+("+x" if s == 0 else "-x"))
        bar(b, (0, 0), (1, 0), -d, 0, (1, 0), (1, 0), "paint", c, skip="-y+y-z-x+x"); return
    for s, x0, x1 in ((0, 0, f), (1, -f, 0)): bar(b, (s, x0), (s, x1), -d, 0, (0, 0), (1, 0), "paint", c, skip="+y")
    for z, z0, z1 in ((0, 0, f), (1, -f, 0)): bar(b, (0, f), (1, -f), -d, 0, (z, z0), (z, z1), "paint", c, skip="+y+x-x")
    flat(b, (0, f-.01), (1, .01-f), (0, f-.01), (1, .01-f), -.004, "dark", "#1e2021"); m = pick(b, 14, 14, 0)
    for i in range(m):
        z0, z1 = (i+.10)/m, (i+1.02)/m; g = lambda z: f*(1-2*z)  # 날 끝은 틀 안쪽 비율 자리
        b.raw([(f, -d+.004, g(z0)), (-f, -d+.004, g(z0)), (-f, -.010, g(z1)), (f, -.010, g(z1))], [[0, 1, 2, 3]], "paint", c, anchors=[(0, z0, .5), (1, z0, .5), (1, z1, .5), (0, z1, .5)])
        if lod == 0: b.raw([(f, -d+.004, g(z0)-.007), (-f, -d+.004, g(z0)-.007), (-f, -d+.004, g(z0)), (f, -d+.004, g(z0))], [[0, 1, 2, 3]], "paint", c, anchors=[(0, z0, .5), (1, z0, .5), (1, z0, .5), (0, z0, .5)])
    if lod == 0:
        for s in (0, 1):
            for z in (0, 1): b.anchor(s, z); bolt(b, .025*(1-2*s), -d, .025*(1-2*z), .006, .003)
        b.anchor()


@W("duct-rise", size="S", stretch="xyz")
def drise(b, lod):
    """주방 배기 덕트(아연도 각형) 한 토막. 위 끝에 플랜지. 원점은 깊이 가운데"""
    c = "#b4babc"
    if lod == 2: bar(b, (0, 0), (1, 0), (0, 0), (1, 0), (0, 0), (1, 0), "galv", c, skip="+z-z+y"); return
    # 면마다 가운데가 6mm 부푼 네 삼각(철판을 X 로 접은 자국)
    for ax in range(4):
        q = [(0, 0), (1, 0), (1, 1), (0, 1)][ax]; r = [(1, 0), (1, 1), (0, 1), (0, 0)][ax]; m = ((q[0]+r[0])/2, (q[1]+r[1])/2); n = [(0, -.006), (.006, 0), (0, .006), (-.006, 0)][ax]
        if ax == 2 and lod: continue
        V = [(0, 0, 0), (0, 0, 0), (0, 0, -.036), (0, 0, -.036), (n[0], n[1], 0)]; N = [(q[0], 0, q[1]), (r[0], 0, r[1]), (r[0], 1, r[1]), (q[0], 1, q[1]), (m[0], .5, m[1])]
        b.raw(V, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], "galv", c, smooth=1, anchors=N)
    t = .035
    for z0, z1 in ((-.034, -.019), (-.015, 0)): bar(b, (0, -t), (1, t), (0, -t), (1, t), (1, z0), (1, z1), "galv", "#a4abad")
    if lod == 0:
        for x in (.12, .5, .88): b.anchor(x, 1, 0); bolt(b, 0, -t-.001, -.017, .009, .006)
        for z in (.3,): bar(b, (0, -.05), (1, .05), (0, -.045), (0, -.041), (z, -.02), (z, .02), "galv", GALV); [bar(b, (s, -.05 if s == 0 else .046), (s, -.046 if s == 0 else .05), (0, -.041), (1, .10), (z, -.02), (z, .02), "galv", GALV) for s in (0, 1)]
        b.anchor()


@W("duct-bend", size="S")
def dbend(b, lod):
    """각형 덕트 엘보 450 x 400. 벽(또는 입)에서 앞으로 나와 위로 꺾인다. 원점은 벽 쪽 입의 아래 가운데, 위 끝은 y=-0.30, z=0.75. 뒤집으면 위쪽 토출구"""
    w, d, c = .45, .40, "#b4babc"; m = pick(b, 3, 2, 2); V = []; cy, cz, R0, R1 = -.08, .47, .02, .42  # 굽이 중심(위쪽)
    P = [((0, 0), (0, .40))]
    for i in range(m+1):
        a = math.radians(90*i/m); s, k = math.sin(a), math.cos(a); P.append(((cy-R1*s, cz-(R1+.05)*k), (cy-R0*s, cz-(R0+.05)*k)))
    P[-1] = ((-.50, .47), (-.10, .47)); P.append(((-.50, .75), (-.10, .75)))
    for (y0, z0), (y1, z1) in P: V += [(-w/2, y0, z0), (w/2, y0, z0), (w/2, y1, z1), (-w/2, y1, z1)]
    b.raw(V, [[j*4+i, j*4+(i+1) % 4, (j+1)*4+(i+1) % 4, (j+1)*4+i] for j in range(len(P)-1) for i in range(4)], "galv", c, smooth=40)
    if lod == 2: b.quad((-w/2, -.50, .749), (w/2, -.50, .749), (w/2, -.10, .749), (-w/2, -.10, .749), "galv", c)
    b.quad((-w/2+.01, -.004, .01), (-w/2+.01, -.004, .39), (w/2-.01, -.004, .39), (w/2-.01, -.004, .01), "dark", "#1d1f20")
    if lod == 2: return
    for z in (.735,): b.box(w+.07, d+.07, .015, (0, -.30, z), mat="galv", color="#a4abad", open="-z" if lod else "")
    for q in ((-w/2-.018, 0), (w/2+.018, 0)): b.box(.036, .012, .47, (q[0], -.006, -.035), mat="galv", color="#a4abad")
    for z in (-.035, .40): b.box(w, .012, .035, (0, -.006, z), mat="galv", color="#a4abad")
    if lod == 0:
        for x in (-.22, -.07, .07, .22):
            bolt(b, x, -.012, .418, .008, .006)
        for i in range(9): x = -w/2+.045*(i+1); b.quad((x+.0015, .0005, .02), (x-.0015, .0005, .02), (x-.0015, .0005, .38), (x+.0015, .0005, .38), "galv", c)


@W("duct-fan", size="M")
def dfan(b, lod):
    """배기 팬 상자 800 x 620 x 620. 벽 받침 위에 앉고 위로 덕트가 이어진다. 원점은 상자 바닥 높이의 벽"""
    c = "#b7bdbf"; w, d, h = .80, .56, .62; y = -.36
    if lod == 2: b.box(w, d, h, (0, y, 0), mat="galv", color=c, open="+y"); b.box(w, .50, .05, (0, -.30, -.05), mat="galv", color="#9aa1a3", open="+y"); return
    b.box(w, d, h, (0, y, 0), mat="galv", color=c, bevel=.004)
    b.box(.42, .012, .46, (-.12, y-d/2-.004, .08), mat="galv", color="#c2c8ca", bevel=.003)
    b.box(.26, .16, .22, (.24, y-d/2-.075, .10), mat="paint", color="#6b7f8a", bevel=.02, seg=pick(b, 2, 1, 1))
    b.box(.49, .44, .06, (0, -.30, h), mat="rubber", color="#2b2d2e", open="-z+z"); b.box(.52, .47, .015, (0, -.30, h+.06), mat="galv", color="#a4abad")
    for s in (-1, 1):
        b.box(.045, .64, .045, (s*.30, -.32, -.075), mat="galv", color="#a3a9ab"); b.box(.045, .045, .42, (s*.30, -.0225, -.495), mat="galv", color="#a3a9ab")
        L = math.hypot(.52, .36); b.box(.006, L, .04, (s*.30, -.29, -.27), (-math.degrees(math.atan2(.36, .52)), 0, 0), mat="galv", color="#a3a9ab", center=True)
        for q in (-.12, -.56): b.cyl(.03, .03, (s*.30, q, -.03), mat="rubber", color="#26282a", n=pick(b, 8, 5, 4), caps="none")
    if lod == 0:
        for x in (-.31, .07):
            for z in (.11, .51): bolt(b, x, y-d/2-.010, z, .008, .006)
        for i in range(5): b.box(.27, .008, .006, (.24, y-d/2-.156, .13+.035*i), mat="paint", color="#566872")
        tube(b, [(.24, y-d/2-.10, .32), (.24, y-d/2-.10, .42), (.34, y-d/2-.02, .47), (.41, y-.10, .47), (.41, -.02, .47)], .011, 5, "rubber", "#2b2d2e")
        for x in (-.02, .02): b.quad((-.36+x*0, y-d/2-.0012, .575), (-.20, y-d/2-.0012, .575), (-.20, y-d/2-.0012, .60), (-.36, y-d/2-.0012, .60), "paper", "#e8e6dc")


# ── 창 둘레 ─────────────────────────
@W("sill", size="XS", stretch="x")
def sill(b, lod):
    """창대석. 원점은 창 아래 모서리의 벽. 앞으로 55mm, 아래로 70mm"""
    c = "@#cfcbc2"
    if lod == 2: ext(b, [(.10, .008), (-.055, -.004), (-.055, -.07), (0, -.07)], "x", (0, 0), (1, 0), "granite", c, closed=False); return
    p = [(.12, .010), (-.050, -.004), (-.055, -.009), (-.055, -.066), (-.051, -.070), (-.034, -.070), (-.030, -.062), (-.022, -.062), (-.018, -.070), (0, -.070)] if lod == 0 else [(.12, .010), (-.055, -.005), (-.055, -.070), (0, -.070)]
    ext(b, p, "x", (0, 0), (1, 0), "granite", c, closed=False, smooth=50)
    for s in (0, 1): b.raw([(0, 0, .002), (0, -.055, -.004), (0, -.055, -.070), (0, 0, -.070)][::1 if s else -1], [[0, 1, 2, 3]], "granite", c, anchors=[(s, 0, .5)]*4)


@W("drip", size="XS", stretch="x", cast=False)
def drip(b, lod):
    """창 위 물끊기(알루미늄 절곡판). 원점은 창 위 모서리의 벽"""
    c = "@#b9bdbe"; p = [(-.001, .06), (-.003, .012), (-.055, 0), (-.057, -.016)]
    ext(b, p if lod < 2 else [p[1], p[2], p[3]], "x", (0, -.03), (1, .03), "alu", c, closed=False, smooth=30)
    if lod == 0:
        ext(b, [(-.054, -.016), (-.052, -.003), (-.001, .009)], "x", (0, -.03), (1, .03), "alu", c, closed=False)
        for i in range(4): b.anchor((i+.5)/4); bolt(b, 0, -.002, .042, .005, .003)
        b.anchor()


@W("guard", size="S", stretch="xy", cast=False)
def guard(b, lod):
    """방범창(스테인리스 각관 틀, 세로 봉 13). 벽에서 60mm. 원점은 창 아래 모서리"""
    c = "#c4c8ca"; o, y0, y1 = .03, -.074, -.052; f = .022
    if lod == 2:
        for i in range(7): x = (i+.5)/7; bar(b, (x, -.010), (x, .010), y0, y0, (0, -o), (1, o), "stainless", c, skip="+y+x-x+z-z")
        for z, q in ((0, -o), (.5, 0), (1, o)): flat(b, (0, -o), (1, o), (z, q-.011), (z, q+.011), y0-.001, "stainless", c)
        return
    for s in (0, 1): k = o if s else -o; bar(b, (s, k-f/2), (s, k+f/2), y0, y1, (0, -o), (1, o), "stainless", c, skip="+y")
    for z, q in ((0, -o), (.5, 0), (1, o)): bar(b, (0, -o), (1, o), y0+.004, y1-.002, (z, q-f/2), (z, q+f/2), "stainless", c, skip="+y+x-x")
    for i in range(13): x = (i+.5)/13; bar(b, (x, -.0065), (x, .0065), y0+.002, y1-.006, (0, -o), (1, o), "stainless", c, skip="+y+z-z")
    for s in (0, 1):
        for z in (.08, .92): b.anchor(s, z); k = o if s else -o; b.box(.02, .055, .02, (k, -.0275, 0), mat="stainless", color=c, open="+y-y"); b.box(.05, .003, .05, (k, -.0015, -.015), mat="stainless", color=c, open="+y") if lod == 0 else None
    b.anchor()


@W("screen", size="XS", stretch="xy", cast=False)
def screen(b, lod):
    """방충망 한 짝(알루미늄 틀 28mm, 짙은 망). 원점은 창 유리 바로 앞면 아래 가운데"""
    c = "@#c9cccc"; f, d = .028, .018
    flat(b, (0, f*.6), (1, -f*.6), (0, f*.6), (1, -f*.6), -.006, "fabric", "#7d868a")
    if lod == 2:
        for s in (0, 1): flat(b, (s, 0 if s == 0 else -f), (s, f if s == 0 else 0), (0, 0), (1, 0), -d, "alu", c)
        return
    for s, x0, x1 in ((0, 0, f), (1, -f, 0)): bar(b, (s, x0), (s, x1), -d, 0, (0, 0), (1, 0), "alu", c, skip="+y")
    for z, z0, z1 in ((0, 0, f), (1, -f, 0)): bar(b, (0, f), (1, -f), -d, 0, (z, z0), (z, z1), "alu", c, skip="+y+x-x")
    if lod == 0: b.anchor(0, .45); b.box(.012, .012, .09, (.014, -d-.005, 0), mat="plastic", color="#3a3d3f"); b.anchor()


@W("shade", size="S", stretch="x")
def shade(b, lod):
    """창 위 차양 루버(알루미늄 날 여섯, 내밂 0.62). 원점은 날 높이의 벽"""
    c = "@#c3c7c8"
    for i in range(6 if lod < 2 else 3):
        y = -.12-.092*i if lod < 2 else -.15-.18*i; k = 1 if lod < 2 else 1.7
        ext(b, [(y+.036*k, .014), (y+.004, .012), (y-.036*k, -.014), (y-.002, -.004)] if lod == 0 else [(y+.036*k, .012), (y-.036*k, -.012)], "x", (0, 0), (1, 0), "alu", c, closed=lod == 0, caps="01" if lod == 0 else "", smooth=50)
        if lod: ext(b, [(y-.036*k, -.013), (y+.036*k, .011)], "x", (0, 0), (1, 0), "alu", c, closed=False)
    ext(b, [(-.60, .03), (-.64, .028), (-.64, -.028), (-.60, -.03)], "x", (0, 0), (1, 0), "alu", c, closed=lod < 2, smooth=50)
    for a in ((0, .12), (.5, 0), (1, -.12)):
        b.anchor(a[0]); x = a[1]
        if lod == 2: b.quad((x-.006, -.62, -.03), (x+.006, -.62, -.03), (x+.006, 0, -.03), (x-.006, 0, -.03), "alu", c, two=True); continue
        b.box(.010, .60, .05, (x, -.31, -.025), mat="alu", color=c); b.box(.07, .008, .16, (x, -.004, -.09), mat="alu", color=c, open="+y")
        if lod == 0:
            for z in (-.06, .04): bolt(b, x+.022, -.008, z, .007, .006)
    b.anchor()


@W("win-shutter", size="S", ao=0.6, stretch="xy")
def wsh(b, lod):
    """덧문 한 짝: 틀 60mm, 빗살 16. 원점은 아래 가운데"""
    c = "@#ffffff"; f, d = .06, .035
    if lod == 2: bar(b, (0, 0), (1, 0), -d, 0, (0, 0), (1, 0), "paint", c, skip="+y"); flat(b, (0, f), (1, -f), (0, f), (1, -f), -d-.001, "paint", "@#b4b4b4"); return
    for s, x0, x1 in ((0, 0, f), (1, -f, 0)): bar(b, (s, x0), (s, x1), -d, -.002, (0, 0), (1, 0), "paint", c, skip="+y")
    for z, z0, z1 in ((0, 0, f), (.5, -f/2, f/2), (1, -f, 0)): bar(b, (0, f), (1, -f), -d+.002, -.004, (z, z0), (z, z1), "paint", c, skip="+y+x-x")
    flat(b, (0, f), (1, -f), (0, f), (1, -f), -.004, "dark", "#303234"); m = 16
    for i in range(m):
        z0, z1 = (i+.10)/m, (i+1.02)/m; g = lambda z: f*(1-2*z); b.raw([(f, -d+.008, g(z0)), (-f, -d+.008, g(z0)), (-f, -.010, g(z1)), (f, -.010, g(z1))], [[0, 1, 2, 3]], "paint", c, anchors=[(0, z0, .5), (1, z0, .5), (1, z1, .5), (0, z1, .5)])
    if lod == 0:
        for z in (.12, .88): b.anchor(0, z); b.box(.05, .012, .035, (-.005, -d-.002, -.017), mat="iron", color="#4a4e50"); b.anchor()


@W("blind", size="XS", stretch="xy", cast=False)
def blind(b, lod):
    """유리 안쪽에 대는 버티컬 블라인드 판. 원점은 뒤쪽 면"""
    m = pick(b, 14, 7, 1); V, N, Q = [], [], []
    for i in range(m+1):
        for z in (0, 1): V.append((0, -.012 if i % 2 else 0, 0)); N.append((i/m, z, .5))
    b.raw(V, [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(m)], "blind", "@#d9d5c9", smooth=20, anchors=N)
    if lod < 2: bar(b, (0, 0), (1, 0), -.03, .01, (1, -.03), (1, 0), "alu", "#c9cccc", skip="+y")


# ── 문과 입구 ─────────────────────────
GLS, ALU = "#7d938f", "@#b7bbbc"


def leaf(b, x0, x1, y, h0, h1, w=.045, bot=.09, top=.05, col=ALU, mat="alu", d=.03):
    """알루미늄 문짝: 세로대, 가로대, 유리"""
    X0, X1 = A(x0), A(x1); p = lambda q, o: (q[0], q[1]+o)
    flat(b, p(X0, w*.7), p(X1, -w*.7), p(h0, bot*.7), p(h1, -top*.7), y-d*.45, "glass", GLS)
    if b.lod == 2:
        flat(b, X0, p(X0, w), h0, h1, y-d, mat, col); flat(b, p(X1, -w), X1, h0, h1, y-d, mat, col); flat(b, X0, X1, h0, p(h0, bot), y-d, mat, col); return
    bar(b, X0, p(X0, w), y-d, y, h0, h1, mat, col, skip="+y"); bar(b, p(X1, -w), X1, y-d, y, h0, h1, mat, col, skip="+y")
    bar(b, p(X0, w), p(X1, -w), y-d+.002, y, h0, p(h0, bot), mat, col, skip="+y+x-x-z"); bar(b, p(X0, w), p(X1, -w), y-d+.002, y, p(h1, -top), h1, mat, col, skip="+y+x-x+z")


@W("door-auto", size="M", ao=0.6, stretch="xy")
def dauto(b, lod):
    """알루미늄 유리 자동문 세트: 고정 두 짝, 미닫이 두 짝, 기계 상자, 감지기, 바닥 레일. 크기 size = 폭, 높이"""
    for s, x0, x1 in ((0, 0, .06), (1, -.06, 0)): bar(b, (s, x0), (s, x1), -.13, 0, (0, 0), (1, 0), "alu", ALU, skip="+y-z")
    bar(b, (0, .06), (1, -.06), -.155, 0, (1, -.20), (1, 0), "alu", ALU, skip="+y")
    b0, t0 = (0, .012), (1, -.20)
    leaf(b, (0, .06), (.25, .025), -.035, b0, t0); leaf(b, (.75, -.025), (1, -.06), -.035, b0, t0)
    leaf(b, (.25, -.02), (.5, -.002), -.080, b0, t0); leaf(b, (.5, .002), (.75, .02), -.080, b0, t0)
    # 유리에 붙인 부딪힘 막이 띠
    for x0, x1 in (((.25, .03), (.5, -.05)), ((.5, .05), (.75, -.03))): flat(b, x0, x1, (0, 1.12), (0, 1.17), -.0945-.0015, "paper", "#dfe5e3")
    if lod < 2:
        bar(b, (0, .06), (1, -.06), -.13, -.01, (0, 0), (0, .012), "stainless", "#aeb2b3", skip="+y-z")
        b.anchor(.5, 1); b.box(.24, .055, .06, (0, -.182, -.16), mat="plastic", color="#2a2c2e", bevel=.014); b.box(.05, .004, .02, (.0, -.211, -.142), mat="lamp", color="#b5231c"); b.anchor()
    if lod == 0:
        bar(b, (0, .06), (1, -.06), -.158, -.155, (1, -.012), (1, -.006), "dark", "#4a4d4f", skip="+y"); bar(b, (0, .06), (1, -.06), -.158, -.155, (1, -.194), (1, -.188), "dark", "#4a4d4f", skip="+y")
        for s in (-1, 1): b.anchor(.5); b.box(.012, .012, .30, (s*.030, -.116, .95), mat="rubber", color="#2a2c2e")
        b.anchor()


@W("door-glass", size="M", ao=0.6, stretch="xy")
def dglass(b, lod):
    """두 짝 여닫이 강화유리문: 스테인리스 틀, 위아래 띠쇠, 세로 손잡이, 바닥 힌지. 크기 size = 폭, 높이"""
    c = "stainless"; k = "#c2c6c7"
    for s, x0, x1 in ((0, 0, .05), (1, -.05, 0)): bar(b, (s, x0), (s, x1), -.085, 0, (0, 0), (1, 0), c, k, skip="+y-z")
    bar(b, (0, .05), (1, -.05), -.085, 0, (1, -.07), (1, 0), c, k, skip="+y+x-x")
    flat(b, (0, .04), (1, -.04), (0, 0), (1, -.05), -.012, "dark", "#17191a")
    for s in (0, 1):
        x0, x1 = ((0, .058), (.5, -.004)) if s == 0 else ((.5, .004), (1, -.058)); y = -.052
        flat(b, x0, x1, (0, .06), (1, -.10), y-.004, "glass", GLS)
        for z0, z1 in (((0, .010), (0, .105)), ((1, -.128), (1, -.078))): bar(b, x0, x1, y-.016, y+.012, z0, z1, c, k, skip="+y")
        q = -1 if s == 0 else 1; b.anchor(.5)
        if lod == 2: b.box(.032, .02, 1.10, (q*.085, y-.065, .52), mat=c, color=k, open="+y+z-z"); b.anchor(); continue
        tube(b, [(q*.085, y-.062, .50), (q*.085, y-.062, 1.62)], .016, pick(b, 9, 5, 3), c, k, caps=True)
        for z in (.70, 1.42): tube(b, [(q*.085, y-.004, z), (q*.085, y-.060, z)], .011, pick(b, 7, 4, 3), c, k)
        if lod == 0:
            b.lathe([(.024, 0), (.024, .006), (0, .008)], 12, (q*.045, y-.016, .058), F, c, "#a5aaac", caps="none")
            for z in (.70, 1.42): b.lathe([(.024, 0), (.022, .006), (.012, .007)], 10, (q*.085, y-.004, z), F, c, k, caps="none")
        b.anchor()
    if lod < 2:
        for s, o in ((0, .13), (1, -.13)): b.anchor(s); b.box(.20, .10, .004, (o, -.052, 0), mat=c, color="#a9aeb0", open="-z")
        b.anchor()
    flat(b, (0, .07), (.5, -.16), (0, 1.18), (0, 1.22), -.0575, "paper", "#dfe5e3"); flat(b, (.5, .16), (1, -.07), (0, 1.18), (0, 1.22), -.0575, "paper", "#dfe5e3")


def lever(b, x, y, z, flip=1):
    """둥근 받침과 레버 손잡이, 열쇠 구멍"""
    n = pick(b, 10, 6, 5); b.lathe([(.026, 0), (.024, .010), (0, .011)], n, (x, y, z), F, "stainless", STEEL, caps="none")
    tube(b, [(x, y-.008, z), (x, y-.054, z), (x-flip*.020, y-.060, z), (x-flip*.125, y-.057, z)], .0095, pick(b, 6, 4, 3), "stainless", STEEL, caps=True)
    if b.lod == 0: b.lathe([(.014, 0), (.013, .007), (0, .008)], 8, (x, y, z-.10), F, "stainless", "#a3a8aa", caps="none")


def steel_leaf(b, x, w, h, y, hinge, c):
    """철문 한 짝. hinge -1 왼쪽 경첩. 앞면은 y-0.045"""
    b.box(w, .045, h, (x, y-.0225, .008), mat="paint", color=c, bevel=.003 if b.lod == 0 else 0, open="+y"); f = y-.045
    if b.lod == 0:
        for z in (.22, 1.05, h-.24): b.lathe([(.0085, 0), (.0085, .10)], 6, (x+hinge*(w/2+.003), f-.004, z), mat="stainless", color="#a9aeb0")
    return f


@W("door-steel", size="M", ao=0.35)
def dsteel(b, lod):
    """철제 비상구 문 한 짝(문짝 900 x 2100, 전체 1.00 x 2.155). 손잡이, 도어 클로저, 경첩, 발판"""
    w, h = .90, 2.10; WW, H = 1.0, 2.155; c, fr = "@#d9dbd9", "@#c3c6c5"
    for s in (-1, 1): b.box(.05, .055, H, (s*.475, -.0275, 0), mat="paint", color=fr, bevel=.003 if lod == 0 else 0, open="-z+y")
    b.box(.90, .055, .05, (0, -.0275, H-.05), mat="paint", color=fr, open="+y+x-x")
    b.quad((-.45, -.002, 0), (.45, -.002, 0), (.45, -.002, 2.11), (-.45, -.002, 2.11), "dark", "#1d1f20") if lod < 2 else None
    f = steel_leaf(b, 0, w-.008, h-.012, .006, -1, c)
    if lod == 2: b.box(.13, .03, .03, (.33, f-.03, 1.0), mat="stainless", color=STEEL, open="+y"); b.box(.24, .05, .055, (-.26, f-.025, h-.10), mat="paint", color="#8f9496", open="+y"); return
    b.box(.90, .075, .012, (0, -.030, 0), mat="stainless", color="#aeb2b3", open="-z+y")
    b.quad((-.41, f-.001, .035), (.41, f-.001, .035), (.41, f-.001, .225), (-.41, f-.001, .225), "stainless", "#b9bdbe")
    lever(b, .38, f, 1.0)
    b.box(.25, .05, .055, (-.27, f-.025, h-.105), mat="paint", color="#8f9496", bevel=.006 if lod == 0 else 0, open="+y")
    if lod == 0:
        b.lathe([(.012, 0), (.012, .016), (0, .017)], 7, (-.30, f-.025, h-.05), mat="stainless", color=STEEL)
        b.box(.24, .018, .006, (-.20, f-.052, h-.036), (0, 0, -13), mat="stainless", color="#b4b8ba"); b.box(.22, .018, .006, (-.19, f-.055, h-.030), (0, 0, 12), mat="stainless", color="#b4b8ba")
        b.box(.003, .003, h-.02, (.4435, f+.002, .01), mat="dark", color="#33373a"); b.quad((.425, f-.001, .92), (.446, f-.001, .92), (.446, f-.001, 1.08), (.425, f-.001, 1.08), "stainless", "#aeb2b4")


@W("door-steel2", size="M", ao=0.35)
def dsteel2(b, lod):
    """기계실 두 짝 철문(전체 1.90 x 2.155). 아래 환기 살"""
    h = 2.10; H = 2.155; c, fr = "@#d9dbd9", "@#c3c6c5"
    for s in (-1, 1): b.box(.05, .055, H, (s*.925, -.0275, 0), mat="paint", color=fr, bevel=.003 if lod == 0 else 0, open="-z+y")
    b.box(1.80, .055, .05, (0, -.0275, H-.05), mat="paint", color=fr, open="+y+x-x")
    if lod < 2: b.quad((-.90, -.002, 0), (.90, -.002, 0), (.90, -.002, 2.11), (-.90, -.002, 2.11), "dark", "#1d1f20"); b.box(1.80, .075, .012, (0, -.030, 0), mat="stainless", color="#aeb2b3", open="-z+y")
    for s in (-1, 1):
        f = steel_leaf(b, s*.4495, .893, h-.012, .006, s, c); x = s*.45
        if lod == 2: b.quad((x-.28, f-.002, .22), (x+.28, f-.002, .22), (x+.28, f-.002, .66), (x-.28, f-.002, .66), "paint", "@#84878a"); continue
        # 환기 살 틀 0.60 x 0.48
        for z, q in ((.20, .02), (.66, .02)): b.box(.60, .014, q, (x, f-.007, z), mat="paint", color=c, open="+y")
        for t in (-1, 1): b.box(.02, .014, .44, (x+t*.29, f-.007, .22), mat="paint", color=c, open="+y+z-z")
        b.quad((x-.28, f-.001, .22), (x+.28, f-.001, .22), (x+.28, f-.001, .66), (x-.28, f-.001, .66), "dark", "#232627")
        for i in range(9): z = .226+i*.048; b.quad((x-.28, f-.014, z), (x+.28, f-.014, z), (x+.28, f-.002, z+.036), (x-.28, f-.002, z+.036), "paint", c)
        if lod == 0:
            b.box(.02, .012, .16, (s*.035, f-.006, .10), mat="stainless", color="#b4b8ba"); b.box(.02, .012, .16, (s*.035, f-.006, 1.80), mat="stainless", color="#b4b8ba")
    if lod == 2: b.box(.13, .03, .03, (.13, f-.03, 1.0), mat="stainless", color=STEEL, open="+y"); return
    lever(b, .07, f, 1.0, -1); b.box(.035, .006, h-.02, (0, f-.003, .012), mat="paint", color=c, open="+y")


@W("shutter", size="S", ao=0.4, stretch="xy")
def shut(b, lod):
    """말아 올리는 셔터: 살, 옆 레일, 아래 막대, 위 상자(크기 위로 0.34 더 올라간다). 크기 size = 폭, 셔터 높이"""
    c = "@#c9cccd"; m = pick(b, 26, 13, 1); V, N = [], []
    for i in range(2*m+1 if lod < 2 else 2):
        z = i/(2*m) if lod < 2 else i
        for s in (0, 1): V.append((.05 if s == 0 else -.05, (-.046 if i % 2 else -.034) if lod < 2 else -.040, 0)); N.append((s, z, .5))
    b.raw(V, [[2*i, 2*i+1, 2*i+3, 2*i+2] for i in range(len(V)//2-1)], "paint", c, smooth=50, anchors=N)
    for s, x0, x1 in ((0, 0, .07), (1, -.07, 0)): bar(b, (s, x0), (s, x1), -.075, 0, (0, 0), (1, 0), "galv", "#b4babc", skip="+y-z")
    bar(b, (0, .06), (1, -.06), -.065, -.02, (0, 0), (0, .09), "paint", "@#b2b5b6", skip="+y-z")
    if lod == 2: bar(b, (0, -.04), (1, .04), -.33, 0, (1, 0), (1, .34), "paint", c, skip="+y"); return
    ext(b, [(-.33, .02), (-.31, 0), (0, 0), (0, .34), (-.31, .34), (-.33, .32)][::1], "x", (0, -.04), (1, .04), "paint", c, closed=True, caps="01", fix=(.5, 1, .5), smooth=50)
    if lod == 0:
        for x in (.25, .75): b.anchor(x); b.box(.10, .02, .03, (0, -.072, .03), mat="stainless", color="#aeb2b4")
        b.anchor(1); b.box(.012, .02, .02, (-.035, -.083, 1.1), mat="stainless", color=STEEL); b.anchor()


def rod(b, p, q, r, mat, color):
    """늘어나는 부품 안의 곧은 봉. p, q = ((ax, x), (ay, y), (az, z))"""
    V, N = [], []
    for e in (p, q):
        for x, z in ((-r, 0), (0, -r), (r, 0), (0, r)): V.append((e[0][1]+x, e[1][1], e[2][1]+z)); N.append((e[0][0], e[2][0], e[1][0]))
    b.raw(V, [[4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]], mat, color, smooth=100, anchors=N)


@W("canopy-glass", size="S", stretch="xyz")
def cglass(b, lod):
    """유리 캐노피: 스테인리스 팔 셋, 유리 판, 벽에서 내려오는 당김 봉. 원점은 깊이 가운데, 유리 밑면. size = 폭, 봉이 벽에 붙는 높이, 내밂"""
    c, k = "stainless", "#bfc3c5"
    for a, o in ((0, .16), (.5, 0), (1, -.16)):
        if lod == 2: bar(b, (a, o-.012), (a, o+.012), (0, .10), (1, 0), -.09, -.01, c, k, skip="+y+z")
        else:
            b.raw([(o+s*.007, y, z) for s in (-1, 1) for y, z in ((.08, -.035), (.08, -.008), (0, -.008), (0, -.11))], [[0, 1, 2, 3], [7, 6, 5, 4], [0, 3, 7, 4], [1, 5, 6, 2], [0, 4, 5, 1]], c, k, anchors=[(a, 0, q) for s in (0, 1) for q in (0, 0, 1, 1)])
            b.anchor(a, 0, 1); b.box(.09, .012, .18, (o, -.006, -.13), mat=c, color=k, open="+y"); b.anchor(a, 1, 1); b.box(.08, .012, .10, (o, -.006, -.05), mat=c, color=k, open="+y")
            if lod == 0:
                for z in (-.11, .02): b.anchor(a, 0, 1); bolt(b, o-.028, -.012, z, .008, .006); bolt(b, o+.028, -.012, z, .008, .006)
                for q, y in ((0, .22), (1, -.18)): b.anchor(a, 0, q); b.lathe([(.022, 0), (.020, .006), (0, .007)], 8, (o, y, .012), mat=c, color=k, caps="none")
            b.anchor()
        rod(b, ((a, o), (0, .30), (0, .01)), ((a, o), (1, -.01), (1, 0)), pick(b, .010, .011, .013), c, k)
    bar(b, (0, 0), (1, 0), (0, 0), (1, -.015), 0, .012, "clear", "#d3e4df")
    bar(b, (0, 0), (1, 0), (0, -.002), (0, .004), -.004, .014, c, k, skip="+y") if lod < 2 else None


@W("canopy-steel", size="S", stretch="xyz")
def csteel(b, lod):
    """철골과 금속판 캐노피: ㄷ형강 테 180, 골판 지붕, 밑면 판과 매입등. 원점은 깊이 가운데, 밑면. size = 폭, 봉이 벽에 붙는 높이, 내밂"""
    c, h = "@#83898c", .18
    bar(b, (0, 0), (1, 0), (0, 0), (0, .05), 0, h, "paint", c, skip="+y")
    for s, x0, x1 in ((0, 0, .05), (1, -.05, 0)): bar(b, (s, x0), (s, x1), (0, .05), (1, 0), 0, h, "paint", c, skip="+y-y")
    bar(b, (0, .04), (1, -.04), (0, .04), (1, 0), h-.03, h-.028, "galv", "#a9afb1", skip="+y-y+x-x-z")
    bar(b, (0, .05), (1, -.05), (0, .05), (1, 0), .025, .03, "panel", "#dcdcd6", skip="+y-y+x-x+z")
    if lod < 2:
        for x in (.25, .5, .75): bar(b, (x, -.004), (x, .004), (0, .05), (1, 0), .023, .025, "dark", "#6a6d6e", skip="+y-y+z")
        for i in range(pick(b, 9, 5, 0)): x = (i+.5)/pick(b, 9, 5, 1); bar(b, (x, -.02), (x, .02), (0, .05), (1, 0), h-.028, h-.006, "galv", "#b4babc", skip="+y-y-z")
        for a, o in ((0, .20), (1, -.20)):
            rod(b, ((a, o), (0, .35), (0, h)), ((a, o), (1, -.01), (1, 0)), .012, "stainless", "#bfc3c5"); b.anchor(a, 1, 1); b.box(.10, .012, .12, (o, -.006, -.06), mat="galv", color=GALV, open="+y"); b.anchor(a, 0, 0); b.box(.05, .10, .05, (o, .35, h-.01), mat="galv", color=GALV)
    else:
        for a, o in ((0, .20), (1, -.20)): rod(b, ((a, o), (0, .35), (0, h)), ((a, o), (1, -.01), (1, 0)), .015, "stainless", "#bfc3c5")
    for x in (.27, .73):
        b.anchor(x, 0, .5); n = pick(b, 12, 8, 6)
        b.lathe([(0, 0), (.075, 0)] if lod == 2 else [(0, .004), (.068, .004), (.072, 0), (.09, 0), (.094, .006)], n, (0, 0, .016), mat="lamp", color="#fff2d8", caps="none", smooth=30)
    b.anchor()


@W("canopy-conc", size="S", stretch="xyz")
def cconc(b, lod):
    """콘크리트 차양: 판 두께 160, 물끊기 홈, 윗면 턱과 금속 두겁, 밑면 직부등. 원점은 깊이 가운데, 밑면"""
    c = "@#c4c0b6"; e = .012
    if lod == 2: bar(b, (0, 0), (1, 0), (0, 0), (1, 0), 0, .20, "concrete", c, skip="+y")
    else:
        bar(b, (0, 0), (1, 0), (0, 0), (1, 0), e, .16, "concrete", c, skip="+y-z"); bar(b, (0, e), (1, -e), (0, e), (1, 0), 0, e+.001, "concrete", c, skip="+y+z")
        for q0, q1 in (((0, .05), (0, .065)),): bar(b, (0, .05), (1, -.05), q0, q1, -.001, .001, "dark", "#6d6a63", skip="+y-y+x-x+z")
        for s, x0, x1 in ((0, .05, .065), (1, -.065, -.05)): bar(b, (s, x0), (s, x1), (0, .05), (1, 0), -.001, .001, "dark", "#6d6a63", skip="+y-y+x-x+z")
        t = "@#aeb1b0"; bar(b, (0, -.012), (1, .012), (0, -.012), (0, .10), .155, .205, "galv", t); [bar(b, (s, x0), (s, x1), (0, .10), (1, 0), .155, .205, "galv", t, skip="+y-y") for s, x0, x1 in ((0, -.012, .10), (1, -.10, .012))]
        bar(b, (0, .05), (1, -.05), (0, .05), (1, 0), .165, .166, "concrete", "@#a9a69d", skip="+y-y+x-x-z")
    b.anchor(.5, 0, .5); n = pick(b, 14, 9, 6)
    b.lathe([(0, -.055), (.085, -.048), (.115, -.022), (.120, 0)] if lod < 2 else [(0, -.05), (.11, 0)], n, mat="lamp", color="#fff0d2", caps="none"); b.anchor()


@W("card-reader", size="XS", cast=False)
def card(b, lod):
    """출입 카드 단말과 초인종. 원점은 아래 가운데(중심 높이 1.2)"""
    b.box(.085, .026, .135, (0, -.013, 0), mat="plastic", color="#25282a", bevel=.008 if lod == 0 else 0, open="+y")
    if lod == 2: b.quad((-.02, -.0265, .10), (.02, -.0265, .10), (.02, -.0265, .108), (-.02, -.0265, .108), "lamp", "#3c86d8"); return
    b.quad((-.030, -.0265, .100), (.030, -.0265, .100), (.030, -.0265, .108), (-.030, -.0265, .108), "lamp", "#3c86d8")
    if lod == 0:
        for i in range(12): x, z = -.022+(i % 3)*.022, .072-(i//3)*.018; b.quad((x-.007, -.0265, z), (x+.007, -.0265, z), (x+.007, -.0265, z+.012), (x-.007, -.0265, z+.012), "plastic", "#5b6063")
    b.box(.07, .020, .10, (.13, -.010, .02), mat="plastic", color="#dcdedb", bevel=.006 if lod == 0 else 0, open="+y"); b.lathe([(.013, 0), (.012, .004), (0, .005)], pick(b, 10, 6, 4), (.13, -.020, .05), F, "stainless", STEEL, caps="none")


@W("mat", size="XS", stretch="x", ground=True, cast=False)
def mat_(b, lod):
    """신발 털개: 알루미늄 테 안에 골이 진 고무. 벽에서 0.12 떨어져 깊이 0.90"""
    y1, y0 = -.12, -1.02
    bar(b, (0, .03), (1, -.03), y0+.03, y1-.03, 0, .010, "rubber", "#2c2e2f", skip="-z+x-x+y-y")
    for a in ((y0, y0+.03), (y1-.03, y1)): bar(b, (0, 0), (1, 0), a[0], a[1], 0, .013, "alu", "#a7abac", skip="-z")
    for s, x0, x1 in ((0, 0, .03), (1, -.03, 0)): bar(b, (s, x0), (s, x1), y0+.03, y1-.03, 0, .013, "alu", "#a7abac", skip="-z+y-y")
    for i in range(pick(b, 15, 7, 0)): y = y0+.05+(.80)*(i+.5)/pick(b, 15, 7, 1); bar(b, (0, .03), (1, -.03), y-.009, y+.009, .010, .015, "rubber", "#43474a" if i % 2 else "#383b3d", skip="-z+x-x")


@part("ramp-rail", size="S", stretch="x", smooth=61)
def rrail(b, lod):
    """경사로 난간 한 토막: 손잡이 두 단(0.85, 0.65), 기둥 둘. 비탈은 기울여 놓는다"""
    c, k = "stainless", "#c1c5c7"; n = pick(b, 8, 5, 3)
    for z, r in ((.85, .019), (.65, .017)): ext(b, circ(r, n, 0, z), "x", (0, 0), (1, 0), c, k)
    if lod == 0: ext(b, circ(.008, 5, 0, .12), "x", (0, 0), (1, 0), c, k)
    for a, o in ((0, .12), (1, -.12)):
        b.anchor(a); b.lathe([(.019, 0), (.019, .84)], n, (o, 0, 0), mat=c, color=k, caps="none")
        if lod < 2: b.lathe([(.045, 0), (.043, .008), (.020, .010)], n, (o, 0, 0), mat=c, color=k, caps="none")
    b.anchor()


# ── 벽 표면 ─────────────────────────
@W("sign-base", size="XS", stretch="xy")
def sbase(b, lod):
    """건물 이름 글자 뒤 받침판(결가공 금속). 벽에서 18mm 띄운다. 원점은 아래 가운데"""
    c = "@#c4c8ca"
    if lod == 2: flat(b, (0, 0), (1, 0), (0, 0), (1, 0), -.021, "stainless", c); return
    bar(b, (0, 0), (1, 0), -.021, -.018, (0, 0), (1, 0), "stainless", c)
    for x, q in ((0, .04), (1, -.04)):
        for z, u in ((0, .04), (1, -.04)):
            b.anchor(x, z); b.lathe([(.008, 0), (.008, .018)], 6, (q, 0, u), F, "stainless", STEEL, caps="none"); b.lathe([(.011, .021), (.010, .026), (0, .027)], pick(b, 8, 5, 4), (q, 0, u), F, "stainless", STEEL, caps="none") if lod == 0 else None
    b.anchor()


@W("num-plate", size="XS", cast=False)
def nplate(b, lod):
    """동 번호 판(남색 520 x 300, 흰 테). 숫자는 d0~d9, dash 부품. 원점은 아래 가운데"""
    c = "@#1c2f57"; w, h = .52, .30
    if lod == 2: b.quad((-w/2, -.018, 0), (w/2, -.018, 0), (w/2, -.018, h), (-w/2, -.018, h), "plastic", c); return
    b.prism([(x, y) for x, y in rrect(w, h, .022, pick(b, 3, 1, 1))], .004, (0, -.014, h/2), F, "plastic", c)
    for z in (.016, h-.020): b.quad((-w/2+.03, -.0186, z), (w/2-.03, -.0186, z), (w/2-.03, -.0186, z+.004), (-w/2+.03, -.0186, z+.004), "plastic", "#e9ebee")
    for x in (-w/2+.016, w/2-.020): b.quad((x, -.0186, .03), (x+.004, -.0186, .03), (x+.004, -.0186, h-.03), (x, -.0186, h-.03), "plastic", "#e9ebee")
    if lod == 0:
        for x in (-.20, .20): b.box(.02, .014, .02, (x, -.007, h/2-.01), mat="alu", color="#a7abac", open="-y+y")


def digit(ch):
    @W("dash" if ch == "-" else "d"+ch, size="XS", cast=False)
    def f(b, lod):
        """번호 글자(높이 0.17). 원점은 글자 밑변 가운데의 판 앞면"""
        if ch == "-": b.quad((-.035, -.0010, .068), (.035, -.0010, .068), (.035, -.0010, .092), (-.035, -.0010, .092), "plastic", "@#f4f5f6"); return
        cu = bpy.data.curves.new("t", "FONT"); cu.body = ch; cu.size = .365; cu.align_x = "CENTER"; cu.resolution_u = pick(b, 3, 2, 1); cu.font = bpy.data.fonts.load("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", check_existing=True)
        ob = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(ob); bpy.context.view_layer.update()
        with b.at((0, -.0010, 0), F): b.obj(ob, "plastic", "@#f4f5f6")
        bpy.data.objects.remove(ob)


for _c in "0123456789-": digit(_c)


@W("lamp-wall", size="XS")
def lwall(b, lod):
    """벽부등: 위아래로 비추는 원통(지름 110, 높이 250). 원점은 몸통 아래 가운데의 벽"""
    n = pick(b, 14, 8, 6); y = -.085; c = "@#4a4e51"
    b.lathe([(.055, 0), (.055, .25)], n, (0, y, 0), mat="paint", color=c, caps="none")
    for z, k in ((.004, 1), (.246, -1)): b.lathe([(0, z), (.055, z)][::k], n, (0, y, 0), mat="lamp", color="#ffe3b4", caps="none")
    if lod < 2: b.box(.05, .035, .11, (0, -.0175, .07), mat="paint", color=c, open="+y")
    if lod == 0:
        b.lathe([(.055, -.006), (.050, -.006), (.050, .01)], n, (0, y, 0), mat="paint", color=c, caps="none"); b.box(.08, .005, .14, (0, -.0025, .055), mat="paint", color=c, open="+y")


@W("lamp-porch", size="XS")
def lporch(b, lod):
    """현관 위 벽등(방습 직부등 260 x 130). 원점은 아래 가운데"""
    n = pick(b, 5, 3, 2)
    b.box(.28, .02, .15, (0, -.01, 0), mat="paint", color="@#c9ccca", bevel=.005 if lod == 0 else 0, open="+y")
    if lod == 2: b.box(.25, .06, .12, (0, -.05, .015), mat="lamp", color="#fff0d2", open="+y"); return
    p = rrect(.25, .12, .05, n); q = [(x*.86, z*.72) for x, z in p]; k = len(p); V = [(x, -.02, z+.075) for x, z in p]+[(x, -.055, z+.075) for x, z in p]+[(x, -.078, z+.075) for x, z in q]
    b.raw(V, [[j*k+i, j*k+(i+1) % k, (j+1)*k+(i+1) % k, (j+1)*k+i] for j in range(2) for i in range(k)]+[list(range(2*k, 3*k))], "lamp", "#fff0d2", smooth=70)
    if lod == 0:
        for x in (-.062, .062): b.box(.007, .07, .135, (x, -.050, .0075), mat="paint", color="@#c9ccca")


@W("flood", size="XS")
def flood(b, lod):
    """벽 투광등(LED 300 x 220, 아래로 35도). 원점은 붙는 판 가운데의 벽"""
    c = "@#55595c"
    if lod < 2: b.box(.10, .012, .10, (0, -.006, -.05), mat="paint", color=c, open="+y"); b.box(.05, .10, .035, (0, -.055, -.018), mat="paint", color=c, open="+y")
    with b.at((0, -.16, 0), (35, 0, 0)):
        b.box(.30, .055, .22, (0, 0, -.11), mat="paint", color=c, bevel=.008 if lod == 0 else 0, open="" if lod < 2 else "+y")
        b.quad((-.13, -.0285, -.09), (.13, -.0285, -.09), (.13, -.0285, .09), (-.13, -.0285, .09), "lamp", "#f4f2e6")
        if lod < 2:
            for s in (-1, 1): b.box(.008, .03, .17, (s*.158, .02, -.085), mat="paint", color=c)
            b.box(.324, .008, .03, (0, .10*.0+.036, -.10), mat="paint", color=c)
        if lod == 0:
            for i in range(9): b.box(.004, .022, .19, (-.12+.03*i, .038, -.095), mat="paint", color=c, open="-y")
            for i in range(1, 6): b.quad((-.13, -.0292, -.09+.03*i-.001), (.13, -.0292, -.09+.03*i-.001), (.13, -.0292, -.09+.03*i+.001), (-.13, -.0292, -.09+.03*i+.001), "dark", "#8a8d8e")


@W("cctv-dome", size="XS")
def cdome(b, lod):
    """돔 카메라와 벽 팔. 원점은 벽 판 가운데"""
    n = pick(b, 14, 8, 6); c = "#e4e5e2"
    b.box(.10, .02, .16, (0, -.01, -.08), mat="plastic", color=c, bevel=.004 if lod == 0 else 0, open="+y")
    tube(b, [(0, -.015, .03), (0, -.12, .05), (0, -.20, .05), (0, -.235, .02), (0, -.24, -.03)] if lod < 2 else [(0, -.01, .03), (0, -.22, .045)], .022, pick(b, 8, 5, 3), "plastic", c)
    b.lathe([(.024, 0), (.070, -.020), (.080, -.04), (.080, -.085)][::-1], n, (0, -.24, -.01), mat="plastic", color=c, caps="none")
    b.lathe([(.075, -.085), (.066, -.120), (.040, -.146), (0, -.156)][::-1] if lod < 2 else [(0, -.15), (.07, -.085)], n, (0, -.24, -.01), mat="glass", color="#1b1d1e", caps="none")


@W("cctv-bullet", size="XS")
def cbul(b, lod):
    """막대형 카메라: 접속함, 팔, 햇빛 가리개. 원점은 접속함 가운데의 벽"""
    c = "#e4e5e2"; b.box(.13, .055, .13, (0, -.0275, -.065), mat="plastic", color=c, bevel=.006 if lod == 0 else 0, open="+y")
    if lod < 2: tube(b, [(0, -.05, 0), (0, -.10, .0), (0, -.13, .035)], .014, pick(b, 7, 4, 3), "plastic", c)
    with b.at((0, -.13, .07), (14, 0, 18)):
        b.box(.075, .20, .075, (0, -.10, -.0375), mat="plastic", color=c, open="-y" if lod < 2 else ""); 
        if lod < 2:
            b.box(.092, .25, .006, (0, -.115, .042), mat="plastic", color=c); [b.box(.005, .25, .035, (s*.0445, -.115, .010), mat="plastic", color=c) for s in (-1, 1)]
            b.quad((-.0375, -.196, -.0375), (.0375, -.196, -.0375), (.0375, -.196, .0375), (-.0375, -.196, .0375), "dark", "#1c1e1f"); b.lathe([(.022, 0), (.020, .004), (0, .005)], pick(b, 10, 6, 4), (0, -.196, 0), F, "glass", "#101214", caps="none")
    if lod == 0: tube(b, [(.02, -.055, -.03), (.03, -.10, -.05), (.03, -.13, .0), (.02, -.14, .045)], .004, 4, "rubber", "#2b2d2e")


@W("fire-light", size="XS", cast=False)
def flight(b, lod):
    """소화전 위치표시등. 원점은 가운데의 벽"""
    n = pick(b, 12, 8, 6)
    if lod < 2: b.lathe([(.060, 0), (.058, .010), (.040, .014)], n, (0, 0, 0), F, "stainless", STEEL, caps="none")
    b.lathe([(.040, .010), (.037, .032), (.022, .050), (0, .056)] if lod < 2 else [(.045, 0), (.030, .045), (0, .055)], n, (0, 0, 0), F, "lamp", "#d0201a", caps="none")


ATL = 512


def cell(x0, y0, x1, y1): return (x0/ATL, 1-y1/ATL, x1/ATL, 1-y0/ATL)


@W("fire-inlet", size="S")
def finl(b, lod):
    """연결송수구(쌍구형 65mm)와 표지. 원점은 송수구 가운데 높이의 벽(0.8m 에 둔다)"""
    c = "#c9b27a"; n = pick(b, 11, 7, 6)
    b.box(.46, .008, .22, (0, -.004, -.11), mat="stainless", color="#c2c6c7", bevel=.002 if lod == 0 else 0, open="+y")
    for s in (-1, 1):
        x = s*.115
        if lod == 2: b.lathe([(.056, 0), (.050, .085), (0, .095)], n, (x, -.008, 0), F, "copper", c, caps="none"); continue
        b.lathe([(.066, 0), (.064, .010), (.046, .012), (.046, .050), (.056, .052), (.056, .090), (.048, .100), (0, .102)], n, (x, -.008, 0), F, "copper", c, caps="none", smooth=40)
        for a in (0, 180): b.box(.028, .024, .018, (x+(.062 if a else -.062), -.080, -.009), mat="copper", color=c)
        if lod == 0:
            tube(b, spline([(x+.045, -.03, -.035), (x+.075, -.04, -.085), (x+.055, -.07, -.10), (x+.01, -.10, -.045)], 2), .003, 3, "stainless", "#8e9496")
            for q in (-.095, .095): bolt(b, s*.215, -.008, q, .007, .004)
    b.card(.42, .105, (0, -.005, .15), mat="photo", uv=cell(0, 0, 384, 96)); b.box(.42, .004, .105, (0, -.002, .15), mat="alu", color="#b9bdbe", open="+y-y") if lod < 2 else None


NOTE = {"notice-staff": (0, 96, 176, 336, .22, .30), "notice-smoke": (176, 96, 352, 336, .22, .30), "notice-cctv": (352, 96, 512, 336, .20, .30), "notice-pull": (0, 336, 128, 464, .10, .10), "notice-push": (128, 336, 256, 464, .10, .10), "notice-auto": (256, 336, 384, 464, .13, .13)}


def note(id, x0, y0, x1, y1, w, h):
    @W(id, size="XS", cast=False)
    def f(b, lod):
        """문이나 벽의 표지. 원점은 아래 가운데"""
        thin = id[7:] in ("pull", "push", "auto"); y = -.0015 if thin else -.004
        if not thin and lod < 2: b.box(w, .004, h, (0, -.002, 0), mat="plastic", color="#e6e8e6", open="+y-y")
        b.card(w, h, (0, y, 0), mat="photo", uv=cell(x0+1, y0+1, x1-1, y1-1))
        if not thin and lod == 0:
            for x in (-w/2+.012, w/2-.012):
                for z in (.012, h-.012): bolt(b, x, -.004, z, .004, .002)


for _k, _v in NOTE.items(): note(_k, *_v)


@W("box-elec", size="S", ao=0.45)
def belec(b, lod):
    """옥외 배전함 600 x 800 x 220: 빗물 지붕, 문, 경첩, 잠금, 경고 표지. 원점은 아래 가운데"""
    w, h, d, c = .60, .80, .22, "@#c5c8c4"
    b.box(w, d, h, (0, -d/2, 0), mat="paint", color=c, bevel=.004 if lod == 0 else 0, open="+y+z")
    b.raw([(-w/2-.02, 0, h+.05), (-w/2-.02, -d-.04, h+.005), (w/2+.02, -d-.04, h+.005), (w/2+.02, 0, h+.05), (-w/2-.02, 0, h-.005), (-w/2-.02, -d-.04, h-.02), (w/2+.02, -d-.04, h-.02), (w/2+.02, 0, h-.005)], [[0, 1, 2, 3], [1, 5, 6, 2], [0, 4, 5, 1], [2, 6, 7, 3], [7, 6, 5, 4]], "paint", c)
    b.card(.13, .13, (-.12, -d-(.0135 if lod < 2 else .002), .47), mat="photo", uv=cell(385, 337, 511, 463))
    if lod == 2: return
    b.box(w-.05, .012, h-.07, (0, -d-.006, .03), mat="paint", color=c, bevel=.003 if lod == 0 else 0, open="+y")
    b.box(.03, .028, .11, (w/2-.075, -d-.024, .36), mat="stainless", color="#aeb2b4"); b.lathe([(.011, 0), (.010, .005), (0, .006)], 7, (w/2-.075, -d-.012, .31), F, "stainless", "#9aa0a2", caps="none")
    if lod == 0:
        for z in (.12, .62): b.box(.018, .022, .07, (-w/2+.022, -d-.010, z), mat="stainless", color="#aeb2b4")
        for i in range(6): b.quad((.02, -d-.0125, .09+.018*i), (.20, -d-.0125, .09+.018*i), (.20, -d-.0125, .098+.018*i), (.02, -d-.0125, .098+.018*i), "dark", "#3b3e40")
        for x in (-.14, .0, .14): b.lathe([(.024, -.03), (.024, 0)], 8, (x, -d/2, 0), mat="galv", color=GALV, caps="none")


@W("box-tel", size="XS", ao=0.5)
def btel(b, lod):
    """통신 단자함 400 x 500 x 150. 원점은 아래 가운데"""
    w, h, d, c = .40, .50, .15, "@#e2dfd4"
    b.box(w, d, h, (0, -d/2, 0), mat="paint", color=c, bevel=.004 if lod == 0 else 0, open="+y")
    if lod == 2: return
    b.box(w-.04, .010, h-.04, (0, -d-.005, .02), mat="paint", color=c, bevel=.003 if lod == 0 else 0, open="+y")
    b.lathe([(.013, 0), (.012, .006), (0, .007)], pick(b, 8, 5, 4), (w/2-.05, -d-.010, .25), F, "stainless", "#9aa0a2", caps="none")
    b.quad((-.09, -d-.0105, .36), (.05, -d-.0105, .36), (.05, -d-.0105, .42), (-.09, -d-.0105, .42), "paper", "#3f6fae")
    if lod == 0:
        for i in range(3): b.quad((-.08, -d-.0110, .408-.014*i), (.01+.01*(i % 2), -d-.0110, .408-.014*i), (.01+.01*(i % 2), -d-.0110, .413-.014*i), (-.08, -d-.0110, .413-.014*i), "paper", "#eef0f2")
        for i in range(6): b.quad((-.10, -d-.0106, .05+.014*i), (.10, -d-.0106, .05+.014*i), (.10, -d-.0106, .056+.014*i), (-.10, -d-.0106, .056+.014*i), "dark", "#3b3e40")


@W("conduit", size="XS", stretch="xy", cast=False)
def cond(b, lod):
    """전선관 셋(28, 28, 22mm)과 새들"""
    c = "@#c3c6c6"; T = ((-.045, .014), (0, .014), (.040, .011))
    if lod == 2: ext(b, [(-.059, -.002), (-.052, -.030), (.046, -.028), (.052, -.002)], "z", (0, 0), (1, 0), "galv", "@#aaadad", closed=False); return
    for x, r in T: ext(b, circ(r, pick(b, 7, 4, 3), x, -r-.004), "z", (0, 0), (1, 0), "galv", c, smooth=100)
    for z in ((.15, .5, .85) if lod == 0 else (.2, .8)):
        b.anchor(.5, z); b.raw([(-.082, -.002, k) for k in (-.010, .010)]+[(-.062, -.004, k) for k in (-.010, .010)]+[(-.060, -.034, k) for k in (-.010, .010)]+[(.052, -.034, k) for k in (-.010, .010)]+[(.054, -.004, k) for k in (-.010, .010)]+[(.076, -.002, k) for k in (-.010, .010)], [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(5)], "galv", GALV)
        if lod == 0: bolt(b, -.072, -.004, 0, .005, .003); bolt(b, .066, -.004, 0, .005, .003)
    b.anchor()


@W("outlet", size="XS", cast=False)
def outl(b, lod):
    """옥외 콘센트(물막이 덮개 130 x 130)와 짧은 전선관. 원점은 아래 가운데"""
    b.box(.13, .045, .13, (0, -.0225, 0), mat="plastic", color="#b9bdbd", bevel=.006 if lod == 0 else 0, open="+y")
    if lod == 2: return
    b.box(.116, .030, .100, (0, -.058, .010), mat="plastic", color="#d3d6d5", bevel=.010 if lod == 0 else 0, open="+y"); b.box(.05, .012, .012, (0, -.076, .010), mat="plastic", color="#8f9496")
    if lod == 0: b.lathe([(.012, -.12), (.012, 0)], 7, (0, -.018, 0), mat="galv", color=GALV, caps="none"); b.quad((-.03, -.0735, .075), (.03, -.0735, .075), (.03, -.0735, .090), (-.03, -.0735, .090), "paper", "#e7c62f")


@W("hole-cap", size="XS", cast=False)
def hcap(b, lod):
    """배관 구멍 마개(지름 100)와 빙 둘러 바른 메움재. 원점은 가운데의 벽"""
    n = pick(b, 12, 8, 6); b.lathe([(.052, 0), (.049, .010), (0, .013)], n, (0, 0, 0), F, "plastic", "@#e4e1d7", caps="none")
    if lod == 0: b.lathe([(.062, .001), (.056, .004), (.050, .004)], n, (0, 0, 0), F, "plaster", "#bdb9ae", caps="none"); b.quad((-.0015, -.0135, -.049), (.0015, -.0135, -.049), (.0015, -.0140, .049), (-.0015, -.0140, .049), "dark", "#8a877d")


@W("coping", size="XS", stretch="x")
def cope(b, lod):
    """파라펫 두겁(금속판). 원점은 벽 바깥 면의 난간 윗면. 두께 0.30 난간을 덮는다(size z 로 깊이를 늘린다)"""
    c = "@#b9bdbc"; p = [(.33, -.08), (.33, .012), (-.030, .030), (-.032, -.10), (-.040, -.108)]
    if lod == 2: ext(b, [(.33, .012), (-.032, .030), (-.032, -.10)], "x", (0, 0), (1, 0), "galv", c, closed=False, smooth=20); return
    ext(b, p, "x", (0, 0), (1, 0), "galv", c, closed=False, smooth=20)
    q = [(.334, -.084), (.334, .016), (-.034, .034), (-.036, -.102), (-.046, -.112)]; ext(b, q, "x", (1, -.10), (1, 0), "galv", "@#aeb2b1", closed=False, caps="", smooth=20)
    if lod == 0: ext(b, [(-.040, -.108), (-.028, -.100), (0, -.095)], "x", (0, 0), (1, 0), "galv", c, closed=False)


@W("joint-cover", size="XS", stretch="xy", cast=False)
def jcov(b, lod):
    """신축 줄눈 커버(알루미늄 폭 200, 세로)"""
    c = "@#b3b7b7"; p = [(-.10, 0), (-.10, -.004), (-.030, -.010), (-.022, -.022), (.022, -.022), (.030, -.010), (.10, -.004), (.10, 0)]
    if lod == 2: ext(b, [(-.10, -.002), (-.02, -.020), (.02, -.020), (.10, -.002)], "z", (0, 0), (1, 0), "alu", c, closed=False, smooth=20); return
    ext(b, p, "z", (0, 0), (1, 0), "alu", c, closed=False, smooth=20)
    for z in ((.04, .2, .4, .6, .8, .96) if lod == 0 else ()):
        for s in (-1, 1): b.anchor(.5, z); bolt(b, s*.070, -.006, 0, .006, .003)
    b.anchor()


# ── 비상계단, 사다리 ─────────────────────────
@part("stair-fire", size="XL", smooth=61)
def sfire(b, lod):
    """외부 철제 비상계단 한 층(3.60 m, 폭 4.50, 깊이 2.40). 꺾임 계단과 위층 참. 원점은 벽 면 바닥 가운데. 위로 되풀이해 쌓는다.
    오른쪽 아래에서 벽 바깥쪽 줄로 올라 왼쪽 중간참에서 돌고, 벽 쪽 줄로 올라 오른쪽 위 참에 닿는다"""
    c, g, H, R = "@#8d9396", "#a9b0b2", 3.60, .18; X, YO, YI = 2.25, -2.40, -.06; n = 9; run = .25; x0 = 1.10  # 오르는 길이 2.25
    def beam(p, q, w, h, m="paint", col=c, skip=""):
        """긴 상자(가로 w, 세로 h)를 p 에서 q 로. 윗면 가운데가 길"""
        P, Q = Vector(p), Vector(q); d = (Q-P).normalized(); s = d.cross(Vector((0, 0, 1))); s = (s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)))*w/2; u = Vector((0, 0, h)) if abs(d.z) < .95 else Vector((0, h, 0))
        V = [P-s-u, P+s-u, P+s, P-s, Q-s-u, Q+s-u, Q+s, Q-s]; f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        if lod == 0 and "e" not in skip: f += [[3, 2, 1, 0], [4, 5, 6, 7]]
        b.raw([v[:] for v in V], f, m, col, smooth=30)
    def rail(pts, side_h=1.05):
        """난간: 손잡이와 가운데 두 줄, 기둥"""
        for h, r in (((side_h, .021), (.72, .013), (.40, .013)) if lod < 2 else ((side_h, .030), (.55, .022))):
            q = [(x, y, z+h) for x, y, z in pts]
            if lod == 2:
                for a, e in zip(q, q[1:]): beam(a, e, .02, r*2, "plastic", c, "e")
            else: tube(b, q, r, pick(b, 5, 3, 3), "plastic", c)
        for a, e in zip(pts, pts[1:]):
            L = (Vector(e)-Vector(a)).length; m = max(1, round(L/1.1)) if lod < 2 else 1
            for i in range(m+1):
                if i == m and lod == 2: continue
                p = Vector(a).lerp(Vector(e), i/m); b.box(.035, .035, side_h, (p.x, p.y, p.z), mat="plastic", color=c, open="+z-z")
    def deck(xa, xb, z):
        """참: 철판과 둘레 ㄷ형강"""
        b.box(xb-xa, YI-YO, .006, ((xa+xb)/2, (YI+YO)/2, z-.006), mat="galv", color=g)
        for y in (YO, YI): beam((xa, y, z-.006), (xb, y, z-.006), .05, .15, skip="e")
        for x in ((xa, xb) if lod < 2 else (xa if xa < 0 else xb,)): beam((x, YO, z-.006), (x, YI, z-.006), .05, .15, skip="e")
        if lod == 0:
            for i in range(1, 3): beam((xa, YO+(YI-YO)*i/3, z-.01), (xb, YO+(YI-YO)*i/3, z-.01), .04, .08, skip="e")
    mid = H/2; w = 1.10
    # 기둥 넷
    for x in (-X+.06, X-.06):
        for y in (YO+.02, YI-.04):
            if lod == 0:
                for q in (-.055, .055): b.box(.12, .010, H, (x, y+q, 0), mat="paint", color=c, open="-z+z")
                b.box(.008, .10, H, (x, y, 0), mat="paint", color=c, open="-z+z-y+y")
            else: b.box(.11, .11, H, (x, y, 0), mat="paint", color=c, open="-z+z")
    deck(-X, -x0, mid); deck(x0, X, H)
    # 계단 두 줄
    for k, (ya, yb, xs, xe, z0) in enumerate(((YO+.04, YO+.04+w, x0, -x0, 0), (YI-.04-w, YI-.04, -x0, x0, mid))):
        s = 1 if xe > xs else -1; ln = (xe-xs)/n
        for y in (ya, yb): beam((xs, y, z0+.04), (xe, y, z0+mid+.04 if False else z0+mid), .012 if lod == 0 else .03, .22, skip="e")
        if lod == 2: V = [(xs, ya, z0), (xs, yb, z0), (xe, yb, z0+mid), (xe, ya, z0+mid)]; b.raw(V if s < 0 else V[::-1], [[0, 1, 2, 3]], "galv", g); b.raw(V[::-1] if s < 0 else V, [[0, 1, 2, 3]], "galv", "#8d9496")
        if lod == 2:
            for y in ((ya,) if k == 0 else (ya, yb)):
                for q in (1.05, .55): beam((xs, y, z0+q), (xe, y, z0+mid+q), .02, .035, "plastic", c, "e")
            continue
        for i in range(n):
            x = xs+ln*(i+.5); z = z0+mid*(i+1)/(n+1)
            b.box(abs(ln)+.03, w-.02, .004 if lod == 0 else .012, (x, (ya+yb)/2, z-.004), mat="galv", color=g)
            if lod == 0: b.box(.004, w-.02, .035, (x-s*(abs(ln)/2+.013), (ya+yb)/2, z-.035), mat="galv", color="#c7a93a" if i in (0, n-1) else "#99a1a3")
        o = .02
        rail([(xs, ya if k == 0 else ya, z0+(.0)), (xe, ya if k == 0 else ya, z0+mid)]) if k == 0 else rail([(xs, yb, z0), (xe, yb, z0+mid)]) if False else None
    m2 = YO+.04+w  # 가운데 난간
    rail([(-x0, YI-.04-w, mid), (x0, YI-.04-w, H)]) if lod < 2 else None
    rail([(-x0, YO+.02, mid), (-X+.02, YO+.02, mid), (-X+.02, YI, mid), (-x0, YI, mid), (x0, YI, H)] if lod < 2 else [(-x0, YO+.02, mid), (-X+.02, YO+.02, mid), (-X+.02, YI, mid)])
    rail([(x0, YO+.02, H), (X-.02, YO+.02, H), (X-.02, YI, H)])


@part("stair-legs", size="S", stretch="xy", smooth=61)
def slegs(b, lod):
    """비상계단 첫 층 밑 기둥 넷(비탈에 세울 때). 윗면이 계단 바닥, 길이만큼 아래로. 원점은 아래 가운데"""
    c = "@#8d9396"
    for x in (-2.19, 2.19):
        for y in (-2.38, -.10):
            for q, n in (((-.055, .010), (.055, .010)) if lod == 0 else ((0, .11),)): b.raw([(x-.06, y+q-n/2, 0), (x+.06, y+q-n/2, 0), (x+.06, y+q+n/2, 0), (x-.06, y+q+n/2, 0), (x-.06, y+q-n/2, 0), (x+.06, y+q-n/2, 0), (x+.06, y+q+n/2, 0), (x-.06, y+q+n/2, 0)], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], "paint", c, smooth=30, anchors=[(.5, 0, .5)]*4+[(.5, 1, .5)]*4)
            if lod == 0: b.raw([(x-.004, y-.05, 0), (x-.004, y+.05, 0), (x-.004, y+.05, 0), (x-.004, y-.05, 0), (x+.004, y-.05, 0), (x+.004, y+.05, 0), (x+.004, y+.05, 0), (x+.004, y-.05, 0)], [[1, 0, 3, 2], [4, 5, 6, 7]], "paint", c, smooth=30, anchors=[(.5, 0, .5), (.5, 0, .5), (.5, 1, .5), (.5, 1, .5)]*2)


def ladder_(b, lod, cage):
    c = "@#b4babc"; x, y, h = .225, -.22, 2.40; r = .021; n = pick(b, 6, 4, 3)
    for s in (-1, 1):
        if lod == 2: b.box(.045, .03, h, (s*x, y, 0), mat="galv", color=c, open="-z+z")
        else: b.box(.05, .012 if lod == 0 else .02, h, (s*x, y, 0), mat="galv", color=c, open="-z+z")
        for z in ((.5, 1.9) if lod < 2 else (1.2,)): b.box(.012 if lod < 2 else .03, .22, .05, (s*x, y/2, z), mat="galv", color=c, open="+y")
        if lod == 0:
            for z in (.5, 1.9): b.box(.09, .008, .10, (s*x, -.004, z-.025), mat="galv", color=c, open="+y"); bolt(b, s*x-.03, -.008, z+.045, .008, .006); bolt(b, s*x+.03, -.008, z-.005, .008, .006)
    for i in range(8):
        z = .15+.30*i
        if lod == 2: b.quad((-x, y-.012, z-.012), (x, y-.012, z-.012), (x, y-.012, z+.012), (-x, y-.012, z+.012), "galv", c, two=False)
        else: tube(b, [(-x, y, z), (x, y, z)], .011, pick(b, 6, 4, 3), "galv", c)
    if not cage: return
    m = pick(b, 10, 6, 4); hoop = [(x*math.cos(0)*0+.36*math.cos(math.radians(a)), y-.05-.36*(-math.sin(math.radians(a)))-0.0) for a in [0-180*i/m for i in range(m+1)]]
    hoop = [(x, y)]+[(px, py-.05) for px, py in hoop]+[(-x, y)]
    for z in ((.15, .95, 1.75) if lod < 2 else (.15, 1.35)):
        for (ax, ay), (bx, by) in zip(hoop, hoop[1:]):
            for q in (1, -1): b.raw([(ax, ay, z), (bx, by, z), (bx, by, z+.05), (ax, ay, z+.05)][::q], [[0, 1, 2, 3]], "galv", c, smooth=80)
    for a in ((-20, -55, -90, -125, -160) if lod < 2 else (-20, -90, -160)):
        px, py = .36*math.cos(math.radians(a)), y-.05-.05+.36*math.sin(math.radians(a)); t = (-math.sin(math.radians(a))*(.022 if lod < 2 else .028), math.cos(math.radians(a))*(.022 if lod < 2 else .028))
        for q in (1, -1): b.raw([(px-t[0], py-t[1], 0), (px+t[0], py+t[1], 0), (px+t[0], py+t[1], h), (px-t[0], py-t[1], h)][::q], [[0, 1, 2, 3]], "galv", c)


@W("ladder", size="S", ao=0.5)
def lad(b, lod):
    """외부 사다리 한 토막 2.40 m(발판 0.30 간격)"""
    ladder_(b, lod, False)


@W("ladder-cage", size="S", ao=0.5)
def ladc(b, lod):
    """등받이 울이 있는 외부 사다리 한 토막 2.40 m. 바닥에서 2.4 m 위부터 쓴다"""
    ladder_(b, lod, True)


# ── 표지 그림 ─────────────────────────
def atlas(fn):
    """표지 그림 한 장(512 x 512). 글은 규정 표지 문구만"""
    from PIL import Image, ImageDraw, ImageFont
    K = 3; S = Image.new("RGB", (ATL*K, ATL*K), "#d9dcda"); D = ImageDraw.Draw(S); ft = lambda z, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/noto/NotoSansCJK-{w}.ttc", int(z*K), index=1)
    R = lambda x0, y0, x1, y1, c: D.rectangle([x0*K, y0*K, x1*K-1, y1*K-1], fill=c)
    def T(x, y, s, z, c, w="Bold"): D.text((x*K, y*K), s, font=ft(z, w), fill=c, anchor="mm")
    R(0, 0, 384, 96, "#b7211c"); T(192, 38, "연결송수구", 50, "#ffffff"); T(192, 78, "FIRE DEPT. CONNECTION", 19, "#ffffff", "Medium")
    R(0, 96, 176, 336, "#f2f3f1"); R(0, 96, 176, 176, "#c1271f"); T(88, 136, "출입금지", 38, "#ffffff"); T(88, 212, "관계자 외", 30, "#222527"); T(88, 250, "들어가지 마세요", 21, "#222527"); T(88, 296, "AUTHORIZED", 17, "#4a4e50", "Medium"); T(88, 316, "PERSONNEL ONLY", 17, "#4a4e50", "Medium")
    R(176, 96, 352, 336, "#f4f5f3"); cx, cy, r = 264, 186, 62; D.ellipse([(cx-r)*K, (cy-r)*K, (cx+r)*K, (cy+r)*K], fill="#c1271f"); r = 49; D.ellipse([(cx-r)*K, (cy-r)*K, (cx+r)*K, (cy+r)*K], fill="#f4f5f3")
    R(cx-38, cy+4, cx+20, cy+15, "#26292b"); R(cx+23, cy+4, cx+33, cy+15, "#c65a21"); D.line([((cx+27)*K, (cy-2)*K), ((cx+24)*K, (cy-14)*K), ((cx+31)*K, (cy-24)*K), ((cx+27)*K, (cy-36)*K)], fill="#26292b", width=4*K); D.line([((cx-40)*K, (cy-40)*K), ((cx+40)*K, (cy+40)*K)], fill="#c1271f", width=12*K)
    T(264, 278, "금연", 40, "#222527"); T(264, 316, "NO SMOKING", 18, "#4a4e50", "Medium")
    R(352, 96, 512, 336, "#17406f"); R(392, 142, 448, 176, "#ffffff"); D.polygon([(448*K, 152*K), (474*K, 140*K), (474*K, 178*K), (448*K, 166*K)], fill="#ffffff"); D.line([(410*K, 176*K), (400*K, 200*K), (384*K, 200*K)], fill="#ffffff", width=6*K)
    T(432, 232, "CCTV", 38, "#ffffff"); T(432, 270, "촬영 중", 30, "#ffffff"); T(432, 312, "CCTV IN OPERATION", 14, "#dfe7ef", "Medium")
    for x, bg, k, e in ((0, "#1f5fa8", "당기시오", "PULL"), (128, "#1f5fa8", "미시오", "PUSH")): R(x, 336, x+128, 464, bg); T(x+64, 386, k, 27, "#ffffff"); T(x+64, 428, e, 24, "#ffffff", "Medium")
    R(256, 336, 384, 464, "#f4f5f3"); D.ellipse([262*K, 342*K, 378*K, 458*K], fill="#1b7d49"); T(320, 384, "자동문", 27, "#ffffff"); T(320, 412, "AUTOMATIC", 13, "#ffffff", "Medium")
    D.polygon([(288*K, 434*K), (302*K, 425*K), (302*K, 443*K)], fill="#ffffff"); D.polygon([(352*K, 434*K), (338*K, 425*K), (338*K, 443*K)], fill="#ffffff"); D.line([(302*K, 434*K), (338*K, 434*K)], fill="#ffffff", width=4*K)
    R(384, 336, 512, 464, "#f2c21c"); D.polygon([(448*K, 346*K), (494*K, 424*K), (402*K, 424*K)], fill="#191b1c"); D.polygon([(448*K, 358*K), (485*K, 419*K), (411*K, 419*K)], fill="#f2c21c"); D.polygon([(453*K, 368*K), (436*K, 397*K), (447*K, 397*K), (441*K, 416*K), (461*K, 388*K), (450*K, 388*K)], fill="#191b1c"); T(448, 440, "감전 주의", 20, "#191b1c"); T(448, 457, "HIGH VOLTAGE", 10, "#191b1c", "Medium")
    S.resize((ATL, ATL), Image.LANCZOS).save(fn, "WEBP", quality=82, method=6)


NOM = {"ac-base": (.98, .2, .2), "dp-round": (.2, .2, 3.6), "dp-rect": (.2, .2, 3.6), "ac-bracket": (.54, .2, 1), "ac-line": (.2, .2, 3), "ac-trunk": (.2, .2, 3), "ac-drain": (.2, .2, 2), "gutter": (3, .2, 1), "pipe": (.2, .2, 3),
       "louver": (.9, .2, .7), "duct-rise": (.45, .40, 1.5), "sill": (1.8, .2, 1), "drip": (1.8, .2, 1), "guard": (1.5, .2, 1.4), "screen": (.8, .2, 1.4), "shade": (2.4, .2, 1), "win-shutter": (.6, .2, 1.5), "blind": (1, .2, 2),
       "door-auto": (3, .2, 2.6), "door-glass": (1.8, .2, 2.3), "shutter": (3, .2, 2.7), "canopy-glass": (3.2, 1.5, .9), "canopy-steel": (3.6, 1.6, 1.0), "canopy-conc": (3, 1.4, 1), "mat": (1.5, .2, 1), "ramp-rail": (1.8, .2, 1),
       "sign-base": (2.4, .2, .5), "conduit": (.2, .2, 3), "coping": (3, .2, 1), "joint-cover": (.2, .2, 6), "stair-legs": (.2, .2, 1)}
# 가늘고 긴 부품은 크기(둘레 공)로 거리를 정하면 한 화소보다 가늘어진 뒤에도 그린다. 폭이 반 화소쯤 되는 거리에서 끊는다(m)
FAR = {"ac-base": 200, "dp-round": 300, "dp-rect": 300, "dp-head": 260, "dp-foot": 200, "gutter": 320, "pipe": 180, "pipe-elbow": 120, "gas-meter": 240, "ac-line": 160, "ac-trunk": 200, "ac-drain": 60, "ac-tail": 140, "ac-bracket": 160, "ac-rack": 260,
       "vent-cap": 130, "vent-fan": 200, "louver": 420, "sill": 170, "drip": 80, "guard": 180, "screen": 80, "shade": 420, "win-shutter": 300, "blind": 200, "fire-inlet": 160, "sign-base": 300, "num-plate": 200, "lamp-wall": 220, "lamp-porch": 260, "flood": 260,
       "cctv-dome": 150, "cctv-bullet": 150, "fire-light": 130, "box-tel": 240, "conduit": 180, "outlet": 70, "hole-cap": 60, "card-reader": 70, "mat": 120, "ramp-rail": 260, "coping": 600, "joint-cover": 300, "ladder": 320, "ladder-cage": 360, "stair-legs": 420}
for _p in PARTS: _p.far = FAR.get(_p.id, 110 if _p.id[0] == "d" and len(_p.id) == 2 or _p.id == "dash" else 80 if _p.id.startswith("notice") else _p.far)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); atlas(os.path.join(OUT, "facade-atlas.webp"))
    build("facade", nominal=NOM, extra={"atlas": "facade-atlas.webp"})

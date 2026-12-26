"""강의실과 연구 공간의 물건. 방에 들어갈 때 그 방 것만 받도록 묶음을 일곱으로 나눴다: in-eng(계단식 강의실, 301동 S-Lab, 303동),
in-eng-lab(13동 물리 실험실), in-eng-tank(42동 예인수조), in-eng-sky(46동 안내실), in-eng-dome(46동 돔과 1m 망원경),
in-eng-mus(21동 진열장과 약, 책), in-eng-old(21동 3층, 4층 옛 기구와 기념품).

    /opt/blender/venv/bin/python tools/blender/kit/in_eng.py [묶음 ...] [부품id ...] [--preview]

모양의 근거는 /tmp/ctx/in/<방>.md 에 적은 사진과 제원이다. 사진으로 잰 값이 아닌 치수는 국내에서 흔한 규격을 썼다(추정).
상표, 실제 약 이름, 문장은 넣지 않는다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib
from kitlib import *


class Tree:
    """AO 광선: 다른 덩어리 속에 박힌 끝에서 쏜 광선은 뒷면을 지나간다(yard.py 와 같은 방식)"""
    def __init__(s, t): s.t = t
    @classmethod
    def FromPolygons(cls, v, f): return cls(BVHTree.FromPolygons(v, f))
    def ray_cast(s, o, d, reach):
        left = reach
        for _ in range(3):
            h = s.t.ray_cast(o, d, left)
            if h[0] is None: return h
            if h[1].dot(d) <= 0: return h[0], h[1], h[2], reach-left+h[3]
            step = h[3]+1e-4; o = o+d*step; left -= step
            if left <= 0: break
        return None, None, None, None


kitlib.BVHTree = Tree
GROUPS = {"in-eng": [], "in-eng-lab": [], "in-eng-tank": [], "in-eng-sky": [], "in-eng-dome": [], "in-eng-mus": [], "in-eng-old": []}
NOMINAL = {}


def P(group, id, size="S", nominal=None, **kw):
    def deco(fn):
        kitlib.PARTS.clear(); part(id, size, **kw)(fn); GROUPS[group].append(kitlib.PARTS.pop())
        if nominal: NOMINAL[id] = nominal
        return fn
    return deco


# ── 도우미 ─────────────────────────
def rect(x0, y0, x1, y1, c=0.):
    if not c: return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return [(x0+c, y0), (x1-c, y0), (x1, y0+c), (x1, y1-c), (x1-c, y1), (x0+c, y1), (x0, y1-c), (x0, y0+c)]


def ngon(r, n, cx=0., cy=0., a0=0.):
    return [(cx+r*math.cos(2*math.pi*i/n+a0), cy+r*math.sin(2*math.pi*i/n+a0)) for i in range(n)]


def ext(b, prof, axis="x", o0=0., o1=0., A0=None, A1=None, mat="paint", color="#888888", caps=True, smooth=None):
    """단면을 축 방향으로 민다. x: (y,z), y: (z,x), z: (x,y) 평면에서 반시계. A0, A1 은 두 끝이 붙는 자리(x,z,y)"""
    n = len(prof); a = sum(prof[i][0]*prof[(i+1) % n][1]-prof[(i+1) % n][0]*prof[i][1] for i in range(n))
    if a < 0: prof = prof[::-1]
    if o1 < o0 and (A0 is None or A0 == A1): o0, o1, A0, A1 = o1, o0, A1, A0
    put = {"x": lambda o, u, v: (o, u, v), "y": lambda o, u, v: (v, o, u), "z": lambda o, u, v: (u, v, o)}[axis]
    A0 = A0 or b._anchor; A1 = A1 or A0
    V = [put(o0, u, v) for u, v in prof]+[put(o1, u, v) for u, v in prof]
    F = [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]
    if caps in (True, "both", "lo"): F.append(list(range(n))[::-1])
    if caps in (True, "both", "hi"): F.append([n+i for i in range(n)])
    return b.raw(V, F, mat, color, smooth, anchors=[A0]*n+[A1]*n)


def slat(b, prof, x0=0., x1=0., mat="wood", color="#8a6242", caps=True, smooth=None):
    """왼끝과 오른끝에 붙어 X 로 늘어나는 단면"""
    return ext(b, prof, "x", x0, x1, (0, 0, .5), (1, 0, .5), mat, color, caps, smooth)


def dome(b, at, d="-y", r=.006, h=.003, mat="alu", color="#9aa0a3", n=6):
    if b.lod: return
    rot = {"-y": (90, 0, 0), "+y": (-90, 0, 0), "+x": (0, 90, 0), "-x": (0, -90, 0), "+z": (0, 0, 0), "-z": (180, 0, 0)}[d] if isinstance(d, str) else d
    b.lathe([(r, 0), (r*.68, h)], n, at, rot, mat, color, "top", smooth=60)


def bar(b, a, c, w, h, mat="paint", color="#888888", up=(0, 0, 1), caps=True, bev=0.):
    return b.sweep(rect(-w/2, -h/2, w/2, h/2, bev if b.lod == 0 else 0), [a, c], True, caps, mat, color, up)


def rod(b, a, c, r, n=6, mat="paint", color="#888888", caps=False):
    return b.tube([a, c], r, n, mat, color, caps=caps)


def loft(b, rings, mat="paint", color="#888888", caps=True, smooth=50, closed=True):
    k = len(rings[0]); V = [p for r in rings for p in r]; F = []
    for i in range(len(rings)-1):
        for j in range(k if closed else k-1): F.append([i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j])
    if caps: F.append(list(range(k))[::-1]); F.append([(len(rings)-1)*k+j for j in range(k)])
    c = sum((Vector(p) for p in V), Vector())/len(V); vol = 0
    for f in F:
        for t in range(1, len(f)-1): vol += (Vector(V[f[0]])-c).dot((Vector(V[f[t]])-c).cross(Vector(V[f[t+1]])-c))
    if vol < 0: F = [f[::-1] for f in F]
    return b.raw(V, F, mat, color, smooth)


def caster(b, x, y, z=.058, r=.026, turn=0.):
    """바퀴 하나. z 는 다리가 끝나는 높이"""
    l = b.lod
    if l == 2: b.box(.040, .050, z, (x, y, 0), mat="plastic", color="#1d1f21", open="+z"); return
    with b.at((x, y, 0), (0, 0, turn)):
        for s in (-1, 1): b.cyl(r, .014, (s*.012-.007, .010, r), (0, 90, 0), "plastic", "#1d1f21", (12, 7)[l])
        b.box(.040, .042, z-r*1.15, (0, .002, r*1.15), mat="plastic", color="#2a2c2f", bevel=.005 if l == 0 else 0)


def shell(b, pts, t, mat="wood", color="#d8a469", edge=None, smooth=50):
    """얇은 휜 판: pts[i][j] 는 앞면 점 그물, t 는 뒤로 내는 두께(법선 방향). 옆 테두리 색은 edge"""
    n, m = len(pts), len(pts[0]); Pn = [[Vector(p) for p in r] for r in pts]; N = [[None]*m for _ in range(n)]
    for i in range(n):
        for j in range(m):
            du = Pn[min(n-1, i+1)][j]-Pn[max(0, i-1)][j]; dv = Pn[i][min(m-1, j+1)]-Pn[i][max(0, j-1)]
            N[i][j] = du.cross(dv).normalized()
    A = [p[:] for r in Pn for p in r]; B = [(Pn[i][j]-N[i][j]*t)[:] for i in range(n) for j in range(m)]; k = lambda i, j: i*m+j
    F = [[k(i, j), k(i+1, j), k(i+1, j+1), k(i, j+1)] for i in range(n-1) for j in range(m-1)]
    b.raw(A, F, mat, color, smooth); b.raw(B, [f[::-1] for f in F], mat, color, smooth)
    ring = [(0, j) for j in range(m)]+[(i, m-1) for i in range(1, n)]+[(n-1, j) for j in range(m-2, -1, -1)]+[(i, 0) for i in range(n-2, 0, -1)]
    q = len(ring); V = [A[k(*r)] for r in ring]+[B[k(*r)] for r in ring]
    b.raw(V, [[i, (i+1) % q, q+(i+1) % q, q+i] for i in range(q)], mat, edge or color)


def skin(b, V, F, to, mat="panel", color="#cccccc", smooth=None):
    """열린 껍질: 면마다 to(가운데 점) 쪽을 보게 뒤집어 넣는다"""
    G = []
    for f in F:
        P0 = [Vector(V[i]) for i in f]; c = sum(P0, Vector())/len(P0); n = Vector()
        for i in range(1, len(f)-1): n += (P0[i]-P0[0]).cross(P0[i+1]-P0[0])
        if n.length < 1e-9: continue
        G.append(f if n.dot(Vector(to(c))) >= 0 else f[::-1])
    return b.raw(V, G, mat, color, smooth)


# 색
MAPLE, MAPLE2, PLY, LARCH, LARCH2 = "#dcb47c", "#cfa269", "#d6b07a", "#bd7a43", "#a9683a"
DARK, BLACK, GREY, STEEL, WHITE = "#2c2f32", "#17191b", "#8f9699", "#c4c8ca", "#e9e8e3"


# ═════════ 계단식 강의실 ═════════
@P("in-eng", "hall-desk", "M", nominal=(3.3, .5, .8), stretch="x")
def _(b, l):
    """계단식 강의실 고정 책상: 깊이 0.42, 상판 윗면 0.735m, 앞가림판과 철 다리 넷. 앞(-Y)이 칠판 쪽"""
    bv = .006 if l == 0 else 0
    slat(b, [(-.215, .701), (.205, .707), (.205, .735), (-.215, .729)] if l else [(-.215, .706), (-.210, .701), (.196, .7068), (.207, .716), (.207, .728), (.198, .7350), (-.209, .7292), (-.215, .7235)], 0, 0, "wood", MAPLE, smooth=20)
    if l == 0: slat(b, rect(.2045, .711, .2085, .7330), 0, 0, "wood", MAPLE2)
    slat(b, rect(-.178, .250, -.160, .700, .003 if l == 0 else 0), .010, -.010, "wood", MAPLE)
    if l < 2: slat(b, rect(-.155, .560, .020, .572), .040, -.040, "panel", "#3a3e42")
    for f in ((0, 1/3, 2/3, 1) if l < 2 else (0, .5, 1)):
        b.anchor(f, 0, .5); dx = .055 if f == 0 else -.055 if f == 1 else 0
        b.box(.042, .075, .655, (dx, -.095, .045), mat="panel", color="#4a4f54", bevel=bv, open="-z+z" if l else "")
        if l < 2:
            b.box(.042, .345, .036, (dx, -.010, .668), mat="panel", color="#4a4f54", bevel=.004 if l == 0 else 0); b.box(.080, .330, .012, (dx, -.060, 0), mat="panel", color="#4a4f54", bevel=.003 if l == 0 else 0)
            b.box(.042, .075, .036, (dx, -.095, .010), mat="panel", color="#3c4045")
        for y in (-.195, .080): dome(b, (dx+.028, y, .012), "+z", .008, .006); dome(b, (dx-.028, y, .012), "+z", .008, .006)
    if l == 0:
        for f in (1/6, 5/6):  # 상판 밑 콘센트 상자
            b.anchor(f, 0, .5); b.box(.17, .060, .062, (0, .125, .644), mat="plastic", color="#d6d6d1", bevel=.004); b.box(.060, .004, .040, (-.036, .1565, .655), mat="plastic", color="#efefeb"); b.box(.060, .004, .040, (.036, .1565, .655), mat="plastic", color="#efefeb")


def hall_seat(b, l, down):
    """접이 의자: 폭 0.52, 등 높이 0.86, 앉는 높이 0.44. 합판 등판과 앉는 판, 앞쪽에 천 받침. 앞은 -Y"""
    ply, cloth, leg = "#c98f55", "@#ffffff", "#3d4246"; n = (7, 4, 2)[l]; m = (6, 3, 2)[l]
    # 등판: 가로로 오목하고 위로 갈수록 뒤로 눕는다
    def back(x0, z0, x1, z1, off):
        g = []
        for i in range(m+1):
            z = z0+(z1-z0)*i/m; r = []
            for j in range(n+1):
                x = x0+(x1-x0)*j/n; r.append((x, .150+(z-.44)*.20-off-.030*(1-(x/.26)**2)+.018*((z-.60)/.26)**2, z))
            g.append(r)
        return g
    shell(b, back(-.248, .455, .248, .862, 0.), .011 if l < 2 else .014, "wood", ply, "#b57f49", 60)
    if l < 2: shell(b, back(-.215, .500, .215, .825, .022), .020, "fabric", cloth, None, 60)
    a = 0 if down else 78  # 앉는 판: 뒤쪽 경첩에서 들려 있다
    with b.at((0, .115, .425), (-a, 0, 0)):
        g = [[((-1+2*j/n)*.232, -.395+.42*i/m, .012*math.cos(math.pi*(i/m-.35))-.008*(1-(-1+2*j/n)**2)) for j in range(n+1)] for i in range(m+1)]
        g = [r for r in g]; shell(b, g, .012, "wood", ply, "#b57f49", 60)
        if l < 2: shell(b, [[(x*.90, y*.92-.012, z+.026) for x, y, z in r] for r in g], .022, "fabric", cloth, None, 60)
        if l == 0: b.box(.30, .040, .022, (0, -.020, -.040), mat="panel", color=leg, bevel=.004)
    for s in (-1, 1):  # 옆 받침
        x = s*.262
        if l == 2: b.box(.030, .050, .47, (x, .125, 0), mat="panel", color=leg, open="-z"); continue
        b.box(.030, .052, .44, (x, .125, .012), mat="panel", color=leg, bevel=.005 if l == 0 else 0, open="-z")
        bar(b, (x, .120, .43), (x, .188, .70), .022, .040, "panel", leg, (0, 1, 0)); b.box(.052, .210, .012, (x, .110, 0), mat="panel", color=leg, bevel=.003 if l == 0 else 0)
        for y in (.035, .185): dome(b, (x, y, .012), "+z", .009, .007)
        if l == 0: b.cyl(.020, .012, (x-.016 if s > 0 else x+.004, .118, .425), (0, 90, 0), "alu", GREY, 8)
    if l < 2: rod(b, (-.262, .150, .400), (.262, .150, .400), .013, (8, 5)[l], "panel", leg)


@P("in-eng", "hall-seat", "M")
def _(b, l): hall_seat(b, l, False)


@P("in-eng", "hall-seat-down", "M")
def _(b, l): hall_seat(b, l, True)


@P("in-eng", "step-nose", "XS", nominal=(1.4, .1, .1), stretch="x", ao=.6)
def _(b, l):
    """계단 코: 알루미늄 골판에 검은 고무 줄. 윗면이 z=0, 앞면이 y=0"""
    if l == 2: slat(b, [(-.004, -.026), (.050, -.002), (.050, .004), (-.004, .004)], 0, 0, "alu", "#9b9fa2"); return
    slat(b, [(-.004, -.030), (0., -.030), (0., 0.), (.052, 0.), (.052, .003), (.046, .0045), (-.001, .0045), (-.004, .0015)], 0, 0, "alu", "#a9adb0")
    for y in ((.010, .022, .034) if l == 0 else (.022,)): slat(b, rect(y-(.0035 if l == 0 else .014), .0045, y+(.0035 if l == 0 else .014), .0062), 0, 0, "rubber", "#1c1d1f")


# ═════════ 집성재와 303동 ═════════
@P("in-eng", "glulam", "S", nominal=(3., .5, .25), stretch="xyz", ground=False, ao=.35)
def _(b, l):
    """집성재 보: X 로 길다. 옆면(Y 쪽)에 켜 이음 줄이 보인다. 켜마다 색이 조금씩 다르다. 기둥은 세워서 쓴다"""
    rnd = b.rng; n = (14, 8, 3)[l]
    def tone(): v = abs(rnd.gauss(0, .085)); return "@#"+"".join(f"{int(max(0, min(255, 255*(1-v*k)))):02x}" for k in (.8, 1., 1.25))
    for s in (0, 1):
        rnd.seed(11+s)
        for i in range(n):
            a, c = i/n, (i+1)/n; V = [(0, 0, 0)]*4; A = [(0, a, s), (1, a, s), (1, c, s), (0, c, s)]
            b.raw(V, [[0, 1, 2, 3]] if s == 0 else [[3, 2, 1, 0]], "wood", tone(), anchors=A)
    m = (3, 2, 1)[l]
    for t in (0, 1):
        rnd.seed(31+t)
        for i in range(m):
            a, c = i/m, (i+1)/m; A = [(0, t, a), (1, t, a), (1, t, c), (0, t, c)]
            b.raw([(0, 0, 0)]*4, [[0, 1, 2, 3]] if t else [[3, 2, 1, 0]], "wood", tone(), anchors=A)
    for x in (0, 1):
        A = [(x, 0, 0), (x, 0, 1), (x, 1, 1), (x, 1, 0)]; b.raw([(0, 0, 0)]*4, [[0, 1, 2, 3]] if x else [[3, 2, 1, 0]], "wood", "@#d8cfc4", anchors=A)


@P("in-eng", "shoe-col", "S")
def _(b, l):
    """집성재 기둥 밑 검은 철 받침(0.58 각)과 볼트"""
    b.box(.64, .64, .020, mat="panel", color="#23262a", bevel=.004 if l == 0 else 0, open="-z"); b.box(.594, .594, .090, (0, 0, .020), mat="panel", color="#2a2d31", bevel=.003 if l == 0 else 0, open="-z")
    if l == 0:
        for s in (-1, 1):
            for t in (-.2, 0, .2): dome(b, (t, s*.297, .070), "-y" if s < 0 else "+y", .013, .010, "panel", "#3a3e43"); dome(b, (s*.297, t, .070), "+x" if s > 0 else "-x", .013, .010, "panel", "#3a3e43")


@P("in-eng", "plate-x", "XS", ground=False)
def _(b, l):
    """격자 보가 만나는 곳의 검은 ㄱ자 철물"""
    if l == 2: b.box(.12, .12, .20, (0, 0, -.10), mat="panel", color="#1e2124"); return
    for s in (-1, 1):
        b.box(.110, .008, .20, (s*.065, 0, -.10), mat="panel", color="#1e2124", bevel=.0015 if l == 0 else 0); b.box(.008, .110, .20, (0, s*.065, -.10), mat="panel", color="#1e2124", bevel=.0015 if l == 0 else 0)
        for z in (-.065, 0, .065): dome(b, (s*.080, -.004, z), "-y", .009, .008, "panel", "#50555a"); dome(b, (.004, s*.080, z), "+x", .009, .008, "panel", "#50555a")


@P("in-eng", "rail-net", "M", nominal=(1.3, .1, 1.1), stretch="x")
def _(b, l):
    """303동 위층 난간: 높이 1.10, 검은 평철 기둥과 두겁, 스테인리스 줄 그물, 안쪽 스테인리스 손잡이(높이 0.90)"""
    k = "#1f2225"
    for f in (0, 1):
        b.anchor(f, 0, .5); dx = .02 if f == 0 else -.02
        b.box(.040, .012, 1.07, (dx, 0, 0), mat="panel", color=k, bevel=.0015 if l == 0 else 0, open="-z")
        if l < 2: b.box(.11, .09, .010, (dx, 0, 0), mat="panel", color=k, open="-z"); bar(b, (dx, -.006, .87), (dx, -.075, .885), .012, .012, "stainless", STEEL)
    slat(b, rect(-.025, 1.065, .025, 1.077, .002 if l == 0 else 0), 0, 0, "panel", k); slat(b, rect(-.008, .080, .008, .095), 0, 0, "panel", k)
    for z in (.095, 1.055): slat(b, rect(-.004, z-.004, .004, z+.004), .02, -.02, "stainless", STEEL, caps=False)
    slat(b, [(-.080+.019*math.cos(2*math.pi*i/(10, 6, 4)[l]), .895+.019*math.sin(2*math.pi*i/(10, 6, 4)[l])) for i in range((10, 6, 4)[l])], 0, 0, "stainless", "#d3d6d7", smooth=60)
    for y, fl in ((-.0012, False), (.0012, True)):
        A = [(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)]; V = [(.03, y, .10), (-.03, y, .10), (-.03, y, 1.05), (.03, y, 1.05)]
        b.raw(V, [[3, 2, 1, 0]] if fl else [[0, 1, 2, 3]], "mesh", "#aeb3b6", anchors=A)


@P("in-eng", "rail-bar", "S", nominal=(1.3, .1, 1.1), stretch="x")
def _(b, l):
    """검은 얇은 난간: 높이 1.05, 가로 살 넷(계단석 옆, 벽 복도)"""
    k = "#1d2023"
    for f in (0, 1):
        b.anchor(f, 0, .5); b.box(.034, .012, 1.03, (.017 if f == 0 else -.017, 0, 0), mat="panel", color=k, open="-z")
        if l == 0: b.box(.09, .08, .010, (.017 if f == 0 else -.017, 0, 0), mat="panel", color=k, bevel=.002, open="-z")
    slat(b, rect(-.022, 1.025, .022, 1.040, .002 if l == 0 else 0), 0, 0, "panel", k)
    for z in (.18, .40, .62, .84): slat(b, rect(-.006, z-.006, .006, z+.006), .02, -.02, "panel", k, caps=False)


@P("in-eng", "clad", "S", nominal=(.9, .05, .9), stretch="xy", ground="wall")
def _(b, l):
    """검은 갈색 금속판 한 칸: 접은 테와 12mm 줄눈. 뒷면이 y=0, 앞면이 y=-0.04. 색은 놓을 때"""
    g = .006; c = "@#ffffff"
    def ring(o, y): return [(0+0, 0), o, y]
    def pts(o, y):
        return [(o, y, o), (-o, y, o), (-o, y, -o), (o, y, -o)], [(0, 0, .5), (1, 0, .5), (1, 1, .5), (0, 1, .5)]
    V, A = [], []
    for o, y in (((g, -.004), (g, -.036), (g+.004, -.040)) if l < 2 else ((0, -.030),)):
        v, a = pts(o, y); V += v; A += a
    F = [[len(V)-4+i for i in range(4)]]
    for r in range(len(V)//4-1): F += [[r*4+(i+1) % 4, r*4+i, r*4+4+i, r*4+4+(i+1) % 4][::-1] for i in range(4)]
    b.raw(V, F, "panel", c, 20, anchors=A)
    if l < 2: v, a = pts(0, -.003); b.raw(v, [[0, 1, 2, 3]], "dark", "#0c0c0d", anchors=a)


@P("in-eng", "jet", "S", ground="wall")
def _(b, l):
    """둥근 공기 분출구: 지름 0.38, 검은 도장, 속에 돌려 맞추는 구슬"""
    n = (24, 14, 8)[l]; k = "#141517"
    if l == 2: b.lathe([(.19, 0), (.17, .07), (.09, .03)], n, (0, 0, 0), (90, 0, 0), "panel", k, "none", smooth=50); b.lathe([(.09, .03), (0, .03)], n, (0, 0, 0), (90, 0, 0), "dark", "#050505", "none"); return
    b.lathe([(.192, 0), (.192, .012), (.182, .018), (.160, .022), (.155, .060), (.146, .066), (.137, .060), (.132, .020)], n, (0, 0, 0), (90, 0, 0), "panel", k, "none", smooth=40)
    b.lathe([(.132, .030), (.128, .062), (.108, .088), (.086, .094), (.080, .086), (.074, .020)], n, (0, 0, 0), (90, 0, 0), "panel", "#1d1f22", "none", smooth=60)
    b.lathe([(.074, .022), (0, .020)], n, (0, 0, 0), (90, 0, 0), "dark", "#040404", "none")


@P("in-eng", "spot-can", "S", ground=False)
def _(b, l):
    """검은 원통 스포트: 지름 0.075, 길이 0.16. 매다는 목이 원점, 아래(-Z)로 비춘다"""
    n = (16, 9, 6)[l]; k = "#17181a"
    b.lathe([(.034, -.215), (.0375, -.212), (.0375, -.060), (.030, -.050), (0, -.050)] if l < 2 else [(.0375, -.215), (.0375, -.050), (0, -.050)], n, mat="panel", color=k, caps="none", smooth=40)
    b.lathe([(0, -.200), (.032, -.206)], n, mat="lamp", color="#ffe9c4", caps="none")
    if l < 2: b.lathe([(.034, -.215), (.032, -.205)], n, mat="panel", color="#0b0b0c", caps="none"); b.box(.018, .018, .055, (0, 0, -.055), mat="panel", color=k); b.cyl(.024, .010, (0, 0, -.010), mat="panel", color=k, n=n)


@P("in-eng", "ply-face", "S", nominal=(2.4, .1, 1.1), stretch="xy", ao=.5)
def _(b, l):
    """합판 벽(화분 상자, 붙박이 옆면): 두께 0.06, 판 이음 줄 둘, 아래 들어간 검은 굽 0.08"""
    slat_ = lambda y0, y1, A0, A1, z0, z1, m, c: b.raw([(0, y0, z0), (0, y0, z0), (0, y0, z1), (0, y0, z1), (0, y1, z0), (0, y1, z0), (0, y1, z1), (0, y1, z1)], [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]], m, c, anchors=[(A0, 0, .5), (A1, 0, .5), (A1, 1, .5), (A0, 1, .5)]*2)
    cs = ("#d9b480", "#d3ad78", "#dcb886"); n = 3 if l < 2 else 1
    for i in range(n): slat_(-.060, 0, i/n, (i+1)/n, .080, 0, "wood", cs[i])
    slat_(-.030, 0, 0, 1, 0, 0, "dark", "#111213") if l == 9 else b.raw([(0, -.035, 0), (0, -.035, 0), (0, -.035, .08), (0, -.035, .08)], [[0, 1, 2, 3]], "dark", "#111213", anchors=[(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)])
    if l == 0:
        for i in (1, 2): b.raw([(-.0015, -.0605, .082), (.0015, -.0605, .082), (.0015, -.0605, -.002), (-.0015, -.0605, -.002)], [[0, 1, 2, 3]], "dark", "#7a5a34", anchors=[(i/3, 0, .5), (i/3, 0, .5), (i/3, 1, .5), (i/3, 1, .5)])


# ═════════ 304호 대회의실 ═════════
@P("in-eng", "conf-top", "M", nominal=(1.8, .75, .8), stretch="x")
def _(b, l):
    """회의 탁자 한 칸: 깊이 0.75, 높이 0.73, 호두색 상판, 회색 판다리, 앞쪽 전선 덮개. 앉는 쪽이 +Y"""
    bv = .004 if l == 0 else 0; W = "@#ffffff"
    slat(b, rect(-.375, .702, .375, .732, bv), 0, 0, "wood", W); slat(b, rect(-.352, .20, -.334, .702), .05, -.05, "wood", W)
    if l == 0: slat(b, rect(-.235, .7318, -.150, .7345, .001), .35, -.35, "alu", "#7d8286")
    for f in (0, 1):
        b.anchor(f, 0, .5); x = .045 if f == 0 else -.045; b.box(.030, .62, .690, (x, .0, .012), mat="panel", color="#54595e", bevel=bv, open="-z+z"); b.box(.060, .66, .012, (x, 0, 0), mat="panel", color="#3e4246", bevel=.003 if l == 0 else 0, open="-z")


@P("in-eng", "mic-goose", "S")
def _(b, l):
    """회의용 마이크: 받침 0.13 x 0.15, 휜 목 0.40m, 붉은 고리 등"""
    b.prism([(-.062, .070), (-.055, -.075), (.055, -.075), (.062, .070)], .022, mat="plastic", color="#26292c", bevel=.005 if l == 0 else 0)
    if l < 2: b.box(.030, .016, .004, (.020, -.045, .022), mat="plastic", color="#8a9094"); b.box(.075, .040, .003, (0, .030, .022), mat="dark", color="#0d0e0f")
    path = [(0, .010, .020), (0, .012, .16), (0, -.004, .28), (0, -.060, .375)]; p = spline(path, (5, 2, 1)[l])
    b.tube(p, .0042, (7, 5, 3)[l], "panel", "#191b1d", caps=False, smooth=70)
    with b.at((0, -.060, .375), (120, 0, 0)):
        if l < 2: b.cyl(.0085, .010, (0, 0, -.004), mat="lamp", color="#ff5a3c", n=(10, 6)[l])
        b.cyl(.0092, .062, (0, 0, .004), mat="fabric", color="#131416", n=(10, 6, 4)[l], bevel=.004)


# ═════════ 301동 S-Lab ═════════
@P("in-eng", "table-hex", "M")
def _(b, l):
    """모서리를 깎은 긴 탁자: 2.40 x 1.20 x 0.73, 단풍나무 상판, 검은 다리 둘(사진의 큰 탁자)"""
    pts = [(-1.20, -.30), (-.98, -.60), (.78, -.60), (1.20, -.22), (1.20, .22), (.78, .60), (-.98, .60), (-1.20, .30)]
    if l < 2:  # 모서리 둥글림
        q = []
        for i in range(len(pts)):
            a, c, d = Vector((*pts[i-1], 0)), Vector((*pts[i], 0)), Vector((*pts[(i+1) % len(pts)], 0))
            u, w = (a-c).normalized()*.07, (d-c).normalized()*.07; q += [(c+u)[:2], (c+(u+w)*.30)[:2], (c+w)[:2]] if l == 0 else [(c+u)[:2], (c+w)[:2]]
        pts = q
    b.prism(pts, .026, (0, 0, .704), mat="wood", color=MAPLE, bevel=.004 if l == 0 else 0)
    if l < 2: b.prism([(x*.997, y*.997) for x, y in pts], .010, (0, 0, .7105), mat="wood", color="#a77a48", caps=False)
    for x in (-.70, .62):
        b.box(.060, .060, .655, (x, 0, .030), mat="panel", color=BLACK, bevel=.006 if l == 0 else 0); b.box(.080, .80, .030, (x, 0, .008), mat="panel", color=BLACK, bevel=.008 if l == 0 else 0)
        if l < 2: b.box(.070, .76, .022, (x, 0, .682), mat="panel", color=BLACK); [b.cyl(.022, .010, (x, y, 0), mat="rubber", color="#0f1011", n=8) for y in (-.37, .37)]
    b.box(1.28, .060, .045, (-.04, 0, .640), mat="panel", color=BLACK)


@P("in-eng", "table-disc", "S")
def _(b, l):
    """둥근 탁자: 지름 1.10, 단풍나무 상판, 검은 원반 받침"""
    n = (40, 22, 12)[l]; b.lathe([(.546, 0), (.550, .004), (.550, .022), (.546, .026)] if l < 2 else [(.55, 0), (.55, .026)], n, (0, 0, .704), mat="wood", color=MAPLE, smooth=25)
    b.cyl(.036, .68, (0, 0, .020), mat="panel", color=BLACK, n=(14, 8, 5)[l], caps="none"); b.lathe([(.30, 0), (.30, .010), (.05, .030)], (28, 16, 8)[l], mat="panel", color=BLACK, caps="none", smooth=40)
    if l < 2: b.cyl(.13, .012, (0, 0, .692), mat="panel", color=BLACK, n=12)


@P("in-eng", "chair-shell", "M")
def _(b, l):
    """플라스틱 조가비 의자: 폭 0.47, 등 높이 0.80, 앉는 높이 0.45, 나무 다리 넷. 조가비 색은 놓을 때"""
    n, m = ((8, 10), (5, 6), (3, 4))[l]; c = "@#ffffff"; prof = spline([(-.225, .455), (-.12, .436), (.02, .432), (.13, .448), (.190, .520), (.215, .640), (.245, .795)], 4); g = []
    for i in range(m+1):
        t = i/m*(len(prof)-1); k = min(len(prof)-2, int(t)); f = t-k; y = prof[k][0]*(1-f)+prof[k+1][0]*f; z = prof[k][1]*(1-f)+prof[k+1][1]*f
        s = i/m; w = .205+.030*math.sin(math.pi*min(1, s*1.3))-.045*max(0, s-.82)/.18; up = .045*math.sin(math.pi*s)**.6
        r = []
        for j in range(n+1):
            u = -1+2*j/n; e = abs(u)**2.4; back = max(0, (s-.5)*2); r.append((u*w, y-e*.050*back, z+e*up*(1-back*.8)))
        g.append(r)
    shell(b, g, .007 if l < 2 else .010, "plastic", c, None, 60)
    for sx in (-1, 1):
        for sy, y0 in ((-1, -.120), (1, .110)):
            a, d = (sx*.125, y0, .425), (sx*.215, sy*.215+.01, 0)
            if l == 2: rod(b, a, d, .013, 4, "wood", "#d2a56c"); continue
            b.lathe([(.0095, 0), (.0150, .20), (.0140, (Vector(a)-Vector(d)).length)], (9, 6)[l], d, tuple(math.degrees(v) for v in (Vector(a)-Vector(d)).to_track_quat("Z", "Y").to_euler()), "wood", "#d2a56c", "bottom", smooth=60)
    if l < 2:
        for y in (-.105, .100): b.box(.27, .026, .010, (0, y, .418), mat="panel", color="#2a2c2e")
        b.box(.026, .23, .010, (0, 0, .410), mat="panel", color="#2a2c2e")


def star_base(b, l, col="#1c1e20", r=.30, z=.075):
    for i in range(5):
        a = math.radians(90+72*i); x, y = math.cos(a), math.sin(a)
        b.sweep(rect(-.020, -.014, .020, .014, .004 if l == 0 else 0), [(x*.03, y*.03, z+.035), (x*r, y*r, z)], True, l < 2, "plastic", col); caster(b, x*(r-.005), y*(r-.005), z-.008, .025, math.degrees(a)+40)
    b.cyl(.036, .060, (0, 0, z+.005), mat="plastic", color=col, n=(12, 7, 5)[l]); b.cyl(.024, .20, (0, 0, z+.06), mat="plastic", color="#26282b", n=(10, 6, 4)[l], caps="none"); b.cyl(.013, .13, (0, 0, z+.25), mat="chrome", color="#c9cdd0", n=(8, 5, 4)[l], caps="none")


@P("in-eng", "chair-split", "L")
def _(b, l):
    """등받이가 둘로 갈라진 회전 의자: 흰 틀, 연두 천(색은 놓을 때), 머리 받침, 다섯 갈래 다리(S-Lab 사진)"""
    fr, cloth = "#e4e4e0", "@#ffffff"; star_base(b, l, "#1f2123")
    b.box(.30, .28, .045, (0, .010, .425), mat="plastic", color="#2a2c2e", bevel=.010 if l == 0 else 0)
    n = (18, 10, 6)[l]; ring = lambda s, z, lift=0: [(math.copysign(abs(math.cos(a))**.72, math.cos(a))*.245*s, math.copysign(abs(math.sin(a))**.72, math.sin(a))*.235*s-.010, z+lift*math.sin(a)) for a in [2*math.pi*i/n for i in range(n)]]
    loft(b, [ring(.90, .458), ring(1.0, .470), ring(1.0, .505), ring(.94, .525)] if l < 2 else [ring(.98, .462), ring(.98, .522)], "fabric", cloth)
    for s in (-1, 1):  # 두 쪽 등판
        k = (12, 8, 5)[l]; R = []
        for dy, q in (((0, .86), (.018, 1.), (.040, 1.), (.050, .90)) if l < 2 else ((0, .95), (.045, .95))):
            R.append([(s*(.118+.012)+math.cos(a)*.098*q, .235+dy+.045*((math.sin(a)*.205*q+.02)/.2)**2*.25-abs(math.cos(a))*.012*(1 if math.cos(a)*s > 0 else 0), .775+math.sin(a)*.205*q) for a in [2*math.pi*i/k for i in range(k)]])
        loft(b, R, "fabric", cloth)
        if l < 2: loft(b, [[(x, y+.010, z) for x, y, z in R[-1]], [(x*.98+s*.002, y+.026, .775+(z-.775)*.93) for x, y, z in R[-1]]], "plastic", fr)
        b.tube(spline([(s*.120, .300, .74), (s*.105, .325, .58), (s*.060, .260, .455), (s*.040, .120, .435)], (4, 2, 1)[l]), .015, (8, 5, 4)[l], "plastic", fr, caps=False, smooth=60)
        # 팔걸이
        b.tube(spline([(s*.200, .080, .440), (s*.285, .070, .470), (s*.300, .060, .60), (s*.300, .055, .665)], (4, 2, 1)[l]), .016, (8, 5, 4)[l], "plastic", fr, caps=False, smooth=60); b.box(.075, .245, .026, (s*.300, .020, .665), mat="plastic", color="#d9dad6", bevel=.010 if l == 0 else 0)
    b.tube([(0, .315, .60), (0, .320, 1.02)], .012, (7, 5, 4)[l], "plastic", fr, caps=False); bar(b, (-.115, .322, .70), (.115, .322, .70), .020, .030, "plastic", fr)
    with b.at((0, .270, 1.085), (-8, 0, 0)): b.box(.27, .070, .125, (0, 0, 0), mat="fabric", color=cloth, bevel=.026 if l == 0 else .016, seg=2 if l == 0 else 1, center=True, smooth=60)


@P("in-eng", "lamp-glass", "S", ground=False)
def _(b, l):
    """유리 반사갓 전구: 봉 0.40m 끝에 골진 유리 갓(지름 0.17). 원점은 매다는 곳"""
    n = (20, 12, 7)[l]; b.cyl(.007, .40, (0, 0, -.40), mat="panel", color="#8c9194", n=(6, 5, 3)[l], caps="none"); b.lathe([(.034, -.480), (.034, -.400), (.012, -.392)], (12, 8, 5)[l], mat="alu", color="#a7acae", caps="both", smooth=30)
    b.lathe([(.036, -.480), (.060, -.520), (.082, -.580), (.086, -.622)], n, mat="glass" if l == 2 else "clear", color="#dfe7e8", caps="none", smooth=60)
    b.lathe([(.084, -.622), (.080, -.580), (.058, -.522), (.034, -.482)], n, mat="lamp", color="#fff3da", caps="none", smooth=60); b.lathe([(0, -.600), (.030, -.585), (.034, -.545), (.018, -.490)], (10, 7, 4)[l], mat="lamp", color="#ffffff", caps="none", smooth=70)


@P("in-eng", "tube-sq", "XS", nominal=(3., .1, .1), stretch="x", ground=False, ao=.4)
def _(b, l):
    """네모관 0.06 각. 색은 놓을 때"""
    slat(b, rect(-.030, 0, .030, .060, .004 if l == 0 else 0), 0, 0, "panel", "@#ffffff")


@P("in-eng", "pc-aio", "S")
def _(b, l):
    """흰 일체형 컴퓨터: 화면 0.55 x 0.33, 스탠드, 자판과 마우스. 화면은 앞(-Y)"""
    b.box(.555, .012, .420, (0, .000, .115), mat="alu", color="#c9cccd", bevel=.004 if l == 0 else 0); b.box(.550, .003, .080, (0, -.0072, .116), mat="panel", color="#dcdedd"); b.box(.548, .002, .330, (0, -.0070, .200), mat="tile", color="#0a0c0f")
    b.box(.18, .16, .006, (0, .045, 0), mat="alu", color="#c9cccd", bevel=.002 if l == 0 else 0)
    if l < 2: b.sweep(rect(-.075, -.003, .075, .003), [(0, .110, .004), (0, .095, .16), (0, .030, .26), (0, .010, .28)], True, True, "alu", "#c4c7c8", (0, 1, 0)); b.box(.42, .115, .012, (0, -.215, 0), (4, 0, 0), "plastic", "#e6e7e5", bevel=.003 if l == 0 else 0); b.box(.055, .100, .022, (.275, -.215, 0), mat="plastic", color="#eeefed", bevel=.010 if l == 0 else 0)
    else: b.box(.10, .006, .28, (0, .085, 0), (12, 0, 0), "alu", "#c4c7c8"); b.box(.44, .115, .012, (0, -.215, 0), mat="plastic", color="#e6e7e5")
    if l == 0:
        for i in range(5): b.box(.398, .0145, .003, (0, -.262+i*.0215, .0112+i*.0015), (4, 0, 0), "plastic", "#cfd1cf")


@P("in-eng", "bot-guide", "M")
def _(b, l):
    """원기둥 안내 로봇: 지름 0.34, 높이 1.22, 흰 몸에 검은 띠, 위 둥근 화면(S-Lab 사진의 흰 원기둥)"""
    n = (32, 18, 10)[l]; w = "#eceeed"
    b.lathe([(.165, 0), (.172, .012), (.172, .10), (.168, .11)], n, mat="plastic", color="#2a2d30", caps="bottom", smooth=35)
    b.lathe([(.168, .11), (.170, .60), (.168, .604)], n, mat="plastic", color=w, caps="none", smooth=35); b.lathe([(.164, .604), (.164, .644)], n, mat="plastic", color=BLACK, caps="none"); b.lathe([(.168, .644), (.166, .98), (.160, .985)], n, mat="plastic", color=w, caps="none", smooth=35)
    b.lathe([(.152, .985), (.152, 1.020)], n, mat="dark", color="#0d0e0f", caps="none"); b.lathe([(.156, 1.020), (.158, 1.030), (.158, 1.175), (.135, 1.212), (.06, 1.222), (0, 1.222)], n, mat="plastic", color=BLACK, caps="none", smooth=50)
    if l < 2: b.cyl(.105, .006, (0, -.152, 1.105), (90, 0, 0), "tile", "#101418", (24, 14)[l]); b.cyl(.060, .003, (0, -.158, 1.105), (90, 0, 0), "lamp", "#8fd6e8", (20, 12)[l]); b.box(.14, .012, .018, (0, -.166, .30), mat="dark", color="#141618")


@P("in-eng", "lamp-arm", "M")
def _(b, l):
    """큰 관절 스탠드등: 높이 약 2.1m, 검은 둥근 받침, 용수철 팔 둘, 갓 지름 0.30"""
    k, n = "#1b1d1f", (8, 6, 4)[l]
    b.lathe([(.17, 0), (.17, .018), (.02, .032)], (28, 16, 8)[l], mat="panel", color=k, caps="none", smooth=40); rod(b, (0, 0, .03), (0, 0, 1.10), .013, n, "panel", k)
    A, B, C = (0, 0, 1.10), (.42, 0, 1.92), (-.42, 0, 2.08)
    for s in ((-.022, .022) if l < 2 else (0,)): rod(b, (A[0], s, A[2]), (B[0], s, B[2]), .008, n, "panel", k); rod(b, (B[0], s, B[2]), (C[0], s, C[2]), .008, n, "panel", k)
    for p in (A, B, C): b.cyl(.020, .064, (p[0], .032, p[2]), (90, 0, 0), "panel", "#2b2e31", (10, 7, 5)[l])
    if l == 0:
        for a, c in ((A, B), (B, C)): u = Vector(c)-Vector(a); p, q = Vector(a)+u*.12, Vector(a)+u*.42; b.tube([(p+(q-p)*t/16+Vector((0, .012*math.sin(t*2.4), .012*math.cos(t*2.4))))[:] for t in range(17)], .0028, 4, "alu", GREY, caps=False)
    with b.at((C[0]-.02, 0, C[2]-.02), (0, 28, 0)): b.lathe([(.150, -.215), (.140, -.150), (.095, -.080), (.045, -.050), (.040, 0), (0, .004)], (24, 14, 8)[l], mat="panel", color=k, caps="none", smooth=50); b.lathe([(.040, -.060), (.092, -.088), (.136, -.155), (.147, -.213)], (24, 14, 8)[l], mat="panel", color="#d8d8d2", caps="none", smooth=50); b.lathe([(0, -.165), (.034, -.148), (.036, -.110), (.018, -.070)], (10, 7, 5)[l], mat="lamp", color="#fff0d2", caps="none", smooth=70)


@P("in-eng", "stair-loft", "XL")
def _(b, l):
    """다락 계단: 폭 0.92, 단 12개(단높이 0.19, 디딤 0.24), 검은 철 옆판, 붉은 갈색 나무 디딤판, 양쪽 난간. 아래 끝이 -Y, +Y 로 오른다"""
    k, w, N = "#191b1d", "#7d3a26", 12; R, T = .19, .24
    for i in range(N):
        y, z = i*T, (i+1)*R; b.box(.86, .275, .034, (0, y+.12, z-.034), mat="wood", color=w, bevel=.005 if l == 0 else 0)
        if l == 0: b.box(.84, .030, .030, (0, y+.23, z-.066), mat="panel", color=k)
    L = N*T; H = N*R
    for s in (-1, 1):
        x = s*.445; bar(b, (x, -.06, .04), (x, L+.02, H-.04), .012, .22, "panel", k, (0, 0, 1))
        for i in range(0, N+1, 2 if l < 2 else 4): y = i*T; b.box(.030, .012, .92, (x, y, i*R+.05), mat="panel", color=k)
        bar(b, (x, -.02, .97), (x, L+.02, H+.95), .050, .012, "panel", k); 
        for q in ((.24, .46, .68) if l == 0 else (.46,)): bar(b, (x, -.02, q+.05), (x, L+.02, H+q+.03), .008, .012, "panel", k)


# ═════════ 13동 물리 실험실 ═════════
@P("in-eng-lab", "lab-bench", "L")
def _(b, l):
    """실험대: 1.80 x 0.75 x 0.85, 검은 내산 상판, 회색 철 다리, 서랍 셋, 가운데 콘센트 덮개. 앉는 쪽은 앞(-Y)과 뒤"""
    bv = .004 if l == 0 else 0; g, g2 = "#c9ccca", "#b4b8b7"
    b.box(1.80, .75, .025, (0, 0, .825), mat="tile", color="#1b1d1f", bevel=.004 if l == 0 else 0)
    if l < 2: b.box(1.70, .65, .012, (0, 0, .813), mat="plastic", color="#26282a", open="+z")
    for x in (-.85, .85):
        for y in (-.31, .31): b.box(.045, .045, .80, (x, y, .015), mat="panel", color=g, bevel=bv, open="-z+z"); l < 2 and b.cyl(.020, .018, (x, y, 0), mat="rubber", color="#1c1d1e", n=(10, 6)[l])
        b.box(.040, .60, .040, (x, 0, .12), mat="panel", color=g2)
    b.box(1.66, .040, .040, (0, 0, .125), mat="panel", color=g2); b.box(1.66, .035, .060, (0, -.312, .752), mat="panel", color=g); b.box(1.66, .035, .060, (0, .312, .752), mat="panel", color=g)
    b.box(.42, .56, .56, (.58, 0, .20), mat="panel", color="#d9dbd8", bevel=bv)
    for i in range(3 if l < 2 else 1):
        z = .215+i*.182; b.box(.396, .014, .168 if l < 2 else .53, (.58, -.286, z), mat="panel", color="#e3e5e2", bevel=.002 if l == 0 else 0)
        if l < 2: b.box(.12, .018, .012, (.58, -.300, z+.125), mat="alu", color="#8b9194", bevel=.003 if l == 0 else 0)
    # 가운데 콘센트 덮개
    b.prism([(-.075, 0), (.075, 0), (.050, .135), (-.050, .135)], 1.10, (-.55, 0, .850), (90, 0, 90), "panel", "#dcdedb", bevel=.004 if l == 0 else 0)
    if l < 2:
        for s in (-1, 1):
            for x in (-.40, -.13, .14, .41):
                with b.at((x, s*.0625, .918), (s*-10.5+(0 if s < 0 else 0), 0, 0 if s < 0 else 180)): b.box(.085, .006, .075, (0, -.004, -.037), mat="plastic", color="#f1f1ed", bevel=.002 if l == 0 else 0); [b.cyl(.0165, .003, (q, -.0072, 0), (90, 0, 0), "dark", "#55585a", (12, 6)[l]) for q in (-.020, .020)]


@P("in-eng-lab", "stool-lab", "S")
def _(b, l):
    """등받이 없는 실험 의자: 높이 0.58, 앉는 판 지름 0.34(색은 놓을 때), 크롬 다리 넷과 발 고리"""
    n = (24, 14, 8)[l]; b.lathe([(.150, 0), (.168, .008), (.172, .024), (.160, .046), (.10, .054), (0, .054)], n, (0, 0, .526), mat="fabric", color="@#ffffff", caps="bottom", smooth=50)
    b.cyl(.100, .012, (0, 0, .514), mat="panel", color="#2a2c2e", n=n); b.cyl(.018, .20, (0, 0, .32), mat="chrome", color="#c5c9cc", n=(10, 6, 4)[l], caps="none")
    for i in range(4):
        a = math.radians(45+90*i); x, y = math.cos(a), math.sin(a); b.tube([(x*.030, y*.030, .500), (x*.095, y*.095, .490), (x*.205, y*.205, .012)] if l < 2 else [(x*.05, y*.05, .50), (x*.205, y*.205, 0)], .0115, (8, 5, 3)[l], "chrome", "#c5c9cc", caps=False)
        if l < 2: b.cyl(.015, .016, (x*.207, y*.207, 0), mat="rubber", color="#1c1d1e", n=(8, 5)[l])
    if l < 2: R = .163; b.tube([(R*math.cos(2*math.pi*i/(20, 12)[l]), R*math.sin(2*math.pi*i/(20, 12)[l]), .185) for i in range((20, 12)[l])], .007, (6, 4)[l], "chrome", "#c5c9cc", loop=True)


@P("in-eng-lab", "air-track", "M")
def _(b, l):
    """에어트랙: 길이 2.00, 세모 알루미늄관(한 변 0.075), 구멍 줄, 눈금띠, 수평 나사 다리, 양끝 완충 용수철. 상판 위 z=0"""
    L = 2.0; z0 = .085; tri = [(-.052, z0), (.052, z0), (.004, z0+.078), (-.004, z0+.078)]
    ext(b, tri, "x", -L/2, L/2, mat="alu", color="#c3c8ca", smooth=10); b.box(L, .080, .030, (0, 0, z0-.030), mat="alu", color="#a4a9ac", bevel=.003 if l == 0 else 0)
    if l < 2:
        n = (34, 12)[l]; sl = .078/.048; up = Vector((0, -.078, .048)).normalized()
        for s in (-1, 1):
            for i in range(n):
                x = -L/2+.05+(L-.10)*i/(n-1)
                for t in ((.32, .72) if l == 0 else (.5,)):
                    y, z = s*(.052-.048*t), z0+.078*t; u = Vector((1, 0, 0)); v = Vector((0, -s*.048, .078)).normalized(); w = Vector((0, s*.078, .048)).normalized(); c = Vector((x, y, z))+w*.0006; r = .0024 if l == 0 else .004
                    q = [(c+u*r*a+v*r*d)[:] for a, d in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b.raw(q, [[0, 1, 2, 3] if s < 0 else [3, 2, 1, 0]], "dark", "#1c1f22")
        c = Vector((0, -.0405, z0-.012)); b.quad((-L/2, -.0405, z0-.022), (L/2, -.0405, z0-.022), (L/2, -.0405, z0-.006), (-L/2, -.0405, z0-.006), "plastic", "#e8d35a")
        for i in range((41, 0)[l]): x = -L/2+L*i/40; h = .010 if i % 2 == 0 else .006; b.quad((x-.0008, -.0409, z0-.006-h), (x+.0008, -.0409, z0-.006-h), (x+.0008, -.0409, z0-.006), (x-.0008, -.0409, z0-.006), "plastic", "#26282a")
    for x in (-.72, .72):
        b.box(.050, .20, .014, (x, 0, .041), mat="panel", color="#3a3e42", bevel=.003 if l == 0 else 0)
        for y in (-.080, .080): b.cyl(.007, .040, (x, y, .002), mat="alu", color="#9ea3a6", n=(8, 5, 4)[l], caps="none"); b.cyl(.016, .008, (x, y, 0), mat="rubber", color="#17181a", n=(12, 7, 5)[l]); l < 2 and b.cyl(.013, .010, (x, y, .055), mat="plastic", color="#1f2123", n=(12, 7)[l])
    for s in (-1, 1):
        b.box(.012, .100, .125, (s*(L/2+.006), 0, z0-.028), mat="panel", color="#2c4a78", bevel=.003 if l == 0 else 0)
        if l == 0: b.tube([(s*(L/2-.004-.040*t/26), .009*math.cos(t*1.6), z0+.095+.009*math.sin(t*1.6)) for t in range(27)], .0011, 4, "alu", "#c5cacc", caps=False)
    b.cyl(.021, .045, (L/2-.10, .040, z0-.014), (-90, 0, 0), "plastic", "#202224", (14, 8, 5)[l])


@P("in-eng-lab", "glider", "S")
def _(b, l):
    """에어트랙 활차: 길이 0.13, ㅅ자 알루미늄판, 위에 깃발판과 추 걸이. 색은 놓을 때. 원점은 트랙 꼭대기"""
    c = "@#ffffff"; h = .066
    for s in (-1, 1):
        V = [(-.065, 0, .006), (.065, 0, .006), (.065, s*.040, -h+.006), (-.065, s*.040, -h+.006)]; n = Vector((0, s*.066, .040)).normalized()*.004; W = [(Vector(v)+n)[:] for v in V]
        b.raw(V+W, [[4, 5, 6, 7], [3, 2, 1, 0], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] if s < 0 else [[7, 6, 5, 4], [0, 1, 2, 3], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]], "panel", c)
        if l < 2: b.cyl(.0045, .030, (0, s*.031, -.030), (90 if s < 0 else -90, 0, 0), "alu", "#c5cacc", (8, 5)[l]); b.cyl(.017, .010, (0, s*.052, -.030), (90 if s < 0 else -90, 0, 0), "chrome", "#c0c4c6", (14, 8)[l])
    b.box(.130, .018, .010, (0, 0, .008), mat="panel", color=c, bevel=.002 if l == 0 else 0); b.box(.100, .003, .050, (0, 0, .018), mat="dark", color="#17191b")
    if l < 2:
        for s in (-1, 1): b.box(.004, .022, .022, (s*.067, 0, .006), mat="alu", color="#c5cacc")


@P("in-eng-lab", "blower", "S")
def _(b, l):
    """에어트랙 송풍기: 0.26 x 0.30 x 0.24, 회색 상자, 앞 살창과 손잡이, 뒤에서 나온 골진 호스"""
    b.box(.26, .30, .22, (0, 0, .018), mat="panel", color="#d5d7d3", bevel=.010 if l == 0 else 0)
    if l < 2:
        for i in range((9, 4)[l]): b.box(.17, .004, .007, (0, -.151, .055+i*(.014 if l == 0 else .031)), mat="dark", color="#1d1f21")
        b.cyl(.020, .016, (.080, -.150, .198), (90, 0, 0), "plastic", "#1d1f22", (14, 8)[l]); b.box(.018, .006, .026, (-.085, -.151, .185), mat="plastic", color="#b3382b")
        for x in (-.10, .10):
            for y in (-.12, .12): b.cyl(.012, .018, (x, y, 0), mat="rubber", color="#17181a", n=8)
        b.tube(spline([(-.05, 0, .235), (-.05, 0, .285), (.05, .010, .285), (.05, .010, .236)], 3), .008, 6, "plastic", "#2a2c2e")
    k = (30, 12, 5)[l]; pts = spline([(0, .15, .12), (0, .26, .14), (.05, .36, .24), (.10, .42, .33)], (8, 4, 2)[l]); n = len(pts)
    b.tube(pts, .022, (10, 7, 4)[l], "plastic", "#5a5f63", caps=False, smooth=30, scale=[1+.10*(i % 2) for i in range(n)] if l == 0 else None)


def meter(b, l, w, d, h, body, face):
    b.box(w, d, h, (0, 0, .012), mat="panel", color=body, bevel=.006 if l == 0 else 0); b.box(w*.965, .006, h*.93, (0, -d/2-.002, .012+h*.035), mat="plastic", color=face, bevel=.002 if l == 0 else 0)
    if l < 2: [b.box(.030, .020, .012, (sx*w*.38, sy*d*.36, 0), mat="rubber", color="#17181a") for sx in (-1, 1) for sy in (-1, 1)]


@P("in-eng-lab", "oscope", "S")
def _(b, l):
    """디지털 오실로스코프: 0.34 x 0.14 x 0.16, 검푸른 화면에 파형 두 줄, 손잡이와 단자 넷"""
    meter(b, l, .34, .13, .150, "#d3d6d6", "#3b4148"); y = -.0705
    b.box(.176, .003, .112, (-.066, y, .031), mat="tile", color="#070b10"); q = y-.0021
    for c, z, a, f, e in (("#ffe04a", .100, .018, 3, .0011), ("#4ad7ff", .062, .012, 5, .0010)):
        n = (44, 16, 6)[l]
        for i in range(n):
            x0, x1 = -.150+.168*i/n, -.150+.168*(i+1)/n; g = lambda x: z+a*math.sin((x+.150)/.168*2*math.pi*f*(1 if l < 2 else .34))
            b.quad((x0, q, g(x0)-e), (x1, q, g(x1)-e), (x1, q, g(x1)+e), (x0, q, g(x0)+e), "lamp", c)
    if l == 0:
        for i in range(9): b.quad((-.150+.021*i-.0003, q+.0006, .035), (-.150+.021*i+.0003, q+.0006, .035), (-.150+.021*i+.0003, q+.0006, .139), (-.150+.021*i-.0003, q+.0006, .139), "plastic", "#24323a")
    if l < 2:
        for i, (x, z, r) in enumerate([(.058, .128, .008), (.090, .128, .008), (.122, .128, .008), (.150, .128, .006), (.060, .088, .011), (.095, .088, .011), (.130, .088, .011), (.060, .054, .008), (.095, .054, .008)]): b.lathe([(r, 0), (r*.86, .012), (0, .012)], (12, 7)[l], (x, y, z), (90, 0, 0), "plastic", "#cfd3d3" if i > 3 else "#7d868c", "none", smooth=40)
        for i, c in enumerate(("#ffe04a", "#4ad7ff", "#c8cccd", "#c8cccd")): b.cyl(.0075, .014, (.045+.034*i, y, .022), (90, 0, 0), "chrome", "#c9cdcf", (10, 6)[l]); l == 0 and b.box(.014, .002, .003, (.045+.034*i, y-.0005, .034), mat="plastic", color=c)
        b.tube([(-.13, .02, .162), (-.13, .02, .188), (.13, .02, .188), (.13, .02, .162)], .007, (6, 4)[l], "plastic", "#4a5157")


@P("in-eng-lab", "func-gen", "S")
def _(b, l):
    """함수발생기: 0.25 x 0.22 x 0.09, 초록 숫자 화면, 단추 줄과 큰 손잡이, 단자 둘"""
    meter(b, l, .25, .22, .085, "#cfd2cf", "#4a5054"); y = -.1155
    b.box(.105, .003, .030, (-.055, y, .052), mat="dark", color="#07100b"); 
    for i in range((6, 1)[min(l, 1)]): b.quad((-.100+.0155*i+(0 if l == 0 else .002), y-.002, .058), (-.100+.0155*i+(.011 if l == 0 else .080), y-.002, .058), (-.100+.0155*i+(.011 if l == 0 else .080), y-.002, .076), (-.100+.0155*i+(0 if l == 0 else .002), y-.002, .076), "lamp", "#5dffa0")
    if l < 2:
        for i in range(6): b.box(.012, .005, .008, (-.098+.017*i, y-.002, .030), mat="plastic", color="#e5e6e2")
        b.lathe([(.017, 0), (.015, .016), (0, .016)], (16, 9)[l], (.045, y, .056), (90, 0, 0), "plastic", "#22262a", "none", smooth=40); b.lathe([(.009, 0), (.008, .012), (0, .012)], (12, 7)[l], (.090, y, .072), (90, 0, 0), "plastic", "#22262a", "none", smooth=40)
        for x in (.062, .096): b.cyl(.0075, .014, (x, y, .026), (90, 0, 0), "chrome", "#c9cdcf", (10, 6)[l])


@P("in-eng-lab", "power-dc", "S")
def _(b, l):
    """직류 전원장치: 0.21 x 0.28 x 0.15, 빨간 숫자 화면 둘, 손잡이 넷, 빨강 검정 초록 단자"""
    meter(b, l, .21, .28, .145, "#c3c8ca", "#dfe2df"); y = -.1455
    for x, c in ((-.048, "#ff4a36"), (.048, "#ff4a36")):
        b.box(.075, .003, .032, (x, y, .108), mat="dark", color="#160605")
        for i in range(3 if l == 0 else 1): b.quad((x-.028+.020*i, y-.002, .113), (x-.028+.020*i+(.014 if l == 0 else .054), y-.002, .113), (x-.028+.020*i+(.014 if l == 0 else .054), y-.002, .135), (x-.028+.020*i, y-.002, .135), "lamp", c)
        if l < 2: [b.lathe([(.012, 0), (.010, .015), (0, .015)], (14, 8)[l], (x+dx, y, .080), (90, 0, 0), "plastic", "#24282b", "none", smooth=40) for dx in (-.018, .022)]
    if l < 2:
        for x, c in ((-.045, "#1a1b1d"), (0, "#2f8a4a"), (.045, "#c0302a")): b.cyl(.010, .020, (x, y, .038), (90, 0, 0), "plastic", c, (12, 7)[l]); b.cyl(.004, .026, (x, y, .038), (90, 0, 0), "chrome", "#c9cdcf", 6)
        b.box(.016, .006, .022, (-.085, y-.002, .030), mat="plastic", color="#22262a")


@P("in-eng-lab", "multimeter", "S")
def _(b, l):
    """손에 드는 멀티미터: 0.085 x 0.18, 노란 고무 테, 회전 스위치, 붉은 선과 검은 선"""
    b.box(.088, .180, .034, mat="rubber", color="#d8a928", bevel=.009 if l == 0 else 0); b.box(.072, .162, .004, (0, 0, .0335), mat="plastic", color="#33373a", bevel=.002 if l == 0 else 0)
    b.box(.058, .036, .002, (0, .052, .0375), mat="tile", color="#a9b59f")
    if l < 2: b.cyl(.021, .007, (0, -.012, .0375), mat="plastic", color="#17191b", n=(18, 10)[l]); [b.cyl(.0055, .003, (x, -.066, .0375), mat="dark", color=c, n=8) for x, c in ((-.022, "#111"+"111"), (0, "#a02a24"), (.022, "#a02a24"))]
    for s, c in ((-1, "#18191b"), (1, "#b8332b")):
        b.tube(spline([(s*.011, -.066, .040), (s*.018, -.105, .050), (s*.10, -.15, .006), (s*.16, -.06, .004), (s*.115, .02, .004), (s*.15, .10, .004)], (6, 3, 1)[l]), .0022, (5, 4, 3)[l], "rubber", c, caps=False); l < 2 and b.tube([(s*.15, .10, .006), (s*.155, .19, .006)], .0052, (7, 5)[l], "plastic", c)


@P("in-eng-lab", "cable-rack", "M", ground="wall")
def _(b, l):
    """실험 전선 걸이: 벽에 붙은 흰 판 0.70 x 0.12, 홈마다 늘어진 전선 열네 줄(길이 0.55~0.95)"""
    b.box(.70, .014, .12, (0, -.007, 1.40), mat="panel", color="#e2e3df", bevel=.003 if l == 0 else 0); b.box(.70, .080, .010, (0, -.050, 1.44), mat="panel", color="#c9ccc9")
    cs = ("#b8332b", "#18191b", "#2f6fb5", "#d9b32c", "#2f8a4a"); n = (14, 14, 7)[l]
    for i in range(n):
        x = -.31+.62*i/(n-1); c = cs[(i*3+i//5) % 5]; h = .27+.20*b.rng.random(); r = .0036 if l < 2 else .008
        b.tube(spline([(x-.006, -.075, 1.452), (x-.012, -.085, 1.30), (x-.010, -.080, 1.44-h*1.6), (x, -.078, 1.42-h*2), (x+.010, -.080, 1.44-h*1.6), (x+.012, -.085, 1.30), (x+.006, -.075, 1.452)], (4, 2, 1)[l]), r, (5, 4, 3)[l], "rubber", c, caps=False)
        if l == 0: b.cyl(.0062, .045, (x-.006, -.075, 1.446), mat="plastic", color=c, n=7); b.cyl(.0062, .045, (x+.006, -.075, 1.446), mat="plastic", color=c, n=7)


@P("in-eng-lab", "optic-rail", "M")
def _(b, l):
    """광학대: 1.20m 검은 레일, 레이저, 이중 틈 틀, 렌즈, 흰 가림판. 빛은 -X 에서 +X 로"""
    b.box(1.20, .090, .034, (0, 0, .018), mat="alu", color="#33373b", bevel=.004 if l == 0 else 0)
    if l < 2: b.box(1.20, .034, .010, (0, 0, .052), mat="alu", color="#24272a"); b.quad((-.58, -.0457, .026), (.58, -.0457, .026), (.58, -.0457, .042), (-.58, -.0457, .042), "plastic", "#e8d35a")
    for x in (-.50, .50): b.box(.050, .15, .018, (x, 0, 0), mat="panel", color="#2a2d30", bevel=.003 if l == 0 else 0)
    def post(x, h=.125):
        b.box(.055, .080, .024, (x, 0, .062), mat="alu", color="#1f2225", bevel=.003 if l == 0 else 0); b.cyl(.0065, h, (x, 0, .084), mat="stainless", color="#c5cacc", n=(10, 6, 4)[l], caps="none"); l < 2 and b.cyl(.012, .016, (x, -.045, .074), (90, 0, 0), "plastic", "#15171a", (12, 7)[l])
    post(-.48); b.cyl(.021, .20, (-.58, 0, .225), (0, 90, 0), "alu", "#17191b", (18, 10, 6)[l]); b.cyl(.0055, .003, (-.379, 0, .225), (0, 90, 0), "lamp", "#ff3b2e", 8); l < 2 and b.box(.05, .002, .018, (-.50, -.0212, .216), mat="plastic", color="#e8d35a")
    post(-.14); b.box(.006, .080, .080, (-.14, 0, .185), mat="panel", color="#2a2d30"); b.box(.007, .006, .030, (-.14, 0, .210), mat="lamp", color="#ff6a55")
    post(.16); b.tube([(.16, .043*math.cos(2*math.pi*i/(24, 14, 8)[l]), .225+.043*math.sin(2*math.pi*i/(24, 14, 8)[l])) for i in range((24, 14, 8)[l])], .006, (6, 4, 3)[l], "alu", "#17191b", loop=True); b.lathe([(0, -.007), (.040, 0), (0, .007)], (20, 12, 7)[l], (.16, 0, .225), (0, 90, 0), "clear", "#dff0ef", "none", smooth=60)
    post(.52, .10); b.box(.005, .22, .20, (.52, 0, .160), mat="panel", color="#f0f0ec"); 
    for i in range(-3, 4): b.box(.001, .010 if i else .016, .012, (.5168, i*.026, .219), mat="lamp", color=("#ff3b2e", "#ff5a4a", "#c23127", "#7a221c")[abs(i)])


@P("in-eng-lab", "stand-rod", "S")
def _(b, l):
    """실험 스탠드: 받침 0.21 x 0.14, 봉 0.70, 가로봉과 용수철에 매단 추"""
    b.box(.21, .14, .016, (0, 0, 0), mat="panel", color="#3d4a55", bevel=.004 if l == 0 else 0); rod(b, (0, .040, .016), (0, .040, .70), .006, (9, 6, 4)[l], "stainless", "#c5cacc", True)
    b.box(.030, .034, .036, (0, .034, .60), mat="alu", color="#8b9194", bevel=.004 if l == 0 else 0); rod(b, (-.02, .024, .618), (.17, .024, .618), .005, (8, 5, 4)[l], "stainless", "#c5cacc", True)
    n = (110, 40, 12)[l]; k = (18, 8, 3)[l]; b.tube([(.155+.009*math.cos(2*math.pi*k*i/n), .024+.009*math.sin(2*math.pi*k*i/n), .610-.22*i/n) for i in range(n+1)], .0012 if l < 2 else .003, (4, 3, 3)[l], "stainless", "#aeb3b6", caps=False)
    b.lathe([(.004, .390), (.004, .372), (.021, .366), (.021, .316), (0, .316)][::-1], (16, 9, 6)[l], (.155, .024, 0), mat="chrome", color="#c9a35a", caps="none", smooth=30); l < 2 and b.box(.026, .003, .36, (.200, .030, .250), mat="wood", color="#e2c07f")


@P("in-eng-lab", "wave-frame", "L")
def _(b, l):
    """진자 파동 틀: 폭 1.60, 높이 0.98, 나무 틀. 공과 실은 게임에서 움직인다. 줄이 매달리는 높이 z=0.93"""
    w = "#c99a5e"; bv = .004 if l == 0 else 0
    b.box(1.60, .42, .030, (0, 0, .012), mat="wood", color=w, bevel=bv)
    for s in (-1, 1):
        for t in (-1, 1): bar(b, (s*.77, t*.185, .040), (s*.77, t*.022, .940), .028, .040, "wood", w, (0, 1, 0), True, .003)
        b.box(.028, .20, .026, (s*.77, 0, .42), mat="wood", color=w, bevel=bv); l < 2 and [b.cyl(.013, .014, (s*.70, t*.16, 0), mat="rubber", color="#17181a", n=8) for t in (-1, 1)]
    b.box(1.62, .050, .034, (0, 0, .940), mat="wood", color=w, bevel=bv); b.box(1.50, .010, .012, (0, 0, .928), mat="alu", color="#b9bfc2")
    if l < 2:
        for i in range(12): b.cyl(.004, .016, (-.688+i*.125, 0, .916), mat="chrome", color="#c9cdcf", n=(8, 5)[l])


@P("in-eng-lab", "vdg-ball", "S")
def _(b, l):
    """정전 발전기: 받침 0.30, 투명 기둥, 지름 0.26 금속 공, 옆의 작은 방전 공"""
    n = (28, 16, 9)[l]; b.box(.32, .24, .10, mat="panel", color="#7c2e2a", bevel=.006 if l == 0 else 0); b.cyl(.042, .36, (-.03, 0, .10), mat="plastic", color="#d9d4c4", n=(16, 9, 6)[l], caps="none"); m = (14, 8, 5)[l]
    b.lathe([(.130*math.sin(math.pi*max(.001, i/m)), .130-.130*math.cos(math.pi*i/m)) for i in range(m+1)], n, (-.03, 0, .425), mat="chrome", color="#cfd3d5", caps="none", smooth=70)
    rod(b, (.12, 0, .10), (.12, 0, .52), .006, (8, 5, 3)[l], "stainless", "#c5cacc"); b.lathe([(.030*math.sin(math.pi*max(.001, i/8)), .030-.030*math.cos(math.pi*i/8)) for i in range(9)], (14, 9, 6)[l], (.12, 0, .515), mat="chrome", color="#cfd3d5", caps="none", smooth=70)
    if l < 2: b.cyl(.014, .014, (.10, -.120, .05), (90, 0, 0), "plastic", "#17191b", (14, 8)[l]); b.box(.050, .004, .030, (-.08, -.121, .035), mat="plastic", color="#e8d35a")


# ═════════ 42동 예인수조 ═════════
@P("in-eng-tank", "tank-rail", "M", nominal=(2.5, .6, .5), stretch="x")
def _(b, l):
    """수조 가장자리: 콘크리트 턱(폭 0.52, 높이 0.34), 레일 받침 다섯, 전차 레일, 바깥쪽 전선 홈. 물 쪽이 앞(-Y)"""
    slat(b, rect(-.26, 0, .26, .34, .012 if l == 0 else 0), 0, 0, "concrete", "#a7a8a3", caps=l == 0)
    r = [(-.055, .372), (.055, .372), (.055, .382), (.010, .392), (.008, .452), (.030, .466), (.032, .494), (-.032, .494), (-.030, .466), (-.008, .452), (-.010, .392), (-.055, .382)] if l < 2 else rect(-.032, .37, .032, .494)
    slat(b, [(y-.03, z) for y, z in r], 0, 0, "alu", "#6e7478", caps=False, smooth=25)
    if l < 2:
        slat(b, rect(-.027-.030, .4945, .027-.030, .4965), 0, 0, "chrome", "#c4c9cc", caps=False)
        for i in range(5):
            b.anchor((i+.5)/5, 0, .5); b.box(.18, .20, .032, (0, -.03, .34), mat="panel", color="#4d5356", bevel=.004 if l == 0 else 0)
            for s in (-1, 1): b.box(.050, .034, .020, (0, -.03+s*.066, .372), (0, 0, 0), "panel", "#5a6165"); dome(b, (0, -.03+s*.078, .392), "+z", .014, .016)
    slat(b, rect(.150, .34, .235, .40), 0, 0, "panel", "#8f9699", caps=False); slat(b, [(.192+.012*math.cos(2*math.pi*i/6), .412+.012*math.sin(2*math.pi*i/6)) for i in range(6)], 0, 0, "rubber", "#b2322a", caps=False, smooth=60)


@P("in-eng-tank", "tank-cable", "M", ground="wall")
def _(b, l):
    """전차 전원 전선 걸이 한 마디(1.20m): 위 C 레일, 고리 바퀴 둘, 늘어진 납작 전선 셋. 벽이 y=0, 레일 윗면이 z=0"""
    b.box(1.20, .060, .050, (0, -.13, -.050), mat="alu", color="#8b9194", open="+x-x" if l else ""); l < 2 and [b.box(.050, .130, .008, (x, -.065, -.008), mat="alu", color="#7b8184") for x in (-.45, .45)]
    k = (12, 7, 4)[l]
    for q, c in (((-.022, "#1b1c1e"), (0, "#232527"), (.022, "#1b1c1e")) if l < 2 else ((0, "#1d1f21"),)):
        for s in (-1, 1):
            x0 = s*.30; pts = [(x0-.30+.60*i/k, -.13+q, -.085-(.40+q*2)*(1-(2*i/k-1)**2)**.8) for i in range(k+1)]; w = .009 if l < 2 else .022
            b.sweep(rect(-.0045, -w, .0045, w), pts, True, False, "rubber", c, (0, 1, 0), smooth=50)
    if l < 2:
        for x in (-.60, 0, .60): b.box(.060, .070, .034, (x*.985, -.13, -.088), mat="panel", color="#50575b", bevel=.004 if l == 0 else 0)


@P("in-eng-tank", "tank-light", "S", ground="wall")
def _(b, l):
    """벽등: 길이 1.25, 벽에서 0.30 나온 팔 둘, 아래를 비추는 흰 반사갓과 등 둘. 벽이 y=0, 팔 높이가 z=0"""
    for x in (-.45, .45): b.box(.030, .30, .030, (x, -.15, -.015), mat="panel", color="#c9ccca"); l < 2 and b.box(.070, .010, .11, (x, -.005, -.055), mat="panel", color="#c9ccca")
    with b.at((0, -.30, -.02), (18, 0, 0)):
        V = [(-.105, -.075), (-.040, 0), (.040, 0), (.105, -.075)]; ext(b, V+[(.098, -.075), (.036, -.008), (-.036, -.008), (-.098, -.075)], "x", -.625, .625, mat="panel", color="#e6e7e3")
        for y in ((-.040, .040) if l < 2 else (0,)): b.box(1.18, .026 if l < 2 else .12, .022, (0, y, -.050), mat="lamp", color="#ffffff", bevel=.006 if l == 0 else 0)


@P("in-eng-tank", "ship-model", "XL")
def _(b, l):
    """모형선: 길이 4.0, 폭 0.62, 깊이 0.42. 둥근 뱃머리와 물 밑 혹, 물선 위아래 두 색(위는 놓을 때), 검은 계측 줄, 열린 갑판과 계측기. 뱃머리가 앞(-Y), 원점은 물선 높이"""
    N, M = ((30, 9), (16, 6), (8, 4))[l]; D, F = .24, .18; low, up = "#8e2f27", "@#ffffff"; X = lambda t: -2.0+4.0*t  # t 0 뱃머리 1 배꼬리
    def half(t, z):  # z -D..F 반폭
        u = min(1, t/.30); v = min(1, (1-t)/.24); w = .31*(1-(1-u)**2.2)*(1-(1-v)**2.6*.62); k = (z+D)/D
        fl = 1. if z >= 0 else (max(0., 1-(1-min(1, k))**(2.2+3.2*min(u, v)))**.55); narrow = 1-(1-min(u, v))*(.55 if z < 0 else .30*(1-z/F)); return max(.002, w*fl*narrow)
    zs = [-D+D*(i/M)**1.1 for i in range(M+1)]; top = [0, F*.5, F] if l < 2 else [0, F]; grid = lambda k, m: [[i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j] for i in range(N) for j in range(m)]
    rake = lambda t, z: X(t)-.10*max(0, z/F)*max(0, 1-t*6)
    for s in (-1, 1):
        for z, c in ((zs, low), (top, up)):
            skin(b, [(s*half(i/N, q), rake(i/N, q), q) for i in range(N+1) for q in z], grid(len(z), len(z)-1), lambda c: (s, -.3, -.4 if c.z < 0 else 0), "tile", c, 60)
        skin(b, [(s*max(.001, half(i/N, F)-q), rake(i/N, F)+q*.6, F) for i in range(N+1) for q in (0, .018)], grid(2, 1), lambda c: (0, 0, 1), "wood", "#d8b37c")
        skin(b, [(s*max(.001, half(i/N, q)-.018), rake(i/N, q)+.012, q) for i in range(N+1) for q in (F, -.02)], grid(2, 1), lambda c: (-s, 0, 0), "wood", "#c9a067", 60)
        skin(b, [(s*q*half(i/N, -D), X(i/N), -D) for i in range(N+1) for q in (0, 1)], grid(2, 1), lambda c: (0, 0, -1), "tile", low)
    skin(b, [(s*max(.001, half(i/N, -.02)-.018), X(i/N)+.02, -.02) for i in range(N+1) for s in (-1, 1)], grid(2, 1), lambda c: (0, 0, 1), "wood", "#b98f58")
    w = half(1, F); skin(b, [(-half(1, 0), 2., 0), (half(1, 0), 2., 0), (w, 2., F), (-w, 2., F)], [[0, 1, 2, 3]], lambda c: (0, 1, 0), "tile", up); skin(b, [(-half(1, 0), 2., 0), (half(1, 0), 2., 0), (.02, 2., -D), (-.02, 2., -D)], [[0, 1, 2, 3]], lambda c: (0, 1, 0), "tile", low)
    k = (14, 9, 5)[l]; loft(b, [[(r*.80*math.cos(2*math.pi*i/k), y, -D+.080+r*1.15*math.sin(2*math.pi*i/k)) for i in range(k)] for y, r in ((-2.19, .012), (-2.17, .040), (-2.10, .060), (-1.98, .064), (-1.84, .050), (-1.66, .020))], "tile", low)
    if l < 2:
        for i in range(1, 20):  # 계측 줄(스테이션)
            t = i/20; 
            for s in (-1, 1): e = .0012; q = [(s*(half(t, z)+e), rake(t, z)+d, z) for z in (.002, F*.92) for d in (-.0022, .0022)]; skin(b, q, [[0, 1, 3, 2]], lambda c: (s, 0, 0), "plastic", "#17191b")
        for s in (-1, 1):
            skin(b, [(s*(half(i/N, z)+.0012), rake(i/N, z), z) for i in range(N+1) for z in (.010, .016)], grid(2, 1), lambda c: (s, 0, 0), "plastic", "#17191b")
        b.box(.22, .40, .050, (0, -.05, .0), mat="alu", color="#8b9194", bevel=.004 if l == 0 else 0); b.box(.12, .14, .15, (0, -.05, .05), mat="panel", color="#2f3a44", bevel=.004 if l == 0 else 0)
        for y in (-1.05, .95): b.box(.16, .11, .070, (0, y, .0), mat="panel", color="#d9b32c", bevel=.004 if l == 0 else 0); b.cyl(.012, .12, (0, y, .07), mat="chrome", color="#c5cacc", n=8)
        for y in (-1.45, -.60, .50, 1.40): b.box(.10, .055, .045, (.05, y, -.018), mat="chrome", color="#9ea3a6", bevel=.004 if l == 0 else 0)
    with b.at((0, 1.86, -D+.10), (90, 0, 0)):  # 프로펠러와 키
        b.cyl(.014, .10, (0, 0, -.09), mat="chrome", color="#caa45a", n=(10, 7, 4)[l])
        for i in range(5 if l < 2 else 3):
            a = 2*math.pi*i/(5 if l < 2 else 3); u = Vector((math.cos(a), math.sin(a), 0)); v = Vector((-math.sin(a), math.cos(a), .9)).normalized(); q = [(u*r+v*w)[:] for r, w in ((.012, -.012), (.055, -.026), (.078, 0), (.055, .026), (.012, .012))]; b.raw(q, [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0]], "chrome", "#caa45a")
    b.box(.014, .10, .19, (0, 1.99, -D+.01), mat="tile", color=low)


@P("in-eng-tank", "tow-carriage", "HERO", ao=.8)
def _(b, l):
    """예인 전차: 레일 사이 8.60, 앞뒤 3.40. 초록 상자보 둘, 양 끝 바퀴 상자, 회색 골판 발판, 노란 난간, 제어 책상과 배전함, 가운데 모형선 연결 기둥. 레일 윗면이 z=0, 물 쪽 진행 방향이 앞(-Y)"""
    G, G2, Y, k = "#4f8a5b", "#3f7049", "#e0b030", "#24282b"; bv = .010 if l == 0 else 0; S = 4.30
    for y in (-1.30, 1.30):
        b.box(8.90, .34, .62, (0, y, .30), mat="panel", color=G, bevel=bv)
        if l < 2:
            for i in range(9): x = -4.0+i*1.0; b.box(.016, .37, .56, (x, y, .33), mat="panel", color=G2)
            b.box(8.90, .40, .020, (0, y, .92), mat="panel", color=G2); b.box(8.90, .40, .020, (0, y, .28), mat="panel", color=G2)
    for s in (-1, 1):  # 끝 대차
        b.box(.36, 3.40, .34, (s*S, 0, .16), mat="panel", color=G, bevel=bv); b.box(.30, 3.52, .06, (s*S, 0, .50), mat="panel", color=G2)
        for y in (-1.38, 1.38):
            b.cyl(.17, .070, (s*S-.035, y, .17), (0, 90, 0), "chrome", "#8f969a", (30, 18, 10)[l]); 
            if l < 2: b.cyl(.195, .014, (s*S-.049 if s > 0 else s*S+.035, y, .17), (0, 90, 0), "alu", "#6e7478", (30, 18)[l]); b.box(.10, .16, .16, (s*(S+.22), y, .09), mat="panel", color="#5a6165", bevel=bv)
        b.box(.26, .30, .26, (s*(S+.10), .62, .30), mat="panel", color="#3a4a5c", bevel=bv); b.box(.30, .10, .10, (s*S, -1.78, .10), mat="rubber", color=k)
    # 발판: 가운데는 비어 모형선이 보인다
    for y0, y1 in ((-1.12, -.52), (.52, 1.12)):
        b.box(8.2, y1-y0, .030, (0, (y0+y1)/2, .905), mat="alu", color="#8d9497", bevel=.003 if l == 0 else 0)
        if l == 0:
            for i in range(82): b.box(.010, (y1-y0)*.94, .003, (-4.05+i*.1, (y0+y1)/2, .935), mat="alu", color="#a9b0b3")
    for s in (-1, 1): b.box(2.70, 1.08, .030, (s*2.75, 0, .905), mat="alu", color="#8d9497", bevel=.003 if l == 0 else 0)
    # 난간
    def rail(p, q):
        p, q = Vector(p), Vector(q); n = max(1, round((q-p).length/1.35))
        for z in (1.05, .55): rod(b, (p+Vector((0, 0, z)))[:], (q+Vector((0, 0, z)))[:], .021 if z > 1 else .015, (10, 6, 4)[l], "panel", Y)
        for i in range(n+1): a = p+(q-p)*i/n; rod(b, a[:], (a+Vector((0, 0, 1.05)))[:], .018, (8, 5, 4)[l], "panel", Y)
        if l < 2: d = (q-p).normalized(); bar(b, (p+Vector((0, 0, .06)))[:], (q+Vector((0, 0, .06)))[:], .006, .10, "panel", Y)
    z = .935; rail((-4.1, -1.42, z), (4.1, -1.42, z)); rail((-4.1, 1.42, z), (4.1, 1.42, z)); rail((-1.35, -.50, z), (1.35, -.50, z)); rail((-1.35, .50, z), (1.35, .50, z)); rail((-1.38, -.50, z), (-1.38, .50, z)); rail((1.38, -.50, z), (1.38, .50, z)); rail((-4.1, -1.42, z), (-4.1, .40, z)); rail((4.1, -1.42, z), (4.1, 1.42, z))
    # 연결 기둥과 동력계
    b.box(1.10, .16, .20, (0, -.52, .66), mat="panel", color=G2, bevel=bv); b.box(1.10, .16, .20, (0, .52, .66), mat="panel", color=G2, bevel=bv); b.box(.18, 1.20, .16, (0, 0, .70), mat="panel", color="#b8bdbf", bevel=bv)
    b.box(.070, .070, 1.05, (0, 0, -.22), mat="alu", color="#c5cacc", bevel=.004 if l == 0 else 0); b.box(.20, .20, .24, (0, 0, .42), mat="panel", color="#2f4a78", bevel=bv)
    for y in (-.36, .36): rod(b, (0, y, .70), (0, y, -.20), .017, (10, 6, 4)[l], "stainless", "#c5cacc")
    if l < 2: b.box(.05, .90, .05, (0, 0, -.22), mat="alu", color="#a9afb2"); [b.box(.09, .09, .05, (0, y, .64), mat="alu", color="#8b9194") for y in (-.36, .36)]
    # 제어 책상(화면 셋), 의자, 배전함, 경광등
    with b.at((-2.75, .10, .935)):
        b.box(1.60, .70, .035, (0, 0, .72), mat="wood", color="#c9b48e", bevel=.004 if l == 0 else 0); [b.box(.040, .62, .72, (x, 0, 0), mat="panel", color="#7d8488") for x in (-.76, .76)]; b.box(1.50, .020, .40, (0, -.32, .30), mat="panel", color="#8d9497")
        for x, a in ((-.52, 14), (0, 0), (.52, -14)):
            with b.at((x, -.12+abs(x)*.10, .755), (0, 0, 180+a)): b.box(.48, .030, .29, (0, 0, .13), mat="plastic", color=k, bevel=.005 if l == 0 else 0); b.box(.46, .003, .265, (0, -.0165, .1425), mat="lamp", color="#1d5c86"); l < 2 and [b.box(.36, .002, .006, (0, -.0190, .18+.05*i), mat="lamp", color=c) for i, c in enumerate(("#8ff0c0", "#ffd36a", "#7fd0ff"))]; b.box(.035, .035, .14, mat="panel", color="#5a6165"); b.box(.20, .16, .012, mat="panel", color="#5a6165")
        if l < 2: b.box(.44, .15, .020, (0, .20, .755), mat="plastic", color="#d6d8d5", bevel=.004 if l == 0 else 0); b.box(.30, .20, .060, (.52, .18, .755), (10, 0, 0), "panel", "#4a5257"); [b.cyl(.017, .020, (.44+.055*i, .16, .815), (10, 0, 0), "plastic", c, (12, 8)[l]) for i, c in enumerate(("#c0302a", "#2f8a4a", "#e0b030", "#2f6fb5"))]
    with b.at((-2.75, .82, .935)): star_base(b, max(l, 1), "#1c1e20", .27, .07); b.box(.46, .44, .070, (0, 0, .42), mat="fabric", color="#33415a", bevel=.018 if l == 0 else 0); b.box(.42, .060, .42, (0, .225, .56), (-8, 0, 0), "fabric", "#33415a", bevel=.018 if l == 0 else 0); b.box(.05, .03, .22, (0, .215, .40), mat="panel", color=k)
    with b.at((2.95, .10, .935)):
        for x in (-.42, .30): b.box(.70, .46, 1.55, (x, .20, 0), mat="panel", color="#d3d6d2", bevel=.008 if l == 0 else 0); l < 2 and b.box(.64, .008, 1.44, (x, -.034, .06), mat="panel", color="#dde0dc", bevel=.003 if l == 0 else 0); l < 2 and b.box(.022, .020, .13, (x+.26, -.045, .74), mat="alu", color="#5a6165"); l < 2 and [b.cyl(.013, .010, (x-.18+.08*i, -.038, 1.30), (90, 0, 0), "lamp", c, 10) for i, c in enumerate(("#ff4a36", "#5dffa0", "#ffd36a"))]
    b.cyl(.012, .60, (4.0, -1.35, 1.98), mat="panel", color="#5a6165", n=6); b.lathe([(.055, 0), (.055, .09), (.030, .12), (0, .12)], (16, 10, 6)[l], (4.0, -1.35, 2.55), mat="lamp", color="#ff9a2e", caps="none", smooth=40)
    if l < 2:
        for x in (-3.6, 3.6): b.box(.24, .13, .11, (x, -1.52, .72), mat="panel", color="#d9dbd8", bevel=.006 if l == 0 else 0); b.box(.20, .004, .08, (x, -1.588, .735), mat="lamp", color="#fff4d8")
        for i in range(4): bar(b, (-3.78+.0, 1.60+.0*i, .20+.18*i), (-3.38, 1.60, .20+.18*i), .030, .030, "panel", Y)
        for x in (-3.80, -3.36): rod(b, (x, 1.60, .02), (x, 1.60, 1.95), .017, (8, 5)[l], "panel", Y)


@P("in-eng-tank", "wave-maker", "L")
def _(b, l):
    """조파기 한 칸(폭 1.0): 물에 잠긴 회색 판, 밀대와 전동기, 위 받침 보. 물 쪽이 앞(-Y), 원점은 물 높이"""
    b.box(.985, .050, 1.10, (0, 0, -.62), (4, 0, 0), "panel", "#8fa0a6", bevel=.006 if l == 0 else 0)
    if l < 2: [b.box(.040, .050, 1.02, (x, .045, -.58), (4, 0, 0), "panel", "#6f7f86") for x in (-.40, 0, .40)]
    b.box(1.0, .16, .20, (0, .95, .74), mat="panel", color="#4f8a5b"); b.box(.24, .42, .24, (0, .78, .94), mat="panel", color="#3a4a5c", bevel=.010 if l == 0 else 0); b.cyl(.085, .24, (0, 1.02, 1.06), (-90, 0, 0), "panel", "#2f3a44", (18, 11, 6)[l])
    rod(b, (0, .62, 1.05), (0, .055, .44), .024, (12, 7, 4)[l], "stainless", "#c5cacc", True); l < 2 and b.box(.09, .08, .09, (0, .045, .40), mat="alu", color="#8b9194", bevel=.006 if l == 0 else 0)


@P("in-eng-tank", "wave-beach", "M", nominal=(2., 2.6, .1), stretch="x", ground=False)
def _(b, l):
    """소파판: 비탈진 살 판. 폭은 늘어난다. 물 높이가 원점, 뒤(+Y)로 갈수록 높다"""
    n = (22, 11, 5)[l]
    for i in range(n): t = i/(n-1); y = -1.3+2.6*t; slat(b, rect(y-1.3/n*.72, -.30+.46*t, y+1.3/n*.72, -.27+.46*t), 0, 0, "panel", "#7f9298", caps=l == 0)
    for f in (0, .5, 1): b.anchor(f, 0, .5); bar(b, ((.04, 0, -.04)[int(f*2)], -1.30, -.34), ((.04, 0, -.04)[int(f*2)], 1.30, .12), .050, .070, "panel", "#56666d")


# ═════════ 46동 천문대 ═════════
@P("in-eng-dome", "scope-fork", "HERO", ao=.9)
def _(b, l):
    """1m 반사망원경의 가대: 콘크리트 받침, 방위각 통, 양팔 포크, 높이축 베어링, 나스미스 자리의 카메라와 분광기. 높이축은 z=2.45. 바라보는 쪽이 앞(-Y)"""
    n = (38, 22, 12)[l]; W, W2, k = "#dfe1e0", "#c6cacb", "#1c1f22"; bv = .014 if l == 0 else 0
    b.lathe([(.86, 0), (.86, .05), (.78, .07), (.72, .52), (.74, .55)], n, mat="concrete", color="#b2b1ab", caps="none", smooth=30); b.lathe([(.74, .55), (.74, .58), (.66, .60)], n, mat="panel", color=k, caps="none", smooth=30)
    b.lathe([(.62, .60), (.62, .66), (.58, .68), (.58, .90), (.62, .92), (.62, .97), (0, .97)], n, mat="panel", color=W, caps="none", smooth=30)
    if l < 2:
        for i in range((24, 12)[l]): a = 2*math.pi*i/(24, 12)[l]; dome(b, (.645*math.cos(a), .645*math.sin(a), .60), "+z", .013, .012, "stainless", "#9ea3a6")
        b.box(.20, .10, .16, (.0, -.62, .71), mat="panel", color=k, bevel=.008 if l == 0 else 0)
    b.box(1.86, .96, .26, (0, 0, .97), mat="panel", color=W, bevel=.030 if l == 0 else 0, seg=2 if l == 0 else 1)
    for s in (-1, 1):  # 팔: 위로 갈수록 좁다
        p = [(-.46, 0), (.46, 0), (.40, .62), (.30, 1.10), (.24, 1.36), (.12, 1.50), (-.12, 1.50), (-.24, 1.36), (-.30, 1.10), (-.40, .62)]
        b.prism(p if l < 2 else [p[i] for i in (0, 1, 3, 5, 6, 8)], .27, (s*.80-.135, 0, 1.20), (90, 0, 90), "panel", W, bevel=.018 if l == 0 else 0)
        if l < 2: b.prism([(-.30, .12), (.30, .12), (.25, .66), (-.25, .66)], .006, (s*.80+(.135 if s > 0 else -.141), 0, 1.20), (90, 0, 90), "panel", W2, bevel=.002 if l == 0 else 0)
        for x, r, w, c in ((.62, .31, .060, "#8f969a"), (.935, .29, .050, k)): b.lathe([(r-.02, 0), (r, .012), (r, w-.012), (r-.02, w), (0, w)], n, (s*x-(0 if s > 0 else 0), 0, 2.45), (0, 90*s, 0), "panel", c, "bottom", smooth=30)
    # 한쪽: 회전 장치와 카메라, 다른 쪽: 분광기 상자
    b.lathe([(.25, 0), (.25, .10), (.20, .11), (.20, .17), (.165, .18), (.165, .42), (.14, .45), (0, .45)], n, (.985, 0, 2.45), (0, 90, 0), "panel", k, "none", smooth=30); b.lathe([(.168, .23), (.171, .235), (.171, .275), (.168, .28)], n, (.985, 0, 2.45), (0, 90, 0), "panel", "#b2322a", "none")
    b.lathe([(.25, 0), (.25, .08), (.17, .09), (.17, .14)], n, (-.985, 0, 2.45), (0, -90, 0), "panel", k, "none", smooth=30); b.box(.30, .52, .40, (-1.27, 0, 2.25), mat="panel", color="#33404b", bevel=.012 if l == 0 else 0); b.box(.14, .20, .20, (-1.27, -.35, 2.35), mat="panel", color=k, bevel=.010 if l == 0 else 0)
    if l < 2:
        for s, x in ((1, 1.30), (-1, -1.30)): b.tube(spline([(x, .18, 2.30), (x+.06*s, .32, 1.90), (s*1.02, .42, 1.40), (s*.90, .50, 1.10)], (8, 4)[l]), .017, (8, 5)[l], "rubber", "#17181a", caps=False)
        for i in range(4): b.box(.050, .004, .012, (-.60+.10*i, -.4825, 1.12), mat="lamp", color=("#5dffa0", "#5dffa0", "#ffd36a", "#ff4a36")[i])
        b.cyl(.045, .030, (.60, -.480, 1.10), (90, 0, 0), "plastic", "#c0302a", (18, 10)[l])


@P("in-eng-dome", "scope-tube", "HERO", ground=False, ao=.8)
def _(b, l):
    """1m 반사망원경의 경통: 주경 통(지름 1.20), 오목 거울, 검은 탄소섬유 트러스 여덟, 앞고리와 거미발, 부경. 원점은 높이축, 하늘 쪽이 +Z"""
    n = (42, 24, 12)[l]; k, k2, W = "#1a1c1f", "#26292d", "#d9dcdb"
    b.lathe([(.30, -.44), (.54, -.44), (.585, -.415), (.600, -.38), (.600, .06), (.612, .070), (.612, .120), (.575, .125), (.560, .120), (.560, -.16)], n, mat="panel", color=k2, caps="none", smooth=30)
    b.lathe([(.605, -.30), (.609, -.295), (.609, -.235), (.605, -.23)], n, mat="panel", color=W, caps="none")
    m = (8, 4, 2)[l]; b.lathe([(.555*(1-i/m)+.135*(i/m), -.150-.070*(1-((1-i/m)*.75+.25)**2)) for i in range(m+1)], n, mat="chrome", color="#dfe6ea", caps="none", smooth=70)
    b.lathe([(.135, -.215), (.135, .30), (.128, .30), (.128, -.215)], (30, 18, 10)[l], mat="panel", color="#0f1012", caps="none", smooth=40); b.lathe([(.30, -.44), (.30, -.50), (.20, -.52), (0, -.52)][::-1], n, mat="panel", color=k, caps="none", smooth=30)
    if l < 2:
        for i in range(6): a = 2*math.pi*i/6+.3; b.cyl(.060, .016, (.42*math.cos(a), .42*math.sin(a), -.456), mat="dark", color="#0a0a0b", n=(18, 10)[l]); 
        for i in range((36, 18)[l]): a = 2*math.pi*i/(36, 18)[l]; b.box(.006, .016, .36, (.601*math.cos(a), .601*math.sin(a), -.355), (0, 0, math.degrees(a)), "panel", k)
    for s in (-1, 1): b.cyl(.27, .070, (s*.555 if s > 0 else -.555, 0, 0), (0, 90*s, 0), "panel", "#8f969a", (36, 20, 10)[l]); b.box(.10, .56, .46, (s*.575, 0, -.24), mat="panel", color=k2, bevel=.012 if l == 0 else 0)
    H = 1.62  # 앞고리 높이
    for i in range(4):
        a = math.radians(45+90*i)
        for d in (-1, 1): p = (.575*math.cos(a+d*.10), .575*math.sin(a+d*.10), .11); a2 = a+d*math.radians(40); q = (.555*math.cos(a2), .555*math.sin(a2), H); rod(b, p, q, .021, (12, 7, 5)[l], "tile", "#141517"); l < 2 and [b.lathe([(.027, 0), (.024, .06)], (12, 7)[l], (Vector(o)+(Vector(e)-Vector(o)).normalized()*.02)[:], tuple(math.degrees(v) for v in (Vector(e)-Vector(o)).to_track_quat("Z", "Y").to_euler()), "stainless", "#aeb3b6", "both", smooth=40) for o, e in ((p, q), (q, p))]
    b.lathe([(.590, H-.015), (.602, H), (.602, H+.105), (.590, H+.12), (.545, H+.12), (.535, H+.105), (.535, H), (.545, H-.015), (.590, H-.015)], n, mat="panel", color=k2, caps="none", smooth=30); b.lathe([(.6045, H+.035), (.6065, H+.040), (.6065, H+.070), (.6045, H+.075)], n, mat="panel", color=W, caps="none")
    for i in range(4): a = math.radians(45+90*i); b.box(.40, .008, .095, (.36*math.cos(a), .36*math.sin(a), H+.010), (0, 0, 45+90*i), "panel", k)
    b.lathe([(0, H-.20), (.195, H-.195), (.215, H-.17), (.215, H+.10), (.20, H+.13), (.10, H+.17), (0, H+.17)], (40, 22, 12)[l], mat="panel", color=k, caps="none", smooth=40); b.lathe([(0, H-.205), (.175, H-.199)], (36, 20, 10)[l], mat="chrome", color="#dfe6ea", caps="none", smooth=60)
    if l < 2:  # 작은 길잡이 망원경
        b.cyl(.047, .52, (0, .672, -.18), mat="panel", color=W, n=(20, 11)[l], bevel=.004); b.cyl(.054, .10, (0, .672, .30), mat="panel", color=k, n=(20, 11)[l]); [b.box(.085, .080, .022, (0, .630, z), mat="panel", color=k) for z in (-.10, .22)]


@P("in-eng-dome", "dome-shell", "XL", ground=False, ao=.3)
def _(b, l):
    """돔 안쪽: 반지름 4.00, 앞(-Y)으로 폭 1.70 의 나란한 틈이 바닥에서 천정 너머까지 열려 있다. 밝은 회색 판과 살, 틈 양옆 큰 보, 뒤쪽 덧문"""
    R, w = 4.0, .85; ns, nt = ((9, 30), (6, 18), (4, 10))[l]; C, C2 = "#cfd3d4", "#aab0b3"; a0 = math.asin(w/R); top = 118  # 열린 틈의 끝 각도(앞 지평 0, 천정 90)
    def pt(x, t, r=R): q = math.sqrt(max(0, r*r-x*x)); return (x, -q*math.cos(math.radians(t)), q*math.sin(math.radians(t)))
    for s in (-1, 1):
        xs = [s*R*math.sin(a0+(math.pi/2-a0)*i/ns) for i in range(ns+1)]; V = [pt(x, 180*j/nt) for x in xs for j in range(nt+1)]; k = nt+1
        skin(b, V, [[i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j] for i in range(ns) for j in range(nt)], lambda c: -c, "panel", C, 60)
        # 틈 양옆 보
        m = (34, 20, 12)[l]; b.sweep(rect(-.05, -.09, .05, .09), [pt(s*(w+.05), 180*j/m, R-.09) for j in range(m+1)], True, True, "panel", C2, (s, 0, 0), smooth=40)
    # 뒤쪽 닫힌 덧문
    m = (14, 8, 4)[l]; V = [pt(x, top+(180-top)*j/m, R+.06) for x in (-w, w) for j in range(m+1)]; skin(b, V, [[j, j+1, m+2+j, m+1+j] for j in range(m)], lambda c: -c, "panel", "#bfc4c6", 60)
    for t in ((top, top+20, top+40) if l < 2 else (top,)): p = [pt(x, t, R-.03) for x in (-w, w)]; bar(b, p[0], p[1], .10, .10, "panel", C2)
    # 세로 살(고레)과 가로 띠
    N = (28, 28, 14)[l]
    for i in range(N):
        a = 2*math.pi*(i+.5)/N; g = []
        for j in range((11, 7, 5)[l]):
            e = math.radians(86*j/((11, 7, 5)[l]-1)); x, y, z = (R-.022)*math.cos(e)*math.sin(a), -(R-.022)*math.cos(e)*math.cos(a), (R-.022)*math.sin(e)
            if abs(x) < w+.10 and (y < 0 or z > R*.90): break
            g.append((x, y, z))
        if len(g) > 1: b.sweep(rect(-.016, -.022, .016, .022), g, True, False, "panel", C2, (-math.sin(a), math.cos(a), 0), smooth=40)
    if l < 2:
        for e in (22, 48):
            r, z = (R-.02)*math.cos(math.radians(e)), (R-.02)*math.sin(math.radians(e)); h = math.degrees(math.asin(min(1, (w+.1)/r))); q = (44, 26)[l]
            b.sweep(rect(-.020, -.012, .020, .012), [(r*math.sin(math.radians(h+(360-2*h)*j/q)), -r*math.cos(math.radians(h+(360-2*h)*j/q)), z) for j in range(q+1)], True, False, "panel", C2, smooth=30)


@P("in-eng-dome", "dome-track", "L", ground=False, ao=.4)
def _(b, l):
    """돔이 도는 받침 고리: 반지름 4.00, 회색 고리 보와 레일, 바퀴 받침 열둘, 전동기 둘, 검은 전선관. 벽 윗면이 z=0"""
    n = (56, 32, 18)[l]; b.lathe([(4.02, .13), (3.90, .13), (3.86, .11), (3.86, 0), (3.88, -.02), (4.02, -.02)], n, mat="panel", color="#8f969a", caps="none", smooth=25)
    b.lathe([(3.875, .16), (3.82, .16), (3.82, .13), (3.875, .13)], n, mat="chrome", color="#b9bfc2", caps="none", smooth=25)
    for i in range(12):
        a = 2*math.pi*(i+.5)/12
        with b.at((3.80*math.sin(a), -3.80*math.cos(a), 0), (0, 0, math.degrees(a))): b.box(.20, .10, .16, (0, .0, -.04), mat="panel", color="#5a6165", bevel=.006 if l == 0 else 0); l < 2 and b.cyl(.045, .030, (0, -.052, .085), (90, 0, 0), "rubber", "#1c1d1f", (16, 9)[l])
    for a in (40, 220):
        with b.at((3.74*math.sin(math.radians(a)), -3.74*math.cos(math.radians(a)), 0), (0, 0, a)): b.box(.30, .22, .24, (0, 0, -.16), mat="panel", color="#2f5a8a", bevel=.010 if l == 0 else 0); b.cyl(.075, .24, (0, 0, .08), mat="panel", color="#33404b", n=(18, 11, 6)[l], bevel=.008)
    if l < 2: b.lathe([(3.865, -.10), (3.845, -.10), (3.845, -.08), (3.865, -.08)], n, mat="plastic", color="#1f2224", caps="none")


@P("in-eng-sky", "obs-desk", "L")
def _(b, l):
    """원격관측실 책상: 2.40 x 0.80 x 0.73, 화면 여섯(위아래 세 대씩), 자판 둘, 본체 둘. 앉는 쪽이 뒤(+Y), 화면 앞면은 +Y"""
    b.box(2.40, .80, .028, (0, 0, .702), mat="wood", color="#d9d4c8", bevel=.004 if l == 0 else 0)
    for x in (-1.14, 1.14): b.box(.030, .72, .70, (x, 0, 0), mat="panel", color="#5a6165", bevel=.004 if l == 0 else 0)
    b.box(2.26, .018, .46, (0, -.34, .22), mat="panel", color="#c9ccca"); b.box(1.90, .040, .040, (0, -.24, .73), mat="panel", color="#3a3e42")
    for x in (-.62, 0, .62):
        b.box(.040, .040, .98, (x, -.22, .73), mat="panel", color="#2f3336")
        for z in (.84, 1.22):
            with b.at((x, -.165-abs(x)*-.10, z), (0, 0, -x*20)):
                b.box(.600, .034, .355, (0, 0, 0), mat="plastic", color="#17191b", bevel=.005 if l == 0 else 0); b.box(.580, .003, .330, (0, .0180, .0145), mat="tile", color="#070a0f")
    if l < 2:
        for x in (-.55, .55): b.box(.44, .14, .020, (x, .16, .730), mat="plastic", color="#26292c", bevel=.004 if l == 0 else 0); b.box(.060, .10, .026, (x+.31, .16, .730), mat="plastic", color="#26292c", bevel=.010 if l == 0 else 0)
        for x in (-.90, .90): b.box(.19, .44, .43, (x, -.05, .02), mat="panel", color="#1f2224", bevel=.006 if l == 0 else 0)
        b.cyl(.038, .095, (.18, .10, .730), mat="tile", color="#e6e4dc", n=(16, 9)[l]); b.box(.21, .29, .012, (0, .14, .730), (0, 0, 6), "paper", "#f1efe6")


@P("in-eng-sky", "armillary", "L")
def _(b, l):
    """혼천의 모양 전시품(복제가 아니라 지어낸 것): 높이 1.05, 놋쇠 고리 여섯, 네 기둥 받침"""
    g, w = "#b98d42", "#5e3a24"; n = (36, 20, 12)[l]; c = (0, 0, .66)
    b.box(.62, .62, .050, mat="wood", color=w, bevel=.008 if l == 0 else 0); b.box(.11, .56, .055, (0, 0, .050), mat="wood", color=w); b.box(.56, .11, .055, (0, 0, .050), mat="wood", color=w)
    for i in range(4): a = math.radians(45+90*i); b.lathe([(.030, 0), (.018, .04), (.022, .16), (.016, .28), (.026, .54), (.018, .56)], (12, 7, 4)[l], (.33*math.cos(a)*.78, .33*math.sin(a)*.78, .10), mat="copper", color=g, caps="top", smooth=50)
    def ring(r, wd, th, rot):
        with b.at(c, rot): b.lathe([(r, -wd/2), (r+th, -wd/2), (r+th, wd/2), (r, wd/2), (r, -wd/2)], n, mat="copper", color=g, caps="none", smooth=30)
    ring(.345, .040, .012, (0, 0, 0)); ring(.330, .030, .010, (90, 0, 0)); ring(.315, .024, .009, (90, 0, 90)); ring(.290, .026, .009, (37.5, 0, 0)); ring(.262, .022, .008, (61, 0, 20)); ring(.235, .018, .008, (37.5, 90, 0))
    m = 8; b.lathe([(.055*math.sin(math.pi*max(.001, i/m)), .055-.055*math.cos(math.pi*i/m)) for i in range(m+1)], (20, 12, 7)[l], (0, 0, .605), mat="copper", color="#8f6a2e", caps="none", smooth=70); rod(b, (0, -.25*.60, .66-.25*.79), (0, .25*.60, .66+.25*.79), .005, (8, 5, 3)[l], "copper", g, True)


@P("in-eng-sky", "sundial-bowl", "M")
def _(b, l):
    """오목 해시계 모양 전시품(지어낸 것): 지름 0.36, 네 발, 안쪽 은빛 눈금 줄과 바늘"""
    n = (36, 20, 12)[l]; k = "#2c2a26"; m = (8, 5, 3)[l]
    b.lathe([(.180*math.sin(math.pi/2*max(.001, i/m)), .180-.180*math.cos(math.pi/2*i/m)) for i in range(m+1)]+[(.196, .182), (.196, .194), (.158, .194), (.154, .188)]+[(.154*math.cos(math.pi/2*min(.999, i/m)), .188-.150*math.sin(math.pi/2*i/m)) for i in range(1, m+1)], n, (0, 0, .055), mat="copper", color=k, caps="none", smooth=40)
    for i in range(4): a = math.radians(45+90*i); b.tube(spline([(.150*math.cos(a), .150*math.sin(a), .15), (.175*math.cos(a), .175*math.sin(a), .08), (.155*math.cos(a), .155*math.sin(a), .02), (.185*math.cos(a), .185*math.sin(a), .008)], (4, 2, 1)[l]), .012, (8, 5, 4)[l], "copper", k, smooth=60)
    rod(b, (0, .148, .150), (0, .012, .232), .005, (7, 5, 3)[l], "copper", "#c9a35a", True)
    if l < 2:
        for i in range(-3, 4):
            a = i*.36; q = (9, 5)[l]; b.tube([(.146*math.sin(a)*math.cos(t), .146*math.sin(t), .243-.0-.146*math.cos(a)*math.cos(t)*.98) for t in [(-1.1+1.9*j/q) for j in range(q+1)]], .0016, 3, "chrome", "#c9c4b4", caps=False)


@P("in-eng-sky", "refractor", "L")
def _(b, l):
    """작은 굴절망원경 전시품: 흰 경통 지름 0.10 길이 1.1, 나무 세발 다리, 놋쇠 이음. 높이 약 1.65"""
    g, w = "#b98d42", "#a5703f"; n = (24, 14, 8)[l]
    for i in range(3):
        a = math.radians(90+120*i); x, y = math.cos(a), math.sin(a)
        for d in ((-.018, .018) if l < 2 else (0,)): bar(b, (x*.06-y*d, y*.06+x*d, 1.18), (x*.46-y*d*.4, y*.46+x*d*.4, .03), .016, .034, "wood", w, (x, y, 0))
        b.cyl(.014, .030, (x*.465, y*.465, 0), mat="copper", color=g, n=(8, 5, 4)[l])
    b.lathe([(.075, 0), (.085, .02), (.060, .05), (.040, .11), (.050, .13)], n, (0, 0, 1.17), mat="copper", color=g, caps="both", smooth=40)
    with b.at((0, 0, 1.36), (-58, 0, 0)):
        b.lathe([(.050, -.42), (.050, .50)], n, mat="panel", color="#e6e4dc", caps="none"); b.lathe([(.050, .48), (.060, .50), (.060, .64), (.056, .645), (.050, .62), (.050, .56)], n, mat="copper", color=g, caps="none", smooth=30); b.lathe([(.050, .575), (0, .580)], n, mat="glass", color="#6e8fa8", caps="none", smooth=60)
        b.lathe([(.018, -.66), (.018, -.60), (.026, -.60), (.026, -.54), (.036, -.52), (.036, -.44), (.052, -.42), (.052, -.38)], n, mat="copper", color=g, caps="bottom", smooth=30); l < 2 and [b.lathe([(.052, z), (.055, z+.004), (.055, z+.026), (.052, z+.03)], n, mat="copper", color=g, caps="none") for z in (-.06, .05)]


# ═════════ 21동 약학박물관 ═════════
CASE, BASE, IVORY = "#dfeaea", "#15171a", "#e9e4d6"


@P("in-eng-mus", "case-table", "M", nominal=(1.8, .9, 1.1), stretch="x")
def _(b, l):
    """가운데 진열장: 깊이 0.90, 검은 받침 0.74, 상아색 바닥, 테 없는 유리 상자 0.34. 폭은 늘어난다"""
    A = lambda f: (f, 0, .5)
    def boxx(y0, y1, z0, z1, m, c, inset=0., top=True, bottom=False):
        V = [(inset, y0, z0), (-inset, y0, z0), (-inset, y1, z0), (inset, y1, z0), (inset, y0, z1), (-inset, y0, z1), (-inset, y1, z1), (inset, y1, z1)]; F = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]+([[4, 5, 6, 7]] if top else [])+([[3, 2, 1, 0]] if bottom else []); b.raw(V, F, m, c, anchors=[A(0), A(1), A(1), A(0)]*2)
    boxx(-.40, .40, 0, .06, "dark", "#0b0c0d", .05, False); boxx(-.45, .45, .06, .690, "panel", BASE, 0, True); boxx(-.445, .445, .696, .742, "panel", "#1b1e21", .005, False)
    boxx(-.432, .432, .742, .752, "fabric", IVORY, .018, True); z0, z1 = .742, 1.085
    for y, f in ((-.442, [0, 1, 2, 3]), (.442, [3, 2, 1, 0])): b.raw([(.008, y, z0), (-.008, y, z0), (-.008, y, z1), (.008, y, z1)], [f], "clear", CASE, anchors=[A(0), A(1), A(1), A(0)])
    for a, d in ((0, .008), (1, -.008)): b.raw([(d, -.442, z0), (d, .442, z0), (d, .442, z1), (d, -.442, z1)], [[3, 2, 1, 0] if a == 0 else [0, 1, 2, 3]], "clear", CASE, anchors=[A(a)]*4)
    b.raw([(.008, -.442, z1), (-.008, -.442, z1), (-.008, .442, z1), (.008, .442, z1)], [[0, 1, 2, 3]], "clear", CASE, anchors=[A(0), A(1), A(1), A(0)])
    if l < 2:  # 유리 모서리의 푸른 선
        t = .0035
        for y in (-.442, .442): slat(b, rect(y-t, z1-t, y+t, z1+t), .008, -.008, "plastic", "#8fb5b0", caps=False)
        for a, d in ((0, .008), (1, -.008)):
            b.anchor(a, 0, .5); b.box(t*2, .884, t*2, (d, 0, z1-t), mat="plastic", color="#8fb5b0"); [b.box(t*2, t*2, z1-z0, (d, y, z0), mat="plastic", color="#8fb5b0") for y in (-.442, .442)]
        b.anchor(1, 0, .5); b.box(.018, .008, .030, (-.10, -.453, .70), mat="chrome", color="#c5cacc")


@P("in-eng-mus", "case-wall", "S", nominal=(.75, .3, .5), stretch="x", ground="wall")
def _(b, l):
    """벽걸이 유리 상자: 깊이 0.30, 높이 0.46, 검은 밑받침 0.12 와 자물쇠. 뒷면이 y=0"""
    A = lambda f: (f, 0, .5); z0, z1, y = .12, .58, -.30
    b.raw([(0, y-.01, 0), (0, y-.01, 0), (0, 0, 0), (0, 0, 0), (0, y-.01, z0), (0, y-.01, z0), (0, 0, z0), (0, 0, z0)], [[0, 1, 5, 4], [1, 2, 6, 5], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], "panel", BASE, anchors=[A(0), A(1), A(1), A(0)]*2)
    b.raw([(.015, y+.012, z0+.004), (-.015, y+.012, z0+.004), (-.015, -.010, z0+.004), (.015, -.010, z0+.004)], [[0, 1, 2, 3]], "fabric", IVORY, anchors=[A(0), A(1), A(1), A(0)])
    b.raw([(.006, y, z0), (-.006, y, z0), (-.006, y, z1), (.006, y, z1)], [[0, 1, 2, 3]], "clear", CASE, anchors=[A(0), A(1), A(1), A(0)]); b.raw([(.006, y, z1), (-.006, y, z1), (-.006, 0, z1), (.006, 0, z1)], [[0, 1, 2, 3]], "clear", CASE, anchors=[A(0), A(1), A(1), A(0)])
    for a, d in ((0, .006), (1, -.006)): b.raw([(d, y, z0), (d, 0, z0), (d, 0, z1), (d, y, z1)], [[3, 2, 1, 0] if a == 0 else [0, 1, 2, 3]], "clear", CASE, anchors=[A(a)]*4)
    if l < 2:
        t = .003; slat(b, rect(y-t, z1-t, y+t, z1+t), .006, -.006, "plastic", "#8fb5b0", caps=False)
        for a, d in ((0, .006), (1, -.006)): b.anchor(a, 0, .5); b.box(t*2, t*2, z1-z0, (d, y, z0), mat="plastic", color="#8fb5b0"); b.box(t*2, -y, t*2, (d, y/2, z1-t), mat="plastic", color="#8fb5b0")
        b.anchor(.5, 0, .5); b.cyl(.010, .006, (0, y-.010, .060), (90, 0, 0), "chrome", "#c5cacc", (12, 7)[l])


@P("in-eng-mus", "case-shelf", "M", nominal=(1.2, .4, 2.1), stretch="x", ground="wall")
def _(b, l):
    """벽 가득 유리장 한 칸: 깊이 0.36, 높이 2.10(바닥에서 0.55 부터 진열), 유리 선반 넷, 위아래 흰 등, 검은 틀. 뒷면이 y=0"""
    A = lambda f: (f, 0, .5); y = -.36
    def wallx(y, z0, z1, m, c, flip=False): b.raw([(0, y, z0), (0, y, z0), (0, y, z1), (0, y, z1)], [[3, 2, 1, 0] if flip else [0, 1, 2, 3]], m, c, anchors=[A(0), A(1), A(1), A(0)])
    wallx(y, 0, .55, "panel", BASE); slat(b, rect(y, .53, 0, .55), 0, 0, "panel", BASE); wallx(-.012, .55, 2.02, "plastic", "#e8e6df"); slat(b, rect(y, 2.02, 0, 2.10), 0, 0, "panel", BASE)
    slat(b, rect(y+.03, 2.006, y+.07, 2.019), .03, -.03, "lamp", "#fff7ea", caps=False); slat(b, rect(y, .55, 0, .556), 0, 0, "plastic", "#efede6")
    for z in (.86, 1.17, 1.48, 1.76): slat(b, rect(y+.05, z, -.015, z+.008), .02, -.02, "clear", "#d9ecea"); l < 2 and slat(b, rect(y+.048, z, y+.051, z+.008), .02, -.02, "plastic", "#8fb5b0", caps=False)
    wallx(y, .556, 2.02, "clear", CASE)
    for a, d in ((0, .010), (1, -.010)): b.anchor(a, 0, .5); b.box(.020, .020, 1.47, (d, y+.010, .55), mat="panel", color=BASE, open="-z+z")
    if l == 0: b.anchor(1, 0, .5); b.box(.020, .010, .05, (-.030, y-.005, 1.20), mat="chrome", color="#c5cacc")


@P("in-eng-mus", "louver", "S", nominal=(1.8, 1.8, .1), stretch="xyz", ground=False, ao=.2)
def _(b, l):
    """검은 격자 천장판: 살 높이 0.045, 칸 약 0.12. 폭과 길이는 늘어난다(두께는 size 의 h 로 1 을 준다). 아랫면이 z=0"""
    n = (15, 9, 5)[l]; k = "#17191b"
    for i in range(n+1):
        f = i/n; w = .004 if l < 2 else .010
        for u in (0, 1):
            for s in (-1, 1):
                q = [(f, 0, 0), (f, 0, 1), (f, 0, 1), (f, 0, 0)] if u == 0 else [(0, 0, f), (1, 0, f), (1, 0, f), (0, 0, f)]
                V = [(s*w/2, 0, 0), (s*w/2, 0, 0), (s*w/2, 0, .045), (s*w/2, 0, .045)] if u == 0 else [(0, s*w/2, 0), (0, s*w/2, 0), (0, s*w/2, .045), (0, s*w/2, .045)]
                b.raw(V, [[0, 1, 2, 3] if (s > 0) == (u == 0) else [3, 2, 1, 0]], "panel", k, anchors=q)
            q = [(f, 0, 0), (f, 0, 0), (f, 0, 1), (f, 0, 1)] if u == 0 else [(0, 0, f), (1, 0, f), (1, 0, f), (0, 0, f)]
            V = [(-w/2, 0, 0), (w/2, 0, 0), (w/2, 0, 0), (-w/2, 0, 0)] if u == 0 else [(0, -w/2, 0), (0, -w/2, 0), (0, w/2, 0), (0, w/2, 0)]
            b.raw(V, [[3, 2, 1, 0]], "panel", "#26292c", anchors=q)


@P("in-eng-mus", "frame-pic", "XS", nominal=(.4, .3, .3), stretch="xy", ground="wall")
def _(b, l):
    """벽 사진틀이나 글판: 두께 0.018, 검은 테, 속은 놓을 때 색. 글과 그림은 넣지 않는다"""
    A = [(0, 0, .5), (1, 0, .5), (1, 1, .5), (0, 1, .5)]; V = lambda o, y: [(o, y, o), (-o, y, o), (-o, y, -o), (o, y, -o)]
    b.raw(V(0, 0)+V(0, -.018)+V(.010, -.018)+V(.012, -.013), [[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)]+[[4+i, 4+(i+1) % 4, 8+(i+1) % 4, 8+i] for i in range(4)]+[[8+i, 8+(i+1) % 4, 12+(i+1) % 4, 12+i] for i in range(4)], "plastic", "#1b1d20", anchors=A*4); b.raw(V(.012, -.013), [[0, 1, 2, 3]], "paper", "@#ffffff", anchors=A)


# ── 진열품: 종류와 크기만 맞춘 지어낸 것 ─────────────────────────
@P("in-eng-mus", "pill-box", "XS")
def _(b, l):
    """약갑: 0.11 x 0.05 x 0.07, 흰 띠와 색 면(색은 놓을 때)"""
    b.box(.110, .048, .068, mat="paper", color="@#ffffff", bevel=.001 if l == 0 else 0); b.quad((-.050, -.0246, .012), (.030, -.0246, .012), (.030, -.0246, .034), (-.050, -.0246, .034), "paper", "#f3f1ea")
    if l == 0: [b.quad((-.045, -.0249, .017+.007*i), (.018-.012*i, -.0249, .017+.007*i), (.018-.012*i, -.0249, .0195+.007*i), (-.045, -.0249, .0195+.007*i), "paper", "#5a6064") for i in range(2)]; b.quad((-.055, -.0246, .050), (.055, -.0246, .050), (.055, -.0246, .056), (-.055, -.0246, .056), "paper", "#f3f1ea")


@P("in-eng-mus", "pill-bottle", "XS")
def _(b, l):
    """약병: 지름 0.055, 높이 0.105, 흰 뚜껑과 이름표. 병 색은 놓을 때"""
    n = (18, 11, 6)[l]; b.lathe([(.024, 0), (.0275, .003), (.0275, .070), (.022, .080), (.019, .083)], n, mat="plastic", color="@#ffffff", caps="bottom", smooth=40); b.lathe([(.0225, .082), (.0225, .103), (.021, .105), (0, .105)], n, mat="plastic", color="#eeeeea", caps="bottom", smooth=30)
    if l < 2: b.lathe([(.0279, .014), (.0279, .058)], n, mat="paper", color="#f1eee4", caps="none"); b.lathe([(.0281, .044), (.0281, .052)], n, mat="paper", color="#b2502e", caps="none")


@P("in-eng-mus", "jar-herb", "S")
def _(b, l):
    """생약 표본 유리병: 지름 0.10, 높이 0.17, 유리 마개, 속에 마른 약재(색은 놓을 때)와 이름표"""
    n = (22, 12, 7)[l]; b.lathe([(.040, .006), (.043, .012), (.043, .088), (.030, .094), (0, .097)], n, mat="soil", color="@#ffffff", caps="bottom", smooth=30)
    b.lathe([(.046, 0), (.050, .004), (.050, .120), (.040, .136), (.034, .140)], n, mat="clear", color=CASE, caps="bottom", smooth=40); b.lathe([(.037, .140), (.040, .146), (.034, .152), (.020, .158), (.018, .164), (.012, .170), (0, .171)], n, mat="glass" if l == 2 else "clear", color=CASE, caps="bottom", smooth=50)
    b.quad((-.026, -.0506, .030), (.026, -.0506, .030), (.026, -.0506, .062), (-.026, -.0506, .062), "paper", "#efe8d6")


@P("in-eng-mus", "dish-pill", "XS")
def _(b, l):
    """유리 접시에 담은 알약(색은 놓을 때)"""
    n = (20, 12, 7)[l]; b.lathe([(.040, .002), (.046, .012), (.045, .012), (.039, .004)], n, mat="clear", color=CASE, caps="bottom", smooth=50)
    for i in range((14, 8, 3)[l]): a = i*2.4; r = .030*math.sqrt((i+.5)/(14, 8, 3)[l]); b.lathe([(0, 0), (.0062, .0012), (.0062, .0036), (0, .0048)] if l < 2 else [(0, 0), (.011, .002), (0, .006)], (9, 6, 5)[l], (r*math.cos(a), r*math.sin(a), .004+.002*(i % 3)), (12*(i % 3-1), 9*(i % 2), 0), "plastic", "@#ffffff", "none", smooth=60)


@P("in-eng-mus", "card-note", "XS")
def _(b, l):
    """세워 둔 이름표: 0.11 x 0.055, 흰 종이에 글 줄"""
    with b.at((0, 0, 0), (-28, 0, 0)):
        b.box(.110, .0015, .055, mat="paper", color="#f4f1e8")
        if l < 2: b.quad((-.047, -.0011, .040), (.004, -.0011, .040), (.004, -.0011, .045), (-.047, -.0011, .045), "paper", "#33373a"); [b.quad((-.047, -.0011, .030-.007*i), (.044-.02*(i == 3), -.0011, .030-.007*i), (.044-.02*(i == 3), -.0011, .032-.007*i), (-.047, -.0011, .032-.007*i), "paper", "#8a8d8e") for i in range((4, 2)[l])]


@P("in-eng-mus", "book-open", "S")
def _(b, l):
    """펼친 옛 책: 0.44 x 0.30, 누런 종이가 가운데로 휘고 식물 그림 자리와 글 줄. 가죽 겉장"""
    b.box(.450, .305, .006, mat="fabric", color="#5a3524", bevel=.002 if l == 0 else 0); m = (9, 5, 3)[l]; g = lambda t: .008+.030*math.sin(math.pi*min(1, t*1.05))**.7*(1-.55*t)
    for s in (-1, 1):
        V = [(s*.212*i/m, y, g(i/m)) for i in range(m+1) for y in (-.145, .145)]; skin(b, V, [[i*2, i*2+1, i*2+3, i*2+2] for i in range(m)], lambda c: (0, 0, 1), "paper", "#e3d5b4", 60)
        for y in (-.145, .145): W = [(s*.212*i/m, y, z) for i in range(m+1) for z in (.006, g(i/m))]; skin(b, W, [[i*2, i*2+1, i*2+3, i*2+2] for i in range(m)], lambda c: (0, y, 0), "paper", "#cdbd98")
        skin(b, [(s*.212, -.145, .006), (s*.212, .145, .006), (s*.212, .145, g(1)), (s*.212, -.145, g(1))], [[0, 1, 2, 3]], lambda c: (s, 0, 0), "paper", "#cdbd98")
    if l < 2:
        z = lambda x: g(abs(x)/.212)+.0008
        for i in range((13, 6)[l]):  # 오른쪽 글 줄
            y = .118-.019*i*(1 if l == 0 else 2.1); xs = [.030, .085, .140, .190 if i % 4 < 3 else .120]; skin(b, [(x, y+d, z(x)) for x in xs for d in (-.0022, .0022)], [[j*2, j*2+1, j*2+3, j*2+2] for j in range(3)], lambda c: (0, 0, 1), "paper", "#6b5a44")
        for i in range(7):  # 왼쪽 잎 그림
            x0, y0 = -.112, -.095+.030*i
            for s in (-1, 1): p = [(x0, y0), (x0+s*.020, y0+.022), (x0+s*.055, y0+.030), (x0+s*.026, y0+.008)]; skin(b, [(x, y, z(x)+.0004) for x, y in p], [[0, 1, 2, 3]], lambda c: (0, 0, 1), "paper", ("#5c6a45", "#6f7b4e")[i % 2])


@P("in-eng-mus", "book-old", "S")
def _(b, l):
    """옛 책 한 권(눕힌 것): 0.15 x 0.21 x 0.025, 천 겉장(색은 놓을 때), 종이 옆면, 겉장 이름 자리"""
    b.box(.146, .206, .020, (.001, 0, .0025), mat="paper", color="#d9cba8"); [b.box(.150, .212, .0025, (0, 0, z), mat="fabric", color="@#ffffff", bevel=.0006 if l == 0 else 0) for z in (0, .0225)]; b.box(.004, .212, .025, (-.0745, 0, 0), mat="fabric", color="@#ffffff", bevel=.0015 if l == 0 else 0)
    if l < 2: b.box(.060, .090, .0006, (.006, .030, .025), mat="paper", color="#e9dfc4")


@P("in-eng-mus", "paper-old", "XS")
def _(b, l):
    """누렇게 바랜 문서 한 장: 0.21 x 0.29, 접힌 자국과 글 줄, 붉은 도장"""
    V = [(-.105+.21*i/4, y, .002+.003*(i % 2)) for i in range(5) for y in (-.145, .145)]; skin(b, V, [[i*2, i*2+1, i*2+3, i*2+2] for i in range(4)], lambda c: (0, 0, 1), "paper", "#dccba2", 20)
    if l < 2:
        for i in range((9, 5)[l]): x = .080-.019*i*(1 if l == 0 else 1.9); b.box(.0045, .19 if i else .11, .0004, (x, .010+(.0 if i else .03), .0050), mat="paper", color="#4d4335")
        b.box(.017, .017, .0004, (-.082, -.095, .0052), mat="paper", color="#a8392c")


@P("in-eng-old", "mortar", "S")
def _(b, l):
    """약절구: 흰 사기 그릇 지름 0.19, 높이 0.12, 나무 자루 공이"""
    n = (22, 13, 8)[l]; b.lathe([(.055, 0), (.060, .006), (.050, .018), (.075, .050), (.092, .100), (.095, .118), (.088, .120), (.080, .100), (.060, .050), (.020, .032), (0, .031)], n, mat="tile", color="@#ffffff", caps="bottom", smooth=50)
    with b.at((.012, 0, .046), (0, 34, 0)): b.lathe([(0, -.010), (.018, -.004), (.021, .012), (.013, .040)], (14, 9, 5)[l], mat="tile", color="#e9e6dc", caps="none", smooth=60); b.lathe([(.013, .038), (.0105, .10), (.0135, .165), (.008, .176), (0, .177)], (12, 8, 5)[l], mat="wood", color="#a97745", caps="none", smooth=60)


@P("in-eng-old", "yakyeon", "S")
def _(b, l):
    """약연: 배 모양 쇠 홈통(길이 0.46)과 가운데 축이 있는 둥근 갈이 바퀴. 나무 받침 둘"""
    k = "#35332f"; N = (20, 12, 7)[l]; L = .23; R = []
    for i in range(N+1):
        t = -1+2*i/N; w = .058*(1-abs(t)**2.4)+.004; h = .012+.055*t*t; y = L*t; R.append([(-w, y, .125), (-w*.82, y, .128), (0, y, .046+h*.9), (w*.82, y, .128), (w, y, .125), (w*.50, y, .050+h*.7), (0, y, .024+h), (-w*.50, y, .050+h*.7)])
    loft(b, R, "tile", k, True, 50); [b.box(.10, .035, .040, (0, y, 0), mat="wood", color="#6d4b31", bevel=.004 if l == 0 else 0) for y in (-.10, .10)]
    b.lathe([(0, -.014), (.030, -.013), (.066, -.004), (.074, 0), (.066, .004), (.030, .013), (0, .014)], (30, 18, 10)[l], (0, .015, .138), (0, 90, 0), "tile", "#4a4741", "none", smooth=30); b.lathe([(.008, -.13), (.012, -.10), (.0085, -.02), (.0085, .02), (.012, .10), (.008, .13)], (10, 7, 4)[l], (0, .015, .138), (0, 90, 0), "wood", "#8a5c37", smooth=60)


@P("in-eng-old", "herb-chest", "L")
def _(b, l):
    """약장: 폭 1.05, 깊이 0.32, 높이 1.45, 작은 서랍 일곱 줄 여덟 칸, 놋쇠 고리와 이름 자리, 굽 다리"""
    w, w2, g = "#6d3f26", "#7f4c2f", "#c9a35a"; b.box(1.05, .30, 1.30, (0, 0, .13), mat="wood", color=w, bevel=.004 if l == 0 else 0); b.box(1.13, .35, .032, (0, 0, 1.43), mat="wood", color=w, bevel=.006 if l == 0 else 0); b.box(1.09, .33, .030, (0, 0, .11), mat="wood", color=w)
    for x in (-.49, .49): b.box(.055, .30, .11, (x, 0, 0), mat="wood", color=w)
    for r in range(7 if l < 2 else 1):
        for c in range(8 if l < 2 else 1):
            if l == 2: b.quad((-.49, -.1512, .17), (.49, -.1512, .17), (.49, -.1512, 1.40), (-.49, -.1512, 1.40), "wood", w2); continue
            x, z = -.4305+.123*c, .175+.176*r; b.box(.113, .012, .164, (x, -.152, z), mat="wood", color=(w2, "#865234")[(r+c) % 2], bevel=.002 if l == 0 else 0, open="+y")
            if l == 0: b.lathe([(.009, 0), (.006, .004), (0, .005)], 8, (x, -.158, z+.075), (90, 0, 0), "chrome", g, "none"); b.tube([(x+.011*math.sin(a), -.163, z+.066-.011*math.cos(a)) for a in [2*math.pi*i/9 for i in range(9)]], .0016, 4, "chrome", g, loop=True); b.quad((x-.022, -.1585, z+.108), (x+.022, -.1585, z+.108), (x+.022, -.1585, z+.148), (x-.022, -.1585, z+.148), "paper", "#e4d7b8")
            elif l == 1: b.quad((x-.022, -.1585, z+.108), (x+.022, -.1585, z+.108), (x+.022, -.1585, z+.148), (x-.022, -.1585, z+.148), "paper", "#e4d7b8")


@P("in-eng-old", "microscope", "M")
def _(b, l):
    """놋쇠와 검은 칠의 옛 현미경: 높이 0.34"""
    k, g = "#1b1d1f", "#b98d42"; n = (18, 11, 6)[l]
    b.prism([(-.055, -.075), (-.020, -.085), (0, -.030), (.020, -.085), (.055, -.075), (.045, .055), (-.045, .055)], .018, mat="tile", color=k, bevel=.003 if l == 0 else 0)
    b.box(.026, .030, .095, (0, .030, .018), mat="tile", color=k, bevel=.004 if l == 0 else 0); b.box(.100, .095, .006, (0, -.018, .118), mat="tile", color="#26282b", bevel=.001 if l == 0 else 0); b.box(.040, .055, .020, (0, .020, .100), mat="tile", color=k)
    b.tube(spline([(0, .038, .105), (0, .070, .170), (0, .064, .235), (0, .020, .272)], (6, 3, 1)[l]), .012, (10, 7, 4)[l], "tile", k, smooth=60)
    with b.at((0, -.018, .140), (0, 0, 0)): b.lathe([(.006, 0), (.007, .022), (.013, .026), (.013, .040), (.017, .044), (.017, .150), (.0135, .152), (.0135, .182), (.0165, .186), (.0165, .196), (0, .196)], n, mat="copper", color=g, caps="bottom", smooth=30)
    b.lathe([(.024, -.002), (.026, 0), (.024, .003), (0, .001)], n, (0, -.020, .060), (35, 0, 0), "chrome", "#dfe6ea", "bottom", smooth=30); l < 2 and [b.cyl(.012, .013, (s*.013-(.013 if s < 0 else 0), .058, .185), (0, 90, 0), "copper", g, (16, 9)[l]) for s in (-1, 1)]


@P("in-eng-old", "microtome", "M")
def _(b, l):
    """마이크로톰(조직 자르는 기계): 0.30 x 0.34 x 0.28, 검은 몸, 큰 손돌림 바퀴, 칼과 시료 집게"""
    k = "#1e2123"; b.box(.24, .34, .030, mat="tile", color=k, bevel=.006 if l == 0 else 0); b.box(.17, .17, .20, (.02, .055, .030), mat="tile", color=k, bevel=.014 if l == 0 else 0); b.box(.060, .09, .13, (.02, -.055, .075), mat="chrome", color="#aeb3b6", bevel=.004 if l == 0 else 0); b.box(.030, .035, .030, (.02, -.112, .135), mat="chrome", color="#caa45a")
    b.box(.21, .024, .060, (0, -.142, .060), (18, 0, 0), "chrome", "#d3d8da"); [b.box(.026, .050, .085, (x, -.142, .030), mat="tile", color=k, bevel=.004 if l == 0 else 0) for x in (-.10, .10)]
    n = (28, 16, 9)[l]; b.lathe([(.078, -.008), (.092, -.010), (.096, 0), (.092, .010), (.078, .008), (.078, -.008)], n, (.140, .055, .135), (0, 90, 0), "tile", k, "none", smooth=40); [bar(b, (.140, .055+.085*math.cos(a), .135+.085*math.sin(a)), (.140, .055-.085*math.cos(a), .135-.085*math.sin(a)), .010, .014, "tile", k, (1, 0, 0)) for a in (0, 1.05, 2.09)]
    b.cyl(.011, .060, (.146, .055, .222), (0, 90, 0), "wood", "#8a5c37", (12, 7, 5)[l]); b.cyl(.016, .050, (.100, .055, .135), (0, 90, 0), "chrome", "#aeb3b6", (12, 7, 5)[l])


@P("in-eng-old", "balance-case", "M")
def _(b, l):
    """유리장 속 화학 저울: 0.42 x 0.26 x 0.44, 나무 틀, 놋쇠 기둥과 팔, 접시 둘"""
    w, g = "#7a4a2c", "#c9a35a"; b.box(.44, .28, .055, mat="wood", color=w, bevel=.004 if l == 0 else 0); [b.box(.018, .018, .37, (x, y, .055), mat="wood", color=w) for x in (-.205, .205) for y in (-.125, .125)]; b.box(.44, .28, .022, (0, 0, .425), mat="wood", color=w, bevel=.004 if l == 0 else 0)
    for y, f in ((-.128, [0, 1, 2, 3]), (.128, [3, 2, 1, 0])): b.raw([(-.196, y, .058), (.196, y, .058), (.196, y, .425), (-.196, y, .425)], [f], "clear", CASE)
    for x, f in ((-.208, [3, 2, 1, 0]), (.208, [0, 1, 2, 3])): b.raw([(x, -.116, .058), (x, .116, .058), (x, .116, .425), (x, -.116, .425)], [f], "clear", CASE)
    b.lathe([(.030, .055), (.026, .062), (.008, .070), (.007, .340), (.012, .346), (0, .356)], (14, 9, 5)[l], mat="copper", color=g, caps="none", smooth=40); b.prism([(-.150, .330), (0, .322), (.150, .330), (.150, .335), (0, .348), (-.150, .335)], .005, (0, .0025, 0), (90, 0, 0), "copper", g); b.box(.002, .002, .20, (0, -.012, .125), mat="chrome", color="#d3d8da"); b.quad((-.030, -.013, .100), (.030, -.013, .100), (.030, -.013, .124), (-.030, -.013, .124), "paper", "#f1efe6", two=True)
    for s in (-1, 1): b.lathe([(.040, .004), (.043, 0), (.036, -.006), (0, -.007)][::-1], (20, 12, 7)[l], (s*.146, 0, .110), mat="copper", color=g, caps="none", smooth=50); [rod(b, (s*.146, 0, .330), (s*.146+.040*math.cos(a), .040*math.sin(a), .112), .0009 if l == 0 else .002, 3, "copper", g) for a in ((0, 2.09, 4.19) if l < 2 else (0, 3.14))]


@P("in-eng-old", "incubator-old", "M")
def _(b, l):
    """나무 인큐베이터: 0.70 x 0.52 x 0.86, 두 겹 문의 바깥 나무 문, 유리 안문, 온도계, 놋쇠 손잡이와 다리"""
    w, g = "#8a5a35", "#c9a35a"; [b.box(.050, .050, .10, (x, y, 0), mat="wood", color="#6d4326") for x in (-.31, .31) for y in (-.22, .22)]; b.box(.70, .52, .74, (0, 0, .10), mat="wood", color=w, bevel=.006 if l == 0 else 0)
    b.box(.60, .024, .62, (0, -.268, .16), mat="wood", color="#96643c", bevel=.004 if l == 0 else 0); b.box(.44, .006, .44, (0, -.281, .25), mat="glass", color="#5f7076"); [b.box(.030, .012, .060, (-.29, -.275, z), mat="copper", color=g) for z in (.24, .64)]; b.box(.030, .024, .070, (.275, -.285, .43), mat="copper", color=g, bevel=.004 if l == 0 else 0)
    b.cyl(.007, .22, (.12, -.05, .84), mat="clear", color=CASE, n=(10, 6, 4)[l]); b.cyl(.0025, .15, (.12, -.05, .84), mat="plastic", color="#b2322a", n=5); l < 2 and b.box(.17, .006, .055, (-.18, -.263, .79), mat="copper", color=g)


@P("in-eng-old", "nmr-old", "L")
def _(b, l):
    """핵자기공명 분광기의 초전도 자석통: 지름 0.70, 높이 1.75, 스테인리스 통, 위 목 셋, 아래 시료 통로, 다리 셋"""
    n = (32, 18, 10)[l]; s = "#c5cacc"
    b.lathe([(.12, .42), (.30, .43), (.345, .47), (.350, .52), (.350, 1.20), (.340, 1.28), (.29, 1.34), (.16, 1.37), (0, 1.375)], n, mat="stainless", color=s, caps="bottom", smooth=40); [b.lathe([(.352, z), (.358, z+.010), (.352, z+.020)], n, mat="stainless", color="#aeb3b6", caps="none", smooth=40) for z in ((.60, 1.12) if l < 2 else ())]
    for i in range(3): a = math.radians(90+120*i); x, y = math.cos(a), math.sin(a); rod(b, (x*.27, y*.27, .46), (x*.34, y*.34, .02), .030, (14, 8, 5)[l], "stainless", "#aeb3b6"); b.cyl(.052, .025, (x*.34, y*.34, 0), mat="rubber", color="#1c1d1f", n=(14, 8, 5)[l])
    for i, h in enumerate((.32, .26, .26)): a = math.radians(30+120*i); b.lathe([(.040, 0), (.040, h), (.052, h), (.052, h+.030), (.018, h+.034), (.018, h+.07), (0, h+.07)], (16, 10, 6)[l], (.17*math.cos(a), .17*math.sin(a), 1.34), mat="stainless", color=s, caps="none", smooth=30)
    b.cyl(.045, .16, (0, 0, 1.37), mat="stainless", color="#aeb3b6", n=(16, 10, 6)[l]); b.cyl(.075, .10, (0, 0, .33), mat="panel", color="#2f4a78", n=(18, 11, 6)[l]); l < 2 and b.box(.20, .004, .11, (0, -.351, .82), mat="panel", color="#2f4a78")


@P("in-eng-old", "analyzer-old", "L")
def _(b, l):
    """옛 원소분석기: 1.10 x 0.55 x 0.62 탁상 기계, 미색 철판, 유리 연소관, 바늘 계기 셋, 기록지"""
    c, c2 = "#cfc9b6", "#8d8b7e"; b.box(1.10, .52, .26, (0, 0, .02), mat="panel", color=c, bevel=.010 if l == 0 else 0); b.box(.46, .40, .32, (-.31, .04, .28), mat="panel", color=c, bevel=.010 if l == 0 else 0); [b.box(.05, .05, .02, (x, y, 0), mat="rubber", color="#1c1d1f") for x in (-.48, .48) for y in (-.20, .20)]
    b.cyl(.024, .60, (-.06, -.04, .40), (0, 90, 0), "clear", CASE, (16, 9, 6)[l]); b.cyl(.013, .52, (-.03, -.04, .40), (0, 90, 0), "copper", "#a0663a", (10, 6, 4)[l]); [b.box(.030, .060, .13, (x, -.04, .28), mat="panel", color=c2) for x in (-.02, .50)]; b.box(.15, .13, .13, (.22, -.04, .335), mat="panel", color="#5f625c", bevel=.006 if l == 0 else 0)
    for x in (-.44, -.31, -.18): b.cyl(.048, .012, (x, -.160, .46), (90, 0, 0), "plastic", "#22262a", (20, 12, 7)[l]); b.cyl(.041, .003, (x, -.172, .46), (90, 0, 0), "paper", "#f1efe6", (20, 12, 7)[l]); l < 2 and b.box(.0022, .002, .034, (x, -.1765, .462), (0, 25-x*60, 0), "plastic", "#b2322a")
    if l < 2: [b.lathe([(.017, 0), (.015, .018), (0, .018)], (14, 8)[l], (x, -.26, .14), (90, 0, 0), "plastic", "#22262a", "none", smooth=40) for x in (-.45, -.36, -.27, -.18, .02, .11)]; b.box(.24, .006, .15, (.36, -.262, .07), mat="paper", color="#f1efe6"); b.tube([(.25+.011*i, -.266, .145+.045*math.sin(i*1.3)*math.sin(i*.35)) for i in range((21, 11)[l])], .0014, 3, "plastic", "#2f4a78", caps=False)


@P("in-eng-old", "glass-set", "M")
def _(b, l):
    """실험 유리 기구: 세모 플라스크, 둥근 플라스크와 고리 받침, 눈금 실린더, 시험관대"""
    n = (16, 10, 6)[l]; q = (14, 9, 5)[l]
    b.lathe([(.050, 0), (.052, .004), (.018, .100), (.016, .140), (.019, .145)], n, (-.16, 0, 0), mat="clear", color=CASE, caps="bottom", smooth=40); b.lathe([(.047, .003), (.036, .036), (0, .036)], n, (-.16, 0, 0), mat="clear", color="#c98a3e", caps="bottom", smooth=30)
    b.lathe([(.001, 0), (.030, .008), (.045, .036), (.040, .062), (.016, .080), (.014, .150), (.017, .154)], n, (-.03, 0, .110), mat="clear", color=CASE, caps="none", smooth=50); b.tube([(-.03+.034*math.cos(2*math.pi*i/q), .034*math.sin(2*math.pi*i/q), .114) for i in range(q)], .003, (6, 4, 3)[l], "stainless", "#8b9194", loop=True); [rod(b, (-.03+.034*math.cos(a), .034*math.sin(a), .114), (-.03+.055*math.cos(a), .055*math.sin(a), 0), .0028, (6, 4, 3)[l], "stainless", "#8b9194") for a in (.5, 2.6, 4.7)]
    b.lathe([(.034, 0), (.034, .006), (.016, .010), (.016, .220), (.018, .224)], n, (.075, 0, 0), mat="clear", color=CASE, caps="bottom", smooth=30); w = "#a5703f"; [b.box(.17, .050, .010, (.21, 0, z), mat="wood", color=w) for z in (0, .070)]; [b.box(.010, .050, .080, (x, 0, 0), mat="wood", color=w) for x in (.13, .29)]
    for i in range((6, 6, 3)[l]): x = .148+.0248*i*(1 if l < 2 else 2.2); b.lathe([(.001, .012), (.007, .018), (.008, .030), (.008, .140)], (10, 6, 4)[l], (x, 0, 0), mat="clear", color=CASE, caps="none", smooth=50); l < 2 and b.cyl(.0062, .030+.007*(i % 3), (x, 0, .018), mat="plastic", color=("#4b7f9c", "#b2502e", "#6f8a3f")[i % 3], n=(8, 5)[l])


@P("in-eng-old", "gift-plate", "S")
def _(b, l):
    """국제교류 기념 접시와 받침: 지름 0.24, 흰 사기에 파란 띠(지어낸 무늬)"""
    n = (32, 18, 10)[l]
    with b.at((0, 0, .125), (78, 0, 0)): b.lathe([(0, .004), (.070, .004), (.110, .016), (.120, .019), (.118, .013), (.070, -.004), (0, -.004)][::-1], n, mat="tile", color="#f0efe9", caps="none", smooth=50); l < 2 and [b.lathe([(r0, z0), (r1, z1)][::-1], n, mat="tile", color="#2f5f97", caps="none") for r0, z0, r1, z1 in ((.100, .0135, .106, .0155), (.050, .0046, .054, .0046))]; l == 0 and [b.box(.030, .012, .0006, (.028*math.cos(a), .028*math.sin(a), .0045), (0, 0, math.degrees(a)), "tile", "#2f5f97") for a in [2*math.pi*i/6 for i in range(6)]]
    for s in (-1, 1): b.tube([(s*.045, -.050, .022), (s*.050, -.020, .004), (s*.045, .070, .004), (s*.030, .030, .13)], .005, (7, 5, 3)[l], "wood", "#5e3a24")


@P("in-eng-old", "gift-vase", "S")
def _(b, l):
    """기념 꽃병: 높이 0.26, 옅은 청자색(색은 놓을 때)"""
    b.lathe([(.040, 0), (.042, .006), (.036, .014), (.060, .060), (.078, .120), (.070, .170), (.030, .205), (.024, .225), (.036, .256), (.031, .256), (.020, .226), (.018, .20)], (24, 14, 8)[l], mat="tile", color="@#ffffff", caps="bottom", smooth=60)


@P("in-eng-old", "gift-plaque", "S")
def _(b, l):
    """기념패: 나무 판 0.20 x 0.26 에 놋쇠 판과 글 줄, 뒤 받침"""
    with b.at((0, 0, 0), (-14, 0, 0)):
        b.box(.20, .018, .26, mat="wood", color="@#ffffff", bevel=.004 if l == 0 else 0); b.box(.150, .003, .165, (0, -.0095, .040), mat="chrome", color="#d2ad62"); b.lathe([(0, .004), (.017, .003), (.019, 0)][::-1], (16, 10, 6)[l], (0, -.0105, .222), (90, 0, 0), "chrome", "#d2ad62", "none", smooth=40)
        if l < 2: [b.box(.110-.04*(i in (0, 5)), .0006, .005, (0, -.0113, .175-.021*i), mat="dark", color="#4a3a1e") for i in range(6)]
    b.box(.060, .10, .006, (0, .050, 0), mat="wood", color="#5e3a24")


@P("in-eng-old", "gift-cup", "S")
def _(b, l):
    """기념 컵: 높이 0.24, 손잡이 둘, 검은 받침"""
    n = (18, 11, 7)[l]; g = "#d2ad62"; b.box(.090, .090, .060, mat="tile", color="#17181a", bevel=.003 if l == 0 else 0); b.quad((-.030, -.0456, .018), (.030, -.0456, .018), (.030, -.0456, .042), (-.030, -.0456, .042), "chrome", g)
    b.lathe([(.036, .060), (.036, .066), (.010, .078), (.012, .110), (.030, .130), (.052, .175), (.060, .240), (.056, .240), (.048, .178), (.020, .136), (0, .134)], n, mat="chrome", color=g, caps="none", smooth=50); [b.tube(spline([(s*.056, 0, .222), (s*.090, 0, .215), (s*.086, 0, .170), (s*.046, 0, .155)], (6, 3, 1)[l]), .0042, (7, 5, 3)[l], "chrome", g, caps=False, smooth=60) for s in (-1, 1)]


@P("in-eng-mus", "sign-stand", "S")
def _(b, l):
    """이젤형 안내 받침: 검은 봉 셋과 가로대, 판은 게임에서 붙인다(0.72 x 0.52 자리)"""
    k = "#1b1d1f"; n = (8, 6, 4)[l]; [rod(b, (s*.05, .02, 1.42), (s*.33, -.16, 0), .011, n, "panel", k, True) for s in (-1, 1)]; rod(b, (0, .03, 1.42), (0, .42, 0), .011, n, "panel", k, True); b.box(.60, .030, .016, (0, -.115, .70), mat="panel", color=k); b.box(.060, .040, .040, (0, .015, 1.40), mat="panel", color=k)


# ═════════ 묶기 ═════════
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]; fams = [a for a in args if a in GROUPS]; ids = [a for a in args if a not in GROUPS]
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/ek"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    show = "--preview" in sys.argv; sys.argv = sys.argv[:1]
    for fam in fams or list(GROUPS):
        kitlib.PARTS[:] = [p for p in GROUPS[fam] if not ids or p.id in ids]
        if kitlib.PARTS: build(fam, nominal=NOMINAL, preview=show)

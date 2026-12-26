"""마당과 건물 앞 물건. 묶음 다섯: yard(벤치, 알림, 버리는 곳), yard-green(파라솔, 정자, 식재 용기, 나무 보호, 깃대, 수도),
yard-ride(자전거와 거치대), yard-moto(킥보드, 오토바이), yard-booth(자판기, 부스, 차단기, 쉼터). 놓는 규칙은 kit-yard.js.

    /opt/blender/venv/bin/python tools/blender/kit/yard.py [묶음 ...] [부품id ...] [--preview]   (그림판은 yard_atlas.py)

치수는 국내에서 흔한 규격을 따랐다(앉음판 높이 0.43m, 거치대 고리 높이 0.75m, 수목 보호판 1.2m, 삼각 지주 길이 1.8m 등).
학교의 특정 제품을 잰 값은 아니다(추정). 상표, 실제 단체 이름, 번호판은 넣지 않는다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib
from kitlib import *
from yard_atlas import UV, VEND, can_at


class Tree:
    """AO 광선: 뒤에서 맞은 면(기둥 속에 박힌 가로대 끝처럼 다른 덩어리 안에서 쏜 광선)은 지나간다. 그러지 않으면 박힌 끝이 0 이 되어 가로대 전체가 검게 구워진다"""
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
GROUPS = {"yard": [], "yard-green": [], "yard-ride": [], "yard-moto": [], "yard-booth": []}
NOMINAL = {}


def P(group, id, size="S", nominal=None, **kw):
    """묶음을 정해 부품을 등록한다"""
    def deco(fn):
        kitlib.PARTS.clear(); part(id, size, **kw)(fn); GROUPS[group].append(kitlib.PARTS.pop())
        if nominal: NOMINAL[id] = nominal
        return fn
    return deco


# ── 도우미 ─────────────────────────
def rect(x0, y0, x1, y1, c=0.):
    """모따기한 네모 단면(반시계)"""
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


def dome(b, at, d="-y", r=.006, h=.003, mat="galv", color="#9aa0a3", n=6):
    """볼트 머리. 가까운 단계에만"""
    if b.lod: return
    rot = {"-y": (90, 0, 0), "+y": (-90, 0, 0), "+x": (0, 90, 0), "-x": (0, -90, 0), "+z": (0, 0, 0), "-z": (180, 0, 0)}[d] if isinstance(d, str) else d
    b.lathe([(r, 0), (r*.68, h)], n, at, rot, mat, color, "top", smooth=60)


def bar(b, a, c, w, h, mat="paint", color="#888888", up=(0, 0, 1), caps=True, bev=0.):
    """두 점을 잇는 각재. w 가로, h 세로(up 쪽)"""
    return b.sweep(rect(-w/2, -h/2, w/2, h/2, bev if b.lod == 0 else 0), [a, c], True, caps, mat, color, up)


def rod(b, a, c, r, n=6, mat="paint", color="#888888", caps=False):
    return b.tube([a, c], r, n, mat, color, caps=caps)


def loft(b, rings, mat="paint", color="#888888", caps=True, smooth=50, closed=True):
    """같은 수의 점을 가진 고리들을 잇는다. 고리는 진행 방향에서 볼 때 반시계"""
    k = len(rings[0]); V = [p for r in rings for p in r]; F = []
    for i in range(len(rings)-1):
        for j in range(k if closed else k-1): F.append([i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j])
    if caps: F.append(list(range(k))[::-1]); F.append([(len(rings)-1)*k+j for j in range(k)])
    c = sum((Vector(p) for p in V), Vector())/len(V); vol = 0  # 뒤집혔으면 바로잡는다
    for f in F:
        for t in range(1, len(f)-1): vol += (Vector(V[f[0]])-c).dot((Vector(V[f[t]])-c).cross(Vector(V[f[t+1]])-c))
    if vol < 0: F = [f[::-1] for f in F]
    return b.raw(V, F, mat, color, smooth)


def oval(w, h, n, cx=0., cz=0., e=1.):
    """둥근 네모꼴 고리(가로 w, 세로 h). e 가 작을수록 네모에 가깝다"""
    o = []
    for i in range(n):
        a = 2*math.pi*i/n; c, s = math.cos(a), math.sin(a)
        o.append((cx+math.copysign(abs(c)**e, c)*w/2, cz+math.copysign(abs(s)**e, s)*h/2))
    return o


# 색
WOOD, WOOD2, WOODD = "#93694a", "#865d40", "#6d4b34"   # 방부목과 하드우드 판
CAST, DARK, GREY = "#2b2e30", "#3a3f42", "#8f9699"     # 주물, 짙은 회색 분체 도장, 도금
STEEL, STEELD = "#c4c8ca", "#9ea3a6"
CONC, GRAN, GRAND = "#aeaaa1", "#b9b5ad", "#8f8b84"
RUB = "#1b1c1d"


# ═════════ yard: 앉는 곳 ═════════
def leg_strip(b, path, w, t, x, color=CAST, ax=0, div=5):
    """주물 다리: 옆에서 본 곡선을 따라 납작한 띠를 민다. path 는 (y,z)"""
    p = [(x, y, z) for y, z in path]
    if b.lod < 2: p = spline(p, (div, 2)[b.lod])
    b.anchor(ax, 0, .5); b.sweep(rect(-t/2, -w/2, t/2, w/2), p, True, True, "iron", color, up=(1, 0, 0), smooth=40)


@P("yard", "bench-back", "M", nominal=(1.7, .2, 1), stretch="x")
def _(b, l):
    """등받이 벤치. 앉음판 높이 0.43, 깊이 0.42, 등 높이 0.80"""
    c = .005 if l == 0 else 0
    if l < 2:
        for i in range(5):
            y = -.205+i*.092; z = .405+(.006 if i == 0 else 0)-i*.0035
            slat(b, rect(y-.041, z, y+.041, z+.032, c), .0, -.0, color=(WOOD, WOOD2)[i % 2])
        for i in range(3):
            z, y = .56+i*.092, .222+i*.026
            with b.at((0, y, z), (-15.5, 0, 0)): slat(b, rect(-.015, -.040, .015, .040, c), color=(WOOD2, WOOD)[i % 2])
    else:
        slat(b, rect(-.246, .392, .204, .437), color=WOOD)
        with b.at((0, .248, .652), (-15.5, 0, 0)): slat(b, rect(-.015, -.132, .015, .132), color=WOOD2)
    for ax, s in ((0, 1), (1, -1)):
        x = s*.20
        leg_strip(b, [(-.245, .004), (-.215, .10), (-.205, .22), (-.235, .345), (-.225, .395)], .046, .013, x, ax=ax)          # 앞다리
        leg_strip(b, [(-.225, .395), (0, .392), (.17, .384), (.215, .46), (.300, .775)], .046, .013, x, ax=ax)                    # 받침과 등받이 뼈대
        leg_strip(b, [(.255, .004), (.205, .13), (.165, .26), (.165, .378)], .046, .013, x, ax=ax)                                 # 뒷다리
        if l < 2: leg_strip(b, [(-.222, .392), (-.262, .50), (-.235, .605), (-.10, .628), (.06, .612), (.225, .605)], .042, .012, x, ax=ax)  # 팔걸이
        else: leg_strip(b, [(-.235, .392), (-.235, .61), (.23, .61)], .042, .012, x, ax=ax)
        b.anchor(ax, 0, .5)
        if l == 0:
            for y in (-.258, .262): b.box(.075, .070, .010, (x, y, 0), mat="iron", color=CAST, bevel=.002)                         # 바닥에 박은 발
            for y in (-.262, .268): dome(b, (x+.022, y, .010), "+z", .007, .006)
            for i in range(5): dome(b, (x, -.205+i*.092, .4375-i*.0035+(.006 if i == 0 else 0)), "+z", .0065, .003, "stainless", "#b9bcbd")
            for i in range(3):
                z, y = .56+i*.092, .222+i*.026; dome(b, (x, y-.0145, z-.004), (90-15.5, 0, 0), .0065, .003, "stainless", "#b9bcbd")
            leg_strip(b, [(-.205, .20), (-.02, .235), (.175, .20)], .030, .009, x, ax=ax, div=4)                                  # 두 다리를 잇는 가로대


@P("yard", "bench-flat", "S", nominal=(1.6, .2, 1), stretch="x")
def _(b, l):
    """등받이 없는 평벤치"""
    c = .005 if l == 0 else 0
    if l < 2:
        for i in range(4): y = -.153+i*.102; slat(b, rect(y-.045, .402, y+.045, .436, c), color=(WOOD, WOOD2)[i % 2])
    else: slat(b, rect(-.198, .396, .198, .436), color=WOOD)
    for ax, s in ((0, 1), (1, -1)):
        x = s*.22
        for q in (-1, 1): leg_strip(b, [(q*.205, .004), (q*.172, .10), (q*.150, .24), (q*.178, .372)], .046, .013, x, ax=ax, div=4)
        leg_strip(b, [(-.185, .392), (0, .392), (.185, .392)], .046, .013, x, ax=ax, div=1)
        b.anchor(ax, 0, .5)
        if l == 0:
            leg_strip(b, [(-.156, .20), (0, .225), (.156, .20)], .030, .009, x, ax=ax, div=3)
            for y in (-.215, .215): b.box(.075, .065, .010, (x, y, 0), mat="iron", color=CAST, bevel=.002); dome(b, (x+.02, y, .010), "+z", .007, .006)
            for i in range(4): dome(b, (x, -.153+i*.102, .4355), "+z", .0065, .003, "stainless", "#b9bcbd")


@P("yard", "bench-conc", "S", nominal=(1.8, .2, 1), stretch="x")
def _(b, l):
    """콘크리트 벤치: 두 다리 위에 얹은 판. 판 밑에 물끊기 홈"""
    c = .012 if l < 2 else 0
    slat(b, rect(-.225, .335, .225, .440, c), mat="concrete", color=CONC)
    if l == 0: [slat(b, [(y-.008, .3345), (y+.008, .3345), (y, .3350)], .06, -.06, "dark", "#3a3834", caps=False) for y in (-.185, .185)]
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.36
        b.box(.15, .33, .337, (x, 0, 0), mat="concrete", color="#a5a197", bevel=.010 if l == 0 else 0, open="+z")


@P("yard", "bench-stone", "S", nominal=(1.5, .2, 1), stretch="x")
def _(b, l):
    """화강석 통벤치: 윗면은 갈고 옆면은 버너구이, 밑은 들여 그림자가 진다"""
    c = (.009, .009, 0)[l]
    slat(b, rect(-.22, .045, .22, .425, c), mat="granite", color=GRAN, smooth=20)
    slat(b, [(-.206, .4256), (.206, .4256), (0, .4262)], .014, -.014, "granite", "#c9c5bd", caps=False)
    slat(b, rect(-.17, 0, .17, .046), .06, -.06, "granite", GRAND, caps=l < 2)


@P("yard", "bench-ring", "M")
def _(b, l):
    """나무를 두른 열두모 벤치. 안쪽 반지름 0.62, 바깥 1.12"""
    N = 12; rows = [(.63, .745), (.757, .872), (.884, .999), (1.011, 1.126)] if l < 2 else [(.63, 1.126)]
    for i in range(N):
        a0, a1 = 2*math.pi*i/N, 2*math.pi*(i+1)/N
        for k, (r0, r1) in enumerate(rows):
            g = .003 if l == 0 else 0; q = [(r*math.cos(a+d*g/r), r*math.sin(a+d*g/r)) for r, a, d in ((r0, a0, 1), (r1, a0, 1), (r1, a1, -1), (r0, a1, -1))]
            if l == 0 and k == 3: b.prism(q, .034, (0, 0, .402), mat="wood", color=(WOOD, WOOD2)[(i+k) % 2], bevel=.005)
            else:
                V = [(x, y, z) for z in (.402, .436) for x, y in q]; F = [[4, 5, 6, 7], [1, 2, 6, 5], [3, 0, 4, 7]]+([[0, 3, 2, 1], [0, 1, 5, 4], [2, 3, 7, 6]] if l == 0 else [])
                b.raw(V, F, "wood", (WOOD, WOOD2)[(i+k) % 2])
        if l < 2 or i % 3 == 0:  # 납작 쇠 다리
            ca, sa = math.cos(a0), math.sin(a0); at = lambda r, z: (r*ca, r*sa, z); w, h = .040, .010
            for a, c in ((at(1.06, .004), at(1.06, .397)), (at(.70, .004), at(.70, .397))): bar(b, a, c, w, h, "iron", CAST, up=(ca, sa, 0))
            bar(b, at(.66, .392), at(1.10, .392), w, h, "iron", CAST)
            if l == 0:
                bar(b, at(.70, .13), at(1.06, .13), .028, .008, "iron", CAST)
                for r in (.70, 1.06): b.box(.075, .06, .008, at(r, 0), (0, 0, math.degrees(a0)), "iron", CAST); dome(b, at(r+.025, .008), "+z", .007, .005)
                for r0, r1 in rows: dome(b, ((r0+r1)/2*math.cos(a0+.045), (r0+r1)/2*math.sin(a0+.045), .4355), "+z", .0065, .003, "stainless", "#b9bcbd")
    if l < 2: b.lathe([(1.045, .355), (1.045, .395)], N, mat="iron", color=CAST, caps="none"); b.lathe([(1.035, .395), (1.035, .355)], N, mat="iron", color=CAST, caps="none")


# ── 야외 탁자, 의자, 파라솔 ──
@P("yard-green", "table-round", "S")
def _(b, l):
    """지름 0.75 야외 탁자. 알루미늄 테, 기둥, 네 발"""
    n = (28, 16, 9)[l]; T = .725
    b.lathe([(.355, T-.022), (.372, T-.016), (.375, T-.006), (.368, T)] if l == 0 else [(.372, T-.02), (.372, T)], n, mat="alu", color="#b7bcbf", caps="none", smooth=50)
    b.lathe([(.368, T), (0, T)], n, mat="plastic", color="@#ffffff", caps="none"); b.lathe([(0, T-.022), (.355, T-.022)], n, mat="plastic", color="#7b8083", caps="none")
    b.lathe([(.030, .04), (.030, .14), (.030, T-.14), (.030, T-.01)] if l < 2 else [(.030, .04), (.030, T-.01)], (12, 8, 5)[l], mat="alu", color="#a9afb2", caps="none")
    if l < 2: b.cyl(.10, .010, (0, 0, T-.034), mat="alu", color="#8f9598", n=(14, 8)[l]); b.lathe([(.040, .030), (.036, .055), (.030, .062)], (12, 8)[l], mat="alu", color="#8f9598", caps="none")
    for k in range(4):
        a = math.radians(45+k*90); ca, sa = math.cos(a), math.sin(a); p = lambda r, z: (r*ca, r*sa, z)
        b.sweep(rect(-.022, -.007, .022, .007), [p(.015, .045), p(.16, .040), p(.285, .020)] if l < 2 else [p(.015, .040), p(.285, .02)], True, True, "alu", "#8f9598")
        if l == 0: b.cyl(.018, .014, p(.275, 0), mat="rubber", color=RUB, n=8)


@P("yard-green", "chair-out", "S")
def _(b, l):
    """쌓는 야외 의자: 알루미늄 관 틀과 합성목 살. 앉음 높이 0.44"""
    n = (7, 5, 3)[l]; c = "#a9afb2"; d = (3, 2, 1)[l]
    for s in (-1, 1):
        x = s*.255; b.tube(spline([(x, -.235, .002), (x, -.225, .40), (x, -.205, .600), (x, -.13, .655), (x, .10, .652), (x*.96, .215, .630)], d), .0125, n, "alu", c)
        b.tube(spline([(x, .275, .002), (x*.97, .205, .40), (x*.92, .265, .83)], d), .0125, n, "alu", c)
        if l < 2: b.box(.046, .27, .014, (x, -.03, .660), mat="wood", color=WOODD, bevel=.004 if l == 0 else 0)
        if l == 0: [b.cyl(.015, .012, (x, y, 0), mat="rubber", color=RUB, n=8) for y in (-.235, .275)]
    for y, z in ((-.222, .415), (.205, .395)): b.tube([(-.255, y, z), (.255, y, z)], .011, n, "alu", c, caps=False)
    if l < 2:
        for i in range(6): t = i/5; b.box(.485, .058, .014, (0, -.195+t*.375, .428-t*.018), (-2.7, 0, 0), "wood", (WOOD2, WOODD)[i % 2], bevel=.0035 if l == 0 else 0)
        for i in range(3): z = .565+i*.095; b.box(.470, .012, .066, (0, .2215+(z-.40)*.140, z), (-8, 0, 0), "wood", (WOODD, WOOD2)[i % 2], bevel=.0035 if l == 0 else 0, center=True)
    else: b.box(.485, .43, .014, (0, -.01, .418), (-2.7, 0, 0), "wood", WOOD2); b.box(.47, .012, .26, (0, .250, .66), (-8, 0, 0), "wood", WOODD, center=True)
    if l == 0: b.tube([(-.235, .262, .815), (.235, .262, .815)], .011, n, "alu", c, caps=False)


@P("yard-green", "parasol", "M")
def _(b, l):
    """펼친 파라솔 지름 2.7, 여덟 살, 둥근 받침돌"""
    N, H, R = 8, 2.52, 1.35; rad = (3, 2, 1)[l]; col = "@#ffffff"; top = .055
    def pt(i, t, half=0.):  # t 0 꼭대기, 1 끝. 살 사이는 조금 처진다
        a = 2*math.pi*(i+half)/N; r = (top+(R-top)*t)*(math.cos(math.pi/N) if half else 1); return (r*math.cos(a), r*math.sin(a), H-.055-.40*t-(.032*math.sin(math.pi*min(1, t*1.02)) if half else 0))
    V, F = [], []; m = 2 if l < 2 else 1
    for i in range(N*m):
        for k in range(rad+1): V.append(pt(i//m, k/rad, .5*(i % m)))
    for i in range(N*m):
        j = (i+1) % (N*m)
        for k in range(rad): F.append([i*(rad+1)+k, i*(rad+1)+k+1, j*(rad+1)+k+1, j*(rad+1)+k])
    b.raw(V, F, "fabric", col, smooth=28); b.raw([(x, y, z-.004) for x, y, z in V], [f[::-1] for f in F], "fabric", col, smooth=28)
    ring = [pt(i//m, 1, .5*(i % m)) for i in range(N*m)]
    for i in range(N*m):  # 늘어뜨린 자락
        p, q = ring[i], ring[(i+1) % (N*m)]; d = .15; b.raw([p, q, (q[0]*1.004, q[1]*1.004, q[2]-d), (p[0]*1.004, p[1]*1.004, p[2]-d)], [[3, 2, 1, 0], [0, 1, 2, 3]], "fabric", col)
    if l < 2: b.lathe([(.20, H-.095), (.13, H-.045), (.03, H-.006)], N, mat="fabric", color=col, caps="none", start=0); b.lathe([(.03, H-.012), (.13, H-.051), (.20, H-.101)], N, mat="fabric", color=col, caps="none")
    b.lathe([(.024, H-.02), (.024, H+.02), (.012, H+.05), (0, H+.055)] if l < 2 else [(.024, H-.02), (0, H+.05)], (10, 6, 4)[l], mat="alu", color=STEEL, caps="none")
    b.lathe([(.024, z) for z in ((.09, .40, 1.6, 2.1, H-.01) if l < 2 else (.09, 1.7, H-.01))], (12, 8, 4)[l], mat="alu", color="#c5c9cb", caps="none")
    if l < 2:
        for i in range(N):
            a = 2*math.pi*i/N; e = pt(i, .97); bar(b, (.03*math.cos(a), .03*math.sin(a), H-.075), (e[0], e[1], e[2]-.016), .014, .016, "alu", "#b3b8bb"); m2 = pt(i, .52)
            bar(b, (.032*math.cos(a), .032*math.sin(a), 1.86), (m2[0], m2[1], m2[2]-.020), .010, .014, "alu", "#b3b8bb")
        b.cyl(.036, .06, (0, 0, 1.83), mat="plastic", color="#2b2f32", n=(12, 8)[l]); b.cyl(.034, .05, (0, 0, H-.10), mat="plastic", color="#2b2f32", n=(12, 8)[l])
        b.box(.05, .06, .09, (0, -.035, 1.12), mat="plastic", color="#2b2f32", bevel=.006 if l == 0 else 0)
    if l == 0: rod(b, (0, -.062, 1.17), (.07, -.066, 1.17), .005, 6, "stainless", STEEL, True); b.cyl(.010, .03, (.07, -.064, 1.17), (90, 0, 0), "plastic", "#2b2f32", 8)
    b.lathe([(.29, 0), (.29, .040), (.275, .062), (.040, .070)] if l < 2 else [(.29, 0), (.28, .06), (.04, .07)], (26, 14, 8)[l], mat="granite", color="#8d8a84", caps="none", smooth=40)
    b.cyl(.034, .17, (0, 0, .066), mat="galv", color="#8d9396", n=(12, 8, 5)[l], caps="top")
    if l == 0: b.box(.014, .05, .014, (0, -.05, .19), mat="galv", color="#8d9396"); b.lathe([(.016, 0), (.016, .012), (.010, .016)], 8, (0, -.075, .197), (90, 0, 0), "plastic", "#2b2f32", "top")


@P("yard-green", "picnic", "M")
def _(b, l):
    """피크닉 테이블: 상판 다섯 쪽, A 자 다리"""
    c = .005 if l == 0 else 0; L = 1.80
    if l < 2:
        for i in range(5): b.box(L, .136, .038, (0, -.292+i*.146, .712), mat="wood", color=(WOOD, WOOD2, WOOD)[i % 3], bevel=c)
        for s in (-1, 1): [b.box(L, .136, .038, (0, s*(.605+k*.146), .412), mat="wood", color=(WOOD2, WOOD)[k], bevel=c) for k in (0, 1)]
    else: b.box(L, .72, .038, (0, 0, .712), mat="wood", color=WOOD); [b.box(L, .282, .038, (0, s*.678, .412), mat="wood", color=WOOD2) for s in (-1, 1)]
    for x in (-.62, .62):
        for s in (-1, 1): bar(b, (x, s*.26, .712), (x, s*.70, .0), .040, .090, "wood", WOODD, up=(0, 1, 0), bev=.004)
        bar(b, (x+.041, -.34, .690), (x+.041, .34, .690), .040, .090, "wood", WOODD, bev=.004); bar(b, (x+.041, -.76, .366), (x+.041, .76, .366), .040, .090, "wood", WOODD, bev=.004)
        if l == 0: [dome(b, (x+.062, s*y, z), "+x", .009, .005) for s in (-1, 1) for y, z in ((.285, .69), (.49, .366))]
    if l < 2: [bar(b, (s*.60, 0, .40), (s*.10, 0, .700), .038, .062, "wood", WOODD) for s in (-1, 1)]


@P("yard-green", "timber-post", "XS", nominal=(1, .2, 2.4), stretch="xy")
def _(b, l):
    """퍼걸러 기둥: 0.14 각재, 쇠 신발. 높이만 늘어난다"""
    A0, A1 = (.5, 0, .5), (.5, 1, .5); w = .070
    ext(b, rect(-w, -w, w, w, .010 if l < 2 else 0), "z", .06, 0, A0, A1, "wood", "#7d5638")
    b.anchor(.5, 0); b.box(.160, .160, .12, (0, 0, .02), mat="galv", color="#5c6266", bevel=.004 if l == 0 else 0, open="-z")
    b.box(.30, .30, .03, (0, 0, -.005), mat="concrete", color=CONC, bevel=.006 if l == 0 else 0)
    if l == 0: [dome(b, (s*.045, -.0800, z), "-y", .010, .006) for s in (-1, 1) for z in (.06, .11)]; [dome(b, (s*.045, .0800, z), "+y", .010, .006) for s in (-1, 1) for z in (.06, .11)]


@P("yard-green", "timber-beam", "XS", nominal=(3.2, .2, 1), stretch="x", ground=False)
def _(b, l):
    """퍼걸러 보와 서까래: 끝을 비스듬히 깎은 각재. 굵기는 s 로 바꾼다(기본 0.06 x 0.16)"""
    y0, y1, h = -.03, .03, .16; e = .10
    P0 = [(e, 0), (0, .055), (0, h)]; n = 3
    for (ya, sgn) in ((y0, 1), (y1, -1)):  # 옆면
        V = [(x, ya, z) for x, z in P0]+[(-x, ya, z) for x, z in P0]; A = [(0, 0, .5)]*3+[(1, 0, .5)]*3; F = [[0, 3, 4, 5, 2, 1]]; b.raw(V, [f if sgn > 0 else f[::-1] for f in F], "wood", "#835c3e", anchors=A)
    for i, (p, q) in enumerate((((e, 0), (0, .055)), ((0, .055), (0, h)))):
        for ax, s in ((0, 1), (1, -1)):
            V = [(s*p[0], y0, p[1]), (s*p[0], y1, p[1]), (s*q[0], y1, q[1]), (s*q[0], y0, q[1])]; b.raw(V, [[0, 1, 2, 3][::-1] if s > 0 else [0, 1, 2, 3]], "wood", "#6d4b34", anchors=[(ax, 0, .5)]*4)
    slat(b, [(y0, h), (y1, h), (0, h+.0005)], color="#8d6647", caps=False); b.raw([(e, y0, 0), (e, y1, 0), (-e, y1, 0), (-e, y0, 0)], [[0, 1, 2, 3]], "wood", "#6d4b34", anchors=[(0, 0, .5)]*2+[(1, 0, .5)]*2)


@P("yard-green", "pavilion", "L", ao=.72)
def _(b, l):
    """팔각 정자: 화강석 기단, 둥근 기둥 여덟, 평난간과 걸터앉는 마루, 기와 여덟모 지붕, 절병통"""
    N = 8; R = 1.75; red, tile = "#7c4a33", "#5b6066"; a = lambda i, h=0.: 2*math.pi*(i+h)/N+math.pi/N; at = lambda r, i, z, h=0.: (r*math.cos(a(i, h)), r*math.sin(a(i, h)), z)
    b.lathe([(2.30, 0), (2.30, .30), (2.26, .34), (0, .34)] if l < 2 else [(2.30, 0), (2.30, .34), (0, .34)], N, mat="granite", color=GRAN, caps="none", start=22.5, smooth=20)
    b.lathe([(1.98, .34), (1.98, .43), (0, .43)], N, mat="wood", color="#8a6446", caps="none", start=22.5, smooth=20)
    if l == 0:  # 마루 널 줄눈
        for k in range(-9, 10): y = k*.19; x = 1.98*math.cos(math.pi/8)-max(0, abs(y)-1.98*math.sin(math.pi/8)*1.0); b.quad((-x+.02, y-.004, .4308), (x-.02, y-.004, .4308), (x-.02, y+.004, .4308), (-x+.02, y+.004, .4308), "dark", "#2f241b")
    for i in range(N):
        x, y, _z = at(R, i, 0); b.lathe([(.115, .43), (.105, .55), (.095, 2.62)] if l < 2 else [(.105, .43), (.095, 2.62)], (14, 8, 5)[l], (x, y, 0), mat="wood", color=red, caps="none", smooth=50)
        if l < 2: b.cyl(.17, .06, (x, y, .40), mat="granite", color=GRAND, n=(12, 7)[l])
        j = i+1; p, q = at(R, i, 0), at(R, j, 0); o = Vector((math.cos(a(i, .5)), math.sin(a(i, .5)), 0)); door = i == 5  # 앞(-Y) 한 칸은 비운다
        for z, h, w in ((2.50, .19, .09),)+(((2.30, .07, .06),) if l < 2 else ()): bar(b, (p[0], p[1], z), (q[0], q[1], z), w, h, "wood", red, caps=False)
        if not door:
            for z, h, w in (((.86, .055, .07), (.52, .05, .05)) if l < 2 else ((.86, .055, .07),)): bar(b, (p[0], p[1], z), (q[0], q[1], z), w, h, "wood", "#6b4632", caps=False)
            s0, s1 = Vector(p)-o*.20, Vector(q)-o*.20; bar(b, (s0.x*.97, s0.y*.97, .80), (s1.x*.97, s1.y*.97, .80), .30, .035, "wood", WOOD, caps=l < 2)
            for k in range(1, (8, 4, 0)[l]): t = k/(8, 4)[l]; m = Vector(p).lerp(Vector(q), t); bar(b, (m.x, m.y, .53), (m.x, m.y, .84), .035, .035, "wood", "#7d5538", up=o, caps=False)
    # 지붕: 가운데가 조금 꺼진 기와 골
    prof = [(2.72, 2.60), (2.10, 2.83), (1.40, 3.17), (.70, 3.60), (.16, 4.02)]; prof = prof if l < 2 else [prof[0], prof[2], prof[4]]
    lift = lambda r, h: .13*(abs(h-.5)*2)**2*max(0, (r-1.2)/1.52)  # 추녀 끝이 들린다
    for i in range(N):
        m = (9, 4, 1)[l]
        for k in range(m):
            for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
                h0, h1 = k/m, (k+1)/m; f = lambda r, h, z, up=0.: (lambda u, v: (u[0]*(1-h)+v[0]*h, u[1]*(1-h)+v[1]*h, z+lift(r, h)+up))(at(r, i, 0), at(r, i+1, 0))
                b.raw([f(r0, h0, z0), f(r0, h1, z0), f(r1, h1, z1), f(r1, h0, z1)], [[0, 1, 2, 3]], "rubber", tile, smooth=30)
                if l == 0 and k:  # 수키와 줄
                    if r1 < .5 and k % 2: continue
                    g = .042; d = (Vector(at(1, i+1, 0))-Vector(at(1, i, 0))).normalized()*g; A, B = Vector(f(r0, h0, z0)), Vector(f(r1, h0, z1)); u = Vector((0, 0, .066))
                    b.raw([(A-d)[:], (A+u)[:], (A+d)[:], (B-d)[:], (B+u)[:], (B+d)[:]], [[1, 0, 3, 4], [2, 1, 4, 5], [0, 1, 2]], "rubber", "#6a7076", smooth=75)
        ridge = [at(r, i, z+lift(r, 0)+.035) for r, z in prof]; b.sweep(rect(-.07, -.05, .07, .06) if l == 2 else [(-.075, -.05), (.075, -.05), (.060, .045), (0, .085), (-.060, .045)], ridge, True, True, "rubber", "#50555a", smooth=30)
        e0, e1 = [Vector(at(2.70, i, 2.585+lift(2.70, 0))), Vector(at(2.70, i+1, 2.585+lift(2.70, 0)))]; mid = (e0+e1)/2; mid.z = 2.585
        b.sweep(rect(-.02, -.055, .02, .045), [e0[:], mid[:], e1[:]] if l < 2 else [e0[:], e1[:]], True, False, "wood", "#5d3b2a")
        b.raw([at(2.66, i, 2.60+lift(2.66, 0)), at(2.66, i+1, 2.60+lift(2.66, 0)), at(.05, i+1, 2.80), at(.05, i, 2.80)], [[3, 2, 1, 0]], "wood", "#8b6a4c")  # 처마 밑 널
        if l < 2:
            for k in range((6, 3)[l]): h = (k+.5)/(6, 3)[l]; u, v = Vector(at(2.60, i, 2.555)).lerp(Vector(at(2.60, i+1, 2.555)), h), Vector(at(1.2, i, 2.69)).lerp(Vector(at(1.2, i+1, 2.69)), h); u.z += lift(2.6, h); bar(b, u[:], v[:], .055, .065, "wood", "#7a5236", caps=l == 0)
    b.lathe([(.19, 4.00), (.17, 4.10), (.10, 4.13), (.145, 4.22), (.13, 4.33), (.05, 4.40), (.075, 4.46), (.035, 4.55), (0, 4.60)] if l < 2 else [(.17, 4.00), (.13, 4.28), (0, 4.60)], (12, 8, 5)[l], mat="rubber", color="#4a4e53", caps="none", smooth=50)
    b.box(1.05, .34, .17, (0, -2.28, 0), mat="granite", color=GRAND, bevel=.012 if l == 0 else 0)  # 디딤돌


# ═════════ yard: 알림 ═════════
Y = UV["yard"]


def frame_xy(b, w, y0, y1, mat, color, c=0., back=True):
    """벽에 붙는 네모 틀: 가로세로로 늘어나고 폭 w 와 모따기 c 는 그대로"""
    K = [(0, 0), (1, 0), (1, 1), (0, 1)]; s = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    def ring(o, y): return [(s[i][0]*o, y, s[i][1]*o) for i in range(4)]
    rings = [ring(0, y1), ring(0, y0+c), ring(c, y0), ring(w-c, y0), ring(w, y0+c), ring(w, y1)] if c else [ring(0, y1), ring(0, y0), ring(w, y0), ring(w, y1)]
    for A, B in zip(rings, rings[1:]):
        for i in range(4): j = (i+1) % 4; b.raw([A[i], A[j], B[j], B[i]], [[0, 1, 2, 3]], mat, color, smooth=15, anchors=[(*K[i], .5), (*K[j], .5), (*K[j], .5), (*K[i], .5)])


def pane_xy(b, o, y, mat, color, x=(0, 1), off=(0, 0)):
    """틀 안쪽을 채우는 판. o 는 틀에서 들어간 거리"""
    b.raw([(o+off[0], y, o), (-o+off[1], y, o), (-o+off[1], y, -o), (o+off[0], y, -o)], [[0, 1, 2, 3]], mat, color, anchors=[(x[0], 0, .5), (x[1], 0, .5), (x[1], 1, .5), (x[0], 1, .5)])


def board_post(b, l, x, ax=None):
    """게시판 기둥과 처마 받침. 앞은 -Y"""
    if ax is not None: b.anchor(ax, 0, .5)
    b.box(.076, .076, 2.30, (x, .035, 0), mat="paint", color=DARK, bevel=.004 if l == 0 else 0, open="-z")
    bar(b, (x, .03, 2.255), (x, -.60, 2.335), .045, .060, "paint", DARK)
    if l < 2: b.box(.17, .17, .010, (x, .035, 0), mat="galv", color="#6e7579"); bar(b, (x, .0, 1.98), (x, -.30, 2.27), .030, .030, "paint", DARK)
    if l == 0: [dome(b, (x+i*.062, .035+j*.062, .010), "+z", .010, .012) for i in (-1, 1) for j in (-1, 1)]


@P("yard", "board-stand", "M", nominal=(2.4, .2, 1), stretch="x")
def _(b, l):
    """지붕 있는 게시판. 폭이 늘어난다. 테 색은 c. 종이는 papers-* 를 따로 붙인다(판 앞면 y -0.03, 높이 1.00~2.12)"""
    for ax, s in ((0, 1), (1, -1)): board_post(b, l, s*.04, ax)
    slat(b, rect(-.028, .96, -.002, 2.16), .078, -.078, "plastic", "#dfe3e2")
    c = "@#ffffff"
    for z in (.925, 2.135): slat(b, rect(-.052, z, .008, z+.050, .005 if l == 0 else 0), .078, -.078, "paint", c)
    if l < 2:
        for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.box(.034, .060, 1.17, (s*.095, -.022, .970), mat="paint", color=c, bevel=.004 if l == 0 else 0, open="-z+z")
    # 지붕: 앞이 들린 얇은 판과 물받이 테
    with b.at((0, -.30, 2.375), (-7.2, 0, 0)):
        slat(b, rect(-.545, 0, .47, .022), -.16, .16, "paint", "#4a5054"); slat(b, rect(-.560, -.030, -.545, .034), -.165, .165, "paint", "#3c4145"); slat(b, rect(.470, -.050, .490, .034), -.165, .165, "paint", "#3c4145")
        if l < 2: [slat(b, rect(y-.02, -.040, y+.02, 0), -.10, .10, "paint", DARK, caps=False) for y in (-.40, .25)]
        slat(b, rect(-.13, -.022, -.08, 0), .25, -.25, "lamp", "#f4f2e6", caps=False)
    if l == 0:
        slat(b, rect(-.0315, 1.545, -.028, 1.549), .10, -.10, "plastic", "#b9bfbf", caps=False)
        for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); [dome(b, (s*.095, -.0525, z), "-y", .005, .002, "stainless", STEEL) for z in (1.05, 1.55, 2.05)]


@P("yard", "board-mid", "XS")
def _(b, l):
    """긴 게시판의 가운데 기둥"""
    board_post(b, l, 0)


@P("yard", "board-wall", "S", nominal=(1.8, .2, 1.2), stretch="xy", ground="wall")
def _(b, l):
    """벽 게시판: 알루미늄 틀과 미닫이 유리 두 짝. 원점은 벽 면 아래 가운데"""
    frame_xy(b, .042, -.060, 0, "alu", "#c4c9cb", .004 if l == 0 else 0); pane_xy(b, .038, -.012, "fabric", "#4d6a5a")
    pane_xy(b, .044, -.040, "clear", "#dfe8e6", (0, .5), (0, .030)); pane_xy(b, .044, -.050, "clear", "#dfe8e6", (.5, 1), (-.030, 0))
    if l < 2:
        for ax, y, o in ((.5, -.054, -.030), (.5, -.044, .030)): ext(b, rect(o-.012, y-.006, o+.012, y+.006), "z", .042, -.042, (ax, 0, .5), (ax, 1, .5), "alu", "#b3b9bb")
    if l == 0: b.anchor(.5, .5); b.cyl(.011, .012, (0, -.060, -.03), (90, 0, 0), "chrome", "#c9ccce", 10, caps="top")


@P("yard", "board-big", "S", nominal=(2.44, .2, 1), stretch="x")
def _(b, l):
    """대자보판: 각목에 합판을 댄 판. 큰 종이는 sheets-* 를 붙인다"""
    slat(b, rect(-.012, .40, .0, 1.98), mat="wood", color="#c2a072")
    for z in (.42, 1.90): slat(b, rect(0, z, .036, z+.060), .02, -.02, "wood", "#a98457")
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.22; b.box(.045, .060, 1.96, (x, .035, .02), mat="wood", color="#a07c50", bevel=.003 if l == 0 else 0)
        bar(b, (x, -.42, .030), (x, .50, .030), .060, .060, "wood", "#96734a"); bar(b, (x+s*.045, .44, .06), (x+s*.045, .05, 1.10), .040, .055, "wood", "#96734a")
        if l < 2: bar(b, (x+s*.045, -.36, .06), (x+s*.045, .02, .38), .040, .055, "wood", "#96734a")
        if l == 0: b.box(.16, .22, .10, (x, .36, .06), mat="concrete", color="#a9a59c", bevel=.01)  # 누름돌


def sheets(b, l, items, curl=.010):
    """벽에 붙은 종이들. items: (그림, 가운데 x, 아래 z, 폭, 높이, 기울기)"""
    r = b.rng
    for k, (key, x, z, w, h, t) in enumerate(items):
        u0, v0, u1, v1 = UV["yard"][key]; y = -.004-.0012*(k % 5)
        with b.at((x, y, z+h/2), (0, t, 0)):
            if l == 0:  # 귀가 조금 말린 세 칸 종이
                nx, nz = 2, 3; V, F, T = [], [], []; cc = [r.uniform(0, curl), r.uniform(0, curl*1.6)]
                for j in range(nz+1):
                    for i in range(nx+1):
                        s, q = i/nx, j/nz; e = (1-q)**3*cc[1]*(1 if i != 1 else .35)+(q**4)*(cc[0] if i == 2 else 0); V.append(((s-.5)*w, -e, (q-.5)*h)); T.append((u0+(u1-u0)*s, v0+(v1-v0)*q))
                for j in range(nz):
                    for i in range(nx): a = j*(nx+1)+i; F.append([a, a+1, a+nx+2, a+nx+1])
                b.raw(V, F, "photo", "#ffffff", smooth=60, uv=[[T[i] for i in f] for f in F])
                [dome(b, (sx*(w/2-.012), -.001, h/2-.012), "-y", .0055, .004, "plastic", ("#c23a2c", "#2f6cb0", "#d9a92f", "#e8e8e4")[k % 4], 6) for sx in (-1, 1)]
            else: b.quad((-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2), "photo", "#ffffff", (u0, v0, u1, v1))


PAPERS = [[("p0", -.34, .60, .297, .42, 1.2), ("p5", .02, .55, .36, .509, -.8), ("p13", .37, .62, .297, .42, .4), ("p3", -.36, .10, .297, .42, -1.6), ("p8", -.02, .08, .297, .42, .7), ("p1", .33, .12, .297, .42, 1.8)],
          [("p12", -.28, .42, .42, .594, .5), ("p4", .16, .60, .297, .42, -1.4), ("p9", .43, .64, .21, .297, 2.2), ("p2", .28, .08, .33, .466, .6), ("p7", -.36, .06, .21, .297, -2.4), ("p10", -.08, .05, .21, .297, 1.0)],
          [("p6", -.33, .52, .33, .466, -.6), ("p14", .10, .44, .42, .594, .9), ("p11", .43, .60, .21, .297, -1.8), ("p0", -.38, .10, .25, .353, 1.5), ("p9", -.06, .06, .25, .353, -.9), ("p5", .30, .05, .25, .353, .4)],
          [("p15", -.32, .50, .36, .509, .9), ("p3", .04, .56, .297, .42, -1.1), ("p7", .38, .58, .25, .353, 1.6), ("p8", -.30, .06, .25, .353, -1.9), ("p12", .10, .06, .297, .42, .5)]]
for _i, _it in enumerate(PAPERS):
    P("yard", f"papers-{_i}", "XS", ground="wall", cast=False, far=150)(lambda b, l, it=_it: sheets(b, l, it))
P("yard", "sheets-0", "XS", ground="wall", cast=False, far=200)(lambda b, l: sheets(b, l, [("big0", -.42, .06, .788, 1.091, .5), ("big2", .42, .04, .788, 1.091, -.7)], .02))
P("yard", "sheets-1", "XS", ground="wall", cast=False, far=200)(lambda b, l: sheets(b, l, [("big1", -.42, .05, .788, 1.091, -.6), ("big3", .42, .07, .788, 1.091, .8)], .02))


@P("yard", "sign-bldg", "S")
def _(b, l):
    """파란 건물 안내판: 갈색 두 기둥과 파란 판(규장각 사진의 모양). 이름은 게임 쪽에서 얹는다. 판 1.30 x 0.76, 가운데 높이 1.42"""
    post = "#8a6a3e"
    for x in (-.70, .70):
        b.box(.080, .080, 1.86, (x, 0, 0), mat="paint", color=post, bevel=.006 if l < 2 else 0, open="-z")
        if l == 0: b.box(.16, .16, .010, (x, 0, 0), mat="galv", color="#6e7579"); [dome(b, (x+i*.058, j*.058, .010), "+z", .009, .010) for i in (-1, 1) for j in (-1, 1)]; [b.box(.020, .040, .05, (x-math.copysign(.048, x), -.008, z), mat="stainless", color=STEEL) for z in (1.12, 1.68)]
    u0, v0, u1, v1 = Y["sign"]; b.box(1.30, .040, .76, (0, 0, 1.04), mat="paint", color="#1d5290", bevel=.004 if l == 0 else 0, open="-y" if l else "")
    b.quad((-.645, -.0205, 1.045), (.645, -.0205, 1.045), (.645, -.0205, 1.795), (-.645, -.0205, 1.795), "sign", "#ffffff", (u0, v0, u1, v1))


@P("yard", "sign-map", "M")
def _(b, l):
    """종합 안내도: 폭 2.4 판, 스테인리스 기둥, 얇은 처마와 등"""
    n = (16, 10, 6)[l]
    for x in (-1.27, 1.27):
        b.cyl(.057, 2.16, (x, 0, 0), mat="stainless", color=STEEL, n=n, caps="top")
        if l < 2: b.cyl(.10, .012, (x, 0, 0), mat="stainless", color=STEELD, n=n); [b.box(.075, .040, .05, (x-math.copysign(.060, x), 0, z), mat="stainless", color=STEELD) for z in (.75, 1.90)]
    b.box(2.40, .070, 1.56, (0, 0, .62), mat="paint", color="#3a4147", bevel=.006 if l == 0 else 0)
    b.quad((-1.14, -.0355, .675), (1.14, -.0355, .675), (1.14, -.0355, 2.130), (-1.14, -.0355, 2.130), "sign", "#ffffff", Y["map"])
    if l < 2: [b.quad(*[(x*s, y*s, z) for x, z in q], "paint", "#4a5258") for s, y in ((-1, -.036),) for q in ([(-1.14, .675), (1.14, .675), (1.14, 2.13), (-1.14, 2.13)],)]
    with b.at((0, -.10, 2.215), (-5, 0, 0)): b.box(2.86, .62, .026, mat="paint", color="#4a5054", bevel=.004 if l == 0 else 0); b.box(2.0, .040, .016, (0, -.19, -.016), mat="lamp", color="#f4f2e6", open="+z")
    if l == 0: [bar(b, (x, 0, 2.05), (x, -.30, 2.215), .024, .024, "stainless", STEELD) for x in (-1.27, 1.27)]


@P("yard", "sign-aboard", "S")
def _(b, l):
    """접이식 입간판: 나무 틀과 칠판 두 장"""
    for s, key in ((1, "menu0"), (-1, "menu1")):
        with b.at((0, 0, 0), (0, 0, 0 if s > 0 else 180)):
            with b.at((0, -.265, 0), (-14, 0, 0)):
                for x in (-.29, .29): b.box(.042, .024, 1.06, (x, 0, 0), mat="wood", color="#7d5a3a", bevel=.003 if l == 0 else 0)
                for z, h in ((.17, .042), (1.016, .044)): b.box(.54, .022, h, (0, 0, z), mat="wood", color="#7d5a3a")
                b.box(.54, .008, .806, (0, .004, .211), mat="wood", color="#4a3a2a", open="-y" if l else ""); b.card(.538, .802, (0, -.0045, .213), mat="photo", uv=Y[key])
    if l < 2: [b.box(.030, .060, .012, (x, 0, 1.022), mat="galv", color=STEELD) for x in (-.2, .2)]
    if l == 0: [rod(b, (x, -.165, .42), (x, .165, .42), .0030, 4, "galv", STEELD) for x in (-.29, .29)]


# ═════════ yard: 버리는 곳 ═════════
@P("yard", "bin-steel", "S")
def _(b, l):
    """재떨이 겸용 스테인리스 휴지통: 지름 0.30, 높이 0.76, 옆 투입구"""
    n = (30, 18, 9)[l]; R, H = .150, .76
    b.lathe([(R-.006, 0), (R-.006, .022), (R, .026), (R, H-.045)] if l < 2 else [(R, 0), (R, H-.045)], n, mat="stainless", color=STEEL, caps="none", smooth=30, start=-10 if l == 2 else 0)
    if l == 0: b.lathe([(R+.0004, .055), (R+.0024, .058), (R+.0024, .066), (R+.0004, .069)], n, mat="stainless", color=STEELD, caps="none")
    b.lathe([(R, H-.045), (R+.007, H-.036), (R+.007, H-.008), (R+.001, H), (R-.010, H-.003), (R-.014, H-.030), (0, H-.034)] if l < 2 else [(R+.006, H-.045), (R+.006, H), (0, H-.01)], n, mat="stainless", color="#d0d3d5", caps="none", smooth=40)
    b.lathe([(R-.016, H-.0265), (0, H-.0225)], n, mat="soil", color="#a59c8a", caps="none")
    # 투입구: 앞쪽 곡면에 붙인 검은 구멍과 테
    w, z0, z1 = (42, 50, 20)[l], .505, .625; m = (7, 5, 1)[l]; P_ = lambda a, z, r: (r*math.sin(math.radians(a)), -r*math.cos(math.radians(a)), z)
    for i in range(m):
        a0, a1 = -w+2*w*i/m, -w+2*w*(i+1)/m; b.quad(P_(a0, z0, R+.0012), P_(a1, z0, R+.0012), P_(a1, z1, R+.0012), P_(a0, z1, R+.0012), "dark", "#0c0d0e")
        if l < 2: [b.raw([P_(a0, z, R+.001), P_(a1, z, R+.001), P_(a1, z, R+.007), P_(a0, z, R+.007), P_(a0, z+.008, R+.007), P_(a1, z+.008, R+.007), P_(a1, z+.008, R+.001), P_(a0, z+.008, R+.001)], [[3, 2, 5, 4], [0, 1, 2, 3], [4, 5, 6, 7]], "stainless", STEELD) for z in (z0-.008, z1)]
    if l == 0:  # 문 이음새와 잠금
        for a in (-62, 62): b.quad(P_(a-.35, .08, R+.0008), P_(a+.35, .08, R+.0008), P_(a+.35, H-.07, R+.0008), P_(a-.35, H-.07, R+.0008), "dark", "#4a4e51")
        x, y, z = P_(50, .40, R); b.cyl(.009, .006, (x, y, z), (90, 0, 50), "chrome", "#c9ccce", 10, caps="top")


@P("yard", "bin-park", "S")
def _(b, l):
    """세로 살 휴지통: 지름 0.46, 높이 0.84, 안통과 비닐"""
    n = (22, 14, 8)[l]; R = .230
    b.lathe([(R-.014, .06), (R-.014, .78)], n, mat="plastic", color="#4a5054", caps="bottom")
    k = (26, 16, 0)[l]
    for i in range(k):
        a = 360*i/k; h = (.020, .028)[l]
        with b.at((0, 0, 0), (0, 0, a)): b.raw([(-h, -R+.004, .07), (-h, -R, .07), (h, -R, .07), (h, -R+.004, .07), (-h, -R+.004, .80), (-h, -R, .80), (h, -R, .80), (h, -R+.004, .80)], [[1, 2, 6, 5], [0, 1, 5, 4], [2, 3, 7, 6]], "stainless", STEEL)
    if l == 2: b.lathe([(R, .07), (R, .80)], n, mat="galv", color="#8f9598", caps="none")
    for z, h in ((.055, .040), (.780, .046)): b.lathe([(R+.002, z), (R+.007, z+.004), (R+.007, z+h-.004), (R+.002, z+h)] if l == 0 else [(R+.005, z), (R+.005, z+h)], n, mat="stainless", color=STEEL, caps="none", smooth=40)
    b.lathe([(R+.004, .822), (R-.004, .840), (R-.030, .842), (R-.036, .80), (R-.05, .62)] if l < 2 else [(R, .826), (R-.036, .84), (R-.05, .64)], n, mat="plastic", color="#d9dcda", caps="none", smooth=60)  # 접어 넘긴 비닐
    b.lathe([(R-.05, .64), (0, .62)], n, mat="dark", color="#1b1c1d", caps="none")
    if l < 2: b.cyl(.15, .062, (0, 0, 0), mat="galv", color="#5f676b", n=n, caps="none")


def sort_cell(b, l, key, hole):
    """분리수거함 한 칸: 폭 0.50 깊이 0.52 높이 1.16. 옆으로 이어 붙인다(간격 0.50)"""
    c = {"gen": "#596166", "can": "#b9801c", "pla": "#2b66a2", "pap": "#3a7f4f"}[key]; W = .496; bv = .004 if l == 0 else 0
    S = [(-.26, .07), (-.26, .80), (-.205, 1.10), (-.185, 1.16), (.26, 1.16), (.26, .07)]  # 옆에서 본 몸통 (y,z)
    ext(b, S, "x", -W/2, W/2, mat="stainless", color="#bcc1c3", smooth=10)
    d = Vector((0, .055, .30)).normalized(); nrm = Vector((0, -d.z, d.y)); base = Vector((0, -.26, .80)); sl = lambda x, t, o=0.: (base+Vector((x, 0, 0))+d*t+nrm*o)[:]  # 비스듬한 얼굴
    L = .305; b.quad(sl(-.234, .012, .0015), sl(.234, .012, .0015), sl(.234, L-.012, .0015), sl(-.234, L-.012, .0015), "paint", c)
    m = (16, 10, 6)[l]
    if hole == "slot": pts = [(-.165, .150), (.165, .150), (.165, .195), (-.165, .195)]
    elif hole == "flap": pts = [(-.150, .100), (.150, .100), (.150, .235), (-.150, .235)]
    else: pts = [(.080*math.cos(2*math.pi*i/m), .160+.080*math.sin(2*math.pi*i/m)) for i in range(m)]
    b.raw([sl(x, t, .0025) for x, t in pts], [list(range(len(pts)))], "dark" if hole != "flap" else "stainless", "#0c0d0e" if hole != "flap" else "#a9aeb1")
    if l < 2:  # 구멍 테
        cx = sum(p[0] for p in pts)/len(pts); ct = sum(p[1] for p in pts)/len(pts); g = 1.0; o = [((x-cx)*(1+.014/max(.05, abs(x-cx)+abs(t-ct)))+cx, (t-ct)*(1+.014/max(.04, abs(x-cx)*.4+abs(t-ct)))+ct) for x, t in pts]; k = len(pts)
        b.raw([sl(x, t, .0020) for x, t in o]+[sl(x, t, .009) for x, t in pts], [[i, (i+1) % k, k+(i+1) % k, k+i] for i in range(k)], "stainless", "#d3d6d8", smooth=50)
        if hole == "flap": b.box(.12, .010, .016, sl(0, .125, .006), (10, 0, 0), "stainless", STEELD)
    u0, v0, u1, v1 = Y["sort-"+key]; b.quad((-.20, -.2615, .60), (.20, -.2615, .60), (.20, -.2615, .78), (-.20, -.2615, .78), "sign", "#ffffff", (u0, v0, u1, v1))
    if l < 2:  # 앞문, 손잡이, 발
        for q in (((-.222, .115), (.222, .121)), ((-.222, .579), (.222, .585)), ((-.225, .115), (-.219, .585)), ((.219, .115), (.225, .585))): (x0, z0), (x1, z1) = q; b.quad((x0, -.2608, z0), (x1, -.2608, z0), (x1, -.2608, z1), (x0, -.2608, z1), "dark", "#4c5154")
        b.box(.020, .016, .085, (.185, -.268, .33), mat="stainless", color=STEELD, bevel=.003 if l == 0 else 0)
        for x in (-.215, .215): [b.box(.045, .045, .072, (x, y, 0), mat="galv", color="#5f676b", open="+z") for y in (-.215, .215)]
        b.box(W+.003, .02, .012, (0, -.262, 1.156-.36), mat="stainless", color="#d3d6d8")
    else: b.box(.46, .44, .072, (0, 0, 0), mat="dark", color="#2f3437", open="+z-z")
    if l == 0: b.cyl(.007, .004, (.185, -.260, .45), (90, 0, 0), "chrome", "#c9ccce", 8, caps="top"); b.box(W+.012, .47, .008, (0, .035, 1.158), mat="stainless", color="#c9cdcf", bevel=.002)


for _k, _h in (("gen", "flap"), ("can", "round"), ("pla", "round"), ("pap", "slot")):
    P("yard", "sort-"+_k, "S")(lambda b, l, k=_k, h=_h: sort_cell(b, l, k, h))


@P("yard", "ash-pole", "XS")
def _(b, l):
    """기둥 재떨이: 높이 0.95 스테인리스"""
    n = (16, 10, 6)[l]
    b.lathe([(.150, 0), (.150, .008), (.050, .020), (.040, .030)] if l < 2 else [(.150, 0), (.04, .025)], n, mat="stainless", color=STEELD, caps="none", smooth=30)
    b.lathe([(.040, .028), (.040, .74), (.052, .76), (.052, .93), (.046, .95), (0, .952)] if l < 2 else [(.040, .028), (.05, .76), (.05, .95), (0, .952)], n, mat="stainless", color=STEEL, caps="none", smooth=30)
    if l < 2: [b.box(.030, .006, .010, (0, -.0505, z), mat="dark", color="#0c0d0e") for z in (.86, .885)]


@P("yard", "bin-wheel", "S")
def _(b, l):
    """120리터 바퀴 수거통. 몸통 색은 c"""
    c = "@#ffffff"; r = lambda w, d, y, z, k=.02: [(x, yy+y, z) for x, yy in (rect(-w/2, -d/2, w/2, d/2, k) if l < 2 else rect(-w/2, -d/2, w/2, d/2))]
    loft(b, [r(.38, .40, .02, .045), r(.385, .41, .02, .10), r(.47, .515, 0, .84), r(.485, .535, 0, .855), r(.485, .535, 0, .885)] if l < 2 else [r(.38, .40, .02, .045), r(.48, .53, 0, .885)], "plastic", c, smooth=20)
    if l < 2: [b.box(.012, .010, .56, (x, -.2265+.006, .20), (-4.2, 0, 0), "plastic", c) for x in (-.14, .14)]
    loft(b, [r(.490, .560, -.005, .886), r(.492, .562, -.005, .905), r(.42, .47, .01, .945)] if l < 2 else [r(.49, .56, -.005, .886), r(.44, .50, 0, .94)], "plastic", c, smooth=20)
    b.tube([(-.21, .315, .895), (.21, .315, .895)] if l == 2 else spline([(-.20, .27, .90), (-.205, .325, .915), (0, .330, .915), (.205, .325, .915), (.20, .27, .90)], 2), .014, (7, 5, 4)[l], "plastic", c)
    for x in (-.215, .215): b.cyl(.100, .048, (x-.024, .215, .100), (0, 90, 0), "rubber", RUB, (18, 11, 7)[l]); l < 2 and b.cyl(.055, .054, (x-.027, .215, .100), (0, 90, 0), "plastic", "#5c6367", (10, 7)[l])
    if l == 0: b.tube([(-.215, .215, .100), (.215, .215, .100)], .010, 6, "galv", STEELD, caps=False)
    b.card(.20, .15, (0, -.2415, .56), (-4.2, 0, 0), "sign", Y["food"])


# ═════════ yard-green: 식재 용기와 식물 ═════════
G = UV["yard-green"]


@P("yard-green", "planter-wood", "S", nominal=(.66, .2, 1), stretch="x")
def _(b, l):
    """사각 목재 화분(규장각 앞 모양): 가로 널 다섯 단, 네 귀 기둥, 깊이 0.66 높이 0.62. 폭은 늘어난다. 흙 높이 0.55"""
    c = .004 if l == 0 else 0; D, H = .33, .62; col = ("#a5714a", "#97653f", "#a97a52", "#8f5f3b", "#a06c46")
    rows = [(.045+i*.115, .109) for i in range(5)] if l < 2 else [(.045, .569)]
    for i, (z, h) in enumerate(rows):
        for sy in (-1, 1): y = sy*D; slat(b, rect(min(y, y-sy*.024), z, max(y, y-sy*.024), z+h, c), .0, -.0, "wood", col[(i+(sy > 0)) % 5], caps=True)
        for ax, s in ((0, 1), (1, -1)):
            b.anchor(ax, 0, .5); x = s*.012; b.box(.024, 2*D-.050, h, (x, 0, z), mat="wood", color=col[(i+2+ax) % 5], bevel=c, open="" if l == 0 else ("+x" if s > 0 else "-x")+"+y-y")
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5)
        if l < 2: [b.box(.05, .05, .60, (s*.050, sy*(D-.050), 0), mat="wood", color="#7a5234") for sy in (-1, 1)]
        if l == 0: [dome(b, (s*.045, sy*(D+.0002), z+.055), "-y" if sy < 0 else "+y", .0055, .003, "stainless", "#b4b7b8") for sy in (-1, 1) for z, _h in rows]
    for sy in (-1, 1): slat(b, rect(min(sy*D, sy*(D-.075)), H-.002, max(sy*D, sy*(D-.075)), H+.022, c), .0, -.0, "wood", "#8b5c39")
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.box(.075, 2*D-.152, .024, (s*.0375, 0, H-.002), mat="wood", color="#8b5c39", bevel=c)
    slat(b, [(-D+.03, .55), (D-.03, .55), (0, .556)], .03, -.03, "soil", "#4d3b2b", caps=False)
    if l < 2:  # 흙 위로 보이는 안쪽 벽
        for sy in (-1, 1): y = sy*(D-.0245); b.raw([(.02, y, .54), (.02, y, H), (-.02, y, H), (-.02, y, .54)], [[0, 1, 2, 3][::-sy]], "wood", "#5e4029", anchors=[(0, 0, .5)]*2+[(1, 0, .5)]*2)


@P("yard-green", "planter-conc", "S", nominal=(1.2, .2, 1), stretch="x")
def _(b, l):
    """콘크리트 화분: 턱이 있는 긴 통. 깊이 0.50 높이 0.46, 흙 높이 0.40"""
    c = .010 if l < 2 else 0; out = [(-.215, .03), (.215, .03), (.235, .36), (.25, .37), (.25, .46-c), (.25-c, .46), (.20, .46), (.195, .39), (-.195, .39), (-.20, .46), (-.25+c, .46), (-.25, .46-c), (-.25, .37), (-.235, .36)]
    if l == 2: out = [(-.22, .0), (.22, .0), (.25, .46), (.20, .46), (.195, .39), (-.195, .39), (-.20, .46), (-.25, .46)]
    slat(b, out, .0, -.0, "concrete", CONC)
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); ext(b, [(-.195, .39), (.195, .39), (.200, .46), (-.200, .46)], "x", 0, s*.055, mat="concrete", color=CONC)
    if l < 2: [(b.anchor(ax, 0, .5), b.box(.16, .40, .035, (s*.22, 0, 0), mat="concrete", color="#8d8a82", open="+z")) for ax, s in ((0, 1), (1, -1))]
    slat(b, [(-.196, .400), (.196, .400), (0, .405)], .05, -.05, "soil", "#4d3b2b", caps=False)


@P("yard-green", "planter-round", "S")
def _(b, l):
    """둥근 화분: 지름 0.90 높이 0.52, 인조석. 색은 c. 흙 높이 0.45"""
    n = (30, 18, 10)[l]
    b.lathe([(.27, 0), (.30, .015), (.40, .20), (.435, .38), (.45, .44), (.455, .50), (.445, .518), (.415, .52), (.400, .505), (.395, .44)] if l < 2 else [(.27, 0), (.42, .25), (.455, .51), (.40, .51), (.395, .44)], n, mat="granite", color="@#d2cdc3", caps="none", smooth=50)
    b.lathe([(.397, .45), (0, .465)], n, mat="soil", color="#4d3b2b", caps="none")


@P("yard-green", "planter-mobile", "S", nominal=(1.2, .2, 1), stretch="x")
def _(b, l):
    """바퀴 달린 이동식 화단: 철판 통, 각관 테, 바퀴 넷. 색은 c. 깊이 0.42 높이 0.60, 흙 높이 0.54"""
    c = .004 if l == 0 else 0; col = "@#ffffff"
    slat(b, rect(-.20, .13, .20, .58), .012, -.012, "paint", col, caps=True) if l == 2 else slat(b, [(-.20, .13), (.20, .13), (.20, .58), (.185, .58), (.185, .53), (-.185, .53), (-.185, .58), (-.20, .58)], .012, -.012, "paint", col)
    for sy in (-1, 1): [slat(b, rect(min(sy*.215, sy*.185), z, max(sy*.215, sy*.185), z+h, c), 0, 0, "paint", "#3a3f42") for z, h in (((.105, .035), (.575, .025)) if l < 2 else ((.105, .035), (.575, .025)))]
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); [b.box(.030, .030, .49, (s*.015, sy*.200, .105), mat="paint", color="#3a3f42", bevel=c) for sy in (-1, 1)]; b.box(.030, .37, .025, (s*.015, 0, .575), mat="paint", color="#3a3f42")
        for sy in (-1, 1):
            x, y = s*.10, sy*.155; b.cyl(.045, .026, (x, y-.013, .045), (-90, 0, 0), "rubber", RUB, (14, 9, 6)[l])
            if l < 2: b.box(.050, .044, .010, (x, y, .096), mat="galv", color="#8d9396"); [b.box(.036, .003, .066, (x, y+q*.018, .035), mat="galv", color="#8d9396") for q in (-1, 1)]
    slat(b, [(-.186, .540), (.186, .540), (0, .548)], .02, -.02, "soil", "#4d3b2b", caps=False)


def cards(b, items, key, color="#ffffff", bend=.0):
    """잎 카드. items: (자리, 위를 보는 정도까지 넣은 법선, 크기, 돌림). 두 면"""
    u0, v0, u1, v1 = G[key]
    for at, nrm, sz, tw in items:
        n = Vector(nrm).normalized(); up = Vector((0, 0, 1))-n*n.z
        if up.length < .05: up = Vector((0, 1, 0))
        up.normalize(); rt = up.cross(n).normalized(); up2 = up*math.cos(tw)+rt*math.sin(tw); rt2 = rt*math.cos(tw)-up*math.sin(tw); o = Vector(at); q = [(o+rt2*sz*x+up2*sz*y)[:] for x, y in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))]; T = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        b.raw(q, [[0, 1, 2, 3]], "leaf", color, smooth=0, uv=[T]); b.raw(q, [[3, 2, 1, 0]], "leaf", color, smooth=0, uv=[T[::-1]])


def leafy(b, rings, n, color="#ffffff"):
    """잎 그림을 입힌 속 부피. rings: (반지름 x, 반지름 y, 높이)"""
    u0, v0, u1, v1 = G["top"]; V, F, T = [], [], []
    for j, (rx, ry, z) in enumerate(rings):
        for i in range(n): a = 2*math.pi*i/n; k = 1+.05*math.sin(a*3+j*2); V.append((rx*k*math.cos(a), ry*k*math.sin(a), z))
    for j in range(len(rings)-1):
        for i in range(n):
            q = [j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i]; s0, s1 = (i % 4)/4, (i % 4+1)/4; t0, t1 = j/(len(rings)-1)*.6, (j+1)/(len(rings)-1)*.6; F.append(q); T.append([(u0+(u1-u0)*s, v0+(v1-v0)*t) for s, t in ((s0, t0), (s1, t0), (s1, t1), (s0, t1))])
    o = (len(rings)-1)*n; rx, ry, z = rings[-1]; F.append([o+i for i in range(n)]); T.append([(u0+(u1-u0)*(.5+.45*math.cos(2*math.pi*i/n)), v0+(v1-v0)*(.5+.45*math.sin(2*math.pi*i/n))) for i in range(n)])
    b.raw(V, F, "leaf", color, smooth=70, uv=T)


@P("yard-green", "plant-ball", "S", ground=False, ao=.7, far=220)
def _(b, l):
    """둥글게 다듬은 상록 관목(회양목). 지름 0.62 높이 0.56"""
    r = b.rng; n = (10, 8, 6)[l]; leafy(b, [(.20, .20, 0), (.265, .265, .14), (.255, .255, .32), (.17, .17, .46)] if l < 2 else [(.24, .24, 0), (.27, .27, .26), (.16, .16, .47)], n, "#b9c4a8")
    k = (22, 12, 5)[l]; it = []
    for i in range(k): a = i*2.4+r.uniform(-.3, .3); u = math.acos(1-(i+.5)/k*1.15); d = Vector((math.cos(a)*math.sin(u), math.sin(a)*math.sin(u), math.cos(u))); it.append(((d.x*.235, d.y*.235, .24+d.z*.225), (d.x, d.y, d.z+.25), r.uniform(.20, .27)*(1, 1.15, 1.6)[l], r.uniform(-.8, .8)))
    cards(b, it, "box")


@P("yard-green", "plant-bloom", "S", ground=False, ao=.6, far=220)
def _(b, l):
    """꽃 한 무더기 0.56 x 0.50 높이 0.26. 꽃 색은 c"""
    r = b.rng; leafy(b, [(.25, .22, 0), (.27, .24, .07), (.20, .17, .13)] if l < 2 else [(.26, .23, 0), (.20, .17, .13)], (8, 7, 6)[l], "#b7bda0"); g, f = [], []
    for i in range((10, 6, 2)[l]): a = i*2.4; q = .24*math.sqrt((i+.5)/(10, 6, 2)[l]); g.append(((math.cos(a)*q, math.sin(a)*q*.88, .12), (math.cos(a), math.sin(a), .75), r.uniform(.17, .23)*(1, 1.2, 1.7)[l], r.uniform(-1, 1)))
    for i in range((12, 7, 3)[l]): a = i*2.4+1.1; q = .23*math.sqrt((i+.3)/(12, 7, 3)[l]); f.append(((math.cos(a)*q, math.sin(a)*q*.88, .175+r.uniform(-.015, .03)), (math.cos(a)*.75, math.sin(a)*.75, 1.05), r.uniform(.20, .26)*(1, 1.2, 1.55)[l], r.uniform(-3, 3)))
    cards(b, g, "broad"); cards(b, f, "mum" if l < 2 else "bloom", "@#ffffff")


@P("yard-green", "plant-grass", "XS", ground=False, ao=.6, far=200)
def _(b, l):
    """맥문동 포기. 지름 0.5 높이 0.34"""
    r = b.rng; k = (9, 6, 3)[l]; cards(b, [((math.cos(i*2.4)*.075*(i > 0), math.sin(i*2.4)*.075*(i > 0), .155), (math.cos(i*math.pi/k), math.sin(i*math.pi/k), .12), r.uniform(.36, .42), 0) for i in range(k)], "blade")


# ── 나무 보호 ──
@P("yard-green", "stake-tri", "S", ao=.8)
def _(b, l):
    """삼각 지주: 지름 65mm 통나무 셋을 1.35m 에서 묶는다. 가운데는 나무 줄기 자리"""
    n = (9, 6, 4)[l]
    for k in range(3):
        a = math.radians(90+k*120); u = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-u.y, u.x, 0)); p, q = u*.80+Vector((0, 0, -.08)), u*.115+t*.03+Vector((0, 0, 1.40)); e = q+(q-p)*.13
        b.tube([p[:], (p.lerp(q, .5))[:], e[:]], .0325, n, "wood", ("#a98d68", "#9c7f5b", "#b0946f")[k], smooth=60)
        if l == 0: g = p.lerp(q, .97); b.tube([(g-(q-p).normalized()*.05)[:], (g+(q-p).normalized()*.05)[:]], .037, 9, "fabric", "#8f7c5a", caps=False)
    m = (14, 9, 6)[l]
    for z in ((1.325, 1.355, 1.385) if l == 0 else (1.355,)): b.lathe([(.150, z-(.016, .045, .045)[l]), (.156, z), (.150, z+(.016, .045, .045)[l])], m, mat="fabric", color="#4c4a44" if l else "#5a574f", caps="none", smooth=60)


@P("yard-green", "stake-quad", "S", ao=.8)
def _(b, l):
    """사각 지주: 말뚝 넷과 가로대. 0.62 x 0.62 높이 1.30"""
    n = (9, 6, 4)[l]; w = .31
    for x, y in ((-w, -w), (w, -w), (w, w), (-w, w)): b.tube([(x, y, -.05), (x, y, .6), (x, y, 1.30)] if l == 0 else [(x, y, 0), (x, y, 1.30)], .034, n, "wood", "#a58964", smooth=60)
    for z, k in ((1.16, 1), (1.10, 0)) if l < 2 else ((1.12, 1),):
        for s in (-1, 1): e = .42; o = s*(w-.066 if l < 2 else w); b.tube([(-e, o, z), (e, o, z)] if k else [(o, -e, z), (o, e, z)], .030, n, "wood", "#9a7d58", smooth=60)
    if l == 2: [b.tube([(o, -.4, 1.12), (o, .4, 1.12)], .030, n, "wood", "#9a7d58") for o in (-w, w)]
    if l == 0:
        for x, y in ((-w, -w), (w, -w), (w, w), (-w, w)): b.lathe([(.040, 1.085), (.041, 1.18)], 9, (x, y, 0), mat="fabric", color="#8f7c5a", caps="none")
        b.lathe([(.150, 1.09), (.156, 1.13), (.150, 1.17)], 14, mat="fabric", color="#5a574f", caps="none", smooth=60)


@P("yard-green", "grate-tree", "M", cast=False)
def _(b, l):
    """주철 수목 보호판 1.2 x 1.2, 네 쪽, 가운데 구멍 지름 0.46. 윗면 0.016"""
    T, W = .016, .60; ir = "#4a4541"
    b.quad((-W, -W, .004), (W, -W, .004), (W, W, .004), (-W, W, .004), "dark", "#15120f"); b.lathe([(.235, .006), (0, .012)], (16, 10, 8)[l], mat="soil", color="#54402f", caps="none")
    b.lathe([((W+.012)*2**.5, .0), (W*2**.5, T)], 4, mat="concrete", color="#8f8b83", caps="none", start=45, smooth=10)
    def sq(r0, r1, z=T):
        for k in range(4):
            with b.at((0, 0, 0), (0, 0, 90*k)):
                b.quad((-r1, -r1, z), (r1, -r1, z), (r0, -r0, z), (-r0, -r0, z), "iron", ir)
                if l == 0: b.quad((r0, -r0, z), (r0, -r0, .004), (-r0, -r0, .004), (-r0, -r0, z), "iron", "#3a3633")
    if l < 2:
        edge = [.30, .345, .395, .445, .495, .545]; sq(.560, W); [sq(r-.0165, r+.0165) for r in edge]
        m = 8 if l == 0 else 4
        for k in range(m):  # 방사 살과 네 쪽 이음
            a = 360*k/m
            with b.at((0, 0, 0), (0, 0, a)): L = .58/max(abs(math.cos(math.radians(a))), abs(math.sin(math.radians(a)))); b.quad((.24, -.014, T+.0004), (L, -.014, T+.0004), (L, .014, T+.0004), (.24, .014, T+.0004), "iron", ir)
        if l == 0:
            for k in range(4):
                with b.at((0, 0, 0), (0, 0, 90*k)): b.quad((.24, -.0015, T+.0009), (.60, -.0015, T+.0009), (.60, .0015, T+.0009), (.24, .0015, T+.0009), "dark", "#0e0c0b")
    else: sq(.30, W)
    # 둥근 구멍 테: 네모(0.30)와 원(0.23) 사이
    n = (24, 16, 8)[l]; q = .287 if l < 2 else .30
    for i in range(n):
        a0, a1 = 2*math.pi*i/n, 2*math.pi*(i+1)/n; f = lambda a: (lambda c, s_: (q*c/max(abs(c), abs(s_)), q*s_/max(abs(c), abs(s_)), T))(math.cos(a), math.sin(a)); g = lambda a, z=T: (.23*math.cos(a), .23*math.sin(a), z)
        b.quad(g(a0), f(a0), f(a1), g(a1), "iron", ir)
        if l < 2: b.quad(g(a0, .004), g(a0), g(a1), g(a1, .004), "iron", "#3a3633")


@P("yard-green", "guard-tree", "S")
def _(b, l):
    """수목 보호대: 세로 살 둥근 철책 지름 0.56 높이 1.45, 두 쪽을 볼트로 조인다"""
    n = (16, 12, 8)[l]; R = .28; c = "#33413a"; w = (.0065, .008, .013)[l]; m = (20, 14, 8)[l]
    for i in range(n):
        a = 360*i/n; t = [(0, -R, 0), (0, -R, 1.30), (0, -R-.045, 1.43)] if l < 2 else [(0, -R, 0), (0, -R-.02, 1.43)]
        with b.at((0, 0, 0), (0, 0, a)): b.sweep(rect(-w, -w, w, w), t, True, False, "paint", c)
    for z in (.10, .74, 1.29): b.lathe([(R+.008, z), (R+.012, z), (R+.012, z+.032), (R+.008, z+.032), (R+.008, z)] if l == 0 else [(R+.012, z), (R+.012, z+.032)], m, mat="paint", color=c, caps="none", smooth=40); l and b.lathe([(R+.008, z+.032), (R+.008, z)], m, mat="paint", color=c, caps="none", smooth=40)
    if l == 0: [[b.box(.030, .012, .028, (s*(R+.026), y, z+.002), mat="paint", color=c) for y in (-.012, .012)] and dome(b, (s*(R+.028), -.018, z+.016), "-y", .006, .005) for s in (-1, 1) for z in (.10, .74, 1.29)]


# ── 깃대와 돌, 물 ──
@P("yard-green", "flagpole", "S")
def _(b, l):
    """국기 게양대: 높이 8.6 알루미늄 테이퍼 봉, 화강석 받침 두 단, 줄과 걸이"""
    n = (16, 10, 6)[l]
    b.box(1.10, 1.10, .22, mat="granite", color=GRAN, bevel=(.012, .012, 0)[l]); b.box(.72, .72, .24, (0, 0, .22), mat="granite", color="#c4c0b7", bevel=(.010, .010, 0)[l])
    b.lathe([(.12, .46), (.12, .475), (.062, .49), (.058, .56), (.057, 1.6), (.050, 4.2), (.036, 8.45), (.030, 8.52)] if l < 2 else [(.057, .46), (.036, 8.5)], n, mat="alu", color="#cfd3d5", caps="none", smooth=40)
    b.lathe([(.022, 8.50), (.022, 8.53), (.055, 8.56), (.070, 8.62), (.055, 8.68), (0, 8.70)] if l < 2 else [(.03, 8.5), (.07, 8.62), (0, 8.7)], (14, 8, 5)[l], mat="copper", color="#c9a441", caps="none", smooth=60)
    if l < 2: b.tube([(.066, 0, 1.45), (.050, 0, 8.44)], .003, 4, "fabric", "#e4e2da", caps=False); b.tube([(.075, .01, 1.45), (.058, .01, 8.44)], .003, 4, "fabric", "#e4e2da", caps=False)
    if l == 0: b.box(.014, .030, .12, (.066, 0, 1.38), mat="alu", color=STEELD); b.box(.05, .02, .03, (.048, 0, 8.43), mat="alu", color=STEELD)


@P("yard-green", "banner-pole", "S")
def _(b, l):
    """세로 깃발 기둥: 0.12 각관, 높이 3.8, 양옆 걸이(깃발은 banner-cloth)"""
    b.box(.12, .12, 3.75, mat="paint", color="#4d4a49", bevel=.005 if l == 0 else 0, open="-z"); b.box(.15, .15, .03, (0, 0, 3.75), mat="paint", color="#3b3938", bevel=.004 if l == 0 else 0)
    if l < 2: b.box(.26, .26, .012, mat="galv", color="#6e7579"); [b.box(.13, .13, .03, (0, 0, z), mat="paint", color="#3b3938", open="+z-z" if l else "") for z in (3.33, 1.80)]
    for z in (3.34, 1.80): b.tube([(-.66, 0, z), (.66, 0, z)], .014, (8, 6, 4)[l], "paint", "#3b3938")
    if l == 0: [dome(b, (i*.10, j*.10, .012), "+z", .010, .012) for i in (-1, 1) for j in (-1, 1)]; [b.lathe([(.022, 0), (.022, .012), (.012, .022)], 8, (s*.66, 0, z), (0, s*90, 0), "paint", "#3b3938", "top") for s in (-1, 1) for z in (3.34, 1.80)]


@P("yard-green", "banner-cloth", "XS", ground=False, cast=True, far=260)
def _(b, l):
    """세로 깃발 천 0.56 x 1.50. 색은 c. 원점은 위 걸이 가운데"""
    nx, nz = ((4, 6), (2, 3), (1, 1))[l]; V, F = [], []
    for j in range(nz+1):
        for i in range(nx+1): s, t = i/nx, j/nz; V.append(((s-.5)*.56, .020*math.sin(s*6.5+.6)*math.sin(t*math.pi)+.010*math.sin(t*7+s*3)*t*(1-t)*4, -t*1.52))
    for j in range(nz):
        for i in range(nx): a = j*(nx+1)+i; F.append([a, a+nx+1, a+nx+2, a+1])
    b.raw(V, F, "fabric", "@#ffffff", smooth=60); b.raw([(x, y+.002, z) for x, y, z in V], [f[::-1] for f in F], "fabric", "@#ffffff", smooth=60)


def block_xyz(b, o, z0, a0, z1, a1, c, mat, color, top=True):
    """가로, 높이, 깊이로 늘어나는 돌덩이. o 는 옆으로 내민 거리(+ 바깥)"""
    K = [(0, 0), (1, 0), (1, 1), (0, 1)]; s = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; ring = lambda q, z: [(s[i][0]*q, s[i][1]*q, z) for i in range(4)]
    R_ = [(ring(o, z0), a0), (ring(o, z1-c), a1), (ring(o-c, z1), a1)] if c else [(ring(o, z0), a0), (ring(o, z1), a1)]
    for (A, za), (B, zb) in zip(R_, R_[1:]):
        for i in range(4): j = (i+1) % 4; b.raw([A[i], A[j], B[j], B[i]], [[0, 1, 2, 3]], mat, color, smooth=15, anchors=[(K[i][0], za, K[i][1]), (K[j][0], za, K[j][1]), (K[j][0], zb, K[j][1]), (K[i][0], zb, K[i][1])])
    if top: b.raw(R_[-1][0], [[0, 1, 2, 3]], mat, color, anchors=[(K[i][0], a1, K[i][1]) for i in range(4)])


@P("yard-green", "plinth", "XS", nominal=(1.2, 1.0, .7), stretch="xyz")
def _(b, l):
    """조형물 돌 받침: 밑단, 몸돌, 덮개돌. 가로, 높이, 깊이가 늘어난다"""
    c = (.010, .010, 0)[l]
    block_xyz(b, 0, 0, 0, .12, 0, c, "granite", GRAND); block_xyz(b, -.055, .12, 0, -.09, 1, 0, "granite", GRAN, top=False); block_xyz(b, -.02, -.09, 1, 0, 1, c, "granite", "#c6c2b9")
    b.raw([(.02, .02, -.09), (-.02, .02, -.09), (-.02, -.02, -.09), (.02, -.02, -.09)], [[3, 2, 1, 0]], "granite", GRAND, anchors=[(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)])


@P("yard-green", "drink-fount", "S")
def _(b, l):
    """음수대: 스테인리스 기둥과 물받이, 꼭지 둘, 낮은 디딤판. 높이 0.92"""
    n = (22, 14, 8)[l]; c = .006 if l == 0 else 0
    b.box(.60, .46, .05, mat="granite", color=GRAND, bevel=.006 if l < 2 else 0); b.box(.24, .22, .78, (0, .04, .05), mat="stainless", color=STEEL, bevel=c, open="-z")
    b.lathe([(.08, .80), (.165, .85), (.200, .885), (.205, .905), (.198, .915), (.185, .905), (.165, .872), (.03, .855), (0, .855)] if l < 2 else [(.08, .80), (.20, .90), (.18, .905), (0, .86)], n, (0, -.02, 0), mat="stainless", color="#d0d3d5", caps="none", smooth=50)
    if l < 2:
        b.cyl(.020, .003, (0, -.02, .8555), mat="dark", color="#26292b", n=10); b.tube(spline([(.0, .115, .90), (.0, .115, .965), (.0, .095, .985), (.0, .070, .975)], (3, 1)[l]), .009, (8, 5)[l], "chrome", "#c9ccce"); b.cyl(.014, .020, (0, .115, .885), mat="chrome", color="#c9ccce", n=(10, 6)[l])
        b.cyl(.017, .012, (.06, -.071, .74), (90, 0, 0), "chrome", "#c9ccce", (12, 7)[l], caps="top"); b.box(.12, .002, .30, (0, -.071, .25), mat="stainless", color=STEELD)


@P("yard-green", "valve-box", "XS", cast=False)
def _(b, l):
    """스프링클러와 급수 밸브 상자: 잔디에 묻힌 초록 뚜껑 0.42 x 0.30"""
    b.box(.46, .34, .022, (0, 0, -.004), mat="plastic", color="#2c4a36", bevel=.004 if l == 0 else 0, open="-z")
    b.quad((-.212, -.152, .0185), (.212, -.152, .0185), (.212, .152, .0185), (-.212, .152, .0185), "sign", "#ffffff", G["valve"])
    if l == 0: b.box(.05, .016, .003, (0, .125, .0185), mat="dark", color="#10130f"); [dome(b, (x, -.13, .0186), "+z", .008, .003, "stainless", "#9a9d9e") for x in (-.185, .185)]


@P("yard-green", "tap-garden", "S")
def _(b, l):
    """화단 수도: 짙은 각기둥과 놋쇠 꼭지, 돌 물받이. 높이 0.80"""
    b.box(.085, .085, .80, (0, .10, 0), mat="paint", color="#474c4f", bevel=.005 if l < 2 else 0, open="-z"); b.box(.095, .095, .012, (0, .10, .80), mat="paint", color="#33383b")
    # 물받이: 테 네 쪽과 바닥, 거름망
    for x, y, w, d in ((0, -.235, .42, .05), (0, .125, .42, .05), (-.185, -.055, .05, .31), (.185, -.055, .05, .31)): b.box(w, d, .10, (x, y, 0), mat="granite", color=GRAN, bevel=.005 if l == 0 else 0, open="-z")
    b.quad((-.17, -.22, .035), (.17, -.22, .035), (.17, .11, .035), (-.17, .11, .035), "concrete", "#8b8880"); b.cyl(.035, .004, (0, -.08, .036), mat="stainless", color=STEELD, n=(12, 8, 5)[l])
    n = (10, 6, 4)[l]; br = "#b08a3c"
    b.tube(spline([(0, .06, .60), (0, -.005, .60), (0, -.035, .590), (0, -.040, .555)], (3, 1, 1)[l]), .013, n, "copper", br); b.cyl(.017, .022, (0, .035, .60), (90, 0, 0), "copper", br, n)
    if l < 2: b.cyl(.007, .040, (0, -.005, .605), mat="copper", color=br, n=6); b.box(.062, .012, .008, (0, -.005, .645), mat="copper", color=br, bevel=.002 if l == 0 else 0)


# ═════════ yard-ride: 자전거 ═════════
SPK = "#b4b9bb"


def wheel(b, y, R, l, tire=.019, rim=STEEL, spokes=18, hub=.018, tread=RUB):
    """앞뒤 바퀴. 타이어, 림, 살, 허브"""
    n = (24, 14, 9)[l]; at, rot = (0, y, R), (0, 90, 0)
    if l == 2:  # 멀리서는 고리 하나와 허브
        b.lathe([(R-.042, -.012), (R, -.010), (R, .010), (R-.042, .012)], n, at, rot, "rubber", tread, "none", smooth=80); b.lathe([(R-.056, -.009), (R-.042, -.0125)], n, at, rot, "alu", rim, "none"); b.lathe([(R-.042, .0125), (R-.056, .009)], n, at, rot, "alu", rim, "none")
        return
    t = tire; b.lathe([(R-2*t+.004, -t*.72), (R-t*.8, -t), (R, 0), (R-t*.8, t), (R-2*t+.004, t*.72)] if l == 0 else [(R-2*t, -t*.8), (R-.002, -t*.5), (R-.002, t*.5), (R-2*t, t*.8)], n, at, rot, "rubber", tread, "none", smooth=80)
    r1, r2 = R-2*t+.005, R-2*t-.016
    b.lathe([(r2, .007), (r2, -.007)], n, at, rot, "alu", rim, "none", smooth=80)  # 림 안쪽
    b.lathe([(r2, -.0095), (r1, -.0125)], n, at, rot, "alu", rim, "none", smooth=30); b.lathe([(r1, .0125), (r2, .0095)], n, at, rot, "alu", rim, "none", smooth=30)
    k = (spokes, 8)[l]
    for i in range(k):
        a = 2*math.pi*i/k; s = -1 if i % 2 else 1; a2 = a+.42*(1 if (i//2) % 2 else -1)
        p = (s*.026, y+math.cos(a2)*.020, R+math.sin(a2)*.020); q = (0, y+math.cos(a)*(r2+.002), R+math.sin(a)*(r2+.002))
        b.tube([p, q], (.0013, .0020)[l], 3, "stainless", SPK, caps=False)
    b.lathe([(.010, -.047), (hub*.7, -.030), (hub*1.45, -.028), (hub*1.45, -.024), (hub, -.020), (hub, .020), (hub*1.45, .024), (hub*1.45, .028), (hub*.7, .030), (.010, .047)] if l == 0 else [(hub, -.045), (hub, .045)], (10, 6)[l], at, rot, "alu", STEELD, "both", smooth=40)


def fender(b, y, R, a0, a1, l, w=.050, mat="plastic", color="#25282a", off=.016):
    """흙받이: 바퀴를 두르는 얇은 띠"""
    if l == 2: return
    n = (8, 5)[l]; r = R+off; pts = [(0, y+r*math.cos(math.radians(a0+(a1-a0)*i/n)), R+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
    prof = [(-w/2, -.010), (0, -.002), (w/2, -.010), (w*.26, .002), (-w*.26, .002)] if l == 0 else [(-w/2, -.004), (w/2, -.004), (0, .001)]
    b.sweep(prof, pts, True, True, mat, color, up=(0, 0, 1), smooth=50)


def saddle(b, y, z, l, L=.265, W=.165, color="#17181a"):
    """안장: 뒤가 넓고 코가 좁다"""
    n = (12, 8, 5)[l]; S = [(-.50, .022, .020, .004), (-.40, .046, .034, 0), (-.12, .058, .040, -.002), (.12, .115, .046, .002), (.34, W, .050, .010), (.47, W*.82, .038, .016), (.50, W*.45, .020, .014)]
    if l: S = [S[0], S[2], S[4], S[6]]
    loft(b, [[(px, y+t*L, z+pz) for px, pz in oval(w, h, n, 0, dz, .85)] for t, w, h, dz in S], "rubber", color, smooth=70)


def wire_basket(b, l, y0, z0, z1, w0=.120, w1=.165, d0=.090, d1=.125, c="#4a4f52"):
    """앞 바구니: 세로 철사와 가로 테"""
    ring = lambda t: [(sx*(w0+(w1-w0)*t), y0+sy*(d0+(d1-d0)*t), z0+(z1-z0)*t) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; A, B = ring(0), ring(1)
    if l == 2:
        for i in range(4): b.quad(A[i], A[(i+1) % 4], B[(i+1) % 4], B[i], "mesh", c, two=True)
        return b.quad(*A[::-1], "mesh", c, two=True)
    b.tube(B, .0040, (5, 3)[l], "paint", c, loop=True); g = (.0018, .0028)[l]
    for t in ((0, .28, .56) if l == 0 else (0, .5)): b.tube(ring(t), .0020 if l == 0 else .003, 3, "paint", c, loop=True)
    for i in range(4):
        p, q, u, v = Vector(A[i]), Vector(A[(i+1) % 4]), Vector(B[i]), Vector(B[(i+1) % 4]); n = ((9, 6), (5, 3))[l][i % 2]; e = (q-p).normalized()*g
        for k in range(n): t = k/n; m, h = p.lerp(q, t), u.lerp(v, t); b.quad((m-e)[:], (m+e)[:], (h+e)[:], (h-e)[:], "paint", c, two=True)
    for k in range(1, (8, 5)[l]): t = k/(8, 5)[l]; x = -w0+2*w0*t; b.quad((x-g, y0-d0, z0), (x+g, y0-d0, z0), (x+g, y0+d0, z0), (x-g, y0+d0, z0), "paint", c, two=True)


def bike(b, l, R=.335, wb=1.06, frame="@#ffffff", mat="carpaint", style="city", tire=.019):
    """앞(-Y) 자전거. 뼈대는 관 지름 28~32mm"""
    n = (7, 5, 4)[l]; yf, yr = -.52, -.52+wb; rf = (.0, yf, R); rr = (.0, yr, R)
    t = lambda a, c, r=.0145, col=frame, m=mat, k=None: b.tube([a, c], r, k or n, m, col, caps=False, smooth=60)
    wheel(b, yf, R, l, tire); wheel(b, yr, R, l, tire, hub=.024)
    if style == "city":
        hb, ht, bb, st = (0, -.352, .640), (0, -.300, .800), (0, .085, .285), (0, .262, .760)
        dn = [(0, -.345, .665), (0, -.215, .470), (0, -.05, .345), bb]; tp = [(0, -.318, .745), (0, -.17, .545), (0, .02, .445), (0, .155, .480)]
        for q, r in ((dn, .0175), (tp, .0145)): b.tube(spline(q, (3, 2, 1)[l]), r, n, mat, frame, caps=False, smooth=70)
        bars = [(-.285, -.045, 1.030), (-.235, -.150, 1.025), (-.140, -.285, 1.005), (0, -.300, .985), (.140, -.285, 1.005), (.235, -.150, 1.025), (.285, -.045, 1.030)]; sz, sy = .915, .330
    else:
        hb, ht, bb, st = (0, -.375, .560), (0, -.330, .720), (0, .075, .270), (0, .235, .600)
        t((0, -.366, .590), bb, .0175); t((0, -.337, .695), (0, .222, .565), .0150)
        bars = [(-.270, -.300, .985), (-.10, -.318, .975), (0, -.322, .972), (.10, -.318, .975), (.270, -.300, .985)]; sz, sy = .900, .345
    t(hb, ht, .0195); t(bb, st, .0155)
    for s in (-1, 1):
        t((s*.038, bb[1]+.02, bb[2]), (s*.062, yr, R), .0095); t((s*.018, st[1]-.012, st[2]-.035), (s*.062, yr, R), .0080)
        if l < 2: b.tube([(s*.030, hb[1]-.004, hb[2]-.012), (s*.052, hb[1]-.035, hb[2]-.065), (s*.056, yf, R)], .0115, n, mat, frame, caps=False, smooth=60)
        else: t((s*.050, hb[1], hb[2]), (s*.056, yf, R), .013)
    # 안장 기둥, 핸들 기둥
    t((st[0], st[1]-.01, st[2]-.04), (0, sy-.012, sz-.02), .0130, STEEL, "stainless"); saddle(b, sy, sz, l)
    top = bars[len(bars)//2]; t((0, ht[1]-.002, ht[2]-.02), (0, top[1]+.012, top[2]-.005), .0135, STEELD, "alu")
    b.tube(spline(bars, (2, 1, 1)[l]) if l < 2 else [bars[0], bars[2], bars[-3], bars[-1]], .0115, n, "stainless", STEEL, smooth=70)
    if l < 2:
        for s in (0, -1): p, q = Vector(bars[s]), Vector(bars[1 if s == 0 else -2]); d = (q-p).normalized(); b.tube([(p-d*.006)[:], (p+d*.115)[:]], .0170, (9, 5)[l], "rubber", "#202224", smooth=60)
    # 크랭크, 체인 덮개, 발판
    if l < 2:
        k = (16, 9)[l]; b.cyl(.074, .003, (.040, bb[1], bb[2]), (0, 90, 0), "alu", STEELD, k); b.cyl(.030, .10, (-.05, bb[1], bb[2]), (0, 90, 0), mat, frame, (10, 6)[l])
        for s, a in ((1, 40), (-1, 220)):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); e = (s*.075, bb[1]+.165*ca, bb[2]+.165*sa)
            bar(b, (s*.066, bb[1], bb[2]), (s*.072, e[1], e[2]), .010, .020, "alu", STEELD); b.box(.085, .062, .018, (s*.118, e[1], e[2]), mat="plastic", color="#1d1f20", center=True, bevel=.004 if l == 0 else 0)
        loft(b, [[(.052, bb[1]+(yr-bb[1])*u, bb[2]+(R-bb[2])*u+z) for u, z in ((-.17, -.030), (.0, -.082), (.62, -.052), (.98, -.022), (1.0, .022), (.62, .056), (.0, .085), (-.17, .030))], [(.058, bb[1]+(yr-bb[1])*u, bb[2]+(R-bb[2])*u+z) for u, z in ((-.17, -.030), (.0, -.082), (.62, -.052), (.98, -.022), (1.0, .022), (.62, .056), (.0, .085), (-.17, .030))]], "plastic", "#26292b", smooth=30)
        b.tube([(-.045, yr-.10, R-.04), (-.155, yr-.02, .012)], .007, 5, "alu", STEELD)  # 받침 다리
    fender(b, yf, R, 28, 172, l); fender(b, yr, R, 5, 168, l)
    if l == 0:
        for s in (-1, 1): b.tube([(s*.047, yr, R+.012), (s*.028, yr+(R+.016)*math.cos(math.radians(30)), R+(R+.016)*math.sin(math.radians(30)))], .002, 3, "stainless", SPK, caps=False); b.tube([(s*.050, yf, R+.010), (s*.028, yf+(R+.016)*math.cos(math.radians(150)), R+(R+.016)*math.sin(math.radians(150)))], .002, 3, "stainless", SPK, caps=False)
        b.tube(spline([(bars[1][0]*.7, bars[1][1]-.05, bars[1][2]-.01), (-.10, top[1]-.09, .90), (-.015, hb[1]-.035, hb[2]+.10), (-.012, hb[1]+.05, hb[2]-.05)], 4), .0025, 3, "rubber", "#202224", caps=False)
        b.tube(spline([(-bars[1][0]*.7, bars[1][1]-.05, bars[1][2]-.01), (.10, top[1]-.09, .89), (.014, hb[1]-.035, hb[2]+.08), (.010, hb[1]-.055, hb[2]-.03)], 4), .0025, 3, "rubber", "#202224", caps=False)
        for s in (-1, 1): q = bars[1] if s < 0 else bars[-2]; b.tube([(q[0]*.93, q[1]-.030, q[2]-.012), (q[0]*1.06, q[1]+.055, q[2]-.030)], .0045, 5, "alu", STEELD)  # 브레이크 레버
        b.lathe([(.022, 0), (.021, .008), (.012, .017), (.0, .019)], 10, (.085, top[1]+.012, top[2]+.010), (0, 0, 0), "chrome", "#c9ccce", "none", smooth=60)  # 종
    # 뒤 짐받이와 반사경, 앞 등
    zr = 2*R+.055
    if style == "city":
        if l < 2:
            for x in (-.055, 0, .055): b.tube([(x, sy-.085, zr+.004), (x, yr+.17, zr)], .0045, (5, 3)[l], "paint", "#2a2d2f")
            for y in ((sy-.07, yr-.02, yr+.165) if l == 0 else (yr+.165,)): b.tube([(-.060, y, zr), (.060, y, zr)], .0045, (5, 3)[l], "paint", "#2a2d2f")
            for s in (-1, 1): b.tube([(s*.058, yr+.10, zr), (s*.064, yr, R)], .0045, (5, 3)[l], "paint", "#2a2d2f", caps=False)
        else: b.box(.12, .32, .010, (0, yr+.02, zr), mat="paint", color="#2a2d2f")
        # 앞 바구니
        wire_basket(b, l, yf-.005, .745, .955)
        if l < 2: b.tube([(0, yf+.075, .741), (0, hb[1]-.02, hb[2]+.06)], .006, 4, "paint", "#3a3e41")
    if l < 2:
        yb = yr+(R+.02)*math.cos(math.radians(20)); zb = R+(R+.02)*math.sin(math.radians(20)); b.box(.055, .012, .035, (0, yb+.012, zb), (-15, 0, 0), "retro", "#b3221c", center=True, bevel=.003 if l == 0 else 0)
        b.lathe([(.012, 0), (.026, .014), (.027, .046)], (10, 6)[l], (0, hb[1]-.055, hb[2]+.02 if style == "city" else hb[2]+.10), (90, 0, 0), "plastic", "#1d1f20", "bottom", smooth=50); b.cyl(.0255, .001, (0, hb[1]-.1012, hb[2]+.02 if style == "city" else hb[2]+.10), (90, 0, 0), "glass", "#dfe6e8", (10, 6)[l], caps="top")


@P("yard-ride", "bike-city", "M")
def _(b, l): bike(b, l)


@P("yard-ride", "bike-mini", "M")
def _(b, l): bike(b, l, R=.250, wb=1.02, style="mini", tire=.021)


@P("yard-ride", "bike-share", "M")
def _(b, l):
    """공유 자전거: 굵은 통짜 뼈대, 판 바구니, 바퀴 자물쇠, 양발 받침. 몸통 색은 c(청록, 초록). 상표 없음"""
    R, yf, yr = .305, -.545, .515; n = (10, 7, 5)[l]; c, m = "@#ffffff", "carpaint"; hb, ht, bb = (0, -.365, .600), (0, -.300, .830), (0, .070, .285)
    wheel(b, yf, R, l, .022, "#2b2e30", 12); wheel(b, yr, R, l, .022, "#2b2e30", 12, hub=.040)
    b.sweep(oval(.060, .085, n, e=.85), spline([(0, -.345, .690), (0, -.265, .560), (0, -.110, .400), (0, .070, .325), (0, .165, .430), (0, .220, .640)], (4, 2, 1)[l]), True, True, m, c, up=(1, 0, 0), smooth=60)  # 휜 몸통
    b.tube([hb, ht], .026, n, m, c, smooth=60); b.tube([(0, .205, .60), (0, .300, .905)], .0155, n, "stainless", STEEL, caps=False, smooth=60); saddle(b, .335, .925, l, .270, .185)
    if l < 2: b.cyl(.027, .035, (0, .222, .655), (17, 0, 0), "plastic", "#26292b", n); b.box(.050, .20, .100, (0, -.150, .455), (45, 0, 0), "plastic", "#22262a", bevel=.010 if l == 0 else 0, center=True)
    for s in (-1, 1):
        b.sweep(rect(-.009, -.016, .009, .016), [(s*.045, .100, .300), (s*.066, yr, R)], True, True, m, c); b.tube([(s*.036, .215, .560), (s*.066, yr, R+.02)], .010, n-2, m, c, caps=False, smooth=60)
        b.tube([(s*.046, hb[1]+.005, hb[2]-.012), (s*.056, hb[1]-.030, hb[2]-.060), (s*.060, yf, R)] if l < 2 else [(s*.05, hb[1], hb[2]), (s*.06, yf, R)], .014, n, m, c, caps=False, smooth=60)
    if l < 2: b.box(.125, .060, .035, (0, hb[1]-.004, hb[2]-.020), mat=m, color=c, bevel=.008 if l == 0 else 0, center=True)
    # 넓은 흙받이와 뒤 옆판
    for y, a0, a1 in ((yf, 25, 165), (yr, 8, 160)):
        k = (9, 5, 3)[l]; r = R+.022; pts = [(0, y+r*math.cos(math.radians(a0+(a1-a0)*i/k)), R+r*math.sin(math.radians(a0+(a1-a0)*i/k))) for i in range(k+1)]
        b.sweep([(-.036, -.022), (-.030, .000), (.030, .000), (.036, -.022), (.026, .004), (-.026, .004)] if l < 2 else [(-.036, -.01), (.036, -.01), (0, .004)], pts, True, True, m if y > 0 else "plastic", c if y > 0 else "#26292b", up=(0, 0, 1), smooth=60)
    # 크랭크와 체인통, 발판
    b.cyl(.105 if l < 2 else .09, .030, (.040, bb[1], bb[2]), (0, 90, 0), "plastic", "#26292b", (18, 11, 7)[l], bevel=.006 if l == 0 else 0)
    if l < 2:
        bar(b, (.058, bb[1]+.03, bb[2]+.004), (.066, yr, R), .022, .070, "plastic", "#26292b")
        for s, a in ((1, 35), (-1, 215)): ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); e = (s*.085, bb[1]+.160*ca, bb[2]+.160*sa); bar(b, (s*.074, bb[1], bb[2]), (s*.080, e[1], e[2]), .012, .024, "alu", STEELD); b.box(.090, .075, .022, (s*.130, e[1], e[2]), mat="plastic", color="#1d1f20", center=True, bevel=.005 if l == 0 else 0)
        for s in (-1, 1): b.tube([(s*.050, .150, .235), (s*.125, .195, .012)], .009, 5, "galv", "#5f676b")
        b.box(.120, .055, .110, (0, yr-.115, R+.155), (18, 0, 0), "plastic", "#1f2224", bevel=.012 if l == 0 else 0, center=True)  # 바퀴 자물쇠
        b.box(.052, .014, .040, (0, yr+.300, R+.150), (-20, 0, 0), "retro", "#b3221c", center=True, bevel=.003 if l == 0 else 0)
    # 핸들과 계기, 앞등
    bars = [(-.290, -.160, 1.045), (-.200, -.225, 1.045), (-.060, -.290, 1.010), (0, -.292, 1.005), (.060, -.290, 1.010), (.200, -.225, 1.045), (.290, -.160, 1.045)]; b.tube([(0, ht[1], ht[2]-.02), (0, -.288, 1.002)], .019, n, "paint", "#2a2d2f", caps=False, smooth=60)
    b.tube(spline(bars, (3, 1, 1)[l]) if l < 2 else [bars[0], bars[2], bars[4], bars[6]], .013, n-2, "paint", "#2a2d2f", smooth=60)
    if l < 2:
        for s in (0, -1): p, q = Vector(bars[s]), Vector(bars[1 if s == 0 else -2]); d = (q-p).normalized(); b.tube([(p-d*.006)[:], (p+d*.110)[:]], .0185, (9, 6)[l], "rubber", "#202224", smooth=60)
        b.box(.075, .050, .030, (0, -.292, 1.032), (20, 0, 0), "plastic", "#22262a", bevel=.007 if l == 0 else 0, center=True); b.lathe([(.020, 0), (.028, .012), (.028, .040)], (12, 7)[l], (0, -.415, .690), (90, 0, 0), "plastic", "#22262a", "bottom", smooth=50); b.cyl(.026, .001, (0, -.4552, .690), (90, 0, 0), "glass", "#e6ecee", (12, 7)[l], caps="top")
    # 앞 바구니: 구멍 뚫린 플라스틱 판
    y0, z0, z1 = -.545, .755, .970; q = lambda w, d, z: [(-w, y0-d, z), (w, y0-d, z), (w, y0+d, z), (-w, y0+d, z)]; A, B = q(.135, .095, z0), q(.175, .130, z1); k = "#25292b"
    for i in range(4): j = (i+1) % 4; b.quad(A[i], A[j], B[j], B[i], "plastic", k, two=True)
    b.quad(*A[::-1], "plastic", k, two=True)
    if l < 2:
        b.sweep(rect(-.006, -.008, .006, .008), B, True, True, "plastic", k, loop=True)
        for i in range(4):  # 세로 구멍
            j = (i+1) % 4; a, c2, u, v = Vector(A[i]), Vector(A[j]), Vector(B[i]), Vector(B[j]); nn = (v-a).cross(c2-a).normalized()*(-.0012); nn = nn if nn.dot((a+c2)/2-Vector((0, y0, z0))) > 0 else -nn; m2 = ((6, 4), (4, 3))[l][i % 2]
            for g in range(m2): t0, t1 = (g+.28)/m2, (g+.72)/m2; e = [a.lerp(c2, t).lerp(u.lerp(v, t), h) for t, h in ((t0, .22), (t1, .22), (t1, .80), (t0, .80))]; b.quad(*[(p+nn)[:] for p in e], "dark", "#0a0b0b")
    b.box(.10, .012, .055, (0, y0-.128, .895), (-9, 0, 0), "plastic", "#e8ebea", center=True) if l == 0 else None


def kick(b, l, L=.86, R=.118, deck=.165, stem=.027, H=1.17, body="#25282a", rake=.155, twin=False):
    """전동 킥보드. 앞(-Y). 기둥 색은 c. 상표 없음"""
    n = (12, 8, 5)[l]; c, m = "@#ffffff", "carpaint"; yf, yr = -L/2, L/2; bv = .008 if l == 0 else 0; rt = Vector((0, yf+.075, R+.150)); tp = Vector((0, yf+.075+rake, H))
    for y in (yf, yr):
        k = (22, 13, 8)[l]; w = .030
        b.lathe([(R-.034, -w*.75), (R-.010, -w), (R, -w*.45), (R, w*.45), (R-.010, w), (R-.034, w*.75)] if l < 2 else [(R-.03, -w), (R, 0), (R-.03, w)], k, (0, y, R), (0, 90, 0), "rubber", RUB, "none", smooth=60); b.cyl(R-.032, 2*w*.72, (-w*.72, y, R), (0, 90, 0), "alu", "#7d8386", k)
        if l < 2: b.cyl(.034, 2*w+.012, (-w-.006, y, R), (0, 90, 0), "plastic", body, (12, 7)[l])
    # 발판: 옆이 둥근 납작한 통, 고무 깔개
    d0, d1 = yf+.150, yr-.105; z = R-.030; prof = [(-deck/2+.012, z), (deck/2-.012, z), (deck/2, z+.020), (deck/2-.006, z+.058), (-deck/2+.006, z+.058), (-deck/2, z+.020)] if l < 2 else rect(-deck/2, z, deck/2, z+.058)
    ext(b, [(q, p) for p, q in prof], "y", d0, d1, mat="alu" if not twin else m, color=body if not twin else c, smooth=30); b.box(deck-.030, d1-d0-.05, .003, (0, (d0+d1)/2, z+.058), mat="rubber", color="#1a1c1d")
    if l == 0: [b.box(deck-.045, .004, .0015, (0, d0+.06+i*(d1-d0-.12)/9, z+.061), mat="rubber", color="#34383a") for i in range(10)]
    # 앞목: 발판에서 기둥 밑까지
    b.sweep(rect(-.038, -.026, .038, .026, .008 if l < 2 else 0), [(0, d0+.03, z+.030), (0, d0-.045, z+.050), tuple(rt+Vector((0, .022, .005)))], True, True, "alu" if not twin else m, body if not twin else c, up=(0, 0, 1), smooth=40)
    # 포크, 흙받이
    for s in (-1, 1): b.tube([(s*.040, rt.y+.004, rt.z-.012), (s*.046, yf, R)], .012, max(4, n-4), "alu", body, caps=False); b.box(.012, .16, .034, (s*(deck/2-.040), yr-.075, R-.018), mat="alu", color=body)
    if l < 2: b.box(.100, .050, .026, tuple(rt+Vector((0, .004, -.012))), mat="alu", color=body, center=True, bevel=bv)
    for y, a0, a1 in ((yf, 40, 150), (yr, 20, 118)):
        k = (7, 4, 2)[l]; r = R+.018; b.sweep([(-.040, -.010), (-.034, .002), (.034, .002), (.040, -.010), (.030, .006), (-.030, .006)] if l < 2 else [(-.038, -.004), (.038, -.004), (0, .006)], [(0, y+r*math.cos(math.radians(a0+(a1-a0)*i/k)), R+r*math.sin(math.radians(a0+(a1-a0)*i/k))) for i in range(k+1)], True, True, "plastic", body, up=(0, 0, 1), smooth=60)
    # 기둥, 접이 손잡이, 손잡이대
    for x in ((-.030, .030) if twin else (0,)): b.tube([(x, rt.y, rt.z-.01), (x, tp.y, tp.z)], stem*(.62 if twin else 1), n, m, c, smooth=60)
    if l < 2: g = rt.lerp(tp, .075); b.cyl(.036 if not twin else .030, .060, tuple(g-Vector((0, 0, .03))), (-math.degrees(math.atan2(rake, H-rt.z)), 0, 0), "alu", body, n); b.box(.018, .030, .090, tuple(g+Vector((0, .044, .010))), (-9, 0, 0), "alu", STEELD, center=True)
    b.tube([(-.255, tp.y+.030, H-.005), (-.12, tp.y+.004, H+.004), (.12, tp.y+.004, H+.004), (.255, tp.y+.030, H-.005)], .0135, max(5, n-3), "alu", body, smooth=60)
    if l < 2:
        for s in (-1, 1):
            b.tube([(s*.262, tp.y+.031, H-.0055), (s*.150, tp.y+.0095, H+.002)], .0180, (10, 6)[l], "rubber", "#17191a", smooth=60)
            if l == 0: b.tube([(s*.140, tp.y-.022, H-.008), (s*.215, tp.y-.022, H-.020)], .005, 5, "alu", STEELD); b.tube(spline([(s*.10, tp.y-.01, H-.01), (s*.05, tp.y-.055, H-.10), (s*.012, (rt.lerp(tp, .55)).y-.045, .75), (s*.006, rt.y-.035, rt.z+.02)], 3), .003, 3, "rubber", "#17191a", caps=False)
        b.box(.070, .060, .034, (0, tp.y+.012, H+.018), (22, 0, 0), "plastic", "#1b1e20", center=True, bevel=bv); b.box(.050, .036, .0015, (0, tp.y+.006, H+.0365), (22, 0, 0), "glass", "#2b3a40", center=True)
    q = rt.lerp(tp, .78); b.lathe([(.022, 0), (.026, .014), (.026, .030)] if l < 2 else [(.024, 0), (.024, .03)], (12, 7, 5)[l], (0, q.y-.018, q.z), (90, 0, 0), "plastic", "#1b1e20", "bottom", smooth=50); b.cyl(.024, .001, (0, q.y-.0482, q.z), (90, 0, 0), "glass", "#e6ecee", (12, 7, 5)[l], caps="top")
    if l < 2:
        b.box(.075, .012, .026, (0, yr+R*.80, R+.105), (-35, 0, 0), "retro", "#b3221c", center=True); b.tube([(deck/2-.020, .02, z+.006), (deck/2+.085, .055, .010)], .007, 5, "galv", STEELD)
        for s in (-1, 1): b.box(.003, .030, .014, (s*(deck/2+.0005), yf+.24, z+.030), mat="retro", color="#d99a22", center=True)


@P("yard-moto", "kick-a", "M")
def _(b, l): kick(b, l)


@P("yard-moto", "kick-b", "M")
def _(b, l): kick(b, l, L=.94, R=.128, deck=.185, H=1.21, body="#1d2022", rake=.175, twin=True)


def mwheel(b, y, R, l, w=.052, spokes=5, disc=1):
    """오토바이 바퀴: 굵은 타이어, 주물 휠, 브레이크 원판"""
    k = (26, 15, 9)[l]; at, rot = (0, y, R), (0, 90, 0); t = w*1.05
    b.lathe([(R-t, -w*.62), (R-t*.45, -w*.98), (R-.010, -w*.70), (R, -w*.25), (R, w*.25), (R-.010, w*.70), (R-t*.45, w*.98), (R-t, w*.62)] if l == 0 else [(R-t, -w*.7), (R-t*.4, -w), (R, 0), (R-t*.4, w), (R-t, w*.7)] if l == 1 else [(R-t, -w*.9), (R, -w*.4), (R, w*.4), (R-t, w*.9)], k, at, rot, "rubber", RUB, "none", smooth=60)
    if l == 2: b.cyl(R-t+.004, w*1.86, (-w*.93, y, R), rot, "paint", "#595f62", k); return
    for s in (-1, 1): b.lathe([(R-t+.002, s*w*.62), (R-t-.016, s*w*.40)][::s], k, at, rot, "alu", "#6d7477", "none", smooth=40)
    b.lathe([(R-t-.016, w*.40), (R-t-.016, -w*.40)], k, at, rot, "alu", "#565c5f", "none", smooth=60); b.cyl(.040, w*1.5, (-w*.75, y, R), rot, "alu", "#6d7477", (14, 8)[l])
    for i in range(spokes): a = 2*math.pi*i/spokes; ca, sa = math.cos(a), math.sin(a); bar(b, (0, y+ca*.034, R+sa*.034), (0, y+ca*(R-t-.012), R+sa*(R-t-.012)), .026, .024, "alu", "#6d7477", up=(1, 0, 0), caps=False)
    if disc: b.lathe([(.055, w*.80), (R*.52, w*.80), (R*.52, w*.88), (.055, w*.88)] if l == 0 else [(R*.52, w*.80), (R*.52, w*.88)], (22, 12)[l], at, rot, "stainless", STEELD, "none" if l == 0 else "both", smooth=20)


def ringY(y, w, h, n, z, x=0., e=.8): return [(x+px, y, z+pz) for px, pz in oval(w, h, n, e=e)]


def grips(b, l, y, z, w=.34, rise=.02, mirrors=True):
    """핸들, 손잡이, 거울"""
    n = (8, 6, 4)[l]
    for s in (-1, 1):
        b.tube([(s*.05, y, z), (s*(w-.13), y+.015, z+rise), (s*w, y+.055, z+rise)], .011, n, "paint", "#2a2d2f", caps=False)
        b.tube([(s*(w-.115), y+.024, z+rise), (s*(w+.004), y+.056, z+rise)], .0175, (9, 6, 4)[l], "rubber", "#17191a", smooth=60)
        if l < 2: b.tube([(s*(w-.125), y-.028, z+rise-.006), (s*(w-.02), y-.004, z+rise-.012)], .005, 5, "alu", STEELD)
        if mirrors:
            q = (s*(w-.03), y-.005, z+.245); b.tube([(s*(w-.125), y+.010, z+rise+.01), (s*(w-.10), y-.01, z+.16), q] if l < 2 else [(s*(w-.125), y, z+rise), q], .005, 4, "paint", "#2a2d2f", caps=False)
            ring = lambda yy, k: [(q[0]+px*k, yy, q[2]+.010+pz*k) for px, pz in oval(.150, .090, (12, 8, 5)[l], e=.75)]; loft(b, [ring(q[1]-.022, .55), ring(q[1]-.010, .95), ring(q[1]+.006, 1.)], "plastic", "#1d1f21", smooth=60)
            if l < 2: b.raw([(x, y_+.0008, z_) for x, y_, z_ in ring(q[1]+.006, .90)], [list(range((12, 8, 5)[l]))[::-1]], "glass", "#8f9ea6")


@P("yard-moto", "moto-scooter", "L")
def _(b, l):
    """배달 스쿠터: 발판이 낮은 몸통, 앞가리개, 안장, 뒤 배달통. 몸통 색은 c. 번호판 없음"""
    n = (14, 9, 6)[l]; c, m = "@#ffffff", "carpaint"; R, yf, yr = .240, -.640, .620; k = "#1f2224"; bv = .010 if l == 0 else 0
    mwheel(b, yf, R, l, .050); mwheel(b, yr, R, l, .056, disc=0)
    for s in (-1, 1): b.tube([(s*.066, -.470, .560), (s*.070, yf+.010, R)], .018, (9, 6, 4)[l], "alu", "#8f9598", caps=False, smooth=60)
    loft(b, [ringY(y, w, h, n, z) for y, w, h, z in ((-.905, .070, .020, .345), (-.850, .115, .060, .415), (-.700, .135, .060, .500), (-.560, .130, .060, .505), (-.440, .090, .050, .455))], m, c)  # 앞 흙받이
    # 앞가리개와 앞 얼굴
    shell = [(-.470, .16, .30, .34, .050), (-.500, .30, .46, .38, .100), (-.520, .345, .62, .40, .130), (-.535, .33, .80, .38, .150), (-.500, .26, .94, .30, .140), (-.455, .16, 1.00, .22, .090)]
    loft(b, [[(px, y+py*(1 if py > 0 else 1.0), z) for px, py in oval(w2, d, n+2, e=.8)] for y, w, z, w2, d in shell], m, c)
    loft(b, [[(px, y+.062+py, z) for px, py in oval(w, .075, n, e=.7)] for y, z, w in ((-.420, .30, .30), (-.440, .46, .34), (-.455, .66, .355), (-.460, .84, .33), (-.430, .95, .25))], "plastic", k)  # 안쪽 수납
    # 등: 앞등과 방향등
    if l < 2:
        for s in (-1, 1): loft(b, [[(s*.085+px*q, y, .735+pz*q+s*0) for px, pz in oval(.130, .075, (10, 7)[l], e=.8)] for y, q in ((-.600, 1.), (-.612, .82))], "glass", "#dfe6e8"); b.box(.075, .020, .026, (s*.150, -.585, .665), (0, 0, s*18), "plastic", "#d58a25", center=True, bevel=.005 if l == 0 else 0)
    else: b.box(.26, .03, .07, (0, -.600, .735), mat="glass", color="#dfe6e8", center=True)
    # 발판과 밑통
    b.box(.330, .400, .055, (0, -.215, .270), mat=m, color=c, bevel=bv); b.box(.300, .380, .006, (0, -.215, .325), mat="rubber", color="#1a1c1d"); b.box(.240, .420, .090, (0, -.20, .185), mat="plastic", color=k, bevel=bv)
    if l == 0: [b.box(.280, .008, .003, (0, -.375+i*.035, .331), mat="rubber", color="#33373a") for i in range(10)]
    # 뒤 몸통, 안장
    loft(b, [ringY(y, w, h, n, z) for y, w, h, z in ((-.045, .200, .280, .500), (.020, .285, .380, .510), (.200, .335, .350, .555), (.450, .345, .280, .605), (.700, .280, .200, .655), (.860, .170, .120, .690), (.920, .070, .050, .705))], m, c)
    loft(b, [ringY(y, w, h, n, z, e=.6) for y, w, h, z in ((-.060, .120, .050, .735), (-.010, .230, .085, .748), (.180, .285, .090, .762), (.330, .300, .090, .772), (.400, .300, .110, .800), (.640, .270, .090, .815), (.720, .160, .050, .812))], "rubber", "#17191a")
    # 엔진과 구동통, 배기통, 뒤 완충기
    loft(b, [ringY(y, w, h, max(6, n-4), z, x=-.115, e=.6) for y, w, h, z in ((.030, .080, .130, .270), (.200, .110, .190, .275), (.480, .105, .170, .262), (.700, .080, .110, .245))], "alu", "#6f7679")
    b.tube([(.110, .080, .230), (.150, .230, .205), (.165, .330, .225)] if l < 2 else [(.13, .1, .22), (.165, .33, .22)], .018, (8, 6, 4)[l], "stainless", "#8d8478", caps=False)
    b.lathe([(.028, 0), (.052, .050), (.060, .160), (.060, .430), (.045, .480), (.022, .486)] if l < 2 else [(.05, 0), (.06, .43), (.03, .48)], (14, 8, 5)[l], (.168, .310, .225), (-98, 0, 0), "stainless", "#a3a8aa", "both", smooth=50)
    if l < 2: [b.tube([(s*.115, .600, .290), (s*.120, .500, .560)], .024, (10, 6)[l], "paint", "#2a2d2f") for s in (-1, 1)]
    if l == 0: [b.lathe([(.032, z), (.034, z+.006), (.032, z+.012)], 10, (s*.117, .556, .410), (20, 0, 0), "paint", "#b3b8ba", "none") for s in (-1, 1) for z in (-.09, -.06, -.03, 0, .03, .06)]
    loft(b, [ringY(y, w, h, max(6, n-4), z) for y, w, h, z in ((.720, .120, .040, .485), (.880, .110, .040, .430), (.960, .080, .030, .340))], "plastic", k)  # 뒤 흙받이
    b.box(.150, .030, .050, (0, .930, .700), mat="plastic", color="#97211f", center=True, bevel=.008 if l == 0 else 0)
    # 목, 핸들 덮개
    b.tube([(0, -.470, .92), (0, -.430, 1.04)], .030, (10, 7, 4)[l], "paint", "#2a2d2f", caps=False); loft(b, [ringY(y, w, h, n, z, e=.75) for y, w, h, z in ((-.520, .100, .050, 1.035), (-.480, .230, .110, 1.050), (-.415, .270, .110, 1.055), (-.370, .180, .060, 1.045))], "plastic", k)
    grips(b, l, -.440, 1.050)
    if l < 2: loft(b, [ringY(y, w, h, n, z, e=.8) for y, w, h, z in ((-.445, .150, .055, 1.115), (-.400, .130, .040, 1.095))], "glass", "#1b2226")
    # 받침대, 짐받이, 배달통
    if l < 2: [b.tube([(s*.080, .180, .180), (s*.130, .235, .012)], .011, 6, "paint", "#2a2d2f") for s in (-1, 1)]
    b.box(.300, .400, .016, (0, .690, .855), mat="paint", color="#2a2d2f"); r = lambda w, d, z: [(x, .690+y, z) for x, y in (rect(-w/2, -d/2, w/2, d/2, .030) if l < 2 else rect(-w/2, -d/2, w/2, d/2))]
    loft(b, [r(.420, .400, .872), r(.440, .420, .890), r(.450, .430, 1.225)] if l < 2 else [r(.43, .41, .872), r(.45, .43, 1.225)], "plastic", "#30353a", smooth=25); loft(b, [r(.462, .442, 1.225), r(.464, .444, 1.250), r(.430, .410, 1.292)] if l < 2 else [r(.462, .442, 1.225), r(.44, .42, 1.29)], "plastic", "#25292d", smooth=25)
    b.box(.455, .435, .030, (0, .690, 1.050), mat="retro", color="#d8dad6", open="+z-z")
    if l < 2: [b.box(.030, .012, .060, (s*.12, .905, 1.215), mat="stainless", color=STEELD) for s in (-1, 1)]


@P("yard-moto", "moto-bike", "L")
def _(b, l):
    """보통 오토바이(125cc 급): 둥근 앞등, 연료통, 드러난 엔진, 쌍 완충기. 연료통 색은 c. 번호판 없음"""
    n = (14, 9, 6)[l]; c, m = "@#ffffff", "carpaint"; R, yf, yr = .300, -.680, .640; bk = "#25282a"; bv = .008 if l == 0 else 0; t = lambda pts, r, mat="paint", col=bk, k=None: b.tube(pts, r, k or (8, 6, 4)[l], mat, col, caps=False, smooth=60)
    mwheel(b, yf, R, l, .042); mwheel(b, yr, R, l, .052, disc=0)
    for s in (-1, 1):
        t([(s*.085, -.440, .900), (s*.085, -.540, .640)], .0185, "chrome", "#c5c9cb"); t([(s*.085, -.530, .665), (s*.085, yf+.008, R)], .024, "alu", "#7d8487")
        t([(s*.090, .260, .690), (s*.100, .610, .330)], .026, "paint", "#2a2d2f") if l == 2 else (t([(s*.100, .600, .340), (s*.095, .500, .640)], .014, "chrome", "#c5c9cb"), t([(s*.099, .580, .400), (s*.096, .515, .600)], .026, "paint", "#2a2d2f"))
        b.sweep(rect(-.014, -.020, .014, .020), [(s*.080, .150, .360), (s*.080, yr, R)], True, True, "paint", bk)
        t([(s*.030, -.430, .860), (s*.060, -.060, .720), (s*.085, .420, .740), (s*.075, .760, .770)], .015); t([(s*.030, -.420, .800), (s*.100, -.300, .470), (s*.110, -.180, .245), (s*.105, .140, .240), (s*.090, .190, .400), (s*.085, .160, .700)], .015)
    for z in (.880, .690): b.box(.215, .075, .030, (0, -.450-(z-.88)*-.38, z), (-20, 0, 0), "alu", "#7d8487", center=True, bevel=bv)
    loft(b, [ringY(y, w, h, n, z) for y, w, h, z in ((-.910, .070, .016, .500), (-.810, .105, .030, .590), (-.670, .115, .034, .622), (-.530, .100, .030, .575), (-.440, .070, .016, .490))], m, c)  # 앞 흙받이
    # 연료통과 안장, 옆판, 꼬리
    loft(b, [ringY(y, w, h, n+2, z) for y, w, h, z in ((-.400, .110, .090, .850), (-.360, .220, .180, .850), (-.230, .285, .235, .850), (-.060, .260, .215, .835), (.060, .190, .150, .800), (.100, .130, .080, .785))], m, c)
    loft(b, [ringY(y, w, h, n, z, e=.6) for y, w, h, z in ((.060, .120, .060, .795), (.110, .210, .080, .800), (.330, .260, .085, .800), (.560, .245, .100, .820), (.700, .210, .080, .828), (.760, .130, .040, .825))], "rubber", "#17191a")
    for s in (-1, 1): loft(b, [[(s*x, y, z) for y, z in q] for x, q in ((.090, [(.150, .500), (.420, .520), (.470, .690), (.150, .730)]), (.112, [(.165, .520), (.400, .535), (.440, .675), (.165, .710)]))], "plastic", bk, smooth=30)
    loft(b, [ringY(y, w, h, n, z) for y, w, h, z in ((.660, .170, .080, .745), (.800, .150, .080, .755), (.900, .110, .060, .760))], m, c); b.box(.120, .040, .060, (0, .905, .755), mat="plastic", color="#97211f", center=True, bevel=bv)
    loft(b, [ringY(y, w, h, max(6, n-4), z) for y, w, h, z in ((.480, .120, .020, .625), (.700, .125, .024, .665), (.900, .110, .020, .560), (.960, .090, .016, .450))], "plastic", bk)
    # 엔진: 크랭크실과 냉각 핀 달린 실린더, 배기관
    b.box(.225, .330, .230, (0, -.015, .245), mat="alu", color="#6f7679", bevel=(.030, .020, 0)[l]); b.cyl(.085, .030, (.110, -.060, .350), (0, 90, 0), "alu", "#8d9396", (18, 10, 6)[l], bevel=.008 if l == 0 else 0); b.cyl(.085, .030, (-.110, .010, .350), (0, -90, 0), "alu", "#8d9396", (18, 10, 6)[l], bevel=.008 if l == 0 else 0)
    with b.at((0, -.130, .455), (18, 0, 0)):
        b.box(.120, .125, .260, mat="alu", color="#4d5356")
        if l < 2: [b.box(.180, .180, .008, (0, 0, .020+i*(.024, .048)[l]), mat="alu", color="#868d90") for i in range((9, 5)[l])]; b.box(.130, .140, .060, (0, 0, .240), mat="alu", color="#868d90", bevel=bv)
    t(spline([(.040, -.215, .640), (.075, -.330, .560), (.110, -.330, .360), (.135, -.180, .235), (.145, .080, .225)], (4, 2, 1)[l]), .020, "chrome", "#b9b3a6"); b.lathe([(.022, 0), (.044, .060), (.048, .160), (.048, .560), (.040, .600), (.020, .603)] if l < 2 else [(.03, 0), (.048, .2), (.048, .6)], (14, 8, 5)[l], (.150, .075, .225), (-95, 0, 0), "chrome", "#c5c9cb", "both", smooth=50)
    # 체인 덮개, 발판, 받침대
    b.sweep(rect(-.010, -.038, .010, .038, .006 if l == 0 else 0), [(-.105, .120, .370), (-.105, yr-.02, R+.020)], True, True, "paint", bk)
    if l < 2: b.tube([(-.215, .010, .285), (.215, .010, .285)], .010, 6, "paint", bk); [b.tube([(s*.165, .010, .285), (s*.235, .010, .285)], .016, 7, "rubber", "#17191a") for s in (-1, 1)]; b.tube([(-.085, .060, .235), (-.190, .150, .012)], .012, 6, "paint", bk)
    # 앞등, 계기, 핸들
    y, z = -.560, .905; b.lathe([(.030, 0), (.080, .050), (.092, .110), (.094, .125)] if l < 2 else [(.05, 0), (.094, .125)], (18, 11, 7)[l], (0, y+.075, z), (90, 0, 0), "chrome", "#c5c9cb", "bottom", smooth=60); b.lathe([(.088, .124), (.060, .134), (0, .138)] if l < 2 else [(.09, .125), (0, .13)], (18, 11, 7)[l], (0, y+.075, z), (90, 0, 0), "glass", "#e6ecee", "none", smooth=60)
    if l < 2:
        for s in (-1, 1): b.cyl(.040, .055, (s*.052, -.455, .985), (-28, 0, 0), "plastic", "#1b1e20", (14, 8)[l], bevel=.006 if l == 0 else 0); b.tube([(s*.080, y+.03, z-.02), (s*.170, y+.02, z-.03)], .007, 5, "chrome", "#c5c9cb"); b.lathe([(.016, 0), (.026, .016), (.022, .044)], (10, 7)[l], (s*.180, y+.045, z-.030), (90, 0, 0), "plastic", "#d58a25", "both", smooth=60)
    grips(b, l, -.420, .985, .36, .075)


# ── 거치대 ──
@P("yard-ride", "rack-hoop", "XS")
def _(b, l):
    """고리형 거치대 하나: 지름 48mm 스테인리스 관, 폭 0.70(앞뒤), 높이 0.78. 옆으로 나란히 놓는다"""
    r, w, h, q = .024, .35, .78, .11; k = (5, 3, 1)[l]; pts = [(0, -w, 0), (0, -w, h-q)]+[p for i in range(1, k+1) for p in [(0, -w+q-q*math.cos(math.pi/2*i/k), h-q+q*math.sin(math.pi/2*i/k))]]; pts += [(0, -y, z) for _x, y, z in pts[::-1]]
    b.tube(pts, r, (10, 7, 4)[l], "stainless", STEEL, caps=False, smooth=60)
    for s in (-1, 1):
        if l < 2: b.lathe([(.058, 0), (.058, .008), (.030, .012), (.0245, .022)] if l == 0 else [(.058, 0), (.056, .010), (.025, .014)], (14, 8)[l], (0, s*w, 0), mat="stainless", color=STEELD, caps="none", smooth=30)
        if l == 0: [dome(b, (.042*math.cos(a), s*w+.042*math.sin(a), .009), "+z", .007, .006, "stainless", STEELD) for a in (.785, 2.356, 3.927, 5.498)]


@P("yard-ride", "rack-rail", "XS", nominal=(3.2, .2, 1), stretch="x", cast=False)
def _(b, l):
    """거치대 바닥 레일: ㄷ 자 도금 강. 길이가 늘어난다"""
    slat(b, rect(-.030, 0, .030, .034, .003 if l == 0 else 0), mat="galv", color="#8b9295")
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.box(.09, .11, .008, (s*.10, 0, 0), mat="galv", color="#7b8285"); [dome(b, (s*.10, y, .008), "+z", .008, .008) for y in (-.042, .042)]


@P("yard-ride", "rack-roof", "M", nominal=(3.2, .2, 1), stretch="x", ao=.8)
def _(b, l):
    """지붕 있는 거치대의 차양: 뒤 기둥에서 앞으로 휜 팔, 곡면 덮개(색은 c). 폭은 늘어난다. 깊이 2.0 높이 2.35"""
    arm = [(.78, 1.62), (.70, 1.96), (.44, 2.20), (.0, 2.34), (-.50, 2.36), (-1.02, 2.22)]; d = (3, 2, 1)[l]
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.07; b.box(.100, .100, 1.70, (x, .80, 0), mat="paint", color=DARK, bevel=.006 if l == 0 else 0, open="-z")
        b.sweep(rect(-.030, -.045, .030, .045), [(x, y-.02, z-.075) for _q, y, z in spline([(0, y, z) for y, z in arm], d)], True, True, "paint", DARK, smooth=30)
        if l < 2: b.box(.22, .22, .014, (x, .80, 0), mat="galv", color="#6e7579"); bar(b, (x, .76, 1.20), (x, .30, 2.10), .040, .040, "paint", DARK)
        if l == 0: [dome(b, (x+i*.082, .80+j*.082, .014), "+z", .012, .014) for i in (-1, 1) for j in (-1, 1)]
    c = [(y, z) for _x, y, z in spline([(0, y, z) for y, z in arm], (3, 2, 1)[l])]  # 덮개: 얇은 휜 판 두 면
    for i in range(len(c)-1):
        (y0, z0), (y1, z1) = c[i], c[i+1]; A = [(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)]; q = [(-.06, y0, z0), (.06, y0, z0), (.06, y1, z1), (-.06, y1, z1)]; b.raw(q, [[0, 1, 2, 3]], "plastic", "@#ffffff", smooth=60, anchors=A); b.raw([(x, y, z-.004) for x, y, z in q], [[3, 2, 1, 0]], "plastic", "@#e4ece8", smooth=60, anchors=A)
    for y, z in ((arm[1], arm[3], arm[5]) if l == 2 else (arm[0], arm[1], arm[2], arm[3], arm[4], arm[5])): slat(b, rect(y-.018, z-.040, y+.018, z-.006), .0, -.0, "paint", "#565d61", caps=l == 0)
    y, z = arm[5]; slat(b, rect(y-.030, z-.030, y-.004, z+.014), -.06, .06, "alu", "#a9afb2")  # 앞 물받이


# ═════════ yard-booth: 기계 ═════════
B = UV["yard-booth"]


def vend(b, l, k, W, x0, x1, z0, z1, body, side):
    """음료 자판기. 진열창 안에 캔과 병이 서 있다(먼 단계는 같은 배치의 그림)"""
    D, H = .39, 1.83; c = .010 if l == 0 else 0; key = ("vend-a", "vend-b")[k]; dp = .085  # 진열창 깊이
    # 몸통: 옆, 뒤, 위와 창 둘레 앞판
    ext(b, [(-W/2, -D+dp+.002), (W/2, -D+dp+.002), (W/2, D), (-W/2, D)], "z", .06, H-.03, mat="paint", color=body, caps="lo")
    fx = W/2; y = -D; f = lambda a, z, c2, z2, m="paint", col=body, yy=0.: b.quad((a, y+yy, z), (c2, y+yy, z), (c2, y+yy, z2), (a, y+yy, z2), m, col)
    for a, z, c2, z2 in ((-fx+c, .06, fx-c, z0), (-fx+c, z1, fx-c, H-.03-c), (-fx+c, z0, x0, z1), (x1, z0, fx-c, z1)): f(a, z, c2, z2)
    for s in (-1, 1): b.quad(*[(s*fx-(s*c if q else 0), y+(0 if q else c), z) for q, z in ((1, .06), (0, .06), (0, H-.03), (1, H-.03))][::s], "paint", body); b.quad(*[(s*fx, yy, z) for yy, z in ((y+c, .06), (y+dp+.003, .06), (y+dp+.003, H-.03), (y+c, H-.03))][::s], "paint", body)
    b.box(W+.012, 2*D+.012, .030, (0, 0, H-.03), mat="paint", color="#d4d7d8" if k == 0 else "#2a2f33", bevel=.004 if l == 0 else 0)
    # 진열창
    yb = y+dp; b.quad((x0, y, z0), (x0, yb, z0), (x0, yb, z1), (x0, y, z1), "paint", side); b.quad((x1, yb, z0), (x1, y, z0), (x1, y, z1), (x1, yb, z1), "paint", side); b.quad((x0, y, z0), (x1, y, z0), (x1, yb, z0), (x0, yb, z0), "paint", side); b.quad((x0, yb, z1), (x1, yb, z1), (x1, y, z1), (x0, y, z1), "paint", side)
    R_, C = VEND["rows"], VEND["cols"]; cw, rh = (x1-x0)/C, (z1-z0)/R_
    if l == 0:
        b.quad((x0, yb, z0), (x1, yb, z0), (x1, yb, z1), (x0, yb, z1), "plastic", "#e4e9ec" if k == 0 else "#20262b")
        for r in range(R_):
            zs = z1-(r+.86)*rh; b.box(x1-x0, dp-.012, .06*rh, ((x0+x1)/2, (y+yb)/2+.006, zs), mat="alu", color="#b4bbbf"); b.box(x1-x0, .010, .13*rh, ((x0+x1)/2, y+.012, zs-.13*rh), mat="plastic", color="#eef1f1" if k == 0 else "#2f373d")
            for q in range(C):
                col, bottle = can_at(k, r, q); x = x0+(q+.5)*cw; zc = zs+.06*rh; h = (.66 if bottle else .46)*rh; rr = min(.030, .031 if not bottle else .027); yy = y+.045
                b.lathe([(rr, 0), (rr, h*.42), (rr, h*.70), (rr, h)] if not bottle else [(rr, 0), (rr, h*.72), (rr*.42, h*.90), (rr*.42, h*1.06)], 7, (x, yy, zc), mat="plastic" if bottle else "alu", color=col, caps="top", smooth=60)
                b.lathe([(rr+.0008, h*.30), (rr+.0008, h*.58)], 7, (x, yy, zc), mat="paper", color="#f4f3ee" if col != "#e8e6de" else "#b03028", caps="none", smooth=60)
                b.box(.034, .003, .016, (x, y+.0055, zs-.095*rh), mat="plastic", color="#cc3a2e" if (r*5+q*3+k) % 7 == 0 else "#3f7fd0", open="+y-z")
    else: b.quad((x0, yb-.03, z0), (x1, yb-.03, z0), (x1, yb-.03, z1), (x0, yb-.03, z1), "photo", "#d2d7da" if k == 0 else "#d9dcde", B[key])
    b.box(x1-x0-.02, .020, .014, ((x0+x1)/2, y+.030, z1-.014), mat="lamp", color="#f6f8f6", open="+z")
    b.quad((x0, y+.003, z0), (x1, y+.003, z0), (x1, y+.003, z1), (x0, y+.003, z1), "clear", "#e6eeee")
    # 돈 넣는 곳, 꺼내는 곳
    mx = (x1+fx)/2 if fx-x1 > .09 else x1-.06; pz = 1.08 if fx-x1 > .09 else z0-.20; pw = min(.11, max(.09, fx-x1-.03))
    b.box(pw, .012, .34, (mx, y-.004, pz-.12), mat="stainless", color="#c2c7ca", bevel=.003 if l == 0 else 0, open="+y" if l else "")
    if l < 2:
        e = y-.0105; b.quad((mx-.036, e, pz+.13), (mx+.036, e, pz+.13), (mx+.036, e, pz+.18), (mx-.036, e, pz+.18), "glass", "#1c3a33"); b.quad((mx-.034, e, pz+.075), (mx+.034, e, pz+.075), (mx+.034, e, pz+.088), (mx-.034, e, pz+.088), "dark", "#0c0d0e"); b.quad((mx-.006, e, pz+.015), (mx+.006, e, pz+.015), (mx+.006, e, pz+.050), (mx-.006, e, pz+.050), "dark", "#0c0d0e")
        b.box(.030, .014, .022, (mx, y-.017, pz-.045), mat="chrome", color="#c9ccce", bevel=.003 if l == 0 else 0)
    cx = (x0+x1)/2; b.box(.58, .012, .21, (cx, y-.003, .24), mat="plastic", color="#23272a", bevel=.004 if l == 0 else 0, open="+y" if l else ""); b.quad((cx-.25, y-.0095, .262), (cx+.25, y-.0095, .262), (cx+.25, y-.0095, .425), (cx-.25, y-.0095, .425), "dark", "#0b0c0d")
    if l == 0: b.box(.50, .006, .085, (cx, y-.0125, .335), (12, 0, 0), "plastic", "#31363a"); b.quad((-fx+.012, y-.0008, .60), (fx-.012, y-.0008, .60), (fx-.012, y-.0008, .604), (-fx+.012, y-.0008, .604), "dark", "#30353a"); b.cyl(.012, .008, (fx-.035, y, .72), (90, 0, 0), "chrome", "#c9ccce", 10, caps="top")
    b.box(W-.06, 2*D-.10, .062, (0, 0, 0), mat="dark", color="#26292b", open="+z-z")


@P("yard-booth", "vend-can", "M")
def _(b, l):
    """캔 음료 자판기: 폭 0.98. 몸통 색은 c"""
    vend(b, l, 0, .98, -.445, .345, .84, 1.70, "@#ffffff", "#e8ecee")


@P("yard-booth", "vend-glass", "M")
def _(b, l):
    """짙은 음료 자판기: 폭 0.86, 창이 넓다"""
    vend(b, l, 1, .86, -.395, .395, .92, 1.74, "#30363b", "#1a1f23")


@P("yard-booth", "vend-coffee", "S")
def _(b, l):
    """커피 자판기: 폭 0.66 높이 1.80"""
    W, D, H = .66, .33, 1.80; c = .010 if l < 2 else 0; br = "#51382a"
    b.box(W, 2*D, H-.06, (0, 0, .06), mat="paint", color=br, bevel=c); b.box(W-.06, 2*D-.08, .062, mat="dark", color="#26292b", open="+z-z")
    y = -D-.0015; b.box(W-.05, .008, .72, (0, -D, .98), mat="plastic", color="#2a1d16", open="+y"); b.quad((-.300, y-.004, .99), (.300, y-.004, .99), (.300, y-.004, 1.69), (-.300, y-.004, 1.69), "photo", "#ffffff", B["coffee"])
    b.box(.24, .008, .27, (-.12, -D, .58), mat="stainless", color="#bfc3c5", open="+y"); b.quad((-.215, y-.004, .605), (-.025, y-.004, .605), (-.025, y-.004, .825), (-.215, y-.004, .825), "dark", "#0e0b0a"); b.box(.15, .008, .30, (.19, -D, .565), mat="stainless", color="#c2c7ca", open="+y")
    if l < 2:
        e = y-.0045; b.quad((.145, e, .80), (.235, e, .80), (.235, e, .84), (.145, e, .84), "glass", "#1c3a33"); b.quad((.150, e, .74), (.230, e, .74), (.230, e, .752), (.150, e, .752), "dark", "#0c0d0e"); b.quad((.184, e, .665), (.196, e, .665), (.196, e, .70), (.184, e, .70), "dark", "#0c0d0e"); b.box(.05, .012, .03, (.19, -D-.010, .595), mat="chrome", color="#c9ccce")
        b.box(.17, .004, .16, (-.12, -D-.006, .665), (0, 0, 0), "clear", "#e6eeee", open="+y") if l == 0 else None; b.box(W-.08, .014, .014, (0, -D-.010, 1.715), mat="lamp", color="#fff3df", open="+y"); b.quad((-W/2+.02, y, .52), (W/2-.02, y, .52), (W/2-.02, y, .524), (-W/2+.02, y, .524), "dark", "#22160f")


def lock_unit(b, l, body):
    """무인 택배함 한 칸의 껍데기: 폭 0.50 깊이 0.55 높이 1.98, 앞으로 나온 처마"""
    b.box(.498, .55, 1.88, (0, 0, .08), mat="paint", color=body, open="-z"); b.box(.44, .48, .082, mat="dark", color="#26292b", open="+z-z")
    b.box(.50, .82, .035, (0, -.12, 1.98), mat="paint", color="#3a4147", bevel=.004 if l == 0 else 0); b.box(.44, .05, .012, (0, -.36, 1.969), mat="lamp", color="#f6f8f6", open="+z")


@P("yard-booth", "locker-main", "S")
def _(b, l):
    """무인 택배함의 조작부"""
    lock_unit(b, l, "#e6e9eb"); y = -.275; u = B["locker"]; b.box(.44, .010, .60, (0, y-.003, .98), mat="plastic", color="#cfd4d7", open="+y"); b.quad((-.205, y-.0085, .99), (.205, y-.0085, .99), (.205, y-.0085, 1.549), (-.205, y-.0085, 1.549), "photo", "#ffffff", u)
    b.quad((-.249, y-.0008, 1.74), (.249, y-.0008, 1.74), (.249, y-.0008, 1.95), (-.249, y-.0008, 1.95), "paint", "@#ffffff"); b.box(.40, .006, .74, (0, y-.001, .14), mat="paint", color="@#ffffff", open="+y")
    if l < 2: b.lathe([(.016, 0), (.020, .012), (.0, .016)], (12, 7)[l], (0, y, 1.64), (90, 0, 0), "glass", "#101417", "none")


@P("yard-booth", "locker-bay", "S")
def _(b, l):
    """무인 택배함의 문 여섯 짝 한 줄. 문 색은 c"""
    lock_unit(b, l, "#d5dadd"); y = -.275; z = .10
    for i, h in enumerate((.47, .33, .33, .25, .25, .20)):
        b.box(.474, .010, h-.012, (0, y-.001, z), mat="paint", color="@#ffffff", bevel=.003 if l == 0 else 0, open="+y" if l else "")
        if l < 2: b.box(.012, .014, .050, (.205, y-.010, z+h*.5-.03), mat="stainless", color=STEELD, open="+y"); b.quad((-.215, y-.0068, z+h-.052), (-.165, y-.0068, z+h-.052), (-.165, y-.0068, z+h-.030), (-.215, y-.0068, z+h-.030), "paper", "#f4f5f3")
        z += h


@P("yard-booth", "book-return", "S")
def _(b, l):
    """무인 도서 반납함: 둥근 어깨의 철제 함, 비스듬한 투입문. 폭 0.80 높이 1.28. 색은 c"""
    k = (5, 3, 1)[l]; prof = [(.30, .09), (.30, 1.10)]+[(.12+.18*math.cos(math.pi/2*i/k), 1.10+.18*math.sin(math.pi/2*i/k)) for i in range(1, k+1)]+[(-.10, 1.28), (-.30, 1.10), (-.30, .09)]
    c = "@#ffffff"; ext(b, prof, "x", -.40, .40, mat="paint", color=c, smooth=30); b.box(.74, .54, .092, mat="dark", color="#26292b", open="+z-z")
    with b.at((0, -.200, 1.19), (-42, 0, 0)): b.box(.62, .010, .185, (0, -.004, -.095), mat="stainless", color="#bfc4c7", bevel=.003 if l == 0 else 0, open="+y" if l else ""); b.box(.52, .012, .030, (0, -.012, -.070), mat="dark", color="#0c0d0e", open="+y"); l < 2 and b.box(.54, .028, .014, (0, -.018, -.040), mat="stainless", color=STEELD, bevel=.004 if l == 0 else 0)
    b.quad((-.27, -.3015, .78), (.27, -.3015, .78), (.27, -.3015, .996), (-.27, -.3015, .996), "sign", "#ffffff", B["return"])
    if l < 2:
        for x0, z0, x1, z1 in ((-.33, .16, .33, .165), (-.33, .69, .33, .695), (-.332, .16, -.327, .695), (.327, .16, .332, .695)): b.quad((x0, -.3008, z0), (x1, -.3008, z0), (x1, -.3008, z1), (x0, -.3008, z1), "dark", "#1a2530")
        b.cyl(.012, .008, (.26, -.30, .45), (90, 0, 0), "chrome", "#c9ccce", (12, 7)[l], caps="top")


@P("yard-booth", "post-box", "S")
def _(b, l):
    """우체통: 둥근 지붕의 붉은 함과 받침. 폭 0.44 높이 1.30"""
    k = (8, 4, 2)[l]; red = "#b3261e"; prof = [(-.22, .24), (.22, .24), (.22, 1.10)]+[(.22*math.cos(math.pi*i/(2*k)), 1.10+.15*math.sin(math.pi*i/(2*k))) for i in range(1, 2*k)]+[(-.22, 1.10)]
    ext(b, [(z, x) for x, z in prof], "y", -.19, .19, mat="paint", color=red, smooth=30)
    prof2 = [(x*1.045, z+(.012 if z > 1.09 else 0)) for x, z in prof if z > 1.05]; prof2 = [(.230, 1.06)]+prof2+[(-.230, 1.06)]; b.sweep([(-.008, -.205), (.008, -.205), (.008, .205), (-.008, .205)], [(x, 0, z) for x, z in prof2], True, True, "paint", "#98201a", up=(0, 1, 0), smooth=30) if l < 2 else None
    b.box(.30, .26, .24, (0, 0, .0), mat="paint", color="#3a3f42", open="+z-z"); b.box(.42, .36, .035, mat="concrete", color=CONC, bevel=.005 if l == 0 else 0)
    b.box(.30, .034, .016, (0, -.203, 1.075), (-14, 0, 0), "paint", "#98201a"); b.quad((-.13, -.1912, 1.02), (.13, -.1912, 1.02), (.13, -.1912, 1.06), (-.13, -.1912, 1.06), "dark", "#0c0d0e")
    b.quad((-.105, -.1912, .80), (.105, -.1912, .80), (.105, -.1912, .94), (-.105, -.1912, .94), "sign", "#ffffff", B["post"])
    if l < 2: [b.quad((x0, -.1908, z0), (x1, -.1908, z0), (x1, -.1908, z1), (x0, -.1908, z1), "dark", "#5a120e") for x0, z0, x1, z1 in ((-.18, .30, .18, .304), (-.18, .74, .18, .744), (-.182, .30, -.178, .744), (.178, .30, .182, .744))]; b.cyl(.012, .010, (.135, -.19, .52), (90, 0, 0), "chrome", "#c9ccce", (12, 7)[l], caps="top")


# ── 주차장 어귀 ──
@P("yard-booth", "pay-kiosk", "S")
def _(b, l):
    """무인 정산기: 폭 0.42 높이 1.52, 비스듬한 화면과 챙. 몸통 색은 c"""
    c = "@#ffffff"; prof = [(-.18, .04), (.18, .04), (.18, 1.46), (-.10, 1.46), (-.18, 1.20)]; ext(b, prof, "x", -.21, .21, mat="paint", color=c, smooth=10)
    b.box(.52, .46, .045, mat="concrete", color="#a29e95", bevel=.006 if l == 0 else 0); b.box(.46, .52, .030, (0, -.06, 1.47), mat="paint", color="#2c3136", bevel=.004 if l == 0 else 0)
    b.quad((-.165, -.1812, .73), (.165, -.1812, .73), (.165, -.1812, 1.19), (-.165, -.1812, 1.19), "photo", "#ffffff", B["pay"])
    d = Vector((0, .08, .26)).normalized(); o = Vector((0, -.1815, 1.205)); q = lambda x, t: (o+Vector((x, 0, 0))+d*t)[:]; b.quad(q(-.165, .015), q(.165, .015), q(.165, .245), q(-.165, .245), "photo", "#ffffff", B["screen"])
    if l < 2: b.box(.30, .030, .018, (0, -.195, .70), mat="stainless", color=STEELD); [b.quad((x0, -.1806, z0), (x1, -.1806, z0), (x1, -.1806, z1), (x0, -.1806, z1), "dark", "#3a3f42") for x0, z0, x1, z1 in ((-.18, .12, .18, .124), (-.18, .62, .18, .624), (-.182, .12, -.178, .624), (.178, .12, .182, .624))]; b.box(.32, .030, .012, (0, -.24, 1.461), mat="lamp", color="#f6f8f6", open="+z")
    if l == 0: b.cyl(.010, .008, (.14, -.18, .38), (90, 0, 0), "chrome", "#c9ccce", 10, caps="top"); [b.box(.24, .003, .006, (0, -.1815, .20+i*.022), mat="dark", color="#3a3f42") for i in range(5)]


@P("yard-booth", "gate-box", "S")
def _(b, l):
    """차단기 본체: 0.34 x 0.30 높이 1.06, 위에 경광등. 회전축은 앞면(-Y) 높이 0.92. 색은 c"""
    c = "@#ffffff"; b.box(.34, .30, .98, (0, 0, .04), mat="paint", color=c, bevel=.012 if l < 2 else 0, open="-z"); b.box(.36, .32, .035, (0, 0, 1.02), mat="paint", color="#2f3539", bevel=.006 if l == 0 else 0); b.box(.44, .40, .045, mat="concrete", color="#a29e95", bevel=.006 if l == 0 else 0)
    b.cyl(.062, .050, (0, -.15, .92), (90, 0, 0), "alu", "#5f676b", (18, 10, 6)[l], bevel=.006 if l == 0 else 0)
    b.lathe([(.040, 0), (.040, .030), (.036, .070), (.018, .088), (0, .090)] if l < 2 else [(.04, 0), (0, .09)], (14, 8, 5)[l], (.08, .04, 1.055), mat="lamp", color="#c8541c", caps="none", smooth=60)
    b.box(.26, .004, .055, (0, -.1505, .70), mat="retro", color="#c4322a", open="+y")
    if l < 2: [b.quad(*[(.1706, yy, z) for yy, z in ((y0, z0), (y1, z0), (y1, z1), (y0, z1))], "dark", "#4a4f52") for y0, z0, y1, z1 in ((-.115, .12, .115, .124), (-.115, .86, .115, .864), (-.117, .12, -.113, .864), (.113, .12, .117, .864))]; b.cyl(.010, .006, (.17, -.07, .50), (0, 90, 0), "chrome", "#c9ccce", (10, 6)[l], caps="top")
    if l == 0: b.quad((-.10, -.1508, .20), (.10, -.1508, .20), (.10, -.1508, .34), (-.10, -.1508, .34), "paper", "#e8c23a"); b.raw([(-.06, -.1512, .225), (.06, -.1512, .225), (0, -.1512, .325)], [[0, 1, 2]], "paper", "#1d1f21")


@P("yard-booth", "gate-arm", "XS", nominal=(3, .2, 1), stretch="x", ground=False)
def _(b, l):
    """차단기 팔: 알루미늄 각관에 붉고 흰 반사 띠. 왼끝(-X)이 회전축, 원점은 팔 가운데"""
    N = 8; h, d = .040, .022
    for i in range(N):
        a, e = (i/N, 0, .5), ((i+1)/N, 0, .5); ext(b, rect(-d, -h, d, h, .006 if l == 0 else 0), "x", 0, 0, a, e, "retro", ("#c4322a", "#ecebe6")[i % 2], caps="lo" if i == 0 else "hi" if i == N-1 else False)
    b.anchor(0, 0, .5); b.box(.26, .060, .100, (-.03, 0, 0), mat="alu", color="#5f676b", bevel=.006 if l == 0 else 0, center=True); b.anchor(1, 0, .5); b.box(.03, .052, .088, (.012, 0, 0), mat="rubber", color="#1d1f20", center=True)


@P("yard-booth", "gate-island", "XS", nominal=(5.8, .2, 1), stretch="x")
def _(b, l):
    """주차장 어귀 안전섬: 둥근 끝의 콘크리트 턱, 노란 칠. 폭 0.62 높이 0.18"""
    k = (6, 4, 2)[l]; r = .31; c = "#c39a34"; ring = lambda q, z: [((0 if m == 0 else 1), (r-q)*math.cos(math.radians(a)), (r-q)*math.sin(math.radians(a)), z) for m, a0 in ((1, -90), (0, 90)) for a in [a0+180*i/k for i in range(k+1)]]
    A, C, D = ring(0, 0), ring(0, .165), ring(.02, .18); n = len(A)
    for P0, P1 in ((A, C), (C, D)):
        for i in range(n): j = (i+1) % n; b.raw([p[1:] for p in (P0[i], P0[j], P1[j], P1[i])], [[0, 1, 2, 3]], "concrete", c, smooth=40, anchors=[(p[0], 0, .5) for p in (P0[i], P0[j], P1[j], P1[i])])
    b.raw([p[1:] for p in D], [list(range(n))], "concrete", "#a8a49a", anchors=[(p[0], 0, .5) for p in D])


# ── 부스 ──
def glass_wall(b, l, p, q, z0, z1, n, fr=.05, mat="clear", col="#dfe8e6", rail=None, c=DARK, y=None):
    """틀에 낀 유리 벽. p, q 는 (x,y), n 칸"""
    p, q = Vector((*p, 0)), Vector((*q, 0)); d = (q-p).normalized(); L = (q-p).length
    for z in (z0, z1): bar(b, (p.x, p.y, z), (q.x, q.y, z), fr, fr, "paint", c, caps=False)
    if rail and l < 2: bar(b, (p.x, p.y, rail), (q.x, q.y, rail), fr*.7, fr*.7, "paint", c, caps=False)
    for i in range(1, n): m = p+d*L*i/n; bar(b, (m.x, m.y, z0), (m.x, m.y, z1), fr*.8, fr*.8, "paint", c, up=(d.x, d.y, 0), caps=False)
    for i in range(n if l == 0 else 1):
        a, e = (p+d*(L*i/n), p+d*(L*(i+1)/n)) if l == 0 else (p, q); b.quad((a.x, a.y, z0), (e.x, e.y, z0), (e.x, e.y, z1), (a.x, a.y, z1), mat, col)


@P("yard-booth", "guard-booth", "M")
def _(b, l):
    """경비 초소: 1.9 x 1.9 높이 2.6, 허리 위는 유리, 푸른 띠와 평평한 처마"""
    W = .95; bv = .010 if l < 2 else 0; wh = "#e4e1d8"
    b.box(2.2, 2.2, .12, mat="concrete", color=CONC, bevel=.012 if l == 0 else 0)
    for x, y, w, d in ((0, -W+.03, 1.9, .06), (0, W-.03, 1.9, .06), (-W+.03, 0, .06, 1.78), (W-.03, 0, .06, 1.78)): b.box(w, d, .92, (x, y, .12), mat="panel", color=wh, open="-z")
    for x in (-W+.045, W-.045): [b.box(.09, .09, 2.24, (x, y, .12), mat="panel", color=wh, bevel=.004 if l == 0 else 0) for y in (-W+.045, W-.045)]
    for p, q in (((-W+.09, -W+.03), (W-.09, -W+.03)), ((W-.03, -W+.09), (W-.03, W-.09)), ((W-.09, W-.03), (-W+.09, W-.03)), ((-W+.03, W-.09), (-W+.03, -W+.09))): glass_wall(b, l, p, q, 1.06, 2.10, 2, .045, "clear", "#8fa5a6", c="#5b6468")
    b.box(1.92, 1.92, .20, (0, 0, 2.12), mat="paint", color="#25558f"); b.box(2.36, 2.36, .11, (0, 0, 2.32), mat="panel", color="#d3d0c7", bevel=bv); b.box(2.20, 2.20, .05, (0, 0, 2.43), mat="concrete", color="#9d9a92")
    b.quad((-.27, -W-.0115, 2.130), (.27, -W-.0115, 2.130), (.27, -W-.0115, 2.310), (-.27, -W-.0115, 2.310), "sign", "#ffffff", B["guard"])
    # 뒤 문, 안쪽 책상
    b.box(.78, .012, 1.96, (.30, W+.002, .14), mat="panel", color="#c9ccca", open="-y"); b.quad((.62, W+.0095, 1.10), (-.02, W+.0095, 1.10), (-.02, W+.0095, 2.02), (.62, W+.0095, 2.02), "glass", "#26323a")
    b.box(1.60, .50, .04, (0, -.62, .84), mat="wood", color="#b08d63"); b.box(1.76, 1.76, .02, (0, 0, .12), mat="rubber", color="#7b7f80")
    if l < 2: b.box(.44, .05, .30, (-.35, -.62, .96), mat="plastic", color="#1d2022"); b.box(.10, .10, .09, (-.35, -.60, .88), mat="plastic", color="#1d2022"); b.box(.44, .44, .06, (.10, -.10, .56), mat="fabric", color="#3a4248", bevel=.015 if l == 0 else 0); b.box(.42, .06, .46, (.10, .12, .70), mat="fabric", color="#3a4248", bevel=.015 if l == 0 else 0); b.cyl(.03, .40, (.10, -.10, .16), mat="galv", color="#6e7579", n=(10, 6)[l], caps="none"); b.cyl(.012, .05, (.62, W+.010, 1.06), (-90, 0, 0), "chrome", "#c9ccce", (10, 6)[l])
    b.box(.72, .30, .26, (-.30, .35, 2.48), mat="panel", color="#dfe1df", bevel=.01 if l == 0 else 0)  # 실외기
    if l == 0: b.tube([(W+.03, W-.12, 2.30), (W+.03, W-.12, .14)], .028, 8, "plastic", "#c9ccca")


@P("yard-booth", "atm-booth", "M")
def _(b, l):
    """현금 인출기 부스: 1.5 x 1.4 높이 2.45, 앞은 유리, 안에 기계 하나"""
    W, D = .75, .70; bv = .010 if l == 0 else 0; g = "#d6dadc"
    b.box(1.6, 1.5, .10, mat="concrete", color=CONC, bevel=bv); b.box(1.5, .06, 2.20, (0, D-.03, .10), mat="panel", color=g, open="-z")
    for s in (-1, 1): b.box(.06, 1.36, 2.20, (s*(W-.03), .02, .10), mat="panel", color=g, open="-z"); b.box(.07, .07, 2.20, (s*(W-.035), -D+.035, .10), mat="alu", color="#8f989c", bevel=.004 if l == 0 else 0)
    b.box(1.56, 1.50, .26, (0, 0, 2.24), mat="panel", color="#2c6a78", bevel=bv); b.box(1.40, 1.30, .02, (0, 0, .10), mat="tile", color="#8b8f8f"); b.box(1.2, .10, .014, (0, -.10, 2.226), mat="lamp", color="#f6f8f6", open="+z")
    b.quad((-.44, -.7515, 2.275), (.44, -.7515, 2.275), (.44, -.7515, 2.465), (-.44, -.7515, 2.465), "paint", "#eef0ef"); [b.quad((x-.02, -.752, 2.31), (x+.02, -.752, 2.31), (x+.02, -.752, 2.43), (x-.02, -.752, 2.43), "paint", "#2c6a78") for x in (-.3, -.2, -.1, 0, .1, .2, .3)] if l < 2 else None
    b.box(.72, .40, 1.62, (0, D-.27, .12), mat="plastic", color="#cfd4d7", bevel=.012 if l < 2 else 0); b.quad((-.33, D-.4715, .74), (.33, D-.4715, .74), (.33, D-.4715, 1.532), (-.33, D-.4715, 1.532), "photo", "#ffffff", B["atm"])
    glass_wall(b, l, (-W+.07, -D+.035), (.02, -D+.035), .14, 2.20, 1, .045, c="#8f989c"); glass_wall(b, l, (.06, -D+.035), (W-.07, -D+.035), .14, 2.20, 1, .045, c="#8f989c")
    if l < 2: b.tube([(.13, -D-.03, .85), (.13, -D-.03, 1.45)], .014, (8, 5)[l], "stainless", STEEL); [b.tube([(.13, -D-.03, z), (.13, -D+.03, z)], .008, 5, "stainless", STEEL) for z in (.92, 1.38)]


@P("yard-booth", "smoke-booth", "L")
def _(b, l):
    """유리 흡연 부스: 3.2 x 2.3 높이 2.9, 앞 가운데가 열려 있고 지붕에 배기 장치. 안에 기대는 가로대와 재떨이"""
    W, D = 1.6, 1.15; c = "#4a5156"; bv = .006 if l == 0 else 0
    b.box(3.4, 2.5, .10, mat="concrete", color=CONC, bevel=.012 if l == 0 else 0)
    for x in (-W, -.55, .55, W):
        for y in ((-D, D) if abs(x) > 1 else (-D,)): b.box(.08, .08, 2.42, (x, y, .10), mat="paint", color=c, bevel=bv, open="-z")
    for p, q, n in (((W, D), (-W, D), 3), ((-W, D), (-W, -D), 2), ((W, -D), (W, D), 2), ((-W, -D), (-.55, -D), 1), ((.55, -D), (W, -D), 1)):
        glass_wall(b, l, p, q, .22, 2.30, n, .045, c=c); a, e = Vector((*p, 0)), Vector((*q, 0)); o = Vector((e.y-a.y, a.x-e.x, 0)).normalized()*.004  # 눈높이 불투명 띠
        b.quad((a.x+o.x, a.y+o.y, 1.02), (e.x+o.x, e.y+o.y, 1.02), (e.x+o.x, e.y+o.y, 1.34), (a.x+o.x, a.y+o.y, 1.34), "plastic", "#dfe5e4"); b.quad((e.x-o.x, e.y-o.y, 1.02), (a.x-o.x, a.y-o.y, 1.02), (a.x-o.x, a.y-o.y, 1.34), (e.x-o.x, e.y-o.y, 1.34), "plastic", "#dfe5e4")
    b.box(3.46, 2.56, .16, (0, 0, 2.50), mat="paint", color="#565e63", bevel=.010 if l < 2 else 0); b.box(3.30, 2.40, .03, (0, 0, 2.66), mat="galv", color="#8d9396"); [b.box(1.6, .08, .014, (0, y, 2.487), mat="lamp", color="#f4f5ef", open="+z") for y in (-.5, .5)]
    b.quad((-.30, -1.2815, 2.502), (.30, -1.2815, 2.502), (.30, -1.2815, 2.658), (-.30, -1.2815, 2.658), "sign", "#ffffff", B["smoke"])
    # 배기 장치
    b.box(1.10, .80, .42, (.75, .30, 2.69), mat="panel", color="#dfe2e1", bevel=.012 if l == 0 else 0, open="-z")
    if l < 2: b.cyl(.26, .05, (.75, .30, 3.11), mat="galv", color="#6e7579", n=(20, 10)[l]); [b.box(.90, .006, .016, (.75, -.103, 2.76+i*(.045, .09)[l]), (25, 0, 0), "dark", "#5c6265") for i in range((7, 4)[l])]; b.tube([(.10, .30, 2.88), (.20, .30, 2.88)], .10, (12, 7)[l], "galv", "#9ba1a4", caps=False); b.tube([(.10, .30, 2.88), (-.05, .30, 2.88), (-.08, .30, 2.70)], .10, (12, 7)[l], "galv", "#9ba1a4")
    # 안: 기댐대, 재떨이 둘
    b.tube([(-1.3, .86, .98), (1.3, .86, .98)], .022, (10, 6, 4)[l], "stainless", STEEL); [b.tube([(x, .86, .10), (x, .86, .98)], .018, (8, 5, 3)[l], "stainless", STEEL, caps=False) for x in (-1.2, 0, 1.2)]
    for x in (-.75, .75): b.lathe([(.15, .10), (.15, .115), (.045, .125), (.045, .80), (.12, .84), (.125, .90), (.115, .90), (.10, .86), (0, .86)] if l < 2 else [(.05, .1), (.05, .8), (.12, .85), (.12, .9), (0, .88)], (16, 10, 6)[l], (x, .35, 0), mat="stainless", color=STEEL, caps="none", smooth=40)


# ── 정류장 쉼터와 유리 지붕 ──
@P("yard-booth", "stop-shelter", "L")
def _(b, l):
    """셔틀 정류장 쉼터: 폭 4.2 깊이 1.6 높이 2.55. 짙은 회색 틀, 뒤와 옆 유리, 나무 의자, 노선판, 처마 밑 등"""
    X, Y0, Y1 = 1.95, -.42, .66; bv = .006 if l == 0 else 0; c = "#454b4f"
    b.box(4.5, 1.95, .44, (0, .05, -.41), mat="concrete", color="#a8a49b", bevel=.012 if l == 0 else 0, open="-z")
    for x in (-X, X):
        for y in (Y0, Y1): b.box(.085, .085, 2.42, (x, y, .03), mat="paint", color=c, bevel=bv, open="-z+z"); l < 2 and b.box(.19, .19, .014, (x, y, .03), mat="galv", color="#6e7579"); l or [dome(b, (x+i*.07, y+j*.07, .044), "+z", .009, .010) for i in (-1, 1) for j in (-1, 1)]
        bar(b, (x, Y1, 2.40), (x, -.92, 2.46), .060, .085, "paint", c); glass_wall(b, l, (x, Y1-.04), (x, Y0+.04), .30, 2.14, 1, .040, c=c) if x < 0 else glass_wall(b, l, (x, Y0+.04), (x, Y1-.04), .30, 2.14, 1, .040, c=c)
        if l < 2: bar(b, (x, Y0, 2.05), (x, -.80, 2.42), .035, .035, "paint", c)
    glass_wall(b, l, (X-.04, Y1), (-X+.04, Y1), .30, 2.14, 3, .046, c=c)
    for y in (Y1, Y0): b.box(4.0, .070, .080, (0, y, 2.38), mat="paint", color=c, open="+x-x")
    # 지붕: 앞이 살짝 들린 얇은 판, 앞 물받이, 등
    with b.at((0, -.02, 2.475), (-1.7, 0, 0)):
        b.box(4.36, 1.86, .036, mat="paint", color="#7d8589", bevel=.004 if l == 0 else 0); b.box(4.42, .040, .100, (0, -.945, -.050), mat="paint", color="#51585c", bevel=bv); b.box(4.42, .060, .085, (0, .945, -.050), mat="paint", color="#51585c")
        for x in (-2.19, 2.19): b.box(.034, 1.86, .080, (x, 0, -.040), mat="paint", color="#51585c")
        if l < 2: [b.box(.050, 1.80, .050, (x, 0, -.050), mat="paint", color="#6b7276", open="+z") for x in (-1.3, 0, 1.3)]
        b.box(2.4, .085, .018, (0, -.35, -.018), mat="lamp", color="#f4f5ef", open="+z")
    if l < 2: b.tube([(2.05, .90, 2.42), (2.05, .90, .06)], .028, (9, 6)[l], "galv", "#8d9396")
    # 의자
    if l < 2: [b.box(2.9, .086, .032, (0, .17+i*.100, .445), mat="wood", color=(WOOD, WOOD2)[i % 2], bevel=.004 if l == 0 else 0) for i in range(4)]
    else: b.box(2.9, .39, .032, (0, .32, .445), mat="wood", color=WOOD)
    for x in (-1.25, 0, 1.25): b.box(.050, .38, .036, (x, .32, .409), mat="paint", color=c); b.box(.050, .050, .380, (x, .32, .03), mat="paint", color=c, open="-z+z"); l or b.box(.15, .15, .012, (x, .32, .03), mat="galv", color="#6e7579")
    if l < 2: [b.tube(spline([(x, .16, .477), (x, .17, .66), (x, .25, .69), (x, .42, .69), (x, .47, .477)], (2, 1)[l]), .012, (7, 5)[l], "stainless", STEEL, caps=False) for x in (-.46, .46)]
    # 노선판
    b.box(.94, .050, 1.12, (1.28, .605, .86), mat="paint", color=c, bevel=bv); b.quad((.85, .5785, .88), (1.71, .5785, .88), (1.71, .5785, 1.847), (.85, .5785, 1.847), "sign", "#ffffff", B["route"])


@P("yard-booth", "canopy-glass", "M", nominal=(3.0, .2, 1), stretch="x", ao=.8)
def _(b, l):
    """유리 캐노피: 네 기둥, 강관 보, 비치는 유리 지붕. 깊이 1.9 높이 2.62, 폭은 늘어난다"""
    c = "#454b4f"; bv = .005 if l == 0 else 0
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.05
        for y in (-.80, .80): b.box(.090, .090, 2.47+y*.04, (x, y, 0), mat="paint", color=c, bevel=bv, open="-z"); l < 2 and b.box(.20, .20, .014, (x, y, 0), mat="galv", color="#6e7579"); l or [dome(b, (x+i*.075, y+j*.075, .014), "+z", .010, .012) for i in (-1, 1) for j in (-1, 1)]
        bar(b, (x, -1.0, 2.44), (x, 1.0, 2.52), .060, .110, "paint", c)
    zt = lambda y: 2.48+y*.040
    for y in ((-.95, -.48, 0, .48, .95) if l < 2 else (-.95, 0, .95)): slat(b, rect(y-.020, zt(y)+.055, y+.020, zt(y)+.095), 0, 0, "paint", "#5b6266", caps=l == 0)
    b.raw([(-.03, -1.02, zt(-1.02)+.102), (.03, -1.02, zt(-1.02)+.102), (.03, 1.02, zt(1.02)+.102), (-.03, 1.02, zt(1.02)+.102)], [[0, 1, 2, 3]], "clear", "#dfe8e6", anchors=[(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)])
    for f in ((.25, .5, .75) if l == 0 else (.5,)): b.anchor(f, 0, .5); bar(b, (0, -1.02, zt(-1.02)+.108), (0, 1.02, zt(1.02)+.108), .030, .012, "alu", "#a9afb2")
    slat(b, rect(1.02, zt(1.02)+.02, 1.10, zt(1.02)+.10, .006 if l == 0 else 0), -.03, .03, "galv", "#7d8487")
    if l < 2: b.anchor(1, 0, .5); b.tube([(-.05, 1.06, zt(1.0)+.03), (-.05, .86, 2.30), (-.05, .86, .06)], .026, (8, 5)[l], "galv", "#8d9396", caps=False)


@P("yard-booth", "outlet-post", "XS")
def _(b, l):
    """야외 콘센트 기둥: 0.18 x 0.14 높이 0.72, 덮개 밑에 콘센트"""
    b.box(.18, .14, .68, (0, 0, .02), mat="stainless", color="#8f9598", bevel=.008 if l == 0 else 0, open="-z"); b.box(.21, .17, .030, (0, 0, .70), mat="paint", color=DARK, bevel=.005 if l == 0 else 0); b.box(.24, .20, .022, mat="galv", color="#6e7579")
    b.quad((-.065, -.0712, .42), (.065, -.0712, .42), (.065, -.0712, .55), (-.065, -.0712, .55), "sign", "#ffffff", B["plug"])
    if l < 2: b.box(.150, .040, .010, (0, -.088, .565), (24, 0, 0), "plastic", "#5a6165"); b.box(.10, .004, .05, (0, -.071, .20), mat="paint", color="#d9b92f", open="+y")


@P("yard-booth", "util-box", "S")
def _(b, l):
    """건물 옆 통신, 전기 함: 폭 1.10 깊이 0.48 높이 1.32, 두 짝 문, 위아래 살창, 콘크리트 받침"""
    c = "@#ffffff"; b.box(1.22, .60, .12, (0, 0, 0), mat="concrete", color=CONC, bevel=.010 if l == 0 else 0, open="-z")
    b.box(1.10, .46, 1.16, (0, 0, .12), mat="paint", color=c, bevel=.006 if l == 0 else 0, open="-z"); b.box(1.16, .54, .040, (0, -.010, 1.28), mat="paint", color=c, bevel=.006 if l == 0 else 0)
    if l == 2:
        b.quad((-.004, -.2312, .14), (.004, -.2312, .14), (.004, -.2312, 1.26), (-.004, -.2312, 1.26), "dark", "#2a2d2f"); return
    for s in (-1, 1):
        b.box(.525, .010, 1.10, (s*.2695, -.234, .15), mat="paint", color=c, bevel=.003 if l == 0 else 0, open="+y")
        for z in (.24, 1.04):
            for k in range((6, 3)[l]): h = (.026, .052)[l]; b.quad((s*.27-.15, -.2396, z+k*h), (s*.27+.15, -.2396, z+k*h), (s*.27+.15, -.2396, z+k*h+h*.42), (s*.27-.15, -.2396, z+k*h+h*.42), "dark", "#3a3e40")
    b.box(.030, .022, .13, (.045, -.248, .66), mat="stainless", color=STEEL, bevel=.004 if l == 0 else 0, open="+y")
    b.quad((-.40, -.2397, .76), (-.24, -.2397, .76), (-.24, -.2397, .88), (-.40, -.2397, .88), "plastic", "#d9b92f")
    if l == 0:
        for s in (-1, 1):
            for z in (.30, .72, 1.14): b.cyl(.009, .07, (s*.535, -.240, z), mat="galv", color=GREY, n=6)


# ═════════ 묶기 ═════════
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]; fams = [a for a in args if a in GROUPS]; ids = [a for a in args if a not in GROUPS]
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/yardkit"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    show = "--preview" in sys.argv; sys.argv = sys.argv[:1]
    for fam in fams or list(GROUPS):
        kitlib.PARTS[:] = [p for p in GROUPS[fam] if not ids or p.id in ids]
        if not kitlib.PARTS: continue
        name = fam+"-atlas.webp"; build(fam, nominal=NOMINAL, preview=show, extra={"atlas": name} if os.path.exists(os.path.join(ROOT, "kit", name)) else None)

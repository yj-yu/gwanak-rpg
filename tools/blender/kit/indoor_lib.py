"""실내 부품(indoor*) 공통 도구. 묶음별 부품은 indoor_seat.py, indoor_desk.py, indoor_store.py, indoor_fix.py, indoor_small.py 에 있고 indoor.py 가 묶는다.

실내 물건은 가까이에서 본다. 그래서 다음을 지킨다.
- 판은 실제 두께(18~25mm), 모서리는 1~2mm 만 눕힌다. 관은 실제 지름(19~25mm)
- 쇠는 실내라 녹슬지 않는다: 분체 도장은 "panel", 크롬과 스테인리스는 "chrome", "stainless", 알루미늄은 "alu", 사출물은 "plastic"
- 바닥 물건의 원점은 바닥 가운데, 벽 물건은 벽 면(y=0), 천장 물건은 천장 면(z=0)에서 아래로 매달린다. 앞은 -Y(게임 +Z)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib
from kitlib import *
from street import _lathe2, _tube2, pipe, _round  # 각이 적은 관도 둥글게 이어 준다

sin, cos, pi, rad = math.sin, math.cos, math.pi, math.radians


class Tree:
    """AO 광선: 뒤에서 맞은 면(판 속에 박힌 다리 끝처럼 다른 덩어리 안에서 쏜 광선)은 지나간다"""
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
_bake, WORN = kitlib.bake, [MAT[k] for k in ("paint", "galv", "iron", "copper", "rust", "concrete", "granite", "brick", "asphalt", "rock", "soil", "bark", "plaster", "moss", "carpaint")]


def bake(b, p, nominal=(1, 1, 1)):
    """닳음 값을 쓰지 않는 재질(사출물, 분체 도장, 크롬, 천, 나무)은 0 으로 맞춰 같은 정점을 합친다. 모양은 그대로고 파일이 가벼워진다"""
    d = _bake(b, p, nominal); v = d["v"]; v[~np.isin(v[:, 13] % 1000, WORN), 9] = 0
    k = np.round(v*np.array([2e4]*3+[90]*3+[255]*3+[31, 63]+[65535]*2+[1, 255])).astype(np.int64); _, idx, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()[d["i"].ravel()]
    order = np.full(len(idx), -1); n = 0; out = np.empty(len(inv), int)
    for i, q in enumerate(inv):
        if order[q] < 0: order[q] = n; n += 1
        out[i] = order[q]
    w = np.empty((n, v.shape[1])); use = order >= 0; w[order[use]] = v[idx[use]]; d["v"], d["i"] = w, out.reshape(-1, 3); return d


kitlib.bake = bake
GROUPS, NOMINAL, INFO = {}, {}, {}


def P(group, id, size="S", nominal=None, tint="", use="", **kw):
    """묶음을 정해 부품을 등록한다. tint: 놓을 때 준 색(c)을 받는 곳과 권하는 색, use: 놓는 법(목록 문서에 적힌다). nominal 은 기준 크기(폭, 높이, 깊이)"""
    def deco(fn):
        assert id not in INFO, f"이름이 겹친다: {id}"; kw.setdefault("smooth", 50); keep = kitlib.PARTS[:]; kitlib.PARTS.clear(); part(id, size, **kw)(fn); p = kitlib.PARTS.pop(); kitlib.PARTS[:] = keep
        GROUPS.setdefault(group, []).append(p); INFO[id] = {"group": group, "doc": " ".join((fn.__doc__ or "").split()), "tint": tint, "use": use, "stretch": p.stretch}
        if nominal: NOMINAL[id] = (nominal[0], nominal[2], nominal[1])  # (폭, 높이, 깊이) 로 받아 블렌더 축(x, y, z)으로
        return fn
    return deco


# ── 색 ─────────────────────────
BLACK, CHAR, GREY, LGREY, SILVER = "#1c1d1f", "#2c2e31", "#7d8184", "#b9bcbd", "#c3c7c9"
CHROME, STEEL, ALU = "#d2d5d7", "#c6cacc", "#b6babc"
WHITE, IVORY = "#e9e9e6", "#e4dfd3"
BEECH, BEECHD, OAK, OAKD, WALNUT, MAPLE = "#cfa77a", "#b98d5f", "#bd9463", "#a07a4d", "#6b4a33", "#d8b98f"
TINT = "@#ffffff"


# ── 모양 도구 ─────────────────────────
class warp:
    """with warp(b, fn): 안에서 만든 점을 fn(x,y,z)->(x,y,z) 로 휜다"""
    def __init__(s, b, fn): s.b, s.fn = b, fn
    def __enter__(s): s.i = len(s.b.v); return s.b
    def __exit__(s, *e): s.b.v[s.i:] = [tuple(s.fn(*p)) for p in s.b.v[s.i:]]


def outline(w, d, r=0, n=3, stx=False, sty=False):
    """모서리 둥근 네모 둘레(반시계): (x, y, anchor x, anchor y). r 은 수 또는 (앞, 뒤). stx, sty 면 네 귀가 양 끝에 붙어 늘어나고 w, d 는 더하는 길이다. stx=(0,.5) 처럼 붙을 자리를 줄 수 있다"""
    rf, rb = r if isinstance(r, tuple) else (r, r); out = []; X = stx if isinstance(stx, tuple) else (0., 1.); Y = sty if isinstance(sty, tuple) else (0., 1.)
    for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        q = rb if sy > 0 else rf; A = X[sx > 0] if stx else .5; B = Y[sy > 0] if sty else .5
        if q < 2e-4 or n < 1: out.append((sx*w/2, sy*d/2, A, B)); continue
        for i in range(n+1): t = rad(a+90*i/n); out.append((sx*(w/2-q)+q*cos(t), sy*(d/2-q)+q*sin(t), A, B))
    return out


def body(b, w, d, levels, r=0, n=3, at=(0, 0, 0), rot=(0, 0, 0), mat="plastic", color="#888888", caps="both", stx=False, sty=False, smooth=None, capc=None, capm=None, botc=None):
    """둘레를 쌓은 덩어리(판, 방석, 상자). levels 는 아래에서 위로 (안으로 들인 양, z[, 그 위 띠의 색[, 그 위 띠의 재질[, 위아래 anchor]]]).
    caps: both, top, bottom, none. capc, capm 은 윗면의 색과 재질, botc 는 밑면의 색"""
    rf, rb = r if isinstance(r, tuple) else (r, r); R = []
    for L in levels:
        i = L[0]; az = L[4] if len(L) > 4 else b._anchor[1]; o = outline(w-2*i, d-2*i, (max(rf-i, .0006 if rf > 2e-4 else 0), max(rb-i, .0006 if rb > 2e-4 else 0)), n, stx, sty)
        R.append(([(x, y, L[1]) for x, y, *_ in o], [(A if stx else b._anchor[0], az, B if sty else b._anchor[2]) for _, _, A, B in o]))
    k = len(R[0][0])
    with b.at(at, rot):
        for i in range(len(R)-1):
            L = levels[i]; c = (L[2] if len(L) > 2 else None) or color; m = (L[3] if len(L) > 3 else None) or mat
            b.raw(R[i][0]+R[i+1][0], [[j, (j+1) % k, k+(j+1) % k, k+j] for j in range(k)], m, c, smooth, anchors=R[i][1]+R[i+1][1])
        if caps in ("both", "bottom"): b.raw(R[0][0], [list(range(k))[::-1]], levels[0][3] if len(levels[0]) > 3 and levels[0][3] else mat, botc or (levels[0][2] if len(levels[0]) > 2 else None) or color, smooth, anchors=R[0][1])
        if caps in ("both", "top"): b.raw(R[-1][0], [list(range(k))], capm or mat, capc or color, smooth, anchors=R[-1][1])
    return b


def slab(b, w, d, t, at=(0, 0, 0), r=0, e=.0012, n=2, rot=(0, 0, 0), mat="wood", color=BEECH, edge=None, edgemat=None, caps="both", stx=False, sty=False, under=None):
    """얇은 판: 두께 t, 귀 둥글림 r, 모서리 눕힘 e, 옆 띠(엣지) 색 edge, 밑면 색 under. at 은 밑면 가운데"""
    if b.lod == 2 or e <= 0: return body(b, w, d, [(0, 0, edge, edgemat), (0, t)], r if b.lod < 2 else 0, n, at, rot, mat, color, caps, stx, sty, capc=color, botc=under)
    L = [(e, 0, edge, edgemat), (0, e, edge, edgemat), (0, t-e, edge, edgemat), (e, t)]
    if b.lod == 1: L = [(0, 0, edge, edgemat), (0, t-e, edge, edgemat), (e, t)]
    return body(b, w, d, L, r, n, at, rot, mat, color, caps, stx, sty, capc=color, botc=under)


def cushion(b, w, d, h, at=(0, 0, 0), r=.05, n=3, rot=(0, 0, 0), mat="fabric", color=TINT, crown=.012, seam=True, pipec=None, bottom=True, soft=.018, stx=False, sty=False):
    """천을 씌운 방석: 옆면이 살짝 부풀고 위가 도톰하다. 위 테두리에 박음선. at 은 밑면 가운데"""
    l = b.lod; mn = min(1. if stx else w, 1. if sty else d); s = min(soft, h*.45, mn*.2); c = color; mn = min(mn, .6)  # 늘어나는 쪽의 w, d 는 더하는 길이라 크기로 치지 않는다
    if l == 2:  # 윗면은 가운데 점을 둔 부채꼴: 네 귀의 그늘이 온 면으로 번지지 않는다
        n = 1 if max(r if isinstance(r, tuple) else (r,)) > .02 else 0; body(b, w, d, [(.004, 0), (0, h-s*.6), (s*.8, h+crown*.5)], r, n, at, rot, mat, c, "bottom" if bottom else "none", stx, sty)
        o = outline(w-s*1.6, d-s*1.6, tuple(max(.0006, q-s*.8) for q in r) if isinstance(r, tuple) else max(.0006, r-s*.8) if r > 2e-4 else 0, n, stx, sty); X = stx if isinstance(stx, tuple) else (0., 1.); Y = sty if isinstance(sty, tuple) else (0., 1.); k = len(o); z = b._anchor[1]
        with b.at(at, rot): b.raw([(x, y, h+crown*.5) for x, y, *_ in o]+[(0, 0, h+crown)], [[i, (i+1) % k, k] for i in range(k)], mat, c, 60, anchors=[(A if stx else b._anchor[0], z, B if sty else b._anchor[2]) for *_, A, B in o]+[(sum(X)/2 if stx else b._anchor[0], z, sum(Y)/2 if sty else b._anchor[2])])
        return b
    if l == 1: L = [(.004, 0), (0, h*.45), (.002, h-s*.7), (s*.7, h), (s*.7+mn*.16, h+crown)]
    else:
        dk = pipec or shade(c, .55); L = [(.005, 0), (.0005, s*.35), (0, h*.45), (.001, h-s*.85)]
        if seam: L += [(.0035, h-s*.72, dk), (.0035, h-s*.62)]
        L += [(s*.35, h-s*.18), (s*1.1, h), (s*1.1+mn*.10, h+crown*.62), (s*1.1+mn*.24, h+crown)]
    return body(b, w, d, L, r, n, at, rot, mat, c, "both" if bottom else "top", stx, sty)


def shade(c, k):
    """색을 k 배 어둡게(밝게). 물들이는 표시(@)는 남긴다"""
    t = isinstance(c, str) and c.startswith("@"); v = np.clip(srgb(c)*k, 0, 1); s = "#%02x%02x%02x" % tuple(int(round(x*255)) for x in v); return "@"+s if t else s


def shell(b, fn, xs, ys, t, mat="plastic", color=TINT, back=None, rim=None, round=(0, 0), skip=(), smooth=70, backmat=None):
    """얇은 판 곡면(사출 좌판, 성형 합판). fn(x,y)->(X,Y,Z) 가 보이는 면(dx x dy 쪽), 두께 t 는 그 뒤로. xs, ys 는 눈금.
    round: 네 귀를 둥글릴 반지름(x 쪽, y 쪽. 눈금 단위). 귀 안에 든 둘레 점을 타원 호 위로 옮긴다. ((앞 rx, ry), (뒤 rx, ry)) 도 된다. skip: 뚫을 칸 (i, j)"""
    nx, ny = len(xs), len(ys); eps = 1e-4; F, B = [], []; rr = round if isinstance(round[0], tuple) else (round, round)
    def snap(x, y):
        x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]; sx = 1 if x-x0 < x1-x else -1; sy = 1 if y-y0 < y1-y else -1; rx, ry = rr[0 if sy > 0 else 1]
        if rx <= 0 or ry <= 0: return x, y
        u = (x-x0 if sx > 0 else x1-x)/rx; v = (y-y0 if sy > 0 else y1-y)/ry
        if u >= 1 or v >= 1 or (u > 1e-6 and v > 1e-6): return x, y
        a = pi/2*((1-v)/2 if u <= 1e-6 else .5+u/2); u, v = 1-cos(a), 1-sin(a); return (x0+u*rx if sx > 0 else x1-u*rx), (y0+v*ry if sy > 0 else y1-v*ry)
    for j in range(ny):
        for i in range(nx):
            x, y = xs[i], ys[j]
            if i in (0, nx-1) or j in (0, ny-1): x, y = snap(x, y)
            p = Vector(fn(x, y)); dx = Vector(fn(x+eps, y))-Vector(fn(x-eps, y)); dy = Vector(fn(x, y+eps))-Vector(fn(x, y-eps)); m = dx.cross(dy)
            m = m.normalized() if m.length > 1e-16 else Vector((0, 0, 1)); F.append(p[:]); B.append((p-m*t)[:])
    on = lambda i, j: 0 <= i < nx-1 and 0 <= j < ny-1 and (i, j) not in skip; q = lambda i, j: j*nx+i; N = nx*ny; f, g, h = [], [], []
    for j in range(ny-1):
        for i in range(nx-1):
            if not on(i, j): continue
            a, c, d, e = q(i, j), q(i+1, j), q(i+1, j+1), q(i, j+1); f.append([a, c, d, e]); g.append([e, d, c, a])
            for (u, v), (di, dj) in (((a, c), (0, -1)), ((c, d), (1, 0)), ((d, e), (0, 1)), ((e, a), (-1, 0))):
                if not on(i+di, j+dj): h.append([u, N+u, N+v, v])
    b.raw(F, f, mat, color, smooth); b.raw(B, g, backmat or mat, back or color, smooth); b.raw(F+B, h, mat, rim or back or color, smooth); return b


def grid(w, k, r=0, fine=False, at0=False):
    """-w/2(at0 이면 0)부터 눈금 k 칸. r 은 귀 반지름: 귀 안에 눈금을 하나(fine 이면 둘) 둔다"""
    a = [-w/2+w*i/k for i in range(k+1)] if not r else [-w/2]+([-w/2+r*.38] if fine else [])+[-w/2+r+(w-2*r)*i/(k-2) for i in range(k-1)]+([w/2-r*.38] if fine else [])+[w/2]
    return [x+w/2 for x in a] if at0 else a


def lines(w, k, r=None):
    """-w/2 부터 w/2 까지 눈금. r 을 주면 첫 칸과 끝 칸이 r"""
    if r is None: return [-w/2+w*i/k for i in range(k+1)]
    m = w-2*r; return [-w/2]+[-w/2+r+m*i/(k-2) for i in range(k-1)]+[w/2]


def bar(b, a, c, w, h, mat="panel", color=GREY, up=(0, 0, 1), caps=True, bev=0., smooth=None):
    """두 점을 잇는 각관이나 각재. w 가로, h 세로(up 쪽)"""
    q = bev if b.lod == 0 else 0; p = [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)] if not q else [(-w/2+q, -h/2), (w/2-q, -h/2), (w/2, -h/2+q), (w/2, h/2-q), (w/2-q, h/2), (-w/2+q, h/2), (-w/2, h/2-q), (-w/2, -h/2+q)]
    return b.sweep(p, [a, c], True, caps, mat, color, up, smooth=smooth)


def ext(b, prof, axis="x", o0=0., o1=0., A0=None, A1=None, mat="panel", color="#888888", caps=True, smooth=None):
    """단면을 축 방향으로 민다. x: (y,z), y: (z,x), z: (x,y) 평면에서 반시계. A0, A1 은 두 끝이 붙는 자리(anchor x, z, y), o0, o1 은 그 자리에서 잰 거리"""
    n = len(prof); a = sum(prof[i][0]*prof[(i+1) % n][1]-prof[(i+1) % n][0]*prof[i][1] for i in range(n))
    if a < 0: prof = prof[::-1]
    if o1 < o0 and (A0 is None or A0 == A1): o0, o1, A0, A1 = o1, o0, A1, A0
    put = {"x": lambda o, u, v: (o, u, v), "y": lambda o, u, v: (v, o, u), "z": lambda o, u, v: (u, v, o)}[axis]; A0 = A0 or b._anchor; A1 = A1 or A0
    V = [put(o0, u, v) for u, v in prof]+[put(o1, u, v) for u, v in prof]; F = [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]
    if caps in (True, "both", "lo"): F.append(list(range(n))[::-1])
    if caps in (True, "both", "hi"): F.append([n+i for i in range(n)])
    return b.raw(V, F, mat, color, smooth, anchors=[A0]*n+[A1]*n)


def rod(b, a, c, r, n=None, mat="panel", color=GREY, caps=True):
    n = n or (8, 6, 4)[b.lod]; return b.tube([a, c], r, n, mat, color, caps=caps)


def bent(b, pts, r, mat="panel", color=GREY, n=None, fillet=.03, seg=None, loop=False, caps=True, up=(1, 0, 0)):
    """굽은 관: 꺾이는 곳마다 반지름 fillet 으로 둥글게 굽힌다"""
    n = n or (8, 6, 4)[b.lod]; return pipe(b, fillets(pts, fillet, (3, 1, 0)[b.lod] if seg is None else seg, loop), r, n, up, mat=mat, color=color, loop=loop, caps=caps)


def fillets(pts, r, seg=3, loop=False):
    """꺾은 선의 모서리를 호로 바꾼 점 목록. seg 0 이면 그대로, 1 이면 귀를 한 번 자른다"""
    P = [Vector(p) for p in pts]; n = len(P); out = []
    if seg < 1: return [p[:] for p in P]
    for i, p in enumerate(P):
        if not loop and i in (0, n-1): out.append(p[:]); continue
        a, c = P[i-1]-p, P[(i+1) % n]-p; la, lc = a.length, c.length; a, c = a.normalized(), c.normalized(); ang = a.angle(c)
        if ang > pi-.02: out.append(p[:]); continue
        t = min(r/math.tan(ang/2), la*.49, lc*.49); rr = t*math.tan(ang/2); o = p+(a+c).normalized()*(rr/sin(ang/2)); u, v = p+a*t-o, p+c*t-o; w = u.angle(v)
        for k in range(seg+1):
            s = k/seg; out.append((o+(u*sin((1-s)*w)+v*sin(s*w))/sin(w))[:] if w > 1e-4 else p[:])
    return out


def dome(b, at, d="-y", r=.005, h=.0022, mat="stainless", color="#a9adaf", n=6):
    """나사 머리. 가까운 단계에만"""
    if b.lod: return
    rot = {"-y": (90, 0, 0), "+y": (-90, 0, 0), "+x": (0, 90, 0), "-x": (0, -90, 0), "+z": (0, 0, 0), "-z": (180, 0, 0)}[d] if isinstance(d, str) else d
    _lathe2(b, [(r, 0), (r*.7, h)], n, at, rot, mat, color, "top", smooth=60)


def foot(b, at, r=.013, h=.012, color=BLACK):
    """바닥에 닿는 고무 발"""
    if b.lod < 2: b.cyl(r, h, at, mat="rubber", color=color, n=(8, 5)[b.lod], caps="top" if b.lod else "both")


def face(b, x0, z0, x1, z1, y, mat="sign", color="#ffffff", uv=None):
    """앞(-Y)을 보는 네모 한 장"""
    return b.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), mat, color, uv)


def groove(b, x0, z0, x1, z1, y, w=.003, color="#3a3d3f", mat="dark"):
    """앞면의 줄눈 테두리(문짝, 서랍의 틈). 가는 네모 넷"""
    for a in ((x0, z0, x1, z0+w), (x0, z1-w, x1, z1), (x0, z0+w, x0+w, z1-w), (x1-w, z0+w, x1, z1-w)): face(b, a[0], a[1], a[2], a[3], y, mat, color)


def caster(b, at, a=0, r=.025, w=.018, gap=.007, color=BLACK, hood=True, wheel="#26282a"):
    """바퀴 한 벌: 두 줄 바퀴와 덮개. at 은 바닥 자리, a 는 방향(도)"""
    l = b.lod
    with b.at(at, (0, 0, a)):
        if l == 2: b.box(2*w+gap, 2*r*.86, 2*r*.92, (0, 0, 0), mat="plastic", color=wheel, open="+z-z"); return
        if l == 1: b.cyl(r, 2*w+gap, (-(w+gap/2), 0, r), (0, 90, 0), "plastic", wheel, 7); return
        for s in (-1, 1):
            x = s*gap/2; b.lathe([(r, 0), (r, w*.72), (r*.62, w)], 9, (x, 0, r), (0, 90*s, 0), "plastic", wheel, "top")
        if hood:
            b.lathe([(r*.80, 0), (r*.80, w*1.5)], 6, (-(w*.75), 0, r*1.28), (0, 90, 0), "plastic", color, "both", start=0); b.cyl(.0055, r*.95, (0, 0, r*1.7), mat="chrome", color="#9a9ea1", n=6, caps="none")
    return b


def star(b, R=.31, z=.088, color=BLACK, mat="plastic", a0=-90, wheel=True, wr=.025, hub=.036, w0=.044, w1=.030):
    """바퀴 달린 오발 받침. R 은 가운데에서 바퀴까지"""
    l = b.lod
    for i in range(5):
        a = a0+72*i
        with b.at((0, 0, 0), (0, 0, a)):
            k = (3, 2, 2)[l]; rg = []
            for q in range(k):
                t = q/(k-1); x = hub*.6+(R+.012-hub*.6)*t; w = w0+(w1-w0)*t; top = z+.034*(1-t)**1.25+.006; low = z-.022+.010*t
                rg.append([(x, -w/2, low), (x, w/2, low), (x, w/2*.92, top-.008), (x, w*.26, top), (x, -w*.26, top), (x, -w/2*.92, top-.008)] if l == 0 else [(x, -w/2, low), (x, w/2, low), (x, w*.36, top), (x, -w*.36, top)] if l == 1 else [(x, -w/2, low), (x, w/2, low), (x, 0, top)])
            n = len(rg[0]); V = [p for r_ in rg for p in r_]; b.raw(V, [[i_*n+j, i_*n+(j+1) % n, (i_+1)*n+(j+1) % n, (i_+1)*n+j] for i_ in range(k-1) for j in range(n)]+[[(k-1)*n+j for j in range(n)]], mat, color, 60)
            if wheel: caster(b, (R, 0, 0), 25+97*i, wr)
    b.lathe([(hub, z-.022), (hub, z+.030), (hub*.80, z+.042)], (12, 8, 5)[l], mat=mat, color=color, caps="both")
    return b


def leaf(b, pts, mat, color, uv, two=True):
    """그림판에서 오린 카드(네 점, 반시계)"""
    return b.quad(*pts, mat=mat, color=color, uv=uv, two=two)


def veneer(b, x0, z0, x1, z1, y, uv, color=TINT, back=False, tw=.30, th=.74, put=None):
    """세로 나뭇결 무늬목 면(그림판의 wood 칸을 좌우로 뒤집어 잇는다). 앞(-Y)을 본다, back 이면 뒤. put(x,z)->(x,y,z) 로 다른 면에도 붙인다"""
    put = put or (lambda x, z: (x, y, z)); cut = lambda a, c, t: [a]+[k*t for k in range(math.floor(a/t)+1, math.ceil(c/t)) if a+1e-4 < k*t < c-1e-4]+[c]
    if b.lod == 2: tw, th = max(tw, (x1-x0)*2.01), max(th, (z1-z0)*2.01)
    X, Z = cut(x0, x1, tw), cut(z0, z1, th)
    for i in range(len(X)-1):
        for j in range(len(Z)-1):
            a, c, d, e = X[i], X[i+1], Z[j], Z[j+1]; m, n = math.floor((a+c)/2/tw), math.floor((d+e)/2/th); u = [t/tw-m for t in (a, c)]; v = [t/th-n for t in (d, e)]
            if m % 2: u = [1-t for t in u]
            U_ = [uv[0]+(uv[2]-uv[0])*t for t in u]; V_ = [uv[1]+(uv[3]-uv[1])*t for t in v]
            if back: b.quad(put(c, d), put(a, d), put(a, e), put(c, e), "photo", color, (U_[1], V_[0], U_[0], V_[1]))
            else: b.quad(put(a, d), put(c, d), put(c, e), put(a, e), "photo", color, (U_[0], V_[0], U_[1], V_[1]))
    return b


def _grain(b, i0, k, segs, P_, S_, cell, off, loft=True):
    """i0 부터 만든 띠 면들에 나뭇결 자리를 준다: 가로는 둘레 길이, 세로(결)는 길이 방향"""
    u0, v0, u1, v1 = cell; U_ = lambda p: u0+(u1-u0)*min(1, off+p/.30); V_ = lambda s: v0+(v1-v0)*min(1, .06+s/.88); flip = b.stack[-1].determinant() < 0
    for i in range(segs):
        for j in range(k):
            a, c, d, e = U_(P_[j]), U_(P_[j+1]), V_(S_[i]), V_(S_[i+1]); q = [(a, d), (a, e), (c, e), (c, d)] if loft else [(a, d), (c, d), (c, e), (a, e)]; b.uvs[i0+i*k+j] = q[::-1] if flip else q
    for f in range(i0+segs*k, len(b.f)): n = len(b.f[f]); b.uvs[f] = [(U_(.02+.012*cos(2*pi*t/n)), V_(.05+.012*sin(2*pi*t/n))) for t in range(n)]


def wsweep(b, prof, path, cell, color=TINT, up=(0, 0, 1), caps=True, smooth=50, off=.1):
    """결이 길이를 따라가는 나무 막대(의자 다리, 등받이 널). cell 은 그림판의 wood 칸"""
    i0 = len(b.f); b.sweep(prof, path, True, caps, "photo", color, up, smooth=smooth); k = len(prof); P_, S_ = [0], [0]
    for j in range(k): P_.append(P_[-1]+math.dist(prof[j], prof[(j+1) % k]))
    for i in range(1, len(path)): S_.append(S_[-1]+math.dist(path[i], path[i-1]))
    _grain(b, i0, k, len(path)-1, P_, S_, cell, off); return b


def wbar(b, a, c, w, h, cell, color=TINT, up=(0, 0, 1), caps=True, bev=0., off=.1):
    q = bev if b.lod == 0 else 0; p = [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)] if not q else [(-w/2+q, -h/2), (w/2-q, -h/2), (w/2, -h/2+q), (w/2, h/2-q), (w/2-q, h/2), (-w/2+q, h/2), (-w/2, h/2-q), (-w/2, -h/2+q)]
    return wsweep(b, p, [a, c], cell, color, up, caps, off=off)


def wlathe(b, prof, n, at, rot, cell, color=TINT, caps="both", off=.1):
    """결이 길이를 따라가는 둥근 나무 다리"""
    i0 = len(b.f); b.lathe(prof, n, at, rot, "photo", color, caps); r = max(p[0] for p in prof); S_ = [0]
    for i in range(1, len(prof)): S_.append(S_[-1]+math.dist(prof[i], prof[i-1]))
    _grain(b, i0, n, len(prof)-1, [2*pi*r*j/n for j in range(n+1)], S_, cell, off, False); return b


def frac(x): return x-math.floor(x)
def lerp(a, c, t): return a+(c-a)*t
def smoothstep(a, c, x): t = max(0., min(1., (x-a)/(c-a))); return t*t*(3-2*t)


def curve(pts):
    """(s, 값) 목록을 매끄럽게 잇는 함수(단조 3차). 단면과 폭을 길이로 줄 때 쓴다"""
    xs = [p[0] for p in pts]; ys = [np.asarray(p[1], float) for p in pts]; n = len(xs); d = [(ys[i+1]-ys[i])/(xs[i+1]-xs[i]) for i in range(n-1)]
    m = [d[0]]+[(d[i-1]+d[i])/2 for i in range(1, n-1)]+[d[-1]]
    def f(x):
        if x <= xs[0]: return ys[0]+m[0]*(x-xs[0])
        if x >= xs[-1]: return ys[-1]+m[-1]*(x-xs[-1])
        i = max(k for k in range(n-1) if xs[k] <= x); h = xs[i+1]-xs[i]; t = (x-xs[i])/h; a, c = ys[i], ys[i+1]
        return a*(2*t**3-3*t*t+1)+m[i]*h*(t**3-2*t*t+t)+c*(3*t*t-2*t**3)+m[i+1]*h*(t**3-t*t)
    return f


def path_xy(pts, r=.05, div=5):
    """옆에서 본 단면(y,z)의 꺾은 선을 둥글려 길이로 매긴 함수와 전체 길이를 돌려준다: f(s) -> (y, z)"""
    P = fillets([(0, y, z) for y, z in pts], r, div); L = [0]
    for i in range(1, len(P)): L.append(L[-1]+(Vector(P[i])-Vector(P[i-1])).length)
    def f(s):
        s = max(-.01, min(L[-1]+.01, s)); i = 0
        while i < len(L)-2 and s > L[i+1]: i += 1
        t = (s-L[i])/max(1e-9, L[i+1]-L[i]); return tuple(P[i][k]+(P[i+1][k]-P[i][k])*t for k in (1, 2))
    return f, L[-1]

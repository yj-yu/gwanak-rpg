"""자동차 묶음(kit/cars.kit.gz): 상표 없는 한국 도로 차급. 실제 차종을 베끼지 않고 차급의 평균 치수와 비율로 새로 그렸다.

만드는 법
1. 옆 윤곽, 위 윤곽, 단면을 곡선으로 적은 표(car(...))로 성긴 제어 격자를 짠다(cage).
2. 블렌더 서브디비전(캐트멀 클라크 극한면, 접힌 모서리 포함)으로 다듬어 점과 법선을 얻는다(dense).
3. 그 면을 평면으로 펼쳐 문 틈, 창, 등, 그릴 선을 긋고(Sheet) 선을 따라 정확히 잘라 삼각형으로 채운다. 법선은 다듬은 면에서 그대로 가져오므로
   성긴 단계에서도 빛이 매끈하게 흐른다. 단계는 같은 선을 성기게 표본할 뿐이라 윤곽이 튀지 않는다.
4. 등 안쪽, 그릴 살, 손잡이, 거울, 와이퍼, 실내, 바퀴 집을 얹는다. 바퀴와 실내는 여러 차가 나눠 쓰는 따로 된 부품이다.

좌표는 이 파일 안에서 (s 앞이 +, x 왼쪽이 +, z 위). 블렌더로 나갈 때 (x, -s, z), 게임에서 (x, z, s).
안 쓰는 uv 칸에 조각 번호(1~4 는 문 0~3)와 역할 번호(1 앞등, 2 뒷등, 3 제동등, 4 방향등, 5 후진등)를 적어 두면 fleet-kit.js 가 문과 등을 나눠 쓴다.
    /opt/blender/venv/bin/python tools/blender/kit/cars.py [부품id ...] [--nopreview]
"""
import math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt, tessellate_polygon
import kitlib
from kitlib import Builder, MAT, CLEAR, part, rrect

# ── 곡선 ─────────────────────────────────────────────
lerp = lambda a, b, t: a+(b-a)*t
x2 = lambda a, b: a[..., 0]*b[..., 1]-a[..., 1]*b[..., 0]
rad = math.radians


def ncs(xs, ys):
    """자연 3차 스플라인(C2). xs 는 오름차순, 밖은 끝 기울기로 잇는다"""
    x = np.asarray(xs, float); y = np.asarray(ys, float); n = len(x)
    if n == 2: return lambda q: y[0]+(y[1]-y[0])*(np.asarray(q, float)-x[0])/(x[1]-x[0])
    h = np.diff(x); A = np.zeros((n, n)); r = np.zeros(n); A[0, 0] = A[-1, -1] = 1
    for i in range(1, n-1): A[i, i-1], A[i, i], A[i, i+1] = h[i-1], 2*(h[i-1]+h[i]), h[i]; r[i] = 6*((y[i+1]-y[i])/h[i]-(y[i]-y[i-1])/h[i-1])
    m = np.linalg.solve(A, r); g0 = (y[1]-y[0])/h[0]-h[0]*m[1]/6; g1 = (y[-1]-y[-2])/h[-1]+h[-1]*m[-2]/6
    def f(q):
        q = np.asarray(q, float); i = np.clip(np.searchsorted(x, q)-1, 0, n-2); t = q-x[i]; k = h[i]
        v = y[i]+((y[i+1]-y[i])/k-k*(2*m[i]+m[i+1])/6)*t+m[i]*t*t/2+(m[i+1]-m[i])*t**3/(6*k)
        return np.where(q < x[0], y[0]+(q-x[0])*g0, np.where(q > x[-1], y[-1]+(q-x[-1])*g1, v))
    return f


def fn(pts):
    p = sorted(pts); return ncs([a for a, _ in p], [b for _, b in p])


def rail(pts, ts):
    """3D 점들을 지나는 매끈한 곡선에서 호 길이 비율 ts 자리"""
    P = np.array(pts, float)
    if len(P) == len(ts) and len(P) > 8: return P
    c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); f = [ncs(c, P[:, k]) for k in range(P.shape[1])]
    q = np.linspace(0, c[-1], 400); D = np.stack([g(q) for g in f], 1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(D, axis=0), axis=1))]); t = np.interp(np.asarray(ts)*L[-1], L, q)
    return np.stack([g(t) for g in f], 1)


def _cr(p0, p1, p2, p3, t):
    d = lambda a, b: max(1e-6, np.linalg.norm(b-a))**.5; t0 = 0; t1 = d(p0, p1); t2 = t1+d(p1, p2); t3 = t2+d(p2, p3); q = t1+(t2-t1)*t
    a1 = (t1-q)/(t1-t0)*p0+(q-t0)/(t1-t0)*p1; a2 = (t2-q)/(t2-t1)*p1+(q-t1)/(t2-t1)*p2; a3 = (t3-q)/(t3-t2)*p2+(q-t2)/(t3-t2)*p3
    b1 = (t2-q)/(t2-t0)*a1+(q-t0)/(t2-t0)*a2; b2 = (t3-q)/(t3-t1)*a2+(q-t1)/(t3-t1)*a3; return (t2-q)/(t2-t1)*b1+(q-t1)/(t2-t1)*b2


def smooth(pts, n=8, closed=False):
    """2D 점들을 지나는 매끈한 선(원심형 캣멀롬). 점의 셋째 값이 0 이면 그 자리는 꺾인다. 닫힌 선은 첫 점을 끝에 다시 적는다"""
    P = [tuple(p[:2]) for p in pts]; hard = [len(p) > 2 and p[2] == 0 for p in pts]
    if closed:
        if not any(hard):
            m = len(P); out = []
            for i in range(m): a, b, c, d = (np.array(P[(i+q) % m]) for q in (-1, 0, 1, 2)); out += [_cr(a, b, c, d, t/n) for t in range(n)]
            return np.array(out+[out[0]])
        i = hard.index(True); P = P[i:]+P[:i+1]; hard = hard[i:]+hard[:i+1]
    out = []; idx = [i for i in range(len(P)) if hard[i] or i in (0, len(P)-1)]
    for a, b in zip(idx, idx[1:]):
        Q = [np.array(p) for p in P[a:b+1]]
        if len(Q) == 2: out += [Q[0]+(Q[1]-Q[0])*t/n for t in range(n)]; continue
        Q = [2*Q[0]-Q[1]]+Q+[2*Q[-1]-Q[-2]]
        for i in range(1, len(Q)-2): out += [_cr(Q[i-1], Q[i], Q[i+1], Q[i+2], t/n) for t in range(n)]
    return np.array(out+[np.array(P[-1])])


def circle(cx, cz, r, a0=0, a1=360, n=48, sq=2.0):
    """원호. sq 를 키우면 네모에 가까워진다"""
    out = []
    for i in range(n+1): t = rad(a0+(a1-a0)*i/n); c, s = math.cos(t), math.sin(t); g = (abs(c)**sq+abs(s)**sq)**(-1/sq); out.append((cx+r*c*g, cz+r*s*g))
    return out


def rr(x0, x1, z0, z1, r, n=5):
    out = []
    for cx, cz, a in ((x1-r, z1-r, 0), (x0+r, z1-r, 90), (x0+r, z0+r, 180), (x1-r, z0+r, 270)): out += [(cx+r*math.cos(rad(a+90*i/n)), cz+r*math.sin(rad(a+90*i/n))) for i in range(n+1)]
    return np.array(out+[out[0]])


def area(P): x, y = P[:-1, 0], P[:-1, 1]; X, Y = P[1:, 0], P[1:, 1]; return float((x*Y-X*y).sum()/2)


def pdist(P, Q):
    """점들 P 에서 꺾은선 Q 까지 거리"""
    a = Q[:-1]; d = Q[1:]-a; l = np.maximum((d*d).sum(1), 1e-14); t = np.clip(((P[:, None]-a[None])*d[None]).sum(2)/l, 0, 1); return np.linalg.norm(a[None]+d[None]*t[..., None]-P[:, None], axis=2).min(1)


def inset(P, d):
    """닫힌 선을 안으로 d 만큼(음수면 밖으로) 옮긴다. 뾰족한 귀에서 꼬인 점은 버린다"""
    P = np.asarray(P, float); Q = P[:-1]; s = 1 if area(P) > 0 else -1; e = np.roll(Q, -1, 0)-Q; e = e/np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-12); n = np.stack([-e[:, 1], e[:, 0]], 1)*s; m = np.roll(n, 1, 0)
    b = m+n; l = np.maximum((b*b).sum(1)/2, .25); O = Q+b/l[:, None]*d; ok = pdist(O, P) > abs(d)*.96; O = O[ok]; return np.concatenate([O, O[:1]])


def inopen(p, d):
    """가운데(첫 좌표 0)에서 열린 선을 거울로 닫아 안으로 d 만큼 옮긴 뒤 다시 반만 돌려준다"""
    p = np.asarray(p, float); C = np.concatenate([p, (p*np.array([-1, 1]))[::-1][1:]]); I = inset(C, d); h = clip(I, (0, 9), (0, -9)) if area(I) > 0 else clip(I[::-1], (0, 9), (0, -9)); h = h[:-1]; m = len(h); z = [i for i in range(m) if abs(h[i][0]) < 1e-6]
    r = next(i for i in z if abs(h[(i+1) % m][0]) > 1e-6); L = np.array([h[(r+i) % m] for i in range(m)]); e = max(i for i in range(m) if abs(L[i][0]) < 1e-6); L = L[:e+1]; return L if (L[0][1] > L[-1][1]) == (p[0][1] > p[-1][1]) else L[::-1]


def clip(P, p, q):
    """닫힌 선에서 p→q 의 왼쪽만 남긴다"""
    p, q = np.array(p, float), np.array(q, float); out = []; side = lambda v: x2(q-p, v-p)
    for a, b in zip(P[:-1], P[1:]):
        u, v = side(a), side(b)
        if u >= 0: out.append(a)
        if u*v < 0: out.append(a+(b-a)*u/(u-v))
    return np.array(out+[out[0]]) if out else None


# ── 제어 격자 ─────────────────────────────────────────
# 옆면은 밑단부터 벨트까지 NK 단, 윗면은 벨트부터 가운데까지 NQ 단. 길이로는 트렁크 ND, 객실 NC, 보닛 NH 칸
NK, NQ, ND, NC, NH, LV = 6, 7, 3, 10, 4, 4
NV, NU, SUB = NK+NQ, ND+1+NC+1+NH, 2**LV
# 앞뒤 범퍼의 평면 곡선: 모서리(0)에서 가운데(1). x 비율과 앞으로 나온 정도. HA HB HC 는 보닛 단면의 x 비율, 앞뒤 자리, 높이
FA, FB = [1, .935, .85, .745, .625, .425, .21, 0], [0, .27, .53, .725, .855, .955, .99, 1]
RA, RB = [1, .945, .87, .77, .645, .435, .215, 0], [0, .33, .62, .805, .905, .972, .995, 1]
HA, HB, HC = [1, .955, .885, .80, .705, .48, .24, 0], [0, .10, .27, .46, .64, .87, .97, 1], [0, .30, .56, .74, .85, .955, .99, 1]


def cage(d):
    g = lambda k, v: np.array(d.get(k, v), float); fa, fb, ra, rb, ha, hb, hc = g("fa", FA), g("fb", FB), g("ra", RA), g("rb", RB), g("ha", HA), g("hb", HB), g("hc", HC); da, db, dc = g("da", ha), g("db", hb), g("dc", hc)
    A = np.zeros((NU+1, NV+1, 3)); F = np.zeros((NQ+1, NK+1, 3)); R = np.zeros((NQ+1, NK+1, 3)); td, th, tc = g("td", [0, .30, .70, 1]), g("th", [0, .27, .56, .82, 1]), g("tc", np.linspace(0, 1, NC+1))
    s0, s1, s2, s3 = d["belt_s"]; ca = rail(d["cant"], tc); tb = (ca[:, 0]-ca[0, 0])/(ca[-1, 0]-ca[0, 0]) if d.get("tb") else tc; sb = np.concatenate([lerp(s0, s1, td), lerp(s1+.05, s2-.05, tb), lerp(s2, s3, th)]); W = fn(d["plan"])
    for k in range(NK+1):
        s = d["rc"][k]+(sb-s0)/(s3-s0)*(d["fc"][k]-d["rc"][k]); t = np.array(d["rows"][k], float); A[:, k] = np.stack([s, W(s)+ncs(t[:, 0], t[:, 1])(s), ncs(t[:, 0], t[:, 2])(s)], 1)
    am, r0, zc = d.get("flare", (0, 1, 0))
    for ax in d["axles"]:
        for k in range(1, 6): A[:, k, 1] += am*np.exp(-((np.hypot(A[:, k, 0]-ax, A[:, k, 2]-zc)-r0)/.17)**2)
    for P, prof, a, b, i in ((F, d["fp"], fa, fb, NU), (R, d["rp"], ra, rb, 0)):
        for k in range(NK+1): c, o = A[i, k], prof[k]; P[:, k] = np.stack([c[0]+(o[0]-c[0])*b, c[1]*a, c[2]+(o[1]-c[2])*b*b*(3-2*b)], 1)
    dk, ho, ce = rail(d["deck"], td), rail(d["hood"], th), rail(d["cab"], tc)
    for n, u0, ts, C, (a0, b0, c0), (a1, b1) in ((NH, NU-NH, th, ho, (ha, hb, hc), (fa, fb)), (ND, 0, 1-td, dk, (da, db, dc), (ra, rb))):
        for i in range(n+1):
            e = ts[i]**2*(3-2*ts[i]); B = A[u0+i, NK].copy(); a, b, c = lerp(a0, a1, e), lerp(b0, b1, e), lerp(c0, b1*b1*(3-2*b1), e); A[u0+i, NK:] = np.stack([B[0]+(C[i, 0]-B[0])*b, B[1]*a, B[2]+(C[i, 1]-B[2])*c], 1)
    A[NU, NK:] = F[:, NK]; A[0, NK:] = R[:, NK]; bul, (lx, lz), p = d.get("bulge", .016), d.get("ledge", (.020, .012)), d.get("crown", 2.4)
    for i in range(NC+1):
        u = ND+1+i; B, C, O = A[u, NK], ca[i], ce[i]; k = min(1, max(0, C[2]-B[2])/.12); G = np.array([B[0]+(C[0]-B[0])*.04, B[1]-lx, B[2]+lz]); m = lerp(G, C, .5); m[1] += bul*k; A[u, NK+1], A[u, NK+2], A[u, NK+3] = G, m, C
        for j, f in ((NK+5, .66), (NK+6, .33), (NV, 0.)): A[u, j] = (O[0]+(C[0]-O[0])*f**2.1, C[1]*f, O[1]+(C[2]-O[1])*f**p)
        q = lerp(A[u, NK+3], A[u, NK+5], d.get("cantw", .26)); q[2] += (O[1]-C[2])*.10+.006*k; A[u, NK+4] = q
    for f in d.get("tweak", ()): f(A, F, R)
    return A, F, R


def dense(A, F, R, creases):
    """캐트멀 클라크 극한면을 칸마다 SUB 등분해 돌려준다. {판: (점, 법선)}"""
    V, ix, faces, uv = [], {}, [], []; nu, nv, nq, nk = A.shape[0]-1, A.shape[1]-1, F.shape[0]-1, F.shape[1]-1
    def vid(p):
        k = tuple(np.round(p, 6)); i = ix.get(k)
        if i is None: i = ix[k] = len(V); V.append((p[1], -p[0], p[2]))
        return i
    for sg in (1, -1):
        m = np.array([1, sg, 1])
        for P, off, flip in ((A, 0, 1), (F, 100, 1), (R, 200, 0)):
            for i in range(P.shape[0]-1):
                for j in range(P.shape[1]-1):
                    q = [(i, j), (i+1, j), (i+1, j+1), (i, j+1)][::-1 if bool(flip) != (sg < 0) else 1]; faces.append([vid(P[a]*m) for a in q]); uv.append([(off+a[0]+(0 if sg > 0 else 1000), a[1]) for a in q])
    me = bpy.data.meshes.new("cage"); me.from_pydata(V, [], faces); me.uv_layers.new(name="uv").data.foreach_set("uv", np.array([c for f in uv for c in f], float).ravel()); cr = {}
    for P, pts, w in creases:
        P = {"A": A, "F": F, "R": R}[P]
        for sg in (1, -1):
            I = [vid(P[a]*np.array([1, sg, 1])) for a in pts]
            for n, (a, b) in enumerate(zip(I, I[1:])): cr[(min(a, b), max(a, b))] = w[n] if hasattr(w, "__len__") else w
    if cr: me.attributes.new("crease_edge", "FLOAT", "EDGE").data.foreach_set("value", [cr.get((min(e.vertices), max(e.vertices)), 0.) for e in me.edges])
    ob = bpy.data.objects.new("cage", me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = LV; m.uv_smooth = "NONE"; m.use_limit_surface = True; m.quality = 5
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); M = ev.to_mesh(); n = len(M.vertices); get = lambda c, k, w, t=float: (lambda a: (c.foreach_get(k, a), a)[1])(np.empty(len(c)*w, t))
    co = get(M.vertices, "co", 3).reshape(-1, 3); no = get(M.vertex_normals, "vector", 3).reshape(-1, 3); li = get(M.loops, "vertex_index", 1, int); q = get(M.uv_layers[0].data, "uv", 2).reshape(-1, 2); out = {}
    for name, off, a, b in (("A", 0, nu, nv), ("F", 100, nq, nk), ("R", 200, nq, nk)):
        s = (q[:, 0] >= off-.01) & (q[:, 0] <= off+a+.01); I = np.round((q[s, 0]-off)*SUB).astype(int); J = np.round(q[s, 1]*SUB).astype(int); P = np.empty((a*SUB+1, b*SUB+1, 3)); N = P.copy(); v = li[s]; P[I, J] = co[v]; N[I, J] = no[v]
        out[name] = (np.stack([-P[..., 1], P[..., 0], P[..., 2]], -1), np.stack([-N[..., 1], N[..., 0], N[..., 2]], -1))
    ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return out


class Skin:
    """다듬은 차체 면. 펼친 평면: X 는 뒤 가운데에서 옆을 지나 앞 가운데까지의 길이(m), Y 는 밑단에서 지붕 가운데까지의 길이"""
    def __init__(k, d):
        k.d = d; A, F, R = cage(d); k.D = dense(A, F, R, d.get("creases", ())); a, f, r = (k.D[n][0] for n in "AFR"); L = lambda P: np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        k.nu, k.nv = a.shape[0]-1, a.shape[1]-1; k.nq, k.nk = f.shape[0]-1, f.shape[1]-1
        k.U = np.mean([L(a[:, j]) for j in range(2*SUB, 6*SUB+1, SUB)], 0); k.V = np.mean([L(a[int(k.nu*q)]) for q in (.42, .55, .62)], 0); k.Qf, k.Qr = (np.mean([L(P[:, j]) for j in range(SUB, 6*SUB, SUB)], 0) for P in (f, r))
        k.X1, k.Y1, k.Yt = k.U[-1], k.V[k.nk], k.V[-1]; k.VV, k.TT, k.tri = [], [], []
        for n in "AFR":
            P = k.D[n][0]; o, w = len(k.VV), P.shape[1]; k.VV += [Vector(p) for p in P.reshape(-1, 3)]
            for i in range(P.shape[0]-1):
                for j in range(w-1): a, b, c, e = o+i*w+j, o+(i+1)*w+j, o+(i+1)*w+j+1, o+i*w+j+1; k.TT += [(a, b, c), (a, c, e)]; k.tri += [(n, i, j, 0), (n, i, j, 1)]
        k.bv = BVHTree.FromPolygons(k.VV, k.TT); k.W = {}; m = int(k.nu*.45)
        for n in "FR":
            P = k.D[n][0][::-1]; A = k.D["A"][0]; A = (A[::-1] if n == "F" else A)[1:m]; U = (k.U[::-1] if n == "F" else k.U)[1:m]; k.W[n] = (np.concatenate([P, A[:, :k.nk+1]], 0), np.concatenate([(k.X1+k.Qf[::-1]) if n == "F" else -k.Qr[::-1], U]))
    def flat(k, n, i, j):
        g = lambda T, q: float(np.interp(q, np.arange(len(T)), T)); return (g(k.U, i) if n == "A" else k.X1+g(k.Qf, i) if n == "F" else -g(k.Qr, i)), g(k.V, j)
    def cast(k, o, d):
        h = k.bv.ray_cast(Vector(o), Vector(d))
        if h[0] is None: return None
        n, i, j, u = k.tri[h[2]]; a, b, c = (k.VV[x] for x in k.TT[h[2]]); e0, e1, e2 = b-a, c-a, h[0]-a; p, q, r, s, t = e0.dot(e0), e0.dot(e1), e1.dot(e1), e2.dot(e0), e2.dot(e1); den = p*r-q*q or 1e-18; v, w = (r*s-q*t)/den, (p*t-q*s)/den
        return k.flat(n, i+(v+w if u == 0 else v), j+(w if u == 0 else v+w))
    def near(k, p): n, i, j, u = k.tri[k.bv.find_nearest(Vector(p))[2]]; return k.flat(n, i+.5, j+.5)
    def side(k, s, z):
        for q in np.arange(z, z+.5, .004):  # 밑단보다 아래면 그만큼 밖으로 늘린다
            h = k.cast((s, 3, q), (0, -1, 0))
            if h: return h[0], h[1]-(q-z)
        return k.near((s, 1, z))
    def top(k, s, x): return k.cast((s, x, 9), (0, 0, -1)) or k.near((s, x, 1))
    def front(k, x, z): return k.cast((9, x, z), (-1, 0, 0)) or k.near((2, x, z))
    def back(k, x, z): return k.cast((-9, x, z), (1, 0, 0)) or k.near((-2, x, z))
    def wrap(k, n, a, z):
        """앞(F)이나 뒤(R) 가운데에서 둘레로 a 미터, 높이 z 인 자리"""
        C, X = k.W[n]; vv = k.V[:k.nk+1]; Z = C[:, :, 2]; i = np.clip((Z < z).sum(1)-1, 0, k.nk-1); r = np.arange(len(C)); t = np.clip((z-Z[r, i])/(Z[r, i+1]-Z[r, i]+1e-12), 0, 1); S = C[r, i, :2]*(1-t[:, None])+C[r, i+1, :2]*t[:, None]
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]); return float(np.interp(a, L, X)), float(np.interp(a, L, vv[i]*(1-t)+vv[i+1]*t))
    def map(k, view, p):
        if view == "flat": return tuple(p[:2])
        if view == "uv": return k.flat("A", p[0]*SUB, p[1]*SUB)
        if view in ("Fq", "Rq"): return k.flat(view[0], p[0]*SUB, p[1]*SUB)
        if view in "FR": return k.wrap(view, *p[:2])
        if view in ("top", "front", "back"):  # x 가 0 이면 정확히 가운데 선에 붙인다
            i = 1 if view == "top" else 0; q = list(p[:2]); c = q[i] < 1e-6; q[i] = max(q[i], 2e-4); X, Y = getattr(k, view)(*q)
            return (X, Y) if not c else (X, k.Yt) if 0 <= X <= k.X1 and Y > k.Y1 else (k.X1+k.Qf[-1] if X > k.X1/2 else -k.Qr[-1], Y)
        return getattr(k, view)(*p[:2])
    def at(k, X, Y):
        """펼친 평면 자리의 점과 법선"""
        X = np.asarray(X, float); Y = np.asarray(Y, float); P = np.empty(X.shape+(3,)); N = P.copy(); j = np.interp(Y, k.V, np.arange(len(k.V))); I = lambda x, T: np.interp(x, T, np.arange(len(T)))
        for n, m, i in (("A", (X >= -2e-6) & (X <= k.X1+2e-6), I(X, k.U)), ("F", X > k.X1+2e-6, I(X-k.X1, k.Qf)), ("R", X < -2e-6, I(-X, k.Qr))):
            if not m.any(): continue
            G, H = k.D[n]; a, b = i[m], np.clip(j[m], 0, G.shape[1]-1); i0 = np.clip(a.astype(int), 0, G.shape[0]-2); j0 = np.clip(b.astype(int), 0, G.shape[1]-2); u = (a-i0)[:, None]; v = (b-j0)[:, None]
            for S, O in ((G, P), (H, N)): O[m] = (S[i0, j0]*(1-u)+S[i0+1, j0]*u)*(1-v)+(S[i0, j0+1]*(1-u)+S[i0+1, j0+1]*u)*v
        return P, N/np.linalg.norm(N, axis=-1, keepdims=True)
    def pt(k, view, a, b, depth=0.):
        """블렌더 좌표의 점(면에서 depth 만큼 안)과 법선"""
        X, Y = k.map(view, (a, b)); P, N = k.at(np.array([X]), np.array([Y])); P, N = P[0], N[0]; Q = P-N*depth; return np.array([Q[1], -Q[0], Q[2]]), np.array([N[1], -N[0], N[2]])


def dp(P, tol, ml, nor=None, tn=1.):
    """꺾은선(또는 나란한 꺾은선 묶음 n x m x 3)을 어긋남 tol, 길이 ml 안에서 줄여 남길 번호. nor 를 주면 법선의 어긋남도 tn 안으로(비친 빛이 꺾이지 않게)"""
    P = P.reshape(len(P), -1, 3); n = len(P); keep = {0, n-1}; st = [(0, n-1)]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))])
    if n > 3 and np.abs(P[0]-P[-1]).max() < 1e-6: m = int(np.argmax(np.linalg.norm(P-P[0], axis=2).max(1))); keep.add(m); st = [(0, m), (m, n-1)]
    while st:
        a, b = st.pop()
        if b-a < 2: continue
        d = P[b]-P[a]; l = np.maximum((d*d).sum(1), 1e-14); Q = P[a+1:b]-P[a]; t = np.clip((Q*d).sum(2)/l, 0, 1); e = np.linalg.norm(Q-d[None]*t[..., None], axis=2).max(1)/tol
        if nor is not None: w = ((L[a+1:b]-L[a])/(L[b]-L[a]))[:, None, None]; e = np.maximum(e, np.linalg.norm(nor[a+1:b]-nor[a]*(1-w)-nor[b]*w, axis=2).max(1)/tn)
        i = int(np.argmax(e))
        if e[i] > 1: m = a+1+i
        elif L[b]-L[a] > ml: m = min(max(int(np.searchsorted(L, (L[a]+L[b])/2)), a+1), b-1)
        else: continue
        keep.add(m); st += [(a, m), (m, b)]
    return np.array(sorted(keep))


class Sheet:
    """펼친 평면에 선을 긋고, 선으로 나뉜 조각마다 재질을 준다"""
    # 단계별: 선의 어긋남, 선의 최대 길이, 가로 격자 어긋남과 길이, 세로 격자 어긋남과 길이, 격자점이 선에서 떨어질 거리, 법선 어긋남
    TOL = [(.0020, .30, .0070, .70, .0055, .30, .024, .13), (.0095, .90, .024, 1.4, .016, .60, .075, .30), (.034, 2.0, .075, 2.6, .050, 1.0, .20, .85)]
    FINE = [(.13, .006, .06), (.26, .018, .15), (.6, .05, .4)]  # 다시 쪼개는 기준: 법선 어긋남, 자리 어긋남, 더 쪼개지 않는 길이
    def __init__(k, skin, lod): k.s, k.lod = skin, lod; k.lines, k.seeds, k.spec, k.q = [], [], {}, {"F": [], "R": []}
    def line(k, name, view, pts, kind="gap", raw=False, n=8, closed=False, tol=None):
        """kind: gap 틈새, edge 재질이나 깊이가 바뀌는 금, soft 나누지 않는 결"""
        p = np.array([q[:2] for q in pts], float) if raw else smooth(pts, n, closed); s = k.s
        if raw and view in ("side", "top", "front", "back", "F", "R"): p = np.concatenate([a+(b-a)*np.arange(m)[:, None]/m for a, b in zip(p, p[1:]) for m in [max(1, math.ceil(np.linalg.norm(b-a)/.15))]]+[p[-1:]])  # 긴 곧은 금도 면을 따라 휘게
        Q = [s.map(view, a) for a in p]; run = [Q[0]]
        zone = lambda q: "A" if 0 <= q[0] <= s.X1 and q[1] > s.Y1 else "B"
        for a, b, pa, pb in zip(Q, Q[1:], p, p[1:]):
            if zone(a) != zone(b) and ((min(a[0], b[0]) < s.X1-.02 < s.X1+.02 < max(a[0], b[0])) or (min(a[0], b[0]) < -.02 and max(a[0], b[0]) > .02)):  # 윗면과 앞뒤 끝의 이음매를 건넌다
                lo, hi = pa, pb; za = zone(a)
                for _ in range(24): m = (lo+hi)/2; lo, hi = (m, hi) if zone(s.map(view, m)) == za else (lo, m)
                e = "F" if max(a[0], b[0]) > s.X1 else "R"; u, v = s.map(view, lo), s.map(view, hi); top, end = (u, v) if za == "A" else (v, u); T = s.Qf if e == "F" else s.Qr; q = np.interp(abs(end[0]-(s.X1 if e == "F" else 0)), T, np.arange(len(T)))
                k.q[e].append(q); x0 = s.X1 if e == "F" else 0.; g = float(np.interp(q, np.arange(len(T)), T)); T1 = (x0, float(np.interp(s.nk+q, np.arange(len(s.V)), s.V))); E1 = (x0+(g if e == "F" else -g), s.Y1); f, h = (T1, E1) if za == "A" else (E1, T1)
                run.append(f); k.lines.append((name, kind, np.array(run), tol)); run = [h, b]
            else: run.append(b)
        k.lines.append((name, kind, np.array(run), tol)); return p
    def over(k, name, end, q, top, down, kind="gap"):
        """윗면에서 앞(F)이나 뒤(R) 끝으로 넘어가는 선. top 은 (u, v) 목록, down 은 (칸, 단) 목록, 둘 다 이음매의 칸 q 에서 만난다"""
        e = 0 if end == "R" else k.s.nu/SUB; k.q[end].append(q*SUB); k.line(name, "uv", list(top)+[(e, NK+q)], kind); k.line(name, end+"q", [(q, NK)]+list(down), kind)
    def region(k, name, view, *ps, **o):
        """view 의 자리 ps 들이 든 조각에 재질을 준다. skip=1 이면 비운다. depth 는 안으로 들어간 깊이"""
        k.spec[name] = o
        for p in ps: k.seeds.append((name, k.s.map(view, p)))
    def solve(k):
        s = k.s; tol, ml, tu, mu, tv, mv, dmin, tn = k.TOL[k.lod]; ml *= s.d.get("ml", 1); (a, an), (f, f_n), (r, rn) = (s.D[n] for n in "AFR"); V2, E, tag, ix = [], [], [], {}
        def vid(p):
            q = (round(float(p[0]), 6), round(float(p[1]), 6)); i = ix.get(q)
            if i is None: i = ix[q] = len(V2); V2.append(q)
            return i
        def add(Q, t):
            I = [vid(p) for p in Q]
            for a, b in zip(I, I[1:]):
                if a != b: E.append((a, b)); tag.append(t)
        h = SUB//2; c = slice(s.nu//7, -(s.nu//14), h); iu = dp(a[:, ::h], tu, mu, an[:, ::h], tn); qf = dp(f[:, ::h], tu*.7, mu, f_n[:, ::h], tn); qr = dp(r[:, ::h], tu*.7, mu, rn[:, ::h], tn); full = lambda *a: np.unique(np.round(np.concatenate([np.atleast_1d(x) for x in a]).astype(float), 6)); I = lambda T, q: np.interp(q, np.arange(len(T)), T)
        def thin(L, T, d, keep=()):  # 너무 붙은 줄은 하나로
            out = list(keep)
            for q in sorted(L, key=lambda q: (q not in keep, q)):
                if all(abs(T[q]-T[o]) >= d for o in out): out.append(q)
            return np.array(sorted(out))
        sw = lambda p, m: dp(np.swapaxes(p, 0, 1), tv, mv, np.swapaxes(m, 0, 1), tn); gap = (.011, .03, .08)[k.lod]; iv = thin(sw(a[c], an[c]), s.V, gap, (0, 5*SUB, s.nk, s.nv) if k.lod < 2 else (0, s.nk, s.nv)); iv = thin(np.unique(np.concatenate([sw(f[::h], f_n[::h]), sw(r[::h], rn[::h])])), s.V, (.034, .08, .2)[k.lod], tuple(iv)); iu = thin(iu, s.U, gap*2, (0, s.nu)); qf = thin(qf, s.Qf, gap*2, (0, s.nq)); qr = thin(qr, s.Qr, gap*2, (0, s.nq))
        up = iv[iv > s.nk]-s.nk; qf2, qr2 = full(qf, k.q["F"], up), full(qr, k.q["R"], up); xu, yv = s.U[iu], s.V[iv]; xf, xr = s.X1+I(s.Qf, qf), -I(s.Qr, qr); yk = yv[yv < s.Y1-1e-6]
        add([(x, 0) for x in full(xr, 0, xu, s.X1, xf)], -1); add([(x, s.Yt) for x in full(0, xu, s.X1)], -1)
        for x in (s.X1+s.Qf[-1], -s.Qr[-1]): add([(x, y) for y in full(0, yk, s.Y1)], -1)
        add([(x, s.Y1) for x in full(s.X1, s.X1+I(s.Qf, qf2))], -1); add([(s.X1, y) for y in full(I(s.V, s.nk+qf2))], -1); add([(x, s.Y1) for x in full(0, -I(s.Qr, qr2))], -1); add([(0, y) for y in full(I(s.V, s.nk+qr2))], -1); segs = []
        for n, (name, kind, Q, t) in enumerate(k.lines): q = Q[dp(s.at(Q[:, 0], np.clip(Q[:, 1], 0, s.Yt))[0], t or tol, ml)]; add(q, n); segs += list(zip(q, q[1:]))
        G = np.array([(x, y) for x in full(xu, 0, s.X1) for y in yv]+[(x, y) for x in np.concatenate([xf, xr]) for y in yk]); G = G[(G[:, 1] > 1e-5) & (G[:, 1] < s.Yt-1e-5) & ~(((G[:, 0] < 1e-5) | (G[:, 0] > s.X1-1e-5)) & (G[:, 1] > s.Y1-1e-5)) & (G[:, 0] > -s.Qr[-1]+1e-5) & (G[:, 0] < s.X1+s.Qf[-1]-1e-5)]
        if segs:
            a0 = np.array([p for p, _ in segs]); d = np.array([q for _, q in segs])-a0; l = np.maximum((d*d).sum(1), 1e-12); t = np.clip(((G[:, None]-a0)*d).sum(2)/l, 0, 1); G = G[np.linalg.norm(a0+d*t[..., None]-G[:, None], axis=2).min(1) > dmin]; room = lambda q: float(np.linalg.norm(a0+d*np.clip(((q-a0)*d).sum(1)/l, 0, 1)[:, None]-q, axis=1).min())
        else: room = lambda q: 9.
        for g in G: vid(g)
        near = lambda v, T: [q for q in v if np.sort(np.abs(T-q))[1] < s.d.get("near", (.09, .30, .30))[k.lod]]; G = np.round(G, 6)  # 촘촘한 줄(꺾이는 결)은 삼각형이 넘지 못하게 이어 둔다
        def chain(all_, have, put):  # 선에 밀려 빠진 점 사이는 곧게 잇되, 면에서 멀어지면 가장 먼 점을 되살린다(모서리를 가로지르는 현이 생기지 않게)
            Q = np.array([put(q) for q in all_]); P, N = s.at(Q[:, 0], np.clip(Q[:, 1], 0, s.Yt)); ok = np.abs(np.asarray(all_)[:, None]-np.asarray(have)[None]).min(1) < 6e-6; I = np.where(ok)[0]; st = list(zip(I, I[1:]))
            while st:
                u, v = st.pop()
                if v-u > 1:
                    d = P[v]-P[u]; t = np.clip(((P[u+1:v]-P[u]) @ d)/max(d @ d, 1e-12), 0, 1)[:, None]; e = np.maximum(np.linalg.norm(P[u]+d*t-P[u+1:v], axis=1)/tu, np.linalg.norm(N[u]*(1-t)+N[v]*t-N[u+1:v], axis=1)/(tn*1.2)); w = u+1+int(np.argmax(e))
                    if e.max() > 1.2:
                        if room(Q[w]) > dmin*.12: st += [(u, w), (w, v)]
                        continue
                add([Q[u], Q[v]], -1)
        for y in near(yv[1:-1], yv): lo = y < s.Y1-1e-6; ends = [-s.Qr[-1], s.X1+s.Qf[-1]] if lo else [0, s.X1]; x = G[np.abs(G[:, 1]-y) < 2e-6, 0]; chain(full(xr, 0, xu, s.X1, xf) if lo else full(0, xu, s.X1), np.concatenate([x, ends]), lambda q: (q, y))
        for x in near(xu[1:-1], xu): y = G[np.abs(G[:, 0]-x) < 2e-6, 1]; chain(full(yv[yv > s.Y1-1e-6]), np.concatenate([y, [s.Y1, s.Yt]]), lambda q: (x, q))
        for X in (np.sort(xf), np.sort(xr)):
            for x in near(X[1:-1], X): chain(full(0, yk, s.Y1), np.concatenate([G[np.abs(G[:, 0]-x) < 2e-6, 1], [0, s.Y1]]), lambda q: (x, q))
        tr, tp, tl = k.FINE[k.lod]; more = (4, 3, 1)[k.lod] if os.environ.get("FINE") else 0
        for turn in range(more+1):
            out = delaunay_2d_cdt([Vector(p) for p in V2], E, [], 0, 1e-6, True); P2 = np.array([p[:] for p in out[0]]); T = np.array(out[2], int); a, b, c = P2[T[:, 0]], P2[T[:, 1]], P2[T[:, 2]]; ar = x2(b-a, c-a); m = (a+b+c)/3
            ok = (np.abs(ar) > 1e-8) & (m[:, 1] > 0) & (m[:, 1] < s.Yt) & (m[:, 0] > -s.Qr[-1]) & (m[:, 0] < s.X1+s.Qf[-1]) & ~((m[:, 1] > s.Y1) & ((m[:, 0] < 0) | (m[:, 0] > s.X1))); T, ar = T[ok], ar[ok]; T[ar < 0] = T[ar < 0][:, ::-1]; con, et = {}, {}
            for e, o in zip(out[1], out[4]):
                for i in o:
                    e = (min(e), max(e)); g = con.get(e, -1)
                    if e not in con or tag[i] >= 0 and (g < 0 or k.lines[tag[i]][1] != "soft"): con[e] = tag[i]
            ek = {e: t for e, t in con.items() if t >= 0}
            for t, f in enumerate(T.tolist()):
                for q in range(3): u, v = f[q], f[(q+1) % 3]; et.setdefault((u, v) if u < v else (v, u), []).append(t)
            par = list(range(len(T)))
            def root(a):
                while par[a] != a: par[a] = par[par[a]]; a = par[a]
                return a
            for e, ts in et.items():
                if len(ts) == 2 and (e not in ek or k.lines[ek[e]][1] == "soft"): par[root(ts[0])] = root(ts[1])
            lab = np.array([root(t) for t in range(len(T))]); names, k.comp = {}, {}; A, B, C = P2[T[:, 0]], P2[T[:, 1]], P2[T[:, 2]]
            for n, p in k.seeds:
                p = np.array(p); w = np.min([x2(v-u, p-u) for u, v in ((A, B), (B, C), (C, A))], 0); h = np.where(w >= -1e-9)[0]
                if len(h): names.setdefault(int(lab[h[0]]), n); k.comp.setdefault(n, set()).add(int(lab[h[0]]))
                elif turn == 0: print("  씨앗이 면 밖:", n, p)
            if turn == more: break
            # 사이의 법선이나 자리가 다듬은 면과 어긋나는 변과 삼각형을 쪼갠다(이음매와 밑단은 두 쪽이 달라지므로 그대로)
            keep = np.array([not k.spec.get(names.get(int(l)), {}).get("skip") and k.spec.get(names.get(int(l)), {}).get("mat", "carpaint") in ("carpaint", "tinted", "glass", "clear") for l in lab]); el = np.max([np.linalg.norm(A-B, axis=1), np.linalg.norm(B-C, axis=1), np.linalg.norm(C-A, axis=1)], 0); keep &= np.abs(x2(B-A, C-A))/el > (.024, .055, .12)[k.lod]; es = [e for e, ts in et.items() if any(keep[t] for t in ts)]; U = np.array(es); u, v = P2[U[:, 0]], P2[U[:, 1]]; m = (u+v)/2
            seam = (np.abs(u[:, 1]) < 1e-5) & (np.abs(v[:, 1]) < 1e-5) | (np.abs(u[:, 1]-s.Y1) < 1e-5) & (np.abs(v[:, 1]-s.Y1) < 1e-5) & ((m[:, 0] < 0) | (m[:, 0] > s.X1)) | (m[:, 1] > s.Y1) & (np.abs(m[:, 0]-np.clip(np.round(m[:, 0]/s.X1), 0, 1)*s.X1) < 1e-5)
            at = lambda q: s.at(q[:, 0], np.clip(q[:, 1], 0, s.Yt)); un = lambda n: n/np.linalg.norm(n, axis=1, keepdims=True); PP, NN = at(P2); pm, nm = at(m); bad = (np.linalg.norm(un(NN[U[:, 0]]+NN[U[:, 1]])-nm, axis=1) > tr) | (np.linalg.norm((PP[U[:, 0]]+PP[U[:, 1]])/2-pm, axis=1) > tp); bad &= ~seam & (np.linalg.norm(PP[U[:, 0]]-PP[U[:, 1]], axis=1) > tl); cut = {es[i] for i in np.where(bad)[0]}
            cen = (A+B+C)/3; pc, nc = at(cen); big = np.sqrt(np.linalg.norm(np.cross(PP[T[:, 1]]-PP[T[:, 0]], PP[T[:, 2]]-PP[T[:, 0]]), axis=1)) > tl; f = np.where(keep & big & (np.linalg.norm(un(NN[T].sum(1))-nc, axis=1) > tr))[0]; f = [t for t in f if not any((min(x, y), max(x, y)) in cut for x, y in zip(T[t], np.roll(T[t], -1)))]
            if not cut and not f: break
            V2, E, tag = [tuple(p) for p in P2], [], []; ix = {}
            for e, t in con.items():
                if e in cut: V2.append(tuple((P2[e[0]]+P2[e[1]])/2)); E += [(e[0], len(V2)-1), (len(V2)-1, e[1])]; tag += [t, t]
                else: E.append(e); tag.append(t)
            V2 += [tuple((P2[e[0]]+P2[e[1]])/2) for e in cut if e not in con]+[tuple(cen[t]) for t in f]
        k.P2, k.T, k.lab, k.names, k.ek = P2, T[:, ::-1], lab, names, ek; q, n = s.at(P2[:, 0], np.clip(P2[:, 1], 0, s.Yt)); k.P = np.stack([q[:, 1], -q[:, 0], q[:, 2]], 1); k.N = np.stack([n[:, 1], -n[:, 0], n[:, 2]], 1); k.edges = {}
        for t, f in enumerate(k.T):
            for q in range(3): k.edges[(int(f[q]), int(f[(q+1) % 3]))] = t
        return k
    def kind(k, a, b): e = k.ek.get((min(a, b), max(a, b))); return None if e is None else k.lines[e][1]
    def sp(k, t): return k.spec.get(k.names.get(int(k.lab[t])), {})
    def rim(k, name):
        """이름 붙은 조각의 테두리 변 (a, b): 조각이 왼쪽"""
        c = k.comp.get(name, ()); return [(a, b) for (a, b), t in k.edges.items() if k.lab[t] in c and ((b, a) not in k.edges or k.lab[k.edges[(b, a)]] not in c)]


class CarB(Builder):
    """법선을 직접 주는 정점(nh)과 조각 번호(pc), 역할 번호(role)를 함께 모으는 통"""
    def __init__(k, lod=0, seed=1): super().__init__(lod, seed); k.nh = {}; k.pc = 0; k.role = 0
    def raw(k, verts, faces, mat="paint", color="#888888", smooth=None, uv=None, anchors=None, nor=None):
        o = len(k.v); u = ((k.pc+.5)/16, (k.role+.5)/16); super().raw(verts, faces, mat, color, smooth, [[u]*len(f) for f in faces] if uv is None else uv, anchors)
        if nor is not None:
            m = k.stack[-1].to_3x3()
            for i, n in enumerate(nor): k.nh[o+i] = tuple((m @ Vector(n)).normalized())
        return k


def shell(b, k, groove=.0056, gcol="#0b0c0d"):
    """나눈 조각을 재질별로 내보내고 틈새 홈과 턱을 만든다(왼쪽 반. 오른쪽은 b.at(scale=(-1,1,1)) 안에서)"""
    off, pos = {}, {}; right = b.stack[-1].determinant() < 0; pc = lambda s: s["pid"] if "pid" in s else s["piece"]+(1 if right else 0) if s.get("piece") else 0; s0 = k.s
    for (a, c), t in k.edges.items():
        o = k.edges.get((c, a))
        if o is None or k.lab[t] == k.lab[o] or k.kind(a, c) != "gap": continue
        d = k.P[c]-k.P[a]; d = d/np.linalg.norm(d)
        for v in (a, c): off.setdefault((int(k.lab[t]), v), []).append(np.cross(k.N[v], d))
    def at(c, v, s):
        q = pos.get((c, v))
        if q is None:
            q = k.P[v]-k.N[v]*s.get("depth", 0.); ds = off.get((c, v))
            if ds:
                e = np.sum(ds, 0); l = np.linalg.norm(e)
                if l > 1e-6: e = e/l; q = q+e*groove/2/max(.45, np.mean([x@e for x in ds]))
            x, y = k.P2[v]
            if y > s0.Yt-1e-6 or x > s0.X1+s0.Qf[-1]-1e-6 or x < 1e-6-s0.Qr[-1]: q = np.array([0, q[1], q[2]])
            pos[(c, v)] = q
        return q
    k.at = at; first = {int(c): int(np.argmax(k.lab == c)) for c in np.unique(k.lab)}
    for c, t in first.items():
        s = k.sp(t)
        if s.get("skip"): continue
        F = k.T[k.lab == c]; vs = np.unique(F); ix = {int(v): i for i, v in enumerate(vs)}; b.pc, b.role = pc(s), s.get("role", 0)
        b.raw([at(c, int(v), s) for v in vs], [[ix[int(v)] for v in f] for f in F], s.get("mat", "carpaint"), s.get("color", "@#ffffff"), nor=k.N[vs])
    b.role = 0
    for (a, c), t in k.edges.items():
        o = k.edges.get((c, a))
        if o is None or a > c or k.lab[t] == k.lab[o]: continue
        s1, s2 = k.sp(t), k.sp(o); l1, l2 = int(k.lab[t]), int(k.lab[o]); p1, q1, p2, q2 = at(l1, a, s1), at(l1, c, s1), at(l2, a, s2), at(l2, c, s2); d1, d2 = s1.get("depth", 0), s2.get("depth", 0)
        put = lambda vs, col, mat="plastic": b.raw(vs, [list(range(len(vs)))], mat, col, smooth=20)
        if k.kind(a, c) == "gap":
            if not (s1.get("skip") or s2.get("skip")): b.pc = 0; put((q1, p1, p2, q2), gcol)
        elif abs(d1-d2) > 1e-5 and not (s1.get("skip") or s2.get("skip")):
            u, w = (s1, s2) if d1 < d2 else (s2, s1); b.pc = pc(u); col = w.get("wall", "#0c0d0e"); put((q1, p1, p2, q2), "@#ffffff" if col == "@" else col, "carpaint" if col == "@" else "plastic")
    b.pc = 0


# ── 굽기: kitlib.bake 와 같은 꼴이되 준 법선을 쓰고, 칠 닳음은 없고, 비치는 유리는 빛을 막지 않는다 ─────────────
def bake(b, p, nominal=(1, 1, 1)):
    V = np.array(b.v, float); tri, tf, tuv = [], [], []
    for i, f in enumerate(b.f):
        uv = b.uvs.get(i)
        if len(f) == 3: ts = [(0, 1, 2)]
        elif len(f) == 4: ts = [(0, 1, 2), (0, 2, 3)] if np.linalg.norm(V[f[0]]-V[f[2]]) <= np.linalg.norm(V[f[1]]-V[f[3]])+1e-9 else [(0, 1, 3), (1, 2, 3)]
        else:
            Q = [Vector(V[q]) for q in f]; nf = sum((Q[q].cross(Q[(q+1) % len(f)]) for q in range(len(f))), Vector()); ts = [t if (Q[t[1]]-Q[t[0]]).cross(Q[t[2]]-Q[t[0]]).dot(nf) >= 0 else t[::-1] for t in tessellate_polygon([Q])]
        for t in ts: tri.append([f[q] for q in t]); tf.append(i); tuv.append([uv[q] if uv else (0, 0) for q in t])
    tri = np.array(tri, int); tf = np.array(tf); tuv = np.array(tuv, float); N = np.cross(V[tri[:, 1]]-V[tri[:, 0]], V[tri[:, 2]]-V[tri[:, 0]]); A = np.linalg.norm(N, axis=1); ok = A > 2e-9; tri, tf, tuv, N, A = tri[ok], tf[ok], tuv[ok], N[ok], A[ok]; N = N/A[:, None]
    _, weld = np.unique(np.round(V*20000).astype(np.int64), axis=0, return_inverse=True); weld = weld.ravel(); lim = np.array([math.cos(rad(p.smooth if s is None else s)) for s in b.fs]); adj = {}; hint = b.nh; CN = np.zeros((len(tri), 3, 3))
    for t in range(len(tri)):
        for q in range(3): adj.setdefault(weld[tri[t, q]], []).append(t)
    for w, ts in adj.items():
        ts = np.array(sorted(set(ts))); D = N[ts] @ N[ts].T; plain = np.array([tri[t, 0] not in hint for t in ts])
        for a, t in enumerate(ts):
            for q in range(3):
                if weld[tri[t, q]] != w: continue
                h = hint.get(int(tri[t, q]))
                if h is not None: CN[t, q] = h if np.dot(h, N[t]) > -.2 else N[t]; continue
                m = (D[a] >= lim[tf[t]]-1e-9) & plain; m[a] = True; s = (N[ts][m]*A[ts][m, None]).sum(0); CN[t, q] = s/(np.linalg.norm(s) or 1)
    fc = np.array(b.fc); fm = np.array(b.fm); clr = np.isin(fm % 1000, [MAT[q] for q in CLEAR])[tf]; used = V[np.unique(tri)]; lo, hi = used.min(0), used.max(0); ext = float(np.linalg.norm(hi-lo)); reach = min(1.1, max(.08, ext*.45)); cen = V[tri].mean(1)
    bv = [Vector(x) for x in V]; bf = [tuple(int(i) for i in t) for t in tri[~clr]]
    for vs, fs in getattr(b, "occ", ()): o = len(bv); bv += [Vector(v) for v in vs]; bf += [tuple(o+i for i in f) for f in fs]
    if p.ground is True: o = len(bv); r = ext+2; bv += [Vector((-r, -r, -.002)), Vector((r, -r, -.002)), Vector((r, r, -.002)), Vector((-r, r, -.002))]; bf += [(o, o+1, o+2), (o, o+2, o+3)]
    tree = BVHTree.FromPolygons(bv, bf); K = 32 if p.ao else 0; dirs = []; cache = {}; AO = np.ones((len(tri), 3))
    for i in range(K): z = math.sqrt(1-(i+.5)/K); r = math.sqrt(max(0, 1-z*z)); f = i*2.399963; dirs.append(Vector((r*math.cos(f), r*math.sin(f), z)))
    f1, f2 = getattr(b, "half", (0, 0)); use = np.where((tf < f1) | (tf >= f2))[0]  # 좌우가 같은 차는 왼쪽 반과 가운데만 굽고, 오른쪽은 거울로 쓴다
    for t in use if K else ():
        for q in range(3):
            n = CN[t, q]; key = (weld[tri[t, q]], int(n[0]*12), int(n[1]*12), int(n[2]*12)); a = cache.get(key)
            if a is None:
                nv = Vector(n); rot = nv.to_track_quat("Z", "Y"); c = V[tri[t, q]]; c = Vector(c+(cen[t]-c)*.06)+nv*((.012, .045, .09)[b.lod] if int(tri[t, q]) in hint else .003); occ = 0
                for d in dirs:
                    h = tree.ray_cast(c, rot @ d, reach)
                    if h[0] is not None: occ += 1-(h[3]/reach)**1.5
                a = cache[key] = max(0., 1-occ/K*1.05*p.ao)
            AO[t, q] = a
    use = use[np.argsort(clr[use]*1., kind="stable")]; m = len(use); tri, CN, AO, tuv, tf, clr = tri[use], CN[use], AO[use], tuv[use], tf[use], clr[use]
    rows = np.concatenate([V[tri].reshape(-1, 3), CN.reshape(-1, 3), np.repeat(fc[tf], 3, 0), np.zeros((m*3, 1)), AO.reshape(-1, 1), tuv.reshape(-1, 2), np.repeat(fm[tf], 3)[:, None], np.full((m*3, 1), .5)], 1)
    kk = np.round(rows*np.array([1e4]*3+[60]*3+[255]*3+[1, 32]+[65535]*2+[1, 1])).astype(np.int64); _, idx, inv = np.unique(kk, axis=0, return_index=True, return_inverse=True); inv = inv.ravel().reshape(-1, 3)
    o = np.concatenate([walk(inv[~clr]), walk(inv[clr])+int((~clr).sum())]) if m else np.zeros(0, int); inv, tf, clr = inv[o], tf[o], clr[o]; order = np.full(len(idx), -1); nxt = 0; ind = np.empty(m*3, int)
    for i, q in enumerate(inv.ravel()):
        if order[q] < 0: order[q] = nxt; nxt += 1
        ind[i] = order[q]
    out = np.empty((nxt, rows.shape[1])); out[order] = rows[idx]
    # 8비트 법선은 방향이 가장 덜 틀어지는 길이로 줄여 적는다(셰이더가 길이를 다시 맞춘다). 넓은 문짝의 반사가 우글거리지 않게
    n = out[:, 3:6]; best = np.full(len(n), -1.); keep = n.copy()
    for g in np.linspace(.6, 1, 60): q = np.round(n*g*127); c = (q*n).sum(1)/np.maximum(np.linalg.norm(q, axis=1), 1e-9); m = c > best; best[m] = c[m]; keep[m] = q[m]/127
    out[:, 3:6] = keep; ind = ind.reshape(-1, 3); d = {"v": out, "i": ind, "box": (lo, hi), "clear": int(clr.sum())*3}
    if f1: h = tf < f1; d["twin"] = ind[h][:, ::-1]; d["twinclear"] = int((h & clr).sum())*3
    return d


def walk(T):
    """이웃한 삼각형이 이어지게 다시 늘어놓는다(정점 캐시와 압축에 좋다)"""
    n = len(T); at = {}; done = np.zeros(n, bool); out = []; nxt = 0
    for t, f in enumerate(T.tolist()):
        for v in f: at.setdefault(v, []).append(t)
    T = T.tolist(); recent = []
    while len(out) < n:
        best = -1; bs = 0
        for r, v in enumerate(reversed(recent[-14:])):
            for t in at[v]:
                if not done[t]: s = sum(20-recent[::-1].index(q) if q in recent[-14:] else 0 for q in T[t]); best, bs = (t, s) if s > bs else (best, bs)
            if best >= 0 and r > 3: break
        if best < 0:
            while done[nxt]: nxt += 1
            best = nxt
        done[best] = True; out.append(best); recent = [q for q in recent if q not in T[best]]+T[best]; recent = recent[-24:]
    return np.array(out, int)


BIG = ("bus-", "truck-", "cabin-bus", "cabin-midi", "wheel-steel", "wheel-dual")  # 큰 차는 따로 묶는다


def pack(family, parts, kind="solid", extra=None):
    """kitlib.pack 과 같은 형식. 다른 점: 묶음을 둘로(승용, 큰 차) 나누고, 저사양용(-lo, 가까운 단계 없음)을 따로 적고, 좌우가 같은 차는 "이름~" 부품이 같은 정점을 거꾸로 감아 쓴다(놓을 때 x 배율 -1).
    자리와 AO 는 눈에 안 띄는 만큼 성기게 적어 압축이 잘 되게 한다"""
    import gzip, json, struct
    def one(name, ps, lo):
        vb, ib, meta, nv, ni = [], [], [], 0, 0
        for p in ps:
            data = p.data; E = max(1e-3, max(float(np.abs(d["v"][:, :3]).max()) for d in data))*1.0001; a = np.min([d["box"][0] for d in data], 0); c = np.max([d["box"][1] for d in data], 0); L, M = {}, {}
            for n_, d in enumerate(data):
                if lo and n_ == 0 and len(data) > 1: continue
                v = d["v"]; n = len(v); buf = np.zeros(n, dtype=[("p", "<i2", 4), ("n", "i1", 4), ("c", "u1", 4), ("t", "<u2", 2)]); q = 2**max(0, int(math.log2((.0006, .0012, .0024)[n_]/E*32767)))
                buf["p"][:, :3] = np.clip(np.round(np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)/E*32767/q)*q, -32767, 32767); buf["p"][:, 3] = v[:, 13] % 1000+16384*(v[:, 13] >= 1000); buf["n"][:, :3] = np.round(np.stack([v[:, 3], v[:, 5], -v[:, 4]], 1)*127)
                buf["n"][:, 3] = np.clip(np.round(np.clip(v[:, 10], 0, 1)*254/12)*12, 0, 254)-127; buf["c"][:, :3] = np.round(np.clip(v[:, 6:9], 0, 1)*255); buf["t"] = np.round(np.clip(v[:, 11:13], 0, 1)*65535)
                vb.append(buf.tobytes()); ib.append(d["i"].ravel()+nv); L[n_] = [ni, d["i"].size-d["clear"], nv, n, d["clear"]]; ni += d["i"].size
                if "twin" in d: ib.append(d["twin"].ravel()+nv); M[n_] = [ni, d["twin"].size-d["twinclear"], nv, n, d["twinclear"]]; ni += d["twin"].size
                nv += n
            row = lambda i, L: dict(id=i, e=round(E, 5), s="", cast=int(p.cast), far=p.far, tags=p.tags, box=[round(float(x), 3) for x in (a[0], a[2], -c[1], c[0], c[2], -a[1])], lods=[L.get(j, L.get(j+1)) for j in range(len(data))])
            meta.append(row(p.id, L)); meta += [row(p.id+"~", M)] if M else []
        wide = nv > 65535; ib = np.concatenate(ib).astype("<u4" if wide else "<u2"); ids = {p.id for p in ps}
        J = json.dumps(dict(family=name, kind=kind, nv=nv, ni=ni, wide=int(wide), parts=meta, cars={k: v for k, v in META.items() if k in ids}), separators=(",", ":"), ensure_ascii=False).encode()
        J += b" "*((4-len(J) % 4) % 4); raw = b"KIT1"+struct.pack("<I", len(J))+J+b"".join(vb)+ib.tobytes(); os.makedirs(kitlib.OUT, exist_ok=True); fn = os.path.join(kitlib.OUT, name+".kit.gz")
        with open(fn, "wb") as f: f.write(gzip.compress(raw, 9, mtime=0))
        print(f"  {name}: 부품 {len(meta)}개, 정점 {nv}, 삼각형 {ni//3}, 원본 {len(raw)//1024}KB, 압축 {os.path.getsize(fn)//1024}KB"); return fn, len(raw)
    big = [p for p in parts if p.id.startswith(BIG)]; small = [p for p in parts if p not in big]; r = [one(n+s_, ps, s_) for n, ps in ((family, small), (family+"-big", big)) if ps for s_ in ("", "-lo")]; return r[0][0], sum(q[1] for q in r)


kitlib.bake = bake; kitlib.Builder = CarB; kitlib.pack = pack


# ── 부속 ─────────────────────────────────────────────
PAINT = dict(mat="carpaint", color="@#ffffff"); BLK = dict(mat="plastic", color="#141517"); GLS = dict(mat="glass", color="#1a1d1f"); CHR = dict(mat="chrome", color="#d3d6d8")
unit = lambda v: np.asarray(v, float)/max(1e-12, np.linalg.norm(v))


class onto:
    """점 P 에서 out 쪽을 앞(-Y)으로, up 을 위로 둔 자리에서 만든다"""
    def __init__(k, b, P, out, up=(0, 0, 1)):
        from mathutils import Matrix
        y = -unit(out); z = unit(np.asarray(up, float)-np.dot(up, y)*y); x = np.cross(y, z); k.b = b; k.M = Matrix(((x[0], y[0], z[0], P[0]), (x[1], y[1], z[1], P[1]), (x[2], y[2], z[2], P[2]), (0, 0, 0, 1)))
    def __enter__(k): k.b.stack.append(k.b.stack[-1] @ k.M); return k.b
    def __exit__(k, *e): k.b.pop()


def span(poly, z):
    """닫힌(또는 가운데에서 열린) 선이 높이 z 에서 차지하는 둘레 구간"""
    h = [a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]) for a, b in zip(poly, poly[1:]) if (a[1]-z)*(b[1]-z) < 0]; return (min(h) if len(h) > 1 else 0., max(h)) if h else None


def ribbon(b, s, view, pts, h, depth=0., thick=0., ends=False, **o):
    """면을 따라가는 띠. h 는 높이(또는 점마다 목록), depth 는 면에서 안으로(음수면 밖으로), thick 은 안쪽으로 두께"""
    G = [s.pt(view, a, z, depth) for a, z in pts]; P = np.array([g[0] for g in G]); N = np.array([g[1] for g in G]); n = len(P); T = np.gradient(P, axis=0); U = np.cross(N, T); U = U/np.maximum(np.linalg.norm(U, axis=1, keepdims=True), 1e-9); H = np.broadcast_to(np.asarray(h, float), n)[:, None]/2; B, C = P-U*H, P+U*H
    b.raw(np.concatenate([B, C]), [(i, i+1, n+i+1, n+i) for i in range(n-1)], nor=np.concatenate([N, N]), **o)
    if thick:
        for E, sg in ((C, 1), (B, -1)): V = np.concatenate([E, E-N*thick]); b.raw(V, [((i, i+1, n+i+1, n+i) if sg > 0 else (i+1, i, n+i, n+i+1)) for i in range(n-1)], smooth=30, **o)
        if ends:
            for i, f in ((0, (0, 1, 2, 3)), (n-1, (3, 2, 1, 0))): b.raw([C[i], B[i], B[i]-N[i]*thick, C[i]-N[i]*thick], [f[::-1]], smooth=10, **o)


def short(p, lod): q = np.array(p, float); return q if lod == 0 else np.concatenate([[lerp(q[0], q[1], .10)], q[1:-1], [lerp(q[-1], q[-2], .10)]])


def seg(p, q, n): return [(p[0]+(q[0]-p[0])*i/n, p[1]+(q[1]-p[1])*i/n) for i in range(n+1)]


def bars(b, s, view, poly, zs, h, depth, thick, n=5, trim=.004, a0=None, **o):
    for z in zs:
        q = span(poly, z)
        if q and q[1]-q[0] > .03: ribbon(b, s, view, seg((q[0] if a0 is None else max(a0, q[0]), z), (q[1]-trim, z), n), h, depth, thick, **o)


def bucket(b, k, name, dep, shrink=.9, out=None, floor=BLK, wall=BLK, tol=.004):
    """비운 조각 뒤에 붙이는 오목한 그릇. 테두리에서 시작해 dep 만큼 들어간다. 바닥은 테두리를 성기게 이은 판 하나"""
    nx = dict(k.rim(name))
    if not nx: return
    st = min(nx, key=lambda v: (abs(k.P[v][0]) > 1e-6, k.P[v][2])); L = [st]
    while nx.get(L[-1]) not in (None, st) and len(L) < 999: L.append(nx[L[-1]])
    P = k.P[L+[st]]; L = [L[i] for i in dp(P, tol, .5)[:-1]]; P, N = k.P[L], k.N[L]; m = P.mean(0); d = unit(N.mean(0) if out is None else out); Q = m+(P-m)*shrink-d*dep; n = len(L)
    if np.abs(P[:, 0]).min() < 1e-6: Q[np.abs(P[:, 0]) < 1e-6, 0] = 0
    b.raw(Q, [list(range(n))], smooth=5, **floor)
    for i in range(n):
        j = (i+1) % n
        if max(abs(P[i][0]), abs(P[j][0])) > 1e-6: b.raw([P[j]-N[j]*.001, P[i]-N[i]*.001, Q[i], Q[j]], [(3, 2, 1, 0)], smooth=30, **wall)


def lens(b, s, view, a, z, r, depth, out=(0, -1, 0), n=9, col="#c9d2d8", ring=True):
    """프로젝션 렌즈: 은빛 테와 볼록 유리"""
    P, N = s.pt(view, a, z, depth); o = unit(unit(out)+N*.25)
    with onto(b, P, o):
        if ring: b.lathe([(r*1.20, .002), (r*.98, .008)], n, rot=(90, 0, 0), caps="none", **CHR)
        b.lathe([(r, .003), (r*.62, .014), (0, .018)], n, rot=(90, 0, 0), caps="none", mat="glass", color=col)


def handle(b, s, a, z, L=.215, lod=0, flush=False, mat="carpaint", color="@#ffffff"):
    """문 손잡이 막대. 가운데가 살짝 뜬다"""
    n = (4, 2, 0)[lod]
    if not n: return
    G = [s.pt("side", a+L*(i/n-.5), z) for i in range(n+1)]; N = G[n//2][1]; lift = [.006, .029, .031, .029, .006] if lod == 0 else [.008, .028, .008]; t = [0, .16, .5, .84, 1] if lod == 0 else [0, .5, 1]; G = [s.pt("side", a+L*(q-.5), z) for q in t]
    pr = [(.0105, -.004), (.0105, .004), (.006, .007), (-.006, .007), (-.0105, .004), (-.0105, -.004)] if lod == 0 else [(.0105, .006), (-.0105, .006), (-.0105, -.006), (.0105, -.006)]
    b.sweep(pr, [g[0]+N*l for g, l in zip(G, lift)], mat=mat, color=color, up=N, smooth=60, caps=lod == 0)


def mirror(b, P, lod, size=(.205, .128, .105), low="#17181a", arm=(-.115, .03, -.075), black=0):
    """바깥 거울. P 는 하우징 뒤쪽 테두리의 한가운데(블렌더 좌표), 거울 면은 뒤(+Y)를 본다. arm 은 문에 붙는 자리(P 에서)"""
    w, h, dp_ = size; n = (12, 8, 6)[lod]; ring = [(0, .96, .95), (.10, 1, 1), (.52, .97, .94), (.86, .74, .64), (1, .40, .28)] if lod == 0 else [(0, 1, 1), (.55, .92, .9), (1, .42, .42)] if lod == 1 else [(0, 1, 1), (1, .55, .55)]; V, F, C = [], [], []
    for t, sx, sz in ring:
        for i in range(n): a = 2*math.pi*(i+.5)/n; c, q = math.cos(a), math.sin(a); g = (abs(c)**3.2+abs(q)**3.2)**(-1/3.2); u = c*g*sx; V.append((u*w/2-t*.014, -t*dp_-u*.022*(1-t), q*g*sz*h/2*(1-.10*u)+u*.010-t*.006))
    for j in range(len(ring)-1):
        for i in range(n): F.append((j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n)); C.append(math.sin(2*math.pi*(i+1)/n) < -.55)
    with b.at(tuple(P)):
        o = (len(ring)-1)*n; F.append([o+i for i in range(n)][::-1]); C.append(False)
        for blk in (False, True):
            f = [q for q, c in zip(F, C) if c == blk]
            if f: b.raw(V, [q[::-1] for q in f], *(("plastic", low) if blk or black else ("carpaint", "@#ffffff")), smooth=70)
        if lod == 0: b.raw([(x*.90, y-.010, z*.88) for x, y, z in V[:n]], [list(range(n))[::-1]], "chrome", "#aeb8bf", smooth=5); b.raw(V[:n]+[(x*.90, y-.010, z*.88) for x, y, z in V[:n]], [(i, n+i, n+(i+1) % n, (i+1) % n) for i in range(n)], "plastic", "#101113")
        elif lod == 1: b.raw(V[:n], [list(range(n))[::-1]], "chrome", "#7d868c", smooth=5)
        if arm and lod < 2:
            x, y, z = arm; q = (-w*.30, -.045, -h*.42)
            if lod == 0: b.sweep([(.037, .006), (.022, .013), (-.030, .012), (-.037, -.004), (-.020, -.013), (.030, -.012)], [(x-.02, y, z-.004), (x, y, z), q, (q[0]+.03, q[1], q[2]+.03)], mat="plastic", color=low, up=(0, 0, 1), smooth=50, caps=False)
            else: b.sweep([(.035, .012), (-.035, .012), (-.035, -.012), (.035, -.012)], [(x-.01, y, z), (q[0]+.01, q[1], q[2]+.02)], mat="plastic", color=low, caps=False)


def plate(b, s, view, z, lod, w=.52, h=.11, out=.014, frame=True, tilt=None):
    """빈 번호판(글자 없음)"""
    P, N = s.pt(view, 0, z); N = unit((0, N[1], N[2] if tilt is None else tilt))
    with onto(b, P+N*out, N):
        if lod < 2 and frame: b.box(w+.022, .012, h+.022, (0, .009, 0), mat="plastic", color="#131416", center=True, open="+y")
        if lod == 2: b.quad((-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2), "paint", "#e6e8e3")
        else: b.box(w, .004, h, (0, 0, 0), mat="paint", color="#e6e8e3", center=True, open="+y")
        if lod == 0:
            for x in (-w*.36, w*.36): b.lathe([(.006, .0022), (0, .0045)], 5, (x, 0, h*.32), (90, 0, 0), mat="stainless", color="#b9bdc0")


def wheelwell(b, k, name, lod, x1=.55, lip=.022, lipmat=("carpaint", "@#ffffff")):
    """바퀴 집: 도려낸 아치 테두리에서 안쪽으로 이어진 검은 통"""
    if lod == 2: return
    nx = {a: c for a, c in k.rim(name) if (c, a) in k.edges}; st = next(iter(set(nx)-set(nx.values())), next(iter(nx))); L = [st]
    while L[-1] in nx and nx[L[-1]] != st: L.append(nx[L[-1]])
    P = k.P[L]; e = np.array([lip if lod == 0 else 0, 0, 0]); n = len(P)
    if lod == 0: b.raw(np.concatenate([P, P-e]), [(i, i+1, n+i+1, n+i) for i in range(n-1)], *lipmat, smooth=40)
    P = P[dp(P, (.010, .022)[lod], .6)]-e; n = len(P); I = P*np.array([0, 1, 1])+np.array([x1, 0, 0]); b.raw(np.concatenate([P, I]), [(i, i+1, n+i+1, n+i) for i in range(n-1)], "plastic", "#0b0c0d", smooth=60); b.raw(I, [list(range(n))], "plastic", "#08090a", smooth=5)


def under(b, k, lod, z=.02, xi=.55):
    """바닥판: 밑단 테두리를 가운데까지 잇는다"""
    if lod == 2: return
    E = sorted([(a, c) for (a, c), t in k.edges.items() if (c, a) not in k.edges and k.P2[a][1] < 1e-6 and k.P2[c][1] < 1e-6 and not k.sp(t).get("skip")], key=lambda e: k.P2[e[0]][0])
    for a, c in E: p, q = k.P[a], k.P[c]; b.raw([p, q, (0, q[1], q[2]+z), (0, p[1], p[2]+z)], [(3, 2, 1, 0)], "plastic", "#0a0b0c", smooth=20)


# ── 바퀴 ─────────────────────────────────────────────
# 굴대가 X, 바깥 면이 +X(왼쪽 바퀴). 원점은 굴대 가운데. 오른쪽은 Z 둘레로 180도 돌려 쓴다. 기준 반지름 .33, 놓을 때 크기로 맞춘다
def spin(b, prof, n, a0=0., smooth=40, flip=False, **o):
    """(x, 반지름) 목록을 굴대 둘레로 돌린다. 목록은 안쪽(-x)에서 바깥(+x) 순서로 겉면"""
    V = [(x, r*math.cos(a0+2*math.pi*i/n), r*math.sin(a0+2*math.pi*i/n)) for x, r in prof for i in range(n)]; F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]
    F = [q[::-1] if flip else q for q in F]; F = [tuple(dict.fromkeys(q)) if len(set(V[i] for i in q)) == 4 else tuple(i for k, i in enumerate(q) if V[i] not in [V[j] for j in q[:k]]) for q in F]; b.raw(V, [q for q in F if len(q) > 2], smooth=smooth, **o)


def tire(b, lod, R=.33, rr_=.222, w=.205, n=None):
    n = n or (20, 12, 8)[lod]; h = w/2; T = dict(mat="rubber", color="#1b1c1d"); S = dict(mat="rubber", color="#222324")
    if lod == 0:
        spin(b, [(-h*.95, R*.80), (-h*.90, R*.985)], n, **S)
        spin(b, [(-h*.90, R*.985), (-h*.34, R)], n, **T); spin(b, [(-h*.34, R), (-h*.30, R-.008), (-h*.24, R)], n, smooth=10, mat="rubber", color="#0a0a0b"); spin(b, [(-h*.24, R), (h*.24, R)], n, **T); spin(b, [(h*.24, R), (h*.30, R-.008), (h*.34, R)], n, smooth=10, mat="rubber", color="#0a0a0b"); spin(b, [(h*.34, R), (h*.80, R*.996)], n, **T)
        spin(b, [(h*.80, R*.996), (h*1.0, R*.955), (h*1.04, lerp(rr_, R, .45)), (h*.86, rr_+.002)], n, **S)
    elif lod == 1: b.raw([(-h*.82, R*math.cos(a), R*math.sin(a)) for a in np.linspace(0, 2*math.pi, n+1)[:-1]], [tuple(range(n))[::-1]], "dark", "#101112", smooth=5); spin(b, [(-h*.82, R), (h*.82, R)], n, smooth=30, **T); spin(b, [(h*.82, R), (h*1.03, lerp(rr_, R, .55)), (h*.90, rr_)], n, **S)
    else: spin(b, [(-h*.9, R*.98), (h*.88, R)], n, **T); spin(b, [(h*.88, R), (h*.94, rr_)], n, **S)


def rim_(b, lod, rr_=.222, w=.205, n=None, col="#ffffff", face=.0, lip=.010):
    """림: 바깥 테두리와 안쪽 통. 재질은 자리 색을 곱하는 은빛"""
    n = n or (20, 12, 8)[lod]; h = w/2; M = dict(mat="alu", color="@"+col); D = dict(mat="alu", color="#5f6467")
    if lod == 0: spin(b, [(h*.86, rr_+.002), (h*.90, rr_-.002), (h*.90, rr_-lip), (h*.80, rr_-lip-.006)], n, smooth=35, **M); spin(b, [(h*.80, rr_-lip-.006), (-h*.55, rr_-.026)], n, flip=False, smooth=60, **D)
    elif lod == 1: spin(b, [(h*.90, rr_), (h*.84, rr_-.018)], n, smooth=35, **M)


def brake(b, lod, w=.205, r=.148, x=None):
    x = -w*.10 if x is None else x
    if lod == 0:
        n = 16; spin(b, [(x-.012, r), (x+.012, r), (x+.012, .075)], n, smooth=20, mat="iron", color="#8b8f92"); spin(b, [(x+.012, .075), (x+.035, .070), (x+.035, 0)], 10, smooth=20, mat="iron", color="#3c3f41"); spin(b, [(x-.055, .215), (x-.055, 0)], 12, mat="dark", color="#0a0a0b")
        with b.at((x, -r*.76, .02)): b.box(.052, .060, .125, (0, 0, 0), (12, 0, 0), mat="paint", color="#4a4e51", center=True)
    elif lod == 1: b.raw([(x+.03, .204*math.cos(a), .204*math.sin(a)) for a in np.linspace(0, 2*math.pi, 13)[:-1]], [tuple(range(12))], "dark", "#26282b", smooth=5)


def spoke(b, pts, th, back, mat="alu", color="@#ffffff", side="@#8d9194", smooth=25):
    """살 하나: pts 는 (반지름, 각도 왼쪽, 각도 오른쪽, x). 앞면과 옆면"""
    n = len(pts); P = lambda r, a, x: (x, -r*math.sin(a), r*math.cos(a)); L = [P(r, a, x) for r, a, c, x in pts]; Q = [P(r, c, x) for r, a, c, x in pts]; b.raw(L+Q, [(i, i+1, n+i+1, n+i) for i in range(n-1)], mat, color, smooth=smooth)
    for E, f in ((L, 0), (Q, 1)): D = [(x-th, y, z) for x, y, z in E]; b.raw(E+D, [((i, i+1, n+i+1, n+i) if f else (i+1, i, n+i, n+i+1)) for i in range(n-1)], mat, side, smooth=smooth)


def hub(b, lod, x, r=.034, col="#ffffff", nuts=5, rn=.056):
    if lod == 0:
        spin(b, [(x, r*1.25), (x+.006, r), (x+.008, 0)], 10, smooth=30, mat="alu", color="@"+col)
        for i in range(nuts): a = 2*math.pi*i/nuts+.3; b.cyl(.0095, .012, (x-.012, rn*math.cos(a), rn*math.sin(a)), (0, 90, 0), mat="stainless", color="#9a9ea1", n=5, caps="top")


def wheel(id, design, w=.205, rr_=.222, size="M", R=.33):
    @part(id, size, smooth=40, ground=False, ao=.9)
    def f(b, lod):
        r = .52; n = 16; b.occ = [([(-.32 if i < n else .06, r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n)) for i in range(2*n)], [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]), ([(-.12, -1, -1), (-.12, 1, -1), (-.12, 1, 1), (-.12, -1, 1)], [(0, 1, 2, 3)])]
        tire(b, lod, R, rr_, w); design(b, lod, w/2, rr_)
    return f


def five(k, wide, twist=0., split=0., conc=.022, dark=False):
    """살 k 개짜리 알로이 휠. split 은 살이 갈라지는 너비, twist 는 비틀림, conc 는 가운데가 들어간 깊이"""
    def d(b, lod, h, r):
        x1 = h*.84; x0 = x1-conc; R1 = r-.012; rim_(b, lod, r, 2*h); brake(b, lod, 2*h); hub(b, lod, x0+.002)
        if lod == 2: b.raw([(h*.80, r*.99*math.cos(a), r*.99*math.sin(a)) for a in np.linspace(0, 2*math.pi, 9)[:-1]], [tuple(range(8))], "plastic", "@#a4a8ab", smooth=5); return
        for i in range(k):
            a = 2*math.pi*i/k
            for g in ((-split, split) if split else (0,)):
                q = lambda rr, w_, off, x: (rr, a+off-w_/rr/2, a+off+w_/rr/2, x)
                if lod == 0: pts = [q(.045, wide*1.25 if not split else wide*1.5, g*.25, x0), q(r*.42, wide, g*.55+twist*.3, x0+conc*.35), q(r*.74, wide*.86, g*.86+twist*.75, x0+conc*.78), q(R1, wide*1.02, g+twist, x1-.002)]
                else: pts = [q(.062, wide*1.15, g*.25, x0), q(r-.019, wide, g+twist, x1+.002)]
                spoke(b, pts, .030, x0) if lod == 0 else b.raw([(x, -r_*math.sin(t), r_*math.cos(t)) for r_, a1, a2, x in pts for t in (a1, a2)], [(0, 2, 3, 1)], "plastic", "@#d9dcde", smooth=5)
        if lod == 1: b.raw([(x0+.002, .066*math.cos(a), .066*math.sin(a)) for a in np.linspace(0, 2*math.pi, 8)[:-1]], [tuple(range(7))], "plastic", "@#e6e8ea", smooth=5)
    return d


wheel("wheel-a", five(5, .052, split=.20))
wheel("wheel-b", five(10, .030, conc=.016))
wheel("wheel-c", five(5, .085, twist=.10, conc=.028))
wheel("wheel-d", five(7, .046, twist=-.22, conc=.020))
wheel("wheel-e", five(6, .040, split=.17, conc=.012))


# ── 실내 ─────────────────────────────────────────────
SEAT, SEAT2, DASH = dict(mat="fabric", color="#2b2d30"), dict(mat="fabric", color="#232527"), dict(mat="plastic", color="#1d1f21")


def seat(b, lod, x, s, z, w=.50, back=.60, tilt=20, rest=(0,), cush=.50):
    """좌석: 방석, 등받이, 머리받침. s 는 등받이 밑, z 는 방석 밑"""
    bv = .032 if lod == 0 else 0  # 뒷좌석은 앞좌석보다 낮게
    with b.at((x, -s, z)):
        b.box(w, cush, .13, (0, -cush/2+.02, .02), (-6, 0, 0), bevel=bv, **SEAT)
        with b.at((0, .03, .10), (-tilt, 0, 0)):
            b.box(w, .12, back, (0, 0, 0), bevel=bv, **SEAT)
            if lod == 0 and w < .8:
                for e in (-1, 1): b.box(.075, .165, back*.62, (e*(w/2-.03), -.03, .04), open="-z+y", bevel=0, **SEAT2)
            for r in rest:
                b.box(.25, .095, .165, (r, -.012, back+.055), bevel=bv, **SEAT2)
                if lod == 0: b.box(.12, .012, .06, (r, 0, back), open="+z-z", mat="stainless", color="#8f9498")


def steer(b, lod, x, s, z, r=.182):
    with b.at((x, -s, z), (0, 0, 0)):
        with b.at((0, 0, 0), (-24, 0, 0)):
            n = (14, 8)[min(lod, 1)]; b.tube([(r*math.cos(2*math.pi*i/n), 0, r*math.sin(2*math.pi*i/n)) for i in range(n)], .0135, (4, 3)[min(lod, 1)], "plastic", "#121314", loop=True)
            b.box(.13, .045, .10, (0, .015, -.055), bevel=.014 if lod == 0 else 0, **DASH)
            if lod == 0:
                b.box(r*2, .014, .028, (0, .012, -.014), **DASH); b.box(.030, .014, r*.9, (0, .012, -r*.95), **DASH); b.cyl(.028, .24, (0, .02, 0), (-90, 0, 0), n=8, caps="none", **DASH)


@part("cabin-front", "S", smooth=45, ground=False, ao=.8, lods=2, far=48, cast=False)
def cabin_front(b, lod):
    """앞좌석 둘, 계기판, 핸들, 가운데 콘솔. 원점은 앞좌석 등받이 밑 가운데의 바닥(높이는 좌석 바닥판)"""
    for x in (-.37, .37): seat(b, lod, x, 0, .10)
    pr = [(.98, .33), (.98, .60), (.80, .655), (.62, .635), (.555, .60), (.56, .50), (.66, .33)]; X = np.linspace(-.70, .70, 5 if lod == 0 else 2); V = [(x, -(s-abs(x)**2*.10), z) for x in X for s, z in pr]; m = len(pr); b.raw(V, [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(len(X)-1) for j in range(m-1)], smooth=30, **DASH)
    if lod == 0:
        b.box(.30, .03, .10, (.37, -.60, .60), (-14, 0, 0), bevel=.01, **DASH); b.box(.25, .014, .135, (0, -.565, .565), (-12, 0, 0), bevel=.004, mat="glass", color="#30363c")
        for x in (-.52, .52, -.075, .075): b.box(.11, .008, .055, (x, -.557, .52 if abs(x) > .2 else .47), mat="plastic", color="#0c0d0e")
        b.box(.05, .05, .11, (0, -.24, .33), (-10, 0, 0), bevel=.012, mat="plastic", color="#3a3d40")
    b.box(.20, .95, .26, (0, -.18, .08), bevel=.02 if lod == 0 else 0, **DASH); steer(b, lod, .37, .43, .60); b.quad((-.72, -1.0, 0), (.72, -1.0, 0), (.72, .5, 0), (-.72, .5, 0), "fabric", "#151617")


@part("cabin-bench", "S", smooth=45, ground=False, ao=.8, lods=2, far=48, cast=False)
def cabin_bench(b, lod):
    """뒷좌석 긴 의자와 뒤 선반. 원점은 등받이 밑 가운데의 바닥"""
    seat(b, lod, 0, 0, .08, 1.26, .53, 24, (-.36, 0, .36)); b.box(1.26, .56, .03, (0, .52, .52), **SEAT2)
    b.quad((-.72, -.55, 0), (.72, -.55, 0), (.72, .3, 0), (-.72, .3, 0), "fabric", "#151617")


# ── 차 한 대 짜기 ─────────────────────────────────────
# 그리기 함수는 먼저 선을 긋고(yield 앞) 면이 나뉜 뒤 부속을 붙인다(yield 뒤). 왼쪽 반에서 그리고 거울로 두 번 쓴다
def arches(k, lod, d):
    gap, sq = d.get("arch", (.046, 2.0)); r = d["R"]+gap
    for i, a in enumerate(d["axles"]):
        if i in d.get("noarch", ()): continue
        k.line(f"arch{i}", "side", circle(a, d["R"], r, -40, 220, 64, sq), "edge", raw=True, tol=(.0032, .0085, .036)[lod]); k.region(f"arch{i}", "side", (a, d["R"]+r*.6), **(dict(skip=1) if lod < 2 else dict(depth=d.get("well", .12), wall="#0a0b0c", mat="plastic", color="#0a0b0c")))
    b = yield
    for i in range(2):
        if i not in d.get("noarch", ()): wheelwell(b, k, f"arch{i}", lod, lipmat=("plastic", "#141517") if "clad" in d else ("carpaint", "@#ffffff"))
    under(b, k, lod)


def windows(k, lod, d):
    """옆 창: 검은 테 안에 유리칸. 기둥은 검은 띠, 문 틈은 기둥 한가운데"""
    D = smooth(d["dlo"], 10, True); fr = d.get("frame", .017); trim = d.get("trim"); k.line("dlo", "side", D, "edge", raw=True, closed=False); g = GLS if lod == 2 else dict(mat="tinted", color="#6d7a80"); I = inset(D, fr); P = d["pillars"]; cuts = [(sb-w/2, st-w/2, sb+w/2, st+w/2) for sb, st, w, *_ in P]
    if area(I) < 0: I = I[::-1]
    lo, hi = D[:, 1].min()-.02, D[:, 1].max()+.02; pane = [I]; C = []
    for a, b_, c, e in sorted(cuts, reverse=True):  # 앞에서 뒤로 잘라 나간다
        last = pane.pop(); f = clip(last, (c, hi), (c, lo)) if False else clip(last, (c, lo), (e, hi))
        r = clip(last, (e, hi), (c, lo)); q = clip(last, (b_, hi), (a, lo)) if False else clip(last, (a, lo), (b_, hi)); pane += [x for x in (r, q) if x is not None]
    pc = d.get("panepc", (1, 3, 0))
    if lod == 2: k.region("glass0", "side", tuple(I[:-1].mean(0)), **g)
    elif lod == 1:
        for sb, st, w, *_ in P:
            for s_ in (-w/2, w/2): k.line("pil", "side", [(sb+s_, lo), (st+s_, hi)], "edge", raw=True)
        for i, p in enumerate(pane): k.region(f"glass{i}", "side", tuple(p[:-1].mean(0)), piece=pc[i], **g)
    else:
        for i, p in enumerate(pane): k.line(f"pane{i}", "side", p, "edge", raw=True); k.region(f"glass{i}", "side", tuple(p[:-1].mean(0)), depth=.006, piece=pc[i], wall="#070808", **g)
    # 검은 테와 기둥
    if lod < 2:
        seeds = {}
        for i, p in enumerate(pane):
            m = p[:-1].mean(0); z = np.interp(m[0], *_edge(D, 0)); seeds.setdefault(pc[i], []).append((m[0], z+fr*.45) if lod == 0 else None)
        for (sb, st, w, *_), i in zip(sorted(P, reverse=True), range(9)):
            zm = float(np.interp(sb, *_edge(D, 0)))+.05; t = (zm-lo)/(hi-lo); sm = sb+(st-sb)*t; seeds.setdefault(pc[i], []).append((sm+w*.25, zm)); seeds.setdefault(pc[i+1], []).append((sm-w*.25, zm))
        for q, ps in seeds.items(): k.region(f"sash{q}", "side", *[p for p in ps if p], mat=d.get("sashmat", "glass"), color=d.get("sashcol", "#000000"), piece=q)
    b = yield
    if trim and lod == 0:  # 창 아래 은빛 몰딩
        a, c = trim; x = np.linspace(a, c, 9); ribbon(b, k.s, "side", [(q, float(np.interp(q, *_edge(D, 0)))-.004) for q in x], .010, -.0025, **CHR)


def _edge(D, top):
    """닫힌 선의 아래(0) 또는 위(1) 가장자리를 (s, z) 표로"""
    x = np.linspace(D[:, 0].min()+1e-4, D[:, 0].max()-1e-4, 80); z = []
    for q in x: h = [a[1]+(b[1]-a[1])*(q-a[0])/(b[0]-a[0]) for a, b in zip(D, D[1:]) if (a[0]-q)*(b[0]-q) <= 0 and a[0] != b[0]]; z.append((max if top else min)(h))
    return x, np.array(z)


def doors(k, lod, d):
    """문 틈: A 앞, B 가운데, C 뒤, S 아래. 창틀 위는 창 모양을 따라 32mm 밖"""
    o = d["doors"]; D = smooth(d["dlo"], 10, True)
    if lod < 2:
        T = inset(D, -o.get("lift", .030))
        for n in "ABCS":
            for q in ([] if n not in o else [list(o[n])] if not isinstance(o[n][0][0], (tuple, list)) else [list(v) for v in o[n]]):
                if n in "AC" and (lod or "top" not in o):  # 위쪽 문 틈이 없는 단계: 창 테두리 안쪽까지 이어 문 조각을 닫는다
                    e = np.array(q[0 if n == "A" else -1][:2], float); a_, d_ = D[:-1], D[1:]-D[:-1]; t_ = np.clip(((e-a_)*d_).sum(1)/np.maximum((d_*d_).sum(1), 1e-12), 0, 1); h_ = a_+d_*t_[:, None]; w_ = h_[np.argmin(np.linalg.norm(h_-e, axis=1))]; w_ = tuple(w_+(D[:-1].mean(0)-w_)*.12); q = [w_]+q if n == "A" else q+[w_]
                k.line("door"+n, "side", q[:-1]+[(q[-1][0], float(np.interp(q[-1][0], *_edge(T, 1)))+.0015)] if n in "BC" and "top" in o and lod == 0 else q, "gap")
        for i, p in enumerate(o["seed"]): k.region(f"door{i}", "side", p, piece=1+2*i, **PAINT)
        if lod == 0 and "top" in o:
            x0, x1 = o["top"]; x0 -= .007; x, z = _edge(T, 1); m = (x > x0+.004) & (x < x1-.004); k.line("doorT", "side", [(x0, float(np.interp(x0, x, z)))]+list(zip(x[m], z[m]))+[(x1, float(np.interp(x1, x, z)))]+([(x1, o["topz"])] if "topz" in o else []), "gap", raw=True)
            zt = _edge(D, 1)
            for i, q in enumerate(o["topseed"]): k.region(f"doorT{i}", "side", (q, float(np.interp(q, *zt))+.014), piece=1+2*i, **PAINT)
        for i, (a, z) in enumerate(d.get("handles", ())):
            if lod == 0: k.line(f"cup{i}", "side", [(a-.006+x*.074, z-.001+y*.026) for x, y in circle(0, 0, 1, 0, 360, 24, 3)], "edge", raw=True, tol=.0025); k.region(f"cup{i}", "side", (a, z), depth=.013, piece=1+2*i, wall="@", **PAINT)
    b = yield
    for i, (a, z) in enumerate(d.get("handles", ())):
        b.pc = 1+2*i+(k.sg < 0); handle(b, k.s, a, z, lod=lod, **d.get("handle", {}))
    if "mirror" in d:
        a, z, out, kw = d["mirror"]; P, N = k.s.pt("side", a, z); b.pc = 1+(k.sg < 0); mirror(b, np.array([P[0]+out, P[1], P[2]]), lod, **kw)
    b.pc = 0
    if lod == 0:  # 문 안쪽 판: 창 아래까지
        for i in range(len(o["seed"])):
            nx = dict(k.rim(f"door{i}")); st = max(nx, key=lambda v: -k.P[v][2]); L = [st]
            while nx.get(L[-1]) not in (None, st) and len(L) < 999: L.append(nx[L[-1]])
            zt = float(np.interp(o["seed"][i][0], *_edge(D, 0)))-.012; Q = np.array([(-k.P[v][1], k.P[v][2]) for v in L]+[(-k.P[st][1], k.P[st][2])]); Q = clip(Q, (9, zt), (-9, zt)) if area(Q) > 0 else clip(Q[::-1], (9, zt), (-9, zt))
            Q = Q[dp(np.concatenate([Q, Q[:, :1]*0], 1), .014, .6)][:-1]; m = Q.mean(0); O = [k.s.pt("side", *(m+(q-m)*.99), .012)[0] for q in Q]; I = [k.s.pt("side", *(m+(q-m)*.96), .075)[0] for q in Q]; n = len(Q); b.pc = 1+2*i+(k.sg < 0)
            b.raw(O+I, [(j, (j+1) % n, n+(j+1) % n, n+j) for j in range(n)], "plastic", "#17181a", smooth=20); b.raw(I, [list(range(n))], "fabric", "#1d1f21", smooth=20); b.pc = 0


def glazing(k, lod, d):
    """앞 유리와 뒤 유리, 보닛과 트렁크 틈"""
    for n in ("ws", "bl"):
        if n not in d: continue
        v = d[n].get("view", "top"); p = d[n]["p"]; O = smooth(p, 8); g = GLS if lod == 2 else dict(mat="tinted", color=d[n].get("color", "#6d7a80")); k.line(n, v, O, "edge", raw=True); fr = d[n].get("frit", .040); c = tuple(d[n]["seed"])
        if lod == 0:  # 가운데(x=0)에서 열린 선: 거울로 닫아 안쪽 테를 구한다
            sw = v == "top"; L = inopen(O[:, ::-1] if sw else O, fr); k.line(n+"i", v, L[:, ::-1] if sw else L, "edge", raw=True); m = (O[0][::-1] if sw else O[0])*.5+L[0]*.5+np.array([.01, 0]); fs_ = tuple(m[::-1] if sw else m)
            k.region(n+"f", v, fs_, mat="glass", color="#050606")
        k.region(n, v, c, **g)
    if lod < 2:
        for n in ("hoodgap", "trunkgap"):
            for i, q in enumerate(d.get(n, ())): (k.over(f"{n}{i}", *q[1:]) if q[0] == "over" else k.line(f"{n}{i}", q[0], q[1], "gap"))
        if "cowl" in d: k.region("cowl", *d["cowl"], mat="plastic", color="#101112", depth=.014, wall="#0c0d0e")
    b = yield


def _loop(k, name, end, p, lod, **o):
    """앞뒤 얼굴의 조각 선. 첫 점의 둘레 자리가 0 이면 가운데에서 열린 선(거울로 이어진다)"""
    G = smooth(p, 6) if p[0][0] == 0 else smooth(p, 6, True); k.line(name, end, G, "edge", raw=True, **o); return G


def _mid(p):
    q = np.array([v[:2] for v in p], float); q = np.concatenate([q, q[:1]]); w = np.array([area(np.array([q[0], q[i], q[i+1], q[0]])) for i in range(1, len(q)-2)]); c = np.array([(q[0]+q[i]+q[i+1])/3 for i in range(1, len(q)-2)]); return tuple((c*w[:, None]).sum(0)/w.sum())


def front(k, lod, d):
    """앞 얼굴: 등(lamps), 그릴(grilles), 흡기구(vents), 아래 검은 턱(lip), 틈(gaps)"""
    f = d["face"]; L, R = [], []
    for i, l in enumerate(f["lamps"]):
        L.append(_loop(k, f"lampF{i}", "F", l["p"], lod)); q = l.get("seed") or [_mid(l["p"])]
        if lod == 0: k.region(f"lampF{i}", "F", *q, mat="clear", color="#e8eef0")
        else: k.region(f"lampF{i}", "F", *q, mat="glass", color=l.get("far", "#4a5054"))
    for i, g in enumerate(f.get("grilles", ())):
        if lod == 2 and g.get("small"): R.append(None); continue
        R.append(_loop(k, f"grille{i}", "F", g["p"], lod)); q = g.get("seed") or [_mid(g["p"])]
        if g.get("rim") is not None and lod < 2: w = g.get("rimw", .012); O = R[i]; o = inopen(O, -w) if O[0][0] == 0 else inset(O, -w); k.line(f"rim{i}", "F", o, "edge", raw=True); m = O[len(O)//3]; e = O[len(O)//3+1]-m; e = e/np.linalg.norm(e); n = np.array([-e[1], e[0]]); c = m+n*w*.5; c = c if pdist(c[None], o)[0] < pdist(c[None], o+0)[0]+1 and pdist((m+n*w*.5)[None], o)[0] < w*.8 else m-n*w*.5; k.region(f"rim{i}", "F", tuple(c), **{**dict(mat="chrome", color="#d3d6d8", depth=-.003, wall="#5a5d60"), **g["rim"]})
        if lod == 0 and not g.get("flat"): k.region(f"grille{i}", "F", *q, skip=1)
        else: k.region(f"grille{i}", "F", *q, mat=g.get("mat", "plastic"), color=g.get("color", "#0d0e0f"), depth=0 if lod == 2 else g.get("flat", .02), wall=g.get("wall", "#17181a"))
    if lod < 2:
        for i, v in enumerate(f.get("vents", ())): _loop(k, f"vent{i}", "F", v["p"], lod); k.region(f"vent{i}", "F", *(v.get("seed") or [_mid(v["p"])]), mat=v.get("mat", "plastic"), color=v.get("color", "#0e0f10"), depth=v.get("depth", .026), wall=v.get("wall", "#17181a"))
        for i, g in enumerate(f.get("gaps", ())): k.line(f"gapF{i}", g[0], g[1], "gap")
    for i, l in enumerate(f.get("lip", ()) if lod < 2 or f.get("lipfar") else ()): k.line(f"lipF{i}", l.get("view", "F"), l["p"], "edge"); k.region(f"lipF{i}", l.get("view", "F"), *l["seed"], **{**dict(mat="plastic", color="#131416"), **l.get("o", {})})
    b = yield
    s = k.s
    for i, l in enumerate(f["lamps"]):
        if lod == 0:
            bucket(b, k, f"lampF{i}", l.get("deep", .055), l.get("shrink", .88), (0, -1, 0), dict(mat="plastic", color=l.get("floor", "#1c1e20")), dict(mat="chrome", color=l.get("wall", "#55595c")))
            for a, z, r in l.get("lens", ()): lens(b, s, "F", a, z, r, .030)
            for p, h, c in l.get("cells", ()): ribbon(b, s, "F", p, h, .022, .012, True, mat="chrome", color=c)
        if lod < 2:
            b.role = 1
            for p, h in l.get("drl", ()): ribbon(b, s, "F", short(smooth(p, (3, 2)[lod]), lod), h*(1, 1.2)[lod], (.010, -.011)[lod], (.008, 0)[lod], mat="plastic", color="#f2f6f8")
            b.role = 4
            for p, h in l.get("turn", ()):
                if lod == 0: ribbon(b, s, "F", p, h, .012, .006, mat="plastic", color="#c98a3c")
            b.role = 0
    for i, g in enumerate(f.get("grilles", ())):
        if lod == 2 or g.get("flat"): continue
        if lod == 0:
            bucket(b, k, f"grille{i}", g.get("deep", .055), .97, (0, -1, 0), dict(mat="dark", color="#050506"), BLK)
        n, z0, z1, h = g["bars"][:4]; o = g["bars"][4] if len(g["bars"]) > 4 else BLK; bars(b, s, "F", R[i], np.linspace(z0, z1, n if lod == 0 else max(2, n//2+1)), h*(1, 1.3)[lod], .008, (.022, 0)[lod], (4, 3)[lod], **({**o, "color": "#2a2c2e"} if o is BLK and lod else o))
        if lod == 0:
            for x in g.get("posts", ()): q = [z for z in (z0-.02, z1+.02)]; P = [s.pt("F", x, z, .014)[0] for z in q]; b.sweep([(.005, .008), (-.005, .008), (-.005, -.008), (.005, -.008)], P, up=(1, 0, 0), caps=False, **o)
    if lod < 2:
        for p, h, o in f.get("strips", ()): ribbon(b, s, "F", smooth(p, (3, 1)[lod]), h, (-.003, -.009)[lod], (.006, 0)[lod], **o)


def rear(k, lod, d):
    """뒤 얼굴: 후미등(lamps), 번호판 자리(recess), 아래 검은 턱(lip), 틈(gaps), 반사판(refl)"""
    f = d["tail"]
    for i, l in enumerate(f["lamps"]):
        _loop(k, f"lampR{i}", "R", l["p"], lod); q = l.get("seed") or [_mid(l["p"])]
        if lod == 0: k.region(f"lampR{i}", "R", *q, mat="clear", color="#8a1118")
        else: k.region(f"lampR{i}", "R", *q, mat="tile", color=l.get("far", "#5e0c12"))
    if lod < 2:
        for i, v in enumerate(f.get("recess", ())): _loop(k, f"recess{i}", "R", v["p"], lod); k.region(f"recess{i}", "R", *(v.get("seed") or [_mid(v["p"])]), **{**dict(depth=.016, wall="@"), **PAINT, **v.get("o", {})})
        for i, g in enumerate(f.get("gaps", ())): (k.over(f"gapR{i}", *g[1:]) if g[0] == "over" else k.line(f"gapR{i}", g[0], g[1], "gap"))
    for i, l in enumerate(f.get("lip", ()) if lod < 2 or f.get("lipfar") else ()): k.line(f"lipR{i}", l.get("view", "R"), l["p"], "edge"); k.region(f"lipR{i}", l.get("view", "R"), *l["seed"], **{**dict(mat="plastic", color="#131416"), **l.get("o", {})})
    b = yield
    s = k.s
    for i, l in enumerate(f["lamps"]):
        if lod == 0: bucket(b, k, f"lampR{i}", l.get("deep", .035), l.get("shrink", .93), (0, 1, 0), dict(mat="tile", color=l.get("floor", "#5a0a10")), dict(mat="tile", color=l.get("wall", "#3a080c")))
        if lod < 2:
            b.role = 2
            for p, h in l.get("strips", ()): ribbon(b, s, "R", short(smooth(p, (3, 2)[lod]), lod), h*(1, 1.3)[lod], (.010, -.010)[lod], (.008, 0)[lod], mat="retro", color="#e0202a")
            for r, key, c in ((5, "rev", "#e6eaec"), (4, "turn", "#c8762a"), (3, "stop", "#c0161f")):
                b.role = r
                for p, h in l.get(key, ()):
                    if lod == 0: ribbon(b, s, "R", p, h, .012, .006, mat="plastic", color=c)
            b.role = 0
    if lod == 0:
        for p, h in f.get("refl", ()): ribbon(b, s, "R", p, h, -.006, .010, True, mat="retro", color="#a3131b")
    if lod < 2:
        for p, h, o in f.get("strips", ()): ribbon(b, s, "R", smooth(p, (3, 1)[lod]), h, (-.003, -.009)[lod], (.006, 0)[lod], **o)


def middle(b, s, lod, d):
    """좌우로 나누지 않는 것: 번호판, 와이퍼, 안테나, 지붕 레일, 스포일러"""
    if "plate" in d["face"]: z, o = d["face"]["plate"]; plate(b, s, "F", z, lod, out=o if lod < 2 else .02)
    if "plate" in d["tail"]: z, o = d["tail"]["plate"]; plate(b, s, "R", z, lod, out=o if lod < 2 else .025)
    def pt(a, x, dep): P, N = s.pt("top", a, abs(x), dep); f = np.array([-1 if x < 0 else 1, 1, 1]); return P*f, N*f
    if lod == 0:
        for A in d.get("wipers", ()):  # (굴대 자리, 날의 두 끝): 위에서 본 (s, x)
            (s0, x0), (s1, x1), (s2, x2_) = A; Q = [pt(lerp(s1, s2, t), lerp(x1, x2_, t), -.010) for t in (0, .5, 1)]; b.sweep([(.009, 0), (0, .010), (-.009, 0), (0, -.012)], [q[0] for q in Q], up=Q[1][1], mat="dark", color="#0b0c0d", smooth=20)
            M, N = pt(lerp(s1, s2, .55), lerp(x1, x2_, .55), -.020); P0, _ = pt(s0, x0, -.006); b.sweep([(.010, .004), (-.010, .004), (-.010, -.004), (.010, -.004)], [P0, lerp(P0, M, .4)+N*.004, M], up=N, mat="dark", color="#121314", smooth=20, caps=False)
    if lod == 0 and "fuel" in d: a, c, e, f, r = d["fuel"]; ribbon(b, s, "side", rr(a, c, e, f, r, 3), .0045, -.0036, mat="plastic", color="#0b0c0d")  # 주유구 뚜껑 금(왼쪽만)
    if "fin" in d and lod < 2:
        P, _ = pt(d["fin"], 0, 0); V = [(0, -.085, -.004), (.020, .03, -.012), (.022, .085, -.018), (-.022, .085, -.018), (-.020, .03, -.012), (0, .060, .052), (0, .092, .046)]; b.raw([P+np.array(v) for v in V], [(0, 1, 5), (1, 2, 6, 5), (0, 5, 4), (4, 5, 6, 3), (2, 3, 6)], "carpaint", "@#ffffff", smooth=50)
    if "rails" in d and lod < 2:
        a, c, x, h = d["rails"]; o = d.get("railmat", dict(mat="alu", color="#a9aeb1"))
        for sg in (1, -1):
            n = 6 if lod == 0 else 3; T = np.linspace(0, 1, n+1); Q = [pt(lerp(a, c, t), sg*(x(lerp(a, c, t)) if callable(x) else x), 0) for t in T]; lift = [-.004]+[h]*(n-1)+[-.004]; T2 = [q[0]+q[1]*l for q, l in zip(Q, lift)]
            if n > 3: T2[1] = lerp(T2[0], T2[1], 1)*1; e = .35; T2 = [T2[0], lerp(Q[0][0], Q[1][0], e)+Q[0][1]*h*.92]+T2[1:-1]+[lerp(Q[-1][0], Q[-2][0], e)+Q[-1][1]*h*.92, T2[-1]]
            b.sweep([(.017, -.010), (.017, .008), (.008, .014), (-.008, .014), (-.017, .008), (-.017, -.010)] if lod == 0 else [(.016, -.01), (.016, .012), (-.016, .012), (-.016, -.01)], T2, up=(0, 0, 1), smooth=50, caps=False, **o)


META = {}  # 게임이 읽는 차마다의 치수(kit 머리말의 cars)


def meta(id, s, d):
    """바퀴, 실내, 문 축, 좌석, 등 자리. 게임 좌표(x 왼쪽, y 위, z 앞)"""
    R, w = d["R"], d.get("tw", .205)*d["R"]/.33; r2 = lambda v: [round(float(q), 4) for q in v]; X = []
    for a in d["axles"]: P, _ = s.pt("side", a, R+(R+d.get("arch", (.046, 2))[0])+.012); X.append(P[0]-d.get("tuck", .016)-w*.52)
    m = dict(L=d["dim"][0], W=d["dim"][1], H=d["dim"][2], ax=r2(d["axles"]), tr=r2(X), R=round(R, 4), ws=round(d.get("tw", .205)/.205, 3), wheels=d.get("wheels", ["wheel-a"]), cab=[[c[0]]+r2(c[1:]) for c in d.get("cabin", ())])
    m["doors"] = [r2((s.pt("side", a, z)[0][0]-.03, z, a)) for a, z in d.get("hinge", ())]; m["slide"] = d.get("slide", 0); m.update({q: d[q] for q in ("rearWheel", "rearR") if q in d}); m["seats"] = [r2(q) for q in d.get("seats", ())]
    for n, v in (("lf", "F"), ("lr", "R")):
        if n in d: a0, z0, a1, z1, h = d[n]; P, Q = s.pt(v, a0, z0, -.004)[0], s.pt(v, a1, z1, -.004)[0]; m[n] = r2((P[0], P[2], -P[1], Q[0], Q[2], -Q[1], h))
    META[id] = m


def make(id, d, size="XL"):
    d["id"] = id; box = {}
    def skin():
        if "s" not in box: box["s"] = Skin(d); meta(id, box["s"], d)
        return box["s"]
    @part(id, size, smooth=40, ao=.92)
    def f(b, lod):
        s = skin(); cut = []
        for sg in (1, -1):
            with b.at(scale=(sg, 1, 1)):
                k = Sheet(s, lod); k.sg = sg; G = [g(k, lod, d) for g in d["do"]]; [next(g) for g in G]; k.solve(); shell(b, k)
                for g in G:
                    try: g.send(b)
                    except StopIteration: pass
            cut = cut+[len(b.f)]
        if "bus" not in d: b.half = tuple(cut)
        for g in d.get("mid", ()): g(b, s, lod, d)
        b.pc = b.role = 0
    CARS[id] = d; return f


CARS = {}


# ── 차 정의 ───────────────────────────────────────────
def creases(sh=.6, belt=.5, nose=.30, tail=.6, low=.3, first=1, back=3, extra=()):
    """접힌 모서리: 어깨선, 창 아래, 보닛 앞끝, 트렁크 끝, 아래 문 결"""
    return [("A", [(u, 5) for u in range(first, 19)], [sh*.6]+[sh]*15+[sh*.5]), ("A", [(u, 6) for u in range(back, 16)], [belt*.4]+[belt]*(15-back)), ("F", [(q, 6) for q in range(8)], nose), ("R", [(q, 6) for q in range(8)], tail), ("A", [(u, 2) for u in range(3, 17)], low), *extra]


def morph(d, sm, zm=((0, 0), (1, 1)), xs=1., **new):
    """이미 있는 차의 앞뒤(sm), 높이(zm), 너비(xs)를 옮겨 새 차의 밑그림으로 쓴다"""
    S = lambda v: float(np.interp(v, *zip(*sm))) if sm[0][0] <= v <= sm[-1][0] else float(v-sm[0][0]+sm[0][1] if v < sm[0][0] else v-sm[-1][0]+sm[-1][1]); Z = lambda v: float(np.interp(v, *zip(*zm))) if v <= zm[-1][0] else float(v-zm[-1][0]+zm[-1][1])
    sz = lambda L: [(S(p[0]), Z(p[1]), *p[2:]) for p in L]; sx = lambda L: [(S(p[0]), p[1]*xs, *p[2:]) for p in L]; o = dict(d); D = d["doors"]
    o.update(plan=sx(d["plan"]), rc=[S(v) for v in d["rc"]], fc=[S(v) for v in d["fc"]], belt_s=[S(v) for v in d["belt_s"]], rows=[[(S(a), b, Z(c)) for a, b, c in r] for r in d["rows"]], cant=[(S(a), b*xs, Z(c)) for a, b, c in d["cant"]], axles=tuple(S(a) for a in d["axles"]), flare=(d["flare"][0], d["flare"][1], Z(d["flare"][2])))
    for k in ("fp", "rp", "deck", "cab", "hood", "dlo", "handles", "hinge"): o[k] = sz(d[k])
    o["pillars"] = [(S(a), S(b), *r) for a, b, *r in d["pillars"]]; o["doors"] = {**D, **{k: sz(D[k]) for k in "ABCS"+"" if k in D}, "seed": sz(D["seed"]), "top": tuple(S(v) for v in D["top"]), "topseed": tuple(S(v) for v in D["topseed"]), **({"topz": Z(D["topz"])} if "topz" in D else {})}
    if "fuel" in d: a, b, c, e, r = d["fuel"]; o["fuel"] = (S(a), S(a)+(b-a), Z(c), Z(c)+(e-c), r)
    a, z, out, kw = d["mirror"]; o["mirror"] = (S(a), Z(z), out, kw)
    for k in ("ws", "bl"): o[k] = {**d[k], "p": sx(d[k]["p"]) if d[k].get("view", "top") == "top" else [(p[0]*xs, Z(p[1]), *p[2:]) for p in d[k]["p"]], "seed": (S(d[k]["seed"][0]), d[k]["seed"][1]) if d[k].get("view", "top") == "top" else (d[k]["seed"][0], Z(d[k]["seed"][1])), "fseed": (S(d[k]["fseed"][0]), d[k]["fseed"][1]) if d[k].get("view", "top") == "top" else (d[k]["fseed"][0], Z(d[k]["fseed"][1]))}
    o["hoodgap"] = [(v, sx(p)) if v == "top" else (v, p) for v, p in d["hoodgap"]]; o["cowl"] = (d["cowl"][0], (S(d["cowl"][1][0]), d["cowl"][1][1])); o["wipers"] = [[(S(a), x) for a, x in w] for w in d.get("wipers", ())]
    if "fin" in d: o["fin"] = S(d["fin"])
    o["cabin"] = [(i, x, Z(y), S(s), a*xs, b*(Z(1.3)-Z(.3)), c) for i, x, y, s, a, b, c in d["cabin"]]; o["seats"] = [(x*xs, Z(y), S(s)) for x, y, s in d["seats"]]; o.update(new); return o


ALL = [arches, windows, doors, glazing, front, rear]
# 준중형 세단: 낮은 코, 활처럼 흐르는 지붕, 짧은 트렁크
COMPACT = dict(dim=(4.66, 1.825, 1.43), axles=(-1.265, 1.445), R=.320, belt_s=(-2.10, -1.62, 1.02, 1.93), creases=creases(), flare=(.012, .43, .32), wheels=["wheel-a"],
  plan=[(-2.33, .70), (-2.12, .815), (-1.80, .880), (-1.30, .9075), (-.6, .9125), (.7, .9125), (1.35, .903), (1.70, .872), (1.95, .815), (2.2, .72)],
  rc=[-2.06, -2.10, -2.13, -2.13, -2.12, -2.11, -2.10], fc=[1.93, 1.97, 2.0, 2.0, 1.98, 1.95, 1.93],
  rows=[[(-2.1, -.085, .30), (-1.3, -.075, .23), (0, -.075, .185), (1.4, -.075, .19), (2, -.085, .205)],
        [(-2.1, -.035, .37), (-1.3, -.032, .295), (0, -.034, .245), (1.4, -.034, .255), (2, -.035, .275)],
        [(-2.1, -.004, .50), (-1.3, -.006, .43), (0, -.006, .365), (1.4, -.010, .38), (2, -.004, .41)],
        [(-2.1, -.010, .65), (-1.3, -.028, .60), (0, -.034, .55), (1.4, -.022, .535), (2, -.004, .52)],
        [(-2.1, -.016, .82), (-1.3, -.030, .805), (0, -.034, .765), (1.4, -.024, .710), (2, -.012, .620)],
        [(-2.1, -.004, .905), (-1.3, .002, .875), (0, .002, .828), (1.4, .002, .778), (2, -.018, .688)],
        [(-2.1, -.045, .990), (-1.3, -.052, .985), (0, -.050, .950), (.9, -.054, .928), (1.4, -.066, .865), (2, -.050, .735)]],
  fp=[(2.20, .19), (2.275, .265), (2.325, .39), (2.33, .52), (2.315, .61), (2.28, .675), (2.215, .725)],
  rp=[(-2.20, .29), (-2.29, .37), (-2.33, .50), (-2.325, .64), (-2.275, .78), (-2.265, .90), (-2.285, 1.015)],
  deck=[(-2.285, 1.015), (-2.1, 1.036), (-1.85, 1.054), (-1.66, 1.068)], cab=[(-1.60, 1.088), (-1.25, 1.225), (-.85, 1.352), (-.45, 1.415), (-.05, 1.432), (.30, 1.385), (.75, 1.205), (1.17, .985)],
  hood=[(1.235, .960), (1.55, .918), (1.85, .852), (2.08, .782), (2.215, .725)], cant=[(-1.60, .70, 1.045), (-1.22, .665, 1.185), (-.80, .610, 1.312), (-.35, .592, 1.360), (.10, .600, 1.338), (.50, .640, 1.215), (.95, .735, .985)],
  dlo=[(.945, .967, 0), (.80, 1.055), (.60, 1.150), (.36, 1.243), (.10, 1.300), (-.20, 1.325), (-.52, 1.312), (-.80, 1.262), (-1.05, 1.182), (-1.28, 1.080), (-1.42, 1.012, 0), (-1.30, 1.000), (-.8, .993), (0, .978), (.6, .967)],
  pillars=[(-.185, -.215, .105), (-1.045, -1.085, .060)],
  doors=dict(A=[(.84, 1.055), (.92, 1.012), (.966, .974), (.970, .935), (.957, .88), (.950, .80), (.956, .70), (.968, .58), (.965, .42), (.94, .315, 0), (.88, .282)], S=[(.88, .282), (.4, .274), (-.3, .274), (-.76, .284)], B=[(-.155, .27), (-.165, .5), (-.180, .8), (-.187, .98), (-.215, 1.33)],
             C=[(-.76, .284), (-.80, .34), (-.835, .46), (-.90, .60), (-.985, .72), (-1.03, .84), (-1.045, .98), (-1.085, 1.16), (-1.10, 1.23)], seed=[(.4, .5), (-.45, .5)], top=(-1.105, .84), topz=1.055, topseed=(.3, -.5)),
  handles=[(-.02, .872), (-.885, .892)], fuel=(-1.72, -1.56, .78, .92, .03), mirror=(.735, 1.0, .150, dict(arm=(-.10, .0, -.085))),
  ws=dict(p=[(1.115, 0), (1.10, .3), (1.05, .58), (.985, .695, 0), (.72, .655), (.50, .605), (.32, .560, 0), (.292, .40), (.30, .2), (.303, 0)], seed=(.7, .1), fseed=(1.09, .05)),
  bl=dict(p=[(-1.565, 0), (-1.55, .35), (-1.485, .575, 0), (-1.20, .555), (-.93, .515, 0), (-.885, .40), (-.862, .2), (-.855, 0)], seed=(-1.2, .1), fseed=(-1.55, .05), frit=.03),
  hoodgap=[("top", [(1.185, 0), (1.172, .3), (1.125, .58), (1.055, .748, 0)]), ("top", [(1.055, .748), (1.3, .762), (1.6, .752), (1.85, .722), (1.985, .66), (2.08, .52), (2.145, .28), (2.165, 0)]), ("top", [(1.055, .748), (.985, .695)])], cowl=("top", (1.14, .05)),
  trunkgap=[("uv", [(3.35, 13), (3.35, 11), (3.2, 9.4, 0)]), ("over", "R", 3.2, [(3.2, 9.4), (2, 9.25), (1, 9.2)], [(3.2, 5.2), (3.05, 4.4), (2.9, 3.85, 0), (4, 3.75), (5.5, 3.72), (7, 3.72)])],
  wipers=[((1.13, .60), (1.075, .62), (1.045, .02)), ((1.15, -.04), (1.095, -.02), (1.01, -.52))], fin=-.80,
  cabin=[("cabin-front", 0, .27, -.02, 1, .97, 1), ("cabin-bench", 0, .27, -.88, 1, .97, 1)], hinge=[(.93, .60), (-.19, .60)], seats=[(.37, .62, .20), (-.37, .62, .20), (.37, .62, -.72), (-.37, .62, -.72), (0, .62, -.72)],
  lf=(.445, .616, 1.045, .718, .02), lr=(.39, .885, 1.08, .885, .03), do=ALL, mid=[middle],
  face=dict(lamps=[dict(p=[(.415, .604, 0), (.400, .648, 0), (.62, .688), (.85, .716), (1.09, .742, 0), (1.05, .700), (.92, .652), (.72, .615), (.55, .601)], drl=[([(.445, .616), (.60, .612), (.76, .634), (.92, .667), (1.045, .718)], .011)], lens=[(.585, .643, .026), (.70, .661, .026), (.815, .683, .024)], turn=[(seg((.88, .690), (.99, .713), 2), .014)])],
            grilles=[dict(p=[(0, .640), (.29, .633), (.385, .600, 0), (.425, .52), (.375, .41), (.30, .350, 0), (0, .338)], bars=(6, .385, .605, .013), rim={})],
            vents=[dict(p=[(.72, .490, 0), (.80, .512, 0), (.875, .43), (.880, .335, 0), (.805, .325, 0), (.79, .41)])], gaps=[("side", [(1.86, .735), (1.835, .66), (1.795, .60), (1.76, .50)])], lip=[dict(p=[(0, .262), (.5, .262), (.85, .268), (1.05, .28), (1.3, .285)], seed=[(.3, .235)])], plate=(.455, .018)),
  tail=dict(lamps=[dict(p=[(.36, .905, 0), (.36, .868, 0), (.66, .852), (.76, .80), (1.00, .79), (1.10, .83), (1.12, .905, 0), (.95, .925), (.65, .915)], seed=[(.5, .885), (.9, .87)], strips=[([(.39, .885), (.66, .882), (.85, .895), (1.08, .885)], .010), ([(.72, .838), (.80, .812), (.98, .806), (1.08, .840)], .010)], rev=[(seg((.80, .850), (.92, .852), 2), .024)], turn=[(seg((.94, .852), (1.05, .858), 2), .024)])],
            recess=[dict(p=[(0, .815), (.30, .812, 0), (.315, .69, 0), (0, .685)], seed=[(.1, .75)])], lip=[dict(p=[(0, .40), (.5, .40), (.80, .385), (1.0, .33), (1.3, .29)], seed=[(.3, .34)])], gaps=[("side", [(-1.60, .66), (-1.80, .70), (-2.0, .72)])], refl=[(seg((.66, .455), (.86, .450), 3), .022)], plate=(.748, .004)))
make("car-compact", COMPACT)

# 중형 세단: 넓고 낮은 앞, 가로로 이어진 가는 등
MID = morph(COMPACT, [(-2.33, -2.45), (-1.62, -1.67), (-1.265, -1.33), (-.19, -.23), (.95, .99), (1.445, 1.51), (2.33, 2.45)], [(0, 0), (.19, .185), (.95, .955), (1.432, 1.445)], 1.0193, dim=(4.90, 1.86, 1.445), R=.334, tw=.215, wheels=["wheel-d"], creases=creases(.65, .5, .35, .65, .35),
  handle=dict(L=.225), trim=(.80, -1.36),
  face=dict(lamps=[dict(p=[(0, .688), (.45, .690), (.80, .706), (1.14, .738, 0), (1.10, .708), (.84, .678), (.45, .663), (0, .660)], seed=[(.2, .675)], shrink=.96, deep=.02, drl=[([(0, .674), (.45, .676), (.82, .692), (1.09, .722)], .011)], far="#777d81"),
                    dict(p=[(.66, .600, 0), (1.02, .640, 0), (1.05, .575), (.98, .505, 0), (.71, .488, 0)], lens=[(.755, .553, .032), (.875, .563, .032)], turn=[(seg((.93, .60), (1.0, .605), 2), .012)])],
            grilles=[dict(p=[(0, .565), (.42, .560), (.56, .520, 0), (.57, .43), (.50, .335, 0), (0, .325)], bars=(5, .36, .53, .012), rim=dict(mat="glass", color="#101112"), rimw=.014)],
            vents=[dict(p=[(.72, .440, 0), (.97, .458, 0), (.93, .345, 0), (.68, .325, 0)])], gaps=[("side", [(1.95, .735), (1.915, .66), (1.875, .60), (1.83, .50)])], lip=[dict(p=[(0, .255), (.5, .255), (.85, .262), (1.05, .272), (1.35, .28)], seed=[(.3, .23)])], plate=(.440, .020)),
  tail=dict(lamps=[dict(p=[(0, .925), (.55, .925), (.90, .932), (1.15, .925, 0), (1.10, .845), (.95, .815, 0), (.72, .825), (.60, .885), (0, .888)], seed=[(.2, .905), (.65, .90), (.9, .88)], shrink=.97, strips=[([(0, .907), (.55, .907), (.85, .912), (1.10, .902)], .012), ([(.76, .842), (.94, .834), (1.07, .855)], .010)], rev=[(seg((.72, .872), (.86, .870), 2), .022)], turn=[(seg((.88, .872), (1.03, .874), 2), .022)])],
            recess=[dict(p=[(0, .560), (.30, .558, 0), (.325, .435, 0), (0, .430)], seed=[(.1, .50)])], lip=[dict(p=[(0, .375), (.45, .375), (.62, .42), (.95, .41), (1.35, .30)], seed=[(.3, .32)])], gaps=[("side", [(-1.67, .67), (-1.88, .71), (-2.1, .73)])], refl=[(seg((.70, .48), (.92, .478), 3), .018)], plate=(.497, .004)),
  lf=(.02, .674, 1.09, .722, .02), lr=(.02, .907, 1.10, .902, .025))
make("car-mid", MID)


# 대형 세단: 곧추선 큰 그릴, 긴 보닛, 각을 살린 뒤 기둥
LARGE = morph(COMPACT, [(-2.33, -2.51), (-1.62, -1.75), (-1.265, -1.34), (-.19, -.26), (.95, .98), (1.445, 1.555), (2.33, 2.51)], [(0, 0), (.19, .18), (.95, .968), (1.432, 1.465)], 1.030, dim=(5.02, 1.88, 1.465), R=.348, tw=.235, wheels=["wheel-b"], creases=creases(.7, .5, .45, .65, .35), handle=dict(L=.23), trim=(.84, -1.44), hoodz=0,
  cab=[(-1.71, 1.108), (-1.40, 1.258), (-1.03, 1.390), (-.55, 1.448), (-.08, 1.463), (.32, 1.418), (.78, 1.232), (1.205, 1.003)],
  cant=[(-1.70, .722, 1.062), (-1.37, .690, 1.205), (-1.00, .634, 1.338), (-.5, .610, 1.388), (.06, .618, 1.369), (.50, .656, 1.243), (.975, .757, 1.003)],
  dlo=[(.975, .986, 0), (.82, 1.075), (.60, 1.176), (.34, 1.272), (.06, 1.330), (-.28, 1.354), (-.65, 1.343), (-.98, 1.290), (-1.25, 1.196), (-1.44, 1.092), (-1.51, 1.034, 0), (-1.40, 1.020), (-.9, 1.012), (-.1, .996), (.6, .985)],
  pillars=[(-.255, -.285, .105), (-1.115, -1.150, .062)],
  bl=dict(p=[(-1.675, 0), (-1.66, .36), (-1.60, .595, 0), (-1.33, .578), (-1.09, .538, 0), (-1.045, .42), (-1.02, .2), (-1.012, 0)], seed=(-1.3, .1), fseed=(-1.66, .05), frit=.03),
  face=dict(lamps=[dict(p=[(.52, .598, 0), (.495, .672, 0), (.80, .708), (1.13, .755, 0), (1.10, .69), (1.00, .612), (.92, .582, 0), (.72, .588)], drl=[([(.535, .612), (.74, .603), (.905, .600), (1.015, .655), (1.085, .735)], .013)], lens=[(.635, .644, .027), (.765, .653, .027), (.885, .664, .025)])],
            grilles=[dict(p=[(0, .678), (.31, .674), (.425, .645, 0), (.455, .50), (.41, .342, 0), (.31, .312), (0, .308)], bars=(3, .40, .60, .008), posts=[.045+.075*i for i in range(6)], rim={}, rimw=.016)],
            vents=[dict(p=[(.62, .352, 0), (.66, .430, 0), (1.00, .462, 0), (.96, .392)])], strips=[([(.60, .334), (.80, .352), (.99, .392)], .010, CHR)], gaps=[("side", [(2.03, .75), (1.985, .67), (1.945, .60), (1.90, .50)])], lip=[dict(p=[(0, .245), (.5, .245), (.85, .252), (1.05, .262), (1.40, .27)], seed=[(.3, .225)])], plate=(.400, .022)),
  tail=dict(lamps=[dict(p=[(.60, .938, 0), (1.19, .932, 0), (1.18, .78), (1.07, .698, 0), (.93, .712), (.875, .83), (.60, .862, 0)], seed=[(1.03, .85)], strips=[([(.63, .915), (.95, .917), (1.15, .905)], .013), ([(.915, .80), (.985, .735), (1.115, .735)], .012)], rev=[(seg((.93, .862), (1.02, .862), 2), .026)], turn=[(seg((1.05, .862), (1.15, .862), 2), .026)])],
            recess=[dict(p=[(0, .820), (.30, .818, 0), (.32, .695, 0), (0, .690)], seed=[(.1, .75)])], strips=[([(0, .900), (.30, .900), (.585, .900)], .016, CHR), ([(.58, .335), (.70, .333), (.82, .330)], .040, CHR)], lip=[dict(p=[(0, .372), (.55, .372), (.90, .375), (1.35, .30)], seed=[(.3, .32)])], gaps=[("side", [(-1.69, .675), (-1.92, .715), (-2.14, .735)])], refl=[(seg((.72, .47), (.94, .468), 3), .016)], plate=(.757, .004)),
  lf=(.535, .612, 1.085, .735, .02), lr=(.63, .915, 1.15, .905, .025))
make("car-large", LARGE)

def quarter(n=7, soft=.55):
    """뒤 기둥 아래의 턱을 없앤다: 뒤 칸들에서 어깨부터 지붕 옆까지를 한 굽이로 잇는다"""
    def f(A, F, R):
        for u in range(0, n+2):
            w = 1. if u < n else soft if u == n else soft*.4
            if u <= ND: continue
            a, c = A[u, 4].copy(), A[u, NK+3].copy(); m = np.array([lerp(a[0], c[0], .35), A[u, 5, 1]+.002, lerp(A[u, 5, 2], A[u, 6, 2], .72)])
            for j, t in ((5, .24), (6, .44), (7, .60), (8, .80)): A[u, j] = lerp(A[u, j], a*(1-t)**2+2*m*t*(1-t)+c*t*t, w)
        for u in range(1, ND+1):
            for j in range(5, NK+4): A[u, j] = lerp(A[u, j], lerp(A[0, j], A[ND+1, j], u/(ND+1)), 1 if j < NK+3 else .6)
    return f


# 경차: 짧은 코, 곧추선 뒤, 큰 유리
CITY = dict(dim=(3.595, 1.595, 1.49), axles=(-1.30, 1.10), R=.278, tw=.170, arch=(.040, 2.1), belt_s=(-1.62, -1.575, .99, 1.45), tb=1, tweak=[quarter()], creases=creases(.55, .5, .30, .30, .25, back=8, extra=[("A", [(7, j) for j in range(8, 14)], .55)]), flare=(.010, .39, .28), wheels=["wheel-c"],
  ra=[1, .955, .885, .785, .66, .445, .22, 0], rb=[0, .40, .70, .86, .935, .98, 1, 1],
  plan=[(-1.80, .64), (-1.64, .712), (-1.40, .765), (-1.0, .790), (-.4, .7975), (.6, .7975), (1.0, .790), (1.30, .757), (1.50, .700), (1.70, .61)],
  rc=[-1.57, -1.61, -1.64, -1.64, -1.63, -1.62, -1.60], fc=[1.43, 1.47, 1.50, 1.50, 1.49, 1.47, 1.45],
  rows=[[(-1.6, -.070, .285), (-1.2, -.062, .225), (0, -.062, .185), (1.1, -.062, .19), (1.5, -.070, .205)],
        [(-1.6, -.030, .355), (-1.2, -.028, .290), (0, -.029, .245), (1.1, -.029, .255), (1.5, -.030, .275)],
        [(-1.6, -.004, .485), (-1.2, -.005, .43), (0, -.005, .370), (1.1, -.008, .385), (1.5, -.004, .41)],
        [(-1.6, -.008, .64), (-1.2, -.022, .605), (0, -.028, .560), (1.1, -.018, .545), (1.5, -.004, .525)],
        [(-1.6, -.012, .815), (-1.2, -.025, .805), (0, -.028, .775), (1.1, -.020, .720), (1.5, -.010, .630)],
        [(-1.6, -.004, .905), (-1.2, .002, .885), (0, .002, .840), (1.1, .002, .790), (1.5, -.014, .700)],
        [(-1.6, -.026, 1.022), (-1.2, -.040, 1.002), (0, -.043, .962), (.85, -.046, .940), (1.1, -.058, .885), (1.5, -.044, .752)]],
  fp=[(1.700, .19), (1.762, .265), (1.795, .385), (1.797, .51), (1.783, .61), (1.757, .680), (1.712, .745)],
  rp=[(-1.690, .285), (-1.765, .36), (-1.797, .49), (-1.792, .64), (-1.775, .80), (-1.772, .92), (-1.768, 1.005)],
  deck=[(-1.768, 1.005), (-1.758, 1.018), (-1.748, 1.026), (-1.740, 1.032)],
  cab=[(-1.728, 1.045), (-1.690, 1.190), (-1.640, 1.330), (-1.590, 1.418), (-1.32, 1.462), (-.80, 1.488), (-.22, 1.490), (.19, 1.464), (.49, 1.340), (.79, 1.165), (1.07, .990)],
  cant=[(-1.660, .678, 1.046), (-1.612, .640, 1.165), (-1.555, .606, 1.290), (-1.490, .590, 1.347), (-1.26, .578, 1.378), (-.80, .573, 1.398), (-.22, .573, 1.398), (.16, .582, 1.370), (.44, .608, 1.248), (.70, .652, 1.086), (.955, .705, .972)],
  hood=[(1.115, .972), (1.30, .938), (1.48, .885), (1.62, .815), (1.712, .745)],
  dlo=[(.880, .986, 0), (.70, 1.052), (.58, 1.130), (.44, 1.210), (.30, 1.276), (.16, 1.328), (-.22, 1.358), (-.72, 1.352), (-.90, 1.332), (-1.015, 1.275, 0), (-1.035, 1.17), (-.985, 1.070, 0), (-.80, 1.036), (-.45, 1.010), (0, .996), (.5, .988)],
  pillars=[(-.075, -.095, .095)], panepc=(1, 3),
  doors=dict(A=[(.77, 1.052), (.86, 1.018), (.912, .985), (.925, .940), (.922, .88), (.912, .78), (.885, .68), (.835, .58), (.782, .46), (.755, .36), (.735, .305, 0), (.68, .284)], S=[(.68, .284), (.3, .276), (-.3, .276), (-.80, .286)], B=[(-.045, .272), (-.055, .5), (-.068, .8), (-.075, 1.0), (-.095, 1.33)],
             C=[(-.80, .286), (-.832, .36), (-.872, .47), (-.935, .58), (-1.005, .70), (-1.050, .84), (-1.066, 1.0), (-1.078, 1.17), (-1.050, 1.27), (-1.00, 1.33)], seed=[(.4, .5), (-.40, .5)], top=(-1.03, .77), topz=1.052, topseed=(.3, -.5)),
  handles=[(.085, .885), (-.835, .905)], handle=dict(L=.19), fuel=(-1.40, -1.27, .75, .87, .03), mirror=(.725, 1.03, .140, dict(size=(.19, .135, .10), arm=(-.095, .0, -.09))),
  ws=dict(p=[(1.015, 0), (1.003, .28), (.960, .52), (.905, .650, 0), (.68, .618), (.45, .578), (.235, .543, 0), (.200, .40), (.203, .2), (.205, 0)], seed=(.6, .1), fseed=(.99, .05)),
  bl=dict(view="back", p=[(0, 1.068), (.36, 1.072), (.545, 1.085, 0), (.525, 1.24), (.495, 1.375, 0), (.30, 1.395), (0, 1.400)], seed=(.1, 1.25), fseed=(.1, 1.078), frit=.03),
  hoodgap=[("top", [(1.075, 0), (1.064, .28), (1.030, .50), (.985, .668, 0)]), ("top", [(.985, .668), (1.15, .672), (1.33, .648), (1.48, .60), (1.585, .50), (1.645, .28), (1.660, 0)]), ("top", [(.985, .668), (.905, .650)])], cowl=("top", (1.04, .05)),
  wipers=[((1.03, .52), (.985, .55), (.955, .02)), ((1.045, -.04), (1.005, -.02), (.945, -.44))], fin=-1.38,
  cabin=[("cabin-front", 0, .27, .10, .86, 1.0, .88), ("cabin-bench", 0, .29, -.68, .86, 1.0, .85)], hinge=[(.89, .60), (-.08, .60)], seats=[(.32, .64, .30), (-.32, .64, .30), (.32, .64, -.54), (-.32, .64, -.54)],
  do=ALL, mid=[middle],
  face=dict(lamps=[dict(p=[(.46, .560, 0), (.44, .655), (.50, .690), (.70, .712), (.90, .745, 0), (.915, .67), (.86, .585), (.74, .545)], drl=[([(.475, .665), (.62, .688), (.80, .706), (.885, .716)], .012), ([(.60, .566), (.74, .564), (.84, .600), (.885, .67)], .010)], lens=[(.565, .622, .034), (.70, .635, .034)], turn=[(seg((.79, .65), (.85, .665), 2), .03)])],
            grilles=[dict(p=[(0, .630), (.30, .628), (.385, .606, 0), (.375, .575), (.30, .562), (0, .560)], bars=(2, .582, .608, .010), rim=dict(mat="glass", color="#101112"), rimw=.012, deep=.03),
                      dict(p=[(0, .425), (.46, .432), (.58, .415, 0), (.52, .315, 0), (.44, .300), (0, .297)], bars=(4, .32, .405, .010), deep=.04)],
            vents=[dict(p=[(.66, .435, 0), (.80, .445, 0), (.79, .345, 0), (.63, .335, 0)])], gaps=[("side", [(1.385, .755), (1.365, .67), (1.34, .60), (1.32, .52)])], lip=[dict(p=[(0, .262), (.4, .262), (.70, .268), (.88, .28), (1.05, .285)], seed=[(.2, .235)])], plate=(.490, .016)),
  tail=dict(lamps=[dict(p=[(.60, .965, 0), (.93, .955, 0), (.945, .80), (.915, .665, 0), (.74, .655), (.655, .70), (.635, .85)], strips=[([(.655, .945), (.80, .945), (.905, .94)], .012), ([(.675, .74), (.73, .690), (.885, .695)], .012), ([(.905, .92), (.912, .80), (.895, .71)], .010)], rev=[(seg((.70, .845), (.78, .845), 2), .035)], turn=[(seg((.80, .845), (.885, .845), 2), .035)], stop=[(seg((.70, .785), (.885, .785), 2), .05)])],
            recess=[dict(p=[(0, .775), (.30, .773, 0), (.315, .640, 0), (0, .636)], seed=[(.1, .70)])], gaps=[("R", [(0, .592), (.35, .592), (.56, .600), (.612, .64, 0), (.625, .80), (.605, 1.0)]), ("side", [(-1.60, .60), (-1.655, .62), (-1.72, .63)])], lip=[dict(p=[(0, .395), (.45, .395), (.70, .38), (.90, .33), (1.05, .30)], seed=[(.2, .34)])], refl=[(seg((.60, .468), (.76, .466), 2), .020)], plate=(.706, .004)),
  lf=(.475, .665, .885, .716, .02), lr=(.655, .945, .905, .94, .03))
make("car-city", CITY)


# 중형 SUV: 검은 아랫단, 지붕 레일, 곧추선 뒷문
def cladding(k, lod, d):
    """바퀴 둘레와 옆 아랫단의 검은 플라스틱"""
    c = d["clad"]; r = d["R"]+d.get("arch", (.046, 2))[0]; w, z = c["w"], c["z"]; a, e = d["axles"]
    for i, x in enumerate((a, e)): k.line(f"cl{i}", "side", circle(x, d["R"], r+w, -40, 220, 64, c.get("sq", 2.3)), "edge", raw=True, tol=(.0035, .009, .042)[lod]); k.region(f"cl{i}", "side", (x, d["R"]+r+w*.5), *[q for a_ in (0, -8, -16, -24, -32, 180, 188, 196, 204, 212) for q in circle(x, d["R"], r+w*.5, a_, a_, 1, c.get("sq", 2.3))[:1] if k.s.map("side", q)[1] > .008], mat="plastic", color="#1c1d1f", depth=-.005 if lod == 0 else 0, wall="#161718")
    k.line("clS", "side", [(a+r+w*.4, z+.012), (0, z), (e-r-w*.4, z+.004)], "edge"); lo = d["doors"]["S"][1][1]
    for n, q, pc in (("clS", ((a+e)/2, lo-.045), 0), ("clS0", (d["doors"]["seed"][0][0], (lo+z)/2), 1), ("clS1", (d["doors"]["seed"][1][0], (lo+z)/2), 3))[:3 if lod < 2 and z > lo+.02 else 1]: k.region(n, "side", q, mat="plastic", color="#1c1d1f", depth=-.005 if lod == 0 else 0, wall="#161718", piece=pc)
    b = yield


SUV = dict(dim=(4.74, 1.89, 1.70), axles=(-1.325, 1.44), R=.365, tw=.235, arch=(.050, 2.25), belt_s=(-2.175, -2.115, 1.00, 2.00), tb=1, flare=(.014, .48, .36), wheels=["wheel-e"], clad=dict(w=.052, z=.405),
  tweak=[quarter(6, .35)], creases=creases(.65, .5, .40, .35, .25, back=7, extra=[("A", [(7, j) for j in range(8, 14)], .6)]), ra=[1, .955, .885, .785, .66, .445, .22, 0], rb=[0, .42, .72, .87, .94, .985, 1, 1],
  plan=[(-2.37, .77), (-2.19, .850), (-1.90, .907), (-1.35, .938), (-.6, .945), (.7, .945), (1.35, .937), (1.75, .905), (2.02, .845), (2.25, .75)],
  rc=[-2.13, -2.17, -2.20, -2.20, -2.195, -2.185, -2.165], fc=[1.97, 2.01, 2.05, 2.06, 2.05, 2.03, 2.00],
  rows=[[(-2.17, -.080, .335), (-1.3, -.070, .275), (0, -.070, .230), (1.4, -.070, .238), (2, -.080, .250)],
        [(-2.17, -.030, .415), (-1.3, -.028, .350), (0, -.028, .300), (1.4, -.028, .310), (2, -.030, .330)],
        [(-2.17, -.002, .555), (-1.3, -.002, .505), (0, -.002, .440), (1.4, -.004, .450), (2, -.002, .480)],
        [(-2.17, -.008, .720), (-1.3, -.022, .695), (0, -.028, .645), (1.4, -.018, .625), (2, -.004, .610)],
        [(-2.17, -.014, .900), (-1.3, -.026, .900), (0, -.030, .868), (1.4, -.022, .808), (2, -.010, .730)],
        [(-2.17, -.002, .990), (-1.3, .003, .965), (0, .003, .930), (1.4, .003, .885), (2, -.014, .812)],
        [(-2.17, -.044, 1.108), (-1.3, -.050, 1.095), (0, -.050, 1.062), (.9, -.054, 1.040), (1.4, -.066, .990), (2, -.050, .885)]],
  fp=[(2.265, .235), (2.335, .325), (2.367, .470), (2.370, .620), (2.362, .735), (2.335, .825), (2.270, .895)],
  rp=[(-2.255, .335), (-2.340, .415), (-2.370, .560), (-2.362, .715), (-2.335, .870), (-2.330, .990), (-2.325, 1.092)],
  deck=[(-2.325, 1.092), (-2.312, 1.106), (-2.298, 1.116), (-2.288, 1.123)],
  cab=[(-2.272, 1.138), (-2.212, 1.325), (-2.135, 1.505), (-2.062, 1.612), (-1.75, 1.655), (-1.15, 1.680), (-.45, 1.684), (.09, 1.655), (.47, 1.495), (.82, 1.290), (1.10, 1.102)],
  cant=[(-2.165, .785, 1.118), (-2.105, .752, 1.300), (-2.035, .720, 1.468), (-1.955, .700, 1.532), (-1.65, .688, 1.566), (-1.10, .682, 1.588), (-.45, .682, 1.592), (.05, .692, 1.563), (.40, .718, 1.412), (.73, .768, 1.228), (.985, .820, 1.085)],
  hood=[(1.150, 1.078), (1.50, 1.040), (1.85, .988), (2.10, .940), (2.270, .895)],
  dlo=[(.915, 1.098, 0), (.73, 1.186), (.56, 1.280), (.40, 1.370), (.22, 1.455), (.05, 1.518), (-.45, 1.550), (-1.10, 1.546), (-1.62, 1.520), (-1.86, 1.470, 0), (-1.955, 1.330), (-1.935, 1.215, 0), (-1.45, 1.160), (-.8, 1.128), (0, 1.110), (.5, 1.102)],
  pillars=[(-.155, -.175, .11), (-1.185, -1.150, .105)],
  doors=dict(A=[(.80, 1.192), (.885, 1.148), (.940, 1.100), (.945, 1.050), (.930, .98), (.915, .88), (.915, .76), (.920, .62), (.915, .48), (.90, .385, 0), (.85, .345)], S=[(.85, .345), (.3, .334), (-.35, .336), (-.80, .348)], B=[(-.125, .33), (-.135, .6), (-.150, .9), (-.155, 1.11), (-.175, 1.55)],
             C=[(-.80, .348), (-.838, .43), (-.872, .55), (-.935, .68), (-1.045, .80), (-1.135, .92), (-1.180, 1.06), (-1.185, 1.14), (-1.150, 1.55)], seed=[(.4, .6), (-.45, .6)], top=(-1.15, .80), topz=1.192, topseed=(.3, -.6)),
  handles=[(.035, .985), (-1.0, 1.008)], handle=dict(L=.225), fuel=(-1.80, -1.64, .84, .98, .03), mirror=(.735, 1.148, .160, dict(size=(.215, .155, .115), arm=(-.105, .0, -.10))),
  ws=dict(p=[(1.045, 0), (1.032, .3), (.985, .60), (.920, .770, 0), (.68, .727), (.42, .675), (.150, .640, 0), (.112, .48), (.112, .24), (.114, 0)], seed=(.6, .1), fseed=(1.02, .05)),
  bl=dict(view="back", p=[(0, 1.165), (.42, 1.170), (.655, 1.190, 0), (.632, 1.38), (.600, 1.535, 0), (.36, 1.560), (0, 1.566)], seed=(.1, 1.35), fseed=(.1, 1.178), frit=.035),
  hoodgap=[("top", [(1.110, 0), (1.098, .3), (1.060, .60), (1.005, .795, 0)]), ("top", [(1.005, .795), (1.3, .800), (1.6, .785), (1.86, .752), (2.03, .68), (2.13, .53), (2.19, .28), (2.21, 0)]), ("top", [(1.005, .795), (.920, .770)])], cowl=("top", (1.07, .05)),
  wipers=[((1.055, .62), (1.005, .65), (.975, .02)), ((1.075, -.04), (1.025, -.02), (.94, -.55))], fin=-1.72, rails=(-1.80, .02, .615, .032),
  cabin=[("cabin-front", 0, .40, .02, 1.03, 1.02, 1), ("cabin-bench", 0, .40, -.88, 1.03, 1.08, 1)], hinge=[(.90, .70), (-.16, .70)], seats=[(.38, .76, .24), (-.38, .76, .24), (.38, .76, -.72), (-.38, .76, -.72), (0, .76, -.72)],
  do=[arches, cladding, windows, doors, glazing, front, rear], mid=[middle],
  face=dict(lamps=[dict(p=[(.565, .728, 0), (.555, .828), (.78, .848), (1.13, .872, 0), (1.10, .800), (.90, .742), (.72, .722)], drl=[([(.590, .812), (.80, .828), (1.085, .850)], .013), ([(.590, .744), (.74, .738), (.90, .758), (1.07, .808)], .010)], lens=[(.670, .782, .029), (.795, .791, .029), (.910, .803, .027)])],
            grilles=[dict(p=[(0, .838), (.50, .832, 0), (.525, .70), (.47, .528, 0), (.30, .505), (0, .500)], bars=(6, .545, .80, .014), rim=dict(color="#b9bdc0"), rimw=.016, posts=[.24]),
                      dict(p=[(0, .425), (.42, .425), (.55, .405, 0), (.50, .335, 0), (0, .330)], bars=(3, .345, .41, .010), deep=.04, small=1)],
            vents=[dict(p=[(.76, .600, 0), (.96, .622, 0), (.955, .505, 0), (.75, .478, 0)])], strips=[([(.765, .545), (.95, .566)], .020, dict(mat="plastic", color="#e9edef")), ([(0, .305), (.30, .305), (.50, .312)], .045, dict(mat="alu", color="#9ea3a6"))],
            gaps=[("side", [(1.915, .885), (1.89, .80), (1.865, .74), (1.85, .66)])], lip=[dict(p=[(0, .450), (.55, .450), (.80, .432), (1.02, .420), (1.3, .425)], seed=[(.62, .36), (.2, .31), (.2, .44)], o=dict(color="#1c1d1f"))], lipfar=1, plate=(.560, .022)),
  tail=dict(lamps=[dict(p=[(.50, 1.028, 0), (.50, .950, 0), (.76, .935), (.90, .870), (1.14, .862), (1.20, .96), (1.21, 1.030, 0), (.95, 1.048), (.72, 1.042)], seed=[(.62, .99), (1.0, .95)], strips=[([(.52, 1.005), (.78, 1.012), (1.0, 1.016), (1.17, 1.004)], .013), ([(.86, .918), (.98, .884), (1.12, .885), (1.165, .95)], .012)], rev=[(seg((.62, .972), (.80, .972), 2), .020)], turn=[(seg((.90, .955), (1.08, .955), 2), .034)])],
            recess=[dict(p=[(0, .855), (.30, .852, 0), (.32, .715, 0), (0, .710)], seed=[(.1, .78)])], strips=[([(0, .985), (.30, .985), (.485, .987)], .018, CHR)], gaps=[("R", [(0, .640), (.55, .640), (.78, .655), (.842, .71, 0), (.850, .90), (.830, 1.090)]), ("side", [(-1.80, .62), (-1.95, .655), (-2.1, .67)])],
            lip=[dict(p=[(0, .520), (.55, .520), (.85, .505), (1.05, .47), (1.35, .43)], seed=[(.3, .42)], o=dict(color="#1c1d1f"))], lipfar=1, refl=[(seg((.70, .465), (.94, .458), 3), .022)], plate=(.783, .004)),
  lf=(.590, .812, 1.085, .850, .022), lr=(.52, 1.005, 1.17, 1.004, .03))
make("car-suv", SUV)

# 소형 SUV: 위아래로 나뉜 등, 뒤로 치켜 올라간 창
SUVS = morph(SUV, [(-2.37, -2.175), (-1.325, -1.315), (-.155, -.170), (.90, .85), (1.44, 1.325), (2.37, 2.175)], [(0, 0), (.23, .212), (1.062, 1.002), (1.684, 1.592)], .958, dim=(4.35, 1.81, 1.61), R=.345, tw=.215, wheels=["wheel-c"], clad=dict(w=.048, z=.375, sq=2.6), rails=(-1.62, .0, .585, .028),
  dlo=[(.870, 1.036, 0), (.69, 1.120), (.53, 1.208), (.38, 1.292), (.21, 1.374), (.05, 1.430), (-.42, 1.462), (-1.00, 1.452), (-1.42, 1.410), (-1.70, 1.345, 0), (-1.62, 1.225), (-1.40, 1.130, 0), (-1.0, 1.082), (-.5, 1.054), (.2, 1.042)],
  pillars=[(-.170, -.190, .10), (-1.150, -1.140, .10)],
  face=dict(lamps=[dict(p=[(.44, .762, 0), (.44, .797, 0), (.76, .812), (1.06, .832, 0), (1.03, .803), (.76, .782)], drl=[([(.46, .780), (.76, .797), (1.025, .816)], .014)], shrink=.95, deep=.025, far="#777d81"),
                    dict(p=[(.68, .650, 0), (.98, .668, 0), (.995, .585), (.94, .520, 0), (.68, .505, 0)], lens=[(.745, .580, .030), (.845, .586, .030)], turn=[(seg((.905, .60), (.965, .606), 2), .05)])],
            grilles=[dict(p=[(0, .772), (.38, .768, 0), (.52, .700, 0), (.50, .560, 0), (.40, .530), (0, .526)], bars=(5, .56, .74, .016), rim=dict(mat="glass", color="#101112"), rimw=.014, posts=[.12, .24, .36])],
            strips=[([(0, .285), (.28, .285), (.46, .292)], .042, dict(mat="alu", color="#8f9497"))], gaps=[("side", [(1.76, .845), (1.735, .77), (1.71, .70), (1.695, .62)])],
            lip=[dict(p=[(0, .450), (.50, .450), (.66, .43), (.90, .405), (1.35, .400)], seed=[(.2, .37), (.8, .33)], o=dict(color="#1c1d1f"))], lipfar=1, plate=(.480, .026)),
  tail=dict(lamps=[dict(p=[(0, .975), (.50, .978), (1.02, .985), (1.15, .965, 0), (1.13, .850), (1.00, .800, 0), (.80, .812), (.70, .925), (0, .938)], seed=[(.2, .955), (.95, .90)], shrink=.97, strips=[([(0, .957), (.60, .960), (.90, .968), (1.11, .948)], .012), ([(.83, .835), (.98, .826), (1.09, .872)], .012)], rev=[(seg((.79, .895), (.90, .895), 2), .028)], turn=[(seg((.93, .895), (1.06, .897), 2), .028)])],
            recess=[dict(p=[(0, .800), (.30, .798, 0), (.32, .660, 0), (0, .655)], seed=[(.1, .73)])], gaps=[("R", [(0, .590), (.50, .590), (.70, .605), (.755, .66, 0), (.765, .85), (.75, 1.03)]), ("side", [(-1.70, .58), (-1.83, .61), (-1.95, .625)])],
            lip=[dict(p=[(0, .500), (.50, .500), (.78, .480), (.98, .44), (1.4, .39)], seed=[(.3, .40)], o=dict(color="#1c1d1f"))], lipfar=1, refl=[(seg((.64, .435), (.86, .428), 3), .022)], plate=(.728, .004)),
  lf=(.46, .780, 1.025, .816, .02), lr=(.02, .957, 1.11, .948, .025))
SUVS["fuel"] = (-1.62, -1.47, .80, .94, .03)
make("car-suv-s", SUVS)

# 전기차 느낌의 해치백: 막힌 앞, 긴 바퀴 사이, 가로로 이어진 뒷등
EV = morph(CITY, [(-1.80, -2.20), (-1.30, -1.34), (-.075, -.12), (.88, .97), (1.10, 1.40), (1.80, 2.20)], [(0, 0), (.185, .185), (.962, .972), (1.49, 1.55)], 1.1411, dim=(4.40, 1.82, 1.55), R=.345, tw=.225, arch=(.044, 2.2), wheels=["wheel-b"], clad=dict(w=.040, z=.350, sq=2.4), creases=creases(.7, .5, .45, .5, .45, back=8, extra=[("A", [(7, j) for j in range(8, 14)], .7)]), do=[arches, cladding, windows, doors, glazing, front, rear], flare=(.014, .47, .34),
  handle=dict(L=.23),
  face=dict(lamps=[dict(p=[(.46, .640, 0), (.44, .712, 0), (.74, .734), (.985, .756, 0), (.970, .690), (.89, .642, 0), (.70, .634)], drl=[([(.475, .698), (.74, .718), (.955, .736)], .012), ([(.50, .652), (.71, .648), (.87, .656)], .010)], cells=[(seg((.52, .675), (.62, .679), 1), .030, "#c4cace"), (seg((.65, .680), (.75, .685), 1), .030, "#c4cace"), (seg((.78, .687), (.88, .693), 1), .030, "#c4cace")])],
            grilles=[dict(p=[(0, .400), (.52, .404), (.66, .388, 0), (.60, .290, 0), (0, .285)], bars=(4, .31, .38, .010), deep=.04)], strips=[([(0, .722), (.22, .720), (.43, .708)], .012, dict(mat="plastic", color="#eef2f4"))],
            vents=[dict(p=[(.74, .520, 0), (.80, .530, 0), (.86, .385, 0), (.80, .375, 0)], depth=.02)], gaps=[("side", [(1.77, .765), (1.75, .69), (1.735, .62), (1.72, .55)]), ("F", [(0, .560), (.40, .560), (.62, .545), (.72, .50)])], lip=[dict(p=[(0, .262), (.5, .262), (.85, .268), (1.05, .28), (1.3, .285)], seed=[(.2, .235)], o=dict(color="#1c1d1f"))], plate=(.480, .012)),
  tail=dict(lamps=[dict(p=[(0, .948), (.60, .950), (1.02, .955), (1.13, .935, 0), (1.10, .855, 0), (.80, .842), (0, .838)], seed=[(.2, .89), (.95, .90)], shrink=.98, floor="#1a0507", strips=[([(0, .925), (.60, .927), (.95, .930), (1.09, .915)], .012), ([(0, .860), (.60, .863), (.95, .870), (1.07, .878)], .009)], rev=[(seg((.66, .893), (.80, .895), 2), .024)], turn=[(seg((.86, .897), (1.02, .899), 2), .024)])],
            recess=[dict(p=[(0, .530), (.30, .528, 0), (.32, .400, 0), (0, .395)], seed=[(.1, .47)])], gaps=[("R", [(0, .610), (.45, .610), (.66, .620), (.715, .66, 0), (.725, .82), (.71, 1.0)]), ("side", [(-1.72, .57), (-1.85, .60), (-1.98, .61)])],
            lip=[dict(p=[(0, .385), (.50, .385), (.80, .37), (1.0, .35), (1.3, .33)], seed=[(.3, .33)], o=dict(color="#1c1d1f"))], refl=[(seg((.68, .455), (.92, .450), 3), .018)], plate=(.466, .004)),
  lf=(.475, .698, .955, .736, .018), lr=(.02, .925, 1.09, .915, .025))
make("car-ev", EV)

# 승합차: 옆으로 미는 문, 긴 지붕
VAN = dict(dim=(5.15, 1.985, 1.87), axles=(-1.465, 1.625), R=.360, tw=.225, arch=(.048, 2.2), belt_s=(-2.40, -2.345, 1.60, 2.22), tb=1, flare=(.010, .47, .36), wheels=["wheel-d"], tweak=[quarter(6, .3)], creases=creases(.6, .5, .40, .35, .3, back=7, extra=[("A", [(7, j) for j in range(8, 14)], .6)]), ra=[1, .955, .885, .785, .66, .445, .22, 0], rb=[0, .42, .72, .87, .94, .985, 1, 1],
  plan=[(-2.57, .85), (-2.42, .915), (-2.10, .962), (-1.5, .986), (-.6, .9925), (1.0, .9925), (1.6, .982), (2.0, .943), (2.27, .880), (2.47, .79)],
  rc=[-2.36, -2.40, -2.42, -2.42, -2.42, -2.415, -2.40], fc=[2.20, 2.24, 2.27, 2.28, 2.27, 2.25, 2.22],
  rows=[[(-2.4, -.080, .300), (-1.5, -.070, .245), (0, -.070, .205), (1.6, -.070, .210), (2.2, -.080, .220)],
        [(-2.4, -.030, .375), (-1.5, -.028, .320), (0, -.028, .272), (1.6, -.028, .280), (2.2, -.030, .295)],
        [(-2.4, -.003, .520), (-1.5, -.003, .470), (0, -.003, .410), (1.6, -.005, .420), (2.2, -.003, .450)],
        [(-2.4, -.006, .700), (-1.5, -.016, .660), (0, -.020, .615), (1.6, -.014, .600), (2.2, -.004, .580)],
        [(-2.4, -.010, .905), (-1.5, -.020, .895), (0, -.022, .872), (1.6, -.018, .800), (2.2, -.010, .705)],
        [(-2.4, -.002, 1.020), (-1.5, .002, 1.000), (0, .002, .965), (1.6, .002, .890), (2.2, -.014, .795)],
        [(-2.4, -.034, 1.170), (-1.5, -.040, 1.155), (0, -.040, 1.120), (1.2, -.046, 1.100), (1.7, -.062, 1.035), (2.2, -.048, .878)]],
  fp=[(2.465, .205), (2.540, .295), (2.572, .430), (2.575, .580), (2.566, .700), (2.536, .805), (2.462, .888)],
  rp=[(-2.460, .300), (-2.540, .380), (-2.572, .520), (-2.568, .700), (-2.555, .880), (-2.550, 1.030), (-2.545, 1.155)],
  deck=[(-2.545, 1.155), (-2.535, 1.168), (-2.525, 1.177), (-2.517, 1.184)], hood=[(1.725, 1.125), (1.95, 1.078), (2.18, 1.015), (2.36, .950), (2.462, .888)],
  cab=[(-2.505, 1.200), (-2.465, 1.420), (-2.410, 1.640), (-2.345, 1.782), (-1.95, 1.832), (-1.1, 1.862), (0, 1.868), (.72, 1.836), (1.06, 1.645), (1.38, 1.388), (1.665, 1.152)],
  cant=[(-2.395, .868, 1.180), (-2.360, .842, 1.390), (-2.315, .816, 1.600), (-2.250, .798, 1.703), (-1.90, .785, 1.744), (-1.1, .778, 1.766), (0, .778, 1.770), (.68, .788, 1.740), (1.00, .812, 1.568), (1.30, .852, 1.332), (1.560, .893, 1.140)],
  dlo=[(1.480, 1.160, 0), (1.30, 1.284), (1.13, 1.412), (.96, 1.540), (.80, 1.640), (.62, 1.702), (0, 1.728), (-1.1, 1.723), (-1.8, 1.700), (-2.10, 1.660, 0), (-2.180, 1.460), (-2.165, 1.285, 0), (-1.4, 1.218), (-.5, 1.182), (.6, 1.168)],
  pillars=[(.155, .135, .11), (-1.020, -1.000, .11)],
  doors=dict(A=[(1.36, 1.285), (1.455, 1.215), (1.515, 1.150), (1.520, 1.07), (1.480, .94), (1.405, .80), (1.290, .66), (1.205, .54), (1.165, .42), (1.150, .340, 0), (1.09, .305)], S=[(1.09, .305), (.6, .296), (-.2, .296), (-.92, .306)], B=[(.180, .29), (.172, .6), (.160, 1.0), (.155, 1.16), (.135, 1.73)],
             C=[(-.92, .306), (-.955, .40), (-.985, .54), (-1.008, .70), (-1.018, .90), (-1.020, 1.18), (-1.000, 1.74)], seed=[(.7, .6), (-.4, .6)], top=(-1.0, 1.36), topz=1.285, topseed=(.4, -.5)),
  handles=[(.345, 1.045), (-.010, 1.045)], handle=dict(L=.225), slide=1, fuel=(-2.07, -1.91, .80, .94, .03), mirror=(1.27, 1.215, .165, dict(size=(.215, .200, .115), arm=(-.105, .0, -.12))),
  ws=dict(p=[(1.605, 0), (1.590, .32), (1.545, .66), (1.485, .842, 0), (1.25, .806), (1.02, .768), (.770, .735, 0), (.735, .55), (.735, .28), (.737, 0)], seed=(1.2, .1), fseed=(1.58, .05), frit=.05),
  bl=dict(view="back", p=[(0, 1.215), (.46, 1.220), (.735, 1.240, 0), (.712, 1.47), (.682, 1.665, 0), (.40, 1.695), (0, 1.700)], seed=(.1, 1.45), fseed=(.1, 1.23), frit=.04),
  hoodgap=[("top", [(1.675, 0), (1.662, .32), (1.620, .64), (1.565, .862, 0)]), ("top", [(1.565, .862), (1.80, .845), (2.02, .800), (2.20, .72), (2.31, .56), (2.375, .30), (2.395, 0)]), ("top", [(1.565, .862), (1.485, .842)])], cowl=("top", (1.635, .05)),
  wipers=[((1.62, .66), (1.565, .70), (1.535, .02)), ((1.64, -.04), (1.585, -.02), (1.50, -.60))], fin=-2.05,
  cabin=[("cabin-front", 0, .43, .62, 1.08, 1.05, 1), ("cabin-bench", 0, .43, -.42, 1.08, 1.10, 1), ("cabin-bench", 0, .43, -1.36, 1.05, 1.10, 1)], hinge=[(1.47, .75), (.155, .75)], seats=[(.42, .80, .84), (-.42, .80, .84), (.42, .80, -.26), (-.42, .80, -.26), (.42, .80, -1.20), (-.42, .80, -1.20)],
  do=ALL, mid=[middle],
  face=dict(lamps=[dict(p=[(.62, .645, 0), (.60, .775, 0), (.90, .800), (1.22, .846, 0), (1.21, .755), (1.10, .660, 0), (.85, .640)], drl=[([(.635, .762), (.90, .785), (1.185, .825)], .014), ([(.655, .660), (.86, .656), (1.08, .676), (1.185, .770)], .011)], lens=[(.735, .712, .033), (.880, .720, .033)], turn=[(seg((1.0, .715), (1.12, .745), 2), .034)])],
            grilles=[dict(p=[(0, .790), (.52, .785, 0), (.565, .66), (.55, .490, 0), (.45, .465), (0, .460)], bars=(7, .49, .76, .012, dict(mat="chrome", color="#b9bec1")), rim={}, rimw=.014)],
            vents=[dict(p=[(.80, .520, 0), (1.05, .545, 0), (1.04, .43, 0), (.78, .405, 0)])], gaps=[("side", [(2.165, .855), (2.14, .77), (2.10, .68), (2.065, .56)])], lip=[dict(p=[(0, .300), (.6, .300), (.95, .305), (1.2, .312), (1.5, .315)], seed=[(.3, .255)])], plate=(.560, .022)),
  tail=dict(lamps=[dict(p=[(.80, 1.076, 0), (1.10, 1.082, 0), (1.125, .90), (1.09, .745, 0), (.88, .735), (.845, .88)], strips=[([(.835, 1.054), (.96, 1.057), (1.08, 1.058)], .013), ([(.905, .775), (.97, .762), (1.065, .772)], .013), ([(1.085, 1.03), (1.10, .90), (1.072, .80)], .011)], rev=[(seg((.885, .862), (1.045, .862), 2), .036)], turn=[(seg((.875, .917), (1.055, .917), 2), .042)], stop=[(seg((.865, .986), (1.06, .986), 2), .050)])],
            recess=[dict(p=[(0, .905), (.30, .902, 0), (.32, .765, 0), (0, .760)], seed=[(.1, .83)])], strips=[([(0, .960), (.40, .960), (.70, .962)], .020, CHR)], gaps=[("R", [(0, .560), (.60, .560), (.80, .575), (.842, .63, 0), (.835, .90), (.79, 1.14)]), ("side", [(-1.99, .55), (-2.13, .58), (-2.28, .59)]), ("side", [(-1.02, 1.055), (-1.6, 1.072), (-2.02, 1.080)])],
            lip=[dict(p=[(0, .400), (.60, .400), (.90, .385), (1.15, .35), (1.45, .32)], seed=[(.3, .35)])], refl=[(seg((.74, .470), (.98, .465), 3), .022)], plate=(.833, .004)),
  lf=(.635, .762, 1.185, .825, .022), lr=(.835, 1.054, 1.08, 1.058, .03))
make("car-van", VAN)


# ── 1톤 트럭: 캡, 카고 적재함, 탑, 압착 청소차 상자 ───────
CAB = dict(dim=(5.13, 1.74, 1.97), axles=(-1.21, 1.43), noarch=(0,), R=.330, tw=.195, arch=(.062, 2.3), belt_s=(.738, .768, 2.235, 2.275), tb=1, flare=(.006, .46, .33), wheels=["wheel-steel"], rearWheel="wheel-dual", rearR=.292, tuck=.030,
  creases=creases(.5, .5, .40, .5, .3, back=3, extra=[("A", [(7, j) for j in range(8, 14)], .55)]), ra=[1, .980, .945, .86, .72, .48, .24, 0], rb=[0, .55, .88, 1, 1, 1, 1, 1], fb=[0, .30, .56, .76, .88, .965, .995, 1],
  plan=[(.72, .866), (1.0, .870), (1.9, .870), (2.18, .853), (2.38, .803), (2.52, .71)],
  rc=[.738]*7, fc=[2.30, 2.33, 2.345, 2.345, 2.335, 2.315, 2.275],
  rows=[[(.74, -.050, .46), (1.4, -.050, .44), (2.0, -.055, .36), (2.4, -.060, .295)],
        [(.74, -.020, .52), (1.4, -.020, .50), (2.0, -.022, .435), (2.4, -.024, .380)],
        [(.74, -.004, .64), (1.4, -.004, .62), (2.0, -.004, .56), (2.4, -.004, .505)],
        [(.74, -.004, .79), (1.4, -.010, .78), (2.0, -.008, .73), (2.4, -.004, .665)],
        [(.74, -.004, .945), (1.4, -.010, .94), (2.0, -.008, .905), (2.4, -.006, .835)],
        [(.74, -.001, 1.045), (1.4, 0, 1.040), (2.0, 0, 1.020), (2.4, -.010, .955)],
        [(.74, -.022, 1.125), (1.4, -.024, 1.122), (2.0, -.028, 1.112), (2.4, -.040, 1.062)]],
  fp=[(2.495, .275), (2.548, .355), (2.565, .475), (2.560, .645), (2.542, .825), (2.505, .955), (2.430, 1.055)],
  rp=[(.722, .46), (.720, .52), (.720, .64), (.720, .79), (.720, .945), (.720, 1.045), (.720, 1.125)],
  deck=[(.720, 1.125), (.720, 1.140), (.720, 1.152), (.720, 1.165)], hood=[(2.372, 1.108), (2.395, 1.094), (2.415, 1.076), (2.430, 1.055)],
  cab=[(.720, 1.185), (.722, 1.420), (.728, 1.680), (.750, 1.868), (.88, 1.940), (1.15, 1.968), (1.45, 1.962), (1.73, 1.902), (1.96, 1.660), (2.17, 1.385), (2.350, 1.138)],
  cant=[(.750, .842, 1.175), (.752, .812, 1.420), (.760, .775, 1.655), (.780, .738, 1.800), (.90, .712, 1.858), (1.15, .702, 1.878), (1.43, .704, 1.868), (1.68, .716, 1.808), (1.90, .746, 1.582), (2.10, .787, 1.332), (2.262, .826, 1.128)],
  dlo=[(2.165, 1.162, 0), (2.03, 1.345), (1.87, 1.560), (1.72, 1.708), (1.60, 1.770), (1.35, 1.800), (1.065, 1.800, 0), (1.050, 1.172, 0), (1.6, 1.160)], frame=.022, pillars=[], panepc=(1,),
  doors=dict(A=[(2.045, 1.390), (2.150, 1.235), (2.205, 1.140), (2.200, 1.03), (2.165, .92), (2.085, .81), (1.985, .70), (1.925, .60)], S=[[(1.925, .60), (1.64, .60)], [(1.22, .60), (.985, .60)]], C=[(.985, .60), (.990, .90), (1.000, 1.17), (1.022, 1.60), (1.040, 1.80)], seed=[(1.3, .95)], top=(1.030, 2.045), topz=1.390, topseed=(1.35,)),
  handles=[(1.115, 1.075)], handle=dict(L=.17, mat="plastic", color="#1b1c1e"), mirror=(2.02, 1.42, .255, dict(size=(.165, .30, .10), arm=(-.16, -.05, -.20), black=1)),
  ws=dict(p=[(2.318, 0), (2.305, .30), (2.265, .60), (2.205, .775, 0), (2.08, .752), (1.92, .718), (1.775, .680, 0), (1.755, .50), (1.765, .25), (1.768, 0)], seed=(2.05, .1), fseed=(2.3, .05), frit=.035), bl=dict(view="back", p=[(0, 1.255), (.50, 1.255, 0), (.48, 1.66, 0), (0, 1.665)], seed=(.1, 1.45), fseed=(.1, 1.27), frit=.03),
  hoodgap=[], wipers=[((2.33, .60), (2.275, .64), (2.262, .06)), ((2.345, -.04), (2.285, .0), (2.235, -.55))],
  cabin=[("cabin-front", 0, .66, 1.18, .97, .95, 1)], hinge=[(2.10, 1.0)], seats=[(.42, 1.00, 1.30), (-.42, 1.00, 1.30), (0, 1.00, 1.30)], do=ALL, mid=[middle],
  face=dict(lamps=[dict(p=[(.50, .735, 0), (.485, .930, 0), (.70, .945), (.945, .965, 0), (.955, .85), (.90, .742, 0), (.70, .728)], drl=[([(.505, .915), (.70, .928), (.915, .942)], .014)], lens=[(.60, .825, .050), (.745, .832, .042)], turn=[(seg((.835, .82), (.91, .83), 2), .12)])],
            grilles=[dict(p=[(0, .905), (.42, .902, 0), (.44, .84), (.40, .775, 0), (0, .770)], bars=(4, .795, .885, .016), rim=dict(mat="glass", color="#101112"), rimw=.012, deep=.03), dict(p=[(0, .490), (.46, .492, 0), (.50, .43), (.46, .365, 0), (0, .362)], bars=(3, .385, .465, .012), deep=.04, small=1)],
            vents=[dict(p=[(.66, .515, 0), (.82, .522, 0), (.80, .41, 0), (.64, .405, 0)], depth=.03)], gaps=[("side", [(2.30, 1.05), (2.29, .96)]), ("F", [(0, 1.005), (.45, 1.005), (.80, 1.010), (1.0, 1.02)])], strips=[(seg((.675, .463), (.785, .466), 2), .07, dict(mat="plastic", color="#d9dde0"))], plate=(.560, .016)),
  tail=dict(lamps=[]), lf=(.505, .915, .915, .942, .04))
TRUCKBODY = {}


def chassis(b, lod):
    """사다리꼴 뼈대, 뒤 차축, 판스프링, 연료통, 흙받이, 뒷등, 번호판. 적재함은 z .80 위에 얹는다"""
    K = dict(mat="plastic", color="#17181a"); I = dict(mat="iron", color="#2a2b2d")
    for x in (-.36, .36): b.box(.055, 4.35, .13, (x, .33, .55), **K)
    for s_ in (.45, -.35, -1.95, -2.42): b.box(.74, .06, .09, (0, -s_, .57), **K)
    b.cyl(.05, 1.10, (-.55, 1.21, .292), (0, 90, 0), n=(10, 6, 4)[lod], **I)
    if lod == 0: b.lathe([(0, -.13), (.09, -.10), (.13, 0), (.09, .10), (0, .13)], 10, (0, 1.21, .30), (90, 0, 0), **I); b.cyl(.032, 2.2, (0, 1.15, .40), (90, 0, 0), n=8, **I)
    if lod < 2:
        for x in (-.44, .44): b.sweep([(.03, .02), (-.03, .02), (-.03, -.02), (.03, -.02)], [(x, .65, .50), (x, .95, .40), (x, 1.21, .36), (x, 1.47, .40), (x, 1.77, .50)], **I)
        b.box(.30, .62, .26, (.62, .10, .38), mat="iron", color="#3a3c3e", bevel=.03); b.box(.28, .42, .24, (-.62, .0, .40), bevel=.012, **K)  # 연료통, 배터리 상자
        for x in (-.63, .63): b.box(.36, .012, .40, (x, 1.60, .20), mat="rubber", color="#121314")
        for x in (-.63, .63): b.box(.40, .74, .012, (x, 1.21, .655), **K)
        b.box(1.62, .05, .10, (0, 2.50, .42), mat="paint", color="#d7dadb", bevel=.008 if lod == 0 else 0)
        for x in (-.55, .55): b.box(.05, .05, .20, (x, 2.47, .50), **K)
        if lod == 0:
            for i in range(6): b.box(.135, .004, .10, (-.675+.27*i, 2.527, .42), mat="retro", color="#c21a20", open="+y" if False else "")
    for x in (-.64, .64):
        if lod == 2: b.quad((x+.15, 2.545, .60), (x-.15, 2.545, .60), (x-.15, 2.545, .73), (x+.15, 2.545, .73), "tile", "#6a0f15"); continue
        b.box(.34, .045, .15, (x, 2.52, .60), bevel=.006 if lod == 0 else 0, **K); g = 1 if x > 0 else -1
        for i, (c, r, m) in enumerate((("#c8762a", 4, "plastic"), ("#c0161f", 2, "retro"), ("#e6eaec", 5, "plastic"))): b.role = r; b.box(.096, .008, .115, (x+g*(.105-.105*i), 2.546, .6175), mat=m, color=c, bevel=.004 if lod == 0 else 0)
        b.role = 0
    with b.at((0, 2.535, .66), (0, 0, 180)):
        b.box(.54, .012, .13, (0, .008, 0), center=True, **K); b.box(.52, .004, .11, (0, 0, 0), mat="paint", color="#e6e8e3", center=True)


def bed(b, lod):
    """카고 적재함: 세 면이 열리는 문짝, 기둥, 고리, 앞 보호대"""
    chassis(b, lod); y0, y1, z, h, W = -.58, 2.555, .80, .37, .87; P = dict(mat="paint", color="@#ffffff"); D = dict(mat="paint", color="#2a2c2f"); L = y1-y0
    b.box(W*2-.02, L-.02, .035, (0, (y0+y1)/2, z), mat="iron", color="#6d7072"); b.box(W*2, L, .07, (0, (y0+y1)/2, z-.072), **D)
    if lod == 0:
        for i in range(9): b.box(.012, L-.06, .006, (-.72+.18*i, (y0+y1)/2, z+.035), mat="iron", color="#5a5d5f")
        for i in range(7): b.box(W*2-.04, .05, .06, (0, y0+.2+i*(L-.4)/6, z-.13), **D)
    # 옆문: 가로 골이 진 강판
    pr = [(0, 0), (.022, .012), (.022, .070), (.010, .082), (.010, .115), (.022, .127), (.022, .205), (.010, .217), (.010, .250), (.022, .262), (.022, h-.014), (.014, h), (-.012, h), (-.012, 0)] if lod == 0 else [(0, 0), (.022, .012), (.022, h-.01), (-.012, h), (-.012, 0)] if lod == 1 else [(.022, -.07), (.022, h), (-.012, h), (-.012, 0)]
    def panel(p, q, n):
        """p 에서 q 까지, 바깥이 오른쪽"""
        p, q = np.array(p), np.array(q); d = unit(q-p); o = np.cross(d, (0, 0, 1)); V = [tuple(e+o*x+np.array([0, 0, zz])) for e in (p, q) for x, zz in pr]; m = len(pr); b.raw(V, [(j, m+j, m+(j+1) % m, (j+1) % m) for j in range(m)]+[tuple(range(m)), tuple(range(2*m-1, m-1, -1))], smooth=20, **P)
    gaps = [y0+.02, (y0+y1)/2, y1-.03]
    for sg in (1, -1):
        for a, c in zip(gaps, gaps[1:]): e = [(sg*W, a+.012, z+.02), (sg*W, c-.012, z+.02)]; panel(*(e if sg < 0 else e[::-1]), 1) if False else panel(*(e[::-1] if sg < 0 else e), 1)
        for y in gaps[1:]: b.box(.045, .05, h+.05, (sg*(W+.004), y, z-.01), **D)
        if lod == 0:
            for a, c in zip(gaps, gaps[1:]):
                for t in (.18, .82): y = lerp(a, c, t); b.box(.018, .07, .10, (sg*(W+.024), y, z-.035), **D); b.cyl(.010, .09, (sg*(W+.030), y-.045, z+.012), (-90, 0, 0), n=6, **D)
                b.box(.03, .11, .05, (sg*(W+.022), (a+c)/2 if False else c-.10, z+h-.075), bevel=.006, mat="stainless", color="#8f9396")
            for i in range(8): y = y0+.25+i*(L-.5)/7; b.tube([(sg*(W-.02), y-.03, z-.075), (sg*(W+.012), y-.03, z-.105), (sg*(W+.012), y+.03, z-.105), (sg*(W-.02), y+.03, z-.075)], .006, 5, "iron", "#2a2b2d", caps=False)
    panel((W-.03, y1-.012, z+.02), (-W+.03, y1-.012, z+.02), 1)
    if lod == 0:
        for x in (-.55, .55): b.box(.09, .02, .10, (x, y1+.018, z-.03), **D); b.box(.10, .03, .05, (x*1.42, y1+.012, z+h-.08), bevel=.006, mat="stainless", color="#8f9396")
        for x in (-.78, .78): b.box(.16, .006, .045, (x*.9, y1+.012, z+.10), mat="retro", color="#c21a20")
    # 앞 보호대
    T = (lambda p, q: b.tube([p, q], .021, 6, caps=False, **D)) if lod == 0 else (lambda p, q: b.sweep([(.02, .02), (-.02, .02), (-.02, -.02), (.02, -.02)], [p, q], caps=False, **D)); y = y0-.02
    for x in (-.82, .82): T((x, y, z-.03), (x, y, 1.90))
    if lod < 2:
        T((-.84, y, 1.90), (.84, y, 1.90)); T((-.82, y, 1.34), (.82, y, 1.34)); b.box(1.64, .012, .52, (0, y, z), **P)
        for x in ((-.50, -.17, .17, .50) if lod == 0 else (-.4, .4)): T((x, y, 1.34), (x, y, 1.90))
    else: b.quad((-.82, y, 1.86), (.82, y, 1.86), (.82, y, 1.92), (-.82, y, 1.92), "paint", "#2a2c2f", two=True); b.box(1.64, .02, .50, (0, y, z), **P)


def boxvan(b, lod):
    """탑: 알루미늄 모서리 틀과 흰 판, 뒷문 두 짝과 잠금봉"""
    chassis(b, lod); y0, y1, z0, z1, W = -.56, 2.555, .80, 2.54, .875; P = dict(mat="paint", color="@#ffffff"); A = dict(mat="alu", color="#b4b8bb"); D = dict(mat="paint", color="#2a2c2f"); L, H, ym = y1-y0, z1-z0, (y0+y1)/2
    b.box(W*2, L, .08, (0, ym, z0-.082), **D); b.box(W*2-.03, L-.03, H-.02, (0, ym, z0+.01), **P); c = .05
    if lod == 2: b.box(W*2+.004, L+.004, .06, (0, ym, z0), open="+z-z", **A); b.box(W*2+.004, L+.004, .05, (0, ym, z1-.05), open="-z", **A); return
    q = [(0, 0), (c, 0), (c, .008), (.008, .008), (.008, c), (0, c)] if lod == 0 else [(0, 0), (c, 0), (0, c)]
    for sx in (1, -1):
        for sy, y in ((-1, y0), (1, y1)): b.prism([(sx*(W-u), y-sy*v) for u, v in q], H, (0, 0, z0), smooth=10, **A)
        for zz, sz in ((z0, 1), (z1, -1)): b.prism([(sx*(W-u), zz+sz*v) for u, v in q], L-.02, (0, y1-.01, 0), (90, 0, 0), smooth=10, **A)
        if lod == 0:
            for i in range(1, 6): b.box(.004, .024, H-.10, (sx*(W-.013), y0+i*L/6, z0+.05), open="-z+z", **A)
            for i in range(5): b.box(.012, .055, .028, (sx*(W+.002), y0+.25+i*(L-.5)/4, z0+.012), mat="retro", color="#c98a2a", bevel=.003)
            for i in range(3): b.box(.012, .06, .03, (sx*(W+.002), y0+.35+i*(L-.7)/2, z1-.022), mat="retro", color="#b9bcbe")
        # 옆 보호대
        for zz in (.46, .60) if lod == 0 else (.53,): b.box(.022, 1.05, .07 if lod == 0 else .2, (sx*(W-.05), .33, zz), **A)
    for y, s_ in ((y0, 1), (y1, -1)):
        for zz, sz in ((z0, 1), (z1, -1)): V = [(u, v) for u, v in q]; b.prism([(y+s_*u, zz+sz*v) for u, v in q], W*2-.02, (-W+.01, 0, 0), (90, 0, 90), smooth=10, **A) if False else b.box(W*2-.02, .012, c, (0, y+s_*.006, z0 if sz > 0 else z1-c), **A)
    # 뒷문
    for sx in (1, -1):
        b.box(W-.055, .012, H-.11, (sx*(W-.05)/2, y1-.004, z0+.055), **P)
        for x in ((sx*.13, sx*.56) if lod == 0 else (sx*.13,)):
            b.cyl(.013, H-.08, (x, y1+.022, z0+.04), n=6 if lod == 0 else 4, mat="stainless", color="#a6abae", caps="none")
            if lod == 0:
                for zz in (z0+.12, z0+.62, z1-.18): b.box(.055, .03, .05, (x, y1+.012, zz), mat="stainless", color="#8d9194")
                b.box(.17, .012, .028, (x+sx*.07, y1+.034, z0+.50), (0, 0, 0), mat="stainless", color="#9a9ea1", bevel=.003)
        if lod == 0:
            for zz in (.95, 1.35, 1.80, 2.30): b.box(.10, .02, .06, (sx*(W-.05), y1+.008, zz), mat="stainless", color="#8d9194")
            b.box(.16, .006, .05, (sx*.70, y1+.006, z0+.075), mat="retro", color="#c21a20")
    b.box(.012, .006, H-.12, (0, y1+.005, z0+.06), mat="rubber", color="#101112")


def press(b, lod):
    """작은 압착 청소차: 둥근 옆판의 통과 뒤쪽 투입구, 유압 실린더, 경광등"""
    chassis(b, lod); W = .86; P = dict(mat="paint", color="@#ffffff"); D = dict(mat="paint", color="#2a2c2f"); Y = dict(mat="paint", color="#d9a520"); y0, y1 = -.55, 1.62
    n = (7, 4, 2)[lod]; S = [(W*(.93+.07*math.sin(math.pi*t)), lerp(.80, 2.02, t)) for t in np.linspace(0, 1, n)]; R = [(x, z) for x, z in S]+[(W*.80, 2.10), (-W*.80, 2.10)]+[(-x, z) for x, z in S[::-1]]
    b.prism([(x, z) for x, z in R], y1-y0, (0, y1, 0), (90, 0, 0), smooth=35, **P); b.box(W*1.86, y1-y0+.9, .08, (0, (y0+y1)/2+.42, .72), **D)
    if lod < 2:
        for i in range(5 if lod == 0 else 3):
            y = lerp(y0+.03, y1-.06, i/(4 if lod == 0 else 2))
            for sg in (1, -1): b.sweep([(.03, .022), (-.03, .022), (-.03, 0), (.03, 0)], [(sg*(x+.0), y, z) for x, z in S], up=(sg, 0, 0), smooth=30, caps=False, **P)
        for sg in (1, -1): b.box(.012, y1-y0-.10, .10, (sg*(W*.985), (y0+y1)/2, 1.02), mat="retro", color="#d6d9da")
    # 뒤 투입구
    Q = [(1.62, .80), (2.42, .80), (2.54, 1.02), (2.50, 1.18), (2.18, 1.92), (1.98, 2.10), (1.62, 2.10)]
    for sg in (1, -1): b.prism(Q, .05, (sg*W*.97-(.05 if sg > 0 else 0), 0, 0), (90, 0, 90), bevel=.008 if lod == 0 else 0, **P)
    b.quad((-W*.93, 1.98, 2.09), (W*.93, 1.98, 2.09), (W*.93, 1.62, 2.09), (-W*.93, 1.62, 2.09), "paint", "@#ffffff"); b.quad((W*.93, 2.03, 2.05), (-W*.93, 2.03, 2.05), (-W*.93, 1.98, 2.09), (W*.93, 1.98, 2.09), "paint", "@#ffffff")
    b.quad((W*.93, 2.24, 1.78), (-W*.93, 2.24, 1.78), (-W*.93, 2.03, 2.05), (W*.93, 2.03, 2.05), "paint", "@#ffffff"); b.quad((W*.93, 2.06, 1.30), (-W*.93, 2.06, 1.30), (-W*.93, 2.24, 1.78), (W*.93, 2.24, 1.78), "iron", "#4a4d4f")
    b.quad((W*.93, 2.52, 1.02), (-W*.93, 2.52, 1.02), (-W*.93, 1.90, .96), (W*.93, 1.90, .96), "iron", "#3a3c3e"); b.quad((W*.93, 1.90, .96), (-W*.93, 1.90, .96), (-W*.93, 2.06, 1.32), (W*.93, 2.06, 1.32), "dark", "#0c0c0d"); b.quad((W*.95, 2.42, .80), (-W*.95, 2.42, .80), (-W*.95, 2.54, 1.03), (W*.95, 2.54, 1.03), "paint", "@#ffffff")
    if lod < 2:
        b.box(W*1.94, .05, .07, (0, 2.53, .99), bevel=.01 if lod == 0 else 0, **Y); b.box(1.2, .26, .03, (0, 2.60, .52), **D)
        for sg in (1, -1):
            b.cyl(.032, .62, (sg*(W+.035), 1.78, 1.86), (-128, 0, 0), n=(8, 5)[lod], mat="stainless", color="#b9bdc0"); b.cyl(.045, .36, (sg*(W+.035), 1.70, 1.92), (-128, 0, 0), n=(8, 5)[lod], **D)
            b.tube([(sg*(W-.02), 2.50, 1.22), (sg*(W-.02), 2.60, 1.26), (sg*(W-.02), 2.45, 1.72), (sg*(W-.02), 2.34, 1.68)], .015, (6, 4)[lod], **Y); b.cyl(.05, .09, (sg*.55, 1.75, 2.10), n=(10, 6)[lod], bevel=.02, mat="retro", color="#d98a1c")
        if lod == 0:
            for i in range(8): b.box(.10, .004, .071, (-.78+.222*i, 2.556, .99), (0, 0, 0), mat="paint", color="#17181a")


for i, f, a_ in (("truck-bed", bed, .85), ("truck-box", boxvan, .30), ("truck-press", press, .45)): part(i, "L", smooth=30, ao=a_)(f)  # 넓은 판은 네 귀의 그늘이 온통 번지므로 약하게


def steel(dual=False, R=.33, rr0=.205, w=.19):
    """강철 휠: 구멍 난 접시. dual 은 뒷바퀴 두 짝"""
    def f(b, lod):
        r = .52; n = 16; b.occ = [([(-.42 if i < n else .06, r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n)) for i in range(2*n)], [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)])]
        h = w/2; m = dict(mat="paint", color="@#ffffff"); t = (18, 12, 8)[lod]; tire(b, lod, R, rr0, w)
        if dual:
            if lod < 2:
                with b.at((-w*1.18, 0, 0)): tire(b, 1, R, rr0, w)
        d = -h*.55 if dual else h*.35; spin(b, [(h*.90, rr0), (h*.80, rr0-.014), (d+.02, rr0-.022)], t, **m)
        if lod == 2: b.raw([(d+.02, (rr0-.022)*math.cos(a), (rr0-.022)*math.sin(a)) for a in np.linspace(0, 2*math.pi, 9)[:-1]], [tuple(range(8))], "plastic", "@#b4b8ba", smooth=5); return
        spin(b, [(d+.02, rr0-.022), (d+.012, rr0*.80), (d+.045, rr0*.62), (d+.050, rr0*.44), (d+.035, rr0*.40)], t, smooth=50, **m); spin(b, [(d+.035, rr0*.40), (d+.085, rr0*.36), (d+.095, rr0*.26), (d+.095, 0)], (12, 8)[lod], mat="iron", color="#55585a")
        if lod == 0:
            for i in range(8): a = 2*math.pi*(i+.5)/8; q = rr0*.71; b.cyl(.017, .001, (d+.0325, q*math.cos(a), q*math.sin(a)), (0, 90, 0), n=8, caps="top", mat="dark", color="#060606")
            for i in range(5): a = 2*math.pi*i/5; q = rr0*.52; b.cyl(.010, .016, (d+.047, q*math.cos(a), q*math.sin(a)), (0, 90, 0), n=5, caps="top", mat="iron", color="#6d7072")
    return f


part("wheel-steel", "M", smooth=40, ground=False, ao=.9)(steel()); part("wheel-dual", "M", smooth=40, ground=False, ao=.9)(steel(True))
make("truck-cab", CAB)


@part("taxi-sign", "XS", smooth=40, ground=False, ao=.6)
def taxisign(b, lod):
    """지붕 위 택시 표시등"""
    b.box(.40, .13, .022, (0, 0, 0), bevel=.006 if lod == 0 else 0, mat="plastic", color="#141516"); b.role = 6; n = (5, 3, 1)[lod]; pr = [(.055, .022), (.052, .09), (.034, .122), (0, .130), (-.034, .122), (-.052, .09), (-.055, .022)] if lod < 2 else [(.055, .022), (.04, .12), (-.04, .12), (-.055, .022)]; X = [(-.185, .80), (-.165, 1), (.165, 1), (.185, .80)] if lod < 2 else [(-.18, 1), (.18, 1)]
    V = [(x, y*k, .022+(z-.022)*(.6+.4*k)) for x, k in X for y, z in pr]; m = len(pr); b.raw(V, [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(len(X)-1) for j in range(m-1)]+[tuple(range(m)), tuple(range(len(V)-1, len(V)-m-1, -1))], "lamp", "#fff0c0", smooth=40); b.role = 0
    if lod == 0:
        for r, y in ((0, -.056), (180, .056)): b.text("TAXI", .075, (0, y, .042), (90, 0, r), .003, "plastic", "#1a1b1d")


# ── 버스: 큰 셔틀(10m, 오른쪽 앞과 가운데에 접는 문)과 중형(7m, 앞바퀴 뒤에 문 하나) ───────
def busside(k, lod, d):
    """옆면: 창 띠와 칸, 접는 문 두 짝(오른쪽만), 점검문, 색 띠"""
    B = d["bus"]; s = k.s; right = k.sg < 0; z0, z1 = B["win"]; gates = B["gates"] if right else []; sill, lin = B["sill"]; a, e = B["band"]; bands, c = [], a
    for g0, g1 in sorted(gates): bands.append((c, g0-.055)); c = g1+.055
    bands = [(p, q) for p, q in bands+[(c, e)] if q-p > .25]; g = GLS if lod == 2 else dict(mat="tinted", color="#66747a"); w = .035
    for i, (p, q) in enumerate(bands):
        k.line(f"band{i}", "side", rr(p, q, z0, z1, .07, 3 if lod < 2 else 1), "edge", raw=True)
        if lod == 2: k.region(f"band{i}", "side", ((p+q)/2, (z0+z1)/2), **g); continue
        n = max(1, round((q-p)/B["pitch"])); xs = np.linspace(p+w, q-w, n+1); k.region(f"band{i}", "side", (p+w*.4, (z0+z1)/2), mat="glass", color="#050506")
        for j in range(n):
            u, v = xs[j]+(.022 if j else 0), xs[j+1]-(.022 if j < n-1 else 0); k.line(f"pane{i}{j}", "side", rr(u, v, z0+w, z1-w, .045, 2 if lod == 0 else 1), "edge", raw=True); k.region(f"pane{i}{j}", "side", ((u+v)/2, (z0+z1)/2-.07), depth=.007 if lod == 0 else 0, wall="#050606", **g)
            if lod == 0 and j % 2 == 0 and v-u > .9: k.line(f"vent{i}{j}", "side", [(u, z1-w-.27), (v, z1-w-.27)], "edge", raw=True); k.region(f"ventw{i}{j}", "side", ((u+v)/2, z1-w-.1), depth=.007, wall="#050606", **g)
    for i, (g0, g1) in enumerate(gates):  # 문틀, 두 짝, 짝마다 위아래 유리
        k.line(f"gate{i}", "side", rr(g0, g1, sill, lin, .03, 2), "gap" if lod < 2 else "edge", raw=True); m = (g0+g1)/2
        if lod < 2: k.line(f"gatem{i}", "side", [(m, sill-.01), (m, lin+.01)], "gap", raw=True)
        for j, (u, v) in enumerate(((g0, m), (m, g1))):
            pid = 1+2*i+j; b_ = .055
            if lod < 2: k.line(f"leaf{i}{j}", "side", rr(u+b_, v-b_*.8, sill+.13, lin-b_, .03, 2 if lod == 0 else 1), "edge", raw=True); k.region(f"leafg{i}{j}", "side", ((u+v)/2, 1.7), depth=.008 if lod == 0 else 0, pid=pid, wall="#050606", **g)
            k.region(f"leaf{i}{j}", "side", ((u+v)/2 if lod == 2 else u+b_*.5, 1.0), mat="glass" if lod == 2 else "plastic", color="#15181a", pid=pid if lod < 2 else 0)
    # 색 띠: 뒤쪽 남색
    if "blue" in d:
        x = d["blue"]; col = d["bluec"]; top = k.s.d["roofz"]; k.line("blue", "side", [(x, .10), (x, z0+.02)], "edge", raw=True); y = z1+.045; k.line("blueT", "side", [(x, z1-.02), (x, y)], "edge", raw=True); k.line("blueR", "top", [(x, float(k.s.pt("side", x, y)[0][0])), (x, 0)], "edge", raw=True); k.region("blue", "side", (x-.6, .80 if lod == 2 else 1.12), (-4.2 if d["dim"][0] > 9 else -3.0, 1.12), (d["axles"][0], z0-.05), mat="carpaint", color=col); k.region("blueR", "top", (x-.6, .5), (x-.6, d["dim"][1]/2-.10), mat="carpaint", color=col); k.region("blueB", "R", (.3, 1.2), (.3, .6), mat="carpaint", color=col)
    if lod == 0:  # 점검문 이음새
        for i, (p, q, u, v) in enumerate(B["hatch"][0 if right else 1]): k.line(f"hatch{i}", "side", rr(p, q, u, v, .02, 2), "gap", raw=True); k.region(f"hatch{i}", "side", ((p+q)/2, (u+v)/2), mat="carpaint", color=d["bluec"] if "blue" in d and q < d["blue"] else "@#ffffff")
    b = yield
    if lod < 2:
        for i, y in enumerate(B["marker"]): ribbon(b, s, "side", seg((y-.05, .62), (y+.05, .62), 1), .045, -.012, .012, True, mat="retro", color="#d98a2c")
        ribbon(b, s, "side", seg((B["band"][0]+.1, z0-.055), (B["band"][1]-.1, z0-.055), (9, 3)[lod]), .030, -.003, (.004, 0)[lod], mat="alu", color="#a9aeb1") if not right else None
    if "stripe" in d and lod < 2:
        a0, a1, zz = -d["dim"][0]/2+.35, d["dim"][0]/2-.45, z0-.16
        for p, q in [(a0, a1)] if not gates else [(a0, gates[0][0]-.05), (gates[0][1]+.05, a1)]: ribbon(b, s, "side", seg((p, zz), (q, zz), (12, 5)[lod]), .085, -.0025, 0, mat="paint", color=d["stripe"])
    if lod == 0 and right:
        for i, (g0, g1) in enumerate(gates):
            m = (g0+g1)/2
            for j, x in enumerate((m-.045, m+.045)): b.pc = 0; b.nh_ = 0; P0, N = s.pt("side", x, 1.05, -.035); P1, _ = s.pt("side", x, 1.75, -.035); old = b.pc; b.pc = 1+2*i+j; b.sweep([(.011, .011), (-.011, .011), (-.011, -.011), (.011, -.011)], [P0+N*-.03, P0, P1, P1+N*-.03], mat="paint", color="#d9b13a", smooth=60); b.pc = 0


def busmid(b, s, lod, d):
    """지붕 냉방기와 환기구, 앞 행선판(빈 판), 토끼 귀 거울, 와이퍼, 번호판"""
    L, W, H = d["dim"]; r = d["roofz"]; k = L/10
    plate(b, s, "F", d["face"]["plate"][0], lod, out=d["face"]["plate"][1] if lod < 2 else .03); plate(b, s, "R", d["tail"]["plate"][0], lod, out=.02)
    G = dict(mat="paint", color="#d6d9d6"); D = dict(mat="plastic", color="#1a1c1e")
    for y, l, w, h in d["ac"]:
        b.box(w, l, h, (0, -y, r-.035), bevel=(.05, .03, 0)[lod], seg=(2, 1, 1)[lod], **G)
        if lod == 0:
            for x in (-w*.24, w*.24): b.lathe([(.24, 0), (.22, .012), (.20, .004), (.05, .004), (.045, .016), (0, .016)], 14, (x, -y, r-.035+h), caps="none", mat="dark", color="#1a1c1d"); [b.box(.40, .010, .006, (x, -y, r-.024+h), (0, 0, 30*i), **G) for i in range(6)]
            for i in range(7): b.box(w*.9, .012, .02, (0, -y+l/2+.001, r+.0+i*(h-.09)/7), mat="dark", color="#141516")
    if lod < 2:
        for y in d["roofvent"]: b.box(.62, .62, .055, (0, -y, r-.012), bevel=(.02, 0)[lod], **G)
    z = d["sign"]; P, N = s.pt("top", *z[:2], .012) if False else (None, None)
    for sg in (1, -1):  # 거울
        x, y, zz = d["ears"]; Q = np.array([sg*x, -y, zz])
        if lod < 2: b.tube([(sg*(x-.30), -y+.16, zz+.50), (sg*(x-.12), -y-.10, zz+.52), (sg*x, -y-.14, zz+.36), (sg*x, -y-.12, zz+.12)], .018, (6, 4)[lod], caps=False, **D)
        with b.at(scale=(sg, 1, 1)): mirror(b, np.array([x, -y-.02, zz-.05]), lod, (.21, .40, .13), arm=None, black=1)
    if lod == 0:
        def pt(a, x, dep): P, N = s.pt("top", a, abs(x), dep); f = np.array([-1 if x < 0 else 1, 1, 1]); return P*f, N*f
        def fp(x, zz, dep): P, N = s.pt("front", abs(x), zz, dep); f = np.array([-1 if x < 0 else 1, 1, 1]); return P*f, N*f
        for x0, x1, z0, z1 in d["wip"]:
            A, N = fp(x0, z0, -.03); M, _ = fp((x0+x1)/2, (z0+z1)/2, -.035); b.sweep([(.012, .006), (-.012, .006), (-.012, -.006), (.012, -.006)], [A, M], up=N, mat="dark", color="#121314"); E = unit(np.array(fp(x1, z1, 0)[0])-np.array(fp(x0, z0, 0)[0])); V = [fp(lerp(x0, x1, t)+(z1-z0)*.0, lerp(z0, z1, t), -.018)[0] for t in (.30, .65, 1.02)]; b.sweep([(.010, 0), (0, .012), (-.010, 0), (0, -.014)], V, up=N, mat="dark", color="#0b0c0d")
    b.role = 7; w, h = d["signsz"]
    P, N = s.pt("front", 0.0002, d["sign"][0], .012)
    if lod < 2:
        with onto(b, np.array([0, P[1], P[2]]), (0, N[1], N[2])): b.box(w, .02, h, (0, .004, 0), center=True, mat="dark", color="#08090a"); b.box(w*.94, .004, h*.76, (0, -.007, 0), center=True, mat="glass", color="#20262a")
    b.role = 0


def busfloor(b, lod, d):
    """실내: 바닥, 벽과 천장 안쪽, 두 줄 좌석, 손잡이 기둥, 운전석과 칸막이, 문 안 계단"""
    L, W, H = d["dim"]; B = d["bus"]; f, top, x0, y0, y1 = d["floor"], d["roofz"]-.13, W/2-.10, -L/2+.42, L/2-.42; F = dict(mat="rubber", color="#3a3d40"); S = dict(mat="fabric", color="#34507e"); S2 = dict(mat="plastic", color="#3f4347"); Y = dict(mat="paint", color="#d9b13a"); bv = .022 if lod == 0 else 0
    gates = sorted(B["gates"], reverse=True); q = y0; cut = [(-g1, -g0) for g0, g1 in gates]
    b.quad((-.62, y0, f), (x0, y0, f), (x0, y1, f), (-.62, y1, f), **F)
    for u, v in zip([y0]+[c[1] for c in cut], [c[0] for c in cut]+[y1]):
        if v-u > .05: b.quad((-x0, u, f), (-.62, u, f), (-.62, v, f), (-x0, v, f), **F); b.quad((-x0, u, f), (-x0, v, f), (-x0, v, B["win"][0]-.03), (-x0, u, B["win"][0]-.03), "plastic", "#8f9498")
    b.quad((x0, y1, f), (x0, y0, f), (x0, y0, B["win"][0]-.03), (x0, y1, B["win"][0]-.03), "plastic", "#8f9498"); c = x0-.09; b.quad((-c, y0+.35, top), (-c, y1, top), (c, y1, top), (c, y0+.35, top), "plastic", "#c9cdca")
    for u, v in cut:  # 문 안 계단 두 단
        z = B["sill"][0]+.02; m = lerp(z, f, .5); b.quad((-W/2+.06, u, z), (-.90, u, z), (-.90, v, z), (-W/2+.06, v, z), **F); b.quad((-.90, u, m), (-.62, u, m), (-.62, v, m), (-.90, v, m), **F); b.quad((-.90, u, z), (-.90, u, m), (-.90, v, m), (-.90, v, z), **S2); b.quad((-.62, u, m), (-.62, u, f), (-.62, v, f), (-.62, v, m), **S2)
        for y, g in ((u, 1), (v, -1)): b.quad(*[(-W/2+.06, y, z), (-.62, y, z), (-.62, y, f), (-W/2+.06, y, f)][::g], **S2)
    for x, s_, w in d["bench"]:
        y = -s_; n = 2 if w > .6 else 1; b.box(w, .42, .09, (x, y, f+.38), bevel=bv, seg=1, open="" if lod == 0 else "-z", **S); b.box(w, .07, .62, (x, y+.20, f+.44), (-10, 0, 0), bevel=bv, seg=1, open="" if lod == 0 else "-z", **S)
        if lod == 0: b.box(w*.8, .26, .38, (x, y+.04, f), open="+z-z", **S2); b.tube([(x-w*.42, y+.29, f+1.0), (x-w*.40, y+.32, f+1.09), (x+w*.40, y+.32, f+1.09), (x+w*.42, y+.29, f+1.0)], .013, 4, caps=False, **Y)
    X, s0 = d["driver"]; y = -s0; b.box(.50, .46, .12, (X, y, f+.30), bevel=bv, seg=1, **SEAT); b.box(.48, .10, .74, (X, y+.22, f+.38), (-10, 0, 0), bevel=bv, seg=1, **SEAT); b.box(.30, .34, .30, (X, y, f), open="+z-z", **S2); steer(b, lod, X, s0+.47, f+.76, .225)
    b.box(W*.84, .34, .60, (0, -L/2+.44, f+.06), bevel=.05 if lod == 0 else 0, seg=1, **DASH); b.box(.62, .30, .16, (X, -L/2+.60, f+.62), (-20, 0, 0), bevel=.03 if lod == 0 else 0, seg=1, **DASH)
    if lod == 0:
        b.box(.86, .03, 1.02, (X, y+.52, f), **S2)
        for sg, s_ in d["poles"]: b.cyl(.017, top-f, (sg*.27, -s_, f), n=6, caps="none", **Y)
        for sg in (1, -1): b.tube([(sg*.40, -L/2+1.7, top-.16), (sg*.40, L/2-.7, top-.16)], .016, 5, caps=False, **Y)


BUS = dict(dim=(10.0, 2.50, 3.10), ml=4, near=(.085, .30, .30), well=.34, axles=(-2.8, 2.9), R=.490, tw=.205, arch=(.075, 2.6), tuck=.045, belt_s=(-4.78, -4.74, 4.735, 4.765), tb=1, flare=(0, 1, 0), wheels=["wheel-steel"], rearWheel="wheel-dual", rearR=.490, roofz=2.92,
  creases=[("A", [(u, 6) for u in range(3, 17)], .2), ("A", [(7, j) for j in range(9, 14)], .3)], ledge=(.004, .05), bulge=.004, crown=3.2, cantw=.34,
  fa=[1, .985, .955, .90, .80, .56, .28, 0], fb=[0, .30, .56, .76, .88, .965, .99, 1], ra=[1, .990, .970, .92, .82, .56, .28, 0], rb=[0, .36, .66, .85, .94, .985, 1, 1], ha=[1, .985, .955, .90, .80, .56, .28, 0], hb=[0, .30, .56, .76, .88, .965, .99, 1], da=[1, .990, .970, .92, .82, .56, .28, 0], db=[0, .36, .66, .85, .94, .985, 1, 1],
  plan=[(-5.0, 1.12), (-4.86, 1.215), (-4.6, 1.250), (-4.0, 1.250), (0, 1.250), (4.2, 1.250), (4.55, 1.245), (4.80, 1.200), (4.98, 1.08)],
  rc=[-4.76, -4.78, -4.80, -4.80, -4.80, -4.79, -4.78], fc=[4.70, 4.74, 4.76, 4.77, 4.77, 4.77, 4.76],
  rows=[[(-4.8, -.030, .300), (0, -.030, .290), (4.8, -.030, .280)], [(-4.8, -.008, .395), (0, -.008, .390), (4.8, -.008, .385)], [(-4.8, 0, .56), (0, 0, .56), (4.8, 0, .56)], [(-4.8, 0, .78), (0, 0, .78), (4.8, 0, .76)], [(-4.8, 0, 1.02), (0, 0, 1.02), (4.8, -.002, .96)], [(-4.8, -.001, 1.24), (0, -.001, 1.24), (4.8, -.006, 1.10)], [(-4.8, -.002, 1.40), (0, -.002, 1.40), (3.6, -.002, 1.40), (4.8, -.012, 1.21)]],
  fp=[(4.90, .28), (4.97, .385), (5.0, .56), (5.0, .76), (4.99, .95), (4.98, 1.08), (4.965, 1.19)], rp=[(-4.94, .30), (-4.985, .395), (-5.0, .56), (-5.0, .78), (-5.0, 1.02), (-4.995, 1.24), (-4.99, 1.42)],
  deck=[(-4.990, 1.42), (-4.987, 1.46), (-4.984, 1.50), (-4.981, 1.54)], hood=[(4.958, 1.235), (4.960, 1.222), (4.963, 1.206), (4.965, 1.19)],
  cab=[(-4.976, 1.60), (-4.950, 2.10), (-4.915, 2.58), (-4.80, 2.84), (-4.3, 2.905), (-1.5, 2.920), (1.6, 2.920), (4.25, 2.905), (4.755, 2.825), (4.872, 2.42), (4.958, 1.28)],
  cant=[(-4.80, 1.208, 1.58), (-4.775, 1.200, 2.10), (-4.735, 1.188, 2.55), (-4.63, 1.172, 2.715), (-4.2, 1.165, 2.755), (-1.5, 1.165, 2.765), (1.6, 1.165, 2.765), (4.15, 1.165, 2.757), (4.665, 1.160, 2.700), (4.735, 1.180, 2.34), (4.752, 1.212, 1.27)],
  bus=dict(win=(1.40, 2.62), band=(-4.52, 4.36), sill=(.391, 2.587), gates=[(3.894, 4.667), (-.685, .382)], pitch=1.32, marker=(-4.3, -2.0, .9, 2.2),
           hatch=[[(-4.55, -3.55, .52, 1.22), (-2.1, -.95, .52, 1.22), (.75, 2.05, .52, 1.22)], [(-4.55, -3.55, .52, 1.22), (-2.1, -.95, .52, 1.22), (-.7, .5, .52, 1.22), (.75, 2.05, .52, 1.22), (3.62, 4.45, .52, 1.22)]]),
  blue=-.80, bluec="#2f4a92", ac=[(-1.75, 2.35, 1.72, .215)], roofvent=(2.55, -4.05), ears=(1.36, 4.86, 1.95), sign=(2.60, 0), signsz=(1.50, .24), wip=[(.95, .10, 1.30, 1.34), (-.10, -.90, 1.30, 1.34)],
  ws=dict(view="front", p=[(0, 1.270), (.60, 1.270), (1.02, 1.285), (1.105, 1.36, 0), (1.085, 2.30), (1.045, 2.72, 0), (.60, 2.76), (0, 2.77)], seed=(.1, 1.9), fseed=(.1, 1.28), frit=.055), bl=dict(view="back", p=[(0, 1.66), (.98, 1.66, 0), (.96, 2.46, 0), (0, 2.47)], seed=(.1, 2.0), fseed=(.1, 1.68), frit=.045),
  floor=.92, driver=(.66, 3.98), poles=[(1, 3.25), (-1, 3.70), (1, 1.05), (-1, .60), (-1, -.95), (1, -1.25), (1, -3.1), (-1, -3.1)],
  bench=[(.69, 2.95-.76*i, .88) for i in range(10)]+[(-.90, 2.95-.76*i, .45) for i in range(4)]+[(-.69, -1.35-.76*i, .88) for i in range(4)], do=[arches, busside, glazing, front, rear], mid=[busmid],
  face=dict(lamps=[dict(p=[(.74, .660, 0), (.70, .880), (.86, .985), (1.20, 1.050, 0), (1.215, .860), (1.13, .665, 0)], drl=[([(.735, .885), (.88, .955), (1.17, 1.012)], .018), ([(.775, .682), (.95, .680), (1.11, .688)], .014)], lens=[(.845, .800, .062), (1.000, .820, .062)], turn=[(seg((1.10, .80), (1.175, .815), 2), .14)], deep=.07)],
            grilles=[dict(p=[(0, .560), (.52, .560), (.60, .53, 0), (.56, .445, 0), (0, .440)], bars=(3, .465, .54, .014), deep=.05, small=1), dict(p=[(0, .930), (.46, .928), (.54, .905, 0), (.46, .882), (0, .880)], bars=(1, .905, .905, .012, CHR), deep=.02, small=1)],
            gaps=[("F", [(0, .640), (.60, .640), (.95, .645), (1.42, .650)]), ("F", [(0, 1.205), (.70, 1.205), (1.0, 1.195), (1.25, 1.15)])], lip=[dict(p=[(0, .383), (1.0, .383), (2.0, .383), (3.0, .383)], seed=[(.3, .34)]), dict(view="side", p=[(-2.3, .383), (0, .383), (2.4, .383)], seed=[(0, .34), (-1.5, .34)])], plate=(.720, .012)),
  tail=dict(lamps=[dict(p=[(1.02, .62, 0), (1.03, 1.20, 0), (1.19, 1.20, 0), (1.19, .62, 0)], stop=[(seg((1.05, 1.09), (1.16, 1.09), 1), .15), (seg((1.05, .73), (1.16, .73), 1), .13)], turn=[(seg((1.05, .925), (1.16, .925), 1), .13)], rev=[(seg((1.05, .835), (1.16, .835), 1), .03)])],
            recess=[dict(p=[(0, 1.12), (.62, 1.12, 0), (.62, .86, 0), (0, .86)], seed=[(.1, 1.0)], o=dict(mat="dark", color="#101214", depth=.03, wall="#0c0d0e"))], gaps=[("R", [(0, 1.36), (.82, 1.36, 0), (.84, .55, 0), (0, .55)])], lip=[dict(p=[(0, .383), (1.0, .383), (2.0, .383), (3.1, .383)], seed=[(.3, .34)])], strips=[(seg((0, z), (.60, z), 2), .018, dict(mat="paint", color="#2f4a92")) for z in np.linspace(.89, 1.09, 6)], refl=[(seg((.86, .50), (1.0, .50), 1), .05)], plate=(.70, .012)),
  cabin=[("cabin-bus", 0, 0, 0, 1, 1, 1)], hinge=[], seats=[(.66, 1.30, 3.98), (-.90, 1.36, 2.95), (.48, 1.36, 2.95), (-.90, 1.36, 2.19), (.48, 1.36, 2.19), (-.90, 1.36, 1.43), (.90, 1.36, 1.43), (-.90, 1.36, .67), (.48, 1.36, .67), (.90, 1.36, 2.95), (-.48, 1.36, -1.35), (.48, 1.36, -.09), (-.90, 1.36, -1.35), (.90, 1.36, -.85), (-.48, 1.36, -2.11), (.48, 1.36, -1.61), (-.90, 1.36, -2.87), (.90, 1.36, -2.37), (-.48, 1.36, -3.63), (.48, 1.36, -3.13), (.90, 1.36, -3.89)], lf=(.80, .81, 1.05, .82, .11), lr=(1.05, 1.09, 1.16, 1.09, .15))
def rescale(d, sm, zm, xs, **new):
    """버스 하나에서 길이(sm), 높이(zm), 너비(xs)를 옮긴 다른 버스"""
    S = lambda v: float(np.interp(v, *zip(*sm))); Z = lambda v: float(np.interp(v, *zip(*zm))); sz = lambda L: [(S(a), Z(b), *r) for a, b, *r in L]; az = lambda L: [(a*xs, Z(b), *r) for a, b, *r in L]; o = dict(d)
    o.update(plan=[(S(a), b*xs) for a, b in d["plan"]], rc=[S(v) for v in d["rc"]], fc=[S(v) for v in d["fc"]], belt_s=[S(v) for v in d["belt_s"]], rows=[[(S(a), b, Z(c)) for a, b, c in r] for r in d["rows"]], cant=[(S(a), b*xs, Z(c)) for a, b, c in d["cant"]], axles=tuple(S(a) for a in d["axles"]), **{k: sz(d[k]) for k in ("fp", "rp", "deck", "hood", "cab")})
    for k in ("ws", "bl"): o[k] = {**d[k], "p": az(d[k]["p"]), "seed": az([d[k]["seed"]])[0], "fseed": az([d[k]["fseed"]])[0]}
    o["wip"] = [(a*xs, b*xs, Z(c), Z(e)) for a, b, c, e in d["wip"]]; o.update(new); return o


make("bus-large", BUS)
part("cabin-bus", "L", smooth=40, ground=False, ao=.8, lods=2, far=70, cast=False)(lambda b, lod: busfloor(b, lod, BUS))
BUSM = rescale(BUS, [(-5, -3.55), (-2.8, -1.655), (2.9, 2.43), (5, 3.55)], [(0, 0), (.28, .27), (1.05, .86), (1.40, 1.19), (2.62, 2.24), (2.92, 2.52), (3.1, 2.70)], .832, dim=(7.10, 2.08, 2.70), R=.385, rearR=.385, tw=.195, arch=(.065, 2.5), tuck=.035, roofz=2.52, cantw=.34, crown=2.9,
  bus=dict(win=(1.21, 2.20), band=(-3.22, 3.02), sill=(.360, 2.215), gates=[(.93, 1.72)], pitch=1.12, marker=(-2.95, -.75, .55), hatch=[[(-3.1, -2.35, .48, 1.0), (-.95, -.15, .48, 1.0)], [(-3.1, -2.35, .48, 1.0), (-.95, -.15, .48, 1.0), (.2, 1.3, .48, 1.0)]]),
  ac=[(-1.2, 1.55, 1.30, .15)], roofvent=(1.35,), ears=(1.18, 3.42, 1.72), sign=(2.20, 0), signsz=(1.05, .20), stripe="#2f5fa8", floor=.80, driver=(.52, 2.62), poles=[(1, .62), (-1, .62), (-1, 1.95)],
  bench=[(.55, 1.55-.74*i, .82) for i in range(7)]+[(-.72, .35-.74*i, .42) for i in range(5)]+[(-.72, 2.45, .42)], seats=[(.52, 1.18, 2.62), (-.72, 1.24, 2.45)]+[(x, 1.24, 1.55-.74*i) for i in range(7) for x in (.36, .75)]+[(-.72, 1.24, .35-.74*i) for i in range(5)],
  face=dict(lamps=[dict(p=[(.60, .62), (.60, .76), (.655, .835), (.78, .855), (.955, .845), (.985, .78), (.965, .65), (.88, .585), (.70, .575)], drl=[([(.625, .645), (.70, .60), (.87, .608), (.94, .66)], .014)], lens=[(.735, .725, .078)], turn=[(seg((.875, .735), (.94, .742), 2), .11)], deep=.07)],
            grilles=[dict(p=[(0, .885), (.44, .880), (.52, .845, 0), (.50, .650, 0), (0, .645)], bars=(6, .675, .855, .016), rim=dict(mat="chrome", color="#c6cacc"), rimw=.014, deep=.04), dict(p=[(0, .505), (.46, .505), (.52, .48, 0), (.48, .405, 0), (0, .400)], bars=(3, .425, .485, .012), deep=.05, small=1)],
            gaps=[("F", [(0, 1.030), (.56, 1.030), (.80, 1.02), (1.04, .985)]), ("F", [(0, .575), (.55, .560), (.85, .545), (1.15, .56)])], lip=[dict(p=[(0, .355), (.8, .355), (1.6, .355), (2.3, .355)], seed=[(.3, .32)]), dict(view="side", p=[(-1.35, .355), (0, .355), (2.1, .355)], seed=[(0, .32)])], plate=(.540, .012)),
  tail=dict(lamps=[dict(p=[(.80, .60, 0), (.80, 1.06, 0), (.93, 1.06, 0), (.93, .60, 0)], stop=[(seg((.825, .985), (.905, .985), 1), .11)], turn=[(seg((.825, .84), (.905, .84), 1), .11)], rev=[(seg((.825, .70), (.905, .70), 1), .09)])],
            recess=[], gaps=[("R", [(0, 1.13), (.56, 1.13, 0), (.58, .50, 0), (0, .50)])], lip=[dict(p=[(0, .355), (.8, .355), (1.6, .355), (2.5, .355)], seed=[(.3, .32)])], strips=[(seg((0, .86), (.42, .86), 2), .035, CHR)], refl=[(seg((.66, .46), (.80, .46), 1), .045)], plate=(.70, .012)),
  lf=(.63, .62, .935, .80, .05), lr=(.825, .985, .905, .985, .11), cabin=[("cabin-midi", 0, 0, 0, 1, 1, 1)])
for q in ("blue", "bluec"): BUSM.pop(q)
make("bus-mid", BUSM); part("cabin-midi", "L", smooth=40, ground=False, ao=.8, lods=2, far=60, cast=False)(lambda b, lod: busfloor(b, lod, BUSM))


if __name__ == "__main__": kitlib.build("cars", extra=dict(cars=META))

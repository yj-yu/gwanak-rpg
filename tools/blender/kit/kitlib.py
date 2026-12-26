"""관악 부품 상자(kit) 공통 도구. Blender 5.x 를 파이썬 모듈(bpy)로 쓴다.

부품 하나를 여러 곳에 인스턴스로 되풀이해 쓰기 위한 작은 모델을 만들고, 게임이 읽는 .kit 한 파일로 묶는다.
좌표: Blender 는 미터, Z 위, 부품의 앞면은 -Y, 오른쪽은 +X. 게임으로 나갈 때 (x, y, z) = (bx, bz, -by) 라서 앞면이 +Z 다.
형식과 규칙 전체는 project/memory/gwanak-kit.md.

    from kitlib import *
    @part("bollard-steel", size="S")
    def bollard(b, lod):
        n = (24, 14, 8)[lod]
        b.cyl(.057, .9, mat="stainless", color="#c9ccce", n=n, bevel=.004)
    build("street-a")          # 이 파일에서 만든 부품을 kit/street-a.kit.gz 로 쓰고 표와 미리보기를 낸다
"""
import bpy, bmesh, gzip, json, math, os, random, struct, sys, time
import numpy as np
from mathutils import Matrix, Vector, Quaternion
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
OUT = os.environ.get("KIT_OUT", os.path.join(ROOT, "kit"))

# 재질 번호. kit.js 의 표와 같은 순서여야 한다(뒤에 덧붙이기만 한다)
MATS = ["paint", "galv", "stainless", "alu", "iron", "concrete", "granite", "brick", "wood", "plastic", "rubber", "asphalt",
        "glass", "tile", "rock", "soil", "bark", "lamp", "retro", "photo", "sign", "chrome", "rust", "copper", "fabric", "solar",
        "plaster", "panel", "mesh", "blind", "dark", "water", "moss", "paper", "leaf", "carpaint", "clear", "tinted"]
CLEAR = ("clear", "tinted")  # 비치는 유리: 따로 모아 반투명으로 그린다
MAT = {k: i for i, k in enumerate(MATS)}
# 크기 등급: 단계별 삼각형 기준(KO-OP 정적 에셋 기준 0.1). 넘으면 경고, 두 배를 넘으면 실패
BUDGET = {"XS": (600, 250, 60), "S": (1200, 500, 150), "M": (2500, 1000, 300), "L": (7000, 3000, 900), "XL": (16000, 6000, 1800), "HERO": (90000, 26000, 5000)}
PARTS = []


def srgb(c):
    if isinstance(c, str):
        c = c.lstrip("@#") or "ffffff"
        return np.array([int(c[i:i+2], 16)/255 for i in (0, 2, 4)])
    return np.asarray(c, float)[:3]


class Part:
    def __init__(self, id, fn, size, stretch, cast, ground, smooth, ao, ends, tags, lods, far):
        self.id, self.fn, self.size, self.stretch, self.cast = id, fn, size, stretch, cast
        self.ground, self.smooth, self.ao, self.ends, self.tags, self.nlod, self.far = ground, smooth, ao, ends, tags, lods, far
        self.data = []


def part(id, size="S", stretch="", cast=True, ground=True, smooth=35, ao=1.0, tags="", lods=3, far=None):
    """stretch: "x", "xy", "xyz" 면 정점의 anchor 만큼 인스턴스 크기를 따라가고 두께는 그대로다(아래 Builder.anchor).
    ground: AO 를 구울 때 바닥 면을 둔다(벽에 붙는 부품은 False 로 하고 벽 면을 둔다: ground="wall").
    far: 이 거리(m) 밖에서는 그리지 않는다. 없으면 크기로 정한다."""
    def deco(fn):
        PARTS.append(Part(id, fn, size, stretch, cast, ground, smooth, ao, None, tags, lods, far))
        return fn
    return deco


def _frame(rot=(0, 0, 0), at=(0, 0, 0), scale=(1, 1, 1)):
    from mathutils import Euler
    m = Matrix.LocRotScale(Vector(at), Euler([math.radians(a) for a in rot]), Vector(scale))
    return m


class Builder:
    """면을 모으는 통. 길이는 미터, 각도는 도. color 는 "#rrggbb"(sRGB).
    "@#rrggbb" 는 놓을 때 준 색(c)을 곱하는 면이다("@" 만 쓰면 흰 바탕). 차 몸통, 간판 바탕처럼 자리마다 색이 다른 곳에 쓴다."""
    def __init__(self, lod=0, seed=1):
        self.lod, self.rng = lod, random.Random(seed)
        self.v, self.f, self.fm, self.fc, self.fs, self.uvs, self.anc = [], [], [], [], [], {}, []
        self.given = {}  # 면번호 → (법선들, AO 들, 색들). 굽지 않고 준 값을 그대로 쓴다
        self.stack = [Matrix.Identity(4)]
        self._anchor = (0.5, 0.0, 0.5)

    # ── 자리잡기 ─────────────────────────
    def push(self, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        self.stack.append(self.stack[-1] @ _frame(rot, at, scale)); return self
    def pop(self):
        self.stack.pop(); return self
    class _Ctx:
        def __init__(s, b, a): s.b, s.a = b, a
        def __enter__(s): s.b.push(*s.a); return s.b
        def __exit__(s, *e): s.b.pop()
    def at(self, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        """with b.at((x,y,z), (rx,ry,rz)): 안에서 만든 것은 그 자리로"""
        return Builder._Ctx(self, (at, rot, scale))
    def anchor(self, x=0.5, z=0.0, y=0.5):
        """늘어나는 부품: 뒤에 만드는 정점이 붙어 있을 자리(0~1). x 0=왼끝 1=오른끝, z 0=아래 1=위, y 0=앞 1=뒤.
        정점 좌표는 그 자리에서 잰 거리로 준다. 예) 오른쪽 창틀: b.anchor(1,0) 뒤 x 를 -0.05 근처로."""
        self._anchor = (x, z, y); return self

    # ── 바탕 ─────────────────────────
    def raw(self, verts, faces, mat="paint", color="#888888", smooth=None, uv=None, anchors=None, normals=None, ao=None, colors=None):
        """verts Nx3, faces 목록(3~n각형). uv 는 {면번호: [(u,v)...]} 또는 면마다 목록. anchors Nx3 (x,z,y).
        normals(Nx3), ao(N, 0~1), colors(Nx3, sRGB 0~1): 정점마다 직접 주는 값. 잎 카드의 둥근 법선, 스캔의 색에 쓴다. 없으면 bake 가 구한다"""
        m = self.stack[-1]; o = len(self.v); mid = MAT[mat] if isinstance(mat, str) else mat
        flip = m.determinant() < 0
        for i, p in enumerate(verts):
            self.v.append(tuple(m @ Vector(p))); self.anc.append(tuple(anchors[i]) if anchors is not None else self._anchor)
        c = srgb(color); mid += 1000*(isinstance(color, str) and color.startswith("@"))  # 1000 은 자리 색으로 물들이는 표시
        if normals is not None:
            q = m.to_3x3().inverted_safe().transposed(); normals = [tuple((q @ Vector(x)).normalized()) for x in normals]
        for k, f in enumerate(faces):
            if normals is not None or ao is not None or colors is not None:
                g = f[::-1] if flip else f
                self.given[len(self.f)] = tuple(None if a is None else [a[i] for i in g] for a in (normals, ao, colors))
            f = [o + i for i in f]
            if uv is not None:
                q = uv[k]
                self.uvs[len(self.f)] = list(reversed(q)) if flip else list(q)
            if flip: f = f[::-1]
            self.f.append(f); self.fm.append(mid); self.fc.append(c); self.fs.append(smooth)
        return self
    def bm(self, bm, mat="paint", color="#888888", smooth=None):
        bm.verts.ensure_lookup_table(); bm.verts.index_update()
        self.raw([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat, color, smooth); bm.free(); return self
    def obj(self, ob, mat="paint", color="#888888", smooth=None, colors=None):
        """Blender 물체(모디파이어 적용)를 넣는다. colors 가 있으면 면마다 색(Nx3)"""
        dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
        base = len(self.f); mw = ob.matrix_world
        self.raw([(mw @ v.co)[:] for v in me.vertices], [list(p.vertices) for p in me.polygons], mat, color, smooth)
        if colors is not None:
            for i in range(len(me.polygons)): self.fc[base+i] = np.asarray(colors[i], float)
        return self

    # ── 도형 ─────────────────────────
    def box(self, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), mat="paint", color="#888888", bevel=0, seg=1, center=False, open="", smooth=None):
        """폭(X) 깊이(Y) 높이(Z). at 은 밑면 가운데(center=True 면 한가운데). open 에 든 면("-z+y" 등)은 뺀다"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x*w, v.co.y*d, v.co.z*h + (0 if center else h/2)))
        if open:
            ax = {"x": 0, "y": 1, "z": 2}
            kill = [f for f in bm.faces for i in range(0, len(open), 2) if f.normal[ax[open[i+1]]]*(1 if open[i] == "+" else -1) > .9]
            bmesh.ops.delete(bm, geom=list(set(kill)), context="FACES")
        if bevel > 0 and self.lod < 2:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, w*.45, d*.45, h*.45), segments=seg, profile=.5, affect="EDGES", clamp_overlap=True)
        with self.at(at, rot): self.bm(bm, mat, color, smooth)
        return self
    def cyl(self, r, h, at=(0, 0, 0), rot=(0, 0, 0), mat="paint", color="#888888", n=12, r2=None, caps="both", bevel=0, start=0, smooth=None):
        """밑면 가운데가 at, +Z 로 h. r2 는 윗지름. caps: both top bottom none. bevel 은 윗모서리 둥글림"""
        r2 = r if r2 is None else r2
        prof = [(r, 0)] + ([(r2, h-bevel), (r2-bevel, h)] if bevel and self.lod < 2 else [(r2, h)])
        return self.lathe(prof, n, at, rot, mat, color, caps, start, smooth)
    def lathe(self, prof, n=16, at=(0, 0, 0), rot=(0, 0, 0), mat="paint", color="#888888", caps="both", start=0, smooth=None, arc=360):
        """(반지름, 높이) 목록을 Z 둘레로 돌린다"""
        full = arc >= 360; k = n if full else n+1; V = []; F = []
        for r, z in prof:
            for i in range(k):
                a = math.radians(start + arc*i/n); V.append((r*math.cos(a), r*math.sin(a), z))
        for j in range(len(prof)-1):
            for i in range(n):
                a, b = i, (i+1) % k
                if not full and i+1 >= k: continue
                q = [j*k+a, j*k+b, (j+1)*k+b, (j+1)*k+a]
                if prof[j][0] < 1e-6: q = [q[0], q[2], q[3]]
                elif prof[j+1][0] < 1e-6: q = [q[0], q[1], q[2]]
                F.append(q)
        if full:
            if caps in ("both", "bottom") and prof[0][0] > 1e-6: F.append(list(range(k))[::-1])
            if caps in ("both", "top") and prof[-1][0] > 1e-6: F.append([(len(prof)-1)*k+i for i in range(k)])
        with self.at(at, rot): self.raw(V, F, mat, color, smooth)
        return self
    def prism(self, poly, h, at=(0, 0, 0), rot=(0, 0, 0), mat="paint", color="#888888", bevel=0, caps=True, smooth=None):
        """XY 다각형(반시계)을 +Z 로 h 만큼"""
        n = len(poly); A = sum(poly[i][0]*poly[(i+1) % n][1]-poly[(i+1) % n][0]*poly[i][1] for i in range(n))
        if A < 0: poly = poly[::-1]
        bm = bmesh.new(); lo = [bm.verts.new((x, y, 0)) for x, y in poly]; hi = [bm.verts.new((x, y, h)) for x, y in poly]
        for i in range(n): bm.faces.new((lo[i], lo[(i+1) % n], hi[(i+1) % n], hi[i]))
        if caps: bm.faces.new(lo[::-1]); bm.faces.new(hi)
        if bevel and self.lod < 2: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        with self.at(at, rot): self.bm(bm, mat, color, smooth)
        return self
    def sweep(self, prof, path, closed=True, caps=True, mat="paint", color="#888888", up=(0, 0, 1), loop=False, smooth=None, scale=None, roll=0):
        """2D 단면(가로, 세로; 반시계)을 3D 길 따라 민다. 단면의 세로가 up 쪽. 굽이는 이등분면으로 이어 두께가 일정하다"""
        P = [Vector(p) for p in path]; n = len(P); k = len(prof); V = []; F = []; U = Vector(up).normalized()
        for i in range(n):
            a = P[i]-P[i-1] if (i or loop) else P[1]-P[0]; b = P[(i+1) % n]-P[i] if (i < n-1 or loop) else P[i]-P[i-1]
            a, b = a.normalized(), b.normalized(); t = (a+b).normalized() if (a+b).length > 1e-6 else a
            u = U if abs(t.dot(U)) < .985 else (Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0)))
            s = t.cross(u).normalized(); w = s.cross(t).normalized(); m = 1/max(.35, t.dot(a))
            side = (b-a); g = 1 if scale is None else scale[i]
            for x, y in prof:
                if roll: x, y = x*math.cos(roll)-y*math.sin(roll), x*math.sin(roll)+y*math.cos(roll)
                d = s*x*g+w*y*g
                if side.length > 1e-5:
                    e = side.normalized(); c = d.dot(e); d = d+e*c*(m-1)
                V.append((P[i]+d)[:])
        segs = n if loop else n-1; ring = k if closed else k-1
        for i in range(segs):
            for j in range(ring):
                a, b = i*k+j, i*k+(j+1) % k; c, d = ((i+1) % n)*k+(j+1) % k, ((i+1) % n)*k+j; F.append([a, d, c, b])
        if caps and closed and not loop: F.append(list(range(k))); F.append([(n-1)*k+j for j in range(k)][::-1])
        return self.raw(V, F, mat, color, smooth)
    def tube(self, path, r, n=8, mat="paint", color="#888888", loop=False, caps=True, smooth=None, scale=None):
        """둥근 관. path 를 매끈하게 하려면 spline(path, 분할) 을 먼저 거친다"""
        return self.sweep([(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n)) for i in range(n)], path, True, caps, mat, color, loop=loop, smooth=smooth, scale=scale)
    def quad(self, a, b, c, d, mat="paint", color="#888888", uv=None, two=False):
        """a b c d 반시계(바깥에서 볼 때). uv=(u0,v0,u1,v1) 는 a=왼아래 c=오른위"""
        q = None if uv is None else [[(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]]
        self.raw([a, b, c, d], [[0, 1, 2, 3]], mat, color, uv=q)
        if two: self.raw([a, b, c, d], [[3, 2, 1, 0]], mat, color, uv=None if q is None else [q[0][::-1]])
        return self
    def card(self, w, h, at=(0, 0, 0), rot=(0, 0, 0), mat="photo", uv=(0, 0, 1, 1), color="#ffffff", two=False):
        """앞(-Y)을 보는 판. at 은 밑변 가운데"""
        with self.at(at, rot): self.quad((-w/2, 0, 0), (w/2, 0, 0), (w/2, 0, h), (-w/2, 0, h), mat, color, uv, two)
        return self
    def text(self, s, size, at=(0, 0, 0), rot=(90, 0, 0), depth=.004, mat="paint", color="#222222", font=None, align="CENTER", res=2):
        """입체 글자. 기본 rot 은 앞(-Y)을 보고 선 글자"""
        cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.size = size; cu.align_x = align; cu.extrude = depth/2; cu.resolution_u = res if self.lod == 0 else 1
        f = font or os.environ.get("KIT_FONT")
        if f and os.path.exists(f): cu.font = bpy.data.fonts.load(f, check_existing=True)
        ob = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(ob); bpy.context.view_layer.update()
        with self.at(at, rot): self.obj(ob, mat, color)
        bpy.data.objects.remove(ob); return self
    def repeat(self, n, step, fn):
        """fn(i) 를 step 만큼 옮겨 가며 n 번"""
        for i in range(n):
            with self.at(tuple(c*i for c in step)): fn(i)
        return self
    def copy_from(self, other, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        """다른 Builder 의 내용을 옮겨 붙인다"""
        with self.at(at, rot, scale):
            m = self.stack[-1]; o = len(self.v); flip = m.determinant() < 0; base = len(self.f)
            self.v += [tuple(m @ Vector(p)) for p in other.v]; self.anc += other.anc
            for i, f in enumerate(other.f):
                f = [o+k for k in f]; self.f.append(f[::-1] if flip else f)
                if i in other.uvs: self.uvs[base+i] = other.uvs[i][::-1] if flip else other.uvs[i]
                if i in other.given:
                    a = other.given[i]; q = m.to_3x3().inverted_safe().transposed(); a = (a[0] and [tuple((q @ Vector(x)).normalized()) for x in a[0]], a[1], a[2])
                    self.given[base+i] = tuple(x and x[::-1] for x in a) if flip else a
            self.fm += other.fm; self.fc += other.fc; self.fs += other.fs
        return self


def spline(points, div=6, loop=False):
    """캣멀롬 곡선으로 촘촘하게"""
    P = [Vector(p) for p in points]; n = len(P); out = []
    for i in range(n if loop else n-1):
        g = lambda k: P[k % n] if loop else P[max(0, min(n-1, k))]
        a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        for j in range(div):
            t = j/div; out.append((.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))[:])
    if not loop: out.append(P[-1][:])
    return out


def arc(cx, cz, r, a0, a1, n, y=0):
    """XZ 평면의 호 점들"""
    return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)), y, cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]


def rrect(w, h, r, n=3):
    """모서리 둥근 사각형 단면(가운데 0,0)"""
    out = []
    for cx, cy, a in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        out += [(cx+r*math.cos(math.radians(a+90*i/n)), cy+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    return out


def inside_out(W, tri):
    """닫힌 덩어리(모든 모서리가 두 번씩 쓰임) 가운데 부피가 음수인 것의 수"""
    _, w = np.unique(np.round(W*20000).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); T = w[tri]
    par = np.arange(w.max()+1)
    def root(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, c, d in T:
        r = root(a); par[root(c)] = r; par[root(d)] = root(a)
    g = np.array([root(a) for a in T[:, 0]]); bad = 0
    for k in np.unique(g):
        t = T[g == k]; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); _, c = np.unique(e, axis=0, return_counts=True)
        if (c == 2).all():
            q = W[tri[g == k]]; bad += float(np.einsum("ij,ij->i", q[:, 0], np.cross(q[:, 1], q[:, 2])).sum()) < -1e-9
    return bad


# ── 굽기: 삼각형, 법선, AO, 모서리 닳음 ─────────────────────────
def bake(b, p, nominal=(1, 1, 1)):
    V = np.array(b.v, float); Anc = np.array(b.anc, float)
    if p.stretch:  # AO 와 미리보기는 기준 크기로 편 모양에서
        W = V.copy(); W[:, 0] += (Anc[:, 0]-.5)*nominal[0]; W[:, 2] += Anc[:, 1]*nominal[2]; W[:, 1] += (Anc[:, 2]-.5)*(nominal[1] if "y" in p.stretch and len(p.stretch) == 3 else 0)
    else: W = V
    tri, tf, tuv, tc = [], [], [], []  # tc: 삼각형 꼭짓점이 면의 몇째 꼭짓점인지
    for i, f in enumerate(b.f):
        uv = b.uvs.get(i)
        if len(f) == 3: ts = [(0, 1, 2)]
        elif len(f) == 4:
            a, c, d, e = [Vector(W[k]) for k in f]
            ts = [(0, 1, 2), (0, 2, 3)] if (d-a).length <= (e-c).length+1e-9 else [(0, 1, 3), (1, 2, 3)]
        else:
            from mathutils.geometry import tessellate_polygon
            ts = tessellate_polygon([[Vector(W[k]) for k in f]])
            nf = sum(((Vector(W[f[k]])).cross(Vector(W[f[(k+1) % len(f)]])) for k in range(len(f))), Vector())
            ts = [t if (Vector(W[f[t[1]]])-Vector(W[f[t[0]]])).cross(Vector(W[f[t[2]]])-Vector(W[f[t[0]]])).dot(nf) >= 0 else t[::-1] for t in ts]
        for t in ts:
            tri.append([f[k] for k in t]); tf.append(i); tuv.append([uv[k] if uv else (0, 0) for k in t]); tc.append(tuple(t))
    tri = np.array(tri, int); tf = np.array(tf); tuv = np.array(tuv, float); tc = np.array(tc, int)
    e1 = W[tri[:, 1]]-W[tri[:, 0]]; e2 = W[tri[:, 2]]-W[tri[:, 0]]; N = np.cross(e1, e2); A = np.linalg.norm(N, axis=1)
    ok = A > 1e-10; tri, tf, tuv, tc, N, A = tri[ok], tf[ok], tuv[ok], tc[ok], N[ok], A[ok]; N = N/A[:, None]
    flipped = inside_out(W, tri)
    if flipped: print(f"  주의: {p.id} 단계 {b.lod} 에 면이 뒤집힌 닫힌 덩어리 {flipped}개")
    # 같은 자리 정점을 묶어 매끈한 법선
    key = np.round(W*20000).astype(np.int64); _, weld = np.unique(key, axis=0, return_inverse=True); weld = weld.ravel()
    adj = {}
    for t in range(len(tri)):
        for k in range(3): adj.setdefault(weld[tri[t, k]], []).append(t)
    CN = np.zeros((len(tri), 3, 3)); lim = [math.cos(math.radians(p.smooth if s is None else s)) for s in b.fs]
    for w, ts in adj.items():
        ts = np.array(sorted(set(ts))); D = N[ts] @ N[ts].T
        for a, t in enumerate(ts):
            m = D[a] >= lim[tf[t]]-1e-9; s = (N[ts][m]*A[ts][m, None]).sum(0); s = s/(np.linalg.norm(s) or 1)
            for k in range(3):
                if weld[tri[t, k]] == w: CN[t, k] = s
    given = [b.given.get(int(i), (None, None, None)) for i in tf]
    for t, g in enumerate(given):
        if g[0] is not None: CN[t] = [g[0][k] for k in tc[t]]
    # 볼록한 모서리(칠이 먼저 벗겨지는 곳)
    edge = {}
    for t in range(len(tri)):
        for k in range(3):
            a, c = sorted((weld[tri[t, k]], weld[tri[t, (k+1) % 3]])); edge.setdefault((a, c), []).append(t)
    cen = W[tri].mean(1); worn = np.zeros(weld.max()+1)
    for (a, c), ts in edge.items():
        if len(ts) == 2:
            s, t = ts; d = float(N[s] @ N[t])
            if d < .94 and (cen[t]-cen[s]) @ N[s] < 0: worn[a] = max(worn[a], min(1, (1-d)*1.4)); worn[c] = max(worn[c], min(1, (1-d)*1.4))
    # 닳음은 모따기 띠처럼 좁은 면에만 준다(넓은 면은 네 귀가 모서리라 온통 번진다)
    longest = np.max([np.linalg.norm(W[tri[:, (k+1) % 3]]-W[tri[:, k]], axis=1) for k in range(3)], 0); narrow = np.clip(1.6-(A/np.maximum(longest, 1e-9))/.022, 0, 1)
    # AO
    lo, hi = W.min(0), W.max(0); ext = float(np.linalg.norm(hi-lo)); reach = min(1.2, max(.08, ext*.45))
    bv = [Vector(x) for x in W]; bf = [tuple(int(i) for i in t) for t in tri]
    if p.ground is True:
        o = len(bv); r = ext+2; bv += [Vector((-r, -r, -.002)), Vector((r, -r, -.002)), Vector((r, r, -.002)), Vector((-r, r, -.002))]; bf += [(o, o+1, o+2), (o, o+2, o+3)]
    elif p.ground == "wall":
        o = len(bv); r = ext+2; bv += [Vector((-r, .002, -r)), Vector((r, .002, -r)), Vector((r, .002, r)), Vector((-r, .002, r))]; bf += [(o, o+1, o+2), (o, o+2, o+3)]
    tree = BVHTree.FromPolygons(bv, bf); K = 40 if p.size != "HERO" else 24; dirs = []
    for i in range(K):
        z = math.sqrt(1-(i+.5)/K); r = math.sqrt(max(0, 1-z*z)); f = i*2.399963; dirs.append((r*math.cos(f), r*math.sin(f), z))
    cache = {}; AO = np.ones((len(tri), 3)); glassy = {MAT["glass"], MAT["lamp"]}
    for t in range(len(tri)):
        if given[t][1] is not None: AO[t] = [given[t][1][k] for k in tc[t]]; continue
        for k in range(3):
            n = CN[t, k]; w = weld[tri[t, k]]; q = (w, int(n[0]*24), int(n[1]*24), int(n[2]*24)); a = cache.get(q)
            if a is None:
                nv = Vector(n); q2 = nv.to_track_quat("Z", "Y"); c = W[tri[t, k]]; c = Vector(c+(cen[t]-c)*.04)+nv*.0025; occ = 0
                for d in dirs:
                    h = tree.ray_cast(c, q2 @ Vector(d), reach)
                    if h[0] is not None: occ += 1-(h[3]/reach)**1.5
                a = cache[q] = max(0., 1-occ/K*1.08*p.ao)
            AO[t, k] = a
    fc = np.array(b.fc); fm = np.array(b.fm); clr = np.isin(fm % 1000, [MAT[k] for k in CLEAR])[tf]
    # 정점 합치기
    if p.stretch: UV = Anc[tri][:, :, [0, 1]]; YA = Anc[tri][:, :, 2]
    else: UV = tuv; YA = np.full((len(tri), 3), .5)
    pos = V[tri] if p.stretch else W[tri]; col = np.repeat(fc[tf][:, None], 3, 1)
    for t, g in enumerate(given):
        if g[2] is not None: col[t] = [g[2][k] for k in tc[t]]
    rows = np.concatenate([pos.reshape(-1, 3), CN.reshape(-1, 3), col.reshape(-1, 3), (worn[weld[tri]]*narrow[:, None]).reshape(-1, 1), AO.reshape(-1, 1), UV.reshape(-1, 2), np.repeat(fm[tf], 3)[:, None], YA.reshape(-1, 1)], 1)
    if clr.any(): o = np.argsort(clr, kind="stable"); rows = rows.reshape(-1, 3, rows.shape[1])[o].reshape(-1, rows.shape[1])  # 비치는 면은 뒤로
    kk = np.round(rows*np.array([2e4]*3+[90]*3+[255]*3+[31, 63]+[65535]*2+[1, 255])).astype(np.int64)
    _, idx, inv = np.unique(kk, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    order = np.full(len(idx), -1); nxt = 0; ind = np.empty(len(inv), int)  # 처음 쓰인 순서로 늘어놓아 캐시에 좋게
    for i, k in enumerate(inv):
        if order[k] < 0: order[k] = nxt; nxt += 1
        ind[i] = order[k]
    out = np.empty((nxt, rows.shape[1])); out[order] = rows[idx]
    return {"v": out, "i": ind.reshape(-1, 3), "box": (W.min(0), W.max(0)), "clear": int(clr.sum())*3}


# ── 파일 쓰기 ─────────────────────────
def pack(family, parts, kind="solid", extra=None):
    """머리 "KIT1", JSON 길이(u32), JSON, 정점(20바이트), 인덱스(u16 또는 u32). 게임 좌표계로 바꿔 적는다.
    정점: i16x4 (x,y,z 를 part.e 로 나눈 값, 재질 번호) / i8x4 (법선, AO*2-1) / u8x4 (sRGB 색, 닳음) / u16x2 (uv 또는 anchor x,z)
    재질 칸 = 재질 번호 + 64*(stretch xyz 의 anchor y, 0~255) + 16384*(자리 색으로 물들이는 면).
    lods 한 줄: [첫 인덱스, 불투명 인덱스 수, 첫 정점, 정점 수, 이어지는 비치는 인덱스 수]"""
    vb, ib, meta, nv = [], [], [], 0; ni = 0
    for p in parts:
        E = max(1e-3, max(float(np.abs(d["v"][:, :3]).max()) for d in p.data))*1.0001; lo = np.min([d["box"][0] for d in p.data], 0); hi = np.max([d["box"][1] for d in p.data], 0); L = []
        for d in p.data:
            v = d["v"]; n = len(v); buf = np.zeros(n, dtype=[("p", "<i2", 4), ("n", "i1", 4), ("c", "u1", 4), ("t", "<u2", 2)])
            P = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)/E; M = np.stack([v[:, 3], v[:, 5], -v[:, 4]], 1)
            buf["p"][:, :3] = np.round(P*32767); m = v[:, 13] % 1000+16384*(v[:, 13] >= 1000)
            if p.stretch == "xyz": m = m+64*np.round((1-v[:, 14])*255)  # 게임의 z 는 앞쪽이 +
            buf["p"][:, 3] = m; buf["n"][:, :3] = np.round(M*127); buf["n"][:, 3] = np.round(np.clip(v[:, 10], 0, 1)*254-127)
            buf["c"][:, :3] = np.round(np.clip(v[:, 6:9], 0, 1)*255); buf["c"][:, 3] = np.round(np.clip(v[:, 9], 0, 1)*255); buf["t"] = np.round(np.clip(v[:, 11:13], 0, 1)*65535)
            vb.append(buf.tobytes()); ib.append(d["i"].ravel()+nv); L.append([ni, d["i"].size-d["clear"], nv, n, d["clear"]]); nv += n; ni += d["i"].size
        meta.append({"id": p.id, "e": round(E, 5), "s": p.stretch, "cast": int(p.cast), "far": p.far, "tags": p.tags,
                     "box": [round(float(x), 3) for x in (lo[0], lo[2], -hi[1], hi[0], hi[2], -lo[1])], "lods": L})
    wide = nv > 65535; ib = np.concatenate(ib).astype("<u4" if wide else "<u2")
    J = json.dumps({"family": family, "kind": kind, "nv": nv, "ni": ni, "wide": int(wide), "parts": meta, **(extra or {})}, separators=(",", ":"), ensure_ascii=False).encode()
    J += b" "*((4-len(J) % 4) % 4); raw = b"KIT1"+struct.pack("<I", len(J))+J+b"".join(vb)+ib.tobytes()
    os.makedirs(OUT, exist_ok=True); fn = os.path.join(OUT, family+".kit.gz")
    with open(fn, "wb") as f: f.write(gzip.compress(raw, 9, mtime=0))
    return fn, len(raw)


def build(family, only=None, kind="solid", preview=True, nominal=None, extra=None):
    t0 = time.time(); only = only or [a for a in sys.argv[1:] if not a.startswith("-")]; bad = 0; todo = [p for p in PARTS if not only or p.id in only]
    for p in todo:
        p.data = []; cnt = []; nom = (nominal or {}).get(p.id, (1.5, .2, 1.5))
        for lod in range(p.nlod):
            b = Builder(lod, seed=sum(map(ord, p.id))); p.fn(b, lod); d = bake(b, p, nom); p.data.append(d); cnt.append(len(d["i"]))
        lim = BUDGET[p.size]; over = [c > l*1.05 for c, l in zip(cnt, lim)]; hard = [c > 2*l for c, l in zip(cnt, lim)]; bad += any(hard)
        lo, hi = p.data[0]["box"]
        print(f"{p.id:34s} {p.size:4s} 삼각형 {cnt} {'넘음!' if any(hard) else '조금 넘음' if any(over) else ''}  크기 {hi[0]-lo[0]:.2f} x {hi[1]-lo[1]:.2f} x {hi[2]-lo[2]:.2f}  바닥 {lo[2]:.3f}")
    if not only:
        fn, n = pack(family, todo, kind, extra); print(f"{fn}: 부품 {len(todo)}개, 원본 {n//1024}KB, 압축 {os.path.getsize(fn)//1024}KB, {time.time()-t0:.0f}초")
    if preview and "--nopreview" not in sys.argv: sheet(todo, os.environ.get("KIT_SHEET", f"/tmp/kit/{family}.jpg"), nominal=nominal)
    if bad: print("삼각형 기준의 두 배를 넘은 부품이 있다"); sys.exit(1)


# ── 미리보기(Cycles) ─────────────────────────
LOOK = {"stainless": (.28, 1), "galv": (.45, .8), "alu": (.38, .85), "iron": (.62, .6), "chrome": (.08, 1), "glass": (.05, 0), "carpaint": (.18, .1), "rubber": (.9, 0), "plastic": (.45, 0), "paint": (.42, 0),
        "granite": (.6, 0), "tile": (.25, 0), "solar": (.12, .2), "copper": (.4, 1), "rust": (.95, .2), "dark": (.8, 0), "water": (.03, 0)}


def _scene(w, h, spp, sun=(48, 0, 35), strength=3.2):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = spp; s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.threads_mode = "FIXED"; s.render.threads = 2; s.view_settings.view_transform = "AgX"; s.render.image_settings.file_format = "JPEG"
    wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.62, .74, .92, 1); bg.inputs[1].default_value = .85
    L = bpy.data.lights.new("sun", "SUN"); L.energy = strength; L.angle = .01; o = bpy.data.objects.new("sun", L); o.rotation_euler = [math.radians(a) for a in sun]; s.collection.objects.link(o)
    return s


def _mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes["Principled BSDF"]; r, me = LOOK.get(name, (.8, 0)); p.inputs["Roughness"].default_value = r; p.inputs["Metallic"].default_value = me
    c = nt.nodes.new("ShaderNodeVertexColor"); c.layer_name = "C"; nt.links.new(c.outputs[0], p.inputs["Base Color"])
    if name == "lamp": nt.links.new(c.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = 1.5
    return m


def mesh_object(d, p, name, mats, nominal=(1.5, .2, 1.5)):
    v = d["v"]; P = v[:, :3].copy()
    if p.stretch: P[:, 0] += (v[:, 11]-.5)*nominal[0]; P[:, 2] += v[:, 12]*nominal[2]; P[:, 1] += (v[:, 14]-.5)*(nominal[1] if p.stretch == "xyz" else 0)
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], d["i"].tolist())
    a = me.color_attributes.new(name="C", type="FLOAT_COLOR", domain="POINT"); c = np.ones((len(v), 4)); s = np.clip(v[:, 6:9], 0, 1); s = np.where(s <= .04045, s/12.92, ((s+.055)/1.055)**2.4); c[:, :3] = s*(.35+.65*v[:, 10:11]); a.data.foreach_set("color", c.ravel())
    ids = v[d["i"][:, 0], 13].astype(int) % 1000; used = sorted(set(ids))
    for k in used:
        n = MATS[k]
        if n not in mats: mats[n] = _mat(n)
        me.materials.append(mats[n])
    me.polygons.foreach_set("material_index", [used.index(k) for k in ids]); me.polygons.foreach_set("use_smooth", [True]*len(ids))
    me.normals_split_custom_set_from_vertices(v[:, 3:6].tolist())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def sheet(parts, out, nominal=None, cols=4, spp=20, cell=(420, 340), lods=True):
    """부품마다 한 칸: 가까운 단계 하나와 그 옆에 작게 멀리 단계들. 어두운 선은 0.5m 눈금"""
    from PIL import Image, ImageDraw
    os.makedirs(os.path.dirname(out), exist_ok=True); ims = []
    for p in parts:
        s = _scene(cell[0], cell[1], spp); mats = {}; nom = (nominal or {}).get(p.id, (1.5, .2, 1.5)); lo, hi = p.data[0]["box"]; w = hi[0]-lo[0]; x = 0; rad = float(np.linalg.norm(hi-lo))/2
        for k, d in enumerate(p.data if lods else p.data[:1]):
            o = mesh_object(d, p, f"{p.id}{k}", mats, nom); o.location.x = x; x += w*1.12+.05*rad if k == 0 else w*1.1
        g = bpy.data.meshes.new("g"); r = rad*14+3; z = min(0, lo[2])-.001 if p.ground is True else lo[2]-.02; g.from_pydata([(-r, -r, z), (r, -r, z), (r, r, z), (-r, r, z)], [], [(0, 1, 2, 3)]); go = bpy.data.objects.new("g", g); s.collection.objects.link(go)
        gm = bpy.data.materials.new("gm"); gm.use_nodes = True; nt = gm.node_tree; ch = nt.nodes.new("ShaderNodeTexChecker"); tc = nt.nodes.new("ShaderNodeTexCoord"); ch.inputs["Scale"].default_value = 2; ch.inputs["Color1"].default_value = (.30, .30, .30, 1); ch.inputs["Color2"].default_value = (.24, .24, .24, 1)
        nt.links.new(tc.outputs["Object"], ch.inputs["Vector"]); nt.links.new(ch.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"]); g.materials.append(gm)
        n = len(p.data) if lods else 1; c = Vector(((lo[0]+hi[0])/2+(x-w)/2*.86*(n > 1), (lo[1]+hi[1])/2, (lo[2]+hi[2])/2)); span = max((x if n > 1 else w)*1.05, (hi[2]-lo[2])*1.75, (hi[1]-lo[1])*1.3)
        cam = bpy.data.cameras.new("c"); cam.lens = 60; co = bpy.data.objects.new("c", cam); s.collection.objects.link(co); s.camera = co; dist = span*60/36*1.12; dirv = Vector((-.42, -1, .42)).normalized(); co.location = c+dirv*dist; co.rotation_euler = (-dirv).to_track_quat("-Z", "Y").to_euler(); cam.clip_end = 500
        f = f"/tmp/kit/_{p.id}.jpg"; s.render.filepath = f; bpy.ops.render.render(write_still=True); im = Image.open(f).convert("RGB"); ImageDraw.Draw(im).text((6, 4), f"{p.id}  {[len(d['i']) for d in p.data]}", fill=(255, 255, 255)); ims.append(im)
    if not ims: return
    cols = min(cols, len(ims)); S = Image.new("RGB", (cell[0]*cols, cell[1]*((len(ims)+cols-1)//cols)))
    for i, im in enumerate(ims): S.paste(im, ((i % cols)*cell[0], (i//cols)*cell[1]))
    S.save(out, quality=88); print("미리보기", out)


# ── 스캔 모델(Poly Haven CC0) 들여오기 ─────────────────────────
def scan(slug, res="1k", folder="/tmp/kit/ph"):
    """Poly Haven glTF 를 받아 Blender 물체 목록으로. 저장소에는 원본을 넣지 않는다"""
    import urllib.request
    d = os.path.join(folder, slug, res); os.makedirs(d, exist_ok=True); g = os.path.join(d, f"{slug}_{res}.gltf"); hd = {"User-Agent": "gwanak-rpg-kit/1.0 (github.com/yj-yu/gwanak-rpg)"}
    if not os.path.exists(g):
        info = json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.polyhaven.com/files/{slug}", headers=hd), timeout=60))["gltf"][res]["gltf"]
        for rel, f in info["include"].items():
            q = os.path.join(d, rel); os.makedirs(os.path.dirname(q), exist_ok=True); open(q, "wb").write(urllib.request.urlopen(urllib.request.Request(f["url"], headers=hd), timeout=180).read())
        open(g, "wb").write(urllib.request.urlopen(urllib.request.Request(info["url"], headers=hd), timeout=180).read())
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g); obs = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    return obs


def decimated(ob, tris):
    """삼각형 수를 tris 안팎으로 줄인 새 물체. UV 를 지킨다"""
    me = ob.data.copy(); o = bpy.data.objects.new(ob.name+"_d", me); o.matrix_world = ob.matrix_world; bpy.context.scene.collection.objects.link(o); n = sum(len(p.vertices)-2 for p in me.polygons)
    if n > tris:
        m = o.modifiers.new("d", "DECIMATE"); m.ratio = tris/n; m.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); e = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = e
    return o


def add_scan(b, ob, mat="rock", gain=1.0, gamma=1.0, sat=1.0, at=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """스캔 물체를 색 텍스처에서 읽은 색(면마다)과 함께 Builder 에 넣는다"""
    me = ob.data; img = None
    for m in me.materials:
        if m and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image and any(l.to_socket.name == "Base Color" for o in n.outputs for l in o.links): img = n.image
            if img is None:
                for n in m.node_tree.nodes:
                    if n.type == "TEX_IMAGE" and n.image and "diff" in n.image.name.lower(): img = n.image
    uv = me.uv_layers.active; cols = np.full((len(me.polygons), 3), .5)
    if img and uv:
        W, H = img.size; px = np.empty(W*H*4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)[:, :, :3]
        if img.colorspace_settings.name.lower().startswith("srgb"): px = np.where(px <= .0031308, px*12.92, 1.055*np.clip(px, 0, 1)**(1/2.4)-.055) if img.is_float else px
        # 면적에 맞게 뭉갠 값을 읽는다
        import itertools
        q = 1
        while W//(q*2) >= 128 and len(me.polygons) < (W//q)*(H//q)/18: q *= 2
        px = px[:H//q*q, :W//q*q].reshape(H//q, q, W//q, q, 3).mean((1, 3)); h, w = px.shape[:2]
        for i, p in enumerate(me.polygons):
            u = np.mean([uv.data[k].uv for k in p.loop_indices], 0); cols[i] = px[int(u[1] % 1*h) % h, int(u[0] % 1*w) % w]
    g = cols.mean(1, keepdims=True); cols = np.clip((g+(cols-g)*sat)**gamma*gain, 0, 1)
    with b.at(at, rot, (scale,)*3): b.obj(ob, mat, "#888888", smooth=60, colors=cols)
    return b

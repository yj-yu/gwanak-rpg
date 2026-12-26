"""관악 부품 상자: 바위, 나무토막(묶음 nature). 모양과 색은 Poly Haven CC0 스캔에서 옮긴다. 원본은 저장소에 넣지 않는다(kit/SOURCES.md).
실행: python -B tools/blender/kit/nature.py [부품id ...] [--nopreview]
스캔을 단계마다 줄인 뒤, 줄인 정점마다 원본의 둘레 정점에서 색과 법선을 평균 내 옮긴다. 그래서 면이 적어도 결이 둥글게 이어지고 색이 조각나지 않는다.
관악산 바위는 회백, 누런 회색 화강암이라 색을 그쪽으로 맞춘다(TONE)."""
import functools, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
from kitlib import scan, decimated
import numpy as np
from scipy.spatial import cKDTree

# 색 바꾸기: (목표 평균 sRGB, 원래 색기 남기는 정도, 명암 남기는 정도)
TONE = {"granite": ((.60, .575, .525), .35, .95), "pale": ((.68, .66, .615), .30, .9), "ochre": ((.61, .55, .45), .45, .95), "stream": ((.50, .49, .455), .35, .9),
        "moss": ((.44, .44, .36), .9, 1.0), "wood": ((.47, .40, .33), .7, 1.0), "grey-wood": ((.52, .485, .44), .5, 1.0), "bark": ((.40, .345, .29), .8, 1.0)}


@functools.lru_cache(None)
def src(slug, pick=None):
    """스캔 한 덩이 → 정점, 법선, 정점 색(sRGB), 물체. pick 은 물체 이름 끝"""
    obs = scan(slug); ob = next((o for o in obs if pick and o.name.split(".")[0].endswith(pick)), obs[0]); me = ob.data; n = len(me.vertices); mw = np.array(ob.matrix_world)
    V = np.empty(n*3, np.float32); me.vertices.foreach_get("co", V); V = V.reshape(-1, 3) @ mw[:3, :3].T+mw[:3, 3]
    N = np.empty(n*3, np.float32); me.vertex_normals.foreach_get("vector", N); N = N.reshape(-1, 3) @ np.linalg.inv(mw[:3, :3]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    img = None
    for m in me.materials:
        for q in (m.node_tree.nodes if m and m.node_tree else []):
            if q.type == "TEX_IMAGE" and q.image and "diff" in q.image.name.lower(): img = q.image
    C = np.full((n, 3), .5)
    if img is not None:
        W, H = img.size; px = np.empty(W*H*4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)[:, :, :3]; q = 4; px = px.reshape(H//q, q, W//q, q, 3).mean((1, 3))
        vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi); uv = np.empty(len(me.loops)*2, np.float32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2) % 1
        c = px[np.minimum((uv[:, 1]*H/q).astype(int), H//q-1), np.minimum((uv[:, 0]*W/q).astype(int), W//q-1)]
        s = np.zeros((n, 3)); np.add.at(s, vi, c); k = np.bincount(vi, minlength=n)[:, None]; C = s/np.maximum(k, 1)
    # 줄일 물체는 UV 이음새에서 갈라진 정점을 붙여 둔다(갈라진 채로는 면이 잘 줄지 않는다)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=float(np.ptp(V, 0).max())*2e-5); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6)
    m2 = bpy.data.meshes.new(slug); b.to_mesh(m2); b.free(); m2.uv_layers.new() if not m2.uv_layers else None; o2 = bpy.data.objects.new(slug+"_w", m2); o2.matrix_world = ob.matrix_world; bpy.context.scene.collection.objects.link(o2)
    return {"V": V, "N": N, "C": C, "ob": o2, "tree": cKDTree(V)}


def tone(C, name):
    (goal, chroma, contrast) = TONE[name]; goal = np.array(goal); L = C.mean(1, keepdims=True); m = L.mean(); g = (L/m-1)*contrast+1
    tint = (C/np.maximum(L, 1e-3))/(C.mean(0)/m)  # 스캔 평균색을 뺀 자리별 색기
    return np.clip(goal*g*(1+(tint-1)*chroma), 0, 1)


def noise(P, f, seed=0):
    """매끈한 3D 잡음 -1~1"""
    r = np.random.default_rng(seed); out = np.zeros(len(P))
    for k in range(5):
        d = r.normal(size=3); d /= np.linalg.norm(d); out += np.sin(P @ d*f*(1+.55*k)+r.uniform(0, 6.28))*(.75**k)
    return out/2.4


def put(b, slug, tris, pick=None, kind="granite", at=(0, 0, 0), rot=(0, 0, 0), scale=1.0, sink=0.0, moss=0.0, mat="rock", keep=.35, gain=1.0, flat=None, seed=0):
    """스캔을 tris 안팎으로 줄여 Builder 에 넣는다. 밑면 가운데가 원점. sink: 땅에 묻히는 높이(m), keep: 땅 밑으로 남길 깊이(m), flat: 이 높이(m) 위를 눌러 평평하게(디딤돌)"""
    s = src(slug, pick); ob = s["ob"]; full = sum(len(p.vertices)-2 for p in ob.data.polygons) if "full" not in s else s["full"]; s["full"] = full
    d = decimated(ob, tris); me = d.data; mw = np.array(d.matrix_world); V = np.array([v.co[:] for v in me.vertices]) @ mw[:3, :3].T+mw[:3, 3]; F = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(d)
    k = int(np.clip(len(s["V"])/max(len(V), 1)*1.1, 3, 160)); _, near = s["tree"].query(V, k=k); near = near.reshape(len(V), -1)
    N = s["N"][near].mean(1); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); C = tone(s["C"], kind)[near].mean(1)*gain
    R = np.array(_rot(rot)); c0 = s["V"] @ R.T; lo, hi = c0.min(0), c0.max(0); o = np.array([(lo[0]+hi[0])/2, (lo[1]+hi[1])/2, lo[2]])
    sc = np.array(scale if isinstance(scale, (tuple, list)) else (scale,)*3, float); V = (V @ R.T-o)*sc; V[:, 2] -= sink; N = N @ R.T/sc; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    if flat is not None:
        t = V[:, 2] > flat; V[t, 2] = flat+(V[t, 2]-flat)*.12; N[t] = N[t]*.35+np.array([0, 0, .65]); N /= np.linalg.norm(N, axis=1, keepdims=True)
    if moss:
        w = np.clip((N[:, 2]-.35)*1.8, 0, 1)*np.clip(noise(V, 3.2/max(.4, float(np.ptp(V[:, 0]))), 7+seed)*1.6+moss*1.8-.6, 0, 1); C = C*(1-w[:, None])+np.array([.36, .39, .20])*(.75+.5*C.mean(1, keepdims=True))*w[:, None]
    F = [f for f in F if max(V[i][2] for i in f) > -keep]; used = sorted({i for f in F for i in f}); ix = {v: i for i, v in enumerate(used)}
    with b.at(at): b.raw(V[used].tolist(), [[ix[i] for i in f] for f in F], mat, "#888888", normals=N[used].tolist(), colors=np.clip(C[used], 0, 1).tolist())
    return b


def _rot(r):
    from mathutils import Euler
    return Euler([math.radians(a) for a in r]).to_matrix()


def rock(id, slug, tris, size="S", cast=None, **k):
    """그림자는 1m 안팎부터만(작은 돌까지 그림자 지도에 그리면 삼각형이 두 배가 된다). 작은 것은 밑동 그늘로 충분하다"""
    @part(id, size=size, cast=size != "XS" if cast is None else cast, tags="rock")
    def f(b, lod): put(b, slug, tris[lod], **k)


# ── 화강암 바위: 숲 바닥, 비탈, 조경 ─────────────────────────
rock("rock-long", "namaqualand_boulder_02", (840, 330, 90), sink=.10)
rock("rock-broad", "namaqualand_boulder_03", (840, 330, 92), sink=.12)
rock("rock-dome", "namaqualand_boulder_04", (840, 330, 92), kind="pale", sink=.14)
rock("rock-wedge", "namaqualand_boulder_05", (640, 250, 72), sink=.05)
rock("rock-egg", "namaqualand_boulder_06", (640, 250, 72), kind="ochre", sink=.07)
rock("rock-block", "boulder_01", (840, 330, 92), sink=.12)
rock("rock-moss-a", "rock_moss_set_01", (800, 310, 88), pick="rock03", kind="moss", sink=.35, scale=.8)
rock("rock-moss-b", "rock_moss_set_02", (800, 310, 88), pick="rock10", kind="moss", sink=.10, scale=.8)
rock("rock-moss-c", "rock_moss_set_02", (800, 310, 88), pick="rock11", kind="moss", sink=.25, scale=.8)

# ── 조경석, 디딤돌, 시냇돌 ─────────────────────────
rock("land-a", "namaqualand_boulder_05", (460, 190, 54), cast=False, scale=(.62, .95, .92), rot=(4, 0, 8), sink=.10)
rock("land-b", "namaqualand_boulder_06", (460, 190, 54), cast=False, scale=(.95, .72, .72), rot=(0, 6, 0), sink=.09, kind="ochre")
rock("land-c", "namaqualand_boulders_01", (420, 180, 52), cast=False, pick="_b", scale=(1.9, 1.35, 1.7), sink=.07)
rock("step-a", "stone_01", (300, 130, 40), size="XS", scale=(3.7, 4.9, 2.6), sink=.115, flat=.05, kind="pale")
rock("step-b", "namaqualand_rocks_01", (300, 130, 40), size="XS", pick="_b", scale=(2.5, 2.7, 2.2), sink=.115, flat=.05, kind="pale")
rock("stream-a", "namaqualand_boulders_01", (300, 130, 40), pick="_a", size="XS", sink=.05, kind="stream")
rock("stream-b", "namaqualand_boulders_01", (300, 130, 40), pick="_b", size="XS", sink=.05, kind="stream", scale=.85)
rock("stream-c", "namaqualand_rocks_01", (240, 110, 36), pick="_a", size="XS", sink=.03, kind="stream", scale=1.3)
rock("stone-a", "namaqualand_rocks_01", (160, 70, 24), pick="_b", size="XS", sink=.015)
rock("stone-b", "namaqualand_rocks_01", (160, 70, 24), pick="_d", size="XS", sink=.03, kind="ochre")

STONES = [("namaqualand_stones_01", k) for k in ("_a", "_b", "_c", "_d", "_e")]+[("namaqualand_rocks_01", k) for k in ("_a", "_c", "_d")]


def heap(b, lod, n, R, H, tris, s0, s1, kinds=("granite", "stream", "ochre"), seed=3, deep=.18):
    """자갈: 작은 돌을 원판(H 0)이나 더미로"""
    order = sorted(range(n), key=lambda j: -random.Random(seed*977+j).random())  # 크기 차례. 멀리서는 큰 돌 절반만 조금 키워 남긴다
    for i, j in enumerate(order[:(n+1)//2] if lod == 2 else order):
        q = random.Random(seed*131+j); d = math.sqrt((j+.5)/n); a = j*2.39996+q.random()*.7; rr = R*d*(.85+.3*q.random()); slug, k = STONES[(j*5+seed) % len(STONES)]
        big = s0+(s1-s0)*random.Random(seed*977+j).random()**2.2; q.random(); base = {"namaqualand_stones_01": .115, "namaqualand_rocks_01": .215}[slug]; g = big/base*(1.12 if lod == 2 else 1)
        put(b, slug, tris[lod], pick=k, kind=kinds[(j*3+seed) % len(kinds)], at=(math.cos(a)*rr, math.sin(a)*rr, H*(1-d)**.8), rot=(q.uniform(-25, 25), q.uniform(-25, 25), q.uniform(0, 360)), scale=g, sink=deep*big, keep=.05, gain=.86+.28*q.random())


@part("gravel-heap", size="S", cast=False, tags="rock")
def f(b, lod):
    heap(b, lod, 44, .37, .15, (22, 11, 8), .095, .21, kinds=("granite", "stream", "granite", "ochre", "stream"), seed=5, deep=.5)
@part("pebbles", size="XS", cast=False, tags="rock", far=42)
def f(b, lod): heap(b, lod, 16, .55, 0, (34, 16, 8), .045, .13, kinds=("granite", "stream", "stream", "ochre"), seed=9)
@part("cobbles", size="S", cast=False, tags="rock", far=70)
def f(b, lod): heap(b, lod, 9, .75, 0, (84, 36, 16), .11, .30, kinds=("stream", "granite", "stream"), seed=4)

# ── 쓰러진 나무, 그루터기, 가지, 뿌리 ─────────────────────────
rock("log-long", "dead_tree_trunk", (640, 240, 58), mat="bark", kind="grey-wood", sink=.03)
rock("log-thick", "dead_tree_trunk_02", (820, 330, 104), mat="bark", kind="wood", scale=.62, sink=.12)
rock("stump-a", "tree_stump_01", (740, 290, 86), mat="bark", kind="wood", scale=.72, sink=.17)
rock("stump-b", "tree_stump_02", (740, 290, 86), mat="bark", kind="grey-wood", scale=.72, sink=.13)
rock("branch-a", "dry_branches_medium_01", (320, 150, 50), size="XS", pick="_a", mat="bark", kind="grey-wood", sink=.01)
rock("branch-b", "dry_branches_medium_01", (280, 130, 44), size="XS", pick="_b", mat="bark", kind="wood", sink=.01, scale=1.15)


@part("twigs", size="XS", cast=False, tags="wood", far=34)
def f(b, lod):
    r = random.Random(11); col = ("#6d5a48", "#7d6d5b", "#574638", "#8a7b69")
    for i in range(11):
        a = r.random()*6.28; d = .55*math.sqrt(r.random()); L = .14+.34*r.random(); t = r.random()*6.28; c = (math.cos(a)*d, math.sin(a)*d); w = r.uniform(-.05, .05); q = .0035+.004*r.random(); up = r.uniform(.004, .03)
        P = [(c[0]+math.cos(t)*L*(k-.5)+math.sin(t)*w*math.sin(k*3.1), c[1]+math.sin(t)*L*(k-.5)-math.cos(t)*w*math.sin(k*3.1), q+up*k) for k in ((0, .34, .68, 1), (0, .5, 1), (0, 1))[lod]]
        b.tube(P, q*(1, 1.1, 1.5)[lod], n=(4, 3, 3)[lod], mat="bark", color=col[i % 4], caps=False)
        if lod < 2 and i % 2 == 0:
            m = Vector(P[1]); e = m+Vector((math.cos(t+.7)*L*.35, math.sin(t+.7)*L*.35, .02)); b.tube([m[:], e[:]], q*.6, n=3, mat="bark", color=col[i % 4], caps=False)


def thin(fn):
    """스캔에서 옮긴 자잘한 값의 끝자리를 버려(자리 0.2~0.4mm, 색 4단, 닳음 16단) 받는 양을 1할 줄인다. 형식은 그대로다"""
    import gzip, json, struct
    b = gzip.decompress(open(fn, "rb").read()); n = struct.unpack("<I", b[4:8])[0]; nv = json.loads(b[8:8+n])["nv"]; o = 8+n; a = np.frombuffer(b[o:o+nv*20], np.uint8).reshape(nv, 20).copy()
    def cut(c0, c1, ty, q, lo, hi): v = a[:, c0:c1].copy().view(ty).astype(int); a[:, c0:c1] = np.clip(np.round(v/q)*q, lo, hi).astype(ty).view(np.uint8).reshape(nv, c1-c0)
    cut(0, 6, "<i2", 8, -32767, 32767); cut(8, 11, "i1", 2, -127, 127); cut(11, 12, "i1", 8, -127, 127); cut(12, 15, "u1", 4, 0, 255); cut(15, 16, "u1", 16, 0, 255)
    raw = gzip.compress(b[:o]+a.tobytes()+b[o+nv*20:], 9, mtime=0); open(fn, "wb").write(raw); print(f"{fn}: 끝자리를 버린 뒤 {len(raw)//1024}KB")


if __name__ == "__main__":
    build("nature")
    if not [a for a in sys.argv[1:] if not a.startswith("-")]: thin(os.path.join(OUT, "nature.kit.gz"))

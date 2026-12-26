"""외벽 부품 자리잡기 2단계(훑기): facade_dump.cjs 가 받은 동별 메시를 벽마다 정면에서 5cm 화소로 훑는다.

벽 하나마다 깊이, 유리인지 벽인지, 색, 바닥 높이를 배열로 만들고 창과 빈 벽을 찾는다. 자리 고르기는 facade_place.py 가 한다.
좌표: u 는 밖에서 볼 때 오른쪽(m), v 는 높이(세계 y), d 는 벽 선에서 바깥쪽(m).
"""
import json, math, os, re
import numpy as np
from numba import njit
from scipy import ndimage as ndi

RES = .05
DMIN, DMAX = -7.0, 3.0  # 외곽선에서 이만큼 안팎까지 벽으로 본다


@njit(cache=True)
def _raster(U, V, D, T, W, H, dmin, dmax, Z, I, B):
    """삼각형을 정면 투영으로 그린다. 바깥쪽(d 가 큰) 것이 이긴다. Z 깊이, I 삼각형 번호, B 무게중심 둘"""
    for t in range(T.shape[0]):
        a, b, c = T[t]; x0, y0, x1, y1, x2, y2 = U[a], V[a], U[b], V[b], U[c], V[c]
        area = (x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(area) < 1e-9: continue
        lx, hx = max(0, int(math.floor(min(x0, x1, x2)-.5))), min(W-1, int(math.ceil(max(x0, x1, x2)-.5)))
        ly, hy = max(0, int(math.floor(min(y0, y1, y2)-.5))), min(H-1, int(math.ceil(max(y0, y1, y2)-.5)))
        for j in range(ly, hy+1):
            py = j+.5
            for i in range(lx, hx+1):
                px = i+.5; w1 = ((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/area; w2 = ((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/area
                if w1 < -1e-6 or w2 < -1e-6 or w1+w2 > 1.000001: continue
                d = D[a]+(D[b]-D[a])*w1+(D[c]-D[a])*w2
                if d < dmin or d > dmax or d <= Z[j, i]: continue
                Z[j, i] = d; I[j, i] = t; B[j, i, 0] = w1; B[j, i, 1] = w2


@njit(cache=True)
def _gap(U, V, D, T, W, H, base, Z):
    """벽 바로 앞을 막는 것(마주 보는 벽, 담, 물건)까지의 거리. 벽에 가까운 것이 이긴다"""
    for t in range(T.shape[0]):
        a, b, c = T[t]; x0, y0, x1, y1, x2, y2 = U[a], V[a], U[b], V[b], U[c], V[c]
        area = (x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(area) < 1e-9: continue
        lx, hx = max(0, int(math.floor(min(x0, x1, x2)-.5))), min(W-1, int(math.ceil(max(x0, x1, x2)-.5)))
        ly, hy = max(0, int(math.floor(min(y0, y1, y2)-.5))), min(H-1, int(math.ceil(max(y0, y1, y2)-.5)))
        for j in range(ly, hy+1):
            py = j+.5
            for i in range(lx, hx+1):
                px = i+.5; w1 = ((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/area; w2 = ((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/area
                if w1 < -1e-6 or w2 < -1e-6 or w1+w2 > 1.000001: continue
                d = D[a]+(D[b]-D[a])*w1+(D[c]-D[a])*w2-base[j, i]
                if d > .04 and d < Z[j, i]: Z[j, i] = d


def area(p): return sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)))/2


def edges(p, tol=2.5):
    """외곽선에서 한 줄로 이어진 변을 합친 벽 목록 [(x, z), (x, z)]. 밖에서 볼 때 왼쪽이 먼저"""
    q = [p[0]]
    for a in p[1:]:
        if math.dist(a, q[-1]) > .05: q.append(a)
    if math.dist(q[0], q[-1]) < .05: q.pop()
    if area(q) < 0: q = q[::-1]
    n = len(q); d = [math.degrees(math.atan2(q[(i+1) % n][1]-q[i][1], q[(i+1) % n][0]-q[i][0])) for i in range(n)]
    turn = [abs((d[i]-d[i-1]+180) % 360-180) > tol for i in range(n)]; first = next((i for i in range(n) if turn[i]), 0); out = []; i = 0
    while i < n:
        a = (first+i) % n; j = i+1
        while j < n and not turn[(first+j) % n]: j += 1
        out.append((q[a], q[(first+j) % n])); i = j
    return out  # 넓이가 +(x 동, z 남: 화면에서 시계 방향)이면 진행 방향 왼쪽이 밖이다


class Dump:
    def __init__(self, folder):
        self.dir = folder; J = self.J = json.load(open(os.path.join(folder, "index.json"))); self.mats, self.objs, self.b = J["mats"], J["objs"], J["b"]; self.tex = {}; f = os.path.join(folder, "kit.json")
        if os.path.exists(f):  # 다른 부품 묶음의 상자만 새로 받은 것(facade_dump.cjs --boxes)
            K = json.load(open(f))
            for b in self.b: b["kit"] = K.get(str(b["i"]), [])

    def texture(self, i):
        if i not in self.tex:
            from PIL import Image
            f = os.path.join(self.dir, f"t{i}.webp"); im = Image.open(f).convert("RGB") if i >= 0 and os.path.exists(f) else None
            if im and max(im.size) > 1024: im = im.resize((max(1, im.width*1024//max(im.size)), max(1, im.height*1024//max(im.size))), Image.BOX)
            self.tex[i] = None if im is None else np.asarray(im)[::-1]  # 아래 줄이 v=0
        return self.tex[i]

    def load(self, b):
        raw = open(os.path.join(self.dir, f"b{b['i']}.bin"), "rb").read(); nv, nt, off, _ = np.frombuffer(raw, "<u4", 4); nv, nt, off = int(nv), int(nt), int(off); at = 16
        m = dict(P=np.frombuffer(raw, "<f4", nv*3, at).reshape(-1, 3).astype(np.float64)); at += nv*12
        m["uv"] = np.frombuffer(raw, "<f4", nv*2, at).reshape(-1, 2); at += nv*8; m["n"] = np.frombuffer(raw, "i1", nv*3, at).reshape(-1, 3)/127.; at += nv*3; m["c"] = np.frombuffer(raw, "u1", nv*3, at).reshape(-1, 3)
        m["T"] = np.frombuffer(raw, "<u4", nt*3, off).reshape(-1, 3).astype(np.int64); L = np.frombuffer(raw, "<u2", nt*2, off+nt*12).reshape(-1, 2); m["m"] = L[:, 0].astype(int); m["o"] = (L[:, 1] & 32767).astype(int); m["hid"] = L[:, 1] > 32767
        x0, z0, gx, gz = b["grid"]; m["H"] = np.fromfile(os.path.join(self.dir, f"h{b['i']}.f32"), "<f4").reshape(gz, gx, 2); m["g0"] = (x0, z0)
        return m


def srgb_lin(c): return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)


def smooth(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)


def sample(dump, mid, uv, tint):
    """재질에서 (선형 색, 거칠기, 유리 여부, 비침)을 읽는다. 유리 판정은 glass-fx.js 와 같은 식"""
    m = dump.mats[mid]; n = len(uv); base = srgb_lin(np.array([int(m["color"][i:i+2], 16)/255 for i in (0, 2, 4)])); col = np.repeat(base[None], n, 0)*(tint if m["vc"] else 1)
    def tap(t, M):
        im = dump.texture(t)
        if im is None: return None
        q = np.stack([M[0]*uv[:, 0]+M[3]*uv[:, 1]+M[6], M[1]*uv[:, 0]+M[4]*uv[:, 1]+M[7]], 1) if M else uv
        h, w = im.shape[:2]; return im[(np.floor(q[:, 1]*h).astype(int) % h), (np.floor(q[:, 0]*w).astype(int) % w)]/255.
    t = tap(m["map"], m["mapM"]) if m["map"] >= 0 else None; tex = dump.J["texs"]
    if t is not None: col = col*(srgb_lin(t) if tex[m["map"]].get("srgb") else t)
    ro = np.full(n, .9 if m.get("rough") is None else m["rough"]); r = tap(m["rm"], m["rmM"]) if m["rm"] >= 0 else None
    if r is not None: ro = ro*r[:, 1]
    phong = m["type"] == "MeshPhongMaterial" and m["em"]  # 거칠기가 없는 옛 모듈(58, 72, 223동 등)은 창을 광택 재질로 따로 그린다
    gm = 1-smooth(.36, .46, ro) if not phong else np.ones(n); mx = col.max(1)+1e-4; lum = col @ np.array([.213, .715, .072])
    gl = gm*np.maximum(smooth(.16, .30, (np.maximum(col[:, 2], col[:, 1])-col[:, 0])/mx), smooth(.30, .46, lum)*.9+(lum < .05)*.8)
    if m["type"] == "MeshLambertMaterial" and m["em"] and t is not None: gl = np.where((lum < .11) & (np.maximum(col[:, 2], col[:, 1])-col[:, 0] > .10*mx) | (col[:, 2]-col[:, 0] > .28*mx), 1., gl)  # 거칠기 없는 외벽 그림: 어둡고 푸른 화소
    clear = m.get("tr") or (m.get("op") or 1) < .95
    return col, ro, (gl > .4) | bool(clear), gm > .5


# 물체 이름으로 나눈다. 이름 없는 것은 대개 건물 껍데기다
SKIP_RE = re.compile(r"woodland|dress-(leaf|core|broad|pine|shrub|hedge)|^veg-|street-garden|hedge|planter|planting|garden-(plants|trees|pines|willows)|verge|crowns|pines|shrubs?|flora|foliage|tufts|flowers?|beds-(leaf|flower|soil)|grass|^grass|colorRed|colorYellow|colorPurple|woodBark|woodInner|dirt|rock|"
                     r"avatar|^crowd|occupant|windscreen|closed-doors|bus-door|shuttle|parked|car-|tucson|modely|ray|sorento|sonata|bongo|pcx|cybertruck|cybercab|^body|bear|balloon|festMark|festival|clubFair|sunbeams|quest|water|cascade|streams|mountain|far-town|trails|lm-park|lm-budle|atlas\\d|drones|robots|armA|armB|zm-|flags|jet|bikeRack|bicycle|Mark$|gigBoard|tourHide")
GROUND_RE = re.compile(r"grade-tile|^roads-(?!bridge-rail)|walkable-slope|courts?-|^dress-ground|unpaved|lm-steps|paving|libstairs-(patch|stone)|-ground|lawn|-site$|beds-curb|terrain|plaza|steps|apron|bridge-concrete")
PROP_RE = re.compile(r"^rwall|pergola|pungsan|atlas|dress-solid|real-details|streetscape|^street-|^za-|landmarks|^alib|inscription|sign|mapboard|^stop-|lamp|bench|lm-|bollard|gate-fence|rail|board|banner|tents|parasol|glass-guards|garden-props|fixtures|passage-|sculpture|sports-|lights|timber|decal|markings|median")


def classify(o):
    """0 건물 1 벽 앞에 놓이거나 붙은 다른 물건 2 식물, 탈것, 사람(무시) 3 땅"""
    n, p, m, ud = o["n"], o["p"], o["m"] or "", o["ud"]
    if re.search(r"facade|zone-(eng|arts|south|natsci|hum)|humsoc|bplus|library-structure|plinth", n+" "+p) and not n.startswith("za-") and "inscription" not in n: return 0
    if m.startswith("woodland") or m.startswith("dress-leaf") or m == "dress-core" or re.search(r"woodKind|gwImp|gwGrass|kinds|tourHide|gwAO|face,", ud) or SKIP_RE.search(n+" "+p) or m in ("grass", "dirt", "wood", "woodDark", "_defaultMat", "colormap") or m == "MeshToonMaterial": return 2
    if GROUND_RE.search(n) or GROUND_RE.search(p): return 3
    if PROP_RE.search(n) or PROP_RE.search(p) or m == "street-props" or m in ("MeshBasicMaterial", "ShaderMaterial"): return 1
    return 0


class Wall:
    """벽 하나를 훑은 결과"""
    def __init__(self, dump, b, mesh, i, a, c, kind):
        self.b, self.i = b, i; ax, az = a; dx, dz = c[0]-ax, c[1]-az; L = self.L = math.hypot(dx, dz); t = self.t = (dx/L, dz/L); n = self.n = (-t[1], t[0]) if False else (t[1], -t[0])
        # 밖에서 볼 때 오른쪽이 t 가 되도록: t = (nz, -nx)
        if abs(t[0]-n[1])+abs(t[1]+n[0]) > 1e-6: self.o = (c[0], c[1]); t = self.t = (-t[0], -t[1])
        else: self.o = (ax, az)
        self.yaw = math.atan2(n[0], n[1]); P = mesh["P"]; X = P[:, 0]-self.o[0]; Z = P[:, 2]-self.o[1]; U = X*t[0]+Z*t[1]; D = X*n[0]+Z*n[1]
        self.y0 = y0 = math.floor(b["ground"]-3); W = self.W = int(math.ceil(L/RES)); H = self.H = int(math.ceil((b["top"]+3.5-y0)/RES)); T, N = mesh["T"], mesh["n"]
        nd = (N[T] @ np.array([n[0], 0, n[1]])).mean(1); two = np.array([m["side"] == 2 for m in dump.mats])[mesh["m"]]; tu, td = U[T], D[T]; tv = P[:, 1][T]
        near = (tu.max(1) > 0) & (tu.min(1) < L) & (td.max(1) > DMIN) & (td.min(1) < DMAX+1) & (tv.max(1) > y0) & (tv.min(1) < b["top"]+3.5)
        k = kind[mesh["o"]]; face = (nd > .25) | (two & (np.abs(nd) > .25)); UU, VV = U/RES, (P[:, 1]-y0)/RES
        def pass_(mask, dmin, dmax):
            idx = np.nonzero(mask)[0]; Zb = np.full((H, W), -1e9); I = np.full((H, W), -1, np.int64); B = np.zeros((H, W, 2)); _raster(UU, VV, D, T[idx], W, H, dmin, dmax, Zb, I, B); I = np.where(I >= 0, idx[np.maximum(I, 0)] if len(idx) else -1, -1); return Zb, I, B
        # 구조물(0)만으로 벽 면
        self.D, I, B = pass_(near & face & (k == 0), DMIN, DMAX); ok = I >= 0; ti = I[ok]; w1, w2 = B[ok][:, 0:1], B[ok][:, 1:2]; mix = lambda A: A[T[ti, 0]]*(1-w1-w2)+A[T[ti, 1]]*w1+A[T[ti, 2]]*w2
        self.C = np.zeros((H, W), np.uint8); self.rgb = np.zeros((H, W, 3), np.float32); cls = np.ones(len(ti), np.uint8); rgb = np.zeros((len(ti), 3)); uv = mix(mesh["uv"].astype(float)); tint = mix(mesh["c"].astype(float))/255; mt = mesh["m"][ti]
        for q in np.unique(mt):
            s = mt == q; col, ro, gl, metal = sample(dump, q, uv[s], tint[s]); rgb[s] = col; cls[s] = np.where(gl, 2, np.where(metal, 3, 1))
        flat = nd[ti] > .985; cls = np.where((cls == 1) & ~flat, 4, cls); self.C[ok] = cls; self.rgb[ok] = rgb; self.rgb = self.rgb[2::4, 2::4].copy()  # 1 벽 2 유리 3 매끈한 틀 4 비스듬한 면
        # 앞에 놓인 다른 물건(난간, 간판, 게시판): 벽 앞 1.5m
        F, _, _ = pass_(near & (k == 1), DMIN, DMAX+.9); self.D = self.D.astype(np.float32); self.occ = (F > self.D+.03) & (F < self.D+1.6)
        self.gap = np.full((H, W), 9., np.float32); far = (tu.max(1) > 0) & (tu.min(1) < L) & (td.max(1) > DMIN) & (td.min(1) < 6) & (tv.max(1) > y0) & (np.abs(nd) > .2) & (k < 2); _gap(UU, VV, D, T[np.nonzero(far)[0]], W, H, self.D, self.gap)
        for q in np.array(b.get("kit") or [], float).reshape(-1, 4, 3)/100:  # 다른 부품 묶음이 놓은 것의 상자
            c = np.array([q[0]+i*q[1]+j*q[2]+k_*q[3] for i in (0, 1) for j in (0, 1) for k_ in (0, 1)]); x, z = c[:, 0]-self.o[0], c[:, 2]-self.o[1]; u = x*t[0]+z*t[1]; d = x*n[0]+z*n[1]; r = self.rect(u.min(), u.max(), c[:, 1].min()-y0, c[:, 1].max()-y0)
            if u.max() > 0 and u.min() < L and self.D[r].size: at = float(np.median(self.D[r])); self.occ[r] |= at-.1 < d.max() and d.min() < at+1.1
        self.front = self.occ.copy()  # 처음부터 있던 물건(내가 놓은 것과 구별)
        self._floor(mesh, U, D, k, near)
        self._windows()

    def v(self, y): return y-self.y0

    def _floor(self, mesh, U, D, k, near):
        """벽 앞 바닥 높이 F2[거리칸, u칸](세계 y). 계단, 데크, 포장까지. 칸은 0.1m"""
        P, T, N = mesh["P"], mesh["T"], mesh["n"]; R = .1; W = self.gw = int(math.ceil(self.L/R)); H = 45; g0 = mesh["g0"]; G = mesh["H"]; u = (np.arange(W)+.5)*R; d = (np.arange(H)+.5)*R+.0
        x = self.o[0]+self.t[0]*u[None]+self.n[0]*d[:, None]; z = self.o[1]+self.t[1]*u[None]+self.n[1]*d[:, None]; gx = np.clip(x-g0[0], 0, G.shape[1]-1.001); gz = np.clip(z-g0[1], 0, G.shape[0]-1.001); i, j = gx.astype(int), gz.astype(int); fx, fz = gx-i, gz-j
        S = G[:, :, 0]; base = S[j, i]*(1-fx)*(1-fz)+S[j, i+1]*fx*(1-fz)+S[j+1, i]*(1-fx)*fz+S[j+1, i+1]*fx*fz; self.base = base
        up = (N[T][:, :, 1].mean(1) > .6) & near & ((k == 0) | (k == 3)); idx = np.nonzero(up)[0]; Y = P[:, 1]; ref = base.mean(); Z = np.full((H, W), -1e9); I = np.full((H, W), -1, np.int64); B = np.zeros((H, W, 2))
        # 바닥에서 0.9m 위까지의 윗면만 밟는 면으로 본다
        lim = Y[T[idx]].max(1) < base.max()+.9; _raster(U/R, D/R, Y, T[idx][lim], W, H, base.min()-1, base.max()+.9, Z, I, B); bad = Z > base+.9; Z = np.where(bad, base, Z); self.fl = np.maximum(Z, base); self.fR = R; self.step = self.fl-base

    def floor(self, u0, u1, d0=0, d1=.6):
        """구간의 바닥 높이 최저, 최고(세계 y)"""
        a, b = max(0, int(u0/self.fR)), min(self.gw, int(math.ceil(u1/self.fR))); c, e = int(d0/self.fR), max(int(d0/self.fR)+1, int(math.ceil(d1/self.fR))); q = self.fl[c:e, a:b]
        return (float(q.min()), float(q.max())) if q.size else (1e9, -1e9)

    def _windows(self):
        """유리 덩어리를 네모 창으로"""
        g = (self.C == 2) | (self.C == 3); g = ndi.binary_closing(g, np.ones((3, 3))); lab, n = ndi.label(g)  # 틀 안쪽(그려 둔 블라인드, 벽 앞을 지나는 살)은 창으로 채운다. 큰 구멍은 벽이다
        for k, s in enumerate(ndi.find_objects(lab)):
            if (s[0].stop-s[0].start)*RES < 3.6: m = lab[s] == k+1; g[s] |= ndi.binary_fill_holes(m)
        self.glass = g; g = ndi.binary_opening(g, np.ones((5, 5))); lab, n = ndi.label(g); self.win = []
        for k, s in enumerate(ndi.find_objects(lab)):
            h, w = s[0].stop-s[0].start, s[1].stop-s[1].start
            if h*RES < .35 or w*RES < .35: continue
            m = lab[s] == k+1; fill = m.mean()
            z = self.D[s][m]; self.win.append(dict(u0=s[1].start*RES, u1=s[1].stop*RES, v0=s[0].start*RES, v1=s[0].stop*RES, fill=float(fill), d=float(np.median(z))))

    def rect(self, u0, u1, v0, v1):
        return slice(max(0, int(round(v0/RES))), min(self.H, int(round(v1/RES)))), slice(max(0, int(round(u0/RES))), min(self.W, int(round(u1/RES))))

    def blank(self, u0, u1, v0, v1, tol=.02, share=.985, occ=True, need=.22):
        """빈 벽이면 벽 깊이, 아니면 None. 유리, 튀어나온 것, 이미 놓은 것과 겹치지 않아야 한다"""
        if u0 < -.001 or u1 > self.L+.001 or v0 < 0 or v1 > self.H*RES: return None
        s = self.rect(u0, u1, v0, v1); c = np.where(self.glass[s], 2, self.C[s])
        if c.size == 0 or (c == 1).mean() < share or (occ and self.occ[s].any()): return None
        if (self.gap[s] < need).mean() > .02: return None  # 바로 앞이 다른 벽이나 물건으로 막힘
        z = self.D[s][c == 1]; m = float(np.median(z))
        if (np.abs(z-m) < tol).mean() < share: return None
        return None if need < .5 and not self.even(s) else m

    def even(self, s):
        """납작하게 붙는 것(표지, 함, 루버)의 자리는 한 가지 면이어야 한다: 창 위 짙은 그늘 띠나 두 재질의 경계에 걸치지 않게"""
        q = self.rgb[s[0].start//4:max(s[0].start//4+1, (s[0].stop+3)//4), s[1].start//4:max(s[1].start//4+1, (s[1].stop+3)//4)].reshape(-1, 3) @ np.array([.213, .715, .072], np.float32)
        if q.size < 4: return True
        m = float(np.median(q)); return ((q < m*.30) | (q > m*3.5+.05)).mean() < .10

    def tone(self, s):
        """구간의 평균 색(선형). 색은 4화소마다 있다"""
        q = self.rgb[s[0].start//4:max(s[0].start//4+1, s[0].stop//4), s[1].start//4:max(s[1].start//4+1, s[1].stop//4)]; return q.reshape(-1, 3).mean(0) if q.size else np.zeros(3)

    def mark(self, u0, u1, v0, v1): self.occ[self.rect(u0, u1, v0, v1)] = True

    def world(self, u, v, d): return self.o[0]+self.t[0]*u+self.n[0]*d, self.y0+v, self.o[1]+self.t[1]*u+self.n[1]*d

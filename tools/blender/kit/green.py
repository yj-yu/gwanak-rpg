"""관악 부품 상자: 잎 있는 것(묶음 green). 관목, 생울타리, 풀, 고사리, 덩굴, 화단 꽃.
실행: python -B tools/blender/kit/green.py [부품id ...] [--atlas] [--nopreview]
  --atlas  잎 그림(kit/green-atlas.webp)을 다시 굽는다. 원본 사진(CC0)이 필요하다: Poly Haven 식물은 $KIT_SRC/ph/<이름>/maps, ambientCG 잎은 $KIT_SRC/acgset/<이름> 에 색과 알파(기본 /tmp/kit).
잎 그림은 진짜 잎 사진을 한 장씩 떼어 진짜 크기로 겹쳐 만든 잔가지와 잎 뭉치다. 칸마다 평균 밝기를 회색(선형 0.4)으로 맞춰 두고 색은 정점과 자리(c)가 정한다.
그래서 같은 모양이 계절마다 다른 색이 된다: 잎 색 = 그림 x 정점색 x 자리 색. 자리 색은 kit-nature.js 의 leaf(색) 으로 구한다."""
import glob, json, math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "../../..")); SRC = os.environ.get("KIT_SRC", "/tmp/kit"); AT = 1024; GREY = .40; PALE = .62  # 칸의 평균 밝기(선형). 꽃과 이삭은 밝은 색이 나와야 해서 PALE
GOLD = 2.39996

# 칸: 이름 → (가로 화소, 세로 화소, 실제 가로 m, 되풀이 무늬인지). 실제 세로는 같은 비율
CELLS = {"mass_s": (256, 256, .333, 1), "mass_m": (256, 256, .5, 1), "ivy": (256, 256, .7, 0),
         "tuft_m": (192, 192, .34, 0), "sprig_m": (192, 192, .28, 0), "bloom": (192, 192, .25, 0), "twig": (192, 192, .44, 0), "sasa": (192, 192, .42, 0),
         "tall": (192, 192, .50, 0), "kudzu": (192, 192, .60, 0), "litter": (192, 192, .50, 0), "needle": (160, 160, .24, 0), "spray_m": (192, 192, .30, 0),
         "silver": (128, 256, .70, 0), "fern": (128, 256, .20, 0), "liriope": (128, 192, .32, 0), "plume": (128, 192, .34, 0),
         "weed": (160, 160, .32, 0), "clover": (160, 160, .24, 0),
         "tuft_s": (128, 128, .18, 0), "sprig_s": (128, 128, .13, 0), "rosette": (128, 128, .26, 0), "petal": (128, 128, .17, 0), "mum": (128, 128, .15, 0),
         "turf_a": (256, 80, .42, 0), "turf_b": (256, 80, .42, 0), "dhead": (56, 56, .05, 0), "dpuff": (56, 56, .05, 0)}
PAD = 5
BRIGHT = {"bloom", "petal", "mum", "plume", "dhead", "dpuff"}
ORDER = "mum tuft_s ivy fern litter turf_b twig petal sprig_s mass_m spray_m dpuff kudzu tall mass_s tuft_m rosette plume silver sasa turf_a weed dhead clover bloom sprig_m liriope needle".split()  # 이 차례로 채우면 1024 안에 들어간다


def layout():
    """칸 자리: 가장 낮고 왼쪽인 빈자리부터(지평선 채우기). 이웃한 같은 높이는 합치지 않는다(ORDER 를 찾을 때와 같은 셈)"""
    sky = [(0, 0, AT)]; out = {}  # (x, y, 폭)
    for k in ORDER:
        w, h = CELLS[k][:2]; W, H = w+PAD*2, h+PAD*2; best = None
        for i, (x, _, _) in enumerate(sky):
            if x+W > AT: continue
            y = 0; q = x; j = i
            while q < x+W: y = max(y, sky[j][1]); q = sky[j][0]+sky[j][2]; j += 1
            if best is None or (y, x) < best[:2]: best = (y, x)
        if best is None or best[0]+H > AT: raise SystemExit(f"잎 그림에 {k} 칸이 들어갈 자리가 없다")
        y, x = best; out[k] = (x+PAD, y+PAD, w, h); new = []
        for a, b, c in sky:
            if a+c <= x or a >= x+W: new.append((a, b, c)); continue
            if a < x: new.append((a, b, x-a))
            if a+c > x+W: new.append((x+W, b, a+c-x-W))
        new.append((x, y+H, W)); sky = sorted(new)
    return out


CELL = layout()
lin = lambda c: np.where(np.asarray(c, float) <= .04045, np.asarray(c, float)/12.92, ((np.asarray(c, float)+.055)/1.055)**2.4)
s2 = lambda c: np.where(np.asarray(c, float) <= .0031308, np.asarray(c, float)*12.92, 1.055*np.clip(c, 0, None)**(1/2.4)-.055)


# ───────── 1) 잎 그림 ─────────
def paint_atlas(out):
    import cv2
    from scipy import ndimage as nd
    from PIL import Image
    SS = 3

    def load(name):
        p = f"{SRC}/ph/{name}/maps"; q = f"{SRC}/acgset/{name}"
        c = (glob.glob(p+"/diffuse.*")+glob.glob(q+"/*Color*"))[0]; a = (glob.glob(p+"/alpha.*")+glob.glob(p+"/opacity.*")+glob.glob(q+"/*Opacity*"))[0]
        C = np.asarray(Image.open(c).convert("RGB")).astype(np.float32)/255; A = np.asarray(Image.open(a)).astype(np.float32); A = A if A.ndim == 2 else A[..., 0]; A = A/(65535 if A.max() > 255 else 255)
        return lin(C).astype(np.float32), A if A.shape == C.shape[:2] else cv2.resize(A, (C.shape[1], C.shape[0]))

    def leaves(name, pick, turn=0, mn=900, flat=.5, pca=False, flip=()):
        """사진 한 장에서 잎 덩이를 떼어 위가 끝인 그림(미리 곱한 알파, 선형)으로. flat: 잎끼리 다른 평균색을 얼마나 고르게 맞출지.
        turn: 사진 전체를 돌리는 각(90 단위), pca: 긴 축을 세운다, flip: 위아래를 뒤집을 번호"""
        C, A = load(name); L, n = nd.label(nd.binary_opening(A > .5, iterations=2)); P = []
        for i, s in enumerate(nd.find_objects(L)):
            if (L[s] == i+1).sum() < mn: continue
            y0, y1, x0, x1 = max(0, s[0].start-4), s[0].stop+4, max(0, s[1].start-4), s[1].stop+4; only = nd.binary_dilation(L[y0:y1, x0:x1] == i+1, iterations=3); P.append((y0, x0, np.dstack([C[y0:y1, x0:x1], A[y0:y1, x0:x1]*only])))
        P.sort(key=lambda t: (t[0]//160, t[1])); out = []
        for i in pick:
            q = np.rot90(P[i][2], turn//90).copy()
            if pca:
                ys, xs = np.nonzero(q[..., 3] > .5); m = np.array([xs.mean(), ys.mean()]); v = np.linalg.eigh(np.cov(np.stack([xs, ys])))[1][:, 1]; z = int(np.hypot(*q.shape[:2]))+6; M = cv2.getRotationMatrix2D((float(m[0]), float(m[1])), math.degrees(math.atan2(v[1], v[0]))+90, 1); M[:, 2] += z/2-m
                q = cv2.warpAffine(np.dstack([q[..., :3]*q[..., 3:], q[..., 3]]), M, (z, z), flags=cv2.INTER_LINEAR); ys, xs = np.nonzero(q[..., 3] > .3); q = q[ys.min():ys.max()+1, xs.min():xs.max()+1]; q[..., :3] /= np.maximum(q[..., 3:], 1e-3)
            if i in flip: q = q[::-1, ::-1].copy()
            w = q[..., 3:]; m = np.median(q[..., :3][q[..., 3] > .6], 0); r = q[..., :3]/np.maximum(m, 2e-3); g = np.maximum(r @ np.array([.3, .6, .1], np.float32), 1e-4)[..., None]; r = np.where(g > 1.25, 1.25+(g-1.25)*.4, g)*np.clip(r/g, .05, 4)**.5  # 잎 안의 색 차이(잎맥, 얼룩)는 절반만
            q[..., :3] = r*(GREY*flat+GREY*m/m.mean()*(1-flat)); q[..., :3] *= w; out.append(np.ascontiguousarray(q.astype(np.float32)))
        return out

    class Canvas:
        """그림 한 칸. 좌표는 m, 원점은 아래 가운데, 위가 +y. 되풀이 칸은 가장자리를 넘은 것이 반대쪽으로 이어진다"""
        def __init__(s, name):
            s.name = name; s.w, s.h, s.mw, s.wrap = CELLS[name]; s.k = s.w*SS/s.mw; s.W, s.H = s.w*SS, s.h*SS; s.a = np.zeros((s.H, s.W, 4), np.float32)
            if s.wrap: s.a[...] = (GREY*.22,)*3+(1,)
        def put(s, q, x, y, size, ang=0, shade=1., squash=1., tint=(1, 1, 1), shadow=.45, pivot=0., fold=.10, soft=.004, width=1.):
            """q 잎 그림, (x, y) 붙는 점, size 길이 m, ang 위에서 시계 방향(라디안), pivot 0 밑동 .5 가운데, squash 길이 눌림(비스듬히 본 잎)"""
            h0, w0 = q.shape[:2]; g = size*s.k/h0
            if g < .5: q = cv2.resize(q, (max(2, int(w0*g*1.6)), max(2, int(h0*g*1.6))), interpolation=cv2.INTER_AREA)
            h, w = q.shape[:2]; g = size*s.k/h; q = q*np.array([*(np.asarray(tint)*shade), 1], np.float32)
            if fold: q = q*np.dstack([np.repeat(1+fold*np.where(np.arange(w) < w/2, -1, 1)[None, :, None].astype(np.float32), h, 0)]*3+[np.ones((h, w, 1), np.float32)])
            c, n = math.cos(ang), math.sin(ang); X, Y = s.W/2+x*s.k, s.H-y*s.k; gx, gy = g*width*w/h*h/w, g*squash
            M = np.array([[c*gx, -n*gy, 0], [n*gx, c*gy, 0]], np.float64); px, py = w/2, h*(1-pivot); M[0, 2] = X-M[0, 0]*px-M[0, 1]*py; M[1, 2] = Y-M[1, 0]*px-M[1, 1]*py
            cs = np.array([[0, 0, 1], [w, 0, 1], [0, h, 1], [w, h, 1]]) @ M.T; pad = int(soft*s.k*3)+3; x0, y0 = np.floor(cs.min(0)).astype(int)-pad; x1, y1 = np.ceil(cs.max(0)).astype(int)+pad; M2 = M.copy(); M2[:, 2] -= (x0, y0)
            r = cv2.warpAffine(q, M2, (int(x1-x0), int(y1-y0)), flags=cv2.INTER_LINEAR if g < 1.5 else cv2.INTER_CUBIC); s.blend(r, x0, y0, shadow, soft)
        def blend(s, r, x0, y0, shadow=.45, soft=.004):
            r = np.clip(r, 0, 4); r[..., 3] = np.minimum(r[..., 3], 1); H, W = r.shape[:2]
            if shadow:
                e = max(1., soft*s.k); d = cv2.GaussianBlur(r[..., 3], (0, 0), e); sh = 1-shadow*d
            for oy in ((-s.H, 0, s.H) if s.wrap else (0,)):
                for ox in ((-s.W, 0, s.W) if s.wrap else (0,)):
                    a, b = x0+ox, y0+oy; u0, v0, u1, v1 = max(0, a), max(0, b), min(s.W, a+W), min(s.H, b+H)
                    if u0 >= u1 or v0 >= v1: continue
                    t = s.a[v0:v1, u0:u1]; q = r[v0-b:v1-b, u0-a:u1-a]
                    if shadow: t[..., :3] *= sh[v0-b:v1-b, u0-a:u1-a, None]
                    t *= 1-q[..., 3:]; t += q
        def blade(s, P, w0, w1=0, col=1., rib=.0, tint=(1, 1, 1), shadow=.3, tip=.25):
            """얇은 잎이나 줄기: 점 목록 P(m)를 따라 폭 w0(밑) → w1(끝). rib: 가운데 줄 밝기"""
            P = np.array(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); N = np.stack([T[:, 1], -T[:, 0]], 1); t = np.linspace(0, 1, n); W = (w0+(w1-w0)*t)*np.minimum(1, (1.0001-t)/tip)**.7 if tip else w0+(w1-w0)*t
            W = np.maximum(W, .9/s.k*SS*.9)/2; px = lambda q: np.stack([s.W/2+q[:, 0]*s.k, s.H-q[:, 1]*s.k], 1); L, R, M = px(P-N*W[:, None]), px(P+N*W[:, None]), px(P); A = np.concatenate([L, R]); m = 6; x0, y0 = np.floor(A.min(0)).astype(int)-m; x1, y1 = np.ceil(A.max(0)).astype(int)+m
            if x1-x0 < 2 or y1-y0 < 2 or x1-x0 > 4000: return
            im = np.zeros((y1-y0, x1-x0, 4), np.float32); o = np.array([x0, y0]); f = lambda q: np.round((q-o)*16).astype(np.int32)
            for i in range(n-1):
                k = col*(.72+.28*t[i]) if not callable(col) else col(t[i])
                for a, b, g in ((L, M, .88), (M, R, 1.08)): cv2.fillConvexPoly(im, f(np.array([a[i], a[i+1], b[i+1], b[i]])), [float(k*g*GREY*z) for z in tint]+[1.], cv2.LINE_AA, 4)
            if rib: cv2.polylines(im, [f(M[:max(2, int(n*.85))])], False, [float(GREY*(1+rib)*col*z) if not callable(col) else float(GREY*(1+rib)*z) for z in tint]+[1.], 1, cv2.LINE_AA, 4)
            im[..., 3] = np.clip(im[..., 3], 0, 1); s.blend(im, x0, y0, shadow, .003)
        def dot(s, x, y, r, col=1., tint=(1, 1, 1), a=1., soft=.35):
            """둥근 점(꽃 목구멍, 꽃밥)"""
            m = int(r*s.k*1.6)+3; X, Y = s.W/2+x*s.k, s.H-y*s.k; x0, y0 = int(X)-m, int(Y)-m; g = np.hypot(np.arange(2*m)[None]-(X-x0), np.arange(2*m)[:, None]-(Y-y0))/(r*s.k); al = np.clip((1-g)/soft, 0, 1).astype(np.float32)*a
            s.blend(np.dstack([al*GREY*col*z for z in tint]+[al]).astype(np.float32), x0, y0, 0)
        def done(s, grow=0., contrast=1., even=0.):
            """줄여서 (색 선형, 알파)로. grow 는 가는 것이 멀리서 사라지지 않게 알파를 불리는 정도, even 은 얼룩을 고르게"""
            a = s.a.reshape(s.h, SS, s.w, SS, 4).mean((1, 3)); al = a[..., 3]; c = a[..., :3]/np.maximum(al[..., None], 1e-4); m = al > .02
            if even:
                f = lambda x: cv2.GaussianBlur(np.tile(x, (3, 3, 1)) if s.wrap else x, (0, 0), s.w*.11); q = f(c*al[..., None])/np.maximum(f(np.repeat(al[..., None], 3, 2)), 1e-3); q = q[s.h:2*s.h, s.w:2*s.w] if s.wrap else q; c = c*(1+(q.mean((0, 1))/np.maximum(q, 1e-3)-1)*even)
            w = al*(al > .3); mean = (c*w[..., None]).sum((0, 1))/max(w.sum(), 1e-6); g = PALE if s.name in BRIGHT else GREY; c = c/mean
            if contrast != 1: L = c.mean(2, keepdims=True); c = c*np.maximum(L, 1e-3)**(contrast-1)
            c = np.where(c > 1, 1+(c-1)*min(1, (1/g-1)/max(1e-3, float(np.percentile(c[w > 0], 99.5))-1)), c)*g  # 밝은 쪽은 1 을 넘지 않게 눌러 담는다
            c = np.clip(c+(c-cv2.GaussianBlur(c, (0, 0), 1.0))*.35, 0, 1)
            if grow: al = np.clip(al*(1+grow), 0, 1)
            if not s.wrap:  # 색을 투명한 곳까지 번지게(밉맵 테두리가 검어지지 않게)
                i = nd.distance_transform_edt(al < .35, return_indices=True, return_distances=False); c = c[i[0], i[1]]
            else: al = np.ones_like(al)
            return c, al

    R = random.Random(7); U = R.uniform; J = {}
    # ── 떼어 낸 잎 ──
    peri = leaves("periwinkle_plant", (3, 4, 6, 9, 16, 17, 18), pca=True, flat=1); oval = leaves("searsia_lucida", (1, 2, 3, 5, 6, 7, 8), pca=True, flat=1); thick = leaves("LeafSet022", (1, 2, 4, 5), flat=1); lance = leaves("shrub_04", (0, 2, 7, 8, 9), flat=1)
    flower = leaves("periwinkle_plant", (11, 15), flat=1); clv = leaves("shrub_sorrel_01", (0, 1, 4), flat=1); lob = leaves("LeafSet029", range(7), turn=90, flat=1); heart = leaves("shrub_03", (2, 4, 6, 10), flat=1); fan = leaves("LeafSet025", range(9), flat=1); ser = leaves("shrub_01", (2, 6, 12, 13), pca=True, flat=1)
    strap = leaves("Foliage006", (1, 2, 5, 6, 7), flat=1); head = leaves("Foliage002", (0, 1, 2, 3), flat=1); frond = leaves("fern_02", (0, 2, 3, 5, 6), mn=600, pca=True, flat=1); berm = leaves("grass_bermuda_01", (0, 1, 4, 5, 6, 7, 11, 12, 13, 14), flat=1)
    dleaf = leaves("dandelion_01", (4, 5, 13), pca=True, flat=1); dhead = leaves("dandelion_01", (2, 3), flat=.3); dry = leaves("LeafSet030", range(16), mn=300, flat=.72)+leaves("LeafSet011", range(6), flat=.72)
    if os.environ.get("KIT_DEBUG"):
        S = 110; rows = []
        for q in (peri, oval, thick, lance, flower, clv, lob, heart, fan, ser, strap, head, frond, berm, dleaf, dhead, dry[:16]):
            r = np.full((S, S*17, 3), .15, np.float32)
            for i, t in enumerate(q[:17]): g = S/max(t.shape[:2]); t = cv2.resize(t, (max(1, int(t.shape[1]*g)), max(1, int(t.shape[0]*g))), interpolation=cv2.INTER_AREA); h, w = t.shape[:2]; r[:h, i*S:i*S+w] = r[:h, i*S:i*S+w]*(1-t[..., 3:])+t[..., :3]
            rows.append(r)
        Image.fromarray((s2(np.clip(np.concatenate(rows), 0, 1))*255).astype(np.uint8)).save(os.environ["KIT_DEBUG"], quality=88)

    def scatter(n, w, h, r, wrap=True, seed=1):
        """고르게 흩은 점(최소 거리)"""
        q = random.Random(seed); P = []; k = 0
        while len(P) < n and k < n*400:
            k += 1; x, y = q.uniform(-w/2, w/2), q.uniform(0, h)
            if all(((min(abs(x-a), w-abs(x-a)) if wrap else x-a)**2+(min(abs(y-b), h-abs(y-b)) if wrap else y-b)**2) > r*r for a, b in P): P.append((x, y))
        return P
    def box_tip(c, x, y, L, sh, a=None):
        """회양목 새순을 위에서 본 꼴: 마주난 잎이 십자로 포개진다"""
        a = U(0, 6.28) if a is None else a
        for j, (z, q, k) in enumerate(((1, .95, .66), (.96, .85, .82), (.78, .72, .95), (.5, .62, 1.12))):
            for e in (0, math.pi): g = a+j*1.571+e+U(-.2, .2); c.put(R.choice(peri+oval), x+math.sin(g)*L*.10, y+math.cos(g)*L*.10, L*z*U(.88, 1.1), g, sh*k*U(.86, 1.14), q, (1+U(-.06, .06), 1, 1+U(-.1, .06)), shadow=.5, soft=.0022, width=1.15)
    def whorl(c, x, y, L, sh, n=6, src=None, wide=1.):
        """가지 끝에 모여 난 잎(철쭉, 사철나무)"""
        a = U(0, 6.28)
        for j in range(n+3):
            top = j >= n; g = a+j*(6.283/n if not top else 2.1)+U(-.22, .22); z = L*(U(.85, 1.1) if not top else U(.45, .62)); c.put(R.choice(src or peri+thick+lance), x+math.sin(g)*L*.08, y+math.cos(g)*L*.08, z, g, sh*(U(.70, .98) if not top else U(1.0, 1.2)), U(.72, 1) if not top else U(.6, .8), (1+U(-.07, .07), 1, 1+U(-.12, .06)), shadow=.5, soft=.004, width=wide)

    # ── 되풀이 잎 뭉치(속 덩어리에 입힌다) ──
    c = Canvas("mass_s")
    for i in range(700): c.put(R.choice(peri+oval), U(-.167, .167), U(0, .333), U(.019, .025), U(0, 6.28), U(.20, .40), U(.6, 1), shadow=.3, soft=.002, pivot=.5)
    P = scatter(250, .333, .333, .0165, seed=3); R.shuffle(P)
    for i, (x, y) in enumerate(P): box_tip(c, x, y, U(.0185, .0235), .46+.56*i/len(P))
    J["mass_s"] = c.done(even=.75)
    c = Canvas("mass_m")
    for i in range(420): c.put(R.choice(peri+thick+lance), U(-.25, .25), U(0, .5), U(.036, .05), U(0, 6.28), U(.18, .38), U(.6, 1), shadow=.3, soft=.004, pivot=.5)
    P = scatter(150, .5, .5, .032, seed=4); R.shuffle(P)
    for i, (x, y) in enumerate(P): whorl(c, x, y, U(.038, .048), .44+.58*i/len(P), R.choice((5, 6, 6, 7)))
    J["mass_m"] = c.done(even=.75)
    # ── 잎 덩이와 잔가지 ──
    def ragged(R0, r, sd, m=5):
        """가장자리가 들쭉날쭉한 원 안에 흩은 점. 가운데가 위로 오게 바깥부터"""
        c0 = R0*1.28; q = [(x, y-R0*1.3) for x, y in scatter(400, R0*2.6, R0*2.6, r, False, sd)]; f = random.Random(sd); a0, a1 = f.uniform(0, 6), f.uniform(0, 6)
        q = [(x, y, math.hypot(x, y)/(R0*(1+.13*math.sin(m*math.atan2(y, x)+a0)+.09*math.sin((m+3)*math.atan2(y, x)+a1)))) for x, y in q]; return sorted([p for p in q if p[2] < 1], key=lambda p: -p[2]+U(-.45, .45))
    c = Canvas("tuft_s"); P = ragged(.069, .0140, 5)
    for i in range(3):
        for x, y, d in P: c.put(R.choice(peri+oval), x+U(-.006, .006), y+.09+U(-.006, .006), .022, U(0, 6.28), .24+.05*i, pivot=.5, shadow=.25, soft=.002)
    for i, (x, y, d) in enumerate(P): box_tip(c, x, y+.09, U(.0185, .0235), (.62+.40*i/len(P))*(1-.22*d*d))
    J["tuft_s"] = c.done()
    c = Canvas("sprig_s")
    def box_twig(x, y, a, L, lean, sh, l0=.019):
        n = max(3, int(L/.0085)); P = [(x+math.sin(a+lean*t/n)*L*t/n, y+math.cos(a+lean*t/n)*L*t/n) for t in range(n+1)]; c.blade(P, .0022, .0012, .7*sh, tint=(1.1, 1, .8), tip=0)
        for t, (px, py) in enumerate(P[1:], 1):
            g = a+lean*t/n; z = l0*(1-.42*(t/n)**3)
            for e in (-1, 1): c.put(R.choice(peri+oval), px, py, z*U(.88, 1.1), g+e*(.95-.35*t/n)+U(-.15, .15), sh*(.62+.42*t/n)*U(.86, 1.12), U(.75, 1), (1+U(-.06, .06), 1, 1+U(-.1, .06)), shadow=.4, soft=.002, width=1.12)
        c.put(R.choice(peri), px, py, l0*.6, g, sh*1.12, .8, shadow=.3, soft=.002)
    for x, y, a, L in ((.0, .028, -.75, .062), (.0, .034, .8, .058), (-.004, .050, -.42, .058), (.004, .056, .48, .054), (0, .002, .03, .112)): box_twig(x, y, a, L, U(-.25, .25), U(.82, 1.05))
    J["sprig_s"] = c.done(grow=.1)
    c = Canvas("tuft_m"); P = ragged(.128, .0285, 6)
    for i in range(3):
        for x, y, d in P: c.put(R.choice(peri+thick+lance), x+U(-.012, .012), y+.17+U(-.012, .012), .044, U(0, 6.28), .22+.05*i, pivot=.5, shadow=.25)
    for i, (x, y, d) in enumerate(P): whorl(c, x, y+.17, U(.038, .048), (.60+.42*i/len(P))*(1-.22*d*d), R.choice((5, 6, 7)))
    J["tuft_m"] = c.done()
    # 절로 자란 가지 끝: 잎 모임이 띄엄띄엄 보이는 성긴 덩이
    c = Canvas("spray_m"); P = [(0, .15), (-.068, .128), (.066, .132), (-.040, .198), (.044, .202), (.004, .088), (-.062, .072), (.060, .076), (-.098, .178), (.100, .172), (0, .246), (-.108, .102), (.106, .104), (-.075, .238), (.080, .240), (.0, .042)]; R.shuffle(P)
    for x, y in P: c.blade([(x*.1, .145), (x*.6, .15+(y-.15)*.55), (x, y)], .0030, .0020, .34, tint=(1.15, 1, .85), tip=0, shadow=.1)
    for x, y in P: c.put(R.choice(peri+thick), x, y, .042, U(0, 6.28), .20, pivot=.5, shadow=.2)
    for i, (x, y) in enumerate(P): whorl(c, x+U(-.006, .006), y+U(-.006, .006), U(.036, .047), (.62+.44*i/len(P))*(1.04-.22*math.hypot(x, y-.15)/.12), R.choice((5, 6, 7)))
    J["spray_m"] = c.done()
    c = Canvas("sprig_m")
    def leafy(c, x, y, a, L, lean, sh, l0=.046, gap=.022, src=None, spread=.95, tipn=5):
        n = max(3, int(L/gap)); P = [(x+math.sin(a+lean*t/n)*L*t/n, y+math.cos(a+lean*t/n)*L*t/n) for t in range(n+1)]; c.blade(P, .0036, .0018, .62*sh, tint=(1.2, 1, .8), tip=0)
        for t, (px, py) in enumerate(P[1:-1], 1):
            g = a+lean*t/n; z = l0*(.82+.18*math.sin(t*1.9))
            for e in (-1, 1): c.put(R.choice(src or peri+thick+lance+oval), px, py, z*U(.85, 1.1), g+e*spread*U(.85, 1.1), sh*(.62+.34*t/n)*U(.85, 1.12), U(.72, 1), (1+U(-.07, .07), 1, 1+U(-.12, .06)), shadow=.42)
        for j in range(tipn): c.put(R.choice(src or peri+thick+lance), P[-1][0], P[-1][1], l0*U(.62, .95), g+(j-(tipn-1)/2)*.55+U(-.1, .1), sh*U(.92, 1.15), U(.75, 1), shadow=.42)
    for x, y, a, L in ((0, .03, -1.0, .105), (0, .036, 1.02, .10), (0, .07, -.78, .115), (0, .078, .82, .11), (0, .12, -.52, .095), (0, .128, .55, .09), (0, .0, .02, .225)): leafy(c, x, y, a, L, U(-.25, .25), U(.78, 1.05), gap=.019)
    J["sprig_m"] = c.done(grow=.08)
    # ── 철쭉 꽃송이: 다섯 갈래 깔때기, 윗잎 안쪽 반점, 길게 나온 수술 ──
    c = Canvas("bloom"); P = [p for p in scatter(26, .20, .20, .034, False, 12) if math.hypot(p[0], p[1]-.10) < .094+.012*math.sin(5*math.atan2(p[1]-.1, p[0]))]; R.shuffle(P)
    for i, (x, y) in enumerate(P):
        y += .025; z = U(.054, .064); a = U(-.7, .7); q = U(.70, .98); sh = .58+.48*i/len(P); c.put(flower[i % 2], x, y, z, a, sh, q, (1, .97, .99), pivot=.5, shadow=.55, soft=.006, fold=.05); c.dot(x, y, .0095, .50*sh, a=.8, soft=.8)
        for j in range(13): g = a+U(-.75, .75); d = U(.008, .018); c.dot(x+math.sin(g)*d, y+math.cos(g)*d*q, .0010, .34*sh, a=.8)
        for j in range(6): g = a+3.1+U(-.7, .7); c.blade([(x+math.sin(g)*d*z, y+math.cos(g)*d*z*q+.004*d) for d in (0, .25, .46)], .0011, .0011, 1.45*sh, shadow=.2, tip=0); c.dot(x+math.sin(g)*.48*z, y+math.cos(g)*.48*z*q, .0014, .4)
    J["bloom"] = c.done(contrast=.85)
    # ── 겨울 잔가지 ──
    c = Canvas("twig")
    def branch(x, y, a, L, w, d, sh):
        n = 5; P = [(x, y)]; g = a
        for i in range(n): g += U(-.13, .13)-(g*.05); P.append((P[-1][0]+math.sin(g)*L/n, P[-1][1]+math.cos(g)*L/n))
        c.blade(P, w, w*.62, sh*U(.85, 1.15), tint=(1.06, 1, .92), tip=0, shadow=.25)
        if d:
            for i in range(2, n+1):
                for e in ((-1, 1) if i == n else (R.choice((-1, 1)),) if R.random() < .62 else ()): branch(*P[i], g+e*U(.30, .78), L*U(.48, .72), w*.66, d-1, sh)
        else:
            for e in (0, .5)[:R.choice((0, 1, 1, 2))]: c.put(R.choice(lance), *P[-1], U(.008, .013), g+e, sh*U(.9, 1.3), shadow=.2, soft=.002)
    for a in (-.46, -.26, -.08, .10, .27, .45): branch(a*.03, .0, a, .145*U(.9, 1.1), .0056, 3, U(.75, 1.1))
    J["twig"] = c.done(grow=.15)
    # ── 조릿대 ──
    c = Canvas("sasa")
    for x in (-.05, .045, 0): c.blade([(x*.5, 0), (x*.8, .12), (x, .25)], .0045, .003, .9, tint=(1.05, 1, .75), tip=0)
    for i, (x, y, a, z) in enumerate(((-.05, .13, -1.75, .17), (.045, .12, 1.8, .17), (-.05, .17, -1.35, .19), (.045, .16, 1.3, .19), (0, .16, 2.3, .15), (0, .15, -2.4, .15), (-.05, .20, -.85, .19), (.045, .20, .8, .19), (0, .20, 1.45, .19), (0, .21, -1.5, .19), (-.05, .235, -.3, .17), (.045, .235, .35, .17), (0, .235, -.75, .18), (0, .24, .65, .18), (0, .25, -.05, .165))):
        c.put(strap[i % 5], x, y, z*U(.92, 1.06), a+U(-.1, .1), (.60+.46*i/14)*U(.92, 1.08), U(.85, 1), (1, 1, 1+U(-.1, .05)), shadow=.5, soft=.006, width=2.0, fold=.16)
    J["sasa"] = c.done()

    def arch(x, a, L, bend, n=7):
        """밑에서 솟아 a 쪽으로 휘는 풀잎 길"""
        P = [(x, 0.)]; g = a*.35
        for i in range(n): g += a*.65*bend*(i+1)/n*.55; P.append((P[-1][0]+math.sin(g)*L/n, max(.001, P[-1][1]+math.cos(g)*L/n)))
        return P
    c = Canvas("tall")
    for i in range(120): k = i/119; a = U(-1, 1); c.blade(arch(a*.035+U(-.012, .012), a*.62, U(.24, .47)*(1.05-.3*abs(a)), U(.6, 2.0)), U(.0034, .0052), .0016, .34+.80*k*U(.8, 1.1), .15, (1+U(-.08, .14), 1, 1+U(-.2, .05)), shadow=.22)
    for i in range(9): a = (i/8-.5)*1.5+U(-.1, .1); P = arch(a*.03, a*.55, U(.34, .42), U(.5, 1.1)); c.blade(P, .0022, .0016, 1.1, tint=(1.1, 1, .8), tip=0, shadow=.15); d = math.atan2(P[-1][0]-P[-2][0], P[-1][1]-P[-2][1]); c.put(head[i % 4], *P[-2], U(.10, .13), d+U(-.1, .1), U(1.15, 1.5), shadow=.2, soft=.002, width=1.5)
    J["tall"] = c.done(grow=.35)
    # ── 칡: 세 장씩 달린 넓은 잎 ──
    c = Canvas("kudzu")
    P = [(x, y+.13) for x, y in scatter(17, .36, .34, .072, False, 6)]
    for i, (x, y) in enumerate(P):
        a = math.atan2(x, y-.30)+U(-.9, .9); sh = .52+.52*i/len(P); z = U(.100, .128)
        for e in (-1.25, 1.25, 0): c.put(R.choice(heart), x+math.sin(a)*(.0 if e else .02), y+math.cos(a)*(.0 if e else .02), z*(1.05 if not e else .95), a+e+U(-.1, .1), sh*U(.86, 1.1), U(.75, 1), (1+U(-.06, .06), 1, 1), shadow=.5, soft=.010, fold=.14)
    J["kudzu"] = c.done()
    # ── 낙엽 ──
    c = Canvas("litter")
    for i in range(170):  # 가운데는 겹겹이, 가장자리는 한 장씩 흩어지게
        k = i/169; a = U(0, 6.28); d = U(.62, 1.18) if i % 4 == 0 else math.sqrt(R.random())*(.74+.16*math.sin(a*3+1)); x, y = math.cos(a)*d*.182, .25+math.sin(a)*d*.182
        c.put(R.choice(dry), x, y, U(.055, .090), U(0, 6.28), (.30+.80*k)*U(.8, 1.15), U(.5, 1), pivot=.5, shadow=.45, soft=.007, fold=.16)
    J["litter"] = c.done()
    # ── 주목: 두 줄로 늘어선 바늘잎 ──
    c = Canvas("needle")
    def spray(x, y, a, L, lean, sh, z=.021):
        n = int(L/.0036); P = [(x+math.sin(a+lean*t/n)*L*t/n, y+math.cos(a+lean*t/n)*L*t/n) for t in range(n+1)]; c.blade(P[::4]+[P[-1]], .0026, .0016, .8*sh, tint=(1.05, 1, .8), tip=0)
        for t in range(1, n):
            px, py = P[t]; g = a+lean*t/n; e = 1 if t % 2 else -1; q = z*(1-.55*(t/n)**4)*U(.85, 1.05); b = g+e*U(1.0, 1.25)*(1-.35*t/n); c.blade([(px, py), (px+math.sin(b)*q*.55, py+math.cos(b)*q*.55), (px+math.sin(b-e*.15)*q, py+math.cos(b-e*.15)*q)], .0027, .0014, sh*(.58+.52*t/n)*U(.75, 1.25), 0, (1+U(-.05, .08), 1, 1), shadow=.25, tip=.3)
    for x, y, a, L in ((0, .02, -1.12, .10), (0, .024, 1.1, .10), (0, .045, -.86, .115), (0, .05, .84, .115), (0, .08, -.62, .11), (0, .085, .60, .11), (0, .12, -.42, .09), (0, .125, .40, .09), (0, .0, 0, .22)): spray(x, y, a, L, U(-.25, .25), U(.72, 1.05))
    J["needle"] = c.done(grow=.05)
    # ── 억새 잎, 이삭 ──
    c = Canvas("silver")
    for i in range(90): k = i/89; a = U(-1, 1); c.blade(arch(a*.05+U(-.02, .02), a*.42, U(.75, 1.36)*(1.03-.25*abs(a)), U(.5, 2.6), 10), U(.011, .017), .004, .32+.80*k*U(.8, 1.1), .55, (1+U(-.06, .1), 1, 1+U(-.15, .05)), shadow=.22)
    J["silver"] = c.done(grow=.25)
    c = Canvas("plume")
    for sx, top, le in ((-.045, .235, -1), (.05, .27, 1), (0, .20, 1)):
        c.blade([(sx*.4, 0), (sx*.8, top*.6), (sx, top)], .0075, .006, .72, tint=(1, .98, .8), tip=0)
        for i in range(17):
            y0 = top+i*.0046; a = le*(.12+.034*i*(1 if i % 2 else -.55))+U(-.08, .08); L = U(.15, .205); P = [(sx+math.sin(a*.6)*0, y0)]; g = a
            for t in range(7): g += le*.075; P.append((P[-1][0]+math.sin(g)*L/7, P[-1][1]+math.cos(g)*L/7))
            sh = U(.8, 1.2); c.blade(P, .0055, .0035, sh, shadow=.3, tip=.2)
            for t in range(70): q = U(.05, 1)*6.99; k = int(q); f = q-k; x, y = P[k][0]*(1-f)+P[k+1][0]*f, P[k][1]*(1-f)+P[k+1][1]*f; b = g+U(-1.2, 1.2); l = U(.006, .012); c.blade([(x, y), (x+math.sin(b)*l, y+math.cos(b)*l)], .0016, .0016, sh*U(.9, 1.5), shadow=.05, tip=0)
    J["plume"] = c.done(grow=.3)
    # ── 맥문동 ──
    c = Canvas("liriope")
    for i in range(64): k = i/63; a = U(-1, 1); c.blade(arch(a*.022, a*.60, U(.24, .42)*(1.02-.18*abs(a)), U(.9, 2.6), 9), U(.0075, .0100), .003, .30+.80*k*U(.85, 1.1), .10, (1+U(-.06, .06), 1, 1+U(-.1, .08)), shadow=.28)
    J["liriope"] = c.done(grow=.1)
    # ── 고사리(관중): 두 번 갈라진 잎 ──
    c = Canvas("fern"); c.blade([(0, 0), (.002, .21), (0, .388)], .0048, .0016, .75, tint=(1.25, 1, .7), tip=0, shadow=0)
    for i in range(25):  # 깃조각 사이가 멀리서도 메워지지 않게 틈을 둔다
        t = i/24; y = .052+.328*t; z = .084*math.sin(math.pi*(.13+.85*t))**.8+.005; sh = .70+.32*t
        for e in (-1, 1): c.put(frond[(i*2+(e > 0)) % 5], .002*math.sin(t*3), y+.003*e, z*U(.95, 1.05), e*(1.36-.62*t)+U(-.05, .05), sh*U(.88, 1.1), 1, (1+U(-.05, .05), 1, 1), shadow=.35, soft=.0028, width=.92)
    J["fern"] = c.done(grow=.06)
    # ── 넓은잎 잡초, 토끼풀, 민들레 ──
    c = Canvas("weed")
    for i, (a, L) in enumerate(((-.95, .19), (.98, .18), (-.55, .24), (.6, .23), (-.2, .265), (.24, .25), (0, .20))): leafy(c, a*.01, 0, a, L*.88, a*.3, .60+.07*i, .040, .036, ser if i % 3 else fan, 1.05, 3)
    for i in range(14): x = U(-.11, .11); c.put(R.choice(fan), x, U(.012, .05), U(.030, .044), U(-1, 1), U(.6, 1.0), U(.55, .9), pivot=.5, shadow=.4)
    J["weed"] = c.done()
    c = Canvas("clover")
    P = sorted(scatter(110, .22, .22, .0155, False, 8), key=lambda p: -math.hypot(p[0], p[1]-.11)); P = [p for p in P if math.hypot(p[0], p[1]-.11)*(1+.12*math.sin(5*math.atan2(p[1]-.11, p[0]))) < .097]
    for x, y in P: c.put(R.choice(clv), x, y+.01, .026, U(0, 6.28), .22, pivot=.5, shadow=.2, soft=.003)
    R.shuffle(P)
    for i, (x, y) in enumerate(P):
        a = U(0, 6.28); z = U(.0125, .0165); sh = .55+.5*i/len(P)
        for j in range(3):
            g = a+j*2.094; q = R.choice(oval); c.put(q, x, y+.01, z, g, sh*U(.88, 1.12), U(.85, 1), shadow=.4, soft=.003, width=1.75, fold=.12)
            for e in (-1, 1): c.blade([(x+math.sin(g+e*.42)*z*.62, y+.01+math.cos(g+e*.42)*z*.62), (x+math.sin(g)*z*.80, y+.01+math.cos(g)*z*.80)], .0017, .0017, 1.55*sh, shadow=0, tip=0)
    J["clover"] = c.done()
    c = Canvas("rosette")
    for i in range(15): a = i*GOLD+U(-.15, .15); c.put(dleaf[i % 3], math.sin(a)*.006, .13+math.cos(a)*.006, U(.085, .118)*(1 if i < 10 else .72), a, (.62+.42*i/14)*U(.9, 1.1), U(.8, 1), shadow=.45, soft=.006, width=1.1, fold=.14)
    J["rosette"] = c.done(grow=.1)
    # ── 화단 꽃: 넓은 다섯 잎 꽃(팬지, 페튜니아), 겹꽃(국화) ──
    c = Canvas("petal"); P = [(0, .085), (-.046, .066), (.047, .068), (-.030, .118), (.032, .121), (0, .034), (-.055, .108), (.057, .106)]; R.shuffle(P)
    for i, (x, y) in enumerate(P):
        z = U(.052, .062); a = U(0, 6.28); sh = .72+.36*i/len(P)
        for e in (0, .63): c.put(flower[i % 2], x, y, z, a+e, sh*(1 if e else .82), U(.82, 1), pivot=.5, shadow=.5 if not e else .15, soft=.005, fold=.03, width=1.05)
        c.dot(x, y, .0085, .30*sh, a=.9, soft=.7); c.dot(x, y, .0022, 1.5)
    J["petal"] = c.done(contrast=.8)
    c = Canvas("mum"); P = [(0, .075), (-.034, .058), (.035, .060), (-.022, .100), (.024, .102), (0, .034), (-.050, .088), (.051, .086), (-.03, .028), (.032, .03), (0, .125)]; R.shuffle(P); hd = leaves("dandelion_01", (2, 3), flat=1)
    for i, (x, y) in enumerate(P): c.put(hd[i % 2], x, y, U(.044, .054), U(0, 6.28), .66+.46*i/len(P), U(.8, 1), (1, 1, 1), pivot=.5, shadow=.55, soft=.005, fold=.03); c.dot(x, y, .006, .62, a=.7, soft=.8)
    J["mum"] = c.done(contrast=.85)
    # ── 잔디 ──
    for name, sd in (("turf_a", 21), ("turf_b", 22)):
        c = Canvas(name); R.seed(sd)
        for i in range(210): k = i/209; x = U(-.185, .185); e = 1-.55*(abs(x)/.185)**2.2; a = U(-.9, .9); P = arch(0, a, U(.045, .105)*e, U(.4, 1.8), 5); c.blade([(x+p[0], p[1]) for p in P], U(.0028, .0040), .0016, .32+.78*k*U(.8, 1.15), 0, (1+U(-.08, .16), 1, 1+U(-.2, .05)), shadow=.22)
        for i in range(10): x = U(-.16, .16); c.put(R.choice(berm), x, .0, U(.06, .10)*(1-.4*(abs(x)/.18)**2), U(-.35, .35), U(.85, 1.15), shadow=.25, soft=.003, width=1.1)
        J[name] = c.done(grow=.35)
    c = Canvas("dhead"); c.put(dhead[0], 0, .025, .047, 0, 1, 1, pivot=.5, shadow=0, fold=0); c.put(dhead[1], 0, .025, .034, .5, 1.12, 1, pivot=.5, shadow=.3, soft=.003, fold=0); J["dhead"] = c.done()
    c = Canvas("dpuff")
    for i in range(190): a = i*GOLD; d = .0225*math.sqrt((i+.5)/190); x, y = math.cos(a)*d, .025+math.sin(a)*d; c.blade([(x*.3, .025+(y-.025)*.3), (x, y)], .0008, .0008, .8, shadow=.05, tip=0); c.blade([(x-.0013, y), (x+.0013, y)], .0022, .0022, U(.9, 1.4), shadow=.12, tip=0)
    J["dpuff"] = c.done(grow=.4)
    c = Canvas("ivy")
    P = scatter(115, .64, .62, .047, False, 9); P = [(x, y+.03) for x, y in P if abs(x)+.03*math.sin(y*31)+.03*math.sin(y*13+1) < .265 and .045 < y+.03*math.sin(x*27) < .565]; P.sort(key=lambda p: p[1])  # 아래 잎부터 깔고 위 잎이 덮는다
    for x, y in P: c.put(R.choice(lob), x, y, .10, U(0, 6.28), .16, pivot=.5, shadow=.15, soft=.01)
    for i, (x, y) in enumerate(P): c.put(R.choice(lob), x, y+.02, U(.062, .115), math.pi+U(-.55, .55), U(.62, 1.12), U(.78, 1), (1+U(-.06, .06), 1, 1+U(-.1, .05)), shadow=.55, soft=.009, pivot=.12, fold=.10)
    J["ivy"] = c.done()

    im = np.zeros((AT, AT, 4), np.float32); info = {}
    for k, (x, y, w, h) in CELL.items():
        co, al = J[k]; wrap = CELLS[k][3]; q = np.dstack([co, al]); z = np.pad(q, ((PAD, PAD), (PAD, PAD), (0, 0)), mode="wrap" if wrap else "edge"); 
        if not wrap: z[:PAD, :, 3] = z[-PAD:, :, 3] = 0; z[:, :PAD, 3] = z[:, -PAD:, 3] = 0
        im[y-PAD:y+h+PAD, x-PAD:x+w+PAD] = z; info[k] = round(float((al > .5).mean()), 2)
    im[..., :3] = s2(np.clip(im[..., :3], 0, 1)); im = (np.clip(im, 0, 1)*255+.5).astype(np.uint8); os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.fromarray(im, "RGBA").save(out, "WEBP", quality=82, alpha_quality=90, method=6, exact=True); print(out, os.path.getsize(out)//1024, "KB, 덮인 정도", info)


if __name__ == "__main__" and "--atlas" in sys.argv: paint_atlas(os.path.join(os.environ.get("KIT_OUT", os.path.join(ROOT, "kit")), "green-atlas.webp")); sys.exit()

# ───────── 2) 모양 ─────────
from kitlib import *
V3 = Vector; UP = V3((0, 0, 1))


def uv4(cell, r=(0, 0, 1, 1), flip=False):
    x, y, w, h = CELL[cell]; e = .5; a = lambda u: (x+e+(w-2*e)*u)/AT; c = lambda v: 1-(y+h-e-(h-2*e)*v)/AT; u0, v0, u1, v1 = r
    if flip: u0, u1 = u1, u0
    return a(u0), c(v0), a(u1), c(v1)
def size(cell): w, h, mw, _ = CELLS[cell]; return mw, mw*h/w
def tone(k, warm=0.): return tuple(float(s2(min(1, k*z))) for z in (1+warm, 1, 1-warm*1.6))  # 정점색: 밝기 k(선형), warm 누르스름한 정도
def paint(target, cell=None): return tuple(float(x) for x in s2(np.clip(lin(srgb(target))/(PALE if cell in BRIGHT else GREY), 0, 1)))  # 고정 색 면: 평균색이 target 이 되는 정점색


def sheet_(b, P, uv, N, A, C, nu, nv, two=False, mat="leaf", color="@"):
    """(nu+1)x(nv+1) 점(가로 먼저)을 네모로 잇는다. uv(i, j) 는 네모 하나의 네 귀"""
    F = []; T = []; w = nu+1
    for j in range(nv):
        for i in range(nu): F.append((j*w+i, j*w+i+1, (j+1)*w+i+1, (j+1)*w+i)); T.append(uv(i, j))
    b.raw(P, F, mat, color, uv=T, normals=N, ao=A, colors=C)
    if two: b.raw(P, [f[::-1] for f in F], mat, color, uv=[t[::-1] for t in T], normals=N, ao=A, colors=C)


def card(b, cell, at, up, out, w=None, h=None, shade=.9, warm=0., n=None, ao=None, nsoft=.75, two=False, pivot=0., rows=1, bend=0., flip=False, r=(0, 0, 1, 1), mat="leaf", color="@", col=None, base=.72):
    """잎 카드 하나. at 밑동(pivot 0)이나 가운데(.5), up 자라는 쪽, out 보는 쪽(대충). n(p) 음영 법선, ao(p) 그늘. bend 는 끝이 out 반대쪽으로 처지는 각(라디안). base 는 밑동 밝기 비율"""
    W, H = size(cell); W *= r[2]-r[0]; H *= r[3]-r[1]; k = (h/H) if h else (w/W) if w else 1.; w = w or W*k; h = h or H*k
    u = V3(up).normalized(); f = V3(out)-u*V3(out).dot(u); f = f.normalized() if f.length > 1e-4 else u.orthogonal().normalized(); s = u.cross(f); p = V3(at)-u*h*pivot; P, N, A, C = [], [], [], []; d = u.copy(); g = f.copy()
    for j in range(rows+1):
        t = j/rows
        for e in (-.5, .5):
            q = p+s*w*e; P.append(q[:]); m = V3(n(q)) if n else g; N.append(((m*nsoft+g*(1-nsoft)).normalized())[:]); A.append(max(.06, min(1, ao(q) if ao else 1))); kk = shade*(base+(1-base)*t); C.append(tone(kk, warm) if col is None else tuple(float(s2(min(1, float(lin(x))*kk))) for x in col))
        if j < rows: a = -bend/rows; q = Quaternion(s, a); d = q @ d; g = q @ g; p = p+d*h/rows
    x0, y0, x1, y1 = uv4(cell, r, flip); sheet_(b, P, lambda i, j: [(x0, y0+(y1-y0)*j/rows), (x1, y0+(y1-y0)*j/rows), (x1, y0+(y1-y0)*(j+1)/rows), (x0, y0+(y1-y0)*(j+1)/rows)], N, A, C, 1, rows, two, mat, color if col is None else "#ffffff")


def nz(P, f, seed):
    q = random.Random(seed); o = 0
    for k in range(4): d = V3((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1))).normalized(); o += math.sin(P.dot(d)*f*(1+.6*k)+q.uniform(0, 6.28))*.7**k
    return o/2.2


class Blob:
    """다듬었거나 절로 자란 덤불의 겉면. 폭 W, 깊이 D, 높이 H, e 모난 정도(2 둥글다), lump 울퉁불퉁한 정도, mid 가장 넓은 높이"""
    def __init__(s, W, D, H, e=2.3, lump=.03, mid=.42, seed=1, cone=0.): s.R = V3((W/2, D/2, H*(1-mid))); s.H, s.e, s.lump, s.c, s.seed, s.cone = H, e, lump, V3((0, 0, H*mid)), seed, cone
    def at(s, d, k=1.):
        d = V3(d).normalized(); g = 1/(sum((abs(d[i])/s.R[i])**s.e for i in range(3))**(1/s.e))*k; g *= 1+s.lump*nz(d, 3.4, s.seed); p = s.c+d*g
        if s.cone: t = max(0, min(1, p.z/s.H)); q = 1-s.cone*t; p = V3((p.x*q, p.y*q, p.z))
        if p.z < 0: q = s.c.z/(s.c.z-p.z); p = V3((p.x*(q+(1-q)*.55), p.y*(q+(1-q)*.55), 0))
        return p
    def n(s, p): q = V3(p)-s.c; v = V3((q.x/s.R.x**2, q.y/s.R.y**2, q.z/s.R.z**2*(1 if q.z > 0 else .35)+.25/s.R.z)); return v.normalized()
    def deep(s, p): q = V3(p)-s.c; return min(1.25, (sum(abs(q[i]/s.R[i])**s.e for i in range(3)))**(1/s.e))
    def ao(s, p, dark=.30): return (dark+(1-dark)*max(0, min(1, (s.deep(p)-.55)/.5)))*(.52+.48*max(0, min(1, p[2]/(s.H*.55))))
    def core(s, b, lod, cell, k=.9, shade=.62, n=(4, 2, 2), sub=(2, 1, 1), warm=0., col=None):
        """속 덩어리: 네모공 다섯 면. 네모 하나가 되풀이 무늬 한 칸(또는 반 칸)이라 이음새가 없다"""
        m = n[lod]; q = sub[lod]
        for ax, sg in ((2, 1), (0, 1), (0, -1), (1, 1), (1, -1)):
            P, N, A, C = [], [], [], []
            for j in range(m+1):
                for i in range(m+1):
                    x, y = math.tan((i/m*2-1)*.7854), math.tan((j/m*2-1)*.7854); d = V3((x, y, 1)) if ax == 2 else V3((sg, x*sg, y)) if ax == 0 else V3((-x*sg, sg, y)); p = s.at(d, k); P.append(p[:]); N.append(s.n(p)[:]); A.append(max(.12, .22+.62*min(1, p.z/(s.H*.7)))); g = shade*(.55+.45*min(1, p.z/(s.H*.6))); C.append(tone(g, warm) if col is None else tuple(float(s2(min(1, float(lin(z))*g))) for z in col))
            def uv(i, j):
                a, c = i % q/q, j % q/q; x0, y0, x1, y1 = uv4(cell, (a, c, a+1/q, c+1/q)); return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            sheet_(b, P, uv, N, A, C, m, m, False, "leaf", "@" if col is None else "#ffffff")


def spread(B, n, zmin=.06, seed=1):
    """겉면에 고르게 놓은 점(가장 먼 점 고르기). 순서대로 앞에서 몇 개만 써도 고르므로 단계마다 같은 자리에서 시작한다"""
    q = np.random.default_rng(seed); D = q.normal(size=(2600, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); P = np.array([B.at(d)[:] for d in D]); P = P[P[:, 2] > zmin*B.H]; i = int(np.argmax(P[:, 2])); m = np.full(len(P), 1e9); out = []
    for _ in range(min(n, len(P))): out.append(V3(P[i])); m = np.minimum(m, ((P-P[i])**2).sum(1)); i = int(np.argmax(m))
    return out


def cap(b, B, cell, p, n, t, w, lift, shade, warm, ao, flip=False, col=None, mat="leaf"):
    """겉면을 따라 휜 잎 덩이(삼각형 넷). 먼 단계의 큰 덩이가 공에서 들뜨지 않게 귀를 겉면에 붙인다"""
    h = w*CELLS[cell][1]/CELLS[cell][0]; s = t.cross(n); Q = [p]+[p+s*w*x*.5+t*h*y*.5 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; P = []; x0, y0, x1, y1 = uv4(cell, flip=flip)
    for i, q in enumerate(Q): e = B.at(q-B.c); P.append(e+B.n(e)*(lift[0] if not i else lift[1 if i < 3 else 2]))
    C = [tone(shade*(1 if not i else .93), warm) if col is None else tuple(float(s2(min(1, float(lin(z))*shade))) for z in col) for i in range(5)]; U = [((x0+x1)/2, (y0+y1)/2), (x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    F = [(0, i, i % 4+1) for i in (1, 2, 3, 4)]; b.raw([q[:] for q in P], F, mat, "@" if col is None else "#ffffff", uv=[[U[i] for i in f] for f in F], normals=[B.n(q)[:] for q in P], ao=[ao(q) for q in P], colors=C)


def dress(b, B, r, count, big=1., lying=("tuft_s", .20), stand=("sprig_s", .12), split=.72, zmin=.06, out=(-.012, .016), show=.45, shade=(.80, 1.06), warm=(-.05, .08), col=None, ao=None, tilt=(.05, .42), upward=.55):
    """겉면을 카드로 덮는다. lying 은 겉에 누운 잎 덩이(폭 m), stand 는 밖으로 내민 새 가지(show 만큼만 밖으로 나온다. 가장자리를 보슬보슬하게)"""
    f = ao or B.ao
    for i, p in enumerate(spread(B, count, zmin)):
        n = B.n(p); t = n.cross(V3((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))).normalized(); t = (t+V3((0, 0, 1))*upward).normalized(); t = (t-n*t.dot(n)).normalized(); k = r.uniform(*shade)*(.74+.26*min(1, p.z/(B.H*.5))); wm = r.uniform(*warm); z = r.uniform(.86, 1.16)
        if (i*.618) % 1 < split and big > 1.15: cap(b, B, lying[0], p, n, t, lying[1]*z*big, (.012+.012*r.random(), .004, .006+.03*r.random()), k, wm, f, r.random() < .5, col)
        elif (i*.618) % 1 < split: a = r.uniform(*tilt); card(b, lying[0], p+n*r.uniform(*out), t*math.cos(a)+n*math.sin(a), n*math.cos(a)-t*math.sin(a), w=lying[1]*z*big, shade=k, warm=wm, n=B.n, ao=f, pivot=.5, flip=r.random() < .5, col=col, base=.9)
        else:
            a = r.uniform(.1, .8); up = (n*math.cos(a)+t*math.sin(a)).normalized(); side = n.cross(t)*(1 if r.random() < .5 else -1); w = stand[1]*z*big**.6; h = w*CELLS[stand[0]][1]/CELLS[stand[0]][0]; q = min(p.z*.9, h*(1-show)); card(b, stand[0], p-up*q, up, side+n*.6, w=w, shade=k*1.04, warm=wm, n=B.n, ao=lambda q: min(1, f(q)*1.1), flip=r.random() < .5, col=col, base=.6)


def bush(id, B, cell, N, big=(1, 1.3, 2.0), size_="S", coreK=(.95, .94, 1.0), coreS=(.50, .60, .86), tags="shrub", **k):
    @part(id, size=size_, tags=tags)
    def f(b, lod): B.core(b, lod, cell, coreK[lod], coreS[lod], warm=k.get("cwarm", 0.)); dress(b, B, random.Random(5), N[lod], big[lod], **{q: v for q, v in k.items() if q != "cwarm"})


# ── 회양목(둥글게 다듬은 것), 사철나무, 주목, 철쭉, 화살나무, 이름 모를 덤불 ─────────────────────────
bush("boxwood", Blob(.82, .82, .70, e=2.4, lump=.025, seed=3), "mass_s", (120, 44, 14), big=(1, 1.5, 2.0))
bush("boxwood-low", Blob(.60, .56, .40, e=2.5, lump=.03, seed=8), "mass_s", (80, 32, 12), big=(.9, 1.35, 1.7))

MID = dict(lying=("tuft_m", .34), stand=("sprig_m", .27)); WILD = dict(lying=("spray_m", .27), stand=("sprig_m", .25))
bush("euonymus", Blob(1.1, 1.1, 1.05, e=2.6, lump=.03, seed=4), "mass_m", (92, 38, 13), big=(1, 1.45, 1.9), **MID)  # 사철나무, 쥐똥나무: 둥글게 다듬은 것
bush("yew", Blob(1.05, 1.05, 1.35, e=2.2, lump=.05, mid=.34, seed=6, cone=.34), "mass_s", (250, 100, 24), big=(1, 1.5, 2.3), size_="M", lying=("needle", .205), stand=("needle", .19), split=.62, tilt=(.15, .75), out=(-.015, .02), upward=.35, coreK=(.94, .97, 1.), coreS=(.46, .60, .74), shade=(.74, 1.06))
bush("azalea", Blob(1.15, 1.05, .72, e=2.05, lump=.12, mid=.30, seed=12), "mass_m", (150, 58, 15), big=(1, 1.45, 2.1), split=.62, out=(-.05, .02), show=.55, tilt=(.05, .7), coreK=(.88, .95, 1.), coreS=(.34, .50, .80), shade=(.66, 1.12), **WILD)

@part("shrub-wild", size="M", tags="shrub")
def f(b, lod):
    """절로 자란 덤불(국수나무, 생강나무 따위): 밑이 비고 가지가 제멋대로 뻗는다"""
    r = random.Random(5); stems(b, 7, .78, .46, r, .012, lod, "#74624f"); B = Blob(1.45, 1.35, 1.15, e=1.75, lump=.30, mid=.50, seed=21); B.core(b, lod, "mass_m", (.52, .74, .93)[lod], (.20, .38, .72)[lod])
    dress(b, B, r, (215, 78, 20)[lod], (1, 1.5, 2.3)[lod], split=.54, zmin=.12, out=(-.15, .06), show=.70, tilt=(.1, .9), shade=(.58, 1.16), upward=.42, **WILD)


@part("azalea-bloom", size="S", tags="shrub flower")
def f(b, lod):
    """철쭉이 활짝 핀 것: 잎은 갓 난 연두, 꽃은 자리 색(c)"""
    B = Blob(1.15, 1.05, .72, e=2.05, lump=.12, mid=.30, seed=12); g = paint("#6d8f3e"); r = random.Random(5)
    if lod < 2: B.core(b, lod, "mass_m", (.82, .92)[lod], (.42, .55)[lod], col=g)
    else: B.core(b, lod, "mass_m", .98, .95)  # 멀리서는 속까지 꽃빛
    dress(b, B, r, (56, 22, 5)[lod], (1, 1.45, 2.1)[lod], split=.4 if lod < 2 else 1, out=(-.06, .0), show=.45, shade=(.66, 1.05), col=g, **WILD)
    for i, p in enumerate(spread(B, (138, 40, 14)[lod], .16, 3)):
        n = B.n(p); t = n.cross(V3((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))).normalized(); w = (.178, .322, .516)[lod]*r.uniform(.88, 1.12); k = r.uniform(.78, 1.0)
        if lod == 0: a = r.uniform(-.26, .26); card(b, "bloom", p+n*r.uniform(-.012, .032), t*math.cos(a)+n*math.sin(a), n*math.cos(a)-t*math.sin(a), w=w, shade=k, warm=r.uniform(-.03, .03), n=B.n, ao=lambda q: min(1, B.ao(q, .55)*1.1), pivot=.5, flip=i % 2, base=.95)
        else: cap(b, B, "bloom", p, n, t, w, (.03, .02, .03+.03*r.random()), k, 0, lambda q: min(1, B.ao(q, .55)*1.1), i % 2)


def stems(b, n, H, R, r, w=.011, lod=0, col="#6b5a49", lean=.35, start=.06):
    """밑동에서 갈라져 오르는 줄기"""
    for i in range((n, max(3, n*2//3), 3)[lod]):
        a = i*GOLD+r.uniform(-.3, .3); q = R*r.uniform(.45, 1); P = [(math.cos(a)*start*r.random(), math.sin(a)*start*r.random(), -.03)]; h = H*r.uniform(.72, 1)
        for t in ((.4, .75, 1) if lod == 0 else (.55, 1) if lod == 1 else (1,)): P.append((math.cos(a+t*.3)*q*t**(1+lean), math.sin(a+t*.3)*q*t**(1+lean), h*t))
        b.tube(P, w, n=(5, 3, 3)[lod], mat="bark", color=col, caps=False, scale=[1-.55*j/(len(P)-1) for j in range(len(P))])


@part("burning-bush", size="M", tags="shrub")
def f(b, lod):
    """화살나무: 여러 줄기가 위로 벌어지고 잎이 층진다. 가을 진홍은 자리 색으로"""
    r = random.Random(9); stems(b, 9, .85, .42, r, .012, lod, "#7a6a58"); B = Blob(1.35, 1.3, 1.25, e=1.9, lump=.16, mid=.56, seed=31); B.core(b, lod, "mass_m", (.74, .90, .97)[lod], (.28, .46, .76)[lod])
    dress(b, B, r, (230, 80, 20)[lod], (1, 1.5, 2.3)[lod], split=.58, zmin=.24, out=(-.14, .02), show=.65, tilt=(.1, .8), shade=(.60, 1.14), upward=.35, **WILD)


@part("shrub-bare", size="S", tags="shrub winter")
def f(b, lod):
    """잎 진 덤불: 잔가지만"""
    r = random.Random(15); stems(b, 10, .62, .34, r, .008, lod, "#6f6054")
    for i in range((12, 8, 4)[lod]):
        a = i*GOLD; z = r.uniform(.0, .32)*(i % 3 > 0); q = V3((math.cos(a), math.sin(a), 0)); t = r.uniform(.15, .75); up = q*math.sin(t)+UP*math.cos(t); w = .60*r.uniform(.85, 1.15)*(1, 1.2, 1.4)[lod]; card(b, "twig", q*.05+UP*z, up, q.cross(UP)+q*r.uniform(-.6, .6), w=w, shade=r.uniform(.7, 1.05), warm=r.uniform(-.02, .06), n=lambda p: V3((p[0], p[1], .5)), ao=lambda p: min(1, .5+p[2]*.8), two=True, flip=i % 2, nsoft=.9)


# ── 생울타리 1m 마디: 놓을 때 s=[길이, 높이, 폭] 으로 맞춘다 ─────────────────────────
def hedge(id, cell, W, H, N, lying, stand, tilt=(.05, .35), show=.42, coreS=(.50, .60, .84), split=.74, shade=(.80, 1.06), seed=1, bare=False, over=.0):
    prof = [(-W/2*.94, 0), (-W/2, H*.35), (-W/2*.98, H*.80), (-W/2*.86, H*.95), (-W/2*.55, H*.995), (0, H), (W/2*.55, H*.995), (W/2*.86, H*.95), (W/2*.98, H*.80), (W/2, H*.35), (W/2*.94, 0)]
    S = [0]
    for a, c in zip(prof, prof[1:]): S.append(S[-1]+math.hypot(c[0]-a[0], c[1]-a[1]))
    def on(t, x=0., deep=0.):
        """둘레 t(0 앞 밑 → 1 뒤 밑), 길이 x 의 점과 법선. 앞은 -Y"""
        d = min(max(t, 0), 1)*S[-1]; i = min(len(prof)-2, next((q for q in range(len(prof)-1) if S[q+1] >= d), len(prof)-2)); f = (d-S[i])/(S[i+1]-S[i]); a, c = prof[i], prof[i+1]; y, z = a[0]+(c[0]-a[0])*f, a[1]+(c[1]-a[1])*f
        w = .022*nz(V3((math.sin(x*6.283), math.cos(x*6.283), 0))*.5+V3((0, y*3, z*3)), 2.2, seed); n = V3((0, y/(W*.5)**2*.5, (z-H*.45)/(H*.55)**2*.5*(1 if z > H*.45 else .3)+.12)).normalized(); p = V3((x, y, z))+n*(w-deep); return V3((x, p.y, max(0, p.z))), n
    ao = lambda p: min(1, .42+.62*max(0, min(1, p[2]/(H*.75))))
    @part(id, size="S", tags="hedge")
    def f(b, lod):
        r = random.Random(seed*7+1)
        if not bare:
            nu, nv, q = ((6, 14, 2), (3, 7, 1), (2, 5, 1))[lod] if CELLS[cell][2] < .4 else ((4, 10, 2), (2, 5, 1), (2, 5, 1))[lod]; P, Nn, A, C = [], [], [], []
            for j in range(nv+1):
                for i in range(nu+1): p, n = on(j/nv, i/nu-.5, (.035, .028, 0)[lod]); P.append(p[:]); Nn.append(n[:]); A.append(ao(p)*.9); C.append(tone(coreS[lod]*(.55+.45*min(1, p.z/(H*.6)))))
            def uv(i, j): a, c = i % q/q, j % q/q; x0, y0, x1, y1 = uv4(cell, (a, c, a+1/q, c+1/q)); return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            sheet_(b, P, uv, Nn, A, C, nu, nv)
            for sg in (-1, 1):  # 끝마디 마구리(가운데 마디에서는 이웃이 가린다)
                q = [on(t/nv, sg*.5, (.035, .028, 0)[lod])[0] for t in range(nv+1)]; x0, y0, x1, y1 = uv4(cell); U = lambda p: (x0+(x1-x0)*min(1, max(0, p.y/W+.5)), y0+(y1-y0)*min(1, max(0, p.z/H))); F = [(a, a+1, nv-a-1, nv-a) for a in range((nv+1)//2) if a+1 <= nv-a-1]; F = [f if f[1] != f[2] else (f[0], f[1], f[3]) for f in F]; F = F if sg < 0 else [f[::-1] for f in F]
                b.raw([p[:] for p in q], F, "leaf", "@", uv=[[U(q[i]) for i in g] for g in F], normals=[(sg, 0, .25)]*len(q), ao=[ao(p)*.8 for p in q], colors=[tone(coreS[lod]*.8*(.55+.45*min(1, p.z/(H*.6)))) for p in q])
        for i in range(N[lod]):
            x = ((i*.7548776+.13) % 1-.5)*.98; t = .045+.91*((i*.5698403+.31) % 1); p, n = on(t, x); s = V3((1, 0, 0)); v = n.cross(s); c = r.random(); big = (1, 1.35, 1.85)[lod]; k = r.uniform(*shade)*(.76+.24*min(1, p.z/(H*.5))); wm = r.uniform(-.05, .08); z = r.uniform(.86, 1.14)
            if bare: a = r.uniform(-.5, .5); up = (UP*.9+s*math.sin(a)*.7+V3((0, p.y*.8, 0))).normalized(); card(b, "twig", (x, p.y*r.uniform(.1, .7), r.uniform(-.03, H*.26)), up, V3((r.uniform(-.8, .8), (-1 if i % 2 else 1), 0)), w=.64*z*big**.7, shade=k, warm=wm*.5, n=lambda p: V3((0, p[1]*2, .5)), ao=lambda p: min(1, .45+p[2]*.7), two=lod == 0, flip=i % 2, nsoft=.9); continue
            g = (v*math.cos(c*6.283)+s*math.sin(c*6.283)); g = (g+UP*.35 if abs(n.z) < .7 else g); g = (g-n*g.dot(n)).normalized()
            if (i*7+3) % 10 < split*10: a = r.uniform(*tilt); card(b, lying[0], p+n*r.uniform(-.008, .020), g*math.cos(a)+n*math.sin(a), n*math.cos(a)-g*math.sin(a), w=lying[1]*z*big, shade=k, warm=wm, n=lambda p, n=n: n, ao=ao, pivot=.5, flip=i % 2, base=.9)
            else: a = r.uniform(.1, .7); up = (n*math.cos(a)+g*math.sin(a)).normalized(); w = stand[1]*z*big**.5; h = w*CELLS[stand[0]][1]/CELLS[stand[0]][0]; q = min(p.z*.9, h*(1-show)); card(b, stand[0], p-up*q, up, n.cross(g)*(1 if i % 2 else -1)+n*.6, w=w, shade=k*1.05, warm=wm, n=lambda p, n=n: n, ao=lambda p: min(1, ao(p)*1.1), base=.6)
        for sg in (() if bare else (-1, 1)):  # 울타리가 끝나는 옆면. 이어진 마디에서는 이웃 속에 묻힌다
            for i in range((6, 2, 0)[lod]): a = r.uniform(-.6, .6); card(b, lying[0], (sg*(.5+r.uniform(.002, .02)), ((i*.618+.2) % 1-.5)*W*.74, H*(.15+.68*((i*.38+.1) % 1))), V3((0, math.sin(a), math.cos(a))), V3((sg, 0, .12)), w=lying[1]*(1.2, 1.75, 1)[lod]*r.uniform(.9, 1.15), shade=r.uniform(.74, .98), warm=r.uniform(-.05, .08), n=lambda p, sg=sg: V3((sg, 0, .3)), ao=lambda p: ao(p)*.95, pivot=.5, flip=i % 2, base=.9)


S_ = (("tuft_s", .20), ("sprig_s", .12)); M_ = (("tuft_m", .32), ("sprig_m", .24))
hedge("hedge-box-a", "mass_s", .62, .55, (86, 32, 8), *S_, seed=2)
hedge("hedge-box-b", "mass_s", .62, .55, (86, 32, 8), *S_, seed=5)
hedge("hedge-leaf-a", "mass_m", .72, .95, (66, 26, 8), *M_, seed=3, show=.5)
hedge("hedge-leaf-b", "mass_m", .72, .95, (66, 26, 8), *M_, seed=9, show=.5)
hedge("hedge-bare", "mass_m", .66, .90, (26, 20, 9), *M_, seed=4, bare=True)


# ── 풀과 숲 바닥 ─────────────────────────
def clump(b, cell, n, R, w, lean, r, two=True, shade=(.75, 1.1), warm=(-.04, .10), nup=1.2, z0=0., rows=1, bend=0., col=None, base=.62, crop=(0, 0, 1, 1), hmax=.5, spin=0., disk=False):
    """포기: 밑동에서 바깥으로 기운 카드들"""
    for i in range(n):
        a = spin+(i*(6.283/n)+r.uniform(-.25, .25) if not disk else i*GOLD); q = V3((math.cos(a), math.sin(a), 0)); l = r.uniform(*lean); up = UP*math.cos(l)+q*math.sin(l); card(b, cell, q*R*(r.uniform(.6, 1.1) if not disk else 1.15*math.sqrt((i+.2)/n))+UP*z0, up, UP*math.sin(l)-q*math.cos(l) if two else q, w=w*r.uniform(.86, 1.14), shade=r.uniform(*shade), warm=r.uniform(*warm), n=lambda p: V3((p[0]*1.2, p[1]*1.2, nup*.4)), ao=lambda p: min(1, .50+.5*max(0, p[2])/hmax*1.6), two=two, flip=r.random() < .5, rows=rows, bend=bend, col=col, base=base, r=crop, nsoft=.88)


@part("sasa", size="S", cast=False, tags="grass")
def f(b, lod):
    """조릿대 무더기: 두 층"""
    r = random.Random(4); n = ((13, 12), (7, 6), (3, 3))[lod]; k = (1, 1.15, 1.5)[lod]
    clump(b, "sasa", n[0], .36, .46*k, (.10, .55), r, hmax=.6, disk=True, shade=(.62, .95)); clump(b, "sasa", n[1], .26, .46*k, (.05, .5), r, z0=.20, hmax=.6, spin=.9, base=.85, disk=True)
    for i in range((9, 4, 2)[lod]): a = i*GOLD+1; q = V3((math.cos(a), math.sin(a), 0)); d = .30*math.sqrt((i+.3)/9); card(b, "sasa", q*(d-.12)+UP*r.uniform(.30, .44), q+UP*r.uniform(-.1, .35), UP-q*.2, w=.42*k, shade=r.uniform(.8, 1.12), warm=r.uniform(-.04, .1), n=lambda p: V3((p[0], p[1], .5)), ao=lambda p: .95, flip=i % 2, base=.8, nsoft=.85)
@part("liriope", size="XS", cast=False, tags="grass", far=95)
def f(b, lod): r = random.Random(6); clump(b, "liriope", (8, 5, 3)[lod], .035, .32*(1, 1.1, 1.35)[lod], (.15, .72), r, rows=(2, 1, 1)[lod], bend=.35, hmax=.4)
@part("liriope-bloom", size="XS", cast=False, tags="grass flower", far=95)
def f(b, lod):
    """맥문동 꽃: 보랏빛 꽃대"""
    r = random.Random(6); clump(b, "liriope", (8, 5, 3)[lod], .035, .32*(1, 1.1, 1.35)[lod], (.15, .72), r, rows=(2, 1, 1)[lod], bend=.35, hmax=.4)
    for i in range((6, 4, 2)[lod]):
        a = i*GOLD; q = V3((math.cos(a), math.sin(a), 0)); l = r.uniform(.05, .3); c = q*.03+UP*.20; card(b, "plume", c, UP*math.cos(l)+q*math.sin(l), q.cross(UP), w=.055*(1, 1, 1.5)[lod], h=.25*r.uniform(.85, 1.1), col=paint("#8f74b4", "plume"), shade=1.05, n=lambda p: UP, two=True, r=(.02, .45, .52, 1))
@part("silvergrass", size="S", tags="grass")
def f(b, lod): r = random.Random(8); clump(b, "silver", (10, 6, 3)[lod], .15, .64*(1, 1.1, 1.18)[lod], (.05, .40), r, rows=(3, 2, 1)[lod], bend=.5, hmax=1.3, disk=True)
@part("silvergrass-plume", size="S", tags="grass flower")
def f(b, lod):
    """억새 이삭"""
    r = random.Random(8); clump(b, "silver", (10, 6, 3)[lod], .15, .64*(1, 1.1, 1.18)[lod], (.05, .40), r, rows=(3, 2, 1)[lod], bend=.5, hmax=1.3, disk=True)
    for i in range((8, 5, 3)[lod]):
        a = i*GOLD; q = V3((math.cos(a), math.sin(a), 0)); l = r.uniform(.03, .30); c = q*r.uniform(.03, .14)+UP*r.uniform(.98, 1.22); card(b, "plume", c, UP*math.cos(l)+q*math.sin(l), q.cross(UP)+q*r.uniform(-.7, .7), w=.36*(1, 1.1, 1.35)[lod], col=paint("#cbbda4", "plume"), shade=r.uniform(.9, 1.15), n=lambda p: UP, two=True, base=.8, flip=i % 2)
@part("turf-a", size="XS", cast=False, tags="grass", far=44)
def f(b, lod): r = random.Random(2); clump(b, "tall", (6, 4, 2)[lod], .030, .185*(1, 1.12, 1.55)[lod], (.18, .72), r, hmax=.15, warm=(-.02, .10))
@part("turf-b", size="XS", cast=False, tags="grass", far=44)
def f(b, lod):
    r = random.Random(3); clump(b, "tall", (4, 3, 2)[lod], .045, .150*(1, 1.15, 1.5)[lod], (.25, .85), r, hmax=.12, spin=.6, warm=(0, .16))
    if lod < 2: clump(b, "turf_a", 2-lod, .05, .20, (.7, 1.2), r, hmax=.1, spin=1.5)
@part("meadow", size="XS", cast=False, tags="grass", far=80)
def f(b, lod): r = random.Random(5); clump(b, "tall", (6, 4, 2)[lod], .05, .46*(1, 1.1, 1.4)[lod], (.08, .55), r, rows=(2, 1, 1)[lod], bend=.3, hmax=.4)
@part("weed", size="XS", cast=False, tags="grass", far=60)
def f(b, lod): r = random.Random(7); clump(b, "weed", (6, 4, 2)[lod], .035, .30*(1, 1.1, 1.4)[lod], (.1, .8), r, hmax=.3)


def flat_patch(b, cell, n, R, w, z, r, shade=(.8, 1.08), warm=(-.05, .08), tilt=.20, mat="leaf", col=None):
    """바닥에 겹쳐 깔린 판"""
    for i in range(n):
        d = R*math.sqrt((i+.3)/n) if n > 1 else 0; a = i*GOLD+.4; c = V3((math.cos(a)*d, math.sin(a)*d, z[0]+(z[1]-z[0])*((i*.618) % 1)*(1-.5*d/max(R, .01)))); g = r.uniform(0, 6.28); t = V3((math.cos(g), math.sin(g), r.uniform(-tilt, tilt))).normalized(); o = (UP+V3((c.x, c.y, 0))*tilt*1.2/max(R, .05)*.5+V3((r.uniform(-tilt, tilt), r.uniform(-tilt, tilt), 0))*.5).normalized(); card(b, cell, c, t, o, w=w*r.uniform(.88, 1.12), shade=r.uniform(*shade), warm=r.uniform(*warm), n=lambda p: UP+V3((p[0], p[1], 0))*.25, ao=lambda p: .85, pivot=.5, flip=i % 2, base=.96, mat=mat, col=col, nsoft=.8)


@part("clover", size="XS", cast=False, tags="grass", far=55)
def f(b, lod):
    """토끼풀 포기와 흰 꽃"""
    r = random.Random(3); flat_patch(b, "clover", (7, 4, 2)[lod], .17, .25*(1, 1.25, 1.75)[lod], (.03, .075), r)
    if lod < 2:
        for i in range((7, 4)[lod]):
            a = i*GOLD+1; d = .20*math.sqrt((i+.5)/7); c = V3((math.cos(a)*d, math.sin(a)*d, .085+.03*r.random()))
            for e in ((0, 1) if lod == 0 else (0,)): g = a+e*1.571; card(b, "mum", c, UP+V3((math.cos(g), math.sin(g), 0))*.6, V3((math.sin(g), -math.cos(g), .5)), w=.024, col=paint("#e9e6da", "mum"), n=lambda p: UP, pivot=.5, two=lod == 0, r=(.34, .33, .66, .67), base=1)
@part("dandelion", size="XS", cast=False, tags="grass flower", far=55)
def f(b, lod):
    """민들레: 땅에 붙은 잎과 꽃, 홀씨"""
    r = random.Random(4); flat_patch(b, "rosette", (3, 2, 1)[lod], .03, .25, (.015, .045), r, tilt=.12); g = paint("#6d8f3e")
    for i in range((5, 4, 3)[lod]):
        a = i*GOLD+.7; h = r.uniform(.07, .16); d = r.uniform(.03, .09); c = V3((math.cos(a)*d, math.sin(a)*d, h)); puff = i == 1
        if lod < 2: b.tube([(0, 0, 0), (c.x*.6, c.y*.6, h*.6), c[:]], .0016, n=3, mat="paint", color="#9aa86a", caps=False)
        for e in ((0, 1, 2) if puff and lod == 0 else (0,)): q = V3((math.cos(a+e*2.09), math.sin(a+e*2.09), 0)); card(b, "dpuff" if puff else "dhead", c, q*.95+UP*.3 if not puff else UP, UP+q*-.3 if not puff else q, w=.046*(1, 1.1, 1.5)[lod], col=paint("#eeeae0", "dpuff") if puff else paint("#e8b51f", "dhead"), n=lambda p: UP, pivot=.5, base=1, two=puff)
@part("fern", size="S", cast=False, tags="grass", far=110)
def f(b, lod):
    """관중: 깔때기꼴로 벌어진 잎"""
    r = random.Random(5); n = (12, 9, 5)[lod]
    for i in range(n):
        a = i*6.283/n+r.uniform(-.15, .15); q = V3((math.cos(a), math.sin(a), 0)); l = r.uniform(.22, .62); w = .255*r.uniform(.80, 1.14)*(1, 1.06, 1.17)[lod]; card(b, "fern", q*.03, UP*math.cos(l)+q*math.sin(l), UP*math.sin(l)-q*math.cos(l), w=w, shade=r.uniform(.78, 1.08), warm=r.uniform(-.04, .10), rows=(4, 2, 1)[lod], bend=.72 if lod < 2 else .3, n=lambda p: V3((p[0]*.8, p[1]*.8, .6)), ao=lambda p: min(1, .55+math.hypot(p[0], p[1])*1.2), two=True, flip=i % 2, nsoft=.8)
@part("crack-weed", size="XS", cast=False, tags="grass", far=30)
def f(b, lod):
    """이음새 잡초: 길이 40cm 틈을 따라 난 낮은 풀(X 방향)"""
    r = random.Random(6)
    for i in range((5, 3, 2)[lod]): x = (i-2)*.085+r.uniform(-.02, .02) if lod == 0 else (i-(1, .5)[lod-1])*.15; c = r.uniform(.0, .62); a = r.uniform(-.5, .5); card(b, ("turf_a", "turf_b")[i % 2], (x, r.uniform(-.008, .008), -.004), UP+V3((0, r.uniform(-.5, .5), 0)), V3((a, -1, 0)), w=.13*r.uniform(.8, 1.2)*(1, 1.2, 1.5)[lod], h=.075*r.uniform(.7, 1.2), shade=r.uniform(.75, 1.1), warm=r.uniform(0, .15), n=lambda p: UP, ao=lambda p: .8, two=True, r=(c, 0, c+.38, 1))
    if lod < 2: card(b, "rosette", (.06, 0, .014), (1, .3, .05), UP, w=.13, shade=.9, n=lambda p: UP, ao=lambda p: .85, pivot=.5)
@part("foot-weed", size="XS", cast=False, tags="grass", far=46)
def f(b, lod):
    """벽 밑둥 잡초: 벽에 붙어 앞으로 기운 풀. 앞(-Y)이 벽 바깥, 폭 80cm"""
    r = random.Random(12); n = (8, 5, 3)[lod]
    for i in range(n): x = (i+.5)/n*.8-.4+r.uniform(-.03, .03); k = ("tall", "weed", "turf_a", "tall", "clover")[i % 5]; l = r.uniform(.1, .6); w = {"tall": .30, "weed": .22, "turf_a": .30, "clover": .20}[k]*r.uniform(.75, 1.15)*(1, 1.15, 1.4)[lod]; card(b, k, (x, -.035 if k != "clover" else -.10, 0 if k != "clover" else .05), UP*math.cos(l)+V3((r.uniform(-.3, .3), -math.sin(l), 0)) if k != "clover" else V3((r.uniform(-1, 1), -.6, .1)), V3((r.uniform(-.4, .4), -math.cos(l), .5)) if k != "clover" else UP, w=w, shade=r.uniform(.7, 1.08), warm=r.uniform(-.02, .14), n=lambda p: V3((0, -.5, 1)), ao=lambda p: min(1, .55+p[2]*2), pivot=.5 if k == "clover" else 0)


# ── 덩굴 ─────────────────────────
@part("ivy", size="XS", ground="wall", cast=False, tags="vine")
def f(b, lod):
    """담쟁이 판 1.2 x 1.2m: 벽 면이 y=0, 앞이 -Y. 겹쳐 붙인다. 바람에 흔들리지 않는다"""
    r = random.Random(3); G = {0: [(i, j) for j in range(3) for i in range(3)], 1: [(i+.5*(j % 2), j*1.0) for j in range(2) for i in range(2)]+[(1, 2)], 2: [(.35, .4), (1.3, .9), (.6, 1.5)]}[lod]; m = (3, 2.4, 2)[lod]
    for q, (i, j) in enumerate(G): x = ((i+.5)/m-.5)*1.0+r.uniform(-.06, .06); z = .12+(j+.5)/m*.96+r.uniform(-.05, .05); a = r.uniform(-.22, .22); card(b, "ivy", (x, -.018-.022*((q*.618) % 1), z), (math.sin(a), r.uniform(-.05, .03), math.cos(a)), (r.uniform(-.12, .12), -1, r.uniform(-.05, .15)), w=.62*(1, 1.3, 1.5)[lod]*r.uniform(.92, 1.1), shade=r.uniform(.80, 1.08), warm=r.uniform(-.05, .08), n=lambda p: V3((0, -1, .35)), ao=lambda p: .88, pivot=.5, flip=q % 2, mat="photo", base=.92, nsoft=.8)
@part("ivy-bare", size="XS", ground="wall", cast=False, tags="vine winter")
def f(b, lod):
    """잎 진 담쟁이 줄기"""
    r = random.Random(5)
    for q in range((9, 6, 3)[lod]): x = ((q*.618+.2) % 1-.5)*1.0; z = ((q*.37) % 1)*.55; a = r.uniform(-.75, .75); card(b, "twig", (x, -.012, z), (math.sin(a), 0, math.cos(a)), (0, -1, 0), w=.40*(1, 1.15, 1.4)[lod], h=.78*(1, 1.05, 1.1)[lod], shade=r.uniform(.8, 1.05), n=lambda p: V3((0, -1, .3)), ao=lambda p: .9, flip=q % 2, mat="photo", base=.9)
@part("kudzu", size="S", cast=False, tags="vine")
def f(b, lod):
    """칡: 비탈을 덮는 넓은 잎 더미, 폭 1.9m"""
    r = random.Random(7); B = Blob(1.9, 1.6, .46, e=2.0, lump=.16, mid=.12, seed=17); B.core(b, lod, "mass_m", (.84, .86, .96)[lod], (.22, .32, .62)[lod]); 
    for i, p in enumerate(spread(B, (38, 18, 8)[lod], .10)):
        n = B.n(p); t = V3((p.x, p.y, -.3))+V3((r.uniform(-.6, .6), r.uniform(-.6, .6), 0)); t = (t-n*t.dot(n)).normalized(); a = r.uniform(-.1, .45); card(b, "kudzu", p+n*r.uniform(-.02, .08), t*math.cos(a)+n*math.sin(a), n*math.cos(a)-t*math.sin(a), w=.56*(1, 1.3, 1.8)[lod]*r.uniform(.85, 1.15), shade=r.uniform(.68, 1.1), warm=r.uniform(-.03, .12), n=B.n, ao=lambda q: min(1, B.ao(q, .4)*1.15), pivot=.5, flip=i % 2, base=.92)


# ── 낙엽과 화단 꽃 ─────────────────────────
@part("leaf-pile", size="XS", cast=False, tags="litter", far=48)
def f(b, lod):
    """바람에 모인 낙엽: 지름 1m, 가운데가 도톰하다"""
    r = random.Random(3); n = (9, 5, 2)[lod]
    for i in range(n):
        t = (i+.5)/n*2-1; c = V3((t*.34+r.uniform(-.05, .05), .16*math.sin(t*2.2)+r.uniform(-.13, .13), .014+.05*(1-t*t)*r.random())); g = r.uniform(0, 6.28); q = V3((r.uniform(-1, 1), r.uniform(-1, 1), 0))
        card(b, "litter", c, (math.cos(g), math.sin(g), r.uniform(-.1, .1)), UP+V3((c.x, c.y*1.6, 0))*.35+q*.12, w=.50*(1, 1.2, 1.5)[lod]*r.uniform(.8, 1.12), shade=r.uniform(.70, 1.08), warm=r.uniform(-.02, .12), n=lambda p, c=c, q=q: UP+V3((p[0]*1.5, p[1]*2, 0))+q*.35, ao=lambda p: .88, pivot=.5, flip=i % 2, base=.97)
@part("leaf-row", size="XS", cast=False, tags="litter", far=48)
def f(b, lod):
    """턱 밑에 줄지어 모인 낙엽: X 로 1.2m"""
    r = random.Random(4); n = (7, 4, 2)[lod]
    for i in range(n): a = r.uniform(0, 6.28); card(b, "litter", ((i+.5)/n*1.1-.55, r.uniform(-.05, .05), .012+.03*r.random()), (math.cos(a), math.sin(a)*.6, .06), (r.uniform(-.1, .1), r.uniform(-.15, .15), 1), w=.32*(1, 1.3, 1.9)[lod]*r.uniform(.8, 1.15), shade=r.uniform(.62, 1.05), n=lambda p, q=V3((r.uniform(-.4, .4), r.uniform(-.5, .1), 0)): UP+q, ao=lambda p: .85, pivot=.5, flip=i % 2, base=.97)


def bed(id, flower, leaf, lw, fw, H, col, seed):
    @part(id, size="XS", cast=False, tags="flower", far=120)
    def f(b, lod):
        """화단 꽃 한 포기(지름 30cm). 꽃 색은 자리 색"""
        r = random.Random(seed); g = paint(col); k = (1, 1.25, 1.52)[lod]
        for i in range((9, 5, 3)[lod]): a = i*GOLD; q = V3((math.cos(a), math.sin(a), 0)); l = r.uniform(.45, 1.05); card(b, leaf, q*.02, UP*math.cos(l)+q*math.sin(l), UP*math.sin(l)-q*math.cos(l), w=lw*k*r.uniform(.85, 1.1), shade=r.uniform(.70, 1.05), n=lambda p: V3((p[0], p[1], .5)), ao=lambda p: min(1, .5+p[2]*3), two=lod == 0, col=g)
        for i in range((9, 5, 2)[lod]): a = i*GOLD+.5; d = .105*math.sqrt((i+.35)/9)*(1, 1.25, 1.2)[lod]; q = V3((math.cos(a), math.sin(a), 0)); l = .18+d*4.2; o = UP*math.cos(l)+q*math.sin(l); t = UP.cross(q) if i % 2 else q; card(b, flower, q*d+UP*(H*(1-.35*(d/.12)**2)+r.uniform(-.01, .01)), t-o*t.dot(o), o, w=fw*k*r.uniform(.88, 1.1), shade=r.uniform(.82, 1.1), warm=r.uniform(-.04, .04), n=lambda p: V3((p[0]*2, p[1]*2, .4)), ao=lambda p: 1, pivot=.5, flip=i % 2, base=.97)


bed("flower-wide", "petal", "sprig_s", .19, .130, .155, "#5c8038", 3)
bed("flower-mum", "mum", "weed", .25, .120, .19, "#4f7038", 5)

# 단계를 바꿀 때 밝기가 튀지 않게 하는 보정(선형 배율): 부품 → (0, 1, 2 단계). 가까운 단계의 평균 밝기에 맞춘 값이다(두 단계를 바뀌는 거리에서 찍어 견줌)
EVEN = {"boxwood": (1, 0.99, 1.1), "boxwood-low": (1, 0.96, 1.19), "euonymus": (1, 0.97, 1.18), "yew": (1, 0.82, 0.74), "azalea": (1, 1.03, 1.23), "shrub-wild": (1, 0.98, 1.07), "azalea-bloom": (1, 0.99, 1.05), "burning-bush": (1, 1.04, 1.13), "shrub-bare": (1, 0.9, 1.06), "hedge-box-a": (1, 1.14, 1.07), "hedge-box-b": (1, 1.08, 0.99), "hedge-leaf-a": (1, 1.06, 1.03), "hedge-leaf-b": (1, 1.04, 0.99), "hedge-bare": (1, 1.07, 1.09), "sasa": (1, 1.03, 0.94), "liriope": (1, 1.2, 1.3), "liriope-bloom": (1, 1.17, 1.2), "silvergrass": (1, 1.04, 1.49), "silvergrass-plume": (1, 1.13, 1.28), "turf-a": (1, 1.08, 1.2), "meadow": (1, 1.38, 1.47), "weed": (1, 1.11, 1.3), "clover": (0.85, 1.4, 1.36), "dandelion": (1, 1.18, 0.45), "fern": (1, 1.04, 0.95), "crack-weed": (1, 0.9, 0.9), "foot-weed": (1, 1.12, 1.14), "ivy": (1, 0.96, 0.92), "ivy-bare": (1, 0.96, 0.87), "kudzu": (1, 1.16, 1.53), "leaf-pile": (1, 1, 0.87), "leaf-row": (1, 0.91, 1), "flower-wide": (1, 1.2, 1.2), "flower-mum": (1, 1.23, 1.6)}
def evened(p, fn):
    def f(b, lod):
        fn(b, lod); g = EVEN.get(p.id, (1, 1, 1))[lod]
        if g != 1: b.given = {k: (n, a, c and [tuple(float(s2(min(1, float(lin(x))*g))) for x in q) for q in c]) for k, (n, a, c) in b.given.items()}
    return f
for p in PARTS: p.fn = evened(p, p.fn)

if __name__ == "__main__": build("green", extra={"atlas": "green-atlas.webp"})

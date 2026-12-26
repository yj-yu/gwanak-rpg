"""실내 묶음 indoor-fix: 천장과 벽 설비. 천장 물건은 원점이 천장 면(z=0)이고 아래(-Z)로 매달린다. 벽 물건은 벽 면이 y=0 이고 앞(-Y)으로 나온다."""
from indoor_lib import *
LED = "#fbfaf4"


def ring_quad(b, outer, inner, z0, z1, mat, color, A, smooth=20):
    """네모 테: 바깥 둘레와 안 둘레 사이. 점은 (x, y, anchor)"""
    n = len(outer); V = [(x, y, z0) for x, y, _ in outer]+[(x, y, z1) for x, y, _ in inner]; AN = [A(a) for *_, a in outer]+[A(a) for *_, a in inner]
    b.raw(V, [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)], mat, color, smooth, anchors=AN)


def corners(m):
    """네 귀(반시계). m 은 끝에서 안으로 들인 거리"""
    return [(m, m, (0, 0)), (-m, m, (1, 0)), (-m, -m, (1, 1)), (m, -m, (0, 1))]


# ── 등 ─────────────────────────
@P("indoor-fix", "light-panel", "XS", nominal=(.595, .02, .595), stretch="xyz", tint="빛나는 면 #ffffff(주광), #fff1dc(온백)", use="천장 면에 붙인다. 600 각은 size [0.595,0,0.595], 300 x 1200 은 [0.295,0,1.195]. 빛은 c.lamp 로 같은 크기를 따로", ground=False, cast=False)
def _(b, l):
    """매입 LED 판등: 흰 테 12mm, 젖빛 면. 어떤 크기로도 늘어난다"""
    A = lambda a: (a[0], 0, a[1]); f = "#eceded"
    V = [(x, y, z, a) for m, z in ((0, .001), (0, -.0035), (.0115, -.0045), (.0125, -.0015)) for x, y, a in corners(m)] if l < 2 else [(x, y, z, a) for m, z in ((0, -.003), (.0125, -.002)) for x, y, a in corners(m)]
    k = len(V)//4; b.raw([v[:3] for v in V], [[j*4+i, (j+1)*4+i, (j+1)*4+(i+1) % 4, j*4+(i+1) % 4] for j in range(k-1) for i in range(4)], "panel", f, 20, anchors=[A(v[3]) for v in V])
    q = corners(.0125); b.raw([(x, y, -.0015 if l < 2 else -.002) for x, y, _ in q], [[3, 2, 1, 0]], "lamp", TINT, anchors=[A(a) for *_, a in q])


@P("indoor-fix", "light-line", "XS", nominal=(1.2, .05, .06), stretch="x", tint="빛나는 면", use="원점이 몸통 윗면. 천장에 바로 붙이거나 light-wire 로 매단다. 천장에 묻으려면 y 를 0.062 올린다", ground=False)
def _(b, l):
    """줄 조명: 폭 60, 높이 65mm 알루미늄 몸통, 아래 젖빛 덮개. 길이가 늘어난다"""
    W, H = .030, .065; both = ((0, 0, .5), (1, 0, .5)); c = "#e6e7e6"
    P_ = [(-W, -H), (-W+.003, -H), (-W+.003, -H+.004), (W-.003, -H+.004), (W-.003, -H), (W, -H), (W, 0), (-W, 0)] if l == 0 else [(-W, -H+.002), (W, -H+.002), (W, 0), (-W, 0)]
    ext(b, P_, "x", 0, 0, *both, "alu", c, caps=False, smooth=20)
    D_ = [(-W+.003, -H+.004), (-W+.004, -H-.001), (-W*.5, -H-.003), (W*.5, -H-.003), (W-.004, -H-.001), (W-.003, -H+.004)] if l == 0 else [(-W+.002, -H+.001), (0, -H-.003), (W-.002, -H+.001)] if l == 1 else [(-W+.002, -H), (W-.002, -H)]
    n = len(D_); b.raw([(.002, y, z) for y, z in D_]+[(-.002, y, z) for y, z in D_], [[i, i+1, n+i+1, n+i] for i in range(n-1)], "lamp", TINT, 60, anchors=[both[0]]*n+[both[1]]*n)
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.box(.003, 2*W+.001, H+.003, (s*.0015, 0, -H-.002), mat="alu", color=shade(c, .92), bevel=.0008 if l == 0 else 0)


@P("indoor-fix", "light-wire", "XS", nominal=(1, .6, 1), stretch="xy", use="size [1, 늘어뜨린 길이, 1]. 원점은 등 몸통 윗면, 위로 천장까지. 등마다 양 끝에서 0.15 안쪽에 둘", ground=False, cast=False)
def _(b, l):
    """매다는 등의 와이어 한 가닥: 1.5mm 철선, 아래 물림쇠, 천장의 둥근 덮개"""
    b.anchor(.5, 0, .5); n = (6, 4, 3)[l]
    if l < 2: b.cyl(.006, .022, mat="stainless", color=STEEL, n=(8, 5)[l], caps="top")
    b.anchor(.5, 1, .5); b.lathe([(.024, -.016), (.024, 0)] if l else [(.020, -.018), (.025, -.014), (.025, 0)], (16, 8, 5)[l], mat="plastic", color="#e6e7e6", caps="bottom")
    r = (.0009, .0011, .0016)[l]; V = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for z in (.02, -.016) for i in range(n)]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "stainless", "#a5a9ab", 90, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n)


# ── 냉난방 ─────────────────────────
@P("indoor-fix", "ac-cassette", "M", use="천장 면에 붙인다. 방 한 칸(약 50m2)에 하나꼴", ground=False)
def _(b, l):
    """천장형 냉난방기 4방향: 앞판 0.95 x 0.95, 천장에서 35mm 내려온다. 가운데 흡입 살, 네 변의 바람 날개, 귀퉁이 표시등"""
    W = .475; c = "#eeeeeb"; t = .035; n = (4, 2, 1)[l]
    # 앞판: 둥근 귀, 아래로 갈수록 좁아지는 둘레
    o = lambda m, z: [(x, y, z) for x, y, *_ in outline(2*W-2*m, 2*W-2*m, max(.012, .045-m) if l < 2 else 0, n)]
    R = [o(0, 0), o(0, -.012), o(.012, -.028), o(.032, -t)] if l < 2 else [o(0, 0), o(.02, -t)]; k = len(R[0]); V = [p for r in R for p in r]
    b.raw(V, [[j*k+(i+1) % k, j*k+i, (j+1)*k+i, (j+1)*k+(i+1) % k] for j in range(len(R)-1) for i in range(k)], "plastic", c, 60)
    G, S0, S1 = .262, .300, .392; m = .032 if l < 2 else .02  # 흡입구 반폭, 바람길 안팎
    e = R[-1]; g = [(x, y, -t) for x, y in ((G, G), (-G, G), (-G, -G), (G, -G))]
    # 앞판의 평평한 면: 바람길 네 곳을 비우고 조각으로
    L = .285
    for a in range(4):
        with b.at((0, 0, 0), (0, 0, 90*a)):
            H = W-m; Q = lambda x0, y0, x1, y1, z=-t, mm="plastic", cc=c: b.quad((x0, y1, z), (x1, y1, z), (x1, y0, z), (x0, y0, z), mm, cc)
            Q(-G, -S0, G, -G); Q(-L, -H, L, -S1)
            pts = [(x, y) for x, y, _ in (o(m, 0) if l < 2 else o(.02, 0))]; far = [p for p in pts if p[0] > L-1e-6 and p[1] < -L+1e-6]; far.sort(key=lambda p: math.atan2(p[1], p[0]))
            poly = [(L, -L), (L, -H)]+[p for p in far if p[0] > L+1e-4 or p[1] > -H+1e-4]+[(H, -L)]; poly = [p for i, p in enumerate(poly) if i == 0 or (abs(p[0]-poly[i-1][0])+abs(p[1]-poly[i-1][1])) > 1e-5]
            b.raw([(x, y, -t) for x, y in poly], [list(range(len(poly)))[::-1]], "plastic", c); Q(-L, -S0, -G, -G); Q(G, -S0, L, -G)
            # 바람길: 어두운 속과 휜 날개
            if l < 2:
                zi = -t+.045; b.raw([(-L, -S1, -t), (L, -S1, -t), (L, -S0, -t), (-L, -S0, -t), (-L+.01, -S1+.012, zi), (L-.01, -S1+.012, zi), (L-.01, -S0-.004, zi), (-L+.01, -S0-.004, zi)], [[4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3], [7, 6, 5, 4]], "plastic", "#3a3c3d")
                w = [(-S0-.004, -t+.014), (-S0-.020, -t+.001), (-S0-.050, -t-.004), (-S1+.006, -t-.001)] if l == 0 else [(-S0-.005, -t+.010), (-S0-.035, -t-.004), (-S1+.006, -t-.001)]; q = len(w)
                b.raw([(s*(L-.005), y, z) for s in (-1, 1) for y, z in w], [[i, q+i, q+i+1, i+1] for i in range(q-1)], "plastic", "#f1f1ee", 60)
                if l == 0: b.raw([(s*(L-.005), w[-1][0], w[-1][1]+z) for s in (-1, 1) for z in (0, .004)], [[0, 1, 3, 2]], "plastic", "#dcdcd8", 60)
            else: Q(-L, -S1, L, -S0, -t, "plastic", "#c9cac8")
    # 흡입 살
    b.raw(g+[(x*.97, y*.97, -t+.010) for x, y, _ in g], [[(i+1) % 4, i, 4+i, 4+(i+1) % 4] for i in range(4)], "plastic", shade(c, .9)); h = G*.97; b.quad((-h, h, -t+.012), (h, h, -t+.012), (h, -h, -t+.012), (-h, -h, -t+.012), "plastic", "#6f7272" if l < 2 else "#b4b6b4")
    if l < 2:
        k = (15, 9)[l]
        for i in range(k): y = -h+(i+.5)*2*h/k; b.raw([(-h, y-h/k*.62, -t+.010), (h, y-h/k*.62, -t+.010), (h, y+h/k*.30, -t+.001), (-h, y+h/k*.30, -t+.001)], [[3, 2, 1, 0]], "plastic", "#e4e4e0")
        if l == 0:
            for x in (-.088, .088): b.box(.006, 2*h, .009, (x, 0, -t), mat="plastic", color="#e4e4e0", open="+z")
            b.box(.052, .016, .003, (.36, -.36, -t-.003), (0, 0, 45), "plastic", "#26282a"); b.box(.006, .005, .0035, (.352, -.352, -t-.0035), (0, 0, 45), "lamp", "#6fd08c")

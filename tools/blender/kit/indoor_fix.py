"""실내 묶음 indoor-fix: 천장과 벽 설비. 천장 물건은 원점이 천장 면(z=0)이고 아래(-Z)로 매달린다. 벽 물건은 벽 면이 y=0 이고 앞(-Y)으로 나온다."""
from indoor_lib import *
from indoor_desk import bx, BOTH
from indoor_atlas import UV
U = UV["indoor-fix"]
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
    b.raw(V, [[j*k+(i+1) % k, j*k+i, (j+1)*k+i, (j+1)*k+(i+1) % k] for j in range(len(R)-1) for i in range(k)], "blind", c, 60)
    G, S0, S1 = .262, .300, .392; m = .032 if l < 2 else .02  # 흡입구 반폭, 바람길 안팎
    e = R[-1]; g = [(x, y, -t) for x, y in ((G, G), (-G, G), (-G, -G), (G, -G))]
    # 앞판의 평평한 면: 바람길 네 곳을 비우고 조각으로
    L = .285
    for a in range(4):
        with b.at((0, 0, 0), (0, 0, 90*a)):
            H = W-m; Q = lambda x0, y0, x1, y1, z=-t, mm="blind", cc=c: b.quad((x0, y1, z), (x1, y1, z), (x1, y0, z), (x0, y0, z), mm, cc)
            Q(-G, -S0, G, -G); Q(-L, -H, L, -S1)
            pts = [(x, y) for x, y, _ in (o(m, 0) if l < 2 else o(.02, 0))]; far = [p for p in pts if p[0] > L-1e-6 and p[1] < -L+1e-6]; far.sort(key=lambda p: math.atan2(p[1], p[0]))
            poly = [(L, -L), (L, -H)]+[p for p in far if p[0] > L+1e-4 or p[1] > -H+1e-4]+[(H, -L)]; poly = [p for i, p in enumerate(poly) if i == 0 or (abs(p[0]-poly[i-1][0])+abs(p[1]-poly[i-1][1])) > 1e-5]
            b.raw([(x, y, -t) for x, y in poly], [list(range(len(poly)))[::-1]], "blind", c); Q(-L, -S0, -G, -G); Q(G, -S0, L, -G)
            # 바람길: 어두운 속과 휜 날개
            if l < 2:
                zi = -.003; b.raw([(-L, -S1, -t), (L, -S1, -t), (L, -S0, -t), (-L, -S0, -t), (-L+.01, -S1+.012, zi), (L-.01, -S1+.012, zi), (L-.01, -S0-.004, zi), (-L+.01, -S0-.004, zi)], [[4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3], [7, 6, 5, 4]], "plastic", "#3a3c3d")
                w = [(-S0-.004, -t+.014), (-S0-.020, -t+.001), (-S0-.050, -t-.004), (-S1+.006, -t-.001)] if l == 0 else [(-S0-.005, -t+.010), (-S0-.035, -t-.004), (-S1+.006, -t-.001)]; q = len(w)
                b.raw([(s*(L-.005), y, z) for s in (-1, 1) for y, z in w], [[i, q+i, q+i+1, i+1] for i in range(q-1)], "blind", "#f1f1ee", 60)
                if l == 0: b.raw([(s*(L-.005), w[-1][0], w[-1][1]+z) for s in (-1, 1) for z in (0, .004)], [[0, 1, 3, 2]], "plastic", "#dcdcd8", 60)
            else: Q(-L, -S1, L, -S0, -t, "plastic", "#c9cac8")
    # 흡입 살
    b.raw(g+[(x*.97, y*.97, -t+.010) for x, y, _ in g], [[(i+1) % 4, i, 4+i, 4+(i+1) % 4] for i in range(4)], "plastic", shade(c, .9)); h = G*.97; b.quad((-h, h, -t+.012), (h, h, -t+.012), (h, -h, -t+.012), (-h, -h, -t+.012), "plastic", "#6f7272" if l < 2 else "#b4b6b4")
    if l < 2:
        k = (15, 9)[l]
        for i in range(k): y = -h+(i+.5)*2*h/k; b.raw([(-h, y-h/k*.62, -t+.010), (h, y-h/k*.62, -t+.010), (h, y+h/k*.30, -t+.001), (-h, y+h/k*.30, -t+.001)], [[3, 2, 1, 0], [0, 1, 2, 3]], "blind", "#e4e4e0")
        if l == 0:
            for x in (-.088, .088): b.box(.006, 2*h, .009, (x, 0, -t), mat="blind", color="#e4e4e0", open="+z")
            b.box(.052, .016, .003, (.36, -.36, -t-.003), (0, 0, 45), "plastic", "#26282a"); b.box(.006, .005, .0035, (.352, -.352, -t-.0035), (0, 0, 45), "lamp", "#6fd08c")


@P("indoor-fix", "downlight", "XS", tint="빛나는 면 #fff3de(온백), #ffffff(주광)", use="천장 면. 지름 0.15 가 기준, s 0.6~1.4 로 크기를 바꾼다", ground=False, cast=False)
def _(b, l):
    """둥근 매입등: 지름 0.15, 흰 테와 깊이 들어간 반사갓"""
    n = (24, 14, 9)[l]; R = .075; disc = lambda r, z, m, c: b.raw([(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for i in range(n)], [list(range(n))[::-1]], m, c)
    if l == 2: _down(b, (R, -.0035), (R-.012, -.0025), n, "plastic", "#efefec"); disc(R-.012, -.0025, "lamp", TINT); return
    _down(b, (R, .001), (R, -.0035), n, "plastic", "#efefec"); _down(b, (R, -.0035), (R-.009, -.0050), n, "plastic", "#efefec"); _down(b, (R-.009, -.0050), (R-.014, -.0022), n, "alu", "#c9cccd"); _down(b, (R-.014, -.0022), (R-.024, -.0018), n, "alu", "#9ea2a4"); disc(R-.024, -.0018, "lamp", TINT)


def _down(b, a, c, n, mat, color, smooth=50):
    """아래를 보는 고리 띠: a(반지름, 높이)에서 안쪽 c 로"""
    V = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for r, z in (a, c) for i in range(n)]; b.raw(V, [[n+i, n+(i+1) % n, (i+1) % n, i] for i in range(n)] if c[0] < a[0] or c[1] > a[1] else [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], mat, color, smooth)


@P("indoor-fix", "light-tube", "S", tint="갓 #eef0ee(흰색), #cfd6d2(옛 연녹)", use="원점이 천장 면. 옛 강의실과 작업실. size [1,1,1]", ground=False)
def _(b, l):
    """옛 형광등 두 등: 1.28 x 0.28 흰 갓, 관 둘, 짧은 쇠기둥 둘로 천장에서 0.22 내려온다"""
    W, D, Z = 1.28, .28, -.22; c = TINT
    P_ = [(-.030, Z), (.030, Z), (.030, Z-.030), (D/2, Z-.062), (D/2, Z-.070), (.028, Z-.040), (-.028, Z-.040), (-D/2, Z-.070), (-D/2, Z-.062), (-.030, Z-.030)] if l < 2 else [(-.03, Z), (.03, Z), (D/2, Z-.066), (0, Z-.045), (-D/2, Z-.066)]
    ext(b, P_, "x", -W/2, W/2, mat="panel", color=c, smooth=20)
    for s in (-1, 1):
        rod(b, (-W/2+.035, s*.068, Z-.070), (W/2-.035, s*.068, Z-.070), .0145 if l < 2 else .016, (10, 6, 4)[l], "lamp", "#ffffff", False)
        for e in (-1, 1): b.box(.022, .034, .050, (e*(W/2-.024), s*.068, Z-.092), mat="plastic", color="#e9ebe8", bevel=.002 if l == 0 else 0)
        b.cyl(.008, -Z, (s*.38, 0, Z), mat="panel", color="#c9cccd", n=(8, 5, 4)[l], caps="none"); l < 2 and b.lathe([(.030, -.012), (.034, -.008), (.034, 0)], (14, 8)[l], (s*.38, 0, 0), mat="panel", color="#d9dbdb", caps="bottom")


@P("indoor-fix", "pendant-dome", "S", nominal=(1, 1.0, 1), stretch="xy", tint="갓 #2a2c2e(검정), #e9e7e1(흰색), #5f7568(녹색), #b56a3c(구리)", use="원점은 갓 아래 끝, size [1, 천장까지 거리, 1]. 식탁 위는 y 1.55 안팎", ground=False)
def _(b, l):
    """펜던트 등(반구 갓): 지름 0.38 쇠갓, 안쪽은 흰색, 검은 전선, 천장 덮개"""
    n = (28, 14, 8)[l]; b.anchor(.5, 0, .5); pr = [(.190, 0), (.188, .040), (.170, .092), (.130, .135), (.080, .158), (.034, .168), (.024, .200), (.012, .212)] if l == 0 else [(.190, 0), (.182, .062), (.140, .127), (.080, .157), (.032, .170), (.012, .212)] if l == 1 else [(.19, 0), (.13, .13), (.02, .19)]
    b.lathe(pr, n, mat="panel", color=TINT, caps="none", smooth=60); i_ = [(r-.0025, z-.001) for r, z in pr[:(6, 5, 2)[l]]]; _in(b, i_, n, "plastic", "#efece4"); l < 2 and b.lathe([(.190, 0), (.1875, 0)], n, mat="panel", color=TINT, caps="none")
    b.lathe([(.034, .055), (.044, .080), (.036, .115), (.018, .135)] if l < 2 else [(.045, .05), (.03, .12)], (12, 7, 5)[l], mat="lamp", color="#fff1d8", caps="bottom", smooth=80); _cord(b, l, .205)


def _in(b, prof, n, mat, color):
    """안쪽을 보는 면(갓의 속)"""
    k = len(prof); V = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for r, z in prof for i in range(n)]; b.raw(V, [[j*n+(i+1) % n, j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n] for j in range(k-1) for i in range(n)]+[[(k-1)*n+i for i in range(n)][::-1]], mat, color, 60)


def _cord(b, l, z0, r=.0026, c="#1d1e20"):
    """원점에서 z0 올라간 자리부터 천장까지 늘어나는 전선과 천장 덮개"""
    n = (6, 4, 3)[l]; V = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for z in (z0, -.02) for i in range(n)]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "plastic", c, 90, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n)
    b.anchor(.5, 1, .5); b.lathe([(.010, -.030), (.050, -.022), (.052, 0)] if l < 2 else [(.05, -.025), (.05, 0)], (16, 9, 5)[l], mat="panel", color=c, caps="bottom"); b.anchor(.5, 0, .5)


@P("indoor-fix", "pendant-globe", "S", nominal=(1, 1.0, 1), stretch="xy", tint="빛나는 유리 #fff2dc(전구색), #ffffff", use="원점은 유리공 아래 끝, size [1, 천장까지 거리, 1]", ground=False)
def _(b, l):
    """펜던트 등(젖빛 유리공): 지름 0.25, 황동빛 물림쇠, 검은 전선"""
    b.anchor(.5, 0, .5); n, m = ((20, 10), (12, 6), (7, 4))[l]; R = .125; b.lathe([(R*sin(pi*i/m), R-R*cos(pi*i/m)) for i in range(m+1)], n, mat="lamp", color=TINT, caps="none", smooth=90); b.lathe([(.034, 2*R-.012), (.034, 2*R+.012), (.014, 2*R+.030), (.010, 2*R+.050)] if l < 2 else [(.034, 2*R-.01), (.012, 2*R+.04)], (14, 8, 5)[l], mat="chrome", color="#b99a5e", caps="none"); _cord(b, l, 2*R+.045)


# ── 천장에 붙는 것 ─────────────────────────
@P("indoor-fix", "diffuser", "XS", use="천장 면. 0.60 각이 기준, s 0.5~1", ground=False, cast=False)
def _(b, l):
    """네모 디퓨저: 0.595 각, 겹친 네 단의 바람 살"""
    c = "#e9eae7"; k = (4, 3, 2)[l]; R = .2975; q = R*.16; st = (R-q)/k; ring = lambda a, z0, e, z1, cc: [b.raw([(-a, -a, z0), (a, -a, z0), (e, -e, z1), (-e, -e, z1)] if s == 0 else [(x*cos(pi/2*s)-y*sin(pi/2*s), x*sin(pi/2*s)+y*cos(pi/2*s), z) for x, y, z in ((-a, -a, z0), (a, -a, z0), (e, -e, z1), (-e, -e, z1))], [[3, 2, 1, 0]], "plastic", cc, 10) for s in range(4)]
    ring(R, .001, R, -.006, c); ring(R, -.006, R-.016, -.006, c)
    for i in range(k): a = R-.016-i*st; ring(a, -.014 if i else -.006, a-st*.62, -.002, c); ring(a-st*.62, -.0015, a-st, -.0015, "#4a4d4e"); i+1 < k and ring(a-st+.0005, -.0015, a-st, -.014, "#d5d6d3")
    b.quad((-q+.016, q-.016, -.012), (q-.016, q-.016, -.012), (q-.016, -q+.016, -.012), (-q+.016, -q+.016, -.012), "plastic", c)


@P("indoor-fix", "speaker-ceil", "XS", use="천장 면. s 로 지름 조절(기준 0.20)", ground=False, cast=False)
def _(b, l):
    """천장 매입 스피커: 지름 0.20 흰 구멍 철망"""
    n = (24, 14, 8)[l]; R = .100; _down(b, (R, .001), (R, -.005), n, "plastic", "#ecece8"); _down(b, (R, -.005), (R-.010, -.007), n, "plastic", "#ecece8")
    if l == 0:
        u = U["perf"]; g = .034
        for i in range(-3, 3):
            for j in range(-3, 3):
                q = [(i*g, j*g), ((i+1)*g, j*g), ((i+1)*g, (j+1)*g), (i*g, (j+1)*g)]; r = R-.009
                if min(math.hypot(*p) for p in q) >= r-.004: continue
                q = [(x*min(1, r/max(1e-6, math.hypot(x, y))), y*min(1, r/max(1e-6, math.hypot(x, y)))) for x, y in q]; b.quad(*[(x, y, -.0068) for x, y in (q[3], q[2], q[1], q[0])], "photo", "#ffffff", u)
    else: b.raw([((R-.009)*cos(2*pi*i/n), (R-.009)*sin(2*pi*i/n), -.0068) for i in range(n)], [list(range(n))[::-1]], "plastic", "#c4c6c3")


@P("indoor-fix", "smoke", "XS", use="천장 면", ground=False, cast=False)
def _(b, l):
    """연기 감지기: 지름 0.10, 높이 45mm, 둘레의 틈과 붉은 표시등"""
    n = (20, 11, 7)[l]; c = "#efefeb"; b.lathe([(.024, -.046), (.034, -.042), (.040, -.030), (.040, -.026)] if l < 2 else [(.03, -.045), (.045, -.02)], n, mat="plastic", color=c, caps="bottom"); l < 2 and b.lathe([(.036, -.026), (.036, -.020)], n, mat="dark", color="#2b2d2e", caps="none"); b.lathe([(.046, -.020), (.051, -.014), (.051, 0)] if l < 2 else [(.05, -.02), (.05, 0)], n, mat="plastic", color=c, caps="bottom")
    if l == 0: b.box(.005, .004, .003, (.028, 0, -.0465), mat="lamp", color="#d8403a", open="+z")


@P("indoor-fix", "sprinkler", "XS", use="천장 면. 3.2m 안팎 간격", ground=False, cast=False)
def _(b, l):
    """스프링클러 헤드: 흰 받침 지름 80, 놋쇠 몸통, 붉은 유리관, 톱니 살수판"""
    n = (18, 10, 6)[l]; b.lathe([(.016, -.010), (.034, -.008), (.040, 0)], n, mat="panel", color="#ececea", caps="bottom"); g = "#c2c5c6"
    if l == 2: b.cyl(.010, .040, (0, 0, -.050), mat="chrome", color=g, n=5, caps="bottom"); return
    b.cyl(.011, .014, (0, 0, -.024), mat="chrome", color=g, n=(8, 6)[l], caps="none"); [b.box(.004, .006, .030, (s*.010, 0, -.054), mat="chrome", color=g) for s in (-1, 1)]; b.cyl(.0022, .026, (0, 0, -.050), mat="glass", color="#c23a30", n=6, caps="none"); b.lathe([(.004, -.056), (.0165, -.0555), (.0165, -.0545), (.004, -.054)], (16, 8)[l], mat="chrome", color=g, caps="both")


@P("indoor-fix", "cctv-ceil", "XS", use="천장 면", ground=False, cast=False)
def _(b, l):
    """천장 돔 카메라: 지름 0.11, 흰 받침과 짙은 반구"""
    n = (20, 11, 7)[l]; b.lathe([(.050, -.030), (.055, -.026), (.056, 0)], n, mat="plastic", color="#ecebe7", caps="none"); R = .044; m = (6, 3, 2)[l]; b.lathe([(R*sin(pi/2*i/m), -.030-R*cos(pi/2*i/m)*.9) for i in range(m+1)], n, mat="glass", color="#1a1c1e", caps="none", smooth=90); _down(b, (.0505, -.030), (.043, -.031), n, "plastic", "#ecebe7")


@P("indoor-fix", "projector", "S", nominal=(1, .45, 1), stretch="xy", use="원점은 몸통 밑면, size [1, 천장까지 거리, 1]. 앞(+z)이 렌즈 쪽", ground=False)
def _(b, l):
    """천장 빔 프로젝터: 0.40 x 0.31 x 0.125 흰 몸통, 렌즈, 환기 살, 매다는 기둥과 받침쇠"""
    b.anchor(.5, 0, .5); k = .012 if l == 0 else 0; c = "#eceeed"; W, D, H = .40, .31, .125; body(b, W, D, [(.010, 0), (0, .012), (0, H-.018), (.014, H)] if l < 2 else [(0, 0), (0, H)], .035, (3, 1, 0)[l], (0, 0, 0), mat="plastic", color=c)
    b.lathe([(.047, 0), (.047, .012), (.040, .012), (.036, .004)] if l < 2 else [(.045, 0), (.045, .012)], (20, 11, 6)[l], (.095, -D/2, .064), (90, 0, 0), "plastic", "#2a2c2e", "none" if l < 2 else "top"); l < 2 and b.lathe([(.036, 0), (.030, .005), (0, .009)], (16, 9)[l], (.095, -D/2, .064), (90, 0, 0), "glass", "#1b2430", "none", smooth=90)
    if l == 0:
        for s in (-1, 1): [b.raw([(s*(W/2+.0004), y0, z0) for y0, z0 in ((-.09, .034+i*.013), (.09, .034+i*.013), (.09, .039+i*.013), (-.09, .039+i*.013))], [[0, 1, 2, 3][::s]], "dark", "#3b3e40") for i in range(5)]
        face(b, -.16, .045, -.02, .085, -D/2-.0004, "plastic", "#cfd2d2")
    if l < 2: b.box(.20, .16, .006, (0, 0, H+.018), mat="panel", color="#d9dbdb"); [b.box(.014, .014, .022, (x, y, H-.002), mat="panel", color="#c5c8c9") for x in (-.085, .085) for y in (-.065, .065)]
    n = (12, 7, 4)[l]; r = .019; V = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for z in (H+.022, -.004) for i in range(n)]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "panel", "#d9dbdb", 60, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n); b.anchor(.5, 1, .5); b.box(.12, .12, .006, (0, 0, -.006), mat="panel", color="#d9dbdb", bevel=.002 if l == 0 else 0)


# ── 벽: 판 ─────────────────────────
def frame4(b, l, w, d, mat, color, y0=0., miter=True):
    """벽 판의 테 넷(폭 w, 앞으로 d). 폭과 높이가 늘어난다"""
    k = .0015 if l == 0 else 0
    for az, s in ((0, 1), (1, -1)): z0, z1 = sorted((0, s*w)); ext(b, [(y0-d, z0+k), (y0-d+k, z0), (y0, z0), (y0, z1), (y0-d+k, z1), (y0-d, z1-k)] if k else [(y0-d, z0), (y0, z0), (y0, z1), (y0-d, z1)], "x", 0, 0, (0, az, .5), (1, az, .5), mat, color)
    for ax, s in ((0, 1), (1, -1)): x0, x1 = sorted((0, s*w)); ext(b, [(x0+k, y0-d), (x1-k, y0-d), (x1, y0-d+k), (x1, y0), (x0, y0), (x0, y0-d+k)] if k else [(x0, y0-d), (x1, y0-d), (x1, y0), (x0, y0)], "z", w, -w, (ax, 0, .5), (ax, 1, .5), mat, color, caps=False)


def pane(b, m, y, mat, color, z0=None, z1=None):
    """늘어나는 앞면 한 장. m 은 테에서 안으로"""
    A = lambda x, z: (x, z, .5); z0 = m if z0 is None else z0; z1 = m if z1 is None else z1; return b.raw([(m, y, z0), (-m, y, z0), (-m, y, -z1), (m, y, -z1)], [[0, 1, 2, 3]], mat, color, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])


@P("indoor-fix", "board", "S", nominal=(3.6, 1.2, 1), stretch="xy", tint="판 #2f4a3d(녹칠판), #f4f5f3(화이트보드), #33383a(흑판)", use="벽 면, 원점은 판 아래 끝(보통 y 0.90). size [폭 1.8~13, 1.2, 1]. 6m 가 넘으면 3.6 안팎으로 나눠 이어도 된다", ground="wall")
def _(b, l):
    """칠판과 화이트보드: 알루미늄 테 25mm, 아래 분필받이에 분필과 지우개. 판 색만 바꾼다"""
    frame4(b, l, .025, .022, "alu", ALU); pane(b, .024, -.014, "tile", TINT)
    P_ = [(-.022, -.004), (-.082, -.004), (-.086, .010), (-.083, .011), (-.079, -.001), (-.022, -.001)] if l == 0 else [(-.022, -.004), (-.085, -.004), (-.085, .006), (-.022, .000)]; ext(b, P_, "x", .05, -.05, *BOTH, "alu", ALU)
    if l == 0:
        b.anchor(.5, 0, .5)
        for x, c, w in ((-.34, "#f3f1ea", .075), (-.25, "#e7c95a", .050), (-.10, "#f3f1ea", .068), (.31, "#c96a5a", .042)): b.cyl(.0055, w, (x, -.055, .0045), (0, 90, 7), "paper", c, 7)
        b.box(.130, .048, .018, (.12, -.052, -.001), mat="fabric", color="#4a5560"); b.box(.130, .048, .014, (.12, -.052, .017), mat="wood", color="#b98d5f", bevel=.002)


@P("indoor-fix", "board-pin", "S", nominal=(1.8, 1.2, 1), stretch="xy", tint="천 #3f5f7f(파랑), #6f7f6a(녹회), #b99a72(코르크), #8d9194(회색)", use="벽 면, 원점은 아래 끝(보통 y 0.85). 종이는 yard 묶음의 papers-0~3 을 앞 0.02 에", ground="wall")
def _(b, l):
    """게시판: 천을 씌운 판과 알루미늄 테. 폭과 높이가 늘어난다"""
    frame4(b, l, .022, .018, "alu", ALU); pane(b, .021, -.012, "fabric", TINT)


@P("indoor-fix", "screen", "S", nominal=(2.4, 1.5, 1), stretch="xy", use="원점은 내려온 화면의 아래 막대, 위 통이 size[1] 높이에 붙는다. 화면 그림은 c.tex 판을 앞 0.012 에", ground="wall")
def _(b, l):
    """전동 스크린: 흰 천에 검은 테 40mm, 위 흰 통(높이 90mm), 아래 막대"""
    A = lambda x, z: (x, z, .5); y = -.055
    for ax, s in ((0, 1), (1, -1)):  # 검은 테는 네 조각, 천은 가운데
        x0, x1 = sorted((s*.02, s*.06)); b.raw([(x0, y, .012), (x1, y, .012), (x1, y, -.07), (x0, y, -.07)], [[0, 1, 2, 3]], "paper", "#17181a", anchors=[A(ax, 0), A(ax, 0), A(ax, 1), A(ax, 1)])
    for z0, z1, az, c in ((.012, .052, 0, "#17181a"), (-.21, -.07, 1, "#17181a")): b.raw([(.06, y, z0), (-.06, y, z0), (-.06, y, z1), (.06, y, z1)], [[0, 1, 2, 3]], "paper", c, anchors=[A(0, az), A(1, az), A(1, az), A(0, az)])
    b.raw([(.06, y, .052), (-.06, y, .052), (-.06, y, -.21), (.06, y, -.21)], [[0, 1, 2, 3]], "paper", "#f3f3f0", anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)]); b.raw([(.02, y+.001, .012), (-.02, y+.001, .012), (-.02, y+.001, -.07), (.02, y+.001, -.07)], [[3, 2, 1, 0]], "paper", "#2a2b2d", anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    k = .006 if l == 0 else 0; bx(b, y-.010, -.006, y+.010, .016, .015, -.015, mat="panel", color="#2a2c2e", bev=k*.5)
    P_ = [(-.100+k, -.090), (-.010, -.090), (-.010, 0), (-.100+k*2, 0), (-.100, -k*2), (-.100, -.090+k)] if k else [(-.100, -.090), (-.010, -.090), (-.010, 0), (-.100, 0)]; ext(b, P_, "x", -.02, .02, (0, 1, .5), (1, 1, .5), "panel", "#ecedeb")
    if l < 2: [(b.anchor(ax, 1, .5), b.box(.012, .096, .096, (s*-.026, -.055, -.093), mat="plastic", color="#d9dbda", bevel=k*.5)) for ax, s in ((0, 1), (1, -1))]


@P("indoor-fix", "tv", "S", nominal=(1.45, .83, 1), stretch="xy", use="벽 면, 원점은 화면 아래 끝. 65인치 [1.45,0.83,1], 75인치 [1.67,0.96,1]. 켜진 화면은 c.tex 판을 앞 0.062 에", ground="wall")
def _(b, l):
    """대형 모니터: 테 9mm, 두께 45mm, 벽걸이 틈. 폭과 높이가 늘어난다"""
    f = "#1b1c1e"; frame4(b, l, .010, .045, "plastic", f, -.014); pane(b, .0095, -.0555, "glass", "#101418")
    b.anchor(.5, .5, .5); b.box(.50, .014, .30, (0, -.007, -.15), mat="panel", color="#2a2c2e")


@P("indoor-fix", "exit-sign", "S", use="문 위 벽(y 2.2~2.4), 원점은 벽 면 가운데. 천장에 매달 때는 exit-hang", ground="wall")
def _(b, l):
    """비상구 유도등(벽): 0.40 x 0.21, 초록 바탕의 흰 문과 달려 나가는 초록 사람"""
    b.box(.408, .030, .218, (0, -.015, -.109), mat="plastic", color="#e6e7e4", bevel=.003 if l == 0 else 0); exit_face(b, l, -.0305)


@P("indoor-fix", "exit-hang", "S", nominal=(1, .30, 1), stretch="xy", use="복도 가운데. 원점은 판 아래 끝, size [1, 천장까지 거리, 1]. 앞뒤 두 면", ground=False)
def _(b, l):
    """비상구 유도등(천장): 양면 판과 매다는 기둥"""
    b.anchor(.5, 0, .5); b.box(.408, .034, .218, mat="plastic", color="#e6e7e4", bevel=.003 if l == 0 else 0)
    with b.at((0, 0, .109)): exit_face(b, l, -.0175)
    with b.at((0, 0, .109), (0, 0, 180)): exit_face(b, l, -.0175)
    n = (8, 5, 4)[l]; r = .007
    for s in (-1, 1): V = [(s*.12+r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for z in (.215, 0) for i in range(n)]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "panel", "#d9dbdb", 60, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n)
    b.anchor(.5, 1, .5); l < 2 and b.box(.30, .040, .008, (0, 0, -.008), mat="panel", color="#e6e7e4", bevel=.001)


GREEN, EWHITE = "#006b36", "#f6fbf6"
def exit_face(b, l, y):
    """표준 도안 꼴: 흰 문 자리와 바닥으로 번진 빛, 그 안에 왼쪽으로 달려 나가는 초록 사람. 모두 빛나는 면"""
    face(b, -.198, -.103, .198, .103, y, "lamp", GREEN); q = lambda P_, c, e: b.raw([(x*.001, y-e, z*.001) for x, z in P_], [list(range(len(P_)))], "lamp", c)
    q([(-58, -78), (74, -78), (52, -62), (52, 82), (-58, 82)], EWHITE, .0005)
    if l == 2: q([(-30, -50), (20, -50), (30, 30), (-10, 50)], GREEN, .0011); return
    n = (12, 7)[l]; q([(-12+13*cos(2*pi*i/n), 56+13*sin(2*pi*i/n)) for i in range(n)], GREEN, .0010)      # 머리
    S = [[(-18, 38), (2, 40), (28, 2), (20, -8), (4, -10), (-4, 8)],                                      # 몸통
         [(-18, 38), (-6, 28), (-30, 12), (-44, 22), (-49, 14), (-31, 0), (-10, 14)][:6],                 # 앞팔
         [(-2, 40), (22, 34), (40, 14), (33, 8), (18, 25), (2, 30)],                                      # 뒷팔
         [(4, -10), (20, -8), (0, -22), (-10, -34), (-16, -58), (-34, -58), (-34, -50), (-25, -50), (-22, -30), (-14, -16)],  # 앞다리
         [(18, -10), (28, 2), (44, -30), (62, -36), (59, -45), (38, -40), (33, -34)]]                     # 뒷다리
    for k, p in enumerate(S):
        A = sum(p[i][0]*p[(i+1) % len(p)][1]-p[(i+1) % len(p)][0]*p[i][1] for i in range(len(p))); q(p if A > 0 else p[::-1], GREEN, .0010+.00004*k)
    if l == 0:  # 글자는 네모 획으로: EXIT
        x0, z0, h, w = 92, -17, 34, 6; R = lambda a, c, d, e: q([(a, c), (d, c), (d, e), (a, e)], EWHITE, .0006)
        for a, c, d, e in ((0, 0, w, h), (w, 0, 19, w), (w, h/2-w/2, 17, h/2+w/2), (w, h-w, 19, h), (52, 0, 52+w, h), (71, 0, 71+w, h-w), (63, h-w, 85, h)): R(x0+a, z0+c, x0+d, z0+e)
        for p in ([(24, 0), (31, 0), (47, h), (40, h)], [(40, 0), (47, 0), (31, h), (24, h)]): q([(x0+a, z0+c) for a, c in p], EWHITE, .0006)
    else: face(b, .092, -.017, .177, .017, y-.0006, "lamp", "#9fd3b8")


@P("indoor-fix", "hydrant-box", "S", tint="함 #c9cccd(스테인리스), #e4e0d4(미색), #b3261e(빨강)", use="복도 벽 면, 원점은 바닥(함은 0.12 떠 있다). 한 층에 25m 안쪽마다", ground="wall")
def _(b, l):
    """옥내소화전함: 0.65 x 1.20 x 0.18(벽에서 0.18), 문과 글자판, 위에 붉은 표시등과 발신기, 경종"""
    k = .004 if l == 0 else 0; D = .18; f = -D; z0 = .12; b.box(.65, D, 1.20, (0, -D/2, z0), mat="panel", color=TINT, bevel=k)
    b.box(.610, .012, .840, (0, f-.002, z0+.020), mat="panel", color=TINT, bevel=k, open="+y"); face(b, -.16, z0+.52, .16, z0+.62, f-.0086, "sign", "#ffffff", U["hydrant"])
    if l < 2: b.box(.016, .016, .110, (.268, f-.014, z0+.39), mat="chrome", color=CHROME, bevel=k*.5); groove(b, -.309, z0+.885, .309, z0+1.180, f-.0004, .003, "#5d6163"); [b.cyl(.006, .06, (-.309, f-.003, z0+q), mat="stainless", color=STEEL, n=6) for q in (.10, .72)]
    n = (18, 10, 6)[l]; z = z0+1.035
    b.lathe([(.034, 0), (.036, .010), (.030, .034), (.014, .044), (0, .046)] if l < 2 else [(.036, 0), (0, .045)], n, (0, f, z+.065), (90, 0, 0), "lamp", "#e2342c", "none", smooth=70)          # 표시등
    b.lathe([(.052, 0), (.052, .006), (.044, .010)], n, (-.17, f, z), (90, 0, 0), "plastic", "#b3261e", "top"); b.lathe([(.020, 0), (.020, .013)], n, (-.17, f, z), (90, 0, 0), "plastic", "#f0efe9", "top")   # 발신기
    b.lathe([(.050, 0), (.050, .010), (.040, .030), (0, .036)] if l < 2 else [(.05, 0), (.03, .03)], n, (.17, f, z), (90, 0, 0), "panel", "#b3261e", "none" if l < 2 else "top", smooth=50)                 # 경종


@P("indoor-fix", "extinguisher", "S", use="소화전함 옆이나 문가 바닥. 앞이 글자판", ground=True)
def _(b, l):
    """소화기 3.3kg: 붉은 통 지름 0.135, 높이 0.47, 손잡이와 호스, 노란 받침대"""
    n = (18, 10, 6)[l]; r = "#b8241c"; b.lathe([(.066, .030), (.0675, .040), (.0675, .345), (.058, .372), (.030, .388), (.020, .392), (.020, .405)] if l < 2 else [(.0675, .03), (.0675, .35), (.02, .39)], n, mat="panel", color=r, caps="both", smooth=50)
    b.lathe([(.100, 0), (.100, .022), (.088, .026)] if l < 2 else [(.10, 0), (.095, .024)], n, mat="plastic", color="#d9b52c", caps="top")
    m = 9 if l == 0 else 5; a0 = 210; V = [(.0682*cos(rad(a0+120*i/m)), .0682*sin(rad(a0+120*i/m)), z) for z in (.130, .300) for i in range(m+1)]; u = U["ext"]; k = m+1
    b.raw(V, [[i, i+1, k+i+1, k+i] for i in range(m)], "sign", "#ffffff", 80, uv=[[(u[0]+(u[2]-u[0])*i/m, u[1]), (u[0]+(u[2]-u[0])*(i+1)/m, u[1]), (u[0]+(u[2]-u[0])*(i+1)/m, u[3]), (u[0]+(u[2]-u[0])*i/m, u[3])] for i in range(m)]) if l < 2 else None
    b.box(.026, .040, .030, (0, 0, .402), mat="chrome", color="#b9bcbd", bevel=.003 if l == 0 else 0)
    if l < 2: bar(b, (0, .012, .434), (0, -.125, .452), .020, .006, "panel", "#26282a"); bar(b, (0, .012, .428), (0, -.110, .408), .018, .005, "panel", "#26282a"); b.lathe([(.014, 0), (.014, .012)], (12, 7)[l], (.013, 0, .417), (0, 90, 0), "chrome", "#d9dcdd", "top")
    b.tube(spline([(-.014, 0, .416), (-.070, .010, .405), (-.092, .012, .33), (-.082, .008, .20), (-.074, .004, .125)], (4, 2, 1)[l]), .0085, (6, 4, 3)[l], "rubber", "#1c1d1f"); l < 2 and b.lathe([(.0085, 0), (.015, .055)], (9, 6)[l], (-.0735, .004, .125), (180, 0, 0), "plastic", "#1c1d1f", "top")
    if l == 0: b.lathe([(.008, 0), (.008, .003)], 10, (0, .004, .4335), (0, 0, 0), "chrome", "#c9a24a", "top")


@P("indoor-fix", "clock", "XS", tint="테 #232527(검정), #e9e9e6(흰색), #b9bdbf(은색)", use="벽 면, 원점은 시계 가운데(보통 y 2.2). s 로 크기 조절", ground="wall")
def _(b, l):
    """둥근 벽시계: 지름 0.33, 흰 판에 눈금, 10시 9분을 가리키는 바늘, 유리"""
    n = (36, 18, 11)[l]; R = .165; b.lathe([(R, 0), (R, .024), (R-.004, .030), (R-.013, .030), (R-.015, .016)] if l < 2 else [(R, 0), (R-.005, .03)], n, (0, 0, 0), (90, 0, 0), "plastic", TINT, "none"); r = R-.0145 if l < 2 else R-.005; y = -.0155 if l < 2 else -.030; u = U["clock"]; cx, cz = (u[0]+u[2])/2, (u[1]+u[3])/2; du, dv = (u[2]-u[0])/2, (u[3]-u[1])/2
    b.raw([(r*cos(2*pi*i/n), y, r*sin(2*pi*i/n)) for i in range(n)], [list(range(n))], "photo", "#ffffff", uv=[[(cx+du*cos(2*pi*i/n), cz+dv*sin(2*pi*i/n)) for i in range(n)]])
    if l < 2:
        for a, L_, w, e in ((90-304.5, .072, .0045, .003), (90-54, .108, .0032, .0045)):
            with b.at((0, y-e, 0), (0, -a, 0)): b.raw([(-.018, 0, -w), (L_, 0, -w*.5), (L_, 0, w*.5), (-.018, 0, w)], [[0, 1, 2, 3]], "plastic", "#1c1d1f")
        b.cyl(.006, .008, (0, y, 0), (90, 0, 0), "plastic", "#1c1d1f", (10, 6)[l], caps="top")


def wallplate(id, w, h, doc, use):
    @P("indoor-fix", id, "XS", use=use, ground="wall", cast=False)
    def _(b, l):
        body(b, w, h, [(0, 0), (.0, .005), (.004, .009)] if l < 2 else [(0, 0), (0, .008)], .006 if l == 0 else 0, 2 if l == 0 else 0, (0, 0, 0), (90, 0, 0), "plastic", "#f0efeb", "none"); m = .004 if l < 2 else 0; face(b, -w/2+m, -h/2+m, w/2-m, h/2-m, -.009 if l < 2 else -.008, "sign", "#ffffff", U[id])
    _.__doc__ = doc; INFO[id]["doc"] = doc


wallplate("outlet", .120, .074, "벽 콘센트 두 구: 0.12 x 0.074", "벽 면, 원점은 판 가운데(보통 y 0.30)")
wallplate("switch", .074, .120, "벽 스위치 세 줄: 0.074 x 0.12", "문 손잡이 쪽 벽, 원점은 판 가운데(보통 y 1.20)")
wallplate("thermostat", .090, .120, "냉난방 조절기: 0.09 x 0.12, 작은 화면과 단추", "스위치 옆, 원점은 판 가운데(보통 y 1.35)")


@P("indoor-fix", "speaker-wall", "XS", tint="몸통 #232527(검정), #e9e9e6(흰색)", use="앞벽 위 양쪽(y 2.2~2.6), 원점은 벽 면 가운데. 아래로 숙이려면 tilt [0.2,0]", ground="wall")
def _(b, l):
    """벽 스피커: 0.25 x 0.40 x 0.22, 앞 철망, 벽 받침쇠"""
    k = .010 if l == 0 else 0; b.box(.25, .205, .40, (0, -.150, -.20), mat="plastic", color=TINT, bevel=k); b.box(.228, .006, .376, (0, -.2545, -.188), mat="fabric", color="@#8a8a8a", bevel=.002 if l == 0 else 0, open="+y"); b.box(.05, .05, .12, (0, -.025, -.06), mat="panel", color=CHAR); l < 2 and b.box(.030, .003, .010, (0, -.2585, -.175), mat="alu", color=ALU)


@P("indoor-fix", "aed", "S", use="로비 벽, 원점은 함 가운데(보통 y 1.25)", ground="wall")
def _(b, l):
    """자동심장충격기 보관함: 0.38 x 0.42 x 0.18 흰 함, 유리창, 붉은 표지"""
    k = .006 if l == 0 else 0; b.box(.38, .17, .42, (0, -.085, -.21), mat="panel", color="#eeefec", bevel=k); f = -.1705; b.box(.330, .008, .250, (0, f-.001, -.185), mat="plastic", color="#d9dbd9", bevel=.002 if l == 0 else 0, open="+y"); face(b, -.148, -.170, .148, .050, f-.0055, "glass", "#26302f"); face(b, -.150, .082, .150, .195, f-.0006, "sign", "#ffffff", U["aed"]); face(b, -.095, -.135, .095, .015, f-.0060, "plastic", "#c23a30"); l < 2 and b.box(.05, .012, .010, (0, f-.008, .056), mat="plastic", color="#3a3d40")


@P("indoor-fix", "duct-round", "XS", nominal=(3, .30, .30), stretch="x", tint="#c3c8ca(아연), #e6e7e4(흰 칠), #2a2c2e(검은 칠)", use="천장이 드러난 방. 원점은 관 가운데. size [길이, 지름/0.30, 지름/0.30]", ground=False)
def _(b, l):
    """둥근 덕트: 나선 이음 자국과 양 끝 이음띠, 매다는 띠쇠"""
    n = (20, 12, 7)[l]; R = .15; P_ = [(R*cos(2*pi*i/n), R*sin(2*pi*i/n)) for i in range(n)]; ext(b, P_, "x", 0, 0, *BOTH, "panel", TINT, caps=False, smooth=60)
    if l < 2:
        for f in ([i/12 for i in range(1, 12)] if l == 0 else ()): ext(b, [(y*1.012, z*1.012) for y, z in P_], "x", -.004, .004, (f, 0, .5), (f, 0, .5), "panel", "@#d9d9d9", caps=False, smooth=60)
        for ax, s in ((0, 1), (1, -1)): ext(b, [(y*1.03, z*1.03) for y, z in P_], "x", 0, s*.035, (ax, 0, .5), (ax, 0, .5), "panel", TINT, smooth=60)


@P("indoor-fix", "cable-tray", "S", nominal=(3, .10, .30), stretch="x", use="천장이 드러난 방, 천장에서 0.3 아래. 원점은 바닥판 가운데", ground=False)
def _(b, l):
    """천장 전선 트레이: 폭 0.30, 사다리꼴 살과 전선 다발, 가는 관 둘"""
    g = "#b9bdbf"
    for s in (-1, 1): ext(b, [(s*.150, 0), (s*.130, 0), (s*.130, .002), (s*.148, .002), (s*.148, .080), (s*.150, .080)] if l < 2 else [(s*.150, 0), (s*.146, 0), (s*.146, .08), (s*.150, .08)], "x", 0, 0, *BOTH, "panel", g)
    for f in [(i+.5)/(12, 6, 3)[l] for i in range((12, 6, 3)[l])]: b.anchor(f, 0, .5); b.box(.022, .29, .012, (0, 0, .002), mat="panel", color=g, open="-z" if l else "")
    for y, r, c in ((-.085, .014, "#26282a"), (-.050, .011, "#2f4d78"), (-.020, .013, "#26282a"), (.015, .010, "#c9cbc8"), (.050, .014, "#26282a"), (.090, .012, "#8a8d8f"))[:: 1 if l < 2 else 3]: n = (8, 5, 3)[l]; ext(b, [(y+r*cos(2*pi*i/n), .014+r+r*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, *BOTH, "rubber", c, smooth=60)
    for y in (.200, .245): n = (10, 6, 4)[l]; ext(b, [(y+.014*cos(2*pi*i/n), .030+.014*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, *BOTH, "panel", "#d3d5d3", smooth=60)
    if l < 2: [(b.anchor(f, 0, .5), [b.cyl(.004, .30, (0, y, .0), mat="panel", color="#9ea2a4", n=(6, 4)[l], caps="none") for y in (-.160, .262)], b.box(.030, .44, .012, (0, .050, -.013), mat="panel", color="#9ea2a4")) for f in (.12, .88)]


@P("indoor-fix", "fcu", "S", nominal=(1.4, .62, .24), stretch="x", tint="칠 #dedcd3(미색), #e9e9e6(흰색)", use="창 밑 벽(뒷면 z=-0.12). size[0] 1.0~2.4", ground=True)
def _(b, l):
    """창 밑 냉난방 상자(팬코일): 깊이 0.24, 높이 0.62, 윗면 바람 살, 아래 흡입 틈"""
    k = .006 if l == 0 else 0; bx(b, -.12, .060, .12, .62, 0, 0, color=TINT, bev=k); bx(b, -.10, 0, .11, .062, .02, -.02, mat="dark", color="#2b2d2f", caps=False)
    A = lambda f: (f, 0, .5); b.raw([(.06, -.085, .6206), (-.06, -.085, .6206), (-.06, .040, .6206), (.06, .040, .6206)], [[0, 1, 2, 3]], "dark", "#2f3233", anchors=[A(0), A(1), A(1), A(0)])
    if l < 2: [bx(b, y, .618, y+.006, .6245, .06, -.06, color="@#ececec", caps=False) for y in [-.078+i*(.0165 if l == 0 else .029) for i in range((7, 4)[l])]]; bx(b, -.1212, .300, -.1196, .303, .01, -.01, mat="dark", color="#8a8a84", caps=False); b.anchor(1, 0, .5); b.box(.060, .004, .060, (-.12, -.121, .50), mat="plastic", color="#d3d5d2", bevel=.001)


@P("indoor-fix", "duct-rect", "XS", nominal=(3, .30, .50), stretch="xyz", tint="#c3c8ca(아연), #e6e7e4(흰 칠), #2a2c2e(검은 칠)", use="천장이 드러난 방. 원점은 덕트 바닥 가운데. size [길이, 높이, 폭]", ground=False)
def _(b, l):
    """네모 덕트: 네 군데 플랜지 이음, 옆면의 보강 줄"""
    c = TINT; Z = lambda y, z, az, ay: (y, z, az, ay)
    def box_(f0, f1, o0, o1, m, col, caps):
        R = [(m*-1, -m, 0, 0), (m, -m, 0, 1), (m, m, 1, 1), (-m, m, 1, 0)]; V = [(o0, y, z) for y, z, *_ in R]+[(o1, y, z) for y, z, *_ in R]; A = [(f0, az, ay) for *_, az, ay in R]+[(f1, az, ay) for *_, az, ay in R]
        b.raw(V, [[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)][:: 1]+([[3, 2, 1, 0], [4, 5, 6, 7]] if caps else []), "panel", col, 20, anchors=A)
    box_(0, 1, 0, 0, 0, c, True)
    for f in ((0, 1/3, 2/3, 1) if l < 2 else (0, 1)): o = .012 if f == 0 else -.012 if f == 1 else 0; box_(f, f, o-.012, o+.012, .018, "@#dcdcdc", True)

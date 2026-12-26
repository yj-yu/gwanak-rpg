"""71-2동 포스코스포츠센터 수영장(3층)과 전망대(4층) 부품(묶음 in-art-pool). in_art.py 가 부른다.
근거: 센터 층별 시설 사진, 대학신문 2024.7 재개관 기사, 2024 개수 공사 준공 사진(볼트 지붕의 두 가지 아치와 당김대, 큰 덕트, 빨강 노랑 파랑 레인 줄, 수영복 모양 깃발, 유리 난간).
볼트는 반폭 14.6m, 높이 10.2m 의 타원 반쪽으로 셈했다(추정). 아치 사이 2.7m."""
from indoor_lib import *

G = "in-art-pool"
N3 = lambda b, *n: n[b.lod]
VW, VH = 14.6, 10.2
WH = "#e9ebe6"
def E(t, d=0):
    """볼트 단면: t 0(오른쪽 바닥)~180(왼쪽 바닥), d 는 안쪽으로 들인 거리"""
    c, s = cos(rad(t)), sin(rad(t)); n = Vector((c/VW, s/VH)).normalized(); return (VW*c-n.x*d, VH*s-n.y*d)


def arch(b, prof, n, mat="panel", color=WH, caps=False, t0=0, t1=180):
    """단면(들인 거리, 앞뒤 거리)을 볼트를 따라 민다"""
    V, F, k = [], [], len(prof)
    for i in range(n+1):
        t = t0+(t1-t0)*i/n
        for d, y in prof: x, z = E(t, d); V.append((x, y, max(z, 0) if 0 < t < 180 else 0))
    for i in range(n):
        for j in range(k): F.append([i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j])
    b.raw(V, F, mat, color, 40)


def ring_down(prof):  # 안쪽에서 볼 때 바깥으로 도는 순서
    return prof[::-1]


@P(G, "arch-deep", "L", use="볼트의 굵은 아치. 원점은 바닥 가운데(폭 29.2, 높이 10.2). 5.4m 마다", ground=False, far=120)
def arch_deep(b, l):
    """볼트 지붕의 깊은 아치보(깊이 0.62m)와 수평 당김대, 짧은 기둥 둘"""
    n = N3(b, 40, 26, 16); w = .13
    prof = [(-.02, -w), (-.02, w), (.56, w), (.56, w+.05), (.62, w+.05), (.62, -w-.05), (.56, -w-.05), (.56, -w)] if l < 2 else [(-.02, -w), (-.02, w), (.62, w), (.62, -w)]
    arch(b, ring_down(prof), n); r = N3(b, 10, 7, 4); X, Z = 6.3, 6.75; k = dict(mat="panel", color=WH)
    rod(b, (-X, 0, Z), (X, 0, Z), .035, r, "panel", WH, False); top = VH*math.sqrt(1-(X/VW)**2)-.62
    for s in (-1, 1):
        x, z = E(13, .5); rod(b, (s*X, 0, Z), (s*x, 0, z), .035, r, "panel", WH, False); rod(b, (s*X, 0, Z-.04), (s*X, 0, top+.05), .060, r, "panel", WH, l < 2)
        if l < 2: b.lathe([(.05, -.10), (.085, -.05), (.085, .05), (.05, .10)], N3(b, 12, 8), (s*X, 0, Z), **k); b.box(.30, .16, .02, (s*X, 0, top+.03), **k); b.box(.55, .42, .03, (s*(VW-.30), 0, 0), mat="stainless", color="#b9bec1", open="-z")


@P(G, "arch-twin", "L", use="볼트의 얇은 겹 아치. 깊은 아치 사이 가운데", ground=False, far=120)
def arch_twin(b, l):
    """볼트 지붕의 얇은 겹 아치: ㄷ자 두 줄(깊이 0.24m), 가운데 어두운 틈"""
    n = N3(b, 40, 26, 16)
    for s in (-1, 1):
        a, c = sorted((s*.07, s*.15)); arch(b, ring_down([(-.02, a), (-.02, c), (.24, c), (.24, a)]), n)
    if l < 2: arch(b, ring_down([(.05, -.07), (.05, .07), (.06, .07), (.06, -.07)]), n, "dark", "#3a3d3f")
    if l < 2:
        for t in range(6, 175, 12): x, z = E(t, .12); b.box(.03, .16, .20, (x, 0, z), (0, 90-t, 0), mat="panel", color=WH, center=True)


@P(G, "vault-side", "L", use="볼트 안벽 한 칸(길이 2.7m), 양쪽 바닥에서 천창 가장자리(중심각 61도)까지. 원점은 바닥 가운데", ground=False, far=120, cast=False)
def vault_side(b, l):
    """볼트 안쪽의 흰 가로 골 금속판 한 칸(골 간격 0.24m)"""
    Y = 1.352; m = N3(b, 44, 22, 1)
    for s in (-1, 1):
        P_ = []
        if l < 2:
            for i in range(m):
                a, c = 61*i/m, 61*(i+1)/m; e = c-a; P_ += [(a, 0), (a+e*.55, 0), (a+e*.65, .032 if l == 0 else .03), (a+e*.90, .032 if l == 0 else .03)]
            P_.append((61, 0))
        else: P_ = [(61*i/9, 0) for i in range(10)]
        V, F = [], []
        for t, d in P_:
            x, z = E(t, d); V += [(s*x, -Y, max(z, 0)), (s*x, Y, max(z, 0))]
        for i in range(len(P_)-1): q = [2*i, 2*i+2, 2*i+3, 2*i+1]; F.append(q if s > 0 else q[::-1])
        b.raw(V, F, "panel", "#e4e7e1", 20 if l < 2 else 60)


@P(G, "vault-grid", "M", use="천창 흰 격자 한 칸(길이 2.7m, 중심각 61~119도, 가로 10칸 x 세로 2칸). 유리는 방에서 따로 붙인다", ground=False, far=120)
def vault_grid(b, l):
    """볼트 가운데 천창의 흰 격자틀"""
    n = 10; T = [61+58*i/n for i in range(n+1)]; w = .035 if l < 2 else .05
    for t in T:
        for q in (0,):
            (x0, z0), (x1, z1) = E(t, .10), E(t, 0); u = Vector((x1-x0, z1-z0)).normalized(); p = Vector((-u.y, u.x))*w; A = [(x0-p.x, z0-p.y), (x0+p.x, z0+p.y), (x1+p.x, z1+p.y), (x1-p.x, z1-p.y)]
            V = [(x, y, z) for y in (-1.35, 1.35) for x, z in A]; b.raw(V, [[0, 4, 5, 1], [1, 5, 6, 2], [3, 7, 4, 0]], "panel", "#f0f2ee")
    for y in ((-1.35, -.45, .45, 1.35) if l < 2 else (-1.35, 0, 1.35)):
        for i in range(n):
            (x0, z0), (x1, z1), (x2, z2), (x3, z3) = E(T[i], .08), E(T[i+1], .08), E(T[i+1], 0), E(T[i], 0); V = [(x, yy, z) for yy in (y-.03, y+.03) for x, z in ((x0, z0), (x1, z1), (x2, z2), (x3, z3))]; b.raw(V, [[0, 4, 5, 1], [0, 1, 2, 3], [5, 4, 7, 6]], "panel", "#f0f2ee")


@P(G, "duct-white", "M", use="큰 둥근 덕트 2.7m 토막(지름 0.90). 원점이 토막 가운데 축. x 방향으로 잇는다(볼트 길이 방향은 yaw 1.571)", ground=False, far=100)
def duct_white(b, l):
    """흰 둥근 환기 덕트(지름 90cm)와 이음 테, 매다는 띠"""
    n = N3(b, 24, 14, 8); b.cyl(.45, 2.7, (-1.35, 0, 0), (0, 90, 0), "panel", "#e3e5e0", n, caps="none")
    if l < 2:
        for x in (-1.32, -.42, .48): b.lathe([(.45, -.02), (.472, -.018), (.472, .018), (.45, .02)], n, (x, 0, 0), (0, 90, 0), "panel", "#dadcd7", "none")
        for x in (-.90, .90): b.lathe([(.452, -.025), (.458, -.025), (.458, .025), (.452, .025)], n, (x, 0, 0), (0, 90, 0), "galv", "#aeb3b5", "none"); rod(b, (x, 0, .45), (x, 0, 1.2), .008, N3(b, 6, 4), "galv", "#aeb3b5", False)


@P(G, "duct-galv", "M", use="네모 아연 덕트 2.7m 토막(폭 0.70, 높이 0.45). 노즐은 앞(+z) 아래", ground=False, far=100)
def duct_galv(b, l):
    """네모 아연 덕트와 검은 둥근 노즐 하나"""
    k = dict(mat="galv", color="#aab0b2"); b.box(2.7, .70, .45, (0, 0, -.225), open="-x+x", **k)
    if l < 2:
        for x in (-1.33, 0): b.box(.05, .76, .51, (x, 0, -.255), **k)
    with b.at((.55, -.35, -.05), (115, 0, 0)): b.lathe([(.15, 0), (.15, .06), (.125, .10), (.115, .19), (.095, .19), (.10, .08)], N3(b, 16, 9, 6), mat="plastic", color="#17181a", caps="none", smooth=60); b.lathe([(.10, .08), (0, .08)], N3(b, 16, 9, 6), mat="dark", color="#050506", caps="none")


@P(G, "duct-slim", "S", use="가는 은색 덕트 2.7m 토막(지름 0.36). 노즐 셋은 앞(+z) 아래", ground=False, far=100)
def duct_slim(b, l):
    """2024년에 생긴 은색 가는 덕트와 작은 노즐"""
    n = N3(b, 18, 11, 7); b.cyl(.18, 2.7, (-1.35, 0, 0), (0, 90, 0), "galv", "#c3c8ca", n, caps="none")
    if l < 2:
        for x in (-1.33, .02): b.lathe([(.18, -.015), (.192, -.012), (.192, .012), (.18, .015)], n, (x, 0, 0), (0, 90, 0), "galv", "#b3b8ba", "none")
        for x in (-.9, 0, .9):
            with b.at((x, 0, 0), (125, 0, 0)): b.lathe([(.055, .17), (.050, .235), (.040, .235), (.042, .19)], N3(b, 10, 6), mat="plastic", color="#d9dcda", caps="none", smooth=60)


@P(G, "flood-light", "S", use="아치에 매다는 투광등. 원점이 매다는 점, 앞이 +z 로 40도 숙였다", ground=False, far=80)
def flood_light(b, l):
    """투광등(폭 0.42m)과 ㄷ자 걸이"""
    for s in (-1, 1): b.box(.006, .035, .30, (s*.225, 0, -.30), mat="panel", color="#8d9194")
    b.box(.456, .035, .006, (0, 0, -.006), mat="panel", color="#8d9194")
    with b.at((0, 0, -.27), (40, 0, 0)):
        b.box(.42, .10, .34, (0, .03, -.17), mat="panel", color="#7f8487", bevel=.008); face(b, -.185, -.145, .185, .145, -.0215, "lamp", "#fffaf0")
        if l == 0:
            for i in range(7): b.box(.36, .05, .008, (0, .10, -.13+.043*i), mat="panel", color="#73787b", open="-y")


@P(G, "lane-float", "S", tint="빨강 #c8262b, 노랑 #e9c22c, 파랑 #1f5fae", use="레인 줄 0.5m 토막, x 방향(레인 방향은 yaw 1.571). 원점이 물 높이", ground=False, far=70, cast=False)
def lane_float(b, l):
    """물결막이 레인 줄 토막(지름 11cm, 원판 열 장)"""
    r = .054; k = 10
    if l == 0:
        for i in range(k): b.lathe([(.016, .003), (r*.80, .004), (r, .013), (r, .034), (r*.80, .043), (.016, .045)], 9, (-.25+.05*i, 0, .008), (0, 90, 0), "plastic", TINT, "none", smooth=50)
        rod(b, (-.25, 0, .008), (.25, 0, .008), .006, 4, "stainless", "#9a9ea1", False)
    elif l == 1: b.lathe([q for i in range(5) for q in ((r, .1*i+.004), (r, .1*i+.070), (r*.55, .1*i+.085))]+[(r, .5)], 6, (-.25, 0, .008), (0, 90, 0), "plastic", TINT, "none", smooth=40)
    else: b.lathe([(r*.94, 0), (r*.94, .5)], 5, (-.25, 0, .008), (0, 90, 0), "plastic", TINT, "none", smooth=90)


@P(G, "flag-swim", "XS", tint="파랑 #1f5fae, 흰색 #f2f2ee", use="배영 깃발 한 장(수영복 모양). 원점이 줄, 아래로 0.42m. 0.62m 간격", ground=False, far=70, cast=False)
def flag_swim(b, l):
    """수영복 모양 배영 깃발"""
    h = [(.07, 0), (.10, 0), (.085, -.09), (.13, -.17), (.105, -.26), (.135, -.33), (.05, -.42)] if l < 2 else [(.09, 0), (.12, -.17), (.13, -.33), (.05, -.42)]; P_ = h+[(-x, z) for x, z in h[::-1]]
    if l < 2: P_ = [(.03, -.075)]+P_[:len(h)]+P_[len(h):]+[(-.03, -.075)]
    F = list(range(len(P_))); V = [(x, .010*sin(14*z+6*x), z) for x, z in P_]
    if l < 2:
        n = len(P_); m = n//2; F = [[i, n-1-i, n-2-i, i+1] for i in range(m-1)]; b.raw(V, F, "fabric", TINT, 80); b.raw(V, [f[::-1] for f in F], "fabric", TINT, 80)
    else: b.raw(V, [F[::-1]], "fabric", TINT); b.raw(V, [F], "fabric", TINT)


@P(G, "ladder-pool", "M", use="물가 모서리에 놓는다. 원점은 데크 높이의 물가 선, 앞(+z)이 물 쪽. 물속으로 1.05m", ground=False, far=60)
def ladder_pool(b, l):
    """스테인리스 수영장 사다리(손잡이 42mm, 디딤 셋)"""
    n = N3(b, 10, 7, 5); s_ = dict(mat="stainless", color="#c9cdcf")
    for s in (-1, 1):
        x = s*.25; pipe(b, fillets([(x, .52, 0), (x, .52, .62), (x, .32, .86), (x, -.02, .86), (x, -.115, .55), (x, -.115, -1.05)], .20, N3(b, 5, 3, 1)), .021, n, (1, 0, 0), **s_)
        if l < 2: b.cyl(.045, .012, (x, .52, 0), n=N3(b, 14, 9), **s_); b.cyl(.028, .03, (x, -.115, -1.06), mat="rubber", color="#3a3d40", n=N3(b, 9, 6)); rod(b, (x, -.115, -.30), (x, .0, -.30), .012, N3(b, 7, 5), "stainless", "#c9cdcf")
    for z in (-.32, -.62, -.92): b.box(.46, .08, .028, (0, -.115, z), bevel=.004, **s_)


@P(G, "guard-chair", "L", tint="앉음판 #c8262b(빨강), #e07b2a(주황)", use="안전요원 높은 의자. 앞이 +z", far=70)
def guard_chair(b, l):
    """안전요원 감시대: 흰 관 틀, 앉는 높이 1.55m, 앞 디딤판, 팔걸이"""
    n = N3(b, 9, 6, 4); w = ("panel", "#eceeea"); r = .021
    for s in (-1, 1):
        rod(b, (s*.42, -.46, .02), (s*.30, -.18, 1.52), r, n, *w); rod(b, (s*.42, .56, .02), (s*.30, .24, 1.52), r, n, *w); pipe(b, fillets([(s*.30, .24, 1.52), (s*.30, .32, 2.12)], .05, 1), r, n, (1, 0, 0), mat=w[0], color=w[1])
        pipe(b, fillets([(s*.30, -.18, 1.50), (s*.30, -.18, 1.76), (s*.30, .27, 1.78)], .06, N3(b, 3, 2, 0)), r*.85, n, (1, 0, 0), mat=w[0], color=w[1]); rod(b, (s*.405, -.43, .22), (s*.405, .52, .22), r*.8, n, *w)
        if l < 2: b.cyl(.030, .03, (s*.42, -.46, 0), mat="rubber", color="#3a3d40", n=N3(b, 9, 6)); b.cyl(.030, .03, (s*.42, .56, 0), mat="rubber", color="#3a3d40", n=N3(b, 9, 6))
    for i, z in enumerate((.30, .60, .90)): t = z/1.52; b.box(.80-.22*t, .09, .025, (0, -.46+.28*t, z), mat="alu", color="#b6babc", bevel=.003)
    b.box(.60, .30, .028, (0, -.30, 1.12), mat="alu", color="#b6babc", bevel=.004)
    for s in (-1, 1): rod(b, (s*.28, -.40, 1.12), (s*.30, -.18, 1.46), r*.7, n, *w)
    rod(b, (-.42, .54, .10), (.42, .54, .10), r*.8, n, *w); rod(b, (-.36, .40, .80), (.36, .40, .80), r*.8, n, *w)
    f, L = path_xy([(-.21, 1.54), (-.18, 1.565), (.16, 1.545), (.245, 1.62), (.315, 2.10)], .06, 4)
    if l < 2: shell(b, lambda x, s: (x*(1-.06*(s/L)), f(s)[0]-.05*(abs(x)/.27)**2*(1 if s > L*.5 else 0), f(s)[1]+.02*(abs(x)/.27)**2*(1 if s < L*.5 else 0)), grid(.54, N3(b, 6, 3, 2), .05), [L*t for t in (0, .05, .22, .40, .52, .66, .84, 1)][::1 if l == 0 else 2]+([L] if l else []), .007, "plastic", TINT, round=(.05, .05))
    else: b.box(.54, .40, .02, (0, .0, 1.54), mat="plastic", color=TINT); b.box(.52, .02, .50, (0, .28, 1.60), (-9, 0, 0), mat="plastic", color=TINT)


@P(G, "chair-patio", "M", tint="#f0f0ec(흰색)", use="플라스틱 팔걸이의자. 앞이 +z", far=50)
def chair_patio(b, l):
    """흰 플라스틱 팔걸이의자(폭 0.56, 깊이 0.55, 높이 0.80m)"""
    c = dict(mat="plastic", color=TINT); f, L = path_xy([(-.235, .395), (-.215, .420), (.12, .395), (.20, .43), (.285, .80)], .05, 4)
    fn = lambda x, s: (x*(1+.04*(s/L)), f(s)[0]-.055*(abs(x)/.21)**2*(1 if s > L*.55 else 0), f(s)[1]+.014*(abs(x)/.21)**2*(1 if s < L*.5 else 0)); xs = grid(.42, N3(b, 9, 4, 2)); ys = [L*t for t in ((0, .05, .28, .48, .56, .66, .90, 1) if l == 0 else (0, .28, .52, .66, 1) if l == 1 else (0, .52, 1))]
    shell(b, fn, xs, ys, .006, "plastic", TINT, skip=tuple((i, 5) for i in (1, 3, 5, 7)) if l == 0 else ())
    for s in (-1, 1):
        for y0, y1, z in ((-.20, -.245, .41), (.17, .27, .42)):
            V = [(s*.205, y0-.03, z), (s*.245, y0-.03, z), (s*.245, y0+.03, z), (s*.205, y0+.03, z), (s*.245, y1-.018, 0), (s*.270, y1-.018, 0), (s*.270, y1+.018, 0), (s*.245, y1+.018, 0)]; F = [[4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3], [7, 6, 5, 4]]; b.raw(V, F if s > 0 else [q[::-1] for q in F], **c)
        path = fillets([(s*.245, -.215, .40), (s*.262, -.205, .635), (s*.262, .10, .645), (s*.225, .262, .665)], .06, N3(b, 3, 1, 0)); b.sweep([(-.007, -.024), (.007, -.024), (.007, .024), (-.007, .024)] if l < 2 else [(-.007, -.024), (.007, -.024), (.007, .024), (-.007, .024)], path, True, True, up=(1, 0, 0), smooth=60, **c)
    if l < 2: b.box(.44, .012, .045, (0, -.232, .365), **c)


@P(G, "sign-taper", "S", use="데크 앞 레인 안내 세움판. 앞면 글자 자리: 폭 0.24~0.30, y 0.35~1.05(방에서 붙인다)", far=50)
def sign_taper(b, l):
    """흰 플라스틱 세움판(폭 0.36, 높이 1.15m), 위로 갈수록 좁다"""
    w = dict(mat="plastic", color="#f1f1ed"); L = [(0, 0), (0, .06), (.018, .065), (.055, 1.10), (.065, 1.14)] if l < 2 else [(0, 0), (.06, 1.14)]; body(b, .40, .20, [(i, z) for i, z in L], .05, N3(b, 4, 2, 1), **w)
    if l < 2: b.box(.44, .30, .03, (0, 0, 0), mat="rubber", color="#3a3d40", bevel=.008)


@P(G, "rail-glass", "M", stretch="x", nominal=(1.3, .1, 1.1), use="size [길이 1.0~1.6, 1, 1]. 원점이 바닥 가운데. 손잡이가 앞(+z) 쪽으로 6cm", far=70)
def rail_glass(b, l):
    """유리 난간 한 칸: 스테인리스 기둥과 집게, 12mm 유리, 어두운 둥근 손잡이(높이 1.10m)"""
    st = ("stainless", "#c3c8ca")
    for a in (0, 1):
        b.anchor(a, 0); x = 0
        if a == 0 or True:
            b.box(.012, .06, 1.02, (x, 0, 0), mat=st[0], color=st[1], open="-z"); b.box(.10, .12, .010, (x, 0, 0), mat=st[0], color=st[1], open="-z") if l < 2 else None; rod(b, (x, -.02, 1.0), (x, -.06, 1.075), .008, N3(b, 7, 4, 3), *st)
            if l < 2:
                for z in (.28, .84):
                    s = 1 if a == 0 else -1
                    for q in (-1, 1): bar(b, (x, -.032, z), (x+s*.075, -.040, z+q*.055), .012, .014, *st); b.cyl(.020, .036, (x+s*.075, -.022, z+q*.055), (90, 0, 0), st[0], st[1], N3(b, 10, 6))
    V = lambda y: [(.03, y, .10), (-.03, y, .10), (-.03, y, 1.0), (.03, y, 1.0)]; AN = [(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)]
    b.raw(V(-.040), [[0, 1, 2, 3], [3, 2, 1, 0]], "clear", "#dcebe6", anchors=AN)
    if l < 2: b.raw([(.03, -.046, 1.0), (-.03, -.046, 1.0), (-.03, -.034, 1.0), (.03, -.034, 1.0)], [[0, 1, 2, 3], [3, 2, 1, 0]], "glass", "#5f8f80", anchors=AN)
    n = N3(b, 12, 7, 5); ext(b, [(-.06+.024*cos(2*pi*i/n), 1.095+.024*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", "#33312f", False, smooth=70)


@P(G, "fan-deck", "L", use="먼 끝 유리 위 가운데의 송풍기 발판. 원점은 발판 윗면 가운데, 앞이 +z(수영장 쪽)", ground=False, far=120)
def fan_deck(b, l):
    """철제 발판(5.2 x 1.6m), 검은 난간, 흰 송풍기 두 대"""
    k = ("panel", "#232527"); b.box(5.2, 1.6, .05, (0, 0, -.05), mat="mesh" if l < 2 else "panel", color="#6f7477")
    for y in (-.78, .78): b.box(5.2, .06, .16, (0, y, -.18), mat="panel", color="#e3e5e0")
    for x in (-2.57, 2.57): b.box(.06, 1.5, .16, (x, 0, -.18), mat="panel", color="#e3e5e0", open="-y+y")
    n = N3(b, 7, 5, 3)
    for h in (.45, .75, 1.05): rod(b, (-2.57, -.78, h), (2.57, -.78, h), .018, n, *k)
    for i in range(6): x = -2.57+5.14*i/5; rod(b, (x, -.78, 0), (x, -.78, 1.05), .018, n, *k)
    for s in (-1, 1):
        for h in (.45, .75, 1.05): rod(b, (s*2.57, -.78, h), (s*2.57, .78, h), .018, n, *k)
        b.box(1.25, .95, .95, (s*1.20, .10, .06), mat="panel", color="#dfe1dc", bevel=.01)
        with b.at((s*1.20, -.375, .54), (90, 0, 0)): b.lathe([(.36, 0), (.36, .10), (.30, .20), (.18, .26), (.18, .34)], N3(b, 18, 11, 7), mat="galv", color="#c3c8ca", caps="none", smooth=60)
        if l < 2: groove(b, s*1.20-.58, .12, s*1.20+.58, .96, -.3785, .004, "#9a9d9a"); b.box(.24, .02, .30, (s*1.20+s*.42, -.385, .30), mat="panel", color="#c9ccc7")


@P(G, "ac-stand", "M", use="스탠드 에어컨. 등을 벽이나 유리에 붙인다. 앞이 +z", far=60)
def ac_stand(b, l):
    """키 큰 흰 스탠드 에어컨(폭 0.60, 깊이 0.36, 높이 1.86m)"""
    w = dict(mat="plastic", color="#eff0ed"); body(b, .60, .36, [(.006, 0), (0, .01), (0, 1.84), (.010, 1.86)], .03, N3(b, 3, 2, 1), **w)
    if l < 2:
        b.box(.52, .012, .40, (0, -.180, 1.36), mat="dark", color="#33373a"); m = N3(b, 9, 5)
        for i in range(m): b.box(.52, .022, .006, (0, -.184, 1.385+.36*i/(m-1)), (28, 0, 0), mat="plastic", color="#e4e6e3")
        groove(b, -.27, .10, .27, 1.30, -.1815, .003, "#a9acaa"); b.box(.46, .006, .62, (0, -.182, .16), mat="dark", color="#8c908e"); m = N3(b, 20, 8)
        for i in range(m): b.box(.46, .012, .010, (0, -.186, .175+.59*i/(m-1)), mat="plastic", color="#e4e6e3", open="+y")
        face(b, -.10, 1.18, .10, 1.24, -.1825, "dark", "#26292b"); face(b, -.03, 1.195, .03, 1.225, -.1835, "lamp", "#8fe0c8")
    else: face(b, -.26, 1.38, .26, 1.74, -.181, "dark", "#6d7173"); face(b, -.23, .16, .23, .78, -.181, "dark", "#a4a8a6")


@P(G, "treadmill", "L", use="앞(화면 쪽)이 +z", far=60)
def treadmill(b, l):
    """러닝머신(2.05 x 0.88 x 1.48m, 상표 없음)"""
    k = dict(mat="plastic", color="#2a2c2f"); g = dict(mat="panel", color="#9a9ea1")
    b.box(.54, 1.60, .02, (0, .10, .17), mat="rubber", color="#1a1b1d")
    for s in (-1, 1): b.box(.13, 1.66, .10, (s*.335, .10, .09), bevel=.012, **k); b.box(.08, 1.50, .008, (s*.335, .10, .19), mat="rubber", color="#45484b")
    body(b, .80, .46, [(.02, .05), (0, .08), (.01, .20), (.10, .30)], (.10, .04), N3(b, 3, 2, 1), (0, -.86, 0), **k); b.box(.80, .10, .10, (0, .92, .06), bevel=.012, **k)
    for s in (-1, 1): bar(b, (s*.375, -.70, .18), (s*.365, -.60, 1.18), .06, .10, "panel", "#9a9ea1", up=(0, 1, 0), bev=.01); bar(b, (s*.375, -.62, 1.02), (s*.375, -.10, .98), .045, .05, "rubber", "#1d1e20", bev=.01)
    with b.at((0, -.66, 1.14), (-22, 0, 0)): b.box(.80, .07, .22, bevel=.02, **k)
    with b.at((0, -.72, 1.26), (-14, 0, 0)): b.box(.52, .035, .30, bevel=.012, **k); b.quad((.235, .0185, .025), (-.235, .0185, .025), (-.235, .0185, .275), (.235, .0185, .275), "lamp" if l < 2 else "dark", "#3f5a68")
    if l < 2:
        b.cyl(.012, .012, (0, -.615, 1.22), (-90, 0, 0), "plastic", "#c92a22", N3(b, 10, 6))
        for s in (-1, 1): b.cyl(.035, .06, (s*.28, .93, .035), (0, 90, 0), "rubber", BLACK, N3(b, 9, 6))


@P(G, "bike-gym", "L", use="앞이 +z", far=60)
def bike_gym(b, l):
    """실내 자전거(상표 없음)"""
    k = ("panel", "#33363a"); n = N3(b, 10, 6, 4)
    for y in (-.48, .48): rod(b, (-.26, y, .05), (.26, y, .05), .035, n, *k)
    bar(b, (0, -.48, .06), (0, .48, .06), .07, .05, *k); b.lathe([(.05, -.05), (.24, -.045), (.24, .045), (.05, .05)], N3(b, 24, 14, 8), (0, -.28, .40), (0, 90, 0), "carpaint", "#26282b", "both"); bar(b, (0, -.44, .08), (0, -.34, 1.02), .07, .09, *k, up=(0, 1, 0)); bar(b, (0, .28, .08), (0, .16, .80), .06, .08, *k, up=(0, 1, 0)); bar(b, (0, -.30, .42), (0, .20, .36), .06, .08, *k)
    body(b, .24, .26, [(.03, .80), (.0, .83), (.02, .88)], (.03, .10), N3(b, 3, 2, 1), (0, .14, 0), mat="rubber", color="#1d1e20")
    for s in (-1, 1): pipe(b, fillets([(0, -.34, 1.00), (s*.21, -.32, 1.04), (s*.23, -.08, 1.10)], .05, N3(b, 3, 1, 0)), .017, n, (0, 0, 1), mat="rubber", color="#1d1e20"); rod(b, (s*.06, -.02, .34), (s*.10, -.02-s*.12, .34+s*.12), .014, N3(b, 6, 4, 3), "stainless", "#a9adaf"); b.box(.09, .10, .025, (s*.15, -.02-s*.12, .33+s*.12), mat="rubber", color="#1d1e20")
    with b.at((0, -.38, 1.02), (-30, 0, 0)): b.box(.26, .03, .18, bevel=.01, mat="plastic", color="#2a2c2f"); b.quad((.11, .016, .03), (-.11, .016, .03), (-.11, .016, .155), (.11, .016, .155), "lamp" if l < 2 else "dark", "#3f5a68")

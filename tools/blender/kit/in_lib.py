"""도서관 실내 부품(담당 I1). 묶음 셋: in-lib(관정관 8A 열람실, 본관 창, 게이트, 법학도서관, 본관 1층 전시 공간), in-lib-roof(본관 옥상정원), in-lib-lounge(본관 4층 헤리티지 라이브러리, 관정관 2층 헤리티지 라운지).

    /opt/blender/venv/bin/python tools/blender/kit/in_lib.py [묶음 ...] [부품id ...] [--preview]

책상, 서가, 책, 매입 등처럼 어느 방에나 있는 것은 indoor*.py 에 있다. 여기에는 이 방들에만 있는 것만 둔다.
근거와 치수는 준공 사진과 좌석 배치도에서 읽었다(kit/SOURCES.md). 잰 값이 아닌 것은 설명에 '추정' 이라고 적는다.
상표, 책 제목, 실제 미술 작품은 넣지 않는다. 표지와 펼친 책은 빈 면과 줄무늬뿐이다."""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kitlib
from indoor_lib import *
import in_lib_atlas

L, G, R_ = "in-lib", "in-lib-lounge", "in-lib-roof"
SILVER, SILVERD, NAVY = "#a4a9ad", "#8a9095", "#2b2e36"       # 관정관 창틀과 트러스, 책상 다리
KJOAK, KJEDGE, KJWOOD = "#d9b884", "#c89d64", "#a37a45"      # 8A 상판, 상판 옆띠, 창가 타공판
OAKR, OAKL, OAKM = "#b87c48", "#c79a68", "#b98a58"           # 관악의 테이블 붉은 참나무, 의자, 칸막이
CREAM, TAUPE, PLINTH = "#dcd3c2", "#a59788", "#a5a39e"       # 상아색 가죽, 회갈색 천, 화강석 굽
CONCB, BRONZE = "#a8937a", "#3a302a"                         # 본관 옛 창 상자, 짙은 갈색 창틀


def quads(b, V, F, mat, color, smooth=None, two=False):
    b.raw(V, F, mat, color, smooth)
    if two: b.raw(V, [f[::-1] for f in F], mat, color, smooth)


def ring(b, rows, mat, color, smooth=60, caps=True, closed=True):
    """같은 수의 점을 가진 고리들을 잇고, 안팎이 뒤집혔으면 바로잡는다"""
    k = len(rows[0]); V = [p for r in rows for p in r]; n = k if closed else k-1
    F = [[i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j] for i in range(len(rows)-1) for j in range(n)]
    if caps: F += [list(range(k))[::-1], [(len(rows)-1)*k+j for j in range(k)]]
    c = sum((Vector(p) for p in V), Vector())/len(V); vol = 0
    for f in F:
        for t in range(1, len(f)-1): vol += (Vector(V[f[0]])-c).dot((Vector(V[f[t]])-c).cross(Vector(V[f[t+1]])-c))
    if vol < 0: F = [f[::-1] for f in F]
    return b.raw(V, F, mat, color, smooth)


def sq(x, y, w, d=None):
    d = d or w; return [(x-w/2, y-d/2), (x+w/2, y-d/2), (x+w/2, y+d/2), (x-w/2, y+d/2)]


def bx(b, x0, x1, y0, y1, z0, z1, mat, color, bev=0, open=""):
    """두 귀로 주는 상자"""
    return b.box(x1-x0, y1-y0, z1-z0, ((x0+x1)/2, (y0+y1)/2, z0), mat=mat, color=color, bevel=bev if b.lod == 0 else 0, open=open)


WOODUV = in_lib_atlas.UV["oak"]


def oakx(b, X, y0, z0, y1, z1, s, color):
    """x=X 면의 세로 무늬목. s 가 1 이면 +x 를, -1 이면 -x 를 본다"""
    return veneer(b, y0, z0, y1, z1, 0, WOODUV, "#"+color.lstrip("@#"), put=lambda a, z: (X, a, z)) if s > 0 else veneer(b, -y1, z0, -y0, z1, 0, WOODUV, "#"+color.lstrip("@#"), put=lambda a, z: (X, -a, z))


def oaky(b, x0, z0, x1, z1, y, color, back=False):
    """앞(-y)이나 뒤를 보는 세로 무늬목"""
    return veneer(b, x0, z0, x1, z1, y, WOODUV, color, back)


def oakh(b, x0, z0, x1, z1, y, color, s=-1):
    """가로결 무늬목(긴 판). s=-1 앞, 1 뒤"""
    tw, u, k = .74, WOODUV, 0; n = max(1, round((x1-x0)/tw)) if b.lod < 2 else 1
    for i in range(n):
        a, c = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n; P_ = [(a, y, z0), (c, y, z0), (c, y, z1), (a, y, z1)]; q = [(u[0], u[1]), (u[0], u[3]), (u[2], u[3]), (u[2], u[1])]
        if i % 2: q = [(u[2], u[1]), (u[2], u[3]), (u[0], u[3]), (u[0], u[1])]
        b.raw(P_, [[0, 1, 2, 3] if s < 0 else [3, 2, 1, 0]], "photo", color, uv=[q if s < 0 else q[::-1]])
    return b


def glass(b, x0, z0, x1, z1, y, mat="clear", color="#dfeaea"):
    return b.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), mat, color)


# ═════════ 관정관 8A 열람실 ═════════
@P(L, "kj-table", "S", nominal=(4.55, 1, 1), stretch="x", use="size [길이,1,1]. 폭 1.4m. 긴 책상 가운데에 kj-leg 를 넣는다")
def _(b, l):
    """8A 양면 책상: 참나무 무늬 상판 40mm(높이 0.745, 폭 1.4), 먹색 80mm 네모 다리와 앞뒤 가로대"""
    T, D, top = .040, 1.40, .745; b.anchor(.5, 0, .5); slab(b, 0, D, T, (0, 0, top-T), .003 if l == 0 else 0, .0022, 1, color=KJOAK, edge=KJEDGE, under="#8d6f49", stx=True)
    for ax, sx in ((0, 1), (1, -1)):
        A = (ax, 0, .5)
        for sy in (-1, 1): ext(b, sq(sx*.062, sy*(D/2-.062), .080), "z", 0, top-T, A, A, "panel", NAVY, caps="lo" if l < 2 else False)
        if l < 2: ext(b, [(top-T-.075, sx*.062-.018), (top-T-.075, sx*.062+.018), (top-T, sx*.062+.018), (top-T, sx*.062-.018)], "y", -(D/2-.10), D/2-.10, A, A, "panel", NAVY, caps=False)
    for sy in (-1, 1): y = sy*(D/2-.062); ext(b, [(y-.018, top-T-.075), (y+.018, top-T-.075), (y+.018, top-T), (y-.018, top-T)], "x", .10, -.10, (0, 0, .5), (1, 0, .5), "panel", NAVY, caps=False)


@P(L, "kj-leg", "XS", use="긴 책상 가운데 받침. kj-table 과 같은 자리에 겹쳐 놓는다")
def _(b, l):
    """8A 책상 가운데 다리 한 쌍과 가로대"""
    for sy in (-1, 1): bx(b, -.04, .04, sy*.638-.04, sy*.638+.04, 0, .705, "panel", NAVY, open="+z")
    if l < 2: bx(b, -.018, .018, -.60, .60, .63, .705, "panel", NAVY, open="+z")


def lampbar(b, l, x, y, z, tilt, on=True):
    """등 막대: 검은 통 밑에 빛나는 띠. on 이 거짓이면 꺼진 젖빛 띠"""
    with b.at((x, y, z), (tilt, 0, 0)):
        if l == 0: body(b, .30, .030, [(.003, 0), (0, .003), (0, .011), (.004, .014)], .006, 1, mat="panel", color="#1f2022")
        else: b.box(.30, .030, .014, mat="panel", color="#1f2022")
        b.quad((-.142, .010, -.0006), (.142, .010, -.0006), (.142, -.010, -.0006), (-.142, -.010, -.0006), "lamp" if on else "plastic", "#fff0d2" if on else "#d8d5cc")


def desklamp(b, l, two, on=True):
    if l < 2: body(b, .25, .085, [(.002, 0), (0, .003), (0, .017), (.004, .021)] if l == 0 else [(0, 0), (.002, .021)], .010, 2 if l == 0 else 1, mat="panel", color="#1f2022")
    else: b.box(.25, .085, .021, mat="panel", color="#1f2022")
    for s in ((-1, 1) if two else (-1,)):
        x = s*.055 if two else 0.; a, c = (x, 0, .018), (x+s*.02, s*.215, .415); rod(b, a, c, .0052, (7, 4, 3)[l], "panel", "#26282b" if s < 0 else "#4c4f53", caps=False)
        if l == 0: b.cyl(.010, .014, (x, 0, .020), mat="panel", color="#1f2022", n=8)
        lampbar(b, l, x+s*.02, s*.232, .410, -s*8, on)


@P(L, "kj-lamp2", "XS", use="양면 책상 가운데. 원점은 상판 윗면")
def _(b, l):
    """8A 독서등: 검은 납작 받침 하나에서 봉 둘이 마주 앉은 두 자리로 벌어진다. 높이 0.42"""
    desklamp(b, l, True)


@P(L, "kj-lamp1", "XS", use="창가 외줄 책상. 앉는 사람이 앞(+z)")
def _(b, l):
    """8A 창가 독서등: 봉 하나"""
    desklamp(b, l, False)


@P(L, "kj-lamp2-off", "XS", use="kj-lamp2 와 같은 자리. 끄고 켤 때 서로 숨긴다")
def _(b, l):
    """8A 독서등을 끈 모양"""
    desklamp(b, l, True, False)


@P(L, "kj-chair", "M", use="앉는 사람은 앞(+z)을 본다. 책상 앞에서 yaw 를 조금씩 돌린다")
def _(b, l):
    """8A 의자: 흰 틀과 고리 팔걸이, 회색 그물 등판, 검은 좌판, 흰 오발 바퀴 받침. 폭 0.60, 높이 0.98"""
    W = "#e3e4e1"
    if l < 2:
        star(b, .295, z=.082, color=W, a0=-90, wheel=l == 0)
        if l:
            for i in range(5):
                with b.at((0, 0, 0), (0, 0, -90+72*i)): b.cyl(.026, .034, (.295, .017, .026), (90, 25+97*i, 0), mat="rubber", color="#2a2b2d", n=7)
    else:  # 멀리: 세모 살 다섯과 바퀴 자리 상자
        for i in range(5):
            with b.at((0, 0, 0), (0, 0, -90+72*i)): b.raw([(.02, -.022, .062), (.02, .022, .062), (.02, 0, .124), (.31, -.015, .068), (.31, .015, .068), (.31, 0, .092)], [[0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5], [3, 4, 5]], "plastic", W); b.raw([(.27, -.014, 0), (.31, -.014, 0), (.31, .014, 0), (.27, .014, 0), (.27, -.014, .055), (.31, -.014, .055), (.31, .014, .055), (.27, .014, .055)], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], "rubber", "#2a2b2d")
    if l == 2: b.cyl(.026, .30, (0, .01, .10), mat="plastic", color=W, n=4, caps="none")
    else: b.lathe([(.029, .10), (.027, .27), (.014, .275), (.014, .385)], (10, 6)[l], (0, .01, 0), mat="plastic", color=W, caps="none")
    if l < 2: b.prism([(-.095, -.10), (.095, -.10), (.12, .12), (-.12, .12)], .040, (0, .01, .378), mat="plastic", color="#c9cbc9", bevel=.004 if l == 0 else 0)
    cushion(b, .49, .47, .062, (0, -.012, .418), (.085, .055), (3, 2, 1)[l], color="#1e1f21", crown=.010, seam=False)
    # 등판: 아래 0.40, 위 0.47 로 벌어지고 뒤로 9도 눕는다. 밑 0.09 는 흰 턱
    def f(x, t): w = .40+.075*min(1, t*1.25); return (x*w, .225+.105*t-.018*math.exp(-((t-.30)/.2)**2)-.040*(2*x)**2+.030, .520+.455*t)
    n = (8, 4, 2)[l]; o = []; q = .12
    for cx, cz, a in ((.5-q, 1-q, 0), (-.5+q, 1-q, 90), (-.5+q, q, 180), (.5-q, q, 270)):
        k = (3, 2, 1)[l]; o += [(cx+q*cos(rad(a+90*i/k)), cz+q*sin(rad(a+90*i/k))) for i in range(k+1)]
    b.sweep(rrect(.020, .036, .007, 1) if l == 0 else [(-.010, -.017), (.010, -.017), (.010, .017), (-.010, .017)] if l == 1 else [(-.011, -.017), (.011, 0), (-.011, .017)], [f(x, t) for x, t in o], loop=True, mat="plastic", color=W, up=(0, -1, .1), smooth=60)
    xs = [-.47+.94*i/(5, 3, 2)[l] for i in range((5, 3, 2)[l]+1)]; k = len(xs); ts = [.15+.83*j/n for j in range(n+1)]
    V = [f(x*(1-.05*(j in (0, n))), t) for j, t in enumerate(ts) for x in xs]; F = [[j*k+i, j*k+i+1, (j+1)*k+i+1, (j+1)*k+i] for j in range(n) for i in range(k-1)]; quads(b, V, F, "fabric", "#73777c", 70, True)
    ts = (.02, .17); V = [(p[0], p[1]+e, p[2]) for e in (-.009, .009) for t in ts for p in (f(x, t) for x in xs)]; m = 2*k  # 흰 턱
    F = [[i, i+1, k+i+1, k+i] for i in range(k-1)]+[[m+k+i, m+k+i+1, m+i+1, m+i] for i in range(k-1)]+[[k+i, k+i+1, m+k+i+1, m+k+i] for i in range(k-1)]; b.raw(V, F, "plastic", W, 60)
    for s in (-1, 1):  # 팔걸이: 등판 옆에서 앞으로 나와 둥글게 내려가 좌판 밑으로
        p = [(s*.215, .262, .628), (s*.262, .170, .668), (s*.283, .02, .674), (s*.283, -.115, .668), (s*.270, -.168, .610), (s*.235, -.120, .500), (s*.150, -.02, .405)]
        p = spline(p, 3) if l == 0 else spline(p, 1) if l == 1 else [p[0], p[2], p[4], p[6]]
        b.sweep(rrect(.034, .017, .006, 1) if l == 0 else [(-.017, -.008), (.017, -.008), (.017, .008), (-.017, .008)] if l == 1 else [(-.018, -.008), (.018, -.008), (0, .010)], p, mat="plastic", color=W, up=(0, 0, 1), smooth=60)


def kjwin(b, l, up):
    """창 한 칸(폭 1.25, 높이 4.5). up 이면 타공판이 위. 왼쪽 세로틀만 있고 오른쪽은 옆 칸이 맡는다. 원점은 바닥, 유리면 가운데"""
    x0, x1, xm = -.625, .625, -.265; H = 4.5; lo, hi = .27, H-.12; mid = 2.30
    bx(b, x0-.030, x0+.030, -.12, .06, 0, H, "alu", SILVER, .003, "-z+z"); bx(b, xm-.020, xm+.020, -.09, .05, lo, hi, "alu", SILVER, 0, "-z+z")
    bx(b, x0+.03, x1-.03, -.10, .05, hi, H, "alu", SILVERD, 0, "+z-x+x")
    for z, a, c in ((mid, x0+.03, xm-.02), (1.42 if up else 3.18, xm+.02, x1-.03)): bx(b, a, c, -.09, .05, z-.024, z+.024, "alu", SILVER, 0, "-x+x")
    z0, z1 = (mid+.03, hi) if up else (lo, mid-.03)  # 나무 타공판은 방 쪽으로 조금 나온다
    bx(b, x0+.032, xm-.022, -.105, -.075, z0, z1, "wood", KJWOOD, 0, "-x+x"); b.quad((x0+.03, .02, z0), (x0+.03, .02, z1), (xm-.02, .02, z1), (xm-.02, .02, z0), "alu", "#9d7d4c")
    if l == 0:
        for i in range(9): x = x0+.055+.030*i; b.quad((x-.0022, -.1056, z0+.03), (x+.0022, -.1056, z0+.03), (x+.0022, -.1056, z1-.03), (x-.0022, -.1056, z1-.03), "wood", "#7d5a30")
    glass(b, x0+.03, lo if up else mid+.024, xm-.02, mid-.024 if up else hi, 0.); glass(b, xm+.02, lo, x1-.03, hi, 0.)
    # 창턱: 한쪽이 더 튀어나온 은색 받침
    P0 = [(x0, .05), (x0, -.12 if up else -.36), (x1, -.36 if up else -.12), (x1, .05)]; b.prism(P0, lo-.03, (0, 0, 0), mat="alu", color=SILVERD, caps=False)
    b.raw([(x, y, lo-.03) for x, y in P0]+[(x, y, lo) for x, y in ((x0, .05), (x0, -.12), (x1, -.12), (x1, .05))], [[0, 1, 2, 3], [4, 5, 6, 7][::1]] if l else [[0, 1, 2, 3], [4, 5, 6, 7], [1, 5, 4, 0], [2, 6, 5, 1], [3, 7, 6, 2]], "alu", "#b4b9bd")
    # 유리 밖 접힌 샴페인색 판(16도)
    y = .30; z0, z1 = (.10, 2.25) if up else (2.25, H)
    for s in (-1, 1):
        a = s*.3125; d = .3125*math.tan(rad(16)); V = [(xm+.31+a-.3125, y+(0 if s < 0 else d*2), z0), (xm+.31+a+.3125, y+(d*2 if s < 0 else 0), z0)]; V += [(p[0], p[1], z1) for p in V[::-1]]
        quads(b, V, [[0, 1, 2, 3]], "alu", "#c4a873" if s < 0 else "#a39a88", None, True)


@P(L, "kj-win-a", "S", ground=False, use="창 한 칸 1.25m. a, b 를 번갈아 놓는다. 방 쪽이 앞(+z), 원점은 바닥 유리면")
def _(b, l):
    """8A 창 한 칸(나무 타공판이 위): 은색 알루미늄 틀, 유리, 비스듬한 창턱 받침, 유리 밖 접힌 샴페인색 판. 1.25 x 4.5"""
    kjwin(b, l, True)


@P(L, "kj-win-b", "S", ground=False, use="kj-win-a 와 번갈아")
def _(b, l):
    """8A 창 한 칸(나무 타공판이 아래)"""
    kjwin(b, l, False)


@P(L, "kj-truss", "S", use="창가 줄. 12.5m 간격")
def _(b, l):
    """8A 메가트러스의 드러난 기둥: 위가 모이고 아래가 벌어진 Λ 모양, 은회색 도장 강재 0.36 x 0.40, 높이 4.5"""
    for s in (-1, 1):
        A, C = Vector((s*1.42, 0, 0)), Vector((s*.27, 0, 4.42)); w, d = .18, .20; q = .012 if l == 0 else 0
        pr = [(-w+q, -d), (w-q, -d), (w, -d+q), (w, d-q), (w-q, d), (-w+q, d), (-w, d-q), (-w, -d+q)] if q else [(-w, -d), (w, -d), (w, d), (-w, d)]
        ring(b, [[(p.x+u, p.y+v, p.z) for u, v in pr] for p in (A, C)], "panel", "#9ba2a7", 30, caps=False)
        if l < 2: b.box(.52, .56, .035, (s*1.42, 0, 0), mat="panel", color="#7f868b", bevel=.004 if l == 0 else 0, open="-z"); b.box(.40, .02, .30, (s*(1.42-.04), -.21, .035), mat="panel", color="#90979c")
    b.box(1.02, .50, .16, (0, 0, 4.34), mat="panel", color="#8d949a", bevel=.006 if l == 0 else 0, open="+z")


def slot(b, l, down):
    """천장 홈 한 토막(길이 2.9, 폭 0.30). 원점은 천장 면"""
    n = 1.45; z = -.004
    b.quad((-n, .15, z), (n, .15, z), (n, -.15, z), (-n, -.15, z), "alu", "#8f9397")
    for s in (-1, 1): bx(b, -n, n, s*.150-.006, s*.150+.006, -.012, 0, "panel", "#d9d7d1", 0, "-x+x+z")
    if down:
        for x in (-.72, .72): b.lathe([(.075, -.016), (.092, -.012), (.094, z)], (14, 9, 6)[l], (x, 0, 0), mat="panel", color="#e8e8e4", caps="none"); b.cyl(.075, .002, (x, 0, -.0155), mat="lamp", color="#fff6e4", n=(14, 9, 6)[l], caps="bottom")
    else:
        bx(b, -.62, .62, -.142, .142, -.013, z, "panel", "#e9e9e6", 0, "+z"); b.quad((-.60, .126, -.0136), (.60, .126, -.0136), (.60, -.126, -.0136), (-.60, -.126, -.0136), "lamp", "#fdfaf2")
    if l == 0: b.cyl(.020, .020, (1.12 if not down else 0, 0, -.022), mat="panel", color="#d9d9d6", n=8, caps="bottom")


@P(L, "kj-slot", "XS", ground=False, cast=False, use="천장 면에 줄지어 붙인다. 길이 2.9m")
def _(b, l):
    """8A 천장의 은색 홈 한 토막과 네모 판등 1.2 x 0.3"""
    slot(b, l, False)


@P(L, "kj-slot-d", "XS", ground=False, cast=False, use="창가 쪽 끝 토막")
def _(b, l):
    """8A 천장 홈의 창가 토막: 둥근 매입등 둘"""
    slot(b, l, True)


@P(L, "kj-grid", "S", use="원점은 바닥 앞면 가운데가 아니라 깊이 가운데. 옆 칸과 1.0m 간격으로 잇는다. 책은 indoor-store 의 books 를 아래 네 단에")
def _(b, l):
    """8A 벽 가득 나무 격자 책장 한 칸: 폭 1.0, 높이 4.3, 열 단, 뒤판은 어둡다"""
    H, D, n = 4.30, .36, 10; c, e = "#c69e6a", "#d8b582"
    b.quad((-.5, D/2-.01, .08), (.5, D/2-.01, .08), (.5, D/2-.01, H), (-.5, D/2-.01, H), "wood", "#4a4230")
    for s in (-1, 1): bx(b, s*.5-.012, s*.5+.012, -D/2, D/2, .08, H, "wood", e, 0, "-z")
    if l < 2: bx(b, -.013, .013, -D/2+.012, D/2-.01, .08, H, "wood", c, 0, "-z+z")
    for i in range(n+1): z = .08+(H-.10)*i/n; bx(b, -.488, .488, -D/2+.002, D/2-.01, z, z+.022, "wood", e if i % n == 0 else c, 0, "-x+x+y")
    bx(b, -.5, .5, -D/2+.03, D/2, 0, .08, "wood", "#6d5636", 0, "-z+z-x+x+y")


# ═════════ 본관 창과 게이트 ═════════
@P(L, "mb-win", "M", ground=False, use="창 한 칸 2.5m. 방 쪽이 앞(+z). 원점은 바닥, 방 안쪽 벽 면. 벽의 나머지는 방에서 판으로 막는다(창 둘레 폭 2.06, 높이 0.80~2.72)")
def _(b, l):
    """본관(1975) 창을 방 안에서 본 모양: 짙은 갈색 두 짝 창, 돌 창대, 유리 밖으로 벌어지는 콘크리트 차양 상자"""
    w, z0, z1 = 1.03, .80, 2.72; y = .10; o, h0, h1 = 1.22, .62, 2.92; Y = .70; F = BRONZE
    for a, c, d, e in (((-w, 0, z0), (-w, y, z0), (-w, y, z1), (-w, 0, z1)), ((w, y, z0), (w, 0, z0), (w, 0, z1), (w, y, z1)), ((-w, y, z1), (w, y, z1), (w, 0, z1), (-w, 0, z1))): b.quad(a, c, d, e, "plaster", "#e4dfd6")
    bx(b, -w-.03, w+.03, -.06, y+.02, z0-.03, z0, "granite", "#bdb8ae", .003)
    t, d0, d1 = .055, y-.01, y+.07
    for a in ((-w, -w+t, z0, z1), (w-t, w, z0, z1)): bx(b, a[0], a[1], d0, d1, a[2], a[3], "alu", F, 0, "-z+z")
    for z in (z0, z1-t): bx(b, -w+t, w-t, d0, d1, z, z+t, "alu", F, 0, "-x+x")
    m = -.30; bx(b, m-.035, m+.035, d0-.012, d1, z0+t, z1-t, "alu", F, 0, "-z+z")
    if l == 0:  # 미닫이 짝의 속틀과 손잡이
        for x0, x1 in ((-w+t, m-.035), (m+.035, w-t)):
            for a in ((x0, x0+.028, z0+t, z1-t), (x1-.028, x1, z0+t, z1-t)): bx(b, a[0], a[1], d0+.02, d0+.05, a[2], a[3], "alu", "#4a3d35", 0, "-z+z+y")
            for z in (z0+t, z1-t-.028): bx(b, x0+.028, x1-.028, d0+.02, d0+.05, z, z+.028, "alu", "#4a3d35", 0, "-x+x+y")
        bx(b, m+.045, m+.065, d0-.008, d0+.02, 1.55, 1.78, "plastic", "#1d1a18", .003)
    glass(b, -w+t, z0+t, w-t, z1-t, y+.035)
    a, c = [(-w, y+.07, z0), (w, y+.07, z0), (w, y+.07, z1), (-w, y+.07, z1)], [(-o, Y, h0), (o, Y, h0), (o, Y, h1), (-o, Y, h1)]
    for i in range(4): j = (i+1) % 4; b.quad(a[i], a[j], c[j], c[i], "asphalt", "#a58f73" if i else "#b5a288")
    for x0, x1, q0, q1 in ((-1.25, -o, h0-.05, h1+.05), (o, 1.25, h0-.05, h1+.05), (-o, o, h0-.05, h0), (-o, o, h1, h1+.05)): b.quad((x1, Y, q0), (x0, Y, q0), (x0, Y, q1), (x1, Y, q1), "alu", "#5b5148")


@P(L, "mb-out", "M", use="창 한 칸 2.5m. 바깥(길)쪽이 앞(+z). 원점은 상자 밑면 가운데, 옛 벽 면")
def _(b, l):
    """본관 옛 외벽의 창 상자를 밖에서 본 모양: 굵은 모래빛 골재 콘크리트, 비스듬한 옆면, 가장자리 짙은 쇠띠, 안쪽 짙은 갈색 창. 2.5 x 2.6, 튀어나온 깊이 0.62"""
    H, o, D = 2.60, 1.25, .62; w0, w1, z0, z1 = -.86, .86, .34, 2.30; y = -.06; t = .045; n = (3, 2, 1)[l]
    a, c = [(-o+t, -D, t), (o-t, -D, t), (o-t, -D, H-t), (-o+t, -D, H-t)], [(w0, y, z0), (w1, y, z0), (w1, y, z1), (w0, y, z1)]
    for i in range(4): j = (i+1) % 4; b.quad(a[i], a[j], c[j], c[i], "asphalt", ("#b5a288", "#a58f73", "#97836a", "#ad987c")[i])
    for x0, x1, q0, q1 in ((-o, -o+t, 0, H), (o-t, o, 0, H), (-o+t, o-t, 0, t), (-o+t, o-t, H-t, H)): b.quad((x0, -D, q0), (x1, -D, q0), (x1, -D, q1), (x0, -D, q1), "alu", "#5a5047")
    b.quad((o, -D, 0), (o, 0, 0), (o, 0, H), (o, -D, H), "asphalt", "#9c876c"); b.quad((-o, 0, 0), (-o, -D, 0), (-o, -D, H), (-o, 0, H), "asphalt", "#9c876c"); b.quad((-o, -D, H), (o, -D, H), (o, 0, H), (-o, 0, H), "asphalt", "#a8967c"); b.quad((-o, 0, 0), (o, 0, 0), (o, -D, 0), (-o, -D, 0), "asphalt", "#8d7a62")
    bx(b, w0-.02, w1+.02, -.20, y+.02, z0-.07, z0, "granite", "#b9b3a7", .004)
    for x0, x1, q0, q1 in ((w0, w0+.06, z0, z1), (w1-.06, w1, z0, z1), (w0+.06, w1-.06, z0, z0+.06), (w0+.06, w1-.06, z1-.06, z1), (-.33, -.27, z0+.06, z1-.06)): bx(b, x0, x1, y-.02, y+.05, q0, q1, "alu", BRONZE, 0, "+y")
    glass(b, w0+.06, z0+.06, w1-.06, z1-.06, y+.02)


def gatepost(b, l, wings):
    n = (4, 2, 1)[l]; body(b, .20, 1.30, [(.006, 0, "#5e6366"), (.006, .05, "#c0c5c8"), (0, .05), (0, .93), (.012, .95)] if l < 2 else [(0, 0), (0, .95)], .085, n, mat="stainless", color="#c0c5c8")
    body(b, .19, 1.27, [(0, .95), (0, .968), (.005, .974)] if l == 0 else [(0, .95), (.003, .974)], .08, n, mat="glass", color="#101214")
    for s in (-1, 1):
        if l < 2: bx(b, s*.101-.001, s*.101+.001, -.50, .50, .56, .59, "lamp", TINT); bx(b, s*.10-.002, s*.10+.002, -.055, .055, .18, .90, "panel", "#2a2d30")
        x0, x1 = s*.10, s*wings; V = [(x0, -.005, .24), (x1, -.005, .30), (x1, -.005, .86), (x0, -.005, .90)]; quads(b, V, [[0, 1, 2, 3] if s > 0 else [3, 2, 1, 0]], "clear", "#d5e4e4")
    b.quad((-.055, -.50, .9750), (.055, -.50, .9750), (.055, -.36, .9750), (-.055, -.36, .9750), "lamp", TINT)
    if l == 0: b.cyl(.030, .002, (0, .43, .974), mat="paper", color="#e8e8e4", n=12)


@P(L, "gate-lane", "M", tint="등 띠 #58e07a(열림), #e0553f(막힘)", use="통로 사이 기둥 하나. 1.02m 간격으로 나란히. 지나가는 방향이 z")
def _(b, l):
    """도서관 출입 게이트 기둥: 스테인리스 몸통 1.30 x 0.20 x 0.98, 검은 유리 윗판과 카드 자리, 양옆 유리 날개(추정)"""
    gatepost(b, l, .48)


@P(L, "gate-lane-open", "M", tint="gate-lane 과 같다", use="gate-lane 과 같은 자리. 날개가 몸통 속으로 들어가 지나갈 수 있는 상태")
def _(b, l):
    """출입 게이트 기둥, 유리 날개를 접은 것"""
    gatepost(b, l, .135)


@P(L, "vblind", "S", ground=False, cast=False, tint="천 #ece6d8(상아색)", use="창 위에서 내려온다. 원점은 위 레일 가운데. s:[폭/2.0, 높이/2.0, 1]")
def _(b, l):
    """세로 블라인드: 폭 89mm 천 날개, 알루미늄 레일. 2.0 x 2.0, 날개가 조금씩 다르게 돌아 있다"""
    bx(b, -1.0, 1.0, -.022, .022, -.035, 0, "alu", "#cfcfca", .002); n = (25, 25, 12)[l]; w = (.0445, .0445, .092)[l]
    for i in range(n):
        x = -1+2*(i+.5)/n; a = rad(28+10*math.sin(i*2.1)+(6*math.sin(i*5.3))); dx, dy = w*cos(a), w*sin(a); V = [(x-dx, -dy, -2), (x+dx, dy, -2), (x+dx, dy, -.03), (x-dx, -dy, -.03)]; quads(b, V, [[0, 1, 2, 3]], "fabric", TINT, None, True)
    if l == 0:
        for s in (-1, 1): rod(b, (s*.985, -.03, -1.55), (s*.985, -.03, -.03), .0022, 4, "plastic", "#e5e2da", False)


@P(L, "vblind-side", "S", ground=False, cast=False, tint="천 #ece6d8(상아색)", use="걷어서 한쪽에 모은 세로 블라인드. 원점은 창 폭 2.06 의 가운데(레일), 날개는 왼쪽(-x)에 모였다. 오른쪽에 모으려면 yaw 를 3.14 돌린다")
def _(b, l):
    """걷은 세로 블라인드: 날개 25장이 창과 거의 직각으로 돌아 0.40m 폭에 모였다. 레일은 창 폭 그대로"""
    bx(b, -1.03, 1.03, -.022, .022, -.035, 0, "alu", "#cfcfca", .002); n = (25, 14, 8)[l]
    for i in range(n):
        x = -.99+.40*(i+.5)/n; a = rad(82+7*math.sin(i*2.3)); w = .0445; dx, dy = w*cos(a), w*sin(a); V = [(x-dx, -dy, -2), (x+dx, dy, -2), (x+dx, dy, -.03), (x-dx, -dy, -.03)]; quads(b, V, [[0, 1, 2, 3]], "fabric", TINT, None, True)
    if l == 0: rod(b, (-1.0, -.03, -1.55), (-1.0, -.03, -.03), .0022, 4, "plastic", "#e5e2da", False)


def bx_strap(b, p, q, w, color):
    """납작한 끈 한 토막(앞뒤로 보인다). 폭 방향은 x"""
    quads(b, [(p[0]-w/2, p[1], p[2]), (p[0]+w/2, p[1], p[2]), (q[0]+w/2, q[1], q[2]), (q[0]-w/2, q[1], q[2])], [[0, 1, 2, 3]], "rubber", color, None, True)


# ═════════ 책상 위와 의자 곁의 소지품 ═════════
@P(L, "it-laptop", "S", tint="몸통 #b9bcbe(은색), #3a3d41(먹색), #e6e4df(흰색)", use="상판 위. 앉은 사람이 앞(+z)")
def _(b, l):
    """펼친 노트북 0.31 x 0.22, 화면은 뒤로 18도. 화면은 옅은 글줄(지어낸 것)"""
    body(b, .312, .218, [(.002, .003), (0, .005), (0, .014), (.0012, .0155)] if l == 0 else [(0, .003), (0, .0155)], .009, (3, 1, 0)[l], mat="panel", color=TINT); b.quad((-.135, -.030, .0159), (.135, -.030, .0159), (.135, .082, .0159), (-.135, .082, .0159), "plastic", "#26282b")
    if l == 0:
        b.quad((-.048, -.098, .0159), (.048, -.098, .0159), (.048, -.040, .0159), (-.048, -.040, .0159), "panel", "#a4a7a9")
        for i in range(1, 6): b.quad((-.135, -.030+i*.0187-.0006, .0162), (.135, -.030+i*.0187-.0006, .0162), (.135, -.030+i*.0187+.0006, .0162), (-.135, -.030+i*.0187+.0006, .0162), "plastic", "#4a4d50")
    with b.at((0, .108, .012), (-18, 0, 0)):
        bx(b, -.156, .156, 0, .006, 0, .208, "panel", TINT, .002); b.quad((-.153, -.0006, .003), (.153, -.0006, .003), (.153, -.0006, .205), (-.153, -.0006, .205), "glass", "#141618"); b.quad((-.146, -.0012, .014), (.146, -.0012, .014), (.146, -.0012, .197), (-.146, -.0012, .197), "lamp", "#46545f")
        if l < 2:
            for i in range((9, 4)[l]): z = .172-i*(.017, .036)[l]; w = (.17, .15, .18, .09, .17, .16, .175, .12, .06)[i]; b.quad((-.10, -.0018, z), (-.10+w, -.0018, z), (-.10+w, -.0018, z+.005), (-.10, -.0018, z+.005), "lamp", "#8695a0")


@P(L, "it-books", "XS", tint="맨 위 책의 표지 #7a3b36, #2f4a63, #c9b88f, #49604e", use="상판 위. yaw 를 바꿔")
def _(b, l):
    """책 세 권을 쌓은 더미 0.19 x 0.26 x 0.10, 조금씩 틀어짐"""
    z = 0
    for w, d, h, a, c in ((.188, .257, .034, 0, "#3f5a6b"), (.176, .248, .026, 7, "#b9a57e"), (.152, .225, .030, -9, TINT)):
        with b.at((0, 0, z), (0, 0, a)):
            body(b, w, d, [(0, 0), (0, .0025)], 0, 0, mat="paper", color=c); body(b, w, d, [(0, h-.0025), (0, h)], 0, 0, mat="paper", color=c); b.quad((-w/2, d/2, .0025), (-w/2, -d/2, .0025), (-w/2, -d/2, h-.0025), (-w/2, d/2, h-.0025), "paper", c); bx(b, -w/2+.004, w/2-.004, -d/2+.004, d/2-.004, .0025, h-.0025, "paper", "#e7e0cf", 0, "-x-z+z")
        z += h


@P(L, "it-note", "XS", tint="볼펜 #22324a, #a8322c, #2c2e31", use="상판 위. 앉은 사람이 앞(+z)")
def _(b, l):
    """펼친 공책 0.36 x 0.25 와 볼펜. 줄만 그어 있다"""
    n = (6, 3, 1)[l]; f = lambda t: .004+.011*math.sin(min(1, t*1.25)*pi)**.8*(1-t*.55)
    for s in (-1, 1):
        for i in range(n):
            t0, t1 = i/n, (i+1)/n; x0, x1 = s*.18*t0, s*.18*t1; q = [(x0, -.125, f(t0)), (x1, -.125, f(t1)), (x1, .125, f(t1)), (x0, .125, f(t0))]; b.raw(q, [[0, 1, 2, 3] if s > 0 else [3, 2, 1, 0]], "paper", "#f2efe6", 60)
        if l == 0:
            T = (.17, .333, .5, .667, .92)
            for j in range(8):
                y = .092-j*.024; k = 4 if (j*7+s) % 5 else 2
                for i in range(k): t0, t1 = T[i], T[i+1]; b.raw([(s*.18*t0, y, f(t0)+.0008), (s*.18*t1, y, f(t1)+.0008), (s*.18*t1, y+.0016, f(t1)+.0008), (s*.18*t0, y+.0016, f(t0)+.0008)], [[0, 1, 2, 3] if s > 0 else [3, 2, 1, 0]], "paper", "#8f97a4")
    bx(b, -.184, .184, -.129, .129, 0, .003, "paper", "#4d5a55", 0, "-z")
    rod(b, (.060, -.060, .020), (.135, .050, .016), .0042, (8, 5, 3)[l], "plastic", TINT)


@P(L, "it-cup", "XS", tint="몸통 #2f4a63, #d9d5ca, #6d7f6f, #b5563f", use="상판 위")
def _(b, l):
    """텀블러: 지름 72mm, 높이 0.20, 스테인리스 입, 검은 뚜껑"""
    n = (18, 10, 6)[l]; b.lathe([(.028, 0), (.030, .004), (.036, .125), (.037, .168)], n, mat="panel", color=TINT, caps="none"); b.lathe([(.037, .168), (.037, .176)], n, mat="stainless", color="#c9cccd", caps="none"); b.lathe([(.0375, .176), (.0375, .192), (.033, .200)], n, mat="plastic", color="#26282a", caps="top")


@P(L, "it-bag", "S", tint="천 #2b3038(먹색), #4a5a4c(녹회), #7a5a42(갈색), #3b4d68(남색)", use="바닥이나 의자 위. 앞이 +z, 끈이 뒤(-z)")
def _(b, l):
    """배낭 0.30 x 0.19 x 0.44: 둥근 천 몸통, 앞주머니, 지퍼 줄, 손잡이, 어깨끈"""
    k = (2, 1, 0)[l]
    with warp(b, lambda x, y, z: (x*(1-.16*max(0, (z-.24)/.2)**2), y*(1-.34*max(0, (z-.18)/.26)**1.6)+.012*(z/.44), z)): cushion(b, .30, .17, .435, (0, .01, 0), .05, k, color=TINT, crown=.012, soft=.055, seam=False)
    cushion(b, .235, .060, .215, (0, -.088, .035), .022, k, color=TINT, crown=.010, soft=.024, seam=False)
    if l < 2:
        n = (7, 4)[l]; P0 = [(-.045+.09*i/n, .030, .432+.028*math.sin(pi*i/n)) for i in range(n+1)]
        for i in range(n): rod(b, P0[i], P0[i+1], .006, 4, "rubber", "#1c1d1f")
        for s in (-1, 1):
            Q = [(s*.055, .070, .405), (s*.075, .118, .30), (s*.085, .125, .17), (s*.105, .098, .05)]
            for i in range(3): bx_strap(b, Q[i], Q[i+1], .046, "#1f2124")
        b.quad((-.10, -.1215, .205), (.10, -.1215, .205), (.10, -.1215, .211), (-.10, -.1215, .211), "rubber", "#17181a")


# ═════════ 법학도서관 ═════════
@P(L, "law-col", "M", use="옛 정면 앞 네 기둥. 간격 2.75m")
def _(b, l):
    """옛 국산법학도서관 기둥: 모를 딴 팔각 화강석, 네모 받침 두 단, 위로 갈수록 가늘다. 높이 6.7"""
    c, d = "#b1b0a9", "#a3a29b"; B_ = .010 if l == 0 else 0
    def oc(r, z): q = r*.42; return [(r, -q, z), (r, q, z), (q, r, z), (-q, r, z), (-r, q, z), (-r, -q, z), (-q, -r, z), (q, -r, z)]
    b.box(.86, .86, .62, mat="granite", color=d, bevel=B_, open="-z"); b.box(.78, .78, .10, (0, 0, .62), mat="granite", color=c, bevel=B_*1.6, open="-z"); b.box(.72, .72, .08, (0, 0, .72), mat="granite", color=c, bevel=B_*1.6, open="-z")
    ring(b, [oc(r, z) for r, z in ((.33, .80), (.33, 1.55), (.315, 1.565), (.255, 6.10))], "granite", c, 20, caps=False)
    if l == 0:
        for z, r in ((2.62, .3052), (3.70, .2923), (4.78, .2794)): ring(b, [oc(r*1.001, z), oc(r*1.001, z+.012)], "granite", "#7d7c76", 20, caps=False)  # 돌 이음매
    ring(b, [oc(r, z) for r, z in (((.255, 6.10), (.285, 6.11), (.285, 6.17), (.262, 6.18), (.262, 6.28), (.33, 6.36), (.33, 6.42), (.38, 6.46), (.38, 6.70)) if l < 2 else ((.255, 6.10), (.27, 6.28), (.38, 6.46), (.38, 6.70)))], "granite", d, 20)


@P(L, "mag-shelf", "M", tint="옆판과 선반 #d9d6cc(미색), #b98d5f(나무)", use="벽을 등지거나 등을 맞대고 줄짓는다. 폭 0.90")
def _(b, l):
    """신간 연속간행물 진열 서가 한 칸: 비스듬한 네 단에 표지가 보이게 세운 잡지, 밑은 지난 호 칸. 0.90 x 0.42 x 1.62(추정). 표지는 빈 색면"""
    cov = ("#c9d4d8", "#b8503f", "#2f4f6b", "#e6dfcc", "#6f8a6a", "#d8a34c", "#4d5560", "#b7c4a8", "#8c3a45", "#dfe3e2", "#3f7a84", "#caa58a"); W = .90
    for s in (-1, 1): bx(b, s*W/2-.009, s*W/2+.009, -.02, .21, 0, 1.62, "panel", TINT, .002, "-z"); b.prism([(-.21, 0), (.02, 0), (.02, .30), (-.21, .30)], .018, (s*W/2-.009, 0, 0), (90, 0, 90), "panel", TINT)
    b.quad((-W/2, .20, .05), (W/2, .20, .05), (W/2, .20, 1.62), (-W/2, .20, 1.62), "panel", "#c9c7bf"); bx(b, -W/2, W/2, -.02, .21, 1.60, 1.62, "panel", TINT)
    bx(b, -W/2+.01, W/2-.01, -.20, .20, .27, .29, "panel", TINT); bx(b, -W/2+.01, W/2-.01, -.19, .20, 0, .06, "panel", "#6e7174", 0, "-z")
    k = 0
    for j in range(4):
        z = .315+j*.32; y0, y1 = -.17+j*.028, .02+j*.028
        with b.at((0, y0, z), (-24, 0, 0)):
            bx(b, -W/2+.012, W/2-.012, -.004, .008, 0, .285, "panel", TINT, 0, "-x+x"); bx(b, -W/2+.012, W/2-.012, -.036, -.004, 0, .010, "panel", TINT, 0, "-x+x"); bx(b, -W/2+.012, W/2-.012, -.038, -.034, 0, .030, "panel", TINT, 0, "-x+x")
            for i in range(4):
                c = cov[(k*5+j) % 12]; k += 1; x = -.327+.218*i; w, h = .186-.010*(k % 3), .262-.014*(k % 4)
                if l < 2: bx(b, x-w/2, x+w/2, -.013, -.005, .010, .010+h, "paper", c)
                else: face(b, x-w/2, .010, x+w/2, .010+h, -.012, "paper", c)
                if l == 0:
                    e = "#f2efe6" if k % 3 else "#23262a"; face(b, x-w/2+.012, h-.036, x+w/2-.012-.03*(k % 2), h-.012, -.0135, "paper", e); face(b, x-w/2+.012, .035, x+w/2-.012, .035+h*(.34+.1*(k % 3)), -.0135, "paper", shade(c, .78 if k % 2 else 1.18)); face(b, x-w/2+.012, .019, x-w/2+.07, .026, -.0135, "paper", e)
    if l < 2:
        for i in range(3): bx(b, -.30+.27*i-.09, -.30+.27*i+.09, -.13, .10, .06, .10+.035*(i % 2), "paper", ("#d8d2c4", "#8f9ba3", "#c7b7a0")[i])


# ═════════ 관정관 2층 헤리티지 라운지 ═════════
def legs(b, l, pts, mat="wood", color=OAKL, r0=.0135, r1=.0175):
    """위로 갈수록 굵은 둥근 다리"""
    for a, c in pts: b.tube([a, c], r1, (8, 5, 3)[l], mat, color, caps=False, scale=[r0/r1, 1])


@P(G, "gw-chair", "M", use="앉는 사람은 앞(+z). 관악의 테이블 둘레")
def _(b, l):
    """관악의 테이블 의자: 넓은 등판이 팔걸이까지 한 덩어리로 휘어 도는 참나무 의자, 둥근 상아색 가죽 좌판. 0.60 x 0.55 x 0.80"""
    legs(b, l, [((s*.255, -.215, 0), (s*.272, -.185, .650)) for s in (-1, 1)]+[((s*.225, .245, 0), (s*.215, .195, .690)) for s in (-1, 1)])
    for s in (-1, 1): bar(b, (s*.262, -.195, .405), (s*.222, .215, .395), .020, .050, "wood", OAKL, caps=False)
    bar(b, (-.262, -.200, .400), (.262, -.200, .400), .020, .050, "wood", OAKL, caps=False); bar(b, (-.220, .218, .400), (.220, .218, .400), .020, .046, "wood", OAKL, caps=False)
    # 등판과 팔걸이: 위에서 본 U 자를 따라 단면이 넓어졌다 좁아진다
    k = (17, 9, 7)[l]; rows = []
    for i in range(k):
        t = -1+2*i/(k-1); a = abs(t); q = min(1, a/.62); sg = 1 if t >= 0 else -1
        if a <= .62: th = rad(90-q*78); x, y = .268*cos(th)*1.02, -.02+.268*sin(th); nx, ny = cos(th), sin(th)
        else: u = (a-.62)/.38; x, y = .268+.010*u, .036-.262*u; nx, ny = 1, 0
        h = .138*(1-smoothstep(.34, .66, a))+.028; tk = .021+.013*smoothstep(.40, .80, a); z = .664+.012*(1-smoothstep(.5, .8, a)); lean = .040*(1-smoothstep(.30, .62, a)); x *= sg; nx *= sg
        pr = [(-tk/2, 0), (tk/2, 0), (tk/2+lean, h), (-tk/2+lean, h)] if l else [(-tk/2+.004, 0), (tk/2-.004, 0), (tk/2, .005), (tk/2+lean, h-.005), (tk/2+lean-.004, h), (-tk/2+lean+.004, h), (-tk/2+lean, h-.005), (-tk/2, .005)]
        rows.append([(x+nx*u, y+ny*u, z+v) for u, v in pr])
    ring(b, rows, "wood", OAKL, 50)
    n = (18, 10, 6)[l]; o = lambda r, z, d=0: [(r*.262*cos(2*pi*i/n), -.005+r*.238*sin(2*pi*i/n), z) for i in range(n)]
    ring(b, [o(.90, .418), o(.995, .432), o(1, .448), o(.93, .468), o(.55, .478)] if l < 2 else [o(.95, .420), o(1, .450), o(.75, .474)], "fabric", CREAM, 70)


@P(G, "gw-chair2", "M", use="긴 흰 상판 책상과 작은 탁자 둘레")
def _(b, l):
    """포커스석 의자: 곧은 넓은 등판과 짧은 팔걸이가 이어진 참나무 의자, 안장처럼 꺼진 회베이지 좌판. 0.58 x 0.54 x 0.79"""
    legs(b, l, [((s*.262, -.205, 0), (s*.262, -.195, .645)) for s in (-1, 1)]+[((s*.245, .240, 0), (s*.235, .205, .700)) for s in (-1, 1)])
    for y, x in ((-.200, .262), (.222, .240)): bar(b, (-x, y, .388), (x, y, .388), .020, .056, "wood", OAKL, caps=False)
    for s in (-1, 1):
        bar(b, (s*.260, -.195, .398), (s*.240, .215, .392), .020, .046, "wood", OAKL, caps=False); p = [(s*.262, -.222, .652), (s*.264, -.03, .662), (s*.246, .175, .684), (s*.205, .236, .700)]
        b.sweep(rrect(.034, .024, .008, 1) if l == 0 else [(-.017, -.012), (.017, -.012), (.017, .012), (-.017, .012)], p if l < 2 else [p[0], p[2], p[3]], mat="wood", color=OAKL, smooth=60)
    xs = lines(.46, (8, 4, 2)[l]); f = lambda x, z: (x, .232-.62*x*x+(z-.66)*.22, z); n = 1
    V = [f(x, z) for z in (.665, .792-.0) for x in xs]; V = [f(x, .665+.012*(2*x/.46)**2) for x in xs]+[f(x, .795-.022*(2*x/.46)**2) for x in xs]; k = len(xs); W = [(x, y+.019, z) for x, y, z in V]
    b.raw(V+W, [[i, i+1, k+i+1, k+i] for i in range(k-1)]+[[2*k+k+i, 3*k+i+1, 2*k+i+1, 2*k+i] for i in range(k-1)]+[[k+i, k+i+1, 3*k+i+1, 3*k+i] for i in range(k-1)]+[[2*k+i, 2*k+i+1, i+1, i] for i in range(k-1)]+[[0, k, 3*k, 2*k], [2*k-1, k-1, 3*k-1, 4*k-1]], "wood", OAKL, 40)
    with warp(b, lambda x, y, z: (x, y, z+.030*(2*x/.50)**2-.012*max(0, -y/.22))): cushion(b, .50, .45, .050, (0, -.005, .412), (.05, .05), (3, 2, 1)[l], color="#b5a898", crown=.004, seam=False, soft=.020)


@P(G, "gw-trestle", "XS", use="관악의 테이블 다리. 상판 밑(높이 0.69)에 닿는다. 상판 폭 방향이 z")
def _(b, l):
    """관악의 테이블 다리틀: 130mm 통나무 다리 둘과 낮은 가로대, 윗보"""
    for s in (-1, 1): b.box(.130, .130, .690, (0, s*.47, 0), mat="wood", color=OAKR, bevel=.004 if l == 0 else 0, open="+z")
    bx(b, -.022, .022, -.405, .405, .150, .250, "wood", shade(OAKR, .94), 0, "-y+y"); bx(b, -.030, .030, -.405, .405, .585, .690, "wood", shade(OAKR, .90), 0, "-y+y+z")


@P(G, "gw-pendant", "XS", nominal=(6, 1, 1), stretch="x", ground=False, cast=False, use="size [길이,1,1]. 원점은 등 윗면 가운데. 상판에서 0.9m 위")
def _(b, l):
    """두 줄 선 등: 검은 통 둘(0.26 간격)과 밑의 빛 띠"""
    A0, A1 = (0, 0, .5), (1, 0, .5)
    for s in (-1, 1):
        y = s*.13; ext(b, [(y-.017, -.055), (y+.017, -.055), (y+.017, 0), (y-.017, 0)], "x", 0, 0, A0, A1, "panel", "#26231f")
        b.raw([(0, y-.010, -.0556), (0, y+.010, -.0556), (0, y+.010, -.0556), (0, y-.010, -.0556)], [[0, 1, 2, 3]], "lamp", "#fff6e6", anchors=[A0, A0, A1, A1])
    for a, o in ((0, .30), (1, -.30)):  # 끝을 잇는 나무 토막
        b.anchor(a, 0, .5); b.box(.045, .226, .018, (o, 0, -.045), mat="wood", color=OAKL, open="-y+y")


@P(G, "gw-hang", "XS", nominal=(1, 1, 1), stretch="xy", ground=False, cast=False, use="size [옆줄이 벌어지는 폭, 내려오는 길이, 1]. 원점은 등 윗면 가운데이고 위로 천장까지")
def _(b, l):
    """선 등을 매다는 줄: 천장 한 점에서 곧은 줄 하나와 양옆으로 비스듬한 줄 둘, 조임쇠, 나무 토막"""
    n = (5, 3, 3)[l]; r = .0032; c = "#2a2622"; mid = (.5, 1, .5)
    for a in ((.5, 0, .5), (0, 0, .5), (1, 0, .5)):
        P_ = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for i in range(n)]; V = [(x, y, 0) for x, y in P_]+[(x, y, -.02) for x, y in P_]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "rubber", c, 80, anchors=[a]*n+[mid]*n)
    b.anchor(.5, 1, .5); b.cyl(.045, .010, (0, 0, -.010), mat="panel", color="#2d2926", n=(12, 8, 5)[l]); b.anchor(.5, 0, .5); b.box(.045, .226, .018, (0, 0, -.045), mat="wood", color=OAKL, open="-y+y")
    if l == 0: b.box(.018, .018, .055, (0, 0, .03), mat="panel", color="#3a3632"); b.anchor(.5, 1, .5); b.box(.016, .016, .05, (0, 0, -.13), mat="panel", color="#3a3632")


def wallbay(b, l, kind):
    """참나무 칸막이 한 칸(폭 0.90, 높이 2.40). 기둥은 왼쪽만"""
    W, H = .90, 2.40; x0, x1 = -W/2, W/2; c = OAKM; P_ = shade(c, 1.05)
    bx(b, x0-.035, x0+.035, -.085, .085, 0, H, "wood", c, .002, "-z+z"); bx(b, x0+.035, x1-.035, -.075, .075, 0, .05, "wood", shade(c, .8), 0, "-z-x+x")
    oaky(b, x0+.035, .05, x1-.035, .985, -.012, P_); oaky(b, x0+.035, .05, x1-.035, .985, .012, P_, True); bx(b, x0+.035, x1-.035, -.070, .070, .985, 1.025, "wood", c, .002, "-x+x"); bx(b, x0+.035, x1-.035, -.070, .070, 2.06, 2.095, "wood", c, 0, "-x+x"); bx(b, x0+.035, x1-.035, -.080, .080, H-.05, H, "wood", c, 0, "-x+x+z")
    b.quad((x0+.035, .055, 2.095), (x1-.035, .055, 2.095), (x1-.035, .055, H-.05), (x0+.035, .055, H-.05), "wood", shade(c, .55)); b.quad((x1-.035, .054, 2.095), (x0+.035, .054, 2.095), (x0+.035, .054, H-.05), (x1-.035, .054, H-.05), "wood", shade(c, .8))
    if kind == "p": oaky(b, x0+.035, 1.025, x1-.035, 2.06, -.012, P_); oaky(b, x0+.035, 1.025, x1-.035, 2.06, .012, P_, True)
    elif kind == "g": b.quad((x0+.035, 0, 1.025), (x1-.035, 0, 1.025), (x1-.035, 0, 2.06), (x0+.035, 0, 2.06), "tinted", "#6d6654")
    else:
        n = (17, 17, 9)[l]
        for i in range(n):
            z = 1.055+.985*i/(n-1); h = (.012, .012, .024)[l]
            if l < 2: bx(b, x0+.035, x1-.035, -.026, .026, z-h/2, z+h/2, "wood", c, 0, "-x+x")
            else: b.quad((x0+.035, -.026, z-h), (x1-.035, -.026, z-h), (x1-.035, -.026, z+h), (x0+.035, -.026, z+h), "wood", c, None, True)


for _k, _d in (("p", "나무판"), ("g", "어두운 유리"), ("l", "가로 살")):
    def _mk(k):
        def f(b, l): wallbay(b, l, k)
        return f
    _f = _mk(_k); _f.__doc__ = f"라운지 참나무 칸막이 한 칸({_d}): 기둥 간격 0.90, 높이 2.40, 1m 에 가로대, 맨 위 얕은 칸"; P(G, "gw-wall-"+_k, "S", use="p, g, l 을 섞어 0.9m 간격으로 잇는다. 라운지 쪽이 앞")(_f)


@P(G, "gw-booth", "M", use="벽을 등지고 1.24m 간격으로 잇는다. 앞이 열린 쪽")
def _(b, l):
    """포커스석 한 칸: 참나무로 두른 벽감 안에 검은 상판 책상(1.0 x 0.7), 회색 쇠다리, 상아색 방석 의자, 둥근 유리 벽등, 옷걸이. 1.24 x 1.20 x 2.30"""
    W, D, H = 1.24, 1.20, 2.30; c = OAKM; T = .040
    for s in (-1, 1):
        X = s*W/2; bx(b, min(X, X-s*T), max(X, X-s*T), -D/2, -D/2+.02, 0, H, "wood", c, 0, "-z"); oakx(b, X-s*T, -D/2+.02, 0, D/2, H-T, -s, c); oakx(b, X, -D/2+.02, 0, D/2, H, s, c)
    oaky(b, -W/2+T, 0, W/2-T, H-T, D/2-.03, shade(c, 1.04)); b.quad((W/2, D/2, 0), (-W/2, D/2, 0), (-W/2, D/2, H), (W/2, D/2, H), "wood", shade(c, .7)); bx(b, -W/2+T, W/2-T, -D/2, D/2, H-T, H, "wood", c, .002, "-x+x")
    if l < 2:
        for i in range(1, 4): x = -W/2+T+(W-2*T)*i/4; face(b, x-.0015, .02, x+.0015, H-T, D/2-.0308, "dark", "#5b4227")
    bx(b, -W/2+T, -W/2+T+.70, -.42, D/2-.03, .715, .735, "panel", "#211d1b", .002)  # 책상
    for y in (-.36, .16):
        bx(b, -.045, -.015, y-.015, y+.015, 0, .715, "panel", "#6b6f73", 0, "-z+z")
    if l < 2: bx(b, -.045, -.015, -.345, .145, .20, .23, "panel", "#6b6f73", 0, "-y+y")
    bx(b, .14, W/2-T, -.34, D/2-.03, .36, .40, "wood", OAKL, .002); cushion(b, .44, .88, .075, (.36, .12, .40), .02, (2, 1, 0)[l], color=CREAM, crown=.006, seam=l == 0)
    bx(b, .16, .19, -.32, -.29, 0, .36, "panel", "#6b6f73", 0, "-z+z")
    n = (14, 9, 5)[l]; k = (7, 5, 3)[l]; b.lathe([(.075*sin(pi*i/k), .075-.075*cos(pi*i/k)) for i in range(k+1)], n, (0, D/2-.030-.115, 1.455-.075), mat="lamp", color="#ffeccb", caps="none"); b.cyl(.030, .042, (0, D/2-.030, 1.455), (90, 0, 0), "stainless", "#c9b48c", (10, 6, 4)[l])
    if l == 0: b.cyl(.007, .06, (.40, D/2-.030, 1.62), (90, 0, 0), "panel", "#2d2a28", 7); b.cyl(.016, .008, (.40, D/2-.086, 1.62), (90, 0, 0), "panel", "#2d2a28", 9); bx(b, -.52, -.34, D/2-.036, D/2-.030, .80, .87, "plastic", "#35383b", .001)


@P(G, "gw-easy", "S", use="앉는 사람은 앞(+z). 검은 원탁과 짝")
def _(b, l):
    """휴게 팔걸이의자: 참나무 각재로 짠 네모틀, 바닥을 따라 도는 다리, 회베이지 방석, 휜 등판. 0.70 x 0.66 x 0.72"""
    c = "#c5955f"; e = 0
    for s in (-1, 1):
        x = s*.335
        for a, d in (((x, -.31, 0), (x, -.31, .575)), ((x, .31, 0), (x, .31, .700))): bar(b, (a[0], a[1], a[2]), (d[0], d[1], d[2]), .026, .036, "wood", c, up=(0, 1, 0), bev=.002)
        for z in (.015, .560): bar(b, (x, -.295, z), (x, .295, z), .026, .030, "wood", c, caps=False)
        if l < 2: bar(b, (s*.322, -.295, .27), (s*.322, .295, .25), .020, .040, "wood", c, caps=False)
    bar(b, (-.322, -.300, .27), (.322, -.300, .27), .022, .044, "wood", c, caps=False); bar(b, (-.322, .300, .25), (.322, .300, .25), .022, .044, "wood", c, caps=False)
    xs = lines(.70, (6, 3, 1)[l]); k = len(xs); f = lambda x, z, o: (x, .318+o+.030*(1-(2*x/.70)**2)+(z-.55)*.16, z); V = [f(x, z, o) for o in (0, .022) for z in (.545, .720) for x in xs]
    b.raw(V, [[i, i+1, k+i+1, k+i] for i in range(k-1)]+[[3*k+i, 3*k+i+1, 2*k+i+1, 2*k+i] for i in range(k-1)]+[[k+i, k+i+1, 3*k+i+1, 3*k+i] for i in range(k-1)]+[[2*k+i, 2*k+i+1, i+1, i] for i in range(k-1)]+[[0, k, 3*k, 2*k], [2*k-1, k-1, 3*k-1, 4*k-1]], "wood", c, 40)
    cushion(b, .635, .620, .125, (0, 0, .285), .025, (3, 2, 1)[l], rot=(3, 0, 0), color="#a69f93", crown=.022)


@P(G, "gw-round", "XS")
def _(b, l):
    """검은 원탁: 지름 0.52, 높이 0.45, 벌어진 세 다리"""
    n = (22, 12, 7)[l]; b.lathe([(.252, .438), (.262, .444), (.262, .452), (.258, .455)] if l == 0 else [(.258, .438), (.262, .455)], n, mat="panel", color="#1f1d1d")
    for i in range(3): a = rad(90+120*i); rod(b, (.225*cos(a), .225*sin(a), 0), (.130*cos(a), .130*sin(a), .44), .008, (7, 4, 3)[l], "panel", "#1f1d1d", False)


@P(G, "gw-rail", "M", use="바닥에서 천장까지 선 책 진열대. 앞뒤 모두 같다")
def _(b, l):
    """2단 책 진열대: 짙은 쇠기둥 셋(높이 2.70)에 걸린 참나무 판과 턱, 표지가 보이게 기댄 책. 폭 3.60. 표지는 빈 색면"""
    cov = ("#6d7f68", "#d9d3c4", "#cfc6b2", "#5d6a57", "#3f5a4c", "#3b5648", "#41604f", "#b7966a", "#ad8a5e", "#7f8c92", "#4a90c2", "#c9553a", "#d6c443", "#e6e2d8", "#c49e8d", "#bd9484", "#ddd6c7", "#e9e7e0")
    for x in (-1.25, 0, 1.25): bx(b, x-.020, x+.020, -.020, .020, 0, 2.70, "panel", "#565b60", .002, "-z+z")
    k = 0
    for z in (.78, 1.36):
        for s in (-1, 1):
            y0, y1 = sorted((s*.022, s*.042)); bx(b, -1.80, 1.80, y0, y1, z, z+.34, "wood", OAKM, 0, "-z"+("-y" if s < 0 else "+y")); oakh(b, -1.80, z, 1.80, z+.34, s*.042, OAKM, s); y0, y1 = sorted((s*.022, s*.150)); bx(b, -1.86, 1.86, y0, y1, z-.022, z, "wood", OAKM, .002)
            if l < 2: y0, y1 = sorted((s*.140, s*.150)); bx(b, -1.86, 1.86, y0, y1, z, z+.012, "wood", OAKM, 0, "-z")
            for i in range(9):
                x = -1.52+.38*i+.03*((i*7+k) % 3-1); w, h = .135+.01*(i % 3), .195+.012*((i+k) % 3); c = cov[(i+k*9) % 18] if s < 0 else cov[(i*5+k*3) % 18]
                with b.at((x*(-s if s > 0 else 1), s*.110, z), (0, 0, 180 if s > 0 else 0)):
                    with b.at((0, 0, 0), (-16, 0, 0)):
                        if l < 2: bx(b, -w/2, w/2, 0, .014, 0, h, "paper", c)
                        else: face(b, -w/2, 0, w/2, h, 0, "paper", c)
                        if l == 0: face(b, -w/2+.012, h*.62, w/2-.03, h*.72, -.0006, "paper", shade(c, .6 if i % 2 else 1.35)); bx(b, w/2-.001, w/2+.0005, .002, .012, .003, h-.003, "paper", "#efe9da", 0)
            k += 1


@P(G, "gw-bench", "S", nominal=(2.4, 1, 1), stretch="x", use="size [길이,1,1]. 앉는 쪽이 앞(+z)")
def _(b, l):
    """상아색 긴의자: 들인 참나무 굽 위에 얇은 앉음판과 낮은 등받이. 깊이 0.62, 앉는 높이 0.42"""
    A0, A1 = (0, 0, .5), (1, 0, .5); b.anchor(.5, 0, .5)
    slab(b, 0, .56, .045, (0, -.02, .30), .002, .002, 1, color=OAKM, stx=True)
    for a, o in ((0, .30), (1, -.30)): b.anchor(a, 0, .5); b.box(.42, .44, .30, (o, 0, 0), mat="wood", color=OAKM, open="-z+z")
    b.anchor(.5, 0, .5); cushion(b, -.01, .50, .085, (0, -.045, .345), .018, (2, 1, 0)[l], color="#e4dccd", crown=.004, stx=True); ext(b, [(.20, .30), (.30, .30), (.30, .74), (.23, .74), (.20, .72)], "x", 0, 0, A0, A1, "fabric", "#e4dccd")
    if l == 0:
        for a, o in ((0, .60), (1, -.60)): b.anchor(a, 0, .5); b.box(.075, .004, .045, (o, .198, .60), mat="plastic", color="#7d776c")


@P(G, "gw-long", "M", use="의자는 gw-chair2 를 한쪽에 넷씩 0.85m 간격으로")
def _(b, l):
    """포커스 영역 긴 책상: 흰 인조석 상판 3.60 x 1.30(두께 60mm), 참나무 다리판, 가운데 회색 선 등(높이 0.42)과 전원 홈"""
    slab(b, 3.60, 1.30, .060, (0, 0, .68), .004, .003, 1, mat="plastic", color="#dcd5ca")
    for s in (-1, 1): bx(b, s*1.42-.05, s*1.42+.05, -.42, .42, 0, .68, "wood", OAKM, .003, "-z+z")
    bx(b, -1.37, 1.37, -.10, .10, .48, .68, "wood", shade(OAKM, .92), 0, "-x+x+z"); bx(b, -1.50, 1.50, -.045, .045, .740, .7415, "alu", "#8b8f92", 0, "-z")
    for x in (-1.20, -.40, .40, 1.20): bx(b, x-.012, x+.012, -.012, .012, .74, 1.150, "alu", "#a9adb0", 0, "-z+z")
    bx(b, -1.55, 1.55, -.045, .045, 1.150, 1.178, "alu", "#a2a6a9", .002); b.quad((-1.53, .030, 1.1494), (1.53, .030, 1.1494), (1.53, -.030, 1.1494), (-1.53, -.030, 1.1494), "lamp", "#fff7ea")
    if l == 0:
        for x in (-.8, 0, .8): bx(b, x-.11, x+.11, -.036, .036, .7415, .744, "plastic", "#ecebe6", 0, "-z"); [bx(b, x+u-.022, x+u+.022, -.022, .022, .744, .7446, "dark", "#55585a", 0, "-z") for u in (-.06, .06)]


@P(G, "gw-stair", "L", use="2층에서 3층으로 오르는 계단 아래쪽. +x 끝이 바닥, -x 끝이 참. 천장(2.7) 위로 이어진다")
def _(b, l):
    """검은 철 계단: 두꺼운 옆판, 참, 유리 난간과 둥근 손잡이. 폭 1.60. 바닥에서 1.95m 참까지(추정)"""
    K = "#1c1b1b"; n = 11; rs, rn = 1.95/n, .29; W = .80; xs = 1.75  # 바닥 쪽 첫 단
    prof = [(xs+.10, 0), (xs+.10, .10)]; top = xs-rn*n
    side = [(xs+.12, 0), (xs+.12, .30), (top+.05, 1.95+.12), (-2.95, 1.95+.12), (-2.95, 1.62), (top-.10, 1.62), (xs-.42, 0)]
    for s in (-1, 1): b.prism(side, .020, (0, s*W+(.02 if s < 0 else 0)*0+(0 if s < 0 else .020), 0), (90, 0, 0), "panel", K)
    b.raw([(xs-.42, -W, .02), (xs-.42, W, .02), (top-.10, W, 1.62), (top-.10, -W, 1.62)], [[3, 2, 1, 0]], "panel", K); bx(b, -2.95, top-.10, -W, W, 1.62, 1.64, "panel", K, 0, "+z-y+y")
    for i in range(n):
        x = xs-rn*i; z = rs*(i+1); bx(b, x-rn-.02, x, -W, W, z-.035, z, "granite", "#4b4a49", .003, "-y+y")
        if l < 2: b.quad((x-.002, W, z-rs), (x-.002, -W, z-rs), (x-.002, -W, z-.035), (x-.002, W, z-.035), "panel", "#2a2929")
    bx(b, -2.95, top, -W, W, 1.915, 1.95, "granite", "#4b4a49", 0, "-y+y"); b.quad((-2.95, -W, 1.64), (-2.95, W, 1.64), (-2.95, W, 2.07), (-2.95, -W, 2.07), "panel", K, None, True)
    for s in (-1, 1):
        y = s*(W-.03); a, c, d = (xs-.05, y, .20), (top, y, 2.05), (-2.90, y, 2.05); V = [a, c, (c[0], y, c[2]+.95), (a[0], y, a[2]+.95)]; quads(b, V, [[0, 1, 2, 3]], "clear", "#cfdedd"); V = [c, d, (d[0], y, d[2]+.95), (c[0], y, c[2]+.95)]; quads(b, V, [[0, 1, 2, 3]], "clear", "#cfdedd")
        y2 = s*(W-.10); p = [(xs+.02, y2, .98), (top, y2, 2.86), (-2.88, y2, 2.86)]; b.tube(p, .019, (8, 5, 3)[l], "panel", "#2a2826")
        for t in (0, .5, 1): q = Vector(a).lerp(Vector(c), t); bx(b, q.x-.012, q.x+.012, y-.025, y+.025, q.z-.12, q.z+1.0, "panel", K, 0, "-z")
        bx(b, -2.92, -2.90, y-.025, y+.025, 1.95, 3.0, "panel", K, 0, "-z")


def rock(b, l, seed, w, d, h):
    r = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=(3, 2, 1)[l], radius=1); ph = [(r.uniform(.7, 2.4), Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))).normalized(), r.uniform(0, 6)) for _ in range(9)]
    cut = [(Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.2, 1))).normalized(), r.uniform(.62, .86)) for _ in range(7)]
    for v in bm.verts:
        p = v.co.normalized(); k = 1+sum(.055*math.sin(f*4*p.dot(a)+q) for f, a, q in ph); p = p*k
        for a, t in cut:
            s = p.dot(a)
            if s > t: p = p-a*(s-t)*.85
        v.co = Vector((p.x*w/2, p.y*d/2, max(-.04, p.z*h*.62+h*.34)))
    b.bm(bm, "rock", "#66706a", 28)


@P(G, "rock-a", "XS", use="자갈밭의 조경석. s 와 yaw 를 바꿔 쓴다")
def _(b, l):
    """검푸른 조경석: 0.80 x 0.52 x 0.42"""
    rock(b, l, 4, .80, .52, .42)


@P(G, "rock-b", "XS")
def _(b, l):
    """납작한 조경석: 0.62 x 0.46 x 0.26"""
    rock(b, l, 11, .62, .46, .26)


@P(G, "slat", "XS", nominal=(3, 1, 1), stretch="x", ground=False, tint="#c49a68(빛의 길 참나무), #dcd8d0(수장고 복도 흰 살), #a9a59e(아카이브 회색 살)", use="size [길이,1,1]. 천장 살 하나. 원점은 살 윗면")
def _(b, l):
    """천장 살: 50 x 100mm 각재"""
    ext(b, [(-.025, -.10), (.025, -.10), (.025, 0), (-.025, 0)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "wood", TINT)


# ═════════ 본관 4층 헤리티지 라이브러리 ═════════
def sofa(b, l, n):
    """n 인 소파: 낮은 참나무 단 위에 두툼한 방석. 오른쪽 끝(+x)으로 단이 나와 곁탁자가 된다"""
    w = .76*n; W = w+.44; x0 = -W/2; T = TAUPE; e = .46; X = W+e; k = (2, 1, 0)[l]; ka = (1, 1, 0)[l]
    slab(b, X, .98, .090, (x0+X/2, 0, .105), .004, .003, 1, color=OAKM); bx(b, x0+.04, x0+X-.04, -.44, .44, .085, .105, "panel", "#2a2826", 0, "+z-z")
    for x in (x0+.14, x0+X/2, x0+X-.14):
        for y in (-.40, .40): b.cyl(.012, .087, (x, y, 0), mat="panel", color="#1f1d1c", n=(8, 5, 3)[l], caps="none")
    for s in (-1, 1): cushion(b, .20, .90, .36, (s*(W/2-.10), .02, .195), .02, ka, color=T, crown=.006, soft=.03, seam=False)
    cushion(b, w+.02, .20, .36, (0, .36, .195), .02, ka, color=T, crown=.006, soft=.03, seam=False); body(b, w+.02, .70, [(0, .195), (0, .30)], .01, 1 if l < 2 else 0, (0, -.09, 0), mat="fabric", color=shade(T, .95), caps="none")
    for i in range(n):
        x = -w/2+.38+.76*i; cushion(b, .752, .715, .150, (x, -.088, .300), .035, k, color=T, crown=.020, soft=.035); cushion(b, .74, .185, .40, (x, .205, .425), .035, k, rot=(-9, 0, 0), color=T, crown=.012, soft=.045, seam=False)
    if l == 0: bx(b, x0+X-.30, x0+X-.18, -.06, .06, .195, .197, "plastic", "#6d5b45", 0, "-z")


@P(G, "ht-sofa2", "M", use="앉는 쪽이 앞(+z). 단이 오른쪽(+x)으로 나온다. 반대쪽은 s:[-1,1,1] 대신 자리를 바꿔 쓴다")
def _(b, l):
    """수장고 복도 2인 소파: 회갈색 천 방석을 참나무 단에 얹고 단 끝이 곁탁자. 2.42 x 0.98 x 0.80"""
    sofa(b, l, 2)


@P(G, "ht-sofa3", "M")
def _(b, l):
    """3인 소파. 3.18 x 0.98 x 0.80"""
    sofa(b, l, 3)


@P(G, "ht-otto", "S")
def _(b, l):
    """등받이 없는 두 칸 의자: 참나무 단, 검은 가는 다리. 1.62 x 0.72 x 0.46"""
    slab(b, 1.62, .72, .090, (0, 0, .105), .004, .003, 1, color=OAKM); bx(b, -.76, .76, -.31, .31, .087, .105, "panel", "#2a2826", 0, "+z-z")
    for x in (-.68, 0, .68):
        for y in (-.29, .29): b.cyl(.011, .087, (x, y, 0), mat="panel", color="#1f1d1c", n=(8, 5, 3)[l], caps="none")
    for s in (-1, 1): body(b, .80, .70, [(0, .195), (0, .285)], .02, (2, 1, 0)[l], (s*.402, 0, 0), mat="fabric", color=shade(TAUPE, .95), caps="none"); cushion(b, .802, .705, .150, (s*.402, 0, .285), .035, (2, 1, 1)[l], color=TAUPE, crown=.022, soft=.038)


@P(G, "ht-table", "XS")
def _(b, l):
    """낮은 네모 참나무 탁자 1.15 x 1.15 x 0.30, 검은 들인 다리"""
    slab(b, 1.15, 1.15, .060, (0, 0, .24), .004, .003, 1, color=OAKM); bx(b, -.50, .50, -.50, .50, .20, .24, "wood", shade(OAKM, .8), 0, "+z")
    for s in (-1, 1): bx(b, s*.46-.018, s*.46+.018, -.46, .46, 0, .20, "panel", "#2a2826", 0, "+z")


@P(G, "ht-lamp", "S", use="소파 단 끝(윗면 0.195)이나 탁자 위")
def _(b, l):
    """주름갓 원통등: 나무 받침, 놋쇠 대, 지름 0.15 세로 주름 갓. 높이 0.62"""
    b.cyl(.033, .115, (0, 0, 0), mat="wood", color="#8a5a34", n=(14, 8, 5)[l], bevel=.003); b.cyl(.006, .50, (0, 0, .11), mat="chrome", color="#b08a52", n=(8, 5, 3)[l], caps="none"); n = (36, 16, 8)[l]
    V = [((.076 if i % 2 or l else .070)*cos(2*pi*i/n), (.076 if i % 2 or l else .070)*sin(2*pi*i/n), z) for z in (.205, .585) for i in range(n)]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "lamp", "#d9b98a", 20)
    b.cyl(.073, .003, (0, 0, .585), mat="lamp", color="#a88f6a", n=(18, 10, 6)[l]); b.cyl(.009, .018, (0, 0, .605), mat="chrome", color="#b08a52", n=(8, 5, 3)[l])


def oldbook(b, l, w, h, t, x, y, z, rot, c="#c9b48f", k=0):
    """펼친 옛 책: 두 쪽의 누런 종이와 세로 글줄(뜻 없는 줄), 얇은 표지"""
    with b.at((x, y, z), rot):
        bx(b, -w-.004, w+.004, -h/2-.003, h/2+.003, 0, t*.35, "paper", ("#7a5a35", "#8c6b3e", "#3f4a5a", "#6e3b2c")[k % 4])
        for s in (-1, 1):
            q = [(0, t*.55), (s*w*.18, t), (s*w*.6, t*.95), (s*w, t*.5)] if l == 0 else [(0, t*.55), (s*w*.3, t), (s*w, t*.5)]; n = len(q); V = [(u, yy, v) for yy in (-h/2, h/2) for u, v in q]; F = [[i, i+1, n+i+1, n+i] if s > 0 else [i+1, i, n+i, n+i+1] for i in range(n-1)]; pg = in_lib_atlas.UV["page%d" % ((k+(s > 0)) % 2)]; U = [((pg[0]+(pg[2]-pg[0])*(abs(u)/w if s > 0 else 1-abs(u)/w)), pg[1] if yy < 0 else pg[3]) for yy in (-1, 1) for u, v in q]
            b.raw(V, F, "photo", shade(c, 1.12) if s < 0 else shade(c, 1.17), 60, uv=[[U[g] for g in f_] for f_ in F])


@P(G, "ht-show", "M", use="유리벽 바로 안쪽. 1.36m 간격으로 잇는다. 보는 사람이 앞(+z)")
def _(b, l):
    """보이는 수장고 앞줄 진열 한 칸: 은색 봉에 꿴 투명 선반 세 단, 모서리 둥근 흰 받침에 기댄 펼친 옛 책 둘씩. 1.36 x 0.46 x 1.42"""
    for x in (-.66, -.60):
        for y in (-.17, .17): b.cyl(.0065, 1.40, (x, y, .02), mat="chrome", color="#c5c9cb", n=(8, 4, 3)[l], caps="none" if l else "top")
    r = random.Random(5)
    for j in range(3):
        z = .12+.44*j; bx(b, -.68, .68, -.21, .21, z, z+.010, "clear", "#e6efef", 0) if l < 2 else b.quad((-.68, -.21, z), (.68, -.21, z), (.68, .21, z), (-.68, .21, z), "clear", "#e6efef"); face(b, -.68, z, .68, z+.012, -.2105, "plastic", "#cfdcdc")
        for i in (0, 1):
            x = -.31+.64*i; w, h = .125+.012*((i+j) % 3), .235+.02*((i*2+j) % 3)
            with b.at((x, -.06, z+.012), (36, 0, 0)):
                body(b, .52, .36, [(0, 0), (0, .006)], .030, (3, 1, 0)[l], (0, .10, 0), mat="plastic", color="#eeeeea")
            oldbook(b, l, w, h, .020, x, -.06+cos(rad(36))*.085, z+.022+sin(rad(36))*.085, (36, 0, 0), ("#cdb88f", "#c2a87c", "#d3c3a0")[(i+j) % 3], i+j*2)
            if l == 0: bx(b, x-.06, x+.06, -.195, -.15, z+.010, z+.016, "plastic", "#f0f0ec")


@P(G, "ht-rack", "M", use="수장고 안쪽 서가. 0.93m 간격으로 잇는다. 앞뒤 같다")
def _(b, l):
    """수장고 흰 철제 서가 한 칸: 다섯 단에 눕혀 쌓은 옛 책과 책갑. 0.93 x 0.46 x 2.20"""
    W = "#e6e7e4"; r = random.Random(3); bk = ("#8a6a48", "#6f4a35", "#a98a62", "#c6ad84", "#59493c", "#7c3b2e", "#b99a70", "#4c4f55")
    for s in (-1, 1): bx(b, s*.455-.010, s*.455+.010, -.23, .23, 0, 2.20, "panel", W, 0, "-z")
    if l == 0:
        for s in (-1, 1): bx(b, s*.455-.016, s*.455+.016, -.235, -.225, 0, 2.20, "panel", "#d5d7d4", 0, "-z")
    for j in range(6): z = .08+.42*j; bx(b, -.445, .445, -.23, .23, z-.025, z, "panel", W, 0, "-x+x")
    for j in range(5):
        x = -.43; z0 = .08+.42*j
        while x < .30:
            w = .185+.03*r.random(); h = .12+.17*r.random(); n = 1 if l == 2 else r.randint(3, 6) if l == 0 else 2; c = bk[r.randrange(8)]
            for i in range(n):
                a, d = z0+h*i/n, z0+h*(i+1)/n-(.002 if l == 0 else 0); o = .006*(r.random()-.5); bx(b, x+o, x+w+o, -.19, .19, a, d, "paper", c if r.random() < .75 else bk[r.randrange(8)], 0, "-z" if i else "")
            if l == 0 and r.random() < .6: face(b, x+w/2-.012, z0+h*.2, x+w/2+.012, z0+h*.55, -.1945, "paper", "#efe6cf")
            x += w+.018
    if l < 2: b.quad((-.445, 0, .08), (.445, 0, .08), (.445, 0, 2.18), (-.445, 0, 2.18), "panel", "#d9dad7", None, True)


@P(G, "ht-lit", "S", use="벽 가득 환한 책장. 1.92m 간격. 책은 indoor-store 의 books 를 칸마다 size [0.70,1,1]")
def _(b, l):
    """소파 뒤 환한 흰 책장 한 칸(세 폭): 다섯 단, 빛나는 뒤판, 얇은 흰 틀과 유리문, 밑 0.45 화강석 굽. 1.92 x 0.36 x 2.40"""
    W = 1.92; z0, z1 = .47, 2.36; c = "#ecebe7"; bx(b, -W/2, W/2, -.17, .18, 0, .45, "granite", PLINTH, .003, "-z-x+x"); bx(b, -W/2, W/2, -.16, .18, .45, z0, "panel", c, 0, "-x+x"); bx(b, -W/2, W/2, -.17, .18, z1, 2.40, "panel", c, 0, "-x+x")
    b.quad((-W/2, .165, z0), (W/2, .165, z0), (W/2, .165, z1), (-W/2, .165, z1), "lamp", "#a7a6a2")
    for x, t in ((-W/2, .030), (-.325, .008), (.325, .008)): bx(b, x-t, x+t, -.165, .165, z0, z1, "panel", c, 0, "-z+z")
    h = (z1-z0)/5
    for i in range(1, 5): z = z0+h*i; bx(b, -W/2+.03, W/2-.03, -.14, .16, z-.012, z, "panel", c, 0, "-x+x"); b.quad((-W/2+.03, -.13, z-.0125), (W/2-.03, -.13, z-.0125), (W/2-.03, -.10, z-.0125), (-W/2+.03, -.10, z-.0125), "lamp", "#c9c8c4") if l == 0 else None
    b.quad((-W/2+.03, -.163, z0), (W/2-.03, -.163, z0), (W/2-.03, -.163, z1), (-W/2+.03, -.163, z1), "clear", "#f0f4f4")
    if l == 0:
        for x in (-.345, .305): bx(b, x, x+.006, -.176, -.163, 1.25, 1.45, "stainless", "#c5c8c9")


@P(G, "ht-low", "S", use="기둥 사이 낮은 유리문 책장. 1.40m 간격. 앞뒤 모두 유리")
def _(b, l):
    """박완서 아카이브 유리문 책장: 짙은 쇠틀, 참나무 선반 셋, 앞뒤 유리. 1.40 x 0.44 x 1.22"""
    K = "#46423d"; W = 1.40
    for sx in (-1, 1):
        for sy in (-1, 1): bx(b, sx*(W/2-.014)-.014, sx*(W/2-.014)+.014, sy*.206-.014, sy*.206+.014, 0, 1.20, "panel", K, .001, "-z")
    if l < 2:
        for sy in (-1, 1): bx(b, -.010, .010, sy*.206-.010, sy*.206+.010, .07, 1.18, "panel", K, 0, "-z+z")
    bx(b, -W/2, W/2, -.22, .22, 1.18, 1.215, "wood", OAKM, .002); bx(b, -W/2+.02, W/2-.02, -.20, .20, .045, .075, "wood", OAKM, 0); bx(b, -W/2+.03, W/2-.03, -.19, .19, 0, .045, "panel", "#2b2825", 0, "+z-z")
    for z in (.44, .80): bx(b, -W/2+.028, W/2-.028, -.185, .185, z, z+.022, "wood", OAKL, 0, "-x+x")
    b.quad((-W/2+.028, 0, .075), (W/2-.028, 0, .075), (W/2-.028, 0, 1.18), (-W/2+.028, 0, 1.18), "wood", "#9c7a50", None, True)
    for s in (-1, 1): glass(b, -W/2+.028, .075, W/2-.028, 1.18, s*.204)


@P(G, "ht-case", "S", use="통로 가의 진열장")
def _(b, l):
    """유리 진열장: 참나무 받침(높이 0.86)과 테 없는 유리 상자, 안에 누운 옛 책과 작은 물건. 1.56 x 0.66 x 1.20"""
    oaky(b, -.78, .05, .78, .845, -.33, OAKM); oaky(b, -.78, .05, .78, .845, .33, OAKM, True); oakx(b, .78, -.33, .05, .33, .845, 1, OAKM); oakx(b, -.78, -.33, .05, .33, .845, -1, OAKM); bx(b, -.78, .78, -.33, .33, .845, .86, "wood", OAKL, .002, "-z"); bx(b, -.74, .74, -.29, .29, 0, .05, "panel", "#26231f", 0, "-z+z"); bx(b, -.765, .765, -.315, .315, .86, .875, "fabric", "#ddd6c8", 0, "-z")
    if l < 2: face(b, -.0015, .06, .0015, .85, -.3306, "dark", "#6b5133")
    for a, c in (((-.775, -.325), (.775, -.325)), ((.775, -.325), (.775, .325)), ((.775, .325), (-.775, .325)), ((-.775, .325), (-.775, -.325))): b.quad((*a, .86), (*c, .86), (*c, 1.20), (*a, 1.20), "clear", "#dce9e8")
    b.quad((-.775, -.325, 1.20), (.775, -.325, 1.20), (.775, .325, 1.20), (-.775, .325, 1.20), "clear", "#dce9e8")
    oldbook(b, l, .12, .24, .018, -.46, .02, .876, (0, 0, 6), k=1); oldbook(b, l, .11, .22, .016, .02, -.04, .876, (0, 0, -5), "#d6c8a6", 2)
    if l < 2: bx(b, .36, .52, -.10, .12, .876, .925, "paper", "#7b5a44", .002); b.lathe([(.045, 0), (.05, .05), (.036, .09), (.042, .10)], (12, 7)[l], (.64, .10, .876), mat="tile", color="#8fa39a")


@P(G, "ht-counter", "M", use="앞(+z)이 물결치는 쪽")
def _(b, l):
    """물결 카운터: 앞면이 두 번 굽이치는 참나무 안내대. 3.60 x 0.90 x 0.96"""
    n = (24, 12, 12)[l]; f = lambda x: -.36-.085*math.sin(x*1.75+.4)-.02*math.sin(x*3.5); X = [-1.8+3.6*i/n for i in range(n+1)]
    for z0, z1, o, m, c in ((0, .06, .035, "panel", "#2b2824"), (.06, .915, 0, "wood", OAKM), (.915, .955, -.012, "wood", OAKL)):
        A = [(x, f(x)+o) for x in X]; k = len(A); V = [(x, y, z) for z in (z0, z1) for x, y in A]+[(x, .40, z) for z in (z0, z1) for x in (-1.8, 1.8)]
        if m == "wood" and z0 < .5:
            u = WOODUV; st = n//12
            for i in range(n):
                a, d = (i % st)/st, (i % st+1)/st; a, d = (a, d) if (i//st) % 2 == 0 else (1-a, 1-d); u0, u1 = u[0]+(u[2]-u[0])*a, u[0]+(u[2]-u[0])*d
                b.raw([V[i], V[i+1], V[k+i+1], V[k+i]], [[0, 1, 2, 3]], "photo", c, 60, uv=[[(u0, u[1]), (u1, u[1]), (u1, u[3]), (u0, u[3])]])
        else: b.raw(V, [[i, i+1, k+i+1, k+i] for i in range(k-1)], m, c, 60)
        e = 2*k; b.raw(V, [[e, 0, k, e+2], [k-1, e+1, e+3, 2*k-1], [e+1, e, e+2, e+3]], m, c)
        if m == "wood" and z1 > .95: b.raw([(x, y, z1) for x, y in A]+[(x, .40, z1) for x in X], [[i, i+1, k+i+1, k+i] for i in range(k-1)], m, c)
    if l == 0:
        for i in range(1, 9): x = -1.8+.4*i; b.quad((x-.0012, f(x)-.0006, .07), (x+.0012, f(x)-.0006, .07), (x+.0012, f(x)-.0006, .91), (x-.0012, f(x)-.0006, .91), "dark", "#6f5434")


@P(G, "ht-winseat", "S", nominal=(3, 1, 1), stretch="x", use="창 밑. size [길이,1,1]. 원점은 벽 면, 앉는 쪽이 앞(+z)")
def _(b, l):
    """창 밑 참나무 긴의자: 화강석 굽 0.22, 두꺼운 앉음판(높이 0.43), 판 등받이(높이 0.86). 깊이 0.62"""
    A0, A1 = (0, 0, .5), (1, 0, .5)
    for pr, m, c in (([(-.52, 0), (0, 0), (0, .22), (-.52, .22)], "granite", PLINTH), ([(-.62, .35), (0, .35), (0, .43), (-.62, .43)], "wood", OAKM), ([(-.50, .22), (0, .22), (0, .35), (-.50, .35)], "wood", shade(OAKM, .62)), ([(-.115, .43), (-.02, .43), (-.02, .86), (-.075, .86)], "wood", OAKM)): ext(b, pr, "x", 0, 0, A0, A1, m, c)


@P(G, "ht-stool", "XS")
def _(b, l):
    """참나무 원탁: 지름 0.46, 높이 0.52, 십자로 끼운 판 다리"""
    b.lathe([(.225, .49), (.230, .494), (.230, .515), (.226, .52)] if l == 0 else [(.230, .49), (.230, .52)], (22, 12, 7)[l], mat="wood", color=OAKL)
    for a in (0, 90): b.box(.28, .030, .49, (0, 0, 0), (0, 0, a), "wood", OAKM, .002 if l == 0 else 0, open="-z+z")


@P(G, "ht-tree", "M", use="서재 옆 실내 정원 가운데")
def _(b, l):
    """실내 정원의 잎 진 살구나무: 낮게 갈라진 가지와 드문 꽃눈. 높이 2.2"""
    r = random.Random(8); T = []
    def grow(p, d, ln, rad_, dep):
        q = p+d*ln; T.append((p, q, rad_, rad_*.72, dep))
        if dep == (4, 3, 2)[l]: return
        for i in range(3 if dep < 2 else 2):
            a = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(.05, .75))).normalized(); grow(q, (d*.75+a*.75).normalized(), ln*r.uniform(.62, .80), rad_*.66, dep+1)
    grow(Vector((0, 0, 0)), Vector((.06, .02, 1)).normalized(), .62, .040, 0)
    for p, q, r0, r1, dep in T: b.tube([p[:], q[:]], r0, (7, 5, 4)[l] if dep < 1 else (4, 3, 3)[l], "bark", "#6d5b4a", caps=False, scale=[1, r1/r0])
    if l == 0:
        for p, q, *_, dep in T:
            if dep >= 3 and r.random() < .5: b.box(.016, .016, .016, q[:], (r.uniform(0, 90), r.uniform(0, 90), 0), "leaf", "#e7c3c3" if r.random() < .5 else "#b9a07c", center=True)


@P(G, "ht-fern", "S", tint="잎 #5f7f4a, #4f7350, #7c9455", use="실내 정원 바닥에 촘촘히. s, yaw, c 를 바꿔")
def _(b, l):
    """낮은 풀 한 포기: 휘어 내리는 잎 열여덟 장. 지름 0.55, 높이 0.32"""
    r = random.Random(2)
    for i in range((18, 12, 7)[l]):
        a = i*2.4+r.random()*.5; ln = r.uniform(.20, .30); h = r.uniform(.14, .30); w = r.uniform(.016, .030)*(1 if l < 2 else 1.6); m = (4, 2, 1)[l]; V = []
        for j in range(m+1): t = j/m; R = ln*t; z = h*(1.9*t-1.35*t*t); k = w*math.sin(pi*min(1, .18+.82*t))*(1-.6*t); V += [(R*cos(a)-k*sin(a), R*sin(a)+k*cos(a), z), (R*cos(a)+k*sin(a), R*sin(a)-k*cos(a), z)]
        quads(b, V, [[2*j, 2*j+1, 2*j+3, 2*j+2] for j in range(m)], "leaf", TINT, 60, True)


# ═════════ 본관 1층 지식문화의 전당 ═════════
@P(L, "mh-pouf", "S", tint="천 #5e5052(자갈색), #736864(회베이지), #3c3f52(남회색)", use="화면 앞 둥근 의자. s 0.94~1 로 지름을 조금씩 바꾼다")
def _(b, l):
    """둥근 천 의자: 지름 0.83, 높이 0.44, 안으로 들인 검은 받침, 옆 이음선 여섯과 윗면 둘레 박음선(치수는 사진에서 읽은 추정)"""
    n = (36, 20, 11)[l]; b.cyl(.352, .056, (0, 0, 0), mat="plastic", color="#17181b", n=n, caps="none")
    pr = [(.352, .050), (.398, .052), (.413, .066), (.416, .10), (.417, .24), (.415, .375), (.406, .404), (.386, .420), (.30, .430), (0, .438)] if l < 2 else [(.352, .050), (.415, .066), (.416, .385), (.386, .420), (0, .438)]
    b.lathe(pr, n, mat="fabric", color=TINT, caps="none")
    if l == 0:
        b.tube([(.410*cos(rad(a)), .410*sin(rad(a)), .400) for a in range(0, 360, 10)], .0055, 5, "fabric", shade(TINT, .86), loop=True)
        for k in range(6): a = rad(k*60+12); b.tube([(q*cos(a), q*sin(a), z) for q, z in ((.4155, .07), (.4185, .15), (.419, .24), (.4175, .36), (.411, .396))], .0032, 4, "fabric", shade(TINT, .8), caps=False)


@P(L, "mh-cube", "S", tint="천 #353649(남색), #5e5052(자갈색), #736864(회베이지)", use="화면 앞 네모 의자")
def _(b, l):
    """네모 천 의자 0.50 x 0.50 x 0.45, 들인 받침(추정)"""
    bx(b, -.215, .215, -.215, .215, 0, .052, "plastic", "#17181b", 0, "-z+z"); cushion(b, .494, .494, .392, (0, 0, .050), .042, (3, 2, 1)[l], color=TINT, crown=.012, soft=.020)


@P(L, "mh-console", "S", use="작품을 고르는 화면대. 화면은 앞(+z)과 위를 본다. 화면 그림은 방에서 0.538 x 0.312 판을 가운데 높이 1.054, 눕힘 -0.73 으로 얹는다")
def _(b, l):
    """화면 받침대: 스테인리스 밑판, 앞뒤가 납작한 짙은 기둥, 얇은 검은 화면 틀 0.61 x 0.40. 화면 가운데 높이 1.05(추정)"""
    bx(b, -.212, .212, -.196, .196, 0, .010, "stainless", "#b9bdc0", .002, "-z"); bx(b, -.054, .054, -.036, .036, .010, 1.03, "panel", "#2c2e35", .004 if l == 0 else 0, "-z")
    if l == 0:
        for s in (-1, 1): bx(b, s*.0545-.0012, s*.0545+.0012, -.004, .004, .02, 1.0, "panel", "#141519", 0)
        for x in (-.17, .17):
            for y in (-.155, .155): b.cyl(.008, .003, (x, y, .010), mat="stainless", color="#8f9497", n=8)
    with b.at((0, 0, 1.054), (math.degrees(-.73), 0, 0)):  # 세운 판을 뒤로 눕힌다: 판의 앞면이 -y
        bx(b, -.305, .305, -.031, .010, -.201, .201, "panel", "#17181c", .006 if l == 0 else 0)
        bx(b, -.12, .12, .010, .040, -.09, .09, "panel", "#22242a", 0)


@P(L, "mh-spot", "XS", ground=False, cast=False, tint="빛나는 면 #fff1d8(켜짐), #26272b(꺼짐)", use="천장 면이나 살에 매단다. 아래를 본다")
def _(b, l):
    """원통 스포트라이트: 지름 0.10, 길이 0.20 검은 통, 안으로 들어간 반사갓과 불. 매단 목 0.07"""
    n = (18, 11, 6)[l]; b.cyl(.036, .012, (0, 0, -.012), mat="panel", color="#1d1e22", n=n, caps="none"); b.cyl(.011, .070, (0, 0, -.080), mat="panel", color="#1d1e22", n=6, caps="none")
    b.lathe([(.047, -.282), (.050, -.280), (.050, -.082), (.046, -.078), (0, -.077)], n, mat="panel", color="#1b1c20", caps="none")
    b.lathe([(.047, -.282), (.038, -.245), (.030, -.238)], n, mat="panel", color="#2f3036", caps="none"); b.cyl(.032, .002, (0, 0, -.240), (180, 0, 0), mat="lamp", color=TINT, n=n, caps="top")


# ═════════ 본관 옥상정원 ═════════
@P(R_, "rf-bench", "M", use="잔디 둘레 긴 의자의 반쪽 3m. 두 개를 이어 6m. 앞뒤가 같다")
def _(b, l):
    """붉은 갈색 나무 살 다섯 장과 먹색 철판 다리의 등받이 없는 긴 의자, 3.0 x 0.62 x 0.45(추정)"""
    for i in range(5): y = -.25+i*.125; bx(b, -1.495, 1.495, y-.053, y+.053, .413, .447, "wood", ("#94735a", "#8b6a50", "#9c7a5f", "#8f6e55", "#977459")[i], .004)
    for x in (-1.12, 0, 1.12):
        bx(b, x-.030, x+.030, -.285, .285, .401, .413, "panel", "#33353a", 0)
        for s in (-1, 1): bx(b, x-.030, x+.030, s*.262-.006, s*.262+.006, .010, .401, "panel", "#33353a", 0, "-z+z")
        bx(b, x-.036, x+.036, -.285, .285, 0, .010, "panel", "#2b2d31", 0, "-z")
        if l == 0:
            for i in range(5): b.cyl(.0055, .0015, (x, -.25+i*.125, .447), mat="stainless", color="#a9adaf", n=7)


@P(R_, "rf-rail", "M", nominal=(1.96, 1, 1), stretch="x", use="옥상 둘레 난간 한 칸(1.96m). size [길이,1,1]. 왼쪽 끝에 기둥이 있다. 원점은 낮은 벽 윗면")
def _(b, l):
    """난간: 먹색 각관 기둥, 가로 봉 넷, 나무 손잡이. 낮은 벽 위로 1.0m(높이는 추정)"""
    x0, x1 = -.98, .98; bx(b, x0-.030, x0+.030, -.030, .030, 0, .945, "panel", "#4b4a4b", .003 if l == 0 else 0, "-z")
    if l < 2: bx(b, x0-.055, x0+.055, -.055, .055, 0, .008, "panel", "#4b4a4b", 0, "-z")
    for z in (.13, .39, .65, .87): b.tube([(x0, 0, z), (x1, 0, z)], .011, (8, 6, 3)[l], "panel", "#4b4a4b", caps=False)
    bx(b, x0-.008, x1+.008, -.058, .058, .945, .990, "wood", "#8b6a50", .006 if l == 0 else 0, "-x+x")


def rooftree(b, l, seed, lean):
    r = random.Random(seed); T, tips = [], []
    def grow(p, d, ln, q, dep):
        e = p+d*ln; T.append((p.copy(), e.copy(), q, dep))
        if dep == 3: tips.append(e); return
        if dep == 2: tips.append((p+e)/2)
        for i in range(3 if dep < 2 else 2):
            a = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(.05, .8))).normalized(); grow(e, (d*.72+a*.72).normalized(), ln*r.uniform(.60, .78), q*.62, dep+1)
    for i in range(3): a = i*2.09+r.random()*.5; grow(Vector((.055*cos(a), .055*sin(a), -.02)), Vector((.26*cos(a)+lean, .26*sin(a), 1)).normalized(), .84, .030, 0)
    for p, e, q, dep in T:
        if l == 2 and dep > 1 or l == 1 and dep > 2: continue
        b.tube([p[:], e[:]], q, (7, 5, 3)[l] if dep < 1 else (5, 4, 3)[l] if dep < 2 else 3, "bark", "#8a7862" if dep < 2 else "#7a6752", caps=False, scale=[1, .7])
    c = sum(tips, Vector())/len(tips); far = max((t-c).length for t in tips)+.2
    U = [in_lib_atlas.ROOF_UV[f"spray{i}"] for i in range(3)]
    for t in tips:
        for j in range((3, 2, 1)[l]):
            out = t-c; e = min(1, out.length/far); m = (1, 1.22, 1.75)[l]; ln = r.uniform(.34, .46)*m; w = ln*.68
            up = (out.normalized()*.7+Vector((r.uniform(-.8, .8), r.uniform(-.8, .8), r.uniform(-.55, .75)))).normalized(); g = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.2, 1))); g = (g-up*g.dot(up)).normalized(); s = up.cross(g)
            p = t-up*ln*.30+Vector((r.uniform(-.06, .06), r.uniform(-.06, .06), r.uniform(-.05, .05))); V, N, C = [], [], []; u = U[r.randrange(3)]; k = r.uniform(.88, 1.12)
            for q, z in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
                x = p+s*q*w/2+up*ln*z-g*(.10*ln*z*z); V.append(x[:]); o = x-c; n = (o.normalized()*.8+Vector((0, 0, .5))).normalized(); N.append(n[:]); C.append((min(1, (.46+.44*min(1, o.length/far)+.14*max(0, n.z))*k),)*3)
            q = [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]
            b.raw(V, [[0, 1, 2, 3]], "leaf", TINT, uv=[q], normals=N, colors=C); b.raw(V, [[3, 2, 1, 0]], "leaf", TINT, uv=[q[::-1]], normals=N, colors=C)


@P(R_, "rf-tree-a", "L", tint="잎 #7d9a4e, #8fa552, #6f8f4a, #a2a856", use="높은 화단의 작은 나무. s 0.9~1.2 와 yaw 를 바꾼다")
def _(b, l):
    """밑동에서 세 줄기로 갈라지는 키 작은 나무: 높이 2.5, 잔가지마다 잎가지 그림. 나무 종류는 추정"""
    rooftree(b, l, 11, .05)


@P(R_, "rf-tree-b", "L", tint="rf-tree-a 와 같다", use="rf-tree-a 와 섞어서")
def _(b, l):
    """rf-tree-a 와 가지가 다른 것"""
    rooftree(b, l, 29, -.07)


# ═════════ 묶기 ═════════
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]; fams = [a for a in args if a in GROUPS]; ids = [a for a in args if a not in GROUPS]; show = "--preview" in sys.argv; sys.argv = sys.argv[:1]; bad = 0
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/inlib/kit"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    for fam in fams or [L, G, R_]:
        kitlib.PARTS[:] = [p for p in GROUPS[fam] if not ids or p.id in ids]
        if not kitlib.PARTS: continue
        at = in_lib_atlas.draw(kitlib.OUT) if fam == G else in_lib_atlas.draw_roof(kitlib.OUT) if fam == R_ else None
        try: build(fam, nominal=NOMINAL, preview=show, extra={"atlas": os.path.basename(at)} if at else None)
        except SystemExit: bad = 1
    sys.exit(bad)

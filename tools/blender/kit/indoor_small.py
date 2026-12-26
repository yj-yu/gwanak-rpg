"""실내 묶음 indoor-small: 책상과 식탁 위 물건. 원점은 놓인 면 가운데, 앞은 -Y(게임 +z)."""
from indoor_lib import *
from indoor_desk import bx, BOTH
from indoor_atlas import UV
U = UV["indoor-small"]


# ── 책상 위 ─────────────────────────
def screenface(b, P_, uv, on=True): b.raw(P_, [[0, 1, 2, 3]], "sign" if on else "glass", "#ffffff" if on else "#14181c", uv=[[(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]] if on else None)


@P("indoor-small", "laptop", "XS", tint="몸통 #b9bcbf(은색), #3a3d41(먹색), #e6e3dc(흰색)", use="책상 위. 쓰는 사람은 앞(+z)")
def _(b, l):
    """노트북 14인치: 0.312 x 0.222, 두께 9mm 받침과 4mm 덮개(110도 열림), 자판, 화면은 켜진 문서"""
    W, D = .312, .222; c = TINT; body(b, W, D, [(.006, .001), (0, .004), (0, .0085), (.0008, .0095)] if l == 0 else [(.004, .001), (0, .0095)], .010, (3, 1, 0)[l], mat="alu", color=c)
    k = U["kbd"]; k = (k[0], k[1], k[0]+(k[2]-k[0])*.705, k[3]); z = .0098
    if l < 2: b.raw([(-.138, -.028, z), (.138, -.028, z), (.138, .078, z), (-.138, .078, z)], [[0, 1, 2, 3]], "photo", "#ffffff", uv=[[(k[0], k[1]), (k[2], k[1]), (k[2], k[3]), (k[0], k[3])]]); b.raw([(-.054, -.100, z), (.054, -.100, z), (.054, -.038, z), (-.054, -.038, z)], [[0, 1, 2, 3]], "alu", shade(c, .9))
    with b.at((0, D/2-.006, .0095), (-20, 0, 0)):  # 덮개
        body(b, W, .208, [(.001, 0), (0, .0012), (0, .0036), (.0012, .0046)] if l == 0 else [(0, 0), (0, .0046)], .010, (3, 1, 0)[l], (0, .0046, .104), (90, 0, 0), "alu", c); m = .0062; screenface(b, [(-W/2+m, -.0002, .012), (W/2-m, -.0002, .012), (W/2-m, -.0002, .200), (-W/2+m, -.0002, .200)], U["ui0"])
    if l < 2: b.cyl(.0042, .22, (-.11, D/2-.004, .0095), (0, 90, 0), "plastic", CHAR, (7, 5)[l], caps="none")


def monitor(b, l, x=0., y=0., z=0., w=.540, h=.318, on=True):
    """24인치 모니터와 받침"""
    k = .002 if l == 0 else 0; c = "#1f2123"
    with b.at((x, y, z)):
        body(b, .230, .175, [(.004, 0), (0, .003), (0, .007), (.003, .009)] if l == 0 else [(0, 0), (0, .009)], .020, (3, 1, 0)[l], (0, .03, 0), mat="plastic", color=c); b.box(.055, .022, .30, (0, .062, .008), (3, 0, 0), "plastic", c, k*2)
        with b.at((0, .020, .125), (-4, 0, 0)):
            b.box(w, .012, h, (0, .006, 0), mat="plastic", color=c, bevel=k); b.box(w*.55, .026, h*.55, (0, .024, h*.2), mat="plastic", color="#26282a", bevel=.010 if l == 0 else 0, open="-y") if l < 2 else None; m = .006; screenface(b, [(-w/2+m, -.0004, .014), (w/2-m, -.0004, .014), (w/2-m, -.0004, h-m), (-w/2+m, -.0004, h-m)], U["ui1"], on)


@P("indoor-small", "pc", "S", use="사무 책상 가운데. 쓰는 사람은 앞(+z)")
def _(b, l):
    """컴퓨터 한 벌: 24인치 모니터, 자판, 마우스와 깔개"""
    monitor(b, l, 0, .10); k = .002 if l == 0 else 0; u = U["kbd"]
    with b.at((-.03, -.165, 0), (2.5, 0, 0)): b.box(.436, .134, .016, (0, 0, .002), mat="plastic", color="#26282a", bevel=k); b.raw([(-.215, -.064, .0184), (.215, -.064, .0184), (.215, .064, .0184), (-.215, .064, .0184)], [[0, 1, 2, 3]], "photo", "#ffffff", uv=[[(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]])
    if l < 2: b.box(.21, .18, .002, (.32, -.16, 0), mat="rubber", color="#2f3a46"); mouse(b, l, .30, -.155, .002)


def mouse(b, l, x, y, z):
    n, m = ((12, 4), (8, 3))[min(l, 1)]; V = [(x+.031*cos(2*pi*i/n)*sin(pi/2*j/m)**.7, y+.052*sin(2*pi*i/n)*sin(pi/2*j/m)**.7, z+.034*cos(pi/2*j/m)) for j in range(1, m+1) for i in range(n)]+[(x, y+.01, z+.035)]
    b.raw(V, [[j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n] for j in range(m-1) for i in range(n)]+[[i, (i+1) % n, m*n] for i in range(n)], "plastic", "#232527", 80)


@P("indoor-small", "desk-lamp", "S", tint="#e6e6e2(흰색), #2a2c2e(검정), #c9cccd(은색)", use="책상 구석. 빛은 c.lamp 로 작게")
def _(b, l):
    """책상 LED 등: 둥근 받침, 꺾인 팔 둘, 얇고 긴 머리"""
    c = TINT; n = (24, 13, 8)[l]; b.lathe([(.085, 0), (.086, .006), (.080, .013), (.020, .017)] if l < 2 else [(.085, 0), (.08, .014)], n, mat="plastic", color=c, caps="top"); r = .0065; p = [(-.05, .03, .014), (-.075, .035, .235), (-.045, .010, .425)]
    for a, e in ((0, 1), (1, 2)): rod(b, p[a], p[e], r, (8, 5, 3)[l], "panel", c); 
    if l < 2: [b.cyl(.012, .022, (q[0]-.011, q[1], q[2]), (0, 90, 0), "plastic", CHAR, (10, 6)[l]) for q in p]
    with b.at((-.045, -.005, .425), (4, 0, 62)): body(b, .270, .036, [(.002, 0), (0, .003), (0, .010), (.003, .013)] if l == 0 else [(0, 0), (0, .013)], .012, (3, 1, 0)[l], (.105, 0, -.006), mat="plastic", color=c); b.quad((-.020, .013, -.0062), (.225, .013, -.0062), (.225, -.013, -.0062), (-.020, -.013, -.0062), "lamp", "#fff8ea")


BK = ["#7c3a34", "#dcd7ca", "#2f4a66", "#b88f3f", "#3f5f50", "#5b5f63", "#8f5a3a"]
def book(b, l, w, d, h, c, page="#e8e0cc"):
    """누운 책 한 권: 표지 두 장, 둥근 등, 안쪽으로 들어간 종이"""
    if l == 2: b.box(w, d, h, mat="paper", color=c, open="-z"); return
    e = .0025; b.box(w, d, e, mat="paper", color=c, open="" if l == 0 else "-z"); b.box(w, d, e, (0, 0, h-e), mat="paper", color=c); b.box(w-.008, d-.010, h-2*e, (.002, 0, e), mat="paper", color=page, open="+z-z"); b.box(e, d, h, (-w/2+e/2, 0, 0), mat="paper", color=shade(c, .9))


@P("indoor-small", "book-stack", "XS", use="책상 위. yaw 와 s 를 바꿔 되풀이해도 티가 안 난다")
def _(b, l):
    """쌓은 책 다섯 권: 크기와 각도가 조금씩 다르다"""
    z = 0
    for i, (w, d, h, a, x) in enumerate(((.190, .260, .030, 4, 0), (.182, .245, .022, -3, .004), (.170, .240, .038, 8, -.006), (.152, .225, .016, -6, .006), (.148, .210, .024, 13, -.002))):
        with b.at((x, 0, z), (0, 0, a+(180 if i % 2 else 0))): book(b, l, w, d, h, BK[(i*3) % 7])
        z += h


@P("indoor-small", "book-open", "XS", use="열람석. 읽는 사람은 앞(+z)")
def _(b, l):
    """펼친 책: 휘어 오른 두 쪽과 글줄"""
    n = (6, 3, 1)[l]; u = U["page"]; d = .125; f = lambda t: .004+.020*sin(pi*min(1, t*1.05))**.8*(1-.35*t)
    b.box(.372, .256, .003, mat="paper", color="#5f3a34", open="-z")
    for s in (-1, 1):
        X = [.180*(i/n) for i in range(n+1)]; V = [(s*x, y, f(x/.180)) for y in (-d, d) for x in X]; k = n+1
        F = [[i, i+1, k+i+1, k+i][::s] for i in range(n)]; uv = [[(u[0]+(u[2]-u[0])*((i if s > 0 else n-i)/n), u[1]), (u[0]+(u[2]-u[0])*(((i+1) if s > 0 else n-i-1)/n), u[1]), (u[0]+(u[2]-u[0])*(((i+1) if s > 0 else n-i-1)/n), u[3]), (u[0]+(u[2]-u[0])*((i if s > 0 else n-i)/n), u[3])][::s] for i in range(n)]
        b.raw(V, F, "photo", "#ffffff", 60, uv=uv)
        if l < 2: b.raw([(s*x, -d, f(x/.180)) for x in X]+[(s*x, -d, .003) for x in X], [[i, k+i, k+i+1, i+1][::s] for i in range(n)], "paper", "#d9d0ba"); b.raw([(s*.180, -d, .003), (s*.180, d, .003), (s*.180, d, f(1)), (s*.180, -d, f(1))], [[0, 1, 2, 3][::s]], "paper", "#d9d0ba")


@P("indoor-small", "mug", "XS", tint="#f0eee8(흰색), #3f5f7f(파랑), #2e3033(검정), #c9803f(주황)", use="책상 위")
def _(b, l):
    """머그: 지름 82, 높이 95mm, 손잡이, 커피"""
    n = (22, 12, 7)[l]; R = .041; b.lathe([(R-.004, 0), (R, .005), (R, .093), (R-.0012, .095), (R-.0035, .0935), (R-.0038, .070)] if l == 0 else [(R-.003, 0), (R, .006), (R, .095), (R-.004, .094), (R-.004, .07)] if l == 1 else [(R, 0), (R, .095)], n, mat="tile", color=TINT, caps="bottom" if l == 0 else "none", smooth=50)
    b.cyl(R-.0036, .001, (0, 0, .074 if l < 2 else .0945), mat="tile", color="#3a2418", n=n, caps="top"); l < 2 and b.sweep(rrect(.006, .011, .0028, 1), spline([(R-.002, 0, .078), (R+.024, 0, .074), (R+.029, 0, .048), (R+.016, 0, .022), (R-.002, 0, .020)], (3, 1)[l]), mat="tile", color=TINT, up=(0, 1, 0), caps=False, smooth=60)


@P("indoor-small", "tumbler", "XS", tint="#c9cccd(은색), #2f4a5f(남색), #d8d2c4(미색), #6f8a78(회녹)", use="책상 위")
def _(b, l):
    """텀블러: 높이 0.20, 위가 넓은 몸통과 검은 뚜껑"""
    n = (22, 12, 7)[l]; b.lathe([(.0290, 0), (.0305, .003), (.0365, .172), (.0365, .176)] if l < 2 else [(.03, 0), (.0365, .175)], n, mat="panel", color=TINT, caps="bottom"); b.lathe([(.0385, .174), (.0385, .188), (.036, .192), (.030, .193)] if l < 2 else [(.038, .175), (.036, .192)], n, mat="plastic", color="#232527", caps="both"); l == 0 and b.box(.022, .014, .010, (0, -.018, .192), mat="plastic", color="#2f3235", bevel=.003)


@P("indoor-small", "cup", "XS", use="식탁 위. s 0.8~1.1", tint="#c9cdcf(스테인리스), #e9ecec(흰 플라스틱), #8fb0c0(파랑)")
def _(b, l):
    """물컵: 지름 70, 높이 78mm"""
    n = (20, 11, 7)[l]; R = .035; b.lathe([(.028, 0), (.0295, .002), (R, .076), (R, .078), (R-.0016, .078), (.030, .050)] if l < 2 else [(.029, 0), (R, .078)], n, mat="panel", color=TINT, caps="bottom"); b.cyl(.0318, .0005, (0, 0, .052 if l < 2 else .0775), mat="water" if l < 2 else "panel", color="#8fa3ab", n=n, caps="top")


@P("indoor-small", "napkin", "XS", use="식탁 가운데")
def _(b, l):
    """냅킨통: 0.12 x 0.10 x 0.125 스테인리스, 앞으로 나온 냅킨"""
    k = .004 if l == 0 else 0; b.box(.120, .100, .125, mat="stainless", color="#c6cacc", bevel=k, open="-z"); face(b, -.040, .036, .040, .092, -.0504, "dark", "#1c1d1f"); b.raw([(-.034, -.0508, .042), (.034, -.0508, .042), (.028, -.064, .062), (-.028, -.066, .060), (-.030, -.0508, .086), (.030, -.0508, .086)], [[0, 1, 2, 3], [3, 2, 5, 4]], "paper", "#f6f5f1")


def bowl(b, l, x, y, z, r, h, c, food, fc, dome_=.006, mat="tile"):
    """그릇과 담긴 음식"""
    n = (16 if r < .05 else 20, 10, 6)[l]; b.lathe([(r*.52, 0), (r*.60, .004), (r*.93, h*.72), (r, h), (r*.965, h), (r*.90, h*.74)] if l == 0 else [(r*.55, 0), (r, h), (r*.93, h*.75)] if l == 1 else [(r*.6, 0), (r, h)], n, (x, y, z), mat=mat, color=c, caps="none", smooth=60)
    b.lathe([(r*.905, h*.74), (r*.62, h*.74+dome_*.75), (r*.25, h*.74+dome_), (0, h*.74+dome_)] if l == 0 else [(r*.93, h*.78), (0, h*.78+dome_)], n, (x, y, z), mat=food, color=fc, caps="none", smooth=80)


@P("indoor-small", "meal", "M", tint="쟁반 #a9805a(나무색), #d8b85a(노랑), #8f9a94(회녹), #5a5d60(회색)", use="식탁 위. 먹는 사람은 앞(+z). 빈 자리 것은 tray")
def _(b, l):
    """식판 한 벌: 0.42 x 0.32 쟁반에 밥, 국, 주요리 접시, 반찬 둘, 수저"""
    tray_(b, l); z = .008; w = "#efece4"; bowl(b, l, -.125, -.070, z, .056, .048, w, "paper", "#f5f2ea", .016); bowl(b, l, .115, -.066, z, .064, .054, w, "water", "#8f4a26", .001)
    bowl(b, l, .010, .072, z, .092, .026, w, "soil", "#7f4a2c", .012); bowl(b, l, -.150, .075, z, .046, .026, w, "soil", "#a8362a", .010); bowl(b, l, .158, .082, z, .044, .026, w, "soil", "#5f7f3c", .010)
    if l < 2:
        r = random.Random(4); [b.box(.022+r.random()*.014, .016, .010, (.010+(i % 3-1)*.036, .062+(i//3)*.030, z+.024), (r.random()*20, r.random()*20, r.random()*180), "soil", ("#8f5a34", "#a8683a", "#6f8a3c", "#c25a34")[i % 4], .003 if l == 0 else 0) for i in range((6, 4)[l])]
        for i, y in enumerate((-.142, -.134)): b.box(.205, .0045, .0035, (-.02, y, z), (0, 0, .8*i), "stainless", STEEL)
        b.box(.120, .007, .003, (.045, -.120, z), (0, 0, 0), "stainless", STEEL); b.lathe([(.0, .001), (.020, .004)], (12, 7)[l], (-.030, -.120, z), (0, 0, 0), "stainless", STEEL, "none")


def tray_(b, l, c=TINT, z=0.):
    W, D = .420, .320; n = (3, 1, 0)[l]; body(b, W, D, [(.018, z), (.014, z+.001), (.002, z+.018), (0, z+.020)] if l == 0 else [(.016, z), (0, z+.020)], .035, n, mat="plastic", color=c, caps="bottom"); body(b, W, D, [(0, z+.020), (.004, z+.019), (.016, z+.006)] if l == 0 else [(0, z+.020), (.018, z+.006)], .035, n, mat="plastic", color=c, caps="top")


@P("indoor-small", "tray", "XS", tint="meal 과 같다", use="빈 쟁반. 위로 0.013 씩 쌓으면 쟁반 더미")
def _(b, l):
    """빈 쟁반: 0.42 x 0.32"""
    tray_(b, l)


@P("indoor-small", "binders", "S", tint="#3f5f86(파랑), #4a4d50(먹색), #7f3a36(자주)", use="책장과 책상 위. 등이 앞(+z)")
def _(b, l):
    """서류철 다섯 권: 폭 0.38, 높이 0.315, 등의 이름표와 손가락 구멍"""
    k = .002 if l == 0 else 0
    for i in range(5):
        w = .072; x = -.152+i*.076; a = 4 if i == 4 else 0; c = (TINT, TINT, "@#d9d9d9", TINT, "@#c2c2c2")[i]
        with b.at((x, 0, 0), (0, a, 0)):
            b.box(w, .284, .315, (0, 0, .002 if a else 0), mat="paper", color=c, bevel=k); face(b, -.024, .165, .024, .275, -.1424, "paper", "#f1efe8")
            if l < 2: face(b, -.018, .240, .018, .246, -.1428, "paper", "#4a4d50"); face(b, -.018, .222, .012, .227, -.1428, "paper", "#7a7d80"); b.lathe([(.0125, 0), (.0125, .002), (.009, .002)], (14, 8)[l], (0, -.142, .070), (90, 0, 0), "chrome", CHROME, "none"); b.cyl(.0092, .0008, (0, -.142, .070), (90, 0, 0), "dark", "#1a1b1d", (12, 7)[l], caps="top")


@P("indoor-small", "papers", "XS", use="사무 책상, 안내대")
def _(b, l):
    """A4 종이 더미와 볼펜"""
    for i, (h, a) in enumerate(((.012, 0), (.006, 5), (.0015, -8))): z = (0, .012, .018)[i]; b.box(.210, .297, h, (0, 0, z), (0, 0, a), "paper", ("#f4f2ec", "#efece2", "#fbfaf6")[i], open="-z")
    if l < 2:
        with b.at((0, 0, .0196), (0, 0, -8)): [face_top(b, -.080, .118-i*.022, .080-(i*7 % 4)*.014, .1225-i*.022, "#8a8d90") for i in range((9, 4)[l])]
        b.cyl(.0045, .140, (.040, -.10, .0240), (90, 0, 150), "plastic", "#26365a", (7, 5)[l])


def face_top(b, x0, y0, x1, y1, c, z=0., mat="paper"): return b.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), mat, c)


@P("indoor-small", "backpack", "S", tint="#2e3440(남색), #3a3b3d(검정), #6f7468(카키), #8a4a3f(벽돌)", use="의자 옆 바닥이나 의자 위. 살짝 기대려면 tilt")
def _(b, l):
    """책가방: 0.30 x 0.18 x 0.45, 앞주머니, 지퍼 줄, 손잡이와 어깨끈"""
    c = TINT; n = (4, 2, 1)[l]; dk = shade(c, .72)
    def sh(x, y, z): t = z/.45; return x*(1-.16*max(0, t-.6)/.4), y*(1-.35*max(0, t-.45)/.55)+.012*t, z
    with warp(b, sh):
        body(b, .300, .170, [(.022, 0), (.004, .020), (0, .10), (0, .30), (.018, .395), (.055, .440), (.090, .450)] if l == 0 else [(.010, 0), (0, .10), (.01, .36), (.08, .45)], .060, n, mat="fabric", color=c); body(b, .240, .070, [(.018, .030), (0, .055), (0, .20), (.012, .245), (.028, .252)] if l == 0 else [(.01, .03), (0, .20), (.02, .25)], .030, n, (0, -.090, 0), mat="fabric", color=shade(c, .92))
        if l == 0: b.tube(spline([(-.118, -.090, .235), (-.112, -.118, .243), (0, -.128, .247), (.112, -.118, .243), (.118, -.090, .235)], 4), .0022, 4, "plastic", "#1a1b1d", caps=False); b.tube(spline([(-.146, .02, .30), (-.140, -.030, .37), (-.09, -.055, .415), (0, -.060, .425), (.09, -.055, .415), (.140, -.030, .37), (.146, .02, .30)], 3), .0022, 4, "plastic", "#1a1b1d", caps=False)
    b.tube(spline([(-.035, .035, .445), (-.030, .035, .478), (.030, .035, .478), (.035, .035, .445)], (4, 2, 1)[l]), .007, (6, 4, 3)[l], "fabric", dk, caps=False)
    for s in (-1, 1): p = spline([(s*.050, .070, .420), (s*.075, .135, .33), (s*.090, .145, .20), (s*.105, .085, .040)], (3, 1, 1)[l]); b.sweep([(-.006, -.026), (.006, -.026), (.006, .026), (-.006, .026)], p, mat="fabric", color=dk, up=(1, 0, 0), smooth=60)

"""물레실 부품(묶음 in-art-craft)과 촬영 스튜디오, 인쇄 작업, 49동 중정 부품(묶음 in-art-show). in_art.py 가 부른다.
근거: 서울대뉴스 도예실 사진(회색 철판 몸통에 노란 물받이의 전동 물레, 회색 각관 이동 선반, 검은 봉에 매단 합판 선반), 소와요의 49동 중정 사진(반원 계단참과 다섯 줄 난간). 나머지는 흔한 규격(추정)."""
from indoor_lib import *

G, H = "in-art-craft", "in-art-show"
PLY, PLYE, BISQ, RACK = "#dcc49d", "#b98f60", "#eeebe4", "#8b929b"
N3 = lambda b, *n: n[b.lod]


def ply(b, w, d, t, at, rot=(0, 0, 0), **k):
    """합판 한 장: 옆면이 짙다"""
    return slab(b, w, d, t, at, 0, .0008 if b.lod == 0 else 0, rot=rot, mat="wood", color=PLY, edge=PLYE, **k)


# ── 물레실 ─────────────────────────
@P(G, "wheel-elec", "M", tint="물받이 #e39a2b(노란 주황), #e8e6df(흰색)", use="앞(앉는 쪽)이 +z. 물레판 윗면 높이 0.50m, 한가운데")
def wheel_elec(b, l):
    """전동 물레: 회색 철판 몸통 55 x 58cm, 둘로 갈라지는 물받이 지름 60cm, 알루미늄 물레판 지름 30cm, 발판과 조절 손잡이"""
    c = dict(mat="panel", color="#a7aba9"); n = N3(b, 28, 16, 9)
    for sx in (-1, 1):
        for sy in (-1, 1): b.cyl(.018, .07, (sx*.215, sy*.215, 0), mat="rubber", color=BLACK, n=N3(b, 8, 5, 4), caps="none")
    body(b, .54, .56, [(.010, .055), (0, .065), (0, .325), (.012, .345)] if l < 2 else [(0, .055), (0, .345)], .045 if l < 2 else 0, N3(b, 3, 2, 1), (0, .01, 0), caps="top", **c)
    if l < 2:
        groove(b, -.20, .10, .20, .30, -.2715, .003, "#6e7371"); b.box(.16, .012, .07, (.13, -.273, .215), bevel=.003, mat="plastic", color="#2a2c2e")
        b.cyl(.017, .018, (.165, -.279, .25), (90, 0, 0), "plastic", "#d8d9d6", N3(b, 10, 6)); b.box(.022, .010, .032, (.10, -.281, .234), mat="plastic", color="#b3261e")
    # 물받이(두 겹 테), 이음 자리
    if l < 2: b.lathe([(.262, .345), (.288, .440), (.300, .446), (.300, .456), (.290, .458), (.268, .372), (.055, .366)], n, mat="plastic", color=TINT, caps="none", smooth=60)
    else: b.lathe([(.264, .345), (.300, .455), (.262, .372), (0, .372)], n, mat="plastic", color=TINT, caps="none")
    if l == 0:
        for s in (-1, 1): b.box(.040, .006, .100, (s*.283, 0, .350), mat="plastic", color="@#c9c9c9"); b.box(.05, .035, .02, (s*.305, 0, .432), bevel=.004, mat="plastic", color="@#dddddd")
        b.lathe([(.262, .3735), (.20, .3725), (.06, .3725)], 16, mat="water", color="#b9ab98", caps="none")
    b.cyl(.036, .12, (0, 0, .368), mat="alu", color="#8f9497", n=N3(b, 12, 8, 5), caps="none")
    b.lathe([(.05, .474), (.146, .478), (.150, .482), (.150, .498), (.148, .500), (0, .500)] if l == 0 else [(.146, .476), (.150, .500), (0, .500)], n, mat="alu", color="#a9aeb0", caps="bottom", smooth=40)
    if l == 0:
        for r in (.05, .09, .13): b.lathe([(r+.0016, .5004), (r, .5004)], 24, mat="dark", color="#75797b", caps="none")
        for s in (-1, 1): b.cyl(.005, .012, (s*.127, 0, .499), mat="stainless", color="#80858a", n=6, caps="top")
    # 발판과 전선
    with b.at((.33, -.24, 0), (0, 0, 12)):
        b.prism([(-.14, 0), (.13, 0), (.13, .035), (-.14, .085)], .11, (.055, 0, 0), (90, 0, -90), bevel=.004, **c)
        if l < 2: b.prism([(-.125, .086), (.115, .042), (.115, .048), (-.125, .092)], .09, (.045, 0, 0), (90, 0, -90), mat="rubber", color="#1d1e20")
    if l == 0: b.tube(spline([(.33, -.10, .02), (.30, .02, .010), (.29, .10, .09)], 4), .005, 5, "rubber", BLACK)
    if l < 2: b.tube(spline([(-.12, .29, .12), (-.16, .36, .015), (-.35, .44, .008), (-.55, .40, .008)], 3 if l == 0 else 1), .005, N3(b, 5, 3), "rubber", BLACK)


def pot(id, prof, doc, n=(18, 10, 6), keep=None, lid=None, size="S"):
    """물레로 뽑은 기물 하나. prof 는 바깥 아래에서 위로, 입술을 돌아 안쪽 바닥까지"""
    def fn(b, l):
        p = prof if l == 0 else [prof[i] for i in (keep[l-1] if keep else range(0, len(prof), l+1))]
        b.lathe(p, n[l], mat="paper", color=TINT, caps="bottom" if l < 2 else "none", smooth=80)
        if lid:
            q = lid if l == 0 else lid[::l+1]+([lid[-1]] if lid[-1] not in lid[::l+1] else []); b.lathe(q, n[l], mat="paper", color=TINT, caps="none", smooth=80)
    fn.__doc__ = doc; P(G, id, size, tint="초벌 #eeebe4, 백자 #f1f0ea, 청자 #9fb3a0, 갈색 유약 #6b4a33, 젖은 흙 #8d7a66", use="원점이 밑굽. 선반 위에 0.8~1.2 배로 섞어 놓는다", far=30)(fn)


pot("pot-moon", [(.066, 0), (.070, .012), (.102, .045), (.146, .100), (.160, .152), (.148, .205), (.110, .252), (.074, .276), (.072, .296), (.076, .300), (.069, .300), (.066, .272), (.0, .262)], "달항아리(지름 32cm, 높이 30cm)", (22, 12, 7), ((0, 2, 4, 6, 7, 9, 10, 12), (0, 2, 4, 6, 9, 12)))
pot("pot-jar", [(.060, 0), (.066, .008), (.096, .050), (.106, .105), (.098, .150), (.078, .172), (.080, .180)], "뚜껑 있는 단지(지름 21cm, 높이 23cm)", (18, 10, 6), ((0, 2, 3, 5, 6), (0, 3, 5)), [(.088, .178), (.088, .186), (.060, .204), (.022, .212), (.012, .216), (.020, .228), (.014, .238), (0, .240)])
pot("pot-bowl", [(.052, 0), (.054, .010), (.080, .018), (.130, .050), (.158, .090), (.163, .096), (.156, .096), (.122, .056), (.070, .026), (0, .020)], "큰 사발(지름 33cm, 높이 10cm)", (20, 11, 7), ((0, 2, 4, 5, 7, 9), (0, 4, 9)))
pot("pot-tea", [(.026, 0), (.028, .010), (.046, .024), (.060, .058), (.063, .074), (.058, .074), (.042, .030), (0, .020)], "찻사발(지름 13cm, 높이 7cm)", (14, 8, 5), ((0, 2, 4, 5, 7), (0, 4, 7)), size="XS")
pot("pot-cyl", [(.052, 0), (.054, .004), (.056, .100), (.054, .215), (.050, .215), (.051, .110), (0, .105)], "통 모양 꽃병(지름 11cm, 높이 21cm)", (14, 8, 5), ((0, 2, 3, 4, 6), (0, 3, 6)), size="XS")
pot("pot-bottle", [(.045, 0), (.047, .008), (.074, .050), (.084, .095), (.070, .145), (.036, .185), (.022, .220), (.021, .255), (.032, .275), (.028, .276), (.016, .250), (0, .240)], "목 긴 병(지름 17cm, 높이 28cm)", (16, 9, 6), ((0, 2, 3, 5, 7, 8, 11), (0, 3, 6, 8, 11)))
pot("pot-cup", [(.030, 0), (.033, .004), (.036, .045), (.040, .092), (.0365, .092), (.033, .050), (0, .040)], "물레 컵(지름 8cm, 높이 9cm)", (12, 7, 5), ((0, 2, 3, 4, 6), (0, 3, 6)), size="XS")


@P(G, "plates", "XS", tint="기물 색", use="선반 위. 접시 여섯 장을 겹친 것")
def plates(b, l):
    """겹쳐 쌓은 접시(지름 24cm, 여섯 장)"""
    for i in range(N3(b, 6, 6, 1)): z = i*.016; b.lathe([(.060, z), (.112, z+.016), (.120, z+.022), (.112, z+.0215), (.05, z+.010)][:: 1 if l == 0 else 2], N3(b, 16, 9, 6), mat="paper", color=TINT, caps="none", smooth=70) if l < 2 else b.lathe([(.060, 0), (.118, .020), (.118, .098), (0, .096)], 6, mat="paper", color=TINT, caps="none")
    if l < 2: b.lathe([(.05, .090), (0, .0895)], N3(b, 16, 9), mat="paper", color=TINT, caps="none")


@P(G, "rack-cart", "L", use="앞이 +z. 널 윗면 y 는 0.215 + 0.28*i (i 0~5), 널 크기 1.22 x 0.56")
def rack_cart(b, l):
    """이동 건조 선반: 회색 각관 틀(폭 1.28, 깊이 0.60, 높이 1.78m), 합판 널 여섯 장, 바퀴"""
    c = dict(mat="panel", color=RACK); t = .032
    for sx in (-1, 1):
        for sy in (-1, 1): b.box(t, t, 1.65, (sx*.624, sy*.284, .13), bevel=.002, **c)
        for z in [.17+.28*i for i in range(6)]+[1.75]: b.box(.026, .536, .026, (sx*.624, 0, z), open="-y+y", **c)
        if l < 2: bar(b, (sx*.624, -.27, .20), (sx*.624, .27, .72), .018, .018, "panel", RACK)
    for sy in (-1, 1):
        for z in (.17, 1.75): b.box(1.216, .026, .026, (0, sy*.284, z), open="-x+x", **c)
    for i in range(6): ply(b, 1.215, .56, .018, (0, 0, .197+.28*i))
    if l < 2:
        for sx in (-1, 1):
            for sy in (-1, 1):
                with b.at((sx*.624, sy*.284, 0), (0, 0, 35*sx+20*sy)): b.cyl(.050, .026, (-.013, .018, .050), (0, 90, 0), "rubber", "#2b2d2f", N3(b, 12, 7), bevel=.004); b.box(.036, .05, .05, (0, .010, .078), mat="galv", color="#a2a7a9", open="-z")
    else:
        for sx in (-1, 1):
            for sy in (-1, 1): b.box(.03, .09, .13, (sx*.624, sy*.284, 0), mat="rubber", color="#2b2d2f", open="+z")


@P(G, "shelf-hang", "L", stretch="x", nominal=(1.8, .3, 1.8), use="벽 면에 붙인다(size [길이, 1, 1]). 널 윗면 y 는 0.42 + 0.36*i (i 0~4), 깊이 0.30, 봉은 천장(3.2m)까지", ground="wall")
def shelf_hang(b, l):
    """검은 봉에 매단 자작합판 벽 선반 다섯 단(깊이 30cm, 봉 지름 12mm)"""
    for i in range(5):
        z = .402+.36*i; b.anchor(.5, 0)
        body(b, 0, .30, [(0, z, PLYE), (0, z+.018)], at=(0, -.17, 0), mat="wood", color=PLY, stx=True)
    for a in (0, .5, 1):
        o = {0: .12, .5: 0, 1: -.12}[a]; b.anchor(a, 0)
        for y in (-.30, -.045):
            rod(b, (o, y, .36), (o, y, 3.20), .0065, N3(b, 6, 4, 3), "iron", "#1e1f21")
            if l == 0:
                for i in range(5): b.cyl(.014, .008, (o, y, .393+.36*i), mat="iron", color="#1e1f21", n=6)
        if l < 2: rod(b, (o, -.30, 2.02), (o, 0, 2.02), .006, N3(b, 6, 4), "iron", "#1e1f21")


@P(G, "table-work", "M", stretch="xyz", nominal=(1.8, .8, .74), use="size [길이, 0.74, 폭]. 물레실 작업대, 인쇄 작업대. 밑 선반까지")
def table_work(b, l):
    """합판 상판 작업대: 28mm 상판, 40mm 회색 각관 다리, 밑 선반"""
    work_table(b, l)


@P(H, "table-print", "M", stretch="xyz", nominal=(1.8, .8, .74), use="size [길이, 0.74, 폭]. 인쇄 작업대, 편집 책상(table-work 와 같은 모양)")
def table_print(b, l):
    """합판 상판 작업대: 28mm 상판, 40mm 회색 각관 다리, 밑 선반"""
    work_table(b, l)


def work_table(b, l):
    b.anchor(.5, 1); body(b, 0, 0, [(0, -.028, PLYE), (0, 0)] if l else [(.001, -.028, PLYE), (0, -.027, PLYE), (0, -.001, PLYE), (.001, 0)], mat="wood", color=PLY, stx=True, sty=True)
    c = "#7f868c"; t = .040
    for ax in (0, 1):
        for ay in (0, 1):
            X, Y = (1-2*ax)*.06, (1-2*ay)*.06; ext(b, [(X-t/2, Y-t/2), (X+t/2, Y-t/2), (X+t/2, Y+t/2), (X-t/2, Y+t/2)], "z", 0, -.028, (ax, 0, ay), (ax, 1, ay), "panel", c, False)
            if l < 2: b.anchor(ax, 0, ay); b.box(t+.008, t+.008, .012, (X, Y, 0), mat="rubber", color=BLACK, open="-z")
    for ay in (0, 1):
        Y = (1-2*ay)*.06; ext(b, [(Y-.015, -.078), (Y+.015, -.078), (Y+.015, -.028), (Y-.015, -.028)], "x", .06, -.06, (0, 1, ay), (1, 1, ay), "panel", c, False)
    for ax in (0, 1):
        X = (1-2*ax)*.06; ext(b, [(-.078, X-.015), (-.078, X+.015), (-.028, X+.015), (-.028, X-.015)], "y", .06, -.06, (ax, 1, 0), (ax, 1, 1), "panel", c, False)
    b.anchor(.5, 0); body(b, -.10, -.10, [(0, .20, PLYE), (0, .215)], mat="wood", color=PLY, stx=True, sty=True)


@P(G, "bats", "S", use="선반이나 바닥 위. 석고판 여덟 장")
def bats(b, l):
    """둥근 석고판 더미(지름 30cm, 두께 2.2cm)"""
    z = 0
    for i in range(8 if l < 2 else 1):
        h = .022 if l < 2 else .19; x, y = (b.rng.uniform(-.012, .012), b.rng.uniform(-.012, .012)) if l < 2 else (0, 0); w = .150-.004*(i % 3)
        b.lathe([(w-.003, z), (w, z+.003), (w, z+h-.003), (w-.003, z+h)] if l == 0 else [(w, z), (w, z+h)], N3(b, 22, 12, 8), (x, y, 0), mat="plaster", color="#ebe7dd" if i % 3 else "#ddd6c8", caps="both" if l == 0 else "top"); z += h+.0015


@P(G, "bucket", "S", tint="통 #e4e4df(흰색), #7f8a92(회색), #2f5f9e(파랑)", use="흙물 통")
def bucket(b, l):
    """흙물 담은 플라스틱 통(지름 30cm, 높이 28cm)"""
    n = N3(b, 20, 12, 7); b.lathe([(.118, 0), (.120, .004), (.146, .268), (.152, .270), (.152, .282), (.143, .282), (.138, .205)] if l < 2 else [(.118, 0), (.150, .282), (.140, .205)], n, mat="plastic", color=TINT, caps="none", smooth=50)
    b.lathe([(.139, .205), (0, .205)], n, mat="water", color="#a99a86", caps="none")
    if l < 2: pipe(b, [(.152*cos(rad(a)), -.02-.10*sin(rad(a)), .262-.10*sin(rad(a))) for a in range(0, 181, 18 if l == 0 else 45)], .003, N3(b, 5, 3), mat="stainless", color="#a4a9ac")


@P(G, "clay-bag", "S", use="바닥이나 선반 위. 10kg 청자토 봉지")
def clay_bag(b, l):
    """비닐로 싼 흙 덩이(30 x 18 x 14cm)"""
    body(b, .30, .18, [(.030, 0), (.006, .016), (0, .060), (.004, .112), (.030, .136)] if l < 2 else [(.01, 0), (0, .06), (.02, .134)], .04, N3(b, 3, 2, 1), mat="plastic", color="#a8937c", smooth=70)
    if l < 2:
        with b.at((.155, 0, .07), (0, 70, 0)): b.lathe([(.040, 0), (.012, .030), (.010, .045), (.034, .080)], N3(b, 9, 6), mat="plastic", color="#cfc6ba", caps="none", smooth=60)
        b.box(.004, .10, .07, (-.152, 0, .035), mat="plastic", color="#e7e4dc"); b.box(.14, .10, .003, (0, 0, .1365), mat="plastic", color="#e7e4dc")


@P(G, "clay-tools", "S", use="작업대나 물레 옆 의자 위")
def clay_tools(b, l):
    """물그릇, 해면, 나무칼과 고리칼, 자름줄, 전대(무늬 없는 도구 한 벌)"""
    b.lathe([(.075, 0), (.105, .060), (.110, .062), (.104, .060), (.076, .008)], N3(b, 16, 9, 6), (-.12, .02, 0), mat="stainless", color="#b9bec1", caps="bottom", smooth=60); b.lathe([(.098, .046), (0, .046)], N3(b, 16, 9, 6), (-.12, .02, 0), mat="water", color="#b3a48f", caps="none")
    if l < 2:
        b.lathe([(.036, .040), (.044, .052), (.040, .068), (.018, .076)], N3(b, 10, 7), (-.145, .035, 0), mat="fabric", color="#d9b45c", caps="top", smooth=80)
        for i, (c, L) in enumerate((("#b98d5f", .19), ("#8c5f3a", .17), ("#c9a878", .20), ("#6d4a2f", .16))):
            with b.at((.03+.035*i, -.06+.012*(i % 2), .006), (0, 0, 8*(i-1.5))):
                rod(b, (0, 0, 0), (0, L, 0), .005, N3(b, 6, 4), "wood", c)
                if i % 2 == 0: b.tube([(-.004, L-.002, 0), (-.016, L+.030, 0), (0, L+.048, 0), (.016, L+.030, 0), (.004, L-.002, 0)], .0012, 3, "stainless", "#b9bec1")
        for y in (-.09, -.12): rod(b, (-.05, y, .008), (.0, y, .008), .008, 5, "wood", "#c49a6c")
        b.lathe([(.034, 0), (.034, .010), (.030, .014)], N3(b, 12, 7), (.19, .02, 0), mat="rubber", color="#a5532f", caps="both")


@P(G, "lamp-clamp", "S", use="탁자나 물레 옆 기둥에 물린다. 원점이 집게, 갓은 앞(+z) 아래를 비춘다", ground=False)
def lamp_clamp(b, l):
    """흰 집게 스탠드: 두 마디 팔, 고깔 갓"""
    w = dict(mat="panel", color="#f0f0ec"); n = N3(b, 16, 10, 6); b.box(.045, .06, .09, (0, 0, -.05), mat="iron", color="#2a2c2e", bevel=.004); P0, P1, P2 = (0, 0, .04), (0, .16, .42), (0, -.20, .66)
    for s in ((-1, 1) if l < 2 else (0,)): rod(b, (s*.012, *P0[1:]), (s*.012, *P1[1:]), .0045, N3(b, 6, 4, 3), "panel", "#f0f0ec"); rod(b, (s*.012, *P1[1:]), (s*.012, *P2[1:]), .0045, N3(b, 6, 4, 3), "panel", "#f0f0ec")
    if l < 2:
        for p in (P1, P2): b.cyl(.014, .040, (-.020, p[1], p[2]), (0, 90, 0), "plastic", "#c9ccca", N3(b, 10, 6))
    with b.at((0, -.235, .66), (205, 0, 0)): b.lathe([(.028, -.05), (.032, .0), (.080, .11), (.083, .115), (.078, .11), (.030, .01)] if l < 2 else [(.03, -.05), (.083, .115), (.03, 0)], n, caps="bottom", smooth=60, **w); b.lathe([(.030, .035), (.026, .075), (0, .085)] if l < 2 else [(.07, .09), (0, .09)], N3(b, 12, 8, 6), mat="lamp", color="#fff3da", caps="none", smooth=80)


@P(G, "kiln-elec", "L", use="등을 벽에서 0.15 띄운다. 앞이 +z. 문은 kiln-door 를 (-0.45, 0.60, 0.52) 에 놓아 연다. 안의 빈 자리: 폭 0.56, 높이 0.70, 바닥 y 0.70", ground=True)
def kiln_elec(b, l):
    """앞열기 전기가마 몸통: 흰 철판 상자(폭 1.02, 깊이 1.0, 높이 1.72m), 내화벽돌 안벽과 열선, 받침 틀, 배기 갓, 조절 상자"""
    w = dict(mat="panel", color="#dfe0db"); fr = dict(mat="iron", color="#3a3d40"); br = "#dcd0b4"; Y0, Y1 = -.50, .48; X = .28; z0, z1 = .70, 1.40
    for sx in (-1, 1):
        for y in (Y0+.03, Y1-.03): b.box(.05, .05, .46, (sx*.475, y, 0), **fr)
        b.box(.05, .90, .05, (sx*.475, -.01, .41), open="-y+y", **fr); b.box(.05, .90, .05, (sx*.475, -.01, .08), open="-y+y", **fr)
    for y in (Y0+.03, Y1-.03): b.box(.90, .05, .05, (0, y, .41), open="-x+x", **fr)
    # 바깥 철판: 옆, 뒤, 위, 아래. 앞은 네모 구멍
    b.box(1.02, Y1-Y0, 1.18, (0, (Y0+Y1)/2, .46), open="-y", bevel=.006 if l == 0 else 0, **w)
    f = lambda a, c, d, e: b.quad((a, Y0, c), (d, Y0, c), (d, Y0, e), (a, Y0, e), "panel", "#cfd0cb")
    f(-.51, .46, .51, .60); f(-.51, 1.50, .51, 1.64); f(-.51, .60, -.38, 1.50); f(.38, .60, .51, 1.50)
    # 벽돌 턱과 안벽
    g = lambda a, c, d, e, y=Y0+.02: b.quad((a, y, c), (d, y, c), (d, y, e), (a, y, e), "brick" if l < 2 else "plaster", br)
    g(-.38, .60, .38, z0); g(-.38, z1, .38, 1.50); g(-.38, z0, -X, z1); g(X, z0, .38, z1); y0, y1 = Y0+.02, .30
    b.quad((-X, y0, z0), (X, y0, z0), (X, y1, z0), (-X, y1, z0), "plaster", shade(br, .92)); b.quad((-X, y1, z1), (X, y1, z1), (X, y0, z1), (-X, y0, z1), "plaster", shade(br, .8))
    b.quad((-X, y1, z0), (X, y1, z0), (X, y1, z1), (-X, y1, z1), "brick" if l < 2 else "plaster", shade(br, .92)); b.quad((-X, y0, z0), (-X, y1, z0), (-X, y1, z1), (-X, y0, z1), "plaster", br); b.quad((X, y1, z0), (X, y0, z0), (X, y0, z1), (X, y1, z1), "plaster", br)
    if l < 2:
        for i in range(7):
            z = z0+.06+.095*i
            for s in (-1, 1): b.box(.012, y1-y0-.06, .014, (s*(X-.005), (y0+y1)/2+.01, z), mat="copper", color="#5d4336")
            b.box(2*X-.06, .012, .014, (0, y1-.005, z), mat="copper", color="#5d4336")
        ply(b, 0, 0, 0, (0, 0, 0)) if False else None; b.box(.50, .50, .018, (0, -.02, 1.03), mat="plaster", color="#c9bfa6")
        for sx in (-1, 1):
            for y in (-.22, .16): b.box(.03, .03, .33, (sx*.22, y, z0), mat="plaster", color="#c9bfa6", open="-z+z")
        # 배기 갓과 관
        b.prism([(-.20, 0), (.20, 0), (.08, .16), (-.08, .16)], .40, (0, .20, 1.64), (90, 0, 0), mat="galv", color="#b9bebf"); b.cyl(.07, .30, (0, 0, 1.79), mat="galv", color="#b9bebf", n=N3(b, 14, 8), caps="none")
        # 조절 상자
        b.box(.10, .34, .52, (.56, -.18, .92), bevel=.006, mat="panel", color="#c9ccca"); b.box(.004, .16, .07, (.612, -.18, 1.32), mat="dark", color="#17191a"); b.box(.003, .10, .030, (.614, -.18, 1.34), mat="lamp", color="#ff5a2a")
        for i in range(3): b.cyl(.013, .012, (.610, -.27+.06*i, 1.22), (0, 90, 0), "plastic", ("#2f9e4a", "#c92a22", "#d8d8d4")[i], N3(b, 10, 6))
        for i in range(2): b.box(.012, .05, .09, (.612, -.25+.12*i, 1.02), mat="plastic", color="#26282a", bevel=.003)
        for sx in (-1,):
            for z in (.72, 1.38): b.cyl(.016, .10, (sx*.47, Y0-.03, z-.05), mat="iron", color="#3a3d40", n=N3(b, 10, 6))
        for z in (.86, 1.24): b.box(.06, .03, .05, (.45, Y0-.012, z-.025), mat="iron", color="#3a3d40")
    else: b.box(.10, .34, .52, (.56, -.18, .92), mat="panel", color="#c9ccca")


@P(G, "kiln-door", "M", use="원점이 왼쪽 경첩, 문 아래 끝. 닫으면 yaw 0, 열면 yaw -1.9(앞으로)", ground=False)
def kiln_door(b, l):
    """전기가마 문: 흰 철판(0.90 x 0.90), 안쪽 내화벽돌, 들여다보는 구멍 마개, 조임 손잡이 둘"""
    w = dict(mat="panel", color="#dfe0db"); x = .45
    b.box(.90, .10, .90, (x, -.02, 0), bevel=.008 if l == 0 else 0, **w); b.box(.55, .10, .69, (x, .08, .105), mat="brick" if l < 2 else "plaster", color="#dcd0b4", bevel=.01, open="-y")
    if l < 2:
        for z in (.10, .74): b.box(.90, .025, .055, (x, -.080, z), mat="iron", color="#3a3d40")
        b.lathe([(.034, 0), (.034, .016), (.020, .022), (.020, .040), (.026, .046), (.026, .056)], N3(b, 14, 8), (x, -.07, .45), (90, 0, 0), "plaster", "#cbbf9f", "top")
        for z in (.12, .76):
            with b.at((.90, -.095, z), (90, 0, 0)):
                b.cyl(.010, .06, (0, 0, -.02), mat="stainless", color="#9a9fa2", n=N3(b, 8, 5)); b.cyl(.020, .022, (0, 0, .035), mat="iron", color="#1f2123", n=N3(b, 10, 6))
                for k in range(3): rod(b, (0, 0, .046), (.055*cos(rad(90+120*k)), .055*sin(rad(90+120*k)), .046), .008, N3(b, 6, 4), "plastic", "#1f2123")
        for z in (.10, .74): b.cyl(.016, .10, (0, -.055, z-.02), mat="iron", color="#3a3d40", n=N3(b, 10, 6))


# ── 촬영 스튜디오 ─────────────────────────
def tripod(b, r, h, mat="panel", color="#1d1e20", t=.011):
    """조명 스탠드 다리 셋과 기둥"""
    l = b.lod
    for k in range(3):
        a = rad(90+120*k); c, s = cos(a), sin(a); rod(b, (.014*c, .014*s, .52*r/.45), (r*c, r*s, .012), t, N3(b, 6, 4, 3), mat, color)
        if l < 2: rod(b, (.02*c, .02*s, .20), (r*.62*c, r*.62*s, .215), .006, N3(b, 5, 3), "stainless", "#9a9ea1"); foot(b, (r*c, r*s, 0), .015, .02)
    rod(b, (0, 0, .16), (0, 0, h*.55), .0165, N3(b, 10, 6, 4), mat, color); rod(b, (0, 0, h*.55), (0, 0, h*.80), .0135, N3(b, 8, 5, 3), "stainless", "#a9adaf"); rod(b, (0, 0, h*.80), (0, 0, h), .0105, N3(b, 8, 5, 3), "stainless", "#a9adaf")
    if l < 2:
        for z in (h*.55, h*.80, .52*r/.45): b.cyl(.023, .05, (0, 0, z-.03), mat="plastic", color="#111214", n=N3(b, 10, 6)); rod(b, (0, 0, z-.01), (.05, 0, z-.01), .006, N3(b, 6, 4), "plastic", "#111214")


@P(H, "light-softbox", "L", use="앞(빛 나오는 쪽)이 +z. 빛판 가운데 높이 1.95, 아래로 18도 숙였다", far=40)
def light_softbox(b, l):
    """소프트박스 조명과 스탠드(빛판 0.90 x 0.90m)"""
    tripod(b, .47, 1.90)
    with b.at((0, 0, 1.95), (18, 0, 0)):
        b.box(.11, .27, .12, (0, .06, -.06), bevel=.012, mat="plastic", color="#1c1d1f"); F, B = .45, .075
        V = [(-B, -.06, -B), (B, -.06, -B), (B, -.06, B), (-B, -.06, B), (-F, -.42, -F), (F, -.42, -F), (F, -.42, F), (-F, -.42, F), (-F, -.50, -F), (F, -.50, -F), (F, -.50, F), (-F, -.50, F)]
        b.raw(V, [[(a+1) % 4, (a+1) % 4+4, a+4, a] for a in range(4)]+[[(a+1) % 4+4, (a+1) % 4+8, a+8, a+4] for a in range(4)], "fabric", "#141416")
        b.quad((-F+.01, -.455, -F+.01), (F-.01, -.455, -F+.01), (F-.01, -.455, F-.01), (-F+.01, -.455, F-.01), "lamp", "#fff6ea"); b.raw(V[4:], [[(a+1) % 4, a, a+4, (a+1) % 4+4] for a in range(4)], "fabric", "#e8e6e0")
        if l < 2:
            for a in range(4): rod(b, V[a], V[a+4], .004, 3, "stainless", "#8d9194")
            b.box(.03, .05, .16, (0, .06, -.20), mat="plastic", color="#111214", bevel=.004); b.cyl(.012, .05, (.055, .10, 0), (0, 90, 0), "plastic", "#c9352b", N3(b, 8, 5))
    if l == 0: b.tube(spline([(0, .20, 1.86), (.05, .16, 1.2), (.08, .10, .5), (.30, .25, .01), (.9, .5, .006)], 4), .005, 4, "rubber", BLACK)


@P(H, "light-fresnel", "M", use="원점이 매다는 관의 가운데(집게가 관을 문다). 앞이 +z, tilt 로 숙인다. 스스로 35도 숙였다", ground=False, far=40)
def light_fresnel(b, l):
    """프레넬 조명: 집게와 ㄷ자 틀, 검은 통, 네 날개 가리개"""
    k = dict(mat="iron", color="#1d1e20"); n = N3(b, 16, 9, 6)
    b.box(.045, .075, .080, (0, 0, -.050), bevel=.008, **k); rod(b, (0, 0, -.05), (0, 0, -.13), .010, N3(b, 8, 5, 3), "iron", "#1d1e20")
    for s in (-1, 1): b.box(.006, .030, .24, (s*.145, 0, -.365), **k)
    b.box(.296, .030, .006, (0, 0, -.130), **k)
    with b.at((0, 0, -.33), (35, 0, 0)):
        b.lathe([(.075, 0), (.118, .03), (.118, .20), (.128, .205), (.128, .235)], n, (0, .115, 0), (90, 0, 0), "iron", "#1d1e20", "bottom"); b.lathe([(.120, .220), (.080, .232), (0, .238)] if l < 2 else [(.120, .225), (0, .235)], n, (0, .115, 0), (90, 0, 0), "lamp", "#ffeccd", "none")
        for a, (L, w0, w1) in zip((0, 90, 180, 270), ((.17, .20, .28), (.13, .18, .22), (.17, .20, .28), (.13, .18, .22))):
            with b.at((0, -.118, 0), (0, a, 0)): b.quad((-w0/2, 0, .128), (w0/2, 0, .128), (w1/2, -L*.8, .128+L*.55), (-w1/2, -L*.8, .128+L*.55), "iron", "#1d1e20", two=True)
        if l == 0:
            for i in range(5): b.box(.16, .004, .006, (0, .117, -.05+.025*i), mat="dark", color="#0b0b0c")
            for s in (-1, 1): b.cyl(.020, .016, (s*.148, 0, 0), (0, 90*s, 0), "plastic", "#111214", 10)


@P(H, "track-spot", "S", tint="#c9ccca(회색), #1c1d1f(검정), #f1f1ee(흰색)", use="원점이 등 레일 밑면. 앞(+z) 아래를 40도로 비춘다. 레일은 폭 3.5cm 상자를 따로", ground=False, far=60)
def track_spot(b, l):
    """등 레일에 다는 원통 스포트라이트(지름 7cm, 길이 15cm)"""
    n = N3(b, 16, 10, 6); b.box(.034, .13, .026, (0, 0, -.026), mat="plastic", color=TINT, bevel=.003); b.cyl(.009, .055, (0, 0, -.08), mat="panel", color=TINT, n=N3(b, 8, 5, 4), caps="none")
    with b.at((0, 0, -.095), (50, 0, 0)):
        b.lathe([(.026, -.055), (.035, -.045), (.035, .095), (.033, .100), (.030, .092)] if l < 2 else [(.035, -.05), (.035, .10)], n, (0, 0, 0), (180, 0, 0), "panel", TINT, "bottom"); b.lathe([(.031, .086), (0, .084)], n, (0, 0, 0), (180, 0, 0), "lamp", "#fff1da", "none")
        if l == 0:
            for i in range(4): b.lathe([(.0355, -.030+.012*i), (.0355, -.026+.012*i)], n, (0, 0, 0), (180, 0, 0), "dark", "#55595b", "none")


@P(H, "camera-tripod", "L", use="앞(렌즈)이 +z. 렌즈 가운데 높이 1.42", far=40)
def camera_tripod(b, l):
    """영상 촬영 카메라와 삼각대, 화면, 초점 고리(상표 없음)"""
    k = dict(mat="plastic", color="#1b1c1e")
    for i in range(3):
        a = rad(-90+60+120*i); c, s = cos(a), sin(a); p, m, q = Vector((.055*c, .055*s, 1.16)), Vector((.30*c, .30*s, .62)), Vector((.56*c, .56*s, .02)); t = Vector((-s, c, 0))*.022
        for u in (-1, 1): rod(b, p+t*u, m+t*u, .011, N3(b, 7, 5, 3), "carpaint", "#26282b", l < 2)
        rod(b, m-(q-m)*.25, q, .013, N3(b, 7, 5, 3), "carpaint", "#33363a")
        if l < 2: b.box(.07, .05, .03, m[:], (0, 0, math.degrees(a)+90), bevel=.004, **k); foot(b, q-Vector((0, 0, .02)), .020, .025); rod(b, (0, 0, .50), m, .006, N3(b, 5, 3), "panel", "#26282b")
    b.lathe([(.085, 1.13), (.085, 1.17), (.055, 1.19), (.060, 1.20), (.060, 1.27)], N3(b, 14, 9, 6), **k); b.box(.09, .16, .05, (0, .0, 1.27), bevel=.006, **k); rod(b, (.055, .08, 1.28), (.085, .46, 1.10), .009, N3(b, 7, 5, 3), "carpaint", "#26282b"); rod(b, (.080, .38, 1.13), (.086, .47, 1.095), .014, N3(b, 8, 5, 3), "rubber", BLACK)
    b.box(.115, .20, .125, (0, .03, 1.345), bevel=.008, **k); b.box(.10, .10, .11, (0, .18, 1.35), bevel=.006, mat="plastic", color="#26272a")
    n = N3(b, 18, 10, 6); b.lathe([(.040, 0), (.040, .05), (.048, .055), (.048, .10), (.043, .105), (.043, .15), (.052, .16), (.052, .19), (.046, .19)] if l < 2 else [(.045, 0), (.050, .19)], n, (0, -.07, 1.42), (90, 0, 0), "carpaint", "#151517", "none"); b.lathe([(.046, .165), (.02, .175), (0, .177)] if l < 2 else [(.048, .185), (0, .18)], n, (0, -.07, 1.42), (90, 0, 0), "glass", "#2a2f4a", "none")
    if l < 2:
        b.box(.17, .035, .12, (0, -.275, 1.36), bevel=.004, open="-y+y", mat="plastic", color="#141416")
        for s in (-1, 1): rod(b, (s*.03, .12, 1.325), (s*.03, -.27, 1.325), .0075, N3(b, 6, 4), "carpaint", "#2a2c2f")
        b.box(.115, .16, .014, (0, .03, 1.52), bevel=.004, **k); b.box(.02, .02, .05, (-.03, .06, 1.47), **k); b.box(.02, .02, .05, (-.03, -.02, 1.47), **k)
        with b.at((-.09, -.02, 1.55), (0, 0, -20)): b.box(.17, .022, .105, bevel=.005, **k); b.quad((.075, .0115, .012), (-.075, .0115, .012), (-.075, .0115, .094), (.075, .0115, .094), "lamp", "#5f7f8f")
        b.cyl(.006, .03, (.058, .02, 1.40), (0, 90, 0), "plastic", "#c9352b", N3(b, 8, 5))


@P(H, "case-road", "S", tint="판 #26282b(검정), #5b6b78(청회색)", use="바퀴 달린 장비 상자. 겹쳐 쌓으려면 y 0.62", far=40)
def case_road(b, l):
    """장비 상자(80 x 50 x 62cm): 알루미늄 모서리, 나비 잠금, 손잡이, 바퀴"""
    b.box(.78, .48, .50, (0, 0, .11), mat="plastic", color=TINT); a = dict(mat="alu", color="#b4b9bb"); e = .028
    if l < 2:
        for sx in (-1, 1):
            for sy in (-1, 1): b.box(e, e, .52, (sx*(.40-e/2), sy*(.25-e/2), .10), **a)
            for z in (.10, .385, .592): b.box(e if z != .385 else .012, .444, e, (sx*(.40-(e if z != .385 else .012)/2), 0, z), open="-y+y", **a)
        for sy in (-1, 1):
            for z in (.10, .385, .592): b.box(.744, e if z != .385 else .012, e, (0, sy*(.25-(e if z != .385 else .012)/2), z), open="-x+x", **a)
        for x in (-.22, .22): b.box(.10, .010, .10, (x, -.252, .35), mat="stainless", color="#c3c7c9", bevel=.003); b.box(.03, .012, .014, (x, -.258, .40), mat="stainless", color="#8d9194")
        for sx in (-1, 1): b.box(.012, .16, .10, (sx*.402, 0, .22), mat="stainless", color="#c3c7c9", bevel=.003); rod(b, (sx*.412, -.05, .27), (sx*.412, .05, .27), .008, N3(b, 6, 4), "rubber", BLACK)
        if l == 0:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for z in (.115, .605): b.lathe([(.024, -.016), (.030, 0), (.020, .016)], 7, (sx*.388, sy*.238, z), mat="stainless", color="#c3c7c9", caps="both")
        for sx in (-1, 1):
            for sy in (-1, 1): b.cyl(.048, .030, (sx*.31-.015, sy*.17, .048), (0, 90, 0), "rubber", "#2f5f9e", N3(b, 12, 7), bevel=.005); b.box(.06, .06, .02, (sx*.31, sy*.17, .092), mat="galv", color="#a2a7a9")
    else: b.box(.80, .50, .02, (0, 0, .60), **a); b.box(.70, .40, .11, (0, 0, 0), mat="dark", color="#1a1b1c", open="-z+z")


# ── 인쇄 작업 ─────────────────────────
@P(H, "riso", "L", use="앞(조작판)이 +z. 나오는 받침은 왼쪽(-x): 종이 윗면 (-0.66, 0.70, 0.0), 드는 받침은 오른쪽(+x)")
def riso(b, l):
    """공판 인쇄기: 회백색 몸통(폭 1.42, 깊이 0.70, 높이 1.07m), 종이 받침 양쪽, 조작 화면, 아래 서랍장과 바퀴"""
    w = dict(mat="plastic", color="#e2e2dd"); g = dict(mat="plastic", color="#7d8387"); d = dict(mat="plastic", color="#3a3d40")
    if l < 2:
        for sx in (-1, 1):
            for sy in (-1, 1): caster(b, (sx*.30, sy*.24, 0), 20*sx, .034, .02)
    body(b, .72, .62, [(.006, .07), (0, .08), (0, .50), (.004, .505)], .02, 2, caps="top", **w)
    if l < 2: groove(b, -.34, .10, -.004, .485, -.3115, .003, "#8c908f"); groove(b, .004, .10, .34, .485, -.3115, .003, "#8c908f"); b.box(.012, .012, .10, (-.03, -.316, .26), **g); b.box(.012, .012, .10, (.03, -.316, .26), **g)
    body(b, .76, .66, [(.010, .505), (0, .52), (0, .93), (.012, .945)], .035, 3, **w)
    body(b, .70, .52, [(.004, .945), (0, .955), (0, .995), (.012, 1.005)], .02, 2, (0, .05, 0), **g); b.box(.62, .44, .006, (0, .05, 1.005), mat="plastic", color="#d5d6d2")
    # 드럼 뚜껑 이음, 조작판
    if l < 2:
        groove(b, -.35, .54, .35, .80, -.3315, .003, "#8c908f"); b.box(.26, .014, .030, (0, -.336, .765), **g)
        with b.at((.10, -.315, .945), (32, 0, 0)):
            b.box(.52, .012, .16, (0, 0, 0), bevel=.004, **d); face(b, -.10, .03, .12, .14, -.0068, "lamp", "#a9c6cf")
            for i in range(4):
                for j in range(3): face(b, .145+.024*i, .035+.034*j, .163+.024*i, .057+.034*j, -.0068, "plastic", "#c9ccca" if i < 3 else "#e07b2a")
            b.cyl(.020, .008, (-.19, -.006, .085), (90, 0, 0), "plastic", "#2f9e4a", N3(b, 14, 8)); b.cyl(.013, .008, (-.19, -.006, .035), (90, 0, 0), "plastic", "#c92a22", N3(b, 12, 7))
    # 드는 받침(오른쪽)과 종이
    b.box(.36, .40, .018, (.55, 0, .74), bevel=.003, **g); b.box(.33, .30, .055 if l < 2 else .06, (.54, 0, .758), mat="paper", color="#f3f1ea")
    for s in (-1, 1): b.box(.24, .008, .075, (.53, s*.156, .758), **d)
    # 나오는 받침(왼쪽)
    b.box(.42, .44, .014, (-.58, 0, .655), bevel=.003, **g); b.box(.010, .30, .085, (-.785, 0, .669), **d)
    for s in (-1, 1): b.box(.34, .008, .085, (-.58, s*.160, .669), **d)
    b.box(.30, .30, .030, (-.61, 0, .669), mat="paper", color="#f3f1ea")
    if l < 2: b.box(.010, .30, .07, (-.383, 0, .70), mat="dark", color="#141516"); b.box(.010, .34, .06, (.383, 0, .755), mat="dark", color="#141516")


@P(H, "screen-press", "M", use="작업대 위에 놓는다(원점이 밑면 가운데). 앞이 +z")
def screen_press(b, l):
    """실크스크린 판틀과 경첩 집게(판틀 60 x 80cm), 밀대. 판틀은 28도 들렸다"""
    slab(b, .72, .92, .018, (0, 0, 0), 0, .001, mat="wood", color="#e9e6dd", edge="#c4b79d"); b.box(.42, .56, .0012, (0, -.06, .018), mat="paper", color="#f6f4ee")
    b.box(.66, .06, .05, (0, .42, .018), mat="alu", color="#aeb3b5", bevel=.003)
    for s in (-1, 1): b.box(.07, .10, .055, (s*.24, .405, .060), mat="iron", color="#3a3d40", bevel=.004); rod(b, (s*.24, .40, .12), (s*.24, .40, .17), .008, N3(b, 6, 4, 3), "plastic", BLACK)
    with b.at((0, .385, .092), (-28, 0, 0)):
        for s in (-1, 1): b.box(.035, .80, .035, (s*.2825, -.40, 0), mat="alu", color="#c3c7c9", bevel=.002)
        for y in (-.0175, -.7825): b.box(.53, .035, .035, (0, y, 0), mat="alu", color="#c3c7c9", open="-x+x")
        b.quad((-.265, -.765, .003), (.265, -.765, .003), (.265, -.035, .003), (-.265, -.035, .003), "tinted", "#c8b53a", two=True); b.quad((-.17, -.62, .0045), (.17, -.62, .0045), (.17, -.16, .0045), (-.17, -.16, .0045), "tinted", "#e8e2c0", two=True)
        if l < 2: b.box(.34, .025, .10, (0, -.12, .006), (18, 0, 0), mat="wood", color="#c49a6c", bevel=.006); b.box(.33, .008, .03, (0, -.12, -.004), (18, 0, 0), mat="rubber", color="#5a7a4a")


@P(H, "rack-dry", "L", use="앞이 +z. 인쇄물 건조대", far=40)
def rack_dry(b, l):
    """인쇄물 건조대: 바퀴 틀에 철망 선반 스물다섯 장(폭 0.74, 깊이 0.62, 높이 1.35m)"""
    k = dict(mat="panel", color="#4a4e52")
    for sx in (-1, 1): b.box(.03, .06, 1.22, (sx*.37, .27, .10), **k); b.box(.03, .62, .03, (sx*.37, 0, .08), **k)
    b.box(.71, .03, .03, (0, .29, 1.29), **k); b.box(.71, .03, .03, (0, .29, .08), **k)
    m = N3(b, 25, 13, 6)
    for i in range(m):
        z = .16+1.10*i/(m-1); a = 0 if i < m*.72 else (i-m*.72)*(3.4 if l == 0 else 6.5 if l == 1 else 14)
        with b.at((0, .28, z), (-min(a, 62), 0, 0)):
            c = "#aab0b2"; r = .003
            for s in (-1, 1): b.box(.006, .58, .006, (s*.345, -.29, 0), mat="stainless", color=c, open="-y+y")
            b.box(.69, .006, .006, (0, -.58, 0), mat="stainless", color=c)
            if l == 0:
                for j in range(5): b.quad((-.345, -.10-.10*j, .004), (.345, -.10-.10*j, .004), (.345, -.094-.10*j, .004), (-.345, -.094-.10*j, .004), "stainless", c, two=True)
            if i % 3 == 1 and i < m*.72 and l < 2: b.box(.46, .34, .001, (.02-.03*(i % 2), -.30, .007), mat="paper", color=("#f4f1e8", "#efe7d6", "#f7f5ef")[i % 3], open="-z")
    if l < 2:
        for sx in (-1, 1):
            for y in (-.28, .28): caster(b, (sx*.37, y, 0), 15, .036, .018)


# ── 49동 중정 ─────────────────────────
STONE = "#4b4d4f"
def rails(b, path, up=(0, 0, 1), posts=None, mat="stainless", color="#c3c8ca"):
    """굵은 손잡이 하나와 가는 가로봉 넷. path 는 바닥 선의 점들"""
    P_ = [Vector(p) for p in path]; pipe(b, [(p+Vector((0, 0, .95)))[:] for p in P_], .023, N3(b, 10, 6, 4), (0, 0, 1), mat=mat, color=color)
    for h in (.16, .34, .52, .70): pipe(b, [(p+Vector((0, 0, h)))[:] for p in P_], .007 if b.lod < 2 else .009, N3(b, 6, 4, 3), (0, 0, 1), mat=mat, color=color)
    for p in posts or []:
        p = Vector(p); rod(b, p, p+Vector((0, 0, .94)), .013, N3(b, 8, 5, 3), mat, color, False)
        if b.lod < 2: b.cyl(.030, .006, p[:], mat=mat, color=color, n=N3(b, 10, 6))


@P(H, "rail-bar", "M", stretch="x", nominal=(1.8, .1, 1), use="size [길이, 1, 1]. 원점이 바닥 가운데. 1.8m 안팎마다 이어 놓는다", far=70)
def rail_bar(b, l):
    """스테인리스 둥근 난간: 손잡이 46mm(높이 0.95m), 가로봉 넷, 양 끝 기둥"""
    for r, h, n in ((.023, .95, N3(b, 10, 6, 4)),)+tuple((.007 if l < 2 else .009, h, N3(b, 6, 4, 3)) for h in (.16, .34, .52, .70)):
        ext(b, [(r*cos(2*pi*i/n), h+r*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "stainless", "#c3c8ca", False, smooth=_smooth(n))
    for a in (0, 1):
        b.anchor(a, 0); x = .02 if a == 0 else -.02; rod(b, (x, 0, 0), (x, 0, .94), .013, N3(b, 8, 5, 3), "stainless", "#c3c8ca", False)
        if l < 2: b.cyl(.030, .006, (x, 0, 0), mat="stainless", color="#c3c8ca", n=N3(b, 10, 6))


def _smooth(n): return 100 if n < 6 else 70


@P(H, "landing-49", "XL", use="반원 계단참. 원점은 벽 면 가운데의 바닥 높이, 앞(+z)으로 반지름 1.75m 튀어나온다", ground=False, far=80)
def landing_49(b, l):
    """49동 중정의 반원 계단참: 흰 곡면 옆판(두께 0.34m), 검은 돌 바닥과 턱, 스테인리스 다섯 줄 난간"""
    n = N3(b, 28, 16, 8); R = 1.75; pt = lambda r, a: (r*cos(rad(a)), -r*sin(rad(a)))
    A = [180*i/n for i in range(n+1)]; O = [pt(R, a) for a in A]
    b.prism([(x, y) for x, y in O], .34, (0, 0, -.40), mat="plaster", color="#e9ebe9", smooth=40)
    b.prism([pt(R+.02, a) for a in A], .06, (0, 0, -.06), mat="granite", color=STONE, bevel=.004 if l == 0 else 0, smooth=40)
    p = [(*pt(R-.07, a), 0) for a in A if 2 < a < 178]; rails(b, p, posts=[p[int(round(i*(len(p)-1)/N3(b, 8, 8, 4)))] for i in range(N3(b, 8, 8, 4)+1)])
    # 밑면 가운데 둥근 매입등
    b.lathe([(.075, 0), (.075, .006), (.060, .008)], N3(b, 16, 9, 6), (0, -.85, -.401), (180, 0, 0), "panel", "#f2f2ef", "none"); b.lathe([(.060, .006), (0, .006)], N3(b, 16, 9, 6), (0, -.85, -.401), (180, 0, 0), "lamp", "#fff4e2", "none")


@P(H, "flight-49", "XL", use="오르는 쪽이 +x. 원점은 첫 디딤 앞 끝, 폭 가운데. 11단(단높이 0.1636, 디딤 0.28)으로 1.80m 오르고 3.08m 나아간다. 폭 1.40", ground=False, far=80)
def flight_49(b, l):
    """49동 중정의 곧은 계단 한 줄: 검은 돌 디딤, 흰 밑판, 앞쪽 다섯 줄 난간"""
    N, r, t, W = 11, 1.80/11, .28, 1.40
    for i in range(N):
        x, z = i*t, i*r; b.box(t+.02, W+.02, .035, (x+t/2-.01, 0, z+r-.035), mat="granite", color=STONE, bevel=.003 if l == 0 else 0, open="+x" if l < 2 else "+x-z"); b.quad((x+.012, W/2, z-(.0 if i else .0)), (x+.012, -W/2, z), (x+.012, -W/2, z+r-.035), (x+.012, W/2, z+r-.035), "plaster", "#dfe1df")
        if l < 2: b.box(.025, W-.06, .0015, (x+.02, 0, z+r), mat="rubber", color="#8b8d8e", open="-z")
    prof = [(0, 0)]+[q for i in range(N) for q in ((i*t, (i+1)*r-.03), ((i+1)*t, (i+1)*r-.03))]; prof = [(.012, 0)]+prof[1:]+[(N*t, 1.80-.28), (.36, -.02)]
    for s in (-1, 1): b.prism(prof, .03, (0, s*(W/2-.015)+.015, 0), (90, 0, 0), mat="plaster", color="#e9ebe9")
    b.quad((.36, W/2, -.02), (N*t, W/2, 1.52), (N*t, -W/2, 1.52), (.36, -W/2, -.02), "plaster", "#d9dbd9"); y = -W/2+.05
    rails(b, [(.10, y, r), (N*t-.10, y, 1.80)], posts=[(.10+(N*t-.20)*k/4, y, r+(1.80-r)*k/4-.02) for k in range(5)])


@P(H, "lamp-half", "XS", use="벽 면에 놓는다(높이 1.9~2.1m)", ground="wall")
def lamp_half(b, l):
    """젖빛 유리 반구 벽등(지름 24cm)"""
    n = N3(b, 18, 10, 6); b.lathe([(.125, 0), (.125, .018), (.118, .022)], n, rot=(90, 0, 0), mat="stainless", color="#c3c8ca", caps="none"); b.lathe([(.118, .018), (.108, .060), (.078, .098), (.040, .116), (0, .121)] if l < 2 else [(.118, .018), (.08, .095), (0, .12)], n, rot=(90, 0, 0), mat="lamp", color="#fff7ea", caps="none", smooth=80)

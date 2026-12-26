"""실내 묶음 indoor-floor: 바닥에 놓는 설비와 안내물, 화분. 원점은 바닥 가운데, 앞은 -Y(게임 +z)."""
from indoor_lib import *
from indoor_desk import bx, BOTH
from indoor_small import face_top
from indoor_atlas import UV
U = UV["indoor-floor"]


# ── 우산 ─────────────────────────
def umbrella(b, l, at, rot, c):
    """접은 긴 우산"""
    with b.at(at, rot):
        n = (8, 6, 4)[l]; b.lathe([(.006, .02), (.026, .10), (.030, .30), (.020, .60), (.010, .68)] if l < 2 else [(.01, .02), (.028, .2), (.012, .68)], n, mat="fabric", color=c, caps="none", smooth=50); b.cyl(.004, .84, mat="chrome", color="#8f9396", n=(6, 4, 3)[l], caps="none")
        p = [(0, 0, .82), (0, 0, .90), (.025, 0, .935), (.055, 0, .915), (.058, 0, .885)]; b.tube(spline(p, (3, 1, 1)[l]) if l < 2 else [p[0], p[2], p[4]], .0095, (7, 5, 3)[l], "wood" if c != "#26282a" else "plastic", "#7a5232" if c != "#26282a" else "#1c1d1f")


@P("indoor-floor", "umb-stand", "S", tint="통 #4a4d50(먹색), #c9cccd(스테인리스), #b98d5f(나무색)", use="문가")
def _(b, l):
    """우산꽂이: 지름 0.26, 높이 0.50 통에 우산 셋"""
    n = (24, 13, 8)[l]; R = .13; b.lathe([(R-.004, 0), (R, .004), (R, .496), (R-.002, .500), (R-.006, .498), (R-.006, .30)] if l < 2 else [(R, 0), (R, .5), (R-.01, .3)], n, mat="panel", color=TINT, caps="bottom"); b.cyl(R-.006, .001, (0, 0, .30), mat="dark", color="#1c1d1f", n=n, caps="top")
    for at, rot, c in (((-.05, .02, .02), (4, -7, 20), "#26282a"), ((.045, .04, .02), (-6, 6, 130), "#2f4a6d"), ((.01, -.05, .02), (9, 3, 250), "#7a3032")): umbrella(b, l, at, rot, c)


@P("indoor-floor", "umb-bag", "S", use="비 오는 날 현관. 문 옆에 하나")
def _(b, l):
    """우산 비닐 거치대: 0.44 x 0.26 x 0.92 스테인리스 함, 긴 것과 짧은 것 구멍 둘, 걸린 비닐"""
    k = .005 if l == 0 else 0; st = "#c2c6c8"; b.box(.44, .26, .86, (0, 0, .06), mat="stainless", color=st, bevel=k); b.box(.40, .22, .062, mat="dark", color="#26282a", open="+z-z")
    for x, w in ((-.10, .10), (.10, .10)):
        b.box(w+.024, .06, .012, (x, -.03, .918), mat="plastic", color="#26282a", bevel=k*.4); face_top(b, x-w/2, -.045, x+w/2, -.015, "#0f1011", .9305, "dark"); b.raw([(x-w/2, -.045, .9305), (x+w/2, -.045, .9305), (x+w/2-.008, -.105, .945), (x-w/2+.008, -.105, .945)], [[0, 3, 2, 1], [0, 1, 2, 3]], "clear", "#e6eef0")
    face(b, -.17, .52, .17, .80, -.1306, "sign", "#ffffff", U["umb"])


# ── 바닥 설비 ─────────────────────────
@P("indoor-floor", "sort-4", "M", use="복도와 식당 출구. 벽에 붙인다(뒷면 z=-0.21)")
def _(b, l):
    """분리수거함 네 칸: 1.44 x 0.42 x 0.98, 칸마다 다른 색 뚜껑과 투입구, 그림 표지(일반, 캔과 병, 플라스틱, 종이)"""
    k = .004 if l == 0 else 0; D = .42; f = -D/2; g = "#d3d5d3"
    b.box(1.44, D, .84, (0, 0, .05), mat="panel", color=g, bevel=k); b.box(1.40, D-.05, .052, mat="dark", color="#2b2d2f", open="+z-z")
    for i, (c, id) in enumerate((("#5f6366", "s-gen"), ("#c9762f", "s-can"), ("#3f78a8", "s-pla"), ("#4f8a5c", "s-pap"))):
        x = -.54+i*.36; b.box(.352, D-.004, .085, (x, 0, .892), mat="plastic", color=c, bevel=k*1.5)
        if l < 2: groove(b, x-.176, .075, x+.176, .872, f-.0005, .003, "#5d6163"); b.box(.020, .010, .16, (x+.145, f-.004, .42), mat="alu", color="#a9adaf", bevel=k*.5, open="+y")
        if i in (0, 3): b.raw([(x+dx, y, .9776) for dx, y in ((-.115, -.075), (.115, -.075), (.115, .045 if i == 0 else -.030), (-.115, .045 if i == 0 else -.030))], [[0, 1, 2, 3]], "dark", "#101112")
        else: n = (22, 12, 7)[l]; b.raw([(x+.070*cos(2*pi*j/n), -.015+.070*sin(2*pi*j/n), .9776) for j in range(n)], [list(range(n))], "dark", "#101112"); l == 0 and b.lathe([(.082, 0), (.080, .005), (.070, .005)], n, (x, -.015, .976), (0, 0, 0), "plastic", shade(c, .8), "none")
        face(b, x-.125, .640, x+.125, .800, f-.0008, "sign", "#ffffff", U[id])


@P("indoor-floor", "water", "M", tint="앞판 #f1f1ee(흰색), #2a2c2f(검정)", use="벽에 붙인다(뒷면 z=-0.22)")
def _(b, l):
    """냉온정수기(세우는 것): 0.28 x 0.44 x 1.12, 물 나오는 안쪽 칸, 단추, 물받이, 컵 걸이"""
    k = .010 if l == 0 else 0; W, D, H = .28, .44, 1.12; f = -D/2; w = "#eceeed"
    for z0, z1 in ((.03, .690), (.954, H)): b.box(W, D-.03, z1-z0, (0, .015, z0), mat="plastic", color=w, bevel=k)
    b.box(W, D-.12, .264, (0, .06, .690), mat="plastic", color=w, open="+z-z"); [b.box(.013, .092, .264, (s*(W/2-.0065), f+.075, .690), mat="plastic", color=w, open="+z-z") for s in (-1, 1)]; b.box(W-.03, D-.08, .032, (0, .01, 0), mat="dark", color="#2b2d2f", open="+z-z")
    b.box(W-.006, .030, .640, (0, f+.016, .045), mat="plastic", color=TINT, bevel=k*.7, open="+y"); b.box(W-.006, .034, .150, (0, f+.014, .955), mat="plastic", color=TINT, bevel=k*.7, open="+y")
    # 물 나오는 칸
    y = f+.117; b.raw([(-.125, f+.030, .690), (.125, f+.030, .690), (.125, f+.030, .952), (-.125, f+.030, .952), (-.115, y, .700), (.115, y, .700), (.115, y, .945), (-.115, y, .945)], [[4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]], "plastic", "#33373a", 20)
    face(b, -.120, .688, .120, .954, f+.0295, "dark", "#26292b") if l == 2 else None
    if l < 2:
        b.box(.215, .100, .012, (0, f+.070, .688), mat="stainless", color="#b9bdbf", bevel=.002 if l == 0 else 0); [b.quad((-.095, f+.030+i*.012, .7004), (.095, f+.030+i*.012, .7004), (.095, f+.035+i*.012, .7004), (-.095, f+.035+i*.012, .7004), "dark", "#2b2d2f") for i in range((7, 3)[l])]
        for x, c in ((-.050, "#b8392f"), (.050, "#2f6fa8")): b.cyl(.011, .040, (x, f+.075, .895), mat="chrome", color=CHROME, n=(12, 7)[l], caps="both"); b.lathe([(.017, 0), (.017, .005), (.014, .008)], (16, 9)[l], (x, f-.0025, 1.030), (90, 0, 0), "plastic", c, "top")
        face(b, -.060, 1.058, .060, 1.078, f-.0034, "glass", "#101418"); [b.box(.004, .003, .003, (-.030+i*.02, f-.0045, 1.066), mat="lamp", color=("#4fc07a", "#4fc07a", "#e8582e")[i]) for i in range((3, 0)[l])]
        b.cyl(.040, .30, (W/2+.045, .02, .62), mat="clear", color="#e6eef0", n=(14, 8)[l], caps="none"); [b.cyl(.0345, .20, (W/2+.045, .02, .625), mat="paper", color="#f3f2ee", n=(12, 7)[l], caps="bottom")]; b.box(.012, .05, .20, (W/2+.004, .02, .68), mat="plastic", color="#c9cccc")


@P("indoor-floor", "ac-stand", "M", use="창가나 구석. 앞이 바람 나오는 쪽")
def _(b, l):
    """세우는 냉난방기: 0.36 x 0.34 x 1.85 흰 기둥꼴, 세로 바람 살, 둥근 받침"""
    n = (6, 3, 1)[l]; c = "#eff0ee"; b.box(.40, .37, .030, mat="plastic", color="#c9cccb", bevel=.008 if l == 0 else 0); body(b, .360, .340, [(.004, .030), (0, .05), (0, 1.80), (.010, 1.835), (.040, 1.850)] if l < 2 else [(0, .03), (0, 1.84)], (.085, .040), n, mat="plastic", color=c)
    f = -.1705; face(b, -.066, .98, .066, 1.62, f, "dark", "#2b2f31")
    if l < 2: [b.raw([(-.066, f-.002, z), (.066, f-.002, z), (.066, f-.010, z+.020), (-.066, f-.010, z+.020)], [[0, 1, 2, 3], [3, 2, 1, 0]], "plastic", "#dfe1df") for z in [.985+i*(.64/(20, 9)[l]) for i in range((20, 9)[l])]]; face(b, -.040, 1.680, .040, 1.735, f-.0004, "glass", "#12171b"); [face(b, x, 1.700, x+.012, 1.716, f-.0008, "lamp", "#bfe3f0") for x in (-.016, .004)]; face(b, -.120, .070, .120, .075, f-.0002, "dark", "#b9bcba"); face(b, -.120, .930, .120, .934, f-.0002, "dark", "#b9bcba")


@P("indoor-floor", "purifier", "S", use="바닥 구석")
def _(b, l):
    """공기청정기: 0.38 x 0.26 x 0.72 흰 몸통, 아래 흡입 구멍판, 윗면 토출 살, 상태등"""
    n = (5, 2, 1)[l]; c = "#eff0ee"; body(b, .380, .260, [(.020, 0), (.010, .012), (0, .025), (0, .69), (.008, .712), (.022, .720)] if l < 2 else [(.01, 0), (0, .02), (0, .72)], .050, n, mat="plastic", color=c); f = -.1304; u = U["perf"]
    if l == 0: [b.quad((-.132+i*.066, f, .10+j*.066), (-.066+i*.066, f, .10+j*.066), (-.066+i*.066, f, .166+j*.066), (-.132+i*.066, f, .166+j*.066), "photo", "#ffffff", u) for i in range(4) for j in range(6)]
    else: face(b, -.132, .10, .132, .496, f, "plastic", "#c4c7c6")
    b.raw([(-.130, -.075, .7204), (.130, -.075, .7204), (.130, .080, .7204), (-.130, .080, .7204)], [[0, 1, 2, 3]], "dark", "#2f3335"); l < 2 and [b.box(.262, .004, .008, (0, -.070+i*(.0165 if l == 0 else .036), .716), mat="plastic", color="#e3e5e3", open="-z") for i in range((10, 5)[l])]; face(b, -.030, .615, .030, .620, f, "lamp", "#4fc07a")


@P("indoor-floor", "copier", "M", use="사무실 벽 쪽(뒷면 z=-0.34)")
def _(b, l):
    """복합기: 0.62 x 0.68 x 1.16, 종이 서랍 셋, 나오는 칸, 원고 넣는 덮개, 화면"""
    k = .008 if l == 0 else 0; w, g, dk = "#e6e7e4", "#c9cbca", "#33373a"; f = -.31
    b.box(.60, .62, .56, (0, 0, .05), mat="plastic", color=w, bevel=k); b.box(.54, .56, .052, mat="dark", color="#26282a", open="+z-z"); b.box(.60, .30, .20, (0, .16, .61), mat="plastic", color=w, bevel=k*.5); b.box(.060, .32, .20, (-.27, -.15, .61), mat="plastic", color=w, bevel=k*.5); b.raw([(-.24, -.30, .612), (.30, -.30, .612), (.30, .01, .640), (-.24, .01, .640)], [[0, 1, 2, 3]], "plastic", dk)
    b.box(.62, .64, .075, (0, 0, .81), mat="plastic", color=g, bevel=k); b.box(.60, .50, .095, (0, .05, .885), mat="plastic", color=w, bevel=k*1.8); b.box(.34, .26, .012, (-.08, .02, .985), (0, -9, 0), "plastic", g, k*.4); l < 2 and b.box(.215, .20, .004, (-.08, .02, .999), (0, -9, 0), "paper", "#f7f6f1")
    with b.at((.10, -.335, .845), (-38, 0, 0)): b.box(.30, .135, .022, (0, 0, 0), mat="plastic", color=dk, bevel=k*.6); b.raw([(-.125, -.045, .0226), (.075, -.045, .0226), (.075, .055, .0226), (-.125, .055, .0226)], [[0, 1, 2, 3]], "sign", "#ffffff", uv=[[(U["ui0"][0], U["ui0"][1]), (U["ui0"][2], U["ui0"][1]), (U["ui0"][2], U["ui0"][3]), (U["ui0"][0], U["ui0"][3])]])
    for i in range(3): z = .060+i*.180; b.box(.592, .012, .172, (0, f-.004, z), mat="plastic", color=w if i else g, bevel=k*.5, open="+y"); l < 2 and b.box(.17, .008, .026, (0, f-.0085, z+.125), mat="plastic", color=dk, open="+y")


@P("indoor-floor", "bin-office", "XS", tint="#4a4d50(먹색), #d8d5cc(미색), #5f7f94(회청)", use="책상 옆, 화장실")
def _(b, l):
    """작은 휴지통: 지름 0.26, 높이 0.30, 접힌 비닐"""
    n = (22, 12, 7)[l]; R = .13; b.lathe([(R*.76, 0), (R*.78, .004), (R, .300)], n, mat="plastic", color=TINT, caps="bottom"); b.lathe([(R*1.012, .262), (R*1.022, .304), (R*.985, .305), (R*.86, .16)] if l < 2 else [(R*1.02, .27), (R*1.02, .304), (R*.86, .16)], n, mat="plastic", color="#e3e5e3", caps="none", smooth=60); b.cyl(R*.86, .001, (0, 0, .16), mat="paper", color="#a9aaa4", n=n, caps="top")


@P("indoor-floor", "sign-stand", "S", tint="기둥 #c9cccd(은색), #26282a(검정)", use="안내할 글은 c.tex 판을 앞에 붙인다: 가운데 y 1.13, 뒤로 24도 누움, 0.40 x 0.28")
def _(b, l):
    """안내 스탠드: 둥근 받침 지름 0.32, 기둥, 비스듬한 A3 틀(흰 종이)"""
    c = TINT; n = (26, 14, 8)[l]; b.lathe([(.160, 0), (.160, .008), (.150, .013), (.022, .019)] if l < 2 else [(.16, 0), (.155, .012)], n, mat="panel", color=c, caps="top"); b.cyl(.016, 1.06, (0, 0, .012), mat="panel", color=c, n=(12, 7, 4)[l], caps="none")
    with b.at((0, -.010, 1.13), (-24, 0, 0)): k = .004 if l == 0 else 0; b.box(.450, .012, .330, (0, .006, -.165), mat="panel", color=c, bevel=k); face(b, -.212, -.150, .212, .150, -.0006, "paper", "#f7f6f1")


@P("indoor-floor", "queue-post", "S", tint="기둥 #c9cccd(스테인리스), #26282a(검정)", use="1.5~2.0 간격. 사이에 queue-belt 를 y 0.89 에")
def _(b, l):
    """줄 가드 기둥: 받침 지름 0.32, 높이 0.95, 띠가 나오는 머리"""
    c = TINT; n = (26, 14, 8)[l]; b.lathe([(.160, 0), (.160, .010), (.120, .024), (.034, .032), (.0315, .045), (.0315, .86)] if l < 2 else [(.16, 0), (.15, .015), (.032, .03), (.032, .86)], n, mat="stainless", color=c, caps="none", smooth=40); b.lathe([(.0345, .855), (.0345, .925), (.030, .940), (.0, .946)] if l < 2 else [(.034, .855), (.03, .94)], n, mat="plastic", color="#1f2123", caps="both" if l == 2 else "none"); l == 0 and [b.box(.014, .010, .052, (.0345*cos(rad(a)), .0345*sin(rad(a)), .864), (0, 0, a-90), "plastic", "#2f3235", .002) for a in (0, 90, 180, 270)]


@P("indoor-floor", "queue-belt", "XS", nominal=(1.8, 1, 1), stretch="x", tint="#23416b(남색), #8f2f2b(빨강), #26282a(검정)", use="기둥 사이 가운데, y 0.89, size [기둥 사이 거리, 1, 1]", ground=False)
def _(b, l):
    """줄 가드 띠: 폭 48mm. 길이가 늘어난다"""
    for s in (-1, 1): b.raw([(.034, s*.0006, -.024), (-.034, s*.0006, -.024), (-.034, s*.0006, .024), (.034, s*.0006, .024)], [[0, 1, 2, 3][::-s]], "fabric", TINT, anchors=[BOTH[0], BOTH[1], BOTH[1], BOTH[0]])
    if l < 2: b.anchor(1, 0, .5); b.box(.012, .008, .054, (-.038, 0, -.027), mat="plastic", color="#1f2123")


@P("indoor-floor", "banner", "S", tint="천 #f3f2ee(흰색), #2f5f8f(파랑), #7a2f35(자주)", use="그림은 c.tex 판(0.58 x 1.70)을 앞 0.012, 가운데 y 1.00, 뒤로 7도 누움")
def _(b, l):
    """세우는 배너(X 배너): 0.60 x 1.80 천, 뒤의 검은 X 뼈대와 다리"""
    with b.at((0, -.02, .10), (-7, 0, 0)):
        for s in (-1, 1): b.raw([(-.30, s*.0005, 0), (.30, s*.0005, 0), (.30, s*.0005, 1.75), (-.30, s*.0005, 1.75)], [[0, 1, 2, 3][::-s]], "fabric", TINT)
        for s in (-1, 1): p = [(s*-.285, .004, .015), (0, .045, .88), (s*.285, .004, 1.735)]; b.tube(spline(p, (5, 2, 1)[l]), .0045, (6, 4, 3)[l], "plastic", "#1f2123")
        b.cyl(.020, .060, (0, .025, .88), (-90, 0, 0), "plastic", "#1f2123", (10, 6, 4)[l]); l < 2 and [b.cyl(.008, .008, (x, .002, z), (90, 0, 0), "chrome", CHROME, (8, 5)[l], caps="top") for x in (-.285, .285) for z in (.015, 1.735)]
    for s in (-1, 1): rod(b, (0, .150, .95), (s*.20, .42, .008), .0055, (6, 4, 3)[l], "plastic", "#1f2123"); rod(b, (0, .150, .95), (s*.25, .035, .008), .0055, (6, 4, 3)[l], "plastic", "#1f2123")


@P("indoor-floor", "panel-sign", "XS", nominal=(.9, 1.4, 1), stretch="xy", tint="판 #2f3a45(먹남색), #e9e9e5(흰색), #b9bdbf(금속)", use="층별 안내판, 방 이름판. 벽 면, 원점은 아래 끝, size [폭, 높이, 1]. 글은 c.tex 판을 앞 0.022 에", ground="wall")
def _(b, l):
    """벽 안내판: 두께 8mm 판이 벽에서 12mm 떠 있고 네 귀에 둥근 고정쇠"""
    A = lambda x, z: (x, z, .5); y0, y1 = -.020, -.012; b.raw([(0, y0, 0)]*4, [[0, 1, 2, 3]], "panel", TINT, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    for V, AN in (([(0, y0, 0), (0, y1, 0), (0, y1, 0), (0, y0, 0)], [A(1, 0), A(1, 0), A(1, 1), A(1, 1)]), ([(0, y1, 0), (0, y0, 0), (0, y0, 0), (0, y1, 0)], [A(0, 0), A(0, 0), A(0, 1), A(0, 1)]), ([(0, y0, 0), (0, y0, 0), (0, y1, 0), (0, y1, 0)], [A(0, 1), A(1, 1), A(1, 1), A(0, 1)]), ([(0, y1, 0), (0, y1, 0), (0, y0, 0), (0, y0, 0)], [A(0, 0), A(1, 0), A(1, 0), A(0, 0)])): b.raw(V, [[0, 1, 2, 3]], "panel", "@#bfbfbf", 20, anchors=AN)
    if l < 2: [(b.anchor(ax, az, .5), b.cyl(.009, .024, (sx*.030, 0, sz*.030), (90, 0, 0), "chrome", CHROME, (12, 7)[l], caps="top")) for ax, sx in ((0, 1), (1, -1)) for az, sz in ((0, 1), (1, -1))]


@P("indoor-floor", "lectern", "S", tint="나무 #cfa77a(밝은 나무), #8a5f3f(짙은 나무)", use="앞(+z)이 청중 쪽")
def _(b, l):
    """강연대: 0.60 x 0.48 x 1.15, 세로 결 나무판, 비스듬한 윗판, 구즈넥 마이크"""
    u = U["wood"]; c, e = TINT, "@#d8d0c2"; W, D = .60, .44; k = .002 if l == 0 else 0; T = .020; veneer(b, -W/2+.02, .05, W/2-.02, 1.102, -D/2+.02, u, c)
    for s in (-1, 1):
        x = s*(W/2-T/2); P_ = [(-D/2, 0), (D/2-.06, 0), (D/2-.06, .05), (D/2-.02, 1.00), (-D/2, 1.12)]; n = 5
        for q in (-1, 1): X = x+q*T/2; b.raw([(X, y, z) for y, z in P_], [list(range(n))[::q]], "photo", c, uv=[[(u[0]+(u[2]-u[0])*(y/D*.9+.5), u[1]+(u[3]-u[1])*z/1.15) for y, z in P_][::q]])
        b.raw([(x-T/2, y, z) for y, z in P_]+[(x+T/2, y, z) for y, z in P_], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "plastic", e, 20)
    a = math.degrees(math.atan2(.12, D-.02)); slab(b, W+.04, .50, .022, (0, 0, 1.070), .006, .002, (2, 1, 0)[l], (-a, 0, 0), color=c, edge=e, edgemat="plastic"); b.box(W-2*T, D-.12, .018, (0, .01, .62), mat="wood", color=c); b.box(W-2*T, .018, .10, (0, -D/2+.04, 0), mat="plastic", color="#4a4038")
    with b.at((0, .245, 1.012)): b.box(W, .010, .022, mat="wood", color=c, bevel=k)
    if l < 2: g = spline([(.20, -.18, 1.135), (.20, -.18, 1.24), (.18, -.10, 1.33), (.14, .0, 1.37)], (4, 2)[l]); b.tube(g, .0042, (6, 4)[l], "panel", "#1c1d1f", caps=False); d = (Vector(g[-1])-Vector(g[-2])).to_track_quat("Z", "Y").to_euler(); b.lathe([(.007, 0), (.0085, .010), (.0085, .040), (.004, .048)], (10, 6)[l], g[-1], [math.degrees(v) for v in d], "rubber", "#1a1b1d", "both"); b.lathe([(.022, 0), (.022, .010), (.010, .016)], (12, 7)[l], (.20, -.18, 1.130), (-a, 0, 0), "panel", "#1c1d1f", "none")


@P("indoor-floor", "board-mobile", "M", nominal=(1.80, 1.20, 1), stretch="xy", tint="판 #f4f5f3(화이트보드), #2f4a3d(녹칠판)", use="size [판 폭 1.2~2.4, 판 높이 0.9~1.2, 1]. 판 아래 끝이 y 0.72. 판 앞뒤가 같다")
def _(b, l):
    """이동식 화이트보드: 알루미늄 테와 받이, 바퀴 다리. 폭과 판 높이가 늘어난다"""
    k = .002 if l == 0 else 0; a = "#b9bdbf"; z0 = .72; A = lambda x, z: (x, z, .5)
    for s in (-1, 1): b.raw([(.055, s*.011, z0+.02), (-.055, s*.011, z0+.02), (-.055, s*.011, z0-.02), (.055, s*.011, z0-.02)], [[0, 1, 2, 3][::-s]], "tile", TINT, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    for az, o in ((0, 0), (1, -.024)): ext(b, [(-.015, z0+o), (.015, z0+o), (.015, z0+o+.024), (-.015, z0+o+.024)], "x", .035, -.035, (0, az, .5), (1, az, .5), "alu", a)
    for ax, s in ((0, 1), (1, -1)):
        x0, x1 = sorted((s*.035, s*.059)); ext(b, [(x0, -.015), (x1, -.015), (x1, .015), (x0, .015)], "z", z0+.024, z0-.024, (ax, 0, .5), (ax, 1, .5), "alu", a, caps=False); x0, x1 = sorted((0, s*.030)); ext(b, [(x0, -.025), (x1, -.025), (x1, .025), (x0, .025)], "z", .085, z0+.05, (ax, 0, .5), (ax, 1, .5), "panel", a, caps="hi")
        b.anchor(ax, 0, .5); x = s*.015; b.box(.034, .60, .034, (x, 0, .068), mat="panel", color=a, bevel=k); [caster(b, (x, y, 0), 30*s+y*200, .030, .015, .006, hood=l == 0) for y in (-.27, .27)]
        if l < 2: b.anchor(ax, .5, .5); b.cyl(.020, .030, (s*.055, 0, z0), (0, -90*s, 0), "plastic", "#26282a", (10, 6)[l])
    ext(b, [(-.068, z0-.004), (-.012, z0-.004), (-.012, z0+.004), (-.066, z0+.004)], "x", .09, -.09, *BOTH, "alu", a); ext(b, [(-.012, .38), (.012, .38), (.012, .42), (-.012, .42)], "x", .02, -.02, *BOTH, "panel", a, caps=False)
    if l == 0: b.anchor(.5, 0, .5); [b.cyl(.0085, .13, (x, -.045, z0+.0125), (0, 90, 0), "plastic", c, 8) for x, c in ((-.30, "#26282a"), (-.14, "#2f4f9a"), (.02, "#b3342c"))]; b.box(.14, .045, .030, (.30, -.040, z0+.004), mat="plastic", color="#3a5a86", bevel=.004)


# ── 화분 ─────────────────────────
def pot(b, l, r, h, c=TINT, taper=.80):
    n = (24, 13, 8)[l]; b.lathe([(r*taper-.004, 0), (r*taper, .006), (r, h-.012), (r, h), (r-.012, h), (r-.016, h-.035)] if l < 2 else [(r*taper, 0), (r, h), (r-.02, h-.03)], n, mat="tile", color=c, caps="none", smooth=40); b.cyl(r-.015, .001, (0, 0, h-.035), mat="soil", color="#4a3a2c", n=n, caps="top")


@P("indoor-floor", "plant-palm", "M", tint="화분 #efece4(흰색), #4a4d50(먹색), #a9805a(토분)", use="로비와 휴게실. 높이 1.9, s 0.7~1.1")
def _(b, l):
    """키 큰 야자(아레카): 흰 화분 지름 0.38, 가는 줄기 여럿, 휘어 늘어지는 깃꼴잎 열여섯"""
    pot(b, l, .19, .36); r = random.Random(11); u = U["frond"]; N = (16, 13, 9)[l]
    for i in range(N):
        a = i*137.5+r.uniform(-12, 12); t = i/N; h0 = .36; L_ = 1.18-.35*t+r.uniform(-.08, .08); lean = 10+44*t**.8; ax, ay = cos(rad(a)), sin(rad(a)); bx_, by = ax*.05*r.random(), ay*.05*r.random()
        stem = .42+.25*(1-t); p0 = Vector((bx_, by, h0-.04)); d = Vector((ax*sin(rad(lean*.35)), ay*sin(rad(lean*.35)), cos(rad(lean*.35)))); p1 = p0+d*stem
        if l < 2: rod(b, p0[:], p1[:], .007-.002*t, (5, 3)[l], "plastic", "#8f9a52", False)
        else: rod(b, p0[:], p1[:], .009, 3, "plastic", "#8f9a52", False)
        k = (5, 3, 2)[l]; pts = [p1]; ang = lean*.35
        for q in range(k): ang += (lean*1.9+18)/k; dv = Vector((ax*sin(rad(ang)), ay*sin(rad(ang)), cos(rad(ang)))); pts.append(pts[-1]+dv*L_*.92/k)
        side = Vector((-ay, ax, 0)); tint = ("#dfe8c9", "#cfdcb4", "#e8edcf", "#bfd0a4")[i % 4]
        for q in range(k):
            for s in (-1, 1):  # 가운데 줄기에서 아래로 접힌 두 장
                w0, w1 = .175, .175; dn = Vector((0, 0, -.055)); A, C = pts[q], pts[q+1]; B0, B1 = A+side*s*w0+dn, C+side*s*w1+dn; v0, v1 = u[1]+(u[3]-u[1])*q/k, u[1]+(u[3]-u[1])*(q+1)/k; um = (u[0]+u[2])/2; ue = u[2] if s > 0 else u[0]
                V = [A[:], B0[:], B1[:], C[:]]; uv = [(um, v0), (ue, v0), (ue, v1), (um, v1)]; f = [0, 1, 2, 3]; b.raw(V, [f, f[::-1]], "photo", tint, 80, uv=[uv, uv[::-1]])


@P("indoor-floor", "plant-fig", "M", tint="plant-palm 과 같다", use="로비와 복도. 높이 1.65, s 0.6~1.1")
def _(b, l):
    """고무나무: 화분 지름 0.36, 갈색 줄기 셋, 크고 윤나는 둥근 잎"""
    pot(b, l, .18, .34); r = random.Random(5); u = U["leaf"]; S = ((0, 0, 1.18, 4, 0), (.04, .02, .92, 13, 130), (-.03, .04, .78, 17, 250))
    for x, y, h, lean, a in S:
        d = Vector((sin(rad(lean))*cos(rad(a)), sin(rad(lean))*sin(rad(a)), cos(rad(lean)))); p0 = Vector((x, y, .30)); rod(b, p0[:], (p0+d*h)[:], .010, (6, 4, 3)[l], "bark", "#6b5238", False); n = int((19, 16, 11)[l]*h/1.18)
        for i in range(n):
            t = .16+.84*(i+.5)/n; q = p0+d*h*t; ang = i*137.5+a; up = 28+38*t+r.uniform(-10, 10); L_ = (.215-.07*t)*r.uniform(.88, 1.1)*(1 if l < 2 else 1.25); w = L_*.50; dv = Vector((cos(rad(ang))*cos(rad(up)), sin(rad(ang))*cos(rad(up)), sin(rad(up)))); sd = Vector((-sin(rad(ang)), cos(rad(ang)), 0)); nn = dv.cross(sd)*-1; c = ("#e4ecd8", "#cfdcc0", "#f0f2df", "#b9cba8")[(i*7+int(a)) % 4]
            k = (2, 1, 1)[l]; P_ = [q+dv*.03, q+dv*(.03+L_*.55)+nn*-.0, q+dv*(.03+L_)-Vector((0, 0, L_*.22))] if k == 2 else [q+dv*.03, q+dv*(.03+L_)-Vector((0, 0, L_*.12))]; m = (u[0]+u[2])/2
            for j in range(k):
                A, C = P_[j], P_[j+1]; v0, v1 = u[1]+(u[3]-u[1])*j/k, u[1]+(u[3]-u[1])*(j+1)/k
                if l == 0:
                    for s in (-1, 1): e = sd*s*w-nn*-.0+Vector((0, 0, w*.16)); V = [A[:], (A+e)[:], (C+e)[:], C[:]]; ue = u[2] if s > 0 else u[0]; uv = [(m, v0), (ue, v0), (ue, v1), (m, v1)]; b.raw(V, [[0, 1, 2, 3], [3, 2, 1, 0]], "photo", c, 80, uv=[uv, uv[::-1]])
                else: V = [(A-sd*w)[:], (A+sd*w)[:], (C+sd*w)[:], (C-sd*w)[:]]; uv = [(u[0], v0), (u[2], v0), (u[2], v1), (u[0], v1)]; b.raw(V, [[0, 1, 2, 3], [3, 2, 1, 0]], "photo", c, 80, uv=[uv, uv[::-1]])


@P("indoor-floor", "plant-snake", "S", tint="plant-palm 과 같다", use="책상 옆, 창턱에는 s 0.4. 높이 0.85")
def _(b, l):
    """산세베리아: 화분 지름 0.26, 곧게 선 칼 모양 잎 열셋, 노란 테"""
    pot(b, l, .13, .24); r = random.Random(3)
    for i in range((13, 11, 8)[l]):
        a = i*137.5; q = .018+.062*math.sqrt(i/13); h = r.uniform(.42, .66)*(1-.25*i/13); lean = 3+q*150*r.uniform(.6, 1.1); w = .030; tw = r.uniform(-40, 40)
        with b.at((q*cos(rad(a)), q*sin(rad(a)), .200), (0, lean, a)):
            with b.at(rot=(0, 0, tw)):
                k = (3, 2, 1)[l]; Z = [h*j/k for j in range(k+1)]; W_ = lambda t: w*(.55+.45*sin(pi*min(1, t*1.25+.12)))*(1-max(0, t-.72)/.28*.92)
                for s, c, e in ((1, "#4f6f46", 1.), (-1, "#4a6841", 1.)):
                    V = [(x*W_(z/h), .007*abs(x)*1.2, z) for z in Z for x in (-1, 0, 1)]; F = [f for j in range(k) for f in ([j*3, j*3+1, j*3+4, j*3+3], [j*3+1, j*3+2, j*3+5, j*3+4])]; b.raw(V, [f[::s] for f in F], "plastic", c, 80)
                if l == 0: [b.raw([(x*W_(z/h)*1.0, .0084, z) for z in Z]+[(x*W_(z/h)*.80, .0067, z) for z in Z], [[j, j+1, k+1+j+1, k+1+j], [j, k+1+j, k+1+j+1, j+1]], "plastic", "#c9c77a", 80) for x in (-1, 1) for j in range(k)]


@P("indoor-floor", "plant-bamboo", "M", tint="네모 화분 #f1f0ec(흰색), #4a4d50(먹색)", use="식당과 라운지 칸막이처럼 줄지어. 높이 1.65, s 0.7~1.1")
def _(b, l):
    """대나무 화분: 0.34 각 화분, 마디 있는 가는 줄기 아홉, 위쪽에 모인 가는 잎"""
    k = .006 if l == 0 else 0; W, H = .34, .40; b.box(W, W, H, mat="tile", color=TINT, bevel=k, open="+z-z"); q = W/2-.018; b.raw([(-q, -q, H-.030), (q, -q, H-.030), (q, q, H-.030), (-q, q, H-.030)], [[0, 1, 2, 3]], "soil", "#4a3a2c")
    o = [(-W/2+k, -W/2+k), (W/2-k, -W/2+k), (W/2-k, W/2-k), (-W/2+k, W/2-k)]; i_ = [(-q, -q), (q, -q), (q, q), (-q, q)]; b.raw([(x, y, H) for x, y in o]+[(x, y, H) for x, y in i_]+[(x, y, H-.030) for x, y in i_], [[j, (j+1) % 4, 4+(j+1) % 4, 4+j] for j in range(4)]+[[4+j, 4+(j+1) % 4, 8+(j+1) % 4, 8+j] for j in range(4)], "tile", TINT, 20)
    r = random.Random(8); u = U["bamboo"]; N = (9, 9, 7)[l]
    for i in range(N):
        a = i*137.5; d = .030+.095*math.sqrt(i/N); x, y = d*cos(rad(a)), d*sin(rad(a)); h = r.uniform(.98, 1.24); lx, ly = r.uniform(-.05, .05)+x*.25, r.uniform(-.05, .05)+y*.25; p = lambda t: (x+lx*t, y+ly*t, H-.05+h*t); c = ("#7f9a4a", "#9aa858", "#6f8f45")[i % 3]
        rod(b, p(0), p(1), .0065, (6, 4, 3)[l], "plastic", c, False)
        if l == 0: [b.lathe([(.0066, -.003), (.0088, 0), (.0066, .003)], 6, p(t), mat="plastic", color="#c2c48a", caps="none") for t in (.12, .27, .42, .57, .72)]
        for j in range((9, 6, 3)[l]):  # 잎 뭉치 카드
            t = .30+.72*(j+r.random()*.6)/(9, 6, 3)[l]; an = r.uniform(0, 360); s = r.uniform(.22, .32)*(1, 1.12, 1.4)[l]; up = r.uniform(-20, 26); P0 = Vector(p(min(1, t))); dv = Vector((cos(rad(an))*cos(rad(up)), sin(rad(an))*cos(rad(up)), sin(rad(up)))); sd = Vector((-sin(rad(an))*.45, cos(rad(an))*.45, .75)).normalized()
            V = [(P0-sd*s*.36)[:], (P0+dv*s-sd*s*.36)[:], (P0+dv*s+sd*s*.36)[:], (P0+sd*s*.36)[:]]; uv = [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]; b.raw(V, [[0, 1, 2, 3], [3, 2, 1, 0]], "photo", ("#e6ecc9", "#d3dfb2", "#f2f3d8")[(i+j) % 3], 80, uv=[uv, uv[::-1]])


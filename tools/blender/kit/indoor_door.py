"""실내 묶음 indoor-door: 문, 창, 구조. 벽 면이 y=0 이고 앞(-Y)이 방 안이다. 문짝 하나는 움직일 수 있게 leaf-* 로도 있다."""
from indoor_lib import *
from indoor_desk import bx, BOTH
from indoor_atlas import UV
U = UV["indoor-door"]


# ── 문 ─────────────────────────
def lever(b, l, x, z, y, s=1, c="#c3c6c8", mat="stainless"):
    """레버 손잡이: 둥근 받침과 굽은 손잡이. s 는 손잡이가 뻗는 쪽"""
    if l == 2: b.box(.12, .02, .018, (x+s*.045, y-.045, z-.009), mat=mat, color=c); return
    b.lathe([(.026, 0), (.026, .006), (.022, .009)], (14, 8)[l], (x, y, z), (90, 0, 0), mat, c, "top"); bent(b, [(x, y, z), (x, y-.050, z), (x+s*.118, y-.050, z)], .0095, mat, c, (8, 5)[l], .014, up=(0, 0, 1))
    if l == 0: b.lathe([(.024, 0), (.024, .005), (.020, .007)], 14, (x, y, z-.085), (90, 0, 0), mat, c, "top"); b.box(.003, .003, .014, (x, y-.0075, z-.092), mat="dark", color="#17181a")


def closer(b, l, x, z, y, s=1, c="#a9adaf"):
    """도어클로저: 몸통과 접힌 팔"""
    b.box(.23, .045, .060, (x, y-.0225, z), mat="panel", color=c, bevel=.006 if l == 0 else 0)
    if l == 0: b.cyl(.014, .016, (x+s*.05, y-.023, z+.060), mat="panel", color=c, n=10); bar(b, (x+s*.05, y-.023, z+.082), (x+s*.27, y-.095, z+.086), .022, .006, "panel", c); bar(b, (x+s*.27, y-.095, z+.092), (x+s*.02, y+.012, z+.096), .020, .006, "panel", c)


def leaf_wood(b, l, w, h, t, x0=0., win=(.15, .90, 1.02), color=TINT, handle=True):
    """나무 문짝: 세로 결 무늬목, 좁고 긴 유리창과 알루미늄 테, 발 보호판, 레버. x0 은 왼끝(경첩). 앞뒤가 같다"""
    uw, wh, z0 = win; z1 = z0+wh; x = lambda u: x0+u; ux = w-.20; a, e = ux-uw/2, ux+uw/2; edge = "@#cfc8bc"
    for s in (-1, 1):
        y = s*t/2
        for q in ((0, 0, w, z0), (0, z1, w, h), (0, z0, a, z1), (e, z0, w, z1)): veneer(b, x(q[0]), q[1], x(q[2]), q[3], y, U["wood"], color, s > 0)
        if l < 2:  # 창 테
            k = .012; o = [(a-k, z0-k), (e+k, z0-k), (e+k, z1+k), (a-k, z1+k)]; i_ = [(a+.004, z0+.004), (e-.004, z0+.004), (e-.004, z1-.004), (a+.004, z1-.004)]
            V = [(x(u), y+s*.004, v) for u, v in o]+[(x(u), y+s*.004, v) for u, v in i_]+[(x(u), y, v) for u, v in o]+[(x(u), y-s*(t/2-.004), v) for u, v in i_]
            R = [[j+c0, (j+1) % 4+c0, (j+1) % 4+c1, j+c1] for c0, c1 in ((0, 4), (8, 0), (4, 12)) for j in range(4)]; b.raw(V, R if s < 0 else [r[::-1] for r in R], "alu", "#b4b8ba", 20)
            b.raw([(x(u), s*(t/2+.0008), v) for u, v in ((.012, .010), (w-.012, .010), (w-.012, .21), (.012, .21))], [[0, 1, 2, 3][::-s]], "stainless", "#bfc3c5")
    for V in ([(0, -t/2, 0), (0, -t/2, h), (0, t/2, h), (0, t/2, 0)], [(w, -t/2, 0), (w, t/2, 0), (w, t/2, h), (w, -t/2, h)], [(0, -t/2, h), (w, -t/2, h), (w, t/2, h), (0, t/2, h)]): b.raw([(x(p[0]), p[1], p[2]) for p in V], [[0, 1, 2, 3]], "plastic", edge)
    b.quad((x(a), 0, z0), (x(e), 0, z0), (x(e), 0, z1), (x(a), 0, z1), "clear", "#dfe8e6")
    if handle:
        lever(b, l, x(w-.065), 1.0, -t/2, -1)
        with b.at((x(w-.065)*2, 0, 0), (0, 0, 180)): lever(b, l, x(w-.065), 1.0, -t/2, 1)


def flush(b, l, n, style):
    """벽 면에 붙이는 닫힌 문: 벽에 구멍을 내지 않아도 되게 모두 벽 앞 30mm 안에 있다. n 은 문짝 수"""
    w, h, fw = .90, 2.10, .045; W = w*n+.004*(n-1); k = .0015 if l == 0 else 0; g = "#8c9094"; y = -.010
    for s in (-1, 1): b.box(fw, .030, h+fw, (s*(W/2+fw/2), -.015, 0), mat="panel", color=g, bevel=k, open="-z+y")
    b.box(W, .030, fw, (0, -.015, h), mat="panel", color=g, bevel=k, open="+y"); b.box(W, .012, h, (0, -.004, 0), mat="dark", color="#1c1e1f", open="+y-z")
    for i in range(n):
        x0 = -W/2+i*(w+.004)+.002; x1 = x0+w-.004; hinge = -1 if i == 0 else 1; lx = x1-.065 if hinge < 0 else x0+.065; ux = (x1-.20) if hinge < 0 else (x0+.20)
        if style == "wood":
            uw, z0, z1 = .15, 1.02, 1.92; a, e = ux-uw/2, ux+uw/2
            for q in ((x0, .006, x1, z0), (x0, z1, x1, h-.003), (x0, z0, a, z1), (e, z0, x1, z1)): veneer(b, q[0], q[1], q[2], q[3], y-.004, U["wood"])
        else:
            uw, z0, z1 = .20, 1.35, 1.80; a, e = ux-uw/2, ux+uw/2
            if style == "plain": face(b, x0, .006, x1, h-.003, y-.004, "panel", TINT)
            else: [face(b, *q, y-.004, "panel", TINT) for q in ((x0, .006, x1, z0), (x0, z1, x1, h-.003), (x0, z0, a, z1), (e, z0, x1, z1))]
        if style != "plain":
            face(b, a, z0, e, z1, y-.001, "glass", "#8fa0a6")
            if l < 2:
                q = .012; o = [(a-q, z0-q), (e+q, z0-q), (e+q, z1+q), (a-q, z1+q)]; i_ = [(a+.003, z0+.003), (e-.003, z0+.003), (e-.003, z1-.003), (a+.003, z1-.003)]; V = [(x, y-.008, z) for x, z in o]+[(x, y-.008, z) for x, z in i_]+[(x, y-.004, z) for x, z in o]+[(x, y-.001, z) for x, z in i_]
                b.raw(V, [[j+c0, (j+1) % 4+c0, (j+1) % 4+c1, j+c1] for c0, c1 in ((0, 4), (8, 0), (4, 12)) for j in range(4)], "alu", "#b4b8ba", 20)
        if l < 2 and style == "wood": face(b, x0+.010, .010, x1-.010, .21, y-.0046, "stainless", "#bfc3c5")
        lever(b, l, lx, 1.0, y-.004, hinge); closer(b, l, ux-(.42 if hinge < 0 else -.42)*(1 if n == 1 else .9), 2.015, y-.004, -hinge)
        if l == 0: [b.cyl(.0075, .10, ((x0-.002 if hinge < 0 else x1+.002), y-.010, z), mat="stainless", color=STEEL, n=8) for z in (.25, 1.05, 1.80)]


@P("indoor-door", "door-wood", "M", tint="문짝 #c49a6c(나무), #d9cfbd(미색), #6f8296(청회색)", use="벽 면에 그대로 붙인다(구멍을 낼 필요 없다. 벽에서 30mm). 드나드는 진짜 문은 frame-door 와 leaf-wood", ground="wall", cast=False)
def _(b, l):
    """닫힌 여닫이 나무문: 0.90 x 2.10 세로 결 문짝, 좁고 긴 유리창, 철제 문틀, 레버 손잡이, 닫힘 장치"""
    flush(b, l, 1, "wood")


@P("indoor-door", "door-steel-in", "M", tint="문짝 #8f9497(회색), #d8d5cc(미색), #5f7f94(청회)", use="door-wood 와 같다. 방화문, 계단실 문", ground="wall", cast=False)
def _(b, l):
    """닫힌 방화문: 0.90 x 2.10 민무늬 철문, 레버 손잡이, 닫힘 장치"""
    flush(b, l, 1, "plain")


@P("indoor-door", "door-steel-2", "M", tint="door-steel-in 과 같다", use="door-wood 와 같다. 폭 1.89", ground="wall", cast=False)
def _(b, l):
    """닫힌 철제 쌍문: 문짝 두 짝, 작은 네모 창"""
    flush(b, l, 2, "win")


@P("indoor-door", "leaf-wood", "S", tint="door-wood 와 같다", use="움직이는 문짝(c.partMesh). 원점은 경첩 쪽 바닥 끝이라 yaw 로 열린다. 문틀은 frame-door", ground=True)
def _(b, l):
    """여닫이 나무문의 문짝만: 0.896 x 2.09, 두께 40mm, 경첩이 왼끝"""
    leaf_wood(b, l, .896, 2.090, .040, 0)


@P("indoor-door", "frame-door", "S", nominal=(.90, 2.10, 1), stretch="xy", tint="문틀 #8c9094(회색), #5a4636(나무색), #d8d5cc(미색)", use="size [문 폭, 문 높이, 1]. 벽 면에서 12mm 나온다. 문짝 두 짝도 폭만 늘리면 된다", ground=True)
def _(b, l):
    """철제 문틀(폭 45mm)과 스테인리스 문턱. 문 크기에 맞춰 늘어난다"""
    fw, d, out = .045, .10, .012; k = .0015 if l == 0 else 0; c = TINT
    pr = lambda x0, x1: [(x0+k, -out), (x1-k, -out), (x1, -out+k), (x1, d), (x0, d), (x0, -out+k)] if k else [(x0, -out), (x1, -out), (x1, d), (x0, d)]
    for ax, s in ((0, 1), (1, -1)):
        p0, p1 = sorted((s*-.002, s*-(fw+.002))); ext(b, pr(p0, p1), "z", 0, fw+.002, (ax, 0, .5), (ax, 1, .5), "panel", c, caps="hi")
        if l < 2: q0, q1 = sorted((s*-.002, s*.012)); ext(b, [(q0, .050), (q1, .050), (q1, d), (q0, d)], "z", 0, 0, (ax, 0, .5), (ax, 1, .5), "panel", shade(c, .9), caps=False)
    ext(b, [(-out, .002), (d, .002), (d, fw+.002), (-out, fw+.002)] if not k else [(-out, .002+k), (-out+k, .002), (d, .002), (d, fw+.002), (-out+k, fw+.002), (-out, fw+.002-k)], "x", -.002, .002, (0, 1, .5), (1, 1, .5), "panel", c, caps=False)
    if l < 2: ext(b, [(.050, -.012), (d, -.012), (d, .002), (.050, .002)], "x", .012, -.012, (0, 1, .5), (1, 1, .5), "panel", shade(c, .9), caps=False)
    ext(b, [(0, 0), (d, 0), (d, .008), (0, .008)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "stainless", "#a9adaf", caps=False)


@P("indoor-door", "leaf-glass", "S", nominal=(.95, 2.2, 1), stretch="xy", use="size [폭 0.80~1.10, 높이 2.1~2.4, 1]. 원점은 바닥 가운데, 유리가 벽 면(z=0). 손잡이는 pull-bar 를 y 1.05 에 따로. 두 짝이면 0.006 띄운다")
def _(b, l):
    """강화 유리문 한 짝: 12mm 유리, 위아래 스테인리스 힌지 물림쇠(플로어 힌지), 옅은 녹색 옆면"""
    T = .006; g0 = .010; A = lambda x, z: (x, z, .5)
    for s in (-1, 1): b.raw([(.003, s*T, g0), (-.003, s*T, g0), (-.003, s*T, -.004), (.003, s*T, -.004)], [[0, 1, 2, 3][::-s]], "clear", "#dfeae7", anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    e = "#7fa79b"
    for ax, s in ((0, 1), (1, -1)): b.raw([(s*.003, -T, g0), (s*.003, -T, -.004), (s*.003, T, -.004), (s*.003, T, g0)], [[0, 1, 2, 3][::s]], "glass", e, anchors=[A(ax, 0), A(ax, 1), A(ax, 1), A(ax, 0)])
    b.raw([(.003, -T, -.004), (-.003, -T, -.004), (-.003, T, -.004), (.003, T, -.004)], [[0, 1, 2, 3]], "glass", e, anchors=[A(0, 1), A(1, 1), A(1, 1), A(0, 1)])
    for az, z0, z1 in ((0, .006, .106), (1, -.106, -.002)):  # 물림쇠 가로대
        P_ = [(-.0155, z0+.002), (-.0135, z0), (.0135, z0), (.0155, z0+.002), (.0155, z1-.002), (.0135, z1), (-.0135, z1), (-.0155, z1-.002)] if l == 0 else [(-.0155, z0), (.0155, z0), (.0155, z1), (-.0155, z1)]
        ext(b, P_, "x", .002, -.002, (0, az, .5), (1, az, .5), "stainless", "#c4c8ca")
    if l == 0: b.anchor(0, 0, .5); b.box(.11, .055, .004, (.060, 0, 0), mat="stainless", color="#b2b6b8", bevel=.001)


@P("indoor-door", "pull-bar", "XS", nominal=(1, .6, 1), stretch="xy", use="유리문이나 방화문에. 원점은 문 면 위 손잡이 아래 끝, size [1, 길이, 1]. 뒤쪽은 yaw 3.14 로 하나 더", ground="wall")
def _(b, l):
    """세로 봉 손잡이: 스테인리스 32mm 관, 문에 닿는 다리 둘"""
    n = (14, 8, 5)[l]; r = .016; y = -.060; c = "#ccd0d2"; V = [(r*cos(2*pi*i/n), y+r*sin(2*pi*i/n), z) for z in (0, 0) for i in range(n)]
    b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]+[list(range(n))[::-1], [n+i for i in range(n)]], "stainless", c, 60, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n)
    for az, s in ((0, 1), (1, -1)): b.anchor(.5, az, .5); b.cyl(.0095, .060, (0, 0, s*.075), (90, 0, 0), "stainless", c, (10, 6, 4)[l], caps="none"); l == 0 and b.cyl(.0145, .004, (0, 0, s*.075), (90, 0, 0), "stainless", c, 12, caps="top")


@P("indoor-door", "leaf-steel", "S", tint="#8f9497(회색), #d8d5cc(미색)", use="움직이는 철문(c.partMesh). 원점은 경첩 쪽 바닥 끝. 문틀은 frame-door", ground=True)
def _(b, l):
    """철제 문짝만: 0.896 x 2.09, 두께 40mm, 레버 손잡이 앞뒤"""
    w, h, t = .896, 2.090, .040; b.box(w, t, h, (w/2, 0, 0), mat="panel", color=TINT, bevel=.0015 if l == 0 else 0); lever(b, l, w-.065, 1.0, -t/2, -1)
    with b.at(((w-.065)*2, 0, 0), (0, 0, 180)): lever(b, l, w-.065, 1.0, -t/2, 1)


# ── 승강기 ─────────────────────────
@P("indoor-door", "elev-frame", "S", nominal=(.90, 2.10, 1), stretch="xy", use="size [문 폭, 문 높이, 1]. 벽에서 20mm 나온 문설주와 위 막이, 문턱 홈. 문짝은 elev-leaf 두 개", ground=True)
def _(b, l):
    """승강기 문틀: 스테인리스 문설주 폭 90mm, 층 표시 창, 알루미늄 문턱"""
    st = "#bfc3c5"; k = .002 if l == 0 else 0; f, d, fw = -.020, .12, .090
    for ax, s in ((0, 1), (1, -1)): x0, x1 = sorted((0, -s*fw)); ext(b, [(x0+k, f), (x1-k, f), (x1, f+k), (x1, d), (x0, d), (x0, f+k)] if k else [(x0, f), (x1, f), (x1, d), (x0, d)], "z", 0, .28, (ax, 0, .5), (ax, 1, .5), "stainless", st, caps="hi")
    ext(b, [(f, 0), (d, 0), (d, .28), (f, .28)], "x", 0, 0, (0, 1, .5), (1, 1, .5), "stainless", st, caps=False); b.anchor(.5, 1, .5); b.box(.26, .006, .095, (0, f-.002, .09), mat="glass", color="#101214", open="+y")
    if l < 2: [b.raw([(x0-.040, f-.0056, z0), (x1-.040, f-.0056, z0), (x1-.040, f-.0056, z1), (x0-.040, f-.0056, z1)], [[0, 1, 2, 3]], "lamp", "#e8582e") for x0, z0, x1, z1 in ((-.003, .114, .003, .166), (-.012, .152, -.003, .158))]  # 층 숫자 1
    l < 2 and b.raw([(.040, f-.0056, .125), (.076, f-.0056, .125), (.058, f-.0056, .160)], [[0, 1, 2]], "lamp", "#e8582e")
    ext(b, [(-.030, 0), (d, 0), (d, .004), (-.030, .004)], "x", 0, 0, *BOTH, "alu", "#a5a9ab", caps=False); l < 2 and [ext(b, [(y, .0044), (y+.012, .0044), (y+.012, .0048), (y, .0048)], "x", 0, 0, *BOTH, "dark", "#26282a", caps=False) for y in (.045, .085)]


@P("indoor-door", "elev-leaf", "XS", nominal=(.45, 2.10, 1), stretch="xy", use="가운데로 닫히는 문은 폭의 반짜리 두 짝. c.partMesh 로 옆으로 밀어 연다. z 는 문틀 면에서 -0.05", ground=True)
def _(b, l):
    """승강기 문짝: 스테인리스 헤어라인, 두께 30mm. 폭과 높이가 늘어난다"""
    A = lambda x, z: (x, z, .5); t = .015
    for s in (-1, 1): b.raw([(.001, s*t, .006), (-.001, s*t, .006), (-.001, s*t, -.002), (.001, s*t, -.002)], [[0, 1, 2, 3][::-s]], "stainless", "#c6cacc", 20, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    for ax, s in ((0, 1), (1, -1)): b.raw([(s*.001, -t, .006), (s*.001, t, .006), (s*.001, t, -.002), (s*.001, -t, -.002)], [[0, 1, 2, 3][::-s]], "stainless", "#9ea3a6", 20, anchors=[A(ax, 0), A(ax, 0), A(ax, 1), A(ax, 1)])


@P("indoor-door", "elev-panel", "XS", use="승강기 옆 벽, 원점은 판 가운데(y 1.05)", ground="wall", cast=False)
def _(b, l):
    """승강기 부름 단추판: 0.09 x 0.26 스테인리스, 위아래 단추와 점자"""
    b.box(.090, .010, .260, (0, -.005, -.130), mat="stainless", color="#c6cacc", bevel=.0015 if l == 0 else 0, open="+y"); f = -.0104; n = (18, 10, 6)[l]
    for z, s in ((.045, 1), (-.045, -1)):
        b.lathe([(.021, 0), (.021, .004), (.018, .006)] if l < 2 else [(.021, 0), (.021, .005)], n, (0, f+.0004, z), (90, 0, 0), "chrome", "#dfe2e3", "top"); l < 2 and b.raw([(-.008, f-.0064, z-s*.005), (.008, f-.0064, z-s*.005), (0, f-.0064, z+s*.008)], [[0, 1, 2][::s]], "lamp", "#e8582e")
        if l == 0: [b.cyl(.0013, .0008, (.030+.004*(i % 2), f, z+.004-.004*(i//2)), (90, 0, 0), "chrome", "#e6e8e9", 5, caps="top") for i in range(4)]
    face(b, -.032, -.118, .032, -.096, f, "plastic", "#2b2d2f") if l < 2 else None


# ── 창 ─────────────────────────
def rail_x(b, y0, y1, z0, z1, m0, m1, az, mat, color, f0=0., f1=1.): return ext(b, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], "x", m0, m1, (f0, az, .5), (f1, az, .5), mat, color, caps=False)
def rail_z(b, x0, x1, y0, y1, z0, z1, f, mat, color): return ext(b, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], "z", z0, z1, (f, 0, .5), (f, 1, .5), mat, color, caps=False)


def winframe(b, l, d, w, mat, c):
    """창틀 네 변. 벽 구멍 안(앞뒤로 d 씩)"""
    k = .002 if l == 0 else 0
    for az, s in ((0, 1), (1, -1)): z0, z1 = sorted((0, s*w)); rail_x(b, -d, d, z0, z1, 0, 0, az, mat, c)
    for ax, s in ((0, 1), (1, -1)): x0, x1 = sorted((0, s*w)); rail_z(b, x0, x1, -d, d, w, -w, ax, mat, c)


@P("indoor-door", "win-slide", "S", nominal=(1.8, 1.4, 1), stretch="xy", tint="틀 #d3d6d7(은색), #f1f1ee(흰색), #5a4a3e(갈색), #2f3235(검정)", use="벽 구멍 가운데에 놓는다. 원점은 창 아래 끝(창턱 높이). size [폭, 높이, 1]. 두 짝마다 하나", ground=False)
def _(b, l):
    """알루미늄 미닫이창 두 짝: 틀 깊이 110mm, 문짝 테 45mm, 겹침대, 손잡이, 맑은 유리"""
    c = TINT; m = "panel"; winframe(b, l, .055, .040, m, c); A = lambda x, z: (x, z, .5)
    for f0, f1, m0, m1, y in ((0, .5, .040, .022, -.018), (.5, 1, -.022, -.040, .018)):
        w = .045; t = .014
        rail_x(b, y-t, y+t, .040, .040+w+.010, m0, m1, 0, m, c, f0, f1); rail_x(b, y-t, y+t, -.040-w, -.040, m0, m1, 1, m, c, f0, f1); rail_z(b, m0, m0+w, y-t, y+t, .040, -.040, f0, m, c); rail_z(b, m1-w, m1, y-t, y+t, .040, -.040, f1, m, c)
        b.raw([(m0+w-.002, y, .092), (m1-w+.002, y, .092), (m1-w+.002, y, -.083), (m0+w-.002, y, -.083)], [[0, 1, 2, 3]], "clear", "#dfe8e6", anchors=[A(f0, 0), A(f1, 0), A(f1, 1), A(f0, 1)])
    if l == 0: b.anchor(.5, .5, .5); b.box(.020, .016, .085, (-.001, -.040, -.04), mat="plastic", color=CHAR, bevel=.004); b.box(.014, .012, .045, (0, -.052, -.005), (20, 0, 0), "plastic", CHAR, .003)
    if l < 2: [rail_x(b, y-.002, y+.002, .040, .046, .04, -.04, 0, "alu", "#8f9396") for y in (-.018, .018)]


@P("indoor-door", "win-fix", "S", nominal=(1.2, 1.8, 1), stretch="xy", tint="win-slide 와 같다", use="고정창, 칸막이 유리벽. 원점은 아래 끝. 옆으로 이어 놓으면 유리 칸막이가 된다", ground=False)
def _(b, l):
    """붙박이 창 한 칸: 틀 45 x 90mm, 유리 누름대, 맑은 유리"""
    c = TINT; winframe(b, l, .045, .045, "panel", c); A = lambda x, z: (x, z, .5)
    if l < 2:
        for az, s in ((0, 1), (1, -1)): z0, z1 = sorted((s*.045, s*.057)); rail_x(b, -.018, .018, z0, z1, .045, -.045, az, "panel", shade(c, .93))
        for ax, s in ((0, 1), (1, -1)): x0, x1 = sorted((s*.045, s*.057)); rail_z(b, x0, x1, -.018, .018, .045, -.045, ax, "panel", shade(c, .93))
    b.raw([(.05, 0, .05), (-.05, 0, .05), (-.05, 0, -.05), (.05, 0, -.05)], [[0, 1, 2, 3]], "clear", "#dfe8e6", anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])


@P("indoor-door", "mullion", "XS", nominal=(1, 3.0, 1), stretch="xy", tint="#c9cdcf(은색), #2f3235(검정), #5a4a3e(갈색)", use="커튼월 세로대. 원점은 바닥 가운데, size [1, 높이, 1]. 가로대는 transom", ground=True)
def _(b, l):
    """커튼월 세로대: 60 x 150mm 알루미늄, 유리 홈과 앞 덮개"""
    k = .003 if l == 0 else 0; P_ = [(-.030+k, -.110), (.030-k, -.110), (.030, -.110+k), (.030, .022), (.008, .022), (.008, .040), (.030, .040), (.030, .055), (-.030, .055), (-.030, .040), (-.008, .040), (-.008, .022), (-.030, .022), (-.030, -.110+k)] if l < 2 else [(-.03, -.11), (.03, -.11), (.03, .055), (-.03, .055)]
    ext(b, P_, "z", 0, 0, (.5, 0, .5), (.5, 1, .5), "panel", TINT, caps=False, smooth=20)


@P("indoor-door", "transom", "XS", nominal=(1.5, 1, 1), stretch="x", tint="mullion 과 같다", use="커튼월 가로대. 원점은 가로대 가운데, size[0] 은 세로대 사이 안목", ground=False)
def _(b, l):
    """커튼월 가로대: 60 x 120mm 알루미늄"""
    P_ = [(-.085, -.030), (.022, -.030), (.022, -.008), (.040, -.008), (.040, -.030), (.055, -.030), (.055, .030), (.040, .030), (.040, .008), (.022, .008), (.022, .030), (-.085, .030)] if l < 2 else [(-.085, -.03), (.055, -.03), (.055, .03), (-.085, .03)]
    ext(b, P_, "x", 0, 0, *BOTH, "panel", TINT, caps=False, smooth=20)


@P("indoor-door", "glass-pane", "XS", nominal=(1.4, 2.4, 1), stretch="xy", use="유리 한 장. 원점은 아래 끝. 커튼월, 유리 칸막이, 난간", ground=False, cast=False)
def _(b, l):
    """12mm 유리 한 장: 옅은 녹색 옆면. 폭과 높이가 늘어난다"""
    A = lambda x, z: (x, z, .5); T = .006
    for s in (-1, 1): b.raw([(0, s*T, 0)]*4, [[0, 1, 2, 3][::-s]], "clear", "#dfeae7", anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    e = "#7fa79b"
    for ax, s in ((0, 1), (1, -1)): b.raw([(0, -T, 0), (0, -T, 0), (0, T, 0), (0, T, 0)], [[0, 1, 2, 3][::s]], "glass", e, anchors=[A(ax, 0), A(ax, 1), A(ax, 1), A(ax, 0)])
    b.raw([(0, -T, 0), (0, -T, 0), (0, T, 0), (0, T, 0)], [[0, 1, 2, 3]], "glass", e, anchors=[A(0, 1), A(1, 1), A(1, 1), A(0, 1)])


# ── 가리개 ─────────────────────────
@P("indoor-door", "blind-roll", "S", nominal=(1.6, 1.4, 1), stretch="xy", tint="천 #eceae3(흰색), #c9c6bb(회베이지), #8d9194(회색)", use="원점은 내려온 천의 아래 끝, size [폭, 내려온 길이, 1]. 창 안쪽 z 0.06", ground=False)
def _(b, l):
    """롤 블라인드: 천, 위 말대와 덮개, 아래 막대, 구슬 줄"""
    A = lambda x, z: (x, z, .5)
    for s in (-1, 1): b.raw([(.020, s*.0006, .020), (-.020, s*.0006, .020), (-.020, s*.0006, -.030), (.020, s*.0006, -.030)], [[0, 1, 2, 3][::-s]], "fabric", TINT, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    ext(b, [(-.006, 0), (.006, 0), (.006, .024), (-.006, .024)], "x", .020, -.020, *BOTH, "plastic", "@#e2e2e2"); n = (12, 7, 4)[l]; ext(b, [(.012+.022*cos(2*pi*i/n), -.026+.022*sin(2*pi*i/n)) for i in range(n)], "x", .016, -.016, (0, 1, .5), (1, 1, .5), "fabric", TINT, smooth=60)
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 1, .5); b.box(.012, .060, .062, (s*.008, .010, -.058), mat="plastic", color="#e6e6e2", bevel=.002 if l == 0 else 0)
    if l < 2: r = .0022; V = [(-.004+r*cos(2*pi*i/4), y+r*sin(2*pi*i/4), z) for y in (-.018,) for z in (0, 0) for i in range(4)]; b.raw(V, [[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)], "plastic", "#e6e6e2", 90, anchors=[(1, .35, .5)]*4+[(1, 1, .5)]*4)


@P("indoor-door", "blind-slat", "S", nominal=(1.6, 1.4, 1), stretch="xy", tint="살 #e3e4e2(흰색), #b9bdbf(은색), #a98a62(나무)", use="원점은 아래 막대 밑, size [폭, 내려온 길이 1.2~1.8, 1]", ground=False, ao=.35)
def _(b, l):
    """가로 블라인드: 25mm 알루미늄 살 마흔, 사다리 줄, 위 상자, 아래 막대"""
    N = (40, 24, 12)[l]; w = .0125*(1, 1.5, 2.6)[l]; A = lambda x, z: (x, z, .5)
    for i in range(N):
        f = (i+.5)/N; V = [(.004, -w*.90, -w*.42), (-.004, -w*.90, -w*.42), (-.004, w*.90, w*.42), (.004, w*.90, w*.42)]; b.raw([(x, y, z+.028*(1-f)-.034*f) for x, y, z in V], [[0, 1, 2, 3], [3, 2, 1, 0]], "panel", TINT, anchors=[A(0, f), A(1, f), A(1, f), A(0, f)])
    ext(b, [(-.013, 0), (.013, 0), (.013, .016), (-.013, .016)], "x", 0, 0, *BOTH, "panel", TINT); ext(b, [(-.020, -.034), (.020, -.034), (.020, 0), (-.020, 0)], "x", 0, 0, (0, 1, .5), (1, 1, .5), "panel", "@#e2e2e2")
    if l < 2: [ext(b, [(o-.0008, y-.0004), (o+.0008, y-.0004), (o+.0008, y+.0004), (o-.0008, y+.0004)], "z", .01, -.03, (ax, 0, .5), (ax, 1, .5), "fabric", "#e6e6e2", caps=False) for ax, o in ((0, .16), (.5, 0), (1, -.16)) for y in (-.0125, .0125)]


@P("indoor-door", "blind-vert", "S", nominal=(1.8, 2.0, 1), stretch="xy", tint="살 #efeee8(흰색), #cfcbbd(베이지)", use="원점은 살 아래 끝, size [폭 1.4~2.4, 길이, 1]", ground=False, ao=.5)
def _(b, l):
    """세로 블라인드: 폭 89mm 천 살 스물, 반쯤 돌린 모양, 위 레일, 아래 추 줄"""
    N = (20, 20, 10)[l]; A = lambda x, z: (x, z, .5); a = rad(32)
    for i in range(N):
        f = (i+.5)/N; r = .0445*(1 if l < 2 else 1.9); p = [(-r*cos(a), -r*sin(a)), (0, .004), (r*cos(a), r*sin(a))] if l == 0 else [(-r*cos(a), -r*sin(a)), (r*cos(a), r*sin(a))]
        for j in range(len(p)-1): b.raw([(p[j][0], p[j][1], 0), (p[j+1][0], p[j+1][1], 0), (p[j+1][0], p[j+1][1], -.03), (p[j][0], p[j][1], -.03)], [[0, 1, 2, 3], [3, 2, 1, 0]], "fabric", TINT, 60, anchors=[A(f, 0), A(f, 0), A(f, 1), A(f, 1)])
    ext(b, [(-.020, -.030), (.020, -.030), (.020, 0), (-.020, 0)], "x", 0, 0, (0, 1, .5), (1, 1, .5), "alu", "#dfe1e1")


# ── 마감과 구조 ─────────────────────────
@P("indoor-door", "skirt", "XS", nominal=(3, 1, 1), stretch="x", tint="#3a3c3e(짙은 회색), #8c7a62(나무), #d9d6cc(미색)", use="벽 밑. 원점은 벽 면 바닥, size [길이, 높이/0.08, 1]", ground="wall", cast=False)
def _(b, l):
    """걸레받이: 높이 80, 두께 10mm, 윗모서리를 눕혔다"""
    ext(b, [(-.010, 0), (0, 0), (0, .080), (-.006, .080), (-.010, .075)] if l < 2 else [(-.010, 0), (0, 0), (0, .08), (-.010, .08)], "x", 0, 0, *BOTH, "plastic", TINT, caps=l == 0, smooth=20)


@P("indoor-door", "crown", "XS", nominal=(3, 1, 1), stretch="x", tint="#f1f0ea(흰색), #b98d5f(나무)", use="벽과 천장이 만나는 곳. 원점은 벽 면의 천장 높이, size [길이, 1, 1]", ground="wall", cast=False)
def _(b, l):
    """천장 몰딩: 60 x 60mm 오목한 단면"""
    P_ = [(0, -.060), (0, 0), (-.060, 0), (-.060, -.006), (-.052, -.010), (-.036, -.018), (-.020, -.034), (-.011, -.050), (-.007, -.060)] if l < 2 else [(0, -.06), (0, 0), (-.06, 0), (-.06, -.006), (-.007, -.06)]; ext(b, P_, "x", 0, 0, *BOTH, "plastic", TINT, caps=l == 0, smooth=35)


@P("indoor-door", "column-wrap", "S", nominal=(.70, 2.8, .70), stretch="xyz", tint="판 #e6e4dc(미색 도장), #c49a6c(나무), #b9bdbf(금속)", use="네모 기둥 감싸개. size [폭, 높이, 깊이]. 원점은 바닥 가운데", ground=True)
def _(b, l):
    """기둥 감싸개: 귀를 눕힌 판 네 장, 허리 높이마다 이음 홈, 걸레받이"""
    k = .004 if l < 2 else 0; o = outline(0, 0, 0, 0, True, True); A = lambda az: [(X, az, Y) for *_, X, Y in o]
    def ring(m, f0, z0, f1, z1, mat, c):
        P_ = []
        for (x, y, X, Y), (sx, sy) in zip(o, ((1, 1), (-1, 1), (-1, -1), (1, -1))):
            q = [(-sx*(m+(k if j else 0)), -sy*(m+(0 if j else k)), X, Y) for j in (0, 1)] if k else [(-sx*m, -sy*m, X, Y)]; P_ += q if (sx*sy > 0) == True and k else q[::-1]
        n = len(P_); b.raw([(x, y, z0) for x, y, *_ in P_]+[(x, y, z1) for x, y, *_ in P_], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], mat, c, 20, anchors=[(X, f0, Y) for *_, X, Y in P_]+[(X, f1, Y) for *_, X, Y in P_])
    ring(.004, 0, 0, 0, .10, "plastic", "#4a4c4e")
    for f0, f1, z0, z1 in ((0, 1/3, .10, -.004), (1/3, 2/3, .004, -.004), (2/3, 1, .004, 0)): ring(0, f0, z0, f1, z1, "plastic", TINT)
    if l < 2: [ring(.006, f, -.004, f, .004, "dark", "#4a4c4e") for f in (1/3, 2/3)]


@P("indoor-door", "handrail", "S", nominal=(2.4, 1, 1), stretch="x", tint="#b98d5f(나무), #c6cacc(스테인리스), #6e4a30(짙은 나무)", use="원점은 벽 면, 손잡이 가운데 높이(0.85). size[0] 1.2 이상. 계단에서는 tilt [0, 각도] 로 기울인다", ground="wall")
def _(b, l):
    """벽 손잡이: 지름 38mm 봉, 벽 받침쇠 셋, 끝은 벽으로 굽는다"""
    n = (12, 7, 4)[l]; r = .019; y = -.065; ext(b, [(y+r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for i in range(n)], "x", .06, -.06, *BOTH, "wood", TINT, caps=False, smooth=60)
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); p = fillets([(s*.06, y, 0), (s*.012, y, 0), (s*.012, -.002, 0)], .045, (4, 2, 0)[l]); b.tube(p, r, n, "wood", TINT, caps=False)
    for f, o in ((0, .30), (.5, 0), (1, -.30)):
        b.anchor(f, 0, .5); b.tube(fillets([(o, 0, -.055), (o, y, -.055), (o, y, -.016)], .025, (3, 1, 0)[l]), .006, (6, 4, 3)[l], "stainless", STEEL, caps=False); l < 2 and b.lathe([(.030, 0), (.030, .004)], (14, 8)[l], (o, 0, -.055), (90, 0, 0), "stainless", STEEL, "top")


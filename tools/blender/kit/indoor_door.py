"""실내 묶음 indoor-door: 문, 창, 구조. 벽 면이 y=0 이고 앞(-Y)이 방 안이다. 문짝 하나는 움직일 수 있게 leaf-* 로도 있다."""
from indoor_lib import *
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


@P("indoor-door", "door-wood", "M", tint="문짝 #c49a6c(나무), #d9cfbd(미색), #6f8296(청회색)", use="벽 면에 놓는다(문틀이 벽에서 12mm 나온다). 폭 1.00, 높이 2.15. 열리는 문은 frame-door 와 leaf-wood 로 따로", ground=True)
def _(b, l):
    """여닫이 나무문: 0.90 x 2.10 문짝, 좁고 긴 유리창, 철제 문틀, 레버 손잡이, 닫힘 장치"""
    frame_door(b, l, .90, 2.10)
    with b.at((0, .022, .006)): leaf_wood(b, l, .896, 2.090, .040, -.448)
    closer(b, l, -.28, 2.015, .002, 1)
    if l == 0: [b.cyl(.0075, .10, (-.449, .000, z), mat="stainless", color=STEEL, n=8) for z in (.25, 1.05, 1.80)]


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


def frame_door(b, l, w, h, fw=.045, d=.10, out=.012, color="#8c9094"):
    """철제 문틀: 벽 속으로 d, 앞으로 out"""
    c = color
    for s in (-1, 1): b.box(fw, d+out, h+fw, (s*(w/2+fw/2+.002), (d-out)/2, 0), mat="panel", color=c, bevel=.0015 if l == 0 else 0, open="-z")
    b.box(w+.004, d+out, fw, (0, (d-out)/2, h+.002), mat="panel", color=c, bevel=.0015 if l == 0 else 0)
    if l < 2:  # 문 받침 턱
        for s in (-1, 1): b.box(.014, d-.050, h, (s*(w/2-.005), .050+(d-.050)/2, 0), mat="panel", color=shade(c, .9), open="-z")
        b.box(w-.02, d-.050, .014, (0, .050+(d-.050)/2, h-.012), mat="panel", color=shade(c, .9))
    b.box(w, d, .008, (0, d/2, 0), mat="stainless", color="#a9adaf", open="-z")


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

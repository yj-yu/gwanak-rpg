"""실내 묶음 indoor-desk: 책상과 탁자. 쓰는 사람은 앞(-Y)에 앉아 뒤(+Y)를 본다. 상판 높이 0.72~0.74m. 가로로 늘어나는 것은 다리가 양 끝에 붙어 있다."""
from indoor_lib import *
FRAME = "#a9adb0"


def tleg(b, l, ax, x, d, top, color=FRAME, col=(.030, .060), foot_=(.045, .026), y=0., arm=None, mat="panel"):
    """옆 다리 한 짝: 바닥대, 납작한 기둥, 상판 받침대. x 는 끝에서 잰 자리"""
    b.anchor(ax, 0, .5); w, t = foot_; q = .004 if l == 0 else 0; dk = CHAR
    if l < 2: b.sweep(rrect(w, t, .009, 2 if l == 0 else 1), [(x, y-d/2+.012, .012+t/2), (x, y+d/2-.012, .012+t/2)], mat=mat, color=color, smooth=60)
    else: b.box(w, d, t, (x, y, .012), mat=mat, color=color)
    if l < 2:
        for s in (-1, 1): b.box(w+.004, .020, t+.004, (x, y+s*(d/2-.010), .010), mat="plastic", color=dk, bevel=q); b.cyl(.016, .012, (x, y+s*(d/2-.040), 0), mat="rubber", color=BLACK, n=(8, 5)[l], caps="bottom")
    b.sweep(rrect(col[0], col[1], min(col)*.42, 2 if l == 0 else 1) if l < 2 else [(-col[0]/2, -col[1]/2), (col[0]/2, -col[1]/2), (col[0]/2, col[1]/2), (-col[0]/2, col[1]/2)], [(x, y, .012+t), (x, y, top-.020)], mat=mat, color=color, up=(0, 1, 0), caps=False, smooth=60)
    a = arm or d*.82; b.box(.036, a, .020, (x, y, top-.020), mat=mat, color=color, bevel=q*.5, open="+z")
    if l == 0: [dome(b, (x, y+s*a*.42, top-.020), "-z") for s in (-1, 1)]


@P("indoor-desk", "desk-class", "M", nominal=(1.2, .2, 1), stretch="x", tint="상판 #d9c4a0(메이플), #d9d8d3(밝은 회색), #b98d5f(너도밤나무)", use="2인용 1.2m, 3인용 1.8m. 의자는 상판 가운데에서 앞으로 0.45")
def _(b, l):
    """강의실 책상: 깊이 0.50, 높이 0.72, 22mm 상판과 둘레 띠, 철제 T 다리, 앞가림판, 상판 밑 책 선반"""
    H, D = .722, .50; top = H-.022
    slab(b, 0, D, .022, (0, 0, top), .014, .0014, 3 if l == 0 else 2, color=TINT, edge="@#cfcbc4", edgemat="plastic", under="#b9b6ae", stx=True)
    for ax, s in ((0, 1), (1, -1)):
        tleg(b, l, ax, s*.075, .46, top)
        if l == 0: bent(b, [(s*.028, -.10, top-.045), (s*.028, -.10, top-.075), (s*.028, -.125, top-.075), (s*.028, -.125, top-.055)], .0035, "chrome", CHROME, 5, .010, 2)  # 가방 걸이
    # 앞가림판: 위아래를 접은 얇은 철판
    y = .165; z0, z1 = .355, .675
    if l < 2:
        P_ = [(y, z0), (y+.012, z0), (y+.012, z0+.001), (y+.001, z0+.001), (y+.001, z1-.001), (y+.012, z1-.001), (y+.012, z1), (y, z1)] if l == 0 else [(y, z0), (y+.002, z0), (y+.002, z1), (y, z1)]
        ext(b, P_, "x", .092, -.092, (0, 0, .5), (1, 0, .5), "panel", FRAME)
        # 책 선반: 턱을 접은 철판과 앞 막대
        S = [(-.120, .575), (.155, .575), (.155, .612), (.1535, .612), (.1535, .5765), (-.1185, .5765), (-.1185, .590), (-.120, .590)] if l == 0 else [(-.120, .574), (.155, .574), (.155, .577), (-.120, .577)]
        ext(b, S, "x", .092, -.092, (0, 0, .5), (1, 0, .5), "panel", shade(FRAME, .92))
    else: ext(b, [(y, z0), (y+.004, z0), (y+.004, z1), (y, z1)], "x", .09, -.09, (0, 0, .5), (1, 0, .5), "panel", FRAME); ext(b, [(-.12, .57), (.155, .57), (.155, .58), (-.12, .58)], "x", .09, -.09, (0, 0, .5), (1, 0, .5), "panel", shade(FRAME, .9))


@P("indoor-desk", "table-lib", "M", nominal=(1.8, .74, 1.2), stretch="xyz", tint="상판 #c39a68(참나무), #d8b98f(메이플), #8a5f3f(짙은 나무)", use="size [길이, 0.735, 폭]. 4인 1.2 x 1.2, 6인 1.8 x 1.2, 8인 2.4 x 1.2. 가운데에 lib-screen, lib-lamp 를 얹는다")
def _(b, l):
    """도서관 열람 책상: 높이 0.735, 30mm 상판과 원목 띠, 60mm 각관 다리 넷, 상판 밑 테두리 보"""
    b.anchor(.5, 1, .5); T = .030; slab(b, 0, 0, T, (0, 0, -T), .018, .002, 3 if l == 0 else 2, color=TINT, edge="@#d8cdbb", edgemat="plastic", under="#a99f90", stx=True, sty=True); c = "#4a4e52"
    for ax, sx in ((0, 1), (1, -1)):
        for ay, sy in ((0, 1), (1, -1)):
            x, y = sx*.075, sy*.075; w = .058; q = .005 if l == 0 else 0
            pr = [(-w/2+q, -w/2), (w/2-q, -w/2), (w/2, -w/2+q), (w/2, w/2-q), (w/2-q, w/2), (-w/2+q, w/2), (-w/2, w/2-q), (-w/2, -w/2+q)] if q else [(-w/2, -w/2), (w/2, -w/2), (w/2, w/2), (-w/2, w/2)]
            ext(b, [(x+u, y+v) for u, v in pr], "z", .014, -T, (ax, 0, ay), (ax, 1, ay), "panel", c, caps="lo" if l < 2 else False)
            if l < 2: b.anchor(ax, 0, ay); b.cyl(.020, .014, (x, y, 0), mat="rubber", color=BLACK, n=(10, 6)[l], caps="none")
    for ay, sy in ((0, 1), (1, -1)): ext(b, [(sy*.075-.014, -T-.055), (sy*.075+.014, -T-.055), (sy*.075+.014, -T), (sy*.075-.014, -T)], "x", .10, -.10, (0, 1, ay), (1, 1, ay), "panel", c, caps=False)
    for ax, sx in ((0, 1), (1, -1)): ext(b, [(-T-.055, sx*.075-.014), (-T-.055, sx*.075+.014), (-T, sx*.075+.014), (-T, sx*.075-.014)], "y", .10, -.10, (ax, 1, 0), (ax, 1, 1), "panel", c, caps=False)


@P("indoor-desk", "table-dine", "M", nominal=(1.8, .72, .75), stretch="xyz", tint="상판 #ece9e1(흰색), #d3b183(밝은 나무), #c8cac6(회색)", use="size [길이, 0.72, 폭]. 4인 1.2 x 0.75, 6인 1.8 x 0.75, 8인 2.4 x 0.75")
def _(b, l):
    """식당 식탁: 28mm 상판과 너도밤나무 띠, 크롬 기둥과 일자 발"""
    b.anchor(.5, 1, .5); T = .028; slab(b, 0, 0, T, (0, 0, -T), .030, .003, 4 if l == 0 else 2, mat="plastic", color=TINT, edge="#b88f62", edgemat="plastic", under="#8f8a80", stx=True, sty=True); c = "#c3c7c9"
    for ax, sx in ((0, 1), (1, -1)):
        x = sx*.34; ends = ((ax, 0, 0), (ax, 0, 1))
        # 일자 발: 가운데가 조금 솟은 납작한 관. 폭을 따라 늘어난다
        P_ = [(x+u, .030+v) for u, v in (rrect(.060, .032, .011, 2 if l == 0 else 1) if l < 2 else [(-.03, -.016), (.03, -.016), (.03, .016), (-.03, .016)])]
        ext(b, [(z, u) for u, z in P_], "y", .055, -.055, *ends, "panel", CHAR)
        for ay, sy in ((0, 1), (1, -1)):
            b.anchor(ax, 0, ay)
            if l < 2: b.box(.066, .030, .038, (x, sy*.062, .010), mat="plastic", color=BLACK, bevel=.004 if l == 0 else 0); b.cyl(.015, .011, (x, sy*.075, 0), mat="rubber", color=BLACK, n=(8, 5)[l], caps="none")
        n = (14, 8, 5)[l]; r = .030; V = [(x+r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for z in (.044, -T-.004) for i in range(n)]
        b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "chrome", c, 60, anchors=[(ax, 0, .5)]*n+[(ax, 1, .5)]*n)
        ext(b, [(-T-.024, x-.022), (-T-.024, x+.022), (-T, x+.022), (-T, x-.022)], "y", .11, -.11, (ax, 1, 0), (ax, 1, 1), "panel", CHAR)
        if l == 0: b.anchor(ax, 0, .5); b.lathe([(.040, .044), (.040, .050), (.032, .056)], 14, (x, 0, 0), mat="chrome", color=c, caps="none"); b.anchor(ax, 1, .5); b.lathe([(.032, -T-.034), (.046, -T-.026), (.046, -T-.022)], 14, (x, 0, 0), mat="panel", color=CHAR, caps="none")

"""실내 묶음 indoor-desk: 책상과 탁자(소파는 indoor_seat.py). 쓰는 사람은 앞(-Y)에 앉아 뒤(+Y)를 본다. 상판 높이 0.72~0.74m. 가로로 늘어나는 것은 다리가 양 끝에 붙어 있다."""
from indoor_lib import *
from indoor_atlas import UV
U = UV["indoor-desk"]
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


BOTH = ((0, 0, .5), (1, 0, .5))
def bx(b, y0, z0, y1, z1, x0=0., x1=0., f0=0., f1=1., mat="panel", color=FRAME, caps=True, bev=0.):
    """f0 자리에서 x0, f1 자리에서 x1 떨어진 데까지 뻗는 네모 막대(또는 판). (y0,z0)-(y1,z1) 은 단면"""
    q = min(bev, abs(y1-y0)*.4, abs(z1-z0)*.4) if b.lod == 0 else 0
    P_ = [(y0+q, z0), (y1-q, z0), (y1, z0+q), (y1, z1-q), (y1-q, z1), (y0+q, z1), (y0, z1-q), (y0, z0+q)] if q else [(y0, z0), (y1, z0), (y1, z1), (y0, z1)]
    return ext(b, P_, "x", x0, x1, (f0, 0, .5), (f1, 0, .5), mat, color, caps)


@P("indoor-desk", "desk-flip", "M", nominal=(1.5, .73, .60), stretch="xyz", tint="상판 #f0efeb(흰색), #d9c4a0(메이플)", use="size [폭, 0.73, 깊이 0.45~0.70]. 평면 강의실 2인 1.5 x 0.6, 3인 1.8. 줄 간격 1.35. 의자 chair-class")
def _(b, l):
    """접이식 연수 책상: 높이 0.73, 24mm 라미네이트 상판, 상아색 앞가림판, 회색 각관 다리와 잠금 바퀴, 접는 경첩. 폭과 깊이가 늘어난다"""
    H, T = .730, .024; top = H-T; c = "#8f9497"; k = .003 if l == 0 else 0; b.anchor(.5, 0, .5)
    slab(b, 0, 0, T, (0, 0, top), .020, .0016, (3, 2, 0)[l], mat="plastic", color=TINT, edge="#6f7376", edgemat="plastic", under="#c9c7c0", stx=True, sty=True)
    for ax, s in ((0, 1), (1, -1)):
        x = s*.145; yb = .045; ext(b, [(.063, x-.015), (.063, x+.015), (.103, x+.015), (.103, x-.015)], "y", .045, -.045, (ax, 0, 0), (ax, 0, 1), "panel", c); b.anchor(ax, 0, .5); bar(b, (x, yb, .083), (x, yb, top-.055), .055, .035, "panel", c, up=(1, 0, 0), caps=False, bev=k)
        for ay, q in ((0, 1), (1, -1)):
            b.anchor(ax, 0, ay); y = q*.055
            if l == 0: b.cyl(.010, .014, (x, y, .052), mat="chrome", color="#9a9ea1", n=8, caps="none"); b.box(.016, .030, .006, (x, y-q*.030, .058), (0, 0, 0), "plastic", "#b3423a", .002)
            caster(b, (x, y, 0), 10+s*20+ax*90+ay*60, .025, .018, .006)
        b.anchor(ax, 0, .5)
        if l < 2:  # 경첩 뭉치와 손잡이
            b.box(.052, .150, .030, (x, yb, top-.034), mat="plastic", color=BLACK, bevel=k); b.box(.040, .060, .040, (x, yb, top-.070), mat="plastic", color=BLACK, bevel=k); b.box(.014, .070, .008, (x+s*.030, yb-.045, top-.050), (12, 0, 0), "plastic", "#b3423a", .002 if l == 0 else 0)
        else: b.box(.05, .15, .05, (x, yb, top-.052), mat="plastic", color=BLACK, open="+z")
    bx(b, yb-.012, .600, yb+.012, .640, .145, -.145, color=c, caps=False, bev=k)
    # 앞가림판: 뒤쪽 끝에서 6cm 안. 상아색 판과 매다는 쇠
    q = .0012 if l == 0 else 0; y0, y1 = -.068, -.056; P_ = [(y0+q, .385), (y1-q, .385), (y1, .385+q), (y1, .675-q), (y1-q, .675), (y0+q, .675), (y0, .675-q), (y0, .385+q)] if q else [(y0, .385), (y1, .385), (y1, .675), (y0, .675)]
    ext(b, P_, "x", .150, -.150, (0, 0, 1), (1, 0, 1), "plastic", "#e6e1d3")
    if l < 2:
        for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, 1); b.box(.030, .003, .110, (s*.26, -.070, top-.110), mat="panel", color=c); b.box(.030, .050, .003, (s*.26, -.094, top-.003), mat="panel", color=c)


@P("indoor-desk", "desk-row", "S", nominal=(1.65, .2, 1), stretch="x", tint="상판과 앞가림 #d2b084(단풍나무), #c08a52(주황빛 갈색), #2b2d2f(검정)", use="계단식 강의실. 좌석 0.55 마다 row-seat 한 개(의자는 상판 가운데에서 앞으로 0.42). 휘어진 줄은 1.1~1.65 토막을 조금씩 돌려 잇는다")
def _(b, l):
    """계단식 강의실 고정 긴 책상: 깊이 0.38, 높이 0.73, 20mm 상판, 앞가림판, 책 선반, 바닥에 박은 쇠다리"""
    D, H, T = .38, .730, .020; top = H-T; g = "#54585b"; k = .003 if l == 0 else 0
    slab(b, 0, D, T, (0, 0, top), .003, .0016, 1, color=TINT, edge="@#c8bca8", edgemat="plastic", under="@#b8ae9e", stx=True)
    bx(b, .150, .235, .162, top, .0015, -.0015, mat="wood", color=TINT); bx(b, -.090, .560, .150, .572, .012, -.012, mat="wood", color="@#d0c6b8", caps=l < 2)
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.030
        b.box(.090, .300, .008, (x+s*.018, .010, 0), mat="panel", color=g, bevel=k*.5, open="-z"); b.prism([(-.045, .008), (.055, .008), (.055, .560), (.150, top-.010), (.150, top), (-.150, top), (-.150, top-.012), (-.045, .600)], .005, (x-.0025, .02, 0), (90, 0, 90), "panel", g); b.box(.030, .060, top-.012, (x, .025, .006), mat="panel", color=g, bevel=k, open="-z+z")
        if l == 0: [dome(b, (x+s*.040, y, .008), "+z", .008, .006) for y in (-.11, .13)]


@P("indoor-desk", "lib-screen", "XS", nominal=(1.76, .2, 1), stretch="x", tint="#c98a4e(주황빛 나무), #d8b98f(메이플), #dfe3e2(흰 유리 느낌)", use="table-lib 상판 위(y=0.735) 가운데 줄. size[0] 은 책상 길이보다 0.04 짧게", ground=False)
def _(b, l):
    """열람 책상 가운데 칸막이: 높이 0.40, 두께 18mm 나무판, 아래 알루미늄 받침"""
    k = .002 if l == 0 else 0; bx(b, -.009, .012, .009, .400, 0, 0, mat="wood", color=TINT, bev=k); bx(b, -.0095, .396, .0095, .4015, 0, 0, mat="plastic", color="@#d6cbbb") if l < 2 else None
    bx(b, -.014, 0, .014, .030, .02, -.02, mat="alu", color=ALU, bev=k)


@P("indoor-desk", "lib-outlet", "XS", use="table-lib 나 회의 탁자 상판에. 앞뒤 두 구", ground=False, cast=False)
def _(b, l):
    """상판에 얹은 콘센트 함: 0.26 x 0.075 x 0.055, 앞뒤로 두 구씩"""
    k = .004 if l == 0 else 0; b.box(.260, .075, .055, mat="alu", color="#aeb2b4", bevel=k, open="-z")
    for s in (-1, 1):
        with b.at((0, 0, 0), (0, 0, 0 if s < 0 else 180)): b.quad((-.045, -.0378, .008), (.045, -.0378, .008), (.045, -.0378, .048), (-.045, -.0378, .048), "sign", "#ffffff", U["plug2"])


@P("indoor-desk", "lib-lamp", "S", nominal=(1.6, .2, 1), stretch="x", tint="기둥과 갓 #2a2c2e(검정), #c9cccd(은색)", use="상판 위 가운데. 등은 c.lamp 로 같은 길이(높이 0.42)", ground=False)
def _(b, l):
    """열람 책상 독서등: 가는 기둥 둘 위에 길게 뻗은 LED 막대"""
    c = TINT; n = (8, 6, 4)[l]
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.10; b.cyl(.0065, .430, (x, 0, 0), mat="panel", color=c, n=n, caps="none"); l < 2 and b.lathe([(.032, 0), (.032, .005), (.012, .009)], (14, 8)[l], (x, 0, 0), mat="panel", color=c, caps="none")
    bx(b, -.024, .428, .024, .440, 0, 0, mat="panel", color=c, bev=.003); ext(b, [(-.020, .4272), (.020, .4272)][::-1]+[(0, .4274)], "x", .006, -.006, *BOTH, "lamp", "#fffaf0", caps=False)


@P("indoor-desk", "carrel", "M", tint="나무 #cfa77a(너도밤나무), #b98d5f(참나무), #e2ddd0(미색)", use="1인 열람석. 옆으로 0.878 간격이면 옆판을 나눠 가진다. 의자는 앞으로 0.35")
def _(b, l):
    """1인 칸막이 열람석: 폭 0.90, 깊이 0.62, 높이 1.22, 22mm 옆판과 앞판, 선반 밑 LED, 콘센트"""
    W, D, H, T = .90, .62, 1.22, .022; u = U["wood"]; e = "@#d8d0c2"
    for s in (-1, 1):  # 옆판: 앞 위를 비스듬히 깎았다
        P_ = [(-D/2, 0), (D/2, 0), (D/2, H), (-D/2+.20, H), (-D/2, .94)]; x = s*(W/2-T/2); n = len(P_)
        for q in (-1, 1): X = x+q*T/2; b.raw([(X, y, z) for y, z in P_], [list(range(n))[::q]], "photo", TINT, uv=[[(u[0]+(u[2]-u[0])*(y/D+.5), u[1]+(u[3]-u[1])*z/H) for y, z in P_][::q]])
        b.raw([(x-T/2, y, z) for y, z in P_]+[(x+T/2, y, z) for y, z in P_], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "plastic", e, 20)
    w = W-2*T; y0 = D/2-.018; veneer(b, -w/2, .30, w/2, H-.03, y0, u); veneer(b, -w/2, .30, w/2, H-.03, D/2, u, back=True); b.box(w, .018, .002, (0, D/2-.009, H-.031), mat="plastic", color=e); l < 2 and b.box(w, .018, .002, (0, D/2-.009, .299), mat="plastic", color=e)
    slab(b, w-.001, D-.030, .024, (0, -.006, .706), 0, .0015, 1, color=TINT, edge=e, edgemat="plastic", under="@#b8ae9e")
    slab(b, w-.001, .240, .018, (0, y0-.121, 1.045), 0, .0012, 1, color=TINT, edge=e, edgemat="plastic")
    b.box(.56, .030, .016, (0, y0-.100, 1.028), mat="alu", color="#d5d8d9", bevel=.002 if l == 0 else 0); b.quad((-.27, y0-.088, 1.0276), (.27, y0-.088, 1.0276), (.27, y0-.112, 1.0276), (-.27, y0-.112, 1.0276), "lamp", "#fff8ec")
    b.quad((.20, y0-.002, .80), (.32, y0-.002, .80), (.32, y0-.002, .88), (.20, y0-.002, .88), "sign", "#ffffff", U["plug2"])
    if l < 2:
        for s in (-1, 1): [b.cyl(.016, .008, (s*(W/2-T/2), y, -.0005), mat="rubber", color=BLACK, n=6, caps="none") for y in (-.27, .27)]; b.cyl(.020, .004, (-.30, y0-.05, .7300), mat="plastic", color=CHAR, n=(12, 7)[l], caps="top")


@P("indoor-desk", "table-cafe", "S", tint="상판 #ece9e1(흰색), #c79c69(나무), #2e3033(검정)", use="지름 0.80. size [s,1,s] 로 0.60~1.10 까지. 높은 탁자는 size [.75,1.45,.75]")
def _(b, l):
    """원형 탁자: 지름 0.80, 높이 0.73, 크롬 외기둥과 둥근 받침판"""
    n = (32, 16, 10)[l]; R, H, T = .40, .730, .025; b.lathe([(R-.004, H-T), (R, H-T+.003), (R, H-.004)] if l == 0 else [(R, H-T), (R, H-.001)], n, mat="plastic", color="@#cdc6ba", caps="bottom", smooth=50); b.lathe([(R, H-.004), (R-.004, H)] if l == 0 else [(R, H-.001), (R-.003, H)], n, mat="wood", color=TINT, caps="top", smooth=50)
    c = "#c9cccd"; m = (16, 9, 6)[l]; b.lathe([(.032, .02), (.032, H-T-.012)], m, mat="chrome", color=c, caps="none"); b.lathe([(.225, 0), (.226, .007), (.205, .014), (.060, .026), (.036, .040)] if l == 0 else [(.225, 0), (.222, .010), (.036, .032)], (28, 14, 8)[l], mat="chrome", color=c, caps="none")
    if l < 2: [b.box(.40, .036, .010, (0, 0, H-T-.010), (0, 0, a), "panel", CHAR) for a in (45, 135)]


@P("indoor-desk", "table-meet", "M", nominal=(2.4, .73, 1.2), stretch="xyz", tint="상판 #d8c19c(메이플), #ecebe7(흰색), #7a5a40(호두나무)", use="size [길이, 0.73, 폭]. 3m 가 넘으면 두 개를 이어 놓는다")
def _(b, l):
    """회의 탁자: 28mm 상판, 가운데 배선 덮개, 60 x 30 각관 네모 다리"""
    T = .028; b.anchor(.5, 1, .5); slab(b, 0, 0, T, (0, 0, -T), .012, .002, (2, 1, 0)[l], color=TINT, edge="@#cdbfa9", edgemat="plastic", under="#b9b2a4", stx=True, sty=True); c = "#5d6265"; k = .003 if l == 0 else 0
    for ax, s in ((0, 1), (1, -1)):
        for ay, q in ((0, 1), (1, -1)):
            x, y = s*.10, q*.09; w, d = .030, .060; pr = [(x-w/2+k, y-d/2), (x+w/2-k, y-d/2), (x+w/2, y-d/2+k), (x+w/2, y+d/2-k), (x+w/2-k, y+d/2), (x-w/2+k, y+d/2), (x-w/2, y+d/2-k), (x-w/2, y-d/2+k)] if k else [(x-w/2, y-d/2), (x+w/2, y-d/2), (x+w/2, y+d/2), (x-w/2, y+d/2)]
            ext(b, pr, "z", .010, -T, (ax, 0, ay), (ax, 1, ay), "panel", c, caps=False); l < 2 and (b.anchor(ax, 0, ay), b.box(.034, .064, .012, (x, y, 0), mat="plastic", color=BLACK))
        for az, z0, z1 in ((1, -T-.030, -T), (0, .010, .040)): ext(b, [(z0, s*.10-.015), (z0, s*.10+.015), (z1, s*.10+.015), (z1, s*.10-.015)], "y", .11, -.11, (ax, az, 0), (ax, az, 1), "panel", c, caps=False)
    for ay, q in ((0, 1), (1, -1)): ext(b, [(q*.20-.015, -T-.040), (q*.20+.015, -T-.040), (q*.20+.015, -T), (q*.20-.015, -T)], "x", .115, -.115, (0, 1, ay), (1, 1, ay), "panel", c, caps=False)
    # 배선 덮개: 알루미늄 뚜껑과 솔 틈
    b.anchor(.5, 1, .5); b.box(.360, .125, .002, (0, 0, 0), mat="alu", color="#b4b8ba", open="-z"); l < 2 and b.box(.330, .012, .001, (0, -.040, .0022), mat="dark", color="#1d1f20", open="-z")


@P("indoor-desk", "table-low", "S", nominal=(1.1, .42, .55), stretch="xyz", tint="상판 #7a5a40(호두나무), #d8c19c(메이플), #e9e7e2(흰색)", use="소파 앞 낮은 탁자. size [길이, 0.42, 폭]")
def _(b, l):
    """소파 탁자: 20mm 상판, 검은 20mm 각관 틀"""
    T = .020; b.anchor(.5, 1, .5); slab(b, 0, 0, T, (0, 0, -T), .006, .0016, (2, 1, 0)[l], color=TINT, edge="@#c8bba6", edgemat="plastic", stx=True, sty=True); c = "#232527"; w = .010
    for ax, s in ((0, 1), (1, -1)):
        for ay, q in ((0, 1), (1, -1)): x, y = s*.030, q*.030; ext(b, [(x-w, y-w), (x+w, y-w), (x+w, y+w), (x-w, y+w)], "z", 0, -T, (ax, 0, ay), (ax, 1, ay), "panel", c, caps=False)
        for az, z0, z1 in ((1, -T-.020, -T), (0, .070, .090)): ext(b, [(z0, s*.030-w), (z0, s*.030+w), (z1, s*.030+w), (z1, s*.030-w)], "y", .04, -.04, (ax, az, 0), (ax, az, 1), "panel", c, caps=False)
    for ay, q in ((0, 1), (1, -1)):
        for az, z0, z1 in ((1, -T-.020, -T), (0, .070, .090)): ext(b, [(q*.030-w, z0), (q*.030+w, z0), (q*.030+w, z1), (q*.030-w, z1)], "x", .04, -.04, (0, az, ay), (1, az, ay), "panel", c, caps=False)


@P("indoor-desk", "desk-office", "M", nominal=(1.4, .2, 1), stretch="x", tint="상판 #e9e6de(미색), #d8c19c(메이플), #c9c8c2(회색)", use="앉는 쪽이 앞(+z). 서랍은 앉은 사람의 오른쪽(-x 쪽이 필요하면 yaw 로 돌리지 말고 WANT 에 적는다)")
def _(b, l):
    """사무 책상: 깊이 0.70, 높이 0.72, 앞가림판, 바퀴 달린 3단 서랍, 배선 구멍"""
    D, H, T = .70, .720, .025; top = H-T; k = .003 if l == 0 else 0
    slab(b, 0, D, T, (0, 0, top), .010, .002, (2, 1, 0)[l], mat="plastic", color=TINT, edge="@#d2ccc0", under="#bdb9b0", stx=True)
    for ax, s in ((0, 1), (1, -1)): tleg(b, l, ax, s*.050, .64, top, "#c5c8ca", (.028, .070), (.050, .028))
    bx(b, .270, .300, .288, top, .066, -.066, mat="plastic", color="#d6d3ca", bev=.0015)
    # 서랍: 오른쪽 상판 밑
    b.anchor(1, 0, .5); x, w, d = -.300, .395, .560; y = -.030; h0, h1 = .070, .640; c = "#dfddd6"
    b.box(w, d, h1-h0, (x, y, h0), mat="panel", color=c, bevel=k*.7)
    zs = [(h0+.010, .250), (h0+.264, .148), (h0+.416, .148)]; f = y-d/2
    for z, h in zs:
        b.box(w-.008, .018, h, (x, f-.009, z), mat="panel", color="#e6e4de", bevel=k*.7, open="+y")
        if l < 2: b.box(.130, .010, .012, (x, f-.020, z+h-.036), mat="alu", color=ALU, bevel=k*.5)
    if l == 0: b.cyl(.008, .003, (x+w/2-.045, f-.018, zs[2][0]+.115), (90, 0, 0), "chrome", CHROME, 10, caps="top")
    for q in (-1, 1): [caster(b, (x+q*.155, y+r_, 0), 30*q, .020, .014, .005, hood=False) for r_ in (-.22, .22)]
    if l < 2: b.anchor(.5, 0, .5); b.cyl(.030, .002, (0, .27, H-.0005), mat="plastic", color=CHAR, n=(14, 8)[l], caps="top")


@P("indoor-desk", "desk-screen", "XS", nominal=(1.38, .40, 1), stretch="xy", tint="천 #8f9a9e(회색), #7f97a8(하늘), #a9a58f(녹회)", use="책상 뒤쪽 끝 상판 위. 바닥에 세우는 칸막이는 size [폭, 1.2~1.6, 1]", ground=False)
def _(b, l):
    """천 칸막이: 두께 28mm, 알루미늄 테. 폭과 높이가 늘어난다"""
    A = lambda x, z: (x, z, .5); y = .010
    for s in (-1, 1): b.raw([(.012, s*y, .012), (-.012, s*y, .012), (-.012, s*y, -.012), (.012, s*y, -.012)], [[0, 1, 2, 3][::-s]], "fabric", TINT, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    f = [(-.014, 0), (.014, 0), (.014, .013), (-.014, .013)]
    for az, z0 in ((0, 0), (1, -.013)): ext(b, [(u, z0+v) for u, v in f], "x", 0, 0, (0, az, .5), (1, az, .5), "alu", ALU)
    for ax, s in ((0, 1), (1, -1)): ext(b, [(s*u, v) for u, v in ((0, -.014), (.013, -.014), (.013, .014), (0, .014))], "z", .013, -.013, (ax, 0, .5), (ax, 1, .5), "alu", ALU, caps=False)


@P("indoor-desk", "podium", "M", tint="몸통 #c3c6c7(회색), #d9d6cd(미색), #6f7477(짙은 회색)", use="앞(+z)이 청중 쪽. 말하는 사람은 뒤에 선다. 폭 1.2")
def _(b, l):
    """전자 교탁: 1.20 x 0.75 x 1.06, 나무 무늬 옆판, 비스듬히 묻은 모니터, 구즈넥 마이크, 단추판, 뒤쪽 문 두 짝"""
    k = .004 if l == 0 else 0; u = U["wood"]; W, D = 1.20, .75; c = TINT; w = "#b58a5e"
    b.box(.92, .54, .84, (0, .02, .04), mat="panel", color=c, bevel=k, open="-z"); b.box(.86, .48, .045, (0, .02, 0), mat="dark", color="#232527", open="+z-z")
    for s in (-1, 1):  # 옆판(나무 무늬): 위가 앞으로 넓어진다
        P_ = [(-.30, 0), (.30, 0), (.33, .80), (.375, .90), (.375, 1.00), (-.345, 1.00), (-.345, .86), (-.30, .74)]; x = s*(W/2-.011); n = len(P_)
        for q in (-1, 1): X = x+q*.011; b.raw([(X, y, z) for y, z in P_], [list(range(n))[::q]], "photo", w, uv=[[(u[0]+(u[2]-u[0])*(y/.76+.49), u[1]+(u[3]-u[1])*z) for y, z in P_][::q]])
        b.raw([(x-.011, y, z) for y, z in P_]+[(x+.011, y, z) for y, z in P_], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "plastic", "#8f6c49", 20)
    # 앞판: 청중 쪽
    b.box(W-.05, .018, .74, (0, -.272, .11), mat="panel", color=c, bevel=k); l < 2 and b.box(W-.05, .006, .012, (0, -.284, .46), mat="alu", color="#8f9396")
    # 윗판: 가운데는 모니터가 묻힌 비스듬한 면, 앞은 턱
    b.box(W-.046, .72, .020, (0, .012, .880), mat="panel", color="#54595c", bevel=k); b.box(W-.046, .10, .085, (0, -.290, .915), mat="panel", color=c, bevel=k*1.5)
    with b.at((-.12, .055, .955), (-24, 0, 0)):  # 말하는 사람(+Y) 쪽을 본다
        b.box(.60, .385, .030, (0, 0, -.022), mat="plastic", color="#1d1f21", bevel=k); b.raw([(-.275, -.165, .0088), (.275, -.165, .0088), (.275, .165, .0088), (-.275, .165, .0088)], [[0, 1, 2, 3]], "glass", "#10151a")
    b.box(.60, .30, .060, (-.12, .03, .895), mat="panel", color="#3d4144", open="-z")
    b.box(.20, .26, .012, (.38, .12, .900), mat="plastic", color="#2a2d2f", bevel=k*.7)
    if l < 2:
        for i in range(3):
            for j in range(4): b.box(.028, .024, .005, (.32+i*.045, .045+j*.045, .912), mat="plastic", color=("#d7dadb", "#d7dadb", "#4f86b8")[(i+j) % 3], bevel=.002 if l == 0 else 0, open="-z")
        g = spline([(.50, -.20, .90), (.50, -.20, 1.06), (.485, -.14, 1.17), (.45, -.03, 1.235)], (4, 2)[l]); b.tube(g, .0045, (6, 4)[l], "panel", "#1c1d1f", caps=False); b.lathe([(.022, 0), (.022, .012), (.012, .018)], (12, 7)[l], (.50, -.20, .898), mat="panel", color="#1c1d1f", caps="none")
        d = (Vector(g[-1])-Vector(g[-2])).to_track_quat("Z", "Y").to_euler(); b.lathe([(.0075, 0), (.0085, .010), (.0085, .042), (.004, .050)], (10, 6)[l], g[-1], [math.degrees(v) for v in d], "rubber", "#1a1b1d", "both")
        yb = .291  # 뒤쪽 문 두 짝
        for s in (-1, 1): b.box(.445, .014, .70, (s*.227, yb, .10), mat="panel", color="@#e8e8e8", bevel=k*.6, open="-y"); b.box(.012, .018, .13, (s*.030, yb+.014, .42), mat="stainless", color=STEEL, bevel=k*.5); [b.box(.24, .002, .006, (s*.227, yb+.0075, .18+i*.018), mat="dark", color="#2a2c2d") for i in range((6, 0)[l])]
    if l == 0: b.box(.64, .20, .014, (-.12, .250, .898), mat="plastic", color="#26282a", bevel=k*.6); b.raw([(-.36, .200, .9125), (.12, .200, .9125), (.12, .335, .9125), (-.36, .335, .9125)], [[0, 1, 2, 3]], "photo", "#ffffff", uv=[[(U["kbd"][2], U["kbd"][3]), (U["kbd"][0], U["kbd"][3]), (U["kbd"][0], U["kbd"][1]), (U["kbd"][2], U["kbd"][1])]])


# ── 실험실 ─────────────────────────
def lab(b, l, sides, nf, sink=False, rack=True):
    """실험대: 검은 상판, 걸레받이, 문짝과 서랍. nf 는 한 쪽을 나누는 칸 수. 칸도 길이를 따라 늘어난다"""
    two = len(sides) == 2; D = .75; H = .85; T = .025; y0 = 0 if two else .375; k = .002 if l == 0 else 0; top = "#2c2f32"; body_ = "#d9dbdb"; c = TINT
    ya, yb = (y0-D, y0+D) if two else (y0-D, y0)
    if not sink: bx(b, ya, H-T, yb, H, 0, 0, mat="tile", color=top, bev=.004)
    else:  # 개수대 자리를 비운다
        s0, s1 = -.27, .27; bx(b, ya, H-T, yb, H, 0, s0, 0, .5, "tile", top, bev=.004); bx(b, ya, H-T, yb, H, s1, 0, .5, 1, "tile", top, bev=.004); bx(b, ya, H-T, ya+.13, H, s0, s1, .5, .5, "tile", top); bx(b, yb-.17, H-T, yb, H, s0, s1, .5, .5, "tile", top)
        b.anchor(.5, 0, .5); yc = (ya+.13+yb-.17)/2; dy = (yb-.17-ya-.13); b.box(s1-s0, dy, .26, (0, yc, H-T-.24), mat="tile", color="#35393c", open="+z"); R_ = [(s0, ya+.13), (s1, ya+.13), (s1, yb-.17), (s0, yb-.17)]; V = [(x, y, z) for z in (H-.002, H-.235) for x, y in R_]
        b.raw(V, [[4+i, 4+(i+1) % 4, (i+1) % 4, i] for i in range(4)]+[[4, 5, 6, 7]], "tile", "#1f2224", 20); l < 2 and b.cyl(.022, .003, (0, yc, H-.235), mat="stainless", color=STEEL, n=(12, 7)[l], caps="top")
        g = spline([(0, yb-.085, H), (0, yb-.085, H+.27), (0, yb-.15, H+.345), (0, yb-.235, H+.325), (0, yb-.245, H+.27)], (4, 2, 1)[l]); b.tube(g, .010, (8, 5, 4)[l], "chrome", CHROME, caps=True); b.lathe([(.024, 0), (.022, .05), (.012, .06)], (12, 7, 5)[l], (0, yb-.085, H), mat="chrome", color=CHROME, caps="none"); l < 2 and rod(b, (.02, yb-.085, H+.035), (.085, yb-.095, H+.055), .006, None, "chrome", CHROME)
    for q in sides:
        yf = y0+q*(D-.055); yk = y0+q*(D-.11); lo, hi = sorted((yf, y0+q*.0)); bx(b, lo, .10, hi, H-T, .012, -.012, mat="panel", color=body_, caps=True) if not sink else bx(b, lo, .10, hi, .58, .012, -.012, mat="panel", color=body_, caps=True)
        if sink: [bx(b, lo, .58, hi, H-T, a, e, f0, f1, "panel", body_) for f0, f1, a, e in ((0, .5, .012, -.285), (.5, 1, .285, -.012))]; bx(b, *sorted((yf, yf-q*.01))[:1], .58, sorted((yf, yf-q*.01))[1], H-T, -.29, .29, .5, .5, "panel", body_)
        lo, hi = sorted((yk, y0+q*.0)); bx(b, lo, 0, hi, .10, .03, -.03, mat="dark", color="#2b2d2f", caps=False)
        for i in range(nf):
            f0, f1 = i/nf, (i+1)/nf; m0, m1 = (.014 if i == 0 else .0025), (-.014 if i == nf-1 else -.0025); y1, y2 = sorted((yf, yf+q*.018)); drawer = i % 2 == 1
            rows = ((.108, .335), (.341, .575), (.581, H-T-.008)) if drawer else ((.108, .635), (.641, H-T-.008))
            for r, (z0, z1) in enumerate(rows):
                bx(b, y1, z0, y2, z1, m0, m1, f0, f1, "panel", c, caps=l < 2, bev=k)
                if l < 2:
                    y3, y4 = sorted((yf+q*.018, yf+q*.044))
                    if drawer or r: bx(b, y3+(.008 if q < 0 else 0)*0, z1-.045, y4, z1-.035, -.055, .055, (f0+f1)/2, (f0+f1)/2, "stainless", STEEL)
                    else: b.anchor(f1, 0, .5); b.box(.010, .026, .120, (m1-.035, (y3+y4)/2, z1-.17), mat="stainless", color=STEEL)
    if not rack: return
    # 시약대: 기둥, 유리문 없는 두 단, 콘센트 띠
    yr = 0 if two else yb-.085; ps = (0, .5, 1); g = "#c9cccd"; w = .125 if two else .085
    bx(b, yr-.045, H, yr+.045, H+.10, .05, -.05, mat="panel", color="#e1e3e3", bev=k)
    for f in ps: b.anchor(f, 0, .5); x = .06*(1-2*f); b.box(.040, .040, .90, (x, yr, H), mat="alu", color=g, bevel=k, open="-z")
    for z in (H+.42, H+.78):
        bx(b, yr-w, z, yr+w, z+.018, .03, -.03, mat="panel", color="#e3e4e2", bev=k)
        if l < 2: [bx(b, yr+s*w-.003, z+.050, yr+s*w+.003, z+.056, .03, -.03, mat="chrome", color=CHROME, caps=False) for s in ((-1, 1) if two else (-1,))]; l == 0 and [(b.anchor(f, 0, .5), b.box(.006, .006, .040, (.034*(1-2*f), yr+s*w, z+.016), mat="chrome", color=CHROME)) for f in ps for s in ((-1, 1) if two else (-1,))]
    for f in ((.125, .375, .625, .875) if nf > 2 else (.25, .75)):
        b.anchor(f, 0, .5)
        for q in sides:
            y = yr+q*.0455; b.box(.120, .006, .064, (0, y+q*.002, H+.018), mat="plastic", color="#f1f1ee", open="+y" if q < 0 else "-y")
            if l < 2: [_plugface(b, l, sx*.029, y+q*.0056, H+.050, q) for sx in (-1, 1)]


def _plugface(b, l, x, y, z, q):
    """콘센트 구멍: 둥근 홈과 두 구멍(그림판 없이)"""
    n = (12, 8)[l]; V = [(x+.0205*cos(2*pi*i/n), y, z+.0205*sin(2*pi*i/n)) for i in range(n)]; b.raw(V, [list(range(n))[::1 if q < 0 else -1]], "plastic", "#cfd0cd")
    if l == 0: [b.raw([(x+s*.0095+a, y+q*.0004, z+c_) for a, c_ in ((-.0026, -.0026), (.0026, -.0026), (.0026, .0026), (-.0026, .0026))], [[0, 1, 2, 3][::1 if q < 0 else -1]], "dark", "#17181a") for s in (-1, 1)]


@P("indoor-desk", "lab-bench", "L", nominal=(3.0, .2, 1), stretch="x", tint="문짝과 서랍 #e9ebea(흰색), #7f9db5(하늘), #8fae9b(연두)", use="방 가운데 섬. size[0] 2.4~3.6. 의자 stool-lab")
def _(b, l):
    """실험대(양면 섬): 깊이 1.50, 상판 높이 0.85 의 검은 내약품 상판, 문짝과 서랍, 가운데 시약대 두 단과 콘센트 띠"""
    lab(b, l, (-1, 1), 4)


@P("indoor-desk", "lab-wall", "M", nominal=(1.8, .2, 1), stretch="x", tint="lab-bench 와 같다", use="벽에 붙인다(뒷면 z=-0.375). size[0] 1.2~2.4")
def _(b, l):
    """벽 실험대: 깊이 0.75, 상판 높이 0.85, 문짝과 서랍, 시약 선반과 콘센트"""
    lab(b, l, (-1,), 2)


@P("indoor-desk", "lab-sink", "M", nominal=(1.2, .2, 1), stretch="x", tint="문짝 #e9ebea(흰색), #7f9db5(하늘)", use="벽에 붙인다(뒷면 z=-0.375). size[0] 0.9~1.8. 탕비실 개수대로도 쓴다")
def _(b, l):
    """개수대 붙박이장: 깊이 0.75, 검은 상판에 묻은 개수대, 거위목 수도꼭지"""
    lab(b, l, (-1,), 2, True, False)


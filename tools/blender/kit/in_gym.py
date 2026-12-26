"""71동 종합체육관 경기장과 탁구장 부품(묶음 in-art-gym). in_art.py 가 부른다.
근거: 스포츠진흥원 71동 시설 예약 사진(파란 받침의 이동식 골대, 남색 탁구대, 핸드볼 골대), 서울대뉴스 학위수여식과 대학신문 입학식 사진(지붕 트러스, 관람석, 벽 문).
규격: 농구대 백보드 1.80 x 1.05m, 링 높이 3.05m 안지름 45cm, 탁구대 2.74 x 1.525 x 0.76m 네트 15.25cm, 핸드볼 골대 3 x 2m."""
from indoor_lib import *

G = "in-art-gym"
N3 = lambda b, *n: n[b.lod]


@P(G, "hoop-mobile", "XL", tint="받침 #1d3f8f(파랑)", use="원점이 링 가운데 바로 밑 바닥, 앞(코트 안쪽)이 +z. 뒤로 4.4m. 끝줄은 원점에서 뒤로 1.575m", far=90)
def hoop_mobile(b, l):
    """이동식 농구 골대: 파란 받침과 추, 흰 팔 두 쌍, 투명 백보드, 붉은 링, 흰 그물. 링 높이 3.05m"""
    blue = dict(mat="panel", color=TINT); wh = dict(mat="panel", color="#e6e6e1"); y0, y1 = 2.25, 4.40
    # 받침
    for s in (-1, 1): b.box(.16, y1-y0, .20, (s*.52, (y0+y1)/2, .09), bevel=.008, **blue)
    b.box(1.20, .18, .20, (0, y0+.09, .09), bevel=.008, **blue); b.box(1.20, .75, .52, (0, y1-.40, .09), bevel=.010, **blue); b.box(.88, 1.3, .04, (0, 3.05, .11), **blue)
    # 앞 보호대(두꺼운 파란 비닐 쿠션)
    body(b, 1.24, .20, [(.012, .06), (0, .08), (0, .50), (.02, .52)], .05, N3(b, 3, 2, 1), (0, y0-.09, 0), mat="plastic", color=TINT)
    if l < 2:
        for sx in (-1, 1):
            for y in (y0+.30, y1-.35): b.cyl(.075, .06, (sx*.66-.03, y, .075), (0, 90, 0), "rubber", "#26282a", N3(b, 14, 8), bevel=.008); b.box(.03, .10, .07, (sx*.615, y, .085), mat="galv", color="#a2a7a9")
            rod(b, (sx*.46, y0+.10, .30), (sx*.46, y0+.10, .02), .02, N3(b, 8, 5), "galv", "#a2a7a9"); b.cyl(.045, .02, (sx*.46, y0+.10, 0), mat="rubber", color=BLACK, n=N3(b, 10, 6))
    # 팔: 아래 굵은 한 쌍, 위 가는 한 쌍, 앞머리
    for s in (-1, 1):
        bar(b, (s*.24, 2.72, .28), (s*.17, 1.02, 3.02), .09, .15, "panel", "#e6e6e1", bev=.006); bar(b, (s*.24, 3.62, .58), (s*.17, 1.10, 3.52), .06, .09, "panel", "#e6e6e1", bev=.004)
        bar(b, (s*.17, 1.12, 3.02), (s*.17, .43, 3.02), .07, .09, "panel", "#e6e6e1", bev=.004); bar(b, (s*.17, 1.16, 3.52), (s*.17, .43, 3.52), .06, .07, "panel", "#e6e6e1", bev=.004)
        bar(b, (s*.17, 1.05, 2.98), (s*.17, 1.05, 3.58), .07, .07, "panel", "#e6e6e1"); bar(b, (s*.17, .455, 2.92), (s*.17, .455, 3.86), .06, .05, "panel", "#e6e6e1", up=(0, 1, 0)); bar(b, (s*.19, 1.0, 3.05), (s*.70, .46, 3.70), .03, .03, "panel", "#e6e6e1")
    if l < 2:
        for t in (.25, .55, .85):
            p = lambda s, t=t: (s*(.24-.07*t), 2.72-1.70*t, .28+2.74*t); bar(b, p(-1), p(1), .06, .06, "panel", "#e6e6e1", caps=False)
        for z in (3.02, 3.52): bar(b, (-.17, .75, z), (.17, .75, z), .05, .05, "panel", "#e6e6e1", caps=False)
        rod(b, (0, 3.30, .40), (0, 2.42, 1.62), .045, N3(b, 12, 7), "carpaint", "#1b1c1e"); rod(b, (0, 2.42, 1.62), (0, 1.98, 2.24), .022, N3(b, 10, 6), "chrome", "#d2d5d7"); bar(b, (-.24, 3.30, .38), (.24, 3.30, .38), .07, .07, "panel", "#e6e6e1")
        for s in (-1, 1): b.cyl(.05, .03, (s*.24-.015+s*.055, 2.72, .28), (0, 90, 0), "galv", "#a2a7a9", N3(b, 10, 6)); b.cyl(.04, .03, (s*.24-.015+s*.045, 3.62, .58), (0, 90, 0), "galv", "#a2a7a9", N3(b, 10, 6))
        # 아래 팔을 감싼 파란 보호대
    with b.at((0, 2.38, .56), (32, 0, 0)): body(b, .74, .20, [(.01, 0), (0, .02), (0, 1.30), (.02, 1.32)], .06, N3(b, 3, 2, 1), mat="plastic", color=TINT)
    # 백보드: 투명판, 알루미늄 테, 흰 줄, 아래 보호대
    zb, w, h = 2.90, 1.80, 1.05; yb = .375
    b.quad((-w/2+.02, yb, zb+.02), (w/2-.02, yb, zb+.02), (w/2-.02, yb, zb+h-.02), (-w/2+.02, yb, zb+h-.02), "clear", "#eaf2f2", two=True)
    for s in (-1, 1): b.box(.028, .045, h, (s*(w/2-.014), yb+.02, zb), mat="alu", color="#c3c7c9")
    for z in (zb, zb+h-.028): b.box(w-.056, .045, .028, (0, yb+.02, z), mat="alu", color="#c3c7c9", open="-x+x")
    def frame(x0, z0, x1, z1, t, y):
        for a in ((x0, z0, x1, z0+t), (x0, z1-t, x1, z1), (x0, z0+t, x0+t, z1-t), (x1-t, z0+t, x1, z1-t)): b.quad((a[0], y, a[1]), (a[2], y, a[1]), (a[2], y, a[3]), (a[0], y, a[3]), "sign", "#f5f5f2", two=True)
    frame(-w/2+.028, zb+.028, w/2-.028, zb+h-.028, .05, yb-.001); frame(-.295, 3.05, .295, 3.50, .05, yb-.001)
    b.box(w+.02, .075, .05, (0, yb+.02, zb-.030), bevel=.012, mat="plastic", color=TINT)
    for s in (-1, 1): b.box(.05, .075, .36, (s*(w/2+.005), yb+.02, zb-.03), bevel=.012, mat="plastic", color=TINT)
    # 링과 받침쇠
    red = "#cf3a1c"; n = N3(b, 28, 16, 10); R = .234; ring = [(R*cos(2*pi*i/n), R*sin(2*pi*i/n), 3.05) for i in range(n)]
    pipe(b, ring, .0095, N3(b, 7, 5, 4), (0, 0, 1), mat="panel", color=red, loop=True)
    b.box(.18, .012, .12, (0, yb-.006, 2.985), mat="panel", color=red); b.box(.12, .16, .010, (0, yb-.09, 3.036), mat="panel", color=red)
    if l < 2:
        for s in (-1, 1): bar(b, (s*.085, yb-.01, 3.00), (s*.150, .178, 3.043), .010, .022, "panel", red)
        # 그물: 마름모 열두 줄
        rows = [(.228, 3.040), (.205, 2.955), (.178, 2.870), (.158, 2.790), (.148, 2.710), (.158, 2.630)]; m = 12; t = .0032
        P_ = [[(r*cos(2*pi*(j+.5*(k % 2))/m), r*sin(2*pi*(j+.5*(k % 2))/m), z) for j in range(m)] for k, (r, z) in enumerate(rows)]
        for k in range(len(rows)-1):
            for j in range(m):
                a = P_[k][j]
                for q in ((j, j-1) if k % 2 == 0 else (j, j+1)):
                    c = P_[k+1][q % m]; d = Vector((-a[1], a[0], 0)).normalized()*t; b.quad((Vector(a)-d)[:], (Vector(a)+d)[:], (Vector(c)+d)[:], (Vector(c)-d)[:], "fabric", "#f1f0ea", two=True)
    else: b.lathe([(.150, 2.63), (.150, 2.73), (.226, 3.04)], 8, mat="tinted", color="#e8e8e4", caps="none")


@P(G, "seat-arena", "S", tint="의자 #b48f82(아래층 분홍 베이지), #8a8248(위층 카키)", use="관람석 단 위, 네 자리 한 벌(폭 1.96). 단 깊이 0.80, 원점은 단 윗면", far=80)
def seat_arena(b, l):
    """관람석 플라스틱 의자 네 자리(한 자리 0.49m, 앉는 높이 0.42m)와 받침대"""
    if l < 2: f, L = path_xy([(-.235, .400), (-.215, .428), (.02, .400), (.175, .425), (.235, .60), (.262, .79)], .07, 4)
    for i in range(4):
        x0 = -.735+.49*i
        if l < 2:
            def fn(x, s, x0=x0): y, z = f(s); e = abs(x)/.215; return (x0+x*(1-.05*(s/L)**2), y-(.018 if s > L*.55 else 0)*e*e*2.0, z+(.022*e**2.5 if s < L*.62 else 0))
            xs = [-.215, -.12, 0, .12, .215] if l == 0 else [-.215, 0, .215]; ys = [L*t for t in ((0, .06, .25, .45, .58, .72, .88, 1) if l == 0 else (0, .28, .56, .78, 1))]; shell(b, fn, xs, ys, .006, "plastic", TINT, round=(.06, .06) if l == 0 else (.05, .05))
            if l == 0: b.box(.03, .20, .055, (x0, .02, .345), mat="iron", color="#4a4d50", open="+z")
        else:
            a, w = [(-.225, .425), (.170, .410), (.255, .790)], .205; V = [(x0+s*w, y, z) for y, z in a for s in (-1, 1)]; b.raw(V, [[0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 3, 2], [0, 2, 3, 1]], "plastic", TINT, 70)
    if l < 2:
        b.box(1.90, .045, .045, (0, .05, .315), mat="iron", color="#4a4d50")
        for x in (-.70, .70): b.box(.045, .05, .315, (x, .05, 0), mat="iron", color="#4a4d50", open="-z+z"); b.box(.10, .14, .008, (x, .05, 0), mat="iron", color="#4a4d50", open="-z")


@P(G, "truss-gym", "L", use="지붕 트러스 3m 토막(가로 방향). 원점은 윗줄 가운데, 아래로 1.55m. x 로 3m 씩 잇는다", ground=False, far=120)
def truss_gym(b, l):
    """체육관 지붕 입체 트러스 한 칸: 청회색 강관 윗줄 둘과 아랫줄, 빗살은 청회색과 베이지"""
    A, C = "#4c626d", "#d2c8ae"; n, m = N3(b, 12, 7, 5), N3(b, 9, 6, 4); o = (0, 0, -1.55); T = [(x, y, 0) for x in (-1.5, 1.5) for y in (-.85, .85)]
    for y in (-.85, .85): rod(b, (-1.5, y, 0), (1.5, y, 0), .085, n, "panel", A, False)
    rod(b, (-1.5, 0, -1.55), (1.5, 0, -1.55), .10, n, "panel", A, False)
    for i, p in enumerate(T): rod(b, p, o, .048, m, "panel", C if i in (0, 3) else A, False)
    rod(b, (-1.5, -.85, 0), (-1.5, .85, 0), .048, m, "panel", A, False); rod(b, (-1.5, -.85, 0), (1.5, .85, 0), .036, m, "panel", C, False)
    if l < 2:
        b.lathe([(.05, -.15), (.13, -.09), (.15, 0), (.13, .09), (.05, .15)], N3(b, 12, 7), o, (0, 90, 0), "panel", A, "both", smooth=80)
        for y in (-.85, .85): b.lathe([(.05, -.12), (.11, -.07), (.125, 0), (.11, .07), (.05, .12)], N3(b, 10, 6), (-1.5, y, 0), (0, 90, 0), "panel", A, "both", smooth=80)


@P(G, "table-tennis", "L", tint="상판 #1f3f8c(남색)", use="긴 쪽이 z(앞뒤). 네트가 z=0", far=60)
def table_tennis(b, l):
    """탁구대: 상판 2.74 x 1.525m 높이 0.76m, 흰 테두리 줄 2cm, 네트 높이 15.25cm, 접이 다리와 바퀴"""
    W, L_, H_ = 1.525, 2.74, .76; k = dict(mat="panel", color="#2b2d30")
    for s in (-1, 1):
        cy = s*(L_/4+.0015); slab(b, W, L_/2-.003, .025, (0, cy, H_-.025), 0, .001, mat="plastic", color=TINT, edge="#26282b"); z = H_+.0008; y0, y1 = (.0015, L_/2) if s > 0 else (-L_/2, -.0015); wq = lambda a, c, d, e: b.quad((a, c, z), (d, c, z), (d, e, z), (a, e, z), "sign", "#f4f4f0")
        wq(-W/2, y0, -W/2+.02, y1); wq(W/2-.02, y0, W/2, y1); wq(-W/2+.02, (L_/2-.02) if s > 0 else -L_/2, W/2-.02, L_/2 if s > 0 else -L_/2+.02); wq(-.0015 if l == 0 else -.003, y0, .0015 if l == 0 else .003, y1)
        for x in (-1, 1): b.box(.03, L_/2-.12, .045, (x*(W/2-.05), cy, H_-.07), open="+z", **k)
        for y in (.10, L_/2-.08): b.box(W-.13, .03, .045, (0, s*y, H_-.07), open="+z-x+x", **k)
        # 바깥 다리(ㄷ자)와 안쪽 바퀴 틀
        for x in (-1, 1):
            b.box(.045, .045, H_-.07-.03, (x*.56, s*1.08, .03), **k); b.box(.04, .04, H_-.07-.10, (x*.50, s*.22, .10), **k)
            if l < 2: b.cyl(.025, .03, (x*.56, s*1.08, 0), mat="rubber", color=BLACK, n=N3(b, 10, 6)); b.cyl(.055, .035, (x*.50-.0175, s*.30, .055), (0, 90, 0), "rubber", "#3a3d40", N3(b, 14, 8), bevel=.006)
        b.box(1.08, .035, .035, (0, s*1.08, .16), open="-x+x", **k); b.box(1.04, .035, .035, (0, s*.22, .10), **k)
        for x in (-1, 1): b.box(.035, .22, .035, (x*.50, s*.27, .10), **k)
        if l < 2: rod(b, (0, s*.24, .13), (0, s*1.05, .66), .010, N3(b, 7, 4), "stainless", "#a9adaf")
    # 네트와 기둥
    for x in (-1, 1): b.box(.025, .03, .1525, (x*(W/2+.1525-.012), 0, H_), bevel=.003, **k); b.box(.165, .03, .018, (x*(W/2+.07), 0, H_-.045), **k); b.box(.03, .05, .06, (x*(W/2-.012), 0, H_-.05), **k)
    w = W/2+.14; b.quad((-w, 0, H_+.006), (w, 0, H_+.006), (w, 0, H_+.140), (-w, 0, H_+.140), "mesh" if l < 2 else "tinted", "#20242c", two=True); b.box(2*w, .006, .014, (0, 0, H_+.138), mat="fabric", color="#f1f0ea")


@P(G, "goal-handball", "M", use="골문 앞이 +z, 원점이 골라인 바닥 가운데", far=80)
def goal_handball(b, l):
    """핸드볼 골대: 안쪽 3.0 x 2.0m, 8cm 각재에 붉은색과 흰색 토막, 그물"""
    R, W_ = "#c3281f", "#f1f0ec"
    for s in (-1, 1):
        for i in range(10): b.box(.08, .08, .20 if i < 9 else .28, (s*1.54, 0, .2*i), mat="panel", color=R if i % 2 == 0 else W_, open="-z+z" if i < 9 else "-z")
    for i in range(15): b.box(.20, .08, .08, (-1.40+.2*i, 0, 2.0), mat="panel", color=R if i % 2 == 0 else W_, open="-x+x")
    for s in (-1, 1):
        rod(b, (s*1.54, .04, .03), (s*1.54, 1.0, .03), .02, N3(b, 8, 5, 3), "panel", "#c9ccca"); rod(b, (s*1.54, .04, 2.04), (s*1.54, .70, 2.0), .02, N3(b, 8, 5, 3), "panel", "#c9ccca"); rod(b, (s*1.54, .70, 2.0), (s*1.54, 1.0, .03), .02, N3(b, 8, 5, 3), "panel", "#c9ccca")
    rod(b, (-1.54, 1.0, .03), (1.54, 1.0, .03), .02, N3(b, 8, 5, 3), "panel", "#c9ccca"); rod(b, (-1.54, .70, 2.0), (1.54, .70, 2.0), .02, N3(b, 8, 5, 3), "panel", "#c9ccca")
    t = N3(b, .003, .0045, .008); d = N3(b, .15, .22, .5); q = lambda a, c, o: b.quad((Vector(a)-Vector(o)*t)[:], (Vector(a)+Vector(o)*t)[:], (Vector(c)+Vector(o)*t)[:], (Vector(c)-Vector(o)*t)[:], "fabric", "#e6e6e0", two=True)
    for i in range(int(3.0/d)+1): x = -1.5+i*d; q((x, 1.0, .05), (x, .70, 1.99), (1, 0, 0)); q((x, .70, 2.0), (x, .05, 2.04), (1, 0, 0))
    for i in range(1, int(1.95/d)+1): z = i*d; y = 1.0-.30*z/1.97; q((-1.5, y, z), (1.5, y, z), (0, 0, 1)); q((-1.52, .05, z), (-1.52, y, z), (0, 0, 1)); q((1.52, .05, z), (1.52, y, z), (0, 0, 1))
    if l < 2:
        for s in (-1, 1):
            for i in range(1, int(.95/d)+1): y = i*d; q((s*1.52, y, .04), (s*1.52, y, 2.0 if y < .7 else 2.0*(1-y)/.3), (0, 1, 0))
        for i in range(1, int(.65/d)+1): y = .05+i*d; q((-1.5, y, 2.03), (1.5, y, 2.03), (0, 1, 0))


@P(G, "door-gym", "M", tint="문짝 #8b9194(회색)", use="벽 면에 놓는다. 폭 2.00, 높이 2.20. 경기장 쪽이 앞(+z)", ground=False)
def door_gym(b, l):
    """경기장 쌍문: 회색 철문 두 짝, 흰 문틀, 가로 미는 손잡이, 좁은 유리창"""
    f = dict(mat="panel", color="#e9e8e3")
    for s in (-1, 1): b.box(.07, .10, 2.20, (s*.965, -.03, 0), bevel=.004, **f)
    b.box(1.86, .10, .07, (0, -.03, 2.13), open="-x+x", bevel=0, **f)
    for s in (-1, 1):
        x = s*.4655; b.box(.925, .045, 2.115, (x, -.012, .008), bevel=.003, mat="panel", color=TINT); X = s*.70 if False else s*.20
        if l < 2:
            b.box(.14, .006, .62, (X, -.037, 1.20), mat="stainless", color="#aeb3b5"); face(b, X-.05, 1.22, X+.05, 1.80, -.0405, "glass", "#2f3a3e")
            b.box(.74, .028, .055, (x, -.050, .96), bevel=.004, mat="stainless", color="#b9bec1"); b.box(.70, .030, .020, (x, -.072, .978), bevel=.004, mat="plastic", color="#26282a")
            b.box(.80, .004, .20, (x, -.036, .03), mat="stainless", color="#b9bec1")
            for z in (.22, 1.05, 1.92): b.cyl(.012, .11, (s*.928, -.042, z), mat="stainless", color="#a9adaf", n=N3(b, 8, 5))
            b.box(.26, .045, .055, (s*.62, -.057, 2.045), mat="panel", color="#c9cbcb", bevel=.004)
        else: b.box(.70, .03, .05, (x, -.045, .965), mat="stainless", color="#b9bec1")


@P(G, "fence-tt", "S", tint="천 #1f3f8c(남색)", use="탁구장 칸막이(폭 1.40, 높이 0.70)")
def fence_tt(b, l):
    """탁구장 천 칸막이"""
    b.box(1.36, .012, .62, (0, 0, .06), mat="fabric", color=TINT); k = dict(mat="panel", color="#c9ccca")
    for x in (-.69, .69): b.box(.02, .02, .69, (x, 0, .01), **k); b.box(.03, .34, .018, (x, 0, 0), **k)
    b.box(1.36, .02, .02, (0, 0, .68), open="-x+x", **k)


@P(G, "ball-basket", "S", use="농구공 7호. 원점이 공 가운데", ground=False)
def ball_basket(b, l):
    """농구공(지름 24cm): 갈색 가죽, 검은 줄"""
    r = .1195; n, m = N3(b, (22, 12), (12, 7), (7, 4)); b.lathe([(r*sin(pi*i/m), -r*cos(pi*i/m)) for i in range(m+1)], n, mat="rubber", color="#b8602c", caps="none", smooth=90)
    if l < 2:
        k = N3(b, 32, 16); w = .0028; e = r+.0006
        def ring(f):
            P_ = [Vector(f(2*pi*i/k)) for i in range(k)]; V = []
            for i in range(k): p = P_[i].normalized(); t = (P_[(i+1) % k]-P_[i-1]).normalized(); s = p.cross(t)*w; V += [((p*e)-s)[:], ((p*e)+s)[:]]
            b.raw(V, [[2*i, 2*((i+1) % k), 2*((i+1) % k)+1, 2*i+1] for i in range(k)], "rubber", "#1a1512", 90)
        ring(lambda a: (cos(a), sin(a), 0)); ring(lambda a: (cos(a), 0, sin(a)))
        for s in (-1, 1): ring(lambda a, s=s: (s*(.62+.22*cos(2*a)), .62*cos(a), .70*sin(a)))


@P(G, "ball-cart", "L", use="공 스무 개 안팎을 담은 바퀴 바구니", far=60)
def ball_cart(b, l):
    """농구공 바구니 수레(0.95 x 0.60 x 0.95m)"""
    k = dict(mat="panel", color="#c9ccca"); W_, D_, z0, z1 = .95, .60, .30, .90
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box(.028, .028, .80, (sx*W_/2, sy*D_/2, .12), **k)
            if l < 2: caster(b, (sx*W_/2, sy*D_/2, 0), 20, .045, .02)
    for z in (z0, (z0+z1)/2, z1):
        for sy in (-1, 1): b.box(W_, .02, .02, (0, sy*D_/2, z), open="-x+x", **k)
        for sx in (-1, 1): b.box(.02, D_, .02, (sx*W_/2, 0, z), open="-y+y", **k)
    if l < 2:
        for i in range(1, 8 if l == 0 else 4):
            x = -W_/2+W_*i/(8 if l == 0 else 4)
            for sy in (-1, 1): rod(b, (x, sy*D_/2, z0), (x, sy*D_/2, z1), .004, 4, "panel", "#c9ccca", False)
        for i in range(1, 5 if l == 0 else 3):
            y = -D_/2+D_*i/(5 if l == 0 else 3)
            for sx in (-1, 1): rod(b, (sx*W_/2, y, z0), (sx*W_/2, y, z1), .004, 4, "panel", "#c9ccca", False)
    b.box(W_, D_, .012, (0, 0, z0-.012), mat="panel", color="#9ba0a2"); r = .118; n, m = N3(b, (12, 7), (8, 5), (5, 3)); i = 0
    for zz, cnt in ((z0+r, [(-.33, -.15), (-.10, -.16), (.13, -.14), (.34, -.16), (-.32, .14), (-.08, .13), (.15, .15), (.35, .12)]), (z0+r+.175, [(-.22, -.02), (.02, 0), (.26, -.02), (-.34, .10), (.10, .16), (.33, .16), (-.12, -.17), (.14, -.17)]), (z0+r+.35, [(-.10, .02), (.16, .03), (-.30, -.06)])):
        for x, y in cnt:
            i += 1
            if l == 2 and zz == z0+r: continue
            b.lathe([(r*sin(pi*q/m), -r*cos(pi*q/m)) for q in range(m+1)], n, (x, y, zz), (37*i % 180, 53*i % 180, 0), mat="rubber", color=("#b8602c", "#a9552a", "#c06a34")[i % 3], caps="none", smooth=90)


@P(G, "speaker-hang", "S", use="원점이 매다는 점. 아래로 0.75m, 앞이 +z 로 25도 숙였다", ground=False)
def speaker_hang(b, l):
    """천장에 매단 검은 스피커"""
    for s in (-1, 1): rod(b, (s*.12, 0, 0), (s*.12, 0, -.30), .004, 4 if l < 2 else 3, "galv", "#8e9497", False)
    with b.at((0, 0, -.30), (25, 0, 0)):
        b.prism([(-.24, 0), (.24, 0), (.17, .30), (-.17, .30)], .62, (0, 0, -.62), mat="plastic", color="#17181a", bevel=.01); b.quad((-.22, -.003, -.60), (.22, -.003, -.60), (.22, -.003, -.02), (-.22, -.003, -.02), "mesh" if l < 2 else "dark", "#0e0f10")


@P(G, "horn", "XS", use="원점이 매다는 점, 앞이 +z", ground=False)
def horn(b, l):
    """확성기 나팔(지름 38cm)"""
    n = N3(b, 18, 10, 6); rod(b, (0, 0, 0), (0, 0, -.22), .010, N3(b, 6, 4, 3), "galv", "#8e9497")
    with b.at((0, .05, -.30), (110, 0, 0)): b.lathe([(.05, -.10), (.06, .02), (.055, .10), (.075, .20), (.12, .28), (.19, .34), (.185, .34), (.11, .275), (.03, .12)], n, mat="panel", color="#b9bcb8", caps="bottom", smooth=80)


@P(G, "umpire-chair", "M", use="심판석. 앞이 +z", far=60)
def umpire_chair(b, l):
    """배구와 배드민턴 심판석(앉는 높이 1.5m)"""
    k = dict(mat="panel", color="#c3c7c9")
    for s in (-1, 1): bar(b, (s*.36, -.42, .02), (s*.24, -.05, 1.48), .035, .035, "panel", "#c3c7c9"); bar(b, (s*.36, .52, .02), (s*.24, .24, 1.48), .035, .035, "panel", "#c3c7c9"); bar(b, (s*.24, .24, 1.48), (s*.24, .30, 2.02), .03, .03, "panel", "#c3c7c9"); bar(b, (s*.24, -.08, 1.72), (s*.24, .27, 1.72), .03, .03, "panel", "#c3c7c9"); bar(b, (s*.24, -.08, 1.46), (s*.24, -.08, 1.73), .03, .03, "panel", "#c3c7c9")
    for i in range(4): z = .28+.30*i; t = z/1.48; y = -.42+.37*t; w = .72-.24*t; b.box(w, .05, .025, (0, y, z), mat="alu", color="#b6babc")
    b.box(.46, .34, .04, (0, .09, 1.48), mat="plastic", color="#1f3f8c", bevel=.008); b.box(.46, .03, .28, (0, .285, 1.74), mat="plastic", color="#1f3f8c", bevel=.008); bar(b, (-.36, .52, .06), (.36, .52, .06), .035, .035, "panel", "#c3c7c9")

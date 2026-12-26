"""실내 묶음 indoor: 앉는 것. 앉는 사람은 앞(-Y)을 본다. 앉음판 높이는 0.43~0.46m."""
from indoor_lib import *
from indoor_atlas import UV
U = UV["indoor"]


# ── 사무 의자 ─────────────────────────
def gas(b, l, z0=.10, z1=.405, r=.025):
    """가스 기둥: 겉통과 크롬 속통"""
    if l == 2: b.cyl(r*.9, z1-z0, (0, 0, z0), mat="plastic", color=CHAR, n=5, caps="none"); return
    b.lathe([(r, z0), (r, z0+(z1-z0)*.62), (r*.62, z0+(z1-z0)*.64)], (12, 7)[l], mat="plastic", color=CHAR, caps="none"); b.lathe([(r*.56, z0+(z1-z0)*.62), (r*.56, z1)], (10, 5)[l], mat="chrome", color="#aeb2b5", caps="none")


def under(b, l, z=.392):
    """앉음판 밑 장치: 각진 철함, 오른쪽 높이 손잡이, 앞 돌림쇠"""
    if l == 2: b.box(.16, .22, .035, (0, .01, z), mat="plastic", color=BLACK, open="+z"); return
    b.prism([(-.075, -.105), (.075, -.105), (.085, .10), (.055, .145), (-.055, .145), (-.085, .10)], .036, (0, 0, z), mat="plastic", color=BLACK, bevel=.004 if l == 0 else 0)
    if l == 0:
        rod(b, (.07, -.03, z+.014), (.235, -.055, z+.012), .0045, 6, "chrome", "#8f9396"); b.box(.052, .024, .009, (.248, -.057, z+.007), (0, 0, -8), "plastic", BLACK, .003); b.cyl(.021, .05, (0, -.105, z+.018), (90, 0, 0), "plastic", BLACK, 10, bevel=.004)


def seatpad(b, l, w, d, z, color=TINT, h=.052, r=(.075, .055), pan=True, y=0., drop=.030, dish=.010):
    """천 방석: 앞이 둥글게 내려가고 가운데가 조금 꺼진다. 밑은 사출 받침"""
    def f(x, yy, zz):
        t = max(0., -(yy-y)/(d/2)-.45)/.55; s = max(0., (yy-y)/(d/2)-.55)/.45; k = max(0., 1-(2*x/w)**2)*max(0., 1-(2*(yy-y)/d)**2); return x, yy+.004*t, zz-drop*t*t+.012*s*s-dish*k*(1 if zz > z+h*.6 else .3)
    with warp(b, f):
        if pan: body(b, w-.030, d-.030, [(.020, z-.014), (0, z-.004), (0, z+.004)] if l < 2 else [(.01, z-.012), (0, z)], r, (3, 2, 1)[l], (0, y, 0), mat="plastic", color=BLACK, caps="bottom")
        cushion(b, w, d, h, (0, y, z), r, (3, 2, 1)[l], color=color, crown=.008)


def arm_t(b, l, s, z=.40, top=.635, x=.285, y=.0):
    """T 자 팔걸이: 앉음판 밑에서 나온 받침, 납작한 기둥, 폭 85mm 팔받침"""
    if l == 2: b.box(.030, .05, top-z, (s*x, y, z), mat="plastic", color=BLACK, open="+z-z"); b.box(.080, .235, .024, (s*(x-.008), y-.01, top), mat="plastic", color=BLACK); b.box(.10, .05, .018, (s*(x-.05), y, z-.004), mat="plastic", color=BLACK); return
    p = fillets([(s*.13, y, z-.006), (s*(x+.004), y, z-.006), (s*x, y, top)], .045, (4, 2)[l]); b.sweep(rrect(.022, .050, .009, 1), p, mat="plastic", color=BLACK, up=(0, 1, 0), smooth=60)
    if l == 0: b.sweep(rrect(.032, .060, .013, 1), [(s*x, y, top-.105), (s*x, y, top-.012)], mat="plastic", color=CHAR, up=(0, 1, 0), smooth=60); b.box(.004, .016, .020, (s*(x+.0165), y, top-.075), mat="plastic", color=GREY)
    body(b, .086, .245, [(.008, 0), (0, .010), (.002, .020), (.012, .025)] if l == 0 else [(.006, 0), (0, .014), (.010, .025)], .038, (3, 2)[l], (s*(x-.006), y-.012, top), mat="rubber", color="#232426")


def backframe(b, l, w, h, y, z, bow=.045, lean=9, lum=.022, mesh="#202225", frame=BLACK, r=.075):
    """메시 등판: 사출 테두리와 그물 천. 가운데가 뒤로 휘고 허리에서 앞으로 나온다. (y, z) 는 등판 밑변. 돌려주는 것은 등판 면의 함수"""
    ta = math.tan(rad(lean)); f = lambda x, t: (x*(1-.10*max(0, .5-t)-.06*max(0, t-.55)), y+ta*t*h-lum*math.exp(-((t-.28)/.22)**2)+.020*max(0, t-.7)-bow*(2*x/w)**2+bow*.75, z+t*h)
    m = (7, 4, 2)[l]; o = []; q = r if l < 2 else r*.75
    for (cx, cz, a), kk in zip(((w/2-q, h-q, 0), (-w/2+q, h-q, 90), (-w/2+q, q, 180), (w/2-q, q, 270)), ((3, 2, 1)[l],)*4):
        k = (3, 2, 1)[l]; e = [(cx+q*cos(rad(a+90*i/k)), cz+q*sin(rad(a+90*i/k))) for i in range(k+1)]; o += e; g = (-sin(rad(a+90)), cos(rad(a+90))); L = (w if a in (0, 180) else h)-2*q
        o += [(e[-1][0]+g[0]*L*i/kk, e[-1][1]+g[1]*L*i/kk) for i in range(1, kk)]
    path = [f(x, zz/h) for x, zz in o]
    b.sweep(rrect(.017, .030, .006, 1) if l == 0 else [(-.008, -.013), (.008, -.013), (.008, .013), (-.008, .013)], path, loop=True, mat="plastic", color=frame, up=(0, -1, .1), smooth=60)
    xs, zs = lines(w-.012, (6, 3, 2)[l]), [(.006+(h-.012)*j/m)/h for j in range(m+1)]; c = r*.26; k = len(xs)
    pt = lambda i, j: f(xs[i]+(c if i == 0 else -c if i == k-1 else 0)*(j in (0, m)), zs[j]+(c if j == 0 else -c if j == m else 0)/h*(i in (0, k-1)))  # 둥근 귀
    if l == 0:
        for i in range(k-1):
            for j in range(m): b.quad(pt(i, j), pt(i+1, j), pt(i+1, j+1), pt(i, j+1), "photo", mesh, U["mesh"], True)
    else:
        V = [pt(i, j) for j in range(m+1) for i in range(k)]; F = [[j*k+i, j*k+i+1, (j+1)*k+i+1, (j+1)*k+i] for j in range(m) for i in range(k-1)]; b.raw(V, F, "fabric", shade(mesh, 1.25), 70); b.raw(V, [g[::-1] for g in F], "fabric", shade(mesh, 1.25), 70)
    return f


@P("indoor", "chair-mesh", "M", tint="방석 천 #2f3236(검정), #3d4a5c(남색), #6d7175(회색)", use="바퀴 의자. 책상 앞에서 yaw 를 조금씩 돌린다")
def _(b, l):
    """메시 등받이 사무 의자: 오발 바퀴 받침 지름 0.64, 가스 기둥, 천 방석 0.49 x 0.47(높이 0.46), 그물 등판과 허리 받침, T 자 팔걸이"""
    star(b, .285, a0=-90); gas(b, l); under(b, l); seatpad(b, l, .49, .47, .418, h=.046)
    f = backframe(b, l, .455, .50, .235, .475)
    if l < 2:  # 등판을 받치는 뼈대: 밑에서 뒤로 돌아 허리까지
        p = fillets([(0, .10, .402), (0, .300, .400), (0, .296, .56), (0, .304, .690)], .07, (3, 2)[l]); b.sweep(rrect(.070, .020, .007, 1) if l == 0 else [(-.035, -.010), (.035, -.010), (.035, .010), (-.035, .010)], p, mat="plastic", color=BLACK, up=(0, -1, .2), smooth=60)
        g = [f(x, .29) for x in lines(.40, (6, 2)[l])]; b.sweep([(-.006, -.030), (.006, -.030), (.006, .030), (-.006, .030)], [(x, y+.020, z) for x, y, z in g], mat="plastic", color=CHAR, up=(0, 0, 1), smooth=60)
        for s in (-1, 1): b.sweep([(-.006, -.012), (.006, -.012), (.006, .012), (-.006, .012)], [(0, .305, .668), (s*.13, .312, .728), (s*.214, f(s*.214, .62)[1]+.014, .785)], mat="plastic", color=BLACK, up=(0, 0, 1), smooth=60)
    else: b.box(.06, .02, .24, (0, .285, .40), mat="plastic", color=BLACK)
    for s in (-1, 1): arm_t(b, l, s)


# ── 강의실 ─────────────────────────
def tube_frame(b, l, xf, xb, yf, yb, yt, z, zt, r=.011, color="#a4a8ab", mat="panel"):
    """옆틀 둘: 앞다리에서 앉음판 밑을 지나 뒤로, 뒷다리는 등받이까지 한 줄로 올라간다"""
    for s in (-1, 1):
        bent(b, [(s*xf, yf-.022, .010), (s*(xf-.012), yf, z), (s*(xb-.004), yb-.012, z)], r, mat, color, fillet=.045)
        bent(b, [(s*xb, yb+.075, .010), (s*xb, yb, z+.01), (s*xb, yt, zt)], r, mat, color, fillet=.10)
        foot(b, (s*xf, yf-.022, 0), r+.003, .022); foot(b, (s*xb, yb+.075, 0), r+.003, .022)


def tablet_plate(b, l, z, t=.016, color="#cbbb9d"):
    """필기판: 오른팔을 얹는 좁은 쪽에서 앞으로 넓어진다"""
    P_ = [(.170, .115), (.285, .115), (.330, .070), (.335, -.300), (.300, -.345), (-.060, -.345), (-.105, -.300), (-.105, -.130), (-.070, -.090), (.105, -.080), (.150, -.030)]
    if l == 2: P_ = [(.160, .115), (.335, .115), (.335, -.345), (-.105, -.345), (-.105, -.090), (.130, -.080)]
    if l == 0: P_ = [p[1:] for p in fillets([(0, x, y) for x, y in P_], .03, 2, loop=True)]
    n = len(P_); A = sum(P_[i][0]*P_[(i+1) % n][1]-P_[(i+1) % n][0]*P_[i][1] for i in range(n)); P_ = P_ if A > 0 else P_[::-1]
    c = np.mean(P_, 0); ins = [(x+(c[0]-x)*.006, y+(c[1]-y)*.006) for x, y in P_]; lv = [(P_, 0), (P_, t-.0014), (ins, t)] if l == 0 else [(P_, 0), (P_, t)]
    for i in range(len(lv)-1): b.raw([(x, y, z+lv[i][1]) for x, y in lv[i][0]]+[(x, y, z+lv[i+1][1]) for x, y in lv[i+1][0]], [[j, (j+1) % n, n+(j+1) % n, n+j] for j in range(n)], "plastic", "#4a4c4e", 50)
    b.raw([(x, y, z+t) for x, y in lv[-1][0]], [list(range(n))], "wood", color, 50); b.raw([(x, y, z) for x, y in P_], [list(range(n))[::-1]], "plastic", "#6d6f70", 50)


def shell_back(b, l, w, h, y, z, t=.006, bow=.030, lean=10, color=TINT, r=.05, slot=True):
    """사출 등판 한 장"""
    ta = math.tan(rad(lean)); fn = lambda x, zz: (x, y+ta*zz-.010*math.exp(-((zz/h-.25)/.3)**2)-bow*(2*x/w)**2+bow, z+zz)
    xs = grid(w, (7, 4, 2)[l], r if l < 2 else 0, l == 0); zs = grid(h, (3, 3, 1)[l], r if l < 2 else 0, l == 0, True); skip = []
    if l == 0 and slot: zs = [0, r*.38, r, h*.62, h*.62+.026, h-r*.38, h]; skip = [(i, 3) for i in range(3, len(xs)-4)]
    shell(b, fn, xs, zs, t, "plastic", color, skip=skip, rim=shade(color, .9), back=shade(color, .92), round=(r, r))


def shell_seat(b, l, w, d, y, z, t=.006, dish=.012, fall=.026, up=.022, color=TINT, r=.06):
    """사출 좌판 한 장: 가운데가 꺼지고 앞은 내려가고 뒤는 올라간다"""
    fn = lambda x, yy: (x, y+yy, z-dish*(1-(2*x/w)**2)*(1-(2*yy/d)**2)+.004*(2*x/w)**2-fall*max(0, -(2*yy/d)-.45)**2/.3+up*max(0, 2*yy/d-.5)**2/.25)
    shell(b, fn, grid(w, (6, 4, 2)[l], r if l < 2 else 0, l == 0), grid(d, (6, 5, 2)[l], r if l < 2 else 0, l == 0), t, "plastic", color, rim=shade(color, .9), back=shade(color, .85), round=(r, r))


def tablet_chair(b, l, down):
    fr = "#9da2a5"; tube_frame(b, l, .235, .215, -.215, .175, .262, .405, .775, color=fr)
    if l < 2:
        for y in (-.150, .110): rod(b, (-.222, y, .405), (.222, y, .405), .0095, color=fr, caps=False)
    shell_seat(b, l, .435, .430, -.020, .432); shell_back(b, l, .425, .265, .222, .520, lean=11)
    if l < 2:  # 책 바구니: 앉음판 밑 철선
        zb = .215; w = "#a9adb0"
        for y, x in ((-.165, .205), (.165, .198)): bent(b, [(-x, y, .400), (-x, y, zb), (x, y, zb), (x, y, .400)], .004, "chrome", w, (6, 4)[l], .02, up=(0, 1, 0))
        k = (9, 5)[l]
        for i in range(k): x = -.185+.37*i/(k-1); rod(b, (x, -.165, zb+.004), (x, .165, zb+.004), .0024 if l == 0 else .003, (5, 3)[l], "chrome", w, False)
        rod(b, (-.205, 0, zb), (.205, 0, zb), .003, (5, 3)[l], "chrome", w, False)
    # 필기판 받침: 오른쪽 앞에서 올라온 관, 경첩
    bent(b, [(.223, .02, .405), (.292, .02, .425), (.292, -.02, .690)], .0125, "panel", fr, fillet=.05, up=(0, 1, 0)); z = .702
    if l == 0: b.cyl(.017, .060, (.292, -.052, z-.012), (-90, 0, 0), "plastic", CHAR, 10); b.box(.050, .19, .006, (.262, -.10, z-.004), mat="panel", color=fr, bevel=.001); [dome(b, (.262, y, z-.004), "-z", .006, .003) for y in (-.17, -.10, -.03)]
    if down:
        with b.at((.330, -.02, .690), (0, 95, 0)):
            with b.at((-.335, 0, 0)): tablet_plate(b, l, 0)
    else: tablet_plate(b, l, z+.002)


@P("indoor", "chair-tablet", "M", tint="앉음판과 등판 #3f5f86(파랑), #5b6063(회색), #a8322c(빨강)", use="앞줄과 0.90m 안팎 간격으로 줄지어 놓는다")
def _(b, l):
    """강의실 수강 의자: 22mm 강관 다리, 사출 앉음판과 등판, 책 바구니, 오른쪽에 펼친 필기판(높이 0.72)"""
    tablet_chair(b, l, False)


# ── 식당 ─────────────────────────
@P("indoor", "chair-stack", "S", tint="앉음판 #e8e6df(흰색), #d98a3a(주황), #6f8f5e(연두), #3f5f86(파랑)", use="쌓아 두려면 앞으로 0.03, 위로 0.075 씩 옮겨 겹친다")
def _(b, l):
    """식당 플라스틱 의자: 한 장으로 굽은 사출 앉음판(두께 5mm, 등에 손잡이 구멍), 19mm 크롬 관 다리"""
    prof, L = path_xy([(-.232, .424), (-.205, .446), (.02, .440), (.185, .432), (.262, .800)], .10, 6); W = curve([(0, .405), (.10, .435), (.35, .430), (.48, .405), (.62, .415), (L, .375)])
    def fn(x, s):
        w = float(W(s)); u = 2*x; y, z = prof(s); y2, z2 = prof(s+.002); y1, z1 = prof(s-.002); d = Vector((0, y2-y1, z2-z1)).normalized(); n = Vector((0, -d.z, d.y)); up = smoothstep(.34, .52, s)
        k = .013*(1-up)*(u*u-.55)*min(1, max(0, s/.10))+.030*up*(u*u-.35); return (x*w, y+n.y*k, z+n.z*k)
    xs = [-.5, -.45, -.37, -.25, -.13, 0, .13, .25, .37, .45, .5] if l == 0 else [-.5, -.37, -.0, .37, .5] if l == 1 else [-.5, 0, .5]
    a = [0, .025, .06, .12, .21, .30, .375, .425, .475, .54, .66, L-.105, L-.066, L-.045, L-.020, L] if l == 0 else [0, .06, .22, .37, .43, .50, .66, L-.055, L] if l == 1 else [0, .30, .46, L]
    shell(b, fn, xs, a, .005, "plastic", TINT, skip=[(4, 12), (5, 12)] if l == 0 else [], back="@#f0f0f0", rim="@#f4f4f4", round=((.13, .06), (.13, .055)) if l < 2 else (0, 0)); c = "#c3c7c9"
    for s in (-1, 1): bent(b, [(s*.232, -.228, .010), (s*.196, -.185, .424), (s*.190, .130, .417), (s*.222, .262, .010)], .0095, "chrome", c, fillet=.040); foot(b, (s*.232, -.228, 0), .0125, .020); foot(b, (s*.222, .262, 0), .0125, .020)
    if l < 2:
        for y in (-.130, .085): rod(b, (-.193, y, .4195), (.193, y, .4195), .0085, (8, 5)[l], "chrome", c, False)
    if l == 0: [b.box(.030, .034, .012, (s*.150, y, .4225), mat="plastic", color=CHAR, bevel=.002) for y in (-.130, .085) for s in (-1, 1)]

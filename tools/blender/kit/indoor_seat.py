"""실내 묶음 indoor: 앉는 것. 앉는 사람은 앞(-Y)을 본다. 앉음판 높이는 0.43~0.46m."""
from indoor_lib import *
from indoor_atlas import UV
U = UV["indoor"]


# ── 사무 의자 ─────────────────────────
def gas(b, l, z0=.10, z1=.405, r=.025, c=CHAR):
    """가스 기둥: 겉통과 크롬 속통"""
    if l == 2: b.cyl(r*.9, z1-z0, (0, 0, z0), mat="plastic", color=c, n=5, caps="none"); return
    b.lathe([(r, z0), (r, z0+(z1-z0)*.62), (r*.62, z0+(z1-z0)*.64)], (12, 7)[l], mat="plastic", color=c, caps="none"); b.lathe([(r*.56, z0+(z1-z0)*.62), (r*.56, z1)], (10, 5)[l], mat="chrome", color="#aeb2b5", caps="none")


def under(b, l, z=.392):
    """앉음판 밑 장치: 각진 철함, 오른쪽 높이 손잡이, 앞 돌림쇠"""
    if l == 2: b.box(.16, .22, .035, (0, .01, z), mat="plastic", color=BLACK, open="+z"); return
    b.prism([(-.075, -.105), (.075, -.105), (.085, .10), (.055, .145), (-.055, .145), (-.085, .10)], .036, (0, 0, z), mat="plastic", color=BLACK, bevel=.004 if l == 0 else 0)
    if l == 0:
        rod(b, (-.07, -.03, z+.014), (-.235, -.055, z+.012), .0045, 6, "chrome", "#8f9396"); b.box(.052, .024, .009, (-.248, -.057, z+.007), (0, 0, 8), "plastic", BLACK, .003); b.cyl(.021, .05, (0, -.105, z+.018), (90, 0, 0), "plastic", BLACK, 10, bevel=.004)


def seatpad(b, l, w, d, z, color=TINT, h=.052, r=(.075, .055), pan=True, y=0., drop=.030, dish=.010):
    """천 방석: 앞이 둥글게 내려가고 가운데가 조금 꺼진다. 밑은 사출 받침"""
    def f(x, yy, zz):
        t = max(0., -(yy-y)/(d/2)-.45)/.55; s = max(0., (yy-y)/(d/2)-.55)/.45; k = max(0., 1-(2*x/w)**2)*max(0., 1-(2*(yy-y)/d)**2); return x, yy+.004*t, zz-drop*t*t+.012*s*s-dish*k*(1 if zz > z+h*.6 else .3)
    with warp(b, f):
        if pan: body(b, w-.030, d-.030, [(.020, z-.014), (0, z-.004), (0, z+.004)] if l < 2 else [(.01, z-.012), (0, z)], r, (3, 2, 1)[l], (0, y, 0), mat="plastic", color=BLACK, caps="bottom")
        cushion(b, w, d, h, (0, y, z), r, (3, 2, 1)[l], color=color, crown=.008)


def arm_t(b, l, s, z=.40, top=.635, x=.285, y=.0, c=BLACK):
    """T 자 팔걸이: 앉음판 밑에서 나온 받침, 납작한 기둥, 폭 85mm 팔받침"""
    if l == 2: b.box(.030, .05, top-z, (s*x, y, z), mat="plastic", color=c, open="+z-z"); b.box(.080, .235, .024, (s*(x-.008), y-.01, top), mat="rubber", color="#232426"); b.box(.10, .05, .018, (s*(x-.05), y, z-.004), mat="plastic", color=c); return
    p = fillets([(s*.13, y, z-.006), (s*(x+.004), y, z-.006), (s*x, y, top)], .045, (4, 2)[l]); b.sweep(rrect(.022, .050, .009, 1), p, mat="plastic", color=c, up=(0, 1, 0), smooth=60)
    if l == 0: b.sweep(rrect(.032, .060, .013, 1), [(s*x, y, top-.105), (s*x, y, top-.012)], mat="plastic", color=shade(c, .92), up=(0, 1, 0), smooth=60); b.box(.004, .016, .020, (s*(x+.0165), y, top-.075), mat="plastic", color=GREY)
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
    xs, zs = lines(w-.012, (6, 3, 2)[l]), [(.006+(h-.012)*j/m)/h for j in range(m+1)]; c = r*(.26, .13, .06)[l]; k = len(xs)
    pt = lambda i, j: f(xs[i]+(c if i == 0 else -c if i == k-1 else 0)*(j in (0, m)), zs[j]+(c if j == 0 else -c if j == m else 0)/h*(i in (0, k-1)))  # 둥근 귀
    if l == 0:
        for i in range(k-1):
            for j in range(m): b.quad(pt(i, j), pt(i+1, j), pt(i+1, j+1), pt(i, j+1), "photo", mesh, U["mesh"], True)
    else:
        V = [pt(i, j) for j in range(m+1) for i in range(k)]; F = [[j*k+i, j*k+i+1, (j+1)*k+i+1, (j+1)*k+i] for j in range(m) for i in range(k-1)]; b.raw(V, F, "fabric", shade(mesh, 1.25), 70); b.raw(V, [g[::-1] for g in F], "fabric", shade(mesh, 1.25), 70)
    return f


@P("indoor", "chair-mesh", "M", tint="틀, 팔걸이, 바퀴 받침 #1e1f21(검정), #eeeeeb(흰색), #8d9194(회색)", use="바퀴 의자. 책상 앞에서 yaw 를 조금씩 돌린다")
def _(b, l):
    """메시 등받이 사무 의자: 오발 바퀴 받침 지름 0.64, 가스 기둥, 먹색 천 방석 0.49 x 0.47(높이 0.46), 그물 등판과 허리 받침, T 자 팔걸이"""
    c = TINT; star(b, .285, a0=-90, color=c); gas(b, l, c=c); under(b, l); seatpad(b, l, .49, .47, .418, h=.046, color="#2b2d31")
    f = backframe(b, l, .455, .50, .235, .475, mesh="#33363a", frame=c)
    if l < 2:  # 등판을 받치는 뼈대: 밑에서 뒤로 돌아 허리까지
        p = fillets([(0, .10, .402), (0, .300, .400), (0, .296, .56), (0, .304, .690)], .07, (3, 2)[l]); b.sweep(rrect(.070, .020, .007, 1) if l == 0 else [(-.035, -.010), (.035, -.010), (.035, .010), (-.035, .010)], p, mat="plastic", color=c, up=(0, -1, .2), smooth=60)
        g = [f(x, .29) for x in lines(.40, (6, 2)[l])]; b.sweep([(-.006, -.030), (.006, -.030), (.006, .030), (-.006, .030)], [(x, y+(.020, .034, 0)[l], z) for x, y, z in g], mat="plastic", color=shade(c, .92), up=(0, 0, 1), smooth=60)
        for s in (-1, 1): b.sweep([(-.006, -.012), (.006, -.012), (.006, .012), (-.006, .012)], [(0, (.305, .318, 0)[l], .668), (s*.13, (.312, .322, 0)[l], .728), (s*.214, f(s*.214, .62)[1]+.014, .785)], mat="plastic", color=c, up=(0, 0, 1), smooth=60)
    else: b.box(.06, .02, .24, (0, .318, .40), mat="plastic", color=c)
    for s in (-1, 1): arm_t(b, l, s, c=c)


# ── 강의실 ─────────────────────────
def tube_frame(b, l, xf, xb, yf, yb, yt, z, zt, r=.011, color="#a4a8ab", mat="panel"):
    """옆틀 둘: 앞다리에서 앉음판 밑을 지나 뒤로, 뒷다리는 등받이까지 한 줄로 올라간다"""
    for s in (-1, 1):
        bent(b, [(s*xf, yf-.022, .010), (s*(xf-.012), yf, z), (s*(xb-.004), yb-.012, z)], r, mat, color, fillet=.045)
        bent(b, [(s*xb, yb+.075, .010), (s*xb, yb, z+.01), (s*xb, yt, zt)], r, mat, color, fillet=.10)
        foot(b, (s*xf, yf-.022, 0), r+.003, .022); foot(b, (s*xb, yb+.075, 0), r+.003, .022)


def tablet_plate(b, l, z, t=.016, color="#c4c1b8"):
    """필기판: 오른팔을 얹는 좁은 쪽에서 앞으로 넓어진다"""
    P_ = [(.170, .115), (.285, .115), (.330, .070), (.335, -.300), (.300, -.345), (-.060, -.345), (-.105, -.300), (-.105, -.130), (-.070, -.090), (.105, -.080), (.150, -.030)]
    if l == 2: P_ = [(.160, .115), (.335, .115), (.335, -.345), (-.105, -.345), (-.105, -.090), (.130, -.080)]
    if l == 0: P_ = [p[1:] for p in fillets([(0, x, y) for x, y in P_], .03, 2, loop=True)]
    n = len(P_); A = sum(P_[i][0]*P_[(i+1) % n][1]-P_[(i+1) % n][0]*P_[i][1] for i in range(n)); P_ = P_ if A > 0 else P_[::-1]
    c = np.mean(P_, 0); ins = [(x+(c[0]-x)*.006, y+(c[1]-y)*.006) for x, y in P_]; lv = [(P_, 0), (P_, t-.0014), (ins, t)] if l == 0 else [(P_, 0), (P_, t)]
    for i in range(len(lv)-1): b.raw([(x, y, z+lv[i][1]) for x, y in lv[i][0]]+[(x, y, z+lv[i+1][1]) for x, y in lv[i+1][0]], [[j, (j+1) % n, n+(j+1) % n, n+j] for j in range(n)], "plastic", "#4a4c4e", 50)
    b.raw([(x, y, z+t) for x, y in lv[-1][0]], [list(range(n))], "plastic", color, 50); b.raw([(x, y, z) for x, y in P_], [list(range(n))[::-1]], "plastic", "#6d6f70", 50)


def slot(b, fn, x0, s0, x1, s1, t):
    """보통 단계의 가짜 구멍: 판 앞뒤에 1mm 띄운 어두운 면"""
    P_ = [Vector(fn(x, s)) for x, s in ((x0, s0), (x1, s0), (x1, s1), (x0, s1))]; n = (P_[1]-P_[0]).cross(P_[3]-P_[0]).normalized(); b.raw([(p+n*.001)[:] for p in P_], [[0, 1, 2, 3]], "dark", "#4a4c4e"); b.raw([(p-n*(t+.001))[:] for p in P_], [[3, 2, 1, 0]], "dark", "#4a4c4e")


def shell_back(b, l, w, h, y, z, t=.006, bow=.030, lean=10, color=TINT, r=.05, slot_=True):
    """사출 등판 한 장"""
    ta = math.tan(rad(lean)); fn = lambda x, zz: (x, y+ta*zz-.010*math.exp(-((zz/h-.25)/.3)**2)-bow*(2*x/w)**2+bow, z+zz)
    xs = grid(w, (7, 4, 2)[l], r if l < 2 else 0, l == 0); zs = grid(h, (3, 3, 1)[l], r if l < 2 else 0, l == 0, True); skip = []
    if l == 0 and slot_: zs = [0, r*.38, r, h*.62, h*.62+.026, h-r*.38, h]; skip = [(i, 3) for i in range(3, len(xs)-4)]
    shell(b, fn, xs, zs, t, "plastic", color, skip=skip, rim=shade(color, .9), back=shade(color, .92), round=(r, r)); l == 1 and slot_ and slot(b, fn, -w*.21, h*.62, w*.21, h*.62+.026, t)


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
    with b.at((0, 0, 0), (0, 0, 0), (-1, 1, 1)):  # 필기판과 받침: 앉은 사람의 오른손 쪽(-x)
        bent(b, [(.223, .02, .405), (.292, .02, .425), (.292, -.02, .690)], .0125, "panel", fr, fillet=.05, up=(0, 1, 0)); z = .702
        if l == 0: b.cyl(.017, .060, (.292, -.052, z-.012), (-90, 0, 0), "plastic", CHAR, 10); b.box(.050, .19, .006, (.262, -.10, z-.004), mat="panel", color=fr, bevel=.001); [dome(b, (.262, y, z-.004), "-z", .006, .003) for y in (-.17, -.10, -.03)]
        if down:
            with b.at((.322, -.02, .690), (0, -86, 0)):
                with b.at((-.335, 0, 0)): tablet_plate(b, l, 0)
        else: tablet_plate(b, l, z+.002)


@P("indoor", "chair-tablet", "M", tint="앉음판과 등판 #3f5f86(파랑), #5b6063(회색), #a8322c(빨강)", use="앞줄과 0.90m 안팎 간격으로 줄지어 놓는다")
def _(b, l):
    """강의실 수강 의자: 22mm 강관 다리, 사출 앉음판과 등판, 책 바구니, 앉은 사람의 오른손 쪽(-x)에 펼친 필기판(높이 0.72)"""
    tablet_chair(b, l, False)


@P("indoor", "chair-tablet-down", "M", tint="chair-tablet 과 같다", use="필기판을 접어 옆에 내린 것. 빈 자리에 섞어 쓴다")
def _(b, l):
    """강의실 수강 의자, 필기판을 접어 오른손 쪽(-x) 옆에 내린 것"""
    tablet_chair(b, l, True)


@P("indoor", "chair-class", "M", tint="방석 천 #3a4656(남색), #5f6467(회색), #2c2e31(검정), #7a3b3a(자주)", use="바퀴 달린 강의실 의자. 책상 앞에 두 개씩, yaw 를 조금씩 다르게")
def _(b, l):
    """강의용 메시 의자: 팔걸이 없는 회색 관 다리 넷과 바퀴, 천 방석 0.46 x 0.44, 검은 그물 등판. 0.55 x 0.57 x 0.85"""
    fr = "#8f9497"; r = .0115
    for s in (-1, 1):
        bent(b, [(s*.245, -.205, .066), (s*.232, -.165, .392), (s*.222, .150, .398), (s*.214, .232, .56), (s*.210, .262, .80)], r, "panel", fr, fillet=.05, seg=(3, 1, 0)[l]); bent(b, [(s*.226, .02, .394), (s*.245, .215, .066)], r, "panel", fr)
        for y in (-.205, .215): caster(b, (s*.245, y, 0), 20+s*40+y*300, .023, .016, .006, hood=l == 0)
    if l < 2: [rod(b, (-.228, y, .392), (.228, y, .392), .009, color=fr, caps=False) for y in (-.12, .11)]
    seatpad(b, l, .455, .440, .402, h=.040, r=(.07, .05), y=-.015, pan=True); backframe(b, l, .425, .345, .205, .500, bow=.035, lean=10, lum=.012, mesh="#26282b", frame="#1f2022", r=.06)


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
    shell(b, fn, xs, a, .005, "plastic", TINT, skip=[(4, 12), (5, 12)] if l == 0 else [], back="@#f0f0f0", rim="@#f4f4f4", round=((.13, .06), (.13, .055)) if l < 2 else (0, 0)); c = "#c3c7c9"; l == 1 and slot(b, fn, -.13, L-.066, .13, L-.045, .005)
    for s in (-1, 1): bent(b, [(s*.232, -.228, .010), (s*.196, -.185, .424), (s*.190, .130, .417), (s*.222, .262, .010)], .0095, "chrome", c, fillet=.040); foot(b, (s*.232, -.228, 0), .0125, .020); foot(b, (s*.222, .262, 0), .0125, .020)
    if l < 2:
        for y in (-.130, .085): rod(b, (-.193, y, .4195), (.193, y, .4195), .0085, (8, 5)[l], "chrome", c, False)
    if l == 0: [b.box(.030, .034, .012, (s*.150, y, .4225), mat="plastic", color=CHAR, bevel=.002) for y in (-.130, .085) for s in (-1, 1)]


def round_shell(b, l, w, prof, L, W, dish=.014, wing=.038, t=.006, r=((.16, .07), (.18, .09)), z0=0.):
    """팔걸이 없는 바구니꼴 앉음판: 옆이 말려 올라간다"""
    def fn(x, s):
        k = float(W(s)); u = 2*x; y, z = prof(s); y2, z2 = prof(s+.02); y1, z1 = prof(s-.02); d = Vector((0, y2-y1, z2-z1)).normalized(); n = Vector((0, -d.z, d.y)); m = math.exp(-((s-.47)/.22)**2); q = dish*(u*u-.5)+wing*m*abs(u)**2.6
        return (x*k, y+n.y*q, z+n.z*q)
    xs = [-.5, -.44, -.34, -.18, 0, .18, .34, .44, .5] if l == 0 else [-.5, -.34, 0, .34, .5] if l == 1 else [-.5, 0, .5]
    a = [0, .03, .07, .15, .25, .34, .41, .47, .53, .60, L-.09, L-.035, L] if l == 0 else [0, .07, .25, .38, .46, .56, L-.09, L] if l == 1 else [0, .30, .46, L]
    shell(b, fn, xs, a, t, "plastic", TINT, back="@#f2f2f2", rim="@#f6f6f6", round=r if l < 2 else (0, 0))


@P("indoor", "chair-cafe", "S", tint="앉음판 #efeeea(흰색), #2e3033(검정), #d8a63c(겨자), #7f9a8a(회녹)", use="카페, 휴게실, 작은 회의 탁자")
def _(b, l):
    """나무 다리 의자: 옆이 말린 사출 앉음판, 너도밤나무 다리 넷, 검은 쇠 버팀대"""
    prof, L = path_xy([(-.225, .428), (-.20, .448), (.02, .432), (.160, .430), (.225, .805)], .12, 6); round_shell(b, l, .46, prof, L, curve([(0, .40), (.12, .445), (.36, .455), (.50, .45), (.64, .43), (L, .33)]))
    n = (10, 6, 4)[l]; ft = [(s*.225, y, 0) for s in (-1, 1) for y in (-.225, .235)]; hd = [(s*.135, y, .405) for s in (-1, 1) for y in (-.125, .125)]
    for f, h in zip(ft, hd):
        d = (Vector(h)-Vector(f)); L_ = d.length; q = d.to_track_quat("Z", "Y").to_euler(); a = [math.degrees(v) for v in q]
        wlathe(b, [(.0105, 0), (.0135, L_*.35), (.0150, L_*.80), (.0140, L_)] if l < 2 else [(.0105, 0), (.0145, L_)], n, f, a, U["wood"], BEECH, "both" if l == 0 else "top", off=.1+.4*(f[0] > 0)); b.box(.030, .040, .024, (h[0]*.97, h[1]*.97, .398), mat="panel", color=BLACK, bevel=.003 if l == 0 else 0) if l < 2 else None
    if l < 2:
        p = [tuple(Vector(f).lerp(Vector(h), .66)) for f, h in zip(ft, hd)]; e = [tuple(Vector(f).lerp(Vector(h), .97)) for f, h in zip(ft, hd)]
        for i, j in ((0, 1), (1, 3), (3, 2), (2, 0)): rod(b, p[i], e[j], .0032, (6, 3)[l], "panel", BLACK, False); rod(b, p[j], e[i], .0032, (6, 3)[l], "panel", BLACK, False)


@P("indoor", "chair-mono", "S", tint="한 덩어리 플라스틱 #f1f1ee(흰색), #3f6f5a(녹색), #a8493a(벽돌)", use="합주실, 야외 행사")
def _(b, l):
    """한 덩어리 플라스틱 팔걸이 의자: 등받이 세로 틈, 넓은 팔걸이, ㄱ자 단면 다리. 0.56 x 0.54 x 0.80"""
    c = TINT; e = "@#e4e4e4"; t = .0045
    seat = lambda x, y: (x*(1+.10*(-y/.42)), y-.02, .425-.014*(1-(2*x/.43)**2)*(1-(2*y/.42)**2)-.020*max(0, -y/.21-.5)**2/.25+.006*(2*x/.43)**2)
    shell(b, seat, grid(.43, (6, 4, 2)[l], .05 if l < 2 else 0), grid(.42, (6, 4, 2)[l], .04 if l < 2 else 0), t, "plastic", c, rim=e, back=e, round=(.05, .04))
    ta = math.tan(rad(15)); fn = lambda x, z: (x*(1+.05*z/.40), .185+ta*z-.040*(2*x/.44)**2+.030, .415+z); xs = [-.22, -.165, -.135, -.115, -.085, -.065, -.035, -.015, .015, .035, .065, .085, .115, .135, .165, .22] if l == 0 else grid(.44, (4, 2)[l-1]); zs = [0, .07, .30, .345, .375] if l == 0 else [0, .30, .375] if l == 1 else [0, .375]
    shell(b, fn, xs, zs, t, "plastic", c, skip=[(i, 1) for i in (2, 4, 6, 8, 10, 12)] if l == 0 else [], rim=e, back=e, round=((0, 0), (.055, .075)) if l < 2 else (0, 0)); l == 1 and [slot(b, fn, x-.012, .075, x+.012, .30, t) for x in (-.125, -.075, -.025, .025, .075, .125)]
    for s in (-1, 1):
        # 팔걸이: 앞다리에서 솟아 등판 옆으로
        p = spline([(s*.245, -.215, .40), (s*.262, -.205, .600), (s*.266, -.130, .638), (s*.262, .05, .640), (s*.236, .245, .640)], (4, 2, 1)[l]); b.sweep([(-.027, -.003), (.027, -.003), (.024, .003), (-.024, .003)], p, mat="plastic", color=c, up=(0, -.5, 1), smooth=60)
        for y0, y1, x0, x1 in ((-.215, -.255, .232, .262), (.190, .255, .212, .236)):  # ㄱ자 다리
            q = 1 if y0 < 0 else -1; V = [(s*(x0-.040), y0, .418), (s*x0, y0, .418), (s*x0, y0+q*.045, .418), (s*(x1-.022), y1, 0), (s*x1, y1, 0), (s*x1, y1+q*.026, 0)]; F = [[0, 1, 4, 3], [1, 2, 5, 4]]; f = [g if (s*q > 0) else g[::-1] for g in F]; b.raw(V, f, "plastic", c, 30); b.raw(V, [g[::-1] for g in f], "plastic", e, 30)


# ── 도서관 ─────────────────────────
@P("indoor", "chair-lib", "S", tint="나무 #c79c69(너도밤나무), #a97a49(참나무), #6e4a30(짙은 나무)", use="열람 책상 앞. 자리 폭 0.60~0.90")
def _(b, l):
    """도서관 나무 의자: 통나무 뼈대, 휜 등받이 두 단, 먹색 인조가죽 방석. 0.46 x 0.52 x 0.82"""
    c = TINT; q = .004 if l == 0 else 0; g = U["wood"]; pf = lambda w, h: [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)] if not q else [(-w/2+q, -h/2), (w/2-q, -h/2), (w/2, -h/2+q), (w/2, h/2-q), (w/2-q, h/2), (-w/2+q, h/2), (-w/2, h/2-q), (-w/2, -h/2+q)]
    for s in (-1, 1):
        wsweep(b, pf(.026, .038), fillets([(s*.200, .245, 0), (s*.200, .185, .43), (s*.196, .268, .82)], .25, (3, 1, 0)[l]), g, c, (0, 1, 0), off=.12+.3*(s > 0))
        wbar(b, (s*.200, -.215, 0), (s*.196, -.205, .425), .032, .032, g, c, (0, 1, 0), bev=q, off=.35-.2*(s > 0)); wbar(b, (s*.199, -.195, .395), (s*.199, .180, .395), .020, .055, g, c, caps=False, off=.4); l < 2 and wbar(b, (s*.200, -.200, .170), (s*.200, .215, .170), .016, .026, g, c, caps=False, off=.2)
    wbar(b, (-.185, -.206, .395), (.185, -.206, .395), .018, .055, g, c, caps=False, off=.05); wbar(b, (-.185, .188, .395), (.185, .188, .395), .018, .055, g, c, caps=False, off=.3)
    if l < 2: wbar(b, (-.188, .010, .170), (.188, .010, .170), .016, .026, g, c, caps=False, off=.5)
    cushion(b, .425, .415, .034, (0, -.008, .421), (.035, .020), (3, 2, 1)[l], color="#33302e", mat="rubber", crown=.010, soft=.014)
    for z, h, y in ((.755, .092, .250), (.605, .046, .214)):  # 등받이 널: 뒤로 살짝 휜다
        k = (6, 3, 1)[l]; X = lines(.374, k); bw = lambda x: .022*(1-(x/.187)**2)
        wsweep(b, pf(.016, h), [(x, y+bw(x), z) for x in X], g, c, (0, .2, 1), False, off=.1 if h > .06 else .45)


# ── 스툴 ─────────────────────────
@P("indoor", "stool-bar", "S", tint="앉음판 #c79c69(나무), #2e3033(검정), #efeeea(흰색)", use="높은 탁자(1.05m)나 창가 선반 앞")
def _(b, l):
    """바 스툴: 높이 0.75, 살짝 꺼진 둥근 앉음판 지름 0.36, 검은 16mm 쇠다리와 발걸이 고리"""
    n = (20, 12, 7)[l]; H = .75; pr = [(.150, H-.030), (.176, H-.022), (.180, H-.012), (.175, H-.002), (.150, H), (.070, H-.007), (0, H-.009)] if l == 0 else [(.150, H-.030), (.180, H-.014), (.160, H), (0, H-.008)] if l == 1 else [(.17, H-.03), (.18, H-.004), (0, H-.004)]
    b.lathe(pr, n, mat="wood", color=TINT, caps="bottom"); c = "#26282a"; b.lathe([(.120, H-.036), (.120, H-.030)], n, mat="panel", color=c, caps="bottom") if l < 2 else None
    for i in range(4):
        a = rad(45+90*i); p0 = (.115*cos(a), .115*sin(a), H-.034); p1 = (.235*cos(a), .235*sin(a), .010); rod(b, p1, p0, .0085, (8, 5, 3)[l], "panel", c, False); l < 2 and foot(b, (p1[0], p1[1], 0), .0115, .016)
    m = (20, 11, 7)[l]; b.tube([(.192*cos(2*pi*i/m), .192*sin(2*pi*i/m), .270) for i in range(m)], .0075, (6, 4, 3)[l], "chrome", CHROME, loop=True)


@P("indoor", "stool-lab", "S", tint="앉음판 #26282a(검정), #2f4d78(파랑)", use="실험대 앞. 높이 0.58")
def _(b, l):
    """실험실 회전 의자: 등받이 없는 둥근 앉음판 지름 0.34, 크롬 오발과 발걸이 고리"""
    c = "#c9cdcf"; n = (18, 11, 7)[l]; H = .58
    star(b, .245, .062, c, "chrome", wheel=False, hub=.032, w0=.034, w1=.024)
    for i in range(5):
        a = rad(-90+72*i); l < 2 and b.cyl(.017, .044, (.245*cos(a), .245*sin(a), 0), mat="rubber", color=BLACK, n=(9, 5)[l], caps="top")
    b.lathe([(.024, .09), (.024, .34), (.015, .345), (.015, H-.075)], (12, 7, 5)[l], mat="chrome", color=c, caps="none"); b.lathe([(.085, H-.078), (.085, H-.070)], (12, 8, 5)[l], mat="panel", color=BLACK, caps="both")
    b.lathe([(.150, H-.070), (.166, H-.062), (.168, H-.050)], n, mat="chrome", color=c, caps="none") if l < 2 else None
    b.lathe([(.160, H-.070), (.171, H-.050), (.171, H-.022), (.160, H-.006), (.120, H+.001), (.05, H-.004), (0, H-.005)] if l == 0 else [(.160, H-.070), (.171, H-.024), (.150, H), (0, H-.004)] if l == 1 else [(.17, H-.07), (.17, H-.01), (0, H)], n, mat="rubber", color=TINT, caps="bottom")
    m = (20, 11, 7)[l]; b.tube([(.165*cos(2*pi*i/m), .165*sin(2*pi*i/m), .215) for i in range(m)], .008, (6, 4, 3)[l], "chrome", c, loop=True)
    if l < 2: [rod(b, (.022*cos(rad(90+120*i)), .022*sin(rad(90+120*i)), .215), (.160*cos(rad(90+120*i)), .160*sin(rad(90+120*i)), .215), .006, (6, 4)[l], "chrome", c, False) for i in range(3)]


# ── 접이 의자 ─────────────────────────
@P("indoor", "chair-fold", "S", tint="앉음판과 등판 #232527(검정), #6f7477(회색), #3a4a63(남색)", use="행사, 합주실. 접어 세운 것은 없다")
def _(b, l):
    """철제 접이 의자: 22mm 검은 관, 얇은 방석이 붙은 앉음판과 등판. 0.46 x 0.50 x 0.79"""
    c = "#26282a"; r = .0105
    bent(b, [(-.205, -.225, .012), (-.205, .150, .455), (-.205, .235, .785), (.205, .235, .785), (.205, .150, .455), (.205, -.225, .012)], r, "panel", c, fillet=.045, up=(1, 0, 0), seg=(3, 1, 0)[l])   # 등에서 앞발까지 한 줄
    for s in (-1, 1): rod(b, (s*.182, .235, .012), (s*.182, -.105, .425), r, color=c); foot(b, (s*.205, -.228, 0), .0135, .022); foot(b, (s*.182, .238, 0), .0135, .022)
    rod(b, (-.205, -.165, .083), (.205, -.165, .083), .008, color=c, caps=False); rod(b, (-.182, .180, .079), (.182, .180, .079), .008, color=c, caps=False)
    with warp(b, lambda x, y, z: (x, y, z-.012*(1-(x/.19)**2)*(z > .44)+.05*max(0, y-.06)*0)):
        slab(b, .375, .385, .012, (0, -.010, .432), (.05, .03), .002, (3, 2, 0)[l], mat="panel", color=c); cushion(b, .350, .360, .020, (0, -.010, .444), (.045, .03), (3, 2, 0)[l], mat="rubber", color=TINT, crown=.006, soft=.012, bottom=False)
    fn = lambda x, z: (x, .186+.262*z-.030*(2*x/.40)**2+.016, .600+z); shell(b, fn, grid(.396, (6, 4, 2)[l], .03 if l < 2 else 0), [0, .03, .125, .155] if l < 2 else [0, .155], .012, "rubber", TINT, back=c, rim=c, backmat="panel", round=(.03, .03))
    if l == 0: [b.cyl(.012, .010, (s*.196, .100, .400), (0, 90*s, 0), "stainless", STEEL, 8, caps="top") for s in (-1, 1)]


# ── 소파와 긴 의자 ─────────────────────────
def sofa(b, l, two):
    """각진 응접 소파: 몸통, 팔걸이, 등, 방석. 박음선과 크롬 발"""
    D = .74; c = TINT; ln = shade(c, .55); n = (3, 2, 0)[l]; r = .022; full = (0., 1.) if two else False; w = 0 if two else .80
    def pad(w_, d, z0, z1, at, stx, rr=r, crown=.004, sm=.014):  # 둘레 박음선이 있는 덩어리
        h = z1-z0; return cushion(b, w_, d, h, (at[0], at[1], z0), rr, n, color=c, crown=crown, soft=sm, stx=stx)
    pad(w-.02, D-.05, .105, .275, (0, .010), full, crown=0)                                     # 밑틀
    pad(w, .165, .105, .735, (0, D/2-.0825), full, .030, .006, .020)                             # 등
    for ax, s in ((0, 1), (1, -1)):
        if two: b.anchor(ax, 0, .5)
        cushion(b, .115, D-.150, .455, (s*.0575 if two else -s*.3425, -.075+.000, .105), .022, n, color=c, crown=.004, soft=.016)
        for y in (-D/2+.075, D/2-.075):
            x = s*.075 if two else -s*.325
            if l < 2: b.box(.040, .040, .100, (x, y, .006), mat="chrome", color=CHROME, bevel=.002 if l == 0 else 0, open="+z"); b.box(.044, .044, .006, (x, y, 0), mat="rubber", color=BLACK, open="+z")
            else: b.box(.04, .04, .11, (x, y, 0), mat="chrome", color=CHROME, open="+z-z")
    zs = [(0., .5, .115, -.0015), (.5, 1., .0015, -.115)] if two else [None]
    for q in zs:  # 앉는 방석
        d = D-.170
        if q: a0, a1, x0, x1 = q; cushion(b, x1-x0, d, .150, ((x0+x1)/2, -.085, .278), .030, n, color=c, crown=.016, soft=.026, stx=(a0, a1))
        else: cushion(b, .567, d, .150, (0, -.085, .278), .030, n, color=c, crown=.016, soft=.026)


@P("indoor-desk", "sofa-1", "M", tint="천 #5d6368(회색), #b5a58c(베이지), #394452(남색), #6d3f33(갈색)", use="낮은 탁자 table-low 와 함께")
def _(b, l):
    """1인 소파: 0.80 x 0.74 x 0.74, 앉음 높이 0.44, 테두리 박음선, 크롬 각발"""
    sofa(b, l, False)


@P("indoor-desk", "sofa-2", "M", nominal=(1.38, .2, 1), stretch="x", tint="sofa-1 과 같다", use="size[0] 1.30~1.70")
def _(b, l):
    """2인 소파: 방석 두 장, 폭 1.38"""
    sofa(b, l, True)


@P("indoor-desk", "bench-soft", "S", nominal=(1.8, .2, 1), stretch="x", tint="방석 #5d6368(회색), #7d5a3c(갈색), #3f5a52(녹색)", use="로비와 복도의 긴 의자. size[0] 1.2~2.4")
def _(b, l):
    """등받이 없는 긴 의자: 폭 0.45, 높이 0.43, 방석 두께 80mm, 크롬 각관 다리"""
    cushion(b, 0, .450, .080, (0, 0, .345), .018, (3, 2, 0)[l], color=TINT, crown=.010, soft=.018, stx=True); ext(b, [(-.205, .322), (.205, .322), (.205, .345), (-.205, .345)], "x", .02, -.02, (0, 0, .5), (1, 0, .5), "panel", BLACK)
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); x = s*.16; P_ = fillets([(x, -.185, .325), (x, -.185, .013), (x, .185, .013), (x, .185, .325)], .014, (2, 1, 0)[l]); b.sweep([(-.0125, -.0125), (.0125, -.0125), (.0125, .0125), (-.0125, .0125)], P_, mat="chrome", color=CHROME, up=(1, 0, 0), caps=False, smooth=30)


@P("indoor-desk", "pad", "XS", nominal=(1.2, .06, .45), stretch="xyz", tint="천", use="붙박이 긴 의자나 계단 좌석 위에. size [폭, 0, 깊이]. 원점은 밑면", ground=False)
def _(b, l):
    """긴 방석 한 장: 두께 60mm, 둘레 박음선. 폭과 깊이가 늘어난다"""
    b.anchor(.5, 0, .5); cushion(b, 0, 0, .055, (0, 0, 0), .020, (3, 2, 0)[l], color=TINT, crown=.006, soft=.016, stx=True, sty=True)


# ── 계단식 강의실 고정 의자 ─────────────────────────
def row_seat(b, l, down, soft):
    """바닥에 박은 외기둥 의자. 앉음판이 스스로 올라간다. soft 면 천 방석, 아니면 성형 합판"""
    g = "#54585b"; k = .0035 if l == 0 else 0; ply = "#c2a27a" if soft else TINT
    b.box(.150, .230, .010, (0, .085, 0), mat="panel", color=g, bevel=k*.5, open="-z"); b.box(.060, .090, .375, (0, .085, .008), mat="panel", color=g, bevel=k, open="-z+z")
    if l == 0: [dome(b, (x, y, .010), "+z", .008, .006) for x in (-.055, .055) for y in (-.005, .175)]
    b.box(.400, .055, .036, (0, .085, .375), mat="panel", color=g, bevel=k)                      # 가로대
    for s in (-1, 1):  # 옆 받침: 가로대에서 등판까지
        P_ = [(s*.196, .085, .392), (s*.196, .150, .415), (s*.196, .218, .60), (s*.196, .232, .66)]; b.sweep([(-.004, -.021), (.004, -.021), (.004, .021), (-.004, .021)], P_ if l < 2 else [P_[0], P_[2], P_[3]], mat="panel", color=g, up=(0, 1, 0), smooth=60)
        b.cyl(.021, .016, (s*.186, .070, .425), (0, 90*s, 0), "plastic", CHAR, (10, 6, 4)[l], caps="top")
    # 등판
    ta = math.tan(rad(13)); fn = lambda x, z: (x, .176+ta*z-.026*(2*x/.44)**2+.016-.008*math.exp(-((z-.10)/.08)**2), .505+z)
    xs = grid(.445, (6, 4, 2)[l], .035 if l < 2 else 0); zs = [0, .035, .14, .25, .345, .38] if l == 0 else [0, .035, .345, .38] if l == 1 else [0, .38]
    shell(b, fn, xs, zs, .011, "wood", ply, rim=shade(ply, .82), round=(.035, .035))
    seat = lambda x, y: (x, y, -.010*(1-(2*x/.43)**2)*(1-(2*(y+.20)/.40)**2)-.018*max(0, -(y+.20)/.20-.5)**2/.25)
    with b.at((0, .070, .432), (0, 0, 0) if down else (-68, 0, 0)):
        xs = grid(.430, (6, 4, 2)[l], .040 if l < 2 else 0); ys = [-.40, -.36, -.26, -.14, -.04, 0] if l == 0 else [-.40, -.36, -.04, 0] if l == 1 else [-.40, 0]; shell(b, seat, xs, ys, .012, "wood", ply, rim=shade(ply, .82), round=(.040, .040))
        if soft: cushion(b, .400, .365, .032, (0, -.200, -.004), .040, (2, 1, 0)[l], color=TINT, crown=.010, soft=.014, bottom=False)
        if l < 2: b.box(.30, .10, .018, (0, -.055, -.032), mat="panel", color=g, bevel=k)
    if soft:  # 등 방석
        with warp(b, lambda x, y, z: (x, .176+ta*(z-.505)-.026*(2*x/.44)**2+.016-(.505-.505)-.0+y, z)): cushion(b, .405, .335, .026, (0, .002, .692), .035, (2, 1, 0)[l], (90, 0, 0), color=TINT, crown=.008, soft=.012, bottom=False)


for _id, _d, _s, _doc, _use in (("row-seat", False, False, "계단식 강의실 고정 의자(성형 합판), 앉음판이 올라간 것", "빈 자리는 모두 이것. 좌석 간격 0.55, 줄 간격 0.95~1.35. 앞에 desk-row"), ("row-seat-down", True, False, "계단식 강의실 고정 의자(성형 합판), 앉음판을 내린 것", "사람이 앉은 자리"),
                                 ("row-soft", False, True, "계단식 강의실 고정 의자(천 방석), 앉음판이 올라간 것", "row-seat 과 같다"), ("row-soft-down", True, True, "계단식 강의실 고정 의자(천 방석), 앉음판을 내린 것", "사람이 앉은 자리")):
    def _mk(d, q): return lambda b, l: row_seat(b, l, d, q)
    _f = _mk(_d, _s); _f.__doc__ = _doc; P("indoor", _id, "S", tint="천 #3a3f45(먹색), #35506e(파랑), #7a3032(자주)" if _s else "합판 #c08a52(주황빛 갈색), #d2b084(단풍나무)", use=_use)(_f)

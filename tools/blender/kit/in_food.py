"""식당과 학생 공간 부품 묶음: in-food(식탁, 의자, 상차림, 칸막이), in-food-serve(배식대, 퇴식구, 주방), in-food-dure(자율 배식), in-food-lounge(행정관 커먼즈의 가구와 나무), in-food-hall(그 옆 렉처홀), in-food-dorm(생활관 라운지), in-food-band(합주실), in-food-stage(방송 스튜디오).

    /opt/blender/venv/bin/python tools/blender/kit/in_food.py [묶음 ...] [부품id ...] [--preview]

모양과 색은 학생회관 1층 식당, 자하연식당 3층, 두레미담(75-1동 5층), 행정관 1층 커먼즈, 관악학생생활관 라운지의 사진을 눈으로 보고 잡았다(사진은 넣지 않는다).
공용 도구는 indoor_lib.py. 앞은 -Y(게임 +Z). 벽 물건은 벽 면(y=0), 천장 물건은 천장 면(z=0)에서 아래로, 상 위의 물건은 놓이는 면이 z=0."""
import os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib, in_food_atlas
from indoor_lib import *
from indoor_seat import shell_back, shell_seat, shell as _sh
G, GS, GD = "in-food", "in-food-serve", "in-food-dure"  # 식탁과 의자, 배식대와 주방, 자율 배식(두레미담과 푸드코트)
SUS, SUSD, GRAN, PINK, TRAY = "#c9cdcf", "#a9aeb1", "#4a4d50", "#a8705c", "#a06a66"
MEL, BRIM = "#eceae2", "#34405e"  # 멜라민 그릇과 테의 가는 줄


# ── 도구 ─────────────────────────
def mix(a, c, t): return "#%02x%02x%02x" % tuple(int(round(max(0, min(1, x+(y-x)*t))*255)) for x, y in zip(srgb(a), srgb(c)))


def louver(z0, z1, n, d=.010, y=0.):
    """가로 골이 진 앞면 단면(y,z): 위가 앞으로 나온 살 n 개"""
    out = []; h = (z1-z0)/n
    for i in range(n): z = z0+h*i; out += [(y, z+h*.08), (y-d, z+h*.62), (y-d, z+h*.86), (y, z+h*.94)]
    return out


def skin(b, prof, x0=0., x1=0., A0=(0, 0, .5), A1=(1, 0, .5), mat="stainless", color=SUS, smooth=30):
    """열린 단면을 가로로 민 얇은 면(앞을 본다)"""
    n = len(prof); V = [(x0, y, z) for y, z in prof]+[(x1, y, z) for y, z in prof]
    b.raw(V, [[i, n+i, n+i+1, i+1] for i in range(n-1)], mat, color, smooth, anchors=[A0]*n+[A1]*n); return b


def heap(b, w, d, z, h, n, pal, at=(0, 0), rough=.35, r=0., seed=1, mat="plastic", flat=False):
    """담긴 음식의 윗면: 울퉁불퉁한 격자, 점마다 색을 섞는다. r>0 이면 둥근 그릇(반지름 r)"""
    R = random.Random(seed); C = [srgb(c) for c in pal]; V, K = [], []; F = []
    if r:
        k = max(5, n*2); rings = max(1, n//2)
        V.append((at[0], at[1], z+h)); K.append(R.choice(C))
        for j in range(1, rings+1):
            t = j/rings
            for i in range(k): a = 2*pi*i/k; q = r*t; V.append((at[0]+q*cos(a), at[1]+q*sin(a), z+h*(1-t*t)+(R.random()-.5)*h*rough*(t < .99))); K.append(R.choice(C)*(.86+.24*R.random()))
        F += [[0, 1+i, 1+(i+1) % k] for i in range(k)]
        for j in range(rings-1):
            o = 1+j*k; F += [[o+i, o+k+i, o+k+(i+1) % k, o+(i+1) % k] for i in range(k)]
    else:
        for j in range(n+1):
            for i in range(n+1):
                u, v = i/n*2-1, j/n*2-1; e = max(abs(u), abs(v)); V.append((at[0]+u*w/2, at[1]+v*d/2, z+(0 if flat else h*(1-e**4)*(1-rough/2+rough*R.random())))); K.append(R.choice(C)*(.86+.24*R.random()))
        F = [[j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i] for j in range(n) for i in range(n)]
    b.raw(V, F, mat, "#ffffff", 60, colors=[np.clip(c, 0, 1) for c in K]); return b


def lump(b, sx, sy, sz, at, rot=(0, 0, 0), mat="plastic", color="#888888"):
    """작은 덩어리: 여덟 면이지만 법선을 이어 둥글게 보인다(점 여섯 개라 가볍다)"""
    with b.at(at, rot): b.raw([(sx/2, 0, 0), (0, sy/2, 0), (-sx/2, 0, 0), (0, -sy/2, 0), (0, 0, sz/2), (0, 0, -sz/2)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [1, 0, 5], [2, 1, 5], [3, 2, 5], [0, 3, 5]], mat, color, 180)


def bits(b, k, box, z, size, pal, seed=2, mat="plastic"):
    """음식 조각: 작은 덩어리를 흩뿌린다. box (x0,y0,x1,y1)"""
    R = random.Random(seed)
    for _ in range(k):
        s = size*(.8+.7*R.random()); lump(b, s*(1.3+R.random()), s*1.15, s*.8, (lerp(box[0], box[2], R.random()), lerp(box[1], box[3], R.random()), z+s*.1+R.random()*size*.25), (R.random()*30-15, R.random()*30-15, R.random()*180), mat, R.choice(pal))


def bowl(b, r, h, at, l, color=MEL, line=BRIM, foot_=.55, wall=.004, mat="tile"):
    """그릇: 굽, 벌어진 옆면, 테의 가는 남색 줄. at 은 놓이는 자리"""
    n = (16, 10, 6)[l]; x, y, z = at
    if l == 2: b.lathe([(r*foot_, 0), (r, h)], n, at, mat=mat, color=color, caps="bottom"); return
    b.lathe([(r*foot_, 0), (r*.80, h*.38), (r*.96, h*.80), (r, h)], n, at, mat=mat, color=color, caps="none", smooth=70)
    b.lathe([(r, h), (r-wall, h), (r-wall*1.6, h*.92)], n, at, mat=mat, color=line if line else color, caps="none")
    b.lathe([(r-wall*1.6, h*.92), (r*.76, h*.40)], n, at, mat=mat, color=color, caps="none", smooth=70)


def plate(b, r, h, at, l, color=MEL, line=BRIM, sx=1.):
    n = (20, 12, 7)[l]
    with b.at(at, (0, 0, 0), (sx, 1, 1)):
        if l == 2: b.lathe([(r*.6, 0), (r, h), (r*.62, h*.55)], n, mat="tile", color=color, caps="both"); return
        b.lathe([(r*.60, 0), (r*.74, h*.35), (r, h)], n, mat="tile", color=color, caps="none", smooth=70); b.lathe([(r, h), (r-.005, h)], n, mat="tile", color=line or color, caps="none")
        b.lathe([(r-.005, h), (r*.72, h*.50), (r*.55, h*.42)], n, mat="tile", color=color, caps="top", smooth=70)


def spoons(b, at, l, a=0):
    """숟가락과 젓가락 한 벌"""
    if l == 2: return
    with b.at(at, (0, 0, a)):
        b.box(.006, .150, .002, (0, .02, .003), mat="chrome", color="#cfd3d5"); b.lathe([(0, 0), (.016, .003), (.0165, .005)], (8, 5)[l], (0, -.068, .001), mat="chrome", color="#cfd3d5", caps="none", smooth=70)
        for s in (.018, .026): b.box(.0045, .21, .0035, (s, 0, .001), mat="chrome", color="#c4c8ca")


def cutlery(b, at, l, w=.10, d=.24, k=14, seed=1):
    """수저통에 꽂힌 수저 다발: 비스듬히 누운 손잡이들"""
    R = random.Random(seed); k = (k, k//2, 3)[l]
    for i in range(k):
        x = at[0]+(R.random()-.5)*w; y = at[1]+(R.random()-.5)*d*.7; t = 30+R.random()*38
        b.box(.013 if l < 2 else .06, .0025, .13+R.random()*.05, (x, y, at[2]), (-t, R.random()*30-15, 0), "chrome", R.choice(("#d3d7d9", "#aab0b3", "#8d9396")), open="-z", smooth=180)


def gn(b, w, d, h, at, l, t=.010, color=SUS):
    """스테인리스 음식통(호텔팬): 테와 안벽. at 은 윗면 높이의 가운데"""
    with b.at(at):
        o = outline(w, d, .022 if l < 2 else 0, (2, 1, 1)[l]); i_ = outline(w-2*t, d-2*t, .018 if l < 2 else 0, (2, 1, 1)[l]); n = len(o)
        V = [(x, y, 0) for x, y, *_ in o]+[(x, y, .004) for x, y, *_ in o]+[(x, y, .004) for x, y, *_ in i_]+[(x*.97, y*.97, -h) for x, y, *_ in i_]
        F = [[a*n+k, a*n+(k+1) % n, (a+1)*n+(k+1) % n, (a+1)*n+k] for a in range(3) for k in range(n)]
        if l == 2: V = V[n:]; F = [[a*n+k, a*n+(k+1) % n, (a+1)*n+(k+1) % n, (a+1)*n+k] for a in range(2) for k in range(n)]
        b.raw(V, F, "stainless", color, 40)


FOOD = {"rice": (("#f4f1e6", "#fbf8ef", "#e9e4d4"), .55, .010, ()), "soup": (("#b5562c", "#c06a35", "#9c4522"), 0, 0, ("#f0e6d0", "#5b7a3a", "#c9803a")), "kimchi": (("#c23a22", "#d9583a", "#a82a1a"), .8, .014, ("#d8482a", "#efc9a0", "#b32d1c")),
        "namul": (("#3f6a2c", "#5b8a38", "#2f5122"), .9, .012, ("#7fa04a", "#4a7030")), "meat": (("#6d4027", "#8a5533", "#4e2c1b"), .9, .013, ("#7a4a2c", "#e6dcc4", "#4f7a34")), "fry": (("#c98a3c", "#dba14e", "#b0722c"), .7, .020, ("#d79a45", "#c07f34", "#e0ad5c")),
        "salad": (("#7fae44", "#a6c765", "#5b8a34"), 1., .018, ("#d8483a", "#e9e3c8", "#8dbb4c", "#c9d98a")), "stew": (("#8a5a30", "#a06a3a", "#7a4c28"), 0, 0, ("#f2ead6", "#4f7a34", "#d9b98a"))}


def filled(b, l, w, d, h, at, kind, seed=1, fill=.035):
    """음식이 든 통 하나"""
    pal, rough, bit, bp = FOOD[kind]; gn(b, w, d, h, at, l); x, y, z = at; n = (9, 5, 1)[l]; liquid = kind in ("soup", "stew")
    heap(b, w-.024, d-.024, z-fill, 0 if liquid else fill*1.1, n, pal, (x, y), rough or .1, seed=seed, mat="plastic", flat=liquid)
    if l < 2 and bp: bits(b, (26 if bit > .012 else 16)//(1+l*2), (x-w*.40, y-d*.40, x+w*.40, y+d*.40), z-fill+(.004 if liquid else fill*.55), bit or .016, bp, seed+7)


# ── 의자와 식탁 ─────────────────────────
@P(G, "chair-snuco", "M", tint="좌판과 등판 #b7bb62(학생회관 연두), #e8e6df(흰색)", use="식탁 옆에 0.61m 간격으로. 원점은 앉음판 가운데 바닥")
def _(b, l):
    """생협 식당 의자: 연두 사출 좌판과 등판, 등판 뒤를 가로지르는 회녹색 띠와 옆기둥, 회색 관 다리 넷"""
    fr, leg = "#4c544a", "#8f9593"; shell_seat(b, l, .450, .430, -.015, .448, .007, dish=.010, fall=.022); shell_back(b, l, .450, .345, .205, .485, .007, bow=.034, lean=11, slot_=False, r=.055)
    z1 = .665; yb = lambda x: .2506+.034*(1-(x/.225)**2); p = fillets([(-.203, .150, .425), (-.214, .222, .47), (-.224, yb(.222), z1)], .040, (3, 1, 0)[l])+[(x, yb(x), z1) for x in ((-.15, -.075, 0, .075, .15) if l < 2 else (0,))]+fillets([(.224, yb(.222), z1), (.214, .222, .47), (.203, .150, .425)], .040, (3, 1, 0)[l])
    b.sweep(rrect(.036, .012, .004, 1) if l == 0 else [(-.018, -.006), (.018, -.006), (.018, .006), (-.018, .006)], p, mat="plastic", color=fr, up=(0, 1, .25), smooth=55)
    for s in (-1, 1):
        bent(b, [(s*.224, -.215, .010), (s*.200, -.180, .428), (s*.196, .150, .424), (s*.222, .262, .010)], .010, "panel", leg, fillet=.035); foot(b, (s*.224, -.215, 0), .013, .022); foot(b, (s*.222, .262, 0), .013, .022)
        if l == 0: b.box(.020, .30, .016, (s*.197, -.015, .428), mat="plastic", color=fr, bevel=.003)
    if l < 2: [rod(b, (-.198, y, .424), (.198, y, .424), .009, color=leg, caps=False) for y in (-.13, .10)]


def corner_table(b, l, top, edge, legc, lw=.052, ld=.026, inset=.012, T=.027, mat="plastic", legmat="panel", under="#8f8a80"):
    b.anchor(.5, 1, .5); slab(b, 0, 0, T, (0, 0, -T), .010, .002, 3 if l == 0 else 1, mat=mat, color=top, edge=edge, edgemat="wood" if mat == "wood" else "plastic", under=under, stx=True, sty=True)
    for ax, sx in ((0, 1), (1, -1)):
        for ay, sy in ((0, 1), (1, -1)):
            x, y = sx*(inset+lw/2), sy*(inset+ld/2); q = .003 if l == 0 else 0; pr = [(x-lw/2+q, y-ld/2), (x+lw/2-q, y-ld/2), (x+lw/2, y-ld/2+q), (x+lw/2, y+ld/2-q), (x+lw/2-q, y+ld/2), (x-lw/2+q, y+ld/2), (x-lw/2, y+ld/2-q), (x-lw/2, y-ld/2+q)] if q else [(x-lw/2, y-ld/2), (x+lw/2, y-ld/2), (x+lw/2, y+ld/2), (x-lw/2, y+ld/2)]
            ext(b, pr, "z", .008, -T-.001, (ax, 0, ay), (ax, 1, ay), legmat, legc, "lo")
            if l == 0: b.anchor(ax, 0, ay); b.box(lw*.9, ld*.8, .008, (x, y, 0), mat="rubber", color=BLACK)
    if l < 2:
        for ay, sy in ((0, 1), (1, -1)): y = sy*(inset+ld/2); ext(b, [(y-.010, -T-.045), (y+.010, -T-.045), (y+.010, -T-.002), (y-.010, -T-.002)], "x", inset+lw, -inset-lw, (0, 1, ay), (1, 1, ay), legmat, legc, False)
        for ax, sx in ((0, 1), (1, -1)): x = sx*(inset+lw/2); ext(b, [(-T-.045, x-.010), (-T-.045, x+.010), (-T-.002, x+.010), (-T-.002, x-.010)], "y", inset+ld, -inset-ld, (ax, 1, 0), (ax, 1, 1), legmat, legc, False)


@P(G, "table-snuco", "S", nominal=(1.2, .72, .75), stretch="xyz", tint="상판 #edebe5(흰색)", use="size [길이, 0.72, 폭]. 4인 1.2 x 0.75, 둘을 이어 붙여 줄을 만든다")
def _(b, l):
    """생협 식당 식탁: 흰 상판 27mm 와 갈색 옆띠, 귀퉁이에 선 은회색 납작 다리(52 x 26), 상판 밑 보"""
    corner_table(b, l, TINT, "#8a5f42", "#a9aeb0")


@P(GD, "table-oakw", "S", nominal=(1.2, .72, .75), stretch="xyz", tint="상판 #c08a4a(참나무)", use="size [길이, 0.72, 폭]. 두레미담과 4층 푸드코트")
def _(b, l):
    """참나무 무늬 상판과 흰 네모 철제 틀 식탁"""
    corner_table(b, l, TINT, "#a9743c", "#e6e6e2", .040, .040, .006, .028, "wood")


@P(G, "table-oakd", "S", nominal=(1.2, .73, .8), stretch="xyz", tint="상판과 다리 #c99a5a(밝은 참나무)", use="size [길이, 0.73, 폭]. 교직원 식당")
def _(b, l):
    """통나무 느낌 식탁: 두꺼운 참나무 상판(35mm)과 65mm 각재 다리"""
    corner_table(b, l, TINT, TINT, "@#f0ece4", .065, .065, .020, .035, "wood", "wood", TINT)


@P(G, "table-oakt", "S", nominal=(1.2, .72, .75), stretch="xyz", tint="나무 살 #b98a4e", use="학생회관 데크. size [길이, 0.72, 폭]")
def _(b, l):
    """바깥 데크 식탁: 검은 네모 철제 틀과 나무 살 상판"""
    corner_table(b, l, TINT, "#8a6236", "#1c1d1f", .038, .038, .004, .026, "wood")


@P(G, "chair-slat", "S", tint="나무 살 #b98a4e", use="학생회관 데크. 0.46 x 0.84 x 0.52")
def _(b, l):
    """바깥 데크 의자: 검은 네모관 틀, 가로 살 등판과 앉음판"""
    k = "#1c1d1f"; w = .024
    for s in (-1, 1):
        x = s*.215; bar(b, (x, -.225, 0), (x, -.225, .44), w, w, "panel", k, up=(0, 1, 0)); bar(b, (x, .205, 0), (x, .205, .44), w, w, "panel", k, up=(0, 1, 0)); bar(b, (x, .205, .43), (x, .285, .84), w, w, "panel", k, up=(0, 1, 0)); bar(b, (x, -.225, .428), (x, .215, .428), w, w, "panel", k)
    for y in (-.225, .205): bar(b, (-.215, y, .428), (.215, y, .428), w, w, "panel", k)
    bar(b, (-.215, .285, .83), (.215, .285, .83), w, w, "panel", k)
    n = (6, 6, 1)[l]
    for i in range(n): b.box(.41, .40/n-(.012 if n > 1 else 0), .014, (0, -.195+.40*(i+.5)/n-.005, .436), mat="wood", color=TINT, bevel=.002 if l == 0 else 0)
    m = (5, 5, 1)[l]
    for i in range(m): t = (i+.5)/m; b.box(.41, .014, .32/m-(.012 if m > 1 else 0), (0, .222+.056*t-.016, .49+.32*i/m), (-11, 0, 0), "wood", TINT, bevel=.002 if l == 0 else 0)



@P(GD, "chair-rib", "M", tint="앉음판 #e8b922(노랑), #e08a35(주황)", use="두레미담 의자. 식탁 옆에 0.58m 간격")
def _(b, l):
    """한 장 사출 의자: 등 아래 세로 골 일곱 줄, 크롬 관 다리"""
    prof, L = path_xy([(-.225, .432), (-.200, .452), (.02, .444), (.180, .436), (.250, .812)], .09, 6); W = curve([(0, .39), (.10, .430), (.35, .430), (.48, .415), (.62, .425), (L, .390)])
    def fn(x, s):
        w = float(W(s)); u = 2*x; y, z = prof(s); y2, z2 = prof(s+.002); y1, z1 = prof(s-.002); d = Vector((0, y2-y1, z2-z1)).normalized(); n = Vector((0, -d.z, d.y)); up = smoothstep(.34, .52, s)
        k = .012*(1-up)*(u*u-.55)*min(1, max(0, s/.10))+.026*up*(u*u-.35); return (x*w, y+n.y*k, z+n.z*k)
    xs = [-.5, -.45, -.36, -.2, 0, .2, .36, .45, .5] if l == 0 else [-.5, -.36, 0, .36, .5] if l == 1 else [-.5, 0, .5]; a = [0, .025, .07, .14, .24, .34, .41, .46, .54, .66, L-.06, L-.022, L] if l == 0 else [0, .06, .22, .37, .44, .55, L-.055, L] if l == 1 else [0, .30, .46, L]
    shell(b, fn, xs, a, .006, "plastic", TINT, back="@#efefef", rim="@#f6f6f6", round=((.13, .06), (.15, .06)) if l < 2 else (0, 0)); c = "#c3c7c9"
    if l < 2:
        for i in range((7, 5)[l]):
            u = lerp(-.27, .27, i/((7, 5)[l]-1)); q = [Vector(fn(u, s)) for s in (.455, .50, .56, .605)]; f = Vector((0, -1, .22)).normalized()
            for g, col in ((-.0010, "@#c9c9c9"),): V = [p+f*(.0012, .0045)[l]+Vector((sx*.007, 0, 0)) for p in q for sx in (-1, 1)]; b.raw([v[:] for v in V], [[2*j, 2*j+1, 2*j+3, 2*j+2] for j in range(3)], "plastic", col, 70)
    for s in (-1, 1): bent(b, [(s*.225, -.222, .010), (s*.190, -.180, .430), (s*.186, .125, .421), (s*.216, .255, .010)], .0100, "chrome", c, fillet=.040); foot(b, (s*.225, -.222, 0), .013, .020); foot(b, (s*.216, .255, 0), .013, .020)
    if l < 2: [rod(b, (-.188, y, .4235), (.188, y, .4235), .0085, (8, 5)[l], "chrome", c, False) for y in (-.125, .080)]


@P(G, "chair-tuft", "M", tint="가죽 #cdbf9f(미색), #6b4a33(갈색)", use="교직원 식당 의자. 식탁 옆에 0.60m 간격")
def _(b, l):
    """참나무 틀 식당 의자: 뒤로 휜 넓은 나무 등틀에 단추로 누빈 가죽 등판, 두툼한 가죽 방석"""
    w = "#b98a55"; f = lambda z: .205+.02*(z-.45)+.22*max(0, z-.45)**1.6  # 등이 뒤로 눕는 옆모습
    for s in (-1, 1):
        zs = [.02, .22, .44, .60, .76, .90, .965] if l == 0 else [.02, .44, .70, .965] if l == 1 else [.02, .45, .965]; P_ = [(s*(.200+.012*max(0, z-.45)), (f(z) if z >= .44 else .205+.07*((.44-z)/.42)**1.5), z) for z in zs]
        b.sweep(rrect(.046, .030, .006, 1) if l == 0 else [(-.022, -.015), (.022, -.015), (.022, .015), (-.022, .015)], P_, mat="wood", color=w, up=(0, 1, 0), smooth=50)
        b.sweep([(-.018, -.018), (.018, -.018), (.018, .018), (-.018, .018)], [(s*.195, -.185, 0), (s*.200, -.190, .42)], mat="wood", color=w, up=(0, 1, 0), scale=[.78, 1.1])
    k = (8, 4, 2)[l]
    for z, h, bow in ((.930, .070, .030), (.560, .050, .016)):  # 위아래 가로대는 뒤로 둥글다
        p = [(x, f(z)+bow*(1-(x/.205)**2), z) for x in lines(.40, k)]; b.sweep([(-.013, -h/2), (.013, -h/2), (.013, h/2), (-.013, h/2)], p, mat="wood", color=w, up=(0, 0, 1), smooth=60)
    n, m = (9, 9, 4)[l], (9, 7, 3)[l]; X, Z = lines(.345, n-1), lines(.32, m-1); V, B = [], []
    for j in range(m):
        for i in range(n):
            x, z = X[i], .745+Z[j]; e = max(abs(i/(n-1)*2-1), abs(j/(m-1)*2-1)); q = .016*(1-e**6)*(.35+.65*abs(cos(pi*(i+j)/2.))) if l < 2 else .012*(e < .9); y0 = f(z)+.026*(1-(x/.205)**2); V.append((x, y0-.012-q, z)); B.append((x, y0+.012, z))
    q = lambda i, j: j*n+i; b.raw(V, [[q(i, j), q(i+1, j), q(i+1, j+1), q(i, j+1)] for j in range(m-1) for i in range(n-1)], "plastic", TINT, 75); b.raw(B, [[q(0, 0), q(0, m-1), q(n-1, m-1), q(n-1, 0)]], "plastic", "@#d8d8d8")
    if l == 0: [b.cyl(.006, .004, (X[i], V[q(i, j)][1]+.002, .745+Z[j]), (90, 0, 0), "plastic", "@#b5b5b5", 6, caps="top") for j in range(1, m-1) for i in range(1, n-1) if (i+j) % 2 == 1 and i % 2 == 1]
    b.box(.40, .385, .045, (0, .005, .395), mat="wood", color=w, bevel=.004, open="+z"); cushion(b, .425, .425, .062, (0, -.002, .432), .045, (3, 2, 1)[l], mat="plastic", color=TINT, crown=.014)


# ── 배식대 ─────────────────────────
@P(GS, "serve-front", "S", nominal=(1.6, 0, 0), stretch="x", tint="상판 석재 #4a4d50(짙은 회색 화강석), #dedcd6(흰 인조대리석)", use="size [길이,1,1]. 깊이 0.80, 높이 0.90. 앞면이 +z. 음식통 pan-* 은 y 0.90, 뒤로 0.11, 양 끝 0.15 안쪽부터 0.36 간격, serve-glass 는 앞으로 0.10")
def _(b, l):
    """배식대 앞면: 가로 골이 진 스테인리스 판, 걸레받이, 두께 60mm 석재 상판(앞으로 40mm)"""
    A, B = (0, 0, .5), (1, 0, .5); n = (17, 9, 0)[l]; y = -.36
    if n: skin(b, [(y, .115)]+louver(.120, .815, n, .011, y)+[(y, .820)], mat="stainless", color=SUS, smooth=20)
    else: skin(b, [(y-.005, .115), (y-.005, .820)], color=shade(SUS, .88))
    for ax, s in ((0, 1), (1, -1)):  # 양 끝의 민판 이음과 옆면
        b.anchor(ax, 0, .5)
        if l < 2: b.box(.030, .016, .705, (s*.015, y-.006, .115), mat="stainless", color="#d3d7d9", bevel=.002 if l == 0 else 0)
        b.quad(*([(s*.0005, .36, .10), (s*.0005, y, .10), (s*.0005, y, .84), (s*.0005, .36, .84)] if s > 0 else [(s*.0005, y, .10), (s*.0005, .36, .10), (s*.0005, .36, .84), (s*.0005, y, .84)]), mat="stainless", color=SUSD)
    ext(b, [(y+.05, 0), (.34, 0), (.34, .115), (y+.05, .115)], "x", .004, -.004, A, B, "dark", "#2a2c2e"); t = .060; e = .004 if l < 2 else 0; ys = -.165  # 앞 0.235 는 석재 선반, 그 뒤는 음식통이 앉는 스테인리스 자리
    ext(b, [(-.40, .840), (ys, .840), (ys, .840+t), (-.40+e, .840+t), (-.40, .840+t-e)] if e else [(-.40, .84), (ys, .84), (ys, .84+t), (-.40, .84+t)], "x", 0, 0, A, B, "granite", TINT, True, 30)
    b.raw([(0, ys, .775), (0, .385, .775), (0, ys, .775), (0, .385, .775)], [[0, 2, 3, 1]], "stainless", "#9aa0a3", anchors=[A, A, B, B]); ext(b, [(.372, .10), (.40, .10), (.40, .90), (.372, .90)], "x", 0, 0, A, B, "stainless", SUS)
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.box(.13, .56, .135, (s*.065, .11, .765), mat="stainless", color="#cfd3d5", open="-z")
    if l == 0: ext(b, [(-.385, .826), (-.365, .826), (-.365, .840), (-.385, .840)], "x", 0, 0, A, B, "stainless", SUSD)


@P(GS, "serve-glass", "S", nominal=(1.6, 0, 0), stretch="x", tint="", use="배식대 상판 위(y 0.90). size [길이,1,1]. 손님 쪽이 +z", ground=False)
def _(b, l):
    """유리 가림막: 스테인리스 기둥 둘, 기울인 앞 유리와 위 선반 유리, 유리 밑 줄 조명"""
    A, B = (0, 0, .5), (1, 0, .5); n = (12, 7, 4)[l]
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); b.cyl(.016, .43, (s*.060, .02, 0), mat="stainless", color=SUS, n=n, caps="top")
        if l < 2: b.cyl(.034, .008, (s*.060, .02, 0), mat="stainless", color=SUSD, n=n, caps="top"); b.sweep([(-.005, -.014), (.005, -.014), (.005, .014), (-.005, .014)], [(s*.060, .13, .425), (s*.060, -.17, .425), (s*.060, -.275, .175)], mat="stainless", color=SUS, up=(1, 0, 0))
    g = lambda P_: ext(b, P_, "x", .012, -.012, A, B, "clear", "#dfeeea", True)
    if l < 2: g([(-.175, .432), (.165, .432), (.165, .440), (-.175, .440)]); g([(-.180, .436), (-.300, .150), (-.3075, .153), (-.1875, .439)])
    else: b.raw([(0, .165, .436), (0, -.18, .436), (0, .165, .436), (0, -.18, .436)], [[1, 3, 2, 0]], "clear", "#dfeeea", anchors=[A, A, B, B]); b.raw([(0, -.18, .436), (0, -.30, .15), (0, -.18, .436), (0, -.30, .15)], [[1, 3, 2, 0]], "clear", "#dfeeea", anchors=[A, A, B, B])
    ext(b, [(-.016, .414), (.016, .414), (.016, .430), (-.016, .430)], "x", .05, -.05, A, B, "stainless", SUS, False)
    if l < 2: ext(b, [(.060, .418), (.084, .418), (.084, .431), (.060, .431)], "x", .08, -.08, A, B, "alu", ALU, True); b.raw([(.085, .063, .4175), (.085, .081, .4175), (-.085, .063, .4175), (-.085, .081, .4175)], [[0, 1, 3, 2]], "lamp", "#fff3dd", anchors=[A, A, B, B])


@P(GS, "shutter", "S", nominal=(3, 0, 0), stretch="x", ground=False, tint="살 #c3c7c9(은색), #8f9497(회색)", use="닫힌 셔터. 높이 0.90, 원점은 아래 가운데, 앞이 +z. size [길이,1,1]")
def _(b, l):
    """닫힌 알루미늄 셔터: 둥근 살 스물둘과 아래 막대"""
    n = (22, 11, 0)[l]
    if n:
        h = .85/n; P_ = [(0, .05)]
        for i in range(n): z = .05+h*i; P_ += [(-.010, z+h*.25), (-.010, z+h*.72), (0, z+h)]
        skin(b, P_, mat="alu", color=TINT, smooth=50)
    else: skin(b, [(-.006, .05), (-.006, .90)], mat="alu", color=TINT)
    ext(b, [(-.018, 0), (.012, 0), (.012, .055), (-.018, .055)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "alu", ALU, True)


def pan_part(id, kind, w=.325, d=.530, doc=""):
    @P(GS, id, "S", tint="", use="serve-front 의 y 0.90, 뒤로 0.11 자리에. 폭 0.33, 깊이 0.53. 나란히 0.36 간격", ground=False)
    def _(b, l): filled(b, l, w, d, .11, (0, 0, .001), kind, seed=sum(map(ord, id))); (l == 0 and (b.tube([(w*.18, d*.05, .0), (w*.30, -d*.32, .10), (w*.34, -d*.52, .13)], .0045, 6, "chrome", "#c9cdcf"), b.lathe([(.0, -.004), (.030, .004), (.034, .014)], 10, (w*.16, d*.09, -.004), (20, 0, 0), "chrome", "#c9cdcf", "none", smooth=70)))
    _.__doc__ = doc
for _i, _k, _d in (("pan-rice", "rice", "밥통(흰밥)"), ("pan-soup", "soup", "찌개 통(두부와 파)"), ("pan-kimchi", "kimchi", "김치 통"), ("pan-namul", "namul", "나물 통"), ("pan-meat", "meat", "불고기 통"), ("pan-fry", "fry", "튀김 통"), ("pan-salad", "salad", "샐러드 통"), ("pan-stew", "stew", "국 통(된장국)")):
    pan_part(_i, _k, doc="스테인리스 음식통 325 x 530 과 국자: "+_d)
    INFO[_i]["doc"] = "스테인리스 음식통 325 x 530 과 국자: "+_d


def cube(letter):
    @P(GS, "corner-"+letter.lower(), "S", use="배식대 위 띠에 튀어나온 간판. 원점은 뒷면 가운데 아래, 앞이 +z", ground=False)
    def _(b, l):
        """청록 정육면체 코너 간판(25cm)과 흰 글자"""
        t = "#1d7f7a"; b.box(.25, .25, .25, (0, -.125, 0), mat="panel", color=t, bevel=.004 if l == 0 else 0)
        for a, p in ((0, (0, -.2505, .045)), (90, (.1255, -.125, .045)), (-90, (-.1255, -.125, .045))): b.text(letter, .235, p, (90, 0, a), .003 if l == 0 else 0, "panel", "#f4f6f4", res=2 if l == 0 else 1)
for _c in "ABCD": cube(_c)


# ── 퇴식과 식판 ─────────────────────────
def trays(b, l, k, at, w=.44, d=.33, pitch=.0165, color=TRAY, a=0, seed=1):
    """겹쳐 쌓은 식판: 장마다 테가 보인다"""
    R = random.Random(seed); r = .035
    with b.at(at, (0, 0, a)):
        if l == 2: body(b, w, d, [(.004, 0), (0, k*pitch)], 0, 1, color=color, caps="top"); return
        if l == 1: body(b, w, d, [(.006, 0), (0, k*pitch)], r, 2, color=color, caps="top"); return
        for i in range(k):
            z = i*pitch
            with b.at((R.random()*.004-.002, R.random()*.004-.002, z)): body(b, w, d, [(.018, 0), (.002, pitch*.42), (0, pitch*.92)]+([(.004, pitch), (.020, pitch*.35)] if i == k-1 else []), r, 2, color=color if i % 5 else shade(color, .92), caps="top" if i == k-1 else "none", smooth=85)


@P(G, "tray-stack", "M", tint="식판 #a06a66(분홍 갈색), #8a5a3a(갈색), #26231f(검정)", use="원점은 바닥 가운데. 44 x 33cm, 스물네 장(높이 0.40)")
def _(b, l):
    """겹쳐 쌓은 멜라민 식판 스물네 장"""
    trays(b, l, 24, (0, 0, 0), color=TINT)


@P(GS, "tray-cart", "L", use="벽이나 기둥 앞. 앞이 +z. 0.98 x 1.06 x 0.62", )
def _(b, l):
    """식판과 수저 수레: 분홍 갈색 통짜 플라스틱 몸, 위에 스테인리스 수저통 일곱, 아래 두 칸에 식판 더미"""
    W, D, H, t = .98, .62, 1.0, .045; c = PINK; q = .010 if l == 0 else 0
    for x in (-W/2+t/2, W/2-t/2): b.box(t, D, H, (x, 0, .06), mat="plastic", color=c, bevel=q)
    b.box(.040, D-.06, .72, (0, .02, .10), mat="plastic", color=c, bevel=q); b.box(W-2*t, .03, H-.02, (0, D/2-.02, .07), mat="plastic", color=shade(c, .92)); b.box(W-2*t+.01, D-.02, .05, (0, 0, .06), mat="plastic", color=c, bevel=q)
    b.box(W-2*t+.01, .035, .17, (0, -D/2+.022, .82), mat="plastic", color=c, bevel=q); b.box(W-2*t+.01, D-.06, .030, (0, .01, .86), mat="plastic", color=shade(c, .9)); b.box(W-.02, .05, .09, (0, D/2-.03, 1.04), mat="plastic", color=c, bevel=q)
    if l == 0: b.prism([(-.028, 0), (.028, 0), (.018, .030), (-.018, .030)], .02, (0, -D/2+.012, .800), (90, 0, 0), "plastic", shade(c, .85))
    for i in range(4): gn(b, .20, .27, .10, (-.33+.22*i, -.135, .985), l); cutlery(b, (-.33+.22*i, -.13, .90), l, .12, .20, 16, 3+i)
    for i in range(3): gn(b, .26, .24, .10, (-.29+.29*i, .135, .990), l); cutlery(b, (-.29+.29*i, .14, .905), l, .17, .18, 16, 11+i)
    trays(b, l, 14, (-.225, -.02, .112), .40, .40, seed=2); trays(b, l, 27, (.225, -.02, .112), .40, .40, .0163, seed=5)
    for x in (-.41, .41): [caster(b, (x, y, 0), 20+x*90+y*200, .045, .026, .004, hood=False, wheel="#3a3c3e") for y in (-.24, .24)]


@P(GS, "tray-trolley", "L", use="통로 벽 옆. 앞이 +z. 0.92 x 1.15 x 0.62")
def _(b, l):
    """식판 운반 수레: 스테인리스 상판과 굽은 손잡이, 빨간 바퀴, 두 줄로 높이 쌓은 식판"""
    b.box(.90, .60, .035, (0, 0, .155), mat="stainless", color=SUS, bevel=.004 if l == 0 else 0)
    for s in (-1, 1):
        bent(b, [(s*.44, -.27, .18), (s*.44, -.27, .92), (s*.44, .27, .92), (s*.44, .27, .18)], .0125, "stainless", SUS, (10, 6, 4)[l], .07, up=(1, 0, 0))
        if l < 2: rod(b, (s*.44, -.27, .50), (s*.44, .27, .50), .009, mat="stainless", color=SUS, caps=False)
        for y in (-.23, .23): caster(b, (s*.37, y, 0), 30*s+y*150, .055, .024, .004, hood=False, wheel="#9c2f28"); b.box(.07, .07, .045, (s*.37, y, .112), mat="galv", color="#a9adb0", open="+z")
    for x in (-.21, .21): trays(b, l, 26, (x, 0, .19), .38, .50, .032, seed=int(x*100)+40)


@P(GS, "return-unit", "L", use="벽을 등지고. 앞이 +z. 2.70 x 2.05 x 0.95. 옆으로 2.70 씩 이어도 된다")
def _(b, l):
    """퇴식구: 가로 골 스테인리스 앞판 셋, 수저 구멍과 그림 딱지가 있는 상판, 긴 봉 컨베이어, 위와 옆을 감싼 스테인리스 후드"""
    W, D = 2.70, .95; y = -D/2; n = (16, 8, 0)[l]
    for i in range(3):
        x0, x1 = -W/2+.9*i, -W/2+.9*(i+1)
        if n: skin(b, [(y, .10)]+louver(.105, .770, n, .012, y)+[(y, .775)], x0+.022, x1-.022, (.5, 0, .5), (.5, 0, .5), color=SUS, smooth=20)
        else: b.quad((x0, y-.006, .10), (x1, y-.006, .10), (x1, y-.006, .775), (x0, y-.006, .775), "stainless", shade(SUS, .88))
    for x in ([-W/2+.9*i for i in range(4)] if l < 2 else []): b.box(.044, .020, .675, (x if abs(x) < W/2-.01 else x*(1-.022/abs(x)), y-.002, .10), mat="stainless", color="#d3d7d9", bevel=.002 if l == 0 else 0)
    b.box(W-.02, D-.10, .10, (0, .05, 0), mat="dark", color="#26282a"); b.box(W, .28, .125, (0, y+.125, .775), mat="stainless", color="#cfd3d5", bevel=.006 if l < 1 else 0, open="-z")  # 상판 앞 턱
    b.box(W, D-.265, .775, (0, y+.265+(D-.265)/2, .02), mat="stainless", color=SUSD, open="-z-y")
    for i, x in enumerate((-1.02, -.66, .05, .42, .92)):  # 수저, 젓가락, 잔반 구멍
        b.quad((x-.062, y+.075, .9012), (x+.062, y+.075, .9012), (x+.062, y+.15, .9012), (x-.062, y+.15, .9012), "dark", "#0c0d0e")
        if l < 2: b.quad((x-.105, y-.0165, .815), (x+.105, y-.0165, .815), (x+.105, y-.0165, .875), (x-.105, y-.0165, .875), "paper", "#f2f3f1"); b.cyl(.022, .001, (x-.068, y-.0165, .845), (90, 0, 0), "paper", "#3f78c0" if i != 4 else "#c0503f", 10, caps="top")
    k = (13, 7, 0)[l]
    for i in range(k): yy = y+.30+(D-.36)*i/(k-1); rod(b, (-W/2+.03, yy, .845), (W/2-.03, yy, .845), .008 if l == 0 else .012, (6, 4)[l], "stainless", "#b98f6d" if i % 6 == 2 else SUS, False)
    b.quad((-W/2, y+.27, .815), (W/2, y+.27, .815), (W/2, D/2, .815), (-W/2, D/2, .815), "stainless" if l == 2 else "dark", SUSD if l == 2 else "#3a3d3f")
    # 후드: 뒤판, 옆날개, 앞으로 기운 지붕
    top = 2.05; b.quad((-W/2, D/2-.01, .80), (W/2, D/2-.01, .80), (W/2, D/2-.01, top), (-W/2, D/2-.01, top), "stainless", "#b3b8bb")
    for s in (-1, 1):
        x = s*W/2; p = [(y+.31, .90), (D/2, .90), (D/2, top), (y+.10, top), (y+.10, top-.22)]; ext(b, [(u, v) for u, v in p], "x", x-s*.022, x, mat="stainless", color="#c3c8ca")
    for x in (-.45, .45):
        if l < 2: b.box(.020, .030, top-.92, (x, D/2-.025, .82), mat="stainless", color="#d3d7d9")
    ext(b, [(y+.10, top-.22), (y+.125, top-.22), (y+.125, top-.03), (D/2, top-.03), (D/2, top), (y+.10, top)], "x", -W/2, W/2, mat="stainless", color="#cdd1d3")


# ── 상차림 ─────────────────────────
def tray(b, l, w, d, color, h=.020, r=.030):
    if l == 2: body(b, w, d, [(.012, 0), (0, h)], 0, 1, color=color, caps="bottom"); b.quad((-w/2+.02, -d/2+.02, .006), (w/2-.02, -d/2+.02, .006), (w/2-.02, d/2-.02, .006), (-w/2+.02, d/2-.02, .006), "plastic", color); return
    body(b, w, d, [(.016, 0), (.003, h*.75), (0, h), (.004, h), (.018, .0045)], r, (3, 2)[l], color=color, caps="both", smooth=40)


def dish(b, l, r, h, at, kind, seed=1, fill=.62, color=MEL, line=BRIM):
    pal, rough, bit, bp = FOOD[kind]; bowl(b, r, h, at, l, color, line); x, y, z = at; liquid = kind in ("soup", "stew"); rr = r*(.86 if l < 2 else .80)
    heap(b, 0, 0, z+h*fill, .001 if liquid else h*.42, (6, 4, 2)[l], pal, (x, y), rough or 0, rr, seed)
    if l == 0 and bp: bits(b, 7, (x-r*.45, y-r*.45, x+r*.45, y+r*.45), z+h*fill+(.001 if liquid else h*.22), max(bit, .011)*.8, bp, seed+3)


def meal(b, l, tc, w=.43, d=.33, main="meat", soup="soup", s1="kimchi", s2="namul", s3=None, a=0):
    tray(b, l, w, d, tc); z = .005
    dish(b, l, .058, .052, (-.125, -.075, z), "rice", 1, .74); dish(b, l, .068, .058, (.120, -.065, z), soup, 2, .72)
    plate(b, .092, .020, (.0, .070, z), l); pal, rough, bit, bp = FOOD[main]; heap(b, 0, 0, z+.009, .024, (6, 4, 2)[l], pal, (0, .070), rough, .062, 5)
    if l == 0: bits(b, 12, (-.05, .02, .05, .12), z+.022, .013, bp, 9)
    dish(b, l, .042, .026, (-.150, .080, z), s1, 3); dish(b, l, .042, .026, (.150, .080, z), s2, 4)
    if s3: dish(b, l, .038, .024, (.0, -.105, z), s3, 6)
    spoons(b, (.178 if not s3 else .195, -.045, z), l, 4)


@P(G, "meal-snuco", "M", tint="", use="식탁 윗면에. 43 x 33cm. 먹는 사람 쪽이 +z", ground=False)
def _(b, l):
    """학생회관 상차림: 분홍 갈색 식판, 남색 테 흰 그릇(밥, 국, 찬 둘, 큰 접시), 수저"""
    meal(b, l, TRAY)


@P(G, "meal-bibim", "M", use="식탁이나 배식대 윗면에. 43 x 33cm", ground=False)
def _(b, l):
    """비빔밥 한 상: 큰 그릇에 나물 다섯 색과 달걀 노른자, 국, 김치와 단무지"""
    tray(b, l, .43, .33, TRAY); z = .005; x, y, r = -.075, .010, .098; bowl(b, r, .078, (x, y, z), l); n = (6, 3, 1)[l]; zz = z+.060
    heap(b, 0, 0, zz-.004, .010, (4, 3, 2)[l], FOOD["rice"][0], (x, y), .3, r*.90, 1)
    S = (("#c9502a", "#d9683a"), ("#4a7a30", "#3b6526"), ("#e6b53a", "#eec75a"), ("#6d4027", "#83502f"), ("#efe7d2", "#e4d8ba"), ("#5b8a38", "#79a64c"))
    R = random.Random(3)
    for i, pal in enumerate(S):  # 부채꼴로 얹은 고명
        a0 = 2*pi*i/6; V, K = [(x, y, zz+.018)], [srgb(pal[0])]
        for j in (1, 2):
            for k in range(n+1): a = a0+2*pi/6*(k/n)*.94; q = r*.80*j/2; V.append((x+q*cos(a), y+q*sin(a), zz+.018-.006*(j-1)+(R.random()-.5)*.005*(l == 0))); K.append(srgb(R.choice(pal))*(.85+.25*R.random()))
        F = [[0, 1+k, 2+k] for k in range(n)]+[[1+k, n+2+k, n+3+k, 2+k] for k in range(n)]; b.raw(V, F, "plastic", "#ffffff", 60, colors=[np.clip(c, 0, 1) for c in K])
        if l == 0: [lump(b, .030, .006, .006, (x+r*.52*cos(a0+.2+.2*k)+.004*R.random(), y+r*.52*sin(a0+.2+.2*k), zz+.018), (0, 0, math.degrees(a0)+R.random()*60), "plastic", R.choice(pal)) for k in range(5)]
    b.lathe([(.030, 0), (.026, .006), (0, .008)], (14, 8, 5)[l], (x, y, zz+.018), mat="plastic", color="#f6f3ea", caps="none", smooth=70); b.lathe([(.016, 0), (.012, .007), (0, .010)], (12, 7, 5)[l], (x, y, zz+.024), mat="plastic", color="#f2a81e", caps="none", smooth=70)
    dish(b, l, .062, .054, (.125, -.070, z), "stew", 2, .72); dish(b, l, .042, .026, (.105, .085, z), "kimchi", 3); dish(b, l, .042, .026, (.180, .055, z), "namul", 4); spoons(b, (.196, -.045, z), l, 4)


@P(G, "meal-gimbap", "M", use="식탁이나 배식대 윗면에. 43 x 33cm", ground=False)
def _(b, l):
    """김밥 한 상: 긴 접시에 썬 김밥 열 조각, 장국, 단무지와 김치"""
    tray(b, l, .43, .33, TRAY); z = .005; plate(b, .105, .016, (-.060, .030, z), l, sx=1.15); R = random.Random(6); n = (14, 9, 6)[l]
    for i in range(10):
        j, k = i % 5, i//5; x, y = -.130+.035*j, .062-.066*k; t = 58
        with b.at((x, y, z+.030), (0, t, 6*(k*2-1))):
            b.cyl(.024, .016, (0, 0, -.008), mat="plastic", color="#1e2418", n=n, caps="none"); b.lathe([(.0238, .0081), (0, .0082)], n, mat="plastic", color="#f7f4ea", caps="none")
            if l < 2: [b.cyl(.0052, .0006, (.0085*cos(2.1*q), .0085*sin(2.1*q), .0080), mat="plastic", color=c, n=(6, 4)[l], caps="top") for q, c in enumerate(("#e8b52e", "#d8602c", "#3f7a2c"))]; (l == 0) and b.cyl(.0045, .0006, (0, 0, .0080), mat="plastic", color="#8a4a2c", n=5, caps="top")
    dish(b, l, .062, .054, (.125, -.070, z), "stew", 2, .72); dish(b, l, .042, .026, (.110, .085, z), "kimchi", 3); bowl(b, .042, .026, (.180, .045, z), l); (l < 2) and [b.cyl(.013, .003, (.180+.012*cos(2.1*q), .045+.012*sin(2.1*q), z+.014+.003*q), (R.random()*16, 0, 0), "plastic", "#f0c838", (10, 6)[l], caps="top") for q in range(4)]; spoons(b, (.196, -.055, z), l, 4)


@P(G, "meal-cutlet", "M", use="식탁 윗면에. 43 x 33cm", ground=False)
def _(b, l):
    """돈가스 한 상: 큰 접시에 썬 돈가스와 양배추채, 소스, 밥, 장국, 김치"""
    tray(b, l, .43, .33, TRAY); z = .005; plate(b, .112, .020, (-.055, .035, z), l, sx=1.12); R = random.Random(8)
    for i in range((6, 6, 1)[l]):
        w = .024 if l < 2 else .150; x = -.115+.027*i if l < 2 else -.05
        with b.at((x, .010, z+.012), (0, 0, 8)): b.box(w, .092, .022, (0, 0, 0), mat="plastic", color=("#c5842f", "#b97828", "#cd8f3a")[i % 3], bevel=.004 if l == 0 else 0); (l == 0) and b.quad((w/2+.0004, -.043, .004), (w/2+.0004, .043, .004), (w/2+.0004, .043, .018), (w/2+.0004, -.043, .018), "plastic", "#f0dfb4")
    heap(b, 0, 0, z+.010, .034, (5, 3, 2)[l], ("#dfe8c2", "#cfdda8", "#eef2d8"), (-.030, .098), .8, .046, 4); (l < 2) and b.lathe([(.030, 0), (0, .001)], (12, 7)[l], (.028, .020, z+.011), mat="plastic", color="#4a2415", caps="none")
    dish(b, l, .055, .050, (-.150, -.095, z), "rice", 1, .74); dish(b, l, .062, .054, (.125, -.070, z), "stew", 2, .72); dish(b, l, .042, .026, (.150, .080, z), "kimchi", 3); spoons(b, (.196, -.045, z), l, 4)


@P(G, "tea-set", "S", tint="찻물 #8f9a34(녹차), #d98a26(유자차)", use="찻상 윗면에. 34 x 24cm", ground=False)
def _(b, l):
    """차 한 상: 검은 나무 쟁반, 회청색 도자 주전자와 잔 둘, 찻물"""
    tray(b, l, .34, .24, "#2e2620", .016, .020); z = .005; g = "#8fa39a"; n = (18, 10, 6)[l]
    b.lathe([(.034, 0), (.056, .018), (.060, .040), (.046, .070), (.024, .080), (.022, .084), (.008, .090), (.010, .100)], n, (-.085, .015, z), mat="tile", color=g, caps="both", smooth=70); b.tube(spline([(-.030, .015, z+.035), (-.005, .015, z+.050), (.010, .015, z+.078)], (3, 1, 1)[l]), .0085, (8, 5, 4)[l], "tile", g); bent(b, [(-.138, .015, z+.062), (-.176, .015, z+.060), (-.172, .015, z+.022), (-.140, .015, z+.020)], .0055, "tile", g, fillet=.02, up=(0, 1, 0))
    for x, y in ((.075, -.045), (.105, .055)): b.lathe([(.020, 0), (.034, .022), (.037, .052), (.034, .052), (.031, .034)], n, (x, y, z), mat="tile", color=g, caps="bottom", smooth=70); b.lathe([(.0325, .042), (0, .0422)], n, (x, y, z), mat="tile", color=TINT, caps="none")



@P(G, "meal-done", "M", use="다 먹은 상. 식탁 윗면에", ground=False)
def _(b, l):
    """다 비운 상차림: 겹친 빈 그릇과 접시, 놓인 수저, 구긴 냅킨"""
    tray(b, l, .43, .33, TRAY); z = .005; bowl(b, .098, .078, (-.075, .010, z), l); bowl(b, .062, .054, (.125, -.070, z), l); bowl(b, .042, .026, (.105, .085, z), l); bowl(b, .042, .026, (.105, .085, z+.012), l); lump(b, .060, .050, .030, (.180, .050, z+.012), (12, 20, 30), "paper", "#f3f2ee")
    n = (16, 10, 6)[l]; b.lathe([(.060, .0), (.0, .0005)], n, (-.075, .010, z+.012), mat="plastic", color="#c98a5a", caps="none"); b.lathe([(.040, 0), (0, .0005)], n, (.125, -.070, z+.010), mat="plastic", color="#a8713f", caps="none")
    with b.at((-.070, .0, z+.050), (0, 28, 24)): spoons(b, (0, 0, 0), l, 0)


@P(G, "meal-dark", "M", use="교직원 식당 식탁 윗면에. 45 x 34cm", ground=False)
def _(b, l):
    """교직원 식당 상차림: 검은 나무결 쟁반, 흰 그릇 여섯"""
    meal(b, l, "#2a2622", .46, .34, "fry", "stew", "kimchi", "salad", "namul")


@P(GD, "meal-comp", "M", use="두레미담. 38 x 28cm", ground=False)
def _(b, l):
    """두레미담 상차림: 여섯 칸 흰 식판에 골고루 담은 반찬과 밥, 국그릇"""
    W, D, h = .385, .285, .022; c = "#f1f0ec"; K = [(-.155, .075, .060, "kimchi"), (-.045, .075, .095, "namul"), (.080, .075, .110, "meat"), (.165, .085, .035, None), (-.095, -.060, .170, "rice"), (.100, -.060, .165, "salad")]
    body(b, W, D, [(.010, 0), (0, h)] if l else [(.012, 0), (.002, h*.8), (0, h)], .025, (3, 2, 1)[l], color=c, caps="bottom", smooth=40)
    b.quad((-W/2+.004, -D/2+.004, h*.98), (W/2-.004, -D/2+.004, h*.98), (W/2-.004, D/2-.004, h*.98), (-W/2+.004, D/2-.004, h*.98), "plastic", c)
    for i, (x, y, w, f) in enumerate(K):
        d = .105 if y > 0 else .125
        if l < 2: body(b, w, d, [(0, h*.985), (.004, h*.985+.0006)], .014, (2, 1)[l], (x, y, 0), color="#d5d4cf", caps="top")
        if f and f != "salad": pal, rough, bit, bp = FOOD[f]; heap(b, w-.02, d-.02, h*.99, .020 if f != "rice" else .030, (6, 4, 1)[l], pal, (x, y), rough, seed=i+3); (l == 0 and bp and bits(b, 9, (x-w*.35, y-d*.35, x+w*.35, y+d*.35), h+.010, max(.010, bit*.8), bp, i))
    dish(b, l, .066, .062, (.100, -.055, h*.7), "stew", 2, .72, "#f1f0ec", None); spoons(b, (.215, -.02, .001), l, 0)


def pot(b, l, at, kind, seed=4, r=.074):
    """받침에 올린 뚝배기와 국물"""
    n = (16, 10, 6)[l]; x, y, z = at; b.cyl(.095, .010, at, mat="wood", color="#8a5f3f", n=n); b.lathe([(.055, .0), (.078, .030), (.080, .062), (.074, .066), (.070, .050)], n, (x, y, z+.010), mat="tile", color="#2d2723", caps="bottom", smooth=60)
    pal, bp = {"tofu": (FOOD["soup"][0], ("#f6f1e4", "#5b8a38", "#f1c44a")), "guk": (("#e9e2d0", "#f1ebdb", "#dcd2bb"), ("#b98a6a", "#6f9a4a", "#c9a184")), "bul": (("#6d4027", "#83502f", "#5a3320"), ("#8a5a3a", "#e6dcc4", "#6f9a4a", "#5a3320"))}[kind]
    heap(b, 0, 0, z+.058, .004 if kind != "bul" else .016, (6, 4, 2)[l], pal, (x, y), .3, .071, seed); (l == 0 and bits(b, 12, (x-.042, y-.042, x+.042, y+.042), z+(.060 if kind != "bul" else .066), .014, bp, seed+1))


@P(GD, "meal-gukbap", "M", use="제3식당. 43 x 33cm", ground=False)
def _(b, l):
    """돼지국밥 한 상: 분홍 갈색 식판, 뽀얀 국물 뚝배기, 밥, 깍두기, 부추"""
    tray(b, l, .43, .33, TRAY); z = .005; pot(b, l, (-.035, .040, z), "guk"); dish(b, l, .055, .050, (.130, -.070, z), "rice", 1, .74); dish(b, l, .042, .026, (.140, .075, z), "kimchi", 3); dish(b, l, .042, .026, (-.150, -.085, z), "namul", 4); spoons(b, (.030, -.115, z), l, 88)


@P(GD, "meal-bulgogi", "M", use="제3식당. 43 x 33cm", ground=False)
def _(b, l):
    """뚝배기 불고기 한 상: 분홍 갈색 식판, 자작한 불고기 뚝배기, 밥, 김치, 샐러드"""
    tray(b, l, .43, .33, TRAY); z = .005; pot(b, l, (-.035, .040, z), "bul", 7); dish(b, l, .055, .050, (.130, -.070, z), "rice", 1, .74); dish(b, l, .042, .026, (.140, .075, z), "kimchi", 3); dish(b, l, .046, .030, (-.150, -.080, z), "salad", 4); spoons(b, (.030, -.115, z), l, 88)


@P(GD, "meal-udon", "M", use="푸드코트. 44 x 32cm", ground=False)
def _(b, l):
    """돈가스와 우동: 갈색 쟁반, 우동 그릇, 썬 돈가스 접시, 단무지"""
    tray(b, l, .44, .32, "#6b4a35"); z = .005; x, y, r = -.105, .020, .092; bowl(b, r, .075, (x, y, z), l, "#26231f", None); R = random.Random(5); n = (18, 11, 6)[l]
    b.lathe([(r*.86, 0), (0, .0004)], n, (x, y, z+.055), mat="plastic", color="#a8743c", caps="none")
    if l < 2:
        for i in range((9, 5)[l]): a = R.random()*pi; o = (R.random()-.5)*.07; p = [(x+cos(a)*t-sin(a)*o, y+sin(a)*t+cos(a)*o, z+.056+.004*(1-abs(t)/.07)) for t in (-.06, -.02, .02, .06)]; b.tube(p, .0042, (5, 3)[l], "plastic", "#f1ead6")
        for q, c in ((.6, "#e8e2d4"), (2.4, "#5b8a38"), (4.3, "#d8602c")): b.cyl(.016, .004, (x+.045*cos(q), y+.045*sin(q), z+.058), mat="plastic", color=c, n=(10, 6)[l], caps="top")
    plate(b, .098, .018, (.105, .040, z), l, "#f1f0ec", None)
    for i in range((5, 5, 1)[l]): w = .024 if l < 2 else .125; b.box(w, .080, .021, (.050+.027*i if l < 2 else .105, .030, z+.011), (0, 0, 6), "plastic", ("#c5842f", "#b97828", "#cd8f3a")[i % 3], bevel=.004 if l == 0 else 0)
    heap(b, 0, 0, z+.010, .026, (4, 3, 2)[l], ("#dfe8c2", "#cfdda8", "#eef2d8"), (.105, .098), .8, .034, 4); dish(b, l, .036, .022, (.180, -.095, z), "kimchi", 3, line=None); spoons(b, (.030, -.120, z), l, 88)



@P(GD, "meal-pot", "M", use="푸드코트. 44 x 32cm", ground=False)
def _(b, l):
    """푸드코트 상차림: 갈색 쟁반, 뚝배기 순두부찌개, 밥공기, 찬 둘, 물컵"""
    tray(b, l, .44, .32, "#6b4a35"); z = .005; n = (16, 10, 6)[l]; x, y = -.03, .035
    b.cyl(.095, .010, (x, y, z), mat="wood", color="#8a5f3f", n=n); b.lathe([(.055, .0), (.078, .030), (.080, .062), (.074, .066), (.070, .050)], n, (x, y, z+.010), mat="tile", color="#2d2723", caps="bottom", smooth=60); pal, rough, bit, bp = FOOD["soup"]; heap(b, 0, 0, z+.058, .004, (6, 4, 2)[l], pal, (x, y), .3, .071, 4); (l == 0 and bits(b, 10, (x-.04, y-.04, x+.04, y+.04), z+.060, .014, ("#f6f1e4", "#5b8a38", "#f1c44a"), 5))
    dish(b, l, .055, .052, (.135, -.060, z), "rice", 1, .76, "#c9cdcf", None); dish(b, l, .042, .026, (.140, .080, z), "kimchi", 3, line=None); dish(b, l, .038, .024, (-.165, -.085, z), "namul", 6, line=None); b.lathe([(.028, 0), (.034, .085), (.031, .085), (.028, .040)], n, (-.170, .080, z), mat="stainless", color="#d5d9db", caps="bottom", smooth=60); spoons(b, (.035, -.115, z), l, 88)


@P(G, "table-set", "S", use="식탁 윗면 창 쪽 끝에", ground=False)
def _(b, l):
    """식탁 위 물건: 철제 냅킨꽂이와 흰 냅킨, 소금통과 후추통, 세움 안내판"""
    b.box(.105, .055, .085, (0, 0, 0), mat="chrome", color="#c9cdcf", bevel=.004 if l == 0 else 0); b.box(.085, .012, .020, (0, -.0245, .035), mat="dark", color="#1c1d1f", open="+y")
    if l < 2: b.prism([(-.040, 0), (.040, 0), (.022, .036), (-.022, .036)], .006, (0, .003, .083), (90, 0, 0), "paper", "#f6f6f3")
    for x in (.085, .118): b.lathe([(.013, 0), (.0145, .050), (.012, .062), (.008, .070)], (10, 6, 4)[l], (x, .008, 0), mat="tile", color="#f2f1ec", caps="top", smooth=60)
    b.box(.075, .004, .105, (-.105, .004, 0), (-8, 0, 0), "clear" if l < 2 else "paper", "#e9ecec"); b.quad((-.140, -.0125, .012), (-.070, -.0125, .012), (-.070, .0015, .098), (-.140, .0015, .098), "paper", "#e3c9a0")


@P(G, "kettle", "S", use="식탁 위", ground=False)
def _(b, l):
    """스테인리스 물주전자: 둥근 몸, 굽은 주둥이, 검은 손잡이"""
    n = (18, 10, 6)[l]; b.lathe([(.060, 0), (.072, .015), (.074, .070), (.058, .125), (.040, .142), (.038, .148), (.010, .156), (.010, .168)] if l < 2 else [(.066, 0), (.072, .06), (.030, .155)], n, mat="chrome", color="#cbd0d2", caps="both", smooth=60)
    b.tube(spline([(.062, 0, .045), (.105, 0, .070), (.118, 0, .118), (.140, 0, .140)], (3, 1, 1)[l]), .0105, (8, 5, 4)[l], "chrome", "#cbd0d2"); bent(b, [(-.052, 0, .130), (-.115, 0, .125), (-.112, 0, .045), (-.070, 0, .035)], .0065, "plastic", BLACK, fillet=.03, up=(0, 1, 0))


# ── 칸막이와 화단 ─────────────────────────
@P(G, "screen-panel", "XS", nominal=(2.4, 1.1, 0), stretch="xy", tint="#1f5c49(짙은 초록)", use="size [길이, 높이 1.10, 1]. 두께 6cm")
def _(b, l):
    """식탁 줄 사이 칸막이: 두께 60mm 칠판, 가운데 높이의 가로 줄눈, 밑 알루미늄 받침"""
    c = TINT; e = .003 if l < 2 else 0; A, B = (0, 0, .5), (1, 0, .5)
    for z0, a0, z1, a1 in (((.030, 0, -.420, 1), (-.412, 1, 0, 1)) if l < 2 else ((.030, 0, 0, 1),)):
        P0, P1 = (0, a0, .5), (1, a0, .5); V, An = [], []
        for ax, s in ((0, 1), (1, -1)):
            for y, z, a in ((-.030, z0, a0), (.030, z0, a0), (.030, z1, a1), (-.030, z1, a1)): V.append((0, y, z)); An.append((ax, a, .5))
        b.raw(V, [[0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [1, 5, 4, 0], [1, 0, 3, 2], [4, 5, 6, 7]], "panel", c, 30, anchors=An)
    if l < 2: ext(b, [(-.026, -.425), (.026, -.425), (.026, -.408), (-.026, -.408)], "x", .004, -.004, (0, 1, .5), (1, 1, .5), "dark", "#16261f")
    ext(b, [(-.022, 0), (.022, 0), (.022, .032), (-.022, .032)], "x", .01, -.01, A, B, "alu", ALU)


def foliage(b, k, box, z, h, size, uv, seed=1, pal=("#ffffff", "#dfe8d2", "#c6d4b6")):
    """잎 무더기: 그림판의 잎 덩굴 카드(앞뒤 두 면)를 이리저리 눕혀 겹친다. box (x0,y0,x1,y1), uv 는 그림 자리 목록"""
    R = random.Random(seed); m = ((box[0]+box[2])/2, (box[1]+box[3])/2)
    for i in range(k):
        x, y = lerp(box[0], box[2], (i+R.random())/k), lerp(box[1], box[3], R.random()); s = size*(.80+.45*R.random()); a = R.random()*2*pi; el = R.uniform(.15, 1.05); q = uv[i % len(uv)]
        u = Vector((-sin(a), cos(a), 0)); v = Vector((cos(a)*sin(el), sin(a)*sin(el), cos(el))) if i % 2 else Vector((cos(a)*cos(el*.5), sin(a)*cos(el*.5), sin(el*.5))); c = Vector((x, y, z+h*(.25+.75*R.random()))); V = [(c-u*s*.5-v*s*.5)[:], (c+u*s*.5-v*s*.5)[:], (c+u*s*.5+v*s*.5)[:], (c-u*s*.5+v*s*.5)[:]]
        n = Vector(((x-m[0])*.4, (y-m[1])*3, 1)).normalized()[:]; t = [(q[0], q[1]), (q[2], q[1]), (q[2], q[3]), (q[0], q[3])]; b.raw(V, [[0, 1, 2, 3], [3, 2, 1, 0]], "photo", R.choice(pal), 80, uv=[t, t[::-1]], normals=[n]*4, ao=[.55 if p[2] < z+h*.35 else 1. for p in V])


@P(G, "planter-rail", "M", tint="", use="원점 바닥 가운데. 1.20 x 1.10 x 0.38. 옆으로 1.20 씩 잇는다. 끝에는 planter-end")
def _(b, l):
    """화단 칸막이: 회색 가로 널 다섯 장, 스테인리스 윗테, 흙과 늘푸른 잎"""
    W, D, H = 1.2, .38, 1.0; g = "#5b5e62"; k = 5 if l < 2 else 1; hh = (H-.10)/k
    b.box(W, D-.024, H-.02, (0, 0, .04), mat="dark", color="#1b1c1e", open="+z-z")
    for i in range(k):
        for s in (-1, 1): b.box(W, .014, hh-(.012 if l < 2 else 0), (0, s*(D/2-.007), .06+hh*i), mat="wood", color=g, bevel=.0025 if l == 0 else 0, open="" if l == 0 else ("-y" if s > 0 else "+y"))
    for s in (-1, 1): b.box(W, .020, .060, (0, s*(D/2-.006), H-.035), mat="stainless", color=SUS, bevel=.002 if l == 0 else 0)
    b.quad((-W/2, -D/2+.01, H-.04), (W/2, -D/2+.01, H-.04), (W/2, D/2-.01, H-.04), (-W/2, D/2-.01, H-.04), "soil", "#3b2e24")
    foliage(b, (44, 26, 14)[l], (-W/2+.06, -D/2+.05, W/2-.06, D/2-.05), H-.02, .13, (.25, .29, .36)[l], list(in_food_atlas.IVY_UV.values()), 4)


@P(G, "planter-end", "XS", use="planter-rail 줄의 끝 막음. 앞(+z)이 바깥")
def _(b, l):
    """화단 칸막이 끝판"""
    k = 5 if l < 2 else 1; hh = .90/k
    for i in range(k): b.box(.38, .016, hh-(.012 if l < 2 else 0), (0, 0, .06+hh*i), mat="wood", color="#5b5e62", bevel=.0025 if l == 0 else 0)
    b.box(.38, .020, .060, (0, 0, .965), mat="stainless", color=SUS); b.box(.37, .010, .98, (0, .010, .02), mat="dark", color="#1b1c1e")


# ── 기계 ─────────────────────────
@P(G, "kiosk-ticket", "M", use="벽을 등지고. 앞이 +z. 0.56 x 1.72 x 0.46. 화면은 0.36 x 0.62, 가운데 높이 1.26(그림은 방에서 붙인다)")
def _(b, l):
    """식권 발매기: 검은 철함, 세로 큰 화면, 카드와 영수증 구멍, 아래 문"""
    c = "#151618"; W, D = .56, .46; q = .006 if l == 0 else 0
    b.box(W, D, .80, (0, 0, .03), mat="panel", color=c, bevel=q); b.box(W-.02, .30, .87, (0, .07, .83), mat="panel", color=c, bevel=q); b.prism([(-.225, .83), (-.085, .83), (-.085, 1.70), (-.145, 1.70)], W-.03, (-(W-.03)/2, 0, 0), (90, 0, 90), "panel", "#0d0e0f")
    t = math.degrees(math.atan2(.08, .87)); face_ = lambda x0, z0, x1, z1, col, m="panel", o=.0015: b.raw([(x, -.225+(.08/.87)*(z-.83)-o, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))], [[0, 1, 2, 3]], m, col)
    face_(-.19, .94, .19, 1.58, "#eef3f6", "lamp" if l < 2 else "panel"); face_(-.10, 1.30, .10, 1.43, "#2f6fd0", "panel", .003); face_(-.10, 1.13, .10, 1.26, "#35b04a", "panel", .003)
    b.box(.50, .02, .12, (0, -D/2-.004, .70), mat="panel", color="#24262a", bevel=q)
    if l < 2:
        for x, w, col in ((-.17, .09, "#3a3d40"), (.0, .10, "#d9b52a"), (.16, .09, "#3a3d40")): b.box(w, .024, .035, (x, -D/2-.016, .742), mat="plastic", color=col, bevel=q/2)
        b.box(.20, .010, .05, (0, -D/2-.006, .50), mat="dark", color="#050506"); groove(b, -.255, .06, .255, .66, -D/2-.0008, .003); b.cyl(.010, .006, (.225, -D/2, .36), (90, 0, 0), "chrome", CHROME, 8)
    b.box(W-.04, D-.05, .035, (0, 0, 0), mat="dark", color="#0b0b0c")


@P(G, "kiosk-desk", "M", use="앞이 +z. 0.52 x 1.32 x 0.42")
def _(b, l):
    """작은 식권 발매기: 흰 두 기둥 받침, 앞으로 기운 가로 화면, 숫자판과 카드 구멍"""
    w = "#e9eaea"
    for s in (-1, 1): b.box(.06, .20, .86, (s*.20, .03, .02), mat="panel", color=w, bevel=.006 if l == 0 else 0)
    b.box(.50, .40, .022, (0, .02, 0), mat="panel", color=w, bevel=.004 if l == 0 else 0); pr = [(-.20, .86), (.12, .86), (.12, 1.32), (.05, 1.32), (-.20, .98)]; b.prism(pr, .52, (-.26, 0, 0), (90, 0, 90), "panel", w, bevel=.006 if l == 0 else 0)
    u = (Vector((0, .05, 1.32))-Vector((0, -.20, .98))); n = Vector((0, -u.z, u.y)).normalized(); at = lambda x, t, o=.002: (Vector((x, -.20, .98))+u*t+n*o)[:]
    b.quad(at(-.245, .06), at(.245, .06), at(.245, .96), at(-.245, .96), "panel", "#141517"); b.quad(at(-.20, .14, .004), at(.20, .14, .004), at(.20, .88, .004), at(-.20, .88, .004), "lamp" if l < 2 else "panel", "#e6f0f6")
    for t, c in ((.52, "#2f6fd0"), (.24, "#35b04a")): b.quad(at(-.11, t, .006), at(.11, t, .006), at(.11, t+.20, .006), at(-.11, t+.20, .006), "panel", c)
    if l < 2: b.box(.09, .012, .07, (.13, -.204, .89), mat="plastic", color="#2a2c2e", bevel=.002); b.box(.10, .012, .018, (-.08, -.204, .915), mat="dark", color="#0c0c0d")


@P(GS, "micro-bar", "L", use="창 밑이나 벽에. 앞이 +z. 2.40 x 1.42 x 0.60")
def _(b, l):
    """전자레인지 대: 흰 벽돌 무늬 앞면 수납장, 흰 상판, 전자레인지 둘, 온수기 둘"""
    w = "#e6e5e0"; W, D = 2.4, .58
    b.box(W, D, .88, (0, .01, .04), mat="panel", color=w, open="-z"); b.box(W+.03, D+.03, .030, (0, 0, .92), mat="tile", color="#f0f0ed", bevel=.004 if l == 0 else 0); b.box(W-.04, D-.08, .04, (0, .02, 0), mat="dark", color="#2c2d2f")
    y = -D/2+.01
    if l < 2:
        n = (12, 6)[l]
        for j in range(3):
            for i in range(n): p = W/n; x = -W/2+p*(i+.5)+(p/2 if j % 2 else 0); (x < W/2-.03) and b.box(p-.008, .012, .062, (x, y-.004, .70+.068*j), mat="plaster", color="#dedcd6", bevel=.004 if l == 0 else 0)
        for i in range(4): groove(b, -W/2+.6*i+.008, .06, -W/2+.6*(i+1)-.008, .685, y-.0008, .003, "#8d8c88")
    for x, s in ((-.02, .95), (.66, 1.05)):
        with b.at((x, .0, .95), (0, 0, 0), (s, s, s)):
            b.box(.54, .40, .30, (0, 0, .012), mat="stainless", color="#c4c8ca", bevel=.004 if l == 0 else 0); b.quad((-.262, -.2015, .020), (.262, -.2015, .020), (.262, -.2015, .304), (-.262, -.2015, .304), "panel", "#1a1b1d"); b.quad((-.225, -.2025, .060), (.090, -.2025, .060), (.090, -.2025, .265), (-.225, -.2025, .265), "glass", "#20262a")
            if l < 2: rod(b, (.135, -.225, .07), (.135, -.225, .255), .009, mat="chrome", color=CHROME); b.quad((.170, -.2028, .235), (.250, -.2028, .235), (.250, -.2028, .270), (.170, -.2028, .270), "lamp", "#3b86d6"); [b.quad((.172+.028*i, -.2028, .075+.035*j), (.192+.028*i, -.2028, .075+.035*j), (.192+.028*i, -.2028, .098+.035*j), (.172+.028*i, -.2028, .098+.035*j), "panel", "#3a3d41") for i in range(3) for j in range(4) if l == 0]
    for x in (-.98, -.70):
        b.box(.23, .40, .47, (x, .02, .95), mat="stainless", color=SUS, bevel=.005 if l == 0 else 0); b.quad((x-.10, -.1815, 1.22), (x+.10, -.1815, 1.22), (x+.10, -.1815, 1.39), (x-.10, -.1815, 1.39), "panel", "#24262a"); b.quad((x-.03, -.183, 1.33), (x+.03, -.183, 1.33), (x+.03, -.183, 1.36), (x-.03, -.183, 1.36), "lamp", "#e2402f")
        if l < 2: b.cyl(.012, .05, (x, -.20, 1.20), mat="chrome", color=CHROME, n=8); b.box(.035, .05, .02, (x, -.205, 1.25), mat="plastic", color="#c0392b"); b.cyl(.085, .012, (x, -.255, .952), mat="stainless", color=SUSD, n=(14, 8)[l], caps="top")


@P(GD, "bev-urn", "M", tint="", use="상판이나 받침 위", ground=False)
def _(b, l):
    """식혜와 차를 담는 스테인리스 통: 가로 골 몸통, 뚜껑, 옆 손잡이, 파란 꼭지"""
    n = (20, 12, 7)[l]; r = .175; P_ = [(r, 0)]; k = (7, 4, 0)[l]
    for i in range(k): z = .05+.42*i/k; P_ += [(r, z), (r+.007, z+.014), (r, z+.034)] if l == 0 else [(r, z), (r+.006, z+.03)]
    b.lathe(P_+[(r, .50), (r+.004, .505), (r+.004, .515)], n, mat="stainless", color="#cfd3d5", caps="bottom", smooth=60); b.lathe([(r+.002, .515), (r*.55, .545), (.030, .552)], n, mat="stainless", color="#d7dbdd", caps="top", smooth=50); b.cyl(.022, .030, (0, 0, .550), mat="plastic", color=BLACK, n=(10, 6, 4)[l], bevel=.005)
    for s in (-1, 1): bent(b, [(s*r, -.05, .40), (s*(r+.045), -.05, .40), (s*(r+.045), .05, .40), (s*r, .05, .40)], .006, "chrome", CHROME, fillet=.015)
    b.cyl(.013, .07, (0, -r+.005, .055), (90, 0, 0), "chrome", CHROME, (8, 5, 4)[l]); b.box(.018, .022, .045, (0, -r-.062, .060), mat="plastic", color="#2467b5", bevel=.004 if l == 0 else 0); b.cyl(.009, .03, (0, -r-.060, .025), mat="chrome", color=CHROME, n=(8, 5, 4)[l])


# ── 주방 ─────────────────────────
@P(GS, "hood-steel", "S", nominal=(3, 0, 0), stretch="x", ground=False, use="원점은 천장 면. 아래로 0.62. size [길이,1,1]. 깊이 1.15")
def _(b, l):
    """주방 후드: 비스듬한 스테인리스 갓, 안쪽 기름 거름판, 줄 조명"""
    A, B = (0, 0, .5), (1, 0, .5); p = [(-.575, -.62), (.575, -.62), (.575, -.52), (.36, -.10), (.36, 0), (-.36, 0), (-.36, -.10), (-.575, -.52)]
    ext(b, p, "x", 0, 0, A, B, "stainless", SUS, True, 20); V = lambda y0, y1, z: [(.02, y0, z), (.02, y1, z), (-.02, y0, z), (-.02, y1, z)]
    b.raw(V(-.545, .545, -.6212), [[0, 1, 3, 2]], "dark", "#3a3d40", anchors=[A, A, B, B])
    if l < 2:
        for i in range((9, 5)[l]): y = -.46+.92*i/((9, 5)[l]-1); ext(b, [(y-.022, -.632), (y+.022, -.632), (y+.010, -.622), (y-.010, -.622)], "x", .03, -.03, A, B, "stainless", "#a4a9ac", False)
        b.raw(V(-.05, .05, -.6335), [[0, 1, 3, 2]], "lamp", "#fff4e0", anchors=[A, A, B, B])


@P(GS, "range-pots", "L", use="주방 뒤쪽. 앞이 +z. 1.80 x 1.45 x 0.85")
def _(b, l):
    """주방 화구: 스테인리스 가스레인지와 국솥 둘, 볶음 솥, 뒤판과 국자"""
    W, D = 1.8, .82; n = (22, 12, 7)[l]; q = .004 if l == 0 else 0
    b.box(W, D, .70, (0, 0, .12), mat="stainless", color=SUS, bevel=q); b.box(W, .03, .52, (0, D/2-.015, .82), mat="stainless", color="#bfc4c6", bevel=q)
    for x in (-.82, .82): [b.cyl(.024, .12, (x, y, 0), mat="stainless", color=SUSD, n=(8, 5, 4)[l], caps="none") for y in (-.33, .33)]
    if l < 2: b.box(W-.04, .012, .11, (0, -D/2-.004, .69), mat="stainless", color="#d5d9db"); [b.cyl(.024, .030, (-.72+.29*i, -D/2-.008, .745), (90, 0, 0), "plastic", BLACK, (10, 6)[l], bevel=.004) for i in range(6)]; [groove(b, -.88+.60*i, .15, -.30+.60*i, .66, -D/2-.0008, .004) for i in range(3)]
    for x, r, h in ((-.60, .215, .36), (0, .235, .40)):
        b.lathe([(r, 0), (r, h), (r+.008, h+.004), (r+.004, h+.012), (r-.008, h+.008), (r-.008, h-.05)], n, (x, 0, .835), mat="stainless", color="#ced2d4", caps="bottom", smooth=40); heap(b, 0, 0, .835+h-.05, .001, 4 if l < 2 else 2, FOOD["stew"][0], (x, 0), 0, r-.008)
        for s in (-1, 1): bent(b, [(x+s*r, -.05, .835+h*.75), (x+s*(r+.05), -.05, .835+h*.75), (x+s*(r+.05), .05, .835+h*.75), (x+s*r, .05, .835+h*.75)], .008, "chrome", CHROME, fillet=.015)
    b.lathe([(.05, 0), (.17, .05), (.27, .15), (.275, .15), (.255, .14), (.16, .055), (.0, .02)], n, (.62, -.02, .85), mat="iron", color="#3a3a3c", caps="bottom", smooth=60); b.lathe([(.20, 0), (.20, .015)], n, (.62, -.02, .822), mat="iron", color="#1f1f21")
    if l < 2: rod(b, (-.75, D/2-.06, 1.27), (.75, D/2-.06, 1.27), .008, mat="chrome", color=CHROME); [(b.box(.016, .003, .27, (-.55+.16*i, D/2-.066, .985), mat="chrome", color=CHROME), b.lathe([(0, -.02), (.036, -.004), (.040, .012)], (10, 6)[l], (-.55+.16*i, D/2-.075, .965), (75, 0, 0), "chrome", CHROME, "none", smooth=70)) for i in range(5)]


@P(GS, "fridge-four", "M", use="주방 뒤쪽 벽. 앞이 +z. 1.26 x 1.93 x 0.80")
def _(b, l):
    """업소용 네 문 냉장고: 스테인리스 문 넷과 세로 손잡이, 위 기계실 살과 온도 표시"""
    W, D, H = 1.26, .78, 1.93; b.box(W, D, H-.12, (0, .01, .10), mat="stainless", color="#bfc4c6", bevel=.004 if l == 0 else 0); y = -D/2+.01
    for x in (-.315, .315):
        for z, h in ((.14, .74), (.90, .80)):
            b.box(.61, .030, h, (x, y-.014, z), mat="stainless", color="#d0d4d6", bevel=.006 if l == 0 else 0, open="+y")
            if l < 2: s = -1 if x > 0 else 1; b.box(.022, .030, .20, (x+s*.265, y-.042, z+h/2-.10), mat="plastic", color="#3a3d40", bevel=.004 if l == 0 else 0)
    b.box(W-.02, .014, .17, (0, y-.006, 1.74), mat="stainless", color="#c6cacc"); b.quad((-.10, y-.0145, 1.80), (.10, y-.0145, 1.80), (.10, y-.0145, 1.86), (-.10, y-.0145, 1.86), "dark", "#101214")
    if l < 2: b.quad((-.05, y-.0152, 1.815), (.05, y-.0152, 1.815), (.05, y-.0152, 1.845), (-.05, y-.0152, 1.845), "lamp", "#ff5a3a"); [b.box(.38, .004, .006, (.38*s, y-.0145, 1.765+.018*i), mat="dark", color="#3a3d40") for i in range((7, 4)[l]) for s in (-1, 1)]
    for x in (-.55, .55): [b.cyl(.022, .10, (x, yy, 0), mat="stainless", color=SUSD, n=(8, 5, 4)[l], caps="none") for yy in (-.30, .32)]


@P(GS, "shelf-steel", "L", use="주방 뒤쪽 벽이나 배식대 안. 앞이 +z. 1.50 x 1.75 x 0.50")
def _(b, l):
    """주방 선반: 스테인리스 네 단에 겹친 그릇과 접시, 식판, 양푼"""
    W, D = 1.5, .48; Z = (.18, .62, 1.06, 1.50); R = random.Random(5)
    for x in (-W/2+.02, W/2-.02): [b.cyl(.0175, 1.75, (x, y, 0), mat="stainless", color=SUS, n=(8, 6, 4)[l], caps="top") for y in (-D/2+.02, D/2-.02)]
    for z in Z: b.box(W, D, .025, (0, 0, z), mat="stainless", color="#cfd3d5", bevel=.003 if l == 0 else 0)
    for j, z in enumerate(Z):
        x = -W/2+.16
        while x < W/2-.10:
            k = R.choice((4, 5, 6)); t = (j+int(x*10)) % 3; n = (12, 8, 5)[l]
            if t == 0:  # 겹친 그릇
                r, h = .072, .055; P_ = []
                for i in range(k if l == 0 else 1): P_ += [(r*(.62 if i == 0 else .93), .022*i+(h*.7 if i else 0)), (r, .022*i+h)] if l == 0 else [(r*.7, 0), (r, h), (r, .022*k+h)]
                b.lathe(P_, n, (x, -.10, z+.025), mat="tile", color=MEL, caps="both", smooth=70); b.lathe(P_, n, (x, .10, z+.025), mat="tile", color=MEL, caps="both", smooth=70); x += .17
            elif t == 1: r = .115; b.lathe([(r*.6, 0), (r, .018), (r, .018+.010*k), (r*.7, .008+.010*k)], n, (x+.03, 0, z+.025), mat="tile", color=MEL, caps="both", smooth=30); x += .26
            else: b.lathe([(.10, 0), (.16, .10), (.165, .10), (.15, .085), (.095, .02)], n, (x+.08, 0, z+.025), mat="stainless", color="#d2d6d8", caps="both", smooth=40); x += .36
    trays(b, l, 12, (W/2-.26, 0, Z[0]+.026), .40, .32, seed=8)


@P(GD, "rice-warmer", "M", use="배식대 안쪽이나 자율 배식대 옆. 앞이 +z. 0.62 x 1.30 x 0.66")
def _(b, l):
    """보온고: 스테인리스 함, 유리문 두 짝과 안의 선반, 온도 조절판, 바퀴"""
    W, D, H = .62, .62, 1.16; q = .005 if l == 0 else 0
    b.box(W, .02, H, (0, D/2-.01, .12), mat="stainless", color=SUSD); [b.box(.03, D, H, (s*(W/2-.015), 0, .12), mat="stainless", color=SUS, bevel=q) for s in (-1, 1)]; b.box(W, D, .14, (0, 0, H-.02), mat="stainless", color="#d0d4d6", bevel=q); b.box(W, D, .05, (0, 0, .12), mat="stainless", color=SUS, bevel=q)
    for z in (.42, .70, .94): b.box(W-.06, D-.05, .008, (0, .0, z), mat="stainless", color="#b9bec1")
    if l < 2:
        for z in (.428, .708): [bowl(b, .065, .05, (x, y, z), 2 if l else 1, MEL, None) for x in (-.18, -.02, .15) for y in (-.12, .10)]
        b.quad((-.27, -.24, .175), (.27, -.24, .175), (.27, -.24, .40), (-.27, -.24, .40), "stainless", "#9aa0a3")
    b.box(W-.05, .008, H-.21, (0, -D/2+.010, .175), mat="clear", color="#cfe0dd"); b.box(.030, .022, H-.21, (0, -D/2+.004, .175), mat="stainless", color=SUS)
    b.quad((-.26, -D/2-.001, H+.00), (.26, -D/2-.001, H+.00), (.26, -D/2-.001, H+.10), (-.26, -D/2-.001, H+.10), "panel", "#2a2c30")
    if l < 2: b.quad((-.08, -D/2-.002, H+.03), (.08, -D/2-.002, H+.03), (.08, -D/2-.002, H+.075), (-.08, -D/2-.002, H+.075), "lamp", "#ff6a3a"); [b.cyl(.016, .02, (x, -D/2, H+.05), (90, 0, 0), "plastic", "#c9cccd", (10, 6)[l], bevel=.003) for x in (-.18, .18)]
    [caster(b, (s*.25, y, 0), 30, .045, .022, .004, hood=False) for s in (-1, 1) for y in (-.24, .24)]


# ── 자율 배식 섬과 진열장 ─────────────────────────
@P(GD, "buffet-island", "XL", use="홀 가운데. 양쪽에서 담는다. 2.60 x 1.45 x 1.50")
def _(b, l):
    """자율 배식 섬: 참나무 몸, 점박이 흰 인조대리석 상판, 스테인리스 음식통 두 줄(여덟), 가운데 기둥과 유리 선반, 줄 조명"""
    W, D = 2.6, 1.4; q = .004 if l == 0 else 0
    b.box(W-.16, D-.20, .76, (0, 0, .08), mat="wood", color="#b98a55", open="+z-z"); b.box(W-.24, D-.30, .08, (0, 0, 0), mat="dark", color="#26282a")
    if l < 2: [b.box(.006, .004, .74, (-W/2+.08+.305*i, s*(D/2-.0995), .09), mat="dark", color="#5f4527") for i in range(1, 8) for s in (-1, 1)]
    # 상판: 음식통 자리를 비운 네모 띠
    z0, z1 = .84, .90; k = 4; pw, pd = .53, .34; X = [-W/2+.13+(pw+.055)*i+pw/2 for i in range(k)]; m = "granite"; c = "#e6e4de"
    for y in (-1, 1): b.box(W, .16, z1-z0, (0, y*(D/2-.08), z0), mat=m, color=c, bevel=q); b.box(W, .10, z1-z0, (0, y*(D/2-.16-pd-.05), z0), mat=m, color=c) if y < 0 else b.box(W, .10, z1-z0, (0, y*(D/2-.16-pd-.05), z0), mat=m, color=c)
    b.box(W, .30, z1-z0-.001, (0, 0, z0), mat=m, color=c)
    for y in (-1, 1):
        yy = y*(D/2-.16-pd/2); xs = [-W/2]+[v for x in X for v in (x-pw/2, x+pw/2)]+[W/2]
        for i in range(0, len(xs), 2): a, e = xs[i], xs[i+1]; b.box(e-a, pd, z1-z0, ((a+e)/2, yy, z0), mat=m, color=c, open="+y-y")
        for i, x in enumerate(X): filled(b, l, pw, pd, .10, (x, yy, z1+.001), ("salad", "kimchi", "namul", "fry", "meat", "stew", "rice", "salad")[i+(4 if y > 0 else 0)], 20+i+int(y*9))
    for x in (-W/2+.12, 0, W/2-.12): b.cyl(.019, .56, (x, 0, z1), mat="stainless", color=SUS, n=(12, 7, 4)[l], caps="top"); (l < 2) and b.sweep([(-.006, -.013), (.006, -.013), (.006, .013), (-.006, .013)], [(x, -.33, 1.445), (x, .33, 1.445)], mat="stainless", color=SUS, up=(0, 0, 1))
    b.box(W-.10, .72, .010, (0, 0, 1.462), mat="clear", color="#dfeeea"); b.box(W-.16, .035, .020, (0, 0, 1.438), mat="alu", color=ALU); (l < 2) and b.quad((-W/2+.10, .014, 1.4372), (W/2-.10, .014, 1.4372), (W/2-.10, -.014, 1.4372), (-W/2+.10, -.014, 1.4372), "lamp", "#fff0d8")


@P(GD, "case-sample", "L", use="벽에 붙인다(뒷면이 벽). 앞이 +z. 원점 바닥, 1.90 x 1.95 x 0.42")
def _(b, l):
    """벽 진열장: 참나무 테와 짙은 나무 안벽, 유리문, 두 단에 견본 상차림과 나무 받침 식단표"""
    W, H, D = 1.9, 1.95, .42; o = "#c79a62"; q = .004 if l == 0 else 0; y0 = -D
    b.box(W, D, .62, (0, -D/2, 0), mat="wood", color=o, bevel=q)
    for s in (-1, 1): b.box(.07, D, H-.62, (s*(W/2-.035), -D/2, .62), mat="wood", color=o, bevel=q)
    b.box(W, D, .16, (0, -D/2, H-.16), mat="wood", color=o, bevel=q); b.quad((-W/2, -.02, .62), (W/2, -.02, .62), (W/2, -.02, H-.16), (-W/2, -.02, H-.16), "wood", "#4a3526"); b.box(W-.14, D-.05, .02, (0, -D/2, 1.20), mat="clear", color="#dfeeea"); b.box(W-.14, D-.03, .012, (0, -D/2, .62), mat="wood", color="#5a4030")
    for z, ms in ((.632, (("#f1f0ec", -.58), ("#f1f0ec", 0), ("#f1f0ec", .58))), (1.221, (("#2a2622", -.45), ("#2a2622", .25)))):
        for i, (c, x) in enumerate(ms):
            with b.at((x, -D/2+.02, z), (6, 0, 0)):
                if l == 2: b.box(.38, .28, .03, (0, 0, 0), mat="plastic", color=c)
                elif l == 1: b.box(.38, .27, .016, (0, 0, 0), mat="plastic", color=c); [b.lathe([(r*.6, 0), (r, h)], 7, (x_, y_, .016), mat="tile", color=k_, caps="both") for r, h, x_, y_, k_ in ((.05, .04, -.11, -.055, "#f0ede4"), (.056, .04, .10, -.055, "#b98a5a"), (.062, .02, -.01, .06, "#8a6a40"))]
                else:
                    tray(b, 1, .38, .27, c); dish(b, 1, .050, .045, (-.11, -.055, .005), "rice", i); dish(b, 1, .056, .048, (.10, -.055, .005), ("soup", "stew", "soup")[i], 2+i); dish(b, 1, .062, .022, (-.01, .060, .005), ("meat", "fry", "salad")[i], 5+i)
    if l < 2: [(b.box(.17, .05, .02, (x, y0+.09, z), mat="wood", color="#8a5f3f"), b.box(.15, .004, .11, (x, y0+.09, z+.015), (-10, 0, 0), "paper", "#f4f1e8")) for x, z in ((-.29, .632), (.29, .632), (.66, 1.221))]
    b.quad((-W/2+.07, y0+.012, .62), (W/2-.07, y0+.012, .62), (W/2-.07, y0+.012, H-.16), (-W/2+.07, y0+.012, H-.16), "clear", "#dfeeea"); b.box(.012, .018, H-.80, (0, y0+.012, .63), mat="alu", color=ALU); b.quad((W/2-.15, y0+.05, H-.162), (-W/2+.15, y0+.05, H-.162), (-W/2+.15, y0+.08, H-.162), (W/2-.15, y0+.08, H-.162), "lamp", "#ffe9c8")


# ── 어디에나 쓰는 막대와 판 ─────────────────────────
def bar_part(id, mat, bev, doc, tint, use="size [폭, 높이, 깊이]. 원점은 바닥 가운데. 창틀, 기둥, 선반, 몰딩에 쓴다"):
    @P(G, id, "XS", nominal=(1, 1, .1), stretch="xyz", tint=tint, use=use)
    def _(b, l):
        e = bev if l < 2 else 0; V, An = [], []; I = {}
        for ax, sx in ((0, 1), (1, -1)):
            for ay, sy in ((0, 1), (1, -1)):
                for az, sz in ((0, 1), (1, -1)):
                    for k in range(3 if e else 1):
                        p = [sx*e, sy*e, sz*e]
                        if e: p[k] = 0.
                        else: p = [0., 0., 0.]
                        I[ax, ay, az, k] = len(V); V.append(tuple(p)); An.append((ax, az, ay))
        F = []; ck = lambda k: k if e else 0
        def quad(vs, n):
            q = [Vector((An[v][0], An[v][2], An[v][1]))+Vector(V[v])*.01 for v in vs]; m = (q[1]-q[0]).cross(q[2]-q[0]); F.append(vs if m.dot(Vector(n)) > 0 else vs[::-1])
        for k in range(3):
            u, v = [i for i in range(3) if i != k]
            for s in (0, 1):
                c = []
                for a, d in ((0, 0), (1, 0), (1, 1), (0, 1)): t = [0, 0, 0]; t[k], t[u], t[v] = s, a, d; c.append(I[t[0], t[1], t[2], ck(k)])
                n = [0, 0, 0]; n[k] = 1 if s else -1; quad(c, n)
        if e:
            for k in range(3):
                u, v = [i for i in range(3) if i != k]
                for a in (0, 1):
                    for d in (0, 1):
                        g = lambda t_, f: (lambda t: I[t[0], t[1], t[2], f])([t_ if i == k else (a if i == u else d) for i in range(3)]); n = [0, 0, 0]; n[u], n[v] = (1 if a else -1), (1 if d else -1); F.append(None); vs = [g(0, u), g(1, u), g(1, v), g(0, v)]
                        q = [Vector(((An[x][0]), An[x][2], An[x][1]))+Vector(V[x]) for x in vs]; m = (q[1]-q[0]).cross(q[2]-q[0]); F[-1] = vs if m.dot(Vector(n)) > 0 else vs[::-1]
            for ax in (0, 1):
                for ay in (0, 1):
                    for az in (0, 1):
                        vs = [I[ax, ay, az, k] for k in range(3)]; q = [Vector(V[x]) for x in vs]; m = (q[1]-q[0]).cross(q[2]-q[0]); n = Vector((1 if ax else -1, 1 if ay else -1, 1 if az else -1)); F.append(vs if m.dot(n) > 0 else vs[::-1])
        b.raw(V, F, mat, TINT, 30, anchors=An)
    INFO[id]["doc"] = doc
bar_part("bar-metal", "panel", .0015, "칠한 쇠나 알루미늄 막대와 판(창틀, 몰딩, 기둥 싸개)", "아무 색이나")
bar_part("bar-steel", "stainless", .0015, "스테인리스 막대와 판", "#c9cdcf")
bar_part("bar-wood", "wood", .002, "나무 막대와 판(선반, 테, 카운터 앞판)", "#c08a4a(참나무), #6b4a33(호두나무)")
bar_part("bar-stone", "granite", .004, "석재 상판과 턱", "#e6e4de(흰 인조대리석), #4a4d50(짙은 화강석)")
bar_part("bar-white", "tile", .0015, "광택 흰 판(벽 패널, 기둥 싸개, 상판)", "#eeeeea")
bar_part("bar-dark", "dark", 0, "빛을 먹는 검은 판(줄눈, 틈)", "#1b1c1e")


sys.modules.setdefault("in_food", sys.modules[__name__])  # 아래 두 파일이 이 파일의 도구를 다시 읽어 부품을 두 번 등록하지 않게
for _m in ("in_food_lounge", "in_food_stage"):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), _m+".py")): __import__(_m)


def listing(path):
    """부품 표(크기와 삼각형). 방을 짤 때 본다"""
    T = []
    for g in GROUPS:
        if not g.startswith("in-food"): continue
        for p in GROUPS[g]:
            if p.data: lo, hi = p.data[0]["box"]; T.append(f"{g:15s} {p.id:16s} {hi[0]-lo[0]:.2f} x {hi[2]-lo[2]:.2f} x {hi[1]-lo[1]:.2f}  z {lo[2]:.2f}~{hi[2]:.2f} 앞뒤 {-hi[1]:.2f}~{-lo[1]:.2f}  {[len(d['i']) for d in p.data]} {p.stretch or '-'} {INFO[p.id]['tint']}")
    open(path, "a").write("\n".join(T)+"\n")


if __name__ == "__main__":
    mine = [g for g in GROUPS if g.startswith("in-food")]; args = [a for a in sys.argv[1:] if not a.startswith("-")]; fams = [a for a in args if a in mine]; ids = [a for a in args if a not in mine]; show = "--preview" in sys.argv; sys.argv = sys.argv[:1]; bad = 0
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/iv/in/food/kit"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    os.makedirs("/tmp/iv/in/food", exist_ok=True); ls = os.environ.get("LIST", "/tmp/iv/in/food/parts.txt")
    if not ids: open(ls, "w").close()
    for fam in fams or mine:
        kitlib.PARTS[:] = [p for p in GROUPS[fam] if not ids or p.id in ids]
        if not kitlib.PARTS: continue
        at = in_food_atlas.draw(kitlib.OUT) if fam == "in-food-lounge" else in_food_atlas.draw_ivy(kitlib.OUT) if fam == G else None  # 무늬 천과 잎
        try: build(fam, nominal=NOMINAL, preview=show, extra={"atlas": os.path.basename(at)} if at else None)
        except SystemExit: bad = 1
    if not ids: listing(ls)
    sys.exit(bad)

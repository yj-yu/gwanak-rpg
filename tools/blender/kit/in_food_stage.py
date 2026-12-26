"""in-food-band: 36동 합주실의 악기와 앰프. in-food-stage: 64동 방송 스튜디오의 카메라와 조명, 진행석. 상표는 넣지 않는다. 치수는 같은 종류 제품의 보통 크기다."""
import random
from indoor_lib import *
from in_food import lump
from in_food_lounge import puff
G, GB = "in-food-stage", "in-food-band"  # 방송 스튜디오, 합주실
GOLD, SHELL_, HOOP = "#b58a3a", TINT, "#cfd3d5"


def leg(b, a, c, l, r=.0085, color=HOOP): rod(b, a, c, r, mat="chrome", color=color, caps=False); foot(b, (c[0], c[1], 0), r+.006, .022)


def tripod(b, l, at, h, R=.24, r=.010, a0=30, color=HOOP, mat="chrome"):
    """접이 세 발 받침과 기둥"""
    x, y = at; rod(b, (x, y, .10), (x, y, h), r, mat=mat, color=color); z = .36
    for i in range(3):
        a = rad(a0+120*i); e = (x+R*cos(a), y+R*sin(a), .012); b.sweep([(-.009, -.0035), (.009, -.0035), (.009, .0035), (-.009, .0035)], [(x, y, z), e], mat=mat, color=color, up=(0, 0, 1)); foot(b, (e[0], e[1], 0), .013, .026)
        if l == 0: b.sweep([(-.006, -.002), (.006, -.002), (.006, .002), (-.006, .002)], [(x, y, .13), (x+R*.52*cos(a), y+R*.52*sin(a), .185)], mat=mat, color=color, up=(0, 0, 1))
    if l < 2: b.cyl(r*2.1, .045, (x, y, z-.02), mat=mat, color=color, n=(10, 6)[l]); b.cyl(r*1.9, .035, (x, y, h*.72), mat=mat, color=color, n=(10, 6)[l])


def drum(b, l, r, h, at, rot, head="#f0efe9", lugs=8, hoops=True, front=None):
    """통 하나: 색 칠한 몸통, 크롬 테, 가죽, 조임쇠"""
    n = (28, 16, 9)[l]
    with b.at(at, rot):
        b.lathe([(r, 0), (r, h)], n, mat="paint", color=TINT, caps="none", smooth=60)
        if l < 2: b.lathe([(r+.004, h-.012), (r+.009, h-.012), (r+.009, h+.010), (r+.002, h+.010), (r-.004, h-.002)], n, mat="chrome", color=HOOP, caps="none", smooth=40); b.lathe([(r-.002, .004), (r+.002, -.010), (r+.009, -.010), (r+.009, .012), (r+.004, .012)], n, mat="chrome", color=HOOP, caps="none", smooth=40)
        b.lathe([(r-.003, h+.002), (0, h+.0022)], n, mat="plastic", color=head, caps="none"); b.lathe([(r-.003, -.002), (0, -.0022)][::-1], n, mat="plastic", color=front or head, caps="none")
        for i in range(lugs if l == 0 else 0):
            a = 2*pi*(i+.5)/lugs; x, y = (r+.008)*cos(a), (r+.008)*sin(a); b.box(.014, .014, min(.05, h*.35), (x, y, h*.5-min(.05, h*.35)/2), (0, 0, math.degrees(a)), "chrome", HOOP, .003); rod(b, ((r+.012)*cos(a), (r+.012)*sin(a), .0), ((r+.012)*cos(a), (r+.012)*sin(a), h), .003, 4, "chrome", HOOP, False)


def cymbal(b, l, r, at, tilt, a=0):
    n = (28, 16, 9)[l]
    with b.at(at, (tilt, 0, a)):
        b.lathe([(r, 0), (r*.62, .012), (r*.22, .020), (r*.17, .036), (.006, .044)] if l < 2 else [(r, 0), (r*.2, .03)], n, mat="copper", color=GOLD, caps="none" if l < 2 else "top", smooth=60); b.lathe([(r, -.001), (.006, .018)][::-1], n, mat="copper", color=shade(GOLD, .8), caps="none", smooth=60)
        if l < 2: b.cyl(.013, .03, (0, 0, .044), mat="fabric", color="#8d8d8a", n=8); b.cyl(.004, .035, (0, 0, .07), mat="chrome", color=HOOP, n=5)


@P(GB, "drum-kit", "XL", tint="통 #7a1f24(와인), #1f2a44(남색), #1c1d1f(검정)", use="치는 사람이 뒤(-z)에 앉는다. 앞(+z)이 큰북 앞면. 1.75 x 1.35 x 1.60")
def _(b, l):
    """드럼 한 벌: 큰북, 작은북, 탐 둘과 플로어탐, 하이햇, 크래시와 라이드, 의자, 페달"""
    drum(b, l, .280, .42, (0, -.16, .292), (-90, 0, 0), lugs=10, front="#1b1c1e")
    for s in (-1, 1): leg(b, (s*.27, -.10, .24), (s*.40, -.18, .012), l)
    drum(b, l, .152, .22, (-.20, -.03, .640), (-12, 0, 8), lugs=6); drum(b, l, .165, .24, (.17, -.03, .630), (-12, 0, -8), lugs=6); drum(b, l, .205, .40, (.58, .33, .17), (0, 0, 0), lugs=8)
    for a in (20, 140, 260): leg(b, (.58+.22*cos(rad(a)), .33+.22*sin(rad(a)), .52), (.58+.235*cos(rad(a)), .33+.235*sin(rad(a)), .012), l, .007)
    rod(b, (-.02, .02, .55), (-.02, .02, .80), .012, mat="chrome", color=HOOP)
    if l < 2: [rod(b, (-.02, .02, .76), (x, .03, .73), .008, mat="chrome", color=HOOP) for x in (-.10, .08)]
    tripod(b, l, (-.40, .40), .50, .22, a0=10)
    drum(b, l, .178, .140, (-.40, .40, .51), (0, 0, 0), lugs=8)
    tripod(b, l, (-.80, .28), .86, .23, a0=50); cymbal(b, l, .178, (-.80, .28, .805), 0); (l < 2) and cymbal(b, l, .178, (-.80, .28, .845), 0)
    tripod(b, l, (-.62, -.32), 1.10, .27, a0=70); cymbal(b, l, .205, (-.55, -.24, 1.16), 14, 20); rod(b, (-.62, -.32, 1.09), (-.55, -.24, 1.155), .008, mat="chrome", color=HOOP)
    tripod(b, l, (.70, -.26), 1.00, .27, a0=10); cymbal(b, l, .255, (.62, -.12, 1.03), 16, -18); rod(b, (.70, -.26, .99), (.62, -.12, 1.025), .008, mat="chrome", color=HOOP)
    # 의자와 페달
    n = (20, 12, 7)[l]; b.lathe([(.150, .47), (.165, .485), (.165, .535), (.140, .555), (.0, .562)], n, (0, .72, 0), mat="plastic", color="#1f2022", caps="bottom", smooth=60); tripod(b, l, (0, .72), .47, .23, a0=90)
    b.box(.085, .27, .012, (0, .42, .03), (-10, 0, 0), "chrome", HOOP, .003); (l < 2) and (b.box(.16, .30, .008, (0, .43, 0), mat="panel", color=BLACK), bar(b, (-.05, .31, .01), (-.05, .31, .20), .014, .014, "chrome", HOOP), bar(b, (.05, .31, .01), (.05, .31, .20), .014, .014, "chrome", HOOP), rod(b, (0, .31, .19), (0, .28, .34), .004, mat="chrome", color=HOOP), b.cyl(.022, .04, (0, .30, .335), (90, 0, 0), "fabric", "#e8e6de", 8))
    if l < 2: [b.tube([(-.42+x, .36, .662), (-.24+x*1.4, .52+x, .668)], .0065, (6, 4)[l], "wood", "#d8b98f") for x in (0, .06)]


def grille(b, x0, z0, x1, z1, y, color="#2a2b2d"): b.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), "fabric", color)


def cone(b, l, r, at, y):
    if l == 0: b.lathe([(r, 0), (r*.93, .004), (r*.35, -.020), (r*.30, -.012), (0, -.008)], 18, (at[0], y, at[1]), (90, 0, 0), "plastic", "#17181a", "none", smooth=60)


@P(GB, "amp-half", "M", tint="천 덮개 #2a2b2d(검정), #5a4a35(갈색 줄무늬)", use="벽 앞. 앞이 +z. 0.76 x 1.02 x 0.36")
def _(b, l):
    """기타 앰프: 스피커 넷 든 통과 그 위 헤드. 검은 인조가죽, 금속 귀, 손잡이와 다이얼 줄"""
    q = .010 if l == 0 else 0; c = "#1c1c1e"
    b.box(.76, .36, .74, (0, 0, .03), mat="rubber", color=c, bevel=q); grille(b, -.355, .055, .355, .745, -.1805); b.box(.74, .27, .245, (0, .02, .775), mat="rubber", color=c, bevel=q); grille(b, -.345, .855, .345, 1.0, -.1165)
    b.quad((-.345, -.1168, .795), (.345, -.1168, .795), (.345, -.1168, .845), (-.345, -.1168, .845), "panel", "#b59a55")
    if l < 2: [b.cyl(.011, .014, (-.28+.07*i, -.117, .820), (90, 0, 0), "plastic", "#141416", (10, 6)[l], bevel=.002) for i in range(8)]; b.quad((.285, -.1172, .812), (.300, -.1172, .812), (.300, -.1172, .827), (.285, -.1172, .827), "lamp", "#ff4a35"); b.sweep([(-.018, -.005), (.018, -.005), (.018, .005), (-.018, .005)], [(-.11, .02, 1.024), (-.07, .02, 1.045), (.07, .02, 1.045), (.11, .02, 1.024)], mat="rubber", color="#2b2b2d", up=(0, 0, 1))
    if l == 0:
        for x in (-.355, .355):
            for z in (.055, .745): b.box(.05, .05, .05, (x, -.160, z-.025), mat="panel", color="#101012", bevel=.012)
        for z in (.018, .010): pass
    [b.cyl(.020, .03, (x, y, 0), mat="rubber", color=BLACK, n=(8, 5, 4)[l], caps="none") for x in (-.32, .32) for y in (-.13, .13)]


@P(GB, "amp-combo", "S", tint="천 덮개 #b8a57a(베이지), #2a2b2d(검정)", use="0.50 x 0.46 x 0.26. 앞이 +z")
def _(b, l):
    """작은 콤보 앰프: 앞면 천과 윗면 조절판, 가죽 손잡이"""
    b.box(.50, .26, .45, (0, 0, .012), mat="rubber", color="#232326", bevel=.010 if l == 0 else 0); grille(b, -.225, .04, .225, .36, -.1305, TINT); b.quad((-.225, -.1306, .375), (.225, -.1306, .375), (.225, -.1306, .43), (-.225, -.1306, .43), "panel", "#c9cccd")
    if l < 2: [b.cyl(.010, .013, (-.18+.06*i, -.130, .402), (90, 0, 0), "plastic", "#141416", (10, 6)[l]) for i in range(7)]; b.sweep([(-.014, -.004), (.014, -.004), (.014, .004), (-.014, .004)], [(-.10, 0, .462), (-.06, 0, .485), (.06, 0, .485), (.10, 0, .462)], mat="rubber", color="#2b2b2d", up=(0, 0, 1))


def guitar(b, l, kind):
    """받침에 세운 기타. 몸통 두께와 모양만 다르게: e 전기, b 베이스, a 통기타"""
    ac = kind == "a"; L = {"e": .64, "b": .84, "a": .65}[kind]; T = .100 if ac else .042; s = 1.12 if ac else 1.
    O = [(0, 0), (.10, .008), (.160, .045), (.172, .105), (.145, .170), (.112, .225), (.112, .270), (.135, .320), (.150, .375), (.130, .415), (.090, .420), (.060, .385), (.036, .370)] if not ac else [(0, 0), (.10, .006), (.165, .045), (.180, .110), (.160, .180), (.125, .235), (.118, .275), (.128, .330), (.120, .385), (.075, .418), (.028, .424)]
    O2 = O if ac else O[:8]+[(.150, .355), (.118, .372), (.075, .352), (.050, .352), (.036, .362)]  # 오른쪽 뿔이 조금 낮다
    pts = [(x*s, z*s) for x, z in O]+[(-x*s, z*s) for x, z in O2[::-1][:-1]]
    if l == 0: pts = [p[1:] for p in fillets([(0, x, z) for x, z in pts], .03, 2, loop=True)]
    if l == 2: pts = pts[::2]
    n = len(pts); fr = "#8a8f92"; z0 = .30
    # 받침
    if l < 2: tripod(b, l, (0, .16), .62, .20, .009, 90, "#2a2b2d", "panel"); bent(b, [(-.10, -.06, z0-.005), (-.10, .10, z0-.02), (.10, .10, z0-.02), (.10, -.06, z0-.005)], .008, "rubber", "#2a2b2d", fillet=.03, up=(0, 0, 1)); rod(b, (0, .10, z0-.02), (0, .16, z0-.02), .008, color="#2a2b2d")
    else: b.box(.05, .05, .60, (0, .16, 0), mat="panel", color="#2a2b2d"); b.box(.36, .30, .02, (0, .14, 0), mat="panel", color="#2a2b2d")
    with b.at((0, 0, z0), (-12, 0, 0)):
        c = TINT; e = .006 if l == 0 else 0; ins = [(x*(1-e*6), .21*s+(z-.21*s)*(1-e*4.6)) for x, z in pts]; ring = [(pts, -T/2+e), (pts, T/2-e)] if not e else [(ins, -T/2), (pts, -T/2+e), (pts, T/2-e), (ins, T/2)]; V = [(x, y, z) for P_, y in ring for x, z in P_]; m = len(ring); mm = "wood" if ac else "paint"
        b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i][::-1] for j in range(m-1) for i in range(n)], mm, c if not ac else "#6b3f24", 50); b.raw([(x, -T/2, z) for x, z in ring[0][0]], [list(range(n))[::-1]], mm, c); b.raw([(x, T/2, z) for x, z in ring[-1][0]], [list(range(n))], mm, c if not ac else "#6b3f24")
        zb = .11*s; zn = .40*s if not ac else .424*s; zt = zb+L; w0, w1 = (.056, .043) if kind != "b" else (.060, .042); y = -T/2-(.006 if ac else .008); nk = "#c79a62" if not ac else "#5a3a26"
        V = [(-w0/2, y, zn-.10 if not ac else zn-.06), (w0/2, y, zn-.10 if not ac else zn-.06), (w1/2, y-.004, zt), (-w1/2, y-.004, zt)]; b.raw(V, [[0, 1, 2, 3]], "wood", "#2e1f17"); b.sweep([(-.027, 0), (.027, 0), (.020, .017), (-.020, .017)], [(0, y+.001, zn-.05), (0, y-.003, zt)], mat="wood", color=nk, up=(0, 1, 0), scale=[1, .80], smooth=60)
        with b.at((0, y-.002, zt), (-10, 0, 0)):
            hs = [(-.022, 0), (.022, 0), (.036, .04), (.030, .17), (-.012, .185), (-.034, .15), (-.036, .04)] if not ac else [(-.023, 0), (.023, 0), (.036, .03), (.034, .18), (-.034, .18), (-.036, .03)]; b.prism([(x, z) for x, z in hs], .013, (0, .013, 0), (90, 0, 0), "wood", nk if not ac else "#3a2417")
            if l < 2:
                k = 4 if kind == "b" else 6
                for i in range(k): side = -1 if (not ac or i % 2 == 0) else 1; zz = .035+.022*i if not ac else .040+.05*(i//2); b.box(.026, .006, .013, (side*.050, .007, zz), mat="chrome", color=CHROME); rod(b, (side*.034, .007, zz+.006), (side*.050, .007, zz+.006), .0025, 4, "chrome", CHROME); b.cyl(.0045, .010, (side*.020, 0, zz+.006), (90, 0, 0), "chrome", CHROME, 6)
        if ac: b.lathe([(.052, 0), (0, -.001)], (20, 12, 8)[l], (0, -T/2-.0008, .285*s), (90, 0, 0), "dark", "#120d0a", "none"); (l < 2) and b.lathe([(.064, 0), (.054, .0003)], (20, 12)[l], (0, -T/2-.0006, .285*s), (90, 0, 0), "plastic", "#2a1c14", "none"); b.box(.15, .009, .022, (0, -T/2-.004, zb-.012), mat="wood", color="#2e1f17")
        else:
            if l < 2:  # 픽가드, 픽업, 브리지, 손잡이
                pg = [(-.095, .16), (.045, .13), (.085, .20), (.070, .30), (.040, .345), (-.045, .345), (-.060, .27)]; b.raw([(x, -T/2-.0018, z) for x, z in pg], [list(range(len(pg)))], "plastic", "#eceae2" if kind == "e" else "#1c1d1f")
                for z in ((.165, .235, .300) if kind == "e" else (.19, .27)): b.box(.078, .009, .019, (0, -T/2-.005, z), mat="plastic", color="#f2f0ea" if kind == "e" else "#101113", bevel=.003 if l == 0 else 0)
                b.box(.080, .012, .036, (0, -T/2-.005, zb-.022), mat="chrome", color=CHROME, bevel=.002 if l == 0 else 0); [b.cyl(.011, .012, (x, -T/2, z), (90, 0, 0), "plastic", "#f2f0ea" if kind == "e" else "#101113", (10, 6)[l], bevel=.003) for x, z in ((.105, .155), (.128, .115), (.135, .075))]
        if l == 0:
            k = 4 if kind == "b" else 6
            for i in range(k): u = (i/(k-1)-.5); b.raw([(u*.050-.0006, y-.006, zb), (u*.050+.0006, y-.006, zb), (u*.034+.0006, y-.008, zt), (u*.034-.0006, y-.008, zt)], [[0, 1, 2, 3]], "chrome", "#d8dadb")
            for f in range(1, 20): z = zt-(L)*(1-2**(-f/12)); w = lerp(w1, w0, (zt-z)/(zt-zn+.1)); b.quad((-w/2, y-.0052, z-.001), (w/2, y-.0052, z-.001), (w/2, y-.0052, z+.001), (-w/2, y-.0052, z+.001), "chrome", "#c9cccd")


for _k, _i, _d, _t in (("e", "guitar-e", "전기기타와 세 발 받침", "몸통 #8a2a24(빨강), #20252b(검정), #d9c79a(크림)"), ("b", "guitar-b", "베이스기타와 세 발 받침", "몸통 #2f4f6f(파랑), #6b3f24(갈색)"), ("a", "guitar-a", "통기타와 세 발 받침", "앞판 #d9a866(가문비나무)")):
    def _mk(k):
        @P(GB, {"e": "guitar-e", "b": "guitar-b", "a": "guitar-a"}[k], "L" if k != "x" else "M", tint=_t, use="앞이 +z. 벽 앞이나 앰프 옆")
        def _(b, l): guitar(b, l, k)
    _mk(_k); INFO[_i]["doc"] = _d


@P(GB, "keys-x", "L", tint="", use="치는 사람이 뒤(-z)에 선다. 1.32 x 0.92 x 0.40")
def _(b, l):
    """건반과 엑스자 받침: 88건반, 검은 몸, 조절 단추와 작은 화면"""
    c = "#1d1e20"; q = .006 if l == 0 else 0; z = .80
    b.box(1.32, .32, .075, (0, 0, z), mat="plastic", color=c, bevel=q); b.box(1.32, .13, .030, (0, -.095, z+.072), mat="plastic", color=c, bevel=q)
    b.quad((.61, .152, z+.0775), (-.61, .152, z+.0775), (-.61, .012, z+.0775), (.61, .012, z+.0775), "plastic", "#f3f2ee")
    if l == 0: [b.quad((-.61+1.22*i/52+.0008, .152, z+.0779), (-.61+1.22*i/52-.0008, .152, z+.0779), (-.61+1.22*i/52-.0008, .012, z+.0779), (-.61+1.22*i/52+.0008, .012, z+.0779), "dark", "#4a4a4a") for i in range(1, 52)]
    if l < 2:
        for i in range(51):
            if (i+5) % 7 in (2, 6): continue
            x = .61-1.22*(i+1)/52; b.box(.012, .088, .011, (x, .058, z+.0775), mat="plastic", color="#141416", open="-z")
        b.quad((.06, -.05, z+.1022), (-.06, -.05, z+.1022), (-.06, -.13, z+.1022), (.06, -.13, z+.1022), "lamp", "#7fb2d8"); [b.cyl(.009, .012, (s*(.14+.045*i), -.075, z+.102), mat="plastic", color="#c9cccd" if i % 3 == 0 else "#3a3b3e", n=(10, 6)[l]) for i in range((9, 5)[l]) for s in (-1, 1)]
    for y in (-.11, .11):
        for s in (-1, 1): bar(b, (s*.36, y+s*.012, .02), (-s*.30, y+s*.012, z-.012), .028, .028, "panel", "#26272a")
    for x, zz in ((.36, .014), (-.36, .014), (.30, z-.014), (-.30, z-.014)): rod(b, (x, -.19, zz), (x, .19, zz), .013, color="#26272a")


@P(GB, "mic-boom", "M", tint="", use="원점은 받침 가운데. 마이크 끝이 +z 쪽 0.35, 높이 1.50")
def _(b, l):
    """마이크와 붐 받침: 세 발, 기울인 가로대, 다이내믹 마이크, 늘어진 케이블"""
    c = "#1f2022"; tripod(b, l, (0, 0), 1.08, .30, .010, 90, c, "panel"); b.cyl(.017, .05, (0, 0, 1.07), mat="plastic", color=c, n=(10, 6, 4)[l]); rod(b, (0, .32, .96), (0, -.36, 1.44), .007, color=c)
    with b.at((0, -.36, 1.44), (-55, 0, 0)):
        b.lathe([(.011, -.05), (.017, .10), (.018, .115)], (12, 7, 5)[l], mat="panel", color="#2b2c2f", caps="bottom", smooth=60); b.lathe([(.022, .112), (.0265, .130), (.024, .155), (.012, .168), (0, .170)], (12, 7, 5)[l], mat="mesh" if False else "chrome", color="#9a9fa2", caps="none", smooth=70); (l < 2) and b.lathe([(.0272, .124), (.0272, .131)], (12, 7)[l], mat="chrome", color=CHROME, caps="none")
    if l < 2: b.tube(spline([(0, -.33, 1.40), (.02, -.20, 1.16), (.02, -.05, 1.02), (.018, 0, .60), (.03, .02, .20), (.12, .10, .012), (.30, .22, .008), (.42, .10, .008)], (3, 1)[l]), .0032, (5, 3)[l], "rubber", BLACK)


@P(GB, "pa-tripod", "M", tint="", use="앞이 +z. 높이 1.95")
def pa(b, l):
    """확성 스피커와 세 발 받침: 사다리꼴 검은 통, 철망 앞면, 나팔과 우퍼 자국"""
    q = .012 if l == 0 else 0; tripod(b, l, (0, 0), 1.33, .46, .0175, 90, "#1c1d1f", "panel"); b.prism([(-.19, -.17), (.19, -.17), (.13, .17), (-.13, .17)], .62, (0, 0, 1.33), mat="plastic", color="#1a1b1d", bevel=q); b.quad((-.172, -.1712, 1.36), (.172, -.1712, 1.36), (.172, -.1712, 1.92), (-.172, -.1712, 1.92), "panel", "#2c2e30")
    if l < 2: b.lathe([(.125, 0), (.118, .0012)], (22, 12)[l], (0, -.1713, 1.51), (90, 0, 0), "panel", "#17181a", "none"); groove(b, -.115, 1.72, .115, 1.87, -.1716, .006, "#17181a")


P("in-food-dorm", "pa-lounge", "M", tint="", use="생활관 라운지의 행사 스피커. pa-tripod 와 같은 모양")(pa)


@P(GB, "mon-wedge", "S", tint="", use="바닥 모니터. 앞이 +z. 0.50 x 0.33 x 0.40")
def _(b, l):
    """바닥 모니터 스피커: 비스듬히 누운 쐐기 통"""
    b.prism([(.20, 0), (-.20, 0), (-.20, .06), (.06, .33), (.20, .33)], .50, (-.25, 0, 0), (90, 0, 90), "plastic", "#1a1b1d", .008 if l == 0 else 0); u = Vector((0, .26, .27)).normalized(); n = Vector((0, -u.z, u.y)); p = lambda x, t: (Vector((x, -.20, .06))+u*t+n*.0015)[:]; b.quad(p(-.225, .02), p(.225, .02), p(.225, .355), p(-.225, .355), "panel", "#2c2e30")


@P(GB, "foam-tile", "S", ground="wall", tint="#2b2d31(먹색), #7a2430(자주), #3b4a63(남색)", use="벽 면에. 0.50 x 0.50 x 0.05. 원점은 벽 면의 아래 가운데")
def _(b, l):
    """쐐기 골 흡음 스펀지 한 장(50cm)"""
    k = (9, 5, 0)[l]
    if not k: b.box(.50, .032, .50, (0, -.016, 0), mat="fabric", color=TINT, open="+y"); return
    p = [(0, -.25), (-.012, -.25)]
    for i in range(k): z = -.25+.5*i/k; h = .5/k; p += [(-.046, z+h*.5), (-.012, z+h)]
    ext(b, p+[(0, .25)], "x", -.25, .25, (.5, 0, .5), (.5, 0, .5), "fabric", TINT, True, 20); 
    b.v[:] = [(x, y, z+.25) for x, y, z in b.v]


@P(G, "panel-felt", "XS", nominal=(1.2, .6, 0), stretch="xy", ground="wall", tint="#8b8d8f(회색 직물), #6f7274", use="벽 흡음판. size [폭, 높이, 1]. 두께 20mm, 둘레에 흰 줄눈 12mm. 원점은 벽 면 아래 가운데")
def _(b, l):
    """직물 흡음판 한 장과 흰 이음 몰딩"""
    A = [(0, 0), (1, 0), (1, 1), (0, 1)]; S = [(1, 1), (-1, 1), (-1, -1), (1, -1)]; V, An = [], []
    for (ax, az), (sx, sz) in zip(A, S):
        for q, y in ((0, 0), (0, -.016), (.007, -.016), (.007, -.012)): V.append((sx*q, y, sz*q)); An.append((ax, az, .5))
    b.raw(V, [[i*4+j, ((i+1) % 4)*4+j, ((i+1) % 4)*4+j+1, i*4+j+1] for i in range(4) for j in range(3)], "panel", "#dedede", 20, anchors=An); b.raw([V[i*4+3] for i in range(4)], [[0, 1, 2, 3]], "fabric", TINT, anchors=[An[i*4+3] for i in range(4)])


@P(GB, "sofa-tuft", "L", tint="인조가죽 #7a5238(갈색), #2c2d30(검정)", use="동아리방 벽. 앞이 +z. 1.80 x 0.82 x 0.80")
def _(b, l):
    """누빔 소파: 네모 칸으로 누빈 등판과 앉음판, 낮은 팔걸이, 짧은 나무 발"""
    W, D = 1.80, .80; c = TINT; m = "plastic"; q = (3, 2, 1)[l]
    b.box(W-.04, D-.10, .16, (0, .03, .12), mat=m, color="@#d8d8d8", bevel=.008 if l == 0 else 0)
    def quilt(w, h, nx, ny, at, rot, bulge):
        k = (4, 2, 1)[l]; X, Z = nx*k, ny*k; V = []; f = lambda i, j: abs(sin(pi*i/k))**.5*abs(sin(pi*j/k))**.5 if l < 2 else 1
        with b.at(at, rot):
            for j in range(Z+1):
                for i in range(X+1): V.append((-w/2+w*i/X, -bulge*(.35+.65*f(i, j)), h*j/Z))
            n = X+1; b.raw(V, [[j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i] for j in range(Z) for i in range(X)], m, c, 80)
    quilt(W-.24, .42, 8, 2, (0, .19, .40), (-14, 0, 0), .035); b.box(W-.20, .16, .46, (0, .27, .36), (-14, 0, 0), m, c, bevel=.02 if l == 0 else 0)
    quilt(W-.24, .56, 8, 3, (0, -.37, .425), (-90, 0, 0), .030); body(b, W-.23, .58, [(0, .27), (0, .415), (.02, .432)], .03, q, (0, -.09, 0), mat=m, color=c, caps="none")
    for s in (-1, 1): puff(b, .13, D-.06, .46, (s*(W/2-.075), .01, .14), .05, l, mat=m, color=c, crown=.006, soft=.03); [b.cyl(.024, .125, (s*(W/2-.12), y, 0), mat="wood", color="#4a3222", n=(10, 6, 4)[l], r2=.030, caps="none") for y in (-.28, .32)]


# ── 방송 스튜디오 ─────────────────────────
@P(G, "cam-studio", "XL", tint="", use="원점은 받침 가운데. 렌즈가 +z 를 본다. 렌즈 높이 1.45, 프롬프터 유리 앞 0.55")
def _(b, l):
    """스튜디오 카메라: 바퀴 달린 세 갈래 받침과 굵은 기둥, 팬 헤드와 손잡이, 카메라 몸과 큰 렌즈, 프롬프터(비스듬한 유리와 화면), 뒤쪽 뷰파인더"""
    k = "#1d1f21"; g = "#8f9497"; n = (20, 12, 7)[l]; q = .005 if l == 0 else 0
    for i in range(3):
        with b.at((0, 0, 0), (0, 0, 90+120*i)): b.sweep([(-.035, -.022), (.035, -.022), (.030, .022), (-.030, .022)], [(.05, 0, .16), (.42, 0, .125)], mat="panel", color=g, up=(0, 0, 1)); caster(b, (.42, 0, 0), 25+70*i, .055, .030, .010, wheel="#2a2c2e")
    b.lathe([(.085, .11), (.085, .78), (.075, .80)], n, mat="panel", color=g, caps="none", smooth=50); b.lathe([(.060, .78), (.060, 1.02), (.068, 1.02), (.068, 1.05)], n, mat="chrome", color="#c3c8ca", caps="top", smooth=40); b.lathe([(.225, .86), (.240, .875), (.225, .890)], (28, 16, 8)[l], mat="rubber", color=k, caps="none", smooth=60) if l < 2 else None
    if l < 2: [rod(b, (0, 0, .875), (.23*cos(rad(a)), .23*sin(rad(a)), .875), .009, color=g) for a in (30, 150, 270)]
    b.box(.15, .20, .14, (0, 0, 1.05), mat="panel", color=k, bevel=q); b.cyl(.055, .19, (-.095, 0, 1.135), (0, 90, 0), "panel", "#2b2d30", n)  # 팬 헤드
    for s in (-1, 1): bent(b, [(s*.09, .06, 1.14), (s*.13, .20, 1.13), (s*.17, .58, .98)], .010, "panel", "#2b2d30", fillet=.05); rod(b, (s*.166, .50, 1.012), (s*.172, .60, .972), .017, mat="rubber", color=BLACK)
    b.box(.17, .62, .018, (0, -.02, 1.20), mat="panel", color="#3a3c3f", bevel=q)
    b.box(.155, .40, .205, (0, .06, 1.222), mat="panel", color="#2c2e31", bevel=q); b.box(.13, .10, .16, (0, .30, 1.24), mat="plastic", color=k, bevel=q); b.sweep(rrect(.030, .022, .008, 1), [(0, -.10, 1.425), (0, -.08, 1.475), (0, .16, 1.475), (0, .20, 1.425)], mat="rubber", color=k, up=(0, 0, 1))
    b.lathe([(.062, 0), (.062, .05), (.070, .055), (.070, .17), (.078, .18), (.078, .25)], n, (0, -.14, 1.325), (90, 0, 0), "plastic", "#1a1b1d", "none", smooth=30); b.lathe([(.072, .236), (.050, .228), (0, .240)], n, (0, -.14, 1.325), (90, 0, 0), "glass", "#26303a", "none", smooth=70)
    with b.at((0, .20, 1.52), (12, 0, 0)): b.box(.22, .035, .15, (0, 0, 0), mat="plastic", color=k, bevel=q); b.quad((.098, .0185, .012), (-.098, .0185, .012), (-.098, .0185, .138), (.098, .0185, .138), "lamp", "#4a6a86")
    b.box(.02, .012, .030, (-.05, -.142, 1.43), mat="lamp", color="#ff3a2a")  # 신호등
    # 프롬프터
    y0 = -.44; [bar(b, (s*.062, -.28, 1.198), (s*.062, -.74, 1.198), .016, .016, "panel", "#3a3c3f") for s in (-1, 1)]; b.box(.36, .26, .030, (0, y0-.13, 1.165), mat="plastic", color=k, bevel=q); b.quad((-.16, y0-.24, 1.1965), (.16, y0-.24, 1.1965), (.16, y0-.02, 1.1965), (-.16, y0-.02, 1.1965), "lamp", "#cfd8dc")
    p = [(-.18, y0-.26, 1.20), (.18, y0-.26, 1.20), (.21, y0+.02, 1.50), (-.21, y0+.02, 1.50)]; b.quad(*p, mat="clear", color="#aebfc4"); b.quad(*p[::-1], mat="clear", color="#aebfc4")
    [bar(b, p[a], p[c_], .010, .010, "panel", k, up=(1, 0, 0) if a in (1, 3) else (0, 0, 1)) for a, c_ in ((0, 1), (1, 2), (2, 3), (3, 0))]
    H = [(-.21, y0+.02, 1.50), (.21, y0+.02, 1.50), (.12, -.30, 1.50), (-.12, -.30, 1.50), (-.18, y0-.0, 1.205), (.18, y0-.0, 1.205), (.10, -.30, 1.22), (-.10, -.30, 1.22)]; b.raw(H, [[0, 1, 2, 3], [1, 5, 6, 2], [0, 3, 7, 4]], "fabric", "#161719", 30); b.raw(H, [[3, 2, 1, 0], [2, 6, 5, 1], [4, 7, 3, 0]], "fabric", "#161719", 30)
    if l < 2: b.tube(spline([(.04, .36, 1.27), (.07, .44, 1.00), (.09, .30, .55), (.12, .22, .15), (.26, .34, .012), (.60, .50, .010), (.95, .42, .010)], (3, 1)[l]), .0065, (6, 4)[l], "rubber", BLACK)


def clamp(b, l, h=.10):
    """조명 걸쇠: 파이프(반지름 24mm)를 감싸는 고리와 짧은 봉. 원점(z=0)이 파이프 가운데"""
    if l == 2: b.box(.03, .05, .10, (0, 0, -.10), mat="panel", color="#2a2c2e"); return
    b.lathe([(.030, -.016), (.034, -.016), (.034, .016), (.030, .016)], (12, 7)[l], (0, 0, 0), (0, 90, 0), "panel", "#2a2c2e", "none"); b.cyl(.010, h-.03, (0, 0, -h), mat="chrome", color=CHROME, n=(8, 5)[l]); (l == 0) and b.box(.012, .040, .012, (0, -.045, -.006), mat="chrome", color=CHROME)


@P(G, "light-soft", "M", tint="", ground=False, use="조명 격자 파이프에 건다(원점이 파이프 가운데). 앞이 +z, tilt 로 숙인다. 0.66 x 0.62")
def _(b, l):
    """평판 LED 조명: 검은 방열 몸, 젖빛 면, 날개 넷, 걸쇠와 멍에"""
    k = "#1f2123"; clamp(b, l); z = -.36; q = .004 if l == 0 else 0
    bent(b, [(-.33, 0, z), (-.33, 0, -.10), (.33, 0, -.10), (.33, 0, z)], .008, "panel", k, fillet=.03, up=(0, 1, 0))
    with b.at((0, 0, z), (0, 0, 0)):
        b.box(.62, .070, .32, (0, .02, -.16), mat="panel", color=k, bevel=q); b.quad((-.295, -.0165, -.145), (.295, -.0165, -.145), (.295, -.0165, .145), (-.295, -.0165, .145), "lamp", "#fff4e2")
        if l < 2: [b.box(.010, .050, .28, (-.27+.09*i, .075, -.14), mat="panel", color="#2a2c2e") for i in range(7) if l == 0]; b.box(.16, .05, .08, (0, .075, -.04), mat="plastic", color="#2a2c2e")
        for s in (-1, 1):  # 날개
            V = [(-.30, -.018, s*.162), (.30, -.018, s*.162), (.34, -.20, s*.262), (-.34, -.20, s*.262)]; b.quad(*V, mat="panel", color="#17181a", two=True); V = [(s*.312, -.018, -.15), (s*.312, -.018, .15), (s*.395, -.19, .19), (s*.395, -.19, -.19)]; b.quad(*V, mat="panel", color="#17181a", two=True)


@P(G, "light-fresnel", "M", tint="", ground=False, use="조명 격자 파이프에 건다(원점이 파이프 가운데). 앞이 +z, tilt 로 숙인다. 0.30 x 0.60")
def _(b, l):
    """프레넬 조명: 둥근 렌즈와 네모 앞틀, 뒤로 긴 검은 통, 날개 넷"""
    k = "#1f2123"; n = (20, 12, 8)[l]; clamp(b, l); z = -.34; bent(b, [(-.155, .02, z), (-.155, .02, -.10), (.155, .02, -.10), (.155, .02, z)], .008, "panel", k, fillet=.03, up=(0, 1, 0))
    b.lathe([(.095, -.17), (.118, -.13), (.125, .10), (.125, .12)], n, (0, .0, z), (90, 0, 0), "panel", k, "bottom", smooth=40); b.box(.27, .012, .27, (0, -.122, z-.135), mat="panel", color=k, bevel=.002 if l == 0 else 0); b.lathe([(.108, .1285), (.080, .134), (.040, .139), (0, .141)], n, (0, 0, z), (90, 0, 0), "lamp", "#ffedcf", "none", smooth=70)
    if l == 0: [b.lathe([(r, .1345), (r-.003, .1352)], n, (0, 0, z), (90, 0, 0), "panel", "#d8c9a8", "none") for r in (.095, .07, .045)]; [b.box(.10, .006, .010, (0, .10+.022*i, z+.112-.006*i), mat="dark", color="#0c0d0e") for i in range(3)]
    for s in (-1, 1): b.quad((-.125, -.130, z+s*.135), (.125, -.130, z+s*.135), (.165, -.27, z+s*.215), (-.165, -.27, z+s*.215), "panel", "#17181a", two=True); b.quad((s*.135, -.130, z-.125), (s*.135, -.130, z+.125), (s*.215, -.27, z+.165), (s*.215, -.27, z-.165), "panel", "#17181a", two=True)


@P(G, "pipe-x", "XS", nominal=(3, 0, 0), stretch="x", ground=False, tint="#1c1d1f(검정), #b9bcbd(은색)", use="지름 48mm 조명 파이프. size [길이,1,1]. 원점은 파이프 가운데. 세로로는 tilt 대신 bar-metal")
def _(b, l):
    """조명 격자 파이프와 양 끝 마개"""
    n = (12, 8, 5)[l]; r = .024; V = [(0, r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for _ in (0, 1) for i in range(n)]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]+[list(range(n))[::-1], [n+i for i in range(n)]], "panel", TINT, 60, anchors=[(0, 0, .5)]*n+[(1, 0, .5)]*n)


@P(G, "desk-switch", "L", tint="", use="부조정실이나 구석. 앉는 사람은 뒤(-z)... 앞(+z)이 작업자 쪽. 2.00 x 1.55 x 0.85. 화면 셋의 그림은 방에서 붙인다(가운데 높이 1.22)")
def _(b, l):
    """진행석: 짙은 책상, 단추가 줄지은 영상 스위처, 오디오 믹서, 모니터 셋, 인터컴"""
    q = .004 if l == 0 else 0; k = "#1b1c1e"; slab(b, 2.0, .85, .030, (0, 0, .71), .006, .002, 1, mat="wood", color="#4a4d50"); [b.box(.04, .78, .71, (s*.95, 0, 0), mat="panel", color="#3a3c3f", bevel=q) for s in (-1, 1)]; b.box(1.86, .02, .40, (0, .36, .28), mat="panel", color="#3a3c3f")
    for i, x in enumerate((-.64, 0, .64)):
        with b.at((x, .22, .74), (0, 0, (-16, 0, 16)[i])): b.box(.56, .030, .335, (0, 0, .315), mat="plastic", color=k, bevel=q); b.quad((-.268, -.0155, .327), (.268, -.0155, .327), (.268, -.0155, .638), (-.268, -.0155, .638), "lamp", ("#54708a", "#7d8f7a", "#54708a")[i]); b.box(.06, .05, .33, (0, .035, 0), mat="plastic", color=k); b.box(.24, .18, .012, (0, .02, 0), mat="plastic", color=k)
    with b.at((-.10, -.18, .742), (0, 0, 0)):  # 스위처: 기운 판에 단추 줄
        b.prism([(-.16, 0), (.16, 0), (.16, .085), (-.16, .025)], .72, (-.36, 0, 0), (90, 0, 90), "panel", "#2a2c30", q); t = math.degrees(math.atan2(.06, .32))
        if l < 2:
            with b.at((0, -.16, .025), (t, 0, 0)):
                R = random.Random(4)
                for j in range((5, 3)[l]):
                    for i in range((18, 9)[l]): u = (18, 9)[l]; c = "#e8e6e0" if j > 1 else ("#d8402f" if (i, j) == (4, 0) else "#4fb05a" if (i, j) == (6, 1) else "#e8e6e0"); b.box(.55/u*.72, .024, .006, (-.33+.55*i/u+.02, .035+.055*j*(1 if l == 0 else 1.8), 0), mat="lamp" if c != "#e8e6e0" else "plastic", color=c, open="-z")
                b.box(.05, .20, .004, (.31, .15, 0), mat="dark", color="#101113"); b.box(.075, .022, .045, (.31, .11, .004), mat="chrome", color=CHROME, bevel=.004 if l == 0 else 0)
    with b.at((.66, -.17, .742), (0, 0, -8)):  # 믹서
        b.prism([(-.17, 0), (.17, 0), (.17, .075), (-.17, .030)], .42, (-.21, 0, 0), (90, 0, 90), "panel", "#30333a", q)
        if l < 2:
            with b.at((0, -.17, .030), (7.5, 0, 0)): [(b.box(.004, .10, .001, (-.18+.36*i/(k_-1), .08, .0004), mat="dark", color="#0f1012", open="-z"), b.box(.013, .024, .012, (-.18+.36*i/(k_-1), .05+.05*((i*7) % 5)/5, .001), mat="plastic", color="#e4e4e0" if i % 4 else "#d8402f", open="-z"), [b.cyl(.0065, .012, (-.18+.36*i/(k_-1), .17+.032*j, 0), mat="plastic", color=("#c9cccd", "#5f8fae", "#c65f43", "#c9cccd")[j], n=(7, 4)[l], caps="top") for j in range((5, 2)[l]-1)]) for k_ in ((12, 6)[l],) for i in range(k_)]
    b.box(.17, .12, .05, (-.72, -.20, .742), mat="plastic", color=k, bevel=q); (l < 2) and b.tube(spline([(-.76, -.18, .79), (-.76, -.20, .95), (-.74, -.27, 1.02)], 3), .004, 5, "panel", k)


@P(G, "desk-news", "L", tint="앞판 #24344f(남색), #e6e6e3(흰색)", use="뉴스 데스크. 앞(+z)이 카메라 쪽. 2.40 x 0.78 x 0.95. 앞판 그림은 방에서")
def _(b, l):
    """뉴스 데스크: 앞으로 둥글게 휜 앞판과 빛나는 가로 띠, 흰 상판, 안쪽 선반"""
    n = (18, 9, 5)[l]; R = 2.2; W = 2.4; a = math.asin(W/2/R); p = lambda r, t: ((R+r)*sin(t), R*cos(a)*0-(R+r)*cos(t)+R-.30); T = [-a+2*a*i/n for i in range(n+1)]
    def strip(r0, z0, r1, z1, mat, color): V = [(*p(r, t), z) for r, z in ((r0, z0), (r1, z1)) for t in T]; k = n+1; b.raw(V, [[i, i+1, k+i+1, k+i] for i in range(n)], mat, color, 60)
    strip(-.05, .04, -.02, .30, "panel", TINT); strip(-.018, .30, -.018, .345, "lamp", "#cfe4ff"); strip(-.02, .345, .02, .70, "panel", TINT); strip(-.10, 0, -.10, .05, "dark", "#141517")
    V = [(*p(.09, t), z) for z in (.735, .770) for t in T]; k = n+1; b.raw(V, [[i, i+1, k+i+1, k+i] for i in range(n)], "tile", "#e9e9e6", 60); V2 = [(*p(.09, t), .770) for t in T]+[(*p(-.52, t), .770) for t in T]; b.raw(V2, [[i, i+1, k+i+1, k+i] for i in range(n)], "tile", "#f0f0ed", 30); V3 = [(x, y, .735) for x, y, _ in V2]; b.raw(V3, [[k+i, k+i+1, i+1, i] for i in range(n)], "panel", "#8d9092", 30); strip(.0, .70, .06, .735, "panel", "#d2d4d5")
    for s in (-1, 1): t = s*a; q0, q1 = p(-.52, t), p(.09, t); V = [(*q0, .735), (*q1, .735), (*q1, .770), (*q0, .770)]; b.raw(V, [[0, 1, 2, 3]] if s > 0 else [[3, 2, 1, 0]], "tile", "#e2e2df"); q0, q1 = p(-.46, t*.985), p(-.03, t*.985); b.raw([(*q0, .02), (*q1, .02), (*q1, .735), (*q0, .735)], [[0, 1, 2, 3], [3, 2, 1, 0]], "panel", TINT)
    k0 = [p(-.52, t) for t in T]; b.raw([(x, y, z) for z in (.735, .770) for x, y in k0], [[k+i, k+i+1, i+1, i] for i in range(n)], "tile", "#e2e2df", 60)


@P(G, "wall-box", "S", ground="wall", tint="", use="벽 아래. 원점은 벽 면 아래 가운데. 0.42 x 0.55 x 0.16")
def _(b, l):
    """영상과 음성 단자함: 회색 철판에 둥근 단자 열여섯, 늘어진 초록과 검정 케이블"""
    b.box(.36, .095, .30, (0, -.0225, .25), mat="panel", color="#b9bcbd", bevel=.003 if l == 0 else 0)
    if l < 2: [b.cyl(.011, .006, (-.13+.0867*i, -.070, .30+.065*j), (90, 0, 0), "chrome" if j % 2 else "dark", CHROME if j % 2 else "#17181a", (8, 5)[l], caps="top") for i in range(4) for j in range(4)]
    for i, (x, c) in enumerate(((-.13, "#2f7a4a"), (-.043, "#2f7a4a"), (.043, "#1c1d1f"), (.13, "#1c1d1f"), (-.09, "#2f7a4a"))[:(5, 4, 2)[l]]): b.tube(spline([(x, -.075, .30), (x, -.13, .27), (x+.02, -.14, .10), (x+.05+.03*i, -.13-.02*i, .012), (x+.20+.05*i, -.16-.03*i, .010)], (3, 1, 1)[l]), .005, (5, 4, 3)[l], "rubber", c)


@P(G, "door-steel2", "M", ground="wall", tint="문짝 #dcdcd8(흰색), #8d9092(회색)", use="벽 면에. 쌍여닫이 철문 1.80 x 2.15. 위에 비상구등은 따로")
def _(b, l):
    """흰 철제 쌍문: 짙은 회색 틀, 젖빛 작은 창 둘, 막대 손잡이, 닫힘 장치"""
    f = "#6d7073"; q = .003 if l == 0 else 0
    for x in (-.875, .875): b.box(.050, .085, 2.15, (x, -.0175, 0), mat="panel", color=f, bevel=q)
    b.box(1.80, .085, .050, (0, -.0175, 2.10), mat="panel", color=f, bevel=q)  # 뒤는 벽 속으로 25mm: 벽과 틈이 있으면 구운 빛이 그 틈의 어둠을 읽는다
    for s in (-1, 1):
        x = s*.425; b.box(.840, .071, 2.085, (x, -.0105, .008), mat="panel", color=TINT, bevel=q); b.quad((x-.14, -.0472, 1.25), (x+.14, -.0472, 1.25), (x+.14, -.0472, 1.80), (x-.14, -.0472, 1.80), "tile", "#cfd6d6")
        if l < 2: [b.box(w, .012, h, (x+dx, -.048, z), mat="panel", color="#c9c9c5") for w, h, dx, z in ((.31, .015, 0, 1.235), (.31, .015, 0, 1.80), (.015, .58, -.148, 1.235), (.015, .58, .148, 1.235))]; b.cyl(.022, .030, (s*.075, -.046, 1.02), (90, 0, 0), "chrome", CHROME, (10, 6)[l], bevel=.006); b.box(.20, .045, .05, (x-s*.10, -.065, 2.02), mat="alu", color=ALU, bevel=q); bar(b, (x-s*.05, -.09, 2.05), (x+s*.22, -.055, 2.085), .018, .008, "alu", ALU)
    b.quad((-.004, -.0465, .01), (.004, -.0465, .01), (.004, -.0465, 2.09), (-.004, -.0465, 2.09), "dark", "#2a2c2e")

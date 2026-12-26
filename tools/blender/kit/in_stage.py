"""공연장, 연습실, 강연장 부품(묶음 in-show-stage). in_show.py 가 불러서 함께 굽는다.
근거: 두레문예관 공연장, 다인홀, 풍산마당의 공개된 사진(project/memory/gwanak-indoor-show.md). 흔한 규격이고 특정 제품을 잰 값이 아니다(추정)."""
from indoor_lib import *

S = "in-show-stage"
N3 = lambda b, *n: n[b.lod]
PLYW, PLYD, BLK, BLK2 = "#c9a877", "#a9865a", "#161719", "#232527"
BRASS, BRASSD = "#b8934a", "#8f6d33"
A0, A1 = (0, 0, .5), (1, 0, .5)


def circle(r, n, z=0., plane="xz", at=(0, 0, 0)):
    """둥근 길의 점들"""
    o = []
    for i in range(n):
        a = 2*pi*i/n; c, s = r*cos(a), r*sin(a); o.append((at[0]+c, at[1]+z, at[2]+s) if plane == "xz" else (at[0]+z, at[1]+c, at[2]+s) if plane == "yz" else (at[0]+c, at[1]+s, at[2]+z))
    return o


# ═════════ 객석 ═════════
@P(S, "seat-hall", "M", tint="천 #5a2027(짙은 자주), #27364d(남색), #3b3d3f(회색)", use="콘서트홀 의자. 폭 0.54m 간격으로 잇는다(양쪽 팔걸이를 이웃과 나눠 씀). 앞이 +z, 앞뒤 0.92~1.0m", smooth=50)
def _(b, l):
    """콘서트홀 접이 의자: 성형 합판 등판, 천 방석(접힌 모양), 나무 팔걸이, 쇠 다리"""
    W = .54; wd = "#a9794a"
    if l == 2:
        with b.at((0, .14, .34), (-14, 0, 0)): b.box(.50, .055, .58, mat="fabric", color=TINT, open="-z+y"); b.quad((.25, .0276, 0), (-.25, .0276, 0), (-.25, .0276, .58), (.25, .0276, .58), "wood", wd)
        b.box(.46, .10, .40, (0, .02, .38), mat="fabric", color=TINT, open="+y-z"); [b.box(.045, .32, .05, (s*W/2, .02, .58), mat="wood", color=wd, open="-z") for s in (-1, 1)]; b.box(.40, .06, .36, (0, .10, 0), mat="panel", color=BLK, open="+z-z"); return
    # 등판: 뒤는 나무 껍질, 앞은 천
    f = lambda x, y: (x, .135+.055*(1-(x/.26)**2)*.55+(y-.36)*.24, y)
    shell(b, lambda x, y: (-x, f(-x, y)[1], y), grid(.505, N3(b, 6, 4), .05), [.33+.60*t for t in ((0, .08, .5, .92, 1) if l == 0 else (0, .5, 1))], .012, "wood", wd, round=(.06, .06) if l == 0 else (0, 0), smooth=60)
    g = lambda x, y: (x, f(x, y)[1]-.020-.034*(1-(abs(x)/.235)**4)*(1-(abs(y-.665)/.235)**6), y)
    shell(b, g, grid(.468, N3(b, 6, 4), .04), [.43+.47*t for t in ((0, .06, .28, .5, .72, .94, 1) if l == 0 else (0, .1, .5, .9, 1))], .014, "fabric", TINT, round=(.05, .05) if l == 0 else (0, 0), smooth=70)
    # 접힌 앉음판: 앞을 보는 밑면(천)과 두께
    with b.at((0, .055, .405), (-9, 0, 0)):
        body(b, .462, .40, [(.010, -.034), (0, -.020), (0, .020), (.014, .038)] if l == 0 else [(0, -.030), (0, .034)], (.05, .03), N3(b, 3, 1), (0, 0, .20), (90, 0, 0), "fabric", TINT, "both")
        if l == 0: b.box(.20, .004, .10, (0, -.0375, .06), mat="plastic", color="#1f2022", bevel=.001)
    for s in (-1, 1):  # 팔걸이와 옆판
        x = s*W/2; b.box(.022, .235, .23, (x, .005, .395), mat="panel", color=BLK2, bevel=.003, open="+z")
        slab(b, .046, .325, .026, (x, -.005, .622), r=.018, n=N3(b, 3, 1), e=.004, mat="wood", color=wd)
        if l == 0: b.box(.030, .050, .40, (x, .06, .012), mat="panel", color=BLK2, open="+z-z"); b.box(.055, .24, .012, (x, .04, 0), mat="panel", color=BLK2, bevel=.002)
        else: b.box(.030, .050, .41, (x, .06, 0), mat="panel", color=BLK2, open="+z-z")
    rod(b, (-W/2, .085, .40), (W/2, .085, .40), .014, N3(b, 8, 5), "panel", BLK2, False)


@P(S, "bench-ply", "XS", nominal=(3., .1, .1), stretch="x", tint="합판 #c9a877", use="검은 상자 공연장의 단 위 긴 의자. 원점은 디딤 면, 앞이 +z. 길이 size[0], 높이 0.40, 깊이 0.42", smooth=30)
def _(b, l):
    """합판 긴 의자: 18mm 자작합판 윗판과 앞판, 겹겹이 보이는 옆 모서리"""
    T = "@#ffffff"; E = "@#d3b994"
    ext(b, [(-.21, .382), (.21, .382), (.21, .400), (-.208, .400), (-.21, .398)] if l == 0 else [(-.21, .382), (.21, .382), (.21, .400), (-.21, .400)], "x", 0, 0, A0, A1, "wood", T)
    ext(b, [(-.190, 0), (-.172, 0), (-.172, .382), (-.190, .382)], "x", .004, -.004, A0, A1, "wood", T)
    if l < 2:
        b.raw([(0, -.2106, .383), (0, -.2106, .383), (0, -.2106, .397), (0, -.2106, .397)], [[0, 1, 2, 3]], "wood", E, anchors=[A0, A1, A1, A0])
        for a, s in ((0, 1), (1, -1)): b.anchor(a); b.box(.018, .37, .382, (s*.012, .015, 0), mat="wood", color=T, open="+z-z"); b.anchor()
        for a in (1/3, 2/3): b.anchor(a); b.box(.0025, .0008, .382, (0, -.1904, 0), mat="dark", color="#4a3823", open="+y+z-z"); b.box(.0025, .42, .0006, (0, 0, .400), mat="dark", color="#4a3823", open="-z"); b.anchor()


@P(S, "rail-bars", "S", nominal=(1.2, .1, .1), stretch="x", tint="#17181a(검정)", use="세로살 난간 한 칸(1.0~1.4m), 높이 1.05. 원점은 바닥", smooth=30)
def _(b, l):
    """검은 세로살 난간: 네모 기둥 40mm, 살 16mm 아홉, 받침판"""
    M = dict(mat="panel", color=TINT)
    for z, h, d in ((.09, .022, .030), (1.028, .022, .045)): ext(b, [(-d/2, z), (d/2, z), (d/2, z+h), (-d/2, z+h)], "x", 0, 0, A0, A1, "panel", TINT)
    for a, s in ((0, 1), (1, -1)):
        b.anchor(a); b.box(.040, .040, 1.028, (s*.020, 0, 0), open="+z-z", **M)
        if l < 2: b.box(.10, .10, .008, (s*.05, 0, 0), bevel=.001, **M); [dome(b, (s*.05+x, y, .008), "+z", .007, .004, "galv", "#8e9497") for x in (-.035, .035) for y in (-.035, .035)]
        b.anchor()
    n = 9
    if l == 2: b.raw([(.05, 0, .10), (-.05, 0, .10), (-.05, 0, 1.02), (.05, 0, 1.02)], [[0, 1, 2, 3], [3, 2, 1, 0]], "mesh", TINT, anchors=[A0, A1, A1, A0]); return
    for i in range(n): b.anchor((i+1)/(n+1)); b.box(.014, .014, .918, (0, 0, .111), open="+z-z", **M)
    b.anchor()


@P(S, "rail-pipe", "S", nominal=(2., .1, .1), stretch="x", tint="#17181a(검정), #c6cacc(스테인리스)", use="가로봉 난간. 높이 1.05, 길이 size[0]. 원점은 바닥", smooth=50)
def _(b, l):
    """가로봉 난간: 기둥 셋, 위 42mm, 가운데 27mm 봉 셋"""
    n = N3(b, 10, 6, 4); M = dict(mat="panel", color=TINT)
    for z, r in ((1.03, .021), (.80, .0135), (.55, .0135), (.30, .0135)): ext(b, [(r*cos(2*pi*i/n), z+r*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, A0, A1, "panel", TINT, caps=l == 0, smooth=60)
    for a in (0, .5, 1): b.anchor(a); x = .03*(1-2*a); b.cyl(.021, 1.03, (x, 0, 0), n=n, caps="none", **M); b.cyl(.050, .008, (x, 0, 0), n=n, caps="top", **M) if l < 2 else None
    b.anchor()


@P(S, "step-light", "XS", cast=False, ground="wall", use="통로 계단 앞면의 발밑등. 원점은 벽 면", smooth=30)
def _(b, l):
    """발밑등: 10 x 4cm 판에 아래로 비추는 틈"""
    b.box(.10, .008, .040, (0, -.004, 0), mat="panel", color="#2a2b2d", open="+y", bevel=.001); b.quad((-.040, -.0085, .008), (.040, -.0085, .008), (.040, -.0085, .020), (-.040, -.0085, .020), "lamp", "#ffe2b0")


# ═════════ 무대 장치 ═════════
@P(S, "grid-pipe", "XS", nominal=(4., .1, .1), stretch="x", ground=False, use="조명 걸이봉. 원점은 봉 가운데 높이. 매단 줄은 위로 size 와 무관하게 0.35m", smooth=60)
def _(b, l):
    """검은 조명 걸이봉: 지름 48mm, 매단 쇠줄 둘"""
    n = N3(b, 12, 7, 4); r = .024; ext(b, [(r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, A0, A1, "panel", BLK, smooth=60)
    if l < 2:
        for a, s in ((0, 1), (1, -1)): b.anchor(a); b.cyl(.0035, .33, (s*.45, 0, .02), mat="stainless", color="#8b9093", n=5, caps="none"); b.cyl(.030, .05, (s*.45-.025, 0, 0), (0, 90, 0), "panel", BLK2, n, caps="both"); b.anchor()


def yoke(b, l, w, h, z, r=.024):
    """조명기를 매다는 집게와 ㄷ 자 틀. 원점은 봉 가운데"""
    if l < 2: b.box(.045, .060, .055, (0, 0, -.045), mat="panel", color=BLK2, bevel=.004); b.box(.045, .020, .060, (0, .036, -.030), mat="panel", color=BLK2); b.cyl(.007, .05, (0, 0, -.085), mat="stainless", color="#9aa0a3", n=6, caps="none")
    p = [(-w/2, 0, z), (-w/2, 0, -.090), (w/2, 0, -.090), (w/2, 0, z)]; b.sweep([(-.015, -.002), (.015, -.002), (.015, .002), (-.015, .002)], p, True, True, "panel", BLK2, up=(0, 1, 0))
    if l == 0: [b.cyl(.020, .018, (s*w/2-(.018 if s < 0 else 0), 0, z+.010), (0, 90, 0), "plastic", BLK, 8) for s in (-1, 1)]


@P(S, "spot-stage", "M", ground=False, cast=False, use="무대 스포트라이트. 원점은 걸이봉 가운데, 앞(+z)으로 42도 아래를 비춘다", smooth=40)
def _(b, l):
    """긴 통 무대 조명기: 등 집, 렌즈 통, 색지 틀, 집게와 틀"""
    n = N3(b, 16, 9, 6); z = -.30; yoke(b, l, .25, .2, z)
    with b.at((0, 0, z), (132, 0, 0)):  # 축(+Z)이 앞 아래
        b.lathe([(.0, -.27), (.070, -.265), (.100, -.235), (.105, -.10), (.085, -.055), (.085, -.02)] if l < 2 else [(0, -.27), (.10, -.24), (.085, -.02)], n, mat="panel", color=BLK, caps="none", smooth=30)
        if l == 0:
            for k in range(5): b.lathe([(.1055, -.215+.022*k), (.1090, -.212+.022*k), (.1055, -.206+.022*k)], n, mat="panel", color=BLK2, caps="none")
            b.box(.19, .19, .055, (0, 0, -.045), mat="panel", color=BLK, bevel=.006); [b.box(.030, .004, .050, (x, y, -.035), (0, 0, a), "panel", "#4c5053") for x, y, a in ((.115, 0, 90), (-.115, 0, 90), (0, .115, 0), (0, -.115, 0))]
        else: b.box(.19, .19, .05, (0, 0, -.045), mat="panel", color=BLK)
        b.lathe([(.078, 0), (.078, .20), (.088, .205), (.088, .235), (.074, .236), (.070, .215)] if l < 2 else [(.078, 0), (.085, .23)], n, mat="panel", color=BLK, caps="none", smooth=30); b.lathe([(.071, .214), (0, .224)], n, mat="lamp", color="#ffe9c8", caps="none")
        if l < 2: [b.box(.195, .022, .008, (0, s*.0865, .236), mat="panel", color=BLK2) for s in (-1, 1)]+[b.box(.022, .151, .008, (s*.0865, 0, .236), mat="panel", color=BLK2) for s in (-1, 1)]


@P(S, "spot-par", "S", ground=False, cast=False, tint="렌즈 빛깔 #ffdca8(호박), #9fc4ff(파랑), #ff9a86(붉은)", use="무대 LED 파 조명. 원점은 걸이봉 가운데, 앞(+z) 38도 아래", smooth=40)
def _(b, l):
    """납작한 LED 파 조명기: 지름 0.23m, 렌즈 알 열아홉"""
    n = N3(b, 18, 10, 6); z = -.24; yoke(b, l, .27, .2, z)
    with b.at((0, 0, z), (128, 0, 0)):
        b.lathe([(.050, -.085), (.095, -.075), (.115, -.040), (.115, .060), (.108, .064), (.104, .050)] if l < 2 else [(.06, -.085), (.115, .06)], n, mat="panel", color=BLK, caps="bottom", smooth=30)
        if l == 0:
            b.lathe([(.104, .050), (0, .050)], n, mat="panel", color="#2f3133", caps="none")
            for r, k in ((0, 1), (.036, 6), (.074, 12)): [b.lathe([(.0145, .051), (0, .055)], 7, (r*cos(2*pi*i/k), r*sin(2*pi*i/k), 0), mat="lamp", color="@#ffffff", caps="none") for i in range(k)]
        else: b.lathe([(.104, .055), (0, .056)], n, mat="lamp", color="@#ffffff", caps="none")


@P(S, "drape", "S", nominal=(1.5, 4., .1), stretch="xy", ground=False, tint="#17171a(검은 막), #5b1c22(붉은 막), #c9c3b4(흰 막)", use="주름 막 한 폭(1.2~1.8m). size [폭, 높이]. 원점은 바닥 가운데", smooth=80)
def _(b, l):
    """무대 막 한 폭: 주름 열 개, 위 주름 띠, 아래 단"""
    k = N3(b, 10, 10, 5); m = N3(b, 6, 3, 2); V, A, F = [], [], []; n = k*m; r = b.rng; amp = [r.uniform(.75, 1.15) for _ in range(k+1)]
    Z = ((0, .015), (0, .16), (1, -.10), (1, 0)) if l == 0 else ((0, .01), (1, 0))
    for j, (az, z) in enumerate(Z):
        for i in range(n+1):
            t = i/n; p = t*k; y = .048*sin(2*pi*p)*amp[int(min(k, p))]*(1 if j < len(Z)-2 or l else .55); V.append((0, y, z)); A.append((t, az, .5))
    w = n+1
    for j in range(len(Z)-1):
        for i in range(n): F.append([j*w+i, j*w+i+1, (j+1)*w+i+1, (j+1)*w+i])
    b.raw(V, F, "fabric", TINT, 80, anchors=A); b.raw(V, [f[::-1] for f in F], "fabric", "@#c8c8c8", 80, anchors=A)
    if l == 0:
        for i in range(k): b.anchor((i+.25)/k, 1); b.cyl(.006, .05, (0, .02, -.01), mat="stainless", color="#8d9295", n=5, caps="none")
        b.anchor()


@P(S, "reflector", "S", nominal=(2.6, 1.6, .1), stretch="xy", ground=False, tint="나무판 #cfa877(단풍), #e6e2d8(흰 칠)", use="무대 위에 매단 음향 반사판. size [폭, 매단 줄 길이]. 원점은 판 가운데 밑면, 줄은 위로. 앞뒤 1.3m, 양끝이 들린다", smooth=70)
def _(b, l):
    """매단 음향 반사판: 아래로 볼록하게 휜 25mm 합판, 등 쪽 갈비뼈, 쇠줄 넷"""
    n = N3(b, 12, 6, 3); D = .65; V, A = [], []; t = .025
    for s in (0, 1):
        for i in range(n+1):
            u = i/n; z = .20*(2*u-1)**2+s*t
            for y in (-D, D): V.append((0, y, z)); A.append((u, 0, .5))
    k = 2*(n+1); F = []
    for i in range(n): a = 2*i; F.append([a, a+1, a+3, a+2]); F.append([k+a, k+a+2, k+a+3, k+a+1]); F.append([a, a+2, k+a+2, k+a]); F.append([a+1, k+a+1, k+a+3, a+3])
    F += [[0, k, k+1, 1], [k-2, k-1, 2*k-1, 2*k-2]]; b.raw(V, F, "wood", TINT, 60, anchors=A)
    if l < 2:
        for y in (-.40, .40):
            W_, B_ = [], []
            for i in range(n+1): u = i/n; z = .20*(2*u-1)**2+t; W_ += [(0, y-.02, z), (0, y+.02, z), (0, y-.02, .235), (0, y+.02, .235)]; B_ += [(u, 0, .5)]*4
            G_ = [];
            for i in range(n): a = 4*i; G_ += [[a, a+4, a+6, a+2], [a+1, a+3, a+7, a+5], [a+2, a+6, a+7, a+3]]
            b.raw(W_, G_, "panel", BLK2, 30, anchors=B_)
        for ax in (.18, .82):
            for y in (-.40, .40): r = .0025; b.raw([(r*cos(2*pi*i/4), y+r*sin(2*pi*i/4), z) for z in (.235, 0) for i in range(4)], [[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)], "stainless", "#9aa0a3", 60, anchors=[(ax, 0, .5)]*4+[(ax, 1, .5)]*4)


@P(S, "speaker-hang", "S", ground="wall", use="벽에 매단 공연장 스피커. 원점은 벽 면, 가운데 높이. 12도 숙임", smooth=30)
def _(b, l):
    """벽걸이 스피커: 0.36 x 0.34 x 0.60m, 철망과 받침쇠"""
    if l < 2: b.box(.10, .012, .20, (0, -.006, -.10), mat="panel", color=BLK2); b.box(.04, .12, .04, (0, -.07, -.02), mat="panel", color=BLK2)
    with b.at((0, -.30, 0), (12, 0, 0)):
        b.prism([(-.18, -.17), (.18, -.17), (.13, .17), (-.13, .17)], .60, (0, 0, -.30), mat="panel", color=BLK, bevel=.008); b.quad((-.165, -.1712, -.285), (.165, -.1712, -.285), (.165, -.1712, .285), (-.165, -.1712, .285), "fabric", "#101113")
        if l == 0: b.lathe([(.120, 0), (.115, .003), (.108, .001)], 20, (0, -.1715, -.12), (90, 0, 0), "panel", "#26282a", "none"); b.lathe([(.055, 0), (.050, .003), (.045, .001)], 14, (0, -.1715, .15), (90, 0, 0), "panel", "#26282a", "none")


@P(S, "wedge", "S", use="무대 바닥 모니터 스피커. 앞이 +z(연주자 쪽)", smooth=30)
def _(b, l):
    """바닥 모니터 스피커: 0.55 x 0.38 x 0.32m"""
    b.prism([(-.19, 0), (.19, 0), (.19, .32), (.10, .32), (-.19, .10)][::1], .55, (-.275, 0, 0), (90, 0, 90), "panel", BLK, bevel=.006); a = math.atan2(.22, .29)
    with b.at((0, -.0465, .2115), (math.degrees(a), 0, 0)):
        b.quad((-.255, -.165, .001), (.255, -.165, .001), (.255, .165, .001), (-.255, .165, .001), "fabric", "#101113")


@P(S, "panel-acoustic", "XS", nominal=(1.2, 2.4, .1), stretch="xy", ground="wall", tint="천 #8b8f8a(회색), #b7a98f(베이지), #55606a(청회색)", use="흡음판. 원점은 벽 면, 아래 가운데. size [폭, 높이]", smooth=40)
def _(b, l):
    """천을 씌운 흡음판: 두께 45mm, 둥근 모서리"""
    e = .010 if l < 2 else 0; A = lambda x, z: (x, z, .5)
    V = [(0, 0, 0), (0, 0, 0), (0, 0, 0), (0, 0, 0)]+[(0, -.045+e, 0)]*4+[(s*e, -.045, t*e) for s, t in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; an = [A(0, 0), A(1, 0), A(1, 1), A(0, 1)]*3
    b.raw(V, [[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)]+[[4+i, 4+(i+1) % 4, 8+(i+1) % 4, 8+i] for i in range(4)]+[[8, 9, 10, 11]], "fabric", TINT, 60, anchors=an)


@P(S, "mirror", "XS", nominal=(1.2, 2.1, .1), stretch="xy", ground="wall", cast=False, use="연습실 전신 거울 한 칸. 원점은 벽 면, 아래 가운데", smooth=30)
def _(b, l):
    """벽 거울 한 칸: 5mm 거울과 가는 알루미늄 테"""
    A = lambda x, z: (x, z, .5); b.raw([(.003, -.008, .003), (-.003, -.008, .003), (-.003, -.008, -.003), (.003, -.008, -.003)], [[0, 1, 2, 3]], "chrome", "#dfe6e6", anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    for z, s in ((0, 1), (1, -1)): ext(b, [(-.012, 0), (0, 0), (0, s*.018), (-.012, s*.018)], "x", 0, 0, A(0, z), A(1, z), "alu", ALU)


@P(S, "barre", "XS", nominal=(3., .1, .1), stretch="x", ground="wall", tint="#c79f6d(나무)", use="연습실 가로봉. 원점은 벽 면의 바닥, 봉 높이 0.90 과 1.10. 길이 size[0]", smooth=60)
def _(b, l):
    """거울 앞 나무 가로봉 둘과 벽 받침쇠"""
    n = N3(b, 12, 7, 4); r = .021
    for z in (.90, 1.10): ext(b, [(-.24+r*cos(2*pi*i/n), z+r*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, A0, A1, "wood", TINT, smooth=60)
    for a, x in ((0, .25), (.5, 0), (1, -.25)):
        b.anchor(a)
        for z in (.90, 1.10): rod(b, (x, 0, z-.035), (x, -.24, z-.022), .008, N3(b, 6, 4, 3), "panel", "#b9bcbd", False)
        if l < 2: b.box(.05, .008, .34, (x, -.004, .81), mat="panel", color="#b9bcbd", open="+y")
    b.anchor()


@P(S, "lectern-wood", "M", tint="나무 #d3b183(밝은 단풍)", use="강연대. 앞(+z)이 청중 쪽", smooth=30)
def _(b, l):
    """나무 강연대: 0.60 x 0.46 x 1.12m, 기운 윗판, 구즈넥 마이크"""
    T = "@#ffffff"; b.box(.56, .42, .06, (0, 0, 0), mat="dark", color="#2a2320", open="+z")
    b.box(.60, .022, .96, (0, -.20, .06), mat="wood", color=T, bevel=.002); [b.box(.022, .42, .96, (s*.289, .02, .06), mat="wood", color=T, bevel=.002 if l == 0 else 0) for s in (-1, 1)]; b.box(.54, .38, .018, (0, .03, .52), mat="wood", color="@#d9d9d9")
    with b.at((0, 0, 1.055), (14, 0, 0)): slab(b, .64, .48, .025, r=.006, n=2, color=T, edge="@#dcdcdc"); b.box(.56, .014, .016, (0, .222, .025), mat="wood", color="@#dcdcdc")
    if l < 2:
        b.box(.34, .004, .20, (0, -.2125, .62), mat="panel", color="#b98f5e", bevel=0); b.cyl(.022, .010, (.20, -.10, 1.105), mat="plastic", color=BLK, n=N3(b, 12, 7)); p = [(.20, -.10, 1.11), (.20, -.11, 1.25), (.19, -.05, 1.38), (.18, .04, 1.42)]; b.tube(spline(p, 4) if l == 0 else p, .0045, N3(b, 6, 4), "panel", BLK); b.cyl(.011, .06, (.18, .035, 1.418), (-78, 0, 0), "panel", BLK, N3(b, 10, 6), bevel=.003)


# ═════════ 밴드와 연습실 악기 ═════════
CHR = "#ced2d4"
def drum(b, r, h, at, rot, c, l, head="#ecebe6", lugs=6, head2=True):
    n = N3(b, 24, 12, 7)
    with b.at(at, rot):
        b.lathe([(r, 0), (r, h)], n, mat="carpaint", color=c, caps="none"); b.lathe([(r*.985, h+.004), (0, h+.006)], n, mat="plastic", color=head, caps="none")
        if head2: b.lathe([(0, -.006), (r*.985, -.004)], n, mat="plastic", color=head, caps="none")
        for z in (-.006, h-.012): b.lathe([(r+.004, z), (r+.007, z+.004), (r+.007, z+.014), (r-.002, z+.018)] if l == 0 else [(r+.005, z), (r+.005, z+.016)], n, mat="chrome", color=CHR, caps="none")
        if l == 0:
            for i in range(lugs): a = 2*pi*(i+.5)/lugs; b.box(.014, .010, h*.50, ((r+.006)*cos(a), (r+.006)*sin(a), h*.25), (0, 0, math.degrees(a)+90), "chrome", CHR, open="+y"); b.cyl(.0025, h-.01, ((r+.009)*cos(a), (r+.009)*sin(a), .005), mat="chrome", color=CHR, n=4, caps="none")


def cystand(b, at, l):
    """심벌 받침: 봉과 세 발"""
    x, y, z = at; rod(b, (x, y, .22), (x, y, z+.05), .0085 if l < 2 else .012, N3(b, 8, 5, 3), "chrome", CHR, False)
    for k in range(3): a = rad(90+120*k); rod(b, (x, y, .34), (x+.27*cos(a), y+.27*sin(a), .012), .007, N3(b, 6, 4, 3), "chrome", CHR, l == 0)


@P(S, "cymbal", "S", use="심벌 한 장. 원점은 가운데 구멍, 지름 0.40. s 로 크기. 흔들려면 c.partMesh", ground=False, smooth=40)
def _(b, l):
    """심벌: 지름 0.40m 놋쇠 판, 가운데 솟은 종, 물레 자국"""
    n = N3(b, 30, 15, 8); r = .20
    top = [(r, -.012), (r*.86, -.0075), (r*.85, -.0066), (r*.70, -.0035), (r*.69, -.0026), (r*.45, .002), (r*.20, .008), (r*.12, .022), (.004, .026)] if l == 0 else [(r, -.012), (r*.5, .0), (r*.2, .008), (r*.12, .022), (0, .026)]
    b.lathe(top, n, mat="chrome", color=BRASS, caps="none", smooth=30); b.lathe([(0, .024), (r*.12, .020), (r*.20, .006), (r*.55, -.002), (r, -.0135)], n, mat="chrome", color=BRASSD, caps="none", smooth=40)
    if l == 0: b.cyl(.012, .012, (0, 0, .026), mat="fabric", color="#2a2a2a", n=8, caps="top")


@P(S, "drums", "XL", tint="통 #1f6f63(청록), #7a1f26(붉은), #1b1c20(검정)", use="드럼 세트. 앞(+z)이 객석 쪽, 의자는 drum-seat 을 z -0.62 에. 심벌은 cymbal 을 (-.80,.86,-.16) s .89, (-.80,.835,-.16) 뒤집어, (-.52,1.18,.34) s 1.02, (.62,1.10,.24) s 1.27 에", smooth=45)
def _(b, l):
    """드럼 세트: 큰북 0.56m, 작은북, 탐 둘, 바닥 탐, 심벌 받침 셋(심벌 판은 cymbal 로 따로)"""
    drum(b, .28, .42, (0, .06, .285), (90, 0, 0), TINT, l, lugs=8)
    if l < 2: [b.tube([(s*.20, -.28, .12), (s*.33, -.36, .008)], .008, N3(b, 6, 4), "chrome", CHR) for s in (-1, 1)]; b.lathe([(.287, 0), (.300, .006), (.300, .030), (.287, .036)], N3(b, 26, 14), (0, .06, .285), (90, 0, 0), "carpaint", TINT, "none")
    for x, r, h in ((-.17, .127, .20), (.17, .152, .22)): drum(b, r, h, (x, -.16+.02*(x > 0), .62), (-22, 6 if x < 0 else -6, 0), TINT, l)
    rod(b, (0, -.14, .56), (0, -.14, .86), .011, N3(b, 8, 5, 3), "chrome", CHR); [rod(b, (0, -.14, .80), (s*.10, -.13, .74), .008, N3(b, 6, 4, 3), "chrome", CHR) for s in (-1, 1)]
    drum(b, .178, .14, (-.44, .30, .54), (-5, 0, 0), "#d9dcdd", l, lugs=8)
    drum(b, .203, .38, (.52, .34, .20), (0, 0, 0), TINT, l)
    for k in range(3):
        a = rad(90+120*k); rod(b, (-.44, .30, .22), (-.44+.22*cos(a), .30+.22*sin(a), .010), .007, N3(b, 6, 4, 3), "chrome", CHR); rod(b, (-.44, .30, .30), (-.44+.18*cos(a), .30+.18*sin(a), .55), .006, N3(b, 6, 4, 3), "chrome", CHR) if l < 2 else None; rod(b, (.52+.215*cos(a), .34+.215*sin(a), .36), (.52+.225*cos(a), .34+.225*sin(a), .008), .006, N3(b, 6, 4, 3), "chrome", CHR)
    rod(b, (-.44, .30, .20), (-.44, .30, .53), .011, N3(b, 8, 5, 3), "chrome", CHR)
    for x, y, z in ((-.80, .16, .86), (-.52, -.34, 1.18), (.62, -.24, 1.10)): cystand(b, (x, y, z), l)
    if l < 2: b.box(.085, .25, .010, (-.80, .30, .030), (6, 0, 0), "panel", "#3c3f42", bevel=.002)
    if l < 2: b.box(.085, .26, .010, (0, .48, .040), (8, 0, 0), "panel", "#3c3f42", bevel=.002); rod(b, (0, .36, .03), (0, .30, .26), .005, 5, "chrome", CHR); b.cyl(.022, .04, (0, .115, .27), (90, 0, 0), "fabric", "#e7e3d8", 8)


@P(S, "drum-seat", "S", use="드럼 의자. 높이 0.50", smooth=50)
def _(b, l):
    """둥근 드럼 의자: 지름 0.34 검은 방석, 세 발"""
    n = N3(b, 20, 11, 7); b.lathe([(.150, .43), (.170, .435), (.172, .485), (.150, .505), (0, .510)] if l < 2 else [(.17, .43), (.17, .50), (0, .505)], n, mat="plastic", color=BLK2, caps="bottom"); rod(b, (0, 0, .18), (0, 0, .435), .015, N3(b, 8, 5, 3), "chrome", CHR, False)
    for k in range(3): a = rad(30+120*k); rod(b, (0, 0, .30), (.24*cos(a), .24*sin(a), .010), .009, N3(b, 6, 4, 3), "chrome", CHR)


@P(S, "stage-keys", "M", use="무대용 건반과 X 받침. 앞(+z)이 객석 쪽, 연주자는 -z 쪽", smooth=30)
def _(b, l):
    """전자 건반: 1.30 x 0.29m, 여든여덟 건반, X 자 받침"""
    z = .74; b.box(1.30, .29, .095, (0, 0, z), mat="plastic", color=BLK, bevel=.008); kw = .0235
    with b.at((0, 0, 0), (0, 0, 180)):  # 연주자 쪽을 앞으로 두고 그린다
        if l == 0:
            for i in range(52): x = (i-25.5)*kw; b.quad((x-kw/2+.0006, -.142, z+.0985), (x+kw/2-.0006, -.142, z+.0985), (x+kw/2-.0006, -.005, z+.0985), (x-kw/2+.0006, -.005, z+.0985), "panel", "#f0ece0")
            for i in range(51):
                if i % 7 not in (1, 4): x = (i-25)*kw; b.box(.012, .085, .010, (x, -.0475, z+.0985), mat="panel", color="#121214", open="-z")
        else:
            b.quad((-.611, -.142, z+.0985), (.611, -.142, z+.0985), (.611, -.005, z+.0985), (-.611, -.005, z+.0985), "panel", "#e6e2d6")
            if l == 1: b.box(1.20, .085, .006, (0, -.0475, z+.0985), mat="panel", color="#77756e", open="-z")
        if l < 2: b.box(1.18, .10, .003, (0, .075, z+.095), mat="plastic", color="#2c2e31", open="-z"); b.box(.10, .04, .0045, (0, .085, z+.097), mat="lamp", color="#7fb6d8", open="-z"); [b.cyl(.009, .010, (-.42+.045*i, .085, z+.097), mat="plastic", color="#45484b", n=N3(b, 8, 5)) for i in range(5)]
    for y in (-.10, .10): s = 1 if y > 0 else -1; bar(b, (-.36*s, y, .02), (.36*s, y, .735), .030, .030, "panel", BLK2)
    for x in (-.36, .36): b.box(.032, .42, .028, (x, 0, 0), mat="panel", color=BLK2, bevel=.003 if l == 0 else 0); b.box(.032, .40, .020, (x, 0, .718), mat="panel", color=BLK2)


@P(S, "amp", "S", use="악기 앰프. 앞이 +z", smooth=30)
def _(b, l):
    """콤보 앰프: 0.62 x 0.27 x 0.52m, 천 그릴, 손잡이"""
    b.box(.62, .27, .51, (0, 0, .012), mat="plastic", color=BLK, bevel=.010); b.box(.56, .004, .36, (0, -.1355, .045), mat="fabric", color="#3a3632", open="+y")
    if l < 2:
        b.box(.56, .004, .065, (0, -.1355, .43), mat="alu", color="#a6a8a8", open="+y"); [b.cyl(.010, .012, (-.22+.05*i, -.137, .462), (90, 0, 0), "plastic", BLK, N3(b, 10, 6), caps="top") for i in range(8)]
        b.tube([(-.10, 0, .522), (-.085, 0, .545), (.085, 0, .545), (.10, 0, .522)], .010, N3(b, 6, 4), "rubber", BLK2); [b.cyl(.018, .012, (x, y, 0), mat="rubber", color=BLK2, n=6, caps="none") for x in (-.26, .26) for y in (-.10, .10)]


@P(S, "mic-stand", "S", tint="봉 #17181a(검정)", use="마이크 받침. 마이크 높이 1.45, 앞이 +z", smooth=50)
def _(b, l):
    """곧은 마이크 받침: 둥근 받침 0.26m, 봉, 마이크"""
    n = N3(b, 20, 11, 6); b.lathe([(.130, 0), (.130, .012), (.030, .022), (.012, .026)], n, mat="iron", color=BLK2, caps="none"); rod(b, (0, 0, .02), (0, 0, .86), .0115, N3(b, 8, 5, 3), "panel", TINT, False); rod(b, (0, 0, .82), (0, 0, 1.38), .0080, N3(b, 8, 5, 3), "chrome", "#a9adaf", False)
    if l < 2: b.cyl(.018, .06, (0, 0, .82), mat="plastic", color=BLK, n=N3(b, 10, 6))
    with b.at((0, .005, 1.385), (-62, 0, 0)):
        b.lathe([(.011, -.09), (.016, .035), (.0245, .050), (.0265, .075), (.018, .097), (0, .102)] if l < 2 else [(.012, -.09), (.025, .06), (0, .1)], N3(b, 14, 8, 5), mat="panel", color="#2b2d30", caps="bottom")
        if l == 0: b.lathe([(.0250, .050), (.0270, .062), (.0270, .070), (.0250, .074)], 14, mat="chrome", color="#8d9295", caps="none")


# ═════════ 풍물 악기 ═════════
def lace(b, l, r0, x0, r1, x1, k, c, r=.0028):
    """두 북면 테 사이를 지그재그로 맨 줄. 축은 X"""
    p = []
    for i in range(k): a, c_ = 2*pi*i/k, 2*pi*(i+.5)/k; p += [(x0, r0*cos(a), r0*sin(a)), (x1, r1*cos(c_), r1*sin(c_))]
    if l == 0:
        for i in range(len(p)): rod(b, p[i], p[(i+1) % len(p)], r, 4, "fabric", c, False)
    elif l == 1:
        for i in range(0, len(p), 2): rod(b, p[i], p[i+1], r*1.6, 3, "fabric", c, False)


@P(S, "janggu", "M", tint="통 #7a2a1f(붉은 옻), #6b4226(나무)", use="장구. 축이 좌우(x), 눕혀 놓은 모양. 원점은 바닥", smooth=50)
def _(b, l):
    """장구: 길이 0.56, 북면 지름 0.42m, 잘록한 허리, 흰 줄과 가죽 조이개"""
    n = N3(b, 24, 13, 8); z = .215
    with b.at((0, 0, z), (0, 90, 0)):
        b.lathe([(.150, -.235), (.146, -.19), (.110, -.12), (.055, -.055), (.044, 0), (.055, .055), (.110, .12), (.146, .19), (.150, .235)] if l < 2 else [(.15, -.235), (.05, -.03), (.05, .03), (.15, .235)], n, mat="wood", color=TINT, caps="none")
        for s, c in ((-1, "#e5d8b8"), (1, "#efe6cd")):
            b.lathe([(.208, s*.262), (0, s*.262)] if s < 0 else [(.208, .262), (0, .262)], n, mat="paper", color=c, caps="none") if s > 0 else b.lathe([(0, -.262), (.208, -.262)], n, mat="paper", color=c, caps="none")
            b.lathe([(.150, s*.240), (.206, s*.255)] if s > 0 else [(.206, -.255), (.150, -.240)], n, mat="paper", color="#cdbd96", caps="none"); b.tube(circle(.210, n, s*.259, "xy"), .006, N3(b, 6, 4, 3), "iron", "#4a4037", loop=True)
    with b.at((0, 0, z)): lace(b, l, .214, -.255, .214, .255, 8, "#efece2", .0035)


@P(S, "buk", "M", tint="통 #6b3a22(나무)", use="북. 축이 좌우(x), 눕혀 놓은 모양. 원점은 바닥", smooth=50)
def _(b, l):
    """북: 지름 0.38, 길이 0.27m, 나무 쐐기와 줄"""
    n = N3(b, 24, 13, 8); z = .205; R = .19
    with b.at((0, 0, z), (0, 90, 0)):
        b.lathe([(R*.95, -.125), (R*1.03, 0), (R*.95, .125)], n, mat="wood", color=TINT, caps="none"); b.lathe([(R*.95, .125), (R*.97, .135), (R*.90, .138), (0, .138)], n, mat="paper", color="#e2d3ac", caps="none"); b.lathe([(0, -.138), (R*.90, -.138), (R*.97, -.135), (R*.95, -.125)], n, mat="paper", color="#d9c89d", caps="none")
    with b.at((0, 0, z)):
        lace(b, l, R*1.0, -.122, R*1.0, .122, 10, "#d9cba8", .0032)
        if l == 0: [b.box(.05, .016, .012, (0, (R*1.035)*cos(2*pi*i/10), (R*1.035)*sin(2*pi*i/10)), (math.degrees(2*pi*i/10)-90, 0, 0), "wood", "#8c6238", center=True) for i in range(10)]


def gong(b, l, R, D, at, rot, rope=True):
    """놋쇠 징과 꽹과리: 앞면이 -Y"""
    n = N3(b, 28, 15, 8)
    with b.at(at, rot):
        with b.at((0, 0, 0), (90, 0, 0)):
            b.lathe([(R*.93, -D), (R, -D*.45), (R*.985, -.006), (R*.93, 0), (R*.35, .004), (0, .005)] if l < 2 else [(R*.93, -D), (R, -.006), (0, .004)], n, mat="chrome", color=BRASS, caps="none", smooth=40); b.lathe([(0, .002), (R*.92, -.004), (R*.96, -D*.45), (R*.91, -D)], n, mat="chrome", color=BRASSD, caps="none", smooth=40)
            if l == 0: [b.lathe([(R*k, .0052-.004*k), (R*(k+.012), .0066-.004*k), (R*(k+.024), .0050-.004*k)], n, mat="chrome", color="#8a6a34", caps="none") for k in (.30, .55, .80)]
        if rope and l < 2:
            for s in (-1, 1): p = [(s*R*.42, D*.5, R*.86), (s*R*.36, D*.5, R*1.18), (0, D*.5, R*1.42)]; b.tube(spline(p, 3) if l == 0 else p, .006, N3(b, 6, 4), "fabric", "#c94f3a", caps=False)


@P(S, "jing", "S", use="징. 앞면이 +z, 원점은 끈 꼭대기(못이나 틀에 건다)", ground=False, smooth=50)
def _(b, l):
    """징: 지름 0.38, 깊이 0.08m, 붉은 끈"""
    gong(b, l, .19, .08, (0, 0, -.19*1.42), (0, 0, 0))


@P(S, "kkwaenggwari", "S", use="꽹과리. 앞면이 +z, 원점은 끈 꼭대기", ground=False, smooth=50)
def _(b, l):
    """꽹과리: 지름 0.20, 깊이 0.036m"""
    gong(b, l, .10, .036, (0, 0, -.142), (0, 0, 0))


@P(S, "sogo", "S", use="소고. 북면이 +z, 원점은 손잡이 아래 끝", smooth=50)
def _(b, l):
    """소고: 지름 0.23m, 나무 손잡이"""
    n = N3(b, 22, 12, 7); b.lathe([(.013, 0), (.016, .02), (.011, .07), (.012, .13)], N3(b, 10, 6, 4), mat="wood", color="#9a6b3e", caps="both")
    with b.at((0, 0, .24), (90, 0, 0)): b.lathe([(.108, -.030), (.115, -.026), (.115, .026), (.108, .030), (0, .031)], n, mat="paper", color="#e9ddbd", caps="none"); b.lathe([(0, -.031), (.108, -.030)], n, mat="paper", color="#e9ddbd", caps="none"); b.lathe([(.1155, -.014), (.1155, .014)], n, mat="wood", color="#a03a2c", caps="none")


@P(S, "stick", "XS", cast=False, use="북채. 누운 모양, 축이 x", smooth=50)
def _(b, l):
    """나무 북채: 길이 0.34m"""
    with b.at((-.17, 0, .013), (0, 90, 0)): b.lathe([(.010, 0), (.012, .10), (.0125, .30), (.009, .34)], N3(b, 9, 6, 4), mat="wood", color="#c49a64", caps="both")


@P(S, "rack-drum", "M", nominal=(2.4, .1, .1), stretch="x", tint="나무 #8a6240", use="악기 거는 나무 틀. 폭 size[0], 높이 1.55, 가로대 y 1.50 과 0.75. 아래 선반 y 0.13", smooth=30)
def _(b, l):
    """악기 거치대: 각재 기둥 둘, 가로대 둘, 아래 살 선반"""
    M = dict(mat="wood", color=TINT); e = .003 if l == 0 else 0
    for a, s in ((0, 1), (1, -1)):
        b.anchor(a); b.box(.055, .055, 1.55, (s*.028, 0, 0), bevel=e, **M); b.box(.055, .56, .05, (s*.028, 0, 0), bevel=e, **M); [bar(b, (s*.028, t*.22, .05), (s*.028, t*.02, .40), .035, .035, "wood", TINT) for t in (-1, 1)] if l < 2 else None; b.anchor()
    for z, h in ((1.475, .055), (.725, .045)): ext(b, [(-.02, z), (.02, z), (.02, z+h), (-.02, z+h)], "x", .055, -.055, A0, A1, "wood", TINT)
    for y in ((-.20, -.10, 0, .10, .20) if l < 2 else (0,)): w = .035 if l < 2 else .24; ext(b, [(y-w, .105), (y+w, .105), (y+w, .125), (y-w, .125)], "x", .055, -.055, A0, A1, "wood", "@#e4e4e4")
    if l == 0: [(b.anchor((i+.5)/6), b.cyl(.004, .05, (0, -.02, 1.50), (70, 0, 0), "stainless", STEEL, 6, caps="top")) for i in range(6)]; b.anchor()


# ═════════ 종 놀이(다인홀) ═════════
@P(S, "bell-hang", "S", ground=False, tint="리본 색", use="매단 놋쇠 종. 원점은 고리 꼭대기, 높이 0.19. s 로 크기를 바꾼다", smooth=50)
def _(b, l):
    """매단 작은 종: 지름 0.16m, 고리와 색 리본"""
    n = N3(b, 24, 13, 7); b.lathe([(.080, -.190), (.079, -.183), (.062, -.150), (.050, -.100), (.046, -.060), (.030, -.040), (0, -.036)], n, mat="chrome", color=BRASS, caps="none", smooth=50); b.lathe([(0, -.044), (.026, -.047), (.042, -.066), (.046, -.104), (.058, -.152), (.074, -.186), (.080, -.190)], n, mat="chrome", color=BRASSD, caps="none", smooth=50)
    b.lathe([(.0555, -.128), (.0585, -.140), (.0625, -.150)][::-1], n, mat="fabric", color=TINT, caps="none")
    if l < 2: b.tube(circle(.014, N3(b, 10, 6), 0, "xz", (0, 0, -.020)), .0035, N3(b, 6, 4), "chrome", BRASSD, loop=True); b.lathe([(.004, -.17), (.010, -.182), (.012, -.194), (0, -.204)], N3(b, 10, 6), mat="chrome", color=BRASSD, caps="none"); b.cyl(.0025, .12, (0, 0, -.175), mat="stainless", color="#777777", n=4, caps="none")


@P(S, "bell-frame", "S", tint="나무 #b0642f(주황 갈색)", use="종 다섯을 거는 탁상 틀. 폭 1.30, 가로대 밑면 y 0.40", smooth=30)
def _(b, l):
    """탁상 종 틀: 나무 기둥 둘과 가로대"""
    e = .003 if l == 0 else 0
    for s in (-1, 1): b.box(.040, .040, .44, (s*.63, 0, .025), mat="wood", color=TINT, bevel=e); b.box(.06, .26, .025, (s*.63, 0, 0), mat="wood", color=TINT, bevel=e)
    b.box(1.34, .045, .045, (0, 0, .40), mat="wood", color=TINT, bevel=e)
    if l < 2: b.box(1.22, .020, .020, (0, .06, .025), mat="wood", color="@#dcdcdc"); [b.cyl(.0025, .02, (-.48+.24*i, 0, .385), mat="stainless", color=STEEL, n=5, caps="none") for i in range(5)]

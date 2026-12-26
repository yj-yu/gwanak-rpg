"""거리 보충 묶음 "street-more"(안전 조형물, 안내, 현수막, 가로등)와 "street-stop"(정류장, 보관소, 스탠드, 가스함, 문주): 로드뷰 답사(2026-12)에서 여러 번 나왔는데 다른 묶음에 없던 길가 시설.
    /opt/blender/venv/bin/python tools/blender/kit/street_more.py [부품id ...] [--nopreview]
치수는 로드뷰 여러 장에서 눈으로 잰 값이다(오차 5~10%). 부품마다 무엇이 잰 값이고 무엇이 추정인지는 kit/SOURCES.md 「street-more」.
앞은 -Y(게임 +Z). 그림은 street_more_atlas.py 가 그린다. "@" 면은 놓을 때 준 색(c)으로 물든다.
*-bay 와 *-end 는 한 칸씩 이어 놓는다: 칸은 왼쪽(-X) 틀만 갖고 있고, 줄의 오른쪽 끝에 *-end 하나를 놓아 닫는다.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib
from kitlib import *
import street
from street import part, pipe, mast, base_plate, clamp, bolt, face, sin, cos, pi, rad
from yard import rect, ext, bar, loft, dome
import street_more_atlas as atlas

kitlib.PARTS.clear()  # street 와 yard 를 들여올 때 등록된 부품은 버린다
UV = street.UV = atlas.UV  # face() 가 이 묶음의 그림 자리를 보게 한다
CONC, GALV, STEEL, GREY = "#a5a198", "#a3a9ac", "#c4c8ca", "#8f9699"
BROWN, BROWND = "#3d322c", "#2c2521"      # 갈색 정류장 틀
BEIGE, BEIGED = "#c9ad86", "#b99a72"      # 밝은 나무 의자


def ball(b, r, at, n, m, mat="plastic", color="#888888", lo=-90, hi=90, **k):
    """타원체. r 은 (x, y, z) 반지름, m 은 세로 칸, lo 와 hi 는 위도"""
    with b.at(at, scale=r): b.lathe([(max(0., cos(rad(lo+(hi-lo)*i/m))), sin(rad(lo+(hi-lo)*i/m))) for i in range(m+1)], n, mat=mat, color=color, caps="none", **k)


def star(r, d, n, a0=0.):
    """세로 홈이 파인 기둥 단면"""
    return [((r-d*(i % 2))*cos(2*pi*i/n+a0), (r-d*(i % 2))*sin(2*pi*i/n+a0)) for i in range(n)]


def cloth(b, l, w, h, z, cell, color="@#ffffff", ph=0., wave=.020):
    """현수막 한 폭: 양 끝에 각목, 네 귀에 끈 자리. 뒤에서는 그림이 비쳐 뒤집혀 보인다"""
    k = (12, 6, 2)[l]; u0, v0, u1, v1 = UV[cell]; V = []
    for i in range(k+1):
        t = i/k; q = (sin(t*pi*3+ph)*wave+sin(t*pi*7+ph*2)*wave*.4)*(l < 2); s = -.030*sin(pi*t)
        V += [(-w/2+w*t, q, z+s*.6), (-w/2+w*t, q*.45, z+h+s)]
    F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(k)]; T = [[(u0+(u1-u0)*(i+a)/k, v) for a, v in ((0, v0), (1, v0), (1, v1), (0, v1))] for i in range(k)]
    b.raw(V, F, "sign", color, smooth=70, uv=T); b.raw([(x, y+.003, q) for x, y, q in V], [f[::-1] for f in F], "sign", color if color[0] != "@" else "@#d4d4d4", smooth=70, uv=[q[::-1] for q in T])
    if l < 2: [b.box(.026, .020, h+.05, (s*w/2, .001, z-.025), mat="wood", color="#b49a72") for s in (-1, 1)]


def cords(b, l, w, h, z, x):
    """현수막 귀에서 기둥(가로 x 자리)까지 끈"""
    if l == 0: [pipe(b, [(s*w/2, 0, q), (s*x, 0, q+(.10 if q > z+h/2 else -.10))], .0035, 4, (0, 1, 0), mat="fabric", color="#ecebe4", caps=False) for s in (-1, 1) for q in (z+.02, z+h-.02)]


def posters(b, l, x0, x1, z0, z1, y, rows=2, seed=1, fill=.9):
    """게시물. 크기와 기울기를 조금씩 다르게"""
    r = random.Random(seed); ph = (z1-z0)/rows; pw = ph*.92*44/62; m = max(1, int((x1-x0)/(pw*1.08))); g = (x1-x0)/m
    for j in range(rows):
        for i in range(m):
            if r.random() > fill: continue
            s = r.uniform(.78, .93); w, h = ph*44/62*s, ph*s; b.card(w, h, (x0+g*(i+.5)+r.uniform(-.02, .02), y-.0035-.0012*(i % 2), z0+ph*j+(ph-h)/2+r.uniform(-.01, .01)), (0, r.uniform(-1.6, 1.6), 0), "sign", UV[f"poster-{r.randrange(8)}"])


def leafhead(b, l, L, W, c):
    """나뭇잎꼴 납작한 LED 등갓: x 0 에서 L 까지, 아래가 빛난다"""
    k = (12, 8, 6)[l]; R = [(0, .034, .030), (L*.16, .040, .028), (L*.38, W*.42, .030), (L*.66, W*.5, .027), (L*.90, W*.36, .018), (L, W*.12, .008)] if l == 0 else [(0, .034, .030), (L*.38, W*.42, .030), (L*.70, W*.5, .026), (L, W*.16, .010)] if l == 1 else [(0, .034, .030), (L*.5, W*.5, .028), (L, W*.2, .010)]
    loft(b, [[(x, w*cos(2*pi*i/k), h*sin(2*pi*i/k)) for i in range(k)] for x, w, h in R], "paint", c, smooth=60)
    b.quad((L*.40, W*.30, -.0305), (L*.84, W*.24, -.0270), (L*.84, -W*.24, -.0270), (L*.40, -W*.30, -.0305), "lamp", "#f7f3e6")


# ═════════ 안전 조형물과 입간판 ═════════
@part("guard-bear", size="S", far=320, tags="safety")
def _(b, l):
    """곰 머리 모양 안전 조형물(색은 c: 초록이나 파랑). 높이 0.98, 밑동 폭 0.46, 앞뒤로 얼굴판(주정차금지)과 배판(금지 그림)"""
    C = "@#ffffff"; n = (18, 11, 7)[l]
    with b.at(scale=(1, .70, 1)):
        P = [(.216, 0), (.230, .014), (.230, .062), (.206, .088), (.198, .20), (.182, .34), (.150, .47), (.096, .575), (.060, .625), (.058, .690)]; b.lathe(P if l == 0 else [P[i] for i in ((1, 3, 5, 7, 9) if l == 1 else (1, 5, 7, 9))], n, mat="plastic", color=C, caps="none")
        if l < 2: [b.lathe([(.2315, .018), (.2315, .058)], (6, 4)[l], mat="plastic", color="#e6e7e1", caps="none", start=a, arc=84) for a in (228, 48)]
    H = [(0, -.066), (.118, -.066), (.146, -.046), (.156, 0), (.146, .046), (.118, .066), (0, .066)]; k = (20, 12, 8)[l]  # 머리: 두툼한 원반
    b.lathe(H if l == 0 else [H[i] for i in (0, 1, 3, 5, 6)] if l == 1 else [H[0], H[1], H[5], H[6]], k, (0, 0, .806), (90, 0, 0), mat="plastic", color=C, caps="none")
    for s in (-1, 1):
        ball(b, (.050, .036, .050), (s*.103, 0, .916), (9, 6, 4)[l], (5, 3, 2)[l], color=C)
        q = [(s*.118, 0, .530), (s*.176, -.006, .455), (s*.204, -.020, .340), (s*.196, -.030, .235)]; w = [.62, .98, 1.04, .66]
        if l == 0: q, w = spline(q, 2), [.62, .84, .98, 1.04, 1.04, .94, .60]
        pipe(b, q if l < 2 else [q[0], q[2]], .046, (9, 6, 4)[l], (0, 1, 0), mat="plastic", color=C, scale=w if l < 2 else [.9, .9])
    m = (8, 5, 3)[l]
    for a in (0, 180):
        with b.at(rot=(0, 0, a)):
            face(b, [(.122*cos(2*pi*i/k), .806+.100*sin(2*pi*i/k)) for i in range(k)], "face", y=-.0685)
            with b.at((0, -.166, .105), (-9, 0, 0)): face(b, [(-.106, 0), (.106, 0)]+[(.106*cos(pi*i/m), .200+.110*sin(pi*i/m)) for i in range(m+1)], "belly", back="#eceee9", t=.045)


@part("stand-nopark", size="S", far=260, tags="safety")
def _(b, l):
    """주차금지 입간판: 주홍 플라스틱, 물을 채우는 원뿔 밑동과 둥근 머리판. 높이 0.90"""
    C = "#d9421f"; n = (18, 10, 7)[l]; k = (22, 12, 8)[l]
    P = [(.185, 0), (.198, .012), (.198, .040), (.150, .062), (.082, .30), (.058, .425), (.074, .52), (.104, .585)]
    b.lathe(P if l == 0 else [P[i] for i in (2, 3, 5, 7)] if l == 1 else [P[2], P[5], P[7]], n, mat="plastic", color=C, caps="top")
    b.cyl(.176, .076, (0, .038, .724), (90, 0, 0), mat="plastic", color=C, n=k, bevel=.012 if l == 0 else 0)
    for a in (0, 180):
        with b.at((0, 0, .724), (0, 0, a)): face(b, [(.158*cos(2*pi*i/k), .158*sin(2*pi*i/k)) for i in range(k)], "nopark", y=-.0392)
    if l == 0: b.cyl(.024, .014, (.105, .060, .200), (-72, 0, -60), mat="plastic", color="#2a2c2e", n=8)


# ═════════ 안내 ═════════
def guide(b, l, cell, body):
    """남색 큰 안내 기둥: 베이지 은색 납작한 기둥 둘 사이에 판. 폭 0.92, 높이 3.28, 두 면"""
    P = "#b7b1a4"; c = .007 if l == 0 else 0
    b.box(1.10, .36, .30, (0, 0, -.285), mat="concrete", color=CONC, bevel=.01 if l == 0 else 0, open="-z")
    for s in (-1, 1):
        x = s*.4325; b.box(.055, .108, 3.245, (x, 0, .012), mat="alu", color=P, bevel=c, open="-z"); b.cyl(.054, .055, (x-.0275, 0, 3.250), (0, 90, 0), mat="alu", color=P, n=(14, 8, 6)[l])  # 둥근 머리
        if l < 2: b.box(.125, .200, .014, (x, 0, .012), mat="alu", color="#9d988c", bevel=.003 if l == 0 else 0, open="-z")
        if l == 0: [dome(b, (x+s*.043*i, j*.080, .026), "+z", .009, .011) for i in (1, ) for j in (-1, 1)]
    b.box(.812, .060, 2.700, (0, 0, .545), mat="paint", color=body, bevel=.004 if l == 0 else 0)
    if l < 2: b.box(.812, .074, .030, (0, 0, 3.243), mat="alu", color=P, open="+x-x"); b.box(.812, .074, .026, (0, 0, .520), mat="alu", color=P, open="+x-x")
    for a in (0, 180):
        with b.at(rot=(0, 0, a)):
            b.card(.800, 2.650, (0, -.0312, .570), mat="sign", uv=UV[cell])
            if l == 0: [b.quad((-.400, -.0322, z), (.400, -.0322, z), (.400, -.0322, z+.005), (-.400, -.0322, z+.005), "dark", "#20242e") for z in (1.170, 2.985)]  # 판 이음


@part("guide-big", size="S", far=520, tags="sign")
def _(b, l): guide(b, l, "guide", atlas.NAVY)


@part("guide-blue", size="S", far=520, tags="sign")
def _(b, l): guide(b, l, "guide-blue", atlas.SNU)


@part("sign-slab", size="S", far=360, tags="sign")
def _(b, l):
    """하늘색 세로 안내 상자. 0.45 x 0.15 x 1.80, 두 면"""
    c = "#6aaedb"; b.box(.60, .30, .30, (0, 0, -.275), mat="concrete", color=CONC, bevel=.01 if l == 0 else 0, open="-z"); b.box(.40, .11, .06, (0, 0, .02), mat="paint", color="#4a5358", open="-z+z")
    b.box(.45, .15, 1.74, (0, 0, .06), mat="paint", color=c, bevel=.012 if l == 0 else 0, seg=2)
    for a in (0, 180):
        with b.at(rot=(0, 0, a)): b.card(.424, 1.668, (0, -.0762, .095), mat="sign", uv=UV["slab"])


@part("board-long", size="M", far=420, tags="board")
def _(b, l):
    """지붕 있는 긴 게시판: 두 칸, 폭 4.9 높이 2.05. 쇠틀(색은 c)과 얇은 처마, 게시물은 지어낸 그림"""
    C = "@#ffffff"; X = 2.39; bv = .004 if l == 0 else 0
    for x in (-X, 0, X):
        b.box(.062, .062, 2.24, (x, 0, -.30), mat="paint", color=C, bevel=bv, open="-z")
        if l < 2: b.box(.17, .17, .012, (x, 0, 0), mat="paint", color="@#d8d2c8", open="-z")
        if l == 0: [dome(b, (x+i*.062, j*.062, .012), "+z", .008, .010) for i in (-1, 1) for j in (-1, 1)]; bar(b, (x, .02, 1.45), (x, .30, 1.90), .030, .030, "paint", C)
    for s in (-1, 1):
        x = s*X/2; w = X-.062; b.box(w, .034, 1.30, (x, .004, .45), mat="panel", color="#8d8a80", open="+x-x"); b.quad((x-w/2, -.0135, .455), (x+w/2, -.0135, .455), (x+w/2, -.0135, 1.745), (x-w/2, -.0135, 1.745), "fabric", "#77796c")
        if l < 2:
            for z in (.430, 1.745): b.box(w, .056, .040, (x, 0, z), mat="paint", color=C, open="+x-x")
        posters(b, l, x-w/2+.05, x+w/2-.05, .49, 1.72, -.0140, 2, 7+s, .88)
    b.box(.70, .050, .040, (0, 0, .20), mat="paint", color=C) if False else None
    # 처마: 뒤로 기운 얇은 판과 앞 띠, 까치발
    with b.at((0, .02, 1.985), (-5, 0, 0)):
        b.box(4.98, .74, .022, mat="paint", color=C, bevel=bv); b.box(5.00, .026, .110, (0, -.372, -.070), mat="paint", color=C, bevel=bv)
        if l < 2: [b.box(.024, .74, .070, (s*2.49, 0, -.050), mat="paint", color=C) for s in (-1, 1)]; [b.box(.034, .70, .044, (x, 0, -.044), mat="paint", color="@#d8d2c8", open="+z") for x in (-X, 0, X)]


# ═════════ 현수막 ═════════
@part("banner-post", size="S", far=520, tags="banner")
def _(b, l):
    """파란 학교 기둥: 0.30 x 0.18 x 4.7, 두 면에 세로 무늬(글 없음), 뒤에 올라가는 쇠 사다리. 간격 6.8m 로 세우고 사이에 banner-span"""
    c = "#1f57ae"; b.box(.70, .56, .34, (0, .06, -.31), mat="concrete", color=CONC, bevel=.012 if l == 0 else 0, open="-z")
    b.box(.300, .180, 4.68, (0, 0, .02), mat="paint", color=c, bevel=.010 if l == 0 else 0, open="-z"); b.box(.326, .206, .045, (0, 0, 4.69), mat="paint", color="#184a98", bevel=.008 if l == 0 else 0)
    if l < 2: b.box(.340, .220, .050, (0, 0, .03), mat="paint", color="#184a98", bevel=.006 if l == 0 else 0, open="-z")
    for a in (0, 180):
        with b.at(rot=(0, 0, a)): b.card(.278, 4.53, (0, -.0912, .10), mat="sign", uv=UV["strip"])
    for s in (-1, 1): pipe(b, [(s*.205, .215, .06), (s*.205, .215, 4.30)], .015, (7, 5, 3)[l], mat="galv", color="#b9bec0", caps=False)
    if l < 2:
        for i in range((13, 13)[l]): pipe(b, [(-.205, .215, .34+i*.32), (.205, .215, .34+i*.32)], .010, (6, 3)[l], (0, 0, 1), mat="galv", color="#b9bec0", caps=False)
        for z in (.62, 2.34, 4.06): [bar(b, (s*.140, .088, z), (s*.205, .215, z), .008, .034, "galv", "#a3a9ac") for s in (-1, 1)]


@part("banner-span", size="S", far=450, tags="banner", ao=.6)
def _(b, l):
    """파란 기둥 두 개 사이에 걸린 현수막 세 폭(상호와 실제 문구 없음). 폭 6.1, 높이 1.62~4.42"""
    for i, (cell, z) in enumerate((("banner-b", 3.585), ("banner-a", 2.620), ("banner-c", 1.655))): cloth(b, l, 6.06, .83, z, cell, "@#ffffff", ph=i*1.7); cords(b, l, 6.06, .83, z, 3.27)


def gate(b, l, rows):
    C = "#4a4f53"; X = 3.30; k = (12, 5, 2)[l]; bv = .008 if l == 0 else 0
    for s in (-1, 1):
        b.box(.140, .140, 3.96, (s*X, 0, -.50), mat="paint", color=C, bevel=bv, open="-z")
        if l < 2: b.box(.30, .30, .018, (s*X, 0, 0), mat="paint", color=C, open="-z"); bar(b, (s*X, 0, 2.95), (s*(X-.42), 0, 3.42), .050, .050, "paint", C)
        if l == 0: [dome(b, (s*X+i*.115, j*.115, .018), "+z", .012, .016) for i in (-1, 1) for j in (-1, 1)]
    b.sweep(rect(-.050, -.060, .050, .060, .006 if l == 0 else 0), [(-X+2*X*i/k, 0, 3.440+.100*(1-(2*i/k-1)**2)) for i in range(k+1)], True, True, "paint", C, up=(0, 0, 1), smooth=30)
    for i, (cell, z) in enumerate(rows): cloth(b, l, 6.06, .83, z, cell, "@#ffffff", ph=.6+i*1.9); cords(b, l, 6.06, .83, z, 3.23)


@part("banner-gate", size="M", far=450, tags="banner", ao=.7)
def _(b, l):
    """문꼴 현수막 게시대: 짙은 회색 틀 폭 6.74, 가운데가 조금 솟은 가로대 높이 3.56, 현수막 한 폭(색은 c, 상호와 실제 문구 없음)"""
    gate(b, l, (("banner-c", 2.36), ))


@part("banner-gate2", size="M", far=450, tags="banner", ao=.7)
def _(b, l):
    """문꼴 현수막 게시대, 현수막 두 폭"""
    gate(b, l, (("banner-b", 2.40), ("banner-a", 1.46)))


# ═════════ 가로등 ═════════
@part("lamp-twin", size="M", far=650, tags="lamp")
def _(b, l):
    """두 팔 가로등: 짙은 회색 네모 기둥 0.15, 완만히 올라간 팔 끝에 나뭇잎꼴 LED. 높이 5.85, 팔은 좌우(X) 0.95씩"""
    C = "#43484c"; bv = .010 if l == 0 else 0
    b.box(.50, .50, .34, (0, 0, -.32), mat="concrete", color=CONC, bevel=.012 if l == 0 else 0, open="-z")
    b.box(.270, .270, .36, (0, 0, .02), mat="paint", color=C, bevel=bv, open="-z+z")
    R = lambda w, z: [(-w/2, -w/2, z), (w/2, -w/2, z), (w/2, w/2, z), (-w/2, w/2, z)]
    b.raw(R(.270, .38)+R(.160, .47), [(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)], "paint", C, smooth=20)
    b.box(.150, .150, 5.05, (0, 0, .40), mat="paint", color=C, bevel=bv, open="-z")
    if l < 2: b.box(.105, .012, .300, (0, .076, .80), mat="paint", color="#363b3f", bevel=.003 if l == 0 else 0, open="-y")
    if l == 0: b.box(.168, .168, .024, (0, 0, 3.05), mat="paint", color=C, bevel=.004); b.box(.168, .168, .024, (0, 0, 1.50), mat="paint", color=C, bevel=.004)
    for s in (-1, 1):
        b.sweep(rect(-.034, -.040, .034, .040, .008 if l == 0 else 0), [(0, 0, 5.40), (s*.090, 0, 5.500), (s*.400, 0, 5.690)], True, True, "paint", C, up=(0, 1, 0), smooth=35, scale=[1.35, 1.2, .80])
        with b.at((s*.360, 0, 5.668), (0, -14, 0) if s > 0 else (0, 14, 180)): leafhead(b, l, .62, .27, C)


@part("light-cross", size="S", far=600, tags="lamp")
def _(b, l):
    """횡단보도 조명: 짙은 회색 기둥 5.35, 높이 4.26 에서 앞(-Y)으로 뻗은 2m LED 막대, 꼭대기에서 당기는 줄"""
    C = "#4a4f53"; n = (12, 7, 5)[l]; b.box(.42, .42, .32, (0, 0, -.30), mat="concrete", color=CONC, open="-z")
    if l < 2: b.box(.25, .25, .016, (0, 0, .02), mat="paint", color=C, bevel=.003 if l == 0 else 0, open="-z"); b.lathe([(.088, .036), (.088, .075), (.066, .10)], n, mat="paint", color=C, caps="none")
    mast(b, [(.064, .02), (.054, 5.32), (.036, 5.35), (0, 5.36)] if l < 2 else [(.064, .02), (.054, 5.35)], n, mat="paint", color=C, caps="none" if l < 2 else "top")
    if l == 0: [bolt(b, (i*.095, j*.095, .036), .010, .012) for i in (-1, 1) for j in (-1, 1)]; b.box(.10, .012, .26, (0, .064, .62), mat="paint", color="#3f4448", bevel=.003)
    b.box(.170, 2.02, .050, (0, -1.00, 4.236), mat="alu", color="#b6bbbe", bevel=.008 if l == 0 else 0); b.quad((-.066, -.10, 4.2345), (-.066, -1.98, 4.2345), (.066, -1.98, 4.2345), (.066, -.10, 4.2345), "lamp", "#f7f6ee")
    if l < 2: b.box(.150, .150, .110, (0, -.020, 4.205), mat="paint", color=C, bevel=.006 if l == 0 else 0); [b.box(.176, .012, .056, (0, y, 4.233), mat="alu", color="#a3a9ac") for y in (-.68, -1.34)]
    pipe(b, [(0, -.045, 5.20), (0, -1.36, 4.300)], .007 if l < 2 else .010, (5, 3, 3)[l], mat="galv", color="#7f8588", caps=False)


@part("flag-twin", size="S", ground=False, far=420, tags="banner", ao=.7)
def _(b, l):
    """두 팔 가로등에 다는 깃발 한 쌍. 가로등과 같은 자리에 겹쳐 놓는다. 천 0.55 x 1.35, 높이 1.60~2.95, 색은 c(문구 없음)"""
    n = (8, 5, 3)[l]; G = "#5a6165"; w, h = ((4, 6), (3, 3), (1, 2))[l]
    for s in (-1, 1):
        for z in (2.985, 1.565): pipe(b, [(s*.070, 0, z), (s*.720, 0, z)], .012, n, (0, 0, 1), mat="paint", color=G, caps=l == 0); l or b.box(.034, .060, .070, (s*.092, 0, z-.035), mat="paint", color=G, bevel=.004)
        V = []; F = []
        for j in range(h+1):
            for i in range(w+1): u, v = i/w, j/h; q = sin(pi*v); V.append((s*(.135+.555*u), (.030*sin(u*5+v*3+s)+.012*sin(u*9+v*7))*q, 1.590+1.370*v))
        for j in range(h):
            for i in range(w): a = j*(w+1)+i; f = (a, a+1, a+w+2, a+w+1); F.append(f if s > 0 else f[::-1])
        c = "@#ffffff"; b.raw(V, F, "fabric", c, smooth=70); b.raw([(x, y+.0025, z) for x, y, z in V], [f[::-1] for f in F], "fabric", "@#efefef", smooth=70)
        if l < 2:  # 글 대신 옅은 가로 띠 둘
            for z0, z1, k in ((2.62, 2.80, "#f3f0e6"), (1.76, 1.84, "#f3f0e6")):
                for q, sg in ((-.040, 1), (.043, -1)): e = [(s*.135, q, z0), (s*.690, q, z0), (s*.690, q, z1), (s*.135, q, z1)]; b.raw(e, [(0, 1, 2, 3) if s*sg > 0 else (3, 2, 1, 0)], "fabric", k)


@part("lamp-y", size="M", far=650, tags="lamp")
def _(b, l):
    """오래된 두 팔 가로등: 아래가 굵은 회색 쇠기둥, 3.6m 에 작은 등 하나, 꼭대기에 V 자 팔(좌우 1.75). 높이 6.95"""
    C = "#8a9194"; n = (12, 7, 5)[l]; b.box(.50, .50, .32, (0, 0, -.30), mat="concrete", color=CONC, open="-z"); base_plate(b, .36, .085, .016, .02, color=C, mat="paint")
    mast(b, [(.085, .03), (.085, 3.02), (.060, 3.14), (.046, 6.42), (0, 6.45)] if l < 2 else [(.085, .03), (.085, 3.02), (.046, 6.42)], n, mat="paint", color=C, caps="none")
    if l < 2: b.box(.10, .10, .26, (0, .050, .72), mat="paint", color="#7c8386", bevel=.004 if l == 0 else 0); clamp(b, .058, 3.62, .05, .004, "#767d80"); clamp(b, .050, 6.02, .07, .004, "#767d80")
    for s in (-1, 1):
        p = spline([(s*.020, 0, 6.02), (s*.42, 0, 6.42), (s*.95, 0, 6.68), (s*1.32, 0, 6.80)], (4, 2, 1)[l]); pipe(b, p, .027, (8, 5, 4)[l], (0, 1, 0), mat="paint", color=C)
        with b.at((s*1.22, 0, 6.785), (0, -s*8, 0) if s > 0 else (0, 8, 180)):  # 옛 물방울꼴 등갓
            R = [(0, .050, .040), (.10, .110, .075), (.30, .135, .085), (.50, .105, .062), (.56, .040, .025)] if l == 0 else [(0, .050, .040), (.18, .130, .085), (.56, .050, .030)]; k = (12, 8, 6)[l]
            loft(b, [[(x, w*cos(2*pi*i/k), h*sin(2*pi*i/k)*(1 if sin(2*pi*i/k) > 0 else .45)) for i in range(k)] for x, w, h in R], "paint", "#9aa0a2", smooth=60); b.quad((.13, .085, -.040), (.46, .085, -.034), (.46, -.085, -.034), (.13, -.085, -.040), "lamp", "#f4e8cc")
    if l < 2: pipe(b, spline([(0, -.04, 3.62), (0, -.22, 3.72), (0, -.36, 3.66)], (3, 1)[l]), .014, (6, 4)[l], (1, 0, 0), mat="paint", color=C)
    b.lathe([(.030, 3.60), (.105, 3.52), (.112, 3.49)], (12, 8, 6)[l], (0, -.36, 0), mat="paint", color="#5d6468", caps="top"); b.lathe([(.040, 3.30), (.078, 3.34), (.092, 3.49)], (12, 8, 6)[l], (0, -.36, 0), mat="lamp", color="#f1ead8", caps="bottom")


@part("lamp-disc", size="S", far=520, tags="lamp")
def _(b, l):
    """원반 갓 등: 회색 기둥(1.7, 2.25m 에서 한 단씩 가늘어짐), 위로 비추는 원뿔 등통, 가는 막대 둘, 지름 0.8 원반. 높이 3.45"""
    C = "#9ba1a3"; n = (14, 8, 5)[l]; b.box(.34, .34, .26, (0, 0, -.25), mat="concrete", color=CONC, open="-z")
    if l < 2: b.cyl(.105, .012, (0, 0, .01), mat="stainless", color="#aeb3b5", n=n, caps="top"); b.box(.062, .010, .200, (0, .046, .55), mat="stainless", color="#8f9598", bevel=.002 if l == 0 else 0)
    if l == 0: [bolt(b, (.082*cos(a), .082*sin(a), .022), .008, .010) for a in (.8, 2.4, 3.9, 5.5)]
    P = [(.050, .01), (.050, 1.70), (.043, 1.715), (.043, 2.25), (.034, 2.265), (.034, 2.50)]; mast(b, P if l < 2 else [P[0], P[1], P[5]], n, mat="stainless", color=C, caps="none")
    b.lathe([(.034, 2.48), (.060, 2.52), (.128, 2.74), (.132, 2.76)] if l < 2 else [(.034, 2.48), (.132, 2.76)], (16, 9, 6)[l], mat="stainless", color="#a9afb1", caps="none"); b.lathe([(.128, 2.752), (0, 2.762)], (16, 9, 6)[l], mat="lamp", color="#f6f1e2", caps="none")
    for s in (-1, 1): pipe(b, [(s*.126, 0, 2.70), (s*.126, 0, 3.24)] if l == 2 else [(s*.126, 0, 2.66), (s*.150, 0, 2.95), (s*.150, 0, 3.24)], .009, (6, 4, 3)[l], (0, 1, 0), mat="stainless", color=C, caps=False)
    k = (28, 14, 8)[l]; b.lathe([(.395, 3.215), (.405, 3.235), (.395, 3.252), (.20, 3.330), (.050, 3.365), (.040, 3.440), (0, 3.452)] if l == 0 else [(.402, 3.225), (.20, 3.33), (.045, 3.37), (0, 3.45)] if l == 1 else [(.402, 3.225), (0, 3.41)], k, mat="alu", color="#b4b9ba", caps="none")
    b.lathe([(0, 3.262), (.24, 3.240), (.395, 3.215)] if l < 2 else [(0, 3.25), (.402, 3.225)], k, mat="lamp", color="#dfe1dc", caps="none", smooth=40)


IRONB = "#25272a"
def cast_foot(b, l, r=.15, h=.95, top=.052, color=IRONB):
    """옛 가로등 주물 밑동: 팔각 받침, 종 모양, 고리 장식"""
    n = (16, 10, 6)[l]; P = [(r, .02), (r, .10), (r*.86, .13), (r*.80, .22), (r*.60, .34), (r*.52, .52), (r*.62, .57), (r*.62, .60), (r*.48, .64), (top*1.25, h-.10), (top*1.55, h-.06), (top*1.55, h-.02), (top, h)]
    b.box(r*2.6, r*2.6, .30, (0, 0, -.28), mat="concrete", color=CONC, open="-z"); b.lathe(P if l == 0 else [P[i] for i in ((0, 1, 3, 5, 6, 8, 12) if l == 1 else (0, 1, 5, 12))], n, mat="iron", color=color, caps="none")


def globe(b, l, at, r, neck=-1, cap=True, color="#eef0e8", c=IRONB):
    """둥근 유리 등. neck -1 이면 아래에서 받치고 1 이면 위에서 매단다"""
    n = (14, 9, 6)[l]; ball(b, (r, r, r), at, n, (8, 5, 3)[l], "lamp", color)
    b.lathe([(r*.34, -r*1.16), (r*.52, -r*1.02), (r*.56, -r*.80)] if l < 2 else [(r*.34, -r*1.16), (r*.56, -r*.80)], (12, 7, 5)[l], at, (180 if neck > 0 else 0, 0, 0), mat="iron", color=c, caps="bottom")
    if cap and l < 2: b.lathe([(r*.30, r*.965), (r*.20, r*1.05), (r*.07, r*1.10), (r*.09, r*1.20), (0, r*1.30)] if l == 0 else [(r*.30, r*.965), (0, r*1.28)], (10, 6)[l], at, (180 if neck > 0 else 0, 0, 0), mat="iron", color=c, caps="none")


@part("lamp-globe1", size="S", far=420, tags="lamp")
def _(b, l):
    """검은 옛 가로등, 둥근 등 하나. 높이 2.9"""
    cast_foot(b, l, .125, .80, .042); b.prism(star(.042, .005, (16, 10, 6)[l]), 1.62, (0, 0, .79), mat="iron", color=IRONB, caps=False, smooth=30)
    b.lathe([(.042, 2.38), (.066, 2.41), (.066, 2.43), (.040, 2.46), (.052, 2.53)] if l < 2 else [(.042, 2.38), (.052, 2.53)], (12, 8, 5)[l], mat="iron", color=IRONB, caps="none"); globe(b, l, (0, 0, 2.70), .165)


@part("lamp-globe2", size="M", far=480, tags="lamp")
def _(b, l):
    """검은 옛 가로등, 소용돌이 팔 양쪽(X)에 매단 둥근 등 둘. 높이 4.2"""
    cast_foot(b, l, .165, 1.05, .055); b.prism(star(.055, .006, (20, 12, 6)[l]), 2.62, (0, 0, 1.04), mat="iron", color=IRONB, caps=False, smooth=30)
    b.lathe([(.055, 3.62), (.084, 3.66), (.084, 3.70), (.050, 3.74), (.044, 4.00), (.066, 4.04), (.030, 4.10), (.040, 4.15), (0, 4.22)] if l < 2 else [(.055, 3.62), (.046, 4.02), (0, 4.22)], (12, 8, 5)[l], mat="iron", color=IRONB, caps="none")
    for s in (-1, 1):
        p = [(s*.045, 0, 3.72), (s*.16, 0, 3.96), (s*.34, 0, 4.03), (s*.50, 0, 3.93), (s*.52, 0, 3.80)]; pipe(b, spline(p, (4, 2, 1)[l]), .016, (7, 5, 3)[l], (0, 1, 0), mat="iron", color=IRONB)
        if l < 2: pipe(b, spline([(s*.050, 0, 3.52), (s*.20, 0, 3.60), (s*.29, 0, 3.76), (s*.20, 0, 3.84), (s*.150, 0, 3.76)], (4, 2)[l]), .010, (6, 4)[l], (0, 1, 0), mat="iron", color=IRONB)
        globe(b, l, (s*.52, 0, 3.60), .150, neck=1)


@part("lamp-globe4", size="M", far=480, tags="lamp")
def _(b, l):
    """검은 옛 가로등, 꼭대기에 하나와 아래에 셋. 높이 4.25"""
    cast_foot(b, l, .165, 1.05, .055); b.prism(star(.055, .006, (20, 12, 6)[l]), 1.95, (0, 0, 1.04), mat="iron", color=IRONB, caps=False, smooth=30)
    b.lathe([(.055, 2.95), (.088, 2.99), (.088, 3.05), (.052, 3.10), (.042, 3.66), (.066, 3.70), (.066, 3.72), (.044, 3.76), (.055, 3.85)] if l < 2 else [(.055, 2.95), (.044, 3.5), (.055, 3.85)], (12, 8, 5)[l], mat="iron", color=IRONB, caps="none"); globe(b, l, (0, 0, 4.02), .170)
    for k in range(3):
        with b.at(rot=(0, 0, 90+120*k)):
            pipe(b, spline([(.050, 0, 3.02), (.17, 0, 2.86), (.33, 0, 2.86), (.42, 0, 2.98), (.42, 0, 3.08)], (3, 2, 1)[l]), .015, (7, 5, 3)[l], (0, 1, 0), mat="iron", color=IRONB); globe(b, l, (.42, 0, 3.25), .145)


@part("lamp-bell", size="M", far=480, tags="lamp")
def _(b, l):
    """청동빛 검은 주물 가로등: 장식 밑동 1.3m, 거꾸로 선 원뿔꼴 골유리 등에 얕은 갓과 꼭지. 높이 4.5"""
    C = "#38332c"; n = (14, 8, 5)[l]; cast_foot(b, l, .185, 1.30, .058, C)
    b.prism(star(.058, .006, (20, 12, 6)[l]), 2.36, (0, 0, 1.29), mat="iron", color=C, caps=False, smooth=30); b.lathe([(.058, 3.62), (.092, 3.66), (.092, 3.69), (.054, 3.74), (.070, 3.82), (.118, 3.87), (.118, 3.90)] if l < 2 else [(.058, 3.62), (.054, 3.76), (.118, 3.90)], n, mat="iron", color=C, caps="top")
    k = (20, 12, 6)[l]; b.lathe([(.104, 3.90), (.215, 4.26)], k, mat="lamp", color="#efe9d6", caps="none", smooth=20)
    if l < 2: [pipe(b, [(.108*cos(a), .108*sin(a), 3.89), (.221*cos(a), .221*sin(a), 4.27)], .008, 4, (0, 0, 1), mat="iron", color=C, caps=False) for a in [2*pi*(i+.5)/(6, 4)[l] for i in range((6, 4)[l])]]
    b.lathe([(.246, 4.25), (.250, 4.27), (.170, 4.35), (.060, 4.39), (.034, 4.42), (.046, 4.46), (0, 4.53)] if l < 2 else [(.250, 4.26), (.060, 4.39), (0, 4.53)], (18, 10, 6)[l], mat="iron", color=C, caps="bottom")


# ═════════ 정류장 ═════════
def bench(b, l, x0, x1, y0, legs, h=.445, d=.40, n=4, leg=BROWND):
    """밝은 나무 의자: 앉음판 살 n 줄과 짙은 다리"""
    k = n if l < 2 else 1; w = d/k
    for i in range(k): b.box(x1-x0, w-(.014 if k > 1 else 0), .036, ((x0+x1)/2, y0+w*(i+.5), h-.036), mat="wood", color=(BEIGE, BEIGED)[i % 2], bevel=.005 if l == 0 else 0)
    for x in legs:
        b.box(.050, d-.04, .040, (x, y0+d/2, h-.076), mat="paint", color=leg)
        for y in ((y0+.06, y0+d-.06) if l < 2 else (y0+d/2, )): b.box(.050, .045, h-.076, (x, y, 0), mat="paint", color=leg, open="-z+z")


@part("stop-brown", size="L", far=600, tags="shelter")
def _(b, l):
    """짙은 갈색 버스 정류장: 폭 3.5 깊이 1.6 높이 2.35. 살이 있는 기운 지붕, 뒤는 유리 두 칸에 게시물, 옆판, 밝은 나무 의자"""
    C, D = BROWN, BROWND; bv = .007 if l == 0 else 0; X, Y0, Y1 = 1.60, -.52, .58
    b.box(3.66, 1.62, .46, (0, .02, -.43), mat="concrete", color="#a9a59c", bevel=.012 if l == 0 else 0, open="-z")
    for x in (-X, X):
        for y in (Y0, Y1): b.box(.110, .110, 2.16, (x, y, .03), mat="paint", color=C, bevel=bv, open="-z"); l < 2 and b.box(.20, .20, .016, (x, y, .03), mat="paint", color=D, open="-z")
        b.box(.070, 1.10, .130, (x, .03, 2.06), mat="paint", color=C, open="+y-y")
        # 옆판: 뒤쪽 절반을 막는 짙은 판과 그 앞 좁은 유리
        b.box(.052, .600, 1.62, (x, .225, .32), mat="paint", color=C, bevel=.004 if l == 0 else 0)
        if l < 2: b.box(.056, .50, .040, (x, .225, 1.985), mat="paint", color=D); b.box(.034, .060, 1.62, (x, -.110, .32), mat="paint", color=D)
        if l == 0: [dome(b, (x+i*.075, y+j*.075, .046), "+z", .009, .010) for y in (Y0, Y1) for i in (-1, 1) for j in (-1, 1)]
    # 앞 들보와 이름판
    b.box(3.09, .080, .190, (0, Y0, 1.995), mat="paint", color=C, bevel=bv, open="+x-x"); b.card(1.52, .172, (0, Y0-.0415, 2.004), mat="sign", uv=UV["stopname"])
    # 뒤 유리벽: 위는 짙은 유리에 게시물, 아래는 비치는 유리
    for z, h in ((.24, .055), (.86, .060), (2.02, .150)): b.box(3.09, .070, h, (0, Y1, z), mat="paint", color=C, open="+x-x")
    for x in (0, ): b.box(.075, .072, 1.80, (x, Y1, .26), mat="paint", color=C, open="+z-z")
    for s in (-1, 1):
        x0, x1 = (-1.545, -.0375) if s < 0 else (.0375, 1.545)
        for z0, z1, m, c in ((.92, 2.02, "glass", "#2a2b29"), (.295, .86, "clear", "#dfe6e2")):
            b.quad((x0, Y1-.004, z0), (x1, Y1-.004, z0), (x1, Y1-.004, z1), (x0, Y1-.004, z1), m, c); b.quad((x1, Y1+.004, z0), (x0, Y1+.004, z0), (x0, Y1+.004, z1), (x1, Y1+.004, z1), m, c)
        posters(b, l, x0+.10, x1-.10, 1.02, 1.92, Y1-.006, 1 if l == 2 else 2 if s < 0 else 1, 11+s, .85 if s < 0 else 1.)
    bench(b, l, -1.30, 1.30, .100, (-1.10, 0, 1.10))
    # 지붕: 뒤로 기운 두꺼운 판, 위에 살, 앞뒤 띠
    with b.at((0, .03, 2.235), (-3.2, 0, 0)):
        b.box(3.50, 1.60, .070, mat="paint", color=C, bevel=bv); b.quad((-1.70, .76, -.002), (1.70, .76, -.002), (1.70, -.76, -.002), (-1.70, -.76, -.002), "panel", "#8b7a69")
        k = (9, 5, 0)[l]
        for i in range(k): b.box(.036, 1.56, .030, (-1.62+3.24*i/(k-1), 0, .070), mat="paint", color=D, open="-z")
        b.box(3.54, .036, .120, (0, -.800, -.030), mat="paint", color=C, bevel=bv); b.box(3.54, .036, .120, (0, .800, -.030), mat="paint", color=C)
        b.box(1.20, .070, .020, (0, -.20, -.020), mat="lamp", color="#f4f2e6", open="+z")
    if l < 2: pipe(b, [(1.70, .74, 2.16), (1.70, .70, 2.05), (1.70, .70, .06)], .026, (8, 5)[l], mat="paint", color=D, caps=False)


@part("stop-timber", size="L", far=600, tags="shelter")
def _(b, l):
    """굵은 각재로 짠 정류장 쉼터: 폭 5.0 깊이 2.1 높이 2.6. 네모 기둥 0.2, 두꺼운 판 지붕, 뒤는 판벽 두 칸, 밝은 나무 의자 둘"""
    C, C2, D = "#463930", "#4e4036", "#372c25"; bv = .010 if l == 0 else 0; X, Y = 2.30, .78
    b.box(5.10, 2.05, .46, (0, 0, -.43), mat="concrete", color="#a9a59c", bevel=.012 if l == 0 else 0, open="-z")
    for x in (-X, 0, X):
        for y in ((-Y, Y) if x else (Y, )): b.box(.200, .200, 2.26, (x, y, .03), mat="wood", color=C, bevel=bv, open="-z"); l < 2 and b.box(.228, .228, .090, (x, y, .03), mat="iron", color="#2d2b29", open="-z")
        b.box(.150, 2.00, .180, (x, 0, 2.20), mat="wood", color=C2, bevel=bv)
    for y in (-Y, Y): b.box(4.96, .150, .200, (0, y, 2.18), mat="wood", color=C, bevel=bv)
    k = (9, 6, 1)[l]; h = 1.72/k  # 뒤 판벽
    for s in (-1, 1):
        for i in range(k): b.box(2.10, .036, h-(.010 if k > 1 else 0), (s*1.15, Y, .36+h*i), mat="wood", color=(C2, C)[i % 2], bevel=.003 if l == 0 else 0, open="+x-x")
        if l < 2: b.box(.060, .060, 1.80, (s*1.15, Y+.045, .34), mat="wood", color=D)
        bench(b, l, s*1.15-.96, s*1.15+.96, .20, (s*1.15-.78, s*1.15+.78), leg="#2f2a26")
    b.box(.92, .040, .66, (-1.15, Y-.040, 1.18), mat="paint", color="#2f2a26", bevel=.004 if l == 0 else 0); posters(b, l, -1.58, -.72, 1.21, 1.81, Y-.0605, 1, 5, 1.)
    for i in range((9, 5, 0)[l]): m = (9, 5)[l]; b.box(.070, 2.24, .070, (-2.35+4.70*i/(m-1), 0, 2.38), mat="wood", color=D, open="-z+z")
    b.box(5.20, 2.36, .110, (0, 0, 2.45), mat="wood", color=C2, bevel=bv); b.box(5.24, 2.40, .036, (0, 0, 2.56), mat="paint", color="#55504a", bevel=.006 if l == 0 else 0)


@part("stop-pole", size="S", far=380, tags="sign")
def _(b, l):
    """버스 정류장 표지: 회색 기둥, 지름 0.36 초록 둥근 머리, 앞에 노선판 0.46 x 1.2(판 색은 c). 높이 2.45"""
    n = (12, 8, 5)[l]; k = (24, 14, 8)[l]; b.box(.36, .36, .24, (0, 0, -.23), mat="concrete", color=CONC, open="-z")
    if l < 2: b.cyl(.085, .012, (0, 0, .01), mat="stainless", color="#a9aeb0", n=n, caps="top")
    b.cyl(.030, 2.14, (0, 0, .01), mat="stainless", color="#9fa5a8", n=n, caps="none"); b.cyl(.182, .034, (0, .017, 2.268), (90, 0, 0), mat="alu", color="#b9bdbd", n=k)
    for a in (0, 180):
        with b.at((0, 0, 2.268), (0, 0, a)): face(b, [(.180*cos(2*pi*i/k), .180*sin(2*pi*i/k)) for i in range(k)], "stop", y=-.0182, box=(-.190, -.190, .190, .190))
    b.box(.460, .046, 1.200, (0, -.056, .760), mat="paint", color="@#ffffff", bevel=.005 if l == 0 else 0)
    if l < 2: [b.box(.090, .040, .036, (0, -.020, z), mat="stainless", color="#8f9598") for z in (.92, 1.74)]
    b.card(.392, .821, (0, -.0802, 1.075), mat="sign", uv=UV["route"])
    if l == 0: b.box(.408, .010, .016, (0, -.080, 1.899), mat="alu", color="#c4c8ca"); b.box(.408, .010, .016, (0, -.080, 1.056), mat="alu", color="#c4c8ca"); [bolt(b, (x, -.079, .800), .007, .006, (90, 0, 0), washer=False) for x in (-.20, .20)]


# ═════════ 이어 놓는 칸 ═════════
SHED = [(-.98, .55), (-1.045, 1.05), (-1.010, 1.55), (-.850, 2.02), (-.530, 2.39), (-.080, 2.585), (.420, 2.655), (.930, 2.630)]
def shed_rib(b, l, x):
    """덮개 바깥에 붙은 살과 짧은 다리"""
    c = "#b4b1a8"; p = [(x, y, z) for y, z in SHED]; p = spline(p, 2) if l == 0 else p if l == 1 else p[::2]+[p[-1]]; q = []
    for i, (_x, y, z) in enumerate(p):  # 면에서 바깥으로 살 두께만큼
        a, d = p[max(0, i-1)], p[min(len(p)-1, i+1)]; ny, nz = -(d[2]-a[2]), d[1]-a[1]; k = .034/math.hypot(ny, nz); q.append((x, y+ny*k, z+nz*k))
    b.sweep(rect(-.022, -.030, .022, .030, .004 if l == 0 else 0), q, True, True, "paint", c, up=(1, 0, 0), smooth=35)
    b.box(.056, .056, q[0][2]+.44, (x, q[0][1], -.42), mat="paint", color=c, open="-z")
    if l < 2: b.box(.150, .150, .012, (x, q[0][1], 0), mat="galv", color="#8d9396", open="-z")
    if l == 0: [dome(b, (x+i*.055, q[0][1]+j*.055, .012), "+z", .009, .011) for i in (-1, 1) for j in (-1, 1)]


@part("shed-bay", size="M", far=520, tags="rack")
def _(b, l):
    """둥근 지붕 자전거 보관소 한 칸(3.2m): 길 쪽(앞)으로 볼록한 짙은 갈색 덮개, 밝은 살 1.07m 간격, 높이 2.67. 뒤는 트였다"""
    p = spline([(0, y, z) for y, z in SHED], (3, 2, 1)[l])
    if l == 2: p = p[::2]+[p[-1]]
    m = len(p); W = 1.6
    for dy, c, fl in ((0, "#352c27", 0), (.012, "#5a5049", 1)):
        V = [(sx*W, y+dy*(1 if i < m*.6 else 0), z-dy) for i, (_x, y, z) in enumerate(p) for sx in (-1, 1)]; F = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(m-1)]; b.raw(V, [f[::-1] for f in F] if fl else F, "plastic", c, smooth=60)
    for i in range(3): shed_rib(b, l, -W+2*W*i/3)
    for y, z in ((-.955, .60), (-.800, 1.98), (.02, 2.55), (.900, 2.60)) if l < 2 else ((-.955, .60), (.900, 2.60)): b.box(2*W, .036, .036, (0, y, z-.018), mat="paint", color="#a39f95", open="+x-x")


@part("shed-end", size="S", far=520, tags="rack")
def _(b, l): shed_rib(b, l, 0)


ROOF = [(-.42, 3.700), (.50, 3.905), (1.60, 3.860), (2.80, 3.620), (3.90, 3.290), (4.72, 3.000)]
def stand_frame(b, l, x):
    """스탠드 뼈대 하나: 길 쪽 쌍기둥, 운동장 쪽 외기둥, 휜 보"""
    c = "#8d8f8c"
    for dx in (-.085, .085): b.box(.075, .075, 4.20, (x+dx, 0, -.40), mat="paint", color=c, bevel=.004 if l == 0 else 0, open="-z")
    b.box(.090, .090, 3.40, (x, 4.42, -.40), mat="paint", color=c, bevel=.004 if l == 0 else 0, open="-z")
    p = [(x, y, z-.095) for y, z in ROOF]; b.sweep(rect(-.035, -.070, .035, .070), p if l < 2 else p[::2]+[p[-1]], True, True, "paint", c, up=(0, 0, 1), smooth=30)
    if l < 2:
        for z in (.90, 1.90, 2.90): b.box(.10, .040, .060, (x, 0, z), mat="paint", color=c)
        b.box(.34, .20, .014, (x, 0, 0), mat="galv", color="#7f8588", open="-z"); b.box(.22, .22, .014, (x, 4.42, 0), mat="galv", color="#7f8588", open="-z"); bar(b, (x, .04, 2.95), (x, .78, 3.76), .050, .050, "paint", c)


@part("stand-bay", size="L", far=650, tags="shelter")
def _(b, l):
    """야구장 스탠드 한 칸(3.02m). 앞(-Y)은 길 쪽: 갈색 골판 벽 2.1m, 밝은 난간. 뒤로 5m 는 휜 지붕과 관중석 세 단(관중석은 추정)"""
    W = 1.51; stand_frame(b, l, -W)
    k = (15, 7, 0)[l]  # 골판 벽
    if k:
        V, F = [], []
        for i in range(k*4+1):
            t = i/(k*4); q = (0, 1, 1, 0)[i % 4]*.028; V += [(-W+2*W*t, .055+q, .08), (-W+2*W*t, .055+q, 2.10)]
        F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(k*4)]; b.raw(V, F, "paint", "#7a645b", smooth=20); b.raw([(x, y+.003, z) for x, y, z in V], [f[::-1] for f in F], "paint", "#6e5a52", smooth=20)
    else: b.box(2*W, .03, 2.02, (0, .075, .08), mat="paint", color="#76615a", open="+x-x")
    b.box(2*W, .070, .050, (0, .068, 2.09), mat="paint", color="#8d8f8c", open="+x-x"); b.box(2*W, .060, .050, (0, .100, .05), mat="paint", color="#8d8f8c", open="+x-x")
    for z in ((1.20, .72) if l < 2 else (1.20, )): pipe(b, [(-W, -.090, z), (W, -.090, z)], .026, (8, 5, 3)[l], (0, 0, 1), mat="paint", color="#cfccc2", caps=False)
    if l < 2: [b.box(.030, .090, .030, (x, -.050, 1.185), mat="paint", color="#cfccc2") for x in (-W+.085, 0)]
    for i, (y0, h) in enumerate(((.55, 1.20), (1.62, .80), (2.69, .40))):  # 관중석: 길 쪽이 높고 운동장 쪽으로 내려간다
        b.box(2*W, 1.07, h+.40, (0, y0+.535, -.40), mat="concrete", color="#a29f96", open="+x-x-z")
        if l < 2: b.box(2*W-.10, .34, .050, (0, y0+.62, h+.36), mat="plastic", color="#6f8f86", bevel=.008 if l == 0 else 0); [b.box(.050, .26, .36, (x, y0+.62, h), mat="paint", color="#6e7478", open="-z+z") for x in (-1.0, 0, 1.0)]
        else: b.box(2*W-.10, .34, .10, (0, y0+.62, h+.31), mat="plastic", color="#6f8f86")
    r = ROOF if l < 2 else ROOF[::2]+[ROOF[-1]]; m = len(r)
    for dz, c, fl in ((0, "#8f8370", 0), (-.018, "#6d6558", 1)):
        V = [(sx*W, y, z+dz) for y, z in r for sx in (-1, 1)]; F = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(m-1)]; b.raw(V, [f[::-1] for f in F] if fl else F, "paint", c, smooth=40)
    for i in range((7, 4, 0)[l]): q = (7, 4)[l]; x = -W+2*W*(i+.5)/q; b.sweep(rect(-.018, 0, .018, .030), [(x, y, z) for y, z in r], True, True, "paint", "#9a8e7b", smooth=30)
    for i in ((0, 1, 2, 3, 4) if l < 2 else ()): y, z = [(ROOF[i][j]+ROOF[i+1][j])/2 for j in (0, 1)]; b.box(2*W, .050, .060, (0, y, z-.082), mat="paint", color="#8d8f8c", open="+x-x")
    y, z = r[-1]; b.box(2*W, .070, .130, (0, y+.02, z-.090), mat="paint", color="#7b7263", open="+x-x"); y, z = r[0]; b.box(2*W, .040, .120, (0, y-.01, z-.080), mat="paint", color="#7b7263", open="+x-x")


@part("stand-end", size="S", far=650, tags="shelter")
def _(b, l): stand_frame(b, l, 0)


# ═════════ 설비 ═════════
@part("ev-slim", size="M", far=300, tags="utility")
def _(b, l):
    """가는 전기차 충전기: 은회색 기둥에 방패꼴 머리(0.38 x 0.34), 걸어 둔 선과 바닥에 감긴 고리, 앞에 스테인리스 볼라드. 높이 1.45. 상표 없음"""
    n = (12, 8, 5)[l]; bv = .012 if l == 0 else 0; b.box(.50, .42, .24, (0, .02, -.21), mat="concrete", color=CONC, bevel=.010 if l == 0 else 0, open="-z")
    b.box(.200, .120, 1.16, (0, .04, .03), mat="paint", color="#a9aeb0", bevel=bv, open="-z"); b.box(.240, .160, .030, (0, .04, .03), mat="paint", color="#6d7376", bevel=.004 if l == 0 else 0, open="-z")
    S = [(-.19, .06), (-.13, .015), (0, -.010), (.13, .015), (.19, .06), (.19, .290), (.150, .335), (-.150, .335), (-.19, .290)]
    b.prism(S, .110, (0, .085, 1.115), (90, 0, 0), mat="plastic", color="#e9ebea", bevel=.010 if l == 0 else 0); face(b, [(x*.82, 1.150+z*.80) for x, z in S], "face", y=-.0265, mat="plastic", color="#22262a")
    b.box(.150, .004, .080, (0, -.0285, 1.300), mat="glass", color="#1d3a4a", open="+y"); b.box(.050, .004, .012, (0, -.0285, 1.250), mat="lamp", color="#7be0a0", open="+y")
    b.box(.090, .070, .130, (.055, -.040, .830), mat="plastic", color="#2a2d30", bevel=.008 if l == 0 else 0)  # 손잡이 걸이
    if l < 2: b.cyl(.030, .130, (.055, -.075, .905), (62, 0, 0), mat="plastic", color="#1f2224", n=(10, 6)[l], bevel=.006 if l == 0 else 0)
    K = "#1c1e20"; q = spline([(.055, -.120, .860), (.120, -.190, .52), (.230, -.200, .16), (.300, -.060, .030), (.200, .160, .022), (-.080, .240, .022), (-.260, .080, .022), (-.200, -.150, .024), (.040, -.210, .040), (.140, -.100, .30), (.075, -.030, .62)], (4, 2, 1)[l])
    pipe(b, q, .013, (6, 4, 3)[l], mat="rubber", color=K, caps=False)
    with b.at((0, -.62, 0)):  # 앞 볼라드
        b.lathe([(.057, .0), (.057, .74), (.040, .765), (0, .770)] if l < 2 else [(.057, 0), (.057, .76), (0, .77)], n, mat="stainless", color="#c4c8ca", caps="none")
        for z, h, c in ((.50, .060, "#c93a26"), (.590, .060, "#e3b21c")): b.cyl(.0580, h, (0, 0, z), mat="retro", color=c, n=n, caps="none")


@part("gas-box", size="M", far=320, tags="utility")
def _(b, l):
    """가스통 보관함: 골이 진 철판 함 1.8 x 0.85 x 1.9(색은 c), 문 둘, 넓은 지붕판, 노란 경고 딱지"""
    C, C2 = "@#ffffff", "@#d9d9d6"; W, D, H = 1.80, .85, 1.78; bv = .006 if l == 0 else 0
    b.box(W+.14, D+.14, .50, (0, 0, -.42), mat="concrete", color=CONC, bevel=.010 if l == 0 else 0, open="-z")
    b.box(W-.06, D-.06, H-.02, (0, 0, .08), mat="paint", color=C2, open="-z")
    for x in (-1, 1):
        for y in (-1, 1): b.box(.055, .055, H, (x*(W/2-.0275), y*(D/2-.0275), .08), mat="paint", color=C, bevel=bv, open="-z+z")
    for y in (-1, 1): [b.box(W-.11, .045, .055, (0, y*(D/2-.0225), z), mat="paint", color=C) for z in (.08, H+.025)]
    for x in (-1, 1): [b.box(.045, D-.11, .055, (x*(W/2-.0225), 0, z), mat="paint", color=C) for z in (.08, H+.025)]
    k = (13, 6, 0)[l]  # 골
    for i in range(k): b.box(.060, .018, H-.12, (-W/2+.10+(W-.20)*i/(k-1), D/2-.034, .13), mat="paint", color=C, open="-y+z-z")
    m = (6, 3, 0)[l]
    for s in (-1, 1): [b.box(.018, .060, H-.12, (s*(W/2-.034), -D/2+.10+(D-.20)*i/(m-1), .13), mat="paint", color=C, open="+z-z"+("-x" if s > 0 else "+x")) for i in range(m)]
    for s in (-1, 1):  # 문 두 짝: 테, 아래위 바람 구멍, 손잡이
        x = s*(W/4-.026); w = W/2-.075; b.box(w, .030, H-.10, (x, -D/2+.012, .125), mat="paint", color=C, bevel=.004 if l == 0 else 0)
        for i in range((7, 3, 1)[l]): h = (.014, .030, .10)[l]; [b.quad((x-w*.32, -D/2-.0045, z+i*h*1.9), (x+w*.32, -D/2-.0045, z+i*h*1.9), (x+w*.32, -D/2-.0045, z+i*h*1.9+h), (x-w*.32, -D/2-.0045, z+i*h*1.9+h), "dark", "#25282a") for z in (.24, 1.50)]
        if l < 2: b.box(.026, .040, .150, (s*.060, -D/2-.018, .92), mat="galv", color="#8d9396", bevel=.004 if l == 0 else 0); [b.cyl(.012, .100, (s*(W/2-.050), -D/2-.006, z), mat="galv", color="#8d9396", n=(8, 5)[l]) for z in (.34, .94, 1.50)]
    b.box(.055, .030, .055, (0, -D/2-.012, .965), mat="stainless", color="#b9a05a", bevel=.004) if l == 0 else None
    b.card(.42, .245, (-.42, -D/2-.0052, 1.13), mat="sign", uv=UV["gas"])
    with b.at((0, 0, H+.100), (-2.5, 0, 0)): b.box(W+.20, D+.26, .050, mat="paint", color="@#e6e0d2", bevel=bv)


@part("gate-pillar", size="S", far=520, tags="gate")
def _(b, l):
    """회색 돌기둥 문주: 0.6 x 0.6, 네 귀에 홈, 가로 줄눈 다섯 단, 넓은 머릿돌. 높이 3.3"""
    G = "#a7a49c"; w, g = .30, .050; bv = .010 if l == 0 else 0
    P = [(-w+g, -w), (w-g, -w), (w-g, -w+g), (w, -w+g), (w, w-g), (w-g, w-g), (w-g, w), (-w+g, w), (-w+g, w-g), (-w, w-g), (-w, -w+g), (-w+g, -w+g)]
    b.box(.78, .78, .72, (0, 0, -.42), mat="granite", color="#9a978f", bevel=.016 if l == 0 else 0, open="-z")
    k = (5, 5, 1)[l]; h = 2.66/k; r = random.Random(3)
    if l < 2: b.prism([(x*.965, y*.965) for x, y in P], 2.66, (0, 0, .30), mat="granite", color="#7f7c75", caps=False)
    for i in range(k): v = 1+r.uniform(-.035, .035); b.prism(P, h-(.014 if k > 1 else 0), (0, 0, .30+h*i), mat="granite", color="#%02x%02x%02x" % tuple(int(int(G[j:j+2], 16)*v) for j in (1, 3, 5)), bevel=.008 if l == 0 else 0)
    b.box(.70, .70, .090, (0, 0, 2.955), mat="granite", color=G, bevel=bv); b.box(.78, .78, .130, (0, 0, 3.045), mat="granite", color="#b0ada5", bevel=.014 if l == 0 else 0)
    b.raw([(-.36, -.36, 3.175), (.36, -.36, 3.175), (.36, .36, 3.175), (-.36, .36, 3.175), (0, 0, 3.30)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], "granite", "#b0ada5")


# 둘로 나눈다: 한 묶음이 300KB 를 넘지 않게. 그림도 묶음마다 쓰는 칸만 담는다
STOP = ("stop-brown", "stop-timber", "shed-bay", "shed-end", "stand-bay", "stand-end", "gas-box", "gate-pillar")

if __name__ == "__main__":
    ALL = kitlib.PARTS[:]; want = [a for a in sys.argv[1:] if not a.startswith("-")]
    for fam, keep, cells, w, h in (("street-more", lambda p: p.id not in STOP, atlas.MORE, 1024, 448), ("street-stop", lambda p: p.id in STOP, atlas.STOP, 256, 256)):
        atlas.draw(os.path.join(OUT, fam+"-atlas.webp"), cells, w, h); kitlib.PARTS[:] = [p for p in ALL if keep(p)]
        if not want or any(p.id in want for p in kitlib.PARTS): build(fam, want or None, extra={"atlas": fam+"-atlas.webp"})

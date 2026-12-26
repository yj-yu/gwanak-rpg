"""거리 설비 묶음 "street" 와 "street-util": 가로등, 볼라드, 교통안전표지, 전기와 안전 설비, 공사 자재, 맨홀과 빗물받이, 점자블록, 게시대.
    /opt/blender/venv/bin/python tools/blender/kit/street.py [부품id ...] [--nopreview]
치수 근거는 kit/SOURCES.md 「street」. 앞은 -Y(게임 +Z). 표지 그림과 문구는 street_atlas.py 가 그린다.
기둥과 함체의 색은 놓을 때 준 c 로 물든다("@" 면). 판(sign-*)의 원점은 기둥 축, 판 높이 가운데다.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib
from kitlib import *
import street_atlas as atlas

UV = atlas.UV  # 칸 이름별 그림 자리. 묶음을 만들기 직전에 atlas.draw 가 채운다
GALV, STEEL, DARK, CONC, IRON = "#a3a9ac", "#c4c8ca", "#34393d", "#a29d93", "#4b4a48"
sin, cos, pi, rad = math.sin, math.cos, math.pi, math.radians
FONT_KR = atlas.FD.format("Bold")


def part(id, **k):
    """모따기 띠까지 한 덩어리로 매끈하게(넓은 면의 법선이 이긴다) 이어 정점을 줄인다"""
    k.setdefault("smooth", 50); return kitlib.part(id, **k)


_lathe, _sweep = Builder.lathe, Builder.sweep
def _round(n): return 50 if n >= 8 else 62 if n >= 6 else 76 if n == 5 else 91
def _lathe2(b, prof, n=16, at=(0, 0, 0), rot=(0, 0, 0), mat="paint", color="#888888", caps="both", start=0, smooth=None, arc=360): return _lathe(b, prof, n, at, rot, mat, color, caps, start, smooth or _round(n), arc)
def _tube2(b, path, r, n=8, mat="paint", color="#888888", loop=False, caps=True, smooth=None, scale=None): return pipe(b, path, r, n, (0, 0, 1), mat=mat, color=color, loop=loop, caps=caps, smooth=smooth, scale=scale)
Builder.lathe, Builder.tube = _lathe2, _tube2  # 각이 적은 관도 둥글게 보이고 정점이 줄어든다


# ── 자주 쓰는 조각 ─────────────────────────
def vents(b, n, w, h, step, at, side=0, mat="dark", color="#1d1f21", vertical=False):
    """환기 살 n 줄. side 0 앞(-Y), 1 오른쪽(+X), -1 왼쪽. 면에서 띄운 자리(at)에 앞면만 놓는다"""
    with b.at(at, (0, 0, 90*side)):
        for i in range(n):
            x, z = (0, i*step) if not vertical else (i*step, 0); b.quad((x-w/2, 0, z), (x+w/2, 0, z), (x+w/2, 0, z+h), (x-w/2, 0, z+h), mat, color)


def ring_at(r, n, start=0): return [(r*cos(2*pi*i/n+start), r*sin(2*pi*i/n+start)) for i in range(n)]


def mast(b, prof, n, gap=.16, **k):
    """기둥: 밑동의 그늘(정점 AO)이 기둥 전체로 번지지 않게, 긴 첫 마디를 아래에서 gap 자리에 한 번 끊는다"""
    P = []
    for i, (r, z) in enumerate(prof):
        P.append((r, z))
        if i+1 < len(prof) and prof[i+1][1]-z > 4*gap: q = gap/(prof[i+1][1]-z); P.append((r+(prof[i+1][0]-r)*q, z+gap))
    return b.lathe(P, n, **k)


def pipe(b, path, r, n, up=(1, 0, 0), **k):
    """관. 길이 한 평면 안에서 굽을 때 up 에 그 평면의 법선을 주면 고리가 비틀리지 않는다"""
    return b.sweep([(r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for i in range(n)], path, True, k.pop("caps", True), up=up, smooth=k.pop("smooth", None) or _round(n), **k)


def bolt(b, at, r=.011, h=.014, rot=(0, 0, 0), mat="galv", color="#8e9497", washer=True):
    """육각 볼트 머리(가까이에서만)"""
    if b.lod: return
    with b.at(at, rot):
        if washer and r > .0085: b.cyl(r*1.5, .003, n=8, mat=mat, color=color, caps="top")
        b.cyl(r, h, n=6, mat=mat, color=color, caps="top")


def pad(b, w, d, h=.05, color=CONC, bevel=.012):
    """콘크리트 기초. 땅에 조금 묻힌다"""
    b.box(w, d, h+.12, (0, 0, -.12), mat="concrete", color=color, bevel=bevel, open="-z")


def base_plate(b, w, r, t=.016, z=0, bolts=4, color="@#ffffff", mat="paint", ribs=True, bc=None):
    """기둥 밑판: 판, 앵커 볼트, 세모 보강판. r 은 기둥 반지름"""
    b.box(w, w, t, (0, 0, z), mat=mat, color=color, bevel=.003 if b.lod == 0 else 0, open="-z")
    if b.lod == 0:
        k = w/2-.042
        for x, y in ((k, k), (-k, k), (-k, -k), (k, -k)):
            b.cyl(.017, .018, (x, y, z+t), mat="galv", color="#8e9497", n=6, caps="top"); b.cyl(.0095, .042, (x, y, z+t+.018), mat="galv", color="#7f8588", n=5, caps="top")
    if ribs and b.lod < 2:
        h = min(.13, w*.36); q = w/2-.03
        for i in range(4):
            with b.at((0, 0, z+t), (0, 0, 90*i)):
                b.raw([(r*.97, -.004, 0), (q, -.004, 0), (q, -.004, .012), (r*.97, -.004, h), (r*.97, .004, 0), (q, .004, 0), (q, .004, .012), (r*.97, .004, h)], [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2), (2, 6, 7, 3)], mat, color)


def hatch(b, r, z, w=.095, h=.26, color="@#ffffff", a=90):
    """점검구: 테두리와 뚜껑, 잠금 볼트. a 는 방위(90 이 뒤)"""
    with b.at((0, 0, z), (0, 0, a-90)):  # +Y 쪽에
        y = math.sqrt(max(0, r*r-(w/2)**2))-.002
        if b.lod == 2: return
        b.box(w+.022, .014, h+.022, (0, y+.006, 0), mat="paint", color=color, bevel=.004, center=True)
        if b.lod == 0:
            b.box(w, .005, h, (0, y+.0155, 0), mat="paint", color=color, bevel=.002, center=True)
            for s in (-1, 1): bolt(b, (0, y+.018, s*(h/2-.03)), .008, .008, (-90, 0, 0), washer=True)


def clamp(b, r, z, w=.028, t=.0035, color=GALV, front=-1):
    """기둥을 감는 띠와 앞쪽 볼트 귀"""
    n = (14, 8, 0)[b.lod]
    if not n: return
    b.lathe([(r+t, 0), (r+t, w)], n, (0, 0, z-w/2), mat="galv", color=color, caps="none")
    if b.lod == 0:
        for s in (-1, 1): b.box(.022, .012, w, (s*(r+.012), 0, z-w/2), mat="galv", color=color); bolt(b, (s*(r+.014), front*.006, z), .006, .007, (90 if front < 0 else -90, 0, 0), washer=False)


def face(b, poly, cell, y=0, mat="sign", box=None, back=None, t=.003, color="#ffffff", rot=None):
    """앞(-Y)을 보는 얇은 판. poly 는 (x, z) 반시계(앞에서 볼 때), 그림은 poly 를 감싸는 상자에 맞춘다. back 은 뒷면 색(없으면 앞면만)"""
    x0, x1 = min(p[0] for p in poly), max(p[0] for p in poly); z0, z1 = min(p[1] for p in poly), max(p[1] for p in poly)
    if box: x0, z0, x1, z1 = box
    u0, v0, u1, v1 = UV[cell]; n = len(poly)
    b.raw([(x, y, z) for x, z in poly], [list(range(n))], mat, color, uv=[[(u0+(x-x0)/(x1-x0)*(u1-u0), v0+(z-z0)/(z1-z0)*(v1-v0)) for x, z in poly]])
    if back:
        V = [(x, y, z) for x, z in poly]+[(x, y+t, z) for x, z in poly]
        b.raw(V, [[n+i for i in range(n)][::-1]]+([[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)] if b.lod < 2 else []), "alu", back)
    return b


def rounded(w, h, r, n=3, cx=0, cz=0): return [(cx+x, cz+y) for x, y in rrect(w, h, r, n)]


# ── 등 ─────────────────────────
@part("lamp-8m", size="M", far=650, tags="lamp")
def _(b, l):
    n = (12, 7, 5)[l]; C = "@#ffffff"; H = 7.62
    pad(b, .52, .52, .015); base_plate(b, .40, .084, .018, .015)
    mast(b, [(.0835, .03), (.0445, H)], n, mat="paint", color=C, caps="none"); hatch(b, .0805, .78)
    if l < 2: b.lathe([(.092, .033), (.092, .055), (.084, .062)], n, mat="paint", color=C, caps="none")
    if l == 0:
        b.box(.07, .003, .095, (0, -.078, 1.55), mat="paint", color="#d8b11c"); b.card(.066, .09, (0, -.0805, 1.5525), mat="sign", uv=UV["lab-pole"])
        for z in (1.565, 1.632): clamp(b, .0775, z, .008, .0015, "#8e9497", 1)
    # 굽은 팔
    path = spline([(0, 0, H-.30), (0, -.012, H-.06), (0, -.17, H+.085), (0, -.62, H+.150), (0, -1.36, H+.170)], (5, 2, 1)[l])
    pipe(b, path, .030, (8, 5, 4)[l], mat="paint", color=C)
    if l < 2: b.lathe([(.0505, H-.10), (.0505, H+.012), (.030, H+.020)], n, mat="paint", color=C, caps="none")
    # LED 등기구: 물림통, 몸통, 방열 핀, 아래 발광면(높이 7.715)
    G = "#50565a"
    with b.at((0, -1.36, H+.170), (-3, 0, 0)):
        b.cyl(.040, .17, (0, .06, 0), (90, 0, 0), mat="paint", color=G, n=(12, 8, 5)[l])
        P = [(.055, .02), (.115, -.04), (.145, -.13), (.145, -.62), (.118, -.665), (-.118, -.665), (-.145, -.62), (-.145, -.13), (-.115, -.04), (-.055, .02)]
        if l == 2: P = [(.06, .0), (.145, -.13), (.145, -.665), (-.145, -.665), (-.145, -.13), (-.06, 0)]
        b.prism([(x, y) for x, y in P][::-1], .062, (0, -.04, -.055), mat="paint", color=G, bevel=.007)
        if l == 0:
            for i in range(7): b.box(.0055, .37, .022, (-.099+.033*i, -.45, .006), mat="paint", color="#444a4e", open="-z")
            for x in (-.03, .03): bolt(b, (x, .035, .036), .007, .008)
        b.quad((-.118, -.20, -.0565), (-.118, -.68, -.0565), (.118, -.68, -.0565), (.118, -.20, -.0565), "dark", "#1c1f21")
        b.quad((-.095, -.23, -.058), (-.095, -.65, -.058), (.095, -.65, -.058), (.095, -.23, -.058), "lamp", "#f7f3e6")


@part("bollard-steel", size="S", tags="bollard")
def _(b, l):
    n = (18, 10, 7)[l]
    b.lathe([(.098, 0), (.098, .004), (.090, .010), (.062, .012)], n, mat="stainless", color="#b4b8ba", caps="none") if l < 2 else None
    mast(b, [(.05715, 0), (.05715, .862), (.0545, .880), (.045, .893), (.024, .899), (0, .900)] if l == 0 else [(.05715, 0), (.05715, .87), (.040, .898), (0, .900)] if l == 1 else [(.05715, 0), (.05715, .885), (0, .9)], n, mat="stainless", color="#c9cdcf", caps="none")
    for z, h, c in ((.640, .055, "#e3b21c"), (.695, .020, "#1c1e20"), (.715, .055, "#e3b21c")): b.cyl(.0579, h, (0, 0, z), mat="retro", color=c, n=n, caps="none")
    if l == 0:
        for i in range(3): a = i*2*pi/3+.5; bolt(b, (.079*cos(a), .079*sin(a), .010), .007, .006, mat="stainless", color="#9da1a3", washer=False)


def arc_block(b, r0, r1, a0, a1, z, h, n, mat, color, inset=.003):
    """고리 조각을 h 만큼 돋운 무늬(윗면을 inset 만큼 좁힌다)"""
    V = []; F = []
    for i in range(n+1):
        a = a0+(a1-a0)*i/n; e = inset/r1*(1 if i == 0 else -1 if i == n else 0)
        for r, zz, k in ((r0, z, 0), (r1, z, 0), (r1-inset, z+h, 1), (r0+inset, z+h, 1)): aa = a+e*k; V.append((r*cos(aa), r*sin(aa), zz))
    for i in range(n):
        o = i*4; p = o+4; F += [(o+1, p+1, p+2, o+2), (o+2, p+2, p+3, o+3), (o+3, p+3, p, o)]
    F += [(0, 1, 2, 3), (n*4+3, n*4+2, n*4+1, n*4)]
    b.raw(V, F, mat, color, smooth=91)  # 한 덩어리로 매끈하게: 주물처럼 둥근 모서리


@part("manhole-round", size="M", far=130, cast=False, tags="ground")
def _(b, l):
    """차도 맨홀: 뚜껑 지름 648mm, 틀 바깥 770mm, 둘레는 덧바른 콘크리트 고리(지름 1.04m)"""
    n = (30, 16, 10)[l]
    # 둘레 콘크리트: 바깥은 노면에 스미고 안쪽은 6mm
    b.lathe([(.500, -.02), (.498, .0035), (.386, .0055)] if l == 0 else [(.500, .0005), (.386, .0055)], n, mat="concrete", color="#85817a", caps="none", start=4)
    if l == 2: b.lathe([(.386, .0055), (.350, .0085), (0, .0095)], n, mat="iron", color="#434240", caps="none"); return
    b.lathe([(.386, .0055), (.385, .0085), (.338, .0085), (.336, .002), (.328, .0022)], n, mat="iron", color=IRON, caps="none")
    b.lathe([(.338, .0030), (.327, .0030)], n, mat="dark", color="#121212", caps="none")
    if l == 1:
        b.lathe([(.328, .0022), (.325, .0080), (.300, .0080), (.0, .0066)], n, mat="iron", color="#454442", caps="none")
        for r0, r1 in ((.236, .288), (.140, .200)): b.lathe([(r1, .0060), (r1-.004, .0092), (r0+.004, .0090), (r0, .0060)], n, mat="iron", color="#4d4c49", caps="none")
        return
    b.lathe([(.328, .0022), (.326, .0080), (.304, .0080), (.302, .0060), (.0, .0060)], n, mat="iron", color="#454442", caps="none")
    for r0, r1, k, ph in ((.262, .294, 26, 0), (.216, .248, 22, .5), (.170, .202, 17, 0), (.124, .156, 13, .5)):
        for i in range(k):
            a = 2*pi*(i+ph)/k; g = .0080/((r0+r1)/2); arc_block(b, r0, r1, a+g, a+2*pi/k-g, .0060, .0032, 1, "iron", "#51504d")
    b.lathe([(.108, .0060), (.106, .0092), (.092, .0092), (.090, .0060)], 20, mat="iron", color="#51504d", caps="none", smooth=91)
    for i in range(5): b.box(.13-.012*abs(i-2)*2, .010, .0030, (0, -.044+.022*i, .0060), mat="iron", color="#51504d", open="-z")
    for s in (-1, 1): b.box(.020, .052, .0005, (s*.313, 0, .0080), mat="dark", color="#0e0e0e", open="-z-x+x-y+y")


@part("manhole-conc", size="S", far=110, cast=False, tags="ground")
def _(b, l):
    """보도의 사각 콘크리트 맨홀: 앵글 틀 900mm, 콘크리트 채움, 손잡이 구멍 둘"""
    w = .45
    for i in range(4):
        with b.at((0, 0, 0), (0, 0, 90*i)):
            V = [(-w-.012, -w-.012, -.02), (w+.012, -w-.012, -.02), (w+.012, -w-.012, .005), (-w-.012, -w-.012, .005), (w-.012, -w+.012, .005), (-w+.012, -w+.012, .005), (w-.012, -w+.012, .0015), (-w+.012, -w+.012, .0015)]
            b.raw(V, [(0, 1, 2, 3), (3, 2, 4, 5)]+([(5, 4, 6, 7)] if l < 2 else []), "galv", "#7d807f")
    k = w-.018; b.prism([(-k, -k), (k, -k), (k, k), (-k, k)], .006, (0, 0, -.001), mat="concrete", color="#8f8b82", bevel=.004 if l == 0 else 0)
    if l < 2:
        b.box(2*k+.01, .006, .0008, (0, 0, .0049), mat="dark", color="#26251f", open="-z")  # 두 장으로 나뉜 틈
        for y in (-.21, .21):
            for x in (-.17, .17):
                b.cyl(.026, .0009, (x, y, .005), mat="iron", color="#3b3a38", n=(14, 8)[l], caps="top")
                if l == 0: b.cyl(.019, .0006, (x, y, .0058), mat="dark", color="#0d0d0d", n=12, caps="top"); b.box(.040, .008, .0012, (x, y, .0062), mat="galv", color="#7f8385", open="-z")


@part("manhole-tel", size="M", far=110, cast=False, tags="ground")
def _(b, l):
    """통신 맨홀: 주철 틀 1.06 x 0.76, 뚜껑 두 짝, 마름모 돌기"""
    W2, D2 = .53, .38
    for a, L2, S2 in ((0, W2, D2), (90, D2, W2), (180, W2, D2), (270, D2, W2)):
        with b.at((0, 0, 0), (0, 0, a)):
            b.raw([(-L2, -S2, -.02), (L2, -S2, -.02), (L2, -S2, .0065), (-L2, -S2, .0065), (L2-.036, -S2+.036, .0065), (-L2+.036, -S2+.036, .0065), (L2-.038, -S2+.038, .002), (-L2+.038, -S2+.038, .002)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7)] if l < 2 else [(3, 2, 4, 5)], "iron", IRON)
    b.quad((-W2+.03, -D2+.03, .002), (W2-.03, -D2+.03, .002), (W2-.03, D2-.03, .002), (-W2+.03, D2-.03, .002), "dark", "#121212")
    for sx in (-1, 1):
        cx = sx*(W2-.042)/2; w = (W2-.042)-.006; d = 2*(D2-.044)
        b.box(w, d, .006, (cx, 0, 0), mat="iron", color="#444341", bevel=.002 if l == 0 else 0, open="-z")
        if l == 0:
            nx, ny = 7, 11
            for i in range(nx):
                for j in range(ny):
                    x = cx+(i-(nx-1)/2)*.061; y = (j-(ny-1)/2)*.0565
                    if (i+j) % 2 or (abs(y) < .075 and abs(x-cx) < .125): continue
                    r = .026; z = .006; b.raw([(x-r, y, z), (x, y-r*.62, z), (x+r, y, z), (x, y+r*.62, z), (x-r*.72, y, z+.0028), (x, y-r*.40, z+.0028), (x+r*.72, y, z+.0028), (x, y+r*.40, z+.0028)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], "iron", "#514f4c", smooth=91)
            b.box(.235, .118, .0012, (cx, 0, .006), mat="iron", color="#4c4a47", open="-z")
            b.box(.030, .016, .0006, (cx, d/2-.03, .006), mat="dark", color="#0d0d0d", open="-z"); b.box(.030, .016, .0006, (cx, -d/2+.03, .006), mat="dark", color="#0d0d0d", open="-z")
            b.text("통신", .165, (cx, -.056, .0076), (0, 0, 0), .005, "iron", "#615f5a", font=FONT_KR, res=1)
        elif l == 1:
            for i in range(5): b.box(w-.05, .032, .002, (cx, (i-2)*.125, .006), mat="iron", color="#4c4a47", open="-z")


@part("valve-cover", size="S", far=90, cast=False, tags="ground")
def _(b, l):
    """제수변 뚜껑: 지름 230mm 주철 뚜껑과 콘크리트 둘레 0.44m"""
    n = (22, 12, 8)[l]; w = .22; b.prism([(-w, -w), (w, -w), (w, w), (-w, w)], .0245, (0, 0, -.02), mat="concrete", color="#8b877e", bevel=.004 if l == 0 else 0)
    if l == 2: b.cyl(.125, .003, (0, 0, .0045), n=n, mat="iron", color="#454442", caps="top"); return
    b.lathe([(.128, .0045), (.127, .0080), (.112, .0080), (.111, .0050), (.107, .0050), (.106, .0078), (0, .0078)], n, mat="iron", color=IRON, caps="none")
    if l == 0:
        b.lathe([(.099, .0078), (.098, .0098), (.092, .0098), (.091, .0078)], n, mat="iron", color="#565451", caps="none"); b.box(.012, .030, .0006, (0, .074, .0078), mat="dark", color="#0d0d0d", open="-z")
        b.text("제수변", .082, (0, -.040, .0092), (0, 0, 0), .004, "iron", "#646259", font=FONT_KR, res=1)


@part("gully", size="M", far=120, cast=False, tags="ground")
def _(b, l):
    """연석형 빗물받이: 틀 420 x 840, 가로살 뚜껑. 긴 쪽이 Y(길 방향), +X 가 연석 쪽"""
    W2, D2 = .21, .42
    for a, L2, S2 in ((0, W2, D2), (90, D2, W2), (180, W2, D2), (270, D2, W2)):
        with b.at((0, 0, 0), (0, 0, a)):
            b.raw([(-L2, -S2, -.03), (L2, -S2, -.03), (L2, -S2, .006), (-L2, -S2, .006), (L2-.026, -S2+.026, .006), (-L2+.026, -S2+.026, .006), (L2-.027, -S2+.027, .001), (-L2+.027, -S2+.027, .001)], [(0, 1, 2, 3), (3, 2, 4, 5)]+([(5, 4, 6, 7)] if l == 0 else []), "iron", "#55534f")
    x = W2-.027; y = D2-.027
    b.quad((-x, -y, .001), (x, -y, .001), (x, y, .001), (-x, y, .001), "dark" if l < 2 else "iron", "#0f0f0e" if l < 2 else "#262523")
    if l < 2:
        k = 17; p = 2*y/k
        for i in range(k):
            yy = -y+p*(i+.5)
            if i in (5, 11): b.box(2*x, p, .0055, (0, yy, .0008), mat="iron", color="#4f4d4a", open="-z" if l == 0 else "-z-x+x"); continue
            if l == 0: b.box(2*x, .0205, .0050, (0, yy, .0008), mat="iron", color="#4b4946", open="-z-x+x")
            else: b.quad((-x, yy-.010, .0056), (x, yy-.010, .0056), (x, yy+.010, .0056), (-x, yy+.010, .0056), "iron", "#4b4946")
        for sx in (-1, 0, 1): b.box(.016 if sx else .012, 2*y, .0056, (sx*(x-.008), 0, .0008), mat="iron", color="#4f4d4a", open="-z")
        if l == 0:
            for s in (-1, 1): b.box(.05, .008, .0012, (0, s*(p*3), .0060), mat="iron", color="#5a5854", open="-z")


@part("trench-1m", size="M", far=110, cast=False, tags="ground")
def _(b, l):
    """트렌치 그레이팅 한 칸(길이 1m, 폭 300mm). 이어 놓아 길이를 만든다. 긴 쪽이 X"""
    for s in (-1, 1):
        V = [(-.5, s*.165, -.02), (.5, s*.165, -.02), (.5, s*.165, .005), (-.5, s*.165, .005), (.5, s*.145, .005), (-.5, s*.145, .005)]
        b.raw(V, [(0, 1, 2, 3), (3, 2, 4, 5)] if s < 0 else [(1, 0, 3, 2), (2, 3, 5, 4)], "galv", "#8b9092")
    b.quad((-.5, -.145, .001), (.5, -.145, .001), (.5, .145, .001), (-.5, .145, .001), "dark" if l < 2 else "galv", "#0f0f0e" if l < 2 else "#4a4d4e")
    if l == 2: return
    k = 32
    for i in range(k+1):
        x = -.4985+i*.997/k; w = .0055 if i % 16 else .012
        if l == 0: b.box(w, .286, .0045, (x, 0, .001), mat="galv", color="#94999b", open="-z-y+y")
        elif i % 1 == 0: b.quad((x-w*.75, -.143, .0055), (x+w*.75, -.143, .0055), (x+w*.75, .143, .0055), (x-w*.75, .143, .0055), "galv", "#8d9294")
    for y in ((-.095, -.0475, 0, .0475, .095) if l == 0 else (-.07, .07)): b.box(.997, .006, .0030, (0, y, .001), mat="galv", color="#7f8486", open="-z-x+x")


@part("wheelstop-rubber", size="S", far=130, tags="parking")
def _(b, l):
    """고무 주차 스토퍼 1800 x 150 x 100, 노란 반사띠"""
    L2 = .90; P = [(-.075, 0), (.075, 0), (.072, .030), (.046, .092), (.036, .100), (-.036, .100), (-.046, .092), (-.072, .030)] if l < 2 else [(-.075, 0), (.075, 0), (.042, .100), (-.042, .100)]
    xs = [-L2, -L2+.05, L2-.05, L2]; sc = [(1, .52), (1, 1), (1, 1), (1, .52)]
    V = [(x, y, z*k[1]) for x, k in zip(xs, sc) for y, z in P]; n = len(P); F = []
    for i in range(3):
        for j in range(1, n): a, c = i*n+j, i*n+(j+1) % n; F.append((a, c, c+n, a+n))
    F += [tuple(range(n))[::-1], tuple(range(3*n, 4*n))]
    b.raw(V, F, "rubber", "#26272a")
    for x in ((-.62, -.21, .21, .62) if l < 2 else (-.415, .415)):
        w = .15 if l < 2 else .33
        for s in (-1, 1):
            # 옆면(위로 갈수록 안으로)의 바깥 0.8mm
            t0, t1 = (.03, .092) if l < 2 else (.012, .088); f = (lambda z: .072-(z-.030)*.026/.062+.0009) if l < 2 else (lambda z: .075-.033*z/.1+.002)
            b.raw([(x-w/2, s*f(t0), t0), (x+w/2, s*f(t0), t0), (x+w/2, s*f(t1), t1), (x-w/2, s*f(t1), t1)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], "retro", "#e6b41e")
    if l == 0:
        for x in (-.76, -.415, 0, .415, .76): b.cyl(.021, .0012, (x, 0, .0995), mat="dark", color="#0b0b0b", n=10, caps="top"); bolt(b, (x, 0, .1004), .009, .003, washer=False)


@part("wheelstop-conc", size="S", far=130, tags="parking")
def _(b, l):
    """콘크리트 주차 스토퍼 1800 x 160 x 120"""
    b.sweep([(-.08, 0), (.08, 0), (.080, .02), (.060, .112), (.050, .120), (-.050, .120), (-.060, .112), (-.080, .02)] if l < 2 else [(-.08, 0), (.08, 0), (.055, .12), (-.055, .12)], [(-.90, 0, 0), (.90, 0, 0)], mat="concrete", color="#a8a398")
    if l < 2:
        for x in (-.55, .55):
            b.cyl(.020, .001, (x, 0, .1195), mat="dark", color="#1a1917", n=(12, 8)[l], caps="top")
            if l == 0: b.cyl(.010, .004, (x, 0, .1200), mat="rust", color="#6a4a35", n=8, caps="top")
        for x in (-.30, .30):  # 바랜 노란 띠
            for s in (-1, 1): b.raw([(x-s*.12, s*.0803, .0202), (x+s*.12, s*.0803, .0202), (x+s*.12, s*.0605, .1118), (x-s*.12, s*.0605, .1118)], [(3, 2, 1, 0)], "paint", "#c4a03a")


@part("speedbump", size="S", far=150, cast=False, tags="ground")
def _(b, l):
    """고무 과속방지턱 한 칸(길이 1m = 검정 500 + 노랑 500, 폭 350, 높이 50). 이어 놓는다"""
    m = (8, 5, 3)[l]; prof = [(-.175+.35*i/m, .050*max(.10, sin(pi*(.04+.92*i/m)))**.8) for i in range(m+1)]
    for x0, c in ((-.5, "#242528"), (0, "#d9a71c")):
        g = .004 if l == 0 else 0; P = [(-.175, 0), (.175, 0)]+prof[::-1]
        b.sweep([(-y, z) for y, z in P][::-1], [(x0+g, 0, 0), (x0+.5-g, 0, 0)], mat="rubber" if c[1] == "2" else "plastic", color=c, caps=l < 2)
        if l == 0:
            for i in range(1, 6):
                x = x0+i/12; V = [(x+q, y, z+.0007) for y, z in prof[1:-1] for q in (-.004, .004)]; b.raw(V, [(k, k+1, k+3, k+2) for k in range(0, len(V)-2, 2)], "dark", "#141414" if c[1] == "2" else "#8f6f14")
            for x in (.12, .38): b.cyl(.017, .0014, (x0+x, 0, .0500), mat="dark", color="#101010", n=10, caps="top"); bolt(b, (x0+x, 0, .0508), .008, .003, washer=False)


def tile(b, l, k, dots):
    """점자블록 k 장(X 로 나란히). KS F 4561: 점 36개(아래 지름 35, 위 25, 간격 50), 선 4줄(폭 35, 길이 270 이상, 간격 75), 높이 5mm. 선은 X 로 이어진다"""
    T = atlas.TILE; g = .0012
    for i in range(k):
        with b.at(((i-(k-1)/2)*.30, 0, 0), (0, 0, 0 if dots else 90)):
            if l: b.quad((-.15, -.15, .0045), (.15, -.15, .0045), (.15, .15, .0045), (-.15, .15, .0045), "sign", "#ffffff", uv=UV["tile-dot" if dots else "tile-line"]); continue
            b.box(.30-2*g, .30-2*g, .0245, (0, 0, -.02), mat="tile", color=T, open="-z")
            for p in range(6 if dots else 4):
                if dots:
                    for q in range(6): b.cyl(.0175, .0052, (-.125+.05*p, -.125+.05*q, .0045), mat="tile", color=T, n=6, r2=.0125, caps="top", start=(p*31+q*17) % 60)
                else:
                    xx = -.1125+.075*p; a, c, e = .0175, .0125, .1385
                    b.raw([(xx-a, -e, .0045), (xx+a, -e, .0045), (xx+a, e, .0045), (xx-a, e, .0045), (xx-c, -e+.005, .0097), (xx+c, -e+.005, .0097), (xx+c, e-.005, .0097), (xx-c, e-.005, .0097)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], "tile", T, smooth=60)
    if l == 1: w = k*.15; b.raw([(-w, -.15, -.02), (w, -.15, -.02), (w, .15, -.02), (-w, .15, -.02), (-w, -.15, .0045), (w, -.15, .0045), (w, .15, .0045), (-w, .15, .0045)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "tile", T)


@part("tactile-dot4", size="L", far=170, cast=False, tags="ground", ao=.6)
def _(b, l): tile(b, l, 4, True)


@part("tactile-dot1", size="S", far=170, cast=False, tags="ground", ao=.6)
def _(b, l): tile(b, l, 1, True)


@part("tactile-line4", size="S", far=170, cast=False, tags="ground", ao=.6)
def _(b, l): tile(b, l, 4, False)


@part("road-stud", size="XS", far=90, cast=False, tags="ground")
def _(b, l):
    """도로 표지병: 알루미늄 몸체 110mm, 높이 19mm, 앞뒤 반사체"""
    a, c, h = .055, .034, .019; V = [(-a, -a, -.008), (a, -a, -.008), (a, a, -.008), (-a, a, -.008), (-a, -a, .003), (a, -a, .003), (a, a, .003), (-a, a, .003), (-c, -c*.72, h), (c, -c*.72, h), (c, c*.72, h), (-c, c*.72, h)]
    b.raw(V, ([(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)] if l < 2 else [])+[(4, 5, 9, 8), (5, 6, 10, 9), (6, 7, 11, 10), (7, 4, 8, 11), (8, 9, 10, 11)], "alu", "#b9bdbf")
    if l < 2:
        for s in (1, -1):
            with b.at((0, 0, 0), (0, 0, 0 if s > 0 else 180)):
                p = lambda u, t: (u*(a+(c-a)*t), -(a+(c*.72-a)*t)-.0006, .003+(h-.003)*t+.0006); b.raw([p(-.74, .16), p(.74, .16), p(.74, .84), p(-.74, .84)], [(0, 1, 2, 3)], "retro", "#f0c23a")
                if l == 0:
                    for k in range(1, 5): u = -.74+1.48*k/5; q = p(u-.014, .16), p(u+.014, .16), p(u+.014, .84), p(u-.014, .84); b.raw([(x, y-.0004, z+.0004) for x, y, z in q], [(0, 1, 2, 3)], "alu", "#9fa4a6")


# ── 등(이어서) ─────────────────────────
@part("lamp-6m", size="M", far=600, tags="lamp")
def _(b, l):
    """학교 안 길 6m 등: 아래가 굵은 기둥, 납작한 LED 날개. 발광면 가운데는 앞 1.05m, 높이 5.78m"""
    n = (12, 7, 5)[l]; C = "@#ffffff"; b.box(.36, .36, .13, (0, 0, -.12), mat="concrete", color=CONC, bevel=.008, open="-z"); base_plate(b, .28, .070, .014, .010)
    mast(b, [(.070, .022), (.070, 1.12), (.045, 1.18), (.0445, 5.90), (.040, 5.915), (0, 5.92)], n, mat="paint", color=C, caps="none"); hatch(b, .070, .62, .085, .24)
    P = [(.045, .055), (.050, -.05), (.060, -.62), (.088, -.76), (.088, -1.30), (.066, -1.335), (-.066, -1.335), (-.088, -1.30), (-.088, -.76), (-.060, -.62), (-.050, -.05), (-.045, .055)]
    if l == 2: P = [(.05, .055), (.060, -.62), (.088, -.78), (.088, -1.335), (-.088, -1.335), (-.088, -.78), (-.060, -.62), (-.05, .055)]
    b.prism(P[::-1], .045, (0, 0, 5.794), mat="paint", color=C, bevel=.006)
    if l == 0:
        b.lathe([(.056, 5.775), (.056, 5.86), (.047, 5.868)], n, mat="paint", color=C, caps="bottom"); b.box(.066, .003, .09, (0, -.072, 1.5-.55), mat="paint", color="#d8b11c")
        for i in range(5): b.box(.005, .36, .012, (-.05+.025*i, -1.03, 5.838), mat="paint", color="#5a6064", open="-z")
        for x in (-.028, .028): bolt(b, (x, -.10, 5.839), .006, .006)
    b.quad((-.072, -.79, 5.7925), (-.072, -1.315, 5.7925), (.072, -1.315, 5.7925), (.072, -.79, 5.7925), "dark", "#1c1f21")
    b.quad((-.055, -.81, 5.791), (-.055, -1.295, 5.791), (.055, -1.295, 5.791), (.055, -.81, 5.791), "lamp", "#fbf4df")


@part("lamp-garden", size="M", far=320, tags="lamp")
def _(b, l):
    """보행로 정원등 3.1m: 원반 갓, 젖빛 통"""
    n = (16, 10, 6)[l]; m2 = (24, 13, 8)[l]; C = "@#ffffff"
    b.lathe([(.115, -.05), (.115, .012), (.108, .020), (.060, .034), (.050, .060), (.0385, .075)] if l < 2 else [(.115, -.05), (.115, .02), (.0385, .06)], n, mat="paint", color=C, caps="none")
    mast(b, [(.0385, .06), (.0380, 2.72), (.052, 2.74), (.052, 2.775), (.040, 2.79)] if l < 2 else [(.0385, .06), (.040, 2.79)], n, mat="paint", color=C, caps="none"); hatch(b, .0385, .50, .046, .17) if l == 0 else None
    b.lathe([(.040, 2.79), (.098, 2.805), (.105, 2.83), (.105, 2.845)] if l < 2 else [(.04, 2.79), (.105, 2.84)], n, mat="paint", color=C, caps="none")
    b.lathe([(.092, 2.842), (.097, 2.93), (.092, 3.02)] if l < 2 else [(.095, 2.84), (.095, 3.02)], n, mat="lamp", color="#f8efd8", caps="none")
    b.lathe([(.090, 3.012), (.250, 3.020), (.262, 3.030), (.262, 3.040), (.180, 3.078), (.060, 3.098), (0, 3.10)] if l == 0 else [(.09, 3.012), (.262, 3.030), (.18, 3.078), (0, 3.10)] if l == 1 else [(.09, 3.015), (.262, 3.032), (0, 3.10)], m2, mat="paint", color=C, caps="none")
    if l == 0:
        for i in range(4): a = pi/4+i*pi/2; b.cyl(.0055, .18, (.101*cos(a), .101*sin(a), 2.838), mat="paint", color=C, n=6, caps="none")


@part("lamp-bollard", size="S", far=160, tags="lamp")
def _(b, l):
    """볼라드등 0.85m: 살 사이로 빛이 새는 원통"""
    n = (16, 10, 6)[l]; C = "@#ffffff"
    b.lathe([(.100, -.04), (.100, .008), (.094, .014), (.072, .016)] if l < 2 else [(.100, -.04), (.072, .016)], n, mat="paint", color=C, caps="none")
    b.lathe([(.070, .012), (.070, .575), (.066, .580)] if l < 2 else [(.070, .012), (.070, .58)], n, mat="paint", color=C, caps="none")
    b.lathe([(.052, .580), (.052, .735)], n, mat="lamp", color="#f8efd8" if l < 2 else "#b5ae9c", caps="none")
    for i in range((5, 3, 0)[l]): z = .590+i*(.030 if l == 0 else .055); b.lathe([(.056, z-.001), (.070, z-.003), (.070, z+.005), (.056, z+.008)], n, mat="paint", color=C, caps="none")
    b.lathe([(.066, .735), (.070, .740), (.070, .826), (.062, .845), (.030, .850), (0, .851)] if l < 2 else [(.060, .735), (.070, .74), (.070, .835), (0, .85)], n, mat="paint", color=C, caps="none")
    if l == 0:
        for i in range(3): a = i*2*pi/3+.3; b.cyl(.004, .160, (.0635*cos(a), .0635*sin(a), .577), mat="paint", color=C, n=6, caps="none"); bolt(b, (.086*cos(a), .086*sin(a), .014), .006, .005, washer=False)


@part("lamp-wall", size="S", ground="wall", far=200, tags="lamp wall")
def _(b, l):
    """벽부 보안등: 벽판, 굽은 팔, 아래를 비추는 LED 머리"""
    C = "@#ffffff"; b.box(.11, .018, .17, (0, -.009, -.02), mat="paint", color=C, bevel=.004, open="+y")
    b.tube(spline([(0, -.012, .06), (0, -.09, .075), (0, -.17, .125), (0, -.27, .150)], (4, 2, 1)[l]), .0145, n=(10, 6, 4)[l], mat="paint", color=C)
    with b.at((0, -.25, .150), (8, 0, 0)):
        b.box(.165, .30, .050, (0, -.14, -.025), mat="paint", color=C, bevel=.010); b.box(.132, .225, .003, (0, -.155, -.0272), mat="lamp", color="#fbf4df", open="+z")
        if l == 0:
            for i in range(6): b.box(.005, .20, .012, (-.05+.02*i, -.145, .024), mat="paint", color=C, open="-z")
    if l == 0:
        for z in (-.005, .135): bolt(b, (0, -.018, z), .006, .006, (90, 0, 0))
        b.box(.05, .04, .05, (0, -.020, -.095), mat="plastic", color="#9a9f9f", bevel=.004); b.tube([(0, -.02, -.095), (0, -.02, -.30)], .008, n=6, mat="plastic", color="#8f9494")


@part("lamp-flood", size="M", far=600, tags="lamp")
def _(b, l):
    """주차장 투광등 6.5m: 가로대에 LED 투광기 둘"""
    n = (12, 7, 5)[l]; C = "@#ffffff"; pad(b, .46, .46, .02); base_plate(b, .34, .072, .016, .02); mast(b, [(.0715, .034), (.044, 6.42), (0, 6.44)], n, mat="paint", color=C, caps="none"); hatch(b, .068, .75, .085, .24)
    b.box(1.10, .06, .06, (0, 0, 6.30), mat="paint", color=C, bevel=.004 if l == 0 else 0)
    for x in (-.40, .40):
        with b.at((x, -.02, 6.44), (38, 0, 0)):
            b.box(.40, .075, .30, (0, -.055, -.02), mat="paint", color="#474d51", bevel=.010); b.box(.345, .004, .245, (0, -.094, .0075), mat="lamp", color="#fbf6e8", open="+y")
            if l < 2:
                for s in (-1, 1): b.box(.006, .035, .16, (s*.212, -.05, -.06), mat="galv", color=GALV)
                b.box(.43, .035, .006, (0, -.05, -.062), mat="galv", color=GALV)
            if l == 0:
                for i in range(7): b.box(.006, .034, .26, (-.15+.05*i, -.002, 0), mat="paint", color="#3d4347", open="-y")
    if l == 0:
        for x in (-.03, .03): bolt(b, (x, -.031, 6.33), .008, .010, (90, 0, 0))


# ── 볼라드(이어서) ─────────────────────────
@part("bollard-granite", size="S", tags="bollard")
def _(b, l):
    """화강석 볼라드: 지름 250, 높이 700, 위는 둥글고 홈 한 줄"""
    n = (20, 11, 7)[l]; P = [(.125, -.04), (.125, .535), (.116, .540), (.116, .560), (.125, .565), (.125, .615), (.119, .652), (.100, .680), (.070, .695), (.035, .701), (0, .702)]
    if l == 1: P = [(.125, -.04), (.125, .54), (.117, .55), (.125, .562), (.125, .615), (.105, .675), (0, .702)]
    if l == 2: P = [(.125, -.04), (.125, .62), (.085, .690), (0, .70)]
    b.lathe(P, n, mat="granite", color="#b9b4ab", caps="none")


@part("bollard-u", size="S", tags="bollard")
def _(b, l):
    """U형 볼라드: 스테인리스 관 60.5mm, 폭 600, 높이 750"""
    k = (4, 2, 1)[l]; r = .13; P = [(-.30, 0, -.04), (-.30, 0, .72-r)]+[p for p in arc(-.30+r, .72-r, r, 180, 90, k, 0)][1:]+[p for p in arc(.30-r, .72-r, r, 90, 0, k, 0)]+[(.30, 0, -.04)]
    pipe(b, P, .03025, (10, 7, 5)[l], (0, 1, 0), mat="stainless", color="#c9cdcf", caps=False)
    for z, h in (((.40, .035), (.47, .035)) if l < 2 else ((.40, .105),)): [b.cyl(.0311 if l < 2 else .032, h, (x, 0, z), mat="retro", color="#e3b21c", n=(10, 7, 5)[l], caps="none") for x in (-.30, .30)]
    if l < 2:
        for x in (-.30, .30): b.lathe([(.062, 0), (.060, .007), (.031, .013)], (14, 8)[l], (x, 0, 0), mat="stainless", color="#b4b8ba", caps="none")



@part("bollard-fold", size="S", tags="bollard")
def _(b, l):
    """접이식 볼라드: 밑판, 귀 두 장, 노랑과 빨강 기둥, 자물쇠"""
    n = (16, 9, 5)[l]; b.box(.24, .17, .010, (0, 0, 0), mat="galv", color="#8f9597", bevel=.002); r = .038
    for s in (-1, 1): b.prism([(-.045, 0), (.045, 0), (.045, .070), (.025, .095), (-.025, .095), (-.045, .070)], .006, (s*.047-(.003), 0, .010), (90, 0, 90), mat="galv", color="#8f9597")
    b.lathe([(r, .022), (r, .848), (r-.006, .860), (0, .864)], n, mat="paint", color="#e2ae17", caps="bottom")
    for z in (.30, .52, .74): b.cyl(r+.0006, .075, (0, 0, z), mat="retro", color="#c2261f", n=n, caps="none")
    if l < 2:
        b.cyl(.009, .118, (-.059, 0, .062), (0, 90, 0), mat="galv", color="#8f9597", n=8)
        b.box(.036, .016, .030, (.066, 0, .030), mat="stainless", color="#c9b36a", bevel=.003); b.tube(arc(0, .058, .011, 0, 180, 4, 0), .0032, n=5, mat="stainless", color="#d0d4d6") if l else None
    if l == 0:
        with b.at((.066, 0, 0)): b.tube([(-.011, 0, .055), (-.011, 0, .066), (-.006, 0, .074), (.006, 0, .074), (.011, 0, .066), (.011, 0, .055)], .0030, n=6, mat="stainless", color="#d0d4d6")
        for x in (-.10, .10):
            for y in (-.062, .062): bolt(b, (x, y, .010), .007, .008)


@part("delineator", size="S", far=260, tags="bollard")
def _(b, l):
    """시선유도봉 0.72m: 고무 받침 200mm, 우레탄 봉 80mm(색은 c), 반사띠 셋"""
    n = (14, 9, 6)[l]; C = "@#ffffff"
    b.lathe([(.100, -.03), (.100, .012), (.088, .022), (.050, .032), (.046, .034)] if l < 2 else [(.100, -.03), (.100, .015), (.045, .034)], n, mat="rubber", color="#232426", caps="none")
    b.lathe([(.041, .030), (.041, .075), (.036, .085), (.036, .095), (.0405, .105), (.0385, .690), (.034, .708), (.020, .720), (0, .723)] if l == 0 else [(.041, .030), (.0385, .690), (.028, .716), (0, .723)] if l == 1 else [(.041, .03), (.0385, .70), (0, .723)], n, mat="plastic", color=C, caps="none")
    for z in (.395, .505, .615): b.cyl(.0408-.0025*z, .055, (0, 0, z), mat="retro", color="#e9e8e2", n=n, r2=.0408-.0025*(z+.055), caps="none")
    if l == 0:
        for i in range(3): a = i*2*pi/3+.5; bolt(b, (.073*cos(a), .073*sin(a), .024), .009, .010)


# ── 교통안전표지: 늘어나는 기둥 하나에 판을 골라 단다 ─────────────────────────
@part("sign-post", size="S", stretch="xy", far=300, tags="sign")
def _(b, l):
    """도금 강관 60.5mm. 높이는 size[1]. 표지판과 안내판이 같이 쓴다"""
    n = (14, 8, 5)[l]; r = .03025; R = ring_at(r, n); b.raw([(x, y, -.05) for x, y in R]+[(x, y, 0) for x, y in R], [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], "galv", GALV, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n)
    b.anchor(.5, 1); b.lathe([(r+.003, -.030), (r+.003, 0), (r*.6, .010), (0, .013)] if l == 0 else [(r, 0), (0, .012)], n, mat="plastic", color="#3c4144", caps="none")
    b.anchor(.5, 0)
    if l == 0: b.lathe([(.050, 0), (.050, .004), (.033, .012), (.031, .012)], n, mat="galv", color="#8e9497", caps="none")


@part("sign-back", size="S", ground=False, far=60, tags="sign", lods=2)
def _(b, l):
    """표지판 뒤 알루미늄 찬넬 두 줄과 기둥을 감는 띠. sign-* 판과 같은 자리에 같이 놓는다"""
    for z in (-.11, .11):
        b.box(.31, .020, .030, (0, -.0452, z-.015), mat="alu", color="#9da2a5", open="-y"); clamp(b, .03025, z, .026, .003, "#8f9598", 1)


def corners(poly, r, k):
    """모서리를 둥글린 다각형(반시계)"""
    out = []; n = len(poly)
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = poly[i-1], poly[i], poly[(i+1) % n]; u = Vector((ax-bx, ay-by)).normalized(); v = Vector((cx-bx, cy-by)).normalized()
        half = math.acos(max(-1, min(1, u.dot(v))))/2; d = r/math.tan(half); m = (u+v).normalized(); o = Vector((bx, by))+m*(r/sin(half)); p, q = Vector((bx, by))+u*d-o, Vector((bx, by))+v*d-o
        a0, a1 = math.atan2(p.y, p.x), math.atan2(q.y, q.x); da = (a1-a0+pi) % (2*pi)-pi
        out += [(o.x+r*cos(a0+da*j/k), o.y+r*sin(a0+da*j/k)) for j in range(k+1)] if k else [(bx, by)]
    return out


ROUND = lambda l, r: [(r*cos(2*pi*i/n), r*sin(2*pi*i/n)) for n in [(30, 18, 11)[l]] for i in range(n)]
HOUSE = [(-.30, -.28), (.30, -.28), (.30, .08), (0, .32), (-.30, .08)]
SQ = lambda w, h: [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]


def sign_part(id, poly, cell, box=None, r=.03):
    """기둥 앞에 단 2mm 알루미늄 판. 원점은 기둥 축, 판 높이 가운데"""
    @part(id, size="S", ground=False, far=300, tags="sign")
    def _(b, l): face(b, poly(l) if callable(poly) else corners(poly, r, (3, 2, 0)[l]), cell, -.0585, box=box, back="#aeb3b6")


m = .60/188; sign_part("sign-cross", HOUSE, "sign-cross", (-.30-2*m, -.28-2*m, .30+2*m, .32+2*m))
sign_part("sign-child", HOUSE, "sign-child", (-.30-2*m, -.28-2*m, .30+2*m, .32+2*m))
m = .78/186; sign_part("sign-bump", [(-.39, -.26), (.39, -.26), (0, -.26+.78*.866)], "sign-bump", (-.39-3*m, -.26-3*m, .39+3*m, -.26+.78*.866+4*m), r=.040)
RB = (-.30, -.30, .30, .30)
for k in ("speed30", "nopark", "noentry"): sign_part("sign-"+k, lambda l: ROUND(l, .298), "sign-"+k, RB)
sign_part("sign-stop", [(.322*cos(rad(22.5+45*i)), .322*sin(rad(22.5+45*i))) for i in range(8)], "sign-stop", (-.337, -.337, .337, .337), r=.010)
sign_part("sign-oneway", SQ(.40, .60), "sign-oneway", r=.02)
sign_part("sign-parking", SQ(.60, .60), "sign-parking")
sign_part("sign-nosmoke", lambda l: ROUND(l, .218), "sign-nosmoke", (-.22, -.22, .22, .22))


@part("chevron", size="S", far=300, tags="sign")
def _(b, l):
    """갈매기표지: 판 450 x 600, 아래끝 높이 1.2m, 기둥 50mm. 화살표는 양면 모두 +X 를 가리킨다"""
    n = (12, 8, 5)[l]; b.box(.30, .30, .17, (0, 0, -.12), mat="concrete", color=CONC, bevel=.01, open="-z"); mast(b, [(.025, .04), (.025, 1.79), (0, 1.80)], n, mat="galv", color=GALV, caps="none")
    P = corners(SQ(.45, .60), .025, (3, 2, 0)[l]); c = 1.50; A = [(-.150, .235), (.015, .235), (.165, 0), (.015, -.235), (-.150, -.235), (0, 0)]
    for s in (1, -1):
        y = -s*.034; f = lambda q, d: [(x, y-s*d, c+z) for x, z in (q if s > 0 else q[::-1])]
        b.raw(f(P, 0), [list(range(len(P)))], "retro", "#f0c414")
        b.raw(f(A, .0008), [(0, 5, 2, 1), (5, 4, 3, 2)] if s > 0 else [(5, 0, 1, 2)[::-1], (4, 5, 2, 3)[::-1]] if False else [[A[::-1].index(A[i]) for i in q][::-1] for q in ((0, 5, 2, 1), (5, 4, 3, 2))], "paint", "#17181a")
    if l < 2:
        for z in (-.18, .18): b.box(.36, .062, .028, (0, 0, c+z-.014), mat="alu", color="#9da2a5")
        k = len(P); b.raw([(x, -.034, c+z) for x, z in P]+[(x, -.031, c+z) for x, z in P], [(i, k+i, k+(i+1) % k, (i+1) % k) for i in range(k)], "alu", "#aeb3b6"); b.raw([(x, .031, c+z) for x, z in P]+[(x, .034, c+z) for x, z in P], [(i, k+i, k+(i+1) % k, (i+1) % k) for i in range(k)], "alu", "#aeb3b6")


@part("delineator-post", size="S", far=220, tags="sign")
def _(b, l):
    """시선유도표지: 반사체 지름 100, 높이 0.9m, 흰 지주 60mm"""
    n = (14, 8, 5)[l]; mast(b, [(.030, .0), (.030, .985), (.024, .998), (0, 1.0)] if l < 2 else [(.030, .0), (.030, .99), (0, 1.0)], n, mat="plastic", color="#e6e6e1", caps="none")
    for z in (.62, .68): b.cyl(.0305, .030, (0, 0, z), mat="retro", color="#20385f", n=n, caps="none") if l < 2 else None
    k = (20, 12, 8)[l]
    for s, c in ((1, "#f0c23a"), (-1, "#f4f4f0")):
        with b.at((0, 0, .90), (0, 0, 0 if s > 0 else 180)):
            b.cyl(.058, .014, (0, -.026, 0), (90, 0, 0), mat="plastic", color="#2a2d30", n=k, caps="top"); b.cyl(.050, .002, (0, -.040, 0), (90, 0, 0), mat="retro", color=c, n=k, caps="top")


# ── 안내 ─────────────────────────
@part("sign-dir", size="S", far=260, tags="sign")
def _(b, l):
    """캠퍼스 방향 표지: 남색 판 1.30 x 0.98, 기둥 둘. 줄(to-*)과 화살표(arrow)를 따로 붙인다. 줄 높이 2.08, 1.88, 1.68, 1.48"""
    n = (14, 8, 5)[l]
    for x in (-.52, .52): mast(b, [(.038, .0), (.038, 2.36), (.030, 2.372), (0, 2.375)] if l < 2 else [(.038, .0), (.038, 2.37), (0, 2.375)], n, at=(x, .045, 0), mat="paint", color="#5d646a", caps="none")
    P = corners([(-.65, 1.36), (.65, 1.36), (.65, 2.34), (-.65, 2.34)], .02, (3, 1, 0)[l]); k = len(P); V = [(x, -.012, z) for x, z in P]+[(x, .006, z) for x, z in P]
    b.raw(V, [[k+i for i in range(k)][::-1]]+[(i, k+i, k+(i+1) % k, (i+1) % k) for i in range(k)], "alu", atlas.NAVY, smooth=20); face(b, P, "navy", -.012)
    u = UV["dirhead"]; b.quad((-.62, -.0128, 2.21), (.62, -.0128, 2.21), (.62, -.0128, 2.31), (-.62, -.0128, 2.31), "sign", "#ffffff", uv=u)
    if l < 2:
        for z in (1.78, 1.98, 1.58): b.quad((-.60, -.0126, z-.002), (.60, -.0126, z-.002), (.60, -.0126, z+.002), (-.60, -.0126, z+.002), "paint", "#8d9bbd")
        for x in (-.52, .52): b.lathe([(.075, 0), (.075, .006), (.045, .020), (.038, .022)], n, (x, .045, 0), mat="paint", color="#5d646a", caps="none")
        for z in (1.50, 2.20): b.box(1.20, .022, .040, (0, .017, z), mat="alu", color="#9da2a5", open="-y")
    if l == 0:
        for x in (-.52, .52):
            for z in (1.52, 2.22): clamp_at = b.lathe([(.0405, z-.015), (.0405, z+.015)], 14, (x, .045, 0), mat="galv", color="#8f9598", caps="none")


def glyph(id, cell, w, h, tags="glyph", far=120):
    """판에 붙이는 한 칸(글자, 숫자, 화살표). 원점은 칸 가운데, 판 앞면"""
    @part(id, size="XS", ground=False, cast=False, far=far, tags=tags, lods=1)
    def _(b, l): b.quad((-w/2, -.0010, -h/2), (w/2, -.0010, -h/2), (w/2, -.0010, h/2), (-w/2, -.0010, h/2), "sign", "#ffffff", uv=UV[cell])


for key, _, _ in atlas.PLACES: glyph("to-"+key, "to-"+key, .98, .1455)
glyph("arrow", "arrow", .15, .15)
for ch in "0123456789-": glyph("num-"+ch, "num-"+ch, .080, .120)
glyph("num-dong", "num-dong", .20, .06875)


@part("sign-dong", size="S", far=260, tags="sign")
def _(b, l):
    """동 번호 안내 기둥: 남색 알루미늄 판 0.46 x 1.55, 스테인리스 옆면과 받침. 숫자(num-*)는 높이 1.26, 「동」(num-dong)은 1.10"""
    b.box(.58, .24, .14, (0, 0, -.10), mat="granite", color="#a9a49a", bevel=.008, open="-z"); b.box(.46, .085, 1.52, (0, 0, .04), mat="alu", color=atlas.NAVY, bevel=.004)
    if l < 2:
        for s in (-1, 1): b.box(.016, .094, 1.535, (s*.236, 0, .04), mat="stainless", color="#bfc3c5", bevel=.002 if l == 0 else 0)
        b.box(.488, .094, .012, (0, 0, 1.563), mat="stainless", color="#bfc3c5"); b.box(.488, .100, .05, (0, 0, .035), mat="stainless", color="#a9adaf", bevel=.002 if l == 0 else 0)
    face(b, [(-.226, .09), (.226, .09), (.226, 1.555), (-.226, 1.555)], "navy", -.0431)
    b.quad((-.20, -.0434, 1.420), (.20, -.0434, 1.420), (.20, -.0434, 1.4635), (-.20, -.0434, 1.4635), "sign", "#ffffff", uv=UV["dirhead"])
    if l == 0:
        b.box(.40, .0012, .0030, (0, -.0434, 1.02), mat="paint", color="#c3cde2")
        for z in (.13, 1.50): [bolt(b, (s*.205, -.0425, z), .005, .003, (90, 0, 0), mat="stainless", color="#b9bdbf", washer=False) for s in (-1, 1)]


@part("sign-bus", size="M", far=320, tags="sign")
def _(b, l):
    """버스 정류장 표지: 기둥 76mm 2.9m, 위 사각 표지 양면, 아래 노선 안내판"""
    n = (12, 7, 5)[l]; C = "#7d858a"; b.box(.32, .32, .14, (0, 0, -.12), mat="concrete", color=CONC, bevel=.008, open="-z"); mast(b, [(.038, .02), (.038, 2.92), (.030, 2.935), (0, 2.94)] if l < 2 else [(.038, .02), (.038, 2.93), (0, 2.94)], n, mat="paint", color=C, caps="none")
    if l < 2: b.lathe([(.085, .020), (.085, .026), (.048, .044), (.038, .046)], n, mat="paint", color=C, caps="none")
    P = [(x, 2.62+z) for x, z in corners(SQ(.50, .50), .035, (3, 2, 0)[l])]
    face(b, P, "sign-bus", -.047, back="#1a5aa8" if l else "#c9cdcf")
    with b.at((0, 0, 0), (0, 0, 180)): face(b, P, "sign-bus", -.047, back="#c9cdcf" if l < 2 else None)
    W2, Z0, Z1 = .225, 1.16, 2.02; b.box(.47, .040, Z1-Z0+.03, (0, -.062, Z0-.015), mat="alu", color="#8b9296", bevel=.004 if l == 0 else 0)
    face(b, [(-W2, Z0), (W2, Z0), (W2, Z1), (-W2, Z1)], "panel-bus", -.0826)
    if l < 2:
        for z in (1.32, 1.86, 2.50, 2.74): clamp(b, .038, z, .030, .0035, "#8f9598", 1)


@part("sign-shuttle", size="M", far=320, tags="sign")
def _(b, l):
    """셔틀 정류장 표지: 각관 기둥 둘 사이 양면 판 0.64 x 1.00"""
    C = "#454c51"; b.box(.86, .26, .14, (0, 0, -.12), mat="concrete", color=CONC, bevel=.008, open="-z")
    for x in (-.355, .355): b.box(.05, .07, 2.36, (x, 0, 0), mat="paint", color=C, bevel=.004 if l == 0 else 0, open="-z")
    b.box(.76, .09, .035, (0, 0, 2.36), mat="paint", color=C, bevel=.004 if l == 0 else 0); b.box(.66, .034, 1.03, (0, 0, 1.215), mat="alu", color="#d7dadb")
    for a in (0, 180):
        with b.at((0, 0, 0), (0, 0, a)): face(b, [(-.32, 1.23), (.32, 1.23), (.32, 2.23), (-.32, 2.23)], "panel-shuttle", -.0178)
    if l < 2:
        b.box(.66, .03, .03, (0, 0, .42), mat="paint", color=C)
        for x in (-.355, .355): b.box(.11, .13, .010, (x, 0, .018), mat="paint", color=C)
    if l == 0:
        for x in (-.355, .355):
            for s in (-1, 1): bolt(b, (x, s*.050, .028), .007, .008)


# ── 전기, 안전 ─────────────────────────
@part("cabinet", size="M", far=350, tags="power")
def _(b, l):
    """가로등 분전함: 0.62 x 0.42 x 1.25, 콘크리트 기초, 물받이 지붕, 환기 살, 손잡이"""
    C = "@#ffffff"; b.box(.76, .56, .27, (0, 0, -.12), mat="concrete", color=CONC, bevel=.010, open="-z"); z = .15
    b.box(.62, .42, 1.20, (0, 0, z), mat="paint", color=C, bevel=.004 if l == 0 else 0, open="-z")
    b.prism([(-.25, 0), (.25, 0), (.25, .022), (.0, .052), (-.25, .022)], .70, (-.35, 0, z+1.20), (90, 0, 90), mat="paint", color=C)
    b.box(.55, .010, 1.08, (0, -.213, z+.055), mat="paint", color=C, bevel=.003 if l == 0 else 0, open="+y")
    b.quad((-.17, -.2188, z+.80), (.17, -.2188, z+.80), (.17, -.2188, z+.9214), (-.17, -.2188, z+.9214), "sign", "#ffffff", uv=UV["lab-cabinet"])
    if l == 2: vents(b, 1, .40, .11, 0, (0, -.2188, z+.12), mat="paint", color="@#b9b9b9")
    if l < 2:
        b.box(.030, .026, .120, (.215, -.226, z+.52), mat="stainless", color="#b9bdbf", bevel=.003 if l == 0 else 0)
        for x in (-.12, .12): vents(b, (6, 3)[l], .16, (.010, .020)[l], (.022, .044)[l], (x, -.2188, z+.12), mat="paint", color="@#6e6e6e")
    if l == 0:
        for q in (.16, .56, .96): b.cyl(.0085, .075, (-.286, -.217, z+q), mat="stainless", color="#aeb2b4", n=8)
        b.box(.012, .010, .030, (.215, -.240, z+.565), mat="dark", color="#1a1a1a"); b.box(.10, .003, .06, (0, -.2195, z+.70), mat="stainless", color="#c5c8ca")
        for s in (-1, 1): b.tube([(s*.20, .10, .15), (s*.20, .10, .13)], .03, n=8, mat="plastic", color="#3a3d40")


@part("transformer", size="M", far=450, tags="power")
def _(b, l):
    """지상 변압기(패드형): 1.45 x 1.25 x 1.40 녹색 외함, 문 두 짝, 옆 방열 핀, 기초 1.75 x 1.55"""
    C = "@#ffffff"; b.box(1.78, 1.58, .30, (0, 0, -.15), mat="concrete", color=CONC, bevel=.015, open="-z"); z = .15; bv = .010 if l == 0 else 0
    b.box(1.40, .82, 1.30, (0, .20, z), mat="paint", color=C, bevel=bv, open="-z")  # 뒤 탱크
    b.prism([(-.62, 0), (-.21, 0), (-.21, 1.36), (-.62, 1.30)], 1.46, (-.73, 0, z), (90, 0, 90), mat="paint", color=C, bevel=bv)  # 앞 칸(윗면이 앞으로 기운다)
    b.box(1.42, .86, .030, (0, .215, z+1.30), mat="paint", color=C, bevel=.006 if l == 0 else 0)
    for s in (-1, 1): b.box(.695, .012, 1.16, (s*.354, -.625, z+.05), mat="paint", color=C, bevel=.004 if l == 0 else 0, open="+y")
    b.quad((-.48, -.6325, z+.82), (-.24, -.6325, z+.82), (-.24, -.6325, z+.9925), (-.48, -.6325, z+.9925), "sign", "#ffffff", uv=UV["lab-hv"])
    if l == 2: [b.box(.075, .70, .95, (s*.735, .21, z+.16), mat="paint", color="@#a8a8a8", open=("-x" if s > 0 else "+x")+"-z") for s in (-1, 1)]  # 방열 핀 묶음
    if l < 2:
        k = (9, 5)[l]
        for s in (-1, 1):
            for i in range(k): b.box(.075, .014 if l == 0 else .022, .95, (s*.735, -.12+(.66/(k-1))*i, z+.16), mat="paint", color=C, open=("-x" if s > 0 else "+x")+"-z")
        b.box(.05, .040, .16, (.035, -.640, z+.58), mat="stainless", color="#b2b6b8", bevel=.004 if l == 0 else 0)
    if l == 0:
        for s in (-1, 1):
            for q in (.14, .60, 1.06): b.cyl(.012, .09, (s*.70, -.632, z+q), mat="stainless", color="#9da1a3", n=8)
            for q in (-.05, .45): b.tube([(s*.45, q, z+1.33), (s*.45, q+.02, z+1.375), (s*.45, q+.06, z+1.375), (s*.45, q+.08, z+1.33)], .010, n=6, mat="paint", color=C)
            vents(b, 6, .24, .013, .028, (s*.354, -.6322, z+.12), mat="paint", color="@#6a6a6a")
        b.box(.040, .020, .032, (.035, -.664, z+.60), mat="stainless", color="#c9b36a", bevel=.003); b.box(.16, .003, .10, (.36, -.6325, z+.90), mat="stainless", color="#c5c8ca")


@part("comm-box", size="S", far=300, tags="power")
def _(b, l):
    """통신함: 0.78 x 0.34 x 1.15 두 문, 옆 환기 살"""
    C = "@#ffffff"; b.box(.88, .44, .22, (0, 0, -.12), mat="concrete", color=CONC, bevel=.008, open="-z"); z = .10
    b.box(.78, .34, 1.10, (0, 0, z), mat="paint", color=C, bevel=.006 if l == 0 else 0, open="-z"); b.box(.84, .40, .035, (0, 0, z+1.10), mat="paint", color=C, bevel=.008 if l == 0 else 0)
    for s in (-1, 1): b.box(.365, .008, 1.00, (s*.187, -.172, z+.05), mat="paint", color=C, bevel=.002 if l == 0 else 0, open="+y")
    b.quad((-.30, -.1768, z+.82), (-.09, -.1768, z+.82), (-.09, -.1768, z+.895), (-.30, -.1768, z+.895), "sign", "#ffffff", uv=UV["lab-comm"])
    if l < 2:
        b.box(.022, .018, .10, (.030, -.182, z+.50), mat="stainless", color="#b2b6b8")
        for s in (-1, 1): vents(b, (7, 3)[l], .20, (.012, .030)[l], (.030, .070)[l], (s*.3908, 0, z+.80), s, "paint", "@#6e6e6e")
    if l == 0:
        for s in (-1, 1): [b.cyl(.007, .06, (s*.365, -.176, z+q), mat="stainless", color="#aeb2b4", n=6) for q in (.18, .86)]


@part("cctv-pole", size="M", far=500, tags="safety")
def _(b, l):
    """CCTV 기둥 5m: 함체 0.42 x 0.26 x 0.62, 팔 끝 회전 돔, 고정 카메라, 안내판"""
    n = (12, 7, 5)[l]; C = "@#ffffff"; pad(b, .50, .50, .02); base_plate(b, .36, .070, .016, .02); mast(b, [(.0698, .034), (.0698, 2.20), (.057, 2.26), (.057, 4.96), (.050, 4.985), (0, 5.0)] if l < 2 else [(.0698, .034), (.0698, 2.20), (.057, 2.26), (.057, 4.98), (0, 5.0)], n, mat="paint", color=C, caps="none"); hatch(b, .0698, .62, .085, .24)
    b.box(.42, .24, .62, (0, .19, 1.72), mat="paint", color="#d9dad4", bevel=.006 if l == 0 else 0); b.box(.46, .28, .022, (0, .19, 2.34), mat="paint", color="#d9dad4") if l < 2 else None
    if l < 2:
        for z in (1.82, 2.12): b.box(.10, .05, .04, (0, .075, z), mat="galv", color=GALV); clamp(b, .0698, z+.02, .035, .003, "#8f9598", 1)
        b.box(.36, .006, .54, (0, .312, 1.76), mat="paint", color="#d9dad4", bevel=.002 if l == 0 else 0, open="-y"); b.box(.020, .016, .07, (.14, .322, 2.0), mat="stainless", color="#aeb2b4")
    # 안내판
    face(b, [(-.155, 2.52), (.155, 2.52), (.155, 2.94), (-.155, 2.94)], "lab-cctv", -.076, back="#aeb3b6")
    # 팔과 돔 카메라
    b.tube([(0, -.04, 4.74), (0, -.86, 4.80)], .024, n=(8, 5, 4)[l], mat="paint", color=C)
    b.lathe([(.0, .0), (.035, -.0), (.078, -.028), (.082, -.115), (.074, -.125)][::-1] if l < 2 else [(.074, -.125), (.080, -.06), (0, 0)], n, (0, -.80, 4.76), mat="plastic", color="#eceeed", caps="none")
    b.lathe([(0, -.200), (.045, -.186), (.068, -.155), (.073, -.124)] if l < 2 else [(0, -.2), (.073, -.124)], n, (0, -.80, 4.76), mat="glass", color="#101214", caps="none")
    # 고정 카메라
    with b.at((.0, -.085, 4.42), (0, 0, 52)):
        b.box(.035, .10, .035, (0, -.03, -.01), mat="galv", color=GALV) if l < 2 else None
        with b.at((0, -.10, .02), (12, 0, 0)):
            b.box(.082, .23, .078, (0, -.10, 0), mat="plastic", color="#eceeed", bevel=.010 if l == 0 else 0); b.box(.096, .27, .006, (0, -.12, .082), mat="plastic", color="#eceeed") if l < 2 else None; b.cyl(.028, .004, (0, -.215, .039), (90, 0, 0), mat="glass", color="#0c0d0f", n=(12, 8, 5)[l], caps="top")
    if l == 0:
        for z in (2.60, 2.86): clamp(b, .057, z, .020, .002, "#8f9598", 1)
        b.tube([(.05, .045, 1.72), (.05, .052, 1.45), (.05, .049, 1.30)], .014, n=6, mat="plastic", color="#6f7577"); b.lathe([(.0605, 4.70), (.0605, 4.80)], 14, mat="paint", color=C, caps="none")


@part("sos-pole", size="M", far=400, tags="safety")
def _(b, l):
    """비상벨 기둥 2.6m: 노란 앞판, 누름 단추, 스피커, 꼭대기 파란 경광등"""
    G = "#3f464b"; b.box(.50, .42, .14, (0, 0, -.12), mat="concrete", color=CONC, bevel=.008, open="-z"); b.box(.32, .20, 2.30, (0, 0, .02), mat="paint", color=G, bevel=.012 if l == 0 else 0)
    b.box(.278, .008, 2.16, (0, -.1035, .08), mat="paint", color="#f0b400", bevel=.002 if l == 0 else 0, open="+y")
    face(b, [(-.115, 1.24), (.115, 1.24), (.115, 2.198), (-.115, 2.198)], "lab-sos", -.1086)
    b.box(.20, .022, .30, (0, -.112, .90), mat="stainless", color="#b9bdbf", bevel=.004 if l == 0 else 0, open="+y"); k = (18, 10, 6)[l]
    b.cyl(.036, .012, (0, -.123, 1.02), (90, 0, 0), mat="plastic", color="#d9a21a", n=k, caps="top") if l < 2 else None; b.cyl(.026, .024, (0, -.123, 1.02), (90, 0, 0), mat="plastic", color="#c81a1a", n=k, caps="top")
    n = (16, 9, 6)[l]; b.lathe([(.075, 2.32), (.075, 2.36), (.060, 2.365)] if l < 2 else [(.075, 2.32), (.062, 2.365)], n, mat="paint", color=G, caps="none"); b.lathe([(.058, 2.362), (.060, 2.44), (.050, 2.505), (.026, 2.530), (0, 2.536)] if l < 2 else [(.058, 2.362), (.056, 2.48), (0, 2.536)], n, mat="lamp", color="#2f6fd8", caps="none")
    if l < 2:
        vents(b, (6, 3)[l], .10, (.006, .012)[l], (.013, .026)[l], (0, -.1236, 1.105))
    if l == 0:
        b.cyl(.014, .003, (0, -.123, .945), (90, 0, 0), mat="glass", color="#0c0d0f", n=12, caps="top"); b.box(.10, .012, .012, (0, -.135, 1.19), mat="stainless", color="#b9bdbf")
        for x in (-.085, .085): [bolt(b, (x, -.123, z), .0045, .003, (90, 0, 0), mat="stainless", color="#c9cdcf", washer=False) for z in (.92, 1.18)]
        b.box(.20, .004, .50, (0, .101, .35), mat="paint", color=G, bevel=.002)


@part("hydrant", size="M", far=260, tags="safety")
def _(b, l):
    """지상식 소화전 0.80m: 몸통 150mm, 옆 방수구 둘(65mm), 위 개폐 나사, 플랜지"""
    n = (14, 9, 6)[l]; R_ = "#bf1d1b"
    if l == 0: b.lathe([(.200, -.03), (.200, .010), (.120, .014)], 16, mat="concrete", color=CONC, caps="none")
    P = [(.128, .0), (.128, .024), (.082, .028), (.076, .045), (.076, .180), (.112, .184), (.112, .226), (.076, .230), (.074, .520), (.084, .545), (.084, .600), (.104, .606), (.104, .632), (.088, .645), (.076, .695), (.048, .728), (.030, .736), (.030, .752), (0, .752)]
    if l == 1: P = [(.128, 0), (.128, .025), (.076, .035), (.076, .182), (.112, .184), (.112, .226), (.075, .230), (.075, .540), (.104, .606), (.104, .632), (.080, .69), (.030, .735), (0, .752)]
    if l == 2: P = [(.115, 0), (.076, .04), (.076, .53), (.100, .60), (.100, .635), (.030, .74), (0, .752)]
    b.lathe(P, n, mat="paint", color=R_, caps="none"); b.cyl(.017, .045, (0, 0, .752), mat="paint", color=R_, n=5, r2=.013, caps="top")
    m2 = (12, 7, 5)[l]
    for s in (-1, 1):
        with b.at((0, 0, .455), (0, s*90, 0)):
            b.lathe([(.047, .055), (.047, .118), (.056, .120), (.056, .138)] if l == 0 else [(.047, .055), (.052, .136)], m2, mat="paint", color=R_, caps="none")
            b.lathe([(.053, .138), (.054, .168), (.045, .180), (0, .181)] if l < 2 else [(.052, .136), (.048, .178), (0, .18)], m2, mat="alu", color="#c6c9ca", caps="none")
            if l == 0:
                for i in range(3): a = i*2*pi/3; b.box(.012, .014, .024, (.056*cos(a), .056*sin(a), .141), (0, 0, 120*i), mat="alu", color="#c6c9ca", open="-z")
    if l == 0:
        for i in range(6):
            a = 2*pi*(i+.5)/6; bolt(b, (.100*cos(a), .100*sin(a), .226), .0085, .010, mat="galv", color="#9a9ea0", washer=False); bolt(b, (.108*cos(a), .108*sin(a), .024), .0085, .010, mat="galv", color="#9a9ea0", washer=False) if i % 2 else None
        for s in (-1, 1): b.tube(spline([(s*.10, -.052, .455), (s*.090, -.074, .385), (s*.058, -.074, .42)], 4), .0034, n=4, mat="galv", color="#a5a9ab")
    if l < 2: b.lathe([(.0775, .300), (.0775, .345)], n, mat="retro", color="#e9e8e2", caps="none")


@part("ext-box", size="M", far=200, tags="safety")
def _(b, l):
    """옥외 소화기함: 다리 위 빨간 함, 유리창 안 소화기"""
    C = "#bb1c1f"; z = .42
    for x in (-.15, .15): b.box(.035, .16, z+.06, (x, 0, -.06), mat="paint", color=C, open="-z+z"); b.box(.05, .22, .012, (x, 0, 0), mat="paint", color=C) if l < 2 else None
    b.box(.40, .26, .72, (0, 0, z), mat="paint", color=C, bevel=.006 if l == 0 else 0); b.prism([(-.16, 0), (.15, 0), (.15, .012), (-.16, .040)], .44, (-.22, 0, z+.72), (90, 0, 90), mat="paint", color=C)
    b.quad((-.165, -.1312, z+.575), (.165, -.1312, z+.575), (.165, -.1312, z+.7012), (-.165, -.1312, z+.7012), "sign", "#ffffff", uv=UV["lab-ext"])
    b.box(.27, .004, .47, (0, -.1305, z+.06), mat="glass", color="#5a6063", open="+y")
    if l < 2:
        # 유리 앞에 비치는 소화기 윤곽(유리 면 위 0.6mm)
        S = [(-.058, 0), (.058, 0), (.060, .24), (.040, .285), (.016, .300), (.016, .325), (-.016, .325), (-.016, .300), (-.040, .285), (-.060, .24)]; b.raw([(x, -.1351, z+.085+q) for x, q in S], [list(range(len(S)))], "glass", "#ff3a30")
        b.box(.006, .008, .47, (.139, -.134, z+.06), mat="stainless", color="#b9bdbf"); b.box(.014, .022, .07, (.168, -.140, z+.28), mat="stainless", color="#b9bdbf", bevel=.002 if l == 0 else 0)
    if l == 0:
        for s in (-1, 1): b.box(.006, .006, .47, (s*.136, -.133, z+.06), mat="paint", color=C); b.cyl(.006, .06, (-.196, -.134, z+.30+s*.22), mat="stainless", color="#aeb2b4", n=6)
        b.box(.278, .006, .006, (0, -.133, z+.055), mat="paint", color=C); b.box(.278, .006, .006, (0, -.133, z+.53), mat="paint", color=C)


@part("ev-charger", size="M", far=350, tags="power")
def _(b, l):
    """전기차 급속 충전기: 0.70 x 0.46 x 1.90, 화면, 커넥터 둘과 처진 케이블"""
    b.box(.92, .66, .24, (0, 0, -.12), mat="concrete", color=CONC, bevel=.010, open="-z"); z = .12; bv = .018 if l == 0 else 0
    b.box(.70, .44, 1.82, (0, 0, z), mat="paint", color="#e6e8e7", bevel=bv); b.box(.60, .010, 1.70, (0, -.222, z+.06), mat="paint", color="#2c3338", bevel=.003 if l == 0 else 0, open="+y")
    face(b, [(-.15, z+1.02), (.15, z+1.02), (.15, z+1.245), (-.15, z+1.245)], "lab-screen", -.2285); face(b, [(-.245, z+1.36), (.245, z+1.36), (.245, z+1.7275), (-.245, z+1.7275)], "lab-ev", -.2282)
    b.box(.704, .444, .045, (0, 0, z+1.295), mat="paint", color="#1f8a5c", open="-z+z") if l < 2 else None
    for s in (-1, 1):
        if l < 2: b.box(.085, .070, .16, (s*.20, -.250, z+.90), mat="plastic", color="#1c1f21", bevel=.010 if l == 0 else 0)
        with b.at((s*.20, -.290, z+1.00), (-22, 0, 0)): b.box(.055, .075, .13, (0, -.02, -.07), mat="plastic", color="#23272a" if s < 0 else "#2a2f33", bevel=.010 if l == 0 else 0)
        P = [(s*.20, -.31, z+.93), (s*.215, -.36, z+.70), (s*.26, -.36, z+.36), (s*.33, -.30, z+.24), (s*.375, -.15, z+.44), (s*.355, -.05, z+.78)]; b.tube(spline(P, (4, 2, 1)[l]), .0155, n=(6, 4, 3)[l], mat="rubber", color="#17181a", caps=False)
    if l == 0:
        b.cyl(.024, .012, (.222, -.226, z+1.17), (90, 0, 0), mat="plastic", color="#c81a1a", n=14, caps="top"); b.box(.07, .004, .09, (-.222, -.228, z+1.10), mat="plastic", color="#3f7fc0")
        vents(b, 9, .34, .010, .024, (0, -.2278, z+.14), color="#0e1011")
        for s in (-1, 1): vents(b, 7, .26, .011, .03, (s*.3508, .02, z+.20), s, color="#50565a")


@part("mirror", size="M", far=350, tags="safety")
def _(b, l):
    """도로 반사경: 거울 지름 800(볼록), 주황 테와 차양, 기둥 76mm 높이 3.3m"""
    n = (12, 7, 5)[l]; O = "#e2641a"; b.box(.34, .34, .14, (0, 0, -.12), mat="concrete", color=CONC, bevel=.008, open="-z"); mast(b, [(.038, .02), (.038, 3.27), (.030, 3.285), (0, 3.29)] if l < 2 else [(.038, .02), (.038, 3.28), (0, 3.29)], n, mat="paint", color=O, caps="none")
    if l < 2: b.lathe([(.080, .020), (.080, .026), (.046, .044), (.038, .046)], n, mat="paint", color=O, caps="none")
    k = (26, 15, 10)[l]; R_ = 1.9
    with b.at((0, -.135, 2.80), (84, 0, 0)):  # 앞(-Y)으로, 6도 숙인다
        sag = lambda r: math.sqrt(R_*R_-r*r)-math.sqrt(R_*R_-.4*.4)
        b.lathe([(r, sag(r)+.012) for r in ((.400, .29, .15, 0) if l == 0 else (.400, .20, 0) if l == 1 else (.400, 0))], k, mat="chrome", color="#dfe6ea", caps="none", smooth=60)
        b.lathe([(.36, -.050), (.420, -.036), (.430, .012), (.418, .024), (.400, .014)] if l == 0 else [(.37, -.045), (.430, -.018), (.430, .014), (.400, .014)] if l == 1 else [(.40, -.03), (.430, -.01), (.425, .018), (.400, .013)], k, mat="paint", color=O, caps="bottom")
        # 차양: 위쪽 절반
        h = (14, 8, 5)[l]; V = []; F = []
        for i in range(h+1):
            a = rad(12+156*i/h); d = .13*sin(rad(180*i/h))**.7+.02
            for r, q in ((.432, .0), (.436, d)): V.append((r*cos(a), r*sin(a), q))
        for i in range(h): F += [(i*2, i*2+2, i*2+3, i*2+1), (i*2+1, i*2+3, i*2+2, i*2)]
        b.raw(V, F, "paint", O, smooth=60)
        if l < 2: b.box(.09, .16, .055, (0, 0, -.095), mat="galv", color=GALV)
    if l < 2:
        for z in (2.72, 2.88): clamp(b, .038, z, .030, .0035, "#8f9598", 1)


# ── 공사, 임시 ─────────────────────────
@part("cone", size="S", far=180, tags="temp")
def _(b, l):
    """라바콘 700mm: 검은 고무 받침, 흰 반사띠 둘"""
    n = (18, 10, 7)[l]; w = .185; c = .045; P = [(-w+c, -w), (w-c, -w), (w, -w+c), (w, w-c), (w-c, w), (-w+c, w), (-w, w-c), (-w, -w+c)]; b.prism(P, .055, (0, 0, -.02), mat="rubber", color="#202123", bevel=.006 if l == 0 else 0)
    r = lambda z: .132+(z-.035)*(.029-.132)/.655; O = "#e8541c"
    b.lathe([(.150, .035), (.146, .042), (r(.055), .055), (r(.68), .68), (.026, .690)] if l < 2 else [(.140, .035), (.027, .69)], n, mat="plastic", color=O, caps="top")
    for z0, z1 in ((.285, .410), (.480, .560)): b.lathe([(r(z0)+(.0008, .0008, .0018)[l], z0), (r(z1)+(.0008, .0008, .0018)[l], z1)], n, mat="retro", color="#eeeeea", caps="none")
    if l == 0: b.lathe([(.017, .6903), (.0, .6905)], 12, mat="dark", color="#141414", caps="none")


@part("drum", size="S", far=220, tags="temp")
def _(b, l):
    """PE 드럼 0.95m: 주황 몸통에 흰 반사띠, 검은 고무 받침"""
    n = (18, 10, 7)[l]; O = "#e5561d"; b.lathe([(.31, -.03), (.31, .045), (.285, .060), (.255, .062)] if l < 2 else [(.31, -.03), (.30, .055), (.25, .06)], n, mat="rubber", color="#202123", caps="none")
    b.lathe([(.250, .060), (.250, .252), (.237, .272), (.246, .292), (.244, .482), (.231, .503), (.240, .523), (.236, .722), (.225, .742), (.230, .760), (.224, .880), (.190, .905), (.060, .910)] if l == 0 else [(.250, .060), (.248, .27), (.244, .48), (.236, .72), (.224, .88), (.190, .905), (.06, .91)] if l == 1 else [(.250, .06), (.224, .88), (.06, .91)], n, mat="plastic", color=O, caps="top")
    for z0, z1, r0, r1 in ((.315, .465, .2470, .2456), (.545, .705, .2412, .2376), (.775, .865, .2306, .2256)):
        if l == 2: r0, r1 = [.250-.026*(z-.06)/.82+.0018 for z in (z0, z1)]
        b.lathe([(r0, z0), (r1, z1)], n, mat="retro", color="#eeeeea", caps="none")
    b.tube([(-.09, 0, .905), (-.075, 0, .945), (.075, 0, .945), (.09, 0, .905)], .012, n=(8, 5, 3)[l], mat="plastic", color=O)


@part("barrier-water", size="M", far=260, tags="temp")
def _(b, l):
    """물통 방호벽 1.50 x 0.45 x 0.80(PE). 색은 c"""
    C = "@#ffffff"; L2 = .75; P = [(-.225, 0), (.225, 0), (.225, .16), (.150, .30), (.085, .74), (.075, .80), (-.075, .80), (-.085, .74), (-.150, .30), (-.225, .16)]
    b.prism(P, 1.46, (-.73, 0, 0), (90, 0, 90), mat="plastic", color=C, bevel=.016 if l == 0 else 0)
    if l == 2: [b.raw([(-.60, s*.1185, .53), (.60, s*.1185, .53), (.60, s*.100, .652), (-.60, s*.100, .652)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], "retro", "#eeeeea") for s in (-1, 1)]
    if l < 2:
        for s in (-1, 1):  # 옆면 오목판 자리에 그늘진 띠와 반사지
            f = lambda x, t: (x, s*(.150-.065*t+.0012), .30+.44*t); q = lambda x0, x1, t0, t1, m, c: b.raw([f(x0, t0), f(x1, t0), f(x1, t1), f(x0, t1)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], m, c)
            q(-.60, .60, .52, .80, "retro", "#eeeeea")
            for x in (-.34, .34): b.box(.20, .012, .085, (x, s*.2225, .015), mat="dark", color="#1a1b1c", open="-z")
            if l == 0:
                for x in (-.62, -.21, .21, .62): q(x-.012, x+.012, .04, .48, "plastic", "@#c9c9c9")
        b.lathe([(.060, .80), (.058, .822), (.044, .828), (0, .828)], (16, 9)[l], (-.42, 0, 0), mat="plastic", color="@#d8d8d8", caps="none")
        for s, z in ((-1, .12), (-1, .50), (1, .31), (1, .66)): b.cyl(.052 if z < .4 else .036, .055, (s*.755, 0, z), mat="plastic", color=C, n=(14, 8)[l])


@part("barricade-a", size="S", far=260, tags="temp")
def _(b, l):
    """A형 바리케이드 1.7m: 노랑과 검정 강관, 양 끝 A 다리(정문 앞 사진과 같은 꼴)"""
    n = (8, 5, 3)[l]; Y_, K_ = "#e4ad14", "#1b1c1e"
    def rod(p, q, r, k, first=0):
        p, q = Vector(p), Vector(q)
        for i in range(k): b.tube([p.lerp(q, i/k), p.lerp(q, (i+1)/k)], r, n=n, mat="paint", color=(Y_, K_)[(i+first) % 2], caps=i in (0, k-1) and l < 2)
    rod((-.85, 0, 1.0), (.85, 0, 1.0), .024, 9, 1)
    for x in (-.68, .68):
        for s in (-1, 1): rod((x, s*.36, 0), (x, s*.022, 1.0), .021, 5)
        b.tube([(x, -.255, .30), (x, .255, .30)], .016, n=n, mat="paint", color=Y_)
        if l == 0:
            for s in (-1, 1): b.cyl(.030, .012, (x, s*.36, 0), mat="rubber", color="#202123", n=8)


@part("work-sign", size="S", far=260, tags="temp")
def _(b, l):
    """공사 안내판: 접이식 받침에 세운 0.60 x 0.825 판"""
    with b.at((0, -.16, .16), (-12, 0, 0)):
        face(b, corners([(-.30, 0), (.30, 0), (.30, .825), (-.30, .825)], .02, (3, 1, 0)[l]), "work", -.014, back="#a9aeb1")
        for x in (-.285, .285): b.box(.026, .024, 1.02, (x, 0, -.165), mat="paint", color="#d8a51a", open="-z")
        if l < 2: b.box(.57, .020, .022, (0, 0, -.05), mat="paint", color="#d8a51a"); b.box(.57, .020, .022, (0, 0, .82), mat="paint", color="#d8a51a")
    for x in (-.25, .25): b.tube([(x, .20, 0), (x, -.02+.03, .93)], .012, n=(8, 5, 4)[l], mat="paint", color="#d8a51a")
    if l < 2: b.tube([(-.25, .195, .05), (.25, .195, .05)], .010, n=(6, 4)[l], mat="paint", color="#d8a51a")


@part("fence-panel", size="S", stretch="x", far=300, tags="temp")
def _(b, l):
    """안전 펜스 한 칸: 관 틀과 철망, 콘크리트 발. 길이는 size[0]"""
    n = (10, 6, 4)[l]; H = 1.70; C = "@#ffffff"; A = lambda k: [(0, 0, .5)]*k+[(1, 0, .5)]*k
    for z, r in ((.14, .017), (H-.017, .017))+(((.92, .012),) if l < 2 else ()):
        R = ring_at(r, n); b.raw([(0, x, z+y) for x, y in R]*2, [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], "paint", C, anchors=A(n))
    for s in (0, 1):
        b.anchor(s, 0); k = 1 if s == 0 else -1; b.cyl(.0205, H, (k*.045, 0, 0), mat="paint", color=C, n=n); b.box(.20, .56, .13, (k*.045, 0, 0), mat="concrete", color=CONC, bevel=.018 if l == 0 else 0)
        if l == 0: b.box(.10, .012, .035, (0, 0, 1.25), mat="galv", color=GALV); b.box(.10, .012, .035, (0, 0, .45), mat="galv", color=GALV)
    b.raw([(.045, 0, .14), (-.045, 0, .14), (-.045, 0, H-.017), (.045, 0, H-.017)], [(0, 1, 2, 3), (3, 2, 1, 0)], "mesh", C, anchors=[(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)])


@part("sandbag", size="XS", far=120, tags="temp")
def _(b, l):
    """모래주머니 0.44 x 0.28 x 0.13, 한쪽을 묶었다"""
    n, k = ((16, 7), (10, 4), (6, 2))[l]; V = []; F = []; sg = lambda v, p: math.copysign(abs(v)**p, v)
    for j in range(k+1):
        t = -pi/2+pi*j/k
        for i in range(n):
            a = 2*pi*i/n; x = .215*sg(cos(t), .55)*sg(cos(a), .55); y = .135*sg(cos(t), .55)*sg(sin(a), .60); z = .064+.064*sg(sin(t), .70)-(.018*(x/.215)**2 if t > 0 else 0)+(.006*sin(7*a+j) if l == 0 and 0 < j < k else 0); V.append((x, y, z))
    for j in range(k):
        for i in range(n): F.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    b.raw(V, F, "fabric", "@#ffffff", smooth=70)
    if l < 2: b.lathe([(.016, 0), (.012, .020), (.034, .060), (.030, .066)], (9, 5)[l], (.205, 0, .055), (0, 80, 0), mat="fabric", color="@#e6e6e6", caps="top")


@part("grit-box", size="M", far=350, tags="safety")
def _(b, l):
    """제설함(염화칼슘 보관함): 1.15 x 0.78 x 0.95 강화 플라스틱, 기운 뚜껑"""
    C = "@#ffffff"; bv = .018 if l == 0 else 0
    lo, hi = (.50, .31), (.56, .37); V = [(sx*w[0], sy*w[1], z) for w, z in ((lo, .08), (hi, .68)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    import bmesh as _bm; m3 = _bm.new(); q = [m3.verts.new(v) for v in V]; [m3.faces.new([q[i] for i in f]) for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7))]
    if bv: _bm.ops.bevel(m3, geom=m3.edges[:], offset=bv, segments=2, affect="EDGES", profile=.5)
    b.bm(m3, "plastic", C)
    b.prism([(-.405, .665), (.400, .665), (.400, .920), (.360, .945), (-.360, .770), (-.405, .735)], 1.18, (-.59, 0, 0), (90, 0, 90), mat="plastic", color="@#dedede", bevel=.012 if l == 0 else 0)
    for x in (-.36, .36): b.box(.12, .52, .08, (x, 0, 0), mat="plastic", color="#2a2d2f", open="+z")
    y = lambda z: -(.31+.06*(z-.08)/.60)-.0022
    b.raw([(-.27, y(.28), .28), (.27, y(.28), .28), (.27, y(.505), .505), (-.27, y(.505), .505)], [(0, 1, 2, 3)], "sign", "#ffffff", uv=[[(UV["lab-grit"][0], UV["lab-grit"][1]), (UV["lab-grit"][2], UV["lab-grit"][1]), (UV["lab-grit"][2], UV["lab-grit"][3]), (UV["lab-grit"][0], UV["lab-grit"][3])]])
    if l < 2:
        b.box(.15, .035, .028, (0, -.412, .690), mat="plastic", color="#2a2d2f", bevel=.006 if l == 0 else 0)
        for x in (-.44, .44): b.box(.045, .020, .09, (x, -.400, .640), mat="stainless", color="#b2b6b8")
    if l == 0:
        for x in (-.42, -.34, .34, .42): b.box(.020, .012, .42, (x, y(.38)+.006, .15), (-5.7, 0, 0), mat="plastic", color=C, bevel=.004)
        for x in (-.40, .40): b.cyl(.012, .10, (x-.05, .405, .70), (0, 90, 0), mat="stainless", color="#aeb2b4", n=8)


# ── 게시대 ─────────────────────────
@part("banner-frame", size="M", stretch="x", far=450, tags="banner")
def _(b, l):
    """현수막 게시대: 기둥 114mm 둘, 가로대, 빈 천 세 폭(문구 없음). 길이는 size[0], 높이 4.3m"""
    n = (12, 7, 5)[l]; C = "@#ffffff"
    for s in (0, 1):
        b.anchor(s, 0); k = 1 if s == 0 else -1
        with b.at((k*.08, 0, 0)):
            b.box(.52, .52, .16, (0, 0, -.13), mat="concrete", color=CONC, bevel=.010, open="-z"); base_plate(b, .32, .057, .014, .03, color=C)
            mast(b, [(.057, .04), (.057, 4.27), (.045, 4.295), (0, 4.30)] if l < 2 else [(.057, .04), (.057, 4.28), (0, 4.30)], n, mat="paint", color=C, caps="none")
    A = lambda k: [(0, 0, .5)]*k+[(1, 0, .5)]*k; m2 = (10, 6, 4)[l]; R = ring_at(.024, m2)
    for z in (1.22, 2.20, 3.18, 4.16): b.raw([(0, x, z+y) for x, y in R]*2, [(i, (i+1) % m2, m2+(i+1) % m2, m2+i) for i in range(m2)], "paint", C, anchors=A(m2))
    # 천: 가로대 사이에 끈으로 맨다. 색 띠만 있고 글은 없다
    for z0, base, band in ((3.27, "#e9e6dd", "#3b3f8f"), (2.29, "#f2d24a", "#2f7a54"), (1.31, "#dfe8f2", "#8a2f3c")):
        h = .80; k = (6, 3, 1)[l]
        def strip(za, zb, c, y0):
            V = []; Q = []; F = []
            for i in range(k+1):
                t = i/k; w = (sin(t*pi*3)*.022+sin(t*pi*7)*.008)*(l < 2)
                for z in (za, zb): V.append((.22*(1-t)-.22*t, y0+w*(1 if z < z0+h/2 else .6), z)); Q.append((t, 0, .5))
            for i in range(k): F.append((i*2, i*2+2, i*2+3, i*2+1))
            b.raw(V, F, "fabric", c, anchors=Q, smooth=60); return V, Q, F
        strip(z0, z0+h, base, -.030); strip(z0+.02, z0+.13, band, -.0325); strip(z0+h-.10, z0+h-.03, band, -.0325)
        V, Q, F = strip(z0, z0+h, base, -.030); b.fc[-k:] = [np.array(srgb(base))*.92]*k
        for i in range(len(b.f)-k, len(b.f)): b.f[i] = b.f[i][::-1]
        if l == 0:
            for s in (0, 1):
                b.anchor(s, 0); q = 1 if s == 0 else -1
                for z in (z0+.03, z0+h-.03): b.tube([(q*.10, -.02, z+(.05 if z > z0+.4 else -.05)), (q*.222, -.030, z)], .0028, n=4, mat="fabric", color="#e8e8e2")


@part("flag", size="M", ground=False, far=420, tags="banner")
def _(b, l):
    """가로등 깃발: 위아래 팔 0.68m, 천 0.58 x 1.75(색은 c, 문구 없음). 원점은 등 기둥 축, 천 가운데 높이. 앞(-Y)이 차도, 깃발은 +X 로 뻗는다"""
    n = (10, 6, 4)[l]; G = "#5d646a"
    for z in (.90, -.90):
        b.tube([(.05, 0, z), (.74, 0, z)], .0125, n=n, mat="paint", color=G)
        if l < 2: b.box(.05, .05, .09, (.075, 0, z-.045), mat="paint", color=G, bevel=.004 if l == 0 else 0); clamp(b, .070, z, .05, .004, "#8f9598", 1)
        if l == 0: b.cyl(.017, .012, (.735, 0, z), (0, 90, 0), mat="paint", color=G, n=10)
    w, h = (5, 7) if l == 0 else (3, 4) if l == 1 else (1, 2); V = []; F = []
    for j in range(h+1):
        for i in range(w+1):
            u, v = i/w, j/h; bulge = sin(pi*v); V.append((.13+.58*u-.012*bulge*(u-.5), (.050*sin(u*5.2+v*3.1)*bulge+.018*sin(u*9+v*8)*bulge)*(1 if l < 2 else .7), -.885+1.77*v))
    for j in range(h):
        for i in range(w): a = j*(w+1)+i; F.append((a, a+1, a+w+2, a+w+1))
    b.raw(V, F, "fabric", "@#ffffff", smooth=70); b.raw([(x, y+.0015, z) for x, y, z in V], [f[::-1] for f in F], "fabric", "@#f2f2f2", smooth=70)
    # 아래위 옅은 띠(글 대신)
    if l < 2:
        for j0 in (1, h-1):
            for s in (-1, 1):
                q = [j0*(w+1)+i for i in range(w+1)]; dz = .035; P = [(V[i][0], V[i][1]+(-.0015 if s < 0 else .003), V[i][2]-dz) for i in q]+[(V[i][0], V[i][1]+(-.0015 if s < 0 else .003), V[i][2]+dz) for i in q]
                b.raw(P, [((i, i+1, w+2+i, w+1+i) if s < 0 else (w+1+i, w+2+i, i+1, i)) for i in range(w)], "fabric", "#e9e6f2", smooth=70)


# 두 묶음으로 나눈다: 어디서나 쓰는 것(street)과 설비, 공사 자재, 게시대(street-util). 파일과 그림을 작게 하려는 것이고 모양은 같다
UTIL = ("cabinet", "transformer", "comm-box", "cctv-pole", "sos-pole", "hydrant", "ext-box", "ev-charger", "mirror", "cone", "drum", "barrier-water", "barricade-a", "work-sign", "fence-panel", "sandbag", "grit-box", "banner-frame", "flag")

if __name__ == "__main__":
    ALL = kitlib.PARTS[:]; want = [a for a in sys.argv[1:] if not a.startswith("-")]
    for fam, keep, cells, w, h in (("street", lambda p: p.id not in UTIL, atlas.MAIN, 1024, 768), ("street-util", lambda p: p.id in UTIL, atlas.UTIL, 512, 512)):
        atlas.draw(os.path.join(OUT, fam+"-atlas.webp"), cells, w, h); kitlib.PARTS[:] = [p for p in ALL if keep(p)]
        if not want or any(p.id in want for p in kitlib.PARTS): build(fam, want or None, extra={"atlas": fam+"-atlas.webp"})

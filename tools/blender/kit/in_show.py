"""전시와 공연 실내 부품. 묶음 셋: in-show(진열장, 좌대, 전시 조명, 미술관 난간과 풍산마당 등), in-show-old(옛 책과 그릇, 살림), in-show-stage(공연장, 연습실, 강연장).
근거와 치수: 공개된 실내 사진을 눈으로 보고 잰 것(project/memory/gwanak-indoor-show.md). 특정 제품을 잰 값이 아니며, 유물과 작품은 종류와 크기만 맞춘 지어낸 것이다.

    /opt/blender/venv/bin/python tools/blender/kit/in_show.py [묶음 ...] [부품id ...] [--preview]

전시 부품은 여기, 공연 부품은 in_stage.py. 공통 도구는 indoor_lib.py, 그림판은 in_show_atlas.py."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib
from indoor_lib import *
import in_show_atlas
from in_show_atlas import UV, SIZE as ATLAS

N3 = lambda b, *n: n[b.lod]
G, O = "in-show", "in-show-old"
OLIVE, OLIVED, LEDGE = "@#ffffff", "@#dcdcdc", "#865636"          # 규장각 진열장: 칠은 놓을 때 준 색(#aba892), 나무 턱
DKMET, LINEN = "#3f3833", "#cfc6b2"
LACQ, IRONB = "#221c19", "#3b3a38"


def strip(b, x0, x1, y, z0, z1, a0, a1, az0=None, az1=None, mat="panel", color="#888888", ay=.5):
    """앞(-Y)을 보는 네모. 왼끝은 a0, 오른끝은 a1 자리에 붙는다(늘어나는 부품)"""
    az0 = b._anchor[1] if az0 is None else az0; az1 = az0 if az1 is None else az1
    return b.raw([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [[0, 1, 2, 3]], mat, color, anchors=[(a0, az0, ay), (a1, az0, ay), (a1, az1, ay), (a0, az1, ay)])


def plate(b, x0, x1, y0, y1, z0, z1, a0, a1, e=.0015, mat="panel", color="#888888", az=None, open=""):
    """앞면이 -Y 인 얇은 판(모서리 눕힘). x 는 a0, a1 자리에서 잰 거리"""
    prof = [(y1, z0), (y1, z1), (y0, z1), (y0, z0)] if b.lod or e <= 0 else [(y1, z0), (y1, z1), (y0+e, z1), (y0, z1-e), (y0, z0+e), (y0+e, z0)]
    z = b._anchor[1] if az is None else az; return ext(b, prof, "x", x0, x1, (a0, z, .5), (a1, z, .5), mat, color)


def hslab(b, pts, z0, z1, mat, color, A, caps="both"):
    """늘어나는 부품의 평면 다각형을 위로 민다. pts [(x, y)], A [(anchor x)]"""
    n = len(pts); V = [(x, y, z0) for x, y in pts]+[(x, y, z1) for x, y in pts]; F = [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]
    if caps != "none": F += [list(range(n))[::-1], [n+i for i in range(n)]]
    an = [(a, b._anchor[1], .5) for a in A]; return b.raw(V, F, mat, color, anchors=an+an)


# ═════════ 전시장 기본 ═════════
@P(G, "plinth", "XS", nominal=(.5, 1., .5), stretch="xyz", tint="칠 #f1f0ec(흰), #2a2b2d(검정), #cfcac0(회베이지)", use="size [폭, 높이, 깊이]. 좌대, 가벽(두께 0.12~0.2), 낮은 무대까지 이것 하나로", smooth=30)
def _(b, l):
    """전시 좌대와 가벽: 칠한 상자, 바닥에 1.2cm 그늘 틈"""
    if l < 2: body(b, -.03, -.03, [(0, 0, None, None, 0), (0, .013, None, None, 0)], mat="dark", color="#2b2a28", caps="none", stx=True, sty=True)
    z0 = .012 if l < 2 else 0; e = .0016
    body(b, 0, 0, [(0, z0, None, None, 0), (0, -e if l == 0 else 0, None, None, 1)]+([(e, 0, None, None, 1)] if l == 0 else []), mat="panel", color=TINT, caps="top", stx=True, sty=True)


@P(G, "track", "XS", nominal=(3., .1, .1), stretch="x", ground=False, cast=False, tint="#1d1e20(검정), #f0efec(흰색), #8f9294(회색)", use="원점이 천장 면. 길이 size[0]. 등은 spot 을 레일 밑면(y-0.032)에")
def _(b, l):
    """등 레일: 폭 35, 높이 32mm 알루미늄 홈 레일"""
    ext(b, [(-.0175, 0), (-.0175, -.032), (-.006, -.032), (-.006, -.012), (.006, -.012), (.006, -.032), (.0175, -.032), (.0175, 0)] if l == 0 else [(-.0175, 0), (-.0175, -.032), (.0175, -.032), (.0175, 0)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", TINT)
    if l == 0: b.raw([(0, -.006, -.0125), (0, .006, -.0125), (0, .006, -.0125), (0, -.006, -.0125)], [[3, 2, 1, 0]], "dark", "#151517", anchors=[(0, 0, .5), (0, 0, .5), (1, 0, .5), (1, 0, .5)])


@P(G, "slot", "XS", nominal=(3., .1, .1), stretch="x", ground=False, cast=False, use="천장 면에 붙는 검은 홈. 규장각과 미술관의 매입 레일 틈. size[0] 길이")
def _(b, l):
    """천장 매입 레일 홈: 폭 80mm 어두운 틈과 얇은 흰 테"""
    strip_ = lambda y0, y1, z, m, c: b.raw([(0, y0, z), (0, y1, z), (0, y1, z), (0, y0, z)], [[0, 1, 2, 3]], m, c, anchors=[(0, 0, .5), (0, 0, .5), (1, 0, .5), (1, 0, .5)])
    strip_(-.040, .040, -.0015, "dark", "#16161a")
    for s in (-1, 1): ext(b, [(s*.040, 0), (s*.040, -.004), (s*.048, -.004), (s*.048, 0)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", "#e8e6e0")


@P(G, "spot", "S", ground=False, cast=False, tint="#f0efec(흰색), #1d1e20(검정), #8f9294(회색)", use="원점이 레일 밑면(천장이면 천장 면). 앞(+z)으로 35도 숙여 비춘다. yaw 로 벽을 향하게", smooth=40)
def _(b, l):
    """원통 스포트라이트: 지름 74, 길이 165mm 통, 목과 어댑터"""
    n = N3(b, 16, 10, 6)
    if l < 2: b.box(.030, .085, .026, (0, 0, -.026), mat="panel", color=TINT, bevel=.003); b.cyl(.008, .045, (0, 0, -.071), mat="panel", color=TINT, n=6, caps="none")
    with b.at((0, 0, -.100), (142, 0, 0)):   # 통의 축(+Z)이 앞 아래를 본다(수평에서 52도 아래)
        L = [(.030, -.075), (.0365, -.066), (.037, .088), (.034, .090), (.0325, .076)] if l == 0 else [(.036, -.075), (.037, .090)]
        b.lathe([(r, z) for r, z in L], n, (0, 0, 0), (0, 0, 0), "panel", TINT, "bottom", smooth=50)
        b.lathe([(.0325, .076), (.0, .070)] if l == 0 else [(.037, .090), (0, .088)], n, mat="lamp", color="#fff4e2", caps="none")
        if l == 0:
            for z in (-.052, -.040, -.028): b.lathe([(.0372, z), (.0372, z+.004)], n, mat="dark", color="#2a2a2c", caps="none")


@P(G, "downlight", "XS", ground=False, cast=False, use="천장 면. 지름 0.15m, s 로 크기(0.10~0.22m)", smooth=40)
def _(b, l):
    """둥근 매입등: 흰 테 6mm, 은빛 반사갓, 안쪽 등"""
    n = N3(b, 20, 12, 7)
    with b.at((0, 0, 0), (180, 0, 0)):
        if l < 2: b.lathe([(.075, 0), (.074, .003), (.064, .0035)], n, mat="panel", color="#efeeea", caps="none"); b.lathe([(.064, .0035), (.042, .0022)], n, mat="panel", color="#8d8b86", caps="none")
        b.lathe([(.043 if l < 2 else .066, .0024), (0, .0026)], n, mat="lamp", color="#fff3df", caps="none")


@P(G, "bench-show", "S", nominal=(1.8, .1, .1), stretch="x", tint="가죽 #1f2022(검정), #6b5a4a(갈색)", use="전시실 가운데 긴 의자. size[0] 길이", smooth=45)
def _(b, l):
    """전시실 긴 의자: 두께 9cm 납작 방석, 검은 각관 다리. 높이 0.42"""
    cushion(b, 0, .44, .085, (0, 0, .335), r=.012, n=2, mat="plastic", color=TINT, crown=.004, stx=True) if l < 2 else body(b, 0, .44, [(0, .30), (0, .42)], mat="plastic", color=TINT, stx=True)
    if l < 2:
        for s, a in ((1, 0), (-1, 1)):
            b.anchor(a)
            for y in (-.17, .17): b.box(.03, .03, .315, (s*.16, y, .005), mat="panel", color="#1c1d1f", bevel=.002 if l == 0 else 0, open="+z")
            b.box(.03, .37, .022, (s*.16, 0, .313), mat="panel", color="#1c1d1f", open="+z")
        for y in (-.17, .17): ext(b, [(y-.015, .313), (y+.015, .313), (y+.015, .335), (y-.015, .335)], "x", .16, -.16, (0, 0, .5), (1, 0, .5), "panel", "#1c1d1f", caps=False)
    b.anchor()


@P(G, "stanchion", "S", use="작품 앞 경계봉. 줄은 stanchion-rope", smooth=45)
def _(b, l):
    """경계봉: 무게추 받침 지름 0.28, 높이 0.9m 스테인리스 봉"""
    n = N3(b, 20, 12, 6); b.lathe([(.14, 0), (.14, .012), (.125, .018), (.024, .030), (.016, .034)] if l < 2 else [(.13, 0), (.02, .03)], n, mat="stainless", color=STEEL, caps="none"); b.cyl(.016, .85, (0, 0, .03), mat="stainless", color=STEEL, n=N3(b, 12, 8, 4), caps="none")
    if l < 2: b.lathe([(.016, 0), (.026, .004), (.026, .046), (.020, .054), (0, .056)], N3(b, 14, 8, 4), (0, 0, .87), mat="stainless", color=STEEL, caps="none")


@P(G, "card", "XS", cast=False, use="진열장 안 설명 카드. 원점이 놓인 면, 앞이 +z", smooth=30)
def _(b, l):
    """진열장 설명 카드: 15 x 9cm, 뒤로 30도 누운 흰 판"""
    with b.at((0, .0, .001), (-58, 0, 0)):
        b.card(.15, .086, uv=UV["card"]);
        if l < 2: b.quad((.075, .003, 0), (-.075, .003, 0), (-.075, .003, .086), (.075, .003, .086), "paper", "#d8d6d0"); b.quad((-.075, 0, .086), (.075, 0, .086), (.075, .003, .086), (-.075, .003, .086), "paper", "#efeeea")


@P(G, "card-wall", "XS", ground="wall", cast=False, use="벽의 작품 설명. 원점이 벽 면, 아래 끝. 눈높이면 y 1.35", smooth=30)
def _(b, l):
    """벽 설명판: 21 x 12cm, 두께 5mm"""
    b.card(.21, .12, (0, -.005, 0), uv=UV["card"])
    if l < 2: b.box(.21, .005, .12, (0, -.0025, 0), mat="paper", color="#e9e8e4", open="-y+y")


def _framed(id, uv, w, h, deep=.035, frame=None, mat=None, g=G):
    @P(g, id, "XS", ground="wall", cast=False, use="벽에 거는 지어낸 그림. 원점이 벽 면, 그림 아래 끝 가운데. s 로 크기", smooth=30)
    def _(b, l, uv=uv, w=w, h=h):
        if frame is None:
            b.card(w, h, (0, -deep, 0), uv=UV[uv]); b.box(w, deep-.004, h, (0, -(deep-.004)/2-.004, 0), mat="fabric", color="#d9d5cb", open="-y+y") if l < 2 else None; return
        f = .018; b.box(w, .012, h, (0, -.012, 0), mat="paper", color=mat or "#f3f1ea", open="+y"); q = .16 if mat is None else .10; b.card(w-2*q*w, h-2*q*w, (0, -.0195, q*w), uv=UV[uv])
        for s in (-1, 1): b.box(f, .032, h+2*f, (s*(w/2+f/2), -.016, -f), mat="wood" if frame[0] != "#1" else "panel", color=frame, open="+y")
        for z in (-f, h): b.box(w, .032, f, (0, -.016, z), mat="wood" if frame[0] != "#1" else "panel", color=frame, open="+y")
    _.__doc__ = f"벽 그림 {w} x {h}m"+(" 액자" if frame else " 캔버스")
    INFO[id]["doc"] = _.__doc__


for i, (w, frame) in enumerate([(2.0, None), (1.2, None), (1.6, None), (1.5, None), (1.05, "#3a2f28"), (.95, "#c9a97c")]): _framed(f"art-{'abcdef'[i]}", f"art{i}", w, round(w*140/188, 3), frame=frame)
for i in (0, 1): _framed(f"photo-{'ab'[i]}", f"photo{i}", .62, .50, frame="#1c1c1e")


# ═════════ 진열장 ═════════
@P(G, "case-wall", "M", nominal=(4.85, .1, .1), stretch="x", tint="철판 칠 #aba892(회녹색)", use="원점은 앞면 바닥 가운데, 뒤(-z)로 0.75m 들어간다. 폭 size[0] 4~5m, 높이 3.0m. 안 바닥은 y 0.735, 안쪽 벽은 z -0.72", smooth=30, ground=True, ao=.42)
def _(b, l):
    """벽을 따라 선 붙박이 진열장: 1.2m 철판 넷, 나무 턱, 유리 셋, 위 두 띠, 안쪽 등"""
    H, D = 3.0, .75; k = 4
    strip(b, 0, 0, .025, 0, .165, 0, 1, mat="dark", color="#1b1b1b")
    for i in range(k):  # 1.2m 판 넷(이음 6mm)
        a0, a1 = i/k, (i+1)/k; g0, g1 = .003, -.003
        if l < 2:
            plate(b, g0, g1, 0, .02, .168, .622, a0, a1, .002, color=OLIVE); plate(b, g0, g1, 0, .02, 2.545, 2.965, a0, a1, .002, color=OLIVE)
    if l < 2:
        strip(b, 0, 0, .012, .165, .625, 0, 1, mat="dark", color="#33322c"); strip(b, 0, 0, .012, 2.52, H, 0, 1, mat="dark", color="#33322c"); plate(b, 0, 0, -.002, .02, 2.245, 2.538, 0, 1, .002, color=OLIVE); plate(b, 0, 0, 0, .02, 2.972, H, 0, 1, 0, color=OLIVE)
        if l == 0:  # 열쇠 구멍
            for a in (.25, .75):
                b.anchor(a); b.lathe([(.011, 0), (.010, .003), (0, .003)], 10, (.06, -.001, 2.30), (90, 0, 0), "stainless", STEEL, "none")
            b.anchor()
    else: strip(b, 0, 0, 0, .165, .625, 0, 1, color=OLIVE); strip(b, 0, 0, 0, 2.245, H, 0, 1, color=OLIVE)
    ext(b, [(.06, .625), (.06, .715), (-.022, .715), (-.028, .709), (-.028, .631), (-.022, .625)] if l == 0 else [(.06, .625), (.06, .715), (-.028, .715), (-.028, .625)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "wood", LEDGE)
    # 안: 바닥, 뒷벽, 옆벽, 천장
    q = lambda y0, z0, y1, z1, c, m="panel": b.raw([(0, y0, z0), (0, y0, z0), (0, y1, z1), (0, y1, z1)], [[0, 1, 2, 3]], m, c, anchors=[(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)])
    q(.03, .735, D-.03, .735, "@#f2f0ea"); q(D-.03, .735, D-.03, 2.30, "@#eceade"); q(D-.03, 2.30, .02, 2.30, "@#c9c7bb"); q(.03, .70, .03, .735, "@#c9c7bb")
    for a, s in ((0, 1), (1, -1)):
        b.anchor(a); V = [(s*.012, .02, .70), (s*.012, D-.03, .70), (s*.012, D-.03, 2.32), (s*.012, .02, 2.32)]; b.raw(V, [[0, 1, 2, 3]] if s > 0 else [[3, 2, 1, 0]], "panel", "@#e2dfd3")
        V = [(0, 0, .0), (0, D, .0), (0, D, H), (0, 0, H)]; b.raw(V, [[3, 2, 1, 0]] if s > 0 else [[0, 1, 2, 3]], "panel", OLIVED)
    b.anchor()
    # 안쪽 등: 앞 위에 숨긴 띠와 둥근 매입등
    b.raw([(.10, .06, 2.292), (.10, .10, 2.292), (-.10, .10, 2.292), (-.10, .06, 2.292)], [[0, 1, 2, 3]], "lamp", "#fff2dc", anchors=[(0, 0, .5), (0, 0, .5), (1, 0, .5), (1, 0, .5)])
    if l < 2:
        for i in range(6): b.anchor((i+.5)/6); b.lathe([(.035, 0), (0, 0)], N3(b, 12, 8), (0, .42, 2.296), (180, 0, 0), "lamp", "#fff4e4", "none")
    b.anchor()
    # 유리 셋과 옅은 옆면 줄
    for i in range(3):
        strip(b, .002, -.002, .012, .715, 2.247, i/3, (i+1)/3, mat="clear", color="#dfe8e6")
        if i and l < 2: b.anchor(i/3); b.box(.005, .010, 1.53, (0, .014, .716), mat="glass", color="#7f9a92", open="+z-z"); b.anchor()


@P(G, "case-desk", "M", nominal=(1.9, .1, .1), stretch="x", tint="철판 #3f3833(짙은 회갈색)", use="원점은 바닥 가운데. 앞 높이 0.76, 뒤 1.10. 안의 받침은 y 0.72(앞)~1.02(뒤)로 기울었다: 물건은 rx 0.347 로 눕힌다(뒤가 들린다)", smooth=30)
def _(b, l):
    """책상형 진열장: 앞으로 기운 유리 덮개, 짙은 철판 몸통, 리넨 받침"""
    D = .90; f, k = -D/2, D/2
    if l < 2: body(b, -.10, D-.10, [(0, 0), (0, .085)], mat="dark", color="#191817", caps="none", stx=True)
    z0 = .08 if l < 2 else 0
    # 몸통: 옆에서 본 단면을 민다
    P_ = [(f, z0), (k, z0), (k, 1.02), (k-.04, 1.06), (f+.02, .755), (f, .735)]; ext(b, P_, "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", TINT)
    if l == 0:
        for a in (1/3, 2/3): b.anchor(a); b.quad((-.002, f-.0008, z0+.01), (.002, f-.0008, z0+.01), (.002, f-.0008, .725), (-.002, f-.0008, .725), "dark", "#141312"); b.anchor()
        for a in (1/3, 1): b.anchor(a); b.lathe([(.010, 0), (.009, .003), (0, .003)], 10, (-.07, f, .665), (90, 0, 0), "stainless", STEEL, "none"); b.anchor()
    sl = lambda y, up=0: .755+(1.06-.755)*(y-(f+.02))/(k-.04-f-.02)+up; an = [(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)]
    # 받침(리넨)과 그 위 유리, 유리 테
    b.raw([(.045, f+.06, sl(f+.06, .003)), (-.045, f+.06, sl(f+.06, .003)), (-.045, k-.09, sl(k-.09, .003)), (.045, k-.09, sl(k-.09, .003))], [[0, 1, 2, 3]], "fabric", LINEN, anchors=an)
    g = .075  # 유리는 받침에서 7.5cm 위
    b.raw([(.012, f+.03, sl(f+.03, g)), (-.012, f+.03, sl(f+.03, g)), (-.012, k-.055, sl(k-.055, g)), (.012, k-.055, sl(k-.055, g))], [[0, 1, 2, 3]], "clear", "#dfe8e6", anchors=an)
    strip(b, .012, -.012, f+.03, sl(f+.03, -.01), sl(f+.03, g), 0, 1, mat="clear", color="#dfe8e6")
    for a, s in ((0, 1), (1, -1)):
        b.anchor(a); V = [(s*.012, f+.03, sl(f+.03, -.01)), (s*.012, k-.055, sl(k-.055, -.01)), (s*.012, k-.055, sl(k-.055, g)), (s*.012, f+.03, sl(f+.03, g))]; b.raw(V, [[0, 1, 2, 3]] if s < 0 else [[3, 2, 1, 0]], "clear", "#dfe8e6")
        if l < 2:  # 유리 모서리 옅은 줄
            for (y0, u0), (y1, u1) in (((f+.03, 0), (f+.03, g)), ((f+.03, g), (k-.055, g))): bar(b, (s*.012, y0, sl(y0, u0)), (s*.012, y1, sl(y1, u1)), .005, .005, "glass", "#86a099", (1, 0, 0) if u0 == 0 else (0, 0, 1), False)
    b.anchor()
    ext(b, [(k-.065, sl(k-.065, -.01)), (k-.02, sl(k-.065, -.01)), (k-.02, sl(k-.055, g+.022)), (k-.075, sl(k-.075, g+.022))], "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", TINT)
    b.raw([(.03, k-.072, sl(k-.072, g+.004)), (-.03, k-.072, sl(k-.072, g+.004)), (-.03, k-.066, sl(k-.066, g-.012)), (.03, k-.066, sl(k-.066, g-.012))], [[3, 2, 1, 0]], "lamp", "#fff2dc", anchors=an) if l < 2 else None


@P(G, "case-free", "S", nominal=(.6, 1.85, .6), stretch="xyz", tint="받침과 뚜껑 #ecebe6(흰), #2c2d2f(검정), 벽과 같은 짙은 색", use="size [폭, 높이, 깊이]. 받침 높이 0.82m 고정, 그 위는 유리. 물건은 y 0.84 에", smooth=30)
def _(b, l):
    """독립형 유리 진열장: 받침 상자 0.82m, 네 면 유리, 등이 든 뚜껑"""
    Z = .82
    if l < 2: body(b, -.05, -.05, [(0, 0), (0, .032)], mat="dark", color="#1f1f1f", caps="none", stx=True, sty=True)
    z0 = .03 if l < 2 else 0; e = .002
    body(b, 0, 0, [(0, z0), (0, Z-e), (e, Z)] if l == 0 else [(0, z0), (0, Z)], mat="panel", color=TINT, caps="top", stx=True, sty=True)
    body(b, -.06, -.06, [(0, Z), (0, Z+.018)], mat="panel", color="#efeeea", caps="top", stx=True, sty=True)
    # 뚜껑
    body(b, 0, 0, [(0, -.085, None, None, 1), (0, 0, None, None, 1)], mat="panel", color=TINT, caps="both", stx=True, sty=True)
    body(b, -.10, -.10, [(0, -.0865, None, None, 1), (0, -.0860, None, None, 1)], mat="lamp", color="#fff4e4", caps="bottom", stx=True, sty=True)
    g = .010
    for sx, sy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
        if sy: A = [(0, 0, (sy+1)/2), (1, 0, (sy+1)/2), (1, 1, (sy+1)/2), (0, 1, (sy+1)/2)]; V = [(g, -sy*g, Z), (-g, -sy*g, Z), (-g, -sy*g, -.085), (g, -sy*g, -.085)]; F = [[0, 1, 2, 3]] if sy < 0 else [[3, 2, 1, 0]]
        else: A = [((sx+1)/2, 0, 0), ((sx+1)/2, 0, 1), ((sx+1)/2, 1, 1), ((sx+1)/2, 1, 0)]; V = [(-sx*g, g, Z), (-sx*g, -g, Z), (-sx*g, -g, -.085), (-sx*g, g, -.085)]; F = [[0, 1, 2, 3]] if sx > 0 else [[3, 2, 1, 0]]
        b.raw(V, F, "clear", "#dfe8e6", anchors=A)
    if l < 2:
        for sx in (0, 1):
            for sy in (0, 1): w = .0028; b.raw([((1-2*sx)*g+dx, (1-2*sy)*g+dy, z) for z in (Z, -.085) for dx, dy in ((-w, -w), (w, -w), (w, w), (-w, w))], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], "glass", "#86a099", anchors=[(sx, k, sy) for k in (0, 1) for _ in range(4)])


@P(G, "case-in", "M", nominal=(4.5, 2., .1), stretch="xy", ground=False, tint="안벽 색 #26337a(남색), #5a2333(자주), #d9a026(노랑), #7a1f1a(붉은)", use="벽에 들어간 큰 유리장. 원점은 벽 면의 아래 가운데, 뒤로 0.9m. size [폭, 높이]. 안 바닥은 원점에서 0.06 위. 벽은 이 크기만큼 비워 둔다", smooth=30, ao=.42)
def _(b, l):
    """벽 속 큰 진열장: 앞면 유리, 가는 검은 테, 색을 입힌 안벽, 흰 바닥, 위쪽 띠 조명"""
    D = .90; A = lambda x, z: (x, z, .5)
    def quad(V, an, c, m="panel"): b.raw(V, [[0, 1, 2, 3]], m, c, anchors=an)
    quad([(0, .03, .06), (0, .03, .06), (0, D, .06), (0, D, .06)], [A(0, 0), A(1, 0), A(1, 0), A(0, 0)], "#efeeea"); quad([(0, D, .06), (0, D, .06), (0, D, 0), (0, D, 0)], [A(0, 0), A(1, 0), A(1, 1), A(0, 1)], TINT)
    quad([(0, D, 0), (0, D, 0), (0, .02, 0), (0, .02, 0)], [A(0, 1), A(1, 1), A(1, 1), A(0, 1)], "#d9d8d4"); quad([(.012, .02, .06), (.012, D, .06), (.012, D, 0), (.012, .02, 0)], [A(0, 0), A(0, 0), A(0, 1), A(0, 1)], TINT); quad([(-.012, D, .06), (-.012, .02, .06), (-.012, .02, 0), (-.012, D, 0)], [A(1, 0), A(1, 0), A(1, 1), A(1, 1)], TINT)
    quad([(0, .03, 0), (0, .03, 0), (0, .03, .06), (0, .03, .06)], [A(0, 0), A(1, 0), A(1, 0), A(0, 0)], "#d9d8d4")
    # 위 띠 조명과 가림판
    b.raw([(.05, .10, -.012), (.05, .30, -.012), (-.05, .30, -.012), (-.05, .10, -.012)], [[0, 1, 2, 3]], "lamp", "#fff5e6", anchors=[A(0, 1), A(0, 1), A(1, 1), A(1, 1)])
    if l < 2: ext(b, [(.05, -.001), (.05, -.07), (.062, -.07), (.062, -.001)], "x", 0, 0, A(0, 1), A(1, 1), "panel", "#cfcdc8")
    # 테
    f = .022
    for z, s in ((0, 1), (1, -1)): ext(b, [(-.004, 0), (-.004, s*f), (.030, s*f), (.030, 0)], "x", 0, 0, A(0, z), A(1, z), "panel", "#1a1a1c")
    for x, s in ((0, 1), (1, -1)):
        V = [(0, -.004, 0), (s*f, -.004, 0), (s*f, .03, 0), (0, .03, 0)]; b.raw([(x_, y, 0) for x_, y, _ in V]+[(x_, y, 0) for x_, y, _ in V], [[0, 1, 5, 4], [1, 2, 6, 5], [3, 0, 4, 7]] if s > 0 else [[1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], "panel", "#1a1a1c", anchors=[A(x, 0)]*4+[A(x, 1)]*4)
    for i in range(3):
        quad([(.002, .012, .02), (-.002, .012, .02), (-.002, .012, -.02), (.002, .012, -.02)], [A(i/3, 0), A((i+1)/3, 0), A((i+1)/3, 1), A(i/3, 1)], "#dfe8e6", "clear")
        if i and l < 2: w = .0028; b.raw([(-w, .008, .02), (w, .008, .02), (w, .008, -.02), (-w, .008, -.02)], [[0, 1, 2, 3]], "glass", "#7f9a92", anchors=[A(i/3, 0), A(i/3, 0), A(i/3, 1), A(i/3, 1)])


@P(G, "slant", "XS", nominal=(.5, .1, .1), stretch="x", cast=False, tint="천이나 칠 #b9b6a2(회녹색), #7d2a24(붉은 천), #e8e6df(흰)", use="책과 문서 경사 받침. 앞이 낮다. 물건은 뒤가 들리게 rx 0.415 로 눕혀 가운데 y 0.128 에(방향이 있으면 q 로)", smooth=30)
def _(b, l):
    """경사 받침: 깊이 0.42, 기울기 24도, 아래에 1.5cm 턱"""
    ext(b, [(-.21, 0), (.21, 0), (.21, .20), (.20, .205), (-.19, .032), (-.19, .046), (-.205, .046), (-.21, .040)] if l < 2 else [(-.21, 0), (.21, 0), (.21, .205), (-.21, .03)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "fabric", TINT)


@P(G, "riser", "XS", nominal=(1.2, .1, .1), stretch="x", cast=False, tint="#efeeea(흰)", use="진열장 안 두 단 받침. 단 높이 0.12, 0.24, 깊이 0.22 씩", smooth=30)
def _(b, l):
    """진열장 안 흰 계단 받침 두 단"""
    ext(b, [(-.22, 0), (.22, 0), (.22, .24), (0, .24), (0, .12), (-.22, .12)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", TINT)


# ═════════ 옛 책과 문서 ═════════
def _leaves(b, l, uv, w=.40, h=.30, t=.016):
    """펼친 책: 두 쪽이 가운데 골에서 둥글게 올라간다. 원점은 놓인 면의 가운데, 위가 +Z, 책 머리가 +Y"""
    n = N3(b, 6, 3, 1); xs = [(-1+i/n) for i in range(n)]+[i/n for i in range(n+1)]; hgt = lambda x: t*(1-(1-min(1, abs(x)*3.2))**2)*(1-.25*abs(x))+.002; u = lambda x: UV[uv][0]+(UV[uv][2]-UV[uv][0])*(x+1)/2
    for i in range(len(xs)-1):
        a, c = xs[i], xs[i+1]; b.raw([(a*w/2, -h/2, hgt(a)), (c*w/2, -h/2, hgt(c)), (c*w/2, h/2, hgt(c)), (a*w/2, h/2, hgt(a))], [[0, 1, 2, 3]], "photo", "#ffffff", 60, uv=[[(u(a), UV[uv][1]), (u(c), UV[uv][1]), (u(c), UV[uv][3]), (u(a), UV[uv][3])]])
        if l < 2:
            for y, F in ((-h/2, [[0, 1, 2, 3]]), (h/2, [[3, 2, 1, 0]])): b.raw([(a*w/2, y, 0), (c*w/2, y, 0), (c*w/2, y, hgt(c)), (a*w/2, y, hgt(a))], F, "paper", "#cdbf9d")
    for s in (-1, 1): b.raw([(s*w/2, -h/2, 0), (s*w/2, h/2, 0), (s*w/2, h/2, hgt(1)), (s*w/2, -h/2, hgt(1))], [[0, 1, 2, 3]] if s > 0 else [[3, 2, 1, 0]], "paper", "#cdbf9d")
    if l < 2: b.box(w+.012, h+.010, .003, (0, 0, -.001), mat="paper", color="#8f6d3c")


for i in range(5):
    def _(b, l, i=i): _leaves(b, l, f"page{i}", (.40, .42, .44, .38, .62)[i], (.30, .31, .32, .28, .44)[i])
    _.__doc__ = f"펼친 옛 책 {'abcde'[i]}: "+("글이 빽빽한 책", "그림이 든 의례 책", "교정 점이 찍힌 글씨 책", "작은 책", "행렬을 그린 큰 책")[i]+"(지어낸 책장)"
    P(O, f"book-open-{'abcde'[i]}", "XS", cast=False, use="원점은 놓인 면. slant 위면 rx 0.415 로 눕힌다", smooth=60)(_)


def _vol(b, l, z, w=.205, h=.300, t=.014, dx=0, dy=0, a=0):
    with b.at((dx, dy, z), (0, 0, a)):
        u = UV["cover"]; b.quad((-w/2, -h/2, t), (w/2, -h/2, t), (w/2, h/2, t), (-w/2, h/2, t), "photo", "@#ffffff", u)
        b.box(w-.002, h-.002, t-.002, (0, 0, .001), mat="paper", color="#d9cba9", open="+z-z")
        if l < 2:
            for zz in (0, t-.0012): b.box(w, h, .0012, (0, 0, zz), mat="paper", color="@#dddad2", open="+z-z")
            for k in range(5): b.box(.0025, .0016, t+.001, (w/2+.0002, -h/2+h*(.07+.215*k), 0), mat="fabric", color="#efe9da", open="-x-z")


@P(O, "book-shut", "XS", cast=False, tint="겉장 #c99a45(치자), #31507a(쪽빛), #8a3a2e(붉은), #d8d0bb(흰 종이)", use="원점은 놓인 면", smooth=30)
def _(b, l):
    """덮은 옛 책 한 권: 21 x 30cm, 다섯 구멍 실매듭, 제목 쪽지"""
    _vol(b, l, 0, t=.016)


@P(O, "book-pile", "S", cast=False, tint="겉장(book-shut 과 같다)", use="원점은 놓인 면", smooth=30)
def _(b, l):
    """쌓은 옛 책 일곱 권"""
    r = b.rng; z = 0
    for i in range(7 if l < 2 else 1):
        t = r.uniform(.010, .017) if l < 2 else .095; _vol(b, l, z, t=t, dx=r.uniform(-.005, .005) if l < 2 else 0, dy=r.uniform(-.004, .004) if l < 2 else 0, a=r.uniform(-1.8, 1.8) if l < 2 else 0); z += t+.0004


@P(O, "book-case", "S", cast=False, tint="비단 #2c4468(쪽빛), #6d2f34(자주)", use="책갑에 든 한 질. 원점은 놓인 면, 등이 앞", smooth=30)
def _(b, l):
    """책갑: 쪽빛 비단 싸개에 책 여섯 권, 뼈 단추"""
    w, h, H = .225, .315, .105; T = "@#e8e8e8"
    for z in (0, H-.004): b.box(w, h, .004, (0, 0, z), mat="fabric", color=T)
    for s in (-1, 1): b.box(.004, h, H-.008, (s*(w/2-.002), 0, .004), mat="fabric", color=T, open="+z-z")
    n = 6 if l == 0 else 1
    for i in range(n): b.box(w-.012, h-.012, (H-.010)/n-.001, (0, 0, .005+i*(H-.010)/n), mat="paper", color=("#d9cba9", "#cfc09b")[i % 2], open="+x-x" if l < 2 else "")
    if l < 2:
        for y in (-.09, .09): b.box(.012, .010, .030, (-w/2-.002, y, H*.35), mat="plastic", color="#e6dcc4", bevel=.002)
        b.quad((-w/2+.02, -h/2+.03, H+.0004), (-w/2+.055, -h/2+.03, H+.0004), (-w/2+.055, h/2-.02, H+.0004), (-w/2+.02, h/2-.02, H+.0004), "paper", "#f3efe2")


@P(O, "scroll-open", "S", cast=False, use="펼친 두루마리. 원점은 놓인 면", smooth=60)
def _(b, l):
    """펼친 두루마리: 1.12 x 0.30m, 양 끝에 나무 축"""
    w, h = 1.12, .30; b.quad((-w/2, -h/2, .003), (w/2, -h/2, .003), (w/2, h/2, .003), (-w/2, h/2, .003), "photo", "#ffffff", UV["scroll"]); n = N3(b, 12, 8, 5)
    for s, r in ((-1, .030), (1, .021)):
        b.cyl(r, h, (s*(w/2+r*.7), h/2, r), (90, 0, 0), "paper", "#c9bb95", n, caps="both")
        if l < 2: b.cyl(.009, h+.05, (s*(w/2+r*.7), h/2+.025, r), (90, 0, 0), "wood", "#5b3b28", 8)


_framed("scroll-hang", "tall", .62, 1.04, deep=.012, g=O)


@P(O, "map-sheet", "XS", ground="wall", cast=False, use="벽이나 진열장 안벽에 거는 접이 지도(지어낸 지형). 원점은 벽 면, 아래 끝. s 로 크기", smooth=30)
def _(b, l):
    """접이 지도 한 장: 1.0 x 1.28m, 얇은 판에 붙임"""
    b.card(1.0, 1.276, (0, -.010, 0), uv=UV["map"]); b.box(1.0, .010, 1.276, (0, -.005, 0), mat="paper", color="#b8a981", open="-y+y") if l < 2 else None


@P(O, "chest-book", "M", use="나무 궤. 앞이 +z", smooth=30)
def _(b, l):
    """책을 담는 검은 옻칠 궤: 0.66 x 0.44 x 0.40m, 쇠 띠와 둥근 고리, 앞으로 여는 뚜껑"""
    w, d, h = .66, .44, .335; z = .055
    for s in (-1, 1): b.box(.045, d-.02, .055, (s*.235, 0, 0), mat="wood", color="#2a211c", bevel=.003)
    b.box(w, d, h, (0, 0, z), mat="wood", color=LACQ, bevel=.004); b.box(w+.016, d+.016, .030, (0, 0, z+h), mat="wood", color=LACQ, bevel=.006)
    if l < 2:
        for x in (-.225, .225): b.box(.030, .0025, h, (x, -d/2-.001, z), mat="iron", color=IRONB, open="+y"); b.box(.030, d+.02, .0025, (x, 0, z+h+.030), mat="iron", color=IRONB, open="-z"); b.box(.030, .0025, .032, (x, -d/2-.009, z+h-.001), mat="iron", color=IRONB, open="+y")
        for x in (-w/2, w/2):
            for y in (-1, 1): b.box(.028, .028, .040, (x-math.copysign(.0125, x), y*(d/2-.0125), z+h*.02), mat="iron", color=IRONB, bevel=0)
        b.lathe([(.036, 0), (.034, .003), (.012, .004)], N3(b, 16, 10), (0, -d/2, z+h*.72), (90, 0, 0), "iron", IRONB, "top")
        b.box(.060, .018, .026, (0, -d/2-.012, z+h*.62), mat="iron", color="#4b4a47", bevel=.003)
        for s in (-1, 1):
            pts = [(s*(w/2+.006), -.045, z+h*.62), (s*(w/2+.012), -.045, z+h*.50), (s*(w/2+.014), 0, z+h*.45), (s*(w/2+.012), .045, z+h*.50), (s*(w/2+.006), .045, z+h*.62)]; b.tube(spline(pts, 3) if l == 0 else pts, .004, N3(b, 6, 4), "iron", IRONB)


@P(O, "seal-box", "S", cast=False, tint="인장 몸 #c9a55a(금빛), #8f9c86(옥색)", use="원점은 놓인 면", smooth=40)
def _(b, l):
    """네모 인장과 비단 받침(지어낸 거북이 아닌 고리 손잡이 인장)"""
    cushion(b, .20, .20, .035, r=.02, n=2, color="#7b2a2c", crown=.008); b.box(.100, .100, .038, (0, 0, .040), mat="chrome", color=TINT, bevel=.003); n = N3(b, 14, 8, 4)
    b.tube([(.026*cos(2*pi*i/n), 0, .098+.026*sin(2*pi*i/n)) for i in range(n)], .009, N3(b, 8, 5, 4), "chrome", TINT, loop=True) if l < 2 else b.box(.05, .018, .05, (0, 0, .078), mat="chrome", color=TINT)


for i in range(3):
    def _(b, l, i=i):
        b.card(.841, 1.189, (0, -.007, 0), uv=UV[f"board{i}"])
        if l < 2:
            b.box(.841, .006, 1.189, (0, -.0035, 0), mat="paper", color="#e2e1dc", open="-y")
            for s in (-1, 1): b.box(.0016, .0016, .42, (s*.36, -.0035, 1.187), mat="stainless", color="#9a9d9f", open="+z-z"); b.box(.012, .012, .022, (s*.36, -.0035, 1.180), mat="stainless", color=STEEL, open="-z")
    _.__doc__ = f"줄에 건 흰 설명 게시판 {'abc'[i]}: A0(0.84 x 1.19m), 줄 0.42m(읽히는 글 없음)"
    P(G, f"board-{'abc'[i]}", "XS", ground="wall", cast=False, use="원점은 벽 면, 아래 끝. 진열장 안벽이나 벽에", smooth=30)(_)


for i in range(2):
    def _(b, l, i=i):
        w, h = .75, 2.60; n = N3(b, 10, 5, 1); u = UV[f"cloth{i}"]; off = lambda t: -.012-.006*sin(t*9)*(t < .97)
        for k in range(n):
            t0, t1 = k/n, (k+1)/n; b.raw([(-w/2, off(t0), h*t0+.02), (w/2, off(t0), h*t0+.02), (w/2, off(t1), h*t1+.02), (-w/2, off(t1), h*t1+.02)], [[0, 1, 2, 3]], "photo", TINT, 60, uv=[[(u[0], u[1]+(u[3]-u[1])*t0), (u[2], u[1]+(u[3]-u[1])*t0), (u[2], u[1]+(u[3]-u[1])*t1), (u[0], u[1]+(u[3]-u[1])*t1)]])
        if l < 2:
            for z in (.012, h+.02): b.cyl(.009, w+.03, (-(w+.03)/2, -.013, z), (0, 90, 0), "stainless", "#a9acad", N3(b, 8, 5))
    _.__doc__ = f"기둥에 거는 세로 천 배너 {'ab'[i]}: 0.75 x 2.6m, 위아래 봉(글 없음)"
    P(G, f"banner-{'ab'[i]}", "XS", ground="wall", cast=False, tint="천 #d8c9a6, #7d2f2a, #2f4a5c", use="원점은 벽 면, 아래 끝", smooth=60)(_)


# ═════════ 그릇과 살림(지어낸 것) ═════════
def turned(b, prof, n=(22, 12, 7), mat="tile", color=TINT, at=(0, 0, 0), smooth=60, inner=None):
    """물레로 빚은 그릇. prof 는 바깥 단면(아래에서 위로). inner 는 안쪽 단면(위에서 아래로)과 색"""
    p = [(r, z) for r, z in prof]
    if b.lod == 0: q = curve([(i/(len(p)-1), v) for i, v in enumerate(p)]); m = (len(p)-1)*2; p = [tuple(float(x) for x in q(i/m)) for i in range(m+1)]
    if b.lod == 2: p = p[::2]+([p[-1]] if len(p) % 2 == 0 else [])
    b.lathe([(max(1e-4, r), z) for r, z in p], n[b.lod], at, mat=mat, color=color, caps="bottom", smooth=smooth)
    if inner: b.lathe(inner[0], n[b.lod], at, mat=mat, color=inner[1], caps="none", smooth=smooth)


def pot(id, doc, prof, inner, size="S", tint="", mat="tile", extra=None, color=TINT):
    @P(O, id, size, cast=True, tint=tint, use="원점은 놓인 면", smooth=60)
    def _(b, l): turned(b, prof, mat=mat, color=color, inner=inner); extra and extra(b, l)
    INFO[id]["doc"] = doc


GL = "유약 #e9e5da(백자), #8ea392(청자), #b7ab95(분청), #3a2b22(흑갈)"
pot("jar-round", "둥근 큰 항아리: 높이 0.43, 지름 0.42m", [(.085, 0), (.092, .012), (.150, .070), (.200, .150), (.213, .215), (.200, .285), (.150, .358), (.104, .395), (.098, .402), (.103, .430)], ([(.103, .430), (.094, .430), (.088, .402), (.092, .390)], "@#8f8c84"), tint=GL)
pot("jar-shoulder", "어깨가 넓은 병 항아리: 높이 0.40m", [(.062, 0), (.060, .010), (.064, .090), (.090, .200), (.122, .285), (.124, .325), (.090, .362), (.038, .378), (.032, .386), (.043, .402)], ([(.043, .402), (.036, .402), (.026, .386), (.03, .370)], "@#7d7a72"), tint=GL)
pot("bottle", "목이 긴 병: 높이 0.31m", [(.050, 0), (.054, .008), (.080, .055), (.086, .090), (.062, .145), (.026, .195), (.019, .240), (.022, .285), (.034, .308)], ([(.034, .308), (.030, .308), (.017, .285), (.015, .26)], "@#7d7a72"), tint=GL)
pot("bowl", "대접: 지름 0.185m, 높이 0.08m", [(.030, 0), (.030, .010), (.040, .013), (.072, .038), (.088, .066), (.0925, .080)], ([(.0925, .080), (.0895, .080), (.084, .066), (.066, .038), (.030, .018), (0, .016)], "@#e6e6e2"), size="S", tint=GL)
pot("plate", "접시: 지름 0.23m", [(.055, 0), (.055, .008), (.085, .014), (.112, .030), (.116, .034)], ([(.116, .034), (.112, .035), (.082, .019), (.040, .014), (0, .013)], "@#e6e6e2"), size="S", tint=GL)


def _comb(b, l):  # 뾰족 바닥 토기를 받치는 철사 고리와 무늬 띠
    if l == 0:
        for k in range(4):
            z = .245+.034*k; r = .1195+.0080*k; n = 20
            for i in range(n):
                a = 2*pi*(i+(k % 2)*.5)/n; s = (-1)**k; p = (r*cos(a), r*sin(a), z); q = ((r+.0008)*cos(a+s*.05), (r+.0008)*sin(a+s*.05), z+.018); o = (cos(a)*.0014, sin(a)*.0014); b.raw([(p[0]+o[0], p[1]+o[1], p[2]), (p[0]+o[0]-sin(a)*.004, p[1]+o[1]+cos(a)*.004, p[2]), (q[0]+o[0]-sin(a)*.004, q[1]+o[1]+cos(a)*.004, q[2]), (q[0]+o[0], q[1]+o[1], q[2])], [[0, 1, 2, 3]], "soil", "#5a3f2c")
    n = N3(b, 20, 10, 5); b.tube([(.088*cos(2*pi*i/n), .088*sin(2*pi*i/n), .085) for i in range(n)], .003, N3(b, 6, 4, 3), "panel", "#1d1e20", loop=True)
    for k in range(3): a = 2*pi*k/3; rod(b, (.088*cos(a), .088*sin(a), .085), (.115*cos(a), .115*sin(a), 0), .003, N3(b, 6, 4, 3), "panel", "#1d1e20")


pot("pot-point", "바닥이 뾰족한 흙그릇: 높이 0.40m, 쇠 받침, 빗금 무늬", [(.004, .020), (.040, .060), (.085, .130), (.115, .220), (.136, .320), (.148, .420)], ([(.148, .420), (.138, .421), (.126, .320), (.10, .22)], "#4a3325"), mat="plaster", color="#7f5b41", extra=_comb)
pot("pot-foot", "굽이 높은 회색 그릇과 뚜껑: 높이 0.24m", [(.070, 0), (.066, .010), (.048, .050), (.034, .090), (.040, .102), (.082, .132), (.092, .160), (.096, .164), (.094, .170), (.075, .192), (.030, .208), (.016, .212), (.022, .236), (0, .240)], None, mat="concrete", color="#74746f")


@P(O, "roof-end", "S", use="원점은 놓인 면, 무늬가 앞(+z)", smooth=40)
def _(b, l):
    """둥근 기와 끝: 여덟 잎 꽃 무늬(지어낸 무늬), 지름 0.16m, 받침 위"""
    c = "#6d6b66"; n = N3(b, 28, 16, 8)
    b.box(.09, .06, .012, mat="panel", color="#1d1e20", bevel=.002)
    with b.at((0, .012, .098), (84, 0, 0)):
        b.lathe([(.082, -.024), (.082, .010), (.076, .013), (.070, .012), (.067, .004), (0, .004)] if l < 2 else [(.082, -.024), (.080, .012), (0, .010)], n, mat="concrete", color=c, caps="bottom")
        if l < 2:
            for i in range(8): a = 2*pi*i/8; b.lathe([(.0135, .003), (.011, .009), (0, .0115)], N3(b, 8, 5), (.043*cos(a), .043*sin(a), 0), mat="concrete", color=c, caps="none")
            b.lathe([(.017, .003), (.015, .010), (0, .0125)], N3(b, 12, 6), mat="concrete", color=c, caps="none")


@P(O, "stone-set", "S", cast=False, use="돌연모 다섯 점과 받침. 원점은 놓인 면", smooth=20)
def _(b, l):
    """돌연모 한 벌: 주먹도끼, 갈돌칼, 화살촉 셋을 가는 철사로 받침(지어낸 모양)"""
    r = random.Random(5); b.box(.62, .20, .012, mat="fabric", color="#c9c2b2")
    def stone(x, w, h, t, c, jag):
        n = N3(b, 12, 7, 5); ring = []
        for i in range(n): a = 2*pi*i/n; k = 1+r.uniform(-jag, jag); ring.append((w/2*cos(a)*k*(1-.38*max(0, sin(a))), h/2*sin(a)*k))
        with b.at((x, 0, .020+h/2), (-16, 0, 0)): b.raw([(q[0], 0, q[1]) for q in ring]+[(q[0]*.45, -t/2, q[1]*.45) for q in ring]+[(q[0]*.45, t/2, q[1]*.45) for q in ring], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]+[[(i+1) % n, i, 2*n+i, 2*n+(i+1) % n] for i in range(n)]+[[n+i for i in range(n)], [2*n+i for i in range(n)][::-1]], "rock", c)
        if l < 2: rod(b, (x, .025, .010), (x, .008, .020+h*.35), .0015, 4, "stainless", STEEL)
    stone(-.23, .10, .155, .042, "#8b7d68", .07); stone(-.08, .055, .17, .012, "#5f6560", .03)
    for x, h in ((.05, .062), (.12, .07), (.19, .058)): stone(x, .024, h, .007, "#6c716f", .04)
    stone(.26, .05, .10, .03, "#7b6c58", .05)


@P(O, "bronze-set", "S", cast=False, use="청동 거울과 방울. 원점은 놓인 면", smooth=40)
def _(b, l):
    """청동 둥근 거울(동심원 무늬)과 방울 한 쌍: 푸른 녹이 오른 지어낸 모양"""
    c, c2 = "#5f7a68", "#7c7a55"; n = N3(b, 22, 14, 8); b.box(.10, .06, .012, (-.06, .01, 0), mat="panel", color="#1d1e20", bevel=.002)
    with b.at((-.06, .015, .105), (80, 0, 0)):
        L = [(.092, 0), (.092, .008)]+([(.088, .008), (.086, .004)]+[q for k in range(4) for q in ((.076-.017*k, .004), (.074-.017*k, .0065), (.070-.017*k, .0065), (.068-.017*k, .004))]+[(0, .004)] if l == 0 else [(.086, .004), (0, .004)]); b.lathe(L, n, mat="copper", color=c, caps="bottom", smooth=30)
        for s in (-1, 1): b.box(.012, .014, .010, (s*.016, 0, .003), mat="copper", color=c2)
    for x, s in ((.085, 1), (.150, .82)):
        b.lathe([(.024*s, 0), (.030*s, .018*s), (.026*s, .044*s), (.014*s, .058*s), (0, .060*s)], N3(b, 12, 8, 5), (x, 0, .001), mat="copper", color=c2 if s == 1 else c, caps="bottom"); b.tube([(x-.008*s, 0, .058*s), (x-.006*s, 0, .074*s), (x+.006*s, 0, .074*s), (x+.008*s, 0, .058*s)], .0022, 5, "copper", c) if l < 2 else None


@P(O, "table-tray", "M", tint="옻칠 #7a3a22(붉은 옻), #2c211b(검은 옻)", use="소반. 원점은 바닥", smooth=40)
def _(b, l):
    """여덟모 소반: 폭 0.44, 높이 0.29m, 굽은 다리 넷"""
    n = 8; R = .235
    b.lathe([(R*.93, .262), (R, .268), (R*1.01, .290), (R*.975, .291), (R*.955, .276), (0, .275)] if l < 2 else [(R*.95, .262), (R, .290), (0, .276)], n, start=22.5, mat="wood", color=TINT, caps="bottom", smooth=20)
    for k in range(4):
        with b.at((0, 0, 0), (0, 0, 45+90*k)):
            pts = [(.158, 0, .264), (.176, 0, .20), (.160, 0, .11), (.150, 0, .035), (.170, 0, .010)]; b.sweep([(-.014, -.009), (.014, -.009), (.014, .009), (-.014, .009)], spline(pts, 3) if l == 0 else pts, True, True, "wood", TINT, up=(0, 1, 0))
        if l < 2:
            with b.at((0, 0, 0), (0, 0, 90*k)): b.box(.225, .010, .034, (0, -.121, .226), mat="wood", color=TINT); b.box(.215, .010, .012, (0, -.112, .055), mat="wood", color=TINT)


@P(O, "chest-wood", "M", tint="나무 #6b3f26(느티), #7f5232(오동)", use="반닫이. 등을 벽에(뒤쪽 -z)", smooth=30)
def _(b, l):
    """반닫이: 0.92 x 0.44 x 0.78m, 앞판 위 절반이 열리고 무쇠 장석"""
    w, d, h = .92, .44, .68; z = .10
    for s in (-1, 1): b.box(.06, d, .10, (s*(w/2-.05), 0, 0), mat="wood", color=TINT, bevel=.003)
    b.box(w-.16, .02, .05, (0, -d/2+.02, .05), mat="wood", color=TINT, open="+z"); b.box(w, d, h, (0, 0, z), mat="wood", color=TINT, bevel=.003); b.box(w+.03, d+.02, .022, (0, 0, z+h), mat="wood", color=TINT, bevel=.004)
    if l < 2:
        y = -d/2-.0012; I = dict(mat="iron", color="#2d2c2b"); b.quad((-w/2+.02, y+.0006, z+h*.50), (w/2-.02, y+.0006, z+h*.50), (w/2-.02, y+.0006, z+h*.505), (-w/2+.02, y+.0006, z+h*.505), "dark", "#1a100a")
        for x in (-.27, 0, .27): b.box(.06, .0025, .11, (x, y, z+h*.42), open="+y", **I); b.box(.10, .0025, .030, (x, y, z+h*.49), open="+y", **I)
        b.box(.15, .003, .13, (0, y, z+h-.14), open="+y", **I); b.box(.075, .022, .022, (0, y-.010, z+h-.10), mat="iron", color="#4a4947", bevel=.003)
        for x in (-1, 1):
            for zz in (z+.004, z+h-.074): b.box(.075, .0025, .070, (x*(w/2-.038), y, zz), open="+y", **I); b.box(.0025, .070, .070, (x*(w/2+.001), -d/2+.034, zz), **I)
        for x in (-.30, .30): b.tube(spline([(x-.05, y-.002, z+h*.24), (x-.045, y-.012, z+h*.17), (x+.045, y-.012, z+h*.17), (x+.05, y-.002, z+h*.24)], 3) if l == 0 else [(x-.05, y, z+h*.24), (x-.04, y-.01, z+h*.17), (x+.04, y-.01, z+h*.17), (x+.05, y, z+h*.24)], .0045, N3(b, 6, 4), **I)


@P(O, "robe", "M", tint="옷감 #e9e6da(흰 모시), #35506f(쪽빛), #6d2f3a(자주)", use="횃대에 두 팔을 벌려 건 옛 겉옷. 원점은 바닥", smooth=70)
def _(b, l):
    """횃대에 건 넓은 소매 겉옷: 팔 벌린 폭 1.7, 길이 1.25m(지어낸 옷)"""
    n = N3(b, 18, 9, 5); W = .85; zt = 1.62
    for s in (-1, 1):  # 받침
        b.box(.05, .30, .035, (s*.92, 0, 0), mat="wood", color="#2a201a", bevel=.004) if l < 2 else None; b.box(.028, .028, 1.66, (s*.92, 0, .03), mat="wood", color="#2a201a", open="-z")
    rod(b, (-.98, 0, zt), (.98, 0, zt), .012, N3(b, 8, 5, 4), "wood", "#2a201a")
    low = curve([(0, .40), (.26, .40), (.30, 1.10), (.42, 1.10), (.80, 1.02), (.85, 1.06)])
    for f in (-1, 1):  # 앞판과 뒤판
        V = []; m = N3(b, 5, 3, 2)
        for i in range(2*n+1):
            x = -W+W*i/n; ax = abs(x); zl = .38 if ax < .30 else 1.16-.12*min(1, (ax-.30)/.45); fold = .010*sin(x*34)+.006*sin(x*71+1)
            for j in range(m+1): t = j/m; V.append((x*(1+.05*(1-t)*(ax < .30)), f*(.016+.020*(1-t))+fold*(1-t)*(1 if ax < .32 else .6), zl+(zt+.012-zl)*t))
        F = [[i*(m+1)+j, (i+1)*(m+1)+j, (i+1)*(m+1)+j+1, i*(m+1)+j+1] for i in range(2*n) for j in range(m)]; b.raw(V, F if f < 0 else [q[::-1] for q in F], "fabric", TINT, 70)
    if l < 2:  # 깃과 고름
        for s, x1 in ((-1, .13), (1, -.03)): bar(b, (s*.07, -.040, zt+.004), (x1, -.050, 1.08), .055, .006, "fabric", "#f4f2ea", (0, -1, 0))
        bar(b, (.10, -.052, 1.12), (.16, -.056, .62), .045, .003, "fabric", "@#c9c9c9", (0, -1, 0)); bar(b, (.12, -.050, 1.12), (.07, -.056, .70), .045, .003, "fabric", "@#c9c9c9", (0, -1, 0))


@P(O, "hat-gat", "S", cast=False, use="갓과 받침. 원점은 놓인 면", smooth=50)
def _(b, l):
    """검은 갓: 챙 지름 0.36m, 대우 높이 0.13m, 나무 받침"""
    n = N3(b, 26, 14, 8); b.lathe([(.055, 0), (.055, .010), (.014, .018), (.012, .15), (.05, .16)], N3(b, 14, 8, 5), mat="wood", color="#7b5636", caps="both")
    c = "#17171a"; b.lathe([(.180, .150), (.120, .158), (.078, .166), (.070, .172), (.062, .298), (0, .301)], n, mat="fabric", color=c, caps="none", smooth=40); b.lathe([(.074, .160), (.120, .154), (.180, .1485)][::1], n, mat="fabric", color=c, caps="none", smooth=40)
    if l < 2: b.lathe([(.0715, .172), (.0690, .190)], n, mat="fabric", color="#2c2c31", caps="none")


@P(O, "basket", "S", tint="#b08c56(버들), #8a6a3e(칡)", use="원점은 바닥", smooth=40)
def _(b, l):
    """둥근 바구니: 지름 0.42, 높이 0.20m, 엮은 줄"""
    n = N3(b, 24, 14, 8); k = N3(b, 5, 3, 2); L = [(.15, 0)]
    for i in range(k): z0, z1 = .20*i/k, .20*(i+1)/k; r = lambda z: .165+.045*sin(min(1, z/.2)*1.5); L += [(r(z0)+.004, z0+(z1-z0)*.3), (r(z1)+.004, z0+(z1-z0)*.75), (r(z1), z1)] if l == 0 else [(r(z1), z1)]
    b.lathe(L, n, mat="wood", color=TINT, caps="bottom", smooth=30); b.lathe([(.205, .20), (.150, .012), (0, .010)], n, mat="wood", color="@#8d8d8d", caps="none")
    b.tube([(.209*cos(2*pi*i/n), .209*sin(2*pi*i/n), .200) for i in range(n)], .008, N3(b, 6, 4, 3), "wood", TINT, loop=True)


@P(O, "stone-figure", "L", use="비바람에 닳은 돌사람(지어낸 모양). 원점은 바닥, 앞이 +z", smooth=60)
def _(b, l):
    """돌사람: 높이 1.25m, 두 손을 앞에 모은 둥근 돌조각"""
    n = N3(b, 18, 10, 7); r = random.Random(8); c = "#a29c8f"
    S = curve([(0, (.200, .150)), (.10, (.205, .155)), (.40, (.190, .140)), (.62, (.215, .145)), (.74, (.205, .135)), (.80, (.115, .100)), (.84, (.118, .118)), (.93, (.128, .130)), (1.02, (.118, .122)), (1.08, (.080, .085)), (1.10, (.010, .010))]); m = N3(b, 24, 12, 8); V = []
    for j in range(m+1):
        z = 1.10*j/m; a_, d_ = (float(q) for q in S(z))
        for i in range(n):
            a = 2*pi*i/n; k = 1+.010*sin(a*3+z*9)+.006*sin(a*7-z*17); x, y = a_*cos(a)*k, d_*sin(a)*k; fr = max(0, -sin(a))
            if .52 < z < .66: y -= fr**4*.045*(1-abs(z-.59)/.07)   # 모은 두 손
            if .88 < z < 1.02 and l == 0:
                y -= .020*math.exp(-((x/.014)**2+((z-.945)/.030)**2)) if y < 0 else 0
                for s in (-1, 1): y += .010*math.exp(-(((x-s*.044)/.020)**2+((z-.970)/.012)**2)) if y < 0 else 0
            V.append((x, y, z))
    b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(m) for i in range(n)]+[[m*n+i for i in range(n)]], "rock", c, 60); b.lathe([(.145, 1.055), (.150, 1.075), (.105, 1.13), (.088, 1.20), (0, 1.22)] if l < 2 else [(.14, 1.06), (.09, 1.2), (0, 1.21)], n, mat="rock", color=c, caps="none")


@P(O, "pebbles", "L", cast=False, use="흰 자갈밭 1 x 1m 한 장. 이어 놓고 yaw 를 90도씩 돌린다", smooth=60)
def _(b, l):
    """흰 자갈밭 1 x 1m"""
    r = random.Random(3); b.quad((-.5, -.5, .010), (.5, -.5, .010), (.5, .5, .010), (-.5, .5, .010), "plaster", "#cfccc4")
    k = (12, 8, 4)[l]
    for i in range(k):
        for j in range(k):
            s = (.026, .040, .085)[l]*r.uniform(.75, 1.2); x, y = (i+.5)/k-.5+r.uniform(-.3, .3)/k, (j+.5)/k-.5+r.uniform(-.3, .3)/k; g = r.choice(["#e6e4dd", "#dcd9d0", "#efeee9", "#c9c6bd"])
            with b.at((x, y, .010+s*.12), (r.uniform(-12, 12), r.uniform(-12, 12), r.uniform(0, 360)), (1, r.uniform(.65, .95), .55)): b.lathe([(s, s*.05), (s*.70, s*.72), (0, s*.92)] if l == 0 else [(s, 0), (0, s*.9)], (6, 5, 4)[l], mat="granite", color=g, caps="none", smooth=80)


# ═════════ 미술관 ═════════
GLS = "#d6e6e2"
def _disc(b, x, z, ax, y=0):
    """유리를 붙드는 둥근 고정쇠(지름 6cm, 앞뒤 받침)"""
    b.anchor(ax); n = N3(b, 16, 8, 5)
    b.lathe([(.030, 0), (.030, .008), (.026, .011), (0, .011)] if b.lod == 0 else [(.030, 0), (.029, .010), (0, .011)], n, (x, y-.006, z), (90, 0, 0), "stainless", STEEL, "none", smooth=40)
    if b.lod < 2: b.cyl(.021, .055, (x, y+.061, z), (90, 0, 0), "stainless", "#a9adaf", N3(b, 12, 6), caps="none")
    b.anchor()


@P(G, "rail-glass", "S", nominal=(1.25, .1, .1), stretch="x", ground=False, use="유리 난간 한 칸(1.0~1.4m). 원점은 바닥면 높이의 바닥판 끝 선, 앞(+z)이 빈 곳 쪽. 유리는 바닥 위 1.08, 아래 0.42m 까지 내려온다", smooth=40)
def _(b, l):
    """유리 난간: 12mm 유리, 둥근 고정쇠 네 개, 안쪽 스테인리스 손잡이(높이 0.92)"""
    y = -.066; an = lambda z: None
    strip(b, .004, -.004, y, -.42, 1.08, 0, 1, mat="clear", color=GLS)
    if l < 2:
        ext(b, [(y-.006, 1.078), (y+.006, 1.078), (y+.006, 1.083), (y-.006, 1.083)], "x", .004, -.004, (0, 0, .5), (1, 0, .5), "glass", "#8fb3aa")
        for a, s in ((0, 1), (1, -1)): b.anchor(a); b.box(.004, .012, 1.50, (s*.004, y, -.42), mat="glass", color="#8fb3aa", open="+z-z"); b.anchor()
    for a, s in ((0, 1), (1, -1)):
        for z in (-.09, -.32): _disc(b, s*.22, z, a, y)
        if l < 2:  # 손잡이 받침
            b.anchor(a); b.lathe([(.018, 0), (.018, .006), (0, .006)], N3(b, 12, 6), (s*.22, y+.012, .86), (-90, 0, 0), "stainless", STEEL, "none"); b.tube([(s*.22, y+.012, .86), (s*.22, y+.060, .862), (s*.22, y+.066, .90)], .006, N3(b, 6, 4), "stainless", STEEL, caps=False); b.anchor()
    n = N3(b, 12, 7, 4); ext(b, [(y+.066+.020*cos(2*pi*i/n), .920+.020*sin(2*pi*i/n)) for i in range(n)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "stainless", STEEL, caps=False, smooth=60)


def _slope(b, l, k):
    """비스듬한 유리 난간 한 칸(가로 1.0m 에 k m 오른다)"""
    y = -.066; w = .4975
    b.raw([(-w, y, -w*k-.36), (w, y, w*k-.36), (w, y, w*k+1.02), (-w, y, -w*k+1.02)], [[0, 1, 2, 3]], "clear", GLS)
    if l < 2:
        bar(b, (-w, y, -w*k+1.022), (w, y, w*k+1.022), .012, .005, "glass", "#8fb3aa"); [b.box(.004, .012, 1.38, (s*w, y, s*w*k-.36), mat="glass", color="#8fb3aa", open="+z-z") for s in (-1, 1)]
    for s in (-1, 1):
        x = s*.25
        for z in (-.07, -.27): _disc(b, x, x*k+z, .5, y)
        if l < 2: b.lathe([(.018, 0), (.018, .006), (0, .006)], N3(b, 12, 6), (x, y+.012, x*k+.80), (-90, 0, 0), "stainless", STEEL, "none"); b.tube([(x, y+.012, x*k+.80), (x, y+.060, x*k+.802), (x, y+.066, x*k+.84)], .006, N3(b, 6, 4), "stainless", STEEL, caps=False)
    rod(b, (-.5, y+.066, -.5*k+.86), (.5, y+.066, .5*k+.86), .020, N3(b, 12, 7, 4), "stainless", STEEL, False)


@P(G, "rail-glass-slope", "S", ground=False, use="계단 옆 유리 난간 한 칸: 가로 1.0m 에 0.66m 오른다(오른쪽 +x 로 갈수록 위). size [가로, 오름/0.66, 1]. 원점은 가운데 디딤 코 선, 앞(+z)이 빈 곳", smooth=40)
def _(b, l):
    """계단 유리 난간 한 칸: 비스듬한 유리, 둥근 고정쇠, 손잡이"""
    _slope(b, l, .66)


@P(G, "rail-glass-fall", "S", ground=False, use="rail-glass-slope 의 반대쪽: 오른쪽(+x)으로 갈수록 내려간다. 계단의 다른 쪽 옆에 쓴다", smooth=40)
def _(b, l):
    """계단 유리 난간 한 칸(내려가는 쪽)"""
    _slope(b, l, -.66)


@P(G, "rail-ramp", "S", ground=False, use="완만한 나무 계단 옆 유리 난간: 가로 1.0m 에 0.40m 오른다. 쓰는 법은 rail-glass-slope 와 같다(size [가로, 오름/0.40, 1])", smooth=40)
def _(b, l):
    """완만한 유리 난간 한 칸"""
    _slope(b, l, .40)


@P(G, "rail-ramp-fall", "S", ground=False, use="rail-ramp 의 반대쪽: 오른쪽(+x)으로 갈수록 내려간다", smooth=40)
def _(b, l):
    """완만한 유리 난간 한 칸(내려가는 쪽)"""
    _slope(b, l, -.40)


@P(G, "glass-wall", "XS", nominal=(1.25, 4., .1), stretch="xy", ground=False, use="바닥에서 천장까지 유리벽 한 칸(size [폭, 높이]). 틀 없이 세로 틈만. 아래 흰 턱 9cm", smooth=30)
def _(b, l):
    """통유리 칸막이 한 칸: 맑은 유리, 옅은 녹색 옆면, 흰 턱"""
    A = lambda x, z: (x, z, .5); b.raw([(.005, 0, .09), (-.005, 0, .09), (-.005, 0, -.02), (.005, 0, -.02)], [[0, 1, 2, 3]], "clear", GLS, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    if l < 2:
        for a, s in ((0, 1), (1, -1)): w = .0035; b.raw([(s*.005-w, -.006, .09), (s*.005+w, -.006, .09), (s*.005+w, .006, .09), (s*.005-w, .006, .09), (s*.005-w, -.006, -.02), (s*.005+w, -.006, -.02), (s*.005+w, .006, -.02), (s*.005-w, .006, -.02)], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], "glass", "#93b5ad", anchors=[A(a, 0)]*4+[A(a, 1)]*4)
    ext(b, [(-.045, 0), (.045, 0), (.045, .09), (-.045, .09)], "x", 0, 0, A(0, 0), A(1, 0), "panel", "#eceae5"); ext(b, [(-.02, -.022), (.02, -.022), (.02, 0), (-.02, 0)], "x", 0, 0, A(0, 1), A(1, 1), "stainless", "#a9adaf") if l < 2 else None


@P(G, "counter-show", "M", nominal=(6., .1, .1), stretch="x", tint="앞면 #e3e4e1(흰 회색)", use="안내대 겸 진열대. 앞(+z)이 손님 쪽. 길이 size[0], 높이 1.05, 깊이 0.72", smooth=30)
def _(b, l):
    """긴 안내대: 흰 회색 앞판, 위쪽 0.3m 유리 진열 띠, 안쪽 등"""
    D = .72; f = -D/2; A0, A1 = (0, 0, .5), (1, 0, .5)
    if l < 2: ext(b, [(f+.05, 0), (D/2-.05, 0), (D/2-.05, .09), (f+.05, .09)], "x", .05, -.05, A0, A1, "dark", "#1f2021")
    ext(b, [(f, .085 if l < 2 else 0), (D/2, .085 if l < 2 else 0), (D/2, .72), (f, .72)], "x", 0, 0, A0, A1, "panel", TINT)
    if l == 0:
        for i in range(1, 5): b.anchor(i/5); b.quad((-.002, f-.0008, .09), (.002, f-.0008, .09), (.002, f-.0008, .715), (-.002, f-.0008, .715), "dark", "#6d6f6e"); b.anchor()
    ext(b, [(f+.10, .72), (D/2, .72), (D/2, 1.02), (f+.10, 1.02)], "x", .02, -.02, A0, A1, "panel", "#d7d7d3")
    ext(b, [(f+.02, 1.02), (D/2+.01, 1.02), (D/2+.01, 1.05), (f+.02, 1.05)] if l else [(f+.022, 1.02), (D/2+.01, 1.02), (D/2+.01, 1.048), (D/2+.008, 1.05), (f+.022, 1.05), (f+.02, 1.048)], "x", 0, 0, A0, A1, "panel", "#eeeeea")
    strip(b, .01, -.01, f+.012, .72, 1.02, 0, 1, mat="clear", color=GLS)
    if l < 2: b.raw([(.03, f+.03, 1.018), (.03, f+.06, 1.018), (-.03, f+.06, 1.018), (-.03, f+.03, 1.018)], [[0, 1, 2, 3]], "lamp", "#fff6ea", anchors=[A0, A0, A1, A1])


@P(G, "shelf-glass", "M", nominal=(1.2, .1, .1), stretch="x", tint="뒷판 #eceae4(흰)", use="바닥에서 천장까지 유리 선반 한 칸(높이 3.9m, 깊이 0.38). 등을 벽에(원점은 뒷면 바닥). 선반은 y 0.45+0.56*i(i 0~5)", smooth=30)
def _(b, l):
    """유리 선반 진열장 한 칸: 세로 철살 둘, 유리 선반 여섯, 위아래 등"""
    H = 3.9; D = .38; A0, A1 = (0, 0, .5), (1, 0, .5)
    b.raw([(0, -.012, 0), (0, -.012, 0), (0, -.012, H), (0, -.012, H)], [[0, 1, 2, 3]], "panel", TINT, anchors=[A0, A1, A1, A0]); ext(b, [(-D, 0), (0, 0), (0, .12), (-D, .12)], "x", 0, 0, A0, A1, "panel", "#dddcd7")
    for a, s in ((0, 1), (1, -1)):
        b.anchor(a); b.box(.020, .034, H, (s*.012, -.030, 0), mat="panel", color="#55585a", open="+y+z-z"); b.anchor()
    for i in range(6):
        z = .45+.56*i; b.raw([(.02, -D, z), (-.02, -D, z), (-.02, -.03, z), (.02, -.03, z)], [[0, 1, 2, 3]], "clear", GLS, anchors=[A0, A1, A1, A0])
        ext(b, [(-D, z-.010), (-D+.003, z-.010), (-D+.003, z), (-D, z)], "x", .02, -.02, A0, A1, "glass", "#9cc0b7") if l < 2 else None
        if l < 2:
            for a, s in ((0, 1), (1, -1)): b.anchor(a); b.raw([(s*.012, -.03, z-.010), (s*.012, -D+.05, z-.010), (s*.012, -.03, z-.055)], [[0, 1, 2]], "panel", "#55585a"); b.raw([(s*.012, -.03, z-.010), (s*.012, -D+.05, z-.010), (s*.012, -.03, z-.055)], [[2, 1, 0]], "panel", "#55585a"); b.anchor()
    b.raw([(.03, -.06, H-.004), (.03, -.03, H-.004), (-.03, -.03, H-.004), (-.03, -.06, H-.004)], [[0, 1, 2, 3]], "lamp", "#fff6ea", anchors=[A0, A0, A1, A1])


@P(G, "beam-h", "XS", nominal=(3., .1, .1), stretch="x", ground=False, tint="#eceae4(흰 칠), #8d9194(회색)", use="H 형강 0.25 x 0.25m. 가운데가 원점, 길이 size[0]. 기둥과 사선은 q 로 돌린다", smooth=30)
def _(b, l):
    """드러난 철골: H 형강 250 x 250, 두께 9~14mm"""
    h, f, w = .125, .014, .0045
    P_ = [(-h, -h), (h, -h), (h, -h+f), (w, -h+f), (w, h-f), (h, h-f), (h, h), (-h, h), (-h, h-f), (-w, h-f), (-w, -h+f), (-h, -h+f)] if l < 2 else [(-h, -h), (h, -h), (h, h), (-h, h)]
    ext(b, P_, "x", 0, 0, (0, 0, .5), (1, 0, .5), "panel", TINT)


@P(G, "seat-floor", "S", tint="방석 #1d1e20(검정)", use="단 위에 놓는 다리 없는 등받이 의자. 앞이 +z", smooth=60)
def _(b, l):
    """다리 없는 좌식 의자: 0.46 x 0.52 x 0.40m, 접히는 등받이"""
    cushion(b, .46, .46, .060, (0, -.02, 0), r=.04, n=2, crown=.010)
    with b.at((0, .20, .030), (72, 0, 0)): cushion(b, .44, .44, .055, (0, .20, -.02), r=.05, n=2, crown=.010)


@P(G, "desk-small", "S", tint="상판 #b98a5c(나무)", use="전시 안내 나무 책상 1.0 x 0.5m", smooth=30)
def _(b, l):
    """작은 나무 책상: 상판 22mm, 네모 다리 40mm"""
    slab(b, 1.0, .5, .022, (0, 0, .708), r=.003, n=1, color="@#ffffff", edge="@#d0d0d0")
    for sx in (-1, 1):
        for sy in (-1, 1): b.box(.040, .040, .708, (sx*.47, sy*.22, 0), mat="wood", color="@#e6e6e6", open="+z", bevel=.002)
    if l < 2:
        for sy in (-1, 1): b.box(.90, .020, .060, (0, sy*.22, .648), mat="wood", color="@#e6e6e6", open="+z")
        for sx in (-1, 1): b.box(.020, .40, .060, (sx*.47, 0, .648), mat="wood", color="@#e6e6e6", open="+z")


@P(G, "plinth-boat", "S", tint="#f1f0ec(흰)", use="타원 접시 모양 낮은 받침. 원점은 바닥, 물건은 y 0.45", smooth=50)
def _(b, l):
    """배 모양 흰 받침: 위 1.10 x 0.62, 아래 0.62 x 0.34, 높이 0.45m"""
    n = N3(b, 36, 18, 10)
    with b.at((0, 0, 0), (0, 0, 0), (1, .565, 1)): b.lathe([(.31, 0), (.55, .438), (.545, .450), (0, .450)] if l < 2 else [(.31, 0), (.55, .45), (0, .45)], n, mat="panel", color=TINT, caps="none", smooth=30)


# ═════════ 풍산마당 로비 ═════════
@P(G, "lamp-post", "S", nominal=(.1, 1.7, .1), stretch="xy", use="검은 기둥등. 높이 size[1] 1.0~2.2m, 위 0.35m 가 빛난다", smooth=50)
def _(b, l):
    """바닥에 볼트로 선 검은 기둥등: 지름 0.13m"""
    n = N3(b, 20, 12, 7); r = .065; BL = "#1b1c1e"
    def ring(L, mat, color, caps="none"):
        V, A, F = [], [], []; k = len(L)
        for rr, z, a in L: V += [(rr*cos(2*pi*i/n), rr*sin(2*pi*i/n), z) for i in range(n)]; A += [(.5, a, .5)]*n
        F = [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(k-1) for i in range(n)]
        if caps == "top": F.append([(k-1)*n+i for i in range(n)])
        b.raw(V, F, mat, color, 50, anchors=A)
    ring([(r, .012, 0), (r, -.375, 1)], "panel", BL); ring([(r*.94, -.375, 1), (r*.94, -.045, 1)], "lamp", "#fff7ea"); ring([(r, -.045, 1), (r, -.004, 1), (r-.004, 0, 1)], "panel", BL, "top")
    if l < 2:
        ring([(r, -.375, 1), (r*.94, -.372, 1)], "panel", BL); b.lathe([(.115, 0), (.115, .010), (.112, .012), (.065, .012)], n, mat="panel", color=BL, caps="none")
        for i in range(4): a = pi/4+i*pi/2; b.lathe([(.011, 0), (.010, .009), (0, .010)], 6, (.092*cos(a), .092*sin(a), .012), mat="stainless", color="#8f9497", caps="none")


@P(G, "uplight", "XS", cast=False, use="바닥에 묻은 둥근 상향등. 원점은 바닥 면", smooth=40)
def _(b, l):
    """바닥 매입 상향등: 지름 0.18m 스테인리스 테"""
    n = N3(b, 22, 12, 7); b.lathe([(.090, 0), (.088, .003), (.070, .004)], n, mat="stainless", color=STEEL, caps="none"); b.lathe([(.070, .0035), (0, .0038)], n, mat="lamp", color="#fff4e2", caps="none")


@P(G, "pull-long", "XS", nominal=(.1, 1.4, .1), stretch="xy", ground="wall", cast=False, use="유리문의 긴 세로 손잡이. 원점은 문 면, 아래 끝. 길이 size[1]", smooth=50)
def _(b, l):
    """긴 세로 봉 손잡이: 지름 32mm 스테인리스"""
    n = N3(b, 12, 7, 4); b.raw([(.016*cos(2*pi*i/n), -.055+.016*sin(2*pi*i/n), 0) for i in range(n)]*2, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]+[[n+i for i in range(n)], [i for i in range(n)][::-1]], "stainless", STEEL, 50, anchors=[(.5, 0, .5)]*n+[(.5, 1, .5)]*n)
    for a, z in ((0, .16), (1, -.16)): b.anchor(.5, a); b.cyl(.009, .045, (0, 0, z), (90, 0, 0), "stainless", STEEL, N3(b, 8, 5, 3), caps="none"); b.anchor()


if __name__ == "__main__":
    import in_stage
    args = [a for a in sys.argv[1:] if not a.startswith("-")]; fams = [a for a in args if a in GROUPS]; ids = [a for a in args if a not in GROUPS]; show = "--preview" in sys.argv; sys.argv = sys.argv[:1]; bad = 0
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/ishow/kit"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    for fam in fams or list(GROUPS):
        kitlib.PARTS[:] = [p for p in GROUPS[fam] if not ids or p.id in ids]
        if not kitlib.PARTS: continue
        at = in_show_atlas.draw(fam, kitlib.OUT) if fam in ATLAS else None
        try: build(fam, nominal=NOMINAL, preview=show, extra={"atlas": os.path.basename(at)} if at else None)
        except SystemExit: bad = 1
    sys.exit(bad)

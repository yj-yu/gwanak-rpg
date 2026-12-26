"""옥상 설비 묶음(kit/roof.kit.gz). 실행: /opt/blender/venv/bin/python tools/blender/kit/roof.py [부품id ...] [--nopreview]

관악캠퍼스는 비탈이라 위쪽 길, 계단, 다른 건물에서 아래 건물 옥상이 보인다. 늘 60m 넘게 떨어져 보므로 멀리 단계(2)의 윤곽과 색을 먼저 맞추고,
가까이 단계는 드론, 옥상 정원, 옥상 문으로 올라갔을 때를 위한 것이라 삼각형을 아낀다.
치수는 국내에서 흔한 기종 크기(실외기 0.93 x 0.765 x 1.69, 태양광 모듈 1.13 x 2.28, 스테인리스 물탱크 판 1.0)를 따랐다. 특정 상표를 본뜨지 않는다.
늘어나는 부품의 크기는 놓을 때 size=[가로, 높이, 깊이] 로 준다. 놓는 규칙은 kit-roof.js, 자리는 kit/roof-layout.json."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *

IVORY, WHITE, GREY, GALV, ALU = "#dddbd1", "#e6e6e1", "#b9bcba", "#b4b9ba", "#c3c8ca"
WELL, FIN, GUARD, STEEL = "#1e2123", "#5d6365", "#c9ccca", "#8b9194"
CONC, RUBBER, PVC, FOIL = "#b3b0a8", "#2a2b2c", "#d9dbd8", "#c4c9cb"


# ── 거드는 함수 ─────────────────────────
def pick(lod, *v): return v[lod]


def rod(b, a, c, r, n=6, mat="galv", color=GALV, caps=True): b.tube([a, c], r, n, mat, color, caps=caps, smooth=70)


def ring(b, ro, ri, z, n, mat, color, at=(0, 0, 0), rot=(0, 0, 0)): b.lathe([(ro, z), (ri, z)], n, at, rot, mat, color, "none")


def disc(b, r, z, n, col="#363a3c", mat="dark"): b.raw([(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), z) for i in range(n)], [list(range(n))], mat, col)


def fan(b, r, blades=5, col=None, n0=18, rich=True):
    """위(+Z)를 보는 환풍기: 어두운 우물, 날개, 보호망. n0 는 가까이 단계 둘레 칸 수"""
    lod = b.lod; n = pick(lod, n0, min(10, n0), 8)
    if lod == 2: disc(b, r, 0, 8, col or "#363a3c"); return
    b.lathe([(r, 0), (0, 0)], n, mat="dark", color=col or pick(lod, WELL, "#2b2f31"), caps="none")
    if lod == 0:
        for k in range(blades if rich else 0):
            a = 2*math.pi*k/blades; V = []
            for q in (.18, .93):
                for t, z in ((-.34, .012), (.0, .035), (.34, .055)): V.append((r*q*math.cos(a+t*(1.25-q*.5)), r*q*math.sin(a+t*(1.25-q*.5)), z))
            b.raw(V, [[0, 3, 4, 1], [1, 4, 5, 2]], "plastic", "#3f4447")
        b.cyl(r*.17, .05, (0, 0, .02), mat="plastic", color="#2c2f31", n=10, smooth=70)
        for q in (.40, .72): ring(b, r*q+.005, r*q-.005, .085, n, "galv", GUARD)
        for k in range(6 if rich else 4):
            a = 2*math.pi*k/(6 if rich else 4); c, s = math.cos(a), math.sin(a); w = .004
            b.quad((-s*w, c*w, .083), (s*w, -c*w, .083), (r*c+s*w, r*s-c*w, .083), (r*c-s*w, r*s+c*w, .083), "galv", GUARD)
    else:
        ring(b, r*.64, r*.50, .03, n, "galv", "#7f8587")


def grille(b, w, h, n, at, rot=(0, 0, 0), col=FIN, bar=GUARD, frame=0):
    """앞(-Y)을 보는 핀 면: 어두운 판과 얇은 가로 보호망. at 은 밑변 가운데"""
    with b.at(at, rot):
        b.quad((-w/2, 0, 0), (w/2, 0, 0), (w/2, 0, h), (-w/2, 0, h), "dark", col)
        if b.lod == 0:
            for i in range(n):
                z = h*(i+.5)/n; b.quad((-w/2, -.012, z-.006), (w/2, -.012, z-.006), (w/2, -.012, z+.006), (-w/2, -.012, z+.006), "galv", bar)


def slats(b, w, h, n, at, rot=(0, 0, 0), d=.06, mat="paint", color=WHITE, back="#3b4043", tilt=.7):
    """비늘살: 어두운 뒷면과 기운 살. 멀리 단계는 줄무늬 색을 섞은 면 하나"""
    with b.at(at, rot):
        if b.lod == 2:
            m = srgb(color)*.88+srgb(back)*.12; b.quad((-w/2, -d*.4, 0), (w/2, -d*.4, 0), (w/2, -d*.4, h), (-w/2, -d*.4, h), mat, m); return
        n = n if b.lod == 0 else max(2, n//2); b.quad((-w/2, 0, 0), (w/2, 0, 0), (w/2, 0, h), (-w/2, 0, h), "dark", back); s = h/n
        for i in range(n):
            z = s*(i+.12); b.quad((-w/2, -d, z), (w/2, -d, z), (w/2, -.004, z+s*tilt), (-w/2, -.004, z+s*tilt), mat, color)
            if b.lod == 0: b.quad((-w/2, -.004, z+s*tilt-.004), (w/2, -.004, z+s*tilt-.004), (w/2, -d, z-.004), (-w/2, -d, z-.004), mat, color)


def abox(b, X, Y, Z, mat="paint", color=GREY, bevel=0, open="", smooth=None):
    """늘어나는 상자. X, Y, Z 는 ((붙는 자리, 떨어진 거리), (붙는 자리, 떨어진 거리)). 예) X=((0,-.02),(1,.02)) 는 양 끝에서 2cm 씩 내민다"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bv = .2
    if open:
        ax = {"x": 0, "y": 1, "z": 2}; bm.faces.ensure_lookup_table()
        kill = [f for f in bm.faces for i in range(0, len(open), 2) if f.normal[ax[open[i+1]]]*(1 if open[i] == "+" else -1) > .9]
        bmesh.ops.delete(bm, geom=list(set(kill)), context="FACES")
    if bevel and b.lod < 2: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bv, segments=1, profile=.5, affect="EDGES", clamp_overlap=True)
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); V = []; A = []
    for v in bm.verts:
        p = []; a = []
        for c, ((a0, o0), (a1, o1)) in zip(v.co, (X, Y, Z)):
            if c < 0: a.append(a0); p.append(o0+(c+.5)/bv*bevel)
            else: a.append(a1); p.append(o1-(.5-c)/bv*bevel)
        V.append(p); A.append((a[0], a[2], a[1]))
    b.raw(V, [[v.index for v in f.verts] for f in bm.faces], mat, color, smooth, anchors=A); bm.free()


def span(b, prof, mat="galv", color=GALV, i0=0, i1=0, caps=True, smooth=None, az=0, ay=.5, up=False):
    """가로로 늘어나는 막대. prof 는 (y, z) 단면(+X 에서 볼 때 반시계). up=True 면 세로로 늘어나고 prof 는 (x, y)"""
    k = len(prof); V = []; A = []
    for e, i in ((0, i0), (1, -i1)):
        for p, q in prof:
            if up: V.append((p, q, i)); A.append((.5, e, .5))
            else: V.append((i, p, q)); A.append((e, az, ay))
    F = [[j, (j+1) % k, k+(j+1) % k, k+j] for j in range(k)]
    if caps: F += [list(range(k))[::-1], [k+j for j in range(k)]]
    b.raw(V, F, mat, color, smooth, anchors=A)


def circ(r, n, y=0, z=0, a0=0): return [(y+r*math.cos(a0+2*math.pi*i/n), z+r*math.sin(a0+2*math.pi*i/n)) for i in range(n)]
def rect(w, h, y=0, z=0): return [(y-w/2, z), (y+w/2, z), (y+w/2, z+h), (y-w/2, z+h)]


def insul_pair(b, path, r=.028):
    """실외기에서 나오는 보온 배관 두 줄"""
    if b.lod == 2: return
    n = pick(b.lod, 7, 5, 3); b.tube(path, r, n, "fabric", "#e4e2da", smooth=80); b.tube([(x+r*1.1, y+r*1.3, z) for x, y, z in path], r*.62, n, "fabric", "#3a3b3c", smooth=80)


# ── 1. 냉난방 ─────────────────────────
def side_unit(b, W, D, H, fans, r):
    lod = b.lod; z0 = .11
    if lod == 2:  # 몸통, 팬 자리, 뒤와 옆의 어두운 핀 면
        b.box(W, D, H+z0, mat="paint", color=IVORY, open="-z")
        for i in range(fans):
            with b.at((-W*.12, -D/2-.03, z0+H*(i+.5)/fans), (90, 0, 0)): disc(b, r, 0, 8)
        grille(b, W*.78, H-.12, 6, (W*.04, D/2+.02, z0+.06), (0, 0, 180)); grille(b, D-.08, H-.12, 6, (-W/2-.02, 0, z0+.06), (0, 0, -90)); return
    for x in (-W*.32, W*.32): b.box(.11, D+.10, z0, (x, 0, 0), mat="concrete", color=CONC, bevel=.008 if lod == 0 else 0, open="-z")
    b.box(W, D, H, (0, 0, z0), mat="paint", color=IVORY, bevel=.014)
    for i in range(fans):
        with b.at((-W*.12, -D/2-.004, z0+H*(i+.5)/fans), (90, 0, 0)):
            fan(b, r)
            if lod < 2: b.lathe([(r+.025, 0), (r+.022, .022), (r, .022)]+([(r, .002)] if lod == 0 else []), pick(lod, 18, 10, 8), mat="plastic", color=IVORY, caps="none", smooth=60)
    if lod == 0:  # 오른쪽 배관 덮개, 이음새, 손잡이
        b.quad((W*.325, -D/2-.002, z0+.03), (W*.33, -D/2-.002, z0+.03), (W*.33, -D/2-.002, z0+H-.03), (W*.325, -D/2-.002, z0+H-.03), "dark", "#8f8d86")
        b.box(.10, .012, .035, (W*.41, -D/2-.006, z0+H*.62), mat="plastic", color="#8f8e88"); b.box(.012, .16, .20, (W/2+.006, .02, z0+.05), mat="paint", color="#cfcdc4")
    grille(b, W*.78, H-.12, 6, (W*.04, D/2+.003, z0+.06), (0, 0, 180)); grille(b, D-.08, H-.12, 6, (-W/2-.003, 0, z0+.06), (0, 0, -90))
    insul_pair(b, [(W/2+.01, .02, z0+.12), (W/2+.09, .02, z0+.10), (W/2+.10, .06, .05), (W/2+.10, .42, .04)])


@part("ac-side1", size="S", tags="hvac")
def ac_side1(b, lod): side_unit(b, .87, .32, .70, 1, .235)


@part("ac-side2", size="S", tags="hvac")
def ac_side2(b, lod): side_unit(b, .95, .33, 1.38, 2, .26)


def top_unit(b, W, fans, r):
    lod = b.lod; D, H = .765, 1.50; z0 = .09
    if lod == 2:
        b.box(W, D, H+z0, mat="paint", color=IVORY, open="-z")
        for w, x, y, a in ((D-.12, -W/2-.02, 0, -90), (D-.12, W/2+.02, 0, 90), (W-.12, 0, D/2+.02, 180)): grille(b, w, H-.34, 7, (x, y, z0+.24), (0, 0, a))
        for i in range(fans):
            with b.at(((i-(fans-1)/2)*W/fans, 0, z0+H)): disc(b, r-.01, .06, 8)
        return
    for y in (-D*.36, D*.36): b.box(W-.04, .07, z0, (0, y, 0), mat="galv", color=STEEL, open="-z")
    b.box(W, D, H, (0, 0, z0), mat="paint", color=IVORY, bevel=.014)
    # 앞판 이음새와 아래 점검문
    if lod < 2:
        for z in ((.60, 1.04) if lod == 0 else (.60,)): b.quad((-W/2+.01, -D/2-.002, z0+z), (W/2-.01, -D/2-.002, z0+z), (W/2-.01, -D/2-.002, z0+z+.010), (-W/2+.01, -D/2-.002, z0+z+.010), "dark", "#7f7e78")
        if lod == 0:
            b.quad((W*.12, -D/2-.002, z0+.03), (W*.12+.008, -D/2-.002, z0+.03), (W*.12+.008, -D/2-.002, z0+.60), (W*.12, -D/2-.002, z0+.60), "dark", "#7f7e78")
            b.box(.09, .014, .03, (W*.30, -D/2-.007, z0+.46), mat="plastic", color="#77766f")
            for x in (-W/2+.05, W/2-.05):
                for z in (.08, .54, .66, .98, 1.10, 1.42): b.box(.016, .006, .016, (x, -D/2-.003, z0+z), mat="stainless", color="#c9ccce", open="+y")
    # 옆과 뒤의 핀(보호망 뒤 어두운 면)
    grille(b, D-.12, H-.34, 7, (-W/2-.003, 0, z0+.24), (0, 0, -90)); grille(b, D-.12, H-.34, 7, (W/2+.003, 0, z0+.24), (0, 0, 90)); grille(b, W-.12, H-.34, 7, (0, D/2+.003, z0+.24), (0, 0, 180))
    n = pick(lod, 18, 10, 8)
    for i in range(fans):
        x = (i-(fans-1)/2)*W/fans
        with b.at((x, 0, z0+H)):
            b.lathe([[(r+.05, 0), (r+.035, .10), (r, .115), (r-.006, .03)], [(r+.05, 0), (r+.03, .11), (r-.006, .03)], [(r+.05, 0), (r+.03, .11), (r-.02, .11)]][lod], n, mat="paint", color=IVORY, caps="none", smooth=60)
            with b.at((0, 0, .035 if lod < 2 else .11)): fan(b, r-.02*(lod == 2))
    insul_pair(b, [(-W*.30, -D/2-.01, z0+.10), (-W*.30, -D/2-.10, z0+.08), (-W*.30, -D/2-.14, .05), (-W*.30-.4, -D/2-.15, .04)], .032)


@part("ac-top1", size="M", tags="hvac")
def ac_top1(b, lod): top_unit(b, .93, 1, .33)


@part("ac-top2", size="M", tags="hvac")
def ac_top2(b, lod): top_unit(b, 1.29, 2, .27)


@part("chiller", size="L", tags="hvac")
def chiller(b, lod):
    """공랭식 칠러: V자 응축기 셋, 윗판 팬 여섯, 아래 압축기와 증발기"""
    W, D, H, z0 = 4.3, 2.2, 2.35, .30; body = "#cfd2cd"
    for y in (-D/2+.10, D/2-.10): b.box(W, .12, .18, (0, y, .12), mat="paint", color="#70767a", bevel=.01)
    for x in (-W*.42, 0, W*.42):
        for y in (-D/2+.10, D/2-.10): b.box(.26, .26, .12, (x, y, 0), mat="concrete", color=CONC, open="-z")
    m = 3; w = (W-.55)/m; x0 = -W/2+.50; top = H-.16
    b.box(.46, D-.16, H-.42, (-W/2+.23, 0, z0), mat="paint", color=body, bevel=.014)  # 제어반
    if lod == 0:
        for y in (-.5, .5): b.box(.012, .94, 1.5, (-W/2-.004, y, z0+.2), mat="paint", color="#d8dad5"); b.box(.03, .03, .14, (-W/2-.02, y-.36*(1 if y > 0 else -1), z0+.9), mat="plastic", color="#3c4042")
        b.box(.012, .22, .16, (-W/2-.012, -.5, z0+1.35), mat="glass", color="#22282c")
    # 아래: 증발기 통과 압축기
    n = pick(lod, 12, 8, 6); b.cyl(.26, W-1.0, (-W/2+.62, .38, z0+.34), (0, 90, 0), mat="rubber", color="#2f3335", n=n, smooth=70)
    for x in (-.55, .75): b.cyl(.20, .95, (x-.3, -.42, z0+.28), (0, 90, 0), mat="paint", color="#4f5d68", n=n, smooth=70)
    for i in range(m):
        cx = x0+w*(i+.5); g = w/2-.02
        for s in (-1, 1):  # V 자 핀 판
            p = [(cx+s*g, -D/2+.05, top), (cx+s*g, D/2-.05, top), (cx+s*.10, D/2-.05, z0+.62), (cx+s*.10, -D/2+.05, z0+.62)]
            f = [3, 2, 1, 0] if s > 0 else [0, 1, 2, 3]; b.raw(p, [f, f[::-1]], "dark", "#6b7173")
        for y, k in ((-D/2+.05, 1), (D/2-.05, -1)):  # 옆 삼각 판
            t = [(cx-.10, y, z0+.62), (cx+.10, y, z0+.62), (cx+g, y, top), (cx-g, y, top)]; b.raw(t, [[0, 1, 2, 3][::k]], "paint", "#c4c8c3")
            if lod < 2 or i == 0: b.box(.07, .07, top-z0, (cx-w/2, y, z0), mat="paint", color=body)
    for y in (-D/2+.05, D/2-.05): b.box(.07, .07, top-z0, (x0+w*m, y, z0), mat="paint", color=body)
    b.box(W-.50, D, .16, (.24, 0, top), mat="paint", color=body, bevel=.012)
    for i in range(m):
        for y in (-D/4, D/4):
            r = .43; k = pick(lod, 12, 8, 8)
            with b.at((x0+w*(i+.5), y, top+.16)):
                b.lathe([[(r+.06, 0), (r+.03, .13), (r, .14), (r, .02)], [(r+.05, 0), (r+.02, .13), (r, .02)], [(r+.05, 0), (r+.03, .12), (r-.02, .12)]][lod], k, mat="paint", color="#bcc0bc", caps="none", smooth=60)
                with b.at((0, 0, .03 if lod < 2 else .12)): fan(b, r-.02*(lod == 2), 4, n0=12, rich=False)
    if lod < 2:
        for z, y in ((z0+.62, .12), (z0+.30, .12)): rod(b, (W/2-.42, y+.3, z), (W/2+.28, y+.3, z), .06, pick(lod, 10, 7, 5), "alu", FOIL)


@part("ctower", size="L", tags="hvac")
def ctower(b, lod):
    """사각 직교류 냉각탑: 양옆 비늘살, 위 송풍통, 아래 물받이, 사다리, 난간"""
    W, D, H, z0 = 2.9, 2.6, 2.75, .42; skin = "#d3d6cf"
    for y in (-D*.36, D*.36): b.box(W+.1, .16, .20, (0, y, .22), mat="paint", color="#6d7478", bevel=.008 if lod == 0 else 0)
    for x in (-W*.4, 0, W*.4):
        for y in (-D*.36, D*.36): b.box(.32, .32, .22, (x, y, 0), mat="concrete", color=CONC, open="-z")
    b.box(W+.16, D+.10, .42, (0, 0, z0), mat="plastic", color="#c3c8c2", bevel=.05, seg=2 if lod == 0 else 1)  # 물받이
    b.box(W-.34, D, H-.42, (0, 0, z0+.42), mat="plastic", color=skin, bevel=.02)
    for s in (-1, 1): slats(b, D-.10, H-.62, 9, (s*(W/2-.17), 0, z0+.46), (0, 0, 90*s), d=.17, mat="plastic", color=skin, back="#4a5052")
    b.box(W, D+.02, .16, (0, 0, z0+H-.16), mat="plastic", color=skin, bevel=.02)
    if lod < 2:  # 앞뒤 막힌 면의 세로 골
        for x in ((-1.0, -.5, 0, .5, 1.0) if lod == 0 else (-.7, 0, .7)):
            for y in (-D/2, D/2): b.box(.05, .035, H-.62, (x, y, z0+.44), mat="plastic", color="#c9cdc6")
    n = pick(lod, 20, 12, 10); r = .92
    with b.at((0, 0, z0+H)):
        b.lathe([(r+.10, 0), (r+.02, .22), (r+.05, .52), (r, .52), (r-.03, .24), (r-.01, .06)] if lod < 2 else [(r+.10, 0), (r+.05, .5), (r-.05, .5)], n, mat="plastic", color=skin, caps="none", smooth=60)
        with b.at((0, 0, .10 if lod < 2 else .5)): fan(b, r-.02-.03*(lod == 2), 4, n0=20)
        if lod == 0: b.box(2*r, .07, .07, (0, 0, .38), mat="galv", color=GALV); b.cyl(.13, .26, (0, 0, .40), mat="paint", color="#59728a", n=10, smooth=70)
    # 사다리와 윗난간
    y = -D/2-.16; R = .016 if lod == 0 else .02; k = pick(lod, 5, 4, 3)
    if lod < 2:
        for x in (.72, 1.12): rod(b, (x, y, .05), (x, y, z0+H+1.0), R, k)
        for i in range(11 if lod == 0 else 5): z = .3+i*(.28 if lod == 0 else .62); rod(b, (.72, y, z), (1.12, y, z), .011, 5 if lod == 0 else 3, caps=False)
        for q in ((.72, 1.12) if lod == 0 else ()): rod(b, (q, y, 1.7), (q, -D/2, 1.7), .012, 4)
    P = [(-W/2+.06, -D/2+.05), (W/2-.06, -D/2+.05), (W/2-.06, D/2-.05), (-W/2+.06, D/2-.05)]
    for z in ((.55, 1.0) if lod < 2 else (1.0,)): b.tube([(x, q, z0+H+z) for x, q in P], R, k, "galv", GALV, loop=True, smooth=80)
    for x, q in P+([(0, -D/2+.05), (0, D/2-.05)] if lod < 2 else []): rod(b, (x, q, z0+H), (x, q, z0+H+1.0), R, k, caps=False)
    if lod < 2: b.tube([(-W*.2, D/2+.02, z0+.25), (-W*.2, D/2+.34, z0+.25), (-W*.2, D/2+.34, .10), (-W*.2, D/2+1.0, .10)], .09, pick(lod, 10, 7, 5), "alu", FOIL, smooth=70)


@part("ctower-round", size="M", tags="hvac")
def ctower_round(b, lod):
    """원형 냉각탑(병 모양 FRP)"""
    n = pick(lod, 18, 12, 10); c = "#d5d9d2"
    for i in range(pick(lod, 6, 6, 4)):
        a = 2*math.pi*i/pick(lod, 6, 6, 4); b.box(.07, .07, .62, (1.02*math.cos(a), 1.02*math.sin(a), 0), (0, 0, math.degrees(a)), "galv", STEEL)
    b.lathe([(.55, .30), (1.12, .48), (1.18, .78), (1.12, .80)], n, mat="plastic", color="#c7ccc5", caps="bottom", smooth=50)
    b.lathe([(.98, .74), (.98, 1.12)], n, mat="dark", color="#4b5153", caps="none", smooth=60)
    if lod < 2:
        for i in range(pick(lod, 12, 6, 0)): a = 2*math.pi*i/pick(lod, 12, 6, 1); b.box(.05, .02, .36, (1.06*math.cos(a), 1.06*math.sin(a), .77), (0, 0, math.degrees(a)), "plastic", "#c9cec6")
    b.lathe([(1.13, 1.08), (1.16, 1.12), (1.14, 1.72), (1.02, 2.02), (.70, 2.24), (.62, 2.30), (.62, 2.58), (.66, 2.60), (.60, 2.60), (.58, 2.34)] if lod < 2 else [(1.14, 1.10), (1.14, 1.72), (.70, 2.22), (.65, 2.60), (.56, 2.60)], n, mat="plastic", color=c, caps="none", smooth=40)
    with b.at((0, 0, 2.38 if lod < 2 else 2.59)): fan(b, .585-.025*(lod == 2), 4, n0=18)
    if lod < 2:
        for x in (-.18, .18): rod(b, (x, -1.24, .05), (x, -1.20, 1.9), .015, pick(lod, 6, 4, 3))
        for i in range(pick(lod, 7, 4, 0)): z = .3+i*pick(lod, .25, .45, 1); rod(b, (-.18, -1.23, z), (.18, -1.23, z), .011, 4, caps=False)
        b.tube([(0, 1.0, .40), (0, 1.35, .40), (0, 1.35, .12), (0, 1.9, .12)], .07, pick(lod, 9, 6, 4), "alu", FOIL, smooth=70)


@part("ahu", size="M", tags="hvac")
def ahu(b, lod):
    """옥외형 공조기 상자: 판 이음새, 문, 흡입 갓"""
    W, D, H, z0 = 3.6, 1.7, 1.75, .28; c = "#cdd1ce"
    b.box(W, D, .13, (0, 0, .15), mat="paint", color="#6e7477"); 
    for x in (-W*.4, 0, W*.4): b.box(.22, D-.1, .15, (x, 0, 0), mat="concrete", color=CONC, open="-z")
    b.box(W, D, H, (0, 0, z0), mat="panel", color=c, bevel=.02)
    b.box(W+.10, D+.10, .05, (0, 0, z0+H), mat="panel", color="#c2c7c5", bevel=.01)
    if lod < 2:
        for x in ((-1.2, -.6, 0, .6, 1.2) if lod == 0 else (-.6, .6)):
            for y, s in ((-D/2-.002, 1), (D/2+.002, -1)): b.quad((x-.012*s, y, z0+.03), (x+.012*s, y, z0+.03), (x+.012*s, y, z0+H-.03), (x-.012*s, y, z0+H-.03), "alu", "#e2e5e5")
        for x in ((-.9, .3, .9) if lod == 0 else ()):
            for z in (.45, 1.25): b.box(.03, .035, .12, (x+.2, -D/2-.018, z0+z), mat="plastic", color="#2e3133")
            b.quad((x-.24, -D/2-.004, z0+.98), (x-.02, -D/2-.004, z0+.98), (x-.02, -D/2-.004, z0+1.28), (x-.24, -D/2-.004, z0+1.28), "glass", "#262c30")
    slats(b, 1.25, 1.15, 8, (-W/2, 0, z0+.35), (0, 0, -90), d=.10, mat="alu", color=ALU)
    # 급기 덕트 목
    b.box(.55, 1.05, .75, (W/2+.27, 0, z0+.72), mat="galv", color=GALV, bevel=.006 if lod == 0 else 0)
    if lod < 2: b.box(.05, 1.15, .85, (W/2+.10, 0, z0+.67), mat="galv", color="#a7adae"); b.box(.05, 1.15, .85, (W/2+.52, 0, z0+.67), mat="galv", color="#a7adae")


# ── 2. 배관, 덕트, 받침 ─────────────────────────
@part("pipes", size="S", stretch="x", ground=False, tags="pipe")
def pipes(b, lod):
    """보온 배관 묶음(은박 마감 큰 관 둘, 작은 관 둘). 관 가운데 높이가 z=0.10 안팎"""
    n = pick(lod, 12, 8, 4)
    for y, r, m, c in ((-.24, .085, "alu", FOIL), (-.02, .085, "alu", FOIL), (.16, .045, "alu", "#b9bfc1"), (.28, .030, "rubber", "#34373a")):
        span(b, circ(r, n if r > .05 else max(4, n-3), y, r+.01, math.pi/4), m, c, smooth=100)
        if lod == 0 and r > .05:
            for q in (.0, .25, .5, .75):  # 은박 겹침 띠
                V = []; A = []; k = n
                for dx in (0, .045):
                    for p, z in circ(r+.004, k, y, r+.01, math.pi/4): V.append((dx, p, z)); A.append((q, 0, .5))
                b.raw(V, [[j, (j+1) % k, k+(j+1) % k, k+j] for j in range(k)], "alu", "#d3d7d8", 100, anchors=A)


@part("tray", size="S", stretch="x", ground=False, tags="pipe")
def tray(b, lod):
    """덮개 있는 케이블 트레이, 폭 0.32"""
    if lod == 2: span(b, rect(.33, .11), "galv", "#aeb4b5"); return
    span(b, [(-.16, 0), (.16, 0), (.16, .10), (.158, .10), (.158, .003), (-.158, .003), (-.158, .10), (-.16, .10)], "galv", GALV)
    span(b, [(-.165, .085), (-.163, .085), (-.163, .106), (.163, .106), (.163, .085), (.165, .085), (.165, .11), (-.165, .11)], "galv", "#c0c5c6")
    if lod == 0:
        for q in (.12, .5, .88): abox(b, ((q, -.012), (q, .012)), ((.5, -.169), (.5, .169)), ((0, .082), (0, .114)), "galv", "#a2a8a9")


@part("stand", size="XS", stretch="xy", tags="pipe")
def stand(b, lod):
    """문틀 모양 받침(ㄱ형강 기둥 둘과 가로대, 콘크리트 발). 배관, 덕트, 태양광 기둥에 두루 쓴다"""
    c = "#a5abac"; s = .024
    if lod == 2:  # 두 면짜리 기둥과 끝이 열린 가로대
        for a, o in ((0, .05), (1, -.05)): b.raw([(o-.03, 0, 0), (o+.03, 0, 0), (o+.03, 0, 0), (o-.03, 0, 0)], [[0, 1, 2, 3], [3, 2, 1, 0]], "galv", c, anchors=[(a, 0, .5)]*2+[(a, 1, .5)]*2)
        abox(b, ((0, -.02), (1, .02)), ((.5, -.03), (.5, .03)), ((1, -.06), (1, 0)), "galv", c, open="-x+x"); return
    for a, o in ((0, .05), (1, -.05)):
        abox(b, ((a, o-s), (a, o+s)), ((.5, -s), (.5, s)), ((0, .07), (1, 0)), "galv", c, open="-z+z")
        abox(b, ((a, o-.12), (a, o+.12)), ((.5, -.15), (.5, .15)), ((0, 0), (0, .10)), "concrete", CONC, bevel=.012 if lod == 0 else 0, open="-z")
    abox(b, ((0, -.02), (1, .02)), ((.5, -s), (.5, s)), ((1, -.05), (1, 0)), "galv", c)


@part("duct", size="S", stretch="xyz", ground=False, ao=.3, tags="duct")
def duct(b, lod):
    """아연 도금 각덕트. 양 끝 플랜지, 가운데 보강 앵글"""
    abox(b, ((0, 0), (1, 0)), ((0, 0), (1, 0)), ((0, 0), (1, 0)), "galv", GALV, smooth=20)
    for q, o in (((0, .02), (.5, 0), (1, -.02)) if lod < 2 else ()):
        for X in (((q, o-.018), (q, o+.018)),): abox(b, X, ((0, -.035), (1, .035)), ((0, -.035), (1, .035)), "galv", "#9da4a6", open="" if lod == 0 else "")
    if lod == 0:  # 판 접은 X 자
        for y, s in ((0, 1), (1, -1)):
            V = [(0, -.004*s, .04), (0, -.004*s, .06), (0, -.004*s, -.04), (0, -.004*s, -.06)]; b.raw(V, [[0, 2, 3, 1][::s]], "galv", "#a9b0b2", anchors=[(0, 0, y), (0, 0, y), (1, 1, y), (1, 1, y)])


@part("duct-drop", size="S", ao=.6, tags="duct")
def duct_drop(b, lod):
    """옥상 바닥으로 꺾여 들어가는 덕트 끝(폭 0.7, 높이 0.6)과 방수턱. 덕트는 앞(-Y)으로 이어지고 밑면 높이가 0.35 다"""
    w, h, z = .70, .60, .35; n = pick(lod, 6, 3, 2); r = h/2+.16; y0 = 0; c = z+h/2
    b.box(w+.30, h+.30, .22, (0, 0, 0), mat="concrete", color=CONC, bevel=.015 if lod == 0 else 0, open="-z")
    P = [(0, 0, .22)]+[(0, -r*(1-math.cos(math.pi/2*i/n)), c-r+r*math.sin(math.pi/2*i/n)) for i in range(0 if c-r > .24 else 1, n+1)]+[(0, -r-.24, c)]
    b.sweep([(-h/2, -w/2), (h/2, -w/2), (h/2, w/2), (-h/2, w/2)], P, up=(1, 0, 0), caps=False, mat="galv", color=GALV, smooth=25)
    if lod < 2: b.box(w+.08, h+.08, .035, (0, 0, .235), mat="galv", color="#9da4a6"); b.box(w+.07, .035, h+.07, (0, -r-.22, z-.035), mat="galv", color="#9da4a6")


# ── 3. 환기 ─────────────────────────
def curb(b, w, h=.24): b.box(w, w, h, (0, 0, 0), mat="concrete", color=CONC, bevel=.015 if b.lod == 0 else 0, open="-z")


@part("vent-mushroom", size="S", tags="vent")
def vent_mushroom(b, lod):
    n = pick(lod, 22, 12, 7); curb(b, .72)
    if lod == 2: b.lathe([(.27, .24), (.27, .66)], n, mat="alu", color="#8d9395", caps="none", smooth=60); b.lathe([(.47, .62), (.36, .82), (0, .92)], n, mat="alu", color="#cdd2d3", caps="none", smooth=50); return
    b.lathe([(.27, .24), (.27, .62)], n, mat="alu", color="#aab0b2", caps="none", smooth=60)
    if lod < 2: b.lathe([(.36, .24), (.35, .27), (.28, .28)], n, mat="alu", color=ALU, caps="none")
    if lod == 0:
        for i in range(4): a = math.pi/4+math.pi/2*i; b.box(.03, .006, .20, (.33*math.cos(a), .33*math.sin(a), .52), (0, 0, math.degrees(a)), "alu", ALU)
    b.lathe([(.30, .64), (.44, .60), (.47, .62), (.46, .70), (.36, .82), (.18, .90), (0, .92)] if lod < 2 else [(.30, .62), (.47, .62), (.34, .83), (0, .92)], n, mat="alu", color="#cdd2d3", caps="bottom", smooth=50)


@part("vent-turbine", size="S", tags="vent")
def vent_turbine(b, lod):
    """무동력 흡출기: 스테인리스 살 공"""
    n = pick(lod, 18, 12, 8); curb(b, .60)
    b.lathe([(.23, .24), (.23, .52), (.27, .54)], n, mat="stainless", color="#bfc4c5", caps="none", smooth=60)
    if lod == 2: b.lathe([(.25, .54), (.36, .72), (.33, .90), (0, 1.02)], n, mat="stainless", color="#a9afb1", caps="none", smooth=70); return
    b.lathe([(.20, .54), (.30, .72), (.27, .90), (0, .98)], n, mat="dark", color="#4b5052", caps="none", smooth=70); m = pick(lod, 22, 12, 0); V = []; F = []
    for i in range(m):
        a = 2*math.pi*i/m; o = len(V)
        for z, r, t in ((.55, .27, 0), (.66, .355, .05), (.78, .37, .09), (.90, .32, .12), (.985, .17, .16)):
            for q, dr in ((0, .012), (2*math.pi/m*.86, -.032)): V.append(((r+dr)*math.cos(a+t+q), (r+dr)*math.sin(a+t+q), z))
        for j in range(4): F.append([o+2*j, o+2*j+1, o+2*j+3, o+2*j+2])
    b.raw(V, F, "stainless", "#cdd2d3", 50); b.lathe([(.18, .975), (.17, 1.0), (.05, 1.02), (0, 1.02)], n, mat="stainless", color="#c5cacb", caps="none", smooth=50)


@part("stack", size="M", tags="lab")
def stack(b, lod):
    """실험실 배기: 원심 송풍기(소용돌이 통, 전동기, 벨트 덮개)와 곧은 굴뚝. 관 색은 자리 색 c"""
    n = pick(lod, 14, 9, 6); tint = "@#f2f2ee"; P = "plastic"
    if lod == 2:  # 받침, 소용돌이 통, 전동기, 굴뚝
        b.box(1.15, .80, .20, mat="concrete", color=CONC, open="-z"); q = [(-.50, .45), (-.36, .24), (-.05, .16), (.24, .30), (.33, .58), (.33, 1.02), (-.01, 1.02)]
        with b.at((0, .17, 0), (90, 0, 0)): b.prism([(x, z) for x, z in q], .34, mat=P, color=tint, smooth=40)
        b.box(.26, .34, .28, (.42, -.08, .20), mat="paint", color="#566a78", open="-z")
        b.lathe([(.155, 1.0), (.155, 2.86)], n, (.16, 0, 0), mat=P, color=tint, caps="none", smooth=70); b.lathe([(.205, 2.86), (.205, 3.42)], n, (.16, 0, 0), mat=P, color=tint, caps="none", smooth=70)
        with b.at((.16, 0, 3.40)): disc(b, .20, 0, n, "#555a5c")
        return
    b.box(1.15, .80, .12, (0, 0, 0), mat="concrete", color=CONC, bevel=.015 if lod == 0 else 0, open="-z")
    for y in (-.26, .26): b.box(1.05, .07, .10, (0, y, .12), mat="paint", color="#5f676b", open="-z")
    # 소용돌이 통: 가운데 (-.12, .55) 에서 바깥으로 풀리며 위로 나간다
    c = (-.10, .58); K = pick(lod, 14, 9, 6); pts = []
    for i in range(K+1): a = math.radians(0+270*i/K); r = .43-.14*i/K; pts.append((c[0]+r*math.cos(a), c[1]+r*math.sin(a)))
    pts = [(c[0]+.43, .98)]+pts[:-1]+[(c[0]+.09, c[1]-.31+.0)] if False else pts
    poly = [(c[0]+.43, 1.02)]+[(c[0]+(.43-.12*i/K)*math.cos(-math.radians(280*i/K)), c[1]+(.43-.12*i/K)*math.sin(-math.radians(280*i/K))) for i in range(K+1)]+[(c[0]+.09, 1.02)]
    with b.at((0, .17, 0), (90, 0, 0)): b.prism(poly, .34, mat=P, color=tint, bevel=.012 if lod == 0 else 0, smooth=40)
    # 흡입 목과 옥상에서 올라온 관
    b.tube(spline([(c[0], .17, c[1]), (c[0], .42, c[1]), (c[0], .56, c[1]-.12), (c[0], .58, .10)], pick(lod, 3, 2, 1)), .15, n, P, tint, smooth=70)
    # 전동기와 벨트 덮개
    b.cyl(.11, .30, (.38, .05, .36), (90, 0, 0), mat="paint", color="#4d6b80", n=n, smooth=70); b.box(.24, .26, .12, (.38, -.08, .20), mat="paint", color="#5f676b", open="-z")
    if lod < 2: b.box(.62, .07, .20, (.14, -.24, .40), (0, 18, 0), mat="paint", color="#d8b23c", bevel=.02 if lod == 0 else 0)
    # 굴뚝
    x = c[0]+.26; R = .155
    b.lathe([(R, 1.00), (R, 1.16), (R, 2.78), (R, 3.0)] if lod < 2 else [(R, 1.03), (R, 2.86)], n, (x, 0, 0), mat=P, color=tint, caps="none", smooth=70)
    b.lathe([(R+.05, 2.86), (R+.05, 3.42), (R+.03, 3.42), (R+.03, 2.90)] if lod < 2 else [(R+.05, 2.86), (R+.05, 3.42)], n, (x, 0, 0), mat=P, color=tint, caps="none", smooth=70)
    if lod == 2: b.lathe([(R+.05, 3.42), (0, 3.42)], n, (x, 0, 0), mat="dark", color="#555a5c", caps="none")
    if lod < 2:
        for z in ((1.02, 1.95, 2.84) if lod == 0 else (1.02,)): b.cyl(R+.035, .03, (x, 0, z), mat=P, color=tint, n=n, smooth=70)
    if lod == 0: ring(b, R+.03, .02, 2.98, n, "dark", "#33383a", (x, 0, 0)); rod(b, (x, .16, 2.0), (x, .95, .10), .008, 4); rod(b, (x-.14, -.10, 2.0), (x-.55, -.85, .05), .008, 4)


@part("stack-pipe", size="S", stretch="xy", tags="lab")
def stack_pipe(b, lod):
    """송풍기 없는 곧은 배기관, 지름 0.28. 높이만 늘어난다"""
    n = pick(lod, 14, 9, 6); t = "@#f2f2ee"
    abox(b, ((.5, -.27), (.5, .27)), ((.5, -.27), (.5, .27)), ((0, 0), (0, .20)), "concrete", CONC, bevel=.015 if lod == 0 else 0, open="-z")
    span(b, circ(.14, n), "plastic", t, i0=.18, i1=.10, caps=False, smooth=70, up=True)
    def lat(prof, mat, col, az):
        V = [(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), z) for r, z in prof for i in range(n)]
        b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(len(prof)-1) for i in range(n)], mat, col, 60, anchors=[(.5, az, .5)]*len(V))
    lat([(.20, .20), (.19, .26), (.145, .28)], "alu", ALU, 0) if lod < 2 else None
    # 비 가림 갓
    lat([(.02, -.12), (.25, -.10), (.25, -.085), (.02, .03)] if lod < 2 else [(.24, -.10), (.02, .03)], "plastic", t, 1)
    if lod == 0:
        for q in (.35, .7): lat([(.15, 0), (.165, 0), (.165, .03), (.15, .03)], "plastic", t, q)


@part("kitchen-vent", size="M", tags="vent")
def kitchen_vent(b, lod):
    """주방 배기: 각덕트가 바닥에서 올라와 함 송풍기를 지나 위로 꺾여 나간다"""
    g = GALV; curb(b, .95)
    b.box(.60, .60, .58, (0, 0, .24), mat="galv", color=g, open="-z+z")
    b.box(1.05, 1.05, 1.0, (0, 0, .82), mat="galv", color="#c2c7c8", bevel=.012 if lod == 0 else 0)
    if lod < 2:
        b.box(.62, .02, .72, (0, -.535, .96), mat="galv", color="#b0b6b7"); b.cyl(.13, .30, (.62, 0, 1.25), (0, 90, 0), mat="paint", color="#557086", n=pick(lod, 12, 8, 6), smooth=70)
        for z in (.80, 1.84): b.box(1.13, 1.13, .035, (0, 0, z), mat="galv", color="#9da4a6")
    b.box(.60, .60, .86, (0, 0, 1.876), mat="galv", color=g, open="-z+z")
    with b.at((0, 0, 2.72)):  # 앞으로 숙인 토출구
        V = [(-.30, .30, 0), (.30, .30, 0), (.30, -.30, 0), (-.30, -.30, 0), (-.30, .10, .55), (.30, .10, .55), (.30, -.62, .30), (-.30, -.62, .30)]
        b.raw(V, [[1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [4, 7, 6, 5]], "galv", g); b.raw(V, [[3, 2, 6, 7]], "dark", "#3a3d3e")
    if lod == 0: b.box(.05, .78, .62, (-.545, 0, 1.0), mat="galv", color="#b0b6b7")


@part("vent-pipe", size="XS", tags="vent")
def vent_pipe(b, lod):
    """통기관: 위가 꺾여 내려온 쇠관"""
    n = pick(lod, 9, 6, 4); b.cyl(.13, .06, mat="concrete", color=CONC, n=pick(lod, 10, 7, 5), smooth=70)
    b.tube([(0, 0, .02), (0, 0, .78)]+([(0, -.03, .90), (0, -.12, .96), (0, -.21, .90)] if lod == 0 else [(0, -.10, .96)] if lod == 1 else [])+[(0, -.24, .72)], .055, n, "galv", GALV, smooth=80)


# ── 4. 물 ─────────────────────────
@part("tank-sts", size="L", tags="water")
def tank_sts(b, lod):
    """스테인리스 사각 물탱크 4 x 3 x 2: 1m 볼록 판, 이음 테, 콘크리트 받침, 사다리, 맨홀"""
    W, D, H, z0 = 4, 3, 2, .55; c = "#c9cfd1"
    for x in (-1.5, 0, 1.5): b.box(.28, D+.10, z0-.10, (x, 0, 0), mat="concrete", color=CONC, bevel=.015 if lod == 0 else 0, open="-z")
    b.box(W+.06, D+.06, .10, (0, 0, z0-.10), mat="paint", color="#747b7f")
    if lod == 2:
        b.box(W, D, H, (0, 0, z0), mat="panel", color="#c6cccd", open="-z")
        for z in (1,): 
            for w, y, r in ((W, D/2, 0), (W, -D/2, 0)): b.quad((-w/2, y+.012*(1 if y > 0 else -1), z0+z-.035), (w/2, y+.012*(1 if y > 0 else -1), z0+z-.035), (w/2, y+.012*(1 if y > 0 else -1), z0+z+.035), (-w/2, y+.012*(1 if y > 0 else -1), z0+z+.035), "stainless", "#9aa3a6", two=True)
    else:
        def panel(m):  # 가운데가 볼록한 판 한 장(1 x 1, 앞 -Y)
            e, q, h = .5, .34, .060
            V = [(-e, 0, 0), (e, 0, 0), (e, 0, 1), (-e, 0, 1), (-q, -h*.7, .14), (q, -h*.7, .14), (q, -h*.7, .86), (-q, -h*.7, .86)][:8]
            F = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
            F += [[4, 5, 6, 7]]
            if lod: V, F = V[:4]+[(0, -h*.7, .5)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]
            b.raw(V, F, "panel", c, 8)
        for i in range(W):
            for j in range(H):
                for s in (-1, 1):
                    with b.at(((i+.5-W/2)*(1 if s < 0 else -1), s*D/2, z0+j), (0, 0, 0 if s < 0 else 180)): panel(0)
        for i in range(D):
            for j in range(H):
                for s in (-1, 1):
                    with b.at((s*W/2, (i+.5-D/2), z0+j), (0, 0, 90*s)): panel(0)
        for i in range(W):
            for j in range(D):
                with b.at((i+.5-W/2, j-D/2, z0+H), (-90, 0, 0)): panel(0)
        # 이음 테
        t = .022
        for z in (0, 1, 2): b.sweep([(-t, -.012), (t, -.012), (t, .012), (-t, .012)], [(-W/2-.02, -D/2-.02, z0+z), (W/2+.02, -D/2-.02, z0+z), (W/2+.02, D/2+.02, z0+z), (-W/2-.02, D/2+.02, z0+z)], loop=True, mat="stainless", color="#aab1b4")
        for i in range(W+1):
            for s in (-1, 1): b.box(.024, .044, H, (i-W/2, s*(D/2+.02), z0), mat="stainless", color="#aab1b4", open="-z+z")
        for i in range(1, D):
            for s in (-1, 1): b.box(.044, .024, H, (s*(W/2+.02), i-D/2, z0), mat="stainless", color="#aab1b4", open="-z+z")
    n = pick(lod, 14, 9, 6); b.cyl(.32, .10, (1.2, -.7, z0+H+.03), mat="stainless", color="#b7bec0", n=n, bevel=.02, smooth=60)
    if lod < 2:
        b.cyl(.06, .35, (-1.3, .7, z0+H+.02), mat="stainless", color="#b7bec0", n=pick(lod, 8, 6, 4), smooth=70); b.cyl(.13, .07, (-1.3, .7, z0+H+.35), mat="stainless", color="#b7bec0", n=pick(lod, 10, 6, 4), smooth=70)
        y = -D/2-.17
        for x in (.95, 1.35): b.tube([(x, y, .05), (x, y, z0+H+.55), (x, y+.30, z0+H+.55), (x, y+.30, z0+H+.05)] if lod == 0 else [(x, y, .05), (x, y, z0+H+.4)], .016, pick(lod, 6, 4, 3), "stainless", "#c5cbcd", smooth=70)
        for i in range(pick(lod, 9, 4, 0)): z = .3+i*pick(lod, .27, .6, 1); rod(b, (.95, y, z), (1.35, y, z), .011, 4, "stainless", "#c5cbcd", caps=False)
        b.tube([(-1.5, D/2+.02, z0+.25), (-1.5, D/2+.25, z0+.25), (-1.5, D/2+.25, .05)], .055, pick(lod, 8, 6, 4), "alu", FOIL, smooth=70); b.tube([(-1.1, D/2+.02, z0+1.75), (-1.1, D/2+.20, z0+1.75), (-1.1, D/2+.20, .05)], .035, pick(lod, 7, 5, 4), "galv", GALV, smooth=70)


@part("tank-cyl", size="M", tags="water")
def tank_cyl(b, lod):
    """원통 FRP 물탱크. 색은 자리 색 c(파랑, 노랑, 미색)"""
    n = pick(lod, 18, 12, 10); t = "@#ffffff"; b.box(2.0, 2.0, .22, (0, 0, 0), mat="concrete", color=CONC, bevel=.02 if lod == 0 else 0, open="-z")
    p = [(.90, .22)]
    if lod == 0:
        for z in (.55, .95, 1.35): p += [(.90, z-.05), (.93, z), (.90, z+.05)]
    p += [(.90, 1.78), (.78, 1.98), (.42, 2.08), (.30, 2.09)] if lod < 2 else [(.91, 1.78), (.70, 2.02), (.30, 2.09)]
    b.lathe(p, n, mat="plastic", color=t, caps="none", smooth=40); b.lathe([(.30, 2.09), (.30, 2.16), (.27, 2.19), (0, 2.21)] if lod < 2 else [(.30, 2.09), (.28, 2.18), (0, 2.2)], n, mat="plastic", color=t, caps="none", smooth=50)
    if lod < 2: b.tube([(.88, 0, 1.70), (1.06, 0, 1.70), (1.06, 0, .05)], .03, pick(lod, 7, 5, 4), "galv", GALV, smooth=70); b.tube([(-.88, 0, .40), (-1.08, 0, .40), (-1.08, 0, .05)], .035, pick(lod, 7, 5, 4), "galv", GALV, smooth=70)


@part("drain", size="XS", cast=False, tags="floor")
def drain(b, lod):
    """루프 드레인: 둘레가 살짝 꺼진 판과 돔 거름망"""
    n = pick(lod, 16, 8, 6); ring(b, .30, .13, .004, n, "dark", "#6f6d63"); b.lathe([(.14, .0), (.14, .02), (.11, .03)], n, mat="iron", color="#5c6062", caps="none")
    b.lathe([(.11, .02), (.105, .09), (.07, .14), (0, .15)] if lod < 2 else [(.11, .02), (.08, .13), (0, .15)], n, mat="iron", color="#6b7072", caps="none", smooth=50)
    if lod == 0:
        for i in range(10): a = 2*math.pi*i/10; b.quad((.112*math.cos(a-.12), .112*math.sin(a-.12), .035), (.112*math.cos(a+.12), .112*math.sin(a+.12), .035), (.095*math.cos(a+.12), .095*math.sin(a+.12), .115), (.095*math.cos(a-.12), .095*math.sin(a-.12), .115), "dark", "#16181a")


# ── 5. 태양광 ─────────────────────────
@part("pv", size="XS", ground=False, tags="solar")
def pv(b, lod):
    """태양광 모듈 한 장 1.13 x 2.28. 원점은 판 아랫면 가운데, 누운 채(위가 +Z). 기울기는 놓을 때 준다"""
    W, L, t = 1.13, 2.28, .035; f = .011
    if lod == 2:
        x, y = W/2-.045, L/2-.045; b.quad((-W/2, -L/2, t), (x, -L/2, t), (x, y, t), (-W/2, y, t), "solar", "#1b2738"); b.quad((x, -L/2, t), (W/2, -L/2, t), (W/2, L/2, t), (x, L/2, t), "alu", "#b4babd"); b.quad((-W/2, y, t), (x, y, t), (x, L/2, t), (-W/2, L/2, t), "alu", "#b4babd")
        b.quad((-W/2, L/2, 0), (W/2, L/2, 0), (W/2, -L/2, 0), (-W/2, -L/2, 0), "alu", "#8b9194"); return
    b.quad((-W/2+f, -L/2+f, t-.003), (W/2-f, -L/2+f, t-.003), (W/2-f, L/2-f, t-.003), (-W/2+f, L/2-f, t-.003), "solar", "#17212f")
    P = [(-W/2, -L/2, 0), (W/2, -L/2, 0), (W/2, L/2, 0), (-W/2, L/2, 0)]; b.sweep([(0, 0), (f, 0), (f, t), (0, t)][::-1] if False else [(-f/2, 0), (f/2, 0), (f/2, t), (-f/2, t)], [(-W/2+f/2, -L/2+f/2, 0), (W/2-f/2, -L/2+f/2, 0), (W/2-f/2, L/2-f/2, 0), (-W/2+f/2, L/2-f/2, 0)], loop=True, mat="alu", color="#bcc2c5")
    b.quad((-W/2+f, L/2-f, .004), (W/2-f, L/2-f, .004), (W/2-f, -L/2+f, .004), (-W/2+f, -L/2+f, .004), "plastic", "#dfe2e2")
    if lod == 0:
        b.quad((-W/2+f, -.008, t-.002), (W/2-f, -.008, t-.002), (W/2-f, .008, t-.002), (-W/2+f, .008, t-.002), "plastic", "#c5cbd0")  # 반쪽 셀 사이 흰 줄
        for y in (-.02,): b.box(.12, .10, .02, (0, y, -.016), mat="plastic", color="#1d1f21")
        for y in (-.62, .62): b.box(W+.02, .04, .045, (0, y, -.045), mat="alu", color=ALU)


@part("pv-frame", size="XS", tags="solar")
def pv_frame(b, lod):
    """모듈 두 장 폭마다 하나 서는 세모 받침(15도, 앞 0.3, 뒤 0.87)과 콘크리트 발. 모듈은 z=0.60 가운데에 기울여 얹는다"""
    s = .022; a = math.radians(15); c = "#a9afb0"
    if lod == 2:
        for y, h in ((-.88, .30), (.88, .30+1.76*math.tan(a))): b.box(.06, .06, h, (0, y, 0), mat="galv", color=c, open="-z+z")
        b.sweep([(-.03, .02), (0, -.03), (.03, .02)], [(0, -1.08, .30-.20*math.tan(a)), (0, 1.08, .30+1.96*math.tan(a))], caps=False, mat="galv", color=c); return
    for y, h in ((-.88, .30), (.88, .30+1.76*math.tan(a))):
        b.box(.34, .34, .16, (0, y, 0), mat="concrete", color=CONC, bevel=.012 if lod == 0 else 0, open="-z"); b.box(2*s, 2*s, h-.14, (0, y, .14), mat="galv", color=c, open="-z+z")
    b.sweep([(-s, -s), (s, -s), (s, s), (-s, s)], [(0, -1.08, .30-.20*math.tan(a)), (0, 1.08, .30+1.96*math.tan(a))], mat="galv", color=c)
    if lod == 0: rod(b, (0, -.80, .20), (0, .84, .62), .012, 4)


@part("solar-thermal", size="M", tags="solar")
def solar_thermal(b, lod):
    """태양열 진공관 집열기 2.0 x 1.9, 45도"""
    W, L = 2.0, 1.9; a = 42; n = pick(lod, 20, 10, 0)
    with b.at((0, -.72, .22), (a, 0, 0)):
        if lod == 2: b.box(W, L, .06, (0, L/2, 0), mat="glass", color="#1c2634")
        else:
            for i in range(n): b.cyl(.029 if lod == 0 else .05, L-.05, ((i+.5)/n*W-W/2, .02, .06), (-90, 0, 0), mat="glass", color="#1a2230", n=pick(lod, 7, 4, 3), caps="none", smooth=80)
            for y in (.15, L-.35): b.box(W, .05, .03, (0, y, 0), mat="alu", color=ALU)
        b.box(W+.12, .16, .16, (0, L+.05, .0), mat="alu", color="#c9ced0", bevel=.02)
    top = .22+(L+.0)*math.sin(math.radians(a)); by = -.72+L*math.cos(math.radians(a))
    for x in (-W*.42, W*.42):
        b.box(.045, .045, top-.05, (x, by, .05), mat="alu", color=ALU); b.box(.045, by+.72, .045, (x, (by-.72)/2, .10), mat="alu", color=ALU)
        for y in (-.72, by): b.box(.26, .26, .12, (x, y, 0), mat="concrete", color=CONC, open="-z")


# ── 6. 옥탑과 부속 ─────────────────────────
@part("house", size="S", stretch="xyz", ao=.35, tags="roofhouse")
def house(b, lod):
    """옥탑(계단실, 승강기 기계실) 몸통: 벽, 걸레받이, 내민 지붕판과 두겁, 선홈통. 벽 색은 자리 색 c"""
    abox(b, ((0, 0), (1, 0)), ((0, 0), (1, 0)), ((0, 0), (1, -.20)), "plaster", "@#ffffff", open="-z+z")
    abox(b, ((0, -.14), (1, .14)), ((0, -.14), (1, .14)), ((1, -.22), (1, 0)), "concrete", "#c9c7c0", bevel=.02)
    if lod == 2: return
    for X, Y in ((((0, -.012), (1, .012)), ((0, -.012), (0, .0))), (((0, -.012), (1, .012)), ((1, 0), (1, .012))), (((0, -.012), (0, 0)), ((0, 0), (1, 0))), (((1, 0), (1, .012)), ((0, 0), (1, 0)))):
        abox(b, X, Y, ((0, 0), (0, .16)), "concrete", "#9b9a94", open="-z")
    # 지붕판 위 안쪽 방수면과 물끊기, 선홈통
    abox(b, ((0, .02), (1, -.02)), ((0, .02), (1, -.02)), ((1, -.001), (1, .004)), "concrete", "#b7b8b2", open="-z")
    n = pick(lod, 8, 5, 4); V = []; A = []
    for az, o in ((0, .12), (1, -.24)):
        for p, q in circ(.05, n): V.append((p-.30, q+.075, o)); A.append((1, az, 1))
    b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "plastic", "#c3c5c1", 80, anchors=A)
    if lod == 0:
        for q in (.3, .75): abox(b, ((1, -.37), (1, -.23)), ((1, .0), (1, .14)), ((q, -.015), (q, .015)), "galv", GALV)


@part("roof-door", size="S", ground="wall", tags="roofhouse")
def roof_door(b, lod):
    """옥탑 철문 0.95 x 2.1: 문틀, 아래 환기살, 손잡이, 도어클로저, 턱, 차양, 벽등. 벽 면이 y=0"""
    c = "@#ffffff"; W, H, z0 = .95, 2.08, .15
    b.box(W+.36, .42, z0, (0, -.21, 0), mat="concrete", color=CONC, bevel=.015, open="-z+y")
    if lod == 2:
        b.quad((-W/2-.05, -.03, z0), (W/2+.05, -.03, z0), (W/2+.05, -.03, z0+H+.05), (-W/2-.05, -.03, z0+H+.05), "paint", c); b.box(W+.5, .72, .06, (0, -.36, z0+H+.22), mat="paint", color="#a9adac"); return
    for x in (-W/2-.025, W/2+.025): b.box(.05, .07, H+.05, (x, -.035, z0), mat="paint", color=c, open="+y")
    b.box(W+.10, .07, .05, (0, -.035, z0+H), mat="paint", color=c, open="+y"); b.box(W, .035, H, (0, -.022, z0), mat="paint", color=c, bevel=.004, open="+y")
    slats(b, .60, .32, 6, (0, -.040, z0+.14), d=.018, mat="paint", color=c, back="#4a4e50")
    if lod == 0:
        b.cyl(.026, .06, (W/2-.09, -.04, z0+1.02), (90, 0, 0), mat="stainless", color="#c9cdce", n=10, smooth=70); b.box(.12, .018, .022, (W/2-.14, -.095, z0+1.01), mat="stainless", color="#c9cdce", bevel=.004)
        b.box(.22, .05, .05, (.22, -.062, z0+H-.10), mat="alu", color="#9aa0a2"); rod(b, (.14, -.09, z0+H-.06), (-.12, -.05, z0+H-.02), .008, 4)
        for z in (.25, 1.05, 1.85): b.cyl(.012, .10, (-W/2+.003, -.045, z0+z), mat="stainless", color="#b9bdbe", n=6, smooth=70)
    b.box(W+.5, .72, .05, (0, -.36, z0+H+.22), mat="paint", color="#b4b8b7", bevel=.008)
    if lod == 0:
        for x in (-W/2-.12, W/2+.12): rod(b, (x, -.62, z0+H+.22), (x, -.01, z0+H+.02), .012, 5)
    b.box(.16, .09, .10, (W/2+.24, -.045, z0+H-.12), mat="lamp", color="#fff1d6", bevel=.015)


@part("hatch", size="S", tags="roofhouse")
def hatch(b, lod):
    """점검구 0.9 x 0.9: 방수턱과 스테인리스 뚜껑"""
    b.box(1.0, 1.0, .32, (0, 0, 0), mat="concrete", color="#c1bfb8", bevel=.015 if lod == 0 else 0, open="-z")
    b.box(1.08, 1.08, .075, (0, 0, .32), mat="stainless", color="#bcc2c4", bevel=.010)
    if lod == 0:
        b.tube([(-.12, -.36, .39), (-.12, -.36, .45), (.12, -.36, .45), (.12, -.36, .39)], .009, 6, "stainless", "#c9cdce", smooth=60)
        for x in (-.3, .3): b.cyl(.016, .14, (x-.07, .545, .37), (0, 90, 0), mat="stainless", color="#a9afb1", n=6, smooth=70)
        b.box(.05, .03, .09, (0, -.555, .30), mat="stainless", color="#9aa0a2")


@part("ladder", size="M", stretch="xy", ground="wall", tags="roofhouse")
def ladder(b, lod):
    """등받이 울 있는 철제 사다리. 높이가 늘어나면 발판과 울 간격이 같이 벌어진다(3~6m 용). 벽 면이 y=0"""
    c = "#aab0b1"; w = .22; y = -.22; n = pick(lod, 6, 4, 3); R = pick(lod, .019, .022, .03)
    if lod == 2:
        def flat(P, A): b.raw(P, [[0, 1, 2, 3], [3, 2, 1, 0]], "galv", c, anchors=A)
        for x in (-w, w): flat([(x-.03, y, 0), (x+.03, y, 0), (x+.03, y, 1.05), (x-.03, y, 1.05)], [(.5, 0, .5)]*2+[(.5, 1, .5)]*2)
        for q in (.15, .4, .65, .9): flat([(-w, y, -.03), (w, y, -.03), (w, y, .03), (-w, y, .03)], [(.5, q, .5)]*4)
        for q, o in ((.38, 0), (1, .95)):
            P = [(-w*1.4, y-.05), (0, y-.72), (w*1.4, y-.05)]
            for (x0, y0), (x1, y1) in zip(P, P[1:]): flat([(x0, y0, o), (x1, y1, o), (x1, y1, o+.07), (x0, y0, o+.07)], [(.5, q, .5)]*4)
        flat([(-.025, y-.72, 0), (.025, y-.72, 0), (.025, y-.72, .95), (-.025, y-.72, .95)], [(.5, .38, .5)]*2+[(.5, 1, .5)]*2); return
    for s in (-1, 1): 
        V = []; A = []
        for az, o in ((0, 0), (1, 1.05)):
            for p, q in circ(R, n): V.append((s*w+p, y+q, o)); A.append((.5, az, .5))
        b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]+[[n+i for i in range(n)]], "galv", c, 80, anchors=A)
    N = pick(lod, 13, 7, 4)
    for i in range(N): b.anchor(.5, (i+.6)/N, .5); rod(b, (-w, y, 0), (w, y, 0), pick(lod, .012, .014, .02), pick(lod, 5, 3, 3), color=c, caps=False)
    for q in pick(lod, (.08, .5, .95), (.08, .95), ()):
        for s in (-1, 1): b.anchor(.5, q, .5); rod(b, (s*w, y, 0), (s*w, 0, 0), .012, 4, color=c, caps=False)
    K = pick(lod, 8, 5, 3); hoop = [(w*1.55*math.sin(math.radians(a)), y-.02-.36*(1+math.cos(math.radians(a)))+.02) for a in [-(158-316*i/K) for i in range(K+1)]]
    H = pick(lod, (.38, .52, .66, .80, .94, 1.0), (.38, .69, 1.0), (.38, 1.0)); T = pick(lod, .035, .05, .07)
    for q in H:
        b.anchor(.5, q, .5); o = .95 if q == 1.0 else 0; V = [(x, p, o+z) for x, p in hoop for z in (0, T)]; k = len(hoop)
        F = [[2*i, 2*i+2, 2*i+3, 2*i+1] for i in range(k-1)]; b.raw(V, F+[f[::-1] for f in F], "galv", c, 70)
    for x, p in hoop[1:-1:pick(lod, 2, 1, 1)] if lod < 2 else hoop[1:-1]:
        V = [(x-.018, p, 0), (x+.018, p, 0), (x+.018, p, .95), (x-.018, p, .95)]; b.raw(V, [[0, 1, 2, 3], [3, 2, 1, 0]], "galv", c, anchors=[(.5, .38, .5)]*2+[(.5, 1, .5)]*2)
    b.anchor()


@part("louver", size="S", stretch="xy", ground="wall", tags="roofhouse")
def louver(b, lod):
    """알루미늄 비늘살 창 또는 설비 가림벽. 벽 면이 y=0, 두께 0.09. 살 색은 자리 색 c"""
    c = "@#ffffff"
    if lod == 2: abox(b, ((0, 0), (1, 0)), ((.5, -.09), (.5, 0)), ((0, 0), (1, 0)), "alu", "@#cdd1d2", open="+y"); return
    for X, Z in ((((0, 0), (0, .05)), ((0, 0), (1, 0))), (((1, -.05), (1, 0)), ((0, 0), (1, 0))), (((0, .05), (1, -.05)), ((0, 0), (0, .05))), (((0, .05), (1, -.05)), ((1, -.05), (1, 0)))):
        abox(b, X, ((.5, -.09), (.5, 0)), Z, "alu", c, open="+y")
    abox(b, ((0, .05), (1, -.05)), ((.5, -.006), (.5, -.004)), ((0, .05), (1, -.05)), "dark", "#3a3f42", open="+y-x+x-z+z"); n = pick(lod, 12, 6, 0)
    for i in range(n):
        q0, q1 = (i+.05)/n, (i+.80)/n; A = [(0, q0, .5), (1, q0, .5), (1, q1, .5), (0, q1, .5)]; b.raw([(.05, -.085, .03), (-.05, -.085, .03), (-.05, -.012, .03), (.05, -.012, .03)], [[0, 1, 2, 3]], "alu", c, anchors=A)


@part("rail", size="S", stretch="x", tags="edge")
def rail(b, lod):
    """옥상 난간 1.1m: 관 손잡이, 가로대 둘, 기둥(양 끝과 가운데), 밑판. 색은 자리 색 c. 한 칸 2~3m 로 이어 놓는다"""
    c = "@#ffffff"; n = pick(lod, 8, 5, 3); m = "galv"
    span(b, circ(.024, n, 0, 1.085), m, c, smooth=100, caps=lod == 0)
    for z in ((.40, .74) if lod < 2 else (.57,)): span(b, circ(.014 if lod < 2 else .02, pick(lod, 6, 4, 3), 0, z), m, c, smooth=100, caps=False)
    for q in ((0, .5) if lod < 2 else (0, .5)):
        b.anchor(q, 0, .5); rod(b, (0, 0, 0), (0, 0, 1.08), .021 if lod < 2 else .026, n, m, c, caps=False)
        if lod == 0: b.box(.12, .12, .008, (0, 0, 0), mat=m, color=c, open="-z"); [b.cyl(.008, .012, (x, y, .008), mat="stainless", color="#c9cdce", n=5) for x in (-.042, .042) for y in (-.042, .042)]
    b.anchor()


@part("cap-metal", size="XS", stretch="x", cast=False, ground=False, tags="edge")
def cap_metal(b, lod):
    """파라펫 금속 두겁. 폭 0.36(size[2] 로 늘림), 밑면이 z=0, 앞뒤로 6cm 내려온 물끊기, 한쪽 끝 이음 덮개"""
    c = "@#ffffff"; w = .18
    if lod == 2: span(b, [(-w, -.06), (w, -.06), (w, .015), (0, .03), (-w, .015)], "alu", c, caps=False); return
    span(b, [(-w, -.06), (-w+.010, -.062), (-w+.004, .010), (0, .024), (w-.004, .010), (w-.010, -.062), (w, -.06), (w, .015), (0, .030), (-w, .015)], "alu", c, caps=lod == 0)
    if lod == 0:
        q = [(-w-.004, -.062), (-w-.002, .018), (0, .034), (w+.002, .018), (w+.004, -.062)]; V = [(x, y, z) for x in (0, .09) for y, z in q]; k = len(q)
        b.raw(V, [[i+1, i, k+i, k+i+1] for i in range(k-1)], "alu", c, anchors=[(0, 0, .5)]*len(V))


@part("cap-conc", size="XS", stretch="x", cast=False, ground=False, tags="edge")
def cap_conc(b, lod):
    """콘크리트 두겁. 폭 0.40, 두께 0.10, 밑면이 z=0. 한쪽 끝에 이음 줄"""
    w = .20
    if lod == 2: span(b, [(-w, -.01), (w, -.01), (w, .085), (-w, .10)], "concrete", "@#ffffff", caps=False); return
    span(b, [(-w, 0), (-w+.03, 0), (-w+.035, .008), (-w+.05, .008), (-w+.055, 0), (w-.03, 0), (w, 0), (w, .075), (w-.010, .085), (-w+.012, .10), (-w, .09)], "concrete", "@#ffffff", caps=True, i0=.004, i1=.004)


@part("lightning-rod", size="S", tags="mast")
def lightning_rod(b, lod):
    """피뢰침 5.2m: 밑판, 굵기가 줄어드는 관, 뾰족한 끝과 둥근 이온 통, 당김줄 셋"""
    n = pick(lod, 8, 5, 3); c = "#c0c5c6"; b.box(.45, .45, .18, (0, 0, 0), mat="concrete", color=CONC, bevel=.012 if lod == 0 else 0, open="-z")
    b.lathe([(.038, .18), (.038, 2.4), (.025, 2.44), (.025, 4.2), (.014, 4.24), (.014, 4.85), (.0, 5.25)] if lod < 2 else [(.045, .18), (.032, 3), (.0, 5.25)], n, mat="stainless", color=c, caps="none", smooth=80)
    if lod < 2: b.lathe([(.014, 4.55), (.06, 4.60), (.06, 4.74), (.014, 4.80)], pick(lod, 10, 6, 4), mat="stainless", color="#d3d7d8", caps="none", smooth=50)
    for i in range(3):
        a = 2*math.pi*i/3+.5; rod(b, (0, 0, 2.42), (1.25*math.cos(a), 1.25*math.sin(a), .04), pick(lod, .006, .009, .012), 3, caps=False)
        if lod < 2: b.box(.16, .16, .10, (1.25*math.cos(a), 1.25*math.sin(a), 0), mat="concrete", color=CONC, open="-z")
    if lod < 2: b.tube([(.03, 0, .5), (.09, 0, .30), (.24, 0, .02), (.9, .1, .015)], .008, 4, "copper", "#7a5b44", smooth=80)


@part("mast", size="M", tags="mast")
def mast(b, lod):
    """안테나 기둥 4.5m: 야기 안테나 둘, 채찍 안테나 둘, 작은 함, 당김줄"""
    n = pick(lod, 8, 5, 3); c = "#b3b9ba"; k = pick(lod, 5, 3, 3); R = pick(lod, .006, .008, .012)
    b.box(.55, .55, .22, (0, 0, 0), mat="concrete", color=CONC, bevel=.012 if lod == 0 else 0, open="-z"); rod(b, (0, 0, .2), (0, 0, 4.5), .032 if lod < 2 else .04, n, color=c)
    for z, a, L, m in ((4.2, 20, 1.5, 7), (3.3, 150, 1.1, 5)):
        with b.at((0, 0, z), (0, 0, a)):
            rod(b, (-L*.35, 0, 0), (L*.65, 0, 0), .012 if lod < 2 else .018, k, "alu", ALU); m2 = pick(lod, m, m//2+1, 3)
            for i in range(m2): x = -L*.33+L*.96*i/(m2-1); w = .42-.13*i/(m2-1); rod(b, (x, -w, 0), (x, w, 0), R, 3, "alu", ALU, caps=False)
    with b.at((0, 0, 3.75)):
        b.box(.9, .035, .035, (0, 0, 0), mat="galv", color=c, center=True)
        for x in (-.42, .42): rod(b, (x, 0, 0), (x, 0, 1.35), .012 if lod < 2 else .018, k, "plastic", "#e2e2dd")
    if lod < 2: b.box(.30, .18, .42, (0, -.13, 1.1), mat="paint", color="#c9ccc7", bevel=.01 if lod == 0 else 0)
    for i in range(3): a = 2*math.pi*i/3+.2; rod(b, (0, 0, 3.0), (1.4*math.cos(a), 1.4*math.sin(a), .02), pick(lod, .005, .008, .011), 3, caps=False)


@part("dish", size="M", tags="mast")
def dish(b, lod):
    """위성 접시 지름 1.8, 42도 위를 본다(앞 -Y)"""
    n = pick(lod, 20, 14, 10); R = .90; c = "#dcdddb"; m = pick(lod, 4, 3, 2)
    b.box(1.1, 1.1, .16, (0, .15, 0), mat="concrete", color=CONC, bevel=.015 if lod == 0 else 0, open="-z"); b.cyl(.075, 1.12, (0, .15, .15), mat="galv", color=GALV, n=pick(lod, 12, 8, 5), smooth=70)
    if lod == 0:
        for a in (45, 135, 225, 315): b.box(.012, .16, .20, (.13*math.cos(math.radians(a)), .15+.13*math.sin(math.radians(a)), .16), (0, 0, a+90), "galv", GALV)
    with b.at((0, 0, 1.38), (90-42, 0, 0)):  # 접시 축 = 지역 +Z
        P = [(R*(1-i/m), .30*(1-i/m)**2) for i in range(m)]+[(0, 0)]
        b.lathe(P, n, mat="paint", color=c, caps="none", smooth=60); b.lathe([(r, z-.012) for r, z in P[::-1]], n, mat="paint", color="#c4c6c4", caps="none", smooth=60)
        if lod < 2: b.lathe([(R, .288), (R+.012, .294), (R, .302)], n, mat="paint", color=c, caps="none")
        for a in ((90, 210, 330) if lod < 2 else (90,)): rod(b, (R*.93*math.cos(math.radians(a)), R*.93*math.sin(math.radians(a)), .27), (0, 0, .82), .012 if lod < 2 else .02, pick(lod, 5, 3, 3), "alu", ALU, caps=False)
        b.cyl(.055, .17, (0, 0, .74), mat="plastic", color="#e6e6e2", n=pick(lod, 10, 6, 4), smooth=70); b.box(.34, .20, .16, (0, 0, -.17), mat="galv", color="#a0a6a8")


@part("cell", size="M", tags="mast")
def cell(b, lod):
    """이동통신 안테나 한 짝: 기둥, 세로 판형 안테나 둘, 무선 장치 상자, 케이블, 콘크리트 누름돌. 줄지어 놓는다"""
    n = pick(lod, 10, 6, 4); c = "#e3e4e1"; b.box(.80, .80, .30, (0, .05, 0), mat="concrete", color=CONC, bevel=.015 if lod == 0 else 0, open="-z")
    rod(b, (0, .05, .25), (0, .05, 3.25), .045, n, color="#b9bebf")
    for x, z, h, a in ((-.24, 1.70, 1.50, 10), (.24, 1.85, 1.35, -8)):
        with b.at((x, -.20, z), (4, 0, a)):
            b.prism([(-.14, .05), (-.14, -.02), (-.09, -.06), (.09, -.06), (.14, -.02), (.14, .05)], h, mat="plastic", color=c, bevel=.012 if lod == 0 else 0, smooth=45)
            if lod == 0:
                for q in (.2, h-.25): b.box(.10, .16, .06, (0, .12, q), mat="galv", color=GALV)
        if lod < 2: b.box(.05, .26, .05, (x*.55, -.05, z+h*.5), mat="galv", color=GALV); b.tube([(x, -.16, z), (x*.8, -.10, z-.25), (0, .0, z-.45), (0, .0, .35)], .014, pick(lod, 5, 3, 3), "rubber", "#1f2123", smooth=80)
    b.box(.34, .20, .50, (0, .20, 1.0), mat="paint", color="#cfd2cf", bevel=.012 if lod == 0 else 0)
    if lod == 0:
        for i in range(6): b.box(.012, .035, .44, (-.13+i*.052, .315, 1.03), mat="paint", color="#c2c5c2")
    if lod < 2:
        for x in (-.30, .30): rod(b, (x, .42, .28), (0, .05, 1.6), .016, pick(lod, 5, 3, 3), color="#b9bebf")


@part("beacon", size="S", tags="mast")
def beacon(b, lod):
    """항공장애등: 짧은 기둥 위 붉은 등 둘. 밤에 켜진다"""
    n = pick(lod, 12, 8, 6); b.box(.30, .30, .012, mat="galv", color=GALV, open="-z"); rod(b, (0, 0, 0), (0, 0, 1.15), .028 if lod < 2 else .035, pick(lod, 8, 5, 4)); b.box(.58, .05, .05, (0, 0, 1.13), mat="galv", color=GALV)
    for x in (-.22, .22):
        b.cyl(.075, .06, (x, 0, 1.18), mat="alu", color="#8f9698", n=n, smooth=70); b.lathe([(.072, 1.24), (.076, 1.30), (.070, 1.42), (.035, 1.47), (0, 1.48)] if lod < 2 else [(.08, 1.24), (.075, 1.42), (0, 1.48)], n, (x, 0, 0), mat="lamp", color="#e0281e", caps="none", smooth=60)
    if lod < 2: b.box(.16, .10, .22, (0, -.07, .55), mat="paint", color="#bfc3c1", bevel=.008 if lod == 0 else 0)


@part("vane", size="S", tags="mast")
def vane(b, lod):
    """풍향계와 풍속계가 달린 3m 기둥"""
    n = pick(lod, 7, 4, 3); c = "#c2c7c8"; b.box(.40, .40, .16, (0, 0, 0), mat="concrete", color=CONC, open="-z"); rod(b, (0, 0, .15), (0, 0, 3.0), .024 if lod < 2 else .032, n, color=c); b.box(1.1, .035, .035, (0, 0, 2.72), mat="alu", color=ALU, center=True)
    # 풍속계 컵
    rod(b, (-.5, 0, 2.72), (-.5, 0, 2.95), .012 if lod < 2 else .02, 4)
    for i in range(3):
        a = 2*math.pi*i/3; x, y = -.5+.14*math.cos(a), .14*math.sin(a)
        if lod < 2: rod(b, (-.5, 0, 2.95), (x, y, 2.95), .006, 3)
        with b.at((x, y, 2.95), (90, 0, math.degrees(a))): b.lathe([(.05, 0), (.043, .03), (0, .05)], pick(lod, 9, 6, 4), mat="plastic", color="#2d3032", caps="bottom", smooth=60)
    # 풍향계
    with b.at((.5, 0, 0), (0, 0, 35)):
        rod(b, (0, 0, 2.72), (0, 0, 3.02), .012 if lod < 2 else .02, 4); rod(b, (-.28, 0, 3.02), (.30, 0, 3.02), .012 if lod < 2 else .02, 4, "plastic", "#2d3032")
        b.raw([(-.40, 0, 2.94), (-.20, 0, 2.98), (-.20, 0, 3.06), (-.40, 0, 3.16)], [[0, 1, 2, 3], [3, 2, 1, 0]], "plastic", "#2d3032"); b.cyl(.028, .10, (.30, 0, 3.02), (0, 90, 0), mat="plastic", color="#2d3032", n=pick(lod, 8, 5, 4), r2=.0, smooth=60)
    if lod < 2: b.box(.22, .14, .30, (0, -.10, 1.3), mat="paint", color=WHITE, bevel=.008 if lod == 0 else 0)


@part("met-box", size="S", tags="mast")
def met_box(b, lod):
    """백엽상: 흰 비늘살 상자, 다리 넷, 밝은 지붕"""
    c = "#ecece7"; z = 1.1
    for x in (-.30, .30):
        for y in (-.26, .26): b.box(.055, .055, z+.05, (x, y, 0), mat="wood", color=c, open="-z")
    b.box(.72, .62, .72, (0, 0, z), mat="wood", color=c)
    for r, w, d in ((0, .60, .31), (90, .50, .36), (180, .60, .31), (-90, .50, .36)):
        x, y = d*math.sin(math.radians(r)), -d*math.cos(math.radians(r)); slats(b, w, .58, 8, (x, y, z+.07), (0, 0, r), d=.03, mat="wood", color=c, back="#77776f")
    b.raw([(-.44, -.40, z+.74), (.44, -.40, z+.74), (.44, .40, z+.74), (-.44, .40, z+.74), (-.44, 0, z+.96), (.44, 0, z+.96)], [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4], [3, 2, 1, 0]], "wood", c)


@part("planter", size="M", stretch="xyz", tags="garden")
def planter(b, lod):
    """옥상 조경 상자: 방부목 옆판, 흙, 낮은 관목 덩이. 높이는 상자 높이만 늘어난다"""
    c = "#8d7355"
    for X, Y in ((((0, 0), (1, 0)), ((0, 0), (0, .04))), (((0, 0), (1, 0)), ((1, -.04), (1, 0))), (((0, 0), (0, .04)), ((0, .04), (1, -.04))), (((1, -.04), (1, 0)), ((0, .04), (1, -.04)))):
        abox(b, X, Y, ((0, 0), (1, 0)), "wood", c, bevel=.008 if lod == 0 else 0, open="-z")
    abox(b, ((0, .04), (1, -.04)), ((0, .04), (1, -.04)), ((1, -.09), (1, -.07)), "soil", "#574636", open="-z-x+x-y+y")
    if lod == 0:
        for q in (.0, .5, 1.0): abox(b, ((q, -.03), (q, .03)), ((0, -.02), (0, 0)), ((0, 0), (1, .01)), "wood", "#7b6347", open="-z")
    import random as rn; g = rn.Random(7); k = pick(lod, 8, 7, 5); n = pick(lod, 6, 5, 4)
    for i in range(k):
        q = (i+.5)/k; p = .30+.40*(i % 2); r = .24+.05*g.random(); h = .34+.12*g.random(); col = ("#4a5c32", "#5a6b38", "#3e532f")[i % 3]; V = []; a0 = g.random()*6; core = srgb(col)*(.62 if lod == 0 else 1)
        for z, t in ((-.08, .72), (h*.45, 1.0), (h*.85, .60)):
            for j in range(n): a = a0+2*math.pi*j/n; w = t*r*(.82+.36*g.random()); V.append((w*math.cos(a), w*math.sin(a), z*(.9+.2*g.random())))
        V.append((0, 0, h*1.05)); F = [[t*n+j, t*n+(j+1) % n, (t+1)*n+(j+1) % n, (t+1)*n+j] for t in range(2) for j in range(n)]+[[2*n+j, 2*n+(j+1) % n, 3*n] for j in range(n)]
        b.raw(V, F, "moss", core, 75, anchors=[(q, 1, p)]*len(V))
        if lod: continue
        V = []; F = []; g2 = rn.Random(i % 2)  # 잎: 바깥을 보는 마름모 조각. 무늬는 둘을 돌려 쓴다
        for j in range(26):
            a = g2.random()*2*math.pi; u = g2.random()*1.25-.1; s1 = .045+.035*g2.random(); d = Vector((math.cos(a)*math.cos(u), math.sin(a)*math.cos(u), math.sin(u))); o = Vector((d.x*.27, d.y*.27, .16+d.z*.26))
            m = (d+Vector((g2.random()-.5, g2.random()-.5, g2.random()*.7))*.7).normalized(); e = m.cross(Vector((0, 0, 1))).normalized(); f = e.cross(m).normalized(); i0 = len(V)
            V += [[round(x*200)/200 for x in q3] for q3 in (o-f*s1*1.7, o+e*s1, o+f*s1*1.7, o-e*s1)]; F.append([i0, i0+3, i0+2, i0+1] if e.cross(f).dot(m) < 0 else [i0, i0+1, i0+2, i0+3])
        b.raw(V, F, "leaf", col, 10, anchors=[(q, 1, p)]*len(V))


@part("skylight", size="S", stretch="xyz", ao=.15, tags="skylight")
def skylight(b, lod):
    """박공 천창: 방수턱, 알루미늄 틀, 유리. 길이는 가로(x), size[1] 은 용마루 높이"""
    k = .30; f = "#d4d8d8"
    abox(b, ((0, 0), (1, 0)), ((0, 0), (1, 0)), ((0, 0), (0, k)), "concrete", "#c8c6bf", bevel=.012 if lod == 0 else 0, open="-z")
    G = "#6f858a"; e = .05  # 위에서 내려다본 천창은 하늘을 비춰 회녹색으로 보인다. 반드르르한 면(tile)으로 둔다
    for y, s in ((0, 1), (1, -1)):
        A = [(0, 0, y), (1, 0, y), (1, 1, .5), (0, 1, .5)]; V = [(e, e*s, k), (-e, e*s, k), (-e, 0, -.02), (e, 0, -.02)]; b.raw(V, [[0, 1, 2, 3][::s]], "tile", G, anchors=A)
    for x, s in ((0, 1), (1, -1)): b.raw([(e*s, e, k), (e*s, -e, k), (e*s, 0, -.02)], [[0, 1, 2][::-s]], "alu", f, anchors=[(x, 0, 0), (x, 0, 1), (x, 1, .5)])
    abox(b, ((0, .02), (1, -.02)), ((.5, -.045), (.5, .045)), ((1, -.035), (1, .02)), "alu", f)
    m = pick(lod, 8, 4, 3)
    for i in range(m+1):
        q = i/m; o = e if i == 0 else -e if i == m else 0
        for y, s in ((0, 1), (1, -1)):
            V = [(o-.022, e*s-.012*s, k), (o+.022, e*s-.012*s, k), (o+.022, -.0, .012), (o-.022, 0, .012)]; b.raw(V, [[0, 1, 2, 3][::s]], "alu", f, anchors=[(q, 0, y), (q, 0, y), (q, 1, .5), (q, 1, .5)])


@part("pad", size="XS", stretch="xyz", tags="floor")
def pad(b, lod): abox(b, ((0, 0), (1, 0)), ((0, 0), (1, 0)), ((0, 0), (1, 0)), "concrete", "#b9b7af", bevel=.018, open="-z")


# ── 7. 바닥 표정 ─────────────────────────
@part("seam", size="XS", stretch="x", cast=False, tags="floor")
def seam(b, lod):
    """방수 도막 겹침 자국, 누름 콘크리트 줄눈. 폭은 size[2] 배(기준 0.10), 색은 자리 색"""
    V = [(0, -.05, .004), (0, -.05, .004), (0, .05, .004), (0, .05, .004)]; b.raw(V, [[0, 1, 2, 3]], "concrete", "@#ffffff", anchors=[(0, 0, .5), (1, 0, .5), (1, 0, .5), (0, 0, .5)])


@part("stain", size="XS", cast=False, tags="floor")
def stain(b, lod):
    """고인 물이 마른 자국(지름 2m 안팎). 색은 자리 색에 바깥에서 안으로 짙어지는 세 겹"""
    n = pick(lod, 22, 14, 9); r0 = [1+.16*math.sin(2*t+.6)+.10*math.sin(3*t+2.1)+.05*math.sin(5*t) for t in (2*math.pi*i/n for i in range(n))]
    P = lambda s, z: [(s*r0[i]*math.cos(2*math.pi*i/n)*1.15, s*r0[i]*math.sin(2*math.pi*i/n)*.82, z) for i in range(n)]
    V = P(1, .003)+P(.90, .004)+P(.62, .005)
    for j, c in ((0, "@#f3f2ee"), (1, "@#e6e4de")): b.raw(V[j*n:j*n+2*n], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "concrete", c)
    b.raw(P(.62, .005), [list(range(n))], "concrete", "@#dad8d0")


NOM = {"pipes": (3, .8, 1), "tray": (3, .4, 1), "stand": (1.0, .3, .5), "duct": (2.0, .7, .6), "stack-pipe": (.4, .4, 2.6), "house": (4, 3.4, 2.8), "ladder": (.6, .9, 3.4), "louver": (1.6, .1, 1.3), "rail": (2.4, .2, 1.1),
       "cap-metal": (2.4, .4, .1), "cap-conc": (2.0, .4, .1), "planter": (3.0, 1.0, .5), "skylight": (4.0, 2.0, 1.1), "pad": (2.0, 1.2, .2), "seam": (3, .2, .1)}
# 지금 자리표에 쓰는 곳이 없는 부품은 따로 묶는다. kit-roof.js 가 자리표에 그 종류가 있을 때만 받는다
MORE = {"chiller", "solar-thermal", "met-box", "cell", "planter"}
if __name__ == "__main__":
    ALL = PARTS[:]
    for name, keep in (("roof", False), ("roof-more", True)): PARTS[:] = [p for p in ALL if (p.id in MORE) == keep]; build(name, nominal=NOM)

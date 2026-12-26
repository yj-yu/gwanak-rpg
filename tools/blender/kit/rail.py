"""관악 부품 상자: 줄지어 이어지는 것(rail). 난간, 울타리, 가드레일, 옹벽 겉면과 두겁, 계단판, 경계석과 측구.
실행: /opt/blender/venv/bin/python tools/blender/kit/rail.py [부품 id ...] [--nopreview]

비탈에 놓는 법. 부품은 두 갈래다.
  눕는 것(stretch="x"): 관, 띠쇠, 널, W빔, 두겁, 경계석. 두 점 사이 거리만큼 늘이고 그 방향으로 기울여 놓는다. 양끝이 둥글거나 겹쳐서 꺾인 자리가 벌어지지 않는다
  미는 것(stretch="xy", 아래 SH): 세로살 칸, 철망, 벽 겉판. 정점의 z 붙는 자리를 x 와 같게 주어 size=[가로, 오르는 높이, 1] 로 놓으면
  세로 부재는 곧게 선 채 가로대만 비탈을 따라 평행사변형이 된다. 아래 정점과 위 정점이 같은 만큼 오르므로 높이는 부품에 정해진 그대로다
기둥(stretch="xy", x 붙는 자리 .5)은 size=[0, 높이, 1] 로 길이만 바뀐다. 높이는 맨 윗손잡이 가운데까지(post-ss, post-flat) 또는 기둥 꼭대기까지다.

실제 모양은 2026-08 로드뷰에서 눈으로 확인했다(그림은 저장소에 넣지 않는다): 29동 무늬 거푸집 옹벽과 두 줄 손잡이 스테인리스 난간,
142동 옹벽 두겁 위 W빔(보는 쪽이 기둥, 주차장 쪽이 빔), 69동 화강석 계단 가운데 T자 기둥 두 줄 손잡이, 75동 검은 철 울타리, 900동 가로 다섯 줄 난간,
312동과 300동의 격자 덮개 측구, 18동 자연석 쌓기, 9동과 12동 사이 갈색 목재 난간. 치수는 국내 규격(W빔 350mm, 지주 114.3mm, 레일 가운데 600mm, 메시 철선 5mm, 손잡이 지름 32~38mm)."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *

SS, GALV, TINT = "#c3c7c9", "#b1b7b9", "@#ffffff"
CONC, GRAN, GRAND = "#b2ada2", "#cdcac4", "#a5a29c"
SH = "xy"
NOM = {}


# ── 붙는 자리가 있는 도형 ─────────────────────────
def circ(r, n, start=0, ry=None):
    return [(r*math.cos(2*math.pi*(i+start)/n), (ry or r)*math.sin(2*math.pi*(i+start)/n)) for i in range(n)]


def rings(b, R, mat, color, cap0=True, cap1=True, smooth=None, closed=True):
    """R: [(정점 목록, 붙는 자리 목록 또는 하나)]. 고리끼리 잇는다. 고리는 밀고 가는 쪽에서 볼 때 시계 방향"""
    k = len(R[0][0]); V, A, F = [], [], []
    for vs, an in R:
        V += vs; A += an if isinstance(an, list) else [an]*k
    for i in range(len(R)-1):
        for j in range(k if closed else k-1):
            F.append([i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j])
    if closed and cap0: F.append(list(range(k))[::-1])
    if closed and cap1: F.append([(len(R)-1)*k+j for j in range(k)])
    b.raw(V, F, mat, color, smooth, anchors=A)


def xs(b, prof, st, mat, color, sh=False, **kw):
    """단면(y, z)을 x 로 민다. st: [(x 붙는 자리, x 치우침[, 배율[, y 옮김, z 옮김]])]. sh 면 비탈을 따라 민다"""
    R = []
    for s in st:
        g = s[2] if len(s) > 2 else 1; oy, oz = (s[3], s[4]) if len(s) > 4 else (0, 0)
        R.append(([(s[1], y*g+oy, z*g+oz) for y, z in prof], (s[0], s[0] if sh else 0, .5)))
    rings(b, R, mat, color, **kw)


def zs(b, prof, st, mat, color, at=(.5, 0, 0), sh=False, **kw):
    """단면(x, y)을 z 로 민다. st: [(z 붙는 자리, z 치우침[, 배율])]. at=(x 붙는 자리, x, y). sh 면 z 붙는 자리 대신 x 자리만큼 오른다"""
    R = []
    for s in st:
        g = s[2] if len(s) > 2 else 1
        R.append(([(x*g+at[1], y*g+at[2], s[1]) for x, y in prof], (at[0], at[0] if sh else s[0], .5)))
    rings(b, R, mat, color, **kw)


def tube(b, path, r, n, mat, color, nom=(1, 1), caps=True, smooth=70, up=(0, 1, 0)):
    """둥근 관을 길 따라. path: [(x 붙는 자리, x, z 붙는 자리, z, y[, 굵기 배율])]. nom 은 방향을 셈할 때 쓰는 기준 크기(가로, 세로)"""
    P = [Vector(((p[0]-.5)*nom[0]+p[1], p[4], p[2]*nom[1]+p[3])) for p in path]; U = Vector(up); R = []
    for i, p in enumerate(path):
        a = (P[i]-P[i-1]).normalized() if i else (P[1]-P[0]).normalized(); c = (P[i+1]-P[i]).normalized() if i < len(P)-1 else a
        t = (a+c).normalized(); s = t.cross(U).normalized(); w = s.cross(t).normalized(); m = 1/max(.4, t.dot(a)); e = (c-a); g = r*(p[5] if len(p) > 5 else 1); vs = []
        for j in range(n):
            q = -2*math.pi*(j+.5)/n; d = s*math.cos(q)*g+w*math.sin(q)*g
            if e.length > 1e-5: k = e.normalized(); d = d+k*d.dot(k)*(m-1)
            vs.append((p[1]+d.x, p[4]+d.y, p[3]+d.z))
        R.append((vs, (p[0], p[2], .5)))
    rings(b, R, mat, color, cap0=caps, cap1=caps, smooth=smooth)


def slab(b, x, y, z, mat, color, sh=False, bevel=0, open="", smooth=None):
    """네모 막대. x=((붙는 자리, 치우침), (붙는 자리, 치우침)), z 도 같게(sh 면 두 번째 값만 쓴다), y=(앞, 뒤). open 에 든 면은 뺀다. bevel 은 x 로 가는 네 모서리"""
    y0, y1 = y; (a0, d0), (a1, d1) = x; (k0, z0), (k1, z1) = z; e = bevel if b.lod < 2 else 0
    pr = [(y1, z0, k0), (y1, z1, k1), (y0, z1, k1), (y0, z0, k0)] if not e else [(y1, z0+e, k0), (y1, z1-e, k1), (y1-e, z1, k1), (y0+e, z1, k1), (y0, z1-e, k1), (y0, z0+e, k0), (y0+e, z0, k0), (y1-e, z0, k0)]
    R = [([(d, p[0], p[1]) for p in pr], [(a, a if sh else p[2], .5) for p in pr]) for a, d in ((a0, d0), (a1, d1))]
    k = len(pr); V = R[0][0]+R[1][0]; A = R[0][1]+R[1][1]; F = []
    side = {0: "+y", 1: "+z", 2: "-y", 3: "-z"} if not e else {0: "+y", 2: "+z", 4: "-y", 6: "-z"}
    for j in range(k):
        if side.get(j, "") and side[j] in open: continue
        F.append([j, (j+1) % k, k+(j+1) % k, k+j])
    if "-x" not in open: F.append(list(range(k))[::-1])
    if "+x" not in open: F.append([k+j for j in range(k)])
    b.raw(V, F, mat, color, smooth, anchors=A)


def bolt(b, at, rot=(0, 0, 0), r=.011, h=.007, mat="galv", color="#a4aaad", n=6):
    b.cyl(r, h, at, rot, mat, color, n=n, caps="top", bevel=.002 if n > 5 else 0)


def flange(b, l, r, mat, color, bolts=4, square=False):
    """바닥 받침판과 앵커 볼트"""
    n = (18, 10, 4)[l]
    if square: b.box(r*2, r*2, .008, mat=mat, color=color, bevel=.002 if l == 0 else 0, open="-z")
    else: b.cyl(r, .006, mat=mat, color=color, n=n, caps="top", bevel=.002, start=45 if n == 4 else 0)
    if l == 0:
        k = r*(.76 if square else .72)
        for i in range(bolts):
            a = math.radians(45+360*i/bolts); q = 1.18 if square else 1; bolt(b, (k*q*math.cos(a), k*q*math.sin(a), .008 if square else .006), r=.0085, h=.009)


# ── 난간 ─────────────────────────
def _pipe(b, l, mat, color):
    if l == 0: st, n = [(0, -.019, .45), (0, -.011, .84), (0, 0), (1, 0), (1, .011, .84), (1, .019, .45)], 14
    elif l == 1: st, n = [(0, -.012, .7), (0, 0), (1, 0), (1, .012, .7)], 8
    else: st, n = [(0, -.006), (1, .006)], 4
    xs(b, circ(.025, n, .5), st, mat, color, smooth=(60, 80, 120)[l])


@part("pipe-ss", "XS", stretch="x", ground=False)
def f(b, l): _pipe(b, l, "stainless", SS)          # 지름 50mm 관. size=[길이, 지름/.05, 지름/.05]


@part("pipe-paint", "XS", stretch="x", ground=False)
def f(b, l): _pipe(b, l, "paint", TINT)


@part("post-ss", "XS", stretch=SH)
def f(b, l):  # 가는 기둥 + 받침 + 손잡이를 받는 핀과 안장. 높이는 손잡이 관 가운데까지
    n = (14, 8, 4)[l]; b.anchor(.5, 0)
    if l < 2: flange(b, l, .058, "stainless", SS)
    r = .0215
    zs(b, circ(r, n, .5), [(0, .004)]+([(0, .05)] if l == 0 else [])+[(1, -.062)]+([(1, -.055, .8), (1, -.052, .45)] if l == 0 else []), "stainless", SS, cap0=False, smooth=(60, 80, 120)[l])
    if l == 0:
        zs(b, circ(r+.006, n, .5), [(0, .006, 1.0), (0, .016, .82)], "stainless", "#b4b8ba", cap0=False, cap1=False)   # 용접 자리 덮는 고리
        zs(b, circ(.0065, 8), [(1, -.055), (1, -.024)], "stainless", SS, cap0=False, cap1=False)
        b.anchor(.5, 1); b.raw([(sx*.032, y, z) for sx in (-1, 1) for y, z in ((-.017, -.017), (0, -.0265), (.017, -.017), (.015, -.0145), (0, -.0235), (-.015, -.0145))],
            [[0, 6, 7, 1], [1, 7, 8, 2], [2, 8, 9, 3], [5, 11, 6, 0], [0, 1, 4, 5], [1, 2, 3, 4], [6, 11, 10, 7], [7, 10, 9, 8]], "stainless", SS)
    else: zs(b, circ(.010, 4, .5), [(1, -.064), (1, -.02)], "stainless", SS, cap0=False, cap1=False)


@part("loop-ss", "XS", stretch=SH, ground=False)
def f(b, l):  # 계단 끝에서 윗손잡이가 앞으로 나와 둥글게 내려와 아랫손잡이로 돌아오는 고리. size=[내민 길이, 두 손잡이 사이, 1]. 왼쪽 끝이 손잡이에 닿는다
    q = (6, 3, 1)[l]; r = .07; P = [(0, 0, 1, 0, 0)]
    P += [(1, -r+r*math.sin(math.pi/2*i/q), 1, -r+r*math.cos(math.pi/2*i/q), 0) for i in range(q+1)]
    P += [(1, -r+r*math.cos(math.pi/2*i/q), 0, r-r*math.sin(math.pi/2*i/q), 0) for i in range(q+1)]
    P += [(0, 0, 0, 0, 0)]
    tube(b, P, .019, (12, 7, 4)[l], "stainless", SS, nom=(.3, .22), smooth=(60, 80, 120)[l])


@part("post-sleeve", "S", stretch=SH)
def f(b, l):  # 29동 난간 기둥: 굵은 기둥에 손잡이 두 줄이 물리는 소매 고리, 납작한 덮개. 높이는 꼭대기까지(윗손잡이는 40mm 아래)
    n = (18, 9, 5)[l]; r = .0302; s = (50, 80, 120)[l]; b.anchor(.5, 0)
    if l < 2: b.cyl(.052, .010, mat="stainless", color="#b8bcbe", n=n, caps="top", bevel=.004)
    zs(b, circ(r, n), [(0, 0), (0, .06), (1, -.262), (1, -.152), (1, -.088), (1, -.012)] if l == 0 else [(0, 0), (0, .06), (1, -.262), (1, -.012)], "stainless", SS, cap0=False, cap1=False, smooth=s)
    for z in (-.040, -.200):
        h, g = (.030, 1.16) if l == 0 else (.028, 1.14)
        zs(b, circ(r*g, n), ([(1, z-h, .90), (1, z-h+.004), (1, z+h-.004), (1, z+h, .90)] if l == 0 else [(1, z-h), (1, z+h)]), "stainless", "#cfd3d5", smooth=s, cap0=l < 2, cap1=l < 2)
    if l < 2: zs(b, circ(r*1.10, n), [(1, -.012), (1, -.004), (1, 0, .72)], "stainless", "#cfd3d5", smooth=s)


@part("panel-ssbal", "S", stretch=SH)
def f(b, l):  # 29동 난간 한 칸(약 2m): 윗손잡이 1.06m, 둘째 손잡이 .90m, 그 아래 살 아홉
    n = (14, 7, 4)[l]
    for z, r in ((1.06, .0243), (.90, .0243)): xs(b, circ(r, n, .5), [(0, 0, 1, 0, z), (1, 0, 1, 0, z)], "stainless", SS, sh=True, cap0=False, cap1=False, smooth=(60, 80, 120)[l])
    for i in range(9):
        a = (i+.5)/9
        if l < 2: zs(b, circ(.0108, (8, 4)[l], .5), [(0, -.02), (0, .885)], "stainless", SS, at=(a, 0, 0), sh=True, cap0=False, cap1=False, smooth=100)
        else: ribbon(b, a, .010, -.02, .885, "stainless", SS)


def sqbar(b, a, r, z0, z1, mat="paint", color=TINT):
    """가는 네모 살. 네 면을 머리카락만큼 떼어 놓는다. 모서리가 이어지면 살 전체가 닳은 모서리로 셈해져 녹슨 쇠처럼 얼룩진다"""
    g = r-.0003; V = []
    for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1)): V += [(c*r+s*g, s*r-c*g, z0), (c*r-s*g, s*r+c*g, z0), (c*r-s*g, s*r+c*g, z1), (c*r+s*g, s*r-c*g, z1)]
    b.raw(V, [[4*k, 4*k+1, 4*k+2, 4*k+3] for k in range(4)], mat, color, anchors=[(a, a, .5)]*16)


def ribbon(b, a, w, z0, z1, mat, color, y=0, sh=True):
    """멀리서 쓰는 살: 앞뒤 두 면"""
    V = [(-w, y, z0), (w, y, z0), (w, y, z1), (-w, y, z1)]; b.raw(V+V, [[0, 1, 2, 3], [7, 6, 5, 4]], mat, color, anchors=[(a, a if sh else 0, .5)]*8)


@part("panel-ssbar", "XS", stretch=SH)
def f(b, l):  # 900동, 12동 난간 한 칸(1.6m): 윗손잡이(높이 1.02m) 아래 가는 가로대 넷
    for z, r, n in ((1.02, .0212, (14, 7, 4)[l]), (.81, .0085, (6, 4, 3)[l]), (.61, .0085, (6, 4, 3)[l]), (.41, .0085, (6, 4, 3)[l]), (.21, .0085, (6, 4, 3)[l])):
        xs(b, circ(r, n, .5), [(0, 0, 1, 0, z), (1, 0, 1, 0, z)], "stainless", SS, sh=True, cap0=False, cap1=False, smooth=(60, 90, 130)[l])


@part("post-twin", "S", stretch=SH)
def f(b, l):  # 69동 계단 가운데 기둥: 네모 기둥 위 가로 받침에 손잡이 두 줄(가운데에서 앞뒤로 .17m). 손잡이 방향이 x
    b.anchor(.5, 0)
    if l < 2: b.box(.11, .13, .008, mat="stainless", color="#b9b7a8", bevel=.002 if l == 0 else 0, open="-z")
    if l == 0:
        for x in (-.04, .04):
            for y in (-.048, .048): bolt(b, (x, y, .008), r=.0075, h=.010)
    e = .003 if l == 0 else 0; pr = [(-.021+e, -.030), (.021-e, -.030), (.021, -.030+e), (.021, .030-e), (.021-e, .030), (-.021+e, .030), (-.021, .030-e), (-.021, -.030+e)] if e else [(-.021, -.030), (.021, -.030), (.021, .030), (-.021, .030)]
    zs(b, pr, [(0, .004), (1, -.040)], "stainless", SS, cap0=False)
    b.anchor(.5, 1); b.box(.036, .345, .010, (0, 0, -.043), mat="stainless", color=SS, bevel=.002 if l == 0 else 0)
    for s in (-1, 1): b.box(.036, .010, .020 if l == 0 else .02, (0, s*.170, -.043), mat="stainless", color=SS, open="-z")


@part("wallbr-ss", "XS", ground="wall")
def f(b, l):  # 벽 손잡이 받침. 원점은 벽 면, 손잡이 관 가운데 높이. 관은 벽에서 .07m
    n = (14, 8, 5)[l]
    if l < 2: b.lathe([(.034, 0), (.034, .003), (.030, .006), (.012, .006)] if l == 0 else [(.034, 0), (.032, .005)], n, (0, 0, -.070), (90, 0, 0), "stainless", SS, caps="top")
    b.tube([(0, .0, -.070), (0, -.045, -.070), (0, -.064, -.062), (0, -.070, -.044), (0, -.070, -.020)] if l == 0 else [(0, 0, -.07), (0, -.070, -.070), (0, -.070, -.02)], .0065, n=(8, 5, 3)[l], mat="stainless", color=SS, caps=False, smooth=80)
    if l == 0:
        b.box(.052, .030, .004, (0, -.070, -.024), mat="stainless", color=SS, bevel=.001)
        for i in range(3): a = math.radians(90+120*i); bolt(b, (.022*math.cos(a), -.004, -.070+.022*math.sin(a)), (90, 0, 0), r=.0045, h=.003, mat="stainless", color="#9fa4a6")


@part("pane-glass", "S", stretch=SH)
def f(b, l):  # 유리 난간 한 칸: 12mm 유리, 위아래 두 쌍의 물림쇠(기둥에서 .03m). 기둥은 post-ss, 손잡이는 pipe-ss
    z0, z1 = .09, .96
    slab(b, ((0, .042), (1, -.042)), (-.006, .006), ((0, z0), (0, z1)), "clear", "#dfeae6", sh=True)
    if l < 2:  # 자른 면은 짙은 옥색으로 보인다
        for z in (z1, z0-.0012): slab(b, ((0, .042), (1, -.042)), (-.006, .006), ((0, z), (0, z+.0012)), "glass", "#7fb3a0", sh=True, open="-z" if z > .5 else "+z")
    for a, s in ((0, 1), (1, -1)):
        for z in (.24, .80):
            slab(b, tuple(sorted(((a, s*.010), (a, s*.078)), key=lambda q: q[1])), (-.014, .014), ((0, z-.022), (0, z+.022)), "stainless", SS, sh=True, bevel=.004 if l == 0 else 0)
            if l == 0:
                for y, rx in ((-.014, 90), (.014, -90)): b.anchor(a, a); b.cyl(.006, .003, (s*.055, y, z), (rx, 0, 0), "stainless", "#9fa4a6", n=6, caps="top")


# ── 칠한 난간과 철 울타리 ─────────────────────────
@part("post-sq", "S", stretch=SH)
def f(b, l):  # 60mm 네모 기둥, 받침판, 사각뿔 덮개. 칠은 자리 색
    b.anchor(.5, 0)
    if l < 2: flange(b, l, .062, "paint", TINT, square=True)
    e = .004; r = .030
    pr = [(-r+e, -r), (r-e, -r), (r, -r+e), (r, r-e), (r-e, r), (-r+e, r), (-r, r-e), (-r, -r+e)] if l == 0 else [(-r, -r), (r, -r), (r, r), (-r, r)]
    zs(b, pr, [(0, .004 if l < 2 else 0), (1, -.026)], "paint", TINT, cap0=False, cap1=False)
    sq = [(-r, -r), (r, -r), (r, r), (-r, r)]
    if l == 0: zs(b, sq, [(1, -.030, 1.13), (1, -.018, 1.16), (1, -.016, 1.10), (1, 0, .12)], "paint", TINT, cap0=True, smooth=20)
    else: zs(b, sq, [(1, -.028, 1.12), (1, -.017, 1.12), (1, 0, .12)], "paint", TINT, cap0=False)


@part("panel-bal", "S", stretch=SH)
def f(b, l):  # 세로살 난간 한 칸(1.5m 안팎): 윗손잡이 1.10m, 살 14mm 열셋, 아랫대
    pr = rrect(.056, .034, .010, 2) if l == 0 else rrect(.056, .034, .010, 1) if l == 1 else [(.028, -.017), (.028, .017), (-.028, .017), (-.028, -.017)]
    xs(b, pr, [(0, 0, 1, 0, 1.083), (1, 0, 1, 0, 1.083)], "paint", TINT, sh=True, cap0=False, cap1=False, smooth=50)
    slab(b, ((0, 0), (1, 0)), (-.009, .009), ((0, 1.026), (0, 1.044)), "paint", TINT, sh=True, open="-x+x")
    slab(b, ((0, 0), (1, 0)), (-.013, .013), ((0, .085), (0, .125)), "paint", TINT, sh=True, open="-x+x", bevel=.003 if l == 0 else 0)
    if l < 2:
        for i in range(13): sqbar(b, (i+.5)/13, .007, .12, 1.03)
        if l == 0:  # 윗손잡이를 받치는 짧은 다리
            for i in (0, 4, 8, 12): sqbar(b, (i+.5)/13, .006, 1.04, 1.072)
    else:
        for i in range(9): ribbon(b, (i+.5)/9, .008, .12, 1.03, "paint", TINT)


@part("panel-iron", "S", stretch=SH)
def f(b, l):  # 75동 검은 철 울타리 한 칸(2m): 위 두 가로대 사이에 고리, 아랫대, 살 열다섯
    for z in (1.055, .935, .115): slab(b, ((0, 0), (1, 0)), (-.014, .014), ((0, z-.014), (0, z+.014)), "paint", TINT, sh=True, open="-x+x", bevel=.003 if l == 0 else 0)
    if l < 2:
        for i in range(15):
            if l: sqbar(b, (i+.5)/15, .0062, .12, .93)
            else: zs(b, circ(.007, 6), [(0, .12), (0, .93)], "paint", TINT, at=((i+.5)/15, 0, 0), sh=True, cap0=False, cap1=False, smooth=100)
        for i in range(0, 15, 2 if l == 0 else 4):  # 고리
            a = (i+.5)/15; m = (12, 6)[l]; R = []
            for k in range(m): q = 2*math.pi*k/m; c, s = math.cos(q), math.sin(q); R.append(([(c*(.044+u), v, .995+s*(.044+u)) for u, v in ((-.004, -.004), (.004, -.004), (.004, .004), (-.004, .004))], (a, a, .5)))
            R.append(R[0]); rings(b, R, "paint", TINT, cap0=False, cap1=False)
    else:
        for i in range(10): ribbon(b, (i+.5)/10, .008, .12, .93, "paint", TINT)


@part("post-flat", "XS", stretch=SH)
def f(b, l):  # 띠쇠 두 장을 맞댄 기둥(12mm 두 장, 사이 16mm). 높이는 윗손잡이 띠쇠 윗면까지
    b.anchor(.5, 0)
    if l < 2: b.box(.12, .11, .010, mat="paint", color=TINT, bevel=.002 if l == 0 else 0, open="-z")
    if l == 0:
        for x in (-.042, .042):
            for y in (-.037, .037): bolt(b, (x, y, .010), r=.008, h=.009)
    if l < 2:
        for x in (-.014, .014): slab(b, ((.5, x-.005), (.5, x+.005)), (-.031, .031), ((0, .006), (1, -.012)), "paint", TINT, open="-z", bevel=0)
        if l == 0:
            for a in (.30, .68): b.anchor(.5, a); b.cyl(.0125, .046, (-.023, 0, 0), (0, 90, 0), "paint", TINT, n=8, bevel=0)
    else: slab(b, ((.5, -.019), (.5, .019)), (-.031, .031), ((0, 0), (1, -.012)), "paint", TINT, open="-z")


@part("bar-flat", "XS", stretch="x", ground=False)
def f(b, l):  # 띠쇠 65 x 12mm. 놓을 때 size=[길이, 두께/.012, 폭/.065]. 윗면이 원점 높이
    e = .0025 if l == 0 else 0
    slab(b, ((0, -.004), (1, .004)), (-.0325, .0325), ((0, -.012), (0, 0)), "paint", TINT, bevel=e)


# ── 가드레일 ─────────────────────────
def wprof(l):
    """W빔 앞면 선(y 앞이 음수, z 가운데 0). 높이 350mm, 골 깊이 58mm"""
    if l == 0: return [(-.016, -.175), (-.006, -.172), (-.002, -.160), (-.010, -.143), (-.044, -.112), (-.056, -.098), (-.058, -.084), (-.052, -.068), (-.016, -.030), (-.004, -.014), (0, 0)]
    if l == 1: return [(-.012, -.175), (-.004, -.155), (-.056, -.100), (-.056, -.074), (0, -.008)]
    return [(-.004, -.175), (-.057, -.087), (0, 0)]


def wfull(l): h = wprof(l); return h+[(y, -z) for y, z in h[::-1]][(1 if h[-1][1] == 0 else 0):]


@part("wbeam", "S", stretch="x", ground=False)
def f(b, l):  # W빔 한 장(2~4m). 원점은 빔 가운데 높이, 뒷골이 기둥에 닿는 면. 앞(-y)이 찻길. 오른쪽 끝이 다음 장 위로 겹친다
    P = wfull(l); t = .0035; n = len(P)
    def sheet(x0, x1, o, ends):
        front = [(y-o, z) for y, z in P]; back = [(y-o+t, z) for y, z in P]
        rings(b, [([(d, y, z) for y, z in back+front[::-1]], (a, 0, .5)) for a, d in (x0, x1)], "galv", GALV, cap0=ends, cap1=ends, smooth=50)
    if l == 2:
        V, A, F = [], [], []
        for a in (0, 1): V += [(0, y, z) for y, z in P]; A += [(a, 0, .5)]*n
        F = [[j, n+j, n+j+1, j+1] for j in range(n-1)]; b.raw(V, F, "galv", GALV, 60, anchors=A); b.raw(V, [f_[::-1] for f_ in F], "galv", "#a3a9ab", 60, anchors=A); return
    if l == 0: sheet((0, -.02), (1, -.165), 0, False); sheet((1, -.165), (1, .02), 0, False)
    else: sheet((0, -.02), (1, .02), 0, False)
    if l == 0:  # 이음: 겹친 판과 볼트 여덟, 가운데 큰 볼트
        sheet((1, -.155), (1, .155), .004, True)
        for x in (-.105, .105):
            for z in (-.128, -.046, .046, .128):
                b.anchor(1, 0); b.lathe([(.016, 0), (.015, .005), (.008, .009)], 7, (x, -.030 if abs(z) > .1 else -.036, z), (90+(40 if (z > 0) == (abs(z) > .1) else -40), 0, 0), "galv", "#9da4a7", caps="top")
        for a in (.5, 1): b.anchor(a, 0); b.lathe([(.022, 0), (.020, .006), (.010, .011)], 9, (0, -.004, 0), (90, 0, 0), "galv", "#9da4a7", caps="top")


@part("post-wbeam", "S", stretch=SH)
def f(b, l):  # 원형 지주 114.3mm, 둥근 덮개, 빔을 받는 받침쇠. 높이는 빔 가운데(지면에서 .60m)까지. 원점은 기둥 가운데, 빔 뒷골은 앞 .115m
    n = (18, 10, 6)[l]; r = .0572
    zs(b, circ(r, n), [(0, 0), (0, .10), (1, -.13), (1, .13), (1, .185)] if l == 0 else [(0, 0), (1, .185)], "galv", GALV, cap0=False, cap1=False, smooth=(50, 60, 100)[l])
    b.anchor(.5, 1)
    b.lathe([(r*1.05, .172), (r*1.05, .188), (r*.80, .207), (r*.30, .218), (0, .220)] if l == 0 else [(r*1.04, .182), (r*.62, .212), (0, .220)] if l == 1 else [(r, .185), (0, .215)], n, mat="plastic", color="#8f979a", caps="none", smooth=60)
    b.box(.070, .062, .20, (0, -.084, -.10), mat="galv", color="#a7aeb0", bevel=.004 if l == 0 else 0, open="+y")
    if l == 0:
        for z in (-.06, .06): bolt(b, (.036, -.080, z), (0, 90, 0), r=.010, h=.008)


@part("end-wbeam", "S", ground=False)
def f(b, l):  # 끝단: 빔이 둥글게 말려 뒤로 돌아간다. 원점은 마지막 기둥 자리의 빔 뒷골, 오른쪽(+x)으로 이어진다
    P = wfull(1 if l < 2 else 2); q = (9, 5, 3)[l]; R = .115; t = .0035; n = len(P); path = [(0, 0, 0), (.10, 0, 0)]+[(.10+R*math.sin(math.pi*i/q), R-R*math.cos(math.pi*i/q), 180*i/q) for i in range(1, q+1)]+[(.02, 2*R, 180)]
    V, F = [], []; k = 2*n
    for x, y, a in path:
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        for o in (t, 0): V += [(x-(py+o)*s, y+(py+o)*c, z) for py, z in (P if o else P[::-1])]
    for i in range(len(path)-1):
        for j in range(k): F.append([i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j])
    F.append(list(range(k))[::-1]); F.append([(len(path)-1)*k+j for j in range(k)]); b.raw(V, F, "galv", GALV, 50)
    if l == 0:
        for z in (-.128, -.046, .046, .128): b.lathe([(.016, 0), (.015, .005), (.008, .009)], 7, (.05, -.030 if abs(z) > .1 else -.036, z), (90+(40 if (z > 0) == (abs(z) > .1) else -40), 0, 0), "galv", "#9da4a7", caps="top")


@part("refl", "XS", ground=False)
def f(b, l):  # 시선유도표지: 빔 위에 세우는 둥근 반사체(지름 100mm). 반사면은 자리 색(흰색, 노란색). 원점은 빔 가운데 높이의 뒷골
    n = (20, 12, 6)[l]
    if l < 2: b.box(.030, .004, .13, (0, .006, .10), mat="galv", color="#a7aeb0"); b.box(.030, .046, .004, (0, -.016, .172), mat="galv", color="#a7aeb0", open="")
    b.cyl(.053, .012, (0, -.002, .245), (90, 0, 0), "plastic", "#4b5154", n=n, bevel=.003, start=0)
    for y, rx in ((-.0145, 90), (-.0015, -90)): b.cyl(.044, .0015, (0, y, .245), (rx, 0, 0), "retro", TINT, n=n, caps="top")


# ── 울타리 ─────────────────────────
@part("strip-mesh", "S", stretch=SH, ground=False)
def f(b, l):  # 녹색 메시 휀스 한 단(가로 2m, 높이 .6m, 가운데 V 주름 하나). 두세 단을 쌓아 1.2m, 1.8m 를 만든다. 세로 철선 5mm, 간격 50mm
    zz = [(0, 0), (.272, 0), (.30, -.030), (.328, 0), (.6, 0)]
    if l == 0:
        tri = [(.0030, -.0017), (0, .0035), (-.0030, -.0017)]
        for i in range(39):
            a = (i+1)/40; rings(b, [([(x, y+yy, z) for x, y in tri], (a, a, .5)) for z, yy in zz], "paint", TINT, cap0=False, cap1=False, smooth=180)
        for z, yy in ((.003, 0), (.15, 0), (.272, 0), (.30, -.030), (.328, 0), (.45, 0)):
            xs(b, [(.0030, z*0-.0017), (0, .0035), (-.0030, -.0017)], [(0, 0, 1, yy+.005, z), (1, 0, 1, yy+.005, z)], "paint", TINT, sh=True, cap0=False, cap1=False, smooth=180)
    else:
        k = 10 if l == 1 else 0
        slab2 = lambda z0, z1, y0, y1: [b.raw([(0, y0, z0), (0, y0, z0), (0, y1, z1), (0, y1, z1)], [q], "mesh", TINT, anchors=[(0, 0, .5), (1, 1, .5), (1, 1, .5), (0, 0, .5)]) for q in ([0, 1, 2, 3], [3, 2, 1, 0])]
        slab2(0, .6, 0, 0)
        for z in (.003, .30): ribbonx(b, z, .006, -.012 if z > .1 else 0)


def ribbonx(b, z, h, y=0, mat="paint", color=TINT):
    """멀리서 쓰는 가로대: 앞뒤 두 면"""
    b.raw([(0, y, z-h), (0, y, z-h), (0, y, z+h), (0, y, z+h)]*2, [[0, 1, 2, 3], [7, 6, 5, 4]], mat, color, anchors=[(0, 0, .5), (1, 1, .5), (1, 1, .5), (0, 0, .5)]*2)


@part("net-link", "XS", stretch=SH, ground=False)
def f(b, l):  # 능형망 한 단(높이 1m). 둘레 관은 pipe-paint 로 따로 놓는다
    for q in ([0, 1, 2, 3], [3, 2, 1, 0]): b.raw([(0, 0, 0), (0, 0, 0), (0, 0, 1), (0, 0, 1)], [q], "mesh", TINT, anchors=[(0, 0, .5), (1, 1, .5), (1, 1, .5), (0, 0, .5)])
    if l == 0:
        for z in (.012, .5): xs(b, circ(.0026, 3), [(0, 0, 1, .004, z), (1, 0, 1, .004, z)], "paint", TINT, sh=True, cap0=False, cap1=False, smooth=180)


@part("post-round", "XS", stretch=SH)
def f(b, l):  # 60mm 둥근 지주, 둥근 덮개, 철망을 묶는 띠. 칠은 자리 색
    n = (14, 8, 5)[l]; r = .0302; s = (60, 80, 120)[l]; b.anchor(.5, 0)
    if l < 2: b.box(.26, .26, .05, (0, 0, -.02), mat="concrete", color="#a8a49b", bevel=.012 if l == 0 else 0, open="-z")
    zs(b, circ(r, n), [(0, 0), (0, .12), (1, -.018)] if l < 2 else [(0, 0), (1, -.018)], "paint", TINT, cap0=False, cap1=False, smooth=s)
    zs(b, circ(r*1.08, n), [(1, -.050), (1, -.020), (1, -.008, .80), (1, 0, .35)] if l == 0 else [(1, -.045), (1, -.018), (1, 0, .5)], "paint", TINT, smooth=s, cap0=False)
    if l == 0:
        for a in (.12, .5, .86): zs(b, circ(r*1.10, n), [(a, -.012), (a, .012)], "galv", "#9da4a7", smooth=s)


@part("post-log", "XS", stretch=SH)
def f(b, l):  # 버들골, 자하연 가의 낮은 나무 말뚝(지름 110mm): 모서리 깎은 머리, 밧줄 구멍
    n = (12, 8, 5)[l]; r = .054; s = (40, 60, 120)[l]; C = "#7a5a3f"
    zs(b, circ(r, n), [(0, -.02, 1.03), (1, -.022), (1, 0, .74)] if l < 2 else [(0, 0), (1, 0, .9)], "wood", C, cap0=False, smooth=s)
    if l == 0:
        b.anchor(.5, 1)
        for x, ry in ((.0525, 90), (-.0525, -90)): b.cyl(.017, .003, (x, 0, -.115), (0, ry, 0), "dark", "#2a211a", n=8, caps="top")


@part("rope", "XS", stretch=SH, ground=False)
def f(b, l):  # 처진 밧줄(지름 22mm, 2m 에 70mm 처짐). 양끝이 원점 높이. size=[거리, 높이 차, 1]
    k = (10, 6, 3)[l]; tube(b, [(i/k, 0, i/k, -.28*(i/k)*(1-i/k), 0) for i in range(k+1)], .011, (7, 4, 3)[l], "fabric", "#d8cfba", nom=(2, 0), caps=False, smooth=(80, 120, 180)[l])


@part("post-timber", "XS", stretch=SH)
def f(b, l):  # 9동과 12동 사이 갈색 목재 난간 기둥(100mm 각재, 덮개, 쇠 신발). 색은 자리 색
    r, e = .049, .005; pr = [(-r+e, -r), (r-e, -r), (r, -r+e), (r, r-e), (r-e, r), (-r+e, r), (-r, r-e), (-r, -r+e)] if l == 0 else [(-r, -r), (r, -r), (r, r), (-r, r)]
    zs(b, pr, [(0, 0), (1, -.030)], "wood", TINT, cap0=False, cap1=False); sq = [(-r, -r), (r, -r), (r, r), (-r, r)]
    zs(b, sq, [(1, -.034, 1.14), (1, -.014, 1.14), (1, 0, .72)] if l < 2 else [(1, -.03, 1.12), (1, -.004, 1.05)], "wood", TINT, cap0=l == 0)
    if l < 2: b.anchor(.5, 0); b.box(.108, .108, .07, mat="paint", color="#25282a", bevel=.002 if l == 0 else 0, open="-z")


@part("rail-board", "XS", stretch="x", ground=False)
def f(b, l):  # 난간 널 90 x 38mm 와 양끝 검은 꺾쇠. size=[길이, 폭/.09, 두께/.038]
    for x in ([((0, 0), (0, .07)), ((0, .07), (1, -.07)), ((1, -.07), (1, 0))] if l < 2 else [((0, 0), (1, 0))]): slab(b, x, (-.019, .019), ((0, -.045), (0, .045)), "wood", TINT, bevel=.005 if l == 0 else 0, open="-x+x")
    if l < 2:
        for a, d in ((0, (.0, .055)), (1, (-.055, 0))): slab(b, ((a, d[0]), (a, d[1])), (-.0215, .0215), ((0, -.0475), (0, .0475)), "paint", "#22262a", open="+x" if a else "-x")
        if l == 0:
            for a, x in ((0, .034), (1, -.034)):
                for y, rx in ((-.0215, 90), (.0215, -90)): b.anchor(a, 0); b.cyl(.006, .004, (x, y, 0), (rx, 0, 0), "galv", "#8d9497", n=6, caps="top")


@part("panel-design", "S", stretch=SH)
def f(b, l):  # 디자인 휀스 한 칸(2m x 1.2m): 짙은 틀에 나무 색 가로널 여섯, 세로 받침 둘
    for z, h in ((.10, .020), (1.165, .020)): slab(b, ((0, 0), (1, 0)), (-.02, .02), ((0, z-h), (0, z+h)), "paint", "#3b4043", sh=True, open="-x+x", bevel=.003 if l == 0 else 0)
    zz = .150
    for i, h in enumerate((.150, .110, .150, .150, .110, .150)):
        slab(b, ((0, .004), (1, -.004)), (-.012, .010), ((0, zz), (0, zz+h)), "wood", TINT, sh=True, bevel=.004 if l == 0 else 0, open="" if l < 2 else "-x+x"); zz += h+.018
    if l < 2:
        for a in (.25, .75):
            slab(b, ((a, -.02), (a, .02)), (.010, .030), ((0, .12), (0, 1.15)), "paint", "#3b4043", sh=True, open="-z+z")
            if l == 0:
                for z in (.225, .373, .521, .689, .837, .985): b.anchor(a, a); b.cyl(.005, .002, (0, -.012, z), (90, 0, 0), "galv", "#9aa0a3", n=6, caps="top")


@part("gate-mesh", "S")
def f(b, l):  # 휀스 문짝(폭 1.0m, 높이 1.75m, 경첩은 왼쪽): 둥근 관 틀, 가로대, 철망, 손잡이 쇠, 경첩
    n = (10, 6, 4)[l]; q = (4, 2, 1)[l]; r = .10; X, Z0, Z1 = .46, .08, 1.75; P = []
    for cx, cz, a in ((X-r, Z1-r, 0), (-X+r, Z1-r, 90), (-X+r, Z0+r, 180), (X-r, Z0+r, 270)): P += [(cx+r*math.cos(math.radians(a+90*i/q)), 0, cz+r*math.sin(math.radians(a+90*i/q))) for i in range(q+1)]
    b.tube(P, .0212, n=n, mat="paint", color=TINT, loop=True, smooth=(60, 80, 120)[l]); b.tube([(-X, 0, .92), (X, 0, .92)], .017, n=n, mat="paint", color=TINT, caps=False, smooth=(60, 80, 120)[l])
    o, m = [(-X, Z0), (X, Z0), (X, Z1), (-X, Z1)], [(-X+.09, Z0+.09), (X-.09, Z0+.09), (X-.09, Z1-.09), (-X+.09, Z1-.09)]  # 틀 그늘은 가장자리에만
    V = [(x, .004, z) for x, z in o+m]; F = [[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)]+[[4, 5, 6, 7]]
    b.raw(V+V, F+[[8+i for i in q_[::-1]] for q_ in F], "mesh", TINT)
    if l < 2:
        for z in (.35, 1.45): b.cyl(.013, .10, (-X-.034, 0, z-.05), mat="galv", color="#9da4a7", n=(10, 5)[l]); b.box(.05, .008, .04, (-X-.012, -.02, z-.02), mat="galv", color="#9da4a7")
        b.box(.07, .034, .14, (X-.005, -.012, .97), mat="galv", color="#959ca0", bevel=.004 if l == 0 else 0); b.tube([(X-.01, -.03, 1.05), (X-.01, -.07, 1.05), (X-.12, -.07, 1.05)], .008, n=(8, 4)[l], mat="galv", color="#a9b0b3", smooth=80)
        b.box(.016, .016, .34, (X-.06, -.028, .06), mat="galv", color="#9da4a7")


@part("post-open", "S", stretch=SH)
def f(b, l):  # 개방형 가드레일 지주: 안으로 기운 판 기둥과 관 받침 셋(.38, .63, .88m). 관은 pipe-paint 지름 76mm, 기둥 가운데에서 앞으로 .10m. 높이 .95m
    b.anchor(.5, 0); e = .003 if l == 0 else 0
    if l < 2: b.box(.20, .26, .014, (0, .01, 0), mat="paint", color=TINT, bevel=e, open="-z")
    side = [(-.07, .012), (.085, .012), (.070, .50), (.020, .95), (-.045, .95), (-.052, .50)]  # (y, z)
    w = .010; V = [(x, y, z) for x in (-w/2, w/2) for y, z in side]; k = len(side)
    b.raw(V, [[i, k+i, k+(i+1) % k, (i+1) % k] for i in range(k)]+[list(range(k)), [k+i for i in range(k)][::-1]], "paint", TINT) if False else None
    for i0, i1 in ((5, 0), (4, 5), (1, 2), (2, 3)):  # 앞뒤 판
        (y0, z0), (y1, z1) = side[i0], side[i1]
        if z0 > z1: y0, z0, y1, z1 = y1, z1, y0, z0
        t = .010; b.raw([(x, y, z) for (y, z) in ((y0, z0), (y1, z1)) for x, y in ((-.05, y-t/2), (.05, y-t/2), (.05, y+t/2), (-.05, y+t/2))], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], "paint", TINT)
    for x, d in ((-w/2, 1), (w/2, -1)): f_ = [(x, y, z) for y, z in side]; b.raw(f_, [list(range(k))[::d*-1]], "paint", TINT)
    for z in (.38, .63, .88):
        b.box(.09, .035, .05, (0, -.062, z-.025), mat="paint", color=TINT, bevel=e, open="+y")
        if l == 0: bolt(b, (0, -.048, z+.026), r=.008, h=.007)
    if l == 0:
        for x in (-.075, .075):
            for y in (-.09, .11): bolt(b, (x, y, .014), r=.012, h=.014)


@part("post-cable", "S", stretch=SH)
def f(b, l):  # 가드 케이블 지주: 114mm 관, 덮개, 줄 다섯을 무는 고리(.34~.86m, 간격 .13m). 줄은 pipe-paint 지름 18mm, 앞으로 .078m
    n = (16, 9, 5)[l]; r = .0572; s = (50, 70, 120)[l]; b.anchor(.5, 0)
    zs(b, circ(r, n), [(0, 0), (1, -.02)], "galv", GALV, cap0=False, cap1=False, smooth=s); zs(b, circ(r*1.04, n), [(1, -.035), (1, -.015), (1, 0, .6)] if l < 2 else [(1, -.02), (1, 0, .7)], "plastic", "#8f979a", cap0=False, smooth=60)
    if l < 2:
        for i in range(5):
            z = .34+.13*i; b.box(.042, .030, .046, (0, -.070, z-.023), mat="galv", color="#9da4a7", bevel=.004 if l == 0 else 0, open="+y")
            if l == 0: bolt(b, (0, -.085, z+.012), (90, 0, 0), r=.007, h=.006); bolt(b, (0, -.085, z-.012), (90, 0, 0), r=.007, h=.006)


# ── 옹벽 겉면과 두겁 ─────────────────────────
def poly_in(p, off):
    """x, z 다각형(반시계)의 변마다 off[i] 만큼 안으로 민 꼭짓점"""
    n = len(p); L = []
    for i in range(n):
        (x0, z0), (x1, z1) = p[i], p[(i+1) % n]; l = math.hypot(x1-x0, z1-z0) or 1e-9; nx, nz = -(z1-z0)/l, (x1-x0)/l; L.append((x0+nx*off[i], z0+nz*off[i], (x1-x0)/l, (z1-z0)/l))
    out = []
    for i in range(n):
        a, c = L[i-1], L[i]; d = a[2]*c[3]-a[3]*c[2]
        if abs(d) < .05: out.append((c[0], c[1])); continue
        t = ((c[0]-a[0])*c[3]-(c[1]-a[1])*c[2])/d; out.append((a[0]+a[2]*t, a[1]+a[3]*t))
    return out


def clip(p, W, H):
    """[0,W] x [-H,0] 로 자른다"""
    for ax, v, sg in ((0, 0, 1), (0, W, -1), (1, -H, 1), (1, 0, -1)):
        o = []
        for i in range(len(p)):
            a, c = p[i-1], p[i]; ia, ic = (a[ax]-v)*sg >= -1e-9, (c[ax]-v)*sg >= -1e-9
            if ia != ic: t = (v-a[ax])/(c[ax]-a[ax]); o.append((a[0]+(c[0]-a[0])*t, a[1]+(c[1]-a[1])*t))
            if ic: o.append(c)
        p = o
        if len(p) < 3: return []
    q = [p[0]]
    for c in p[1:]:
        if math.dist(c, q[-1]) > 1e-4: q.append(c)
    return q[:-1] if len(q) > 3 and math.dist(q[0], q[-1]) < 1e-4 else q


def stone(b, p, W, H, y0, d, bev, gap, mat, color, rg, l, lump=.010, seam=True):
    """벽 겉판의 돌 하나. p 는 (x, z) 반시계, 윗선이 z 0. 칸 가장자리에서 잘린 변은 줄눈 없이 이웃 칸으로 이어진다. 앞이 -y"""
    n = len(p); on = lambda a, c: seam and ((abs(a[0]) < 1e-4 and abs(c[0]) < 1e-4) or (abs(a[0]-W) < 1e-4 and abs(c[0]-W) < 1e-4) or (abs(a[1]) < 1e-4 and abs(c[1]) < 1e-4) or (abs(a[1]+H) < 1e-4 and abs(c[1]+H) < 1e-4))
    E = [on(p[i], p[(i+1) % n]) for i in range(n)]; o = poly_in(p, [0 if e else gap for e in E]); q = poly_in(p, [0 if e else gap+bev*(1 if l == 0 else .22) for e in E]); V, F = [], []  # 멀리서 보는 단계는 모따기가 없으니 줄눈이 굵어 보이지 않게 돌을 키운다
    A = lambda x: (min(1, max(0, x/W)),)*2+(.5,)
    if l == 0:
        V = [(x, z, y0) for x, z in o]+[(x, z, y0-d-rg.uniform(-.25, .25)*lump) for x, z in q]; cx, cz = sum(x for x, _ in q)/n, sum(z for _, z in q)/n
        V.append((cx+rg.uniform(-.2, .2)*.1, cz+rg.uniform(-.2, .2)*.1, y0-d-lump*rg.uniform(.4, 1.2)))
        for i in range(n):
            j = (i+1) % n
            if not E[i]: F.append([i, j, n+j, n+i])
            F.append([n+i, n+j, 2*n])
    else:
        V = [(x, z, y0-d*.8) for x, z in (q if l == 1 else o)]; F = [list(range(n))]
    b.raw([(0, y, z) for x, z, y in V], F, mat, color, 24, anchors=[A(x) for x, z, y in V], ao=[.62]*n+[.97]*n+[1] if l == 0 else [1]*n)


def mortar(b, W, H, color, mat="concrete", y=0, ao=.84):
    """줄눈 바탕 한 장. 그늘(ao)은 굽지 않고 준다: 네 귀가 돌에 가려 0 으로 구워지면 결 그림이 없는 저품질에서 줄눈이 까맣고 굵어 보인다"""
    b.raw([(0, y, -H), (0, y, -H), (0, y, 0), (0, y, 0)], [[0, 1, 2, 3]], mat, color, anchors=[(0, 0, .5), (1, 1, .5), (1, 1, .5), (0, 0, .5)], ao=[ao]*4)


def shade(c, k, warm=0):
    r = srgb(c)*k; r = np.clip([r[0]+warm, r[1]+warm*.4, r[2]-warm*.6], 0, 1); return "#%02x%02x%02x" % tuple(int(round(x*255)) for x in r)


def masonry(b, l, seed):  # 견치돌 찰쌓기(골쌓기): 30cm 남짓 네모 돌을 모로 세워 맞물린다. 칸 1.70m x 1.70m, 위아래와 옆으로 이어진다
    W = H = 1.70; S = W/4; mortar(b, W, H, "#b8b4aa")
    for j in range(-1, 9):
        for i in range(-1, 5):
            cx, cz = (i+(j % 2)*.5)*S, -j*S/2; edge = cx < S*.55 or cx > W-S*.55 or cz > -S*.55 or cz < -H+S*.55
            key = (round(cx/W*8) % 8, round(-cz/H*8) % 8); rg = random.Random(key[0]*31+key[1]*7+(0 if edge else seed*101)); h = S/2
            J = 0 if edge else .024; p = [(cx+rg.uniform(-J, J), cz-h+rg.uniform(-J, J)), (cx+h+rg.uniform(-J, J), cz+rg.uniform(-J, J)), (cx+rg.uniform(-J, J), cz+h+rg.uniform(-J, J)), (cx-h+rg.uniform(-J, J), cz+rg.uniform(-J, J))]
            p = clip(p, W, H)
            if len(p) < 3 or abs(sum(p[k-1][0]*p[k][1]-p[k][0]*p[k-1][1] for k in range(len(p))))/2 < .004: continue
            stone(b, p, W, H, 0, rg.uniform(.012, .028) if not edge else .020, .017, .006, "rock", shade("#a9a69e", rg.uniform(.80, 1.14), rg.uniform(-.012, .024)), rg, l, 0 if edge else .018)


for k_, id_ in enumerate(("stone-a", "stone-b", "stone-c")):
    part(id_, "S", stretch=SH, ground=False, cast=False)(lambda b, l, k=k_: masonry(b, l, k+1))


@part("skin-liner", "M", stretch=SH, ground=False, cast=False)
def f(b, l):  # 29동과 142동의 무늬 거푸집 옹벽: 1m 거푸집 두 장(가로 2m, 높이 2.4m), ㄱ자로 맞물린 거친 돌 무늬
    W, H, CX, CZ = 2.0, 2.4, .25, .24; nx, nz = 8, 10; g = [[None]*nx for _ in range(nz)]; rg = random.Random(29); ids = 0; mortar(b, W, H, "#9a9285", ao=.72)
    SHP = [((0, 0), (1, 0), (0, 1)), ((0, 0), (1, 0), (1, 1)), ((0, 0), (0, 1), (1, 1)), ((0, 0), (0, 1), (-1, 1)), ((0, 0), (1, 0)), ((0, 0), (0, 1)), ((0, 0), (0, 1), (0, 2)), ((0, 0), (1, 0), (0, 1), (1, 1)), ((0, 0),)]; WT = [4, 4, 4, 4, 2, 3, 1.2, 1.2, .2]
    for j in range(nz):
        for i in range(nx):
            if g[j][i] is not None: continue
            for _ in range(60):
                c = rg.choices(SHP, WT)[0]; q = [(i+a, j+e) for a, e in c]
                if all(0 <= a < nx and 0 <= e < nz and a//4 == i//4 and g[e][a] is None for a, e in q): break
            else: q = [(i, j)]
            for a, e in q: g[e][a] = ids
            ids += 1
    tone = [shade("#a59d8e", rg.uniform(.80, 1.10), rg.uniform(-.004, .020)) for _ in range(ids)]; ph = [rg.uniform(0, 6.28) for _ in range(ids)]; an = [rg.choice((-1, 1))*rg.uniform(.6, 1.1) for _ in range(ids)]
    G, B = .0025, .014; at = lambda a, e: g[e][a] if 0 <= a < nx and 0 <= e < nz else None
    def rough(k, x, z): u = x*math.cos(an[k])+z*math.sin(an[k]); return .019+.013*math.sin(u*24+ph[k])+.007*math.sin(u*57+ph[k]*3+z*17)
    A = lambda x: (x/W, x/W, .5)
    for j in range(nz):
        for i in range(nx):
            k = g[j][i]; x0, x1, z1, z0 = i*CX, (i+1)*CX, -j*CZ, -(j+1)*CZ; o = [at(i, j+1) != k, at(i+1, j) != k or i == 3, at(i, j-1) != k, at(i-1, j) != k or i == 4]  # 아래 오른쪽 위 왼쪽
            e = (G+B, G+B*.22, G+.001)[l]; X = [x0+(e if o[3] else 0), (x0+x1)/2, x1-(e if o[1] else 0)]; Z = [z0+(e if o[0] else 0), (z0+z1)/2, z1-(e if o[2] else 0)]
            if l: X, Z = [X[0], X[2]], [Z[0], Z[2]]
            m = len(X); V = [(x, z, -rough(k, x, z) if l == 0 else -.017) for z in Z for x in X]; F = [[r*m+c, r*m+c+1, (r+1)*m+c+1, (r+1)*m+c] for r in range(m-1) for c in range(m-1)]
            if l == 0:  # 줄눈으로 내려가는 옆면
                for s_, ring in enumerate(([0, 1, 2], [2, 5, 8], [8, 7, 6], [6, 3, 0])):
                    if not o[s_]: continue
                    dx, dz = ((0, -B), (B, 0), (0, B), (-B, 0))[s_]; w = len(V); V += [(V[t][0]+dx, V[t][1]+dz, 0) for t in ring]; F += [[w, w+1, ring[1], ring[0]], [w+1, w+2, ring[2], ring[1]]]
            b.raw([(0, y, z) for x, z, y in V], F, "rock", tone[k], 50, anchors=[A(x) for x, z, y in V])


@part("skin-form", "S", stretch=SH, ground=False, cast=False)
def f(b, l):  # 노출 콘크리트 벽판: 유로폼 600 x 1200 줄눈, 폼타이 자리, 판마다 조금 다른 빛깔. 가로 1.8m, 높이 2.4m
    W, H = 1.8, 2.4; rg = random.Random(7); mortar(b, W, H, "#99958b", ao=.80)
    for j in range(2):
        for i in range(3):
            x0, z1 = i*.6, -j*1.2; p = [(x0, z1-1.2), (x0+.6, z1-1.2), (x0+.6, z1), (x0, z1)]; o, q = poly_in(p, [.0010]*4), poly_in(p, [.0040]*4); A = lambda x: (x/W, x/W, .5); d = .005+rg.uniform(0, .003); c = shade("#b4afa5", rg.uniform(.95, 1.04), rg.uniform(-.006, .008))
            V = [(x, z, 0) for x, z in o]+[(x, z, -d) for x, z in q]; F = [[4, 5, 6, 7]]+([[k, (k+1) % 4, 4+(k+1) % 4, 4+k] for k in range(4)] if l == 0 else [])
            b.raw([(0, y, z) for x, z, y in V], F, "concrete", c, 20, anchors=[A(x) for x, z, y in V])
            if l < 2:
                for tz in (.30, .90):  # 폼타이 구멍을 메운 자리: 살짝 들어간 짙은 원과 밝은 테
                    x, z, n = x0+.3, z1-tz, (10, 6)[l]
                    for r0, r1, y, cc in (((.0, .013, -d-.0006, "#6d6a63"), (.013, .021, -d-.0006, "#c2beb4")) if l == 0 else ((.0, .017, -d-.001, "#8b877e"),)):
                        V = [(r1*math.cos(2*math.pi*k/n), z+r1*math.sin(2*math.pi*k/n)) for k in range(n)]
                        if r0 == 0: b.raw([(vx, y, vz) for vx, vz in V], [list(range(n))], "concrete", cc, anchors=[A(x)]*n)
                        else: U = [(r0*math.cos(2*math.pi*k/n), z+r0*math.sin(2*math.pi*k/n)) for k in range(n)]; b.raw([(vx, y, vz) for vx, vz in V+U], [[k, (k+1) % n, n+(k+1) % n, n+k] for k in range(n)], "concrete", cc, anchors=[A(x)]*(2*n))


@part("block-geo", "S", stretch=SH, ground=False, cast=False)
def f(b, l):  # 보강토 블록: 450 x 200mm, 앞면을 쪼갠 세 면. 가로 1.8m, 높이 2m(열 단), 단마다 반 칸 엇갈림
    W, H, w, h = 1.8, 2.0, .45, .20; mortar(b, W, H, "#8f897e", ao=.74)
    for j in range(10):
        for i in range(-1, 5):
            x0 = (i+(j % 2)*.5)*w; p = clip([(x0, -(j+1)*h), (x0+w, -(j+1)*h), (x0+w, -j*h), (x0, -j*h)], W, H)
            if len(p) < 4: continue
            rg = random.Random((i % 4)*13+j*101); c = shade("#a99f92", rg.uniform(.88, 1.08), rg.uniform(-.004, .014)); stone(b, p, W, H, 0, .022, .022, .0025, "rock", c, rg, l, .014)


def cells(W, H, nx, nz, seed, jit=.36):
    """둥글둥글한 자연석을 쌓은 무늬: 흩뜨린 점의 보로노이 칸. 가장자리 점은 모든 변형이 같은 난수를 써서 이웃 판과 돌이 이어진다"""
    P = {}
    for j in range(nz):
        for i in range(nx):
            e = i in (0, nx-1) or j in (0, nz-1); r = random.Random(i*31+j*7+(0 if e else 1000+seed*101)); sx, sz = W/nx, H/nz
            P[i, j] = ((i+.5+(j % 2-.5)*.5+r.uniform(-jit, jit)*.8)*sx, -(j+.5+r.uniform(-jit, jit)*.7)*sz, e, i*31+j*7+(0 if e else 1000+seed*101))
    out = []; get = lambda i, j: (P[i % nx, j % nz][0]+(i//nx)*W, P[i % nx, j % nz][1]-(j//nz)*H, P[i % nx, j % nz][3])
    for j in range(-1, nz+1):
        for i in range(-1, nx+1):
            x, z, k = get(i, j); p = [(x-.8, z-.8), (x+.8, z-.8), (x+.8, z+.8), (x-.8, z+.8)]
            for dj in range(-3, 4):
                for di in range(-3, 4):
                    if (di, dj) == (0, 0): continue
                    u, v, _ = get(i+di, j+dj); nx_, nz_ = u-x, v-z; m = (u*u-x*x+v*v-z*z)/2; o = []
                    for t in range(len(p)):
                        a, c = p[t-1], p[t]; fa, fc = a[0]*nx_+a[1]*nz_-m, c[0]*nx_+c[1]*nz_-m
                        if (fa <= 0) != (fc <= 0): w = fa/(fa-fc); o.append((a[0]+(c[0]-a[0])*w, a[1]+(c[1]-a[1])*w))
                        if fc <= 0: o.append(c)
                    p = o
                    if len(p) < 3: break
                if len(p) < 3: break
            if len(p) < 3: continue
            # 아주 짧은 변은 없애 돌을 둥글게
            q = [c for t, c in enumerate(p) if math.dist(c, p[t-1]) > .035]; q = clip(q if len(q) > 2 else p, W, H)
            if len(q) >= 3 and abs(sum(q[t-1][0]*q[t][1]-q[t][0]*q[t-1][1] for t in range(len(q))))/2 > .0025: out.append((q, k))
    return out


def rubble(b, l, seed):  # 자연석 찰쌓기: 25~55cm 막돌을 모르타르로 붙인 담과 석축. 칸 2.0m x 1.6m
    W, H = 2.0, 1.6; mortar(b, W, H, "#b0ab9f")
    for p, k in cells(W, H, 6, 5, seed):
        rg = random.Random(k*17+3); tone = rg.choice(("#9c988e", "#a39a89", "#8e8c86", "#aaa294", "#94897a", "#9fa09b"))
        stone(b, p, W, H, 0, rg.uniform(.022, .040), .034, .009, "rock", shade(tone, rg.uniform(.82, 1.14), rg.uniform(-.010, .022)), rg, l, .030)


for k_, id_ in enumerate(("rubble-a", "rubble-b", "rubble-c")):
    part(id_, "S", stretch=SH, ground=False, cast=False)(lambda b, l, k=k_: rubble(b, l, k+1))


@part("skin-brick", "S", stretch=SH, ground=False, cast=False)
def f(b, l):  # 벽돌 담 겉면: 190 x 57mm 벽돌, 줄눈 10mm, 길이쌓기. 가로 1.6m(여덟 장), 높이 1.2m(열여덟 켜). 벽돌 색은 자리 색
    W, H, w, h, g = 1.6, 1.2, .2, 1.2/18, .005; A = lambda x: (x/W, x/W, .5)
    if l == 2: mortar(b, W, H, "@#dcd6d0", "brick", -.004, 1); return
    mortar(b, W, H, "#a8a298")
    for j in range(18):
        for i in range(-1, 8):
            x0 = max(0, (i+(j % 2)*.5)*w); x1 = min(W, (i+1+(j % 2)*.5)*w)
            if x1-x0 < .02: continue
            rg = random.Random((i % 8)*13+j*101); c = "@"+shade("#e9e4e0", rg.choice((.78, .92, 1, 1, 1.05, 1.08))*rg.uniform(.95, 1.04), rg.uniform(-.02, .03)); a, e = x0+(g if x0 > 0 else 0), x1-(g if x1 < W else 0); z1, z0 = -j*h-g, -(j+1)*h+g; y = -.006
            V = [(a, z0, y), (e, z0, y), (e, z1, y), (a, z1, y)]; F = [[0, 1, 2, 3]]
            if l == 0: V += [(a, z0, 0), (e, z0, 0), (e, z1, 0), (a, z1, 0)]; F += [[4, 5, 1, 0], [3, 2, 6, 7]]+([[5, 6, 2, 1]] if x1 < W else [])+([[7, 4, 0, 3]] if x0 > 0 else [])
            b.raw([(0, yy, z) for x, z, yy in V], F, "brick", c, 20, anchors=[A(x) for x, z, yy in V])


@part("skin-plain", "XS", stretch=SH, ground=False, cast=False)
def f(b, l):  # 미장하고 칠한 담 겉면(색은 자리 색): 넓은 판, 밑동 30cm 는 때가 타 조금 짙다. 가로 2.4m, 높이 2.4m
    W, H = 2.4, 2.4; n = (4, 2, 1)[l]; X = [W*i/n for i in range(n+1)]; Z = [0, -1.2, -H] if l == 0 else [0, -H]
    V = [(0, -.006, z) for z in Z for x in X]; F = [[(r+1)*(n+1)+c, (r+1)*(n+1)+c+1, r*(n+1)+c+1, r*(n+1)+c] for r in range(len(Z)-1) for c in range(n)]
    b.raw(V, F, "plaster", "@#f4f2ee", 30, anchors=[(x/W, x/W, .5) for z in Z for x in X])


@part("cope-tile", "S", stretch="x", ground=False)
def f(b, l):  # 기와를 얹은 담 머리(폭 .56m, 길이 1.2m): 두 비탈의 암키와 바탕, 수키와 다섯 줄, 용마루와 막새
    L = 1.2; rise, half = .20, .28; T, D = "#4b4e50", "#3a3d3f"; e = .0
    prof = [(-half, 0), (-half, .035), (0, rise), (half, .035), (half, 0)]
    xs(b, prof[::-1], [(0, 0), (1, 0)], "tile", D, cap0=True, cap1=True)
    n = 5; k = (6, 4, 3)[l]; r = .042
    for i in range(n):  # 수키와: 비탈을 타고 내려오는 반원 관
        t = (i+.5)/n
        for s in (-1, 1):
            R = []
            for q in ((0, .0), (1.03, 0)):
                y = s*half*q[0]; z = rise+(.035-rise)*q[0]+.004; vs = []
                for j in range(k+1):
                    a = math.pi*j/k; vs.append(((-1 if s > 0 else 1)*r*math.cos(a), y+s*(rise-.035)/math.hypot(half, rise-.035)*r*math.sin(a)*.6, z+half/math.hypot(half, rise-.035)*r*math.sin(a)))
                R.append((vs, (t, 0, .5)))
            rings(b, R, "tile", T, closed=False, smooth=60)
            if l == 0:  # 막새: 끝을 막은 둥근 낯
                vs, an = R[1]; b.raw(vs, [list(range(k+1))[::(1 if s > 0 else -1)]], "tile", "#5a5d5f", anchors=[an]*(k+1))
    m = (8, 6, 4)[l]; xs(b, [(.052*math.cos(math.pi*j/m), rise+.030+.050*math.sin(math.pi*j/m)) for j in range(m+1)]+[(-.052, rise-.02), (.052, rise-.02)], [(0, 0), (1, 0)], "tile", T, smooth=50)
    slab(b, ((0, 0), (1, 0)), (-.075, .075), ((0, rise-.03), (0, rise+.022)), "tile", D)


@part("panel-hoard", "S", stretch=SH, ground=False)
def f(b, l):  # 공사장 가림막 한 칸(가로 2m, 높이 2.35m): 골 깊이 25mm 의 접은 강판, 위아래 띠, 뒤 가로대 둘. 색은 자리 색
    H = 2.35; n = 10; pitch = 1/n; P = []
    for i in range(n): x = i*pitch; P += [(x, 0), (x+pitch*.45, 0), (x+pitch*.55, .025), (x+pitch*.90, .025)] if l < 2 else [(x, .012)]
    P += [(1, 0)]
    for f_, sg in ((0, 1), (.0012, -1)):
        V = [(0, -y+f_, z) for x, y in P for z in (.0, H)]; A = [(x, x, .5) for x, y in P for z in (0, 1)]
        F = [[2*i, 2*i+2, 2*i+3, 2*i+1] if sg > 0 else [2*i+1, 2*i+3, 2*i+2, 2*i] for i in range(len(P)-1)]; b.raw(V, F, "paint", "@#ffffff" if sg > 0 else "@#d8dadb", 20, anchors=A)
    if l < 2:
        for z in (.02, H-.03): slab(b, ((0, 0), (1, 0)), (-.032, .006), ((0, z), (0, z+.04)), "galv", "#b9bfc1", sh=True)
        for z in (.55, 1.75): slab(b, ((0, 0), (1, 0)), (.006, .046), ((0, z), (0, z+.04)), "galv", "#a7aeb1", sh=True)


@part("gabion", "M")
def f(b, l):  # 돌망태 2 x 1 x 1m: 성긴 막돌, 철망, 굵은 테두리 철선
    X, Y, Z = 2.0, 1.0, 1.0; rg = random.Random(5)
    faces = [((-X/2, -Y/2, 0), (1, 0, 0), (0, 0, 1), X, Z, 6, 4), ((-X/2, -Y/2, Z), (1, 0, 0), (0, 1, 0), X, Y, 5, 3), ((X/2, -Y/2, 0), (0, 1, 0), (0, 0, 1), Y, Z, 3, 3), ((-X/2, Y/2, 0), (0, -1, 0), (0, 0, 1), Y, Z, 3, 3)]
    for O, U, Vv, w, h, nu, nv in faces:
        O, U, Vv = Vector(O), Vector(U), Vector(Vv); N = U.cross(Vv); P = lambda u, v, d: tuple(O+U*u+Vv*v+N*(d-.03))
        b.raw([P(0, 0, 0), P(w, 0, 0), P(w, h, 0), P(0, h, 0)], [[0, 1, 2, 3]], "dark", "#37342f")
        for j in range(nv):
            for i in range(nu):
                cx, cy = (i+.5+(j % 2-.5)*.35)*w/nu, (j+.5)*h/nv; k = (5, 4, 4)[l]; r = w/nu*.64; a0 = rg.uniform(0, 6.28); c = shade("#a39e94", rg.uniform(.72, 1.12), rg.uniform(-.01, .03)); q = []
                for t in range(k): a = a0+2*math.pi*t/k; rr = r*rg.uniform(.82, 1.08); q.append((min(w, max(0, cx+rr*math.cos(a))), min(h, max(0, cy+rr*math.sin(a)*.92))))
                if l: b.raw([P(u, v, .02) for u, v in q], [list(range(k))], "rock", c); continue
                d = rg.uniform(.018, .034); m = [(cx+(u-cx)*.70, cy+(v-cy)*.70) for u, v in q]
                b.raw([P(u, v, 0) for u, v in q]+[P(u, v, d*.75) for u, v in m]+[P(cx, cy, d)], [[t, (t+1) % k, k+(t+1) % k, k+t] for t in range(k)]+[[k+t, k+(t+1) % k, 2*k] for t in range(k)], "rock", c, 40)
        b.raw([P(0, 0, .036), P(w, 0, .036), P(w, h, .036), P(0, h, .036)], [[0, 1, 2, 3]], "mesh", "#7f8688")
    if l < 2:
        for a, c in (((-1, -1, 0), (1, -1, 0)), ((-1, -1, 1), (1, -1, 1)), ((-1, 1, 1), (1, 1, 1)), ((-1, -1, 0), (-1, -1, 1)), ((1, -1, 0), (1, -1, 1)), ((-1, 1, 0), (-1, 1, 1)), ((1, 1, 0), (1, 1, 1)), ((-1, -1, 1), (-1, 1, 1)), ((1, -1, 1), (1, 1, 1)), ((0, -1, 0), (0, -1, 1)), ((0, -1, 1), (0, 1, 1))):
            b.tube([(a[0]*(X/2+.006), a[1]*(Y/2+.006), a[2]*(Z+.006)), (c[0]*(X/2+.006), c[1]*(Y/2+.006), c[2]*(Z+.006))], .0045, n=(5, 3)[l], mat="galv", color="#a4abae", smooth=100)


@part("cope-granite", "XS", stretch="x", ground=False)
def f(b, l):  # 화강석 두겁: 폭 .40m, 두께 .08m, 모서리 8mm. 원점은 밑면 가운데. size=[길이, 두께/.08, 폭/.40]
    e = .008 if l < 2 else 0; g = .0018
    slab(b, ((0, g), (1, -g)), (-.20, .20), ((0, 0), (0, .08)), "granite", GRAN, bevel=e)


@part("cope-conc", "XS", stretch="x", ground=False)
def f(b, l):  # 옹벽 콘크리트 두겁: 폭 .40m, 두께 .15m. 앞으로 조금 내민 처마 밑에 물끊기 홈
    e = .014 if l < 2 else 0; g = .002 if l < 2 else 0
    slab(b, ((0, g), (1, -g)), (-.20, .20), ((0, 0), (0, .15)), "concrete", "#b0aba0", bevel=e)
    if l == 0: slab(b, ((0, g), (1, -g)), (-.176, -.164), ((0, -.0006), (0, .0)), "dark", "#4a463f", open="-x+x+y-y+z")


@part("weep", "XS", ground="wall")
def f(b, l):  # 배수공: 벽에서 25mm 나온 관(지름 65mm)과 검은 속, 밑으로 흐른 물때
    n = (12, 7, 5)[l]; b.lathe([(.0325, 0), (.0325, .024), (.0310, .026), (.0275, .026), (.0275, .004)] if l == 0 else [(.0325, 0), (.0325, .025), (.027, .025)], n, (0, 0, 0), (90, 0, 0), "plastic", "#8b8f8f", caps="none", smooth=60)
    b.cyl(.0278, .001, (0, -(.004 if l == 0 else .0235), 0), (90, 0, 0), "dark", "#171614", n=n, caps="top")


# ── 계단 ─────────────────────────
def tread(b, l, mat, top, face, nose, grip, thick=.05, over=.020, joint=.0016):
    """디딤판 하나. size=[폭, 챌면 높이, 디딤 깊이]. 앞(-y)이 챌면, 원점은 챌면 밑 가운데(깊이의 가운데)"""
    e = .004 if l == 0 else 0; g = joint if l < 2 else 0; t = thick; pr = [(1, 0, 1, -t), (1, 0, 1, 0)]+([(0, -over+e, 1, 0), (0, -over, 1, -e)] if e else [(0, -over, 1, 0)])+[(0, -over, 1, -t)]  # (y 자리, y, z 자리, z)
    for a0, a1 in ((0, 1),):
        R = [([(d, p[1], p[3]) for p in pr], [(a, p[2], p[0]) for p in pr]) for a, d in ((a0, g), (a1, -g))]; k = len(pr); V = R[0][0]+R[1][0]; A = R[0][1]+R[1][1]
        F = [[j, (j+1) % k, k+(j+1) % k, k+j] for j in range(1, k)]; F += [list(range(k))[::-1], [k+j for j in range(k)]] if l == 0 else []; b.raw(V, F, mat, top, anchors=A)
    b.raw([(g, 0, 0), (-g, 0, 0), (-g, 0, -t), (g, 0, -t)], [[0, 1, 2, 3]], mat, face, anchors=[(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)])
    for y0, y1, z, c, m in grip if l < 2 else grip[:1]:
        b.raw([(g, y0, z), (-g, y0, z), (-g, y1, z), (g, y1, z)], [[0, 1, 2, 3]], m, c, anchors=[(0, 1, 0), (1, 1, 0), (1, 1, 0), (0, 1, 0)])


@part("step-granite", "XS", stretch="xyz", ground=False, cast=False)
def f(b, l):  # 69동 화강석 계단: 앞으로 20mm 내민 밝은 디딤판(두께 50mm), 조금 어두운 챌면, 앞코의 잔다듬 줄 셋
    tread(b, l, "granite", "#d0cabf", "#a69f94", .02, [(.022+.018*i, .031+.018*i, .0007, "#9d9a94", "granite") for i in range(3)])


@part("step-conc", "XS", stretch="xyz", ground=False, cast=False)
def f(b, l):  # 콘크리트 계단판과 쇠 논슬립(폭 38mm, 홈 두 줄). 색은 멀리서 보이는 landmarks.js 계단과 튀지 않게 맞췄다
    tread(b, l, "concrete", "#c5beb0", "#a39c8f", .0, [(-.004, .034, .0025, "#a99f86", "galv"), (.006, .010, .0031, "#4b473f", "rubber"), (.019, .023, .0031, "#4b473f", "rubber")], thick=.03, over=.004)


@part("step-deck", "S", stretch="xyz", ground=False, cast=False)
def f(b, l):  # 목재 데크 계단판: 140mm 널 두 장(틈 6mm), 뒤의 챌판, 나사. 색은 자리 색
    for (a0, y0), (a1, y1) in (((0, -.025), (.5, -.003)), ((.5, .003), (1, 0))):
        e = .004 if l == 0 else 0; pr = [(a1, y1, -.032), (a1, y1, 0-e)]+([(a1, y1-e, 0), (a0, y0+e, 0)] if e else [(a0, y0, 0)])+[(a0, y0, -e), (a0, y0, -.032)] if e else [(a1, y1, -.032), (a1, y1, 0), (a0, y0, 0), (a0, y0, -.032)]
        k = len(pr); V, A = [], []
        for a in (0, 1): V += [(0, y, z) for _, y, z in pr]; A += [(a, 1, q) for q, _, _ in pr]
        b.raw(V, [[j, (j+1) % k, k+(j+1) % k, k+j] for j in range(k)]+([list(range(k))[::-1], [k+j for j in range(k)]] if l < 2 else []), "wood", TINT, anchors=A)
    b.raw([(0, .004, 0), (0, .004, 0), (0, .004, -.032), (0, .004, -.032)], [[0, 1, 2, 3]], "wood", TINT, anchors=[(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)])
    if l == 0:
        for a in (.06, .5, .94):
            for q in (.22, .75): V = [(.004*math.cos(t*1.0472), .004*math.sin(t*1.0472), .0006) for t in range(6)]; b.raw(V, [list(range(6))], "galv", "#6d6f6c", anchors=[(a, 1, q)]*6)


@part("stringer", "XS", stretch=SH, ground=False)
def f(b, l):  # 데크 계단 옆 장선(38 x 235mm). size=[수평 길이, 오르는 높이, 1]. 윗선이 디딤판 코를 잇는 선에서 30mm 위
    slab(b, ((0, 0), (1, 0)), (-.019, .019), ((0, -.205), (0, .030)), "wood", TINT, sh=True, bevel=.004 if l == 0 else 0)


@part("cheek", "XS", stretch=SH, ground=False, cast=False)
def f(b, l):  # 계단 옆벽(69동): 콘크리트 몸체와 화강석 두겁. 디딤판 코를 잇는 선에서 두겁 윗면까지 .125m
    slab(b, ((0, 0), (1, 0)), (-.11, .11), ((0, -.95), (0, .068)), "concrete", "#a8a398", sh=True, open="-z+z" if l < 2 else "-z+z-x+x")
    slab(b, ((0, .0015), (1, -.0015)), (-.13, .13), ((0, .068), (0, .125)), "granite", GRAN, sh=True, bevel=.006 if l < 2 else 0)


@part("step-stone", "XS")
def f(b, l):  # 디딤돌: 자연스러운 판석(.55 x .40 x .07m)
    rg = random.Random(11); n = (11, 8, 5)[l]; P = [(.275*(1+.12*math.sin(a*3+1)+.07*math.sin(a*5))*math.cos(a), .20*(1+.10*math.sin(a*2+2)+.08*math.cos(a*5))*math.sin(a)) for a in (2*math.pi*i/n for i in range(n))]
    R = [([(x*g, y*g, z) for x, y in P]) for g, z in ((1.0, -.05), (1.0, .035), (.955, .052)) if l < 2 or z != .035]; k = n; V = [v for r in R for v in r]; F = [[i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j] for i in range(len(R)-1) for j in range(k)]
    m = len(R)-1; V.append((.02, -.01, .055)); F += [[m*k+j, m*k+(j+1) % k, len(V)-1] for j in range(k)]; b.raw(V, F, "granite", "#b7b3aa", 25)


# ── 바닥 가장자리 ─────────────────────────
def kerb(b, l, mat, color, w, h, e, chips=()):
    """경계석 1m. 원점은 찻길 쪽 앞면, 윗면이 z=h(놓을 때 size[1] 로 높이를 맞춘다). 앞(-y)이 찻길. chips: [(가운데 자리, 길이, 깊이)] 이 빠진 자리"""
    g = .0022 if l < 2 else 0; e = e if l < 2 else 0; q = .005 if l == 0 else 0; bot = -.10
    xx = [0, 1]
    if chips and l == 0:
        for c, L, d in chips: xx += [c-L*.5, c-L*.28, c, c+L*.30, c+L*.5]
    xx = sorted(xx); R = []; rg = random.Random(3)
    for a in xx:
        k = max([0]+[max(0, 1-abs(a-c)/(L*.5))**.6*d for c, L, d in chips]) if l == 0 else 0; k *= rg.uniform(.75, 1.15); x = g if a == 0 else -g if a == 1 else 0
        pr = [(w, bot), (w, h-q), (w-q, h)] if q else [(w, bot), (w, h)]; pr += [(e+k*1.25, h-k*.05), (0+k*.20, h-e-k)] if e else [(0, h)]; pr += [(0, bot)]
        R.append(([(x, y, z) for y, z in pr], (a, 0, .5)))
    k = len(R[0][0]); V = [v for r in R for v in r[0]]; A = [r[1] for r in R for _ in range(k)]; F, C = [], []
    for i in range(len(R)-1):
        mid = (xx[i]+xx[i+1])/2; hit = any(abs(mid-c) < L*.5 for c, L, d in chips) and l == 0
        for j in range(k-1): (C if hit and j == k-3 else F).append([i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j])
    if l < 2: F += [list(range(k))[::-1], [(len(R)-1)*k+j for j in range(k)]]
    b.raw(V, F, mat, color, 25, anchors=A)
    if C: b.raw(V, C, "rock", shade("#c9c5bd", 1.02), 25, anchors=A)


@part("kerb-granite", "XS", stretch="x", cast=False)
def f(b, l): kerb(b, l, "granite", TINT, .18, .15, .014)       # 화강석 경계석 180 x 1000mm. 굽은 길은 짧게 늘여 잇는다


@part("kerb-chip", "XS", stretch="x", cast=False)
def f(b, l): kerb(b, l, "granite", TINT, .18, .15, .014, ((.22, .16, .022), (.71, .09, .014), (.985, .07, .020)))   # 이 빠진 경계석


@part("kerb-conc", "XS", stretch="x", cast=False)
def f(b, l): kerb(b, l, "concrete", TINT, .15, .15, .020)   # 콘크리트 경계석 150 x 1000mm


@part("kerb-nick", "XS", stretch="x", cast=False)
def f(b, l): kerb(b, l, "concrete", TINT, .15, .15, .020, ((.55, .12, .016), (.02, .08, .018)))   # 이 빠진 콘크리트 경계석


@part("kerb-drop", "XS", stretch="x", cast=False)
def f(b, l):  # 낮춤 경계석(횡단보도, 차 드나드는 곳): 길 위로 2cm 만 나온다. 앞모서리를 넓게 눕히고 윗면은 뒤로 살짝 오른다. 놓는 법은 kerb-granite 와 같다(윗면이 z=.15)
    g = .0022 if l < 2 else 0; pr = [(.18, -.02), (.18, .15), (.050, .1465), (.012, .137), (0, .125), (0, -.02)] if l < 2 else [(.18, .0), (.18, .15), (.03, .144), (0, .0)]; k = len(pr)
    b.raw([(x, y, z) for x in (g, -g) for y, z in pr], [[j, j+1, k+j+1, k+j] for j in range(k-1)]+([list(range(k))[::-1], [k+j for j in range(k)]] if l < 2 else []), "granite", TINT, 25, anchors=[(0, 0, .5)]*k+[(1, 0, .5)]*k)


@part("gutter-l", "XS", stretch="x", cast=False)
def f(b, l):  # L형 측구 바닥판(폭 .30m, 1m 마다 줄눈). 원점은 경계석 앞면, 앞으로 뻗고 경계석 쪽이 6mm 낮다
    g = .003 if l < 2 else 0; pr = [(0, .004), (-.300, .010), (-.300, -.03), (0, -.03)]
    b.raw([(x, y, z) for x in (g, -g) for y, z in pr], [[0, 1, 5, 4], [1, 2, 6, 5]]+([[3, 2, 1, 0], [4, 5, 6, 7]] if l == 0 else []), "concrete", "#a7a298", anchors=[(0, 0, .5)]*4+[(1, 0, .5)]*4)


@part("gutter-u", "S", stretch="x", cast=False, ground=False)
def f(b, l):  # U형 측구와 격자 덮개(312동, 300동, 75동, 18동). 안목 .30m, 콘크리트 턱, 앵글 테, 30mm 간격 살. 덮개 두 장(1m). 길 위에 얹히므로 검은 바닥과 살을 2~14mm 높이에 둔다
    g = .002 if l < 2 else 0; Q = lambda y0, y1, z, mat, c: b.raw([(0, y0, z), (0, y1, z), (0, y1, z), (0, y0, z)], [[0, 3, 2, 1]], mat, c, anchors=[(0, 0, .5), (0, 0, .5), (1, 0, .5), (1, 0, .5)])
    for s in (-1, 1): slab(b, ((0, g), (1, -g)), tuple(sorted((s*.152, s*.222))), ((0, -.05), (0, .014)), "concrete", "#a9a49a", bevel=.004 if l == 0 else 0, open="-z" if l == 0 else "-z-x+x")
    if l < 2:
        for s in (-1, 1): slab(b, ((0, g), (1, -g)), tuple(sorted((s*.145, s*.152))), ((0, 0), (0, .0135)), "galv", "#8f9698", open="-z-x+x")
    if l == 0:
        Q(-.146, .146, .0025, "dark", "#45433e")
        for i in range(34):
            a = (i+.5)/34; b.raw([(x, y, z) for x in (-.0032, .0032) for y, z in ((-.145, .003), (-.145, .0125), (.145, .0125), (.145, .003))], [[0, 3, 2, 1], [4, 5, 6, 7], [1, 2, 6, 5]], "galv", "#8b9294", anchors=[(a, 0, .5)]*8)
        for y in (-.05, .05): Q(y-.0035, y+.0035, .0115, "galv", "#7c8385")
        b.raw([(x, y, .0132) for x in (-.004, .004) for y in (-.145, .145)], [[0, 2, 3, 1]], "dark", "#1b1a16", anchors=[(.5, 0, .5)]*4)
    else:
        Q(-.146, .146, .010, "dark", "#3b3d3b" if l == 1 else "#474947")
        if l == 1:
            for i in range(12): a = (i+.5)/12; b.raw([(x, y, .0112) for x in (-.007, .007) for y in (-.143, .143)], [[0, 2, 3, 1]], "dark", "#6b6f6e", anchors=[(a, 0, .5)]*4)


@part("ditch", "XS", stretch="x", cast=False)
def f(b, l):  # 산마루 측구, 도수로: 땅 위로 80mm 나온 콘크리트 턱 사이로 낙엽 쌓인 바닥. 안목 .30m
    e = .010 if l == 0 else 0; g = .002 if l < 2 else 0
    for s in (-1, 1): slab(b, ((0, g), (1, -g)), tuple(sorted((s*.15, s*.23))), ((0, -.12), (0, .08)), "concrete", "#a6a196", bevel=e, open="-z")
    b.raw([(0, y, z) for _ in (0, 1) for y, z in ((-.15, .016), (-.05, .004), (.06, .006), (.15, .018))], [[4, 5, 1, 0][::-1], [5, 6, 2, 1][::-1], [6, 7, 3, 2][::-1]], "soil", "#5a4c39", 60, anchors=[(0, 0, .5)]*4+[(1, 0, .5)]*4)


@part("edge-paver", "XS", stretch="x", cast=False)
def f(b, l):  # 화단 경계: 고압블록(200 x 100 x 60mm)을 세워 나란히 심은 줄. 1m 에 열 장, 붉은 것과 회색을 섞는다
    rg = random.Random(17)
    for i in range(10):
        a = (i+.5)/10; h = .095+rg.uniform(-.006, .008); c = shade(rg.choice(("#8c6154", "#966a5b", "#81584c", "#9a9893")), rg.uniform(.9, 1.08)); x = .047; e = .005 if l == 0 else 0
        slab(b, ((a, -x), (a, x)), (-.030, .030), ((0, -.08), (0, h)), "plaster", c, bevel=e, open="-z" if l == 0 else "-z" if i in (0, 9) else "-z-x+x")


@part("edge-rock", "S", stretch="x", cast=False)
def f(b, l):  # 화단 경계: 머리만 나온 모난 자연석 다섯(1.2m). 크기와 높이가 제각각이다
    rg = random.Random(41); n = (7, 6, 4)[l]
    for i, (a, w, d, h) in enumerate(((.09, .125, .12, .15), (.29, .160, .15, .21), (.50, .115, .11, .11), (.69, .145, .13, .17), (.90, .130, .15, .13))):
        c = shade("#aaa69c", rg.uniform(.84, 1.10), rg.uniform(-.008, .02)); q = rg.uniform(0, 6); R = []; W = [rg.uniform(.80, 1.14) for _ in range(n)]; tx, ty = rg.uniform(-.03, .03), rg.uniform(-.03, .03)
        for g, z in ((1.0, -.06), (1.04, h*.40), (.86, h*.78), (.50, h)) if l == 0 else ((1.0, -.03), (.98, h*.55), (.55, h)):
            R.append(([(w*g*W[k]*math.cos(t)+tx*z*5, d*g*W[(k+2) % n]*math.sin(t)+ty*z*5, z*(1+.10*math.sin(t+q)*(z > 0))) for k, t in enumerate(q+2*math.pi*k/n for k in range(n))], (a, 0, .5)))
        rings(b, R, "rock", c, cap0=False, smooth=26)


# 자연석 쌓기: Poly Haven(CC0) 바위 스캔을 줄여 쓴다. 18동 아래와 300동 옆처럼 밝은 회색 돌을 두세 줄 엇갈려 묻는다
_SCAN = {}


def boulder(b, l, slug, w, tri, gain, sat, rot=(0, 0, 0), sink=.18):
    if slug not in _SCAN:  # UV 이음새에서 갈라진 정점을 붙여야 면이 고르게 준다. 색을 읽을 UV 는 bmesh 가 지킨다
        ob = max(scan(slug), key=lambda o: len(o.data.polygons)); m = bmesh.new(); m.from_mesh(ob.data); bmesh.ops.remove_doubles(m, verts=m.verts, dist=max(ob.dimensions)*3e-5); bmesh.ops.dissolve_degenerate(m, edges=m.edges, dist=1e-6); m.to_mesh(ob.data); m.free(); _SCAN[slug] = ob
    ob = _SCAN[slug]; k = (slug, tri[l])
    if k not in _SCAN: _SCAN[k] = decimated(ob, tri[l])
    o = _SCAN[k]; P = np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); sc = w/max(hi[0]-lo[0], hi[1]-lo[1]); c = (lo+hi)/2
    with b.at((0, 0, 0), rot): n0 = len(b.f); add_scan(b, o, "rock", gain, 1.0, sat, at=(-c[0]*sc, -c[1]*sc, (-lo[2]-sink*(hi[2]-lo[2]))*sc), scale=sc)
    # 면마다 다른 색이면 깎은 보석처럼 각이 져 보인다. 이웃끼리 두 번 섞고 눈에 안 띄는 간격(3%)으로 모아 정점을 나눠 쓴다
    C = np.array(b.fc[n0:]); FV = [f for f in b.f[n0:]]; ids = {v: i for i, v in enumerate(sorted({v for f in FV for v in f}))}
    for _ in range(2):
        S = np.zeros((len(ids), 4))
        for f, c in zip(FV, C):
            for v in f: S[ids[v]] += (*c, 1)
        C = np.array([(S[[ids[v] for v in f], :3].sum(0)/S[[ids[v] for v in f], 3].sum()) for f in FV])
    m = C.mean(1); mm = m.mean(); C = C*((mm+(m-mm)*.8)/m)[:, None]; k = np.round(C.mean(1)/(mm*.03)).astype(int)
    for j in np.unique(k):
        c = C[k == j].mean(0)
        for i in np.where(k == j)[0]: b.fc[n0+i] = c


@part("boulder-a", "S", smooth=60)
def f(b, l): boulder(b, l, "boulder_01", 1.15, (520, 170, 52), 1.45, .45)


@part("boulder-b", "S", smooth=60)
def f(b, l): boulder(b, l, "namaqualand_boulder_05", 1.10, (480, 160, 50), 1.35, .35)


@part("boulder-c", "S", smooth=60)
def f(b, l): boulder(b, l, "namaqualand_boulder_04", 1.0, (480, 160, 50), 1.38, .16, sink=.12)


NOM.update({"pipe-ss": (1.5, 0, 0), "pipe-paint": (1.5, 0, 0), "post-ss": (0, 0, .9), "loop-ss": (.3, 0, .22), "post-sleeve": (0, 0, 1.1), "panel-ssbal": (2, 0, 0), "post-twin": (0, 0, .87), "panel-ssbar": (1.6, 0, 0), "cheek": (1.5, 0, 0), "pane-glass": (1.5, 0, 0),
            "post-sq": (0, 0, 1.15), "panel-bal": (1.5, 0, 0), "panel-iron": (2, 0, 0), "post-flat": (0, 0, 1.0), "bar-flat": (1.5, 0, 0), "wbeam": (2, 0, 0), "post-wbeam": (0, 0, .6),
            "strip-mesh": (2, 0, 0), "net-link": (2, 0, 0), "post-round": (0, 0, 1.9), "post-log": (0, 0, .7), "rope": (2, 0, 0), "post-timber": (0, 0, 1.1), "rail-board": (1.5, 0, 0), "panel-design": (2, 0, 0), "post-open": (0, 0, 0), "post-cable": (0, 0, .95),
            "stone-a": (1.7, 0, 0), "stone-b": (1.7, 0, 0), "stone-c": (1.7, 0, 0), "skin-liner": (2, 0, 0), "skin-form": (1.8, 0, 0), "block-geo": (1.8, 0, 0), "cope-granite": (1, 0, 0), "cope-conc": (2, 0, 0), "rubble-a": (2, 0, 0), "rubble-b": (2, 0, 0), "rubble-c": (2, 0, 0), "skin-brick": (1.6, 0, 0), "skin-plain": (2.4, 0, 0), "cope-tile": (1.2, 0, 0), "panel-hoard": (2, 0, 0),
            "step-granite": (1.2, .32, .15), "step-conc": (1.2, .32, .15), "step-deck": (1.2, .30, .16), "stringer": (1, 0, 0), "kerb-granite": (1, 0, 0), "kerb-chip": (1, 0, 0), "kerb-conc": (1, 0, 0), "kerb-nick": (1, 0, 0), "kerb-drop": (1, 0, 0),
            "gutter-l": (1, 0, 0), "gutter-u": (1, 0, 0), "ditch": (1.5, 0, 0), "edge-paver": (1, 0, 0), "edge-rock": (1.2, 0, 0)})

# ── 2026-12-26 거리 보충: 답사에서 "게임에 없는 난간"으로 남은 것들 ─────────────────────────
def clip3(p, W, H):
    """(x, z, y) 다각형을 [0,W] x [-H,0] 로 자른다. 깊이 y 도 같이 잇는다"""
    for ax, v, sg in ((0, 0, 1), (0, W, -1), (1, -H, 1), (1, 0, -1)):
        o = []
        for i in range(len(p)):
            a, c = p[i-1], p[i]; ia, ic = (a[ax]-v)*sg >= -1e-9, (c[ax]-v)*sg >= -1e-9
            if ia != ic: t = (v-a[ax])/(c[ax]-a[ax]); o.append(tuple(a[k]+(c[k]-a[k])*t for k in range(len(a))))
            if ic: o.append(c)
        p = o
        if len(p) < 3: return []
    return p


@part("skin-diamond", "S", stretch=SH, ground=False, cast=False)
def f(b, l):  # 순환도로 905 동쪽 축대(2026-08 로드뷰): 마름모 칸이 그물처럼 이어진 콘크리트 블록. 칸 .50 x .50m, 칸마다 위쪽에 흙 찬 집 모양 구멍, 아래쪽은 앞으로 흘러내린 오목한 면. 가로 2m, 높이 1m
    W, H, P, D, n = 2.0, 1.0, .5, .092, .030; h = P/2; base = "#b9b09f"
    hexa = [(h-n, 0), (n, h), (-n, h), (-h+n, 0), (-n, -h), (n, -h)]  # 오른쪽, 위 둘, 왼쪽, 아래 둘(반시계). 그물 마디는 납작하다
    hole = [(.088, .052), (0, .158), (-.088, .052), (-.074, -.022), (.074, -.022)]
    if l == 2: b.raw([(0, -D*.55, -H), (0, -D*.55, -H), (0, -D*.55, 0), (0, -D*.55, 0)], [[0, 1, 2, 3]], "concrete", "#a59c8c", anchors=[(0, 0, .5), (1, 1, .5), (1, 1, .5), (0, 0, .5)], ao=[.74]*4)
    for j in range(0, 5):
        for i in range(0, 5):
            if j % 2 and i == 4: continue
            cx, cz = (i+(.5 if j % 2 else 0))*P, -j*h; rg = random.Random((i % 4)*31+(j % 4)*7); k = rg.uniform(.90, 1.07); w = rg.uniform(-.006, .014); C = shade(base, k, w)
            def put(pts, c, smooth=60, ao=None):
                q = clip3([(x+cx, z+cz, y) for x, z, y in pts], W, H)
                if len(q) > 2: b.raw([(0, y, z) for x, z, y in q], [list(range(len(q)))], "concrete", c, smooth, anchors=[(min(1, max(0, x/W)),)*2+(.5,) for x, z, y in q], ao=None if ao is None else [ao]*len(q))
            if l == 2:  # 멀리서는 밝은 아랫면과 검은 구멍만. 그늘은 가까운 단계의 평균값을 준다
                put([(-h+n, 0, -D*.8), (-n, -h, -D*.8), (n, -h, -D*.8), (h-n, 0, -D*.8)], shade(base, k*.98, w), ao=.90); put([(-.088, -.02, -D*.82), (.088, -.02, -D*.82), (0, .150, -D*.82)], "#554b3e", ao=.62); continue
            r = .012 if l == 0 else .004; o = [(x, z, -D) for x, z in hexa]; q = [(x, z, -D) for x, z in poly_in(hexa, [r]*6)]; m = [(x, z, -.010) for x, z in hole]
            if l == 0: [put([o[t], o[(t+1) % 6], q[(t+1) % 6], q[t]], shade(base, k*1.05, w), 20) for t in range(6)]
            else: q = o
            lo, hi = shade(base, k*1.02, w), shade(base, k*.90, w); up = lambda c: None if l == 0 else .80 if c == hi else .95
            for f_, c in (((q[0], q[1], m[1], m[0]), hi), ((q[1], q[2], m[1]), hi), ((q[2], q[3], m[2], m[1]), hi), ((q[3], q[4], m[3], m[2]), lo), ((q[4], q[5], m[4], m[3]), lo), ((q[5], q[0], m[0], m[4]), lo)):
                if len(f_) == 4: put([f_[0], f_[1], f_[2]], c, ao=up(c)); put([f_[0], f_[2], f_[3]], c, ao=up(c))  # 비틀린 네모는 세모 둘로
                else: put(list(f_), c, ao=up(c))
            q2 = [(x, z, y) for x, z, y in m]; put(q2, "#564c3e", 20, None if l == 0 else .62)


ASH = (.28, .30, .29, .29)  # 켜 높이. 합 1.16m


def ashrows(seed, W=2.0):
    """켜마다 돌의 [왼쪽, 오른쪽, 열쇠]. 0, 2 켜는 돌 하나가 칸 경계에 걸치고(이웃 판과 이어진다) 1, 3 켜는 경계에 줄눈이 온다. 위아래 켜의 세로 줄눈은 9cm 넘게 어긋난다"""
    EDGE = {0: (.27, .21), 2: (.19, .30)}; out = []; up = []
    for j in range(4):
        L, R = (EDGE[j][0], W-EDGE[j][1]) if j in EDGE else (0, W); rg = random.Random(seed*97+j*13)
        for _ in range(4000):
            w = [rg.uniform(.35, .70) for _ in range(rg.choice((3, 4, 4, 5)))]; k = (R-L)/sum(w); w = [v*k for v in w]; x = [L]
            for v in w: x.append(x[-1]+v)
            if min(w) > .34 and max(w) < .71 and all(abs(p-q) > .09 for p in x[1:-1] for q in up): break
        else: raise SystemExit(f"켜 {j} 의 줄눈을 못 맞춤")
        row = [(x[i], x[i+1], seed*1000+j*50+i) for i in range(len(w))]
        if j in EDGE: row = [(0, L, j)]+row+[(R, W, j)]
        out.append(row); up = [v for v in x if 1e-3 < v < W-1e-3]
    return out


def dressed(b, l, W, x0, x1, z0, z1, key, cut=(False, False), base="#fbf9f4", d=None):
    """정으로 거칠게 다듬은 네모 돌 하나(앞이 -y, 줄눈 면이 y 0). cut 은 왼쪽, 오른쪽 변이 칸 경계에서 잘렸는지. 색은 자리 색을 곱한다"""
    rg = random.Random(key*7+5); g, e = .0050, (.011, .006, 0)[l]; k = rg.uniform(.83, 1.0); w = rg.uniform(-.010, .016); d = d or rg.uniform(.013, .022); c = srgb(shade(base, k, w))
    if l == 1: d *= .6  # 보통 단계(휴대폰은 이것이 가장 가까운 단계)는 얕게: 해를 등진 모따기가 굵은 검은 줄로 보이지 않는다
    a, z_ = [x0+(0 if cut[0] else g+e), x1-(0 if cut[1] else g+e)], [z0+g+e, z1-g-e]; nx = (max(2, round((a[1]-a[0])/.15)), max(1, round((a[1]-a[0])/.26)), 1)[l]; nz = (2, 1, 1)[l]
    X, Z = [a[0]+(a[1]-a[0])*i/nx for i in range(nx+1)], [z_[0]+(z_[1]-z_[0])*j/nz for j in range(nz+1)]; V, C, F = [], [], []
    for j, z in enumerate(Z):
        for i, x in enumerate(X):
            q = random.Random(key*31+j+1000) if (i == 0 and cut[0]) or (i == nx and cut[1]) else rg; rim = i in (0, nx) and not (cut[0] if i == 0 else cut[1]) or j in (0, nz)  # 경계의 점은 이웃 판과 같은 난수
            t, u = q.uniform(-1, 1), q.uniform(-1, 1); jx = 0 if i in (0, nx) or l else t*.018; V.append((x+jx, z+(0 if j in (0, nz) or l else u*.030), -d+(0 if l == 2 else (.0022*t if rim else .0085*u-.0018)))); C.append(np.clip(c*(1+.055*u*(l < 2 and not any(cut))), 0, 1))  # 경계에 걸친 돌은 한 빛깔이라야 이음매가 안 보인다
    m = nx+1; F += [[j*m+i, j*m+i+1, (j+1)*m+i+1, (j+1)*m+i] for j in range(nz) for i in range(nx)]; n = len(V)
    if l < 2:  # 둘레 모따기: 앞면 가장자리 점마다 줄눈 면의 점 하나
        S = [[i for i in range(m)], [j*m+nx for j in range(nz+1)], [nz*m+i for i in range(nx, -1, -1)], [j*m for j in range(nz, -1, -1)]]  # 아래, 오른쪽, 위, 왼쪽
        ex = lambda q: (V[q][0]-(e if not cut[0] and q % m == 0 else 0)+(e if not cut[1] and q % m == nx else 0), V[q][1]-(e if q < m else 0)+(e if q >= nz*m else 0), 0)
        B = {}
        for side_, r in enumerate(S):
            if (side_ == 1 and cut[1]) or (side_ == 3 and cut[0]): continue
            for q in r:
                if q not in B: B[q] = len(V); V.append(ex(q)); C.append(np.clip(c*.94, 0, 1))
            F += [[B[p], B[q], q, p] for p, q in zip(r, r[1:])]
    b.raw([(0, y, z) for x, z, y in V], F, "rock", "@#ffffff", (42, 88, 20)[l], anchors=[(min(1, max(0, x/W)),)*2+(.5,) for x, z, y in V], ao=[1]*n+[.66]*(len(V)-n), colors=[tuple(q) for q in C])


def ashlar(b, l, seed):  # 네모 화강석 켜쌓기: 켜 높이 28~30cm, 돌 너비 35~70cm, 정으로 거칠게 다듬은 앞면, 얕은 모르타르 줄눈. 칸 2.0m x 1.16m. 색은 자리 색
    W, H = 2.0, 1.16; mortar(b, W, H, "#aeaaa0", ao=.86); z = 0
    for h, row in zip(ASH, ashrows(seed)):
        for i, (x0, x1, key) in enumerate(row): edge = key < 50; dressed(b, l, W, x0, x1, z-h, z, key, (edge and i == 0, edge and i > 0), d=.018 if edge else None)
        z -= h


for k_, id_ in enumerate(("ashlar-a", "ashlar-b")):
    part(id_, "S", stretch=SH, ground=False, cast=False)(lambda b, l, k=k_: ashlar(b, l, k+1))


# 담 끝면(폭 .424m). 옆 겉판의 앞면까지 덮는다. 앞이 담이 끝나는 쪽
@part("end-ashlar", "XS", stretch=SH, ground=False, cast=False)
def f(b, l):  # 켜마다 모서리 돌 하나. 켜 높이는 ashlar 와 같다. 골쌓기 담의 끝에도 쓴다
    W, H = .424, 1.16; mortar(b, W, H, "#aeaaa0", ao=.86); z = 0
    for j, h in enumerate(ASH): dressed(b, l, W, 0, W, z-h, z, 9000+j, d=.018); z -= h


@part("end-rubble", "XS", stretch=SH, ground=False, cast=False)
def f(b, l):  # 막돌 다섯 켜: 한 켜에 하나나 둘, 귀가 둥근 돌
    W, H = .424, 1.6; mortar(b, W, H, "#b0ab9f"); z = 0
    for j, (h, s) in enumerate(((.33, 0), (.28, .24), (.37, 0), (.29, .17), (.33, 0))):
        for i, (x0, x1) in enumerate(((0, W),) if not s else ((0, s), (s, W))):
            rg = random.Random(j*19+i*7+3); r = lambda: rg.uniform(.022, .060); q = [r() for _ in range(8)]; t = shade(rg.choice(("#9c988e", "#a39a89", "#8e8c86", "#aaa294")), rg.uniform(.86, 1.12), rg.uniform(-.010, .022))
            p = [(x0+q[0], z-h), (x1-q[1], z-h), (x1, z-h+q[2]), (x1, z-q[3]), (x1-q[4], z), (x0+q[5], z), (x0, z-q[6]), (x0, z-h+q[7])]; stone(b, p if l < 2 else p[1::2], W, H, 0, .024, .030, .008, "rock", t, rg, l, .024, seam=False)
        z -= h


@part("end-block", "XS", stretch=SH, ground=False, cast=False)
def f(b, l):  # 보강토 블록 열 단
    W, H, h = .424, 2.0, .20; mortar(b, W, H, "#8f897e", ao=.74)
    for j in range(10): rg = random.Random(j*101+5); stone(b, [(0, -(j+1)*h), (W, -(j+1)*h), (W, -j*h), (0, -j*h)], W, H, 0, .020, .020, .0025, "rock", shade("#a99f92", rg.uniform(.88, 1.08), rg.uniform(-.004, .014)), rg, l, .012, seam=False)


@part("end-brick", "XS", stretch=SH, ground=False, cast=False)
def f(b, l):  # 벽돌 두 장 나비로 열여덟 켜. 색은 자리 색
    W, H, h, g = .424, 1.2, 1.2/18, .005; A = lambda x: (x/W, x/W, .5)
    if l == 2: mortar(b, W, H, "@#dcd6d0", "brick", -.004, 1); return
    mortar(b, W, H, "#a8a298")
    for j in range(18):
        for x0, x1 in ((0, W/2), (W/2, W)) if j % 2 else ((0, W/4), (W/4, W*3/4), (W*3/4, W)):
            rg = random.Random(int(x0*100)*13+j*101); c = "@"+shade("#e9e4e0", rg.choice((.78, .92, 1, 1, 1.05))*rg.uniform(.95, 1.04), rg.uniform(-.02, .03)); a, e, z1, z0 = x0+g*(x0 > 0), x1-g*(x1 < W), -j*h-g, -(j+1)*h+g
            b.raw([(0, -.006, z) for x, z in ((a, z0), (e, z0), (e, z1), (a, z1))], [[0, 1, 2, 3]], "brick", c, 20, anchors=[A(a), A(e), A(e), A(a)], ao=[1]*4)


NOM.update({"ashlar-a": (2, 0, 0), "ashlar-b": (2, 0, 0), "end-ashlar": (.424, 0, 0), "end-rubble": (.424, 0, 0), "end-block": (.424, 0, 0), "end-brick": (.424, 0, 0)})


@part("post-slat", "XS", stretch=SH)
def f(b, l):  # 순환도로 390 서쪽 개울 난간 기둥: 50mm 네모 관, 납작한 머리, 받침판. 색은 자리 색
    b.anchor(.5, 0); r, e = .025, .003
    if l < 2: flange(b, l, .055, "paint", TINT, square=True)
    pr = [(-r+e, -r), (r-e, -r), (r, -r+e), (r, r-e), (r-e, r), (-r+e, r), (-r, r-e), (-r, -r+e)] if l == 0 else [(-r, -r), (r, -r), (r, r), (-r, r)]
    zs(b, pr, [(0, .004 if l < 2 else 0), (1, 0)], "paint", TINT, cap0=False)


@part("panel-slat", "S", stretch=SH)
def f(b, l):  # 같은 난간 한 칸(2m, 높이 1.0m): 가는 가로대 여덟(28 x 12mm, 맨 위는 40mm), 뒤에서 잡는 납작 쇠 둘
    for i in range(8):
        z = .978-.1245*i; h = .020 if i == 0 else .014
        if l < 2: slab(b, ((0, 0), (1, 0)), (-.007, .007), ((0, z-h), (0, z+h)), "paint", TINT, sh=True, open="-x+x", bevel=.002 if l == 0 else 0)
        else: ribbonx(b, z, h)
    for a in (1/3, 2/3):
        if l < 2: slab(b, ((a, -.015), (a, .015)), (.007, .012), ((0, .09), (0, .99)), "paint", TINT, sh=True, open="-z+z")
        else: ribbon(b, a, .014, .09, .99, "paint", TINT, y=.009)


@part("post-cap", "XS", stretch=SH)
def f(b, l):  # 스테인리스 둥근 기둥(지름 60mm): 납작하게 둥근 덮개, 바닥 받침. 12동과 220동 앞 난간. 높이는 꼭대기까지(윗손잡이는 40mm 아래)
    n = (16, 9, 5)[l]; r = .030; s = (50, 70, 120)[l]; b.anchor(.5, 0)
    if l < 2: flange(b, l, .062, "stainless", "#b9bdbf")
    zs(b, circ(r, n), [(0, .004), (0, .07), (1, -.016)] if l < 2 else [(0, 0), (1, -.012)], "stainless", SS, cap0=False, cap1=False, smooth=s)
    zs(b, circ(r*1.06, n), [(1, -.018), (1, -.008), (1, 0, .55)] if l < 2 else [(1, -.014), (1, 0, .6)], "stainless", "#d3d7d9", cap0=False, smooth=s)


@part("panel-ring", "M", stretch=SH, ao=.7)
def f(b, l):  # 12동 앞 스테인리스 난간 한 칸(2m, 높이 .98m). 칸 여섯에 고리가 왼쪽 아래에서 오른쪽 위로 한 계단씩 오른다(다음 칸은 뒤집어 놓아 물결이 된다). 살은 위에서 모여 짧은 꼭지로 윗관에 닿는다
    S = "stainless"; n = (12, 7, 4)[l]; sm = (60, 90, 130)[l]
    for z, r in ((.94, .021), (.165, .016), (.055, .016)): xs(b, circ(r, n if r > .02 else max(4, n-4), .5), [(0, 0, 1, 0, z), (1, 0, 1, 0, z)], S, SS, sh=True, cap0=False, cap1=False, smooth=sm)
    for a in (.075, .925):
        if l < 2: zs(b, circ(.015, (8, 5)[l], .5), [(0, .165), (0, .93)], S, SS, at=(a, 0, 0), sh=True, cap0=False, cap1=False, smooth=100)
        else: ribbon(b, a, .014, .165, .93, S, SS)
    for i in range(6):
        a = .11+.13*(i+.5); c = .275+.069*i; R = .092; k = .112; A = lambda *p: [(a, x, a, z, y) for x, z, y in p]
        if l == 2:
            for s in (-1, 1):
                V = [(s*k-.009, 0, .165), (s*k+.009, 0, .165), (s*k+.009, 0, .72), (s*k-.009, 0, .72), (.010*(1 if s > 0 else 0), 0, .885), (.010*(0 if s > 0 else -1), 0, .87)]
                b.raw(V+V, [[0, 1, 2, 3], [3, 2, 4, 5], [9, 8, 7, 6], [11, 10, 8, 9]], S, SS, anchors=[(a, a, .5)]*12)
            m = 6; V = [(rr*math.cos(2*math.pi*t/m), 0, c+rr*math.sin(2*math.pi*t/m)) for rr in (R-.011, R+.011) for t in range(m)]; F = [[t, m+t, m+(t+1) % m, (t+1) % m] for t in range(m)]; b.raw(V+V, F+[[2*m+q for q in f_[::-1]] for f_ in F], S, SS, anchors=[(a, a, .5)]*(4*m)); continue
        for s in (-1, 1):
            leg = [(s*k, .165, 0), (s*k, .70, 0), (s*k*.93, .752, 0), (s*k*.55, .806, 0), (s*k*.12, .846, 0), (0, .880, 0)] if l == 0 else [(s*k, .165, 0), (s*k, .715, 0), (s*k*.10, .85, 0)]
            tube(b, A(*leg), .0075, (5, 3)[l], S, SS, caps=False, smooth=100)
        tube(b, A((0, .845, 0), (0, .93, 0)), .0085, (6, 3)[l], S, SS, caps=False, smooth=100)
        m = (14, 8)[l]; tube(b, A(*[(R*math.cos(2*math.pi*t/m), c+R*math.sin(2*math.pi*t/m), 0) for t in range(m+1)]), .0075, (5, 3)[l], S, SS, caps=False, smooth=100)
        tube(b, A((0, .165, 0), (0, c-R, 0)), .006, (4, 3)[l], S, SS, caps=False, smooth=110)


@part("panel-hoop", "S", stretch=SH, ao=.7)
def f(b, l):  # 220동 앞 스테인리스 난간 한 칸(2m, 높이 1.06m): 윗손잡이와 그 밑 가는 관 둘, 아래 관, 위를 둥글게 이은 살 일곱 쌍(말굽꼴). 말굽 머리가 둘째 관에 닿는다
    S = "stainless"; n = (14, 7, 4)[l]
    for z, r in ((1.02, .0212), (.90, .0125), (.785, .0105), (.12, .0125)): xs(b, circ(r, n if r > .02 else (8, 5, 3)[l], .5), [(0, 0, 1, 0, z), (1, 0, 1, 0, z)], S, SS, sh=True, cap0=False, cap1=False, smooth=(60, 90, 130)[l])
    for i in range(7):
        a = (i+.5)/7; k = .068; q = (6, 3, 0)[l]
        if l == 2:
            for s in (-1, 1): V = [(s*k-.009, 0, .12), (s*k+.009, 0, .12), (s*(k-.018)+.009, 0, .875), (s*(k-.018)-.009, 0, .875)]; b.raw(V+V, [[0, 1, 2, 3], [7, 6, 5, 4]], S, SS, anchors=[(a, a, .5)]*8)
            V = [(-k+.02, 0, .866), (k-.02, 0, .866), (k-.02, 0, .884), (-k+.02, 0, .884)]; b.raw(V+V, [[0, 1, 2, 3], [7, 6, 5, 4]], S, SS, anchors=[(a, a, .5)]*8); continue
        arc_ = [(a, k*math.cos(math.pi*t/q), a, .817+k*math.sin(math.pi*t/q), 0) for t in range(q+1)]
        tube(b, [(a, k, a, .12, 0)]+arc_+[(a, -k, a, .12, 0)], .0085, (6, 3)[l], S, SS, caps=False, smooth=100)


@part("post-twobar", "S", stretch=SH)
def f(b, l):  # 200동 뒤 개울가 난간 기둥(2015-10 로드뷰): 지름 114mm, 세로 홈이 파인 알루미늄 관, 테 두른 둥근 머리. 관 두 줄(지름 60mm, 높이 .80, .45m)은 pipe-paint. 높이 .93m, 색은 자리 색
    r = .054; b.anchor(.5, 0)
    if l == 0:
        P = []
        for i in range(12): a = 2*math.pi*i/12; P += [((r-d)*math.cos(a+o), (r-d)*math.sin(a+o)) for o, d in ((-.20, 0), (.20, 0), (.2618, .0045))]
        zs(b, P, [(0, 0), (0, .10), (1, -.075)], "paint", TINT, cap0=False, cap1=False, smooth=30)
    else: zs(b, circ(r, (9, 5)[l-1]), [(0, 0), (1, -.075)], "paint", TINT, cap0=False, cap1=False, smooth=(60, 120)[l-1])
    n = (16, 9, 5)[l]; zs(b, circ(r*1.10, n), [(1, -.078), (1, -.050), (1, -.046, .94), (1, -.028, .92), (1, -.010, .70), (1, 0, .28)] if l == 0 else [(1, -.078), (1, -.045), (1, -.018, .82), (1, 0, .30)] if l == 1 else [(1, -.078), (1, -.040), (1, 0, .4)], "paint", TINT, cap0=l == 0, smooth=(40, 50, 90)[l])
    if l == 0:
        for z in (.80, .45):
            b.anchor(.5, 0)
            for s in (-1, 1): b.cyl(.036, .010, (s*(r-.004), 0, z), (0, 90*s, 0), "paint", TINT, n=12, caps="top", bevel=.002)  # 관이 드는 자리의 테
            b.cyl(.008, .003, (0, -r+.001, z), (90, 0, 0), "galv", "#8d9497", n=6, caps="top")


@part("post-balr", "XS", stretch=SH)
def f(b, l):  # 18동 서쪽 난간의 받침살: 12 x 50mm 납작 쇠와 턱 위 발판. 높이는 손잡이 밑까지. 색은 자리 색
    b.anchor(.5, 0); slab(b, ((.5, -.006), (.5, .006)), (-.025, .025), ((0, 0), (1, 0)), "paint", TINT, open="-z+z")
    if l < 2:
        b.box(.07, .11, .010, mat="paint", color=TINT, bevel=.002 if l == 0 else 0, open="-z")
        if l == 0: [bolt(b, (.018, y, .010), r=.007, h=.008) for y in (-.040, .040)]


@part("panel-balr", "S", stretch=SH)
def f(b, l):  # 18동 서쪽과 35동 뒤 나무 보행로 난간 한 칸(1.9m, 높이 1.04m): 납작 쇠 살(9 x 38mm, 간격 105mm)은 자리 색, 위는 붉은 갈색 합성목 손잡이(80 x 36mm)
    slab(b, ((0, -.004), (1, .004)), (-.040, .040), ((0, 1.004), (0, 1.040)), "wood", "#8f4a3c", sh=True, bevel=.006 if l < 2 else 0)
    for z0, z1 in ((.994, 1.004), (.052, .060)): slab(b, ((0, 0), (1, 0)), (-.020, .020), ((0, z0), (0, z1)), "paint", TINT, sh=True, open="-x+x")
    k = 18
    if l < 2:
        for i in range(k):
            a = (i+.5)/k; V = [(x, y, z) for z in (.058, .996) for x, y in ((-.0045, -.019), (.0045, -.019), (.0045, .019), (-.0045, .019))]
            b.raw([V[t] for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)) for t in q], [[4*t, 4*t+1, 4*t+2, 4*t+3] for t in range(4)], "paint", TINT, anchors=[(a, a, .5)]*16)
    else:
        for i in range(12): a = (i+.5)/12; ribbon(b, a, .0085, .058, .996, "paint", TINT)


@part("post-ped", "XS", stretch=SH)
def f(b, l):  # 낙성대로 보행자 방호울타리 기둥: 지름 76mm, 납작한 덮개. 색은 자리 색
    n = (14, 8, 5)[l]; r = .038; b.anchor(.5, 0); zs(b, circ(r, n), [(0, -.02), (0, .06), (1, -.012)] if l < 2 else [(0, 0), (1, -.012)], "paint", TINT, cap0=False, cap1=False, smooth=(50, 70, 120)[l])
    zs(b, circ(r*1.05, n), [(1, -.026), (1, -.004), (1, 0, .9)] if l < 2 else [(1, -.02), (1, 0, .95)], "paint", "@#d9dcdf", cap0=False, smooth=40)
    if l == 0:
        for z in (.18, .52):
            b.anchor(.5, 0)
            for s in (-1, 1): b.box(.026, .030, .040, (s*.046, 0, z), mat="paint", color=TINT, bevel=.003)


@part("panel-ped", "S", stretch=SH)
def f(b, l):  # 낙성대로 보행자 방호울타리 한 칸(1.8m, 높이 .69m): 모서리 둥근 관 틀(지름 42mm)과 가운데 가로 관. 색은 자리 색
    n = (10, 6, 4)[l]; q = (5, 2, 1)[l]; c = .080; x0, z0, z1 = .100, .135, .670; r = .021
    path = [(.5, 0, .5, z0, 0)]
    for a, sx, z, t0 in ((1, -x0, z0, -90), (1, -x0, z1, 0), (0, x0, z1, 90), (0, x0, z0, 180)):
        ox = sx+(-c if a else c); oz = z+(c if z == z0 else -c); path += [(a, ox+c*math.cos(math.radians(t0+90*t/q)), a, oz+c*math.sin(math.radians(t0+90*t/q)), 0) for t in range(q+1)]
    tube(b, path+[path[0]], r, n, "paint", TINT, nom=(2, 0), caps=False, smooth=(60, 80, 130)[l])
    xs(b, circ(.017, n, .5), [(0, x0, 1, 0, .488), (1, -x0, 1, 0, .488)], "paint", TINT, sh=True, cap0=False, cap1=False, smooth=(60, 80, 130)[l])


NOM.update({"skin-diamond": (2, 0, 0), "panel-slat": (2, 0, 0), "post-slat": (0, 0, 1), "post-cap": (0, 0, 1), "panel-ring": (2, 0, 0), "panel-hoop": (2, 0, 0), "post-twobar": (0, 0, .93), "post-balr": (0, 0, .99), "panel-balr": (1.9, 0, 0), "post-ped": (0, 0, .72), "panel-ped": (1.8, 0, 0)})


if __name__ == "__main__": build("rail", nominal=NOM)

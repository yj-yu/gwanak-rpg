"""in-food-lounge: 행정관 커먼즈의 가구와 나무. in-food-hall: 그 옆 렉처홀의 객석과 설비. in-food-dorm: 생활관 라운지의 가구. 색(c)은 놓을 때 준다. 치수와 색은 개관 사진을 눈으로 보고 잡은 어림이다."""
import random
from indoor_lib import *
from in_food import foliage, lump, GROUPS
import in_food_atlas
G, GH, GR = "in-food-lounge", "in-food-hall", "in-food-dorm"  # 행정관 커먼즈, 렉처홀, 생활관 라운지
BOU, CREAM = "#cfc4b0", "#e3dccb"
UV = in_food_atlas.UV


class weave:
    """with weave(b, "hound"): 안에서 만든 면에 무늬 천을 입힌다. 면마다 바라보는 쪽으로 납작하게 눌러 0.48m 칸 경계에서 나눈다"""
    def __init__(s, b, name, off=(.24, .24, .24), cell=.48, tint="#ffffff"): s.b, s.uv, s.off, s.c, s.t = b, UV[name], off, cell, tint
    def __enter__(s): s.f = len(s.b.f); return s.b
    def __exit__(s, *e):
        b, k = s.b, s.f; F, S = b.f[k:], b.fs[k:]; del b.f[k:], b.fm[k:], b.fc[k:], b.fs[k:]; u0, v0, u1, v1 = s.uv
        for f, sm in zip(F, S):
            P = [Vector(b.v[i])+Vector(s.off) for i in f]; n = sum(((P[i]-P[0]).cross(P[(i+1) % len(P)]-P[0]) for i in range(1, len(P))), Vector()); ax = max(range(3), key=lambda q: abs(n[q])); q, r = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[ax]; jobs = [P]
            for a in (q, r):
                nxt = []
                for p in jobs:
                    lo, hi = min(v[a] for v in p), max(v[a] for v in p); cut = [s.c*i for i in range(math.floor(lo/s.c)+1, math.ceil(hi/s.c)) if lo+1e-5 < s.c*i < hi-1e-5]
                    for w in cut:
                        A, B = [], []
                        for i, v in enumerate(p):
                            z = p[(i+1) % len(p)]; (A if v[a] <= w else B).append(v)
                            if (v[a]-w)*(z[a]-w) < -1e-12: m = v.lerp(z, (w-v[a])/(z[a]-v[a])); A.append(m); B.append(m)
                        nxt += [A] if len(A) > 2 else []; p = B
                        if len(p) < 3: break
                    if len(p) > 2: nxt.append(p)
                jobs = nxt
            for p in jobs:
                i0, j0 = math.floor(sum(v[q] for v in p)/len(p)/s.c), math.floor(sum(v[r] for v in p)/len(p)/s.c); t = [((v[q]/s.c-i0), (v[r]/s.c-j0)) for v in p]
                o = len(b.v); b.v += [tuple(v-Vector(s.off)) for v in p]; b.anc += [(.5, 0, .5)]*len(p); b.uvs[len(b.f)] = [(u0+(u1-u0)*min(1, max(0, x)), v0+(v1-v0)*min(1, max(0, y))) for x, y in t]
                b.f.append(list(range(o, o+len(p)))); b.fm.append(MAT["photo"]); b.fc.append(srgb(s.t)); b.fs.append(sm)


def puff(b, w, d, h, at, r, l, color=TINT, crown=.02, rot=(0, 0, 0), soft=.035, mat="fabric"):
    """속이 찬 방석이나 등받이: 모서리가 크게 둥근 덩어리"""
    L = [(soft, 0), (soft*.35, soft*.30), (0, soft), (0, h-soft), (soft*.35, h-soft*.30), (soft, h), (soft+min(w, d)*.18, h+crown)]
    if l == 1: L = [(soft*.6, 0), (0, soft), (0, h-soft), (soft*.6, h), (soft+min(w, d)*.18, h+crown)]
    if l == 2: L = [(soft*.4, 0), (0, h*.5), (soft*.7, h+crown*.5)]
    return body(b, w, d, L, r, (4, 2, 1)[l], at, rot, mat, color, "both", smooth=80)


def wrap(b, W, D, t, r, prof, q):
    """등과 팔이 한 겹으로 두른 몸통(위에서 보면 ㄷ자, 앞이 트임). prof 는 (바깥에서 안으로 들어온 양, 높이) 를 바깥 아래에서 안쪽 아래로"""
    a, c = outline(W, D, (0, r), q), outline(W-2*t, D-2*t, (0, max(.012, r-t)), q); e = 2*(q+1); m = len(prof); V = []; seq = [e+1]+list(range(e))+[e]
    for i in seq:
        for f, z in prof: u = f/t; V.append((a[i][0]+(c[i][0]-a[i][0])*u, a[i][1]+(c[i][1]-a[i][1])*u if i < e else -D/2, z))
    k = len(seq); o = len(V); z0 = prof[0][1]; V += [(s*(W/2-t), -D/2, z0) for s in (1, -1)]  # 팔 앞면은 밑까지 네모나게 막는다
    return b.raw(V, [[i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1] for i in range(k-1) for j in range(m-1)]+[list(range(m))+[o], [o+1]+[(k-1)*m+j for j in range(m)][::-1]], "fabric", TINT, 60)


@P(G, "lounge-oak", "M", tint="부클레 천 #d6cab4(베이지), #7f93a6(청회색)", use="창가 라운지. 낮은 탁자를 보고 둘씩")
def lounge_oak(b, l, o="#c39a66"):
    """부클레 안락의자: 참나무 썰매 다리와 팔걸이, 두툼한 앉음판과 뒤로 기운 등판. 0.70 x 0.74 x 0.74"""
    k = (3, 1, 0)[l]
    for s in (-1, 1):
        x = s*.325; p = fillets([(x, .30, .018), (x, -.32, .018), (x, -.30, .575), (x, .24, .545), (x, .30, .018)], .055, k)[:-1] if l < 2 else [(x, .30, .018), (x, -.32, .018), (x, -.30, .575), (x, .24, .545)]
        b.sweep(rrect(.030, .034, .008, 1) if l == 0 else [(-.015, -.017), (.015, -.017), (.015, .017), (-.015, .017)], p, loop=True, mat="wood", color=o, up=(1, 0, 0), smooth=55)
    for y, z in ((-.235, .300), (.20, .265)): bar(b, (-.325, y, z), (.325, y, z), .030, .036, "wood", o)
    with b.at((0, 0, 0), (-4, 0, 0)): puff(b, .60, .60, .150, (0, -.035, .300), (.07, .05), l)
    with b.at((0, .205, .415), (-17, 0, 0)): puff(b, .60, .135, .355, (0, 0, 0), .055, l, crown=.012)


def lounge_wood(b, l):
    """나무 팔걸이 의자: 짙은 갈색 나무 썰매 다리와 팔걸이, 두툼한 천 방석과 등판. 0.70 x 0.74 x 0.74"""
    lounge_oak(b, l, "#7d5236")


P(GR, "lounge-wood", "M", tint="천 #5f6a3c(올리브), #6b4a35(갈색), #3d4a5c(남색)", use="생활관 라운지의 나무 팔걸이 의자. lounge-oak 와 같은 모양에 짙은 나무")(lounge_wood)


@P(G, "tub-chair", "M", tint="천 #e3dccb(크림), #4f6f95(파랑), #a58b6f(베이지)", use="낮은 탁자 둘레에 셋이나 넷")
def _(b, l):
    """통의자: 등과 팔이 한 겹으로 둥글게 감싸고 가운데 도톰한 방석. 지름 0.72, 높이 0.70"""
    n = (22, 12, 7)[l]; R, r = .36, .262; a0, a1 = -52, 232; V, F = [], []; top = lambda t: .70-.10*smoothstep(.55, 1., abs(2*t-1))
    P_ = ((R-.025, .055), (R, .10), (R, 0), (R-.028, 1), (R-.062, 2), (r+.012, 0), (r, .30)) if l == 0 else ((R-.02, .055), (R, 0), (R-.045, 2), (r+.01, 0), (r, .30)) if l == 1 else ((R, .055), (R-.01, 0), (r+.01, 0), (r, .30))
    k = len(P_)
    for i in range(n+1):
        t = i/n; a = rad(a0+(a1-a0)*t); T = top(t)
        for q, z in P_: V.append((q*cos(a), q*sin(a), z if 0 < z < 1 and z not in (1, 2) else T-.040 if z == 0 else T-.012 if z == 1 else T))
    for i in range(n): F += [[i*k+j, (i+1)*k+j, (i+1)*k+j+1, i*k+j+1] for j in range(k-1)]
    F += [list(range(k)), [n*k+j for j in range(k)][::-1]]; b.raw(V, F, "fabric", TINT, 60)
    if l < 2: cushion(b, .55, .56, .135, (0, -.045, .300), .20, (6, 3)[l], color=TINT, crown=.022); b.lathe([(R-.03, .052), (R-.006, .075), (R-.004, .285), (R-.020, .305), (.24, .312)], n, mat="fabric", color=TINT, caps="none", smooth=60)
    else: b.cyl(.275, .40, (0, -.03, .05), mat="fabric", color=TINT, n=7, caps="top")
    b.cyl(.30, .05, (0, 0, .004), mat="plastic", color="#2a2b2d", n=n, caps="none")


@P(G, "chair-oval", "M", tint="천 #d8b9a6(베이지 분홍), #e3dccb(크림), #6b6e72(잔무늬 회색)", use="원탁이나 렉처홀에. 0.52 간격까지")
def oval(b, l, cloth=None):
    """타원 등판 의자: 크롬 관 틀이 등에서 다리까지 한 줄로 이어지고, 천을 씌운 타원 등판과 둥근 네모 앉음판. 0.50 x 0.52 x 0.79"""
    c = "#cdd1d3"; r = .0105; ta = math.tan(rad(13))
    for s in (-1, 1):
        bent(b, [(s*.225, -.215, .010), (s*.205, -.185, .425), (s*.200, .165, .420), (s*.205, .205, .56), (s*.175, .240, .66)], r, "chrome", c, fillet=.05); bent(b, [(s*.200, .06, .421), (s*.222, .245, .010)], r, "chrome", c); foot(b, (s*.225, -.215, 0), .013, .016); foot(b, (s*.222, .245, 0), .013, .016)
    if l < 2: [rod(b, (-.202, y, .420), (.202, y, .420), .009, mat="chrome", color=c, caps=False) for y in (-.13, .10)]
    if cloth:
        with weave(b, cloth): puff(b, .455, .440, .050, (0, -.025, .428), .10, l, crown=.012, soft=.018)
    else: puff(b, .455, .440, .050, (0, -.025, .428), .10, l, crown=.012, soft=.018)
    n = (20, 12, 8)[l]; m = (4, 3, 2)[l]; V, F = [], []; W, H = .235, .135; bow = lambda x: -.050*(x/W)**2
    for side in (0, 1):
        for j in range(m+1):
            q = [0, .55, .88, 1][min(3, j)] if m == 3 else [0, .45, .80, .96, 1][j] if m == 4 else [0, .8, 1][j]; e = .018*math.sqrt(max(0, 1-q**4))+.004
            for i in range(n):
                a = 2*pi*i/n; x, z = W*q*cos(a), H*q*sin(a); V.append((x, .222+ta*z+bow(x)+.030+(e if side else -e), .665+z))
    o = (m+1)*n
    for side in (0, 1):
        for j in range(m):
            for i in range(n):
                a, d = side*o+j*n+i, side*o+j*n+(i+1) % n; f = [a, a+n, d+n, d] if j else [a, a+n, d+n]; F.append(f if side == 0 else f[::-1])
    F += [[m*n+i, o+m*n+i, o+m*n+(i+1) % n, m*n+(i+1) % n] for i in range(n)]
    if cloth:
        with weave(b, cloth, (.24, .24, .055)): b.raw(V, F, "fabric", TINT, 75)
    else: b.raw(V, F, "fabric", TINT, 75)


@P(G, "chair-oval-hound", "M", tint="", use="chair-oval 과 섞어 넷에 하나쯤")
def _(b, l):
    """하운드투스 천을 씌운 타원 등판 의자. 모양은 chair-oval 과 같다"""
    oval(b, l, "hound")


@P(G, "arm-box", "M", tint="천 #c9b195(베이지 벨벳), #3f78a8(파랑), #e3dccb(크림)", use="렉처홀 앞줄, 낮은 협탁 둘레. 0.80 간격")
def _(b, l):
    """네모 통의자: 등과 팔이 같은 높이로 이어진 한 덩어리, 도톰한 방석, 가는 크롬 다리 넷. 0.74 x 0.68 x 0.70"""
    W, D, t = .74, .68, .085; wrap(b, W, D, t, .10, [(0, .250), (0, .675), (.018, .700), (t-.018, .700), (t, .675), (t, .36)] if l == 0 else [(0, .25), (0, .69), (t*.5, .702), (t, .69), (t, .36)] if l == 1 else [(0, .25), (0, .70), (t, .70), (t, .36)], (4, 2, 1)[l])
    b.box(W-.05, D-.05, .10, (0, 0, .245), mat="fabric", color=TINT, bevel=.012 if l == 0 else 0); puff(b, W-2*t-.012, D-t-.02, .135, (0, -t/2-.004, .335), .035, l, crown=.016)
    for x in (-1, 1):
        for y in (-1, 1): b.cyl(.011, .25, (x*(W/2-.06), y*(D/2-.06), 0), mat="chrome", color="#cdd1d3", n=(8, 5, 4)[l], caps="none")


@P(G, "sofa-check", "L", tint="", use="창을 보고 하나, 등 뒤로 지나다닌다. 앞이 +z, 자리 둘")
def _(b, l):
    """격자무늬 2인 소파: 등과 팔이 같은 높이로 둥글게 이어진 몸통, 두 장 방석과 등받이, 같은 천의 쿠션 둘. 1.74 x 0.90 x 0.72"""
    W, D, t = 1.74, .90, .17
    with weave(b, "check", (.24, .13, .43)): wrap(b, W, D, t, .13, [(0, .050), (0, .600), (.022, .648), (.070, .668), (t-.05, .664), (t-.012, .636), (t, .59), (t, .30)] if l == 0 else [(0, .05), (0, .62), (.05, .668), (t-.03, .655), (t, .30)] if l == 1 else [(0, .05), (0, .66), (t, .66), (t, .30)], (4, 2, 1)[l]); b.box(W-2*t+.01, .04, .25, (0, -D/2+.05, .06), mat="fabric", color=TINT)
    for s in (-1, 1):
        w = (W-2*t)/2-.006
        with weave(b, "check", (.24+.05*s, .20, .10)): puff(b, w, D-t-.03, .165, (s*(w/2+.003), -t/2-.012, .295), .035, l, crown=.018, soft=.026)
        with weave(b, "check", (.18, .24, .30)):
            with b.at((s*(w/2+.003), D/2-t-.075, .445), (-9, 0, 0)): puff(b, w-.01, .13, .275, (0, 0, 0), .04, l, crown=.012)
        with weave(b, "check", (.30, .11, .20)):
            with b.at((s*.42, .10, .478), (-20, 0, s*7)): puff(b, .44, .11, .31, (0, 0, 0), .045, min(2, l+1), crown=.012, soft=.045)
    b.box(W-.12, D-.12, .05, (0, 0, .002), mat="plastic", color="#1f1d1b", open="+z-z")


@P(G, "table-drum", "S", tint="상판 #eeeeea(흰색), #d8d2c6(미색)", use="안락의자 둘 사이의 낮은 원탁. 지름 0.72, 높이 0.42")
def _(b, l):
    """낮은 원탁: 얇은 흰 상판과 검은 북 모양 받침"""
    n = (28, 16, 8)[l]; b.lathe([(.352, .398), (.360, .403), (.360, .414), (.356, .418)] if l == 0 else [(.36, .398), (.36, .418)], n, mat="plastic", color=TINT, caps="both", smooth=40); b.lathe([(.150, 0), (.154, .004), (.154, .398)], (20, 12, 7)[l], mat="panel", color="#1f2022", caps="none", smooth=60)


@P(G, "pouf", "S", tint="천 #e3dccb(크림), #3f78a8(파랑)", use="낮은 탁자 둘레에 둘씩. 등이 없는 둥근 의자")
def _(b, l):
    """둥근 북 의자: 천을 씌운 원통, 위가 도톰하고 옆에 박음선 하나. 지름 0.46, 높이 0.44"""
    n = (24, 14, 8)[l]; b.lathe([(.205, .004), (.222, .018), (.230, .050), (.230, .330), (.226, .338), (.230, .346), (.228, .405), (.212, .430), (.150, .442), (0, .446)] if l == 0 else [(.225, .004), (.23, .05), (.23, .39), (.19, .436), (0, .446)] if l == 1 else [(.23, 0), (.228, .42), (0, .446)], n, mat="fabric", color=TINT, caps="none", smooth=80)


@P(G, "table-disc", "S", tint="상판과 받침 #eeeeea(흰색), #2a2b2d(검정)", use="지름 0.70, 높이 0.72. 0.60m 카페 높이는 size:[1,.83,1]")
def _(b, l):
    """원탁: 12mm 얇은 상판, 가는 기둥, 넓고 납작한 원판 받침"""
    n = (28, 16, 8)[l]; b.lathe([(.343, .706), (.350, .710), (.350, .718), (.347, .721)] if l == 0 else [(.35, .706), (.35, .72)], n, mat="plastic", color=TINT, caps="both", smooth=40); b.lathe([(.028, .012), (.026, .690), (.075, .706)] if l < 2 else [(.028, .01), (.028, .70)], (14, 8, 5)[l], mat="panel", color=TINT, caps="none", smooth=60)
    b.lathe([(.215, 0), (.215, .005), (.200, .010), (.030, .016)] if l < 2 else [(.215, 0), (.21, .01)], n, mat="panel", color=TINT, caps="top", smooth=50)


@P(GR, "table-round", "S", tint="상판 #4a3a30(짙은 갈색), #d9d4c8(미색)", use="지름 0.80, 높이 0.73. 생활관 라운지")
def _(b, l):
    """라운지 원탁: 28mm 상판과 검은 테, 굵은 검은 외기둥, 네 발 주물 받침"""
    n = (28, 16, 8)[l]; b.lathe([(.396, .700), (.400, .703), (.400, .725), (.397, .728)] if l == 0 else [(.40, .70), (.40, .728)], n, mat="plastic", color="#17181a", caps="bottom", smooth=40); b.lathe([(.397, .728), (.0, .7281)], n, mat="wood", color=TINT, caps="none")
    b.cyl(.038, .66, (0, 0, .045), mat="panel", color=BLACK, n=(14, 8, 5)[l], caps="none"); b.lathe([(.05, .062), (.045, .09)], (14, 8, 5)[l], mat="panel", color=BLACK, caps="none")
    for i in range(4):
        with b.at((0, 0, 0), (0, 0, 45+90*i)): b.sweep([(-.030, -.012), (.030, -.012), (.022, .014), (-.022, .014)], [(.02, 0, .052), (.30, 0, .024)], mat="panel", color=BLACK, scale=[1.1, .75]); foot(b, (.285, 0, 0), .018, .014)


@P(G, "side-sled", "S", tint="상판 #eeeeea(흰색), #2a2b2d(검정)", use="소파나 안락의자 옆")
def _(b, l):
    """협탁: 크롬 관 썰매 다리와 둥근 네모 상판. 0.45 x 0.52 x 0.40"""
    c = "#d2d5d7"; k = (4, 1, 0)[l]
    for s in (-1, 1): bent(b, [(s*.20, -.17, .50), (s*.20, -.17, .012), (s*.20, .17, .012), (s*.20, .17, .50)], .010, "chrome", c, fillet=.05, seg=k)
    if l < 2: [rod(b, (-.20, y, .012), (.20, y, .012), .010, mat="chrome", color=c, caps=False) for y in (.17,)]
    slab(b, .45, .40, .018, (0, 0, .502), .05, .002, (4, 2, 1)[l], mat="plastic", color=TINT)


@P(G, "bench-cush", "S", nominal=(1.4, 0, 0), stretch="x", tint="천 #a9763f(겨자 갈색), #6b6e72(회색), #d6cab4(베이지)", use="size [길이,1,1]. 깊이 0.48, 높이 0.44")
def _(b, l):
    """긴 의자: 크롬 네모 틀 다리와 두툼한 천 방석"""
    c = "#cdd1d3"; q = (3, 1, 0)[l]
    for ax, s in ((0, 1), (1, -1)):
        b.anchor(ax, 0, .5); p = fillets([(s*.14, -.20, .325), (s*.14, -.20, .012), (s*.14, .20, .012), (s*.14, .20, .325)], .03, q); b.sweep([(-.010, -.010), (.010, -.010), (.010, .010), (-.010, .010)], p, mat="chrome", color=c, up=(1, 0, 0), smooth=40)
    for y in (-.17, .17): ext(b, [(y-.010, .312), (y+.010, .312), (y+.010, .332), (y-.010, .332)], "x", .05, -.05, (0, 0, .5), (1, 0, .5), "chrome", c, False)
    b.anchor(.5, 0, .5); cushion(b, 0, .48, .105, (0, 0, .332), .035, (3, 2, 1)[l], color=TINT, crown=.006, stx=True)


@P(GH, "seat-bank", "XL", tint="방석과 등판 천 #3a3d42(짙은 회색)", use="펼친 수납 객석 한 벌(다섯 단, 폭 1.50, 석 자리). 앞이 +z, 원점은 앞줄 앞 바닥. 옆으로 1.50 씩 잇는다. 뒤로 4.25, 높이 2.45")
def _(b, l):
    """펼친 수납식 계단 객석 다섯 단: 카펫 디딤판과 알루미늄 턱, 앞막음판, 줄마다 접이 의자 셋"""
    W = 1.5; dd, dh = .85, .30; c = "#34373b"
    for i in range(5):
        y0, z = dd*i, dh*(i+1)
        b.box(W, dd, .040, (0, y0+dd/2, z-.040), mat="fabric", color="#4a4d52", open="-z" if l else ""); b.quad((-W/2, y0+.012, max(0, z-dh)), (W/2, y0+.012, max(0, z-dh)), (W/2, y0+.012, z-.04), (-W/2, y0+.012, z-.04), "panel", "#26292d"); b.box(W, .034, .046, (0, y0+.012, z-.043), mat="alu", color=ALU, bevel=.003 if l == 0 else 0)
        if l == 0: b.box(W-.06, .006, .004, (0, y0+.030, z), mat="rubber", color="#1c1d1f")
        for k in range(3):
            x = -.5+.5*k; yy = y0+.50
            if l == 2: b.box(.44, .09, .42, (x, yy+.11, z+.42), (-10, 0, 0), "fabric", TINT); b.box(.44, .42, .07, (x, yy-.12, z+.40), mat="fabric", color=TINT); b.box(.04, .30, .40, (x-.25, yy-.02, z), mat="panel", color=c); continue
            with b.at((x, yy+.10, z+.43), (-11, 0, 0)): puff(b, .445, .060, .41, (0, 0, 0), .030, l+1, crown=.004, soft=.016); (l == 0) and b.box(.40, .010, .36, (0, .034, .02), mat="plastic", color="#2a2c2f")
            puff(b, .445, .43, .075, (x, yy-.13, z+.375), .045, l+1, crown=.010, soft=.020)
            b.box(.030, .30, .034, (x-.25, yy-.04, z+.60), mat="plastic", color="#222427", bevel=.006 if l == 0 else 0); b.box(.026, .055, .60, (x-.25, yy+.05, z), mat="panel", color=c); (k == 2) and (b.box(.030, .30, .034, (x+.235, yy-.04, z+.60), mat="plastic", color="#222427"), b.box(.026, .055, .60, (x+.235, yy+.05, z), mat="panel", color=c))
            if l == 0: b.box(.05, .20, .010, (x-.25, yy+.04, z), mat="panel", color=c); b.quad((x-.02, yy+.139, z+.80), (x-.05, yy+.139, z+.80), (x-.05, yy+.139, z+.83), (x-.02, yy+.139, z+.83), "alu", "#d5d8da")


@P(GH, "seat-bank-shut", "L", tint="앞판 #232a36(짙은 남색), #3a3d42(짙은 회색)", use="접어 넣은 수납 객석(폭 1.50, 깊이 1.15, 높이 1.62). 앞이 +z")
def _(b, l):
    """접어 넣은 수납식 객석: 단마다 앞판이 켜켜이 쌓이고 알루미늄 턱과 위 난간"""
    W, D = 1.5, 1.15
    for i in range(5):
        y = -D/2+.045*i; z0 = .02 if i == 0 else .30*i; h = .30 if i else .28
        b.box(W-.006, D-.045*i, h-.012, (0, y+(D-.045*i)/2, z0), mat="panel", color=TINT, bevel=.003 if l == 0 else 0); b.box(W, .030, .034, (0, y-.004, z0+h-.034), mat="alu", color=ALU, bevel=.003 if l == 0 else 0)
        if l == 0: b.box(.16, .006, .030, (0, y-.003, z0+.13), mat="dark", color="#111316"); [b.cyl(.006, .004, (x, y, z0+.05), (90, 0, 0), "alu", ALU, 6, caps="top") for x in (-.68, .68)]
    b.box(W-.01, D-.30, .05, (0, .14, 1.486), mat="fabric", color="#3a3d42")


@P(GH, "seat-bank-gap", "M", tint="앞판 #232a36(짙은 남색)", use="접은 객석 사이의 계단 칸(폭 0.90). 앞면이 seat-bank-shut 과 같은 자리")
def _(b, l):
    """접은 객석 사이의 통로: 안으로 들어간 어두운 계단 다섯 칸과 알루미늄 턱"""
    W, D = .90, 1.15; b.box(.03, D, 1.50, (-W/2+.015, 0, 0), mat="panel", color=TINT); b.box(.03, D, 1.50, (W/2-.015, 0, 0), mat="panel", color=TINT)
    for i in range(5):
        y = -D/2+.30+.13*i; z = .30*i; b.quad((-W/2+.03, y, z), (W/2-.03, y, z), (W/2-.03, y, z+.30), (-W/2+.03, y, z+.30), "panel", "#1a1f28"); b.quad((-W/2+.03, y, z+.30), (W/2-.03, y, z+.30), (W/2-.03, y+.13, z+.30), (-W/2+.03, y+.13, z+.30), "fabric", "#2c3038"); (l < 2) and b.box(W-.06, .020, .016, (0, y-.004, z+.285), mat="alu", color=ALU)
    b.quad((-W/2+.03, -D/2, .004), (W/2-.03, -D/2, .004), (W/2-.03, -D/2+.30, .004), (-W/2+.03, -D/2+.30, .004), "panel", "#1a1f28")


@P(GH, "rail-sus", "S", nominal=(1.5, 1.0, 0), stretch="xy", tint="", use="size [길이, 높이 0.95~1.1, 1]. 객석과 데크의 난간")
def _(b, l):
    """스테인리스 난간: 기둥 둘, 손잡이와 가로봉 넷"""
    n = (10, 6, 4)[l]
    for ax, s in ((0, 1), (1, -1)):
        x = s*.05; k = n; V = [(x+.019*cos(2*pi*i/k), .019*sin(2*pi*i/k), z) for z in (0, -.02) for i in range(k)]; b.raw(V, [[i, (i+1) % k, k+(i+1) % k, k+i] for i in range(k)], "stainless", STEEL, 60, anchors=[(ax, 0, .5)]*k+[(ax, 1, .5)]*k)
        if l < 2: b.anchor(ax, 0, .5); b.cyl(.045, .008, (x, 0, 0), mat="stainless", color=STEEL, n=n, caps="top")
    ring = lambda r, z, a, c: b.raw([(0, r*cos(2*pi*i/n), z+r*sin(2*pi*i/n)) for _ in (0, 1) for i in range(n)], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)]+[list(range(n))[::-1], [n+i for i in range(n)]], "stainless", STEEL, 60, anchors=[(0, a, .5)]*n+[(1, a, .5)]*n)
    ring(.021, 0, 1, 0)
    for t in (.2, .4, .6, .8): ring(.0065, 0, t, 0)


@P(GH, "podium-dark", "S", tint="#2f3338(짙은 회색)", use="렉처홀 연단. 앞(+z)이 청중 쪽")
def _(b, l):
    """연단: 위로 갈수록 앞으로 기운 짙은 판 몸통, 비스듬한 상판, 구즈넥 마이크"""
    q = .004 if l == 0 else 0; b.prism([(.17, 0), (-.17, 0), (-.24, 1.02), (.22, .93)], .62, (-.31, 0, .018), (90, 0, 90), "panel", TINT, q); b.box(.66, .44, .018, (0, 0, 0), mat="panel", color="@#c8c8c8")
    with b.at((0, -.01, 1.000), (-11.1, 0, 0)): slab(b, .68, .50, .022, (0, 0, 0), .006, .002, 1, mat="panel", color="@#e4e4e4"); (l < 2) and b.box(.62, .014, .020, (0, .232, .022), mat="panel", color="@#c8c8c8")
    if l < 2: b.tube(spline([(.20, -.12, 1.03), (.20, -.13, 1.18), (.19, -.05, 1.33), (.18, .06, 1.38)], (5, 2)[l]), .0045, (6, 4)[l], "panel", BLACK); b.lathe([(.006, 0), (.010, .012), (.010, .040), (.005, .050)], (8, 5)[l], (.18, .055, 1.378), (-70, 0, 0), "plastic", BLACK)


@P(G, "tree-olive", "L", tint="화분 #b9b2a6(베이지 회색), #55585c(짙은 회색)", use="큰 화분 나무. 높이 2.75, 수관 지름 1.7. 창가와 기둥 옆. s 0.8~1.05")
def _(b, l):
    """화분 나무: 아래로 좁아지는 둥근 화분, 밑에서 갈라져 굽은 줄기 넷, 잔잎이 달린 가지가 층층이 퍼진 수관"""
    n = (26, 14, 8)[l]; R = random.Random(11); b.lathe([(.245, 0), (.300, .035), (.345, .30), (.350, .505), (.340, .515), (.322, .515), (.318, .46)], n, mat="plaster", color=TINT, caps="bottom", smooth=50); b.cyl(.32, .002, (0, 0, .46), mat="soil", color="#3f3226", n=n, caps="top"); tips = []
    for a, h, sp in ((15, 1.95, .46), (118, 1.72, .56), (212, 1.62, .50), (300, 1.80, .40)):
        d = Vector((cos(rad(a)), sin(rad(a)), 0)); e = Vector((-d.y, d.x, 0)); p = [Vector((0, 0, .45))+d*.03, Vector((0, 0, .85))+d*sp*.18+e*.05, Vector((0, 0, .45+h*.55))+d*sp*.55-e*.04, Vector((0, 0, .45+h))+d*sp]; q = spline([v[:] for v in p], (4, 2, 1)[l]); b.tube(q, .021, (7, 5, 3)[l], "bark", "#75664f", scale=[1-.75*i/(len(q)-1) for i in range(len(q))]); Q = [Vector(v) for v in q]
        for t in (.42, .55, .66, .77, .88, 1.):
            c = Q[min(len(Q)-1, int(t*(len(Q)-1)+.5))]; tips.append((c, d))
            for k in range(2):
                f = rad(a)+R.uniform(-1.5, 1.5); g = c+Vector((cos(f), sin(f), R.uniform(.05, .55)))*R.uniform(.22, .40)*(1.25-.45*t); tips.append((g, (g-c).normalized())); (l < 2) and b.tube([c[:], ((c+g)/2+Vector((0, 0, .02)))[:], g[:]] if l == 0 else [c[:], g[:]], .0055, 3, "bark", "#75664f", caps=False)
    m = Vector((0, 0, 1.72)); k = (150, 86, 40)[l]
    for i in range(k):
        c, d = tips[i % len(tips)]; u = UV["leaf%d" % (i % 2)]; o = c-m; o = o.normalized() if o.length > .05 else Vector((0, 0, 1)); g = (d*.8+o*.6+Vector((R.gauss(0, .55), R.gauss(0, .55), .30+R.gauss(0, .35)))).normalized(); s = (.34, .42, .60)[l]*R.uniform(.82, 1.18); w = g.cross(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized()*s*.5; p = c-g*s*.18+Vector((R.gauss(0, .05), R.gauss(0, .05), R.gauss(0, .05)))
        V = [(p-w)[:], (p+w)[:], (p+w+g*s)[:], (p-w+g*s)[:]]; q = [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]; N = [(o*.75+Vector((0, 0, .55))).normalized()[:]]*4; dep = min(1, (c-m).length/.75); ao = [.50+.36*dep]*2+[.66+.34*dep]*2; col = R.choice(("#b2bca0", "#a2b08c", "#92a47c", "#c2c4a6")); b.raw(V, [[0, 1, 2, 3], [3, 2, 1, 0]], "photo", col, 80, uv=[q, q[::-1]], normals=N, ao=ao)


@P(G, "bed-low", "M", tint="", use="낮은 화단. 1.20 x 0.75 x 0.42, 옆으로 1.20 씩 잇는다")
def _(b, l):
    """낮은 화단: 짙은 회색 철판 상자, 자갈 흙과 키 낮은 풀잎"""
    W, D, H = 1.2, .42, .42; b.box(W, D, H, (0, 0, 0), mat="panel", color="#3a3f45", bevel=.003 if l == 0 else 0, open="+z"); b.quad((-W/2, -D/2, H-.05), (W/2, -D/2, H-.05), (W/2, D/2, H-.05), (-W/2, D/2, H-.05), "soil", "#4a3c2e"); [b.box(W, .010, .012, (0, s*(D/2-.005), H-.006), mat="panel", color="#4a4f56") for s in (-1, 1)]
    R = random.Random(3)
    for i in range((170, 64, 22)[l]):  # 가는 풀잎 다발
        x, y = (R.random()-.5)*(W-.06), (R.random()-.5)*(D-.06); a = R.random()*2*pi; h = .16+R.random()*.20; w = (.007, .012, .035)[l]; d = Vector((cos(a), sin(a), 0)); u = Vector((-d.y, d.x, 0)); p = Vector((x, y, H-.05)); m = p+d*h*.22+Vector((0, 0, h*.7)); e = p+d*h*.62+Vector((0, 0, h*.86)); c = R.choice(("#5f7f3e", "#7a9850", "#4a6a35", "#8fa35e")); V = [(p-u*w)[:], (p+u*w)[:], (m+u*w)[:], (m-u*w)[:], e[:]]; b.raw(V, [[0, 1, 2, 3], [3, 2, 4]], "plastic", c, 80); b.raw(V, [[3, 2, 1, 0], [4, 2, 3]], "plastic", c, 80)
    foliage(b, (16, 10, 6)[l], (-W/2+.08, -D/2+.08, W/2-.08, D/2-.08), H+.02, .14, (.30, .34, .42)[l], [UV["leaf0"], UV["leaf1"]], 9, ("#c4cdb0", "#aebb98", "#94a57c"))


@P(GH, "grille-band", "M", nominal=(2.4, 0, 0), stretch="x", ground=False, tint="#c9cacb(은회색), #2c2e31(검정)", use="높은 천장과 낮은 천장 사이의 공조 띠. 원점은 면의 아래 가운데, 앞이 +z, 높이 0.56. size [길이,1,1]")
def _(b, l):
    """공조 그릴 띠: 가는 가로 날개를 촘촘히 세운 알루미늄 판, 세로 이음과 아래 접은 턱"""
    A, B = (0, 0, .5), (1, 0, .5); ext(b, [(-.002, .02), (.002, .02), (.002, .55), (-.002, .55)], "x", .004, -.004, A, B, "panel", "@#6a6a6a", False); n = (20, 14, 8)[l]
    for z, h in ((0, .034), (.538, .022)): ext(b, [(-.026, z), (0, z), (0, z+h), (-.026, z+h)], "x", 0, 0, A, B, "panel", TINT)
    for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.box(.010, .024, .51, (s*.005, -.012, .03), mat="panel", color=TINT, open="-z+z")
    for i in range(n): z = .042+.490*i/(n-1); g = .49/(n-1); ext(b, [(-.022, z-.002), (-.004, z+g*.42), (-.004, z+g*.50), (-.022, z+g*.10)], "x", .010, -.010, A, B, "panel", TINT, False)
    b.anchor(.5, 0, .5); (l < 2) and b.box(.008, .024, .51, (0, -.012, .03), mat="panel", color=TINT, open="-z+z")


@P(GH, "nozzle-jet", "XS", ground="wall", tint="", use="벽 위 둥근 공조 노즐. 원점은 벽 면의 가운데. 지름 0.36")
def _(b, l):
    """둥근 제트 노즐: 흰 테와 안으로 좁아지는 구멍"""
    b.lathe([(.180, 0), (.180, .020), (.165, .034), (.150, .030), (.115, -.0), (.0, .001)], (24, 14, 8)[l], (0, 0, 0), (90, 0, 0), "panel", "#e6e6e3", "none", smooth=50); b.lathe([(.108, .003), (.0, .004)], (24, 14, 8)[l], (0, 0, 0), (90, 0, 0), "dark", "#1a1b1d", "none")


@P(GR, "chair-round", "M", tint="앉음판 #8fc31f(연두), #f0c419(노랑)", use="생활관 라운지. 원탁 둘레에 넷")
def _(b, l):
    """둥근 등판 의자: 허리가 잘록한 한 장 사출판, 등 아래 세로 골 아홉 줄, 크롬 관 다리"""
    prof, L = path_xy([(-.215, .432), (-.19, .452), (.02, .444), (.170, .438), (.245, .820)], .085, 6); W = curve([(0, .30), (.035, .375), (.12, .425), (.30, .420), (.42, .315), (.48, .300), (.56, .355), (.66, .415), (L-.10, .395), (L-.035, .280), (L, .120)])
    def fn(x, s):
        w = float(W(s)); u = 2*x; y, z = prof(s); y2, z2 = prof(s+.002); y1, z1 = prof(s-.002); d = Vector((0, y2-y1, z2-z1)).normalized(); n = Vector((0, -d.z, d.y)); up = smoothstep(.34, .52, s); g = min(1., w/.40)**2; k = .012*(1-up)*(u*u-.55)*min(1, max(0, s/.10))+.032*up*(u*u*g-.35); return (x*w, y+n.y*k, z+n.z*k)
    xs = [-.5, -.42, -.28, -.12, 0, .12, .28, .42, .5] if l == 0 else [-.5, -.3, 0, .3, .5] if l == 1 else [-.5, 0, .5]; a = [0, .012, .035, .08, .15, .25, .34, .41, .46, .52, .58, .66, .74, L-.12, L-.07, L-.035, L-.012, L] if l == 0 else [0, .03, .10, .24, .38, .46, .56, .68, L-.07, L-.025, L] if l == 1 else [0, .06, .30, .46, .64, L-.06, L]
    shell(b, fn, xs, a, .006, "plastic", TINT, back="@#efefef", rim="@#f6f6f6"); c = "#c3c7c9"
    if l < 2:
        k = (9, 5)[l]
        for i in range(k):
            u = lerp(-.34, .34, i/(k-1)); q = [Vector(fn(u, s)) for s in (.44, .49, .55, .60)]
            for sg, col in ((1, "@#cfcfcf"), (-1, "@#dcdcdc")): f = Vector((0, -1, .20)).normalized()*sg; V = [(p+f*((.0012, .0045)[l] if sg > 0 else (.0075, .0105)[l])+Vector((sx*.006, 0, 0)))[:] for p in q for sx in (-1, 1)]; F = [[2*j, 2*j+1, 2*j+3, 2*j+2] for j in range(3)]; b.raw(V, F if sg > 0 else [f_[::-1] for f_ in F], "plastic", col, 70)
    for s in (-1, 1): bent(b, [(s*.225, -.225, .010), (s*.180, -.175, .430), (s*.176, .115, .422), (s*.216, .250, .010)], .010, "chrome", c, fillet=.045); foot(b, (s*.225, -.225, 0), .013, .020); foot(b, (s*.216, .250, 0), .013, .020)
    if l < 2: [rod(b, (-.178, y, .4235), (.178, y, .4235), .0085, (8, 5)[l], "chrome", c, False) for y in (-.12, .07)]


@P(GR, "table-glass", "S", tint="", use="안락의자 사이의 검은 유리 탁자. 1.10 x 0.44 x 0.62. 작은 것은 s 0.62")
def _(b, l):
    """검은 유리 타원 탁자: 8mm 유리, 가는 쇠막대 테와 다리 넷, 다리를 잇는 아래 테"""
    n = (36, 20, 10)[l]; E = lambda rx, ry, z: [(rx*cos(2*pi*i/n), ry*sin(2*pi*i/n), z) for i in range(n)]
    V = E(.548, .308, .432)+E(.55, .31, .434)+E(.55, .31, .438)+E(.548, .308, .440); b.raw(V, [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(3) for i in range(n)]+[list(range(3*n, 4*n)), list(range(n))[::-1]], "plastic", "#141517", 40)
    r = .0065; k = (6, 4, 3)[l]; b.tube([v for v in E(.50, .265, .424)], r, k, "panel", BLACK, loop=True); (l < 2) and b.tube([v for v in E(.44, .22, .12)], r*.8, k, "panel", BLACK, loop=True)
    for a in (35, 145, 215, 325): rod(b, (.50*cos(rad(a)), .265*sin(rad(a)), .424), (.47*cos(rad(a)), .245*sin(rad(a)), 0), r, k, "panel", BLACK)


@P(GR, "track-spots", "M", ground=False, tint="", use="천장 면에. 길이 4.50, 등 여섯. 빛은 c.lamp 로 자리마다(x -1.95+0.78*i)")
def _(b, l):
    """검은 레일 조명: 천장에 붙은 레일과 매달린 옛 놋쇠빛 스포트라이트 여섯"""
    b.box(4.5, .034, .020, (0, 0, -.020), mat="panel", color=BLACK); n = (14, 9, 6)[l]
    for i in range(6):
        x = -1.95+.78*i; b.box(.09, .030, .030, (x, 0, -.050), mat="panel", color=BLACK); rod(b, (x, 0, -.05), (x, 0, -.115), .005, (6, 4, 3)[l], "panel", BLACK)
        with b.at((x, 0, -.115), (180-14, 0, (i % 3-1)*16)): b.lathe([(.016, -.004), (.030, .012), (.034, .055), (.052, .120), (.056, .124), (.050, .122), (.030, .070)] if l < 2 else [(.02, 0), (.034, .055), (.056, .124)], n, mat="stainless", color="#8a7c66", caps="bottom", smooth=50); b.lathe([(.040, .096), (.0, .096)], n, mat="lamp", color="#fff0d2", caps="none")


@P(GR, "board-felt", "S", nominal=(1.2, 1.0, 0), stretch="xy", ground="wall", tint="펠트 #3f6f86(청록), #c9793f(주황), #8a8d8f(회색)", use="벽 게시판. size [폭, 높이, 1]. 원점은 벽 면 아래 가운데")
def _(b, l):
    """벽 게시판: 참나무 테 45mm 와 펠트 바탕"""
    o = "#b9834f"; t, d = .045, .026; C = [(0, 0), (1, 0), (1, 1), (0, 1)]; S = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    V, An = [], []
    for (ax, az), (sx, sz) in zip(C, S):
        for q, y in ((0, 0), (0, -d), (t, -d), (t, -.010)): V.append((sx*q, y, sz*q)); An.append((ax, az, .5))
    F = [[i*4+j, ((i+1) % 4)*4+j, ((i+1) % 4)*4+j+1, i*4+j+1] for i in range(4) for j in range(3)]; b.raw(V, F, "wood", o, 20, anchors=An); b.raw([V[i*4+3] for i in range(4)], [[0, 1, 2, 3]], "fabric", TINT, anchors=[An[i*4+3] for i in range(4)])


@P(GR, "kitchenette", "L", tint="", use="공용 주방 벽. 앞이 +z. 2.60 x 2.20 x 0.66")
def _(b, l):
    """공용 주방: 흰 하부장과 회색 인조석 상판, 개수대와 수전, 인덕션 둘, 은색 굴뚝 후드, 선반과 컵"""
    W, D = 2.6, .60; q = .003 if l == 0 else 0; y = -D/2; n = (16, 10, 6)[l]
    b.box(W, D-.02, .76, (0, .01, .10), mat="panel", color="#ecebe7", open="+z"); b.box(W-.04, D-.10, .10, (0, .03, 0), mat="dark", color="#2a2c2e"); top = "#8f9190"
    # 상판(개수대 자리를 비운다)
    x0, x1 = -.95, -.35
    b.box(x0+W/2, D+.03, .035, ((-W/2+x0)/2, 0, .86), mat="granite", color=top, bevel=q); b.box(W/2-x1, D+.03, .035, ((x1+W/2)/2, 0, .86), mat="granite", color=top, bevel=q); [b.box(x1-x0, d, .035, ((x0+x1)/2, yy, .86), mat="granite", color=top) for d, yy in ((.115, y+.0425), (.115, D/2-.0425))]
    X, Y = (x0+x1)/2, 0; body(b, .60, .40, [(.02, 0), (.0, .03), (0, .165)], .03, (3, 2, 1)[l], (X, Y, .73), mat="stainless", color=STEEL, caps="none") if False else None
    V = [(x0, -.20, .895), (x1, -.20, .895), (x1, .20, .895), (x0, .20, .895), (x0+.03, -.17, .72), (x1-.03, -.17, .72), (x1-.03, .17, .72), (x0+.03, .17, .72)]; b.raw(V, [[0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 6, 5]], "stainless", "#bfc4c6", 20)
    if l < 2:
        bent(b, [(X, .235, .895), (X, .235, 1.20), (X, .02, 1.20), (X, .02, 1.12)], .011, "chrome", CHROME, (10, 6)[l], .07); b.box(.016, .05, .012, (X+.03, .235, .93), mat="chrome", color=CHROME); [groove(b, -W/2+.65*i+.004, .115, -W/2+.65*(i+1)-.004, .845, y+.0192, .003, "#8e8d89") for i in range(4)]; [b.box(.16, .016, .010, (-W/2+.65*i+.325, y+.012, .80), mat="alu", color=ALU) for i in range(4)]
    for x in (.35, .95): b.box(.32, .36, .040, (x, 0, .895), mat="plastic", color="#1a1b1d", bevel=q*2); (l < 2) and (b.lathe([(.105, 0), (.100, .0004)], n, (x, .02, .936), mat="panel", color="#6a6d70", caps="none"), b.quad((x-.08, -.155, .9356), (x+.08, -.155, .9356), (x+.08, -.130, .9356), (x-.08, -.130, .9356), "lamp", "#d04a3a"))
    b.lathe([(.10, 0), (.105, .13), (.10, .135)], n, (.35, .02, .936), mat="stainless", color="#d2d6d8", caps="bottom", smooth=40); (l < 2) and b.box(.18, .022, .012, (.35, -.16, 1.045), mat="plastic", color=BLACK)
    # 굴뚝 후드
    xh = .65; V = [(xh-.45, y+.02, 1.62), (xh+.45, y+.02, 1.62), (xh+.45, D/2, 1.62), (xh-.45, D/2, 1.62), (xh-.45, y+.02, 1.66), (xh+.45, y+.02, 1.66), (xh+.45, D/2, 1.66), (xh-.45, D/2, 1.66), (xh-.13, .04, 1.86), (xh+.13, .04, 1.86), (xh+.13, D/2, 1.86), (xh-.13, D/2, 1.86)]
    b.raw(V, [[0, 1, 5, 4], [1, 2, 6, 5], [3, 0, 4, 7], [4, 5, 9, 8], [5, 6, 10, 9], [7, 4, 8, 11], [3, 2, 1, 0]], "stainless", "#c9cdcf", 20); b.box(.26, .26, .36, (xh, .17, 1.86), mat="stainless", color="#c9cdcf")
    b.box(1.25, .24, .025, (-.66, .18, 1.45), mat="wood", color="#c39a66", bevel=q); R = random.Random(2)
    for i in range((8, 8, 4)[l]): x = -1.18+.15*i*(1 if l < 2 else 2); c = R.choice(("#f1f0ec", "#e8b922", "#5f8fae", "#c65f43", "#f1f0ec")); b.lathe([(.032, 0), (.036, .085), (.033, .085), (.030, .02)], (10, 6, 5)[l], (x, .17, 1.475), mat="tile", color=c, caps="bottom", smooth=50)

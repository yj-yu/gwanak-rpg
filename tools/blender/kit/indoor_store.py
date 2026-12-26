"""실내 묶음 indoor-store: 수납, 책, 도서관 장치. 서가의 단은 바닥에서 0.115 부터 0.325 씩 올라간다(여섯 단)."""
from indoor_lib import *
from indoor_desk import bx, BOTH
import indoor_atlas as atlas
U = atlas.UV["indoor-store"]
TIER0, TIER, NT = .115, .325, 6   # 첫 단 윗면, 단 사이, 단 수
SHEET, SHEETD = "#d9d8d1", "#b7b6af"


def shelf_bay(b, l, two):
    """철제 서가 한 칸. 폭이 늘어난다. 옆 칸과 기둥을 나눠 가져 이어 놓으면 한 줄이 된다"""
    D, H = (.235, 2.095); sides = (-1, 1) if two else (-1,); y0 = 0 if two else D/2; both = ((0, 0, .5), (1, 0, .5)); c = TINT; back = "@#ececec"
    for ax, s in ((0, 1), (1, -1)):  # 기둥: 안으로 접은 ㄷ 자, 구멍 줄
        b.anchor(ax, 0, .5); b.box(.018, .046 if two else .040, H, (s*.009, y0-(0 if two else .020), 0), mat="panel", color=c, open="-z" if l < 2 else "+z-z", bevel=.0015 if l == 0 else 0)
        if l == 0:
            for q in sides:
                y = y0+q*(.0236 if two else .0406)
                for i in range(12): b.quad(*[(s*.009+q*dx*-1, y, .14+i*.165+dz) for dx, dz in ((-.003, 0), (.003, 0), (.003, .014), (-.003, .014))], mat="dark", color="#2a2b2c")
    if not two: ext(b, [(y0-.002, .10), (y0, .10), (y0, H-.02), (y0-.002, H-.02)], "x", .016, -.016, *both, "panel", back)   # 뒷판
    for q in sides:
        yf = y0+q*D; yb = y0+q*(.004 if two else .004); t = lambda P_: [(y0+q*(v[0]), v[1]) for v in P_]
        ext(b, t([(.01, 0), (D-.022, 0), (D-.022, TIER0-.030), (.01, TIER0-.030)]), "x", .012, -.012, *both, "panel", shade(c, .55), caps=False)          # 걸레받이
        for i in range(NT):
            z = TIER0+i*TIER
            # 선반: 0.8mm 철판의 앞턱을 두 번 접었다
            P_ = [(.006, z-.0012), (D-.012, z-.0012), (D-.012, z-.026), (D, z-.026), (D, z-.002), (D-.002, z), (.006, z)] if l == 0 else [(.006, z-.022), (D, z-.022), (D, z), (.006, z)]
            ext(b, t(P_), "x", .019, -.019, *both, "panel", c, caps=l == 0)
            if l == 0:  # 옆 받침 귀와 라벨 띠
                for ax, s in ((0, 1), (1, -1)): b.anchor(ax, 0, .5); b.raw([(s*.0195, y0+q*u, v) for u, v in ((.03, z-.001), (D-.006, z-.001), (D-.03, z+.030), (.03, z+.052))], [[0, 1, 2, 3], [3, 2, 1, 0]], "panel", back)
                b.raw([(.03, yf+q*.0006, z-.021), (-.03, yf+q*.0006, z-.021), (-.03, yf+q*.0006, z-.006), (.03, yf+q*.0006, z-.006)], [[0, 1, 2, 3][::-q]], "plastic", "#f2f1ec", anchors=[both[0], both[1], both[1], both[0]])
    Y0, Y1 = (y0-D-.004, y0+D+.004) if two else (y0-D-.004, y0); k = .0015 if l == 0 else 0
    ext(b, [(Y0+k, H-.026), (Y1-k, H-.026), (Y1, H-.026+k), (Y1, H-k), (Y1-k, H), (Y0+k, H), (Y0, H-k), (Y0, H-.026+k)] if k else [(Y0, H-.026), (Y1, H-.026), (Y1, H), (Y0, H)], "x", 0, 0, *both, "panel", c)


@P("indoor-store", "shelf-lib2", "L", nominal=(.92, .2, 1), stretch="x", tint="칠 #dcdbd3(미색), #8f9496(회색), #4a4e52(짙은 회색)", use="size[0] 0.80~1.00 칸을 이어 놓고 줄 끝에 shelf-end. 책 줄은 y=0.115+0.325*i(i 0~5), z=+-0.125 에 앞뒤로(뒤쪽은 yaw 3.14)")
def _(b, l):
    """철제 도서관 서가 양면 한 칸: 깊이 0.48, 높이 2.10, 여섯 단"""
    shelf_bay(b, l, True)


@P("indoor-store", "shelf-lib1", "M", nominal=(.92, .2, 1), stretch="x", tint="shelf-lib2 와 같다", use="벽에 붙인다(뒷면이 z=-0.12). 책 줄은 y=0.115+0.325*i, z=0")
def _(b, l):
    """철제 도서관 서가 단면 한 칸: 깊이 0.24, 높이 2.10, 여섯 단, 뒷판"""
    shelf_bay(b, l, False)


@P("indoor-store", "shelf-end", "S", tint="#b98d5f(나무), 서가와 같은 색", use="서가 줄의 양 끝. 면이 바깥을 본다(yaw 로 돌려 +-x 끝에)")
def _(b, l):
    """서가 줄 끝 막음판: 폭 0.50, 높이 2.13, 두께 22mm, 청구기호 안내 틀"""
    e = "@#d8d0c2"; veneer(b, -.25, 0, .25, 2.13, -.022, U["wood"]); veneer(b, -.25, 0, .25, 2.13, 0, U["wood"], back=True)
    for x in (-.25, .25): b.quad(*[(x, y, z) for y, z in (((-.022, 0), (0, 0), (0, 2.13), (-.022, 2.13)) if x > 0 else ((0, 0), (-.022, 0), (-.022, 2.13), (0, 2.13)))], "plastic", e)
    b.quad((-.25, -.022, 2.13), (.25, -.022, 2.13), (.25, 0, 2.13), (-.25, 0, 2.13), "plastic", e)
    if l < 2: b.box(.24, .006, .17, (0, -.025, 1.52), mat="alu", color=ALU, bevel=.001 if l == 0 else 0); face(b, -.112, 1.528, .112, 1.682, -.0285, "paper", "#f4f3ee"); face(b, -.100, 1.640, .100, 1.672, -.0289, "paper", "#2f5a86"); [face(b, -.095, 1.618-i*.026, .095-.03*(i % 3), 1.626-i*.026, -.0289, "paper", "#4a4d50") for i in range((4, 2)[l])]
    else: face(b, -.12, 1.52, .12, 1.69, -.0225, "paper", "#e6e8e8")


def books(b, l, i, plain=None):
    """책 한 줄. 원점은 선반 윗면 가운데, 책등이 앞. 폭 0.86"""
    W = .86; R = atlas.book_row(i); yf = -.092
    if l == 2:
        h = np.mean([q[2] for q in R]); d = np.mean([q[3] for q in R]); x0, x1 = -W/2+R[0][0], -W/2+R[-1][0]+R[-1][1]; u = U[f"row{i}"]
        b.quad((-W/2, yf, 0), (W/2, yf, 0), (W/2, yf, .29), (-W/2, yf, .29), "photo", plain or "#ffffff", u); b.quad((x0, yf+.004, h-.012), (x1, yf+.004, h-.012), (x1, yf+d, h-.012), (x0, yf+d, h-.012), "paper", "#cfc7b2" if not plain else shade(plain, .8))
        b.quad((x1, yf+d, 0), (x0, yf+d, 0), (x0, yf+d, h-.012), (x1, yf+d, h-.012), "paper", "#cbbf9f")
        for s, x in ((-1, x0), (1, x1)): b.raw([(x, yf, 0), (x, yf+d, 0), (x, yf+d, h-.01), (x, yf, h-.01)], [[0, 1, 2, 3][::s]], "paper", "#6b5a4a" if not plain else shade(plain, .7))
        return
    for k, (x, t, h, d, c, a) in enumerate(R):
        col = atlas.BOOKS[c][0] if c >= 0 else plain; u = U[f"spine{c}"] if c >= 0 else None; e = .0022; page = "#e5dcc4" if (k*7+i) % 5 else "#d4c49e"; y1 = yf+d
        with b.at((-W/2+x, 0, 0), (0, a, 0)):
            if a: b.push((0, 0, .001))
            b.quad((t, y1, 0), (0, y1, 0), (0, y1, h-.003), (t, y1, h-.003), "paper", shade(page, .94))  # 책배
            # 책등: 살짝 둥글다
            if l == 0:
                q = [(0, yf+.004), (t*.24, yf+.0006), (t*.76, yf+.0006), (t, yf+.004)] if t > .016 else [(0, yf+.002), (t, yf+.002)]; n = len(q)-1
                for j in range(n):
                    f0, f1 = q[j][0]/t, q[j+1][0]/t; uv = (u[0]+(u[2]-u[0])*f0, u[1], u[0]+(u[2]-u[0])*f1, u[3]) if u else None; b.quad((q[j][0], q[j][1], 0), (q[j+1][0], q[j+1][1], 0), (q[j+1][0], q[j+1][1], h), (q[j][0], q[j][1], h), "photo" if u else "paper", "#ffffff" if u else col, uv)
                top = lambda x0, x1, y0, z, m, cc: b.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), m, cc)
                top(0, e, yf+.004, h, "paper", col); top(t-e, t, yf+.004, h, "paper", col); top(e, t-e, yf+.006, h-.0045, "paper", page)
                b.quad((e, yf+.0045, h), (t-e, yf+.0045, h), (t-e, yf+.0095, h), (e, yf+.0095, h), "paper", col)
                for s, X in ((-1, 0), (1, t)): b.raw([(X, yf+.004, 0), (X, y1, 0), (X, y1, h), (X, yf+.004, h)], [[0, 1, 2, 3][::s]], "paper", col)
                if c >= 0 and (k*5+i) % 9: w = min(t*.86, .026); z = .020; b.quad((t/2-w/2, yf-.0002, z), (t/2+w/2, yf-.0002, z), (t/2+w/2, yf-.0002, z+.026), (t/2-w/2, yf-.0002, z+.026), "photo", "#ffffff", U["label"])
                if c < 0: [b.quad((.0005, yf+.0002, z), (t-.0005, yf+.0002, z), (t-.0005, yf+.0002, z+.004), (.0005, yf+.0002, z+.004), "paper", "#d8bf7a") for z in (.055, .215, .255)]
            else:
                b.quad((0, yf+.002, 0), (t, yf+.002, 0), (t, yf+.002, h), (0, yf+.002, h), "photo" if u else "paper", "#ffffff" if u else col, u); b.quad((0, yf+.002, h-.003), (t, yf+.002, h-.003), (t, y1, h-.003), (0, y1, h-.003), "paper", page)
                if c >= 0 and t > .018: w = t*.8; b.quad((t/2-w/2, yf+.0008, .020), (t/2+w/2, yf+.0008, .020), (t/2+w/2, yf+.0008, .046), (t/2-w/2, yf+.0008, .046), "photo", "#ffffff", U["label"])
                pv = R[k-1][2] if k else 0; nx = R[k+1][2] if k+1 < len(R) else 0
                for s, X, o in ((-1, 0, pv), (1, t, nx)):
                    if h-o > .012 or a: z0 = o if not a else 0; b.raw([(X, yf+.002, z0), (X, y1, z0), (X, y1, h-.003), (X, yf+.002, h-.003)], [[0, 1, 2, 3][::s]], "paper", col)
            if a: b.pop()


for _i, (_id, _doc, _t) in enumerate((("books-a", "책 한 줄, 폭 0.86: 크기가 섞인 단행본, 청구기호 라벨", ""), ("books-b", "책 한 줄, 폭 0.86: books-a 와 순서가 다르다", ""), ("books-c", "책 한 줄, 폭 0.75: 끝의 두 권이 기울었다", ""), ("books-set", "합본 정기간행물 한 줄, 폭 0.86: 같은 크기에 금박 띠", "표지 #5d2a2e(자주), #26364f(남색), #2f4a3c(녹색), #3a3a3c(검정)"))):
    def _mk(i):
        def f(b, l): books(b, l, i, TINT if i == 3 else None)
        return f
    _f = _mk(_i); _f.__doc__ = _doc; P("indoor-store", _id, "S", tint=_t, use="원점이 선반 윗면, 책등이 앞. 칸 폭에 맞춰 size:[폭/0.86,1,1]. 되풀이가 안 보이게 a, b, c 를 섞고 yaw 0 만 쓴다", ground=False, cast=False)(_f)


# ── 책장, 사물함, 캐비닛 ─────────────────────────
def zf(H0, f): return (f, H0*(1-f))   # 바닥에서 H0 떨어진 자리부터 꼭대기까지를 f 로 나눈 자리: (anchor z, 거리)


@P("indoor-store", "shelf-wood", "S", nominal=(.90, 1.80, 1), stretch="xy", tint="나무 #cfa77a(너도밤나무), #b98d5f(참나무), #6e4a30(짙은 나무), #eceae4(흰색)", use="벽에 붙인다(뒷면 z=-0.15). size [폭, 높이, 1]. 단은 다섯: 윗면 y = 0.08+i*(높이-0.08)/5, 책 줄은 그 위에")
def _(b, l):
    """나무 책장: 깊이 0.30, 20mm 판, 다섯 단, 뒷판, 걸레받이. 폭과 높이가 늘어난다"""
    D, T, H0 = .30, .020, .080; c, e = TINT, "@#d6cbbb"; k = .0012 if l == 0 else 0
    for ax, s in ((0, 1), (1, -1)): x0, x1 = sorted((0, s*T)); ext(b, [(x0, -D/2), (x1, -D/2), (x1, D/2), (x0, D/2)], "z", 0, 0, (ax, 0, .5), (ax, 1, .5), "wood", c, caps="hi")
    for i in range(6):
        a, o = zf(H0, i/5); ext(b, [(-D/2+.002, o-T), (D/2-.008, o-T), (D/2-.008, o), (-D/2+.002, o)], "x", T, -T, (0, a, .5), (1, a, .5), "wood", c, caps=False)
    ext(b, [(-D/2+.020, 0), (-D/2+.036, 0), (-D/2+.036, H0-T), (-D/2+.020, H0-T)], "x", T, -T, *BOTH, "wood", shade(c, .85), caps=False)
    b.raw([(T, D/2-.008, .02), (-T, D/2-.008, .02), (-T, D/2-.008, -.005), (T, D/2-.008, -.005)], [[0, 1, 2, 3]], "wood", e, anchors=[(0, 0, .5), (1, 0, .5), (1, 1, .5), (0, 1, .5)]); b.raw([(0, D/2, 0), (0, D/2, 0), (0, D/2, 0), (0, D/2, 0)], [[1, 0, 3, 2]], "wood", e, anchors=[(0, 0, .5), (1, 0, .5), (1, 1, .5), (0, 1, .5)])


def lockers(b, l, n, W=.30, D=.515, H=1.80):
    """철제 사물함 한 줄: 문 n 짝"""
    g = "#cfd1cf"; k = .002 if l == 0 else 0; f = -D/2; z0 = .060; h = (H-z0-.012)/n
    b.box(W, D-.012, H-z0, (0, .006, z0), mat="panel", color=g, bevel=k, open="-y" if l == 2 else ""); b.box(W-.02, D-.04, z0, (0, .008, 0), mat="dark", color="#3a3c3e", open="+z-z")
    if l == 2: b.quad((-W/2, f+.006, z0), (W/2, f+.006, z0), (W/2, f+.006, H), (-W/2, f+.006, H), "panel", g)
    for i in range(n):
        z = z0+.008+i*h; b.box(W-.014, .012, h-.006, (0, f+.006, z), mat="panel", color=TINT, bevel=k, open="+y")
        if l == 2: continue
        b.box(.062, .006, .030, (-.055, f-.002, z+h-.075), mat="alu", color="#c9cccd", bevel=k*.5, open="+y"); face(b, -.082, z+h-.069, -.028, z+h-.051, f-.0024-.003, "paper", "#f4f3ee")
        b.box(.034, .012, .058, (W/2-.045, f-.002, z+h*.5-.02), mat="plastic", color="#3b3e41", bevel=k); b.box(.014, .010, .016, (W/2-.045, f-.012, z+h*.5+.012), mat="chrome", color=CHROME, bevel=k)
        if l == 0: [face(b, -.055, z+q, .055, z+q+.004, f-.0004, "dark", "#26282a") for q in ((.040, .054, .068) if n > 2 else (.050, .064, .078, h-.150, h-.136, h-.122))]


@P("indoor-store", "locker", "S", tint="문 #8fa3b3(회청), #d8d5c9(미색), #6f9a8c(청록), #c9803f(주황)", use="폭 0.30 간격으로 이어 붙인다. 뒷면 z=-0.26. size [w/0.30,1,1] 로 폭 조절")
def _(b, l):
    """철제 사물함 한 줄: 0.30 x 0.515 x 1.80, 네 칸, 이름표와 전자 자물쇠, 환기 살"""
    lockers(b, l, 4)


@P("indoor-store", "locker-2", "S", tint="locker 와 같다", use="옷장형. 폭 0.30 간격")
def _(b, l):
    """철제 옷 사물함 한 줄: 0.30 x 0.515 x 1.80, 위아래 두 칸"""
    lockers(b, l, 2)


@P("indoor-store", "cabinet", "S", nominal=(.90, 1.85, 1), stretch="xy", tint="칠 #dedcd3(미색), #b9bdbe(회색), #8a9a94(회녹)", use="벽에 붙인다(뒷면 z=-0.20). 키 큰 것 [0.9,1.85,1], 낮은 것 [0.9,0.88,1]")
def _(b, l):
    """철제 캐비닛: 깊이 0.40, 여닫이 두 짝, 손잡이와 열쇠, 걸레받이. 폭과 높이가 늘어난다"""
    D = .40; c = TINT; k = .002 if l == 0 else 0
    A = lambda x, z: (x, z, .5); y0, y1 = -D/2+.016, D/2
    for V, F_ in (([(0, y0, .06, 0, 0), (0, y1, .06, 0, 0), (0, y1, 0, 0, 1), (0, y0, 0, 0, 1)], [[3, 2, 1, 0]]), ([(0, y0, .06, 1, 0), (0, y1, .06, 1, 0), (0, y1, 0, 1, 1), (0, y0, 0, 1, 1)], [[0, 1, 2, 3]]), ([(0, y0, 0, 0, 1), (0, y0, 0, 1, 1), (0, y1, 0, 1, 1), (0, y1, 0, 0, 1)], [[0, 1, 2, 3]]), ([(0, y1, .06, 0, 0), (0, y1, .06, 1, 0), (0, y1, 0, 1, 1), (0, y1, 0, 0, 1)], [[1, 0, 3, 2]]), ([(0, y0, .06, 0, 0), (0, y0, .06, 1, 0), (0, y0, 0, 1, 1), (0, y0, 0, 0, 1)], [[0, 1, 2, 3]])):
        b.raw([v[:3] for v in V], F_, "panel", "@#e4e4e4", 20, anchors=[A(v[3], v[4]) for v in V])
    ext(b, [(-D/2+.030, 0), (D/2-.01, 0), (D/2-.01, .06), (-D/2+.030, .06)], "x", .01, -.01, *BOTH, "dark", "#3a3c3e", caps=False)
    for f0, f1, m0, m1, s in ((0, .5, .006, -.0015, -1), (.5, 1, .0015, -.006, 1)):  # 문 두 짝
        y = -D/2; V = [(m0+k, y, .072+k, f0, 0), (m1-k, y, .072+k, f1, 0), (m1-k, y, -.014-k, f1, 1), (m0+k, y, -.014-k, f0, 1), (m0, y+max(k, .0001), .072, f0, 0), (m1, y+max(k, .0001), .072, f1, 0), (m1, y+max(k, .0001), -.014, f1, 1), (m0, y+max(k, .0001), -.014, f0, 1), (m0, y0, .072, f0, 0), (m1, y0, .072, f1, 0), (m1, y0, -.014, f1, 1), (m0, y0, -.014, f0, 1)]
        b.raw([v[:3] for v in V], [[0, 1, 2, 3]]+([[4+i, 4+(i+1) % 4, (i+1) % 4, i] for i in range(4)] if l == 0 else [])+([[8+i, 8+(i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)] if l < 2 else []), "panel", c, 50, anchors=[A(v[3], v[4]) for v in V])
        b.anchor(.5, .5, .5); b.box(.016, .016, .130, (s*.034, y-.010, -.030), mat="stainless", color=STEEL, bevel=k, open="+y") if l < 2 else None
    if l == 0: b.anchor(.5, .5, .5); b.cyl(.009, .006, (.034, -D/2, -.060), (90, 0, 0), "chrome", CHROME, 10, caps="top")


@P("indoor-store", "cabinet-glass", "M", nominal=(.90, 1.80, 1), stretch="xy", tint="칠 #e6e7e5(흰색), #dedcd3(미색)", use="벽에 붙인다(뒷면 z=-0.20). size [폭, 높이, 1]. 안에 유리 기구나 상패를 놓을 수 있다: 선반 윗면 y=0.76, 그 위를 셋으로 나눈 자리")
def _(b, l):
    """유리문 기구장: 깊이 0.40, 위는 유리 미닫이와 선반 둘, 아래 0.72m 는 철제 문"""
    D = .40; c = TINT; w = "@#dcdcdc"; k = .002 if l == 0 else 0; T = .018; y0, y1 = -D/2, D/2; A = lambda x, z: (x, z, .5)
    for ax, s in ((0, 1), (1, -1)): x0, x1 = sorted((0, s*T)); ext(b, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], "z", .06, 0, (ax, 0, .5), (ax, 1, .5), "panel", c, caps="hi")
    b.raw([(T, y1-.004, .06), (-T, y1-.004, .06), (-T, y1-.004, 0), (T, y1-.004, 0)], [[0, 1, 2, 3], [3, 2, 1, 0]], "panel", w, anchors=[A(0, 0), A(1, 0), A(1, 1), A(0, 1)])
    bx(b, y0+.01, .06, y1-.004, .078, T, -T, color=c, caps=False); bx(b, y0, .742, y1-.004, .760, T, -T, color=c, caps=False); ext(b, [(y0, -.030), (y1, -.030), (y1, 0), (y0, 0)], "x", T, -T, (0, 1, .5), (1, 1, .5), "panel", c, caps=False); bx(b, y0+.03, 0, y1-.01, .06, .01, -.01, mat="dark", color="#3a3c3e", caps=False)
    for i in (1, 2): a, o = zf(.76, i/3); ext(b, [(y0+.035, o-.006), (y1-.006, o-.006), (y1-.006, o), (y0+.035, o)], "x", T, -T, (0, a, .5), (1, a, .5), "panel", w, caps=False)
    for f0, f1, m0, m1, s in ((0, .5, T+.002, -.0015, -1), (.5, 1, .0015, -T-.002, 1)):
        bx(b, y0-.0, .086, y0+.016, .736, m0, m1, f0, f1, "panel", c, bev=k)
        if l < 2: b.anchor(.5, 0, .5); b.box(.012, .014, .110, (s*.030, y0-.008, .56), mat="stainless", color=STEEL, bevel=k, open="+y")
    for f0, f1, m0, m1, y in ((0, .5, T, .020, y0+.010), (.5, 1, -.020, -T, y0+.022)):  # 유리 미닫이: 얇은 알루미늄 테
        b.raw([(m0+.012, y, .775), (m1-.012, y, .775), (m1-.012, y, -.045), (m0+.012, y, -.045)], [[0, 1, 2, 3]], "clear", "#dfe8e6", anchors=[A(f0, 0), A(f1, 0), A(f1, 1), A(f0, 1)]); a = "#aeb2b4"
        ext(b, [(y-.005, .762), (y+.005, .762), (y+.005, .778), (y-.005, .778)], "x", m0, m1, (f0, 0, .5), (f1, 0, .5), "alu", a, caps=False); ext(b, [(y-.005, -.048), (y+.005, -.048), (y+.005, -.032), (y-.005, -.032)], "x", m0, m1, (f0, 1, .5), (f1, 1, .5), "alu", a, caps=False)
        for f, m, s in ((f0, m0, 1), (f1, m1, -1)): x0, x1 = sorted((m, m+s*.014)); ext(b, [(x0, y-.005), (x1, y-.005), (x1, y+.005), (x0, y+.005)], "z", .762, -.032, (f, 0, .5), (f, 1, .5), "alu", a, caps=False)


@P("indoor-store", "cabinet-file", "S", tint="칠 #c9cbc8(회색), #dedcd3(미색), #3c4043(짙은 회색)", use="size [1,0.55,1] 로 낮은 두 단처럼 줄이지 말고 그대로 쓴다")
def _(b, l):
    """철제 서류함: 0.46 x 0.62 x 1.33, 서랍 네 단, 이름표 손잡이"""
    W, D, H = .46, .62, 1.33; k = .002 if l == 0 else 0; f = -D/2; b.box(W, D-.018, H-.03, (0, .009, .03), mat="panel", color="@#e4e4e4", bevel=k); b.box(W-.03, D-.05, .032, mat="dark", color="#3a3c3e", open="+z-z")
    for i in range(4):
        z = .045+i*.318; b.box(W-.016, .018, .310, (0, f+.009, z), mat="panel", color=TINT, bevel=k, open="+y")
        if l < 2: b.box(.120, .012, .016, (0, f-.006, z+.175), mat="alu", color=ALU, bevel=k, open="+y"); b.box(.084, .005, .034, (0, f-.0025, z+.215), mat="alu", color="#c9cccd", open="+y"); face(b, -.036, z+.220, .036, z+.244, f-.0054, "paper", "#f4f3ee")
    if l == 0: b.cyl(.009, .004, (W/2-.05, f, H-.055), (90, 0, 0), "chrome", CHROME, 10, caps="top")


@P("indoor-store", "coat-rack", "S", tint="#26282a(검정), #b98d5f(나무색), #c9cccd(은색)", use="방 구석")
def _(b, l):
    """세우는 옷걸이: 높이 1.75, 34mm 기둥, 굽은 걸이 여덟, 둥근 받침 지름 0.38"""
    c = TINT; n = (14, 8, 5)[l]; b.lathe([(.190, 0), (.190, .010), (.180, .016), (.030, .026), (.017, .032), (.017, 1.72), (.022, 1.725), (.022, 1.745), (.012, 1.755)] if l == 0 else [(.190, 0), (.186, .014), (.017, .030), (.017, 1.75)], n if l else 20, mat="panel", color=c, caps="top")
    for i in range(8 if l < 2 else 4):
        a = 360/(8 if l < 2 else 4)*i+10; up = i % 2 == 0
        with b.at((0, 0, 1.60 if up else 1.42), (0, 0, a)):
            p = [(.014, 0, 0), (.07, 0, -.012), (.115, 0, .020), (.128, 0, .066)]; p = spline(p, (3, 1, 1)[l]) if l < 2 else [p[0], p[3]]; b.tube(p, .0060, (6, 4, 3)[l], "panel", c, caps=False); l == 0 and b.lathe([(.006, 0), (.011, .006), (.009, .016), (0, .020)], 8, (.128, 0, .062), mat="panel", color=c, caps="none")


@P("indoor-store", "mag-rack", "M", tint="틀 #b98d5f(나무), #dedcd3(미색), #4a4e52(짙은 회색)", use="벽이나 기둥 앞. 뒷면 z=-0.20")
def _(b, l):
    """잡지 진열대: 0.92 x 0.40 x 1.50, 비스듬한 네 단에 표지가 보이는 잡지 열두 권(지어낸 색면 표지)"""
    W, D, H, T = .92, .40, 1.50, .020; c = TINT; e = "@#d6cbbb"; k = .0015 if l == 0 else 0
    for s in (-1, 1): x = s*(W/2-T/2); P_ = [(-D/2, 0), (D/2, 0), (D/2, H), (D/2-.09, H), (-D/2, .42)]; n = 5; b.raw([(x-T/2, y, z) for y, z in P_]+[(x+T/2, y, z) for y, z in P_], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "plastic", e, 20); g = U["wood"]; [b.raw([(x+q*T/2, y, z) for y, z in P_], [list(range(n))[::q]], "photo", c, uv=[[(g[0]+(g[2]-g[0])*(y/D+.5), g[1]+(g[3]-g[1])*z/H) for y, z in P_][::q]]) for q in (-1, 1)]
    b.box(W-2*T, .010, H-.06, (0, D/2-.008, .05), mat="wood", color=e); b.box(W-2*T, D-.03, .018, (0, .005, .06), mat="wood", color=c, bevel=k); b.box(W-2*T, .016, .06, (0, -D/2+.03, 0), mat="wood", color=e)
    for r in range(4):
        z = .40+r*.265; y = -D/2+.02+(z-.40)*.29/(H-.42)+.012
        with b.at((0, y, z), (-22, 0, 0)):
            b.box(W-2*T, .010, .250, (0, .016, 0), mat="wood", color=c); b.box(W-2*T, .034, .010, (0, .002, -.010), mat="wood", color=c, bevel=k); b.box(W-2*T, .005, .026, (0, -.015, -.004), mat="alu", color="#c4c8ca", bevel=k*.5)
            for i in range(4):
                if (r*4+i) % 11 == 6: continue
                m = (0, 4, 2, 5, 3, 1, 0, 2, 4, 5, 1, 3, 2, 0, 5, 4)[r*4+i]; x = -.318+i*.212; u = U[f"mag{m}"]; h = .232-.010*(m % 3); w = h*.76
                if l < 2: b.box(w, .005, h, (x, .006, 0), mat="paper", color="#e9e6dc", open="-y"); b.quad((x-w/2, .0034, 0), (x+w/2, .0034, 0), (x+w/2, .0034, h), (x-w/2, .0034, h), "photo", "#ffffff", u)
                else: b.quad((x-w/2, .004, 0), (x+w/2, .004, 0), (x+w/2, .004, h), (x-w/2, .004, h), "photo", "#ffffff", u)


@P("indoor-store", "book-truck", "M", tint="칠 #5f7f94(회청), #c9803f(주황), #dedcd3(미색)", use="서가 사이와 대출대 옆")
def _(b, l):
    """북트럭: 0.78 x 0.44 x 1.08, 안으로 기운 세 단, 둥근 손잡이 틀, 바퀴 넷, 책 몇 권"""
    W, D = .78, .44; c = TINT; r = .0125
    for s in (-1, 1):
        x = s*W/2; bent(b, [(x, -D/2+.03, .105), (x, -D/2+.03, 1.07), (x, D/2-.03, 1.07), (x, D/2-.03, .105)], r, "panel", c, fillet=.07, seg=(4, 2, 0)[l]); rod(b, (x, -D/2+.03, .125), (x, D/2-.03, .125), .010, color=c, caps=False)
        for y in (-D/2+.03, D/2-.03): caster(b, (x-s*.01, y, 0), 90+30*s+y*100, .048, .012, .004, hood=l == 0)
    for z in (.20, .52, .84):
        for q in (-1, 1):  # 가운데로 기운 두 면
            with b.at((0, q*.008, z), (q*-14, 0, 0)):
                b.box(W-.02, .200, .0025, (0, q*.100, 0), mat="panel", color=c); b.box(W-.02, .0025, .200, (0, q*.002, 0), mat="panel", color=shade(c, .93)) if q < 0 else None
                if l < 2: b.box(W-.02, .003, .016, (0, q*.200, 0), mat="panel", color=c)
    if l < 2:
        for z, q, i, sc in ((.84, -1, 2, .72), (.52, 1, 0, .78)):
            with b.at((0, q*.008, z+.004), (q*-14, 0, 0)):
                with b.at((-.04, q*.112, 0), (0, 0, 0 if q < 0 else 180), (sc, 1, 1)): books(b, l, i)


# ── 도서관 장치 ─────────────────────────
def gate(b, l, wings):
    """출입 게이트 한 기둥: 스테인리스 몸통, 검은 유리 윗면, 카드 읽는 곳, 표시등, 여닫히는 아크릴 날개"""
    W, L, H = .22, 1.30, .98; k = .006 if l == 0 else 0; st = "#c6cacc"
    b.sweep([(-W/2, 0), (W/2, 0), (W/2, H-.06), (W/2-.02, H-.02), (-W/2+.02, H-.02), (-W/2, H-.06)], [(0, -L/2+.05, .0), (0, L/2-.05, .0)], mat="stainless", color=st, smooth=25)
    for s in (-1, 1): b.lathe([(W/2, 0), (W/2, H-.06), (W/2-.02, H-.02)], (12, 8, 5)[l], (0, s*(L/2-.05), 0), (0, 0, 0 if s > 0 else 180), "stainless", st, "none", arc=180); b.lathe([(0, H-.02), (W/2-.02, H-.02)][::-1], (12, 8, 5)[l], (0, s*(L/2-.05), 0), (0, 0, 0 if s > 0 else 180), "stainless", st, "none", arc=180)
    body(b, W-.030, L-.12, [(0, 0), (0, .014), (.004, .018)] if l < 2 else [(0, 0), (0, .018)], (W-.03)/2-.002, (4, 2, 1)[l], (0, 0, H-.021), mat="glass", color="#15181b", caps="top")
    for s in (-1, 1):  # 양쪽 들머리: 카드 자리와 화살표
        with b.at((0, 0, 0), (0, 0, 0 if s < 0 else 180)):
            z = H-.0025; b.raw([(-.055, -.50, z), (.055, -.50, z), (.055, -.36, z), (-.055, -.36, z)], [[0, 1, 2, 3]], "plastic", "#2f6fa8"); b.raw([(-.040, -.488, z+.0004), (.040, -.488, z+.0004), (.040, -.372, z+.0004), (-.040, -.372, z+.0004)], [[0, 1, 2, 3]], "plastic", "#dfe6ea") if l < 2 else None
            b.raw([(-.012, -L/2-.0585, .70), (.012, -L/2-.0585, .70), (.012, -L/2-.0585, .76), (-.012, -L/2-.0585, .76)], [[0, 1, 2, 3]], "lamp", "#4fc07a")
    if l < 2:
        for s in (-1, 1): b.box(.004, .60, .30, (s*(W/2+.001), 0, .30), mat="glass", color="#1a1d20"); [b.box(.003, .09, .60, (s*(W/2+.0012), q, .16), mat="panel", color="#9ea2a5") for q in (-.42, .42)]
    b.box(W+.03, L+.14, .012, mat="stainless", color="#8f9396", open="-z")
    for s in wings:  # 날개: 두께 10mm 아크릴, 둥근 귀
        x0, x1 = s*W/2, s*(W/2+.27); a, c = min(x0, x1), max(x0, x1); r = .07; P_ = [(x0, .28), (x1, .28+.02), (x1, .92-r), (x1-s*r*.3, .92-r*.3), (x1-s*r, .92), (x0, .92)]; P_ = P_ if s > 0 else P_[::-1]; n = len(P_)
        for y, q in ((-.005, 1), (.005, -1)): b.raw([(x, y, z) for x, z in P_], [list(range(n))[::q]], "clear", "#bfe3ea")
        b.raw([(x, y, z) for y in (-.005, .005) for x, z in P_], [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)], "plastic", "#cfe9ee", 20) if l < 2 else None


@P("indoor-store", "gate-lib", "M", use="통로가 z 방향. 기둥 사이 0.86(통로 0.60 남짓). 줄의 양 끝은 gate-lib-end. 지나갈 때는 그대로 두고 충돌만 뺀다")
def _(b, l):
    """도서관 출입 게이트 가운데 기둥: 0.22 x 1.30 x 0.98, 양쪽 날개"""
    gate(b, l, (-1, 1))


@P("indoor-store", "gate-lib-end", "M", use="줄의 왼쪽 끝(날개가 +x). 오른쪽 끝은 yaw 3.14")
def _(b, l):
    """도서관 출입 게이트 끝 기둥: 날개가 한쪽만"""
    gate(b, l, (1,))


@P("indoor-store", "kiosk", "M", tint="몸통 띠 #2f5f8f(파랑), #3f7f6a(녹색), #5a6063(회색)", use="무인 대출 반납기, 좌석 발급기. 벽이나 기둥 앞. 화면 글은 게임에서 덧붙일 수 있다(화면 가운데 y=1.24)")
def _(b, l):
    """무인 단말기: 0.52 x 0.50 x 1.48, 비스듬한 19인치 화면, 책 놓는 선반, 영수증 구멍"""
    k = .006 if l == 0 else 0; w = "#ecedeb"; W = .52
    P_ = [(-.25, .82), (-.25, .86), (-.055, .90), (.075, 1.46), (.155, 1.46), (.20, .90), (.20, .06), (-.13, .06), (-.13, .74)]; n = len(P_)
    ext(b, P_, "x", -W/2, W/2, mat="plastic", color=w, smooth=20); b.box(W-.06, .30, .062, (0, .035, 0), mat="dark", color="#2b2d2f", open="+z-z")
    for s in (-1, 1): b.raw([(s*(W/2+.0006), y, z) for y, z in ((-.10, .10), (.17, .10), (.17, .86), (-.10, .74))], [[0, 1, 2, 3][::s]], "plastic", TINT)
    d = Vector((0, .13, .56)).normalized(); o = Vector((0, -.055, .90)); nn = Vector((0, -d.z, d.y)); q = lambda x, t, e: (o+Vector((x, 0, 0))+d*t+nn*e)[:]
    b.raw([q(-.215, .10, .004), q(.215, .10, .004), q(.215, .50, .004), q(-.215, .50, .004)], [[0, 1, 2, 3]], "glass", "#121518"); u = U["kiosk"]; b.quad(q(-.195, .125, .006), q(.195, .125, .006), q(.195, .478, .006), q(-.195, .478, .006), "sign", "#ffffff", u)
    if l < 2:
        [b.raw([q(a, c_, 0), q(e, c_, 0), q(e, f, 0), q(a, f, 0), q(a, c_, .004), q(e, c_, .004), q(e, f, .004), q(a, f, .004)], [[4+i, i, (i+1) % 4, 4+(i+1) % 4] for i in range(4)], "plastic", "#202326") for a, c_, e, f in ((-.215, .10, .215, .50),)]
        b.raw([(-.20, -.240, .8625), (.20, -.240, .8625), (.20, -.075, .8965), (-.20, -.075, .8965)], [[0, 1, 2, 3]], "rubber", "#3c4247"); b.box(.10, .006, .012, (.14, -.131, .66), mat="dark", color="#17181a"); b.box(.085, .012, .10, (-.14, -.134, .60), mat="plastic", color="#2a2d30", bevel=k*.5); b.raw([(-.172, -.1412, .625), (-.108, -.1412, .625), (-.108, -.1412, .675), (-.172, -.1412, .675)], [[0, 1, 2, 3]], "glass", "#6b2420")


@P("indoor-store", "mailbox", "M", tint="칠 #8f9ba3(회청), #dedcd3(미색), #6f7f78(회녹)", use="벽에 붙인다(뒷면 z=-0.15). 아래에 cabinet 을 놓고 y=0.80 에 얹기도 한다")
def _(b, l):
    """교내 우편함: 1.00 x 0.30 x 1.15, 가로 넷 세로 여섯 칸, 이름표와 투입구"""
    W, D, H = 1.0, .30, 1.15; k = .0015 if l == 0 else 0; f = -D/2; b.box(W, D-.010, H, (0, .005, 0), mat="panel", color="@#dddddd", bevel=k*1.5)
    w, h = (W-.03)/4, (H-.03)/6
    for i in range(4):
        for j in range(6):
            x, z = -W/2+.015+w*(i+.5), .015+h*j
            if l == 2: face(b, x-w/2+.003, z+.003, x+w/2-.003, z+h-.003, f+.0045, "panel", TINT); continue
            b.box(w-.006, .010, h-.006, (x, f+.005, z+.003), mat="panel", color=TINT, bevel=k, open="+y"); face(b, x-.085, z+h-.040, x+.085, z+h-.026, f-.0004, "dark", "#17191b"); face(b, x-.045, z+.070, x+.045, z+.092, f-.0004, "paper", "#f4f3ee")
            if l == 0: b.cyl(.007, .004, (x+w/2-.028, f, z+.045), (90, 0, 0), "chrome", CHROME, 8, caps="top")


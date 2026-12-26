"""실내 묶음 indoor-store: 수납, 책, 도서관 장치. 서가의 단은 바닥에서 0.115 부터 0.325 씩 올라간다(여섯 단)."""
from indoor_lib import *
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

"""실내 묶음의 그림판. 묶음마다 한 장(kit/<묶음>-atlas.webp). indoor.py 가 묶음을 만들기 직전에 draw(묶음) 을 부른다.

    /opt/blender/venv/bin/python tools/blender/kit/indoor_atlas.py [묶음 ...]

글자는 규정 표지(비상구, 소화전, 소화기)와 누름쇠 기호뿐이다. 책등은 글자 대신 줄과 색띠만 있는 지어낸 것이다. 상호, 로고, 실제 책 표지는 없다."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
from yard_atlas import layout, uvs, Pen, font, sort_label, SS, ROOT

CELLS = {
    "indoor": {"wood": (128, 256), "mesh": (64, 64)},
    "indoor-desk": {"plug2": (96, 64), "kbd": (240, 84), "wood": (128, 256)},
    "indoor-store": {**{f"spine{i}": (SPW, 156) for i, SPW in enumerate([24, 20, 28, 18, 26, 22, 30, 20, 24, 18, 26, 22, 28, 20, 24, 30, 22, 26])}, "label": (28, 24), "row0": (240, 72), "row1": (240, 72), "row2": (240, 72), "row3": (240, 72), "wood": (128, 256), **{f"mag{i}": (56, 74) for i in range(6)}, "kiosk": (176, 160)},
    "indoor-fix": {"clock": (160, 160), "hydrant": (128, 40), "ext": (96, 128), "aed": (128, 48), "outlet": (96, 60), "switch": (60, 96), "thermostat": (72, 96), "perf": (64, 64)},
    "indoor-door": {"wood": (128, 256)},
    "indoor-small": {"kbd": (240, 84), "ui0": (150, 94), "ui1": (170, 100), "page": (96, 128)},
    "indoor-floor": {"wood": (128, 256), "ui0": (150, 94), "perf": (64, 64), "frond": (96, 256), "leaf": (72, 128), "bamboo": (128, 96), "umb": (96, 80), "s-gen": (100, 64), "s-can": (100, 64), "s-pla": (100, 64), "s-pap": (100, 64)},
}
SIZE = {"indoor-small": (512, 256), "indoor-floor": (512, 512), "indoor-fix": (512, 288), "indoor": (256, 288), "indoor-desk": (512, 288), "indoor-store": (512, 736), "indoor-door": (512, 288)}
LAY = {f: layout(CELLS[f], *SIZE[f], pad=6) for f in CELLS}
UV = {f: uvs(LAY[f], *SIZE[f], inset=.5) for f in CELLS}
DRAW = {}


def cell(name):
    def deco(fn): DRAW[name] = fn; return fn
    return deco


@cell("mesh")
def _(w, h):
    """의자 등받이 천: 가로로 긴 그물눈. 둘레가 이어진다(16 x 16 눈)"""
    k = 4; im = Image.new("RGBA", (w*k, h*k), (255, 255, 255, 255)); d = ImageDraw.Draw(im); n = 16; p = w*k/n
    for j in range(n):
        for i in range(-1, n+1):
            x = (i+(.5 if j % 2 else 0))*p; y = j*p; d.rounded_rectangle((x+p*.17, y+p*.24, x+p*.83, y+p*.76), p*.22, (255, 255, 255, 0))
    a = im.getchannel("A").resize((w, h), Image.LANCZOS); g = Image.new("L", (w, h), 235); return Image.merge("RGBA", (g, g, g, a))


def _plug(p, n, body="#f1f1ee"):
    p.box(0, 0, 1, 1, body, .03, "#c9cbca", .006); W = 1/n
    for i in range(n):
        cx = W*(i+.5); r = min(.40*W, .40*p.h/p.w); p.disc(cx, .5, r, "#dfe0dd"); p.disc(cx, .5, r*.93, "#c4c6c4"); p.disc(cx, .5, r*.86, "#e9e9e6")
        for s in (-1, 1): p.disc(cx+s*r*.40, .5, r*.13, "#191a1b")
        for s in (-1, 1): p.box(cx-r*.10, .5+s*r*.84*p.w/p.h-.035, cx+r*.10, .5+s*r*.84*p.w/p.h+.035, "#a9acac")


@cell("plug2")
def _(w, h): p = Pen(w, h, "#f1f1ee"); _plug(p, 2); return p.im.resize((w, h), Image.LANCZOS)


@cell("plug4")
def _(w, h): p = Pen(w, h, "#f1f1ee"); _plug(p, 4); return p.im.resize((w, h), Image.LANCZOS)


@cell("kbd")
def _(w, h):
    """자판 윗면: 글자 없는 키"""
    p = Pen(w, h, "#26282a"); rows = [(.05, .11, [1]*13), (.20, .15, [1]*13+[2]), (.36, .15, [1.5]+[1]*12+[1.5]), (.52, .15, [1.8]+[1]*11+[2.2]), (.68, .15, [2.3]+[1]*10+[2.7]), (.84, .13, [1.3, 1.2, 1.3, 5.6, 1.3, 1.2, 1.3, 1.8])]
    for y, hh, ks in rows:
        x = .012; u = .70/sum(ks)
        for k in ks: p.box(x+.0016, y, x+u*k-.0016, y+hh, "#3b3e41", .003); p.box(x+.0035, y+.008, x+u*k-.0035, y+hh-.02, "#474b4e", .002); x += u*k
        x = .728
        if not .5 < y < .6:
            for i in range(3):
                if .6 < y < .75 and i != 1: x += .0415; continue
                p.box(x+.0016, y, x+.0399, y+hh, "#3b3e41", .003); p.box(x+.0035, y+.008, x+.038, y+hh-.02, "#474b4e", .002); x += .0415
        if y > .1:
            x = .862
            for i in range(3): p.box(x+.0016, y, x+.0415, y+hh, "#3b3e41", .003); p.box(x+.0035, y+.008, x+.0396, y+hh-.02, "#474b4e", .002); x += .043
    return p.im.resize((w, h), Image.LANCZOS)


# 책: 표지 색, 글 색, 꾸밈. 읽을 수 있는 글자는 없다(획만 흉내 낸다)
BOOKS = [("#6e302c", "#d9c69c", 0), ("#dedad0", "#33363a", 1), ("#2f4660", "#dfe2e0", 2), ("#c2a052", "#2a2a28", 3), ("#365444", "#ddd6be", 0), ("#e6e3da", "#93423a", 2), ("#3b3d41", "#cbc8be", 1), ("#9c5338", "#f0e8d8", 3), ("#6d8093", "#f2f3f3", 1),
         ("#e5dfd0", "#3a5a7c", 0), ("#4a3e56", "#d8d0de", 2), ("#c3c6c8", "#2c2f32", 3), ("#857962", "#ece6d6", 0), ("#242e3b", "#c0a566", 1), ("#a8545a", "#f5ece8", 2), ("#d6dbd8", "#3a665b", 3), ("#66704f", "#e6e3d3", 1), ("#8f9396", "#f4f4f4", 0)]


def glyphs(d, x, y, s, ink, r, n, horiz=False):
    """글자처럼 보이는 획 덩어리 n 개(읽히지 않게 좌우를 뒤집었다). s 는 글자 크기"""
    w = max(1, int(s*.11))
    for i in range(n):
        cx, cy = (x+i*s*1.12, y) if horiz else (x, y+i*s*1.12); k = r.randrange(5); u = lambda a, c, e, f: d.line([(cx+(1-a)*s, cy+c*s), (cx+(1-e)*s, cy+f*s)], ink, w)
        u(.12, .14, .62, .14) if k != 2 else d.ellipse((cx+.45*s, cy+.08*s, cx+.88*s, cy+.46*s), None, ink, w)
        if k in (0, 3): u(.12, .14, .12, .46); u(.12, .46, .60, .46)
        if k in (1, 4): u(.60, .14, .60, .44); u(.20, .30, .60, .30)
        u(.80, .05, .80, .62) if k % 2 else u(.08, .60, .92, .60)
        if k in (0, 2, 3): u(.80, .32, .95, .32)
        if k != 1: u(.22, .74, .78, .74); u(.78, .74, .78, .95)
        if k in (2, 4): u(.22, .95, .78, .95)


@cell("spine")
def _(w, h, i):
    """책등 하나. 위에 제목, 가운데 띠, 아래는 라벨 자리라 비워 둔다"""
    bg, ink, k = BOOKS[i]; p = Pen(w, h, bg); r = random.Random(i*31+7); d = p.d; W, H = p.w, p.h; base = Image.new("RGB", (1, 1), bg).getpixel((0, 0))
    for x in range(W):  # 둥근 등의 옅은 그늘
        t = abs(x/W-.5)*2; a = int(40*max(0, t-.55)/.45); d.line([(x, 0), (x, H)], tuple(max(0, c-a) for c in base))
    s = min(W*.50, H*.075); n = r.randint(5, 8)
    if k == 0: d.rectangle((0, H*.070, W, H*.078), ink); d.rectangle((0, H*.66, W, H*.668), ink); glyphs(d, W*.5-s*.5, H*.11, s, ink, r, n); glyphs(d, W*.5-s*.32, H*.70, s*.62, ink, r, 3)
    elif k == 1: glyphs(d, W*.5-s*.55, H*.07, s*1.1, ink, r, n-1); glyphs(d, W*.5-s*.30, H*.64, s*.60, ink, r, 3)
    elif k == 2: d.rectangle((0, 0, W, H*.13), ink); glyphs(d, W*.5-s*.5, H*.17, s, ink, r, n); d.rectangle((0, H*.76, W, H*.765), ink)
    else: glyphs(d, W*.10, H*.06, s*.82, ink, r, n+1); glyphs(d, W*.60, H*.06, s*.55, ink, r, n); d.rectangle((0, H*.69, W, H*.715), ink)
    return p.im.resize((w, h), Image.LANCZOS)


def np_range(a, b, s):
    out = []
    while a < b: out.append(a); a += s*(.7+.6*((len(out)*37 % 11)/11))
    return out


@cell("label")
def _(w, h):
    """청구기호 라벨: 흰 종이에 세 줄"""
    p = Pen(w, h, "#f3f1ea"); p.box(0, 0, 1, .16, "#b94a3c"); [p.box(.14, .28+i*.23, (.86, .74, .62)[i], .28+i*.23+.10, "#2b2d30") for i in range(3)]; return p.im.resize((w, h), Image.LANCZOS)


def book_row(i, W=.86):
    """책 한 줄의 짜임(indoor_store.py 와 먼 단계 그림이 같이 쓴다): [(왼끝 x, 두께, 높이, 깊이, 책등 번호 또는 -1, 기울기)]"""
    r = random.Random(100+i*17); out = []; x = 0
    if i == 3:  # 합본 정기간행물: 같은 크기
        n = 21; t = W/n; return [(k*t, t-.0012, .285+.002*(k % 3 == 1), .215, -1, 0) for k in range(n)]
    lim = (W, W, W*.80)[i]
    while x < lim-.012:
        h = r.choice((.210, .225, .225, .240, .240, .255, .265, .188)); t = min(r.uniform(.013, .042) if r.random() < .8 else r.uniform(.045, .060), lim-x); out.append([x, t-.0008, h+r.uniform(-.004, .004), h*r.uniform(.66, .74), r.randrange(len(BOOKS)), 0]); x += t
    if i == 2:
        for k, a in ((0, 9), (1, 13)): out.append([x+.006+k*.034, .024+.004*k, .232-.010*k, .160, r.randrange(len(BOOKS)), a])
    return [tuple(q) for q in out]


@cell("row")
def _(w, h, i):
    """책 한 줄을 멀리서 본 그림: 폭 0.86, 높이 0.29"""
    k = 4; im = Image.new("RGBA", (w*k, h*k), (0, 0, 0, 0)); sx, sz = w*k/.86, h*k/.29
    for x, t, bh, d, c, a in book_row(i):
        W_, H_ = max(2, int(t*sx)), int(bh*sz)
        if c < 0: q = Image.new("RGBA", (W_, H_), "#ffffff"); e = ImageDraw.Draw(q); [e.rectangle((0, H_*u, W_, H_*u+H_*.02), "#d8bf7a") for u in (.10, .24, .80)]; e.rectangle((W_*.86, 0, W_, H_), "#b9b9b9")
        else: q = DRAW["spine"](max(4, W_//2), max(8, H_//2), c).resize((W_, H_)); e = ImageDraw.Draw(q); e.rectangle((W_*.08, H_*.82, W_*.92, H_*.92), "#f3f1ea")
        if a: q = q.rotate(-a, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(q, (int(x*sx), max(0, h*k-q.height)))
    return im.resize((w, h), Image.LANCZOS)


@cell("mag")
def _(w, h, i):
    """잡지 표지: 글자 없는 색면과 줄"""
    p = Pen(w, h, ("#d9d3c4", "#2f5168", "#b9563b", "#e2c56a", "#48604c", "#eceae6")[i]); r = random.Random(60+i); a = ("#a8452f", "#e8dcc0", "#f3e7d3", "#2c3b46", "#dfe6d2", "#3c6f9c")[i]
    p.box(.08, .06, .92 if i % 2 else .70, .17, a); p.lines(.08, .60, .20, 1, .05, a, r, .012, 0)
    if i % 3 == 0: p.disc(.55, .58, .27, a); p.disc(.55, .58, .16, "#efe9dc")
    elif i % 3 == 1: p.poly([(.08, .90), (.40, .40), (.62, .68), (.76, .52), (.94, .90)], a)
    else: [p.box(.10+.28*(q % 3), .34+.20*(q//3), .34+.28*(q % 3), .50+.20*(q//3), (a, "#f2eee4", "#7b8f9c")[(q*2+i) % 3]) for q in range(6)]
    p.lines(.10, .72, .80, 3, .055, a, r, .010); return p.im.resize((w, h), Image.LANCZOS)


@cell("kiosk")
def _(w, h):
    """무인 단말기 첫 화면: 큰 단추 넷과 기호. 글자는 없다"""
    p = Pen(w, h, "#eef3f6"); p.box(0, 0, 1, .15, "#2c5f8d"); p.lines(.06, .46, .055, 1, .1, "#ffffff", random.Random(1), .012, 0); p.box(.86, .045, .95, .105, "#cfe0ee", .01)
    for i, (c, k) in enumerate((("#3f86bd", 0), ("#4f9d78", 1), ("#d08a3c", 2), ("#7a8791", 3))):
        x, y = .06+.46*(i % 2), .21+.36*(i//2); p.box(x, y, x+.42, y+.31, c, .02); cx, cy = x+.21, y+.12; W = "#ffffff"
        if k == 0: p.box(cx-.07, cy-.06, cx+.07, cy+.06, W, .008); p.line([(cx, cy-.06), (cx, cy+.06)], c, .008); p.poly([(cx+.09, cy-.02), (cx+.14, cy+.01), (cx+.09, cy+.04)], W)
        elif k == 1: p.box(cx-.07, cy-.06, cx+.07, cy+.06, W, .008); p.line([(cx, cy-.06), (cx, cy+.06)], c, .008); p.poly([(cx-.09, cy-.02), (cx-.14, cy+.01), (cx-.09, cy+.04)], W)
        elif k == 2: p.disc(cx, cy, .065, W); p.line([(cx, cy-.04), (cx, cy+.005), (cx+.035, cy+.02)], c, .010)
        else: [p.box(cx-.08, cy-.055+.045*q, cx+.08, cy-.030+.045*q, W, .006) for q in range(3)]
        p.lines(x+.10, x+.32, y+.24, 1, .05, W, random.Random(i), .010, 0)
    return p.im.resize((w, h), Image.LANCZOS)


def _ui(w, h, kind):
    p = Pen(w, h, "#dfe5ea"); r = random.Random(5+kind); p.box(0, 0, 1, .07, "#3a4654")
    if kind == 0:  # 문서
        p.box(.18, .12, .82, 1, "#ffffff"); p.lines(.24, .56, .18, 1, .05, "#2f3a45", r, .012, 0); p.lines(.24, .76, .27, 9, .052, "#9aa3ab", r, .0065); p.box(.24, .78, .48, .96, "#8fb3cf"); p.lines(.52, .76, .80, 4, .045, "#9aa3ab", r, .0065); p.box(0, .07, .12, 1, "#cfd7de"); p.lines(.02, .10, .13, 7, .07, "#7f8b96", r, .007)
    else:  # 창 둘
        p.box(0, .07, 1, 1, "#5f7f94"); p.box(.05, .14, .60, .86, "#ffffff"); p.box(.05, .14, .60, .20, "#e3e7ea"); p.lines(.09, .55, .26, 10, .052, "#98a1a9", r, .006); p.box(.52, .30, .95, .92, "#22282e"); p.box(.52, .30, .95, .35, "#343c44"); p.lines(.55, .88, .40, 9, .052, "#7fb08f", r, .006, .7); p.box(0, .945, 1, 1, "#2f3a45")
    return p.im.resize((w, h), Image.LANCZOS)


@cell("ui0")
def _(w, h): return _ui(w, h, 0)


@cell("ui1")
def _(w, h): return _ui(w, h, 1)


@cell("page")
def _(w, h):
    """책 한 쪽: 글줄(읽을 수 없는 줄)"""
    p = Pen(w, h, "#f4efe1"); r = random.Random(9); p.lines(.12, .60, .07, 1, .05, "#4a4a48", r, .014, 0); p.lines(.12, .88, .14, 13, .033, "#8a8780", r, .0075); p.box(.12, .60, .88, .80, "#cfc8b4"); p.poly([(.16, .78), (.38, .64), (.55, .74), (.68, .67), (.84, .78)], "#8f9a94"); p.lines(.12, .88, .84, 3, .033, "#8a8780", r, .0075); return p.im.resize((w, h), Image.LANCZOS)


@cell("frond")
def _(w, h):
    """야자잎: 가운데 줄기에서 비스듬히 난 가는 잎조각. 아래가 밑동. 밝은 색이라 놓는 색으로 물든다"""
    k = 4; W, H = w*k, h*k; im = Image.new("RGBA", (W, H), (96, 130, 66, 0)); d = ImageDraw.Draw(im); r = random.Random(2); n = 30
    for i in range(n):
        t = i/(n-1); y = H*(1-.05-.90*t); L_ = W*.49*(math.sin(math.pi*min(1, .22+.78*t*.92))**.6)*(1-.25*t)
        for s in (-1, 1):
            a = math.radians(28+34*t+r.uniform(-4, 4)); ex, ey = W/2+s*L_*math.cos(a*.55), y-L_*math.sin(a)*1.05; m = (W/2+s*L_*.5, y-L_*.55*math.sin(a)*.95); th = H*.0125*(1-.3*t); g = r.uniform(.80, 1.08); c = tuple(int(v*g) for v in (104, 142, 70))
            d.polygon([(W/2, y+th*.5), (m[0], m[1]+th), (ex, ey), (m[0], m[1]-th), (W/2, y-th*.5)], c+(255,)); d.line([(W/2, y), m, (ex, ey)], tuple(int(v*1.18) for v in c)+(255,), 2)
    d.line([(W/2, H), (W/2, H*.04)], (150, 160, 88, 255), int(W*.022)); return im.resize((w, h), Image.LANCZOS)


@cell("leaf")
def _(w, h):
    """고무나무 잎 한 장: 잎맥과 밝은 가운데 줄"""
    k = 4; W, H = w*k, h*k; im = Image.new("RGBA", (W, H), (58, 92, 52, 0)); d = ImageDraw.Draw(im); q = lambda t: (math.sin(math.pi*t**.82)**.72)*.485
    P_ = [(W*(.5-q(i/40)), H*(1-i/40)) for i in range(41)]+[(W*(.5+q(i/40)), H*(1-i/40)) for i in range(40, -1, -1)]; d.polygon(P_, (62, 98, 54, 255)); d.polygon([(W*.5, H)]+[(W*(.5+q(i/40)*.98), H*(1-i/40)) for i in range(41)], (72, 110, 60, 255))
    for i in range(3, 36, 3): t = i/40; [d.line([(W/2, H*(1-t)), (W*(.5+s*q(t+.08)*.93), H*(1-t-.09))], (92, 130, 74, 255), 3) for s in (-1, 1)]
    d.line([(W/2, H), (W/2, H*.03)], (150, 172, 106, 255), int(W*.028)); return im.resize((w, h), Image.LANCZOS)


@cell("bamboo")
def _(w, h):
    """대나무 잎 뭉치: 왼쪽 가운데에서 부채꼴로 퍼진 가는 잎"""
    k = 4; W, H = w*k, h*k; im = Image.new("RGBA", (W, H), (110, 146, 74, 0)); d = ImageDraw.Draw(im); r = random.Random(6); d.line([(0, H*.38), (W*.35, H*.34), (W*.78, H*.44)], (138, 150, 88, 255), 5)
    for i in range(17):  # 가늘고 긴 잎이 잔가지에서 비스듬히 늘어진다
        t = .04+.72*i/16; x0, y0 = W*t, H*(.38-.10*t+.22*max(0, t-.35)); a = math.radians((r.uniform(38, 66) if i % 3 else r.uniform(-48, -16))*(1-.35*t)); L_ = W*r.uniform(.24, .34); ex, ey = x0+L_*math.cos(a), y0+L_*math.sin(a); nx, ny = -math.sin(a), math.cos(a); th = H*r.uniform(.018, .026); m = (x0+L_*.36*math.cos(a), y0+L_*.36*math.sin(a)); g = r.uniform(.78, 1.12); c = tuple(min(255, int(v*g)) for v in (112, 150, 74))
        d.polygon([(x0, y0), (m[0]+nx*th, m[1]+ny*th), (ex, ey), (m[0]-nx*th, m[1]-ny*th)], c+(255,)); d.line([(x0, y0), (ex, ey)], tuple(min(255, int(v*1.2)) for v in c)+(255,), 2)
    return im.resize((w, h), Image.LANCZOS)


@cell("umb")
def _(w, h):
    """우산 비닐 안내: 우산 그림과 내려 꽂는 화살표"""
    p = Pen(w, h, "#2f6fa8"); p.d.pieslice((.10*p.w, .14*p.h, .56*p.w, .14*p.h+.46*p.w), 180, 360, "#ffffff"); p.line([(.33, .40), (.33, .80)], "#ffffff", .022); p.d.arc((.33*p.w, .70*p.h, .43*p.w, .90*p.h), 0, 180, "#ffffff", int(.022*p.w)); p.line([(.76, .20), (.76, .66)], "#ffffff", .05); p.poly([(.64, .60), (.88, .60), (.76, .84)], "#ffffff"); return p.im.resize((w, h), Image.LANCZOS)


def _sort(w, h, *a): p = Pen(w, h, "#ffffff"); sort_label(p, *a); return p.im.resize((w, h), Image.LANCZOS)
DRAW["s-gen"] = lambda w, h: _sort(w, h, "일반쓰레기", "General waste", "#5f6366", "gen")
DRAW["s-can"] = lambda w, h: _sort(w, h, "캔 / 병", "Cans, bottles", "#c9762f", "can")
DRAW["s-pla"] = lambda w, h: _sort(w, h, "플라스틱", "Plastic", "#3f78a8", "pla")
DRAW["s-pap"] = lambda w, h: _sort(w, h, "종이", "Paper", "#4f8a5c", "pap")


@cell("clock")
def _(w, h):
    p = Pen(w, h, "#f6f5f0")
    for i in range(60):
        a = math.radians(i*6); r0, r1 = (.405 if i % 5 else .37), .435; p.line([(.5+r0*math.sin(a), .5-r0*math.cos(a)), (.5+r1*math.sin(a), .5-r1*math.cos(a))], "#1c1d1f", .006 if i % 5 else .014)
    for i in range(12): a = math.radians((i+1)*30); p.text(.5+.295*math.sin(a), .5-.295*math.cos(a), str(i+1), .100, "#1c1d1f", "Medium")
    return p.im.resize((w, h), Image.LANCZOS)


@cell("hydrant")
def _(w, h): p = Pen(w, h, "#b3261e"); p.text(.5, .36, "소화전", .165, "#ffffff", "Black"); p.text(.5, .77, "FIRE HYDRANT", .078, "#ffffff", "Bold"); return p.im.resize((w, h), Image.LANCZOS)


@cell("ext")
def _(w, h):
    p = Pen(w, h, "#f3f0e6"); p.box(0, 0, 1, .20, "#b3261e"); p.text(.5, .095, "소화기", .15, "#ffffff", "Black"); p.text(.5, .27, "ABC DRY POWDER", .085, "#2b2d2f", "Bold")
    for i in range(3): p.box(.07+.30*i, .34, .33+.30*i, .60, ("#d9b52c", "#cfd6da", "#d9b52c")[i], .02, "#4a4d50", .008); p.disc(.20+.30*i, .42, .035, "#2b2d2f"); p.line([(.20+.30*i, .45), (.20+.30*i, .53)], "#2b2d2f", .03)
    p.lines(.08, .92, .66, 6, .045, "#5b6167", random.Random(3), .011); return p.im.resize((w, h), Image.LANCZOS)


@cell("aed")
def _(w, h):
    p = Pen(w, h, "#c23a30"); a = .37; p.disc(.115, .40, .060, "#ffffff"); p.disc(.205, .40, .060, "#ffffff"); p.poly([(.062, .50), (.258, .50), (.16, .84)], "#ffffff"); p.poly([(.17, .28), (.125, .56), (.158, .56), (.145, .74), (.20, .47), (.168, .47)], "#c23a30")
    p.text(.63, .34, "자동심장충격기", .098, "#ffffff", "Black", fit=.66); p.text(.63, .72, "AED", .15, "#ffffff", "Black"); return p.im.resize((w, h), Image.LANCZOS)


@cell("outlet")
def _(w, h): p = Pen(w, h, "#f1f1ee"); _plug(p, 2); return p.im.resize((w, h), Image.LANCZOS)


@cell("switch")
def _(w, h):
    p = Pen(w, h, "#f1f1ee"); p.box(.10, .07, .90, .93, "#e2e2de", .03)
    for i in range(3): p.box(.12, .085+i*.28, .88, .345+i*.28, "#f7f7f4", .025, "#c3c4c1", .010); p.box(.16, .305+i*.28, .84, .320+i*.28, "#dcdcd8"); p.disc(.80, .13+i*.28, .022, "#4fae72")
    return p.im.resize((w, h), Image.LANCZOS)


@cell("thermostat")
def _(w, h):
    p = Pen(w, h, "#f3f3f0"); p.box(.10, .09, .90, .50, "#1f2a30", .03); p.text(.50, .28, "24", .34, "#cfe6ee", "Medium"); p.lines(.62, .84, .42, 1, .05, "#8fb6c4", random.Random(1), .015, 0)
    for i in range(3): p.disc(.24+.26*i, .66, .075, "#dfe0dc"); p.disc(.24+.26*i, .66, .060, "#f7f7f4")
    p.box(.20, .80, .80, .88, "#dfe0dc", .03); p.disc(.50, .84, .018, "#4fae72"); return p.im.resize((w, h), Image.LANCZOS)


@cell("perf")
def _(w, h):
    """구멍 뚫린 철망(이어지는 무늬)"""
    k = 4; im = Image.new("RGB", (w*k, h*k), "#ecece8"); d = ImageDraw.Draw(im); n = 8; p = w*k/n
    for j in range(n):
        for i in range(-1, n+1): x, y = (i+(.5 if j % 2 else 0))*p+p/2, j*p+p/2; d.ellipse((x-p*.27, y-p*.27, x+p*.27, y+p*.27), "#5a5d5f")
    return im.resize((w, h), Image.LANCZOS)


@cell("wood")
def _(w, h):
    """세로 나뭇결(무늬목). 밝은 회색이라 놓을 때 준 색으로 물든다. 위아래가 이어지고 좌우는 뒤집어 잇는다"""
    import numpy as np
    r = np.random.default_rng(5); y, x = np.mgrid[0:h, 0:w].astype(float); ph = 2*np.pi*y/h
    q = x+3.2*np.sin(ph+.6)+1.4*np.sin(2*ph+x*.02)+2.2*np.sin(ph*1+x*.045); n = r.random(4*w); n1 = np.convolve(np.r_[n, n], np.ones(3)/3, "same"); n2 = np.convolve(np.r_[n[::-1], n], np.ones(13)/13, "same"); n3 = np.convolve(np.r_[n, n[::-1]], np.ones(41)/41, "same")
    at = lambda a, k: np.interp((q*k) % (4*w), np.arange(len(a)), a); g = .930+.16*(at(n1, 1.)-.5)+.34*(at(n2, 1.)-.5)+.42*(at(n3, .7)-.5)
    p = r.random((h//8, w)); p = np.repeat(p, 8, 0)[:h]; g -= .07*(p > .965)*(at(n1, 1.) < .5)  # 물관 자국
    g = np.clip(g, .55, 1); return Image.fromarray(np.uint8(np.dstack([g*255, np.clip(g*1.0-.004, 0, 1)*255, np.clip(g*.985-.012, 0, 1)*255])), "RGB")


def draw(fam, out=None):
    """그림판을 그려 kit/<묶음>-atlas.webp 로 쓴다. 칸 둘레는 가장자리 색을 번지게 해 먼 거리에서 이웃 칸이 섞이지 않게 한다"""
    if fam not in LAY: return None
    W, H = SIZE[fam]; A = Image.new("RGBA", (W, H), (128, 128, 128, 0)); pad = 6
    for k, (x, y, w, h) in LAY[fam].items():
        base = k.rstrip("0123456789"); im = (DRAW[k](w, h) if k in DRAW else DRAW[base](w, h, int(k[len(base):]))).convert("RGBA")
        if k in ("mesh", "perf"):  # 이어지는 무늬는 둘레도 무늬로
            big = Image.new("RGBA", (w*3, h*3)); [big.paste(im, (i*w, j*h)) for i in range(3) for j in range(3)]; A.paste(big.crop((w-pad, h-pad, 2*w+pad, 2*h+pad)), (x-pad, y-pad)); continue
        px = Image.new("RGBA", (w+2*pad, h+2*pad))
        px.paste(im.crop((0, 0, w, 1)).resize((w, pad)), (pad, 0)); px.paste(im.crop((0, h-1, w, h)).resize((w, pad)), (pad, pad+h)); px.paste(im.crop((0, 0, 1, h)).resize((pad, h)), (0, pad)); px.paste(im.crop((w-1, 0, w, h)).resize((pad, h)), (pad+w, pad))
        for cx, cy, sx, sy in ((0, 0, 0, 0), (pad+w, 0, w-1, 0), (0, pad+h, 0, h-1), (pad+w, pad+h, w-1, h-1)): px.paste(im.getpixel((sx, sy)), (cx, cy, cx+pad, cy+pad))
        px.paste(im, (pad, pad)); A.paste(px, (x-pad, y-pad))
    fn = os.path.join(out or os.environ.get("KIT_OUT", os.path.join(ROOT, "kit")), f"{fam}-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True); A.save(fn, quality=88, method=6, exact=True); print(fn, os.path.getsize(fn)//1024, "KB"); return fn


if __name__ == "__main__":
    for f in [a for a in sys.argv[1:] if a in CELLS] or CELLS: draw(f)

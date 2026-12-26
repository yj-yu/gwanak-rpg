"""실내 묶음의 그림판. 묶음마다 한 장(kit/<묶음>-atlas.webp). indoor.py 가 묶음을 만들기 직전에 draw(묶음) 을 부른다.

    /opt/blender/venv/bin/python tools/blender/kit/indoor_atlas.py [묶음 ...]

글자는 규정 표지(비상구, 소화전, 소화기)와 누름쇠 기호뿐이다. 책등은 글자 대신 줄과 색띠만 있는 지어낸 것이다. 상호, 로고, 실제 책 표지는 없다."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
from yard_atlas import layout, uvs, Pen, font, SS, ROOT

CELLS = {
    "indoor": {"mesh": (64, 64)},
    "indoor-desk": {"plug2": (96, 64), "kbd": (240, 84), "wood": (128, 256)},
    "indoor-store": {**{f"spine{i}": (SPW, 156) for i, SPW in enumerate([24, 20, 28, 18, 26, 22, 30, 20, 24, 18, 26, 22, 28, 20, 24, 30, 22, 26])}, "label": (28, 24), "row0": (240, 72), "row1": (240, 72), "row2": (240, 72), "row3": (240, 72), "wood": (128, 256), **{f"mag{i}": (56, 74) for i in range(6)}, "kiosk": (176, 160)},
    "indoor-door": {"wood": (128, 256)},
}
SIZE = {"indoor": (128, 128), "indoor-desk": (512, 288), "indoor-store": (512, 736), "indoor-door": (512, 288)}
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
        if k == "mesh":  # 이어지는 무늬는 둘레도 무늬로
            big = Image.new("RGBA", (w*3, h*3)); [big.paste(im, (i*w, j*h)) for i in range(3) for j in range(3)]; A.paste(big.crop((w-pad, h-pad, 2*w+pad, 2*h+pad)), (x-pad, y-pad)); continue
        px = Image.new("RGBA", (w+2*pad, h+2*pad))
        px.paste(im.crop((0, 0, w, 1)).resize((w, pad)), (pad, 0)); px.paste(im.crop((0, h-1, w, h)).resize((w, pad)), (pad, pad+h)); px.paste(im.crop((0, 0, 1, h)).resize((pad, h)), (0, pad)); px.paste(im.crop((w-1, 0, w, h)).resize((pad, h)), (pad+w, pad))
        for cx, cy, sx, sy in ((0, 0, 0, 0), (pad+w, 0, w-1, 0), (0, pad+h, 0, h-1), (pad+w, pad+h, w-1, h-1)): px.paste(im.getpixel((sx, sy)), (cx, cy, cx+pad, cy+pad))
        px.paste(im, (pad, pad)); A.paste(px, (x-pad, y-pad))
    fn = os.path.join(out or os.environ.get("KIT_OUT", os.path.join(ROOT, "kit")), f"{fam}-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True); A.save(fn, quality=88, method=6, exact=True); print(fn, os.path.getsize(fn)//1024, "KB"); return fn


if __name__ == "__main__":
    for f in [a for a in sys.argv[1:] if a in CELLS] or CELLS: draw(f)

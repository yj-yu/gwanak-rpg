"""마당 묶음의 그림판을 그린다(yard.py 가 자리표를 가져다 쓴다).

    /opt/blender/venv/bin/python tools/blender/kit/yard_atlas.py      # kit/yard-atlas.webp, yard-booth-atlas.webp, yard-green-atlas.webp

글은 모두 지어낸 것이고 실제 단체, 상호, 사람 이름이 없다. 안내도는 campus.json(OSM, ODbL)의 길과 건물 윤곽으로 그린다.
잎은 저장소의 tex/dress-leaf.webp(ambientCG LeafSet009, CC0 를 가공한 것)에서 잘라 쓰고 꽃은 코드로 그린다."""
import json, math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
SS = 3  # 그린 뒤 줄인다
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc"


def layout(items, W, H, pad=4):
    """선반 채우기. items {이름:(w,h)} -> {이름:(x,y,w,h)}"""
    out, x, y, row = {}, pad, pad, 0
    for k, (w, h) in sorted(items.items(), key=lambda q: (-q[1][1], -q[1][0], q[0])):
        if x+w+pad > W: x, y, row = pad, y+row+pad*2, 0
        assert y+h+pad <= H, f"그림판이 모자란다: {k} {y+h} > {H}"
        out[k] = (x, y, w, h); x += w+pad*2; row = max(row, h)
    return out


def uvs(lay, W, H, inset=.75):
    return {k: ((x+inset)/W, 1-(y+h-inset)/H, (x+w-inset)/W, 1-(y+inset)/H) for k, (x, y, w, h) in lay.items()}


A4 = [f"p{i}" for i in range(16)]
YARD = {**{k: (124, 175) for k in A4}, **{f"big{i}": (142, 196) for i in range(4)}, "map": (420, 268), "sort-gen": (120, 60), "sort-can": (120, 60), "sort-pla": (120, 60),
        "sort-pap": (120, 60), "menu0": (120, 190), "menu1": (120, 190), "food": (96, 72), "sign": (240, 126)}
BOOTH = {"vend-a": (236, 250), "vend-b": (236, 250), "coffee": (210, 236), "pay": (110, 160), "locker": (110, 150), "atm": (150, 180), "route": (210, 236), "return": (150, 60), "smoke": (190, 50), "post": (90, 60),
         "keys": (64, 64), "guard": (150, 50), "screen": (110, 80), "plug": (64, 64)}
GREEN = {"box": (120, 120), "broad": (120, 120), "bloom": (120, 120), "mum": (120, 120), "blade": (120, 120), "top": (120, 120), "tick": (56, 56), "valve": (56, 56)}
SIZE = {"yard": (1024, 1024), "yard-booth": (1024, 512), "yard-green": (512, 256)}
LAY = {"yard": layout(YARD, 1024, 1024), "yard-booth": layout(BOOTH, 1024, 512), "yard-green": layout(GREEN, 512, 256)}
UV = {f: uvs(LAY[f], *SIZE[f]) for f in LAY}


def font(size, weight="Bold"): return ImageFont.truetype(FONT % weight, max(6, int(size)), index=1)  # KR


class Pen:
    """한 칸을 SS 배로 그리는 붓. 좌표는 0~1 (가로 폭 기준 w, 세로 h)"""
    def __init__(s, w, h, bg): s.w, s.h = w*SS, h*SS; s.im = Image.new("RGBA", (s.w, s.h), bg); s.d = ImageDraw.Draw(s.im)
    def box(s, x0, y0, x1, y1, c, r=0, line=None, lw=0): s.d.rounded_rectangle((x0*s.w, y0*s.h, x1*s.w, y1*s.h), r*s.w, c, line, int(lw*s.w))
    def disc(s, x, y, r, c): s.d.ellipse((x*s.w-r*s.w, y*s.h-r*s.w, x*s.w+r*s.w, y*s.h+r*s.w), c)
    def line(s, pts, c, w=.01): s.d.line([(x*s.w, y*s.h) for x, y in pts], c, max(1, int(w*s.w)), joint="curve")
    def poly(s, pts, c): s.d.polygon([(x*s.w, y*s.h) for x, y in pts], c)
    def text(s, x, y, t, size, c, weight="Bold", anchor="mm", fit=.92):
        f = font(size*s.w, weight)
        while f.getlength(t) > fit*s.w and f.size > 6: f = font(f.size-1, weight)
        s.d.text((x*s.w, y*s.h), t, c, f, anchor)
    def lines(s, x0, x1, y0, n, gap, c, rng, w=.010, jag=.25):
        """글자 대신 줄"""
        for i in range(n): s.d.rounded_rectangle((x0*s.w, (y0+i*gap)*s.h, (x1-(x1-x0)*(rng.random()*jag if i < n-1 else .45))*s.w, (y0+i*gap)*s.h+w*s.w*1.6), w*s.w*.6, c)


TITLES = [("스터디 모집", "Study group"), ("분실물 찾아요", "Lost and found"), ("중고 책 나눔", "Free used books"), ("졸업 작품전", "Graduation show"), ("합주 단원 모집", "Players wanted"), ("밤 산책 모임", "Night walk"),
          ("공개 강연", "Open lecture"), ("사진 전시", "Photo exhibit"), ("달리기 번개", "Run together"), ("보드게임 모임", "Board games"), ("텃밭 가꾸기", "Garden club"), ("영화 상영회", "Film night")]


def paper(p, i):
    r = random.Random(i*77+5); ink = "#23272b"
    pal = [("#2b5c93", "#f2ead8"), ("#b5402f", "#f7efe2"), ("#e0a42c", "#26333d"), ("#2f6f57", "#f4efe0"), ("#5a4a86", "#efe9f4"), ("#d8d3c6", "#2b2f33"), ("#1f2f45", "#e9c46a"), ("#c96f4a", "#fff6ea")][(i*5+2) % 8]
    if i >= len(TITLES):  # 글자 없는 색면 포스터
        a, c = pal; k = i-len(TITLES); p.box(0, 0, 1, 1, a)
        if k == 0: [p.disc(.5, .42, .40-.09*q, (c, a)[q % 2]) for q in range(4)]
        elif k == 1: [p.poly([(q*.2-.1, 1), (q*.2+.12, 1), (q*.2+.62, 0), (q*.2+.40, 0)], (c, "#e6a23c", "#4d7ea8")[q % 3]) for q in range(-2, 6)]
        elif k == 2: p.box(.12, .10, .88, .52, c); p.disc(.36, .36, .13, "#d8603a"); p.poly([(.12, .52), (.42, .26), (.62, .42), (.74, .32), (.88, .52)], "#34495e")
        else: [p.box(.10+.27*(q % 3), .10+.15*(q//3), .33+.27*(q % 3), .22+.15*(q//3), (c, "#7fb3a6", "#d9793d", "#e7c65a")[(q*3+q//3) % 4]) for q in range(12)]
        p.lines(.12, .80, .76, 4, .05, c, r, .014); return
    t, e = TITLES[i]; kind = i % 4
    if kind == 0:  # 위 띠와 본문
        p.box(0, 0, 1, .34, pal[0]); p.text(.5, .15, t, .15, pal[1], "Black"); p.text(.5, .275, e, .070, pal[1], "Medium"); p.lines(.10, .90, .42, 6, .058, "#5b6167", r); p.box(.10, .82, .90, .92, pal[0], .02)
    elif kind == 1:  # 큰 글씨 안내
        a, b_ = t.rsplit(" ", 1); p.text(.5, .16, a, .20, ink, "Black"); p.text(.5, .32, b_, .20, pal[0], "Black"); p.text(.5, .43, e, .070, "#5b6167", "Medium"); p.lines(.12, .88, .52, 5, .056, "#6a7076", r)
        for k in range(8): p.line([(k/8, .86), (k/8, 1)], "#9aa0a5", .006); p.lines(k/8+.045, k/8+.075, .88, 2, .05, "#777d82", r, .012, 0)  # 떼어 가는 연락처
    elif kind == 2:  # 그림과 글
        p.box(0, 0, 1, 1, pal[0]); p.disc(.68, .30, .24, pal[1]); p.poly([(0, .60), (.30, .30), (.55, .52), (.75, .40), (1, .60)], "#1d2a33"); p.text(.5, .70, t, .145, pal[1], "Black"); p.text(.5, .80, e, .070, pal[1], "Medium"); p.lines(.20, .80, .87, 2, .045, pal[1], r)
    else:  # 테두리와 사진 자리
        p.box(.05, .035, .95, .965, None, 0, pal[0], .016); p.box(.12, .09, .88, .46, pal[0]); p.box(.18, .16, .48, .40, pal[1]); p.box(.54, .16, .82, .26, pal[1]); p.box(.54, .30, .82, .40, pal[1])
        p.text(.5, .55, t, .135, ink, "Black"); p.text(.5, .635, e, .066, "#5b6167", "Medium"); p.lines(.14, .86, .70, 4, .055, "#6a7076", r)


def bigsheet(p, i):
    """손으로 쓴 큰 종이: 글자 모양이 아닌 붓 자국 줄"""
    r = random.Random(900+i); ink = ("#1e2226", "#1e2226", "#2a4a86", "#1e2226")[i]
    for row in range(17):
        y = .10+row*.050; x = .08+(.05 if row in (3, 9) else 0); big = row == 0
        while x < (.92 if row not in (2, 8, 16) else .55):
            w = r.uniform(.022, .038)*(2.0 if big else 1)
            for _ in range(r.randint(2, 4)):
                a = (x+r.uniform(0, w), y+r.uniform(-.013, .013)*(1.8 if big else 1)); p.line([a, (a[0]+r.uniform(-.018, .022)*(1.6 if big else 1), a[1]+r.uniform(-.010, .014)*(1.6 if big else 1))], ink if not (row in (5, 11) and i % 2) else "#a8322a", .0075 if not big else .014)
            x += w+(.012 if r.random() < .8 else .035)


def campus(p):
    D = json.load(open(os.path.join(ROOT, "campus.json"))); p.box(0, 0, 1, 1, "#eef0e8"); p.box(0, 0, 1, .115, "#1d4f8c"); p.text(.02, .058, "관악캠퍼스 안내도", .042, "#ffffff", "Bold", "lm"); p.text(.98, .058, "Gwanak Campus Map", .030, "#dfe8f2", "Medium", "rm")
    # 북쪽이 위. 캠퍼스가 세로로 길어 옆으로 눕혀 담는다(동쪽이 아래)
    x0, z0, x1, z1 = -420, -780, 860, 1700; s = min(.96*p.w/(z1-z0), .84*p.h/(x1-x0))
    q = lambda c: ((c[1]-z0)*s/p.w+.02, .135+(x1-c[0])*s/p.h) if False else ((c[1]-z0)*s/p.w+(1-(z1-z0)*s/p.w)/2, .135+(x1-c[0])*s/p.h)
    ok = lambda P_: all(x0 < a[0] < x1 and z0 < a[1] < z1 for a in P_)
    for a in D["a"]:
        if a["t"] in ("grass", "park", "wood", "forest", "meadow", "garden", "scrub") and len(a["p"]) > 2 and ok(a["p"]): p.poly([q(c) for c in a["p"]], "#c7dbb4")
        elif a["t"] == "water" and ok(a["p"]): p.poly([q(c) for c in a["p"]], "#8fbfd8")
        elif a["t"] in ("pitch", "stadium", "track") and len(a["p"]) > 2 and ok(a["p"]): p.poly([q(c) for c in a["p"]], "#d9b48c")
    for r in D["r"]:
        if r["t"] in ("service", "tertiary", "secondary", "primary", "residential", "unclassified"):
            g = [c for c in r["p"] if x0 < c[0] < x1 and z0 < c[1] < z1]
            if len(g) > 1: p.line([q(c) for c in g], "#ffffff", .0075 if r["t"] in ("secondary", "primary", "tertiary") else .0045)
    for b in D["b"]:
        if ok(b["p"]) and b.get("in", True): p.poly([q(c) for c in b["p"]], "#5c7f9e" if b.get("k") != "dorm" else "#a9745a")
    for i, (z, x) in enumerate([(303, 93), (302, -40), (-484, -230), (1356, 119), (402, 394)]): u, v = q((x, z)); p.disc(u, v, .015, "#c8452e"); p.text(u, v-.004, str(i+1), .020, "#ffffff")
    p.box(.015, .93, .985, .985, "#ffffff"); [p.disc(.04+i*.19, .957, .011, "#c8452e") or p.lines(.06+i*.19, .17+i*.19, .947, 1, .05, "#6a7076", random.Random(i), .010, 0) for i in range(5)]


def sort_label(p, ko, en, c, icon):
    p.box(0, 0, 1, 1, c); p.box(.03, .06, .97, .94, None, .03, "#ffffff", .012); p.text(.60, .38, ko, .150, "#ffffff", "Black", fit=.60); p.text(.60, .70, en, .078, "#ffffff", "Medium", fit=.60); w = "#ffffff"
    if icon == "can": p.box(.10, .24, .19, .78, w, .02); p.box(.115, .18, .175, .24, w); p.box(.225, .40, .285, .78, w, .02); p.box(.24, .20, .27, .42, w)
    elif icon == "pla": p.box(.12, .34, .27, .80, w, .03); p.box(.165, .18, .225, .34, w); p.line([(.12, .52), (.27, .52)], c, .012)
    elif icon == "pap": p.box(.11, .20, .24, .74, w); p.box(.15, .28, .28, .82, w, 0, c, .010); p.lines(.17, .265, .40, 3, .12, c, random.Random(1), .010, 0)
    else: p.box(.13, .34, .27, .82, w, .02); p.box(.11, .24, .29, .30, w); p.box(.17, .17, .23, .24, w)


def menu(p, i):
    bg = ("#26302c", "#2b2a28")[i]; r = random.Random(40+i); p.box(0, 0, 1, 1, bg); p.text(.5, .13, ("오늘의 음료", "점심 메뉴")[i], .15, "#f1ead8", "Black"); p.text(.5, .215, ("Drinks", "Lunch")[i], .080, "#d9b56a", "Medium"); p.line([(.12, .27), (.88, .27)], "#c9bfa8", .010)
    for k in range(5): p.lines(.12, .58, .345+k*.105, 1, .1, "#d8d3c4", r, .017, .35); p.lines(.72, .88, .345+k*.105, 1, .1, "#d9b56a", r, .017, 0)
    p.d.arc((.36*p.w, .88*p.h, .64*p.w, 1.02*p.h), 180, 360, "#c9bfa8", int(.014*p.w))


# ── 부스 ─────────────────────────
CANS = ["#b03028", "#e8e6de", "#2b5fa6", "#dba62c", "#3a7d4a", "#7a4a2c", "#cfd2d4", "#26282b", "#d9743a", "#6a4f98"]
VEND = {"rows": 4, "cols": 8}


def can_at(k, r, c): return CANS[(c*3+r*7+(c//2)*k*2+k*4) % len(CANS)], (r+k) % 2 == 0  # 색, 병인지


def vend(p, k):
    """자판기 진열창. 가까운 단계의 입체 캔과 자리와 색이 같다"""
    p.box(0, 0, 1, 1, "#dfe6ea" if k == 0 else "#20262b")
    R, C = VEND["rows"], VEND["cols"]
    for r in range(R):
        y1 = (r+.80)/R; p.box(0, (r+.80)/R, 1, (r+.86)/R, "#aeb6ba"); p.box(0, (r+.86)/R, 1, (r+1)/R, "#f0f2f2" if k == 0 else "#2f373d")
        for c in range(C):
            col, bottle = can_at(k, r, c); x = (c+.5)/C; w = .036 if not bottle else .031; h = (.46 if not bottle else .66)/R
            p.box(x-w, y1-h, x+w, y1, col, .008)
            if bottle: p.box(x-.013, y1-h-.05/R*1.2, x+.013, y1-h+.02, "#e9ecec" if c % 2 else "#2b2e31", .004)
            else: p.box(x-w*.86, y1-h-.004, x+w*.86, y1-h+.012, "#c5cacc")
            p.box(x-w*.8, y1-h*.58, x+w*.8, y1-h*.30, "#f4f3ee" if col != "#e8e6de" else "#b03028"); p.box(x-w*.72, y1-h+.012, x-w*.45, y1-.006, "#ffffff")
            p.box(x-.030, (r+.885)/R, x+.030, (r+.925)/R, "#ffffff"); p.box(x-.020, (r+.94)/R, x+.020, (r+.985)/R, "#cc3a2e" if (r*5+c*3+k) % 7 == 0 else "#3f7fd0", .008)


def coffee(p):
    p.box(0, 0, 1, 1, "#4a3226"); p.poly([(0, .62), (.35, .50), (.70, .58), (1, .46), (1, 1), (0, 1)], "#2e1e17"); p.disc(.50, .36, .27, "#e9dcc4"); p.disc(.50, .355, .215, "#6b4128"); p.disc(.47, .345, .12, "#b98a5e"); p.disc(.46, .34, .07, "#d9b98f"); p.box(.765, .30, .90, .44, None, .05, "#e9dcc4", .035)
    p.text(.5, .68, "커피", .16, "#f3e6cf", "Black"); p.text(.5, .785, "Coffee", .080, "#e0c08e", "Medium")
    for c in range(4):
        for r in range(2): x, y = .16+c*.227, .865+r*.075; p.box(x-.095, y-.026, x+.095, y+.026, "#efe6d6", .012); p.box(x+.045, y-.016, x+.080, y+.016, "#cc3a2e" if (c+r) % 3 else "#3f9a5a", .006); p.lines(x-.075, x+.020, y-.008, 1, .05, "#6b5b4d", random.Random(c), .010, 0)


def pay(p):
    p.box(0, 0, 1, 1, "#24282c"); p.box(.08, .05, .92, .42, "#123a63", .02); p.text(.5, .15, "주차 정산", .125, "#ffffff", "Bold"); p.text(.5, .245, "Parking", .080, "#a9c8e6", "Medium"); p.box(.16, .30, .84, .385, "#2f9e6a", .02)
    p.box(.12, .48, .56, .53, "#0b0d0f"); p.box(.12, .565, .56, .60, "#0b0d0f"); p.disc(.76, .53, .085, "#c23a2c"); p.disc(.76, .53, .060, "#e2604d")
    for r in range(4):
        for c in range(3): x, y = .20+c*.16, .67+r*.075; p.box(x-.062, y-.026, x+.062, y+.026, "#cfd3d5", .012)
    p.box(.66, .64, .90, .90, "#3a4046", .02); [p.disc(.78, .70+k*.06, .012, "#0b0d0f") for k in range(4)]


def locker(p):
    p.box(0, 0, 1, 1, "#e8ebed"); p.box(.08, .05, .92, .60, "#10283f", .02); p.text(.5, .16, "무인 택배함", .120, "#ffffff", "Bold"); p.text(.5, .255, "Parcel Locker", .078, "#a9c8e6", "Medium"); p.box(.16, .33, .47, .52, "#2d7fc4", .02); p.box(.53, .33, .84, .52, "#3aa06a", .02); p.text(.315, .425, "찾기", .085, "#ffffff"); p.text(.685, .425, "보내기", .085, "#ffffff")
    p.box(.12, .68, .52, .75, "#23282c", .01); p.box(.62, .66, .88, .84, "#23282c", .02); p.box(.66, .69, .84, .74, "#58c08a", .01)
    for c in range(3): p.disc(.18+c*.13, .84, .030, "#9aa3a8")


def atm(p):
    p.box(0, 0, 1, 1, "#d7dbde"); p.box(.06, .03, .94, .13, "#2c6a78", .01); p.text(.5, .08, "현금 인출기", .075, "#ffffff", "Bold"); p.box(.16, .18, .72, .48, "#0f2536", .015); p.box(.20, .21, .68, .27, "#2f77b0"); [p.box(.20+.25*(k % 2), .30+.08*(k//2), .42+.25*(k % 2), .36+.08*(k//2), "#3f8fc9", .008) for k in range(4)]
    p.box(.78, .20, .90, .24, "#1b1e21"); p.box(.78, .28, .90, .30, "#1b1e21"); p.box(.78, .36, .90, .40, "#3aa06a", .01); p.box(.12, .54, .88, .72, "#b7bdc1", .02)
    for r in range(4):
        for c in range(3): p.box(.30+c*.09, .555+r*.038, .37+c*.09, .583+r*.038, "#f2f3f3", .006)
    p.box(.62, .57, .82, .69, "#8d9499", .01); p.box(.20, .79, .80, .87, "#1b1e21", .02); p.text(.5, .94, "Cash Machine", .050, "#4c5559", "Medium")


def route(p):
    p.box(0, 0, 1, 1, "#f4f5f1"); p.box(0, 0, 1, .13, "#1d4f8c"); p.text(.05, .065, "셔틀 노선", .078, "#ffffff", "Bold", "lm"); p.text(.95, .065, "Shuttle", .055, "#cfe0f0", "Medium", "rm")
    for i, (c, n) in enumerate([("#2a6db0", 9), ("#3c8a57", 8), ("#c98a1b", 9), ("#b23b34", 7)]):
        y = .24+i*.155; p.line([(.12, y), (.92, y)], c, .016); p.box(.03, y-.030, .10, y+.030, c, .010); p.text(.065, y, str(i+1), .046, "#ffffff")
        for k in range(n): x = .15+k*(.76/(n-1)); p.disc(x, y, .017, "#ffffff"); p.disc(x, y, .010, c); p.lines(x-.028, x+.028, y+.035, 2, .022, "#7a8085", random.Random(i*9+k), .008, .4)
    p.box(.03, .86, .97, .97, "#e3e7e5"); [p.lines(.05+c*.24, .24+c*.24, .885+r*.030, 1, .03, "#6a7076", random.Random(c*3+r), .010, .5) for c in range(4) for r in range(3)]


def plate(p, ko, en, bg="#1d4f8c", fg="#ffffff", size=.13): p.box(0, 0, 1, 1, bg); p.text(.5, .40, ko, size, fg, "Bold"); p.text(.5, .77, en, size*.50, fg, "Medium")


def keys(p): p.box(0, 0, 1, 1, "#2a2f33"); p.box(.10, .08, .90, .32, "#5fa57e", .02); [p.box(.12+c*.27, .42+r*.18, .34+c*.27, .55+r*.18, "#c9ced1", .02) for c in range(3) for r in range(3)]


def plug(p):
    p.box(0, 0, 1, 1, "#e7e9e8")
    for x in (.27, .73): p.disc(x, .5, .20, "#cfd3d3"); p.disc(x, .5, .165, "#f5f6f5"); p.disc(x-.07, .5, .025, "#26292b"); p.disc(x+.07, .5, .025, "#26292b")


# ── 식물 ─────────────────────────
def green_cells(sheet, lay):
    leaf = Image.open(os.path.join(ROOT, "tex/dress-leaf.webp")).convert("RGBA")
    def put(k, im): x, y, w, h = lay[k]; sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y))
    def crop(cx, cy, box=None): c = leaf.crop((cx*256, cy*256, cx*256+256, cy*256+256)); return c.crop(box) if box else c
    put("box", crop(0, 0, (14, 28, 234, 216))); put("broad", crop(3, 0, (12, 22, 250, 222))); put("top", crop(0, 1))
    # 맥문동과 그라스: 밑에서 퍼지는 가는 잎
    S = 512; r = random.Random(7); im = Image.new("RGBA", (S, S), (70, 100, 48, 0)); d = ImageDraw.Draw(im)
    for i in range(64):
        a = math.radians(r.uniform(-52, 52)); L = r.uniform(.62, .98)*S; x0 = S/2+r.uniform(-34, 34); g = r.uniform(.75, 1.15); c = (int(74*g), int(112*g), int(52*g), 255); pts = []; w = r.uniform(4.5, 8)
        for k in range(15): t = k/14; b = a*(.35+.95*t); pts.append((x0+math.sin(b)*L*t*.62, S-math.cos(b)*L*t*(1-.12*t*abs(a)), w*(1-t)**.7))
        d.polygon([(x-q, y) for x, y, q in pts]+[(x+q, y) for x, y, q in pts[::-1]], c)
    put("blade", im)
    # 꽃: 흰 바탕이라 놓을 때 색을 곱한다
    for name, n, petals, rad in (("bloom", 26, 6, 30), ("mum", 34, 16, 27)):
        im = Image.new("RGBA", (S, S), (235, 232, 226, 0)); d = ImageDraw.Draw(im); r = random.Random(len(name)*13)
        for i in range(n):
            q = r.uniform(0, 1)**.55*.40*S; t = r.uniform(0, 6.283); cx, cy = S/2+math.cos(t)*q*1.08, S/2+math.sin(t)*q*.92; R = rad*r.uniform(.8, 1.2); a0 = r.uniform(0, 6.28); g = int(255*r.uniform(.84, 1))
            for layer in ((1.,) if petals < 10 else (1., .66)):
                for k in range(petals):
                    a = a0+k*6.283/petals+layer; ux, uy = math.cos(a), math.sin(a); w = R*(.50 if petals < 10 else .20); L = R*layer; s = int(g*(.80+.20*layer))
                    d.ellipse((cx+ux*L*.55-w*.8, cy+uy*L*.55-w*.8, cx+ux*L*.55+w*.8, cy+uy*L*.55+w*.8), (s, s, s, 255)) if petals < 10 else d.polygon([(cx+uy*w*.6, cy-ux*w*.6), (cx+ux*L*.7+uy*w, cy+uy*L*.7-ux*w), (cx+ux*L, cy+uy*L), (cx+ux*L*.7-uy*w, cy+uy*L*.7+ux*w), (cx-uy*w*.6, cy+ux*w*.6)], (s, s, s, 255))
            d.ellipse((cx-R*.24, cy-R*.24, cx+R*.24, cy+R*.24), (214, 176, 70, 255) if petals < 10 else (226, 214, 176, 255))
        put(name, im)


def bleed(im, n=6):
    """비치는 곳의 색을 둘레 색으로 채운다(멀리서 검은 테가 생기지 않게)"""
    a = im.getchannel("A"); rgb = im.convert("RGB"); m = a.point(lambda v: 255 if v > 8 else 0); base = rgb.copy()
    for _ in range(n):
        bl = Image.composite(base, Image.new("RGB", im.size), m).filter(ImageFilter.BoxBlur(3)); w = m.filter(ImageFilter.BoxBlur(3)); px = Image.merge("RGB", [ImageChops.divide(c, w) if hasattr(ImageChops, "divide") else c for c in bl.split()]) if False else bl
        import numpy as np
        B = np.asarray(bl, float); W = np.asarray(w, float)[..., None]; fill = np.where(W > 0, B*255/np.maximum(W, 1), np.asarray(base, float)); keep = np.asarray(m)[..., None] > 0
        base = Image.fromarray(np.where(keep, np.asarray(base, float), np.clip(fill, 0, 255)).astype("uint8")); m = w.point(lambda v: 255 if v > 0 else 0)
    base.putalpha(a); return base


def draw():
    def sheet(f): return Image.new("RGBA", SIZE[f], "#b9b6ae" if f != "yard-green" else (74, 104, 52, 0))
    def cell(S, f, k, bg, fn, *a):
        x, y, w, h = LAY[f][k]; p = Pen(w, h, bg); fn(p, *a); im = p.im.resize((w, h), Image.LANCZOS); S.paste(im.resize((w+4, h+4)), (x-2, y-2)); S.paste(im, (x, y))
    Y = sheet("yard"); f = "yard"
    for i, k in enumerate(A4): cell(Y, f, k, ("#f3f1ea", "#f6efdc", "#eef2f4", "#f4ece6")[i % 4], paper, i)
    for i in range(4): cell(Y, f, f"big{i}", ("#f2efe6", "#efe9d8", "#f1f1ec", "#eee3cf")[i], bigsheet, i)
    cell(Y, f, "map", "#eef0e8", campus)
    for k, ko, en, c in (("gen", "일반쓰레기", "General", "#596166"), ("can", "캔, 병", "Cans, Glass", "#b9801c"), ("pla", "플라스틱", "Plastic", "#2b66a2"), ("pap", "종이", "Paper", "#3a7f4f")): cell(Y, f, "sort-"+k, c, sort_label, ko, en, c, k)
    for i in range(2): cell(Y, f, f"menu{i}", "#26302c", menu, i)
    cell(Y, f, "food", "#3a7f4f", plate, "음식물", "Food Waste", "#3a7f4f", "#ffffff", .24)
    cell(Y, f, "sign", "#1d5290", lambda p: (p.box(0, 0, 1, .30, "#2f6cb0"), p.lines(.08, .46, .42, 5, .11, "#cfdcea", random.Random(3), .012, .4), p.lines(.54, .92, .42, 5, .11, "#cfdcea", random.Random(4), .012, .4), p.lines(.20, .80, .10, 1, .1, "#ffffff", random.Random(5), .030, 0)))
    B = sheet("yard-booth"); f = "yard-booth"
    cell(B, f, "vend-a", "#fff", vend, 0); cell(B, f, "vend-b", "#fff", vend, 1); cell(B, f, "coffee", "#4a3226", coffee); cell(B, f, "pay", "#24282c", pay); cell(B, f, "locker", "#e8ebed", locker); cell(B, f, "atm", "#d7dbde", atm); cell(B, f, "route", "#f4f5f1", route)
    cell(B, f, "return", "#1d4f8c", plate, "도서 반납함", "Book Return"); cell(B, f, "smoke", "#1d4f8c", plate, "흡연 부스", "Smoking Booth"); cell(B, f, "post", "#b3261e", plate, "우편", "Post", "#b3261e", "#ffffff", .30); cell(B, f, "guard", "#1d4f8c", plate, "안내", "Information", "#1d4f8c", "#ffffff", .15)
    cell(B, f, "keys", "#2a2f33", keys); cell(B, f, "plug", "#e7e9e8", plug); cell(B, f, "screen", "#0f2536", lambda p: (p.box(0, 0, 1, 1, "#0f2a40"), p.box(.08, .10, .92, .34, "#2f77b0", .02), [p.box(.08+.29*k, .44, .34+.29*k, .84, ("#3aa06a", "#3f8fc9", "#c98a1b")[k], .02) for k in range(3)]))
    G = sheet("yard-green"); green_cells(G, LAY["yard-green"]); f = "yard-green"
    x, y, w, h = LAY[f]["tick"]; p = Pen(w, h, "#d9dbd6"); [p.line([(.1, .12+k*.095), (.45 if k % 4 else .75, .12+k*.095)], "#22282c", .03) for k in range(9)]; G.paste(p.im.resize((w, h), Image.LANCZOS), (x, y))
    x, y, w, h = LAY[f]["valve"]; p = Pen(w, h, "#3f6d4b"); p.box(.06, .06, .94, .94, None, .06, "#2f5439", .05); [p.line([(.18, .24+k*.13), (.82, .24+k*.13)], "#345c3f", .035) for k in range(5)]; G.paste(p.im.resize((w, h), Image.LANCZOS), (x, y))
    out = os.environ.get("KIT_ATLAS_OUT", os.path.join(ROOT, "kit"))
    for n, im, q in (("yard", Y.convert("RGB"), 78), ("yard-booth", B.convert("RGB"), 80), ("yard-green", bleed(G), 82)):
        fn = os.path.join(out, n+"-atlas.webp"); im.save(fn, "WEBP", quality=q, method=6, **({"exact": True} if im.mode == "RGBA" else {})); print(fn, im.size, os.path.getsize(fn)//1024, "KB")


if __name__ == "__main__": draw()

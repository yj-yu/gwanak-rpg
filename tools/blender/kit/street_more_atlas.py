"""거리 보충 묶음(street-more, street-stop)의 글자와 그림(kit/<묶음>-atlas.webp). street_more.py 가 부른다. 그리는 도구는 street_atlas.py 의 Pen 을 같이 쓴다.
실물(2026년 로드뷰)의 틀과 색만 따르고 내용은 지어냈다: 안내 기둥에는 정문과 동 번호, 화살표만 있고 학교 휘장, 상호, 실제 현수막과 포스터 글은 없다.
현수막과 포스터의 잔글씨는 읽을 수 없는 줄이다.
"""
import math, os, random
from PIL import Image
from street_atlas import Pen, SS, WHT, BLK, RED, busicon, font, lines, place

CELLS, UV, P = [], {}, 4
NAVY, SNU = "#363c50", "#1c4c9a"


def cell(name, w, h):
    def deco(fn): CELLS.append((name, w, h, fn)); return fn
    return deco


def guide(p, bg, shade):
    """안내 기둥: 정문과 동 번호 일곱 줄, 아래에 작은 지도"""
    p.fill(bg); p.rect(14, 16, 30, 3, shade); p.rect(14, 22, 20, 3, shade)
    for i, (t, c, a) in enumerate((("정문", "#35a7c4", 180), ("60", "#a184c0", 0), ("62", "#a184c0", 0), ("63", "#a184c0", 0), ("73", "#a184c0", 0), ("200", "#d8579a", 90), ("500", "#d8579a", 90))):
        y = 58+i*36; p.disc(20, y, 8.5, c); q = math.radians(a); dx, dy = math.cos(q), math.sin(q); p.line([(20-dx*4.2, y-dy*4.2), (20+dx*3.6, y+dy*3.6)], 2, WHT); p.poly([(20+dx*6, y+dy*6), (20-dy*3.6+dx*1.5, y+dx*3.6+dy*1.5), (20+dy*3.6+dx*1.5, y-dx*3.6+dy*1.5)], WHT)
        p.text(t, 35, y-1, 25 if i else 21, WHT, "Bold", None, "lm"); x = 35+p.d.textlength(t, font=font(25 if i else 21, "Bold"))/SS+7; p.rect(x, y-7, 24+(i*13) % 17, 6, "#aeb6c6", 1); p.rect(35, y+12.5, 46+(i*17) % 29, 2.4, "#7f899f")
    p.rect(8, 322, 112, 92, "#eef0ec", 2); rg = random.Random(4)
    for _ in range(9): x, y = rg.uniform(14, 100), rg.uniform(330, 396); p.rect(x, y, rg.uniform(7, 16), rg.uniform(5, 11), rg.choice(("#7fb58a", "#d9a65a", "#8fb4d6", "#c98aa8")), 1.5)
    p.line([(12, 400), (34, 372), (60, 366), (84, 344), (116, 336)], 2.4, "#9aa3ab"); p.line([(60, 366), (70, 400)], 2, "#9aa3ab"); p.disc(58, 367, 3.4, RED)


@cell("guide", 128, 424)
def _(p): guide(p, NAVY, "#8f96a8")


@cell("guide-blue", 128, 424)
def _(p): guide(p, SNU, "#a9bfe4")


@cell("slab", 60, 236)
def _(p):
    p.fill("#6fb2dc"); p.text("안내", 30, 26, 21, WHT, "Bold"); p.rect(10, 44, 40, 1.6, "#d9ecf8")
    for i in range(6): p.rect(10, 56+i*15, 22+(i*11) % 19, 4.4, "#e8f3fa", 1); p.rect(10, 63+i*15, 16+(i*7) % 13, 2, "#b9dcf0")
    p.rect(10, 160, 40, 44, "#8cc3e4", 2); p.line([(14, 198), (26, 180), (46, 168)], 2, "#e8f3fa")


@cell("face", 104, 84)
def _(p): p.fill("#e9ebe6"); p.text("주정차금지", 52, 40, 20, "#2f3a38", "Black", 92); p.rect(14, 56, 76, 2, "#a8b2ae")


@cell("belly", 92, 124)
def _(p):
    p.fill("#f1f2ee"); p.disc(46, 40, 26, RED); p.disc(46, 40, 20, WHT); p.rect(36, 37, 21, 9, BLK, 2); p.rect(40, 31, 13, 7, BLK, 2); p.disc(40.5, 47, 2.6, BLK); p.disc(52.5, 47, 2.6, BLK)
    a = math.radians(45); p.d.line(p.q([(46-21*math.cos(a), 40-21*math.sin(a)), (46+21*math.cos(a), 40+21*math.sin(a))]), fill=RED, width=int(5.5*SS)); p.text("보행자 안전", 46, 82, 13.5, "#24403a", "Black", 80); p.text("비워 두세요", 46, 100, 13.5, "#24403a", "Black", 80); p.rect(22, 114, 48, 2, "#a8b2ae")


@cell("stop", 88, 88)
def _(p): p.fill("#d7dad8"); p.disc(44, 44, 41, "#e9ecea"); p.disc(44, 44, 37, "#0f8a6d"); busicon(p, 44, 46, 46, WHT, "#0f8a6d")


@cell("route", 84, 176)
def _(p):
    p.fill("#e4eaee"); p.rect(0, 0, 84, 20, "#c3d3dd"); lines(p, 8, 6, 60, 2, 6, "#5e6a74", 2)
    for i in range(6): p.rect(6, 28+i*15, 13, 7, ("#2f8f4e", "#2a65b8", "#2f8f4e")[i % 3], 1.5); lines(p, 24, 28+i*15, 52, 2, 5.5, "#87919a", i*3+1)
    p.rect(6, 122, 72, 46, "#f7f7f3", 1.5); lines(p, 11, 128, 60, 6, 6.4, "#9aa1a8", 7)


@cell("stopname", 176, 20)
def _(p): p.fill("#2c2826"); p.text("버스정류장", 62, 9, 13, "#ece9e2", "Bold"); p.text("BUS STOP", 124, 10, 9, "#b9b4aa", "Medium")


POSTER = [("#f3f2ec", "#c8452f"), ("#f6d84a", "#20242c"), ("#e9eef4", "#2f63a8"), ("#f7e3e6", "#b8416b"), ("#dff0e6", "#2d7d55"), ("#26365e", "#e9e6da"), ("#f4efe2", "#5b4a86"), ("#fbfbf8", "#7b848c")]
for k_, (bg_, ink_) in enumerate(POSTER):
    def _(p, k=k_, bg=bg_, ink=ink_):
        p.fill(bg); r = random.Random(k*7+3)
        if k % 4 == 0: p.rect(0, 0, 44, 13, ink); p.rect(6, 18, 32, 14, "#b9c2c9", 1)
        elif k % 4 == 1: p.disc(22, 20, 11, ink); p.rect(5, 36, 34, 3, ink)
        elif k % 4 == 2: p.poly([(0, 34), (18, 10), (30, 22), (44, 8), (44, 34)], ink); p.rect(5, 38, 34, 3, ink)
        else: p.rect(5, 5, 34, 5, ink, 1); p.rect(5, 13, 22, 3, ink, 1)
        for i in range(4): p.rect(5, 43+i*4.4, 34*r.uniform(.45, 1), 1.6, "#8f969c" if k != 5 else "#b9c1d6")
    CELLS.append((f"poster-{k_}", 44, 62, _))


@cell("banner-a", 336, 46)
def _(p):
    p.fill("#3a3746"); p.poly([(0, 0), (34, 0), (18, 46), (0, 46)], "#5a5470"); p.rect(52, 14, 78, 16, "#f0ede4", 1); p.rect(138, 14, 96, 16, "#e2b04a", 1); p.rect(52, 36, 150, 3, "#8f8a9e"); p.rect(296, 7, 32, 32, "#eceae4"); r = random.Random(5)
    for i in range(6):
        for j in range(6):
            if r.random() < .5: p.rect(299+i*4.4, 10+j*4.4, 4.4, 4.4, "#2b2a33")


@cell("banner-b", 336, 46)
def _(p):
    p.fill("#d9edf2"); p.poly([(220, 46), (260, 14), (290, 30), (320, 6), (336, 18), (336, 46)], "#a9d4de"); p.rect(16, 10, 52, 7, "#2f7fb0", 1); p.rect(16, 22, 92, 15, "#1f5f93", 1); p.rect(116, 22, 54, 15, "#3f9ac4", 1); lines(p, 236, 12, 60, 3, 7, "#7fa6b4", 6)


@cell("banner-c", 336, 46)
def _(p):
    p.fill("#f3f1ea"); p.rect(0, 0, 336, 5, "#8a63b8"); p.rect(0, 41, 336, 5, "#8a63b8"); p.disc(306, 23, 26, "#b05aa8"); p.disc(326, 20, 20, "#e58a5a"); p.rect(40, 13, 40, 18, "#3b3f8f", 1); p.rect(88, 12, 128, 20, "#22242c", 1); p.rect(40, 34, 120, 2.6, "#9a9ca6")


@cell("strip", 26, 424)
def _(p):
    """파란 기둥의 세로 무늬. 글 대신 짧은 줄을 늘어놓는다"""
    p.fill("#1f57ae"); p.rect(6, 10, 14, 14, "#2d66bd", 7); r = random.Random(11); y = 34
    while y < 262: h = r.uniform(5, 9); p.rect(9, y, 9, h, "#cfe0f6", 1.4); p.rect(11.6, y+1.6, 3.6, max(1, h-3.2), "#1f57ae"); y += h+(2.4 if r.random() < .8 else 8)


@cell("nopark", 92, 92)
def _(p): p.fill("#d8381f"); p.disc(46, 46, 42, "#f3f1ea"); p.disc(46, 46, 38, "#d8381f"); p.disc(46, 46, 34, "#f3f1ea"); p.text("주차금지", 46, 40, 19, "#c1240f", "Black", 62); p.text("NO PARKING", 46, 56, 9, "#c1240f", "Bold", 60)


@cell("gas", 96, 56)
def _(p): p.fill("#e8c51e"); p.rect(3, 3, 90, 50, "#f3f1e6", 1); p.text("화기엄금", 48, 20, 19, RED, "Black", 80); p.text("가스 보관함", 48, 39, 12, BLK, "Bold", 80)


POSTERS = [f"poster-{i}" for i in range(8)]
STOP = ["stopname", "gas"]+POSTERS                       # street-stop 에 쓰는 칸
MORE = [n for n, *_ in CELLS if n not in ("stopname", "gas")]               # street-more 에 쓰는 칸


def draw(out, names, W, H, quality=88):
    """칸을 채워 저장하고 UV 를 적는다. 칸 둘레는 가장자리 색을 늘려 밉맵에서 옆 칸이 번지지 않게 한다"""
    cells = [c for c in CELLS if c[0] in names]; at, used = place([(n, w+2*P, h+2*P) for n, w, h, _ in cells], W, H); img = Image.new("RGB", (W, H), "#6b6e70"); UV.clear()
    for name, w, h, fn in cells:
        x, y = at[name]; p = Pen(w, h); fn(p); im = p.im.resize((w, h), Image.LANCZOS); big = Image.new("RGB", (w+2*P, h+2*P))
        for (sx, sy, sw, sh), (dx, dy, dw, dh) in [((0, 0, 1, h), (0, P, P, h)), ((w-1, 0, 1, h), (P+w, P, P, h)), ((0, 0, w, 1), (P, 0, w, P)), ((0, h-1, w, 1), (P, P+h, w, P)), ((0, 0, 1, 1), (0, 0, P, P)), ((w-1, 0, 1, 1), (P+w, 0, P, P)), ((0, h-1, 1, 1), (0, P+h, P, P)), ((w-1, h-1, 1, 1), (P+w, P+h, P, P))]:
            big.paste(im.crop((sx, sy, sx+sw, sy+sh)).resize((dw, dh)), (dx, dy))
        big.paste(im, (P, P)); img.paste(big, (x, y)); UV[name] = ((x+P+.5)/W, 1-(y+P+h-.5)/H, (x+P+w-.5)/W, 1-(y+P+.5)/H)
    os.makedirs(os.path.dirname(out), exist_ok=True); img.save(out, "WEBP", quality=quality, method=6); return used


if __name__ == "__main__":
    import sys
    d = sys.argv[1] if len(sys.argv) > 1 else "/tmp/kit/out"
    for f, n, w, h in (("street-more", MORE, 1024, 448), ("street-stop", STOP, 256, 256)): o = f"{d}/{f}-atlas.webp"; print(f, "쓴 높이", draw(o, n, w, h), os.path.getsize(o)//1024, "KB")

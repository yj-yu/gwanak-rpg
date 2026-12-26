"""거리 설비 묶음의 글자와 표지 도안(kit/street-atlas.webp, kit/street-util-atlas.webp). street.py 가 부른다.
표지 모양과 색은 도로교통법 시행규칙 별표 6 의 도안을 보고 새로 그렸다(파일을 가져온 것이 아니다). 안내 문구는 지어낸 일반 문구다.
칸은 이름으로 찾는다: UV["sign-bump"] = (u0, v0, u1, v1), 왼아래와 오른위.
"""
import math, os
from PIL import Image, ImageDraw, ImageFont

SS = 2; PAD = 4
MAIN = ("sign-", "to-", "num-", "arrow", "navy", "dirhead", "panel-", "tile-", "lab-pole"); UTIL = ("lab-cabinet", "lab-hv", "lab-comm", "lab-ext", "lab-grit", "lab-cctv", "lab-sos", "lab-ev", "lab-screen", "work")
FD = "/usr/share/fonts/opentype/noto/NotoSansCJK-{}.ttc"
BLUE, RED, YEL, WHT, BLK, NAVY = "#14509f", "#c4161c", "#f4c20d", "#f4f4f0", "#17181a", "#20386f"
UV = {}
CELLS = []


def font(px, w="Bold"): return ImageFont.truetype(FD.format(w), int(px*SS), index=1)


class Pen:
    """칸 하나. 좌표는 칸 안 픽셀(왼위 0,0)"""
    def __init__(s, w, h): s.w, s.h = w, h; s.im = Image.new("RGB", (w*SS, h*SS), "#808080"); s.d = ImageDraw.Draw(s.im)
    def q(s, p): return [(x*SS, y*SS) for x, y in p]
    def fill(s, c): s.d.rectangle((0, 0, s.w*SS, s.h*SS), fill=c); return s
    def rect(s, x, y, w, h, c, r=0): s.d.rounded_rectangle((x*SS, y*SS, (x+w)*SS-1, (y+h)*SS-1), r*SS, fill=c); return s
    def disc(s, x, y, r, c): s.d.ellipse(((x-r)*SS, (y-r)*SS, (x+r)*SS, (y+r)*SS), fill=c); return s
    def poly(s, p, c): s.d.polygon(s.q(p), fill=c); return s
    def line(s, p, w, c):
        """둥근 이음과 끝을 가진 굵은 선"""
        s.d.line(s.q(p), fill=c, width=int(w*SS), joint="curve")
        for x, y in p: s.disc(x, y, w/2*.98, c)
        return s
    def text(s, t, x, y, px, c, w="Bold", maxw=None, anchor="mm"):
        f = font(px, w)
        while maxw and s.d.textlength(t, font=f) > maxw*SS and px > 5: px -= .5; f = font(px, w)
        s.d.text((x*SS, y*SS), t, font=f, fill=c, anchor=anchor); return s
    def round_poly(s, p, r, c):
        """모서리가 둥근 다각형: 안쪽으로 r 줄인 다각형을 굵게 그린다(볼록 다각형)"""
        n = len(p); cx = sum(a for a, _ in p)/n; cy = sum(b for _, b in p)/n; q = []
        for i in range(n):
            (ax, ay), (bx, by), (dx, dy) = p[i-1], p[i], p[(i+1) % n]
            u = (ax-bx, ay-by); v = (dx-bx, dy-by); lu = math.hypot(*u); lv = math.hypot(*v); u = (u[0]/lu, u[1]/lu); v = (v[0]/lv, v[1]/lv)
            m = (u[0]+v[0], u[1]+v[1]); lm = math.hypot(*m) or 1; half = math.acos(max(-1, min(1, u[0]*v[0]+u[1]*v[1])))/2; k = r/max(.05, math.sin(half)); q.append((bx+m[0]/lm*k, by+m[1]/lm*k))
        s.poly(q, c); s.d.line(s.q(q+[q[0], q[1]]), fill=c, width=int(2*r*SS), joint="curve")
        for x, y in q: s.disc(x, y, r*.99, c)
        return s


def cell(name, w, h):
    def deco(fn): CELLS.append((name, w, h, fn)); return fn
    return deco


def walker(p, x, y, k, c, flip=1, skirt=False):
    """걷는 사람. (x, y) 는 발 가운데, k 는 키"""
    X = lambda a: x+a*k*flip
    Y = lambda b: y-b*k
    p.disc(X(.03), Y(.90), .088*k, c)
    p.poly([(X(-.085), Y(.775)), (X(.105), Y(.775)), (X(.085), Y(.44)), (X(-.09), Y(.44))], c); p.line([(X(-.05), Y(.74)), (X(.07), Y(.74))], .11*k, c)
    if skirt: p.poly([(X(-.08), Y(.60)), (X(.09), Y(.60)), (X(.19), Y(.32)), (X(-.18), Y(.32))], c)
    p.line([(X(-.035), Y(.45)), (X(-.10), Y(.25)), (X(-.235), Y(.045))], .098*k, c)      # 뒷다리
    p.line([(X(.035), Y(.45)), (X(.135), Y(.25)), (X(.165), Y(.03))], .098*k, c)          # 앞다리
    p.line([(X(.165), Y(.03)), (X(.235), Y(.03))], .06*k, c); p.line([(X(-.235), Y(.045)), (X(-.19), Y(.02))], .06*k, c)
    p.line([(X(.07), Y(.73)), (X(.185), Y(.57)), (X(.275), Y(.50))], .066*k, c)           # 앞팔
    p.line([(X(-.06), Y(.73)), (X(-.165), Y(.58)), (X(-.225), Y(.44))], .066*k, c)


HOUSE = [(0, 1), (0, .40), (.5, 0), (1, .40), (1, 1)]  # 오각형 표지(지시표지 322, 324): 왼아래부터, y 는 아래로
TRI = [(.5, 0), (1, .866), (0, .866)]


@cell("sign-cross", 192, 192)
def _(p):
    p.fill(BLUE); s = 188; o = 2
    p.round_poly([(o+8+x*(s-16), o+8+y*(s-16)) for x, y in HOUSE], 7, WHT); p.round_poly([(o+13+x*(s-26), o+14+y*(s-27)) for x, y in HOUSE], 4, BLUE)
    p.poly([(96, 34), (160, 150), (32, 150)], WHT)
    for i in range(5): x = 47+i*21; p.poly([(x+4, 128), (x+15, 128), (x+14.5, 144), (x, 144)], BLK)
    walker(p, 95, 141, 86, BLK)


@cell("sign-child", 192, 192)
def _(p):
    p.fill(BLUE); s = 188; o = 2
    p.round_poly([(o+8+x*(s-16), o+8+y*(s-16)) for x, y in HOUSE], 7, WHT); p.round_poly([(o+13+x*(s-26), o+14+y*(s-27)) for x, y in HOUSE], 4, BLUE)
    walker(p, 74, 142, 96, WHT, skirt=True); walker(p, 122, 142, 78, WHT); p.line([(100, 96), (103, 101)], 6, WHT)
    p.text("어린이보호", 96, 160, 23, WHT, "Black", 140)


@cell("sign-bump", 192, 168)
def _(p):
    p.fill(RED); p.round_poly([(3+x*186, 4+y*186) for x, y in TRI], 9, RED); p.round_poly([(31+x*130, 34+y*130) for x, y in TRI], 5, YEL)
    pts = [(58+i*76/24, 124-30*max(0, math.sin(math.pi*i/24))**1.15) for i in range(25)]; p.poly(pts, BLK); p.rect(50, 124, 92, 9, BLK)


@cell("sign-speed30", 192, 192)
def _(p): p.fill(RED); p.disc(96, 96, 75, WHT); p.text("30", 96, 94, 104, BLK, "Bold")


@cell("sign-nopark", 192, 192)
def _(p):
    p.fill(RED); p.disc(96, 96, 78, BLUE); a = math.radians(45); r = 80
    p.d.line(p.q([(96-r*math.cos(a), 96-r*math.sin(a)), (96+r*math.cos(a), 96+r*math.sin(a))]), fill=RED, width=20*SS)
    p.text("주차금지", 96, 96, 30, WHT, "Black", 128)


@cell("sign-noentry", 160, 160)
def _(p): p.fill(RED); p.rect(25, 64, 110, 32, WHT, 2); p.text("진입금지", 80, 122, 21, WHT, "Bold", 90)


@cell("sign-stop", 160, 160)
def _(p):
    p.fill(WHT); o = [(80+72*math.cos(math.radians(22.5+45*i)), 80+72*math.sin(math.radians(22.5+45*i))) for i in range(8)]; p.poly(o, RED)
    p.text("정지", 80, 66, 54, WHT, "Black"); p.text("STOP", 80, 113, 25, WHT, "Bold")


@cell("sign-oneway", 104, 156)
def _(p):
    p.fill(WHT); p.rect(4, 4, 96, 110, BLUE, 4); p.poly([(52, 14), (82, 50), (62, 50), (62, 104), (42, 104), (42, 50), (22, 50)], WHT); p.text("일방통행", 52, 134, 23, BLK, "Bold", 92)


def busicon(p, x, y, k, c, bg):
    """앞에서 본 버스. (x, y) 가운데, k 높이"""
    p.rect(x-.40*k, y-.46*k, .80*k, .80*k, c, .10*k); p.rect(x-.31*k, y-.24*k, .62*k, .30*k, bg, .03*k); p.rect(x-.22*k, y-.40*k, .44*k, .08*k, bg, .02*k)
    p.disc(x-.25*k, y+.20*k, .055*k, bg); p.disc(x+.25*k, y+.20*k, .055*k, bg); p.rect(x-.32*k, y+.30*k, .15*k, .16*k, c, .03*k); p.rect(x+.17*k, y+.30*k, .15*k, .16*k, c, .03*k)
    p.rect(x-.50*k, y-.24*k, .06*k, .20*k, c, .02*k); p.rect(x+.44*k, y-.24*k, .06*k, .20*k, c, .02*k)


@cell("sign-bus", 160, 160)
def _(p): p.fill(BLUE); p.rect(5, 5, 150, 150, WHT, 10); p.rect(9, 9, 142, 142, BLUE, 8); busicon(p, 80, 66, 86, WHT, BLUE); p.text("버스정류장", 80, 125, 21, WHT, "Bold", 126); p.text("BUS STOP", 80, 142, 11, WHT, "Medium")


@cell("sign-nosmoke", 128, 128)
def _(p):
    p.fill(WHT); p.disc(64, 64, 62, RED); p.disc(64, 64, 49, WHT); p.rect(26, 60, 56, 11, BLK); p.rect(84, 60, 8, 11, "#d8641e"); p.rect(94, 60, 5, 11, "#d8641e")
    for dx in (0, 8): p.line([(88+dx, 54), (91+dx, 46), (86+dx, 40), (89+dx, 32)], 4, BLK)
    a = math.radians(45); p.d.line(p.q([(64-54*math.cos(a), 64-54*math.sin(a)), (64+54*math.cos(a), 64+54*math.sin(a))]), fill=RED, width=12*SS)


@cell("sign-parking", 128, 128)
def _(p): p.fill(BLUE); p.rect(4, 4, 120, 120, WHT, 8); p.rect(8, 8, 112, 112, BLUE, 6); p.text("P", 64, 59, 100, WHT, "Black")


@cell("work", 160, 220)
def _(p):
    p.fill("#f08a1c"); p.rect(5, 5, 150, 210, BLK, 4); p.rect(8, 8, 144, 204, "#f08a1c", 3); p.text("공사중", 80, 38, 46, BLK, "Black"); p.text("UNDER CONSTRUCTION", 80, 67, 13, BLK, "Bold", 136)
    p.round_poly([(80, 82), (134, 172), (26, 172)], 5, BLK); p.round_poly([(80, 91), (125, 167), (35, 167)], 3, YEL)
    p.disc(74, 117, 6.5, BLK); p.line([(74, 127), (68, 143), (77, 151), (75, 163)], 8, BLK); p.line([(68, 143), (61, 162)], 7, BLK); p.line([(75, 130), (87, 139), (95, 134)], 5, BLK); p.line([(82, 130), (103, 157)], 3.2, BLK); p.poly([(99, 163), (117, 163), (108, 149)], BLK)
    p.text("안전 운행 하십시오", 80, 188, 17, BLK, "Bold", 134); p.text("DRIVE CAREFULLY", 80, 203, 9.5, BLK, "Medium", 130)


PLACES = [("gate", "정문", "Main Gate"), ("admin", "행정관", "Administration"), ("library", "중앙도서관", "Central Library"), ("su", "학생회관", "Student Center"), ("eng", "공과대학", "Engineering"),
          ("sci", "자연과학대학", "Natural Sciences"), ("hum", "인문대학", "Humanities"), ("dorm", "관악학생생활관", "Residence Halls"), ("gym", "체육관", "Gymnasium"), ("art", "미술관", "Museum of Art"), ("parking", "주차장", "Parking"), ("backgate", "후문", "Back Gate")]
for key, ko, en in PLACES:
    def _(p, ko=ko, en=en): p.fill(NAVY); p.text(ko, 4, 19, 25, WHT, "Bold", 146, "lm"); p.text(en, 252, 20.5, 14, "#dfe5f0", "Medium", 98, "rm")
    CELLS.append(("to-"+key, 256, 38, _))


@cell("arrow", 56, 56)
def _(p): p.fill(NAVY); p.line([(28, 48), (28, 14)], 7, WHT); p.poly([(28, 3), (45, 25), (28, 19), (11, 25)], WHT)


@cell("navy", 12, 12)
def _(p): p.fill(NAVY)


@cell("dirhead", 256, 28)
def _(p): p.fill("#e9ebee"); p.text("캠퍼스 안내", 6, 13.5, 16, NAVY, "Bold", None, "lm"); p.text("CAMPUS GUIDE", 250, 14.5, 10.5, NAVY, "Medium", None, "rm")


for i, ch in enumerate("0123456789-"):
    def _(p, ch=ch): p.fill(NAVY); p.text(ch, 22, 31, 62, WHT, "Bold")
    CELLS.append(("num-"+ch, 44, 66, _))


@cell("num-dong", 128, 44)
def _(p): p.fill(NAVY); p.text("동", 6, 20, 32, WHT, "Bold", None, "lm"); p.text("BLDG.", 46, 25, 20, "#cfd8ea", "Medium", None, "lm")


def lines(p, x, y, w, n, step, c="#9aa1a8", seed=3):
    """읽을 수 없는 잔글씨를 줄로"""
    for i in range(n): seed = (seed*7+11) % 23; p.rect(x, y+i*step, w*(.55+.45*seed/22), step*.36, c, step*.15)


@cell("panel-bus", 164, 312)
def _(p):
    p.fill("#f3f4f1"); p.rect(0, 0, 164, 46, BLUE); busicon(p, 25, 23, 30, WHT, BLUE); p.text("노선 안내", 96, 17, 21, WHT, "Bold", 110); p.text("BUS ROUTES", 96, 35, 10.5, WHT, "Medium")
    for i, c in enumerate(("#2f8f4e", "#2f8f4e", "#2a65b8", "#2f8f4e")):
        y = 58+i*50; p.rect(8, y, 36, 16, c, 3); p.line([(16, y+30), (150, y+30)], 3, c)
        for k in range(7): p.disc(18+k*21.5, y+30, 4.2, c); p.disc(18+k*21.5, y+30, 2.3, WHT); p.rect(15+k*21.5, y+37, 7, 2.2, "#8f969c")
        lines(p, 52, y+3, 90, 2, 7, seed=i*5+2)
    p.rect(8, 262, 148, 42, "#dfe7ef", 3); lines(p, 14, 269, 130, 4, 8, seed=9)


@cell("panel-shuttle", 200, 312)
def _(p):
    p.fill("#f4f4f0"); p.rect(0, 0, 200, 66, "#33255f"); busicon(p, 34, 33, 44, WHT, "#33255f"); p.text("셔틀버스", 124, 24, 31, WHT, "Black", 128); p.text("CAMPUS SHUTTLE", 124, 50, 13, WHT, "Medium", 124)
    loop = [(48, 98), (150, 92), (170, 128), (148, 170), (160, 206), (110, 222), (48, 210), (30, 170), (52, 134)]
    p.d.line(p.q(loop+[loop[0], loop[1]]), fill="#6a4fb0", width=6*SS, joint="curve")
    for i, (x, y) in enumerate(loop): p.disc(x, y, 7, "#33255f"); p.disc(x, y, 4, "#f0c030" if i == 4 else WHT); p.rect(x+10 if x < 100 else x-34, y-3, 24, 3, "#8f969c"); p.rect(x+10 if x < 100 else x-34, y+2, 16, 2.4, "#b3b8bd")
    p.rect(10, 240, 180, 62, "#e6e2f0", 4); lines(p, 18, 248, 160, 6, 9, seed=6)


@cell("lab-cabinet", 168, 60)
def _(p): p.fill("#f1c21b"); p.poly([(26, 7), (47, 45), (5, 45)], BLK); p.poly([(26, 14), (41, 41), (11, 41)], YEL); p.poly([(28, 19), (20, 32), (26, 32), (23, 40), (33, 27), (27, 27)], BLK); p.text("가로등 분전함", 107, 21, 19, BLK, "Black", 110); p.text("STREET LIGHTING PANEL", 107, 41, 9, BLK, "Bold", 112); p.rect(0, 53, 168, 7, BLK)


@cell("lab-hv", 128, 92)
def _(p): p.fill(YEL); p.poly([(30, 10), (57, 60), (3, 60)], BLK); p.poly([(30, 18), (50, 56), (10, 56)], YEL); p.poly([(33, 24), (22, 42), (30, 42), (26, 54), (40, 36), (32, 36)], BLK); p.text("고압 위험", 93, 24, 17, RED, "Black", 66); p.text("접근 금지", 93, 46, 16, BLK, "Bold", 64); p.rect(0, 66, 128, 26, BLK); p.text("DANGER HIGH VOLTAGE", 64, 79, 10, YEL, "Bold", 120)


@cell("lab-comm", 112, 40)
def _(p): p.fill("#e9ebe8"); p.text("통신 설비함", 56, 14, 16, "#24466f", "Bold", 100); p.text("TELECOM CABINET", 56, 30, 9, "#24466f", "Medium", 100)


@cell("lab-ext", 136, 52)
def _(p): p.fill("#c01a1e"); p.text("소화기", 68, 18, 27, WHT, "Black"); p.text("FIRE EXTINGUISHER", 68, 41, 11, WHT, "Bold", 126)


@cell("lab-grit", 192, 80)
def _(p): p.fill("#f3f3ee"); p.rect(3, 3, 186, 74, "#1f5f3c", 3); p.rect(6, 6, 180, 68, "#f3f3ee", 2); p.text("제설함", 96, 28, 41, "#1f5f3c", "Black"); p.text("염화칼슘, 모래  ROAD SALT", 96, 60, 12.5, "#2a2d2b", "Bold", 170)


@cell("lab-cctv", 124, 168)
def _(p):
    p.fill("#f2f2ee"); p.rect(3, 3, 118, 162, BLUE, 5); p.rect(8, 8, 108, 78, "#f2f2ee", 3)
    p.poly([(28, 30), (80, 22), (84, 44), (32, 52)], BLK); p.rect(80, 26, 10, 14, BLK); p.rect(24, 34, 6, 26, BLK); p.line([(52, 50), (44, 62), (27, 62)], 5, BLK)
    for i in range(3): r = 9+i*7; p.d.arc(((92-r)*SS, (33-r)*SS, (92+r)*SS, (33+r)*SS), -45, 45, fill=RED, width=int(2.6*SS))
    p.text("CCTV", 62, 76, 15, BLK, "Black"); p.text("작동 중", 62, 108, 28, YEL, "Black", 104); p.text("IN OPERATION", 62, 131, 12, WHT, "Bold", 104); p.rect(14, 143, 96, 2, WHT); p.text("범죄 예방, 시설 안전", 62, 153, 9.5, WHT, "Medium", 104)


@cell("lab-sos", 72, 300)
def _(p):
    p.fill("#f0b400")
    for i, ch in enumerate("비상벨"): p.text(ch, 36, 34+i*52, 46, BLK, "Black")
    p.rect(8, 170, 56, 3, BLK); p.text("SOS", 36, 194, 30, RED, "Black", 62); p.text("EMERGENCY", 36, 219, 11, BLK, "Bold", 64); p.text("누르면 상황실로", 36, 246, 8.5, BLK, "Bold", 66); p.text("연결됩니다", 36, 258, 8.5, BLK, "Bold", 66); p.poly([(36, 292), (24, 272), (48, 272)], RED)


@cell("lab-ev", 144, 108)
def _(p):
    p.fill("#1d7f55"); p.text("전기차 충전", 72, 86, 21, WHT, "Black", 132); p.text("EV CHARGING", 72, 101, 9.5, WHT, "Bold")
    p.rect(44, 14, 34, 50, WHT, 5); p.rect(50, 20, 22, 15, "#1d7f55", 2); p.poly([(64, 38), (53, 51), (60, 51), (57, 61), (69, 47), (62, 47)], "#1d7f55"); p.line([(78, 52), (87, 52), (89, 26), (96, 22), (97, 34)], 5, WHT); p.rect(38, 64, 46, 5, WHT, 1)


@cell("lab-screen", 96, 72)
def _(p): p.fill("#0d1c26"); p.rect(3, 3, 90, 66, "#123243", 3); p.rect(10, 12, 40, 18, "#38c172", 3); p.rect(50, 17, 4, 8, "#38c172"); p.text("충전 대기", 10, 44, 14, "#e8f4f0", "Bold", 44, "lm"); p.text("READY", 86, 44.5, 9.5, "#8fd3b0", "Bold", None, "rm"); p.rect(10, 57, 76, 5, "#1f556f", 2); p.rect(10, 57, 24, 5, "#38c172", 2); p.disc(76, 20, 9, "#1f556f")


@cell("lab-pole", 44, 60)
def _(p): p.fill("#f0c419"); p.rect(2, 2, 40, 56, BLK, 3); p.rect(4, 4, 36, 52, "#f0c419", 2); p.text("가로등", 22, 13, 10.5, BLK, "Bold"); p.rect(7, 21, 30, 12, WHT, 1); lines(p, 9, 24, 24, 2, 5, BLK); lines(p, 8, 38, 26, 3, 5.5, "#5b4a10")


TILE = "#dfa921"  # 점자블록 바탕(도안과 입체가 같은 색을 쓴다)


@cell("tile-dot", 72, 72)
def _(p):
    p.fill(TILE)
    for i in range(6):
        for j in range(6): x, y = 6+i*12, 6+j*12; p.disc(x+.5, y+.9, 4.5, "#a87a12"); p.disc(x, y, 4.1, "#ecbb38"); p.disc(x-.2, y-.3, 2.9, "#e6b02a")


@cell("tile-line", 72, 72)
def _(p):
    p.fill(TILE)
    for i in range(4): x = 9+i*18; p.rect(x-4, 4.2, 9, 65, "#a87a12", 4); p.rect(x-4.4, 3.2, 8.4, 65, "#ecbb38", 4); p.rect(x-3.2, 4.4, 6, 62.6, "#e6b02a", 3)


def place(sizes, w0, h0):
    """하늘선 채우기: 가장 낮은 자리에 하나씩. sizes 는 (이름, w, h), 돌려주는 값은 이름별 왼위"""
    sky = [0]*w0; out = {}
    for name, w, h in sorted(sizes, key=lambda c: (-c[2], -c[1])):
        y, x = min(((max(sky[x:x+w]), x) for x in range(0, w0-w+1, 4)), key=lambda q: (q[0], q[1]))
        assert y+h <= h0, f"아틀라스가 넘친다: {name}"
        out[name] = (x, y); sky[x:x+w] = [y+h]*w
    return out, max(sky)


def draw(out, names=None, W=1024, H=1024, quality=88):
    """names 로 시작하는 칸만 채워 저장하고 UV 를 적는다. 칸 둘레는 가장자리 색을 늘려 밉맵에서 옆 칸이 번지지 않게 한다"""
    cells = [c for c in CELLS if not names or c[0].startswith(tuple(names))]; UV.clear()
    img = Image.new("RGB", (W*SS, H*SS), "#6b6e70"); P = PAD; at, used = place([(n, w+2*P, h+2*P) for n, w, h, _ in cells], W, H)
    for name, w, h, fn in cells:
        x, y = at[name]; p = Pen(w, h); fn(p); big = Image.new("RGB", ((w+2*P)*SS, (h+2*P)*SS)); k = P*SS; ww, hh = w*SS, h*SS
        for (sx, sy, sw, sh), (dx, dy, dw, dh) in [((0, 0, 1, hh), (0, k, k, hh)), ((ww-1, 0, 1, hh), (k+ww, k, k, hh)), ((0, 0, ww, 1), (k, 0, ww, k)), ((0, hh-1, ww, 1), (k, k+hh, ww, k)),
                                                  ((0, 0, 1, 1), (0, 0, k, k)), ((ww-1, 0, 1, 1), (k+ww, 0, k, k)), ((0, hh-1, 1, 1), (0, k+hh, k, k)), ((ww-1, hh-1, 1, 1), (k+ww, k+hh, k, k))]:
            big.paste(p.im.crop((sx, sy, sx+sw, sy+sh)).resize((dw, dh)), (dx, dy))
        big.paste(p.im, (k, k)); img.paste(big, (x*SS, y*SS)); UV[name] = ((x+P+.5)/W, 1-(y+P+h-.5)/H, (x+P+w-.5)/W, 1-(y+P+.5)/H)
    if out: os.makedirs(os.path.dirname(out), exist_ok=True); img.resize((W, H), Image.LANCZOS).save(out, "WEBP", quality=quality, method=6)
    return used


if __name__ == "__main__":
    import sys
    d = sys.argv[1] if len(sys.argv) > 1 else "/tmp/kit/out"
    print("쓴 높이", draw(d+"/street-atlas.webp", MAIN, 1024, 768), draw(d+"/street-util-atlas.webp", UTIL, 512, 512))

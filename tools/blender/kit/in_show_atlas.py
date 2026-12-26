"""전시 묶음(in-show, in-show-old)의 그림판. in_show.py 가 묶음을 만들기 직전에 draw(묶음) 을 부른다.

    /opt/blender/venv/bin/python tools/blender/kit/in_show_atlas.py      # kit/in-show-atlas.webp, kit/in-show-old-atlas.webp

옛 책장, 두루마리, 지도, 게시판, 액자 그림은 모두 코드로 지어낸 것이다. 실제 유물, 작품, 포스터, 글이 아니고 읽히는 글자도 없다(획만 흉내 낸다)."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
from yard_atlas import layout, uvs, Pen, ROOT
from indoor_atlas import glyphs

CELLS = {
    "in-show": {**{f"board{i}": (130, 184) for i in range(3)}, "card": (112, 64), **{f"cloth{i}": (68, 224) for i in range(2)}, **{f"art{i}": (188, 140) for i in range(6)}, "photo0": (112, 84), "photo1": (112, 84), "screen": (188, 106)},
    "in-show-old": {**{f"page{i}": (196, 148) for i in range(5)}, "cover": (100, 142), "scroll": (420, 112), "map": (196, 250), "tall": (112, 188)},
}
SIZE = {"in-show": (1024, 512), "in-show-old": (1024, 512)}
LAY = {f: layout(CELLS[f], *SIZE[f], pad=6) for f in CELLS}
UV = {k: v for f in CELLS for k, v in uvs(LAY[f], *SIZE[f], inset=.5).items()}


def noise(im, amt, seed, blur=1.2):
    """종이와 물감의 옅은 얼룩"""
    from PIL import ImageChops
    r = random.Random(seed); w, h = im.size; n = Image.new("L", (max(2, w//3), max(2, h//3)))
    n.putdata([int(128+(r.random()-.5)*2*amt) for _ in range(n.width*n.height)]); n = n.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    return ImageChops.overlay(im.convert("RGB"), Image.merge("RGB", (n, n, n)))


PAPER, INK, RED, BLUE = "#e4d7b8", "#2c2822", "#a5382c", "#3c5a78"


def _sheet(w, h, seed, tone=PAPER):
    """펼친 책 두 쪽: 가운데 접힘, 가장자리 바램"""
    p = Pen(w, h, tone); d = p.d; W, H = p.w, p.h
    for i in range(14):
        t = i/14; c = tuple(int(a*(1-.10*(1-t))) for a in Image.new("RGB", (1, 1), tone).getpixel((0, 0))); d.rectangle((i*W*.0022, i*W*.0022, W-i*W*.0022, H-i*W*.0022), c)
    return p


def _page(w, h, i):
    r = random.Random(i*17+3); p = _sheet(w, h, i, (PAPER, "#e8dfc8", "#ddcfa9", "#e6dabb", "#e9e1cd")[i]); d = p.d; W, H = p.w, p.h; line = (RED, "#7d7358", BLUE, RED, "#8a7f66")[i]
    for s in (0, 1):
        x0, x1 = (.045, .475) if s == 0 else (.525, .955); d.rectangle((x0*W, .07*H, x1*W, .93*H), None, line, max(2, int(W*.004)))
        if i in (0, 2, 3) or (i == 1 and s == 1):
            n = 9 if i != 2 else 7; cw = (x1-x0)/n; g = cw*W*.62
            for k in range(n):
                d.line(((x0+cw*k)*W, .07*H, (x0+cw*k)*W, .93*H), line, 1)
                if r.random() < .93: glyphs(d, (x0+cw*(k+.5))*W-g/2, (.095+(.08 if r.random() < .25 else 0))*H, g, INK, r, int((.80*H*(1 if r.random() < .75 else .45+.4*r.random()))/(g*1.12)))
            if i == 2:  # 붉은 점과 큰 제목
                for _ in range(7): cx, cy = r.uniform(x0+.02, x1-.02)*W, r.uniform(.12, .85)*H; d.ellipse((cx-4, cy-4, cx+4, cy+4), RED)
        elif i == 1:  # 그림이 있는 쪽: 지어낸 그릇과 상
            cx = (x0+x1)/2*W; d.ellipse((cx-.10*W, .30*H, cx+.10*W, .56*H), None, INK, 3); d.arc((cx-.13*W, .22*H, cx+.13*W, .44*H), 0, 180, INK, 3); d.rectangle((cx-.12*W, .62*H, cx+.12*W, .66*H), "#9b4a35", INK, 2)
            for q in (-.10, .10): d.line((cx+q*W, .66*H, cx+q*W*1.15, .80*H), INK, 3)
            glyphs(d, (x1-.05)*W, .11*H, .024*W, INK, r, 6)
        else:  # 행렬 그림처럼 줄지어 선 작은 사람들과 깃발(지어낸 배치)
            for row in range(5):
                for c_ in range(7):
                    x, y = (x0+.035+c_*(x1-x0-.06)/6.4)*W, (.15+row*.155)*H; col = r.choice(["#b2402f", "#2f5b86", "#3f7a55", "#d2a03c", "#5c4a7a"]); s_ = .013*W
                    d.ellipse((x-s_*.5, y-s_, x+s_*.5, y), "#d9b48e"); d.rectangle((x-s_*.95, y-s_*1.05, x+s_*.95, y-s_*.75), "#23201c"); d.polygon([(x-s_*.7, y), (x+s_*.7, y), (x+s_*1.1, y+s_*2.6), (x-s_*1.1, y+s_*2.6)], col)
                    if c_ % 3 == 1: d.line((x+s_*1.3, y-s_*2.4, x+s_*1.3, y+s_*2.6), INK, 2); d.polygon([(x+s_*1.3, y-s_*2.4), (x+s_*3.1, y-s_*2), (x+s_*1.3, y-s_*1.1)], col)
    for k in range(10):  # 접힌 골의 그늘
        a = int(70*(1-k/10)); o = Image.new("RGBA", p.im.size, (0, 0, 0, 0)); ImageDraw.Draw(o).line((W/2-k*2, 0, W/2-k*2, H), (60, 45, 25, a//3), 2); ImageDraw.Draw(o).line((W/2+k*2, 0, W/2+k*2, H), (60, 45, 25, a//3), 2); p.im.alpha_composite(o)
    return p.im.resize((w, h), Image.LANCZOS)


def _cover(w, h):
    """옛 책 겉장(놓을 때 색을 받는 밝은 바탕): 능화 무늬 눌림, 제목 쪽지, 다섯 구멍 실매듭"""
    p = Pen(w, h, "#e9e7e2"); d = p.d; W, H = p.w, p.h; r = random.Random(4); q = W/9
    for j in range(-1, int(H/q)+2):
        for i in range(-1, 11): x, y = (i+(j % 2)*.5)*q, j*q*.8; d.polygon([(x, y-q*.36), (x+q*.42, y), (x, y+q*.36), (x-q*.42, y)], None, "#d9d6cf")
    d.rectangle((.08*W, .05*H, .27*W, .66*H), "#fbf8ee", "#8b8474", 2); glyphs(d, .125*W, .08*H, .10*W, INK, r, 9); x = .90*W; d.line((x, 0, x, H), "#fbfaf6", 4)
    for k in range(5): y = (.07+.215*k)*H; d.line((x, y, W, y), "#fbfaf6", 4)
    return p.im.resize((w, h), Image.LANCZOS)


def _scroll(w, h):
    p = _sheet(w, h, 9, "#dfd0ab"); d = p.d; W, H = p.w, p.h; r = random.Random(23)
    d.rectangle((0, 0, W, .07*H), "#6d7f6b"); d.rectangle((0, .93*H, W, H), "#6d7f6b"); x = .955*W
    while x > .10*W:
        s = H*r.uniform(.072, .10); glyphs(d, x-s, H*r.uniform(.11, .17), s, INK, r, int(.70*H/(s*1.12)*r.uniform(.6, 1))); x -= s*1.75
    for x, y in ((.055, .66), (.055, .80), (.50, .74)): d.rectangle((x*W-.022*H*2, y*H, x*W+.022*H*2, y*H+.10*H), "#b13a2a"); d.rectangle((x*W-.012*H*2, y*H+.02*H, x*W+.012*H*2, y*H+.08*H), None, "#e8c9a8", 2)
    return p.im.resize((w, h), Image.LANCZOS)


def _map(w, h):
    """접어 넘기는 큰 지도 느낌(지어낸 산줄기와 물길. 실제 지형이 아니다)"""
    p = _sheet(w, h, 11, "#ddcfa8"); d = p.d; W, H = p.w, p.h; r = random.Random(77)
    for k in range(6):  # 산줄기: 톱니를 이은 굵은 선
        x, y, a = r.uniform(.15, .85)*W, r.uniform(0, .25)*H, 1.4+r.uniform(-.4, .4)
        for i in range(34):
            nx, ny = x+math.cos(a)*W*.026, y+math.sin(a)*W*.026; d.line((x, y, nx, ny), "#3d372c", 5); n = a-math.pi/2; s = W*.016*(1+r.random()); d.polygon([(x, y), (nx, ny), ((x+nx)/2+math.cos(n)*s, (y+ny)/2+math.sin(n)*s)], "#4b4436"); a += r.uniform(-.5, .5)*.8+(1.5-a)*.1; x, y = nx, ny
            if not 0 < x < W or y > H: break
    for k in range(4):
        x, y, a = r.uniform(.1, .9)*W, r.uniform(.05, .3)*H, 1.5; pts = [(x, y)]
        for i in range(30): a += r.uniform(-.6, .6)+(1.6-a)*.15; x += math.cos(a)*W*.03; y += math.sin(a)*W*.03; pts.append((x, y))
        d.line(pts, "#55728a", 4, joint="curve"); d.line([(a_+5, b_) for a_, b_ in pts], "#55728a", 2)
    for k in range(26): x, y = r.uniform(.06, .94)*W, r.uniform(.05, .95)*H; d.ellipse((x-7, y-7, x+7, y+7), "#e9dfc4", INK, 2); glyphs(d, x+10, y-8, 13, INK, r, 2)
    for i in range(1, 4): d.line((i*W/4, 0, i*W/4, H), "#bba97f", 3)
    for i in range(1, 6): d.line((0, i*H/6, W, i*H/6), "#c9b88f", 2)
    return p.im.resize((w, h), Image.LANCZOS)


def _board(w, h, i):
    """흰 설명 게시판(A0): 머리 띠, 작은 그림, 글 줄"""
    p = Pen(w, h, "#f4f3ef"); r = random.Random(i*13+1); col = ("#7a3a2a", "#39536a", "#5b6a4a")[i]; p.box(.08, .055, .62, .085, col, .004); p.box(.08, .10, .40, .115, "#8a8c8c", .003)
    if i == 0: p.box(.08, .15, .92, .46, "#d9cfb4"); [p.box(.12+.20*k, .19, .27+.20*k, .42, ("#c9b98c", "#e8dec2")[k % 2], .004, "#8a7a54", .003) for k in range(4)]; y = .51
    elif i == 1: y = .16; p.box(.52, .60, .92, .90, "#cfd6d8"); p.poly([(.52, .90), (.66, .70), (.76, .80), (.84, .73), (.92, .84), (.92, .90)], "#6f8791")
    else: p.box(.08, .15, .46, .40, "#dfe2da"); p.disc(.27, .275, .12, "#a9b49a"); p.box(.54, .15, .92, .40, "#e6dccb"); p.poly([(.60, .38), (.73, .19), (.86, .38)], "#a27a55"); y = .46
    p.lines(.08, .92 if i != 1 else .92, y, (13, 12, 14)[i], .032, "#6b6e70", r, .0055)
    if i == 1: p.lines(.08, .46, .60, 9, .034, "#6b6e70", r, .0055)
    return p.im.resize((w, h), Image.LANCZOS)


def _card(w, h):
    p = Pen(w, h, "#f5f4f0"); r = random.Random(3); p.box(.07, .14, .52, .24, "#33363a", .006); p.box(.07, .32, .34, .38, "#8f9294", .004); p.lines(.07, .93, .50, 4, .115, "#77797b", r, .010); return p.im.resize((w, h), Image.LANCZOS)


def _cloth(w, h, i):
    """세로로 긴 천 배너(색을 받는 밝은 바탕): 위쪽 무늬만 있고 글은 게임이 따로 붙인다"""
    p = Pen(w, h, "#efede6"); d = p.d; W, H = p.w, p.h; r = random.Random(i+40)
    if i == 0:
        for k in range(7): y = H*(.52+.060*k); pts = [(x*W/20, y+math.sin(x*.55+k*1.3)*H*.018-H*.030*math.exp(-((x-6-k*1.7)/3)**2)) for x in range(21)]; v = 226-k*17; d.polygon(pts+[(W, H), (0, H)], (v, v-3, v-10))
        d.ellipse((.55*W, .18*H, .85*W, .18*H+.30*W), "#cfa98a")
    else:
        for k in range(9):
            for q in range(3): x, y = (.17+.33*q)*W, (.10+.098*k)*H; s = .13*W; d.rectangle((x-s, y-s, x+s, y+s), None, ("#d3cebf", "#c4bfae")[(k+q) % 2], 5); d.line((x-s*.5, y, x+s*.5, y), "#cfc9b8", 5)
    return p.im.resize((w, h), Image.LANCZOS)


def _art(w, h, i):
    """전시장 벽에 걸 지어낸 추상 그림 여섯"""
    p = Pen(w, h, ("#efece4", "#22324a", "#d9d3c4", "#f2efe8", "#b9503a", "#e7e3d8")[i]); d = p.d; W, H = p.w, p.h; r = random.Random(i*7+2)
    if i == 0:
        for k in range(60): t = k/59; d.rectangle((0, t*H, W, (t+.02)*H), tuple(int(a+(b_-a)*t) for a, b_ in zip((38, 66, 92), (232, 150, 92))))
        for k in range(26): x = k/25*W*1.3-.2*W; d.line((x, H, x+.22*W, 0), (240, 214, 180), 1)
    elif i == 1:
        for k in range(40): x, y, s = r.uniform(0, W), r.uniform(0, H), r.uniform(.03, .11)*W; d.arc((x-s, y-s, x+s, y+s), r.randrange(360), r.randrange(360)+180, r.choice(["#7fa6c4", "#d7dfe4", "#e2b45a", "#4f7596"]), 5)
    elif i == 2:
        for x in range(9):
            for y in range(6): c = r.choice(["#c0b8a4", "#8c8672", "#5d6b63", "#a7664a", "#d9d3c4", "#cfc6b0"]); d.rectangle((x*W/9+4, y*H/6+4, (x+1)*W/9-4, (y+1)*H/6-4), c)
    elif i == 3:
        for k in range(5): pts = [(W*(.06+.88*t/40), H*(.5+.33*math.sin(t*.27+k*.75)*math.cos(t*.11+k))) for t in range(41)]; d.line(pts, "#1d1d1f", 5+k*4, joint="curve")
    elif i == 4:
        d.ellipse((.18*W, .10*H, .18*W+.62*H, .72*H), "#f0c9a0"); d.rectangle((.52*W, .28*H, .92*W, .90*H), "#2e2a33"); d.polygon([(.08*W, .92*H), (.44*W, .40*H), (.60*W, .92*H)], "#e8e1d2")
    else:
        for k in range(420): x, y = r.gauss(.5, .2)*W, r.gauss(.5, .19)*H; s = r.uniform(2, 9); d.ellipse((x-s, y-s, x+s, y+s), r.choice(["#2f4a3f", "#6f8a6a", "#c9a24a", "#3c3f44", "#a9b8a6"]))
    return noise(p.im, 34, i).resize((w, h), Image.LANCZOS)


def _tall(w, h):
    """세로 족자 그림: 먹으로 친 지어낸 대나무와 바위"""
    p = _sheet(w, h, 5, "#e3dac2"); d = p.d; W, H = p.w, p.h; r = random.Random(61)
    for x0, lean, c in ((.42, .10, "#4a4a44"), (.60, -.06, "#6d6c62")):
        for k in range(9): y0, y1 = H*(.98-.105*k), H*(.98-.105*(k+1)); d.line((W*(x0+lean*k/9), y0, W*(x0+lean*(k+1)/9), y1+5), c, 13-k); d.line((W*(x0+lean*(k+1)/9)-9, y1+3, W*(x0+lean*(k+1)/9)+9, y1+3), "#2c2b27", 3)
        for k in range(30): a = r.uniform(.25, 2.9); x, y = W*(x0+lean*.7+r.uniform(-.20, .20)), H*r.uniform(.10, .60); s = W*r.uniform(.10, .20); ex, ey = x+math.cos(a)*s, y+math.sin(a)*s; n = a+math.pi/2; d.polygon([(x, y), ((x+ex)/2+math.cos(n)*7, (y+ey)/2+math.sin(n)*7), (ex, ey), ((x+ex)/2-math.cos(n)*7, (y+ey)/2-math.sin(n)*7)], r.choice(["#35342f", "#5b5a52", "#7d7b70"]))
    d.polygon([(0, H), (0, .86*H), (.18*W, .80*H), (.36*W, .87*H), (.48*W, H)], "#8a8678"); d.rectangle((.82*W, .08*H, .90*W, .13*H), "#a83a2b"); return p.im.resize((w, h), Image.LANCZOS)


def _photo(w, h, i):
    """흑백 사진 액자(지어낸 건물 윤곽과 언덕)"""
    p = Pen(w, h, "#c9c9c7"); r = random.Random(i+9)
    if i == 0: p.poly([(0, .62), (.3, .42), (.55, .55), (.8, .38), (1, .5), (1, 1), (0, 1)], "#7b7c7b"); p.poly([(.22, .72), (.62, .60), (.92, .66), (.92, .86), (.22, .90)], "#39393a"); [p.box(.28+.10*k, .72, .34+.10*k, .80, "#a9aaa9") for k in range(6)]; p.box(0, .88, 1, 1, "#5c5d5c")
    else: p.box(0, 0, 1, 1, "#2a2a2b"); [p.poly([(.1+.16*k, 1), (.16+.16*k, 1), (.42+.05*k, .12), (.40+.05*k, .12)], ("#8d8e8d", "#bfc0be")[k % 2]) for k in range(5)]; p.disc(.44, .12, .07, "#e6e6e3")
    return p.im.resize((w, h), Image.LANCZOS)


def _screen(w, h):
    p = Pen(w, h, "#10202c"); r = random.Random(2)
    for k in range(5): p.poly([(0, .55+.09*k)]+[(x/12, .50+.09*k+.05*math.sin(x*.9+k*1.7)) for x in range(13)]+[(1, 1), (0, 1)], ("#1d3a4c", "#28566a", "#3a7683", "#5a9a98", "#8dbcae")[k])
    p.disc(.72, .26, .07, "#f1d9a0"); return p.im.resize((w, h), Image.LANCZOS)


def draw(fam, out=None):
    W, H = SIZE[fam]; A = Image.new("RGBA", (W, H), (150, 145, 135, 255)); pad = 6
    F = {"page": _page, "board": _board, "cloth": _cloth, "art": _art, "photo": _photo}; G = {"cover": _cover, "scroll": _scroll, "map": _map, "card": _card, "tall": _tall, "screen": _screen}
    for k, (x, y, w, h) in LAY[fam].items():
        im = (G[k](w, h) if k in G else F[k[:-1]](w, h, int(k[-1]))).convert("RGBA"); A.paste(im.resize((w+2*pad, h+2*pad)), (x-pad, y-pad)); A.paste(im, (x, y))
    H2 = max(y+h for x, y, w, h in LAY[fam].values())+pad
    fn = os.path.join(out or os.environ.get("KIT_OUT", os.path.join(ROOT, "kit")), f"{fam}-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True)
    A.convert("RGB").save(fn, quality=84, method=6); print(f"그림판 {fn} {W}x{H} (쓴 높이 {H2}) {os.path.getsize(fn)//1024}KB"); return fn


if __name__ == "__main__":
    for f in CELLS: draw(f)

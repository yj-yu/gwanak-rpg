"""헤리티지 라운지 묶음(in-lib-lounge)의 그림판: 세로결 참나무 무늬목, 옛 책 펼친 면(뜻 없는 획). in_lib.py 가 묶기 직전에 부른다.
사진을 쓰지 않고 셈으로만 그린다. 무늬목은 위아래가 이어지고, 좌우는 뒤집어 잇는다(veneer 도구가 그렇게 붙인다)."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from yard_atlas import layout, uvs, ROOT

rad = math.radians
CELLS = {"oak": (232, 488), "page0": (104, 150), "page1": (104, 150)}
SIZE = (480, 512)
UV = uvs(layout(CELLS, *SIZE, pad=6), *SIZE, inset=.5)


def wave(r, n, x):
    """위아래로 이어지는 부드러운 잡음"""
    return sum(a*np.sin(2*np.pi*(k*x+p)) for k, p, a in ((k, r.random(), 1/k**.9) for k in range(1, n+1)))


def oak(w, h):
    """널결 참나무: 가운데는 산 모양 결, 가장자리는 곧은 결, 짧은 물관"""
    r = np.random.default_rng(7); y, x = np.mgrid[0:h, 0:w]; v = y/h; u = x/w-.5; warp = wave(r, 5, v)*.020+wave(r, 3, v)*.012
    U = u+warp*(.35+np.abs(u)); ring = np.abs(U)*7.5+.95*np.cos(2*np.pi*v+.6)*np.exp(-(U/.20)**2)+.35*np.cos(4*np.pi*v+2.1)*np.exp(-(U/.14)**2)+.10*wave(r, 9, v+u*.13)
    q = ring*2.6; saw = q-np.floor(q); band = np.where(saw < .82, saw/.82, (1-saw)/.18)  # 봄재에서 여름재로 천천히 짙어졌다 뚝 밝아진다
    g = 1-.115*band**1.7; rng = np.random.default_rng(3); pores = np.zeros((h, w))
    for _ in range(5200):
        a, c, n = int(rng.integers(w)), int(rng.integers(h)), int(rng.integers(5, 26))
        if rng.random() < .25+.75*band[c, a]: pores[(c+np.arange(n)) % h, a] = np.maximum(pores[(c+np.arange(n)) % h, a], rng.uniform(.4, 1))
    g = g-.085*pores; fine = np.repeat(rng.normal(0, .010, (1, w)), h, 0)+rng.normal(0, .006, (h, w)); g = g+fine+.018*wave(r, 3, v)[:, :]*.4
    t = np.stack([g, g*(.985-.03*(1-g)), g*(.955-.10*(1-g))], -1); return Image.fromarray((np.clip(t, 0, 1)*255).astype(np.uint8)).convert("RGBA")


def page(w, h, seed):
    """세로로 쓴 옛 책 한 쪽: 누런 종이, 네 둘레 줄, 줄마다 글자처럼 보이는 획 뭉치(읽을 수 없다)"""
    k = 3; r = random.Random(seed); im = Image.new("RGBA", (w*k, h*k), "#efe3c4"); d = ImageDraw.Draw(im); m = 9*k; d.rectangle((m, m*1.5, w*k-m, h*k-m), outline="#5b4a36", width=2); n = 8; cw = (w*k-2*m)/n
    for i in range(n):
        x = m+cw*i; d.line((x, m*1.5, x, h*k-m), fill="#8f7c5e", width=1); y = m*1.5+4; end = h*k-m-(r.random()*40*(i % 3 == 0))
        while y < end-14:
            s = cw*.62; X = x+cw*.19
            for _ in range(5):
                a, c = X+r.random()*s, y+r.random()*s
                if r.random() < .5: d.line((X+r.random()*s*.3, c, X+s*(.6+.4*r.random()), c+r.uniform(-1, 1)), fill="#2e241b", width=2)
                else: d.line((a, y+r.random()*s*.3, a+r.uniform(-3, 3), y+s*(.6+.4*r.random())), fill="#2e241b", width=2)
            y += s*1.22
    for _ in range(5): a, c, q = r.random()*w*k, r.random()*h*k, r.uniform(6, 22)*k/3; d.ellipse((a-q, c-q*.6, a+q, c+q*.6), outline="#e2d2a8")
    return im.resize((w, h), Image.LANCZOS)


def draw(out=None):
    im = Image.new("RGBA", SIZE, (235, 225, 210, 255)); L = layout(CELLS, *SIZE, pad=6)
    for name, (w, h) in CELLS.items():
        t = oak(w, h) if name == "oak" else page(w, h, 5 if name == "page0" else 9); x, y = L[name][:2]; e = Image.new("RGBA", (w+12, h+12))
        for dx, dy in ((0, 0), (12, 0), (0, 12), (12, 12), (6, 0), (6, 12), (0, 6), (12, 6), (6, 6)): e.paste(t, (dx, dy))  # 가장자리를 번지게 늘려 밉맵에서 옆 칸이 새지 않게
        im.paste(e.crop((0, 0, w+12, h+12)), (int(x)-6, int(y)-6))
    fn = os.path.join(out or os.path.join(ROOT, "kit"), "in-lib-lounge-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True); im.convert("RGB").save(fn, quality=80, method=6); print(fn, os.path.getsize(fn)//1024, "KB"); return fn



# ── 옥상정원 묶음(in-lib-roof): 잎가지 세 가지. 색은 놓을 때 물들인다 ──
ROOF = {"spray0": (156, 232), "spray1": (156, 232), "spray2": (156, 232)}
ROOF_SIZE = (512, 256)
ROOF_UV = uvs(layout(ROOF, *ROOF_SIZE, pad=6), *ROOF_SIZE, inset=.5)


def spray(w, h, seed):
    """어긋나게 달린 달걀꼴 잎이 스무 장 남짓 달린 잔가지. 밑동이 아래 가운데"""
    k = 4; r = random.Random(seed); im = Image.new("RGBA", (w*k, h*k), (150, 158, 132, 0)); d = ImageDraw.Draw(im); W, H = w*k, h*k; bend = r.uniform(-.10, .10)
    at = lambda t: (W/2+W*(bend*math.sin(t*2.6)+.02*math.sin(t*9)), H*(1-.85*t)); T = [at(i/40) for i in range(39)]
    for i in range(38): d.line((*T[i], *T[i+1]), fill=(116, 100, 78, 255), width=max(3, int(9*(1-i/42))))
    n = 23; L = []
    for i in range(n): t = .10+.86*(i/(n-1))**.92; L.append((t, -1 if i % 2 else 1, .86-.42*t+r.uniform(-.05, .05)))
    L.append((.97, 0, .42)); r.shuffle(L)
    for t, side, q in L:
        x, y = at(t); a = side*rad(r.uniform(34, 66)*(1-.35*t)); n_ = 14; ln = W*.40*q*r.uniform(.9, 1.12); wd = ln*r.uniform(.21, .27); ux, uy = math.sin(a), -math.cos(a); cur = r.uniform(-.14, .14)*ln; stem = ln*.10
        P = []; Q = []
        for j in range(n_+1):
            v = j/n_; f = wd*math.sin(math.pi*v**.78)*(1-.18*v); c = cur*math.sin(math.pi*v*.5)**2; X, Y = x+ux*(stem+ln*v)-uy*c, y+uy*(stem+ln*v)+ux*c; P.append((X-uy*f, Y+ux*f)); Q.append((X+uy*f, Y-ux*f))
        g = r.uniform(.66, 1.0)*(.82+.18*t); hue = r.uniform(-.05, .06); base = np.array([.97+hue, 1.0, .82-hue])*g; col = lambda m: tuple(int(max(0, min(1, v*m))*255) for v in base)+(255,)
        d.line((x, y, x+ux*stem, y+uy*stem), fill=(128, 120, 84, 255), width=5); d.polygon(P+Q[::-1], fill=col(1)); mid = [((p[0]+q_[0])/2, (p[1]+q_[1])/2) for p, q_ in zip(P, Q)]
        d.polygon(P+mid[::-1], fill=col(.88)); d.line(mid, fill=col(1.16), width=3)
        for j in range(3, n_-2, 2): d.line((*mid[j], *(P[j+1])), fill=col(.80), width=2); d.line((*mid[j], *(Q[j+1])), fill=col(.93), width=2)
    A = np.asarray(im.resize((w, h), Image.LANCZOS)).astype(float); m = A[..., 3:]/255; from_ = A[..., :3]; mean = (from_*m).sum((0, 1))/max(1e-6, m.sum())
    out = np.where(m > .02, from_, mean); solid = A.copy()  # 잎 밖의 색을 잎 색으로 채워 가장자리에 검은 띠가 없게
    solid[..., :3] = out*np.clip(m*3, 0, 1)+mean*(1-np.clip(m*3, 0, 1)); return Image.fromarray(np.clip(solid, 0, 255).astype(np.uint8), "RGBA")


def draw_roof(out=None):
    L = layout(ROOF, *ROOF_SIZE, pad=6); im = Image.new("RGBA", ROOF_SIZE, (196, 206, 168, 0))
    for i, (name, (w, h)) in enumerate(ROOF.items()): im.paste(spray(w, h, 31+i*7), tuple(int(v) for v in L[name][:2]))
    fn = os.path.join(out or os.path.join(ROOT, "kit"), "in-lib-roof-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True); im.save(fn, quality=84, alpha_quality=92, method=6, exact=True); print(fn, os.path.getsize(fn)//1024, "KB"); return fn


if __name__ == "__main__": draw(*sys.argv[1:2]); draw_roof(*sys.argv[1:2])

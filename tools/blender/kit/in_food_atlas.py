"""행정관 커먼즈 가구(in-food-lounge)의 그림판: 잔가지와 잎 두 장, 하운드투스 천, 갈색과 겨자색 격자 천. 식당 화단(in-food)의 그림판: 넓은 잎 덩굴 두 장. in_food.py 가 묶기 직전에 부른다.
사진을 쓰지 않고 셈으로만 그린다. 천 한 칸은 실제 0.48m 이고 네 변이 이어진다(weave 도구가 칸 경계에서 면을 나눠 붙인다)."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from yard_atlas import layout, uvs, ROOT

CELLS = {"leaf0": (236, 236), "leaf1": (236, 236), "hound": (240, 240), "check": (240, 240)}
SIZE = (512, 512)
LAY = layout(CELLS, *SIZE, pad=6)
UV = uvs(LAY, *SIZE, inset=.5)
IVY = {"ivy0": (120, 120), "ivy1": (120, 120)}
IVY_SIZE = (256, 128)
IVY_LAY = layout(IVY, *IVY_SIZE, pad=2)
IVY_UV = uvs(IVY_LAY, *IVY_SIZE, inset=.5)


def pothos(n, seed):
    """화단의 늘푸른 덩굴: 가운데에서 사방으로 뻗은 하트 모양 넓은 잎. 잎맥이 밝고 끝이 뾰족하다"""
    k = 4; r = random.Random(seed); S = n*k; im = Image.new("RGBA", (S, S), (60, 110, 52, 0)); d = ImageDraw.Draw(im); pal = ("#2f6b34", "#3c7d3c", "#4f9246", "#2a5c30", "#64a552"); L = []
    for i in range(15): a = i*2.399+r.uniform(-.3, .3); q = S*(.05+.30*math.sqrt(i/15)); L.append((S*.5+math.cos(a)*q, S*.54+math.sin(a)*q, a+r.uniform(-.5, .5), S*r.uniform(.19, .26)))
    for x, y, a, l in sorted(L, key=lambda v: -abs(v[0]-S/2)-abs(v[1]-S/2)):
        c = r.choice(pal); ux, uy = math.cos(a), math.sin(a); P = []
        for t in np.linspace(0, 1, 13): h = l*.40*(math.sin(math.pi*min(1, t**.62))**.85 if t < 1 else 0); P.append((t, h))
        V = [(x+ux*l*(t-.12*(h/l*2.2 if t < .18 else 0))-uy*h, y+uy*l*(t-.12*(h/l*2.2 if t < .18 else 0))+ux*h) for t, h in P]; W = [(x+ux*l*(t-.12*(h/l*2.2 if t < .18 else 0))+uy*h, y+uy*l*(t-.12*(h/l*2.2 if t < .18 else 0))-ux*h) for t, h in P]
        d.line((S*.5, S*.54, x, y), fill="#4a6a34", width=5); d.polygon(V+W[::-1], fill=c); d.polygon(V+[(x+ux*l, y+uy*l), (x, y)], fill="#%02x%02x%02x" % tuple(min(255, int(int(c[j:j+2], 16)*1.16)) for j in (1, 3, 5))); d.line((x, y, x+ux*l*.94, y+uy*l*.94), fill="#a9cf8a", width=4)
        for t in (.25, .42, .58): [d.line((x+ux*l*t, y+uy*l*t, x+ux*l*(t+.16)-s*uy*l*.24, y+uy*l*(t+.16)+s*ux*l*.24), fill="#86b56c", width=2) for s in (-1, 1)]
    im = im.resize((n, n), Image.LANCZOS); a = np.asarray(im).astype(float); f = a[..., 3:]/255; a[..., :3] = a[..., :3]*f+np.array([58, 112, 54.])*(1-f); return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def draw_ivy(out=None):
    im = Image.new("RGBA", IVY_SIZE, (58, 112, 54, 0)); [im.paste(pothos(120, 4+i*5), IVY_LAY[f"ivy{i}"][:2]) for i in (0, 1)]
    fn = os.path.join(out or os.path.join(ROOT, "kit"), "in-food-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True); im.save(fn, quality=84, method=6, exact=True); print(fn, os.path.getsize(fn)//1024, "KB"); return fn


def sprig(n, seed):
    """올리브 잔가지: 휘어진 줄기 하나와 곁가지, 마주난 길쭉한 잎. 아래 가운데에서 위로 자란다"""
    k = 3; r = random.Random(seed); im = Image.new("RGBA", (n*k, n*k), (88, 108, 62, 0)); d = ImageDraw.Draw(im); S = n*k; leaves = []
    def branch(x, y, a, l, m, w):
        px, py = x, y; bend = r.uniform(-.55, .55)
        for i in range(m):
            t = (i+1)/m; a2 = a+bend*t; nx, ny = px+math.sin(a2)*l/m, py-math.cos(a2)*l/m; d.line((px, py, nx, ny), fill="#6f624a", width=max(2, int(w*(1.2-t))))
            for s in (-1, 1):
                if r.random() < .93: leaves.append((nx, ny, a2+s*r.uniform(.45, 1.15), S*r.uniform(.105, .160)*(1.12-.35*t)))
            px, py = nx, ny
        leaves.append((px, py, a+bend, S*.13))
    branch(S*.5, S*.99, r.uniform(-.1, .1), S*.80, 9, 7)
    for s in (-1, 1):
        for h, q in ((.78, .44), (.58, .40), (.42, .30)): branch(S*(.5+.02*s), S*h, s*r.uniform(.55, .95), S*q, 5, 5)
    r.shuffle(leaves); pal = ("#5a7048", "#6b8254", "#4b6040", "#7c9163", "#617a50", "#8c9e74")
    for x, y, a, l in leaves:
        w = l*r.uniform(.15, .20); c = r.choice(pal); ux, uy = math.sin(a), -math.cos(a); q = []
        for t in np.linspace(0, 1, 9): h = w*math.sin(math.pi*min(1, t*.96+.02))**.75; q.append((t, h))
        P = [(x+ux*l*t-uy*h, y+uy*l*t+ux*h) for t, h in q]+[(x+ux*l*t+uy*h, y+uy*l*t-ux*h) for t, h in q[::-1]]; d.polygon(P, fill=c); d.line((x, y, x+ux*l*.92, y+uy*l*.92), fill="#a3b088", width=2)
    im = im.resize((n, n), Image.LANCZOS); a = np.asarray(im).astype(float); rgb = np.asarray(im.convert("RGBA").filter(ImageFilter.GaussianBlur(6))).astype(float); f = a[..., 3:]/255  # 잎 밖도 잎 색으로 채워 밉맵 테두리가 검어지지 않게
    fill = np.array([92, 112, 68.]); a[..., :3] = a[..., :3]*f+fill*(1-f); return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def weave(n, period, pal, seed, tooth=False):
    """실이 보이는 천: pal 을 실 순서로 엮는다. tooth 면 하운드투스(네 올씩 두 색의 2/2 능직)"""
    r = np.random.default_rng(seed); th = n//(period*8)*0+max(1, n//(period*8)); m = period*8; y, x = np.mgrid[0:m, 0:m]; over = ((x+y) % 4) < 2; C = np.array([[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in pal], float)
    warp = C[(np.arange(m) % 8)*len(pal)//8]; weft = warp; g = np.where(over[..., None], warp[None, :, :], weft[:, None, :]); g = np.kron(g, np.ones((th, th, 1)))
    N = g.shape[0]; v = r.normal(0, 7, (N, N, 1)); yy, xx = np.mgrid[0:N, 0:N]; g = g+v-10*((xx % th == th-1) | (yy % th == th-1))[..., None]*(th > 1); im = Image.fromarray(g.clip(0, 255).astype(np.uint8)); return im.resize((n, n), Image.BOX if N > n else Image.BICUBIC).convert("RGBA")


def draw(out=None):
    im = Image.new("RGBA", SIZE, (92, 112, 68, 0))
    T = {"leaf0": sprig(236, 5), "leaf1": sprig(236, 12), "hound": weave(240, 15, ("#efe9dc", "#efe9dc", "#1f2126", "#1f2126"), 3), "check": weave(240, 10, ("#3b2c22", "#b98a3c", "#e0d3b2", "#6b4c2e"), 4)}
    for name, t in T.items():
        x, y, w, h = LAY[name]
        if name.startswith("leaf"): im.paste(t, (x, y)); continue
        e = Image.new("RGBA", (w+12, h+12)); [e.paste(t, (6+dx*w, 6+dy*h)) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]; im.paste(e, (x-6, y-6))  # 이어지는 무늬로 둘레를 채운다
    fn = os.path.join(out or os.path.join(ROOT, "kit"), "in-food-lounge-atlas.webp"); os.makedirs(os.path.dirname(fn), exist_ok=True); im.save(fn, quality=82, method=6, exact=True); print(fn, os.path.getsize(fn)//1024, "KB"); return fn


if __name__ == "__main__": draw(*sys.argv[1:2])

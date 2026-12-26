"""부품 공용 표면 결(kit/detail.webp) 만들기.
세로로 무늬 18장. 가로는 셋으로 나뉘어 왼쪽부터 결의 기울기 x, 기울기 y, 밝기(모두 회색조라 압축해도 색이 번지지 않는다).
사진 결은 ambientCG(CC0 1.0), 칠, 도금, 결가공, 고운 면, 닳음 지도는 여기서 만든다. 출처는 kit/SOURCES.md.
    python3 tools/blender/kit/detail.py [받아 둘 폴더]
"""
import io, os, sys, urllib.request, zipfile
import numpy as np
from PIL import Image

S = 384
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
CACHE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/kit/acg"
HD = {"User-Agent": "gwanak-rpg-kit/1.0 (github.com/yj-yu/gwanak-rpg)"}
rng = np.random.default_rng(20261226)


def acg(id):
    f = os.path.join(CACHE, id+"_1K-JPG.zip")
    if not os.path.exists(f):
        os.makedirs(CACHE, exist_ok=True)
        open(f, "wb").write(urllib.request.urlopen(urllib.request.Request(f"https://ambientcg.com/get?file={id}_1K-JPG.zip", headers=HD), timeout=180).read())
    z = zipfile.ZipFile(f); n = {k.rsplit("_", 1)[-1].split(".")[0]: k for k in z.namelist() if k.endswith(".jpg")}
    im = lambda k: Image.open(io.BytesIO(z.read(n[k])))
    return im("Color").convert("RGB"), im("NormalGL").convert("RGB")


def blur(a, r):
    """이어 붙는 흐림(FFT 가우스)"""
    h, w = a.shape; fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None]
    return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*r)**2*(fx*fx+fy*fy)), (h, w))


def noise(lo, hi, seed=None, sx=1, sy=1):
    """이어 붙는 띠 통과 잡음. 물결 수 lo~hi(한 장에), sx, sy 는 그 방향으로 길게 늘이는 배수"""
    g = np.random.default_rng(seed) if seed is not None else rng
    f = np.fft.rfft2(g.standard_normal((S, S))); fy = np.fft.fftfreq(S)[:, None]*S*sy; fx = np.fft.rfftfreq(S)[None]*S*sx; r = np.hypot(fx, fy)
    f *= np.exp(-(r/hi)**2)*(1-np.exp(-(r/lo)**2)); a = np.fft.irfft2(f, (S, S)); return (a-a.mean())/a.std()


def slope(h, k):
    """높이에서 기울기(OpenGL 방향: x 오른쪽 +, y 위 +)"""
    gx = (np.roll(h, 1, 1)-np.roll(h, -1, 1))*k; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; n = np.sqrt(gx*gx+gy*gy+1); return gx/n, gy/n


def norm(l, sd=.17):
    l = l-l.mean(); return np.clip(.5+l/(l.std() or 1)*sd, 0, 1)


def photo(id, crop=1.0, sd=.17, high=60, gain=1.0):
    """crop: 가운데가 아니라 반으로 접어 이어 붙이지 않고, 한 장을 그대로(1.0) 또는 2x2 로 줄여(2.0) 쓴다. high: 이보다 큰 얼룩(px)은 뺀다"""
    c, n = acg(id); w = int(S/crop)
    if c.size[0] != c.size[1]: q = min(c.size); c = c.crop((0, 0, q, q)); n = n.crop((0, 0, q, q))
    c = np.asarray(c.resize((w, w), Image.LANCZOS), float)/255; n = np.asarray(n.resize((w, w), Image.LANCZOS), float)/255
    r = int(round(S/w)); c, n = [np.tile(a, (r, r, 1))[:S, :S] for a in (c, n)]
    l = c@[.3, .59, .11]; l = l-blur(l, high)*.8 if high else l
    return (n[:, :, 0]-.5)*2*gain, (n[:, :, 1]-.5)*2*gain, norm(l, sd)


def galv():
    """아연 꽃무늬: 보로노이 조각마다 밝기가 다르다"""
    P = rng.random((260, 2))*S; v = rng.random(260); y, x = np.mgrid[0:S, 0:S]; best = np.full((S, S), 1e9); sec = best.copy(); id = np.zeros((S, S), int)
    for i, (px, py) in enumerate(P):
        dx = np.abs(x-px); dy = np.abs(y-py); dx = np.minimum(dx, S-dx); dy = np.minimum(dy, S-dy); a = .7+.6*v[i]; d = np.hypot(dx*a, dy/a); m = d < best; sec = np.where(m, best, np.minimum(sec, d)); id = np.where(m, i, id); best = np.where(m, d, best)
    l = v[id]*1.0+noise(30, 200)*.12-np.clip(1-(sec-best)/2.2, 0, 1)*.25; h = noise(6, 40)*.5+v[id]*.4; gx, gy = slope(blur(h, 1.2), .5); return gx, gy, norm(l, .16)


def procedural():
    flat = (np.zeros((S, S)), np.zeros((S, S)), np.full((S, S), .5))
    h = noise(20, 90)*.55+noise(3, 12)*.25; scr = np.clip(noise(4, 190, sy=30)-2.2, 0, 1)
    paint = (*slope(h, .16), norm(noise(2, 14)*.5+noise(60, 240)*.35-scr*1.6, .13))
    br = noise(6, 190, sx=70); brush = (*slope(br, .07), norm(br*.8+noise(1, 6)*.5, .15))
    f = noise(60, 190); fine = (*slope(f, .22), norm(f*.6+noise(3, 18)*.5, .13))
    # 닳음 지도: 빨강 자리(첫 칸)=빗물 줄, 둘째 칸=얼룩, 셋째 칸=긁힘과 까짐
    st = noise(8, 90, sy=14)*.8+noise(3, 22, sy=7)*.55; bl = noise(2, 9)*.8+noise(9, 40)*.4+noise(50, 200)*.2
    ch = noise(18, 120)*.7+np.clip(noise(3, 190, sy=24)-1.9, 0, 3)*1.6+np.clip(noise(3, 190, sx=24)-2.1, 0, 3)*1.4
    q = lambda a, sd=.19: norm(a, sd)
    b = noise(28, 110); iron = (*slope(b, .42), norm(b*.45+noise(3, 14)*.5+noise(80, 190)*.3, .15))
    b = noise(26, 90)*.7+noise(70, 190)*.5; stucco = (*slope(b, .30), norm(b*.35+noise(2, 9)*.55+noise(100, 190)*.35, .10))
    return flat, paint, galv(), brush, fine, iron, stucco, (q(st)*2-1, q(bl)*2-1, q(ch))


def main():
    flat, paint, gal, brush, fine, iron, stucco, wear = procedural()
    layers = [flat, paint, gal, brush, iron, photo("Concrete048", 1, .14, 50, 1.4), photo("Granite002A", 1, .20, 60, .8), photo("Bricks092", 1, .17, 0, 1), photo("Wood066", 1, .17, 90, 1),
              fine, photo("Asphalt010", 1, .17, 70, 1), photo("Rock030", 1, .18, 110, 1), photo("Ground048", 1, .17, 80, 1), photo("Bark012", 1, .18, 0, 1), photo("Rust004", 1, .18, 90, 1), stucco, photo("Moss002", 1, .18, 70, 1), wear]
    out = np.zeros((S*len(layers), S*3), np.uint8)
    for i, (a, b, c) in enumerate(layers):
        for k, p in enumerate((a*.5+.5, b*.5+.5, c)): out[i*S:(i+1)*S, k*S:(k+1)*S] = np.round(np.clip(p, 0, 1)*255)
    im = Image.fromarray(out, "L"); f = os.path.join(ROOT, "kit", "detail.webp"); os.makedirs(os.path.dirname(f), exist_ok=True)
    im.convert("RGB").save(f, quality=56, method=6); print(f, os.path.getsize(f)//1024, "KB")
    im.resize((S*3//4, S*len(layers)//4)).save("/tmp/kit/detail.jpg", quality=85)


main()

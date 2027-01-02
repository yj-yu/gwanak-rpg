#!/usr/bin/env python3
"""이어 붙는 바닥 그림에서 되풀이가 눈에 띄는 얼룩만 뺀다 (tools/flatten_tile.py)
  python3 tools/flatten_tile.py tex/asphalt-1k.webp tex/asphalt.jpg [--normal tex/asphalt-normal.jpg]
길처럼 길게 이어 붙이면 그림의 큰 얼룩과, 가로줄이나 세로줄마다 조금씩 다른 평균 밝기가 줄무늬로 보인다(찻길의 가로줄, 2027-01).
주파수로 나눠 그 둘만 줄이고 알갱이는 그대로 둔다. 평균 밝기는 바뀌지 않는다."""
import sys
import numpy as np
from PIL import Image
lin = lambda c: np.where(c < .04045, c/12.92, ((c+.055)/1.055)**2.4)
srgb = lambda c: np.where(c < .0031308, c*12.92, 1.055*np.clip(c, 0, None)**(1/2.4)-.055)
def flat(a):
    h, w = a.shape[:2]; fy = np.abs(np.fft.fftfreq(h)*h)[:, None]; fx = np.abs(np.fft.fftfreq(w)*w)[None]
    g = 1-.85*np.exp(-(np.hypot(fy, fx)/7)**2)
    g = g*(1-.95*np.exp(-(fx/1.6)**2))*(1-.95*np.exp(-(fy/1.6)**2)); g[0, 0] = 1
    return np.stack([np.fft.ifft2(np.fft.fft2(a[..., k])*g).real for k in range(a.shape[2])], -1)
normal = False
for p in sys.argv[1:]:
    if p == "--normal": normal = True; continue
    a = np.asarray(Image.open(p).convert("RGB"))/255.; a = a if normal else lin(a); b = flat(a)
    f = lambda x: x.mean((1, 2)).std()/x.mean()
    o = Image.fromarray((np.clip(b if normal else srgb(np.clip(b, 0, 1)), 0, 1)*255+.5).astype("uint8"))
    o.save(p, **(dict(quality=82, method=6) if p.endswith("webp") else dict(quality=82, optimize=True, progressive=True)))
    print(p, "가로줄 차이 %.4f -> %.4f" % (f(a), f(b)), "알갱이 %.4f -> %.4f" % (a.std(), b.std()))

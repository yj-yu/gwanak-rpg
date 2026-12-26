#!/usr/bin/env python3
"""나무껍질 그림(trees/barks.webp, barks-s.webp)을 만든다. trees.js 가 읽는다.
한 겹마다 밝기 512, 색 섞임(두 색 사이) 256, 기울기 x, y 256. 겹의 두 색은 화면에 찍어 trees.js 의 BARK 에 옮긴다.
사용: python3 tools/trees/barks.py <Poly Haven 그림 폴더(이름_d.jpg, 이름_n.jpg, 1k)> <koreaworld-rpg 폴더> [출력 폴더]
Poly Haven(CC0): japanese_zelkova_bark, sakura_bark, bark_willow_02, metasequoia_bark, trident_maple_bark (Charlotte Baglioni), pine_bark (Dimitrios Savva)
KO-OP public/textures: bark_gink, bark_plan (원본 ambientCG CC0, bikenyc)
"""
import sys, os
import numpy as np
from PIL import Image
PH, KO = sys.argv[1], sys.argv[2]
OUT = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), '../../trees')
N = 512
LAYERS = [('zelkova', PH + '/japanese_zelkova_bark', 1.), ('cherry', PH + '/sakura_bark', 1.), ('ginkgo', KO + '/public/textures/bark_gink', 1.), ('oak', PH + '/bark_willow_02', 1.),
          ('pine', PH + '/pine_bark', 1.), ('metasequoia', PH + '/metasequoia_bark', 1.), ('maple', PH + '/trident_maple_bark', 1.), ('plane', KO + '/public/textures/bark_plan', 1.)]
lin = lambda a: (a.astype(float) / 255) ** 2.2
rows = []
for name, f, k in LAYERS:
    ko = not os.path.exists(f + '_d.jpg')
    c = Image.open(f + ('.webp' if ko else '_d.jpg')).convert('RGB')
    n = Image.open(f + ('_n.webp' if ko else '_n.jpg')).convert('RGB')
    a = lin(np.asarray(c.resize((N, N), Image.LANCZOS)))
    lum = a @ [.25, .65, .10]
    # 사진 전체에 걸친 밝은 띠는 걷어 되풀이가 티 나지 않게
    s = np.asarray(Image.fromarray(np.tile(lum, (3, 3)).astype(np.float32)).resize((96, 96), Image.BOX).resize((N * 3, N * 3), Image.BICUBIC))[N:2 * N, N:2 * N]
    lum2 = lum * (lum.mean() / np.maximum(s, 1e-4)) ** .6
    chroma = a / np.maximum(lum, 1e-4)[..., None]
    chroma = np.clip(chroma, 0, 3)
    m = chroma.reshape(-1, 3).mean(0)
    u, w, v = np.linalg.svd(chroma.reshape(-1, 3)[::7] - m, full_matrices=False)
    ax = v[0] * np.sign(v[0][0])          # 큰 값이 따뜻한 쪽
    h = (chroma - m) @ ax
    lo, hi = np.percentile(h, 2), np.percentile(h, 98)
    hue = np.clip((h - lo) / (hi - lo), 0, 1)
    mean = lum2.mean()
    L = np.clip((lum2 / mean) ** .62 * .5, 0, 1)
    nn = np.asarray(n.resize((N, N), Image.LANCZOS)).astype(float) / 255
    colors = [(m + ax * lo) * mean, (m + ax * hi) * mean]
    print(f"  /* {name} */ [{', '.join('%.3f' % q for q in np.clip(colors[0], .01, 1))}, {', '.join('%.3f' % q for q in np.clip(colors[1], .01, 1))}],")
    rows.append((L, hue, nn[..., 0], nn[..., 1]))
for size, file, q in ((512, 'barks.webp', 34), (256, 'barks-s.webp', 40)):
    h2 = size // 2
    W = np.zeros((len(rows) // 2 * (size + h2), size * 2 + h2), np.uint8)
    fit = lambda p, n: p.reshape(n, N // n, n, N // n).mean((1, 3))
    # 두 겹씩 한 줄: 밝기 둘, 그 아래와 옆에 작은 것 셋씩
    W = np.zeros((len(rows) // 2 * size, size * 3 + h2 * 0), np.uint8)
    for i, (L, hue, nx, ny) in enumerate(rows):
        x, y = i % 2, i // 2
        W[y * size:(y + 1) * size, x * size:(x + 1) * size] = np.round(fit(L, size) * 255)
        for k, p in enumerate((nx, ny)):
            W[y * size + x * h2:y * size + x * h2 + h2, 2 * size + k * h2:2 * size + (k + 1) * h2] = np.round(np.clip(fit(p, h2), 0, 1) * 255)
    H = np.zeros((len(rows) // 2 * h2, size), np.uint8)
    for i, (L, hue, nx, ny) in enumerate(rows):
        H[i // 2 * h2:(i // 2 + 1) * h2, i % 2 * h2:(i % 2 + 1) * h2] = np.round(fit(hue, h2) * 255)
    full = np.zeros((W.shape[0] + H.shape[0], W.shape[1]), np.uint8)
    full[:W.shape[0]] = W
    full[W.shape[0]:, :size] = H
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(full, 'L').save(os.path.join(OUT, file), quality=q, method=6)
    print(file, full.shape, os.path.getsize(os.path.join(OUT, file)))

"""산 셰이더용 생태, 지형 자료 terrain/gwanak-ecology.webp 를 만든다.

RGB 한 장 (북쪽이 위, MountainTerrain.bounds 와 같은 범위):
  R 바위, 맨땅 노출          잎이 무성한 6~7월 Sentinel-2 NDVI 가 낮은 곳(건물, 도로 포함, 셰이더가 토지피복으로 거른다)
  G 하늘 트임               실측 표고에서 16방향 지평각으로 계산한 하늘 시야율 + 능선/골짜기 곡률
  B 늘푸른나무(소나무) 비율  잎이 나기 전 3월 Sentinel-2 NDVI

사용: python tools/build_mountain_ecology.py
의존: numpy, scipy, rasterio, pyproj, Pillow. 게임은 저장소의 결과물만 읽는다.
"""
import argparse
import gzip
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.windows import from_bounds as window_from_bounds, Window
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG/{}/{}/{}/{}.tif'
SCENES = {  # 구름 0.8% 이하 장면
    'leafoff': [(2025, 3, 'S2C_52SCG_20250322_0_L2A'), (2025, 3, 'S2A_52SCG_20250314_0_L2A')],
    'summer': [(2025, 6, 'S2A_52SCG_20250622_0_L2A'), (2025, 7, 'S2C_52SCG_20250710_0_L2A')],
}
SIZE = (1024, 1126)


def mountain():
    raw = gzip.decompress((ROOT / 'terrain/gwanak-mountain.bin.gz').read_bytes())
    count, _, _, tiles, _ = struct.unpack('<5I', raw[4:24])
    bounds = np.frombuffer(raw, '<f4', 4, 24)
    points = np.frombuffer(raw, '<f4', 3*count, 40+8*tiles).reshape(-1, 3)
    return bounds.astype(float), points.astype(float)


def heights(bounds, points, campus):
    x0, z0, x1, z1 = campus['bounds']
    n = campus['hm']['n']
    v = np.array(campus['hm']['v'], float).reshape(n, n)
    gx, gz = np.meshgrid(np.linspace(x0, x1, n), np.linspace(z0, z1, n))
    xyz = np.concatenate([points, np.c_[gx.ravel(), v.ravel(), gz.ravel()]])
    w, h = SIZE
    X, Z = np.meshgrid(bounds[0]+(np.arange(w)+.5)/w*(bounds[2]-bounds[0]),
                       bounds[1]+(np.arange(h)+.5)/h*(bounds[3]-bounds[1]))
    out = LinearNDInterpolator(xyz[:, [0, 2]], xyz[:, 1])(X, Z)
    bad = ~np.isfinite(out)
    if bad.any():
        out[bad] = NearestNDInterpolator(xyz[:, [0, 2]], xyz[:, 1])(X[bad], Z[bad])
    return out


def ndvi(year, month, scene, lonlat, resolution=SIZE):
    w, h = resolution
    target = from_bounds(*lonlat, w, h)
    bands = []
    for name in ('red', 'nir'):
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), \
             rasterio.open(S2.format(year, month, scene, {'red': 'B04', 'nir': 'B08'}[name])) as src:
            win = window_from_bounds(*transform_bounds('EPSG:4326', src.crs, *lonlat), src.transform)
            win = Window(int(win.col_off)-2, int(win.row_off)-2, int(win.width)+6, int(win.height)+6)
            out = np.zeros((h, w), np.float32)
            reproject(src.read(1, window=win).astype(np.float32), out, src_transform=src.window_transform(win),
                      src_crs=src.crs, dst_transform=target, dst_crs='EPSG:4326', resampling=Resampling.cubic)
            bands.append(np.maximum(out, 1))
    red, nir = bands
    return (nir-red)/(nir+red)


def ramp(a, lo, hi):
    return np.clip((a-lo)/(hi-lo), 0, 1)


def sky(height, cell):
    """16방향, 600m 까지의 지평각에서 하늘 시야율."""
    h, w = height.shape
    jj, ii = np.mgrid[0:h, 0:w].astype(float)
    total = np.zeros_like(height)
    steps = [1, 2, 3, 4, 6, 8, 11, 15, 20, 28, 38, 52, 72]
    for a in np.arange(16)*np.pi/8:
        horizon = np.zeros_like(height)
        for s in steps:
            other = map_coordinates(height, [jj+np.sin(a)*s, ii+np.cos(a)*s], order=1, mode='nearest')
            horizon = np.maximum(horizon, (other-height)/(s*cell))
        total += 1/(1+horizon**2)  # cos² 지평각
    return total/16


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw', help='손실 압축 전 PNG 도 저장')
    args = parser.parse_args()
    campus = json.loads((ROOT / 'campus.json').read_text())
    kx, kz = json.loads((ROOT / 'field-map.json').read_text())['k']
    lon0, lat0 = campus['origin']
    bounds, points = mountain()
    lonlat = (lon0+bounds[0]/kx, lat0-bounds[3]/kz, lon0+bounds[2]/kx, lat0-bounds[1]/kz)
    data = {k: [ndvi(*s, lonlat) for s in v] for k, v in SCENES.items()}
    leafoff = np.max(data['leafoff'], axis=0)
    summer = np.max(data['summer'], axis=0)
    height = heights(bounds, points, campus)
    cell = (bounds[2]-bounds[0])/SIZE[0]
    # 낙엽활엽수림은 3월에 NDVI 0.2~0.33, 소나무림은 0.46 이상
    pine = ramp(leafoff, .30, .54)
    rock = 1-ramp(summer, .38, .80)
    svf = sky(gaussian_filter(height, .7), cell)
    tpi = (height-gaussian_filter(height, 60/cell))/14 + (height-gaussian_filter(height, 160/cell))/45
    relief = np.clip(ramp(svf, .62, 1.0)*.62 + .19 + .19*np.tanh(tpi), 0, 1)
    print('pine', np.percentile(pine, [5, 25, 50, 75, 95]), 'rock', np.percentile(rock, [5, 25, 50, 75, 95]),
          'relief', np.percentile(relief, [1, 5, 25, 50, 75, 95, 99]))
    rgb = np.rint(np.dstack([rock, relief, pine])*255).astype(np.uint8)
    image = Image.fromarray(rgb)
    if args.raw:
        image.save(args.raw)
    # 자료 채널이라 색차를 덜 뭉개도록 선명한 YUV 변환을 쓴다.
    image.save(ROOT / 'terrain/gwanak-ecology.webp', quality=84, method=6, use_sharp_yuv=True)
    image.resize((SIZE[0]//2, SIZE[1]//2), Image.Resampling.LANCZOS).save(
        ROOT / 'terrain/gwanak-ecology-small.webp', quality=82, method=6, use_sharp_yuv=True)


if __name__ == '__main__':
    main()

"""Build terrain/ from Copernicus GLO-30 and a Sentinel-2 true-colour scene.

Usage: python tools/build_surrounding_terrain.py --cache /tmp/gwanak-relief
Dependencies: numpy, rasterio, Pillow. Only the build needs network access.
"""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import struct
import tempfile
import urllib.request

import numpy as np
from PIL import Image
import rasterio
from rasterio.merge import merge
from rasterio.transform import from_bounds
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.windows import from_bounds as window_from_bounds, Window

ROOT = Path(__file__).resolve().parents[1]
TCI = ('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
       '52/S/CG/2025/4/S2B_52SCG_20250426_0_L2A/TCI.tif')
PHOTO_RADIUS = 8320
OFFSETS = [*range(0, 1201, 24), *range(1240, 3041, 40),
           *range(3120, 6401, 80), *range(6560, PHOTO_RADIUS+1, 160),
           *range(8640, 16641, 320), *range(17120, 26241, 480)]


def perimeter(bounds, segments, distance):
    x0, z0, x1, z1 = bounds
    x0, z0, x1, z1 = x0-distance, z0-distance, x1+distance, z1+distance
    corners = np.array([[x0, z0], [x1, z0], [x1, z1], [x0, z1]])
    t = np.arange(segments)[:, None] / segments
    return np.concatenate([a + t*(b-a) for a, b in zip(corners, np.roll(corners, -1, axis=0))])


def heights(lons, lats, cache):
    # Keep both point-sampled degree tiles on their common native grid. The
    # neighbouring tile provides the eastern interpolation taps at 127° E.
    with ExitStack() as stack:
        tiles = []
        for east in range(int(lons.min()), int(lons.max()) + 1):
            tile = f'Copernicus_DSM_COG_10_N37_00_E{east:03}_00_DEM'
            path = cache / f'N37E{east:03}.tif'
            if not path.exists():
                with tempfile.TemporaryDirectory(dir=cache) as temp:
                    download = Path(temp) / path.name
                    urllib.request.urlretrieve(f'https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif', download)
                    download.replace(path)
            tiles.append(stack.enter_context(rasterio.open(path)))
        image, transform = merge(tiles)
        a = image[0]
        col, row = ~transform * (lons, lats)
        col, row = col - 0.5, row - 0.5
        i, j = np.floor(col).astype(int), np.floor(row).astype(int)
        u, v = col-i, row-j
        h = (1-v) * ((1-u)*a[j,i] + u*a[j,i+1]) + v * ((1-u)*a[j+1,i] + u*a[j+1,i+1])
        if not np.isfinite(h).all() or h.min() < -20 or h.max() > 1000:
            raise ValueError('Missing or out-of-range heights in the campus region')
        return h


def satellite(bounds, campus_bounds, destination):
    width, height = 1792, 1870  # ~10.5 m/px throughout, close to the native 10 m.
    target = from_bounds(*bounds, width, height)
    out = np.zeros((3, height, width), dtype=np.uint8)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(TCI) as src:
        # Read just the Seoul window from the remote cloud-optimised GeoTIFF.
        w = window_from_bounds(*transform_bounds('EPSG:4326', src.crs, *bounds), src.transform)
        w = Window(int(w.col_off)-2, int(w.row_off)-2, int(w.width)+6, int(w.height)+6)
        reproject(src.read([1,2,3], window=w), out, src_transform=src.window_transform(w),
                  src_crs=src.crs, dst_transform=target, dst_crs='EPSG:4326',
                  resampling=Resampling.bilinear)
    if np.all(out == 0, axis=0).any():
        raise ValueError('Satellite RGB coverage has a gap')
    image = Image.fromarray(out.transpose(1,2,0))
    image.save(destination, quality=82, optimize=True)
    small = image.resize((width//2, height//2), Image.Resampling.LANCZOS)
    small.save(destination.with_stem(destination.stem+'-small'), quality=80, optimize=True)
    west, south, east, north = campus_bounds
    left, top = ~target * (west, north)
    right, bottom = ~target * (east, south)
    campus_size = (round(right - left), round(bottom - top))
    campus = image.transform(campus_size, Image.Transform.EXTENT, (left, top, right, bottom),
                             resample=Image.Resampling.BICUBIC)
    campus.save(destination.with_name('campus-sentinel.jpg'), quality=90, optimize=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, required=True)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    dest = ROOT / 'terrain'
    dest.mkdir(exist_ok=True)
    campus = json.loads((ROOT / 'campus.json').read_text())
    field = json.loads((ROOT / 'field-map.json').read_text())
    lon0, lat0 = campus['origin']
    kx, kz = field['k']
    segments = campus['hm']['n'] - 1
    rings = np.stack([perimeter(campus['bounds'], segments, d) for d in OFFSETS])
    lons, lats = lon0 + rings[:,:,0]/kx, lat0 - rings[:,:,1]/kz
    h = heights(lons, lats, args.cache)
    with (dest / 'gwanak-relief.bin').open('wb') as f:
        # Header, side segments, ring count, image radius, ring distances, decimetres ASL.
        f.write(struct.pack('<4sHHH', b'GWK2', segments, len(OFFSETS), PHOTO_RADIUS))
        f.write(np.asarray(OFFSETS, dtype='<u2').tobytes())
        f.write(np.rint(h*10).astype('<i2').tobytes())
    print(f'{len(OFFSETS)} rings × {segments*4} samples, {h.min():.1f}–{h.max():.1f} m ASL', flush=True)
    def region(index):
        lon, lat = lons[index], lats[index]
        return lon.min(), lat.min(), lon.max(), lat.max()
    satellite(region(OFFSETS.index(PHOTO_RADIUS)), region(0), dest / 'gwanak-sentinel.jpg')


if __name__ == '__main__':
    main()

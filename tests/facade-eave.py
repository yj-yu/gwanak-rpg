"""Run with the same Python dependencies as tools/blender/kit/facade_place.py."""
from pathlib import Path
from types import SimpleNamespace
import sys
import warnings

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools/blender/kit"))
from facade_place import RES, Site, Wall


def test_wall_edges():
    wall = Wall.__new__(Wall)
    wall.W = wall.H = 160
    wall.L = wall.W * RES
    wall.D = np.zeros((wall.H, wall.W))
    face = SimpleNamespace(strip=lambda *args: (0.0, 0.01))
    top = wall.H * RES
    with warnings.catch_warnings():
        warnings.simplefilter("error", RuntimeWarning)
        for x in (-0.1, -0.5, wall.L + 0.1, wall.L + 0.5):
            assert Site.eave(face, wall, x, 0, top) is None
        assert Site.eave(face, wall, 1, 0, 39 * RES) is None
        assert Site.eave(face, wall, 1, 0, top) == (0.0, 0.01, top - 1.25, False)
        wall.D[130:] = 0.21
        assert Site.eave(face, wall, 1, 0, top) == (0.0, 0.01, 130 * RES, True)


if __name__ == "__main__":
    test_wall_edges()
    print("PASS clipped and valid downpipe surveys")

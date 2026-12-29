"""Measures the light in chase-view pictures of our game.

python3 .claude/skills/kart-game-soul/scripts/measure.py picture.jpg [more ...]

Needs Pillow and NumPy. Lightness is CIELAB L from 0 (black) to 100 (white).
The road is sampled left and right of the kart, so use pictures from a straight.
"""
import sys
import numpy as np
from PIL import Image


def lab(a):
    a = a.astype(float) / 255
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    x = lin @ m.T / np.array([0.95047, 1, 1.08883])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


print(f"{'picture':34s} whole  road  top third  nearly black %  detail above, below")
for path in sys.argv[1:]:
    im = Image.open(path).convert("RGB")
    im = im.resize((640, round(640 * im.height / im.width)))
    light = lab(np.asarray(im))
    h, w = light.shape[:2]
    y = lambda p: int(h * p / 100)
    x = lambda p: int(w * p / 100)
    road = np.concatenate([light[y(70):y(80), x(a):x(b)].reshape(-1, 3) for a, b in ((31, 39), (61, 69))])
    edges = np.abs(np.diff(light[..., 0], axis=1))[:-1] + np.abs(np.diff(light[..., 0], axis=0))[:, :-1]
    print(f"{path.split('/')[-1][-34:]:34s} {light[..., 0].mean():5.0f} {np.median(road[:, 0]):5.0f} {light[:y(30), :, 0].mean():10.0f}"
          f" {(light[..., 0] < 25).mean() * 100:15.0f} {edges[:y(42)].mean():13.1f} {edges[y(48):].mean():6.1f}")
print("\nGoal at night: road 38 to 45, top third under 30, nearly black under 35, detail below the horizon under 5.")

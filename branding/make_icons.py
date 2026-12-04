from PIL import Image, ImageFilter
import numpy as np, os, sys
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
src = Image.open('WORKLINK_LOGO.jpeg').convert('RGB')

# 1) cut the W mark out of the photo using its own silhouette (no rectangle, no wall speckle)
from scipy import ndimage as ndi
box = (480, 190, 1140, 510)
crop = src.crop(box)
a = np.asarray(crop).astype(float)
lum = a.mean(axis=2)
solid = ndi.binary_opening(lum > 85, structure=np.ones((5, 5)))
labels, n = ndi.label(solid)
sizes = ndi.sum(solid, labels, range(1, n + 1))
keep = np.isin(labels, [i + 1 for i, sz in enumerate(sizes) if sz > 4000])
keep = ndi.binary_fill_holes(keep)
keep = ndi.binary_dilation(keep, iterations=5)           # include the dark bevel edge around the metal
alpha = ndi.gaussian_filter(keep.astype(float), 1.2)
mark = Image.fromarray(a.astype('uint8')).convert('RGBA')
mark.putalpha(Image.fromarray((alpha * 255).astype('uint8')))
bb = mark.getbbox(); mark = mark.crop(bb)
mark.save(f'{out}/_mark.png')

def background(n):
    # deep navy with a soft top-left spotlight, matching the logo's dark wall
    y, x = np.mgrid[0:n, 0:n] / n
    glow = np.exp(-(((x-0.5)**2)/0.30 + ((y-0.38)**2)/0.22))
    base = np.array([13, 16, 24])[None, None, :] + glow[..., None] * np.array([20, 24, 34])[None, None, :]
    return Image.fromarray(base.clip(0, 255).astype('uint8')).convert('RGBA')

def icon(n, fill=0.62):
    bg = background(n)
    mw = int(n * fill); mh = int(mark.height * mw / mark.width)
    m = mark.resize((mw, mh), Image.LANCZOS)
    bg.alpha_composite(m, ((n - mw)//2, (n - mh)//2))
    return bg.convert('RGB')

icon(512).save(f'{out}/icon-512.png')
icon(192).save(f'{out}/icon-192.png')
icon(512, 0.54).save(f'{out}/icon-maskable-512.png')   # smaller W = stays inside the circle/squircle safe zone
icon(180).save(f'{out}/apple-touch-icon.png')
icon(64).save(f'{out}/favicon-64.png')
icon(32).save(f'{out}/favicon-32.png')
print(mark.size)

"""Recorta la joya de una foto: localiza el oro, recorta la zona y quita el fondo.
Uso: python3 recortar.py foto.jpg salida.png"""
import sys
import numpy as np
from PIL import Image
from rembg import remove, new_session

def recortar(src, dst, session=None):
    s = session or new_session("isnet-general-use")
    im = Image.open(src).convert("RGB"); a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gold = (r > 150) & (r > b + 60) & (g > 90) & (r >= g)
    ys, xs = np.where(gold)
    x0, x1 = np.percentile(xs, [1, 99]).astype(int); y0, y1 = np.percentile(ys, [1, 99]).astype(int)
    pw = int((x1 - x0) * 0.25) + 20; ph = int((y1 - y0) * 0.6) + 20
    box = (max(0, x0 - pw), max(0, y0 - ph), min(im.width, x1 + pw), min(im.height, y1 + ph))
    out = remove(im.crop(box), session=s)
    full = Image.new("RGBA", im.size, (0, 0, 0, 0)); full.paste(out, box[:2])
    full.save(dst)

if __name__ == "__main__":
    recortar(sys.argv[1], sys.argv[2])

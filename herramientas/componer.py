"""Compone un arete recortado (PNG con transparencia) sobre el fondo "Luz de cenit".
Uso: python3 componer.py recorte.png salida.jpg [semilla]
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 1200, 1500


def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255


def glow(cx, cy, r, color, strength, yy, xx):
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    a = np.clip(1 - d, 0, 1) ** 2 * strength
    return a[..., None], color


def fondo(seed=1):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = (yy / H)[..., None]
    img = hexrgb('#FDF8F1') * (1 - t) + hexrgb('#F2E4D2') * t
    for cx, cy, r, col, s in [
        (W * 0.80, H * 0.15, W * 0.85, '#F3C185', 0.42),
        (W * 0.08, H * 0.55, W * 0.75, '#D6C2E8', 0.26),
        (W * 0.50, H * 0.45, W * 0.50, '#FFFBF5', 0.80),
    ]:
        a, c = glow(cx, cy, r, hexrgb(col), s, yy, xx)
        img = img * (1 - a) + c * a
    # rayos de luz diagonales
    ang = np.deg2rad(-28)
    u = xx * np.cos(ang) - yy * np.sin(ang)
    rays = np.zeros_like(u)
    for _ in range(7):
        c0 = rng.uniform(-200, 1400); wdt = rng.uniform(20, 90)
        rays += np.exp(-((u - c0) / wdt) ** 2) * rng.uniform(0.05, 0.12)
    rays *= np.clip(1 - yy / (H * 0.85), 0, 1)
    img = img + rays[..., None] * (hexrgb('#FFFFFF') - img)
    # suelo: horizonte suave
    floor = np.clip((yy - H * 0.60) / (H * 0.4), 0, 1)[..., None]
    img = img * (1 - 0.07 * floor) + hexrgb('#E2C7A6') * 0.07 * floor
    # bokeh dorado
    bok = Image.new('L', (W, H), 0)
    arr = np.zeros((H, W), np.float32)
    for _ in range(26):
        x, y = rng.uniform(0, W), rng.uniform(0, H * 0.6); r = rng.uniform(6, 26)
        d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2)
        arr = np.maximum(arr, np.clip(1 - d / r, 0, 1) * rng.uniform(0.15, 0.4))
    bok = Image.fromarray((arr * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    b = (np.asarray(bok, np.float32) / 255)[..., None]
    img = img * (1 - b) + hexrgb('#F3D29B') * b
    # grano
    img = img + rng.normal(0, 0.012, img.shape).astype(np.float32)
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))


def limpiar(p, abierto=False):
    """Quita restos grises de la piedra y rellena huecos pequeños del recorte."""
    from scipy import ndimage
    a = np.asarray(p, np.float32) / 255
    rgb, al = a[..., :3], a[..., 3]
    sat = rgb.max(-1) - rgb.min(-1)
    gris = (sat < 0.09) & (rgb.mean(-1) < 0.6)
    solido = al > 0.5
    cerrado = ndimage.binary_fill_holes(ndimage.binary_closing(solido, iterations=7))
    huecos = cerrado & ~solido
    lab, n = ndimage.label(huecos)
    peq = np.zeros_like(solido)
    if n:
        areas = ndimage.sum(huecos, lab, range(1, n + 1))
        peq = np.isin(lab, [i + 1 for i, ar in enumerate(areas) if ar < 1500])
    if abierto:
        peq = peq & ~gris
        al = np.where((sat < 0.13) & (rgb.mean(-1) < 0.7), 0, al)
    al = np.where(peq, 1.0, al)
    al = np.where(gris & ~cerrado, 0, al)
    al = np.where(gris & huecos & ~peq, 0, al)
    a[..., 3] = al
    return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')


def graduar(prod):
    """Aclara un poco las sombras del oro (fueron fotografiadas sobre negro)."""
    a = np.asarray(prod, np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:]
    rgb = rgb + 0.22 * (1 - rgb) * (1 - rgb) * hexrgb('#E8B872')
    rgb = np.clip(rgb * 1.04, 0, 1)
    return Image.fromarray((np.concatenate([rgb, al], -1) * 255).astype(np.uint8), 'RGBA')


def componer(recorte, salida, seed=1, ancho=0.62, centro_y=0.60, abierto=False):
    bg = fondo(seed).convert('RGBA')
    p = Image.open(recorte).convert('RGBA')
    al0 = p.split()[3].point(lambda v: 255 if v > 60 else 0)
    p = limpiar(p.crop(al0.getbbox()), abierto)
    s = W * ancho / p.width
    if p.height * s > H * 0.42:
        s = H * 0.42 / p.height
    s = min(s, 2.2)
    p = graduar(p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS))
    x = (W - p.width) // 2
    y = int(H * centro_y - p.height / 2)
    # sombra de contacto
    al = p.split()[3]
    sh = Image.new('RGBA', p.size, (92, 60, 30, 0)); sh.putalpha(al.point(lambda v: int(v * 0.42)))
    sh = sh.resize((p.width, max(1, int(p.height * 0.18))))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    layer.paste(sh, (x + 10, y + p.height - int(sh.height * 0.75)), sh)
    layer = layer.filter(ImageFilter.GaussianBlur(10))
    bg = Image.alpha_composite(bg, layer)
    bg.alpha_composite(p, (x, y))
    out = bg.convert('RGB')
    out.save(salida, quality=90)
    out.resize((960, 1200), Image.LANCZOS).save(salida.rsplit('.', 1)[0] + '.webp', quality=86)


if __name__ == '__main__':
    componer(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1,
             abierto=len(sys.argv) > 4 and sys.argv[4] == 'abierto')

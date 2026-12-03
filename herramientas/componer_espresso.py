"""Variante "Espresso y oro" del compositor: la misma joya recortada sobre fondo café espresso
con una luz dorada suave detrás (combina con la portada "Elegancia dorada sobre fondo espresso").
Uso: python3 componer_espresso.py recorte.png salida.jpg [abierto]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
import componer as C

W, H = 1200, 1500

def fondo_espresso(seed=3):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = (yy / H)[..., None]
    img = C.hexrgb('#2a1a11') * (1 - t) + C.hexrgb('#160d08') * t
    # luz cálida suave detrás de la joya (arriba a la derecha, como en la portada)
    for cx, cy, r, col, s in [(W * 0.62, H * 0.40, W * 0.75, '#7a4f2a', 0.55), (W * 0.5, H * 0.55, W * 0.45, '#a06a36', 0.35)]:
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
        a = (np.clip(1 - d, 0, 1) ** 2 * s)[..., None]
        img = img * (1 - a) + C.hexrgb(col) * a
    # suelo apenas insinuado
    floor = np.clip((yy - H * 0.62) / (H * 0.38), 0, 1)[..., None]
    img = img * (1 - 0.25 * floor)
    # viñeta y grano fino
    vig = np.clip(np.sqrt(((xx / W) - .5) ** 2 + ((yy / H) - .5) ** 2) * 1.3 - 0.25, 0, 1)[..., None]
    img = img * (1 - vig * 0.45)
    img = img + rng.normal(0, 0.008, img.shape).astype(np.float32)
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))

def graduar_oscuro(p):
    a = np.asarray(p, np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:]
    rgb = np.clip(rgb * 1.06, 0, 1)   # el oro brilla un poco más sobre oscuro
    return Image.fromarray((np.concatenate([rgb, al], -1) * 255).astype(np.uint8), 'RGBA')

def componer(recorte, salida, abierto=False, ancho=0.62, centro_y=0.58):
    bg = fondo_espresso().convert('RGBA')
    p = Image.open(recorte).convert('RGBA')
    al0 = p.split()[3].point(lambda v: 255 if v > 60 else 0)
    p = C.limpiar(p.crop(al0.getbbox()), abierto)
    s = W * ancho / p.width
    if p.height * s > H * 0.42: s = H * 0.42 / p.height
    s = min(s, 2.2)
    p = graduar_oscuro(p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS))
    x = (W - p.width) // 2; y = int(H * centro_y - p.height / 2)
    # halo dorado muy suave detrás de la joya
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    g = Image.new('RGBA', p.size, (214, 160, 90, 0)); g.putalpha(p.split()[3].point(lambda v: int(v * 0.35)))
    halo.paste(g, (x, y), g); halo = halo.filter(ImageFilter.GaussianBlur(40))
    bg = Image.alpha_composite(bg, halo)
    # sombra de contacto
    sh = Image.new('RGBA', p.size, (0, 0, 0, 0)); sh.putalpha(p.split()[3].point(lambda v: int(v * 0.6)))
    sh = sh.resize((p.width, max(1, int(p.height * 0.18))))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0)); layer.paste(sh, (x + 10, y + p.height - int(sh.height * 0.75)), sh)
    bg = Image.alpha_composite(bg, layer.filter(ImageFilter.GaussianBlur(10)))
    bg.alpha_composite(p, (x, y))
    out = bg.convert('RGB')
    out.save(salida, quality=90)
    out.resize((960, 1200), Image.LANCZOS).save(salida.rsplit('.', 1)[0] + '.webp', quality=86)

if __name__ == '__main__':
    componer(sys.argv[1], sys.argv[2], abierto=len(sys.argv) > 3 and sys.argv[3] == 'abierto')

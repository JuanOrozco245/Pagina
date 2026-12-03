"""Portada estilo referencia: fondo cósmico cálido + joya flotando en el haz de luz."""
import sys
import numpy as np
from PIL import Image, ImageFilter
import componer as C
from cosmico import fondo_cosmico

def portada(recorte, salida, w, h, ancho=0.24, cy=0.36, seed=11):
    bg = fondo_cosmico(w, h, seed=seed).convert('RGBA')
    p = Image.open(recorte).convert('RGBA')
    al0 = p.split()[3].point(lambda v: 255 if v > 60 else 0)
    p = C.limpiar(p.crop(al0.getbbox()))
    s = min(w * ancho / p.width, 2.6)
    p = C.graduar(p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS))
    x = (w - p.width) // 2; y = int(h * cy - p.height / 2)
    # halo dorado detrás de la joya
    halo = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    m = Image.new('L', p.size, 0); m.paste(p.split()[3])
    glow = Image.new('RGBA', p.size, (255, 214, 150, 0)); glow.putalpha(m.point(lambda v: int(v * 0.9)))
    halo.paste(glow, (x, y), glow)
    halo = halo.filter(ImageFilter.GaussianBlur(w / 60))
    bg = Image.alpha_composite(bg, halo)
    bg.alpha_composite(p, (x, y))
    out = bg.convert('RGB')
    out.save(salida, quality=90)
    out.save(salida.rsplit('.', 1)[0] + '.webp', quality=84)

if __name__ == '__main__':
    portada(sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]),
            float(sys.argv[5]) if len(sys.argv) > 5 else 0.24, float(sys.argv[6]) if len(sys.argv) > 6 else 0.36)

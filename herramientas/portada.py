"""Genera la imagen de portada: fondo Luz de cenit ancho con una joya a la derecha."""
import sys
from PIL import Image, ImageFilter
import componer as C

def portada(recorte, salida, w=2400, h=1300, x_rel=0.70, ancho=0.30, abierto=False):
    C.W, C.H = w, h
    bg = C.fondo(7).convert('RGBA')
    p = Image.open(recorte).convert('RGBA')
    al0 = p.split()[3].point(lambda v: 255 if v > 60 else 0)
    p = C.limpiar(p.crop(al0.getbbox()), abierto)
    s = min(w * ancho / p.width, 2.4)
    p = C.graduar(p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS))
    x = int(w * x_rel - p.width / 2); y = int(h * 0.58 - p.height / 2)
    al = p.split()[3]
    sh = Image.new('RGBA', p.size, (92, 60, 30, 0)); sh.putalpha(al.point(lambda v: int(v * 0.40)))
    sh = sh.resize((p.width, max(1, int(p.height * 0.18))))
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    layer.paste(sh, (x + 12, y + p.height - int(sh.height * 0.75)), sh)
    bg = Image.alpha_composite(bg, layer.filter(ImageFilter.GaussianBlur(14)))
    bg.alpha_composite(p, (x, y))
    out = bg.convert('RGB')
    out.save(salida, quality=88)
    out.resize((1600, int(1600 * h / w)), Image.LANCZOS).save(salida.rsplit('.', 1)[0] + '.webp', quality=84)

if __name__ == '__main__':
    portada(sys.argv[1], sys.argv[2])

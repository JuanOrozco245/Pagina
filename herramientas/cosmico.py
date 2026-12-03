"""Fondo "cósmico cálido" al estilo de la portada de referencia:
nebulosa violeta a la izquierda, haz de luz dorada al centro, ámbar a la derecha."""
import numpy as np
from PIL import Image, ImageFilter


def ruido(h, w, rng, escalas=(4, 8, 16, 32, 64), pesos=(1, .6, .4, .25, .15)):
    out = np.zeros((h, w), np.float32)
    for e, p in zip(escalas, pesos):
        g = rng.random((e + 1, int(e * w / h) + 1)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += p * (np.asarray(im, np.float32) / 255)
    out -= out.min(); out /= out.max()
    return out


def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def mezclar(img, color, a):
    return img * (1 - a[..., None]) + hexrgb(color) * a[..., None]


def fondo_cosmico(w, h, seed=11, centro=0.5):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w, yy / h
    # base: violeta oscuro -> ámbar
    img = hexrgb('#5a3868') * (1 - u[..., None]) + hexrgb('#b9803f') * u[..., None]
    n1, n2, n3 = ruido(h, w, rng), ruido(h, w, rng), ruido(h, w, rng)
    # nebulosa violeta/magenta (izquierda)
    a = np.clip((n1 - 0.35) * 2.2, 0, 1) * np.clip(1.2 - u * 1.6, 0, 1)
    img = mezclar(img, '#a571c9', a * 0.75)
    a = np.clip((n2 - 0.55) * 3, 0, 1) * np.clip(1 - u * 1.4, 0, 1)
    img = mezclar(img, '#e48a5a', a * 0.55)
    # nubes ámbar/doradas
    a = np.clip((n3 - 0.30) * 1.8, 0, 1) * np.clip(u * 1.4 - 0.1, 0, 1)
    img = mezclar(img, '#f7bb68', a * 0.85)
    n4 = ruido(h, w, rng, escalas=(3, 7, 15, 30), pesos=(1, .7, .4, .2))
    veta = np.clip(1 - np.abs(n4 - 0.5) * 6, 0, 1) ** 2
    veta = np.asarray(Image.fromarray((veta * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 160)), np.float32) / 255
    img = mezclar(img, '#ff9a4d', veta * np.clip(1.1 - u * 1.2, 0, 1) * 0.7)
    n5 = ruido(h, w, rng, escalas=(3, 7, 15, 30), pesos=(1, .7, .4, .2))
    veta2 = np.clip(1 - np.abs(n5 - 0.5) * 6, 0, 1) ** 2
    veta2 = np.asarray(Image.fromarray((veta2 * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 120)), np.float32) / 255
    img = mezclar(img, '#ffd08a', veta2 * np.clip(u * 1.3 - 0.2, 0, 1) * 0.45)
    # resplandor cálido general alrededor del centro
    d = np.sqrt(((u - centro) * 1.3) ** 2 + ((v - 0.45) * 1.0) ** 2)
    img = mezclar(img, '#ffd9a6', np.clip(1 - d / 0.65, 0, 1) ** 1.6 * 0.85)
    # haz de luz vertical con estrías
    estr = ruido(h, w, rng, escalas=(2, 40, 120), pesos=(.3, .5, .4))
    estr = np.asarray(Image.fromarray((estr * 255).astype(np.uint8)).resize((w, h)).filter(
        ImageFilter.GaussianBlur((0.5, 30)) if False else ImageFilter.BoxBlur(0)), np.float32) / 255
    col = rng.random(w).astype(np.float32)
    col = np.convolve(col, np.ones(9) / 9, mode='same')
    haz = np.exp(-((u - centro) / 0.075) ** 2) * (0.75 + 0.5 * (col[None, :] - 0.5))
    haz = haz * (0.85 + 0.15 * np.sin(v * 3)) * np.clip(1.15 - v * 0.6, 0, 1)
    img = mezclar(img, '#fff6ea', np.clip(haz, 0, 1) * 0.92)
    halo = np.exp(-((u - centro) / 0.22) ** 2) * np.clip(1.1 - v * 0.7, 0, 1)
    img = mezclar(img, '#ffe4bd', halo * 0.45)
    # arco de luz (reflejo) a la derecha
    ax, ay, r = 0.88, 0.62, 0.17
    da = np.abs(np.sqrt(((u - ax) * w / h) ** 2 + (v - ay) ** 2) - r)
    arco = np.exp(-(da / 0.012) ** 2) * (v < ay) * 0.35
    # destellos y bokeh
    capa = np.zeros((h, w), np.float32); colr = np.zeros((h, w, 3), np.float32)
    for _ in range(int(w * h / 9000)):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        rr = rng.choice([1.2, 1.8, 2.5, 6, 14, 26], p=[.45, .25, .12, .1, .05, .03])
        x0, x1, y0, y1 = int(max(0, x - rr * 2)), int(min(w, x + rr * 2)), int(max(0, y - rr * 2)), int(min(h, y + rr * 2))
        sub = np.sqrt((xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2)
        val = np.clip(1 - sub / rr, 0, 1) ** (1.5 if rr < 4 else 0.8) * (0.9 if rr < 4 else rng.uniform(.15, .35))
        capa[y0:y1, x0:x1] = np.maximum(capa[y0:y1, x0:x1], val)
    capa = np.asarray(Image.fromarray((capa * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
    img = mezclar(img, '#ffe2a8', capa)
    # viñeta suave y grano
    vig = np.clip(np.sqrt((u - .5) ** 2 + (v - .5) ** 2) * 1.2 - 0.25, 0, 1)
    img = img * (1 - vig[..., None] * 0.22)
    img += rng.normal(0, 0.018, img.shape).astype(np.float32)
    from PIL import ImageEnhance
    out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    out = ImageEnhance.Color(out).enhance(1.2)
    out = ImageEnhance.Contrast(out).enhance(1.08)
    return ImageEnhance.Brightness(out).enhance(1.06)


if __name__ == '__main__':
    fondo_cosmico(1600, 900).save('/home/claude/zenit/cosmico_prueba.jpg', quality=90)

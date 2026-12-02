#!/usr/bin/env python3
"""
Lager et lukebilde (256×256 JPEG, ~20 KB) av et foto av en bok, film o.l.

  python3 tools/lag-lukebilder.py foto.jpg public/img/luker/navn.jpg \
      --hjorner 744,1352,2370,1380,2366,3616,754,3620 --utsnitt 0,0.1

  --hjorner  Bokas fire hjørner i fotoet (piksler etter at det er rotert riktig):
             øverst til venstre, øverst til høyre, nederst til høyre, nederst til venstre.
             Perspektivet rettes ut. Uten dette brukes hele bildet.
  --utsnitt  Hvor det kvadratiske utsnittet starter, som andel av bredde,høyde
             (f.eks. 0,0.1 for å hoppe over litt øverst). Standard 0,0.

Bildet får et litt "malt", varmt preg og en myk nattblå vignett slik at det
passer den lune, flate stilen i landsbyen. Legg det inn med photo: '...' i config.js.

Krever Pillow og numpy (pip install pillow numpy). Brukes bare når man lager
bildene – siden selv har ingen avhengigheter.
"""
import argparse
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageEnhance

SIZE = 256


def perspective_coeffs(dst, src):
    a, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        a.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        a.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    return np.linalg.solve(np.array(a, float), np.array(b, float)).tolist()


def stylize(im):
    im = im.filter(ImageFilter.MedianFilter(5))
    im = ImageEnhance.Color(im).enhance(1.18)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im = ImageOps.posterize(im, 5)
    a = np.asarray(im).astype(float)
    a[..., 0] *= 1.04; a[..., 2] *= 0.93                      # varm tone
    a = a * 0.94 + np.array([255, 214, 140]) * 0.06           # lunt lysskjær
    yy, xx = np.mgrid[0:SIZE, 0:SIZE]
    r = np.hypot((xx - SIZE / 2) / (SIZE / 2), (yy - SIZE / 2) / (SIZE / 2))
    v = np.clip((r - 0.72) / 0.75, 0, 1)[..., None] ** 1.6    # myk vignett mot nattblått
    a = a * (1 - v * 0.55) + np.array([20, 28, 70]) * v * 0.55
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('inn')
    ap.add_argument('ut')
    ap.add_argument('--hjorner')
    ap.add_argument('--utsnitt', default='0,0')
    args = ap.parse_args()

    im = ImageOps.exif_transpose(Image.open(args.inn)).convert('RGB')
    if args.hjorner:
        c = [float(v) for v in args.hjorner.split(',')]
        src = list(zip(c[0::2], c[1::2]))
        w = int(round((np.hypot(*np.subtract(src[1], src[0])) + np.hypot(*np.subtract(src[2], src[3]))) / 2))
        h = int(round((np.hypot(*np.subtract(src[3], src[0])) + np.hypot(*np.subtract(src[2], src[1]))) / 2))
        im = im.transform((w, h), Image.PERSPECTIVE,
                          perspective_coeffs([(0, 0), (w, 0), (w, h), (0, h)], src), Image.BICUBIC)
    w, h = im.size
    ox, oy = (float(v) for v in args.utsnitt.split(','))
    side = min(w, h)
    x0 = min(int(ox * w), w - side)
    y0 = min(int(oy * h), h - side)
    out = stylize(im.crop((x0, y0, x0 + side, y0 + side)))
    out.save(args.ut, quality=84, optimize=True)
    print(args.ut)


if __name__ == '__main__':
    main()

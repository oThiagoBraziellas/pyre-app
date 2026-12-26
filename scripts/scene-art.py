"""Cenas do app: as mesmas figuras dos exercícios em situações do dia. O aparelho sai e o objeto entra, com o mesmo traço.
uso: scene-art.py <assets/exercicios> <destino> [cena ...]
Derivado do Workout Guide e do Everkinetic: segue a licença CC BY-SA 4.0. Coordenadas em 512 x 512."""
import math, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.morphology import remove_small_objects
SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
Z, SIDE, PEN = 2, 512, 6  # desenha no dobro e reduz; traço final de 6
# Onde cada figura fica na folha de 512: as coordenadas dos objetos abaixo contam com isto.
AT = {'borboleta-1': (54, 55, 458, 450), 'russo-2': (85, 43, 478, 467), 'caminhada-1': (57, 20, 456, 493), 'ponte-gluteo-3': (20, 147, 492, 369), 'swing-1': (136, 20, 377, 494),
      'abducao-sentada-elastico-3': (96, 20, 326, 494), 'rosca-concentrada-1': (112, 20, 403, 494), 'cardio-3': (175, 21, 335, 494), 'cardio-1': (106, 22, 407, 489), 'agachamento-livre-peso-1': (118, 42, 380, 473), 'abdominal-2': (17, 151, 492, 361)}

def curve(pts, close=False, n=14):
    """Curva que passa por todos os pontos."""
    p = [pts[-1], *pts, pts[0], pts[1]] if close else [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = map(np.array, p[i - 1:i + 3])
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + ([] if close else [tuple(pts[-1])])
def ell(cx, cy, rx, ry, a=0, b=360, rot=0):
    r = math.radians(rot); pts = []
    for t in np.linspace(math.radians(a), math.radians(b), 40):
        x, y = rx * math.cos(t), ry * math.sin(t); pts.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return pts
def turn(pts, cx, cy, deg):
    r = math.radians(deg); return [(cx + (x - cx) * math.cos(r) - (y - cy) * math.sin(r), cy + (x - cx) * math.sin(r) + (y - cy) * math.cos(r)) for x, y in pts]
def box(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

class Art:
    def __init__(s): s.im = Image.new('L', (SIDE * Z, SIDE * Z)); s.d = ImageDraw.Draw(s.im)
    def body(s, name, k=1, x=0, y=0, flip=False, cut=()):
        """Figura ampliada `k` vezes com o canto em (x, y). `cut` apaga antes, nas coordenadas do desenho original."""
        art = Image.open(SRC / f'{name}.webp').convert('RGBA').split()[3]; x0, y0, x1, y1 = AT[name]
        a = Image.new('L', (SIDE * 2, SIDE * 2)); a.paste(art.crop(art.point(lambda v: 255 * (v > 60)).getbbox()).resize(((x1 - x0) * 2, (y1 - y0) * 2), Image.LANCZOS), (x0 * 2, y0 * 2)); d = ImageDraw.Draw(a)
        for c in cut: d.polygon([(px * 2, py * 2) for px, py in c], fill=0)
        if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT)
        side = round(SIDE * Z * k); bone = remove_small_objects(np.asarray(a.resize((side, side), Image.LANCZOS)) > 110, max_size=60)
        full = Image.new('L', s.im.size); full.paste(Image.fromarray((bone * 255).astype('uint8')), (round(x * Z), round(y * Z)))
        s.im.paste(255, mask=full); return s
    def wipe(s, pts): s.d.polygon([(x * Z, y * Z) for x, y in pts], fill=0); return s
    def line(s, *lines, w=PEN):
        for pts in lines:
            q = [(x * Z, y * Z) for x, y in pts]; s.d.line(q, fill=255, width=round(w * Z), joint='curve')
            for x, y in (q[0], q[-1]): r = w * Z / 2; s.d.ellipse((x - r, y - r, x + r, y + r), fill=255)
        return s
    def solid(s, pts): s.wipe(pts); return s.line([*pts, pts[0], pts[1]])
    def fill(s, pts): s.d.polygon([(x * Z, y * Z) for x, y in pts], fill=255); return s

def book(a, i):
    a.solid([(118, 352), *curve([(118, 352), (160, 338), (210, 342), (256, 362)])[1:], *curve([(256, 362), (302, 342), (352, 338), (394, 352)])[1:], (394, 446), *curve([(394, 446), (352, 432), (302, 436), (256, 456)])[1:], *curve([(256, 456), (210, 436), (160, 432), (118, 446)])[1:]])
    a.line([(256, 364), (256, 454)])
    for y in (0, 18, 36): a.line(curve([(140, 368 + y), (180, 360 + y), (232, 372 + y)]), w=3.4)
    for y in (0, 18, 36): a.line(curve([(280, 372 + y), (332, 360 + y), (372, 368 + y)]), w=3.4)
    if i: # a folha virando
        x = 330 if i == 1 else 200
        a.solid([(256, 362), *curve([(256, 362), ((256 + x) / 2, 318), (x, 312)])[1:], (x + (8 if i == 1 else -8), 404), *curve([(x + (8 if i == 1 else -8), 404), ((256 + x) / 2, 412), (256, 454)])[1:]])
def ler(i): a = Art().body('borboleta-1'); book(a, i); return a

def steam(a, x, y, i, h=52):
    for k, dx in enumerate((-26, 0, 26)):
        s = 1 if (i + k) % 2 else -1; u = -6 * ((i + k) % 3)
        a.line(curve([(x + dx, y + u), (x + dx + 8 * s, y - h / 3 + u), (x + dx - 8 * s, y - 2 * h / 3 + u), (x + dx + 5 * s, y - h + u)]), w=4)
def table(a, y, x0=20, x1=492): a.wipe(box(0, y, 512, 512)); a.solid(box(x0, y, x1, y + 20)); a.line([(x0 + 34, y + 20), (x0 + 34, 506)], [(x0 + 52, y + 20), (x0 + 52, 506)], [(x1 - 34, y + 20), (x1 - 34, 506)], [(x1 - 52, y + 20), (x1 - 52, 506)])
def bust(cut=(), nod=0):
    """Pessoa sentada de frente. A cabeça do original é comprida demais: sai e entra uma na proporção das outras cenas."""
    a = Art().body('russo-2', 1.34, 14, -52, cut=[box(274, 225, 512, 512), box(140, 0, 215, 131), *cut])
    a.solid(curve([(252, 30 + nod), (278, 38 + nod), (290, 66 + nod), (286, 100 + nod), (270, 128 + nod), (252, 135 + nod), (234, 128 + nod), (218, 100 + nod), (214, 66 + nod), (226, 38 + nod)], True)); return a
def limb(a, p, q, r0, r1):
    t = math.atan2(q[1] - p[1], q[0] - p[0]); n = (-math.sin(t), math.cos(t))
    side = lambda c, r, k: (c[0] + k * r * n[0], c[1] + k * r * n[1])
    mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); rm = max(r0, r1) * 1.1
    a.wipe([side(p, r0, 1), side(mid, rm, 1), side(q, r1, 1), side(q, r1, -1), side(mid, rm, -1), side(p, r0, -1)])
    a.line(curve([side(p, r0, 1), side(mid, rm, 1), side(q, r1, 1)]), curve([side(p, r0, -1), side(mid, rm, -1), side(q, r1, -1)]))
def arm(a, shoulder, elbow, hand):
    limb(a, shoulder, elbow, 25, 20); a.solid(ell(*elbow, 20, 20)); limb(a, elbow, hand, 20, 13); a.wipe(ell(*elbow, 17, 17)); a.solid(ell(*hand, 17, 15))
def comer(i):
    a = bust(cut=[box(230, 150, 300, 262), box(206, 262, 300, 330)], nod=[3, 0, -1][i])
    table(a, 384)
    a.solid(curve([(166, 384), (176, 362), (252, 354), (328, 362), (338, 384)]) + [(166, 384)])  # prato fundo com comida
    a.solid(curve([(192, 360), (206, 332), (236, 338), (252, 322), (280, 336), (302, 334), (314, 360)])); a.line(curve([(222, 350), (236, 344), (248, 350)]), curve([(268, 352), (282, 344), (294, 350)]), w=3.6)
    elbow, (x, y), tip = [((382, 300), (326, 330), (286, 344)), ((394, 288), (338, 226), (300, 210)), ((396, 256), (312, 146), (270, 116))][i]  # prato, meio do caminho, boca
    a.line(curve([(314, 177), (340, 174), (357, 190)])); arm(a, (338, 202), elbow, (x, y)); a.line([(x - 8, y), tip], w=6)
    if i: a.solid(ell(tip[0], tip[1], 11, 9))
    a.solid([(414, 384), (406, 312), (454, 312), (446, 384)]); a.line([(410, 338), (450, 338)])
    return a

def cozinhar(i):
    a = Art().body('caminhada-1', 1.5, -92, -20, cut=[box(270, 170, 512, 512), box(0, 195, 512, 512)]); a.wipe(box(0, 312, 512, 512))
    a.solid(box(6, 330, 506, 352)); a.line([(24, 352), (24, 506)], [(488, 352), (488, 506)], [(200, 352), (200, 506)], [(24, 430), (200, 430)]); a.solid(ell(118, 392, 13, 13)); a.solid(ell(118, 468, 13, 13))
    a.solid(box(236, 384, 440, 478)); a.line([(262, 402), (414, 402)])
    a.solid([(384, 300), (500, 300), (490, 329), (394, 329)]); a.line([(388, 304), (364, 250)], w=9); a.solid(ell(362, 240, 15, 13))
    h = [0, 62, 104][i]; a.solid(turn(ell(442, 288 - h, 40, 10), 442, 288 - h, [0, -24, 18][i])); steam(a, 442, 268 if i == 0 else 292, i, 34 if i == 0 else 22)
    return a

def dormir(i):
    a = Art().body('ponte-gluteo-3', 0.92, 28, 96)
    a.solid(curve([(20, 350), (34, 322), (92, 330), (120, 352), (112, 384), (44, 392), (18, 376)], True)); a.body('ponte-gluteo-3', 0.92, 28, 96, cut=[box(110, 0, 512, 512), box(0, 320, 512, 512)])
    b = [0, -5, -2][i]
    a.solid([*curve([(212, 432), (206, 372 + b), (232, 326 + b), (290, 300 + b), (344, 232 + b), (396, 232 + b), (434, 330), (486, 372), (490, 432)])]); a.line(curve([(232, 326 + b), (244, 372), (236, 424)]), curve([(344, 250 + b), (326, 320), (330, 380)]), curve([(396, 254 + b), (412, 330), (404, 396)]), w=4)
    a.solid(box(8, 424, 504, 460)); a.line([(28, 460), (28, 496)], [(484, 460), (484, 496)]); a.line([(8, 424), (8, 300)], [(0, 300), (16, 300)])
    for k in range(3):
        s, x, y = 12 + 8 * k, 96 + 42 * k + 6 * i, 262 - 54 * k - 9 * i; a.line([(x, y), (x + s, y), (x, y + s), (x + s, y + s)])
    a.solid(curve([(420, 40), (386, 60), (378, 102), (402, 138), (444, 144), (418, 118), (408, 84)], True))
    for x, y in ((330, 60), (470, 84), (350, 128)): q = 6 + 3 * ((i + x) % 3); a.line([(x - q, y), (x + q, y)], [(x, y - q), (x, y + q)], w=4)
    return a

def beber(i):
    a = Art().body('swing-1', 1, -56, 6, cut=[box(318, 0, 512, 512)])
    t = [40, 58, 52][i]; put = lambda pts: turn(pts, 290, 112, t)
    a.solid(put([(262, 176), (262, 62), (276, 40), (276, 22), (304, 22), (304, 40), (318, 62), (318, 176)])); a.line(put([(276, 34), (304, 34)]))
    a.solid(curve([(256, 102), (282, 96), (298, 104), (298, 124), (280, 132), (256, 126)])); a.line([(282, 109), (297, 109)], [(282, 119), (297, 119)], w=3.4)
    x, y = put([(290, 18)])[0]; top = [276, 252, 226][i]
    a.solid([(x - 34, 190), (x + 40, 190), (x + 32, 306), (x - 26, 306)]); a.line(curve([(x - 30, top), (x - 10, top - 5), (x + 14, top + 4), (x + 36, top)])); a.line(curve([(x, y + 6), (x + 4, y + 40), (x + 3, top - 8)]), w=8)
    a.solid(box(296, 306, 506, 328)); a.line([(318, 328), (318, 494)], [(484, 328), (484, 494)]); return a

def clock(a, x, y, r, m, h):
    a.solid(ell(x, y, r, r))
    for k in range(12): t = math.radians(30 * k); a.line([(x + (r - 12) * math.cos(t), y + (r - 12) * math.sin(t)), (x + (r - (20 if k % 3 == 0 else 15)) * math.cos(t), y + (r - (20 if k % 3 == 0 else 15)) * math.sin(t))], w=3.6)
    for ang, l in ((m, r - 24), (h, r - 38)): t = math.radians(ang - 90); a.line([(x, y), (x + l * math.cos(t), y + l * math.sin(t))])
def esperar(i):
    a = Art().body('abducao-sentada-elastico-3', 1, -70, 4); clock(a, 392, 130, 82, [0, 120, 240][i], [90, 94, 98][i]); return a

def agenda(i):
    a = Art().body('swing-1', 1, -56, 6, cut=[[(318, 0), (512, 0), (512, 512), (318, 512)]])
    a.solid(box(300, 34, 490, 236)); a.line([(300, 78), (490, 78)]); 
    for x in (346, 444): a.solid(box(x - 6, 20, x + 6, 50))
    for k in range(1, 4): a.line([(300 + 47.5 * k, 78), (300 + 47.5 * k, 236)], w=3.4)
    for k in range(1, 3): a.line([(300, 78 + 52.6 * k), (490, 78 + 52.6 * k)], w=3.4)
    for k in range(3 + i):
        cx, cy = 324 + 47.5 * (k % 4), 104 + 52.6 * (k // 4); a.line([(cx - 11, cy - 11), (cx + 11, cy + 11)], [(cx + 11, cy - 11), (cx - 11, cy + 11)], w=5.5)
    y = 112 + [0, 6, 0][i]; a.solid(curve([(258, y - 14), (276, y - 18), (288, y - 8), (288, y + 8), (274, y + 16), (258, y + 12)])); a.line([(284, y + 6), (304, y - 16)], w=7)
    return a

def celular(i):
    a = Art().body('rosca-concentrada-1', 1, 0, 0, cut=[box(166, 176, 306, 242)])
    a.line(curve([(166, 240), (178, 262), (212, 272)]), curve([(306, 150), (312, 200), (262, 210), (232, 214)]), curve([(296, 236), (262, 240), (236, 236)]))
    t = -14; p = turn(box(168, 168, 226, 258), 198, 214, t); a.solid(p); a.line(turn([(190, 178), (206, 178)], 198, 214, t), w=4)
    a.solid(curve([(214, 218), (232, 212), (240, 222), (232, 232), (216, 232)], True))
    a.solid(box(212, 290, 318, 312)); a.line([(232, 312), (226, 470)], [(300, 312), (306, 440)])  # banco entre as pernas
    x, y, w = 24, 60 - 6 * i, 116
    a.solid(curve([(x + 14, y), (x + w - 14, y), (x + w, y + 14), (x + w, y + 54), (x + w - 14, y + 68), (x + 74, y + 68), (x + 88, y + 92), (x + 50, y + 68), (x + 14, y + 68), (x, y + 54), (x, y + 14)], True, 4))
    for k in range(3): r = 7 if k == i else 4.5; a.fill(ell(x + 34 + 24 * k, y + 34, r, r))
    return a

def balanca(i):
    a = Art().body('cardio-3', 0.86, 36, -8, cut=[])
    a.solid([(120, 420), (392, 420), (412, 470), (100, 470)]); a.line([(112, 470), (112, 492)], [(400, 470), (400, 492)]); a.solid(ell(256, 446, 44, 17))
    t = math.radians([-140, -70, -96][i]); a.line([(256, 456), (256 + 30 * math.cos(t), 456 + 20 * math.sin(t))]); return a

def entrar(i):
    a = Art().body('swing-1', 1, -64, 6, cut=[box(318, 0, 512, 512)])
    y = 104 + [0, -5, 3][i]
    c = [turn(p, 340, y, [-8, -12, -5][i]) for p in (box(276, y - 44, 420, y + 44), ell(312, y - 8, 14, 14), curve([(290, y + 28), (312, y + 12), (334, y + 28)]), [(352, y - 18), (400, y - 18)], [(352, y), (400, y)], [(352, y + 18), (382, y + 18)])]
    a.solid(c[0]); a.line(*c[1:]); a.solid(curve([(256, y - 12), (282, y - 18), (290, y - 6), (284, y + 8), (256, y + 14)]))
    for k in range(3):
        if k <= i: a.line(ell(420, y, 34 + 22 * k, 34 + 22 * k, -32, 32), w=4.6)
    return a

def vencer(i):
    a = Art().body('cardio-1', 0.92, 20, 34)
    a.solid(ell(253, 226, 21, 21)); a.line([(238, 212), (222, 160)], [(268, 212), (286, 160)]); a.line([(247, 220), (254, 216), (254, 238)], w=4)
    for k in range(9):
        t = math.radians(200 + 17.5 * k); r0, r1 = 226 + 8 * ((k + i) % 3), 256 + 14 * ((k + i) % 3)
        p = [(256 + r * math.cos(t), 262 + r * math.sin(t)) for r in (r0, r1)]
        if all(4 < q[1] and 6 < q[0] < 506 for q in p): a.line(p)
    return a

def trabalhar(i):
    a = bust(nod=[0, 5, 2][i]); table(a, 384)
    a.solid([(150, 384), (164, 268), (340, 268), (354, 384)]); a.solid(ell(252, 324, 11, 13))
    a.solid([(414, 384), (410, 334), (454, 334), (450, 384)]); a.line(ell(456, 356, 13, 12, -80, 80)); steam(a, 432, 322, i, 34)
    a.line([(40, 376), (98, 376)], [(46, 366), (92, 366)], [(40, 356), (98, 356)], [(40, 356), (40, 384)], [(98, 356), (98, 384)]); return a

def procurar(i):
    a = Art().body('agachamento-livre-peso-1', 0.94, -20, 18); dx = [0, 14, 6][i]
    a.line([(332, 176), (356 + dx, 152)], w=10); a.solid(ell(402 + dx, 108, 62, 62)); a.line(ell(402 + dx, 108, 44, 44, 190, 250), w=4); return a

def folga(i):
    a = Art().body('abdominal-2', 0.96, 10, 60)
    a.line(curve([(0, 416), (180, 419), (512, 415)])); s = [0, 6, 2][i]
    a.solid(ell(404, 92, 38, 38))
    for k in range(8): t = math.radians(45 * k + 8 * i); a.line([(404 + (52 + s) * math.cos(t), 92 + (52 + s) * math.sin(t)), (404 + (68 + s) * math.cos(t), 92 + (68 + s) * math.sin(t))])
    return a

def pulso(i):
    a = Art().body('swing-1', 1, -56, 6, cut=[box(318, 0, 512, 512)]); a.solid(curve([(258, 100), (282, 96), (296, 104), (296, 120), (280, 128), (258, 126)]))
    a.solid(box(206, 88, 240, 132)); a.line([(214, 82), (232, 82)], [(214, 138), (232, 138)], w=8)
    a.solid([(382, 20), (448, 20), (456, 110), (374, 110)]); a.solid([(374, 270), (456, 270), (448, 362), (382, 362)]); a.line([(400, 40), (430, 40)], [(406, 342), (424, 342)], w=4)
    a.solid(curve([(352, 104), (478, 104), (486, 112), (486, 268), (478, 276), (352, 276), (344, 268), (344, 112)], True, 4)); a.line([(494, 170), (494, 206)], w=8); y = 192
    a.line([(358, y), (384, y), (397, y - [30, 52, 20][i]), (415, y + 34), (428, y), (472, y)], w=7)
    return a

SCENES = {f.__name__: f for f in (ler, comer, cozinhar, dormir, beber, esperar, agenda, celular, balanca, entrar, vencer, trabalhar, procurar, folga, pulso)}

def render(name):
    for i in range(3):
        m = np.asarray(SCENES[name](i).im).astype(float)
        # Traço vivo: cada quadro sai levemente torto, como desenho refeito à mão.
        g = np.random.default_rng(i + 7); y, x = np.mgrid[0:m.shape[0], 0:m.shape[1]]
        wob = [gaussian_filter(g.normal(size=m.shape), 34) for _ in range(2)]; wob = [w / np.abs(w).max() * 1.5 * Z for w in wob]
        m = map_coordinates(m, [y + wob[0], x + wob[1]], order=1, mode='constant')
        s = Image.fromarray(m.clip(0, 255).astype('uint8')).resize((SIDE, SIDE), Image.LANCZOS).point(lambda v: round(v / 17) * 17)
        Image.merge('RGBA', [Image.new('L', s.size, 255)] * 3 + [s]).save(OUT / f'{name}-{i + 1}.webp', lossless=True, method=6)
    return name

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as p: print(*p.map(render, sys.argv[3:] or SCENES))

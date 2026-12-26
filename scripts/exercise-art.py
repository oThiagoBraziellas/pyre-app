"""Prepara os desenhos dos exercícios: traço original, só com a espessura média igualada, e corpo alinhado entre as poses.
uso: exercise-art.py <workout-guide/packages/workout-guide/assets> <everkinetic/data> <mapa.json> <destino>
Mapa: chave do app -> pasta do Workout Guide, "pasta#1,2" (só estes quadros) ou "@nome" do Everkinetic. Licença CC BY-SA 4.0.
O quadro 2 às vezes é um contorno grosso sem detalhe: nesses casos fica de fora."""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, shift
from skimage.morphology import remove_small_objects, skeletonize
A, E, MAP, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
SIDE, THUMB, WORK, PAD, STROKE = 640, 192, 960, 33, 8.6
# Miniatura: por padrão o primeiro quadro; nestes o último mostra melhor o exercício.
LAST = {'agachamento', 'agachamento-frontal', 'terra', 'stiff', 'passada'}

# Aqui o corpo inteiro sai do lugar de verdade: iguala o tamanho, mas não a posição.
JUMP = {'burpee', 'cardio', 'corda', 'agachamento-salto', 'salto-caixa', 'salto-patinador', 'joelho-alto'}

def thick(x):
    m = x > 110; return np.mean(distance_transform_edt(m)[skeletonize(m)])

def alpha(f, ink):
    i = Image.open(f)
    if not ink: return np.asarray(i.convert('RGBA'))[..., 3]
    b = Image.new('RGBA', i.size, '#fff'); return 255 - np.asarray(Image.alpha_composite(b, i.convert('RGBA')).convert('L'))

def stroke(gray, width):
    """Engrossa ou afina o traço inteiro pelo mesmo tanto até a mediana dar `width`. A variação do desenho fica. Devolve a borda suave."""
    m = remove_small_objects(gray > 110, max_size=60)
    m = distance_transform_edt(distance_transform_edt(~m) <= 2) > 2  # linha dupla colada vira uma só
    d = distance_transform_edt(m); mid = 2 * np.median(d[skeletonize(m)])
    grow = np.clip((width - mid) / 2, -mid * .25, 6)
    return np.clip(gaussian_filter(d - distance_transform_edt(~m), .8) + grow + 0.5, 0, 1)

def save(line, side, out):
    s = Image.fromarray((line * 255).astype('uint8')).resize((side, side), Image.LANCZOS).point(lambda v: round(v / 17) * 17)
    Image.merge('RGBA', [Image.new('L', s.size, 255)] * 3 + [s]).save(out, lossless=True, method=6)

def zoom(x, k):
    h, w = x.shape; i = Image.fromarray(x).resize((round(w * k), round(h * k)), Image.LANCZOS)
    c = Image.new('L', (w, h)); c.paste(i, ((w - i.width) // 2, (h - i.height) // 2)); return np.asarray(c)

def match(a, b):
    """Quanto os traços coincidem e o deslocamento (até 12%) que melhor encaixa b em a."""
    f = lambda x: gaussian_filter((x > 110).astype('float32'), 2)[::2, ::2]
    fa, fb = f(a), f(b); c = np.fft.fftshift(np.fft.irfft2(np.fft.rfft2(fa) * np.conj(np.fft.rfft2(fb)), fa.shape))
    cy, cx = c.shape[0] // 2, c.shape[1] // 2; r = round(max(c.shape) * .12); near = c[cy - r:cy + r + 1, cx - r:cx + r + 1]
    y, x = np.unravel_index(near.argmax(), near.shape); n = np.sqrt((fa ** 2).sum() * (fb ** 2).sum())
    return near.max() / n, c[cy, cx] / n, (2 * (y - r), 2 * (x - r))

def aligned(a, move):
    """Mesmo tamanho e mesmo lugar em todos os quadros: as partes paradas do corpo ficam paradas."""
    out = [np.pad(a[-1], 60)]
    for x in reversed([np.pad(x, 60) for x in a[:-1]]):
        same = match(out[0], x); best, v = same, x
        for k in (0.9, 0.95, 1 / 0.95, 1 / 0.9):
            z = zoom(x, k); t = match(out[0], z)
            if t[0] > best[0] * 1.08: best, v = t, z
        if move and best[0] > same[1] * 1.08: v = shift(v, best[2], order=1)
        out.insert(0, v)
    return out

def one(item):
    key, src = item
    if src[0] == '@': fs, ink = [E / f'src/images-web/{src[1:]}-{n}.png' for n in (1, 2)], True
    else:
        name, _, only = src.partition('#'); fs, ink = [A / name / f'frame-{n}.png' for n in (only.split(',') if only else (1, 2, 3))], False
    a = [alpha(f, ink) for f in fs]
    h, w = max(x.shape[0] for x in a), max(x.shape[1] for x in a)
    a = [np.pad(x, ((0, h - x.shape[0]), (0, w - x.shape[1]))) for x in a]
    if len(a) == 3 and thick(a[1]) > 1.4 * max(thick(a[0]), thick(a[2])): a = [a[0], a[2]]
    if len(a) > 1: a = aligned(a, key not in JUMP)
    ys, xs = np.where(np.max(a, 0) > 90)  # mesmo recorte nos quadros: o corpo não pula
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    k = (WORK - 2 * PAD) / max(y1 - y0, x1 - x0)
    for n, x in enumerate(a, 1):
        c = np.asarray(Image.fromarray(x[y0:y1, x0:x1].astype('uint8')).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.BICUBIC))
        full = np.zeros((WORK, WORK), 'uint8'); oy, ox = (WORK - c.shape[0]) // 2, (WORK - c.shape[1]) // 2
        full[oy:oy + c.shape[0], ox:ox + c.shape[1]] = c
        save(stroke(full, STROKE), SIDE, OUT / f'{key}-{n}.webp')
        if n == (len(a) if key in LAST else 1): save(stroke(full, STROKE * 1.7), THUMB, OUT / f'{key}-m.webp')
    return key, len(a)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as p: counts = list(p.map(one, json.loads(MAP.read_text()).items()))
    print('// Gerado por scripts/exercise-art.py. Desenhos: Everkinetic e Bryl Lim (Workout Guide), CC BY-SA 4.0, traço igualado pelo PYRE.')
    print("import type { ImageSourcePropType } from 'react-native';\n\nexport const FRAMES = {")
    for k, n in counts: print(f"  '{k}': [" + ', '.join(f"require('../../../assets/exercicios/{k}-{i}.webp')" for i in range(1, n + 1)) + '],')
    print('} satisfies Record<string, ImageSourcePropType[]>;\n\nexport const THUMBS: Record<MoveKey, ImageSourcePropType> = {')
    for k, _ in counts: print(f"  '{k}': require('../../../assets/exercicios/{k}-m.webp'),")
    print('};\n\nexport type MoveKey = keyof typeof FRAMES;')

"""Prepara os desenhos dos exercícios: traço com a mesma espessura em todos os quadros.
uso: exercise-art.py <workout-guide/packages/workout-guide/assets> <everkinetic/data> <mapa.json> <destino>
Mapa: chave do app -> pasta do Workout Guide, "pasta#2" (um quadro só) ou "@nome" do Everkinetic. Licença CC BY-SA 4.0."""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from skimage.morphology import closing, dilation, disk, remove_small_objects, skeletonize
A, E, MAP, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
SIDE, THUMB, WORK, PAD = 512, 192, 1152, 40
# Miniatura: por padrão o primeiro quadro; nestes o último mostra melhor o exercício.
LAST = {'agachamento', 'agachamento-frontal', 'terra', 'stiff', 'passada'}

def alpha(f, ink):
    i = Image.open(f)
    if not ink: return np.asarray(i.convert('RGBA'))[..., 3]
    b = Image.new('RGBA', i.size, '#fff'); return 255 - np.asarray(Image.alpha_composite(b, i.convert('RGBA')).convert('L'))

def save(line, side, out):
    s = Image.fromarray((line * 255).astype('uint8')).resize((side, side), Image.LANCZOS).point(lambda v: round(v / 17) * 17)
    Image.merge('RGBA', [Image.new('L', s.size, 255)] * 3 + [s]).save(out, lossless=True, method=6)

def one(item):
    key, src = item
    if src[0] == '@': fs, ink = [E / f'src/images-web/{src[1:]}-{n}.png' for n in (1, 2)], True
    else:
        name, _, only = src.partition('#'); fs, ink = [A / name / f'frame-{n}.png' for n in ([only] if only else (1, 2, 3))], False
    a = [alpha(f, ink) for f in fs]
    h, w = max(x.shape[0] for x in a), max(x.shape[1] for x in a)
    a = [np.pad(x, ((0, h - x.shape[0]), (0, w - x.shape[1]))) for x in a]
    ys, xs = np.where(np.max(a, 0) > 90)  # mesmo recorte nos quadros: o corpo não pula
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    k = (WORK - 2 * PAD) / max(y1 - y0, x1 - x0)
    for n, x in enumerate(a, 1):
        c = Image.fromarray(x[y0:y1, x0:x1].astype('uint8')).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS)
        m = remove_small_objects(np.asarray(c) > 110, max_size=60)
        full = np.zeros((WORK, WORK), bool); oy, ox = (WORK - m.shape[0]) // 2, (WORK - m.shape[1]) // 2
        full[oy:oy + m.shape[0], ox:ox + m.shape[1]] = m
        bone = skeletonize(closing(full, disk(5)))
        save(dilation(bone, disk(5)), SIDE, OUT / f'{key}-{n}.webp')
        if n == (len(a) if key in LAST else 1): save(dilation(bone, disk(9)), THUMB, OUT / f'{key}-m.webp')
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

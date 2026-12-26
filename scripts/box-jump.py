"""Salto na caixa: o agachamento com salto do Workout Guide (CC BY-SA 4.0) com a caixa desenhada, que a fonte não tem.
uso: box-jump.py <assets/exercicios>  (depois de exercise-art.py, que gera o salto sem caixa)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
D = Path(sys.argv[1]); N = 1024  # desenha no dobro
FRONT, TOP = [(560, 700), (930, 700), (930, 975), (560, 975)], [(560, 700), (620, 610), (985, 610), (930, 700)]
SIDE = [(930, 700), (985, 610), (985, 880), (930, 975)]

def frame(source, feet, x):
    man = Image.open(D / source).convert('RGBA').split()[3]; man = man.crop(man.point(lambda v: 255 * (v > 60)).getbbox())
    k = 0.62 * N / 512; man = man.resize((round(man.width * k), round(man.height * k)), Image.LANCZOS)
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    for face in (FRONT, TOP, SIDE): d.line([*face, face[0], face[1]], fill=255, width=11, joint='curve')
    at = (x - man.width // 2, feet - man.height)
    # o corpo tampa a caixa: apaga a linha atrás dos pés
    hide = man.filter(ImageFilter.MaxFilter(15)); im.paste(0, at, hide); im.paste(255, at, man)
    return im
def save(im, name, side):
    a = im.resize((side, side), Image.LANCZOS); out = Image.new('RGBA', a.size, 'white'); out.putalpha(a); out.save(D / name, quality=90)

side = Image.open(D / 'agachamento-salto-1.webp').width; small = Image.open(D / 'salto-caixa-m.webp').width
shots = [frame('agachamento-salto-3.webp', 975, 270), frame('agachamento-salto-1.webp', 700, 430), frame('agachamento-salto-3.webp', 672, 760)]
for i, im in enumerate(shots): save(im, f'salto-caixa-{i + 1}.webp', side)
# miniatura: só o que tem traço, no centro
art = shots[2].crop(shots[2].getbbox()); mini = Image.new('L', (N, N)); art.thumbnail((940, 940)); k = 940 / max(art.size); art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
mini.paste(art, ((N - art.width) // 2, (N - art.height) // 2)); save(mini.filter(ImageFilter.MaxFilter(7)), 'salto-caixa-m.webp', small)

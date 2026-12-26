// Cenas de scripts/scene-art.py. Derivadas dos desenhos do Everkinetic e de Bryl Lim (Workout Guide), CC BY-SA 4.0, modificadas pelo PYRE.
import type { ImageSourcePropType } from 'react-native';

export const SCENES = {
  ler: [require('../../../assets/cenas/ler-1.webp'), require('../../../assets/cenas/ler-2.webp'), require('../../../assets/cenas/ler-3.webp')],
  comer: [require('../../../assets/cenas/comer-1.webp'), require('../../../assets/cenas/comer-2.webp'), require('../../../assets/cenas/comer-3.webp')],
  cozinhar: [require('../../../assets/cenas/cozinhar-1.webp'), require('../../../assets/cenas/cozinhar-2.webp'), require('../../../assets/cenas/cozinhar-3.webp')],
  dormir: [require('../../../assets/cenas/dormir-1.webp'), require('../../../assets/cenas/dormir-2.webp'), require('../../../assets/cenas/dormir-3.webp')],
  beber: [require('../../../assets/cenas/beber-1.webp'), require('../../../assets/cenas/beber-2.webp'), require('../../../assets/cenas/beber-3.webp')],
  esperar: [require('../../../assets/cenas/esperar-1.webp'), require('../../../assets/cenas/esperar-2.webp'), require('../../../assets/cenas/esperar-3.webp')],
  agenda: [require('../../../assets/cenas/agenda-1.webp'), require('../../../assets/cenas/agenda-2.webp'), require('../../../assets/cenas/agenda-3.webp')],
  celular: [require('../../../assets/cenas/celular-1.webp'), require('../../../assets/cenas/celular-2.webp'), require('../../../assets/cenas/celular-3.webp')],
  balanca: [require('../../../assets/cenas/balanca-1.webp'), require('../../../assets/cenas/balanca-2.webp'), require('../../../assets/cenas/balanca-3.webp')],
  entrar: [require('../../../assets/cenas/entrar-1.webp'), require('../../../assets/cenas/entrar-2.webp'), require('../../../assets/cenas/entrar-3.webp')],
  vencer: [require('../../../assets/cenas/vencer-1.webp'), require('../../../assets/cenas/vencer-2.webp'), require('../../../assets/cenas/vencer-3.webp')],
  trabalhar: [require('../../../assets/cenas/trabalhar-1.webp'), require('../../../assets/cenas/trabalhar-2.webp'), require('../../../assets/cenas/trabalhar-3.webp')],
  procurar: [require('../../../assets/cenas/procurar-1.webp'), require('../../../assets/cenas/procurar-2.webp'), require('../../../assets/cenas/procurar-3.webp')],
  folga: [require('../../../assets/cenas/folga-1.webp'), require('../../../assets/cenas/folga-2.webp'), require('../../../assets/cenas/folga-3.webp')],
  pulso: [require('../../../assets/cenas/pulso-1.webp'), require('../../../assets/cenas/pulso-2.webp'), require('../../../assets/cenas/pulso-3.webp')],
} satisfies Record<string, ImageSourcePropType[]>;

export type SceneKey = keyof typeof SCENES;

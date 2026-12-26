import type { Photo } from '@/integration/social';

export type Picked = Photo & { uri: string; ratio: number };
/** Abre a câmera ou a galeria e devolve um JPEG pequeno. A regravação também tira os dados de local da foto. */
export async function pickPhoto(source: 'camera' | 'galeria', max = 1280): Promise<Picked | null> {
  const picker = await import('expo-image-picker');
  if (source === 'camera') {
    const perm = await picker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Sem permissão para a câmera. Libere nas configurações do aparelho ou use a galeria.');
  }
  const res = await (source === 'camera' ? picker.launchCameraAsync : picker.launchImageLibraryAsync)({ quality: 1, mediaTypes: ['images'] });
  const a = res.canceled ? undefined : res.assets[0];
  if (!a) return null;
  const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
  for (const [side, compress] of [[max, 0.72], [960, 0.55]] as const) {
    const resize = a.width > a.height ? { width: Math.min(a.width || side, side) } : { height: Math.min(a.height || side, side) };
    const small = await manipulateAsync(a.uri, [{ resize }], { compress, format: SaveFormat.JPEG, base64: true });
    if (small.base64 && small.base64.length * 0.75 < 1_450_000) return { base64: small.base64.replace(/^data:[^,]+,/, ''), uri: small.uri, ratio: small.width / small.height };
  }
  throw new Error('Essa foto ficou grande demais. Escolha outra.');
}

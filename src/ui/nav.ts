import { router } from 'expo-router';

/** Volta uma tela; se a tela foi aberta direto por link (sem histórico), vai para o destino indicado. */
export function goBack(fallback: Parameters<typeof router.replace>[0] = '/inicio') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

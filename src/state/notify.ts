// Aviso local do fim do descanso e do foco: continua valendo com a tela bloqueada.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'cronometro';

/** Agenda o aviso `id`, trocando o anterior. `at` nulo só cancela. */
export async function alertAt(id: string, at: number | null, title = '', body = '') {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
    if (at === null || at - Date.now() < 1000) return;
    if (!(await Notifications.requestPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Cronômetro', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 300, 150, 300] });
    }
    await Notifications.scheduleNotificationAsync({
      identifier: id, content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  } catch { /* sem permissão ou no Expo Go: o cronômetro na tela continua certo */ }
}

/** Aviso que repete todo dia no minuto `min` do dia. `null` cancela. Só pede permissão quando a pessoa liga um lembrete. */
export async function dailyAt(id: string, min: number | null, title = '', body = '') {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
    if (min === null || !(await Notifications.requestPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('lembretes', { name: 'Lembretes', importance: Notifications.AndroidImportance.DEFAULT });
    await Notifications.scheduleNotificationAsync({
      identifier: id, content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(min / 60), minute: min % 60, channelId: 'lembretes' },
    });
  } catch { /* sem permissão: o app segue igual */ }
}

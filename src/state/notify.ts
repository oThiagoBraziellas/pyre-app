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

/** Aviso que repete no minuto `min`, todo dia ou só nos `days` (0 é domingo). `null` cancela. Só pede permissão quando a pessoa liga um lembrete. */
export async function dailyAt(id: string, min: number | null, title = '', body = '', days?: number[]) {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
    for (let d = 0; d < 7; d++) await Notifications.cancelScheduledNotificationAsync(`${id}-${d}`);
    if (min === null || !(await Notifications.requestPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('lembretes', { name: 'Lembretes', importance: Notifications.AndroidImportance.DEFAULT });
    const at = { hour: Math.floor(min / 60), minute: min % 60, channelId: 'lembretes' }; const content = { title, body };
    if (!days || days.length === 7) return void await Notifications.scheduleNotificationAsync({ identifier: id, content, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, ...at } });
    for (const d of days) await Notifications.scheduleNotificationAsync({ identifier: `${id}-${d}`, content, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: d + 1, ...at } });
  } catch { /* sem permissão: o app segue igual */ }
}

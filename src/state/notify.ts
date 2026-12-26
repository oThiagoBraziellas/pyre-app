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

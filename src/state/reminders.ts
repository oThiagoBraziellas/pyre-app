import { useEffect } from 'react';
import { hm } from './time';
import { dailyAt } from './notify';
import { useStore } from './store';

const WATER = [10 * 60, 14 * 60, 17 * 60];

/** Mantém os lembretes do sistema iguais às preferências. Sair da conta cancela todos. */
export function useReminders() {
  const on = useStore((s) => s.data.settings.main?.reminders);
  const bed = useStore((s) => s.data.settings.main?.bedtimeMin ?? 1380);
  const study = useStore((s) => s.data.profile.me?.studyTimeMin ?? 1200);
  const { sono = false, estudo = false, agua = false } = on ?? {};
  useEffect(() => { void dailyAt('lembrete-sono', sono ? (bed - 45 + 1440) % 1440 : null, 'Hora de desacelerar', `Luz baixa e tela longe. Cama às ${hm(bed)}.`); }, [sono, bed]);
  useEffect(() => { void dailyAt('lembrete-estudo', estudo ? study : null, 'Hora de estudar', 'Vinte e cinco minutos já contam.'); }, [estudo, study]);
  useEffect(() => { WATER.forEach((min, i) => void dailyAt(`lembrete-agua-${i}`, agua ? min : null, 'Água', 'Um copo agora e a anilha sobe.')); }, [agua]);
}

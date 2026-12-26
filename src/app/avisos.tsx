import React from 'react';
import { router } from 'expo-router';
import { isDue } from '@/engines';
import { useList, useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Screen, TopBar } from '@/ui/components';
import { useDayPlan, useNow } from '@/ui/hooks';
import { LinkRow } from '@/ui/layout/Hub';
import { PyreEmpty } from '@/ui/mascot';

export default function Avisos() {
  const { date, min } = useNow();
  const blocks = useDayPlan(date)?.blocks.filter(b => b.status === 'pendente') ?? [];
  const modules = useStore(s => s.data.settings.main?.modules);
  const pending = useList('cards').filter(c => isDue(c, Date.now())).length;
  const due = modules?.estudos ? pending : 0;
  const late = blocks.filter(b => b.start + b.durationMin <= min);
  const next = blocks.find(b => b.start > min);
  return <Screen>
    <TopBar scene="celular" title="Avisos" onBack={() => router.canGoBack() ? router.back() : router.replace('/hoje')} />
        {next && <LinkRow title={next.title.replace(' — ', ' · ')} note={'Próximo horário · ' + hm(next.start)} icon="time-outline" to="/hoje" />}
    {due > 0 && <LinkRow title={due + ' cartões para revisar'} icon="book-outline" to="/estudos/revisao" />}
    {!!late.length && <LinkRow title={'Em atraso · ' + late.length} note={late.map(b => b.title.replace(' — ', ' · ')).join(', ')} icon="calendar-outline" to="/replan" />}
    {!late.length && !due && !next && <PyreEmpty move="folga">Tudo em dia. Nenhum aviso agora.</PyreEmpty>}
  </Screen>;
}

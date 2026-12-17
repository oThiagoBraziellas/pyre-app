import React from 'react';
import { useStore } from '@/state/store';
import { Hub, LinkRow } from '@/ui/layout/Hub';

export default function Mais() {
  const modules = useStore(s => s.data.settings.main?.modules);
  return <Hub title="Mais" main={<>
    <LinkRow title="Assistente" note="Rever o dia ou ajustar um plano" icon="chatbubble-ellipses-outline" to="/assistente" />
    <LinkRow title="Planejamento" note="Tarefas e hábitos" icon="list-outline" to="/planejamento" />
    {modules?.estudos && <LinkRow title="Estudos" icon="book-outline" to="/estudos" />}
    {modules?.sono && <LinkRow title="Sono e recuperação" icon="moon-outline" to="/sono" />}
    {(modules?.treino || modules?.dieta || modules?.sono) && <LinkRow title="Corpo" icon="pulse-outline" to="/performance" />}
    <LinkRow title="Evolução" icon="stats-chart-outline" to="/evolucao" />
  </>} detail={<>
    <LinkRow title="Avisos" icon="notifications-outline" to="/avisos" />
    <LinkRow title="Perfil e módulos" icon="options-outline" to="/perfil" />
    <LinkRow title="Conta" icon="person-circle-outline" to="/conta" />
    <LinkRow title="Privacidade" icon="lock-closed-outline" to="/privacidade" />
  </>} />;
}

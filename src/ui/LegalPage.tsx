import React from 'react';
import { router } from 'expo-router';
import { Gap, IconButton, Muted, Row, Screen, Txt } from '@/ui/components';

export type Section = [string, string[]];

export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <Screen footer={<Row><IconButton name="chevron-back" label="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} /></Row>}>
      <Gap h={16} />
      <Txt size={26} weight="bold" accessibilityRole="header">{title}</Txt>
      <Gap h={6} />
      <Muted size={13}>Atualizado em {updated}</Muted>
      {sections.map(([h, ps]) => (
        <React.Fragment key={h}>
          <Gap h={22} />
          <Txt size={17} weight="bold" accessibilityRole="header">{h}</Txt>
          {ps.map((p, i) => <Txt key={i} size={15} style={{ marginTop: 8, lineHeight: 22 }}>{p}</Txt>)}
        </React.Fragment>
      ))}
      <Gap h={30} />
    </Screen>
  );
}

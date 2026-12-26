import React from 'react';
import { router } from 'expo-router';
import { Gap, Screen, TopBar, Txt } from '@/ui/components';

export type Section = [string, string[]];

export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <Screen>
      <TopBar scene="ler" title={title} note={`Atualizado em ${updated}`} onBack={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} />
      {sections.map(([h, ps]) => (
        <React.Fragment key={h}>
          <Gap h={22} />
          <Txt size={17} weight="semibold" accessibilityRole="header">{h}</Txt>
          {ps.map((p, i) => <Txt key={i} size={15} style={{ marginTop: 8, lineHeight: 22 }}>{p}</Txt>)}
        </React.Fragment>
      ))}
      <Gap h={30} />
    </Screen>
  );
}

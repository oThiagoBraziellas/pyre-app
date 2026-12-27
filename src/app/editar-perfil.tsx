import React, { useState } from 'react';
import type { Profile } from '@/state/models';
import { savePrefs } from '@/state/prefs';
import { useStore } from '@/state/store';
import { Button, Field, Gap, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { LinkRow } from '@/ui/layout/Hub';
import { goBack } from '@/ui/nav';
import { Choices } from '@/ui/settings';
import { useSocial } from '@/ui/social/state';
import { colors } from '@/ui/theme';

const SEX: [NonNullable<Profile['sex']>, string][] = [['F', 'Feminino'], ['M', 'Masculino']];

export default function EditarPerfil() {
  const profile = useStore((s) => s.data.profile.me);
  const on = useStore((s) => s.data.settings.main?.modules);
  const inside = useSocial((s) => s.status === 'dentro');
  const toast = useStore((s) => s.showToast);
  const [name, setName] = useState(profile?.name ?? '');
  const [age, setAge] = useState(profile ? String(profile.ageYears) : '');
  const [height, setHeight] = useState(profile?.bodyKnown !== false && profile?.heightCm ? String(profile.heightCm) : '');
  const [sex, setSex] = useState(profile?.sex);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(''); const [failed, setFailed] = useState(false);
  if (!profile || !on) return null;
  const physical = on.treino || on.dieta;
  const back = () => goBack('/perfil');
  const save = async () => {
    const years = Number(age); const cm = Number(height.replace(',', '.'));
    setFailed(false);
    if (!name.trim()) return setError('Escreva seu nome.');
    if (!(Number.isInteger(years) && years >= 18 && years <= 100)) return setError('O PYRE é para maiores de 18 anos. Informe a idade em anos completos.');
    if (height.trim() && !(cm >= 120 && cm <= 230)) return setError('Informe a altura em centímetros, de 120 a 230.');
    setBusy(true); setError('');
    try {
      await savePrefs({ profile: { name: name.trim().slice(0, 60), ageYears: years, ...(physical ? { sex, ...(height.trim() ? { heightCm: cm, bodyKnown: !!profile.weightKg } : null) } : null) } });
      toast('Perfil salvo.'); back();
    } catch { setFailed(true); setError('Não deu para salvar. Suas mudanças continuam aqui.'); } finally { setBusy(false); }
  };
  return <Screen>
    <TopBar title="Editar perfil" onBack={back} />
    <Muted size={14}>Nome</Muted><Gap h={6} /><Field label="Nome" value={name} onChangeText={setName} words maxLength={60} /><Gap h={16} />
    <Muted size={14}>Idade</Muted><Gap h={6} /><Field label="Idade em anos" value={age} onChangeText={setAge} keyboardType="numeric" maxLength={3} /><Gap h={16} />
    {physical ? <>
      <Muted size={14}>Altura (cm)</Muted><Gap h={6} /><Field label="Altura em centímetros" value={height} onChangeText={setHeight} keyboardType="numeric" maxLength={5} /><Gap h={16} />
      <Muted size={14}>Sexo usado na estimativa de energia</Muted><Gap h={6} /><Choices items={SEX} value={sex ?? 'F'} onChange={setSex} />
      <Muted size={13} style={{ marginTop: 10 }}>Suas metas não mudam sozinhas. Para recalcular, abra Metas diárias em Áreas e metas.</Muted><Gap h={16} />
    </> : null}
    {error ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginBottom: 12 }}>{error}</Txt> : null}
    <Row style={{ gap: 10 }}><Button title="Cancelar" variant="outline" flex disabled={busy} onPress={back} /><Button title={failed ? 'Tentar de novo' : 'Salvar'} flex loading={busy} onPress={() => void save()} /></Row>
    <Gap h={18} />
    {inside ? <LinkRow icon="people-outline" title="Perfil na comunidade" note="Foto, @ e apresentação" to="/perfil-social" /> : null}
  </Screen>;
}

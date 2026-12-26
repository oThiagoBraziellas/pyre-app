import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { nutrientsOf } from '@/engines';
import type { FoodPortion } from '@/engines/types';
import { findProduct } from '@/integration/products';
import { fmtInt } from '@/state/time';
import { Button, Card, Field, Gap, IconButton, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { PyreSays } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { radius } from '@/ui/theme';

export default function Codigo() {
  const { meal } = useLocalSearchParams<{ meal?: string }>();
  const [permission, ask] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [found, setFound] = useState<FoodPortion | null>(null);
  const reading = useRef(false);

  const look = async (value: string) => {
    if (reading.current) return;
    reading.current = true; setBusy(true); setError(''); setCode(value);
    try { setFound(await findProduct(value.trim())); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não deu para consultar o código.'); }
    finally { setBusy(false); reading.current = false; }
  };
  const n = found && nutrientsOf([found]);
  const grams = (d: number) => found && setFound({ ...found, grams: Math.min(2000, Math.max(5, found.grams + d)) });

  return (
    <Screen footer={found ? <Button title="Usar na refeição" onPress={() => router.dismissTo({ pathname: '/dieta/registrar', params: { meal: meal ?? '', product: JSON.stringify(found), at: String(Date.now()) } })} /> : undefined}>
      <TopBar scene="procurar" title="Código de barras" onBack={() => goBack('/dieta')} />
      {found && n ? <>
        <Card><Txt size={24} weight="bold">{found.food.name}</Txt><Muted num style={{ marginTop: 6 }}>{fmtInt(found.food.kcal)} kcal em 100 g</Muted>
          <Row style={{ justifyContent: 'center', gap: 14, marginVertical: 22 }}>
            <IconButton name="remove" label="Menos 10 gramas" onPress={() => grams(-10)} /><Txt size={44} weight="bold" num>{fmtInt(found.grams)} g</Txt><IconButton name="add" label="Mais 10 gramas" onPress={() => grams(10)} />
          </Row>
          <Txt center num size={18} weight="semibold">{fmtInt(n.kcal)} kcal</Txt><Muted center num>{Math.round(n.proteinG)} g de proteína · {Math.round(n.carbsG)} g de carboidrato · {Math.round(n.fatG)} g de gordura</Muted>
        </Card>
        <Muted size={13} style={{ marginTop: 12 }}>Dados do Open Food Facts, preenchidos por voluntários. Confira com o rótulo.</Muted>
        <Button title="Ler outro" variant="ghost" style={{ marginTop: 14 }} onPress={() => { setFound(null); setCode(''); }} />
      </> : <>
        {permission?.granted ? <View style={{ height: 280, borderRadius: radius.lg, overflow: 'hidden' }}>
          <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={busy || error ? undefined : ({ data }) => void look(data)} />
        </View> : <PyreSays mood="curioso" note={permission && !permission.canAskAgain ? 'A câmera está bloqueada. Libere nas configurações do aparelho ou digite o número.' : 'Aponte para o código da embalagem ou digite o número.'}>Me mostre o código</PyreSays>}
        {permission && !permission.granted && permission.canAskAgain ? <Button title="Abrir a câmera" icon="camera" style={{ marginTop: 14 }} onPress={() => void ask()} /> : null}
        <Section title="Digitar o número" />
        <Field label="Número do código" value={code} onChangeText={(v) => { setCode(v.replace(/\D/g, '').slice(0, 14)); setError(''); }} placeholder="Ex.: 7891000100103" keyboardType="numeric" />
        <Gap /><Button title="Buscar produto" variant="outline" loading={busy} disabled={code.length < 8} onPress={() => void look(code)} />
        {error ? <PyreSays mood="pensando" note={error} style={{ marginTop: 14 }}>Não achei esse</PyreSays> : null}
      </>}
    </Screen>
  );
}

import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AT_HOME, EQUIPS, EXERCISES, type CatalogExercise } from '@/state/catalog';
import { getMeta, setMeta } from '@/state/db';
import { useStore } from '@/state/store';
import { Button, Chip, Field, Gap, Icon, IconButton, Muted, Row, Txt } from './components';
import { ExerciseThumb } from './figure';
import { PyreEmpty } from './mascot';
import { colors } from './theme';

const groups = ['Todos', 'Favoritos', ...new Set(EXERCISES.map(e => e.muscle))];
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const PAGE = 24;
const HOME = 'Em casa, sem nada';

/** Com `onAdd` escolhe um exercício; sem, abre a página dele. */
export function ExerciseLibrary({ onAdd, muscle = 'Todos' }: { onAdd?: (exercise: CatalogExercise) => void; /** grupo já filtrado ao abrir */ muscle?: string }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(muscle);
  const [equip, setEquip] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [favorites, setFavorites] = useState<string[]>([]);
  const owner = useStore(s => s.auth?.userId ?? 'offline');
  const toast = useStore(s => s.showToast);
  const key = 'exercise-favorites:' + owner;
  useEffect(() => {
    let mounted = true;
    getMeta(key).then(raw => { if (mounted) setFavorites(raw?.split(',').filter(Boolean) ?? []); })
      .catch(() => toast('Não foi possível abrir os favoritos.'));
    return () => { mounted = false; };
  }, [key, toast]);
  useEffect(() => setShown(PAGE), [query, group, equip]);
  const toggle = async (id: string) => {
    const updated = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
    try { await setMeta(key, updated.join(',')); setFavorites(updated); }
    catch { toast('Não foi possível salvar os favoritos.'); }
  };
  const words = normalize(query).split(/\s+/);
  const found = EXERCISES.filter(e =>
    (group === 'Todos' || group === e.muscle || (group === 'Favoritos' && favorites.includes(e.key))) && (!equip || (equip === HOME ? AT_HOME.has(e.key) : equip === e.equip)) &&
    words.every(w => normalize(`${e.name} ${e.muscle} ${e.equip}`).includes(w)));
  const chips = (list: string[], value: string, onChange: (v: string) => void) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, minHeight: 42 }}>
      <Row style={{ gap: 6 }}>{list.map(g => <Chip key={g} label={g} active={value === g} onPress={() => onChange(g)} />)}</Row>
    </ScrollView>
  );
  return (
    <View style={{ flexShrink: 1 }}>
      <Field label="Buscar exercício, músculo ou aparelho" placeholder="Exercício ou músculo" value={query} onChangeText={setQuery} />
      <Gap h={10} />
      {chips(groups, group, setGroup)}
      {chips([HOME, ...EQUIPS], equip, v => setEquip(v === equip ? '' : v))}
      <Muted size={13} num style={{ marginTop: 4 }}>{found.length} {found.length === 1 ? 'exercício' : 'exercícios'}</Muted>
      <ScrollView style={onAdd ? { maxHeight: 380 } : undefined} keyboardShouldPersistTaps="handled">
        {!found.length && <PyreEmpty move="procurar">Nenhum exercício neste filtro.</PyreEmpty>}
        {found.slice(0, shown).map(e => {
          const starred = favorites.includes(e.key);
          return (
            <Row key={e.key} style={{ gap: 6, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 8 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={e.name} style={{ flex: 1 }} onPress={() => onAdd ? onAdd(e) : router.push(`/treino/exercicio/${e.key}`)}>
                <Row style={{ gap: 12 }}>
                  <ExerciseThumb name={e.name} size={72} />
                  <View style={{ flex: 1 }}><Txt size={16} weight="semibold">{e.name}</Txt><Muted size={13}>{e.muscle} · {e.equip}</Muted></View>
                  {onAdd ? <Icon name="add-circle-outline" /> : null}
                </Row>
              </Pressable>
              <IconButton name={starred ? 'star' : 'star-outline'} color={starred ? colors.accentSoft : colors.textDim} label={(starred ? 'Desfavoritar ' : 'Favoritar ') + e.name} onPress={() => toggle(e.key)} />
            </Row>
          );
        })}
        {found.length > shown ? <Button title="Ver mais" variant="ghost" style={{ marginVertical: 14 }} onPress={() => setShown(shown + PAGE)} /> : null}
      </ScrollView>
    </View>
  );
}

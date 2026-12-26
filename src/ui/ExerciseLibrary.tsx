import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { EXERCISES, type CatalogExercise } from '@/state/catalog';
import { getMeta, setMeta } from '@/state/db';
import { useList, useStore } from '@/state/store';
import { fmt1 } from '@/state/time';
import { Chip, Field, Gap, Icon, IconButton, Muted, Row, Txt } from './components';
import { ExerciseDemonstration, Mannequin } from './Mannequin';
import { colors } from './theme';

const groups = ['Todos', 'Favoritos', ...new Set(EXERCISES.map(e => e.muscle))];
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function ExerciseLibrary({ onAdd }: { onAdd?: (exercise: CatalogExercise) => void }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('Todos');
  const [selected, setSelected] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const sessions = useList('sessions');
  const owner = useStore(s => s.auth?.userId ?? 'offline');
  const toast = useStore(s => s.showToast);
  const key = 'exercise-favorites:' + owner;
  useEffect(() => {
    let mounted = true;
    getMeta(key).then(raw => { if (mounted) setFavorites(raw?.split(',').filter(Boolean) ?? []); })
      .catch(() => toast('Não foi possível abrir os favoritos.'));
    return () => { mounted = false; };
  }, [key, toast]);
  const toggle = async (id: string) => {
    const updated = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
    try { await setMeta(key, updated.join(',')); setFavorites(updated); }
    catch { toast('Não foi possível salvar os favoritos.'); }
  };
  const found = EXERCISES.filter(e =>
    (group === 'Todos' || group === e.muscle || (group === 'Favoritos' && favorites.includes(e.key))) &&
    normalize(e.name + ' ' + e.muscle).includes(normalize(query)));
  return (
    <View style={{ flexShrink: 1 }}>
      <Field placeholder="Buscar exercício ou músculo" value={query} onChangeText={setQuery} />
      <Gap h={10} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, minHeight: 42 }}>
        <Row style={{ gap: 6 }}>{groups.map(g => <Chip key={g} label={g} active={group === g} onPress={() => setGroup(g)} />)}</Row>
      </ScrollView>
      <ScrollView style={onAdd ? { maxHeight: 380 } : undefined} keyboardShouldPersistTaps="handled">
        {!found.length && <Muted style={{ paddingVertical: 18 }}>Nenhum exercício neste filtro.</Muted>}
        {found.map(e => {
          const open = selected === e.key;
          const starred = favorites.includes(e.key);
          const history = open ? sessions.filter(s => s.endedAt && s.sets.some(x => x.done && x.name === e.name)).sort((a,b) => b.startedAt - a.startedAt).slice(0, 3) : [];
          return (
            <View key={e.key} style={{ borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 8 }}>
              <Row style={{ gap: 6 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={e.name} accessibilityState={{ expanded: open }}
                  style={{ flex: 1 }} onPress={() => onAdd ? onAdd(e) : setSelected(open ? '' : e.key)}>
                  <Row style={{ gap: 10 }}>
                    <Mannequin k={e.mannequin} size={48} />
                    <View style={{ flex: 1 }}><Txt weight="semibold">{e.name}</Txt><Muted size={13}>{e.muscle}</Muted></View>
                    <Icon name={onAdd ? 'add-circle-outline' : open ? 'chevron-up' : 'chevron-down'} size={18} />
                  </Row>
                </Pressable>
                <IconButton name={starred ? 'star' : 'star-outline'} color={starred ? colors.text : colors.textDim} label={(starred ? 'Desfavoritar ' : 'Favoritar ') + e.name} onPress={() => toggle(e.key)} />
              </Row>
              {open && <View style={{ paddingVertical: 12, gap: 8 }}>
                <ExerciseDemonstration name={e.name} />
                <Txt weight="semibold">Últimos registros</Txt>
                {!history.length && <Muted>Sem séries concluídas.</Muted>}
                {history.map(s => (
                  <Muted key={s.id} num>{s.date.split('-').reverse().join('/')} · {s.sets.filter(x => x.name === e.name && x.done)
                    .map(x => (x.weightKg ? fmt1(x.weightKg) + ' kg' : 'PC') + ' × ' + x.reps).join(' · ')}</Muted>
                ))}
              </View>}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

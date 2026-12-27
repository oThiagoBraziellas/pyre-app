// Ponte com o relógio: publica o estado do treino e aplica o que a pessoa tocou no pulso.
import { AppState } from 'react-native';
import relogio from '../../modules/pyre-relogio';
import { applyWatchEvent, parseWatchEvent, watchState, type WatchEvent, type WatchSession } from '@/engines/watch';
import { exerciseByName } from '@/state/catalog';
import { getMeta, setMeta } from '@/state/db';
import { saveAll, useStore } from '@/state/store';
import { todayISO } from '@/state/time';

const META = 'relogio_feitos';
/** Um treino inteiro sem o celular por perto ainda cabe aqui. */
const MAX_FEITOS = 200;
/** Treino esquecido aberto em outro dia não ocupa o pulso. */
const MAX_OPEN_MS = 12 * 3600000;

/** Chamar uma vez, depois do `init` da store. Sem o módulo nativo (web, Expo Go) não faz nada. */
export function startWatch(): () => void {
  const native = relogio;
  if (!native) return () => {};
  let feitos: string[] | null = null;
  let sent = '';
  let queue = Promise.resolve();

  const publish = async () => {
    const { sessions, blocks } = useStore.getState().data;
    const now = Date.now();
    const open = Object.values(sessions).filter((s) => !s.endedAt && s.sets.length && now - s.startedAt < MAX_OPEN_MS).sort((a, b) => b.startedAt - a.startedAt)[0];
    const today = blocks[todayISO()]?.blocks.find((b) => b.kind === 'treino' && b.status === 'pendente')?.title ?? null;
    const json = JSON.stringify(watchState(open as WatchSession | undefined, today, feitos!, now, (name) => exerciseByName(name)?.unit));
    if (json === sent) return;
    await native.setState(json);
    sent = json;
  };

  const sync = async () => {
    feitos ??= JSON.parse((await getMeta(META)) ?? '[]') as string[];
    const events = (await native.drain()).map(parseWatchEvent).filter((e): e is WatchEvent => !!e).sort((a, b) => a.at - b.at);
    for (const event of events) {
      if (feitos.includes(event.id)) continue;
      const { data } = useStore.getState();
      const session = data.sessions[event.sessionId];
      const next = session && applyWatchEvent(session, event, Date.now());
      if (next && next !== session) await saveAll([{ c: 'sessions', item: next }]);
      feitos = [...feitos, event.id].slice(-MAX_FEITOS);
      await setMeta(META, JSON.stringify(feitos));
    }
    // O relógio só esquece um evento depois de ver o id em `feitos`: publica antes de confirmar.
    await publish();
    if (events.length) await native.ack(events.map((e) => e.id));
  };

  const run = () => { queue = queue.then(sync).catch((e) => console.warn('Relógio', e)); };
  const stops = [
    native.addListener('onEvento', run),
    AppState.addEventListener('change', (s) => { if (s === 'active') run(); }),
  ];
  const unsubscribe = useStore.subscribe((s, before) => {
    if (s.data.sessions !== before.data.sessions || s.data.blocks !== before.data.blocks) run();
  });
  run();
  return () => { unsubscribe(); stops.forEach((s) => s.remove()); };
}

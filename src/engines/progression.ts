const levels = ['Faísca', 'Ignição', 'Chama', 'Brasa', 'Fusão', 'Ápice', 'Pyre'];
export function progression(days: string[][]) {
  // Uma participação por área e dia. Sessões extras não rendem pontos.
  const byArea = days.map(entries => new Set(entries).size * 10);
  const xp = byArea.reduce((a,b) => a + b, 0);
  const index = Math.min(levels.length - 1, Math.floor(xp / 100));
  return { xp, level: levels[index], next: levels[index + 1], byArea };
}

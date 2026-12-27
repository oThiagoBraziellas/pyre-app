// No navegador cada tela é um arquivo à parte. Buscar as do dia a dia com internet
// deixa a pessoa continuar registrando se a conexão cair com o app aberto.
type Lazy = { (id: string): Promise<unknown>; keys(): string[] };
const screens = (require as unknown as { context(dir: string, deep: boolean, match: RegExp, mode: 'lazy'): Lazy }).context('../app', true, /^\.\/(\(tabs\)\/(?!_)|configuracoes\/|estudos\/|treino\/(sessao|resumo|ficha)\/|dieta\/(registrar|plano|taco)|(agenda|conta|avisos|notificacoes|conexoes|editar-perfil|replan|cerebro|busca|medidas|progresso)\.tsx).*$/, 'lazy');

export function preloadScreens() {
  const list = screens.keys();
  // Uma por vez, sem disputar a rede com a tela que a pessoa abriu.
  const next = () => { const key = list.shift(); if (key && navigator.onLine) void screens(key).catch(() => {}).then(() => setTimeout(next, 30)); };
  setTimeout(next, 1500);
}

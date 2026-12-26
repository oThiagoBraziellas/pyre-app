# PYRE 2.0 · progresso

Atualizado em 14/12/2026. Base `main` 0017c46, mudanças ainda sem commit.

## Fases

| Fase | Status | O que existe |
|---|---|---|
| 1. Auditoria | Feita | `docs/audit-pyre.md` |
| 2. Design system e movimento | Feita | `src/ui/tokens`, `src/ui/motion` (respeita movimento reduzido), `src/ui/Timeline.tsx`, `docs/design-system.md` |
| 3. Navegação e layout responsivo | Feita | 5 destinos (`src/ui/navigation/destinations.ts`), barra lateral recolhível no desktop (`WebShell`), Ctrl/Cmd+K abre a busca, `src/ui/layout/Hub.tsx` e `Columns.tsx` |
| 4. Onboarding e personalização | Feita | chat com escolha de módulos, perguntas condicionais, rascunho salvo no SQLite (`setup.v2`), prévia da rotina editável, sem matérias de exemplo |
| 5. Home e dia | Feita | nota do dia sem inventar valor quando faltam dados (`src/engines/daily.ts`), linha do tempo, replanejamento |
| 6. Treino e biblioteca | Adiantada | biblioteca (`/treino/biblioteca`), poses do ZIP revistas, aviso quando não há demonstração confiável |
| 9. PYRE AI | Adiantada | `src/engines/assistant.ts` local: só registra água sem confirmar, no modo Autônomo; refeição e estudo pedem confirmação |
| 7, 8, 10 a 14 | Não começadas | |

## Testes executados (14/12/2026)

- `npm run typecheck`: sem erros.
- `npx jest`: 24 suítes, 144 testes aprovados.
- Ponta a ponta no navegador: cadastro completo, os 5 destinos, hábito que continua salvo depois de recarregar, nenhuma rolagem lateral em 375, 390, 430, 768, 1024, 1366, 1440 e 1920 px, Ctrl+K. Capturas em `~/Downloads/PYRE-2/`.

## Correção desta rodada

- As abas não abriam: `src/app/(tabs)/_layout.tsx` declarava só `hoje`, e qualquer aba caía em Hoje. Agora declara todas as telas da pasta.

## Pendências reais

- O cadastro ainda pede peso e altura mesmo com Alimentação desligada. Esses dados alimentam a meta de água, as métricas de treino e o Progresso. Para tornar opcional, o perfil precisa aceitar valores vazios.
- Login Google/Apple não configurado. O e-mail depende da API.
- Nada foi testado em celular físico.
- API e PostgreSQL: reconexão, falhas e isolamento entre usuários não foram validados.

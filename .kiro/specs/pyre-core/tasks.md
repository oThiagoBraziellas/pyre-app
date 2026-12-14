# PYRE Core — Tarefas

Legenda: [ ] pendente · cada fase só começa após aprovação da anterior.

## Fase 1 — Specs e repositório
- [x] Ler brandbook e 22 telas
- [x] requirements.md, design.md, tasks.md
- [x] Repositório local + GitHub privado
- [ ] **Aprovação do usuário** (decisões D1, D2, D3 e pendências P1–P8)

## Fase 2 — Fundação e design system
- [ ] 2.1 `create-expo-app` (TS, Expo Router), ESLint, Prettier, Vitest/Jest
- [ ] 2.2 Tokens, Inter, componentes base (Button, Card, Chip, Sheet, Toast Desfazer, Progress, Tabs)
- [ ] 2.3 Logo P e wordmark em SVG
- [ ] 2.4 Shell Expo Web 430px (fundo `#050505`, 9:16, borda sutil)
- [ ] 2.5 Bonecos: extrair zip, mapear M/F, otimizar subconjunto, `MannequinImage`
- [ ] 2.6 SQLite: schema, migrações locais, repositórios, fila de sync

## Fase 3 — Motores (TDD)
- [ ] 3.1 `bmr`, `tdee`, `macros`, `weightProjection`
- [ ] 3.2 `sleepDebt`, `readiness`, `loadAdjust`
- [ ] 3.3 `rotation`, `sessionMetrics`
- [ ] 3.4 `sm2`
- [ ] 3.5 `freeWindows`, `replan`, `nowBlock`
- [ ] 3.6 `dietSwap`, `mealParser`, importação TACO offline
- [ ] 3.7 `localSearch` (FTS5), `icalExpand`
- [ ] 3.8 Cobertura mínima 90% em `src/engines`

## Fase 4 — Telas
- [ ] 4.1 Welcome, onboarding conversacional, login (01–04)
- [ ] 4.2 Home e Replanejamento (05–06)
- [ ] 4.3 Treino: hub, editor, player, resumo (07–10)
- [ ] 4.4 Dieta: hub, troca, registrar, TACO, plano (11–15)
- [ ] 4.5 Estudos, SM-2, Sono, Progresso (16–19, 21)
- [ ] 4.6 Agenda, Busca, Perfil, Widget/Push (20, 22–24)

## Fase 5 — AWS e validação
Nada é criado na AWS sem aprovação explícita do plano, custo estimado e identidade a usar.
- [ ] 5.1 Decidir D1 e identidade IAM (permissões para CDK, Lambda, Cognito, API Gateway, S3)
- [ ] 5.2 CDK em `infra/`; `cdk diff` revisado antes do deploy
- [ ] 5.3 Migrações SQL e banco `pyre` isolado dos bancos BMAI
- [ ] 5.4 Cognito (e-mail primeiro; Apple e Google quando houver credenciais)
- [ ] 5.5 Lambdas: `sync`, `token-issue`, `widget-now`, `sleep-intake`, `ical-proxy`, `push-key`, `send-push`, `meal-vision`
- [ ] 5.6 Testes de isolamento entre usuários
- [ ] 5.7 Sync offline → nuvem, ponta a ponta
- [ ] 5.8 Entregar comandos: `npx expo start --web`, iOS/Android, e checagem de saúde da API
- [ ] 5.9 Nota datada de servidor em `~/.claude/projects/-home-thiago/memory/` com recursos criados e rollback (`cdk destroy`)

## Decisões abertas
- D1 Hospedagem do Postgres (Aurora Serverless v2 + Data API, RDS t4g.micro novo, ou banco dentro de instância existente).
- D2 Bonecos: confirmar uso de `V2` (M/F por categoria) como fonte principal e `V1` apenas como reserva.
- D3 Dono do repositório GitHub e visibilidade (criado privado em `oThiagoBraziellas`, conta ativa).

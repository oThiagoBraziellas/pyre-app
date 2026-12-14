# PYRE Core — Tarefas

Legenda: [ ] pendente · cada fase só começa após aprovação da anterior.

## Fase 1 — Specs e repositório
- [x] Ler brandbook e 22 telas
- [x] requirements.md, design.md, tasks.md
- [x] Repositório local + GitHub privado
- [x] Aprovação do usuário ("siga, faça tudo"; AWS para backend e banco)

## Fase 2 — Fundação e design system
- [x] 2.1 `create-expo-app` (TS, Expo Router), ESLint, Prettier, Vitest/Jest
- [x] 2.2 Tokens, Inter, componentes base (Button, Card, Chip, Sheet, Toast Desfazer, Progress, Tabs)
- [x] 2.3 Logo P e wordmark em SVG
- [x] 2.4 Shell Expo Web 430px (fundo `#050505`, 9:16, borda sutil)
- [x] 2.5 Bonecos: extrair zip, mapear M/F, otimizar subconjunto, `MannequinImage`
- [x] 2.6 SQLite: schema, migrações locais, repositórios, fila de sync

## Fase 3 — Motores (TDD)
- [x] 3.1 `bmr`, `tdee`, `macros`, `weightProjection`
- [x] 3.2 `sleepDebt`, `readiness`, `loadAdjust`
- [x] 3.3 `rotation`, `sessionMetrics`
- [x] 3.4 `sm2`
- [x] 3.5 `freeWindows`, `replan`, `nowBlock`
- [x] 3.6 `dietSwap`, `mealParser`, importação TACO offline
- [x] 3.7 `localSearch` (FTS5), `icalExpand`
- [x] 3.8 Cobertura mínima 90% em `src/engines`

## Fase 4 — Telas
- [x] 4.1 Welcome, onboarding conversacional, login (01–04)
- [x] 4.2 Home e Replanejamento (05–06)
- [x] 4.3 Treino: hub, editor, player, resumo (07–10)
- [x] 4.4 Dieta: hub, troca, registrar, TACO, plano (11–15)
- [x] 4.5 Estudos, SM-2, Sono, Progresso (16–19, 21)
- [x] 4.6 Agenda, Busca, Perfil, Widget/Push (20, 22–24)

## Fase 5 — AWS e validação
Nada é criado na AWS sem aprovação explícita do plano, custo estimado e identidade a usar.
- [x] 5.1 Decidir D1 e identidade IAM (permissões para CDK, Lambda, Cognito, API Gateway, S3)
- [x] 5.2 CDK em `infra/`; `cdk diff` revisado antes do deploy
- [x] 5.3 Migrações SQL e banco `pyre` isolado dos bancos BMAI
- [~] 5.4 Auth própria por e-mail/senha + JWT (feito). Apple/Google: pendente de credenciais
- [x] 5.5 Lambdas: `sync`, `token-issue`, `widget-now`, `sleep-intake`, `ical-proxy`, `push-key`, `send-push`, `meal-vision`
- [x] 5.6 Testes de isolamento entre usuários
- [x] 5.7 Sync offline → nuvem, ponta a ponta
- [x] 5.8 Entregar comandos: `npx expo start --web`, iOS/Android, e checagem de saúde da API
- [x] 5.9 Nota datada de servidor em `~/.claude/projects/-home-thiago/memory/` com recursos criados e rollback (`cdk destroy`)

## Decisões abertas
- D1 Hospedagem do Postgres (Aurora Serverless v2 + Data API, RDS t4g.micro novo, ou banco dentro de instância existente).
- D2 Bonecos: confirmar uso de `V2` (M/F por categoria) como fonte principal e `V1` apenas como reserva.
- D3 Dono do repositório GitHub e visibilidade (criado privado em `oThiagoBraziellas`, conta ativa).

## Notas de execução (14/12/2026)
- 2.1: Jest (jest-expo) em vez de Vitest no app; Vitest só no backend.
- 3.7: busca em memória (web não tem FTS5 no wasm padrão); funciona offline igual.
- 5.x: EC2 t4g.micro + Caddy em vez de Lambda (evita NAT Gateway). Detalhes em docs/deploy-aws.md.
- meal-vision: rota pronta, responde 503 até a chave do modelo ser gravada no segredo `pyre/api`.

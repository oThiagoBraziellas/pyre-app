# PYRE Core — Design

## 1. Decisão de backend: AWS (substitui Supabase)
O pedido original citava Supabase. A decisão mais recente é **AWS para tudo, inclusive o banco**. Os 7 nomes de função são mantidos, agora como Lambdas.

| Necessidade | Serviço AWS | Nota |
|---|---|---|
| Banco | **PostgreSQL** (RDS ou Aurora Serverless v2), região `sa-east-1` | Ver decisão D1 abaixo |
| Auth (Apple, Google, e-mail) | Amazon Cognito User Pool | JWT validado no API Gateway |
| API e funções | API Gateway HTTP API + 7 Lambdas (Node.js, TypeScript) + 1 Lambda `sync` | |
| Fotos de refeição | S3 privado (URL pré-assinada, expira rápido, ciclo de vida curto) | Entrada do `meal-vision` |
| Web preview/PWA (opcional) | S3 + CloudFront | Só se quisermos hospedar o Expo Web |
| Segredos | Secrets Manager / SSM Parameter Store | Nunca em código ou `.env` versionado |
| IaC | AWS CDK (TypeScript) em `infra/` | Nada criado à mão no console |

**D1 (aberta): como hospedar o Postgres.**
- A. Aurora Serverless v2 + Data API: Lambda fora de VPC, sem NAT, pode pausar em 0 ACU. Verificar disponibilidade da Data API em `sa-east-1`.
- B. Nova instância RDS `db.t4g.micro` + Lambdas em VPC com VPC endpoints.
- C. Banco novo `pyre` dentro de uma instância RDS BMAI existente. Barato, mas mistura app pessoal com infraestrutura de produção. **Não recomendado.**
Recomendação: A; B se a Data API não existir na região.

**Estado verificado em 14/12 (somente leitura):** perfil `bmai` = usuário IAM `ClaudeBmaiRds`, conta `899810483921`, região `sa-east-1`. Há 3 instâncias RDS BMAI (`bmai-saas-prod`, `bmai-saas-staging`, `claraval-agente-db`). Zero funções Lambda e zero user pools Cognito. O usuário parece ter permissão focada em RDS; Lambda, Cognito, API Gateway, S3 e CDK exigirão permissões adicionais ou outra identidade.

Funções (nomes originais mantidos):
`meal-vision` (foto → itens candidatos, limite 5/dia/usuário), `send-push` (Web Push, teto diário), `push-key` (chave pública VAPID), `ical-proxy` (busca feed iCal, evita CORS e esconde URL), `sleep-intake` (recebe sono do Atalhos via URL assinada), `widget-now` (Bloco Agora por token), `token-issue` (emite/revoga tokens escopados `widget-now` e `sleep-intake`). Adicional: `sync` (push/pull da fila offline).

## 2. Arquitetura do app
```
app/                    Expo Router: (auth)/welcome, onboarding, login; (tabs)/...
src/ui/                 tema, componentes, shell web 430px
src/state/              repositórios SQLite, store (Zustand), fila de sync
src/engines/            funções puras + *.test.ts (Vitest/Jest)
src/integration/        cliente da API AWS (Cognito + fetch), sync, push
infra/                  CDK: banco, Cognito, API, Lambdas, S3
backend/functions/      código das Lambdas
backend/db/migrations/  SQL versionado
```
Regras de dependência: `engines` não importa nada fora de si. `ui` chama `state`. `state` chama `engines` e grava no SQLite. `integration` só fala com `state` pela fila.

Estado e UI: React Native, Expo Router, TypeScript estrito. Persistência: `expo-sqlite` (nativo e web via wasm; fallback IndexedDB documentado). Observação: as telas de referência citam "Dexie" na busca; usamos SQLite por pedido do usuário, com FTS5 para busca.

## 3. Design system (tokens)
`bg #0A0A0A` · `surface #141414` · `surface2 #121212` · `border #242424` · `accent #E10600` · `accentDeep #B90B14` · `text #FFFFFF` · `textMuted #8A8A8A` · `ok #22C55E`.
Conflito a confirmar: o brandbook define paleta `#000000 / #B90B14 / #8F0912 / #680712 / #FFFFFF`; as telas e o pedido usam `#0A0A0A` e `#E10600`. Seguimos o pedido, com a paleta do brandbook como tons de estado (`#8F0912`, `#680712`).
Raios: cartões 16, botões pílula 999. Espaçamento base 4. Tipografia Inter (`tabular-nums` via `fontVariant`). Barras de macro P/C/G aparecem em vermelho/laranja/verde nas telas; mantidas por serem dado, não recompensa.

## 4. Os 17 motores (`src/engines/`) `[INFERIDO — conferir com a especificação ausente]`
| # | Motor | Entrada → saída |
|---|---|---|
| 1 | `bmr` | Mifflin-St Jeor: sexo, peso, altura, idade → kcal/dia |
| 2 | `tdee` | TMB + nível de atividade → gasto total |
| 3 | `macros` | meta (hipertrofia/perda/manutenção), peso → kcal, P, C, G, água |
| 4 | `weightProjection` | peso atual, alvo, déficit/superávit → série semanal |
| 5 | `sleepDebt` | registros de sono, meta → dívida em min, média 7d, ganho ao dormir às HH:MM |
| 6 | `readiness` | dívida + histórico → nível (normal / reduzir) e % de alívio |
| 7 | `loadAdjust` | ficha + readiness → diff por exercício (`Antes → Novo`) |
| 8 | `rotation` | dias escolhidos, fichas A/B/C/D, histórico → ficha do dia |
| 9 | `sessionMetrics` | séries → volume, delta, duração, kcal por MET, destaques de carga |
| 10 | `sm2` | cartão + nota (0–3) → novo intervalo, facilidade, repetições; rótulos `10m/1d/4d/9d` |
| 11 | `freeWindows` | janelas protegidas + eventos + sono → intervalos livres |
| 12 | `replan` | blocos pendentes + janelas livres + hora atual → movimentos e itens que não couberam |
| 13 | `nowBlock` | linha do tempo + hora → bloco atual e ações |
| 14 | `dietSwap` | refeição + catálogo → alternativas com diff de kcal/macros |
| 15 | `mealParser` | texto/voz → itens e gramas casados na TACO, total |
| 16 | `localSearch` | consulta → resultados agrupados (normalização, prefixo) |
| 17 | `icalExpand` | ICS + intervalo → ocorrências (RRULE, exceções, fuso) |
Fora dos 17, em `src/engines/util/`: teto de push diário, limite de leituras de IA, formatadores.
Contrato: funções puras, entrada/saída serializáveis, `now` e fuso sempre injetados. Todos com testes de tabela.

Fórmulas fixas: Mifflin `10·kg + 6,25·cm − 5·idade + 5` (H) ou `− 161` (M). SM-2 clássico: EF mínimo 1,3; Errei reinicia para 10 min.

## 5. Modelo de dados (Postgres e SQLite espelhados)
Todas as tabelas de usuário: `id uuid`, `user_id`, `updated_at`, `deleted_at`, `op_id`.
`profiles`, `settings(modules jsonb, windows jsonb, goals jsonb, push_cap)`, `workout_plans`, `workout_templates`, `plan_exercises`, `exercise_catalog` (inclui `mannequin_key`), `workout_sessions`, `set_logs`, `foods_taco` (global, somente leitura), `meal_plan`, `meal_logs`, `meal_log_items`, `water_logs`, `subjects`, `cards`, `card_reviews`, `study_sessions`, `sleep_logs`, `weight_logs`, `calendar_sources`, `events`, `plan_blocks`, `api_tokens(hash, scope, revoked_at)`, `push_subscriptions`, `ai_usage(day, count)`.
RLS não existe fora do Supabase: o isolamento é feito na Lambda, com `user_id` vindo do JWT do Cognito em toda consulta, mais testes que provam que um usuário não lê dados de outro.

## 6. Sincronização
`sync_queue(op_id, table, row_id, op, payload, ts)` local. `POST /sync/push` (lote idempotente por `op_id`) e `GET /sync/pull?since=`. Logs imutáveis só acrescentam. Backoff exponencial, retomada ao reconectar.

## 7. Mapa de telas
Referências em `docs/reference/screens/`. A especificação fala em 24; recebemos 22 imagens. Faltam **15** e **17**.
| # | Tela | Rota |
|---|---|---|
| 01 | Welcome | `/welcome` |
| 02–03 | Onboarding conversacional (projeção/treino; mapa muscular/dias) | `/onboarding/[step]` |
| 04 | Login final | `/login` |
| 05 | Home / Linha do tempo | `/(tabs)/hoje` |
| 06 | Replanejamento (sheet) | modal `/replan` |
| 07 | Treino hub + prontidão | `/(tabs)/treino` |
| 08 | Editor de ficha | `/treino/ficha/[id]` |
| 09 | Player ativo | `/treino/sessao/[id]` |
| 10 | Resumo da sessão | `/treino/resumo/[id]` |
| 11 | Dieta hub | `/(tabs)/dieta` |
| 12 | Troca em 1 toque (sheet) | modal |
| 13 | Registrar refeição + revisão TACO | `/dieta/registrar` |
| 14 | Catálogo TACO | `/dieta/taco` |
| 15 | `[AUSENTE]` provável: Plano & Lista | `/dieta/plano` |
| 16 | Estudos hub + cronômetro | `/(tabs)/estudos` |
| 17 | `[AUSENTE]` provável: Matéria / cartões | `/estudos/materia/[id]` |
| 18 | Revisão SM-2 | `/estudos/revisao` |
| 19 | Sono / dívida | `/sono` |
| 20 | Agenda iCal | `/agenda` |
| 21 | Progresso | `/progresso` |
| 22 | Busca global | `/busca` |
| 23 | Perfil e sistema | `/(tabs)/perfil` |
| 24 | Widget Agora / Push | superfície externa (`widget-now`, `send-push`) |

## 8. Bonecos 3D
Fonte: `~/Downloads/Arcus-Bonecos.zip` (128 MB, 960 PNGs: `V1/{Masculino,Feminino}/<movimento>/NNN.png` e `V2/NN-Categoria/NNN-{M,F}.png`). O pedido cita `005-M…009-M` e `005-F…009-F`, que existem em `V2/02-Bases/`. Há mais 25 categorias em V2 (pernas, braços, ombros, costas, peito, yoga etc.) que cobrem os exercícios das fichas. Proposta: extrair para `assets/mannequins-src/` (fora do git) e copiar para `assets/mannequins/` só o subconjunto mapeado em `exercise_catalog.mannequin_key`, otimizado (WebP). Decisão D2 abaixo.

## 9. Pendências e riscos
- **P1** `PYRE_Especificacao_Telas_Macro_Micro.md` não chegou. Motores, Edge Functions e regras detalhadas acima são inferidos das telas e do pedido.
- **P2** Telas 15 e 17 ausentes.
- **P3** A barra inferior muda entre telas (Início/Treino/Progresso/Nutrição/Perfil; Hoje/Treino/Dieta/Estudos/Agenda; Início/Estudos/Flashcards/Métricas/Perfil). Proposta: Hoje, Treino, Dieta, Estudos, Perfil; Agenda, Progresso e Busca acessíveis pela Home e pelo Perfil.
- **P4** Conflito de paleta (§3) e de banco local (Dexie vs SQLite).
- **P5** Fotos reais nas telas Welcome e sessão (corredor, bowl, estudo, academia) são imagens de marketing. A regra "sem fotos de IA para exercícios" vale para exercícios; Welcome usará imagens que você fornecer ou ficará só com o P.
- **P6** Login Apple exige conta Apple Developer; Google exige OAuth client. Em preview web, e-mail é o caminho viável.
- **P7** Dados da tabela TACO: a TACO oficial (Unicamp) precisa ser importada de fonte licenciada/pública e validada. Nenhum valor nutricional será inventado.
- **P8** `ClaudeBmaiRds` provavelmente não tem permissão para criar Lambda/Cognito/API Gateway/S3.

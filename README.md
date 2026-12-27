# PYRE

Treino e corrida no centro; comida (TACO), sono, estudos (FSRS) e agenda iCal entram como registros leves em uma única linha do tempo. Offline-first, sem gamificação, toda mudança automática mostra `Antes → Novo` e pode ser desfeita.

## Stack
- **App:** Expo SDK 58 (React Native 0.88), Expo Router, TypeScript estrito. Roda em iOS, Android e no navegador (Expo Web, com menu lateral em telas largas).
- **Local:** `expo-sqlite` (wasm no web) como armazenamento de documentos + fila de sincronização.
- **Motores:** `src/engines/`, funções puras com testes (Jest).
- **Backend (AWS, sa-east-1):** EC2 `PyreApi` (Node 24 + Caddy/HTTPS) e RDS PostgreSQL 17 `pyre-db`. Ver `docs/deploy-aws.md` e `docs/api-contract.md`.

## Estrutura
```
src/app/              rotas (Expo Router): welcome, onboarding, login, (tabs)/hoje|treino|dieta|estudos|evolucao,
                      replan, treino/*, corrida/*, dieta/*, estudos/*, sono, progresso, agenda, busca, widget
src/ui/               tema (tokens do brandbook), componentes, gráficos, mapa muscular, shell web, bonecos 3D
src/state/            SQLite (db.ts), store (zustand), modelos, catálogo de exercícios, TACO, plano do dia
src/run/              gravação da corrida por GPS (nativo e navegador)
src/engines/          motores determinísticos + testes
src/integration/      cliente da API e sincronização offline → nuvem
backend/              API (TypeScript, node:http, pg) + migrações + testes de integração
infra/                scripts AWS idempotentes: up, deploy-api (atômico com rollback), rollback-api, down
assets/mannequins/    bonecos 3D (subconjunto WebP, M/F); a biblioteca completa fica fora do git
assets/data/taco.json Tabela TACO 4ª ed. (NEPA/UNICAMP), 597 itens — fonte em assets/data/README.md
docs/reference/       brandbook e as telas de referência
.kiro/specs/pyre-core requirements.md, design.md, tasks.md
```

## Rodar no computador
```bash
npm install
cp .env.example .env.local   # EXPO_PUBLIC_API_URL=https://56-126-66-85.sslip.io
npx expo start --web         # abre http://localhost:8081 
```

## Rodar no celular
```bash
# o mapa e o GPS em segundo plano não rodam no Expo Go; use o build de desenvolvimento (precisa de conta Expo):
npx eas-cli@latest build --profile development --platform android   # ou ios
```

## Testes e checagens
```bash
npm test                     # motores
npx tsc --noEmit             # tipos do app
cd backend && npm test       # integração da API (precisa de Docker para o Postgres local)
curl https://56-126-66-85.sslip.io/health
```

## Deploy da API
`infra/deploy-api.sh` empacota, publica uma release nova na EC2 por SSM, troca o symlink e faz rollback automático se o health falhar. `infra/rollback-api.sh` volta à release anterior. Detalhes em `docs/deploy-aws.md`.

## Rotina por escala

Veja o [guia de uso e validação](docs/rotina-por-escala.md).

## Revisão transversal

Abra [o relatório de pesquisa, cobertura e pendências](docs/Pyre-Revisao.html) no navegador.

## Plano integrado de hoje

Consulte o [guia de integração entre os módulos](docs/Plano-Integrado.md) para configurar e conferir as sugestões.

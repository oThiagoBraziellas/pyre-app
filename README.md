# PYRE

Sistema operacional de performance pessoal: treino, dieta (TACO), estudos (SM-2), sono/prontidão e agenda iCal em uma única linha do tempo. Offline-first, sem gamificação.

> Estado: **Fase 1 (specs)**. Nenhum código de app ainda. Ver `.kiro/specs/pyre-core/`.

## Stack planejada
Expo (React Native) + Expo Router + TypeScript, Expo Web como preview no desktop, Expo SQLite local, Supabase (Postgres + 7 Edge Functions).

## Estrutura planejada
```
app/                  rotas (Expo Router)
src/ui/               componentes e tema (tokens do brandbook)
src/state/            estado e persistência local (SQLite, fila de sync)
src/engines/          motores determinísticos puros + testes
src/integration/      cliente Supabase e chamadas às Edge Functions
supabase/functions/   meal-vision, send-push, push-key, ical-proxy, sleep-intake, widget-now, token-issue
supabase/migrations/
assets/mannequins/    subconjunto dos bonecos 3D usado nos exercícios
docs/reference/       brandbook e telas de referência
.kiro/specs/pyre-core/ requirements.md, design.md, tasks.md
```

## Comandos (a partir da Fase 2)
```
npm install
npx expo start --web      # preview no computador (shell mobile 430px)
npx expo start            # celular via Expo Go / dev build
npm test                  # testes dos motores
```

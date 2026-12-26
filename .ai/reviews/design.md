# Auditoria Visual & Direção de Design — PYRE (VIS-01)

**Data:** 2026-12-16  
**Autor:** Gemini — Product Design Director  
**Base avaliada:** commit `6976ead` + working tree local (`src/`, `assets/`, `docs/reference/`, `.local-pyre/brief.md`, `.local-pyre/stitch_pyre_app_ui_design/`)  
**Escopo:** Auditoria visual das séries Stitch (324 HTMLs), pranchas `clipboard_*` (9 PNGs), telas de referência (`docs/reference/screens/`, 22 imagens), Brandbook oficial (`docs/reference/brand/PYRE_Brandbook_Final.pdf`), identidade, motion design e UI existente (`src/ui/`, `src/app/`).

---

## 1. Sumário Executivo & Veredito

O ecossistema visual do PYRE já possui **uma identidade forte, proprietária e diferenciada** no Brandbook oficial (`#000000`, `#B90B14`, `#8F0912`, `#680712`, `#FFFFFF`, `Inter Display`, símbolo **P** com corte a 45° e assinatura de luz diagonal `CardLight`). No entanto, a base atual mistura **quatro gerações visuais concorrentes**:

1. **Referências antigas (`docs/reference/screens/`):** contêm um símbolo **P** "raio" distorcido em várias telas, bordas com glow neon vermelho (`05_Home`, `16_Estudos`) e 3 barras de navegação inferiores incompatíveis entre si.
2. **Série Stitch P (`P01–P90`) e V (`V01–V24`):** introduzem `box-shadow` glow difuso, barra inferior rolável de 8 destinos com FAB flutuante que sobrepõe conteúdo (`p87`), e — no caso de **toda a série V** (`V01–V24`) — a **chama metálica 3D rejeitada** (`clipboard_1e4069`, `clipboard_6f0111`, `clipboard_98e359`).
3. **Série Stitch C (`C01–C58`), X (`X01–X96`), G (`G01–G24`) e T (`T01–T32`):** convergem para a navegação limpa de 5 destinos (`Hoje | Agenda | Treino | Alimentação | Mais`), ícones próprios angulares (`g14`), medalhas geométricas (`g20`), chama arredondada aprovada (`clipboard_1711a6`, `clipboard_c2f08f`) e contextualização real por atividade (`T01–T32`). Ainda assim, **58 dos 324 arquivos Stitch são recortes estáticos de PNG** em `<img>` sem DOM funcional, e diversas telas `C`/`X` exibem vazios verticais de 35–55%, mapas musculares em blocos primitivos (`c14`, `x33`) e imagens externas quebradas.
4. **Código existente (`src/ui/` e `src/app/`):** evoluiu bem em arquitetura (`CardLight.tsx`, `MuscleMap.tsx`, `Energy.tsx`, `WebShell.tsx`, `destinations.ts`, `tabs/agenda.tsx` e `tabs/mais.tsx` em andamento), mas diverge da identidade oficial em pontos críticos: cor coral `#FF726D` (`colors.signal`) em tabs/ícones ativos, 3 escalas concorrentes de `radius`, bypass de `typeScale`, uso de `Core` abstrato com 3 pílulas rotativas no lugar do mascote em `assistente.tsx`, recorte frágil `136×136` no mascote em `onboarding.tsx`, e bugs no `MotionProvider` (`useState(true)` inicial trava animações de entrada).

**Diretriz central:** Consolidar um único Design System tokenizado derivado do **Brandbook + `pyre_design_system.md` + `CardLight`**, adotar a **Série C + `T01–T32` (componentizadas) + `G14/G20` + `clipboard_1711a6`/`c2f08f`** como cânone visual, descartar definitivamente `V01–V24` (chama metálica) e os glows/FABs sobrepostos da série `P`, e eliminar desvios cromáticos (`#FF726D`, `#FF8A80`) na UI implementada.

---

## 2. Inventário Real das Referências & Hierarquia de Decisão

### 2.1 Contagem e natureza técnica dos 324 frames Stitch + anexos

| Fonte | Quantidade verificada | DOM HTML/CSS real | Recorte estático (`<img>` crop de prancha) | Principais características / desvios técnicos |
|---|---:|---:|---:|---|
| **Série P (`p01`–`p90`)** | 90 | 89 (24 puro + 65 c/ assets) | 1 (`p01_abertura`) | `#000000` + `#121212` + `#680712`, Material Symbols (90/90), glow/shadow (50/90), barra 8 destinos em `p86/p87` |
| **Série C (`c01`–`c58`)** | 58 | 57 (31 puro + 26 c/ assets) | 1 (`c01_abertura_conversa`) | `#000000` + `#141413` + `#222220`, Material Symbols (56/58), glow/shadow (26/58, concentrado em `c03–c24`, `c25`, `c29–c30`), 5 destinos |
| **Série X (`x01`–`x96`)** | 96 | 96 (83 puro + 13 c/ assets) | 0 | `#000000` + `#141413` + `#222220`, Material Symbols (96/96), quase sem glow (2/96), muitos templates esqueléticos |
| **Série G (`g01`–`g24`)** | 24 | 24 (20 puro + 4 c/ assets) | 0 | `#000000` + `#141413` + `#222220`, **0 Material Symbols**, SVGs vetoriais próprios (24/24), chama aprovada (`g16–g18`, `g24`) |
| **Série V (`v01`–`v24`)** | 24 | 0 | **24 (100%)** | Crops absolutos (`1592×1704`) das pranchas com **chama metálica rejeitada** |
| **Série T (`t01`–`t32`)** | 32 | 0 | **32 (100%)** | Crops absolutos das 4 pranchas contextuais (`clipboard_e19dc0`, `1e090b`, `8d0e9e`, `9fcfd0`) |
| **Total Stitch `code.html`** | **324** | **266** | **58** | **Zero** ocorrências de `Arcus`, `Nunito`, `backdrop-blur`, `#E10600` ou emojis Unicode |
| **`clipboard_*.png/screen.png`** | 9 PNGs | — | — | `1711a6` (chama aprovada), `c2f08f` (sequência c/ chama aprovada), `1e4069`/`6f0111`/`98e359` (chama metálica rejeitada), `e19dc0`/`1e090b`/`8d0e9e`/`9fcfd0` (pranchas `T01–T32`) |
| **`docs/reference/screens/`** | 22 imagens | — | — | Telas `01` a `24` (faltam `15` e `17`). Contém marca antiga do P em `05/07/16/23` e glow neon |
| **`docs/reference/brand/`** | 1 PDF (12 pág.) | — | — | `PYRE_Brandbook_Final.pdf` (autoridade máxima de marca) |
| **`assets/`** | 10 raiz + 98 manequins | — | — | `symbol.png`, `wordmark.png`, `icon.png`, `splash-icon.png`, `welcome.webp`, `mascot.png`, `mannequins/*.webp` |

> **Achado crítico:** A coluna/documentação de inventário precisa tratar `V01–V24` e `T01–T32` como **referências visuais estáticas** (`screenshot_only_crop`), nunca como código reutilizável. Em especial, `V01–V24` são **SUBSTITUÍDO** no componente de chama/sequência.

### 2.2 Hierarquia de resolução de conflitos visuais

1. `PYRE_Brandbook_Final.pdf` + decisões atuais do proprietário (`.local-pyre/brief.md`).
2. `pyre_design_system.md` (tokens semânticos e regras tipográficas) + `docs/cards.md` (hierarquia de 4 níveis de card).
3. Assets aprovados: `assets/symbol.png`, `assets/wordmark.png`, `assets/mascot.png`, `clipboard_1711a6.png`, `clipboard_c2f08f.png`.
4. Conceito visual das pranchas `T01–T32` (`clipboard_e19dc0`, `1e090b`, `8d0e9e`, `9fcfd0`) e iconografia vetorial de `G14` / `G20`.
5. Fluxos e telas **Série C** (`C01–C58`) + extensões **Série X** (`X01–X96`).
6. Telas `docs/reference/screens/` (aproveitar densidade, gráficos e mapa muscular de `03`, `06`, `09`, `12`, `19`, `21`; **descartar** logo distorcido, glow neon e tab bars divergentes).
7. **Descartar:** `V01–V24` (chama metálica), `P86–P87` (FAB flutuante sobreposto + barra rolável de 8 itens).

---

## 3. Auditoria de Identidade Visual, Tokens, Logotipo, Mascote & Chama

### 3.1 Paleta & Superfícies: divergências reais entre Brandbook, Stitch e Código

| Token / Uso | Brandbook Final | `pyre_design_system.md` | Stitch `C/X/G` | Código atual (`src/ui/theme.ts` e telas) | Diagnóstico |
|---|---|---|---|---|---|
| Fundo base | `#000000` | `#000000` | `#000000` | `bg: '#000000'` | **Alinhado** |
| Vermelho principal | `#B90B14` | `#B90B14` | `#B90B14` | `accent: '#B90B14'` | **Alinhado** (e `#E10600` já foi eliminado!) |
| Carmesim / Bordô | `#8F0912` / `#680712` | `#8F0912` / `#680712` | `#8F0912` (`P/V/T` usam `#680712`) | `crimson: '#8F0912'`, `bordeaux: '#680712'` | **Alinhado** |
| Superfícies neutras | — | `#121212` → `#1C1B1B` → `#242424` | `#141413` → `#222220` | `surface: '#141414'`, `surface2: '#121212'`, `surface3: '#1C1C1C'` | **Inconsistente:** ordem invertida (`surface2` mais escuro que `surface`) e leve desvio entre neutro frio (`#121212`) e grafite quente (`#141413`/`#222220`) |
| Cor de sinal / ativo | `#FFFFFF` / `#B90B14` | `#FFFFFF` / `#B90B14` | `#FFFFFF` + ponto `#B90B14` | `signal: '#FF726D'` (`_layout.tsx`, `WebShell.tsx`, `hoje.tsx`, `planejamento.tsx`) e `#FF8A80` (`dieta.tsx:131`, `perfil.tsx:20`) | **P0 — Desvio de identidade:** `#FF726D` e `#FF8A80` criam aparência rosa/salmão genérica em abas ativas e badges |
| Macros (P / C / G) | Sem cor secundária | — | `c40`: `#B90B14` / `#FFFFFF` / `#737373` | `dieta.tsx`: `#B90B14` / `carb: '#F97316'` / `ok: '#22C55E'` | **Decisão pendente (P1):** definir se C/G seguem monocromático editorial (`c40`) ou semântico funcional (`#F97316`/`#22C55E`, conforme `11_Dieta_Hub_Macros.jpg`) |

### 3.2 Tipografia, Raios & Elevação

- **Tipografia (`Inter Display` vs `Inter`):** O Brandbook (p. 9) exige **Inter Display / Bold** para títulos, chamadas e números tabulares (`01 · 22:45 · 180g`). O app carrega `@expo-google-fonts/inter` (`400` a `800` em `src/app/_layout.tsx`), mas `Txt` em `src/ui/components.tsx:24-33` não aplica `letterSpacing` negativo em tamanhos display (`>= 24 px`), deixando títulos largos menos compactos e atléticos que o Brandbook e `pyre_design_system.md` (`-0.48px` a `-0.80px`).
- **Bypass de `typeScale`:** `src/ui/tokens/index.ts` define `typeScale = { display: 40, title: 28, section: 20, body: 15, caption: 13 }`, mas as telas usam tamanhos avulsos (`H1 = 30`, `Hub.tsx = 27`, `dieta.tsx = 26`, `estudos.tsx = 72`, `widget.tsx = 84`).
- **Três escalas concorrentes de `radius`:**
  - `src/ui/theme.ts`: `10 / 14 / 18 / 999`.
  - `src/ui/components.tsx`: `card` fixa `22`, `round` fixa `22`, `sheet` fixa `28`, além de `6` (`hoje.tsx:78`) e `12` (`sono.tsx:45`).
  - `pyre_design_system.md`: `8 / 12 / 16 / 24 / 9999`.
- **Elevação & `CardLight`:** `src/ui/CardLight.tsx` é uma **conquista de identidade excelente** — substitui o glow/neon difuso das telas antigas (`05_Home`, `16_Estudos`, e `50/90` da série `P`) por luz direcional contida + corte angular a 45° no canto superior direito, dialogando diretamente com a geometria do símbolo **P**. Precisa apenas de padronização junto ao raio oficial do card.

### 3.3 Logotipo & Ícone do App

- **Inconsistência crítica nas referências (`docs/reference/screens/`):** Enquanto `01_Welcome.png`, `02`, `03`, `11_Dieta`, `assets/symbol.png` e o Brandbook usam o **P** geométrico com dobra diagonal a 45°, as telas `05_Home`, `07_Treino`, `16_Estudos` e `23_Perfil` exibem um **P em forma de raio/seta distorcida**. Na implementação atual, `LogoP` (`src/ui/components.tsx:39-43`) já aponta corretamente para `assets/symbol.png` (com mínimo de `24 px`, respeitando o Brandbook p. 8), mas `widget.tsx:59` passa `size={14}` — que `LogoP` eleva para `24 px` por clamp silencioso, potencialmente desalinhando espaçamento da linha do badge (`14px` esperado vs `24px` renderizado).
- **Ícones de app (`clipboard_98e359` / `g15` / Brandbook p. 10):** O Brandbook define 3 variações oficiais (Fundo `#B90B14` + P branco; Fundo `#000000` + P vermelho; Fundo `#FFFFFF` + P preto). Atualmente `assets/icon.png` usa fundo preto + P branco (divergindo ligeiramente dos 3 modelos da p. 10, embora aceitável se o padrão oficial for `#B90B14` + P branco como em `g15` e `clipboard_98e359`).

### 3.4 Mascote PYRE

- **Fidelidade do asset:** `assets/mascot.png` (hash `e690426c3443...`, idêntico ao incorporado em `p02` e `c02`) atende integralmente às especificações do brief §14: corpo grafite fosco arredondado, duas extremidades superiores, 3 listras vermelhas frontais, 2 olhos verticais brancos, sem boca, sem nariz, sem pelos, sem aparência infantil.
- **Problemas encontrados na implementação:**
  1. **Padding excessivo no PNG (`assets/mascot.png`):** cerca de 55% da área da imagem é margem transparente. Por isso `src/app/onboarding.tsx:160-162` recorre a um corte frágil (`View 64×60` com `overflow: 'hidden'` envolvendo `Image 136×136`). Qualquer uso fora dessa caixa encolhe o mascote para menos de metade do tamanho esperado.
  2. **Ausência no Assistente (`src/app/(tabs)/assistente.tsx:34-47`):** o componente `Core` inventa **três retângulos arredondados rotacionados em bordô/carmesim/vermelho atrás do `LogoP`**, desconectado do mascote oficial e das telas `x15_pyre_copilot` / `p49_pyre_ai_entrada`.
  3. **Ausência da máquina de estados (§14):** `x87_galeria_de_rea_es_do_mascote` lista apenas 3 estados estáticos (`Atento`, `Foco`, `Descanso`), e o app possui apenas o PNG único estático — faltam os **26 estados mínimos** requeridos pelo brief.

### 3.5 Conflito Estratégico: Chama, Streaks & Gamificação

- **Conflito documentado entre documentos-raiz:**
  - `PYRE_Brandbook_Final.pdf` (p. 5, "02 Constância real"): *"Sem moedas, rankings ou jogos artificiais. O foco é o efeito composto."* e `README.md` (linha 3): *"sem gamificação"*.
  - `.local-pyre/brief.md` (§20): pede gamificação **opcional e personalizável** (sequências, streaks, conquistas, medalhas, desafios, níveis, marcos pessoais, celebrações, cards compartilháveis) com **chama arredondada de núcleo branco luminoso**.
  - **Código atual:** `src/app/(tabs)/evolucao.tsx:19,50-56` já exibe `XP` e `nível` (`progression.ts`), e `src/app/(tabs)/planejamento.tsx:45` exibe contagem de sequência de hábitos em dias.
- **Veredito de Design:** Não transformar o PYRE em jogo de moedas/rankings (preservar o Brandbook). Tratar streaks, conquistas e níveis como **telemetria de constância atlética opt-in** (como em `g18`, `g20` e `clipboard_c2f08f`), desativável nas preferências (`v13`/`g24`), com **tom de voz seco e factual** (`"7 dias seguidos"`, nunca confete infantil).
- **Auditoria visual da chama:**
  - **REJEITADA:** Chama metálica 3D laminada presente em `clipboard_1e4069.png`, `clipboard_6f0111.png`, `clipboard_98e359.png` e em `V01`, `V05`, `V16–V18`, `V24` (parece emblema de e-sports/energia artificial).
  - **APROVADA:** Chama arredondada com núcleo branco luminoso e transição vermelho-laranja (`clipboard_1711a6.png`, hash `f1eb14bd6e2f`, aplicada em `clipboard_c2f08f.png` e `G16–G18`, `G24`).
  - **Gap na implementação da série G:** Ao inspecionar `g16_prancha_de_chamas_de_streak`, os 6 estágios (`Apagada`, `1 dia`, `3 dias`, `7 dias`, `30 dias`, `100 dias`) repetem exatamente o **mesmo bitmap `f1eb14bd6e2f`** (com filtro grayscale para `Apagada`), sem progressão visual real para os 9 marcos do brief §20 (`0, 1, 3, 7, 14, 30, 60, 100, 365`). Além disso, `g16` e `g18` exibem IDs internos nos botões (`"Ver detalhe da sequência (G17)"`, `"Compartilhar opcional (abrir prévia)"`).

---

## 4. Auditoria Crítica por Série Stitch e Telas de Referência

### 4.1 Série P (`P01–P90`) — Exploração Original
- **Pontos aproveitáveis:** Estrutura completa de fluxos iniciais (`p01–p25`), cenários de Hoje por persona (`p26–p32`), player de treino com steppers `Carga (kg) - 24 +` e `Repetições - 10 +` + figura do exercício (`p35`), e cobertura de **Admin (`p81–p85`)** e **Comunidade (`p87–p90`)** que não se repetem na série C.
- **Problemas visuais graves observados:**
  - **Colisão de FAB (`p86`, `p87`):** O botão flutuante circular do mascote no canto inferior direito literalmente **sobrepõe e bloqueia o botão vermelho `"Seguir"`** no feed da Comunidade (`p87_comunidade_feed`).
  - **Navegação fragmentada:** `p26`/`p86`/`p87` usam barra inferior rolável com 8 destinos (`Home | Treino | Comunidade | Nutrição | Agenda ... >`), enquanto `p57_alimenta_o_di_ria` usa 5 destinos completamente diferentes (`Hoje | Performance | PYRE AI | Planejamento | Evolução`).
  - **Poluição e glow:** `50/90` frames usam `box-shadow` glow vermelho; `p26` exibe badge `"Ilustrativo"` e `p57` exibe `"EXEMPLO"` no header; `p02`, `p57` e `p87` possuem `<img>` externas quebradas (caixas vazias com texto `alt`).

### 4.2 Série C (`C01–C58`) — Núcleo Revisado (Base Canônica)
- **Pontos fortes:** Estabelece a barra inferior definitiva de 5 destinos (`Hoje | Agenda | Treino | Alimentação | Mais`) com indicador discreto (`ponto #B90B14`), tipografia limpa em `#000000` / `#141413` / `#222220`, onboarding conversacional com balões brancos à direita (`c04–c24`) e fluxos ponta-a-ponta de treino, dieta, estudos, sono, progresso, busca e offline.
- **Falhas visuais e de UX detectadas na inspeção:**
  1. **Teclado falso desenhado no HTML (`c04_nome_conversa` e similares):** ocupa ~32% da tela como componente estático; na implementação real usar apenas teclado nativo + `KeyboardAvoidingView`.
  2. **Mapa muscular primitivo (`c14_m_sculos_conversa`):** usa blocos geométricos rústicos (cápsulas/retângulos para braços e pernas), muito inferior ao vetor anatômico já existente em `src/ui/MuscleMap.tsx` e `docs/reference/screens/03_Chat_Mapa_Muscular_Dias.jpg`.
  3. **Asset errado no hub de Treino (`c25_treino`):** o card diz **"Costas e bíceps"**, mas exibe a ilustração do **Supino reto com halteres (Peitoral maior)** — idêntica à de `p35`.
  4. **Diluição de sinal vermelho na Home (`c31_hoje`):** checkmarks de tarefas concluídas (`Estudo`, `Refeição`) usam círculo `#B90B14`, competindo visualmente com o card `"Próxima ação"` e com o alerta `"Conflito às 18:00"`. Concluído deve ser neutro/verde (`#22C55E` ou grafite), reservando `#B90B14` para **ação atual e alerta crítico**.
  5. **Regressão funcional/visual em telas secundárias frente a `docs/reference/screens/`:**
     - `c36_treino_ativo` remove o manequim demonstrativo, o anel de descanso e o gráfico de carga presentes em `09_Treino_Player_Ativo.jpg` e `src/app/treino/sessao/[id].tsx`.
     - `c40_alimenta_o` remove o arco radial `Energy` (`src/ui/Energy.tsx`).
     - `c48_estudos` tem botão voltar circular sem ícone visível no topo esquerdo e remove o cronômetro Pomodoro ao vivo (`16_Estudos_Hub_Cronometro.jpg` / `src/app/(tabs)/estudos.tsx`).
     - `c50_sono` remove o gráfico de barras de 7 dias e o card de recuperação de sono (`19_Sono_Divida_Atalhos.jpg` / `src/app/sono.tsx`).

### 4.3 Série X (`X01–X96`) — Funcionalidades Avançadas
- **Pontos aproveitáveis:** Cobertura semântica rica (`Pyre Now`, `Modo Caos`, `Pyre Adapt`, `Simulador semanal`, `Pyre Copilot`, `Pyre Voice`, `Memória`, `Pyre Insights/Balance/Forecast`, `Academia lotada`, `Treino compacto`, `Código de barras`, `Despensa`, `PDF/Simulados/Cronograma regressivo`, `Wearables`, `Live Activities`, `Check-in matinal`, `Retomada após pausa`).
- **Problemas visuais encontrados:**
  - **Baixa densidade / "telas wireframe" (`x02`, `x15`, `x33`, `x86`):** grande vazio preto central (35–55% da altura útil sem conteúdo) entre o card de topo e os botões fixos no rodapé — aparência de protótipo incompleto.
  - **Asset inconsistente (`x43_fotos_de_evolu_o_privadas`):** miniatura esquerda quebrada (`alt` colide com badge `"Rosto oculto"`) e miniatura direita usa ilustração de supino com tag `"Rosto oculto"`.
  - **Mapa muscular simplificado (`x33_recupera_o_muscular`):** mesmo boneco em blocos de `c14`; substituir por `MuscleMap.tsx` em modo calor/recuperação (3 estados: carga recente `#B90B14`, em recuperação `#737373`, descansado `#FFFFFF`).

### 4.4 Série G (`G01–G24`) & Série V (`V01–V24`)
- **O que aproveitar de `G`:**
  - `g14_prancha_de_cones_pr_prios_24px`: 8+ ícones autorais `24×24`, traço `2px` com geometria angular sem pontas excessivamente arredondadas, coerentes com o corte 45° do P — **excelente direção para substituir `Ionicons` / `Material Symbols` genéricos**.
  - `g20_prancha_de_12_medalhas_vetoriais`: 12 insígnias hexagonais em `#000000`, `#FFFFFF`, `#B90B14`, zero emojis, alto valor de marca.
  - `g02–g13`: especificações claras de widgets iOS/Android, Dynamic Island, tela bloqueada com modo privacidade (`ocultar conteúdo`).
- **O que descartar:** toda a série **V (`V01–V24`)** como fonte visual direta (por ser screenshot crop + chama metálica rejeitada), mantendo apenas a evolução de layout que já aparece corrigida nas pranchas `clipboard_c2f08f.png` e nas pranchas `T`.

### 4.5 Série T (`T01–T32`) & Pranchas `clipboard_*` — Personalização por Atividade
- Embora os 32 HTMLs `t01–t32` sejam recortes PNG estáticos das 4 pranchas (`clipboard_e19dc0`, `1e090b`, `8d0e9e`, `9fcfd0`), **o design exibido nessas 4 pranchas é o padrão de maior refinamento visual de todo o acervo**:
  - **Widget + Notificação contextual** com micro-visualização própria para cada uma das 32 atividades (barras de séries em Musculação, sparkline de ritmo em Corrida, elevação em Ciclismo, ondas em Natação, campinho em Futebol, rounds em Boxe, anel de respiração em Yoga, grade de pontos em Caminhada; pílulas de páginas/questões/código/áudio em Estudos; avatares/impedimentos/slides/rota/matriz em Reuniões; anel/grade/relógio/progresso em Almoço/Hidratação/Sono/Foco/Compras/Pausa/Viagem/Projeto).
  - **Regra obrigatória (§18):** componentizar essas 32 variações por composição (slot de ícone 1.8–2px + métrica tabular principal + micro-gráfico contextual + ação primária), **nunca** duplicar um mesmo card mudando só título e cor, e **nunca** embutir os screenshots `t01–t32`.

---

## 5. Auditoria de Motion Design & Microinterações

### 5.1 Estado atual no código vs Especificação
- **Implementado (`src/ui/motion/index.tsx` e `src/ui/tokens/index.ts`):**
  - `MotionProvider` lê `AccessibilityInfo.isReduceMotionEnabled()` e escuta `reduceMotionChanged`.
  - `tokens/index.ts` define `motion = { press: 120, transition: 245, reveal: 480 }`.
  - `Button` aplica `Haptics.selectionAsync()` (quando `!reduced` e nativo) + `scale: 0.97` + `opacity: 0.78`.
  - `Sheet` respeita `reduced ? 'none' : 'slide'`.
- **Defeitos e lacunas identificados:**
  1. **Bug de inicialização em `MotionProvider` (`src/ui/motion/index.tsx:7`):** `const [reduced, setReduced] = useState(true)` inicia como `true` antes da Promise de `AccessibilityInfo` resolver. Como `useTween` roda na montagem inicial, as transições de entrada (`Reveal` em `hoje.tsx`, `onboarding.tsx`, `Hub.tsx`) começam travadas como se movimento reduzido estivesse ativo.
  2. **Inconsistência de `Reduced`:** `Toggle` (`src/ui/components.tsx:160`) anima sempre com `duration: 150`, ignorando `Reduced`. `Bar` usa `motion.reveal` (`480 ms`) via `useTween` sem native driver (`width` percentual), enquanto `pyre_design_system.md` preconiza `120 ms` (mudança de estado), `220 ms` (entrada de turno) e `150 ms` (saída), usando apenas `transform`, `opacity` e `color`.
  3. **Feedback desigual:** `Card` pressionável (`components.tsx:81`) usa apenas `opacity: 0.78`, sem micro-escala (`0.985`) ou háptica coerente com `Button`; `TabBar` anima um `<Reveal>` só no ícone ativo (`_layout.tsx:27`), enquanto `WebShell` faz troca seca sem transição.
  4. **Ausência de `react-native-reanimated` e `react-native-gesture-handler`:** não constam em `package.json`. Para o player ativo, bottom sheets arrastáveis (`replan`, troca de refeição), gráficos animados e 60/120 FPS nativos no iOS/Android, a dependência exclusiva da antiga API `Animated` (JS thread para layout/width) será gargalo.

### 5.2 Estratégia recomendada para Mascote & Celebrações
- **Mascote (26 estados mínimos, §14):** Avaliar **Rive** (ideal: máquina de estados única `Idle → Blink → Listening → Thinking → Speaking → Sleepy → Celebration` com um único asset vetorial/3D leve e zero duplicação de PNGs) ou **Skia / SVG + Reanimated** caso a stack queira evitar dependência nativa extra no Expo Web. **Não** gerar 26 PNGs separados nem manter a gambiarra `136×136` em `64×60`.
- **Respeito estrito a Movimento Reduzido:** Quando ativo, congelar piscadas/flutuações do mascote, desativar partículas da chama de sequência e usar crossfade/troca instantânea (`0 ms`).

---

## 6. Auditoria da UI Existente (`src/ui/` e `src/app/`)

| Área / Arquivo | Situação observada | Paridade com Cânone Visual | Gap principal |
|---|---|---|---|
| **Navegação (`destinations.ts`, `_layout.tsx`, `WebShell.tsx`)** | 5 destinos corretos (`Hoje`, `Agenda`, `Treino`, `Alimentação`, `Mais`); `tabs/agenda.tsx` e `tabs/mais.tsx` já existem no working tree; `WebShell` adaptativo com rail e `Ctrl/Cmd+K` | Alta na arquitetura | Ícone ativo usa `colors.signal` (`#FF726D` coral) em vez de `#FFFFFF` + indicador `#B90B14`; `Mais` pode ganhar badges contextuais dos sub-módulos |
| **Welcome (`welcome.tsx`)** | Wordmark + `welcome.webp` + texto central + 2 botões | Média-Alta | `welcome.webp` já contém o símbolo P embutido na arte; `Txt` está em `size={20}` (vs `28px` em `p02`/`c02`); falta entrada discreta do mascote ou integração limpa com o onboarding |
| **Onboarding (`onboarding.tsx`)** | Conversa contínua com rascunho SQLite, perguntas condicionais, `MuscleMap`, `LineChart` de projeção, balão branco à direita | Alta no fluxo | Mascote recortado (`136×136` em `64×60`); seleção de dias/opções mistura `radius: 14`/`16`; falta barra de input arredondada fiel a `c04` e preview discreto de voz quando habilitado |
| **Hoje (`hoje.tsx`, `DayScore.tsx`)** | Coluna única no mobile / 2 colunas no tablet+desktop (`Columns.tsx`); card `highlight` para Bloco Agora, `DayScore`, `Treino`, `Energy`, atalhos, Linha do tempo | Alta na estrutura | Cabeçalho mistura `LogoP` (abre assistente), título, sino, busca e avatar (5 itens no compacto); `hoje.tsx:121` usa `colors.signal`; `DayScore` colapsado é muito discreto frente ao card `highlight` |
| **Treino (`treino.tsx`, `sessao/[id].tsx`, `Mannequin.tsx`)** | `ExerciseDemonstration` com play/pause/step/0.5×–2× e 98 WebPs M/F em `assets/mannequins/`; `sessao/[id]` com gráfico, timer e séries | Boa base técnica | `treino.tsx` perdeu a figura do manequim no card principal (`featured`) que existe em `07_Treino_Hub_Prontidao.jpg`; `Mannequin.tsx` retorna ícone `image-outline` genérico quando falta pose; `006-M/F.webp` ainda está no disco embora não mapeado em `mannequins.ts` |
| **Alimentação (`dieta.tsx`, `Energy.tsx`, `Segments`)** | `Energy` com arco 270°, `Segments` inclinados a `-35deg`, água `+250`/`+500`, troca 1 toque em `Sheet` | Boa base técnica | Cabeçalho tem `LogoP` centralizado (inconsistente com `Treino` que põe à esquerda e `Hoje` que usa como botão do Assistente); cores `carb #F97316` e `#FF8A80` fora da paleta oficial |
| **Estudos (`estudos.tsx`) & Sono (`sono.tsx`)** | Pomodoro `25/5` / `50/10` funcional em `Card highlight`; Sono com `BarChart` 7d e card de dívida | Boa base | `estudos.tsx` com timer `72px` sem barra de progresso circular; `sono.tsx` e `progresso.tsx` têm estilos de cards e raios manuais misturados (`12`, `16`, `22`) |
| **Assistente (`assistente.tsx`)** | Modo Analista/Copiloto/Autônomo, chips de exemplo, confirmação explícita de refeição | Funcional | `Core` (3 ovais rotativos) diverge 100% do mascote oficial; header não compartilha padrão visual com `c31`/`x15` |
| **Toast (`ToastHost.tsx`)** | Suporta ação `"Desfazer"` por 5s, `bottom: 96` | Funcional | No desktop com `WebShell` (sem `TabBar`), `bottom: 96` fica alto e largo demais (`left: 16, right: 16` sem `maxWidth`); texto `"Desfazer"` em `#B90B14` sobre `#1C1C1C` tem contraste reduzido |

---

## 7. Prioridades & Recomendações Acionáveis

### P0 — Bloqueadores de Identidade, Usabilidade e Consistência (Antes de escalar telas)
1. **Unificar tokens em `src/ui/theme.ts` e `src/ui/tokens/index.ts`:**
   - Remover `signal: '#FF726D'`, `carb` avulso (ou formalizar semanticamente após decisão) e hexes hardcoded (`#FF8A80`, `#292929`, `#49494D`, `#aaa`).
   - Padronizar superfície única em progressão monotônica (`#000000` → `#121212` → `#1A1A1A` → `#242424`, ou adotar `#141413` → `#222220` da série C/X de forma única) e **uma única escala de `radius`** (ex.: `sm: 8`, `md: 12`, `lg: 16`, `card: 22`, `sheet: 24`, `pill: 999`).
   - Ativar tracking negativo em títulos Display/H1 (`-0.02em`) e tabular-nums obrigatório via tokens tipográficos únicos.
2. **Corrigir `TabBar` (`_layout.tsx`) e `WebShell`:**
   - Substituir `#FF726D` nos ícones ativos por `#FFFFFF` com indicador `#B90B14` (ponto ou barra 2px, como em `c31_hoje` / `c25_treino`).
   - Proibir qualquer FAB flutuante sobreposto à lista/barra (lição de `p87_comunidade_feed`); acesso ao Assistente deve ser pelo atalho fixo consistente (ex.: `LogoP` ou ícone dedicado no header/Mais).
3. **Corrigir o Mascote (`assets/mascot.png`, `onboarding.tsx`, `assistente.tsx`):**
   - Exportar `assets/mascot.png` (e versão vetorial/SVG/Rive) **com recorte justo (crop sem margem transparente morta)**, eliminando o hack `136×136` em `64×60`.
   - Substituir o componente `Core` em `src/app/(tabs)/assistente.tsx` pelo mascote oficial animado por estados.
4. **Corrigir `MotionProvider` (`src/ui/motion/index.tsx`):**
   - Resolver o estado inicial de movimento reduzido sem bloquear todas as animações no primeiro mount (ou ler síncrono na web via `matchMedia('(prefers-reduced-motion: reduce)')`), e respeitar `Reduced` dentro de `Toggle`.
5. **Regras de uso do Vermelho (`#B90B14`) e Símbolo P:**
   - Máximo **1 card `highlight` vermelho por tela** (`docs/cards.md`). Nunca usar `#B90B14` em checkmarks concluídos (`c31`) ou texto pequeno de ação sobre fundo grafite escuro sem contraste AA (ex.: `"Desfazer"` em `ToastHost.tsx` usar `#FFFFFF` ou pílula `#B90B14` com texto `#FFFFFF`).
   - Nunca usar o P "raio" das telas antigas (`05`, `07`, `16`, `23`). Padronizar posição do `LogoP` nos headers.

### P1 — Convergência Visual entre Código, Série C/X/G e Pranchas T
6. **Adotar biblioteca própria de ícones (`g14` + `T01–T32`):**
   - Substituir gradualmente `Ionicons` / `Material Symbols` por set vetorial SVG próprio de traço `1.8px–2px` angular alinhado ao P de 45° (`g14` cobre os 8 núcleos; `clipboard_98e359`/`v14` mostra 24 atividades).
7. **Componentizar Contextos (`T01–T32`):**
   - Criar componente compositor `ActivityContextCard` / `ActivityWidgetPreview` para Esportes (`T01–T08`), Estudos (`T09–T16`), Reuniões (`T17–T24`) e Contextos (`T25–T32`) com micro-gráficos SVG nativos — eliminando os 32 crops PNG estáticos e cumprindo o requisito de alta prioridade do brief §18.
8. **Preservar os acertos de `docs/reference/screens/` nas telas `C`:**
   - Manter `MuscleMap.tsx` anatômico (descartar o boneco em blocos de `c14`/`x33`).
   - Manter `Energy` radial (`dieta.tsx`) + barras `Segments` (definir formalmente paleta P/C/G: monocromática `c40` vs semântica `11_Dieta`).
   - Manter figura do manequim + timer circular + curva de carga no Player ativo (`sessao/[id].tsx`, não regredir para `c36`).
   - Mapear corretamente ilustrações/poses por grupo muscular (corrigir inconsistência tipo `c25` mostrando peito em treino de costas).
9. **Chama & Constância (resolução do conflito Brandbook × Brief §20):**
   - Implementar a **chama arredondada aprovada (`clipboard_1711a6`)** em vetor/SVG/Lottie escalável com 9 estágios visuais distintos (`0, 1, 3, 7, 14, 30, 60, 100, 365` dias — alterando escala, camadas de chama, brilho do núcleo e partículas discretas), **sempre opt-in** e desativável.
   - Remover IDs de spec vazados nos rótulos (`(G17)`, `(G21)`).

### P2 — Polimento, Densidade Responsiva & Infraestrutura de Motion
10. **Preencher densidade e estados vazios da Série X:** revisar telas esparsas (`x02`, `x15`, `x33`, `x86`) para agrupar resumo/contexto secundário e evitar vazio preto central no mobile e no desktop (`WebShell`).
11. **Toast responsivo (`ToastHost.tsx`):** limitar `maxWidth: 460`, alinhar ao rodapé inferior (`bottom: 24`) no desktop quando `TabBar` estiver oculta.
12. **Upgrade de Motion:** avaliar adoção controlada de `react-native-reanimated` + `react-native-gesture-handler` + `rive-react-native` (ou SVG+Reanimated) na Fase de Fundação/Calibração para atingir 60/120 FPS reais em gestos, bottom sheets, contadores e estados do mascote.

---

## 8. Limites desta Auditoria & Evidências Verificadas

- **O que foi verificado diretamente nesta rodada:**
  - Leitura integral de `AGENTS.md`, `.ai/CURRENT_STATE.md`, `.ai/reviews/foundation.md`, `.local-pyre/brief.md`, `pyre_design_system.md`, `docs/audit-pyre.md`, `docs/cards.md`, `docs/pyre-v2-progress.md`, `.kiro/specs/pyre-core/design.md`.
  - Inspeção visual direta (multimodal) de: `PYRE_Brandbook_Final.pdf` (12 páginas), `assets/{symbol,wordmark,icon,splash-icon,mascot}.png`, `assets/welcome.webp`, `assets/mannequins/006-{M,F}.webp`, todos os **9** `clipboard_*/screen.png`, **15** telas de `docs/reference/screens/` (`01–07`, `09`, `11–12`, `16`, `19`, `21`, `23–24`) e **28** renders headless Chrome (`440×940`) dos HTMLs Stitch (`p02`, `p26`, `p35`, `p57`, `p86`, `p87`, `c02`, `c04`, `c10`, `c14`, `c25`, `c29`, `c31`, `c36`, `c40`, `c48`, `c50`, `c55`, `x02`, `x15`, `x33`, `x43`, `x86`, `x87`, `g14`, `g16`, `g18`, `g20`).
  - Varredura programática dos **324** `code.html` (cores hex, fontes, classes de glow/backdrop-blur/gradient, `tabular-nums`, contagem de SVGs/imgs/texto DOM, verificação SHA-256 de `mascot.png` e `clipboard_1711a6.png`).
  - Leitura direta dos arquivos de UI e telas em `src/ui/` e `src/app/` (`tokens`, `theme.ts`, `motion`, `CardLight`, `components`, `charts`, `Energy`, `MuscleMap`, `Mannequin`, `WebShell`, `destinations`, `ToastHost`, `Hub`, `Columns`, `_layout`, `welcome`, `onboarding`, `hoje`, `agenda`, `treino`, `dieta`, `estudos`, `sono`, `progresso`, `perfil`, `performance`, `planejamento`, `evolucao`, `assistente`, `mais`, `replan`, `widget`, `sessao/[id]`).
- **O que NÃO foi executado nesta rodada (fora do escopo de VIS-01):**
  - Não houve renderização individual de todos os 266 HTMLs DOM restantes fora dos 28 renders amostrados + varredura estrutural dos 324.
  - Não houve execução de servidor Expo Web, testes unitários/E2E, captura de screenshots do app rodando em tempo real ou validação em dispositivos físicos iOS/Android (que pertencem à calibração visual após ajustes).
  - Nenhuma alteração de código ou outro arquivo foi feita além deste relatório.

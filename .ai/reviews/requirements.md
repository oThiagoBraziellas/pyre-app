# PYRE — Auditoria de requisitos e cobertura

**Tarefa:** REQ-01 · **Data:** 2026-12-17 · **Base informada:** `6976ead` (`.ai/CURRENT_STATE.md`) · **Responsável:** Kiro PM/QA

## 1. Resultado

Auditoria documental concluída para os dez domínios de §17. Foram criados dez conjuntos de `requirements.md`, `design.md` e `tasks.md`, com requisitos EARS, frames, critérios de aceite, estados alternativos, decisões/alternativas e testes. `pyre-core` e todos os demais arquivos existentes foram preservados.

**Não houve implementação, execução de testes de runtime, revisão visual completa, deploy, contratação, subagentes ou uso de modelos Anthropic.** Frames e documentos históricos comprovam propostas/estado relatado, não funcionalidade atual. As 80 tarefas criadas permanecem `BACKLOG`.

### Evidências lidas

- `AGENTS.md` e `.ai/CURRENT_STATE.md`.
- `.local-pyre/brief.md`, integralmente, incluindo §17–§33.
- `.kiro/specs/pyre-core/{requirements,design,tasks}.md`, preservados.
- `docs/audit-pyre.md`, `docs/pyre-v2-progress.md` e `package.json` como evidências históricas/de tooling, não como certificação da base atual.
- Export `.local-pyre/stitch_pyre_app_ui_design`: **324/324 frames esperados localizados**, mais 9 imagens `clipboard_*` tratadas como referências visuais fora da contagem.
- Inspeção textual de frames representativos de conta, administração, comunidade, navegação, memória, widgets, acessibilidade e compartilhamento (C29–C30, P81–P90, X21, X82–X93). A inspeção não substitui o inventário visual completo do Codex/Gemini.

## 2. Convenções de rastreabilidade

- IDs: `CTA` conta/identidade; `AGO` agenda/organização; `TRE` treino/esportes; `ALI` alimentação; `SON` sono/recuperação; `EST` estudos; `TRA` trabalho; `PRO` progresso/insights/gamificação; `COM` comunidade; `ADM` administração.
- `AC` = aceite; `UT` = unitário; `IT` = integração; `E2E` = ponta a ponta; `NFT` = não funcional. Cada teste está ligado aos requisitos do domínio.
- Um frame pode ter domínio primário e consumidores secundários. Isso evita duplicar telas sem perder requisitos compartilhados.
- Rotas nos designs são identificadores lógicos para deep links/contratos. Não representam decisão final de navegação.
- Ausência de frame não remove requisito textual de §17. Ela gera uma lacuna de design a ser resolvida antes da UI final.

## 3. Cobertura por domínio

| Domínio | Cobertura encontrada | Lacunas materiais | Especificação |
|---|---|---|---|
| 17.1 Conta e identidade | C01–C30/C56/C58, P73–P80, X20–X22/X79–X81/X85–X90/X93; core R1/R10–R15. **Parcial.** | Recuperação de senha sem frame dedicado; exclusão/dispositivos incompletos; consentimento/revogação e troca de conta precisam de contrato. | [requirements](../../.kiro/specs/conta-identidade/requirements.md) · [design](../../.kiro/specs/conta-identidade/design.md) · [tasks](../../.kiro/specs/conta-identidade/tasks.md) |
| 17.2 Agenda e organização | C31–C34, P41–P48/P56/P70, X02–X14/X23–X25/X29–X32/X71–X72/X78/X82–X85/X90/X94–X96, T20/T27–T32; core R2/R3/R9/R12. **Parcial.** | Dependências, templates, automações, concorrência, fuso e aplicação atômica não estavam especificados ponta a ponta. | [requirements](../../.kiro/specs/agenda-organizacao/requirements.md) · [design](../../.kiro/specs/agenda-organizacao/design.md) · [tasks](../../.kiro/specs/agenda-organizacao/tasks.md) |
| 17.3 Treino | C25–C28/C35–C39, P26–P40/P53/P66/P71, X33–X48/X79–X81/X83, T01–T08; core R4. **Parcial.** | Contextos além de força/corrida/luta, recuperação do player, mídias privadas e deduplicação externa não tinham contrato completo. | [requirements](../../.kiro/specs/treino/requirements.md) · [design](../../.kiro/specs/treino/design.md) · [tasks](../../.kiro/specs/treino/tasks.md) |
| 17.4 Alimentação | C18–C21/C40–C47, P52/P57–P60/P67, X49–X64, T25–T26/T29; core R5/R8. **Parcial.** | Despensa, orçamento, restaurante, suplementos, preparo, snapshots/procedência e falhas de captura não estavam cobertos pelo core. | [requirements](../../.kiro/specs/alimentacao/requirements.md) · [design](../../.kiro/specs/alimentacao/design.md) · [tasks](../../.kiro/specs/alimentacao/tasks.md) |
| 17.5 Sono e recuperação | C22–C23/C35/C50–C51, P31–P32/P55/P61–P62/P68, X13–X14/X48/X79–X81/X94–X95, T27/T30; core R7. **Parcial.** | Turnos, múltiplos episódios, cobertura/dados ausentes, fontes conflitantes e invalidação de propostas. | [requirements](../../.kiro/specs/sono-recuperacao/requirements.md) · [design](../../.kiro/specs/sono-recuperacao/design.md) · [tasks](../../.kiro/specs/sono-recuperacao/tasks.md) |
| 17.6 Estudos | C48–C49, P54/P63–P64/P69, X65–X78, T09–T16/T28/T30; core R6. **Parcial.** | PDF/correção/fonte, simulados/gabarito, plano regressivo, calendário acadêmico, foco e domínio explicável. | [requirements](../../.kiro/specs/estudos/requirements.md) · [design](../../.kiro/specs/estudos/design.md) · [tasks](../../.kiro/specs/estudos/tasks.md) |
| 17.7 Trabalho | P30/P56/P70, T17–T24/T28/T30/T32, X10–X12/X23–X25/X29/X31–X32. **Lacuna no core.** | Nenhuma seção dedicada a reuniões, projetos, entregas, capacidade, foco e revisão semanal. | [requirements](../../.kiro/specs/trabalho/requirements.md) · [design](../../.kiro/specs/trabalho/design.md) · [tasks](../../.kiro/specs/trabalho/tasks.md) |
| 17.8 Progresso | C52–C53, P33/P65–P72, X26–X30/X41–X44/X91–X93; core R8. **Parcial.** | Insights/cenários, cobertura, replay, projeções versionadas e gamificação G16–G24/V16–V24 não estavam especificados. | [requirements](../../.kiro/specs/progresso/requirements.md) · [design](../../.kiro/specs/progresso/design.md) · [tasks](../../.kiro/specs/progresso/tasks.md) |
| 17.9 Comunidade | P87–P90 confirmam proposta recente; P77/P81–P85/X92–X93 complementam. **Lacuna no core.** | Não havia requisitos de opt-in, autorização, bloqueio, denúncia/moderação, contadores ou exclusão social. | [requirements](../../.kiro/specs/comunidade/requirements.md) · [design](../../.kiro/specs/comunidade/design.md) · [tasks](../../.kiro/specs/comunidade/tasks.md) |
| 17.10 Administração | P81–P85; C56/C58/P77/P90 complementam. **Lacuna no core.** | RBAC, sessão administrativa, custos, integrações, métricas com cobertura, idempotência e auditoria/exportação. | [requirements](../../.kiro/specs/administracao/requirements.md) · [design](../../.kiro/specs/administracao/design.md) · [tasks](../../.kiro/specs/administracao/tasks.md) |

**Conclusão de cobertura:** os 324 frames foram associados a pelo menos um destino. Isso não significa que todos devam virar rotas: G/V são componentes/variantes, X contém estados/alternativas e P possui estudos históricos. Trabalho, comunidade e administração deixam de ser lacunas de especificação. Permanecem lacunas de implementação, design detalhado e verificação.

## 4. Matriz de rastreabilidade dos 324 frames

Destinos seguem as categorias do brief: **IMPLEMENTAR**, **COMPONENTIZAR**, **UNIFICAR**, **REFERÊNCIA VISUAL**, **ESTADO ALTERNATIVO**, **SUBSTITUÍDO**, **REQUER REVISÃO**. A classificação é proposta para o inventário do Codex, não uma declaração de tela aprovada/implementada.

### Série P — estudos originais e módulos específicos

| Frames (qtd.) | Domínios | Finalidade e destino proposto |
|---|---|---|
| P01–P25 (25) | CTA e personalização | Onboarding histórico. **UNIFICAR** com C01–C24, preservando como referência; P25 permanece referência de confirmação. |
| P26–P32 (7) | AGO/TRE/SON | Variações de Hoje por perfil. **ESTADO ALTERNATIVO** para regras contextuais; não criar sete Homes independentes. |
| P33 (1) | PRO | Painel de performance. **UNIFICAR** com P65 e indicadores atuais. |
| P34–P40 (7) | TRE | Ficha, player, corrida/luta, biblioteca, editor, histórico/mapa. **IMPLEMENTAR/UNIFICAR** com C25–C39 e X33–X48. |
| P41–P48 (8) | AGO | Dia/semana/mês, evento, tarefas, hábitos e conflito/proposta/resultado. **IMPLEMENTAR/UNIFICAR** com C31–C34 e X07–X09. |
| P49–P56 (8) | CTA e consumidores | Entrada, voz, histórico/permissões e ações contextuais de alimentação/treino/prova/sono/agenda. **IMPLEMENTAR** por contratos de assistente; estados de permissão/ambiguidade são alternativos. |
| P57–P60 (4) | ALI | Diário, captura, revisão e confirmação. **UNIFICAR** com C40–C42 e X49–X51. |
| P61–P62 (2) | SON | Sono/regularidade e rotina/meta. **UNIFICAR** com C50–C51 e X94. |
| P63–P64 (2) | EST | Hub e foco/flashcards. **UNIFICAR** com C48–C49 e X75–X77. |
| P65–P70 (6) | PRO; TRE/ALI/SON/EST/AGO | Evolução geral e visões por domínio. **IMPLEMENTAR** como projeções de PRO, sem duplicar módulos de origem. |
| P71 (1) | PRO/TRE | Conquistas/desafios e contexto de treino. **IMPLEMENTAR** somente após decisão de gamificação opt-in. |
| P72 (1) | PRO | Relatório de período. **IMPLEMENTAR** como relatório versionado. |
| P73–P80 (8) | CTA | Perfil, objetivos/módulos, rotina/unidades, notificações, privacidade, autonomia, integrações e busca. **IMPLEMENTAR/UNIFICAR** com C54–C58/X21–X22/X79–X90. |
| P81–P85 (5) | ADM | Visão geral, usuários, sync, incidentes e auditoria. **IMPLEMENTAR** em console separado; dados de exemplo não são seeds de produção. |
| P86 (1) | AGO/CTA | Navegação com oito destinos. **REQUER REVISÃO** como alternativa; não criar oito rotas apenas por causa da prancha. |
| P87–P90 (4) | COM | Feed, criação, amigos/grupos e detalhe/comentários/denúncia. **IMPLEMENTAR** como módulo opcional após readiness de moderação/segurança. |

### Série C — experiência principal revisada

| Frames (qtd.) | Domínios | Finalidade e destino proposto |
|---|---|---|
| C01–C24 (24) | CTA; AGO/TRE/ALI/SON como consumidores | Onboarding conversacional condicional. **IMPLEMENTAR** como fluxo primário, com rascunho/edição e P01–P25 como referência. |
| C25–C28 (4) | TRE | Treino, editor de costas, busca e edição de exercício. **IMPLEMENTAR/UNIFICAR** com P34/P38–P39. |
| C29–C30 (2) | CTA | Entrar/criar conta e verificação. **IMPLEMENTAR**; recuperação de senha continua sem frame dedicado. |
| C31–C34 (4) | AGO | Hoje, replanejar, agenda e editor de evento. **IMPLEMENTAR** como fluxo primário. |
| C35 (1) | SON/TRE | Prontidão. **IMPLEMENTAR** com dados insuficientes e explicação da regra. |
| C36–C39 (4) | TRE | Treino ativo, descanso, resumo e histórico. **IMPLEMENTAR** com player recuperável e sync offline. |
| C40–C47 (8) | ALI | Diário, registro, revisão, trocas, água, receitas, plano e compras. **IMPLEMENTAR** como fluxo primário. |
| C48–C49 (2) | EST | Estudos e foco/flashcard. **IMPLEMENTAR** como fluxo primário. |
| C50–C51 (2) | SON | Sono e registro. **IMPLEMENTAR** como fluxo primário. |
| C52–C54 (3) | PRO/AGO/CTA | Progresso, peso e busca global. **IMPLEMENTAR** com contratos de indicadores/busca. |
| C55–C58 (4) | CTA | Mais, integrações, notificações e dados/offline. **IMPLEMENTAR** como configurações e estados transversais. |

### Série X — recursos avançados e estados alternativos

| Frames (qtd.) | Domínios | Finalidade e destino proposto |
|---|---|---|
| X01–X06 (6) | AGO | Central de recursos, NOW, 20 min livres, fechamento e MODO CAOS. **IMPLEMENTAR** como capacidades contextuais, não como seis destinos independentes. |
| X07–X14 (8) | AGO/SON/CTA | ADAPT, sem janela, alterações, simulador/cenários, dia vazio, turnos e viagem/fuso. **IMPLEMENTAR/ESTADO ALTERNATIVO** com diff e regras explícitas. |
| X15–X25 (11) | CTA e todos os consumidores | Copilot, voz, transcrição, revisão, ambiguidade, microfone negado/offline, memória, histórico e regras. **IMPLEMENTAR** por schemas/consentimento; nenhum modelo escreve direto. |
| X26–X32 (7) | PRO/AGO | Insights, padrão, poucos registros, balance, forecast e revisão/plano semanal. **IMPLEMENTAR** com cobertura/incerteza e proposta reversível. |
| X33–X48 (16) | TRE | Recuperação, academia lotada, substituição, compactação, cronômetro, recordes, fotos, comparação, interrupção, intervalos, circuitos e semana de recuperação. **IMPLEMENTAR/ESTADO ALTERNATIVO**. |
| X49–X64 (16) | ALI | Foto/geladeira, ingredientes, receitas, código de barras, metas, orçamento, restaurante, suplementos, voz, despensa, preparo e compras. **IMPLEMENTAR/ESTADO ALTERNATIVO**. |
| X65–X78 (14) | EST | PDF/correção/cartões/simulado/questões/gabarito/prova/plano/domínio/tempo/fila/foco/interrupção/calendário. **IMPLEMENTAR/ESTADO ALTERNATIVO**. |
| X79–X81 (3) | CTA/TRE/SON | Watch/Garmin/Strava, permissões por fonte e duplicidade/conflito. **IMPLEMENTAR** somente por capabilities reais e revisão de merge. |
| X82–X85 (4) | CTA/AGO/TRE | Widget configurável, Live Activities, ações rápidas e edição de Hoje. **COMPONENTIZAR/IMPLEMENTAR** como projeções reais e preferências. |
| X86–X90 (5) | CTA | Contraste, mascote, gestos/movimento, leitor de tela/texto e horário silencioso. **IMPLEMENTAR** como requisitos transversais de acessibilidade. |
| X91–X93 (3) | PRO | Replay, card e prévia de privacidade. **IMPLEMENTAR** com allowlist e sem publicação automática. |
| X94–X96 (3) | SON/AGO | Rotina noturna, check-in matinal e retomada após pausa. **IMPLEMENTAR/ESTADO ALTERNATIVO**. |

### Séries G e V — widgets, notificações, gamificação e revisão visual

| Frames (qtd.) | Domínios | Finalidade e destino proposto |
|---|---|---|
| G01–G13 (13) | CTA/AGO/TRE/ALI/SON/EST | Central de widgets/conquistas, tamanhos, tela bloqueada, Android, seletor/privacidade, cortina, notificações, Live Activity e categorias. **COMPONENTIZAR/IMPLEMENTAR** por capability; não confundir mockup com integração. |
| G14–G15 (2) | Design system | Cones/ícones e zona segura. **COMPONENTIZAR** como assets/tokens, sob revisão de design. |
| G16–G24 (9) | PRO | Chamas/streak, detalhe/pausa, celebração, galeria, medalhas, detalhe, desafios, níveis e card/preferências. **COMPONENTIZAR/IMPLEMENTAR** após decisão de gamificação opt-in. |
| V01–V13 (13) | Mesmos de G01–G13 | Revisão visual de widgets/notificações. **UNIFICAR/REFERÊNCIA VISUAL** com G; não duplicar implementações. |
| V14–V15 (2) | Design system | Variações de cones/ícones. **UNIFICAR** com G14–G15 após escolha visual. |
| V16–V24 (9) | PRO | Variações de sequências/conquistas/compartilhamento. **UNIFICAR/REFERÊNCIA VISUAL** com G16–G24. |

### Série T — contextos de atividade

| Frames (qtd.) | Domínios | Finalidade e destino proposto |
|---|---|---|
| T01–T08 (8) | TRE | Musculação, corrida, ciclismo, natação, futebol, boxe, yoga e caminhada. **COMPONENTIZAR** em registry de modalidades + componentes contextuais; **IMPLEMENTAR** os fluxos prioritários. |
| T09–T16 (8) | EST | Leitura, revisão, simulado, programação, videoaula, redação, idiomas e pesquisa. **COMPONENTIZAR/IMPLEMENTAR** contextos com dados/ações próprios. |
| T17–T24 (8) | TRA | Individual, daily, apresentação, presencial, entrevista, planejamento, oficina e retrospectiva. **COMPONENTIZAR/IMPLEMENTAR** sobre a agenda única. |
| T25–T26 (2) | ALI | Almoço e hidratação. **IMPLEMENTAR** como contextos de refeição/água. |
| T27 (1) | SON | Sono. **IMPLEMENTAR** como contexto/projeção de rotina. |
| T28 (1) | EST/TRA/AGO | Foco. **UNIFICAR** o motor de foco com contextos específicos. |
| T29 (1) | ALI | Compras. **IMPLEMENTAR** como contexto de lista/despensa. |
| T30 (1) | AGO/SON/EST/TRA | Pausa. **IMPLEMENTAR** como estado/comando comum, sem perder timers. |
| T31 (1) | AGO/CTA | Viagem. **IMPLEMENTAR** como contexto de fuso/roteiro, sem reescrever histórico. |
| T32 (1) | TRA/AGO | Projeto. **IMPLEMENTAR** como entrega/projeto vinculado a tarefas e reuniões. |

### Referências fora da contagem

As nove pastas `clipboard_*.png` são **REFERÊNCIA VISUAL**. Precisam entrar no inventário detalhado do Codex com hash/origem/finalidade antes de qualquer uso como asset; não foram contadas como P/C/X/G/V/T nem promovidas a telas aprovadas.

## 5. Cobertura dos requisitos transversais

| Origem | Destino primário | Onde está coberto |
|---|---|---|
| §18 Personalização por atividade | TRE/EST/TRA/ALI/SON/AGO | Registry de modalidades/contextos em `TRE`, `EST` e `TRA`; requisitos de campos/ações próprios e testes T01–T32. Não se aceita apenas trocar título/cor/ícone. |
| §19 PYRE NOW/ADAPT/MODO CAOS | AGO | Motores determinísticos, propostas versionadas, diff, não alocados, aplicação atômica e desfazer. |
| §19 COPILOT/VOICE/MEMÓRIA | CTA + consumidores | Consentimento, schemas, revisão de ações, memória editável e proibição de escrita direta por IA. |
| §19 INSIGHTS/BALANCE/FORECAST/REPLAY | PRO | Cobertura/incerteza, linguagem não causal, cenários sem aplicação automática e retrospectivas com fontes. |
| §20 Gamificação | PRO; COM para compartilhamento | Opt-in, pausas/descanso, critérios versionados, idempotência, desativação e privacidade. Conflito com core registrado abaixo. |
| §21 Widgets/integrações nativas | Dono de cada domínio + CTA | Capabilities reais, permissões, projeções mínimas, deep links e fallback. Mockup não conta como integração. |
| §23 Banco/backend | Todos | Entidades, revisões, constraints conceituais, isolamento, idempotência, auditoria e migrations futuras. Nenhuma migration foi criada. |
| §24 Offline-first | Todos | Repositórios locais, filas, retry, conflito, recuperação e estados visíveis. Recursos de servidor têm alternativa/mensagem clara. |
| §25 Performance/motion | Todos | Motores puros, paginação/virtualização, movimento reduzido e testes de fluidez; sem alegação de FPS não medido. |
| §26 Segurança/privacidade | Todos, especialmente CTA/COM/ADM/PRO | Minimização, sessão, isolamento, consentimento, revogação, export/exclusão, logs redigidos e autorização no servidor. |
| §27 Testes/qualidade | Todos | UT/IT/E2E/NFT, larguras 320–430 px, teclado, fonte ampliada, offline, reinício, fuso, permissões e erros. |
| §28 Definição de pronto | Todos | Tasks só podem ser concluídas com runtime, estados alternativos, testes, docs e revisão visual quando aplicável. |
| §29 Fases | Todos | Tarefas P0/P1/P2 e dependências; comunidade/administração permanecem na Fase 12 até readiness. |

## 6. Conflitos e decisões para integração

| ID | Conflito/evidência | Decisão de requisitos e encaminhamento |
|---|---|---|
| REQ-D-01 | `pyre-core` decide AWS; brief recente lista Supabase/outras opções para avaliação. | **Não reabrir infraestrutura nesta tarefa.** Designs são lógicos e preservam adaptadores/trabalho existente. Codex decide qualquer migração com estado real, custo e ADR; nenhuma foi feita. |
| REQ-D-02 | Core usa Hoje/Treino/Dieta/Estudos/Perfil; brief propõe Hoje/Agenda/Treino/Alimentação/Mais; P86 mostra oito destinos. | **Recomendação:** cinco destinos do brief, com busca/assistente globais e deep links estáveis. Alternativas registradas em AGO. Codex é dono da navegação final; specs não dependem dela. |
| REQ-D-03 | `pyre-core` P1 proíbe gamificação; §20 e G16–G24/V16–V24/P71 a exigem como opcional. | **Recomendação:** novo escopo opt-in, desativado por padrão na migração do core; histórico/indicadores objetivos permanecem. Codex deve registrar a substituição antes de implementar gamificação. |
| REQ-D-04 | §17.9 condiciona comunidade à confirmação por telas recentes; P87–P90 existem e afirmam publicação manual. | **Especificar como módulo opcional confirmado visualmente**, mas manter ativação na Fase 12, condicionada a moderação, autorização, custos e readiness. Não é compartilhamento automático. |
| REQ-D-05 | Frames de IA/voz/visão/wearables/widgets podem parecer integrações prontas. | **Requisito:** capability real + permissão + teste + fallback. Sem isso, a UI deve informar indisponibilidade; nenhuma funcionalidade falsa. |
| REQ-D-06 | Tokens/paleta históricos do core divergem da paleta oficial do brief/telas. | **Não alterar tokens nesta tarefa.** Gemini é dono de `.ai/reviews/design.md`; a hierarquia do brief e a revisão visual orientam a integração. |
| REQ-D-07 | Documentação histórica relata testes/implementações de 14/12; base informada é 16/12. | **Não reutilizar resultados como evidência atual.** Executores devem rodar comandos na base de trabalho e registrar resultados reais. |
| REQ-D-08 | P81–P85 e P87–P90 contêm “EXEMPLO”. | **Proibir seeds de exemplo como dados reais de produção.** Métricas administrativas e posts sociais exigem fonte real identificada. |

## 7. Lacunas que exigem design/decisão antes da UI ou produção

Estas lacunas não impedem a conclusão dos requisitos, mas bloqueiam os tasks correspondentes:

1. **CTA:** recuperação de senha, exclusão de conta e dispositivos sem frame dedicado; retenção jurídica e Apple/Google dependem de decisão/credenciais.
2. **AGO:** templates de rotina e dependências sem frame dedicado; navegação final e biblioteca de timezone precisam ser integradas.
3. **TRE:** GPS/sensores/wearables/HealthKit/Health Connect/Live Activities exigem prova por plataforma; mídia de exercício precisa de associação confiável.
4. **ALI:** fonte/licença de TACO/catálogo, preços e provedores de foto/voz/código de barras não verificados.
5. **SON:** fórmulas herdadas precisam de validação de domínio; integrações de saúde não foram verificadas.
6. **EST:** parser/OCR/PDF, bloqueio de apps e assistente exigem capabilities, privacidade e custos verificados.
7. **TRA:** colaboração multiusuário, gravação/transcrição e integrações corporativas não estão confirmadas e não podem ser simuladas.
8. **PRO:** decisão de gamificação, fórmulas de insights e revisão visual/jurídica de compartilhamento pendentes.
9. **COM:** fila/console de moderação não possui frame dedicado; operação, retenção, abuso e backend/custos são pré-requisitos de ativação.
10. **ADM:** permissões/papéis, custos, gestão de integrações e ações em massa não possuem frames dedicados; exigem threat model e readiness.

## 8. Revisão de QA

### Produto

- [x] Dez domínios de §17 possuem objetivo, escopo, atores, requisitos, prioridades e dependências.
- [x] Perguntas de retorno, edição, cancelamento, desfazer, offline, vazio, erro, permissão negada e conflito foram respondidas por domínio.
- [x] Comunidade/administração não foram antecipadas para produção; gamificação tem decisão explícita pendente de integração.
- [x] Nenhuma métrica inventada, diagnóstico, prescrição ou promessa de integração foi incorporada como fato.

### Design

- [x] Frames primários e estados alternativos foram rastreados por domínio.
- [x] Fluxos possuem loading, vazio, erro, offline, dados insuficientes e retorno.
- [x] Acessibilidade, texto ampliado, teclado, movimento reduzido, privacidade e 320–430 px estão nos critérios.
- [ ] Inventário visual detalhado de cada frame e escolha final de navegação/tokens pertencem a Codex/Gemini; não foram simulados aqui.

### Engenharia

- [x] Designs separam motores puros, estado local, integrações e UI.
- [x] Sync, idempotência, concorrência, isolamento por usuário, auditoria e segurança estão especificados.
- [x] Alternativas e trade-offs foram registrados; não se escolheu LLM para cálculos objetivos.
- [x] Tarefas têm prioridade, dependências, escopo de arquivos, aceite, testes, estado e próxima ação.
- [ ] Nenhum teste de runtime foi executado; typecheck/Jest/E2E/build e testes de plataforma pertencem às tarefas futuras.

## 9. Próximo passo para o Codex

1. Integrar os oito conflitos `REQ-D-01…08` em `.ai/DECISIONS.md` e atualizar `.ai/CURRENT_STATE.md` sem apagar a base/histórico.
2. Produzir o inventário frame a frame com os metadados de §10 do brief; a matriz acima é cobertura por blocos e não substitui esse inventário.
3. Confirmar propriedade em `.ai/FILE_OWNERSHIP.json` antes de autorizar tasks, evitando colisões nos 80 IDs.
4. Fechar navegação, arquitetura, tokens e decisões de gamificação/comunidade; produzir os frames faltantes listados na seção 7.
5. Autorizar primeiro as tarefas P0 de cada domínio. Cada executor deve anexar commit, comandos, resultados reais, revisão visual e limitações antes de `VERIFIED`/`DONE`.

**Bloqueio para REQ-01:** nenhum. **Bloqueios de implementação:** somente os registrados por tarefa/domínio; nenhum foi contornado com dado fictício ou afirmação de teste.
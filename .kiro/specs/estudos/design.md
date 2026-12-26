# Estudos — Design

**Estado:** desenho lógico para integração. Preserva `pyre-core` e não certifica PDF, OCR, IA ou bloqueio de aplicativos.

## 1. Arquitetura

- `engines/estudos`: SM-2, fila, tempo líquido, pontuação, capacidade e domínio; funções puras com `now` injetado.
- `state/estudos`: matérias, documentos, cartões, revisões, tentativas, sessões, planos e fila offline.
- `integration/documents`: importação/extração local ou remota aprovada, sempre com hash, versão e estado por página.
- `integration/assistant`: adaptador opcional que devolve propostas por schema com citações; não possui credencial de escrita direta no banco.
- `ui/estudos`: hubs, leitura/correção, revisão, simulados, foco, calendário e contextos T09–T16.
- `platform/focus`: capability de bloqueio de apps. Quando ausente, oferece somente foco interno, sem simular bloqueio.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Matérias/conteúdos | `/estudos`, `/estudos/materia/[id]`, `/estudos/topico/[id]` | vazio, arquivado, cobertura, dados insuficientes |
| Documentos | `/estudos/documentos`, `/estudos/documento/[id]?page=` | importando, extraído, parcial, protegido, erro/correção |
| Flashcards/revisão | `/estudos/cartoes`, `/estudos/revisao` | fila vazia, vencido, resposta, nota, offline |
| Simulados | `/estudos/simulados/[id]`, `/estudos/tentativa/[id]` | montagem, em andamento, pausado, corrigido, revisão de gabarito |
| Provas/plano | `/estudos/provas`, `/estudos/plano/[id]` | capacidade insuficiente, não alocado, proposta, aplicado |
| Foco/domínio/histórico | `/estudos/foco`, `/estudos/dominio`, `/estudos/historico` | foco/pausa/interrupção, bloqueio não suportado, sem base |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `subjects` / `topics` / `contents` | nome, peso, estado, ordem, tipo de conteúdo, fonte/referência, revisão |
| `study_documents` | dono, título, hash, storage_ref privado, páginas, importador/versão, estado, retenção |
| `document_pages` | documento, número, texto/ref de extração, confiança, estado, revisão corrigida |
| `flashcards` | matéria/tópico, frente, verso, tags, source_anchor?, estado, revisão |
| `card_reviews` | cartão, nota, reviewed_at, ease/interval/reps antes/depois, algoritmo/versão, op_id |
| `study_sessions` / `session_intervals` | tipo, contexto, início/fim, intervalos válidos, pausas/interrupções, resultado, op_id |
| `questions` / `question_options` | enunciado, tipo, dificuldade declarada, alternativas, gabarito/justificativa, fonte/versão |
| `mock_exams` / `mock_attempts` / `answer_logs` | configuração, seed/seleção, estado, respostas/tempo, pontuação, versão de correção |
| `academic_events` / `exam_plans` | prova/aula/entrega, prazo, peso, disponibilidade, proposta/não alocados, revisão |
| `domain_snapshots` | tópico, evidência/hash, cobertura, regra/versão, resultado ou `insufficient_data` |
| `focus_sessions` | objetivo, intervalos, interrupções, capability de bloqueio, estado, op_id |

`source_anchor` guarda documento/página/trecho quando disponível. Conteúdo sem âncora pode existir como autoria manual, mas não recebe alegação de extração verificada.

## 4. Motores e fluxos críticos

### 4.1 Revisão e tempo

- A implementação inicial preserva o SM-2 e os rótulos já especificados no `pyre-core`, atrás de `Scheduler` versionado. O motor recebe estado do cartão, nota e `now`; não consulta relógio/rede.
- A fila ordena vencidos por regra estável e registra `algorithm_version`. Adiar cria evento, não apaga vencimento histórico.
- Tempo líquido soma intervalos válidos de estudo. Pausas/interrupções são intervalos próprios; segundo plano não vira estudo automaticamente.

### 4.2 Documentos e conteúdo derivado

`importado → extração_pendente → extraído|parcial|falhou → revisado`. Cada página possui estado independente. O arquivo é privado e sua hash evita reimportação duplicada.

Resumo/cartão proposto por assistente carrega `source_anchor`, `model_or_parser_version`, confiança e payload validado. O usuário revisa antes de `SaveCard/SaveSummary`. Ausência de suporte na fonte bloqueia ou sinaliza; não se inventa citação.

### 4.3 Simulados e domínio

- A seleção de questões registra IDs e seed quando houver sorteio; o mesmo simulado é reproduzível.
- `answer_logs` é append-only. Correção usa `grading_version`; alteração de gabarito preserva a tentativa e a pontuação original.
- Domínio usa somente evidências válidas e mostra amostra/cobertura/regra. Sem base, retorna `insufficient_data`.

### 4.4 Plano regressivo e foco

O plano usa os mesmos contratos de janelas/propostas de `AGO`. Capacidade insuficiente produz `unplaced`; aplicar é transacional e reversível.

Foco interno funciona sempre. Bloqueio de apps depende de API oficial e permissão; `unsupported` mantém timer/registro e explica a limitação. Interrupção/retomada preserva o item e os intervalos.

## 5. Offline, sync e conflitos

- Revisões são enviadas em ordem por cartão; `op_id` impede duplicidade. O estado local pode avançar offline e o servidor valida schema/revisão.
- Tentativa de simulado usa transação por finalização e log de respostas; sync interrompido não corrige pela metade.
- Documentos e páginas sincronizam metadados separadamente do binário; falha de upload não apaga texto já revisado.
- Edição concorrente de cartão/matéria usa revisão otimista; histórico de revisões não é mesclado por “último vence”.
- Exclusão/arquivamento de matéria preserva histórico e impede novos vínculos sem decisão explícita.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Scheduler | A. SM-2 legado; B. FSRS/novo algoritmo imediato; C. intervalos fixos | **A atrás de interface versionada**, preserva o core e permite B após avaliação/migração explícita. |
| PDF/extração | A. upload obrigatório; B. pipeline local/remoto por capability, privado e com revisão | **B**, com fallback de texto manual; não se promete OCR universal. |
| Conteúdo por IA | A. escrita direta; B. propostas com fonte e revisão; C. proibir qualquer assistência | **B**, mantém controle e rastreabilidade; C reduz capacidade sem necessidade. |
| Domínio | A. percentual opaco de IA; B. regra transparente com cobertura; C. apenas horas estudadas | **B**, complementado por tempo; C sozinho não mede aprendizagem. |
| Foco/bloqueio | A. simular bloqueio; B. capability real + foco interno; C. exigir API nativa para qualquer timer | **B**, preserva função essencial e informa limitações. |
| Simulados | A. gerar questões inexistentes para completar; B. usar somente questões válidas e mostrar faltantes | **B**, evita conteúdo fictício e mantém reprodutibilidade. |

## 7. Segurança e acessibilidade

PDFs, redações, respostas e fontes são privados, isolados por usuário e ausentes de logs/analytics. Assistente recebe somente o recorte autorizado, com minimização e sem credencial de escrita direta.

Leitura e questões suportam teclado, leitor de tela, fonte ampliada, MathML/texto alternativo quando aplicável e tempo adicional configurável. Gabarito não depende de cor. Movimento reduzido e pausa de timer são respeitados.

## 8. Estratégia de testes

- **Puros:** EST-UT-01…07, incluindo notas-limite, virada de dia, pausas, pontuação, capacidade, cobertura e idempotência.
- **Integração:** importação/correção por página, histórico, sync offline, agenda, privacidade de documentos, isolamento e revisão de gabarito.
- **E2E:** matéria/flashcard/revisão, PDF/trecho, simulado, plano regressivo, foco interrompido, domínio e T09–T16.
- **Contratos:** parser/assistente com arquivos protegidos, payload malformado, citação ausente, timeout e conteúdo hostil.
- **Não funcionais:** acessibilidade, PDF grande/listas, 320–430 px, teclado, fonte ampliada, rotação quando suportada e movimento reduzido.

## 9. Dependências e limites

Depende de `CTA`, `AGO` e `PRO`. OCR/parser, bloqueio de apps e LLM exigem avaliação de plataforma, licença, custo e privacidade. Nenhum serviço é contratado e nenhum suporte é declarado sem teste real.
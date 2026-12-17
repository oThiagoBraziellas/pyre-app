# Estudos — Requisitos

**Domínio:** §17.6 · **Prefixo:** `EST` · **Estado:** especificado; implementação e testes de runtime não verificados nesta rodada.

## 1. Objetivo e fontes

Organizar matérias, conteúdos, revisões, simulados e foco com tempo líquido e progresso verificáveis, preservando fontes e permitindo estudo offline sem respostas ou métricas inventadas.

- Brief: §17.6, §18 (estudos), §19, §21, §23–§28.
- Frames primários: C48–C49; P54, P63–P64, P69; X65–X78.
- Contextos: T09–T16, T28, T30; X83 para foco externo e X28 para dados insuficientes.
- Legado preservado: `pyre-core` R6, R10 e R13–R15.

Frames de PDF, correção, geração de cartões e assistente não comprovam OCR, autoria automática ou integração funcional. Toda transformação de conteúdo deve preservar fonte e passar por revisão quando houver incerteza.

## 2. Atores

- **Titular:** organiza conteúdos, estuda, responde, revisa e corrige materiais.
- **Motor de estudo:** calcula SM-2/fila, tempo líquido, pontuação e domínio por regra versionada.
- **Importador/leitor:** extrai texto/páginas de PDF autorizado e devolve confiança/erros; não publica conteúdo.
- **Assistente opcional:** propõe resumos/cartões/planos por schema; não grava sem confirmação.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| EST-010 | O sistema deve manter matérias/disciplinas, tópicos, conteúdos, pesos, provas e estados ativo/arquivado com criação, edição e ordenação. | C48; P63 | Must |
| EST-020 | O sistema deve registrar sessões de estudo por tipo, matéria/tópico, início/fim, pausas, interrupções e tempo líquido. | C49; X74; X77 | Must |
| EST-030 | O sistema deve criar/editar flashcards com frente, verso, fonte/trecho, tags e histórico, validando conteúdo vazio e duplicidade provável. | C49; P64; X67 | Must |
| EST-040 | A revisão deve usar SM-2 ou versão explicitamente registrada, com notas, próximo intervalo e cálculo local determinístico. | C49; P64; X75; core R6 | Must |
| EST-050 | O sistema deve importar PDFs autorizados com páginas, metadados, progresso, falhas e armazenamento privado, sem exigir upload quando o processamento local for viável. | X65–X66 | Should |
| EST-060 | A leitura de PDF deve permitir correção de texto/extração e vincular resumo/flashcard ao documento/página/trecho de origem. | X66–X67 | Should |
| EST-070 | Quando houver assistente, resumos e cartões propostos devem exibir fonte/trecho, incerteza e revisão antes de salvar; conteúdo sem suporte deve ser sinalizado. | X66–X67; §19 | Should |
| EST-080 | O sistema deve montar simulados por matérias, quantidade, dificuldade disponível, tempo e histórico, sem inventar questões inexistentes. | X68 | Must |
| EST-090 | A resolução deve registrar resposta, tempo, alteração, marcação e estado; o gabarito só aparece no momento configurado. | X69 | Must |
| EST-100 | Ao corrigir, o sistema deve calcular acertos/erros de forma reproduzível e apresentar gabarito/justificativa com fonte quando disponível. | X70 | Must |
| EST-110 | O sistema deve cadastrar provas, pesos, prazos e disponibilidade e gerar planejamento regressivo com prévia, conflitos e itens não alocados. | X71–X72 | Must |
| EST-120 | O mapa de domínio deve derivar de regras explícitas sobre respostas/revisões, mostrar cobertura e dados insuficientes e permitir inspecionar os registros. | X73; X28 | Must |
| EST-130 | O sistema deve apresentar tempo líquido por matéria/período, separando estudo, pausa e interrupção. | X74 | Must |
| EST-140 | A fila de revisão espaçada deve ordenar cartões vencidos por regra determinística e permitir adiar sem perder o histórico. | X75 | Must |
| EST-150 | O modo foco deve registrar início/pausa/interrupção/retomada e tratar a lista de apps permitidos somente quando houver API real da plataforma. | C49; X76–X77 | Must |
| EST-160 | O sistema deve manter calendário acadêmico com aulas, provas, entregas e feriados e integrá-lo à agenda/planejamento regressivo. | X78 | Should |
| EST-170 | O sistema deve oferecer contextos de leitura, flashcards, simulado, programação, videoaula, redação, idiomas e pesquisa com campos/ações pertinentes. | T09–T16 | Should |
| EST-180 | O sistema deve manter histórico de sessões, respostas, revisões e mudanças de plano, permitindo filtros e exportação autorizada. | P69; X73–X75 | Must |
| EST-190 | Todo o núcleo de estudo deve funcionar offline; PDFs, questões e filas sincronizam sem duplicar respostas ou revisões. | C58; §24 | Must |
| EST-200 | Ações propostas pelo assistente em estudo devem ser validadas por schema, revisadas e reversíveis; o assistente não altera banco diretamente. | §19; X15–X23 | Must |

## 4. Regras de negócio

- **EST-RN-01 — Tempo líquido:** soma intervalos válidos de estudo, exclui pausas declaradas e não transforma app em segundo plano automaticamente em estudo sem regra explícita.
- **EST-RN-02 — SM-2 versionado:** nota, ease factor, intervalo, repetições e `now` injetado definem o resultado; alterar algoritmo não reescreve revisões antigas.
- **EST-RN-03 — Uma resposta por tentativa:** nova tentativa/revisão é registro novo; edição administrativa de gabarito recalcula com versão e preserva a pontuação original.
- **EST-RN-04 — Fonte obrigatória para extração:** resumo/cartão derivado guarda documento/página/trecho quando disponível; ausência de fonte reduz confiança e impede publicação automática.
- **EST-RN-05 — Domínio explicável:** o mapa agrega somente evidências válidas e mostra amostra, cobertura, versão e ausência de dados.
- **EST-RN-06 — Plano viável:** planejamento regressivo respeita disponibilidade real, eventos fixos e capacidade; excesso fica explicitamente não alocado.
- **EST-RN-07 — Conteúdo privado:** PDFs, redações, respostas e fontes não entram em analytics, comunidade ou treinamento externo sem consentimento específico.
- **EST-RN-08 — Idempotência:** importação, conclusão de sessão e revisão usam chaves que impedem duplicidade após retry/reinício.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| EST-E-01 | PDF ilegível, protegido ou OCR incerto | Preservar arquivo quando autorizado, informar páginas afetadas e permitir texto/correção manual ou cancelamento. |
| EST-E-02 | Cartão duplicado | Alertar e permitir manter ambos ou unificar histórico sem apagar revisões. |
| EST-E-03 | Prova sem capacidade suficiente | Mostrar déficit e opções de priorização/ajuste com confirmação; não espremer tudo nem prometer aprovação. |
| EST-E-04 | App foco perde permissão/não suporta bloqueio | Manter timer/foco interno e informar a limitação; não declarar bloqueio de apps funcional. |
| EST-E-05 | Interrupção durante foco/simulado | Pausar ou registrar conforme tipo, retomar no mesmo item e manter tempo líquido coerente. |
| EST-E-06 | Gabarito/questão corrigido após tentativa | Preservar tentativa original, registrar recálculo e explicar a mudança. |
| EST-E-07 | Cartão sem dados suficientes para domínio | Não inferir domínio alto; mostrar cobertura e origem. |
| EST-E-08 | Exclusão de matéria com histórico | Exigir arquivar ou confirmar escopo; histórico de tempo/respostas não desaparece silenciosamente. |
| EST-E-09 | Sync interrompido após revisão | Retomar uma única vez e manter a fila na mesma ordem por cartão. |
| EST-E-10 | Conteúdo gerado sem suporte na fonte | Bloquear ou marcar para revisão; nunca apresentar como citação/fato verificado. |

## 6. Requisitos não funcionais

- **EST-NFR-01:** SM-2, fila, tempo líquido, pontuação, capacidade e domínio são puros e testados com limites e dados ausentes.
- **EST-NFR-02:** PDFs e dados acadêmicos são privados, isolados por usuário, com acesso controlado e sem conteúdo sensível em logs.
- **EST-NFR-03:** leitura, fórmulas, gráficos e player são acessíveis por leitor de tela, teclado, fonte ampliada e texto alternativo.
- **EST-NFR-04:** listas/PDF usam carregamento progressivo e virtualização; abertura de páginas e fila não bloqueiam a UI.
- **EST-NFR-05:** importação/revisão/sync são idempotentes e recuperáveis após fechamento.
- **EST-NFR-06:** layouts funcionam em 320–430 px, textos longos, teclado, orientação suportada e movimento reduzido.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| EST-AC-01 | Dada sessão com pausas/interrupções, o tempo líquido corresponde aos intervalos válidos. | EST-020; RN-01 | X74; X77 |
| EST-AC-02 | Dado o mesmo cartão/nota/data, o próximo intervalo SM-2 é reproduzível e exibido antes da confirmação. | EST-040; RN-02 | C49; P64; X75 |
| EST-AC-03 | Dado PDF com páginas válidas e inválidas, o app informa o estado por página e não inventa o texto ausente. | EST-050/060 | X65–X66 |
| EST-AC-04 | Dado cartão derivado de trecho, ao revisar, documento/página/trecho de origem ficam disponíveis. | EST-060/070; RN-04 | X67 |
| EST-AC-05 | Dado simulado com questões existentes, respostas e pontuação são reproduzíveis e o gabarito respeita o modo escolhido. | EST-080/090/100 | X68–X70 |
| EST-AC-06 | Dada prova e disponibilidade insuficiente, o plano mostra o que não coube e permite ajustar antes de aplicar. | EST-110; RN-06 | X71–X72 |
| EST-AC-07 | Dado histórico de respostas, o mapa de domínio explica amostra/cobertura e não afirma domínio sem base. | EST-120; RN-05 | X73; X28 |
| EST-AC-08 | Dada interrupção e retomada, o foco e o tempo líquido preservam o estado correto. | EST-150; EST-E-05 | X76–X77 |
| EST-AC-09 | Dados contextos T09–T16, cada um oferece campos/ações específicos e não apenas card com título diferente. | EST-170 | T09–T16 |
| EST-AC-10 | Em modo avião, flashcards, foco, questões já baixadas e leitura local funcionam; ao reconectar, não há revisão duplicada. | EST-190 | C48–C49; C58 |
| EST-AC-11 | Dada ação proposta pelo assistente, o usuário revisa o diff e pode cancelar/desfazer; nenhuma escrita direta pelo modelo ocorre. | EST-200 | X18–X23 |
| EST-AC-12 | Com leitor de tela e texto ampliado, questões, gabaritos e gráficos de domínio possuem alternativa textual operável. | EST-NFR-03/06 | X69–X74 |

## 8. Rastreabilidade de testes

- **Unitários:** EST-UT-01 SM-2/fila; EST-UT-02 tempo líquido/interrupções; EST-UT-03 pontuação/gabarito; EST-UT-04 capacidade/plano regressivo; EST-UT-05 domínio/cobertura; EST-UT-06 idempotência; EST-UT-07 conversão de páginas/unidades.
- **Integração:** EST-IT-01 importação/correção de PDF; EST-IT-02 histórico/revisões; EST-IT-03 sync offline; EST-IT-04 integração com agenda; EST-IT-05 privacidade de conteúdo; EST-IT-06 isolamento entre usuários.
- **Componente/E2E:** EST-E2E-01 matéria/flashcard/revisão; EST-E2E-02 PDF e trecho; EST-E2E-03 simulado completo; EST-E2E-04 prova/plano regressivo; EST-E2E-05 foco interrompido; EST-E2E-06 mapa de domínio; EST-E2E-07 contextos T09–T16.
- **Não funcionais:** EST-NFT-01 acessibilidade; EST-NFT-02 desempenho de PDF/listas; EST-NFT-03 segurança/privacidade; EST-NFT-04 larguras/teclado/fonte/movimento.

## 9. Dependências e limites

Depende de `CTA`, `AGO`, `PRO` e do assistente transversal de §19. OCR, parser de PDF, bloqueio de apps e geração por IA exigem prova de plataforma/provedor, custo e privacidade antes de ativação. Nenhum conteúdo ou resultado de extração foi considerado verificado por esta auditoria.
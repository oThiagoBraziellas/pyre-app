# Progresso, insights e gamificação — Requisitos

**Domínio:** §17.8, com as capacidades transversais de §19 (INSIGHTS/BALANCE/FORECAST/REPLAY) e §20 · **Prefixo:** `PRO` · **Estado:** especificado; runtime não verificado.

## 1. Objetivo e fontes

Transformar registros reais em histórico, comparações, padrões e retrospectivas compreensíveis, com gamificação opcional e compartilhamento deliberado, sem inventar métricas nem apresentar correlação como causalidade.

- Frames primários: C52–C53; P33, P65–P72, P71; X26–X30, X41–X44, X91–X93.
- Gamificação: G16–G24 e V16–V24; componentes G14–G15/V14–V15 pertencem ao design system.
- Frames complementares: X28 (poucos registros), X31–X32 (revisões), P66–P70 (domínios), X92 (card), X93 (privacidade).
- Legado preservado: `pyre-core` R8 e consumidores R2/R4/R5/R6/R7/R13–R15.
- Conflito: `pyre-core` P1 proibia gamificação. O brief recente e G/V/P71 a tornam opcional; este documento não altera o arquivo legado e submete a substituição ao registro de integração do Codex.

## 2. Atores

- **Titular:** escolhe período, metas, módulos, exibição, pausas e compartilhamento.
- **Motores de indicadores:** calculam agregações, consistência, projeções e relações sem I/O e com cobertura explícita.
- **Motor de conquistas:** avalia critérios versionados e idempotentes, sem modificar registros de origem.
- **Destino de compartilhamento:** recebe somente o subconjunto revisado; por padrão não há publicação.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| PRO-010 | O sistema deve consolidar indicadores de treino, alimentação, sono, estudos, trabalho, agenda e peso por período, fonte e cobertura. | C52; P65–P70 | Must |
| PRO-020 | O sistema deve permitir registrar/editar peso e medidas autorizadas, unidades e data, preservando revisões e origem. | C53; core R8 | Must |
| PRO-030 | O sistema deve comparar períodos equivalentes, mostrando variação absoluta/percentual somente quando denominador e cobertura forem válidos. | P65–P72; X41–X44 | Must |
| PRO-040 | Todo gráfico deve oferecer resumo textual/tabela, período, unidade, fonte e estado de dados ausentes/carregando/erro. | P65–P72; X89 | Must |
| PRO-050 | Projeções de peso/meta devem ser identificadas como simulação, com hipótese, incerteza e versão; nunca como previsão clínica. | core R8; X30 | Must |
| PRO-060 | O sistema deve calcular consistência considerando dias elegíveis, descanso planejado, pausas e dados ausentes, sem tratar ausência como falha. | P70–P71; G17 | Must |
| PRO-070 | O PYRE INSIGHTS deve identificar relações apenas com amostra/cobertura mínimas, apresentar registros de suporte e linguagem não causal. | X26–X28 | Should |
| PRO-080 | Quando houver poucos registros ou dados conflitantes, o sistema deve mostrar limitação e não gerar padrão/score decorativo. | X28 | Must |
| PRO-090 | O PYRE BALANCE deve mostrar distribuição de tempo/atenção por categorias a partir de dados autorizados, incluindo cobertura e “não classificado”. | X29 | Should |
| PRO-100 | O PYRE FORECAST deve comparar cenários com hipóteses editáveis, incerteza e nenhuma aplicação automática na agenda. | X30–X31 | Should |
| PRO-110 | O sistema deve gerar retrospectivas semanal/mensal/anual e PYRE REPLAY com período, cobertura, marcos e fontes navegáveis. | P72; X31; X91 | Should |
| PRO-120 | O sistema deve gerar cards compartilháveis somente por ação explícita, com seleção de métricas e prévia de privacidade. | X92–X93; G24; V24 | Should |
| PRO-130 | Nome, localização, peso, calorias, fotos e dados de saúde devem ficar ocultos por padrão no card, com opção de revisar antes de salvar/compartilhar. | X92–X93; P88 | Must |
| PRO-140 | O sistema deve oferecer sequências por atividade com estados de zero, 1, 3, 7, 14, 30, 60, 100 e 365 dias, critérios visíveis e celebração configurável. | G16–G18; V16–V18; §20 | Should |
| PRO-150 | Pausas planejadas, descanso elegível e fuso/virada de dia devem seguir regra explícita de sequência; nenhuma sequência muda retroativamente sem revisão. | G17; §20 | Must |
| PRO-160 | O sistema deve oferecer conquistas, medalhas, níveis e desafios semanais opt-in com critérios, progresso, data e versão, sem recompensa aleatória ou punição por sair. | G19–G23; V19–V23 | Should |
| PRO-170 | O titular deve poder desativar gamificação, sons e celebrações sem perder histórico, indicadores ou acesso aos módulos. | G24; §20 | Must |
| PRO-180 | O sistema deve permitir ocultar módulos/métricas sensíveis de Progresso e compartilhamento sem apagar os registros de origem. | P74; X92–X93 | Must |
| PRO-190 | Indicadores essenciais e retrospectivas já sincronizadas devem funcionar offline; compartilhamento externo indisponível não bloqueia salvar localmente. | C58; §24 | Must |
| PRO-200 | Toda conquista/indicador deve ser recalculável por registros e regra versionada; exclusões/correções posteriores atualizam o estado com histórico, sem duplicar premiação. | G19–G23; §23/§28 | Must |

## 4. Regras de negócio

- **PRO-RN-01 — Fato antes de insight:** agregações usam snapshots/versionamentos dos domínios; dado ausente não é interpolado como zero ou valor real.
- **PRO-RN-02 — Comparação equivalente:** períodos usam mesma unidade/fuso/calendário e cobertura mínima declarada; caso contrário, a comparação é recusada ou qualificada.
- **PRO-RN-03 — Correlação ≠ causalidade:** INSIGHTS descreve coocorrência, amostra, período e limitações; não recomenda tratamento nem afirma mecanismo causal.
- **PRO-RN-04 — Projeção separada:** FORECAST/projeção nunca grava em agenda, metas ou registros sem comando explícito com diff.
- **PRO-RN-05 — Sequência transparente:** a unidade elegível e o dia local de referência são definidos por atividade; pausas aprovadas não quebram a sequência.
- **PRO-RN-06 — Conquista idempotente:** `(user_id, achievement_id, version, period_key)` é único; reprocessar ou sincronizar não duplica marco/celebração.
- **PRO-RN-07 — Privacidade por construção:** relatório/card usa allowlist de campos; metadados de imagem e identificadores desnecessários são removidos ao exportar.
- **PRO-RN-08 — Reversão com histórico:** corrigir/excluir dados pode revogar conquista ou alterar indicador, mas preserva trilha de auditoria e comunicação factual.
- **PRO-RN-09 — Sem dark patterns:** perder sequência, recusar desafio ou desativar gamificação não bloqueia funcionalidade nem gera cobrança.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| PRO-E-01 | Poucos registros | Exibir cobertura/dados insuficientes; ocultar insight/projeção e manter registros disponíveis. |
| PRO-E-02 | Meta/unidade alterada | Explicar versão da meta e conversões; não misturar kg/lb ou kcal sem normalização. |
| PRO-E-03 | Registro tardio ou duplicado | Recalcular de forma idempotente e sinalizar alteração relevante de sequência/conquista. |
| PRO-E-04 | Dia de descanso/pausa planejada | Preservar sequência conforme regra e mostrar o motivo no detalhe. |
| PRO-E-05 | Mudança de fuso/virada de dia | Aplicar política versionada sem duplicar dia elegível ou remover marco silenciosamente. |
| PRO-E-06 | Exclusão de dado que sustentava conquista | Revogar/recalcular com histórico e sem apagar a trilha de auditoria. |
| PRO-E-07 | Compartilhamento cancelado ou sem app destino | Nenhum dado sai do dispositivo; prévia local pode ser mantida conforme escolha. |
| PRO-E-08 | Gráfico sem alternativa de acessibilidade | Não publicar o componente como pronto; fornecer tabela/resumo equivalente. |
| PRO-E-09 | Gamificação desativada | Nenhuma celebração/notificação de conquista; dados e critérios permanecem preservados para reativação. |
| PRO-E-10 | Histórico muito grande | Agregar incrementalmente/paginar sem bloquear a UI nem mudar o resultado por truncamento silencioso. |

## 6. Requisitos não funcionais

- **PRO-NFR-01:** agregações, sequências, critérios, projeções e cenários são puros e testados com limites, cobertura e versões.
- **PRO-NFR-02:** processamento incremental/paginado evita recalcular todo o histórico a cada render; animações de números/celebração não bloqueiam interação.
- **PRO-NFR-03:** gráficos, replay e cards têm alternativa textual, contraste AA, navegação por leitor de tela e respeito a reduzir movimento.
- **PRO-NFR-04:** compartilhamento usa allowlist e remoção de metadados; dados sensíveis não entram em logs/analytics.
- **PRO-NFR-05:** indicadores e filas são isolados por usuário, idempotentes e recuperáveis offline.
- **PRO-NFR-06:** layouts funcionam em 320–430 px, textos longos, fonte ampliada e orientação suportada.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| PRO-AC-01 | Dados registros de dois períodos, os indicadores usam a mesma regra/unidade/fuso e mostram cobertura. | PRO-010/030; RN-02 | P65–P72 |
| PRO-AC-02 | Dado peso/meta com dados insuficientes, não há projeção apresentada como fato e as hipóteses ficam visíveis. | PRO-050/080 | C53; X30 |
| PRO-AC-03 | Dado gráfico, leitor de tela obtém período, valores e resumo equivalentes sem depender da imagem. | PRO-040; PRO-NFR-03 | P65–P70; X89 |
| PRO-AC-04 | Dados poucos registros, INSIGHTS/BALANCE/FORECAST limitam a conclusão ou recusam gerar padrão. | PRO-070/080/090/100 | X26–X30 |
| PRO-AC-05 | Dado card, somente métricas selecionadas saem na imagem/compartilhamento e nome/local/saúde sensível começam ocultos. | PRO-120/130; RN-07 | X92–X93 |
| PRO-AC-06 | Dada sequência com descanso/pausa elegível, o detalhe explica a preservação e não conta o dia como falha. | PRO-150; RN-05 | G17 |
| PRO-AC-07 | Dados marcos 1/3/7/14/30/60/100/365, cada estado e critério é reproduzível e não dispara duplicado após sync. | PRO-140/200; RN-06 | G16–G18; V16–V18 |
| PRO-AC-08 | Dado desafio opt-in, recusar/sair não altera registros nem bloqueia recursos; reprocessar não duplica progresso. | PRO-160/170 | G22–G24 |
| PRO-AC-09 | Dada exclusão de registro que sustentava conquista, o estado é recalculado com histórico e sem prêmio duplicado. | PRO-200; RN-08 | G19–G21 |
| PRO-AC-10 | Dada gamificação desativada, nenhuma celebração/som/notificação desse tipo aparece e o histórico permanece. | PRO-170 | G24 |
| PRO-AC-11 | Em modo avião, indicadores e replay disponíveis localmente funcionam; exportação externa pendente não apaga dados. | PRO-190 | C52; X91 |
| PRO-AC-12 | Com movimento reduzido, replay/celebrações mantêm conteúdo e controles sem animações obrigatórias. | PRO-NFR-03 | X87–X89; X91 |

## 8. Rastreabilidade de testes

- **Unitários:** PRO-UT-01 agregação/cobertura; PRO-UT-02 comparação de períodos; PRO-UT-03 peso/unidades/projeção; PRO-UT-04 sequência/pausas/fuso; PRO-UT-05 critérios/idempotência de conquista; PRO-UT-06 cenários/incerteza; PRO-UT-07 allowlist de compartilhamento; PRO-UT-08 relações não causais.
- **Integração:** PRO-IT-01 snapshots dos domínios; PRO-IT-02 recálculo após correção/exclusão; PRO-IT-03 sync offline; PRO-IT-04 desativação de gamificação; PRO-IT-05 metadados de imagem/exportação; PRO-IT-06 isolamento entre usuários.
- **Componente/E2E:** PRO-E2E-01 dashboard/períodos; PRO-E2E-02 gráfico acessível; PRO-E2E-03 poucos registros; PRO-E2E-04 replay; PRO-E2E-05 card/privacidade; PRO-E2E-06 sequência/pausa; PRO-E2E-07 conquistas/desafios; PRO-E2E-08 cenários.
- **Não funcionais:** PRO-NFT-01 acessibilidade; PRO-NFT-02 desempenho de agregações/replay; PRO-NFT-03 privacidade/metadados/logs; PRO-NFT-04 larguras/fonte/movimento.

## 9. Dependências e limites

Consome contratos de todos os domínios, mas não pode acoplar-se às suas tabelas internas sem versão de leitura. O conflito com a regra histórica “zero gamificação” precisa ser registrado pelo Codex antes da implementação de §20; os demais indicadores permanecem válidos. Nenhum resultado de teste, pesquisa externa ou validação visual foi presumido.
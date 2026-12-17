# Trabalho — Design

**Estado:** desenho lógico para integração. Fecha a lacuna de especificação; não presume colaboração, gravação ou integrações corporativas.

## 1. Arquitetura

O trabalho reutiliza a agenda, mas mantém semântica própria:

- `AGO.events` é a fonte única de data/hora/local/fuso. `TRA.meeting_profiles` estende o evento com tipo, participantes textuais, preparação e privacidade.
- `engines/trabalho`: capacidade, cenários de prazo/escopo, foco líquido e revisão semanal; funções puras.
- `state/trabalho`: projetos, entregas, notas, decisões, ações, foco, revisões e snapshots.
- `ui/trabalho`: contextos T17–T24/T28/T30/T32, projetos, capacidade e revisão.
- `integration/assistant`: somente propostas validadas de pauta/resumo/ações; nunca escrita direta.

Não haverá uma segunda tabela de compromissos de trabalho que possa divergir da agenda.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Reunião | `/trabalho/reuniao/[eventId]`, `/trabalho/reuniao/[eventId]/notas` | rascunho, confirmada, em andamento, encerrada, cancelada |
| Contextos | `/trabalho/contexto/[type]` | individual, daily, apresentação, presencial, entrevista, planejamento, workshop, retrospectiva |
| Projetos | `/trabalho/projetos`, `/trabalho/projeto/[id]` | ativo, pausado, atrasado, capacidade insuficiente, arquivado |
| Foco | `/trabalho/foco/[id]` | objetivo, foco, pausa, interrupção, retomada, resultado |
| Capacidade/cenários | `/trabalho/capacidade`, `/trabalho/cenario/[id]` | cobertura, excedente, hipótese, proposta, aplicado/recusado |
| Revisão | `/trabalho/revisao-semanal`, `/trabalho/retrospectiva/[id]` | rascunho, prévia, aplicada, desfeita |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `meeting_profiles` | `event_id`, `user_id`, `meeting_type`, `schema_version`, `participants_json`, `prep_state`, `privacy`, `revision` |
| `meeting_agendas` / `meeting_notes` | evento, itens/ordem, conteúdo, estado rascunho/confirmado, revisão |
| `decisions` | evento/projeto, texto, decidido_em, estado, fonte, revisão |
| `action_items` | origem, responsável textual, prazo, estado, task_id?, confirmado_em, revisão |
| `projects` / `milestones` / `deliverables` | nome, estado, prioridade, prazo, estimativa, escopo, revisão |
| `project_links` | projeto, evento/tarefa/decisão/ação, tipo, revisão |
| `focus_sessions` / `interruptions` | objetivo, intervalos, pausas, origem opcional, resultado, op_id |
| `capacity_snapshots` | período, fontes autorizadas, cobertura, capacidade/carga/excedente, regra/versão |
| `work_scenarios` | base_revisions, hipóteses, mudanças/não alocados, inverso, estado |
| `weekly_reviews` | período, resumo, decisões, proposta, estado, applied_at?, inverse_json |

`participants_json` não pressupõe conta PYRE. `action_items.task_id` só é preenchido após confirmação; responsável externo continua textual até existir integração real.

## 4. Capacidade, reuniões e revisão

1. Obter intervalos ocupados por contratos de `AGO`, respeitando quais calendários/categorias o usuário autorizou para cálculo profissional.
2. Aplicar estimativas válidas e reservas de foco/pausas. Dados ausentes reduzem cobertura; não viram capacidade infinita.
3. Calcular carga/excedente por período e gerar cenários com alterações e não alocados. Nada é aplicado pelo cálculo.
4. Aplicar cenário/revisão por patch transacional de `AGO`, com `base_revisions`, inverso e auditoria.

Editar horário de reunião altera o `event` e o `meeting_profile` na mesma transação. Notas e decisões confirmadas são preservadas. Encerrar reunião não conclui automaticamente entregas/ações.

Foco líquido usa os intervalos válidos e interrupções registradas. Tempo de reunião não é somado a foco profundo sem vínculo/regra explícita.

## 5. Offline, privacidade e conflitos

- Reuniões, notas, projetos e foco funcionam offline. Links/documentos externos mantêm apenas metadados até haver cópia autorizada.
- Revisão semanal e cenários usam propostas/versões; sync interrompido não aplica metade do plano.
- A projeção para widgets, busca e módulos pessoais aplica `privacy` e minimização. Links, participantes e notas profissionais são omitidos por padrão.
- Dois dispositivos editam por revisão otimista. Decisões/ações confirmadas não usam merge textual automático; o conflito é apresentado.
- Histórico de prazo/escopo/decisão guarda autor, antes/depois, comando e inverso quando aplicável.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Agenda de trabalho | A. calendário separado; B. extensão da agenda única; C. copiar evento para cada módulo | **B**, evita divergência e permite conflitos com treino/sono/vida pessoal. |
| Escopo de projetos | A. PM completo com Gantt/automações; B. projetos/entregas/ações essenciais; C. apenas notas soltas | **B nesta fase**, cobre T32 e §17.7 sem inflar o produto; A só com necessidade comprovada. |
| Colaboração | A. simular atribuição/notificação; B. responsável textual/local; C. colaboração em tempo real desde já | **B**, com C como projeto separado. A é rejeitada por falsa funcionalidade. |
| Capacidade | A. considerar toda hora livre disponível; B. fontes autorizadas + cobertura + reservas; C. IA estimar sem dados | **B**, explicável e compatível com privacidade. |
| Notas por IA | A. aplicar resumo/ações direto; B. rascunho com diff/confirmação; C. proibir assistente | **B**, mantém utilidade e controle. |
| Revisão semanal | A. salvar cada mudança isoladamente; B. proposta transacional com inverso | **B**, evita plano parcial e permite desfazer. |

## 7. Segurança e acessibilidade

Autorização por usuário em todas as entidades; nenhum dado de participante externo é usado para localizar/contatar pessoa sem consentimento. Notas, links e decisões não entram em logs. Compartilhamento usa prévia de privacidade e allowlist.

Pauta, notas, capacidade e retrospectiva suportam teclado, leitor de tela, foco previsível, texto ampliado e labels. Indicadores de atraso/capacidade não dependem apenas de cor. Layouts longos funcionam em 320–430 px.

## 8. Estratégia de testes

- **Puros:** TRA-UT-01…06, com capacidade parcial, sobreposição, cenários, foco, vínculos e inverso.
- **Integração:** reunião/evento atômicos, revisão semanal, sync offline, auditoria, documentos/permissões e isolamento.
- **E2E:** reunião/decisões; oito contextos; projeto/capacidade; foco/interrupção; revisão/desfazer; retrospectiva/ações.
- **Privacidade:** projeções para widget/compartilhamento e busca não podem vazar títulos, links ou participantes.
- **Não funcionais:** acessibilidade, históricos grandes, 320–430 px, teclado, fonte ampliada e movimento reduzido.

## 9. Dependências e limites

Depende de `CTA`, `AGO` e `PRO`. Colaboração multiusuário, gravação/transcrição, armazenamento de documentos e integrações corporativas exigem projetos, custos e aprovações próprias. O desenho não cria esses recursos.
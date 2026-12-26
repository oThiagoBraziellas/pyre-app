# Trabalho — Requisitos

**Domínio:** §17.7 · **Prefixo:** `TRA` · **Estado:** especificado; lacuna de especificação no `pyre-core`; implementação e runtime não verificados.

## 1. Objetivo e fontes

Transformar reuniões, projetos, entregas e trabalho profundo em próximos passos rastreáveis, respeitando capacidade, compromissos fixos e a separação entre vida pessoal e profissional.

- Brief: §17.2, §17.7, §18 (reuniões), §19, §23–§28.
- Frames primários: P30, P56, P70; T17–T24, T28, T30, T32.
- Frames complementares: X10–X12, X23–X25, X29, X31–X32, X91; C33–C34 e P41–P48 para agenda compartilhada.
- Legado: não existe seção dedicada a trabalho no `pyre-core`; R3/R9/R10/R13–R15 fornecem apenas contratos compartilhados.

Os frames T17–T24 comprovam variações de reunião/contexto, mas não comprovam colaboração multiusuário, gravação, transcrição ou integrações externas.

## 2. Atores

- **Titular:** prepara reuniões, registra decisões, organiza projetos e executa foco.
- **Motor de capacidade:** calcula carga, prazos e conflitos a partir da agenda autorizada.
- **Participantes externos:** aparecem somente como dados informados/autorizados; não se pressupõe conta PYRE ou sincronização colaborativa.
- **Assistente opcional:** propõe pautas/resumos/ações por schema, com revisão; não altera registros diretamente.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| TRA-010 | O sistema deve criar reuniões vinculadas à agenda com tipo, participantes informados, local/link, duração, fuso, preparação e privacidade. | C34; P43; T17–T24 | Must |
| TRA-020 | O sistema deve oferecer pautas, notas, decisões e próximas ações por reunião, distinguindo rascunho de registro confirmado. | T17–T24; X23 | Must |
| TRA-030 | O sistema deve oferecer contextos individual, daily, apresentação, presencial, entrevista, planejamento, workshop e retrospectiva com campos e ações específicos. | T17–T24 | Must |
| TRA-040 | O sistema deve manter projetos, entregas, marcos, prazos, estado e vínculo com tarefas/reuniões, sem exigir metodologia única. | T32; X10–X12 | Must |
| TRA-050 | O sistema deve calcular capacidade por período usando estimativas, eventos fixos, foco, pausas e compromissos pessoais autorizados, sem expor detalhes privados. | X29; P30 | Must |
| TRA-060 | Quando prazo/projeto não couber, o sistema deve mostrar itens excedentes e propor cenários de prioridade/data/escopo para confirmação. | X10–X12; X30 | Must |
| TRA-070 | O sistema deve registrar sessões de trabalho profundo com objetivo, duração, pausas, interrupções e resultado, integrando foco à agenda. | T28; T30 | Must |
| TRA-080 | O sistema deve permitir capturar interrupções com origem opcional e retomada, sem transformar toda interrupção em tempo produtivo. | T30; X77 | Should |
| TRA-090 | A revisão semanal deve consolidar entregas, pendências, decisões, capacidade e próxima semana, permitindo aceitar/editar o plano proposto. | X31–X32 | Must |
| TRA-100 | A retrospectiva deve gerar resultados, aprendizados e ações futuras rastreáveis, sem apagar decisões ou métricas anteriores. | T24; X91 | Should |
| TRA-110 | Próximas ações devem poder virar tarefas com responsável textual, prazo, projeto e origem da reunião, preservando o vínculo ao confirmar. | T17–T24; §17.7 | Must |
| TRA-120 | Reunião presencial deve considerar local, deslocamento e horário de saída na agenda, sem expor localização a outros módulos sem consentimento. | T20 | Must |
| TRA-130 | Entrevista e apresentação devem manter roteiro, documentos/links e preparação com acesso privado e estado de indisponibilidade claro. | T19; T21 | Should |
| TRA-140 | Workshop deve registrar ideias, atividades e votações informadas, sem presumir votação colaborativa em tempo real. | T23 | Should |
| TRA-150 | O sistema deve distinguir eventos/trabalho pessoais e profissionais na apresentação e no compartilhamento, aplicando minimização por destino. | §26; P30; T20 | Must |
| TRA-160 | O núcleo de reuniões, notas, projetos e foco deve funcionar offline; links/documentos externos indicam quando não estão disponíveis localmente. | C58; §24 | Must |
| TRA-170 | O sistema deve manter histórico de decisões, alterações de prazo/escopo e automações com autor/comando e reversão quando aplicável. | X23–X25 | Must |
| TRA-180 | O assistente pode propor pauta, resumo ou próximas ações, mas toda mutação deve ser validada, revisada e reversível. | §19; X15–X23 | Should |

## 4. Regras de negócio

- **TRA-RN-01 — Agenda única:** reunião é uma especialização de evento, não uma cópia divergente. Alterar horário atualiza a mesma identidade e preserva notas/decisões.
- **TRA-RN-02 — Capacidade explicável:** cálculo usa somente calendários/estimativas autorizados, mostra cobertura e nunca trata ausência de registro como disponibilidade infinita.
- **TRA-RN-03 — Prazo ≠ execução:** mudar prazo ou prioridade não marca entrega concluída nem move eventos fixos; toda proposta gera diff/inverso.
- **TRA-RN-04 — Decisão confirmada:** rascunho de nota/decisão/ação não vira registro oficial até confirmação; exclusões mantêm histórico de auditoria.
- **TRA-RN-05 — Foco líquido:** pausas e interrupções seguem regra explícita; tempo de reunião não é automaticamente somado a trabalho profundo.
- **TRA-RN-06 — Privacidade profissional:** títulos, participantes, links e notas de trabalho não aparecem em compartilhamentos, widgets ou módulos pessoais sem opt-in granular.
- **TRA-RN-07 — Sem colaboração presumida:** uma ação atribuída a terceiro é apenas texto local até existir integração/conta real; o app não afirma que o terceiro foi notificado.
- **TRA-RN-08 — Contexto extensível:** novos tipos de reunião/projeto usam schema/versionamento e componentes contextuais, sem duplicar a entidade de agenda.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| TRA-E-01 | Reunião ultrapassa o horário | Calcular impacto, preservar notas e oferecer replanejamento sem encerrar automaticamente o registro sem confirmação. |
| TRA-E-02 | Projeto acima da capacidade | Mostrar excedente por período e cenários; não redistribuir silenciosamente. |
| TRA-E-03 | Link/documento externo offline | Manter metadados e ações locais, sinalizar conteúdo indisponível e permitir anexar cópia autorizada. |
| TRA-E-04 | Próxima ação sem responsável/prazo | Permitir rascunho, mas sinalizar campos pendentes antes de entrar no plano confirmado. |
| TRA-E-05 | Exclusão de projeto com ações/reuniões | Exigir arquivar ou escolher vínculos; histórico não desaparece em cascata silenciosa. |
| TRA-E-06 | Mudança de fuso em reunião | Preservar instante e fuso dos participantes quando informados; explicar horário local atual. |
| TRA-E-07 | Dados profissionais em widget/compartilhamento | Ocultar por padrão e oferecer prévia de privacidade antes de qualquer saída. |
| TRA-E-08 | Sync interrompido durante revisão semanal | Não aplicar metade do plano; retomar transação ou manter proposta pendente. |
| TRA-E-09 | Assistente sugere ação sem suporte | Marcar como rascunho/incerta e bloquear aplicação até revisão. |
| TRA-E-10 | Terceiro sem conta/integração | Não exibir “notificado” ou “aceito”; manter responsável como texto e oferecer compartilhamento manual quando suportado. |

## 6. Requisitos não funcionais

- **TRA-NFR-01:** capacidade, prazos, foco e cenários são funções puras/testáveis com `now`, fuso e cobertura explícitos.
- **TRA-NFR-02:** notas, participantes, links e decisões são isolados por usuário e redigidos de logs/analytics; exportação respeita privacidade.
- **TRA-NFR-03:** visão semanal, formulários e retrospectivas são acessíveis por teclado/leitor de tela, texto ampliado e sem dependência de cor.
- **TRA-NFR-04:** operações locais e sync são transacionais/idempotentes; revisão semanal não aplica metade das mudanças.
- **TRA-NFR-05:** listas e históricos usam paginação/virtualização e funcionam em 320–430 px, textos longos e movimento reduzido.
- **TRA-NFR-06:** integrações de calendário/documentos/colaboração só são anunciadas após verificação real de permissão e plataforma.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| TRA-AC-01 | Dada reunião criada, agenda, pauta, notas e decisões referenciam o mesmo evento após edição de horário. | TRA-010/020; RN-01 | C34; T17 |
| TRA-AC-02 | Dados T17–T24, cada tipo apresenta campos/ações próprios e preserva os dados comuns de agenda. | TRA-030 | T17–T24 |
| TRA-AC-03 | Dado projeto com entregas/prazos, a capacidade mostra cobertura e excedentes sem mover fixos. | TRA-040/050/060 | T32; X10–X12 |
| TRA-AC-04 | Dada sessão de foco interrompida, o tempo líquido e o resultado correspondem aos intervalos e pausas. | TRA-070/080; RN-05 | T28; T30 |
| TRA-AC-05 | Dada revisão semanal, cancelar não altera nada; aplicar é atômico e desfazer restaura o plano anterior. | TRA-090; TRA-NFR-04 | X31–X32 |
| TRA-AC-06 | Dada decisão e próxima ação confirmadas, a tarefa criada mantém origem, responsável textual e prazo sem afirmar notificação externa. | TRA-110; RN-07 | T17–T24 |
| TRA-AC-07 | Dada reunião presencial, deslocamento e saída entram no conflito de agenda e localização não vaza para widgets. | TRA-120/150 | T20 |
| TRA-AC-08 | Dados documentos externos indisponíveis, o app mantém notas/ações offline e não apresenta link como cópia local. | TRA-160; TRA-E-03 | T19; T21 |
| TRA-AC-09 | Dada mudança de prazo/escopo, o histórico mostra autor, antes/depois e permite reverter quando não houver conflito. | TRA-170 | X23–X25 |
| TRA-AC-10 | Dada ação do assistente sem suporte, ela não é aplicada automaticamente e exige revisão. | TRA-180 | X18–X23 |
| TRA-AC-11 | Em modo avião, reunião, notas, projeto e foco continuam; ao reconectar, o plano não é duplicado. | TRA-160 | C58; X31–X32 |
| TRA-AC-12 | Com leitor de tela/texto ampliado, pauta, decisões, capacidade e retrospectiva são operáveis e anunciadas. | TRA-NFR-03/05 | T17–T24; X31 |

## 8. Rastreabilidade de testes

- **Unitários:** TRA-UT-01 capacidade/cobertura; TRA-UT-02 cenários de prazo/escopo; TRA-UT-03 foco/interrupções; TRA-UT-04 vínculo reunião/ação; TRA-UT-05 privacidade por destino; TRA-UT-06 plano semanal/inverso.
- **Integração:** TRA-IT-01 agenda única; TRA-IT-02 aplicação atômica da revisão; TRA-IT-03 sync offline; TRA-IT-04 histórico/auditoria; TRA-IT-05 documentos/permissões; TRA-IT-06 isolamento entre usuários.
- **Componente/E2E:** TRA-E2E-01 reunião e decisões; TRA-E2E-02 oito contextos T17–T24; TRA-E2E-03 projeto/capacidade; TRA-E2E-04 foco/interrupção; TRA-E2E-05 revisão semanal; TRA-E2E-06 retrospectiva/ações.
- **Não funcionais:** TRA-NFT-01 acessibilidade; TRA-NFT-02 desempenho de capacidade/histórico; TRA-NFT-03 privacidade/logs/compartilhamento; TRA-NFT-04 larguras/teclado/fonte/movimento.

## 9. Dependências e limites

Depende fortemente de `AGO` para eventos, tarefas e conflitos, de `CTA` para identidade/privacidade e de `PRO` para retrospectivas. Colaboração multiusuário, gravação/transcrição, provedores de documentos e integrações corporativas não estão confirmados e exigem decisão/custo próprios. Este domínio fecha a lacuna funcional; não declara implementação existente.
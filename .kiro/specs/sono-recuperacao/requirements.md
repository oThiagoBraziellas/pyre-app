# Sono e recuperação — Requisitos

**Domínio:** §17.5 · **Prefixo:** `SON` · **Estado:** especificado; implementação e testes de runtime não verificados nesta rodada.

## 1. Objetivo e fontes

Registrar sono e energia percebida, calcular indicadores transparentes e apoiar rotina/prontidão sem diagnosticar distúrbios ou inventar recuperação quando faltam dados.

- Brief: §17.5, §19, §21, §23–§28.
- Frames primários: C22–C23, C35, C50–C51; P31–P32, P55, P61–P62, P68; X13–X14, X48, X79–X81, X94–X95.
- Contextos: T27, T30; X28 para dados insuficientes e X90 para notificações.
- Legado preservado: `pyre-core` R2, R4, R7 e R13–R15.

A existência de gráficos/integrações nos frames não comprova coleta de HealthKit, Health Connect, relógio ou sensor. Registro manual e dados ausentes são caminhos obrigatórios.

## 2. Atores

- **Titular:** registra/edita sono, meta, rotina, energia e pausas.
- **Motor de sono:** calcula duração, regularidade, médias, dívida e ganho estimado sem I/O.
- **Fonte autorizada:** fornece episódios com procedência e permissão, sem sobrescrever o registro manual sem revisão.
- **Consumidores:** Hoje, treino, notificações e progresso, sempre com versão e explicação do indicador.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| SON-010 | O sistema deve registrar deitar, despertar, despertares/duração quando informados, qualidade/energia e observações, validando intervalos e sobreposição. | C51; P55; X95 | Must |
| SON-020 | Quando o sono atravessar meia-noite, o sistema deve calcular a duração pelo intervalo real e atribuí-lo ao dia de despertar para metas diárias, mantendo a data de início visível. | §17.5; C51 | Must |
| SON-030 | O sistema deve permitir configurar meta, horários-alvo, rotina noturna, dias/turnos e lembretes sem aplicar a mesma regra a todos os dias. | C22–C23; P62; X13; X94 | Must |
| SON-040 | O sistema deve apresentar histórico, média de sete dias, regularidade, meta e gráfico com dados ausentes distintos de zero. | C50; P61; P68 | Must |
| SON-050 | O motor deve calcular dívida de sono por regra versionada, janela explícita e limites configuráveis, mostrando registros usados e “dados insuficientes” quando aplicável. | C50; core R7 | Must |
| SON-060 | O sistema deve estimar quanto dormir em um horário-alvo contribuiria para a meta, sem prometer recuperação clínica ou compensar automaticamente toda a dívida. | C50; core R7 | Should |
| SON-070 | O check-in matinal deve coletar energia percebida e fatores opcionais, permitindo pular sem bloquear o app e sem inferir diagnóstico. | X95 | Should |
| SON-080 | A rotina noturna deve oferecer desaceleração e checklist configurável, respeitando reduzir movimento, horário silencioso e conclusão opcional. | X94; X90 | Should |
| SON-090 | Quando houver dados suficientes e regra explícita, o sistema deve produzir indicador de recuperação com fatores, versão e incerteza; caso contrário, não deve produzir pontuação. | C35; P68; X28 | Must |
| SON-100 | O sistema deve fornecer a Hoje, Treino e notificações somente os indicadores autorizados, com deep link para explicação e registro. | C31/C35; core R7 | Must |
| SON-110 | O sistema deve suportar turnos, sono diurno, plantões e múltiplos episódios de sono sem assumir uma única noite por dia. | X13 | Must |
| SON-120 | Em viagem/mudança de fuso, o sistema deve preservar instantes e fusos originais, separando horário local pretendido de mudança real de rotina. | X14 | Must |
| SON-130 | O sistema deve importar episódios de fontes autorizadas com fonte/ID, deduplicar sobreposições e pedir revisão antes de substituir dado manual mais completo. | X79–X81 | Should |
| SON-140 | O titular deve poder editar/excluir registros com histórico de revisão e recálculo de indicadores e propostas ainda não aplicadas. | C51; P55 | Must |
| SON-150 | O sistema deve permitir pausar coleta/integração e revogar consentimento sem apagar o histórico local por padrão, interrompendo novos envios. | X80 | Must |
| SON-160 | O sistema deve funcionar offline para registro, consulta, timer/rotina e cálculos; sincronização posterior não pode duplicar episódios. | C58; §24 | Must |
| SON-170 | O sistema deve gerar resumo de sono para progresso/replay com período e cobertura de dados, sem transformar correlação em causalidade. | P68; X26–X27; X91 | Should |
| SON-180 | Notificações e widgets de sono/recuperação devem respeitar permissão, privacidade na tela bloqueada e horário silencioso. | T27; X83/X90 | Should |

## 4. Regras de negócio

- **SON-RN-01 — Intervalo válido:** fim posterior ao início após normalização de fuso; sobreposição exige revisão, não soma automática.
- **SON-RN-02 — Dia de referência:** indicadores diários usam o dia local de despertar; o intervalo completo permanece disponível para auditoria.
- **SON-RN-03 — Fórmula explícita:** dívida e regularidade registram versão, janela, meta e registros de entrada; mudanças de fórmula não reescrevem histórico sem recálculo identificado.
- **SON-RN-04 — Ausência ≠ zero:** dias sem registro não entram como zero nas médias nem geram pontuação de recuperação; cobertura é exibida.
- **SON-RN-05 — Precedência de fontes:** dado manual confirmado não é sobrescrito por importação; merges guardam fonte e permitem escolha/revisão.
- **SON-RN-06 — Sem conselho clínico:** textos descrevem cálculos e hábitos, não diagnosticam apneia/insônia nem recomendam tratamento.
- **SON-RN-07 — Energia separada:** energia percebida é autorrelato e não se confunde com duração, estágios ou recuperação calculada.
- **SON-RN-08 — Propostas derivadas:** mudança em sono invalida propostas de treino/agenda ainda não aplicadas que usavam o indicador antigo.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| SON-E-01 | Menos registros que o mínimo | Exibir dados insuficientes e manter registro manual; não preencher dias faltantes. |
| SON-E-02 | Sono cruza meia-noite/virada de fuso | Duração e dia de referência corretos, sem duplicar na semana. |
| SON-E-03 | Turno com dois episódios | Agregar somente conforme regra e sem sobreposição; manter episódios visíveis. |
| SON-E-04 | Fonte externa e manual divergem | Preservar ambas as versões, indicar procedência e permitir escolher/unificar. |
| SON-E-05 | Permissão de saúde revogada | Parar coleta, manter histórico permitido e oferecer registro manual. |
| SON-E-06 | Meta alterada retroativamente | Explicar se médias/dívida usam meta atual ou histórica; recálculo é identificado. |
| SON-E-07 | Registro inválido/sobreposto | Bloquear somente o intervalo conflitante e oferecer correção. |
| SON-E-08 | Notificação em horário silencioso | Não interromper; entregar no próximo resumo permitido, se ainda relevante. |
| SON-E-09 | Dados externos atrasados | Atualizar cobertura e indicadores derivados sem aplicar mudanças antigas sobre plano já confirmado. |
| SON-E-10 | Exclusão de registro usado em proposta | Invalidar a proposta e pedir nova confirmação, preservando o histórico de auditoria. |

## 6. Requisitos não funcionais

- **SON-NFR-01:** cálculos de duração, dívida, regularidade e cobertura são puros, com testes de virada de dia, fuso, turnos e limites.
- **SON-NFR-02:** dados de saúde e fontes são minimizados, isolados por usuário, sem valores sensíveis em logs/notificações bloqueadas.
- **SON-NFR-03:** gráficos possuem resumo/tabela textual; toda métrica é acessível com fonte ampliada e leitor de tela.
- **SON-NFR-04:** histórico e integrações usam paginação e sync idempotente; UI não espera rede.
- **SON-NFR-05:** estados de loading, vazio, erro, permissão negada e dados insuficientes são distinguíveis e testáveis.
- **SON-NFR-06:** animações de rotina/mascote respeitam movimento reduzido e não atrasam o registro.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| SON-AC-01 | Dado sono de 23:30 a 07:15, a duração é 7h45 e o dia de referência é o despertar, sem duplicar na semana. | SON-010/020; RN-02 | C51; P61 |
| SON-AC-02 | Dados dias sem registro, a média informa cobertura e não os trata como zero. | SON-040/050; RN-04 | C50; X28 |
| SON-AC-03 | Dada mesma janela/meta/versão, a dívida é reproduzível e lista os registros usados. | SON-050; RN-03 | C50 |
| SON-AC-04 | Dados dois episódios em plantão, o sistema valida sobreposição e aplica a regra de turno sem assumir noite única. | SON-110 | X13 |
| SON-AC-05 | Dada mudança de fuso, o histórico conserva instantes/fusos e a apresentação explica o dia de referência. | SON-120 | X14 |
| SON-AC-06 | Dada importação sobreposta a registro manual, nada é sobrescrito sem revisão e a fonte permanece visível. | SON-130; RN-05 | X79–X81 |
| SON-AC-07 | Dada recuperação sem base mínima, o app mostra dados insuficientes e não gera score/ajuste de treino. | SON-090; RN-06 | C35; X28 |
| SON-AC-08 | Dada energia autorrelatada, ela aparece separada de duração e estágios/integrações. | SON-070; RN-07 | X95 |
| SON-AC-09 | Dada edição/exclusão de sono, propostas dependentes antigas são invalidadas antes de aplicar. | SON-140; RN-08 | C51; C32 |
| SON-AC-10 | Dada revogação de permissão, novas coletas param e o registro manual continua disponível. | SON-150 | X80 |
| SON-AC-11 | Em modo avião, registrar/editar/consultar sono funciona e ao reconectar não há episódio duplicado. | SON-160 | C50–C51; C58 |
| SON-AC-12 | Com leitor de tela, os gráficos e estados de dados insuficientes possuem resumo textual equivalente. | SON-NFR-03 | C50; P61–P62 |

## 8. Rastreabilidade de testes

- **Unitários:** SON-UT-01 intervalo/meia-noite; SON-UT-02 fuso/viagem; SON-UT-03 turnos/múltiplos episódios; SON-UT-04 dívida/meta/cobertura; SON-UT-05 regularidade; SON-UT-06 dados insuficientes; SON-UT-07 precedência de fontes; SON-UT-08 invalidação derivada.
- **Integração:** SON-IT-01 CRUD/revisões; SON-IT-02 importação/deduplicação; SON-IT-03 sync offline; SON-IT-04 revogação; SON-IT-05 consumidores Hoje/Treino; SON-IT-06 isolamento e logs.
- **Componente/E2E:** SON-E2E-01 registro manual; SON-E2E-02 check-in/rotina; SON-E2E-03 plantão/viagem; SON-E2E-04 conflito de fontes; SON-E2E-05 dados insuficientes; SON-E2E-06 edição e replanejamento.
- **Não funcionais:** SON-NFT-01 acessibilidade; SON-NFT-02 desempenho de histórico; SON-NFT-03 privacidade em logs/tela bloqueada; SON-NFT-04 larguras/fonte/movimento.

## 9. Dependências e limites

Depende de `CTA`, `AGO`, `TRE` e `PRO`. Integrações reais com saúde/wearables exigem documentação, permissões, certificados e testes de plataforma. Fórmulas herdadas do `pyre-core` precisam de testes antes de serem apresentadas como atuais; nenhuma alegação de conformidade clínica ou jurídica é feita.
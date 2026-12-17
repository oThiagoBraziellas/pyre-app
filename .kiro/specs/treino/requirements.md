# Treino e esportes — Requisitos

**Domínio:** §17.3 · **Prefixo:** `TRE` · **Estado:** especificado; implementação e testes de runtime não verificados nesta rodada.

## 1. Objetivo e fontes

Planejar e executar treinos contextualizados por modalidade, preservando séries e histórico mesmo sem internet e permitindo adaptar o treino sem alterar a ficha original silenciosamente.

- Brief: §17.3, §18 (esportes), §19, §21, §23–§28.
- Frames primários: C25–C28, C35–C39; P26–P40, P53, P66, P71; X33–X48, X79–X81, X83.
- Contextos e componentes: T01–T08, T30; G09, G11, V09–V11; X40 para cronômetro externo.
- Legado preservado: `pyre-core` R2, R4, R12–R15.

O frame de uma modalidade comprova cobertura visual daquela modalidade; não comprova sensores, GPS, HealthKit ou integração nativa funcional.

## 2. Atores

- **Titular:** configura fichas, executa, pausa, substitui, compara e encerra sessões.
- **Motor de treino:** calcula rotação, volume, progressão, recordes e métricas sem I/O.
- **Fonte externa autorizada:** fornece treinos/métricas com procedência, escopo e deduplicação.
- **PYRE ADAPT:** propõe redução/substituição/compactação, sempre separada da sessão ativa até confirmação.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| TRE-010 | O sistema deve manter fichas com nome, modalidade, exercícios ordenados, séries, repetições/duração, carga/PC, descanso, circuito/supersérie e observações. | C25; P34/P39; X47 | Must |
| TRE-020 | O sistema deve oferecer biblioteca pesquisável e exercícios personalizados com grupos musculares, equipamento, mídia confiável e validação de campos. | C27–C28; P38 | Must |
| TRE-030 | Quando não houver demonstração confiável para um exercício, o sistema deve informar a ausência em vez de associar outra pose ou mídia enganosa. | §28; core R4; evidência `docs/audit-pyre.md` | Must |
| TRE-040 | O sistema deve calcular a rotação do dia a partir dos dias elegíveis, fichas, histórico e pausas, permitindo troca manual sem reescrever o histórico. | C25; P34; core R4 | Must |
| TRE-050 | O player deve mostrar exercício N de M, série, carga/reps anteriores, alvo, cronômetro de descanso com −15/pausar/+15 e ação de próxima série/exercício. | C36–C37; P35 | Must |
| TRE-060 | O sistema deve manter a sessão e o timer recuperáveis após bloqueio de tela, background, reinício ou perda de rede, usando tempos monotônicos/instants persistidos. | C36–C37; X40/X45 | Must |
| TRE-070 | O sistema deve permitir pausar, retomar, pular com motivo, adicionar série, editar valores e finalizar antecipadamente sem perder registros já concluídos. | C36–C38; X45 | Must |
| TRE-080 | Ao finalizar, o sistema deve calcular duração, volume, séries concluídas/planejadas, recordes e comparação com sessão equivalente de forma determinística. | C38–C39; P40; X41–X42 | Must |
| TRE-090 | O sistema deve manter histórico, evolução por exercício/músculo e mapa muscular com dados ausentes identificados, sem inventar recuperação ou desempenho. | C39; P40; X33–X34; X48 | Must |
| TRE-100 | Quando academia/equipamento estiver indisponível, o sistema deve oferecer substitutos por padrão de movimento, equipamento e restrições, com diff e confirmação; a ficha original permanece. | X35–X37 | Must |
| TRE-110 | Quando o tempo disponível for menor, o sistema deve propor treino compacto preservando prioridades e explicando exercícios/séries removidos ou mantidos. | X38–X39; P53 | Must |
| TRE-120 | Quando prontidão/dívida de sono indicar redução, o sistema deve mostrar a regra, diff por exercício e permitir aplicar ou recusar, sem diagnosticar condição de saúde. | C35; core R4 | Must |
| TRE-130 | O sistema deve suportar corrida contínua/intervalada com distância, duração, ritmo e percurso autorizado, distinguindo valores informados, calculados e indisponíveis. | P36; T02; X46 | Should |
| TRE-140 | O sistema deve suportar ciclismo, natação, futebol, boxe, yoga e caminhada com campos próprios de modalidade, sem reutilizar apenas um card genérico. | T03–T08 | Should |
| TRE-150 | O sistema deve suportar circuitos e superséries com ordem, rounds, transição e descanso coerentes no player e nos cálculos. | X47 | Should |
| TRE-160 | O sistema deve manter fotos privadas de evolução com criptografia/controle de acesso, exclusão e opt-in separado para qualquer compartilhamento. | X43 | Should |
| TRE-170 | O sistema deve importar treinos externos autorizados, preservar fonte e identificador externo, resolver duplicidades e permitir desconectar sem apagar histórico local por padrão. | X79–X81 | Should |
| TRE-180 | O sistema deve oferecer widgets/Live Activity/notificações de treino e descanso coerentes com a sessão real, inclusive ações e estados de encerramento. | G09/G11; V09–V11; X40/X83 | Should |
| TRE-190 | O sistema deve permitir comparar sessões por datas e métricas equivalentes, sinalizando modalidades ou condições não comparáveis. | X41–X44 | Should |
| TRE-200 | Toda ação de treino essencial deve funcionar offline; somente recursos que realmente exigem servidor devem exibir indisponibilidade e alternativa manual. | C58; §24 | Must |

## 4. Regras de negócio

- **TRE-RN-01 — Ficha ≠ sessão:** editar uma ficha não altera sessões passadas. Uma adaptação vale para a sessão/proposta identificada, salvo ação explícita “salvar na ficha”.
- **TRE-RN-02 — Cálculo no motor:** volume, tonelagem, pace, recordes e deltas são calculados de registros válidos; campos derivados não são aceitos como fonte sem validação.
- **TRE-RN-03 — Comparação justa:** recordes por exercício consideram modalidade, variação, unidade e tipo de série; não se compara carga de contextos incompatíveis sem aviso.
- **TRE-RN-04 — Tempo confiável:** duração ativa = intervalos válidos entre início/fim menos pausas registradas. O timer usa relógio monotônico quando disponível e reconcilia ao wall clock após reinício.
- **TRE-RN-05 — Edição auditável:** alteração/exclusão de série concluída gera revisão e recalcula métricas; não apaga silenciosamente histórico de sync.
- **TRE-RN-06 — Dados ausentes:** recuperação muscular e estimativas só aparecem com base mínima declarada; caso contrário, “dados insuficientes”.
- **TRE-RN-07 — Duplicidade externa:** fonte + ID externo + instante de início formam chave de deduplicação; conflito de versões não sobrescreve sessão local mais rica sem revisão.
- **TRE-RN-08 — Privacidade de mídia:** foto de evolução nunca entra em analytics, comunidade ou exportação compartilhável sem seleção explícita.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| TRE-E-01 | App fecha durante série/descanso | Ao reabrir, restaura exercício, série, valores e tempo coerente; nunca reinicia a sessão do zero. |
| TRE-E-02 | Academia lotada | Sugere substitutos/ordem alternativa com diff, preserva o que já foi executado e permite recusar. |
| TRE-E-03 | Exercício sem mídia confiável | Exibe instruções textuais existentes e aviso de mídia indisponível; não usa boneco/pose incorreto. |
| TRE-E-04 | Treino interrompido | Permite retomar, salvar parcial ou descartar com confirmação; resumo identifica sessão parcial. |
| TRE-E-05 | Sensor/GPS/permissão indisponível | Registro manual continua; métricas dependentes ficam indisponíveis e identificadas. |
| TRE-E-06 | Treino externo duplicado | Mostra origem e permite unificar/ignorar sem duplicar volume ou recordes. |
| TRE-E-07 | Valores inválidos ou unidade divergente | Bloqueia apenas o campo inválido, explica a correção e não mistura kg/lb/km/mi. |
| TRE-E-08 | Finalizar com séries pendentes | Oferece salvar parcial, retornar ao player ou cancelar; não marca plano inteiro como concluído. |
| TRE-E-09 | Muitos toques em concluir | Uma única série/evento por chave idempotente; feedback e desfazer permanecem disponíveis. |
| TRE-E-10 | Fonte externa removida | Interrompe novas coletas e preserva dados locais segundo a escolha de privacidade. |

## 6. Requisitos não funcionais

- **TRE-NFR-01:** motores de rotação, métricas, progressão, substituição e tempo são puros e testados com limites, unidades e dados ausentes.
- **TRE-NFR-02:** player mantém resposta imediata e tela ativa quando configurado; animações respeitam 60 FPS/movimento reduzido e não atrasam o registro.
- **TRE-NFR-03:** controles principais têm alvo ≥44 px, labels, valores anunciados, contraste AA e operação com uma mão/leitor de tela.
- **TRE-NFR-04:** fotos e dados de treino são isolados por usuário; URLs/mídia privada têm acesso de curta duração e não aparecem em logs.
- **TRE-NFR-05:** histórico volumoso usa paginação/virtualização; resumo e comparação não recalculam toda a base na UI.
- **TRE-NFR-06:** estados de sessão e fila sobrevivem a reinício e são idempotentes; sync não bloqueia o player.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| TRE-AC-01 | Dada ficha com ordem e metas, o player apresenta os mesmos valores e salva somente alterações confirmadas. | TRE-010/050; RN-01 | C25–C28; C36 |
| TRE-AC-02 | Dada sessão em descanso, ao fechar e reabrir offline, o timer e a série retornam de forma coerente. | TRE-060; RN-04 | C37; X45 |
| TRE-AC-03 | Dada sessão concluída, volume, duração, deltas e recordes batem com os registros e identificam ausência de base comparável. | TRE-080/090 | C38–C39; X41 |
| TRE-AC-04 | Dada adaptação por prontidão, o diff por exercício aparece antes de aplicar e recusar preserva a ficha/sessão original. | TRE-120 | C35 |
| TRE-AC-05 | Dada academia lotada, ao aceitar substituto, somente a sessão muda e o histórico registra motivo/origem. | TRE-100 | X35–X37 |
| TRE-AC-06 | Dados 30 min disponíveis para treino de 50, a proposta compacta explica o que foi preservado/removido e cabe na janela. | TRE-110 | X38–X39 |
| TRE-AC-07 | Dada modalidade T01–T08, os campos e o player correspondem ao contexto e não apenas a título/cor/ícone. | TRE-130/140 | T01–T08 |
| TRE-AC-08 | Dados circuito/supersérie, a sequência de rounds e descansos permanece correta após pausa e reinício. | TRE-150 | X47 |
| TRE-AC-09 | Dada foto privada, ela não aparece em comunidade, logs ou compartilhamento sem nova seleção explícita. | TRE-160; RN-08 | X43; X92 |
| TRE-AC-10 | Dados treinos externos duplicados, o histórico não soma duas vezes e permite revisar o conflito. | TRE-170; RN-07 | X79–X81 |
| TRE-AC-11 | Em modo avião, iniciar, pausar, concluir e salvar parcial funcionam; ao reconectar, não há sessão duplicada. | TRE-200 | C36–C38; C58 |
| TRE-AC-12 | Com leitor de tela, texto ampliado e movimento reduzido, todas as ações do player são acessíveis e o descanso é anunciado sem depender de cor. | TRE-NFR-03/06 | C36–C37 |

## 8. Rastreabilidade de testes

- **Unitários:** TRE-UT-01 rotação/pausas; TRE-UT-02 volume/unidades; TRE-UT-03 recordes comparáveis; TRE-UT-04 tempo/pausas/reinício; TRE-UT-05 compactação/substituição; TRE-UT-06 circuitos/superséries; TRE-UT-07 métricas por modalidade; TRE-UT-08 deduplicação externa.
- **Integração:** TRE-IT-01 ficha versus sessões; TRE-IT-02 restauração do player; TRE-IT-03 sync offline/idempotência; TRE-IT-04 importação e conflitos; TRE-IT-05 isolamento de fotos/dados; TRE-IT-06 revisão de séries.
- **Componente/E2E:** TRE-E2E-01 criar ficha/executar; TRE-E2E-02 academia lotada; TRE-E2E-03 treino compacto; TRE-E2E-04 interrupção/retomada; TRE-E2E-05 corrida por intervalos; TRE-E2E-06 comparação/recordes; TRE-E2E-07 mídia privada.
- **Não funcionais:** TRE-NFT-01 acessibilidade; TRE-NFT-02 timer em background/reinício; TRE-NFT-03 desempenho de histórico; TRE-NFT-04 larguras/fonte/movimento; TRE-NFT-05 revisão de storage/logs.

## 9. Dependências e limites

Depende de `CTA`, `AGO` para janelas, `SON` para prontidão, `PRO` para visualizações e contratos de sync do `pyre-core`. GPS, wearables, câmera, HealthKit/Health Connect e Live Activities exigem prova de plataforma e permissões; a especificação não declara essas integrações prontas. Nenhuma recomendação clínica ou prescrição individualizada é produzida.
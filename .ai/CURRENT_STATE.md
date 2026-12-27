2026-12-16 · Fase 0. Base 6976ead. Brief local .local-pyre/brief.md, exportação em .local-pyre/stitch_pyre_app_ui_design. VIS-01 Gemini audita referências. REQ-01 Kiro audita cobertura e escreve specs por domínio. Codex integra, inventaria e calibra navegação. Claude inativo.

## Entrega local · 16/12/2026 · fases 0–2 em paralelo
Leia MEMORY.md e DECISIONS.md. Verificação local em cópia Linux com fontes da árvore de trabalho. Não houve commit, push, deploy ou compra. T3 oferece Codex, Gemini via Antigravity, Kiro e Claude. Delegações reais em checkout compartilhado, com resultados assíncronos e troca por arquivos. Não presumir acesso cruzado ao histórico. Gemini solicitado em gemini-4-hydrogen. Kiro concluiu em amazon-ergo. Claude Sonnet listado, sem chamada de inferência, sem teste de saldo ou autenticação. Política em AGENTS.md. Drive pediu nova autenticação, cofre sem nome PYRE na busca por caminho.

| §33 | Estado | Evidência ou pendência |
|---|---|---|
| 01 Ambiente | Feito e conferido | reviews/foundation.md |
| 02 Integrações | Em andamento | Kiro entregou. Gemini solicitado. Claude não acionado por política econômica |
| 03 Coordenação | Feito e conferido | donos e fila JSON |
| 04 Economia | Feito e conferido | zero tarefas Claude |
| 05 Anexos | Em andamento | HTMLs analisados estruturalmente, PNGs em pranchas. Revisão visual individual pendente |
| 06 Extração | Feito e conferido | 334 arquivos locais |
| 07 Séries | Feito e conferido | 324 IDs e hashes distintos |
| 08 Versões | Em andamento | D1, sem aprovação individual presumida |
| 09 Escopo | Feito e conferido | revisão Kiro e dez domínios |
| 10 UX/UI | Em andamento | correções web e auditoria técnica, falta revisão visual final |
| 11 Alternativas | Feito e conferido | D3 compara cinco opções |
| 12 Arquitetura | Feito e conferido | D3 preserva app e API |
| 13 AGENTS | Feito e conferido | raiz |
| 14 Memória | Feito e conferido | .ai/MEMORY.md |
| 15 Backlog | Feito e conferido | TASKS.json e 80 tarefas de domínio com IDs únicos |
| 16 Matriz | Feito e conferido quanto à estrutura | docs/product/stitch.csv, equivalências propostas |
| 17 Especificações | Feito e conferido | 30 documentos, nenhuma task de produto presumida pronta |
| 18 Contratos | Em andamento | seis contratos iniciais em reviews/foundation.md |
| 19 Design system | Em andamento | base OLED e mascote, tokens restantes em foundation.md |
| 20 Estrutura | Feito e conferido | módulos, testes e CI existentes preservados |
| 21 Fundação | Em andamento | navegação e tokens, falta lint e validação nativa |
| 22 Experiência | Feito e conferido na web | Começar → nome → módulos → objetivo → dados opcionais → corrida → rotina → sem conta → Hoje → abas → assistente |
| 23 Testes | Feito e conferido localmente | 145 Jest, 55 Vitest com PostgreSQL, tipos e builds de app/web e backend |
| 24 Renderização | Feito e conferido por amostra | Chrome 390 e 320, sete larguras para abas. Sem aparelhos físicos |
| 25 Continuidade | Em andamento | correções após capturas. ONB-02 e QA-02 na fila |

### Retomada
Repetir no navegador com dados sintéticos e sem servidor externo. Selecionar Hipertrofia, Feminino, 28 anos, omitir altura/peso, Corrida, Moderado, Sem restrições e horários padrão. Verificar navegação, seleção acessível, alvos mínimos e recarga. Cenários restantes incluem fonte ampliada, fuso, sync interrompido, permissões, animação e dispositivos iOS/Android. Não marcar essas verificações como executadas.

## Retomada de 16/12/2026 · ONB-02
Verificado localmente em Chrome. Estudos isolado preservou 08:30 após recarga, rejeitou idade 17, confirmou rotina e abriu Hoje com duas abas. Pelo perfil, Treino abriu a configuração física. Agenda e Sono isolados exibiram seus respectivos horários e permitiram voltar para escolher Alimentação. Fluxo completo passou nas sete larguras com recarga. Capturas locais em .local-pyre/capturas/pyre-estudos-{resumo,hoje}.png. TypeScript, build web e 147 testes Jest passaram. Dados físicos opcionais em Profile. Metas internas zeradas indicam ausência de configuração e não devem ser exibidas como recomendação. Sem teste de sincronização desse perfil em produção ou aparelho nativo.
VIS-01 ainda aparecia em execução no T3 sem design.md. Aguardar conclusão assíncrona e então integrar evidências. QA-02 continua pendente.

## 17/12/2026 · Sincronização e proteção de dados locais
Em Chrome isolado, cancelar exclusão preservou o perfil após recarregar. Confirmar exclusão voltou às boas-vindas, inclusive após nova abertura. Fluxo completo passou em 320, 360, 375, 390, 393, 412 e 430 px. 150 testes de app, 55 de API em PostgreSQL descartável, tipos e builds locais passaram. Três testes de sincronização simulam troca de sessão, interrupção/reenvio e rejeição de versão antiga. Esses testes não comprovam isolamento de todas as contas em dispositivos reais. QA-02 nativo segue pendente. A consulta ao T3 indicou Gemini em execução sem entrega disponível para revisão.

## 17/12/2026 · Integração da auditoria e revisão do PR 3
Gemini gravou reviews/design.md antes de a execução encerrar por cota. O relatório descreve varredura estrutural dos 324 HTMLs e inspeção visual de 28 renders, 15 referências e nove pranchas. Não é aceite final de todas as telas. A amostra e os limites constam na seção 8. A menção a 266 refere-se à categoria DOM da tabela, não ao total de HTMLs fora da amostra.
Codex aplicou o indicador vermelho com ícone ativo branco, superfícies em escala tonal, remoção de salmão e movimento reduzido nos interruptores. Conferência em Chrome e testes locais, sem validação nativa. Pendentes a convergência do mascote no assistente, tipografia e os demais itens do relatório.
A saída após expiração agora prossegue sem apagar outra sessão. Há testes de 401 com e sem pendências e troca de usuário. 153 testes Jest passaram e o fluxo de cancelamento e exclusão foi conferido em Chrome.

## 17/12/2026 · CAL-02 · Integração da seção 7 de VIS-01

O relatório do Gemini foi recuperado após a interrupção por cota. A conferência da implementação é do Codex. A numeração abaixo segue [a auditoria](reviews/design.md).

| Item | Estado | Evidência e limite |
|---|---|---|
| 1 | Conferido no código e na web | Escala de superfícies e raios, números tabulares, tracking de títulos e cores semânticas de macros. |
| 2 | Conferido na web | Seleção branca com marcador vermelho, sem botão sobreposto. Reuso de TabBar e WebShell. |
| 3 | Conferido na web | SVG com recorte justo no onboarding e no Assistente. PNG original preservado. 26 expressões definidas, apenas estados com eventos disponíveis conectados. |
| 4 | Conferido na web | Preferência do sistema combinada com a do Perfil. Toggle usa a transição compartilhada. Falta medir em aparelhos. |
| 5 | Conferido nas telas revisadas | Cabeçalhos com P oficial, marcação concluída e ação de desfazer brancas, destaque único em Treino. |
| 6 | Conferido no código | Ícones SVG dos oito núcleos e navegação. Ícones utilitários restantes continuam na biblioteca atual. |
| 7 | Conferido no motor e por amostra na web | 32 contextos em quatro grupos, escolha automática ou manual e ausência de dados explícita. Prévia interna, sem validação de push real. |
| 8 | Conferido no código e por amostra na web | Mapa anatômico com séries concluídas, radial e barras preservados, player mantido. 64 mapeamentos de pose. Cinco exercícios sem arte correspondente usam indicação de indisponibilidade. |
| 9 | Conferido no motor e na web | Nove marcos opcionais, pausa e retomada, descanso segundo a agenda vigente. Sem reconstrução de agendas históricas. |
| 10 | Conferido na web | X02 resumo diário, X15 contexto e exemplos, X33 histórico muscular, X86 preferências com confirmação de gravação local. |
| 11 | Conferido na web | Em 1366 × 860, toast com largura 460 e margem inferior 24. Desfazer removeu a tarefa. |
| 12 | Avaliação concluída | Manter SVG e Animated conforme DECISIONS.md. Desempenho a 60/120 Hz depende de QA-02. |

Verificação local em cópia Linux do código. TypeScript, 170 testes em 29 suítes e exportação web. Chrome com dados sintéticos em 320, 360, 375, 390, 393, 412 e 430 px e desktop. Recarga imediatamente após confirmação de três alterações de preferência. Sem deploy ou alteração de backend. Estes resultados cobrem a calibração, sem declarar implementadas as demais specs de produto.

## 17/12/2026 · WEB-01
Manifesto standalone com início em /, ícone oficial, viewport com áreas seguras e ajuste de altura do teclado. Nome junto à pergunta e foco no contorno do grupo. Expo Haptics nos botões principais, abas, escolhas e interruptores. Perfil permite desativar e movimento reduzido impede os pulsos.
TypeScript, 170 testes e build:web passaram em cópia Linux. Chrome com toque em 320, 368, 390 e 430 px, teclado simulado com 342 px visíveis, envio e avanço para módulos. Verificadas as chamadas com vibração simulada, alternativa do Expo sem navigator.vibrate e silêncio com movimento reduzido. Conferidos manifesto, ícone e exclusão do rewrite. Falta validar no iPhone físico a abertura pelo ícone, áreas seguras, teclado, persistência e toque real. Sem cache offline novo.

### WEB-01 · segunda conferência
Field unificado em todos os usos de TextInput. Chrome móvel confirmou ausência de contorno, borda e sombra ao focar cadastro, busca e Assistente. Em 320, 368, 390 e 430 px, o campo se reposicionou ao simular teclado e o envio abriu os módulos. Seis transformações distintas na piscada. Progresso, foco, envio e respostas usam transições com redução de movimento. A validação física do Safari e do modo instalado segue pendente.

## ROTINA-01 · 27/12/2026
Agenda, Hoje e prévia de amanhã integradas. TypeScript sem erros, 40 suítes e 278 testes aprovados, exportação web concluída. Sem deploy. Próximo passo: validar com conta de teste e aparelho físico, incluindo desfazer e sincronização entre aparelhos. Guia em docs/rotina-por-escala.md.

## REVISAO-02 · 27/12/2026
Relatório em docs/Pyre-Revisao.html. Tipagem e exportação web concluídas. Jest 41 suítes / 287 testes. Navegação com perfil sintético em cópia separada e entradas públicas na exportação sem conta. Próximos passos: validar a API e as permissões com contas de homologação, dispositivos físicos, acessibilidade assistida e revisão especializada de conteúdo. Sem deploy.

## CONTEXT-03 · 27/12/2026
Contexto diário comum a seis telas, prévia e desfazer. Guia em docs/Plano-Integrado.md. TypeScript sem erros, 302 testes em 42 suítes, exportação web concluída. Em cópia isolada, Chromium abriu a prévia nas seis telas e passou pelo ajuste e desfazer em Treino. Restam dispositivos reais, notificações recorrentes e sincronização entre aparelhos. Sem deploy.

## VISUAL-05 · 27/12/2026
Codex concluiu o lote visual e de preenchimento. Resultado e pendências em docs/Visual-05.md. Devolução dos arquivos de src/** a Claude para continuidade de RELEASE-04. 308 testes passaram. Homologação e publicação pendentes.

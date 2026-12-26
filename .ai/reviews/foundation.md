# Auditoria de fundação · 16/12/2026
Base main 6976ead. A auditoria de 14/12 descreve outra revisão. O shell atual já usa breakpoints, o onboarding salva rascunho e MotionProvider consulta a preferência do sistema. Não reimplementar essas funções.

## Evidências e limites
- ZIP descompactado localmente em .local-pyre/stitch_pyre_app_ui_design, fora do Git. O briefing está em .local-pyre/brief.md. Para outra máquina, reextrair o anexo original. A matriz usa caminhos relativos ao diretório do ZIP, título HTML, amostra textual, contagens de elementos e SHA-256. Os rótulos de módulo, paridade, equivalência e prioridade são triagem por série e faixa. Uma pergunta, prancha ou variante pode compartilhar rota. A coluna Botões inclui teclados desenhados. Não mede interações reais.
- P01–90 preservam exploração e administração/comunidade, C01–58 definem o núcleo, X01–96 cobrem exceções e extensões, G01–24 e V01–24 são pares candidatos, T01–32 são contextos. As nove imagens avulsas incluem chama e pranchas, não nove rotas. As 22 imagens e o PDF em docs/reference complementam o ZIP. Nenhum arquivo separado de animação interativa veio no ZIP. Não houve inspeção visual individual dos 324 HTMLs.
- C03/04/05/08 incorporam o mesmo PNG com alfa, hash e690426c3443a5a228892846c4c89cd294fd4bf8ed1480ef021f468be3a907c4. Reuso sem redesenho em assets/mascot.png. A tela de nome agora apresenta o personagem e explica a volta. A abertura animada e estados expressivos continuam pendentes.
- P86 distribui oito destinos. A versão anterior agrupava treino/dieta em Corpo e calendário em Planejamento. A opção escolhida reduz um toque para essas três ações. Em compensação, Estudos e Evolução agora ficam em Mais. Medir o custo por perfil. Não fixar a ordem para todos como solução definitiva.
- C31 e X03. No cenário noturno observado, “Sem próximo bloco” exigia rolagem para reorganizar atrasos. A ação agora abre a revisão no topo, sem aplicar mudanças. Não confundir ausência de bloco com ausência de pendências. Na Agenda, retirar o fallback de array do seletor Zustand evita snapshots instáveis quando o dia está vazio.
- C40. O cabeçalho dizia Dieta, a barra Alimentação. Unificar nome completo onde couber. C04. Retirar o teclado ilustrado do HTML e usar o teclado real. C20. Uma única resposta livre sobre restrições não equivale a regras de alergia. Não certificar sugestões como seguras com base nesse campo.
- P63 e T09–16. Quem escolhe somente estudos ainda encontra objetivo físico e dados de gasto energético. Desacoplar metas e perfil antes de omitir etapas. T17–24 precisam de entidades de reunião, pauta e ações. Não transformar cada modalidade em nova aba.
- Risco de privacidade. Testar troca de conta com fila pendente, exclusão, duplicação de eventos e widget bloqueado com dados ocultos. Não assumir que uma sequência de testes de API certifica isolamento no aparelho.

## Contratos de interface
| Peça | Entrada e saída | Invariantes de QA |
|---|---|---|
| TabBar | rotas registradas, módulos e safe area → navegação por chave | Hoje/Mais sempre presentes, sem chaves repetidas, seleção anunciada, preservar dia escolhido |
| Hub e LinkRow | título, conteúdo principal, detalhe, ícone, destino e nota opcional → push | linha inteira acionável, busca e perfil, retorno previsível |
| Pergunta | etapa, valor, validador e resposta → avançar ou erro | volta sem apagar, foco no campo, erro anunciado, salvar rascunho |
| Agora | relógio, bloco e pendências → iniciar, concluir, planejar ou rever | nunca alterar a agenda ao abrir prévia, respeitar blocos fixos |
| Mascote | PNG único, moldura 64 × 60 e Reveal | manter alfa e proporção, não anunciar decoração, sem animação quando reduzida |
| Contexto T | tipo, duração, unidade, fonte e permissões → ação específica | distinguir séries, páginas, minutos e pauta. Sem dado, oferecer registro manual |

## Sistema visual
Fonte de verdade em src/ui/theme.ts e src/ui/tokens. Fundo #000000, texto #FFFFFF, ação #B90B14, tons #8F0912 e #680712. Evitar texto vermelho pequeno sobre preto. Inter, métricas tabulares, grade de 4, raios 10/14/18, borda tonal, sem sombra decorativa. Alvos de 44, ícone base 22, feedback 120 ms, transição 245 ms, revelação 480 ms. Respeitar movimento reduzido. Não atribuir progresso fictício a gráficos vazios. Padronização de gráficos, ilustrações, háptica, elevação, borda e Inter Display ainda pendente.

## Ambiente e reprodução
Node 26.15, npm, Chrome e Docker locais. O SSD recusou symlinks de npm ci. Usada cópia temporária Linux com os mesmos manifests e fontes, sem configuração de produção. App com npm ci, npm run typecheck, npm test -- --runInBand e npm run build:web. Backend em cópia limpa com npm ci, npm run typecheck, npm run build e bash test/run-integration.sh. Vitest isolado requer banco. Usar o script que prepara Postgres descartável. CI existente em .github/workflows/ci.yml. Sem lint configurado. Sem verificação remota de CI, AWS ou publicação.

## Roteiro
0–2 inventário, arquitetura e calibração → 3 entrada e conta → 4 Hoje, agenda e reversão → 5 treino → 6 alimentação → 7 sono → 8 estudos e trabalho → 9 inteligência com consentimento → 10 conquistas → 11 extensões nativas → 12 comunidade e administração → 13 acessibilidade e desempenho → 14 distribuição. Antes de promover qualquer etapa, registrar o teste, o cenário de falha e a revisão visual correspondente.

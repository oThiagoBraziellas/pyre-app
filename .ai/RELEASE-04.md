# Pyre • RELEASE-04
## Instrução de execução para Claude Code

Atue como engenheiro de produto responsável pela experiência final do Pyre. Implemente as correções no aplicativo existente, em português brasileiro. Trate a versão como candidata a lançamento amanhã. Entregue código funcional, testes e evidências. Faça o primeiro lote completo antes de qualquer polimento cosmético. Continue pelos demais lotes na mesma execução enquanto houver trabalho autorizado. Não publique.

### Contrato da tarefa

Use Sonnet, sem Opus, roteamento automático, subagentes ou gastos extras. Leia AGENTS.md, o trecho mais recente de .ai/CURRENT_STATE.md, a tarefa RELEASE-04 e as dependências imediatas de cada lote. A cópia de entrega contém a cessão de arquivos em .ai/FILE_OWNERSHIP.json. Se estiver num checkout diferente, confira essa cessão antes de editar. Respeite alterações locais e mantenha fora do escopo BMAI, infraestrutura, credenciais, produção, serviços sob medida e dados reais. Nunca leia valores de ambiente ou chaves. Sem push forçado, bypass de CI ou deploy. Não crie outro app, não substitua a stack nem regenere o projeto.

Base de referência em 27/12/2026: Expo Router, React Native, TypeScript, Zustand, SQLite e Jest. A integração anterior passou em 302 testes e 42 suítes, com exportação web. É um histórico. Execute novamente. Preserve ROTINA-01, REVISAO-02 e CONTEXT-03. Em caso de conflito, use o comportamento observado no checkout para descrever o presente e esta tarefa para o resultado desejado. Registre divergências. Não afirme que um recurso funciona só porque existe uma rota ou um desenho.

## 1. Qual experiência estamos construindo

Quem abre o Pyre precisa reconhecer o próximo compromisso, agir na hora e entender o que mudou desde a última visita. Quem acabou de almoçar e tem aula à noite precisa conseguir encaixar o treino sem refazer a agenda. Quem usa apenas Estudos precisa encontrar sua revisão sem ver metas de dieta. O app deve continuar útil com poucos dados e sem acessórios.

Para cada elemento visível, identifique a decisão, ação ou informação que ele permite e o que acontece depois do toque. Execute as decisões abaixo. Remova da superfície principal tudo que existe apenas para ocupar espaço. Mova funções raras para o contexto correto. Preserve o acesso a dados, direitos, segurança e acessibilidade. Ocultar um item não autoriza excluir tabelas, histórico ou rotas antigas.

Use como referências imediatas, conforme o lote, docs/Pyre-Revisao.html com a pesquisa por área, docs/Plano-Integrado.md, docs/rotina-por-escala.md, docs/design-system.md e docs/revisao-saude.md. Use as fontes ali vinculadas para justificar mudanças. Para decisões sem evidência, marque hipótese de produto. Não invente validação clínica, métricas, pesquisas, resultados ou aprovação de loja. Encaminhe lacunas de pesquisa ao responsável pela integração.

## 2. Lote prioritário • Perfil e configurações

Comece por src/app/(tabs)/perfil.tsx, src/app/notificacoes.tsx, src/app/conta.tsx, src/app/conexoes.tsx e src/app/widget.tsx. Hoje o Perfil empilha perfil social, progresso, sincronização, módulos, exibição, avisos, horários, metas, integrações e ações de saída. Implemente a separação abaixo reutilizando telas, sheets, linhas e rotas existentes.

**Perfil** mostra identidade pessoal mesmo sem perfil social, um resumo de progresso relevante e acesso a Editar perfil, Evolução e Configurações. Peso e medidas ficam em Evolução quando pertinentes. Comunidade é opcional. Remova o convite social dominante. Uma falha real de sincronização deve ser visível e corrigível mesmo fora de Configurações.

**Configurações** começa como uma lista curta de destinos, cada um com nome claro e resumo do valor atual quando isso ajuda. Evite grades, palco ilustrado repetido, subtítulos óbvios e dezenas de interruptores de uma vez.

| Destino | Conteúdo e comportamento |
| --- | --- |
| Minha rotina | Trabalho, aula, escala, sono, disponibilidade de treino e exceção por data. Separar mudar só hoje de alterar a rotina habitual. |
| Áreas e metas | Ativar áreas, editar objetivos e acessar preferências do plano. Só mostrar ajustes pertinentes. Sequências e pontos pertencem ao progresso. |
| Notificações | Permissão do aparelho, lembretes por área, mensagens e comunidade quando disponíveis. Uma única entrada. |
| Aparência e acessibilidade | Contraste, movimento reduzido e vibração compatível. Preferência do sistema deve ser respeitada. |
| Conexões | Agenda, saúde, relógio e widget conforme plataforma. Informar estado real, última sincronização e como desconectar. |
| Conta e privacidade | Dados pessoais, sincronização, termos, privacidade, sair e exclusão com confirmação separada. Manter rotas de suporte existentes. |

Correções obrigatórias:

1. Em Perfil a segunda linha “Notificações” altera pushCap ao tocar e retorna de seis para um. Remova esse comportamento. Se houver aplicação efetiva, use escolha explícita em Notificações, valor salvo, Cancelar e Salvar. Rastreie até o envio. Se apenas o widget calcular o limite, retire a promessa global e preserve o campo legado. Teste reabertura e falha de gravação.
2. Tire “Link do widget” e “Prévia do widget” da raiz. Nunca gere um link ao entrar. Apresente escopo, confirmação e revogação quando suportada. Sem revogação segura, suspenda novas emissões na interface e documente a dependência. Não exiba tokens em logs ou capturas.
3. Substitua “Como o Pyre te lê” por “Como o plano foi ajustado” no detalhe da sugestão. Diga quais registros foram usados e como corrigi-los. Preserve controles de desativação mesmo quando não houver sugestão.
4. Troque “Refazer a configuração inicial” por edição pontual. Se faltar uma meta, solicite só o dado necessário e volte ao ponto de origem. Cancele sem gravar mudanças parciais.
5. Mova denúncias para a área de segurança da comunidade. Restrinja moderação por autorização real. Se o servidor não garantir a autorização, registre bloqueio. Ocultar um botão não basta.
6. Separe sair, limpar dados locais e excluir conta. Antes da saída com pendências, mostre a quantidade, ofereça sincronizar ou cancelar e preserve os dados se falhar. Exija confirmação explícita de perda. Nunca anuncie exclusão remota se apenas o aparelho foi limpo.
7. Para cada controle restante, teste efeito visível, persistência após reinício, reversão e falha. Remova controles decorativos e opções exclusivas de desenvolvimento da versão distribuída. Não esconda um direito do usuário por falta de implementação. Registre o bloqueio.

**Aceite** — uma pessoa consegue mudar o horário de treino, desligar avisos, ajustar acessibilidade e sair com segurança sem refazer o onboarding. Abrir uma linha de configuração não muda um valor por acidente.

## 3. Lote de navegação, UI, texto e movimento

- src/app/index.tsx direciona a /inicio. Hoje também existe e a barra pode exibir sete ícones. Faça do plano do dia o primeiro conteúdo útil de Início, aproveitando Hoje. Preserve links antigos, cartões escolhidos e ordem personalizada. Deixe Explorar e Clubes acessíveis em Comunidade. Evite duas telas iniciais concorrentes ou dois controladores para o mesmo plano.
- Em src/ui/navigation/destinations.ts, (tabs)/_layout.tsx e QuickMenu, reduza a competição por espaço. Proposta para celular: Hoje, até duas áreas ativas de uso frequente na ordem escolhida, Áreas e Perfil. Áreas reúne outros destinos, incluindo Comunidade. Se faltarem áreas, não crie espaços vazios. Garanta acesso a agenda, tarefas e registros rápidos. Não mude abas de lugar automaticamente a cada dia. Use rótulos legíveis, estado selecionado, voltar previsível e equivalência no desktop.
- Primeiro quadro de Hoje: data, próxima ação com horário, botão de execução e restante do dia. Exemplo com dados de teste: “Treino de pernas · 18h30 · 50 min” e “Começar treino”. Com alteração pendente, mostrar “O treino mudou para depois do almoço” somente se isso for verdade e explicitar que é sugestão antes da confirmação. Prefira “Sugestão de treino às 18h30” e “Ver ajuste”. Sem agenda, oferecer uma ação de início. Dia concluído permite olhar amanhã.
- Preserve a identidade mais recente do repositório, preto sólido, branco e azul de destaque, figuras em linha, tigre e barra de anilhas. A referência anterior navy e branco gelo não deve criar um segundo tema paralelo. Sem glass, blur, degradês arbitrários, imagens falsas de usuários ou refeições, emojis ornamentais, selos de IA, frases motivacionais automáticas, scores sem explicação ou cartões dentro de cartões. Não copie outras marcas. Use tipografia existente com hierarquia consistente, números alinhados, ícones coerentes e espaçamento em tokens.
- Use o palco ilustrado onde explica uma ação. Em configurações e formulários, prefira listas simples. Preserve o tigre com reações específicas em boas-vindas, primeira conclusão e recuperação de erro. Evite repetir a mesma fala em toda tela. Verifique poses, anatomia, recorte e legibilidade. Substitua recurso ruim apenas por arte própria disponível e adequada.
- Movimento precisa mostrar causa e efeito. Ao concluir série, atualize a linha e abra descanso. Ao aceitar mudança, desloque o bloco na agenda e mostre Desfazer. Ao revisar cartão, revele resposta antes da avaliação. Use como ponto de partida 120–180 ms para toque e 200–300 ms para transições. Interrompa loops fora de foco, respeite Reduce Motion e evite vibração repetida. A interação não espera a animação. Teste toque rápido, gesto de voltar e troca de aba durante a transição.
- Textos curtos, naturais e específicos. “Não deu para salvar. Tentar de novo” deve preservar a edição. “Sem registro de sono” é diferente de “Você dormiu pouco”. Escolha um termo por conceito em todo o app. Remova termos internos como motor, quota, payload, debug e nomes de modelos nas superfícies comuns.
- Em todas as rotas, tratar primeiro uso, vazio, carregamento, sucesso, erro recuperável, offline, permissão negada, dado antigo e indisponibilidade quando aplicáveis. Sem dados fictícios em produção. Garanta foco visível, leitor de tela, teclado, fontes ampliadas, contraste, áreas seguras e alvos de toque confortáveis. Nenhum botão deve ser encoberto pela barra ou teclado.

## 4. Lote de inteligência integrada

Reutilize src/engines/contextDay.ts, src/state/contextDay.ts e src/ui/ContextDay.tsx. A mesma fotografia dos dados deve produzir a mesma sugestão em Hoje, Treino, Alimentação, Estudos, Sono e Planejamento. Não espalhe cálculos conflitantes em telas. A lógica central trabalha com registros, preferências e restrições explícitas. Evite prometer aprendizado contínuo, acesso a sensores inexistentes ou certeza médica.

Ordem de decisão: respeitar limites de segurança e permissões, preservar sessões iniciadas ou concluídas e horários fixos, reservar trabalho/aula/sono e deslocamentos conhecidos, aplicar escolhas pessoais, encaixar atividades flexíveis e mostrar o que não coube. Em empate, preferir a menor mudança viável e um desempate estável. Mudanças em cadeia devem terminar sem oscilar. Sem espaço, oferecer encurtar, adiar ou manter o original, explicando o conflito.

| Sinal | Consequência esperada |
| --- | --- |
| Plantão, aula, agenda externa e tempo disponível | Recalcular janelas de treino, estudo, hábitos e refeições flexíveis. Considerar virada do dia e descanso seguinte. |
| Sono recente, meta, energia e esforço percebido | Oferecer variante mais leve ou curta e bloco de foco menor se fizer sentido. Uma única noite não deve decidir tudo. |
| Refeição registrada ou planejada | Respeitar intervalo escolhido antes do treino. Recalcular o que vem depois. Registro ausente não comprova jejum. |
| Treino iniciado, corrida concluída ou atividade cancelada | Proteger histórico, evitar duplicidade, atualizar tempo restante e opções de descanso, estudo e refeição. |
| Prova, cartões vencidos e minutos estudados | Priorizar revisão e encaixar foco sem sacrificar automaticamente sono ou compromissos. |
| Meta alterada, sensor desconectado ou módulo desligado | Retirar sinais indisponíveis das novas decisões, explicitar incerteza e manter dados históricos. |

A prévia deve mostrar antes, depois, motivo, dados relevantes, alternativa e o que ficou de fora. Permitir manter o plano, aplicar só hoje e desfazer sem sobrescrever edição posterior. Revalidar se o relógio, a data ou um registro mudar com a prévia aberta. Persistir uma vez, evitar duplicatas e proteger alterações manuais. Não alterar silenciosamente a rotina semanal, ficha original, cardápio ou agenda externa. Verificar divergências com lembretes locais. Atualizar apenas ocorrências autorizadas e suportadas. Se não puder, avisar claramente.

Não derive calorias, hidratação, carga ou diagnóstico de um sinal isolado. Água e proteína permanecem informativas. Não usar culpa, compensação alimentar ou punição por pausa. Não transmitir dados de saúde ao assistente ou torná-los públicos por padrão. Respeitar as proteções existentes em caso de risco.

## 5. Lote de acabamento por jornada

Execute cada jornada de ponta a ponta. Onde houver funcionalidade incompleta, corrija no escopo autorizado ou retire a entrada promocional e registre o bloqueio. Preserve rotas de recuperação, segurança e dados.

| Jornada | Resultado mínimo para aceitar |
| --- | --- |
| Boas-vindas, login, recuperação e onboarding | Uma pergunta por decisão relevante, pular opcionais, retomar, corrigir, mostrar senha com controle acessível e chegar ao primeiro plano sem repetir cadastro. Permissões só quando necessárias. |
| Agenda, rotina e hábitos | Testar jornada fixa, escala alternada, folga, plantão noturno, imprevisto, pausa, recorrência e exceção. Alterar só uma ocorrência não muda a série. Permitir concluir e desfazer. |
| Treino | Ficha, biblioteca, troca de exercício, séries, carga, repetições, intervalo, pausa, retomada após fechamento e resumo consistente. Diferenciar sessão planejada de treino livre. Descanso não deve contar como falha. |
| Corrida e passos | GPS negado com alternativa manual, pausa, retomada, unidades e origem dos dados. Conferir contagem duplicada entre relógio, saúde e registro manual. |
| Alimentação | Busca com acentos, TACO, porção e unidade, código desconhecido, recentes, receitas, editar e excluir. Recalcular totais sem duplicar. Distinguir estimativa de valor cadastrado. Jejum opcional e sem pressão. |
| Estudos | Matéria, objetivo, revisão ativa, resposta, avaliação, próximo vencimento, foco, pausa e histórico. Preservar FSRS, escolha manual de duração e progresso parcial. Tempo de tela não comprova domínio. |
| Sono | Entrada manual, correção, meia-noite, fuso, fonte e conflito com wearable. Distinguir tempo na cama de sono registrado quando disponíveis. Não inventar fases. |
| Evolução | Período, unidade, base de comparação, lacunas, texto equivalente ao gráfico e acesso ao registro original. Ocultar comparação sem base. Sequências opcionais. |
| Assistente | Usar contexto permitido, explicar sugestões e confirmar alterações. Resposta útil sem modelo disponível. Evitar duplicar o plano com um segundo chat obrigatório. |
| Comunidade e comunicação | Acesso opcional, privacidade por padrão, clubes, busca, perfil, publicação, mensagens, bloqueio, denúncia e moderação. Separar conteúdo editorial de pessoas reais e impedir exposição de saúde ou localização. |
| Conta e integrações | Testar sessão expirada, sincronização interrompida, troca de conta, reconexão, permissões revogadas, widget, notificações e links profundos. Nenhum dado da conta anterior pode permanecer visível. |

## 6. Provas de aceite e decisão de lançamento

Crie regressões executáveis no padrão de src/engines/**/*.test.ts para regras puras. Para interface, use o ambiente de teste existente ou validação manual documentada. Nunca introduza atalhos de autenticação na versão distribuída.

1. Refeição às 17h30, intervalo pessoal de 60 min, treino de 50 min às 18h, estudo às 19h, cinco minutos de transição e janela livre. Esperado: prévia às 18h30 e 19h25, aplicação única e reversão segura.
2. Repita com plantão às 19h e sem outra janela longa. Não sobrepor o plantão. Explicar o que não cabe e oferecer alternativa viável.
3. Dormiu abaixo da meta e relata pouca energia. Comparar com energia alta e depois com sono ausente. Não interpretar ausência como zero. Desligar Sono e confirmar que o sinal deixa de interferir.
4. Iniciar treino ou foco, mudar agenda em seguida, fechar e reabrir. Preservar a sessão e as escolhas. Abrir prévia em duas telas, editar uma e tentar aplicar a antiga. Evitar sobrescrita.
5. Usuário só de Estudos, sem perfil social e sem permissões. Deve chegar à revisão sem propaganda de dieta, widget, treino ou comunidade.
6. Alterar notificação, cancelar, salvar, reiniciar e simular falha. Verificar valor e efeito. Tentar sair offline com pendências e cancelar. Confirmar integridade após reabrir.
7. Conferir telas de 320, 390 e 430 px, desktop, fontes grandes, teclado aberto, redução de movimento e navegação assistida. Capturar antes e depois de Perfil, Configurações, Hoje e uma jornada completa. Usar só dados sintéticos.
8. Rodar npm run typecheck, npm test -- --runInBand e npm run build:web. Verificar se o teste novo foi coletado. Listar comandos, resultados e regressões. Checar iOS e Android físicos, relógio, segundo plano, lembretes e sincronização entre dois aparelhos quando houver ambiente autorizado. Web não comprova comportamento nativo.

### Entrega obrigatória

Preencher docs/RELEASE-04.md com rotas testadas, o que foi removido, movido ou mantido e por quê, arquivos alterados, evidências, resultados reais, riscos, como reproduzir e como reverter. Marcar cada item como aprovado, falhou, bloqueado ou não testado. Informar dependências de backend, privacidade, conteúdo de saúde e lojas para revisão pelos responsáveis. Verificar ausência de dados de demonstração, links quebrados, rótulos provisórios e recursos sem saída. Não declare conformidade jurídica ou clínica.

P0 bloqueia publicação se houver perda de dados, vazamento, acesso indevido, recomendação insegura, falha de login, travamento ou fluxo essencial quebrado. P1 cobre controles sem efeito, acessibilidade impeditiva, horários inconsistentes e jornadas incompletas. P2 cobre refinamentos visuais residuais. Não rebaixe um problema funcional para cumprir prazo. Sem evidência crítica, sinalize lançamento bloqueado e indique o teste exato que falta. Feche com uma decisão por plataforma e os três riscos mais relevantes. Não termine apenas com sugestões. Entregue as alterações executadas.

## Atualização VISUAL-05 • prevalece nas decisões visuais e de conta

Continue da versão atual. Preserve as alterações já implementadas e verifique os casos restantes em docs/Visual-05.md. Não reinstale as figuras brancas ou cenas antigas nem as fotos de inspiração na abertura. A última solicitação é eliminar preenchimento que pareça inventado. Nenhum ajuste deve apagar histórico real ou tratar estimativas como medições. Antes de nova alteração, reproduza com contas de homologação sem acessar dados pessoais de produção. Documente inconsistências antigas para revisão pela pessoa, sem limpeza em massa. Examine todos os usos de Card, Tile, Palco, Carteira, MyCards e cartões independentes por rota. Qualquer anotação de validação anterior é histórica. Não publique.

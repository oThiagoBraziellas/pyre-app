# Comunidade — Requisitos

**Domínio:** §17.9 · **Prefixo:** `COM` · **Estado:** especificado como módulo opcional; P87–P90 confirmam frames recentes, mas ativação comercial/moderação exige readiness na Fase 12.

## 1. Objetivo e fontes

Permitir feed, amigos, grupos e publicações opt-in sem compartilhamento automático de saúde/localização e com controles de privacidade, denúncia, bloqueio e moderação desde o primeiro fluxo.

- Frames primários: P87 (feed), P88 (criar post), P89 (amigos/grupos), P90 (detalhe/comentários/exclusão/denúncia).
- Frames complementares: P77 (privacidade), P81–P85 (administração/moderação indireta), X92–X93 (compartilhamento privado), G24/V24 (preferências de compartilhamento).
- Brief: §17.9, §20, §21, §23–§28 e Fase 12 em §29.
- Legado: não há requisitos de comunidade no `pyre-core`; R13–R15 valem apenas como base transversal.

P87–P90 comprovam a proposta recente e a afirmação “nada é publicado automaticamente”. Não comprovam backend social, moderação operada, notificações push ou escala.

## 2. Atores

- **Membro:** escolhe participar, publica, comenta, reage, denuncia, bloqueia e exclui.
- **Visitante/não participante:** não entra na comunidade e não tem dados expostos por recusar o módulo.
- **Moderador autorizado:** trata denúncias em ambiente administrativo com menor exposição e trilha de auditoria.
- **Serviço social:** valida autorização, visibilidade, limites de abuso e moderação antes de disponibilizar conteúdo.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| COM-010 | A comunidade deve ser opcional e desativada até escolha explícita, com explicação de privacidade e possibilidade de ocultar/sair sem perder registros pessoais. | P87; §17.9 | Must |
| COM-020 | O feed deve exibir somente conteúdo autorizado, com autor, data, visibilidade, categoria, estado de moderação e paginação. | P87 | Must |
| COM-030 | O sistema deve oferecer filtros por categoria e estados vazio/carregando/erro/offline sem preencher o feed com posts fictícios apresentados como reais. | P87 | Must |
| COM-040 | Ao criar publicação, o sistema deve permitir relato, categoria, visibilidade público/amigos/somente eu, anexo explícito e registro opcional escolhido manualmente. | P88 | Must |
| COM-050 | O sistema deve mostrar prévia e nunca incluir peso, sono, calorias, localização ou fotos privadas sem seleção explícita e compatível com a visibilidade. | P88; X92–X93 | Must |
| COM-060 | O sistema deve validar texto, tamanho de mídia, tipo de arquivo, direitos declarados e limites de abuso antes de publicar. | P88; §26 | Must |
| COM-070 | O autor deve poder editar quando suportado e excluir seu post/comentário, removendo-o da comunidade sem excluir o treino/registro de origem. | P90 | Must |
| COM-080 | O sistema deve oferecer reações e comentários com contagem consistente, paginação, estados de falha e prevenção de duplicidade por retry. | P90 | Should |
| COM-090 | O sistema deve permitir responder, denunciar e bloquear a partir do conteúdo, com confirmação para bloqueio e efeito imediato no feed local. | P89–P90 | Must |
| COM-100 | O sistema deve oferecer convites, solicitações de amizade, aceitar/recusar e grupos por interesse com estados vazio e pendente. | P89 | Should |
| COM-110 | Ao bloquear, o sistema deve ocultar conteúdo e interações entre as partes conforme política, impedir novos convites/menções e preservar denúncias para moderação. | P89–P90 | Must |
| COM-120 | O sistema deve enviar denúncias com motivo, categoria e snapshot mínimo necessário para fila de moderação, sem expor dados privados adicionais. | P87/P90; P85 | Must |
| COM-130 | Conteúdo denunciado, removido, restrito ou em revisão deve respeitar o estado de moderação sem apagar evidências necessárias e sem exposição indevida. | P90; P84–P85 | Must |
| COM-140 | O sistema deve permitir configurar quem pode ver publicações, comentar, convidar e encontrar o perfil, com padrão restrito e aplicação no servidor. | P77/P88 | Must |
| COM-150 | O sistema deve permitir sair da comunidade e solicitar exportação/exclusão dos dados sociais conforme política, mantendo registros pessoais de treino/estudo intactos. | §17.1/§17.9 | Must |
| COM-160 | O feed deve usar cache identificado e permitir leitura offline do já autorizado; publicar/comentar offline só pode enfileirar com estado claro ou informar indisponibilidade. | C58; §24 | Should |
| COM-170 | O sistema deve aplicar rate limit, bloqueio de spam e validação de autorização no servidor para publicação, comentário, reação, convite e denúncia. | §26; P81–P85 | Must |
| COM-180 | Nenhuma conquista, treino, foto ou localização pode ser compartilhado automaticamente; deep links sociais respeitam autenticação e visibilidade. | P88; G24; §17.9 | Must |

## 4. Regras de negócio

- **COM-RN-01 — Opt-in verificável:** `community_membership` começa ausente/desativado; a primeira publicação exige escolha explícita de visibilidade.
- **COM-RN-02 — Autorização no servidor:** feed, detalhe, comentários, reações e mídia reavaliam visibilidade, bloqueio e moderação; esconder botão no cliente não é controle de acesso.
- **COM-RN-03 — Snapshot mínimo:** post referencia somente os campos escolhidos. Alterar/excluir o treino original não publica nem apaga automaticamente o post, salvo política explícita informada.
- **COM-RN-04 — Bloqueio prevalece:** bloqueio mais recente domina visibilidade, amizade, convites e menções; conteúdo já denunciado permanece acessível apenas à moderação autorizada.
- **COM-RN-05 — Exclusão separada:** apagar post não apaga registro pessoal; apagar conta/dados sociais segue o fluxo de `CTA`, com retenção mínima para segurança/abuso quando publicada.
- **COM-RN-06 — Contadores derivados:** reações/comentários usam chaves únicas e transações/contadores reconciliáveis; retry não duplica.
- **COM-RN-07 — Moderação auditável:** toda decisão registra operador pseudônimo, motivo, data e escopo; o moderador não recebe dados de saúde não necessários.
- **COM-RN-08 — Sem prova social fabricada:** seeds de desenvolvimento são identificados como exemplo e proibidos de aparecer como atividade real em produção.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| COM-E-01 | Usuário não participa | Nenhum perfil/feed social é criado ou exposto; módulos pessoais continuam completos. |
| COM-E-02 | Post com anexo privado por engano | Prévia mostra o campo e bloqueia a publicação até remoção/confirmação compatível; saúde sensível nunca é anexada automaticamente. |
| COM-E-03 | Publicação perde rede após envio | Estado “pendente/falhou” é visível e retry usa mesma chave; não há post duplicado. |
| COM-E-04 | Bloqueio durante conversa/comentários | Novas interações são impedidas e o feed local atualiza; denúncias existentes preservam evidência mínima. |
| COM-E-05 | Conteúdo denunciado/removido | Autor e público recebem estados adequados; recurso/moderação segue política sem expor denunciante. |
| COM-E-06 | Exclusão de post já compartilhado | Remove das superfícies controladas, sem apagar treino e sem prometer apagar cópias externas fora do controle. |
| COM-E-07 | Mídia inválida ou abuso de frequência | Rejeita com motivo recuperável e rate limit sem revelar detalhes de segurança. |
| COM-E-08 | Convite para pessoa bloqueada/inexistente | Não revela existência/estado da conta; resposta é genérica e não cria solicitação. |
| COM-E-09 | Feed cacheado após perda de acesso | Revalida ao conectar e remove conteúdo que deixou de ser autorizado; não apresenta cache como atual. |
| COM-E-10 | Denúncia sem conectividade | Não afirmar envio; permitir tentar depois ou manter rascunho protegido conforme escolha. |

## 6. Requisitos não funcionais

- **COM-NFR-01:** autorização, visibilidade, bloqueio e moderação são testados no servidor com pares de usuários e nunca apenas na UI.
- **COM-NFR-02:** feed/comentários usam paginação/virtualização, imagens otimizadas e cache limitado; falhas não bloqueiam módulos pessoais.
- **COM-NFR-03:** mídia, texto e denúncias são validados, minimizados e isolados; logs não contêm conteúdo privado desnecessário.
- **COM-NFR-04:** publicação, feed, comentários e moderação são operáveis por leitor de tela, teclado, texto ampliado e alvos ≥44 px.
- **COM-NFR-05:** operações são idempotentes; contadores reconciliáveis; retries não duplicam posts/reações/comentários.
- **COM-NFR-06:** layouts funcionam em 320–430 px, textos longos, dados ausentes, offline e movimento reduzido.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| COM-AC-01 | Dado usuário que não aderiu, nenhum perfil/conteúdo social é exposto e todos os módulos pessoais continuam disponíveis. | COM-010/180 | P87 |
| COM-AC-02 | Dada criação de post, a prévia contém exatamente relato/categoria/visibilidade/anexos selecionados e nenhum dado de saúde automático. | COM-040/050 | P88 |
| COM-AC-03 | Dado post público/amigos/somente eu, dois usuários distintos recebem somente o que a autorização do servidor permite. | COM-140; RN-02 | P88; P90 |
| COM-AC-04 | Dada exclusão do post, ele deixa o feed controlado e o treino de origem permanece no histórico. | COM-070; RN-03/05 | P90 |
| COM-AC-05 | Dado bloqueio, novos convites/interações são impedidos e o conteúdo deixa de aparecer para ambas as partes conforme política. | COM-090/110; RN-04 | P89–P90 |
| COM-AC-06 | Dada denúncia, a moderação recebe motivo e snapshot mínimo, sem dados de saúde desnecessários, e a ação fica auditada. | COM-120/130; RN-07 | P90; P85 |
| COM-AC-07 | Dados retries de post/reação/comentário, os registros e contadores não duplicam. | COM-080/170; RN-06 | P88–P90 |
| COM-AC-08 | Dado feed offline, o cache é identificado e conteúdo que perdeu autorização é removido após revalidação. | COM-160; COM-E-09 | P87; C58 |
| COM-AC-09 | Dada mídia inválida ou frequência abusiva, a operação é limitada sem revelar regras internas nem afetar registros pessoais. | COM-060/170 | P88 |
| COM-AC-10 | Dada saída/exclusão social, registros pessoais de treino/estudo permanecem e o escopo da exclusão social é explicado. | COM-150 | P77; P90 |
| COM-AC-11 | Em leitor de tela/texto ampliado, criar, comentar, denunciar e bloquear são operáveis sem depender de ícones sem rótulo. | COM-NFR-04 | P87–P90 |
| COM-AC-12 | Nenhum exemplo de P87–P90 aparece como conteúdo real de produção; seeds são identificados e isolados. | COM-RN-08 | P87–P90 |

## 8. Rastreabilidade de testes

- **Unitários:** COM-UT-01 visibilidade/bloqueio; COM-UT-02 allowlist de post; COM-UT-03 validação/rate limit; COM-UT-04 contadores/idempotência; COM-UT-05 estados de moderação; COM-UT-06 escopo de exclusão.
- **Integração:** COM-IT-01 autorização servidor com dois usuários; COM-IT-02 feed/cache/revalidação; COM-IT-03 amizade/convites/bloqueio; COM-IT-04 denúncia/moderação/auditoria; COM-IT-05 exclusão social versus registros; COM-IT-06 upload/mídia e falhas.
- **Componente/E2E:** COM-E2E-01 opt-in/feed; COM-E2E-02 criar/prévia/publicar; COM-E2E-03 comentários/reações; COM-E2E-04 amigos/grupos; COM-E2E-05 denúncia/bloqueio; COM-E2E-06 excluir post/sair; COM-E2E-07 offline/retry.
- **Não funcionais:** COM-NFT-01 acessibilidade; COM-NFT-02 desempenho/paginação; COM-NFT-03 abuso/autorização/privacidade; COM-NFT-04 larguras/fonte/movimento.

## 9. Dependências e limites

Depende de `CTA`, `ADM` para moderação e `PRO` para compartilhamento opcional. P87–P90 atendem à condição de “telas recentes” para especificar, mas não autorizam ativação sem moderação, segurança, custos e readiness. Não há deploy, contratação ou coleta real nesta rodada.
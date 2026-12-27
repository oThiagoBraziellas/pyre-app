# Pyre • Visual e contas
27/12/2026

## Alterações desta cópia

Boas-vindas, acesso, cadastro, pedido de link e redefinição têm textos diretos. Cabeçalhos, área de cartões, ficha pessoal, cartões compartilhados e seleção das áreas foram ajustados. Início prioriza o dia e as áreas escolhidas. As fotos de exemplo saíram da página. O segundo controle de limite de notificações que alterava o valor ao toque saiu do Perfil.

O catálogo preserva as 307 chaves e a geometria de referência. A compilação aplica uma paleta azul e contornos escuros a 839 posições e 307 miniaturas. As 15 cenas da rotina foram substituídas por ilustrações vetoriais de objetos. Os arquivos antigos de cenas permanecem no projeto de origem como referência, fora do componente ativo. A demonstração dos exercícios ainda alterna quadros. Não há validação individual da anatomia. Conferir especialmente barras, mãos, recortes e contornos abertos em cada exercício antes de publicar.

## Como verificar o preenchimento

- Conta nova sem dados remotos abre a seleção vazia. Nome recebido da própria conta pode aparecer. Idade, medidas, dias e horários de áreas escolhidas precisam de entrada. Há valores técnicos de referência para módulos desligados. Confirmar ao reativar.
- Criar fichas e cardápio é opcional e começa desligado. Editar o cadastro não cria uma pesagem. Um horário de estudo informado ainda cria um bloco planejado de 50 minutos, como indicado na pergunta. Planejado não equivale a concluído.
- O rascunho novo é separado por usuário. A versão antiga sem identificação fica sem retomada automática. Banco inicial com documentos sem identificação permanece no aparelho em pyre.db, separado do banco ativo pyre-accounts.db. Falta oferecer uma recuperação controlada desses registros e revisar retenção e exclusão antes da distribuição. Sem dados antigos, o banco padrão continua em uso.
- O retorno da mesma conta mantém os dados salvos. A troca com fila pendente é bloqueada e a conta anterior deve sincronizar. Ao trocar sem pendências, a base ativa é limpa e a nova sessão busca os próprios dados. Não há cópia de rascunho local após essa limpeza. Não há remoção retroativa de registros antigos no servidor. Investigar a origem de dados previamente sincronizados antes de propor correção.
- Em homologação testar usuário antigo com dados remotos, sincronização incompleta, migração, redefinição de senha, edição de uma área, reativação, permissões e duas contas no mesmo dispositivo. Rever todas as telas de estatísticas diante de metas ausentes ou iguais a zero. Verificar também se alguma integração escreve eventos ou históricos sem consentimento.

## Evidências e limites

TypeScript sem erros. 308 testes em 43 suítes. Exportação web com endereço de API fictício para teste em ambiente isolado. Chromium com respostas simuladas, autenticação, seleção vazia, bloqueio sem escolha, cadastro só de Estudos, reentrada e troca de usuário. Em 320, 430 e 1280 px foram verificados carregamento e largura do documento de login, cadastro e boas-vindas, além do fluxo em 390 px. Revisão da galeria com busca e troca de quadro. Não houve teste completo em cada rota, API real, aparelho físico ou loja. A exportação avisou sobre ios.appleTeamId ausente. Sem deploy.

## Integração sobre a RELEASE-04 (27/12/2026)

O pacote VISUAL-05 partiu de uma cópia anterior à RELEASE-04. Ele foi unido à versão publicada, não copiado por cima.

- Mantidos da RELEASE-04: Perfil enxuto, `/inicio` levando a Hoje, sugestão do dia única, ativação de uma área por vez.
- Vindos da VISUAL-05: entrada e cadastro sem palco, cartões responsivos, cenas vetoriais, exercícios pintados, dados por conta, criação de fichas e cardápio opcional.
- Desenhos: o compilador pintava de azul os vãos de gaiolas, barras e escadas e escurecia cabos. Os vãos foram marcados um a um em `scripts/print-art-holes.json` e a pasta caiu de 26 para 18 MB. Vãos pequenos ainda podem aparecer pintados.
- Sem fichas, Treino oferece os programas prontos.
- Novidades: ver `docs/pesquisa-repositorios-05.md`.

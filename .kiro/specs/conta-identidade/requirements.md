# Conta e identidade — Requisitos

**Domínio:** §17.1 · **Prefixo:** `CTA` · **Estado:** especificado; implementação e testes de runtime não verificados nesta rodada.

## 1. Objetivo e fontes

Permitir uso local imediato, criação e recuperação de conta, sessão segura, perfil, preferências, consentimentos e controle dos dados sem misturar informações entre contas.

- Brief: §15, §17.1, §19 (memória), §21, §23–§28.
- Frames primários: C01–C30, C56, C58; P01–P25, P73–P80, P86; X20–X22, X79–X81, X85–X90, X93.
- Frames de apoio: C54–C55, X14, X82–X84.
- Legado preservado: `pyre-core` R1, R10–R15.
- Evidência real disponível: `docs/audit-pyre.md` e `docs/pyre-v2-progress.md` (14/12, históricos); não são certificação da base 16/12.

A referência a um frame comprova apenas a existência da proposta visual. Não comprova que o comportamento esteja implementado. A ausência explícita de frame para recuperação de senha, exclusão e dispositivos é uma lacuna de cobertura, não autorização para retirar o requisito.

## 2. Atores e limites

- **Visitante:** usa o app local e responde ao onboarding sem criar conta.
- **Titular:** autentica-se, administra seus dados, dispositivos, consentimentos e integrações.
- **Sistema de identidade:** valida credenciais/códigos e emite/renova/revoga sessões por adaptador.
- **Serviço autorizado:** sincroniza somente dados do titular e dentro dos escopos concedidos.
- **Operador administrativo:** não personifica o usuário nem lê dados pessoais/de saúde no console; ver `ADM`.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| CTA-010 | O sistema deve permitir abrir, usar e concluir o onboarding sem login, persistindo o rascunho localmente antes de qualquer autenticação. | C01–C24; core R1 | Must |
| CTA-020 | Quando o visitante optar por sincronizar, o sistema deve oferecer cadastro e login por e-mail/senha com validação de entrada e erros genéricos que não revelem se uma conta existe. | C29; core R13 | Must |
| CTA-030 | Após o cadastro por e-mail, o sistema deve validar código de seis dígitos, expiração, tentativas e reenvio com espera; permitir pular somente para continuar no modo local. | C30 | Must |
| CTA-040 | O sistema deve oferecer recuperação de senha com token de uso único e de curta duração, invalidando sessões conforme a política de segurança; o frame específico está ausente. | §17.1, lacuna | Must |
| CTA-050 | Enquanto houver sessão válida, o sistema deve restaurá-la após reinício sem solicitar credenciais; quando expirar, deve preservar os dados locais pendentes e pedir reautenticação antes de sincronizar. | C58; core R13 | Must |
| CTA-060 | O sistema deve manter credenciais, refresh tokens e segredos de sessão fora de SQLite, logs, analytics e exportações, usando armazenamento seguro da plataforma quando disponível. | §26; P77 | Must |
| CTA-070 | O sistema deve adaptar as perguntas do onboarding às atividades escolhidas, salvando cada resposta e permitindo voltar, editar e retomar sem repetir o fluxo. | C04–C24; P04–P25 | Must |
| CTA-080 | Quando uma resposta que altera o plano for editada, o sistema deve recalcular apenas os impactos pertinentes, apresentar `Antes → Novo` e exigir confirmação antes de substituir treino, dieta ou rotina. | C24; X21–X25 | Must |
| CTA-090 | O titular deve poder consultar e editar nome, dados pessoais, objetivos, unidades, rotina e módulos, com validação, cancelamento e persistência após reinício. | P73–P75; C55 | Must |
| CTA-100 | O sistema deve permitir personalizar módulos, notificações, Hoje, tema/contraste, movimento, texto, haptics e horário silencioso sem apagar os dados de módulos desativados. | P74–P76; X85–X90 | Must |
| CTA-110 | O sistema deve registrar consentimentos separadamente por finalidade — conta, saúde/integrações, memória, voz, comunidade e compartilhamento — com versão, data, origem e possibilidade de revogação. | X21; X79–X81; P77 | Must |
| CTA-120 | O titular deve poder visualizar, corrigir, pausar e excluir cada memória usada pelo PYRE, inclusive a origem e o estado do consentimento. | X21–X22 | Must |
| CTA-130 | O titular deve poder listar dispositivos/sessões e revogar uma sessão ou todas as demais, sem expor tokens nem localização precisa. | P77; §17.1, lacuna de frame | Must |
| CTA-140 | O sistema deve exportar os dados do titular em formato legível e interoperável, com escopo e estado visíveis, excluindo segredos e dados de terceiros. | C58; P77; core R11 | Must |
| CTA-150 | O sistema deve oferecer exclusão de conta com confirmação explícita, revogação de sessões/tokens, interrupção de sincronização e eliminação ou anonimização conforme retenção publicada; registros locais não podem recriar a conta no servidor. | P77; §17.1, lacuna de frame | Must |
| CTA-160 | Quando houver troca de conta no mesmo dispositivo, o sistema deve isolar bancos, caches, filas, arquivos e chaves por `user_id`, bloqueando mutações até que a fila da conta anterior seja resolvida ou explicitamente descartada. | C58; X81 | Must |
| CTA-170 | O sistema deve solicitar cada permissão de câmera, microfone, saúde, calendário, notificações e wearables no momento de uso, oferecer alternativa quando negada e registrar somente o estado necessário. | X20; X79–X81 | Must |
| CTA-180 | O sistema deve manter a autenticação social como capacidade opcional por adaptador; só pode anunciá-la como disponível quando provedor, credenciais e fluxo real estiverem verificados. | core R1/R13; C29 não exibe social | Should |
| CTA-190 | O sistema deve permitir logout sem apagar dados locais por padrão, explicando se haverá retenção ou remoção e cancelando push/tokens antes de encerrar o acesso remoto. | P77; core R11 | Must |
| CTA-200 | Toda mutação de identidade, consentimento, dispositivo e exclusão deve produzir evento de auditoria sem senha, token, código ou conteúdo sensível. | §23/§26; P85 | Must |

## 4. Regras de negócio

- **CTA-RN-01 — Conta local:** `local_subject_id` identifica o espaço local do visitante. O vínculo com `user_id` remoto ocorre uma única vez, por migração transacional e idempotente.
- **CTA-RN-02 — Identidade:** o identificador externo imutável do provedor, e não o e-mail mutável, é a chave da conta. E-mail é normalizado para autenticação, sem ser usado como autorização.
- **CTA-RN-03 — Verificação:** pular C30 não concede verificação remota. Sincronização, comunidade e emissão de tokens exigem a garantia definida pela política de identidade.
- **CTA-RN-04 — Revogação prevalece:** uma revogação de consentimento ou sessão com versão mais recente não pode ser sobrescrita por uma concessão antiga vinda de outro dispositivo.
- **CTA-RN-05 — Exclusão não ressuscita:** operações locais criadas antes da exclusão carregam o `user_id`; tombstones e o estado `deletion_pending` impedem reenvio após confirmação.
- **CTA-RN-06 — Menor exposição:** operador, analytics e suporte recebem identificadores pseudônimos; dados de saúde não são necessários para administrar uma conta.
- **CTA-RN-07 — Consentimento ≠ permissão do SO:** os dois estados são armazenados e apresentados separadamente. Negar uma permissão não apaga registros já existentes.
- **CTA-RN-08 — Sem dark patterns:** recusar comunidade, memória ou analytics não bloqueia treino, alimentação, sono, estudos, agenda ou uso offline.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| CTA-E-01 | Sem internet no primeiro acesso | Onboarding e uso local continuam; cadastro/recuperação informam indisponibilidade sem perder respostas. |
| CTA-E-02 | Sessão expirada com fila pendente | Leitura e novos registros locais continuam; sync fica pausado até reautenticar; nenhum dado é descartado silenciosamente. |
| CTA-E-03 | Código inválido, expirado ou muitas tentativas | Mensagem recuperável, reenvio controlado e limitação de tentativas; o código nunca aparece em log. |
| CTA-E-04 | E-mail já cadastrado ou credenciais inválidas | Resposta não permite enumeração; recuperação segue disponível sem revelar detalhes. |
| CTA-E-05 | Permissão negada ou revogada | Fluxo manual equivalente permanece; integração pausa e explica como reverter a decisão. |
| CTA-E-06 | Troca de conta com operações pendentes | Exibir quantidade e opções de sincronizar ou descartar com confirmação; nunca misturar filas. |
| CTA-E-07 | Exportação interrompida | Arquivo parcial não é apresentado como completo; retomar ou gerar novamente com escopo e data. |
| CTA-E-08 | Exclusão solicitada offline | Marcar intenção localmente, bloquear novos envios e concluir no servidor ao reconectar; não afirmar exclusão remota antes da confirmação. |
| CTA-E-09 | Consentimento antigo chega após revogação | Revogação prevalece; o serviço registra o conflito sem reativar a finalidade. |
| CTA-E-10 | Falha no armazenamento seguro | Não rebaixar silenciosamente para texto puro; manter modo local protegido ou exigir nova autenticação conforme o risco. |

## 6. Requisitos não funcionais

- **CTA-NFR-01:** operações locais de perfil e preferências não aguardam rede; indicadores de sync não bloqueiam a navegação.
- **CTA-NFR-02:** formulários possuem labels, erros associados, teclado adequado, alvos ≥44 px, foco visível, contraste AA e suporte a texto ampliado/leitor de tela.
- **CTA-NFR-03:** tokens, códigos e dados de saúde são redigidos de logs; tentativas de login, código, recuperação e exportação têm limitação de abuso no servidor.
- **CTA-NFR-04:** toda consulta remota deriva o titular da sessão validada; testes de isolamento entre dois usuários são obrigatórios.
- **CTA-NFR-05:** exportação e exclusão são processadas sem bloquear a UI, com estado retomável e sem dados de outras pessoas.
- **CTA-NFR-06:** movimento e mascote respeitam reduzir movimento; nenhuma informação depende apenas de cor, animação ou haptics.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| CTA-AC-01 | Dado primeiro acesso offline, ao concluir respostas válidas, o rascunho e o plano local existem após reiniciar e nenhuma conta remota é exigida. | CTA-010/070 | C01–C24 |
| CTA-AC-02 | Dado e-mail válido, ao cadastrar, o sistema exige verificação para recursos remotos; “pular” mantém somente o modo local. | CTA-020/030; RN-03 | C29–C30 |
| CTA-AC-03 | Dado código expirado ou incorreto, ao tentar confirmar, não há sessão e o usuário pode solicitar novo código dentro do limite. | CTA-030; E-03 | C30 |
| CTA-AC-04 | Dada sessão expirada com operações pendentes, após reautenticar, a mesma fila é retomada uma única vez. | CTA-050; E-02 | C58 |
| CTA-AC-05 | Dada edição de objetivo que impacta a semana, ao confirmar, somente os itens alterados aparecem no diff e podem ser desfeitos. | CTA-080 | C24; X25 |
| CTA-AC-06 | Dado módulo desativado, suas telas e notificações deixam de aparecer, mas seus dados permanecem e reaparecem ao reativar. | CTA-090/100 | P74–P76 |
| CTA-AC-07 | Dada revogação de memória ou integração, nenhuma nova sugestão/coleta usa essa finalidade; histórico permitido permanece acessível. | CTA-110/120/170 | X21–X22; X80 |
| CTA-AC-08 | Dados dois dispositivos/sessões, ao revogar um, somente ele perde acesso; “revogar demais” preserva a sessão atual. | CTA-130 | P77 |
| CTA-AC-09 | Dada exportação concluída, o pacote contém somente dados do titular e nenhum token/segredo; uma falha não gera pacote parcial válido. | CTA-140; E-07 | C58; P77 |
| CTA-AC-10 | Dada exclusão confirmada, sessões e tokens são revogados e uma operação antiga não recria dados; a UI diferencia solicitação local de conclusão remota. | CTA-150; RN-05 | P77 |
| CTA-AC-11 | Dada troca de conta, nenhum registro, arquivo, cache ou operação da conta anterior aparece na nova. | CTA-160 | C58; X81 |
| CTA-AC-12 | Em leitor de tela, texto extra, 320–430 px e teclado aberto, todos os fluxos de conta são operáveis sem perda de foco ou conteúdo. | CTA-NFR-02 | C29–C30; P73–P77 |

## 8. Rastreabilidade de testes

- **Unitários:** CTA-UT-01 validação de e-mail/senha/código; CTA-UT-02 máquina de estados da sessão; CTA-UT-03 precedência de revogação; CTA-UT-04 escopo da exportação; CTA-UT-05 particionamento por conta.
- **Integração:** CTA-IT-01 migração visitante→conta; CTA-IT-02 refresh/revogação; CTA-IT-03 isolamento entre dois usuários; CTA-IT-04 exclusão com fila antiga; CTA-IT-05 permissões e consentimentos; CTA-IT-06 armazenamento seguro e logout.
- **Componente/E2E:** CTA-E2E-01 onboarding retomável; CTA-E2E-02 cadastro/verificação; CTA-E2E-03 recuperação; CTA-E2E-04 edição com diff/desfazer; CTA-E2E-05 exportação/exclusão; CTA-E2E-06 troca de conta offline.
- **Não funcionais:** CTA-NFT-01 acessibilidade; CTA-NFT-02 abuso/rate limit; CTA-NFT-03 inspeção de logs e pacote exportado; CTA-NFT-04 larguras, fonte ampliada e movimento reduzido.

## 9. Dependências e limites

`pyre-core` fornece decisões históricas de autenticação e sync, mas não prova o estado atual. A escolha de provedor, credenciais Apple/Google, política jurídica de retenção e validação de publicação ficam com Codex/proprietário. Nenhuma compra, contratação ou deploy faz parte desta especificação. O desenho de navegação final não bloqueia os contratos: as rotas propostas são identificadores lógicos, não destinos já aprovados.
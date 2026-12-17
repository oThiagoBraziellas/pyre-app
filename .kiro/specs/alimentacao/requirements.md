# Alimentação — Requisitos

**Domínio:** §17.4 · **Prefixo:** `ALI` · **Estado:** especificado; implementação e testes de runtime não verificados nesta rodada.

## 1. Objetivo e fontes

Registrar e planejar alimentação com rapidez, procedência dos dados, revisão antes de salvar e alternativas offline, sem transformar estimativas em prescrição ou diagnóstico.

- Brief: §17.4, §19, §21, §23–§28.
- Frames primários: C18–C21, C40–C47; P52, P57–P60, P67; X49–X64.
- Contextos: T25–T26, T29; C31 para resumo de Hoje e G/V para widgets aplicáveis.
- Legado preservado: `pyre-core` R5, R8 e R13–R15.

Frame de câmera, voz ou código de barras não comprova serviço externo, catálogo ou reconhecimento funcional. Os valores nutricionais devem vir de fonte identificada ou de entrada do usuário, nunca de exemplos apresentados como dados reais.

## 2. Atores

- **Titular:** registra, revisa, corrige, planeja e exclui dados alimentares.
- **Motor nutricional:** converte porções e agrega macros/calorias de forma determinística.
- **Catálogo local:** fornece alimentos e nutrientes com fonte, versão e licença verificáveis.
- **Serviço opcional de captura:** interpreta foto, voz ou código de barras e devolve candidatos; nunca grava diretamente no diário.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| ALI-010 | O sistema deve apresentar diário por data/refeição com calorias, macros, água, metas e estados de meta ausente/dados insuficientes. | C40; P57; P67 | Must |
| ALI-020 | O sistema deve registrar alimentos manualmente por busca, recentes, favoritos, porção e unidade, recalculando nutrientes antes de salvar. | C40–C42; core R5 | Must |
| ALI-030 | O sistema deve oferecer captura por foto e galeria com permissão contextual, compressão e descarte da imagem quando não necessária após o registro. | C41; P58; X49–X50 | Should |
| ALI-040 | O sistema deve oferecer registro por voz com transcrição editável, revisão de itens/quantidades e confirmação; microfone negado ou offline mantém entrada manual/texto. | X61; X20 | Should |
| ALI-050 | O sistema deve ler código de barras, consultar fonte identificada e tratar produto encontrado, desconhecido ou divergente sem criar nutriente fictício. | X52–X54 | Should |
| ALI-060 | O sistema deve pesquisar catálogo brasileiro/TACO offline com versão, procedência e porções; alterações de catálogo não reescrevem registros históricos. | core R5; P57 | Must |
| ALI-070 | Toda interpretação de foto, voz, texto ou código deve passar por tela de revisão com itens, gramas/porção, macros, origem, edição, remoção e recálculo. | C42; P59–P60; X50; X61 | Must |
| ALI-080 | O sistema deve salvar somente após confirmação explícita e permitir editar/excluir o registro depois, com revisão e recálculo dos totais. | C42; P60 | Must |
| ALI-090 | O sistema deve gerenciar receitas, ingredientes, rendimento, porções, favoritos e valores por porção, distinguindo cálculo de dado informado. | C45; X51 | Must |
| ALI-100 | O sistema deve considerar restrições, alergias e preferências ao filtrar/sugerir, exibindo alerta e incerteza sem prometer ausência de alérgeno. | C19–C21; X59 | Must |
| ALI-110 | O sistema deve sugerir substituições compatíveis com diff de calorias/macros/restrições, sem aplicar automaticamente. | C43; X55 | Should |
| ALI-120 | O sistema deve controlar despensa, quantidades e validade com alertas configuráveis, sem baixar estoque automaticamente sem confirmação. | X62 | Should |
| ALI-130 | O sistema deve montar plano semanal e lista de compras derivados das refeições/receitas, consolidando unidades compatíveis e preservando itens manuais. | C46–C47; X64 | Must |
| ALI-140 | O sistema deve planejar orçamento semanal e comparar custo estimado por cenário, identificando preços ausentes e data/fonte. | X56–X57 | Should |
| ALI-150 | O sistema deve apoiar registro em restaurante por menu/texto/foto e estimativa de prato, mantendo alergias e incerteza visíveis até a confirmação. | X58–X59 | Should |
| ALI-160 | O sistema deve manter diário voluntário de suplementos, separado de recomendação clínica e sem prescrição automática. | X60 | Should |
| ALI-170 | O sistema deve planejar preparo em lote, porções e armazenamento com datas/quantidades e integração opcional com despensa/compras. | X63 | Should |
| ALI-180 | O sistema deve registrar água por atalhos e histórico, com metas e unidades configuráveis, sem duplicar ingestão já presente em outro registro. | C44; T26; X26 | Must |
| ALI-190 | O sistema deve exibir “cabe nas minhas metas?” como comparação aritmética com as metas do usuário, sem classificar alimento como proibido ou prescrever compensação. | X55 | Should |
| ALI-200 | O sistema deve manter diário, busca local, água, receitas e revisão manual úteis offline; recursos dependentes de servidor devem falhar de forma recuperável. | C58; §24; core R5 | Must |

## 4. Regras de negócio

- **ALI-RN-01 — Fonte e snapshot:** cada item guarda `food_id`/versão ou receita/revisão, quantidade, unidade, nutrientes calculados e procedência; histórico não muda quando o catálogo muda.
- **ALI-RN-02 — Base de cálculo:** nutrientes de catálogo são por base conhecida (normalmente 100 g/ml); conversões caseiras exigem densidade/porção cadastrada, senão ficam pendentes.
- **ALI-RN-03 — Revisão obrigatória:** nenhum candidato de IA/OCR/voz/código vira registro sem `ConfirmMeal`; confiança baixa não preenche lacunas com valores inventados.
- **ALI-RN-04 — Alergia não é garantia:** alerta compara dados declarados e ingredientes disponíveis; ausência de alerta não certifica segurança do produto/restaurante.
- **ALI-RN-05 — Arredondamento tardio:** cálculos usam precisão interna e arredondam apenas na apresentação; totais de refeição e dia usam a mesma regra.
- **ALI-RN-06 — Receita e estoque:** consumo de ingrediente/preparo só altera despensa após confirmação; lista de compras não duplica itens já disponíveis quando a política de dedução estiver ativa.
- **ALI-RN-07 — Orçamento:** preço é estimativa com data/fonte/moeda; ausência de preço não equivale a zero e o total informa cobertura.
- **ALI-RN-08 — Correção auditável:** alterar/excluir um registro recalcula o dia e cria revisão, preservando sync idempotente e a possibilidade de desfazer quando aplicável.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| ALI-E-01 | Foto/voz sem reconhecimento confiável | Mostrar candidatos apenas com confiança e permitir corrigir, buscar manualmente ou cancelar sem salvar. |
| ALI-E-02 | Código de barras desconhecido | Permitir cadastro manual com código preservado e revisão; não preencher calorias fictícias. |
| ALI-E-03 | Câmera/microfone negado ou offline | Manter busca, texto e porções manuais; explicar o recurso indisponível sem bloquear o diário. |
| ALI-E-04 | Porção/unidade inválida | Não salvar valor negativo/NaN/infinito; indicar correção e preservar os demais itens. |
| ALI-E-05 | Alimento com alérgeno declarado ou incerto | Alertar antes de confirmar e manter aviso de incerteza; nunca prometer segurança clínica. |
| ALI-E-06 | Catálogo atualizado após registro | Histórico mantém nutrientes/versão originais; nova busca usa versão atual identificada. |
| ALI-E-07 | Ingrediente sem preço ou unidade incompatível | Subtotal informa cobertura/pendência; lista mantém itens separados quando conversão não for segura. |
| ALI-E-08 | Toque repetido em confirmar | Uma única refeição/revisão por chave idempotente e opção de desfazer. |
| ALI-E-09 | Exclusão de receita usada em registros | Histórico preserva snapshots; novos usos são bloqueados ou avisados, sem cascata silenciosa. |
| ALI-E-10 | Troca de meta durante o dia | Totais históricos permanecem; apresentação explica se a meta é atual ou a vigente na data. |

## 6. Requisitos não funcionais

- **ALI-NFR-01:** conversão, agregação, receitas, lista de compras e orçamento são funções puras com testes de unidade, arredondamento e limites.
- **ALI-NFR-02:** imagens e áudios são minimizados, privados e removidos conforme política; URLs/segredos não aparecem em logs ou analytics.
- **ALI-NFR-03:** busca e diário permanecem utilizáveis offline e com histórico paginado; captura externa não bloqueia o registro manual.
- **ALI-NFR-04:** formulários, revisão, gráficos e alertas são acessíveis por leitor de tela, texto ampliado e teclado, sem depender só de cor.
- **ALI-NFR-05:** toda consulta remota usa o titular da sessão, com isolamento entre contas e validação no servidor.
- **ALI-NFR-06:** listas funcionam em 320–430 px, textos longos, dados ausentes e movimento reduzido.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| ALI-AC-01 | Dada porção e alimento com procedência, o total da refeição/dia corresponde ao motor e ao arredondamento especificado. | ALI-020/060; RN-01/02/05 | C40–C42 |
| ALI-AC-02 | Dado retorno de foto/voz/código, nenhum item é salvo antes da revisão e confirmação; editar/remover recalcula o total. | ALI-030/040/050/070 | C41–C42; X49–X54 |
| ALI-AC-03 | Dado produto desconhecido, o app permite registro manual sem inventar nutrientes e preserva o código para futuras tentativas. | ALI-050; ALI-E-02 | X54 |
| ALI-AC-04 | Dada restrição/alergia, alternativas conflitantes são identificadas e a interface mantém a ressalva de incerteza. | ALI-100/110; RN-04 | C19–C21; X59 |
| ALI-AC-05 | Dada receita com rendimento, a porção e a lista de compras usam as quantidades corretas e não duplicam itens compatíveis. | ALI-090/130; RN-06 | C45–C47; X64 |
| ALI-AC-06 | Dado item sem preço, o orçamento mostra cobertura parcial, não trata preço ausente como zero. | ALI-140; RN-07 | X56–X57 |
| ALI-AC-07 | Dada mudança de catálogo, um registro antigo mantém seus valores/procedência. | ALI-060; RN-01 | C42; P60 |
| ALI-AC-08 | Dada refeição salva, editar/excluir cria revisão, recalcula o diário e não duplica após sync. | ALI-080; RN-08 | C42; P60 |
| ALI-AC-09 | Em modo avião, busca TACO, registro manual, água e revisão funcionam; captura remota indisponível não bloqueia salvar. | ALI-200 | C40–C44; C58 |
| ALI-AC-10 | Dado restaurante/suplemento, estimativas e registros voluntários são identificados e não geram recomendação clínica. | ALI-150/160 | X58–X60 |
| ALI-AC-11 | Dados registros de água repetidos, a mesma operação não soma duas vezes e o histórico permite desfazer. | ALI-180; RN-08 | C44; T26 |
| ALI-AC-12 | Com leitor de tela e texto ampliado, toda revisão de alimento pode ser concluída e os alertas são anunciados. | ALI-NFR-04/06 | C41–C42; P59 |

## 8. Rastreabilidade de testes

- **Unitários:** ALI-UT-01 porções/unidades; ALI-UT-02 macros/arredondamento; ALI-UT-03 receitas/rendimento; ALI-UT-04 substituições/restrições; ALI-UT-05 consolidação de compras; ALI-UT-06 orçamento parcial; ALI-UT-07 snapshots de catálogo; ALI-UT-08 idempotência de água/refeição.
- **Integração:** ALI-IT-01 revisão/confirmação; ALI-IT-02 offline/sync; ALI-IT-03 catálogo versionado; ALI-IT-04 despensa/preparo; ALI-IT-05 permissões e descarte de mídia; ALI-IT-06 isolamento entre usuários.
- **Componente/E2E:** ALI-E2E-01 registro manual; ALI-E2E-02 foto/voz com correção; ALI-E2E-03 código conhecido/desconhecido; ALI-E2E-04 receita/plano/compras; ALI-E2E-05 alergia/restaurante; ALI-E2E-06 orçamento; ALI-E2E-07 edição/desfazer.
- **Não funcionais:** ALI-NFT-01 acessibilidade; ALI-NFT-02 desempenho de busca/diário; ALI-NFT-03 segurança de imagens/logs; ALI-NFT-04 larguras/teclado/fonte/movimento.

## 9. Dependências e limites

Depende de `CTA`, `AGO` para horários/planejamento e `PRO` para tendências. TACO/catálogo, preços, OCR, visão, voz, código de barras e eventualmente LLM exigem fontes, licenças, limites e custos verificados antes de ativação. Nenhum provedor é contratado nesta rodada e nenhum resultado de reconhecimento é presumido.
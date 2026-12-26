# Alimentação — Design

**Estado:** desenho lógico para integração. Preserva `pyre-core` e não valida catálogo, OCR, visão, voz ou provedores.

## 1. Arquitetura

- `engines/nutricao`: conversões, macros, receitas, substituições, lista de compras, orçamento e snapshots; funções puras.
- `state/alimentacao`: catálogo local versionado, diário, água, receitas, despensa, planos e fila offline.
- `integration/food-capture`: adaptadores de câmera/OCR/voz/código de barras. Produzem `FoodCandidate`, nunca `MealLog`.
- `ui/alimentacao`: diário, busca, captura, revisão, receitas, plano, compras, restaurante e suplementos.
- `integration/catalog`: atualização opcional e verificada de catálogos; o pacote offline funciona sem ela.

O fluxo central é `captura/busca → candidatos → revisão → confirmação → MealLog`. A confirmação é a única fronteira que cria registro alimentar.

## 2. Rotas e estados lógicos

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Diário | `/alimentacao?date=`, `/alimentacao/refeicao/[id]` | vazio, parcial, meta ausente, offline, erro |
| Registro | `/alimentacao/registrar`, `/alimentacao/revisar/[draftId]` | captura, processando, candidatos, baixa confiança, revisão, confirmado |
| Catálogo/receitas | `/alimentacao/alimentos`, `/alimentacao/receitas/[id]` | busca local, favoritos, fonte/versão, porção inválida |
| Plano/compras | `/alimentacao/plano`, `/alimentacao/compras`, `/alimentacao/orcamento` | cobertura parcial, preço ausente, unidade incompatível |
| Despensa/preparo | `/alimentacao/despensa`, `/alimentacao/preparo/[id]` | validade, estoque insuficiente, baixa pendente |
| Restaurante/suplementos | `/alimentacao/restaurante`, `/alimentacao/suplementos` | estimativa incerta, alérgeno, registro voluntário |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `food_catalogs` / `foods` | fornecedor, versão, licença/fonte, nome, base_g_ml, nutrientes por base, porções, ativo |
| `food_portions` | alimento, rótulo, quantidade/base, gramas/ml quando conhecido, fonte |
| `meal_drafts` / `food_candidates` | origem, payload_ref mínimo, descrição, quantidade sugerida, confiança, estado, expira_em |
| `meal_logs` / `meal_log_items` | data/refeição, food/recipe snapshot, versão, quantidade/unidade, nutrientes, procedência, revisão, op_id |
| `recipes` / `recipe_ingredients` | nome, rendimento, porções, ingredientes/quantidades, instruções, revisão, fonte |
| `water_logs` | quantidade/unidade, timestamp, origem, op_id, revisão |
| `meal_plans` / `meal_plan_entries` | semana, refeição, receita/alimento, porções, revisão |
| `pantry_items` / `pantry_movements` | item, quantidade/unidade, validade, origem, movimento pendente/confirmado |
| `shopping_lists` / `shopping_items` | lista, item consolidado, quantidade, corredor opcional, origem, estado, manual |
| `price_snapshots` | item, preço, moeda, quantidade/base, fonte, capturado_em |
| `supplement_logs` | nome informado, quantidade/unidade, horário, observação, voluntário |
| `capture_assets` | tipo, storage_ref privado, estado, retenção, consentimento, expurgo |

O item do diário guarda snapshot completo dos nutrientes usados. Atualizações de `foods` não reescrevem histórico.

## 4. Cálculo e revisão

- Valores são normalizados para base conhecida e unidades canônicas; conversões desconhecidas ficam pendentes, não recebem fator inventado.
- Cálculos usam inteiros em escala ou decimal de precisão controlada. Arredondamento ocorre apenas na apresentação e nos totais finais com a mesma regra.
- `FoodCandidate` contém `source`, `confidence` e possíveis alternativas. Baixa confiança nunca escolhe silenciosamente um alimento.
- `ConfirmMeal` valida porções, restrições declaradas, revisão do draft e `op_id`; cria log e itens em uma transação.
- Alertas de alergia comparam apenas ingredientes/declarações disponíveis e sempre carregam incerteza. O motor não certifica segurança.
- Receitas calculam por rendimento e guardam a revisão. Lista de compras consolida somente unidades compatíveis; itens manuais não são removidos por recálculo.
- Preços produzem cobertura (`priced_items/total_items`); ausente não entra como zero. Preparo/baixa de estoque exige comando confirmado.

## 5. Captura, mídia e offline

- O catálogo essencial é empacotado/indexado localmente com versão e fonte. A ativação exige verificar licença/procedência da TACO ou substituto.
- Busca, diário, água, receitas e revisão manual funcionam offline. Drafts pendentes de processamento externo têm TTL e estado visível.
- Imagem/áudio pode ser processado localmente ou por adaptador remoto aprovado. Upload exige consentimento e minimização; o asset é expurgado segundo retenção.
- Resultado externo é candidato não confiável: schema, limites de tamanho/tipo, validação e revisão obrigatória antes de persistir.
- Sync usa `op_id`; edições de refeição geram revisão e recálculo; logs não são recriados por retry.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Catálogo | A. somente online; B. pacote local versionado + atualização opcional; C. scraping sem procedência | **B**, garante offline e histórico. C é rejeitada por qualidade/licença. |
| Interpretação de captura | A. salvar direto; B. candidatos + revisão; C. proibir captura | **B**, aproveita conveniência sem transformar incerteza em registro. |
| Processamento | A. sempre nuvem; B. sempre on-device; C. capability por plataforma com fallback manual | **C**, sem prometer OCR/voz/visão onde não existe e sem enviar mídia por padrão. |
| Histórico nutricional | A. referenciar alimento mutável; B. snapshot no item; C. recalcular todo histórico a cada atualização | **B**, preserva o que foi consumido/registrado e a auditoria. |
| Estoque/preparo | A. baixar automaticamente ao planejar; B. movimento confirmado; C. não integrar | **B**, evita estoque fictício e permite desfazer. |
| Orçamento | A. estimar preço ausente; B. preço com fonte/cobertura; C. omitir recurso | **B**, mantém utilidade sem apresentar estimativa como fato. |

## 7. Segurança e acessibilidade

Dados alimentares e de saúde são isolados por usuário. Imagens, códigos e suplementos não entram em logs. URLs privadas expiram e a exportação segue allowlist de `CTA/PRO`.

A revisão permite editar por teclado/leitor de tela, anuncia recálculo, associa erros aos campos e não usa somente cor para macro/alerta. Tabelas de nutrientes têm cabeçalhos e unidades. Captura por câmera/voz sempre tem alternativa manual.

## 8. Estratégia de testes

- **Puros:** ALI-UT-01…08, com porções, densidades desconhecidas, arredondamento, rendimento, restrições, compras, preços e snapshots.
- **Integração:** confirmação transacional, edição/revisão, offline/sync, catálogo atualizado, despensa/preparo, permissões, descarte de mídia e isolamento.
- **E2E:** manual, foto/voz com correção, código conhecido/desconhecido, receita/plano/compras, alergia/restaurante, orçamento, edição/desfazer.
- **Contrato de provedores:** respostas vazias, malformadas, hostis, timeout, confiança baixa e indisponibilidade; nenhum teste chama serviço pago nesta fase.
- **Não funcionais:** acessibilidade, busca/diário volumosos, 320–430 px, teclado, fonte ampliada, movimento reduzido e logs/mídia.

## 9. Dependências e limites

Depende de `CTA`, `AGO` e `PRO`. Fonte/licença do catálogo, provedores de captura, preços e visão/voz são decisões futuras com custo/privacidade. O desenho não inventa alimentos, nutrientes, preços ou resultados de reconhecimento.
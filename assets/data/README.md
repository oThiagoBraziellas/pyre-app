# Dados locais

## taco.json

Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada,
NEPA/UNICAMP, Campinas, 2011. 597 alimentos. Valores por 100 g de parte comestível.

Campos: `id` (`taco-<número do alimento na TACO>`), `name` (descrição oficial), `kcal`
(inteiro), `proteinG`, `carbsG`, `fatG` (1 casa decimal), `group` (categoria da TACO).

- Fonte primária: NEPA/UNICAMP, planilha oficial
  <https://www.nepa.unicamp.br/taco/contar/Taco_4a_edicao_2011.xls?arquivo=1>
- Arquivo usado na conversão: `data/processed/taco/taco_composicao.csv` do repositório
  <https://github.com/brolesi/taco>, commit `ed37fe8b224be49467f7648c7bc84dca9590685c`,
  gerado a partir da planilha oficial acima (DOI 10.5281/zenodo.22145839).
- Conversão: `node scripts/build-taco.mjs` (baixa o CSV do commit fixado; aceita caminho local
  como argumento). O script confere "Frango, peito, sem pele, grelhado" (159 kcal, 32 g P) e
  "Arroz, tipo 1, cozido" (128 kcal) e falha se os valores mudarem.
- Regras: "Tr" (traço, 1e-5 no CSV) e "NA"/ausente viram 0.

### Licença

O código do repositório intermediário é MIT. Os dados pertencem ao NEPA/UNICAMP e são
de acesso público. Cite a fonte primária: NEPA/UNICAMP. *Tabela Brasileira de Composição
de Alimentos (TACO)*. 4ª ed. Campinas, 2011.

# Motores de treino

Funções puras em `src/engines`, com testes ao lado. Nenhuma tela inventa número: tudo sai do que a pessoa registrou.

| Motor | Faz | Tela |
| --- | --- | --- |
| `montar` | Treino para agora, com o que há em mãos, o tempo e o que está descansado | `/treino/montar` |
| `trocas` | Troca pelo mesmo músculo, um aparelho de cada primeiro | exercício e treino aberto |
| `passo` | Sequência do fácil ao difícil com o peso do corpo | `/treino/passos` |
| `predictTime` | Tempo em outra distância, fórmula de Riegel (1977), entre 3,5 e 230 min | `/treino/ritmos` |
| `heartZones` | Faixas do ACSM sobre o batimento máximo estimado, 208 - 0,7 x idade | `/treino/ritmos` |
| `waistRatio` | Cintura pela altura | `/medidas` |
| `challengeProgress` | Desafio pessoal com prazo | `/desafios` |
| regra `semanas` do cérebro | Sugere aliviar depois de seis semanas cheias | Seu dia |

O que cada exercício pede (halteres, banco, barra fixa) está em `MOVES`, em `src/state/catalog.ts`. O treino montado é uma sessão avulsa (`templateId: 'avulso'`): não mexe nas fichas nem na rotação.
As fórmulas são estimativas de população. Precisam da revisão de um profissional antes de divulgação ampla. O material para essa revisão está em `docs/revisao-saude.md`.

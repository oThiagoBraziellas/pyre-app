# Como o Pyre decide

Código: `src/engines/brain.ts` (regras puras) e `src/state/brain.ts` (dados do aparelho e ações). Telas: `src/ui/Cerebro.tsx` e `src/app/cerebro.tsx`.

- Uma proposta por vez, ou silêncio. Segurança vem antes de tudo; depois o que afeta hoje; depois hábitos.
- Nada muda sem a pessoa escolher. Toda escolha pode ser desfeita.
- Toda proposta mostra os fatos, de onde vieram (disse, anotado, conta aproximada, dedução) e o que o app não sabe.
- O que a pessoa sente vale mais que o relógio. Fase do sono e variação dos batimentos não mudam o treino: os relógios erram demais nisso.
- Uma noite ruim sozinha não corta treino. A versão leve pede noites curtas junto com cansaço relatado.
- A meta de proteína não sobe por causa de um treino pesado: vale a média dos dias.
- Seis semanas cheias, sem nenhuma leve, rendem uma sugestão de aliviar. Uma por mês, no máximo.
- Falta de registro não é jejum nem falta de treino.
- Proposta dispensada fica quieta; dispensada de novo, por mais tempo. Escolhas são apagadas em 90 dias.

Os números em `P` (minutos de noite curta, treino mínimo, dias parado, repetição de dor) são decisão de produto, sem teste com usuários. As regras de saúde precisam da revisão de um profissional antes de divulgação ampla.

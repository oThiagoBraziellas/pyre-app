# Pyre · Rotina por escala

## Primeiro uso

1. Em Planejamento, abra Agenda e selecione o primeiro dia de trabalho.
2. Toque em Novo, dê um nome ao compromisso e escolha a repetição. Em 12×36, 24×48 e 24×72, a hora final é calculada. Para horários avulsos, um fim anterior ao início indica o dia seguinte.
3. Confira as três próximas datas e salve. Ao editar ou apagar, a alteração vale para a série inteira. Para turnos sem padrão use Uma vez.
4. Se só trabalha por escala, entre em Perfil → Trabalho / Aula → Sem janela de trabalho. A janela fixa e os turnos são somados enquanto ambos estiverem ativos.
5. Abra Hoje. Nos dias com compromisso, a faixa azul mostra os períodos ocupados por eventos. O primeiro intervalo com pelo menos 20 minutos desconta também as atividades do plano e a janela de trabalho, dentro dos horários de acordar e deitar configurados.
6. Se houver conflito com treino, estudo ou revisão, toque em Rever horários. Confira a lista antes de aplicar. Um bloco sem encaixe nos dois dias fica marcado como pulado ao confirmar. Use Desfazer para restaurar os dois planos.

## Exemplo para conferir

Cadastre uma escala 12×36 às 19h. A ocupação vai até 24h no primeiro dia e das 00h às 07h no segundo. O próximo início ocorre às 19h do terceiro dia. A folga não altera automaticamente a sua meta de sono.

## Verificação técnica

Execute npm ci, npm run typecheck, npm test -- --runInBand e npm run build:web. Para desenvolvimento use as instruções do README. A área pessoal exige uma API configurada e login. Não há migração de banco necessária para os registros locais. Atualize os clientes em uso para que todos interpretem o campo cycle.

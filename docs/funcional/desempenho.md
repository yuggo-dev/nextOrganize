# Desempenho

Como a tela **Desempenho** funciona para quem usa o app. Os cálculos e arquivos
estão em [Tarefas: técnico](../tecnico/dominios/tarefas.md#desempenho-e-hábitos).

## Layout

A tela **Desempenho** é um dashboard que cabe numa tela só no computador:

- **Indicadores no topo:** concluídas nas últimas 4 semanas (com a variação
  contra as 4 anteriores e um minigráfico das 12 semanas), dias seguidos com
  alguma conclusão (com o recorde e a porcentagem de dias ativos), consistência
  dos hábitos (com a variação contra as 2 semanas anteriores), atrasadas (com o
  atraso médio) e pendências dos próximos 7 dias (quantas são para hoje e de
  alta prioridade).
- **Atividade por semana:** barras empilhadas das últimas 12 semanas, pontuais
  em azul e hábitos em verde, com a linha tracejada da média semanal. Embaixo,
  a melhor semana, o dia da semana mais forte e o total.
- **Foco agora:** as pendências que pedem ação, das atrasadas (a mais antiga
  primeiro) às de hoje, dos próximos 7 dias e sem data, com tipo, prioridade e
  prazo ("há 2 dias", "Hoje 14:00", "Qui 3"). As "não feitas" ficam de fora; o
  subtítulo diz quantas vencem depois dos 7 dias.
- **Hábitos:** tabela com cada hábito, a grade dos últimos 28 dias, sequência,
  recorde e taxa; no título, dias perfeitos, check-ins e hoje, e um selo com o
  hábito em risco ou o que precisa de reforço.
- **Temas:** rosca com a divisão das concluídas por tipo nos últimos 28 dias e
  uma linha por tipo com feitas, peso no total, atrasadas e taxa; embaixo, o
  tema que pede atenção.

Cada lista mostra até 4 linhas; se houver mais, aparecem 3 e uma linha "E mais
N". Em telas baixas ou médias o espaçamento diminui e detalhes secundários
(minigráficos, rosca, subtítulos) somem. No celular, os cartões ficam
empilhados e a página rola.

### Como os números são contados

O app não guarda quando uma tarefa foi concluída: uma pontual conta no dia do
**prazo**, e um hábito, no dia da ocorrência. Um dia ativo tem pelo menos uma
conclusão; hoje ainda vazio não quebra a sequência de dias seguidos. Nos temas,
a taxa é feitas sobre feitas mais não feitas (pontuais e hábitos do tipo), e
**Pede atenção** é o tema com mais atrasadas ou, sem atrasadas, o de menor taxa
entre os que tiveram não feitas. **Em risco** é um hábito com sequência em
andamento ainda não feito hoje.

## Hábitos

A tabela **Hábitos** olha os últimos 28 dias de cada
atividade habitual, sem depender do filtro de período:

- **Consistência:** dias concluídos dividido pelos dias previstos. Hoje só entra
  na conta se já foi concluído, para não baixar a taxa antes do fim do dia.
- **Maior sequência atual:** a maior sequência em andamento entre os hábitos.
- **Dias perfeitos:** dias em que todos os hábitos previstos foram concluídos,
  entre os dias com algum hábito previsto.
- **Hoje:** hábitos de hoje concluídos sobre os previstos.

Cada hábito tem uma linha com ícone, nome, programação, uma grade dos 28 dias
(concluído, não feito, pendente hoje ou sem previsão), a sequência atual, o
recorde e a taxa. 

## Visual no estilo da agenda

A tela Desempenho usa as cores e os ícones da agenda. Cada cartão tem uma cor
própria no ícone. Tarefas, hábitos e
temas usam o ícone e a cor do tipo.

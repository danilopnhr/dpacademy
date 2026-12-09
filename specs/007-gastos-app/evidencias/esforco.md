# Esforço de desenvolvimento (T017, T021, T025): critério 5

Contagem de 2026-12-09, no estado da branch `007-fechamento`.

**Sem horas.** O contrato previa registrar as horas gastas por página. Elas não foram anotadas durante o
trabalho, e o engenheiro decidiu (2026-12-09) não estimá-las depois. O critério fica medido pelo tamanho
do que cada lado exige escrever e manter, mais o que se observou ao construir as páginas.

## Linhas e arquivos por página

| Página | App: código da página (TSX, spec Vega, consultas) | Relatório: definição PBIR da página |
|---|---|---|
| Emendas | 366 linhas em 3 arquivos | 34 arquivos JSON, 5.325 linhas |
| Calendário | 440 linhas em 3 arquivos | 31 arquivos JSON, 5.225 linhas |
| Confiança no dado | 262 linhas em 3 arquivos | 31 arquivos JSON, 4.967 linhas |

**Comum a todas as páginas**
- **App**: 885 linhas compartilhadas (cabeçalho, abas, rodapé, filtros, estados do visual, cliente das
  consultas, formatos, tema), mais 205 de `global.css`. Fora isso, há a infraestrutura do template
  `dataapp` (conector, cache, autenticação), que não foi escrita no projeto.
- **Relatório**: o gerador `tools/relatorio/gerar_pbir.py` (1.185 linhas, para as 8 páginas) e o tema
  `tools/relatorio/tema-dpacademy.json`.

As unidades não se comparam diretamente. O JSON do PBIR é gerado, não escrito à mão: o que o projeto
mantém é o gerador, com mais ou menos 100 a 150 linhas de Python por página. Já o código do app é escrito e
lido por gente. Nas duas medidas, o tamanho por página é da mesma ordem: algumas centenas de linhas
escritas de cada lado.

## O que pesou em cada lado

**App**
- Cada recurso que o relatório dá pronto virou código: pilha das colunas feita à mão, rótulos e
  legenda declarados, mapa de calor em tabela HTML, filtros, estados de carga e erro, padrão de abas
  com teclado.
- Padrões do visual do Fabric atrapalharam e exigiram descobrir capacidades: truncamento de texto
  (`limit: 0`), sobreposição de rótulos de eixo (`disableDynamicAxisLabelOverlap`) e a dica em cruz
  com valor cru (`disableLineChartCrosshairTooltip`, corrigida em 2026-12-09).
- O `npm ci` leva cerca de 10 minutos nesta máquina. A publicação (`rayfin up`) exige login interativo,
  que expira no mesmo dia.
- A paridade com o relatório foi verificável por script (`tools/app/conferir_paridade.ps1`), porque o
  DAX está em arquivos do próprio app.

**Relatório**
- As páginas já existiam (feature 006): para a comparação, o custo foi zero. O custo original incluiu
  aprender o PBIR sem editor visual (cores por medida, segmentações, botões, texto dinâmico), o que está
  registrado nas lições da 006.
- A correção de hoje das listas suspensas brancas foi uma linha no gerador, sem código de componente.

## Veredito do critério 5: empate no tamanho, relatório melhor na manutenção

O tamanho do que se escreve por página é parecido. O app, porém, concentra mais decisões de interface no
código do projeto, e cada recurso a mais (destaque cruzado, exportação, dicas por medida) é trabalho novo.
No relatório, esses recursos vêm por configuração. Como não há horas, o veredito fica qualitativo.

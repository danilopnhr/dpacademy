# Data Model: Página "Brasil em maquete"

A página não grava dados. Este documento descreve o que ela recebe do `sm-gastos` (pelas consultas
do [contrato do app](contracts/app-maquete.md)), o que fica versionado no app e o estado da tela.
O formato das consultas é o da 007 ([data-model da 007](../007-gastos-app/data-model.md),
"Consulta de página"), com `pagina: "maquete"`.

## Dados recebidos do modelo

### UF × mês (consulta `maqueteUfMes`)

| Campo | Origem | Regra |
|---|---|---|
| UF | `UF[UF]` | sigla; liga à malha. "Não informado" não vem (filtro na consulta) |
| Nome UF | `UF[Nome UF]` | dica e ranking |
| Região | `UF[Região]` | filtro de região |
| Ano, Nº do mês | `'Calendário'[Ano]`, `'Calendário'[Nº do mês]` | de jan/2019 ao último mês completo |
| Gasto | `[Gasto líquido]` | altura em "Gasto total"; zero quando vazio |
| Deputados | `[Deputados com despesa]` | dica |
| Por deputado | `[Gasto médio por deputado]` | altura em "Por deputado" |
| Variação | `[Variação vs mesmo mês do ano anterior]` | cor; vazio = "sem comparação", nunca 0% |

Cerca de 2.540 linhas (27 UFs × 94 meses).

### Região × mês (`maqueteRegiaoMes`) e Brasil × mês (`maqueteBrasilMes`)

Os mesmos campos de número da UF, mais:

| Campo | Origem | Regra |
|---|---|---|
| Acumulado | `[Gasto acumulado no ano]` (nova) | cartão "Acumulado no ano" |
| Variação do acumulado | `[Acumulado no ano até o mês, variação]` (nova) | subtítulo do cartão |
| Sem UF | `[Gasto sem UF]` (nova), só no Brasil × mês | nota do que ficou fora do mapa no mês |

A região "Não informado" não vem na consulta de região. O Brasil inclui as despesas sem UF, porque é
o total do modelo; a nota diz quanto disso não aparece no mapa.

### Textos (`maqueteTextos`)

Uma linha: `[Texto da data dos dados]` (pílula, já vem da consulta comum `dataDosDados`) e
`[Último dia de mês completo]`, para a nota que explica por que o mês corrente ficou fora.

## Versionado no app

### Malha das UFs (`src/paginas/maquete/malha-uf.json`)

```text
{ "fonte": "IBGE, API de malhas v3, qualidade mínima", "baixadaEm": "AAAA-MM-DD",
  "ufs": { "<sigla>": [ <polígono>: [ <anel>: [[lon, lat], ...] ] ] } }
```

- Exatamente 27 siglas, iguais às de `UF[UF]` sem "Não informado".
- Primeiro anel de cada polígono = contorno; os seguintes = furos.
- Coordenadas com três casas decimais.

### Eventos (`src/paginas/maquete/eventos.ts`)

| Chave | Texto |
|---|---|
| 2020-03 | pandemia: sessões remotas, viagens e escritórios param |
| 2022-10 | eleição: divulgação da atividade parlamentar vedada no período eleitoral |
| 2026-10 | eleição |
| todo dezembro | fim do ano legislativo: o saldo da cota não passa para o ano seguinte |

Texto fixo, editorial, sem número.

## Estado da tela

| Estado | Valores | Padrão | Muda com |
|---|---|---|---|
| Mês | índice na lista de meses recebidos | último mês completo | play, deslizante, clique na série |
| Métrica | `total` ou `porDeputado` | `total` | seletor "Altura" |
| Região | uma das cinco ou nenhuma | nenhuma | seletor, clique nas barras de região |
| UF | uma sigla ou nenhuma | nenhuma | clique na maquete ou no ranking |
| Tocando | sim ou não | não | play/pausa; para sozinho no último mês; o deslizante pausa |

Regras de transição:

- Escolher uma região que não contém a UF selecionada desfaz a seleção da UF.
- Clicar de novo na UF ou na região selecionada desfaz a seleção.
- Play no último mês volta a jan/2019 antes de avançar.
- O endereço continua `#maquete`. O estado da tela não vai para o endereço nesta feature.

## Derivações permitidas no app (FR-011)

Só escolha de linhas, ordenação e desenho:

- escolher as linhas do mês, da região ou da UF selecionados;
- ordenar as UFs para o ranking e para os quatro rótulos da maquete;
- escalar a altura pelo maior valor da métrica em todos os meses (escala fixa por métrica);
- converter a variação em cor (R6) e formatar moeda e percentual.

Proibido: somar, dividir ou comparar valores para obter um número exibido.

# Contrato: mudanças no `sm-gastos` para o relatório

Complementa o contrato da 005 ([sm-gastos.md](../../005-gastos-gold/contracts/sm-gastos.md)), que
continua valendo: nenhuma tabela, coluna, relacionamento ou medida existente muda (FR-014). As
definições DAX são indicativas; os nomes, tabelas, pastas e formatos são o contrato.

## Tabela nova

| Tabela Gold | Nome no modelo | Relacionamentos |
|---|---|---|
| `ctl_quality_checks` | Verificações de qualidade | nenhum |

Colunas, todas da Gold, com nome de exibição: `run_id` → Execução, `checked_at` → Verificado em,
`tabela` → Tabela, `verificacao` → Verificação, `status` → Status, `linhas_com_problema` → Linhas
com problema, `linhas_tabela` → Linhas da tabela, `detalhe` → Detalhe, `environment` → Ambiente.
Ocultas: Execução, Linhas da tabela, Ambiente.

## Coluna alterada

`'Calendário'[Mês abreviado]` passa a ser ordenada por `'Calendário'[Nº do mês]` (`sortByColumn`), para
matriz e gráficos seguirem a ordem dos meses.

## Medidas novas

Convenções: `[A]` = `[Último ano completo]`; "janela de três anos" = `'Calendário'[Ano]` de `[A] − 2`
a `[A]`, aplicada com `REMOVEFILTERS('Calendário')`. Toda medida de texto devolve `BLANK()` quando a
medida numérica de origem é vazia, e o cartão mostra "sem dados" (edge case da spec).

### Comuns (tabela Despesas, pasta "Relatório")

| Medida | Definição | Formato |
|---|---|---|
| Data dos dados | `CALCULATE(MAX(Despesas[_carregado_em]), REMOVEFILTERS())` | dd/mm/yyyy |
| Texto da data dos dados | `"Dados de " & FORMAT([Data dos dados], "dd/mm/yyyy")` | texto |
| Ano corrente | `YEAR([Data dos dados])` | 0 |
| Último ano completo | `[Ano corrente] - 1` | 0 |
| Primeiro ano | `CALCULATE(MIN(Despesas[Ano]), REMOVEFILTERS())` | 0 |
| Nota do ano parcial | ano corrente e último mês com despesa nele: `"<ano> parcial, dados até <mmm>"` | texto |

### Página "Emendas" (tabela Emendas, pasta "Página Emendas")

| Medida | Definição | Formato |
|---|---|---|
| Individuais 2022 para 2023 | `DIVIDE([Emendas individuais pago]` em 2023, `[Emendas individuais pago]` em 2022`) - 1`, com `REMOVEFILTERS('Calendário')` | +0%;-0% |
| Deputados com emenda individual ligada | `DISTINCTCOUNT(Emendas[sk_deputado])` no ano `[A]`, grupo "Individual", `sk_deputado > 0` | #,##0 |
| Emendas individuais por real de cota | para esses deputados no ano `[A]`: `DIVIDE([Emendas individuais pago], [Gasto líquido])`, os dois filtrados por `TREATAS` do conjunto de deputados | R$ #,##0 |
| Texto do recorte por real de cota | `"Em <A>, entre os <n> deputados com emenda ligada."` (curto para caber no cartão; "individuais" está no rótulo) | texto |
| Participação da Saúde | `DIVIDE([Emendas pago]` na janela de três anos com `'Função'[Função] = "Saúde"`, `[Emendas pago]` na janela`)` | 0% |
| Texto da janela de três anos | `"<A−2>–<A>"` | texto |

### Página "Calendário" (tabela Despesas, pasta "Página Calendário")

| Medida | Definição | Formato |
|---|---|---|
| Divulgação | `CALCULATE([Gasto líquido], REMOVEFILTERS('Tipo de despesa'), CONTAINSSTRING('Tipo de despesa'[Tipo despesa], "divulgação"))`: ignora o segmentador de tipo, para o gráfico e o cartão de divulgação continuarem sobre divulgação | R$ #,##0.00 |
| Divulgação 2021 | `[Divulgação]` com `'Calendário'[Ano] = 2021` (só o ano é substituído; o mês do eixo continua) | R$ #,##0.00 |
| Divulgação 2022 | idem para 2022 | R$ #,##0.00 |
| Faixa do mapa de calor | auxiliar: 1 a 6 pela posição relativa de `[Gasto líquido]` entre o menor e o maior valor das células visíveis (`ALLSELECTED('Calendário')`) | 0 |
| Cor de fundo do mapa de calor | pela `[Faixa do mapa de calor]`: posição relativa de `[Gasto líquido]` entre o menor e o maior valor das células visíveis (`ALLSELECTED` de Ano e mês), em seis faixas: `#e3eef1`, `#c3d6dd`, `#8fb8c5`, `#5f9fb2`, `#2f7a90`, `#1b5c70` | texto (hex) |
| Cor da fonte do mapa de calor | `#ffffff` nas faixas 5 e 6, `#14202b` nas demais | texto (hex) |
| Marca de período | 1 em jun–set de 2022 (período eleitoral), 2 em abr–jun de 2020 (pandemia), vazio nos demais | 0 |
| Valor da célula do mapa de calor | `[Gasto líquido]` em milhões com uma casa, seguido de " ●" (marca 1) ou " ■" (marca 2): é o valor exibido na matriz | texto |
| Dezembro sobre janeiro | `DIVIDE([Gasto líquido]` de dezembro, `[Gasto líquido]` de janeiro`) - 1`, somando os anos de `[Primeiro ano]` a `[A]`; respeita o filtro de tipo de despesa | +0% |
| Subtítulo do calendário | `"Dezembro gasta <x> mais que janeiro (<primeiro>–<A>)."` ("menos" se a diferença for negativa) | texto |
| Fatos do calendário | `"A eleição de 2022 zerou a divulgação por quatro meses, e a pandemia derrubou o gasto no segundo trimestre de 2020."` só sem filtro de tipo de despesa (FR-005) | texto |
| Crescimento da divulgação | `DIVIDE([Divulgação]` em `[A]`, `[Divulgação]` em `[Primeiro ano]`) - 1` | +0% |
| Texto do crescimento da divulgação | `"R$ <x> mi em <primeiro> → R$ <y> mi em <A>"` | texto |

O subtítulo cita "quatro meses" e "segundo trimestre": períodos de fatos externos fixos, não
medidas do dado; o teste de números (R3 da research) permite só anos, então o texto deles fica na
medida, não numa caixa de texto.

### Página "Confiança no dado" (pastas "Página Confiança")

| Medida | Tabela | Definição | Formato |
|---|---|---|---|
| Emendas pago na janela | Emendas | `[Emendas pago]` na janela de três anos | R$ #,##0.00 |
| % do pago por localidade | Emendas | `DIVIDE([Emendas pago na janela], CALCULATE([Emendas pago na janela], REMOVEFILTERS(Localidade)))` | 0.0% |
| % sem localidade | Emendas | `[% do pago por localidade]` com `Localidade[Nível localidade] = "Múltiplo"` | 0% |
| Título da confiança | Emendas | `FORMAT([% sem localidade], "0%") & " das emendas estão sem endereço"` | texto |
| % do gasto por situação | Despesas | `DIVIDE([Gasto líquido], CALCULATE([Gasto líquido], REMOVEFILTERS(Fornecedor)))` | 0.0% |
| Gasto com fornecedor sancionado | Despesas | `CALCULATE([Gasto líquido], Fornecedor[Possui sanção] = TRUE())` | R$ #,##0.00 |
| % do gasto com fornecedor sancionado | Despesas | `DIVIDE([Gasto com fornecedor sancionado], CALCULATE([Gasto líquido], REMOVEFILTERS(Fornecedor)))` | 0.0% |
| Fornecedores com sanção | Despesas | `CALCULATE(DISTINCTCOUNT(Despesas[sk_fornecedor]), Fornecedor[Possui sanção] = TRUE())` | #,##0 |
| Maior fornecedor sancionado | Despesas | maior `[Gasto líquido]` de um fornecedor sancionado dividido por `[Gasto com fornecedor sancionado]` | 0% |
| Texto das sanções | Despesas | `"<n> fornecedores. Um único fornecedor responde por <x> do valor. A sanção é a registrada hoje no Portal, não necessariamente na data da despesa."` | texto |
| Fornecedores não consultados | Despesas | `CALCULATE(DISTINCTCOUNT(Despesas[sk_fornecedor]), Fornecedor[Situação portal] = "Não consultado")` | #,##0 |
| Texto da fila de fornecedores | Despesas | com fila: `"A consulta de fornecedores ao Portal ainda tem <n> CNPJs na fila."`; sem fila: `"A consulta de fornecedores ao Portal está concluída."` | texto |
| Última execução | Verificações de qualidade | `run_id` da linha com o maior `checked_at` | texto |
| Verificações na última execução | Verificações de qualidade | linhas da última execução, exceto `verificacao` em {"contagem", "ligacao_autor"} (informativas) | #,##0 |
| Verificações aprovadas | Verificações de qualidade | idem com `status = "passed"` | #,##0 |
| Texto da qualidade | Verificações de qualidade | `"<aprovadas> de <total>"` | texto |
| Data da última verificação | Verificações de qualidade | maior `checked_at` | dd/mm/yyyy hh:mm |
| Cor da qualidade | Verificações de qualidade | `accent` quando `[Verificações aprovadas]` < `[Verificações na última execução]`, `ink` nos demais (cor do número do cartão) | texto (hex) |

## Valores de referência (prd, 2026-11-19)

Para conferir as medidas no quickstart; mudam a cada carga.

| Medida | Referência |
|---|---|
| Individuais 2022 para 2023 | +159% |
| Participação da Saúde (2023–2025) | 66% |
| Dezembro sobre janeiro (2019–2025, todos os tipos) | +47% |
| Crescimento da divulgação (2019 → 2025) | +107% |
| % sem localidade (2023–2025) | 85% |
| % do gasto com fornecedor sancionado | 1,2% (R$ 20,8 mi; 77 fornecedores; maior 65%) |
| Texto da qualidade (carga de 19/11) | 48 de 49 |
| Deputados com emenda individual ligada (2025) | conferir por T-SQL (2024: 270) |

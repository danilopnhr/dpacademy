# Contrato: mudanças no `sm-gastos` para o relatório

Complementa o contrato da 005 ([sm-gastos.md](../../005-gastos-gold/contracts/sm-gastos.md)), que
continua valendo: nenhuma tabela, coluna, relacionamento ou medida existente muda (FR-014). As
definições DAX são indicativas; os nomes, tabelas, pastas e formatos são o contrato.

## Tabelas novas

| Tabela | Nome no modelo | Origem | Relacionamentos |
|---|---|---|---|
| `ctl_quality_checks` | Verificações de qualidade | Gold (Direct Lake) | nenhum |
| — | Período | tabela calculada em DAX (2026-11-23) | nenhum |

Verificações de qualidade: colunas da Gold com nome de exibição `run_id` → Execução, `checked_at` →
Verificado em, `tabela` → Tabela, `verificacao` → Verificação, `status` → Status,
`linhas_com_problema` → Linhas com problema, `linhas_tabela` → Linhas da tabela, `detalhe` →
Detalhe, `environment` → Ambiente. Ocultas: Execução, Linhas da tabela, Ambiente.

Período: uma linha por ano, trimestre e mês de 2019 a 2030 (`UNION` de `GENERATESERIES`), com
Periodicidade ("Ano", "Trimestre", "Mês", ordenada por Ordem da periodicidade), Rótulo ("2024",
"T1/24", "jan/24", ordenado por Ordem) e as datas Início e Fim (ocultas). É desconectada: as
medidas da página "Variações" aplicam Início e Fim ao `'Calendário'[Data]` com `DATESBETWEEN`. Uma
tabela calculada que não lê tabelas Direct Lake funciona no modo Direct Lake sobre SQL; coluna
calculada nas tabelas Direct Lake, não.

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
| Emendas pago, variação vs ano anterior | dica das colunas: `[Emendas pago]` do ano contra o ano anterior | ▲ 0%;▼ 0%;0% |

### Página "Calendário" (tabela Despesas, pasta "Página Calendário")

| Medida | Definição | Formato |
|---|---|---|
| Divulgação | `CALCULATE([Gasto líquido], REMOVEFILTERS('Tipo de despesa'), CONTAINSSTRING('Tipo de despesa'[Tipo despesa], "divulgação"))`: ignora o segmentador de tipo, para o gráfico e o cartão de divulgação continuarem sobre divulgação | R$ #,##0.00 |
| Divulgação 2021 | `[Divulgação]` com `'Calendário'[Ano] = 2021` (só o ano é substituído; o mês do eixo continua) | R$ #,##0.00 |
| Divulgação 2022 | idem para 2022 | R$ #,##0.00 |
| Faixa do mapa de calor | auxiliar: 1 a 6 pela posição relativa de `[Gasto líquido]` entre o menor e o maior valor das células visíveis (`ALLSELECTED('Calendário')`) | 0 |
| Cor de fundo do mapa de calor | pela `[Faixa do mapa de calor]`: posição relativa de `[Gasto líquido]` entre o menor e o maior valor das células visíveis (`ALLSELECTED` de Ano e mês), em seis faixas da paleta DataPin: `#F7F0DE`, `#EAD49A`, `#DDB861`, `#C89B3C`, `#8A6514`, `#4D380B` | texto (hex) |
| Cor da fonte do mapa de calor | `#FFFFFF` nas faixas 5 e 6, `#1A1A1A` nas demais | texto (hex) |
| Variação vs mesmo mês do ano anterior | dica da matriz: gasto da célula contra o mesmo mês do ano anterior | ▲ 0%;▼ 0%;0% |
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
| Verificações na última execução | Verificações de qualidade | linhas da última execução, exceto `verificacao` em {"contagem", "ligacao_autor"} (informativas) e status `warning` (avisos, 2026-12-01) | #,##0 |
| Verificações aprovadas | Verificações de qualidade | idem com `status = "passed"` | #,##0 |
| Texto da qualidade | Verificações de qualidade | `"<aprovadas> de <total>"`, mais `" · <n> aviso(s)"` quando há avisos | texto |
| Avisos na última execução | Verificações de qualidade | linhas da última execução com status `warning` (ex.: `reenquadramento` sem refresh concluído) | #,##0 |
| Data da última verificação | Verificações de qualidade | maior `checked_at` | dd/mm/yyyy hh:mm |
| Cor da qualidade | Verificações de qualidade | `#A8322A` quando `[Verificações aprovadas]` < `[Verificações na última execução]`, `#1A1A1A` nos demais (cor do número do cartão) | texto (hex) |

### Comuns acrescentadas em 2026-11-23 (pasta "Relatório")

| Medida | Tabela | Definição | Formato |
|---|---|---|---|
| Último dia de mês completo | Despesas | fim do mês anterior ao último mês com despesa no ano corrente (`EOMONTH(..., -1)`); oculta | dd/mm/yyyy |
| Cor da variação das individuais | Emendas | cor de `[Individuais 2022 para 2023]` | texto (hex) |
| Cor do crescimento da divulgação | Despesas | cor de `[Crescimento da divulgação]` | texto (hex) |
| Cor da variação do último período | Despesas | cor de `[Último período completo, variação]` | texto (hex) |
| Cor da variação do acumulado | Despesas | cor de `[Acumulado no ano, variação]` | texto (hex) |
| Cor da variação do gasto no ano | Despesas | cor de `[Variação do gasto no ano]` | texto (hex) |
| Cor da variação do gasto médio | Despesas | cor de `[Variação do gasto médio por deputado]` | texto (hex) |

As medidas de cor devolvem `#237A3B` quando a variação é positiva, `#A8322A` quando é negativa,
`#595959` quando é zero e `BLANK()` quando a variação é vazia.

### Página "Variações" (tabela Despesas, pasta "Página Variações")

Período incompleto: termina depois de `[Último dia de mês completo]`. Ele aparece nas colunas, mas
fica sem variação, para não comparar período parcial com período cheio.

| Medida | Definição | Formato |
|---|---|---|
| Periodicidade selecionada | valor único de `'Período'[Periodicidade]` em `ALLSELECTED`; "Ano" quando não há seleção única | texto |
| Gasto no período | `[Gasto líquido]` entre Início e Fim do rótulo, só na periodicidade selecionada e para períodos que já começaram | R$ #,##0 |
| Gasto no mesmo período do ano anterior | `[Gasto líquido]` de `EDATE(Início, -12)` a `EDATE(Fim, -12)` | R$ #,##0 |
| Variação vs ano anterior | `DIVIDE([Gasto no período] − anterior, anterior)`; vazia no período incompleto | ▲ 0%;▼ 0%;0% |
| Último período completo, variação | a mesma variação para o último período completo da periodicidade selecionada | ▲ 0%;▼ 0%;0% |
| Texto do último período completo | `"<rótulo> contra <rótulo do ano anterior>, gasto líquido da cota."` | texto |
| Acumulado no ano, variação | janeiro até `[Último dia de mês completo]` contra o mesmo intervalo do ano anterior | ▲ 0%;▼ 0%;0% |
| Texto do acumulado no ano | `"jan–<mmm> <ano> contra jan–<mmm> <ano − 1>."` | texto |

### Página "Quem gasta" (tabela Despesas, pasta "Página Quem gasta")

Gasto dos deputados: exclui as linhas de liderança (`Deputado[Tipo membro] = "Deputado"`). Ano
parcial: as comparações usam o mesmo intervalo (janeiro até o último mês completo) do ano anterior.

| Medida | Definição | Formato |
|---|---|---|
| Gasto dos deputados | `CALCULATE([Gasto líquido], Deputado[Tipo membro] = "Deputado")` | R$ #,##0 |
| Ano selecionado | valor único de `'Calendário'[Ano]`; `[Último ano completo]` quando não há | 0 |
| Texto do ano selecionado | `"Ano <a>"`, com ", parcial" no ano corrente | texto |
| Variação do gasto no ano | `[Gasto dos deputados]` contra o mesmo intervalo do ano anterior | ▲ 0%;▼ 0%;0% |
| Variação do gasto médio por deputado | idem com `[Gasto médio por deputado]` | ▲ 0%;▼ 0%;0% |
| Texto da comparação anual | `"contra <a − 1>"` ou, no ano parcial, `"jan–<mmm>, contra o mesmo intervalo de <a − 1>"` | texto |
| Texto da variação do gasto no ano | variação formatada e `[Texto da comparação anual]` | texto |
| Texto da variação do gasto médio | idem para o gasto médio | texto |
| Texto dos deputados com despesa | `"Inclui suplentes que exerceram mandato no ano."` | texto |
| Participação do maior tipo de despesa | participação do tipo com maior `[Gasto dos deputados]` | 0% |
| Maior tipo de despesa | nome desse tipo com só a primeira letra maiúscula e sem o ponto final | texto |
| Gasto, top 10 partidos | `[Gasto dos deputados]` nos dez partidos de maior gasto (`RANKX` em `ALLSELECTED`) | R$ #,##0 |
| Gasto por deputado, top 10 partidos | `[Gasto médio por deputado]` nos dez maiores entre os partidos com dez deputados ou mais | R$ #,##0 |
| Gasto por deputado, top 10 UFs | `[Gasto médio por deputado]` nas dez UFs de maior média (`ISINSCOPE(UF[Nome UF])`) | R$ #,##0 |
| Título dos rankings | `"Em <a>, o <partido> liderou o gasto da cota"` e " porque tem a maior bancada" quando o partido também lidera em deputados | texto |
| Subtítulo dos rankings | faixa do gasto por deputado entre partidos com dez deputados ou mais e entre UFs, em R$ mil | texto |

### Página "Para onde vai" (pasta "Página Para onde vai")

| Medida | Tabela | Definição | Formato |
|---|---|---|---|
| Participação no gasto, top 10 tipos | Despesas | participação de cada tipo no `[Gasto dos deputados]`, só nos dez maiores | 0.0% |
| Título de para onde vai | Despesas | `"Em <a>, <maior tipo> levou <x> da cota"` | texto |
| Emendas individuais ligadas | Emendas | `[Emendas individuais pago]` com `'Autor da emenda'[Ligado a deputado] = TRUE()` | R$ #,##0 |
| Autores de emenda individual | Emendas | deputados distintos com emenda individual ligada | #,##0 |
| Emendas individuais por autor | Emendas | `DIVIDE([Emendas individuais ligadas], [Autores de emenda individual])` | R$ #,##0 |
| Emendas individuais, top 10 partidos | Emendas | `[Emendas individuais ligadas]` nos dez partidos atuais de maior valor | R$ #,##0 |
| Emendas por autor, partidos com dez autores | Emendas | `[Emendas individuais por autor]` em todos os partidos com dez autores ou mais | R$ #,##0 |
| Subtítulo de para onde vai | Emendas | faixa do valor por autor entre esses partidos, em R$ milhões; trata um partido só e nenhum | texto |
| Texto da cobertura das emendas | Emendas | parcela do valor de emendas individuais do ano ligada a um deputado, sem os filtros de deputado | texto |

### Página "Por deputado" (pasta "Página Por deputado", 2026-12-01)

Um único deputado filtrado (`HASONEVALUE(Deputado[sk_deputado])`); sem isso, as medidas de texto
ficam vazias e o título pede a escolha de um deputado.

| Medida | Tabela | Definição | Formato |
|---|---|---|---|
| Deputado selecionado | Despesas | `Deputado[Nome parlamentar]` do deputado filtrado | texto |
| Perfil do deputado | Despesas | `"<partido atual> · <UF atual> · <situação>"` ("Exercício" vira "Em exercício") | texto |
| Iniciais do deputado | Despesas | primeira letra do primeiro e do último nome | texto |
| Gasto da cota no ano | Despesas | `[Gasto dos deputados]` (nome próprio para a legenda do gráfico mês a mês) | R$ #,##0 |
| Gasto da cota no ano anterior | Despesas | `CALCULATE([Gasto dos deputados], SAMEPERIODLASTYEAR('Calendário'[Data]))` | R$ #,##0 |
| Média dos deputados no ano | Despesas | `CALCULATE([Gasto médio por deputado], REMOVEFILTERS(Deputado))` | R$ #,##0 |
| Gasto contra a média | Despesas | `DIVIDE([Gasto dos deputados], [Média dos deputados no ano]) − 1` | ▲ 0%;▼ 0%;0% |
| Texto da média dos deputados | Despesas | `"Média de <a>: R$ <x> mil"` | texto |
| % do gasto do deputado por tipo | Despesas | participação de cada tipo de despesa no gasto do deputado | 0.0% |
| Título do deputado | Despesas | `"Em <a>[, até <mmm>], <nome> gastou R$ <x> mil da cota, <y> acima/abaixo da média dos deputados"`; "na média" abaixo de 0,5 p.p.; sem deputado, "Escolha um deputado para ver o gasto da cota e as emendas individuais" | texto |
| Emendas individuais, quantidade | Emendas | linhas de emenda individual (emenda e ano) no recorte | #,##0 |
| Variação das emendas individuais | Emendas | valor pago no ano contra o ano anterior; vazia no ano corrente | ▲ 0%;▼ 0%;0% |
| Texto das emendas do deputado | Emendas | `"<n> emendas · <variação> contra <a − 1>"`; sem emenda, "Nenhuma emenda individual ligada no ano" | texto |
| Cor da variação das emendas | Emendas | verde, vermelho ou `#595959` (também quando vazia) | texto (hex) |
| % das emendas individuais | Emendas | participação de cada função ou localidade no valor de emendas individuais; vazia quando o valor é zero | 0% |
| Subtítulo do deputado | Emendas | `"O maior tipo de despesa foi <tipo> (<x>). Em emendas individuais, foram R$ <y> mi pagos no ano, <z> para <função>."` | texto |

O serviço gravou formatos de data e de número em duas medidas de texto (`Título do deputado` e
`Subtítulo do deputado`) no commit da Git integration; não afetam a exibição, porque o resultado é
texto.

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

## Valores de referência das páginas novas (dev, dados de 2026-11-19)

Conferidos por DAX (`executeQueries`) em 2026-12-01; mudam a cada carga.

| Medida | Recorte | Referência |
|---|---|---|
| Variação vs ano anterior | Ano 2025 | ▼ 4% (R$ 240,3 mi contra R$ 250,4 mi) |
| Acumulado no ano, variação | jan–out 2026 | ▼ 23% |
| Gasto dos deputados · Variação do gasto no ano | 2025 | R$ 239,2 mi · ▼ 4% |
| Deputados com despesa · Gasto médio por deputado | 2025 | 562 · R$ 426 mil |
| Maior tipo de despesa | 2025 | Divulgação da atividade parlamentar, 43% |
| Título dos rankings | 2025 | "Em 2025, o PL liderou o gasto da cota porque tem a maior bancada" |
| Emendas individuais por autor | 2025, partidos com dez autores | de R$ 14,8 mi (PSOL) a R$ 35,8 mi (MDB) |
| Texto da cobertura das emendas | 2025 | 80% do valor ligado a um deputado |
| Título do deputado | Acácio Favacho, 2025 | R$ 486,6 mil, 14% acima da média (R$ 426 mil) |
| Variação do gasto no ano · Texto das emendas do deputado | Acácio Favacho, 2025 | ▼ 15% · "5 emendas · ▲ 76% contra 2024" |

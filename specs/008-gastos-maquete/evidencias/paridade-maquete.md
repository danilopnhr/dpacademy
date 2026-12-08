# Paridade da maquete (T016 e T025, quickstart §3)

- **Modelo**: `sm-gastos` no ws-dev, dados de 02/12/2026.
- **Consultas**: `./tools/app/conferir_paridade.ps1 -Pagina maquete` em 2026-12-08, saída em
  [`paridade-maquete.json`](paridade-maquete.json) (`maqueteUfMes`, 2.538 linhas).
- **App**: publicado no ws-dev com `npx rayfin up` em 2026-12-08 (T015), aberto no Chrome em `#maquete`.
- **Formato**: o da dica (`moeda`, `inteiro` e `percentual` de `src/paginas/maquete/escala.ts`).
- **Conferência**: feita pelo engenheiro, comparando a dica com as tabelas abaixo.

## Dica (T016)

### out/26, último mês completo

| UF | Nome · região | Gasto | Deputados | Por deputado | Vs out/25 | App |
|---|---|---|---|---|---|---|
| SP | São Paulo · Sudeste | R$ 1,7 mi | 67 | R$ 25,8 mil | ▼ 20,8% | igual |
| BA | Bahia · Nordeste | R$ 1,6 mi | 39 | R$ 40,5 mil | ▲ 4,2% | igual |
| RR | Roraima · Norte | R$ 445,8 mil | 8 | R$ 55,7 mil | ▲ 46,2% | igual |
| DF | Distrito Federal · Centro-Oeste | R$ 155,2 mil | 8 | R$ 19,4 mil | ▼ 58,3% | igual |
| RS | Rio Grande do Sul · Sul | R$ 606,7 mil | 30 | R$ 20,2 mil | ▼ 46,5% | igual |

### jun/2019, sem ano anterior

| UF | Gasto | Deputados | Por deputado | Variação | App |
|---|---|---|---|---|---|
| SP | R$ 2,2 mi | 70 | R$ 31,8 mil | – | igual |
| BA | R$ 1,5 mi | 39 | R$ 38,4 mil | – | igual |
| RR | R$ 299,3 mil | 8 | R$ 37,4 mil | – | igual |
| DF | R$ 128,5 mil | 7 | R$ 18,4 mil | – | igual |
| RS | R$ 1,1 mi | 31 | R$ 34,3 mil | – | igual |

### Duas métricas

A dica mostra os mesmos valores em "Gasto total" e em "Por deputado": o seletor muda só a altura
das UFs. Conferido em out/26 nas duas posições do seletor.

## Cartões, ranking e série (T025)

- **Consultas**: `conferir_paridade.ps1 -Pagina maquete` rodado de novo em 2026-12-08, dados de 02/12/2026; o `paridade-maquete.json` versionado é o dessa execução.
- **Conferência**: feita pelo engenheiro no app publicado no ws-dev, no Chrome. Coluna "App" omitida: todos os valores abaixo apareceram iguais no app (zero divergência, SC-001).
- **Notas**: o texto entre parênteses é a linha de baixo do cartão. No ranking, Pará (R$ 1.132.112) e Maranhão (R$ 1.050.414) aparecem com o mesmo valor arredondado, mas a ordem é firme; a Paraíba, em 11º, tem R$ 732 mil.

### Cartões

| Mês | Recorte | Gasto no mês | Vs mesmo mês do ano anterior | Deputados com despesa | Gasto por deputado | Acumulado no ano |
|---|---|---|---|---|---|---|
| out/26 | Brasil | R$ 14,5 mi | ▼ 22,1% (R$ 18,7 mi em out/25) | 485 (512 em out/25) | R$ 29,8 mil | R$ 156,3 mi (▼ 23,4% vs jan a out de 2025) |
| out/26 | Nordeste | R$ 4,1 mi | ▼ 29,6% (R$ 5,9 mi em out/25) | 141 (152 em out/25) | R$ 29,2 mil | R$ 46,5 mi (▼ 25,6% vs jan a out de 2025) |
| dez/22 | Brasil | R$ 24,4 mi | ▲ 25,9% (R$ 19,3 mi em dez/21) | 513 (514 em dez/21) | R$ 47,2 mil | R$ 219,5 mi (▲ 4,5% vs jan a dez de 2021) |
| dez/22 | Nordeste | R$ 8,1 mi | ▲ 53,6% (R$ 5,3 mi em dez/21) | 153 (153 em dez/21) | R$ 53,0 mil | R$ 70,1 mi (▲ 2,5% vs jan a dez de 2021) |
| mar/20 | Brasil | R$ 14,6 mi | ▼ 7,5% (R$ 15,8 mi em mar/19) | 515 (519 em mar/19) | R$ 28,2 mil | R$ 45,4 mi (▼ 0,1% vs jan a mar de 2019) |
| mar/20 | Nordeste | R$ 4,5 mi | ▼ 14,8% (R$ 5,3 mi em mar/19) | 151 (157 em mar/19) | R$ 29,7 mil | R$ 14,8 mi (▼ 2,4% vs jan a mar de 2019) |

### Ranking de dez/22, Brasil, "Gasto total"

| # | UF | Gasto |
|---|---|---|
| 1 | São Paulo | R$ 3,1 mi |
| 2 | Minas Gerais | R$ 2,2 mi |
| 3 | Rio de Janeiro | R$ 1,9 mi |
| 4 | Bahia | R$ 1,8 mi |
| 5 | Paraná | R$ 1,5 mi |
| 6 | Ceará | R$ 1,4 mi |
| 7 | Pernambuco | R$ 1,3 mi |
| 8 | Rio Grande do Sul | R$ 1,2 mi |
| 9 | Pará | R$ 1,1 mi |
| 10 | Maranhão | R$ 1,1 mi |

### Série de BA, "Gasto total" (dica da coluna)

| Mês | Gasto |
|---|---|
| jan/19 | R$ 1,3 mi |
| mar/20 | R$ 1,1 mi |
| dez/22 | R$ 1,8 mi |
| out/26 | R$ 1,6 mi |

Um novo clique na Bahia volta a série ao total do Brasil (conferido).

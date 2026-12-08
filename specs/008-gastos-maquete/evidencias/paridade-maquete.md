# Paridade da maquete: dica (T016, quickstart §3)

- **Modelo**: `sm-gastos` no ws-dev, dados de 02/12/2026.
- **Consultas**: `./tools/app/conferir_paridade.ps1 -Pagina maquete` em 2026-12-08, saída em
  [`paridade-maquete.json`](paridade-maquete.json) (`maqueteUfMes`, 2.538 linhas).
- **App**: publicado no ws-dev com `npx rayfin up` em 2026-12-08 (T015), aberto no Chrome em `#maquete`.
- **Formato**: o da dica (`moeda`, `inteiro` e `percentual` de `src/paginas/maquete/escala.ts`).
- **Conferência**: feita pelo engenheiro, comparando a dica com as tabelas abaixo.

## out/26, último mês completo

| UF | Nome · região | Gasto | Deputados | Por deputado | Vs out/25 | App |
|---|---|---|---|---|---|---|
| SP | São Paulo · Sudeste | R$ 1,7 mi | 67 | R$ 25,8 mil | ▼ 20,8% | igual |
| BA | Bahia · Nordeste | R$ 1,6 mi | 39 | R$ 40,5 mil | ▲ 4,2% | igual |
| RR | Roraima · Norte | R$ 445,8 mil | 8 | R$ 55,7 mil | ▲ 46,2% | igual |
| DF | Distrito Federal · Centro-Oeste | R$ 155,2 mil | 8 | R$ 19,4 mil | ▼ 58,3% | igual |
| RS | Rio Grande do Sul · Sul | R$ 606,7 mil | 30 | R$ 20,2 mil | ▼ 46,5% | igual |

## jun/2019, sem ano anterior

| UF | Gasto | Deputados | Por deputado | Variação | App |
|---|---|---|---|---|---|
| SP | R$ 2,2 mi | 70 | R$ 31,8 mil | – | igual |
| BA | R$ 1,5 mi | 39 | R$ 38,4 mil | – | igual |
| RR | R$ 299,3 mil | 8 | R$ 37,4 mil | – | igual |
| DF | R$ 128,5 mil | 7 | R$ 18,4 mil | – | igual |
| RS | R$ 1,1 mi | 31 | R$ 34,3 mil | – | igual |

## Duas métricas

A dica mostra os mesmos valores em "Gasto total" e em "Por deputado": o seletor muda só a altura
das UFs. Conferido em out/26 nas duas posições do seletor.

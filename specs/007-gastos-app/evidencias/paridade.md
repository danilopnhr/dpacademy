# Paridade dos números (T015, T020 e T024, quickstart §3)

- **Modelo**: `sm-gastos` no ws-dev, dados de 02/12/2026 (última Gold de dev: `70a2e34d…`, 02/12/2026 12:35).
- **Consultas do app**: `./tools/app/conferir_paridade.ps1` em 2026-12-08, com o DAX dos próprios
  arquivos de `src/consultas/` e os mesmos filtros que o app aplica. Saídas em `paridade-*.json`:
  `comum`, `emendas`, `emendas-saude`, `calendario`, `calendario-divulgacao`, `calendario-pl` e `confianca`.
- **Relatório**: `rpt-gastos-parlamentares` do ws-dev exportado em PDF (pt-BR) por
  `tools/relatorio/exportar_pdf.ps1` em 2026-12-08. As páginas sem filtro estão em
  `relatorio-<pagina>.pdf`. Os recortes foram exportados com filtro de URL e ficaram fora do repositório.
- **App**: publicado no ws-dev em 2026-12-08 com as três páginas (`npx rayfin up`, mesma publicação da 008).
- **Comparação**: consultas do app contra o PDF do relatório, valor a valor. No mapa de calor, os 95 valores
  de cada recorte foram comparados por script (texto do PDF com `pdftotext`). Nos demais visuais, a
  comparação foi feita na leitura.
- **Conferência no app**: as consultas acima são o que o app desenha. A conferência visual no app publicado,
  feita pelo engenheiro no navegador, fica registrada em `specs/007-gastos-app/quickstart.md`.

## Emendas (T015)

### Sem filtro

| Visual | Relatório (PDF) | Consulta do app | Igual |
|---|---|---|---|
| Barras por ano e tipo (29 segmentos) | 2019 R$ 6,0 Bi … 2026 R$ 28,4 Bi; ex.: 2023 Individual 17,7, Bancada 4,1 | `emendasPorAnoGrupo`: mesmos 29 valores, ex.: 2023 Individual 17.657.285.694,88 | sim |
| Individuais 2022 → 2023 | ▲ 158% | `[Individuais]` 1,5843 | sim |
| Emendas individuais por R$ 1 de cota | R$ 71 · 262 deputados | `[Por real de cota]` 71,16 · mesmo texto | sim |
| Participação da Saúde | 66% · 2023–2025 | `[Saúde]` 0,6586 · `2023–2025` | sim |
| Nota | 2026 parcial, dados até nov | igual | sim |

### Função = Saúde

| Visual | Relatório (PDF) | Consulta do app | Igual |
|---|---|---|---|
| Barras (29 segmentos) | 2019 R$ 5,5 Bi … 2025 R$ 22,4 Bi, 2026 R$ 19,9 Bi | mesmos valores | sim |
| Individuais 2022 → 2023 | ▲ 100% | `[Individuais]` 1,0033 | sim |
| Por R$ 1 de cota | R$ 41 | R$ 71 (sem o filtro) | ver nota |
| Participação da Saúde | 66% | 66% (sem o filtro) | sim |

**Nota.** No relatório, a página desliga a interação do filtro de Função com os cartões "por R$ 1 de cota"
e "Saúde" (`visualInteractions` `NoFilter`), porque eles comparam com a cota ou fixam a Saúde. O app faz o
mesmo: a consulta `emendasApoio` calcula esses cartões com `REMOVEFILTERS('Função')`. Na exportação, o filtro vai como `reportLevelFilters`, que
vale para todos os visuais e ignora as interações. Por isso o PDF mostra R$ 41. A diferença vem da
exportação. No relatório interativo, o cartão continua em R$ 71.

## Calendário (T020)

| Recorte | Mapa de calor (95 células) | Subtítulo | Fatos do calendário | Divulgação, primeiro → último ano | Igual |
|---|---|---|---|---|---|
| Sem filtro | 0 divergências | "Dezembro gasta 47% mais que janeiro (2019–2025)." | presente | ▲ 107% · R$ 49 mi → R$ 102 mi | sim |
| Tipo = DIVULGAÇÃO DA ATIVIDADE PARLAMENTAR. | 0 divergências | "… 118% …" | **some** (`[Fatos]` vazio) | igual | sim |
| Partido = PL | 0 divergências | "… 70% …" | presente | R$ 6 mi → R$ 18 mi | sim |

As cores do mapa vêm do modelo (`[Fundo]`, `[Fonte]`), e o app usa as mesmas medidas de cor. As barras de
divulgação 2021 × 2022 (`divulgacao2021x2022`, 12 meses) têm rótulo no PDF só na série 2022. Os rótulos
que aparecem (ex.: dez/22 R$ 10 Mi, nov/22 R$ 8 Mi, jun–set/22 perto de zero) batem com a consulta.

## Confiança no dado (T024)

| Visual | Relatório (PDF) | Consulta do app | Igual |
|---|---|---|---|
| Título | 85% das emendas estão sem endereço | igual | sim |
| Emendas pagas por localidade | Múltiplo 85,1% · Estado 8,4% · Município 5,8% · Nacional 0,7% · Outro 0,1% | `pagoPorLocalidade`: 0,8509 · 0,0837 · 0,0577 · 0,0070 · 0,0007 | sim |
| Cota por situação do fornecedor | Encontrado 51,7% · Não encontrado 45,1% · Não se aplica 3,2% | `gastoPorSituacao`: 0,5166 · 0,4511 · 0,0323 | sim |
| Verificações de qualidade | 49 de 49 · 02/12/2026 12:35 | `[Qualidade]` "49 de 49" · `2026-12-02T12:35:57` | sim |
| Fornecedores com sanção | 1,2% · 95 fornecedores, um com 63% | `[Sancionado]` 0,0125 · mesmo texto | sim |
| Próximos passos | A consulta de fornecedores ao Portal está concluída. | igual | sim |

**Cartão de qualidade contra `ctl_quality_checks`** (SQL endpoint do `gold_gastos` de dev, 2026-12-08):
a execução `70a2e34d…` (dev, 02/12/2026 12:35:57) tem 62 linhas `passed`. Sem as verificações
informativas (`contagem`, `ligacao_autor`) e sem avisos, que é a regra das medidas
`[Verificações na última execução]` e `[Verificações aprovadas]`, ficam 49 linhas, todas `passed`:
"49 de 49".

## Resultado

Relatório e consultas do app têm **zero divergências** nas três páginas e nos recortes testados
(SC-001, lado dos dados). A única diferença, o cartão "por R$ 1 de cota" com filtro de Função, vem da
exportação em PDF e não aparece no relatório interativo.

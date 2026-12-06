# Contrato: app `app-gastos-parlamentares`

Fabric App (preview) no `ws-dev-dpacademy` sobre o `sm-gastos` do ws-dev, com três páginas
equivalentes às do relatório `rpt-gastos-parlamentares`
([contrato do relatório](../../006-gastos-relatorio/contracts/rpt-gastos-parlamentares.md)). Cada
visual tem uma consulta DAX nomeada (R2) com as mesmas colunas e medidas do visual do relatório
(levantadas da definição PBIR em `workspace/` em 2026-12-02). Medidas:
[contrato de medidas da 006](../../006-gastos-relatorio/contracts/sm-gastos-medidas.md).

## Comum a todas as páginas

- Cabeçalho: logo DataPin, "RELATÓRIO GASTOS PARLAMENTARES", nome da página, filtros da página e a
  pílula preta com `[Texto da data dos dados]` (consulta `dataDosDados`).
- Navegação: abas para as três páginas (o app não tem capa).
- Título-conclusão e subtítulo iguais aos do relatório; textos dinâmicos vêm das mesmas medidas.
- Estados por visual: carregando, erro (mensagem legível) e acesso negado (403 do conector).
- Variações com `▲`/`▼` e a cor das medidas `Cor da variação …`.
- Rodapé com a origem dos dados (`sm-gastos`, tabelas usadas).

## Página "Emendas"

| Consulta | Colunas | Medidas | Filtros aplicados |
|---|---|---|---|
| `emendasPorAnoGrupo` | `'Calendário'[Ano]`, `'Tipo de emenda'[Grupo emenda]` | `[Emendas pago]`, `[Emendas pago, variação vs ano anterior]` | `'Função'[Função]` |
| `emendasApoio` | — | `[Individuais 2022 para 2023]`, `[Cor da variação das individuais]`, `[Emendas individuais por real de cota]`, `[Texto do recorte por real de cota]`, `[Participação da Saúde]`, `[Texto da janela de três anos]` | apoio 2 e 3 sem o filtro de Função (no relatório: `NoFilter` do filtro para esses cartões; no app, `REMOVEFILTERS('Função')` em volta das medidas deles) |
| `notaAnoParcial` | — | `[Nota do ano parcial]` | — |
| `opcoesDeFuncao` | `'Função'[Função]` | — | — (opções da lista suspensa de Função) |

Visual principal: colunas empilhadas por grupo (Individual, Bancada, Comissão, Relator), anotação
em dezembro de 2022, último ano marcado como parcial.

## Página "Calendário"

| Consulta | Colunas | Medidas | Filtros aplicados |
|---|---|---|---|
| `mapaDeCalor` | `'Calendário'[Ano]`, `'Calendário'[Mês abreviado]` (ordenado pelo número do mês) | `[Valor da célula do mapa de calor]`, `[Cor de fundo do mapa de calor]`, `[Cor da fonte do mapa de calor]`, `[Variação vs mesmo mês do ano anterior]` | `'Tipo de despesa'[Tipo despesa]`, `Partido[Partido]`, `UF[Nome UF]` |
| `divulgacao2021x2022` | `'Calendário'[Mês abreviado]` | `[Divulgação 2021]`, `[Divulgação 2022]` | `Partido[Partido]`, `UF[Nome UF]` (a medida ignora o tipo) |
| `calendarioTextos` | — | `[Subtítulo do calendário]`, `[Fatos do calendário]`, `[Crescimento da divulgação]`, `[Texto do crescimento da divulgação]`, `[Cor do crescimento da divulgação]` | os três filtros |
| `opcoesDeTipoDeDespesa` | `'Tipo de despesa'[Tipo despesa]` | — | — (opções da lista suspensa de tipo de despesa) |
| `opcoesDePartido` | `Partido[Partido]` | — | — (opções da lista suspensa de partido) |
| `opcoesDeUf` | `UF[Nome UF]` | — | — (opções da lista suspensa de UF) |

Visual principal: matriz ano × mês com fundo e fonte vindos das medidas de cor; marcas ● (eleição
2022) e ■ (pandemia 2020) já vêm no texto da célula.

## Página "Confiança no dado"

| Consulta | Colunas | Medidas | Filtros |
|---|---|---|---|
| `pagoPorLocalidade` | `Localidade[Nível localidade]` | `[% do pago por localidade]` | — |
| `gastoPorSituacao` | `Fornecedor[Situação portal]` | `[% do gasto por situação]` | — |
| `confiancaCartoes` | — | `[Título da confiança]`, `[Texto da qualidade]`, `[Data da última verificação]`, `[Cor da qualidade]`, `[% do gasto com fornecedor sancionado]`, `[Texto das sanções]`, `[Texto da fila de fornecedores]`, `[Texto da janela de três anos]` (subtítulo das barras de localidade) | — |

## Configuração versionada

- `apps/app-gastos-parlamentares/rayfin/rayfin.yml`: conector `smgastos` (a CLI normaliza o nome para minúsculas) do tipo
  `fabric-semanticmodel`, operação `executeQuery`, `auth.type: delegated`, `workspaceId` e `itemId`
  do ws-dev (identificadores, não segredos; o repositório já versiona ids de workspace em
  `ci/environments.json`).
- Hospedagem com `assetAccess: protected`.
- Nunca versionar: `rayfin/.env`, `.env.fabric-*`, caches de token da CLI.

## Privacidade

Sem CPF, sem nome de fornecedor e sem nome de deputado (FR-010): nenhuma consulta das três páginas
projeta colunas de deputado ou fornecedor além de `Fornecedor[Situação portal]`.

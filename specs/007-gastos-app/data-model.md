# Data Model: Fabric App `app-gastos-parlamentares` (007)

A feature não cria tabela, coluna nem medida: lê o `sm-gastos` de dev como ele está
([contrato de medidas da 006](../006-gastos-relatorio/contracts/sm-gastos-medidas.md)). As
entidades abaixo são do app e da comparação.

## Consulta de página

| Campo | Regra |
|---|---|
| `nome` | camelCase, único no app (`emendasPorAnoGrupo`); igual ao do [contrato do app](./contracts/app-gastos-parlamentares.md) |
| `pagina` | `emendas`, `calendario` ou `confianca` (mesmos nomes internos do relatório) |
| `dax` | `EVALUATE` com `SUMMARIZECOLUMNS` ou `ROW`, só colunas e medidas existentes do modelo |
| `filtros` | colunas de filtro aceitas; cada valor escolhido entra como `TREATAS` |
| `resultado` | linhas com as colunas na ordem da consulta; textos e cores usados como vêm do modelo |

Validação: toda medida citada existe no `sm-gastos` (teste de contrato contra a lista de medidas do
TMDL em `workspace/sm-gastos.SemanticModel`); nenhuma coluna de deputado ou fornecedor além de
`Fornecedor[Situação portal]` (FR-010).

## Conector do modelo

| Campo | Valor |
|---|---|
| `name` | `smgastos` (normalizado pela CLI) |
| `type` | `fabric-semanticmodel` |
| `config.workspaceId` / `config.itemId` | ws-dev / `sm-gastos` de dev |
| `operations` | `executeQuery` |
| `auth.type` | `delegated` |

## Filtro de página

Estado do leitor, por página: lista de valores escolhidos por coluna de filtro (vazia = todos).
Mudar um filtro refaz só as consultas da página que o usam.

## Evidência da comparação

| Campo | Regra |
|---|---|
| `criterio` | número do critério do [contrato da comparação](./contracts/comparacao.md) |
| `lado` | `relatorio` ou `app` |
| `tipo` | `captura`, `medicao`, `documentacao` ou `contagem` |
| `arquivo` ou `valor` | arquivo em `evidencias/` ou valor medido, com data e data dos dados |

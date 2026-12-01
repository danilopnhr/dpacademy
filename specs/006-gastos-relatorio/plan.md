# Implementation Plan: Relatório `rpt-gastos-parlamentares` do case gastos

**Branch**: `006-gastos-relatorio` | **Date**: 2026-11-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-gastos-relatorio/spec.md`

## Summary

Criar o relatório Power BI `rpt-gastos-parlamentares` sobre o `sm-gastos`, com três páginas cujo
título é a conclusão: "Emendas" (o dinheiro mudou de rótulo), "Calendário" (o gasto tem ritmo) e
"Confiança no dado" (o que os dados ainda não dizem). Todo número exibido vem de medida do modelo,
e um teste no CI barra algarismos escritos à mão nas caixas de texto (R3). O `sm-gastos` ganha a
tabela "Verificações de qualidade" e cerca de 40 medidas, entre números de apoio, textos dinâmicos
e cores por valor de campo (R4, R7, R9), sem mudar nada do que já existe. O relatório é escrito em
PBIR, criado no ws-dev pela API, versionado pela Git integration e publicado em prd pelo
`fabric-cicd`, que religa o relatório ao modelo de prd pelo `byPath` (R1). Tema gerado a partir dos
tokens do design system dpacademy, só visuais nativos (R2, R8). A Gold ganha um ajuste: o caminho de
falha passa a reenquadrar o modelo, para a página de confiança mostrar a reprovação (R7).

**Ampliação (2026-11-23 a 2026-12-01)**: identidade DataPin no lugar do design system dpacademy
(FR-015, R8); páginas "Variações" (com a tabela calculada `Período`), "Quem gasta", "Para onde vai"
e "Por deputado" (FR-002, FR-011 alterada); capa com três seções e navegação por botões, com as
páginas de conteúdo ocultas no painel de páginas (FR-021, FR-022, R12). Mesmo fluxo: rascunho
gerado, `updateDefinition` no ws-dev, conferência em PDF e por DAX, commit pela Git integration.

## Technical Context

**Language/Version**: DAX e TMDL no modelo; PBIR (JSON) no relatório; PySpark no ajuste do notebook
da Gold; Python 3.11 nos testes.

**Primary Dependencies**: API REST do Fabric (`createItem`/`updateDefinition` de Report e
SemanticModel, Git integration); API `executeQueries` do Power BI na validação; `fabric-cicd` 1.4.0
no deploy (sem mudança; publicação de Report com `byPath` conferida em `_items/_report.py`).

**Storage**: nenhuma tabela nova na Gold; modelo Direct Lake sobre o SQL endpoint do `gold_gastos`.

**Testing**: `pytest tests/unit` com `test_relatorio_gastos.py` (números escritos à mão, texto
alternativo, ordem de foco, páginas e nomes do contrato) e `test_gold_comum.py` (sem mudança de
funções puras); números validados pelo [quickstart.md](./quickstart.md).

**Target Platform**: Microsoft Fabric, capacidade Trial, `ws-dev-dpacademy` e `ws-prd-dpacademy`;
Power BI no serviço.

**Project Type**: consumo (modelo semântico e relatório) no repositório `dpacademy`.

**Performance Goals**: cada página em até 5 s em prd com o modelo enquadrado (SC-003).

**Constraints**: só visuais nativos; fontes do serviço (Georgia nos títulos; Montserrat, que cai
para Segoe UI, no texto); custo zero; Trial
até ~2026-12-04; prd até 2026-12-01 (SC-006); nenhum CPF, nome de fornecedor sancionado ou ranking
nominal; nome de deputado só na visão por deputado (FR-011, alterado em 2026-12-01).

**Scale/Scope**: plano original: 3 páginas, ~25 visuais, ~40 medidas novas, 1 tabela nova no
modelo. Depois da ampliação (2026-12-01): capa e 7 páginas, cerca de 260 arquivos de definição no relatório,
97 medidas e 2 tabelas novas (Verificações de qualidade e Período).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Como o plano atende | Situação |
|---|---|---|
| I. Medalhão | O relatório lê só o `sm-gastos`; a tabela nova do modelo é `gold_gastos.ctl_quality_checks`, ainda Gold | ✅ |
| II. Idempotente | O relatório não grava dados; o ajuste da Gold só acrescenta um reenquadramento no caminho de falha, que não altera tabela de dados | ✅ |
| III. Git | Relatório e modelo criados ou alterados no ws-dev e versionados pela Git integration; prd só por PR `dev` → `main` e `fabric-cicd`, que religa o relatório ao modelo de prd sem GUID no repositório (R1) | ✅ |
| IV. Nomes | `rpt-gastos-parlamentares` segue `rpt-<case>-<assunto>` (regra já no `validate_names.py`); tabela e medidas com nomes de exibição em português | ✅ |
| V. Qualidade | Todo número vem de medida; teste no CI contra número escrito à mão; validação de cada página contra a Gold; a página de confiança expõe as verificações e a reprovação | ✅ |
| VI. Segredos | Nenhuma credencial nova; o relatório usa o modelo com SSO | ✅ |
| VII. Custo zero | Só Trial e visuais nativos; o relatório não abre sessão Spark | ✅ |

**Re-check pós-design**: contratos, data model e quickstart mantêm os itens acima; nenhuma
violação. Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/006-gastos-relatorio/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── sm-gastos-medidas.md
│   └── rpt-gastos-parlamentares.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
workspace/                                       # Git integration do ws-dev (branch dev)
├── sm-gastos.SemanticModel/                     # muda: tabela Verificações de qualidade e medidas novas
├── nb-full-020-gold-gastos-modelo.Notebook/     # muda: reenquadramento no caminho de falha
└── rpt-gastos-parlamentares.Report/             # novo: PBIR, tema em StaticResources/RegisteredResources
tests/unit/
└── test_relatorio_gastos.py                     # novo
docs/                                            # ADR-006: relatório em PBIR pela API, título-conclusão e nada escrito à mão
README.md                                        # consumo: relatório publicado
```

**Structure Decision**: mesma organização da 005. Itens do Fabric nascem ou mudam no ws-dev (TMDL e
PBIR de rascunho aplicados pela API) e chegam a `workspace/` pelo commit da Git integration em
`dev`; `tests/`, `docs/` e `specs/` são editados na branch `006-gastos-relatorio`, que recebe `dev`
antes do PR para `dev` e depois `dev` → `main`. Antes do release, `main` é trazida para `dev` com
`merge -s ours` se o squash anterior ainda não estiver no histórico.

## Ordem de entrega

1. Modelo em dev: tabela de qualidade e medidas comuns e da página "Emendas"; quickstart §1
   (até 2026-11-21).
2. Relatório com o tema e a página "Emendas" (US1, MVP), criado pela API e commitado; teste
   `test_relatorio_gastos.py`; quickstart §2.
3. Medidas e página "Calendário" (US2); quickstart §3.
4. Medidas e página "Confiança no dado" (US3), ajuste do caminho de falha da Gold; quickstart §4 e
   §5 (três páginas em dev até 2026-11-25).
5. Acessibilidade e revisão com uma pessoa (US5); quickstart §6 e §7 (2026-11-26).
6. ADR-006, README, PR para `dev`, release `dev` → `main` (até 2026-11-27), quickstart §8 em prd
   (até 2026-11-28), folga até 2026-12-01.

## Complexity Tracking

Sem violações.

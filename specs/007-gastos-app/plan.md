# Implementation Plan: Fabric App `app-gastos-parlamentares` e comparação com o relatório Power BI

**Branch**: `007-gastos-app` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-gastos-app/spec.md`

## Summary

Construir um Fabric App (preview, Rayfin SDK) com as páginas "Emendas", "Calendário" e "Confiança no
dado" do relatório `rpt-gastos-parlamentares`, sobre o mesmo `sm-gastos` de dev, e comparar as duas
experiências com evidência em 12 critérios. O app é criado com o template `dataapp` da CLI Rayfin,
consulta o modelo por DAX com autenticação delegada (conector `fabric-semanticmodel`) e reaproveita
as medidas existentes, sem medida nova (R1, R2). O código fica em `apps/app-gastos-parlamentares/`,
validado no PR (tipos e build), e é publicado à mão só no ws-dev, porque o item App não tem Git
integration, `fabric-cicd` nem CLI com service principal (R4). Uma tarefa de viabilidade vem antes
de qualquer página e pode encerrar a feature com o bloqueio documentado (R1).

## Technical Context

**Language/Version**: TypeScript (template `dataapp` do Rayfin; framework do frontend confirmado na
viabilidade, R1); DAX nas consultas; PowerShell e Python 3.11 nos scripts de conferência e testes.

**Primary Dependencies**: `@microsoft/create-rayfin` e `@microsoft/rayfin-cli` 2.1.0,
`@microsoft/rayfin-client`, `@microsoft/rayfin-connector-fabric-semanticmodel`; Playwright do
template para capturas; API `executeQueries` do Power BI para a paridade.

**Storage**: nenhum dado novo; o app lê o `sm-gastos` de dev. Itens filhos que o `rayfin up` criar
(banco SQL, GraphQL, funções, hospedagem no OneLake) são registrados na viabilidade e mantidos no
mínimo necessário.

**Testing**: checagem de tipos e build do app no `pr-validation`; teste de contrato em
`tests/unit/test_app_gastos.py` (toda medida e coluna citada nas consultas existe no TMDL do
`sm-gastos`; nenhuma coluna proibida por FR-010; nenhum `.env` versionado); paridade e capturas
pelo [quickstart.md](./quickstart.md).

**Target Platform**: Microsoft Fabric, capacidade Trial (renovada até ~2026-12-28), região Brazil
South, só `ws-dev-dpacademy`.

**Project Type**: app web (frontend estático hospedado pelo Fabric) dentro do repositório
`dpacademy`.

**Performance Goals**: cada página com todos os dados em até 5 s (SC-002).

**Constraints**: custo zero (Trial e pacotes gratuitos); nada de segredo no repositório; sem CPF,
nome de fornecedor ou de deputado; mesma identidade DataPin do relatório; entrega até 2026-12-14
(SC-004).

**Scale/Scope**: 3 páginas, 10 consultas DAX, ~12 visuais, 1 item App (mais os filhos que o Rayfin
exigir), 1 documento de comparação com 12 critérios.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Como o plano atende | Situação |
|---|---|---|
| I. Medalhão | O app lê só o `sm-gastos`, que lê só a Gold | ✅ |
| II. Idempotente | O app não grava dado | ✅ |
| III. Git | Código do app versionado e validado no PR; mas o item App não passa pela Git integration nem pelo `fabric-cicd`, e a publicação é manual pela CLI, só em dev | ⚠️ exceção justificada abaixo |
| IV. Nomes | Regra nova `app-<case>-<assunto>` registrada em `docs/padrao-nomenclatura.md` antes da publicação; `app-gastos-parlamentares` | ✅ |
| V. Qualidade | Nenhum cálculo fora do modelo; paridade de 100% com o relatório; teste de contrato das consultas | ✅ |
| VI. Segredos | Autenticação delegada, login interativo da CLI; `.env` e caches fora do Git; validação de segredos do PR | ✅ |
| VII. Custo zero | Só Trial e pacotes npm gratuitos (MIT); itens filhos no mínimo | ✅ |

**Re-check pós-design**: contratos, data model e quickstart mantêm os itens acima; a única exceção
continua sendo a do Princípio III.

## Project Structure

### Documentation (this feature)

```text
specs/007-gastos-app/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── app-gastos-parlamentares.md
│   └── comparacao.md
├── comparacao.md          # resultado (implementação)
├── evidencias/            # PDFs, PNGs, tempos (implementação)
└── tasks.md               # /speckit-tasks
```

### Source Code (repository root)

```text
apps/app-gastos-parlamentares/     # novo: projeto Rayfin (template dataapp)
├── rayfin/rayfin.yml              # conector smgastos (delegated, executeQuery), hospedagem protected
├── rayfin/connectors/smgastos/    # gerado pela CLI
└── src/…                          # páginas, consultas DAX nomeadas, tema DataPin (estrutura do template)
tests/unit/test_app_gastos.py      # novo: contrato das consultas
.github/workflows/pr-validation.yml  # muda: job do app (npm ci, tipos, build) quando apps/ muda
.gitignore                         # muda: node_modules, rayfin/.env, .env.fabric-*, dist
docs/padrao-nomenclatura.md        # muda: regra app-<case>-<assunto>
docs/adr-007-fabric-app-x-relatorio.md  # novo: exceção do Princípio III e recomendação da comparação
README.md                          # muda: consumo com o app e a comparação
```

**Structure Decision**: o código-fonte do app fica em `apps/`, fora de `workspace/`, porque
`workspace/` é escrito só pela Git integration (Princípio III). A viabilidade (2026-12-02) mostrou que
o item `AppBackend` aparece na Git integration do ws-dev; ele não é commitado por ela (commit
seletivo) até T006 avaliar o que a definição contém e decidir se entra em `workspace/`.

## Ordem de entrega

1. Viabilidade (quickstart §1) em 2026-12-03, depois da conferência da execução agendada de prd.
2. Base do app: tema, cabeçalho, navegação, consulta da data dos dados, estados; CI e teste de
   contrato.
3. Página "Emendas" (US1, MVP) com paridade (quickstart §3) e captura.
4. Página "Calendário" (US3) e página "Confiança no dado" (US4) até 2026-12-09.
5. Comparação (US2): medições, capturas, critérios e veredito até 2026-12-11.
6. ADR-007, README, PR para `dev` até 2026-12-14. Release para `main` só com docs e código (não
   publica nada em prd).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Princípio III: item publicado à mão pela CLI, sem Git integration e sem publicação automática em prd | O item App (preview) não tem Git integration, `fabric-cicd` nem API de definição documentados, e a CLI não aceita service principal (R4) | Não fazer o app impede a comparação pedida; publicar à mão também em prd estenderia a exceção sem ganho. O código continua versionado e validado no PR, e a exceção fica restrita ao ws-dev e registrada na ADR-007 |

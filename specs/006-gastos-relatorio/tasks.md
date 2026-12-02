---

description: "Lista de tarefas da feature 006: relatório rpt-gastos-parlamentares do case gastos"
---

# Tasks: Relatório `rpt-gastos-parlamentares` do case gastos

**Input**: Design documents from `/specs/006-gastos-relatorio/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: `pytest` com `tests/unit/test_relatorio_gastos.py` (números escritos à mão, texto
alternativo, ordem de foco, páginas do contrato), como define o plano. Medidas e páginas são
validadas pelo quickstart no Fabric (DAX pela API `executeQueries` e T-SQL no SQL endpoint).

**Organization**: tarefas agrupadas por história de usuário (US1 a US5 da spec).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história de usuário da tarefa (US1 a US5)

## Path Conventions

- O `sm-gastos`, o relatório e o notebook da Gold são alterados no `ws-dev-dpacademy` a partir de
  rascunhos locais no scratchpad (TMDL e PBIR pela API `createItem`/`updateDefinition`; notebook por
  `updateDefinition` no formato `fabricGitSource`) e chegam ao repositório pelo **commit da Git
  integration** em `dev`, em `workspace/<nome>.<Tipo>/`. A pasta `workspace/` MUST NOT ser editada
  à mão (Princípio III). Antes de commitar, o ws-dev precisa estar alinhado com `dev`
  (`updateFromGit` sem sobrescrever itens).
- Arquivos fora de `workspace/` (`specs/`, `tests/`, `docs/`, `README.md`) são editados na branch
  `006-gastos-relatorio`, que recebe `dev` antes do PR.
- Depois de cada mudança no modelo: `refreshMetadata` do SQL endpoint do `gold_gastos` (quando
  entra tabela nova) e refresh do `sm-gastos` pela API.
- `az`, tokens do Fabric, do SQL endpoint e do Power BI sempre com
  `AZURE_CONFIG_DIR=~/.azure-dpacademy`. Os servidores MCP do Fabric não são usados.
- Uma sessão Spark por vez na capacidade; em produção, nada entre 04:00 e 06:30. Só a tarefa que
  roda a Gold (T018) abre sessão Spark.
- Toda medida e todo visual seguem os contratos
  [sm-gastos-medidas.md](./contracts/sm-gastos-medidas.md) e
  [rpt-gastos-parlamentares.md](./contracts/rpt-gastos-parlamentares.md).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: referências de conferência, tema e teste do relatório

- [X] T001 Conferir que a Gold e o `sm-gastos` de dev estão atualizados (última execução da Gold `Completed`, modelo enquadrado depois dela) e calcular por T-SQL na Gold de dev os valores de referência do contrato de medidas (individuais 2022 → 2023, emendas por real de cota no último ano completo com o mesmo recorte de deputados, Saúde na janela de três anos, dezembro × janeiro, crescimento da divulgação, % sem localidade, sanções, contagens da última execução sem as linhas informativas); registrar em `specs/006-gastos-relatorio/quickstart.md` (Registro da validação)
- [X] T002 [P] Gerar o tema JSON do Power BI a partir do `project/tokens.json` do design system dpacademy (research R8: fundo `paper`, visuais `surface`, texto `ink` e `muted`, `dataColors` iniciando por `brand`, `#5f9fb2`, `#c3d6dd`, `accent`, sem sombra nem borda, cantos de 6 px, DIN, Segoe UI e Consolas) como rascunho local `tema-dpacademy.json`, a ser registrado no relatório em T006
- [X] T003 [P] Escrever `tests/unit/test_relatorio_gastos.py`: localiza `workspace/rpt-gastos-parlamentares.Report/definition/`; confere as três páginas na ordem do contrato e o tamanho 1280 × 720; falha se uma caixa de texto ou rótulo fixo tiver algarismo fora de ano de quatro dígitos, "dez/2022" ou "R$ 1" (research R3); exige texto alternativo e ordem de foco em todo visual; exige que o `definition.pbir` aponte o modelo por caminho relativo para `../sm-gastos.SemanticModel`; incluir casos sintéticos (um texto com "85%" recusado, "2022 → 2023" aceito) para testar a regra sem depender do relatório

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: modelo com a tabela de qualidade e as medidas comuns; relatório vazio ligado ao modelo e versionado

- [X] T004 Alinhar o ws-dev com `dev` e criar o rascunho do TMDL do `sm-gastos` a partir de `workspace/sm-gastos.SemanticModel/`: tabela "Verificações de qualidade" (partição Direct Lake de `ctl_quality_checks`, colunas e ocultas do contrato) e as medidas comuns da pasta "Relatório" (`Data dos dados`, `Texto da data dos dados`, `Ano corrente`, `Último ano completo`, `Primeiro ano`, `Nota do ano parcial`) e as cinco de qualidade (`Última execução`, `Verificações na última execução`, `Verificações aprovadas`, `Texto da qualidade`, `Data da última verificação`); aplicar por `updateDefinition`, `refreshMetadata` do SQL endpoint e refresh do modelo
- [X] T005 Conferir quickstart §1.1, §1.3 e §1.4 em dev (TMDL anterior intacto; texto da qualidade e data dos dados iguais à Gold) e fazer commit do `sm-gastos` pela Git integration em `dev`
- [X] T006 Criar o relatório `rpt-gastos-parlamentares` no ws-dev pela API (`createItem`, PBIR): `definition.pbir` com `byConnection` para o `sm-gastos` de dev, `report.json` com o tema de T002 em `StaticResources/RegisteredResources`, três páginas vazias de 1280 × 720 ("Emendas", "Calendário", "Confiança no dado") com a faixa superior (`[Texto da data dos dados]`) e o rodapé técnico; fazer commit pela Git integration em `dev`
- [X] T007 Conferir em `workspace/rpt-gastos-parlamentares.Report/definition.pbir` (depois de trazer `dev` para a branch) que a Git integration gravou `byPath` para `../sm-gastos.SemanticModel` (research R1); se gravou `byConnection`, aplicar o plano B: regra `find_replace` do id do modelo em `ci/parameter.yml` com `$items.SemanticModel.sm-gastos.$id`, validada com `validate_parameter_file`; rodar `python ci/validate_names.py workspace` (zero violações)

**Checkpoint**: modelo com qualidade e data dos dados; relatório vazio no Git, ligado ao modelo.

---

## Phase 3: User Story 1 - Página "Emendas" (Priority: P1) 🎯 MVP

**Goal**: a página que abre o relatório: colunas empilhadas por ano e grupo de emenda, anotação de dez/2022 e três números de apoio.

**Independent Test**: quickstart §2 contra a Gold de dev.

- [X] T008 [US1] Acrescentar ao rascunho do TMDL as medidas da pasta "Página Emendas" (`Individuais 2022 para 2023`, `Deputados com emenda individual ligada`, `Emendas individuais por real de cota`, `Texto do recorte por real de cota`, `Participação da Saúde`, `Texto da janela de três anos`); aplicar e conferir cada uma contra a referência de T001
- [X] T009 [US1] Montar a página "Emendas" no rascunho PBIR conforme o contrato (título e subtítulo fixos, colunas empilhadas com as cores por série e rótulo de total, anotação e linha entre 2022 e 2023, `[Nota do ano parcial]`, três cartões com rótulo e textos de recorte, só um destaque `accent`), com texto alternativo e ordem de foco em cada visual; aplicar por `updateDefinition`
- [X] T010 [US1] Executar o quickstart §2 em dev (totais por ano e grupo iguais à Gold; relator só até 2022; apoios iguais às referências; nenhum filtro); fazer commit do modelo e do relatório pela Git integration, trazer `dev` para a branch e rodar `pytest tests/unit -q`

**Checkpoint**: MVP: uma página publicável, com números conferidos.

---

## Phase 4: User Story 2 - Página "Calendário" (Priority: P1)

**Goal**: mapa de calor mês × ano, divulgação 2021 × 2022 com o período eleitoral e o crescimento da divulgação.

**Independent Test**: quickstart §3 contra a Gold de dev.

- [X] T011 [US2] Acrescentar as medidas da pasta "Página Calendário" (`Divulgação`, `Divulgação 2021`, `Divulgação 2022`, `Cor da divulgação 2022`, `Cor de fundo do mapa de calor`, `Cor da fonte do mapa de calor`, `Marca de período`, `Dezembro sobre janeiro`, `Subtítulo do calendário`, `Crescimento da divulgação`, `Texto do crescimento da divulgação`); aplicar e conferir contra T001 e por uma célula de cada faixa de cor
- [X] T012 [US2] Montar a página "Calendário" no rascunho PBIR: título fixo, subtítulo dinâmico, segmentador de tipo de despesa, matriz (Ano × Mês abreviado ordenado pelo número do mês, valor em milhões, fundo e fonte por valor de campo, ícones por `[Marca de período]`, sem totais), legenda dos períodos, nota do ano parcial e do último ano completo, colunas agrupadas de divulgação com a cor de 2022 por valor de campo (plano B da research R4 se não aplicar), cartão de crescimento; texto alternativo e ordem de foco; aplicar
- [X] T013 [US2] Executar o quickstart §3 em dev (células e barras iguais à Gold; ícones só nos dois períodos; segmentador recalcula matriz, cores e subtítulo com contraste mantido); commit pela Git integration, trazer `dev` e `pytest tests/unit -q`

**Checkpoint**: as duas páginas P1 prontas.

---

## Phase 5: User Story 3 - Página "Confiança no dado" (Priority: P2)

**Goal**: o que o modelo ainda não responde (localidade e fornecedores) e o resultado das verificações de qualidade, inclusive reprovado.

**Independent Test**: quickstart §4 e §5 em dev.

- [X] T014 [US3] Acrescentar as medidas da pasta "Página Confiança" (`Emendas pago na janela`, `% do pago por localidade`, `% sem localidade`, `Título da confiança`, `% do gasto por situação`, `Gasto com fornecedor sancionado`, `% do gasto com fornecedor sancionado`, `Fornecedores com sanção`, `Maior fornecedor sancionado`, `Texto das sanções`, `Fornecedores não consultados`, `Texto da fila de fornecedores`); aplicar e conferir contra T001
- [X] T015 [US3] Montar a página "Confiança no dado" no rascunho PBIR: título dinâmico, subtítulo fixo, barras de localidade com "Múltiplo" em `accent` e o recorte da janela no título do visual, barras de situação do fornecedor, cartões de qualidade, sanções (sem nome de empresa, com a ressalva de data) e próximos passos; texto alternativo e ordem de foco; aplicar
- [X] T016 [US3] No rascunho do `nb-full-020-gold-gastos-modelo`, no caminho de falha das verificações, pedir `reenquadrar_modelo("sm-gastos", ...)` antes de levantar o erro, sem mudar o resultado nem gravar tabela de dados (research R7); aplicar por `updateDefinition`
- [X] T017 [US3] Executar o quickstart §4 em dev (título, barras e cartões iguais à Gold)
- [X] T018 [US3] Executar o quickstart §5 em dev: Gold com `injetar_orfao_para_teste=true` falha sem nova versão Delta nas tabelas de dados e o cartão de qualidade mostra a reprovação; rodar de novo sem o parâmetro e conferir o cartão aprovado; commit do relatório, do modelo e do notebook pela Git integration, trazer `dev` e `pytest tests/unit -q`

**Checkpoint**: três páginas em dev (marco 2026-11-25).

---

## Phase 6: User Story 5 - Identidade e acessibilidade (Priority: P3)

**Goal**: o relatório lido como parte do portfólio, por teclado e leitor de tela.

**Independent Test**: quickstart §6 e §7.

- [X] T019 [US5] Revisar as três páginas contra o design system (cores só da paleta, um destaque `accent` por bloco, hierarquia título/rótulo/número, sem sombra) e contra o contraste de 4,5:1 (3:1 em números de 24 px ou mais); conferir navegação por teclado e leitor de tela numa página; ajustar no rascunho PBIR, aplicar, commit pela Git integration e `pytest tests/unit -q` (quickstart §6)
- [ ] T020 [US5] Revisão com uma pessoa que não conhece o case (quickstart §7, SC-007): a conclusão de cada página só pelo título e pelo visual principal; registrar no quickstart e ajustar títulos ou visuais se alguma página não passar (marco 2026-11-26)

---

## Phase 7: User Story 4 - Publicação e atualização sem passo manual (Priority: P2)

**Goal**: relatório em produção, ligado ao modelo de prd, atualizado pela rotina noturna.

**Independent Test**: quickstart §8 em produção.

- [X] T021 [US4] Trazer `dev` para `006-gastos-relatorio`, rodar `pytest tests/unit -q` e `python ci/validate_names.py workspace` (zero violações), abrir o PR para `dev` e, concluído, o PR `dev` → `main` descrevendo o que muda em cada camada; antes, trazer `main` para `dev` com `merge -s ours` se o squash do release anterior não estiver no histórico (marco 2026-11-27)
- [ ] T022 [US4] Depois do `deploy-prd` verde, executar o quickstart §8.1 a §8.3: relatório em `ws-prd-dpacademy`, `definition.pbir` de prd apontando para o `sm-gastos` de prd (`getDefinition`), §2.1, §3.1 e §4.1 com os números de prd, três aberturas cronometradas por página (até 5 s); sincronizar `main` em `dev` com `merge -s ours` (marco 2026-11-28)
- [ ] T023 [US4] Na manhã seguinte à publicação, executar o quickstart §8.4 (data dos dados = carga da noite, sem ação manual; SC-004) e registrar a validação de dev e de prd no quickstart por um PR pequeno de docs

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T024 [P] Escrever `docs/adr-006-relatorio-pbir-titulo-conclusao.md` (PBIR criado pela API e versionado pela Git integration, religação ao modelo de prd pelo `fabric-cicd`, título-conclusão, nada escrito à mão com teste no CI, cores por medida, visuais nativos, qualidade no modelo e reenquadramento no caminho de falha)
- [X] T025 [P] Atualizar `README.md`: consumo com o relatório e as três páginas, estado do case
- [X] T026 [P] Atualizar `specs/005-gastos-gold/contracts/sm-gastos.md` com um ponteiro para o contrato de medidas da 006 (a lista de medidas do modelo passa a ter duas fontes)

---

## Phase 9: Ampliação (2026-11-23 a 2026-12-01)

**Purpose**: identidade DataPin, quatro páginas novas, capa e navegação, decididas depois do plano
original (FR-002, FR-011, FR-015, FR-020 a FR-022 alteradas ou novas; R8 e R12).

- [X] T027 Trocar a identidade para DataPin: tema, cores das medidas do mapa de calor e da qualidade, logo e cabeçalho em todas as páginas, títulos em Georgia e texto em Montserrat (R8)
- [X] T028 Página "Variações": tabela calculada `Período`, medidas da pasta "Página Variações" e cores de variação na pasta "Relatório"; seletor de periodicidade e gráfico de colunas e linha (quickstart §4a.1)
- [X] T029 Páginas "Quem gasta" e "Para onde vai": medidas das pastas "Página Quem gasta" e "Página Para onde vai", filtros no cabeçalho, seletor de ano e rankings de partidos e UFs, sem nomes (quickstart §4a.2 e §4a.3)
- [X] T030 Alterar FR-011 para permitir nomes de deputados na visão por deputado (spec e plano)
- [X] T031 Medidas da pasta "Página Por deputado" no `sm-gastos` do ws-dev, conferidas por DAX (contrato de medidas)
- [X] T032 Página "Por deputado": seletor de deputado com busca e seleção única (só deputados), seletor de ano, indicadores, cota mês a mês, tipos de despesa e emendas individuais (quickstart §4a.4)
- [X] T033 Capa com as três seções, "← Capa" e pílula da data no cabeçalho, abas da seção no rodapé, páginas de conteúdo ocultas no painel e `pagesPosition` embaixo (R12); commit pela Git integration em `dev` (ea4e15c) e lista de páginas do `test_relatorio_gastos.py` com as oito páginas
- [X] T035 Versionar o gerador do PBIR e os scripts de publicação e conferência em `tools/relatorio/` (sem GUID fixo: ws-dev de `ci/environments.json`, itens pelo nome); conferir que o gerador reproduz `workspace/rpt-gastos-parlamentares.Report`
- [X] T036 Reenquadramento sem refresh concluído como aviso (`warning`) na Gold, sem reprovar a execução; medidas de qualidade sem avisos no total e com `[Avisos na última execução]` (research R7)
- [X] T034 Em modo de visualização no serviço, conferir a navegação (quickstart §4b): botões da capa, abas de cada seção e "← Capa" em todas as páginas; registrar no quickstart
- [X] T037 Refresh do modelo como service principal na Gold de produção (research R13): `reenquadrar_modelo` com `set_service_principal` quando existe `gold_gastos/Files/_secrets/sp_reenquadramento.json`; testes de `ler_credencial_sp` e `identidade_semantic_link`; Gold de dev sem credencial reenquadra como antes; credencial enviada à mão ao lakehouse de produção; release; execução agendada seguinte com `reenquadramento` `passed` e cartão sem aviso

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001, T002 e T003 independentes
- **Foundational (Phase 2)**: T004 antes de T005; T006 depende de T002 e de T004 (medida da data dos dados na faixa superior); T007 depende de T006
- **US1 → US2 → US3**: em sequência, porque todas editam o mesmo rascunho PBIR e o mesmo TMDL; cada página é validada e commitada antes da seguinte
- **US5**: depende das três páginas
- **US4**: depende de US5 (release com as páginas revisadas)
- **Polish**: T024 a T026 a qualquer momento antes de T021

### User Story Dependencies

```text
Setup ─► Foundational ─► US1 (P1) ─► US2 (P1) ─► US3 (P2) ─► US5 (P3) ─► US4 (P2) ─► prd
```

### Within Each User Story

- Medidas antes da página que as usa; medida conferida contra a referência de T001 antes do visual
- Página aplicada no ws-dev antes do quickstart; quickstart antes do commit pela Git integration

### Parallel Opportunities

- T002 e T003 (arquivos locais diferentes) em paralelo com T001
- T024, T025 e T026 (documentos diferentes) em paralelo com qualquer fase
- Rascunho das medidas de uma página (TMDL, local) em paralelo com a montagem visual da página anterior, aplicando no ws-dev em sequência

## Implementation Strategy

### MVP First

1. Phase 1 e 2.
2. US1 (página "Emendas") e quickstart §2: já é um relatório publicável de uma página.

### Incremental Delivery

1. US1 → US2 → US3, cada página validada e commitada antes da seguinte (três páginas em dev até
   2026-11-25).
2. US5 (revisão, 2026-11-26) e US4 (release até 2026-11-27, prd até 2026-11-28).
3. Folga até 2026-12-01 (SC-006), antes do fim do Trial (~2026-12-04). Se o prazo apertar, publicar
   US1 e US2 num primeiro release e a página de confiança num segundo.

# Tasks: Fabric App `app-gastos-parlamentares` e comparação com o relatório Power BI

**Input**: Design documents from `specs/007-gastos-app/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: o plano pede um teste de contrato das consultas (`tests/unit/test_app_gastos.py`) e o job
de tipos e build do app no `pr-validation`; a paridade dos números é validada pelo quickstart §3.

**Organization**: por user story. US2 (comparação, P1) vem depois das páginas porque precisa das
evidências delas; as tarefas dela que não dependem das páginas são [P] e podem começar logo depois
da US1.

**Caminhos do app**: os caminhos em `apps/app-gastos-parlamentares/src/` seguem a convenção abaixo
e são ajustados à estrutura real do template `dataapp` registrada em T002 (consultas em
`src/consultas/`, páginas em `src/paginas/`, componentes comuns em `src/componentes/`, tema em
`src/tema/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: US1 Emendas, US2 Comparação, US3 Calendário, US4 Confiança

---

## Phase 1: Setup e viabilidade

**Purpose**: provar que o Fabric App funciona na Trial em Brazil South antes de escrever página.

- [X] T001 Conferir pré-requisitos (quickstart "Pré-requisitos"): Node 24, Admin no `ws-dev-dpacademy`, `DatasetExecuteQueries` ligada, `sm-gastos` de dev enquadrado com a última Gold de dev e a data dos dados igual à do `rpt-gastos-parlamentares` de dev; registrar em `specs/007-gastos-app/quickstart.md` (seção Registro)
- [X] T002 Viabilidade (quickstart §1) numa pasta do scratchpad, fora do repositório: `npm create @microsoft/rayfin@latest -- app-gastos-parlamentares --template dataapp --workspace ws-dev-dpacademy`; `npx rayfin login` (interativo, feito pelo engenheiro); `npx rayfin connector add --type fabric-semanticmodel --workspace-id <ws-dev> --item-id <sm-gastos dev> --name smGastos --operations executeQuery`; consulta `EVALUATE ROW("d", [Texto da data dos dados])` em `npx rayfin dev`; `npx rayfin up --item-name app-gastos-parlamentares` com `assetAccess` `protected`. Registrar em `specs/007-gastos-app/quickstart.md`: framework e biblioteca de gráficos do template, árvore de pastas, itens criados no ws-dev (tipos e nomes, inclusive filhos como banco SQL ou GraphQL), URL publicada, status da Git integration do ws-dev depois do `rayfin up`, tempo gasto
- [X] T003 Decisão de seguir ou parar: se o app não for criado, não publicar ou não consultar o modelo, registrar o bloqueio com evidência em `specs/007-gastos-app/comparacao.md` e pular para T032; se seguir, atualizar R1 e R5 em `specs/007-gastos-app/research.md` com o que T002 mostrou (estrutura real, itens filhos, tipo do item na Git integration) e ajustar os caminhos deste arquivo

**Checkpoint**: app de teste publicado no ws-dev mostrando a data dos dados do `sm-gastos`.

---

## Phase 2: Foundational (base do app, CI e conferência)

**Purpose**: estrutura comum às três páginas e validações do PR.

**⚠️ CRITICAL**: nenhuma página começa antes desta fase.

- [X] T004 Trazer o projeto de T002 para `apps/app-gastos-parlamentares/` sem `node_modules`, `dist`, `rayfin/.env`, `.env.fabric-*` nem cache de token; conferir em `apps/app-gastos-parlamentares/rayfin/rayfin.yml` o conector `smgastos` com `type: fabric-semanticmodel`, `operations: executeQuery`, `auth.type: delegated`, `workspaceId`/`itemId` de dev e a hospedagem `protected`
- [X] T005 [P] Acrescentar ao `.gitignore`: `node_modules/`, `apps/**/dist/`, `apps/**/rayfin/.env`, `apps/**/.env*`, caches e relatórios do Playwright (`test-results/`, `playwright-report/`)
- [X] T006 [P] Registrar a regra `app-<case>-<assunto>` (exemplo `app-gastos-parlamentares`) em `docs/padrao-nomenclatura.md` e a exceção da User Data Function gerada pela CLI (`app_<projeto>_connector`); acrescentar o tipo `AppBackend` em `ci/validate_names.py` com um caso em `tests/unit/test_validate_names.py`; baixar a definição do `AppBackend` pela API (`getDefinition`) e decidir, registrando em `specs/007-gastos-app/research.md` (R4), se o item entra em `workspace/` pela Git integration ou fica fora (commit seletivo sem ele)
- [X] T007 [P] Criar `tests/unit/test_app_gastos.py`: lê as consultas DAX de `apps/app-gastos-parlamentares/src/consultas/*.ts`, confere que toda medida `[...]` e coluna `'Tabela'[Coluna]` citada existe no TMDL de `workspace/sm-gastos.SemanticModel/definition/`, que nenhuma consulta projeta coluna de `Deputado` nem de `Fornecedor` além de `Fornecedor[Situação portal]` (FR-010), que os nomes das consultas são os do contrato `specs/007-gastos-app/contracts/app-gastos-parlamentares.md` e que não há `.env` versionado em `apps/`
- [X] T008 [P] Acrescentar ao `.github/workflows/pr-validation.yml` um job do app que roda só quando `apps/**` muda: Node 24, `npm ci`, checagem de tipos e build em `apps/app-gastos-parlamentares`
- [X] T009 Tema DataPin em `apps/app-gastos-parlamentares/src/tema/datapin.ts` (R6): `#C89B3C`, `#E6C76A`, `#0D0D0D`, `#1A1A1A`, `#595959`, `#8A6514`, `#B88A2E`, `#8C8C8C`, `#A6A6A6`, `#F5F5F5`, `#FFFFFF`, verde `#237A3B`, vermelho `#A8322A`; Georgia nos títulos; Montserrat com Segoe UI como reserva; aplicar nas primitivas de gráfico do template
- [X] T010 Layout comum em `apps/app-gastos-parlamentares/src/componentes/`: cabeçalho com o logo (copiar `logo-datapin.png` de `workspace/rpt-gastos-parlamentares.Report/StaticResources/RegisteredResources/`), "RELATÓRIO GASTOS PARLAMENTARES", nome da página, área de filtros e pílula preta com `[Texto da data dos dados]` (consulta `dataDosDados`); abas das três páginas; rodapé com a origem dos dados (contrato do app, "Comum")
- [X] T011 Cliente das consultas em `apps/app-gastos-parlamentares/src/consultas/cliente.ts`: executa uma consulta nomeada pelo conector `smgastos`, aplica filtros como `TREATAS` (data-model "Consulta de página"), devolve os estados carregando, erro legível e acesso negado (403), e registra o tempo de cada consulta para o critério de desempenho
- [X] T012 [P] Script de conferência `tools/app/conferir_paridade.ps1` (usa `tools/relatorio/comum.ps1`; sem GUID fixo): roda cada consulta do contrato pela API `executeQueries` contra o `sm-gastos` de dev, com filtros opcionais, e grava o resultado em `specs/007-gastos-app/evidencias/paridade-<pagina>.json`

**Checkpoint**: app com cabeçalho, abas e data dos dados publicado no ws-dev; `pytest tests/unit` e o build do app passam.

---

## Phase 3: User Story 1 - Página "Emendas" (Priority: P1) 🎯 MVP

**Goal**: a página "Emendas" do app com os mesmos números do relatório.

**Independent Test**: com o app publicado, comparar colunas e números de apoio com o relatório de dev e com `tools/app/conferir_paridade.ps1 -Pagina emendas`.

- [X] T013 [US1] Consultas `emendasPorAnoGrupo` (`'Calendário'[Ano]`, `'Tipo de emenda'[Grupo emenda]`, `[Emendas pago]`, `[Emendas pago, variação vs ano anterior]`, filtro `'Função'[Função]`), `emendasApoio` (cinco medidas de apoio; apoio 2 e 3 sem o filtro de Função) e `notaAnoParcial` em `apps/app-gastos-parlamentares/src/consultas/emendas.ts`
- [X] T014 [US1] Página `apps/app-gastos-parlamentares/src/paginas/Emendas.tsx`: título "O dinheiro das emendas mudou de rótulo" e subtítulo iguais aos do relatório, colunas empilhadas por grupo (Individual, Bancada, Comissão, Relator) com dica da variação, anotação em dezembro de 2022, último ano marcado como parcial (`[Nota do ano parcial]`), três cartões de apoio, filtro de Função na área de filtros, texto alternativo nos visuais
- [X] T015 [US1] Publicar com `npx rayfin up --item-name app-gastos-parlamentares` e validar a paridade (quickstart §3, Emendas) sem filtro e com um valor de Função; registrar divergências (esperado zero) em `specs/007-gastos-app/quickstart.md`
- [X] T016 [US1] Validar o acesso (quickstart §4): sem login pede o Entra; sem permissão no modelo mostra acesso negado; registrar em `specs/007-gastos-app/quickstart.md`
- [ ] T017 [P] [US1] Evidências da página: `tools/relatorio/exportar_pdf.ps1 -Pagina emendas` → `specs/007-gastos-app/evidencias/relatorio-emendas.pdf`; captura do app pelo Playwright → `specs/007-gastos-app/evidencias/app-emendas.png`; horas gastas na página em `specs/007-gastos-app/evidencias/esforco.md`

**Checkpoint**: MVP — primeira comparação lado a lado possível.

---

## Phase 4: User Story 3 - Página "Calendário" (Priority: P2)

**Goal**: mapa de calor e divulgação iguais ao relatório, com os filtros de tipo, partido e UF.

**Independent Test**: comparar cada célula (valor e cor) sem filtro e com "divulgação" e com um partido, contra a matriz do relatório e `conferir_paridade.ps1 -Pagina calendario`.

- [X] T018 [US3] Consultas `mapaDeCalor` (`'Calendário'[Ano]`, `'Calendário'[Mês abreviado]` ordenado pelo número do mês, `[Valor da célula do mapa de calor]`, `[Cor de fundo do mapa de calor]`, `[Cor da fonte do mapa de calor]`, `[Variação vs mesmo mês do ano anterior]`), `divulgacao2021x2022` e `calendarioTextos` em `apps/app-gastos-parlamentares/src/consultas/calendario.ts`, com filtros `'Tipo de despesa'[Tipo despesa]`, `Partido[Partido]` e `UF[Nome UF]` (a divulgação ignora o tipo)
- [X] T019 [US3] Página `apps/app-gastos-parlamentares/src/paginas/Calendario.tsx`: título "O gasto tem calendário", subtítulo `[Subtítulo do calendário]` e `[Fatos do calendário]`, matriz ano × mês com fundo e fonte das medidas de cor e dica da variação, colunas de divulgação 2021 × 2022 com o período eleitoral destacado, cartão do crescimento da divulgação, três filtros
- [X] T020 [US3] Publicar e validar a paridade (quickstart §3, Calendário) sem filtro, com tipo "divulgação" e com um partido; conferir que `[Fatos do calendário]` some com filtro de tipo; registrar em `specs/007-gastos-app/quickstart.md`
- [ ] T021 [P] [US3] Evidências: `relatorio-calendario.pdf`, `app-calendario.png` e horas em `specs/007-gastos-app/evidencias/`

**Checkpoint**: Emendas e Calendário completos.

---

## Phase 5: User Story 4 - Página "Confiança no dado" (Priority: P2)

**Goal**: título, divisões e cartões de confiança iguais ao relatório, com o cartão de qualidade da última Gold de dev.

**Independent Test**: comparar as duas divisões e os cartões com o relatório e o cartão de qualidade com `ctl_quality_checks` da última Gold de dev.

- [X] T022 [US4] Consultas `pagoPorLocalidade`, `gastoPorSituacao` e `confiancaCartoes` em `apps/app-gastos-parlamentares/src/consultas/confianca.ts` (contrato do app, "Confiança no dado")
- [X] T023 [US4] Página `apps/app-gastos-parlamentares/src/paginas/Confianca.tsx`: título `[Título da confiança]`, barras por nível de localidade e por situação do fornecedor, cartão de qualidade com a cor de `[Cor da qualidade]` e `[Data da última verificação]`, cartão de sanções com a ressalva de data, texto da fila de fornecedores
- [X] T024 [US4] Publicar e validar a paridade (quickstart §3, Confiança) e o cartão de qualidade contra `ctl_quality_checks` da última Gold de dev; registrar em `specs/007-gastos-app/quickstart.md`
- [ ] T025 [P] [US4] Evidências: `relatorio-confianca.pdf`, `app-confianca.png` e horas em `specs/007-gastos-app/evidencias/`

**Checkpoint**: as três páginas do app com paridade de 100% (SC-001).

---

## Phase 6: User Story 2 - Comparação documentada (Priority: P1)

**Goal**: 12 critérios com evidência dos dois lados, veredito e recomendação (contrato da comparação).

**Independent Test**: cada critério de `specs/007-gastos-app/comparacao.md` aponta para uma evidência em `evidencias/`, uma medição ou um link datado.

- [X] T026 [P] [US2] Critérios que não dependem das páginas (6 versionamento e CI/CD, 7 publicação e compartilhamento, 10 governança e segurança, 11 custo e licenciamento, 12 manutenção) em `specs/007-gastos-app/evidencias/plataforma.md`, com links da documentação e data da verificação; pode começar depois da US1 — **concluída em 2026-12-08: `evidencias/plataforma.md`**
- [ ] T027 [P] [US2] Desempenho (quickstart §5): cinco aberturas de cada página no app e no relatório, mediana por página, em `specs/007-gastos-app/evidencias/desempenho.md` (SC-002)
- [ ] T028 [P] [US2] Acessibilidade (quickstart §6) nos dois lados: teclado, contraste, texto alternativo e Narrador, em `specs/007-gastos-app/evidencias/acessibilidade.md`
- [X] T029 [P] [US2] Consumo de capacidade: CU do app (consultas e itens filhos) e do relatório no Capacity Metrics, se instalado; senão registrar a ausência, em `specs/007-gastos-app/evidencias/capacidade.md` — **concluída em 2026-12-08: Capacity Metrics não instalado; ausência e estimativa em `evidencias/capacidade.md`**
- [X] T030 [US2] Interatividade e fidelidade visual (critérios 2 e 3) a partir das capturas e do uso: filtros, dicas, destaque cruzado, detalhamento, exportação pelo leitor, fontes e cores, em `specs/007-gastos-app/evidencias/experiencia.md`
- [ ] T031 [US2] Escrever `specs/007-gastos-app/comparacao.md`: os 12 critérios com evidência do relatório, evidência do app, veredito e observação; fidelidade dos números (critério 1) a partir de T015, T020 e T024; esforço (critério 5) de `evidencias/esforco.md` com linhas de código do app e arquivos de definição do relatório; tabela-resumo e recomendação de quando usar cada um

**Checkpoint**: comparação completa (SC-003, SC-006).

---

## Phase 7: Polish & entrega

- [ ] T032 [P] `docs/adr-007-fabric-app-x-relatorio.md`: contexto, exceção ao Princípio III restrita ao ws-dev, decisão e recomendação da comparação (ou o bloqueio, se T003 parou)
- [ ] T033 [P] `README.md`: seção de consumo com o app em dev e o link para a comparação
- [ ] T034 Completar o Registro em `specs/007-gastos-app/quickstart.md` e o status da `specs/007-gastos-app/spec.md`
- [ ] T035 Rodar `.venv/Scripts/python -m pytest -q tests/unit`, `python ci/validate_names.py workspace/` e o build do app; conferir que `git status` não mostra `.env`, `node_modules` nem caches
- [ ] T036 PR `007-gastos-app` → `dev` (sem atribuição a ferramentas no título, na descrição ou nos commits); release `dev` → `main` só com código e docs, sem publicar nada em prd; depois, sincronizar `main` → `dev` com `-s ours`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002 → T003; T003 pode encerrar a feature (vai para T032)
- **Foundational (Phase 2)**: depende de T003 = seguir; T004 antes de T009–T011; T005–T008 e T012 em paralelo depois de T004
- **US1 (Phase 3)**: depende da Phase 2
- **US3 e US4 (Phases 4 e 5)**: dependem da Phase 2; editam arquivos diferentes, mas compartilham o `rayfin up`, então a publicação (T020, T024) é em sequência
- **US2 (Phase 6)**: T026 depois da US1; T027–T030 depois das três páginas; T031 por último
- **Polish (Phase 7)**: depois da US2

### User Story Dependencies

```text
Setup (viabilidade) ─► Foundational ─► US1 (P1, MVP) ─► US3 (P2) ─► US4 (P2) ─► US2 (P1, comparação) ─► Polish
                                                └──► T026 (US2, critérios de plataforma) em paralelo
```

### Parallel Opportunities

- Phase 2: T005, T006, T007, T008 e T012 juntos, depois de T004
- Evidências de cada página (T017, T021, T025) enquanto a página seguinte é construída
- Phase 6: T026–T029 juntos
- Phase 7: T032 e T033 juntos

## Parallel Example: Phase 2

```text
Task: "T005 .gitignore do app"
Task: "T006 regra app-<case>-<assunto> em docs/padrao-nomenclatura.md"
Task: "T007 tests/unit/test_app_gastos.py"
Task: "T008 job do app no pr-validation"
Task: "T012 tools/app/conferir_paridade.ps1"
```

## Implementation Strategy

### MVP First

1. Viabilidade (Phase 1) em 2026-12-03, depois da conferência da execução agendada de prd
2. Foundational e US1 "Emendas" com paridade e capturas
3. **Parar e validar**: primeira comparação lado a lado; se o app já mostrar uma limitação decisiva, a comparação pode fechar com uma página

### Incremental Delivery

1. Emendas (MVP) → Calendário → Confiança até 2026-12-09
2. Comparação até 2026-12-11
3. ADR, README e PR até 2026-12-14 (SC-004)

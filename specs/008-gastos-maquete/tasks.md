# Tasks: Página "Brasil em maquete" no `app-gastos-parlamentares`

**Input**: Design documents from `specs/008-gastos-maquete/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: a spec pede o teste de contrato das consultas (FR-018, `tests/unit/test_app_gastos.py`). A
paridade dos números é validada pelo quickstart §3, e o comportamento pelo quickstart §4. Testes
`vitest` só se o engenheiro pedir (AGENTS.md do app).

**Organization**: por user story. US1 (maquete do mês) e US2 (linha do tempo) são P1, e US3 (apoio e
interações) é P2. A viabilidade do 3D no Fabric App (T015) é um portão: US2 e US3 só começam depois
dela.

**Referências fixas**: o protótipo aprovado fica em
`C:\Users\DANILO~1\AppData\Local\Temp\claude\s\477163744216\scratchpad\maquete\modelo.html`.
O scratchpad pode ser limpo, então copie o que for útil antes. Ele serve de referência visual e de
cena; os números dele não valem, porque somava UFs no app (research R1). Para o app, siga o
`apps/app-gastos-parlamentares/AGENTS.md` (skills `visuals`, `app-design` e `visual-interactivity`) e
os helpers `src/lib/query-cache.ts`, `src/lib/query-factory.ts` e `src/hooks/use-semantic-model-query.ts`,
preservando o cache e o `bypassCache`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: US1 maquete do mês, US2 linha do tempo, US3 apoio e interações

---

## Phase 1: Setup

**Purpose**: branch, dependência e malha.

- [X] T001 Abrir a issue da feature 008 no backlog do GitHub (épico do case `gastos`) e criar a branch `008-gastos-maquete` a partir de `dev`, com o app da 007 já integrado em `dev` (constituição, "Fluxo de Desenvolvimento"). Se a 007 ainda não estiver em `dev`, criar a branch a partir de `007-gastos-app` depois de commitar o trabalho pendente dela, e registrar isso na issue
- [X] T002 [P] Acrescentar `three` (versão estável atual, MIT) a `dependencies` e `@types/three` a `devDependencies` em `apps/app-gastos-parlamentares/package.json`, com `npm install` em `apps/app-gastos-parlamentares/` e o `package-lock.json` atualizado; conferir que `npm run build` continua verde
- [X] T003 [P] Criar `tools/app/baixar_malha_uf.py` (research R5). O script baixa `https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF`, troca `properties.codarea` pela sigla (11 RO, 12 AC, 13 AM, 14 RR, 15 PA, 16 AP, 17 TO, 21 MA, 22 PI, 23 CE, 24 RN, 25 PB, 26 PE, 27 AL, 28 SE, 29 BA, 31 MG, 32 ES, 33 RJ, 35 SP, 41 PR, 42 SC, 43 RS, 50 MS, 51 MT, 52 GO, 53 DF), normaliza `Polygon` e `MultiPolygon` em lista de polígonos e arredonda as coordenadas a três casas. Grava `apps/app-gastos-parlamentares/src/paginas/maquete/malha-uf.json` no formato do data-model: `{ "fonte": "IBGE, API de malhas v3, qualidade mínima", "baixadaEm": "AAAA-MM-DD", "ufs": { "<sigla>": [ [ [[lon, lat], ...] ] ] } }`. Recusa gravar se não houver exatamente 27 siglas. Rodar o script uma vez e versionar o JSON (cerca de 60 KB)

---

## Phase 2: Foundational (medidas, consultas e base da página)

**Purpose**: o que todas as histórias usam. Nenhuma história começa antes do checkpoint.

- [X] T004 Medidas novas (contrato `specs/008-gastos-maquete/contracts/sm-gastos-medidas-maquete.md`, quickstart §1):
  1. Copiar `workspace/04-consumo/sm-gastos.SemanticModel/` para uma pasta de rascunho no scratchpad. `workspace/` nunca é editado à mão.
  2. Acrescentar a `definition/tables/Despesas.tmdl` do rascunho as três medidas: `Gasto acumulado no ano` (`R$ #,##0`), `Acumulado no ano até o mês, variação` (`▲ 0%;▼ 0%;0%`) e `Gasto sem UF` (`R$ #,##0`), todas com `displayFolder: Página Maquete` e `lineageTag` novo.
  3. Publicar com `./tools/relatorio/publicar_sm.ps1 -Pasta <rascunho>/sm-gastos.SemanticModel`.
  4. Conferir pela API `executeQueries`, para o Brasil no último mês completo, que as três medidas devolvem valor. Na data de 02/12/2026, out/26 deu R$ 156,3 mi, −23,4% e R$ 67,3 mil.
  5. Registrar no Registro de `specs/008-gastos-maquete/quickstart.md`.
- [X] T005 Commit do `sm-gastos` pela Git integration do ws-dev (ação do engenheiro no portal) e trazer `workspace/04-consumo/sm-gastos.SemanticModel/` para a branch `008-gastos-maquete`. Rodar `python -m pytest -q tests/unit/test_relatorio_gastos.py` (verde: o relatório não mudou) e conferir no diff que só entraram as três medidas
- [X] T006 [P] Registrar a página. Em `apps/app-gastos-parlamentares/src/consultas/consulta.ts`, acrescentar `"maquete"` a `PaginaDaConsulta`. Em `apps/app-gastos-parlamentares/src/paginas/paginas.ts`, acrescentar `"maquete"` ao tipo de `id` e a entrada `{ id: "maquete", nome: "Brasil em maquete", origem: "sm-gastos · Despesas × UF × Calendário · malha das UFs: IBGE" }` depois de "confianca". Em `apps/app-gastos-parlamentares/src/App.tsx`, renderizar a página com `React.lazy` e `Suspense` quando `pagina.id === "maquete"`, com o mesmo carregando das outras páginas, e atualizar o comentário do componente para quatro páginas
- [X] T007 Criar `apps/app-gastos-parlamentares/src/consultas/maquete.ts` com as quatro constantes `Consulta` do contrato `specs/008-gastos-maquete/contracts/app-maquete.md`, todas com `pagina: "maquete"` e `filtros: []`:
  - `maqueteUfMes`: `SUMMARIZECOLUMNS` de `UF[UF]`, `UF[Nome UF]`, `UF[Região]`, `'Calendário'[Ano]` e `'Calendário'[Nº do mês]`, com "Gasto" `[Gasto líquido]`, "Deputados" `[Deputados com despesa]`, "Por deputado" `[Gasto médio por deputado]` e "Variação" `[Variação vs mesmo mês do ano anterior]`. Filtros de tabela dentro do `SUMMARIZECOLUMNS`: `UF[UF] <> "Não informado"` e `'Calendário'[Data] <= [Último dia de mês completo]` (`FILTER(ALL('Calendário'[Data]), ...)`, research R3).
  - `maqueteRegiaoMes`: `UF[Região]` (exceto "Não informado") × Ano × Nº do mês, com as quatro medidas mais "Acumulado" `[Gasto acumulado no ano]` e "Variação do acumulado" `[Acumulado no ano até o mês, variação]`, com o mesmo corte.
  - `maqueteBrasilMes`: Ano × Nº do mês, com as seis medidas mais "Sem UF" `[Gasto sem UF]`, com o corte.
  - `maqueteTextos`: `ROW("Último mês completo", [Último dia de mês completo])`.

  Todas com `ORDER BY` de Ano e Nº do mês. Rodar cada DAX pela API (ou com o `conferir_paridade.ps1` de T009) e conferir as contagens: cerca de 27 × 94 linhas, 5 × 94 e 94
- [X] T008 [P] Estender `tests/unit/test_app_gastos.py` (FR-018):
  - `CONTRATO` vira uma lista com `specs/007-gastos-app/contracts/app-gastos-parlamentares.md` e `specs/008-gastos-maquete/contracts/app-maquete.md`, lidos pelo mesmo `ler_contrato`.
  - `SECOES` ganha `"Página \"Brasil em maquete\"": ("maquete", "T007")`.
  - Novo teste: o contrato tem as quatro consultas da maquete.
  - Novo teste: `apps/app-gastos-parlamentares/src/paginas/maquete/malha-uf.json` tem exatamente as 27 siglas, sem "Não informado", e cada polígono tem ao menos um anel com quatro ou mais pontos.

  Os testes existentes (modelo, dado pessoal, `.env`) passam a cobrir as consultas novas sem mudança. Rodar `python -m pytest -q tests/unit/test_app_gastos.py`: verde
- [X] T009 [P] Em `tools/app/conferir_paridade.ps1`, acrescentar `maquete` ao `ValidateSet` de `-Pagina` e gravar a saída em `specs/008-gastos-maquete/evidencias/paridade-maquete.json` quando a página for `maquete`. As outras páginas continuam gravando em `specs/007-gastos-app/evidencias/`. Criar a pasta `specs/008-gastos-maquete/evidencias/`. Conferir que `node tools/app/consultas_app.mjs maquete` lista as quatro consultas
- [X] T010 Criar `apps/app-gastos-parlamentares/src/paginas/maquete/dados.ts`, que transforma as linhas das quatro consultas em estruturas indexadas (só escolha de linhas, nenhuma soma nem divisão; data-model, "Derivações permitidas"):
  - a lista de meses `{ ano, mes, rotulo: "out/26" }` a partir de `maqueteBrasilMes`;
  - `porUf[sigla]` com `nome`, `regiao` e as séries `gasto[]`, `deputados[]`, `porDeputado[]` e `variacao[]` alinhadas à lista de meses, com `null` quando a medida vier vazia (gasto vazio vira 0 só para a altura, nunca para o texto);
  - `porRegiao[regiao]` e `brasil`, com as mesmas séries mais `acumulado[]`, `variacaoAcumulado[]` e, só no Brasil, `semUf[]`;
  - `ultimoMesCompleto` de `maqueteTextos`.

  Tipos exportados para a página e a cena
- [X] T011 [P] Criar `apps/app-gastos-parlamentares/src/paginas/maquete/escala.ts` com funções puras:
  - `corDaVariacao(v)`: escala contínua de `#5E646C` (−40% ou menos) a `#C5C9CE` (0%) e `#F02A32` (+40% ou mais); `#33373E` quando `v` é `null` (research R6).
  - `alturaDoBloco(valor, maximoDaMetrica)`: base de 0,35 mais até 16 unidades, com escala fixa por métrica, que é o maior valor da métrica em todos os meses e UFs.
  - `textoAlternativo(mes, recorte, linhas)`: "Em out/26, as UFs com maior gasto foram SP (R$ 1,7 mi), BA (R$ 1,6 mi) e RJ (R$ 1,5 mi); o Brasil gastou 22,1% menos que em out/25."
  - Formatadores de moeda ("R$ 1,7 mi", "R$ 621,9 mil") e de percentual ("▲ 4,2%", "▼ 20,8%", "–" para `null`), reaproveitando `src/paginas/formato.ts` quando já houver o equivalente.

**Checkpoint**: medidas no modelo e no repositório, consultas no contrato com o teste verde, aba registrada mostrando só o carregando.

---

## Phase 3: User Story 1 - Maquete do mês com a variação de cada UF (Priority: P1) 🎯 MVP

**Goal**: a aba mostra a maquete do último mês completo, com altura, cor, rótulos, dica, giro e zoom e o seletor de métrica.

**Independent Test**: com a página publicada no ws-dev, conferir a dica de cinco UFs no último mês completo contra `paridade-maquete.json` (quickstart §3, primeiro item).

- [X] T012 [US1] Criar `apps/app-gastos-parlamentares/src/paginas/maquete/MaqueteCena.tsx`, um componente React que cria e destrói a cena `three` em `useEffect`, a partir do protótipo.
  - **Props**: `dados` (de T010), `mes`, `metrica` (`"total"` ou `"porDeputado"`), `regiao`, `uf` e `aoPassar(sigla | null, x, y)`, `aoClicar(sigla | null)`.
  - **Projeção**: equiretangular centrada em lon −53, lat −15, com fator cos(lat0).
  - **Blocos**: um `ExtrudeGeometry` por UF, a partir de `malha-uf.json` (primeiro anel = contorno, demais = furos), com arestas.
  - **Cena e câmera**: chão escuro com anéis vermelhos; `OrbitControls` com amortecimento, ângulo polar máximo de 0,46π e distância de 20 a 120.
  - **Rótulos**: `CSS2DRenderer` nas quatro UFs de maior valor da métrica no recorte mais a UF selecionada, no formato "SP R$ 1,7 mi ▼ 20,8%".
  - **Fora da região**: UFs fora da região escolhida ficam com opacidade 0,18.
  - **Ponteiro**: raycaster para a dica e o clique, com clique ignorado depois de arrasto acima de 4 px.
  - **Desempenho e tamanho**: pixel ratio limitado a 2; `ResizeObserver`.
  - **Sem WebGL**: se a criação do contexto falhar, renderizar o aviso do contrato ("Seu navegador não mostra 3D. Os números estão nos cartões, no ranking e na série.") no lugar da cena.

  Nesta tarefa, a troca de mês e de métrica aplica altura e cor direto, sem animação (a animação é T018). Cores e alturas vêm de `escala.ts`
- [X] T013 [US1] Criar `apps/app-gastos-parlamentares/src/paginas/Maquete.tsx`:
  - **Consultas**: as quatro, em paralelo, com `useSemanticModelQuery`, e `EstadoDoVisual` por consulta (carregando, erro, acesso negado), sem que a falha de uma esconda as outras (FR-017).
  - **Título e subtítulo**: título "Brasil em maquete: a cota parlamentar mês a mês"; subtítulo "cada UF é um bloco · altura = gasto · cor = variação contra o mesmo mês do ano anterior".
  - **Seletor "Altura"**: "Gasto total" / "Por deputado", com `aria-pressed`, sobre `MaqueteCena` no último mês completo.
  - **Legenda**: queda → alta e "sem comparação".
  - **Dica**: dica flutuante com nome, região, gasto, deputados, gasto por deputado e variação ("–" quando vazia).
  - **Notas**: "R$ x em despesas sem UF neste mês não aparecem no mapa" (de `semUf`) e "Meses depois de out/26 ficam fora: as notas ainda estão chegando" (de `ultimoMesCompleto`).
  - **Texto alternativo**: o de `escala.ts` num elemento visualmente oculto ligado à cena.
  - **Estilo**: classes e tokens do tema DANPNHR (`src/global.css`, cantos de 20 px), sem cor fora da paleta
- [X] T014 [US1] Layout responsivo da página em `apps/app-gastos-parlamentares/src/paginas/Maquete.tsx`: a cena ocupa a coluna principal com altura mínima de 430 px, e a coluna lateral fica reservada para o ranking e as regiões (US3), com rótulo de área ainda vazia, sem dado inventado. `npm run build` e `npm run lint` verdes
- [X] T015 [US1] Portão de viabilidade (quickstart §2):
  1. `npm run build` e `npx rayfin up --item-name app-gastos-parlamentares`.
  2. Abrir `#maquete` no app publicado no ws-dev e conferir que a maquete aparece, gira e mostra a dica, sem erro de CSP ou WebGL no console.
  3. Registrar navegador, tempo e captura no Registro de `specs/008-gastos-maquete/quickstart.md`.

  Se o 3D for bloqueado, parar a feature e registrar o bloqueio com evidência na issue e no quickstart
- [X] T016 [US1] Paridade da US1 (quickstart §3, item da dica): `./tools/app/conferir_paridade.ps1 -Pagina maquete` e conferir a dica de SP, BA, RR, DF e RS no último mês completo, nas duas métricas, e um mês de 2019 com variação "–". Registrar em `specs/008-gastos-maquete/evidencias/paridade-maquete.md`

**Checkpoint**: MVP. A maquete do mês está publicada, com números iguais aos do modelo.

---

## Phase 4: User Story 2 - Linha do tempo com play (Priority: P1)

**Goal**: play, pausa e deslizante de jan/2019 ao último mês completo, com transição suave, partículas, notas de evento e respeito a "menos movimento".

**Independent Test**: reproduzir a linha do tempo inteira e conferir início, fim, notas nos meses certos e o deslizante (quickstart §4, linhas de play e deslizante).

- [X] T017 [P] [US2] Criar `apps/app-gastos-parlamentares/src/paginas/maquete/eventos.ts` com os textos do data-model:
  - `2020-03`: "Março de 2020: pandemia. Sessões remotas, viagens e escritórios param."
  - `2022-10`: "Outubro de 2022: eleição. A divulgação da atividade parlamentar é vedada no período eleitoral."
  - `2026-10`: "Outubro de 2026: eleição."
  - todo dezembro: "Dezembro: fim do ano legislativo; o saldo da cota não passa para o ano seguinte."

  Exportar `eventoDoMes(ano, mes): string | null`
- [X] T018 [US2] Animação em `apps/app-gastos-parlamentares/src/paginas/maquete/MaqueteCena.tsx`:
  - **Transição**: altura e cor interpoladas a cada quadro (fator `1 - 0.002^dt`) até o alvo do mês.
  - **Partículas**: até 700 pontos vermelhos aditivos que nascem no topo das UFs, sorteados com peso pelo gasto do mês, sobem e somem; nenhuma partícula de UF fora da região escolhida.
  - **Rotação**: automática lenta (0,35) até o primeiro arrasto.
  - **Brilho**: `UnrealBloomPass` leve (força 0,55, raio 0,6, limiar 0,55) com `OutputPass`.
  - **Menos movimento**: com `prefers-reduced-motion: reduce`, sem rotação automática, sem partículas e alvo aplicado direto (research R8).
  - **Limpeza**: `dispose` de geometrias, materiais, compositor e renderer na desmontagem
- [X] T019 [US2] Player em `apps/app-gastos-parlamentares/src/paginas/Maquete.tsx`:
  - **Botão play/pausa**: `aria-label` "Reproduzir"/"Pausar".
  - **Deslizante**: `input type=range` de 0 ao último índice, com `aria-label` "Mês" e `aria-valuetext` com o rótulo do mês.
  - **Rótulo**: "até out/26".
  - **Comportamento**: avança um mês a cada 650 ms; para sozinho no último mês; play no último mês volta a jan/2019; mexer no deslizante pausa.
  - **Nota de evento**: sobreposta à cena, com `eventoDoMes`, aparecendo e sumindo com transição.
  - **Texto alternativo**: anunciado em `aria-live="polite"` só com a animação parada
- [X] T020 [US2] Validar a US2 no app publicado (quickstart §4: play, deslizante durante o play, mês de 2019, notas em mar/20, out/22, out/26 e dezembros, "reduzir movimento" do sistema). Republicar com `npx rayfin up` e registrar no Registro de `specs/008-gastos-maquete/quickstart.md`

**Checkpoint**: maquete animada no tempo, publicada.

---

## Phase 5: User Story 3 - Números de apoio, ranking, regiões e série (Priority: P2)

**Goal**: cinco cartões, ranking das 10 UFs, barras por região e série mensal, ligados por clique à maquete.

**Independent Test**: para três meses, com e sem "Nordeste", conferir cartões, ranking e barras contra `paridade-maquete.json`; clicar em BA e conferir a série (quickstart §3 e §4).

- [X] T021 [P] [US3] Criar `apps/app-gastos-parlamentares/src/paginas/maquete/CartoesDaMaquete.tsx`, com cinco cartões do recorte (Brasil ou região) no mês:
  - "Gasto no mês" (`gasto`), com subtítulo do mês e do recorte;
  - "Vs mesmo mês do ano anterior" (`variacao`, classe de alta ou queda), com subtítulo "R$ x em out/25" a partir da linha de 12 meses antes, já carregada;
  - "Deputados com despesa" (`deputados`);
  - "Gasto por deputado" (`porDeputado`);
  - "Acumulado no ano" (`acumulado`), com subtítulo `variacaoAcumulado` contra "jan a out de 2025".

  "–" para valor vazio, nunca 0. Reaproveitar `src/componentes/CartaoApoio.tsx` se ele servir
- [X] T022 [P] [US3] Criar `apps/app-gastos-parlamentares/src/paginas/maquete/BarrasDaMaquete.tsx`, com duas listas:
  - **Ranking das 10 UFs do recorte**: ordenadas pela métrica no mês, com subtítulo que muda com a métrica.
  - **Regiões**: barras do mês pela métrica.
  - **Cor e seleção**: cor da barra por `corDaVariacao`; item selecionado destacado.
  - **Acesso por teclado**: cada item é `role="button"` com `tabindex=0`, ativado por clique, Enter ou espaço; `aria-label` com o nome e o valor; nomes sem quebra de linha (reticências)
- [X] T023 [P] [US3] Criar `apps/app-gastos-parlamentares/src/paginas/maquete/SerieDaMaquete.tsx`, com colunas mensais da métrica para o Brasil, a região ou a UF selecionada:
  - **Título**: "Gasto mensal da cota, Bahia" ou "Gasto mensal por deputado, Nordeste".
  - **Colunas**: mês atual em `#F02A32`, meses passados em prata e futuros em grafite.
  - **Marcas e eixo**: marca nos meses de `eventos.ts`; rótulo de ano em cada janeiro; eixo com moeda.
  - **Clique**: clique numa coluna chama `aoEscolherMes(i)`.
  - **Implementação**: usar o visual de colunas de `@microsoft/fabric-visuals`, como nas outras páginas (skill `visuals` e `npm run validate:visual`). Se ele não oferecer clique por coluna com destaque do mês atual, usar SVG próprio com `role="img"`, `aria-label` e uma coluna por `<rect>` com `<title>`, e registrar a escolha no Registro do quickstart
- [X] T024 [US3] Ligar tudo em `apps/app-gastos-parlamentares/src/paginas/Maquete.tsx`:
  - **Seletor "Região"**: lista das regiões de `maqueteRegiaoMes`, mais "Todas".
  - **Seleção de UF**: clique na maquete ou no ranking seleciona a UF; novo clique desfaz.
  - **Seleção de região**: clique na barra de região ou no seletor filtra; novo clique desfaz.
  - **Coerência**: escolher uma região que não contém a UF selecionada desfaz a UF.
  - **Série**: clique numa coluna leva maquete, cartões, ranking e barras ao mês.
  - **Layout**: os cartões acima da maquete, o ranking e as regiões na coluna lateral (substituindo o rótulo de T014), a série embaixo.

  Seguir as regras de transição do data-model ("Estado da tela"). Nenhuma consulta nova nas interações (research R7)
- [X] T025 [US3] Paridade completa (quickstart §3):
  1. Rodar de novo `./tools/app/conferir_paridade.ps1 -Pagina maquete`.
  2. Conferir os cinco cartões no último mês completo, em dez/2022 e em mar/2020, sem região e com "Nordeste".
  3. Conferir o ranking de um desses meses e a série de BA.
  4. Registrar em `specs/008-gastos-maquete/evidencias/paridade-maquete.md`, com zero divergência esperada (SC-001).

**Checkpoint**: página completa publicada e conferida.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T026 Acessibilidade (quickstart §4, FR-016). Conferir:
  - só teclado: Tab passa por play, deslizante, seletores, ranking e regiões, e Enter seleciona;
  - contraste do texto de pelo menos 4,5:1 no grafite (texto em prata e gelo, nunca em aço);
  - texto alternativo lido pelo Narrador com a animação parada;
  - "reduzir movimento" ligado;
  - navegador com WebGL desligado (Edge `--disable-webgl`): aviso no lugar da maquete, resto funcionando.

  Registrar em `specs/008-gastos-maquete/evidencias/acessibilidade.md`
- [X] T027 [P] Desempenho (quickstart §5, SC-002 e SC-003): cinco aberturas de `#maquete` com o cache limpo, mediana até o último elemento preenchido (meta de 5 s), e troca de mês pelo deslizante sem requisição nova na aba de rede. Registrar em `specs/008-gastos-maquete/evidencias/desempenho.md` — **registrada; SC-002 não atingida (mediana 5,21 a 5,36 s), SC-003 atingida; diminuir o bundle principal fica para outra feature**
- [X] T028 [P] Evidências do portfólio (SC-006): captura no último mês completo em `specs/008-gastos-maquete/evidencias/app-maquete.png` e vídeo de até 30 s do play de jan/2019 ao último mês em `specs/008-gastos-maquete/evidencias/app-maquete.mp4` (ou `.gif`) — **concluída; vídeo de 29 s, 1280×720, sem áudio; começa em fev/2019 porque o play já estava rodando quando a gravação começou; captura anterior à correção dos rótulos (`5fd124b`)**
- [X] T029 [P] Documentação:
  - `README.md`: na linha "Consumo" da arquitetura, citar a página "Brasil em maquete" do app e as três medidas da pasta "Página Maquete", com link para `specs/008-gastos-maquete/spec.md`;
  - `apps/app-gastos-parlamentares/README.md`: quatro páginas e `tools/app/baixar_malha_uf.py`;
  - `specs/008-gastos-maquete/spec.md`: status "Implemented".
- [X] T030 Validação final: `.venv/Scripts/python -m pytest -q tests/unit`, `python ci/validate_names.py workspace/`, `npm run lint` e `npm run build` em `apps/app-gastos-parlamentares/`, todos verdes. Conferir que `git status` não mostra `.env`, `node_modules`, caches nem o rascunho TMDL
- [ ] T031 PR `008-gastos-maquete` → `dev`, sem atribuição a ferramentas no título, na descrição ou nos commits, como na 007. A descrição diz o que muda em cada camada: modelo (três medidas), app (aba nova e `three`), testes e ferramentas. Release `dev` → `main` só com código e docs, sem publicar o app em prd

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 primeiro; T002 e T003 em paralelo depois dele.
- **Foundational (Phase 2)**: T004 → T005 (medidas no repositório) → T007 (as consultas citam as medidas novas) e T008 (o teste confere contra o TMDL). T006, T009, T010 e T011 podem correr junto com T004 e T005. T010 precisa do formato de T007.
- **US1 (Phase 3)**: depois da Phase 2. T012 e T013 → T014 → T015 (portão) → T016.
- **US2 (Phase 4)**: depois de T015. T017 em paralelo com T018; T019 depois de T017; T020 no fim.
- **US3 (Phase 5)**: depois de T015. Pode correr em paralelo com a US2, pois mexe em arquivos diferentes, exceto `Maquete.tsx`, que T019 e T024 editam (fazer T024 depois de T019 ou juntar com cuidado).
- **Polish (Phase 6)**: depois das histórias desejadas.

### User Story Dependencies

- **US1**: só da Foundational. É o MVP.
- **US2**: da US1 (cena e página) e do portão T015.
- **US3**: da US1 e de T015; independente da US2, salvo pelo arquivo `Maquete.tsx`.

### Parallel Opportunities

- Setup: T002 ∥ T003.
- Foundational: T006 ∥ T009 ∥ T011 enquanto T004 e T005 esperam publicação e commit; T008 ∥ T010 depois de T007.
- US2: T017 ∥ T018.
- US3: T021 ∥ T022 ∥ T023, depois T024.
- Polish: T027 ∥ T028 ∥ T029.

## Parallel Example: User Story 3

```text
Task: "T021 [US3] CartoesDaMaquete.tsx (cinco cartões do recorte)"
Task: "T022 [US3] BarrasDaMaquete.tsx (ranking e regiões, teclado)"
Task: "T023 [US3] SerieDaMaquete.tsx (série clicável)"
# depois:
Task: "T024 [US3] ligar seleções e layout em Maquete.tsx"
```

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 e Phase 2: medidas, consultas, teste, malha e aba.
2. Phase 3: a maquete estática do último mês completo.
3. **Parar no portão T015**: confirmar o 3D no Fabric App publicado antes de investir no resto.
4. T016: conferir a dica contra o modelo.

### Incremental Delivery

1. US1, publicada e conferida: a maquete do mês já é peça de portfólio.
2. US2: o play, que é o que mais chama atenção no vídeo.
3. US3: os números de apoio e as interações.
4. Polish: acessibilidade, desempenho, evidências e PR até 2026-12-21 (SC-006).

## Notes

- Nenhum número calculado no app: somar, dividir ou comparar valores para obter um número exibido é proibido (data-model, "Derivações permitidas").
- `workspace/` só pela Git integration (T005).
- O app é publicado só no ws-dev (exceção herdada da 007, Complexity Tracking do plano).
- Commit depois de cada tarefa ou grupo lógico, sem atribuição a ferramentas.

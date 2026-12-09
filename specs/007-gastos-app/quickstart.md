# Quickstart: validação do app `app-gastos-parlamentares` (007)

## Pré-requisitos

- Node.js 24 (`node --version`), conta `dpacademy@…` com Admin no `ws-dev-dpacademy`.
- Configuração de tenant "Semantic Model Execute Queries REST API" ligada (conferida em 2026-12-02).
- `sm-gastos` de dev enquadrado com a última Gold de dev (data dos dados igual à do relatório).
- `az` sempre com `AZURE_CONFIG_DIR=~/.azure-dpacademy` (consultas de conferência).

## §1 Viabilidade (T002)

1. Em uma pasta de rascunho fora do repositório: `npm create @microsoft/rayfin@latest -- app-gastos-parlamentares --template dataapp --workspace ws-dev-dpacademy`.
2. `npx rayfin login` (interativo), `npx rayfin connector add --type fabric-semanticmodel --workspace-id <ws-dev> --item-id <sm-gastos dev> --name smGastos --operations executeQuery`.
3. Uma consulta de teste (`EVALUATE ROW("d", [Texto da data dos dados])`) em `npx rayfin dev`.
4. `npx rayfin up --item-name app-gastos-parlamentares`, escolhendo `protected`.

Esperado: o app abre no ws-dev com login e mostra a data dos dados igual à do relatório. Registrar
aqui: framework e biblioteca de gráficos do template, itens criados no workspace (tipos e nomes),
URL publicada, se o item aparece no status da Git integration do ws-dev e tempo gasto.

## §2 Páginas

Para cada página, com o app publicado e o relatório de dev abertos na mesma data dos dados:
título, subtítulo, visual principal, números de apoio, notas, filtros e data dos dados conforme o
[contrato do app](./contracts/app-gastos-parlamentares.md).

## §3 Paridade dos números (SC-001)

Rodar cada consulta do contrato pela API `executeQueries` do Power BI contra o `sm-gastos` de dev
(script de conferência do app) e comparar com o valor exibido no app e no relatório:

- Emendas: total por ano e grupo; os cinco números de apoio; com e sem um valor de Função.
- Calendário: as células do mapa de calor (valor e cor) sem filtro e com um tipo de despesa
  (ex.: divulgação), e com um partido; as barras de divulgação 2021 e 2022.
- Confiança: as duas divisões e os cartões; o cartão de qualidade igual a
  `ctl_quality_checks` da última Gold de dev.

Esperado: zero divergências.

## §4 Acesso

- Abrir o app sem login: pede o login do Entra (assets `protected`).
- Abrir com um usuário sem permissão no modelo (se houver um usuário de teste): mensagem de acesso
  negado, sem números.

## §5 Desempenho (SC-002)

Cinco aberturas de cada página no app e no relatório, do clique até o último visual preenchido;
mediana por página ≤ 5 s. Registrar os tempos em `evidencias/desempenho.md`.

## §6 Acessibilidade

Navegação por teclado em todas as páginas, contraste ≥ 4,5:1 no texto, texto alternativo nos
visuais, leitura com o Narrador.

## §7 Capturas (SC-006)

- Relatório: `tools/relatorio/exportar_pdf.ps1 -Pagina <emendas|calendario|confianca>` →
  `evidencias/relatorio-<pagina>.pdf`.
- App: captura de cada página pelo Playwright do template → `evidencias/app-<pagina>.png`.
- As duas com a mesma data dos dados.

## Registro

### 2026-12-02: pré-requisitos e viabilidade (T001–T003)

- **T001**: Node 24.18.0 e npm 11.16.0; usuário `dpacademy` Admin no `ws-dev-dpacademy`;
  `DatasetExecuteQueries` ligada; `sm-gastos` de dev (`3339942b…`) enquadrado às 12:35 UTC; o
  `rpt-gastos-parlamentares` de dev aponta para o mesmo modelo; DAX: "Dados de 02/12/2026", "49 de 49".
- **CLI**: `@microsoft/rayfin-cli` 2.1.0 (build de 2026-11-20). A instalação levou 11 min e o npm 11
  bloqueia três scripts de instalação necessários (`esbuild`, `keytar`, `protobufjs`): liberar com
  `npm approve-scripts esbuild keytar protobufjs`. Telemetria desligada com
  `RAYFIN_TELEMETRY_OPTOUT=1`.
- **Template `dataapp`**: React 19, Vite e Tailwind 4; gráficos, segmentadores e grade das
  bibliotecas da Microsoft `@microsoft/fabric-visuals`, `fabric-slicers`, `fabric-datagrid` e
  `fabric-interaction-manager` (filtro cruzado); hook `useSemanticModelQuery` com cache de consultas;
  scripts `semantic-model-query.mjs` e `validate-visual.mjs` (Playwright); arquivos para agentes
  (`AGENTS.md`, `.mcp.json`, `.agents/skills/`). `rayfin.yml` só com `auth` (Fabric SSO) e
  `staticHosting` (`assetAccess: protected`); `data` e `storage` desligados.
- **Login**: `npx rayfin login --tenant <tenant>` abre o navegador (MSAL); não funciona num processo
  sem área de trabalho (o do agente), então o engenheiro roda no próprio terminal. O token fica no
  cofre do Windows (`keytar`) e vale para as chamadas seguintes da CLI (expira em algumas horas).
- **Conector**: `rayfin connector add … --name smGastos` normaliza o nome para `smgastos`; gera
  `rayfin/connectors/smgastos/schema.ts` e a ligação em `src/lib/connectors.ts`.
  `rayfin connector invoke smgastos executeQuery --file <json>` devolveu "Dados de 02/12/2026" e
  "49 de 49" (37 s com a inicialização da CLI).
- **Build**: `npm run build:fabric` em 15 s; bundle de 2,35 MB (738 KB com gzip), aviso de bloco
  acima de 500 kB.
- **Publicação**: `npx rayfin up --workspace-id <ws-dev> --item-name app-gastos-parlamentares -y`
  em 1 min 55 s. Itens criados no ws-dev: `app-gastos-parlamentares` do tipo **`AppBackend`** e a
  **User Data Function `app_gastos_parlamentares_connector`** (o conector roda como função; nome
  gerado pela CLI, fora do padrão de nomes). Sem banco SQL nem GraphQL. URL publicada gerada
  automaticamente (`https://<nome-aleatório>-brazilsouth.webapp.fabricapps.net`); a CLI
  acrescentou essa URL em `auth.allowedRedirectUris` do `rayfin.yml`. Um erro interno do Node no
  Windows (`Assertion failed … async.c`) aparece ao fim do `--dry-run`, sem efeito.
- **Git integration**: depois do `rayfin up`, o status do ws-dev mostra `AppBackend
  app-gastos-parlamentares` como `Added` (o item é versionável, ao contrário do que a
  documentação deixava supor); a função não aparece. Não commitado (decisão em T006).
- **App aberto no portal do Fabric** pelo engenheiro (captura `evidencias/viabilidade-portal.png`):
  "Dados de 02/12/2026" e "Verificações de qualidade: 49 de 49", iguais ao relatório. O app herda o
  tema escuro do portal, e o texto escuro do teste ficou com pouco contraste (resolver em T009). O
  tempo exibido (12 ms) não vale: o cronômetro do teste parou antes da consulta (medir em T011).
- **T003**: seguir.

### 2026-12-03: projeto no repositório (T004–T006)

- **T004**: projeto da viabilidade copiado para `apps/app-gastos-parlamentares/` (97 arquivos), sem
  `node_modules`, `dist`, `.env.local`, `rayfin/.env` (tem a chave publicável e o ID do tenant) e
  `rayfin/.deployments.json`. Também ficaram de fora três arquivos do template que só valem para os
  repositórios da Microsoft: `.github/workflows/codeql.yml`, que o GitHub não roda numa subpasta,
  `CODE_OF_CONDUCT.md` e `SECURITY.md`. O `LICENSE` (MIT) do template ficou. `rayfin/rayfin.yml`
  conferido: conector `smgastos`, `type: fabric-semanticmodel`, `operations: executeQuery`,
  `auth.type: delegated`, `workspaceId`/`itemId` de dev; hospedagem `assetAccess: protected`.
- **T005**: `.gitignore` da raiz com `node_modules/`, `dist`, `.env*` e `rayfin/.env*` do app,
  `rayfin/.deployments.json`, `rayfin/.temp/`, cache de esquema e relatórios do Playwright; o
  `.gitignore` do template, dentro da pasta do app, continua valendo.
- **T006**: regra `app-<case>-<assunto>` e decisão de deixar o `AppBackend` fora do Git (research R4).
- **T007**: `tests/unit/test_app_gastos.py`. As regras e os casos sintéticos passam, e o contrato
  cita só medidas e colunas que existem no TMDL. Os 10 testes "consulta do contrato existe" falham
  de propósito até as páginas terem as consultas: `dataDosDados` (T010), Emendas (T013),
  Calendário (T018) e Confiança no dado (T022).
- **T008**: job `app` no `pr-validation`. O gatilho do workflow passou a incluir PRs para `dev`; o
  ruleset de `dev` continua sem check obrigatório. Conferência local a partir de `apps/`:
  - `npm ci` em 9 min 47 s (981 pacotes). O npm 11 não rodou nenhum script de instalação (7
    pacotes "not yet covered by allowScripts"), e o build passou mesmo assim, o que confirma o
    `--ignore-scripts` do CI.
  - `npm run build:fabric` em 58 s, com bundle de 2,35 MB.
  - `npm test` (testes do template, fora do CI): 190 passam e 2 falham.
    `scripts/validate-visual.spec.mjs` estourou o limite de 30 s nessa execução e passou nas
    seguintes. A falha de `src/main.spec.tsx` foi explicada e corrigida na T010.
- **T009**: tema DataPin. A fonte de verdade dos visuais é o `src/global.css`, que os componentes
  leem por `useCssTheme()`:
  - **Cores:** séries `--color-data-1` a `--color-data-10` com os `dataColors` do relatório, mais
    `#0D0D0D` e `#4D380B`; fundo `#F5F5F5`; visuais em branco; texto `#1A1A1A` e `#595959`; marca
    `#C89B3C`; texto em destaque e foco `#8A6514`; erro `#A8322A`; sucesso `#237A3B`.
  - **Fontes:** Georgia nos títulos de página; Montserrat no texto, nos títulos de visual e nos
    valores de cartão, com Segoe UI de reserva. A Montserrat vai no bundle pelo
    `@fontsource/montserrat` 5.3.0 (OFL), sem CDN.
  - **Só tema claro, como o relatório:** saiu o bloco `.dark`, e o `useAppTheme` retira a classe
    `dark` que o portal põe. Isso resolve o contraste baixo da viabilidade.
  - **TypeScript:** `src/tema/datapin.ts` tem os mesmos valores, e `datapin.spec.ts` confere que o
    CSS e o TS são iguais (5 testes).
  - **Conferência:** `tsc -b` e `vite build` passam. No vitest, 196 passam e 1 falha, a do
    `main.spec.tsx`, explicada e corrigida na T010.
- **T010**: layout comum em `src/componentes/`:
  - **Cabeçalho:** logo DataPin copiado do relatório para `src/assets/`, filete dourado,
    "RELATÓRIO GASTOS PARLAMENTARES" e o nome da página em Georgia. À direita, a área de filtros
    da página e a pílula preta com `[Texto da data dos dados]`.
  - **Rodapé:** abas das três páginas, como no relatório: a atual em preto com texto `#E6C76A`, as
    outras com contorno `#8C8C8C` (3,4:1). À direita, a origem dos dados da página, com as tabelas
    do rodapé do relatório.
  - **Abas:** seguem o padrão WAI-ARIA (setas, Home e End; só a aba atual entra na ordem do Tab).
    A página fica no endereço (`#emendas`, `#calendario`, `#confianca`) e acompanha o botão Voltar.
  - **Consulta da pílula:** `dataDosDados` em `src/consultas/comum.ts`, no formato `Consulta` de
    `src/consultas/consulta.ts`. O teste de contrato passa para ela. O tratamento de acesso negado
    (403) fica com o cliente da T011.
  - **Testes:** 6 casos em `Layout.spec.tsx`. As páginas mostram "em construção" até T014, T019 e
    T023.
  - **Falha do `main.spec.tsx`:** a causa não era o `App.tsx`, que esse teste substitui por um
    mock. O lockfile do template trazia duas cópias de `@microsoft/fabric-visuals-core`: a 5.3.0 e
    uma 5.2.0 aninhada no `fabric-visuals-extensibility` 5.2.0. O conjunto 5.3.0 é incoerente, porque
    o `fabric-visuals` 5.3.0 pede o core 5.3.0 e o extensibility 5.2.0 pede o 5.2.0. As traduções
    iam para uma cópia e o `VisualContainer` lia a outra, e isso valeria também no app publicado.
    O lockfile passou ao conjunto 5.4.0, a `latest` de todos e coerente: `fabric-visuals`,
    `fabric-visuals-core` e `fabric-datagrid` 5.4.0, extensibility 5.3.0, `fabric-slicers` 4.4.0 e
    `fabric-interaction-manager` 1.3.0, com uma cópia só do core. As faixas do `package.json`, que a
    CLI gerencia, não mudaram.
  - **Conferência:** `tsc -b` e `vite build` passam. Vitest: 203 passam, 1 pulado, nenhuma falha.
- **T011**: cliente das consultas em `src/consultas/cliente.ts`:
  - **`aplicarFiltros`:** cada valor escolhido entra como `TREATAS({...}, 'Tabela'[Coluna])` num
    `CALCULATETABLE` em volta da expressão do `EVALUATE`, com o `ORDER BY` e o `DEFINE` no lugar.
    Isso vale para `SUMMARIZECOLUMNS` e para `ROW`. A função recusa coluna que a consulta não
    declara em `filtros`.
  - **`useConsulta`:** devolve carregando, sucesso (colunas, linhas, ms e cache), erro (mensagem em
    português e detalhe técnico) e acesso negado. O acesso negado vem do 401 ou 403 do conector,
    por `httpStatus`, `code` ou pela dica de permissão.
  - **Tempo:** cada resultado registra o tempo em `window.__temposDasConsultas`, para o critério de
    desempenho.
  - **Pílula da data:** passou a usar o cliente e mostra "Sem acesso aos dados" no 403.
  - **Conferência no `sm-gastos` de dev (2026-12-03):** a forma `CALCULATETABLE(SUMMARIZECOLUMNS(...),
    TREATAS({"Saúde", "Educação"}, 'Função'[Função]))` deu os mesmos `[Emendas pago]` por ano
    (2019–2026) que o `TREATAS` direto no `SUMMARIZECOLUMNS`, e o `ROW` com filtro funciona.
  - **Testes:** 11 casos em `cliente.spec.ts`. Vitest: 214 passam e nenhum falha.
- **T012**: `tools/app/conferir_paridade.ps1 -Pagina <pagina> [-Filtros @{...} -Rotulo <x>]`:
  - **De onde vêm as consultas:** o script não copia o DAX. O `tools/app/consultas_app.mjs` carrega
    os arquivos `src/consultas/*.ts` do app com o Node 24, que remove os tipos sozinho, e monta o
    DAX com o mesmo `src/consultas/filtros.ts` do app. A montagem dos filtros saiu do `cliente.ts`
    para esse arquivo sem React.
  - **Filtros:** cada consulta recebe só os filtros que declara. O script recusa filtro que nenhuma
    consulta da página aceita, e filtro sem rótulo.
  - **Execução:** cada consulta vai à API `executeQueries` do `sm-gastos` de dev, com a conta do az.
    O script usa o `tools/relatorio/comum.ps1`, sem GUID fixo; o tenant vem de
    `$env:FABRIC_TENANT_ID`.
  - **Saída:** `evidencias/paridade-<pagina>[-<rotulo>].json`, com a data dos dados e, por
    consulta, o DAX, as colunas, as linhas e o tempo.
  - **Primeira execução (`comum`):** `dataDosDados` devolveu "Dados de 02/12/2026" em cerca de
    1,1 s (`evidencias/paridade-comum.json`).

### 2026-12-08: paridade pelos dados, plataforma e capacidade (T015, T020 e T024 em parte; T026; T029)

- **Paridade (§3), lado dos dados**: `conferir_paridade.ps1` nas três páginas, sem filtro e com Função
  "Saúde", tipo "DIVULGAÇÃO DA ATIVIDADE PARLAMENTAR." e partido "PL", contra os PDFs do relatório
  exportados no mesmo dia (dados de 02/12/2026). Zero divergências. No Calendário, os 95 valores do
  mapa de calor foram comparados por script em cada recorte, e `[Fatos do calendário]` some com filtro
  de tipo. O cartão de qualidade ("49 de 49") bate com a `ctl_quality_checks` da execução `70a2e34d…`:
  62 `passed`, 49 sem as verificações informativas. A única diferença, o cartão "por R$ 1 de cota" com
  filtro de Função, vem do `reportLevelFilters` da exportação. Detalhe em `evidencias/paridade.md`.
  **Falta a conferência visual no app publicado**, feita pelo engenheiro no navegador, para fechar T015,
  T020 e T024.
- **Plataforma (T026)**: Learn relido. Desde 2026-12-02, o "Fabric app" (tipo `AppBackend`) e as User Data
  Functions aparecem na integração Git e nos deployment pipelines; a CLI segue sem service principal.
  Vereditos em `evidencias/plataforma.md`: relatório melhor em 6, 10 e 12; empate em 7 e 11.
- **Capacidade (T029)**: Capacity Metrics não instalado no tenant; ausência registrada, com o que dá para
  afirmar pela arquitetura, em `evidencias/capacidade.md`.
- **AppBackend no Git**: entrou por `d033b1f` e foi mantido por decisão do engenheiro; revisão na R4.

### 2026-12-09: conferência no navegador, capturas e correção da dica (T015, T020, T024; T017, T021 e T025 em parte; T030 em parte)

- **Paridade (§3), lado do app**: o engenheiro abriu o app publicado no ws-dev (dados de 02/12/2026) e
  conferiu as três páginas contra `evidencias/paridade.md`, sem filtro e com Função "Saúde" e tipo
  "DIVULGAÇÃO DA ATIVIDADE PARLAMENTAR.". Zero divergências: Emendas ▲ 158% / R$ 71 / 66% e barras
  de R$ 6,0 a R$ 31,5 Bi; com Saúde ▲ 100%, enquanto os cartões com `REMOVEFILTERS('Função')` ficam em
  R$ 71 e 66%; Calendário "47%", ▲ 107%, R$ 49 mi → R$ 102 mi; com divulgação, "118%" e a frase da
  eleição some; Confiança 85,1% Múltiplo, 51,7% Encontrado, "49 de 49" 02/12/2026 12:35, sanção 1,2%.
  Com isso, T015, T020 e T024 estão fechadas.
- **Capturas (§7)**: em vez do Playwright, o engenheiro capturou no navegador, porque o app exige login
  do Entra. Arquivos `evidencias/app-emendas.png`, `app-calendario.png` e `app-confianca.png`, mais
  `app-emendas-saude.png`, `app-calendario-divulgacao.png` e `app-dica.png` para a T030. Ficam
  faltando as horas por página em `evidencias/esforco.md` para fechar T017, T021 e T025.
- **Defeito encontrado e corrigido**: a dica do gráfico de Emendas mostrava "Bancada 0 · Individual
  3.2187… · Relator 9.5065…", ou seja, o início de cada segmento na pilha, sem formato. A causa era a
  dica em cruz que o `VegaVisual` injeta sozinho e que lê o campo `y` de cada série. Ela foi desligada
  com a capacidade `disableLineChartCrosshairTooltip` nos três gráficos (`emendas-grafico.ts`,
  `calendario-grafico.ts`, `confianca-grafico.ts`), e passa a valer a dica da spec, com valor pago e
  variação formatados. Tipos e vitest das páginas passaram (11 testes). App republicado com
  `npx rayfin up`, e a URL estática voltou a ser `raven-heron-c150dd8978`. A nova `app-dica.png` mostra
  "2021 · Relator · R$ 6,4 Bi · ▼ 23%".
- **Experiência (T030)**: rascunho em `evidencias/experiencia.md`. Fidelidade visual deu empate e
  interatividade deu relatório melhor, por margem pequena. Os três itens de uso foram conferidos no
  navegador: o destaque cruzado não tem efeito visível nos cartões, o relatório mostra só "Mostrar como
  tabela" (exportação de dados desligada) e o app mostra "Copiar visual" e "Ver como tabela". T030 fechada.
- **Acesso (§4, T016)**: o engenheiro abriu o app numa janela anônima, e ele pediu o login do Entra antes
  de mostrar qualquer conteúdo (assets `protected`). O caso do usuário sem permissão no modelo não foi
  testado no navegador, porque o tenant não tem usuário de teste. A detecção (HTTP 401/403, códigos
  `Unauthorized`/`Forbidden` e dica de permissão do conector) e a mensagem de acesso negado sem números
  estão cobertas por `src/consultas/cliente.spec.ts`. T016 fechada com essa ressalva.
- **Desempenho (§5, T027)**: 5 rodadas por lado, cronometradas à mão. O app guarda o login só na memória
  da página, então aba nova ou F5 pedem login. Por isso a medição foi a primeira visita de cada página
  numa sessão nova, navegando por dentro: no app, entrada por `#maquete`; no relatório, Capa → "Visão
  geral". Medianas do app × relatório: Emendas 1,13 × 1,51 s, Calendário 1,25 × 1,48 s, Confiança
  1,32 × 1,57 s. SC-002 atendido nos dois. O veredito é empate com vantagem leve do app, porque a
  diferença fica perto do erro do cronômetro. Detalhe em `evidencias/desempenho.md`.
- **Acessibilidade (§6, T028)**: o engenheiro testou teclado e Narrador nos dois lados, e todos passaram.
  Contraste e texto alternativo foram conferidos pelas definições. Um defeito no app: o link "Limpar" do
  `DropdownSlicer` e as mensagens de erro saíam em Ember `#F02A32` sobre o grafite, com 4,3:1 em texto
  pequeno. A correção foi o token `--color-alert-foreground` / `--color-brand-foreground` `#F3474F`
  (4,9:1), coberto por `danpnhr.spec.ts`. O app foi republicado e o engenheiro conferiu o "Limpar". As
  barras vermelhas contra o cartão ficaram com 2,6:1, como observação nos dois lados, porque toda barra
  tem o valor em texto. Veredito: empate. Detalhe em `evidencias/acessibilidade.md`.
- **Esforço (T017, T021, T025)**: as horas por página não foram anotadas, e o engenheiro decidiu não
  estimá-las. O critério 5 ficou medido por linhas e arquivos e pelo que pesou em cada lado. No app, a
  página tem de 262 a 440 linhas, mais 885 compartilhadas. No relatório, de 31 a 34 arquivos PBIR
  gerados, mais o gerador de 1.185 linhas para as 8 páginas. Detalhe em `evidencias/esforco.md`.

### 2026-12-09: comparação, ADR-007, README e verificações finais (T031–T035)

- **Comparação (T031)**: `comparacao.md` com os 12 critérios, cada um com o que foi medido, evidência
  dos dois lados, veredito e observação. Relatório melhor em 4 (3 interatividade, 6 CI/CD, 10
  governança, 12 manutenção), app melhor em nenhum, 7 empates, e o critério 9 sem veredito porque o
  Capacity Metrics não está instalado. O critério 5 ficou como empate: o tamanho escrito por página é da
  mesma ordem, e o peso da manutenção conta só no 12. Recomendação: relatório como padrão; Fabric App
  quando a experiência sai do que os visuais do Power BI fazem (a maquete da 008), e só em prd depois de
  deploy por service principal, medição de capacidade e rótulos e auditoria confirmados.
- **ADR-007 (T032)**: `docs/adr-007-fabric-app-x-relatorio.md`, com a exceção ao Princípio III restrita
  ao ws-dev, o `AppBackend` no Git sem deploy e a recomendação da comparação.
- **README (T033)**: seção "Consumo: relatório em prd, Fabric App em dev", links das specs 007 e 008 e as
  pastas `apps/` e `tools/` na estrutura.
- **Verificações (T035)**: `pytest tests/unit` com 211 testes passando; `validate_names.py workspace/`
  com 27 itens e 0 violações; no app, `tsc -b` sem erro, `npm run build` em 8,5 s (bundle principal de
  2,57 MB, 800 kB com gzip) e vitest com 229 testes passando e 1 ignorado. O `git status` não mostra
  `.env`, `node_modules`, `dist` nem caches: `rayfin/.env*`, `rayfin/.deployments.json`, `node_modules` e
  `dist` estão no `.gitignore` do app. O `rayfin/.lockfile.json` versionado tem só versões e hashes da CLI.
- **Critérios de sucesso**: SC-001 (zero divergências), SC-002 (medianas de 1,1 a 1,6 s), SC-003 (11
  critérios com veredito e recomendação) e SC-006 (capturas do app e PDFs do relatório em `evidencias/`)
  atendidos. SC-005 tem a validação de segredos no PR. SC-004 depende do PR para `dev` até 2026-12-14
  (T036).

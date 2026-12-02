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

(preenchido durante a implementação)

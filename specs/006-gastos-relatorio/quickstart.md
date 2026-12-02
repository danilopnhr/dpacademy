# Quickstart: validar o `rpt-gastos-parlamentares`

Roteiro de validação da feature 006. Consultas DAX pela API `executeQueries` do Power BI e T-SQL no
SQL endpoint do `gold_gastos`, com o contexto `~/.azure-dpacademy` (como na 005). Medidas e
referências: [contracts/sm-gastos-medidas.md](./contracts/sm-gastos-medidas.md); páginas:
[contracts/rpt-gastos-parlamentares.md](./contracts/rpt-gastos-parlamentares.md).

## 0. Pré-requisitos

- Gold carregada no ambiente e `sm-gastos` enquadrado (`Completed` no histórico de refresh).
- Nenhuma sessão Spark aberta só é exigida no §5 (teste de falha da Gold).

## 1. Modelo em dev (FR-014, R9)

1. As medidas e relacionamentos da 005 continuam iguais (comparar o TMDL antes e depois: só
   acréscimos).
2. Cada medida nova responde por `executeQueries`; as de referência batem com a tabela de valores de
   referência do contrato, recalculada por T-SQL na Gold de dev.
3. `[Texto da qualidade]` igual às contagens de `ctl_quality_checks` da última execução sem as
   linhas `contagem` e `ligacao_autor`.
4. `[Data dos dados]` igual ao maior `_carregado_em` de `fat_despesas`.

## 2. Página "Emendas" (US1, SC-001)

1. Total por ano e grupo de emenda do visual igual a `SUM(valor_pago)` por `ano` e `grupo_emenda`
   na Gold.
2. Relator presente de 2019 a 2022 e ausente a partir de 2023; anotação entre 2022 e 2023.
3. Os três apoios iguais às consultas T-SQL equivalentes; recorte declarado em cada um.
4. Sem filtro de ano; o filtro de função do cabeçalho não muda os apoios 2 e 3.

## 3. Página "Calendário" (US2, SC-001)

1. Cada célula da matriz igual ao valor líquido do mês e ano na Gold (conferir uma linha inteira e
   as células de 2020 e 2022 destacadas).
2. Ícones de período só em jun–set de 2022 e abr–jun de 2020; legenda presente.
3. Escolher um tipo de despesa no segmentador: matriz, cores e subtítulo recalculam; a fonte das
   células escuras continua branca.
4. Barras de divulgação 2021 × 2022 iguais à Gold por mês; anotação "período eleitoral" sobre
   jun–set.

## 4. Página "Confiança no dado" (US3, SC-001)

1. `[Título da confiança]` igual à parcela "Múltiplo" do valor pago na janela de três anos (T-SQL).
2. Barras de localidade e de situação somam 100% e batem com a Gold.
3. Cartão de sanções sem nome de empresa e com a ressalva de data.
4. Texto da fila de fornecedores coerente com a contagem de "Não consultado".

## 4a. Páginas da ampliação (FR-002, FR-011)

1. "Variações": em Ano, as colunas batem com o gasto líquido anual na Gold; o ano corrente aparece
   sem variação; em Trimestre e Mês, o último período incompleto também fica sem variação.
2. "Quem gasta" (ano 2025): indicadores e os três rankings batem com a Gold, considerando só
   deputados (sem lideranças); nenhum nome de deputado.
3. "Para onde vai" (ano 2025): participação dos tipos e emendas individuais por partido atual batem
   com a Gold; a cobertura declara a parcela ligada a um deputado.
4. "Por deputado": a lista só traz deputados e abre no padrão do contrato; trocar o deputado e o
   ano recalcula título, subtítulo, indicadores e gráficos; nenhum nome de fornecedor.

## 4b. Capa e navegação (FR-021, FR-022, R12)

Em modo de visualização no serviço: o relatório abre na capa; o painel de páginas, embaixo, mostra
só a capa; cada botão da capa abre a primeira página da seção; as abas do rodapé mostram só as
páginas da seção e abrem cada uma; "← Capa" volta à capa em todas as páginas.

## 5. Reprovação visível (FR-010, R7)

Em dev, rodar a Gold com `injetar_orfao_para_teste=true`: a execução falha, nenhuma tabela de
dados ganha versão nova, e depois do reenquadramento do caminho de falha o cartão de qualidade
mostra a reprovação. Rodar de novo sem o parâmetro e conferir o cartão aprovado.

## 6. Números escritos à mão, texto alternativo e ordem de foco (SC-002, SC-005)

`pytest tests/unit -q`, com `test_relatorio_gastos.py` lendo os `visual.json` em `workspace/`.
Conferir à mão o contraste das cores usadas fora da paleta DataPin (nenhuma esperada).

## 7. Identidade e leitura (US5, SC-007)

Abrir as páginas com uma pessoa que não conhece o case e pedir a conclusão de cada uma só pelo
título e pelo visual principal; registrar o resultado. Navegar pelo teclado e com leitor de tela
numa página.

## 8. Produção (US4, SC-001, SC-003, SC-004, SC-006)

1. PR `dev` → `main`, `deploy-prd` verde, relatório presente em `ws-prd-dpacademy`. Pela API
   `getDefinition`, o `definition.pbir` de prd aponta para o `sm-gastos` de prd.
2. Repetir §2.1, §3.1, §4.1 e §4a com os números de produção, e §4b no relatório de produção.
3. Abrir cada página três vezes e cronometrar: até 5 s com o modelo enquadrado.
4. Na manhã seguinte: `[Texto da data dos dados]` mostra a carga da noite, sem ação manual.

## Registro da validação

### 2026-11-19: referências de dev (T001)

Base: Gold de dev da execução de 2026-11-19 13:24–13:35 UTC (`Completed`), `sm-gastos` enquadrado
depois dela (`DirectLakeFraming` `Completed` às 13:35). Data dos dados 19/11/2026, então ano
corrente 2026 (parcial, dados até novembro), último ano completo 2025, primeiro ano 2019. Valores
por T-SQL na Gold de dev, com os recortes do contrato de medidas:

| Medida | Referência em dev |
|---|---|
| Individuais 2022 para 2023 | +158,43% |
| Deputados com emenda individual ligada (2025) | 262 |
| Emendas individuais por real de cota (2025) | R$ 71,16 (R$ 8,12 bi em emendas; R$ 114,04 mi de cota) |
| Participação da Saúde (2023–2025) | 65,86% |
| Dezembro sobre janeiro (2019–2025, todos os tipos) | +46,93% |
| Crescimento da divulgação (2019 → 2025) | +107,49% (R$ 49,19 mi → R$ 102,06 mi) |
| % sem localidade (2023–2025) | 85,09% |
| Fornecedores com sanção | 95; R$ 21,33 mi; 1,25% do gasto; maior fornecedor 62,88% do valor sancionado |
| Fornecedores não consultados | 0 (fila de dev completa) |
| Texto da qualidade (última execução, sem `contagem` e `ligacao_autor`) | 49 de 49, às 13:35 UTC |

Um só tipo de despesa contém "divulgação": "DIVULGAÇÃO DA ATIVIDADE PARLAMENTAR.". Em prd os
números de fornecedores diferem enquanto a fila de prd não termina (77 sancionados e 19.621 não
consultados em 19/11).

### 2026-11-19: modelo em dev, §1 (T004, T005)

- `sm-gastos` de dev com a tabela "Verificações de qualidade" (partição Direct Lake de
  `ctl_quality_checks`) e as onze medidas comuns e de qualidade, por `updateDefinition`; refresh
  `ViaEnhancedApi` `Completed` às 16:06 UTC. `refreshMetadata` não foi necessário: a
  `ctl_quality_checks` já estava no SQL endpoint.
- §1.1: o TMDL só ganhou linhas (167 inserções, nenhuma remoção, em `model.tmdl`, `Despesas.tmdl` e
  na tabela nova); `[Gasto líquido]` total R$ 1.707.653.726,04 e `[% pago ligado a deputado]` 82,04%,
  como antes.
- §1.3: `[Texto da qualidade]` = "49 de 49", `[Data da última verificação]` = 19/11/2026 13:35, iguais
  a `ctl_quality_checks` da última execução sem as linhas informativas.
- §1.4: `[Data dos dados]` = 19/11/2026 13:24:09, igual ao maior `_carregado_em` de `fat_despesas`;
  `[Nota do ano parcial]` = "2026 parcial, dados até nov"; último ano completo 2025, primeiro ano 2019.
- Commit pela Git integration em `dev` (38284e7); o TMDL gravado é idêntico ao rascunho.

### 2026-11-19: relatório vazio em dev (T006, T007)

- `rpt-gastos-parlamentares` criado no ws-dev pela API (`POST /reports`, PBIR com 17 arquivos):
  tema `tema-dpacademy.json` registrado, três páginas de 1280 × 720 na ordem do contrato, cada uma
  com o rótulo da seção, o cartão `[Texto da data dos dados]` e o rodapé técnico. A API do Power BI
  confirma formato PBIR, as três páginas e o `datasetId` do `sm-gastos` de dev.
- Commit pela Git integration em `dev` (2d99bd9). A Git integration gravou o `definition.pbir` com
  `byPath` → `../sm-gastos.SemanticModel` (research R1): o `fabric-cicd` religa ao modelo de prd no
  deploy, sem regra no `parameter.yml` (plano B não necessário).
- `pytest tests/unit -q`: 161 passed (inclui `test_relatorio_gastos.py` sobre o relatório gravado);
  `validate_names.py workspace`: 26 itens, 0 violações.

### 2026-11-19: medidas da página "Emendas" em dev (T008)

Refresh `Completed` às 16:47 UTC. Por DAX, iguais às referências de T001: `[Individuais 2022 para
2023]` +158,43%; `[Deputados com emenda individual ligada]` 262; `[Emendas individuais por real de
cota]` R$ 71,16; `[Texto do recorte por real de cota]` "Em 2025, entre os 262 deputados com emenda
individual ligada."; `[Participação da Saúde]` 65,86%; `[Texto da janela de três anos]` "2023–2025".
Série do visual principal (`[Emendas pago]` por ano e grupo) com relator de 2019 a 2022 e ausente a
partir de 2023, sem grupo "Outro". Commit pela Git integration em `dev`, idêntico ao rascunho.

### 2026-11-19: página "Emendas" em dev, §2 (T009, T010)

- Página montada pelo gerador PBIR e aplicada por `updateDefinition`; conferida visualmente pela
  exportação em PDF (API `ExportTo`, `pt-BR`; a exportação como imagem está desligada no tenant).
- Primeira exportação revelou o recuo interno de 12 px do tema cortando caixas de texto e cartões
  (rótulos sumindo, barras de rolagem, linha da anotação invisível) e o contorno padrão das formas:
  recuo zerado no tema, mantido só nos gráficos e na matriz; linha das formas transparente. O texto
  do recorte cortava no cartão (que não quebra linha): passou a "Em 2025, entre os 262 deputados com
  emenda ligada.", com "individuais" no rótulo do bloco.
- §2.1: totais do gráfico iguais à Gold de dev por ano (R$ 6,0; 17,6; 15,9; 17,0; 21,9; 31,4; 31,5 e
  28,4 bi) e por grupo.
- §2.2: relator de 2019 a 2022 e ausente a partir de 2023; a linha e a anotação de dez/2022 ficam no
  vão entre as colunas de 2022 e 2023.
- §2.3: apoios +158%, R$ 71 (recorte de 2025, 262 deputados) e 66% (2023–2025), iguais às
  referências de T001; o único destaque `accent` é o +158%.
- §2.4: nenhum segmentador nem filtro de página.
- Commit do relatório e do modelo pela Git integration em `dev` (f456dc4); `pytest tests/unit -q`
  161 passed sobre o relatório gravado; `validate_names.py workspace` 0 violações.

### 2026-11-19: medidas da página "Calendário" em dev (T011)

Doze medidas (as onze do contrato mais a auxiliar `[Faixa do mapa de calor]`); refresh `Completed`
às 17:08 UTC. Por DAX:

- `[Dezembro sobre janeiro]` +46,93% e `[Crescimento da divulgação]` +107,49% ("R$ 49 mi em 2019 →
  R$ 102 mi em 2025"), iguais a T001.
- `[Subtítulo do calendário]` sem filtro: "Dezembro gasta 47% mais que janeiro (2019–2025). A eleição
  de 2022 zerou a divulgação por quatro meses, e a pandemia derrubou o gasto no segundo trimestre de
  2020."; com o tipo "PASSAGEM AÉREA - SIGEPA": "Dezembro gasta 54% mais que janeiro (2019–2025).",
  sem as frases de eleição e pandemia. O crescimento da divulgação não muda com o filtro.
- Divulgação por mês: 2021 de R$ 4,0 a 7,7 mi; 2022 com R$ 0,6 mi em junho e R$ 0,1 mi de julho a
  setembro, esses quatro meses em `accent`. Uma primeira versão da cor devolvia valor numa linha sem
  mês: corrigida para vazio sem um mês só ou sem valor.
- Mapa de calor (2020 e 2022 conferidos célula a célula): valores iguais à Gold; faixas coerentes
  (setembro de 2022, R$ 8,5 mi, na faixa 1; dezembro de 2020, R$ 26,0 mi, na faixa 6), fonte branca
  nas faixas 5 e 6; `[Marca de período]` 2 só em abr–jun de 2020 e 1 só em jun–set de 2022.
- Commit pela Git integration em `dev`, idêntico ao rascunho.

### 2026-11-19: página "Calendário" em dev, §3 (T012, T013)

- Modelo: `'Calendário'[Mês abreviado]` ordenado por `[Nº do mês]`; subtítulo dividido em
  `[Subtítulo do calendário]` e `[Fatos do calendário]`; nova `[Valor da célula do mapa de calor]`;
  `[Cor da divulgação 2022]` removida (sem uso, R4).
- Página conferida por exportação em PDF em três rodadas: a cor por medida não pegou nas colunas
  agrupadas (trocada por anotação "período eleitoral"), o cartão de várias linhas ignorou fonte e cor
  (textos dinâmicos passaram ao título de uma forma transparente), a matriz ganhou barra de rolagem
  com espaçamento maior (reduzido).
- §3.1: linha de 2022 da matriz igual à Gold de dev mês a mês (de R$ 15,5 a 24,4 mi, com R$ 8,5 mi em
  setembro).
- §3.2: "■" só em abr–jun de 2020 e "●" só em jun–set de 2022; legenda presente.
- §3.3: com "PASSAGEM AÉREA - SIGEPA" filtrado, as seis faixas se redistribuem na escala do recorte
  (de R$ 0 a 5,8 mi, 79 células), fonte branca só nas faixas 5 e 6; o subtítulo recalcula para 54% e
  os fatos somem (T011).
- §3.4: divulgação 2021 × 2022 igual à Gold por mês; jun–set de 2022 sob a anotação "período
  eleitoral".
- Página "Emendas": a nota do ano parcial passou ao mesmo texto dinâmico alinhado à esquerda.
- Commit do relatório e do modelo pela Git integration em `dev` (b3a7d74); `pytest tests/unit -q`
  161 passed; `validate_names.py workspace` 0 violações.

### 2026-11-19: medidas da página "Confiança no dado" em dev (T014)

Doze medidas (quatro em Emendas, oito em Despesas); refresh `Completed` às 18:06 UTC. Por DAX, iguais
a T001: `[Emendas pago na janela]` R$ 84,85 bi (2023–2025); `[% sem localidade]` 85,09% e
`[Título da confiança]` "85% das emendas estão sem endereço"; `[Gasto com fornecedor sancionado]`
R$ 21,33 mi, 1,25% do gasto, 95 fornecedores, maior fornecedor 63%; `[Texto das sanções]` sem nome de
empresa e com a ressalva de data; `[Fornecedores não consultados]` 0 e `[Texto da fila de
fornecedores]` "A consulta de fornecedores ao Portal está concluída." (fila de dev completa).
Distribuições: localidade Múltiplo 85,1%, Estado 8,4%, Município 5,8%, Nacional 0,7%, Outro 0,1%;
situação Encontrado 51,7%, Não encontrado 45,1%, Não se aplica 3,2%, somando 100%. Commit pela Git
integration em `dev`, idêntico ao rascunho.

### 2026-11-19: página "Confiança no dado" em dev (T015)

Página montada e conferida em PDF em três rodadas: o título dinâmico com "DIN" saiu com serifa
(passou à lista de fontes CSS e cai para Segoe UI, como nos cartões); os textos dinâmicos dentro dos
blocos brancos herdaram o fundo da página (fundo do título passou a `surface`); título e rótulos do
gráfico de situação cortavam (título encurtado e margem do eixo maior). Versão final: título "85% das
emendas estão sem endereço"; barras de localidade (Múltiplo 85,1% em `accent`, recorte 2023–2025 no
subtítulo do visual) e de situação (Não encontrado 45,1% em `accent`); cartões "49 de 49" com
19/11/2026 13:35, sanções 1,2% com o texto sem nome de empresa e com a ressalva de data, e próximos
passos com a fila concluída. Commit do relatório pela Git integration em `dev` (f1743dc); `pytest
tests/unit -q` 161 passed; `validate_names.py workspace` 0 violações. O quickstart §4 e o §5 ficam
para T017 e T018.

### 2026-11-19: página "Confiança no dado" em dev, §4 (T017)

- §4.1: `[Título da confiança]` "85% das emendas estão sem endereço" = 85,09% de "Múltiplo" no pago de
  2023–2025 por T-SQL.
- §4.2: barras iguais à Gold de dev: localidade Múltiplo 85,09%, Estado 8,37%, Município 5,77%,
  Nacional 0,70%, Outro 0,07%; situação Encontrado 51,66%, Não encontrado 45,11%, Não se aplica
  3,23%; cada uma soma 100%.
- §4.3: cartão de sanções sem nome de empresa e com a ressalva de data (PDF).
- §4.4: "A consulta de fornecedores ao Portal está concluída." com 0 "Não consultado" na Gold de dev.

### 2026-11-19: reprovação visível em dev, §5 (T018)

- Antes: `[Data dos dados]` 19/11 13:24:09; `[Texto da qualidade]` "49 de 49" (13:35).
- Gold com `injetar_orfao_para_teste=true`, 19:07–19:10 UTC: `Failed`. Na `ctl_quality_checks`,
  `fat_despesas.integridade` (fornecedor 123) e `fat_despesas.conciliacao` (2019) `failed`;
  `fat_despesas._carregado_em` continua 13:24:09, nenhuma tabela de dados gravada. O caminho de falha
  pediu o reenquadramento (`ViaEnhancedApi` `Completed` às 19:10:32), e o relatório passou a mostrar
  "46 de 48" com 19/11/2026 19:10 no cartão de qualidade, com os dados ainda de 13:24 (conferido em
  PDF). O total é 48 porque execução reprovada não registra a linha `reenquadramento`.
- Gold de novo sem o parâmetro, 19:13–19:20 UTC: `Completed`; reenquadramento `Completed` às 19:19:57;
  `[Texto da qualidade]` volta a "49 de 49" (19:20) e `[Data dos dados]` passa a 19/11 19:13:21; os
  números das páginas não mudam (ex.: título da confiança 85%, individuais +158%).
- Commit do notebook pela Git integration em `dev` (ecddf13), idêntico ao rascunho; `pytest tests/unit
  -q` 161 passed. O modelo e o relatório não mudaram desde os commits de T014 e T015.

### 2026-11-19: design e acessibilidade, §6 (T019)

- Contraste (fórmula WCAG) de todos os pares de texto e fundo usados: todos passam de 4,5:1 (o mais
  justo é a fonte branca na faixa 5 do mapa de calor, 4,88:1); laranja sobre branco 5,21:1; cinza
  sobre a página 5,75:1.
- Elementos gráficos contra o branco (referência de 3:1): séries claras abaixo do limite. Coluna de
  2021 e barras não destacadas passaram de `#c3d6dd`/`#8fb8c5` para `#5f9fb2` (2,96:1, com rótulo de
  valor ao lado); bancada passou de `#c3d6dd` (1,50:1) para `#8fb8c5` (2,14:1). Exceção aceita para
  bancada e comissão: mais escuras se confundiriam entre si e com individual; a legenda as
  identifica, e o elemento da história (relator, `accent`) tem 5,21:1.
- Um destaque `accent` por bloco nas três páginas (relator e a anotação de dez/2022 contam a mesma
  história no mesmo gráfico).
- Ordem de foco conferida na definição: faixa, título, subtítulo, (segmentador), visual principal e
  anotação, notas, blocos de apoio, rodapé. A anotação "período eleitoral" passou para logo depois do
  gráfico de divulgação.
- Cartão de qualidade com cor por medida `[Cor da qualidade]` (`accent` quando há reprovação): testado
  com uma versão que sempre devolvia `accent` (o número saiu laranja no PDF) e publicado na versão
  final (`ink` com 49 de 49).
- Não conferido aqui: navegação real por teclado e leitor de tela no navegador (sem acesso a um
  navegador nesta sessão); fica para a revisão com uma pessoa (T020).
- Commit do relatório e do modelo pela Git integration em `dev` (c1b935c); `pytest tests/unit -q` 161
  passed; `validate_names.py workspace` 0 violações.

### 2026-11-23 a 2026-12-01: ampliação em dev (T027–T033)

- Identidade DataPin aplicada ao tema, ao modelo (seis faixas do mapa de calor de `#F7F0DE` a
  `#4D380B`, cor da qualidade reprovada `#A8322A`) e ao relatório (logo, cabeçalho, Georgia e
  Montserrat). Contraste: texto em destaque `#8A6514` 5,31:1 no branco; dourado claro `#E6C76A`
  sobre o preto da pílula de data, cerca de 11:1.
- Página "Variações" e tabela `Período`, conferidas por DAX (dados de dev de 19/11): 2025 contra
  2024 ▼ 4%; jan–out 2026 contra jan–out 2025 ▼ 23%; outubro de 2026 ▼ 22%; T3/26 ▼ 52% (eleição de
  2026, divulgação some de junho a setembro).
- "Quem gasta" e "Para onde vai" (2025): R$ 239,2 mi ▼ 4%, 562 deputados, R$ 426 mil por deputado ▼
  1%, divulgação 43%; PL com o maior gasto (R$ 44,6 mi) e a maior bancada; emendas individuais por
  autor de R$ 14,8 mi (PSOL) a R$ 35,8 mi (MDB); 80% do valor individual ligado a um deputado.
- FR-011 alterada em 2026-12-01 para permitir nomes de deputados na visão por deputado. Medidas da
  página "Por deputado" conferidas por DAX para Acácio Favacho (o primeiro em ordem alfabética entre
  os em exercício com cota e emendas em 2025): R$ 486,6 mil ▼ 15% contra 2024 e 14% acima da média
  (R$ 426 mil); divulgação 55%; R$ 35,7 mi em 5 emendas individuais ▲ 76%, 56% Saúde e 44%
  Encargos especiais, 65% Múltiplo e 35% Estado. Sem deputado filtrado, o título pede a escolha; em
  2026 vira "Em 2026, até out, …" e a variação das emendas fica vazia.
- `[% das emendas individuais]` passou a ficar vazia quando o valor é zero, para a função sem valor
  pago não aparecer como barra de 0%.
- Capa e navegação: PDF da capa com os três botões (na primeira versão os botões saíram em branco;
  ver R12); páginas de conteúdo com "← Capa", pílula da data e abas da seção no rodapé, conferidas
  em PDF em uma página de cada seção. O clique nos botões não é testável pela exportação em PDF:
  fica para §4b em modo de visualização (T034).
- Commit do relatório e do modelo pela Git integration em `dev` (ea4e15c). `test_relatorio_gastos.py`
  com as oito páginas: 15 passed sobre a definição commitada.

### 2026-12-01: produção e reenquadramento como aviso (T022, T036)

- Release (#13) e `deploy-prd` verde às 18:29 UTC; `definition.pbir` de produção aponta para o
  `sm-gastos` de produção; refresh do modelo concluído (tabela `Período` com 204 linhas); medidas das
  páginas respondem em produção com os números da carga de 01/12 (ex.: acumulado jan–out 2026 ▼ 21%,
  título da confiança 85%, Acácio Favacho 2025 igual a dev).
- Encontrado em produção: o orquestrador terminava `Failed` toda noite desde pelo menos 24/11. O
  `reenquadramento` recebia 403 da API de refresh (agendamento e modelo da service principal), o
  notebook da Gold falhava depois de gravar e era repetido duas vezes; o modelo não teve nenhum
  reenquadramento entre 19/11 12:57 e 01/12 18:28. Cartão de qualidade: "48 de 49".
- Correção (ede4b4f): reenquadramento sem refresh concluído vira `warning`, sem reprovar a execução;
  medidas de qualidade sem avisos no total e `[Avisos na última execução]`. Em dev: "49 de 49" (sem
  aviso). Simulação por DAX sobre a carga de produção de 01/12: de "48 de 49" para "48 de 48 · 1 aviso".

### 2026-12-02: execução agendada e causa do 403 (T023, T037)

- Orquestrador de produção das 04:00 BRT: `Completed` (07:00–08:10 UTC, 70 min). A primeira
  tentativa do notebook da Gold falhou em 1 s com HTTP 430 (capacidade Spark do Trial ocupada); a
  repetição do orquestrador concluiu (07:46–08:10). 61 verificações aprovadas e o aviso de
  `reenquadramento`, como previsto em R7.
- O modelo não foi reenquadrado: a atualização automática do Direct Lake não disparou, e o
  relatório seguia com a carga de 01/12 ("48 de 49"). Refresh manual às 12:18 UTC: "48 de 48 · 1
  aviso", data dos dados 02/12 07:46.
- Causa do 403 (R13): numa execução disparada por service principal, o token padrão do semantic
  link não cobre `refresh_dataset` nem `list_refresh_requests`. Correção: autenticação manual com a
  credencial em `gold_gastos/Files/_secrets/sp_reenquadramento.json` (só em produção).
- Passo manual em produção (uma vez): gravar o arquivo pelo explorador do lakehouse `gold_gastos`
  de produção, em `Files/_secrets/sp_reenquadramento.json`, com
  `{"tenant_id": "…", "client_id": "…", "client_secret": "…"}` da `sp-dpacademy-cicd`. Nunca no
  repositório, em notebook ou no chat.
- Credencial enviada às 12:53 UTC (segredo próprio `fabric-reenquadramento-prd` no Entra ID). Release
  #17 (`fad368b`) e `deploy-prd` verde às 13:04 UTC.
- Gold de produção executada à mão às 13:07–13:15 UTC: 62 verificações aprovadas, sem aviso;
  `reenquadramento` `passed` com `identidade=service principal (credencial em _secrets)` e
  `concluido_por=ViaEnhancedApi`; refresh do `sm-gastos` concluído às 13:15. Cartão de qualidade em
  produção: "49 de 49", data dos dados 02/12 13:08.

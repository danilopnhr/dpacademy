# Contrato: relatório `rpt-gastos-parlamentares`

Relatório Power BI em PBIR sobre o `sm-gastos` (R1). Referência visual: canvas de conceitos de
2026-11-19 (V1, V2 e V4) para as três páginas originais e o canvas de mockups de 2026-12-01 para a
capa, a página por deputado e a navegação. Layout e visual exato podem se ajustar ao nativo (R2);
título, visual principal, números de apoio, notas, filtros e data dos dados de cada página são o
contrato.

Atualizado em 2026-12-01: identidade DataPin no lugar do design system dpacademy (FR-015), capa,
páginas "Variações", "Quem gasta", "Para onde vai" e "Por deputado" (FR-002, FR-021) e navegação
por botões (FR-022).

## Organização

| Ordem | Página | Seção da capa | Nome interno |
|---|---|---|---|
| 1 | Capa | — | `capa` |
| 2 | Emendas | Visão geral | `emendas` |
| 3 | Calendário | Visão geral | `calendario` |
| 4 | Variações | Visão geral | `variacoes` |
| 5 | Quem gasta | Por partido | `quem_gasta` |
| 6 | Para onde vai | Por partido | `para_onde_vai` |
| 7 | Por deputado | Por deputado | `por_deputado` |
| 8 | Confiança no dado | Visão geral | `confianca` |

- A capa abre o relatório (`activePageName`) e é a única página visível no painel de páginas: as
  demais têm `visibility: HiddenInViewMode` e se abrem pelos botões (R12).
- `report.json`: `settings.pagesPosition = "Bottom"` (a navegação nativa vira uma barra fina abaixo
  do relatório, só com a capa).

## Comum a todas as páginas de conteúdo

- Tamanho 1280 × 720 (16:9). Tema `tema-dpacademy.json` com a paleta DataPin (R8): fundo da página
  `#F5F5F5`, visuais em branco, texto `#1A1A1A`, secundário `#595959`, dourado da marca `#C89B3C`
  só em elementos de marca, texto em destaque `#8A6514`, dado em destaque `#B88A2E`, cinzas
  `#8C8C8C` e `#A6A6A6`. Títulos em Georgia; texto em Montserrat, que cai para Segoe UI no serviço.
  Português do Brasil.
- **Cabeçalho** (cartão branco em 20, 4, 1240 × 64): logo DataPin, filete dourado, rótulo
  "RELATÓRIO GASTOS PARLAMENTARES" e o nome da página; à direita, os filtros da página (listas
  suspensas), o botão "← Capa" (contorno cinza, volta para `capa`) e a data dos dados
  `[Texto da data dos dados]` numa pílula preta com texto `#E6C76A` (FR-009).
- **Título e subtítulo** em 32, 72 e 32, 118; rótulos de seção com a marca "▌" dourada em caixa alta.
- **Rodapé**: nome da seção da capa em caixa alta e uma aba por página da seção: botões brancos
  com contorno cinza para as outras páginas, a página atual em preto com texto `#E6C76A` (não
  clicável). À direita das abas, a origem dos dados (`sm-gastos`, tabelas usadas) em fonte pequena.
- Sem filtros de relatório nem de página no painel de filtros; os filtros ficam visíveis no
  cabeçalho ou na página; nenhum filtro oculto (R6).
- Variações: formato `▲ 0%;▼ 0%;0%`, com cor por medida (verde `#237A3B` quando sobe, vermelho
  `#A8322A` quando cai, cinza quando zero).
- Cada visual com texto alternativo; ordem de foco: cabeçalho, título, subtítulo, filtros da página,
  visual principal, números de apoio, notas, navegação, rodapé (FR-016).
- Caixas de texto e rótulos sem algarismos, exceto anos de quatro dígitos, "dez/2022" e "R$ 1" (R3,
  SC-002).

## Página 1 · "Capa"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Painel | forma | — | cartão branco em 20, 20, 1240 × 680 |
| Marca e data | imagem + cartão | logo DataPin; `[Texto da data dos dados]` em pílula preta | sem cabeçalho nem rodapé das outras páginas |
| Título | caixas de texto | "RELATÓRIO", "Gastos parlamentares" e "Cota parlamentar da Câmara dos Deputados e emendas pagas pelo Portal da Transparência. Escolha por onde começar." | fixo |
| Visão geral | cartão + botão | descrição e páginas (Emendas · Calendário · Variações · Confiança no dado); botão "Abrir visão geral →" para `emendas` | botão nativo (`actionButton`), navegação de página |
| Por partido | cartão + botão | descrição e páginas (Quem gasta · Para onde vai); botão "Abrir por partido →" para `quem_gasta` | |
| Por deputado | cartão + botão | descrição e página (Por deputado); botão "Escolher deputado →" para `por_deputado` | |
| Rodapé | caixa de texto | fontes (Câmara e Portal da Transparência), modelo e relatório | |

## Página 2 · "Emendas"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Filtro | lista suspensa no cabeçalho | `'Função'[Função]` | não filtra os apoios 2 e 3 (interação `NoFilter`), que comparam com a cota e fixam Saúde |
| Título | caixa de texto | "O dinheiro das emendas mudou de rótulo" | fixo |
| Subtítulo | caixa de texto | "As emendas de relator acabaram em dezembro de 2022. No ano seguinte, as individuais quase triplicaram, e em 2024 as de comissão ocuparam o espaço que sobrava." | fixo; conferido com os dados no quickstart |
| Visual principal | colunas empilhadas | eixo `'Calendário'[Ano]`; legenda `'Tipo de emenda'[Grupo emenda]`; valor `[Emendas pago]` em R$ bilhões; dica `[Emendas pago, variação vs ano anterior]` | Individual `#B88A2E`, Bancada `#A6A6A6`, Comissão `#595959`, Relator `#1A1A1A`; rótulos nos segmentos; sem filtro de ano (FR-006) |
| Anotação | caixa de texto + linha | "DEZ/2022 · O STF julga as emendas de relator inconstitucionais. A partir de 2023 elas somem da série." | entre 2022 e 2023 |
| Nota do ano parcial | texto dinâmico | `[Nota do ano parcial]` | abaixo do gráfico |
| Apoio 1 | cartão | `[Individuais 2022 para 2023]`, rótulo "INDIVIDUAIS, 2022 → 2023"; cor `[Cor da variação das individuais]` | |
| Apoio 2 | cartão + cartão de texto | `[Emendas individuais por real de cota]`, rótulo "EMENDAS INDIVIDUAIS POR R$ 1 DE COTA"; `[Texto do recorte por real de cota]` | |
| Apoio 3 | cartão + cartão de texto | `[Participação da Saúde]`, rótulo "PARTICIPAÇÃO DA SAÚDE NO VALOR PAGO"; `[Texto da janela de três anos]` | |

## Página 3 · "Calendário"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Filtros | listas suspensas no cabeçalho | `Partido[Partido]`, `UF[Nome UF]` | |
| Título | caixa de texto | "O gasto tem calendário" | fixo |
| Subtítulo | texto dinâmico | `[Subtítulo do calendário]` e, abaixo, `[Fatos do calendário]` | some a segunda frase com filtro de tipo |
| Segmentador | lista suspensa na página | `'Tipo de despesa'[Tipo despesa]` | |
| Visual principal | matriz | linhas `'Calendário'[Ano]`; colunas `'Calendário'[Mês abreviado]`; valor `[Valor da célula do mapa de calor]`; dica `[Variação vs mesmo mês do ano anterior]` | fundo `[Cor de fundo do mapa de calor]`, fonte `[Cor da fonte do mapa de calor]`; sem totais |
| Legenda | caixa de texto | "● Jun–set 2022: período eleitoral" e "■ Abr–jun 2020: pandemia" | |
| Notas | texto dinâmico + caixa de texto | `[Nota do ano parcial]`; "O último ano completo ainda recebe lançamentos de novembro e dezembro." | |
| Divulgação por mês | colunas agrupadas | eixo `'Calendário'[Mês abreviado]`; `[Divulgação 2021]` (`#8C8C8C`) e `[Divulgação 2022]` (`#B88A2E`, com rótulos) | anotação "período eleitoral" em `#8A6514` sobre jun–set |
| Apoio | cartão + cartão de texto | `[Crescimento da divulgação]`, rótulo "DIVULGAÇÃO, PRIMEIRO → ÚLTIMO ANO COMPLETO", cor `[Cor do crescimento da divulgação]`; `[Texto do crescimento da divulgação]` | |

## Página 4 · "Variações"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Filtros | listas suspensas no cabeçalho | `'Tipo de despesa'[Tipo despesa]`, `Partido[Partido]`, `UF[Nome UF]` | |
| Título | caixa de texto | "Cada período contra o mesmo período do ano anterior" | fixo |
| Subtítulo | caixa de texto | "Escolha ano, trimestre ou mês. As colunas mostram o gasto líquido da cota; a linha, a variação contra o mesmo período do ano anterior. O período em andamento fica sem variação." | fixo |
| Segmentador | blocos, seleção única | `'Período'[Periodicidade]` (Ano, Trimestre, Mês); padrão "Ano" | |
| Visual principal | colunas e linha | eixo `'Período'[Rótulo]`; colunas `[Gasto no período]` (`#B88A2E`, R$ milhões); linha `[Variação vs ano anterior]` (`#1A1A1A`, eixo secundário); dica `[Gasto no mesmo período do ano anterior]` | período em andamento sem variação |
| Nota | texto dinâmico | `[Nota do ano parcial]` | |
| Apoio 1 | cartão + texto | `[Último período completo, variação]`, rótulo "ÚLTIMO PERÍODO COMPLETO", cor `[Cor da variação do último período]`; `[Texto do último período completo]` | |
| Apoio 2 | cartão + texto | `[Acumulado no ano, variação]`, rótulo "ACUMULADO NO ANO", cor `[Cor da variação do acumulado]`; `[Texto do acumulado no ano]` | |
| Como ler | caixa de texto | lançamentos atrasados no último mês completo; divulgação some de junho a setembro em ano de eleição | fixo |

## Página 5 · "Quem gasta"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Filtros | listas suspensas no cabeçalho | `'Tipo de despesa'[Tipo despesa]`, `UF[Região]` | |
| Ano | lista suspensa, seleção única | `'Calendário'[Ano]`, padrão 2025 | |
| Título | texto dinâmico | `[Título dos rankings]` | ex.: "Em 2025, o PL liderou o gasto da cota porque tem a maior bancada" |
| Subtítulo | texto dinâmico | `[Subtítulo dos rankings]` | faixa por deputado entre partidos com dez deputados ou mais e entre UFs |
| Indicadores | quatro cartões | `[Gasto dos deputados]` + `[Texto da variação do gasto no ano]` (cor `[Cor da variação do gasto no ano]`); `[Deputados com despesa]` + `[Texto dos deputados com despesa]`; `[Gasto médio por deputado]` + `[Texto da variação do gasto médio]` (cor `[Cor da variação do gasto médio]`); `[Participação do maior tipo de despesa]` + `[Maior tipo de despesa]` | gasto dos deputados, sem lideranças |
| Rankings | três barras | `[Gasto, top 10 partidos]` por `Partido[Partido]` (`#B88A2E`); `[Gasto por deputado, top 10 partidos]` por `Partido[Partido]` (`#595959`, partidos com dez deputados ou mais); `[Gasto por deputado, top 10 UFs]` por `UF[Nome UF]` (`#595959`) | ranking de partidos e UFs, nunca de deputados (FR-011) |

## Página 6 · "Para onde vai"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Filtros | listas suspensas no cabeçalho | `Deputado[Sigla partido atual]`, `Deputado[Sigla UF atual]` | filtram cota e emendas |
| Ano | lista suspensa, seleção única | `'Calendário'[Ano]`, padrão 2025 | |
| Título | texto dinâmico | `[Título de para onde vai]` | ex.: "Em 2025, divulgação da atividade parlamentar levou 43% da cota" |
| Subtítulo | texto dinâmico | `[Subtítulo de para onde vai]` | faixa por autor entre partidos com dez autores ou mais |
| Tipos de despesa | barras | `[Participação no gasto, top 10 tipos]` por `'Tipo de despesa'[Tipo despesa]` (`#B88A2E`) | nota fixa: gasto líquido dos deputados, nomes dos tipos como publicados pela Câmara |
| Emendas por partido | duas barras | `[Emendas individuais, top 10 partidos]` (`#B88A2E`, R$ bilhões) e `[Emendas por autor, partidos com dez autores]` (`#595959`, R$ milhões) por `Deputado[Sigla partido atual]` | partido atual do autor |
| Cobertura | texto dinâmico | `[Texto da cobertura das emendas]` | parcela do valor ligada a um deputado |

## Página 7 · "Por deputado"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Deputado | lista suspensa com busca no cabeçalho | `Deputado[Nome parlamentar]`, seleção única obrigatória; filtro do visual `Deputado[Tipo membro] = "Deputado"` | padrão: o primeiro em ordem alfabética entre os em exercício com cota e emendas no último ano completo (Acácio Favacho em 2026-12-01) |
| Ano | lista suspensa no cabeçalho | `'Calendário'[Ano]`, padrão 2025 | |
| Título | texto dinâmico | `[Título do deputado]` | ex.: "Em 2025, Acácio Favacho gastou R$ 486,6 mil da cota, 14% acima da média dos deputados" |
| Subtítulo | texto dinâmico | `[Subtítulo do deputado]` | maior tipo de despesa e resumo das emendas individuais |
| Indicadores | quatro cartões | `[Deputado selecionado]` + `[Perfil do deputado]`; `[Gasto dos deputados]` + `[Texto da variação do gasto no ano]` (cor `[Cor da variação do gasto no ano]`); `[Gasto contra a média]` + `[Texto da média dos deputados]`; `[Emendas individuais pago]` + `[Texto das emendas do deputado]` (cor `[Cor da variação das emendas]`) | |
| Cota mês a mês | colunas agrupadas | eixo `'Calendário'[Mês abreviado]`; `[Gasto da cota no ano anterior]` (`#8C8C8C`) e `[Gasto da cota no ano]` (`#B88A2E`, rótulos em R$ mil) | |
| Tipos de despesa | barras | `[% do gasto do deputado por tipo]` por `'Tipo de despesa'[Tipo despesa]` (`#B88A2E`) | |
| Emendas individuais | duas barras | `[% das emendas individuais]` por `'Função'[Função]` e por `Localidade[Nível localidade]` (`#595959`) | subtítulo fixo: "Múltiplo: o Portal não informa o município" |
| Rodapé | caixa de texto | origem dos dados e "sem nomes de fornecedores" | FR-011 |

## Página 8 · "Confiança no dado"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Título | texto dinâmico | `[Título da confiança]` | dinâmico (FR-005) |
| Subtítulo | caixa de texto | "O valor pago está lá, mas a localidade vem como Múltiplo. Esta página mostra o que o modelo responde e o que ainda não responde." | fixo |
| Localidade | barras | eixo `Localidade[Nível localidade]`; valor `[% do pago por localidade]`; subtítulo `[Texto da janela de três anos]` | "Múltiplo" em `#B88A2E`, demais `#8C8C8C` |
| Situação do fornecedor | barras | eixo `Fornecedor[Situação portal]`; valor `[% do gasto por situação]` | "Não encontrado" em `#B88A2E`; "Não consultado" some quando zerar |
| Qualidade | cartão + cartão de texto | `[Texto da qualidade]` com cor `[Cor da qualidade]`, rótulo "VERIFICAÇÕES DE QUALIDADE DA ÚLTIMA CARGA"; `[Data da última verificação]` | mostra reprovação quando houver (FR-010); avisos aparecem no texto ("48 de 48 · 1 aviso") sem marcar reprovação |
| Sanções | cartão + texto dinâmico | `[% do gasto com fornecedor sancionado]`, rótulo "FORNECEDORES COM SANÇÃO"; `[Texto das sanções]` | sem nome de empresa (FR-011, FR-012) |
| Próximos passos | texto dinâmico + caixa de texto | `[Texto da fila de fornecedores]`; "A localidade Múltiplo pede uma fonte complementar com os repasses por município." | |

## Fora do contrato

Página de fornecedor (ranking e perfil); ranking nominal de deputados; página V3 ("Dois mandatos");
tema escuro; publicação na web (FR-011, FR-020 e Assumptions da spec).

# Contrato: relatório `rpt-gastos-parlamentares`

Relatório Power BI em PBIR sobre o `sm-gastos` (R1). Referência visual: canvas de conceitos de
2026-11-19 (V1, V2 e V4). Layout e visual exato podem se ajustar ao nativo (R2); título, visual
principal, números de apoio, notas e data dos dados de cada página são o contrato.

## Comum a todas as páginas

- Tamanho 1280 × 720 (16:9). Tema do design system (R8). Português do Brasil.
- Faixa superior: rótulo da seção em caixa alta (texto fixo) e, à direita, `[Texto da data dos
  dados]`.
- Rodapé técnico em fonte mono: origem dos dados (`sm-gastos`, tabelas usadas, workspace).
- Sem filtros de relatório nem de página; nenhum filtro oculto (R6).
- Cada visual com texto alternativo; ordem de foco: título, visual principal, números de apoio,
  notas, rodapé (FR-016).
- Caixas de texto e rótulos sem algarismos, exceto anos de quatro dígitos, "dez/2022" e "R$ 1" (R3,
  SC-002).

## Página 1 · "Emendas"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Título | caixa de texto | "O dinheiro das emendas mudou de rótulo" | fixo |
| Subtítulo | caixa de texto | "As emendas de relator acabaram em dezembro de 2022. No ano seguinte, as individuais quase triplicaram, e em 2024 as de comissão ocuparam o espaço que sobrava." | fixo; conferido com os dados no quickstart |
| Visual principal | colunas empilhadas | eixo `'Calendário'[Ano]`; legenda `'Tipo de emenda'[Grupo emenda]`; valor `[Emendas pago]`; rótulo de total | cores: Individual `brand`, Bancada `#8fb8c5`, Comissão `#5f9fb2`, Relator `accent`; sem segmentador |
| Anotação | caixa de texto + linha | "DEZ/2022 · O STF julga as emendas de relator inconstitucionais. Em 2023 elas somem da série." | posicionada entre 2022 e 2023 |
| Nota do ano parcial | cartão | `[Nota do ano parcial]` | abaixo do eixo |
| Apoio 1 | cartão | `[Individuais 2022 para 2023]`, rótulo "INDIVIDUAIS, 2022 → 2023" | único destaque `accent` da página |
| Apoio 2 | cartão + cartão de texto | `[Emendas individuais por real de cota]`, rótulo "EMENDAS INDIVIDUAIS POR R$ 1 DE COTA"; `[Texto do recorte por real de cota]` | |
| Apoio 3 | cartão + cartão de texto | `[Participação da Saúde]`, rótulo "DESTINO DO VALOR PAGO"; `[Texto da janela de três anos]` | |

## Página 2 · "Calendário"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Título | caixa de texto | "O gasto tem calendário" | fixo |
| Subtítulo | texto dinâmico | `[Subtítulo do calendário]` e, abaixo, `[Fatos do calendário]` | dinâmico; some a segunda frase com filtro de tipo |
| Segmentador | segmentador suspenso | `'Tipo de despesa'[Tipo despesa]` | único filtro da página |
| Visual principal | matriz | linhas `'Calendário'[Ano]`; colunas `'Calendário'[Mês abreviado]`; valor `[Valor da célula do mapa de calor]` (milhões com uma casa e símbolo de período) | fundo `[Cor de fundo do mapa de calor]`, fonte `[Cor da fonte do mapa de calor]`; sem totais |
| Legenda | caixa de texto | "● Jun–set 2022: período eleitoral" e "■ Abr–jun 2020: pandemia" | sem algarismo além de anos |
| Nota | cartão | `[Nota do ano parcial]` e a frase fixa "O último ano completo ainda recebe lançamentos de novembro e dezembro." | |
| Divulgação por mês | colunas agrupadas | eixo `'Calendário'[Mês abreviado]`; valores `[Divulgação 2021]` (`#5f9fb2`) e `[Divulgação 2022]` (`brand`) | título "Divulgação por mês, 2021 × 2022"; anotação "período eleitoral" em `accent` sobre jun–set |
| Apoio | cartão + cartão de texto | `[Crescimento da divulgação]`, rótulo "DIVULGAÇÃO, PRIMEIRO → ÚLTIMO ANO COMPLETO"; `[Texto do crescimento da divulgação]` | único destaque `accent` da página |

## Página 3 · "Confiança no dado"

| Peça | Visual | Campos | Observação |
|---|---|---|---|
| Título | texto dinâmico | `[Título da confiança]` | dinâmico (FR-005) |
| Subtítulo | caixa de texto | "O valor pago está lá, mas a localidade vem como Múltiplo. Este relatório mostra o que o modelo responde e o que ainda não responde." | fixo |
| Localidade | barras | eixo `Localidade[Nível localidade]`; valor `[% do pago por localidade]`; recorte `[Texto da janela de três anos]` no título do visual | "Múltiplo" em `accent`, demais em tons de `brand` |
| Situação do fornecedor | barras | eixo `Fornecedor[Situação portal]`; valor `[% do gasto por situação]`; título "Cota por situação do fornecedor" | "Não encontrado" em `accent`; "Não consultado" some quando zerar |
| Qualidade | cartão + cartão de texto | `[Texto da qualidade]` com cor `[Cor da qualidade]`, rótulo "VERIFICAÇÕES DE QUALIDADE DA ÚLTIMA CARGA"; `[Data da última verificação]` | mostra reprovação quando houver, em `accent` (FR-010) |
| Sanções | cartão + texto dinâmico | `[% do gasto com fornecedor sancionado]`, rótulo "FORNECEDORES COM SANÇÃO"; `[Texto das sanções]` | sem nome de empresa (FR-011, FR-012) |
| Próximos passos | texto dinâmico + caixa de texto | `[Texto da fila de fornecedores]`; frase fixa "A localidade Múltiplo pede uma fonte complementar com os repasses por município." | |

## Fora do contrato

Páginas por deputado, partido e fornecedor; página V3 ("Dois mandatos"); tema escuro; publicação
na web (FR-020 e Assumptions da spec).
